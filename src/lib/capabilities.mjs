// One status for each capability the site names (the founder's decisions of
// 2026-11-30): src/content/en/capabilities.yaml holds it, every other file names
// the capability. Plain JavaScript, so that the content's loaders
// (src/content.config.ts), scripts/check-status.mjs and the tests read the same rules.

/** The three statuses, as every page says them: "Available now", "In development", "Planned". */
export const STATUSES = /** @type {const} */ (["available", "in-development", "planned"]);

/** A status as a badge, a heading or a column says it, the same on every page. */
export const LABELS = { available: "Available now", "in-development": "In development", planned: "Planned" };

/** How a text marks a status: "(in development)", "(planned)"; nothing once available. */
export const MARKS = { "in-development": "in development", planned: "planned" };

/** A text's mark of a capability's status: {status:<id>}, with the space before it. */
export const TOKEN = /( ?)\{status:([a-z0-9-]+)\}/g;

/**
 * capabilities.yaml's map, checked: each id a status.
 * @param {unknown} data the parsed file
 * @returns {Record<string, (typeof STATUSES)[number]>}
 */
export function capabilities(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("capabilities.yaml is a map of id: status");
  for (const [id, status] of Object.entries(data)) {
    if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`capabilities.yaml: "${id}" is not an id`);
    if (!STATUSES.includes(/** @type {any} */ (status))) throw new Error(`capabilities.yaml: ${id}: "${status}" is not a status`);
  }
  return /** @type {any} */ (data);
}

/**
 * The status of a capability; a name capabilities.yaml has not fails the build.
 * @param {Record<string, string>} caps
 * @param {string} id
 */
export function statusOf(caps, id) {
  const status = caps[id];
  if (!status) throw new Error(`capability "${id}" is not in capabilities.yaml`);
  return status;
}

/**
 * A text with its {status:<id>} marks written out in the page's words.
 * @param {string} text
 * @param {Record<string, string>} caps
 * @param {Record<string, string>} [marks]
 */
export function marked(text, caps, marks = MARKS) {
  return text.replace(TOKEN, (_, space, id) => {
    const status = statusOf(caps, id);
    return status === "available" ? "" : `${space}(${marks[status]})`;
  });
}

/**
 * A value of the site's content as the pages read it: each object that names a
 * `capability` gets its `status`, each text its marks written out. An object
 * with a status of its own fails: the status is capabilities.yaml's.
 * @template T
 * @param {T} value
 * @param {Record<string, string>} caps
 * @param {Record<string, string>} [marks]
 * @returns {T}
 */
export function withStatus(value, caps, marks = MARKS) {
  if (typeof value === "string") return /** @type {any} */ (marked(value, caps, marks));
  if (Array.isArray(value)) return /** @type {any} */ (value.map((item) => withStatus(item, caps, marks)));
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const out = Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withStatus(item, caps, marks)]));
    if ("capability" in out) {
      if ("status" in out) throw new Error(`"${out.capability}" has a status of its own: capabilities.yaml has it`);
      out.status = statusOf(caps, String(out.capability));
    }
    return /** @type {any} */ (out);
  }
  return value;
}
