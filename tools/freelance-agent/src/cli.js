import { findProjects, monitorBids, placeBid } from "./commands.js";
import { loadConfig } from "./config.js";
import { createFreelancerClient } from "./freelancer.js";
import { createGitHubClient } from "./github.js";
import { sendEmail } from "./notify.js";

const USAGE = `Usage:
  node src/cli.js find [--dry-run]   Search projects and open a GitHub issue per good fit
  node src/cli.js place <issue>      Place the bid from an approved issue
  node src/cli.js monitor            Check placed bids and notify when one is won`;

async function main([command, ...args]) {
  const config = loadConfig();
  const freelancer = createFreelancerClient(config.freelancer);
  const github = createGitHubClient(config.github);

  switch (command) {
    case "find":
      await findProjects(config, { freelancer, github, dryRun: args.includes("--dry-run") });
      break;
    case "place": {
      const issueNumber = Number(args[0]);
      if (!Number.isInteger(issueNumber)) throw new Error(USAGE);
      await placeBid(config, { issueNumber, freelancer, github });
      break;
    }
    case "monitor":
      await monitorBids(config, { freelancer, github, sendEmail: (message) => sendEmail(config.notify, message) });
      break;
    default:
      throw new Error(USAGE);
  }
}

main(process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exit(1);
});
