// What the panel's views are built from, without drawing them: the order of pages and lines, what a search finds, what a reply is said to have been given,
// what forgetting would erase, and that every word the panel asks for is in the copy (and every word in the copy is asked for).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { setLanguage } from "./format.mjs";
import { arrangeLines, byDay, findInNotebook, forgetPlan, gaveNothing, pagesOf, refusedWord, say, spanWord, wasShown, workWord } from "./words.mjs";
import { en } from "./copy.mjs";

const D = day => Date.parse(day);
const line = (pageId, n, text, extra = {}) => ({ id: `${pageId}#${n}`, pageId, page: pageId, line: n, text, status: "active", sensitive: [], evidence: [{ id: `e${pageId}${n}`, quote: text }], learnedAt: D("2026-01-0" + n), ...extra });
const items = [
  line("home", 1, "Lives in Fukuoka", { status: "retired", endedAt: "2026-02-04", learnedAt: D("2026-01-12") }),
  line("home", 2, "Lives in Osaka, near Tenma", { learnedAt: D("2026-02-04") }),
  line("work", 1, "Nurse at the city hospital", { learnedAt: D("2026-01-12") }),
  line("health", 1, "Takes thyroid medication", { sensitive: ["health"], learnedAt: D("2026-01-12") }),
  line("asks", 1, "Keep it under 30 minutes", { standing: true, learnedAt: D("2026-01-12") }),
];
const pages = [{ id: "home", title: "Where they live", at: D("2026-02-04") }, { id: "work", title: "Work", at: D("2026-02-14") }, { id: "health", title: "Health", at: D("2026-01-12") }, { id: "asks", title: "asks", standing: true, at: D("2026-01-12") }];

test("pages are listed the one changed last first, each with how many lines hold, how many have ended, and whether it is private", () => {
  const list = pagesOf(items, pages);
  assert.deepEqual(list.map(p => p.id), ["work", "home", "asks", "health"], "newest change first; the same day by title (\"asks\" is listed before \"Health\")");
  const home = list.find(p => p.id === "home");
  assert.deepEqual([home.holding, home.ended, home.private, home.standing], [1, 1, false, false]);
  assert.deepEqual([list.find(p => p.id === "health").private, list.find(p => p.id === "asks").standing], [true, true]);
  // A page the notebook does not list is still shown, from its lines.
  assert.deepEqual(pagesOf([line("new", 1, "x", { learnedAt: D("2026-03-01") })], []).map(p => [p.id, p.at]), [["new", D("2026-03-01")]]);
});

test("a page shows what holds first, the newest first, and then what is before, the most recently ended first", () => {
  const { held, before } = arrangeLines([
    line("p", 1, "old", { status: "retired", endedAt: "2026-02-01", learnedAt: D("2026-01-01") }),
    line("p", 2, "older", { status: "retired", endedAt: "2026-03-01", learnedAt: D("2026-01-02") }),
    line("p", 3, "now", { learnedAt: D("2026-02-01") }),
    line("p", 4, "newer", { learnedAt: D("2026-03-01") }),
    line("p", 5, "passed", { status: "retired", until: "2026-01-20", learnedAt: D("2026-01-03") }),
  ]);
  assert.deepEqual(held.map(l => l.text), ["newer", "now"]);
  assert.deepEqual(before.map(l => l.text), ["older", "old", "passed"]);
});

test("a search finds a page by its title and a line by its words, once, and marks a private line", () => {
  const list = pagesOf(items, pages);
  const home = findInNotebook(list, "where");
  assert.deepEqual([home.pages.map(p => p.id), home.lines.map(l => l.id)], [["home"], []], "the lines of a page found by its title are not listed again");
  const osaka = findInNotebook(list, "OSAKA");
  assert.deepEqual([osaka.pages.length, osaka.lines.map(l => l.id)], [0, ["home#2"]]);
  assert.deepEqual(findInNotebook(list, "thyroid").lines.map(l => [l.id, l.sensitive.length]), [["health#1", 1]]);
  assert.equal(findInNotebook(list, "  ").pages, list);
  assert.deepEqual(findInNotebook(list, "nothing like this"), { pages: [], lines: [] });
});

test("a reply is said to have been given nothing only when no page, no round and no standing ask was in front of it", () => {
  assert.equal(gaveNothing({ pages: [], passages: [], inFront: [] }), true);
  assert.equal(gaveNothing({}), true);
  assert.equal(gaveNothing({ pages: [{ id: "home", title: "Where they live", lines: [] }] }), false);
  assert.equal(gaveNothing({ passages: [{ id: "r" }] }), false);
  assert.equal(gaveNothing({ inFront: ["asks#1"] }), false);
  assert.equal(gaveNothing({ pages: [], error: "no" }), false, "a failed reading is not 'nothing matched'");
});

test("a private line is said to have been shown only if the note the reply was given had it; a line the note left out is not claimed", () => {
  const note = "## Health\n- Takes thyroid medication (since 2026-01-12)\n## Home\n- Lives in Osaka (since 2026-02-04)";
  assert.equal(wasShown({ text: "Takes thyroid medication", private: true }, { text: note }), true, "the present spoke of it, and the note had it");
  assert.equal(wasShown({ text: "Takes thyroid medication", private: true }, { text: "## Home\n- Lives in Osaka" }), false, "not brought up unasked");
  assert.equal(wasShown({ text: "", private: true }, { text: note }), false, "a line that was named and not read out");
  assert.equal(wasShown({ text: "Lives in Osaka" }, { text: note }), true);
  assert.equal(wasShown({ text: "Works at the museum" }, { text: note }), false, "kept to another project");
  assert.equal(wasShown({ text: "Takes thyroid medication", private: true }, {}), true, "no note recorded: the line was read as it stands");
});

