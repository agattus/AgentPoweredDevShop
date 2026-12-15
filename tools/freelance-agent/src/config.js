import { readFileSync } from "node:fs";

const configPath = new URL("../config.json", import.meta.url);

export function loadConfig(env = process.env) {
  const file = JSON.parse(readFileSync(configPath, "utf8"));
  return {
    ...file,
    freelancer: {
      apiBase: env.FREELANCER_API_BASE || "https://www.freelancer.com/api",
      token: env.FREELANCER_TOKEN || "",
    },
    github: {
      token: env.GITHUB_TOKEN || "",
      repository: env.GITHUB_REPOSITORY || "agattus/AgentPoweredDevShop",
    },
    notify: {
      email: env.NOTIFY_EMAIL || "",
      smtpHost: env.SMTP_HOST || "smtp.gmail.com",
      smtpPort: Number(env.SMTP_PORT) || 465,
      smtpUser: env.SMTP_USER || "",
      smtpPass: env.SMTP_PASS || "",
    },
  };
}
