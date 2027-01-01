const { buildDemoData } = require('../server/demo-data');
const { createHostedTaskService } = require('../server/services/hosted-tasks');

async function seedDemo(client, now = new Date()) {
  const service = createHostedTaskService(client);
  const [existingTasks, existingProjects] = await Promise.all([service.list(), service.listProjects()]);
  if (existingTasks.length || existingProjects.length) {
    throw new Error('The demo database must be empty. No existing data was changed.');
  }
  const { projects, tasks } = buildDemoData(now);
  const statements = projects.map(project => ({
    sql: 'INSERT INTO projects (id, name, createdAt) VALUES (?, ?, ?)',
    args: [project.id, project.name, project.createdAt]
  }));
  statements.push(...tasks.map(task => ({
    sql: 'INSERT INTO tasks (id, title, dueDate, priority, done, createdAt, updatedAt, projectId, completedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    args: [task.id, task.title, task.dueDate, task.priority, Number(task.done), task.createdAt, task.updatedAt, task.projectId, task.completedAt]
  })));
  await client.batch(statements, 'write');
  return { projects: projects.length, tasks: tasks.length };
}

if (require.main === module) {
  async function main() {
    if (!process.argv.includes('--confirm-demo')) throw new Error('Pass --confirm-demo to seed an empty demo database.');
    if (!process.env.TURSO_DATABASE_URL || !process.env.TURSO_AUTH_TOKEN) {
      throw new Error('Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN first.');
    }
    const { createClient } = require('@libsql/client/web');
    const client = createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN });
    try {
      const result = await seedDemo(client);
      console.log(`Created ${result.projects} sample projects and ${result.tasks} sample tasks.`);
    } finally { client.close(); }
  }
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}

module.exports = { seedDemo };
