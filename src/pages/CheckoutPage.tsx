import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, CreditCard, Gift, Smartphone, Store } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useStore } from '../contexts/StoreContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { PaymentMethod } from '../types/database';
import { VegMark } from '../components/BrandMark';

export function CheckoutPage() {
  const { user, profile, refreshProfile } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const { settings, activeOffers } = useStore();
  const navigate = useNavigate();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [transactionId, setTransactionId] = useState('');
  const [notes, setNotes] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromoCode, setAppliedPromoCode] = useState('');
  const [redeemPoints, setRedeemPoints] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const availablePoints = profile?.points_balance ?? 0;

  // Compute applied festival offer
  const matchedOffer = useMemo(() => {
    if (!appliedPromoCode) return null;
    return activeOffers.find(
      (o) => o.promo_code.trim().toLowerCase() === appliedPromoCode.trim().toLowerCase()
    );
  }, [activeOffers, appliedPromoCode]);

  const promoDiscount = matchedOffer
    ? Math.floor((subtotal * matchedOffer.discount_percent) / 100)
    : 0;

  // Max points redeemable respects admin cap, user balance, and remaining payable subtotal
  const maxPointsAllowed = useMemo(() => {
    const remainingAfterPromo = Math.max(0, subtotal - promoDiscount);
    const maxPointsForBill = remainingAfterPromo * settings.redeem_points_per_rupee;
    return Math.min(availablePoints, settings.max_redeem_points_per_order, maxPointsForBill);
  }, [availablePoints, settings, subtotal, promoDiscount]);

  const clampedRedeemPoints = Math.min(redeemPoints, maxPointsAllowed);
  const pointsDiscount = Math.floor(clampedRedeemPoints / settings.redeem_points_per_rupee);
  const totalDiscount = Math.min(subtotal, promoDiscount + pointsDiscount);
  const finalTotal = Math.max(0, subtotal - totalDiscount);

  const estEarnedPoints =
    Math.floor(finalTotal / settings.points_per_rupee_unit) * settings.points_earned_per_unit;

  const handleApplyPromo = () => {
    setError('');
    const code = promoInput.trim();
    if (!code) {
      setAppliedPromoCode('');
      return;
    }
    const found = activeOffers.find(
      (o) => o.promo_code.trim().toLowerCase() === code.toLowerCase()
    );
    if (!found) {
      setError(`Promo code "${code}" is not active right now.`);
      return;
    }
    setAppliedPromoCode(found.promo_code);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured yet. Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to place live orders.');
      return;
    }
    if (!user) {
      navigate('/login');
      return;
    }
    if (!settings.shop_is_open) {
      setError(settings.closed_message);
      return;
    }
    if (items.length === 0) {
      setError('Your bag is empty.');
      return;
    }
    if ((paymentMethod === 'UPI' || paymentMethod === 'Card') && transactionId.trim().length < 4) {
      setError('Please enter your UPI / Card transaction reference ID (at least 4 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const paymentStatus = paymentMethod === 'Counter' ? 'Pending' : 'Paid';

      const { data: orderRow, error: orderErr } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,
          subtotal,
          discount: totalDiscount,
          points_redeemed: clampedRedeemPoints,
          promo_code: matchedOffer ? matchedOffer.promo_code : '',
          total: finalTotal,
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          transaction_id: transactionId.trim(),
          status: 'Placed',
          notes: notes.trim(),
        })
        .select('*')
        .single();

      if (orderErr) throw orderErr;

      // Insert itemized lines
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const lineItems = items.map(({ item, qty }) => ({
        order_id: orderRow.id,
        item_id: uuidRegex.test(item.id) ? item.id : null,
        name: item.name,
        qty,
        price: item.price,
      }));

      const { error: itemsErr } = await supabase.from('order_items').insert(lineItems);
      if (itemsErr) throw itemsErr;

      await refreshProfile();
      clearCart();
      navigate(`/orders?placed=${orderRow.order_code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-neutral-950">Your bag is empty</h1>
        <p className="mt-2 text-sm text-neutral-600">Add items from the menu before checking out.</p>
        <Link
          to="/menu"
          className="wk-press mt-6 inline-block rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Go to Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-[80vh]">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
        <div className="border-b border-neutral-200 pb-5">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-neutral-950">Checkout</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Ordering for <span className="font-semibold text-neutral-900">{profile?.name || user?.email}</span>
            {profile?.phone ? ` · ${profile.phone}` : ''}
          </p>
        </div>

        {!settings.shop_is_open && (
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
            <AlertCircle className="h-5 w-5 text-red-700 shrink-0" />
            <div>
              <p className="font-semibold">Kitchen Currently Closed</p>
              <p className="text-xs text-red-700">{settings.closed_message}</p>
            </div>
          </div>
        )}

        <form onSubmit={handlePlaceOrder} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            {/* Loyalty Points Redemption */}
            <section className="wk-shadow-card rounded-2xl border border-neutral-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Gift className="h-5 w-5 text-orange-600" />
                  <h2 className="font-display text-base font-bold text-neutral-950">
                    Redeem Loyalty Points
                  </h2>
                </div>
                <span className="font-mono text-xs font-semibold text-neutral-700 tabular-nums">
                  Balance: {availablePoints} pts
                </span>
              </div>

              <p className="mt-2 text-xs text-neutral-600">
                Rate: <span className="font-mono font-semibold">{settings.redeem_points_per_rupee} pts = ₹1 off</span> · Max{' '}
                <span className="font-mono font-semibold">{settings.max_redeem_points_per_order} pts</span> per order.
              </p>

              {maxPointsAllowed >= settings.redeem_points_per_rupee ? (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={maxPointsAllowed}
                      step={settings.redeem_points_per_rupee}
                      value={clampedRedeemPoints}
                      onChange={(e) => setRedeemPoints(Number(e.target.value))}
                      className="w-full accent-orange-600"
                    />
                    <span className="w-24 text-right font-mono text-xs font-bold tabular-nums text-orange-700">
                      {clampedRedeemPoints} pts (-₹{pointsDiscount})
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setRedeemPoints(maxPointsAllowed)}
                      className="wk-press rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                    >
                      Use Max ({maxPointsAllowed} pts)
                    </button>
                    {clampedRedeemPoints > 0 && (
                      <button
                        type="button"
                        onClick={() => setRedeemPoints(0)}
                        className="wk-press rounded-lg px-3 py-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-900"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-xs text-neutral-500">
                  Earn at least {settings.redeem_points_per_rupee} points from completed orders to unlock instant discounts.
                </p>
              )}
            </section>

            {/* Festival Promo Code */}
            <section className="wk-shadow-card rounded-2xl border border-neutral-200 bg-white p-6">
              <h2 className="font-display text-base font-bold text-neutral-950">Festival Offer Code</h2>
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="Enter promo code (if active)"
                  className="flex-1 rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm font-mono uppercase text-neutral-950 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-600/15"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="wk-press rounded-lg bg-neutral-950 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
                >
                  Apply
                </button>
              </div>
              {matchedOffer && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    {matchedOffer.title} applied ({matchedOffer.discount_percent}% off · -₹{promoDiscount})
                  </span>
                </p>
              )}
            </section>

            {/* Payment Method */}
            <section className="wk-shadow-card rounded-2xl border border-neutral-200 bg-white p-6">
              <h2 className="font-display text-base font-bold text-neutral-950">Payment Method</h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { id: 'UPI' as const, label: 'UPI Transfer', sub: 'GPay / PhonePe / Paytm', icon: Smartphone },
                  { id: 'Card' as const, label: 'Card Payment', sub: 'POS / Online Ref', icon: CreditCard },
                  { id: 'Counter' as const, label: 'Pay at Counter', sub: 'Cash / QR on Pickup', icon: Store },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`wk-press flex flex-col items-start rounded-xl border p-4 text-left transition-colors ${
                        active
                          ? 'border-orange-600 bg-orange-50/70'
                          : 'border-neutral-200 bg-white hover:border-neutral-300'
                      }`}
                    >
                      <Icon className={`h-5 w-5 ${active ? 'text-orange-600' : 'text-neutral-500'}`} />
                      <span className="mt-2 text-sm font-bold text-neutral-950">{opt.label}</span>
                      <span className="text-[11px] text-neutral-500">{opt.sub}</span>
                    </button>
                  );
                })}
              </div>

              {(paymentMethod === 'UPI' || paymentMethod === 'Card') && (
                <div className="mt-4">
                  <label htmlFor="txn-id" className="block text-xs font-medium text-neutral-700 mb-1.5">
                    Transaction / UTR Reference ID
                  </label>
                  <input
                    id="txn-id"
                    type="text"
                    required
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="e.g. UTR4298123490"
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-mono text-neutral-950 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-600/15"
                  />
                </div>
              )}

              <div className="mt-4">
                <label htmlFor="order-notes" className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Kitchen Notes (Optional)
                </label>
                <textarea
                  id="order-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Extra crispy, less spice, cutlery request..."
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-sm text-neutral-950 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-600/15"
                />
              </div>
            </section>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-5">
            <div className="wk-shadow-card sticky top-24 rounded-2xl border border-neutral-200 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-neutral-950">Order Summary</h2>
              <ul className="mt-4 divide-y divide-neutral-100 max-h-64 overflow-y-auto">
                {items.map(({ item, qty }) => (
                  <li key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <VegMark isVeg={item.is_veg} />
                      <span className="truncate text-neutral-800">
                        <span className="font-mono font-semibold">{qty}x</span> {item.name}
                      </span>
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-neutral-950 shrink-0">
                      ₹{item.price * qty}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 border-t border-neutral-200 pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-neutral-600">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">₹{subtotal}</span>
                </div>
                {promoDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Promo ({matchedOffer?.promo_code})</span>
                    <span className="font-mono tabular-nums">-₹{promoDiscount}</span>
                  </div>
                )}
                {pointsDiscount > 0 && (
                  <div className="flex justify-between text-orange-700">
                    <span>Points Redeemed ({clampedRedeemPoints} pts)</span>
                    <span className="font-mono tabular-nums">-₹{pointsDiscount}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-neutral-100 pt-3 text-base font-bold text-neutral-950">
                  <span>Total Payable</span>
                  <span className="font-mono text-lg tabular-nums">₹{finalTotal}</span>
                </div>
                <p className="text-xs text-neutral-500">
                  You will earn <span className="font-mono font-semibold text-orange-600">+{estEarnedPoints} pts</span> once this order is Completed.
                </p>
              </div>

              {error && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !settings.shop_is_open}
                className="wk-press mt-6 w-full rounded-xl bg-orange-600 px-5 py-3.5 text-sm font-semibold text-white shadow-md shadow-orange-600/20 hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-neutral-300"
              >
                {submitting ? 'Placing Order...' : `Place Order · ₹${finalTotal}`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
