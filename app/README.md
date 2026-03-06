# Toko Online - Website E-Commerce Lengkap

Website toko online dengan fitur lengkap untuk pembeli dan admin.

## 🌐 Demo

**URL:** https://amjt5dabteefc.ok.kimi.link

## 🎯 Fitur Utama

### Untuk Pembeli:
- ✅ **Registrasi & Login** - Daftar akun baru atau login
- ✅ **Jelajahi Produk** - Lihat daftar produk dengan kategori
- ✅ **Keranjang Belanja** - Tambah produk ke keranjang
- ✅ **Checkout** - Bayar dengan saldo
- ✅ **Isi Saldo** - Topup saldo via QRIS atau tunai (konfirmasi admin)
- ✅ **Riwayat Transaksi** - Lihat history pembelian
- ✅ **Chat** - Chat dengan admin atau user lain
- ✅ **Custom Order** - Pesan project khusus

### Untuk Admin:
- ✅ **Login dengan Key** - Key: `02022025`
- ✅ **Dashboard** - Lihat statistik toko
- ✅ **Kelola Produk** - Tambah, edit, hapus produk
- ✅ **Kelola Kategori** - Atur kategori produk
- ✅ **Konfirmasi Topup** - Setujui/tolak permintaan topup
- ✅ **Kelola Transaksi** - Update status pesanan
- ✅ **Kelola Custom Order** - Respon order project
- ✅ **Lihat Users** - Monitor user online/offline
- ✅ **Laporan Penghasilan** - Tracking income

## 🛠️ Teknologi

### Frontend:
- React + TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- React Router

### Backend:
- PHP 7.4+
- MySQL/MariaDB
- REST API

## 📁 Struktur Folder

```
app/
├── backend/
│   ├── api/              # API endpoints
│   │   ├── auth.php      # Autentikasi
│   │   ├── products.php  # Produk
│   │   ├── topup.php     # Topup saldo
│   │   ├── transactions.php # Transaksi
│   │   ├── chat.php      # Chat
│   │   ├── custom_orders.php # Custom order
│   │   └── admin.php     # Admin dashboard
│   └── database/
│       └── toko_online.sql # Database schema
├── public/images/        # Static images
│   └── qris.jpg         # QRIS code
├── src/
│   ├── components/       # React components
│   ├── context/          # React context
│   ├── pages/            # Page components
│   ├── lib/              # Utilities
│   └── types/            # TypeScript types
└── dist/                 # Build output
```

## 🗄️ Database Setup

1. Buat database baru di phpMyAdmin: `toko_online`
2. Import file: `backend/database/toko_online.sql`
3. Update konfigurasi di `backend/api/config.php`:

```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'toko_online');
define('DB_USER', 'root');
define('DB_PASS', '');
```

## 👤 Default Accounts

### Admin:
- **Username:** admin
- **Email:** admin@tokoonline.com
- **Admin Key:** 02022025

## 💳 QRIS

File QRIS berada di: `public/images/qris.jpg`

Ganti file ini dengan QRIS code Anda sendiri.

## 🔧 API Endpoints

### Autentikasi
- `POST /backend/api/auth.php?action=register` - Register
- `POST /backend/api/auth.php?action=login` - Login pembeli
- `POST /backend/api/auth.php?action=admin-login` - Login admin
- `GET /backend/api/auth.php?action=profile` - Get profile

### Produk
- `GET /backend/api/products.php?action=list` - List produk
- `GET /backend/api/products.php?action=detail&id=1` - Detail produk
- `POST /backend/api/products.php?action=create` - Create produk (admin)
- `PUT /backend/api/products.php?action=update` - Update produk (admin)

### Topup
- `POST /backend/api/topup.php?action=request` - Request topup
- `GET /backend/api/topup.php?action=user` - List topup user
- `PUT /backend/api/topup.php?action=approve` - Approve topup (admin)
- `PUT /backend/api/topup.php?action=reject` - Reject topup (admin)

### Transaksi
- `POST /backend/api/transactions.php?action=create` - Create transaksi
- `GET /backend/api/transactions.php?action=list` - List transaksi user
- `PUT /backend/api/transactions.php?action=update-status` - Update status (admin)

### Chat
- `GET /backend/api/chat.php?action=rooms` - List chat rooms
- `GET /backend/api/chat.php?action=messages&room_id=1` - Get messages
- `POST /backend/api/chat.php?action=send` - Send message

### Admin
- `GET /backend/api/admin.php?action=dashboard` - Dashboard data
- `GET /backend/api/admin.php?action=income` - Income report

## 📝 Catatan

- Pastikan server PHP dan MySQL sudah running
- Untuk development, gunakan `npm run dev`
- Untuk production, build dengan `npm run build`

## 🚀 Deployment

1. Build project: `npm run build`
2. Upload folder `dist` ke server
3. Upload folder `backend` ke server
4. Setup database
5. Akses website melalui browser
