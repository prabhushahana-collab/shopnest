export type UserRole = 'customer' | 'admin';

export interface UserAddress {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  address: UserAddress;
  createdAt: string;
}

export interface Product {
  _id: string;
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
  createdAt: string;
}

export interface CartItem {
  _id: string;
  productId: string;
  quantity: number;
  product: Product;
}

export interface CartState {
  items: CartItem[];
  subtotal: number;
  itemCount: number;
  updatedAt?: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentStatus = 'Paid (Sandbox)' | 'Pending (COD)' | 'Refunded';

export interface OrderProductItem {
  productId: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  products: OrderProductItem[];
  shippingAddress: ShippingAddress;
  subtotal: number;
  shippingCost: number;
  totalAmount: number;
  paymentMethod: 'Demo Card Sandbox' | 'Cash on Delivery';
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  createdAt: string;
}

export interface AdminStats {
  totalProducts: number;
  totalOrders: number;
  totalUsers: number;
  totalRevenue: number;
  lowStockProducts: Product[];
  recentOrders: Order[];
  statusBreakdown: Record<OrderStatus, number>;
}
