// A notebook of its own: a prototype of how memory is kept in 0.14.
//
// Until 0.13, what was learned was a pile of separate cards, each read out of one turn, which a person was asked to keep in order: is this
// still true, which of these two, this one was wrong. Measured on the stores 0.12.2 built for 60 LongMemEval questions put into one, 603
// messages from the user left 514 cards, and 172 of them waiting for the person to say whether they still held. Nobody tends a friend's memory.
//
// Here Asteme keeps a notebook, the way a person who cares keeps one: a page for each matter in the user's life (where they live, their work,
// their daughter, how they like their mail written), with dated lines. After each conversation it writes in it what it would want to know next
// time, and when it is idle it reads its pages against what was said since, and puts them right. Nothing is asked of the person.
//
// What makes it trustworthy without anyone checking:
//   - The record of what was said stays as it was. A line says which messages it comes from and quotes them; the code checks the quote is there.
//   - A line is never rewritten out of existence. What has changed is ended, with the day and the words that ended it, and stays as "before".
//     What ends a line must come later than what the line rests on: time order, not a model's preference, decides what is now.
//   - What the user asked to be held to (a standing ask) is written only from the user's own words, and ended only by them.
//   - Every version of every page is kept.
// The person's rights stay as they were: a conversation kept private is not read, and what they erase is erased (pages are rebuilt without it).
//
// Before a reply nothing is asked of a model: the pages nearest to what is being said, whole and dated, the asks, and the nearest rounds of the
// record are put in front of the one that replies. That is the measurement this prototype is for (eval/lifelong.mjs): does memory stay right
// on its own, over months, with nobody tending it.
import { Asteme } from "./core.mjs";
import { cut, randomUUID, digest } from "./log.mjs";
import { iso } from "./mind.mjs";
import { secret, sensitivity } from "./policy.mjs";
import { renderExperience } from "./attend.mjs";
import { contentWords } from "./recall.mjs";

const DAY = 86400000;
const spoken = e => e && !e.erased && typeof e.content === "string" && e.content.trim() && (e.role === "user" || e.role === "assistant");
const flat = s => String(s ?? "").replace(/\s+/g, " ").trim();
// Words compared as a person reads them: the same letters typed another way (full width, composed or not, capitals) are the same words.
const norm = s => flat(s).normalize("NFKC").toLowerCase();
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/u;
// A quote too short to stand for anything ("no", "ok") is not a ground: two characters of Chinese or Japanese say something, two Latin letters do not.
const enough = q => [...q].length >= (CJK.test(q) ? 2 : 4);
// Chinese characters that carry grammar more than matter, and Japanese pairs said about anything: a pair holding one is not the matter of a line.
const FUNCTION = new Set([..."的了是我你他她它们在很也都就和与不有这那个吗呢吧啊着过要会能可到说对给把被让还又没"]);
const COMMON = new Set(["今日", "明日", "昨日", "今年", "去年", "来年", "今月", "来月", "先月", "今週", "来週", "先週", "時間", "毎日", "自分", "最近", "本当", "一緒", "今天", "明天", "昨天", "时间", "现在", "自己", "最近", "真的", "一起"]);
/**
 * Whether a message speaks of what a text is about, by the words they share: two words, where a word of Chinese or Japanese counts only when it is
 * all content (血圧, not が高 or 很高), and one such word is enough. One shared Latin word ("cut", "high") is not.
 */
const speaksOf = (text, present) => {
  const words = contentWords(present), shared = [...contentWords(text)].filter(w => words.has(w));
  const cjk = shared.filter(w => CJK.test(w)), strong = cjk.filter(w => /^[\u30a0-\u30ff\u3400-\u9fff\uac00-\ud7af]+$/u.test(w) && ![...w].some(ch => FUNCTION.has(ch)) && !COMMON.has(w));
  return strong.length > 0 || shared.length - cjk.length >= 2;
};
const pad = n => String(n).padStart(2, "0");
// Days are the person's own: Asteme runs on their machine, so "today", "until Friday" and "matters on the 5th" are on its local calendar.
const day = t => { if (t == null || !Number.isFinite(Number(t))) return ""; const d = new Date(Number(t)); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
// A day is written YYYY-MM-DD and taken at its local start; anything else ("March 5", a 30 February) is not a day.
const startOf = value => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? "").trim());
  if (!m) return NaN;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d.getTime() : NaN;
};
const endOf = value => { const t = startOf(value); if (!Number.isFinite(t)) return NaN; const d = new Date(t); d.setDate(d.getDate() + 1); return d.getTime(); };
const dateOf = (value, fallback) => { const t = startOf(value); return Number.isFinite(t) ? t : fallback; };
const cosine = (a, b) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return x && y ? d / Math.sqrt(x * y) : 0; };
const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const nextN = p => Math.max(0, ...p.lines.map(l => l.n)) + 1;
// What the writer was shown around a line (its number, "When …:", its dates in brackets, "[what you said]") is not the line: a model that copies it
// back is given the line alone.
const lineText = text => String(text ?? "").trim().replace(/^(\d+\.|-)\s+/u, "")
  .replace(/\s*\[what you said\]\s*$/u, "")
  .replace(/\s*\((?:since \d{4}-\d{2}-\d{2}|\d{4}-\d{2}-\d{2} to )[^()]*\)\s*$/u, "").trim();
// Each source of a line with the words quoted from it (lines written before quotes were kept per source carry one quote for all).
const quotesOf = l => l.sources.map((id, k) => ({ id, quote: l.quotes?.[k] ?? l.quote }));

