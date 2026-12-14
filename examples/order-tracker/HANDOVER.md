# Handover: Order tracker

## What was delivered

A small internal web app for Sunrise Bakery to track custom orders, covering every acceptance criterion in [`SPEC.md`](SPEC.md):

- Order list sorted by due date, with orders due today or overdue highlighted (unless collected or cancelled)
- New order form with validation messages
- Status change from the list (new, in progress, ready, collected, cancelled)
- Status filter and customer name search
- CSV export of the current, filtered list
- Data stored in a SQLite file, kept between restarts

## How to run it locally

Requirements: Node.js 22.13 or later.

```bash
npm install
npm start
```

Open <http://localhost:3000>. To change the port or database location, copy `.env.example` to `.env` and edit it.

## How to deploy it

The agreed setup is the shop's office PC:

1. Install Node.js LTS.
2. Copy the project folder to the PC and run `npm install --omit=dev`.
3. Start it with `npm start`. To start it automatically at login, add a shortcut to `npm start` in the Windows Startup folder, or use a service manager such as NSSM.
4. Staff on the same network open `http://<pc-name>:3000`.

The app has no sign-in, so it must not be exposed to the internet.

## Configuration

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | Port the web app listens on | `3000` |
| `DATABASE_PATH` | SQLite database file; created on first start | `data/orders.db` |

## Credentials and accounts to transfer

None. The app uses no external services.

## Backups

All data is in the `DATABASE_PATH` file. Copy it regularly while the app is stopped, or use the CSV export as a readable backup.

## Tests

| Command | What it covers |
| --- | --- |
| `npm run lint` | Code style and common mistakes |
| `npm test` | Unit tests (validation, storage, CSV, highlighting) and API tests for every endpoint |
| `npm run test:e2e` | Browser tests for each acceptance criterion. Run `npx playwright install chromium` once first. |

## Known limitations

- No sign-in or user accounts; anyone on the network can use it (out of scope by agreement).
- Orders can't be edited or deleted after creation; set the status to "cancelled" instead.
- "Due today" uses the date on the computer showing the page.
- Uses Node's built-in SQLite module, which Node still marks experimental. The start script hides the warning.

## Support

Practice project: no warranty or care plan.
