// The website's forms: the fields, the e-mail, the limits and the Worker's
// answers, with the proof of work solved as a browser solves it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { parse } from "yaml";
import { solveChallenge } from "altcha-lib";
import { deriveKey } from "altcha-lib/algorithms/web/pbkdf2";
import { contactFields, COUNTED, MESSAGED, pilotFields, PURPOSES } from "./validate.mjs";
import { body, headerText, rawMessage, subject } from "./mail.mjs";
import { admit, FormGate, RULES, SqlStore } from "./gate.mjs";
import { handle, MIN_SECONDS } from "./handler.mjs";

/** ctx.storage.sql over node:sqlite: exec(query, ...values) with toArray(). */
function sqlite() {
  const db = new DatabaseSync(":memory:");
  return {
    exec(query, ...values) {
      const statement = db.prepare(query);
      const rows = /^\s*SELECT/i.test(query) ? statement.all(...values) : (statement.run(...values), []);
      return { toArray: () => rows };
    },
  };
}

test("the Pilot form needs a name, a work e-mail and a company, without links", () => {
  assert.deepEqual(pilotFields({ agreement: "2026-12-11/2026-12-18", name: " Ada Example ", email: "ada@example.com", company: "Acme" }), {
    fields: { agreement: "2026-12-11/2026-12-18", name: "Ada Example", email: "ada@example.com", company: "Acme" },
    problems: [],
  });
  assert.deepEqual(
    pilotFields({ agreement: "2026-12-11/2026-12-18", name: "Win https://spam.example", email: "not an address", company: "" }).problems,
    ["name", "email", "company"],
  );
  assert.deepEqual(pilotFields({ agreement: "2026-12-11/2026-12-18", name: "Ada\r\nBcc: x@example.com", email: "ada@example.com", company: "Acme" }).problems, [
    "name",
  ]);
  assert.deepEqual(pilotFields({ agreement: "2026-12-11/2026-12-18", name: "a".repeat(101), email: "ada@example.com", company: "Acme" }).problems, ["name"]);
  assert.deepEqual(pilotFields(null).problems, ["body"]);
});

test("the Pilot form passes an Individual's invite code on, and only a code", () => {
  const asked = { agreement: "2026-12-11/2026-12-18", name: "Ada Example", email: "ada@example.com", company: "Acme" };
  assert.deepEqual(pilotFields({ ...asked, invite: " INV-BCDF-GHJK " }).fields, { ...asked, invite: "INV-BCDF-GHJK" });
  assert.deepEqual(pilotFields({ ...asked, invite: "" }).fields, asked);
  assert.deepEqual(pilotFields({ ...asked, invite: "<script>" }).problems, ["invite"]);
});

test("the contact form's purpose, committers and message", () => {
  const sent = {
    purpose: "team-invoice",
    name: "Ada Example",
    email: "ada@example.com",
    company: "Acme",
    committers: "12",
    message: "Line one\r\nLine two",
  };
  assert.deepEqual(contactFields(sent), {
    fields: { ...sent, committers: 12, message: "Line one\nLine two" },
    problems: [],
  });
  assert.deepEqual(contactFields({ ...sent, purpose: "spam" }).problems, ["purpose"]);
  assert.deepEqual(contactFields({ ...sent, committers: "0" }).problems, ["committers"]);
  // committers only for Team by invoice and the Startup Pilot
  assert.equal(contactFields({ ...sent, purpose: "demo" }).fields.committers, undefined);
  // a question needs its text; the company is optional
  assert.deepEqual(contactFields({ ...sent, purpose: "contact", message: " ", company: "" }).problems, ["message"]);
  // a problem and a feature need their text, as a question does (Fistron ADR 0149, 2026-12-03)
  for (const purpose of ["problem", "feature"]) {
    assert.deepEqual(contactFields({ ...sent, purpose, message: "" }).problems, ["message"]);
    assert.deepEqual(contactFields({ ...sent, purpose, message: "It stops" }).problems, []);
  }
  assert.deepEqual(contactFields({ ...sent, message: "x".repeat(4001) }).problems, ["message"]);
  // the request Fistron's GUI prepares for a feature (Ask for it without an operator)
  const request = "Feature: Compliance (compliance)\nLicence: acme-2026\nPlan: Team (team)\nInstallation: Fistron 0.4.0";
  const who = { name: sent.name, email: sent.email, company: sent.company };
  const asked = contactFields({ ...who, purpose: "licence", message: request });
  assert.deepEqual(asked, { fields: { purpose: "licence", ...who, message: request }, problems: [] });
  assert.equal(contactFields({ ...sent, purpose: "licence" }).fields.committers, undefined);
});

