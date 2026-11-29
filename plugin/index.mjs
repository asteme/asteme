import z from "@deepseek-ai/schemastery";
import { defineTool } from "@deepseek-ai/dsh-tools";
import { Host } from "./host.mjs";
import { registerSettings } from "./settings.mjs";
import { personaPrompt, experiencePrompt, withoutDefaultIdentity, withoutAsteme, mannerPrompt } from "./prompt.mjs";
import { memoryTools } from "./tools.mjs";

export const name = "asteme";
// Only what Asteme cannot work without is required here. A service that may
// be absent (sessionController, to start a DSH session of its own to hand work
// to; speechToText, DSH's voice input) is asked for with ctx.get() at the
// moment it is used: naming it here would keep the whole plugin from starting
// on a DSH that does not have it.
export const inject = ["sessions", "agents", "sessionPersistence", "systemPrompt", "tools", "llm"];
// roundCalls: how many pieces of background work one round may ask the model for (1 to 5).
// roundEveryMs: the pause between rounds that did something.
// sleepIntervalMs: how often the pages that changed are gone over.
// The defaults suit real use; a test run can shorten them to see the notebook put right within minutes.
// Nothing is asked of a model while a reply waits: the notebook's pages are put in front by closeness, so there is no limit for it.
export const Config = z.object({
  dataDirectory: z.string(),
  userId: z.string(),
  agentId: z.string(),
  projectId: z.string(),
  enabled: z.boolean().default(true),
  learningProvider: z.string(),
  learningModel: z.string(),
  // timeoutMs bounds a background call (writing the notebook after a turn, going over a page).
  timeoutMs: z.number().min(1000).max(900000).default(240000),
  // A daily copy of the store under backups/. 0 turns it off.
  backupEveryHours: z.number().min(0).default(24),
  backupKeep: z.number().min(1).default(14),
  roundCalls: z.number().min(1).max(5).default(1),
  roundEveryMs: z.number().min(10000).default(30000),
  sleepIntervalMs: z.number().min(1000).default(600000),
});
export async function apply(ctx, input) {
  const host = new Host(ctx, input);
  ctx.effect(() => () => host.close(), "asteme.lifecycle");
  ctx.on("tools/result", (exec, result) => host.toolResult(exec, result));
  ctx.on("session/event", (session, event) => host.onEvent(session, event));
  ctx.on("agent/created", ({ agent }) => host.created(agent));
  ctx.on("agent/status", ({ agent, status }) => host.status(agent, status));
  ctx.on("agent/disposed", ({ agent }) => {
    host.agents.delete(agent.id);
    host.views.delete(agent);
  });
  ctx.on("agent/pre-step", async (payload, next) => {
    const decision = await next();
    if (decision.kind === "enter")
      await host.prepare(
        payload.agent,
        decision.messages,
        payload.signal,
        payload.modelSelection,
      );
    return decision;
  });
  // A session Asteme started to hand work to is a pair of hands, not Asteme: it keeps DSH's own identity and is given nothing of Asteme's (no name,
  // no way of speaking, no instructions about memory). What the tools do is in plugin/tools.mjs.
  const tools = memoryTools(host), { hand, asksFor } = tools;
  ctx.on("system-prompt/assemble", async (_assembly, context, next) => {
    const assembly = await next();
    if (hand(context?.agent?.session?.id)) return { ...assembly, sections: withoutAsteme(assembly.sections) };
    return { ...assembly, sections: withoutDefaultIdentity(assembly.sections) };
  });
  ctx.effect(
    () =>
      ctx.systemPrompt.section({
        name: "asteme:adopted-persona",
        order: ctx.systemPrompt.getSectionOrder("HARNESS_IDENTITY"),
        interpolate: false,
        text: (context) => { const way = mannerPrompt(host.log), id = context?.agent?.session?.id; if (!hand(id)) host.spoke(id, !!way);
          // The standing asks for this session (asksFor, above). Its project may not be known yet (it is worked out while the session is first read): the
          // asks are then given by the stricter rule, and the project is looked up now so that the next reply goes by it.
          if (id && !hand(id) && !host.projects?.has(id) && context?.agent?.session) host.track(context.agent.session).catch(() => {});
          return personaPrompt(host.core.core(), asksFor(context?.agent?.session, tools.present(context?.agent))) + way; },
      }),
    "asteme.profile",
  );
  ctx.effect(
    () =>
      ctx.systemPrompt.section({
        name: "asteme:use-notes",
        order: 130,
        interpolate: false,
        text: () => experiencePrompt,
      }),
    "asteme.instructions",
  );
  ctx.effect(
    () =>
      ctx.systemPrompt.context({
        name: "asteme:runtime-identity",
        order: 824,
        interpolate: false,
        text: ({ modelSelection }) => modelSelection?.model
          ? `Current runtime: DeepSeek Harness. Conversation model: ${modelSelection.model}.`
          : "",
      }),
    "asteme.runtime-identity",
  );
  // The per-turn note is delivered by WorkingSurface as a runtime-context
  // message, the same shape DSH uses for its own per-turn reminders. Keeping a
  // second copy in the system prompt would change the cached prefix on every
  // turn, so there is no systemPrompt.context section for notes.
  ctx.tools.register(
    defineTool({
      name: "asteme_search",
      description:
        "Search your notebook (its pages, lines that no longer hold included) and the record of earlier conversations, when the pages put in front of you are not enough.",
      parameters: { query: { type: "string", required: true } },
      output: {
        schema: { type: "object", additionalProperties: true },
        render: (_args, value) => [
          { type: "text", text: JSON.stringify(value) },
        ],
      },
      isConcurrencySafe: () => true,
      // Tool results must survive JSON unchanged, or the host refuses them.
      execute: tools.search,
    }),
  );
  ctx.tools.register(
    defineTool({
      name: "asteme_why",
      description:
        "Show what one line of the notebook rests on: the user's own words it was written from, the words that ended it or corrected it, and how its page changed. A round of the record is word for word what was said. Use it when asked why you believe or did something.",
      parameters: { id: { type: "string", required: true } },
      output: {
        schema: { type: "object", additionalProperties: true },
        render: (_args, value) => [
          { type: "text", text: JSON.stringify(value) },
        ],
      },
      isConcurrencySafe: () => true,
      execute: tools.why,
    }),
  );
  ctx.tools.register(defineTool({
    name: "asteme_amend", description: "Correct or end one line of your notebook because the user asked for that in their current message. Find the line with asteme_search first. action \"correct\" replaces its text and keeps the old one with it; action \"close\" ends it (it stays as what was so before). The user's current message is what the change rests on, so it works only for what they have just said; give in \"quote\" their exact words that ask for it (they must speak of that line). This is the only way to change memory: never open or edit the memory database or its files.",
    parameters: { id: { type: "string", required: true }, action: { type: "string", required: true }, text: { type: "string" }, quote: { type: "string" } },
    output: { schema: { type: "object", additionalProperties: true }, render: output => [{ type: "text", text: output.closed ? "Ended." : "Corrected." }] },
    isConcurrencySafe: () => false,
    execute: tools.amend,
  }));
  ctx.tools.register(defineTool({
    name: "asteme_private", description: "Mark this conversation private when the user asks that it not be remembered (or take the mark off when they ask). While private, nothing said here is read into memory and nothing from memory is brought into it. What was already learned earlier in the conversation stays.",
    parameters: { on: { type: "boolean", required: true } },
    output: { schema: { type: "object", additionalProperties: true }, render: output => [{ type: "text", text: output.private ? "This conversation is private now." : "This conversation is remembered again." }] },
    isConcurrencySafe: () => false,
    execute: tools.private,
  }));
  ctx.tools.register(defineTool({
    name: "asteme_note", description: "Record one short factual premise of a decision you are making, with the ids of any lines, asks or rounds put in front of you that it rests on. This does NOT save anything to memory: what the user tells you is written in the notebook by itself after the reply, with no tool call. Do not call this to remember a preference or a fact. This is an observation trace, not memory editing or private reasoning.",
    parameters: { text: { type: "string", required: true }, items: { type: "array", items: { type: "string" } } },
    output: { schema: { type: "object", additionalProperties: true }, render: output => [{ type: "text", text: output.recorded ? "Premise recorded." : output.note }] },
    isConcurrencySafe: () => true,
    execute: tools.note,
  }));
  registerSettings(ctx, host);
  await host.start();
}
export default { name, inject, Config, apply };
