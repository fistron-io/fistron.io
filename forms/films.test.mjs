// The ad's films through the Worker: one range of bytes in a 206, as Safari
// asks for a video, the whole file without one, 416 past its end.
import { test } from "node:test";
import assert from "node:assert/strict";
import { byteRange, film } from "./films.mjs";

const FILE = new Uint8Array(Array.from({ length: 100 }, (_, i) => i));
const assets = (status = 200) => ({
  seen: [],
  async fetch(request) {
    this.seen.push(request);
    if (status !== 200) return new Response(null, { status });
    return new Response(FILE, { status: 200, headers: { "Content-Type": "video/mp4", ETag: '"f1"' } });
  },
});
const ask = (headers = {}, method = "GET") =>
  new Request("https://fistron.io/films/flaky.mp4", { method, headers });

test("a Range header asks for one range of the file, or for all of it", () => {
  assert.deepEqual(byteRange("bytes=0-1", 100), { start: 0, end: 1 });
  assert.deepEqual(byteRange("bytes=0-", 100), { start: 0, end: 99 });
  assert.deepEqual(byteRange("bytes=90-500", 100), { start: 90, end: 99 });
  assert.deepEqual(byteRange("bytes=-10", 100), { start: 90, end: 99 });
  assert.deepEqual(byteRange("bytes=-500", 100), { start: 0, end: 99 });
  assert.equal(byteRange("bytes=100-", 100), "unsatisfiable");
  assert.equal(byteRange("bytes=-0", 100), "unsatisfiable");
  for (const ignored of [null, "", "bytes=-", "bytes=5-2", "bytes=0-1,5-6", "items=0-1"])
    assert.equal(byteRange(ignored, 100), null, String(ignored));
});

test("Safari's first request, bytes 0-1, gets those two bytes in a 206", async () => {
  const env = { ASSETS: assets() };
  const response = await film(ask({ Range: "bytes=0-1" }), env);
  assert.equal(response.status, 206);
  assert.equal(response.headers.get("Content-Range"), "bytes 0-1/100");
  assert.equal(response.headers.get("Content-Length"), "2");
  assert.equal(response.headers.get("Accept-Ranges"), "bytes");
  assert.equal(response.headers.get("Content-Type"), "video/mp4");
  assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], [0, 1]);
  // the assets are asked for the whole file, never for the range
  assert.equal(env.ASSETS.seen[0].headers.get("Range"), null);
});

test("without a range the whole file, saying ranges can be asked for", async () => {
  const response = await film(ask(), { ASSETS: assets() });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Accept-Ranges"), "bytes");
  assert.equal(response.headers.get("Content-Length"), "100");
  assert.equal((await response.arrayBuffer()).byteLength, 100);
});

test("a range past the end is 416, and HEAD has no body", async () => {
  const past = await film(ask({ Range: "bytes=100-" }), { ASSETS: assets() });
  assert.equal(past.status, 416);
  assert.equal(past.headers.get("Content-Range"), "bytes */100");
  const head = await film(ask({ Range: "bytes=10-19" }, "HEAD"), { ASSETS: assets() });
  assert.equal(head.status, 206);
  assert.equal(head.headers.get("Content-Length"), "10");
  assert.equal(head.body, null);
});

test("If-Range of another version gets the whole file; a missing film stays the assets' answer", async () => {
  const other = await film(ask({ Range: "bytes=0-1", "If-Range": '"f0"' }), { ASSETS: assets() });
  assert.equal(other.status, 200);
  const same = await film(ask({ Range: "bytes=0-1", "If-Range": '"f1"' }), { ASSETS: assets() });
  assert.equal(same.status, 206);
  assert.equal((await film(ask(), { ASSETS: assets(404) })).status, 404);
  assert.equal((await film(ask({}, "POST"), { ASSETS: assets() })).status, 405);
});

test("the profile player can request the first two bytes through the film route", async () => {
  const { default: worker } = await import("./worker.mjs");
  const url = "https://example.test/films/profiles/platform-engineer/cause.mp4";
  const request = new Request(url, { headers: { Range: "bytes=0-1" } });
  const env = { ASSETS: assets() };
  const response = await worker.fetch(request, env);
  assert.equal(response.status, 206);
  assert.equal(response.headers.get("Content-Range"), "bytes 0-1/100");
  assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], [0, 1]);
  assert.equal(env.ASSETS.seen[0].url, url);
});
