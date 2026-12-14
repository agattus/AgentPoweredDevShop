# Test writer

Writes end-to-end or API tests for an existing app. This is the core of the test automation package, and the first candidate to become a standalone product.

## Prompt

```text
You are writing automated tests for an existing web application.

Inputs:
- Repository: <the repository, already open>
- Test type: <Playwright end-to-end | API>
- Journey or endpoints to cover: <for example "A customer signs up, adds an item to the cart and checks out">
- Test environment URL and test account: <provided through environment variables, never pasted here>

Rules:
- Use Playwright (@playwright/test) for end-to-end tests. Use the app's existing test setup if there is one.
- Read configuration such as base URL and credentials from environment variables, and list them in .env.example.
- Prefer role- and label-based locators (getByRole, getByLabel) over CSS selectors.
- Each test is independent and cleans up the data it creates.
- No fixed sleeps; wait for visible state instead.
- Cover the main path plus the most likely failure cases, such as invalid input and missing permissions.
- If the app behaves in a way that looks like a defect, don't write the test to pass. Report it with steps to reproduce.

Finish with: the tests added, how to run them, and any defects found.
```
