const express = require('express');
const { getDb } = require('../db/database');

const router = express.Router();

// GET /api/campaigns/user/:userId — all campaigns containing any of this user's characters
router.get('/user/:userId', (req, res) => {
  const campaigns = getDb().prepare(`
    SELECT DISTINCT
      ca.*,
      GROUP_CONCAT(c.name, ', ') as party_names
    FROM campaigns ca
    JOIN campaign_characters cc ON cc.campaign_id = ca.id
    JOIN characters c ON c.id = cc.character_id
    WHERE c.user_id = ?
    GROUP BY ca.id
    ORDER BY ca.updated_at DESC
  `).all(req.params.userId);

  const result = campaigns.map(camp => {
    const chars = getDb().prepare(`
      SELECT c.*, cc.is_alive as alive_in_campaign
      FROM characters c
      JOIN campaign_characters cc ON cc.character_id = c.id
      WHERE cc.campaign_id = ?
    `).all(camp.id);

    const outline = camp.outline ? JSON.parse(camp.outline) : null;
    return {
      ...camp,
      outline,
      title: outline?.title || 'Untitled Campaign',
      characters: chars,
    };
  });

  res.json(result);
});

module.exports = router;
