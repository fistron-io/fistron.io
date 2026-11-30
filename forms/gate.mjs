// The forms' limits, kept in one Durable Object (FormGate) so every
// Cloudflare location counts the same (the founder's decisions of 2026-11-28):
// - a proof of work is used once;
// - at most 5 submissions in 10 minutes from one address;
// - at most 100 e-mails a day from all forms, so a flood cannot fill the mailbox;
// - at most 20 pilots an hour (the control plane keeps its own limit too).
// An address is kept as its SHA-256 (never in clear) for the 10 minutes it counts,
// and no longer: an alarm forgets it even when no other form comes (the privacy
// policy's 10 minutes).

export const RULES = { perAddress: 5, addressSeconds: 600, mailsPerDay: 100, pilotsPerHour: 20 };

const day = (seconds) => new Date(seconds * 1000).toISOString().slice(0, 10);

/**
 * Whether a verified submission may go on, and what it used up. `token` is the
 * proof of work's signature, `until` when the proof expires (seconds), `address`
 * the visitor's hashed address, `kind` "contact" (an e-mail) or "pilot", `now`
 * in seconds. Answers { ok: true } or { refused: "used" | "address" | "day" | "pilots" }.
 */
export function admit(store, { token, until, address, kind, now }, rules = RULES) {
  store.forget(now, now - rules.addressSeconds, now - 3600, day(now));
  if (store.used(token)) return { refused: "used" };
  store.use(token, until);
  store.hit(address, now);
  if (store.hits(address, now - rules.addressSeconds) > rules.perAddress) return { refused: "address" };
  if (kind === "pilot") {
    if (store.pilots(now - 3600) >= rules.pilotsPerHour) return { refused: "pilots" };
    store.pilot(now);
    return { ok: true };
  }
  if (store.mails(day(now)) >= rules.mailsPerDay) return { refused: "day" };
  store.mail(day(now));
  return { ok: true };
}

/** The store over a Durable Object's SQLite (ctx.storage.sql). */
export class SqlStore {
  constructor(sql) {
    this.sql = sql;
    sql.exec("CREATE TABLE IF NOT EXISTS tokens (token TEXT PRIMARY KEY, until INTEGER NOT NULL)");
    sql.exec("CREATE TABLE IF NOT EXISTS hits (address TEXT NOT NULL, at INTEGER NOT NULL)");
    sql.exec("CREATE TABLE IF NOT EXISTS mails (day TEXT PRIMARY KEY, count INTEGER NOT NULL)");
    sql.exec("CREATE TABLE IF NOT EXISTS pilots (at INTEGER NOT NULL)");
  }
  count(query, ...values) {
    return Number(this.sql.exec(query, ...values).toArray()[0]?.n ?? 0);
  }
  forget(now, hitsSince, pilotsSince, today) {
    this.sql.exec("DELETE FROM tokens WHERE until < ?", now);
    this.sql.exec("DELETE FROM hits WHERE at <= ?", hitsSince);
    this.sql.exec("DELETE FROM pilots WHERE at <= ?", pilotsSince);
    this.sql.exec("DELETE FROM mails WHERE day < ?", today);
  }
  used(token) {
    return this.count("SELECT COUNT(*) AS n FROM tokens WHERE token = ?", token) > 0;
  }
  use(token, until) {
    this.sql.exec("INSERT INTO tokens (token, until) VALUES (?, ?)", token, until);
  }
  hit(address, at) {
    this.sql.exec("INSERT INTO hits (address, at) VALUES (?, ?)", address, at);
  }
  hits(address, since) {
    return this.count("SELECT COUNT(*) AS n FROM hits WHERE address = ? AND at > ?", address, since);
  }
  mails(today) {
    return this.count("SELECT count AS n FROM mails WHERE day = ?", today);
  }
  mail(today) {
    this.sql.exec(
      "INSERT INTO mails (day, count) VALUES (?, 1) ON CONFLICT (day) DO UPDATE SET count = count + 1",
      today,
    );
  }
  pilots(since) {
    return this.count("SELECT COUNT(*) AS n FROM pilots WHERE at > ?", since);
  }
  pilot(at) {
    this.sql.exec("INSERT INTO pilots (at) VALUES (?)", at);
  }
  /** When the oldest address still kept was counted (seconds), or null. */
  oldestHit() {
    const at = this.sql.exec("SELECT MIN(at) AS n FROM hits").toArray()[0]?.n;
    return at === null || at === undefined ? null : Number(at);
  }
}

/**
 * The Durable Object: one instance ("forms") answers POST / with the JSON of
 * admit()'s question. A Durable Object runs one request at a time, so counting
 * and using up are one step. Its alarm rings when the oldest address kept is 10
 * minutes old, forgets what is older and rings again for the next one.
 */
export class FormGate {
  constructor(ctx, _env, rules = RULES) {
    this.storage = ctx.storage;
    this.store = new SqlStore(ctx.storage.sql);
    this.rules = rules;
    this.clock = () => Date.now();
  }
  async fetch(request) {
    const question = await request.json();
    const answer = admit(this.store, question, this.rules);
    await this.ring();
    return Response.json(answer);
  }
  async alarm() {
    const now = Math.floor(this.clock() / 1000);
    this.store.forget(now, now - this.rules.addressSeconds, now - 3600, day(now));
    await this.ring();
  }
  /** The alarm at the moment the oldest address kept is to be forgotten. */
  async ring() {
    const oldest = this.store.oldestHit();
    if (oldest !== null) await this.storage.setAlarm((oldest + this.rules.addressSeconds + 1) * 1000);
  }
}
