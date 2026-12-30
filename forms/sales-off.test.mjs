import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import test from "node:test";
import worker from "./worker.mjs";

const source = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("an old card link cannot contact a payment provider or reopen checkout", async t => {
  const request = new Request("https://example.test/api/checkout?_ptxn=txn_" + "1".repeat(26));
  const upstream = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 404 }));
  const result = await worker.fetch(request, {});
  assert.equal(upstream.mock.callCount(), 0);
  assert.equal(result.status, 410);
  assert.equal(await result.text(), "");
  assert.equal(result.headers.get("cache-control"), "no-store");
  assert.equal((await worker.fetch(new Request(request, { method: "POST" }), {})).status, 405);
});

test("inactive checkout and current buying instructions only point to available options", () => {
  const checkout = source("src/pages/checkout.astro");
  assert.doesNotMatch(checkout, /<script|account\.fistron\.io\/buy|paddle/i);
  assert.match(checkout, /Online card payments are unavailable/);
  assert.equal(existsSync(new URL("../public/checkout.js", import.meta.url)), false);
  for (const name of ["pricing", "support", "contact-purposes", "sections"]) {
    const copy = source("src/content/en/" + name + ".yaml").replace(/^\s*#.*$/gm, "");
    assert.doesNotMatch(copy, /paddle|account\.fistron\.io\/buy|buy individual/i);
  }
  for (const id of ["individual", "team-invoice"]) {
    assert.ok(source("src/content/en/pricing.yaml").includes("/contact/?purpose=" + id));
  }
});
