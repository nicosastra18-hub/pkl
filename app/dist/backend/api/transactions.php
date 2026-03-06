<?php
// transactions.php - API Transaksi Pembelian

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
                getTransactions($db);
                break;
            case 'detail':
                getTransactionDetail($db);
                break;
            case 'all':
                getAllTransactions($db);
                break;
            default:
                sendResponse('error', 'Action tidak valid', null, 400);
        }
        break;
    case 'POST':
        switch ($action) {
            case 'create':
                createTransaction($db, $input);
                break;
            default:
                sendResponse('error', 'Action tidak valid', null, 400);
        }
        break;
    case 'PUT':
        switch ($action) {
            case 'update-status':
                updateTransactionStatus($db, $input);
                break;
            case 'add-tracking':
                addTrackingNumber($db, $input);
                break;
            default:
                sendResponse('error', 'Action tidak valid', null, 400);
        }
        break;
    default:
        sendResponse('error', 'Method tidak diizinkan', null, 405);
}

// Create Transaction
function createTransaction($db, $input) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    if (!isset($input['items']) || !is_array($input['items']) || empty($input['items'])) {
        sendResponse('error', 'Item pembelian diperlukan', null, 400);
    }

    $items = $input['items'];
    $shippingAddress = isset($input['shipping_address']) ? htmlspecialchars(strip_tags($input['shipping_address'])) : '';
    $shippingCost = isset($input['shipping_cost']) ? floatval($input['shipping_cost']) : 0;
    $notes = isset($input['notes']) ? htmlspecialchars(strip_tags($input['notes'])) : null;

    // Calculate total and validate stock
    $totalAmount = $shippingCost;
    $productIds = [];
    $productDetails = [];

    foreach ($items as $item) {
        if (!isset($item['product_id']) || !isset($item['quantity'])) {
            sendResponse('error', 'Data item tidak lengkap', null, 400);
        }

        $productId = intval($item['product_id']);
        $quantity = intval($item['quantity']);

        // Get product details
        $productQuery = "SELECT * FROM products WHERE id = :id AND is_active = 1";
        $productStmt = $db->prepare($productQuery);
        $productStmt->bindParam(':id', $productId, PDO::PARAM_INT);
        $productStmt->execute();

        if ($productStmt->rowCount() === 0) {
            sendResponse('error', 'Produk tidak ditemukan: ID ' . $productId, null, 404);
        }

        $product = $productStmt->fetch(PDO::FETCH_ASSOC);

        if ($product['stock'] < $quantity) {
            sendResponse('error', 'Stok tidak cukup untuk: ' . $product['name'], null, 400);
        }

        $subtotal = floatval($product['price']) * $quantity;
        $totalAmount += $subtotal;

        $productDetails[] = [
            'product_id' => $productId,
            'quantity' => $quantity,
            'price' => floatval($product['price']),
            'subtotal' => $subtotal,
            'name' => $product['name']
        ];
    }

    // Check user saldo
    $userQuery = "SELECT saldo FROM users WHERE id = :id";
    $userStmt = $db->prepare($userQuery);
    $userStmt->bindParam(':id', $userId, PDO::PARAM_INT);
    $userStmt->execute();
    $userData = $userStmt->fetch(PDO::FETCH_ASSOC);

    if (floatval($userData['saldo']) < $totalAmount) {
        sendResponse('error', 'Saldo tidak cukup. Saldo Anda: Rp ' . number_format($userData['saldo'], 0, ',', '.') . ', Total: Rp ' . number_format($totalAmount, 0, ',', '.'), null, 400);
    }

    try {
        $db->beginTransaction();

        // Create transaction
        $transactionQuery = "INSERT INTO transactions (user_id, total_amount, status, shipping_address, shipping_cost, notes) 
                            VALUES (:user_id, :total_amount, 'paid', :shipping_address, :shipping_cost, :notes)";
        $transactionStmt = $db->prepare($transactionQuery);
        $transactionStmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $transactionStmt->bindParam(':total_amount', $totalAmount);
        $transactionStmt->bindParam(':shipping_address', $shippingAddress);
        $transactionStmt->bindParam(':shipping_cost', $shippingCost);
        $transactionStmt->bindParam(':notes', $notes);
        $transactionStmt->execute();

        $transactionId = $db->lastInsertId();

        // Create transaction items and update stock
        foreach ($productDetails as $detail) {
            // Insert transaction item
            $itemQuery = "INSERT INTO transaction_items (transaction_id, product_id, quantity, price, subtotal) 
                         VALUES (:transaction_id, :product_id, :quantity, :price, :subtotal)";
            $itemStmt = $db->prepare($itemQuery);
            $itemStmt->bindParam(':transaction_id', $transactionId, PDO::PARAM_INT);
            $itemStmt->bindParam(':product_id', $detail['product_id'], PDO::PARAM_INT);
            $itemStmt->bindParam(':quantity', $detail['quantity'], PDO::PARAM_INT);
            $itemStmt->bindParam(':price', $detail['price']);
            $itemStmt->bindParam(':subtotal', $detail['subtotal']);
            $itemStmt->execute();

            // Update stock
            $stockQuery = "UPDATE products SET stock = stock - :quantity WHERE id = :id";
            $stockStmt = $db->prepare($stockQuery);
            $stockStmt->bindParam(':quantity', $detail['quantity'], PDO::PARAM_INT);
            $stockStmt->bindParam(':id', $detail['product_id'], PDO::PARAM_INT);
            $stockStmt->execute();
        }

        // Deduct user saldo
        $saldoQuery = "UPDATE users SET saldo = saldo - :amount WHERE id = :user_id";
        $saldoStmt = $db->prepare($saldoQuery);
        $saldoStmt->bindParam(':amount', $totalAmount);
        $saldoStmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $saldoStmt->execute();

        // Record income
        $incomeQuery = "INSERT INTO income_records (transaction_id, type, amount, description) 
                       VALUES (:transaction_id, 'product_sale', :amount, 'Penjualan produk')";
        $incomeStmt = $db->prepare($incomeQuery);
        $incomeStmt->bindParam(':transaction_id', $transactionId, PDO::PARAM_INT);
        $incomeStmt->bindParam(':amount', $totalAmount);
        $incomeStmt->execute();

        $db->commit();

        sendResponse('success', 'Transaksi berhasil dibuat', [
            'transaction_id' => $transactionId,
            'total_amount' => $totalAmount,
            'status' => 'paid'
        ]);

    } catch (Exception $e) {
        $db->rollBack();
        sendResponse('error', 'Gagal membuat transaksi: ' . $e->getMessage(), null, 500);
    }
}

