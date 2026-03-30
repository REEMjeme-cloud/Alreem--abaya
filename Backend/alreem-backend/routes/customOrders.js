const express = require("express");
const router = express.Router();
const db = require("../config/db");
const verifyToken = require("../middleware/auth");

// Create a brand new custom order
router.post("/", verifyToken, (req, res) => {
  const user_id = req.user.user_id;

  const {
    designer_id,
    designer_user_id,
    full_name,
    email,
    phone,
    address,
    special_requests,
    height,
    shoulder_width,
    bust,
    waist,
    hip,
    sleeve_length,
    style,
    color,
    fabric,
    embellishments,
    occasion,
    budget,
    additional_notes
  } = req.body;

  if (!designer_id) {
    return res.status(400).json({ error: "designer_id is required" });
  }

  const orderSql = `
    INSERT INTO orders (user_id, order_type, status, created_at, updated_at)
    VALUES (?, 'custom', 'pending', NOW(), NOW())
  `;

  db.query(orderSql, [user_id], (err, orderResult) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    const order_id = orderResult.insertId;

    const measurements = JSON.stringify({
      height,
      shoulder_width,
      bust,
      waist,
      hip,
      sleeve_length
    });

    const design_notes = JSON.stringify({
      designer_id,
      designer_user_id,
      full_name,
      email,
      phone,
      address,
      special_requests,
      style,
      color,
      fabric,
      embellishments,
      occasion,
      budget,
      additional_notes
    });

    const customSql = `
      INSERT INTO custom_order (order_id, measurements, design_notes, created_at, updated_at)
      VALUES (?, ?, ?, NOW(), NOW())
    `;

    db.query(customSql, [order_id, measurements, design_notes], (err2, customResult) => {
      if (err2) {
        return res.status(500).json({ error: err2.message });
      }

      res.status(201).json({
        message: "Custom order submitted successfully",
        order_id: order_id,
        custom_id: customResult.insertId
      });
    });
  });
});

// Get all custom orders for logged-in designer
router.get("/designer", verifyToken, (req, res) => {
  const designerUserId = req.user.user_id;

  const sql = `
    SELECT 
      o.order_id,
      o.user_id AS customer_user_id,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.full_name')) AS full_name,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.fabric')) AS fabric,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.color')) AS color,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.style')) AS style,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.additional_notes')) AS additional_notes,
      o.status,
      o.created_at
    FROM orders o
    JOIN custom_order co ON o.order_id = co.order_id
    WHERE JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.designer_user_id')) = ?
    ORDER BY o.created_at DESC
  `;

  db.query(sql, [designerUserId], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Get one specific custom order for logged-in designer
router.get("/designer/:order_id", verifyToken, (req, res) => {
  const designerUserId = req.user.user_id;
  const { order_id } = req.params;

  const sql = `
    SELECT 
      o.order_id,
      o.user_id AS customer_user_id,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.designer_user_id')) AS designer_user_id,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.full_name')) AS full_name,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.email')) AS email,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.phone')) AS phone,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.address')) AS address,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.style')) AS style,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.color')) AS color,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.fabric')) AS fabric,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.embellishments')) AS embellishments,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.occasion')) AS occasion,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.budget')) AS budget,
      JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.additional_notes')) AS additional_notes,
      co.measurements,
      o.status,
      o.created_at
    FROM orders o
    JOIN custom_order co ON o.order_id = co.order_id
    WHERE o.order_id = ?
      AND JSON_UNQUOTE(JSON_EXTRACT(co.design_notes, '$.designer_user_id')) = ?
    LIMIT 1
  `;

  db.query(sql, [order_id, designerUserId], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0) {
      return res.status(404).json({ error: "Order not found or not assigned to you" });
    }
    res.json(results[0]);
  });
});

// Get custom details for an order (only owner/customer)
router.get("/:order_id", verifyToken, (req, res) => {
  const user_id = req.user.user_id;
  const { order_id } = req.params;

  db.query(
  "SELECT * FROM orders WHERE order_id = ?",
  [order_id],
  (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });

    if (rows.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }

    const order = rows[0];

    // ✅ allow customer OR designer
    if (order.user_id !== req.user.user_id && req.user.role !== "designer") {
      return res.status(403).json({ error: "Not allowed" });
    }

    db.query(
      "SELECT * FROM custom_order WHERE order_id = ?",
      [order_id],
      (err2, results) => {
        if (err2) return res.status(500).json({ error: err2.message });
        if (!results[0]) {
          return res.status(404).json({ error: "Custom order not found" });
        }

        const row = results[0];
        let notes = {};
        try {
          notes =
            typeof row.design_notes === "string"
              ? JSON.parse(row.design_notes || "{}")
              : row.design_notes || {};
        } catch {
          notes = {};
        }

        res.json({
          ...row,
          ...notes,
          status: order.status,
        });
      }
    );
  }
);});

router.put("/orders/:id/status", verifyToken, (req, res) => {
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