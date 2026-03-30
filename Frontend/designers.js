const express = require("express");
const router = express.Router();
const db = require("../config/db");

// Get all designers
router.get("/", (req, res) => {
  const sql = `
    SELECT 
      d.designer_id,
      d.user_id,
      u.name,
      u.email,
      d.specialty,
      d.bio
    FROM designers d
    JOIN users u ON d.user_id = u.user_id
    WHERE u.role = 'designer'
    ORDER BY d.designer_id DESC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json(results);
  });
});

module.exports = router;