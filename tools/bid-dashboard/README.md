# Bid dashboard

A local page that lists public freelance jobs and suggests a bid and a short proposal for each one. You open the listing and place the bid yourself. This tool does not sign in, does not store credentials, and does not submit, draft, or automate bids.

## Run it

From this directory:

```bash
npm install
npm start
```

Open <http://localhost:3080>. The search box defaults to `web app`. Set `PORT` to use another port.

## Hosted on Vercel

Vercel runs the Hono app exported from `src/index.js`. Files in `public/` are the page. `/api/jobs` reads the same public feeds as the local server. `npm start` in this directory still serves <http://localhost:3080>.

The hosted page is <https://bid-dashboard-seven.vercel.app>. It does not sign in, store credentials, or submit bids.

## Search

The search box is sent to Freelancer and PeoplePerHour. Arc, Wellfound, and Gun.io are read from their public pages, which do not take a search. Every board keeps a listing only when each search word appears in the title, excerpt, or skills. Small words such as "the" and "for" are ignored. Matching ignores case. A word matches that word or the same word with a simple ending, so "engineer" matches "engineering". "app" also matches "application", and "web" matches "website". Listings with the words in the title come first. A board with no match says so and does not fill in unrelated jobs. Upwork, Fiverr, Guru, Contra, and Toptal are not listed: those sites block this server or require a signed-in account, and the dashboard does not invent rows for them.

For my skills starts on. It keeps a listing when the title, excerpt, or skills match the profile in [`docs/freelancer-profile.md`](../../docs/freelancer-profile.md): internal web tools and test automation, including JavaScript, React, Node.js, dashboards, and Playwright. A logo, illustration, or other listing outside that profile is hidden until the filter is turned off. The same check decides whether a proposal is safe to copy. Freelancer bid counts and PeoplePerHour proposal counts are shown on the row. A listing with 40 or more bids is left out of For my skills, because a new bid is unlikely to be seen. Listings with no count stay in the filter.

## What is live

| Board | Data in this dashboard |
| --- | --- |
| Freelancer | Live. Public projects API. No account. |
| PeoplePerHour | Live. Public job search page. |
| Arc | Live. Public remote jobs page. |
| Wellfound | Live featured listings on the public jobs page, not the full signed-in search. |
| Gun.io | Live role blurbs on the public jobs page. No per-role URL or budget. Each link opens that page. |

If a public feed fails, that board is marked Unavailable and shows no rows.

## Suggested bid

A stated range uses 40% of the way from the low end to the high end, rounded down, and kept inside the band. A single stated amount uses 85% of that amount, rounded down. A missing budget is flagged and no amount is invented. The label is a suggestion, not a guarantee of a win.

## Suggested proposal

Each job row has a Describe your proposal block. Pasteable text is written only when the listing matches the profile in [`docs/freelancer-profile.md`](../../docs/freelancer-profile.md): internal web tools and test automation. The sentences use the title, a finished excerpt, the listed skills that are also on that profile, and the budget when those are present. A preview cut off mid-word is not quoted. A listing such as logo design is marked Outside profile and has no Copy button, so the text does not claim work the profile does not do. A missing budget is called out and no price is invented. You paste a matching suggestion yourself and edit it first. The page does not submit or draft a bid.

## Checks

`npm test` and `npm run lint`.
