<?php
// products.php - API Produk

require_once 'config.php';

$database = new Database();
$db = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true);
$action = isset($_GET['action']) ? $_GET['action'] : '';

switch ($method) {
    case 'GET':
        switch ($action) {
            case 'list':
                getProducts($db);
                break;
            case 'detail':
                getProductDetail($db);
                break;
            case 'categories':
                getCategories($db);
                break;
            case 'featured':
                getFeaturedProducts($db);
                break;
            case 'search':
                searchProducts($db);
                break;
            default:
                getProducts($db);
        }
        break;
    case 'POST':
        switch ($action) {
            case 'create':
                createProduct($db, $input);
                break;
            case 'category':
                createCategory($db, $input);
                break;
            default:
                sendResponse('error', 'Action tidak valid', null, 400);
        }
        break;
    case 'PUT':
        switch ($action) {
            case 'update':
                updateProduct($db, $input);
                break;
            case 'category':
                updateCategory($db, $input);
                break;
            default:
                sendResponse('error', 'Action tidak valid', null, 400);
        }
        break;
    case 'DELETE':
        switch ($action) {
            case 'delete':
                deleteProduct($db);
                break;
            case 'delete-permanent':
                deleteProductPermanent($db);
                break;
            case 'category':
                deleteCategory($db);
                break;
            default:
                sendResponse('error', 'Action tidak valid', null, 400);
        }
        break;
    default:
        sendResponse('error', 'Method tidak diizinkan', null, 405);
}

// Get Products List
function getProducts($db) {
    $categoryId = isset($_GET['category']) ? $_GET['category'] : null;
    $page = isset($_GET['page']) ? intval($_GET['page']) : 1;
    $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 20;
    $offset = ($page - 1) * $limit;

    $query = "SELECT p.*, c.name as category_name 
              FROM products p 
              LEFT JOIN categories c ON p.category_id = c.id 
              WHERE p.is_active = 1";
    
    $countQuery = "SELECT COUNT(*) as total FROM products WHERE is_active = 1";
    
    if ($categoryId) {
        $query .= " AND p.category_id = :category_id";
        $countQuery .= " AND category_id = :category_id";
    }
    
    $query .= " ORDER BY p.created_at DESC LIMIT :limit OFFSET :offset";

    $stmt = $db->prepare($query);
    if ($categoryId) {
        $stmt->bindParam(':category_id', $categoryId, PDO::PARAM_INT);
    }
    $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();

    $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($products as &$product) {
        $product['price'] = floatval($product['price']);
        $product['images'] = json_decode($product['images'], true);
    }

    // Get total count
    $countStmt = $db->prepare($countQuery);
    if ($categoryId) {
        $countStmt->bindParam(':category_id', $categoryId, PDO::PARAM_INT);
    }
    $countStmt->execute();
    $total = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];

    sendResponse('success', 'Produk ditemukan', [
        'products' => $products,
        'pagination' => [
            'page' => $page,
            'limit' => $limit,
            'total' => intval($total),
            'total_pages' => ceil($total / $limit)
        ]
    ]);
}

// Get Product Detail
function getProductDetail($db) {
    $id = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    if (!$id) {
        sendResponse('error', 'ID produk diperlukan', null, 400);
    }

    $query = "SELECT p.*, c.name as category_name 
              FROM products p 
              LEFT JOIN categories c ON p.category_id = c.id 
              WHERE p.id = :id";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $id, PDO::PARAM_INT);
    $stmt->execute();

    if ($stmt->rowCount() === 0) {
        sendResponse('error', 'Produk tidak ditemukan', null, 404);
    }

    $product = $stmt->fetch(PDO::FETCH_ASSOC);
    $product['price'] = floatval($product['price']);
    $product['images'] = json_decode($product['images'], true);

    sendResponse('success', 'Detail produk ditemukan', $product);
}

// Get Featured Products
function getFeaturedProducts($db) {
    $query = "SELECT p.*, c.name as category_name 
              FROM products p 
              LEFT JOIN categories c ON p.category_id = c.id 
              WHERE p.is_active = 1 AND p.is_featured = 1 
              ORDER BY p.created_at DESC LIMIT 8";
    
    $stmt = $db->prepare($query);
    $stmt->execute();

    $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($products as &$product) {
        $product['price'] = floatval($product['price']);
        $product['images'] = json_decode($product['images'], true);
    }

    sendResponse('success', 'Produk unggulan ditemukan', $products);
}

