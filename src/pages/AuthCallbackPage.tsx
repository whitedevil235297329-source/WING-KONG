import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function AuthCallbackPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading) {
      navigate(user ? '/menu' : '/login', { replace: true });
    }
  }, [user, loading, navigate]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-white">
      <div className="text-center">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-neutral-300 border-t-orange-600" />
        <p className="mt-3 text-sm text-neutral-600">Completing sign in...</p>
      </div>
    </div>
  );
}
