<?php
// ===== CORS FIX =====
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json");

// Handle preflight request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once 'config.php';

$database = new Database();
$db = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true);
$action = isset($_GET['action']) ? $_GET['action'] : '';

if (!$action) {
    sendResponse('error', 'Action diperlukan', null, 400);
}

switch ($action) {

    case 'register':
        if ($method === 'POST') {
            handleRegister($db, $input);
        } else {
            sendResponse('error', 'Gunakan method POST untuk register', null, 405);
        }
        break;

    case 'login':
        if ($method === 'POST') {
            handleLogin($db, $input);
        } else {
            sendResponse('error', 'Gunakan method POST untuk login', null, 405);
        }
        break;

    case 'logout':
        if ($method === 'POST') {
            handleLogout($db, $input);
        } else {
            sendResponse('error', 'Gunakan method POST untuk logout', null, 405);
        }
        break;

    case 'profile':
        if ($method === 'GET') {
            getProfile($db);
        } else {
            sendResponse('error', 'Gunakan method GET', null, 405);
        }
        break;

    case 'users':
        if ($method === 'GET') {
            getAllUsers($db);
        } else {
            sendResponse('error', 'Gunakan method GET', null, 405);
        }
        break;

    case 'update-profile':
        if ($method === 'PUT') {
            updateProfile($db, $input);
        } else {
            sendResponse('error', 'Gunakan method PUT', null, 405);
        }
        break;

    case 'update-status':
        if ($method === 'PUT') {
            updateUserStatus($db, $input);
        } else {
            sendResponse('error', 'Gunakan method PUT', null, 405);
        }
        break;

    case 'check-username':
        if ($method === 'POST') {
            checkUsername($db, $input);
        } else {
            sendResponse('error', 'Gunakan method POST', null, 405);
        }
        break;

    case 'check-email':
        if ($method === 'POST') {
            checkEmail($db, $input);
        } else {
            sendResponse('error', 'Gunakan method POST', null, 405);
        }
        break;

    case 'delete-user':
        if ($method === 'DELETE') {
            deleteUser($db);
        } else {
            sendResponse('error', 'Gunakan method DELETE', null, 405);
        }
        break;

    default:
        sendResponse('error', 'Action tidak valid', null, 400);
}

// Register Pembeli
function handleRegister($db, $input) {
    if (!isset($input['username']) || !isset($input['email']) || !isset($input['password']) || !isset($input['full_name'])) {
        sendResponse('error', 'Data tidak lengkap', null, 400);
    }

    $username = htmlspecialchars(strip_tags($input['username']));
    $email = htmlspecialchars(strip_tags($input['email']));
    $password = password_hash($input['password'], PASSWORD_BCRYPT);
    $full_name = htmlspecialchars(strip_tags($input['full_name']));
    $phone = isset($input['phone']) ? htmlspecialchars(strip_tags($input['phone'])) : null;
    $address = isset($input['address']) ? htmlspecialchars(strip_tags($input['address'])) : null;

    // Check if username exists
    $checkQuery = "SELECT id FROM users WHERE username = :username OR email = :email";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':username', $username);
    $checkStmt->bindParam(':email', $email);
    $checkStmt->execute();

    if ($checkStmt->rowCount() > 0) {
        sendResponse('error', 'Username atau email sudah terdaftar', null, 400);
    }

    // Insert new user
    $query = "INSERT INTO users (username, email, password, full_name, phone, address, role, saldo) 
              VALUES (:username, :email, :password, :full_name, :phone, :address, 'pembeli', 0.00)";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':username', $username);
    $stmt->bindParam(':email', $email);
    $stmt->bindParam(':password', $password);
    $stmt->bindParam(':full_name', $full_name);
    $stmt->bindParam(':phone', $phone);
    $stmt->bindParam(':address', $address);

    if ($stmt->execute()) {
        $userId = $db->lastInsertId();
        
        // Create token
        $token = base64_encode($userId . ':' . time());
        
        // Update online status
        updateOnlineStatus($userId, 1);
        
        sendResponse('success', 'Registrasi berhasil', [
            'token' => $token,
            'user' => [
                'id' => $userId,
                'username' => $username,
                'email' => $email,
                'full_name' => $full_name,
                'role' => 'pembeli',
                'saldo' => 0
            ]
        ]);
    } else {
        sendResponse('error', 'Registrasi gagal', null, 500);
    }
}

