<?php
// topup.php - API Topup Saldo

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
                getTopupList($db);
                break;
            case 'user':
                getUserTopups($db);
                break;
            case 'pending':
                getPendingTopups($db);
                break;
            case 'detail':
                getTopupDetail($db);
                break;
            default:
                sendResponse('error', 'Action tidak valid', null, 400);
        }
        break;
    case 'POST':
        switch ($action) {
            case 'request':
                createTopupRequest($db, $input);
                break;
            case 'upload-proof':
                uploadProof($db, $input);
                break;
            default:
                sendResponse('error', 'Action tidak valid', null, 400);
        }
        break;
    case 'PUT':
        switch ($action) {
            case 'approve':
                approveTopup($db, $input);
                break;
            case 'reject':
                rejectTopup($db, $input);
                break;
            default:
                sendResponse('error', 'Action tidak valid', null, 400);
        }
        break;
    default:
        sendResponse('error', 'Method tidak diizinkan', null, 405);
}

// Create Topup Request
function createTopupRequest($db, $input) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    if (!isset($input['amount'])) {
        sendResponse('error', 'Jumlah topup diperlukan', null, 400);
    }

    $amount = floatval($input['amount']);
    $paymentMethod = isset($input['payment_method']) ? $input['payment_method'] : 'qris';

    if ($amount <= 0) {
        sendResponse('error', 'Jumlah topup harus lebih dari 0', null, 400);
    }

    $query = "INSERT INTO topup_requests (user_id, amount, payment_method, status) 
              VALUES (:user_id, :amount, :payment_method, 'pending')";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->bindParam(':amount', $amount);
    $stmt->bindParam(':payment_method', $paymentMethod);

    if ($stmt->execute()) {
        $topupId = $db->lastInsertId();
        
        sendResponse('success', 'Permintaan topup berhasil dibuat', [
            'topup_id' => $topupId,
            'amount' => $amount,
            'payment_method' => $paymentMethod,
            'status' => 'pending',
            'message' => 'Silakan upload bukti pembayaran QRIS atau tunggu konfirmasi admin untuk pembayaran tunai'
        ]);
    } else {
        sendResponse('error', 'Gagal membuat permintaan topup', null, 500);
    }
}

// Upload Payment Proof
function uploadProof($db, $input) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    if (!isset($input['topup_id']) || !isset($input['proof_image'])) {
        sendResponse('error', 'ID topup dan bukti pembayaran diperlukan', null, 400);
    }

    $topupId = intval($input['topup_id']);
    $proofImage = $input['proof_image'];

    // Verify topup belongs to user
    $checkQuery = "SELECT * FROM topup_requests WHERE id = :id AND user_id = :user_id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $topupId, PDO::PARAM_INT);
    $checkStmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $checkStmt->execute();

    if ($checkStmt->rowCount() === 0) {
        sendResponse('error', 'Topup tidak ditemukan', null, 404);
    }

    $topup = $checkStmt->fetch(PDO::FETCH_ASSOC);
    
    if ($topup['status'] !== 'pending') {
        sendResponse('error', 'Status topup sudah ' . $topup['status'], null, 400);
    }

    $query = "UPDATE topup_requests SET proof_image = :proof_image WHERE id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':proof_image', $proofImage);
    $stmt->bindParam(':id', $topupId, PDO::PARAM_INT);

    if ($stmt->execute()) {
        sendResponse('success', 'Bukti pembayaran berhasil diupload');
    } else {
        sendResponse('error', 'Gagal mengupload bukti pembayaran', null, 500);
    }
}

// Get User Topups
function getUserTopups($db) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    $page = isset($_GET['page']) ? intval($_GET['page']) : 1;
    $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 20;
    $offset = ($page - 1) * $limit;

    $query = "SELECT t.*, u.username, u.full_name 
              FROM topup_requests t 
              JOIN users u ON t.user_id = u.id 
              WHERE t.user_id = :user_id 
              ORDER BY t.created_at DESC LIMIT :limit OFFSET :offset";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();

    $topups = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($topups as &$topup) {
        $topup['amount'] = floatval($topup['amount']);
    }

    // Get total count
    $countQuery = "SELECT COUNT(*) as total FROM topup_requests WHERE user_id = :user_id";
    $countStmt = $db->prepare($countQuery);
    $countStmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $countStmt->execute();
    $total = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];

    sendResponse('success', 'Data topup ditemukan', [
        'topups' => $topups,
        'pagination' => [
            'page' => $page,
            'limit' => $limit,
            'total' => intval($total),
            'total_pages' => ceil($total / $limit)
        ]
    ]);
}

