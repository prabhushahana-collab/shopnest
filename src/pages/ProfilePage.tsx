import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Package, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError, formatDate, ordersApi } from '../services/api';

export function ProfilePage() {
  const { user, isAdmin, updateProfile, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.address?.phone || '');
  const [street, setStreet] = useState(user?.address?.street || '');
  const [city, setCity] = useState(user?.address?.city || '');
  const [stateRegion, setStateRegion] = useState(user?.address?.state || '');
  const [postalCode, setPostalCode] = useState(user?.address?.postalCode || '');
  const [country, setCountry] = useState(user?.address?.country || 'United States');
  const [orderCount, setOrderCount] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    ordersApi
      .myOrders()
      .then((res) => setOrderCount(res.orders.length))
      .catch(() => setOrderCount(0));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        address: {
          phone: phone.trim(),
          street: street.trim(),
          city: city.trim(),
          state: stateRegion.trim(),
          postalCode: postalCode.trim(),
          country: country.trim(),
        },
      });
      showToast('Profile settings saved', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not update profile'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    logout();
    showToast('Signed out of ShopNest', 'neutral');
    navigate('/');
  };

  if (!user) return null;

  return (
    <div className="max-w-[1040px] mx-auto px-5 sm:px-8 py-10 space-y-8">
      <div className="pb-6 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111318]">
            Account Profile
          </h1>
          <p className="text-sm text-slate-600">
            {user.email} · {user.role === 'admin' ? 'Administrator' : 'Customer'} ·
            Member since {formatDate(user.createdAt)}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 hover:border-red-300 hover:text-red-700 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSave}
          className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-display text-lg font-bold text-[#111318]">
            Personal & Shipping Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="prof-name"
                className="block text-xs font-semibold text-slate-700"
              >
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="prof-phone"
                className="block text-xs font-semibold text-slate-700"
              >
                Phone Number
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="prof-street"
              className="block text-xs font-semibold text-slate-700"
            >
              Default Street Address
            </label>
            <input
              id="prof-street"
              type="text"
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              placeholder="Street address, apartment, suite"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="prof-city"
                className="block text-xs font-semibold text-slate-700"
              >
                City
              </label>
              <input
                id="prof-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="prof-state"
                className="block text-xs font-semibold text-slate-700"
              >
                State / Province
              </label>
              <input
                id="prof-state"
                type="text"
                value={stateRegion}
                onChange={(e) => setStateRegion(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="prof-zip"
                className="block text-xs font-semibold text-slate-700"
              >
                Postal Code
              </label>
              <input
                id="prof-zip"
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="prof-country"
              className="block text-xs font-semibold text-slate-700"
            >
              Country
            </label>
            <input
              id="prof-country"
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-[#111318] hover:bg-indigo-600 disabled:opacity-60 rounded-lg transition-colors"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#111318]">
              Quick Links
            </h2>
            <Link
              to="/orders"
              className="flex items-center justify-between p-3.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-500 transition-colors"
            >
              <span className="flex items-center gap-2.5 text-sm font-medium text-[#111318]">
                <Package className="w-4 h-4 text-indigo-600" />
                My Orders
              </span>
              <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                {orderCount === null ? '—' : orderCount}
              </span>
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                className="flex items-center justify-between p-3.5 rounded-xl bg-[#111318] text-white hover:bg-indigo-600 transition-colors"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium">
                  <Shield className="w-4 h-4 text-indigo-300" />
                  Open Admin Console
                </span>
              </Link>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
