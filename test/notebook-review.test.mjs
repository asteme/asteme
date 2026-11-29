// What the 0.14 review found in the notebook, held: a private line opens only on its own matter; what is erased while a model writes is not
// written; numbers are never reused; the asks page is the asks page however it is spelled; a long page is cut, not dropped; 0.13 cards that were
// paused or kept to a project stay so; walls hold for the writer too; days are the person's own; a premise and a page title go with what they
// rest on; the embedder being down stops nothing; the user's own lines are changed only by the user; each source keeps its own words.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { Log } from "../src/log.mjs";
import { Notebook } from "../src/notebook.mjs";
import { scope, situationEmbedder, notebookWorld } from "./helpers.mjs";

const life = notebookWorld;
// A message said in another project, read into the notebook with the edits given.
const elsewhere = (w, project, text, session = `in-${project}`, role = "user") => {
  w.log.ingest({ ...scope, projectId: project }, session, [{ seq: w.log.events({ ...scope, projectId: project }, session).length, role, kind: `${role}/message`, content: text, occurredAt: w.now() }]);
  return w.log.events({ ...scope, projectId: project }, session).at(-1);
};
const endIn = (w, project, session = `in-${project}`) => w.log.ingest({ ...scope, projectId: project }, session, [{ seq: w.log.events({ ...scope, projectId: project }, session).length, role: "unknown", kind: "turn/end", content: "", occurredAt: w.now() }]);
const health = async w => {
  const said = w.say("My doctor says my blood pressure is too high, I have to cut salt and take pills daily.", "h"); w.end("h");
  await w.read([{ op: "add", page: "Health", text: "Blood pressure is too high; must cut salt; takes pills daily", private: "health", about: ["blood pressure"], source: said.id, quote: "blood pressure is too high" }]);
  return said;
};
const front = async (w, text, session = `q${Math.random()}`, recent = []) => { const asked = w.say(text, session); return (await w.core.prepare({ request: asked, recent: [...recent, asked] })).text; };

test("a private line opens only on its own matter: not on a shared word, not on what was said turns ago, and not on a Japanese pair of letters", async t => {
  const w = life(t);
  await health(w);
  w.tick(1);
  for (const unrelated of ["How do I cut a video in half?", "My manager says the budget is too high this quarter", "The pills in my game are too strong"])
    assert.doesNotMatch(await front(w, unrelated), /Blood pressure/, unrelated);
  assert.match(await front(w, "Is miso soup bad for my blood pressure?"), /Blood pressure is too high/);
  const earlier = w.say("Is miso soup bad for my blood pressure?", "later");
  assert.doesNotMatch(await front(w, "Write me a cover letter", "later", [earlier]), /Blood pressure/, "what was said turns ago does not keep it open");

  const ja = life(t);
  const said = ja.say("医者に血圧が高いと言われた。塩を減らさないと。", "j"); ja.end("j");
  await ja.read([{ op: "add", page: "健康", text: "血圧が高い（医者）。塩を減らす", private: "health", about: ["血圧"], source: said.id, quote: "血圧が高い" }]);
  ja.tick(1);
  assert.doesNotMatch(await front(ja, "予算が高くて困っています"), /血圧/);
  assert.match(await front(ja, "血圧の薬を変えた"), /血圧が高い/);

  // A private line written without the words of its matter opens on two of its own words, never on one.
  const bare = life(t);
  const m = bare.say("I owe my brother 2 million yen and the debt keeps me up at night.", "m"); bare.end("m");
  await bare.read([{ op: "add", page: "Money", text: "Owes brother 2 million yen; the debt weighs on them", private: "money", source: m.id, quote: "I owe my brother 2 million yen" }]);
  bare.tick(1);
  assert.doesNotMatch(await front(bare, "What should I get my brother for his birthday?"), /Owes brother/);
  assert.match(await front(bare, "How do I start paying back the debt to my brother?"), /Owes brother/);
});

