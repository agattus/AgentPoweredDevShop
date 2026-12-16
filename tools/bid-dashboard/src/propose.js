/**
 * Suggest a few sentences for the proposal field on the freelance site.
 * Uses only the title, excerpt, skills, and budget that were actually listed.
 * Does not invent credentials, a price, or a client name.
 * The result is a suggestion the bidder edits and pastes themselves.
 */

function clip(text, max) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

function asSentence(text) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  return /[.!?…]$/.test(clean) ? clean : `${clean}.`;
}

function workTitle(title) {
  const clean = String(title || "").replace(/\s+/g, " ").trim().replace(/^Example:\s*/i, "");
  return clip(clean || "this job", 120);
}

function skillPhrase(skills) {
  const seen = new Set();
  const names = [];
  let extra = false;
  for (const skill of Array.isArray(skills) ? skills : []) {
    const name = String(skill ?? "").replace(/\s+/g, " ").trim();
    if (!name || name.length > 40) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    if (names.length === 6) {
      extra = true;
      break;
    }
    names.push(name);
  }
  if (!names.length) return "";
  if (extra) return `The listing names these skills: ${names.join(", ")}, and others.`;
  return `The listing names these skills: ${joinSkills(names)}.`;
}

function joinSkills(skills) {
  if (skills.length === 1) return skills[0];
  if (skills.length === 2) return `${skills[0]} and ${skills[1]}`;
  return `${skills.slice(0, -1).join(", ")} and ${skills[skills.length - 1]}`;
}

export function suggestProposal({ title, excerpt, skills, budgetLabel, suggestion } = {}) {
  const name = workTitle(title);
  const parts = [`I can do the work described in "${name}".`];
  const description = clip(excerpt, 160);
  if (description) parts.push(`The listing says: ${asSentence(description)}`);
  const skillsSentence = skillPhrase(skills);
  if (skillsSentence) parts.push(skillsSentence);

  const offer = suggestion && !suggestion.budgetMissing && suggestion.label;
  const budget = budgetLabel && budgetLabel !== "Not listed" ? budgetLabel : "";
  if (offer && budget) {
    parts.push(`I would offer ${suggestion.label} against the stated budget of ${budget}.`);
  } else if (offer) {
    parts.push(`I would offer ${suggestion.label}.`);
  } else if (budget) {
    parts.push(`The stated budget is ${budget}. I would confirm the price after reading the full listing.`);
  } else {
    parts.push("No budget is listed, so I would confirm the price after reading the full listing.");
  }
  parts.push("I would agree a short written scope for this work before starting.");
  return { label: "Suggestion", text: parts.join(" ") };
}