// Login (Gabungan User dan Admin)
function handleLogin($db, $input) {
    if (!isset($input['username']) || !isset($input['password'])) {
        sendResponse('error', 'Username dan password diperlukan', null, 400);
    }

    $username = $input['username'];
    $password = $input['password'];
    $adminKey = isset($input['admin_key']) ? $input['admin_key'] : null;

    $query = "SELECT * FROM users WHERE username = :username OR email = :username";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':username', $username);
    $stmt->execute();

    if ($stmt->rowCount() === 0) {
        sendResponse('error', 'Username atau password salah', null, 401);
    }

    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!password_verify($password, $user['password'])) {
        sendResponse('error', 'Username atau password salah', null, 401);
    }

    if (!$user['is_active']) {
        sendResponse('error', 'Akun Anda telah dinonaktifkan', null, 403);
    }

    // Jika user adalah admin, validasi admin key
    if ($user['role'] === 'admin') {
        if (!$adminKey) {
            sendResponse('error', 'Admin key diperlukan untuk login admin', null, 403);
        }
        if ($adminKey !== ADMIN_KEY) {
            sendResponse('error', 'Admin key tidak valid', null, 403);
        }
    }

    // Update online status
    updateOnlineStatus($user['id'], 1);

    // Create token
    $token = base64_encode($user['id'] . ':' . time());

    sendResponse('success', 'Login berhasil', [
        'token' => $token,
        'user' => [
            'id' => $user['id'],
            'username' => $user['username'],
            'email' => $user['email'],
            'full_name' => $user['full_name'],
            'role' => $user['role'],
            'saldo' => floatval($user['saldo']),
            'phone' => $user['phone'],
            'address' => $user['address'],
            'is_online' => 1
        ]
    ]);
}

// Logout
function handleLogout($db, $input) {
    $tokenData = validateToken();
    updateOnlineStatus($tokenData['user_id'], 0);
    sendResponse('success', 'Logout berhasil');
}

// Get Profile
function getProfile($db) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    $query = "SELECT id, username, email, full_name, phone, address, role, saldo, profile_image, is_online, last_active, created_at FROM users WHERE id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $userId);
    $stmt->execute();

    if ($stmt->rowCount() === 0) {
        sendResponse('error', 'User tidak ditemukan', null, 404);
    }

    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    $user['saldo'] = floatval($user['saldo']);
    
    // Update last active
    updateOnlineStatus($userId, 1);

    sendResponse('success', 'Profile ditemukan', $user);
}

// Update Profile
function updateProfile($db, $input) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    $allowedFields = ['full_name', 'phone', 'address', 'email'];
    $updates = [];
    $params = [':id' => $userId];

    foreach ($allowedFields as $field) {
        if (isset($input[$field])) {
            $updates[] = "$field = :$field";
            $params[":$field"] = htmlspecialchars(strip_tags($input[$field]));
        }
    }

    if (empty($updates)) {
        sendResponse('error', 'Tidak ada data yang diupdate', null, 400);
    }

    $query = "UPDATE users SET " . implode(', ', $updates) . " WHERE id = :id";
    $stmt = $db->prepare($query);
    
    foreach ($params as $key => $value) {
        $stmt->bindValue($key, $value);
    }

    if ($stmt->execute()) {
        sendResponse('success', 'Profile berhasil diupdate');
    } else {
        sendResponse('error', 'Gagal mengupdate profile', null, 500);
    }
}

// Get All Users (Admin only)
function getAllUsers($db) {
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

    $query = "SELECT id, username, email, full_name, phone, role, saldo, is_online, last_active, is_active, created_at FROM users ORDER BY created_at DESC";
    $stmt = $db->prepare($query);
    $stmt->execute();

    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($users as &$u) {
        $u['saldo'] = floatval($u['saldo']);
    }

    sendResponse('success', 'Data users ditemukan', $users);
}

// Update User Status (Admin only)
function updateUserStatus($db, $input) {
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

    if (!isset($input['user_id']) || !isset($input['is_active'])) {
        sendResponse('error', 'Data tidak lengkap', null, 400);
    }

    $query = "UPDATE users SET is_active = :is_active WHERE id = :user_id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':is_active', $input['is_active'], PDO::PARAM_INT);
    $stmt->bindParam(':user_id', $input['user_id'], PDO::PARAM_INT);

    if ($stmt->execute()) {
        sendResponse('success', 'Status user berhasil diupdate');
    } else {
        sendResponse('error', 'Gagal mengupdate status user', null, 500);
    }
}

