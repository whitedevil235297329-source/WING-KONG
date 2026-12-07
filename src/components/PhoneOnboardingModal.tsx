import React, { useState } from 'react';
import { Phone } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function PhoneOnboardingModal() {
  const { needsPhoneOnboarding, profile, updateProfile } = useAuth();
  const [name, setName] = useState(profile?.name || '');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!needsPhoneOnboarding) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit mobile number for order updates.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        name: name.trim() || profile?.name || 'Guest',
        phone: phone.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save phone number.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/40 backdrop-blur-[2px] p-4">
      <div className="wk-shadow-card w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600 mb-4">
          <Phone className="h-5 w-5" />
        </div>
        <h2 className="font-display text-xl font-bold text-neutral-950">Complete Your Profile</h2>
        <p className="mt-1.5 text-sm text-neutral-600">
          Add your phone number so our kitchen can coordinate pickup and live order status updates.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="onboard-name" className="block text-xs font-medium text-neutral-700 mb-1.5">
              Full Name
            </label>
            <input
              id="onboard-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-600/15"
            />
          </div>

          <div>
            <label htmlFor="onboard-phone" className="block text-xs font-medium text-neutral-700 mb-1.5">
              Phone Number
            </label>
            <input
              id="onboard-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 9876543210"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-mono text-neutral-950 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-600/15"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="wk-press w-full rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save & Continue'}
          </button>
        </form>
      </div>
    </div>
  );
}