const WRITE = ({ now, said, pages, titles }) => `You keep your own notebook about the person you talk with: their life, the people in it, places, work, health, what they like and in which situations, plans and dates, and what they asked you to do from now on. You write it for yourself, to know them next time as a friend would. Nobody else edits it.

Today is ${now}. Here is what was just said (each message has an id and a date):
${said}

Pages you already have (all titles), and the ones that look related, whole (what is in brackets after a line is its dates, not part of its words):
${titles || "(none yet)"}

${pages || ""}

Write what you would want to know next time. Leave out what only mattered for the task of the moment (a code question, a one-off lookup) unless it tells you something lasting about them. What you yourself told them that they are likely to come back to (a specific recommendation, a figure they will ask for again, a name, a plan you made together) may get a line too, marked as yours by its message: one or two from a conversation at most. Not your questions or what you still mean to ask, not general advice, not what you said back of their own words. When you give a new version of something you told them before (a new plan, a new estimate), end the old line.
Rules:
- Write only what was said. Quote the exact words you rely on, from one message, and give that message's id.
- A daydream, a "what if", a joke is not a plan or a fact: leave it out, or write it as what it is.
- Keep a liking or a rule with the situation it holds in ("at home in the evening", "for clients"), and someone else's liking under that person, never as the user's.
- When something has changed (a move, a new job, a new best time), do not delete the old line: end it, with the day it ended, and add the new one. A temporary state ("this week in Tokyo") gets the day it ends ("until").
- When the user corrects something you had wrong (a name), fix that line.
- A standing ask (the user asks you, from now on, to do something whenever a kind of situation comes up) goes on the page "asks", with "when". Only the user's own words make one or end one.
- Something that matters on a day (a promise you made, a plan, a deadline, an appointment) gets that day as "due", so that it comes to mind then.
- A line about their health, money, or anything else they would not want brought up unasked gets "private" with its kind (health, money, privacy, security, credentials, or another word), and "about": one to three words naming the matter as they would say it ("blood pressure", "debt"). It is kept, and shown only when they use those words.
- Write in the language the person speaks, page titles too: for someone who speaks Japanese a page is 「住まい」 or 「仕事」, never "home" or "life".
Return JSON: {"edits": [ ... ]} where each edit is one of:
{"op": "add", "page": "<page id, or a new title>", "text": "<the line>", "when": "<for an ask: the situation>", "from": "YYYY-MM-DD", "until": "YYYY-MM-DD or null", "due": "YYYY-MM-DD or omit", "private": "<kind, or omit>", "about": ["<for a private line: the words of the matter>"], "source": "<message id>", "quote": "<exact words>"}
{"op": "end", "page": "<page id>", "line": <line number>, "at": "YYYY-MM-DD (a later day than the message: it holds until then)", "source": "<message id>", "quote": "<exact words>", "why": "<short>"}
{"op": "fix", "page": "<page id>", "line": <line number>, "text": "<the corrected line>", "source": "<message id>", "quote": "<exact words>"}
Return {"edits": []} when there is nothing to keep.`;

const DREAM = ({ now, page, sources, later }) => `You keep your own notebook about a person. You are going back over one page against what was actually said, as one does when there is time, to put it right. Nobody else edits it.

Today is ${now}. The page:
${page}

What the lines rest on (the messages they cite):
${sources}

What was said later that may bear on it:
${later || "(nothing)"}

Put the page right where it is wrong: a line that a later message shows has changed or ended (end it, with the day), a line that says more or other than its message (fix it), a liking given to the wrong person (fix it), a temporary state whose time has passed (end it), two lines that say the same (end the later one, why "the same as line N"). Add a line only for something lasting that a later message says and the page lacks. Change nothing that is right.
Quote the exact words you rely on and give the message id. Ends and fixes must rest on a message at least as late as the line's own.
Return JSON {"edits": [...]} with the same edits as when writing ("add", "end", "fix"), or {"edits": []}.`;

export class Notebook extends Asteme {
  constructor(options) {
    super(options);
    const db = this.log.db;
    // A page is the owner's: two identities in one store each have their own "asks". Stores made by an earlier build keyed pages by id alone.
    const keyed = db.prepare("PRAGMA table_info(page)").all();
    if (keyed.length && keyed.filter(c => c.pk).length === 1)
      db.exec(`ALTER TABLE page RENAME TO page_by_id; CREATE TABLE page(id TEXT NOT NULL,owner TEXT NOT NULL,data TEXT NOT NULL,PRIMARY KEY(owner,id));
        INSERT INTO page(id,owner,data) SELECT id,owner,data FROM page_by_id; DROP TABLE page_by_id`);
    db.exec(`CREATE TABLE IF NOT EXISTS page(id TEXT NOT NULL,owner TEXT NOT NULL,data TEXT NOT NULL,PRIMARY KEY(owner,id));
      CREATE TABLE IF NOT EXISTS page_history(seq INTEGER PRIMARY KEY,owner TEXT NOT NULL,id TEXT NOT NULL,at INTEGER NOT NULL,data TEXT NOT NULL)`);
  }

  // --- The pages ----------------------------------------------------------------
  pages() { return this.log.db.prepare("SELECT data FROM page WHERE owner=? ORDER BY rowid").all(this.owner).map(r => JSON.parse(r.data)); }
  page(id) { const row = this.log.db.prepare("SELECT data FROM page WHERE owner=? AND id=?").get(this.owner, String(id ?? "")); return row ? JSON.parse(row.data) : null; }
  savePage(p, why) {
    const next = { ...p, version: (p.version ?? 0) + 1, at: this.log.now() };
    this.log.db.prepare("INSERT INTO page(id,owner,data) VALUES(?,?,?) ON CONFLICT(owner,id) DO UPDATE SET data=excluded.data").run(next.id, this.owner, JSON.stringify(next));
    this.log.db.prepare("INSERT INTO page_history(owner,id,at,data) VALUES(?,?,?,?)").run(this.owner, next.id, next.at, JSON.stringify({ why, page: next }));
    return next;
  }
  /** A line holds when it has not been ended and its "until" day has not passed. */
  holds(line, now = this.log.now()) { return !line.ended && !(line.until && endOf(line.until) <= now); }
  /**
   * Whether a line may be shown where the present is: what was said in a project that keeps to itself stays there, and so does a 0.13 memory
   * the person kept to its project. `here` is the present project (null for none); callers that show the person's own whole notebook pass nothing.
   */
  visible(line, here) {
    if (!line.project || line.project === here) return true;
    return !line.confined && !this.walled(line.project);
  }
  /**
   * Whether the present message raises a private line's matter itself, so that the line may be put in front: by the words the writer named the
   * matter with ("blood pressure"), or, for a line without them, by two of the line's own words. One shared word is not enough: "too high" in a
   * message about a budget does not open a line about blood pressure. With no present (the person's own views, going over the notebook) it is open.
   */
  opens(line, present) {
    if (!line.private || present == null) return true;
    const text = norm(present);
    if (line.about?.length)
      return line.about.some(a => { const w = norm(a); return !!w && (CJK.test(w) ? text.includes(w) : new RegExp(`(^|[^\\p{L}\\p{N}])${escape(w)}`, "u").test(text)); });
    return speaksOf(`${line.text} ${line.quote ?? ""}`, present);
  }
  renderPage(p, { now = this.log.now(), numbered = false, present, here, budget = Infinity } = {}) {
    // A line about a private matter (health, money, ...) is put before a reply only when the present speaks of it, as in 0.12.2: it is
    // remembered, and not brought up unasked. Going over the notebook (numbered) sees every line that may be seen where it is gone over.
    const row = l => {
      const span = this.holds(l, now) ? `since ${l.from}${l.until ? `, until ${l.until}` : ""}` : `${l.from} to ${l.ended?.at ?? l.until}, no longer so`;
      return `${numbered ? `${l.n}. ` : "- "}${l.when ? `When ${l.when}: ` : ""}${l.text} (${span}${l.due ? `; matters on ${l.due}` : ""})${l.by === "assistant" ? " [what you said]" : ""}`;
    };
    let rows = p.lines.filter(l => (numbered || this.opens(l, present)) && (here === undefined || this.visible(l, here))).map(l => ({ l, text: row(l) }));
    if (!rows.length) return "";
    const head = `## ${p.title}${numbered ? ` [page ${p.id}]` : ""}`;
    const size = rows.reduce((n, r) => n + r.text.length + 1, head.length);
    if (size <= budget) return `${head}\n${rows.map(r => r.text).join("\n")}`;
    // A page grown past what fits: what the person said that holds now first, then what you told them that holds, then what no longer does, the newest
    // before the oldest in each; the page says lines are left out.
    const keep = new Set(); let left = budget - head.length - 48;
    const holding = rows.filter(r => this.holds(r.l, now)).reverse();
    for (const r of [...holding.filter(r => r.l.by !== "assistant"), ...holding.filter(r => r.l.by === "assistant"), ...rows.filter(r => !this.holds(r.l, now)).reverse()])
      if (r.text.length + 1 <= left) { keep.add(r); left -= r.text.length + 1; }
    const omitted = rows.length - keep.size;
    rows = rows.filter(r => keep.has(r));
    if (!rows.length) return "";
    return `${head}\n${rows.map(r => r.text).join("\n")}\n(${omitted} older line${omitted === 1 ? "" : "s"} of this page left out)`;
  }
  /** The pages last written, newest first: what is put in front when nothing can say which pages are near. */
  newestPages(limit, here) {
    return this.pages().filter(p => p.kind !== "asks" && p.lines.some(l => here === undefined || this.visible(l, here))).sort((a, b) => (b.at ?? 0) - (a.at ?? 0)).slice(0, limit);
  }

