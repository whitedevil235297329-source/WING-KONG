import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ChefHat, Clock, PackageCheck, XCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Order, OrderStatus } from '../types/database';

const PROGRESS_STEPS: OrderStatus[] = ['Placed', 'Preparing', 'Ready', 'Completed'];

export function OrdersPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const placedCode = searchParams.get('placed');

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOrders = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || !user) {
      setLoading(false);
      return;
    }

    const { data, error: fetchErr } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (fetchErr) {
      setError(fetchErr.message);
    } else {
      setOrders((data as Order[]) ?? []);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Live Supabase Realtime tracking for customer's orders
  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client || !user) return;

    const channel = client
      .channel(`customer-orders-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchOrders();
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [user, fetchOrders]);

  return (
    <div className="bg-white min-h-[75vh]">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 sm:py-12">
        <div className="border-b border-neutral-200 pb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-neutral-950">
              My Orders
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Live kitchen tracking updates automatically as our chefs prepare your food.
            </p>
          </div>
          <Link
            to="/menu"
            className="text-xs font-semibold text-orange-600 hover:text-orange-700"
          >
            Order Again &rarr;
          </Link>
        </div>

        {placedCode && (
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
            <div>
              <p className="font-semibold">Order {placedCode} Received!</p>
              <p className="text-xs text-emerald-800">
                Stay on this page to watch live kitchen status updates.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-8 space-y-4">
            {[1, 2].map((n) => (
              <div key={n} className="h-44 animate-pulse rounded-2xl border border-neutral-200 bg-neutral-100" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-neutral-200 bg-neutral-50/50 p-12 text-center">
            <h2 className="font-display text-lg font-bold text-neutral-950">No orders placed yet</h2>
            <p className="mt-1 text-sm text-neutral-600">
              Your order history and live kitchen tracker will appear here.
            </p>
            <Link
              to="/menu"
              className="wk-press mt-6 inline-block rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Explore Menu
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {orders.map((order) => {
              const currentStepIdx = PROGRESS_STEPS.indexOf(order.status);
              const isCancelled = order.status === 'Cancelled';

              return (
                <article
                  key={order.id}
                  className="wk-shadow-card rounded-2xl border border-neutral-200 bg-white p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-100 pb-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-base font-bold text-neutral-950">
                          {order.order_code}
                        </span>
                        <span className="text-xs text-neutral-500">·</span>
                        <span className="text-xs text-neutral-500 font-mono tabular-nums">
                          {new Date(order.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-neutral-500">
                        Payment: {order.payment_method} ({order.payment_status})
                        {order.transaction_id ? ` · Ref: ${order.transaction_id}` : ''}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-mono text-lg font-bold tabular-nums text-neutral-950">
                        ₹{order.total}
                      </p>
                      <p
                        className={`text-xs font-semibold ${
                          isCancelled
                            ? 'text-red-700'
                            : order.status === 'Completed'
                            ? 'text-emerald-700'
                            : 'text-orange-600'
                        }`}
                      >
                        Status: {order.status}
                      </p>
                    </div>
                  </div>

                  {/* Live 4-Step Progress Bar */}
                  {isCancelled ? (
                    <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                      <XCircle className="h-4 w-4 text-red-600 shrink-0" />
                      <span>This order was cancelled. Any redeemed loyalty points were refunded.</span>
                    </div>
                  ) : (
                    <div className="mt-5 grid grid-cols-4 gap-2">
                      {PROGRESS_STEPS.map((step, idx) => {
                        const completed = idx <= currentStepIdx;
                        const active = idx === currentStepIdx;
                        const icons = [Clock, ChefHat, PackageCheck, CheckCircle2];
                        const StepIcon = icons[idx];

                        return (
                          <div key={step} className="flex flex-col items-center text-center">
                            <div
                              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                                active
                                  ? 'border-orange-600 bg-orange-600 text-white shadow-sm'
                                  : completed
                                  ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                                  : 'border-neutral-200 bg-neutral-50 text-neutral-400'
                              }`}
                            >
                              <StepIcon className="h-4 w-4" />
                            </div>
                            <span
                              className={`mt-1.5 text-[11px] font-semibold ${
                                active
                                  ? 'text-orange-700'
                                  : completed
                                  ? 'text-neutral-900'
                                  : 'text-neutral-400'
                              }`}
                            >
                              {step}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Items Breakdown */}
                  {order.order_items && order.order_items.length > 0 && (
                    <ul className="mt-5 border-t border-neutral-100 pt-4 space-y-1.5 text-sm">
                      {order.order_items.map((line) => (
                        <li key={line.id} className="flex justify-between text-neutral-700">
                          <span>
                            <span className="font-mono font-semibold text-neutral-950">{line.qty}x</span>{' '}
                            {line.name}
                          </span>
                          <span className="font-mono tabular-nums text-neutral-900">
                            ₹{line.price * line.qty}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {order.discount > 0 && (
                    <p className="mt-3 text-xs text-emerald-700 font-medium">
                      Saved ₹{order.discount}
                      {order.points_redeemed > 0 ? ` (${order.points_redeemed} pts redeemed)` : ''}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
