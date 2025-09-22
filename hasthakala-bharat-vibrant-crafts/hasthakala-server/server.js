// server.js
import express from 'express';
import cors from 'cors';
import sqlite3 from 'sqlite3';
import dotenv from 'dotenv';
import chatRoute from './routes/chat.js'; // AI chatbot
import reviewRoute from './routes/reviews.js'; // Reviews route
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- Initialize SQLite ---
const sqlite = sqlite3.verbose();
const db = new sqlite.Database(path.join(__dirname, 'hasthakala.db'), (err) => {
  if (err) {
    console.error('❌ Error opening database:', err.message);
  } else {
    console.log('✅ Connected to SQLite database');
  }
});

// --- Express setup ---
const app = express();
const PORT = process.env.PORT || 5000;

// --- CORS setup ---
app.use(cors({
  origin: [
    'http://localhost:5173', // local Vite frontend
    'https://hasthakala-bharat.vercel.app' // deployed frontend
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- Routes ---
app.use('/api/reviews', reviewRoute);
app.use('/chat', chatRoute);

// --- Ensure users table exists ---
db.run(
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT
  )`,
  (err) => {
    if (err) console.error('❌ Error creating users table:', err.message);
    else console.log('✅ Users table is ready');
  }
);

// --- Ensure reviews table exists ---
db.run(
  `CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    comment TEXT NOT NULL,
    rating INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  (err) => {
    if (err) console.error('❌ Error creating reviews table:', err.message);
    else console.log('✅ Reviews table is ready');
  }
);

// --- Default test route ---
app.get('/', (req, res) => {
  res.send('🎉 API is working!');
});

// --- Register endpoint ---
app.post('/register', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password are required.' });

  const query = `INSERT INTO users (username, password) VALUES (?, ?)`;
  db.run(query, [username, password], function (err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) return res.status(409).json({ error: 'Username already exists.' });
      return res.status(500).json({ error: 'Database error.' });
    }
    res.status(201).json({ message: 'User registered successfully!', userId: this.lastID });
  });
});

// --- Login endpoint ---
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password are required.' });

  const query = `SELECT * FROM users WHERE username = ? AND password = ?`;
  db.get(query, [username, password], (err, row) => {
    if (err) return res.status(500).json({ error: 'Database error.' });
    if (!row) return res.status(401).json({ error: 'Invalid username or password.' });

    // ✅ You can add a JWT token here later if needed
    res.json({ message: 'Login successful!' });
  });
});

// --- Start server ---
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});

// --- Graceful shutdown ---
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) console.error('❌ Error closing DB connection:', err.message);
    console.log('🛑 Closed the database connection.');
    process.exit(0);
  });
});
