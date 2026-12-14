// Fištrónek's poses on the website (Martin's feedback of 2026-11-13): the
// working crow beside everything in development, a pose for each group of
// solutions (the same in Fistron's GUI), and the pages' own.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readdirSync } from "node:fs";
import { AVAILABLE_NOW, GROUP_POSES, IN_DEVELOPMENT, POSES, WIDE } from "./poses.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("everything in development has Fištrónek at work beside it", () => {
  assert.equal(IN_DEVELOPMENT, "working");
  assert.ok(POSES.includes(IN_DEVELOPMENT));
  assert.match(read("../components/StatusBadge.astro"), /: <Working size=\{28\} \/>\}/);
  const roadmap = read("../sections/Roadmap.astro");
  assert.match(roadmap, /s\.status === "in-development" && <Working/);
  assert.match(roadmap, /p\.status === "in-development" && <Working/);
  const pricing = read("../pages/pricing.astro");
  assert.match(pricing, /m\.status === "in-development" && <Working/);
  assert.match(pricing, /inDevelopment\(f\) && <Working/);
});

test("each group of solutions has its pose, and only the groups the site has", () => {
  const site = read("../config/site.ts");
  const groups = [...site.matchAll(/\{ id: "([a-z]+)", label: "[^"]+" \}/g)].map((m) => m[1]);
  assert.deepEqual(Object.keys(GROUP_POSES).sort(), [...groups].sort());
  for (const pose of Object.values(GROUP_POSES)) assert.ok(POSES.includes(pose), pose);
  assert.match(read("../sections/Solutions.astro"), /GROUP_POSES\[group\.id/);
  assert.match(read("../components/SolutionsMenu.astro"), /pose: GROUP_POSES\[group\.id/);
});

test("the pages Martin named have their pose", () => {
  const pages = {
    "../pages/why-fistron.astro": "lightbulb",
    "../pages/roadmap.astro": "journey",
    "../pages/partners.astro": "cloud",
    "../pages/pricing.astro": "abacus",
  };
  for (const [page, pose] of Object.entries(pages)) {
    assert.match(read(page), new RegExp(`art=\\{\\{ pose: "${pose}"`), page);
  }
  assert.match(read("../pages/pricing.astro"), /<Fistronek pose="clipboard"/);
});

// Decided 2026-12-14: he talks it over with a model where the website says what he asks it
test("Fištrónek debates with the model beside the models, the assistant and fewer tokens", () => {
  assert.ok(POSES.includes("debating"));
  assert.equal(WIDE.debating, 320 / 200);
  const drawing = read("../brand/mascot/fistronek-debating.svg");
  assert.match(drawing, /viewBox="0 0 320 185"/);
  assert.match(read("../pages/pricing.astro"), /<Fistronek pose="debating"/);
  const roadmap = read("../content/en/roadmap.yaml");
  const assistant = roadmap.slice(roadmap.indexOf("capability: fistronek"));
  assert.match(assistant.slice(0, assistant.indexOf("\n- id:")), /art: \{ pose: debating, label: "/);
  const solutions = read("../content/en/solutions.yaml");
  const tokens = solutions.slice(solutions.indexOf("- id: fewer-tokens"));
  assert.match(tokens.slice(0, tokens.indexOf("\n- id:", 1)), /art: \{ pose: debating, label: "/);
  // a wide pose widens its place, so that he keeps the size of the others
  assert.match(read("../components/PageHeader.astro"), /\{ wide: art\.pose in WIDE \}/);
  assert.match(read("../sections/Roadmap.astro"), /\{ wide: s\.art\.pose in WIDE \}/);
  assert.match(read("../pages/solutions/[id].astro"), /art=\{solution\.art\}/);
});

// Decided 2026-11-14: coffee beside "Available now", the pair of working beside
// "In development", the same size and place; the status icon stays. "Planned"
// (2026-11-28, the supported platforms): no crow, nothing is being built yet.
test("everything available now has Fištrónek with his coffee beside it", () => {
  assert.equal(AVAILABLE_NOW, "coffee");
  const badge = read("../components/StatusBadge.astro");
  assert.match(badge, /\{available \? <Coffee size=\{28\} \/> : planned \? null : <Working size=\{28\} \/>\}/);
  assert.match(badge, /<StatusIcon state=\{available \? "passed" : planned \? "pending" : "running"\}/);
  assert.match(read("../pages/pricing.astro"), /m\.status === "available" && <Coffee size=\{26\} \/>/);
});

test("the poses are the brand's the website uses, each with its drawing copied unchanged", () => {
  // the brand's but waiting (a feature's page in the GUI); enjoy since 2026-12-02, debating since 2026-12-14
  assert.equal(POSES.length, 36);
  const files = readdirSync(new URL("../brand/mascot/", import.meta.url))
    .filter((f) => f.endsWith(".svg"))
    .map((f) => f.replace(/^fistronek-|\.svg$/g, ""));
  assert.deepEqual([...files].sort(), [...POSES].sort());
});
