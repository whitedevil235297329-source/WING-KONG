import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { BUSINESS_INFO } from '../data/wingKongMenu';
import { useStore } from '../contexts/StoreContext';
import { WingKongLogo } from './BrandMark';

export function Footer() {
  const { settings } = useStore();
  const location = useLocation();

  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="border-t border-neutral-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <WingKongLogo />
            <p className="mt-3 text-sm text-neutral-600 max-w-xs leading-relaxed">
              {BUSINESS_INFO.subtitle}
            </p>
            <p className="mt-3 text-xs font-medium text-neutral-500">
              Kitchen Status:{' '}
              <span className={settings.shop_is_open ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                {settings.shop_is_open ? 'Open for Orders' : 'Currently Closed'}
              </span>
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-neutral-950">Visit Our Kitchen</h3>
            <div className="mt-3 space-y-2.5 text-sm text-neutral-600">
              <p className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
                <span>
                  {BUSINESS_INFO.addressLine1}
                  <br />
                  {BUSINESS_INFO.addressLine2}
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-orange-600 shrink-0" />
                <a href={BUSINESS_INFO.phoneHref} className="hover:text-neutral-950 font-mono tabular-nums">
                  {BUSINESS_INFO.phoneDisplay}
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <MessageCircle className="h-4 w-4 text-orange-600 shrink-0" />
                <a
                  href={BUSINESS_INFO.whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-neutral-950 underline decoration-neutral-300 underline-offset-4"
                >
                  Message on WhatsApp
                </a>
              </p>
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-neutral-950">Quick Links</h3>
            <ul className="mt-3 space-y-2 text-sm text-neutral-600">
              <li>
                <Link to="/menu" className="hover:text-neutral-950 transition-colors">
                  Full Menu
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-neutral-950 transition-colors">
                  Track My Orders
                </Link>
              </li>
              <li>
                <Link to="/points" className="hover:text-neutral-950 transition-colors">
                  Loyalty Rewards
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-neutral-950 transition-colors">
                  Owner &amp; Staff Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-neutral-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>&copy; {new Date().getFullYear()} {BUSINESS_INFO.name}. {BUSINESS_INFO.tagline}</p>
          <p>{BUSINESS_INFO.cuisine}</p>
        </div>
      </div>
    </footer>
  );
}
