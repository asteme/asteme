// The notebook: Asteme's own pages, the one changed last first. A row is a page;
// it says how many lines hold and when it last changed, and opens the page. Nothing
// in a row is a control, and nothing here asks the person to keep it in order:
// Asteme writes it and puts it right itself.
import React, { useState } from "react";
import { formatDay } from "./format.mjs";
import { count, findInNotebook, holds, pagesOf, say, spanOfItem } from "./words.mjs";
import { Chip, Glyph, RowButton, Section, Star, TextInput } from "./ui.jsx";

/** A page as a row. `label` is the project it is kept to, when the project keeps its memories to itself. */
export function PageRow({ page, ctx, label }) {
  const { t, nav } = ctx;
  const changed = formatDay(page.at);
  return (
    <li>
      <RowButton
        data-focus={`page:${page.id}`}
        lead={<Star level={page.standing ? "easily" : page.holding ? "sometimes" : "off"} />}
        note={page.standing ? t("pageAsks") : undefined}
        title={page.standing ? t("asksPageTitle") : page.title}
        detail={<>{page.holding ? count(t, "holdOne", "holdMany", page.holding) : t("holdNone")}{changed ? <> · {say(t, "changedOn", { when: changed })}</> : null}</>}
        meta={page.private || label || page.due ? <>
          {page.private && <Chip>{t("private")}</Chip>}
          {page.due && <Chip tone="lit">{t("mattersOnDay")}</Chip>}
          {label && <Chip>{say(t, "keptTo", { project: label })}</Chip>}
        </> : null}
        onClick={() => nav.page(page.id)}
      />
    </li>
  );
}

export function NotebookTab({ snapshot: s, ctx }) {
  const { t, nav } = ctx;
  const [query, setQuery] = useState("");
  const items = s.memory.state.items;
  const pages = pagesOf(items, s.memory.pages ?? []);
  const label = s.wall ? s.projects.find(p => p.id === s.projectId)?.label : null;
  const found = findInNotebook(pages, query), searching = query.trim() !== "";
  const held = items.filter(holds).length, heldPages = new Set(items.filter(holds).map(i => i.pageId)).size;

  if (!items.length) return <div className="ast-blank"><p className="ast-blank__title">{t("nothingStored")}</p><p className="ast-soft">{t("nothingStoredHint")}</p></div>;
  return (
    <>
      <div className="ast-search">
        <Glyph name="search" />
        <TextInput type="search" value={query} placeholder={t("search")} aria-label={t("search")} onChange={e => setQuery(e.target.value)} />
      </div>
      {!searching && <p className="ast-summary">{say(t, "notebookCount", { lines: count(t, "linesOne", "linesMany", held), pages: count(t, "pagesOne", "pagesMany", heldPages) })} {t("notebookLead")}</p>}
      {searching && !found.pages.length && !found.lines.length && <p className="ast-empty">{say(t, "noMatch", { query: query.trim() })}</p>}
      {searching ? (
        <>
          {found.pages.length > 0 && <Section title={t("foundPages")} count={found.pages.length}><ul className="ast-rows">{found.pages.map(p => <PageRow key={p.id} page={p} ctx={ctx} label={label} />)}</ul></Section>}
          {found.lines.length > 0 && (
            <Section title={t("foundLines")} count={found.lines.length}>
              <ul className="ast-rows">
                {found.lines.map(l => (
                  <li key={l.id}>
                    <RowButton data-focus={`line:${l.id}`} className={holds(l) ? undefined : "ast-row--closed"} lead={<Star level={holds(l) ? (l.standing ? "easily" : "sometimes") : "off"} />}
                      meta={l.sensitive?.length ? <Chip>{t("private")}</Chip> : null}
                      title={l.text} detail={<>{l.standing ? t("asksPageTitle") : l.page} · {spanOfItem(t, l)}</>}
                      onClick={() => nav.line(l.id)} />
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </>
      ) : (
        <ul className="ast-rows">{pages.map(p => <PageRow key={p.id} page={p} ctx={ctx} label={label} />)}</ul>
      )}
    </>
  );
}