// Check Username Availability
function checkUsername($db, $input) {
    if (!isset($input['username'])) {
        sendResponse('error', 'Username diperlukan', null, 400);
    }

    $query = "SELECT id FROM users WHERE username = :username";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':username', $input['username']);
    $stmt->execute();

    sendResponse('success', 'Check username', [
        'available' => $stmt->rowCount() === 0
    ]);
}

// Check Email Availability
function checkEmail($db, $input) {
    if (!isset($input['email'])) {
        sendResponse('error', 'Email diperlukan', null, 400);
    }

    $query = "SELECT id FROM users WHERE email = :email";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':email', $input['email']);
    $stmt->execute();

    sendResponse('success', 'Check email', [
        'available' => $stmt->rowCount() === 0
    ]);
}

// Delete User Permanen (Admin only)
function deleteUser($db) {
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

    // Get user_id from query params
    $userId = isset($_GET['user_id']) ? intval($_GET['user_id']) : 0;
    
    if (!$userId) {
        sendResponse('error', 'ID user diperlukan', null, 400);
    }

    // Prevent admin from deleting themselves
    if ($userId == $tokenData['user_id']) {
        sendResponse('error', 'Anda tidak dapat menghapus akun sendiri', null, 400);
    }

    // Check if user exists
    $checkUserQuery = "SELECT id, role FROM users WHERE id = :user_id";
    $checkUserStmt = $db->prepare($checkUserQuery);
    $checkUserStmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $checkUserStmt->execute();
    
    if ($checkUserStmt->rowCount() === 0) {
        sendResponse('error', 'User tidak ditemukan', null, 404);
    }

    $targetUser = $checkUserStmt->fetch(PDO::FETCH_ASSOC);
    
    // Prevent deleting other admins
    if ($targetUser['role'] === 'admin') {
        sendResponse('error', 'Tidak dapat menghapus user admin lain', null, 403);
    }

    try {
        $db->beginTransaction();

        // Delete related data first (to avoid foreign key constraints)
        // Delete chat messages
        $deleteMessages = "DELETE FROM chat_messages WHERE sender_id = :user_id";
        $stmt = $db->prepare($deleteMessages);
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();

        // Delete chat rooms
        $deleteRooms = "DELETE FROM chat_rooms WHERE user1_id = :user_id OR user2_id = :user_id";
        $stmt = $db->prepare($deleteRooms);
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();

        // Delete custom orders
        $deleteOrders = "DELETE FROM custom_orders WHERE user_id = :user_id";
        $stmt = $db->prepare($deleteOrders);
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();

        // Delete topup requests
        $deleteTopups = "DELETE FROM topup_requests WHERE user_id = :user_id";
        $stmt = $db->prepare($deleteTopups);
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();

        // Delete transaction items (first get transaction ids)
        $getTransactions = "SELECT id FROM transactions WHERE user_id = :user_id";
        $stmt = $db->prepare($getTransactions);
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();
        $transactions = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($transactions as $transaction) {
            $deleteItems = "DELETE FROM transaction_items WHERE transaction_id = :transaction_id";
            $stmt2 = $db->prepare($deleteItems);
            $stmt2->bindParam(':transaction_id', $transaction['id'], PDO::PARAM_INT);
            $stmt2->execute();
        }

        // Delete transactions
        $deleteTransactions = "DELETE FROM transactions WHERE user_id = :user_id";
        $stmt = $db->prepare($deleteTransactions);
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();

        // Finally delete the user
        $deleteUser = "DELETE FROM users WHERE id = :user_id";
        $stmt = $db->prepare($deleteUser);
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();

        $db->commit();

        // Log admin action
        $logQuery = "INSERT INTO admin_logs (admin_id, action, details, ip_address) 
                    VALUES (:admin_id, 'delete_user', :details, :ip)";
        $logStmt = $db->prepare($logQuery);
        $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        $details = "Deleted user ID: $userId";
        $logStmt->bindParam(':admin_id', $tokenData['user_id'], PDO::PARAM_INT);
        $logStmt->bindParam(':details', $details);
        $logStmt->bindParam(':ip', $ip);
        $logStmt->execute();

        sendResponse('success', 'User berhasil dihapus permanen');
    } catch (Exception $e) {
        $db->rollBack();
        sendResponse('error', 'Gagal menghapus user: ' . $e->getMessage(), null, 500);
    }
}
?>
