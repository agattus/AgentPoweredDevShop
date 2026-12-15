export function createGitHubClient({ token, repository, fetchImpl = fetch }) {
  async function call(path, { method = "GET", body } = {}) {
    if (!token) throw new Error("GITHUB_TOKEN is not set.");
    const res = await fetchImpl(`https://api.github.com${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(`GitHub API ${method} ${path} failed (${res.status}): ${await res.text()}`);
    return res.status === 204 ? null : res.json();
  }

  const repo = `/repos/${repository}`;

  return {
    async ensureLabels(labels) {
      const existing = new Set((await call(`${repo}/labels?per_page=100`)).map((l) => l.name));
      for (const name of labels) {
        if (!existing.has(name)) await call(`${repo}/labels`, { method: "POST", body: { name, color: "5319e7" } });
      }
    },

    async listIssues({ labels, state = "all" }) {
      const issues = [];
      for (let page = 1; page <= 10; page++) {
        const batch = await call(`${repo}/issues?labels=${encodeURIComponent(labels)}&state=${state}&per_page=100&page=${page}`);
        issues.push(...batch.filter((issue) => !issue.pull_request));
        if (batch.length < 100) break;
      }
      return issues;
    },

    getIssue(number) {
      return call(`${repo}/issues/${number}`);
    },

    createIssue({ title, body, labels }) {
      return call(`${repo}/issues`, { method: "POST", body: { title, body, labels } });
    },

    comment(number, body) {
      return call(`${repo}/issues/${number}/comments`, { method: "POST", body: { body } });
    },

    addLabels(number, labels) {
      return call(`${repo}/issues/${number}/labels`, { method: "POST", body: { labels } });
    },

    async removeLabel(number, label) {
      try {
        await call(`${repo}/issues/${number}/labels/${encodeURIComponent(label)}`, { method: "DELETE" });
      } catch {
        // The label may already be gone.
      }
    },

    close(number) {
      return call(`${repo}/issues/${number}`, { method: "PATCH", body: { state: "closed" } });
    },
  };
}
