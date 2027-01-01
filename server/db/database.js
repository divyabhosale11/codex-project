const { DatabaseSync } = require('node:sqlite');
const { mkdirSync } = require('node:fs');
const path = require('node:path');

function openDatabase(filename = path.join(__dirname, '..', '..', 'data', 'tasks.sqlite')) {
  if (filename !== ':memory:') mkdirSync(path.dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    dueDate TEXT NOT NULL DEFAULT '',
    priority TEXT NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')),
    done INTEGER NOT NULL CHECK (done IN (0, 1)),
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  )`);
  return db;
}

module.exports = { openDatabase };
