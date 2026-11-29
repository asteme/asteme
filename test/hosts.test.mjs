// The hosts (the DSH plugin, the standalone library and its MCP server): what they keep away from private conversations, left-out projects and
// switched-off memory, and what they list and keep.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { memoryTools } from "../plugin/tools.mjs";
import { operations } from "../plugin/settings.mjs";
import { resetAll, listPeople } from "../plugin/files.mjs";
import { experiencePrompt } from "../plugin/prompt.mjs";
import { openBrain } from "../standalone/brain.mjs";
import { handle } from "../standalone/mcp.mjs";
import { Log } from "../src/log.mjs";
import { Notebook } from "../src/notebook.mjs";
import { notebookWorld, scope, situationEmbedder } from "./helpers.mjs";

const wscope = { ...scope, projectId: "w" };
const sayIn = (w, sc, session, text, seq) => { w.log.ingest(sc, session, [{ seq, role: "user", kind: "user/message", content: text, occurredAt: w.now() }]); return w.log.events(sc, session).at(-1); };
function stand(t) {
  const w = notebookWorld(t), pub = w.say("I live in Osaka.", "s0");
  w.core.edit([{ op: "add", page: "Home", text: "Lives in Osaka", source: pub.id, quote: "I live in Osaka" }], [pub], "t");
  const cur = w.say("what do you know about me?", "s2");
  const calls = [];
  const host = { log: w.log, core: w.core, config: { enabled: true }, projects: new Map([["s2", "p"]]), sessions: new Map(), views: new WeakMap(),
    search: async (_a, q) => { calls.push(q); return w.core.seek(q, { here: "p" }); } };
  const exec = { agent: { session: { id: "s2" } } };
  host.views.set(exec.agent, { event: cur.id, request: cur.id });
  return { w, host, exec, calls, tools: memoryTools(host), line: `${w.core.pages()[0].id}#1` };
}

test("a session whose project is not known yet is given no ask of a walled project, and none while a project is switched off", t => {
  const w = notebookWorld(t);
  const e = sayIn(w, wscope, "ws", "From now on always sign mails as Falcon team.", 0);
  w.core.edit([{ op: "add", page: "asks", when: "mail", text: "Sign mails as Falcon team", source: e.id, quote: "always sign mails as Falcon team" }], [e], "t");
  w.core.setWall("w", true);
  const host = { log: w.log, core: w.core, config: { enabled: true }, projects: new Map([["known", "p"], ["inw", "w"]]) };
  const { asksFor } = memoryTools(host);
  assert.equal(asksFor({ id: "known" }).length, 0, "in another project it is not shown");
  assert.equal(asksFor({ id: "inw" }).length, 1, "in its own project it is");
  assert.equal(asksFor({ id: "new" }).length, 0, "where the project is not known, the walled ask stays out");
  w.core.setProjectOff("q", true);
  host.projects.set("offp", "q");
  assert.equal(asksFor({ id: "offp" }).length, 0);
  assert.equal(asksFor({ id: "new" }).length, 0);
});

test("a session whose project is not known yet is given the asks no project keeps to itself, and none once a project is switched off", t => {
  const w = notebookWorld(t);
  const e = w.say("From now on always answer in short sentences.", "s0");
  w.core.edit([{ op: "add", page: "asks", when: "any reply", text: "Answer in short sentences", source: e.id, quote: "always answer in short sentences" }], [e], "t");
  const host = { log: w.log, core: w.core, config: { enabled: true }, projects: new Map() };
  const { asksFor } = memoryTools(host);
  assert.equal(asksFor({ id: "new" }).length, 1);
  w.core.setProjectOff("q", true);
  assert.equal(asksFor({ id: "new" }).length, 0, "it may be the project that was left out");
});

