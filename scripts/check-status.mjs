// One status for each capability the site names (the founder's decisions of
// 2026-11-30): src/content/en/capabilities.yaml holds it; every other file names the
// capability (`capability: <id>`, a section's <StatusBadge capability="<id>" />) or
// marks it in a text ({status:<id>}), so no two pages can give the same capability
// a different status. It fails on a status written anywhere else (a `status`,
// `state` or `support` of a content file, a parenthesised "(in development)" in a
// text, a badge's status outside a legend), on an id capabilities.yaml has not, on
// an id there that nothing names, and on a stage number (V7.6) in a text: those are
// the roadmap's own and mean nothing to a reader. This check checks itself first,
// then fails on what it finds.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { capabilities, STATUSES } from "../src/lib/capabilities.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CONTENT = "src/content";
const OWN = "src/content/en/capabilities.yaml";
// machine data, no words for a reader: the core's plans, the currencies
const DATA = new Set(["plans.json", "currencies.yaml"]);
const STATUS_KEYS = new Set(["status", "state", "support"]);
const STATUS_WORDS = new Set([...STATUSES, "implemented", "limited"]);
const MARK = /\((in development|planned|available now|being validated|implemented)\)/i;
const STAGE = /\bV\d+(?:\.\d+)?[a-e]?\b/;
const TOKENS = /\{status:([a-z0-9-]+)\}/g;
const BADGE = /<StatusBadge\b[^>]*>/g;

function files(root, path) {
  const full = join(root, path);
  let stat;
  try {
    stat = statSync(full);
  } catch {
    return [];
  }
  if (stat.isFile()) return [path];
  return readdirSync(full).flatMap((name) => files(root, join(path, name)));
}

/** What is wrong with the site's statuses under ``root``. */
export function problems(root) {
  const found = [];
  let caps = {};
  try {
    caps = capabilities(parse(readFileSync(join(root, OWN), "utf8")));
  } catch (error) {
    return [`${OWN}: ${error.message}`];
  }
  const used = new Set();
  const named = (where, id) => {
    if (id in caps) used.add(id);
    else found.push(`${where}: "${id}" is not in capabilities.yaml`);
  };
  const text = (where, value) => {
    for (const [, id] of value.matchAll(TOKENS)) named(where, id);
    const mark = MARK.exec(value);
    if (mark) found.push(`${where}: "${mark[0]}" written by hand: mark it with {status:<id>}`);
    const stage = STAGE.exec(value);
    if (stage) found.push(`${where}: the stage number ${stage[0]}: name what it is instead`);
  };
  const walk = (where, value, key) => {
    if (Array.isArray(value)) value.forEach((item, i) => walk(`${where}[${i}]`, item));
    else if (value && typeof value === "object") for (const [k, item] of Object.entries(value)) walk(`${where}.${k}`, item, k);
    else if (typeof value === "string") {
      if (key === "capability") named(where, value);
      else if (key && STATUS_KEYS.has(key) && STATUS_WORDS.has(value))
        found.push(`${where}: a status of its own ("${value}"): name its capability`);
      else text(where, value);
    }
  };
  const content = files(root, CONTENT).filter(
    (path) => path !== OWN && /\.(ya?ml|json)$/.test(path) && !DATA.has(path.split("/").at(-1) ?? ""),
  );
  for (const path of content) {
    const source = readFileSync(join(root, path), "utf8");
    try {
      walk(path, path.endsWith(".json") ? JSON.parse(source) : parse(source));
    } catch (error) {
      found.push(`${path}: ${error.message}`);
    }
  }
  // the pages' own badges: a capability by its id, a status only in a legend
  for (const path of files(root, "src").filter((p) => p.endsWith(".astro"))) {
    for (const [tag] of readFileSync(join(root, path), "utf8").matchAll(BADGE)) {
      const capability = /\bcapability="([^"]+)"/.exec(tag);
      if (capability) named(path, capability[1]);
      else if (/\bstatus="/.test(tag) && !/\blegend\b/.test(tag))
        found.push(`${path}: ${tag}: a status of its own: name its capability`);
    }
  }
  for (const id of Object.keys(caps)) if (!used.has(id)) found.push(`${OWN}: "${id}": nothing names it`);
  return found;
}

function checkItself() {
  const root = mkdtempSync(join(tmpdir(), "status-"));
  try {
    mkdirSync(join(root, "src/content/en"), { recursive: true });
    mkdirSync(join(root, "src/sections"), { recursive: true });
    const put = (path, body) => writeFileSync(join(root, path), body);
    put(OWN, "a: available\nb: planned\nc: in-development\nunused: planned\n");
    put(
      "src/content/en/things.yaml",
      [
        "- {id: x, capability: a}",
        "- {id: y, status: in-development}",
        '- {id: z, capability: gone, text: "Soon {status:b}, then (planned) more in V7.6"}',
        "",
      ].join("\n"),
    );
    put("src/content/en/plans.json", '{"status": "available"}');
    put(
      "src/sections/S.astro",
      '<StatusBadge capability="c" />\n<StatusBadge status="available" legend />\n<StatusBadge status="planned" />\n',
    );
    const said = problems(root);
    const expected = [
      'src/content/en/things.yaml[1].status: a status of its own ("in-development"): name its capability',
      'src/content/en/things.yaml[2].capability: "gone" is not in capabilities.yaml',
      'src/content/en/things.yaml[2].text: "(planned)" written by hand: mark it with {status:<id>}',
      "src/content/en/things.yaml[2].text: the stage number V7.6: name what it is instead",
      'src/sections/S.astro: <StatusBadge status="planned" />: a status of its own: name its capability',
      `${OWN}: "unused": nothing names it`,
    ];
    if (JSON.stringify(said) !== JSON.stringify(expected)) throw new Error(`the status check itself:\n${said.join("\n")}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

checkItself();
const found = problems(ROOT);
for (const problem of found) console.error(problem);
if (found.length) process.exit(1);
console.log(`check-status: each capability has one status (${relative(ROOT, join(ROOT, OWN))})`);
