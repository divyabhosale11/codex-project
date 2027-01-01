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

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express |
| Database | SQLite |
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

