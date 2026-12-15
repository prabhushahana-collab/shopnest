import type { Request, Response } from 'express';
import { store } from '../repositories/store.ts';
import {
  asCleanString,
  asNonNegativeInt,
  asNonNegativeNumber,
  isValidImageSrc,
} from '../utils/validation.ts';

export async function getProducts(req: Request, res: Response): Promise<void> {
  const search = asCleanString(req.query.search, 120) ?? undefined;
  const category = asCleanString(req.query.category, 60) ?? undefined;
  const sort = asCleanString(req.query.sort, 30) ?? 'newest';
  const inStock = req.query.inStock === 'true';
  const featured = req.query.featured === 'true';

  const minPriceRaw = req.query.minPrice;
  const maxPriceRaw = req.query.maxPrice;
  const minPrice =
    minPriceRaw !== undefined && minPriceRaw !== ''
      ? asNonNegativeNumber(minPriceRaw) ?? undefined
      : undefined;
  const maxPrice =
    maxPriceRaw !== undefined && maxPriceRaw !== ''
      ? asNonNegativeNumber(maxPriceRaw) ?? undefined
      : undefined;

  const products = await store.listProducts({
    search,
    category,
    minPrice,
    maxPrice,
    inStock,
    featured,
    sort,
  });

  res.json({ products, count: products.length });
}

export async function getCategories(_req: Request, res: Response): Promise<void> {
  const categories = await store.listCategories();
  res.json({ categories });
}

export async function getProductById(req: Request, res: Response): Promise<void> {
  const id = asCleanString(req.params.id, 64);
  if (!id) {
    res.status(400).json({ message: 'Invalid product ID.' });
    return;
  }
  const product = await store.findProductById(id);
  if (!product) {
    res.status(404).json({ message: 'Product not found.' });
    return;
  }
  res.json({ product });
}

export async function createProduct(req: Request, res: Response): Promise<void> {
  const name = asCleanString(req.body?.name, 140);
  const description = asCleanString(req.body?.description, 2000);
  const category = asCleanString(req.body?.category, 60);
  const price = asNonNegativeNumber(req.body?.price);
  const stock = asNonNegativeInt(req.body?.stock);
  const ratingRaw =
    req.body?.rating !== undefined ? asNonNegativeNumber(req.body.rating) : 4.7;
  const imageInput = asCleanString(req.body?.image, 1000) || 'svg:generic';
  const sku =
    asCleanString(req.body?.sku, 40) ||
    `SN-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const featured = Boolean(req.body?.featured);
  const specsRaw = Array.isArray(req.body?.specs) ? req.body.specs : [];
  const specs = specsRaw
    .map((s: unknown) => asCleanString(s, 140))
    .filter((s: string | null): s is string => Boolean(s))
    .slice(0, 8);

  if (!name || name.length < 2) {
    res.status(400).json({ message: 'Product name is required (min 2 characters).' });
    return;
  }
  if (!description || description.length < 10) {
    res.status(400).json({ message: 'Product description must be at least 10 characters.' });
    return;
  }
  if (!category) {
    res.status(400).json({ message: 'Product category is required.' });
    return;
  }
  if (price === null || price <= 0) {
    res.status(400).json({ message: 'Price must be a valid positive number.' });
    return;
  }
  if (stock === null) {
    res.status(400).json({ message: 'Stock must be a non-negative integer.' });
    return;
  }
  if (!isValidImageSrc(imageInput)) {
    res.status(400).json({
      message: 'Image must be a valid https:// URL or ShopNest studio preset.',
    });
    return;
  }

  const rating = ratingRaw !== null ? Math.min(5, Math.max(0, ratingRaw)) : 4.7;

  const product = await store.createProduct({
    name,
    description,
    price,
    category,
    image: imageInput,
    stock,
    rating,
    featured,
    sku,
    specs,
  });

  res.status(201).json({ product });
}

export async function updateProduct(req: Request, res: Response): Promise<void> {
  const id = asCleanString(req.params.id, 64);
  if (!id) {
    res.status(400).json({ message: 'Invalid product ID.' });
    return;
  }

  const updates: Record<string, unknown> = {};

  if (req.body?.name !== undefined) {
    const name = asCleanString(req.body.name, 140);
    if (!name || name.length < 2) {
      res.status(400).json({ message: 'Product name must be at least 2 characters.' });
      return;
    }
    updates.name = name;
  }

  if (req.body?.description !== undefined) {
    const description = asCleanString(req.body.description, 2000);
    if (!description || description.length < 10) {
      res.status(400).json({ message: 'Description must be at least 10 characters.' });
      return;
    }
    updates.description = description;
  }

  if (req.body?.category !== undefined) {
    const category = asCleanString(req.body.category, 60);
    if (!category) {
      res.status(400).json({ message: 'Category cannot be empty.' });
      return;
    }
    updates.category = category;
  }

  if (req.body?.price !== undefined) {
    const price = asNonNegativeNumber(req.body.price);
    if (price === null || price <= 0) {
      res.status(400).json({ message: 'Price must be a valid positive number.' });
      return;
    }
    updates.price = price;
  }

  if (req.body?.stock !== undefined) {
    const stock = asNonNegativeInt(req.body.stock);
    if (stock === null) {
      res.status(400).json({ message: 'Stock must be a non-negative integer.' });
      return;
    }
    updates.stock = stock;
  }

  if (req.body?.rating !== undefined) {
    const rating = asNonNegativeNumber(req.body.rating);
    if (rating === null || rating > 5) {
      res.status(400).json({ message: 'Rating must be between 0 and 5.' });
      return;
    }
    updates.rating = rating;
  }

  if (req.body?.image !== undefined) {
    const image = asCleanString(req.body.image, 1000);
    if (!image || !isValidImageSrc(image)) {
      res.status(400).json({
        message: 'Image must be a valid https:// URL or ShopNest studio preset.',
      });
      return;
    }
    updates.image = image;
  }

  if (req.body?.featured !== undefined) {
    updates.featured = Boolean(req.body.featured);
  }

  if (req.body?.sku !== undefined) {
    const sku = asCleanString(req.body.sku, 40);
    if (sku) updates.sku = sku;
  }

  if (Array.isArray(req.body?.specs)) {
    updates.specs = req.body.specs
      .map((s: unknown) => asCleanString(s, 140))
      .filter((s: string | null): s is string => Boolean(s))
      .slice(0, 8);
  }

  const product = await store.updateProduct(id, updates);
  if (!product) {
    res.status(404).json({ message: 'Product not found.' });
    return;
  }

  res.json({ product });
}

export async function deleteProduct(req: Request, res: Response): Promise<void> {
  const id = asCleanString(req.params.id, 64);
  if (!id) {
    res.status(400).json({ message: 'Invalid product ID.' });
    return;
  }
  const removed = await store.deleteProduct(id);
  if (!removed) {
    res.status(404).json({ message: 'Product not found.' });
    return;
  }
  res.json({ message: 'Product deleted successfully.' });
}
