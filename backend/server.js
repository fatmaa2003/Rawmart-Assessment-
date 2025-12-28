const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
app.use(express.json());
app.use(cors());

const SECRET_KEY = "my_super_simple_key";

const db = new sqlite3.Database('./database.sqlite');

db.serialize(() => {
  db.run("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT UNIQUE, password TEXT)");
  db.run("CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, userId INTEGER, title TEXT, status TEXT DEFAULT 'pending')");
});

// MIDDLEWARE FIX: Handles "Bearer <token>" from Axios
const verifyToken = (req, res, next) => {
  let token = req.headers['authorization'];
  if (!token) return res.status(403).send("Token required");

  if (token.startsWith('Bearer ')) {
    token = token.slice(7, token.length);
  }

  jwt.verify(token, SECRET_KEY, (err, decoded) => {
    if (err) return res.status(401).send("Invalid Token");
    req.userId = decoded.id;
    next();
  });
};

app.post('/register', (req, res) => {
  const { name, email, password } = req.body;
  const hashedPass = bcrypt.hashSync(password, 8);
  db.run("INSERT INTO users (name, email, password) VALUES (?, ?, ?)", [name, email, hashedPass], function(err) {
    if (err) return res.status(400).send({ message: "Email already exists" });
    res.send({ message: "User registered!" });
  });
});

app.post('/login', (req, res) => {
  const { email, password } = req.body;
  db.get("SELECT * FROM users WHERE email = ?", [email], (err, user) => {
    if (!user || !bcrypt.compareSync(password, user.password)) 
        return res.status(401).send({ message: "Invalid credentials" });
    
    const token = jwt.sign({ id: user.id }, SECRET_KEY, { expiresIn: '1d' });
    res.send({ token });
  });
});

app.get('/tasks', verifyToken, (req, res) => {
  db.all("SELECT * FROM tasks WHERE userId = ?", [req.userId], (err, rows) => {
    res.send(rows);
  });
});

app.post('/tasks', verifyToken, (req, res) => {
  db.run("INSERT INTO tasks (userId, title) VALUES (?, ?)", [req.userId, req.body.title], function(err) {
    res.send({ id: this.lastID, title: req.body.title, status: 'pending' });
  });
});

// ADDED: UPDATE TASK (For your Pending/In Progress/Done buttons)
app.put('/tasks/:id', verifyToken, (req, res) => {
  const { status } = req.body;
  db.run("UPDATE tasks SET status = ? WHERE id = ? AND userId = ?", [status, req.params.id, req.userId], function(err) {
    res.send({ message: "Updated" });
  });
});

app.delete('/tasks/:id', verifyToken, (req, res) => {
  db.run("DELETE FROM tasks WHERE id = ? AND userId = ?", [req.params.id, req.userId], function(err) {
    res.send({ message: "Deleted" });
  });
});

app.listen(5000, () => console.log("Backend running on http://localhost:5000"));