  // --- Writing: after each conversation turn -------------------------------------
  async reflect(turn, infer) {
    if (this.quiet(turn.sessionId, turn.scope?.projectId)) { this.log.save(turn.key, turn.end); return { private: true }; }
    if (this.log.state(turn.key, 0) >= turn.end) return;
    try { await this.indexRecord(); } catch { /* the notebook is written without the index */ }
    const events = turn.events.map(e => this.log.event(e.id)).filter(spoken).filter(e => !secret(e.content));
    if (!events.length) { this.log.save(turn.key, turn.end); return { edits: 0 }; }
    // The writer sees only what may be seen where this was said: a project that keeps to itself does not lend its lines to another's turn.
    const here = turn.scope?.projectId ?? events[0].scope?.projectId ?? null, epoch = this.log.epoch ?? 0;
    const said = events.map(e => `[${e.id}] ${day(e.occurredAt ?? e.observedAt)} ${e.role === "user" ? "User" : "You"}: ${cut(e.content, 1500)}`).join("\n");
    const mine = events.filter(e => e.role === "user").map(e => e.content).join("\n") || events[0].content;
    const related = await this.pagesNear(mine, 5, here).catch(() => this.newestPages(5, here));
    // The asks are always there to be read, so that "stop doing that" can end one in the same pass.
    const asks = this.page("asks"), shown = [...(asks ? [asks] : []), ...related];
    const value = await infer("asteme-write", WRITE({ now: day(this.log.now()), said,
      titles: this.pages().filter(p => p.lines.some(l => this.visible(l, here))).map(p => `- ${p.id}: ${p.title}`).join("\n"),
      pages: shown.map(p => this.renderPage(p, { numbered: true, here, budget: 4000 })).filter(Boolean).join("\n\n") }), 4000);
    // Everything wiped while the model was writing: nothing it wrote is kept.
    if (epoch !== (this.log.epoch ?? 0)) return { wiped: true };
    const report = this.edit(value?.edits, events, "written after a conversation");
    this.log.save(turn.key, turn.end);
    this.trace({ request: turn.id, notebook: "write", report });
    return report;
  }

  /** Applies edits the code can stand behind; the rest are kept in the report with the reason. */
  edit(edits, allowed, why) {
    const report = { applied: [], refused: [] };
    if (!Array.isArray(edits)) return report;
    const byId = new Map(allowed.map(e => [e.id, e]));
    const refuse = (e, reason) => report.refused.push({ op: e?.op, page: e?.page, reason });
    for (const e of edits) {
      if (!e || typeof e !== "object") continue;
      const given = byId.get(e.source);
      if (!given) { refuse(e, "no such message"); continue; }
      // Read again now: what was taken back while the model was writing is not written from the copy it was given.
      const source = this.log.event(given.id);
      if (!spoken(source)) { refuse(e, "the message was taken back"); continue; }
      const quote = flat(e.quote);
      if (!enough(quote) || !norm(source.content).includes(norm(quote))) { refuse(e, "the quote is not in the message"); continue; }
      const when = source.occurredAt ?? source.observedAt, from = source.scope?.projectId ?? null;
      if (typeof e.text === "string") e.text = lineText(e.text);
      if (e.op === "add") {
        if (typeof e.text !== "string" || !e.text.trim()) { refuse(e, "no text"); continue; }
        // The page is found by its id, or by its title however the writer spelled it ("asks ", "new: asks"): the asks page is the asks page.
        const name = String(e.page ?? "").replace(/^new:\s*/i, "").trim();
        let p = this.page(e.page) ?? this.page(name) ?? (name ? this.pages().find(x => x.title.toLowerCase() === name.toLowerCase()) : null) ?? null;
        const asks = p ? p.kind === "asks" : /^asks?$/i.test(name);
        if (asks && source.role !== "user") { refuse(e, "a standing ask is made only by the user's own words"); continue; }
        if (!p) {
          const title = asks ? "asks" : cut(name, 80);
          if (!title) { refuse(e, "no page"); continue; }
          p = { id: asks ? "asks" : randomUUID().slice(0, 8), title, kind: asks ? "asks" : "topic", lines: [], titleFrom: [source.id] };
        }
        if (p.lines.some(l => this.holds(l) && norm(l.text) === norm(e.text) && this.visible(l, from))) { refuse(e, "already there"); continue; }
        // Private is what the writer says is private, whatever word it uses for the kind; a line it did not mark is private by its words alone.
        const named = Array.isArray(e.private) ? e.private : e.private ? [String(e.private)] : null;
        const kept = !!named?.length || sensitivity(null, null, e.text, quote).length > 0;
        const about = kept ? (Array.isArray(e.about) ? e.about : typeof e.about === "string" ? e.about.split(/[,、，;]/) : []).map(a => cut(flat(a), 40)).filter(Boolean).slice(0, 3) : [];
        const until = day(dateOf(e.until, NaN)), due = day(dateOf(e.due, NaN));
        const line = { n: nextN(p), text: cut(e.text.trim(), 400), ...(asks && e.when ? { when: cut(String(e.when), 200) } : {}),
          from: day(dateOf(e.from, when)), ...(until ? { until } : {}), ...(due ? { due } : {}),
          ...(from ? { project: from } : {}), sources: [source.id], quote: cut(quote, 300), quotes: [cut(quote, 300)],
          by: source.role, ...(kept ? { private: true, ...(about.length ? { about } : {}) } : {}) };
        this.savePage({ ...p, lines: [...p.lines, line] }, why);
        report.applied.push({ op: "add", page: p.id, line: line.n });
      } else if (e.op === "end" || e.op === "fix") {
        const p = this.page(e.page), line = p?.lines.find(l => l.n === Number(e.line));
        if (!line) { refuse(e, "no such line"); continue; }
        // What may not be seen where this was said is not changed from there, and what is said in a project that keeps to itself changes nothing outside it.
        if (!this.visible(line, from)) { refuse(e, "no such line"); continue; }
        if (from && (line.project ?? null) !== from && this.walled(from)) { refuse(e, "what is said in a project that keeps to itself changes nothing outside it"); continue; }
        // Time order decides what is now: what ends or corrects a line must come no earlier than what the line rests on.
        const latest = Math.max(...line.sources.map(id => { const s = this.log.event(id); return s?.occurredAt ?? s?.observedAt ?? 0; }));
        if (when < latest) { refuse(e, "it rests on something said earlier than the line"); continue; }
        if (p.kind === "asks" && source.role !== "user") { refuse(e, "a standing ask is ended only by the user's own words"); continue; }
        // What the user said of their own life is changed by what they say, not by what was said to them.
        if (line.by === "user" && source.role !== "user") { refuse(e, "a line from the user's words is changed only by the user's words"); continue; }
        if (e.op === "end") {
          if (line.ended) { refuse(e, "already ended"); continue; }
          const at = dateOf(e.at, NaN), today = startOf(day(when));
          // An end on a later day than the message ("I move out on the 30th") is not an end yet: the line holds until then.
          if (Number.isFinite(at) && at > today) {
            this.savePage({ ...p, lines: p.lines.map(l => l.n === line.n ? { ...l, until: day(new Date(at).setDate(new Date(at).getDate() - 1)), sources: [...new Set([...l.sources, source.id])], quotes: [...quotesOf(l).map(q => q.quote), ...(l.sources.includes(source.id) ? [] : [cut(quote, 300)])] } : l) }, why);
          } else {
            const ended = { at: day(Math.max(Number.isFinite(at) ? at : when, dateOf(line.from, -Infinity))), sources: [source.id], quote: cut(quote, 300), why: cut(String(e.why ?? ""), 200) };
            this.savePage({ ...p, lines: p.lines.map(l => l.n === line.n ? { ...l, ended } : l) }, why);
          }
        } else {
          if (typeof e.text !== "string" || !e.text.trim()) { refuse(e, "no text"); continue; }
          if (norm(e.text) === norm(line.text)) { refuse(e, "already there"); continue; }
          const had = line.sources.includes(source.id);
          const fixed = { ...line, text: cut(e.text.trim(), 400), sources: had ? line.sources : [...line.sources, source.id],
            quotes: [...quotesOf(line).map(q => q.quote), ...(had ? [] : [cut(quote, 300)])], was: [...(line.was ?? []), { text: line.text, until: day(when) }] };
          this.savePage({ ...p, lines: p.lines.map(l => l.n === line.n ? fixed : l) }, why);
        }
        report.applied.push({ op: e.op, page: p.id, line: line.n });
      } else refuse(e, "unknown edit");
    }
    return report;
  }

