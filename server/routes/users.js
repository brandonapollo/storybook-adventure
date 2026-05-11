const express = require('express');
const { getDb } = require('../db/database');

const router = express.Router();

router.get('/', (req, res) => {
  const users = getDb().prepare('SELECT * FROM users ORDER BY created_at DESC').all();
  res.json(users);
});

router.post('/', (req, res) => {
  const { name } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Name is required' });

  try {
    const result = getDb().prepare('INSERT INTO users (name) VALUES (?)').run(name.trim());
    const user = getDb().prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(user);
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'That name is already taken' });
    }
    throw err;
  }
});

module.exports = router;
