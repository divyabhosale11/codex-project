const { DatabaseSync } = require('node:sqlite');
const { mkdirSync } = require('node:fs');
const path = require('node:path');

function openDatabase(filename = path.join(__dirname, '..', '..', 'data', 'tasks.sqlite')) {
  if (filename !== ':memory:') mkdirSync(path.dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(`CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    createdAt TEXT NOT NULL
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    dueDate TEXT NOT NULL DEFAULT '',
    priority TEXT NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')),
    done INTEGER NOT NULL CHECK (done IN (0, 1)),
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  )`);
  const columns = db.prepare('PRAGMA table_info(tasks)').all().map(column => column.name);
  if (!columns.includes('projectId')) db.exec('ALTER TABLE tasks ADD COLUMN projectId TEXT REFERENCES projects(id) ON DELETE SET NULL');
  if (!columns.includes('completedAt')) {
    db.exec('ALTER TABLE tasks ADD COLUMN completedAt TEXT');
    db.exec('UPDATE tasks SET completedAt = updatedAt WHERE done = 1');
  }
  return db;
}

module.exports = { openDatabase };
