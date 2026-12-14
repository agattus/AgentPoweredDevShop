# Agent instructions

This repository holds the operating docs, templates and reusable agent prompts for an agent-powered software consultancy. Client projects live in their own repositories, created from `templates/project/`.

## Rules

- Work on a branch and open a pull request. Never push directly to `main`.
- Keep each pull request to one task.
- Never commit secrets, credentials or real client data.
- Docs marked "draft" or "not legal advice" must keep that marking.
- Markdown must pass `npx markdownlint-cli2 "**/*.md"`.
- The project template must keep passing `npm test` and `npm run lint` in `templates/project/`.
