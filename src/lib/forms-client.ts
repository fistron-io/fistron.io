// The forms in the browser (the founder's handover of 2026-11-28): the proof of
// work (ALTCHA, from this site's own /api/challenge) is solved in the
// background once the person starts on a form, so nobody solves a puzzle and
// nothing is loaded from another origin; the fields go as JSON to the forms'
// Worker (forms/worker.mjs), which checks everything again.
import { solveChallenge } from "altcha-lib";
import { deriveKey } from "altcha-lib/algorithms/web/pbkdf2";

/** The server's minimum time between the challenge and the submission, with a margin. */
const MIN_MS = 3500;
/** A challenge lives ten minutes; one older than this is fetched again. */
const FRESH_MS = 8 * 60 * 1000;

type Solved = { challenge: unknown; solution: unknown };

async function solve(): Promise<Solved> {
  const response = await fetch("/api/challenge", { cache: "no-store" });
  if (!response.ok) throw new Error(`challenge ${response.status}`);
  const challenge = await response.json();
  const solution = await solveChallenge({ challenge, deriveKey });
  if (!solution) throw new Error("not solved");
  return { challenge, solution };
}

/** One form's proof of work: started once, used by one submission. */
export class Proof {
  private started = 0;
  private pending: Promise<Solved> | undefined;

  start(): Promise<Solved> {
    if (!this.pending || Date.now() - this.started > FRESH_MS) {
      this.started = Date.now();
      this.pending = solve();
      this.pending.catch(() => (this.pending = undefined));
    }
    return this.pending;
  }

  /** The solved proof, no sooner than the server accepts it; the next submission gets a new one. */
  async take(): Promise<Solved> {
    const solved = await this.start();
    const wait = this.started + MIN_MS - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    this.pending = undefined;
    return solved;
  }
}

/** The Worker's answer: ok, or its error ("invalid" with the fields, "later", "full", "check", "unavailable"). */
export type Answer = { ok: boolean; error?: string; fields?: string[] };

export async function send(path: string, fields: Record<string, unknown>, proof: Proof): Promise<Answer> {
  let solved: Solved;
  try {
    solved = await proof.take();
  } catch {
    return { ok: false, error: "unavailable" };
  }
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...fields, proof: solved }),
    });
    const value = (await response.json().catch(() => ({}))) as Answer;
    return response.ok ? { ok: true } : { ok: false, error: value.error ?? "unavailable", fields: value.fields };
  } catch {
    return { ok: false, error: "unavailable" };
  }
}

/** Starts the proof when the person first moves into the form. */
export function startOnFirstUse(form: HTMLFormElement, proof: Proof): void {
  const begin = () => {
    proof.start().catch(() => undefined);
    form.removeEventListener("focusin", begin);
    form.removeEventListener("pointerdown", begin);
  };
  form.addEventListener("focusin", begin);
  form.addEventListener("pointerdown", begin);
}

/**
 * A form of the site, wired: shown (it stays hidden without JavaScript, where
 * the page gives the e-mail address instead), the proof started on first use,
 * and each submission sent with its answer said in place. The form names its
 * Worker path (data-path), the messages by error (data-messages, JSON) and
 * the success panel (data-success, an element's id); `collect` gives its fields.
 */
export function wireForm(form: HTMLFormElement, collect: (form: HTMLFormElement) => Record<string, unknown>): void {
  const path = form.dataset.path ?? "";
  const messages = JSON.parse(form.dataset.messages ?? "{}") as Record<string, string>;
  const success = form.dataset.success ? document.getElementById(form.dataset.success) : null;
  const status = form.querySelector<HTMLElement>(".status");
  const error = form.querySelector<HTMLElement>(".error");
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]");
  const proof = new Proof();
  form.hidden = false;
  startOnFirstUse(form, proof);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const agreement = form.querySelector<HTMLInputElement>('input[name="agreement"]');
    if (agreement && !agreement.checked) return;
    for (const field of form.querySelectorAll("[aria-invalid]")) field.removeAttribute("aria-invalid");
    if (error) error.hidden = true;
    if (status) {
      status.textContent = messages.sending ?? "";
      status.hidden = false;
    }
    if (button) button.disabled = true;
    const fields = collect(form);
    if (agreement) agreement.disabled = true;
    const answer = await send(path, fields, proof);
    if (agreement) agreement.disabled = false;
    if (button) button.disabled = Boolean(agreement && !agreement.checked);
    if (status) status.hidden = true;
    if (answer.ok) {
      form.hidden = true;
      if (success) {
        success.hidden = false;
        success.focus();
      }
      return;
    }
    let text = messages[answer.error ?? ""] ?? messages.unavailable ?? "";
    if (answer.error === "full" && form.dataset.full) text = messages[form.dataset.full] ?? text;
    if (answer.error === "invalid") {
      const labels: string[] = [];
      for (const name of answer.fields ?? []) {
        const field = form.querySelector<HTMLElement>(`[name="${CSS.escape(name)}"]`);
        if (!field) continue;
        field.setAttribute("aria-invalid", "true");
        labels.push(field.closest("label")?.dataset.label ?? name);
      }
      text = `${text} ${labels.join(", ")}.`;
    }
    if (error) {
      error.textContent = text;
      error.hidden = false;
      error.focus();
    }
  });
}
