import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { isMongoConnected } from '../config/db.ts';
import { SEED_PRODUCTS } from '../config/seed.ts';
import { UserModel } from '../models/User.ts';
import type { SafeUser, UserAddress, UserRecord, UserRole } from '../models/User.ts';
import { ProductModel } from '../models/Product.ts';
import type { ProductRecord } from '../models/Product.ts';
import { CartModel } from '../models/Cart.ts';
import type { CartRecord } from '../models/Cart.ts';
import { OrderModel } from '../models/Order.ts';
import type {
  OrderProductItem,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  ShippingAddress,
} from '../models/Order.ts';
import { generateId, generateOrderNumber } from '../utils/validation.ts';

interface LocalDbSchema {
  users: UserRecord[];
  products: ProductRecord[];
  carts: CartRecord[];
  orders: OrderRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'shopnest.db.json');

let localCache: LocalDbSchema | null = null;

function readLocalDb(): LocalDbSchema {
  if (localCache) return localCache;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<LocalDbSchema>;
      localCache = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        products: Array.isArray(parsed.products) ? parsed.products : [],
        carts: Array.isArray(parsed.carts) ? parsed.carts : [],
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      };
      return localCache;
    } catch {
      // Recreate clean state if corrupted
    }
  }
  localCache = { users: [], products: [], carts: [], orders: [] };
  writeLocalDb(localCache);
  return localCache;
}