// Get Pending Topups (Admin only)
function getPendingTopups($db) {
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

    $page = isset($_GET['page']) ? intval($_GET['page']) : 1;
    $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 20;
    $offset = ($page - 1) * $limit;

    $query = "SELECT t.*, u.username, u.full_name, u.email 
              FROM topup_requests t 
              JOIN users u ON t.user_id = u.id 
              WHERE t.status = 'pending' 
              ORDER BY t.created_at DESC LIMIT :limit OFFSET :offset";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();

    $topups = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($topups as &$topup) {
        $topup['amount'] = floatval($topup['amount']);
    }

    // Get total count
    $countQuery = "SELECT COUNT(*) as total FROM topup_requests WHERE status = 'pending'";
    $countStmt = $db->prepare($countQuery);
    $countStmt->execute();
    $total = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];

    sendResponse('success', 'Data topup pending ditemukan', [
        'topups' => $topups,
        'pagination' => [
            'page' => $page,
            'limit' => $limit,
            'total' => intval($total),
            'total_pages' => ceil($total / $limit)
        ]
    ]);
}

// Get All Topups (Admin only)
function getTopupList($db) {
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
              a.username as processed_by_username 
              FROM topup_requests t 
              JOIN users u ON t.user_id = u.id 
              LEFT JOIN users a ON t.processed_by = a.id";
    
    $countQuery = "SELECT COUNT(*) as total FROM topup_requests";
    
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

    $topups = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($topups as &$topup) {
        $topup['amount'] = floatval($topup['amount']);
    }

    // Get total count
    $countStmt = $db->prepare($countQuery);
    if ($status) {
        $countStmt->bindParam(':status', $status);
    }
    $countStmt->execute();
    $total = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];

    sendResponse('success', 'Data topup ditemukan', [
        'topups' => $topups,
        'pagination' => [
            'page' => $page,
            'limit' => $limit,
            'total' => intval($total),
            'total_pages' => ceil($total / $limit)
        ]
    ]);
}

// Get Topup Detail
function getTopupDetail($db) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];
    
    // Check if admin
    $checkQuery = "SELECT role FROM users WHERE id = :id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $userId);
    $checkStmt->execute();
    $user = $checkStmt->fetch(PDO::FETCH_ASSOC);
    $isAdmin = ($user['role'] === 'admin');

    $topupId = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    if (!$topupId) {
        sendResponse('error', 'ID topup diperlukan', null, 400);
    }

    $query = "SELECT t.*, u.username, u.full_name, u.email, u.phone,
              a.username as processed_by_username 
              FROM topup_requests t 
              JOIN users u ON t.user_id = u.id 
              LEFT JOIN users a ON t.processed_by = a.id 
              WHERE t.id = :id";
    
    if (!$isAdmin) {
        $query .= " AND t.user_id = :user_id";
    }

    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $topupId, PDO::PARAM_INT);
    if (!$isAdmin) {
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    }
    $stmt->execute();

    if ($stmt->rowCount() === 0) {
        sendResponse('error', 'Topup tidak ditemukan', null, 404);
    }

    $topup = $stmt->fetch(PDO::FETCH_ASSOC);
    $topup['amount'] = floatval($topup['amount']);

    sendResponse('success', 'Detail topup ditemukan', $topup);
}

