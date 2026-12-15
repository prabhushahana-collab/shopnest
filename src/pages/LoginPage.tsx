import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';

interface LocationState {
  from?: string;
  adminRequested?: boolean;
}

export function LoginPage() {
  const { login, setupInitialAdmin, adminConfigured, adminStatusLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? {};

  const [mode, setMode] = useState<'login' | 'claim-admin'>(
    !adminConfigured && state.adminRequested ? 'claim-admin' : 'login'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'claim-admin') {
        const user = await setupInitialAdmin(name, email, password);
        showToast(`Admin account configured for ${user.name}`, 'success');
        navigate('/admin', { replace: true });
      } else {
        const user = await login(email, password);
        showToast(`Welcome back, ${user.name}`, 'success');
        const destination =
          state.from && state.from !== '/login'
            ? state.from
            : user.role === 'admin'
            ? '/admin'
            : '/';
        navigate(destination, { replace: true });
      }
    } catch (err) {
      setError(extractApiError(err, 'Authentication failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-5 py-16">
      <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#111318]">
            {mode === 'claim-admin' ? 'Set Up Store Admin' : 'Sign in to ShopNest'}
          </h1>
          <p className="text-sm text-slate-600">
            {mode === 'claim-admin'
              ? 'No administrator account exists yet. Create the initial store owner credentials below.'
              : 'Access your saved shopping cart, order history, and account preferences.'}
          </p>
        </div>

        {/* First-run Admin Setup Switcher (only shown when no admin exists yet) */}
        {!adminStatusLoading && !adminConfigured && (
          <div className="p-1 bg-slate-100 rounded-lg grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                mode === 'login'
                  ? 'bg-white text-[#111318] shadow-sm'
                  : 'text-slate-600 hover:text-[#111318]'
              }`}
            >
              Customer Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('claim-admin');
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                mode === 'claim-admin'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-[#111318]'
              }`}
            >
              Claim Admin Setup
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'claim-admin' && (
            <div className="space-y-1.5">
              <label
                htmlFor="admin-name"
                className="block text-sm font-medium text-slate-700"
              >
                Administrator Name
              </label>
              <input
                id="admin-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Morgan"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="login-email"
              className="block text-sm font-medium text-slate-700"
            >
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="block text-sm font-medium text-slate-700"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              minLength={mode === 'claim-admin' ? 8 : 6}
              autoComplete={mode === 'claim-admin' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                mode === 'claim-admin'
                  ? 'Minimum 8 characters'
                  : 'Enter your password'
              }
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
            />
          </div>

          {mode === 'claim-admin' && (
            <div className="p-3.5 rounded-lg bg-indigo-50/70 border border-indigo-200/80 flex items-start gap-2.5 text-xs text-indigo-900">
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <span>
                This one-time setup locks automatically once claimed. You can also
                manage admin credentials via server environment variables.
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 text-sm font-semibold text-white bg-[#111318] hover:bg-indigo-600 disabled:opacity-60 rounded-lg transition-colors"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'claim-admin'
              ? 'Create Admin Account'
              : 'Sign In'}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 text-center text-sm text-slate-600">
          New to ShopNest?{' '}
          <Link
            to="/register"
            state={state}
            className="font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Create a customer account
          </Link>
        </div>
      </div>
    </div>
  );
}
