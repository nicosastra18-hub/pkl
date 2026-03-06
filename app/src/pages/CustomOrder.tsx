import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ArrowLeft, Briefcase, Plus, Clock, CheckCircle, XCircle, MessageSquare } from 'lucide-react';
import { customOrdersApi, formatRupiah, formatDate } from '@/lib/api';
import type { CustomOrder } from '@/types';

export default function CustomOrder() {
  const { isAuthenticated } = useAuth();
  const [orders, setOrders] = useState<CustomOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<CustomOrder | null>(null);
  
  const [form, setForm] = useState({
    project_type: '',
    description: '',
    budget: '',
    deadline: ''
  });

  useEffect(() => {
    if (isAuthenticated) {
      fetchOrders();
    }
  }, [isAuthenticated]);

  const fetchOrders = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await customOrdersApi.getUserOrders(token);
      if (response.status === 'success') {
        setOrders(response.data?.orders || []);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) return;

    if (!form.project_type.trim() || !form.description.trim()) {
      setError('Tipe project dan deskripsi wajib diisi');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await customOrdersApi.create(token, {
        project_type: form.project_type,
        description: form.description,
        budget: form.budget ? parseFloat(form.budget) : undefined,
        deadline: form.deadline || undefined
      });

      if (response.status === 'success') {
        setSuccess('Custom order berhasil dibuat!');
        setForm({ project_type: '', description: '', budget: '', deadline: '' });
        setShowForm(false);
        fetchOrders();
      } else {
        setError(response.message || 'Gagal membuat custom order');
      }
    } catch (err) {
      setError('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="flex items-center gap-1"><Clock className="w-3 h-3" /> Pending</Badge>;
      case 'discussing':
        return <Badge variant="secondary" className="flex items-center gap-1"><MessageSquare className="w-3 h-3" /> Discussing</Badge>;
      case 'approved':
        return <Badge className="flex items-center gap-1 bg-yellow-100 text-yellow-800 hover:bg-yellow-100"><CheckCircle className="w-3 h-3" /> Approved</Badge>;
      case 'in_progress':
        return <Badge className="flex items-center gap-1 bg-blue-100 text-blue-800 hover:bg-blue-100"><Briefcase className="w-3 h-3" /> In Progress</Badge>;
      case 'completed':
        return <Badge className="flex items-center gap-1 bg-green-100 text-green-800 hover:bg-green-100"><CheckCircle className="w-3 h-3" /> Completed</Badge>;
      case 'cancelled':
        return <Badge variant="destructive" className="flex items-center gap-1"><XCircle className="w-3 h-3" /> Cancelled</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <Briefcase className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Silakan Login</h2>
          <p className="text-gray-500 mb-6">Anda perlu login untuk membuat custom order</p>
          <Link to="/login">
            <Button>Login Sekarang</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <Link to="/" className="text-gray-500 hover:text-blue-600 flex items-center mb-4">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Kembali
          </Link>
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold">Custom Order</h1>
            <Button onClick={() => setShowForm(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Order Baru
            </Button>
          </div>
        </div>

        {/* Description */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <p className="text-gray-600">
              Punya project khusus? Kami siap membantu! Jelaskan project Anda dan 
              tim kami akan menghubungi Anda untuk diskusi lebih lanjut.
            </p>
          </CardContent>
        </Card>

        {/* Orders List */}
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="text-center py-16">
              <Briefcase className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <h2 className="text-2xl font-bold mb-2">Belum Ada Order</h2>
              <p className="text-gray-500 mb-6">Anda belum membuat custom order apapun</p>
              <Button onClick={() => setShowForm(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Buat Order Baru
              </Button>
            </div>
          ) : (
            orders.map((order) => (
              <Card key={order.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-semibold">{order.project_type}</span>
                        {getStatusBadge(order.status)}
                      </div>
                      <p className="text-sm text-gray-500">
                        {formatDate(order.created_at)}
                      </p>
                      <p className="text-gray-600 mt-2 line-clamp-2">
                        {order.description}
                      </p>
                      {order.budget && (
                        <p className="text-sm text-gray-500 mt-1">
                          Budget: {formatRupiah(order.budget)}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedOrder(order)}
                      >
                        Detail
                      </Button>
                    </div>
                  </div>

                  {/* Admin Response */}
                  {order.admin_response && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm font-medium text-blue-800 mb-1">Respon Admin:</p>
                      <p className="text-sm text-blue-700">{order.admin_response}</p>
                      {order.estimated_price && (
                        <p className="text-sm text-blue-700 mt-1">
                          Estimasi Harga: {formatRupiah(order.estimated_price)}
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* New Order Form Dialog */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <CardHeader>
                <CardTitle>Buat Custom Order Baru</CardTitle>
              </CardHeader>
              <CardContent>
                {error && (
                  <Alert variant="destructive" className="mb-4">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                {success && (
                  <Alert className="mb-4 bg-green-50 border-green-200">
                    <AlertDescription className="text-green-800">{success}</AlertDescription>
                  </Alert>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Tipe Project *</label>
                    <Input
                      placeholder="Contoh: Website, Aplikasi Mobile, Desain Logo"
                      value={form.project_type}
                      onChange={(e) => setForm({ ...form, project_type: e.target.value })}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Deskripsi *</label>
                    <Textarea
                      placeholder="Jelaskan detail project Anda..."
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      rows={4}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Budget (opsional)</label>
                    <Input
                      type="number"
                      placeholder="Masukkan budget Anda"
                      value={form.budget}
                      onChange={(e) => setForm({ ...form, budget: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Deadline (opsional)</label>
                    <Input
                      type="date"
                      value={form.deadline}
                      onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    />
                  </div>

                  <div className="flex gap-2 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={() => setShowForm(false)}
                    >
                      Batal
                    </Button>
                    <Button
                      type="submit"
                      className="flex-1"
                      disabled={loading}
                    >
                      {loading ? 'Memproses...' : 'Kirim Order'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Detail Dialog */}
        <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Detail Custom Order</DialogTitle>
            </DialogHeader>
            {selectedOrder && (
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Tipe Project</p>
                  <p className="font-semibold">{selectedOrder.project_type}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Status</p>
                  <div className="mt-1">{getStatusBadge(selectedOrder.status)}</div>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Deskripsi</p>
                  <p className="text-gray-700">{selectedOrder.description}</p>
                </div>
                {selectedOrder.budget && (
                  <div>
                    <p className="text-sm text-gray-500">Budget</p>
                    <p className="font-semibold">{formatRupiah(selectedOrder.budget)}</p>
                  </div>
                )}
                {selectedOrder.deadline && (
                  <div>
                    <p className="text-sm text-gray-500">Deadline</p>
                    <p>{new Date(selectedOrder.deadline).toLocaleDateString('id-ID')}</p>
                  </div>
                )}
                {selectedOrder.admin_response && (
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm font-medium text-blue-800 mb-1">Respon Admin</p>
                    <p className="text-blue-700">{selectedOrder.admin_response}</p>
                    {selectedOrder.estimated_price && (
                      <p className="text-blue-700 mt-1">
                        Estimasi Harga: {formatRupiah(selectedOrder.estimated_price)}
                      </p>
                    )}
                  </div>
                )}
                <div>
                  <p className="text-sm text-gray-500">Dibuat Pada</p>
                  <p>{formatDate(selectedOrder.created_at)}</p>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
