import { DEFAULTS } from "../../plugin/tunables.mjs";
// Writes preview/engine.snapshot.json: what the panel would receive after the
// six weeks in sandbox/story.mjs plus a last reply, produced by the real
// notebook through the same code path the plugin uses (plugin/settings.mjs).
// Nothing in it is hand-written; change the story and run this again.
//
//   node client/preview/snapshot.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { operations } from "../../plugin/settings.mjs";
import { story } from "../../sandbox/story.mjs";
import { scope } from "../../test/helpers.mjs";

const w = await story();
const { core, log, say, end, tick } = w;

// The last reply: a question about where they live and about dinner. The notebook puts its nearest pages in front, and the ask about recipes.
tick(1);
const asked = say("Any weekend ideas near where I live? And a quick dinner recipe for tonight.", "today");
await core.prepare({ request: asked, recent: [asked] });
say("There is a market in Tenma on Saturdays, and a ten minute noodle dish for tonight.", "today", "assistant"); end("today");

const host = {
  ctx: { llm: { listProviders: () => [{ id: "example-provider", name: "Example Provider" }], listModels: async () => [{ id: "example-model", name: "Example Model" }] } },
  log, core, identity: scope, stage: "experienced",
  config: { enabled: true, learningProvider: "", learningModel: "" },
  settings() { const { enabled, learningProvider, learningModel } = this.config; return { enabled, learningProvider, learningModel }; },
  notice: "", lastError: "", retryAt: 0, retries: new Map(), background: null, run: p => p, drain: async () => {},
  tidyNow: () => {},
};
for (const ms of [2100, 1800, 3900, 2600]) core.note("call", { purpose: "asteme-write", ok: true, ms });
const request = operations(host);
const snapshot = await request("snapshot", { projectId: "p" });
// What a real host adds: where copies are kept, and an example of each.
snapshot.keeping = { directory: "~/.dsh/data/dsh-asteme/3f9a", every: 24, last: { at: snapshot.diagnosis.at - 5 * 3600000, name: "memory-auto.sqlite" },
  backups: [5, 29, 53].map(h => ({ name: `memory-${h}-auto.sqlite`, at: snapshot.diagnosis.at - h * 3600000, bytes: 412000 + h * 900 })) };
snapshot.keeping.saved = [30, 200].map(h => ({ name: `asteme-archive-${h}`, path: `~/.dsh/data/dsh-asteme/3f9a/exports/asteme-archive-${h}/archive.json`, at: snapshot.diagnosis.at - h * 3600000, bytes: 96000 + h * 40, kind: "archive" }));
snapshot.keeping.usage = { store: 19.2e6, backups: 26.4e6, exports: 8.1e6 };
snapshot.selfcheck = { running: null, last: null };
snapshot.settings = { ...DEFAULTS, ...snapshot.settings };
// The conversation the last reply belongs to is a real one here; the panel offers to open it where the host can.
const why = {}, sources = {};
for (const item of snapshot.memory.state.items) {
  why[item.id] = await request("why", { item: item.id });
  sources[item.id] = (await request("sources", { item: item.id, projectId: "p" })).events;
}
writeFileSync(fileURLToPath(new URL("./engine.snapshot.json", import.meta.url)), JSON.stringify({ snapshot, why, sources }, null, 1) + "\n");
const n = snapshot.learning.notebook;
console.log(`wrote client/preview/engine.snapshot.json: ${n.pages} pages, ${n.active} lines hold, ${n.ended} ended, ${snapshot.learning.days.length} changes; last reply had ${snapshot.memory.delivery.pages.length} pages and ${snapshot.memory.delivery.inFront.length} standing asks in front`);
log.close();
