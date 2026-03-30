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

router.post("/", verifyToken, (req, res) => {
  const user_id = req.user.user_id;
  const { designer_id } = req.body;

  if (!designer_id) {
    return res.status(400).json({ error: "designer_id is required" });
  }

  const sql = `
    INSERT INTO orders (user_id, designer_id, order_type, order_status, created_at, updated_at)
    VALUES (?, ?, 'custom', 'pending', NOW(), NOW())
  `;

  db.query(sql, [user_id, designer_id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });

    // ✅ THIS IS WHAT YOU ASKED ABOUT
    res.json({
      message: "Order created",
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

router.put("/:id/status", verifyToken, (req, res) => {
  const orderId = req.params.id;
  const { status } = req.body;

  console.log("Updating order:", orderId, "Status:", status);

  if (!status) {
    return res.status(400).json({ error: "Status is required" });
  }

  const sql = `
    UPDATE orders 
    SET status = ?, updated_at = NOW()
    WHERE order_id = ?   -- ✅ FIX HERE
  `;

  db.query(sql, [status, orderId], (err, result) => {
    if (err) {
      console.error("DB ERROR:", err); // 🔥 CHECK THIS
      return res.status(500).json({ error: err.message });
    }

    res.json({ message: "Status updated successfully" });
  });
});

module.exports = router;