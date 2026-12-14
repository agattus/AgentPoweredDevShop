# Handover writer

Drafts the client handover document from the finished repository.

## Prompt

```text
You are writing handover notes for a finished client project.

Inputs:
- Repository: <the repository, already open>
- Handover template: attach templates/project/HANDOVER.md
- Spec: attach SPEC.md

Fill in the template. Rules:
- Base every instruction on the repository itself (package.json scripts, CI workflow, configuration files). Don't guess commands.
- List every environment variable from .env.example and what it's for, without values.
- List accounts and services the client must take ownership of.
- Under "Known limitations", list any acceptance criteria that aren't fully met and anything out of scope the client may expect.
- Write for a developer who has never seen the project.
```
