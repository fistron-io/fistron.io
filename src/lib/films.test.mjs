// The ad's films (films.yaml): each has its video and its still in
// public/films/, nothing else is there, and each shows a solution the site
// lists as available (the brand's ads/README.md, What the ad may say).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { parse } from "yaml";

const read = (path) => parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const films = read("../content/en/films.yaml");
const solutions = read("../content/en/solutions.yaml");
const capabilities = read("../content/en/capabilities.yaml");

test("each film has its video and its still, and nothing else is in public/films/", () => {
  const files = readdirSync(new URL("../../public/films/", import.meta.url)).sort();
  const expected = films.flatMap((film) => [`${film.id}.jpg`, `${film.id}.mp4`]).sort();
  assert.deepEqual(files, expected);
});

test("each film shows a solution the site lists as available", () => {
  for (const film of films) {
    const solution = solutions.find((s) => s.id === film.solution);
    assert.ok(solution, `${film.id}: no solution ${film.solution}`);
    assert.equal(capabilities[solution.capability], "available", `${film.id}: ${film.solution}`);
  }
});

test("a solution has one film at most, and a film says what it shows", () => {
  const shown = films.map((film) => film.solution);
  assert.equal(new Set(shown).size, shown.length);
  for (const film of films) {
    assert.match(film.id, /^[a-z0-9-]+$/);
    assert.ok(film.label && film.shows, film.id);
  }
});
