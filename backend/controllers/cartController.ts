import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { store } from '../repositories/store.ts';
import { asCleanString, asPositiveInt } from '../utils/validation.ts';

export async function getCart(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  const cart = await store.getCartForUser(req.user._id);
  res.json(cart);
}

export async function addToCart(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  const productId = asCleanString(req.body?.productId, 64);
  const quantity = asPositiveInt(req.body?.quantity ?? 1);

  if (!productId) {
    res.status(400).json({ message: 'Product ID is required.' });
    return;
  }
  if (!quantity) {
    res.status(400).json({ message: 'Quantity must be a positive whole number.' });
    return;
  }

  const result = await store.addToCart(req.user._id, productId, quantity);
  if (result.error) {
    res.status(400).json({ message: result.error });
    return;
  }

  const cart = await store.getCartForUser(req.user._id);
  res.status(201).json(cart);
}

export async function updateCartItem(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  const itemId = asCleanString(req.params.itemId, 64);
  const quantity = asPositiveInt(req.body?.quantity);

  if (!itemId) {
    res.status(400).json({ message: 'Cart item ID is required.' });
    return;
  }
  if (!quantity) {
    res.status(400).json({ message: 'Quantity must be at least 1.' });
    return;
  }

  const result = await store.updateCartItemQuantity(req.user._id, itemId, quantity);
  if (result.error) {
    res.status(400).json({ message: result.error });
    return;
  }

  const cart = await store.getCartForUser(req.user._id);
  res.json(cart);
}

export async function removeCartItem(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  const itemId = asCleanString(req.params.itemId, 64);
  if (!itemId) {
    res.status(400).json({ message: 'Cart item ID is required.' });
    return;
  }

  const removed = await store.removeCartItem(req.user._id, itemId);
  if (!removed) {
    res.status(404).json({ message: 'Cart item not found.' });
    return;
  }

  const cart = await store.getCartForUser(req.user._id);
  res.json(cart);
}
