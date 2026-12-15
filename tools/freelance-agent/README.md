# Freelance agent

Finds Freelancer.com projects that fit our services, drafts a bid for each, places the bids you approve, and emails you when you win one.

```mermaid
flowchart LR
  find[FindEvery2Hours] --> issue[GitHubIssuePerProject]
  issue --> approve[YouAddApprovedLabel]
  approve --> bid[PlaceBidViaAPI]
  bid --> monitor[CheckHourly]
  monitor --> won[DeliveryIssueAndEmail]
```

1. **Find (every 2 hours):** searches active projects via the official Freelancer.com API, scores each one against `config.json` and opens a `bid-candidate` issue for each good fit, with a drafted bid.
2. **Approve (you):** read the issue, edit the amount, delivery days or text if needed, then add the `approved` label. To skip a project, close the issue. Candidates nobody approves are closed after 3 days.
3. **Place:** adding `approved` places the bid through the API and labels the issue `bid-placed`. If it fails, the issue gets `bid-failed` and a comment explaining why.
4. **Monitor (hourly):** checks placed bids. When one is awarded, it labels the issue `awarded`, opens a `delivery` issue with the delivery checklist, and emails you. Lost bids are labelled `not-won` and closed.

Bids are only ever placed after a person approves them.

The readable view of all of this is the [bid board](https://agattus.github.io/AgentPoweredDevShop/bids/). It groups projects into Needs you, Sent, Won, and Passed. Approving still means adding the `approved` label; the board's button opens the matching GitHub issue.

## One-time setup

### 1. Freelancer.com account (you)

1. Sign up at freelancer.com with your Gmail address, in your own name.
2. Complete email, phone and ID verification.
3. Fill in the profile from [`docs/freelancer-profile.md`](../../docs/freelancer-profile.md).
4. Check your bid allowance. Free accounts get a small number of bids each month; a paid membership adds more.

### 2. API access token (you)

A personal access token is enough. You do not need to create an OAuth app.

1. While logged in to your real Freelancer account, open <https://accounts.freelancer.com/settings/develop> (the Production link on the Personal Access Tokens page). Ignore the sandbox link.
2. Under Application Dashboard, generate a token and copy the Access Token. Freelancer shows it once.
3. Keep the token private. It acts as you on Freelancer.com. Put it only in the `FREELANCER_TOKEN` secret below, never in the repo or in chat.
4. The token lasts 30 days, and only one token can be active. Set a reminder for day 25: generate a new one on the same page and replace the GitHub secret the same day. Generating a new token turns the old one off.

### 3. Email notifications (you)

The agent emails you through your Gmail account:

1. Turn on 2-Step Verification for the Google account.
2. Create an app password at <https://myaccount.google.com/apppasswords>.

### 4. GitHub settings (you)

In the repository, open **Settings > Secrets and variables > Actions**.

Secrets:

| Name | Value |
| --- | --- |
| `FREELANCER_TOKEN` | The token from step 2 |
| `NOTIFY_EMAIL` | Your Gmail address |
| `SMTP_USER` | Your Gmail address |
| `SMTP_PASS` | The Gmail app password from step 3 |

Variables:

| Name | Value |
| --- | --- |
| `FREELANCE_AGENT_ENABLED` | `true`, to turn on the schedules |
| `FREELANCER_API_BASE` | Optional: `https://www.freelancer-sandbox.com/api` to try everything on Freelancer's sandbox first (needs a sandbox account and token) |

The email address lives in secrets rather than in this public repository, to keep it away from spam scrapers.

### 5. First run

1. Open **Actions > Freelance agent - find projects > Run workflow**.
2. Check the **Issues** tab for `bid-candidate` issues.
3. Approve one and watch the **Freelance agent - place bid** run.

## Tuning

Everything is in [`config.json`](config.json):

- `searchQueries`: what to search for
- `services`: keywords and weights for each service, plus delivery days
- `excludeKeywords`: topics we never bid on
- `minBudgetUsd`, `maxBidCount`, `maxProjectAgeHours`, `minScore`: how picky to be
- `maxCandidatesPerRun`: how many issues each run may open

Check what the agent would pick right now, without opening issues:

```bash
npm install
npm run find:dry-run
```

## What to expect

Freelancer.com projects often attract 100 or more bids within a day, and many budgets are small. That's why the agent runs every 2 hours and skips projects that already have more than `maxBidCount` bids. Some runs will find nothing, which is fine. Approve promptly, because early bids get read.

GitHub pauses scheduled workflows in public repositories after 60 days without commits. If that happens, re-enable them from the **Actions** tab.

## Commands

```bash
npm run find:dry-run   # print the drafts it would open
npm run find           # open issues (needs GITHUB_TOKEN)
npm run place -- 12    # place the bid from issue 12 (needs FREELANCER_TOKEN, GITHUB_TOKEN)
npm run monitor        # check bids (needs FREELANCER_TOKEN, GITHUB_TOKEN; SMTP_* for email)
npm test
```