// Search Products
function searchProducts($db) {
    $keyword = isset($_GET['q']) ? $_GET['q'] : '';
    $page = isset($_GET['page']) ? intval($_GET['page']) : 1;
    $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 20;
    $offset = ($page - 1) * $limit;

    if (empty($keyword)) {
        sendResponse('error', 'Kata kunci pencarian diperlukan', null, 400);
    }

    $searchTerm = "%$keyword%";
    
    $query = "SELECT p.*, c.name as category_name 
              FROM products p 
              LEFT JOIN categories c ON p.category_id = c.id 
              WHERE p.is_active = 1 AND (p.name LIKE :keyword OR p.description LIKE :keyword)
              ORDER BY p.created_at DESC LIMIT :limit OFFSET :offset";
    
    $countQuery = "SELECT COUNT(*) as total FROM products WHERE is_active = 1 AND (name LIKE :keyword OR description LIKE :keyword)";

    $stmt = $db->prepare($query);
    $stmt->bindParam(':keyword', $searchTerm);
    $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();

    $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($products as &$product) {
        $product['price'] = floatval($product['price']);
        $product['images'] = json_decode($product['images'], true);
    }

    // Get total count
    $countStmt = $db->prepare($countQuery);
    $countStmt->bindParam(':keyword', $searchTerm);
    $countStmt->execute();
    $total = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];

    sendResponse('success', 'Hasil pencarian', [
        'products' => $products,
        'keyword' => $keyword,
        'pagination' => [
            'page' => $page,
            'limit' => $limit,
            'total' => intval($total),
            'total_pages' => ceil($total / $limit)
        ]
    ]);
}

// Create Product (Admin only)
function createProduct($db, $input) {
    $tokenData = validateToken();
    
    // Check if admin
    $checkQuery = "SELECT role FROM users WHERE id = :id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $tokenData['user_id']);
    $checkStmt->execute();
    $user = $checkStmt->fetch(PDO::FETCH_ASSOC);

    if ($user['role'] !== 'admin') {
        sendResponse('error', 'Akses ditolak', null, 403);
    }

    if (!isset($input['name']) || !isset($input['price'])) {
        sendResponse('error', 'Nama dan harga produk diperlukan', null, 400);
    }

    $name = htmlspecialchars(strip_tags($input['name']));
    $description = isset($input['description']) ? htmlspecialchars(strip_tags($input['description'])) : '';
    $price = floatval($input['price']);
    $stock = isset($input['stock']) ? intval($input['stock']) : 0;
    $categoryId = isset($input['category_id']) ? intval($input['category_id']) : null;
    $image = isset($input['image']) ? $input['image'] : null;
    $images = isset($input['images']) ? json_encode($input['images']) : null;
    $isFeatured = isset($input['is_featured']) ? intval($input['is_featured']) : 0;

    $query = "INSERT INTO products (category_id, name, description, price, stock, image, images, is_featured) 
              VALUES (:category_id, :name, :description, :price, :stock, :image, :images, :is_featured)";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':category_id', $categoryId, PDO::PARAM_INT);
    $stmt->bindParam(':name', $name);
    $stmt->bindParam(':description', $description);
    $stmt->bindParam(':price', $price);
    $stmt->bindParam(':stock', $stock, PDO::PARAM_INT);
    $stmt->bindParam(':image', $image);
    $stmt->bindParam(':images', $images);
    $stmt->bindParam(':is_featured', $isFeatured, PDO::PARAM_INT);

    if ($stmt->execute()) {
        $productId = $db->lastInsertId();
        
        // Log admin action
        logAdminAction($db, $tokenData['user_id'], 'create_product', "Created product: $name");
        
        sendResponse('success', 'Produk berhasil dibuat', ['product_id' => $productId]);
    } else {
        sendResponse('error', 'Gagal membuat produk', null, 500);
    }
}

