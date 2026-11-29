// ASTEME without a host: the same notebook, opened on a file, for any agent.
//
//   const brain = openBrain({ path, infer, embed });
//   const { note } = await brain.recall({ session, message });   // before the agent answers: no model is asked
//   brain.observe({ session, reply });                            // after it answered
//   await brain.rest();                                           // when idle: write the turns into the notebook, put changed pages right
//
// infer(purpose, prompt, maxTokens) -> parsed JSON and embed(texts, kind) -> vectors are the only ports. Without infer the notebook can still be
// read (what is in it, and the record, is put in front of the reply); nothing new is written into it, since writing is the model's.
import { Log } from "../src/log.mjs";
import { Notebook } from "../src/notebook.mjs";
import { plain } from "../src/archive.mjs";
import { isRound } from "../src/record.mjs";
import { standingLines } from "../src/charter.mjs";

const STAGE = "experienced";
export function openBrain({ path = ":memory:", identity = { userId: "local", agentId: "assistant" }, project = "default", infer = null, embed = null, now } = {}) {
  const log = new Log(path, now), core = new Notebook({ log, identity, embed });
  // A store the 0.13 cards were kept in comes in as lines of the notebook, once, with no model asked.
  core.adoptOnOpen();
  const scope = { ...identity, projectId: project };
  const none = async () => { throw new Error("No generative model is configured"); };
  const ask = infer ?? none;
  const model = async (purpose, prompt, tokens) => {
    const started = Date.now();
    try { const value = await ask(purpose, prompt, tokens); core.note("call", { purpose, ok: true, ms: Date.now() - started }); return value; }
    catch (e) { if (infer) core.note("call", { purpose, ok: false, ms: Date.now() - started, error: String(e.message).slice(0, 200), ...(e.name === "TimeoutError" ? { timeout: true } : {}) }); throw e; }
  };
  const add = (session, role, content, kind = `${role}/message`, metadata) => {
    const seq = log.cursor(scope, session);
    log.ingest(scope, session, [{ seq, role, kind, content, occurredAt: log.now(), ...(metadata ? { metadata } : {}) }]);
    return log.events(scope, session).at(-1);
  };
  const open = new Set();   // sessions with a turn in progress
  const latest = new Map();  // the request each session last recalled for: the only message a change to a line may rest on
  let lastSaid = "";          // the user's last message recalled for: a private line is explained only when it speaks of it
  return {
    core, log,
    /** Records the user's message and returns what the notebook adds to the reply. No model is asked. */
    async recall({ session = "default", message }) {
      if (typeof message !== "string" || !message.trim()) throw new Error("A message is required");
      const request = add(session, "user", message);
      latest.set(session, request.id); lastSaid = message;
      open.add(session);
      const recent = log.events(scope, session).filter(e => e.content && ["user", "assistant", "tool"].includes(e.role)).slice(-8);
      const trace = await core.prepare({ request, recent });
      // What the user asked to be held to does not wait to be recalled, and this host has no persona of ours to carry it: it comes with every
      // note, ahead of the pages. Not in a conversation the user keeps out of memory.
      const standing = core.quiet(session, project) ? [] : core.standingAsks({ here: project, present: message });
      return plain({ request: request.id, note: [standingLines(standing).join("\n"), trace.text].filter(Boolean).join("\n\n"), standing,
        pages: (trace.shown ?? []).map(p => p.title),
        rounds: (trace.passages ?? []).map(p => ({ id: p.id, at: p.at, use: p.use, said: p.said, replied: p.replied, ...(p.sensitive ? { sensitive: true } : {}) })), error: trace.error ?? null });
    },
    /** Records what the agent said or did, and ends the turn unless told otherwise. */
    observe({ session = "default", reply, tool, end = true }) {
      if (typeof tool === "string" && tool) add(session, "tool", tool, "tool/result");
      if (typeof reply === "string" && reply) add(session, "assistant", reply);
      if (end && open.delete(session)) add(session, "unknown", "", "turn/end");
      return { recorded: true };
    },
    /** Idle work: write finished turns into the notebook, and go over the pages that changed. Each step is skipped if it cannot run. */
    async rest({ budget = 6 } = {}) {
      const report = { reflected: 0, slept: null, errors: [] };
      for (const session of [...open]) { open.delete(session); add(session, "unknown", "", "turn/end"); }
      // The record is searched with or without a model to write turns: what was said is made findable here, needing only the embedder.
      try { report.indexed = await core.indexRecord(); } catch (e) { report.errors.push(`record: ${e.message}`); }
      if (infer) for (const turn of log.pending(identity, STAGE)) {
        try { await core.reflect(turn, model); report.reflected++; } catch (e) { report.errors.push(`reflect: ${e.message}`); }
      }
      try { if (infer && await core.sleepDue()) report.slept = (await core.sleep({ infer: model, budget })).ran.length; } catch (e) { report.errors.push(`sleep: ${e.message}`); }
      return report;
    },
    /** Looks on purpose through the notebook and through the record, by meaning and by words. */
    search: async query => plain(await core.seek(query, { here: project })),
    /** What one line rests on, word for word; a round of the record is what was said and rests on nothing else. */
    why: id => {
      if (isRound(id)) return { id, kind: "record", rests: "This is a round of an earlier conversation, given word for word in the note. It is what was said that day; nothing else stands behind it." };
      const why = core.why(id, { here: project, present: lastSaid }); if (!why) throw new Error("Unknown line"); return plain(why);
    },
    /** The user asked, in the message `request` (from recall), to correct or end a line. That message is what the change rests on. */
    amend: ({ request, id, action, text, quote }) => {
      const event = typeof request === "string" ? log.event(request) : null, from = event?.sessionId;
      // Only the message the session last recalled for is the user's current one: an earlier request (the one a line was written from, say) is not.
      if (!event || latest.get(from) !== request) throw new Error("Nothing was changed: request must be the id asteme_recall gave for the user's latest message in this conversation");
      if (core.quiet(from, project)) throw new Error("Nothing was changed. This conversation is private, so nothing from memory is changed from it.");
      return plain(core.userAmend(id, { action, text, quote }, request, { here: project }));
    },
    diagnose: () => plain(core.diagnose()),
    exportArchive: () => core.exportArchive(),
    importArchive: source => core.importArchive(source),
    diary: options => core.diary(options),
    close: () => log.close(),
  };
}
