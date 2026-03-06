<?php
// admin.php - API Admin Dashboard

require_once 'config.php';

$database = new Database();
$db = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true);
$action = isset($_GET['action']) ? $_GET['action'] : '';

// Check if admin for all actions
$tokenData = validateToken();
$checkQuery = "SELECT role FROM users WHERE id = :id";
$checkStmt = $db->prepare($checkQuery);
$checkStmt->bindParam(':id', $tokenData['user_id']);
$checkStmt->execute();
$user = $checkStmt->fetch(PDO::FETCH_ASSOC);

if ($user['role'] !== 'admin') {
    sendResponse('error', 'Akses ditolak - Admin only', null, 403);
}

switch ($method) {
    case 'GET':
        switch ($action) {
            case 'dashboard':
                getDashboardData($db);
                break;
            case 'income':
                getIncomeReport($db);
                break;
            case 'logs':
                getAdminLogs($db);
                break;
            case 'stats':
                getStats($db);
                break;
            case 'online-users':
                getOnlineUsers($db);
                break;
            default:
                sendResponse('error', 'Action tidak valid', null, 400);
        }
        break;
    default:
        sendResponse('error', 'Method tidak diizinkan', null, 405);
}

// Get Dashboard Data
function getDashboardData($db) {
    $data = [];

    // Total users
    $usersQuery = "SELECT COUNT(*) as total FROM users WHERE role = 'pembeli'";
    $usersStmt = $db->prepare($usersQuery);
    $usersStmt->execute();
    $data['total_users'] = intval($usersStmt->fetch(PDO::FETCH_ASSOC)['total']);

    // Active users (online)
    $onlineQuery = "SELECT COUNT(*) as total FROM users WHERE is_online = 1";
    $onlineStmt = $db->prepare($onlineQuery);
    $onlineStmt->execute();
    $data['online_users'] = intval($onlineStmt->fetch(PDO::FETCH_ASSOC)['total']);

    // Total products
    $productsQuery = "SELECT COUNT(*) as total FROM products WHERE is_active = 1";
    $productsStmt = $db->prepare($productsQuery);
    $productsStmt->execute();
    $data['total_products'] = intval($productsStmt->fetch(PDO::FETCH_ASSOC)['total']);

    // Total transactions
    $transactionsQuery = "SELECT COUNT(*) as total FROM transactions";
    $transactionsStmt = $db->prepare($transactionsQuery);
    $transactionsStmt->execute();
    $data['total_transactions'] = intval($transactionsStmt->fetch(PDO::FETCH_ASSOC)['total']);

    // Total income
    $incomeQuery = "SELECT SUM(amount) as total FROM income_records";
    $incomeStmt = $db->prepare($incomeQuery);
    $incomeStmt->execute();
    $data['total_income'] = floatval($incomeStmt->fetch(PDO::FETCH_ASSOC)['total'] ?? 0);

    // Pending topups
    $pendingTopupsQuery = "SELECT COUNT(*) as total FROM topup_requests WHERE status = 'pending'";
    $pendingTopupsStmt = $db->prepare($pendingTopupsQuery);
    $pendingTopupsStmt->execute();
    $data['pending_topups'] = intval($pendingTopupsStmt->fetch(PDO::FETCH_ASSOC)['total']);

    // Pending custom orders
    $pendingOrdersQuery = "SELECT COUNT(*) as total FROM custom_orders WHERE status = 'pending'";
    $pendingOrdersStmt = $db->prepare($pendingOrdersQuery);
    $pendingOrdersStmt->execute();
    $data['pending_custom_orders'] = intval($pendingOrdersStmt->fetch(PDO::FETCH_ASSOC)['total']);

    // Recent transactions
    $recentTransactionsQuery = "SELECT t.*, u.username, u.full_name 
                               FROM transactions t 
                               JOIN users u ON t.user_id = u.id 
                               ORDER BY t.created_at DESC LIMIT 5";
    $recentTransactionsStmt = $db->prepare($recentTransactionsQuery);
    $recentTransactionsStmt->execute();
    $data['recent_transactions'] = $recentTransactionsStmt->fetchAll(PDO::FETCH_ASSOC);

    // Recent topups
    $recentTopupsQuery = "SELECT t.*, u.username, u.full_name 
                         FROM topup_requests t 
                         JOIN users u ON t.user_id = u.id 
                         ORDER BY t.created_at DESC LIMIT 5";
    $recentTopupsStmt = $db->prepare($recentTopupsQuery);
    $recentTopupsStmt->execute();
    $data['recent_topups'] = $recentTopupsStmt->fetchAll(PDO::FETCH_ASSOC);

    // Recent users
    $recentUsersQuery = "SELECT id, username, full_name, email, is_online, created_at 
                        FROM users WHERE role = 'pembeli' 
                        ORDER BY created_at DESC LIMIT 5";
    $recentUsersStmt = $db->prepare($recentUsersQuery);
    $recentUsersStmt->execute();
    $data['recent_users'] = $recentUsersStmt->fetchAll(PDO::FETCH_ASSOC);

    sendResponse('success', 'Data dashboard ditemukan', $data);
}

