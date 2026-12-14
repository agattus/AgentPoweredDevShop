# Agent tasks

Break the spec into small tasks. Give an agent one task at a time, and land each one as its own pull request.

| # | Task | Spec section | Acceptance check | PR | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Project setup from the template: Express server, SQLite storage, lint and test scripts | Constraints | `npm run lint` and `npm test` pass; `npm start` serves a page | practice | done |
| 2 | Order data model, validation and storage with unit tests | Requirements 1, 2, 5 | Unit tests cover valid orders, each validation error and persistence across reopen | practice | done |
| 3 | REST API: list (with status filter and search), create, update status, CSV export, with API tests | Requirements 1 to 3; criteria 1 to 5, 7 | API tests pass for each endpoint and error case | practice | done |
| 4 | Web page: order list, create form with error messages, status dropdown, filters, highlighting, export button | Requirements 3, 4; criteria 1 to 7 | Manual check in a browser against each criterion | practice | done |
| 5 | Browser tests for the main journeys | Acceptance criteria | `npm run test:e2e` passes | practice | done |
| 6 | Handover notes | Deliverables | `HANDOVER.md` filled in from the repository | practice | done |

In this practice run all tasks landed together in one pull request to the shop repository. On a real project each row is its own pull request.

## Prompt checklist for each task

- [x] Link or paste the relevant spec section
- [x] State the acceptance check and the tests to add or update
- [x] Name files or areas the agent must not change
- [x] No secrets or real client data in the prompt

## Review checklist for each pull request

- [ ] Meets the acceptance check
- [ ] Tests added or updated, and CI passes
- [ ] No invented APIs, packages or configuration
- [ ] No hard-coded secrets or credentials
- [ ] Errors are handled, not swallowed
- [ ] No changes outside the task's scope
