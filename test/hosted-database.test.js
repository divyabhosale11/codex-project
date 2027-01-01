const test = require('node:test');
const assert = require('node:assert/strict');
const { createClient } = require('@libsql/client');
const { createHostedTaskService } = require('../server/services/hosted-tasks');
const { createApp } = require('../server/app');

test('hosted service supports the API and shares stored state across service instances', async t => {
  const client = createClient({ url: 'file::memory:' });
  const server = createApp(null, createHostedTaskService(client)).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    client.close();
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  async function request(route, method = 'GET', body) {
    const response = await fetch(base + route, {
      method, headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  }
  const project = (await request('/api/projects', 'POST', { name: 'Work' })).body;
  const created = await request('/api/tasks', 'POST', { title: 'Report', projectId: project.id, priority: 'High' });
  assert.equal(created.status, 201);
  const id = created.body.id;
  assert.equal((await request('/api/tasks/' + id, 'PATCH', { done: true })).body.done, true);
  assert.equal((await request('/api/tasks?status=done&search=report')).body[0].id, id);
  assert.equal((await request('/api/analytics')).body.completed, 1);
  assert.equal((await request('/api/tasks', 'POST', { title: 'Invalid', projectId: 'missing' })).status, 400);
  const legacy = { id: 'legacy', title: 'Walk' };
  assert.deepEqual((await request('/api/tasks/import', 'POST', [legacy])).body, { imported: 1, duplicates: 0 });
  assert.deepEqual((await request('/api/tasks/import', 'POST', [legacy])).body, { imported: 0, duplicates: 1 });
  assert.equal((await request('/api/projects/' + project.id, 'DELETE')).status, 204);
  assert.equal((await request('/api/tasks?project=unassigned')).body.length, 2);
  const anotherService = createHostedTaskService(client);
  assert.equal((await anotherService.find(id)).done, true);
  assert.equal((await anotherService.find(id)).projectId, null);
  assert.equal((await request('/api/tasks/' + id, 'DELETE')).status, 204);
  assert.equal((await request('/api/tasks/' + id, 'DELETE')).status, 404);
});