for (const [name, set, why] of [
  ["a private conversation", s => s.w.core.setQuiet("s2", true), /private/],
  ["a project switched off", s => s.w.core.setProjectOff("p", true), /switched off for this project/],
  ["memory switched off", s => { s.host.config.enabled = false; }, /Memory is switched off/],
  ["a session another agent started", s => { s.exec.agent.session.origin = "subagent"; }, /another agent/],
]) test(`asteme_search, asteme_why, asteme_note and asteme_amend bring nothing from memory into ${name}, and say why`, async t => {
  const s = stand(t); set(s);
  const found = await s.tools.search({ query: "Osaka" }, s.exec);
  assert.deepEqual([found.lines, found.rounds, found.sources], [[], [], []]);
  assert.match(found.note, why);
  assert.equal(s.calls.length, 0, "memory was not searched");
  assert.match((await s.tools.why({ id: s.line }, s.exec)).note, why);
  assert.match((await s.tools.why({ id: "round:abc" }, s.exec)).note, why);
  const noted = await s.tools.note({ text: "x", items: [] }, s.exec);
  assert.deepEqual([noted.recorded, /./.test(noted.note)], [false, true]);
  await assert.rejects(() => s.tools.amend({ id: s.line, action: "close" }, s.exec), e => why.test(e.message) && /Nothing was changed/.test(e.message) && !/quote is not/.test(e.message));
  assert.equal(s.w.core.item(s.line).status, "active", "the line is as it was");
});

test("the same tools work in an ordinary session", async t => {
  const s = stand(t);
  assert.ok((await s.tools.search({ query: "Osaka" }, s.exec)).lines.length);
  assert.equal((await s.tools.why({ id: s.line }, s.exec)).text, "Lives in Osaka");
});

test("a project not yet known to the tools is looked up before memory is read", async t => {
  const s = stand(t); s.host.projects.clear();
  s.w.core.setProjectOff("p", true);
  s.host.track = async () => ({ scope: { projectId: "p" } });
  assert.match((await s.tools.search({ query: "Osaka" }, s.exec)).note, /this project/);
});

test("the standalone asteme_amend rests only on the request its session last recalled for, and asteme_why answers for a round", async () => {
  const infer = async (purpose, prompt) => {
    const m = /\[([0-9a-f]{16,})\] [^\n]*User: I live in Osaka/.exec(prompt);
    return { edits: m ? [{ op: "add", page: "Home", text: "Lives in Osaka", source: m[1], quote: "I live in Osaka" }] : [] };
  };
  const brain = openBrain({ infer, embed: situationEmbedder() });
  const call = async (name, args) => (await handle(brain, { id: 1, method: "tools/call", params: { name, arguments: args } })).result;
  const r1 = await brain.recall({ session: "s", message: "I live in Osaka, near Tenma." });
  brain.observe({ session: "s", reply: "Noted." });
  await brain.rest();
  const line = brain.core.items()[0].id;
  const r2 = await brain.recall({ session: "s", message: "We left Osaka, I don't live there any more." });
  const old = await call("asteme_amend", { request: r1.request, id: line, action: "close" });
  assert.equal(old.isError, true, "an earlier message is not the current one");
  assert.match(old.content[0].text, /latest message/);
  assert.equal((await call("asteme_amend", { request: "not-a-request", id: line, action: "close" })).isError, true);
  assert.equal(brain.core.item(line).status, "active");
  // a private conversation is not changed from
  brain.core.setQuiet("s", true);
  const priv = await call("asteme_amend", { request: r2.request, id: line, action: "close" });
  assert.match(priv.content[0].text, /private/);
  brain.core.setQuiet("s", false);
  const ok = await call("asteme_amend", { request: r2.request, id: line, action: "close" });
  assert.equal(ok.isError, undefined);
  const round = await call("asteme_why", { id: "round:abc" });
  assert.equal(round.isError, undefined);
  assert.match(round.content[0].text, /round of an earlier conversation/);
  assert.equal((await call("asteme_why", { id: "nope#1" })).isError, true, "an unknown line is still unknown");
  brain.close();
});

