import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Wallet, ArrowLeft, QrCode, Banknote, Check, Clock, X } from 'lucide-react';
import { topupApi, formatRupiah, formatDate } from '@/lib/api';
import type { TopupRequest } from '@/types';

export default function Topup() {
  const { user, token } = useAuth();
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [topups, setTopups] = useState<TopupRequest[]>([]);
  const [showQRIS, setShowQRIS] = useState(false);
  const [currentTopup, setCurrentTopup] = useState<TopupRequest | null>(null);

  useEffect(() => {
    fetchTopups();
  }, []);

  const fetchTopups = async () => {
    if (!token) return;
    try {
      const response = await topupApi.getUserTopups(token);
      if (response.status === 'success') {
        setTopups(response.data?.topups || []);
      }
    } catch (error) {
      console.error('Error fetching topups:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent, paymentMethod: string) => {
    e.preventDefault();
    if (!token) return;

    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount < 10000) {
      setError('Minimal topup Rp 10.000');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await topupApi.createRequest(token, {
        amount: numAmount,
        payment_method: paymentMethod
      });

      if (response.status === 'success') {
        setSuccess('Permintaan topup berhasil dibuat!');
        setCurrentTopup(response.data);
        
        if (paymentMethod === 'qris') {
          setShowQRIS(true);
        }
        
        setAmount('');
        fetchTopups();
      } else {
        setError(response.message || 'Gagal membuat permintaan topup');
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
        return <Badge className="flex items-center gap-1 bg-yellow-100 text-yellow-800 hover:bg-yellow-100"><Clock className="w-3 h-3" /> Pending</Badge>;
      case 'approved':
        return <Badge className="flex items-center gap-1 bg-green-100 text-green-800 hover:bg-green-100"><Check className="w-3 h-3" /> Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive" className="flex items-center gap-1"><X className="w-3 h-3" /> Rejected</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <Link to="/" className="text-gray-500 hover:text-blue-600 flex items-center mb-4">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Kembali
          </Link>
          <h1 className="text-3xl font-bold">Isi Saldo</h1>
        </div>

        {/* Current Balance */}
        <Card className="mb-8 bg-gradient-to-r from-blue-600 to-blue-800 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 mb-1">Saldo Saat Ini</p>
                <p className="text-4xl font-bold">{formatRupiah(user?.saldo || 0)}</p>
              </div>
              <Wallet className="w-16 h-16 text-blue-200" />
            </div>
          </CardContent>
        </Card>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="mb-6 bg-green-50 border-green-200">
            <AlertDescription className="text-green-800">{success}</AlertDescription>
          </Alert>
        )}

        {/* Topup Form */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Pilih Metode Pembayaran</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="qris" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="qris">
                  <QrCode className="w-4 h-4 mr-2" />
                  QRIS
                </TabsTrigger>
                <TabsTrigger value="cash">
                  <Banknote className="w-4 h-4 mr-2" />
                  Tunai (Konfirmasi Admin)
                </TabsTrigger>
              </TabsList>

              <TabsContent value="qris" className="mt-4">
                <form onSubmit={(e) => handleSubmit(e, 'qris')}>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Nominal Topup</label>
                      <Input
                        type="number"
                        placeholder="Minimal Rp 10.000"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        min="10000"
                        required
                      />
                    </div>
                    <div className="flex gap-2">
                      {[50000, 100000, 200000, 500000].map((nominal) => (
                        <Button
                          key={nominal}
                          type="button"
                          variant="outline"
                          onClick={() => setAmount(nominal.toString())}
                        >
                          {formatRupiah(nominal)}
                        </Button>
                      ))}
                    </div>
                    <Button type="submit" className="w-full" disabled={loading}>
                      {loading ? 'Memproses...' : 'Lanjutkan ke QRIS'}
                    </Button>
                  </div>
                </form>
              </TabsContent>

              <TabsContent value="cash" className="mt-4">
                <form onSubmit={(e) => handleSubmit(e, 'cash')}>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Nominal Topup</label>
                      <Input
                        type="number"
                        placeholder="Minimal Rp 10.000"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        min="10000"
                        required
                      />
                    </div>
                    <div className="flex gap-2">
                      {[50000, 100000, 200000, 500000].map((nominal) => (
                        <Button
                          key={nominal}
                          type="button"
                          variant="outline"
                          onClick={() => setAmount(nominal.toString())}
                        >
                          {formatRupiah(nominal)}
                        </Button>
                      ))}
                    </div>
                    <Alert className="bg-yellow-50 border-yellow-200">
                      <AlertDescription className="text-yellow-800">
                        Pembayaran tunai akan diproses setelah konfirmasi admin. 
                        Silakan hubungi admin untuk proses selanjutnya.
                      </AlertDescription>
                    </Alert>
                    <Button type="submit" className="w-full" disabled={loading}>
                      {loading ? 'Memproses...' : 'Ajukan Topup Tunai'}
                    </Button>
                  </div>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Topup History */}
        <Card>
          <CardHeader>
            <CardTitle>Riwayat Topup</CardTitle>
          </CardHeader>
          <CardContent>
            {topups.length === 0 ? (
              <p className="text-center text-gray-500 py-4">Belum ada riwayat topup</p>
            ) : (
              <div className="space-y-3">
                {topups.map((topup) => (
                  <div
                    key={topup.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                  >
                    <div>
                      <p className="font-semibold">{formatRupiah(topup.amount)}</p>
                      <p className="text-sm text-gray-500">
                        {formatDate(topup.created_at)}
                      </p>
                      <p className="text-sm text-gray-500 capitalize">
                        Metode: {topup.payment_method}
                      </p>
                    </div>
                    <div className="text-right">
                      {getStatusBadge(topup.status)}
                      {topup.admin_note && (
                        <p className="text-sm text-gray-500 mt-1">{topup.admin_note}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* QRIS Dialog */}
        <Dialog open={showQRIS} onOpenChange={setShowQRIS}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-center">Scan QRIS</DialogTitle>
            </DialogHeader>
            <div className="text-center">
              <p className="mb-4">
                Silakan scan kode QRIS berikut untuk melakukan pembayaran
                sebesar <strong>{formatRupiah(currentTopup?.amount || 0)}</strong>
              </p>
              <div className="flex justify-center mb-4">
                <img
                  src="/images/qris.jpg"
                  alt="QRIS Code"
                  className="w-64 h-64 object-contain border rounded-lg"
                />
              </div>
              <p className="text-sm text-gray-500 mb-4">
                Setelah pembayaran, admin akan mengkonfirmasi topup Anda.
              </p>
              <Button onClick={() => setShowQRIS(false)} className="w-full">
                Tutup
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
