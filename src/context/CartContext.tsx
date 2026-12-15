import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { cartApi, extractApiError } from '../services/api';
import type { CartItem, Product } from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface CartContextValue {
  items: CartItem[];
  subtotal: number;
  shippingCost: number;
  totalAmount: number;
  itemCount: number;
  loading: boolean;
  addToCart: (product: Product, quantity?: number) => Promise<boolean>;
  updateQuantity: (itemId: string, quantity: number) => Promise<boolean>;
  removeItem: (itemId: string) => Promise<void>;
  refreshCart: () => Promise<void>;
  clearLocalCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function computeTotals(items: CartItem[]) {
  const subtotal =
    Math.round(
      items.reduce((sum, item) => sum + item.product.price * item.quantity, 0) *
        100
    ) / 100;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const shippingCost = subtotal === 0 ? 0 : subtotal >= 150 ? 0 : 12;
  const totalAmount = Math.round((subtotal + shippingCost) * 100) / 100;
  return { subtotal, itemCount, shippingCost, totalAmount };
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const guestItemsRef = useRef<CartItem[]>([]);
  const prevAuthRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isAuthenticated) {
      guestItemsRef.current = items;
    }
  }, [items, isAuthenticated]);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const data = await cartApi.get();
      setItems(data.items);
    } catch {
      // keep current state on transient failure
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // Sync guest cart items into persisted server cart upon sign-in, and clear on sign-out
  useEffect(() => {
    const syncOnAuthChange = async () => {
      if (isAuthenticated && user) {
        setLoading(true);
        try {
          const pendingGuest = guestItemsRef.current;
          if (pendingGuest.length > 0) {
            for (const g of pendingGuest) {
              try {
                await cartApi.add(g.productId, g.quantity);
              } catch {
                // ignore individual stock overflow during guest merge
              }
            }
            guestItemsRef.current = [];
          }
          const serverCart = await cartApi.get();
          setItems(serverCart.items);
        } catch {
          setItems([]);
        } finally {
          setLoading(false);
        }
      } else if (prevAuthRef.current && !isAuthenticated) {
        // Logged out: clear authenticated cart from UI
        setItems([]);
        guestItemsRef.current = [];
      }
      prevAuthRef.current = isAuthenticated;
    };

    void syncOnAuthChange();
  }, [isAuthenticated, user]);

  const addToCart = useCallback(
    async (product: Product, quantity = 1): Promise<boolean> => {
      if (quantity < 1) return false;
      if (product.stock < 1) {
        showToast('This item is currently out of stock.', 'error');
        return false;
      }

      if (isAuthenticated) {
        try {
          const updated = await cartApi.add(product._id, quantity);
          setItems(updated.items);
          showToast(`Added ${product.name} to cart`, 'success');
          return true;
        } catch (err) {
          showToast(extractApiError(err, 'Could not add item to cart'), 'error');
          return false;
        }
      }

      // Guest session in-memory cart with stock validation
      let exceeded = false;
      setItems((prev) => {
        const existing = prev.find((i) => i.productId === product._id);
        const nextQty = (existing?.quantity ?? 0) + quantity;
        if (nextQty > product.stock) {
          exceeded = true;
          return prev;
        }
        if (existing) {
          return prev.map((i) =>
            i.productId === product._id ? { ...i, quantity: nextQty, product } : i
          );
        }
        return [
          ...prev,
          {
            _id: product._id,
            productId: product._id,
            quantity,
            product,
          },
        ];
      });

      if (exceeded) {
        showToast(`Only ${product.stock} units available in stock`, 'error');
        return false;
      }

      showToast(`Added ${product.name} to cart`, 'success');
      return true;
    },
    [isAuthenticated, showToast]
  );

  const updateQuantity = useCallback(
    async (itemId: string, quantity: number): Promise<boolean> => {
      if (quantity < 1) return false;

      if (isAuthenticated) {
        try {
          const updated = await cartApi.update(itemId, quantity);
          setItems(updated.items);
          return true;
        } catch (err) {
          showToast(extractApiError(err, 'Could not update quantity'), 'error');
          return false;
        }
      }

      let exceeded = false;
      let maxStock = 0;
      setItems((prev) =>
        prev.map((item) => {
          if (item._id !== itemId && item.productId !== itemId) return item;
          if (quantity > item.product.stock) {
            exceeded = true;
            maxStock = item.product.stock;
            return item;
          }
          return { ...item, quantity };
        })
      );
      if (exceeded) {
        showToast(`Only ${maxStock} units available in stock`, 'error');
        return false;
      }
      return true;
    },
    [isAuthenticated, showToast]
  );

  const removeItem = useCallback(
    async (itemId: string): Promise<void> => {
      if (isAuthenticated) {
        try {
          const updated = await cartApi.remove(itemId);
          setItems(updated.items);
          showToast('Removed item from cart', 'neutral');
        } catch (err) {
          showToast(extractApiError(err, 'Could not remove item'), 'error');
        }
        return;
      }

      setItems((prev) =>
        prev.filter((item) => item._id !== itemId && item.productId !== itemId)
      );
      showToast('Removed item from cart', 'neutral');
    },
    [isAuthenticated, showToast]
  );

  const clearLocalCart = useCallback(() => {
    setItems([]);
    guestItemsRef.current = [];
  }, []);

  const totals = computeTotals(items);

  return (
    <CartContext.Provider
      value={{
        items,
        subtotal: totals.subtotal,
        shippingCost: totals.shippingCost,
        totalAmount: totals.totalAmount,
        itemCount: totals.itemCount,
        loading,
        addToCart,
        updateQuantity,
        removeItem,
        refreshCart,
        clearLocalCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
