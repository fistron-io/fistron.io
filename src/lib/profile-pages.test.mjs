// The work profiles' pages of 2026-12-23 (/solutions/profiles/<profile>/): a page for
// the person deciding, with a Monday without and with Fistron.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { POSES } from "./poses.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const yaml = (name) => parse(read(`../content/en/${name}.yaml`));
const sections = yaml("sections");
const capabilities = yaml("capabilities");
const profiles = sections.engineeringProfiles.points;
// a capability named in a line: {status:<id>}
const markers = (text) => [...text.matchAll(/\{status:([a-z0-9-]+)\}/g)].map((m) => m[1]);

test("each work profile has its page's words, a Monday before and after, and a profile to pair with", () => {
  const pages = yaml("profile-pages");
  assert.deepEqual(
    pages.map((page) => page.id),
    profiles.map((p) => p.profile),
  );
  for (const page of pages) {
    assert.ok(POSES.includes(page.pose), `${page.id}: no pose ${page.pose}`);
    assert.ok(page.before.length >= 3 && page.after.length >= 3, page.id);
    assert.equal(page.kind, page.id.endsWith("-manager") ? "manager" : "engineer", page.id);
    // a Monday without Fistron names no capability; one with it names only what exists
    assert.deepEqual(page.before.flatMap(markers), [], page.id);
    for (const id of page.after.flatMap(markers)) assert.ok(capabilities[id], `${page.id}: no capability ${id}`);
    if (page.pair) {
      const pair = pages.find((other) => other.id === page.pair);
      assert.ok(pair, `${page.id}: no profile ${page.pair}`);
      assert.notEqual(pair.kind, page.kind, page.id);
    }
  }
});

test("a profile's page keeps the anchors other pages lead to, and marks only what works today as passed", () => {
  const page = read("../pages/solutions/profiles/[profile].astro");
  for (const id of ["monday", "topics", "films", "team"]) assert.ok(page.includes(`<Section id="${id}"`), id);
  assert.match(read("../components/ProfileMenu.astro"), /<Section id="menu"/);
  assert.match(page, /<ProfileMenu profile=\{role\.profile!\} \/>/);
  assert.match(page, /state=\{today\(line\) \? "passed" : "pending"\}/);
  // the second link of an engineer's header says Individual's price from pricing.yaml
  assert.ok(sections.profileHeader.linkLabel.includes("{price}"));
  assert.ok(!/\d/.test(sections.profileHeader.linkLabel));
});

