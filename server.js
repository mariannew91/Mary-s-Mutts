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
  const { booking_date, spaces_left, action = 'book' } = req.body;
  const amount = Number(spaces_left);

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (!booking_date || booking_date < todayIso) {
    return res.status(400).json({ error: 'Cannot modify past dates' });
  }

  if (action === 'day-off') {
    await pool.query(
      `INSERT INTO day_spaces (booking_date, spaces_left)
       VALUES ($1, -1)
       ON CONFLICT (booking_date)
       DO UPDATE SET spaces_left = -1`,
      [booking_date]
    );
  } else if (action === 'cancel') {
    const existing = await pool.query(
      'SELECT spaces_left FROM day_spaces WHERE booking_date = $1',
      [booking_date]
    );
    const currentSpaces = existing.rows[0]?.spaces_left ?? 4;

    if (currentSpaces < 0) {
      await pool.query(
        `UPDATE day_spaces
         SET spaces_left = 4
         WHERE booking_date = $1`,
        [booking_date]
      );
    } else if (amount > 0) {
      await pool.query(
        `INSERT INTO day_spaces (booking_date, spaces_left)
         VALUES ($1, LEAST(4, $2))
         ON CONFLICT (booking_date)
         DO UPDATE SET spaces_left = LEAST(4, day_spaces.spaces_left + $2)`,
        [booking_date, amount]
      );
    }
  } else {
    await pool.query(
      `INSERT INTO day_spaces (booking_date, spaces_left)
       VALUES ($1, GREATEST(0, 4 - $2))
       ON CONFLICT (booking_date)
       DO UPDATE SET spaces_left = GREATEST(0, day_spaces.spaces_left - $2)`,
      [booking_date, amount]
    );
  }

  res.status(201).json({ ok: true });
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});