test("forgetting is spelled out: the messages that go (whole, when they are known), the other lines that rest on them, and nothing else", () => {
  const shared = [{ id: "m1", quote: "We moved to Osaka" }, { id: "m2", quote: "near Tenma" }];
  const here = { ...line("home", 2, "Lives in Osaka", { evidence: [shared[0], shared[1], shared[0]] }) };
  const also = line("work", 2, "At the Osaka hospital", { evidence: [shared[0]] });
  const other = line("run", 1, "Runs on Sundays");
  const loaded = [{ id: "m1", role: "user", content: "We moved to Osaka for good, near Tenma.", occurredAt: D("2026-02-04") }, { id: "m2", role: "user", content: "It is near Tenma.", occurredAt: D("2026-02-05") }];
  const before = forgetPlan(here, [here, also, other]);
  assert.deepEqual(before.messages.map(m => [m.id, m.text, m.whole]), [["m1", "We moved to Osaka", false], ["m2", "near Tenma", false]], "before the messages are loaded, the words the line rests on stand in, once each");
  assert.deepEqual(before.also.map(l => l.id), ["work#2"]);
  const after = forgetPlan(here, [here, also, other], loaded);
  assert.deepEqual(after.messages.map(m => [m.id, m.text, m.role, m.whole]), [["m1", "We moved to Osaka for good, near Tenma.", "user", true], ["m2", "It is near Tenma.", "user", true]]);
  assert.deepEqual(forgetPlan(other, [here, also, other]).also, []);
});

test("the days of the notebook's work are grouped newest first, and what the work and its refusals were are said in plain words", () => {
  const at = (day, hour) => new Date(`${day}T${hour}:00`).getTime();
  const days = byDay([{ at: at("2026-02-14", "10"), op: "fix" }, { at: at("2026-02-14", "09"), op: "end" }, { at: at("2026-02-04", "09"), op: "add" }]);
  assert.deepEqual(days.map(d => [d.day, d.entries.length]), [["2026-02-14", 2], ["2026-02-04", 1]]);
  assert.deepEqual(byDay(undefined), []);
  const t = key => en[key] ?? key;
  assert.equal(workWord(t, "put right while idle"), "while idle");
  assert.equal(workWord(t, "written after a conversation"), "after a conversation");
  assert.equal(workWord(t, "something new"), "something new", "a kind of work the copy does not know is shown as it is");
  assert.equal(refusedWord(t, "the quote is not in the message"), "The words it quoted were not in that message.");
  assert.equal(refusedWord(t, "it rests on something said earlier than the line"), en.refused_order);
  assert.equal(refusedWord(t, "a reason from the future"), en.refused_other, "a refusal the copy does not know is said plainly, not in the code's words");
  assert.equal(say(t, "lineBefore", { from: "Jan 12", to: "Feb 4" }), "Jan 12 to Feb 4, no longer so");
  assert.equal(spanWord(t, { from: "2026-01-12", until: "2026-02-01" }, true).startsWith("since "), true);
  // Days are written in the panel's language once it is set (before that, in the system's): set here, whatever the machine's own language.
  setLanguage("en");
  assert.match(spanWord(t, { from: "2026-01-12", ended: "2026-02-04" }, false), /^Jan 1[12], 2026 to Feb [34], 2026, no longer so$/);
});

test("every word the panel and the companion page ask for is in the copy, and every word in the copy is asked for", () => {
  const read = dir => readdirSync(dir).filter(f => /\.(jsx|mjs|js)$/.test(f) && !/^copy|test/.test(f)).map(f => readFileSync(`${dir}/${f}`, "utf8"));
  const src = [...read(fileURLToPath(new URL("./", import.meta.url))), ...read(fileURLToPath(new URL("../brain/page/", import.meta.url))), readFileSync(new URL("../brain/server.mjs", import.meta.url), "utf8")].join("\n");
  const asked = new Set();
  for (const m of src.matchAll(/\b(?:t|say|hostT|count)\(\s*(?:t\s*,\s*)?([^()]*(?:\([^()]*\)[^()]*)*)\)/g)) for (const q of m[1].matchAll(/["']([A-Za-z][\w]*)["']/g)) if (/[A-Z_]/.test(q[1]) && !q[1].endsWith("_")) asked.add(q[1]);
  for (const m of src.matchAll(/\[\s*"(did\w+)",\s*"\w+"\s*\]/g)) asked.add(m[1]);
  const missing = [...asked].filter(k => !(k in en) && !/^[A-Z]/.test(k));
  assert.deepEqual(missing, [], "words asked for and not in the copy");
  const literal = new Set([...src.matchAll(/["'`]([A-Za-z_][\w-]*)["'`]/g)].map(m => m[1]));
  const prefixes = [...src.matchAll(/["'`]([A-Za-z_]+_)["'`]\s*\+|`([A-Za-z_]+_)\$\{/g)].map(m => m[1] ?? m[2]);
  const unused = Object.keys(en).filter(k => !literal.has(k) && !prefixes.some(p => k.startsWith(p)));
  // The host names its own notices by their key ("slept": the notebook was gone over); nothing in the panel spells them.
  assert.deepEqual(unused.filter(k => k !== "slept"), [], "words in the copy that nothing asks for");
});