test("the website's purposes are the Worker's", () => {
  const site = parse(readFileSync(new URL("../src/content/en/contact-purposes.yaml", import.meta.url), "utf8"));
  assert.deepEqual(site.map((p) => p.id).sort(), Object.keys(PURPOSES).sort());
  assert.deepEqual(site.filter((p) => p.committers).map((p) => p.id).sort(), [...COUNTED].sort());
  assert.deepEqual(site.filter((p) => p.message).map((p) => p.id).sort(), [...MESSAGED].sort());
});

test("the e-mail: prefix, Reply-To, UTF-8, no header from the visitor's line breaks", () => {
  const fields = { purpose: "demo", name: "Adéla Příkladová", email: "ada@example.com", company: "Acme" };
  const title = subject("contact", fields);
  assert.equal(title, "[fistron.io] A demo: Adéla Příkladová (Acme)");
  assert.match(headerText(title), /^=\?UTF-8\?B\?[A-Za-z0-9+/=]+\?=$/);
  assert.equal(headerText("plain\r\nBcc: x@example.com"), "plain Bcc: x@example.com");
  const at = new Date("2026-11-28T09:00:00Z");
  const text = body("contact", fields, at);
  assert.match(text, /^Purpose: A demo\nName: Adéla Příkladová\nWork e-mail: ada@example.com\nCompany: Acme\n/);
  const raw = rawMessage({
    from: "forms@fistron.example",
    to: "mailbox@example.com",
    replyTo: "ada@example.com",
    subject: title,
    text,
    at,
    id: "abc",
  });
  const [head, encoded] = raw.split("\r\n\r\n");
  assert.deepEqual(head.split("\r\n").slice(0, 3), [
    'From: "fistron.io forms" <forms@fistron.example>',
    "To: <mailbox@example.com>",
    "Reply-To: <ada@example.com>",
  ]);
  assert.match(head, /\r\nMessage-ID: <abc@fistron\.example>\r\n/);
  assert.equal(Buffer.from(encoded.replace(/\r\n/g, ""), "base64").toString("utf8"), text.replace(/\n/g, "\r\n"));
});

test("the limits: a proof once, 5 in 10 minutes per address, e-mails a day, pilots an hour", () => {
  const store = new SqlStore(sqlite());
  const now = Date.parse("2026-11-28T09:00:00Z") / 1000;
  const ask = (token, extra = {}) => admit(store, { token, until: now + 600, address: "a", kind: "contact", now, ...extra });
  assert.deepEqual(ask("t1"), { ok: true });
  assert.deepEqual(ask("t1"), { refused: "used" });
  for (const token of ["t2", "t3", "t4", "t5"]) assert.deepEqual(ask(token), { ok: true });
  assert.deepEqual(ask("t6"), { refused: "address" }); // the sixth from one address in 10 minutes
  const later = now + RULES.addressSeconds + 1;
  assert.deepEqual(ask("t7", { now: later, until: later + 600 }), { ok: true });
  // 100 e-mails a day from all addresses (6 sent above), counted from 0 again the next day
  let n = 0;
  while (ask(`d${n}`, { address: `x${n}`, now: later, until: later + 600 }).ok) n += 1;
  assert.equal(n, RULES.mailsPerDay - 6);
  assert.deepEqual(ask("d-last", { address: "fresh", now: later, until: later + 600 }), { refused: "day" });
  assert.deepEqual(ask("next-day", { address: "fresh", now: now + 86400, until: now + 87000 }), { ok: true });
  // pilots send no e-mail of the forms: their own limit, 20 an hour
  let pilots = 0;
  while (ask(`p${pilots}`, { address: `p${pilots}`, kind: "pilot" }).ok) pilots += 1;
  assert.equal(pilots, RULES.pilotsPerHour);
  assert.deepEqual(ask("p-last", { address: "p-last", kind: "pilot" }), { refused: "pilots" });
});

