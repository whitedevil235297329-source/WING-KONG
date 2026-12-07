import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Bell,
  ClipboardList,
  LogOut,
  Plus,
  Power,
  Search,
  Settings as SettingsIcon,
  Sliders,
  Sparkles,
  Trash2,
  Users,
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MENU_CATEGORIES } from '../data/wingKongMenu';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';
import { supabase } from '../lib/supabase';
import type {
  CafeSettings,
  FestivalOffer,
  MenuItem,
  Order,
  OrderStatus,
  PaymentStatus,
  Profile,
  SiteActivity,
  UserRole,
} from '../types/database';
import { playNewOrderChime, playOverloadAlertChime } from '../utils/sound';
import { VegMark, WingKongLogo } from '../components/BrandMark';
import { TrafficChart, type TrafficPoint } from '../components/TrafficChart';

type AdminTab = 'orders' | 'menu' | 'offers' | 'customers' | 'settings';

const ORDER_STATUSES: OrderStatus[] = ['Placed', 'Preparing', 'Ready', 'Completed', 'Cancelled'];
const PAYMENT_STATUSES: PaymentStatus[] = ['Pending', 'Paid', 'Failed', 'Refunded'];

export function AdminDashboardPage() {
  const { profile, signOut } = useAuth();
  const { menuItems, settings, allOffers, activeVisitors, refreshStore } = useStore();
  const isOwner = profile?.role === 'admin';

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [unreadOrders, setUnreadOrders] = useState(0);

  // Orders state
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [paymentFilter, setPaymentFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'all'>('today');
  const [searchTerm, setSearchTerm] = useState('');

  // Customers & Team state
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);

  // Traffic history state
  const [activityLogs, setActivityLogs] = useState<SiteActivity[]>([]);
  const lastOverloadChimeRef = useRef<number>(0);

  // Menu form state
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [menuFormOpen, setMenuFormOpen] = useState(false);
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState('Wings');
  const [itemDesc, setItemDesc] = useState('');
  const [itemPrice, setItemPrice] = useState('210');
  const [itemVeg, setItemVeg] = useState(false);
  const [itemImageUrl, setItemImageUrl] = useState('');
  const [itemAvailable, setItemAvailable] = useState(true);
  const [savingMenu, setSavingMenu] = useState(false);

  // Offer form state
  const [offerTitle, setOfferTitle] = useState('');
  const [offerSubtitle, setOfferSubtitle] = useState('');
  const [offerBadge, setOfferBadge] = useState('Festival Special');
  const [offerCode, setOfferCode] = useState('');
  const [offerDiscount, setOfferDiscount] = useState('15');
  const [savingOffer, setSavingOffer] = useState(false);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<CafeSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setFeedbackBanner({ type, text });
    window.setTimeout(() => setFeedbackBanner(null), 4000);
  };

  const fetchOrders = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('orders')
      .select('*, profiles(name, phone, email), order_items(*)')
      .order('created_at', { ascending: false })
      .limit(200);

    if (!error && data) {
      setOrders(data as Order[]);
    }
    setLoadingOrders(false);
  }, []);

  const fetchCustomers = useCallback(async () => {
    if (!supabase) return;
    setLoadingCustomers(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      setCustomers(data as Profile[]);
    }
    setLoadingCustomers(false);
  }, []);

  const fetchActivity = useCallback(async () => {
    if (!supabase) return;
    const since = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const { data } = await supabase
      .from('site_activity')
      .select('*')
      .gte('created_at', since)
      .order('created_at', { ascending: true });
    if (data) {
      setActivityLogs(data as SiteActivity[]);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    fetchCustomers();
    fetchActivity();
  }, [fetchOrders, fetchCustomers, fetchActivity]);

  // Live new-order + updates Realtime subscription
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    const channel = client
      .channel('wk-admin-orders-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, () => {
        setUnreadOrders((c) => c + 1);
        if (soundEnabled) playNewOrderChime();
        fetchOrders();
        fetchActivity();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, () => {
        fetchOrders();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'site_activity' }, () => {
        fetchActivity();
      })
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [soundEnabled, fetchOrders, fetchActivity]);

  // Orders per minute & traffic status computation
  const ordersPerMin = useMemo(() => {
    const oneMinAgo = Date.now() - 60 * 1000;
    return orders.filter((o) => new Date(o.created_at).getTime() >= oneMinAgo).length;
  }, [orders]);

  const trafficState = useMemo(() => {
    if (
      activeVisitors > settings.traffic_overload_threshold ||
      ordersPerMin >= settings.orders_per_min_threshold
    ) {
      return 'OVERLOAD' as const;
    }
    if (activeVisitors >= settings.traffic_busy_threshold) {
      return 'Busy' as const;
    }
    return 'Normal' as const;
  }, [activeVisitors, ordersPerMin, settings]);

  // Trigger audio alert on OVERLOAD state (cooldown 20s)
  useEffect(() => {
    if (trafficState === 'OVERLOAD' && soundEnabled) {
      const now = Date.now();
      if (now - lastOverloadChimeRef.current > 20000) {
        lastOverloadChimeRef.current = now;
        playOverloadAlertChime();
      }
    }
  }, [trafficState, soundEnabled]);

  // Record a lightweight activity heartbeat every 60s while admin dashboard is active
  useEffect(() => {
    if (!supabase) return;
    const logBeat = () => {
      supabase
        ?.from('site_activity')
        .insert({
          active_sessions: activeVisitors,
          orders_per_min: ordersPerMin,
          event_type: 'heartbeat',
        })
        .then(() => fetchActivity());
    };
    const timer = window.setInterval(logBeat, 60000);
    return () => window.clearInterval(timer);
  }, [activeVisitors, ordersPerMin, fetchActivity]);

  const chartPoints: TrafficPoint[] = useMemo(() => {
    const base = activityLogs.slice(-15).map((entry) => ({
      label: new Date(entry.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      sessions: Math.max(1, entry.active_sessions || activeVisitors),
      ordersPerMin: entry.orders_per_min,
    }));
    base.push({
      label: 'Now',
      sessions: activeVisitors,
      ordersPerMin,
    });
    return base;
  }, [activityLogs, activeVisitors, ordersPerMin]);

  // Summary metrics for today
  const summaryStats = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const todaysOrders = orders.filter((o) => new Date(o.created_at) >= startOfToday);
    const todaysRevenue = todaysOrders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.total, 0);
    const pendingCount = orders.filter((o) =>
      ['Placed', 'Preparing', 'Ready'].includes(o.status)
    ).length;

    return {
      todaysCount: todaysOrders.length,
      todaysRevenue,
      pendingCount,
    };
  }, [orders]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;

    return orders.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (paymentFilter !== 'All' && o.payment_status !== paymentFilter) return false;

      const createdMs = new Date(o.created_at).getTime();
      if (dateFilter === 'today' && createdMs < startOfToday) return false;
      if (dateFilter === 'week' && createdMs < sevenDaysAgo) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const codeMatch = o.order_code.toLowerCase().includes(q);
        const phoneMatch = (o.profiles?.phone || '').toLowerCase().includes(q);
        const nameMatch = (o.profiles?.name || '').toLowerCase().includes(q);
        if (!codeMatch && !phoneMatch && !nameMatch) return false;
      }
      return true;
    });
  }, [orders, statusFilter, paymentFilter, dateFilter, searchTerm]);

  // Mutations
  const handleUpdateOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    if (!supabase) return;
    const { error } = await supabase.from('orders').update({ status: nextStatus }).eq('id', orderId);
    if (error) {
      showNotice('err', error.message);
    } else {
      showNotice('ok', `Order updated to ${nextStatus}`);
      fetchOrders();
      fetchCustomers();
    }
  };

  const handleUpdatePaymentStatus = async (orderId: string, nextPayment: PaymentStatus) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('orders')
      .update({ payment_status: nextPayment })
      .eq('id', orderId);
    if (error) {
      showNotice('err', error.message);
    } else {
      fetchOrders();
    }
  };

  const handleToggleShopOpen = async () => {
    if (!supabase) return;
    const nextOpen = !settings.shop_is_open;
    const { error } = await supabase
      .from('settings')
      .update({ shop_is_open: nextOpen, updated_at: new Date().toISOString() })
      .eq('id', 1);
    if (error) {
      showNotice('err', error.message);
    } else {
      await refreshStore();
      showNotice('ok', nextOpen ? 'Shop is now OPEN for orders.' : 'Shop is now CLOSED.');
    }
  };

  const handleToggleItemAvailability = async (item: MenuItem) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('menu_items')
      .update({ is_available: !item.is_available })
      .eq('id', item.id);
    if (error) {
      showNotice('err', error.message);
    } else {
      await refreshStore();
      showNotice(
        'ok',
        `${item.name} marked ${!item.is_available ? 'Available' : 'Not Available'}.`
      );
    }
  };

  const openMenuForm = (item?: MenuItem) => {
    if (item) {
      setEditingItem(item);
      setItemName(item.name);
      setItemCategory(item.category);
      setItemDesc(item.description);
      setItemPrice(String(item.price));
      setItemVeg(item.is_veg);
      setItemImageUrl(item.image_url);
      setItemAvailable(item.is_available);
    } else {
      setEditingItem(null);
      setItemName('');
      setItemCategory('Wings');
      setItemDesc('');
      setItemPrice('210');
      setItemVeg(false);
      setItemImageUrl('');
      setItemAvailable(true);
    }
    setMenuFormOpen(true);
  };

  const handleSaveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSavingMenu(true);
    const payload = {
      name: itemName.trim(),
      category: itemCategory,
      description: itemDesc.trim(),
      price: Math.max(0, Number(itemPrice) || 0),
      is_veg: itemVeg,
      image_url: itemImageUrl.trim(),
      is_available: itemAvailable,
    };

    try {
      if (editingItem) {
        const { error } = await supabase
          .from('menu_items')
          .update(payload)
          .eq('id', editingItem.id);
        if (error) throw error;
        showNotice('ok', `Updated ${payload.name}`);
      } else {
        const { error } = await supabase.from('menu_items').insert(payload);
        if (error) throw error;
        showNotice('ok', `Added ${payload.name} to menu`);
      }
      setMenuFormOpen(false);
      await refreshStore();
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Failed to save menu item.');
    } finally {
      setSavingMenu(false);
    }
  };

  const handleDeleteMenuItem = async (item: MenuItem) => {
    if (!supabase) return;
    const { error } = await supabase.from('menu_items').delete().eq('id', item.id);
    if (error) {
      showNotice('err', error.message);
    } else {
      await refreshStore();
      showNotice('ok', `Deleted ${item.name}`);
    }
  };

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSavingOffer(true);
    try {
      const { error } = await supabase.from('festival_offers').insert({
        title: offerTitle.trim(),
        subtitle: offerSubtitle.trim(),
        badge_label: offerBadge.trim() || 'Festival Special',
        promo_code: offerCode.trim().toUpperCase(),
        discount_percent: Math.min(100, Math.max(0, Number(offerDiscount) || 0)),
        is_active: true,
      });
      if (error) throw error;
      setOfferTitle('');
      setOfferSubtitle('');
      setOfferCode('');
      await refreshStore();
      showNotice('ok', 'Festival offer published!');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Failed to create offer.');
    } finally {
      setSavingOffer(false);
    }
  };

  const handleToggleOffer = async (offer: FestivalOffer) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('festival_offers')
      .update({ is_active: !offer.is_active })
      .eq('id', offer.id);
    if (error) showNotice('err', error.message);
    else await refreshStore();
  };

  const handleDeleteOffer = async (offerId: string) => {
    if (!supabase) return;
    const { error } = await supabase.from('festival_offers').delete().eq('id', offerId);
    if (error) showNotice('err', error.message);
    else await refreshStore();
  };

  const handleRoleChange = async (userId: string, nextRole: UserRole) => {
    if (!supabase || !isOwner) return;
    const { error } = await supabase.from('profiles').update({ role: nextRole }).eq('id', userId);
    if (error) showNotice('err', error.message);
    else {
      showNotice('ok', `Role updated to ${nextRole}`);
      fetchCustomers();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSavingSettings(true);
    try {
      const { error } = await supabase
        .from('settings')
        .update({
          shop_is_open: settingsForm.shop_is_open,
          closed_message: settingsForm.closed_message,
          points_per_rupee_unit: settingsForm.points_per_rupee_unit,
          points_earned_per_unit: settingsForm.points_earned_per_unit,
          redeem_points_per_rupee: settingsForm.redeem_points_per_rupee,
          max_redeem_points_per_order: settingsForm.max_redeem_points_per_order,
          traffic_busy_threshold: settingsForm.traffic_busy_threshold,
          traffic_overload_threshold: settingsForm.traffic_overload_threshold,
          orders_per_min_threshold: settingsForm.orders_per_min_threshold,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1);
      if (error) throw error;
      await refreshStore();
      showNotice('ok', 'Settings saved.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'orders', label: 'Orders', icon: ClipboardList },
    { id: 'menu', label: 'Menu & Stock', icon: UtensilsCrossed },
    { id: 'offers', label: 'Shop & Offers', icon: Sparkles },
    { id: 'customers', label: 'Customers & Team', icon: Users },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-neutral-200 bg-white flex flex-col justify-between">
        <div>
          <div className="h-16 px-5 border-b border-neutral-200 flex items-center justify-between">
            <WingKongLogo compact />
            <span className="text-[11px] font-mono font-semibold uppercase text-orange-600">
              {profile?.role}
            </span>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (tab.id === 'orders') setUnreadOrders(0);
                  }}
                  className={`wk-press flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-neutral-950 text-white'
                      : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </span>
                  {tab.id === 'orders' && unreadOrders > 0 && (
                    <span className="font-mono text-xs font-bold text-orange-400">
                      +{unreadOrders}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-neutral-200 space-y-2">
          <Link
            to="/"
            className="block rounded-lg border border-neutral-200 px-3 py-2 text-center text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            View Customer Site
          </Link>
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 border-b border-neutral-200 bg-white px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="font-display text-base sm:text-lg font-bold text-neutral-950 truncate">
              Kitchen &amp; Store Operations
            </h1>

            {/* Traffic Status Indicator Badge */}
            <div
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1 text-xs font-semibold whitespace-nowrap ${
                trafficState === 'OVERLOAD'
                  ? 'border-red-300 bg-red-50 text-red-800'
                  : trafficState === 'Busy'
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-800'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              <span>{trafficState}</span>
              <span className="font-mono tabular-nums opacity-80">
                ({activeVisitors} live · {ordersPerMin}/min)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleShopOpen}
              className={`wk-press inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                settings.shop_is_open
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-red-300 bg-red-50 text-red-800 hover:bg-red-100'
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              <span>{settings.shop_is_open ? 'Shop Open' : 'Shop Closed'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? 'Mute alert sounds' : 'Unmute alert sounds'}
              className="wk-press inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-neutral-400" />}
            </button>

            {unreadOrders > 0 && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('orders');
                  setUnreadOrders(0);
                }}
                className="wk-press inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Bell className="h-3.5 w-3.5" />
                <span className="font-mono tabular-nums">{unreadOrders} New</span>
              </button>
            )}
          </div>
        </header>

        {/* Overload Red Alert Banner + Live 30m Traffic Chart */}
        {trafficState === 'OVERLOAD' && (
          <div className="border-b border-red-300 bg-red-600 px-4 sm:px-6 py-3 text-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm font-semibold">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <span>
                  TRAFFIC OVERLOAD ALERT: {activeVisitors} active visitors and {ordersPerMin} orders/min detected.
                </span>
              </div>
              <span className="font-mono text-xs text-red-100">
                Consider pausing kitchen intake via Shop Closed toggle if needed.
              </span>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 space-y-6">
          {feedbackBanner && (
            <div
              className={`rounded-xl border px-4 py-3 text-sm font-medium ${
                feedbackBanner.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              {feedbackBanner.text}
            </div>
          )}

          {/* Summary KPI Row + Live 30-Min Traffic Chart */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl border border-neutral-200 bg-white p-5">
                <p className="text-xs font-medium text-neutral-500">Today&apos;s Orders</p>
                <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-neutral-950">
                  {summaryStats.todaysCount}
                </p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white p-5">
                <p className="text-xs font-medium text-neutral-500">Today&apos;s Revenue</p>
                <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-neutral-950">
                  ₹{summaryStats.todaysRevenue}
                </p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white p-5">
                <p className="text-xs font-medium text-neutral-500">Pending Orders</p>
                <p className="mt-2 font-mono text-3xl font-extrabold tabular-nums text-orange-600">
                  {summaryStats.pendingCount}
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-xl border border-neutral-200 bg-white p-4">
              <TrafficChart
                points={chartPoints}
                overloadThreshold={settings.traffic_overload_threshold}
              />
            </div>
          </div>

          {/* TAB 1: ORDERS */}
          {activeTab === 'orders' && (
            <section className="rounded-xl border border-neutral-200 bg-white">
              <div className="border-b border-neutral-200 p-4 sm:p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  {['All', ...ORDER_STATUSES].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`wk-press rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        statusFilter === st
                          ? 'bg-neutral-950 text-white'
                          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value as 'today' | 'week' | 'all')}
                    className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800"
                  >
                    <option value="today">Today</option>
                    <option value="week">Last 7 Days</option>
                    <option value="all">All Time</option>
                  </select>

                  <select
                    value={paymentFilter}
                    onChange={(e) => setPaymentFilter(e.target.value)}
                    className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800"
                  >
                    <option value="All">All Payments</option>
                    {PAYMENT_STATUSES.map((ps) => (
                      <option key={ps} value={ps}>
                        {ps}
                      </option>
                    ))}
                  </select>

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Order ID or phone..."
                      className="rounded-lg border border-neutral-300 bg-white pl-8 pr-3 py-1.5 text-xs text-neutral-950 focus:border-orange-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {loadingOrders ? (
                <div className="p-8 text-center text-sm text-neutral-500">Loading live orders...</div>
              ) : filteredOrders.length === 0 ? (
                <div className="p-12 text-center text-sm text-neutral-500">
                  No orders match the current filters.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600">
                      <tr>
                        <th className="px-4 py-3">Order ID</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Items</th>
                        <th className="px-4 py-3 text-right">Total</th>
                        <th className="px-4 py-3">Payment</th>
                        <th className="px-4 py-3">Txn ID</th>
                        <th className="px-4 py-3">Order Status</th>
                        <th className="px-4 py-3">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {filteredOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-neutral-50/70 align-top">
                          <td className="px-4 py-3 font-mono font-bold text-neutral-950 whitespace-nowrap">
                            {order.order_code}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-neutral-900">
                              {order.profiles?.name || 'Guest'}
                            </p>
                            <p className="font-mono text-xs text-neutral-500">
                              {order.profiles?.phone || order.profiles?.email || '—'}
                            </p>
                          </td>
                          <td className="px-4 py-3 max-w-xs">
                            <ul className="space-y-0.5 text-xs text-neutral-700">
                              {order.order_items?.map((li) => (
                                <li key={li.id}>
                                  <span className="font-mono font-semibold">{li.qty}x</span> {li.name}
                                </li>
                              ))}
                            </ul>
                            {order.notes && (
                              <p className="mt-1 text-[11px] italic text-orange-700">Note: {order.notes}</p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-neutral-950 whitespace-nowrap">
                            ₹{order.total}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex flex-col gap-1">
                              <span className="text-xs font-medium text-neutral-700">
                                {order.payment_method}
                              </span>
                              <select
                                value={order.payment_status}
                                onChange={(e) =>
                                  handleUpdatePaymentStatus(order.id, e.target.value as PaymentStatus)
                                }
                                className="rounded border border-neutral-300 bg-white px-2 py-1 text-xs font-medium text-neutral-800"
                              >
                                {PAYMENT_STATUSES.map((ps) => (
                                  <option key={ps} value={ps}>
                                    {ps}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-neutral-600 whitespace-nowrap">
                            {order.transaction_id || '—'}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <select
                              value={order.status}
                              onChange={(e) =>
                                handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                              }
                              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                                order.status === 'Completed'
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                  : order.status === 'Cancelled'
                                  ? 'border-red-300 bg-red-50 text-red-800'
                                  : 'border-orange-300 bg-orange-50 text-orange-900'
                              }`}
                            >
                              {ORDER_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                            {new Date(order.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* TAB 2: MENU & STOCK AVAILABILITY */}
          {activeTab === 'menu' && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-neutral-950">
                    Menu &amp; Stock Control
                  </h2>
                  <p className="text-xs text-neutral-600">
                    Push any sold-out dish to Not Available instantly, or add and edit items.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openMenuForm()}
                  className="wk-press inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Menu Item</span>
                </button>
              </div>

              {menuFormOpen && (
                <form
                  onSubmit={handleSaveMenuItem}
                  className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4"
                >
                  <h3 className="font-display text-base font-bold text-neutral-950">
                    {editingItem ? `Edit ${editingItem.name}` : 'New Menu Item'}
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">Name</label>
                      <input
                        type="text"
                        required
                        value={itemName}
                        onChange={(e) => setItemName(e.target.value)}
                        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">Category</label>
                      <select
                        value={itemCategory}
                        onChange={(e) => setItemCategory(e.target.value)}
                        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white"
                      >
                        {MENU_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">Price (₹)</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={itemPrice}
                        onChange={(e) => setItemPrice(e.target.value)}
                        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">Description</label>
                      <input
                        type="text"
                        value={itemDesc}
                        onChange={(e) => setItemDesc(e.target.value)}
                        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Image URL (Optional)
                      </label>
                      <input
                        type="url"
                        value={itemImageUrl}
                        onChange={(e) => setItemImageUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-6 text-sm">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={itemVeg}
                        onChange={(e) => setItemVeg(e.target.checked)}
                        className="accent-emerald-600"
                      />
                      <span>Vegetarian</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={itemAvailable}
                        onChange={(e) => setItemAvailable(e.target.checked)}
                        className="accent-orange-600"
                      />
                      <span>Available for Order</span>
                    </label>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="submit"
                      disabled={savingMenu}
                      className="wk-press rounded-lg bg-neutral-950 px-4 py-2 text-xs font-semibold text-white"
                    >
                      {savingMenu ? 'Saving...' : 'Save Item'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMenuFormOpen(false)}
                      className="rounded-lg border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-700"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600">
                    <tr>
                      <th className="px-4 py-3">Item</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3 text-right">Price</th>
                      <th className="px-4 py-3">Availability</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {menuItems.map((item) => (
                      <tr key={item.id} className="hover:bg-neutral-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <VegMark isVeg={item.is_veg} />
                            <span className="font-semibold text-neutral-950">{item.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-neutral-600">{item.category}</td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                          ₹{item.price}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleToggleItemAvailability(item)}
                            className={`wk-press rounded-lg border px-3 py-1 text-xs font-semibold ${
                              item.is_available
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                : 'border-red-300 bg-red-50 text-red-800 hover:bg-red-100'
                            }`}
                          >
                            {item.is_available ? 'Available (Push to Hide)' : 'Not Available (Restore)'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openMenuForm(item)}
                            className="text-xs font-semibold text-neutral-700 hover:text-orange-600"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMenuItem(item)}
                            aria-label={`Delete ${item.name}`}
                            className="inline-flex items-center text-neutral-400 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* TAB 3: SHOP OPEN/CLOSED & FESTIVAL OFFERS */}
          {activeTab === 'offers' && (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5 space-y-6">
                {/* Shop Open/Closed Card */}
                <div className="rounded-xl border border-neutral-200 bg-white p-6">
                  <h2 className="font-display text-lg font-bold text-neutral-950">
                    Shop Open / Closed Control
                  </h2>
                  <p className="mt-1 text-xs text-neutral-600">
                    Immediately open or close online ordering across the entire site.
                  </p>
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                    <div>
                      <p className="text-sm font-bold text-neutral-950">
                        {settings.shop_is_open ? 'Kitchen is OPEN' : 'Kitchen is CLOSED'}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {settings.shop_is_open ? 'Accepting live orders' : 'Checkout paused for customers'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleShopOpen}
                      className={`wk-press rounded-lg px-4 py-2 text-xs font-semibold text-white ${
                        settings.shop_is_open ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                    >
                      {settings.shop_is_open ? 'Close Shop' : 'Open Shop'}
                    </button>
                  </div>
                </div>

                {/* Create Festival Offer */}
                <form
                  onSubmit={handleCreateOffer}
                  className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4"
                >
                  <h2 className="font-display text-lg font-bold text-neutral-950">
                    Introduce Festival Offer
                  </h2>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">Offer Title</label>
                    <input
                      type="text"
                      required
                      value={offerTitle}
                      onChange={(e) => setOfferTitle(e.target.value)}
                      placeholder="Sankranti Wings Feast — 15% Off"
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">Subtitle</label>
                    <input
                      type="text"
                      value={offerSubtitle}
                      onChange={(e) => setOfferSubtitle(e.target.value)}
                      placeholder="Valid on all wings, sandos, and WK Creations"
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">Occasion</label>
                      <input
                        type="text"
                        value={offerBadge}
                        onChange={(e) => setOfferBadge(e.target.value)}
                        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">Promo Code</label>
                      <input
                        type="text"
                        value={offerCode}
                        onChange={(e) => setOfferCode(e.target.value.toUpperCase())}
                        placeholder="FEST15"
                        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">Discount %</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={offerDiscount}
                        onChange={(e) => setOfferDiscount(e.target.value)}
                        className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs font-mono"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={savingOffer}
                    className="wk-press w-full rounded-lg bg-orange-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-orange-700"
                  >
                    {savingOffer ? 'Publishing...' : 'Publish Offer'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 rounded-xl border border-neutral-200 bg-white p-6">
                <h2 className="font-display text-lg font-bold text-neutral-950">Festival Offers List</h2>
                {allOffers.length === 0 ? (
                  <p className="mt-6 text-sm text-neutral-500">
                    No festival offers created yet. Use the form on the left to launch one.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-neutral-100">
                    {allOffers.map((offer) => (
                      <li key={offer.id} className="py-4 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-xs font-semibold text-orange-600">{offer.badge_label}</p>
                          <p className="font-display text-base font-bold text-neutral-950">{offer.title}</p>
                          <p className="text-xs text-neutral-600">{offer.subtitle}</p>
                          {offer.promo_code && (
                            <p className="mt-1 font-mono text-xs text-neutral-700">
                              Code: <span className="font-bold">{offer.promo_code}</span> ({offer.discount_percent}% off)
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleOffer(offer)}
                            className={`wk-press rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                              offer.is_active
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                : 'border-neutral-300 bg-neutral-100 text-neutral-600'
                            }`}
                          >
                            {offer.is_active ? 'Active' : 'Paused'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteOffer(offer.id)}
                            aria-label="Delete offer"
                            className="p-1.5 text-neutral-400 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}

          {/* TAB 4: CUSTOMERS & TEAM */}
          {activeTab === 'customers' && (
            <section className="rounded-xl border border-neutral-200 bg-white">
              <div className="border-b border-neutral-200 p-5 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-neutral-950">
                    Customers &amp; Staff Accounts
                  </h2>
                  <p className="text-xs text-neutral-600">
                    {isOwner
                      ? 'Owner can promote trusted team members to Staff role so they can manage live orders & stock.'
                      : 'View customer loyalty balances.'}
                  </p>
                </div>
                <span className="font-mono text-xs text-neutral-500">{customers.length} users</span>
              </div>

              {loadingCustomers ? (
                <div className="p-8 text-center text-sm text-neutral-500">Loading profiles...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600">
                      <tr>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3">Phone</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3 text-right">Loyalty Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {customers.map((c) => (
                        <tr key={c.id} className="hover:bg-neutral-50/70">
                          <td className="px-4 py-3 font-semibold text-neutral-950">{c.name || '—'}</td>
                          <td className="px-4 py-3 font-mono text-xs text-neutral-700">{c.phone || '—'}</td>
                          <td className="px-4 py-3 text-xs text-neutral-600">{c.email}</td>
                          <td className="px-4 py-3">
                            {isOwner ? (
                              <select
                                value={c.role}
                                onChange={(e) => handleRoleChange(c.id, e.target.value as UserRole)}
                                className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-semibold capitalize"
                              >
                                <option value="customer">Customer</option>
                                <option value="staff">Staff</option>
                                <option value="admin">Owner (Admin)</option>
                              </select>
                            ) : (
                              <span className="text-xs font-medium capitalize text-neutral-700">{c.role}</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-orange-600">
                            {c.points_balance}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* TAB 5: SETTINGS */}
          {activeTab === 'settings' && (
            <section className="max-w-3xl rounded-xl border border-neutral-200 bg-white p-6">
              <div className="flex items-center gap-2 border-b border-neutral-200 pb-4">
                <Sliders className="h-5 w-5 text-orange-600" />
                <div>
                  <h2 className="font-display text-lg font-bold text-neutral-950">
                    Loyalty Rules &amp; Traffic Thresholds
                  </h2>
                  <p className="text-xs text-neutral-600">
                    {isOwner
                      ? 'Configure earn/redeem rates and traffic overload alerts.'
                      : 'Only the Owner (admin) can modify global rules.'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveSettings} className="mt-5 space-y-6">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Closed Shop Message
                  </label>
                  <input
                    type="text"
                    value={settingsForm.closed_message}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, closed_message: e.target.value }))
                    }
                    className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Rupees per Earn Unit (₹)
                    </label>
                    <input
                      type="number"
                      min={1}
                      disabled={!isOwner}
                      value={settingsForm.points_per_rupee_unit}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({
                          ...prev,
                          points_per_rupee_unit: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono disabled:bg-neutral-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Points Earned per Unit
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={!isOwner}
                      value={settingsForm.points_earned_per_unit}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({
                          ...prev,
                          points_earned_per_unit: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono disabled:bg-neutral-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Points Needed for ₹1 Off
                    </label>
                    <input
                      type="number"
                      min={1}
                      disabled={!isOwner}
                      value={settingsForm.redeem_points_per_rupee}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({
                          ...prev,
                          redeem_points_per_rupee: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono disabled:bg-neutral-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Max Redeem Points per Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={!isOwner}
                      value={settingsForm.max_redeem_points_per_order}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({
                          ...prev,
                          max_redeem_points_per_order: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono disabled:bg-neutral-50"
                    />
                  </div>
                </div>

                <div className="border-t border-neutral-200 pt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Busy Active Users
                    </label>
                    <input
                      type="number"
                      min={1}
                      disabled={!isOwner}
                      value={settingsForm.traffic_busy_threshold}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({
                          ...prev,
                          traffic_busy_threshold: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono disabled:bg-neutral-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Overload Active Users
                    </label>
                    <input
                      type="number"
                      min={1}
                      disabled={!isOwner}
                      value={settingsForm.traffic_overload_threshold}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({
                          ...prev,
                          traffic_overload_threshold: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono disabled:bg-neutral-50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Overload Orders / Min
                    </label>
                    <input
                      type="number"
                      min={1}
                      disabled={!isOwner}
                      value={settingsForm.orders_per_min_threshold}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({
                          ...prev,
                          orders_per_min_threshold: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono disabled:bg-neutral-50"
                    />
                  </div>
                </div>

                {isOwner && (
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="wk-press rounded-xl bg-neutral-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-60"
                  >
                    {savingSettings ? 'Saving...' : 'Save Settings'}
                  </button>
                )}
              </form>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
