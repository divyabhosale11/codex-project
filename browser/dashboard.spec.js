const { test, expect } = require('@playwright/test');
const { openDatabase } = require('../server/db/database');
const { createApp } = require('../server/app');

let server;
let db;
test.beforeAll(async () => {
  db = openDatabase(':memory:');
  server = createApp(db).listen(4187, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
});
test.afterAll(async () => {
  if (server) {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
  if (db) db.close();
});

test.beforeEach(async ({ request }) => {
  const response = await request.get('/api/tasks');
  for (const task of await response.json()) await request.delete('/api/tasks/' + task.id);
});

test('creates, edits, filters and deletes tasks', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('No tasks match this view.')).toBeVisible();
  await page.locator('#task-input').fill('Prepare report');
  await page.locator('#task-due-date').fill('2028-02-29');
  await page.locator('#task-priority').selectOption('High');
  await page.getByRole('button', { name: 'Add task' }).click();
  await expect(page.getByText('Prepare report')).toBeVisible();
  await page.getByRole('button', { name: 'Edit Prepare report' }).click();
  await page.getByRole('dialog').getByLabel('Task title').fill('Review report');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('checkbox', { name: 'Mark Review report as done' }).check();
  await page.getByRole('button', { name: 'Pending', exact: true }).click();
  await expect(page.getByText('No tasks match this view.')).toBeVisible();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByText('Review report')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Review report')).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Delete Review report' }).click();
  await expect(page.getByText('No tasks match this view.')).toBeVisible();
});

test('imports legacy browser tasks without removing the original', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('daily-task-tracker.tasks', JSON.stringify([{ id: 'old-1', title: 'Legacy task', done: false }]));
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Import browser tasks' }).click();
  await expect(page.getByText('Legacy task')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('daily-task-tracker.tasks'))).toContain('Legacy task');
});

test('shows a retryable error and works on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.route('**/api/tasks*', route => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toBeVisible();
  await page.unroute('**/api/tasks*');
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByText('No tasks match this view.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('imports a backup file and supports keyboard filtering', async ({ page }) => {
  await page.goto('/');
  await page.locator('#import-file').setInputFiles({
    name: 'tasks.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify([{ id: 'file-1', title: 'File task', priority: 'High', done: true }]))
  });
  await expect(page.getByText('File task')).toBeVisible();
  await page.getByRole('button', { name: 'Pending', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('No tasks match this view.')).toBeVisible();
  await page.locator('#priority-filter').selectOption('High');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByText('File task')).toBeVisible();
});
