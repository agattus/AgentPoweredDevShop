export class FreelancerError extends Error {}

export function createFreelancerClient({ apiBase, token, fetchImpl = fetch }) {
  async function call(path, { method = "GET", query, body, auth = false } = {}) {
    if (auth && !token) throw new FreelancerError("FREELANCER_TOKEN is not set.");
    const url = new URL(`${apiBase}${path}`);
    for (const [key, value] of Object.entries(query ?? {})) {
      for (const item of [].concat(value)) url.searchParams.append(key, String(item));
    }
    const headers = { Accept: "application/json" };
    if (token) headers["freelancer-oauth-v1"] = token;
    if (body) headers["Content-Type"] = "application/json";

    const res = await fetchImpl(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.status !== "success") {
      throw new FreelancerError(`Freelancer API ${method} ${path} failed (${res.status}): ${data.message || "no message"}`);
    }
    return data.result;
  }

  return {
    async searchProjects({ query, limit, projectTypes, languages }) {
      const result = await call("/projects/0.1/projects/active/", {
        query: {
          query,
          limit,
          compact: true,
          full_description: true,
          job_details: true,
          "project_types[]": projectTypes,
          "languages[]": languages,
          sort_field: "time_updated",
        },
      });
      return result.projects ?? [];
    },

    async getSelfId() {
      const result = await call("/users/0.1/self/", { auth: true });
      return result.id;
    },

    async placeBid({ projectId, bidderId, amount, period, description }) {
      return call("/projects/0.1/bids/", {
        method: "POST",
        auth: true,
        body: {
          project_id: projectId,
          bidder_id: bidderId,
          amount,
          period,
          milestone_percentage: 100,
          description,
        },
      });
    },

    async getMyBids({ bidderId, projectIds }) {
      const result = await call("/projects/0.1/bids/", {
        auth: true,
        query: { "bidders[]": [bidderId], "projects[]": projectIds, limit: 100 },
      });
      return result.bids ?? [];
    },
  };
}

export function projectUrl(project) {
  return `https://www.freelancer.com/projects/${project.seo_url}`;
}
