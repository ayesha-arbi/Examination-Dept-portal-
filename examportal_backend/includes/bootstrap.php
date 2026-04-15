<?php
/* ═══════════════════════════════════════════════════════
   ExamPortal — includes/bootstrap.php
   Shared bootstrap: PDO connection, helpers, CORS, auth
═══════════════════════════════════════════════════════ */

declare(strict_types=1);

require_once __DIR__ . '/../config/db.php';

/* ── SESSION ─────────────────────────────────────────── */
if (session_status() === PHP_SESSION_NONE) {
    ini_set('session.cookie_httponly', '1');
    ini_set('session.use_strict_mode', '1');
    if (ENV === 'production') {
        ini_set('session.cookie_secure', '1');
        ini_set('session.cookie_samesite', 'Strict');
    }
    session_start();
}

/* ── CORS ─────────────────────────────────────────────── */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = [APP_URL, 'http://localhost', 'http://127.0.0.1'];
if (in_array($origin, $allowed, true) || ENV === 'development') {
    header('Access-Control-Allow-Origin: ' . ($origin ?: '*'));
}
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

/* ── JSON output helper ──────────────────────────────── */
function jsonOut(mixed $data, int $code = 200): never {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function jsonErr(string $msg, int $code = 400): never {
    jsonOut(['success' => false, 'error' => $msg], $code);
}

function jsonOk(mixed $data = []): never {
    if (!is_array($data)) $data = ['data' => $data];
    jsonOut(array_merge(['success' => true], $data));
}

/* ── PDO singleton ───────────────────────────────────── */
function db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=%s',
            DB_HOST, DB_PORT, DB_NAME, DB_CHARSET);
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
    }
    return $pdo;
}

/* ── Auth guards ─────────────────────────────────────── */
function requireLogin(): array {
    if (empty($_SESSION['user'])) jsonErr('Not authenticated', 401);
    return $_SESSION['user'];
}

function requireRole(string ...$roles): array {
    $user = requireLogin();
    if (!in_array($user['role'], $roles, true)) jsonErr('Forbidden', 403);
    return $user;
}

/* ── Request body parser ─────────────────────────────── */
function body(): array {
    static $parsed = null;
    if ($parsed === null) {
        $raw    = file_get_contents('php://input');
        $parsed = json_decode($raw, true) ?? [];
        // also merge $_POST for form-encoded
        $parsed = array_merge($_POST, $parsed);
    }
    return $parsed;
}

function param(string $key, mixed $default = null): mixed {
    $b = body();
    return $b[$key] ?? $_GET[$key] ?? $default;
}

function required(string ...$keys): array {
    $b = body();
    $vals = [];
    foreach ($keys as $k) {
        if (!isset($b[$k]) || $b[$k] === '') jsonErr("Missing required field: $k");
        $vals[$k] = $b[$k];
    }
    return $vals;
}

/* ── Request ID generator ────────────────────────────── */
function generateRequestId(): string {
    $prefix = date('ymd');   // YYMMDD
    $pdo    = db();

    // Atomic increment inside a transaction
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare(
            'INSERT INTO request_serial (serial_date, last_num)
             VALUES (:d, 1)
             ON DUPLICATE KEY UPDATE last_num = last_num + 1'
        );
        $stmt->execute([':d' => $prefix]);

        $num = (int) $pdo->query(
            "SELECT last_num FROM request_serial WHERE serial_date = '$prefix'"
        )->fetchColumn();

        $pdo->commit();
        return $prefix . '/' . str_pad((string)$num, 3, '0', STR_PAD_LEFT);
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}

/* ── Sanitise helpers ────────────────────────────────── */
function str(string $v): string   { return trim(strip_tags($v)); }
function intval2(mixed $v, int $min = 0, int $max = PHP_INT_MAX): int {
    return max($min, min($max, (int)$v));
}