  // --- Going over the pages when idle ---------------------------------------------
  async sleepDue() { return this.changed().length > 0; }
  /** Pages written since they were last gone over (by version), oldest change first. */
  changed() {
    const done = this.log.state(`notebook-gone-over:${this.owner}`, {});
    return this.pages().filter(p => done[p.id] !== p.version).sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
  }
  async sleep({ infer, budget = 6 } = {}) {
    const now = this.log.now(), epoch = this.log.epoch ?? 0, ran = [], due = this.changed(), turn = due.slice(0, Math.max(1, budget));
    const doneKey = `notebook-gone-over:${this.owner}`, failKey = `notebook-dream-failed:${this.owner}`;
    const done = { ...this.log.state(doneKey, {}) }, failed = { ...this.log.state(failKey, {}) };
    const show = e => `[${e.id}] ${day(e.occurredAt ?? e.observedAt)} ${e.role === "user" ? "User" : "You"}: ${cut(e.content, 900)}`;
    for (const p of turn) {
      // One page that could not be gone over does not stop the others; it stays due, and after three failures on the same version it is let be.
      try {
        const page = this.renderPage(p, { numbered: true, now, budget: 8000 });
        // What the lines rest on, the lines that still hold first and the newest first, as far as fits.
        const ids = [...new Set([...p.lines].sort((a, b) => Number(this.holds(b, now)) - Number(this.holds(a, now)) || b.n - a.n).flatMap(l => [...l.sources, ...(l.ended?.sources ?? [])]))];
        let room = 24000; const cited = [];
        for (const e of ids.map(id => this.log.event(id)).filter(spoken)) { const t = show(e); if (t.length > room) continue; cited.push(e); room -= t.length; }
        const since = cited.length ? Math.min(...cited.map(e => e.occurredAt ?? e.observedAt)) : 0;
        // Without the embedder the page is gone over against what its lines rest on alone.
        const later = await this.roundsNear(p.lines.map(l => l.text).join("\n") || p.title, since).catch(() => []);
        const value = await infer("asteme-dream", DREAM({ now: day(now), page, sources: cited.map(show).join("\n"), later: later.map(show).join("\n") }), 6000);
        if (epoch !== (this.log.epoch ?? 0)) break;
        // Written to meanwhile (a conversation ended while this was thought over): gone over again next time, with what was added.
        const meanwhile = (this.page(p.id)?.version ?? p.version) !== p.version;
        ran.push({ page: p.id, report: this.edit(value?.edits, [...cited, ...later], "put right while idle") });
        if (!meanwhile && this.page(p.id)) done[p.id] = this.page(p.id).version;
        delete failed[p.id];
      } catch (e) {
        const count = failed[p.id]?.version === p.version ? failed[p.id].count + 1 : 1;
        failed[p.id] = { version: p.version, count };
        if (count >= 3) done[p.id] = p.version;
        ran.push({ page: p.id, error: cut(e.message, 200) });
      }
    }
    if (epoch !== (this.log.epoch ?? 0)) return { ran, left: 0, wiped: true };
    this.log.save(doneKey, done); this.log.save(failKey, failed);
    this.log.save(`notebook-dreamt:${this.owner}`, now);
    // Kept with the refusals and their reasons, where the developer report counts them.
    this.trace({ request: "sleep", notebook: "sleep", ran });
    return { ran, left: this.changed().length };
  }
  /** Messages said after `since` from the rounds nearest to a text: what may have changed a page. */
  async roundsNear(text, since) {
    if (!this.embed) return [];
    const q = [...((await this.vectors([cut(text, 1200)], "query")) ?? new Map()).values()];
    const rounds = this.recordNear(q, { limit: 6 });
    return rounds.flatMap(r => r.events.map(id => this.log.event(id))).filter(e => spoken(e) && (e.occurredAt ?? e.observedAt) > since);
  }

