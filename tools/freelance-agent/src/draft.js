export const MAX_BID_LENGTH = 1500;

const APPROACH = {
  "internal-tool": [
    "agree a short written spec with acceptance criteria before I start, so we both know exactly what done looks like",
    "build it in small steps with a demo you can click through early",
    "include automated tests for the main flows and clear setup and handover notes",
  ],
  "test-automation": [
    "agree the key user journeys and endpoints to cover before I start",
    "write Playwright tests that run in your CI on every change",
    "send a short report of any defects I find along the way",
  ],
};

function roundAmount(value) {
  if (value >= 1000) return Math.round(value / 50) * 50;
  if (value >= 100) return Math.round(value / 10) * 10;
  return Math.round(value);
}

export function bidAmount(project, config) {
  const { minimum = 0, maximum = minimum } = project.budget;
  const rate = project.currency?.exchange_rate || 1;
  const floor = config.minBudgetUsd / rate;
  const midpoint = (minimum + maximum) / 2;
  const amount = roundAmount(Math.max(midpoint, floor, minimum));
  return Math.min(amount, maximum);
}

function firstSentence(text) {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  const match = clean.match(/^(.{20,180}?[.!?])(\s|$)/);
  return match ? match[1] : clean.slice(0, 140);
}

export function draftBid(candidate, config) {
  const { project, service, matched } = candidate;
  const def = config.services[service];
  const skills = matched.slice(0, 3).join(", ");
  const steps = APPROACH[service].map((step, i) => `${i + 1}. ${step[0].toUpperCase()}${step.slice(1)}.`).join("\n");

  const text = [
    "Hi,",
    "",
    `I read your brief for "${project.title}", in particular: "${firstSentence(project.description)}" This is exactly the kind of work I specialise in (${skills}).`,
    "",
    "How I'd approach it:",
    steps,
    "",
    "I work with AI coding agents for speed, and I personally review and test every change before it reaches you, so you get fast delivery without cutting corners.",
    "",
    `Example of my process (spec, code, tests and handover): ${config.portfolio.exampleProject}`,
    `More about how I work: ${config.portfolio.website}`,
    "",
    "One question so I can be precise: is there an existing system or data I'd need to connect to?",
    "",
    "Happy to start with a quick call to confirm scope.",
  ].join("\n");

  return {
    projectId: project.id,
    amount: bidAmount(project, config),
    currency: project.currency?.code ?? "USD",
    period: def.deliveryDays,
    text: text.slice(0, MAX_BID_LENGTH),
  };
}
