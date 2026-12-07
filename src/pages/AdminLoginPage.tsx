import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { authService } from '../services/authService';
import { WingKongLogo } from '../components/BrandMark';

export function AdminLoginPage() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user && profile && (profile.role === 'admin' || profile.role === 'staff')) {
      navigate('/admin', { replace: true });
    }
  }, [user, profile, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await authService.signInWithPassword(email, password);
      const loadedProfile = await refreshProfile();
      if (!loadedProfile || (loadedProfile.role !== 'admin' && loadedProfile.role !== 'staff')) {
        await signOut();
        setError('Access denied. This portal is restricted to WING KONG Owner (admin) and Staff accounts.');
        return;
      }
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const configured = authService.isConfigured();

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col items-center justify-center px-4 py-12">
      <div className="wk-shadow-card w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-neutral-100 pb-5">
          <WingKongLogo />
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600">
            <ShieldCheck className="h-4 w-4 text-orange-600" />
            <span>Owner &amp; Staff</span>
          </span>
        </div>

        <h1 className="mt-6 font-display text-2xl font-extrabold text-neutral-950">
          Kitchen Operations Sign In
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Sign in with your assigned Owner or Staff email and password.
        </p>

        {!configured && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            Configure <span className="font-mono">VITE_SUPABASE_URL</span> and{' '}
            <span className="font-mono">VITE_SUPABASE_ANON_KEY</span> in <span className="font-mono">.env</span>{' '}
            and run <span className="font-mono">supabase/schema.sql</span> to activate staff login.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-neutral-700 mb-1.5">
              Staff / Owner Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@wingkong.in"
                className="w-full rounded-lg border border-neutral-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-neutral-950 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-600/15"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-neutral-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-neutral-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-neutral-950 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-600/15"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="wk-press w-full rounded-xl bg-neutral-950 px-4 py-3 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-60"
          >
            {loading ? 'Signing In...' : 'Access Operations Dashboard'}
          </button>
        </form>

        <div className="mt-6 border-t border-neutral-100 pt-4 flex items-center justify-between text-xs text-neutral-500">
          <Link to="/" className="hover:text-neutral-950">
            &larr; Back to Storefront
          </Link>
          <Link to="/login" className="hover:text-orange-600">
            Customer Login
          </Link>
        </div>
      </div>
    </div>
  );
}
