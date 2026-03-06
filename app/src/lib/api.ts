// API Helper functions

const API_URL = 'http://localhost/backend/api';

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: any;
  token?: string | null;
  params?: Record<string, string>;
}

export async function apiCall(endpoint: string, options: ApiOptions = {}) {
  const { method = 'GET', body, token, params } = options;
  
  let url = `${API_URL}/${endpoint}`;
  
  // Add query params
  if (params) {
    const searchParams = new URLSearchParams(params);
    url += `?${searchParams.toString()}`;
  }
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const config: RequestInit = {
    method,
    headers
  };
  
  if (body && method !== 'GET') {
    config.body = JSON.stringify(body);
  }
  
  try {
    const response = await fetch(url, config);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('API Error:', error);
    return {
      status: 'error',
      message: 'Terjadi kesalahan koneksi'
    };
  }
}

// Auth API
export const authApi = {
  register: (data: { username: string; email: string; password: string; full_name: string; phone?: string; address?: string }) =>
    apiCall('auth.php?action=register', { method: 'POST', body: data }),
  
  login: (data: { username: string; password: string }) =>
    apiCall('auth.php?action=login', { method: 'POST', body: data }),
  
  adminLogin: (data: { username: string; admin_key: string }) =>
    apiCall('auth.php?action=admin-login', { method: 'POST', body: data }),
  
  logout: (token: string) =>
    apiCall('auth.php?action=logout', { method: 'POST', token }),
  
  getProfile: (token: string) =>
    apiCall('auth.php?action=profile', { token }),
  
  getUsers: (token: string) =>
    apiCall('auth.php?action=users', { token }),
  
  updateProfile: (token: string, data: any) =>
    apiCall('auth.php?action=update-profile', { method: 'PUT', body: data, token }),
  
  updateUserStatus: (token: string, data: { user_id: number; is_active: number }) =>
    apiCall('auth.php?action=update-status', { method: 'PUT', body: data, token }),
  
  deleteUser: (token: string, userId: number) =>
    apiCall('auth.php?action=delete-user', { method: 'DELETE', token, params: { user_id: userId.toString() } }),
  
  checkUsername: (username: string) =>
    apiCall('auth.php?action=check-username', { method: 'POST', body: { username } }),
  
  checkEmail: (email: string) =>
    apiCall('auth.php?action=check-email', { method: 'POST', body: { email } })
};

// Products API
export const productsApi = {
  getList: (params?: { category?: string; page?: string; limit?: string }) =>
    apiCall('products.php?action=list', { params }),
  
  getDetail: (id: number) =>
    apiCall('products.php?action=detail', { params: { id: id.toString() } }),
  
  getFeatured: () =>
    apiCall('products.php?action=featured'),
  
  getCategories: () =>
    apiCall('products.php?action=categories'),
  
  search: (q: string, params?: { page?: string; limit?: string }) =>
    apiCall('products.php?action=search', { params: { q, ...params } }),
  
  create: (token: string, data: any) =>
    apiCall('products.php?action=create', { method: 'POST', body: data, token }),
  
  update: (token: string, data: any) =>
    apiCall('products.php?action=update', { method: 'PUT', body: data, token }),
  
  delete: (token: string, id: number) =>
    apiCall('products.php?action=delete', { method: 'DELETE', token, params: { id: id.toString() } }),
  
  deletePermanent: (token: string, id: number) =>
    apiCall('products.php?action=delete-permanent', { method: 'DELETE', token, params: { id: id.toString() } }),
  
  createCategory: (token: string, data: any) =>
    apiCall('products.php?action=category', { method: 'POST', body: data, token }),
  
  updateCategory: (token: string, data: any) =>
    apiCall('products.php?action=category', { method: 'PUT', body: data, token }),
  
  deleteCategory: (token: string, id: number) =>
    apiCall('products.php?action=category', { method: 'DELETE', token, params: { id: id.toString() } })
};

