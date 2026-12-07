import React, { useEffect, useState } from 'react';
import { Gift } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { LoyaltyTransaction } from '../types/database';

export function LoyaltyPage() {
  const { user, profile } = useAuth();
  const { settings } = useStore();
  const [transactions, setTransactions] = useState<LoyaltyTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user) {
      setLoading(false);
      return;
    }

    supabase
      .from('loyalty_transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setTransactions((data as LoyaltyTransaction[]) ?? []);
        setLoading(false);
      });
  }, [user]);

  return (
    <div className="bg-white min-h-[75vh]">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 sm:py-12">
        <div className="border-b border-neutral-200 pb-5">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-neutral-950">
            My Loyalty Points
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Points are credited automatically when an order status reaches Completed.
          </p>
        </div>

        {/* Balance & Rules Card */}
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="wk-shadow-card rounded-2xl border border-neutral-200 bg-white p-6">
            <div className="flex items-center gap-2.5 text-orange-600">
              <Gift className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wide">Available Balance</span>
            </div>
            <p className="mt-3 font-mono text-4xl font-extrabold tabular-nums text-neutral-950">
              {profile?.points_balance ?? 0} <span className="text-lg font-medium text-neutral-500">pts</span>
            </p>
            <p className="mt-2 text-xs text-neutral-600">
              Worth up to{' '}
              <span className="font-mono font-semibold text-neutral-900">
                ₹{Math.floor((profile?.points_balance ?? 0) / settings.redeem_points_per_rupee)}
              </span>{' '}
              in checkout discounts.
            </p>
          </div>

          <div className="wk-shadow-card rounded-2xl border border-neutral-200 bg-neutral-50/70 p-6 flex flex-col justify-center space-y-2 text-sm text-neutral-700">
            <p>
              <span className="font-semibold text-neutral-950">Earn Rate:</span>{' '}
              <span className="font-mono">{settings.points_earned_per_unit} pt</span> per{' '}
              <span className="font-mono">₹{settings.points_per_rupee_unit}</span> spent
            </p>
            <p>
              <span className="font-semibold text-neutral-950">Redeem Value:</span>{' '}
              <span className="font-mono">{settings.redeem_points_per_rupee} pts = ₹1 off</span>
            </p>
            <p>
              <span className="font-semibold text-neutral-950">Per-Order Limit:</span> Up to{' '}
              <span className="font-mono">{settings.max_redeem_points_per_order} pts</span> per order
            </p>
          </div>
        </div>

        {/* Points Ledger */}
        <div className="mt-10">
          <h2 className="font-display text-lg font-bold text-neutral-950">Points History</h2>
          {loading ? (
            <div className="mt-4 h-40 animate-pulse rounded-2xl border border-neutral-200 bg-neutral-100" />
          ) : transactions.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-neutral-200 bg-neutral-50/50 p-10 text-center text-sm text-neutral-600">
              No loyalty transactions yet. Complete your first order to start earning points!
            </div>
          ) : (
            <div className="wk-shadow-card mt-4 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Activity</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-neutral-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                        {new Date(tx.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 text-neutral-800">{tx.note || 'Loyalty activity'}</td>
                      <td className="px-5 py-3.5 capitalize text-xs font-medium text-neutral-600">
                        {tx.type}
                      </td>
                      <td
                        className={`px-5 py-3.5 text-right font-mono font-bold tabular-nums ${
                          tx.points >= 0 ? 'text-emerald-700' : 'text-orange-700'
                        }`}
                      >
                        {tx.points >= 0 ? `+${tx.points}` : tx.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
