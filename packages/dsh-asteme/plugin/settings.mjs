import { profile } from "../src/log.mjs";
import { personaPrompt, experiencePrompt, mannerNow } from "./prompt.mjs";
import { plain } from "../src/archive.mjs";
import { writeExport, importFrom, backupNow, listBackups, listPeople, usage, reclaim, forgetCopies, listSaved, reveal, pick, resetAll } from "./files.mjs";
import { checkSettings, TUNABLES, DEFAULTS } from "./tunables.mjs";

export function operations(host) {
  const catalog = async () => {
    const providers = host.ctx.llm.listProviders();
    const results = await Promise.allSettled(
      providers.map((p) => host.ctx.llm.listModels(p.id)),
    );
    const models = [],
      errors = [];
    results.forEach((result, i) => {
      const provider = providers[i];
      if (result.status === "fulfilled")
        for (const m of result.value)
          models.push({
            provider: provider.id,
            id: m.id,
            label: m.name + " — " + provider.name,
          });
      else errors.push(provider.name);
    });
    return { models, modelErrors: errors };
  };
  // A line with no project (adopted from 0.13, say) is visible everywhere, so it is in every project's list and can be taken back from any.
  const listedIn = (projectId, lineProject) => lineProject == null || lineProject === projectId;
  const carried = (projectId) => {
    // Which standing asks are in front of every reply in this project: only so many fit, and the list must not promise it of one that did not.
    // Nothing is in front where memory is off, where this project is left out, or where conversations are private unless one is switched on.
    const off = host.config.enabled === false || host.core.projectOff(projectId) || host.core.quietByDefault();
    const front = new Set(off ? [] : host.core.standingAsks({ here: projectId }).map(a => a.id));
    // Each line of the notebook is listed as a memory, with the page it is on.
    // What a line rests on says which conversation each message was said in and when, and a line that ended says in whose words and why.
    const said = id => { const e = host.log.event(id); return { session: e?.scope?.projectId === "asteme" ? null : e?.sessionId ?? null, at: e?.occurredAt ?? e?.observedAt ?? null, role: e?.role ?? null }; };
    const items = host.core.items({ closed: true }).filter(i => listedIn(projectId, i.projectId))
      .map(i => { const line = host.core.page(i.pageId)?.lines.find(l => l.n === i.line);
        return { ...i, grounds: host.core.grounds(i), evidence: i.evidence.map(e => ({ ...e, ...said(e.id) })),
          ...(line?.ended ? { ended: { at: line.ended.at, quote: line.ended.quote ?? "", why: line.ended.why ?? "", by: line.ended.sources?.[0] ? said(line.ended.sources[0]).role : null } } : {}),
          ...(line?.was?.length ? { was: line.was } : {}), ...(line?.when ? { when: line.when } : {}),
          ...(i.standing ? { inFront: front.has(i.id), ...(off ? { frontOff: true } : {}) } : {}) }; });
    // The pages of this project, the one changed last first: each with when it last changed.
    const notebook = host.core.pages().filter(p => p.lines.some(l => listedIn(projectId, l.project))).map(p => ({ id: p.id, title: p.title, standing: p.kind === "asks", at: p.at ?? 0 })).sort((a, b) => b.at - a.at);
    const trace = host.log.db.prepare(`SELECT a.data FROM attention a
      JOIN (SELECT id, data FROM events WHERE erased=0 UNION ALL SELECT id, data FROM received) e
        ON e.id=a.request
      WHERE a.owner=? AND json_extract(a.data,'$.notebook')='read'
        AND json_extract(e.data,'$.scope.projectId')=?
        AND json_extract(e.data,'$.sessionId') NOT IN (SELECT value FROM json_each(?))
      ORDER BY a.rowid DESC LIMIT 1`).get(host.core.owner, projectId, JSON.stringify(host.log.state("excluded-sessions", [])));
    const delivery = trace && JSON.parse(trace.data);
    // A round about a private matter said in another project is named, not shown, as a private line from elsewhere is.
    const roundShown = p => { const from = host.log.event(p.events?.[0])?.scope?.projectId ?? null;
      return p.sensitive && from !== projectId ? { ...p, private: true, said: "", replied: "" } : { ...p, said: p.said ? p.said + (p.cutSaid ? " …" : "") : p.said }; };
    // The pages the reply was given, with their lines as they stand now. A line learned in another project, or a private one, is named and not read out.
    const pages = (delivery?.shown ?? []).map(s => host.core.page(s.id)).filter(Boolean).map(p => ({ id: p.id, title: p.title,
      lines: p.lines.map(l => { const hidden = l.private && (l.project ?? null) !== projectId; return { id: `${p.id}#${l.n}`, text: hidden ? "" : l.text, private: !!l.private, from: l.from, ended: l.ended?.at ?? null, projectId: l.project ?? null }; }) }));
    return {
      pages: notebook,
      asks: host.core.standingAsks({ here: projectId }).map(a => ({ ...a, inFront: !off })),
      state: { items, sources: [...new Set(items.flatMap(i => i.evidence.map(e => e.id)))] },
      delivery: delivery ? { request: delivery.request, session: host.log.event(delivery.request)?.scope?.projectId === "asteme" ? null : host.log.event(delivery.request)?.sessionId ?? null,
        sessionPrivate: host.log.state(`private:${host.core.owner}:${host.log.event(delivery.request)?.sessionId}`, false) === true, asked: (host.log.event(delivery.request)?.content ?? "").slice(0, 400),
        // The pages put in front of the reply, the asks in front of it, and the rounds of earlier conversation it was given as they were said.
        pages, inFront: delivery.inFront ?? [],
        passages: (delivery.passages ?? []).map(p => ({ ...roundShown(p) })).map(p => ({ id: p.id, at: p.at, use: p.use, private: p.private, said: p.said, replied: p.replied && (p.replied.length > 700 ? `${p.replied.slice(0, 700)} …` : p.replied) })),
        private: delivery.private, text: delivery.text, error: delivery.error, at: delivery.at } : null,
    };
  };
  // What the notebook did on its own: counted, with what the code refused and why. There is nothing for the person to settle.
  // Shown in a project: what another project keeps to itself is left out, and pages are named only when a line of them may be seen there.
  const learning = projectId => ({ notebook: host.core.counts(), edits: host.core.edits(), days: host.core.activity({ here: projectId ?? null }),
    sleep: { last: host.core.lastSleep(), queued: host.core.changed().filter(p => p.lines.some(l => host.core.visible(l, projectId ?? null))).map(p => ({ page: p.id, title: p.title })) } });
  const snapshot = async (projectId) => {
    // A project is listed while something is kept for it: a memory, or a
    // conversation from the last thirty days. A folder that no longer exists
    // is still listed for as long as what was learned in it is kept; one with
    // nothing learned and nothing recent drops out of the list (nothing is
    // deleted, and it returns when it is used again).
    // A conversation with no project (a host that does not say) is not a project of its own in the list.
    const everyProject = [...new Set(host.log.sessions(host.identity).map((s) => s.scope.projectId))].filter(Boolean);
    const remembered = new Set(host.core.items().map(i => i.projectId));
    const recent = new Set(host.log.db.prepare("SELECT DISTINCT scope FROM events WHERE coalesce(json_extract(data,'$.occurredAt'), json_extract(data,'$.observedAt')) > ?")
      .all(host.log.now() - 30 * 86400000).map(r => JSON.parse(r.scope).projectId));
    const projects = everyProject.filter(id => id === projectId || remembered.has(id) || recent.has(id));
    projects.sort((a,b) => String(host.log.state(`project-label:${a}`, a)).localeCompare(String(host.log.state(`project-label:${b}`, b))));
    projectId = projects.includes(projectId) ? projectId : (projects.find(id => host.log.state(`project-label:${id}`) === "default-workspace") ?? projects[0] ?? "");
    const core = profile(host.log, host.identity);
    return {
      projectId,
      projects: projects.map((id) => ({
        id,
        label: host.log.state(`project-label:${id}`, id),
      })),
      memory: carried(projectId),
      profile: core,
      // The purpose and values in force: the user's own, or the defaults.
      charter: (({ purpose, values, charterIsDefault }) => ({ purpose, values, isDefault: charterIsDefault }))(host.core.charter()),
      learning: learning(projectId),
      // Nothing waits for the user: the notebook is kept in order by Asteme itself. Kept as empty lists for a panel that still asks.
      review: { unsure: [], stale: [], disputes: [] },
      // Why background work is or is not running, in counts.
      diagnosis: host.core.diagnose(host.log.now()),
      prompt: [personaPrompt(core, host.config.enabled === false || host.core.projectOff(projectId) || host.core.quietByDefault() ? [] : host.core.standingAsks({ here: projectId })), experiencePrompt].join("\n\n"),
      settings: host.settings(),
      usage: host.log.usage(host.identity),
      ...(await catalog()),
      pending: host.log.pending(host.identity, host.stage).length,
      // Where copies are kept.
      keeping: host.directory ? { memories: host.core.items().length, copies: (await listBackups(host)).length + (await listSaved(host)).length, directory: host.directory, backups: (await listBackups(host)).slice(0, 8), saved: (await listSaved(host)).slice(0, 6), last: host.log.state("backup-last", null), every: host.config.backupEveryHours ?? 24, usage: await usage(host) } : null,
      canTidy: typeof host.tidyNow === "function", canTalk: typeof host.openBrain === "function", wall: host.core.walled(projectId), projectOff: host.core.projectOff(projectId), quietDefault: host.core.quietByDefault(),
      selfcheck: { running: host.checking ? { done: host.checking.done, total: host.checking.total } : null, last: host.log.state("selfcheck", null) },
      limits: Object.fromEntries(Object.entries(TUNABLES).filter(([, r]) => r.type === "number").map(([k, r]) => [k, { min: r.min, max: r.max, default: DEFAULTS[k] }])),
      notice: host.notice,
      error: host.lastError,
    };
  };
  return async (action, p = {}) => {
    if (action === "settings") {
      p = { ...p, patch: checkSettings(p.patch ?? {}) };
      const next = { ...host.config, ...p.patch };
      if (!!next.learningProvider !== !!next.learningModel)
        throw new Error("Set both provider and model, or leave both blank");
      if (
        next.learningModel &&
        (next.learningProvider !== host.config.learningProvider ||
          next.learningModel !== host.config.learningModel)
      ) {
        const available = await host.ctx.llm.listModels(next.learningProvider);
        if (!available.some((m) => m.id === next.learningModel))
          throw new Error("Choose a model available in DSH");
      }
      Object.assign(host.config, p.patch);
      host.log.save("settings", { ...host.log.state("settings", {}), ...p.patch });
      host.breaker.failures = 0; host.breaker.until = 0;
      host.retryAt = 0;
      host.retries.clear();
      if (!host.config.enabled) host.background?.abort();
      host.notice = "";
      host.run(host.drain());
    } else if (action === "profile") profile(host.log, host.identity, p.patch);
    else if (action === "reclaim") { if (p.trim) await backupNow(host, "before-cleanup"); return reclaim(host, { trim: p.trim === true }); }
    else if (action === "selfcheck") host.selfcheck();
    else if (action === "wall") host.core.setWall(p.projectId, p.on === true);
    else if (action === "projectOff") host.core.setProjectOff(p.projectId, p.on === true);
    else if (action === "privateDefault") host.core.setQuietByDefault(p.on === true);
    else if (action === "private") { if (p.session === "thread") throw new Error("The conversation with Asteme is its memory and cannot be set aside"); host.core.setQuiet(p.session, p.on === true); }
    else if (action === "people") return listPeople(host);
    else if (action === "export") return writeExport(host, p.kind, { locale: p.locale, to: p.to });
    else if (action === "import") return importFrom(host, { path: p.path, content: p.content, backup: p.backup });
    else if (action === "reveal") return reveal(host, p.path);
    else if (action === "tidy") host.tidyNow?.();
    // What Asteme has said that the user has not had in front of them: the mark beside its name in DSH's side bar. Asking is not touching anything.
    else if (action === "unseen") return plain(host.brain?.mind.unseen?.() ?? { n: 0, at: null });
    else if (action === "brain") { if (typeof host.openBrain !== "function") throw new Error("Not available here"); return plain({ url: (await host.openBrain()).url }); }
    else if (action === "session") {
      // Asked by the control in the composer, which knows the host's id of the
      // conversation and nothing else.
      const known = host.sessions.get(p.session), id = known?.sessionId ?? p.session;
      if (typeof id !== "string" || !id) throw new Error("A conversation is required");
      // A session Asteme handed work to is not Asteme: it remembers nothing and has no way of speaking, so it has no switch.
      if ((host.log.state("brain:hands", []) ?? []).includes(id)) return { enabled: false, hand: true };
      if (typeof p.remember === "boolean") host.core.setQuiet(id, !p.remember);
      // The way of speaking for now, picked in the composer: the same one the conversation with Asteme shows.
      if (typeof p.manner === "string") { const text = p.manner.trim().slice(0, 300); host.log.save("brain:manner", text ? { text, until: null, at: host.log.now() } : null); }
      const projectId = known?.scope?.projectId;
      const state = { enabled: host.config.enabled !== false, remembered: !host.core.quiet(id, projectId), projectOff: host.core.projectOff(projectId),
        manner: mannerNow(host.log), manners: host.log.state("brain:manners", []) ?? [] };
      // Asked by the Session panel beside the conversation: what was in front of this conversation's last reply, and what was written from it.
      return p.detail === true && state.remembered && state.enabled && !state.projectOff ? { ...state, ...sessionDetail(host, id, projectId ?? null) } : state;
    }
    else if (action === "pick") return pick(host, p.kind);
    else if (action === "reset") {
      if (p.confirm !== "erase everything") throw new Error("A reset has to be confirmed");
      await resetAll(host);
      // The conversation with Asteme runs on the same store: what it still had in its head (work handed out, times it set, files it was given) goes with it.
      try { host.brain?.mind.wiped?.(); } catch { /* it starts clean the next time it is opened */ }
    }
    else if (action === "backup") { await backupNow(host, "manual"); }
    else if (action === "why") {
      const why = host.core.why(p.item);
      if (!why) throw new Error("Unknown memory");
      return why;
    }
    else if (action === "explain") {
      const told = host.core.explain(p.request);
      if (!told) throw new Error("Unknown request");
      return told;
    }
    else if (action === "memory") {
      // The only thing the person does to a line is take it back: "forget" erases the messages it rests on, and with them the line and every kept version of its page.
      host.log.transaction(() => {
        const item = host.core.items({ closed: true }).find(i => i.id === p.item && listedIn(p.projectId, i.projectId));
        if (!item || item.revision !== p.revision) throw new Error("Memory changed. Refresh and try again.");
        if (p.operation !== "forget") throw new Error("Unknown memory operation");
        host.log.erase([...new Set(item.evidence.map(e => e.id))]);
      });
      // Forgetting is not finished while a copy made earlier still holds what was forgotten.
      if (host.directory) await forgetCopies(host);
    }
    else if (action === "sources") {
      const { state } = carried(p.projectId);
      const ids = p.item ? state.items.find(i => i.id === p.item)?.evidence.map(e => e.id) ?? [] : state.sources;
      return {
        events: ids
          .map((id) => host.log.event(id))
          .filter((e) => e && !e.erased),
      };
    } else if (action !== "snapshot") throw new Error("Unknown action");
    // The conversation with Asteme is another window onto the same store: when something was changed here, it is told to look again.
    if (action !== "snapshot") { try { host.brain?.mind.touched?.(); } catch { /* nobody is looking */ } }
    return snapshot(p.projectId);
  };
}

