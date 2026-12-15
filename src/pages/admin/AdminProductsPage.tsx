import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  extractApiError,
  formatCurrency,
  productsApi,
} from '../../services/api';
import type { Product } from '../../types';
import { useToast } from '../../context/ToastContext';
import { ProductImage } from '../../components/ProductImage';

const IMAGE_PRESETS = [
  {
    label: 'Studio Headphones Photo',
    value: '/src/assets/images/product_wireless_headphones_1797319956572.jpg',
  },
  {
    label: 'Minimal Chronograph Watch Photo',
    value: '/src/assets/images/product_minimal_watch_1797319958077.jpg',
  },
  {
    label: 'Architectural Desk Lamp Photo',
    value: '/src/assets/images/product_desk_lamp_1797319957734.jpg',
  },
  {
    label: 'Leather Backpack Photo',
    value: '/src/assets/images/product_leather_backpack_1797319957554.jpg',
  },
  {
    label: 'Matte Gooseneck Kettle Photo',
    value: '/src/assets/images/product_espresso_kettle_1797319957908.jpg',
  },
  { label: 'Studio Artwork: Keyboard', value: 'svg:keyboard' },
  { label: 'Studio Artwork: Speaker', value: 'svg:speaker' },
  { label: 'Studio Artwork: Ceramic', value: 'svg:ceramic' },
  { label: 'Studio Artwork: Laptop Stand', value: 'svg:stand' },
  { label: 'Studio Artwork: Weekender', value: 'svg:weekender' },
];

interface ProductFormState {
  name: string;
  description: string;
  price: string;
  category: string;
  stock: string;
  rating: string;
  sku: string;
  image: string;
  featured: boolean;
  specsText: string;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  description: '',
  price: '',
  category: 'Audio',
  stock: '15',
  rating: '4.7',
  sku: '',
  image: IMAGE_PRESETS[0].value,
  featured: false,
  specsText: '',
};

