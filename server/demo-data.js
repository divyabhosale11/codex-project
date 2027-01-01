const projects = [
  { id: 'demo-project-planning', name: 'Product planning' },
  { id: 'demo-project-design', name: 'Design system' },
  { id: 'demo-project-launch', name: 'Portfolio launch' }
];

const taskTemplates = [
  ['demo-task-brief', 'Draft the product brief', 'High', 2, false, 0, null],
  ['demo-task-layout', 'Review dashboard layout', 'High', -1, false, 1, null],
  ['demo-task-accessibility', 'Check keyboard navigation', 'Medium', 3, false, 1, null],
  ['demo-task-notes', 'Prepare release notes', 'Medium', 5, false, 2, null],
  ['demo-task-research', 'Review feature requirements', 'Low', -2, true, 0, -2],
  ['demo-task-colors', 'Finalize color palette', 'Medium', -1, true, 1, -1],
  ['demo-task-preview', 'Capture portfolio preview', 'Low', 0, true, 2, 0]
];

function buildDemoData(now = new Date()) {
  function dateAt(offset) {
    const date = new Date(now);
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString();
  }
  const tasks = taskTemplates.map(([id, title, priority, due, done, project, completed]) => ({
    id, title, priority, dueDate: dateAt(due).slice(0, 10), done,
    projectId: projects[project].id, createdAt: dateAt(-6), updatedAt: dateAt(completed ?? 0),
    completedAt: completed === null ? null : dateAt(completed)
  }));
  return { projects: projects.map(project => ({ ...project, createdAt: dateAt(-6) })), tasks };
}

module.exports = { projects, taskTemplates, buildDemoData };
