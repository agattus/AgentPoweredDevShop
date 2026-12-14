# Agent tasks

Break the spec into small tasks. Give an agent one task at a time, and land each one as its own pull request.

| # | Task | Spec section | Acceptance check | PR | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | | | | | todo |

## Prompt checklist for each task

- [ ] Link or paste the relevant spec section
- [ ] State the acceptance check and the tests to add or update
- [ ] Name files or areas the agent must not change
- [ ] No secrets or real client data in the prompt

## Review checklist for each pull request

- [ ] Meets the acceptance check
- [ ] Tests added or updated, and CI passes
- [ ] No invented APIs, packages or configuration
- [ ] No hard-coded secrets or credentials
- [ ] Errors are handled, not swallowed
- [ ] No changes outside the task's scope
