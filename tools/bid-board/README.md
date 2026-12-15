# Bid board

A single page that shows what the freelance agent is doing, in plain language.

- **Needs you:** a drafted bid is waiting. Open it and add the `approved` label to send it.
- **Sent:** the bid is on Freelancer, or it is being placed.
- **Won:** you were awarded the project, or a delivery checklist is open.
- **Passed:** the bid was lost or the issue was closed.

The page reads public GitHub issues for this repository. It does not place bids by itself. When nothing has been found yet, it shows three example cards and says so.

Open it at <https://agattus.github.io/AgentPoweredDevShop/bids/>. That address is public, like the GitHub issues it reads, and it is not linked from the homepage. Locally, open `index.html` through a web server. Opening the file directly cannot reach GitHub.
