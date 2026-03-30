const express = require("express");
const router = express.Router();
const db = require("../config/db");
const multer = require("multer");
const path = require("path");
const verifyToken = require("../middleware/auth");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/models/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

// Send message for a specific order
router.post("/send", verifyToken, upload.single("model_file"), (req, res) => {

  console.log("USER:", req.user);
  console.log("BODY:", req.body);
  console.log("FILE RECEIVED:", req.file);

  const sender_user_id = req.user?.user_id || req.user?.id;
  const { receiver_id, order_id, message_text } = req.body;

  // ✅ Handle file safely
  const model_file = req.file
    ? "uploads/models/" + req.file.filename
    : null;

  const preview_image = null;

  if (!receiver_id || !order_id) {
    return res.status(400).json({
      error: "receiver_id and order_id are required"
    });
  }

  if (!message_text && !model_file) {
    return res.status(400).json({
      error: "Message must contain text or a 3D model"
    });
  }

  const sql = `
    INSERT INTO messages 
    (sender_user_id, receiver_user_id, order_id, message_text, preview_image, model_file, created_at)
    VALUES (?, ?, ?, ?, ?, ?, NOW())
  `;

  db.query(sql, [
    sender_user_id,
    receiver_id,
    order_id,
    message_text || "",
    preview_image,
    model_file
  ], (err, result) => {

    if (err) {
      console.error("SQL ERROR:", err);
      return res.status(500).json({ error: err.message });
    }

    res.status(201).json({
      message: "Message sent",
      message_id: result.insertId
    });
  });

});

// Get messages for a specific order
router.get("/:order_id/:otherUserId", verifyToken, (req, res) => {
  const currentUserId = req.user.user_id;
  const { order_id, otherUserId } = req.params;

  const sql = `
    SELECT *
    FROM messages
    WHERE order_id = ?
      AND (
        (sender_user_id = ? AND receiver_user_id = ?)
        OR
        (sender_user_id = ? AND receiver_user_id = ?)
      )
    ORDER BY created_at ASC
  `;

 db.query(
    sql,
    [order_id, currentUserId, otherUserId, otherUserId, currentUserId],
    (err, results) => {
      if (err) {
        console.error("GET ERROR:", err);
        return res.status(500).json({ error: err.message });
      }

      console.log("MESSAGES RETURNED:", results);
      res.json(results);
    }
  );
});
module.exports = router;