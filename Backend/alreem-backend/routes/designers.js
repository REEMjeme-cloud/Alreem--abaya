const express = require("express");
const router = express.Router();
const db = require("../config/db");

// Get all designers from designer_profiles joined with users
router.get("/", (req, res) => {
  const sql = `
    SELECT dp.designer_id, dp.user_id, u.name, u.email, dp.portfolio
    FROM designer_profiles dp
    JOIN users u ON dp.user_id = u.user_id
    ORDER BY dp.created_at DESC
  `;

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Do not allow empty designer insert
router.post("/", (req, res) => {
  return res.status(400).json({
    error: "Use /api/designer-profiles to create a designer profile instead."
  });
});

module.exports = router;