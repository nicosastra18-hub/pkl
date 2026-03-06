// Types for Warung Milet

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  image: string;
  category: string;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Order {
  id: string;
  customerName: string;
  items: CartItem[];
  totalAmount: number;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  createdAt: string;
  notes?: string;
}

export interface HomeContent {
  title: string;
  subtitle: string;
  description: string;
  heroImage: string;
  aboutTitle: string;
  aboutDescription: string;
  aboutImage: string;
  contactWhatsApp: string;
  contactAddress: string;
}

export interface AdminState {
  isLoggedIn: boolean;
  loginKey: string;
}
