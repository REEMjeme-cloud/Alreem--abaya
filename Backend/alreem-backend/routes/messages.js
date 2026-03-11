const express = require("express");
const router = express.Router();
const db = require("../config/db");
const verifyToken = require("../middleware/auth");

// Send message (customer todesigner)
// Body: { receiver_user_id, message_text }
router.post("/", verifyToken, (req, res) => {
  const sender_user_id = req.user.user_id;
  const { receiver_user_id, message_text } = req.body;

  if (!receiver_user_id || !message_text) {
    return res.status(400).json({ error: "receiver_user_id and message_text are required" });
  }

  const sql = `
    INSERT INTO messages (sender_user_id, receiver_user_id, message_text, created_at)
    VALUES (?, ?, ?, NOW())
  `;

  db.query(sql, [sender_user_id, receiver_user_id, message_text], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });

    res.status(201).json({
      message: "Message sent",
      message_id: result.insertId
    });
  });
});

//  Get conversation between me and another user
router.get("/with/:other_user_id", verifyToken, (req, res) => {
  const myId = req.user.user_id;
  const otherId = req.params.other_user_id;

  const sql = `
    SELECT m.message_id, m.sender_user_id, m.receiver_user_id, m.message_text, m.created_at
    FROM messages m
    WHERE (m.sender_user_id = ? AND m.receiver_user_id = ?)
       OR (m.sender_user_id = ? AND m.receiver_user_id = ?)
    ORDER BY m.created_at ASC
  `;

  db.query(sql, [myId, otherId, otherId, myId], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// ✅ List my chats (people I have messaged with)
router.get("/chats", verifyToken, (req, res) => {
  const myId = req.user.user_id;

  const sql = `
    SELECT 
      u.user_id,
      u.name,
      u.email,
      MAX(m.created_at) AS last_message_time
    FROM messages m
    JOIN users u ON u.user_id = CASE 
      WHEN m.sender_user_id = ? THEN m.receiver_user_id
      ELSE m.sender_user_id
    END
    WHERE m.sender_user_id = ? OR m.receiver_user_id = ?
    GROUP BY u.user_id, u.name, u.email
    ORDER BY last_message_time DESC
  `;

  db.query(sql, [myId, myId, myId], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

module.exports = router;