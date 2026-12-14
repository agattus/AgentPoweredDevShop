# Toolkit

The setup for running the shop from a Windows 11 laptop with 16 GB RAM and no dedicated GPU. Heavy work runs in the cloud, so this hardware is enough.

## Accounts to create

| Tool | Purpose | Notes |
| --- | --- | --- |
| [GitHub](https://github.com) | Code, pull requests, CI (GitHub Actions) | Free plan is enough to start. Turn on two-factor authentication. |
| [Cursor](https://cursor.com) | Agentic IDE and cloud agents | Connect it to GitHub so cloud agents can open pull requests. |
| A model provider (Anthropic, OpenAI or Google) | Direct API access for scripts and reusable agents | Optional at first, because Cursor includes model access. Set a monthly spending limit. |
| [Vercel](https://vercel.com) | Hosting for web apps and previews | Deploy to the client's own account when they will own the app. |
| A project board (GitHub Projects, Linear or Trello) | Track specs and agent tasks | GitHub Projects keeps everything in one place. |

## Install on the laptop

1. [Git for Windows](https://git-scm.com/download/win)
2. [Node.js LTS](https://nodejs.org) (includes npm)
3. [Cursor](https://cursor.com/download)
4. Optional: [Ollama](https://ollama.com) for small local models, for example `ollama run llama3.2:3b`. Close other apps first; larger models will be slow on this hardware.

Check the installs in a terminal:

```bash
git --version
node --version
npm --version
```

## Per-project setup

1. Create a new repository from [`templates/project/`](../templates/project/) (see the template's README).
2. Run `npm install` and `npm test` to confirm the test setup works.
3. Push to GitHub; the included CI workflow runs lint and tests on every pull request.
4. Connect the repository to Vercel (or the client's host) for preview deployments.
5. Add secrets (API keys, database URLs) in GitHub, Vercel and Cursor settings, never in the repository.

## How agents are used

- Cursor agents read [`AGENTS.md`](../AGENTS.md) in each repository for the rules they must follow.
- One task per agent, one pull request per task, as described in [`delivery-workflow.md`](delivery-workflow.md).
- Reusable agent prompts live in [`agents/`](../agents/).

## Cost control

- Set spending limits on every model provider and hosting account.
- Include tool and API costs in project quotes (see [`pricing.md`](pricing.md)).
- Review usage monthly and cancel tools you don't use.
