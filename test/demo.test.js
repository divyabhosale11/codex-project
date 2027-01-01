const test = require('node:test');
const assert = require('node:assert/strict');
const { createClient } = require('@libsql/client');
const { seedDemo } = require('../scripts/seed-demo');
const { createHostedTaskService } = require('../server/services/hosted-tasks');
const { createApp } = require('../server/app');
const { validateTask } = require('../server/validation/tasks');

test('demo seeds only an empty database and serves only sample records', async t => {
  const client = createClient({ url: 'file::memory:' });
  const result = await seedDemo(client, new Date('2028-03-01T12:00:00Z'));
  assert.deepEqual(result, { projects: 3, tasks: 7 });
  const service = createHostedTaskService(client);
  await service.createProject('Unrelated project');
  await service.create(validateTask({ title: 'Unrelated task' }));
  await assert.rejects(seedDemo(client), /must be empty/);
  const server = createApp(null, service, { demo: true }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    client.close();
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  assert.deepEqual(await (await fetch(base + '/api/config')).json(), { demo: true });
  const tasks = await (await fetch(base + '/api/tasks')).json();
  assert.equal(tasks.length, 7);
  assert.ok(tasks.every(task => task.title !== 'Unrelated task'));
  assert.equal((await (await fetch(base + '/api/projects')).json()).length, 3);
  assert.equal((await (await fetch(base + '/api/tasks?status=done')).json()).length, 3);
  assert.equal((await (await fetch(base + '/api/analytics?date=2028-03-01')).json()).total, 7);
  for (const [route, method] of [['/api/tasks', 'POST'], ['/api/tasks/demo-task-brief', 'PATCH'],
    ['/api/projects/demo-project-planning', 'DELETE'], ['/api/tasks/import', 'POST']]) {
    assert.equal((await fetch(base + route, { method })).status, 405);
  }
  assert.equal((await service.list()).length, 8);
});
