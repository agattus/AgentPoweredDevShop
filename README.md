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
| [`docs/delivery-workflow.md`](docs/delivery-workflow.md) | How a project goes from brief to handover |
| [`docs/pricing.md`](docs/pricing.md) | Pricing models and rules |
| [`docs/contract-checklist.md`](docs/contract-checklist.md) | Points every client contract must cover |
| [`docs/reusable-agents.md`](docs/reusable-agents.md) | Log of repeated work and agent candidates |
| [`templates/project/`](templates/project/) | Starter files for each new client project |

## Starting a new client project

Copy `templates/project/` into a new repository (or a folder under `projects/`), fill in `SPEC.md` with the client, and track agent work with `AGENT_TASKS.md`.
