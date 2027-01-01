const { randomUUID } = require('node:crypto');

function fromRow(row) {
  return row ? { ...row, done: Boolean(row.done) } : null;
}

function createTaskService(db) {
  const get = db.prepare('SELECT * FROM tasks WHERE id = ?');
  const insert = db.prepare('INSERT INTO tasks (id, title, dueDate, priority, done, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const update = db.prepare('UPDATE tasks SET title = ?, dueDate = ?, priority = ?, done = ?, updatedAt = ? WHERE id = ?');
  const remove = db.prepare('DELETE FROM tasks WHERE id = ?');

  function find(id) { return fromRow(get.get(id)); }
  function create(data, id = randomUUID()) {
    const now = new Date().toISOString();
    insert.run(id, data.title, data.dueDate, data.priority, Number(data.done), now, now);
    return find(id);
  }
  function patch(id, data) {
    const task = find(id);
    if (!task) return null;
    const next = { ...task, ...data };
    update.run(next.title, next.dueDate, next.priority, Number(next.done), new Date().toISOString(), id);
    return find(id);
  }
  function list(filter = 'all', priority = 'all', sort = 'newest') {
    const rows = db.prepare('SELECT * FROM tasks').all().map(fromRow);
    return rows.filter(t => (filter === 'all' || (filter === 'done' ? t.done : !t.done)) && (priority === 'all' || t.priority === priority))
      .sort((a, b) => {
        if (sort === 'due') return (a.dueDate || '9999').localeCompare(b.dueDate || '9999') || b.createdAt.localeCompare(a.createdAt);
        if (sort === 'priority') return ['High', 'Medium', 'Low'].indexOf(a.priority) - ['High', 'Medium', 'Low'].indexOf(b.priority) || b.createdAt.localeCompare(a.createdAt);
        return b.createdAt.localeCompare(a.createdAt);
      });
  }
  function importTasks(tasks) {
    let imported = 0;
    let duplicates = 0;
    db.exec('BEGIN');
    try {
      for (const task of tasks) {
        if (find(task.id)) duplicates++;
        else { create(task, task.id); imported++; }
      }
      db.exec('COMMIT');
      return { imported, duplicates };
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  return { find, create, patch, list, importTasks, remove: id => Boolean(remove.run(id).changes) };
}

module.exports = { createTaskService };
