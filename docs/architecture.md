# Dashboard architecture

```mermaid
flowchart LR
  Browser[Browser dashboard] -->|JSON requests| API[Express routes]
  API --> Validation[Input validation]
  Validation --> Service[Task and project service]
  API --> Service
  Service --> SQLite[(SQLite)]
  Browser -->|Legacy backup import| API
```

The browser requests filtered task lists, projects, and activity summaries. The service owns task persistence and project relationships. Deleting a project leaves its tasks unassigned.

Completion activity counts currently completed tasks by their last completion date. Reopening a task removes it from the activity count. Existing completed tasks use their last update timestamp during the database migration.

Completion timestamps are stored in UTC. The dashboard uses the browser's current date for overdue tasks and shows completion counts by UTC date.

## Importing older browser tasks

Browser storage is scoped to the original address and port. If the old tracker used another address, serve `public/` on that address and open `legacy-export.html` in the original browser profile. Download the JSON backup, then choose it under **Import existing tasks** in the dashboard. Imports skip existing task IDs and leave the original browser data intact.

## Container deployment

Build and run locally with a persistent volume

```bash
docker build -t daily-task-dashboard .
docker run --rm -p 3000:3000 -v task-data:/app/data daily-task-dashboard
```

The volume preserves the SQLite database across container restarts. Back up the volume after stopping the container. This is a single workspace application. Choose a hosting and access model before exposing it to a shared audience.

## Vercel deployment

The root `app.js` exports the Express application for Vercel and uses the HTTP-compatible libSQL client. The local `npm start` entry point continues to use Node's SQLite driver and `TASK_DB` if provided.

### Turso setup

1. Create a new, empty libSQL database in the Turso dashboard for the portfolio demo.
2. Obtain its database URL and create a database token. The seed command needs write access.
3. Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in the terminal where you will run the seed command. Keep the token out of source files and screenshots.
4. From the repository root, run `npm ci`, then `npm run seed:demo -- --confirm-demo`. This creates three sample projects and seven sample tasks in one batch. It refuses to seed a nonempty database.

For Windows PowerShell, enter the values in the current terminal before running the seed command.

```powershell
$env:TURSO_DATABASE_URL = Read-Host "Turso database URL"
$token = Read-Host "Turso database token" -AsSecureString
$env:TURSO_AUTH_TOKEN = [System.Net.NetworkCredential]::new('', $token).Password
npm run seed:demo -- --confirm-demo
Remove-Item Env:TURSO_AUTH_TOKEN
Remove-Variable token
```

The demo displays rolling sample due dates and completion dates so the activity chart remains useful over time. The hosted view returns only the known sample IDs. Local SQLite data and browser backups are never copied into the demo.

### Vercel setup

1. Import the repository into Vercel and select **Express** with the repository root as the root directory.
2. Add `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` to the project environment variables for the intended deployment. Use the dedicated demo database from the previous section.
3. Deploy and open the provided URL. Confirm that the demo notice, sample tasks, project filters, and weekly activity appear.
4. If using a separate preview database, seed it independently and configure the Preview environment to use it.

The Vercel entry point is read-only. Visitors can browse and filter sample tasks, while changes and imports are available through the local application. A missing connection setting causes the hosted entry point to fail at startup.

The Node and browser suites exercise the hosted service and demo against an in-memory libSQL client. A live Turso connection and Vercel deployment require configured accounts and are outside the local tests.
