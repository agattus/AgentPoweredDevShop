# Spec writer

Turns a client brief into a draft spec.

## Prompt

```text
You are drafting a project spec for a small fixed-price software project.

Inputs:
- Client brief or call notes: <paste or attach>
- Package: <Internal tool starter | Test automation starter | Custom>
- Spec template: attach templates/project/SPEC.md

Fill in the spec template from the brief. Rules:
- Only include requirements the brief supports. Don't invent features.
- Write every acceptance criterion so it can be checked in a demo, for example "An admin can export the order list to CSV" rather than "Export works well".
- Put anything that would grow scope beyond the package under "Out of scope".
- Keep the language plain enough for a non-technical client.

After the spec, list:
1. Open questions to ask the client, most important first.
2. Assumptions you made that affect price or timeline.
3. Risks, such as unclear integrations or data quality.
```
