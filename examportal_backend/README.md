# ExamPortal — PHP/MySQL Backend

**University Document Request Management System**

---

## Project Structure

```
examportal/
├── index.html              ← Your existing frontend (unchanged)
├── styles.css              ← Your existing styles (unchanged)
├── app.js                  ← UPDATED — replaces localStorage with API calls
├── .htaccess               ← Apache security & performance rules
├── schema.sql              ← Full MySQL database schema + seed users
│
├── config/
│   └── db.php              ← DB credentials (edit this)
│
├── includes/
│   └── bootstrap.php       ← PDO connection, helpers, auth guards
│
└── api/
    ├── auth.php            ← Login / logout / session check
    ├── requests.php        ← All request CRUD + export + reports
    └── users.php           ← Admin user management
```

---

## Quick Setup

### 1. Import the Database

```bash
mysql -u root -p < schema.sql
```

Or in phpMyAdmin: import `schema.sql`.

### 2. Configure DB Credentials

Edit `config/db.php`:

```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'examportal');
define('DB_USER', 'your_db_user');
define('DB_PASS', 'your_db_password');
define('APP_URL', 'http://yourdomain.com');   // for CORS
define('ENV',     'production');               // or 'development'
```

Or use environment variables (recommended for production):

```bash
export DB_HOST=localhost
export DB_NAME=examportal
export DB_USER=examportal_user
export DB_PASS=strongpassword
export APP_URL=https://yourdomain.com
export APP_ENV=production
```

### 3. Deploy Files

Upload all files to your web root (e.g. `public_html/examportal/`).

Ensure Apache `mod_rewrite` is enabled.

### 4. PHP Requirements

- PHP **8.0+**
- Extensions: `pdo`, `pdo_mysql`, `json`, `session`

### 5. MySQL Requirements

- MySQL **5.7+** or MariaDB **10.3+**

---

## Default Login Credentials

> **Change all passwords immediately after first login!**

| Username   | Password   | Role       | Dept             |
|------------|------------|------------|------------------|
| `counter`  | `password` | Counter    | —                |
| `result`   | `password` | Section    | Result Section   |
| `degree`   | `password` | Section    | Degree Section   |
| `external` | `password` | Section    | External Section |
| `masters`  | `password` | Section    | Masters Section  |
| `admin`    | `password` | Admin      | —                |

To reset a password via SQL:
```sql
UPDATE users SET password = '$2y$12$...' WHERE username = 'counter';
```

Or via the Admin → Users panel in the app.

---

## API Reference

All API endpoints live in `api/`. They accept and return JSON.
Authentication uses PHP sessions with `HttpOnly` cookies.

### Auth — `api/auth.php`

| Action           | Method | Auth Required | Description                  |
|------------------|--------|---------------|------------------------------|
| `?action=login`  | POST   | No            | Login, set session           |
| `?action=logout` | POST   | Yes           | Destroy session              |
| `?action=me`     | GET    | No            | Return current session user  |
| `?action=change_password` | POST | Yes  | Change own password         |

**Login body:**
```json
{ "username": "counter", "password": "password", "role": "data-entry", "dept": "" }
```

### Requests — `api/requests.php`

| Action            | Method | Auth            | Description              |
|-------------------|--------|-----------------|--------------------------|
| `?action=peek_id` | GET    | counter / admin | Preview next request ID  |
| `?action=create`  | POST   | counter / admin | Submit new request       |
| `?action=list`    | GET    | Any             | Filtered/paginated list  |
| `?action=get`     | GET    | Any             | Single request + details |
| `?action=update_status` | POST | Any        | Change status            |
| `?action=transfer` | POST  | counter/dept/admin | Transfer to section   |
| `?action=delete`  | DELETE | admin only      | Hard delete              |
| `?action=stats`   | GET    | Any             | KPI counts               |
| `?action=reports` | GET    | admin only      | Aggregated analytics     |
| `?action=export`  | GET    | Any             | CSV file download        |

**List query parameters:**

| Param       | Example         | Description                        |
|-------------|-----------------|------------------------------------|
| `tab`       | `in`, `out`, `done` | Tab filter                    |
| `search`    | `ahmed`         | Full-text search                   |
| `delivery`  | `Urgent`        | Filter by delivery type            |
| `doc_key`   | `degree`        | Filter by document key             |
| `dept`      | `Result Section`| Filter by routed_to dept           |
| `section`   | `Degree Section`| Filter by section (counter)        |
| `date_from` | `2026-01-01`    | Start date (YYYY-MM-DD)            |
| `date_to`   | `2026-12-31`    | End date                           |
| `limit`     | `100`           | Max rows (default 500)             |
| `offset`    | `0`             | Pagination offset                  |

### Users — `api/users.php` (admin only)

| Action                | Method | Description          |
|-----------------------|--------|----------------------|
| `?action=list`        | GET    | List all users       |
| `?action=create`      | POST   | Create user          |
| `?action=update`      | POST   | Update user          |
| `?action=reset_password` | POST | Reset user password |
| `?action=delete`      | DELETE | Delete user          |

---

## Security Notes

1. **Change all default passwords** before going live.
2. **Use HTTPS** in production — session cookie is marked `Secure` when `ENV=production`.
3. **MySQL user** should only have `SELECT, INSERT, UPDATE, DELETE` on the `examportal` database — not `DROP` or `CREATE`.
4. The `.htaccess` blocks direct access to `config/`, `includes/`, and `schema.sql`.
5. All user input is passed through prepared statements — no raw SQL concatenation.
6. Passwords are stored as **bcrypt** hashes (cost 12).

---

## Upgrade from localStorage

The new `app.js` is a drop-in replacement for the old one. It:
- Replaces all `localStorage.getItem/setItem` calls with `await API.get/post(...)`
- Keeps all UI logic (tables, modals, calendar, charts) identical
- Falls back gracefully if the session expires (auto-reloads to login)
- Still computes fees client-side for instant UI feedback

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `{"success":false,"error":"Not authenticated"}` | Session expired — log in again |
| `SQLSTATE[HY000] [2002] Connection refused` | Check `DB_HOST` / MySQL is running |
| `SQLSTATE[42S02] Table not found` | Run `schema.sql` import |
| Login fails for department user | Make sure their `dept` in DB matches the dropdown |
| CSV export is garbled in Excel | File has UTF-8 BOM — open with Excel's import wizard |
