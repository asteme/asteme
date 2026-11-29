// What the tools Asteme gives the agent do, apart from how DSH registers them (plugin/index.mjs), so that they can be tried without a host.
// Each takes the host (its notebook is `host.core`, its store `host.log`) and the call, and answers what the tool returns.
import { plain } from "../src/archive.mjs";
import { isRound } from "../src/record.mjs";

// A session Asteme started to hand work to is a pair of hands, not Asteme: it is given nothing of Asteme's.
export const CLOSED = { closed: "This session does a task for Asteme and was given what the task needs. Memory is not opened from here; say what is missing in your answer." };
export const handOf = host => sessionId => !!sessionId && (host.log.state("brain:hands", []) ?? []).includes(sessionId);

const delegatedOf = session => session?.origin === "subagent" || !!session?.parentSession || (session?.delegationDepth ?? 0) > 0;
// Whether memory is switched off for some project: when the project of a session is not known yet, this is what decides, so that a project the person
// left out is never read from because its name had not arrived.
const anyProjectOff = host => !!host.log.db.prepare("SELECT 1 FROM state WHERE key LIKE 'project-off:%' AND data='true' LIMIT 1").get();
export const WHY = {
  off: "Memory is switched off, so nothing is brought from it.",
  delegated: "This session does a task for another agent and is given nothing from memory.",
  project: "Memory is switched off for this project, so nothing is brought from it.",
  private: "This conversation is private, so nothing is brought from memory into it.",
};

/**
 * Why nothing from memory may be brought into this session, as a plain sentence, or null when something may. Memory switched off, a session another
 * agent started for a piece of its work (the one it works for may be private), a project the person left out and a private conversation are each
 * given nothing. A session whose project is not known yet is held to the same rule as far as it can be: it is not read from while any project is
 * switched off (it may be that one), and it is shown nothing of a project that keeps to itself.
 */
export const withheldOf = host => (session, project = host.projects?.get(session?.id)) => {
  const id = session?.id;
  if (host.config.enabled === false) return WHY.off;
  if (delegatedOf(session) || (id && host.log.excludes(id))) return WHY.delegated;
  if (project === undefined ? anyProjectOff(host) : host.core.projectOff(project)) return WHY.project;
  return (id ? host.core.quiet(id, project) : host.core.quietByDefault()) ? WHY.private : null;
};

/**
 * What the user asked to be held to is in front of the agent in every session, like its name and its agreements: a private session is
 * given none of it, nor is any session while memory is off, and one kept to a project is shown only there. A session another agent started
 * for a piece of its work is given none either (nothing is recalled for it, and the one it works for may be private): the agent that started
 * it holds them. The persona and asteme_why both go by this. Where the project of the session is not known yet, the asks are those that no project
 * keeps to itself (`here: null`), and none while a project is switched off.
 */
export const asksOf = host => (session, present = "") => {
  const project = host.projects?.get(session?.id);
  // A private ask is among them only when the user's present message speaks of its matter; with no message known yet, it is not.
  return withheldOf(host)(session, project) ? [] : host.core.standingAsks({ here: project ?? null, present: present ?? "" });
};
/** The words of the user's message this agent is answering now ("" when none is recorded yet). */
export const presentOf = host => agent => { const id = host.views?.get(agent)?.event; return (id && host.log.event(id)?.content) || ""; };

export function memoryTools(host) {
  const hand = handOf(host), asksFor = asksOf(host), present = presentOf(host), withheld = withheldOf(host), closed = exec => hand(exec?.agent?.session?.id);
  // The session's project, looked up first when it is not known yet.
  const projectOf = async exec => {
    const session = exec?.agent?.session, id = session?.id;
    let project = host.projects?.get(id);
    if (project === undefined && id && !delegatedOf(session) && typeof host.track === "function") project = (await host.track(session).catch(() => null))?.scope?.projectId;
    return project;
  };
  // Why the session may be given nothing from memory (null when it may).
  const held = async exec => withheld(exec?.agent?.session, await projectOf(exec));
  return {
    hand, asksFor, present,
    /** The pages (lines that no longer hold too) and the record, by meaning and by words. */
    search: async (args, exec) => {
      if (closed(exec)) return CLOSED;
      const away = await held(exec);
      return away ? { lines: [], rounds: [], sources: [], note: away } : plain(await host.search(exec.agent, args.query));
    },
    /** What a line rests on; a round of the record is word for word what was said. */
    why: async (args, exec) => {
      if (closed(exec)) return CLOSED;
      const away = await held(exec);
      if (away) return { note: away };
      // A round of the record is what was said, given word for word in the note: there is nothing behind it to show.
      if (isRound(args.id)) return plain({ id: args.id, kind: "record", rests: "This is a round of an earlier conversation, given word for word in the note. It is what was said that day; nothing else stands behind it." });
      // Only a line that may be seen in this conversation: another project's that keeps to itself, or a private line the user's present message
      // does not speak of, is not known here.
      const now = present(exec?.agent);
      const why = host.core.why(args.id, { here: (await projectOf(exec)) ?? null, present: now });
      if (!why) throw new Error("Unknown line");
      const { item, history, supports, against, was } = why;
      // Whether it is in front of this session's replies, by the rule the persona is written by: only so many fit, and none where nothing is.
      const front = host.core.isStanding(item) && asksFor(exec?.agent?.session, now).some(a => a.id === item.id);
      return plain({ id: item.id, page: item.page, text: item.text, status: item.status, since: item.learnedAt, ...(item.endedAt ? { endedAt: item.endedAt } : {}),
        ...(item.standing ? { standing: front ? "The user asked for this to hold from now on; it is kept in front of replies here, not recalled."
          : "The user asked for this to hold from now on. It is not in front of replies here (more such asks than fit, or none is put in front in this conversation); it is recalled like any page." } : {}),
        supports, against, was, history: history.slice(-6) });
    },
    /** Corrects or ends a line, on the ground of the user's current message. */
    amend: async (args, exec) => {
      if (closed(exec)) return CLOSED;
      const away = await held(exec);
      if (away) throw new Error(`Nothing was changed. ${away}`);
      const event = host.views.get(exec.agent)?.event;
      if (!event) throw new Error("No current recorded request");
      return plain(host.core.userAmend(args.id, { action: args.action, text: args.text, quote: args.quote }, event, { here: (await projectOf(exec)) ?? null }));
    },
    /** A premise of a decision, resting on lines of the pages put in front of the reply, asks, or rounds. */
    note: async (args, exec) => {
      const away = await held(exec);
      if (away) return { recorded: false, note: away };
      const request = host.views.get(exec.agent)?.request;
      if (!request) throw new Error("No current recorded request");
      const trace = host.core.premise(request, args);
      return { recorded: true, id: trace.id };
    },
    private: async (args, exec) => {
      const session = host.sessions.get(exec.agent.session.id)?.sessionId ?? exec.agent.session.id;
      return { private: host.core.setQuiet(session, args.on === true) };
    },
  };
}
