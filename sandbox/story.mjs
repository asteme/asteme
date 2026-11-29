// Six weeks with one user, played against the real notebook. The model's answers are scripted (what it would write after each conversation, and what it
// would put right when idle) and the embedder is the small situation vocabulary from the tests, so the run is deterministic and needs no network.
// What the code does with those answers is the real thing: it checks every quote against what was said, ends a line only by something said later,
// and refuses what does not check out.
//
// The demo narrates it; the panel preview reuses the state it leaves behind (client/preview/snapshot.mjs).
import { notebookWorld } from "../test/helpers.mjs";

export async function story(say = () => {}) {
  const w = notebookWorld(null);
  const { core, log, tick, read } = w;
  const page = title => core.pages().find(p => p.title === title);

  say("Week 1. The user talks about their life; Asteme writes it in its notebook.");
  const home = w.say("We live in Fukuoka, near Tenjin. It is a small flat on the fifth floor.", "intro");
  const work = w.say("I work as a nurse at the city hospital, on night shifts three times a week.", "intro");
  const mina = w.say("Our daughter Mina turns five in March and starts school in April.", "intro");
  const pills = w.say("I take medication for my thyroid every morning, eight o'clock.", "intro");
  const mail = w.say("When you write to my clients, plain words please, and the decision first.", "intro");
  const recipes = w.say("From now on, whenever I ask for a recipe, keep it under 30 minutes.", "intro");
  w.end("intro");
  await read([
    { op: "add", page: "Where they live", text: "Lives in Fukuoka, near Tenjin, in a small flat on the fifth floor", source: home.id, quote: "We live in Fukuoka, near Tenjin" },
    { op: "add", page: "Work", text: "Works as a nurse at the city hospital, night shifts three times a week", source: work.id, quote: "I work as a nurse at the city hospital" },
    { op: "add", page: "Mina", text: "Their daughter Mina turns five in March and starts school in April", source: mina.id, quote: "starts school in April", due: "2026-04-01" },
    { op: "add", page: "Health", text: "Takes thyroid medication every morning at eight", source: pills.id, quote: "medication for my thyroid", private: ["health"] },
    { op: "add", page: "Writing to clients", text: "Writes to clients in plain words, the decision first", source: mail.id, quote: "plain words please, and the decision first" },
    { op: "add", page: "asks", when: "the user asks for a recipe", text: "Keep it under 30 minutes", source: recipes.id, quote: "keep it under 30 minutes" },
    // The code does not stand behind this one: the words are not in the message.
    { op: "add", page: "Work", text: "Works nights on weekends too", source: work.id, quote: "every weekend as well" },
  ]);
  say("  six pages' worth of lines written; one edit refused because its quote is not in the message");

  tick(9);
  say("Week 2. A plan with a day, and a correction.");
  const race = w.say("I signed up for the half marathon in Fukuoka, it's on the 12th of April.", "run");
  const wrong = w.say("Mina is actually starting school in April at the school by the river, not the one near the station.", "run"); w.end("run");
  await read([
    { op: "add", page: "Running", text: "Signed up for the half marathon in Fukuoka on 12 April", source: race.id, quote: "half marathon in Fukuoka", due: "2026-04-12" },
    { op: "fix", page: page("Mina").id, line: 1, text: "Their daughter Mina turns five in March and starts school in April, at the school by the river", source: wrong.id, quote: "school by the river" },
  ]);

  tick(14);
  say("Week 4. The user moves.");
  const moved = w.say("We moved to Osaka for good, to a place near Tenma. I am at the Osaka city hospital now, on day shifts.", "move"); w.end("move");
  await read([
    { op: "end", page: page("Where they live").id, line: 1, source: moved.id, quote: "moved to Osaka for good", why: "moved to Osaka" },
    { op: "add", page: "Where they live", text: "Lives in Osaka, near Tenma", source: moved.id, quote: "a place near Tenma" },
  ]);

  tick(10);
  say("Week 6. Nobody is talking. Asteme goes back over the page that changed.");
  const night = await core.sleep({ budget: 12, infer: async (purpose, prompt) => {
    const on = title => prompt.includes(`[page ${page(title).id}]`);
    // What a model would put right: the job that changed with the move, and a clearer line about writing. And one edit the code will not make: Mina's page is
    // asked to be ended by something said before the line was last written.
    if (on("Work")) return { edits: [
      { op: "end", page: page("Work").id, line: 1, source: moved.id, quote: "I am at the Osaka city hospital now", why: "changed hospital and shifts" },
      { op: "add", page: page("Work").id, text: "Works as a nurse at the Osaka city hospital, on day shifts", source: moved.id, quote: "Osaka city hospital now, on day shifts" }] };
    if (on("Writing to clients")) return { edits: [{ op: "fix", page: page("Writing to clients").id, line: 1, source: mail.id, quote: "plain words please", text: "Writes to clients in plain words, the decision first, no jargon" }] };
    if (on("Mina")) return { edits: [{ op: "end", page: page("Mina").id, line: 1, source: mina.id, quote: "turns five in March", why: "not true any more" }] };
    return { edits: [] };
  } });
  say(`  gone over ${night.ran.length} pages; ${night.ran.reduce((n, r) => n + (r.report?.applied.length ?? 0), 0)} edits made, ${night.ran.reduce((n, r) => n + (r.report?.refused.length ?? 0), 0)} refused`);

  tick(4);
  return { ...w, home, mina, moved, page };
}
