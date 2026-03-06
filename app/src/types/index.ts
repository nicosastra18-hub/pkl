// Types for Toko Online Application

export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  phone?: string;
  address?: string;
  role: 'pembeli' | 'admin';
  saldo: number;
  profile_image?: string;
  is_online: boolean;
  last_active?: string;
  is_active: boolean;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  description?: string;
  image?: string;
  is_active: boolean;
  created_at: string;
}

export interface Product {
  id: number;
  category_id?: number;
  name: string;
  description?: string;
  price: number;
  stock: number;
  image?: string;
  images?: string[];
  is_active: boolean;
  is_featured: boolean;
  category_name?: string;
  created_at: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Transaction {
  id: number;
  user_id: number;
  total_amount: number;
  status: 'pending' | 'paid' | 'processing' | 'shipped' | 'completed' | 'cancelled';
  payment_method?: string;
  shipping_address?: string;
  shipping_cost: number;
  tracking_number?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  item_count?: number;
  username?: string;
  full_name?: string;
}

export interface TransactionItem {
  id: number;
  transaction_id: number;
  product_id: number;
  quantity: number;
  price: number;
  subtotal: number;
  product_name?: string;
  product_image?: string;
}

export interface TopupRequest {
  id: number;
  user_id: number;
  amount: number;
  payment_method: 'qris' | 'transfer' | 'cash';
  proof_image?: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_note?: string;
  processed_by?: number;
  processed_at?: string;
  created_at: string;
  username?: string;
  full_name?: string;
  email?: string;
  processed_by_username?: string;
}

export interface CustomOrder {
  id: number;
  user_id: number;
  project_type: string;
  description: string;
  budget?: number;
  deadline?: string;
  status: 'pending' | 'discussing' | 'approved' | 'in_progress' | 'completed' | 'cancelled';
  admin_response?: string;
  estimated_price?: number;
  created_at: string;
  updated_at: string;
  username?: string;
  full_name?: string;
  email?: string;
}

export interface ChatRoom {
  id: number;
  user1_id: number;
  user2_id: number;
  created_at: string;
  other_user_id: number;
  other_username: string;
  other_full_name: string;
  other_is_online: boolean;
  other_profile_image?: string;
  unread_count: number;
  last_message?: string;
  last_message_time?: string;
}

export interface ChatMessage {
  id: number;
  room_id: number;
  sender_id: number;
  message: string;
  is_read: boolean;
  created_at: string;
  username?: string;
  full_name?: string;
  profile_image?: string;
}

export interface IncomeRecord {
  id: number;
  transaction_id?: number;
  topup_id?: number;
  custom_order_id?: number;
  type: 'product_sale' | 'topup' | 'custom_order';
  amount: number;
  description?: string;
  created_at: string;
}

export interface DashboardData {
  total_users: number;
  online_users: number;
  total_products: number;
  total_transactions: number;
  total_income: number;
  pending_topups: number;
  pending_custom_orders: number;
  recent_transactions: Transaction[];
  recent_topups: TopupRequest[];
  recent_users: User[];
}

export interface ApiResponse<T> {
  status: 'success' | 'error';
  message: string;
  data?: T;
}