// Get User Transactions
function getTransactions($db) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    $page = isset($_GET['page']) ? intval($_GET['page']) : 1;
    $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 20;
    $offset = ($page - 1) * $limit;

    $query = "SELECT t.*, 
              (SELECT COUNT(*) FROM transaction_items WHERE transaction_id = t.id) as item_count 
              FROM transactions t 
              WHERE t.user_id = :user_id 
              ORDER BY t.created_at DESC LIMIT :limit OFFSET :offset";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();

    $transactions = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($transactions as &$transaction) {
        $transaction['total_amount'] = floatval($transaction['total_amount']);
        $transaction['shipping_cost'] = floatval($transaction['shipping_cost']);
    }

    // Get total count
    $countQuery = "SELECT COUNT(*) as total FROM transactions WHERE user_id = :user_id";
    $countStmt = $db->prepare($countQuery);
    $countStmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $countStmt->execute();
    $total = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];

    sendResponse('success', 'Data transaksi ditemukan', [
        'transactions' => $transactions,
        'pagination' => [
            'page' => $page,
            'limit' => $limit,
            'total' => intval($total),
            'total_pages' => ceil($total / $limit)
        ]
    ]);
}

// Get Transaction Detail
function getTransactionDetail($db) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];
    
    // Check if admin
    $checkQuery = "SELECT role FROM users WHERE id = :id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $userId);
    $checkStmt->execute();
    $user = $checkStmt->fetch(PDO::FETCH_ASSOC);
    $isAdmin = ($user['role'] === 'admin');

    $transactionId = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    if (!$transactionId) {
        sendResponse('error', 'ID transaksi diperlukan', null, 400);
    }

    // Get transaction
    $query = "SELECT t.*, u.username, u.full_name, u.email, u.phone 
              FROM transactions t 
              JOIN users u ON t.user_id = u.id 
              WHERE t.id = :id";
    
    if (!$isAdmin) {
        $query .= " AND t.user_id = :user_id";
    }

    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $transactionId, PDO::PARAM_INT);
    if (!$isAdmin) {
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    }
    $stmt->execute();

    if ($stmt->rowCount() === 0) {
        sendResponse('error', 'Transaksi tidak ditemukan', null, 404);
    }

    $transaction = $stmt->fetch(PDO::FETCH_ASSOC);
    $transaction['total_amount'] = floatval($transaction['total_amount']);
    $transaction['shipping_cost'] = floatval($transaction['shipping_cost']);

    // Get transaction items
    $itemsQuery = "SELECT ti.*, p.name as product_name, p.image as product_image 
                   FROM transaction_items ti 
                   JOIN products p ON ti.product_id = p.id 
                   WHERE ti.transaction_id = :transaction_id";
    $itemsStmt = $db->prepare($itemsQuery);
    $itemsStmt->bindParam(':transaction_id', $transactionId, PDO::PARAM_INT);
    $itemsStmt->execute();

    $items = $itemsStmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($items as &$item) {
        $item['price'] = floatval($item['price']);
        $item['subtotal'] = floatval($item['subtotal']);
    }

    $transaction['items'] = $items;

    sendResponse('success', 'Detail transaksi ditemukan', $transaction);
}

