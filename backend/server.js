const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();

const app = express();
app.use(cors());
app.use(express.json());

const db = new sqlite3.Database('./database.sqlite');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL)`);
  db.run(`CREATE TABLE IF NOT EXISTS drives (id INTEGER PRIMARY KEY AUTOINCREMENT, model_number TEXT NOT NULL, power_kw REAL, voltage_type TEXT, description TEXT)`);
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const timestamp = new Date().toLocaleString();
  
  console.log(`\n--- New Login Attempt ---`);
  console.log(`Email provided: "${email}"`);
  console.log(`Password provided: "${password}"`);

  db.get(`SELECT * FROM users WHERE email = ?`, [email.trim()], (err, row) => {
    if (err) {
      console.error("Database Error:", err.message);
      return res.status(500).json({ success: false, error: err.message });
    }
    
    if (!row) {
      console.log("Result: USER NOT FOUND in database.");
      return res.status(401).json({ success: false, message: "User not found" });
    }

    if (row.password !== password) {
      console.log(`Result: PASSWORD MISMATCH. (DB has: "${row.password}")`);
      return res.status(401).json({ success: false, message: "Incorrect password" });
    }

    db.run(`UPDATE users SET last_login = ? WHERE email = ?`, [timestamp, email], (err) => {
    // Force the database to write to disk immediately
    db.run("PRAGMA wal_checkpoint(FULL);"); 
    
    console.log(`SUCCESS: Timestamp written for ${email}`);
    res.json({ success: true, user: { email, last_login: timestamp } });
});
  });
});


app.get('/api/drives', (req, res) => {
  db.all(`SELECT * FROM drives`, [], (err, rows) => {
    res.json(rows);
  });
});

app.listen(5000);
