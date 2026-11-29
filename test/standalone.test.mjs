// The core without a host: a brain any agent can call, and the same thing as an MCP server.
import test from "node:test";
import assert from "node:assert/strict";
import { PassThrough } from "node:stream";
import { openBrain } from "../standalone/brain.mjs";
import { handle, serve, TOOLS } from "../standalone/mcp.mjs";
import { situationEmbedder, scripted } from "./helpers.mjs";

const SAID = "For this director, lead with the decision";
function brainWith(t, extra = {}) {
  let clock = Date.parse("2026-11-10T09:00:00Z");
  // The notebook is written from what was said: the model's edits name the message and quote it, and the code checks the quote.
  const infer = scripted({ dream: { edits: [] } });
  const wrote = async (purpose, prompt, tokens) => {
    if (purpose !== "asteme-write") return infer(purpose, prompt, tokens);
    const said = [...prompt.matchAll(/\[([^\]]+)\] [\d-]+ User: (.+)/g)].find(m => m[2] === SAID);
    return { edits: said ? [{ op: "add", page: "How this director reads", text: "Lead with the decision for this director", source: said[1], quote: "lead with the decision" }] : [] };
  };
  const brain = openBrain({ infer: wrote, embed: situationEmbedder(), now: () => (clock += 60000), ...extra });
  t.after(() => brain.close());
  return brain;
}

test("an agent with no host can teach it, rest, and be reminded in a later conversation", async t => {
  const brain = brainWith(t);
  const first = await brain.recall({ session: "a", message: SAID });
  assert.deepEqual([first.note, first.pages], ["", []]);
  brain.observe({ session: "a", reply: "Understood." });
  const rest = await brain.rest();
  assert.deepEqual([rest.reflected, rest.errors], [1, []]);
  const later = await brain.recall({ session: "b", message: "Draft the budget memo for the director" });
  assert.match(later.note, /## How this director reads\n- Lead with the decision for this director \(since 2026-11-10\)/);
  assert.deepEqual(later.pages, ["How this director reads"]);
  const found = await brain.search("director");
  assert.deepEqual(found.lines.map(l => l.text), ["Lead with the decision for this director"]);
  assert.deepEqual(brain.why(found.lines[0].id).supports.map(s => s.quote), ["lead with the decision"]);
  // The user, in a later message, asks for it to be put right; that message is what the change rests on.
  const fix = await brain.recall({ session: "b", message: "Correct that: for this director, lead with the numbers" });
  assert.deepEqual(brain.amend({ request: fix.request, id: found.lines[0].id, action: "correct", text: "Lead with the numbers for this director" }), { corrected: true, id: found.lines[0].id });
  assert.equal((await brain.search("numbers")).lines[0].text, "Lead with the numbers for this director");
  assert.equal(brain.diagnose().health.calls > 0, true, "its own calls are in the journal");
});

test("with no generative model it can still be reminded of what it already knows, and nothing is asked of a model to do so", async t => {
  const teacher = brainWith(t);
  await teacher.recall({ session: "a", message: SAID }); teacher.observe({ session: "a", reply: "Understood." }); await teacher.rest();
  const reader = openBrain({ embed: situationEmbedder() });
  t.after(() => reader.close());
  reader.importArchive(JSON.parse(JSON.stringify(teacher.exportArchive())));
  const told = await reader.recall({ session: "c", message: "Writing a memo for the director about hiring" });
  assert.deepEqual([told.pages, told.error], [["How this director reads"], null]);
  assert.deepEqual((await reader.rest()).errors, [], "nothing new is written without a model, and that is not a failure");
});

test("a store 0.13 kept cards in is read as a notebook on opening, with no model asked", async t => {
  const { Log } = await import("../src/log.mjs");
  const { Asteme } = await import("../src/core.mjs");
  const { mkdtemp, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = await mkdtemp(join(tmpdir(), "asteme-standalone-"));
  const path = join(dir, "memory.sqlite"), identity = { userId: "local", agentId: "assistant" }, scope = { ...identity, projectId: "default" };
  const log = new Log(path), old = new Asteme({ log, identity, embed: situationEmbedder() });
  log.ingest(scope, "x", [{ seq: 0, role: "user", kind: "user/message", content: "We moved to Osaka last month.", occurredAt: log.now() }]);
  const said = log.events(scope, "x")[0];
  old.apply([{ op: "put", kind: "understanding", certainty: "explicit", reason: "Stated", text: "Lives in Osaka", concrete: "Where they live", general: "Home", tested: "Stated", hypothesis: "None", about: "home", entities: [], evidence: [{ id: said.id, quote: "moved to Osaka" }] }], [said]);
  log.close();
  const brain = openBrain({ path, embed: situationEmbedder() });
  // Closed before the folder is removed: Windows does not remove a file that is open.
  t.after(async () => { brain.close(); await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); });
  assert.deepEqual((await brain.search("Osaka")).lines.map(l => l.text), ["Lives in Osaka"]);
  assert.equal(brain.core.pages().length, 1);
});

test("the MCP server lists its tools and answers calls line by line", async t => {
  const brain = brainWith(t);
  const init = await handle(brain, { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
  assert.deepEqual([init.result.protocolVersion, init.result.serverInfo.name], ["2025-06-18", "asteme"]);
  assert.equal(await handle(brain, { jsonrpc: "2.0", method: "notifications/initialized" }), null);
  const list = await handle(brain, { jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.deepEqual(list.result.tools.map(x => x.name), TOOLS.map(x => x.name));
  assert.ok(list.result.tools.every(x => x.inputSchema.type === "object" && !("run" in x)));
  const input = new PassThrough(), output = new PassThrough(), lines = [];
  output.on("data", chunk => lines.push(...String(chunk).split("\n").filter(Boolean)));
  const server = serve(brain, input, output);
  t.after(() => server.close());
  input.write(JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "asteme_recall", arguments: { message: "hello" } } }) + "\n");
  input.write(JSON.stringify({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "asteme_why", arguments: { id: "nope" } } }) + "\n");
  input.write("not json\n");
  await new Promise(resolve => setTimeout(resolve, 200));
  const replies = lines.map(l => JSON.parse(l));
  assert.match(replies.find(r => r.id === 3).result.content[0].text, /^Nothing from memory applies\. \(request /);
  assert.deepEqual([replies.find(r => r.id === 4).result.isError, replies.find(r => r.id === null).error.code], [true, -32700]);
});

test("every package asks for the Node that has node:sqlite without a flag (22.13), and the README says the same", async () => {
  const { readFile } = await import("node:fs/promises");
  const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");
  const floors = [JSON.parse(await read("package.json")).engines.node, JSON.parse(await read("src/package.json")).engines.node, /node: "([^"]+)"/.exec(await read("scripts/make-dsh-bundle.mjs"))[1]];
  assert.deepEqual([...new Set(floors)], [">=22.13.0"]);
  for (const lang of ["", ".ja", ".zh", ".es", ".fr", ".de", ".ru", ".pt"]) {
    const readme = await read(`README${lang}.md`);
    assert.doesNotMatch(readme, /Node 22\.5\b|%2022\.5-/, `README${lang}.md`);
    assert.match(readme, /Node 22\.13\b/, `README${lang}.md`);
  }
});