test("a kind the writer names in its own word still makes a line private, and a private ask is in front only when its matter is spoken of", async t => {
  const w = life(t);
  const said = w.say("I was diagnosed with lupus last year.", "d"); w.end("d");
  await w.read([{ op: "add", page: "Health", text: "Has lupus (diagnosed last year)", private: "medical", about: ["lupus"], source: said.id, quote: "diagnosed with lupus" }]);
  assert.equal(w.core.pages()[0].lines[0].private, true);
  const ask = w.say("When I talk about my lupus, remind me to check with my rheumatologist.", "a"); w.end("a");
  await w.read([{ op: "add", page: "asks", when: "talking about lupus", text: "Remind them to check with the rheumatologist", private: "health", about: ["lupus"], source: ask.id, quote: "remind me to check with my rheumatologist" }]);
  const asks = present => w.core.standingAsks({ here: "p", present }).map(a => a.ask);
  assert.deepEqual(asks("What is a good pasta recipe?"), []);
  assert.deepEqual(asks("My lupus is flaring again"), ["Remind them to check with the rheumatologist"]);
});

test("a message taken back while the model is writing is not written from the copy it was given", async t => {
  const w = life(t);
  const said = w.say("I was diagnosed with lupus last year.", "d"); w.end("d");
  for (const turn of w.log.pending(scope, "experienced"))
    await w.core.reflect(turn, async () => { w.log.erase([said.id]); return { edits: [{ op: "add", page: "Health", text: "Has lupus", private: "health", source: said.id, quote: "diagnosed with lupus" }] }; });
  assert.deepEqual(w.core.pages(), []);
  assert.ok(!JSON.stringify(w.log.db.prepare("SELECT data FROM page_history").all()).includes("lupus"));
});

test("a line's number is never given again after an erasure, so ending one line ends only that line", async t => {
  const w = life(t);
  const a = w.say("I play tennis on Sundays.", "a"), b = w.say("I play the cello badly.", "b"), c = w.say("I run on Tuesdays.", "c"); w.end("a"); w.end("b"); w.end("c");
  await w.read(() => [{ op: "add", page: "Hobbies", text: "Plays tennis on Sundays", source: a.id, quote: "tennis on Sundays" },
    { op: "add", page: "Hobbies", text: "Plays the cello", source: b.id, quote: "the cello" }, { op: "add", page: "Hobbies", text: "Runs on Tuesdays", source: c.id, quote: "run on Tuesdays" }].filter(e => w.log.event(e.source)));
  w.log.erase([b.id]);
  w.tick(1);
  const d = w.say("I took up chess too.", "d"); w.end("d");
  const page = w.core.pages()[0];
  await w.read([{ op: "add", page: page.id, text: "Plays chess", source: d.id, quote: "took up chess" }]);
  assert.deepEqual(w.core.page(page.id).lines.map(l => l.n), [1, 3, 4]);
  w.tick(1);
  const stop = w.say("I stopped running on Tuesdays.", "e"); w.end("e");
  await w.read([{ op: "end", page: page.id, line: 3, source: stop.id, quote: "stopped running" }]);
  assert.deepEqual(w.core.page(page.id).lines.map(l => [l.text, !!l.ended]), [["Plays tennis on Sundays", false], ["Runs on Tuesdays", true], ["Plays chess", false]]);
});

test("the asks page is the asks page however the writer spells it, so the assistant's words never make an ask", async t => {
  const w = life(t);
  const ask = w.say("From now on, keep recipes under 30 minutes.", "a"); w.end("a");
  await w.read([{ op: "add", page: "asks", when: "recipes", text: "Keep recipes under 30 minutes", source: ask.id, quote: "keep recipes under 30 minutes" }]);
  const mine = w.say("I will always end replies with a joke.", "b", "assistant"); w.end("b");
  const report = w.core.edit([{ op: "add", page: "asks ", text: "End replies with a joke", source: mine.id, quote: "end replies with a joke" },
    { op: "add", page: "new: asks", text: "End replies with a joke", source: mine.id, quote: "end replies with a joke" },
    { op: "add", page: "ASKS", text: "End replies with a joke", source: mine.id, quote: "end replies with a joke" }], [mine], "test");
  assert.deepEqual(report.refused.map(r => r.reason), Array(3).fill("a standing ask is made only by the user's own words"));
  assert.deepEqual(w.core.standingAsks({ here: "p" }).map(a => a.ask), ["Keep recipes under 30 minutes"]);
});

