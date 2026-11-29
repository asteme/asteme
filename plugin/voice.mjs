// What a reading aloud is sent with, from what DSH already holds.
//
// From DSH 0.2.3 there are two things in DSH to lean on, each used when it is there:
//   - its own speech synthesis (`ctx.textToSpeech`, the read-aloud bundle): the provider the person chose in DSH, with the voice they saved there,
//     signed in the way DSH signs in. Asteme reads through it when it is on and ready.
//   - its one place for DeepSeek credentials (`ctx.deepseekAuth`): the account sign-in or the API key, ordered by DSH, for Asteme's own reading
//     through DeepSeek's text-to-speech when DSH's synthesis is not on.
// Before 0.2.3 neither exists, and Asteme does what DSH's own web tools did: the account's token when the conversation thinks with the DeepSeek
// account, otherwise the API key kept in DSH's credentials (or, where DSH has no credentials service, in the environment it was started from).
// No secret is kept here: it is asked for at each reading.
const KEY = "DEEPSEEK_API_KEY", ACCOUNT = "deepseek-account";

const service = (ctx, name) => { try { return ctx.get(name) ?? null; } catch { return null; } };

/**
 * The credential of one reading through DeepSeek's text-to-speech: `{ headers, endpoint }` from DSH's DeepSeek authentication where it is there,
 * else the headers alone (the caller then sends to its own address), or null when DSH holds no DeepSeek credential.
 */
export const dshVoiceAuth = (ctx, speaking = () => null, env = process.env) => async (base) => {
  const auth = service(ctx, "deepseekAuth");
  if (auth?.authorize) {
    try {
      const granted = await auth.authorize({ consumer: "dsh-asteme", accepts: ["account", "api-key"], billing: "auto", route: speaking()?.provider, destination: { path: "/v1/tools/tts" } });
      return granted ? { headers: { ...granted.headers }, endpoint: granted.endpoint, reject: granted.reject } : null;
    } catch { return null; }
  }
  try { const account = service(ctx, "deepseekAccount"); if (speaking()?.provider === ACCOUNT && account?.resolveToken) { const token = await account.resolveToken(base); if (token) return { "x-dsh-auth-token": token }; } } catch { /* then the key */ }
  try { const credentials = service(ctx, "credentials"), value = credentials?.resolve ? (await credentials.resolve(KEY))?.value : env[KEY]; return value ? { authorization: `Bearer ${value}` } : null; } catch { return null; }
};

/** The longest start of a text that fits in `max` characters, ended at a sentence where one ends close enough. */
export const fitted = (text, max) => {
  const t = String(text ?? "");
  if (!(max > 0) || t.length <= max) return t;
  const cut = t.slice(0, max), end = Math.max(...[...cut.matchAll(/[.!?。！？\n]/g)].map(m => m.index + 1), 0);
  return end > max * 0.3 ? cut.slice(0, end) : cut;
};

/**
 * DSH's own speech synthesis as a voice to lend, while the read-aloud bundle is on and its provider is ready. It reads with the provider the person
 * chose in DSH; a voice Asteme's page names is used when that provider offers it, else the voice saved in DSH.
 */
export function dshSpeech(ctx, { same = () => false } = {}) {
  const tts = () => service(ctx, "textToSpeech");
  const provider = () => {
    const s = tts();
    if (!s?.snapshot) return null;
    try { const snap = s.snapshot(); return snap.providers.find(p => p.id === snap.selected) ?? null; } catch { return null; }
  };
  return {
    state: () => {
      const p = provider();
      if (!p || p.availability?.phase !== "ready") return null;
      // DeepSeek's own voices are named as DeepSeek's on the page; any other is a lent service, or a voice on this computer.
      return { maker: String(p.id).startsWith("deepseek") ? "deepseek" : p.location === "host-local" ? "local" : "service", voices: [...p.voices], voice: p.voice,
        same: p.location === "host-local" || !!same() };
    },
    why: () => (provider()?.availability?.reason === "sign-in-required" ? "no-key" : null),
    async speak(text, { voice, signal } = {}) {
      const s = tts(), p = provider();
      if (!s || !p || p.availability?.phase !== "ready") throw new Error("DSH's reading aloud is not on");
      const spec = s.resolve({ text: fitted(text, p.maxCharacters), ...(voice && p.voices.includes(voice) ? { voice } : {}) });
      const stop = signal ?? new AbortController().signal;
      const stream = s.synthesize(spec, stop);
      // The page plays raw samples as they come, whichever maker made them.
      return { type: "audio/pcm", rate: p.audio?.sampleRate ?? 24000, body: ReadableStream.from(stream) };
    },
  };
}

/** The first of several voices that can read now: the page asks, and is answered by the same one that will read. */
export function firstVoice(...voices) {
  const ready = () => voices.find(v => v?.state?.()) ?? null;
  return {
    state: () => ready()?.state() ?? null,
    why: () => { for (const v of voices) { const w = v?.why?.(); if (w) return w; } return null; },
    speak: (text, options) => { const v = ready(); if (!v) throw new Error("No voice was lent here"); return v.speak(text, options); },
  };
}
