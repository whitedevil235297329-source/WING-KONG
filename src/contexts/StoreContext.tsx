import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, WING_KONG_CATALOG } from '../data/wingKongMenu';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { CafeSettings, FestivalOffer, MenuItem } from '../types/database';

interface StoreContextValue {
  menuItems: MenuItem[];
  settings: CafeSettings;
  activeOffers: FestivalOffer[];
  allOffers: FestivalOffer[];
  activeVisitors: number;
  loadingStore: boolean;
  refreshStore: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

function getSessionKey(): string {
  const keyName = 'wk_visitor_session_id';
  let existing = sessionStorage.getItem(keyName);
  if (!existing) {
    existing = crypto.randomUUID ? crypto.randomUUID() : `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(keyName, existing);
  }
  return existing;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>(WING_KONG_CATALOG);
  const [settings, setSettings] = useState<CafeSettings>(DEFAULT_SETTINGS);
  const [allOffers, setAllOffers] = useState<FestivalOffer[]>([]);
  const [activeVisitors, setActiveVisitors] = useState<number>(1);
  const [loadingStore, setLoadingStore] = useState<boolean>(isSupabaseConfigured);

  const refreshStore = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoadingStore(false);
      return;
    }

    try {
      const [menuRes, settingsRes, offersRes] = await Promise.all([
        supabase.from('menu_items').select('*').order('sort_order', { ascending: true }).order('name', { ascending: true }),
        supabase.from('settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('festival_offers').select('*').order('created_at', { ascending: false }),
      ]);

      if (!menuRes.error && menuRes.data && menuRes.data.length > 0) {
        setMenuItems(menuRes.data as MenuItem[]);
      }
      if (!settingsRes.error && settingsRes.data) {
        setSettings(settingsRes.data as CafeSettings);
      }
      if (!offersRes.error && offersRes.data) {
        setAllOffers(offersRes.data as FestivalOffer[]);
      }
    } catch (err) {
      console.error('Error loading store state:', err);
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  // Realtime subscriptions for live menu availability, shop open/closed status, festival offers, & visitor presence
  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) return;

    const storeChannel = client
      .channel('wk-storefront-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items' }, () => {
        refreshStore();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, (payload) => {
        if (payload.new && typeof payload.new === 'object' && 'shop_is_open' in payload.new) {
          setSettings(payload.new as CafeSettings);
        } else {
          refreshStore();
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'festival_offers' }, () => {
        refreshStore();
      })
      .subscribe();

    const sessionId = getSessionKey();
    const presenceChannel = client.channel('wk-live-traffic', {
      config: { presence: { key: sessionId } },
    });

    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        setActiveVisitors(Math.max(1, Object.keys(state).length));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({
            online_at: new Date().toISOString(),
            path: window.location.pathname,
          });
        }
      });

    return () => {
      client.removeChannel(storeChannel);
      client.removeChannel(presenceChannel);
    };
  }, [refreshStore]);

  const activeOffers = allOffers.filter((offer) => offer.is_active);

  return (
    <StoreContext.Provider
      value={{
        menuItems,
        settings,
        activeOffers,
        allOffers,
        activeVisitors,
        loadingStore,
        refreshStore,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