// Get Income Report
function getIncomeReport($db) {
    $period = isset($_GET['period']) ? $_GET['period'] : 'monthly';
    $startDate = isset($_GET['start_date']) ? $_GET['start_date'] : null;
    $endDate = isset($_GET['end_date']) ? $_GET['end_date'] : null;

    $query = "SELECT * FROM income_records WHERE 1=1";
    $params = [];

    if ($startDate) {
        $query .= " AND created_at >= :start_date";
        $params[':start_date'] = $startDate;
    }
    if ($endDate) {
        $query .= " AND created_at <= :end_date";
        $params[':end_date'] = $endDate . ' 23:59:59';
    }

    $query .= " ORDER BY created_at DESC";

    $stmt = $db->prepare($query);
    foreach ($params as $key => $value) {
        $stmt->bindValue($key, $value);
    }
    $stmt->execute();

    $records = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($records as &$record) {
        $record['amount'] = floatval($record['amount']);
    }

    // Calculate totals by type
    $totals = [
        'product_sale' => 0,
        'topup' => 0,
        'custom_order' => 0,
        'total' => 0
    ];

    foreach ($records as $record) {
        $totals[$record['type']] += $record['amount'];
        $totals['total'] += $record['amount'];
    }

    sendResponse('success', 'Laporan penghasilan ditemukan', [
        'records' => $records,
        'totals' => $totals
    ]);
}

// Get Admin Logs
function getAdminLogs($db) {
    $page = isset($_GET['page']) ? intval($_GET['page']) : 1;
    $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 20;
    $offset = ($page - 1) * $limit;

    $query = "SELECT al.*, u.username as admin_username, u.full_name as admin_full_name 
              FROM admin_logs al 
              JOIN users u ON al.admin_id = u.id 
              ORDER BY al.created_at DESC LIMIT :limit OFFSET :offset";

    $stmt = $db->prepare($query);
    $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();

    $logs = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Get total count
    $countQuery = "SELECT COUNT(*) as total FROM admin_logs";
    $countStmt = $db->prepare($countQuery);
    $countStmt->execute();
    $total = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];

    sendResponse('success', 'Admin logs ditemukan', [
        'logs' => $logs,
        'pagination' => [
            'page' => $page,
            'limit' => $limit,
            'total' => intval($total),
            'total_pages' => ceil($total / $limit)
        ]
    ]);
}

// Get Statistics
function getStats($db) {
    $type = isset($_GET['type']) ? $_GET['type'] : 'daily';
    
    $data = [];

    switch ($type) {
        case 'daily':
            // Last 7 days
            for ($i = 6; $i >= 0; $i--) {
                $date = date('Y-m-d', strtotime("-$i days"));
                
                $query = "SELECT 
                         COUNT(*) as transactions,
                         SUM(total_amount) as revenue
                         FROM transactions 
                         WHERE DATE(created_at) = :date";
                $stmt = $db->prepare($query);
                $stmt->bindParam(':date', $date);
                $stmt->execute();
                $result = $stmt->fetch(PDO::FETCH_ASSOC);

                $data[] = [
                    'date' => $date,
                    'transactions' => intval($result['transactions']),
                    'revenue' => floatval($result['revenue'] ?? 0)
                ];
            }
            break;

        case 'monthly':
            // Last 6 months
            for ($i = 5; $i >= 0; $i--) {
                $month = date('Y-m', strtotime("-$i months"));
                
                $query = "SELECT 
                         COUNT(*) as transactions,
                         SUM(total_amount) as revenue
                         FROM transactions 
                         WHERE DATE_FORMAT(created_at, '%Y-%m') = :month";
                $stmt = $db->prepare($query);
                $stmt->bindParam(':month', $month);
                $stmt->execute();
                $result = $stmt->fetch(PDO::FETCH_ASSOC);

                $data[] = [
                    'month' => $month,
                    'transactions' => intval($result['transactions']),
                    'revenue' => floatval($result['revenue'] ?? 0)
                ];
            }
            break;

        case 'yearly':
            // Last 5 years
            for ($i = 4; $i >= 0; $i--) {
                $year = date('Y', strtotime("-$i years"));
                
                $query = "SELECT 
                         COUNT(*) as transactions,
                         SUM(total_amount) as revenue
                         FROM transactions 
                         WHERE YEAR(created_at) = :year";
                $stmt = $db->prepare($query);
                $stmt->bindParam(':year', $year);
                $stmt->execute();
                $result = $stmt->fetch(PDO::FETCH_ASSOC);

                $data[] = [
                    'year' => $year,
                    'transactions' => intval($result['transactions']),
                    'revenue' => floatval($result['revenue'] ?? 0)
                ];
            }
            break;
    }

    sendResponse('success', 'Statistik ditemukan', $data);
}

// Get Online Users
function getOnlineUsers($db) {
    $query = "SELECT id, username, full_name, email, is_online, last_active, created_at 
              FROM users WHERE is_online = 1 OR last_active >= DATE_SUB(NOW(), INTERVAL 5 MINUTE)
              ORDER BY last_active DESC";

    $stmt = $db->prepare($query);
    $stmt->execute();

    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

    sendResponse('success', 'Users online ditemukan', $users);
}
?>
