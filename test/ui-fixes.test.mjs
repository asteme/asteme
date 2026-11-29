// Page-side fixes of 0.14: what the companion says it will erase, what the last reply is said to have held, what the charter says of the asks in front,
// and the words of the panel and the companion page.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { openMind } from "../brain/mind.mjs";
import { pageWords } from "../brain/server.mjs";
import { en, ja, zh } from "../client/copy.mjs";
import { endedSinceReply, noteLines, say, standingAsksLead, wasShown } from "../client/words.mjs";
import { situationEmbedder } from "./helpers.mjs";

test("the companion's forget confirmation tells every message the line rests on (more than three), whole, and every other line that goes with them, and forgetting erases exactly those", async t => {
  const mind = openMind({ embed: situationEmbedder(), infer: async () => { throw Error("not asked"); } });
  t.after(() => mind.close());
  const scope = { userId: "local", agentId: "assistant", projectId: "asteme" };
  const hear = (session, text) => { mind.log.ingest(scope, session, [{ seq: 0, role: "user", kind: "user/message", content: text, occurredAt: mind.log.now() }]); return mind.log.events(scope, session)[0]; };
  const msgs = ["We moved to Osaka for good. The flat is near Tenma.", "Our flat is on the fifth floor", "The lift is slow", "We have lived here two years now", "The station is five minutes away", "The hospital where I work is close"].map((x, k) => hear("s" + k, x));
  const line = mind.core.edit([{ op: "add", page: "Home", text: "Lives near Tenma in Osaka", source: msgs[0].id, quote: "near Tenma" }], [msgs[0]], "test").applied[0];
  const id = `${line.page}#${line.line}`;
  // Each later message is another thing the line rests on (it is put right from it).
  for (const [k, q] of [[1, "fifth floor"], [2, "lift is slow"], [3, "two years"], [4, "five minutes"]])
    mind.core.edit([{ op: "fix", page: line.page, line: line.line, text: `Lives near Tenma in Osaka (${k})`, source: msgs[k].id, quote: q }], [msgs[k]], "test");
  const twin = mind.core.edit([{ op: "add", page: "Garden", text: "The flat is in Osaka", source: msgs[0].id, quote: "Osaka for good" }], [msgs[0]], "test").applied[0];
  const apart = mind.core.edit([{ op: "add", page: "Work", text: "Works at a hospital near home", source: msgs[5].id, quote: "hospital where I work" }], [msgs[5]], "test").applied[0];
  const ids = [...new Set(mind.core.item(id).evidence.map(e => e.id))];
  assert.equal(ids.length, 5, "the line rests on five messages");
  const m = mind.memory(id);
  assert.equal(m.sources.length, 5, "the count is the count that is erased, not three");
  assert.deepEqual(m.sources.map(s => s.id).sort(), [...ids].sort());
  assert.ok(m.sources.every(s => s.text && s.quote && s.role === "user"), "each message is told, whole");
  assert.equal(m.sources.find(s => s.id === msgs[0].id).text, msgs[0].content, "the whole message, not only the part the line rests on");
  assert.deepEqual(m.also.map(o => o.id), [`${twin.page}#${twin.line}`], "the line that rests on the same message goes too, and one resting on other messages stays");
  assert.equal(m.also.some(o => o.id === `${apart.page}#${apart.line}`), false);
  await mind.change(id, m.revision, "forget");
  for (const e of ids) assert.equal(mind.log.event(e)?.content ?? "", "", "every message that was told is gone");
  assert.equal(mind.log.event(msgs[5].id)?.content, msgs[5].content, "the message of the other line is kept");
});