test("the people list counts the lines of a notebook, in this store and in the others", async t => {
  const dir = await mkdtemp(join(tmpdir(), "asteme-hosts-"));
  await mkdir(join(dir, "me")); await mkdir(join(dir, "other"));
  const open = (name) => { const log = new Log(join(dir, name, "memory.sqlite")), core = new Notebook({ log, identity: scope, embed: situationEmbedder() }); return { log, core }; };
  const put = ({ log, core }, texts) => { texts.forEach((text, n) => { log.ingest(scope, "s", [{ seq: n, role: "user", kind: "user/message", content: text, occurredAt: Date.now() }]); }); const evs = log.events(scope, "s");
    core.edit(texts.map((text, n) => ({ op: "add", page: n % 2 ? "B" : "A", text: `Fact ${n}`, source: evs[n].id, quote: text })), evs, "t"); };
  const mine = open("me"), other = open("other");
  put(mine, ["I live in Osaka.", "I like tea.", "I have a cat."]);
  put(other, ["I live in Kyoto.", "I like rice."]);
  other.log.close();
  // Closed before the folder is removed: Windows does not remove a file that is open.
  t.after(async () => { try { mine.log.close(); } catch { /* closed */ } await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); });
  const people = JSON.parse(JSON.stringify(await listPeople({ log: mine.log, directory: join(dir, "me") })));
  assert.deepEqual(people.map(p => [p.id, p.memories]), [["me", 3], ["other", 2]]);
});

test("starting over keeps what the person chose: private conversations, the default, projects left out and walled, never what was said", async t => {
  const dir = await mkdtemp(join(tmpdir(), "asteme-hosts-"));
  const log = new Log(join(dir, "memory.sqlite")), core = new Notebook({ log, identity: scope, embed: situationEmbedder() });
  // Closed before the folder is removed: Windows does not remove a file that is open.
  t.after(async () => { try { log.close(); } catch { /* closed */ } await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); });
  core.setQuiet("hidden", true); core.setQuietByDefault(true); core.setProjectOff("q", true); core.setWall("w", true);
  log.save("session:s", { id: "s" });
  await resetAll({ log, core, directory: dir, config: {} });
  assert.deepEqual([core.quiet("hidden"), core.quietByDefault(), core.projectOff("q"), core.walled("w")], [true, true, true, true]);
  assert.equal(log.state("session:s", null), null, "what described a conversation goes");
});

test("a line with no project is in every project's list and can be taken back from any", async t => {
  const w = notebookWorld(t);
  const e1 = w.say("I live in Osaka.", "s1"), e2 = sayIn(w, { userId: scope.userId, agentId: scope.agentId, projectId: null }, "old", "I take the 8:10 train.", 0);
  w.core.edit([{ op: "add", page: "Home", text: "Lives in Osaka", source: e1.id, quote: "I live in Osaka" }, { op: "add", page: "Travel", text: "Takes the 8:10 train", source: e2.id, quote: "I take the 8:10 train" }], [e1, e2], "t");
  const free = w.core.items({ closed: true }).find(i => i.text === "Takes the 8:10 train");
  assert.equal(free.projectId, null);
  const host = { ctx: { llm: { listProviders: () => [], listModels: async () => [] } }, log: w.log, core: w.core, identity: scope, stage: "experienced",
    config: { enabled: true, learningProvider: "", learningModel: "" }, settings() { return this.config; }, notice: "", lastError: "", retryAt: 0, retries: new Map(), background: null, run: p => p, drain: async () => {} };
  const s = await operations(host)("snapshot", { projectId: "p" });
  assert.ok(s.memory.state.items.some(i => i.text === "Takes the 8:10 train"), "it is listed");
  assert.ok(s.memory.pages.some(p => p.title === "Travel"));
  await operations(host)("memory", { operation: "forget", item: free.id, projectId: "p", revision: free.revision });
  assert.equal(w.core.items({ closed: true }).some(i => i.text === "Takes the 8:10 train"), false, "and it is forgotten");
});

