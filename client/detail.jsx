// A page of the notebook, and one line of it in full: what it says, the words it
// rests on (and the conversation they were said in), what ended it, how it changed,
// and the one thing a person can do to it: take it back. Everything else about the
// notebook is Asteme's to keep in order, so there is nothing here to confirm or tidy.
import React, { useEffect, useState } from "react";
import { formatDateTime, formatDay } from "./format.mjs";
import { arrangeLines, askFrontWord, count, forgetPlan, holds, say, spanOfItem, workWord } from "./words.mjs";
import { Button, Chip, Confirm, Disclosure, Notice, RowButton, Section, Skeleton, Star, TextLink, Trace, TracePoint, useConfirm } from "./ui.jsx";

// --- One page ---------------------------------------------------------------------------------------------------
function LineRow({ line, ctx }) {
  const { t, nav } = ctx, live = holds(line);
  return (
    <li>
      <RowButton data-focus={`line:${line.id}`} className={live ? undefined : "ast-row--closed"} lead={<Star level={live ? (line.standing ? "easily" : "sometimes") : "off"} />}
        title={line.text}
        detail={<>{spanOfItem(t, line)}{line.due && live ? <> · {say(t, "mattersOn", { when: formatDay(line.due) ?? line.due })}</> : null}</>}
        meta={line.sensitive?.length > 0 || (!live && line.ended?.quote) ? <>
          {line.sensitive?.length > 0 && <Chip>{t("private")}</Chip>}
          {!live && line.ended?.quote && <span className="ast-ended"><span className="ast-ended__label">{t("endedBy")}</span> <span className="ast-quote">{line.ended.quote}</span></span>}
        </> : null}
        onClick={() => nav.line(line.id)} />
    </li>
  );
}

export function PageDetail({ id, snapshot: s, ctx }) {
  const { t, nav } = ctx;
  const lines = s.memory.state.items.filter(i => i.pageId === id);
  useEffect(() => { if (!lines.length) nav.back(); }, [!lines.length]);
  if (!lines.length) return null;
  const meta = (s.memory.pages ?? []).find(p => p.id === id), standing = meta?.standing ?? lines.some(l => l.standing);
  const title = standing ? t("asksPageTitle") : meta?.title ?? lines[0].page, { held, before } = arrangeLines(lines);
  const changed = formatDay(meta?.at);
  return (
    <article className="ast-account">
      <header className="ast-account__head">
        <p className="ast-account__kind">
          <Star level={standing ? "easily" : "sometimes"} />{t(standing ? "pageAsks" : "pageWord")}
          {lines.some(l => l.sensitive?.length > 0) && <Chip>{t("private")}</Chip>}
          {s.wall && <Chip>{say(t, "keptTo", { project: s.projects.find(p => p.id === s.projectId)?.label ?? "" })}</Chip>}
        </p>
        <h3 className="ast-account__claim">{title}</h3>
        <p className="ast-account__reason">
          {count(t, "holdOne", "holdMany", held.length)}{changed ? ` · ${say(t, "changedOn", { when: changed })}` : ""}
        </p>
        {standing && <p className="ast-soft">{t("standingAsksEnd")}</p>}
      </header>
      <Section title={t("holdsNow")} count={held.length}>
        {held.length ? <ul className="ast-rows">{held.map(l => <LineRow key={l.id} line={l} ctx={ctx} />)}</ul> : <p className="ast-empty">{t("holdNone")}</p>}
      </Section>
      {before.length > 0 && (
        <Section title={t("before")} count={before.length} lead={t("beforeLead")}>
          <ul className="ast-rows">{before.map(l => <LineRow key={l.id} line={l} ctx={ctx} />)}</ul>
        </Section>
      )}
    </article>
  );
}

// --- One line ---------------------------------------------------------------------------------------------------
/** Loads the account of one line (what it rests on, what ended it, how it changed). The snapshot already holds enough to show the page at once. */
function useAccount(model, item) {
  const [account, setAccount] = useState({ status: "loading" });
  const key = item ? `${item.id}:${item.revision}:${item.text}:${item.endedAt ?? ""}` : null;
  const load = () => {
    let live = true;
    setAccount(a => ({ ...a, status: "loading" }));
    model.request("why", { item: item.id }).then(
      value => live && setAccount({ status: "ready", why: value }),
      error => live && setAccount({ status: "error", message: error.message }));
    return () => { live = false; };
  };
  useEffect(() => (key ? load() : undefined), [key]);
  return [account, load];
}

const who = (t, role) => role === "user" ? t("you") : role === "assistant" ? t("theAssistant") : role === "tool" ? t("aTool") : "";

