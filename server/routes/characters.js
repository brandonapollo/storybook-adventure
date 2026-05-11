const express = require('express');
const path = require('path');
const multer = require('multer');
const { getDb } = require('../db/database');
const { extractAppearanceFromPhoto, generateVisualProfile } = require('../services/gemini');

const router = express.Router();

const upload = multer({
  dest: path.join(__dirname, '../../uploads/faces'),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    cb(null, allowed.includes(file.mimetype));
  },
});

router.get('/user/:userId', (req, res) => {
  const characters = getDb()
    .prepare('SELECT * FROM characters WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.params.userId);
  res.json(characters);
});

router.get('/:id', (req, res) => {
  const character = getDb().prepare('SELECT * FROM characters WHERE id = ?').get(req.params.id);
  if (!character) return res.status(404).json({ error: 'Character not found' });
  res.json(character);
});

router.post('/', upload.single('facePhoto'), async (req, res) => {
  const { userId, name, gender, age, description, campaignPremise } = req.body;

  if (!userId || !name?.trim() || !gender || !age) {
    return res.status(400).json({ error: 'userId, name, gender, and age are required' });
  }

  let appearance = null;
  let facePhotoPath = null;

  if (req.file) {
    facePhotoPath = req.file.path;
    try {
      appearance = await extractAppearanceFromPhoto(facePhotoPath);
    } catch (err) {
      console.error('Failed to extract appearance:', err.message);
    }
  }

  const result = getDb().prepare(`
    INSERT INTO characters (user_id, name, gender, age, description, appearance, face_photo_path)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(userId, name.trim(), gender, parseInt(age), description || null, appearance, facePhotoPath);

  const character = getDb().prepare('SELECT * FROM characters WHERE id = ?').get(result.lastInsertRowid);

  // Generate visual profile in background — don't block the response
  generateVisualProfile(character, null)
    .then(profile => {
      getDb().prepare('UPDATE characters SET visual_profile = ? WHERE id = ?').run(profile, character.id);
    })
    .catch(err => console.error('Visual profile generation failed:', err.message));

  res.status(201).json(character);
});

module.exports = router;
