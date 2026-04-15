<?php

error_reporting(E_ALL);
ini_set('display_errors', 1);
die(json_encode(['test' => 'file_updated', 'time' => time()]));
/* ═══════════════════════════════════════════════════════
   ExamPortal — api/auth.php
   POST /api/auth.php?action=login
   POST /api/auth.php?action=logout
   GET  /api/auth.php?action=me
═══════════════════════════════════════════════════════ */


require_once __DIR__ . '/../includes/bootstrap.php';

$action = param('action', $_GET['action'] ?? '');

switch ($action) {

    /* ── LOGIN ─────────────────────────────────────── */
    case 'login': {
        $username = str(param('username', ''));
        $password = param('password', '');
        $role     = str(param('role', ''));
        $dept     = str(param('dept', ''));

        if (!$username || !$password) jsonErr('Username and password are required');
        if (!$role)                   jsonErr('Role is required');

        $stmt = db()->prepare(
            'SELECT id, username, password, full_name, role, dept, is_active
             FROM users
             WHERE username = :u AND role = :r
             LIMIT 1'
        );
        $stmt->execute([':u' => $username, ':r' => $role]);
        $user = $stmt->fetch();

        if (!$user || !$user['is_active']) jsonErr('Invalid credentials', 401);
        if (!password_verify($password, $user['password'])) jsonErr('Invalid credentials', 401);

        // For department role, validate dept selection
        if ($role === 'department') {
            if (!$dept) jsonErr('Department selection required');
            if ($user['dept'] !== 'ALL' && $user['dept'] !== $dept) {
                jsonErr('You are not assigned to that department', 403);
            }
        }

        // Regenerate session ID to prevent fixation
        session_regenerate_id(true);

        $_SESSION['user'] = [
            'id'        => $user['id'],
            'username'  => $user['username'],
            'full_name' => $user['full_name'],
            'role'      => $user['role'],
            'dept'      => $role === 'department' ? $dept : ($user['dept'] ?? ''),
        ];

        jsonOk(['user' => $_SESSION['user']]);
    }

    /* ── LOGOUT ────────────────────────────────────── */
    case 'logout': {
        $_SESSION = [];
        session_destroy();
        jsonOk(['message' => 'Logged out']);
    }

    /* ── CURRENT USER ──────────────────────────────── */
case 'me': {
    if (empty($_SESSION['user'])) jsonOk(['user' => null]);
    jsonOk(['user' => $_SESSION['user']]);
}

    /* ── CHANGE PASSWORD ───────────────────────────── */
    case 'change_password': {
        $user    = requireLogin();
        $b       = body();
        $current = $b['current_password'] ?? '';
        $new     = $b['new_password']     ?? '';

        if (strlen($new) < 8) jsonErr('New password must be at least 8 characters');

        $row = db()->prepare('SELECT password FROM users WHERE id = :id');
        $row->execute([':id' => $user['id']]);
        $row = $row->fetch();

        if (!$row || !password_verify($current, $row['password'])) jsonErr('Current password is incorrect');

        $hash = password_hash($new, PASSWORD_BCRYPT, ['cost' => 12]);
        db()->prepare('UPDATE users SET password = :p WHERE id = :id')
            ->execute([':p' => $hash, ':id' => $user['id']]);

        jsonOk(['message' => 'Password updated']);
    }

    default:
        jsonErr('Unknown action', 404);
}
