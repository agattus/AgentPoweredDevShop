# AgentPoweredDevShop

A small software consultancy that delivers client projects with AI agents, reviewed and owned by a human.

## How it works

1. We agree on a written spec and acceptance criteria with the client.
2. AI coding agents build the work in small, tested tasks.
3. A human reviews every change, fixes what's wrong and takes responsibility for the result.
4. We demo, hand over and support the delivered work.

Work that repeats across projects gets packaged into reusable agents, which over time become products in their own right.

## Repository layout

| Path | Contents |
| --- | --- |
| [`docs/service-offer.md`](docs/service-offer.md) | What we sell and to whom |
| [`docs/toolkit.md`](docs/toolkit.md) | Accounts, installs and per-project setup |
| [`docs/delivery-workflow.md`](docs/delivery-workflow.md) | How a project goes from brief to handover |
| [`docs/pricing.md`](docs/pricing.md) | Pricing models, starting ranges and estimating |
| [`docs/contract-checklist.md`](docs/contract-checklist.md) | Points every client contract must cover |
| [`docs/client-acquisition.md`](docs/client-acquisition.md) | Where to find clients, with message templates |
| [`docs/pipeline.md`](docs/pipeline.md) | Lead tracker and first-projects goal |
| [`docs/case-study-template.md`](docs/case-study-template.md) | Case study format for finished projects |
| [`docs/reusable-agents.md`](docs/reusable-agents.md) | Log of repeated work and agent candidates |
| [`agents/`](agents/) | Reusable agent prompts |
| [`tools/freelance-agent/`](tools/freelance-agent/) | Agent that finds Freelancer.com projects, drafts bids, places approved ones and reports wins |
| [`tools/bid-board/`](tools/bid-board/) | The page that shows bids waiting, bids sent, and projects won |
| [`tools/bid-dashboard/`](tools/bid-dashboard/) | Local dashboard of public freelance jobs, with a suggested bid and a suggested proposal for each. It does not submit bids |
| [`docs/freelancer-profile.md`](docs/freelancer-profile.md) | Freelancer profile and résumé to fill in |
| [`website/`](website/) | The shop's one-page website; business details are in `website/site.config.js` |
| [`tools/website-tests/`](tools/website-tests/) | Browser tests for the website |
| [`examples/order-tracker/`](examples/order-tracker/) | Practice project delivered end to end: spec, tasks, app, tests, handover |
| [`templates/project/`](templates/project/) | Starter repository for each client project, with tests and CI |
| [`templates/contracts/`](templates/contracts/) | Quote and statement of work drafts (need legal review) |

## Website

The site in `website/` deploys to GitHub Pages at <https://agattus.github.io/AgentPoweredDevShop/> whenever a change to it lands on `main`. The bid board is published with it, unlinked from the homepage, at <https://agattus.github.io/AgentPoweredDevShop/bids/>.

One-time setup: in the repository's **Settings > Pages**, set **Source** to **GitHub Actions**, then run the **Deploy website** workflow from the **Actions** tab (or merge any change under `website/`).

## Starting a new client project

Follow [`templates/project/README.md`](templates/project/README.md): copy the template into a new repository, fill in `SPEC.md` with the client, and track agent work with `AGENT_TASKS.md`.
