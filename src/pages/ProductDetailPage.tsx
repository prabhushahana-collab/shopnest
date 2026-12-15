import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingBag, Check } from 'lucide-react';
import { formatCurrency, productsApi } from '../services/api';
import type { Product } from '../types';
import { useCart } from '../context/CartContext';
import { ProductImage } from '../components/ProductImage';
import { ProductCard } from '../components/ProductCard';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setQuantity(1);

    productsApi
      .getById(id)
      .then(async (res) => {
        if (!active) return;
        setProduct(res.product);
        const rel = await productsApi.list({ category: res.product.category });
        if (active) {
          setRelated(
            rel.products.filter((p) => p._id !== res.product._id).slice(0, 3)
          );
        }
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-12 animate-pulse">
        <div className="h-4 w-32 bg-slate-100 rounded mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-[4/3] bg-slate-100 rounded-2xl" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-4 w-40 bg-slate-100 rounded" />
            <div className="h-9 w-4/5 bg-slate-100 rounded" />
            <div className="h-7 w-28 bg-slate-100 rounded" />
            <div className="h-24 w-full bg-slate-100 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-lg mx-auto my-20 px-6 py-12 text-center border border-slate-200 rounded-xl space-y-4">
        <h1 className="text-xl font-bold text-[#111318]">Product not found</h1>
        <p className="text-sm text-slate-600">
          This item may have been removed or the link is no longer valid.
        </p>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#111318] rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Catalog</span>
        </Link>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;

  const handleAdd = async () => {
    if (outOfStock || adding) return;
    setAdding(true);
    await addToCart(product, quantity);
    setAdding(false);
  };

  const handleBuyNow = async () => {
    if (outOfStock || adding) return;
    setAdding(true);
    const ok = await addToCart(product, quantity);
    setAdding(false);
    if (ok) {
      navigate('/cart');
    }
  };

  return (
    <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-[#111318]">
          Home
        </Link>
        <span>/</span>
        <Link to="/products" className="hover:text-[#111318]">
          Catalog
        </Link>
        <span>/</span>
        <Link
          to={`/products?category=${encodeURIComponent(product.category)}`}
          className="hover:text-[#111318]"
        >
          {product.category}
        </Link>
        <span>/</span>
        <span className="text-[#111318] font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Product Layout: Sticky Gallery Left + Contiguous Purchase Module Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-7 lg:sticky lg:top-24">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200/80 bg-[#F4F5F7]">
            <ProductImage
              src={product.image}
              alt={product.name}
              className="w-full h-full"
            />
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Unboxed Metadata */}
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-indigo-600">{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{product.rating.toFixed(1)} / 5.0 rating</span>
            {product.sku && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{product.sku}</span>
              </>
            )}
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#111318] leading-tight text-balance">
              {product.name}
            </h1>
            <div className="flex items-baseline justify-between gap-4 pt-1">
              <p className="font-mono text-2xl font-bold text-[#111318] tabular-nums">
                {formatCurrency(product.price)}
              </p>
              <p
                className={`text-sm font-medium ${
                  outOfStock
                    ? 'text-red-700'
                    : product.stock <= 5
                    ? 'text-amber-700'
                    : 'text-emerald-700'
                }`}
              >
                {outOfStock
                  ? 'Out of stock'
                  : `${product.stock} available in stock`}
              </p>
            </div>
          </div>

          <p className="text-[15px] text-slate-600 leading-relaxed">
            {product.description}
          </p>

          {/* Contiguous Purchase Controls */}
          <div className="pt-5 border-t border-slate-200 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-slate-700">Quantity</span>
              <div className="inline-flex items-center border border-slate-200 rounded-lg bg-white">
                <button
                  type="button"
                  disabled={outOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-10 flex items-center justify-center text-slate-600 hover:text-[#111318] disabled:opacity-40"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center font-mono text-sm font-semibold tabular-nums">
                  {outOfStock ? 0 : quantity}
                </span>
                <button
                  type="button"
                  disabled={outOfStock || quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  aria-label="Increase quantity"
                  className="w-10 h-10 flex items-center justify-center text-slate-600 hover:text-[#111318] disabled:opacity-40"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={outOfStock || adding}
                onClick={handleAdd}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#111318] hover:bg-indigo-600 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-colors whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{outOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
              </button>

              <button
                type="button"
                disabled={outOfStock || adding}
                onClick={handleBuyNow}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Proceed to Cart</span>
              </button>
            </div>

            <p className="text-xs text-slate-500">
              {product.price >= 150
                ? 'Qualifies for complimentary express shipping.'
                : 'Free express shipping on orders over $150 ($12 flat rate under $150).'}
            </p>
          </div>

          {/* Key Specifications */}
          {product.specs && product.specs.length > 0 && (
            <div className="pt-6 border-t border-slate-200 space-y-3">
              <h2 className="text-sm font-semibold text-[#111318]">
                Specifications & Highlights
              </h2>
              <ul className="space-y-2">
                {product.specs.map((spec) => (
                  <li
                    key={spec}
                    className="flex items-start gap-2.5 text-sm text-slate-600"
                  >
                    <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Related Items */}
      {related.length > 0 && (
        <section className="mt-20 pt-12 border-t border-slate-200/80">
          <h2 className="font-display text-2xl font-bold text-[#111318] mb-7">
            More in {product.category}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
