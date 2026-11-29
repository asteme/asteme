// The panel's RPC surface, driven against the core without DeepSeek Harness.
// plugin/settings.mjs imports nothing from the host, so a small stand-in for
// the host object is enough to check what the panel reads and what it can do.
import test from "node:test";
import assert from "node:assert/strict";
import { operations } from "../plugin/settings.mjs";
import { personaPrompt } from "../plugin/prompt.mjs";
import { scope, notebookWorld } from "./helpers.mjs";
import { story } from "../sandbox/story.mjs";

// A notebook with a few weeks in it: where they live (the old city ended), an ask kept in front, a plan on a day, and a reply that was given the pages.
async function panel(t) {
  const w = notebookWorld(t);
  const fukuoka = w.say("We lived in Fukuoka, near Tenjin."); w.end();
  const ask = w.say("From now on, whenever I ask for a recipe, keep it under 30 minutes.", "a"); w.end("a");
  await w.read([{ op: "add", page: "Where they live", text: "Lives in Fukuoka", source: fukuoka.id, quote: "lived in Fukuoka" },
    { op: "add", page: "asks", when: "the user asks for a recipe", text: "Keep it under 30 minutes", source: ask.id, quote: "keep it under 30 minutes" }]);
  w.tick(40);
  const osaka = w.say("We moved to Osaka for good, near Tenma.", "b"); w.end("b");
  const page = w.core.pages().find(p => p.title === "Where they live");
  await w.read([{ op: "end", page: page.id, line: 1, source: osaka.id, quote: "moved to Osaka for good", why: "moved" },
    { op: "add", page: page.id, text: "Lives in Osaka, near Tenma", source: osaka.id, quote: "near Tenma" }]);
  w.tick(1);
  const asked = w.say("Any weekend ideas near where I live?", "c");
  const trace = await w.core.prepare({ request: asked, recent: [asked] });
  const host = {
    ctx: { llm: { listProviders: () => [{ id: "example", name: "Example" }], listModels: async () => [{ id: "small", name: "Small" }] } },
    log: w.log, core: w.core, identity: scope, stage: "experienced",
    config: { enabled: true, learningProvider: "", learningModel: "" },
    settings() { const { enabled, learningProvider, learningModel } = this.config; return { enabled, learningProvider, learningModel }; },
    notice: "", lastError: "", retryAt: 0, retries: new Map(), background: null, run: p => p, drain: async () => {},
  };
  return { ...w, request: operations(host), host, page, asked, trace, fukuoka, osaka, ask };
}

