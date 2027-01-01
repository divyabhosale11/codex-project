const test = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { openDatabase } = require('../server/db/database');
const { createTaskService } = require('../server/services/tasks');
const { validateTask } = require('../server/validation/tasks');

test('persists tasks across database reopen and sorts by priority and due date', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'dashboard-tasks-'));
  const file = path.join(dir, 'tasks.sqlite');
  let db;
  try {
    db = openDatabase(file);
    const service = createTaskService(db);
    service.create(validateTask({ title: 'Later', priority: 'Low', dueDate: '2028-12-01' }));
    service.create(validateTask({ title: 'Soon', priority: 'High', dueDate: '2028-01-01' }));
    db.close();
    db = openDatabase(file);
    const reopened = createTaskService(db);
    assert.deepEqual(reopened.list('all', 'all', 'due').map(t => t.title), ['Soon', 'Later']);
    assert.deepEqual(reopened.list('all', 'all', 'priority').map(t => t.title), ['Soon', 'Later']);
  } finally {
    if (db) db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
