const express = require("express");
const router = express.Router();
const db = require("../config/db");
const verifyToken = require("../middleware/auth");

// ✅ Create payment for an order (logged-in user must own the order)
router.post("/", verifyToken, (req, res) => {
  const { order_id, amount, payment_method } = req.body;
  const user_id = req.user.user_id;

  if (!order_id || !amount || !payment_method) {
    return res.status(400).json({ error: "order_id, amount, payment_method are required" });
  }

  // ensure order belongs to this user
  db.query("SELECT * FROM orders WHERE order_id = ? AND user_id = ?", [order_id, user_id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    if (rows.length === 0) return res.status(403).json({ error: "Not allowed (order not yours)" });

    const sql = `
      INSERT INTO payments (order_id, amount, payment_method, payment_status, created_at, updated_at)
      VALUES (?, ?, ?, 'pending', NOW(), NOW())
    `;

    db.query(sql, [order_id, amount, payment_method], (err2, result) => {
      if (err2) return res.status(500).json({ error: err2.message });
      res.status(201).json({ message: "Payment created", payment_id: result.insertId });
    });
  });
});

// ✅ Get payments for my orders
router.get("/my", verifyToken, (req, res) => {
  const user_id = req.user.user_id;

  const sql = `
    SELECT p.*
    FROM payments p
    JOIN orders o ON p.order_id = o.order_id
    WHERE o.user_id = ?
    ORDER BY p.created_at DESC
  `;

  db.query(sql, [user_id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// ✅ Update payment status (admin-like action; keep protected for now)
router.put("/:payment_id/status", verifyToken, (req, res) => {
  const { payment_status } = req.body;
  const { payment_id } = req.params;

  if (!payment_status) return res.status(400).json({ error: "payment_status is required" });

  const sql = `
    UPDATE payments
    SET payment_status = ?, updated_at = NOW()
    WHERE payment_id = ?
  `;

  db.query(sql, [payment_status, payment_id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Payment status updated" });
  });
});

module.exports = router;