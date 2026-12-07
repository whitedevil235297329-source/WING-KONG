export type UserRole = 'customer' | 'staff' | 'admin';

export type OrderStatus = 'Placed' | 'Preparing' | 'Ready' | 'Completed' | 'Cancelled';
export type PaymentMethod = 'UPI' | 'Card' | 'Counter';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export interface Profile {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: UserRole;
  points_balance: number;
  created_at: string;
}

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  is_veg: boolean;
  image_url: string;
  is_available: boolean;
  sort_order: number;
  created_at?: string;
}

export interface FestivalOffer {
  id: string;
  title: string;
  subtitle: string;
  badge_label: string;
  promo_code: string;
  discount_percent: number;
  is_active: boolean;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  item_id: string | null;
  name: string;
  qty: number;
  price: number;
}

export interface Order {
  id: string;
  order_code: string;
  user_id: string;
  subtotal: number;
  discount: number;
  points_redeemed: number;
  promo_code: string;
  total: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  transaction_id: string;
  status: OrderStatus;
  notes: string;
  points_credited: boolean;
  created_at: string;
  profiles?: Pick<Profile, 'name' | 'phone' | 'email'> | null;
  order_items?: OrderItem[];
}

export interface LoyaltyTransaction {
  id: string;
  user_id: string;
  order_id: string | null;
  points: number;
  type: 'earned' | 'redeemed' | 'refunded' | 'adjusted';
  note: string;
  created_at: string;
}

export interface CafeSettings {
  id: number;
  shop_is_open: boolean;
  closed_message: string;
  points_per_rupee_unit: number;
  points_earned_per_unit: number;
  redeem_points_per_rupee: number;
  max_redeem_points_per_order: number;
  traffic_busy_threshold: number;
  traffic_overload_threshold: number;
  orders_per_min_threshold: number;
  updated_at?: string;
}

export interface SiteActivity {
  id: string;
  active_sessions: number;
  orders_per_min: number;
  event_type: string;
  created_at: string;
}

export interface CartItem {
  item: MenuItem;
  qty: number;
}
