// Asteme's section in DSH's Session panel, beside the conversation: whether this conversation is remembered (and the switch), what was put in
// front of its last reply, and the lines the notebook rests on what was said in it. It writes the panel's own row markup
// (data-session-panel-row and its parts), so that it lines up with the panel's other sections; the panel's stylesheet lays the rows out.
// It holds no state of its own beyond what the plugin last answered. The composer's switch and this one say the same thing: a change in either is
// told to the other on the page ("asteme:session").
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ICON_CIRCLES, ICON_STROKE } from "./icon.mjs";
import { say } from "./words.mjs";

export const SESSION_EVENT = "asteme:session";
/** Tell the other controls of this conversation what the plugin answered. */
export const announce = (session, value) => { try { window.dispatchEvent(new CustomEvent(SESSION_EVENT, { detail: { session: String(session), value } })); } catch { /* no page */ } };

const Mark = () => (
  <svg data-row-part="icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={ICON_STROKE} strokeLinecap="round" aria-hidden="true">
    {ICON_CIRCLES.map(([cx, cy, r]) => <circle key={cx + ":" + cy} cx={cx} cy={cy} r={r} />)}
  </svg>
);
const Dot = ({ faint = false }) => (
  <svg data-row-part="icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r={faint ? 2 : 3} fill="currentColor" opacity={faint ? 0.45 : 0.85} /></svg>
);

/** One row of the panel: an icon, one or two lines, and something after them. */
function Row({ icon, content, detail, title, trailing }) {
  return (
    <div data-session-panel-row="" title={title}>
      <span data-row-part="body">
        {icon}
        {detail ? <span data-row-part="lines"><span data-row-part="content">{content}</span><span data-row-part="detail">{detail}</span></span>
          : <span data-row-part="content">{content}</span>}
      </span>
      {trailing ? <span data-row-part="trailing">{trailing}</span> : null}
    </div>
  );
}

export function AstemeSessionSection({ t, session, read, set }) {
  const [state, setState] = useState(null), [busy, setBusy] = useState(false);
  const alive = useRef(true);
  const load = useCallback(() => read().then(value => { if (alive.current) setState(value); }, () => {}), [read]);
  useEffect(() => {
    alive.current = true;
    load();
    // What was written and put in front changes as the conversation goes on: looked at again now and then while the panel shows, and when the page is looked at again.
    const every = setInterval(load, 8000), back = () => { if (document.visibilityState === "visible") load(); };
    const told = e => { if (e.detail?.session === String(session)) load(); };
    document.addEventListener("visibilitychange", back);
    window.addEventListener(SESSION_EVENT, told);
    return () => { alive.current = false; clearInterval(every); document.removeEventListener("visibilitychange", back); window.removeEventListener(SESSION_EVENT, told); };
  }, [load, session]);
  // Nothing to show while memory is off altogether, the answer is not in, or this is a session Asteme handed work to: the panel then hides the title too.
  if (!state || !state.enabled || state.hand) return null;
  const on = state.remembered, fixed = state.projectOff;
  const toggle = async () => {
    if (busy || fixed) return;
    setBusy(true);
    try { const value = await set(!on); announce(session, value); await load(); } catch { /* the row says what was so */ }
    if (alive.current) setBusy(false);
  };
  const status = fixed ? t("composerProjectOff") : on ? t("panelRemembered") : t("panelPrivate");
  const statusDetail = fixed ? "" : on ? t("panelRememberedDetail") : t("panelPrivateDetail");
  const rows = [
    <Row key="status" icon={<Mark />} content={status} detail={statusDetail} title={`${status}${statusDetail ? `\n${statusDetail}` : ""}`}
      trailing={fixed ? null : <button type="button" className="asteme-panel-button" disabled={busy} aria-pressed={!on} onClick={toggle}>{on ? t("panelStop") : t("panelResume")}</button>} />,
  ];
  const reply = on && !fixed ? state.reply : null;
  if (reply) {
    const parts = [reply.pages.length ? say(t, reply.pages.length === 1 ? "panelPagesOne" : "panelPagesMany", { n: reply.pages.length }) : "",
      reply.asks.length ? say(t, "panelAsks", { n: reply.asks.length }) : "", reply.rounds ? say(t, "panelRounds", { n: reply.rounds }) : ""].filter(Boolean);
    const titles = reply.pages.map(p => p.title), asks = reply.asks.map(a => a.private ? t("private") : a.text);
    rows.push(<Row key="front" icon={<Dot />} content={parts.length ? `${t("panelInFront")}: ${parts.join(t("listComma"))}` : t("panelNothingInFront")}
      detail={titles.join(t("listComma"))} title={[...titles, ...asks].join("\n")} />);
  }
  const written = on && !fixed ? state.written : null;
  if (written?.count) {
    rows.push(<Row key="wrote" icon={<Dot />} content={say(t, written.count === 1 ? "panelWroteOne" : "panelWroteMany", { n: written.count })} />);
    for (const line of written.newest.slice(0, 3))
      rows.push(<Row key={line.id} icon={<Dot faint={!line.holds} />} content={line.private ? t("private") : line.text}
        detail={line.standing ? t("kind_lesson") : line.page} title={line.private ? t("private") : line.text} />);
    if (written.count > 3) rows.push(<Row key="more" icon={<Dot faint />} content={say(t, "panelMore", { n: written.count - 3 })} />);
  }
  return <div className="asteme-panel">{rows}</div>;
}