// Update Product (Admin only)
function updateProduct($db, $input) {
    $tokenData = validateToken();
    
    // Check if admin
    $checkQuery = "SELECT role FROM users WHERE id = :id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $tokenData['user_id']);
    $checkStmt->execute();
    $user = $checkStmt->fetch(PDO::FETCH_ASSOC);

    if ($user['role'] !== 'admin') {
        sendResponse('error', 'Akses ditolak', null, 403);
    }

    if (!isset($input['id'])) {
        sendResponse('error', 'ID produk diperlukan', null, 400);
    }

    $productId = intval($input['id']);
    $updates = [];
    $params = [':id' => $productId];

    $allowedFields = ['name', 'description', 'price', 'stock', 'category_id', 'image', 'is_active', 'is_featured'];
    
    foreach ($allowedFields as $field) {
        if (isset($input[$field])) {
            if ($field === 'price') {
                $updates[] = "$field = :$field";
                $params[":$field"] = floatval($input[$field]);
            } elseif (in_array($field, ['stock', 'category_id', 'is_active', 'is_featured'])) {
                $updates[] = "$field = :$field";
                $params[":$field"] = intval($input[$field]);
            } elseif ($field === 'images') {
                $updates[] = "$field = :$field";
                $params[":$field"] = json_encode($input[$field]);
            } else {
                $updates[] = "$field = :$field";
                $params[":$field"] = htmlspecialchars(strip_tags($input[$field]));
            }
        }
    }

    if (empty($updates)) {
        sendResponse('error', 'Tidak ada data yang diupdate', null, 400);
    }

    $query = "UPDATE products SET " . implode(', ', $updates) . " WHERE id = :id";
    $stmt = $db->prepare($query);
    
    foreach ($params as $key => $value) {
        $stmt->bindValue($key, $value);
    }

    if ($stmt->execute()) {
        // Log admin action
        logAdminAction($db, $tokenData['user_id'], 'update_product', "Updated product ID: $productId");
        
        sendResponse('success', 'Produk berhasil diupdate');
    } else {
        sendResponse('error', 'Gagal mengupdate produk', null, 500);
    }
}

// Delete Product (Admin only)
function deleteProduct($db) {
    $tokenData = validateToken();
    
    // Check if admin
    $checkQuery = "SELECT role FROM users WHERE id = :id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $tokenData['user_id']);
    $checkStmt->execute();
    $user = $checkStmt->fetch(PDO::FETCH_ASSOC);

    if ($user['role'] !== 'admin') {
        sendResponse('error', 'Akses ditolak', null, 403);
    }

    $id = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    if (!$id) {
        sendResponse('error', 'ID produk diperlukan', null, 400);
    }

    // Soft delete - just set is_active to 0
    $query = "UPDATE products SET is_active = 0 WHERE id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $id, PDO::PARAM_INT);

    if ($stmt->execute()) {
        // Log admin action
        logAdminAction($db, $tokenData['user_id'], 'delete_product', "Deleted product ID: $id");
        
        sendResponse('success', 'Produk berhasil dihapus');
    } else {
        sendResponse('error', 'Gagal menghapus produk', null, 500);
    }
}

// Delete Product Permanen (Admin only)
function deleteProductPermanent($db) {
    $tokenData = validateToken();
    
    // Check if admin
    $checkQuery = "SELECT role FROM users WHERE id = :id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $tokenData['user_id']);
    $checkStmt->execute();
    $user = $checkStmt->fetch(PDO::FETCH_ASSOC);

    if ($user['role'] !== 'admin') {
        sendResponse('error', 'Akses ditolak', null, 403);
    }

    $id = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    if (!$id) {
        sendResponse('error', 'ID produk diperlukan', null, 400);
    }

    // Check if product exists
    $checkProduct = "SELECT id FROM products WHERE id = :id";
    $checkStmt = $db->prepare($checkProduct);
    $checkStmt->bindParam(':id', $id, PDO::PARAM_INT);
    $checkStmt->execute();
    
    if ($checkStmt->rowCount() === 0) {
        sendResponse('error', 'Produk tidak ditemukan', null, 404);
    }

    try {
        $db->beginTransaction();

        // Delete from transaction_items first (set product_id to null or delete)
        $deleteItems = "DELETE FROM transaction_items WHERE product_id = :id";
        $stmt = $db->prepare($deleteItems);
        $stmt->bindParam(':id', $id, PDO::PARAM_INT);
        $stmt->execute();

        // Delete the product
        $query = "DELETE FROM products WHERE id = :id";
        $stmt = $db->prepare($query);
        $stmt->bindParam(':id', $id, PDO::PARAM_INT);
        $stmt->execute();

        $db->commit();

        // Log admin action
        logAdminAction($db, $tokenData['user_id'], 'delete_product_permanent', "Permanently deleted product ID: $id");
        
        sendResponse('success', 'Produk berhasil dihapus permanen');
    } catch (Exception $e) {
        $db->rollBack();
        sendResponse('error', 'Gagal menghapus produk: ' . $e->getMessage(), null, 500);
    }
}

// Get Categories
function getCategories($db) {
    $query = "SELECT * FROM categories WHERE is_active = 1 ORDER BY name";
    $stmt = $db->prepare($query);
    $stmt->execute();

    $categories = $stmt->fetchAll(PDO::FETCH_ASSOC);

    sendResponse('success', 'Kategori ditemukan', $categories);
}

