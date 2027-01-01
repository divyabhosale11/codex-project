# Daily Task Dashboard

A responsive task management app built with Node.js, Express, and SQLite.

## Features

- Create, edit, complete, and delete tasks
- Set due dates and priorities
- Filter by status and priority
- Sort by due date or priority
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
|---|---|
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

## Data & Backups

Tasks are stored in `data/tasks.sqlite`. Stop the server before backing up the database. Existing browser tasks can be imported through the dashboard.

## Project Structure

```text
public/     Frontend
server/     API and database
test/       Node.js tests
browser/    Browser tests
```
