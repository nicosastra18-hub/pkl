import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { 
  LayoutDashboard, Users, Package, ShoppingCart, Wallet, 
  Briefcase, LogOut, DollarSign, Trash2, Plus, Edit, Send,
  UserCheck, Clock, CheckCircle, XCircle, MessageCircle, Eye
} from 'lucide-react';
import { adminApi, topupApi, transactionsApi, customOrdersApi, authApi, productsApi, chatApi, formatRupiah, formatDate } from '@/lib/api';
import type { DashboardData, TopupRequest, Transaction, CustomOrder, User, Product, ChatRoom, ChatMessage } from '@/types';

export default function Admin() {
  const { isAuthenticated, isAdmin, logout } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Data states
  const [users, setUsers] = useState<User[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [topups, setTopups] = useState<TopupRequest[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [orders, setOrders] = useState<CustomOrder[]>([]);
  
  // Chat states
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Dialog states
  const [deleteUserId, setDeleteUserId] = useState<number | null>(null);
  const [deleteProductId, setDeleteProductId] = useState<number | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<CustomOrder | null>(null);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [orderResponse, setOrderResponse] = useState('');
  const [estimatedPrice, setEstimatedPrice] = useState('');
  
  // Product form states
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    category_id: '',
    image: '',
    is_featured: false
  });

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      fetchDashboard();
      fetchUsers();
      fetchProducts();
      fetchTopups();
      fetchTransactions();
      fetchOrders();
      fetchChatRooms();
      
      // Auto refresh
      const interval = setInterval(() => {
        fetchDashboard();
        fetchChatRooms();
      }, 10000);
      
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, isAdmin]);

  useEffect(() => {
    if (selectedRoom) {
      fetchMessages(selectedRoom.id);
      const interval = setInterval(() => fetchMessages(selectedRoom.id), 5000);
      return () => clearInterval(interval);
    }
  }, [selectedRoom]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchDashboard = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const response = await adminApi.getDashboard(token);
      if (response.status === 'success') {
        setDashboard(response.data);
      }
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    }
  };

  const fetchUsers = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const response = await authApi.getUsers(token);
      if (response.status === 'success') {
        setUsers(response.data || []);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await productsApi.getList({ limit: '100' });
      if (response.status === 'success') {
        setProducts(response.data?.products || []);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchTopups = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const response = await topupApi.getAll(token);
      if (response.status === 'success') {
        setTopups(response.data?.topups || []);
      }
    } catch (error) {
      console.error('Error fetching topups:', error);
    }
  };

  const fetchTransactions = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const response = await transactionsApi.getAll(token);
      if (response.status === 'success') {
        setTransactions(response.data?.transactions || []);
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
    }
  };

  const fetchOrders = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const response = await customOrdersApi.getAll(token);
      if (response.status === 'success') {
        setOrders(response.data?.orders || []);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    }
  };

  const fetchChatRooms = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const response = await chatApi.getRooms(token);
      if (response.status === 'success') {
        setChatRooms(response.data || []);
      }
    } catch (error) {
      console.error('Error fetching chat rooms:', error);
    }
  };

  const fetchMessages = async (roomId: number) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const response = await chatApi.getMessages(token, roomId);
      if (response.status === 'success') {
        setMessages(response.data?.messages || []);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDeleteUser = async () => {
    if (!deleteUserId) return;
    const token = localStorage.getItem('token');
    if (!token) return;
    
    try {
      const response = await authApi.deleteUser(token, deleteUserId);
      if (response.status === 'success') {
        alert('User berhasil dihapus!');
        fetchUsers();
        fetchDashboard();
      } else {
        alert(response.message || 'Gagal menghapus user');
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      alert('Terjadi kesalahan saat menghapus user');
    }
    setDeleteUserId(null);
  };

  const handleDeleteProduct = async () => {
    if (!deleteProductId) return;
    const token = localStorage.getItem('token');
    if (!token) return;
    
    try {
      const response = await productsApi.deletePermanent(token, deleteProductId);
      if (response.status === 'success') {
        alert('Produk berhasil dihapus permanen!');
        fetchProducts();
        fetchDashboard();
      } else {
        alert(response.message || 'Gagal menghapus produk');
      }
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Terjadi kesalahan saat menghapus produk');
    }
    setDeleteProductId(null);
  };

  const handleApproveTopup = async (topupId: number) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const response = await topupApi.approve(token, { topup_id: topupId });
      if (response.status === 'success') {
        alert('Topup berhasil disetujui!');
        fetchTopups();
        fetchDashboard();
      }
    } catch (error) {
      console.error('Error approving topup:', error);
    }
  };

  const handleRejectTopup = async (topupId: number) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const response = await topupApi.reject(token, { topup_id: topupId });
      if (response.status === 'success') {
        alert('Topup berhasil ditolak!');
        fetchTopups();
        fetchDashboard();
      }
    } catch (error) {
      console.error('Error rejecting topup:', error);
    }
  };

  const handleUpdateTransactionStatus = async (transactionId: number, status: string) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const response = await transactionsApi.updateStatus(token, {
        transaction_id: transactionId,
        status
      });
      if (response.status === 'success') {
        alert('Status transaksi berhasil diupdate!');
        fetchTransactions();
      }
    } catch (error) {
      console.error('Error updating transaction:', error);
    }
  };

  const handleAddTracking = async () => {
    if (!selectedTransaction || !trackingNumber) return;
    const token = localStorage.getItem('token');
    if (!token) return;
    
    try {
      const response = await transactionsApi.addTracking(token, {
        transaction_id: selectedTransaction.id,
        tracking_number: trackingNumber
      });
      if (response.status === 'success') {
        alert('Nomor resi berhasil ditambahkan!');
        setTrackingNumber('');
        setSelectedTransaction(null);
        fetchTransactions();
      }
    } catch (error) {
      console.error('Error adding tracking:', error);
    }
  };

  const handleRespondOrder = async (orderId: number, status: string) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    
    try {
      const response = await customOrdersApi.respond(token, {
        order_id: orderId,
        status,
        admin_response: orderResponse,
        estimated_price: estimatedPrice ? parseFloat(estimatedPrice) : undefined
      });
      if (response.status === 'success') {
        alert('Respon berhasil dikirim!');
        setOrderResponse('');
        setEstimatedPrice('');
        setSelectedOrder(null);
        fetchOrders();
      }
    } catch (error) {
      console.error('Error responding to order:', error);
    }
  };

  const handleSaveProduct = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    
    const data = {
      name: productForm.name,
      description: productForm.description,
      price: parseFloat(productForm.price),
      stock: parseInt(productForm.stock),
      category_id: productForm.category_id ? parseInt(productForm.category_id) : null,
      image: productForm.image,
      is_featured: productForm.is_featured ? 1 : 0
    };
    
    try {
      let response;
      if (editingProduct) {
        response = await productsApi.update(token, { id: editingProduct.id, ...data });
      } else {
        response = await productsApi.create(token, data);
      }
      
      if (response.status === 'success') {
        alert(editingProduct ? 'Produk berhasil diupdate!' : 'Produk berhasil dibuat!');
        setShowProductForm(false);
        setEditingProduct(null);
        setProductForm({
          name: '',
          description: '',
          price: '',
          stock: '',
          category_id: '',
          image: '',
          is_featured: false
        });
        fetchProducts();
        fetchDashboard();
      }
    } catch (error) {
      console.error('Error saving product:', error);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedRoom) return;
    
    const token = localStorage.getItem('token');
    if (!token) return;
    
    try {
      const response = await chatApi.sendMessage(token, {
        room_id: selectedRoom.id,
        message: newMessage
      });
      if (response.status === 'success') {
        setNewMessage('');
        fetchMessages(selectedRoom.id);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const openProductForm = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setProductForm({
        name: product.name,
        description: product.description || '',
        price: product.price.toString(),
        stock: product.stock.toString(),
        category_id: product.category_id?.toString() || '',
        image: product.image || '',
        is_featured: product.is_featured
      });
    } else {
      setEditingProduct(null);
      setProductForm({
        name: '',
        description: '',
        price: '',
        stock: '',
        category_id: '',
        image: '',
        is_featured: false
      });
    }
    setShowProductForm(true);
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      paid: 'bg-blue-100 text-blue-800',
      processing: 'bg-purple-100 text-purple-800',
      shipped: 'bg-indigo-100 text-indigo-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
      approved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      discussing: 'bg-blue-100 text-blue-800',
      in_progress: 'bg-orange-100 text-orange-800'
    };
    return <Badge className={styles[status] || ''}>{status}</Badge>;
  };

  if (!isAuthenticated || !isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h2 className="text-2xl font-bold mb-2">Akses Ditolak</h2>
          <p className="text-gray-500 mb-6">Anda tidak memiliki akses ke halaman ini</p>
          <Link to="/">
            <Button>Kembali ke Beranda</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Admin Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <Link to="/" className="text-xl font-bold text-blue-600">
                Toko Online
              </Link>
              <span className="text-gray-300">|</span>
              <span className="font-semibold">Admin Panel</span>
            </div>
            <Button variant="ghost" onClick={logout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-7">
            <TabsTrigger value="dashboard"><LayoutDashboard className="w-4 h-4 mr-1" /> Dashboard</TabsTrigger>
            <TabsTrigger value="users"><Users className="w-4 h-4 mr-1" /> Users</TabsTrigger>
            <TabsTrigger value="products"><Package className="w-4 h-4 mr-1" /> Produk</TabsTrigger>
            <TabsTrigger value="topups"><Wallet className="w-4 h-4 mr-1" /> Topup</TabsTrigger>
            <TabsTrigger value="transactions"><ShoppingCart className="w-4 h-4 mr-1" /> Transaksi</TabsTrigger>
            <TabsTrigger value="orders"><Briefcase className="w-4 h-4 mr-1" /> Orders</TabsTrigger>
            <TabsTrigger value="chat"><MessageCircle className="w-4 h-4 mr-1" /> Chat</TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Total Users</p>
                      <p className="text-3xl font-bold">{dashboard?.total_users}</p>
                    </div>
                    <Users className="w-10 h-10 text-blue-500" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Online Users</p>
                      <p className="text-3xl font-bold">{dashboard?.online_users}</p>
                    </div>
                    <UserCheck className="w-10 h-10 text-green-500" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Total Transaksi</p>
                      <p className="text-3xl font-bold">{dashboard?.total_transactions}</p>
                    </div>
                    <ShoppingCart className="w-10 h-10 text-purple-500" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Total Penghasilan</p>
                      <p className="text-3xl font-bold">{formatRupiah(dashboard?.total_income || 0)}</p>
                    </div>
                    <DollarSign className="w-10 h-10 text-green-500" />
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    Topup Pending ({dashboard?.pending_topups})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {topups.filter(t => t.status === 'pending').length === 0 ? (
                    <p className="text-gray-500 text-center py-4">Tidak ada topup pending</p>
                  ) : (
                    <div className="space-y-3">
                      {topups.filter(t => t.status === 'pending').slice(0, 5).map((topup) => (
                        <div key={topup.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div>
                            <p className="font-medium">{topup.full_name}</p>
                            <p className="text-sm text-gray-500">{formatRupiah(topup.amount)}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => handleApproveTopup(topup.id)}>
                              <CheckCircle className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => handleRejectTopup(topup.id)}>
                              <XCircle className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Briefcase className="w-5 h-5" />
                    Custom Order Pending ({orders.filter(o => o.status === 'pending').length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {orders.filter(o => o.status === 'pending').length === 0 ? (
                    <p className="text-gray-500 text-center py-4">Tidak ada order pending</p>
                  ) : (
                    <div className="space-y-3">
                      {orders.filter(o => o.status === 'pending').slice(0, 5).map((order) => (
                        <div key={order.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div>
                            <p className="font-medium">{order.project_type}</p>
                            <p className="text-sm text-gray-500">{order.full_name}</p>
                          </div>
                          <Button size="sm" onClick={() => setSelectedOrder(order)}>Respon</Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Daftar Users ({users.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-3">Nama</th>
                        <th className="text-left p-3">Username</th>
                        <th className="text-left p-3">Email</th>
                        <th className="text-left p-3">Saldo</th>
                        <th className="text-left p-3">Status</th>
                        <th className="text-left p-3">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user.id} className="border-b">
                          <td className="p-3">{user.full_name}</td>
                          <td className="p-3">{user.username}</td>
                          <td className="p-3">{user.email}</td>
                          <td className="p-3">{formatRupiah(user.saldo)}</td>
                          <td className="p-3">
                            <Badge className={user.is_online ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                              {user.is_online ? 'Online' : 'Offline'}
                            </Badge>
                          </td>
                          <td className="p-3">
                            {user.role !== 'admin' && (
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => setDeleteUserId(user.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Products Tab */}
          <TabsContent value="products" className="mt-6">
            <Card>
              <CardHeader className="flex justify-between items-center">
                <CardTitle>Daftar Produk ({products.length})</CardTitle>
                <Button onClick={() => openProductForm()}>
                  <Plus className="w-4 h-4 mr-2" />
                  Tambah Produk
                </Button>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-3">Gambar</th>
                        <th className="text-left p-3">Nama</th>
                        <th className="text-left p-3">Harga</th>
                        <th className="text-left p-3">Stok</th>
                        <th className="text-left p-3">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((product) => (
                        <tr key={product.id} className="border-b">
                          <td className="p-3">
                            <img src={product.image || 'https://via.placeholder.com/50'} alt={product.name} className="w-12 h-12 object-cover rounded" />
                          </td>
                          <td className="p-3">{product.name}</td>
                          <td className="p-3">{formatRupiah(product.price)}</td>
                          <td className="p-3">{product.stock}</td>
                          <td className="p-3">
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" onClick={() => openProductForm(product)}>
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button size="sm" variant="destructive" onClick={() => setDeleteProductId(product.id)}>
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Topups Tab */}
          <TabsContent value="topups" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Daftar Topup</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {topups.map((topup) => (
                    <div key={topup.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium">{topup.full_name}</p>
                        <p className="text-sm text-gray-500">{formatRupiah(topup.amount)} • {topup.payment_method}</p>
                        <p className="text-xs text-gray-400">{formatDate(topup.created_at)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(topup.status)}
                        {topup.status === 'pending' && (
                          <>
                            <Button size="sm" onClick={() => handleApproveTopup(topup.id)}>
                              <CheckCircle className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => handleRejectTopup(topup.id)}>
                              <XCircle className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Transactions Tab */}
          <TabsContent value="transactions" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Daftar Transaksi</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {transactions.map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium">Order #{transaction.id}</p>
                        <p className="text-sm text-gray-500">{transaction.full_name}</p>
                        <p className="text-sm font-semibold">{formatRupiah(transaction.total_amount)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(transaction.status)}
                        <Button size="sm" variant="outline" onClick={() => setSelectedTransaction(transaction)}>
                          <Eye className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Orders Tab */}
          <TabsContent value="orders" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Daftar Custom Order</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {orders.map((order) => (
                    <div key={order.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium">{order.project_type}</p>
                        <p className="text-sm text-gray-500">{order.full_name}</p>
                        {order.budget && <p className="text-sm">Budget: {formatRupiah(order.budget)}</p>}
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(order.status)}
                        <Button size="sm" onClick={() => setSelectedOrder(order)}>Respon</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Chat Tab */}
          <TabsContent value="chat" className="mt-6">
            <div className="grid md:grid-cols-3 gap-4 h-[600px]">
              <Card className="md:col-span-1 overflow-hidden">
                <CardHeader className="p-4 border-b">
                  <CardTitle>Percakapan</CardTitle>
                </CardHeader>
                <ScrollArea className="h-[calc(100%-70px)]">
                  <div className="p-2">
                    {chatRooms.map((room) => (
                      <button
                        key={room.id}
                        onClick={() => setSelectedRoom(room)}
                        className={`w-full p-3 rounded-lg text-left transition-colors ${
                          selectedRoom?.id === room.id ? 'bg-blue-50 border-blue-200' : 'hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                              <Users className="w-5 h-5 text-gray-500" />
                            </div>
                            {room.other_is_online && (
                              <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{room.other_full_name}</p>
                            <p className="text-sm text-gray-500 truncate">{room.last_message || 'Belum ada pesan'}</p>
                          </div>
                          {room.unread_count > 0 && (
                            <Badge className="bg-red-500">{room.unread_count}</Badge>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </ScrollArea>
              </Card>

              <Card className="md:col-span-2 overflow-hidden flex flex-col">
                {selectedRoom ? (
                  <>
                    <CardHeader className="p-4 border-b flex flex-row items-center gap-3">
                      <div className="relative">
                        <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                          <Users className="w-5 h-5 text-gray-500" />
                        </div>
                        {selectedRoom.other_is_online && (
                          <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
                        )}
                      </div>
                      <div>
                        <p className="font-semibold">{selectedRoom.other_full_name}</p>
                        <p className="text-sm text-gray-500">{selectedRoom.other_is_online ? 'Online' : 'Offline'}</p>
                      </div>
                    </CardHeader>

                    <ScrollArea className="flex-1 p-4">
                      <div className="space-y-3">
                        {messages.map((message) => (
                          <div
                            key={message.id}
                            className={`flex ${message.sender_id !== selectedRoom.other_user_id ? 'justify-end' : 'justify-start'}`}
                          >
                            <div className={`max-w-[70%] p-3 rounded-lg ${
                              message.sender_id !== selectedRoom.other_user_id ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-800'
                            }`}>
                              <p>{message.message}</p>
                              <p className={`text-xs mt-1 ${message.sender_id !== selectedRoom.other_user_id ? 'text-blue-200' : 'text-gray-500'}`}>
                                {formatDate(message.created_at)}
                              </p>
                            </div>
                          </div>
                        ))}
                        <div ref={messagesEndRef} />
                      </div>
                    </ScrollArea>

                    <form onSubmit={handleSendMessage} className="p-4 border-t flex gap-2">
                      <Input
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Tulis pesan..."
                        className="flex-1"
                      />
                      <Button type="submit" disabled={!newMessage.trim()}>
                        <Send className="w-4 h-4" />
                      </Button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                      <p>Pilih percakapan untuk memulai chat</p>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Delete User Dialog */}
      <AlertDialog open={!!deleteUserId} onOpenChange={() => setDeleteUserId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus User?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan menghapus user beserta semua data terkait (chat, transaksi, order) secara permanen. 
              Data yang dihapus tidak dapat dikembalikan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUser} className="bg-red-600 hover:bg-red-700">
              Hapus Permanen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Product Dialog */}
      <AlertDialog open={!!deleteProductId} onOpenChange={() => setDeleteProductId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Produk?</AlertDialogTitle>
            <AlertDialogDescription>
              Produk akan dihapus secara permanen dari database. Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteProduct} className="bg-red-600 hover:bg-red-700">
              Hapus Permanen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Product Form Dialog */}
      <Dialog open={showProductForm} onOpenChange={setShowProductForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nama Produk</label>
              <Input value={productForm.name} onChange={(e) => setProductForm({...productForm, name: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Deskripsi</label>
              <Textarea value={productForm.description} onChange={(e) => setProductForm({...productForm, description: e.target.value})} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Harga</label>
                <Input type="number" value={productForm.price} onChange={(e) => setProductForm({...productForm, price: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Stok</label>
                <Input type="number" value={productForm.stock} onChange={(e) => setProductForm({...productForm, stock: e.target.value})} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">URL Gambar</label>
              <Input value={productForm.image} onChange={(e) => setProductForm({...productForm, image: e.target.value})} placeholder="https://..." />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_featured"
                checked={productForm.is_featured}
                onChange={(e) => setProductForm({...productForm, is_featured: e.target.checked})}
              />
              <label htmlFor="is_featured" className="text-sm">Produk Unggulan</label>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowProductForm(false)}>Batal</Button>
              <Button className="flex-1" onClick={handleSaveProduct}>
                {editingProduct ? 'Simpan Perubahan' : 'Tambah Produk'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Transaction Detail Dialog */}
      <Dialog open={!!selectedTransaction} onOpenChange={() => setSelectedTransaction(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Detail Transaksi #{selectedTransaction?.id}</DialogTitle>
          </DialogHeader>
          {selectedTransaction && (
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>Status:</span>
                {getStatusBadge(selectedTransaction.status)}
              </div>
              <div>
                <p className="text-sm text-gray-500">Alamat Pengiriman</p>
                <p>{selectedTransaction.shipping_address || '-'}</p>
              </div>
              {selectedTransaction.tracking_number && (
                <div>
                  <p className="text-sm text-gray-500">Nomor Resi</p>
                  <p className="font-mono">{selectedTransaction.tracking_number}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-gray-500">Total</p>
                <p className="text-xl font-bold">{formatRupiah(selectedTransaction.total_amount)}</p>
              </div>
              
              {selectedTransaction.status !== 'completed' && selectedTransaction.status !== 'cancelled' && (
                <div className="space-y-2">
                  <p className="font-medium">Update Status:</p>
                  <div className="flex gap-2 flex-wrap">
                    {['pending', 'paid', 'processing', 'shipped', 'completed', 'cancelled'].map((status) => (
                      <Button
                        key={status}
                        size="sm"
                        variant={selectedTransaction.status === status ? 'default' : 'outline'}
                        onClick={() => handleUpdateTransactionStatus(selectedTransaction.id, status)}
                      >
                        {status}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
              
              {!selectedTransaction.tracking_number && selectedTransaction.status !== 'cancelled' && (
                <div className="space-y-2">
                  <p className="font-medium">Tambah Nomor Resi:</p>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Nomor resi"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                    />
                    <Button onClick={handleAddTracking}>Tambah</Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Order Response Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Respon Custom Order</DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">Tipe Project</p>
                <p className="font-medium">{selectedOrder.project_type}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Deskripsi</p>
                <p>{selectedOrder.description}</p>
              </div>
              {selectedOrder.budget && (
                <div>
                  <p className="text-sm text-gray-500">Budget User</p>
                  <p>{formatRupiah(selectedOrder.budget)}</p>
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium mb-1">Estimasi Harga</label>
                <Input
                  type="number"
                  value={estimatedPrice}
                  onChange={(e) => setEstimatedPrice(e.target.value)}
                  placeholder="Masukkan estimasi harga"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Respon Admin</label>
                <Textarea
                  value={orderResponse}
                  onChange={(e) => setOrderResponse(e.target.value)}
                  placeholder="Tulis respon untuk user..."
                />
              </div>
              
              <div className="flex gap-2 flex-wrap">
                {['pending', 'discussing', 'approved', 'in_progress', 'completed', 'cancelled'].map((status) => (
                  <Button
                    key={status}
                    size="sm"
                    variant={selectedOrder.status === status ? 'default' : 'outline'}
                    onClick={() => handleRespondOrder(selectedOrder.id, status)}
                  >
                    {status}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
