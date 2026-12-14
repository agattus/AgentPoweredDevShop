# Client project template

Starter for each new client project.

## Contents

- `SPEC.md`: scope and acceptance criteria the client signs off on
- `AGENT_TASKS.md`: task breakdown with prompt and review checklists
- `HANDOVER.md`: handover notes for the client
- `AGENTS.md`: rules agents follow in this repository
- `src/` and `test/`: example code and tests using Node's built-in test runner
- `.github/workflows/ci.yml`: lint and tests on every pull request
- `.github/PULL_REQUEST_TEMPLATE.md`: review checklist for agent-written code

## Start a project

1. Copy this folder, including hidden files, into a new, empty repository.
2. Run `npm install`, then `npm run lint` and `npm test`.
3. Replace the example in `src/` and `test/` with the real project, or swap in the client's framework (for example Next.js), keeping lint and tests in CI.
4. For test automation projects, add Playwright with `npm init playwright@latest`.
5. Fill in `SPEC.md` with the client before any build work starts.
