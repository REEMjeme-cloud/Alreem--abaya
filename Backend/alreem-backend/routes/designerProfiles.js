const express = require("express");
const router = express.Router();
const db = require("../config/db");
const verifyToken = require("../middleware/auth");

// ✅ Create a designer profile (for logged-in user)
router.post("/", verifyToken, (req, res) => {
  const { portfolio } = req.body;
  const user_id = req.user.user_id;

  const sql = `
    INSERT INTO designer_profiles (user_id, portfolio, created_at, updated_at)
    VALUES (?, ?, NOW(), NOW())
  `;

  db.query(sql, [user_id, portfolio || ""], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ message: "Designer profile created", designer_id: result.insertId });
  });
});

// ✅ Get my designer profile
router.get("/me", verifyToken, (req, res) => {
  const user_id = req.user.user_id;

  db.query("SELECT * FROM designer_profiles WHERE user_id = ?", [user_id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0) return res.status(404).json({ error: "Designer profile not found" });
    res.json(results[0]);
  });
});

// ✅ Update my designer profile
router.put("/me", verifyToken, (req, res) => {
  const user_id = req.user.user_id;
  const { portfolio } = req.body;

  const sql = `
    UPDATE designer_profiles
    SET portfolio = ?, updated_at = NOW()
    WHERE user_id = ?
  `;

  db.query(sql, [portfolio || "", user_id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Designer profile updated" });
  });
});

// ✅ Get all designer profiles (public)
router.get("/", (req, res) => {
  // join users to show designer name/email
  const sql = `
    SELECT dp.designer_id, dp.user_id, dp.portfolio, dp.created_at, dp.updated_at,
           u.name, u.email
    FROM designer_profiles dp
    JOIN users u ON dp.user_id = u.user_id
    ORDER BY dp.created_at DESC
  `;

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

module.exports = router;