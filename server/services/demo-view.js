const { projects, buildDemoData } = require('../demo-data');
const { selectTasks, taskAnalytics } = require('./task-views');

function createDemoView(service) {
  const projectIds = new Set(projects.map(project => project.id));
  async function list(filter, priority, sort, search, project) {
    const dates = new Map(buildDemoData().tasks.map(task => [task.id, task]));
    const tasks = (await service.list()).filter(task => dates.has(task.id)).map(task => ({
      ...task, dueDate: dates.get(task.id).dueDate, completedAt: dates.get(task.id).completedAt
    }));
    return selectTasks(tasks, filter, priority, sort, search, project);
  }
  async function listProjects() {
    return (await service.listProjects()).filter(project => projectIds.has(project.id));
  }
  async function analytics(today) { return taskAnalytics(await list(), today); }
  return { list, listProjects, analytics };
}

module.exports = { createDemoView };
