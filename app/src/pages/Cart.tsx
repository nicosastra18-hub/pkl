import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ShoppingCart, Trash2, Minus, Plus, ArrowLeft, MapPin, Truck, CreditCard } from 'lucide-react';
import { transactionsApi, formatRupiah } from '@/lib/api';

export default function Cart() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { items, removeFromCart, updateQuantity, totalItems, totalPrice, clearCart } = useCart();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [shippingCost, setShippingCost] = useState(15000);
  const [notes, setNotes] = useState('');

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <ShoppingCart className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Silakan Login</h2>
          <p className="text-gray-500 mb-6">Anda perlu login untuk melihat keranjang belanja</p>
          <Link to="/login">
            <Button>Login Sekarang</Button>
          </Link>
        </div>
      </div>
    );
  }

  const handleCheckout = async () => {
    if (items.length === 0) {
      setError('Keranjang belanja kosong');
      return;
    }

    if (!shippingAddress.trim()) {
      setError('Alamat pengiriman wajib diisi');
      return;
    }

    const totalAmount = totalPrice + shippingCost;
    
    if ((user?.saldo || 0) < totalAmount) {
      setError(`Saldo tidak cukup. Saldo Anda: ${formatRupiah(user?.saldo || 0)}, Total: ${formatRupiah(totalAmount)}`);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Sesi telah berakhir. Silakan login kembali.');
        return;
      }

      const response = await transactionsApi.create(token, {
        items: items.map(item => ({
          product_id: item.product.id,
          quantity: item.quantity
        })),
        shipping_address: shippingAddress,
        shipping_cost: shippingCost,
        notes: notes
      });

      if (response.status === 'success') {
        clearCart();
        alert('Pesanan berhasil dibuat!');
        navigate('/transactions');
      } else {
        setError(response.message || 'Gagal membuat pesanan');
      }
    } catch (err) {
      setError('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <ShoppingCart className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Keranjang Kosong</h2>
          <p className="text-gray-500 mb-6">Belum ada produk di keranjang belanja Anda</p>
          <Link to="/products">
            <Button>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Lanjutkan Belanja
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold mb-8">Keranjang Belanja</h1>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <Card key={item.product.id}>
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    {/* Product Image */}
                    <div className="w-24 h-24 flex-shrink-0">
                      <img
                        src={item.product.image || 'https://via.placeholder.com/100'}
                        alt={item.product.name}
                        className="w-full h-full object-cover rounded-lg"
                      />
                    </div>

                    {/* Product Info */}
                    <div className="flex-1">
                      <Link 
                        to={`/product/${item.product.id}`}
                        className="font-semibold text-lg hover:text-blue-600"
                      >
                        {item.product.name}
                      </Link>
                      <p className="text-blue-600 font-semibold mt-1">
                        {formatRupiah(item.product.price)}
                      </p>
                      
                      <div className="flex items-center justify-between mt-3">
                        {/* Quantity Controls */}
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                          <span className="w-8 text-center font-medium">{item.quantity}</span>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                            disabled={item.quantity >= item.product.stock}
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>

                        {/* Subtotal & Delete */}
                        <div className="flex items-center gap-4">
                          <span className="font-semibold">
                            {formatRupiah(item.product.price * item.quantity)}
                          </span>
                          <Button
                            variant="destructive"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => removeFromCart(item.product.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            <div className="flex justify-between items-center">
              <Link to="/products">
                <Button variant="outline">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Lanjutkan Belanja
                </Button>
              </Link>
              <Button variant="destructive" onClick={clearCart}>
                <Trash2 className="w-4 h-4 mr-2" />
                Kosongkan Keranjang
              </Button>
            </div>
          </div>

          {/* Order Summary */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Ringkasan Pesanan</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Saldo Info */}
                <div className="bg-blue-50 p-3 rounded-lg">
                  <div className="flex items-center gap-2 text-blue-800">
                    <CreditCard className="w-5 h-5" />
                    <span className="font-medium">Saldo Anda</span>
                  </div>
                  <p className="text-2xl font-bold text-blue-600 mt-1">
                    {formatRupiah(user?.saldo || 0)}
                  </p>
                </div>

                <Separator />

                {/* Shipping Address */}
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium mb-2">
                    <MapPin className="w-4 h-4" />
                    Alamat Pengiriman
                  </label>
                  <Input
                    placeholder="Masukkan alamat lengkap"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                  />
                </div>

                {/* Shipping Cost */}
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium mb-2">
                    <Truck className="w-4 h-4" />
                    Ongkir
                  </label>
                  <Select
                    value={shippingCost.toString()}
                    onValueChange={(value) => setShippingCost(parseInt(value))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih ongkir" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10000">Reguler - Rp 10.000 (3-5 hari)</SelectItem>
                      <SelectItem value="15000">Express - Rp 15.000 (1-2 hari)</SelectItem>
                      <SelectItem value="25000">Same Day - Rp 25.000</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Notes */}
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Catatan (opsional)
                  </label>
                  <Input
                    placeholder="Catatan untuk penjual"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <Separator />

                {/* Price Breakdown */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal ({totalItems} item)</span>
                    <span>{formatRupiah(totalPrice)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Ongkir</span>
                    <span>{formatRupiah(shippingCost)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span className="text-blue-600">
                      {formatRupiah(totalPrice + shippingCost)}
                    </span>
                  </div>
                </div>

                {/* Checkout Button */}
                <Button
                  className="w-full"
                  size="lg"
                  onClick={handleCheckout}
                  disabled={loading}
                >
                  {loading ? 'Memproses...' : 'Bayar dengan Saldo'}
                </Button>

                {(user?.saldo || 0) < (totalPrice + shippingCost) && (
                  <Alert variant="destructive">
                    <AlertDescription>
                      Saldo tidak cukup.{' '}
                      <Link to="/topup" className="underline">
                        Isi saldo sekarang
                      </Link>
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
