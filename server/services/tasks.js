const { randomUUID } = require('node:crypto');

function fromRow(row) {
  return row ? { ...row, done: Boolean(row.done) } : null;
}

function createTaskService(db) {
  const get = db.prepare('SELECT * FROM tasks WHERE id = ?');
  const insert = db.prepare('INSERT INTO tasks (id, title, dueDate, priority, done, createdAt, updatedAt, projectId, completedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const update = db.prepare('UPDATE tasks SET title = ?, dueDate = ?, priority = ?, done = ?, updatedAt = ?, projectId = ?, completedAt = ? WHERE id = ?');
  const remove = db.prepare('DELETE FROM tasks WHERE id = ?');
  const projectGet = db.prepare('SELECT * FROM projects WHERE id = ?');

  function find(id) { return fromRow(get.get(id)); }
  function create(data, id = randomUUID()) {
    const now = new Date().toISOString();
    insert.run(id, data.title, data.dueDate, data.priority, Number(data.done), now, now, data.projectId || null, data.done ? now : null);
    return find(id);
  }
  function patch(id, data) {
    const task = find(id);
    if (!task) return null;
    const next = { ...task, ...data };
    const now = new Date().toISOString();
    const completedAt = next.done ? (task.completedAt || now) : null;
    update.run(next.title, next.dueDate, next.priority, Number(next.done), now, next.projectId || null, completedAt, id);
    return find(id);
  }
  function list(filter = 'all', priority = 'all', sort = 'newest', search = '', project = 'all') {
    const rows = db.prepare('SELECT * FROM tasks').all().map(fromRow);
    const query = search.trim().toLowerCase();
    return rows.filter(t => (filter === 'all' || (filter === 'done' ? t.done : !t.done)) && (priority === 'all' || t.priority === priority)
      && (project === 'all' || (project === 'unassigned' ? !t.projectId : t.projectId === project)) && (!query || t.title.toLowerCase().includes(query)))
      .sort((a, b) => {
        if (sort === 'due') return (a.dueDate || '9999').localeCompare(b.dueDate || '9999') || b.createdAt.localeCompare(a.createdAt);
        if (sort === 'priority') return ['High', 'Medium', 'Low'].indexOf(a.priority) - ['High', 'Medium', 'Low'].indexOf(b.priority) || b.createdAt.localeCompare(a.createdAt);
        return b.createdAt.localeCompare(a.createdAt);
      });
  }
  function listProjects() { return db.prepare('SELECT * FROM projects ORDER BY name COLLATE NOCASE').all(); }
  function createProject(name) {
    const project = { id: randomUUID(), name, createdAt: new Date().toISOString() };
    db.prepare('INSERT INTO projects (id, name, createdAt) VALUES (?, ?, ?)').run(project.id, project.name, project.createdAt);
    return project;
  }
  function removeProject(id) { return Boolean(db.prepare('DELETE FROM projects WHERE id = ?').run(id).changes); }
  function hasProject(id) { return !id || Boolean(projectGet.get(id)); }
  function analytics(today = new Date().toISOString().slice(0, 10)) {
    const tasks = list();
    const end = new Date(today + 'T00:00:00Z');
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(end);
      date.setUTCDate(date.getUTCDate() - 6 + index);
      const key = date.toISOString().slice(0, 10);
      return { date: key, completed: tasks.filter(t => t.done && t.completedAt && t.completedAt.slice(0, 10) === key).length };
    });
    return { total: tasks.length, completed: tasks.filter(t => t.done).length,
      overdue: tasks.filter(t => !t.done && t.dueDate && t.dueDate < today).length, days };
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
  return { find, create, patch, list, importTasks, listProjects, createProject, removeProject, hasProject, analytics, remove: id => Boolean(remove.run(id).changes) };
}

module.exports = { createTaskService };
