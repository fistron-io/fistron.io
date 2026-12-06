// The website's forms (the founder's handover of 2026-11-28): what the forms'
// Worker (worker.mjs) does on /api/*, with the films' ranges (films.mjs) the
// only code of fistron.io that runs per request (wrangler.jsonc's
// run_worker_first); every other page and asset is served as a static asset.
//
//   GET  /api/challenge   a proof-of-work challenge (ALTCHA, signed, 10 minutes)
//   POST /api/contact     the contact form: an e-mail to the forms' mailbox
//   POST /api/pilot       the Pilot form: passed on to the control plane's pilots
//
// Each POST is checked in layers, all first-party: the same origin; a hidden
// field people leave empty (filled: the same answer as a success, nothing
// done); a solved proof of work, at least MIN_SECONDS after it was issued and
// used once; the fields on the server (validate.mjs); then the limits of
// gate.mjs (per address, e-mails a day, pilots an hour).
//
// Settings (wrangler.jsonc vars and secrets; see docs/hosting.md):
//   ALTCHA_HMAC_KEY  secret: signs the challenges
//   FORMS_TO         secret: the forms' mailbox, a verified address of Email Routing
//   FORMS_FROM       the sender, an address of the site's own domain
//   PILOT_URL        the control plane's pilots (https://app.fistron.io/api/v1/trials)
//   PILOT_FORM_KEY   secret: the key the control plane requires of this Worker
import { createChallenge, randomInt, verifySolution } from "altcha-lib";
import { deriveKey } from "altcha-lib/algorithms/web/pbkdf2";
import { contactFields, pilotFields } from "./validate.mjs";
import { body as mailBody, rawMessage, subject } from "./mail.mjs";

/** The proof of work: PBKDF2 with a counter the server picks, so a person's
 * browser spends about a second in the background and the server one derivation. */
export const POW = { algorithm: "PBKDF2/SHA-256", cost: 1000, counterMin: 1000, counterMax: 3000, seconds: 600 };
export const MIN_SECONDS = 3;
const MAX_BODY = 16 * 1024;

const answer = (status, value) =>
  Response.json(value, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });

async function hex(algorithm, key, text) {
  const data = new TextEncoder().encode(text);
  const digest = key
    ? await crypto.subtle.sign(
        "HMAC",
        await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: algorithm }, false, [
          "sign",
        ]),
        data,
      )
    : await crypto.subtle.digest(algorithm, data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The two secrets ALTCHA signs with, from the one the Worker keeps. */
async function secrets(env) {
  const key = env.ALTCHA_HMAC_KEY;
  return { hmacSignatureSecret: key, hmacKeySignatureSecret: await hex("SHA-256", key, "altcha key signature") };
}

export async function challenge(env, nowMs) {
  const now = Math.floor(nowMs / 1000);
  return createChallenge({
    algorithm: POW.algorithm,
    cost: POW.cost,
    counter: randomInt(POW.counterMax, POW.counterMin),
    deriveKey,
    expiresAt: now + POW.seconds,
    data: { issued: now },
    ...(await secrets(env)),
  });
}

/** Whether the proof is solved, signed by us, not expired and old enough. */
async function proven(env, proof, nowMs) {
  if (!proof || typeof proof !== "object" || !proof.challenge || !proof.solution) return false;
  try {
    const result = await verifySolution({
      challenge: proof.challenge,
      solution: proof.solution,
      deriveKey,
      ...(await secrets(env)),
    });
    const issued = Number(proof.challenge.parameters?.data?.issued);
    return result.verified && Number.isFinite(issued) && nowMs / 1000 - issued >= MIN_SECONDS;
  } catch {
    return false;
  }
}

async function readJson(request) {
  if (!(request.headers.get("Content-Type") ?? "").startsWith("application/json")) return undefined;
  const text = await request.text();
  if (text.length > MAX_BODY) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

async function admitted(env, question) {
  const gate = env.FORM_GATE.get(env.FORM_GATE.idFromName("forms"));
  const response = await gate.fetch("https://gate/", { method: "POST", body: JSON.stringify(question) });
  return response.json();
}

const REFUSED = {
  used: [403, { error: "check" }],
  address: [429, { error: "later" }],
  day: [503, { error: "full" }],
  pilots: [503, { error: "full" }],
};

async function submit(kind, request, env, deps) {
  const url = new URL(request.url);
  if (request.headers.get("Origin") !== url.origin) return answer(403, { error: "origin" });
  const body = await readJson(request);
  if (!body || typeof body !== "object") return answer(400, { error: "invalid", fields: ["body"] });
  if (typeof body.website === "string" && body.website.trim()) return answer(200, { ok: true });
  const nowMs = deps.now();
  if (!(await proven(env, body.proof, nowMs))) return answer(403, { error: "check" });
  const { fields, problems } = kind === "contact" ? contactFields(body) : pilotFields(body);
  if (problems.length) return answer(400, { error: "invalid", fields: problems });
  const address = await hex("SHA-256", "", request.headers.get("CF-Connecting-IP") ?? "");
  const verdict = await admitted(env, {
    token: body.proof.challenge.signature,
    until: body.proof.challenge.parameters.expiresAt,
    address: address.slice(0, 32),
    kind,
    now: Math.floor(nowMs / 1000),
  });
  if (!verdict.ok) {
    const [status, value] = REFUSED[verdict.refused] ?? [503, { error: "full" }];
    return answer(status, value);
  }
  if (kind === "contact") {
    const at = new Date(nowMs);
    const raw = rawMessage({
      from: env.FORMS_FROM,
      to: env.FORMS_TO,
      replyTo: fields.email,
      subject: subject(kind, fields),
      text: mailBody(kind, fields, at),
      at,
      id: crypto.randomUUID(),
    });
    try {
      await deps.mail(env, env.FORMS_FROM, env.FORMS_TO, raw);
    } catch {
      return answer(502, { error: "unavailable" });
    }
    return answer(200, { ok: true });
  }
  // the control plane answers 202 for a new pilot, a known e-mail or a robot alike
  let response;
  try {
    response = await deps.fetch(env.PILOT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: url.origin,
        "X-Fistron-Form-Key": env.PILOT_FORM_KEY,
        "X-Fistron-Client": address,
      },
      body: JSON.stringify({ ...fields, website: "" }),
    });
  } catch {
    return answer(502, { error: "unavailable" });
  }
  if (response.status === 202 || response.status === 200) return answer(200, { ok: true });
  if (response.status === 429) return answer(503, { error: "full" });
  return answer(502, { error: "unavailable" });
}

/** Answers a request to /api/*; deps (mail, fetch, now) are the platform's, or a test's. */
export async function handle(request, env, deps) {
  const { pathname } = new URL(request.url);
  const ready =
    env.ALTCHA_HMAC_KEY && env.FORM_GATE && (pathname !== "/api/contact" || (env.FORMS_TO && env.FORMS_FROM));
  const pilotReady = env.PILOT_URL && env.PILOT_FORM_KEY;
  if (pathname === "/api/challenge" && request.method === "GET") {
    if (!env.ALTCHA_HMAC_KEY) return answer(503, { error: "unavailable" });
    return answer(200, await challenge(env, deps.now()));
  }
  if ((pathname === "/api/contact" || pathname === "/api/pilot") && request.method === "POST") {
    if (!ready || (pathname === "/api/pilot" && !pilotReady)) return answer(503, { error: "unavailable" });
    return submit(pathname === "/api/contact" ? "contact" : "pilot", request, env, deps);
  }
  return answer(404, { error: "not found" });
}
