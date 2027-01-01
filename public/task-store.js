(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.TaskStore = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var STORAGE_KEY = 'daily-task-tracker.tasks';

  var PRIORITIES = ['High', 'Medium', 'Low'];

  function addTask(tasks, text, id, dueDate, priority) {
    var title = String(text == null ? '' : text).trim();
    if (!title) return tasks.slice();
    return tasks.concat([{ id: id, title: title, dueDate: dueDate || '', priority: PRIORITIES.indexOf(priority) !== -1 ? priority : 'Medium', done: false }]);
  }

  function toggleTask(tasks, id) {
    return tasks.map(function (task) {
      return task.id === id ? Object.assign({}, task, { done: !task.done }) : task;
    });
  }

  function deleteTask(tasks, id) {
    return tasks.filter(function (task) { return task.id !== id; });
  }

  function filterTasks(tasks, filter) {
    if (filter === 'pending') return tasks.filter(function (task) { return !task.done; });
    if (filter === 'done') return tasks.filter(function (task) { return task.done; });
    return tasks.slice();
  }

  function loadTasks(storage) {
    try {
      var value = storage.getItem(STORAGE_KEY);
      var parsed = value ? JSON.parse(value) : [];
      return Array.isArray(parsed) ? parsed.filter(function (task) {
        return task && typeof task.id === 'string' && typeof task.title === 'string' && typeof task.done === 'boolean';
      }).map(function (task) {
        var migrated = Object.assign({}, task);
        migrated.dueDate = typeof task.dueDate === 'string' ? task.dueDate : '';
        migrated.priority = PRIORITIES.indexOf(task.priority) !== -1 ? task.priority : 'Medium';
        return migrated;
      }) : [];
    } catch (error) {
      return [];
    }
  }

  function saveTasks(storage, tasks) {
    storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  return { STORAGE_KEY: STORAGE_KEY, PRIORITIES: PRIORITIES, addTask: addTask, toggleTask: toggleTask, deleteTask: deleteTask, filterTasks: filterTasks, loadTasks: loadTasks, saveTasks: saveTasks };
}));
