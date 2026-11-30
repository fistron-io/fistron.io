// Each capability's one status (src/content/en/capabilities.yaml, the founder's
// decisions of 2026-11-30): an item names its capability and gets its status, a
// text's {status:<id>} is written out, and the site's files name only what exists.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { capabilities, LABELS, marked, STATUSES, withStatus } from "./capabilities.mjs";

const caps = { a: "available", d: "in-development", p: "planned" };

test("an item that names a capability gets its status; one with a status of its own fails", () => {
  assert.deepEqual(withStatus([{ id: "x", capability: "d", parts: [{ capability: "a" }] }], caps), [
    { id: "x", capability: "d", status: "in-development", parts: [{ capability: "a", status: "available" }] },
  ]);
  assert.throws(() => withStatus({ capability: "a", status: "planned" }, caps), /a status of its own/);
  assert.throws(() => withStatus({ capability: "gone" }, caps), /not in capabilities.yaml/);
});

test("a text's mark says the status, and nothing once it is available", () => {
  assert.equal(marked("Fistron Managed {status:d}, the pool {status:p}", caps), "Fistron Managed (in development), the pool (planned)");
  assert.equal(marked("Rules {status:a}: deterministic", caps), "Rules: deterministic");
  assert.equal(marked("Rules {status:d}", caps, { "in-development": "in sviluppo", planned: "pianificato" }), "Rules (in sviluppo)");
  assert.throws(() => marked("{status:gone}", caps), /not in capabilities.yaml/);
});

test("capabilities.yaml: three statuses, each id one of them, the same words on every page", () => {
  const file = capabilities(parse(readFileSync(new URL("../content/en/capabilities.yaml", import.meta.url), "utf8")));
  assert.ok(Object.keys(file).length > 100);
  for (const status of Object.values(file)) assert.ok(STATUSES.includes(status));
  assert.deepEqual(Object.values(LABELS), ["Available now", "In development", "Planned"]);
  assert.throws(() => capabilities({ x: "implemented" }), /not a status/);
  // the founder's answers of 2026-11-30
  assert.equal(file["sovereign-benchmark"], "available");
  assert.equal(file["sovereign-llm"], "in-development");
  assert.equal(file["sovereign-adaptation"], "planned");
});
