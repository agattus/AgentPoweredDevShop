function projectText(project) {
  const jobs = (project.jobs ?? []).map((job) => job.name).join(" ");
  return `${project.title ?? ""}\n${project.description ?? project.preview_description ?? ""}\n${jobs}`.toLowerCase();
}

function containsTerm(text, term) {
  const escaped = term.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(text);
}

export function budgetUsd(project) {
  const rate = project.currency?.exchange_rate ?? (project.currency?.code === "USD" ? 1 : null);
  if (!rate || !project.budget) return null;
  return {
    min: Math.round((project.budget.minimum ?? 0) * rate),
    max: Math.round((project.budget.maximum ?? project.budget.minimum ?? 0) * rate),
  };
}

export function scoreProject(project, config, now = Date.now()) {
  const reasons = [];
  const text = projectText(project);

  const excluded = config.excludeKeywords.filter((term) => containsTerm(text, term));
  if (excluded.length) return { eligible: false, score: 0, reasons: [`excluded: ${excluded.join(", ")}`] };

  if (config.projectTypes.length && !config.projectTypes.includes(project.type)) {
    return { eligible: false, score: 0, reasons: [`project type ${project.type}`] };
  }
  if (project.frontend_project_status && project.frontend_project_status !== "open") {
    return { eligible: false, score: 0, reasons: ["not open"] };
  }

  const ageHours = (now / 1000 - (project.time_submitted ?? 0)) / 3600;
  if (ageHours > config.maxProjectAgeHours) {
    return { eligible: false, score: 0, reasons: [`posted ${Math.round(ageHours)}h ago`] };
  }

  const bidCount = project.bid_stats?.bid_count ?? 0;
  if (bidCount > config.maxBidCount) return { eligible: false, score: 0, reasons: [`${bidCount} bids already`] };

  const budget = budgetUsd(project);
  if (!budget || budget.max < config.minBudgetUsd) {
    return { eligible: false, score: 0, reasons: [`budget below $${config.minBudgetUsd}`] };
  }

  let best = { service: null, score: 0, matched: [] };
  for (const [service, def] of Object.entries(config.services)) {
    const matched = Object.keys(def.keywords).filter((term) => containsTerm(text, term));
    const score = matched.reduce((sum, term) => sum + def.keywords[term], 0);
    if (score > best.score) best = { service, score, matched };
  }
  if (!best.service) return { eligible: false, score: 0, reasons: ["no matching skills"] };
  reasons.push(`matched: ${best.matched.join(", ")}`);

  let score = best.score;
  if (bidCount <= 10) {
    score += 2;
    reasons.push(`only ${bidCount} bids`);
  }
  if (budget.max >= config.minBudgetUsd * 4) {
    score += 1;
    reasons.push("healthy budget");
  }
  if ((project.description ?? "").length < 200) {
    score -= 2;
    reasons.push("short brief");
  }

  return { eligible: score >= config.minScore, score, service: best.service, matched: best.matched, budget, reasons };
}

export function pickCandidates(projects, config, now = Date.now()) {
  const seen = new Set();
  const scored = [];
  for (const project of projects) {
    if (seen.has(project.id)) continue;
    seen.add(project.id);
    const result = scoreProject(project, config, now);
    if (result.eligible) scored.push({ project, ...result });
  }
  return scored.sort((a, b) => b.score - a.score);
}
