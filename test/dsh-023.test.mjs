// What Asteme takes from DSH 0.2.3: its own reading aloud (ctx.textToSpeech) and its one place for DeepSeek credentials (ctx.deepseekAuth), used
// when they are there and not needed when they are not; and the Session panel's view of one conversation.
import test from "node:test";
import assert from "node:assert/strict";
import { dshVoiceAuth, dshSpeech, firstVoice, fitted } from "../plugin/voice.mjs";
import { deepseekVoice } from "../brain/voice.mjs";
import { sessionDetail } from "../plugin/settings.mjs";
import { notebookWorld, scope } from "./helpers.mjs";

const ctxOf = services => ({ get: name => services[name] ?? null });
const collect = async stream => { const parts = []; for await (const chunk of stream) parts.push(...chunk); return parts; };

test("a reading is signed in through DSH's DeepSeek authentication where DSH has it, and sent where it says", async () => {
  const asked = [];
  const deepseekAuth = { authorize: async request => { asked.push(request); return { kind: "account", endpoint: "https://chat.example/v1/tools/tts", headers: { "x-dsh-auth-token": "tok" }, reject: async () => { asked.push("rejected"); } }; } };
  const auth = dshVoiceAuth(ctxOf({ deepseekAuth }), () => ({ provider: "deepseek-account" }));
  const granted = await auth("https://api.deepseek.com/v1/tools");
  assert.equal(granted.endpoint, "https://chat.example/v1/tools/tts");
  assert.deepEqual(granted.headers, { "x-dsh-auth-token": "tok" });
  assert.deepEqual(asked[0].accepts, ["account", "api-key"]);
  assert.equal(asked[0].route, "deepseek-account");

  const sent = [];
  const voice = deepseekVoice({ auth, fetch: async (url, init) => { sent.push({ url, headers: init.headers }); return { ok: false, status: 401, json: async () => ({ error: { message: "expired" } }) }; } });
  await assert.rejects(voice.speak("hello"), /401/);
  assert.equal(sent[0].url, "https://chat.example/v1/tools/tts");
  assert.equal(sent[0].headers["x-dsh-auth-token"], "tok");
  assert.ok(asked.includes("rejected"), "a refused credential is told to DSH");
  // Without DeepSeek authentication (DSH before 0.2.3), the headers alone, sent to Asteme's own address.
  const old = await dshVoiceAuth(ctxOf({ credentials: { resolve: async () => ({ value: "sk-1" }) } }), () => ({ provider: "deepseek" }))("https://api.deepseek.com/v1/tools");
  assert.deepEqual(old, { authorization: "Bearer sk-1" });
  assert.equal(await dshVoiceAuth(ctxOf({ deepseekAuth: { authorize: async () => undefined } }))("x"), null, "no credential, no voice");
});

function speechService({ phase = "ready", voices = ["stella", "tide"], saved = "tide", max = 40 } = {}) {
  const calls = [];
  return { calls, service: {
    snapshot: () => ({ selected: "deepseek-tts", providers: [{ id: "deepseek-tts", name: "DeepSeek", location: "cloud", audio: { encoding: "pcm-s16le", sampleRate: 24000 }, maxCharacters: max, voices,
      availability: phase === "ready" ? { phase } : { phase, reason: "sign-in-required" }, voice: saved }] }),
    resolve: request => { calls.push(request); return { ...request, voice: request.voice ?? saved }; },
    synthesize: async function* (spec) { calls.push(spec); yield new Uint8Array([1, 2]); yield new Uint8Array([3]); },
  } };
}

test("with DSH's reading aloud on, Asteme reads through it: the provider and voice chosen in DSH, a voice the page names when it is offered", async () => {
  const { service, calls } = speechService();
  const voice = dshSpeech(ctxOf({ textToSpeech: service }), { same: () => true });
  assert.deepEqual(voice.state(), { maker: "deepseek", voices: ["stella", "tide"], voice: "tide", same: true });
  const said = await voice.speak("First sentence here. Second sentence that goes past the limit.", { voice: "stella" });
  assert.equal(said.type, "audio/pcm");
  assert.equal(said.rate, 24000);
  assert.deepEqual(await collect(said.body), [1, 2, 3]);
  assert.equal(calls[0].text, "First sentence here.", "cut to what the provider takes, at a sentence");
  assert.equal(calls[0].voice, "stella");
  await voice.speak("Hi", { voice: "nobody" });
  assert.equal(calls.at(-1).voice, undefined, "a voice the provider does not offer is not asked for: DSH reads with the one saved there");

  const off = dshSpeech(ctxOf({ textToSpeech: speechService({ phase: "unavailable" }).service }));
  assert.equal(off.state(), null);
  assert.equal(off.why(), "no-key");
  assert.equal(dshSpeech(ctxOf({})).state(), null, "without the bundle there is nothing to read with");
});

test("the first voice that can read now is the one the page is told of and the one that reads", async () => {
  const silent = { state: () => null, why: () => "no-key", speak: async () => { throw Error("not this one"); } };
  const ready = { state: () => ({ maker: "deepseek", voices: ["stella"] }), speak: async text => ({ said: text }) };
  const voice = firstVoice(silent, ready);
  assert.equal(voice.state().maker, "deepseek");
  assert.deepEqual(await voice.speak("x"), { said: "x" });
  assert.equal(firstVoice(silent).state(), null);
  assert.equal(firstVoice(silent).why(), "no-key");
  assert.equal(fitted("abc", 10), "abc");
});

test("the Session panel is told what was in front of this conversation's last reply and what was written from it", async t => {
  const w = notebookWorld(t);
  const moved = w.say("We moved to Osaka last month.", "chat"); w.end("chat");
  const ask = w.say("From now on, keep answers short.", "other"); w.end("other");
  await w.read(() => [{ op: "add", page: "Where they live", text: "Lives in Osaka", source: moved.id, quote: "moved to Osaka" },
    { op: "add", page: "asks", when: "always", text: "Keep answers short", source: ask.id, quote: "keep answers short" }].filter(e => w.log.event(e.source)));
  w.tick(1);
  const asked = w.say("Where should we go this weekend near home?", "chat");
  await w.core.prepare({ request: asked, recent: [asked] });
  const detail = sessionDetail({ log: w.log, core: w.core }, "chat", scope.projectId);
  assert.deepEqual(detail.reply.pages.map(p => p.title), ["Where they live"]);
  assert.deepEqual(detail.reply.asks.map(a => a.text), ["Keep answers short"]);
  assert.equal(detail.written.count, 1);
  assert.equal(detail.written.newest[0].text, "Lives in Osaka");
  const elsewhere = sessionDetail({ log: w.log, core: w.core }, "other", scope.projectId);
  assert.equal(elsewhere.reply, null, "no reply was read for that conversation");
  assert.equal(elsewhere.written.newest[0].standing, true);
});
