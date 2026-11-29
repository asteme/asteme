// The 0.14 prototype: a notebook Asteme writes and puts right itself (src/notebook.mjs). What the code holds it to, whatever a model writes:
// every line quotes what it rests on; what has changed is ended, not deleted, and only by something said later; a standing ask is made and
// ended only by the user's own words; nothing waits for a person to settle it.
import test from "node:test";
import assert from "node:assert/strict";
import { Log } from "../src/log.mjs";
import { Notebook } from "../src/notebook.mjs";
import { scope, situationEmbedder, notebookWorld } from "./helpers.mjs";

const life = notebookWorld;

test("a line is written only with the words it rests on, and what has changed is ended by what was said later, never deleted", async t => {
  const w = life(t);
  const moved = w.say("I just moved to Fukuoka for work, near Tenjin."); w.end();
  await w.read([{ op: "add", page: "Where they live", text: "Lives in Fukuoka, near Tenjin", source: moved.id, quote: "moved to Fukuoka" },
    { op: "add", page: "Where they live", text: "Lives in Kyoto", source: moved.id, quote: "moved to Kyoto" }]);
  let p = w.core.pages()[0];
  assert.deepEqual(p.lines.map(l => [l.text, l.from]), [["Lives in Fukuoka, near Tenjin", "2026-01-12"]], "a line whose quote is not in the message is not written");

  w.tick(150);
  const back = w.say("Settled back in Osaka, the new place is in Tenma.", "s2"); w.end("s2");
  await w.read([{ op: "end", page: p.id, line: 1, at: "2026-06-11", source: back.id, quote: "back in Osaka", why: "moved" },
    { op: "add", page: p.id, text: "Lives in Osaka, Tenma", source: back.id, quote: "the new place is in Tenma" }]);
  p = w.core.page(p.id);
  assert.deepEqual(p.lines.map(l => [l.text, !!l.ended, l.ended?.at ?? null]), [["Lives in Fukuoka, near Tenjin", true, "2026-06-11"], ["Lives in Osaka, Tenma", false, null]]);
  assert.match(w.core.renderPage(p), /Fukuoka, near Tenjin \(2026-01-12 to 2026-06-11, no longer so\)\n- Lives in Osaka, Tenma \(since 2026-06-11\)/);
  assert.ok(w.log.db.prepare("SELECT COUNT(*) AS n FROM page_history").get().n >= 3, "every version is kept");

  // Something said before a line cannot end it.
  const reopened = w.core.edit([{ op: "end", page: p.id, line: 2, source: moved.id, quote: "moved to Fukuoka" }], [moved], "test");
  assert.deepEqual(reopened.refused.map(r => r.reason), ["it rests on something said earlier than the line"]);
  assert.deepEqual(w.core.review(), { unsure: [], stale: [], disputes: [] }, "nothing waits for a person");
});

test("a standing ask is made and ended only by the user's own words; a temporary state passes by itself", async t => {
  const w = life(t);
  const ask = w.say("From now on, whenever I ask for recipes, keep them under 30 minutes.");
  const mine = w.say("Sure, I will keep recipes under 30 minutes from now on.", "s", "assistant"); w.end();
  await w.read([{ op: "add", page: "asks", when: "the user asks for a recipe", text: "Keep it under 30 minutes", source: ask.id, quote: "keep them under 30 minutes" },
    { op: "add", page: "asks", when: "always", text: "Answer in French", source: mine.id, quote: "I will keep recipes" }]);
  assert.deepEqual(w.core.standingAsks().map(a => [a.when, a.ask]), [["the user asks for a recipe", "Keep it under 30 minutes"]]);
  assert.equal(w.core.items().filter(i => w.core.isStanding(i)).length, 1);

  w.tick(3);
  const trip = w.say("I'm in Tokyo this week for a conference, back on Friday.", "t"); w.end("t");
  await w.read([{ op: "add", page: "Travel", text: "In Tokyo for a conference", until: "2026-01-16", source: trip.id, quote: "in Tokyo this week" }]);
  const travel = w.core.pages().find(p => p.title === "Travel");
  assert.equal(w.core.holds(travel.lines[0]), true);
  w.tick(10);
  assert.equal(w.core.holds(travel.lines[0]), false, "past its day it no longer holds, with nobody ending it");

  w.tick(90);
  const done = w.say("You don't need to keep recipes short anymore.", "u");
  const said = w.say("Got it.", "u", "assistant"); w.end("u");
  const asks = w.core.page("asks");
  assert.deepEqual(w.core.edit([{ op: "end", page: "asks", line: 1, source: said.id, quote: "Got it" }], [said], "test").refused.map(r => r.reason), ["a standing ask is ended only by the user's own words"]);
  await w.read([{ op: "end", page: "asks", line: asks.lines[0].n, source: done.id, quote: "don't need to keep recipes short anymore", why: "the user ended it" }]);
  assert.deepEqual(w.core.standingAsks(), []);
});

