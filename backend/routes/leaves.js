const express = require("express");
const db = require("../db");
const { authenticate, requireAdmin } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate);

function daysBetween(start, end) {
  const s = new Date(start);
  const e = new Date(end);
  return Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
}

// GET /api/leaves  (employee -> own; admin -> all, optional ?status=)
router.get("/", (req, res) => {
  const { status } = req.query;
  let rows;
  if (req.user.role === "admin") {
    rows = status
      ? db
          .prepare(
            `SELECT l.*, u.name AS employee_name, u.department
             FROM leaves l JOIN users u ON u.id = l.user_id
             WHERE l.status = ? ORDER BY l.created_at DESC`
          )
          .all(status)
      : db
          .prepare(
            `SELECT l.*, u.name AS employee_name, u.department
             FROM leaves l JOIN users u ON u.id = l.user_id
             ORDER BY l.created_at DESC`
          )
          .all();
  } else {
    rows = db
      .prepare("SELECT * FROM leaves WHERE user_id = ? ORDER BY created_at DESC")
      .all(req.user.id);
  }
  res.json(rows);
});

// POST /api/leaves  (apply for leave)
router.post("/", (req, res) => {
  const { leave_type, start_date, end_date, reason } = req.body;
  if (!leave_type || !start_date || !end_date) {
    return res.status(400).json({ message: "leave_type, start_date and end_date are required" });
  }
  if (new Date(end_date) < new Date(start_date)) {
    return res.status(400).json({ message: "end_date cannot be before start_date" });
  }

  const requestedDays = daysBetween(start_date, end_date);
  const user = db.prepare("SELECT leave_balance FROM users WHERE id = ?").get(req.user.id);
  if (leave_type !== "Unpaid" && requestedDays > user.leave_balance) {
    return res.status(400).json({ message: `Insufficient leave balance (available: ${user.leave_balance})` });
  }

  const info = db
    .prepare(
      `INSERT INTO leaves (user_id, leave_type, start_date, end_date, reason, status)
       VALUES (?,?,?,?,?, 'pending')`
    )
    .run(req.user.id, leave_type, start_date, end_date, reason || "");

  const leave = db.prepare("SELECT * FROM leaves WHERE id = ?").get(info.lastInsertRowid);
  res.status(201).json(leave);
});

// PUT /api/leaves/:id/status  (admin approve/reject)
router.put("/:id/status", requireAdmin, (req, res) => {
  const { status, admin_comment } = req.body;
  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({ message: "status must be 'approved' or 'rejected'" });
  }

  const leave = db.prepare("SELECT * FROM leaves WHERE id = ?").get(req.params.id);
  if (!leave) return res.status(404).json({ message: "Leave request not found" });
  if (leave.status !== "pending") {
    return res.status(400).json({ message: "Only pending requests can be updated" });
  }

  db.prepare("UPDATE leaves SET status = ?, admin_comment = ? WHERE id = ?").run(
    status,
    admin_comment || "",
    req.params.id
  );

  if (status === "approved" && leave.leave_type !== "Unpaid") {
    const days = daysBetween(leave.start_date, leave.end_date);
    db.prepare("UPDATE users SET leave_balance = leave_balance - ? WHERE id = ?").run(
      days,
      leave.user_id
    );
  }

  const updated = db.prepare("SELECT * FROM leaves WHERE id = ?").get(req.params.id);
  res.json(updated);
});

// DELETE /api/leaves/:id  (employee cancels own pending request)
router.delete("/:id", (req, res) => {
  const leave = db.prepare("SELECT * FROM leaves WHERE id = ?").get(req.params.id);
  if (!leave) return res.status(404).json({ message: "Leave request not found" });
  if (leave.user_id !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ message: "Not authorized" });
  }
  if (leave.status !== "pending") {
    return res.status(400).json({ message: "Only pending requests can be cancelled" });
  }
  db.prepare("UPDATE leaves SET status = 'cancelled' WHERE id = ?").run(req.params.id);
  res.json({ message: "Leave request cancelled" });
});

module.exports = router;