// Topup API
export const topupApi = {
  createRequest: (token: string, data: { amount: number; payment_method?: string }) =>
    apiCall('topup.php?action=request', { method: 'POST', body: data, token }),
  
  uploadProof: (token: string, data: { topup_id: number; proof_image: string }) =>
    apiCall('topup.php?action=upload-proof', { method: 'POST', body: data, token }),
  
  getUserTopups: (token: string, params?: { page?: string; limit?: string }) =>
    apiCall('topup.php?action=user', { token, params }),
  
  getPending: (token: string, params?: { page?: string; limit?: string }) =>
    apiCall('topup.php?action=pending', { token, params }),
  
  getAll: (token: string, params?: { status?: string; page?: string; limit?: string }) =>
    apiCall('topup.php?action=list', { token, params }),
  
  getDetail: (token: string, id: number) =>
    apiCall('topup.php?action=detail', { token, params: { id: id.toString() } }),
  
  approve: (token: string, data: { topup_id: number; admin_note?: string }) =>
    apiCall('topup.php?action=approve', { method: 'PUT', body: data, token }),
  
  reject: (token: string, data: { topup_id: number; admin_note?: string }) =>
    apiCall('topup.php?action=reject', { method: 'PUT', body: data, token })
};

// Transactions API
export const transactionsApi = {
  create: (token: string, data: { items: { product_id: number; quantity: number }[]; shipping_address?: string; shipping_cost?: number; notes?: string }) =>
    apiCall('transactions.php?action=create', { method: 'POST', body: data, token }),
  
  getUserTransactions: (token: string, params?: { page?: string; limit?: string }) =>
    apiCall('transactions.php?action=list', { token, params }),
  
  getDetail: (token: string, id: number) =>
    apiCall('transactions.php?action=detail', { token, params: { id: id.toString() } }),
  
  getAll: (token: string, params?: { status?: string; page?: string; limit?: string }) =>
    apiCall('transactions.php?action=all', { token, params }),
  
  updateStatus: (token: string, data: { transaction_id: number; status: string }) =>
    apiCall('transactions.php?action=update-status', { method: 'PUT', body: data, token }),
  
  addTracking: (token: string, data: { transaction_id: number; tracking_number: string }) =>
    apiCall('transactions.php?action=add-tracking', { method: 'PUT', body: data, token })
};

// Chat API
export const chatApi = {
  getRooms: (token: string) =>
    apiCall('chat.php?action=rooms', { token }),
  
  getMessages: (token: string, roomId: number, params?: { page?: string; limit?: string }) =>
    apiCall('chat.php?action=messages', { token, params: { room_id: roomId.toString(), ...params } }),
  
  sendMessage: (token: string, data: { room_id: number; message: string }) =>
    apiCall('chat.php?action=send', { method: 'POST', body: data, token }),
  
  createRoom: (token: string, data: { user_id: number }) =>
    apiCall('chat.php?action=create-room', { method: 'POST', body: data, token }),
  
  markAsRead: (token: string, data: { room_id: number }) =>
    apiCall('chat.php?action=read', { method: 'POST', body: data, token }),
  
  getUnreadCount: (token: string) =>
    apiCall('chat.php?action=unread', { token }),
  
  getChatableUsers: (token: string) =>
    apiCall('chat.php?action=users', { token })
};

// Custom Orders API
export const customOrdersApi = {
  create: (token: string, data: { project_type: string; description: string; budget?: number; deadline?: string }) =>
    apiCall('custom_orders.php?action=create', { method: 'POST', body: data, token }),
  
  getUserOrders: (token: string, params?: { page?: string; limit?: string }) =>
    apiCall('custom_orders.php?action=list', { token, params }),
  
  getDetail: (token: string, id: number) =>
    apiCall('custom_orders.php?action=detail', { token, params: { id: id.toString() } }),
  
  getAll: (token: string, params?: { status?: string; page?: string; limit?: string }) =>
    apiCall('custom_orders.php?action=all', { token, params }),
  
  update: (token: string, data: any) =>
    apiCall('custom_orders.php?action=update', { method: 'PUT', body: data, token }),
  
  respond: (token: string, data: { order_id: number; status?: string; admin_response?: string; estimated_price?: number }) =>
    apiCall('custom_orders.php?action=respond', { method: 'PUT', body: data, token })
};

// Admin API
export const adminApi = {
  getDashboard: (token: string) =>
    apiCall('admin.php?action=dashboard', { token }),
  
  getIncome: (token: string, params?: { period?: string; start_date?: string; end_date?: string }) =>
    apiCall('admin.php?action=income', { token, params }),
  
  getLogs: (token: string, params?: { page?: string; limit?: string }) =>
    apiCall('admin.php?action=logs', { token, params }),
  
  getStats: (token: string, params?: { type?: string }) =>
    apiCall('admin.php?action=stats', { token, params }),
  
  getOnlineUsers: (token: string) =>
    apiCall('admin.php?action=online-users', { token })
};

// Format currency
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(amount);
}

// Format date
export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}
