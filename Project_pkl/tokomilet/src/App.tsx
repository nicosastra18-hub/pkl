import { useState } from 'react';
import { ShoppingCart, User, Plus, Minus, Trash2, LogOut, Edit, Save, Package, ClipboardList, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import type { Product, CartItem, Order, HomeContent } from '@/types';
import { useCart } from '@/hooks/useCart';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Toaster, toast } from 'sonner';

const ADMIN_KEY = '1218';

// Sample initial products
const initialProducts: Product[] = [
  {
    id: '1',
    name: 'Milet Goreng Spesial',
    description: 'Milet goreng dengan bumbu rahasia dan sayuran segar',
    price: 15000,
    stock: 50,
    image: 'https://images.unsplash.com/photo-1603133872878-684f208fb74b?w=400&h=300&fit=crop',
    category: 'Makanan',
    createdAt: new Date().toISOString(),
  },
  {
    id: '2',
    name: 'Milet Kuah Ayam',
    description: 'Milet kuah hangat dengan potongan ayam dan rempah pilihan',
    price: 18000,
    stock: 40,
    image: 'https://images.unsplash.com/photo-1552611052-33e04de081de?w=400&h=300&fit=crop',
    category: 'Makanan',
    createdAt: new Date().toISOString(),
  },
  {
    id: '3',
    name: 'Es Teh Manis',
    description: 'Es teh manis segar',
    price: 5000,
    stock: 100,
    image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&h=300&fit=crop',
    category: 'Minuman',
    createdAt: new Date().toISOString(),
  },
  {
    id: '4',
    name: 'Milet Pedas Level 3',
    description: 'Milet dengan level kepedasan tinggi untuk pencinta pedas',
    price: 17000,
    stock: 30,
    image: 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=400&h=300&fit=crop',
    category: 'Makanan',
    createdAt: new Date().toISOString(),
  },
];

const initialHomeContent: HomeContent = {
  title: 'Warung Milet',
  subtitle: 'Nikmati Kelezatan Milet Autentik',
  description: 'Warung Milet menyajikan berbagai olahan milet dengan cita rasa khas dan bumbu rahasia turun temurun.',
  heroImage: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&h=600&fit=crop',
  aboutTitle: 'Tentang Warung Milet',
  aboutDescription: 'Warung Milet telah berdiri sejak 2010, menyajikan milet berkualitas dengan bahan-bahan segar dan higienis. Kami berkomitmen untuk memberikan pengalaman kuliner terbaik bagi pelanggan kami.',
  aboutImage: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&h=400&fit=crop',
  contactWhatsApp: '081234567890',
  contactAddress: 'Jl. Milet No. 123, Jakarta',
};

