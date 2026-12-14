# Reusable agents

After each project, record work that repeated and how long it took. When the same task shows up across several projects, it's a candidate for a reusable agent, and eventually a product.

Prompts for agents already packaged are in [`agents/`](../agents/).

## Log

| Project | Repeated task | Time spent | Notes |
| --- | --- | --- | --- |
| | | | |

## Agent candidates

| Candidate | Seen in projects | Inputs | Output | Status |
| --- | --- | --- | --- | --- |
| Spec writer | Every project (by design) | Brief, call notes | Draft spec | Prompt in `agents/spec-writer.md` |
| Task planner | Every project (by design) | Signed-off spec | Task table | Prompt in `agents/task-planner.md` |
| Test writer | Test automation package | Journey or endpoint | Playwright or API tests | Prompt in `agents/test-writer.md`; product candidate |
| Pull request reviewer | Every pull request | Diff and task | Review findings | Prompt in `agents/pr-reviewer.md` |
| Handover writer | Every project (by design) | Finished repository | Handover notes | Prompt in `agents/handover-writer.md` |

## From prompt to product

Promote a candidate when it has been used on at least three projects and saves meaningful time each time:

1. **Prompt:** a reusable prompt in `agents/`.
2. **Script:** a small tool that runs the prompt through a model API with fixed inputs and checks the output.
3. **Service:** offered to clients as its own package (for example "automated test suite in 48 hours").
4. **Product:** a hosted agent clients use directly, which is the long-term "agent consultants" goal.
