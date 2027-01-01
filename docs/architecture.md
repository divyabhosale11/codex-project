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
