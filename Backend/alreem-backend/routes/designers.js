const express = require("express");
const router = express.Router();
const db = require("../config/db");

// ✅ Get all designers
router.get("/", (req, res) => {
  db.query("SELECT * FROM designers", (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// ✅ Create designer row (if you still need it)
router.post("/", (req, res) => {
  db.query("INSERT INTO designers () VALUES ()", (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ message: "Designer created", des_id: result.insertId });
  });
});

module.exports = router;