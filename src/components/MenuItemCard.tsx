import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useStore } from '../contexts/StoreContext';
import type { MenuItem } from '../types/database';
import { CategoryIllustration, VegMark } from './BrandMark';

export function MenuItemCard({ item }: { item: MenuItem }) {
  const { addItem, updateQty, getItemQty } = useCart();
  const { settings } = useStore();
  const [imgError, setImgError] = useState(false);

  const qty = getItemQty(item.id);
  const canOrder = item.is_available && settings.shop_is_open;
  const showPhoto = Boolean(item.image_url && !imgError);

  return (
    <article
      className={`wk-shadow-card wk-shadow-card-hover flex flex-col justify-between rounded-2xl border border-neutral-200/80 bg-white overflow-hidden ${
        !item.is_available ? 'opacity-75' : ''
      }`}
    >
      {/* Visual Area */}
      <div className="relative aspect-[4/3] w-full bg-neutral-50 border-b border-neutral-100 flex items-center justify-center overflow-hidden">
        {showPhoto ? (
          <img
            src={item.image_url}
            alt={item.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`h-full w-full object-cover transition-transform duration-300 ${
              !item.is_available ? 'grayscale' : 'group-hover:scale-[1.02]'
            }`}
          />
        ) : (
          <div className="flex flex-col items-center justify-center p-6 text-center">
            <CategoryIllustration category={item.category} className="w-24 h-24" />
          </div>
        )}

        {!item.is_available && (
          <div className="absolute inset-0 bg-white/70 backdrop-blur-[1px] flex items-center justify-center">
            <span className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 shadow-xs">
              Not Available
            </span>
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-neutral-500">
            <span>{item.category}</span>
            <span aria-hidden="true">·</span>
            <span>{item.is_veg ? 'Veg' : 'Non-Veg'}</span>
          </div>

          <div className="mt-1.5 flex items-start justify-between gap-2">
            <h3 className="font-display text-base font-bold text-neutral-950 leading-snug">
              {item.name}
            </h3>
            <VegMark isVeg={item.is_veg} />
          </div>

          {item.description && (
            <p className="mt-2 text-sm text-neutral-600 leading-relaxed line-clamp-2">
              {item.description}
            </p>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-neutral-100 flex items-center justify-between gap-3">
          <span className="font-mono text-base font-bold tabular-nums text-neutral-950">
            ₹{item.price}
          </span>

          {!item.is_available ? (
            <span className="text-xs font-medium text-neutral-500">Sold Out</span>
          ) : !settings.shop_is_open ? (
            <span className="text-xs font-medium text-red-700">Shop Closed</span>
          ) : qty === 0 ? (
            <button
              type="button"
              disabled={!canOrder}
              onClick={() => addItem(item, 1)}
              className="wk-press inline-flex items-center gap-1.5 rounded-lg bg-neutral-950 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600 disabled:bg-neutral-300 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          ) : (
            <div className="inline-flex items-center rounded-lg border border-orange-600 bg-orange-50">
              <button
                type="button"
                onClick={() => updateQty(item.id, qty - 1)}
                aria-label={`Decrease quantity of ${item.name}`}
                className="wk-press flex h-8 w-8 items-center justify-center text-orange-700 hover:bg-orange-100 rounded-l-lg"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-7 text-center font-mono text-xs font-bold tabular-nums text-orange-950">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => updateQty(item.id, qty + 1)}
                aria-label={`Increase quantity of ${item.name}`}
                className="wk-press flex h-8 w-8 items-center justify-center text-orange-700 hover:bg-orange-100 rounded-r-lg"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
