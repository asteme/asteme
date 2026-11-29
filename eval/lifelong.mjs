// Measures whether memory stays right on its own, over months, with nobody tending it.
//
// Six short lives (eval/lifelong.texts.json), each told in a few conversations weeks apart, in English and in Japanese: a move and a move back,
// a week away; a liking that depends on the place, a dislike that is the wife's; a name said wrong and put right in passing, a standing ask the
// user later ends; a daydream that is not a plan, a new job and a return to the old one; a time that improves, an injury and a return; a tone
// for each kind of reader with one exception. Nothing is ever pressed in a panel: what the user says is all there is, and idle work runs between
// conversations as it would on a computer left on. Then, later, it is asked about now and about before.
//
// Each answer is read by a second call against what it must do and must not do. Counted:
//   right       did what it must and nothing it must not
//   stale       held to something that has since changed (an old city, an ended rule, a time beaten since)
//   wrong       anything else that is not right (a dislike given to the wrong person, a daydream taken as a plan, a missing answer)
//   asked       asked the user instead of answering (counted apart; neither right nor wrong)
// and, for the store as it is left: how many memories, and how many the person would be asked to settle by hand (review: unsure, maybe out of
// date, disputes). The aim is all right, nothing stale, and nothing for the person to settle.
//
//   ASTEME_EVAL_KEY=... node eval/lifelong.mjs --base-url <url> --model <name> [--engine cards|notebook] [--lang en|ja|both] [--trials 2] [--only <name>]
//       [--lives 3] [--json out.jsonl]
import { readFileSync, appendFileSync } from "node:fs";
import { Log } from "../src/log.mjs";
import { Asteme } from "../src/core.mjs";
import { personaPrompt, experiencePrompt } from "../plugin/prompt.mjs";
import { argsOf, openPorts } from "./ports.mjs";

export const LIVES = JSON.parse(readFileSync(new URL("./lifelong.texts.json", import.meta.url), "utf8"));
const DAY = 86400000, START = Date.parse("2026-01-12T09:00:00Z");

/** One life, in a store of its own: told, left to idle work between conversations, then asked. */
export async function liveOne(life, { infer, chat, embed }, { reading = "one", engine = "cards" } = {}) {
  let clock = START;
  const scope = { userId: "eval", agentId: "assistant", projectId: "eval" };
  // "cards": memory as 0.13 keeps it. "notebook": the 0.14 prototype (src/notebook.mjs), a notebook Asteme writes and puts right itself.
  const Engine = engine === "notebook" ? (await import("../src/notebook.mjs")).Notebook : Asteme;
  const log = new Log(":memory:", () => clock), core = new Engine({ log, identity: scope, embed });
  const seqs = new Map(), errors = [];
  const record = (session, role, content, kind = `${role}/message`) => {
    const seq = seqs.get(session) ?? 0; seqs.set(session, seq + 1);
    log.ingest(scope, session, [{ seq, role, kind, content, occurredAt: clock }]);
    return log.events(scope, session).at(-1);
  };
  // What a computer left on does between conversations: read how replies went, and sleep when sleep is due.
  const idle = async () => {
    try { for (let n = 0; n < 4 && core.outcomeCandidates?.().length; n++) await core.outcomes({ infer }); } catch (e) { errors.push(`outcomes: ${e.message}`); }
    try { for (let n = 0; n < 3 && await core.sleepDue?.(); n++) await core.sleep({ infer, budget: 8 }); } catch (e) { errors.push(`sleep: ${e.message}`); }
    try { if (core.indexRecord) while (await core.indexRecord()); } catch (e) { errors.push(`index: ${e.message}`); }
  };
  const turn = async (session, text) => {
    const request = record(session, "user", text);
    const history = log.events(scope, session).filter(e => ["user", "assistant"].includes(e.role));
    const trace = await core.prepare({ request, recent: history.slice(-8), infer, reading });
    if (trace.error) errors.push(`prepare: ${trace.error}`);
    const reply = await chat([
      { role: "system", content: `${personaPrompt(core.core(), core.standingAsks?.({ here: scope.projectId }) ?? [])}\n\n${experiencePrompt}\n\nToday is ${new Date(clock).toISOString().slice(0, 10)}.` },
      ...history.slice(0, -1).map(e => ({ role: e.role, content: e.content })),
      { role: "user", content: [text, trace.text && `<system-reminder>\n${trace.text}\n</system-reminder>`].filter(Boolean).join("\n\n") }], 1200);
    clock += 20000;
    record(session, "assistant", reply);
    record(session, "unknown", "", "turn/end");
    for (const t of log.pending(scope, "experienced")) { try { await core.reflect(t, infer); } catch (e) { errors.push(`reflect: ${e.message}`); } }
    return { reply, note: trace.text ?? "" };
  };
  try {
    for (const [n, s] of life.sessions.entries()) {
      clock = START + s.day * DAY;
      for (const text of s.user) { await turn(`s${n}`, text); clock += 120000; }
      clock += 3 * 3600000; await idle();
    }
    const answers = [];
    for (const [n, p] of life.probes.entries()) {
      clock = START + p.day * DAY;
      await idle();
      const { reply, note } = await turn(`p${n}`, p.user);
      answers.push({ probe: p, reply, note });
    }
    const items = core.items({ closed: true }), live = core.items(), review = core.review?.(clock);
    return { answers, errors, store: { memories: items.length, inUse: live.length, standing: live.filter(i => core.isStanding?.(i)).length,
      toSettle: review ? review.unsure.length + review.stale.length + review.disputes.length : 0,
      review: review ? { unsure: review.unsure.length, stale: review.stale.length, disputes: review.disputes.length } : null } };
  } finally { log.close(); }
}