test("the snapshot carries what the panel shows: each line with its page, the last reply's pages and asks, the charter, and nothing waiting for the person", async t => {
  const { request, page, asked, trace } = await panel(t);
  const s = await request("snapshot", { projectId: "p" });
  const items = s.memory.state.items;
  assert.deepEqual(items.map(i => [i.page, i.text, i.status]).sort(), [["Where they live", "Lives in Fukuoka", "retired"], ["Where they live", "Lives in Osaka, near Tenma", "active"], ["asks", "Keep it under 30 minutes", "active"]]);
  assert.equal(items.find(i => i.standing).inFront, true, "an ask is in front of replies here");
  const delivery = s.memory.delivery;
  assert.deepEqual([delivery.request, delivery.asked, delivery.pages.map(p => p.title), delivery.inFront], [asked.id, "Any weekend ideas near where I live?", ["Where they live"], ["asks#1"]]);
  assert.deepEqual(delivery.pages[0].lines.map(l => [l.text, l.ended]), [["Lives in Fukuoka", "2026-02-21"], ["Lives in Osaka, near Tenma", null]]);
  assert.equal(delivery.text, trace.text);
  assert.deepEqual(s.review, { unsure: [], stale: [], disputes: [] }, "nothing is asked of the person");
  assert.deepEqual([s.learning.notebook.pages, s.learning.notebook.lines, s.learning.notebook.ended], [2, 3, 1]);
  assert.deepEqual(s.learning.edits.applied, { add: 3, end: 1, fix: 0 });
  assert.equal(s.charter.isDefault, true);
  assert.match(s.prompt, /^You are the user's companion[^\n]*\nPurpose: Help this person/);
  assert.match(s.prompt, /Standing asks\.[^\n]*\n- When: the user asks for a recipe/);
  assert.deepEqual(s.models, [{ provider: "example", id: "small", label: "Small — Example" }]);
  assert.equal(s.learning.sleep.queued.length, 2, "pages not yet gone over are due");
  assert.equal(page.title, "Where they live");
});

test("the snapshot lists the pages the one changed last first, each line with the words that ended it and the conversation it was said in, what the notebook did day by day, and the asks in front", async t => {
  const { request, page } = await panel(t);
  const s = await request("snapshot", { projectId: "p" });
  assert.deepEqual(s.memory.pages.map(p => [p.title, p.standing]), [["Where they live", false], ["asks", true]], "every page of the project is listed");
  assert.ok(s.memory.pages[0].at >= s.memory.pages[1].at, "the page changed last comes first");
  assert.equal(s.memory.pages[0].title, "Where they live", "it changed after the ask was written");
  const old = s.memory.state.items.find(i => i.id === `${page.id}#1`), now = s.memory.state.items.find(i => i.id === `${page.id}#2`);
  assert.deepEqual([old.ended.quote, old.ended.why, old.ended.at, old.endedAt], ["moved to Osaka for good", "moved", "2026-02-21", "2026-02-21"]);
  assert.deepEqual([old.evidence[0].session, old.evidence[0].role, now.evidence[0].session], ["s", "user", "b"], "which conversation each line was said in");
  assert.equal(now.ended, undefined, "a line that holds has nothing that ended it");
  assert.deepEqual(s.memory.asks.map(a => [a.id, a.ask, a.when, a.inFront]), [["asks#1", "Keep it under 30 minutes", "the user asks for a recipe", true]]);
  // The day-by-day: newest first, each change with what kind of work it came from.
  assert.deepEqual(s.learning.days.map(d => [d.op, d.page, d.by]).slice(0, 2), [["add", "Where they live", "written after a conversation"], ["end", "Where they live", "written after a conversation"]]);
  assert.deepEqual(s.learning.days.map(d => d.text).sort(), ["Keep it under 30 minutes", "Lives in Fukuoka", "Lives in Osaka, near Tenma", "Lives in Fukuoka"].sort());
  assert.ok(s.learning.days.every((d, n, all) => !n || all[n - 1].at >= d.at), "newest first");
});

test("a private line is not written out in the day-by-day, and a line put right keeps what it said before", async t => {
  const { core, say, end, read } = notebookWorld(t);
  const e = say("I take medication for my blood pressure every morning, and I live in Kyoto."); end();
  await read([{ op: "add", page: "Health", text: "Takes blood pressure medication", source: e.id, quote: "medication for my blood pressure", private: ["health"] },
    { op: "add", page: "Where they live", text: "Lives in Kyoto", source: e.id, quote: "I live in Kyoto" }]);
  const home = core.pages().find(p => p.title === "Where they live");
  const more = say("Actually it is Uji, just outside Kyoto.", "b"); end("b");
  await read([{ op: "fix", page: home.id, line: 1, text: "Lives in Uji, just outside Kyoto", source: more.id, quote: "it is Uji" }]);
  const days = core.activity();
  assert.deepEqual(days.map(d => [d.op, d.page, d.text, d.private]), [["fix", "Where they live", "Lives in Uji, just outside Kyoto", false], ["add", "Where they live", "Lives in Kyoto", false], ["add", "Health", "", true]]);
  assert.equal(days[0].was, "Lives in Kyoto");
  assert.ok(!JSON.stringify(days).includes("blood pressure"), "nothing of a private line is in it");
});

test("the six weeks in the sandbox story reach the panel as pages and lines: what holds and what is before, a private page, a last reply with its pages and asks, and the work of each day", async t => {
  const w = await story();
  t.after(() => w.log.close());
  const asked = w.say("Any weekend ideas near where I live? And a quick dinner recipe for tonight.", "today");
  await w.core.prepare({ request: asked, recent: [asked] });
  const host = { ctx: { llm: { listProviders: () => [], listModels: async () => [] } }, log: w.log, core: w.core, identity: scope, stage: "experienced",
    config: { enabled: true, learningProvider: "", learningModel: "" }, settings() { return this.config; }, notice: "", lastError: "", retryAt: 0, retries: new Map(), background: null, run: p => p, drain: async () => {} };
  const s = await operations(host)("snapshot", { projectId: scope.projectId });
  const by = new Map(); for (const i of s.memory.state.items) (by.get(i.page) ?? by.set(i.page, []).get(i.page)).push(i);
  assert.deepEqual([...by.keys()].sort(), ["Health", "Mina", "Running", "Where they live", "Work", "Writing to clients", "asks"]);
  assert.deepEqual(by.get("Work").map(i => [i.status, i.endedAt ?? null]), [["retired", "2026-02-04"], ["active", null]], "the old job is before, the new one holds");
  assert.deepEqual(by.get("Health").map(i => [i.sensitive, i.text]), [[["privacy"], "Takes thyroid medication every morning at eight"]], "private (the panel shows it only to the person looking)");
  assert.deepEqual(s.memory.pages.map(p => p.title).slice(0, 3), ["Work", "Writing to clients", "Where they live"], "the pages changed in the night come first");
  assert.deepEqual(s.memory.delivery.pages.map(p => p.title), ["Where they live", "Work", "Mina"]);
  assert.deepEqual(s.memory.delivery.inFront, ["asks#1"]);
  assert.deepEqual([s.learning.edits.refused["the quote is not in the message"], s.learning.edits.refused["it rests on something said earlier than the line"]], [1, 1], "what the code would not do is counted, by reason");
  assert.ok(s.learning.sleep.last, "the idle pass went over every page");
  assert.deepEqual([...new Set(s.learning.days.map(d => d.by))].sort(), ["put right while idle", "written after a conversation"]);
});

test("the panel can ask why and what a reply had, take a line back, and edit the charter; what it no longer offers is refused", async t => {
  const { request, core, log, page, asked, fukuoka } = await panel(t);
  const why = await request("why", { item: `${page.id}#1` });
  assert.deepEqual([why.supports[0].quote, why.against[0].quote, why.item.status], ["lived in Fukuoka", "moved to Osaka for good", "retired"]);
  const told = await request("explain", { request: asked.id });
  assert.deepEqual(told.readings[0].pages.map(p => p.title), ["Where they live"]);
  await assert.rejects(request("why", { item: "nope" }), /Unknown memory/);

  // Taking a line back is erasing what it rests on, and with it the line and every kept version of its page.
  const before = (await request("snapshot", { projectId: "p" })).memory.state.items.find(i => i.id === `${page.id}#1`);
  await assert.rejects(request("memory", { projectId: "p", item: before.id, revision: before.revision + 1, operation: "forget" }), /changed/);
  await assert.rejects(request("memory", { projectId: "p", item: before.id, revision: before.revision, operation: "pause" }), /Unknown memory operation/);
  const after = await request("memory", { projectId: "p", item: before.id, revision: before.revision, operation: "forget" });
  assert.ok(!after.memory.state.items.some(i => i.text === "Lives in Fukuoka"));
  assert.equal(log.event(fukuoka.id).erased, true);
  assert.ok(!JSON.stringify(log.db.prepare("SELECT data FROM page_history").all()).includes("Fukuoka"));
  assert.equal(core.pages().find(p => p.id === page.id).lines.length, 1);

  // The charter is the user's to write. What they write replaces the defaults everywhere.
  const edited = await request("profile", { patch: { purpose: "Keep me honest about my own plans", values: ["Tell me when a plan will not work"] } });
  assert.deepEqual([edited.charter.isDefault, edited.charter.purpose], [false, "Keep me honest about my own plans"]);
  assert.match(personaPrompt(core.core()), /Purpose: Keep me honest about my own plans\n[^\n]*\n- Tell me when a plan will not work/);
  await assert.rejects(request("profile", { patch: { mood: "cheerful" } }), /Unknown profile field/);
});

test("nothing is tended from the panel any more: verdicts, confirmations, settling and habits are not actions", async t => {
  const { request, page } = await panel(t);
  for (const action of ["feedback", "dispute", "habit", "judgeTest"]) await assert.rejects(request(action, {}), /Unknown action/);
  await assert.rejects(request("settings", { patch: { judgeMode: "judge" } }), /Invalid setting/);
  // Old copies of what the panel once sent do no harm, and the answer is the same shape it always was.
  const s = await request("snapshot", { projectId: "p" });
  assert.deepEqual([s.learning.habits, s.judge, s.diagnosis.outcomes.deliveries], [undefined, undefined, 0]);
  assert.equal(s.memory.state.items.filter(i => i.pageId === page.id).length, 2);
});

test("a failure reaches the panel in the shape the host's client reads: a code, a message and details; and no model yet has a code of its own", async () => {
  const { registerSettings } = await import("../plugin/settings.mjs");
  const routes = new Map();
  const child = { effect: fn => fn(), connection: { fetch: { register: r => routes.set(r.path, r) } }, settings: { configure() {} } };
  const noModel = Object.assign(new Error("No model has been used yet. Send one message first."), { code: "asteme/NO_MODEL" });
  const host = { config: {}, openBrain: async () => { throw noModel; }, log: { state: () => null } };
  registerSettings({ inject: (_needs, fn) => fn(child), fiber: null }, host);
  const ask = async (action, payload) => (await routes.get(`/api/asteme.${action}`).fetch(new Request("http://127.0.0.1/api", { method: "POST", body: JSON.stringify({ type: "client-request", method: `asteme.${action}`, rpcId: "r1", payload }) }))).json();
  const brain = await ask("brain", {});
  assert.deepEqual(brain, { type: "server-response", rpcId: "r1", result: { ok: false, error: { code: "asteme/NO_MODEL", message: noModel.message, details: {} } } });
  // Any other failure keeps the general code, and a code that is not Asteme's own is not passed on.
  const other = await ask("why", {});
  assert.equal(other.result.ok, false);
  assert.deepEqual([other.result.error.code, typeof other.result.error.message, other.result.error.details], ["asteme/INVALID_INPUT", "string", {}]);
});

test("the agent's tools speak of the notebook: search reaches pages and the record, why shows a line's words or says a round is word for word, amend and note rest on what was shown or said now", async t => {
  const { memoryTools } = await import("../plugin/tools.mjs");
  const { core, log, say, page, asked, trace, osaka } = await panel(t);
  const agent = { session: { id: "c" } }, views = new WeakMap(), sessions = new Map();
  const host = { core, log, config: { enabled: true }, projects: new Map(), views, sessions, search: async (_agent, query) => core.seek(query, { here: scope.projectId }) };
  const tools = memoryTools(host), exec = { agent };
  views.set(agent, { event: asked.id, request: asked.id });

  const found = await tools.search({ query: "Fukuoka" }, exec);
  assert.deepEqual([found.lines[0].id, found.lines[0].status], [`${page.id}#1`, "ended"], "what no longer holds is found too, and said to have ended; what the words found comes first");
  const why = await tools.why({ id: `${page.id}#1` }, exec);
  assert.deepEqual([why.page, why.status, why.endedAt, why.supports[0].quote, why.against[0].quote], ["Where they live", "retired", "2026-02-21", "lived in Fukuoka", "moved to Osaka for good"]);
  const front = await tools.why({ id: "asks#1" }, exec);
  assert.match(front.standing, /kept in front of replies here, not recalled/);
  assert.match((await tools.why({ id: `round:${osaka.id}` }, exec)).rests, /word for word/);
  await assert.rejects(tools.why({ id: "nope" }, exec), /Unknown line/);

  // A premise rests on what the reply was shown: a line of a page in front of it, an ask, a round.
  assert.equal((await tools.note({ text: "They live in Osaka", items: [`${page.id}#2`, "asks#1"] }, exec)).recorded, true);
  await assert.rejects(tools.note({ text: "x", items: ["elsewhere#1"] }, exec), /not shown/);

  // The user's current message is the ground of a change.
  const now = say("Please drop the Osaka line, I am moving again.", "d");
  views.set(agent, { event: now.id, request: now.id });
  assert.deepEqual(await tools.amend({ id: `${page.id}#2`, action: "close" }, exec), { closed: true, id: `${page.id}#2` });
  assert.equal(core.item(`${page.id}#2`).status, "retired");
  await assert.rejects(tools.amend({ id: `${page.id}#2`, action: "close" }, exec), /Already ended/);
  views.delete(agent);
  await assert.rejects(tools.amend({ id: "asks#1", action: "close" }, exec), /No current recorded request/);
  assert.deepEqual(await tools.private({ on: true }, exec), { private: true });
  assert.equal(core.quiet("c"), true);

  // A session Asteme handed work to is given nothing of the notebook.
  log.save("brain:hands", ["hand"]);
  const closed = await tools.search({ query: "Osaka" }, { agent: { session: { id: "hand" } } });
  assert.match(closed.closed, /Memory is not opened from here/);
  assert.equal(trace.pages.length, 1);
});