/** A Durable Object's storage in memory: its SQLite and its one alarm. */
function storage() {
  const kept = { sql: sqlite(), alarm: null };
  return Object.assign(kept, {
    setAlarm: async (at) => {
      kept.alarm = at;
    },
  });
}

test("an address is forgotten 10 minutes after it was counted, also when no other form comes", async () => {
  const kept = storage();
  const gate = new FormGate({ storage: kept });
  const now = Date.parse("2026-11-30T09:00:00Z") / 1000;
  const ask = (address, at) =>
    gate.fetch(
      new Request("https://gate.example.test/", {
        method: "POST",
        body: JSON.stringify({ token: `t-${address}-${at}`, until: at + 600, address, kind: "contact", now: at }),
      }),
    );
  await ask("a", now);
  await ask("b", now + 300);
  // the alarm rings for the oldest address, not the newest
  assert.equal(kept.alarm, (now + RULES.addressSeconds + 1) * 1000);
  gate.clock = () => kept.alarm;
  await gate.alarm();
  assert.equal(gate.store.hits("a", 0), 0);
  assert.equal(gate.store.hits("b", 0), 1);
  assert.equal(kept.alarm, (now + 300 + RULES.addressSeconds + 1) * 1000);
  gate.clock = () => kept.alarm;
  await gate.alarm();
  assert.equal(gate.store.oldestHit(), null);
});

/** The Worker's environment and platform, with the Durable Object in memory. */
function setUp({ cp = 202, mailFails = false } = {}) {
  const gate = new FormGate({ storage: storage() });
  const sent = [];
  const forwarded = [];
  // the platform's clock from now: the proof's library checks its expiry against the real one
  let clock = Date.now();
  const env = {
    ALTCHA_HMAC_KEY: "a test key that signs the challenges",
    FORMS_TO: "mailbox@example.com",
    FORMS_FROM: "forms@fistron.example",
    PILOT_URL: "https://cp.example.test/api/v1/trials",
    PILOT_FORM_KEY: "the form key",
    FORM_GATE: { idFromName: () => "forms", get: () => ({ fetch: (url, init) => gate.fetch(new Request(url, init)) }) },
  };
  const deps = {
    now: () => clock,
    mail: async (_env, from, to, raw) => {
      if (mailFails) throw new Error("no route");
      sent.push({ from, to, raw });
    },
    fetch: async (url, init) => {
      forwarded.push({ url, init });
      return new Response(null, { status: cp });
    },
  };
  const call = (path, init = {}) => handle(new Request(`https://fistron.example${path}`, init), env, deps);
  const proof = async () => {
    const challenge = await (await call("/api/challenge")).json();
    const solution = await solveChallenge({ challenge, deriveKey });
    return { challenge, solution };
  };
  const post = (path, value, headers = {}) =>
    call(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://fistron.example", "CF-Connecting-IP": "192.0.2.7", ...headers },
      body: JSON.stringify(value),
    });
  return { env, sent, forwarded, call, proof, post, wait: (seconds) => (clock += seconds * 1000) };
}

const contact = { purpose: "contact", name: "Ada Example", email: "ada@example.com", company: "Acme", message: "Hello" };
const pilot = { agreement: "2026-12-11/2026-12-18", name: "Ada Example", email: "ada@example.com", company: "Acme" };

test("a contact form with a solved proof becomes one e-mail to the mailbox", async () => {
  const { sent, proof, post, wait } = setUp();
  const solved = await proof();
  wait(MIN_SECONDS);
  const response = await post("/api/contact", { ...contact, proof: solved });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "mailbox@example.com");
  assert.match(sent[0].raw, /\r\nReply-To: <ada@example\.com>\r\n/);
  assert.match(sent[0].raw, /\r\nSubject: \[fistron\.io\] A question: Ada Example \(Acme\)\r\n/);
  // the same proof again: refused, nothing sent
  assert.equal((await post("/api/contact", { ...contact, proof: solved })).status, 403);
  assert.equal(sent.length, 1);
});

