import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export function ProtectedRoute({
  children,
  requireAdmin = false,
}: ProtectedRouteProps) {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search, adminRequested: requireAdmin }}
      />
    );
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="max-w-lg mx-auto my-20 px-6 py-10 border border-slate-200 rounded-xl bg-white text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-red-50 flex items-center justify-center text-red-700">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-[#111318]">Administrator Access Required</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Your account is registered as a customer and cannot access the ShopNest
          Admin Console.
        </p>
        <div className="pt-2 flex items-center justify-center gap-3">
          <Link
            to="/"
            className="px-4 py-2 text-sm font-semibold text-white bg-[#111318] hover:bg-indigo-600 rounded-lg transition-colors"
          >
            Return to Storefront
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
