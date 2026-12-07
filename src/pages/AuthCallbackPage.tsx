import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../supabaseClient.js';

export function AuthCallbackPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errDesc = params.get('error_description') || params.get('error');
    if (errDesc) {
      setError(errDesc);
      return;
    }

    const code = params.get('code');
    if (code && supabase) {
      supabase.auth.exchangeCodeForSession(code).catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to complete Google sign in.');
      });
    }
  }, []);

  useEffect(() => {
    if (error) return;
    if (!loading && user) {
      navigate('/menu', { replace: true });
    } else if (!loading && !user) {
      const hasCode = new URLSearchParams(window.location.search).has('code');
      const hasToken = window.location.hash.includes('access_token');
      if (!hasCode && !hasToken) {
        navigate('/login', { replace: true });
      }
    }
  }, [user, loading, error, navigate]);

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-white px-4">
        <div className="max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="font-display text-base font-bold text-red-900">Sign-in could not complete</p>
          <p className="mt-1 text-xs text-red-800">{error}</p>
          <Link
            to="/login"
            className="mt-4 inline-block rounded-lg bg-neutral-950 px-4 py-2 text-xs font-semibold text-white"
          >
            Back to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-white">
      <div className="text-center">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-neutral-300 border-t-orange-600" />
        <p className="mt-3 text-sm text-neutral-600">Completing sign in...</p>
      </div>
    </div>
  );
}
