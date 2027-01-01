const { test, expect } = require('@playwright/test');
const { openDatabase } = require('../server/db/database');
const { createApp } = require('../server/app');

let db;
let server;
test.beforeAll(async () => {
  db = openDatabase(':memory:');
  server = createApp(db).listen(4188, '127.0.0.1');
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
});
test.afterAll(async () => {
  if (server) {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
  if (db) db.close();
});

test('organizes tasks by project and searches the list', async ({ page }) => {
  await page.goto('http://127.0.0.1:4188/');
  await page.locator('#project-name').fill('Research');
  await page.getByRole('button', { name: 'Add project' }).click();
  await expect(page.locator('#task-project option', { hasText: 'Research' })).toHaveCount(1);
  await page.locator('#task-input').fill('Read paper');
  await page.locator('#task-project').selectOption({ label: 'Research' });
  await page.getByRole('button', { name: 'Add task' }).click();
  await expect(page.getByText('Read paper')).toBeVisible();
  await page.locator('#search').fill('paper');
  await expect(page.getByText('Read paper')).toBeVisible();
  await page.getByRole('checkbox', { name: 'Mark Read paper as done' }).check();
  await expect(page.locator('#done-count')).toHaveText('1');
  await expect(page.locator('#activity-chart .chart-column')).toHaveCount(7);
  await page.locator('#search').fill('no matching task');
  await expect(page.getByText('No tasks match this view.')).toBeVisible();
});
