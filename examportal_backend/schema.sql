-- ═══════════════════════════════════════════════════════
--  ExamPortal — MySQL Database Schema
--  University Document Request Management System
-- ═══════════════════════════════════════════════════════

CREATE DATABASE IF NOT EXISTS examportal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE examportal;

-- ── USERS ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username    VARCHAR(80)  NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,          -- bcrypt hash
    full_name   VARCHAR(150) NOT NULL,
    role        ENUM('data-entry','department','admin') NOT NULL DEFAULT 'data-entry',
    dept        VARCHAR(100) NULL,              -- only for role=department
    is_active   TINYINT(1)   NOT NULL DEFAULT 1,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_role (role)
) ENGINE=InnoDB;

-- ── REQUEST ID SERIAL ──────────────────────────────────
-- Stores one row per calendar date to generate YYMMDD/NNN ids
CREATE TABLE IF NOT EXISTS request_serial (
    serial_date CHAR(6)      NOT NULL PRIMARY KEY,   -- YYMMDD
    last_num    SMALLINT UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB;

-- ── REQUESTS ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS requests (
    id                  VARCHAR(20)   NOT NULL PRIMARY KEY,   -- e.g. 260411/001
    -- Student info
    student_name        VARCHAR(150)  NOT NULL,
    roll_number         VARCHAR(50)   NOT NULL,
    dept                VARCHAR(100)  NOT NULL,               -- Section routed to
    discipline          VARCHAR(150)  NOT NULL,
    cnic                VARCHAR(15)   NOT NULL,
    email               VARCHAR(200)  NOT NULL,
    phone               VARCHAR(20)   NOT NULL,
    -- Document
    doc_key             VARCHAR(30)   NOT NULL,
    doc_label           VARCHAR(100)  NOT NULL,
    programme_level     ENUM('ug','pg') NOT NULL,
    delivery            ENUM('Normal','Urgent') NOT NULL,
    copies              SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    courier             VARCHAR(20)   NOT NULL DEFAULT 'none',
    email_copies        TINYINT UNSIGNED NOT NULL DEFAULT 0,
    fee                 DECIMAL(10,2) NOT NULL DEFAULT 0,
    -- Routing
    routed_to           VARCHAR(100)  NOT NULL,
    current_holder      VARCHAR(100)  NOT NULL,
    -- Status & audit
    status              VARCHAR(50)   NOT NULL DEFAULT 'Pending',
    operator            VARCHAR(80)   NOT NULL,
    submitted_at        DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME      NULL ON UPDATE CURRENT_TIMESTAMP,
    updated_by          VARCHAR(80)   NULL,
    KEY idx_status      (status),
    KEY idx_dept        (dept),
    KEY idx_current     (current_holder),
    KEY idx_submitted   (submitted_at),
    KEY idx_delivery    (delivery)
) ENGINE=InnoDB;

-- ── VERIFICATION DETAILS ───────────────────────────────
-- Sub-rows for doc_key = 'verification'
CREATE TABLE IF NOT EXISTS verification_details (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    request_id  VARCHAR(20)  NOT NULL,
    doc_key     VARCHAR(30)  NOT NULL,   -- verifyDegree, verifyProv, verifyMarks, verifyTrans
    doc_name    VARCHAR(100) NOT NULL,
    original_ct TINYINT UNSIGNED NOT NULL DEFAULT 0,
    photocopy_ct TINYINT UNSIGNED NOT NULL DEFAULT 0,
    FOREIGN KEY (request_id) REFERENCES requests(id) ON DELETE CASCADE,
    KEY idx_req (request_id)
) ENGINE=InnoDB;

-- ── TRANSFER LOG ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS transfer_log (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    request_id  VARCHAR(20)  NOT NULL,
    from_dept   VARCHAR(100) NOT NULL,
    to_dept     VARCHAR(100) NOT NULL,
    by_user     VARCHAR(80)  NOT NULL,
    note        TEXT         NULL,
    transferred_at DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (request_id) REFERENCES requests(id) ON DELETE CASCADE,
    KEY idx_req   (request_id),
    KEY idx_from  (from_dept),
    KEY idx_to    (to_dept)
) ENGINE=InnoDB;

-- ── SEED DEFAULT USERS ────────────────────────────────
-- Passwords: counter123 / section123 / admin123  (bcrypt)
INSERT IGNORE INTO users (username, password, full_name, role, dept) VALUES
  ('counter',  '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uHCBFPeRS', 'Counter Operator',  'data-entry', NULL),
  ('result',   '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uHCBFPeRS', 'Result Section',    'department', 'Result Section'),
  ('degree',   '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uHCBFPeRS', 'Degree Section',    'department', 'Degree Section'),
  ('external', '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uHCBFPeRS', 'External Section',  'department', 'External Section'),
  ('masters',  '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uHCBFPeRS', 'Masters Section',   'department', 'Masters Section'),
  ('admin',    '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uHCBFPeRS', 'Super Admin',       'admin',      NULL);
-- NOTE: All seeded passwords = "password" (bcrypt). Change in production!
