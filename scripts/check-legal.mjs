// The legal pages and the addresses the site shows (the founder's handover of
// 2026-11-28). A legal text in src/content/en/legal/ that is no longer a draft names
// the day it takes effect and keeps none of the draft's notes in brackets ("[to
// confirm]"). Every e-mail address in the site's sources is one the site may show:
// the one public address for contact, support and privacy, the address for
// vulnerabilities, or a reserved example domain; an address for suppliers' accounts or
// for the forms' mailbox never is. This check checks itself first, then fails on what
// it finds.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LEGAL = "src/content/en/legal";
const SCANNED = ["src", "public", "docs", "scripts", "get", "registry", "forms", "README.md", "wrangler.jsonc"];
const TEXT = new Set([".astro", ".ts", ".mjs", ".js", ".md", ".yaml", ".yml", ".json", ".jsonc", ".txt", ".html", ".svg", ".css"]);
// the public address, the one for vulnerabilities, and the forms' sender (seen in the mailbox)
const SHOWN = new Set(["fistron-support@keystartechnology.cz", "security@fistron.io", "forms@fistron.io"]);
const EXAMPLE = /@([a-z0-9-]+\.)*(example\.(com|org|net)|[a-z0-9-]+\.(test|example))$/i;
const ADDRESS = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
// a note in brackets, not the text of a Markdown link
const NOTE = /\[[^\]\n]+\](?!\()/g;

function files(root, path) {
  const full = join(root, path);
  let stat;
  try {
    stat = statSync(full);
  } catch {
    return [];
  }
  if (stat.isFile()) return TEXT.has(extname(path)) ? [path] : [];
  return readdirSync(full).flatMap((name) => files(root, join(path, name)));
}

function frontmatter(text) {
  const block = /^---\n([\s\S]*?)\n---\n/.exec(text);
  const field = (name) => (block ? new RegExp(`^${name}:[ \\t]*(.*)$`, "m").exec(block[1])?.[1].trim() : undefined);
  return { draft: field("draft"), effective: field("effective"), body: block ? text.slice(block[0].length) : text };
}

export function problems(root) {
  const found = [];
  for (const path of files(root, LEGAL).filter((p) => p.endsWith(".md"))) {
    const { draft, effective, body } = frontmatter(readFileSync(join(root, path), "utf8"));
    if (draft !== "true" && draft !== "false") found.push(`${path}: draft is true or false`);
    if (draft !== "false") continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(effective ?? "")) found.push(`${path}: a final text names its effective date`);
    for (const [note] of body.matchAll(NOTE)) found.push(`${path}: a draft's note in a final text: ${note}`);
  }
  for (const path of SCANNED.flatMap((top) => files(root, top))) {
    if (path === relative(root, fileURLToPath(import.meta.url))) continue;
    for (const [address] of readFileSync(join(root, path), "utf8").matchAll(ADDRESS)) {
      if (!SHOWN.has(address.toLowerCase()) && !EXAMPLE.test(address))
        found.push(`${path}: ${address} is not an address the site shows`);
    }
  }
  return found;
}

function checkItself() {
  const root = mkdtempSync(join(tmpdir(), "legal-"));
  try {
    mkdirSync(join(root, LEGAL), { recursive: true });
    const page = (fields, body) => `---\ntitle: T\n${fields}\n---\n\n${body}\n`;
    writeFileSync(join(root, LEGAL, "a.md"), page("draft: true\neffective:", "Kept for [30 days]."));
    writeFileSync(join(root, LEGAL, "b.md"), page("draft: false\neffective:", "See [the terms](/legal/terms/)."));
    writeFileSync(join(root, LEGAL, "c.md"), page("draft: false\neffective: 2027-01-01", "Kept [to confirm]."));
    mkdirSync(join(root, "src", "sections"), { recursive: true });
    writeFileSync(
      join(root, "src", "sections", "Form.astro"),
      "fistron-support@keystartechnology.cz ada@example.com ada@acme.example.test forms@mailbox.invalid.org\n",
    );
    const said = problems(root);
    const expected = [
      `${LEGAL}/b.md: a final text names its effective date`,
      `${LEGAL}/c.md: a draft's note in a final text: [to confirm]`,
      "src/sections/Form.astro: forms@mailbox.invalid.org is not an address the site shows",
    ];
    if (JSON.stringify(said) !== JSON.stringify(expected)) throw new Error(`the legal check itself: ${said}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

checkItself();
const found = problems(ROOT);
for (const problem of found) console.error(problem);
if (found.length) process.exit(1);
