function selectTasks(tasks, filter = 'all', priority = 'all', sort = 'newest', search = '', project = 'all') {
  const query = search.trim().toLowerCase();
  return tasks.filter(t => (filter === 'all' || (filter === 'done' ? t.done : !t.done))
    && (priority === 'all' || t.priority === priority)
    && (project === 'all' || (project === 'unassigned' ? !t.projectId : t.projectId === project))
    && (!query || t.title.toLowerCase().includes(query)))
    .sort((a, b) => {
      if (sort === 'due') return (a.dueDate || '9999').localeCompare(b.dueDate || '9999') || b.createdAt.localeCompare(a.createdAt);
      if (sort === 'priority') return ['High', 'Medium', 'Low'].indexOf(a.priority) - ['High', 'Medium', 'Low'].indexOf(b.priority) || b.createdAt.localeCompare(a.createdAt);
      return b.createdAt.localeCompare(a.createdAt);
    });
}

function taskAnalytics(tasks, today = new Date().toISOString().slice(0, 10)) {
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

module.exports = { selectTasks, taskAnalytics };
