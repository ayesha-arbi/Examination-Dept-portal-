<?php
/* ═══════════════════════════════════════════════════════
   ExamPortal — api/users.php
   Admin-only user management
   GET    ?action=list
   POST   ?action=create
   POST   ?action=update
   DELETE ?action=delete&id=N
   POST   ?action=reset_password
═══════════════════════════════════════════════════════ */

require_once __DIR__ . '/../includes/bootstrap.php';

$action = $_GET['action'] ?? param('action', '');

/* ── LIST ──────────────────────────────────────────── */
if ($action === 'list') {
    requireRole('admin');
    $stmt = db()->query(
        'SELECT id, username, full_name, role, dept, is_active, created_at FROM users ORDER BY id'
    );
    jsonOk(['users' => $stmt->fetchAll()]);
}

/* ── CREATE ────────────────────────────────────────── */
if ($action === 'create') {
    requireRole('admin');
    $b = body();

    foreach (['username','password','full_name','role'] as $f) {
        if (empty($b[$f])) jsonErr("Missing: $f");
    }

    if (!in_array($b['role'], ['data-entry','department','admin'], true)) jsonErr('Invalid role');
    if (strlen($b['password']) < 6) jsonErr('Password min 6 chars');

    $hash = password_hash($b['password'], PASSWORD_BCRYPT, ['cost' => 12]);

    try {
        db()->prepare(
            'INSERT INTO users (username, password, full_name, role, dept)
             VALUES (:u,:p,:fn,:r,:d)'
        )->execute([
            ':u'  => str($b['username']),
            ':p'  => $hash,
            ':fn' => str($b['full_name']),
            ':r'  => $b['role'],
            ':d'  => ($b['role'] === 'department') ? str($b['dept'] ?? '') : null,
        ]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') jsonErr('Username already exists');
        throw $e;
    }

    jsonOk(['message' => 'User created', 'id' => db()->lastInsertId()]);
}

/* ── UPDATE ────────────────────────────────────────── */
if ($action === 'update') {
    requireRole('admin');
    $b  = body();
    $id = (int)($b['id'] ?? 0);
    if (!$id) jsonErr('id required');

    $sets = []; $params = [':id' => $id];
    if (!empty($b['full_name'])) { $sets[] = 'full_name = :fn'; $params[':fn'] = str($b['full_name']); }
    if (!empty($b['role']))      { $sets[] = 'role = :r';       $params[':r']  = $b['role']; }
    if (array_key_exists('dept', $b)) { $sets[] = 'dept = :d'; $params[':d'] = $b['dept'] ?: null; }
    if (isset($b['is_active']))  { $sets[] = 'is_active = :a';  $params[':a']  = (int)(bool)$b['is_active']; }
    if (!$sets) jsonErr('Nothing to update');

    db()->prepare('UPDATE users SET ' . implode(',', $sets) . ' WHERE id = :id')->execute($params);
    jsonOk(['message' => 'User updated']);
}

/* ── RESET PASSWORD ────────────────────────────────── */
if ($action === 'reset_password') {
    requireRole('admin');
    $b  = body();
    $id = (int)($b['id'] ?? 0);
    $pw = $b['password'] ?? '';
    if (!$id || strlen($pw) < 6) jsonErr('id and password (min 6) required');

    $hash = password_hash($pw, PASSWORD_BCRYPT, ['cost' => 12]);
    db()->prepare('UPDATE users SET password = :p WHERE id = :id')->execute([':p' => $hash, ':id' => $id]);
    jsonOk(['message' => 'Password reset']);
}

/* ── DELETE ────────────────────────────────────────── */
if ($action === 'delete') {
    $me = requireRole('admin');
    $id = (int)($_GET['id'] ?? 0);
    if (!$id) jsonErr('id required');
    if ($id === (int)$me['id']) jsonErr('Cannot delete yourself');

    db()->prepare('DELETE FROM users WHERE id = :id')->execute([':id' => $id]);
    jsonOk(['message' => 'User deleted']);
}

jsonErr('Unknown action', 404);
