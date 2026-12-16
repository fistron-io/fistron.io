// The checkout alone can load Paddle. Never forward cookies, URL fragments,
// arbitrary query strings or browser headers to the account service.
const account = "https://account.fistron.io/checkout/config";
const policy = [
  "default-src 'self'",
  "script-src 'self' https://cdn.paddle.com",
  "style-src 'self' 'unsafe-inline' https://cdn.paddle.com https://sandbox-cdn.paddle.com",
  "frame-src https://buy.paddle.com https://sandbox-buy.paddle.com",
  "connect-src 'self' https://*.paddle.com",
  "img-src 'self' data: https://*.paddle.com",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "object-src 'none'",
  "form-action 'none'",
].join("; ");

export async function checkoutPage(request, env) {
  const page = await env.ASSETS.fetch(request);
  if (!page.ok) return page;
  const headers = new Headers(page.headers);
  headers.set("Content-Security-Policy", policy);
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("Permissions-Policy", 'camera=(), microphone=(), geolocation=(), payment=(self "https://buy.paddle.com" "https://sandbox-buy.paddle.com")');
  headers.set("Cache-Control", "no-store");
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(page.body, { status: page.status, headers });
}

export async function checkoutConfig(request, get = fetch) {
  const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  if (request.method !== "GET") return new Response(null, { status: 405, headers });
  const url = new URL(account);
  const params = new URL(request.url).searchParams;
  const intent = params.get("intent");
  const transaction = params.get("_ptxn");
  if (transaction && /^txn_[a-z0-9]{26}$/.test(transaction)) url.searchParams.set("_ptxn", transaction);
  else if (!transaction && intent && /^int_[a-f0-9]{32}$/.test(intent)) url.searchParams.set("intent", intent);
  else return new Response(null, { status: 400, headers });
  try {
    const reply = await get(url, { redirect: "manual", cache: "no-store" });
    if (reply.ok && reply.headers.get("content-type")?.startsWith("application/json")) {
      const data = await reply.json();
      const { token, sandbox, success } = data;
      if (typeof sandbox === "boolean" && token?.startsWith(sandbox ? "test_" : "live_")) {
        const session = { token, sandbox, success };
        if (!transaction) {
          const { price, quantity, email, discount } = data;
          Object.assign(session, { intent, price, quantity, email, discount });
        }
        return Response.json(session, { headers });
      }
    }
  } catch {
    // Do not reflect upstream errors or log checkout references.
  }
  return new Response(null, { status: 502, headers });
}
