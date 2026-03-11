const express = require("express");
const router = express.Router();
const db = require("../config/db");
const jwt = require("jsonwebtoken");
const verifyToken = require("../middleware/auth");

// ✅ CREATE ORDER
router.post("/", verifyToken, (req, res) => {
  const { abaya_id, order_type, size, color } = req.body;
  const user_id = req.user.user_id;

  const sql = `
    INSERT INTO orders (user_id, abaya_id, order_type, order_status, size, color, created_at, updated_at)
    VALUES (?, ?, ?, 'pending', ?, ?, NOW(), NOW())
  `;

  db.query(sql, [user_id, abaya_id, order_type, size, color], (err, result) => {
    if (err) {
      console.error("Order error:", err);
      return res.status(500).json({ error: "Database error" });
    }

    res.status(201).json({
      message: "Order placed successfully",
      order_id: result.insertId
    });
  });
});



// ✅ GET USER ORDERS
router.get("/", verifyToken, (req, res) => {
const user_id = req.user.user_id;
  const sql = `
    SELECT o.*, a.abaya_name, a.price
    FROM orders o
    JOIN abayas a ON o.abaya_id = a.abaya_id
    WHERE o.user_id = ?
    ORDER BY o.created_at DESC
  `;

  db.query(sql, [user_id], (err, results) => {
    if (err) return res.status(500).json({ error: "Database error" });

    res.json(results);
  });
});

module.exports = router;