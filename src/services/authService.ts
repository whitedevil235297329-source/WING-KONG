import { supabase, isSupabaseConfigured } from '../lib/supabase';

export interface SignupMetadata {
  name: string;
  phone: string;
}

/**
 * Modular Auth Service
 * Structured so Email OTP, Google OAuth, Staff/Owner Password, and future Phone OTP
 * share one clean contract without coupling UI components to Supabase internals.
 */
export const authService = {
  isConfigured(): boolean {
    return isSupabaseConfigured && supabase !== null;
  },

  async sendEmailOtp(email: string, metadata?: SignupMetadata, shouldCreateUser = true) {
    if (!supabase) {
      throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
    }
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        shouldCreateUser,
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: metadata
          ? {
              name: metadata.name.trim(),
              phone: metadata.phone.trim(),
            }
          : undefined,
      },
    });
    if (error) throw error;
  },

  async verifyEmailOtp(email: string, token: string, metadata?: SignupMetadata) {
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }
    const { data, error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: token.trim(),
      type: 'email',
    });
    if (error) throw error;

    // Ensure name & phone are synced to profile on signup verification
    if (data.user && metadata) {
      await supabase
        .from('profiles')
        .update({
          name: metadata.name.trim(),
          phone: metadata.phone.trim(),
        })
        .eq('id', data.user.id);
    }

    return data;
  },

  async signInWithGoogle(redirectPath = '/auth/callback') {
    if (!supabase) {
      throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}${redirectPath}`,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });
    if (error) throw error;
  },

  async signInWithPassword(email: string, password: string) {
    if (!supabase) {
      throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw error;
    return data;
  },

  /**
   * Future extension point: Phone OTP (SMS)
   * Enable Twilio/MessageBird in Supabase Auth -> Providers -> Phone and wire here.
   */
  async sendPhoneOtp(phone: string) {
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }
    const { error } = await supabase.auth.signInWithOtp({ phone: phone.trim() });
    if (error) throw error;
  },

  async verifyPhoneOtp(phone: string, token: string) {
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }
    const { data, error } = await supabase.auth.verifyOtp({
      phone: phone.trim(),
      token: token.trim(),
      type: 'sms',
    });
    if (error) throw error;
    return data;
  },

  async signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },
};
