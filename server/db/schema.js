function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      premise TEXT,
      outline TEXT,
      rolling_summary TEXT NOT NULL DEFAULT '',
      current_scene TEXT,
      persistent_entities TEXT NOT NULL DEFAULT '{}',
      turn_count INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- junction: which characters are in which campaign, and their campaign-scoped death status
    CREATE TABLE IF NOT EXISTS campaign_characters (
      campaign_id INTEGER NOT NULL REFERENCES campaigns(id),
      character_id INTEGER NOT NULL REFERENCES characters(id),
      is_alive INTEGER NOT NULL DEFAULT 1,
      died_at TEXT,
      visual_profile TEXT,
      PRIMARY KEY (campaign_id, character_id)
    );

    CREATE TABLE IF NOT EXISTS characters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      name TEXT NOT NULL,
      gender TEXT NOT NULL,
      age INTEGER NOT NULL,
      description TEXT,
      appearance TEXT,
      visual_profile TEXT,
      face_photo_path TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- stats are scoped per (campaign, character) — fresh each campaign
    CREATE TABLE IF NOT EXISTS game_states (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      campaign_id INTEGER NOT NULL REFERENCES campaigns(id),
      character_id INTEGER NOT NULL REFERENCES characters(id),
      health INTEGER NOT NULL DEFAULT 65,
      max_health INTEGER NOT NULL DEFAULT 65,
      xp INTEGER NOT NULL DEFAULT 0,
      level INTEGER NOT NULL DEFAULT 1,
      gold INTEGER NOT NULL DEFAULT 50,
      strength INTEGER NOT NULL DEFAULT 10,
      magic INTEGER NOT NULL DEFAULT 10,
      inventory TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (campaign_id, character_id)
    );

    CREATE TABLE IF NOT EXISTS turns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      campaign_id INTEGER NOT NULL REFERENCES campaigns(id),
      turn_number INTEGER NOT NULL,
      player_action TEXT,
      narrative TEXT,
      image_data TEXT,
      state_changes TEXT,
      choices TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

module.exports = { initSchema };