test("what a robot does is refused or dropped, and says nothing more", async () => {
  const { sent, proof, post, wait } = setUp();
  const solved = await proof();
  // too fast after the challenge was issued
  assert.equal((await post("/api/contact", { ...contact, proof: solved })).status, 403);
  wait(MIN_SECONDS);
  // the hidden field filled: the same answer as a success, nothing sent
  assert.deepEqual(await (await post("/api/contact", { ...contact, website: "x", proof: solved })).json(), { ok: true });
  // no proof, a proof of another key, another origin
  assert.equal((await post("/api/contact", contact)).status, 403);
  const forged = { ...solved, challenge: { ...solved.challenge, parameters: { ...solved.challenge.parameters, cost: 1 } } };
  assert.equal((await post("/api/contact", { ...contact, proof: forged })).status, 403);
  assert.equal((await post("/api/contact", { ...contact, proof: solved }, { Origin: "https://evil.example" })).status, 403);
  // a field the server refuses
  const invalid = await post("/api/contact", { ...contact, name: "Visit www.spam.example", proof: solved });
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), { error: "invalid", fields: ["name"] });
  assert.equal(sent.length, 0);
});

test("one address: the sixth submission in ten minutes waits", async () => {
  const { sent, proof, post, wait } = setUp();
  const statuses = [];
  for (let i = 0; i < 6; i += 1) {
    const solved = await proof();
    wait(MIN_SECONDS);
    statuses.push((await post("/api/contact", { ...contact, proof: solved })).status);
  }
  assert.deepEqual(statuses, [200, 200, 200, 200, 200, 429]);
  assert.equal(sent.length, 5);
});

test("the Pilot form is passed on to the control plane with the form's key", async () => {
  const { forwarded, proof, post, wait } = setUp();
  const solved = await proof();
  wait(MIN_SECONDS);
  assert.equal((await post("/api/pilot", { ...pilot, proof: solved })).status, 200);
  assert.equal(forwarded.length, 1);
  assert.equal(forwarded[0].url, "https://cp.example.test/api/v1/trials");
  assert.equal(forwarded[0].init.headers["X-Fistron-Form-Key"], "the form key");
  assert.equal(forwarded[0].init.headers.Origin, "https://fistron.example");
  assert.match(forwarded[0].init.headers["X-Fistron-Client"], /^[0-9a-f]{64}$/);
  assert.deepEqual(JSON.parse(forwarded[0].init.body), { ...pilot, website: "" });
});

test("the control plane's or the mail's trouble is said, never a success", async () => {
  for (const [options, path, value, status] of [
    [{ cp: 429 }, "/api/pilot", pilot, 503],
    [{ cp: 503 }, "/api/pilot", pilot, 502],
    [{ mailFails: true }, "/api/contact", contact, 502],
  ]) {
    const { proof, post, wait } = setUp(options);
    const solved = await proof();
    wait(MIN_SECONDS);
    assert.equal((await post(path, { ...value, proof: solved })).status, status);
  }
});

test("without its settings a form says it is not available; other paths are not found", async () => {
  const { env, call } = setUp();
  delete env.PILOT_FORM_KEY;
  assert.equal((await call("/api/pilot", { method: "POST" })).status, 503);
  delete env.ALTCHA_HMAC_KEY;
  assert.equal((await call("/api/challenge")).status, 503);
  assert.equal((await call("/api/other")).status, 404);
  assert.equal((await call("/api/contact")).status, 404); // GET
});

test("a pilot needs explicit agreement to both current documents", () => {
  for (const agreement of [undefined, false, "false", "2026-12-11/2026-12-11", "2026-12-11", "2026-12-11/2026-01-01"]) {
    assert.deepEqual(pilotFields({ ...pilot, agreement }).problems, ["agreement"]);
  }
});

test("the Pilot agreement follows the legal pages' effective dates", () => {
  const versions = ["terms", "dpa"].map((name) => {
    const legal = readFileSync(new URL(`../src/content/en/legal/${name}.md`, import.meta.url), "utf8");
    return legal.match(/^effective: (\d{4}-\d{2}-\d{2})$/m)[1];
  });
  assert.equal(pilotFields({ ...pilot, agreement: versions.join("/") }).problems.length, 0);
});
