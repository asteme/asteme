// Plain words for what the notebook reports. The panel never shows a field
// name, an enum or a score: every value from the data is turned into a phrase
// here, and a value the copy does not know yet falls back to itself.
import { formatDay, labelFor } from "./format.mjs";

/** Copy with {placeholders}. The host's `t` is not asked to interpolate. */
export const say = (t, key, values = {}) => t(key).replace(/\{(\w+)\}/g, (_, name) => values[name] ?? "");

/** A line holds while nothing has ended it; the notebook says so in `status`. */
export const holds = line => line.status === "active";

/** The day a timestamp or an ISO day falls on, as the notebook writes it (2026-11-02), or "" when it is not a date. */
export const dayOf = value => {
  if (typeof value === "number") return Number.isFinite(value) && value > 0 ? new Date(value).toISOString().slice(0, 10) : "";
  return /^\d{4}-\d{2}-\d{2}/.test(String(value ?? "")) ? String(value).slice(0, 10) : "";
};

/** How many standing asks the notebook puts in front of a reply (the newest). */
export const FRONT_LIMIT = 24;
/**
 * What is said above the list of standing asks, true of this list: that each is in front of every reply only when each is; that only the newest
 * FRONT_LIMIT are when there are more; and that the ones marked are not in front when some are not.
 */
export function standingAsksLead(t, asks) {
  if ((asks ?? []).length > FRONT_LIMIT) return say(t, "standingAsksLeadOver", { n: FRONT_LIMIT });
  return t((asks ?? []).some(a => a.inFront !== true) ? "standingAsksLeadSome" : "standingAsksLead");
}

/**
 * A standing ask that is in front of every reply here. Only so many fit in front (the most recent come first); one that does not fit is still held to
 * but not in front. Whoever lists the lines says which it is (inFront): the panel does not guess.
 */
export const inFront = item => item.standing === true && item.inFront === true;
/** A standing ask that is not in front because nothing is, here: memory is off, the project is left out, or conversations are private by default. */
export const standingOff = item => item.standing === true && item.inFront !== true && item.frontOff === true;
/** A standing ask that did not fit in front. */
export const standingOver = item => item.standing === true && item.inFront !== true && item.frontOff !== true;
/** What to say of where a standing ask stands, or null for a line that is not one (or has ended). */
export const askFrontWord = (t, item) => !item.standing || !holds(item) ? null : t(inFront(item) ? "askInFront" : standingOff(item) ? "askOff" : "askOver");

/**
 * What the last reply was given, counted. A reply was given nothing when no page, no round of the record and no standing ask was put in front
 * of it (and it did not fail).
 */
export const gaveNothing = delivery => !(delivery.pages ?? []).length && !(delivery.passages ?? []).length && !(delivery.inFront ?? []).length && !delivery.error;

/** The lines of one page, the ones that hold first (newest first), then the ones that ended (the most recently ended first). */
export function arrangeLines(lines) {
  const held = lines.filter(holds).sort((a, b) => (b.learnedAt ?? 0) - (a.learnedAt ?? 0) || b.line - a.line);
  const before = lines.filter(l => !holds(l)).sort((a, b) => String(b.endedAt ?? b.until ?? "").localeCompare(String(a.endedAt ?? a.until ?? "")) || (b.learnedAt ?? 0) - (a.learnedAt ?? 0));
  return { held, before };
}

/**
 * The pages of a notebook as the panel lists them: the page changed last first, each with how many of its lines hold and how many have ended,
 * whether any is private, and whether it is the page of standing asks. `pages` is what the notebook says about its pages (title, when it last
 * changed); a page with no entry there is still listed, from its lines alone.
 */
export function pagesOf(items, pages = []) {
  const meta = new Map(pages.map(p => [p.id, p]));
  const by = new Map();
  for (const item of items) (by.get(item.pageId) ?? by.set(item.pageId, []).get(item.pageId)).push(item);
  return [...by.entries()].map(([id, lines]) => {
    const m = meta.get(id), newest = Math.max(0, ...lines.map(l => l.learnedAt ?? 0));
    return { id, title: m?.title ?? lines[0].page, standing: m?.standing ?? lines.some(l => l.standing), at: m?.at ?? newest, lines,
      holding: lines.filter(holds).length, ended: lines.filter(l => !holds(l)).length, private: lines.some(l => l.sensitive?.length > 0),
      due: lines.some(l => l.due && holds(l)) };
  }).sort((a, b) => b.at - a.at || a.title.localeCompare(b.title));
}

/**
 * A search over pages and lines. A page is found by its title; a line by its words (a line on a page that was found by its title is not listed twice).
 * What is asked of the panel is the person's own looking, so a private line is found as any other, and marked.
 */
export function findInNotebook(pages, query) {
  const needle = String(query ?? "").trim().toLowerCase();
  if (!needle) return { pages, lines: [] };
  const titled = pages.filter(p => p.title.toLowerCase().includes(needle));
  const lines = pages.flatMap(p => p.lines.filter(l => l.text.toLowerCase().includes(needle) && !titled.includes(p)));
  return { pages: titled, lines };
}

/**
 * What forgetting a line would erase. A line rests on messages; forgetting it erases those messages, and with them every other line that rests on any of
 * them. `events` are the messages as the notebook has them (from the "sources" action); where they are not known yet the quotes the line rests on stand
 * in, so the question can be asked before anything is loaded.
 */
