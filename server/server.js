const { openDatabase } = require('./db/database');
const { createApp } = require('./app');

const db = openDatabase(process.env.TASK_DB || undefined);
const port = Number(process.env.PORT || 3000);
const server = createApp(db).listen(port, process.env.HOST || '127.0.0.1', () => {
  console.log(`Daily Task Dashboard is running at http://localhost:${port}`);
});
function stop() { server.close(() => { db.close(); }); }
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
