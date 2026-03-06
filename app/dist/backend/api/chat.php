<?php
// chat.php - API Chat

require_once 'config.php';

$database = new Database();
$db = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true);
$action = isset($_GET['action']) ? $_GET['action'] : '';

switch ($method) {
    case 'GET':
        switch ($action) {
            case 'rooms':
                getChatRooms($db);
                break;
            case 'messages':
                getMessages($db);
                break;
            case 'unread':
                getUnreadCount($db);
                break;
            case 'users':
                getChatableUsers($db);
                break;
            default:
                sendResponse('error', 'Action tidak valid', null, 400);
        }
        break;
    case 'POST':
        switch ($action) {
            case 'send':
                sendMessage($db, $input);
                break;
            case 'create-room':
                createChatRoom($db, $input);
                break;
            case 'read':
                markAsRead($db, $input);
                break;
            default:
                sendResponse('error', 'Action tidak valid', null, 400);
        }
        break;
    default:
        sendResponse('error', 'Method tidak diizinkan', null, 405);
}

// Get Chat Rooms
function getChatRooms($db) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    $query = "SELECT cr.*, 
              CASE 
                WHEN cr.user1_id = :user_id THEN u2.id 
                ELSE u1.id 
              END as other_user_id,
              CASE 
                WHEN cr.user1_id = :user_id THEN u2.username 
                ELSE u1.username 
              END as other_username,
              CASE 
                WHEN cr.user1_id = :user_id THEN u2.full_name 
                ELSE u1.full_name 
              END as other_full_name,
              CASE 
                WHEN cr.user1_id = :user_id THEN u2.is_online 
                ELSE u1.is_online 
              END as other_is_online,
              CASE 
                WHEN cr.user1_id = :user_id THEN u2.profile_image 
                ELSE u1.profile_image 
              END as other_profile_image,
              (SELECT COUNT(*) FROM chat_messages WHERE room_id = cr.id AND sender_id != :user_id AND is_read = 0) as unread_count,
              (SELECT message FROM chat_messages WHERE room_id = cr.id ORDER BY created_at DESC LIMIT 1) as last_message,
              (SELECT created_at FROM chat_messages WHERE room_id = cr.id ORDER BY created_at DESC LIMIT 1) as last_message_time
              FROM chat_rooms cr
              JOIN users u1 ON cr.user1_id = u1.id
              JOIN users u2 ON cr.user2_id = u2.id
              WHERE cr.user1_id = :user_id OR cr.user2_id = :user_id
              ORDER BY last_message_time DESC";

    $stmt = $db->prepare($query);
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();

    $rooms = $stmt->fetchAll(PDO::FETCH_ASSOC);

    sendResponse('success', 'Chat rooms ditemukan', $rooms);
}

// Get Messages
function getMessages($db) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    $roomId = isset($_GET['room_id']) ? intval($_GET['room_id']) : 0;
    $page = isset($_GET['page']) ? intval($_GET['page']) : 1;
    $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 50;
    $offset = ($page - 1) * $limit;

    if (!$roomId) {
        sendResponse('error', 'ID room diperlukan', null, 400);
    }

    // Verify user is in this room
    $checkQuery = "SELECT * FROM chat_rooms WHERE id = :room_id AND (user1_id = :user_id OR user2_id = :user_id)";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':room_id', $roomId, PDO::PARAM_INT);
    $checkStmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $checkStmt->execute();

    if ($checkStmt->rowCount() === 0) {
        sendResponse('error', 'Room tidak ditemukan atau akses ditolak', null, 403);
    }

    $room = $checkStmt->fetch(PDO::FETCH_ASSOC);
    $otherUserId = ($room['user1_id'] == $userId) ? $room['user2_id'] : $room['user1_id'];

    // Get other user info
    $userQuery = "SELECT id, username, full_name, is_online, profile_image, last_active FROM users WHERE id = :id";
    $userStmt = $db->prepare($userQuery);
    $userStmt->bindParam(':id', $otherUserId, PDO::PARAM_INT);
    $userStmt->execute();
    $otherUser = $userStmt->fetch(PDO::FETCH_ASSOC);

    // Get messages
    $query = "SELECT cm.*, u.username, u.full_name, u.profile_image 
              FROM chat_messages cm 
              JOIN users u ON cm.sender_id = u.id 
              WHERE cm.room_id = :room_id 
              ORDER BY cm.created_at DESC LIMIT :limit OFFSET :offset";

    $stmt = $db->prepare($query);
    $stmt->bindParam(':room_id', $roomId, PDO::PARAM_INT);
    $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();

    $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Mark messages as read
    $markReadQuery = "UPDATE chat_messages SET is_read = 1 WHERE room_id = :room_id AND sender_id != :user_id AND is_read = 0";
    $markReadStmt = $db->prepare($markReadQuery);
    $markReadStmt->bindParam(':room_id', $roomId, PDO::PARAM_INT);
    $markReadStmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $markReadStmt->execute();

    sendResponse('success', 'Pesan ditemukan', [
        'room' => $room,
        'other_user' => $otherUser,
        'messages' => array_reverse($messages)
    ]);
}

