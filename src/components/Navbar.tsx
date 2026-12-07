import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, User, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { WingKongLogo } from './BrandMark';

export function Navbar() {
  const { user, profile } = useAuth();
  const { totalCount, openDrawer } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Admin portal renders its own dedicated workspace bar
  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/menu', label: 'Menu' },
    { to: '/orders', label: 'My Orders' },
    { to: '/points', label: 'Loyalty' },
  ];

  const isStaffOrAdmin = profile?.role === 'admin' || profile?.role === 'staff';

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-element Brand Wordmark */}
        <Link to="/" className="shrink-0 focus-visible:outline-orange-600">
          <WingKongLogo />
        </Link>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  isActive
                    ? 'border-orange-600 text-neutral-950 font-semibold'
                    : 'border-transparent hover:text-neutral-950 hover:border-neutral-300'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          <Link
            to={isStaffOrAdmin ? '/admin' : user ? '/profile' : '/login'}
            className="whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 border-transparent hover:text-neutral-950 hover:border-neutral-300"
          >
            {isStaffOrAdmin ? 'Staff Panel' : user ? 'Profile' : 'Sign In'}
          </Link>
        </nav>

        {/* Zone 3: Single Primary Action (Bag) + Mobile Menu Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openDrawer}
            className="wk-press inline-flex items-center gap-2 rounded-lg bg-neutral-950 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-neutral-800 whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-4 w-4 text-orange-400" />
            <span>Bag</span>
            <span className="font-mono tabular-nums text-orange-300">({totalCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="wk-press inline-flex md:hidden h-10 w-10 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-neutral-200 bg-white px-4 py-4 space-y-1">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2.5 text-sm font-medium ${
                  isActive ? 'bg-orange-50 text-orange-700 font-semibold' : 'text-neutral-700 hover:bg-neutral-50'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          <div className="pt-2 border-t border-neutral-100 mt-2 flex items-center justify-between gap-2">
            {user ? (
              <Link
                to={isStaffOrAdmin ? '/admin' : '/profile'}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
              >
                <User className="h-4 w-4" />
                <span>{isStaffOrAdmin ? 'Open Staff Dashboard' : profile?.name || 'My Profile'}</span>
              </Link>
            ) : (
              <div className="flex items-center gap-2 w-full">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-800"
                >
                  Log In
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center rounded-lg bg-orange-600 px-3 py-2 text-sm font-semibold text-white"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