function Words({ item, why, ctx }) {
  const { t, model, projectId, openSession } = ctx;
  const [full, setFull] = useState(null);
  const show = async () => {
    setFull({ status: "loading" });
    try { setFull({ status: "ready", events: (await model.request("sources", { item: item.id, projectId })).events ?? [] }); }
    catch (error) { setFull({ status: "error", message: error.message }); }
  };
  const session = id => item.evidence.find(e => e.id === id)?.session ?? null;
  const supports = why?.supports ?? item.evidence.map(e => ({ id: e.id, quote: e.quote, role: e.role, at: e.at }));
  const point = (id, role, at, body, key) => (
    <TracePoint key={key} mark="solid">
      <p className="ast-trace__label">{who(t, role) || t("you")}{formatDateTime(at) ? `, ${formatDateTime(at)}` : ""}</p>
      {body}
      {openSession && session(id) && <p><TextLink onClick={() => openSession(session(id))}>{t("openConversation")}</TextLink></p>}
    </TracePoint>
  );
  return (
    <Section title={t("itsWords")} lead={t(item.standing ? "itsWordsAskLead" : "itsWordsLead")}>
      <Trace>
        {full?.status === "ready"
          ? full.events.map(e => point(e.id, e.role, e.occurredAt ?? e.observedAt, <p className="ast-quote ast-quote--full">{e.content}</p>, e.id))
          : supports.map(sup => point(sup.id, sup.role, sup.at ?? item.evidence.find(e => e.id === sup.id)?.at, <p className="ast-quote">{sup.quote}</p>, sup.id + sup.quote))}
        {(why?.against ?? []).map(a => (
          <TracePoint key={"ended" + a.id} mark="cross" tone="danger">
            <p className="ast-trace__label">{t("endedBy")}{item.endedAt ? `, ${formatDay(item.endedAt) ?? ""}` : ""}</p>
            {a.quote && <p className="ast-quote">{a.quote}</p>}
            {item.ended?.why && <p className="ast-soft">{item.ended.why}</p>}
          </TracePoint>
        ))}
      </Trace>
      {full?.status === "error" && <Notice tone="danger" role="alert" detail={full.message} action={<Button onClick={show}>{t("retry")}</Button>}>{t("loadFailed")}</Notice>}
      {full?.status !== "ready" && <Button variant="ghost" busy={full?.status === "loading"} onClick={show}>{t("showFull")}</Button>}
    </Section>
  );
}

/** Forgetting, said exactly: which messages are erased, which other lines go with them, and that it cannot be undone. */
export function Forget({ item, items, ctx }) {
  const { t, state, model, projectId } = ctx;
  const ask = useConfirm(), [events, setEvents] = useState(null), [failedLoad, setFailedLoad] = useState(false);
  const busy = state.busyKey === `memory:${item.id}:forget`;
  const failed = state.error?.key === `memory:${item.id}:forget` ? state.error : null;
  useEffect(() => {
    if (!ask.open) return undefined;
    let live = true;
    setEvents(null); setFailedLoad(false);
    // The erasure does not depend on this look at the messages: if it cannot be had, that is said, and the person may still go on by the count.
    model.request("sources", { item: item.id, projectId }).then(v => live && setEvents(v.events ?? []), () => live && setFailedLoad(true));
    return () => { live = false; };
  }, [ask.open]);
  const plan = forgetPlan(item, items, events);
  const loading = events === null && !failedLoad, n = plan.messages.length;
  if (ask.open) return (
    <Confirm message={failedLoad ? say(t, n === 1 ? "forgetNoPreviewOne" : "forgetNoPreviewMany", { n }) : say(t, n === 1 ? "forgetWarningOne" : "forgetWarningMany", { n })}
      confirmLabel={t("forgetConfirm")} cancelLabel={t("cancel")} blocked={loading}
      busy={busy} onConfirm={() => model.perform("memory", { projectId, item: item.id, revision: item.revision, operation: "forget" }, { key: `memory:${item.id}:forget`, notice: "forgotten" })} onCancel={ask.cancel}>
      {loading && <p className="ast-soft" role="status">{t("forgetLoading")}</p>}
      {!loading && !failedLoad && (
        <ul className="ast-confirm__list ast-confirm__messages">
          {plan.messages.map(m => (
            <li key={m.id}><span className="ast-soft">{who(t, m.role) || t("you")}{formatDateTime(m.at) ? `, ${formatDateTime(m.at)}` : ""}</span> <span className="ast-quote">{m.text}</span></li>
          ))}
        </ul>
      )}
      {plan.also.length > 0 && <>
        <p className="ast-confirm__msg">{say(t, plan.also.length === 1 ? "forgetAlsoOne" : "forgetAlsoMany", { n: plan.also.length })}</p>
        <ul className="ast-confirm__list">{plan.also.map(o => <li key={o.id}>{o.sensitive?.length ? t("private") : o.text}</li>)}</ul>
      </>}
      {plan.back.length > 0 && <>
        <p className="ast-confirm__msg">{say(t, plan.back.length === 1 ? "forgetBackOne" : "forgetBackMany", { n: plan.back.length })}</p>
        <ul className="ast-confirm__list">{plan.back.map(o => <li key={o.id}>{o.sensitive?.length ? t("private") : o.text}</li>)}</ul>
      </>}
      <p className="ast-confirm__msg">{t("forgetKeeps")}</p>
      <p className="ast-confirm__msg">{t("forgetCopies")}</p>
    </Confirm>
  );
  return (
    <>
      {failed && <Notice tone="danger" role="alert">{failed.message}</Notice>}
      <div className="ast-actions ast-actions--quiet">
        <Button variant="quiet-danger" ref={ask.triggerRef} disabled={state.busy} onClick={ask.ask}>{t("forget")}</Button>
      </div>
      <p className="ast-hint">{t("forgetHint")}</p>
    </>
  );
}

