# Repository Guidelines

## Structure

The dashboard lives in `public/`. Express setup, routes, validation, task services and SQLite initialization live in `server/`. Node tests are in `test/` and browser tests are in `browser/`. See `README.md` for setup and `docs/architecture.md` for architecture and container instructions.

## Development

Use Node.js 24 or newer. Run `npm ci` and `npm start` for local development. Keep the server bound to the local machine unless deployment requirements change. Use plain HTML, CSS and JavaScript for the frontend.

The root `app.js` is the Vercel entry point. Hosted deployments use Turso/libSQL through environment variables documented in the README. Keep local SQLite support working.

The Vercel entry point serves a read-only portfolio demo. Use only the sample dataset in `server/demo-data.js` and seed a dedicated empty database with `npm run seed:demo -- --confirm-demo`.

## Tests

Run `npm test` for Node tests. Run `npm run test:browser` after installing Playwright Chromium or selecting installed Chrome with `PLAYWRIGHT_CHANNEL`. Tests must use temporary or in-memory databases and must not alter personal tasks.

## Conventions

Use two-space indentation and descriptive names. Validate task input on the server. Render task titles with `textContent`. Keep labels, keyboard focus and status announcements accessible. Preserve legacy browser data during import and make repeated imports safe.

## Changes

Keep database files and browser test output out of Git. Include test results and migration notes in pull requests.