// Create Category (Admin only)
function createCategory($db, $input) {
    $tokenData = validateToken();
    
    // Check if admin
    $checkQuery = "SELECT role FROM users WHERE id = :id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $tokenData['user_id']);
    $checkStmt->execute();
    $user = $checkStmt->fetch(PDO::FETCH_ASSOC);

    if ($user['role'] !== 'admin') {
        sendResponse('error', 'Akses ditolak', null, 403);
    }

    if (!isset($input['name'])) {
        sendResponse('error', 'Nama kategori diperlukan', null, 400);
    }

    $name = htmlspecialchars(strip_tags($input['name']));
    $description = isset($input['description']) ? htmlspecialchars(strip_tags($input['description'])) : '';
    $image = isset($input['image']) ? $input['image'] : null;

    $query = "INSERT INTO categories (name, description, image) VALUES (:name, :description, :image)";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':name', $name);
    $stmt->bindParam(':description', $description);
    $stmt->bindParam(':image', $image);

    if ($stmt->execute()) {
        sendResponse('success', 'Kategori berhasil dibuat');
    } else {
        sendResponse('error', 'Gagal membuat kategori', null, 500);
    }
}

// Update Category (Admin only)
function updateCategory($db, $input) {
    $tokenData = validateToken();
    
    // Check if admin
    $checkQuery = "SELECT role FROM users WHERE id = :id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $tokenData['user_id']);
    $checkStmt->execute();
    $user = $checkStmt->fetch(PDO::FETCH_ASSOC);

    if ($user['role'] !== 'admin') {
        sendResponse('error', 'Akses ditolak', null, 403);
    }

    if (!isset($input['id'])) {
        sendResponse('error', 'ID kategori diperlukan', null, 400);
    }

    $categoryId = intval($input['id']);
    $updates = [];
    $params = [':id' => $categoryId];

    if (isset($input['name'])) {
        $updates[] = "name = :name";
        $params[':name'] = htmlspecialchars(strip_tags($input['name']));
    }
    if (isset($input['description'])) {
        $updates[] = "description = :description";
        $params[':description'] = htmlspecialchars(strip_tags($input['description']));
    }
    if (isset($input['image'])) {
        $updates[] = "image = :image";
        $params[':image'] = $input['image'];
    }
    if (isset($input['is_active'])) {
        $updates[] = "is_active = :is_active";
        $params[':is_active'] = intval($input['is_active']);
    }

    if (empty($updates)) {
        sendResponse('error', 'Tidak ada data yang diupdate', null, 400);
    }

    $query = "UPDATE categories SET " . implode(', ', $updates) . " WHERE id = :id";
    $stmt = $db->prepare($query);
    
    foreach ($params as $key => $value) {
        $stmt->bindValue($key, $value);
    }

    if ($stmt->execute()) {
        sendResponse('success', 'Kategori berhasil diupdate');
    } else {
        sendResponse('error', 'Gagal mengupdate kategori', null, 500);
    }
}

// Delete Category (Admin only)
function deleteCategory($db) {
    $tokenData = validateToken();
    
    // Check if admin
    $checkQuery = "SELECT role FROM users WHERE id = :id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $tokenData['user_id']);
    $checkStmt->execute();
    $user = $checkStmt->fetch(PDO::FETCH_ASSOC);

    if ($user['role'] !== 'admin') {
        sendResponse('error', 'Akses ditolak', null, 403);
    }

    $id = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    if (!$id) {
        sendResponse('error', 'ID kategori diperlukan', null, 400);
    }

    // Check if category has products
    $checkQuery = "SELECT COUNT(*) as count FROM products WHERE category_id = :id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $id, PDO::PARAM_INT);
    $checkStmt->execute();
    $result = $checkStmt->fetch(PDO::FETCH_ASSOC);

    if ($result['count'] > 0) {
        sendResponse('error', 'Kategori masih memiliki produk', null, 400);
    }

    $query = "DELETE FROM categories WHERE id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $id, PDO::PARAM_INT);

    if ($stmt->execute()) {
        sendResponse('success', 'Kategori berhasil dihapus');
    } else {
        sendResponse('error', 'Gagal menghapus kategori', null, 500);
    }
}

// Helper function to log admin actions
function logAdminAction($db, $adminId, $action, $details) {
    $query = "INSERT INTO admin_logs (admin_id, action, details, ip_address) VALUES (:admin_id, :action, :details, :ip)";
    $stmt = $db->prepare($query);
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $stmt->bindParam(':admin_id', $adminId, PDO::PARAM_INT);
    $stmt->bindParam(':action', $action);
    $stmt->bindParam(':details', $details);
    $stmt->bindParam(':ip', $ip);
    $stmt->execute();
}
?>
