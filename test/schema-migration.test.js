const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { openDatabase } = require('../server/db/database');
const { createTaskService } = require('../server/services/tasks');

test('migrates existing tasks without losing completion or assigning a project', () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'task-schema-'));
  const file = path.join(directory, 'tasks.sqlite');
  let db;
  try {
    db = new DatabaseSync(file);
    db.exec(`CREATE TABLE tasks (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, dueDate TEXT NOT NULL DEFAULT '',
      priority TEXT NOT NULL, done INTEGER NOT NULL, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
    )`);
    db.prepare('INSERT INTO tasks VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      'legacy', 'Review notes', '', 'Medium', 1, '2025-01-01T00:00:00.000Z', '2025-01-02T00:00:00.000Z'
    );
    db.close();
    db = openDatabase(file);
    const task = createTaskService(db).find('legacy');
    assert.equal(task.done, true);
    assert.equal(task.projectId, null);
    assert.equal(task.completedAt, '2025-01-02T00:00:00.000Z');
  } finally {
    if (db?.isOpen) db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
