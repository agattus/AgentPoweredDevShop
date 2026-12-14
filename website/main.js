import { site } from "./site.config.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

for (const el of document.querySelectorAll("[data-site-name]")) el.textContent = site.name;
for (const el of document.querySelectorAll("[data-github]")) el.href = site.githubUrl;
document.querySelector("#year").textContent = String(new Date().getFullYear());

const form = document.querySelector("#contact-form");
const result = document.querySelector("#form-result");

function validate(data) {
  const errors = {};
  if (!data.name) errors.name = "Please enter your name.";
  if (!EMAIL_PATTERN.test(data.email)) errors.email = "Please enter a valid email address.";
  if (data.message.length < 10) errors.message = "Please describe the problem in a sentence or two.";
  return errors;
}

function showErrors(errors) {
  for (const field of ["name", "email", "message"]) {
    const message = errors[field] || "";
    document.querySelector(`#${field}-error`).textContent = message;
    document.getElementById(field).setAttribute("aria-invalid", message ? "true" : "false");
  }
}

export function buildMailto(to, data) {
  const subject = `Project enquiry: ${data.projectType}${data.company ? ` (${data.company})` : ""}`;
  const body = [
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    `Company: ${data.company || "-"}`,
    `Need: ${data.projectType}`,
    "",
    data.message,
  ].join("\n");
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function showResult(text, link) {
  const p = document.createElement("p");
  p.textContent = text;
  if (link) {
    p.append(" ");
    const a = document.createElement("a");
    a.href = link.href;
    a.textContent = link.text;
    a.id = "mailto-link";
    p.append(a);
  }
  result.replaceChildren(p);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const raw = Object.fromEntries(new FormData(form));
  const data = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, String(v).trim()]));
  const errors = validate(data);
  showErrors(errors);
  if (Object.keys(errors).length) {
    result.replaceChildren();
    return;
  }

  if (!site.contactEmail) {
    showResult("Thanks! Online enquiries open soon. In the meantime, please reach out through GitHub.", {
      href: site.githubUrl,
      text: "Open GitHub",
    });
    return;
  }

  const href = buildMailto(site.contactEmail, data);
  showResult("Your email app should open with your message ready to send. If it didn't,", {
    href,
    text: `email ${site.contactEmail} directly.`,
  });
  window.location.href = href;
});
