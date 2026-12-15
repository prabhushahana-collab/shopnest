import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { productsApi } from '../services/api';
import type { Product } from '../types';
import { ProductCard } from '../components/ProductCard';

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [inStockOnly, setInStockOnly] = useState(
    searchParams.get('inStock') === 'true'
  );
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');

  const [categories, setCategories] = useState<string[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    productsApi
      .categories()
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  // Sync URL query params with filter controls
  useEffect(() => {
    const next = new URLSearchParams();
    if (search.trim()) next.set('search', search.trim());
    if (category !== 'All') next.set('category', category);
    if (minPrice) next.set('minPrice', minPrice);
    if (maxPrice) next.set('maxPrice', maxPrice);
    if (inStockOnly) next.set('inStock', 'true');
    if (sort !== 'newest') next.set('sort', sort);
    setSearchParams(next, { replace: true });
  }, [search, category, minPrice, maxPrice, inStockOnly, sort, setSearchParams]);

  // Fetch filtered catalog from backend API
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await productsApi.list({
          search: search.trim() || undefined,
          category: category !== 'All' ? category : undefined,
          minPrice: minPrice || undefined,
          maxPrice: maxPrice || undefined,
          inStock: inStockOnly,
          sort,
        });
        if (active) setProducts(res.products);
      } catch {
        if (active) setError('Unable to load products right now.');
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search, category, minPrice, maxPrice, inStockOnly, sort]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    category !== 'All' ||
    Boolean(minPrice) ||
    Boolean(maxPrice) ||
    inStockOnly ||
    sort !== 'newest';

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
    setSort('newest');
  };

  return (
    <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-slate-200/80">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111318]">
            Product Catalog
          </h1>
          <p className="text-sm text-slate-600">
            Browse all available ShopNest items with real-time pricing and stock availability.
          </p>
        </div>
        <p className="text-sm text-slate-500 tabular-nums">
          {loading ? 'Loading catalog...' : `${products.length} products found`}
        </p>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="py-6 space-y-5 border-b border-slate-200/80">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* Search Input */}
          <div className="lg:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, SKU, or description..."
              aria-label="Search products"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-indigo-600 transition-colors"
            />
          </div>

          {/* Price Range */}
          <div className="lg:col-span-3 flex items-center gap-2">
            <input
              type="number"
              min="0"
              step="1"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min $"
              aria-label="Minimum price"
              className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-indigo-600"
            />
            <span className="text-slate-400 text-sm">–</span>
            <input
              type="number"
              min="0"
              step="1"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max $"
              aria-label="Maximum price"
              className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-indigo-600"
            />
          </div>

          {/* Sort & Stock Toggle */}
          <div className="lg:col-span-4 flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-3">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
              />
              <span>In stock only</span>
            </label>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort products"
                className="px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-indigo-600"
              >
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div
            role="tablist"
            aria-label="Filter by category"
            className="flex items-center gap-1.5 flex-wrap"
          >
            {['All', ...categories].map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#111318] text-white'
                      : 'bg-[#F4F5F7] text-slate-700 hover:bg-slate-200/80'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      <div className="pt-8">
        {error ? (
          <div className="p-10 text-center border border-red-200 rounded-xl bg-red-50/50 space-y-3">
            <p className="text-sm font-medium text-red-700">{error}</p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#111318] rounded-lg"
            >
              Try Again
            </button>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200/80 overflow-hidden bg-white animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-100" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 bg-slate-100 rounded" />
                  <div className="h-5 w-4/5 bg-slate-100 rounded" />
                  <div className="h-8 w-full bg-slate-100 rounded mt-4" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="py-16 px-6 text-center border border-slate-200 rounded-xl bg-[#F8FAFC] space-y-3">
            <h2 className="text-lg font-semibold text-[#111318]">
              No matching products found
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Try widening your price range, clearing the search term, or switching categories.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
