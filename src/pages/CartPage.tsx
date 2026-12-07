import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useStore } from '../contexts/StoreContext';
import { VegMark } from '../components/BrandMark';

export function CartPage() {
  const { items, subtotal, totalCount, updateQty, removeItem, clearCart } = useCart();
  const { settings } = useStore();
  const navigate = useNavigate();

  return (
    <div className="bg-white min-h-[75vh]">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 sm:py-12">
        <div className="flex items-center justify-between border-b border-neutral-200 pb-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-neutral-950">
              Your Order Bag
            </h1>
            <p className="mt-1 text-sm text-neutral-600 font-mono tabular-nums">
              {totalCount} {totalCount === 1 ? 'item' : 'items'}
            </p>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-medium text-neutral-500 hover:text-red-600 transition-colors"
            >
              Clear Bag
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-neutral-200 bg-neutral-50/50 p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-white border border-neutral-200 text-neutral-500 mb-4">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <h2 className="font-display text-lg font-bold text-neutral-950">Nothing in your bag yet</h2>
            <p className="mt-1 text-sm text-neutral-600">
              Head over to our menu to pick your wings, sandos, or WK Creations.
            </p>
            <Link
              to="/menu"
              className="wk-press mt-6 inline-flex items-center gap-2 rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
            >
              <span>Browse Menu</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <ul className="wk-shadow-card divide-y divide-neutral-100 rounded-2xl border border-neutral-200 bg-white px-5">
                {items.map(({ item, qty }) => (
                  <li key={item.id} className="py-5 flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <VegMark isVeg={item.is_veg} />
                        <h3 className="font-display text-base font-bold text-neutral-950 truncate">
                          {item.name}
                        </h3>
                      </div>
                      <p className="mt-1 text-xs text-neutral-500">
                        {item.category} · <span className="font-mono tabular-nums">₹{item.price}</span> each
                      </p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="inline-flex items-center rounded-lg border border-neutral-200 bg-white">
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, qty - 1)}
                          aria-label={`Decrease ${item.name}`}
                          className="wk-press flex h-9 w-9 items-center justify-center text-neutral-600 hover:text-neutral-950"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center font-mono text-sm font-semibold tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, qty + 1)}
                          aria-label={`Increase ${item.name}`}
                          className="wk-press flex h-9 w-9 items-center justify-center text-neutral-600 hover:text-neutral-950"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="w-16 text-right font-mono text-sm font-bold tabular-nums text-neutral-950">
                        ₹{item.price * qty}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="wk-press flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-4">
              <div className="wk-shadow-card rounded-2xl border border-neutral-200 bg-white p-6">
                <h2 className="font-display text-lg font-bold text-neutral-950">Summary</h2>
                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between text-neutral-600">
                    <span>Subtotal</span>
                    <span className="font-mono font-semibold tabular-nums text-neutral-950">₹{subtotal}</span>
                  </div>
                  <div className="flex justify-between text-neutral-600">
                    <span>Est. Points Earned</span>
                    <span className="font-mono font-semibold tabular-nums text-orange-600">
                      +{Math.floor(subtotal / settings.points_per_rupee_unit) * settings.points_earned_per_unit} pts
                    </span>
                  </div>
                </div>

                {!settings.shop_is_open && (
                  <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                    {settings.closed_message}
                  </p>
                )}

                <button
                  type="button"
                  disabled={!settings.shop_is_open}
                  onClick={() => navigate('/checkout')}
                  className="wk-press mt-6 w-full rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-neutral-300"
                >
                  Proceed to Checkout
                </button>
                <Link
                  to="/menu"
                  className="mt-3 block text-center text-xs font-medium text-neutral-600 hover:text-neutral-950"
                >
                  Add More Items
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
