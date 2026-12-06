// The ad's films (public/films/): Workers static assets answer a request for a
// range of bytes with 200 and the whole file, and Safari plays no video it
// cannot ask for in ranges. So /films/* runs the Worker
// (wrangler.jsonc's run_worker_first): the file comes from the assets as it
// would, and a request for one range of it gets those bytes in a 206. Every
// other page and asset stays static.

const RANGE = /^bytes=(\d*)-(\d*)$/;

/**
 * The bytes a Range header asks of a file of ``size`` bytes: {start, end}
 * (inclusive), "unsatisfiable", or null for the whole file (no header, several
 * ranges, or one the server may ignore).
 */
export function byteRange(header, size) {
  const match = RANGE.exec((header ?? "").trim());
  if (!match || (match[1] === "" && match[2] === "")) return null;
  const [, first, last] = match;
  if (first === "") {
    const suffix = Number(last);
    if (suffix === 0 || size === 0) return "unsatisfiable";
    return { start: Math.max(0, size - suffix), end: size - 1 };
  }
  const start = Number(first);
  const end = last === "" ? size - 1 : Math.min(Number(last), size - 1);
  if (last !== "" && Number(last) < start) return null;
  if (start >= size) return "unsatisfiable";
  return { start, end };
}

/** Answers a request to /films/*; env.ASSETS is the site's static assets. */
export async function film(request, env) {
  if (request.method !== "GET" && request.method !== "HEAD")
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  const headers = new Headers(request.headers);
  headers.delete("Range");
  headers.delete("If-Range");
  const asset = await env.ASSETS.fetch(new Request(request.url, { method: "GET", headers }));
  if (asset.status !== 200) return asset;
  const out = new Headers(asset.headers);
  out.set("Accept-Ranges", "bytes");
  out.set("X-Content-Type-Options", "nosniff");
  const bytes = new Uint8Array(await asset.arrayBuffer());
  const size = bytes.byteLength;
  // If-Range: a range only of the file the visitor already has part of
  const ifRange = request.headers.get("If-Range");
  const same = !ifRange || ifRange === asset.headers.get("ETag");
  const range = same ? byteRange(request.headers.get("Range"), size) : null;
  const head = request.method === "HEAD";
  if (range === "unsatisfiable") {
    out.set("Content-Range", `bytes */${size}`);
    out.delete("Content-Length");
    return new Response(null, { status: 416, headers: out });
  }
  if (!range) {
    out.set("Content-Length", String(size));
    return new Response(head ? null : bytes, { status: 200, headers: out });
  }
  const { start, end } = range;
  out.set("Content-Range", `bytes ${start}-${end}/${size}`);
  out.set("Content-Length", String(end - start + 1));
  return new Response(head ? null : bytes.slice(start, end + 1), { status: 206, headers: out });
}
