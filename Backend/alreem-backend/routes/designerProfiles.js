const express = require("express");
const router = express.Router();
const db = require("../config/db");
const verifyToken = require("../middleware/auth");

// Create a designer profile (for logged-in user)
router.post("/", verifyToken, (req, res) => {
  const {
    portfolio,
    location,
    years_experience,
    rating,
    reviews_count,
    brand_name,
    specialty,
    instagram,
    phone,
    profile_image,
    cover_image
  } = req.body;

  const user_id = req.user.user_id;

  const sql = `
    INSERT INTO designer_profiles (
      user_id,
      portfolio,
      location,
      years_experience,
      rating,
      reviews_count,
      brand_name,
      specialty,
      instagram,
      phone,
      profile_image,
      cover_image,
      created_at,
      updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
  `;

  db.query(
    sql,
    [
      user_id,
      portfolio || "",
      location || "",
      years_experience || null,
      rating || 0.0,
      reviews_count || 0,
      brand_name || "",
      specialty || "",
      instagram || "",
      phone || "",
      profile_image || "",
      cover_image || ""
    ],
    (err, result) => {
      if (err) return res.status(500).json({ error: err.message });

      res.status(201).json({
        message: "Designer profile created",
        designer_id: result.insertId
      });
    }
  );
});

// Get my designer profile
router.get("/me", verifyToken, (req, res) => {
  const user_id = req.user.user_id;

  const sql = `
    SELECT 
      dp.*,
      u.name,
      u.email
    FROM designer_profiles dp
    JOIN users u ON dp.user_id = u.user_id
    WHERE dp.user_id = ?
  `;

  db.query(sql, [user_id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0) return res.status(404).json({ error: "Designer profile not found" });

    res.json(results[0]);
  });
});

// Update my designer profile
router.put("/me", verifyToken, (req, res) => {
  const user_id = req.user.user_id;

  const {
    portfolio,
    location,
    years_experience,
    rating,
    reviews_count,
    brand_name,
    specialty,
    instagram,
    phone,
    profile_image,
    cover_image
  } = req.body;

  const sql = `
    UPDATE designer_profiles
    SET
      portfolio = ?,
      location = ?,
      years_experience = ?,
      rating = ?,
      reviews_count = ?,
      brand_name = ?,
      specialty = ?,
      instagram = ?,
      phone = ?,
      profile_image = ?,
      cover_image = ?,
      updated_at = NOW()
    WHERE user_id = ?
  `;

  db.query(
    sql,
    [
      portfolio || "",
      location || "",
      years_experience || null,
      rating || 0.0,
      reviews_count || 0,
      brand_name || "",
      specialty || "",
      instagram || "",
      phone || "",
      profile_image || "",
      cover_image || "",
      user_id
    ],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Designer profile updated" });
    }
  );
});

// Get all designer profiles (public)
router.get("/", (req, res) => {
  const sql = `
    SELECT 
      dp.designer_id,
      dp.user_id,
      dp.portfolio,
      dp.location,
      dp.years_experience,
      dp.rating,
      dp.reviews_count,
      dp.brand_name,
      dp.specialty,
      dp.instagram,
      dp.phone,
      dp.profile_image,
      dp.cover_image,
      dp.created_at,
      dp.updated_at,
      u.name,
      u.email
    FROM designer_profiles dp
    JOIN users u ON dp.user_id = u.user_id
    ORDER BY dp.created_at DESC
  `;

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Get one designer profile by user_id (public)
router.get("/:user_id", (req, res) => {
  const sql = `
    SELECT 
      dp.*,
      u.name,
      u.email
    FROM designer_profiles dp
    JOIN users u ON dp.user_id = u.user_id
    WHERE dp.user_id = ?
  `;

  db.query(sql, [req.params.user_id], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0) return res.status(404).json({ error: "Designer profile not found" });

    res.json(results[0]);
  });
});

router.put("/orders/:id/status", verifyToken, (req, res) => {
  const { status } = req.body;
  const orderId = req.params.id;

  db.query(
    "UPDATE orders SET status = ? WHERE id = ?",
    [status, orderId],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });

      res.json({ message: "Status updated" });
    }
  );
});

module.exports = router;