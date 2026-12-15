import { draftBid } from "./draft.js";
import { projectUrl } from "./freelancer.js";
import { LABELS, candidateBody, candidateTitle, deliveryBody, parseBid, projectIdFromTitle } from "./issues.js";
import { pickCandidates } from "./score.js";

const STALE_CANDIDATE_DAYS = 3;
const BOT_LOGIN = "github-actions[bot]";

function hasLabel(issue, name) {
  return (issue.labels ?? []).some((label) => (typeof label === "string" ? label : label.name) === name);
}

export async function findProjects(config, { freelancer, github, dryRun = false, log = console.log, now = Date.now() }) {
  const projects = [];
  for (const query of config.searchQueries) {
    projects.push(
      ...(await freelancer.searchProjects({
        query,
        limit: config.projectsPerQuery,
        projectTypes: config.projectTypes,
        languages: config.languages,
      })),
    );
  }
  const candidates = pickCandidates(projects, config, now);
  log(`Searched ${config.searchQueries.length} queries, ${projects.length} results, ${candidates.length} good fits.`);

  let known = new Set();
  if (!dryRun) {
    await github.ensureLabels(Object.values(LABELS));
    const issues = await github.listIssues({ labels: LABELS.candidate });
    known = new Set(issues.map((issue) => projectIdFromTitle(issue.title)));
    await closeStaleCandidates(issues, github, now, log);
  }

  const fresh = candidates.filter((c) => !known.has(c.project.id)).slice(0, config.maxCandidatesPerRun);
  for (const candidate of fresh) {
    const bid = draftBid(candidate, config);
    const title = candidateTitle(candidate.project);
    if (dryRun) {
      log(`\n=== ${title} | score ${candidate.score} | ${bid.amount} ${bid.currency}, ${bid.period} days`);
      log(projectUrl(candidate.project));
      log(bid.text);
    } else {
      const issue = await github.createIssue({ title, body: candidateBody(candidate, bid), labels: [LABELS.candidate] });
      log(`Opened #${issue.number}: ${title}`);
    }
  }
  return fresh;
}

async function closeStaleCandidates(issues, github, now, log) {
  const cutoff = now - STALE_CANDIDATE_DAYS * 24 * 3600 * 1000;
  for (const issue of issues) {
    if (issue.state !== "open" || hasLabel(issue, LABELS.approved) || hasLabel(issue, LABELS.placed)) continue;
    if (new Date(issue.created_at).getTime() > cutoff) continue;
    await github.comment(issue.number, `Not approved within ${STALE_CANDIDATE_DAYS} days, so closing; the project has probably moved on.`);
    await github.close(issue.number);
    log(`Closed stale candidate #${issue.number}`);
  }
}

export async function placeBid(config, { issueNumber, freelancer, github, log = console.log }) {
  const issue = await github.getIssue(issueNumber);
  if (issue.user?.login !== BOT_LOGIN || !hasLabel(issue, LABELS.candidate)) {
    log(`#${issueNumber} is not a bid candidate opened by the agent; ignoring.`);
    return { placed: false };
  }
  if (!hasLabel(issue, LABELS.approved) || hasLabel(issue, LABELS.placed)) {
    log(`#${issueNumber} is not approved, or the bid is already placed; ignoring.`);
    return { placed: false };
  }

  const projectId = projectIdFromTitle(issue.title);
  const bid = parseBid(issue.body);
  if (!projectId) bid.errors.push("Couldn't read the project ID from the issue title.");
  if (bid.errors.length) {
    await github.comment(issueNumber, `Didn't place the bid:\n\n${bid.errors.map((e) => `- ${e}`).join("\n")}\n\nFix the issue text and add the **approved** label again.`);
    await github.removeLabel(issueNumber, LABELS.approved);
    return { placed: false, errors: bid.errors };
  }

  try {
    const bidderId = await freelancer.getSelfId();
    const result = await freelancer.placeBid({ projectId, bidderId, amount: bid.amount, period: bid.period, description: bid.text });
    await github.comment(issueNumber, `Bid placed on Freelancer.com (bid ID ${result.id}) for ${bid.amount}, delivery in ${bid.period} days. I'll check its status every hour.`);
    await github.addLabels(issueNumber, [LABELS.placed]);
    await github.removeLabel(issueNumber, LABELS.failed);
    log(`Placed bid ${result.id} for #${issueNumber}`);
    return { placed: true, bidId: result.id };
  } catch (error) {
    await github.comment(issueNumber, `Placing the bid failed: ${error.message}\n\nAdd the **approved** label again to retry.`);
    await github.addLabels(issueNumber, [LABELS.failed]);
    await github.removeLabel(issueNumber, LABELS.approved);
    log(`Bid failed for #${issueNumber}: ${error.message}`);
    return { placed: false, errors: [error.message] };
  }
}

function isAwarded(bid) {
  return bid.award_status === "awarded" || bid.frontend_bid_status === "awarded";
}

function isLost(bid) {
  return ["rejected", "revoked", "canceled"].includes(bid.award_status) || bid.retracted === true;
}

export async function monitorBids(config, { freelancer, github, sendEmail, log = console.log }) {
  const issues = (await github.listIssues({ labels: LABELS.placed, state: "open" })).filter(
    (issue) => !hasLabel(issue, LABELS.awarded),
  );
  if (!issues.length) {
    log("No open bids to check.");
    return [];
  }

  const byProject = new Map(issues.map((issue) => [projectIdFromTitle(issue.title), issue]));
  const bidderId = await freelancer.getSelfId();
  const bids = await freelancer.getMyBids({ bidderId, projectIds: [...byProject.keys()] });
  const outcomes = [];

  for (const bid of bids) {
    const issue = byProject.get(bid.project_id);
    if (!issue) continue;

    if (isAwarded(bid)) {
      const url = /\*\*Project:\*\* \[[^\]]*\]\(([^)]+)\)/.exec(issue.body ?? "")?.[1] ?? "https://www.freelancer.com/dashboard";
      const title = issue.title.replace(/^\[Bid\]\s*/, "").replace(/\s*\(#\d+\)$/, "");
      const delivery = await github.createIssue({
        title: `Deliver: ${title}`,
        body: deliveryBody(issue, url),
        labels: [LABELS.delivery],
      });
      await github.addLabels(issue.number, [LABELS.awarded]);
      await github.comment(issue.number, `We won this project. Accept the award on Freelancer.com, then follow the delivery checklist in #${delivery.number}.`);
      const email = await sendEmail({
        subject: `Project won: ${title}`,
        text: `Good news: the client awarded you "${title}" on Freelancer.com.\n\n1. Accept the award on Freelancer.com: ${url}\n2. Follow the delivery checklist: https://github.com/${config.github.repository}/issues/${delivery.number}\n`,
      });
      log(`Awarded: #${issue.number}; delivery issue #${delivery.number}; email ${email.sent ? "sent" : `not sent (${email.reason})`}`);
      outcomes.push({ issue: issue.number, outcome: "awarded", email });
    } else if (isLost(bid)) {
      await github.addLabels(issue.number, [LABELS.notWon]);
      await github.comment(issue.number, "The client chose someone else or the project was cancelled, so closing.");
      await github.close(issue.number);
      log(`Not won: #${issue.number}`);
      outcomes.push({ issue: issue.number, outcome: "not-won" });
    }
  }
  return outcomes;
}
