const mysql = require('mysql2');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  multipleStatements: true
});

db.connect((err) => {
  if (err) {
    console.error("Database connection failed:", err.message);
    process.exit(1);
  } else {
    console.log("MySQL Connected");
  }
});

const schemaPath = path.join(__dirname, '..', '..', 'schema.sql');
const schema = fs.readFileSync(schemaPath, 'utf8');

db.query(schema, (err, results) => {
  if (err) {
    console.error("Error executing schema:", err);
  } else {
    console.log("Schema executed successfully");
  }
  db.end();
});