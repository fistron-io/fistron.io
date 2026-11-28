// The e-mail a form sends to the forms' mailbox: plain text in UTF-8, from the
// site's own address, the visitor's address as Reply-To and a fixed subject
// prefix (the founder's handover of 2026-11-28). Built here as the raw message
// Cloudflare's send_email binding takes; no header takes a line break from
// what the visitor wrote.
import { PURPOSES } from "./validate.mjs";

export const PREFIX = "[fistron.io]";

const flat = (value) => String(value).replace(/[\r\n\t]+/g, " ").trim();

function base64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** A header's text, as an RFC 2047 word when it is not plain ASCII. */
export function headerText(value) {
  const line = flat(value);
  return /^[\x20-\x7e]*$/.test(line) ? line : `=?UTF-8?B?${base64(line)}?=`;
}

/** The subject: the prefix, the form's purpose, who wrote and for which company. */
export function subject(kind, fields) {
  const what = kind === "contact" ? PURPOSES[fields.purpose] : "Pilot";
  const who = fields.company ? `${fields.name} (${fields.company})` : fields.name;
  return `${PREFIX} ${what}: ${who}`.slice(0, 200);
}

/** The text: every field the visitor sent, by its name, and when. */
export function body(kind, fields, at) {
  const lines = [];
  if (kind === "contact") lines.push(`Purpose: ${PURPOSES[fields.purpose]}`);
  lines.push(`Name: ${fields.name}`, `Work e-mail: ${fields.email}`);
  if (fields.company) lines.push(`Company: ${fields.company}`);
  if (fields.committers) lines.push(`Active committers: ${fields.committers}`);
  if (fields.message) lines.push("", "Message:", fields.message);
  lines.push("", `Sent from the ${kind === "contact" ? "contact" : "Pilot"} form on fistron.io at ${at.toISOString()}.`);
  return lines.join("\n");
}

/** The raw message (RFC 5322) for the send_email binding. */
export function rawMessage({ from, to, replyTo, subject: title, text, at, id }) {
  const encoded = base64(text.replace(/\r?\n/g, "\r\n")).replace(/.{76}/g, "$&\r\n");
  return [
    `From: "fistron.io forms" <${flat(from)}>`,
    `To: <${flat(to)}>`,
    `Reply-To: <${flat(replyTo)}>`,
    `Subject: ${headerText(title)}`,
    `Date: ${at.toUTCString()}`,
    `Message-ID: <${flat(id)}@${flat(from).split("@")[1]}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
    "",
    encoded,
    "",
  ].join("\r\n");
}
