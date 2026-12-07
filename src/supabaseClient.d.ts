import type { OAuthResponse, SupabaseClient } from '@supabase/supabase-js';

export declare const isSupabaseConfigured: boolean;
export declare const supabase: SupabaseClient | null;
export declare function loginWithGoogle(redirectPath?: string): Promise<OAuthResponse['data']>;
