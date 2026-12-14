# Order tracker (example project)

A practice project delivered end to end with the shop's workflow, for a fictional client, Sunrise Bakery. Use it as a portfolio demo and as a reference for real projects.

![Order tracker screenshot](docs/screenshot.png)

## Follow the workflow

| Step | File |
| --- | --- |
| 1. Spec with acceptance criteria | [`SPEC.md`](SPEC.md) |
| 2. Task plan | [`AGENT_TASKS.md`](AGENT_TASKS.md) |
| 3. Build | [`src/`](src/) (API and storage) and [`public/`](public/) (web page) |
| 4. Tests | [`test/`](test/) (unit and API) and [`e2e/`](e2e/) (browser) |
| 5. Handover | [`HANDOVER.md`](HANDOVER.md) |

## Run it

```bash
npm install
npm start
```

Then open <http://localhost:3000>.

## Test it

```bash
npm run lint
npm test
npx playwright install chromium
npm run test:e2e
```

## What the review caught

The browser tests found a real bug before delivery. The form looked up its fields with `form.elements[field]`, but `form.elements.item` is the collection's built-in `item()` method, not the "Item" input, so showing validation errors crashed. A visual check of a screenshot also caught the due-date input overflowing its card. Both were fixed before handover, which is why every change gets tests and a human look.
