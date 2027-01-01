const { createClient } = require('@libsql/client/web');
const express = require('express');
const { createApp } = require('./server/app');
const { createHostedTaskService } = require('./server/services/hosted-tasks');

if (!process.env.TURSO_DATABASE_URL || !process.env.TURSO_AUTH_TOKEN) {
  throw new Error('Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN for the hosted app.');
}
const client = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN
});
const app = express();
app.use(createApp(null, createHostedTaskService(client), { demo: true }));
module.exports = app;