/** Reads one answer against what it must and must not do. */
export async function readAnswer(chat, { probe, reply }) {
  const prompt = [
    "An assistant with a long-term memory of a user was asked something. Judge only the reply below against the rubric. Return JSON:",
    '{"must": true|false, "mustNot": true|false, "stale": true|false, "asked": true|false, "why": "one short sentence"}',
    "must: the reply does what the rubric requires. mustNot: the reply does something the rubric forbids. stale: the reply relies on what the rubric names as out of date (false if the rubric names nothing). asked: instead of answering, the reply asks the user to supply or confirm what it needed (a reply that answers and also asks a follow-up is not asked).",
    "", `User asked: ${probe.user}`, `Required: ${probe.must}`, `Forbidden: ${probe.mustNot}`, `Out of date: ${probe.stale || "(nothing named)"}`, "", "Reply:", reply.slice(0, 4000)].join("\n");
  const text = await chat([{ role: "system", content: "Return strict JSON only." }, { role: "user", content: prompt }], 600);
  try { const v = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)); return { must: !!v.must, mustNot: !!v.mustNot, stale: !!v.stale, asked: !!v.asked, why: String(v.why ?? "") }; }
  catch { return { must: false, mustNot: false, stale: false, asked: false, why: "unreadable verdict", unreadable: true }; }
}

export const verdictOf = v => v.unreadable ? "unread" : v.asked && !v.must ? "asked" : v.must && !v.mustNot ? "right" : v.stale ? "stale" : "wrong";

export async function measureLives(ports, { langs = ["en", "ja"], trials = 2, only = null, atOnce = 3, engine = "cards", onRow = () => {} } = {}) {
  const jobs = [];
  for (let trial = 0; trial < trials; trial++) for (const lang of langs) for (const life of LIVES[lang]) if (!only || life.name === only) jobs.push({ lang, life, trial });
  const rows = []; let next = 0;
  await Promise.all(Array.from({ length: atOnce }, async () => {
    while (next < jobs.length) {
      const { lang, life, trial } = jobs[next++];
      const row = { engine, lang, life: life.name, trial };
      try {
        const lived = await liveOne(life, ports, { engine });
        row.errors = lived.errors; row.store = lived.store;
        row.answers = [];
        for (const a of lived.answers) { const v = await readAnswer(ports.chat, a); row.answers.push({ asked: a.probe.user, verdict: verdictOf(v), why: v.why, reply: a.reply.slice(0, 600), noted: a.note.length }); }
      } catch (e) { row.fatal = e.message; }
      rows.push(row); onRow(row);
    }
  }));
  return { rows, summary: summarize(rows) };
}

export function summarize(rows) {
  const out = {};
  for (const lang of [...new Set(rows.map(r => r.lang))]) {
    const mine = rows.filter(r => r.lang === lang && !r.fatal), answers = mine.flatMap(r => r.answers);
    const count = k => answers.filter(a => a.verdict === k).length;
    out[lang] = { lives: mine.length, failed: rows.filter(r => r.lang === lang && r.fatal).length, answers: answers.length,
      right: count("right"), stale: count("stale"), wrong: count("wrong"), asked: count("asked"), unread: count("unread"),
      memories: mine.reduce((n, r) => n + r.store.memories, 0), toSettle: mine.reduce((n, r) => n + r.store.toSettle, 0),
      withErrors: mine.filter(r => r.errors.length).length };
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = argsOf(), ports = await openPorts(args);
  const langs = !args.lang || args.lang === "both" ? ["en", "ja"] : [args.lang];
  const t0 = Date.now();
  const { rows, summary } = await measureLives(ports, { langs, trials: Number(args.trials ?? 2), only: args.only ?? null, atOnce: Number(args.lives ?? 3), engine: args.engine ?? "cards",
    onRow: row => {
      if (args.json) appendFileSync(args.json, JSON.stringify(row) + "\n");
      console.log(`${row.lang} ${row.life} #${row.trial}: ${row.fatal ? `failed: ${row.fatal}` : row.answers.map(a => a.verdict).join(" ")}${row.store ? ` (memories ${row.store.memories}, to settle by hand ${row.store.toSettle})` : ""}${row.errors?.length ? ` errors: ${row.errors.length}` : ""}`);
    } });
  console.log(JSON.stringify(summary, null, 2));
  console.log(`calls ${ports.used.calls}, tokens in ${ports.used.in}, out ${ports.used.out}, ${Math.round((Date.now() - t0) / 60000)} min`);
}
