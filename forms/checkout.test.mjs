import test from "node:test";
import assert from "node:assert/strict";
import { checkoutConfig } from "./checkout.mjs";
import worker from "./worker.mjs";


const transaction = "txn_" + "1".repeat(26);
const intent = "int_" + "a".repeat(32);
const url = "https://example.test/checkout/";


test("checkout forbids scripts, payment frames and data connections", async () => {
  const page = await worker.fetch(new Request(url), {
    ASSETS: { fetch: () => new Response("html", { headers: { "Content-Security-Policy": "default-src 'self'" } }) },
  });
  const policy = page.headers.get("content-security-policy").split("; ");
  assert.ok(policy.includes("script-src 'none'"));
  assert.ok(policy.includes("frame-src 'none'"));
  assert.ok(policy.includes("connect-src 'none'"));
  assert.match(page.headers.get("permissions-policy"), /payment=\(\)/);
  assert.equal(page.headers.get("cache-control"), "no-store");
  assert.equal(page.headers.get("referrer-policy"), "no-referrer");
  assert.equal(page.headers.get("set-cookie"), null);
});

for (const query of ["?_ptxn=" + transaction, "?intent=" + intent, "?_ptxn=no", "?_ptxn=" + transaction + "&intent=" + intent + "&sandbox=true"]) {
  test("retired checkout rejects " + query.split("=")[0] + " without a redirect or credentials", async t => {
    const get = t.mock.method(globalThis, "fetch", async () => Response.redirect("https://other.example.test/"));
    const result = await checkoutConfig(new Request(url + query, { headers: { cookie: "unused" } }));
    assert.equal(get.mock.callCount(), 0);
    assert.equal(result.status, 410);
    assert.equal(result.headers.get("location"), null);
    assert.equal(result.headers.get("set-cookie"), null);
    assert.equal(await result.text(), "");
  });
}
