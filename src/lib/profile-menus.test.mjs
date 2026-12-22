import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "yaml";

const read = file => readFileSync(new URL(file, import.meta.url), "utf8");
const { defaults, groups } = JSON.parse(read("./profile-menus.json"));
const profiles = parse(read("../content/en/sections.yaml")).engineeringProfiles.points;

test("each profile has its own question in the Solutions menu", () => {
  const questions = profiles.map(p => p.note?.trim());
  assert.ok(questions.every(Boolean));
  assert.equal(new Set(questions).size, defaults.length);
});

test("each profile has both menus, with the work pages of a direct project member", () => {
  assert.deepEqual(defaults.map(p => [p.id, p.title]), profiles.map(p => [p.profile, p.title]));
  for (const p of defaults) {
    const project = p.project.map(n => groups[n]);
    const local = p.local.map(n => groups[n]);
    assert.deepEqual(project[0].pages, ["Fištrónek", "Work", "Tickets"]);
    assert.deepEqual(local[0].pages, ["Overview", "Fištrónek"]);
    assert.equal(project[1].title === "Services", p.id.startsWith("platform-"));
    assert.equal(project.flatMap(g => g.pages).includes("Daily CI review"), p.id !== "platform-engineer");
    if (p.id === "quality-engineer") assert.equal(project[1].pages[0], "Daily CI review");
    assert.ok(!local.some(g => g.title === "Services"));
    assert.ok(local.some(g => g.pages.includes("Model endpoints")));
    for (const menu of [local, project]) {
      const pages = menu.flatMap(g => g.pages);
      assert.equal(new Set(pages).size, pages.length);
      assert.ok(!menu.some(g => g.title === "Administration"));
    }
  }
});

test("all menu items explain the task, with existing films only", async () => {
  const { tasks } = await import("./profile-tasks.mjs");
  const films = parse(read("../content/en/films.yaml")).map(f => f.id);
  assert.deepEqual(new Set(Object.keys(tasks)), new Set(groups.flatMap(g => g.pages)));
  for (const [description, film] of Object.values(tasks)) {
    assert.ok(description.length > 10);
    if (film) assert.ok(films.includes(film));
  }
});

test("every default work page has a unique deep link within its profile", async () => {
  const { workPage } = await import("./work-page.mjs");
  for (const profile of defaults) {
    const ids = ["local", "project"].flatMap(mode =>
      profile[mode].flatMap(n => groups[n].pages.map(page => workPage(mode, page))));
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(ids.every(id => /^work-(local|project)-[a-z0-9-]+$/.test(id)));
  }
});

test("every work profile has one portrait shared by menus and films", () => {
  const sprite = read("../../public/profile-faces.svg");
  const faces = [...sprite.matchAll(/<symbol id="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(faces.sort(), defaults.map(p => p.id).sort());
});

test("every named work group has a symbol keyed by its product ID", () => {
  const ids = new Set(groups.filter(g => g.title).map(g => g.id));
  const symbols = read("../components/WorkSymbols.astro");
  for (const id of ids) {
    assert.ok(id);
    assert.equal(symbols.split('id="work-icon-' + id + '"').length, 2);
  }
});

test("the mobile profile layout only applies outside By topic", () => {
  const menu = read("../components/BrowseSolutions.astro");
  assert.match(menu, /\.list:not\(\[data-view="topics"\]\) \.profiles/);
  assert.doesNotMatch(menu, /\.list \.profiles\s*\{\s*display:\s*block/);
});


test("engineer menus omit growth and compliance and managers retain the available groups", () => {
  for (const p of defaults) {
    const manager = p.id.endsWith("-manager");
    const ids = menu => menu.map(index => groups[index].id);
    assert.equal(ids(p.project).includes("growth"), manager, p.id);
    assert.equal(ids(p.project).includes("compliance"), manager, p.id);
    assert.equal(ids(p.local).includes("growth"), manager, p.id);
  }
});

test("start links have visible explanations at the destination without hover", () => {
  const component = read("../components/ProfileMenu.astro");
  const start = component.slice(component.indexOf('class="start"'), component.indexOf("mode.groups.slice"));
  assert.match(start, /id=\{workPage\(mode.id, page\)\}/);
  assert.match(start, /<dt>\{page\}<\/dt>/);
  assert.match(start, /<dd>\{entries\[page\]\[0\]\}<\/dd>/);
});
