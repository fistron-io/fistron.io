import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { parse } from "yaml";

const read = (path) => parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const films = read("../content/en/films.yaml");
const solutions = read("../content/en/solutions.yaml");
const capabilities = read("../content/en/capabilities.yaml");

test("each film has its video and its still, alongside the profiles directory", () => {
  const files = readdirSync(new URL("../../public/films/", import.meta.url)).sort();
  const expected = films.flatMap((film) => [`${film.id}.jpg`, `${film.id}.mp4`]).concat("profiles").sort();
  assert.deepEqual(files, expected);
});

test("all unreleased solutions remain previews even when featured", () => {
  for (const film of films) {
    const solution = solutions.find((s) => s.id === film.solution);
    assert.ok(solution, `${film.id}: no solution ${film.solution}`);
    const state = capabilities[solution.capability];
    assert.ok(state);
    assert.equal(Boolean(film.preview), state !== "available", film.id);
  }
});

// code-review-rules has two sketches: its page shows the first, the gallery keeps both
const SECOND = { "code-review-rules": "code-review-rules" };

test("a solution has one film, a second only where it is named, and a film says what it shows", () => {
  const second = films.filter((film, i) => films.findIndex((f) => f.solution === film.solution) !== i);
  assert.deepEqual(Object.fromEntries(second.map((f) => [f.solution, f.id])), SECOND);
  assert.equal(new Set(films.map((film) => film.id)).size, films.length);
  for (const film of films) {
    assert.match(film.id, /^[a-z0-9-]+$/);
    assert.ok(film.label && film.shows, film.id);
  }
});

test("every solution has a film and the featured order is unique", () => {
  assert.deepEqual([...new Set(films.map(f => f.solution))].sort(), solutions.map(s => s.id).sort());
  const ranks = films.filter(f => f.featured).map(f => f.featured);
  assert.deepEqual(ranks.sort((a, b) => a - b), [1, 2, 3, 4, 5]);
});

test("the homepage keeps its five films, and each film is in one audience's playlist", () => {
  const featured = films.filter(f => f.featured).sort((a, b) => a.featured - b.featured).map(f => f.id);
  assert.deepEqual(featured, ["flaky", "cause", "slowci", "end-to-end", "platform-partners"]);
  const counted = Object.groupBy(films, (film) => film.audience);
  assert.deepEqual(Object.keys(counted).sort(), ["engineering", "management"]);
  assert.equal(counted.engineering.length, 16);
  assert.equal(counted.management.length, 11);
});

test("a film that shows its solution's steps says when each is on screen, in order", () => {
  const timed = films.filter((film) => film.steps);
  assert.deepEqual(timed.map((film) => film.id), ["shift-left"]);
  for (const film of timed) {
    const solution = solutions.find((s) => s.id === film.solution);
    assert.equal(film.steps.length, solution.steps.length, film.id);
    const times = film.steps.flat();
    assert.deepEqual(times, [...times].sort((a, b) => a - b), film.id);
    assert.ok(film.steps.every(([start, end]) => start < end), film.id);
    assert.ok(times.at(-1) <= (film.seconds ?? 21), film.id);
  }
});
