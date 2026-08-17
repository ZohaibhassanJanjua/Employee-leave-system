const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

// POST /api/auth/register
router.post("/register", (req, res) => {
  const { name, email, password, department } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email and password are required" });
  }

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) return res.status(409).json({ message: "Email already registered" });

  const hash = bcrypt.hashSync(password, 10);
  const info = db
    .prepare(
      "INSERT INTO users (name, email, password_hash, role, department) VALUES (?,?,?,?,?)"
    )
    .run(name, email, hash, "employee", department || "General");

  const user = db.prepare("SELECT id, name, email, role, department, leave_balance FROM users WHERE id = ?").get(info.lastInsertRowid);
  res.status(201).json({ message: "Registered successfully", user });
});

// POST /api/auth/login
router.post("/login", (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!user) return res.status(401).json({ message: "Invalid email or password" });

  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) return res.status(401).json({ message: "Invalid email or password" });

  const token = jwt.sign(
    { id: user.id, role: user.role, name: user.name, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "8h" }
  );

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      leave_balance: user.leave_balance,
    },
  });
});

// GET /api/auth/me
router.get("/me", authenticate, (req, res) => {
  const user = db
    .prepare("SELECT id, name, email, role, department, leave_balance FROM users WHERE id = ?")
    .get(req.user.id);
  res.json(user);
});

module.exports = router;
