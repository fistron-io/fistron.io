import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parse } from "yaml";

const content = (path) => readFileSync(new URL("../content/en/" + path, import.meta.url), "utf8");

test("the self-hosted guarantee distinguishes isolated and connected installations", () => {
  const guarantee = parse(content("guarantees.yaml")).find(({ id }) => id === "eu-data");
  assert.doesNotMatch(guarantee.text, /send nothing out|no data leaves/i);
  assert.match(guarantee.text, /isolat/i);
  assert.match(guarantee.text, /connect/i);
  assert.match(content("legal/dpa.md"), /\(\/legal\/privacy\/\)/);
  assert.match(content("legal/privacy.md"), /full signed licence/);
});
