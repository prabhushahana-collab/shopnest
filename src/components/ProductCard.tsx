import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check } from 'lucide-react';
import type { Product } from '../types';
import { formatCurrency } from '../services/api';
import { useCart } from '../context/CartContext';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const outOfStock = product.stock <= 0;

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock || adding) return;
    setAdding(true);
    const ok = await addToCart(product, 1);
    setAdding(false);
    if (ok) {
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1400);
    }
  };

  return (
    <article className="group flex flex-col bg-white border border-slate-200/80 rounded-xl overflow-hidden transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:shadow-md">
      <Link
        to={`/products/${product._id}`}
        className="block aspect-[4/3] w-full overflow-hidden bg-[#F4F5F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-inset"
      >
        <ProductImage
          src={product.image}
          alt={product.name}
          className="w-full h-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-col flex-1 p-5 gap-3">
        {/* Clean unboxed metadata row */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <span className="font-medium text-slate-600">{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{product.rating.toFixed(1)} rating</span>
          </div>
          <span
            className={`shrink-0 font-medium ${
              outOfStock
                ? 'text-red-700'
                : product.stock <= 5
                ? 'text-amber-700'
                : 'text-slate-500'
            }`}
          >
            {outOfStock
              ? 'Out of stock'
              : product.stock <= 5
              ? `${product.stock} left`
              : 'In stock'}
          </span>
        </div>

        <Link
          to={`/products/${product._id}`}
          className="text-base font-semibold text-[#111318] leading-snug hover:text-indigo-600 transition-colors line-clamp-2"
        >
          {product.name}
        </Link>

        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <span className="font-mono text-[15px] font-semibold text-[#111318] tabular-nums">
            {formatCurrency(product.price)}
          </span>

          <button
            type="button"
            disabled={outOfStock || adding}
            onClick={handleQuickAdd}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 ${
              outOfStock
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : justAdded
                ? 'bg-emerald-700 text-white'
                : 'bg-[#111318] text-white hover:bg-indigo-600'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Added
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                {outOfStock ? 'Sold out' : 'Add to Cart'}
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
