'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const TaskStore = require('../public/task-store');

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); }
  };
}

test('adds a trimmed task as incomplete', () => {
  assert.deepEqual(TaskStore.addTask([], '  Buy milk  ', 't1'), [{ id: 't1', title: 'Buy milk', dueDate: '', priority: 'Medium', done: false }]);
});

test('stores an optional due date and selected priority', () => {
  assert.deepEqual(TaskStore.addTask([], 'Pay bill', 't1', '2026-12-30', 'High'), [{ id: 't1', title: 'Pay bill', dueDate: '2026-12-30', priority: 'High', done: false }]);
});

test('does not add blank tasks', () => {
  assert.deepEqual(TaskStore.addTask([], '  ', 't1'), []);
});

test('toggles only the matching task completion state', () => {
  const tasks = [{ id: 't1', title: 'Read', done: false }, { id: 't2', title: 'Walk', done: false }];
  assert.deepEqual(TaskStore.toggleTask(tasks, 't1'), [{ id: 't1', title: 'Read', done: true }, { id: 't2', title: 'Walk', done: false }]);
});

test('deletes only the matching task', () => {
  const tasks = [{ id: 't1', title: 'Read', done: false }, { id: 't2', title: 'Walk', done: false }];
  assert.deepEqual(TaskStore.deleteTask(tasks, 't1'), [{ id: 't2', title: 'Walk', done: false }]);
});

test('filters all, pending, and done without changing the source list', () => {
  const tasks = [{ id: 't1', title: 'Read', dueDate: '', priority: 'Medium', done: false }, { id: 't2', title: 'Walk', dueDate: '', priority: 'Low', done: true }];
  assert.deepEqual(TaskStore.filterTasks(tasks, 'all'), tasks);
  assert.deepEqual(TaskStore.filterTasks(tasks, 'pending'), [tasks[0]]);
  assert.deepEqual(TaskStore.filterTasks(tasks, 'done'), [tasks[1]]);
  assert.equal(tasks.length, 2);
});

test('saves and loads tasks using the storage stub', () => {
  const storage = memoryStorage();
  const tasks = [{ id: 't1', title: 'Read', dueDate: '', priority: 'Medium', done: true }];
  TaskStore.saveTasks(storage, tasks);
  assert.deepEqual(TaskStore.loadTasks(storage), tasks);
});

test('returns an empty list for malformed stored data', () => {
  const storage = memoryStorage();
  storage.setItem(TaskStore.STORAGE_KEY, '{bad json');
  assert.deepEqual(TaskStore.loadTasks(storage), []);
});

test('migrates old stored tasks with blank due date and Medium priority', () => {
  const storage = memoryStorage();
  storage.setItem(TaskStore.STORAGE_KEY, JSON.stringify([{ id: 'old', title: 'Old task', done: false }]));
  assert.deepEqual(TaskStore.loadTasks(storage), [{ id: 'old', title: 'Old task', dueDate: '', priority: 'Medium', done: false }]);
});
