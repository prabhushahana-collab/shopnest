import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  ArrowLeft,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-indigo-600 text-white'
        : 'text-slate-300 hover:bg-white/10 hover:text-white'
    }`;

  const handleSignOut = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#111318]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-[#111318] text-white border-r border-slate-800">
        <div className="h-16 px-6 flex items-center border-b border-white/10">
          <Link
            to="/admin"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap"
          >
            ShopNest Admin
          </Link>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 px-4 py-6 space-y-1.5">
          <NavLink to="/admin" end className={navItemClass}>
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            <span>Overview</span>
          </NavLink>
          <NavLink to="/admin/products" className={navItemClass}>
            <Package className="w-4 h-4 shrink-0" />
            <span>Products & Stock</span>
          </NavLink>
          <NavLink to="/admin/orders" className={navItemClass}>
            <ClipboardList className="w-4 h-4 shrink-0" />
            <span>Orders & Customers</span>
          </NavLink>
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <div className="px-3 py-2 text-xs text-slate-400">
            <p className="font-semibold text-white truncate">{user?.name}</p>
            <p className="truncate">{user?.email}</p>
          </div>
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Storefront</span>
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-red-500/20 hover:text-red-200 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-[#111318] text-white flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
              <span className="font-display text-base font-bold">ShopNest Admin</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="p-1.5 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1.5">
              <NavLink
                to="/admin"
                end
                onClick={() => setSidebarOpen(false)}
                className={navItemClass}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Overview</span>
              </NavLink>
              <NavLink
                to="/admin/products"
                onClick={() => setSidebarOpen(false)}
                className={navItemClass}
              >
                <Package className="w-4 h-4" />
                <span>Products & Stock</span>
              </NavLink>
              <NavLink
                to="/admin/orders"
                onClick={() => setSidebarOpen(false)}
                className={navItemClass}
              >
                <ClipboardList className="w-4 h-4" />
                <span>Orders & Customers</span>
              </NavLink>
            </nav>
            <div className="p-4 border-t border-white/10 space-y-2">
              <Link
                to="/"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:text-white"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Storefront
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex items-center gap-2 px-3 py-2 text-xs text-red-300 hover:text-red-200"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-5 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 -ml-2 text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm text-slate-500 truncate">
              ShopNest / Admin Console
            </span>
          </div>

          <Link
            to="/admin/products?new=true"
            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Add Product
          </Link>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-[1280px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