export function AdminProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const loadCatalog = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        productsApi.list({
          search: search.trim() || undefined,
          category: categoryFilter !== 'All' ? categoryFilter : undefined,
        }),
        productsApi.categories(),
      ]);
      setProducts(prodRes.products);
      setCategories(catRes.categories);
    } catch (err) {
      showToast(extractApiError(err, 'Unable to load products'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCatalog();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [search, categoryFilter]);

  useEffect(() => {
    if (searchParams.get('new') === 'true') {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product._id);
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      category: product.category,
      stock: String(product.stock),
      rating: String(product.rating),
      sku: product.sku || '',
      image: product.image,
      featured: Boolean(product.featured),
      specsText: (product.specs || []).join('\n'),
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const priceNum = Number(form.price);
    const stockNum = Number(form.stock);
    const ratingNum = Number(form.rating);

    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setFormError('Enter a valid positive price.');
      return;
    }
    if (!Number.isInteger(stockNum) || stockNum < 0) {
      setFormError('Stock must be a whole number (0 or greater).');
      return;
    }

    const specs = form.specsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: priceNum,
        category: form.category.trim(),
        stock: stockNum,
        rating: Number.isFinite(ratingNum)
          ? Math.min(5, Math.max(0, ratingNum))
          : 4.7,
        sku: form.sku.trim() || undefined,
        image: form.image.trim(),
        featured: form.featured,
        specs,
      };

      if (editingId) {
        await productsApi.update(editingId, payload);
        showToast('Product updated successfully', 'success');
      } else {
        await productsApi.create(payload);
        showToast('New product added to catalog', 'success');
      }
      setModalOpen(false);
      await loadCatalog();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to save product.'));
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStockDelta = async (product: Product, delta: number) => {
    const nextStock = Math.max(0, product.stock + delta);
    try {
      const res = await productsApi.update(product._id, { stock: nextStock });
      setProducts((prev) =>
        prev.map((p) => (p._id === product._id ? res.product : p))
      );
    } catch (err) {
      showToast(extractApiError(err, 'Could not update stock'), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await productsApi.remove(id);
      setDeleteConfirmId(null);
      showToast('Product removed from catalog', 'neutral');
      await loadCatalog();
    } catch (err) {
      showToast(extractApiError(err, 'Could not delete product'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111318]">
            Products & Inventory
          </h1>
          <p className="text-sm text-slate-600">
            Add new catalog items, manage categories, adjust stock counts, and update pricing.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by product name or SKU..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-indigo-600"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          {['All', ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#111318] text-white'
                  : 'bg-[#F4F5F7] text-slate-600 hover:text-[#111318]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Products Data Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading catalog inventory...
          </div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">
              No products match the current filter.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#111318] rounded-lg"
            >
              Create First Product
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-500">
                  <th className="py-3 px-5">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4 text-center">Stock</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => (
                  <tr key={product._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 aspect-[4/3] rounded-md overflow-hidden border border-slate-200 bg-[#F4F5F7] shrink-0">
                          <ProductImage
                            src={product.image}
                            alt={product.name}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#111318] truncate max-w-[260px]">
                            {product.name}
                          </p>
                          <p className="text-xs text-slate-500 font-mono">
                            {product.sku || product._id.slice(0, 8)}
                            {product.featured ? ' · Featured' : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {product.category}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#111318] tabular-nums">
                      {formatCurrency(product.price)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleQuickStockDelta(product, -1)}
                          aria-label={`Decrease stock for ${product.name}`}
                          className="w-6 h-6 rounded border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100"
                        >
                          -
                        </button>
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums min-w-[32px] text-center ${
                            product.stock === 0
                              ? 'text-red-700'
                              : product.stock <= 5
                              ? 'text-amber-700'
                              : 'text-[#111318]'
                          }`}
                        >
                          {product.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleQuickStockDelta(product, 1)}
                          aria-label={`Increase stock for ${product.name}`}
                          className="w-6 h-6 rounded border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      {deleteConfirmId === product._id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleDelete(product._id)}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(null)}
                            className="px-2 py-1 text-xs text-slate-600 hover:text-[#111318]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            aria-label={`Edit ${product.name}`}
                            className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(product._id)}
                            aria-label={`Delete ${product.name}`}
                            className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <h2
                id="product-modal-title"
                className="font-display text-xl font-bold text-[#111318]"
              >
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 text-slate-500 hover:text-[#111318] rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-sm text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., Studio Monitor Stand"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Category (select or type new)
                  </label>
                  <input
                    type="text"
                    required
                    list="shopnest-categories"
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    placeholder="Audio, Lighting, Carry..."
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                  <datalist id="shopnest-categories">
                    {Array.from(
                      new Set([
                        'Audio',
                        'Lighting',
                        'Carry',
                        'Timepieces',
                        'Home & Living',
                        'Workspace',
                        ...categories,
                      ])
                    ).map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Describe materials, dimensions, and key benefits..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Price ($)
                  </label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Stock Units
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={(e) =>
                      setForm({ ...form, stock: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Rating (0–5)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    value={form.rating}
                    onChange={(e) =>
                      setForm({ ...form, rating: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    SKU
                  </label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="SN-011"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Studio Image Preset
                  </label>
                  <select
                    value={
                      IMAGE_PRESETS.some((p) => p.value === form.image)
                        ? form.image
                        : ''
                    }
                    onChange={(e) => {
                      if (e.target.value) {
                        setForm({ ...form, image: e.target.value });
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-indigo-600"
                  >
                    <option value="">Custom HTTPS image URL</option>
                    {IMAGE_PRESETS.map((preset) => (
                      <option key={preset.value} value={preset.value}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Image Path or HTTPS URL
                  </label>
                  <input
                    type="text"
                    required
                    value={form.image}
                    onChange={(e) =>
                      setForm({ ...form, image: e.target.value })
                    }
                    placeholder="https://... or studio preset"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Key Specifications (one per line, optional)
                </label>
                <textarea
                  rows={2}
                  value={form.specsText}
                  onChange={(e) =>
                    setForm({ ...form, specsText: e.target.value })
                  }
                  placeholder="Anodized aluminum frame&#10;2-year warranty"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) =>
                    setForm({ ...form, featured: e.target.checked })
                  }
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                />
                <span>Feature this product on the ShopNest homepage</span>
              </label>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-[#111318]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {saving
                    ? 'Saving...'
                    : editingId
                    ? 'Save Changes'
                    : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
