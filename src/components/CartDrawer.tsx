import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useStore } from '../contexts/StoreContext';
import { VegMark } from './BrandMark';

export function CartDrawer() {
  const { items, subtotal, totalCount, isDrawerOpen, closeDrawer, updateQty, removeItem } = useCart();
  const { settings } = useStore();
  const navigate = useNavigate();

  if (!isDrawerOpen) return null;

  const handleCheckout = () => {
    closeDrawer();
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Your Order Bag">
      <div
        className="fixed inset-0 bg-neutral-950/35 backdrop-blur-[2px] transition-opacity"
        onClick={closeDrawer}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl border-l border-neutral-200">
        <div className="flex items-center justify-between px-6 py-5 border-b border-neutral-200">
          <div>
            <h2 className="font-display text-lg font-bold text-neutral-950">Your Bag</h2>
            <p className="text-xs text-neutral-500 mt-0.5 font-mono tabular-nums">
              {totalCount} {totalCount === 1 ? 'item' : 'items'} selected
            </p>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="wk-press inline-flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!settings.shop_is_open && (
          <div className="mx-6 mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            <p className="font-semibold">Kitchen Currently Closed</p>
            <p className="mt-0.5 text-red-700">{settings.closed_message}</p>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-neutral-100 text-neutral-500 mb-4">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="font-display text-base font-semibold text-neutral-900">Your bag is empty</p>
              <p className="mt-1 max-w-xs text-sm text-neutral-500">
                Add crispy wings, UFO sandos, wraps, or craft WK Creations from the menu.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  navigate('/menu');
                }}
                className="wk-press mt-6 rounded-lg bg-neutral-950 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {items.map(({ item, qty }) => (
                <li key={item.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <VegMark isVeg={item.is_veg} />
                      <p className="font-medium text-sm text-neutral-950 truncate">{item.name}</p>
                    </div>
                    <p className="mt-1 text-xs text-neutral-500 font-mono tabular-nums">
                      ₹{item.price} each
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="inline-flex items-center rounded-lg border border-neutral-200 bg-white">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, qty - 1)}
                        aria-label={`Decrease ${item.name}`}
                        className="wk-press flex h-8 w-8 items-center justify-center text-neutral-600 hover:text-neutral-950"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums text-neutral-950">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, qty + 1)}
                        aria-label={`Increase ${item.name}`}
                        className="wk-press flex h-8 w-8 items-center justify-center text-neutral-600 hover:text-neutral-950"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="wk-press flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-neutral-200 bg-neutral-50/70 px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-neutral-600">Subtotal</span>
              <span className="font-mono text-base font-bold tabular-nums text-neutral-950">
                ₹{subtotal}
              </span>
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              Loyalty points & festival promo codes apply at checkout.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  navigate('/cart');
                }}
                className="wk-press rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
              >
                View Cart
              </button>
              <button
                type="button"
                disabled={!settings.shop_is_open}
                onClick={handleCheckout}
                className="wk-press rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-neutral-300"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