  // --- Recall: what is put in front of a reply ------------------------------------
  async pagesNear(text, limit = 4, here) {
    const all = this.pages().filter(p => p.kind !== "asks" && p.lines.some(l => here === undefined || this.visible(l, here)));
    if (!all.length || !this.embed) return this.newestPages(limit, here);
    const texts = all.flatMap(p => p.lines.map(l => `${p.title}: ${l.text}`));
    const vecs = (await this.vectors(texts, "passage")) ?? new Map(), q = [...((await this.vectors([cut(text, 1200)], "query")) ?? new Map()).values()];
    const scored = all.map(p => ({ p, score: Math.max(...p.lines.map(l => Math.max(...q.map(v => cosine(v, vecs.get(`${p.title}: ${l.text}`) ?? [])))) ) }));
    return scored.sort((a, b) => b.score - a.score).slice(0, limit).map(x => x.p);
  }
  /** The asks that hold here, newest first, at most 24. A private ask is among them only when the present message speaks of it. */
  standingAsks({ here, present } = {}) {
    const p = this.page("asks");
    return (p?.lines ?? []).filter(l => this.holds(l) && (here === undefined || this.visible(l, here)) && this.opens(l, present)).reverse().slice(0, 24)
      .map(l => ({ id: `asks#${l.n}`, when: l.when ?? "", ask: l.text, since: l.from }));
  }
  async prepare({ request, recent, view = null }) {
    const base = { request: request.id, at: this.log.now(), calls: 0, candidates: [], decisions: [], delivered: [], text: "" };
    if (this.quiet(request.sessionId, request.scope?.projectId)) return this.trace({ ...base, private: true });
    const now = this.log.now(), seen = new Set((view ?? recent ?? []).map(e => typeof e === "string" ? e : e.id));
    const here = request.scope?.projectId ?? null, present = request.content ?? "";
    const asks = this.standingAsks({ here, present });
    // What is near is found from the last few things the user said; what is private opens only on what they say now.
    const query = [...(recent ?? []).filter(e => e.role === "user").slice(-3).map(e => e.content), present].join("\n");
    // What matters today (a promise, a plan, an appointment) comes to mind on its day, before what is merely near.
    const dueSoon = l => l.due && this.holds(l, now) && Math.abs(dateOf(l.due, Infinity) - now) <= 1.5 * DAY;
    const due = this.pages().filter(p => p.kind !== "asks" && p.lines.some(l => dueSoon(l) && this.visible(l, here) && this.opens(l, present)));
    // Without the embedder the pages are not ordered by closeness, and the newest ones are put in front: a reply is never held up for it.
    const near = await this.pagesNear(query, 4, here).catch(e => { base.error = cut(e.message, 200); return this.newestPages(4, here); });
    const pages = [...due, ...near.filter(p => !due.some(d => d.id === p.id))].slice(0, 5);
    // No one page takes the whole room: a page grown long is cut to what holds, newest first.
    let budget = 2600; const shown = [], put = [];
    for (const p of pages) { const text = this.renderPage(p, { now, present, here, budget: Math.min(budget, 2000) }); if (!text || text.length > budget) continue; shown.push(text); put.push(p); budget -= text.length; }
    let passages = [];
    try {
      const q = [...((await this.vectors([cut(query, 1200)], "query")) ?? new Map()).values()];
      // A round about a private matter comes only when the present speaks of it: a private line resting on it opens, or the present shares two of its words.
      const privateLines = this.pages().flatMap(p => p.lines.filter(l => l.private));
      const speaks = r => privateLines.some(l => l.sources.some(id => r.events.includes(id)) && this.opens(l, present)) || speaksOf(`${r.said ?? ""} ${r.replied ?? ""}`, present);
      passages = this.recordNear(q, { here, view: seen, limit: 4, allow: r => !r.sensitive || speaks(r) }).map(r => ({ ...r, use: "context" }));
    } catch { /* without the index, the notebook alone */ }
    const notebook = shown.length ? `Your own notebook about this person (you wrote it from what they said; each line has the day it became so, and lines that are no longer so say when they ended):\n\n${shown.join("\n\n")}` : "";
    const text = [notebook, renderExperience([], passages)].filter(Boolean).join("\n\n");
    // What the reading was made from: taking back any of these messages takes the reading away (scrubTrace in log.mjs), as for a card's reading.
    const read = [...new Set([request.id, ...(recent ?? []).map(e => typeof e === "string" ? e : e.id), ...put.flatMap(p => p.lines.flatMap(l => l.sources)), ...passages.flatMap(r => r.events ?? [])])];
    return this.trace({ ...base, notebook: "read", read, inFront: asks.map(a => a.id), pages: put.map(p => p.id), shown: put.map(p => ({ id: p.id, title: p.title })), passages, text });
  }

  // --- Erasure: what the user takes back is gone from the notebook too ---------------
  // A line that rests on an erased message goes, and so does every kept version of the page that held it; an end that rests on one is undone
  // (the notebook is as if it had not been said). A page left with nothing is removed; a page whose title came from an erased message is named
  // again from the line it now begins with.
  forgetDerived(references) {
    super.forgetDerived(references);
    const gone = new Set(references), hit = text => references.some(id => text.includes(id));
    for (const p of this.pages()) {
      const versions = this.log.db.prepare("SELECT seq,data FROM page_history WHERE owner=? AND id=?").all(this.owner, p.id).filter(r => hit(r.data));
      if (!hit(JSON.stringify(p)) && !versions.length) continue;
      for (const row of versions) this.log.db.prepare("DELETE FROM page_history WHERE seq=?").run(row.seq);
      const lines = p.lines.filter(l => !l.sources.some(id => gone.has(id)))
        .map(l => l.ended?.sources?.some(id => gone.has(id)) ? (({ ended, ...rest }) => rest)(l) : l);
      if (!lines.length) { this.log.db.prepare("DELETE FROM page WHERE owner=? AND id=?").run(this.owner, p.id); continue; }
      const renamed = p.kind !== "asks" && p.titleFrom?.some(id => gone.has(id)) ? { title: cut(lines[0].text, 60), titleFrom: lines[0].sources } : {};
      this.savePage({ ...p, ...renamed, lines }, "after an erasure");
    }
  }

