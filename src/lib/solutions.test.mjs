import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "yaml";

const read = (path) => parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const solutions = read("../content/en/solutions.yaml");
const problems = read("../content/en/problems.yaml");
const ids = new Set(solutions.map((solution) => solution.id));
const pageOf = (href) => /^\/solutions\/([a-z0-9-]+)\/$/.exec(href)?.[1];

test("a link of a solution's step or of a homepage problem leads to a solution that exists", () => {
  const links = [
    ...solutions.flatMap((solution) => (solution.steps ?? []).flatMap((step) => step.links ?? [])),
    ...problems.flatMap((problem) => (problem.link ? [problem.link] : [])),
  ];
  assert.ok(links.length > 0);
  for (const link of links.filter((l) => l.href.startsWith("/solutions/"))) {
    assert.ok(ids.has(pageOf(link.href)), link.href);
  }
});

test("Shift Left is a signpost: every step leads to another solution and says its state", () => {
  const shift = solutions.find((solution) => solution.id === "shift-left");
  assert.equal(shift.steps.length, 5);
  for (const step of shift.steps) {
    assert.ok(step.links.length > 0, step.step);
    assert.ok(step.links.every((link) => pageOf(link.href) !== "shift-left"), step.step);
    assert.match(step.does, /being validated|\{status:[a-z-]+\}/, step.step);
  }
  // the team's rules given to the assistant before it writes: a preview until tested with a team
  const marked = solutions.flatMap((s) => [s.stage, ...s.gets, ...(s.steps ?? []).map((x) => x.does)]);
  for (const text of marked.filter((t) => /before it writes/.test(t))) {
    assert.match(text, /preview/, text);
  }
});

test("the plan of shifting left has six stages, the first waiting for nothing, the last for the others", () => {
  const plan = solutions.find((solution) => solution.id === "shift-left").plan;
  assert.equal(plan.stages.length, 6);
  for (const stage of plan.stages) {
    assert.ok(stage.stage && stage.involves && stage.needs && stage.waits && stage.told, stage.stage);
  }
  assert.equal(plan.stages[0].waits, "Nothing.");
  assert.equal(plan.stages.at(-1).waits, "One of stages 2 to 5.");
  // the page that keeps a project's own plan is not built yet, and the site says so
  assert.match(plan.note, /\{status:shift-left-page\}/);
});

test("every solution says itself in one line for its card: at most 18 words", () => {
  for (const solution of solutions) {
    assert.ok(solution.card, `${solution.id}: no card`);
    const words = solution.card.trim().split(/\s+/).length;
    assert.ok(words <= 18, `${solution.id}: ${words} words`);
    assert.match(solution.card, /[.?!]$/, solution.id);
  }
});

test("the switch on /solutions/ counts what works today from the cards' statuses", () => {
  const band = readFileSync(new URL("../sections/Solutions.astro", import.meta.url), "utf8");
  assert.match(band, /<li data-status=\{s\.status\}>/);
  assert.match(band, /data-solutions-filter hidden/);
  const copy = read("../content/en/sections.yaml").solutionsFilter;
  assert.ok(copy.note.includes("{available}") && copy.note.includes("{count}"));
});
