# Agent instructions

This is a client project. Scope and acceptance criteria are in `SPEC.md`; tasks are in `AGENT_TASKS.md`.

## Rules

- Work only on the task you were given, and only change files that task needs.
- Every change adds or updates tests. `npm run lint`, `npm test` and `npm run test:e2e` must pass.
- Don't add dependencies that aren't needed for the task, and never invent package names or APIs.
- Never commit secrets or real client data. Use `.env` locally and list new variables in `.env.example`.
- Open one pull request per task and fill in the pull request template.
