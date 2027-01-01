const { randomUUID } = require('node:crypto');
const { selectTasks, taskAnalytics } = require('./task-views');

function createHostedTaskService(client) {
  let initialized;
  function ready() {
    if (!initialized) {
      initialized = client.batch([
        `CREATE TABLE IF NOT EXISTS projects (
          id TEXT PRIMARY KEY, name TEXT NOT NULL, createdAt TEXT NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS tasks (
          id TEXT PRIMARY KEY, title TEXT NOT NULL, dueDate TEXT NOT NULL DEFAULT '',
          priority TEXT NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')),
          done INTEGER NOT NULL CHECK (done IN (0, 1)),
          createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL,
          projectId TEXT REFERENCES projects(id) ON DELETE SET NULL, completedAt TEXT
        )`
      ], 'write').catch(error => { initialized = undefined; throw error; });
    }
    return initialized;
  }
  async function execute(sql, args = []) {
    await ready();
    return client.execute({ sql, args });
  }
  async function batch(statements) {
    await ready();
    return client.batch(statements, 'write');
  }
  function fromRow(row) {
    return row ? { ...row, done: Boolean(row.done) } : null;
  }
  async function find(id) {
    return fromRow((await execute('SELECT * FROM tasks WHERE id = ?', [id])).rows[0]);
  }
  const insertSql = 'INSERT INTO tasks (id, title, dueDate, priority, done, createdAt, updatedAt, projectId, completedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)';
  function newTask(data, id = randomUUID()) {
    const now = new Date().toISOString();
    return { id, title: data.title, dueDate: data.dueDate, priority: data.priority,
      done: Boolean(data.done), createdAt: now, updatedAt: now,
      projectId: data.projectId || null, completedAt: data.done ? now : null };
  }
  function insertArgs(task) {
    return [task.id, task.title, task.dueDate, task.priority, Number(task.done),
      task.createdAt, task.updatedAt, task.projectId, task.completedAt];
  }
  async function create(data, id) {
    const task = newTask(data, id);
    await execute(insertSql, insertArgs(task));
    return task;
  }
  async function patch(id, data) {
    const task = await find(id);
    if (!task) return null;
    const next = { ...task, ...data, updatedAt: new Date().toISOString() };
    next.completedAt = next.done ? (task.completedAt || next.updatedAt) : null;
    await execute('UPDATE tasks SET title = ?, dueDate = ?, priority = ?, done = ?, updatedAt = ?, projectId = ?, completedAt = ? WHERE id = ?',
      [next.title, next.dueDate, next.priority, Number(next.done), next.updatedAt, next.projectId || null, next.completedAt, id]);
    return next;
  }
  async function list(filter = 'all', priority = 'all', sort = 'newest', search = '', project = 'all') {
    const rows = (await execute('SELECT * FROM tasks')).rows.map(fromRow);
    return selectTasks(rows, filter, priority, sort, search, project);
  }
  async function listProjects() {
    return (await execute('SELECT * FROM projects ORDER BY name COLLATE NOCASE')).rows.map(row => ({ ...row }));
  }
  async function createProject(name) {
    const project = { id: randomUUID(), name, createdAt: new Date().toISOString() };
    await execute('INSERT INTO projects (id, name, createdAt) VALUES (?, ?, ?)', [project.id, name, project.createdAt]);
    return project;
  }
  async function removeProject(id) {
    const results = await batch([
      { sql: 'UPDATE tasks SET projectId = NULL WHERE projectId = ?', args: [id] },
      { sql: 'DELETE FROM projects WHERE id = ?', args: [id] }
    ]);
    return Boolean(results[1].rowsAffected);
  }
  async function hasProject(id) {
    return !id || Boolean((await execute('SELECT id FROM projects WHERE id = ?', [id])).rows.length);
  }
  async function importTasks(tasks) {
    if (!tasks.length) return { imported: 0, duplicates: 0 };
    const statements = tasks.map(data => ({
      sql: insertSql.replace('INSERT INTO', 'INSERT OR IGNORE INTO'),
      args: insertArgs(newTask(data, data.id))
    }));
    const results = await batch(statements);
    const imported = results.reduce((sum, result) => sum + result.rowsAffected, 0);
    return { imported, duplicates: tasks.length - imported };
  }
  async function remove(id) {
    return Boolean((await execute('DELETE FROM tasks WHERE id = ?', [id])).rowsAffected);
  }
  async function analytics(today) { return taskAnalytics(await list(), today); }
  return { find, create, patch, list, importTasks, listProjects, createProject, removeProject, hasProject, analytics, remove };
}

module.exports = { createHostedTaskService };
