const express = require('express');
const path = require('node:path');
const { createTaskService } = require('./services/tasks');
const { taskRoutes } = require('./routes/tasks');
const { validateProject, validDate } = require('./validation/tasks');

function createApp(db) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  const service = createTaskService(db);
  app.use('/api/tasks', taskRoutes(service));
  app.get('/api/projects', (req, res) => res.json(service.listProjects()));
  app.post('/api/projects', (req, res) => {
    let project;
    try { project = validateProject(req.body); } catch (error) { return res.status(400).json({ error: error.message }); }
    res.status(201).json(service.createProject(project.name));
  });
  app.delete('/api/projects/:id', (req, res) => {
    if (!service.removeProject(req.params.id)) return res.status(404).json({ error: 'Project not found.' });
    res.status(204).end();
  });
  app.get('/api/analytics', (req, res) => {
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    if (typeof date !== 'string' || !date || !validDate(date)) return res.status(400).json({ error: 'Invalid date.' });
    res.json(service.analytics(date));
  });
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
