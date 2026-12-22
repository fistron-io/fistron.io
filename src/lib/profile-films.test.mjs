import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { parse } from "yaml";

const load = name => parse(readFileSync(new URL("../content/en/" + name + ".yaml", import.meta.url), "utf8"));
const profiles = load("sections").engineeringProfiles.points;
const films = load("films");
const ids = ["development-engineer", "quality-engineer", "platform-engineer",
  "development-manager", "quality-manager", "platform-manager", "engineering-manager"];

test("each working profile has a question and a direct route", () => {
  assert.deepEqual(profiles.map(p => p.profile), ids);
  for (const p of profiles) {
    assert.equal(p.title.toLowerCase().replaceAll(" ", "-"), p.profile);
    assert.match(p.note, /\?$/);
  }
});

test("profile playlists reach every film and lead with the relevant solution", () => {
  const filmById = new Map(films.map(f => [f.id, f]));
  assert.deepEqual(new Set(profiles.flatMap(p => p.films)), new Set(filmById.keys()));
  for (const p of profiles) {
    assert.ok(p.films.length >= 3 && p.films.length <= 6);
    assert.equal(new Set(p.films).size, p.films.length);
    assert.equal(p.links[0].href, "/solutions/" + filmById.get(p.films[0]).solution + "/");
  }
});

test("choosing a work profile leaves sign-in and licence ownership separate", () => {
  const identity = load("sections").profileIdentity;
  const plans = load("pricing");
  const individual = plans.find(plan => plan.id === "individual");
  const team = plans.find(plan => plan.id === "team");
  assert.match(identity.intro, /permissions/);
  assert.match(identity.paragraphs.join(" "), /e-mail/);
  assert.match(identity.paragraphs.join(" "), /internal GitLab/);
  assert.equal(identity.linkHref, "/pricing/#plans-title");
  assert.doesNotMatch(individual.note, /sign in with GitHub or GitLab/);
  assert.match(individual.note, /Fistron number/);
  assert.match(team.note, /organisation/);
});

test("every profile has exactly its own playlist with the MP4 index at the start", () => {
  const root = new URL("../../public/films/profiles/", import.meta.url);
  assert.deepEqual(readdirSync(root).sort(), profiles.map(p => p.profile).sort());
  for (const profile of profiles) {
    const folder = new URL(profile.profile + "/", root);
    assert.deepEqual(readdirSync(folder).sort(), profile.films.map(id => id + ".mp4").sort());
    for (const id of profile.films) {
      const file = new URL(id + ".mp4", folder);
      const data = readFileSync(file);
      assert.equal(data.toString("ascii", 4, 8), "ftyp");
      assert.ok(data.indexOf("moov") > 0 && data.indexOf("moov") < data.indexOf("mdat"));
    }
  }
});
