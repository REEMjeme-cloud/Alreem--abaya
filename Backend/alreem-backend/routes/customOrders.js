const express = require("express");
const router = express.Router();
const db = require("../config/db");
const verifyToken = require("../middleware/auth");

// ✅ Create custom order details for an existing order
// body: { order_id, measurements, design_notes }
router.post("/", verifyToken, (req, res) => {
  const user_id = req.user.user_id;
  const { order_id, measurements, design_notes } = req.body;

  if (!order_id) return res.status(400).json({ error: "order_id is required" });

  // ensure order belongs to this user
  db.query("SELECT * FROM orders WHERE order_id = ? AND user_id = ?", [order_id, user_id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    if (rows.length === 0) return res.status(403).json({ error: "Not allowed (order not yours)" });

    const sql = `
      INSERT INTO custom_order (order_id, measurements, design_notes, created_at, updated_at)
      VALUES (?, ?, ?, NOW(), NOW())
    `;

    db.query(sql, [order_id, measurements || "", design_notes || ""], (err2, result) => {
      if (err2) return res.status(500).json({ error: err2.message });
      res.status(201).json({ message: "Custom order details saved", custom_id: result.insertId });
    });
  });
});

// ✅ Get custom details for an order (only owner)
router.get("/:order_id", verifyToken, (req, res) => {
  const user_id = req.user.user_id;
  const { order_id } = req.params;

  // owner check
  db.query("SELECT order_id FROM orders WHERE order_id = ? AND user_id = ?", [order_id, user_id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    if (rows.length === 0) return res.status(403).json({ error: "Not allowed (order not yours)" });

    db.query("SELECT * FROM custom_order WHERE order_id = ?", [order_id], (err2, results) => {
      if (err2) return res.status(500).json({ error: err2.message });
      if (results.length === 0) return res.status(404).json({ error: "No custom details found" });
      res.json(results[0]);
    });
  });
});

module.exports = router;