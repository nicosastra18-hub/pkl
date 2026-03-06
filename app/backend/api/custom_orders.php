<?php
// custom_orders.php - API Custom Order Project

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
                getCustomOrders($db);
                break;
            case 'detail':
                getCustomOrderDetail($db);
                break;
            case 'all':
                getAllCustomOrders($db);
                break;
            default:
                sendResponse('error', 'Action tidak valid', null, 400);
        }
        break;
    case 'POST':
        switch ($action) {
            case 'create':
                createCustomOrder($db, $input);
                break;
            default:
                sendResponse('error', 'Action tidak valid', null, 400);
        }
        break;
    case 'PUT':
        switch ($action) {
            case 'update':
                updateCustomOrder($db, $input);
                break;
            case 'respond':
                respondToOrder($db, $input);
                break;
            default:
                sendResponse('error', 'Action tidak valid', null, 400);
        }
        break;
    default:
        sendResponse('error', 'Method tidak diizinkan', null, 405);
}

// Create Custom Order
function createCustomOrder($db, $input) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    if (!isset($input['project_type']) || !isset($input['description'])) {
        sendResponse('error', 'Tipe project dan deskripsi diperlukan', null, 400);
    }

    $projectType = htmlspecialchars(strip_tags($input['project_type']));
    $description = htmlspecialchars(strip_tags($input['description']));
    $budget = isset($input['budget']) ? floatval($input['budget']) : null;
    $deadline = isset($input['deadline']) ? $input['deadline'] : null;

    $query = "INSERT INTO custom_orders (user_id, project_type, description, budget, deadline, status) 
              VALUES (:user_id, :project_type, :description, :budget, :deadline, 'pending')";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->bindParam(':project_type', $projectType);
    $stmt->bindParam(':description', $description);
    $stmt->bindParam(':budget', $budget);
    $stmt->bindParam(':deadline', $deadline);

    if ($stmt->execute()) {
        $orderId = $db->lastInsertId();
        
        sendResponse('success', 'Permintaan custom order berhasil dibuat', [
            'order_id' => $orderId,
            'status' => 'pending'
        ]);
    } else {
        sendResponse('error', 'Gagal membuat custom order', null, 500);
    }
}

// Get User Custom Orders
function getCustomOrders($db) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    $page = isset($_GET['page']) ? intval($_GET['page']) : 1;
    $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 20;
    $offset = ($page - 1) * $limit;

    $query = "SELECT * FROM custom_orders WHERE user_id = :user_id ORDER BY created_at DESC LIMIT :limit OFFSET :offset";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();

    $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($orders as &$order) {
        $order['budget'] = $order['budget'] ? floatval($order['budget']) : null;
        $order['estimated_price'] = $order['estimated_price'] ? floatval($order['estimated_price']) : null;
    }

    // Get total count
    $countQuery = "SELECT COUNT(*) as total FROM custom_orders WHERE user_id = :user_id";
    $countStmt = $db->prepare($countQuery);
    $countStmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $countStmt->execute();
    $total = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];

    sendResponse('success', 'Data custom order ditemukan', [
        'orders' => $orders,
        'pagination' => [
            'page' => $page,
            'limit' => $limit,
            'total' => intval($total),
            'total_pages' => ceil($total / $limit)
        ]
    ]);
}

// Get Custom Order Detail
function getCustomOrderDetail($db) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];
    
    // Check if admin
    $checkQuery = "SELECT role FROM users WHERE id = :id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $userId);
    $checkStmt->execute();
    $user = $checkStmt->fetch(PDO::FETCH_ASSOC);
    $isAdmin = ($user['role'] === 'admin');

    $orderId = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    if (!$orderId) {
        sendResponse('error', 'ID order diperlukan', null, 400);
    }

    $query = "SELECT co.*, u.username, u.full_name, u.email, u.phone 
              FROM custom_orders co 
              JOIN users u ON co.user_id = u.id 
              WHERE co.id = :id";
    
    if (!$isAdmin) {
        $query .= " AND co.user_id = :user_id";
    }

    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $orderId, PDO::PARAM_INT);
    if (!$isAdmin) {
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    }
    $stmt->execute();

    if ($stmt->rowCount() === 0) {
        sendResponse('error', 'Custom order tidak ditemukan', null, 404);
    }

    $order = $stmt->fetch(PDO::FETCH_ASSOC);
    $order['budget'] = $order['budget'] ? floatval($order['budget']) : null;
    $order['estimated_price'] = $order['estimated_price'] ? floatval($order['estimated_price']) : null;

    sendResponse('success', 'Detail custom order ditemukan', $order);
}

