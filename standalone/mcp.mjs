#!/usr/bin/env node
// ASTEME as an MCP server over stdio, so any agent that speaks MCP can use
// it as memory. Configuration comes from the environment:
//
//   ASTEME_DB            path of the store (default ./asteme.sqlite)
//   ASTEME_LLM_URL       OpenAI-compatible base URL for the generative model   (with _KEY, _MODEL)
//   ASTEME_EMBED_URL     OpenAI-compatible base URL for embeddings             (with _KEY, _MODEL)
//                          without it, the local multilingual model is used if @huggingface/transformers is installed
//
// The agent calls asteme_recall with each user message before answering (no model is asked), and asteme_observe with its reply afterwards.
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import { openBrain } from "./brain.mjs";

const text = value => ({ content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value) }] });
const str = description => ({ type: "string", description });
export const TOOLS = [
  { name: "asteme_recall", description: "Call with each user message before answering. Records the message and returns what memory adds to the reply, as a note to follow.",
    inputSchema: { type: "object", properties: { message: str("The user's message, word for word"), session: str("Conversation id") }, required: ["message"] },
    run: (brain, a) => brain.recall(a).then(r => r.note ? `${r.note}\n\n(request ${r.request})` : `Nothing from memory applies. (request ${r.request})`) },
  { name: "asteme_observe", description: "Call after answering, with the reply as sent. This is what memory learns from.",
    inputSchema: { type: "object", properties: { reply: str("The reply as sent"), session: str("Conversation id") }, required: ["reply"] },
    run: (brain, a) => brain.observe(a) },
  { name: "asteme_search", description: "Search the notebook (its pages, lines that no longer hold included) and the record of earlier conversations as it was said, by meaning and by words.",
    inputSchema: { type: "object", properties: { query: str("What to look for") }, required: ["query"] }, run: (brain, a) => brain.search(a.query) },
  { name: "asteme_why", description: "What one line of the notebook rests on: the user's own words it was written from, what ended or corrected it, and how its page changed.",
    inputSchema: { type: "object", properties: { id: str("Line id") }, required: ["id"] }, run: (brain, a) => brain.why(a.id) },
  { name: "asteme_amend", description: "Correct or end one line because the user asked for that in the message you just recalled with. A corrected line keeps what it said before; an ended one stays as what was so before.",
    inputSchema: { type: "object", properties: { request: str("The request id returned by asteme_recall"), id: str("Line id"), action: { type: "string", enum: ["correct", "close"] }, text: str("The corrected line, for correct"), quote: str("The user's exact words that ask for this; they must speak of that line") }, required: ["request", "id", "action"] },
    run: (brain, a) => brain.amend(a) },
  { name: "asteme_rest", description: "Idle work: write finished turns into the notebook and put changed pages right. Call when the conversation pauses.",
    inputSchema: { type: "object", properties: {} }, run: brain => brain.rest() },
];

/** Answers one JSON-RPC message. Returns the reply object, or null for a notification. */
export async function handle(brain, message) {
  const { id, method, params } = message ?? {};
  const reply = result => ({ jsonrpc: "2.0", id, result }), fail = (code, text) => ({ jsonrpc: "2.0", id, error: { code, message: text } });
  if (id === undefined || id === null) return null;
  if (method === "initialize") return reply({ protocolVersion: params?.protocolVersion ?? "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "asteme", version: "0.14.0-rc.1" } });
  if (method === "ping") return reply({});
  if (method === "tools/list") return reply({ tools: TOOLS.map(({ run, ...tool }) => tool) });
  if (method === "tools/call") {
    const tool = TOOLS.find(t => t.name === params?.name);
    if (!tool) return fail(-32602, "Unknown tool");
    try { return reply(text(await tool.run(brain, params.arguments ?? {}))); }
    catch (e) { return reply({ ...text(e.message), isError: true }); }
  }
  return fail(-32601, "Method not found");
}

export function serve(brain, input = process.stdin, output = process.stdout) {
  const lines = createInterface({ input });
  lines.on("line", async line => {
    if (!line.trim()) return;
    let message;
    try { message = JSON.parse(line); } catch { return output.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }) + "\n"); }
    const answer = await handle(brain, message);
    if (answer) output.write(JSON.stringify(answer) + "\n");
  });
  return lines;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const env = process.env, { chatInfer, httpEmbed } = await import("./ports.mjs");
  const infer = env.ASTEME_LLM_URL ? chatInfer({ url: env.ASTEME_LLM_URL, key: env.ASTEME_LLM_KEY, model: env.ASTEME_LLM_MODEL }) : null;
  let embed = env.ASTEME_EMBED_URL ? httpEmbed({ url: env.ASTEME_EMBED_URL, key: env.ASTEME_EMBED_KEY, model: env.ASTEME_EMBED_MODEL }) : null;
  if (!embed) embed = (await import("../src/embedding.mjs")).localEmbeddings();
  const brain = openBrain({ path: env.ASTEME_DB ?? "asteme.sqlite", infer, embed });
  serve(brain).on("close", () => brain.close());
}
