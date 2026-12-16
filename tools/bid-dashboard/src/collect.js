import { BOARDS, exampleJobs, linkMeta, liveMeta, LIVE_LIMIT, searchUrl } from "./boards.js";
import { cleanQuery } from "./text.js";
import { loadArc } from "./feeds/arc.js";
import { loadFreelancer } from "./feeds/freelancer.js";
import { loadGun } from "./feeds/gun.js";
import { loadPeoplePerHour } from "./feeds/peopleperhour.js";
import { loadWellfound } from "./feeds/wellfound.js";

const LOADERS = {
  freelancer: (query, fetchImpl) => loadFreelancer(query, { fetchImpl, limit: LIVE_LIMIT }),
  peopleperhour: (query, fetchImpl) => loadPeoplePerHour(query, { fetchImpl, limit: LIVE_LIMIT }),
  arc: (_query, fetchImpl) => loadArc({ fetchImpl, limit: LIVE_LIMIT }),
  wellfound: (_query, fetchImpl) => loadWellfound({ fetchImpl, limit: LIVE_LIMIT }),
  gun: (_query, fetchImpl) => loadGun({ fetchImpl, limit: LIVE_LIMIT }),
};

async function loadLive(board, query, fetchImpl) {
  try {
    const jobs = await LOADERS[board.id](query, fetchImpl);
    if (!jobs.length) throw new Error("The public feed returned no listings");
    return {
      board: {
        id: board.id,
        name: board.name,
        mode: "live",
        status: "live",
        searchUrl: searchUrl(board.id, query),
        note: liveMeta(board.id),
        error: null,
      },
      jobs,
    };
  } catch (error) {
    const message = error?.name === "TimeoutError" || error?.name === "AbortError"
      ? "The public page did not respond in time."
      : (error?.message || "The public feed could not be read.");
    return {
      board: {
        id: board.id,
        name: board.name,
        mode: "live",
        status: "example",
        searchUrl: searchUrl(board.id, query),
        note: `${liveMeta(board.id)} This fetch failed, so the rows below are examples. ${message}`,
        error: message,
      },
      jobs: exampleJobs(board.id, query),
    };
  }
}

function loadLink(board, query) {
  return {
    board: {
      id: board.id,
      name: board.name,
      mode: "link",
      status: "example",
      searchUrl: searchUrl(board.id, query),
      note: linkMeta(board.id),
      error: null,
    },
    jobs: exampleJobs(board.id, query),
  };
}

export async function collectJobs({ query, fetchImpl = fetch } = {}) {
  const cleaned = cleanQuery(query);
  const parts = await Promise.all(BOARDS.map((board) => (
    board.mode === "live" ? loadLive(board, cleaned, fetchImpl) : Promise.resolve(loadLink(board, cleaned))
  )));
  return {
    query: cleaned,
    fetchedAt: new Date().toISOString(),
    submitsBids: false,
    boards: parts.map((part) => ({ ...part.board, jobCount: part.jobs.length })),
    jobs: parts.flatMap((part) => part.jobs),
  };
}