test("what is put in front of a reply is explained for the notebook, not for cards", () => {
  for (const old of [/selected experience/i, /Apply silent/, /confirmed scope/, /hypotheses/, /another record disagrees/, /correction reason/, /Established habits/]) assert.doesNotMatch(experiencePrompt, old);
  for (const now of [/no longer so/, /\[what you said\]/, /matters on/, /since/, /until/, /standing asks/, /context/, /asteme_amend/, /asteme_why/]) assert.match(experiencePrompt, now);
});

test("the agent's tools know only the lines this conversation may see, and change a line only on the user's words about it", async t => {
  const { w, host, exec, tools, line } = stand(t);
  // A private line the present message does not speak of is not known here.
  const sick = w.say("I take insulin every morning.", "h");
  w.core.edit([{ op: "add", page: "Health", text: "Takes insulin every morning", private: "health", about: ["insulin"], source: sick.id, quote: "take insulin every morning" }], [sick], "t");
  const sickId = `${w.core.pages().find(p => p.title === "Health").id}#1`;
  await assert.rejects(tools.why({ id: sickId }, exec), /Unknown line/);
  assert.equal((await tools.why({ id: line }, exec)).text, "Lives in Osaka");
  // "what do you know about me?" does not speak of where they live: nothing is ended on it.
  await assert.rejects(tools.amend({ id: line, action: "close" }, exec), /speak of this line/);
  assert.equal(w.core.item(line).status, "active");
  const moved = w.say("We left Osaka last week.", "s2");
  host.views.set(exec.agent, { event: moved.id, request: moved.id });
  assert.deepEqual(await tools.amend({ id: line, action: "close", quote: "We left Osaka" }, exec), { closed: true, id: line });
});

test("a private ask is in the persona only when the user's present message speaks of it", t => {
  const w = notebookWorld(t);
  const e = w.say("When I talk about my lupus, remind me to see my rheumatologist.", "s0");
  w.core.edit([{ op: "add", page: "asks", when: "talking about lupus", text: "Remind them to see the rheumatologist", private: "health", about: ["lupus"], source: e.id, quote: "remind me to see my rheumatologist" }], [e], "t");
  const host = { log: w.log, core: w.core, config: { enabled: true }, projects: new Map([["s1", "p"]]) };
  const { asksFor } = memoryTools(host);
  assert.equal(asksFor({ id: "s1" }, "What should I cook tonight?").length, 0);
  assert.equal(asksFor({ id: "s1" }).length, 0, "with no message known, it is not there");
  assert.equal(asksFor({ id: "s1" }, "My lupus is flaring").length, 1);
});

test("the forget confirmation names the lines those messages ended, which hold again once they are erased", async t => {
  const { forgetPlan } = await import("../client/words.mjs");
  const w = notebookWorld(t);
  const first = w.say("I live in Fukuoka.", "a"); w.end("a");
  await w.read([{ op: "add", page: "Home", text: "Lives in Fukuoka", source: first.id, quote: "live in Fukuoka" }]);
  w.tick(30);
  const moved = w.say("We moved to Osaka, near Tenma.", "b"); w.end("b");
  const page = w.core.pages()[0];
  await w.read([{ op: "end", page: page.id, line: 1, source: moved.id, quote: "moved to Osaka" }, { op: "add", page: page.id, text: "Lives in Osaka, near Tenma", source: moved.id, quote: "moved to Osaka, near Tenma" }]);
  const items = w.core.items({ closed: true }), osaka = items.find(i => i.text.startsWith("Lives in Osaka"));
  const plan = forgetPlan(osaka, items);
  assert.deepEqual(plan.back.map(i => i.text), ["Lives in Fukuoka"]);
  w.log.erase([moved.id]);
  assert.equal(w.core.items().find(i => i.text === "Lives in Fukuoka")?.status, "active", "and so it does");
});
