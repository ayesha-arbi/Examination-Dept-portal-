<?php
/* ═══════════════════════════════════════════════════════
   ExamPortal — api/requests.php
   All document-request operations
   ──────────────────────────────────────────────────────
   GET    ?action=list          – paginated/filtered list
   GET    ?action=get&id=XXX    – single request detail
   POST   ?action=create        – new request (counter)
   POST   ?action=update_status – change status
   POST   ?action=transfer      – transfer to dept
   DELETE ?action=delete&id=XXX – admin only
   GET    ?action=stats         – KPI counts
   GET    ?action=reports       – aggregated analytics
   GET    ?action=export        – CSV export
   GET    ?action=peek_id       – next preview id
═══════════════════════════════════════════════════════ */

require_once __DIR__ . '/../includes/bootstrap.php';

$action = $_GET['action'] ?? param('action', '');

switch ($action) {

    /* ══════════════════════════════════════════════
       PEEK NEXT REQUEST ID (for form preview)
    ══════════════════════════════════════════════ */
    case 'peek_id': {
        requireRole('data-entry', 'admin');
        $prefix = date('ymd');
        $row = db()->prepare(
            'SELECT last_num FROM request_serial WHERE serial_date = :d'
        );
        $row->execute([':d' => $prefix]);
        $last = (int)($row->fetchColumn() ?? 0);
        $next = str_pad((string)($last + 1), 3, '0', STR_PAD_LEFT);
        jsonOk(['id' => $prefix . '/' . $next]);
    }

    /* ══════════════════════════════════════════════
       CREATE NEW REQUEST
    ══════════════════════════════════════════════ */
    case 'create': {
        $user = requireRole('data-entry', 'admin');
        $b    = body();

        // Validate required fields
        $required = ['name','roll','dept','discipline','cnic','email','phone',
                     'docKey','delivery','level'];
        foreach ($required as $f) {
            if (empty($b[$f])) jsonErr("Missing field: $f");
        }

        // Verification: at least one doc selected
        if ($b['docKey'] === 'verification') {
            if (empty($b['verificationDetails'])) jsonErr('Select at least one verification document');
        }

        $id = generateRequestId();

        $copies = isset($b['copies']) ? intval2($b['copies'], 1, 999) : 1;

        // Build current_holder = dept
        $routedTo = str($b['dept']);

        $pdo = db();
        $pdo->beginTransaction();
        try {
            /* ── Insert main request ── */
            $stmt = $pdo->prepare(
                'INSERT INTO requests
                 (id, student_name, roll_number, dept, discipline, cnic, email, phone,
                  doc_key, doc_label, programme_level, delivery, copies, courier,
                  email_copies, fee, routed_to, current_holder, status, operator, submitted_at)
                 VALUES
                 (:id,:name,:roll,:dept,:discipline,:cnic,:email,:phone,
                  :docKey,:docLabel,:level,:delivery,:copies,:courier,
                  :emailCopies,:fee,:routedTo,:currentHolder,"Pending",:operator,NOW())'
            );
            $stmt->execute([
                ':id'            => $id,
                ':name'          => str($b['name']),
                ':roll'          => str($b['roll']),
                ':dept'          => $routedTo,
                ':discipline'    => str($b['discipline']),
                ':cnic'          => str($b['cnic']),
                ':email'         => str($b['email']),
                ':phone'         => str($b['phone']),
                ':docKey'        => str($b['docKey']),
                ':docLabel'      => str($b['docLabel']  ?? $b['docKey']),
                ':level'         => in_array($b['level'], ['ug','pg']) ? $b['level'] : 'ug',
                ':delivery'      => $b['delivery'] === 'urgent' ? 'Urgent' : 'Normal',
                ':copies'        => $copies,
                ':courier'       => str($b['courier'] ?? 'none'),
                ':emailCopies'   => intval2($b['emailCopies'] ?? 0, 0, 99),
                ':fee'           => (float)($b['fee'] ?? 0),
                ':routedTo'      => $routedTo,
                ':currentHolder' => $routedTo,
                ':operator'      => $user['username'],
            ]);

            /* ── Insert verification details ── */
            if (!empty($b['verificationDetails']) && is_array($b['verificationDetails'])) {
                $vstmt = $pdo->prepare(
                    'INSERT INTO verification_details (request_id, doc_key, doc_name, original_ct, photocopy_ct)
                     VALUES (:rid, :dk, :dn, :orig, :photo)'
                );
                foreach ($b['verificationDetails'] as $vd) {
                    $vstmt->execute([
                        ':rid'   => $id,
                        ':dk'    => str($vd['key']  ?? ''),
                        ':dn'    => str($vd['name'] ?? ''),
                        ':orig'  => intval2($vd['original']  ?? 0, 0, 99),
                        ':photo' => intval2($vd['photocopy'] ?? 0, 0, 99),
                    ]);
                }
            }

            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            jsonErr('Database error: ' . $e->getMessage(), 500);
        }

        jsonOk(['id' => $id, 'message' => "Request $id submitted"]);
    }

    /* ══════════════════════════════════════════════
       LIST REQUESTS
    ══════════════════════════════════════════════ */
    case 'list': {
        $user = requireLogin();

        // Build WHERE clauses
        $where  = ['1=1'];
        $params = [];

        // Role-based scope
        if ($user['role'] === 'department') {
            $where[]           = 'r.current_holder = :dept';
            $params[':dept']   = $user['dept'];
        }

        // Search
        $search = trim($_GET['search'] ?? '');
        if ($search !== '') {
            $where[]          = '(r.student_name LIKE :s OR r.id LIKE :s OR r.roll_number LIKE :s
                                  OR r.cnic LIKE :s OR r.email LIKE :s OR r.discipline LIKE :s)';
            $params[':s']     = "%$search%";
        }

        // Filters
        $filterMap = [
            'status'   => 'r.status',
            'delivery' => 'r.delivery',
            'doc_key'  => 'r.doc_key',
            'dept'     => 'r.routed_to',
            'section'  => 'r.dept',
        ];
        foreach ($filterMap as $qp => $col) {
            $val = $_GET[$qp] ?? '';
            if ($val !== '') {
                $ph           = ':f_' . $qp;
                $where[]      = "$col = $ph";
                $params[$ph]  = $val;
            }
        }

        // Date range
        if (!empty($_GET['date_from'])) {
            $where[]             = 'DATE(r.submitted_at) >= :df';
            $params[':df']       = $_GET['date_from'];
        }
        if (!empty($_GET['date_to'])) {
            $where[]             = 'DATE(r.submitted_at) <= :dt';
            $params[':dt']       = $_GET['date_to'];
        }

        // Tab-based filter
        $tab = $_GET['tab'] ?? '';
        if ($tab === 'in') {
            if ($user['role'] === 'data-entry') {
                // Counter IN: not completed/received, at counter or no transfer
                $where[] = "r.status NOT IN ('Completed','Received')";
                $where[] = "(r.current_holder = 'Counter' OR (NOT EXISTS (SELECT 1 FROM transfer_log tl WHERE tl.request_id = r.id)))";
            }
        } elseif ($tab === 'out') {
            if ($user['role'] === 'data-entry') {
                $where[] = "EXISTS (SELECT 1 FROM transfer_log tl WHERE tl.request_id = r.id)";
                $where[] = "r.current_holder != 'Counter'";
            } else {
                // dept out = transferred FROM this dept
                unset($params[':dept']); // remove the holder filter
                $where = array_filter($where, fn($w) => !str_contains($w, 'current_holder'));
                $where[] = "EXISTS (SELECT 1 FROM transfer_log tl WHERE tl.request_id = r.id AND tl.from_dept = :odept)";
                $params[':odept'] = $user['dept'];
            }
        } elseif ($tab === 'done') {
            $where[] = "r.status IN ('Completed','Received')";
        }

        $whereStr = implode(' AND ', $where);

        // Pagination
        $limit  = min((int)($_GET['limit']  ?? 500), 1000);
        $offset = max((int)($_GET['offset'] ?? 0), 0);

        // Count
        $countStmt = db()->prepare("SELECT COUNT(*) FROM requests r WHERE $whereStr");
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        // Fetch
        $sql = "SELECT r.*,
                    DATE_FORMAT(r.submitted_at,'%d/%m/%Y %h:%i %p') AS datetime_fmt
                FROM requests r
                WHERE $whereStr
                ORDER BY r.submitted_at DESC
                LIMIT $limit OFFSET $offset";

        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        // Attach verification details + transfer log
        $ids = array_column($rows, 'id');
        $vMap = [];
        $tMap = [];

        if ($ids) {
            $in = implode(',', array_fill(0, count($ids), '?'));

            $vStmt = db()->prepare(
                "SELECT * FROM verification_details WHERE request_id IN ($in) ORDER BY id"
            );
            $vStmt->execute($ids);
            foreach ($vStmt->fetchAll() as $vd) {
                $vMap[$vd['request_id']][] = [
                    'key'       => $vd['doc_key'],
                    'name'      => $vd['doc_name'],
                    'original'  => (int)$vd['original_ct'],
                    'photocopy' => (int)$vd['photocopy_ct'],
                ];
            }

            $tStmt = db()->prepare(
                "SELECT * FROM transfer_log WHERE request_id IN ($in) ORDER BY transferred_at ASC"
            );
            $tStmt->execute($ids);
            foreach ($tStmt->fetchAll() as $tl) {
                $tMap[$tl['request_id']][] = [
                    'from' => $tl['from_dept'],
                    'to'   => $tl['to_dept'],
                    'by'   => $tl['by_user'],
                    'at'   => $tl['transferred_at'],
                    'note' => $tl['note'] ?? '',
                ];
            }
        }

        // Shape output to match frontend expectations
        $out = array_map(function ($r) use ($vMap, $tMap) {
            return [
                'id'                  => $r['id'],
                'name'                => $r['student_name'],
                'roll'                => $r['roll_number'],
                'dept'                => $r['dept'],
                'discipline'          => $r['discipline'],
                'cnic'                => $r['cnic'],
                'email'               => $r['email'],
                'phone'               => $r['phone'],
                'docKey'              => $r['doc_key'],
                'docLabel'            => $r['doc_label'],
                'level'               => $r['programme_level'],
                'delivery'            => $r['delivery'],
                'copies'              => (int)$r['copies'],
                'courier'             => $r['courier'],
                'emailCopies'         => (int)$r['email_copies'],
                'fee'                 => (float)$r['fee'],
                'routedTo'            => $r['routed_to'],
                'currentHolder'       => $r['current_holder'],
                'status'              => $r['status'],
                'operator'            => $r['operator'],
                'datetime'            => $r['datetime_fmt'],
                'updatedAt'           => $r['updated_at'],
                'updatedBy'           => $r['updated_by'],
                'verificationDetails' => $vMap[$r['id']] ?? [],
                'transferLog'         => $tMap[$r['id']] ?? [],
            ];
        }, $rows);

        jsonOk(['requests' => $out, 'total' => $total]);
    }

    /* ══════════════════════════════════════════════
       GET SINGLE REQUEST
    ══════════════════════════════════════════════ */
    case 'get': {
        requireLogin();
        $id = str($_GET['id'] ?? '');
        if (!$id) jsonErr('id required');

        $stmt = db()->prepare(
            "SELECT *, DATE_FORMAT(submitted_at,'%d/%m/%Y %h:%i %p') AS datetime_fmt
             FROM requests WHERE id = :id"
        );
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        if (!$row) jsonErr('Request not found', 404);

        $vStmt = db()->prepare('SELECT * FROM verification_details WHERE request_id = :id ORDER BY id');
        $vStmt->execute([':id' => $id]);
        $vd = array_map(fn($r) => [
            'key'       => $r['doc_key'],
            'name'      => $r['doc_name'],
            'original'  => (int)$r['original_ct'],
            'photocopy' => (int)$r['photocopy_ct'],
        ], $vStmt->fetchAll());

        $tStmt = db()->prepare('SELECT * FROM transfer_log WHERE request_id = :id ORDER BY transferred_at ASC');
        $tStmt->execute([':id' => $id]);
        $tl = array_map(fn($r) => [
            'from' => $r['from_dept'], 'to' => $r['to_dept'],
            'by'   => $r['by_user'],   'at' => $r['transferred_at'],
            'note' => $r['note'] ?? '',
        ], $tStmt->fetchAll());

        jsonOk(['request' => array_merge($row, [
            'verificationDetails' => $vd,
            'transferLog'         => $tl,
            'datetime'            => $row['datetime_fmt'],
        ])]);
    }

    /* ══════════════════════════════════════════════
       UPDATE STATUS
    ══════════════════════════════════════════════ */
    case 'update_status': {
        $user = requireLogin();
        $b    = body();
        $id   = str($b['id']     ?? '');
        $st   = str($b['status'] ?? '');

        if (!$id || !$st) jsonErr('id and status required');

        $allowed = ['Pending', 'Completed', 'Received'];
        if (!in_array($st, $allowed, true)) jsonErr('Invalid status');

        $stmt = db()->prepare('SELECT current_holder, status FROM requests WHERE id = :id');
        $stmt->execute([':id' => $id]);
        $req = $stmt->fetch();
        if (!$req) jsonErr('Request not found', 404);

        // Role check: dept can only update requests it holds
        if ($user['role'] === 'department' && $req['current_holder'] !== $user['dept']) {
            jsonErr('You do not hold this request', 403);
        }

        db()->prepare(
            'UPDATE requests SET status = :s, updated_by = :u, updated_at = NOW() WHERE id = :id'
        )->execute([':s' => $st, ':u' => $user['username'], ':id' => $id]);

        jsonOk(['message' => "Status updated to $st"]);
    }

    /* ══════════════════════════════════════════════
       TRANSFER REQUEST
    ══════════════════════════════════════════════ */
    case 'transfer': {
        $user = requireRole('data-entry', 'department', 'admin');
        $b    = body();
        $id   = str($b['id']   ?? '');
        $dest = str($b['dest'] ?? '');
        $note = str($b['note'] ?? '');

        if (!$id || !$dest) jsonErr('id and dest required');

        $validDepts = ['Result Section','Degree Section','External Section','Masters Section','Counter'];
        if (!in_array($dest, $validDepts, true)) jsonErr('Invalid destination');

        $stmt = db()->prepare('SELECT current_holder FROM requests WHERE id = :id');
        $stmt->execute([':id' => $id]);
        $req = $stmt->fetch();
        if (!$req) jsonErr('Request not found', 404);

        $from = $req['current_holder'];
        if ($from === $dest) jsonErr('Already at this destination');

        // Role check
        if ($user['role'] === 'department' && $from !== $user['dept']) {
            jsonErr('You do not hold this request', 403);
        }

        $newStatus = ($dest === 'Counter') ? 'Pending' : "Sent to $dest";

        $pdo = db();
        $pdo->beginTransaction();
        try {
            $pdo->prepare(
                'UPDATE requests SET current_holder = :ch, status = :s, updated_by = :u, updated_at = NOW() WHERE id = :id'
            )->execute([':ch' => $dest, ':s' => $newStatus, ':u' => $user['username'], ':id' => $id]);

            $pdo->prepare(
                'INSERT INTO transfer_log (request_id, from_dept, to_dept, by_user, note, transferred_at)
                 VALUES (:rid, :from, :to, :by, :note, NOW())'
            )->execute([
                ':rid'  => $id,
                ':from' => $from,
                ':to'   => $dest,
                ':by'   => $user['username'],
                ':note' => $note ?: null,
            ]);
            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            jsonErr('Transfer failed: ' . $e->getMessage(), 500);
        }

        jsonOk(['message' => "Transferred to $dest"]);
    }

    /* ══════════════════════════════════════════════
       DELETE (admin only)
    ══════════════════════════════════════════════ */
    case 'delete': {
        requireRole('admin');
        $id = str($_GET['id'] ?? param('id', ''));
        if (!$id) jsonErr('id required');

        $del = db()->prepare('DELETE FROM requests WHERE id = :id');
        $del->execute([':id' => $id]);
        if (!$del->rowCount()) jsonErr('Request not found', 404);

        jsonOk(['message' => "Request $id deleted"]);
    }

    /* ══════════════════════════════════════════════
       STATS / KPI
    ══════════════════════════════════════════════ */
    case 'stats': {
        $user = requireLogin();
        $pdo  = db();

        $scope = '';
        $parms = [];
        if ($user['role'] === 'department') {
            $scope         = 'WHERE current_holder = :dept';
            $parms[':dept'] = $user['dept'];
        }

        $counts = $pdo->prepare(
            "SELECT
               COUNT(*)                                              AS total,
               SUM(status = 'Pending')                              AS pending,
               SUM(status = 'Completed')                            AS completed,
               SUM(status = 'Received')                             AS received,
               SUM(delivery = 'Urgent')                             AS urgent,
               COALESCE(SUM(fee),0)                                 AS revenue
             FROM requests $scope"
        );
        $counts->execute($parms);
        jsonOk(['stats' => $counts->fetch()]);
    }

    /* ══════════════════════════════════════════════
       ANALYTICS / REPORTS (admin only)
    ══════════════════════════════════════════════ */
    case 'reports': {
        requireRole('admin');
        $pdo = db();

        $byDoc = $pdo->query(
            "SELECT doc_label AS label, COUNT(*) AS cnt FROM requests GROUP BY doc_label ORDER BY cnt DESC"
        )->fetchAll();

        $byDept = $pdo->query(
            "SELECT routed_to AS label, COUNT(*) AS cnt FROM requests GROUP BY routed_to ORDER BY cnt DESC"
        )->fetchAll();

        $byStatus = $pdo->query(
            "SELECT status AS label, COUNT(*) AS cnt FROM requests GROUP BY status"
        )->fetchAll();

        $byDelivery = $pdo->query(
            "SELECT delivery AS label, COUNT(*) AS cnt FROM requests GROUP BY delivery"
        )->fetchAll();

        $revenue = $pdo->query(
            "SELECT
               COALESCE(SUM(fee),0)                          AS total,
               COALESCE(SUM(CASE WHEN delivery='Normal' THEN fee ELSE 0 END),0) AS normal,
               COALESCE(SUM(CASE WHEN delivery='Urgent' THEN fee ELSE 0 END),0) AS urgent,
               COALESCE(AVG(fee),0)                          AS avg_fee,
               COUNT(*)                                      AS total_requests
             FROM requests"
        )->fetch();

        jsonOk(compact('byDoc','byDept','byStatus','byDelivery','revenue'));
    }

    /* ══════════════════════════════════════════════
       CSV EXPORT
    ══════════════════════════════════════════════ */
    case 'export': {
        requireLogin();

        // Reuse list logic but without pagination
        $where  = ['1=1'];
        $params = [];

        $user = $_SESSION['user'];
        if ($user['role'] === 'department') {
            $where[]          = 'r.current_holder = :dept';
            $params[':dept']  = $user['dept'];
        }

        $search = trim($_GET['search'] ?? '');
        if ($search) {
            $where[]      = '(r.student_name LIKE :s OR r.id LIKE :s OR r.roll_number LIKE :s OR r.discipline LIKE :s)';
            $params[':s'] = "%$search%";
        }

        $whereStr = implode(' AND ', $where);
        $stmt = db()->prepare(
            "SELECT r.*, DATE_FORMAT(r.submitted_at,'%d/%m/%Y %h:%i %p') AS datetime_fmt
             FROM requests r WHERE $whereStr ORDER BY r.submitted_at DESC"
        );
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        $filename = 'examportal_' . date('Y-m-d') . '.csv';
        header('Content-Type: text/csv; charset=utf-8');
        header("Content-Disposition: attachment; filename=\"$filename\"");
        header('Pragma: no-cache');

        $fp = fopen('php://output', 'wb');
        // BOM for Excel UTF-8
        fwrite($fp, "\xEF\xBB\xBF");

        fputcsv($fp, ['Request ID','Student Name','Roll No','Section','Discipline','CNIC','Email','Phone',
            'Document Type','Programme','Copies','Delivery','Fee (Rs)','Courier','Routed To',
            'Submitted','Status','Updated By','Updated At','Operator']);

        foreach ($rows as $r) {
            fputcsv($fp, [
                $r['id'], $r['student_name'], $r['roll_number'], $r['dept'],
                $r['discipline'], $r['cnic'], $r['email'], $r['phone'],
                $r['doc_label'],
                $r['programme_level'] === 'ug' ? 'Undergraduate' : 'Postgraduate',
                $r['copies'], $r['delivery'], $r['fee'], $r['courier'], $r['routed_to'],
                $r['datetime_fmt'], $r['status'], $r['updated_by'] ?? '', $r['updated_at'] ?? '',
                $r['operator'],
            ]);
        }
        fclose($fp);
        exit;
    }

    default:
        jsonErr('Unknown action', 404);
}