/**
 * One conversation as the Session panel shows it: the pages, asks and rounds of the record put in front of its last reply (by title and count;
 * a private line is named, not read out), and the lines the notebook rests on what was said in it, newest first.
 */
export function sessionDetail(host, sessionId, projectId) {
  const trace = host.log.db.prepare(`SELECT a.data FROM attention a
      JOIN (SELECT id, data FROM events WHERE erased=0 UNION ALL SELECT id, data FROM received) e ON e.id=a.request
      WHERE a.owner=? AND json_extract(a.data,'$.notebook')='read' AND json_extract(e.data,'$.sessionId')=?
      ORDER BY a.rowid DESC LIMIT 1`).get(host.core.owner, sessionId);
  const read = trace ? JSON.parse(trace.data) : null;
  const asks = read ? (read.inFront ?? []).map(a => host.core.item(a)).filter(Boolean) : [];
  const reply = read && !read.private ? {
    at: read.at ?? null,
    pages: (read.shown ?? []).map(s => ({ id: s.id, title: host.core.page(s.id)?.title ?? s.title ?? "" })).filter(s => s.title),
    asks: asks.map(i => ({ id: i.id, text: i.sensitive?.length ? "" : i.text, private: !!i.sensitive?.length })),
    rounds: (read.passages ?? []).length,
  } : null;
  const mine = new Set(host.log.db.prepare("SELECT id FROM events WHERE erased=0 AND json_extract(data,'$.sessionId')=?").all(sessionId).map(r => r.id));
  const written = host.core.pages().flatMap(p => p.lines.filter(l => l.sources.some(s => mine.has(s)) && host.core.visible(l, projectId)).map(l => ({ p, l })))
    .sort((a, b) => (b.l.from ?? "").localeCompare(a.l.from ?? "") || b.l.n - a.l.n)
    .map(({ p, l }) => ({ id: `${p.id}#${l.n}`, page: p.kind === "asks" ? "" : p.title, standing: p.kind === "asks", text: l.private ? "" : l.text, private: !!l.private, holds: host.core.holds(l) }));
  return { reply, written: { count: written.length, newest: written.slice(0, 6) } };
}

