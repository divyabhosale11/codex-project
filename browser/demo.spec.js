const { test, expect } = require('@playwright/test');
const { createClient } = require('@libsql/client');
const { seedDemo } = require('../scripts/seed-demo');
const { createHostedTaskService } = require('../server/services/hosted-tasks');
const { createApp } = require('../server/app');

let client;
let server;
test.beforeAll(async () => {
  client = createClient({ url: 'file::memory:' });
  await seedDemo(client);
  server = createApp(null, createHostedTaskService(client), { demo: true }).listen(4189, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
});
test.afterAll(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  if (client) client.close();
});

test('portfolio demo displays sample data and supports browsing without editing', async ({ page }) => {
  await page.goto('http://127.0.0.1:4189/');
  await expect(page.getByText('Portfolio demo · Sample data only.', { exact: false })).toBeVisible();
  await expect(page.locator('#total-count')).toHaveText('7');
  await expect(page.getByRole('button', { name: 'Add task' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Edit Draft the product brief' })).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: 'Mark Draft the product brief as done' })).toBeDisabled();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.locator('#task-list li')).toHaveCount(3);
  await page.locator('#search').fill('palette');
  await expect(page.getByText('Finalize color palette')).toBeVisible();
});
