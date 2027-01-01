const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './browser',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4187',
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined
  }
});