// Approve Topup (Admin only)
function approveTopup($db, $input) {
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

    if (!isset($input['topup_id'])) {
        sendResponse('error', 'ID topup diperlukan', null, 400);
    }

    $topupId = intval($input['topup_id']);
    $adminNote = isset($input['admin_note']) ? htmlspecialchars(strip_tags($input['admin_note'])) : null;

    // Get topup details
    $topupQuery = "SELECT * FROM topup_requests WHERE id = :id AND status = 'pending'";
    $topupStmt = $db->prepare($topupQuery);
    $topupStmt->bindParam(':id', $topupId, PDO::PARAM_INT);
    $topupStmt->execute();

    if ($topupStmt->rowCount() === 0) {
        sendResponse('error', 'Topup tidak ditemukan atau sudah diproses', null, 404);
    }

    $topup = $topupStmt->fetch(PDO::FETCH_ASSOC);
    $userId = $topup['user_id'];
    $amount = floatval($topup['amount']);

    try {
        $db->beginTransaction();

        // Update topup status
        $updateQuery = "UPDATE topup_requests 
                       SET status = 'approved', 
                           processed_by = :admin_id, 
                           processed_at = NOW(), 
                           admin_note = :admin_note 
                       WHERE id = :id";
        $updateStmt = $db->prepare($updateQuery);
        $updateStmt->bindParam(':admin_id', $adminId, PDO::PARAM_INT);
        $updateStmt->bindParam(':admin_note', $adminNote);
        $updateStmt->bindParam(':id', $topupId, PDO::PARAM_INT);
        $updateStmt->execute();

        // Add saldo to user
        $saldoQuery = "UPDATE users SET saldo = saldo + :amount WHERE id = :user_id";
        $saldoStmt = $db->prepare($saldoQuery);
        $saldoStmt->bindParam(':amount', $amount);
        $saldoStmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $saldoStmt->execute();

        // Record income
        $incomeQuery = "INSERT INTO income_records (topup_id, type, amount, description) 
                       VALUES (:topup_id, 'topup', :amount, 'Topup saldo user')";
        $incomeStmt = $db->prepare($incomeQuery);
        $incomeStmt->bindParam(':topup_id', $topupId, PDO::PARAM_INT);
        $incomeStmt->bindParam(':amount', $amount);
        $incomeStmt->execute();

        // Log admin action
        $logQuery = "INSERT INTO admin_logs (admin_id, action, details, ip_address) 
                    VALUES (:admin_id, 'approve_topup', :details, :ip)";
        $logStmt = $db->prepare($logQuery);
        $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        $details = "Approved topup ID: $topupId, Amount: $amount";
        $logStmt->bindParam(':admin_id', $adminId, PDO::PARAM_INT);
        $logStmt->bindParam(':details', $details);
        $logStmt->bindParam(':ip', $ip);
        $logStmt->execute();

        $db->commit();

        sendResponse('success', 'Topup berhasil disetujui', [
            'topup_id' => $topupId,
            'amount' => $amount,
            'user_id' => $userId
        ]);
    } catch (Exception $e) {
        $db->rollBack();
        sendResponse('error', 'Gagal menyetujui topup: ' . $e->getMessage(), null, 500);
    }
}

// Reject Topup (Admin only)
function rejectTopup($db, $input) {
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

    if (!isset($input['topup_id'])) {
        sendResponse('error', 'ID topup diperlukan', null, 400);
    }

    $topupId = intval($input['topup_id']);
    $adminNote = isset($input['admin_note']) ? htmlspecialchars(strip_tags($input['admin_note'])) : 'Ditolak oleh admin';

    // Get topup details
    $topupQuery = "SELECT * FROM topup_requests WHERE id = :id AND status = 'pending'";
    $topupStmt = $db->prepare($topupQuery);
    $topupStmt->bindParam(':id', $topupId, PDO::PARAM_INT);
    $topupStmt->execute();

    if ($topupStmt->rowCount() === 0) {
        sendResponse('error', 'Topup tidak ditemukan atau sudah diproses', null, 404);
    }

    $query = "UPDATE topup_requests 
              SET status = 'rejected', 
                  processed_by = :admin_id, 
                  processed_at = NOW(), 
                  admin_note = :admin_note 
              WHERE id = :id";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':admin_id', $adminId, PDO::PARAM_INT);
    $stmt->bindParam(':admin_note', $adminNote);
    $stmt->bindParam(':id', $topupId, PDO::PARAM_INT);

    if ($stmt->execute()) {
        // Log admin action
        $logQuery = "INSERT INTO admin_logs (admin_id, action, details, ip_address) 
                    VALUES (:admin_id, 'reject_topup', :details, :ip)";
        $logStmt = $db->prepare($logQuery);
        $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        $details = "Rejected topup ID: $topupId";
        $logStmt->bindParam(':admin_id', $adminId, PDO::PARAM_INT);
        $logStmt->bindParam(':details', $details);
        $logStmt->bindParam(':ip', $ip);
        $logStmt->execute();

        sendResponse('success', 'Topup berhasil ditolak');
    } else {
        sendResponse('error', 'Gagal menolak topup', null, 500);
    }
}
?>
