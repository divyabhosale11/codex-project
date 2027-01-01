const test = require('node:test');
const assert = require('node:assert/strict');
const { openDatabase } = require('../server/db/database');
const { createApp } = require('../server/app');

async function fixture(t) {
  const db = openDatabase(':memory:');
  const server = createApp(db).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(() => { db.close(); resolve(); })));
  const base = `http://127.0.0.1:${server.address().port}/api/tasks`;
  return async (path = '', method = 'GET', body) => {
    const response = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  };
}

test('creates, updates, lists and deletes a task', async t => {
  const request = await fixture(t);
  const created = await request('', 'POST', { title: '  Read  ', priority: 'High', dueDate: '2028-02-29' });
  assert.equal(created.status, 201);
  assert.equal(created.body.title, 'Read');
  const id = created.body.id;
  assert.equal((await request('/' + id, 'PATCH', { done: true })).body.done, true);
  assert.equal((await request('?status=done&sort=due')).body.length, 1);
  assert.equal((await request('?status=pending')).body.length, 0);
  assert.equal((await request('/' + id, 'DELETE')).status, 204);
  assert.equal((await request('/' + id, 'DELETE')).status, 404);
});

test('rejects invalid task fields and filters', async t => {
  const request = await fixture(t);
  for (const body of [{ title: ' ' }, { title: 'x', dueDate: '2027-02-29' }, { title: 'x', priority: 'urgent' }, { title: 'x', done: 1 }]) {
    assert.equal((await request('', 'POST', body)).status, 400);
  }
  assert.equal((await request('?sort=invalid')).status, 400);
  assert.deepEqual((await request()).body, []);
});

test('imports atomically and skips existing IDs on retry', async t => {
  const request = await fixture(t);
  const task = { id: 'legacy-1', title: 'Walk', done: false };
  assert.equal((await request('/import', 'POST', [task, { id: 'bad', title: '' }])).status, 400);
  assert.deepEqual((await request()).body, []);
  assert.deepEqual((await request('/import', 'POST', [task])).body, { imported: 1, duplicates: 0 });
  assert.deepEqual((await request('/import', 'POST', [task])).body, { imported: 0, duplicates: 1 });
});
