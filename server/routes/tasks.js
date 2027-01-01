const express = require('express');
const { validateTask, priorities } = require('../validation/tasks');

function taskRoutes(service) {
  const router = express.Router();
  function checked(fn) {
    return (req, res, next) => {
      try { fn(req, res); } catch (error) { next(error); }
    };
  }
  router.get('/', checked((req, res) => {
    const { status = 'all', priority = 'all', sort = 'newest' } = req.query;
    if (!['all', 'pending', 'done'].includes(status) || !['all', ...priorities].includes(priority) || !['newest', 'due', 'priority'].includes(sort)) {
      return res.status(400).json({ error: 'Invalid filter or sort.' });
    }
    res.json(service.list(status, priority, sort));
  }));
  router.post('/', checked((req, res) => {
    let data;
    try { data = validateTask(req.body); } catch (error) { return res.status(400).json({ error: error.message }); }
    res.status(201).json(service.create(data));
  }));
  router.post('/import', checked((req, res) => {
    if (!Array.isArray(req.body) || req.body.length > 1000) return res.status(400).json({ error: 'Expected up to 1000 tasks.' });
    let tasks;
    try {
      tasks = req.body.map(task => {
        if (!task || typeof task.id !== 'string' || !task.id || task.id.length > 200) throw new Error('Invalid task ID.');
        return { id: task.id, ...validateTask(task) };
      });
    } catch (error) { return res.status(400).json({ error: error.message }); }
    res.json(service.importTasks(tasks));
  }));
  router.patch('/:id', checked((req, res) => {
    let data;
    try { data = validateTask(req.body, true); } catch (error) { return res.status(400).json({ error: error.message }); }
    const task = service.patch(req.params.id, data);
    if (!task) return res.status(404).json({ error: 'Task not found.' });
    res.json(task);
  }));
  router.delete('/:id', checked((req, res) => {
    if (!service.remove(req.params.id)) return res.status(404).json({ error: 'Task not found.' });
    res.status(204).end();
  }));
  return router;
}

module.exports = { taskRoutes };