  // --- What the rest of the program asks of memory ----------------------------------
  /** Each line is shown as a memory where the program lists memories. */
  items({ closed = false } = {}) {
    return this.pages().flatMap(p => p.lines.map(l => this.lineItem(p, l))).filter(i => closed || i.status === "active");
  }
  lineItem(p, l) {
    return { id: `${p.id}#${l.n}`, page: p.title, pageId: p.id, line: l.n, text: l.text, kind: "understanding", status: this.holds(l) ? "active" : "retired",
      projectId: l.project ?? null, ...(l.confined ? { confined: true } : {}), ...(l.due ? { due: l.due } : {}), ...(l.until ? { until: l.until } : {}),
      ...(l.ended ? { endedAt: l.ended.at, endedBy: l.ended.sources ?? [] } : {}),
      ...(p.kind === "asks" ? { standing: true, concrete: l.when ?? "" } : {}), sensitive: l.private ? ["privacy"] : [], evidence: quotesOf(l),
      learnedAt: dateOf(l.from, 0), revision: p.version ?? 1 };
  }
  item(id) {
    const [pageId, n] = String(id ?? "").split("#"), p = pageId && this.page(pageId), l = p?.lines.find(x => x.n === Number(n));
    return l ? this.lineItem(p, l) : null;
  }
  /**
   * What a line rests on, word for word, and how the page around it changed. Asked for in a conversation (`here` given), a line that may not be
   * seen there is not known, nor is a private line the present message does not speak of; the person's own panel passes neither.
   */
  why(id, { here, present } = {}) {
    const item = this.item(id);
    if (!item) return null;
    const p = this.page(item.pageId), l = p.lines.find(x => x.n === item.line);
    if ((here !== undefined && !this.visible(l, here)) || !this.opens(l, present)) return null;
    const words = list => list.map(({ id: e, quote }) => { const ev = this.log.event(e); return { id: e, quote, role: ev?.role, at: iso(ev?.occurredAt ?? ev?.observedAt) }; });
    const history = this.log.db.prepare("SELECT at,data FROM page_history WHERE owner=? AND id=? ORDER BY seq").all(this.owner, p.id)
      .map(r => ({ at: iso(r.at), why: JSON.parse(r.data).why, line: JSON.parse(r.data).page.lines.find(x => x.n === l.n) })).filter(h => h.line)
      .filter((h, k, all) => k === 0 || JSON.stringify(h.line) !== JSON.stringify(all[k - 1].line)).map(h => ({ at: h.at, why: h.why, text: h.line.text, ended: h.line.ended?.at ?? null }));
    // The empty parts are what a panel built for 0.13 still reads (how a card's uses went, what it disputes, the scenes it answered to): nothing of that is kept now.
    return { item, supports: words(quotesOf(l)), against: l.ended ? words((l.ended.sources ?? []).map(id => ({ id, quote: l.ended.quote }))) : [], was: l.was ?? [], history,
      drawnFrom: [], usedBy: [], uses: [], outcomes: [], disputes: [], recall: { accessibility: 0, salience: 0, stats: {}, answersTo: [], staysOutOf: [] } };
  }

  // --- Bringing 0.13 memories in: each card becomes a dated line, with the words it rested on; no model is asked ---------------------
  // Each card is brought in once (a 0.13 backup restored later brings in only what is new). A card the person paused is left out: it was not
  // in use. A card the person kept to its project stays kept there. What 0.13 closed as no longer holding comes in as ended.
  adopt() {
    const key = `notebook-adopted-cards:${this.owner}`, cards = Asteme.prototype.items.call(this, { closed: true }).filter(i => (i.evidence ?? []).length);
    // A store marked adopted by an earlier build of 0.14 had every card it then held brought in.
    if (!this.log.state(key, null) && this.log.state(`notebook-adopted:${this.owner}`, false)) this.log.save(key, cards.map(i => i.id));
    const had = new Set(this.log.state(key, [])), fresh = cards.filter(i => !had.has(i.id));
    if (!fresh.length) { this.log.save(`notebook-adopted:${this.owner}`, true); return 0; }
    const titleOf = i => i.standing ? "asks" : cut(String(i.about || i.entities?.[0] || (i.kind === "concern" ? "plans and promises" : "notes")).trim(), 80);
    let count = 0;
    const db = this.log.db;
    db.exec("SAVEPOINT adopt");
    try {
      for (const i of fresh.sort((a, b) => (a.learnedAt ?? 0) - (b.learnedAt ?? 0))) {
        had.add(i.id);
        if (i.paused) continue;
        const ev = (i.evidence ?? []).map(e => ({ ...e, event: this.log.event(e.id) })).filter(e => e.event && !e.event.erased);
        if (!ev.length) continue;
        const title = titleOf(i), asks = title === "asks";
        let p = (asks ? this.page("asks") : null) ?? this.pages().find(x => x.title.toLowerCase() === title.toLowerCase())
          ?? { id: asks ? "asks" : randomUUID().slice(0, 8), title, kind: asks ? "asks" : "topic", lines: [], titleFrom: [ev[0].id] };
        const closed = !["active", "doubtful"].includes(i.status);
        const line = { n: nextN(p), text: cut(i.text, 400), ...(asks ? { when: cut(i.concrete ?? "", 200) } : {}), from: day(i.learnedAt ?? ev[0].event.occurredAt),
          ...(i.kind === "concern" && i.trigger?.at ? { due: day(Date.parse(i.trigger.at)) } : {}), ...(i.projectId ? { project: i.projectId } : {}),
          ...(i.projectId && i.confined === true ? { confined: true } : {}),
          sources: ev.map(e => e.id), quote: cut(String(ev[0].quote ?? ev[0].event.content), 300), quotes: ev.map(e => cut(String(e.quote ?? e.event.content), 300)),
          by: ev[0].event.role === "assistant" ? "assistant" : "user",
          ...(i.sensitive?.length ? { private: true } : {}), ...(closed ? { ended: { at: day(i.closedAt ?? i.updatedAt ?? this.log.now()), sources: [], quote: "", why: `${i.status} in 0.13` } } : {}) };
        this.savePage({ ...p, lines: [...p.lines, line] }, "brought in from 0.13");
        count++;
      }
      this.log.save(key, [...had]);
      this.log.save(`notebook-adopted:${this.owner}`, true);
      db.exec("RELEASE adopt");
    } catch (e) { db.exec("ROLLBACK TO adopt"); db.exec("RELEASE adopt"); throw e; }
    return count;
  }
  /** Looks on purpose: the lines of the pages (ended ones too) and the record, by words and by meaning. Walls and private conversations hold as in recall. */
  async seek(query, { here = null, limit = 8 } = {}) {
    const out = { lines: [], rounds: [], sources: [] };
    if (typeof query !== "string" || !query.trim()) return out;
    // What looking by words finds in the record keeps to the same walls: nothing from a line that is not to be seen here, nor from a conversation kept out of memory.
    const fenced = new Set(this.pages().flatMap(p => p.lines.filter(l => !this.visible(l, here)).flatMap(l => l.sources)));
    const open = e => !fenced.has(e.id) && !secret(e.content) && !this.quiet(e.sessionId, e.scope?.projectId) && !(e.scope?.projectId && e.scope.projectId !== here && this.walled(e.scope.projectId));
    out.sources = Asteme.prototype.searchAll.call(this, query, { item: () => false, event: open }).sources.slice(0, 8).map(e => ({ ...e, text: cut(e.text, 400) }));
    // A private line is found when what is looked for speaks of it, as it is put in front of a reply only then.
    const all = this.pages().flatMap(p => p.lines.filter(l => this.visible(l, here) && this.opens(l, query)).map(l => ({ p, l }))), keys = contentWords(query);
    const shape = ({ p, l }) => ({ id: `${p.id}#${l.n}`, page: p.title, text: cut(l.text, 400), status: this.holds(l) ? "active" : "ended", since: l.from, ...(l.until ? { until: l.until } : {}),
      ...(l.ended ? { endedAt: l.ended.at } : {}), ...(l.when ? { when: l.when } : {}), ...(l.due ? { due: l.due } : {}), quote: cut(l.quote, 200) });
    const words = all.map(x => ({ x, s: [...contentWords(`${x.p.title} ${x.l.text} ${x.l.quote}`)].filter(w => keys.has(w)).length })).filter(y => y.s).sort((a, b) => b.s - a.s).slice(0, 12).map(y => y.x);
    out.lines = words.map(shape);
    if (!this.embed) return out;
    try {
      const qv = [...(await this.vectors([cut(query, 1200)], "query")).values()];
      const texts = all.map(({ p, l }) => `${p.title}: ${l.text}`), vecs = all.length ? await this.vectors(texts, "passage") : new Map();
      const near = all.map((x, n) => ({ x, s: Math.max(...qv.map(v => cosine(v, vecs.get(texts[n]) ?? []))) })).sort((a, b) => b.s - a.s).slice(0, limit).map(y => y.x);
      const had = new Set(words);
      out.lines = [...words, ...near.filter(x => !had.has(x))].slice(0, 2 * limit).map(shape);
      const rounds = this.recordNear(qv, { here, limit });
      out.rounds = rounds.map(r => ({ id: r.id, on: iso(r.at)?.slice(0, 10), said: r.said, answered: r.replied || undefined, ...(r.sensitive ? { sensitive: true } : {}) }));
      // A record the rounds already carry is not given a second time, cut shorter.
      const carried = new Set(rounds.flatMap(r => r.events));
      out.sources = out.sources.filter(e => !carried.has(e.id));
    } catch { /* the embedder is not there: what the words found stands */ }
    return out;
  }

