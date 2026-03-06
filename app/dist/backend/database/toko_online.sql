-- Database: toko_online
-- Struktur lengkap untuk website toko online

CREATE DATABASE IF NOT EXISTS toko_online CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE toko_online;

-- Tabel Users (Pembeli & Admin)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    role ENUM('pembeli', 'admin') DEFAULT 'pembeli',
    saldo DECIMAL(15, 2) DEFAULT 0.00,
    profile_image VARCHAR(255),
    is_online TINYINT(1) DEFAULT 0,
    last_active TIMESTAMP NULL,
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabel Kategori Produk
CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    image VARCHAR(255),
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel Produk
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price DECIMAL(15, 2) NOT NULL,
    stock INT DEFAULT 0,
    image VARCHAR(255),
    images JSON,
    is_active TINYINT(1) DEFAULT 1,
    is_featured TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- Tabel Topup Saldo
CREATE TABLE topup_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    payment_method ENUM('qris', 'transfer', 'cash') DEFAULT 'qris',
    proof_image VARCHAR(255),
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    admin_note TEXT,
    processed_by INT,
    processed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (processed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Tabel Transaksi
CREATE TABLE transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_amount DECIMAL(15, 2) NOT NULL,
    status ENUM('pending', 'paid', 'processing', 'shipped', 'completed', 'cancelled') DEFAULT 'pending',
    payment_method VARCHAR(50),
    shipping_address TEXT,
    shipping_cost DECIMAL(10, 2) DEFAULT 0,
    tracking_number VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Tabel Detail Transaksi
CREATE TABLE transaction_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    price DECIMAL(15, 2) NOT NULL,
    subtotal DECIMAL(15, 2) NOT NULL,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Tabel Custom Order Project
CREATE TABLE custom_orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    project_type VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    budget DECIMAL(15, 2),
    deadline DATE,
    status ENUM('pending', 'discussing', 'approved', 'in_progress', 'completed', 'cancelled') DEFAULT 'pending',
    admin_response TEXT,
    estimated_price DECIMAL(15, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Tabel Chat
CREATE TABLE chat_rooms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user1_id INT NOT NULL,
    user2_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_chat (LEAST(user1_id, user2_id), GREATEST(user1_id, user2_id))
);

CREATE TABLE chat_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    room_id INT NOT NULL,
    sender_id INT NOT NULL,
    message TEXT NOT NULL,
    is_read TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (room_id) REFERENCES chat_rooms(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Tabel Admin Log (untuk tracking aktivitas admin)
CREATE TABLE admin_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT NOT NULL,
    action VARCHAR(100) NOT NULL,
    details TEXT,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Tabel Penghasilan (Income Report)
CREATE TABLE income_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_id INT,
    topup_id INT,
    custom_order_id INT,
    type ENUM('product_sale', 'topup', 'custom_order') NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL,
    FOREIGN KEY (topup_id) REFERENCES topup_requests(id) ON DELETE SET NULL,
    FOREIGN KEY (custom_order_id) REFERENCES custom_orders(id) ON DELETE SET NULL
);

-- Insert data admin default (key: 1821)
-- Password: password
INSERT INTO users (username, email, password, full_name, role, is_active) VALUES 
('raizen', 'raizen@tokoonline.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Raizen Admin', 'admin', 1);

-- Insert kategori default
INSERT INTO categories (name, description) VALUES
('Elektronik', 'Produk elektronik dan gadget'),
('Fashion', 'Pakaian dan aksesoris fashion'),
('Makanan', 'Makanan dan minuman'),
('Kecantikan', 'Produk kecantikan dan perawatan'),
('Rumah Tangga', 'Peralatan rumah tangga'),
('Lainnya', 'Produk lainnya');

-- Insert produk contoh
INSERT INTO products (category_id, name, description, price, stock, image, is_active, is_featured) VALUES
(1, 'Smartphone Android', 'Smartphone terbaru dengan fitur canggih', 2500000, 10, 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=500', 1, 1),
(1, 'Laptop Gaming', 'Laptop gaming performa tinggi', 8500000, 5, 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=500', 1, 1),
(2, 'Kaos Polos Premium', 'Kaos polos bahan katun premium', 85000, 50, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500', 1, 0),
(3, 'Kopi Arabika', 'Kopi arabika asli Indonesia', 75000, 30, 'https://images.unsplash.com/photo-1497935586351-b67a49e012bf?w=500', 1, 0),
(4, 'Skincare Set', 'Paket skincare lengkap', 350000, 15, 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500', 1, 1);
