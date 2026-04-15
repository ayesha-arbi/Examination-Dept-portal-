<?php
/* ═══════════════════════════════════════════════════════
   ExamPortal — config/db.php
   Database connection configuration
   ─────────────────────────────────────────────────────
   Copy this file to config/db.local.php and adjust
   values for your server. Never commit secrets to VCS.
═══════════════════════════════════════════════════════ */

define('DB_HOST', getenv('DB_HOST') ?: 'localhost');
define('DB_PORT', getenv('DB_PORT') ?: '3306');
define('DB_NAME', getenv('DB_NAME') ?: 'examportal');
define('DB_USER', getenv('DB_USER') ?: 'root');
define('DB_PASS', getenv('DB_PASS') ?: '');
define('DB_CHARSET', 'utf8mb4');

/* Session / CORS */
define('APP_URL',   getenv('APP_URL')  ?: 'http://localhost');   // Frontend origin
define('ENV',       getenv('APP_ENV')  ?: 'development');         // 'production' | 'development'