  // --- What the user asks in conversation: the assistant corrects or ends a line with the user's current message as its ground ---------
  // The same rules hold as for anything the notebook writes: the words quoted are in that message, and it must be no earlier than what the line
  // rests on. A standing ask may be ended this way too, since the message is the user's own. The line must be one that may be seen where the
  // user is speaking, and the words quoted must speak of it: a message about something else ("what do you know about me?") changes nothing.
  userAmend(id, { action, text, quote } = {}, request, { here } = {}) {
    const event = this.log.event(request), item = this.item(id);
    if (!event || event.role !== "user" || event.erased) throw Error("No current message from the user to act on");
    if (this.quiet(event.sessionId, event.scope?.projectId)) throw Error("This conversation is kept out of memory: nothing in it changes the notebook");
    const p = item && this.page(item.pageId), line = p?.lines.find(x => x.n === item.line);
    const where = here === undefined ? event.scope?.projectId ?? null : here;
    if (!line || !this.visible(line, where) || !this.opens(line, event.content)) throw Error("Unknown line");
    if (item.status !== "active") throw Error("Already ended");
    if (action !== "close" && (action !== "correct" || typeof text !== "string" || !text.trim())) throw Error("action is \"correct\" with the new text, or \"close\"");
    const words = typeof quote === "string" && quote.trim() ? flat(quote) : flat(event.content).slice(0, 200);
    // Speaking of it: the words share one with the line, its page, its situation, or (for a correction) the corrected line ("it is Kyoto").
    const about = contentWords(words), of = contentWords(`${line.text} ${line.when ?? ""} ${p.title} ${action === "correct" ? text : ""}`);
    if (![...of].some(w => about.has(w))) throw Error("Quote the user's own words that speak of this line; these do not, so nothing was changed");
    const edit = action === "close" ? { op: "end", page: item.pageId, line: item.line, at: day(event.occurredAt ?? event.observedAt), source: event.id, quote: words, why: "asked in conversation" }
      : { op: "fix", page: item.pageId, line: item.line, text, source: event.id, quote: words };
    const { applied, refused } = this.edit([edit], [event], "at the user's request in conversation");
    if (!applied.length) throw Error(refused[0]?.reason ?? "The change was not accepted");
    return action === "close" ? { closed: true, id } : { corrected: true, id };
  }

  /** A premise the replying model says a decision rests on: lines of the pages put in front of that reply, the asks in front of it, or rounds it was given. */
  premise(request, { text, items = [] }) {
    if (typeof text !== "string" || !text.trim()) throw Error("A short decision premise is required");
    const traces = this.traces(request), shown = new Set(traces.flatMap(t => [...(t.inFront ?? []), ...(t.passages ?? []).map(p => p.id),
      ...(t.pages ?? []).flatMap(id => (this.page(id)?.lines ?? []).map(l => `${id}#${l.n}`))]));
    if (items.some(id => !shown.has(id))) throw Error("Premise item was not shown");
    // What it rests on is named, so that taking back any of those messages takes the premise away too (scrubTrace in log.mjs).
    const read = [...new Set([request, ...items.flatMap(id => { const [pageId, n] = String(id).split("#"); return this.page(pageId)?.lines.find(l => l.n === Number(n))?.sources ?? []; }),
      ...traces.flatMap(t => (t.passages ?? []).filter(p => items.includes(p.id)).flatMap(p => p.events ?? []))])];
    return this.trace({ request, premise: cut(text, 500), used: items, declared: true, read });
  }

  /** What one reply had in front of it: the pages, the asks and the rounds, as they were put there, and the premises it declared. */
  explain(request) {
    const event = this.log.event(request);
    if (!event) return null;
    const events = this.log.events(event.scope, event.sessionId), at = events.findIndex(e => e.id === request);
    const reply = at >= 0 ? events.slice(at + 1).find(e => e.role === "assistant") : null, traces = this.traces(request);
    return {
      request: { id: request, text: event.content, at: iso(event.occurredAt ?? event.observedAt) },
      reply: reply ? { id: reply.id, text: cut(reply.content, 2000) } : null,
      readings: traces.filter(t => t.notebook === "read").map(t => ({ at: iso(t.at), pages: t.shown ?? [], inFront: t.inFront ?? [], private: t.private || undefined,
        record: (t.passages ?? []).map(p => ({ id: p.id, on: iso(p.at)?.slice(0, 10), said: p.said, replied: p.replied, ...(p.sensitive ? { sensitive: true } : {}) })), note: t.text, error: t.error })),
      premises: traces.filter(t => t.declared).map(t => ({ text: t.premise, items: t.used, at: iso(t.at) })),
    };
  }

