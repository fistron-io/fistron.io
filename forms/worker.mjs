// The forms' Worker (wrangler.jsonc's main): only /api/* and /films/* run it.
// Its entry exports nothing but the handler and the Durable Object, as the
// runtime takes every export of this module for an entrypoint; the work is
// handler.mjs's, and the films' ranges films.mjs's.
import { handle } from "./handler.mjs";
import { film } from "./films.mjs";

export { FormGate } from "./gate.mjs";

/** Sends the raw message with Cloudflare's send_email binding. */
async function sendWithCloudflare(env, from, to, raw) {
  const { EmailMessage } = await import("cloudflare:email");
  await env.FORMS_MAIL.send(new EmailMessage(from, to, raw));
}

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname.startsWith("/films/")) return film(request, env);
    return handle(request, env, { mail: sendWithCloudflare, fetch: (...args) => fetch(...args), now: () => Date.now() });
  },
};
