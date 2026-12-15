export const NOW = Date.UTC(2026, 11, 14, 12, 0, 0);
const nowSeconds = NOW / 1000;

export function makeProject(overrides = {}) {
  return {
    id: 1001,
    title: "Admin dashboard for our inventory",
    seo_url: "web-development/Admin-dashboard-inventory",
    description:
      "We track stock in Google Sheets and it keeps breaking. We need an internal tool: an admin dashboard where staff can add products, adjust inventory and export reports. React or Next.js front end with a Postgres database is fine. Please describe your approach.",
    jobs: [{ id: 3, name: "PHP" }, { id: 759, name: "React.js" }],
    type: "fixed",
    currency: { code: "USD", sign: "$", exchange_rate: 1 },
    budget: { minimum: 250, maximum: 750 },
    bid_stats: { bid_count: 6 },
    time_submitted: nowSeconds - 2 * 3600,
    frontend_project_status: "open",
    ...overrides,
  };
}

export function fakeGitHub(initialIssues = []) {
  const issues = initialIssues.map((issue) => ({ labels: [], state: "open", comments: [], ...issue }));
  let next = 100;
  const calls = [];
  const find = (number) => issues.find((issue) => issue.number === number);
  const labelNames = (issue) => issue.labels.map((l) => (typeof l === "string" ? l : l.name));

  return {
    issues,
    calls,
    async ensureLabels(labels) {
      calls.push(["ensureLabels", labels]);
    },
    async listIssues({ labels, state = "all" }) {
      return issues.filter((issue) => labelNames(issue).includes(labels) && (state === "all" || issue.state === state));
    },
    async getIssue(number) {
      return find(number);
    },
    async createIssue({ title, body, labels }) {
      const issue = { number: next++, title, body, labels: labels.map((name) => ({ name })), state: "open", comments: [], user: { login: "github-actions[bot]" }, created_at: new Date(NOW).toISOString() };
      issues.push(issue);
      return issue;
    },
    async comment(number, body) {
      find(number).comments.push(body);
    },
    async addLabels(number, labels) {
      const issue = find(number);
      for (const name of labels) if (!labelNames(issue).includes(name)) issue.labels.push({ name });
    },
    async removeLabel(number, label) {
      const issue = find(number);
      issue.labels = issue.labels.filter((l) => (typeof l === "string" ? l : l.name) !== label);
    },
    async close(number) {
      find(number).state = "closed";
    },
  };
}
