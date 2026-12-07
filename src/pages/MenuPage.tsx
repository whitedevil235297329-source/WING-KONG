import React, { useMemo, useState } from 'react';
import { Clock, Search, Sparkles } from 'lucide-react';
import { MENU_CATEGORIES } from '../data/wingKongMenu';
import { useStore } from '../contexts/StoreContext';
import { MenuItemCard } from '../components/MenuItemCard';
import { RevealOnScroll } from '../components/RevealOnScroll';

export function MenuPage() {
  const { menuItems, settings, activeOffers, loadingStore } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (vegOnly && !item.is_veg) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchName = item.name.toLowerCase().includes(q);
        const matchDesc = item.description.toLowerCase().includes(q);
        const matchCat = item.category.toLowerCase().includes(q);
        if (!matchName && !matchDesc && !matchCat) return false;
      }
      return true;
    });
  }, [menuItems, selectedCategory, vegOnly, searchQuery]);

  return (
    <div className="bg-white min-h-[75vh]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-12">
        <RevealOnScroll>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-200 pb-6">
            <div>
              <p className="text-xs font-medium text-orange-600">WING KONG Kitchen</p>
              <h1 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-950">
                Full Menu
              </h1>
              <p className="mt-1.5 text-sm text-neutral-600">
                Freshly cooked wings, UFO sandos, wraps, loaded fries, and craft WK Creations.
              </p>
            </div>

            {!settings.shop_is_open && (
              <div className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800">
                <Clock className="h-4 w-4 text-red-700 shrink-0" />
                <span>{settings.closed_message}</span>
              </div>
            )}
          </div>
        </RevealOnScroll>

        {/* Active Festival Offers Strip */}
        {activeOffers.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {activeOffers.map((offer) => (
              <div
                key={offer.id}
                className="wk-shadow-card flex items-center justify-between gap-4 rounded-xl border border-orange-200 bg-orange-50/70 px-4 py-3"
              >
                <div className="flex items-start gap-2.5">
                  <Sparkles className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-neutral-950">{offer.title}</p>
                    {offer.subtitle && <p className="text-xs text-neutral-600">{offer.subtitle}</p>}
                  </div>
                </div>
                {offer.promo_code && (
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs font-bold text-orange-700">{offer.promo_code}</p>
                    <p className="text-[11px] text-neutral-600">{offer.discount_percent}% OFF</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Filter Toolbar */}
        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {MENU_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`wk-press rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-neutral-950 text-white shadow-xs'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200/70 hover:text-neutral-950'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search wings, sandos, colas..."
                className="w-full rounded-lg border border-neutral-300 bg-white pl-9 pr-3.5 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-600/15"
              />
            </div>

            <button
              type="button"
              onClick={() => setVegOnly((prev) => !prev)}
              className={`wk-press inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                vegOnly
                  ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                  : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-[2px] border border-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-700" />
              </span>
              <span>Veg Only</span>
            </button>
          </div>
        </div>

        {/* Menu Grid */}
        {loadingStore ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-80 animate-pulse rounded-2xl border border-neutral-200 bg-neutral-100" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-neutral-200 bg-neutral-50/60 p-12 text-center">
            <p className="font-display text-lg font-bold text-neutral-900">No matching dishes found</p>
            <p className="mt-1 text-sm text-neutral-600">
              Try clearing your search or switching to All categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
                setVegOnly(false);
              }}
              className="wk-press mt-4 rounded-lg bg-neutral-950 px-4 py-2 text-xs font-semibold text-white"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <MenuItemCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
