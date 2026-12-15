import axios from 'axios';
import type {
  AdminStats,
  CartState,
  Order,
  OrderStatus,
  Product,
  ShippingAddress,
  User,
  UserAddress,
} from '../types';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

const baseURL =
  import.meta.env.VITE_API_URL?.trim() || '/api';

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

export function extractApiError(error: unknown, fallback = 'Something went wrong.'): string {
  if (axios.isAxiosError(error)) {
    const msg = error.response?.data?.message;
    if (typeof msg === 'string' && msg.trim()) return msg;
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export const authApi = {
  async getAdminStatus(): Promise<{ adminConfigured: boolean; envManaged: boolean }> {
    const { data } = await apiClient.get('/auth/admin-status');
    return data;
  },
  async setupInitialAdmin(payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ token: string; user: User }> {
    const { data } = await apiClient.post('/auth/setup-admin', payload);
    return data;
  },
  async register(payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ token: string; user: User }> {
    const { data } = await apiClient.post('/auth/register', payload);
    return data;
  },
  async login(payload: {
    email: string;
    password: string;
  }): Promise<{ token: string; user: User }> {
    const { data } = await apiClient.post('/auth/login', payload);
    return data;
  },
  async getProfile(): Promise<{ user: User }> {
    const { data } = await apiClient.get('/auth/profile');
    return data;
  },
  async updateProfile(payload: {
    name?: string;
    address?: Partial<UserAddress>;
  }): Promise<{ user: User }> {
    const { data } = await apiClient.put('/auth/profile', payload);
    return data;
  },
};

export const productsApi = {
  async list(params?: {
    search?: string;
    category?: string;
    minPrice?: string | number;
    maxPrice?: string | number;
    inStock?: boolean;
    featured?: boolean;
    sort?: string;
  }): Promise<{ products: Product[]; count: number }> {
    const cleanParams: Record<string, string | number | boolean> = {};
    if (params?.search) cleanParams.search = params.search;
    if (params?.category && params.category !== 'All') cleanParams.category = params.category;
    if (params?.minPrice !== undefined && params.minPrice !== '') {
      cleanParams.minPrice = params.minPrice;
    }
    if (params?.maxPrice !== undefined && params.maxPrice !== '') {
      cleanParams.maxPrice = params.maxPrice;
    }
    if (params?.inStock) cleanParams.inStock = true;
    if (params?.featured) cleanParams.featured = true;
    if (params?.sort) cleanParams.sort = params.sort;

    const { data } = await apiClient.get('/products', { params: cleanParams });
    return data;
  },
  async categories(): Promise<{ categories: string[] }> {
    const { data } = await apiClient.get('/products/categories');
    return data;
  },
  async getById(id: string): Promise<{ product: Product }> {
    const { data } = await apiClient.get(`/products/${encodeURIComponent(id)}`);
    return data;
  },
  async create(payload: {
    name: string;
    description: string;
    price: number;
    category: string;
    image: string;
    stock: number;
    rating?: number;
    featured?: boolean;
    sku?: string;
    specs?: string[];
  }): Promise<{ product: Product }> {
    const { data } = await apiClient.post('/products', payload);
    return data;
  },
  async update(
    id: string,
    payload: Partial<{
      name: string;
      description: string;
      price: number;
      category: string;
      image: string;
      stock: number;
      rating: number;
      featured: boolean;
      sku: string;
      specs: string[];
    }>
  ): Promise<{ product: Product }> {
    const { data } = await apiClient.put(`/products/${encodeURIComponent(id)}`, payload);
    return data;
  },
  async remove(id: string): Promise<{ message: string }> {
    const { data } = await apiClient.delete(`/products/${encodeURIComponent(id)}`);
    return data;
  },
};

export const cartApi = {
  async get(): Promise<CartState> {
    const { data } = await apiClient.get('/cart');
    return data;
  },
  async add(productId: string, quantity = 1): Promise<CartState> {
    const { data } = await apiClient.post('/cart', { productId, quantity });
    return data;
  },
  async update(itemId: string, quantity: number): Promise<CartState> {
    const { data } = await apiClient.put(`/cart/${encodeURIComponent(itemId)}`, {
      quantity,
    });
    return data;
  },
  async remove(itemId: string): Promise<CartState> {
    const { data } = await apiClient.delete(`/cart/${encodeURIComponent(itemId)}`);
    return data;
  },
};

export const ordersApi = {
  async create(payload: {
    shippingAddress: ShippingAddress;
    paymentMethod: 'Demo Card Sandbox' | 'Cash on Delivery';
  }): Promise<{ order: Order }> {
    const { data } = await apiClient.post('/orders', payload);
    return data;
  },
  async myOrders(): Promise<{ orders: Order[] }> {
    const { data } = await apiClient.get('/orders/my-orders');
    return data;
  },
  async getById(id: string): Promise<{ order: Order }> {
    const { data } = await apiClient.get(`/orders/${encodeURIComponent(id)}`);
    return data;
  },
  async cancel(id: string): Promise<{ order: Order }> {
    const { data } = await apiClient.post(`/orders/${encodeURIComponent(id)}/cancel`);
    return data;
  },
};

export const adminApi = {
  async stats(): Promise<AdminStats> {
    const { data } = await apiClient.get('/admin/stats');
    return data;
  },
  async orders(): Promise<{ orders: Order[] }> {
    const { data } = await apiClient.get('/admin/orders');
    return data;
  },
  async updateOrderStatus(
    orderId: string,
    orderStatus: OrderStatus
  ): Promise<{ order: Order }> {
    const { data } = await apiClient.put(
      `/admin/orders/${encodeURIComponent(orderId)}/status`,
      { orderStatus }
    );
    return data;
  },
  async users(): Promise<{ users: User[] }> {
    const { data } = await apiClient.get('/admin/users');
    return data;
  },
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(iso));
}
