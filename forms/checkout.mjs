// Account owns any hosted payment session. Old links must never initiate one.
const policy = [
  "default-src 'self'",
  "script-src 'none'",
  "style-src 'self' 'unsafe-inline'",
  "frame-src 'none'",
  "connect-src 'none'",
  "img-src 'self' data:",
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
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  headers.set("Cache-Control", "no-store");
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(page.body, { status: page.status, headers });
}

export function checkoutConfig(request) {
  const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  return new Response(null, { status: request.method === "GET" ? 410 : 405, headers });
}
