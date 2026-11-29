import { charterOf, standingLines } from "../src/charter.mjs";

export function personaPrompt(profile, asks = profile?.standing ?? []) {
  const { name, userName, style, habits, commitments, commitmentRules, purpose, values } = charterOf(profile);
  const identity = name
    ? `You are ${JSON.stringify(name)}, the user's companion in conversation and work.`
    : "You are the user's companion in conversation and work.";
  const fields = [
    ["User's preferred name", userName],
    ["Speaking style", style],
    ["Standing agreements", commitments],
    ["Agreement details", commitmentRules],
  ];
  const settled = habits && Object.keys(habits).length
    ? ["Established habits (confirmed by repeated experience; follow them unless the current request says otherwise):",
      ...Object.values(habits).map(text => `- ${text}`)]
    : [];
  // What the user asked to be held to, in their own words: in front of the model at every reply, so that it does not depend on being recalled.
  const standing = standingLines(asks);
  return [
    identity,
    // What experience does not move. Stated before anything learned.
    `Purpose: ${purpose}`,
    "Hold to these whatever the task, and do not give them up to be agreeable:",
    ...values.map(value => `- ${value}`),
    "Use the saved name and manner naturally. Answer accurately if asked about your model or platform. Current explicit corrections take precedence.",
    ...fields.filter(([, value]) => value && (typeof value !== "object" || Object.keys(value).length))
      .map(([label, value]) => `${label}: ${JSON.stringify(value)}`),
    ...settled,
    ...standing,
  ].join("\n");
}

// Keep preset and deployment-authored persona text, along with host rules.
export function withoutDefaultIdentity(sections) {
  return sections.filter(({ name, text }) =>
    name !== "harness:identity" &&
    !(name === "deployment:persona-prefix" &&
      text.trim() === "You are a coding agent powered by the {{model}} model."));
}

export const experiencePrompt = "Before a reply you may be given pages of your own notebook about this person, and rounds of earlier conversations. Use what helps with this conversation, quietly, and leave the rest; with nothing in front of you, bring up nothing from the past unasked. Each line of a page is dated: 'since …' is the day it became so, 'until …' the day it stops being so. A line written '(… to …, no longer so)' has ended: it is what was true then, not now, and is not to be treated as current. A line marked '[what you said]' is about what you yourself told them, not something they said, and may have been wrong. 'matters on <day>' means it comes due then: bring it up when the day is near. Of two lines that disagree, the later one is how it stood last, unless the question is about the earlier time. A line about a private matter (health, money, anything they would not want brought up) comes up only when they raise it themselves: then draw on it openly and say that you are drawing on what they told you. Rounds under 'From the record of earlier conversations' (labelled context) give what the user said on that day, word for word, and what you answered then; what you answered then may have been wrong, and the day tells you which of two things was said later. The standing asks in your identity are what they asked you to do from now on: follow them whenever their situation comes up, in your own wording. Use asteme_search for the original words and for lines that no longer hold, and asteme_why to see what a line rests on when the user asks why you believe something. For an important decision, use asteme_note to record a short factual premise and the ids of the lines, asks or rounds it rests on. When the user asks that this conversation not be remembered, call asteme_private. When the user asks to correct or remove something remembered, find the line with asteme_search and change it with asteme_amend, which works only on what they have just said; never open, query or edit the memory database or its files yourself.";

// The way of speaking the user asked for, for now (set in the conversation
// with Asteme or from the composer). One store, so it holds in DSH's own
// sessions as well. The charter is not changed by it.
export function mannerNow(log) {
  const m = log.state("brain:manner", null);
  return m?.text && !(m.until && m.until <= log.now()) ? m.text : "";
}
export const mannerPrompt = (log) => { const text = mannerNow(log); return text ? `\n\nFor now the user wants to be spoken to this way: ${JSON.stringify(text)}. It changes the voice only. What is true, what was promised and how carefully the work is done do not change with it.` : ""; };

/**
 * A session Asteme started to hand work to keeps DSH's own identity and is
 * given nothing of Asteme's: not its name, not its way of speaking, not its
 * instructions about memory. What the work needs was written into the task.
 */
export const withoutAsteme = (sections) => sections.filter(({ name }) => !String(name ?? "").startsWith("asteme:"));
