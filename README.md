# Daily Task Dashboard

A responsive personal task dashboard with an English interface, an Express API, and SQLite persistence. Create and edit tasks, set due dates and priorities, mark tasks complete, and filter or sort the list.

## Setup

Use Node.js 24 or newer with the built-in `node:sqlite` module available. From the repository root, run

```powershell
npm ci
npm start
```

Open <http://localhost:3000>. The server listens on the local machine. Set `PORT` to use another port and `TASK_DB` to choose a database file path. The default database is `data/tasks.sqlite`, created on first start.

## Import existing tasks

Browser storage belongs to an address and port. If the old tracker ran on a different address, its tasks will not appear automatically on port 3000.

1. Serve the `public` directory at the old tracker's address and port. For example, if it used `http://localhost:8000`, run `python -m http.server 8000 --directory public` from the repository root.
2. Open `http://localhost:8000/legacy-export.html` in the browser profile that held the tasks and download the backup.
3. Open the new dashboard and choose the JSON backup under **Import existing tasks**.

If the old tracker used a different hostname, use that exact hostname. When the old and new addresses match, the dashboard also offers a direct import. Imports validate the entire batch and skip IDs already present. The original browser data remains untouched. Keep the downloaded backup until you have checked the imported tasks.

## Database backups

Stop the server before copying `data/tasks.sqlite` to a backup location. To restore, stop the server, preserve the current database, and copy the desired backup to the configured database path. Start the server again and verify the task list.

## Tests

```powershell
npm test
npx playwright install chromium
npm run test:browser
```

The Node suite covers validation, API operations, imports, sorting and database persistence. Playwright starts an isolated server using an in-memory database for browser interaction and responsive checks. To use installed Chrome on Windows, set `$env:PLAYWRIGHT_CHANNEL='chrome'` before running the browser suite.

## Project layout

- `public/` contains the dashboard and browser task helpers.
- `server/` contains Express routes, validation, task operations and SQLite setup.
- `test/` contains Node tests and `browser/` contains Playwright tests.
- `AGENTS.md` contains contributor guidance.