// Send Message
function sendMessage($db, $input) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    if (!isset($input['room_id']) || !isset($input['message'])) {
        sendResponse('error', 'ID room dan pesan diperlukan', null, 400);
    }

    $roomId = intval($input['room_id']);
    $message = htmlspecialchars(strip_tags($input['message']));

    if (empty(trim($message))) {
        sendResponse('error', 'Pesan tidak boleh kosong', null, 400);
    }

    // Verify user is in this room
    $checkQuery = "SELECT * FROM chat_rooms WHERE id = :room_id AND (user1_id = :user_id OR user2_id = :user_id)";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':room_id', $roomId, PDO::PARAM_INT);
    $checkStmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $checkStmt->execute();

    if ($checkStmt->rowCount() === 0) {
        sendResponse('error', 'Room tidak ditemukan atau akses ditolak', null, 403);
    }

    $query = "INSERT INTO chat_messages (room_id, sender_id, message) VALUES (:room_id, :sender_id, :message)";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':room_id', $roomId, PDO::PARAM_INT);
    $stmt->bindParam(':sender_id', $userId, PDO::PARAM_INT);
    $stmt->bindParam(':message', $message);

    if ($stmt->execute()) {
        $messageId = $db->lastInsertId();
        
        // Get the sent message
        $getQuery = "SELECT cm.*, u.username, u.full_name, u.profile_image 
                     FROM chat_messages cm 
                     JOIN users u ON cm.sender_id = u.id 
                     WHERE cm.id = :id";
        $getStmt = $db->prepare($getQuery);
        $getStmt->bindParam(':id', $messageId, PDO::PARAM_INT);
        $getStmt->execute();
        $sentMessage = $getStmt->fetch(PDO::FETCH_ASSOC);

        sendResponse('success', 'Pesan berhasil dikirim', $sentMessage);
    } else {
        sendResponse('error', 'Gagal mengirim pesan', null, 500);
    }
}

// Create Chat Room
function createChatRoom($db, $input) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    if (!isset($input['user_id'])) {
        sendResponse('error', 'ID user diperlukan', null, 400);
    }

    $otherUserId = intval($input['user_id']);

    if ($otherUserId === $userId) {
        sendResponse('error', 'Tidak dapat membuat chat dengan diri sendiri', null, 400);
    }

    // Check if other user exists
    $userQuery = "SELECT id FROM users WHERE id = :id";
    $userStmt = $db->prepare($userQuery);
    $userStmt->bindParam(':id', $otherUserId, PDO::PARAM_INT);
    $userStmt->execute();

    if ($userStmt->rowCount() === 0) {
        sendResponse('error', 'User tidak ditemukan', null, 404);
    }

    // Check if room already exists
    $checkQuery = "SELECT * FROM chat_rooms 
                   WHERE (user1_id = :user1 AND user2_id = :user2) 
                   OR (user1_id = :user2 AND user2_id = :user1)";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':user1', $userId, PDO::PARAM_INT);
    $checkStmt->bindParam(':user2', $otherUserId, PDO::PARAM_INT);
    $checkStmt->execute();

    if ($checkStmt->rowCount() > 0) {
        $room = $checkStmt->fetch(PDO::FETCH_ASSOC);
        sendResponse('success', 'Chat room sudah ada', ['room_id' => $room['id']]);
    }

    // Create new room
    $query = "INSERT INTO chat_rooms (user1_id, user2_id) VALUES (:user1_id, :user2_id)";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':user1_id', min($userId, $otherUserId), PDO::PARAM_INT);
    $stmt->bindParam(':user2_id', max($userId, $otherUserId), PDO::PARAM_INT);

    if ($stmt->execute()) {
        $roomId = $db->lastInsertId();
        sendResponse('success', 'Chat room berhasil dibuat', ['room_id' => $roomId]);
    } else {
        sendResponse('error', 'Gagal membuat chat room', null, 500);
    }
}

// Mark Messages as Read
function markAsRead($db, $input) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    if (!isset($input['room_id'])) {
        sendResponse('error', 'ID room diperlukan', null, 400);
    }

    $roomId = intval($input['room_id']);

    $query = "UPDATE chat_messages SET is_read = 1 WHERE room_id = :room_id AND sender_id != :user_id AND is_read = 0";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':room_id', $roomId, PDO::PARAM_INT);
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();

    sendResponse('success', 'Pesan ditandai sudah dibaca');
}

// Get Unread Count
function getUnreadCount($db) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    $query = "SELECT COUNT(*) as unread_count FROM chat_messages cm 
              JOIN chat_rooms cr ON cm.room_id = cr.id 
              WHERE (cr.user1_id = :user_id OR cr.user2_id = :user_id) 
              AND cm.sender_id != :user_id AND cm.is_read = 0";

    $stmt = $db->prepare($query);
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();

    $result = $stmt->fetch(PDO::FETCH_ASSOC);

    sendResponse('success', 'Unread count', ['unread_count' => intval($result['unread_count'])]);
}

// Get Chatable Users
function getChatableUsers($db) {
    $tokenData = validateToken();
    $userId = $tokenData['user_id'];

    // Check if admin
    $checkQuery = "SELECT role FROM users WHERE id = :id";
    $checkStmt = $db->prepare($checkQuery);
    $checkStmt->bindParam(':id', $userId);
    $checkStmt->execute();
    $user = $checkStmt->fetch(PDO::FETCH_ASSOC);
    $isAdmin = ($user['role'] === 'admin');

    if ($isAdmin) {
        // Admin can chat with all users
        $query = "SELECT id, username, full_name, is_online, profile_image, last_active 
                  FROM users WHERE id != :user_id AND is_active = 1 
                  ORDER BY is_online DESC, full_name";
        $stmt = $db->prepare($query);
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    } else {
        // Regular users can only chat with admin
        $query = "SELECT id, username, full_name, is_online, profile_image, last_active 
                  FROM users WHERE role = 'admin' AND is_active = 1 
                  ORDER BY is_online DESC, full_name";
        $stmt = $db->prepare($query);
    }

    $stmt->execute();
    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

    sendResponse('success', 'Users ditemukan', $users);
}
?>
