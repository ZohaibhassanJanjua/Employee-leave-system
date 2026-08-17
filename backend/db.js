// db.js - SQLite database setup for Employee Leave Management System
// Uses Node's BUILT-IN node:sqlite module (Node 22+) — no native compilation,
// no node-gyp, no build tools required. Works out of the box on any machine.
const { DatabaseSync } = require("node:sqlite");
const bcrypt = require("bcryptjs");
const path = require("path");

const db = new DatabaseSync(path.join(__dirname, "leave_management.db"));

db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

// ---------- Schema ----------
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin','employee')) DEFAULT 'employee',
  department TEXT DEFAULT 'General',
  leave_balance INTEGER DEFAULT 20,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS leaves (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  leave_type TEXT NOT NULL CHECK(leave_type IN ('Casual','Sick','Annual','Unpaid')),
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  reason TEXT,
  status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected','cancelled')) DEFAULT 'pending',
  admin_comment TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
`);

// ---------- Seed default admin + employee (only if empty) ----------
const userCount = db.prepare("SELECT COUNT(*) AS c FROM users").get().c;
if (userCount === 0) {
  const insert = db.prepare(
    `INSERT INTO users (name, email, password_hash, role, department, leave_balance) VALUES (?,?,?,?,?,?)`
  );
  const adminHash = bcrypt.hashSync("admin123", 10);
  const empHash = bcrypt.hashSync("employee123", 10);

  insert.run("System Admin", "admin@chrono.com", adminHash, "admin", "Management", 20);
  insert.run("Zohaib Hassan", "employee@chrono.com", empHash, "employee", "Engineering", 20);

  console.log("Seeded default users:");
  console.log("  Admin    -> admin@chrono.com / admin123");
  console.log("  Employee -> employee@chrono.com / employee123");
}

module.exports = db;