// Get All Transactions (Admin only)
function getAllTransactions($db) {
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

    $status = isset($_GET['status']) ? $_GET['status'] : null;
    $page = isset($_GET['page']) ? intval($_GET['page']) : 1;
    $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 20;
    $offset = ($page - 1) * $limit;

    $query = "SELECT t.*, u.username, u.full_name, u.email,
              (SELECT COUNT(*) FROM transaction_items WHERE transaction_id = t.id) as item_count 
              FROM transactions t 
              JOIN users u ON t.user_id = u.id";
    
    $countQuery = "SELECT COUNT(*) as total FROM transactions";
    
    if ($status) {
        $query .= " WHERE t.status = :status";
        $countQuery .= " WHERE status = :status";
    }
    
    $query .= " ORDER BY t.created_at DESC LIMIT :limit OFFSET :offset";

    $stmt = $db->prepare($query);
    if ($status) {
        $stmt->bindParam(':status', $status);
    }
    $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();

    $transactions = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($transactions as &$transaction) {
        $transaction['total_amount'] = floatval($transaction['total_amount']);
        $transaction['shipping_cost'] = floatval($transaction['shipping_cost']);
    }

    // Get total count
    $countStmt = $db->prepare($countQuery);
    if ($status) {
        $countStmt->bindParam(':status', $status);
    }
    $countStmt->execute();
    $total = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];

    sendResponse('success', 'Data transaksi ditemukan', [
        'transactions' => $transactions,
        'pagination' => [
            'page' => $page,
            'limit' => $limit,
            'total' => intval($total),
            'total_pages' => ceil($total / $limit)
        ]
    ]);
}

// Update Transaction Status (Admin only)
function updateTransactionStatus($db, $input) {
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

    if (!isset($input['transaction_id']) || !isset($input['status'])) {
        sendResponse('error', 'ID transaksi dan status diperlukan', null, 400);
    }

    $transactionId = intval($input['transaction_id']);
    $status = $input['status'];
    $allowedStatuses = ['pending', 'paid', 'processing', 'shipped', 'completed', 'cancelled'];

    if (!in_array($status, $allowedStatuses)) {
        sendResponse('error', 'Status tidak valid', null, 400);
    }

    $query = "UPDATE transactions SET status = :status, updated_at = NOW() WHERE id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':status', $status);
    $stmt->bindParam(':id', $transactionId, PDO::PARAM_INT);

    if ($stmt->execute()) {
        // Log admin action
        $logQuery = "INSERT INTO admin_logs (admin_id, action, details, ip_address) 
                    VALUES (:admin_id, 'update_transaction_status', :details, :ip)";
        $logStmt = $db->prepare($logQuery);
        $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        $details = "Updated transaction ID: $transactionId to status: $status";
        $logStmt->bindParam(':admin_id', $tokenData['user_id'], PDO::PARAM_INT);
        $logStmt->bindParam(':details', $details);
        $logStmt->bindParam(':ip', $ip);
        $logStmt->execute();

        sendResponse('success', 'Status transaksi berhasil diupdate');
    } else {
        sendResponse('error', 'Gagal mengupdate status transaksi', null, 500);
    }
}

// Add Tracking Number (Admin only)
function addTrackingNumber($db, $input) {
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

    if (!isset($input['transaction_id']) || !isset($input['tracking_number'])) {
        sendResponse('error', 'ID transaksi dan nomor resi diperlukan', null, 400);
    }

    $transactionId = intval($input['transaction_id']);
    $trackingNumber = htmlspecialchars(strip_tags($input['tracking_number']));

    $query = "UPDATE transactions SET tracking_number = :tracking_number, status = 'shipped', updated_at = NOW() WHERE id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':tracking_number', $trackingNumber);
    $stmt->bindParam(':id', $transactionId, PDO::PARAM_INT);

    if ($stmt->execute()) {
        // Log admin action
        $logQuery = "INSERT INTO admin_logs (admin_id, action, details, ip_address) 
                    VALUES (:admin_id, 'add_tracking', :details, :ip)";
        $logStmt = $db->prepare($logQuery);
        $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        $details = "Added tracking number to transaction ID: $transactionId";
        $logStmt->bindParam(':admin_id', $tokenData['user_id'], PDO::PARAM_INT);
        $logStmt->bindParam(':details', $details);
        $logStmt->bindParam(':ip', $ip);
        $logStmt->execute();

        sendResponse('success', 'Nomor resi berhasil ditambahkan');
    } else {
        sendResponse('error', 'Gagal menambahkan nomor resi', null, 500);
    }
}
?>
