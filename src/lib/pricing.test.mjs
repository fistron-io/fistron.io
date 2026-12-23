// The table "What each plan includes": each tier's price in its head, and
// how each plan is used (src/content/en/plan-interfaces.yaml).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { shortPriceNote } from "./pricing.mjs";

const content = (name) => readFileSync(new URL(`../content/en/${name}`, import.meta.url), "utf8");

test("the head of the table shows a tier's price note up to the first semicolon", () => {
  assert.equal(shortPriceNote("a month, or EUR 144 a year; no commitment"), "a month, or EUR 144 a year");
  assert.equal(shortPriceNote("per active committer a month"), "per active committer a month");
  assert.equal(shortPriceNote("30 days"), "30 days");
});

test("the table says how each plan is used: the team's GUI from Team up, never Individual's", () => {
  const ways = Object.fromEntries(parse(content("plan-interfaces.yaml")).map((w) => [w.id, w.plans]));
  const all = parse(content("pricing.yaml")).map((t) => t.id);
  assert.deepEqual(ways.cli, all);
  assert.deepEqual(ways["local-gui"], all);
  assert.ok(!ways["web-gui"].includes("individual"));
  for (const plan of ["trial", "team", "business", "enterprise"]) assert.ok(ways["web-gui"].includes(plan));
});

test("the pricing page's table has the prices in its head and the ways it is used", () => {
  const page = readFileSync(new URL("../pages/pricing.astro", import.meta.url), "utf8");
  assert.match(page, /<span class="th-price">\s*\{t\.price\}/);
  assert.match(page, /interfaces\.map\(/);
});

test("a tier's line in development has Fištrónek at work beside it, a planned one not", async () => {
  const { inDevelopment } = await import("./pricing.mjs");
  assert.ok(inDevelopment("A personal history of your own runs (in development)"));
  assert.ok(!inDevelopment("Fistron Sovereign LLM in your environment (planned)"));
  assert.ok(!inDevelopment("Every new version and fix while your licence is valid"));
});

test("every price is in EUR: no currency to choose, no price in another currency", () => {
  const page = readFileSync(new URL("../pages/pricing.astro", import.meta.url), "utf8");
  assert.doesNotMatch(page, /currency-switch|localStorage/);
  const texts = ["pricing.yaml", "pricing-programmes.yaml", "pricing-extras.yaml", "pricing-examples.yaml", "sections.yaml", "legal/terms.md"];
  for (const name of texts) assert.doesNotMatch(content(name), /\b(USD|CZK) [0-9]/, name);
  // the Terms say how Paddle's checkout may convert it
  assert.match(content("legal/terms.md"), /Prices are in euros \(EUR\)\..*converted from EUR at Paddle's rate/s);
});

test("what a team pays by card: the price per committer × its active committers, in EUR", async () => {
  const { committersPay } = await import("./pricing.mjs");
  const plans = JSON.parse(content("plans.json"));
  const team = plans.plans.find((p) => p.plan === "team").price;
  assert.equal(committersPay(team, "monthly_per_committer", 3), "EUR 75");
  assert.equal(committersPay(team, "yearly_per_committer", 10), "EUR 2,400");
  // fewer than 3 are priced as 3; a price the core does not have, none
  assert.equal(committersPay(team, "yearly_per_committer", 1), "EUR 720");
  assert.equal(committersPay({ monthly_per_committer: 45 }, "yearly_per_committer", 3), undefined);
  // the Terms say the same examples as the page (scripts/check-plans.mjs too)
  const terms = readFileSync(new URL("../content/en/legal/terms.md", import.meta.url), "utf8");
  assert.match(terms, /3 active committers cost EUR 75 a month or EUR 720 a year, and 10 cost EUR 250 a month or EUR 2,400 a year/);
});

test("the signpost on /pricing/ leads to a card that exists: a plan or a programme", () => {
  const choices = parse(content("pricing-chooser.yaml"));
  // a card's anchor is its id; the Pilot's (the plan trial) is pilot
  const anchors = [
    ...parse(content("pricing.yaml")).map((t) => (t.id === "trial" ? "pilot" : t.id)),
    ...parse(content("pricing-programmes.yaml")).map((p) => p.id),
  ];
  assert.deepEqual(
    choices.map((choice) => choice.id),
    ["individual", "team", "business", "enterprise", "startup-pilot", "pilot"],
  );
  for (const choice of choices) assert.ok(anchors.includes(choice.id), choice.id);
  // who is asking, never a price
  for (const choice of choices) assert.ok(!/\d/.test(choice.label), choice.label);
  const page = readFileSync(new URL("../pages/pricing.astro", import.meta.url), "utf8");
  assert.match(page, /<li id=\{anchor\(t\.id\)\}/);
});
