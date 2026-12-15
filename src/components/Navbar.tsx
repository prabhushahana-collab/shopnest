import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export function Navbar() {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const { itemCount } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 pb-0.5 border-b-2 ${
      isActive
        ? 'text-[#111318] border-indigo-600'
        : 'text-slate-600 border-transparent hover:text-[#111318] hover:border-slate-300'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element Brand wordmark */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="font-display text-xl font-bold tracking-tight text-[#111318] whitespace-nowrap shrink-0"
        >
          ShopNest
        </Link>

        {/* Zone 2: 4-5 concise single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/products" className={navLinkClass}>
            Catalog
          </NavLink>
          <NavLink to="/orders" className={navLinkClass}>
            My Orders
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
          {isAuthenticated ? (
            <NavLink to="/profile" className={navLinkClass}>
              {user?.name.split(' ')[0] || 'Profile'}
            </NavLink>
          ) : (
            <NavLink
              to="/login"
              state={{ from: location.pathname }}
              className={navLinkClass}
            >
              Sign In
            </NavLink>
          )}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/cart"
            onClick={() => setMobileOpen(false)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#111318] hover:bg-indigo-600 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Cart</span>
            <span className="font-mono text-xs tabular-nums opacity-90">
              ({itemCount})
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-200 bg-white px-5 py-4 flex flex-col gap-1"
        >
          <NavLink
            to="/"
            end
            onClick={() => setMobileOpen(false)}
            className="py-2.5 text-sm font-medium text-slate-800 hover:text-indigo-600"
          >
            Home
          </NavLink>
          <NavLink
            to="/products"
            onClick={() => setMobileOpen(false)}
            className="py-2.5 text-sm font-medium text-slate-800 hover:text-indigo-600"
          >
            Catalog
          </NavLink>
          <NavLink
            to="/orders"
            onClick={() => setMobileOpen(false)}
            className="py-2.5 text-sm font-medium text-slate-800 hover:text-indigo-600"
          >
            My Orders
          </NavLink>
          {isAdmin && (
            <NavLink
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="py-2.5 text-sm font-medium text-indigo-600"
            >
              Admin Dashboard
            </NavLink>
          )}
          {isAuthenticated ? (
            <NavLink
              to="/profile"
              onClick={() => setMobileOpen(false)}
              className="py-2.5 text-sm font-medium text-slate-800 hover:text-indigo-600"
            >
              Account Profile ({user?.name})
            </NavLink>
          ) : (
            <NavLink
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="py-2.5 text-sm font-medium text-slate-800 hover:text-indigo-600"
            >
              Sign In / Create Account
            </NavLink>
          )}
        </nav>
      )}
    </header>
  );
}