function writeLocalDb(data: LocalDbSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  localCache = data;
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

export function toSafeUser(user: UserRecord): SafeUser {
  return {
    _id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    address: {
      street: user.address?.street ?? '',
      city: user.address?.city ?? '',
      state: user.address?.state ?? '',
      postalCode: user.address?.postalCode ?? '',
      country: user.address?.country ?? 'United States',
      phone: user.address?.phone ?? '',
    },
    createdAt:
      typeof user.createdAt === 'string'
        ? user.createdAt
        : new Date(user.createdAt).toISOString(),
  };
}

function normalizeMongoDoc<T extends { _id: unknown; createdAt?: unknown; updatedAt?: unknown }>(
  doc: T
): T & { _id: string } {
  const maybeMongoose = doc as unknown as { toObject?: () => Record<string, unknown> };
  const plain: Record<string, unknown> =
    typeof maybeMongoose.toObject === 'function'
      ? maybeMongoose.toObject()
      : { ...doc };
  plain._id = String(plain._id);
  if (plain.createdAt instanceof Date) {
    plain.createdAt = plain.createdAt.toISOString();
  }
  if (plain.updatedAt instanceof Date) {
    plain.updatedAt = plain.updatedAt.toISOString();
  }
  return plain as T & { _id: string };
}

function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

export const store = {
  async initAndSeed(): Promise<void> {
    if (isMongoConnected()) {
      const productCount = await ProductModel.countDocuments();
      if (productCount === 0) {
        await ProductModel.insertMany(SEED_PRODUCTS);
      }
      const envAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
      const envAdminPass = process.env.ADMIN_PASSWORD?.trim();
      if (envAdminEmail && envAdminPass && envAdminPass.length >= 6) {
        const hashed = await bcrypt.hash(envAdminPass, 12);
        const existing = await UserModel.findOne({ email: envAdminEmail });
        if (existing) {
          existing.role = 'admin';
          existing.password = hashed;
          await existing.save();
        } else {
          await UserModel.create({
            name: 'ShopNest Admin',
            email: envAdminEmail,
            password: hashed,
            role: 'admin',
          });
        }
      }
      return;
    }

    const db = readLocalDb();
    let changed = false;

    if (db.products.length === 0) {
      const now = Date.now();
      db.products = SEED_PRODUCTS.map((item, idx) => ({
        ...item,
        _id: generateId(),
        createdAt: new Date(now - (SEED_PRODUCTS.length - idx) * 86_400_000).toISOString(),
      }));
      changed = true;
    }

    const envAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const envAdminPass = process.env.ADMIN_PASSWORD?.trim();
    if (envAdminEmail && envAdminPass && envAdminPass.length >= 6) {
      const hashed = await bcrypt.hash(envAdminPass, 12);
      const existing = db.users.find((u) => u.email === envAdminEmail);
      if (existing) {
        existing.role = 'admin';
        existing.password = hashed;
      } else {
        db.users.push({
          _id: generateId(),
          name: 'ShopNest Admin',
          email: envAdminEmail,
          password: hashed,
          role: 'admin',
          address: {
            street: '',
            city: '',
            state: '',
            postalCode: '',
            country: 'United States',
            phone: '',
          },
          createdAt: new Date().toISOString(),
        });
      }
      changed = true;
    }

    if (changed) {
      writeLocalDb(db);
    }
  },

  // --- USERS ---
  async hasAnyAdmin(): Promise<boolean> {
    if (isMongoConnected()) {
      const count = await UserModel.countDocuments({ role: 'admin' });
      return count > 0;
    }
    const db = readLocalDb();
    return db.users.some((u) => u.role === 'admin');
  },

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (isMongoConnected()) {
      const doc = await UserModel.findOne({ email: normalized });
      return doc ? (normalizeMongoDoc(doc) as unknown as UserRecord) : null;
    }
    const db = readLocalDb();
    return db.users.find((u) => u.email === normalized) ?? null;
  },

  async findUserById(id: string): Promise<UserRecord | null> {
    if (isMongoConnected()) {
      if (!isValidObjectId(id)) return null;
      const doc = await UserModel.findById(id);
      return doc ? (normalizeMongoDoc(doc) as unknown as UserRecord) : null;
    }
    const db = readLocalDb();
    return db.users.find((u) => u._id === id) ?? null;
  },

  async createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
    role: UserRole;
    address?: Partial<UserAddress>;
  }): Promise<UserRecord> {
    const address: UserAddress = {
      street: input.address?.street ?? '',
      city: input.address?.city ?? '',
      state: input.address?.state ?? '',
      postalCode: input.address?.postalCode ?? '',
      country: input.address?.country ?? 'United States',
      phone: input.address?.phone ?? '',
    };

    if (isMongoConnected()) {
      const doc = await UserModel.create({
        name: input.name,
        email: input.email.toLowerCase(),
        password: input.passwordHash,
        role: input.role,
        address,
      });
      return normalizeMongoDoc(doc) as unknown as UserRecord;
    }

    const db = readLocalDb();
    const record: UserRecord = {
      _id: generateId(),
      name: input.name,
      email: input.email.toLowerCase(),
      password: input.passwordHash,
      role: input.role,
      address,
      createdAt: new Date().toISOString(),
    };
    db.users.push(record);
    writeLocalDb(db);
    return record;
  },

  async updateUserProfile(
    userId: string,
    updates: { name?: string; address?: Partial<UserAddress> }
  ): Promise<UserRecord | null> {
    if (isMongoConnected()) {
      if (!isValidObjectId(userId)) return null;
      const user = await UserModel.findById(userId);
      if (!user) return null;
      if (updates.name) user.name = updates.name;
      if (updates.address) {
        user.address = {
          street: updates.address.street ?? user.address?.street ?? '',
          city: updates.address.city ?? user.address?.city ?? '',
          state: updates.address.state ?? user.address?.state ?? '',
          postalCode: updates.address.postalCode ?? user.address?.postalCode ?? '',
          country: updates.address.country ?? user.address?.country ?? 'United States',
          phone: updates.address.phone ?? user.address?.phone ?? '',
        };
      }
      await user.save();
      return normalizeMongoDoc(user) as unknown as UserRecord;
    }

    const db = readLocalDb();
    const user = db.users.find((u) => u._id === userId);
    if (!user) return null;
    if (updates.name) user.name = updates.name;
    if (updates.address) {
      user.address = {
        street: updates.address.street ?? user.address.street,
        city: updates.address.city ?? user.address.city,
        state: updates.address.state ?? user.address.state,
        postalCode: updates.address.postalCode ?? user.address.postalCode,
        country: updates.address.country ?? user.address.country,
        phone: updates.address.phone ?? user.address.phone,
      };
    }
    writeLocalDb(db);
    return user;
  },

  async listAllUsers(): Promise<SafeUser[]> {
    if (isMongoConnected()) {
      const docs = await UserModel.find().sort({ createdAt: -1 });
      return docs.map((d) => toSafeUser(normalizeMongoDoc(d) as unknown as UserRecord));
    }
    const db = readLocalDb();
    return [...db.users]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toSafeUser);
  },

  // --- PRODUCTS ---
  async listProducts(filters: {
    search?: string;
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    inStock?: boolean;
    featured?: boolean;
    sort?: string;
  }): Promise<ProductRecord[]> {
    if (isMongoConnected()) {
      const query: Record<string, unknown> = {};
      if (filters.category && filters.category !== 'All') {
        query.category = filters.category;
      }
      if (filters.inStock) {
        query.stock = { $gt: 0 };
      }
      if (filters.featured) {
        query.featured = true;
      }
      if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
        const priceFilter: Record<string, number> = {};
        if (filters.minPrice !== undefined) priceFilter.$gte = filters.minPrice;
        if (filters.maxPrice !== undefined) priceFilter.$lte = filters.maxPrice;
        query.price = priceFilter;
      }
      if (filters.search) {
        const escaped = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        query.$or = [
          { name: { $regex: escaped, $options: 'i' } },
          { description: { $regex: escaped, $options: 'i' } },
          { category: { $regex: escaped, $options: 'i' } },
        ];
      }

      let sortSpec: Record<string, 1 | -1> = { createdAt: -1 };
      if (filters.sort === 'price_asc') sortSpec = { price: 1 };
      else if (filters.sort === 'price_desc') sortSpec = { price: -1 };
      else if (filters.sort === 'rating') sortSpec = { rating: -1 };

      const docs = await ProductModel.find(query).sort(sortSpec);
      return docs.map((d) => normalizeMongoDoc(d) as unknown as ProductRecord);
    }

    const db = readLocalDb();
    let list = [...db.products];

    if (filters.category && filters.category !== 'All') {
      const cat = filters.category.toLowerCase();
      list = list.filter((p) => p.category.toLowerCase() === cat);
    }
    if (filters.inStock) {
      list = list.filter((p) => p.stock > 0);
    }
    if (filters.featured) {
      list = list.filter((p) => p.featured);
    }
    if (filters.minPrice !== undefined) {
      list = list.filter((p) => p.price >= filters.minPrice!);
    }
    if (filters.maxPrice !== undefined) {
      list = list.filter((p) => p.price <= filters.maxPrice!);
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      );
    }

    if (filters.sort === 'price_asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (filters.sort === 'price_desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (filters.sort === 'rating') {
      list.sort((a, b) => b.rating - a.rating);
    } else {
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    return list;
  },

  async listCategories(): Promise<string[]> {
    if (isMongoConnected()) {
      const cats = await ProductModel.distinct('category');
      return (cats as string[]).sort((a, b) => a.localeCompare(b));
    }
    const db = readLocalDb();
    return Array.from(new Set(db.products.map((p) => p.category))).sort((a, b) =>
      a.localeCompare(b)
    );
  },

  async findProductById(id: string): Promise<ProductRecord | null> {
    if (isMongoConnected()) {
      if (!isValidObjectId(id)) return null;
      const doc = await ProductModel.findById(id);
      return doc ? (normalizeMongoDoc(doc) as unknown as ProductRecord) : null;
    }
    const db = readLocalDb();
    return db.products.find((p) => p._id === id) ?? null;
  },

  async createProduct(
    input: Omit<ProductRecord, '_id' | 'createdAt'>
  ): Promise<ProductRecord> {
    if (isMongoConnected()) {
      const doc = await ProductModel.create(input);
      return normalizeMongoDoc(doc) as unknown as ProductRecord;
    }
    const db = readLocalDb();
    const record: ProductRecord = {
      ...input,
      _id: generateId(),
      createdAt: new Date().toISOString(),
    };
    db.products.unshift(record);
    writeLocalDb(db);
    return record;
  },

  async updateProduct(
    id: string,
    updates: Partial<Omit<ProductRecord, '_id' | 'createdAt'>>
  ): Promise<ProductRecord | null> {
    if (isMongoConnected()) {
      if (!isValidObjectId(id)) return null;
      const doc = await ProductModel.findByIdAndUpdate(id, updates, {
        new: true,
        runValidators: true,
      });
      return doc ? (normalizeMongoDoc(doc) as unknown as ProductRecord) : null;
    }
    const db = readLocalDb();
    const idx = db.products.findIndex((p) => p._id === id);
    if (idx === -1) return null;
    db.products[idx] = { ...db.products[idx], ...updates };
    writeLocalDb(db);
    return db.products[idx];
  },

  async deleteProduct(id: string): Promise<boolean> {
    if (isMongoConnected()) {
      if (!isValidObjectId(id)) return false;
      const doc = await ProductModel.findByIdAndDelete(id);
      return Boolean(doc);
    }
    const db = readLocalDb();
    const initialLen = db.products.length;
    db.products = db.products.filter((p) => p._id !== id);
    if (db.products.length === initialLen) return false;
    // Clean deleted product out of user carts
    for (const cart of db.carts) {
      cart.items = cart.items.filter((i) => i.productId !== id);
    }
    writeLocalDb(db);
    return true;
  },

  // --- CART ---
  async getCartForUser(userId: string): Promise<{
    items: Array<{
      _id: string;
      productId: string;
      quantity: number;
      product: ProductRecord;
    }>;
    subtotal: number;
    itemCount: number;
    updatedAt: string;
  }> {
    let rawItems: Array<{ _id: string; productId: string; quantity: number }> = [];
    let updatedAt = new Date().toISOString();

    if (isMongoConnected()) {
      if (isValidObjectId(userId)) {
        const cart = await CartModel.findOne({ userId });
        if (cart) {
          updatedAt = cart.updatedAt ? new Date(cart.updatedAt).toISOString() : updatedAt;
          rawItems = cart.items.map((item: { _id: unknown; productId: unknown; quantity: number }) => ({
            _id: String(item._id),
            productId: String(item.productId),
            quantity: item.quantity,
          }));
        }
      }
    } else {
      const db = readLocalDb();
      const cart = db.carts.find((c) => c.userId === userId);
      if (cart) {
        rawItems = cart.items;
        updatedAt = cart.updatedAt;
      }
    }

    const hydrated: Array<{
      _id: string;
      productId: string;
      quantity: number;
      product: ProductRecord;
    }> = [];

    for (const item of rawItems) {
      const product = await this.findProductById(item.productId);
      if (product) {
        hydrated.push({
          _id: item._id,
          productId: product._id,
          quantity: item.quantity,
          product,
        });
      }
    }

    const subtotal =
      Math.round(
        hydrated.reduce((sum, i) => sum + i.product.price * i.quantity, 0) * 100
      ) / 100;
    const itemCount = hydrated.reduce((sum, i) => sum + i.quantity, 0);

    return { items: hydrated, subtotal, itemCount, updatedAt };
  },

  async addToCart(
    userId: string,
    productId: string,
    quantity: number
  ): Promise<{ error?: string }> {
    const product = await this.findProductById(productId);
    if (!product) return { error: 'Product not found' };
    if (product.stock < 1) return { error: 'Product is currently out of stock' };

    if (isMongoConnected()) {
      if (!isValidObjectId(userId) || !isValidObjectId(productId)) {
        return { error: 'Invalid identifier' };
      }
      let cart = await CartModel.findOne({ userId });
      if (!cart) {
        if (quantity > product.stock) {
          return { error: `Only ${product.stock} units available in stock` };
        }
        await CartModel.create({
          userId,
          items: [{ productId, quantity }],
        });
        return {};
      }
      const existing = cart.items.find(
        (i: { productId: unknown }) => String(i.productId) === productId
      );
      const nextQty = existing ? existing.quantity + quantity : quantity;
      if (nextQty > product.stock) {
        return { error: `Only ${product.stock} units available in stock` };
      }
      if (existing) {
        existing.quantity = nextQty;
      } else {
        cart.items.push({ productId, quantity });
      }
      await cart.save();
      return {};
    }

    const db = readLocalDb();
    let cart = db.carts.find((c) => c.userId === userId);
    if (!cart) {
      if (quantity > product.stock) {
        return { error: `Only ${product.stock} units available in stock` };
      }
      cart = {
        _id: generateId(),
        userId,
        items: [{ _id: generateId(), productId, quantity }],
        updatedAt: new Date().toISOString(),
      };
      db.carts.push(cart);
      writeLocalDb(db);
      return {};
    }

    const existing = cart.items.find((i) => i.productId === productId);
    const nextQty = existing ? existing.quantity + quantity : quantity;
    if (nextQty > product.stock) {
      return { error: `Only ${product.stock} units available in stock` };
    }
    if (existing) {
      existing.quantity = nextQty;
    } else {
      cart.items.push({ _id: generateId(), productId, quantity });
    }
    cart.updatedAt = new Date().toISOString();
    writeLocalDb(db);
    return {};
  },

  async updateCartItemQuantity(
    userId: string,
    itemId: string,
    quantity: number
  ): Promise<{ error?: string }> {
    if (isMongoConnected()) {
      if (!isValidObjectId(userId)) return { error: 'Invalid user' };
      const cart = await CartModel.findOne({ userId });
      if (!cart) return { error: 'Cart not found' };
      const item = cart.items.find(
        (i: { _id: unknown; productId: unknown }) =>
          String(i._id) === itemId || String(i.productId) === itemId
      );
      if (!item) return { error: 'Cart item not found' };
      const product = await this.findProductById(String(item.productId));
      if (!product) return { error: 'Product no longer exists' };
      if (quantity > product.stock) {
        return { error: `Only ${product.stock} units available in stock` };
      }
      item.quantity = quantity;
      await cart.save();
      return {};
    }

    const db = readLocalDb();
    const cart = db.carts.find((c) => c.userId === userId);
    if (!cart) return { error: 'Cart not found' };
    const item = cart.items.find(
      (i) => i._id === itemId || i.productId === itemId
    );
    if (!item) return { error: 'Cart item not found' };
    const product = await this.findProductById(item.productId);
    if (!product) return { error: 'Product no longer exists' };
    if (quantity > product.stock) {
      return { error: `Only ${product.stock} units available in stock` };
    }
    item.quantity = quantity;
    cart.updatedAt = new Date().toISOString();
    writeLocalDb(db);
    return {};
  },

  async removeCartItem(userId: string, itemId: string): Promise<boolean> {
    if (isMongoConnected()) {
      if (!isValidObjectId(userId)) return false;
      const cart = await CartModel.findOne({ userId });
      if (!cart) return false;
      const before = cart.items.length;
      cart.items = cart.items.filter(
        (i: { _id: unknown; productId: unknown }) =>
          String(i._id) !== itemId && String(i.productId) !== itemId
      );
      if (cart.items.length === before) return false;
      await cart.save();
      return true;
    }

    const db = readLocalDb();
    const cart = db.carts.find((c) => c.userId === userId);
    if (!cart) return false;
    const before = cart.items.length;
    cart.items = cart.items.filter(
      (i) => i._id !== itemId && i.productId !== itemId
    );
    if (cart.items.length === before) return false;
    cart.updatedAt = new Date().toISOString();
    writeLocalDb(db);
    return true;
  },

  async clearCart(userId: string): Promise<void> {
    if (isMongoConnected()) {
      if (!isValidObjectId(userId)) return;
      await CartModel.findOneAndUpdate({ userId }, { items: [] });
      return;
    }
    const db = readLocalDb();
    const cart = db.carts.find((c) => c.userId === userId);
    if (cart) {
      cart.items = [];
      cart.updatedAt = new Date().toISOString();
      writeLocalDb(db);
    }
  },

  // --- ORDERS ---
  async createOrderFromItems(input: {
    user: UserRecord;
    items: Array<{ productId: string; quantity: number }>;
    shippingAddress: ShippingAddress;
    paymentMethod: 'Demo Card Sandbox' | 'Cash on Delivery';
  }): Promise<{ order?: OrderRecord; error?: string }> {
    if (input.items.length === 0) {
      return { error: 'Cannot place an order with an empty cart' };
    }

    // Aggregate quantities per product to prevent duplicate-item stock bypass
    const merged = new Map<string, number>();
    for (const item of input.items) {
      merged.set(item.productId, (merged.get(item.productId) ?? 0) + item.quantity);
    }

    const verifiedProducts: OrderProductItem[] = [];
    let subtotal = 0;

    for (const [productId, quantity] of merged.entries()) {
      const product = await this.findProductById(productId);
      if (!product) {
        return { error: 'One or more products in your cart are no longer available' };
      }
      if (product.stock < quantity) {
        return {
          error: `Insufficient stock for "${product.name}" (${product.stock} left)`,
        };
      }
      const lineTotal = product.price * quantity;
      subtotal += lineTotal;
      verifiedProducts.push({
        productId: product._id,
        name: product.name,
        image: product.image,
        price: product.price,
        quantity,
      });
    }

    subtotal = Math.round(subtotal * 100) / 100;
    const shippingCost = subtotal >= 150 ? 0 : 12;
    const totalAmount = Math.round((subtotal + shippingCost) * 100) / 100;
    const paymentStatus: PaymentStatus =
      input.paymentMethod === 'Cash on Delivery'
        ? 'Pending (COD)'
        : 'Paid (Sandbox)';
    const orderStatus: OrderStatus =
      input.paymentMethod === 'Demo Card Sandbox' ? 'Confirmed' : 'Pending';
    const orderNumber = generateOrderNumber();

    if (isMongoConnected()) {
      // Atomic conditional stock decrement per product
      const decremented: Array<{ productId: string; quantity: number }> = [];
      for (const item of verifiedProducts) {
        const updated = await ProductModel.findOneAndUpdate(
          { _id: item.productId, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { new: true }
        );
        if (!updated) {
          // Rollback already-decremented items
          for (const prev of decremented) {
            await ProductModel.findByIdAndUpdate(prev.productId, {
              $inc: { stock: prev.quantity },
            });
          }
          return { error: `Stock changed for "${item.name}". Please review your cart.` };
        }
        decremented.push({ productId: item.productId, quantity: item.quantity });
      }

      const doc = await OrderModel.create({
        orderNumber,
        userId: input.user._id,
        customerName: input.user.name,
        customerEmail: input.user.email,
        products: verifiedProducts,
        shippingAddress: input.shippingAddress,
        subtotal,
        shippingCost,
        totalAmount,
        paymentMethod: input.paymentMethod,
        paymentStatus,
        orderStatus,
      });

      await this.clearCart(input.user._id);
      return { order: normalizeMongoDoc(doc) as unknown as OrderRecord };
    }

    const db = readLocalDb();
    // Re-check stock atomically in single-threaded local store before mutating
    for (const item of verifiedProducts) {
      const prod = db.products.find((p) => p._id === item.productId);
      if (!prod || prod.stock < item.quantity) {
        return { error: `Insufficient stock for "${item.name}"` };
      }
    }
    for (const item of verifiedProducts) {
      const prod = db.products.find((p) => p._id === item.productId)!;
      prod.stock -= item.quantity;
    }

    const order: OrderRecord = {
      _id: generateId(),
      orderNumber,
      userId: input.user._id,
      customerName: input.user.name,
      customerEmail: input.user.email,
      products: verifiedProducts,
      shippingAddress: input.shippingAddress,
      subtotal,
      shippingCost,
      totalAmount,
      paymentMethod: input.paymentMethod,
      paymentStatus,
      orderStatus,
      createdAt: new Date().toISOString(),
    };

    db.orders.unshift(order);
    const cart = db.carts.find((c) => c.userId === input.user._id);
    if (cart) {
      cart.items = [];
      cart.updatedAt = new Date().toISOString();
    }
    writeLocalDb(db);
    return { order };
  },

  async listOrdersForUser(userId: string): Promise<OrderRecord[]> {
    if (isMongoConnected()) {
      if (!isValidObjectId(userId)) return [];
      const docs = await OrderModel.find({ userId }).sort({ createdAt: -1 });
      return docs.map((d) => normalizeMongoDoc(d) as unknown as OrderRecord);
    }
    const db = readLocalDb();
    return db.orders
      .filter((o) => o.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async findOrderById(id: string): Promise<OrderRecord | null> {
    if (isMongoConnected()) {
      const doc = isValidObjectId(id)
        ? await OrderModel.findById(id)
        : await OrderModel.findOne({ orderNumber: id });
      return doc ? (normalizeMongoDoc(doc) as unknown as OrderRecord) : null;
    }
    const db = readLocalDb();
    return db.orders.find((o) => o._id === id || o.orderNumber === id) ?? null;
  },

  async listAllOrders(): Promise<OrderRecord[]> {
    if (isMongoConnected()) {
      const docs = await OrderModel.find().sort({ createdAt: -1 });
      return docs.map((d) => normalizeMongoDoc(d) as unknown as OrderRecord);
    }
    const db = readLocalDb();
    return [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async updateOrderStatus(
    orderId: string,
    nextStatus: OrderStatus
  ): Promise<{ order?: OrderRecord; error?: string }> {
    const existing = await this.findOrderById(orderId);
    if (!existing) return { error: 'Order not found' };

    const wasCancelled = existing.orderStatus === 'Cancelled';
    const becomingCancelled = nextStatus === 'Cancelled' && !wasCancelled;

    if (isMongoConnected()) {
      const doc = await OrderModel.findById(existing._id);
      if (!doc) return { error: 'Order not found' };
      doc.orderStatus = nextStatus;
      if (becomingCancelled) {
        if (doc.paymentStatus === 'Paid (Sandbox)') {
          doc.paymentStatus = 'Refunded';
        }
        for (const item of doc.products) {
          await ProductModel.findByIdAndUpdate(item.productId, {
            $inc: { stock: item.quantity },
          });
        }
      }
      await doc.save();
      return { order: normalizeMongoDoc(doc) as unknown as OrderRecord };
    }

    const db = readLocalDb();
    const target = db.orders.find((o) => o._id === existing._id);
    if (!target) return { error: 'Order not found' };
    target.orderStatus = nextStatus;
    if (becomingCancelled) {
      if (target.paymentStatus === 'Paid (Sandbox)') {
        target.paymentStatus = 'Refunded';
      }
      for (const item of target.products) {
        const prod = db.products.find((p) => p._id === item.productId);
        if (prod) prod.stock += item.quantity;
      }
    }
    writeLocalDb(db);
    return { order: target };
  },

  async getAdminStats(): Promise<{
    totalProducts: number;
    totalOrders: number;
    totalUsers: number;
    totalRevenue: number;
    lowStockProducts: ProductRecord[];
    recentOrders: OrderRecord[];
    statusBreakdown: Record<OrderStatus, number>;
  }> {
    const [products, orders, users] = await Promise.all([
      this.listProducts({}),
      this.listAllOrders(),
      this.listAllUsers(),
    ]);

    const statusBreakdown: Record<OrderStatus, number> = {
      Pending: 0,
      Confirmed: 0,
      Processing: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
    };

    let totalRevenue = 0;
    for (const order of orders) {
      statusBreakdown[order.orderStatus] =
        (statusBreakdown[order.orderStatus] ?? 0) + 1;
      if (order.orderStatus !== 'Cancelled') {
        totalRevenue += order.totalAmount;
      }
    }

    return {
      totalProducts: products.length,
      totalOrders: orders.length,
      totalUsers: users.length,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      lowStockProducts: products
        .filter((p) => p.stock <= 10)
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 6),
      recentOrders: orders.slice(0, 8),
      statusBreakdown,
    };
  },
};
