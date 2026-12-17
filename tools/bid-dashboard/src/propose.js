/**
 * Suggest a few sentences for the proposal field on the freelance site.
 * Uses the title, a finished excerpt, skills that are also on the profile,
 * and the budget when those exist.
 * The profile is internal web tools and test automation
 * (see docs/freelancer-profile.md). A listing outside that profile does not
 * get pasteable text, so a copied proposal does not claim work the profile
 * does not do. Does not invent credentials, a price, or a client name.
 */

const PROFILE_TERMS = [
  "javascript",
  "node.js",
  "nodejs",
  "react",
  "next.js",
  "nextjs",
  "postgresql",
  "postgres",
  "sqlite",
  "express",
  "playwright",
  "test automation",
  "automated test",
  "software testing",
  "qa",
  "github actions",
  "web development",
  "web app",
  "web application",
  "dashboard",
  "internal tool",
  "admin panel",
  "admin dashboard",
  "spreadsheet",
  "google sheets",
  "full-stack",
  "full stack",
  "frontend",
  "front-end",
  "backend",
  "back-end",
];

const TEST_TERMS = ["playwright", "test automation", "automated test", "software testing", "qa"];

const OUTSIDE_TERMS = [
  "logo",
  "illustration",
  "illustrator",
  "photoshop",
  "seo",
  "data entry",
  "wordpress",
  "shopify",
];

function hasTerm(text, term) {
  const escaped = term.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, "i").test(text);
}

function matchingTerms(text, terms) {
  return terms.filter((term) => hasTerm(text, term));
}

function cleanExcerpt(text, max = 180) {
  let clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const cutOff = /\s+[A-Za-z]{1,2}$/.test(clean);
  if (cutOff) clean = clean.replace(/\s+[A-Za-z]{1,2}$/, "").trim();
  if (cutOff) {
    const end = Math.max(clean.lastIndexOf("."), clean.lastIndexOf("!"), clean.lastIndexOf("?"));
    if (end >= 0) clean = clean.slice(0, end + 1).trim();
    else return "";
  }
  if (clean.length > max) {
    const window = clean.slice(0, max);
    const sentence = Math.max(window.lastIndexOf("."), window.lastIndexOf("!"), window.lastIndexOf("?"));
    if (sentence >= 40) {
      clean = window.slice(0, sentence + 1).trim();
    } else {
      const space = window.lastIndexOf(" ");
      const clipped = (space >= 40 ? window.slice(0, space) : window).trim();
      clean = /[.!?…]$/.test(clipped) ? clipped : `${clipped}…`;
    }
  }
  if (!clean) return "";
  if (/[.!?…]$/.test(clean)) return clean;
  const last = clean.split(" ").pop() || "";
  if (last.length < 3) return "";
  return `${clean}.`;
}

function workTitle(title) {
  const clean = String(title || "").replace(/\s+/g, " ").trim().replace(/^Example:\s*/i, "");
  return clean.slice(0, 120) || "this job";
}

function skillNames(skills) {
  if (!Array.isArray(skills)) return [];
  const seen = new Set();
  const names = [];
  for (const skill of skills) {
    const name = String(skill ?? "").replace(/\s+/g, " ").trim();
    if (!/[A-Za-z]/.test(name) || name.length < 2 || name.length > 40) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }
  return names;
}

function profileSkills(skills) {
  return skillNames(skills).filter((name) => matchingTerms(name, PROFILE_TERMS).length > 0).slice(0, 6);
}

function joinSkills(skills) {
  if (skills.length === 1) return skills[0];
  if (skills.length === 2) return `${skills[0]} and ${skills[1]}`;
  return `${skills.slice(0, -1).join(", ")} and ${skills[skills.length - 1]}`;
}

function outsideProfile(text) {
  return matchingTerms(text, OUTSIDE_TERMS).length > 0;
}

function listingText({ title, excerpt, skills } = {}) {
  return [title, excerpt, ...(Array.isArray(skills) ? skills : [])].join("\n");
}

export function matchesProfile(job = {}) {
  const listed = listingText(job);
  if (outsideProfile(listed)) return false;
  return matchingTerms(listed, PROFILE_TERMS).length > 0;
}

function focusSentence(terms) {
  const tests = terms.some((term) => TEST_TERMS.includes(term));
  const tools = terms.some((term) => !TEST_TERMS.includes(term));
  if (tests && tools) return "I build internal web tools and automated test suites.";
  if (tests) return "I build automated test suites.";
  return "I build internal web tools.";
}

export function suggestProposal({ title, excerpt, skills, budgetLabel, suggestion } = {}) {
  const name = workTitle(title);
  const description = cleanExcerpt(excerpt);
  const listed = listingText({ title, excerpt, skills });
  const terms = matchingTerms(listed, PROFILE_TERMS);
  const overlap = profileSkills(skills);
  const profileMatch = matchesProfile({ title, excerpt, skills });

  if (!profileMatch) {
    const parts = [
      `Do not paste a proposal for "${name}".`,
      "The profile is internal web tools and test automation, and this listing does not match it.",
      "A proposal that says you can do this work is what the freelance site flags as inconsistent with your profile.",
    ];
    return { label: "Outside profile", copyable: false, matchesProfile: false, text: parts.join(" ") };
  }

  const parts = [
    `${focusSentence(terms)} I read the listing for "${name}".`,
  ];
  if (description) parts.push(`The listing says: ${description}`);
  if (overlap.length) parts.push(`The skills on the listing that are also on my profile are ${joinSkills(overlap)}.`);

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
  return { label: "Suggestion", copyable: true, matchesProfile: true, text: parts.join(" ") };
}
