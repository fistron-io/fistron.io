// The sitemap (dist/sitemap.xml), written after the build from the pages it
// made: every index.html under dist/ but the 404 page, at its canonical address.
// robots.txt names it when the site is indexable (src/pages/robots.txt.ts).
import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const SITE = "https://fistron.io";
const DIST = new URL("../dist/", import.meta.url).pathname;

function pages(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return pages(path);
    return name === "index.html" ? [path] : [];
  });
}

const urls = pages(DIST)
  .map((path) => `/${relative(DIST, path).split(sep).slice(0, -1).join("/")}/`.replace(/^\/\/$/, "/"))
  .filter((path) => path !== "/checkout/")
  .sort();
const xml =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((url) => `  <url><loc>${SITE}${url}</loc></url>`).join("\n") +
  "\n</urlset>\n";
writeFileSync(join(DIST, "sitemap.xml"), xml);
console.log(`sitemap.xml: ${urls.length} pages`);