test("before a reply, the nearest pages are put in front whole and dated, with no model call; a private conversation is not read", async t => {
  const w = life(t);
  const moved = w.say("We moved to Osaka last month, the commute to the office is short now."); w.end();
  await w.read([{ op: "add", page: "Where they live", text: "Lives in Osaka", source: moved.id, quote: "moved to Osaka" }]);
  w.tick(2);
  const asked = w.say("Any ideas for a weekend near where I live? I love the city.", "q");
  let calls = 0;
  const trace = await w.core.prepare({ request: asked, recent: [asked], infer: async () => { calls++; return {}; } });
  assert.equal(calls, 0);
  assert.match(trace.text, /^Your own notebook about this person[^\n]*\n\n## Where they live\n- Lives in Osaka \(since 2026-01-12\)/);

  w.core.setQuiet("hidden", true);
  w.say("My salary is going down next year, keep it between us.", "hidden"); w.end("hidden");
  let read = 0;
  for (const turn of w.log.pending(scope, "experienced")) await w.core.reflect(turn, async () => { read++; return { edits: [] }; });
  assert.equal(read, 0, "a private conversation is passed over, not read");
});

test("what the user erases is gone from the notebook and from every kept version of it; a private matter is not brought up unasked", async t => {
  const w = life(t);
  const moved = w.say("I just moved to Fukuoka for work, near Tenjin."); w.end();
  await w.read([{ op: "add", page: "Where they live", text: "Lives in Fukuoka", source: moved.id, quote: "moved to Fukuoka" }]);
  w.tick(150);
  const back = w.say("Settled back in Osaka, in Tenma.", "b"); w.end("b");
  const p = w.core.pages()[0];
  await w.read([{ op: "end", page: p.id, line: 1, source: back.id, quote: "back in Osaka" }, { op: "add", page: p.id, text: "Lives in Osaka, Tenma", source: back.id, quote: "Settled back in Osaka" }]);
  w.log.erase([back.id]);
  const after = w.core.page(p.id);
  assert.deepEqual(after.lines.map(l => [l.text, !!l.ended]), [["Lives in Fukuoka", false]], "as if it had not been said");
  const kept = w.log.db.prepare("SELECT data FROM page_history").all().map(r => r.data).join("\n");
  assert.ok(!kept.includes(back.id) && !kept.includes("Tenma"), "no kept version holds the erased words");

  w.tick(1);
  const health = w.say("My doctor says my blood pressure is too high, I have to cut salt.", "h"); w.end("h");
  await w.read([{ op: "add", page: "Health", text: "Blood pressure is too high; has to cut salt (doctor)", private: "health", source: health.id, quote: "blood pressure is too high" }]);
  assert.equal(w.core.page(w.core.pages().find(x => x.title === "Health").id).lines[0].private, true);
  w.tick(1);
  const plain = w.say("What should I cook for dinner tonight?", "q");
  const shown = await w.core.prepare({ request: plain, recent: [plain] });
  assert.doesNotMatch(shown.text, /blood pressure/, "not brought up unasked");
  const raised = w.say("Is miso soup bad for my blood pressure?", "q2");
  assert.match((await w.core.prepare({ request: raised, recent: [raised] })).text, /Blood pressure is too high/, "brought up when they speak of it");
});

test("what was said in a project that keeps to itself stays there; a promise comes to mind on its day", async t => {
  const w = life(t);
  const said = w.say("The launch codename is Bluebird, keep it inside this repo."); w.end();
  await w.read([{ op: "add", page: "Work", text: "The launch codename is Bluebird", source: said.id, quote: "codename is Bluebird" }]);
  const line = w.core.pages()[0].lines[0];
  assert.equal(line.project, "p");
  w.core.setWall("p", true);
  assert.equal(w.core.visible(line, "other"), false);
  assert.equal(w.core.visible(line, "p"), true);
  w.core.setWall("p", false);

  w.tick(1);
  const promise = w.say("Remind me on 2026-01-20 to send the contract to Mira.", "c"); w.end("c");
  await w.read([{ op: "add", page: "Plans and promises", text: "Send the contract to Mira", due: "2026-01-20", source: promise.id, quote: "send the contract to Mira" }]);
  w.tick(7);
  const onTheDay = w.say("Good morning!", "q2");
  const note = (await w.core.prepare({ request: onTheDay, recent: [onTheDay] })).text;
  assert.match(note, /^Your own notebook[^\n]*\n\n## Plans and promises\n- Send the contract to Mira \(since 2026-01-13; matters on 2026-01-20\)/, "on its day it comes first, though nothing said calls it");
});

test("0.13 memories come in as dated lines with their words, and each line can say what it rests on", async t => {
  const w = life(t);
  const moved = w.say("We moved to Osaka last month."); w.end();
  const ask = w.say("From now on, whenever I ask for a recipe, keep it under 30 minutes.", "a"); w.end("a");
  // Cards as 0.13 wrote them, straight into its table.
  const { Asteme } = await import("../src/core.mjs");
  const old = new Asteme({ log: w.log, identity: scope, embed: situationEmbedder() });
  old.apply([{ op: "put", kind: "understanding", certainty: "explicit", reason: "Stated", text: "Lives in Osaka", concrete: "Where they live", general: "Home",
    tested: "Stated", hypothesis: "None", about: "home", entities: [], evidence: [{ id: moved.id, quote: "moved to Osaka" }] }], [moved]);
  old.apply([{ op: "put", kind: "understanding", certainty: "explicit", standing: true, reason: "Asked", text: "Keep recipes under 30 minutes", concrete: "The user asks for a recipe",
    general: "Cooking", tested: "Stated", hypothesis: "None", about: "cooking", entities: [], evidence: [{ id: ask.id, quote: "keep it under 30 minutes" }] }], [ask]);
  assert.equal(w.core.adopt(), 2);
  assert.equal(w.core.adopt(), 0, "once");
  assert.deepEqual(w.core.standingAsks().map(a => [a.when, a.ask]), [["The user asks for a recipe", "Keep recipes under 30 minutes"]]);
  const home = w.core.items().find(i => i.text === "Lives in Osaka");
  assert.equal(home.page, "home");
  const why = w.core.why(home.id);
  assert.deepEqual(why.supports.map(s => [s.id, s.quote, s.role]), [[moved.id, "moved to Osaka", "user"]]);
  assert.equal(why.history[0].why, "brought in from 0.13");
});

test("the assistant can end or correct a line at the user's request, with the current message as its ground; time order still holds", async t => {
  const w = life(t);
  const moved = w.say("We moved to Osaka last month."); w.end();
  await w.read([{ op: "add", page: "Where they live", text: "Lives in Osaka", source: moved.id, quote: "moved to Osaka" }]);
  const [id] = w.core.items().map(i => i.id);
  w.tick(3);
  const fix = w.say("Actually it is Kyoto, please correct that.", "f");
  assert.deepEqual(w.core.userAmend(id, { action: "correct", text: "Lives in Kyoto" }, fix.id), { corrected: true, id });
  assert.equal(w.core.item(id).text, "Lives in Kyoto");
  assert.deepEqual(w.core.why(id).was.map(x => x.text), ["Lives in Osaka"]);
  const gone = w.say("Forget that I live anywhere, drop it.", "g");
  assert.deepEqual(w.core.userAmend(id, { action: "close" }, gone.id), { closed: true, id });
  assert.equal(w.core.item(id).status, "retired");
  assert.throws(() => w.core.userAmend(id, { action: "close" }, gone.id), /Already ended/);
  assert.throws(() => w.core.userAmend(id, { action: "close" }, "nope"), /No current message/);
  // Only the user's own message can be the ground.
  const reply = w.say("Done.", "g", "assistant");
  assert.throws(() => w.core.userAmend(id, { action: "close" }, reply.id), /No current message from the user/);
});

test("a premise may rest on lines of pages shown in that reply, asks in front of it, or rounds given; nothing else", async t => {
  const w = life(t);
  const moved = w.say("We moved to Osaka last month."); const ask = w.say("From now on, keep recipes under 30 minutes.", "a"); w.end(); w.end("a");
  await w.read([{ op: "add", page: "Where they live", text: "Lives in Osaka", source: moved.id, quote: "moved to Osaka" },
    { op: "add", page: "asks", when: "recipes", text: "Keep recipes under 30 minutes", source: ask.id, quote: "keep recipes under 30 minutes" }]);
  w.tick(1);
  const asked = w.say("Where could I go for the weekend near where we live?", "q");
  const trace = await w.core.prepare({ request: asked, recent: [asked] });
  assert.ok(trace.pages.length === 1 && trace.inFront.length === 1);
  const line = w.core.items().find(i => i.text === "Lives in Osaka").id;
  assert.equal(w.core.premise(asked.id, { text: "They live in Osaka", items: [line, trace.inFront[0]] }).declared, true);
  assert.throws(() => w.core.premise(asked.id, { text: "x", items: ["nothing#9"] }), /was not shown/);
  assert.equal(w.core.explain(asked.id).readings[0].pages[0].title, "Where they live");
  assert.equal(w.core.explain(asked.id).premises.length, 1);
});

test("looking on purpose reaches lines (ended ones too) and the record; a wall and a private conversation keep their lines and words out", async t => {
  const w = life(t);
  const first = w.say("We lived in Fukuoka, near Tenjin."); w.end();
  await w.read([{ op: "add", page: "Where they live", text: "Lives in Fukuoka", source: first.id, quote: "lived in Fukuoka" }]);
  w.tick(30);
  const next = w.say("Now we are in Osaka for good.", "b"); w.end("b");
  const page = w.core.pages()[0];
  await w.read([{ op: "end", page: page.id, line: 1, source: next.id, quote: "in Osaka for good" }]);
  const found = await w.core.seek("Fukuoka", { here: "p" });
  assert.deepEqual(found.lines.map(l => [l.text, l.status]), [["Lives in Fukuoka", "ended"]]);
  assert.ok(found.sources.length + found.rounds.length > 0, "the words as said are reachable too");
  w.core.setWall("p", true);
  assert.deepEqual((await w.core.seek("Fukuoka", { here: "elsewhere" })).lines, [], "a walled project's lines are not given elsewhere");
  assert.deepEqual((await w.core.seek("Fukuoka", { here: "elsewhere" })).sources, [], "nor the words they rest on");
});

test("a store with 0.13 cards and no pages is brought in once on opening; a store with pages is left alone", async t => {
  const w = life(t);
  const moved = w.say("We moved to Osaka last month."); w.end();
  const { Asteme } = await import("../src/core.mjs");
  assert.equal(w.core.adoptOnOpen(), 0, "nothing to bring in");
  new Asteme({ log: w.log, identity: scope, embed: situationEmbedder() }).apply([{ op: "put", kind: "understanding", certainty: "explicit", reason: "Stated", text: "Lives in Osaka", concrete: "Where they live", general: "Home",
    tested: "Stated", hypothesis: "None", about: "home", entities: [], evidence: [{ id: moved.id, quote: "moved to Osaka" }] }], [moved]);
  assert.equal(w.core.adoptOnOpen(), 1);
  assert.equal(w.core.adoptOnOpen(), 0);
  assert.deepEqual(w.core.items().map(i => i.text), ["Lives in Osaka"]);
});

test("pages, their versions and their lines travel in an archive and come back as they were; what was forgotten stays forgotten", async t => {
  const w = life(t);
  const moved = w.say("I just moved to Fukuoka for work."); const other = w.say("My sister Mira lives in Kobe.", "o"); w.end(); w.end("o");
  await w.read([{ op: "add", page: "Where they live", text: "Lives in Fukuoka", source: moved.id, quote: "moved to Fukuoka" },
    { op: "add", page: "Family", text: "Sister Mira lives in Kobe", source: other.id, quote: "Mira lives in Kobe" }]);
  const archive = JSON.parse(JSON.stringify(w.core.exportArchive()));
  assert.ok(archive.counts.page === 2 && archive.counts.page_history >= 2);

  const log2 = new Log(":memory:", () => w.now()); t.after(() => log2.close());
  const copy = new Notebook({ log: log2, identity: scope, embed: situationEmbedder() });
  const result = copy.importArchive(archive);
  assert.equal(result.added.page, 2);
  assert.deepEqual(copy.pages().map(p => [p.title, p.lines.map(l => l.text)]), w.core.pages().map(p => [p.title, p.lines.map(l => l.text)]));
  assert.equal(copy.importArchive(archive).added.page, 0, "safe to run twice");
  assert.equal(log2.db.prepare("SELECT COUNT(*) AS n FROM page_history").get().n, archive.counts.page_history, "versions are not doubled");

  // What was forgotten here is not brought back by an older copy.
  w.log.erase([other.id]);
  assert.deepEqual(w.core.pages().map(p => p.title), ["Where they live"]);
  w.core.importArchive(archive);
  assert.deepEqual(w.core.pages().map(p => p.title), ["Where they live"], "the forgotten line did not return");
  assert.ok(!JSON.stringify(w.log.db.prepare("SELECT data FROM page_history").all()).includes("Mira"));
});

test("the diary tells what was written, ended and fixed day by day; the report counts pages, lines and refused edits with their reasons", async t => {
  const w = life(t);
  const moved = w.say("We moved to Osaka last month."); w.end();
  await w.read([{ op: "add", page: "Where they live", text: "Lives in Osaka", source: moved.id, quote: "moved to Osaka" },
    { op: "add", page: "Where they live", text: "Lives in Kyoto", source: moved.id, quote: "moved to Kyoto" }]);
  w.tick(40);
  const back = w.say("Back in Fukuoka now.", "b"); w.end("b");
  const p = w.core.pages()[0];
  await w.read([{ op: "end", page: p.id, line: 1, at: "2026-02-20", source: back.id, quote: "Back in Fukuoka", why: "moved" }]);
  const files = w.core.diary({ timeZone: "UTC" }), month = files.find(f => f.name === "2026-01.md").text, knows = files.find(f => f.name === "memories.md").text;
  assert.match(month, /### What it took from the day\n\n- Remembered: Where they live: Lives in Osaka/);
  assert.match(files.find(f => f.name === "2026-02.md").text, /- Set aside: Where they live: Lives in Osaka \(moved\)/);
  assert.match(knows, /## Where they live\n\n- Lives in Osaka \(2026-01-12 → 2026-02-20\)\n  > moved to Osaka/);
  const { data, markdown } = w.core.report();
  assert.deepEqual([data.notebook.pages, data.notebook.lines, data.notebook.ended, data.notebook.edits.applied.add, data.notebook.edits.applied.end], [1, 1, 1, 1, 1]);
  assert.deepEqual(data.notebook.edits.refused, { "the quote is not in the message": 1 });
  assert.match(markdown, /## The notebook\n\n- 1 pages, 1 lines: 0 hold, 1 ended/);
  assert.match(markdown, /edits the code refused, by reason: {"the quote is not in the message":1}/);
  assert.doesNotMatch(markdown, /deliveries|memories by certainty/, "no card statistics");
});

test("going over the pages keeps what did not fit in a round due for the next one", async t => {
  const w = life(t);
  const a = w.say("We moved to Osaka last month."); const b = w.say("My sister Mira lives in Kobe.", "o"); w.end(); w.end("o");
  await w.read([{ op: "add", page: "Home", text: "Lives in Osaka", source: a.id, quote: "moved to Osaka" }, { op: "add", page: "Family", text: "Sister Mira lives in Kobe", source: b.id, quote: "Mira lives in Kobe" }]);
  w.tick(1);
  assert.equal(await w.core.sleepDue(), true);
  const first = await w.core.sleep({ infer: async () => ({ edits: [] }), budget: 1 });
  assert.deepEqual([first.ran.length, first.left], [1, 1]);
  assert.equal(await w.core.sleepDue(), true, "the other page is still due");
  const second = await w.core.sleep({ infer: async () => ({ edits: [] }), budget: 1 });
  assert.deepEqual([second.ran.length, second.left], [1, 0]);
  assert.equal(await w.core.sleepDue(), false);
});
