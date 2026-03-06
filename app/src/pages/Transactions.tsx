import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ShoppingBag, ArrowLeft, Eye, Package, Truck, CheckCircle, XCircle, Clock } from 'lucide-react';
import { transactionsApi, formatRupiah, formatDate } from '@/lib/api';
import type { Transaction, TransactionItem } from '@/types';

export default function Transactions() {
  const { isAuthenticated } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [transactionItems, setTransactionItems] = useState<TransactionItem[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      fetchTransactions();
    }
  }, [isAuthenticated]);

  const fetchTransactions = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await transactionsApi.getUserTransactions(token);
      if (response.status === 'success') {
        setTransactions(response.data?.transactions || []);
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const viewDetail = async (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setDetailLoading(true);

    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await transactionsApi.getDetail(token, transaction.id);
      if (response.status === 'success') {
        setTransactionItems(response.data?.items || []);
      }
    } catch (error) {
      console.error('Error fetching transaction detail:', error);
    } finally {
      setDetailLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="flex items-center gap-1"><Clock className="w-3 h-3" /> Pending</Badge>;
      case 'paid':
        return <Badge variant="secondary" className="flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Paid</Badge>;
      case 'processing':
        return <Badge className="flex items-center gap-1 bg-yellow-100 text-yellow-800 hover:bg-yellow-100"><Package className="w-3 h-3" /> Processing</Badge>;
      case 'shipped':
        return <Badge className="flex items-center gap-1 bg-blue-100 text-blue-800 hover:bg-blue-100"><Truck className="w-3 h-3" /> Shipped</Badge>;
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
          <ShoppingBag className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Silakan Login</h2>
          <p className="text-gray-500 mb-6">Anda perlu login untuk melihat riwayat transaksi</p>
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
          <h1 className="text-3xl font-bold">Riwayat Transaksi</h1>
        </div>

        {/* Transactions List */}
        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-lg" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-16">
            <ShoppingBag className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <h2 className="text-2xl font-bold mb-2">Belum Ada Transaksi</h2>
            <p className="text-gray-500 mb-6">Anda belum melakukan pembelian apapun</p>
            <Link to="/products">
              <Button>Mulai Belanja</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {transactions.map((transaction) => (
              <Card key={transaction.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-semibold">Order #{transaction.id}</span>
                        {getStatusBadge(transaction.status)}
                      </div>
                      <p className="text-sm text-gray-500">
                        {formatDate(transaction.created_at)}
                      </p>
                      <p className="text-sm text-gray-500">
                        {transaction.item_count} item
                      </p>
                    </div>
                    <div className="flex items-center justify-between md:text-right gap-4">
                      <div>
                        <p className="text-sm text-gray-500">Total</p>
                        <p className="text-xl font-bold text-blue-600">
                          {formatRupiah(transaction.total_amount)}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => viewDetail(transaction)}
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        Detail
                      </Button>
                    </div>
                  </div>

                  {/* Tracking Number */}
                  {transaction.tracking_number && (
                    <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-800">
                        <Truck className="w-4 h-4 inline mr-1" />
                        Nomor Resi: <strong>{transaction.tracking_number}</strong>
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Detail Dialog */}
        <Dialog open={!!selectedTransaction} onOpenChange={() => setSelectedTransaction(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Detail Transaksi #{selectedTransaction?.id}</DialogTitle>
            </DialogHeader>
            
            {detailLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-20 rounded-lg" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {/* Status */}
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-600">Status</span>
                  {getStatusBadge(selectedTransaction?.status || '')}
                </div>

                {/* Items */}
                <div>
                  <h4 className="font-semibold mb-3">Item Pembelian</h4>
                  <div className="space-y-3">
                    {transactionItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                      >
                        <img
                          src={item.product_image || 'https://via.placeholder.com/60'}
                          alt={item.product_name}
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                        <div className="flex-1">
                          <p className="font-medium">{item.product_name}</p>
                          <p className="text-sm text-gray-500">
                            {item.quantity} x {formatRupiah(item.price)}
                          </p>
                        </div>
                        <p className="font-semibold">{formatRupiah(item.subtotal)}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Shipping Info */}
                {selectedTransaction?.shipping_address && (
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold mb-2">Alamat Pengiriman</h4>
                    <p className="text-gray-600">{selectedTransaction.shipping_address}</p>
                  </div>
                )}

                {/* Price Breakdown */}
                <div className="border-t pt-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Subtotal</span>
                      <span>{formatRupiah((selectedTransaction?.total_amount || 0) - (selectedTransaction?.shipping_cost || 0))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Ongkir</span>
                      <span>{formatRupiah(selectedTransaction?.shipping_cost || 0)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total</span>
                      <span className="text-blue-600">{formatRupiah(selectedTransaction?.total_amount || 0)}</span>
                    </div>
                  </div>
                </div>

                {/* Notes */}
                {selectedTransaction?.notes && (
                  <div className="p-3 bg-yellow-50 rounded-lg">
                    <h4 className="font-semibold mb-1">Catatan</h4>
                    <p className="text-gray-600">{selectedTransaction.notes}</p>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
