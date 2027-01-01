const test = require('node:test');
const assert = require('node:assert/strict');
const { openDatabase } = require('../server/db/database');
const { createApp } = require('../server/app');
const { createTaskService } = require('../server/services/tasks');
const { validateTask } = require('../server/validation/tasks');

test('projects, search and analytics work through the API', async t => {
  const db = openDatabase(':memory:');
  const server = createApp(db).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(() => { db.close(); resolve(); })));
  const base = 'http://127.0.0.1:' + server.address().port;
  async function request(path, method = 'GET', body) {
    const response = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  }
  assert.equal((await request('/api/projects', 'POST', { name: ' ' })).status, 400);
  const project = (await request('/api/projects', 'POST', { name: 'Work' })).body;
  const task = (await request('/api/tasks', 'POST', { title: 'Write report', projectId: project.id, dueDate: '2000-01-01' })).body;
  await request('/api/tasks', 'POST', { title: 'Walk outside' });
  assert.equal((await request('/api/tasks?search=REPORT&project=' + project.id)).body[0].id, task.id);
  assert.equal((await request('/api/tasks', 'POST', { title: 'Invalid', projectId: 'missing' })).status, 400);
  assert.equal((await request('/api/analytics')).body.overdue, 1);
  await request('/api/tasks/' + task.id, 'PATCH', { done: true });
  const analytics = (await request('/api/analytics')).body;
  assert.equal(analytics.completed, 1);
  assert.equal(analytics.overdue, 0);
  assert.equal(analytics.days.reduce((sum, day) => sum + day.completed, 0), 1);
  assert.equal((await request('/api/projects/' + project.id, 'DELETE')).status, 204);
  assert.equal((await request('/api/tasks?project=unassigned')).body.length, 2);
});

test('completion timestamps are cleared when a task is reopened', () => {
  const db = openDatabase(':memory:');
  try {
    const service = createTaskService(db);
    const task = service.create(validateTask({ title: 'Read' }));
    assert.ok(service.patch(task.id, { done: true }).completedAt);
    assert.equal(service.patch(task.id, { done: false }).completedAt, null);
  } finally { db.close(); }
});
