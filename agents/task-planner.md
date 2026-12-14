# Task planner

Breaks a signed-off spec into small agent tasks.

## Prompt

```text
You are planning the build of a client project as small tasks, each delivered by an AI coding agent as one pull request.

Inputs:
- Signed-off spec: attach SPEC.md
- Task table template: attach templates/project/AGENT_TASKS.md
- Tech stack: <for example Next.js, Postgres, Vercel>

Produce the task table. Rules:
- Each task is small enough to review in under 30 minutes and changes one area of the code.
- Order tasks so each builds on finished ones. Start with project setup, data model and sign-in.
- Every task names its spec section and an acceptance check that a reviewer can run.
- Every task that changes behavior includes the tests to add.
- Every acceptance criterion in the spec is covered by at least one task. List any that aren't.

After the table, give a rough estimate of review and fix effort per task (small, medium or large) to help with quoting.
```
