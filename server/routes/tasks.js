const express = require('express');
const { validateTask, priorities } = require('../validation/tasks');

function taskRoutes(service) {
  const router = express.Router();
  function checked(fn) {
    return async (req, res, next) => {
      try { await fn(req, res); } catch (error) { next(error); }
    };
  }
  router.get('/', checked(async (req, res) => {
    const { status = 'all', priority = 'all', sort = 'newest', search = '', project = 'all' } = req.query;
    if (!['all', 'pending', 'done'].includes(status) || !['all', ...priorities].includes(priority) || !['newest', 'due', 'priority'].includes(sort)
      || typeof search !== 'string' || search.length > 160 || typeof project !== 'string' || !project) {
      return res.status(400).json({ error: 'Invalid filter or sort.' });
    }
    res.json(await service.list(status, priority, sort, search, project));
  }));
  router.post('/', checked(async (req, res) => {
    let data;
    try { data = validateTask(req.body); } catch (error) { return res.status(400).json({ error: error.message }); }
    if (!await service.hasProject(data.projectId)) return res.status(400).json({ error: 'Project not found.' });
    res.status(201).json(await service.create(data));
  }));
  router.post('/import', checked(async (req, res) => {
    if (!Array.isArray(req.body) || req.body.length > 1000) return res.status(400).json({ error: 'Expected up to 1000 tasks.' });
    let tasks;
    try {
      tasks = req.body.map(task => {
        if (!task || typeof task.id !== 'string' || !task.id || task.id.length > 200) throw new Error('Invalid task ID.');
        return { id: task.id, ...validateTask(task) };
      });
    } catch (error) { return res.status(400).json({ error: error.message }); }
    const projectIds = [...new Set(tasks.map(task => task.projectId).filter(Boolean))];
    if ((await Promise.all(projectIds.map(id => service.hasProject(id)))).some(valid => !valid)) return res.status(400).json({ error: 'Project not found.' });
    res.json(await service.importTasks(tasks));
  }));
  router.patch('/:id', checked(async (req, res) => {
    let data;
    try { data = validateTask(req.body, true); } catch (error) { return res.status(400).json({ error: error.message }); }
    if (!await service.hasProject(data.projectId)) return res.status(400).json({ error: 'Project not found.' });
    const task = await service.patch(req.params.id, data);
    if (!task) return res.status(404).json({ error: 'Task not found.' });
    res.json(task);
  }));
  router.delete('/:id', checked(async (req, res) => {
    if (!await service.remove(req.params.id)) return res.status(404).json({ error: 'Task not found.' });
    res.status(204).end();
  }));
  return router;
}

module.exports = { taskRoutes };
