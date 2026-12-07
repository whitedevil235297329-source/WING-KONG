import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Save } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function ProfilePage() {
  const { user, profile, updateProfile, signOut } = useAuth();
  const [name, setName] = useState(profile?.name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    try {
      await updateProfile({ name, phone });
      setMessage('Profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white min-h-[75vh]">
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-10 sm:py-12">
        <div className="flex items-center justify-between border-b border-neutral-200 pb-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-neutral-950">
              My Profile
            </h1>
            <p className="mt-1 text-sm text-neutral-600">{profile?.email || user?.email}</p>
          </div>

          <button
            type="button"
            onClick={signOut}
            className="wk-press inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        <form
          onSubmit={handleSave}
          className="wk-shadow-card mt-8 rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 space-y-5"
        >
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-neutral-700 mb-1.5">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-600/15"
            />
          </div>

          <div>
            <label htmlFor="prof-phone" className="block text-xs font-medium text-neutral-700 mb-1.5">
              Phone Number
            </label>
            <input
              id="prof-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-mono text-neutral-950 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-600/15"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-neutral-50 px-4 py-3 text-sm">
            <span className="text-neutral-600">Loyalty Points Balance</span>
            <Link to="/points" className="font-mono font-bold text-orange-600 hover:underline">
              {profile?.points_balance ?? 0} pts &rarr;
            </Link>
          </div>

          {message && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800">
              {message}
            </p>
          )}
          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="wk-press inline-flex items-center gap-2 rounded-xl bg-neutral-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