export function forgetPlan(item, items, events = null) {
  const ids = [...new Set((item.evidence ?? []).map(e => e.id))];
  const known = new Map((events ?? []).map(e => [e.id, e]));
  const messages = ids.map(id => {
    const e = known.get(id), quote = (item.evidence ?? []).find(x => x.id === id);
    return { id, role: e?.role ?? quote?.role ?? null, at: e?.occurredAt ?? e?.observedAt ?? quote?.at ?? null, text: e?.content ?? quote?.quote ?? "", whole: !!e };
  });
  const mine = new Set(ids);
  const also = items.filter(other => other.id !== item.id && (other.evidence ?? []).some(e => mine.has(e.id)));
  // A line those messages ended is as if it had not been ended: it comes back as holding (forgetDerived in src/notebook.mjs).
  const gone = new Set([item.id, ...also.map(o => o.id)]);
  const back = items.filter(other => !gone.has(other.id) && (other.endedBy ?? []).some(id => mine.has(id)));
  return { messages, also, back };
}

// Reasons the notebook writes itself are fixed English sentences. Each has an entry in the copy under w_<its words>; one the copy does not know is shown as it is.
const KINDS = { "written after a conversation": "after", "put right while idle": "idle", "after an erasure": "erased", "brought in from 0.13": "brought",
  "at the user's request in conversation": "asked", "brought in from an archive": "archive" };
/** What kind of work a change in the notebook came from, in the reader's words. */
export const workWord = (t, by) => labelFor(t, "work_" + (KINDS[by] ?? by), by);

/** Why the code refused an edit, in the reader's words; the reasons are fixed sentences the notebook writes. */
const REFUSED = { "no such message": "refused_message", "the quote is not in the message": "refused_quote", "no text": "refused_empty", "no page": "refused_empty",
  "already there": "refused_there", "a standing ask is made only by the user's own words": "refused_ask", "no such line": "refused_line",
  "it rests on something said earlier than the line": "refused_order", "a standing ask is ended only by the user's own words": "refused_ask", "already ended": "refused_there",
  "unknown edit": "refused_empty", "the message was taken back": "refused_takenback", "what is said in a project that keeps to itself changes nothing outside it": "refused_wall",
  "a line from the user's words is changed only by the user's words": "refused_userwords" };
export const refusedWord = (t, reason) => labelFor(t, REFUSED[reason] ?? "refused_other", reason);

/** "1 line" / "5 lines": the number with its noun, from two copy keys that carry {n}. */
export const count = (t, one, many, n) => say(t, n === 1 ? one : many, { n });

/**
 * The span a line has been so, in one phrase: "since 2 Nov 2026", "since 2 Nov 2026, until 30 Nov 2026", or, once it no longer holds, "2 Nov 2026 to 9 Dec 2026".
 * `from` and `to` are days the notebook wrote; a line that has not ended and still holds has no `to`.
 */
export function spanWord(t, { from, until, ended }, holding) {
  const a = formatDay(typeof from === "number" ? dayOf(from) : from) ?? "", end = formatDay(ended ?? (holding ? null : until));
  if (!holding) return end ? say(t, "lineBefore", { from: a, to: end }) : say(t, "lineSince", { when: a });
  return until ? say(t, "lineSinceUntil", { when: a, until: formatDay(until) ?? until }) : say(t, "lineSince", { when: a });
}

/** The span of one line as the snapshot lists it (learnedAt is the day it was written, as a moment). */
export const spanOfItem = (t, item) => spanWord(t, { from: item.learnedAt, until: item.until, ended: item.endedAt }, holds(item));

/**
 * The lines of the note a reply was given, as the notebook wrote them ("- When <when>: <text> (<span>) [what you said]"): each with its words alone and
 * whether the note called it "no longer so". Matching whole lines, not pieces of the note, keeps a short line from being found inside a longer one.
 */
export function noteLines(text) {
  const out = [];
  for (const raw of String(text ?? "").split("\n")) {
    const m = /^(?:- |\d+\. )(.*)$/.exec(raw);
    if (!m) continue;
    let body = m[1].replace(/ \[what you said\]$/, "");
    const open = body.lastIndexOf(" (");
    const span = open >= 0 && body.endsWith(")") ? body.slice(open + 2, -1) : "";
    if (open >= 0 && body.endsWith(")")) body = body.slice(0, open);
    out.push({ body, over: /no longer so(;|$)/.test(span) });
  }
  return out;
}
const inNote = (line, note) => note.filter(n => n.body === line.text || (n.body.startsWith("When ") && n.body.endsWith(": " + line.text)));

/**
 * Whether one line of a page was in the note the reply was given. The page is recorded with its lines as they stand now, but the note is what the reply
 * was really given: a private line is shown only if the note had it (it is put in front only when the present speaks of it), and a line the note left out
 * (kept to another project) is not claimed.
 */
export function wasShown(line, delivery) {
  if (!delivery.text) return !line.private || !!line.text;
  if (!line.text) return false;
  return inNote(line, noteLines(delivery.text)).length > 0;
}

/**
 * Whether a line that ended did so only after the reply was given: it held then, and the page now says it ended. The note says how the line stood at the
 * reply ("no longer so" or not); without a note the day it ended is compared with the day of the reply (the same day is taken as before the reply).
 * Returns the day it ended, or null.
 */
export function endedSinceReply(line, delivery) {
  const ended = dayOf(line.ended);
  if (!ended) return null;
  if (delivery.text) {
    const seen = inNote(line, noteLines(delivery.text));
    if (seen.length) return seen.some(n => !n.over) ? ended : null;
  }
  const replied = dayOf(delivery.at);
  return replied && ended > replied ? ended : null;
}

/** The changes grouped by the day they were made (the reader's own day), newest first; `days` is newest first already. */
export function byDay(days) {
  const groups = [];
  for (const entry of days ?? []) {
    const day = new Date(entry.at).toLocaleDateString("sv-SE");
    const last = groups.at(-1);
    if (last?.day === day) last.entries.push(entry); else groups.push({ day, at: entry.at, entries: [entry] });
  }
  return groups;
}
