# Daily Task Dashboard

A responsive task management app built with Node.js, Express, and SQLite.

## Features

- Create, edit, complete, and delete tasks
- Set due dates and priorities
- Organize tasks into projects
- Search and filter by project, status, or priority
- Sort by due date or priority
- View weekly completion activity and overdue tasks
- Persistent SQLite storage
- Responsive, accessible interface
- Import tasks from localStorage backups

## Quick Start

**Requirements:** Node.js 24+

```bash
npm ci
npm start
```

Open [http://localhost:3000](http://localhost:3000).

Local runs use `data/tasks.sqlite` by default. Set `TASK_DB` to use another SQLite file.

## Public Portfolio Demo

The Vercel entry point serves a read-only sample workspace. Visitors can search, filter, sort, and view activity. Task editing and imports remain available in the local app.

1. Create a new, empty libSQL database in [Turso](https://turso.tech/). Obtain its database URL and token.
2. Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in your local terminal, then run `npm run seed:demo -- --confirm-demo`. The seed command refuses to change a nonempty database.
3. Import this repository into [Vercel](https://vercel.com/) using the **Express** preset and repository root.
4. Add the same two environment variables in the Vercel project settings for the intended environment, then deploy.
5. Open the deployment URL and confirm the sample projects, tasks, and activity appear.

Use a dedicated demo database. Never import personal tasks into it. The deployment does not copy local SQLite data. See the [deployment guide](docs/architecture.md#vercel-deployment) for configuration details.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express |
| Database | SQLite locally, Turso/libSQL on Vercel |
| Testing | Node.js, Playwright |

## Testing

```bash
npm test
npm run test:browser
```

Install Playwright Chromium before running browser tests:

```bash
npx playwright install chromium
```

GitHub Actions runs both suites on pull requests and pushes to `main`.

## Data & Backups

Tasks are stored in `data/tasks.sqlite`. Stop the server before backing up the database. Existing browser tasks can be imported through the dashboard.

## Project Structure

```text
public/     Frontend
server/     API and database
test/       Node.js tests
browser/    Browser tests
docs/       Architecture and deployment
```

## Portfolio Preview

![Dashboard with sample tasks](docs/dashboard.png)

See the [architecture and container guide](docs/architecture.md) for design details and deployment commands.

