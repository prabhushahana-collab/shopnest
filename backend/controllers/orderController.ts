import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import type { ShippingAddress } from '../models/Order.ts';
import { store } from '../repositories/store.ts';
import {
  asCleanString,
  asPositiveInt,
  isValidOrderStatus,
} from '../utils/validation.ts';

function parseShippingAddress(raw: unknown): ShippingAddress | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const fullName = asCleanString(obj.fullName, 100);
  const phone = asCleanString(obj.phone, 40);
  const street = asCleanString(obj.street, 200);
  const city = asCleanString(obj.city, 80);
  const state = asCleanString(obj.state, 80);
  const postalCode = asCleanString(obj.postalCode, 30);
  const country = asCleanString(obj.country, 80);

  if (!fullName || !phone || !street || !city || !state || !postalCode || !country) {
    return null;
  }
  return { fullName, phone, street, city, state, postalCode, country };
}

export async function createOrder(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }

  const shippingAddress = parseShippingAddress(req.body?.shippingAddress);
  if (!shippingAddress) {
    res.status(400).json({
      message: 'Please complete all required shipping address fields.',
    });
    return;
  }

  const paymentMethodRaw = asCleanString(req.body?.paymentMethod, 40);
  const paymentMethod: 'Demo Card Sandbox' | 'Cash on Delivery' =
    paymentMethodRaw === 'Cash on Delivery'
      ? 'Cash on Delivery'
      : 'Demo Card Sandbox';

  // Use persisted server cart by default; if client passes explicit item IDs+quantities,
  // validate strictly and NEVER trust client prices.
  let orderItems: Array<{ productId: string; quantity: number }> = [];

  if (Array.isArray(req.body?.items) && req.body.items.length > 0) {
    for (const rawItem of req.body.items) {
      const productId = asCleanString(rawItem?.productId, 64);
      const quantity = asPositiveInt(rawItem?.quantity);
      if (!productId || !quantity) {
        res.status(400).json({ message: 'Invalid item or quantity in order payload.' });
        return;
      }
      orderItems.push({ productId, quantity });
    }
  } else {
    const cart = await store.getCartForUser(req.user._id);
    orderItems = cart.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    }));
  }

  if (orderItems.length === 0) {
    res.status(400).json({ message: 'Your shopping cart is empty.' });
    return;
  }

  const result = await store.createOrderFromItems({
    user: req.user,
    items: orderItems,
    shippingAddress,
    paymentMethod,
  });

  if (result.error || !result.order) {
    res.status(400).json({ message: result.error || 'Could not create order.' });
    return;
  }

  // Save latest shipping address on user profile if not set yet
  if (!req.user.address?.street) {
    await store.updateUserProfile(req.user._id, {
      address: {
        street: shippingAddress.street,
        city: shippingAddress.city,
        state: shippingAddress.state,
        postalCode: shippingAddress.postalCode,
        country: shippingAddress.country,
        phone: shippingAddress.phone,
      },
    });
  }

  res.status(201).json({ order: result.order });
}

export async function getMyOrders(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  const orders = await store.listOrdersForUser(req.user._id);
  res.json({ orders });
}

export async function getOrderById(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  const id = asCleanString(req.params.id, 64);
  if (!id) {
    res.status(400).json({ message: 'Invalid order ID.' });
    return;
  }

  const order = await store.findOrderById(id);
  if (!order) {
    res.status(404).json({ message: 'Order not found.' });
    return;
  }

  // Enforce ownership or admin access
  if (order.userId !== req.user._id && req.user.role !== 'admin') {
    res.status(403).json({ message: 'You do not have permission to view this order.' });
    return;
  }

  res.json({ order });
}

export async function cancelMyOrder(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  const id = asCleanString(req.params.id, 64);
  if (!id) {
    res.status(400).json({ message: 'Invalid order ID.' });
    return;
  }

  const order = await store.findOrderById(id);
  if (!order) {
    res.status(404).json({ message: 'Order not found.' });
    return;
  }

  if (order.userId !== req.user._id && req.user.role !== 'admin') {
    res.status(403).json({ message: 'You cannot cancel another user’s order.' });
    return;
  }

  if (order.orderStatus !== 'Pending' && order.orderStatus !== 'Confirmed') {
    res.status(400).json({
      message: `Orders in "${order.orderStatus}" status can no longer be cancelled.`,
    });
    return;
  }

  const result = await store.updateOrderStatus(order._id, 'Cancelled');
  if (result.error || !result.order) {
    res.status(400).json({ message: result.error || 'Could not cancel order.' });
    return;
  }

  res.json({ order: result.order });
}

export async function getAdminOrders(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const orders = await store.listAllOrders();
  res.json({ orders });
}

export async function updateAdminOrderStatus(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const id = asCleanString(req.params.id, 64);
  const nextStatus = req.body?.orderStatus;

  if (!id) {
    res.status(400).json({ message: 'Invalid order ID.' });
    return;
  }
  if (!isValidOrderStatus(nextStatus)) {
    res.status(400).json({ message: 'Invalid order status value.' });
    return;
  }

  const result = await store.updateOrderStatus(id, nextStatus);
  if (result.error || !result.order) {
    res.status(404).json({ message: result.error || 'Order not found.' });
    return;
  }

  res.json({ order: result.order });
}

export async function getAdminStats(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const stats = await store.getAdminStats();
  res.json(stats);
}

export async function getAdminUsers(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const users = await store.listAllUsers();
  res.json({ users });
}
