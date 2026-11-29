// A DSH-free run of the whole loop: six weeks with one user, then the questions a person would ask of a notebook. Everything the adapter would
// supply (model answers, embeddings, scheduling) is scripted in story.mjs; what the notebook does with it is the real thing.
//
//   node sandbox/demo.mjs
import { story } from "./story.mjs";

const print = line => console.log(line);
const { core, log, page } = await story(print);

print("\nWhat is in its notebook now");
for (const p of core.pages()) {
  print(`  ${p.title}`);
  for (const l of p.lines) print(`    ${l.ended ? "before" : "holds "}  ${l.private ? "(private)" : l.text}  (${l.from}${l.ended ? ` to ${l.ended.at}` : ""})`);
}

print("\nWhy does it think she lives in Osaka?");
const osaka = core.why(`${page("Where they live").id}#2`);
for (const s of osaka.supports) print(`  rests on the user's words: "${s.quote}"`);

print("\nWhat happened to the old address?");
const fukuoka = core.why(`${page("Where they live").id}#1`);
print(`  "${fukuoka.item.text}" is ${fukuoka.item.status}, ended by: "${fukuoka.against[0].quote}"`);
print(`  history: ${fukuoka.history.map(h => `${h.why}${h.ended ? ` (ended ${h.ended})` : ""}`).join(" -> ")}`);

print("\nWhat did it do, day by day?");
for (const a of core.activity().slice(0, 6)) print(`  ${new Date(a.at).toISOString().slice(0, 10)}  ${a.op}  ${a.page}: ${a.private ? "(private)" : a.text}  [${a.by}]`);

print("\nWhat did it refuse?");
for (const [reason, n] of Object.entries(core.edits().refused)) print(`  ${n}: ${reason}`);

print("\nThe charter in force (experience cannot change it)");
const charter = core.charter();
print(`  purpose: ${charter.purpose}`);
print(`  ${charter.charterIsDefault ? "these are the defaults; the user has not written their own" : "written by the user"}`);

log.close();