function App() {
  const [view, setView] = useState<'home' | 'admin-login' | 'admin'>('home');
  const [products, setProducts] = useLocalStorage<Product[]>('warung_milet_products', initialProducts);
  const [homeContent, setHomeContent] = useLocalStorage<HomeContent>('warung_milet_home', initialHomeContent);
  const [orders, setOrders] = useLocalStorage<Order[]>('warung_milet_orders', []);
  const [adminLoggedIn, setAdminLoggedIn] = useState(false);
  const [loginKey, setLoginKey] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  
  const { cartItems, addToCart, removeFromCart, updateQuantity, getTotalItems, getTotalPrice, clearCart } = useCart();

  const handleAdminLogin = () => {
    if (loginKey === ADMIN_KEY) {
      setAdminLoggedIn(true);
      setView('admin');
      setLoginKey('');
      toast.success('Login berhasil!');
    } else {
      toast.error('Key salah!');
    }
  };

  const handleLogout = () => {
    setAdminLoggedIn(false);
    setView('home');
    toast.success('Logout berhasil!');
  };

  const handleCheckout = () => {
    if (!customerName.trim()) {
      toast.error('Mohon isi nama Anda!');
      return;
    }

    const newOrder: Order = {
      id: Date.now().toString(),
      customerName: customerName.trim(),
      items: [...cartItems],
      totalAmount: getTotalPrice(),
      status: 'pending',
      createdAt: new Date().toISOString(),
      notes: orderNotes.trim(),
    };

    setOrders(prev => [newOrder, ...prev]);
    clearCart();
    setCheckoutOpen(false);
    setCustomerName('');
    setOrderNotes('');
    toast.success('Pesanan berhasil dibuat!');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-center" />
      
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div 
              className="flex items-center cursor-pointer"
              onClick={() => setView('home')}
            >
              <h1 className="text-2xl font-bold text-orange-600">Warung Milet</h1>
            </div>
            
            <div className="flex items-center gap-4">
              {view === 'home' && (
                <button
                  onClick={() => setCartOpen(true)}
                  className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <ShoppingCart className="w-6 h-6 text-gray-700" />
                  {getTotalItems() > 0 && (
                    <span className="absolute -top-1 -right-1 bg-orange-600 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
                      {getTotalItems()}
                    </span>
                  )}
                </button>
              )}
              
              <button
                onClick={() => setView('admin-login')}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <User className="w-6 h-6 text-gray-700" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main>
        {view === 'home' && (
          <HomePage 
            products={products} 
            homeContent={homeContent}
            onAddToCart={addToCart}
          />
        )}
        
        {view === 'admin-login' && (
          <AdminLogin 
            loginKey={loginKey}
            setLoginKey={setLoginKey}
            onLogin={handleAdminLogin}
            onCancel={() => setView('home')}
          />
        )}
        
        {view === 'admin' && adminLoggedIn && (
          <AdminPanel
            products={products}
            setProducts={setProducts}
            orders={orders}
            setOrders={setOrders}
            homeContent={homeContent}
            setHomeContent={setHomeContent}
            onLogout={handleLogout}
          />
        )}
      </main>

      {/* Cart Drawer */}
      <Dialog open={cartOpen} onOpenChange={setCartOpen}>
        <DialogContent className="sm:max-w-md h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5" />
              Keranjang Belanja
            </DialogTitle>
          </DialogHeader>
          
          <ScrollArea className="flex-1 my-4">
            {cartItems.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Keranjang masih kosong
              </div>
            ) : (
              <div className="space-y-4">
                {cartItems.map((item) => (
                  <CartItemCard
                    key={item.product.id}
                    item={item}
                    onUpdateQuantity={updateQuantity}
                    onRemove={removeFromCart}
                  />
                ))}
              </div>
            )}
          </ScrollArea>
          
          {cartItems.length > 0 && (
            <div className="border-t pt-4">
              <div className="flex justify-between items-center mb-4">
                <span className="font-semibold">Total:</span>
                <span className="text-xl font-bold text-orange-600">
                  Rp {getTotalPrice().toLocaleString()}
                </span>
              </div>
              <Button 
                className="w-full bg-orange-600 hover:bg-orange-700"
                onClick={() => {
                  setCartOpen(false);
                  setCheckoutOpen(true);
                }}
              >
                Pesan Sekarang
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Checkout Dialog */}
      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Checkout</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 my-4">
            <div>
              <Label htmlFor="name">Nama Lengkap *</Label>
              <Input
                id="name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Masukkan nama Anda"
              />
            </div>
            
            <div>
              <Label htmlFor="notes">Catatan (opsional)</Label>
              <Textarea
                id="notes"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Catatan khusus untuk pesanan..."
              />
            </div>
            
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-semibold mb-2">Ringkasan Pesanan:</h4>
              {cartItems.map((item) => (
                <div key={item.product.id} className="flex justify-between text-sm">
                  <span>{item.product.name} x {item.quantity}</span>
                  <span>Rp {(item.product.price * item.quantity).toLocaleString()}</span>
                </div>
              ))}
              <Separator className="my-2" />
              <div className="flex justify-between font-bold">
                <span>Total</span>
                <span className="text-orange-600">Rp {getTotalPrice().toLocaleString()}</span>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckoutOpen(false)}>
              Batal
            </Button>
            <Button 
              className="bg-orange-600 hover:bg-orange-700"
              onClick={handleCheckout}
            >
              Konfirmasi Pesanan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Home Page Component
function HomePage({ 
  products, 
  homeContent,
  onAddToCart 
}: { 
  products: Product[]; 
  homeContent: HomeContent;
  onAddToCart: (product: Product, quantity: number) => void;
}) {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative h-[400px] md:h-[500px]">
        <img 
          src={homeContent.heroImage} 
          alt="Hero" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
          <div className="text-center text-white px-4">
            <h1 className="text-4xl md:text-6xl font-bold mb-4">{homeContent.title}</h1>
            <p className="text-xl md:text-2xl mb-2">{homeContent.subtitle}</p>
            <p className="text-lg opacity-90 max-w-2xl mx-auto">{homeContent.description}</p>
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <h2 className="text-3xl font-bold text-center mb-12 text-gray-800">Menu Kami</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard 
              key={product.id} 
              product={product} 
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      </section>

      {/* About Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <h2 className="text-3xl font-bold mb-4 text-gray-800">{homeContent.aboutTitle}</h2>
              <p className="text-gray-600 leading-relaxed">{homeContent.aboutDescription}</p>
            </div>
            <div>
              <img 
                src={homeContent.aboutImage} 
                alt="About" 
                className="rounded-lg shadow-lg w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-16 bg-orange-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-8 text-gray-800">Hubungi Kami</h2>
          <div className="space-y-4">
            <p className="text-gray-600">
              <span className="font-semibold">WhatsApp:</span> {homeContent.contactWhatsApp}
            </p>
            <p className="text-gray-600">
              <span className="font-semibold">Alamat:</span> {homeContent.contactAddress}
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-800 text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p>&copy; 2024 Warung Milet. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

// Product Card Component
function ProductCard({ 
  product, 
  onAddToCart 
}: { 
  product: Product; 
  onAddToCart: (product: Product, quantity: number) => void;
}) {
  const [quantity, setQuantity] = useState(1);

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      <div className="aspect-[4/3] overflow-hidden">
        <img 
          src={product.image} 
          alt={product.name} 
          className="w-full h-full object-cover hover:scale-105 transition-transform"
        />
      </div>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">{product.name}</CardTitle>
        <Badge variant="secondary">{product.category}</Badge>
      </CardHeader>
      <CardContent className="pb-2">
        <p className="text-sm text-gray-600 line-clamp-2">{product.description}</p>
        <p className="text-xl font-bold text-orange-600 mt-2">
          Rp {product.price.toLocaleString()}
        </p>
        <p className="text-sm text-gray-500">Stok: {product.stock}</p>
      </CardContent>
      <CardFooter className="flex gap-2">
        <div className="flex items-center border rounded-md">
          <button 
            className="px-2 py-1 hover:bg-gray-100"
            onClick={() => setQuantity(Math.max(1, quantity - 1))}
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="px-2 min-w-[2rem] text-center">{quantity}</span>
          <button 
            className="px-2 py-1 hover:bg-gray-100"
            onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <Button 
          className="flex-1 bg-orange-600 hover:bg-orange-700"
          onClick={() => {
            onAddToCart(product, quantity);
            toast.success(`${product.name} ditambahkan ke keranjang!`);
          }}
          disabled={product.stock === 0}
        >
          <ShoppingCart className="w-4 h-4 mr-2" />
          Tambah
        </Button>
      </CardFooter>
    </Card>
  );
}

// Cart Item Card Component
function CartItemCard({ 
  item, 
  onUpdateQuantity, 
  onRemove 
}: { 
  item: CartItem; 
  onUpdateQuantity: (id: string, qty: number) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="flex gap-4 p-3 bg-gray-50 rounded-lg">
      <img 
        src={item.product.image} 
        alt={item.product.name} 
        className="w-20 h-20 object-cover rounded-md"
      />
      <div className="flex-1">
        <h4 className="font-semibold">{item.product.name}</h4>
        <p className="text-orange-600 font-medium">
          Rp {item.product.price.toLocaleString()}
        </p>
        <div className="flex items-center gap-2 mt-2">
          <div className="flex items-center border rounded-md bg-white">
            <button 
              className="px-2 py-1 hover:bg-gray-100"
              onClick={() => onUpdateQuantity(item.product.id, item.quantity - 1)}
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="px-2 text-sm">{item.quantity}</span>
            <button 
              className="px-2 py-1 hover:bg-gray-100"
              onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1)}
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
          <button 
            className="p-1 text-red-500 hover:bg-red-50 rounded"
            onClick={() => onRemove(item.product.id)}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="text-right">
        <p className="font-semibold">
          Rp {(item.product.price * item.quantity).toLocaleString()}
        </p>
      </div>
    </div>
  );
}

// Admin Login Component
function AdminLogin({ 
  loginKey, 
  setLoginKey, 
  onLogin, 
  onCancel 
}: { 
  loginKey: string;
  setLoginKey: (key: string) => void;
  onLogin: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mb-4">
            <User className="w-8 h-8 text-orange-600" />
          </div>
          <CardTitle>Admin Login</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="key">Masukkan Key Admin</Label>
            <Input
              id="key"
              type="password"
              value={loginKey}
              onChange={(e) => setLoginKey(e.target.value)}
              placeholder="Masukkan key..."
              onKeyDown={(e) => e.key === 'Enter' && onLogin()}
            />
          </div>
        </CardContent>
        <CardFooter className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onCancel}>
            Batal
          </Button>
          <Button className="flex-1 bg-orange-600 hover:bg-orange-700" onClick={onLogin}>
            Login
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

// Admin Panel Component
function AdminPanel({
  products,
  setProducts,
  orders,
  setOrders,
  homeContent,
  setHomeContent,
  onLogout,
}: {
  products: Product[];
  setProducts: (products: Product[] | ((prev: Product[]) => Product[])) => void;
  orders: Order[];
  setOrders: (orders: Order[] | ((prev: Order[]) => Order[])) => void;
  homeContent: HomeContent;
  setHomeContent: (content: HomeContent) => void;
  onLogout: () => void;
}) {
  const [activeTab, setActiveTab] = useState('products');

  return (
    <div className="min-h-[calc(100vh-64px)] bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Admin Panel</h1>
          <Button variant="outline" onClick={onLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="products">
              <Package className="w-4 h-4 mr-2" />
              Produk
            </TabsTrigger>
            <TabsTrigger value="orders">
              <ClipboardList className="w-4 h-4 mr-2" />
              Pesanan
            </TabsTrigger>
            <TabsTrigger value="content">
              <Home className="w-4 h-4 mr-2" />
              Konten
            </TabsTrigger>
          </TabsList>

          <TabsContent value="products" className="mt-6">
            <ProductManager products={products} setProducts={setProducts} />
          </TabsContent>

          <TabsContent value="orders" className="mt-6">
            <OrderManager orders={orders} setOrders={setOrders} />
          </TabsContent>

          <TabsContent value="content" className="mt-6">
            <ContentManager content={homeContent} setContent={setHomeContent} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// Product Manager Component
function ProductManager({
  products,
  setProducts,
}: {
  products: Product[];
  setProducts: (products: Product[] | ((prev: Product[]) => Product[])) => void;
}) {
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [imagePreview, setImagePreview] = useState('');

  const emptyProduct: Product = {
    id: '',
    name: '',
    description: '',
    price: 0,
    stock: 0,
    image: '',
    category: 'Makanan',
    createdAt: '',
  };

  const handleSave = () => {
    if (!editingProduct) return;

    if (!editingProduct.name || !editingProduct.description) {
      toast.error('Nama dan deskripsi wajib diisi!');
      return;
    }

    if (editingProduct.id) {
      // Update existing
      setProducts(prev =>
        prev.map(p => (p.id === editingProduct.id ? editingProduct : p))
      );
      toast.success('Produk berhasil diupdate!');
    } else {
      // Create new
      const newProduct = {
        ...editingProduct,
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
      };
      setProducts(prev => [...prev, newProduct]);
      toast.success('Produk berhasil ditambahkan!');
    }

    setIsDialogOpen(false);
    setEditingProduct(null);
    setImagePreview('');
  };

  const handleDelete = (id: string) => {
    if (confirm('Yakin ingin menghapus produk ini?')) {
      setProducts(prev => prev.filter(p => p.id !== id));
      toast.success('Produk berhasil dihapus!');
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setImagePreview(result);
        if (editingProduct) {
          setEditingProduct({ ...editingProduct, image: result });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Kelola Produk</h2>
        <Button
          onClick={() => {
            setEditingProduct({ ...emptyProduct });
            setImagePreview('');
            setIsDialogOpen(true);
          }}
        >
          <Plus className="w-4 h-4 mr-2" />
          Tambah Produk
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => (
          <Card key={product.id}>
            <div className="aspect-video overflow-hidden">
              <img 
                src={product.image} 
                alt={product.name} 
                className="w-full h-full object-cover"
              />
            </div>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">{product.name}</CardTitle>
              <Badge>{product.category}</Badge>
            </CardHeader>
            <CardContent className="pb-2">
              <p className="text-sm text-gray-600 line-clamp-2">{product.description}</p>
              <p className="text-lg font-bold text-orange-600 mt-2">
                Rp {product.price.toLocaleString()}
              </p>
              <p className="text-sm text-gray-500">Stok: {product.stock}</p>
            </CardContent>
            <CardFooter className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setEditingProduct(product);
                  setImagePreview(product.image);
                  setIsDialogOpen(true);
                }}
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleDelete(product.id)}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingProduct?.id ? 'Edit Produk' : 'Tambah Produk'}
            </DialogTitle>
          </DialogHeader>

          {editingProduct && (
            <div className="space-y-4 my-4">
              <div>
                <Label>Gambar Produk</Label>
                <div className="mt-2">
                  {(imagePreview || editingProduct.image) && (
                    <img 
                      src={imagePreview || editingProduct.image} 
                      alt="Preview" 
                      className="w-full h-48 object-cover rounded-lg mb-2"
                    />
                  )}
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="name">Nama Produk *</Label>
                <Input
                  id="name"
                  value={editingProduct.name}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, name: e.target.value })
                  }
                />
              </div>

              <div>
                <Label htmlFor="category">Kategori</Label>
                <Input
                  id="category"
                  value={editingProduct.category}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, category: e.target.value })
                  }
                />
              </div>

              <div>
                <Label htmlFor="description">Deskripsi *</Label>
                <Textarea
                  id="description"
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="price">Harga (Rp)</Label>
                  <Input
                    id="price"
                    type="number"
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        price: parseInt(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="stock">Stok</Label>
                  <Input
                    id="stock"
                    type="number"
                    value={editingProduct.stock}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        stock: parseInt(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Batal
            </Button>
            <Button className="bg-orange-600 hover:bg-orange-700" onClick={handleSave}>
              <Save className="w-4 h-4 mr-2" />
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Order Manager Component
function OrderManager({
  orders,
  setOrders,
}: {
  orders: Order[];
  setOrders: (orders: Order[] | ((prev: Order[]) => Order[])) => void;
}) {
  const updateOrderStatus = (orderId: string, status: Order['status']) => {
    setOrders(prev =>
      prev.map(order => (order.id === orderId ? { ...order, status } : order))
    );
    toast.success('Status pesanan diupdate!');
  };

  const getStatusBadge = (status: Order['status']) => {
    const colors = {
      pending: 'bg-yellow-500',
      processing: 'bg-blue-500',
      completed: 'bg-green-500',
      cancelled: 'bg-red-500',
    };
    const labels = {
      pending: 'Menunggu',
      processing: 'Diproses',
      completed: 'Selesai',
      cancelled: 'Dibatalkan',
    };
    return (
      <Badge className={colors[status]}>
        {labels[status]}
      </Badge>
    );
  };

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Daftar Pesanan</h2>

      {orders.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg">
          <ClipboardList className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500">Belum ada pesanan</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{order.customerName}</CardTitle>
                    <p className="text-sm text-gray-500">
                      {new Date(order.createdAt).toLocaleString('id-ID')}
                    </p>
                  </div>
                  {getStatusBadge(order.status)}
                </div>
              </CardHeader>
              <CardContent className="pb-2">
                <div className="space-y-2">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span>
                        {item.product.name} x {item.quantity}
                      </span>
                      <span>
                        Rp {(item.product.price * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
                {order.notes && (
                  <p className="text-sm text-gray-600 mt-2">
                    <span className="font-semibold">Catatan:</span> {order.notes}
                  </p>
                )}
                <Separator className="my-2" />
                <div className="flex justify-between font-bold">
                  <span>Total</span>
                  <span className="text-orange-600">
                    Rp {order.totalAmount.toLocaleString()}
                  </span>
                </div>
              </CardContent>
              <CardFooter className="flex gap-2">
                {order.status === 'pending' && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateOrderStatus(order.id, 'processing')}
                    >
                      Proses
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => updateOrderStatus(order.id, 'cancelled')}
                    >
                      Batalkan
                    </Button>
                  </>
                )}
                {order.status === 'processing' && (
                  <Button
                    size="sm"
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => updateOrderStatus(order.id, 'completed')}
                  >
                    Selesai
                  </Button>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// Content Manager Component
function ContentManager({
  content,
  setContent,
}: {
  content: HomeContent;
  setContent: (content: HomeContent) => void;
}) {
  const [editedContent, setEditedContent] = useState<HomeContent>(content);
  const [heroPreview, setHeroPreview] = useState(content.heroImage);
  const [aboutPreview, setAboutPreview] = useState(content.aboutImage);

  const handleSave = () => {
    setContent(editedContent);
    toast.success('Konten berhasil disimpan!');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'hero' | 'about') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        if (type === 'hero') {
          setHeroPreview(result);
          setEditedContent({ ...editedContent, heroImage: result });
        } else {
          setAboutPreview(result);
          setEditedContent({ ...editedContent, aboutImage: result });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Edit Konten Homepage</h2>
        <Button className="bg-orange-600 hover:bg-orange-700" onClick={handleSave}>
          <Save className="w-4 h-4 mr-2" />
          Simpan Perubahan
        </Button>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Hero Section</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Gambar Hero</Label>
              <img 
                src={heroPreview} 
                alt="Hero" 
                className="w-full h-48 object-cover rounded-lg mt-2 mb-2"
              />
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageUpload(e, 'hero')}
              />
            </div>
            <div>
              <Label>Judul</Label>
              <Input
                value={editedContent.title}
                onChange={(e) =>
                  setEditedContent({ ...editedContent, title: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Subjudul</Label>
              <Input
                value={editedContent.subtitle}
                onChange={(e) =>
                  setEditedContent({ ...editedContent, subtitle: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Deskripsi</Label>
              <Textarea
                value={editedContent.description}
                onChange={(e) =>
                  setEditedContent({ ...editedContent, description: e.target.value })
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>About Section</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Gambar About</Label>
              <img 
                src={aboutPreview} 
                alt="About" 
                className="w-full h-48 object-cover rounded-lg mt-2 mb-2"
              />
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageUpload(e, 'about')}
              />
            </div>
            <div>
              <Label>Judul</Label>
              <Input
                value={editedContent.aboutTitle}
                onChange={(e) =>
                  setEditedContent({ ...editedContent, aboutTitle: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Deskripsi</Label>
              <Textarea
                value={editedContent.aboutDescription}
                onChange={(e) =>
                  setEditedContent({ ...editedContent, aboutDescription: e.target.value })
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Kontak</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Nomor WhatsApp</Label>
              <Input
                value={editedContent.contactWhatsApp}
                onChange={(e) =>
                  setEditedContent({ ...editedContent, contactWhatsApp: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Alamat</Label>
              <Textarea
                value={editedContent.contactAddress}
                onChange={(e) =>
                  setEditedContent({ ...editedContent, contactAddress: e.target.value })
                }
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default App;
