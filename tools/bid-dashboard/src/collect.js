import { BOARDS, CANDIDATE_LIMIT, exampleJobs, linkMeta, liveMeta, LIVE_LIMIT, searchUrl } from "./boards.js";
import { rankJobs } from "./match.js";
import { cleanQuery } from "./text.js";
import { loadArc } from "./feeds/arc.js";
import { loadFreelancer } from "./feeds/freelancer.js";
import { loadGun } from "./feeds/gun.js";
import { loadPeoplePerHour } from "./feeds/peopleperhour.js";
import { loadWellfound } from "./feeds/wellfound.js";

const LOADERS = {
  freelancer: (query, fetchImpl) => loadFreelancer(query, { fetchImpl, limit: CANDIDATE_LIMIT }),
  peopleperhour: (query, fetchImpl) => loadPeoplePerHour(query, { fetchImpl, limit: CANDIDATE_LIMIT }),
  arc: (_query, fetchImpl) => loadArc({ fetchImpl, limit: CANDIDATE_LIMIT }),
  wellfound: (_query, fetchImpl) => loadWellfound({ fetchImpl, limit: CANDIDATE_LIMIT }),
  gun: (_query, fetchImpl) => loadGun({ fetchImpl, limit: CANDIDATE_LIMIT }),
};

function boardShell(board, query, status, note, error) {
  return {
    id: board.id,
    name: board.name,
    mode: "live",
    status,
    searchUrl: searchUrl(board.id, query),
    note,
    error,
  };
}

async function loadLive(board, query, fetchImpl) {
  try {
    const jobs = await LOADERS[board.id](query, fetchImpl);
    if (!jobs.length) throw new Error("The public feed returned no listings");
    const matched = rankJobs(jobs, query).slice(0, LIVE_LIMIT);
    if (!matched.length) {
      return {
        board: boardShell(
          board,
          query,
          "empty",
          `${liveMeta(board.id)} No public listings matched "${query}".`,
          null,
        ),
        jobs: [],
      };
    }
    return {
      board: boardShell(board, query, "live", liveMeta(board.id), null),
      jobs: matched,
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
