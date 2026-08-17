const express = require("express");
const db = require("../db");
const { authenticate, requireAdmin } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate, requireAdmin);

// GET /api/employees
router.get("/", (req, res) => {
  const rows = db
    .prepare(
      "SELECT id, name, email, role, department, leave_balance, created_at FROM users ORDER BY created_at DESC"
    )
    .all();
  res.json(rows);
});

// DELETE /api/employees/:id
router.delete("/:id", (req, res) => {
  const target = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.id);
  if (!target) return res.status(404).json({ message: "Employee not found" });
  if (target.role === "admin") return res.status(400).json({ message: "Cannot delete an admin" });
  db.prepare("DELETE FROM users WHERE id = ?").run(req.params.id);
  res.json({ message: "Employee removed" });
});

module.exports = router;
