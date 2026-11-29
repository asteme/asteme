// The last reply: what Asteme had in front of it when it answered. A window, not a
// form: the pages of its notebook it had open, the standing asks it kept in front,
// the rounds of the record it was given word for word, and the exact note.
// There is nothing here to press about memory, except whether this conversation
// is remembered at all.
import React from "react";
import { formatDateTime, formatDay } from "./format.mjs";
import { count, endedSinceReply, gaveNothing, say, spanWord, wasShown } from "./words.mjs";
import { Button, Chip, Disclosure, Notice, Section, Star, Switch, TextLink, Trace, TracePoint } from "./ui.jsx";

function PageGiven({ page, delivery, ctx }) {
  const { t, nav } = ctx;
  const shown = page.lines.filter(l => wasShown(l, delivery));
  const hidden = page.lines.filter(l => l.private && !wasShown(l, delivery)).length;
  return (
    <li className="ast-given">
      <p className="ast-given__title"><TextLink onClick={() => nav.page(page.id)}>{page.title}</TextLink></p>
      <ul className="ast-lines">
        {shown.map(l => {
          // The line as it was when the reply was given: one that ended after that is drawn as it held then, with a note of when it ended.
          const since = endedSinceReply(l, delivery), over = l.ended && !since;
          return (
            <li key={l.id} className={over ? "ast-lines__ended" : undefined}>
              <span className="ast-lines__text">{l.text}</span>
              {l.private && <> <Chip>{t("private")}</Chip></>}
              <span className="ast-soft"> {spanWord(t, { from: l.from, ended: over ? l.ended : null }, !over)}</span>
              {since && <span className="ast-soft"> · {say(t, "endedSince", { when: formatDay(since) ?? since })}</span>}
            </li>
          );
        })}
      </ul>
      {hidden > 0 && <p className="ast-soft">{count(t, "privateOne", "privateMany", hidden)}</p>}
    </li>
  );
}

function LastReply({ delivery, asks, items, ctx }) {
  const { t, nav } = ctx;
  if (!delivery) return <Section title={t("lastReply")}><p className="ast-empty">{t("noReplyYet")}</p></Section>;
  const at = formatDateTime(delivery.at);
  // The asks in front of the reply, by what they say now: one that has ended since is still what the reply was given, and is read from the notebook's lines.
  const front = (delivery.inFront ?? []).map(id => asks.find(a => a.id === id) ?? (() => { const i = items.find(x => x.id === id); return i && { id, ask: i.text, when: i.when }; })()).filter(Boolean);
  return (
    <Section title={t("lastReply")} aside={at && <time dateTime={new Date(delivery.at).toISOString()}>{at}</time>} lead={t("lastReplyLead")}>
      <Trace>
        {delivery.asked && (
          <TracePoint mark="hollow">
            <p className="ast-trace__label">{t("youAsked")}</p>
            <p className="ast-quote">{delivery.asked}</p>
          </TracePoint>
        )}
        {delivery.private && <TracePoint><p>{t("privateConversation")}</p></TracePoint>}
        {delivery.error && <TracePoint mark="cross" tone="danger"><Notice tone="danger" detail={delivery.error}>{t("readingFailed")}</Notice></TracePoint>}

        {(delivery.pages ?? []).length > 0 && (
          <TracePoint mark="lit">
            <p className="ast-trace__label">{count(t, "pagesInFrontOne", "pagesInFrontMany", delivery.pages.length)}</p>
            <ul className="ast-given-list">{delivery.pages.map(p => <PageGiven key={p.id} page={p} delivery={delivery} ctx={ctx} />)}</ul>
          </TracePoint>
        )}
        {front.length > 0 && (
          <TracePoint mark="lit">
            <p className="ast-trace__label">{t("keptInFront")}</p>
            <ul className="ast-plain-list">
              {front.map(a => <li key={a.id}>{a.ask}{a.when ? <span className="ast-soft"> ({say(t, "askWhen", { when: a.when })})</span> : null}</li>)}
            </ul>
          </TracePoint>
        )}
        {(delivery.passages ?? []).map(p => (
          <TracePoint key={p.id} mark="lit">
            <p className="ast-trace__label">{say(t, p.private ? "fromRecordPrivate" : p.said ? "fromRecord" : "fromRecordReply", { when: formatDateTime(p.at) ?? "" })}</p>
            {p.private && <p>{t("private")}</p>}
            {p.said && <p className="ast-quote">{p.said}</p>}
            {p.said && p.replied && <p className="ast-soft">{t("answeredThen")}</p>}
            {p.replied && <p className="ast-quote">{p.replied}</p>}
          </TracePoint>
        ))}
        {gaveNothing(delivery) && (
          <TracePoint mark="hollow">
            <p className="ast-trace__label">{t("usedNothing")}</p>
            <p className="ast-soft">{t("usedNothingNone")}</p>
          </TracePoint>
        )}
      </Trace>

      {delivery.session && (
        <div className="ast-convo">
          <Switch label={t(delivery.sessionPrivate ? "conversationIsOff" : "conversationIsOn")} hint={t(delivery.sessionPrivate ? "conversationOffHint" : "conversationOnHint")}
            checked={!delivery.sessionPrivate} disabled={ctx.state.busy} busy={ctx.state.busyKey === "private"}
            onChange={on => ctx.model.perform("private", { session: delivery.session, on: !on, projectId: ctx.projectId }, { key: "private", notice: "saved" })} />
        </div>
      )}

      {delivery.text && (
        <Disclosure label={t("exactNote")}>
          <p className="ast-hint">{t("exactNoteHint")}</p>
          {(delivery.inFront ?? []).length > 0 && <p className="ast-hint">{t("exactNoteInFront")}</p>}
          <pre className="ast-pre" tabIndex={0}>{delivery.text}</pre>
        </Disclosure>
      )}
    </Section>
  );
}

export function ReplyTab({ snapshot: s, ctx }) {
  const { t } = ctx;
  const items = s.memory.state.items, live = items.filter(i => i.status === "active"), pages = new Set(live.map(i => i.pageId)).size;
  return (
    <>
      {s.settings?.enabled === false && <Notice tone="warning" action={<Button variant="ghost" onClick={ctx.nav.settings}>{t("openSettings")}</Button>}>{t("memoryOffNote")}</Notice>}
      {s.settings?.enabled !== false && s.pending > 0 && s.diagnosis?.reflection?.failing?.length > 0 &&
        <Notice tone="warning" action={<Button variant="ghost" onClick={ctx.nav.settings}>{t("openSettings")}</Button>}>{say(t, s.pending === 1 ? "unreadOne" : "unreadMany", { n: s.pending })}</Notice>}
      <LastReply delivery={s.memory.delivery} asks={s.memory.asks ?? []} items={items} ctx={ctx} />
      {items.length === 0 ? <p className="ast-empty">{t("nothingStored")}</p> : (
        <p className="ast-footnote">
          <Star level="easily" /> {say(t, "notebookCount", { lines: count(t, "linesOne", "linesMany", live.length), pages: count(t, "pagesOne", "pagesMany", pages) })}
          <TextLink onClick={() => ctx.nav.tab("notebook")}>{t("seeNotebook")}</TextLink>
        </p>
      )}
    </>
  );
}