test("the companion's first page is named in the person's language, and the page and the panel have words for what is new", async () => {
  const keys = ["brainBirthPage", "forgetAlsoOne", "forgetAlsoMany", "forgetConfirm", "brainForgetWarn", "brainForgetWarnOne"];
  for (const lang of ["en", "ja", "zh", "de", "es", "fr", "pt", "ru"]) assert.deepEqual(keys.filter(k => !pageWords(lang)[k]), [], lang);
  assert.notEqual(pageWords("ja").brainBirthPage, pageWords("en").brainBirthPage);
  const begin = await readFile(new URL("../brain/page/3-beginning.js", import.meta.url), "utf8");
  assert.match(begin, /firstPage: say\("brainBirthPage"\)/);
  const sheets = await readFile(new URL("../brain/page/5-sheets.js", import.meta.url), "utf8");
  assert.match(sheets, /cancel\.focus\(/, "focus goes to Cancel when the question opens");
  assert.doesNotMatch(sheets.slice(sheets.indexOf("const forget = ")), /sources\.slice|\.slice\(-3\)/);
});

test("a line is matched in the note as a whole line, not as a piece of another", () => {
  const note = "## Home\n- Lives in Osaka, near Tenma (since 2026-02-04)\n- When cooking: Likes it hot (since 2026-02-04) [what you said]\n## Work\n- Works (since 2026-01-01)";
  assert.deepEqual(noteLines(note).map(n => n.body), ["Lives in Osaka, near Tenma", "When cooking: Likes it hot", "Works"]);
  assert.equal(wasShown({ text: "Lives in Osaka" }, { text: note }), false, "a short line is not found inside a longer one");
  assert.equal(wasShown({ text: "Lives in Osaka, near Tenma" }, { text: note }), true);
  assert.equal(wasShown({ text: "Likes it hot" }, { text: note }), true, "a line with a situation is still that line");
  assert.equal(wasShown({ text: "Works" }, { text: note }), true);
  assert.equal(wasShown({ text: "Work" }, { text: note }), false);
});

test("a line that ended after the reply was given is drawn as it held then, with the day it ended since", () => {
  const note = "## Home\n- Lives in Fukuoka (since 2026-01-12)\n- Lived in Kobe (2026-01-01 to 2026-01-10, no longer so)";
  const delivery = { text: note, at: Date.parse("2026-02-01T10:00:00Z") };
  assert.equal(endedSinceReply({ text: "Lives in Fukuoka", ended: "2026-02-04" }, delivery), "2026-02-04", "held in the note, ended later");
  assert.equal(endedSinceReply({ text: "Lived in Kobe", ended: "2026-01-10" }, delivery), null, "already over in the note");
  assert.equal(endedSinceReply({ text: "Lives in Fukuoka", ended: null }, delivery), null, "never ended");
  assert.equal(endedSinceReply({ text: "x", ended: "2026-02-04" }, { at: Date.parse("2026-02-01T10:00:00Z") }), "2026-02-04", "without a note the days are compared");
  assert.equal(endedSinceReply({ text: "x", ended: "2026-01-20" }, { at: Date.parse("2026-02-01T10:00:00Z") }), null);
});

test("the charter says of the asks only what is true of them", () => {
  const t = k => en[k] ?? k;
  const ask = (inFront, n = 1) => ({ id: "asks#" + n, ask: "x", inFront });
  assert.equal(standingAsksLead(t, [ask(true), ask(true, 2)]), en.standingAsksLead);
  assert.equal(standingAsksLead(t, [ask(true), ask(false, 2)]), en.standingAsksLeadSome);
  assert.equal(standingAsksLead(t, []), en.standingAsksLead);
  const many = Array.from({ length: 30 }, (_, k) => ask(k < 24, k));
  assert.match(standingAsksLead(t, many), /newest 24 are in front/);
  assert.doesNotMatch(en.standingAsksLeadSome + en.standingAsksLeadOver, /Each is in front/);
});

test("Japanese copy says Asteme, says the pages were in front of the reply, and does not glue a particle to a foreign situation", () => {
  const caps = Object.entries(ja).filter(([, v]) => /ASTEME/.test(v)).map(([k]) => k);
  assert.deepEqual(caps, ["nav"], "the sidebar name is the plugin's; the copy says Asteme");
  assert.match(ja.pagesInFrontMany, /返事の前に/);
  assert.doesNotMatch(ja.pagesInFrontMany + ja.pagesInFrontOne, /開かれ/);
  assert.equal(say(k => ja[k], "askWhen", { when: "the user asks for a recipe" }), "場面: the user asks for a recipe");
  assert.equal(say(k => zh[k], "askWhen", { when: "the user asks for a recipe" }), "场景：the user asks for a recipe");
  assert.doesNotMatch(ja.forgetHint, /権利は「忘れる」ことだけ/);
});
