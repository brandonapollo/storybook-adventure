const Database = require('better-sqlite3');
const path = require('path');
const { initSchema } = require('./schema');

const DB_PATH = path.join(__dirname, '../../adventure-game.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema(db);
  }
  return db;
}

module.exports = { getDb };
