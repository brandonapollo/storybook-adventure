const express = require('express');
const { getDb } = require('../db/database');
const { generateTurnResponse, generateCampaignOutline, generateInitialEntities, extractNewEntities, generateVisualProfile, generateSceneImage, summarizeTurns } = require('../services/gemini');
const { synthesizeNarrative } = require('../services/tts');
const { resolveAction, detectActionType, applyPartyStateChanges, saveTurn, getRecentTurns, isCombatAction } = require('../services/gameEngine');
const { buildTurnPrompt } = require('../services/contextBuilder');

const router = express.Router();
const SUMMARY_INTERVAL = 5;

function getCampaignCharacters(campaignId) {
  const db = getDb();
  return db.prepare(`
    SELECT c.*, cc.is_alive as alive_in_campaign, cc.died_at as died_in_campaign, cc.visual_profile
    FROM characters c
    JOIN campaign_characters cc ON cc.character_id = c.id
    WHERE cc.campaign_id = ?
  `).all(campaignId);
}

function getGameStates(campaignId) {
  const rows = getDb().prepare(
    'SELECT * FROM game_states WHERE campaign_id = ?'
  ).all(campaignId);
  return Object.fromEntries(rows.map(r => [r.character_id, r]));
}

// POST /api/game/start — { characterIds: [1, 2], premise: "..." }
router.post('/start', async (req, res) => {
  const { characterIds, premise } = req.body;
  if (!characterIds?.length) return res.status(400).json({ error: 'characterIds array is required' });

  const db = getDb();
  const characters = characterIds
    .map(id => db.prepare('SELECT * FROM characters WHERE id = ?').get(id))
    .filter(Boolean);

  if (characters.length === 0) return res.status(404).json({ error: 'No valid characters found' });

  const outline = await generateCampaignOutline(premise || null, characters);

  const campaignResult = db.prepare(
    'INSERT INTO campaigns (premise, outline) VALUES (?, ?)'
  ).run(premise || null, JSON.stringify(outline));
  const campaignId = campaignResult.lastInsertRowid;

  // Use existing visual profile from character, or generate one with campaign context
  const visualProfiles = await Promise.all(
    characters.map(c => c.visual_profile
      ? Promise.resolve(c.visual_profile)
      : generateVisualProfile(c, outline)
    )
  );

  for (let i = 0; i < characters.length; i++) {
    db.prepare('INSERT INTO campaign_characters (campaign_id, character_id, visual_profile) VALUES (?, ?, ?)').run(campaignId, characters[i].id, visualProfiles[i]);
    db.prepare(`
      INSERT INTO game_states (campaign_id, character_id, health, max_health, xp, level, gold, strength, magic)
      VALUES (?, ?, 65, 65, 0, 1, 50, 10, 10)
    `).run(campaignId, characters[i].id);
  }

  const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
  const gameStates = getGameStates(campaignId);
  const campaignCharacters = getCampaignCharacters(campaignId);

  // Generate initial persistent entities from character descriptions
  const initialEntities = await generateInitialEntities(characters, outline);
  if (Object.keys(initialEntities).length > 0) {
    db.prepare('UPDATE campaigns SET persistent_entities = ? WHERE id = ?')
      .run(JSON.stringify(initialEntities), campaignId);
  }

  const [imageData, audioBase64] = await Promise.all([
    generateSceneImage(outline.openingImagePrompt, characters, initialEntities),
    synthesizeNarrative(outline.openingNarrative).catch(() => null),
  ]);

  const openingChoices = ['Look around and take in our surroundings', 'Check our supplies and gear', 'Find someone to talk to'];
  saveTurn(campaignId, 0, null, outline.openingNarrative, imageData, [], openingChoices);

  db.prepare(`UPDATE campaigns SET current_scene = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(JSON.stringify({ campaignProgress: 'Beginning of Act 1' }), campaignId);

  res.json({
    campaign, characters: campaignCharacters, gameStates,
    narrative: outline.openingNarrative,
    campaignTitle: outline.title,
    campaignHook: outline.hook,
    imageData, choices: openingChoices, audioBase64,
    isResume: false,
  });
});

// POST /api/game/:campaignId/resume — resume an existing campaign
router.post('/:campaignId/resume', (req, res) => {
  const campaignId = parseInt(req.params.campaignId);
  const db = getDb();
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });

  const characters = getCampaignCharacters(campaignId);
  const gameStates = getGameStates(campaignId);
  const lastTurn = getRecentTurns(campaignId, 1)[0];
  const outline = campaign.outline ? JSON.parse(campaign.outline) : null;

  res.json({
    campaign, characters, gameStates,
    narrative: lastTurn?.narrative || null,
    imageData: lastTurn?.image_data || null,
    choices: lastTurn?.choices ? JSON.parse(lastTurn.choices) : [],
    campaignTitle: outline?.title || null,
    campaignHook: outline?.hook || null,
    audioBase64: null,
    isResume: true,
  });
});

// POST /api/game/:campaignId/action
router.post('/:campaignId/action', async (req, res) => {
  const campaignId = parseInt(req.params.campaignId);
  const { action } = req.body;
  if (!action?.trim()) return res.status(400).json({ error: 'action is required' });

  const db = getDb();
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });

  const allCharacters = getCampaignCharacters(campaignId);
  const livingCharacters = allCharacters.filter(c => c.alive_in_campaign);
  if (livingCharacters.length === 0) return res.status(400).json({ error: 'No living characters in campaign' });

  const gameStates = getGameStates(campaignId);
  const recentTurns = getRecentTurns(campaignId, 5);

  let combatResult = null;
  if (isCombatAction(action)) {
    const avgStrength = Math.round(livingCharacters.reduce((s, c) => s + (gameStates[c.id]?.strength || 10), 0) / livingCharacters.length);
    const avgLevel = Math.round(livingCharacters.reduce((s, c) => s + (gameStates[c.id]?.level || 1), 0) / livingCharacters.length);
    const actionType = detectActionType(action);
    const difficulty = 12 + (avgLevel - 1) * 2;
    combatResult = resolveAction(actionType, { strength: avgStrength, magic: avgStrength }, difficulty);
    combatResult.difficulty = difficulty;
  }

  const prompt = buildTurnPrompt({ characters: livingCharacters, gameStates, campaign, recentTurns, playerAction: action, combatResult });
  const geminiResponse = await generateTurnResponse(prompt);

  const updatedStates = applyPartyStateChanges(campaignId, geminiResponse.partyStateChanges || []);

  const persistentEntities = JSON.parse(campaign.persistent_entities || '{}');

  const [imageData, audioBase64] = await Promise.all([
    generateSceneImage(geminiResponse.imagePrompt, livingCharacters, persistentEntities),
    synthesizeNarrative(geminiResponse.narrative).catch(() => null),
  ]);

  const newTurnCount = campaign.turn_count + 1;
  saveTurn(campaignId, newTurnCount, action, geminiResponse.narrative, imageData,
    geminiResponse.partyStateChanges || [], geminiResponse.choices || []);

  db.prepare(`
    UPDATE campaigns SET current_scene = ?, turn_count = ?, updated_at = datetime('now') WHERE id = ?
  `).run(JSON.stringify({ campaignProgress: geminiResponse.campaignProgress }), newTurnCount, campaignId);

  if (newTurnCount % SUMMARY_INTERVAL === 0) {
    const turnsForSummary = getRecentTurns(campaignId, 10);
    summarizeTurns(turnsForSummary, campaign.rolling_summary)
      .then(summary => db.prepare('UPDATE campaigns SET rolling_summary = ? WHERE id = ?').run(summary, campaignId))
      .catch(err => console.error('Summary update failed:', err.message));
  }

  // Detect new recurring entities introduced in this turn and add to the dictionary
  extractNewEntities(geminiResponse.narrative, persistentEntities)
    .then(newEntities => {
      if (Object.keys(newEntities).length > 0) {
        const merged = { ...persistentEntities, ...newEntities };
        db.prepare('UPDATE campaigns SET persistent_entities = ? WHERE id = ?')
          .run(JSON.stringify(merged), campaignId);
        console.log('New entities locked:', Object.keys(newEntities).join(', '));
      }
    })
    .catch(err => console.error('Entity extraction failed:', err.message));

  const refreshedCharacters = getCampaignCharacters(campaignId);
  const allDead = refreshedCharacters.every(c => !c.alive_in_campaign);

  if (allDead) {
    db.prepare(`UPDATE campaigns SET is_active = 0, updated_at = datetime('now') WHERE id = ?`).run(campaignId);
  }

  res.json({
    narrative: geminiResponse.narrative,
    imageData, audioBase64,
    choices: geminiResponse.choices || [],
    gameStates: { ...gameStates, ...updatedStates },
    characters: refreshedCharacters,
    allDead,
    isVictory: geminiResponse.isVictory || false,
    partyStateChanges: geminiResponse.partyStateChanges,
    campaignProgress: geminiResponse.campaignProgress,
    shopOfferings: geminiResponse.shopOfferings || null,
    combatResult,
  });
});

router.post('/:campaignId/shop/buy', (req, res) => {
  const campaignId = parseInt(req.params.campaignId);
  const { characterId, item } = req.body;
  const db = getDb();
  const state = db.prepare('SELECT * FROM game_states WHERE campaign_id = ? AND character_id = ?').get(campaignId, characterId);
  if (!state) return res.status(404).json({ error: 'Character state not found' });
  if (state.gold < item.cost) return res.status(400).json({ error: 'Not enough gold' });

  const inventory = JSON.parse(state.inventory);
  inventory.push({ name: item.name, type: item.type, effect: item.effect });
  db.prepare(`UPDATE game_states SET gold = gold - ?, inventory = ?, updated_at = datetime('now') WHERE campaign_id = ? AND character_id = ?`)
    .run(item.cost, JSON.stringify(inventory), campaignId, characterId);

  res.json(db.prepare('SELECT * FROM game_states WHERE campaign_id = ? AND character_id = ?').get(campaignId, characterId));
});

module.exports = router;
