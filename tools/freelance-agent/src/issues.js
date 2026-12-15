import { projectUrl } from "./freelancer.js";

export const LABELS = {
  candidate: "bid-candidate",
  approved: "approved",
  placed: "bid-placed",
  awarded: "awarded",
  notWon: "not-won",
  failed: "bid-failed",
  delivery: "delivery",
};

const TEXT_START = "<!-- bid-text-start -->";
const TEXT_END = "<!-- bid-text-end -->";

export function candidateTitle(project) {
  return `[Bid] ${project.title} (#${project.id})`;
}

export function projectIdFromTitle(title) {
  const match = /\(#(\d+)\)\s*$/.exec(title ?? "");
  return match ? Number(match[1]) : null;
}

export function candidateBody(candidate, bid) {
  const { project, budget, score, reasons, service } = candidate;
  const description = (project.description ?? "").replace(/\r/g, "").slice(0, 3000);
  return [
    `**Project:** [${project.title}](${projectUrl(project)})`,
    `**Budget:** ${project.currency?.sign ?? ""}${project.budget.minimum} to ${project.currency?.sign ?? ""}${project.budget.maximum} ${bid.currency} (about $${budget.min} to $${budget.max} USD)`,
    `**Bids so far:** ${project.bid_stats?.bid_count ?? 0}`,
    `**Fit:** ${service}, score ${score} (${reasons.join("; ")})`,
    "",
    "## Our bid",
    "",
    "Edit any of the three fields below, then add the **approved** label to place the bid. Close the issue to skip it.",
    "",
    `Amount: ${bid.amount}`,
    `Currency: ${bid.currency}`,
    `Delivery days: ${bid.period}`,
    "",
    TEXT_START,
    bid.text,
    TEXT_END,
    "",
    "<details><summary>Client's brief</summary>",
    "",
    "```text",
    description.replace(/```/g, "'''"),
    "```",
    "",
    "</details>",
  ].join("\n");
}

export function parseBid(body) {
  const amount = Number(/^Amount:\s*([\d.]+)\s*$/m.exec(body ?? "")?.[1]);
  const period = Number(/^Delivery days:\s*(\d+)\s*$/m.exec(body ?? "")?.[1]);
  const start = body?.indexOf(TEXT_START) ?? -1;
  const end = body?.indexOf(TEXT_END) ?? -1;
  const text = start >= 0 && end > start ? body.slice(start + TEXT_START.length, end).trim() : "";

  const errors = [];
  if (!(amount > 0)) errors.push("Amount must be a positive number.");
  if (!(Number.isInteger(period) && period > 0)) errors.push("Delivery days must be a whole number above 0.");
  if (text.length < 100) errors.push("Bid text between the markers must be at least 100 characters.");
  if (text.length > 1500) errors.push("Bid text must be at most 1500 characters.");
  return { amount, period, text, errors };
}

export function deliveryBody(issue, projectUrlText) {
  return [
    `We won the project from #${issue.number}. Project page: ${projectUrlText}`,
    "",
    "Delivery checklist (see docs/delivery-workflow.md):",
    "",
    "- [ ] Message the client to confirm scope and kick-off",
    "- [ ] Write the spec with agents/spec-writer.md and get sign-off",
    "- [ ] Create the project repository from templates/project/",
    "- [ ] Plan tasks with agents/task-planner.md",
    "- [ ] Build with the dev agent, one pull request per task",
    "- [ ] Review each pull request with agents/pr-reviewer.md and by hand",
    "- [ ] Demo against the acceptance criteria",
    "- [ ] Hand over with agents/handover-writer.md",
    "- [ ] Ask for a review and testimonial",
  ].join("\n");
}