export function LineDetail({ id, snapshot: s, ctx }) {
  const { t, nav, model } = ctx;
  const items = s.memory.state.items, item = items.find(i => i.id === id);
  const [account, reload] = useAccount(model, item);
  // Forgotten from here: there is nothing left to show.
  useEffect(() => { if (!item) nav.back(); }, [!item]);
  if (!item) return null;
  const why = account.why, live = holds(item), pending = account.status === "loading" && !why;
  const wasWords = why?.was?.length ? why.was : item.was ?? [];
  const used = (s.memory.delivery?.pages ?? []).some(p => p.lines.some(l => l.id === id)) || (s.memory.delivery?.inFront ?? []).includes(id);
  const matters = item.due && live ? say(t, "mattersOn", { when: formatDay(item.due) ?? item.due }) : null;
  return (
    <article className="ast-account">
      <header className="ast-account__head">
        <p className="ast-account__kind">
          <Star level={live ? (item.standing ? "easily" : "sometimes") : "off"} lit={used} />
          {t(item.standing ? "pageAsks" : "lineWord")}
          <Chip>{t(live ? "holdsWord" : "beforeWord")}</Chip>
          {used && <Chip tone="lit">{t("inFrontLast")}</Chip>}
          {item.sensitive?.length > 0 && <Chip>{t("private")}</Chip>}
        </p>
        <h3 className="ast-account__claim">{item.text}</h3>
        <p className="ast-account__reason">{spanOfItem(t, item)}{matters ? ` · ${matters}` : ""}</p>
        {item.when && <p className="ast-soft">{say(t, "askWhen", { when: item.when })}</p>}
        {askFrontWord(t, item) && <p className="ast-soft">{askFrontWord(t, item)}</p>}
        <p className="ast-soft">{t("onPage")} <TextLink onClick={() => nav.page(item.pageId)}>{item.standing ? t("asksPageTitle") : item.page}</TextLink></p>
        {!live && item.ended && <p className="ast-soft">{say(t, "endedOn", { when: formatDay(item.ended.at) ?? "" })}</p>}
        {!live && !item.ended && item.until && <p className="ast-soft">{say(t, "passedOn", { when: formatDay(item.until) ?? item.until })}</p>}
        {item.grounds === "seen" && live && <p className="ast-soft">{t("readNotSaid")}</p>}
      </header>

      <Words item={item} why={why} ctx={ctx} />

      {wasWords.length > 0 && (
        <Section title={t("earlierWording")} lead={t("earlierWordingLead")}>
          <ul className="ast-plain-list">{wasWords.map((w, n) => <li key={n}><span className="ast-quote">{w.text}</span> <span className="ast-soft">{say(t, "wordingUntil", { when: formatDay(w.until) ?? w.until ?? "" })}</span></li>)}</ul>
        </Section>
      )}

      {account.status === "error" && <Notice tone="danger" role="alert" detail={account.message} action={<Button onClick={reload}>{t("retry")}</Button>}>{t("loadFailed")}</Notice>}
      {pending ? <Skeleton lines={2} /> : why?.history?.length > 0 && (
        <Disclosure label={t("history")} count={why.history.length}>
          <ol className="ast-history">
            {why.history.map((h, n) => <li key={n}><time>{formatDateTime(h.at)}</time><span>{workWord(t, h.why)}{h.ended ? `, ${say(t, "endedOn", { when: formatDay(h.ended) ?? h.ended })}` : ""}</span></li>)}
          </ol>
        </Disclosure>
      )}

      <Section title={t("actions")}><Forget item={item} items={items} ctx={ctx} /></Section>
    </article>
  );
}
