// Run from the site root with a trusted, checked-out Fistron release.
// node scripts/sync-profile-menus.mjs ../Fistron/ui/src [--check]
// Only the resulting JSON is used by Astro. Never fetch application code at build time.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const root = process.argv[2];
if (!root) throw new Error("Provide the release's ui/src directory");
const load = name => readFileSync(join(root, name), "utf8");
const app = load("App.tsx");
function between(source, begin, end) {
  const pos = source.indexOf(begin);
  const last = source.indexOf(end, pos + begin.length);
  if (pos < 0 || last < 0) throw new Error("Review the menu definition at " + begin);
  return source.slice(pos, last);
}

// Include every permission-dependent work page. Administration is a separate menu.
// Only extract literal labels. No session data, React components or routes are needed.
const project = between(app, "const sections: NavSection[] = controlPlane", 'id: "administration"');
const local = between(app, "const LOCAL_SECTIONS:", "function ThemeSwitch");
const labels = text => Array.from(text.matchAll(/\blabel: "([^"]+)"/g), m => m[1]);
function sections(text, shared) {
  return text.split(/\bid: "/).slice(1).map(block => {
    const id = block.split('"')[0];
    const title = block.match(/title: "([^"]+)"/)?.[1] ?? "";
    let pages = labels(block);
    if (id === "start") pages = shared ? pages.slice(0, 3) : [labels(between(app, "const OVERVIEW =", "function BrandLink"))[0], ...pages];
    if (id === "boards") pages = labels(between(app, "function boardsViews", "function ReadingPreferences")).slice(1);
    if (id === "services") pages = labels(between(load("services/route.tsx"), "function serviceLinks", "\n}"));
    if (!pages.length || new Set(pages).size !== pages.length) throw new Error("Review group " + id);
    return { id, title, views: pages.map(label => ({ label })) };
  });
}

// Use Fistron's own ordering and visibility rules, including local UI's null view.
const rules = between(load("menuorder.ts"), "const FIXED =", "function keptInBrowser");
const profiles = between(load("workprofiles.ts"), "export const PROFILES", "export type Profile");
const code = ts.transpileModule("const ORDER = " + load("menuorder.json") + ";\n" + profiles + rules,
  { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
const { arrange, NONE, PROFILES } = await import("data:text/javascript;base64," + Buffer.from(code.outputText).toString("base64"));
const groups = [];
function menu(all, view, profile) {
  return arrange(all, view, NONE, profile).sections.map(({ id, title, views }) => {
    const group = { id, title, pages: views.map(v => v.label) };
    const index = groups.findIndex(g => JSON.stringify(g) === JSON.stringify(group));
    return index < 0 ? groups.push(group) - 1 : index;
  });
}
const defaults = PROFILES.map(profile => ({
  id: profile.id, title: profile.label,
  project: menu(sections(project, true), profile.view, profile),
  local: menu(sections(local, false), null, profile),
}));
const path = "src/lib/profile-menus.json";
const output = JSON.stringify({ groups, defaults }, null, 2) + "\n";
if (process.argv.includes("--check")) {
  if (output !== readFileSync(path, "utf8")) throw new Error("Default menus differ from the Fistron checkout");
} else writeFileSync(path, output);