  // --- What is counted: pages, lines, what ended, and what the code refused ------------------------------------------------------
  counts() {
    const pages = this.pages(), lines = pages.flatMap(p => p.lines), ended = lines.filter(l => l.ended).length;
    return { pages: pages.length, lines: lines.length, ended, passed: lines.filter(l => !l.ended && !this.holds(l)).length, active: lines.filter(l => this.holds(l)).length, asks: this.standingAsks({ here: null }).length,
      due: lines.filter(l => l.due && this.holds(l)).length, private: lines.filter(l => l.private).length, fixed: lines.filter(l => l.was?.length).length,
      versions: this.log.db.prepare("SELECT COUNT(*) AS n FROM page_history WHERE owner=?").get(this.owner).n };
  }
  /** Edits the code applied and the ones it refused, with the reasons, from what was written after conversations and while idle. */
  edits() {
    const applied = { add: 0, end: 0, fix: 0 }, refused = {};
    const count = report => {
      for (const a of report?.applied ?? []) applied[a.op] = (applied[a.op] ?? 0) + 1;
      for (const r of report?.refused ?? []) refused[r.reason] = (refused[r.reason] ?? 0) + 1;
    };
    for (const row of this.log.db.prepare("SELECT data FROM attention WHERE owner=? AND json_extract(data,'$.notebook') IN ('write','sleep') ORDER BY rowid").all(this.owner)) {
      const t = JSON.parse(row.data);
      count(t.report);
      for (const r of t.ran ?? []) count(r.report);
    }
    return { applied, refused };
  }
  diagnose(now = this.log.now()) {
    const unread = this.log.pending(this.identity, "experienced");
    const failing = this.log.db.prepare(`SELECT data FROM attention WHERE owner=? AND json_extract(data,'$.stage')='reflection' ORDER BY rowid DESC LIMIT 5`).all(this.owner)
      .map(r => JSON.parse(r.data)).filter(t => unread.some(u => u.id === t.request)).map(t => ({ request: t.request, at: t.at, error: t.error }));
    // Nothing waits on how a reply was received, so the part of the answer that was about outcomes is empty.
    return { at: now, notebook: this.counts(), outcomes: { deliveries: 0, assessed: 0, recorded: {}, waiting: [] },
      sleep: { last: this.lastSleep()?.at ?? null, queued: this.changed().length ? { pages: this.changed().length } : {}, failed: Object.keys(this.log.state(`notebook-dream-failed:${this.owner}`, {})).length, episodes: 0, standingOut: 0, signals: {}, idleBecause: [], idle: [] },
      reflection: { unread: unread.length, failing }, health: this.health(now) };
  }
  /** Changes whenever a page is written or put right: a note made from the pages is still the same while this is. */
  stamp() { const r = this.log.db.prepare("SELECT COUNT(*) AS n, COALESCE(MAX(seq),0) AS top FROM page_history WHERE owner=?").get(this.owner); return `${r.n}:${r.top}`; }
  lastSleep() { const at = this.log.state(`notebook-dreamt:${this.owner}`, 0); return at ? { at } : null; }

  // --- The notebook in an archive and in the diary ----------------------------------------------------------------------------------
  /** What was written, ended and fixed, day by day, read off the kept versions of the pages. */
  diaryTook(L) {
    const out = [], last = new Map();
    for (const row of this.log.db.prepare("SELECT id,at,data FROM page_history WHERE owner=? ORDER BY seq").all(this.owner)) {
      const { why, page } = JSON.parse(row.data), before = last.get(row.id) ?? new Map();
      last.set(row.id, new Map(page.lines.map(l => [l.n, l])));
      for (const l of page.lines) {
        const was = before.get(l.n), at = row.at, reason = L.reason?.[why] ?? why, title = page.title;
        if (!was) out.push({ at, fresh: true, text: `${title}: ${l.text}`, reason, closed: false });
        else if (l.ended && !was.ended) out.push({ at, fresh: false, text: `${title}: ${l.text}`, reason: l.ended.why || reason, closed: true });
        else if (l.text !== was.text) out.push({ at, fresh: false, text: `${title}: ${l.text}`, reason, closed: false });
      }
    }
    return out;
  }
  /**
   * What was written, ended and fixed, newest first, for the panel's activity: each change with the page, the words of the line, and what kind of
   * work it came from. Shown in a project (`here`), the lines that may not be seen there are left out; a private line's words and the words that
   * ended it are never shown here.
   */
  activity({ limit = 400, here } = {}) {
    const out = [], last = new Map();
    for (const row of this.log.db.prepare("SELECT id,at,data FROM page_history WHERE owner=? ORDER BY seq").all(this.owner)) {
      const { why, page } = JSON.parse(row.data), before = last.get(row.id) ?? new Map();
      last.set(row.id, new Map(page.lines.map(l => [l.n, l])));
      for (const l of page.lines) {
        if (here !== undefined && !this.visible(l, here)) continue;
        const was = before.get(l.n), id = `${page.id}#${l.n}`, base = { at: row.at, page: page.title, pageId: page.id, id, text: l.private ? "" : l.text, private: !!l.private, by: why };
        if (!was) out.push({ ...base, op: "add" });
        else if (l.ended && !was.ended) out.push({ ...base, op: "end", reason: l.private ? "" : l.ended.why || "" });
        else if (l.text !== was.text) out.push({ ...base, op: "fix", was: l.private ? "" : was.text });
      }
    }
    return out.reverse().slice(0, limit);
  }
  /** What it knows now: each page with its lines, and what no longer holds marked as such. */
  diaryKnows(L, oneLine) {
    return this.pages().flatMap(p => [`## ${p.title}`, "", ...p.lines.map(l => `- ${oneLine(l.text, 400)} (${l.from}${l.ended ? ` → ${l.ended.at}` : l.until ? ` → ${l.until}` : ""})${l.quote ? `\n  > ${oneLine(l.quote, 200)}` : ""}`), ""]);
  }
  /** The part of the developer report that is about memory itself. */
  notebookReport() { return { ...this.counts(), edits: this.edits() }; }
  /** A 0.13 archive brought in: the cards it brings that were never brought in come in as lines, as when such a store is opened. */
  importArchive(source) {
    const result = super.importArchive(source);
    this.adoptOnOpen();
    return result;
  }
  /** On opening a store: 0.13 cards not yet brought in are adopted (each once; no model is asked). Returns how many lines came in. */
  adoptOnOpen() {
    return Asteme.prototype.items.call(this, { closed: true }).some(i => (i.evidence ?? []).length) ? this.adopt() : 0;
  }
  // The 0.13 habits were earned from how replies were received, which no longer changes memory; what they were drawn from is in the notebook as lines.
  core() { return { ...super.core(), habits: {} }; }

  review() { return { unsure: [], stale: [], disputes: [] }; }
  outcomeCandidates() { return []; }
  async outcomes() { return { applied: [] }; }
}
