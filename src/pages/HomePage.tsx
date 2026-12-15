import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { productsApi } from '../services/api';
import type { Product } from '../types';
import { ProductCard } from '../components/ProductCard';

const HERO_IMAGE =
  '/src/assets/images/hero_shopnest_flagship_1797319957583.jpg';

const HIGHLIGHTS = [
  {
    label: 'Free Express Delivery',
    detail: 'Complimentary shipping on all orders over $150',
  },
  {
    label: 'Live Stock Accuracy',
    detail: 'Inventory validated in real time at checkout',
  },
  {
    label: 'End-to-End Tracking',
    detail: 'Follow every order from confirmation to doorstep',
  },
  {
    label: '30-Day Easy Returns',
    detail: 'Cancel eligible orders directly from your account',
  },
];

export function HomePage() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [prodRes, catRes] = await Promise.all([
          productsApi.list({ featured: true }),
          productsApi.categories(),
        ]);
        if (!active) return;
        setFeatured(prodRes.products.slice(0, 6));
        setCategories(catRes.categories);
      } catch {
        // handled via empty fallback
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
  };

  return (
    <div>
      {/* Section 1: Storefront Hero Split */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-10 pb-14 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-2 gap-8">
            <div className="space-y-5">
              <p className="text-sm font-medium text-indigo-600">
                ShopNest · Smart Shopping Destination
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4vw,3.4rem)] font-bold tracking-tight text-[#111318] leading-[1.08] text-balance">
                Modern essentials engineered for everyday living.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-md">
                Explore curated audio, task lighting, leather carry, and
                workspace tools—backed by live stock availability and
                transparent order tracking.
              </p>
            </div>

            <div className="space-y-4">
              <form
                onSubmit={handleSearch}
                className="flex items-center gap-2 p-1.5 bg-[#F8FAFC] border border-slate-200 rounded-xl focus-within:border-indigo-600 focus-within:bg-white transition-colors"
              >
                <Search className="w-4 h-4 text-slate-400 ml-2.5 shrink-0" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search headphones, lamps, backpacks..."
                  aria-label="Search products"
                  className="w-full bg-transparent text-sm text-[#111318] placeholder:text-slate-400 focus:outline-none py-2"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#111318] hover:bg-indigo-600 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Search
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Browse Full Catalog</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/orders"
                  className="text-sm font-medium text-slate-700 hover:text-indigo-600 transition-colors whitespace-nowrap"
                >
                  Track an order
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="aspect-[16/10] lg:aspect-auto lg:h-full min-h-[320px] rounded-2xl overflow-hidden bg-[#F4F5F7] border border-slate-200/70">
              <img
                src={HERO_IMAGE}
                alt="Curated ShopNest collection featuring matte charcoal wireless headphones, leather bag, and brushed aluminum desk lamp"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column commitment strip below hero */}
        <div className="mt-10 pt-8 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {HIGHLIGHTS.map((item) => (
            <div key={item.label} className="space-y-1">
              <h2 className="text-sm font-semibold text-[#111318]">
                {item.label}
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Featured Collection Grid */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 py-14 border-t border-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111318]">
              Featured Collection
            </h2>
            <p className="text-sm text-slate-600">
              Signature objects selected for tactile materials, quiet utility, and longevity.
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap shrink-0"
          >
            <span>View all products</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200/80 overflow-hidden bg-white animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-100" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-28 bg-slate-100 rounded" />
                  <div className="h-5 w-4/5 bg-slate-100 rounded" />
                  <div className="h-8 w-full bg-slate-100 rounded mt-4" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {featured.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Section 3: Craftsmanship & Category Directory */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-6">
        <div className="rounded-2xl bg-[#111318] text-white px-7 py-12 sm:px-12 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-sm font-medium text-indigo-400 tracking-wide">
              Curated Departments
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-balance">
              Every department built around real-time inventory and lasting craft.
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-lg tracking-[0.01em]">
              Filter by category, price range, or live stock availability. Sign
              in to sync your cart across sessions, place sandbox orders, and
              follow each fulfillment milestone in real time.
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(categories.length > 0
                ? categories
                : ['Audio', 'Lighting', 'Carry', 'Timepieces', 'Home & Living', 'Workspace']
              ).map((cat) => (
                <Link
                  key={cat}
                  to={`/products?category=${encodeURIComponent(cat)}`}
                  className="group flex items-center justify-between px-4 py-3.5 rounded-xl bg-white/[0.06] hover:bg-indigo-600 border border-white/10 hover:border-indigo-500 transition-colors duration-150"
                >
                  <span className="text-sm font-medium text-white truncate">
                    {cat}
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-white shrink-0 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