// Get All Custom Orders (Admin only)
function getAllCustomOrders($db) {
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

    $query = "SELECT co.*, u.username, u.full_name, u.email 
              FROM custom_orders co 
              JOIN users u ON co.user_id = u.id";
    
    $countQuery = "SELECT COUNT(*) as total FROM custom_orders";
    
    if ($status) {
        $query .= " WHERE co.status = :status";
        $countQuery .= " WHERE status = :status";
    }
    
    $query .= " ORDER BY co.created_at DESC LIMIT :limit OFFSET :offset";

    $stmt = $db->prepare($query);
    if ($status) {
        $stmt->bindParam(':status', $status);
    }
    $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();

    $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($orders as &$order) {
        $order['budget'] = $order['budget'] ? floatval($order['budget']) : null;
        $order['estimated_price'] = $order['estimated_price'] ? floatval($order['estimated_price']) : null;
    }

    // Get total count
    $countStmt = $db->prepare($countQuery);
    if ($status) {
        $countStmt->bindParam(':status', $status);
    }
    $countStmt->execute();
    $total = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];

    sendResponse('success', 'Data custom order ditemukan', [
        'orders' => $orders,
        'pagination' => [
            'page' => $page,
            'limit' => $limit,
            'total' => intval($total),
            'total_pages' => ceil($total / $limit)
        ]
    ]);
}

// Update Custom Order (User only - update their own order)
function updateCustomOrder($db, $input) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    if (!isset($input['order_id'])) {
        sendResponse('error', 'ID order diperlukan', null, 400);
    }

    $orderId = intval($input['order_id']);

    // Check if order belongs to user and is still pending
    $checkQuery = "SELECT * FROM custom_orders WHERE id = :id AND user_id = :user_id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $orderId, PDO::PARAM_INT);
    $checkStmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $checkStmt->execute();

    if ($checkStmt->rowCount() === 0) {
        sendResponse('error', 'Order tidak ditemukan', null, 404);
    }

    $order = $checkStmt->fetch(PDO::FETCH_ASSOC);

    if ($order['status'] !== 'pending') {
        sendResponse('error', 'Order sudah diproses dan tidak dapat diubah', null, 400);
    }

    $updates = [];
    $params = [':id' => $orderId];

    if (isset($input['project_type'])) {
        $updates[] = "project_type = :project_type";
        $params[':project_type'] = htmlspecialchars(strip_tags($input['project_type']));
    }
    if (isset($input['description'])) {
        $updates[] = "description = :description";
        $params[':description'] = htmlspecialchars(strip_tags($input['description']));
    }
    if (isset($input['budget'])) {
        $updates[] = "budget = :budget";
        $params[':budget'] = floatval($input['budget']);
    }
    if (isset($input['deadline'])) {
        $updates[] = "deadline = :deadline";
        $params[':deadline'] = $input['deadline'];
    }

    if (empty($updates)) {
        sendResponse('error', 'Tidak ada data yang diupdate', null, 400);
    }

    $query = "UPDATE custom_orders SET " . implode(', ', $updates) . " WHERE id = :id";
    $stmt = $db->prepare($query);
    
    foreach ($params as $key => $value) {
        $stmt->bindValue($key, $value);
    }

    if ($stmt->execute()) {
        sendResponse('success', 'Custom order berhasil diupdate');
    } else {
        sendResponse('error', 'Gagal mengupdate custom order', null, 500);
    }
}

// Respond to Custom Order (Admin only)
function respondToOrder($db, $input) {
    $tokenData = validateToken();
    $adminId = $tokenData['user_id'];
    
    // Check if admin
    $checkQuery = "SELECT role FROM users WHERE id = :id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $adminId);
    $checkStmt->execute();
    $user = $checkStmt->fetch(PDO::FETCH_ASSOC);

    if ($user['role'] !== 'admin') {
        sendResponse('error', 'Akses ditolak', null, 403);
    }

    if (!isset($input['order_id'])) {
        sendResponse('error', 'ID order diperlukan', null, 400);
    }

    $orderId = intval($input['order_id']);

    $updates = [];
    $params = [':id' => $orderId];

    if (isset($input['status'])) {
        $allowedStatuses = ['pending', 'discussing', 'approved', 'in_progress', 'completed', 'cancelled'];
        if (!in_array($input['status'], $allowedStatuses)) {
            sendResponse('error', 'Status tidak valid', null, 400);
        }
        $updates[] = "status = :status";
        $params[':status'] = $input['status'];
    }
    if (isset($input['admin_response'])) {
        $updates[] = "admin_response = :admin_response";
        $params[':admin_response'] = htmlspecialchars(strip_tags($input['admin_response']));
    }
    if (isset($input['estimated_price'])) {
        $updates[] = "estimated_price = :estimated_price";
        $params[':estimated_price'] = floatval($input['estimated_price']);
    }

    if (empty($updates)) {
        sendResponse('error', 'Tidak ada data yang diupdate', null, 400);
    }

    $query = "UPDATE custom_orders SET " . implode(', ', $updates) . " WHERE id = :id";
    $stmt = $db->prepare($query);
    
    foreach ($params as $key => $value) {
        $stmt->bindValue($key, $value);
    }

    if ($stmt->execute()) {
        // Log admin action
        $logQuery = "INSERT INTO admin_logs (admin_id, action, details, ip_address) 
                    VALUES (:admin_id, 'respond_custom_order', :details, :ip)";
        $logStmt = $db->prepare($logQuery);
        $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        $details = "Responded to custom order ID: $orderId";
        $logStmt->bindParam(':admin_id', $adminId, PDO::PARAM_INT);
        $logStmt->bindParam(':details', $details);
        $logStmt->bindParam(':ip', $ip);
        $logStmt->execute();

        sendResponse('success', 'Respon berhasil dikirim');
    } else {
        sendResponse('error', 'Gagal mengirim respon', null, 500);
    }
}
?>