export function registerSettings(ctx, host) {
  const request = operations(host);
  ctx.inject(["connection"], (child) => {
    for (const action of ["snapshot", "settings", "profile", "sources", "memory", "why", "explain", "export", "import", "backup", "wall", "people", "reclaim", "selfcheck", "reveal", "pick", "reset", "projectOff", "private", "privateDefault", "session", "tidy", "brain", "unseen"])
      child.effect(
        () =>
          child.connection.fetch.register({
            path: `/api/asteme.${action}`,
            methods: ["POST"],
            requestBody: "buffered",
            fetch: async (req) => {
              let message;
              try {
                message = await req.json();
              } catch {
                return new Response("Invalid JSON", { status: 400 });
              }
              if (
                message.type !== "client-request" ||
                message.method !== `asteme.${action}` ||
                typeof message.rpcId !== "string"
              )
                return new Response("Invalid request", { status: 400 });
              let result;
              try {
                result = {
                  ok: true,
                  value: plain(await request(action, message.payload)),
                };
              } catch (e) {
                result = {
                  ok: false,
                  // The host's client reads a failure only when it has all three of these; without `details` it reports its own
                  // "invalid server-response" in place of what went wrong.
                  error: { code: typeof e?.code === "string" && e.code.startsWith("asteme/") ? e.code : "asteme/INVALID_INPUT", message: String(e?.message ?? e), details: {} },
                };
              }
              return Response.json(
                { type: "server-response", rpcId: message.rpcId, result },
                { headers: { "cache-control": "no-store" } },
              );
            },
          }),
        `asteme.settings:${action}`,
      );
  });
  ctx.inject(["settings"], (child) =>
    child.effect(
      () => child.settings.configure({ auto: false }, ctx.fiber),
      "asteme.settings-presentation",
    ),
  );
}

