const { getDb } = require('../db/database');

const XP_PER_LEVEL = [0, 0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000];
const MAX_LEVEL = 10;

const COMBAT_KEYWORDS = ['attack', 'fight', 'strike', 'stab', 'shoot', 'cast', 'punch', 'kick', 'slash', 'hit', 'battle', 'charge'];

function rollD20() { return Math.floor(Math.random() * 20) + 1; }
function getModifier(stat) { return Math.floor((stat - 10) / 2); }
function computeLevel(xp) {
  for (let lvl = MAX_LEVEL; lvl >= 1; lvl--) {
    if (xp >= XP_PER_LEVEL[lvl]) return lvl;
  }
  return 1;
}

function resolveAction(actionType, characterStats, difficulty = 12) {
  const roll = rollD20();
  const modifier = actionType === 'magic'
    ? getModifier(characterStats.magic)
    : getModifier(characterStats.strength);
  const total = roll + modifier;
  return { roll, modifier, total, success: total >= difficulty, isCritical: roll === 20, isFumble: roll === 1 };
}

function detectActionType(action) {
  const magicKeywords = ['cast', 'spell', 'magic', 'summon', 'enchant', 'curse', 'heal', 'teleport'];
  return magicKeywords.some(k => action.toLowerCase().includes(k)) ? 'magic' : 'physical';
}

function isCombatAction(action) {
  return COMBAT_KEYWORDS.some(k => action.toLowerCase().includes(k));
}

function applyPartyStateChanges(campaignId, partyStateChanges) {
  const db = getDb();
  const updatedStates = {};

  for (const changes of partyStateChanges) {
    const { characterId, healthDelta = 0, xpGained = 0, goldDelta = 0,
      strengthDelta = 0, magicDelta = 0, itemsFound = [], itemsConsumed = [], isDead = false } = changes;

    const state = db.prepare(
      'SELECT * FROM game_states WHERE campaign_id = ? AND character_id = ?'
    ).get(campaignId, characterId);
    if (!state) continue;

    const inventory = JSON.parse(state.inventory);
    const newHealth = Math.min(state.max_health, Math.max(0, state.health + healthDelta));
    const newXp = state.xp + xpGained;
    const newGold = Math.max(0, state.gold + goldDelta);
    const newStrength = Math.max(1, state.strength + strengthDelta);
    const newMagic = Math.max(1, state.magic + magicDelta);
    const newLevel = computeLevel(newXp);
    const newMaxHealth = newLevel > state.level ? state.max_health + 10 : state.max_health;
    const actualHealth = newLevel > state.level ? Math.min(newMaxHealth, newHealth + 10) : newHealth;
    const updatedInventory = [
      ...inventory.filter(item => !itemsConsumed.includes(item.name)),
      ...itemsFound,
    ];

    db.prepare(`
      UPDATE game_states SET
        health = ?, max_health = ?, xp = ?, level = ?,
        gold = ?, strength = ?, magic = ?,
        inventory = ?, updated_at = datetime('now')
      WHERE campaign_id = ? AND character_id = ?
    `).run(actualHealth, newMaxHealth, newXp, newLevel, newGold, newStrength, newMagic,
      JSON.stringify(updatedInventory), campaignId, characterId);

    // Death is campaign-scoped — only marks them dead in this campaign
    if (isDead || actualHealth <= 0) {
      db.prepare(`
        UPDATE campaign_characters SET is_alive = 0, died_at = datetime('now')
        WHERE campaign_id = ? AND character_id = ?
      `).run(campaignId, characterId);
    }

    updatedStates[characterId] = db.prepare(
      'SELECT * FROM game_states WHERE campaign_id = ? AND character_id = ?'
    ).get(campaignId, characterId);
  }

  return updatedStates;
}

function saveTurn(campaignId, turnNumber, playerAction, narrative, imageData, stateChanges, choices) {
  getDb().prepare(`
    INSERT INTO turns (campaign_id, turn_number, player_action, narrative, image_data, state_changes, choices)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(campaignId, turnNumber, playerAction, narrative, imageData,
    JSON.stringify(stateChanges), JSON.stringify(choices));
}

function getRecentTurns(campaignId, limit = 5) {
  return getDb().prepare(
    'SELECT * FROM turns WHERE campaign_id = ? ORDER BY turn_number DESC LIMIT ?'
  ).all(campaignId, limit);
}

module.exports = {
  resolveAction, detectActionType, applyPartyStateChanges,
  saveTurn, getRecentTurns, isCombatAction,
};
