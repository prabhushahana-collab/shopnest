import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-[#F8FAFC] mt-20">
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2 space-y-3">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-[#111318]"
          >
            ShopNest
          </Link>
          <p className="text-sm text-slate-600 max-w-md leading-relaxed">
            Your smart shopping destination for thoughtfully engineered audio,
            lighting, carry, and workspace objects. Built with transparent
            inventory and end-to-end order tracking.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[#111318]">Storefront</h3>
          <ul className="space-y-2 text-sm text-slate-600">
            <li>
              <Link to="/products" className="hover:text-indigo-600 transition-colors">
                All Products
              </Link>
            </li>
            <li>
              <Link
                to="/products?category=Audio"
                className="hover:text-indigo-600 transition-colors"
              >
                Audio & Acoustics
              </Link>
            </li>
            <li>
              <Link
                to="/products?category=Lighting"
                className="hover:text-indigo-600 transition-colors"
              >
                Lighting
              </Link>
            </li>
            <li>
              <Link
                to="/products?category=Carry"
                className="hover:text-indigo-600 transition-colors"
              >
                Carry & Travel
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[#111318]">Account</h3>
          <ul className="space-y-2 text-sm text-slate-600">
            <li>
              <Link to="/orders" className="hover:text-indigo-600 transition-colors">
                Order History
              </Link>
            </li>
            <li>
              <Link to="/cart" className="hover:text-indigo-600 transition-colors">
                Shopping Cart
              </Link>
            </li>
            <li>
              <Link to="/profile" className="hover:text-indigo-600 transition-colors">
                Profile Settings
              </Link>
            </li>
            <li>
              <Link to="/admin" className="hover:text-indigo-600 transition-colors">
                Admin Console
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-200/80">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} ShopNest Commerce. All rights reserved.</p>
          <p>Free shipping on orders $150+ · 30-day returns · Sandbox checkout</p>
        </div>
      </div>
    </footer>
  );
}
