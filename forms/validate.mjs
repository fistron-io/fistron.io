// What the website's forms may send (the founder's handover of 2026-11-28),
// checked again on the server: lengths, the e-mail's form, no link in a name
// or a company, the purpose one of the contact form's. The Pilot form sends a
// name, a work e-mail and a company; the contact form a purpose, a name, a
// work e-mail, a company, the active committers for Team or the Startup Pilot,
// and a message.

/** The contact form's purposes (src/content/en/contact-purposes.yaml has the
 * same ids, with the words the page shows) and the subject of their e-mail. */
export const PURPOSES = {
  demo: "A demo",
  contact: "A question",
  startups: "Fistron for Startups",
  "team-invoice": "Team by invoice",
  "expert-help": "Expert help",
  individual: "Individual",
  licence: "A feature for a licence",
  problem: "A problem with Fistron",
  feature: "A feature request",
};

/** The purposes that ask how many people commit to the code. */
export const COUNTED = new Set(["team-invoice", "startups"]);

/** The purposes that need a message: a question, a problem, a feature. */
export const MESSAGED = new Set(["contact", "problem", "feature", "expert-help"]);

export const LIMITS = { name: 100, company: 120, email: 254, message: 4000, committers: 100000 };

const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f]/;
const LINK = /https?:|www\.|:\/\/|<|>|\[url/i;
const INVITE = /^INV-[B-Z]{4}-[B-Z]{4}$/;
const EMAIL = /^[^\s@<>()[\]",;:\\]+@[^\s@<>()[\]",;:\\]+\.[^\s@<>()[\]",;:\\]{2,}$/;

const text = (value) => (typeof value === "string" ? value.trim() : "");

function line(fields, problems, body, name, { required, link = false }) {
  const value = text(body[name]);
  if (!value) {
    if (required) problems.push(name);
    return;
  }
  if (value.length > LIMITS[name] || /[\r\n]/.test(value) || CONTROL.test(value) || (!link && LINK.test(value)))
    problems.push(name);
  else fields[name] = value;
}

function email(fields, problems, body) {
  const value = text(body.email);
  if (!value || value.length > LIMITS.email || !EMAIL.test(value)) problems.push("email");
  else fields.email = value;
}

// Effective dates, in Terms then DPA order. The form submits the versions it displayed.
export const PILOT_AGREEMENT = "2026-12-11/2026-12-11";

/** The Pilot form's fields, or the names of those that are wrong. */
export function pilotFields(body) {
  const fields = {};
  const problems = [];
  if (!body || typeof body !== "object") return { fields, problems: ["body"] };
  line(fields, problems, body, "name", { required: true });
  email(fields, problems, body);
  line(fields, problems, body, "company", { required: true });
  if (body.agreement !== PILOT_AGREEMENT) problems.push("agreement");
  else fields.agreement = PILOT_AGREEMENT;
  // an Individual's invite code (Fistron ADR 0152 point 5): its paid months off Team's first invoice
  const invite = text(body.invite);
  if (invite && !INVITE.test(invite)) problems.push("invite");
  else if (invite) fields.invite = invite;
  return { fields, problems };
}

/** The contact form's fields, or the names of those that are wrong. */
export function contactFields(body) {
  const fields = {};
  const problems = [];
  if (!body || typeof body !== "object") return { fields, problems: ["body"] };
  const purpose = text(body.purpose);
  if (!Object.hasOwn(PURPOSES, purpose)) problems.push("purpose");
  else fields.purpose = purpose;
  line(fields, problems, body, "name", { required: true });
  email(fields, problems, body);
  line(fields, problems, body, "company", { required: false });
  if (COUNTED.has(purpose) && body.committers !== undefined && body.committers !== "") {
    const count = Number(body.committers);
    if (!Number.isInteger(count) || count < 1 || count > LIMITS.committers) problems.push("committers");
    else fields.committers = count;
  }
  const message = typeof body.message === "string" ? body.message.replace(/\r\n?/g, "\n").trim() : "";
  if (message.length > LIMITS.message || CONTROL.test(message)) problems.push("message");
  else if (!message && MESSAGED.has(purpose)) problems.push("message");
  else if (message) fields.message = message;
  return { fields, problems };
}
