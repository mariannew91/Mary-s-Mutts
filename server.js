require('dotenv').config();
const express = require('express');
const path = require('path');
const app = express();
app.use(express.json());
const { Pool } = require('pg');
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
});
app.use(express.static(__dirname));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});
app.post('/login', (req, res) => {
    const { password } = req.body;

    if (password === 'admin123') {
        res.json({ userType: 'admin' });
    } else if (password === 'owner123') {
        res.json({ userType: 'owner' });
    } else {
        res.status(401).json({ error: 'Invalid password' });
    }
});
app.get('/days', async (req, res) => {
  const result = await pool.query('SELECT booking_date, spaces_left FROM day_spaces ORDER BY booking_date');
  res.json(result.rows);
});
app.post('/days', async (req, res) => {
  const { booking_date, spaces_left } = req.body;
  const bookedSpaces = Number(spaces_left);

  await pool.query(
    `INSERT INTO day_spaces (booking_date, spaces_left)
     VALUES ($1, GREATEST(0, 6 - $2))
     ON CONFLICT (booking_date)
     DO UPDATE SET spaces_left = GREATEST(0, day_spaces.spaces_left - $2)`,
    [booking_date, bookedSpaces]
  );
  res.status(201).json({ ok: true });
});
app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});