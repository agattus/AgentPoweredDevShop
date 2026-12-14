# Reusable agents

Prompts for steps that repeat in every project. Paste one into a Cursor agent (or any capable model), replace the `<placeholders>`, and attach the files it asks for.

| Agent | Input | Output |
| --- | --- | --- |
| [`spec-writer.md`](spec-writer.md) | Client brief or call notes | Draft `SPEC.md` plus open questions |
| [`task-planner.md`](task-planner.md) | Signed-off `SPEC.md` | `AGENT_TASKS.md` task table |
| [`test-writer.md`](test-writer.md) | A user journey or endpoint and access details | Playwright or API tests |
| [`pr-reviewer.md`](pr-reviewer.md) | A pull request diff and its task | Review findings against the checklist |
| [`handover-writer.md`](handover-writer.md) | The finished repository | Draft `HANDOVER.md` |

## Rules for every agent

- The output is a draft. A human reviews it before it reaches a client or merges.
- Never paste secrets, credentials or real personal data into a prompt.
- If a prompt keeps needing the same manual fix, update the prompt and log it in [`docs/reusable-agents.md`](../docs/reusable-agents.md).
