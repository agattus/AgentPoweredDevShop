const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "of", "for", "to", "in", "on", "at", "by",
  "with", "from", "as", "is", "it", "be", "are", "was", "were", "this", "that",
  "into", "via", "vs", "but", "if", "so", "than",
]);

const INFLECTION = /^(s|es|ed|ing|er|ers|or|ion|ions|al|ally)$/;

const SHORT_FORMS = new Map([
  ["app", new Set(["application", "applications"])],
  ["web", new Set(["website", "websites", "webapp", "webapps", "webpage", "webpages"])],
]);

export function queryWords(query) {
  return textTokens(query).filter((word) => word.length > 1 && !STOPWORDS.has(word));
}

function textTokens(text) {
  return String(text || "").toLowerCase().match(/[\p{L}\p{N}+#]+/gu) || [];
}

function wordMatches(token, term) {
  if (token === term) return true;
  if (SHORT_FORMS.get(term)?.has(token)) return true;
  if (!token.startsWith(term)) return false;
  return INFLECTION.test(token.slice(term.length));
}

function hasWord(text, term) {
  return textTokens(text).some((token) => wordMatches(token, term));
}

function fields(job) {
  const skills = Array.isArray(job.skills) ? job.skills : [];
  const tags = Array.isArray(job.tags) ? job.tags : [];
  return {
    title: String(job.title || ""),
    extra: [job.excerpt, ...skills, ...tags].filter(Boolean).join("\n"),
  };
}

export function matchScore(job, words) {
  if (!words.length) return 0;
  const { title, extra } = fields(job);
  let score = 0;
  let titleHits = 0;
  for (const word of words) {
    const inTitle = hasWord(title, word);
    if (!inTitle && !hasWord(extra, word)) return null;
    if (inTitle) {
      titleHits += 1;
      score += 10;
    } else {
      score += 1;
    }
  }
  if (titleHits === words.length) score += 5;
  if (words.length > 1 && title.toLowerCase().includes(words.join(" "))) score += 8;
  return score;
}

export function rankJobs(jobs, query) {
  const words = queryWords(query);
  const ranked = [];
  jobs.forEach((job, index) => {
    const score = matchScore(job, words);
    if (score == null) return;
    ranked.push({ job, score, index });
  });
  ranked.sort((a, b) => b.score - a.score || a.index - b.index);
  return ranked.map((item) => item.job);
}
