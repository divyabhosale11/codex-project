const express = require('express');
const path = require('node:path');
const { createTaskService } = require('./services/tasks');
const { taskRoutes } = require('./routes/tasks');

function createApp(db) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use('/api/tasks', taskRoutes(createTaskService(db)));
  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' });
    res.status(500).json({ error: 'Unable to complete the request.' });
  });
  return app;
}

module.exports = { createApp };
