# Delivery workflow

```mermaid
flowchart LR
  brief[ClientBrief] --> spec[WrittenSpecAndAcceptanceCriteria]
  spec --> build[AgentsBuildInSmallTasks]
  build --> tests[AutomatedTests]
  tests --> review[HumanReviewAndFixes]
  review --> demo[ClientDemo]
  demo --> handover[HandoverAndSupportNotes]
```

## 1. Brief

Collect the client's goal, users, constraints, existing systems and deadline. Confirm whether client code or data may be sent to cloud AI providers.

## 2. Spec

Fill in `templates/project/SPEC.md`. The client signs off on scope and acceptance criteria before any build work starts.

## 3. Build

- Split the spec into small tasks in `AGENT_TASKS.md`, each with its own acceptance check.
- Give agents one task at a time, with the relevant spec section and constraints.
- Every task lands as a pull request.

## 4. Test

- Each pull request includes or updates automated tests.
- CI must pass before review.

## 5. Review

- A human reads every diff. Nothing merges unreviewed.
- Check for invented APIs, hard-coded secrets, missing error handling and scope creep.
- Use the pull request template checklist.

## 6. Demo and handover

- Demo against the acceptance criteria.
- Hand over the code, setup instructions, credentials transfer plan and known limitations.
- Agree on the support or retainer terms.

## Quality rules

- Keep secrets out of prompts, code and repositories.
- Log what agents did so it can be explained to the client.
- Record repeated work in `docs/reusable-agents.md`.