test("a page grown long is cut to what holds, newest first, instead of being left out of the note", async t => {
  const w = life(t);
  const edits = [];
  for (let k = 1; k <= 40; k++) { const said = w.say(`I tried the climbing gym number ${k} downtown and it was great fun for the whole afternoon.`, `c${k}`); w.end(`c${k}`); edits.push({ op: "add", page: "Climbing", text: `Tried climbing gym number ${k} downtown; enjoyed it a lot, spent the whole afternoon there`, source: said.id, quote: `gym number ${k} downtown` }); }
  await w.read(edits);
  w.tick(1);
  const text = await front(w, "Which climbing gym should I go to this weekend?");
  assert.match(text, /## Climbing/);
  assert.match(text, /number 40 downtown/, "the newest lines are there");
  assert.doesNotMatch(text, /number 1 downtown/, "the oldest are left out");
  assert.match(text, /older lines of this page left out/);
});

test("0.13 cards: one the person paused stays out, one kept to its project stays there, and a backup restored after the first opening comes in", async t => {
  const w = life(t);
  const { Asteme } = await import("../src/core.mjs");
  const old = new Asteme({ log: w.log, identity: scope, embed: situationEmbedder() });
  const jazz = w.say("I love jazz.", "j"), secret = w.say("Project Falcon is secret, never mention it outside this project.", "f"), home = w.say("We moved to Osaka last month.", "o");
  const put = (said, text, quote) => ({ op: "put", kind: "understanding", certainty: "explicit", reason: "Stated", text, concrete: text, general: text, tested: "Stated", hypothesis: "None", about: text.split(" ")[0], entities: [], evidence: [{ id: said.id, quote }] });
  old.apply([put(jazz, "Likes jazz", "love jazz"), put(secret, "Falcon is secret", "Project Falcon is secret")], [jazz, secret]);
  const byText = text => old.items({ closed: true }).find(i => i.text === text);
  const pause = byText("Likes jazz"), confine = byText("Falcon is secret");
  w.log.db.prepare("UPDATE experience SET data=? WHERE id=?").run(JSON.stringify({ ...JSON.parse(w.log.db.prepare("SELECT data FROM experience WHERE id=?").get(pause.id).data), paused: true }), pause.id);
  w.log.db.prepare("UPDATE experience SET data=? WHERE id=?").run(JSON.stringify({ ...JSON.parse(w.log.db.prepare("SELECT data FROM experience WHERE id=?").get(confine.id).data), confined: true }), confine.id);
  assert.equal(w.core.adoptOnOpen(), 1, "the paused card is left out");
  assert.deepEqual(w.core.items().map(i => i.text), ["Falcon is secret"]);
  const line = w.core.pages()[0].lines[0];
  assert.equal(line.confined, true);
  assert.equal(w.core.visible(line, "other"), false, "kept to its project, though the project has no wall");
  assert.equal(w.core.visible(line, "p"), true);

  // A 0.13 backup brought in after the notebook already has pages: what it adds comes in, once.
  const archive = JSON.parse(JSON.stringify(w.core.exportArchive()));
  const log2 = new Log(":memory:", () => w.now()); t.after(() => log2.close());
  const other = new Notebook({ log: log2, identity: scope, embed: situationEmbedder() });
  const own = log2.ingest(scope, "x", [{ seq: 0, role: "user", kind: "user/message", content: "I work at a bakery.", occurredAt: w.now() }]);
  await other.reflect(log2.pending(scope, "experienced")[0] ?? { key: "k", end: 0, events: [] }, async () => ({ edits: [] }));
  const bakery = log2.events(scope, "x")[0];
  other.edit([{ op: "add", page: "Work", text: "Works at a bakery", source: bakery.id, quote: "work at a bakery" }], [bakery], "test");
  void own;
  other.importArchive(archive);
  assert.deepEqual(other.items().map(i => i.text).sort(), ["Falcon is secret", "Works at a bakery"]);
  other.importArchive(archive);
  assert.equal(other.items().length, 2, "not twice");
  void home;
});

test("walls hold for the writer: another project's walled lines are not shown to it, and a walled project's words change nothing outside it", async t => {
  const w = life(t);
  const secret = elsewhere(w, "w", "The Kestrel Lane warehouse surprise for my sister is on the 9th."); endIn(w, "w");
  await w.read([{ op: "add", page: "Surprise", text: "Plans a surprise for sister at Kestrel Lane warehouse", source: secret.id, quote: "Kestrel Lane warehouse surprise" }]);
  assert.equal(w.core.pages()[0].lines[0].project, "w");
  w.core.setWall("w", true);
  w.tick(1);
  const plain = w.say("My sister likes surprises and warehouses.", "s"); w.end("s");
  let prompt = "";
  for (const turn of w.log.pending(scope, "experienced")) await w.core.reflect(turn, async (_, text) => { prompt += text; return { edits: [] }; });
  assert.doesNotMatch(prompt, /Kestrel/, "the writer of project p does not see project w's walled line");

  const home = w.say("We live in Osaka.", "o"); w.end("o");
  await w.read([{ op: "add", page: "Where they live", text: "Lives in Osaka", source: home.id, quote: "live in Osaka" }]);
  w.tick(1);
  const there = elsewhere(w, "w", "Actually we live in Kestrel Lane now, Osaka is over."); endIn(w, "w");
  const page = w.core.pages().find(p => p.title === "Where they live");
  const report = w.core.edit([{ op: "fix", page: page.id, line: 1, text: "Lives in Kestrel Lane", source: there.id, quote: "we live in Kestrel Lane now" }], [there], "test");
  assert.deepEqual(report.refused.map(r => r.reason), ["what is said in a project that keeps to itself changes nothing outside it"]);
  void plain;
});

test("days are the person's own: a message at 8pm UTC is the next day in Tokyo; a day the model writes loosely is not taken", async t => {
  const w = life(t);
  const said = w.say("I am in Tokyo until March 5.", "t"); w.end("t");
  await w.read([{ op: "add", page: "Travel", text: "In Tokyo", until: "March 5", due: "2026-02-30", source: said.id, quote: "in Tokyo until March 5" }]);
  const line = w.core.pages()[0].lines[0];
  assert.equal(line.until, undefined, "\"March 5\" is not a day");
  assert.equal(line.due, undefined, "30 February is not a day");
  const script = `
    import { notebookWorld } from ${JSON.stringify(new URL("./helpers.mjs", import.meta.url).href)};
    const w = notebookWorld(null); w.tick(0.46);
    const said = w.say("Starting at the new job tomorrow."); w.end();
    await w.read([{ op: "add", page: "Work", text: "New job", source: said.id, quote: "new job" }]);
    console.log(w.core.pages()[0].lines[0].from);`;
  const run = tz => execFileSync(process.execPath, ["--no-warnings", "--input-type=module", "-e", script], { env: { ...process.env, TZ: tz }, cwd: fileURLToPath(new URL("..", import.meta.url)) }).toString().trim();
  assert.equal(run("UTC"), "2026-01-12");
  assert.equal(run("Asia/Tokyo"), "2026-01-13");
});

test("an end on a later day than the message is not an end yet: the line holds through the day before", async t => {
  const w = life(t);
  const home = w.say("We live in Osaka.", "o"); w.end("o");
  await w.read([{ op: "add", page: "Where they live", text: "Lives in Osaka", source: home.id, quote: "live in Osaka" }]);
  w.tick(1);
  const moving = w.say("We move out of Osaka on the 30th.", "m"); w.end("m");
  const page = w.core.pages()[0];
  await w.read([{ op: "end", page: page.id, line: 1, at: "2026-01-30", source: moving.id, quote: "move out of Osaka on the 30th" }]);
  const line = w.core.page(page.id).lines[0];
  assert.equal(line.ended, undefined);
  assert.equal(line.until, "2026-01-29");
  assert.equal(w.core.holds(line, Date.parse("2026-01-29T12:00:00Z")), true);
  assert.equal(w.core.holds(line, Date.parse("2026-01-30T12:00:00Z")), false);
});

test("what the user said of their own life is changed only by their words; each source of a line keeps the words quoted from it", async t => {
  const w = life(t);
  const home = w.say("I live in Osaka.", "o"); w.end("o");
  await w.read([{ op: "add", page: "Where they live", text: "Lives in Osaka", source: home.id, quote: "live in Osaka" }]);
  w.tick(1);
  const reply = w.say("Since you live in Tokyo, try Yanaka.", "r", "assistant"); w.end("r");
  const page = w.core.pages()[0];
  const report = w.core.edit([{ op: "fix", page: page.id, line: 1, text: "Lives in Tokyo", source: reply.id, quote: "you live in Tokyo" }], [reply], "test");
  assert.deepEqual(report.refused.map(r => r.reason), ["a line from the user's words is changed only by the user's words"]);
  const fix = w.say("Sorry, I meant the Tenma part of Osaka, by the river.", "f"); w.end("f");
  await w.read([{ op: "fix", page: page.id, line: 1, text: "Lives in Tenma, Osaka, by the river", source: fix.id, quote: "Tenma part of Osaka, by the river" }]);
  const id = `${page.id}#1`;
  assert.deepEqual(w.core.item(id).evidence.map(e => e.quote), ["live in Osaka", "Tenma part of Osaka, by the river"]);
  assert.deepEqual(w.core.why(id).supports.map(s => s.quote), ["live in Osaka", "Tenma part of Osaka, by the river"]);
  // The quote is matched as a person reads it: another width or case of the same words is the same words; two Latin letters are not a ground.
  const said = w.say("I work at ＡＣＭＥ in Umeda.", "w"); w.end("w");
  await w.read([{ op: "add", page: "Work", text: "Works at Acme", source: said.id, quote: "work at acme" }, { op: "add", page: "Work", text: "Says no", source: said.id, quote: "in" }]);
  assert.deepEqual(w.core.pages().find(p => p.title === "Work").lines.map(l => l.text), ["Works at Acme"]);
});

test("a premise and a page title go with the message they rest on", async t => {
  const w = life(t);
  const moved = w.say("We moved to Fukuoka, near Tenjin.", "m"), later = w.say("Our cat is called Mochi.", "c"); w.end("m"); w.end("c");
  await w.read([{ op: "add", page: "Fukuoka life", text: "Lives in Fukuoka near Tenjin", source: moved.id, quote: "moved to Fukuoka" }]);
  const page = w.core.pages()[0];
  await w.read([]);
  w.core.edit([{ op: "add", page: page.id, text: "Has a cat called Mochi", source: later.id, quote: "cat is called Mochi" }], [later], "test");
  w.tick(1);
  const asked = w.say("Where should we go this weekend?", "q");
  const trace = await w.core.prepare({ request: asked, recent: [asked] });
  assert.ok(trace.pages.includes(page.id));
  w.core.premise(asked.id, { text: "They live in Fukuoka near Tenjin", items: [`${page.id}#1`] });
  w.log.erase([moved.id]);
  assert.deepEqual(w.core.explain(asked.id).premises, [], "the premise went with its message");
  const after = w.core.page(page.id);
  assert.equal(after.title, "Has a cat called Mochi", "the title came from the erased message, so the page is named again");
  assert.ok(!JSON.stringify(w.log.db.prepare("SELECT data FROM page_history").all()).includes("Fukuoka life"));
});

test("with the embedder down, the writer still writes and going over the pages still goes on", async t => {
  const broken = Object.assign(async () => { throw Error("embedder down"); }, { model: "broken" });
  const w = life(t, { embed: broken });
  const said = w.say("I work at a bakery in Kobe.", "b"); w.end("b");
  await w.read([{ op: "add", page: "Work", text: "Works at a bakery in Kobe", source: said.id, quote: "work at a bakery in Kobe" }]);
  assert.deepEqual(w.core.items().map(i => i.text), ["Works at a bakery in Kobe"]);
  const result = await w.core.sleep({ infer: async () => ({ edits: [] }) });
  assert.equal(result.ran.length, 1);
  assert.equal(result.ran[0].error, undefined);
});

test("a page that could not be gone over stays due, and one written while it was being gone over is gone over again", async t => {
  const w = life(t);
  const said = w.say("I work at a bakery in Kobe.", "b"); w.end("b");
  await w.read([{ op: "add", page: "Work", text: "Works at a bakery in Kobe", source: said.id, quote: "work at a bakery in Kobe" }]);
  await w.core.sleep({ infer: async () => { throw Error("model down"); } });
  assert.equal(w.core.changed().length, 1, "still due after a failure");
  const more = w.say("I also bake on Sundays at the market.", "m"); w.end("m");
  const page = w.core.pages()[0];
  await w.core.sleep({ infer: async () => { w.core.edit([{ op: "add", page: page.id, text: "Bakes on Sundays at the market", source: more.id, quote: "bake on Sundays" }], [more], "test"); return { edits: [] }; } });
  assert.equal(w.core.changed().length, 1, "written to meanwhile: due again");
  await w.core.sleep({ infer: async () => ({ edits: [] }) });
  assert.equal(w.core.changed().length, 0);
});

test("in a conversation, a line another project keeps to itself is not known, and words about something else change nothing", async t => {
  const w = life(t);
  const ask = elsewhere(w, "w", "From now on, in this project, answer in French."); endIn(w, "w");
  await w.read([{ op: "add", page: "asks", when: "always", text: "Answer in French", source: ask.id, quote: "answer in French" }]);
  w.core.setWall("w", true);
  w.tick(1);
  const here = w.say("What do you know about me?", "s");
  assert.equal(w.core.why("asks#1", { here: "p" }), null);
  assert.throws(() => w.core.userAmend("asks#1", { action: "close" }, here.id), /Unknown line/);
  const home = w.say("We live in Osaka.", "o"); w.end("o");
  await w.read([{ op: "add", page: "Where they live", text: "Lives in Osaka", source: home.id, quote: "live in Osaka" }]);
  w.tick(1);
  const generic = w.say("Can you summarise this article for me?", "g");
  const id = `${w.core.pages().find(p => p.title === "Where they live").id}#1`;
  assert.throws(() => w.core.userAmend(id, { action: "close" }, generic.id), /speak of this line/);
  assert.equal(w.core.item(id).status, "active");
});

test("activity shown in a project leaves out what another project keeps to itself, and never shows why a private line ended", async t => {
  const w = life(t);
  const secret = elsewhere(w, "w", "The surprise for my sister is at the Kestrel Lane warehouse."); endIn(w, "w");
  await w.read([{ op: "add", page: "Surprise", text: "Surprise for sister at Kestrel Lane", source: secret.id, quote: "Kestrel Lane warehouse" }]);
  w.core.setWall("w", true);
  const sick = w.say("I take insulin every morning.", "h"); w.end("h");
  await w.read([{ op: "add", page: "Health", text: "Takes insulin every morning", private: "health", about: ["insulin"], source: sick.id, quote: "take insulin every morning" }]);
  w.tick(1);
  const stop = w.say("My doctor took me off insulin.", "h2"); w.end("h2");
  const page = w.core.pages().find(p => p.title === "Health");
  await w.read([{ op: "end", page: page.id, line: 1, source: stop.id, quote: "took me off insulin", why: "stopped insulin per doctor" }]);
  const seen = JSON.stringify(w.core.activity({ here: "p" }));
  assert.doesNotMatch(seen, /Kestrel|Surprise/);
  assert.doesNotMatch(seen, /insulin/);
  assert.match(JSON.stringify(w.core.activity({ here: "w" })), /Kestrel/);
});

test("a copy made for a developer holds no private line's words, nor the messages it rests on", async t => {
  const w = life(t);
  await health(w);
  const evidence = JSON.stringify(w.core.exportEvidence());
  assert.doesNotMatch(evidence, /blood pressure/i);
  assert.match(evidence, /\(private\)/);
});

test("an archive's page is merged line by line: nothing this store has is lost, and what it lacks comes in", async t => {
  const a = life(t), b = life(t);
  const askA = a.say("From now on, answer in French.", "a"); a.end("a");
  await a.read([{ op: "add", page: "asks", when: "always", text: "Answer in French", source: askA.id, quote: "answer in French" }]);
  const askB = b.say("From now on, keep it short.", "a"); b.end("a");
  const askC = b.say("From now on, use metric units.", "c"); b.end("c");
  await b.read(() => [{ op: "add", page: "asks", when: "always", text: "Keep it short", source: askB.id, quote: "keep it short" }, { op: "add", page: "asks", when: "always", text: "Use metric units", source: askC.id, quote: "use metric units" }].filter(e => b.log.event(e.source)));
  assert.ok(b.core.page("asks").version > a.core.page("asks").version);
  a.core.importArchive(JSON.parse(JSON.stringify(b.core.exportArchive())));
  assert.deepEqual(a.core.page("asks").lines.map(l => [l.n, l.text]), [[1, "Answer in French"], [2, "Keep it short"], [3, "Use metric units"]]);
});

test("two identities in one store each keep their own asks page", async t => {
  const w = life(t);
  const other = new Notebook({ log: w.log, identity: { ...scope, userId: "u2" }, embed: situationEmbedder() });
  const ask = w.say("From now on, answer in French.", "a"); w.end("a");
  await w.read([{ op: "add", page: "asks", when: "always", text: "Answer in French", source: ask.id, quote: "answer in French" }]);
  w.log.ingest({ ...scope, userId: "u2" }, "z", [{ seq: 0, role: "user", kind: "user/message", content: "From now on, answer in Spanish.", occurredAt: w.now() }]);
  const said = w.log.events({ ...scope, userId: "u2" }, "z")[0];
  other.edit([{ op: "add", page: "asks", when: "always", text: "Answer in Spanish", source: said.id, quote: "answer in Spanish" }], [said], "test");
  assert.deepEqual(w.core.page("asks").lines.map(l => l.text), ["Answer in French"]);
  assert.deepEqual(other.page("asks").lines.map(l => l.text), ["Answer in Spanish"]);
});

test("a private Japanese line written without the words of its matter opens on 血圧, not on が高 or 高く, and its round of the record likewise", async t => {
  const w = life(t);
  const said = w.say("最近、血圧が高くて薬を飲んでいます。", "j"); w.end("j");
  await w.read([{ op: "add", page: "健康", text: "血圧が高く、薬を飲んでいる", private: "health", source: said.id, quote: "血圧が高くて" }]);
  await w.core.indexRecord();
  w.tick(1);
  assert.doesNotMatch(await front(w, "予算が高くて困っています"), /血圧/);
  assert.doesNotMatch(await front(w, "今日の夕食は何がいいですか？"), /血圧/);
  assert.match(await front(w, "血圧に良い食事を教えて"), /血圧が高く/);
});

test("what the writer was shown around a line is not taken into it, and a correction that changes nothing is not a correction", async t => {
  const w = life(t);
  const said = w.say("来月から大阪の天六に引っ越すことになった。", "m"); w.end("m");
  await w.read([{ op: "add", page: "暮らし", text: "1. 来月から大阪の天六に引っ越す予定。 (since 2026-01-12; matters on 2026-02-01) [what you said]", source: said.id, quote: "大阪の天六に引っ越す" }]);
  const page = w.core.pages()[0];
  assert.equal(page.lines[0].text, "来月から大阪の天六に引っ越す予定。");
  w.tick(1);
  const again = w.say("そう、天六やで。", "n"); w.end("n");
  await w.read([{ op: "fix", page: page.id, line: 1, text: "来月から大阪の天六に引っ越す予定。 (since 2026-01-12; matters on 2026-02-01)", source: again.id, quote: "天六やで" }]);
  const line = w.core.page(page.id).lines[0];
  assert.equal(line.text, "来月から大阪の天六に引っ越す予定。");
  assert.equal(line.was, undefined, "nothing was corrected");
});

test("a page cut to fit keeps what the person said before what Asteme told them", async t => {
  const w = life(t);
  const back = w.say("Back running again! Just an easy 5k today, the ankle felt fine.", "b"); w.end("b");
  const edits = [{ op: "add", page: "Running", text: "Back running: an easy 5k, the ankle felt fine", source: back.id, quote: "Back running again" }];
  for (let k = 1; k <= 30; k++) { w.say(`Any running tip for today?`, `a${k}`); const said = w.say(`Here is tip number ${k}: keep the easy runs truly easy and build the week slowly, adding a day before adding distance.`, `a${k}`, "assistant"); w.end(`a${k}`); edits.push({ op: "add", page: "Running", text: `I gave tip number ${k}: keep easy runs easy and build slowly, a day before distance`, source: said.id, quote: `tip number ${k}` }); }
  await w.read(edits);
  w.tick(1);
  const text = await front(w, "Make me a running plan for this week.");
  assert.match(text, /Back running: an easy 5k/);
  assert.match(text, /left out/);
});
