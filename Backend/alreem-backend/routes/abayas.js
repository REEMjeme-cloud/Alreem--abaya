const express = require("express");
const router = express.Router();
const db = require("../config/db");
const verifyToken = require("../middleware/auth");
const isDesigner = require("../middleware/isDesigner");
const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueName = Date.now() + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const upload = multer({ storage });

// CREATE ABAYA
router.post("/", upload.single("image"), verifyToken, isDesigner, (req, res) => {
  console.log("POST /api/abayas called");
  console.log("req.user:", req.user);
  console.log("req.body:", req.body);
  console.log("req.file:", req.file);

  const abaya_name = req.body?.abaya_name;
  const fabric_type = req.body?.fabric_type;
  const price = req.body?.price;
  const description = req.body?.description;
  const user_id = req.user?.user_id;
  const image_url = req.file ? `/uploads/${req.file.filename}` : null;

  if (!abaya_name || !fabric_type || !price || !description) {
    return res.status(400).json({ error: "Missing form fields" });
  }

  if (!user_id) {
    return res.status(401).json({ error: "User not found in token" });
  }

  const profileSql = "SELECT designer_id FROM designer_profiles WHERE user_id = ?";

  db.query(profileSql, [user_id], (profileErr, profileResults) => {
    if (profileErr) {
      console.error("Designer profile lookup error:", profileErr);
      return res.status(500).json({ error: profileErr.message });
    }

    if (profileResults.length > 0 && profileResults[0].designer_id) {
      const designer_id = profileResults[0].designer_id;
      insertAbaya(designer_id);
    } else {
      const createProfileSql = `
        INSERT INTO designer_profiles (user_id, portfolio, created_at, updated_at)
        VALUES (?, '', NOW(), NOW())
      `;

      db.query(createProfileSql, [user_id], (createErr, createResult) => {
        if (createErr) {
          console.error("Create profile error:", createErr);
          return res.status(500).json({ error: "Failed to create designer profile: " + createErr.message });
        }

        const designer_id = createResult.insertId;
        insertAbaya(designer_id);
      });
    }

    function insertAbaya(designer_id) {
      const sql = `
        INSERT INTO abayas
        (designer_id, abaya_name, fabric_type, price, description, image_url, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;

      db.query(
        sql,
        [designer_id, abaya_name, fabric_type, price, description, image_url],
        (err, result) => {
          if (err) {
            console.error("Create abaya error:", err);
            return res.status(500).json({ error: err.message });
          }

          res.status(201).json({
            message: "Abaya created successfully",
            abaya_id: result.insertId,
            image_url
          });
        }
      );
    }
  });
});

// GET ALL ABAYAS
router.get("/", (req, res) => {
  const sql = `
    SELECT a.*, u.name AS designer_name
    FROM abayas a
    JOIN designer_profiles dp ON a.designer_id = dp.designer_id
    JOIN users u ON dp.user_id = u.user_id
    ORDER BY a.created_at DESC
  `;


  db.query(sql, (err, results) => {
    if (err) {
      console.error("GET abayas error:", err);
      return res.status(500).json({ error: "Database error" });
    }

    res.json(results);
  });
});

router.get("/my/list", verifyToken, isDesigner, (req, res) => {
  const user_id = req.user.user_id;

  const profileSql = "SELECT designer_id FROM designer_profiles WHERE user_id = ?";

  db.query(profileSql, [user_id], (profileErr, profileResults) => {
    if (profileErr) {
      console.error("Designer profile lookup error:", profileErr);
      return res.status(500).json({ error: profileErr.message });
    }

    if (profileResults.length === 0) {
      return res.status(404).json({ error: "Designer profile not found" });
    }

    const designer_id = profileResults[0].designer_id;

    const sql = `
      SELECT *
      FROM abayas
      WHERE designer_id = ?
      ORDER BY created_at DESC
    `;

    db.query(sql, [designer_id], (err, results) => {
      if (err) {
        console.error("Get my abayas error:", err);
        return res.status(500).json({ error: err.message });
      }

      res.json(results);
    });
  });
});

// GET SINGLE ABAYA
router.get("/:id", (req, res) => {

  const sql = `
    SELECT a.*, u.name AS designer_name
    FROM abayas a
    JOIN designer_profiles dp ON a.designer_id = dp.designer_id
    JOIN users u ON dp.user_id = u.user_id
    WHERE a.abaya_id = ?
  `;

  db.query(sql, [req.params.id], (err, results) => {

    if (err) {
      console.error("Get abaya error:", err);
      return res.status(500).json({ error: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ error: "Abaya not found" });
    }

    res.json(results[0]);

  });

});

// UPDATE ABAYA
router.put("/:id", verifyToken, isDesigner, (req, res) => {
  const {abaya_name, fabric_type, price, description } = req.body;
  const user_id = req.user?.user_id;

  if (!abaya_name || !fabric_type || !price || !description) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  if (!user_id) {
    return res.status(401).json({ error: "User not found in token" });
  }

  // Get designer_id from user profile
  const profileSql = "SELECT designer_id FROM designer_profiles WHERE user_id = ?";

  db.query(profileSql, [user_id], (profileErr, profileResults) => {
    if (profileErr) {
      console.error("Designer profile lookup error:", profileErr);
      return res.status(500).json({ error: profileErr.message });
    }

    if (profileResults.length === 0) {
      return res.status(404).json({ error: "Designer profile not found" });
    }

    const designer_id = profileResults[0].designer_id;

    // Check if the abaya belongs to this designer
    const checkAbayaSql = "SELECT abaya_id FROM abayas WHERE abaya_id = ? AND designer_id = ?";
    db.query(checkAbayaSql, [req.params.id, designer_id], (checkErr, checkResults) => {
      if (checkErr) {
        return res.status(500).json({ error: checkErr.message });
      }
      if (checkResults.length === 0) {
        return res.status(403).json({ error: "Access denied. You can only update your own abayas." });
      }

      const sql = `
        UPDATE abayas
        SET abaya_name=?, fabric_type=?, price=?, description=?, updated_at=NOW()
        WHERE abaya_id=?
      `;

      db.query(
        sql,
        [abaya_name, fabric_type, price, description, req.params.id],
        (err) => {
          if (err) {
            return res.status(500).json({ error: "Database error" });
          }

          res.json({ message: "Abaya updated successfully" });
        }
      );
    });
  });
});

// DELETE ABAYA
router.delete("/:id", verifyToken, isDesigner, (req, res) => {
  const user_id = req.user?.user_id;

  if (!user_id) {
    return res.status(401).json({ error: "User not found in token" });
  }

  // Get designer_id from user profile
  const profileSql = "SELECT designer_id FROM designer_profiles WHERE user_id = ?";

  db.query(profileSql, [user_id], (profileErr, profileResults) => {
    if (profileErr) {
      console.error("Designer profile lookup error:", profileErr);
      return res.status(500).json({ error: profileErr.message });
    }

    if (profileResults.length === 0) {
      return res.status(404).json({ error: "Designer profile not found" });
    }

    const designer_id = profileResults[0].designer_id;

    // Check if the abaya belongs to this designer
    const checkAbayaSql = "SELECT abaya_id FROM abayas WHERE abaya_id = ? AND designer_id = ?";
    db.query(checkAbayaSql, [req.params.id, designer_id], (checkErr, checkResults) => {
      if (checkErr) {
        return res.status(500).json({ error: checkErr.message });
      }
      if (checkResults.length === 0) {
        return res.status(403).json({ error: "Access denied. You can only delete your own abayas." });
      }

      db.query(
        "DELETE FROM abayas WHERE abaya_id = ?",
        [req.params.id],
        (err) => {
          if (err) {
            return res.status(500).json({ error: "Database error" });
          }

          res.json({ message: "Abaya deleted successfully" });
        }
      );
    });
  });
});
  

    // Helper function to insert abaya
    function insertAbaya(designer_id) {
      const sql = `
        INSERT INTO abayas
        (designer_id, abaya_name, fabric_type, price, description, image_url, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;

      db.query(
        sql,
        [designer_id, abaya_name, fabric_type, price, description, image_url],
        (err, result) => {
          if (err) {
            console.error("Create abaya error:", err);
            return res.status(500).json({ error: err.message });
          }

          res.status(201).json({
            message: "Abaya created successfully",
            abaya_id: result.insertId,
            image_url
          });
        }
      );
    }


// GET ALL ABAYAS
router.get("/", (req, res) => {
  const sql = `
    SELECT a.*, u.name AS designer_name
    FROM abayas a
    JOIN designer_profiles dp ON a.designer_id = dp.designer_id
    JOIN users u ON dp.user_id = u.user_id
    ORDER BY a.created_at DESC
  `;


  db.query(sql, (err, results) => {
    if (err) {
      console.error("GET abayas error:", err);
      return res.status(500).json({ error: "Database error" });
    }

    res.json(results);
  });
});

router.get("/my/list", verifyToken, isDesigner, (req, res) => {
  const user_id = req.user.user_id;

  const profileSql = "SELECT designer_id FROM designer_profiles WHERE user_id = ?";

  db.query(profileSql, [user_id], (profileErr, profileResults) => {
    if (profileErr) {
      console.error("Designer profile lookup error:", profileErr);
      return res.status(500).json({ error: profileErr.message });
    }

    if (profileResults.length === 0) {
      return res.status(404).json({ error: "Designer profile not found" });
    }

    const designer_id = profileResults[0].designer_id;

    const sql = `
      SELECT *
      FROM abayas
      WHERE designer_id = ?
      ORDER BY created_at DESC
    `;

    db.query(sql, [designer_id], (err, results) => {
      if (err) {
        console.error("Get my abayas error:", err);
        return res.status(500).json({ error: err.message });
      }

      res.json(results);
    });
  });
});

// GET SINGLE ABAYA
router.get("/:id", (req, res) => {

  const sql = `
    SELECT a.*, u.name AS designer_name
    FROM abayas a
    JOIN designer_profiles dp ON a.designer_id = dp.designer_id
    JOIN users u ON dp.user_id = u.user_id
    WHERE a.abaya_id = ?
  `;

  db.query(sql, [req.params.id], (err, results) => {

    if (err) {
      console.error("Get abaya error:", err);
      return res.status(500).json({ error: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ error: "Abaya not found" });
    }

    res.json(results[0]);

  });

});

// UPDATE ABAYA
router.put("/:id", verifyToken, isDesigner, (req, res) => {
  const {abaya_name, fabric_type, price, description } = req.body;
  const user_id = req.user?.user_id;

  if (!abaya_name || !fabric_type || !price || !description) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  if (!user_id) {
    return res.status(401).json({ error: "User not found in token" });
  }

  // Get designer_id from user profile
  const profileSql = "SELECT designer_id FROM designer_profiles WHERE user_id = ?";

  db.query(profileSql, [user_id], (profileErr, profileResults) => {
    if (profileErr) {
      console.error("Designer profile lookup error:", profileErr);
      return res.status(500).json({ error: profileErr.message });
    }

    if (profileResults.length === 0) {
      return res.status(404).json({ error: "Designer profile not found" });
    }

    const designer_id = profileResults[0].designer_id;

    // Check if the abaya belongs to this designer
    const checkAbayaSql = "SELECT abaya_id FROM abayas WHERE abaya_id = ? AND designer_id = ?";
    db.query(checkAbayaSql, [req.params.id, designer_id], (checkErr, checkResults) => {
      if (checkErr) {
        return res.status(500).json({ error: checkErr.message });
      }
      if (checkResults.length === 0) {
        return res.status(403).json({ error: "Access denied. You can only update your own abayas." });
      }

      const sql = `
        UPDATE abayas
        SET abaya_name=?, fabric_type=?, price=?, description=?, updated_at=NOW()
        WHERE abaya_id=?
      `;

      db.query(
        sql,
        [abaya_name, fabric_type, price, description, req.params.id],
        (err) => {
          if (err) {
            return res.status(500).json({ error: "Database error" });
          }

          res.json({ message: "Abaya updated successfully" });
        }
      );
    });
  });
});

// DELETE ABAYA
router.delete("/:id", verifyToken, isDesigner, (req, res) => {
  const user_id = req.user?.user_id;

  if (!user_id) {
    return res.status(401).json({ error: "User not found in token" });
  }

  if (!req.params.id) {
    return res.status(400).json({ error: "Abaya ID is required" });
  }

  const profileSql = "SELECT designer_id FROM designer_profiles WHERE user_id = ?";

  db.query(profileSql, [user_id], (profileErr, profileResults) => {
    if (profileErr) {
      console.error("Designer profile lookup error:", profileErr);
      return res.status(500).json({ error: profileErr.message });
    }

    if (profileResults.length === 0) {
      return res.status(404).json({ error: "Designer profile not found" });
    }

    const designer_id = profileResults[0].designer_id;

    const checkAbayaSql = `
      SELECT abaya_id 
      FROM abayas 
      WHERE abaya_id = ? AND designer_id = ?
    `;

    db.query(checkAbayaSql, [req.params.id, designer_id], (checkErr, checkResults) => {
      if (checkErr) {
        return res.status(500).json({ error: checkErr.message });
      }

      if (checkResults.length === 0) {
        return res.status(403).json({
          error: "Access denied. You can only delete your own abayas."
        });
      }

      db.query(
        "DELETE FROM abayas WHERE abaya_id = ?",
        [req.params.id],
        (err) => {
          if (err) {
            return res.status(500).json({ error: "Database error" });
          }

          res.json({ message: "Abaya deleted successfully" });
        }
      );
    });
  });
});

module.exports = router;