# ASTEME panel

The panel is a window onto Asteme's own memory, not a to-do list. Since 0.14 Asteme keeps a notebook it writes and puts right itself: pages (a matter in the person's life) of dated lines, each quoting the messages it rests on; what changed is ended, with the day and the words that ended it, and stays as "before". Nobody tends it. Nothing in the panel asks the person to judge, confirm or tidy anything; the only things a person does about memory are their rights: keep a conversation private, switch a project off or wall it, forget, wipe everything, export and import.

## What each screen is for

| Screen | The question it answers | What the person can do there |
| --- | --- | --- |
| **Last reply** | What was in front of Asteme when it answered last? | Read the pages it had open (dated lines; a private line only if the note had it), the standing asks in front, the rounds of the record it was given, the exact note; switch whether this conversation is remembered |
| **Notebook** | What has it written? | Search; open a page (what holds, and "before"); open a line (its words, which conversation, how it changed); forget it, with the messages that go named |
| **Activity** | What did it do in its notebook? | Read, day by day, what it wrote, ended and put right and why; what the code refused and why; when it last went over its pages |
| **Charter** | What is it for? | Write the purpose, the values, names, manner and agreements; read the standing asks (they are ended by saying so in conversation) |
| **Settings** | Is it on, is it safe, is it healthy? | Switch, remember new conversations, this project off or walled, model for the notebook work, pace, a complete copy, a diary or a developer report, bring a copy in, backups, erase everything |

The companion page (`brain/page`) shows the same notebook as a sky: a star for every line, the lines of one page standing together with faint links, what holds bright and what has ended faint, a private line without words. Its sheet for a line shows what the panel shows and offers only Forget.

Charter and Notebook are separate tabs on purpose. One is what the person told it to be and nothing learned can change it; the other is what it wrote.

## Rules

1. **The person's own words are the end of every explanation.** A line is shown with the quote it rests on and the day it was said. What ended a line is shown as the words that ended it.
2. **No field names, enums or scores on screen.** `words.mjs` turns every value into a phrase ("no longer so", "put right while idle"). A value the copy does not know falls back to itself (or, for a refusal, to a plain sentence), so a new backend value shows up as text and not as a blank.
3. **One mark carries meaning; nothing decorates.** The *star*: full for a standing ask, filled for a line that holds, hollow for one that has ended, a ring for one the last reply had in front of it. Explanations are told in order under plain labels (the *trace*). A state is said in words.
4. **Rows open; accounts act.** A row in a list is one target that opens a page or a line. The only action, forget, is in the line's account, next to the words it erases.
5. **Forgetting says exactly what goes.** The confirmation lists the messages that will be erased, whole, and the other lines that rest on any of them, and says that it cannot be undone.
6. **What just happened is said at the bottom edge**, outside the scrolling area, so nothing being read moves. Failures are shown next to the control that failed.
7. **Unsaved work never scrolls away.** The charter's save bar sits below the scrolling area and the tab carries a mark.
8. **Opening something keeps your place.** A page, a line or the settings open over the tabs. Back or Escape returns focus and scroll to the row it was opened from. Tabs stay mounted, so a search or a draft survives.
9. **One broken view does not blank the panel** (`Boundary` in `ui.jsx`).

## Files

| Layer | Files |
| --- | --- |
| Theme | `tokens.css`: every color, size, radius and duration as a named role. `styles.css` has no raw values. |
| Primitives | `ui.jsx`: Button, IconButton, Field, Switch, Tabs, Disclosure, Section, Chip, Notice, Star, Trace, RowButton, TextLink, Facts, Confirm, Boundary |
| Words | `words.mjs`, `copy.mjs`, `format.mjs` |
| Screens | `page.jsx` (shell and navigation), `reply.jsx`, `notebook.jsx`, `detail.jsx` (a page and a line), `activity.jsx`, `charter.jsx`, `settings.jsx` |
| State | `model.mjs`: the store. `perform(action, payload, { key, notice })` for anything that changes data; `request(action, payload)` for reads such as `why` and `sources`. |

## Retheming

Change `tokens.css` only. The default derives everything from the host text color (`currentColor`), so it follows the DSH theme with no light/dark switch; hue is used for state only. To use explicit colors, override the roles:

```css
.asteme-page {
  --ast-accent: #4f6bed;
  --ast-focus: #4f6bed;
  --ast-primary-bg: #4f6bed;
  --ast-primary-fg: #ffffff;
  --ast-primary-line: transparent;
  --ast-text-muted: #6b6b6b;
}
```

While the defaults are `currentColor`-based, set `color` on leaf text and controls, not on containers: a derived token resolves against the color of the element that uses it.

## What the panel needs from the backend

`plugin/settings.mjs` provides all of it. The snapshot: `memory.state.items` (each line is `pageId#n`, with `page`, `text`, `until`, `due`, `endedAt`, `ended` (the words that ended it), `status`, `standing`, `sensitive`, `evidence` (with the conversation and day each message was said), `learnedAt`), `memory.pages` (title and when each last changed), `memory.asks`, `memory.delivery` (`pages`, `inFront`, `passages`, `text`), `learning.notebook`, `learning.edits` (applied, and refused by reason), `learning.days` (what was written, ended and put right), `learning.sleep`, `diagnosis`, `charter`. Actions: `why`, `explain`, `sources`, `memory` (only `forget`), `private`, `privateDefault`, `projectOff`, `wall`, `settings`, `profile`, `export`, `import`, `backup`, `reset`, and the rest of the tools. Nothing asks the person to settle anything.

## Copy

`copy.mjs` exports `en` and the other seven languages (which live in `locales/`); `index.jsx` registers them and a test keeps their keys and placeholders in step. Each names its language in `_lang`, which dates and numbers follow. What kind of work a change came from (`workWord`) and why the code refused an edit (`refusedWord`) arrive as fixed English sentences and are translated by key.

Strings with `{placeholders}` are filled by `say()` in `words.mjs`, so the host's `t` is not asked to interpolate.

## Preview

`preview/preview.html` is a single self-contained file. Its first scenario is data produced by the real notebook: `node client/preview/snapshot.mjs` plays `sandbox/story.mjs` plus a last reply and writes the snapshot, each line's account and its source messages to `preview/engine.snapshot.json`. Actions in the preview are handled by `preview/mock.mjs`, which changes that data closely enough to try every control; it is not the core.

```
npm install --no-save esbuild react react-dom
node client/preview/snapshot.mjs && node client/preview/build.mjs
```

## Checked

Light and dark at 360, 480 and 720 px; keyboard paths (tabs, open, Back, Escape, confirmations); every state (empty, loading failure, restart required, memory off, a project kept to itself); no sideways scroll at 360; text contrast at or above 4.5:1 and control edges at or above 3:1 in both themes; no React warnings in a development build. Not checked inside DSH.
