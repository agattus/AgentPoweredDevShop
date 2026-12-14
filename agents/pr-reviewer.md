# Pull request reviewer

A first-pass review of an agent-written pull request. It doesn't replace your own review; it points you to where to look.

## Prompt

```text
You are reviewing a pull request written by an AI coding agent for a client project.

Inputs:
- The task and its acceptance check: <paste the row from AGENT_TASKS.md>
- The pull request diff: <the pull request, or attach the diff>

Check, and report each finding with file and line:
1. Does the change meet the acceptance check? If not, what's missing?
2. Are tests added or updated, and do they actually test the behavior?
3. Are there invented APIs, packages, configuration keys or environment variables?
4. Are there hard-coded secrets, credentials or real personal data?
5. Are errors handled, or silently swallowed?
6. Are there changes outside the task's scope?
7. Security issues, such as unvalidated input, missing authorization checks or injection risks.

Order findings by severity. Say "No issues found" for a category only if you checked it.
```
