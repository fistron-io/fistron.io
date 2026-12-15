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

test("every unreleased solution has a preview and is excluded from featured films", () => {
  for (const film of films) {
    const solution = solutions.find((s) => s.id === film.solution);
    assert.ok(solution, `${film.id}: no solution ${film.solution}`);
    const state = capabilities[solution.capability];
    assert.ok(state);
    assert.equal(Boolean(film.preview), state !== "available", film.id);
    if (film.featured) assert.equal(state, "available", film.id);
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

test("every solution has a film and the featured order is unique", () => {
  assert.deepEqual(films.map(f => f.solution).sort(), solutions.map(s => s.id).sort());
  const ranks = films.filter(f => f.featured).map(f => f.featured);
  assert.ok(ranks.length && new Set(ranks).size === ranks.length);
});
