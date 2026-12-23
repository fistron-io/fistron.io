// The homepage of 2026-12-23: a hero that names the visitor's pain and lets them pick
// their role, its bands in order, six solutions that work today, and two ways in.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { POSES } from "./poses.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const yaml = (name) => parse(read(`../content/en/${name}.yaml`));
const sections = yaml("sections");
const solutions = yaml("solutions");
const capabilities = yaml("capabilities");
const profiles = sections.engineeringProfiles.points;
// a capability named in a line: {status:<id>}
const markers = (text) => [...text.matchAll(/\{status:([a-z0-9-]+)\}/g)].map((m) => m[1]);

test("the homepage's bands, in their order", () => {
  const page = read("../pages/index.astro");
  const bands = [...page.matchAll(/^ {2}<([A-Z][A-Za-z]+)[ />]/gm)].map((m) => m[1]);
  assert.deepEqual(bands, [
    "Hero",
    "CiFailure",
    "Problem",
    "FilmGallery",
    "HomeSolutions",
    "Dogfood",
    "Pillars",
    "ExpertHelpLine",
    "Purpose",
    "DemoRequest",
  ]);
});

test("the hero's links lead to bands of the homepage", () => {
  assert.equal(sections.hero.linkHref, "#startup-pilot");
  assert.match(read("../sections/DemoRequest.astro"), /<Section id="trial"/);
  assert.match(read("../sections/DemoRequest.astro"), /id="startup-pilot"/);
  assert.match(read("../sections/FilmGallery.astro"), /<Section id="films"/);
  assert.match(read("../sections/Purpose.astro"), /<Section id="purpose"/);
  const hero = read("../sections/Hero.astro");
  for (const anchor of ["#trial", "#films", "#purpose"]) assert.ok(hero.includes(`href="${anchor}"`), anchor);
});

test("the hero's roles are work profiles, each with three lines and a pose that exists", () => {
  const roles = yaml("hero-roles");
  assert.deepEqual(
    roles.map((role) => role.id),
    ["development-engineer", "quality-engineer", "platform-engineer", "development-manager"],
  );
  for (const role of roles) {
    assert.ok(profiles.some((p) => p.profile === role.id), role.id);
    assert.equal(role.lines.length, 3, role.id);
    assert.ok(POSES.includes(role.pose), `${role.id}: no pose ${role.pose}`);
    assert.ok(role.picture && role.caption && role.linkLabel, role.id);
  }
});

test("the example's line quotes the confidence the example's output shows", () => {
  const output = read("../content/en/ci-output.txt");
  const confidence = output.match(/Confidence:\s+(\d+%)/)?.[1];
  assert.ok(confidence);
  assert.ok(sections.startHere.quip.includes(confidence), sections.startHere.quip);
});

test("the homepage's six solutions work today, in an order of their own", () => {
  const home = solutions.filter((solution) => solution.home);
  assert.deepEqual(
    home.map((solution) => solution.home.order).sort((a, b) => a - b),
    [1, 2, 3, 4, 5, 6],
  );
  assert.ok(sections.homeSolutions.title.startsWith("Six "));
  for (const solution of home) {
    assert.equal(capabilities[solution.capability], "available", solution.id);
    assert.ok(solution.home.for && solution.home.title && solution.home.text, solution.id);
    assert.deepEqual(markers(solution.home.text), [], solution.id);
  }
});

test("the Startup Pilot beside the Pilot takes its words from the programme on /pricing/", () => {
  const programme = yaml("pricing-programmes").find((p) => p.id === "startup-pilot");
  assert.ok(programme);
  assert.equal(programme.price, "Free");
  assert.match(programme.priceNote, /^12 months/);
  assert.equal(sections.homeStartup.title, "Free for 12 months");
  assert.equal(sections.homePilot.title, "Free for 30 days");
  const band = read("../sections/DemoRequest.astro");
  assert.match(band, /programme\.id === "startup-pilot"/);
  assert.match(band, /startup\.features\.map/);
  assert.match(band, /href=\{startup\.href\}/);
});
