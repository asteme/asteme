// Activity: what Asteme did in its own notebook, day by day, said the way a person
// would say it. After a conversation it writes what it would want to know next time;
// when it is idle it reads its pages again against what was said since and puts them
// right. Beside that: the edits the code would not make, and why. Nothing here is
// waiting for the person.
import React, { useState } from "react";
import { formatDateTime, formatDay } from "./format.mjs";
import { byDay, count, refusedWord, say, workWord } from "./words.mjs";
import { Button, Chip, Section, TextLink, Trace, TracePoint } from "./ui.jsx";

/** One change as a sentence, and the mark it carries: written (solid), ended (a cross), put right (hollow). */
const OPS = { add: ["didAdd", "solid"], end: ["didEnd", "cross"], fix: ["didFix", "hollow"] };

const PAGE = 5;

export function ActivityTab({ snapshot: s, ctx }) {
  const { t, nav } = ctx;
  const [shown, setShown] = useState(PAGE);
  const learning = s.learning, days = byDay(learning?.days), edits = learning?.edits, last = learning?.sleep?.last, queued = learning?.sleep?.queued ?? [];
  const ids = new Set(s.memory.state.items.map(i => i.id));
  const refused = Object.entries(edits?.refused ?? {}).sort((a, b) => b[1] - a[1]);
  const applied = edits?.applied ?? {}, total = (applied.add ?? 0) + (applied.end ?? 0) + (applied.fix ?? 0);
  if (!learning) return <div className="ast-blank"><p className="ast-blank__title">{t("activityNone")}</p></div>;

  return (
    <>
      <Section title={t("whileAway")} lead={t("whileAwayLead")}>
        {!last?.at ? <p className="ast-empty">{t("neverSlept")}</p> : <p>{say(t, "wentOver", { when: formatDateTime(last.at) })}</p>}
        {queued.length > 0 && (
          <p className="ast-soft">{count(t, "queuedOne", "queuedMany", queued.length)}</p>
        )}
      </Section>

      <Section title={t("dayByDay")} lead={t("dayByDayLead")}>
        {!days.length ? <p className="ast-empty">{t("nothingWrittenYet")}</p> : (
          <>
            {days.slice(0, shown).map(g => {
              const n = { add: 0, end: 0, fix: 0 };
              for (const e of g.entries) n[e.op]++;
              return (
                <div key={g.day} className="ast-day">
                  <h4 className="ast-subhead ast-day__head"><time dateTime={g.day}>{formatDay(g.at)}</time></h4>
                  <p className="ast-soft ast-day__sum">{[n.add && count(t, "sumAddedOne", "sumAddedMany", n.add), n.end && count(t, "sumEndedOne", "sumEndedMany", n.end), n.fix && count(t, "sumFixedOne", "sumFixedMany", n.fix)].filter(Boolean).join(t("listComma"))}</p>
                  <Trace>
                    {g.entries.map((e, n) => {
                      const [key, mark] = OPS[e.op] ?? OPS.add;
                      return (
                        <TracePoint key={e.id + e.op + n} mark={mark}>
                          <p>{say(t, key, { page: e.pageId === "asks" ? t("asksPageTitle") : e.page })}</p>
                          <p>{e.private ? <Chip>{t("private")}</Chip> : ids.has(e.id) ? <TextLink onClick={() => nav.line(e.id)}>{e.text}</TextLink> : <span className={e.text ? "" : "ast-soft"}>{e.text || t("goneMemory")}</span>}</p>
                          {e.op === "fix" && e.was && <p className="ast-soft">{say(t, "wasWorded", { text: e.was })}</p>}
                          {e.op === "end" && e.reason && <p className="ast-soft">{say(t, "endedBecause", { why: e.reason })}</p>}
                          <p className="ast-soft">{workWord(t, e.by)}{formatDateTime(e.at) ? `, ${formatDateTime(e.at)}` : ""}</p>
                        </TracePoint>
                      );
                    })}
                  </Trace>
                </div>
              );
            })}
            {days.length > shown && <div className="ast-actions"><Button variant="ghost" onClick={() => setShown(shown + PAGE)}>{t("earlierDays")}</Button></div>}
          </>
        )}
      </Section>

      <Section title={t("setAside")} lead={t("setAsideLead")}>
        <p className="ast-soft">{total ? say(t, "editsApplied", { add: applied.add ?? 0, end: applied.end ?? 0, fix: applied.fix ?? 0 }) : t("nothingWrittenYet")}</p>
        {!refused.length ? <p className="ast-empty">{t("nothingSetAside")}</p> : (
          <ul className="ast-plain-list">
            {refused.map(([reason, n]) => <li key={reason}>{say(t, n === 1 ? "setAsideOne" : "setAsideMany", { n })} {refusedWord(t, reason)}</li>)}
          </ul>
        )}
      </Section>
    </>
  );
}
