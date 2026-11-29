<p align="center">
  <img src="docs/banner.jpg" alt="Asteme: someone you talk to, and the same one each time. It keeps its own notebook about you, and puts it right itself." width="100%">
</p>

<p align="center">
  <a href="https://github.com/asteme/asteme/actions/workflows/test.yml"><img src="https://github.com/asteme/asteme/actions/workflows/test.yml/badge.svg" alt="tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-3c6eb4" alt="license: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A5%2022.13-3c873a" alt="node 22.13 or newer">
</p>

<p align="center">
  English · <a href="README.zh.md">中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.fr.md">Français</a> · <a href="README.de.md">Deutsch</a> · <a href="README.ru.md">Русский</a> · <a href="README.pt.md">Português</a>
</p>

<p align="center"><a href="https://asteme.github.io/asteme/">Site</a></p>

**A local AI you talk to, with long-term memory.** It runs on your computer with the language model you choose, keeps everything it remembers in one SQLite file, and comes as a [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) plugin, as a page of its own, or as an MCP memory server for any agent.

One minute of it: something said long ago comes back when its moment comes, a promise is kept, and the sky shows everything Asteme remembers. A piano plays under it if you turn the sound on.

https://github.com/user-attachments/assets/fb9aff91-1248-4deb-847e-577771f62fae

<details>
<summary>What the film shows, in words</summary>

A birthday night: "Birthday today. Feels like time's running out." Asteme answers with a sentence from three years before: "If I haven't started the book by forty, remind me who I was." The memory opens beside the conversation, with the exact sentence it rests on and the day it was said. Asteme says it will ask on Saturday morning, and on Saturday morning it speaks first: "How's the book?" "Two pages. They're bad." "Two pages exist now. On your birthday there were none." Then the sky: one word is typed, and everything ever said about the book comes out of the stars. All of it is made up; it is nobody's real conversation.

</details>

# ASTEME

Asteme is someone you talk to, and the same one each time. It keeps its own notebook about you: what you tell it, dated, each line resting on the words you said. It writes the notebook after each conversation, puts it right by itself when things change, and brings the pages that matter to mind when you speak of them. Nobody has to tend it.

It runs on your computer. Everything it remembers is in one SQLite file; what you hand it is kept beside that file.

Today it has two shapes:

- **Inside DeepSeek Harness**, as a plugin: the conversation is one screen in the harness, and a settings panel sits beside it.
- **On its own**, as a brain: one page on this computer, served by `brain/cli.mjs`.

Both talk, remember and keep promises, on the same machinery. Each has a store of its own: the plugin uses the harness profile's store, and the standalone brain uses the store in its settings file, or one store per person with `--person <name>`. `export` and `import` write and bring back a whole person, so a person can be moved between the two. They do not see each other's stores otherwise.

**Status: in development.** Asteme is still being built. Behavior may change, and it may fail or lose data. Do not rely on it for anything important yet.

## What is different about it

Most memory for a language model is a search: text that resembles the message is fetched and placed in front of the model. Asteme keeps that search, and differs in what it keeps beside it.

**It keeps its own notebook, and nobody tends it.** A page for each matter in your life (where you live, your work, your daughter, how you like your mail written), with dated lines. After a conversation it writes what it would want to know next time; when it is idle it rereads the pages that changed against what was said since, and puts them right. Nothing waits for you: there is no queue of memories to confirm and no "is this still true?".

**What changed is ended, not deleted, and time decides what is now.** "We moved back to Osaka" ends the line about Fukuoka on that day, in your words, and the old line stays as what was so before. Something said earlier can never end something said later, whatever a model prefers. "I'm in Tokyo until Friday" holds until Friday and then passes by itself.

**Every line ends at your own words.** Each line quotes the message it rests on, and the code checks the quote is really in that message before anything is written. What you said about your own life is changed only by what you say, not by something the assistant said to you. Open a line and you see each message it rests on, word for word, when it became so, when it ended and why, and every version of its page.

**What you said is found as you said it.** Beside the notebook, the conversations themselves are searched, in the language they were held in. A date, a number, the order things happened in, what Asteme itself told you last month: they come back in the words that were used, with the day.

**What you ask it to hold to stays in front.** "Whenever I ask for a recipe, check it for peanuts." "If I am about to promise a customer a date, remind me to ask Mira first." Such an ask is written only from your own words and ended only by them; it is in front of every reply, not left to memory, and it is shown to you.

**A reply does not wait for memory.** Before a reply no model is asked: the nearest pages, the asks and the nearest rounds of earlier conversations are put in front as they are, dated.

**What is private stays out of the way.** A line about your health, your money or anything else you would not want brought up unasked is kept, and comes to mind only when you speak of that matter yourself.

**It keeps promises.** "Ask me again in June" becomes a promise Asteme holds itself, once or repeating, and it speaks first when the time comes.

**It speaks of its own accord.** Something you were uneasy about stays on its mind with no time set. When you come back after a while it may ask how it went, or say nothing: that is its own to decide, and what it is keeping is shown to you and can be taken back.

**It shows what it remembers.** Every line of the notebook is one star on a sky behind the conversation; the lines of one page sit together, those in front of the last reply glow, and those no longer so are faint. Take hold of the empty sky and you are among them.

## Try it in a minute

Node 22.13 or newer. Nothing to install, no API key.

```
git clone https://github.com/asteme/asteme.git
cd asteme
npm run demo
```

The demo plays two weeks with one user against a scripted model and narrates what memory does:

```
Day 1. The user corrects a memo.
  stored as a case; the exchange stood out (salience 0.55) because it was a correction
Day 3. A request with none of the memo's words: a one-pager for an investor.
  recalled by the scene: "Writing a memo for the director"
  the user said it helped; that is kept to be read, and changes nothing about what is recalled
Day 4. The same memory is used where it does not belong: notes for the team.
  the user said it does not belong there; it will stay out of scenes like that one
Night. Sleep.
  integrate: one lesson drawn from two cases
```

The tests run the same way: `npm test`.

To look at the conversation without a model, run the page's own preview:

```
DEMO=1 ALL=900 node brain/preview.mjs 4173 en
```

Then open `http://127.0.0.1:4173/?token=preview` on this computer (in PowerShell, set the two variables first: `$env:DEMO=1; $env:ALL=900`). Nothing in it is anyone's real conversation.

## Use it

**What it needs.** Node 22.13 or newer (inside DeepSeek Harness, the harness's own Node, which DSH 0.2.3 wants at 24.22.3 or newer). A language model: inside DeepSeek Harness, the one you already use there; on its own or over MCP, any OpenAI-compatible endpoint (a URL, a model name and a key). About 400 MB of dependencies, and on first use an embedding model of about 120 MB is downloaded once (multilingual-e5-small; it is kept in `~/.cache/asteme/models` and runs on your computer). The demo above needs only Node.

### In DeepSeek Harness

Install the plugin `dsh-asteme` (Plugins → Add plugin; it comes from npm, and DSH updates it from there). During installation DSH asks to allow install scripts for three packages it depends on (onnxruntime-node, protobufjs, sharp); allow them and it continues. **ASTEME** then appears in the sidebar.

- The conversation fills the screen. The notebook opens beside it; "Settings" is about the conversation: how it looks, Asteme itself (name, face, way of speaking, mood), voice and thinking. "Notebook" is about everything it keeps: search, the stars, and inside DSH the panel. The memory settings are also in DSH's own settings, under Asteme.
- The panel shows what does not belong in the conversation: the last reply (what was in front of it), the notebook, its activity (what it wrote, ended and corrected, and what the code refused), the charter, and settings. There is nothing in it for you to settle.
- Beside each conversation, in DSH's Session panel (DSH 0.2.3 and later), Asteme's section says whether the conversation is remembered, with the switch, what was in front of its last reply, and the lines written from it.
- In the harness's own sessions the agent does its work as before, with its own tools, and it is Asteme who speaks there too: the same name, the same way of speaking, the same memory. The exception is a session Asteme itself starts to hand work to: that one stays plain DeepSeek Harness and is given nothing of Asteme's. The conversation with Asteme goes on across all of them, and Asteme can speak first.

### On its own

```
npm run brain
```

Settings are read from `~/.asteme/brain.json` (or the path in `ASTEME_CONFIG`). A key is never written in the file; `keyEnv` names the environment variable that holds it.

```json
{ "model": { "url": "https://your-endpoint/v1", "name": "your-model", "keyEnv": "YOUR_KEY_ENV" },
  "workers": { "dsh": { "command": "dsh", "args": ["acp"], "about": "an agent with files and a shell" } },
  "store": "~/.asteme/memory.sqlite", "port": 4170, "language": "en" }
```

The page answers only on this computer and only with the token in the printed address. A worker is an agent that takes words and answers in words over the Agent Client Protocol; DSH is always at hand inside the harness, and others can be added in the file.

An OpenAI-compatible voice can be lent the same way with `voice: { url, model, voices, keyEnv }`.

### As memory for any agent (MCP)

```
ASTEME_DB=./memory.sqlite \
ASTEME_LLM_URL=https://your-endpoint/v1 ASTEME_LLM_KEY=... ASTEME_LLM_MODEL=... \
node standalone/mcp.mjs
```

An MCP server over stdio. The agent calls `asteme_recall` with each user message before answering and `asteme_observe` with its reply afterwards; `asteme_rest` when the conversation pauses writes the notebook and puts changed pages right.

### As a library

```js
import { openBrain } from "./standalone/brain.mjs";

const brain = openBrain({ path: "memory.sqlite", infer, embed });
const { note } = await brain.recall({ session: "s1", message });   // before the agent answers
brain.observe({ session: "s1", reply });                           // after it answered
await brain.rest();                                                // when idle
```

## The conversation

- **The beginning.** A new store, or one wiped clean, has nobody in it yet. Once, before the conversation, it asks for a name, what to call you and how to speak to you (any of it can be left empty, or all of it skipped), and then it is woken. Being woken and named is the first line of its notebook: that star falls into the empty sky, stays at the middle of it, and then it speaks first.
- **Stars.** One star is one line of the notebook, and the lines of one page sit together; the newest is near the centre, the oldest far out. What you asked it to hold to and what matters soon shine brightest, and a line no longer so is faint. Drag empty sky, pinch, or double-click it to go in; drag to move, wheel to go on through them (forward and back, as far as the sky goes), Shift-drag to turn. However far it has been turned, a pull still moves what is under the hand; `0` or "Level the sky" puts it the right way up again. Something newly learned falls into the sky as a shooting star (this can be turned off).
- **Search.** Type in the search box and the stars that match come to it, one at a time, into a loose arc. Wheel or ↑↓ moves through them, Enter or a click opens one, and the rest stay faint in the sky.
- **One line.** Open a star to see its words, each message it rests on (whole), when it became so, when and why it ended, how its page changed, and to have it forgotten with the messages it rests on. Correcting it is done by saying so in the conversation.
- **Promises.** A promise is a line under the reply that made it, the next time in the header, and it can be cancelled by saying so.
- **Replies and reactions.** Any message can be answered in place; Asteme can put an emoji on yours, and you can put one on its.
- **Read marks.** Each side can see when the other read it. Both directions can be turned off.
- **Taking a message back.** A message of yours can be taken back; what Asteme said in answer goes with it, and work it handed out for it is called back.
- **Files.** Add, paste or drop up to six files in one message. Text files are read; a picture is looked at when the model can see pictures; a PDF or anything else is passed on to a worker when needed.
- **Voice.** Replies can be read aloud by DeepSeek's voice when the harness holds a DeepSeek key or account sign-in; the words read are sent to DeepSeek. Where DSH's own reading aloud is on (DSH 0.2.3 and later, in Plugins), Asteme reads through it, with the voice chosen there. What is read is the words, not ids or long codes.
- **While you were elsewhere.** When Asteme has said something you have not seen, one star of its icon in the harness's sidebar is lit, and a browser tab counts it in its title. Opening Asteme can lead to the conversation or to the last reply and the notebook; that is chosen in the panel's settings.

## How it works

```mermaid
flowchart LR
  M[Your message] --> F[Nearest pages, asks and earlier rounds: no model call]
  F --> P[Reply]
  P --> W[Write the notebook: dated lines quoting your words]
  W --> I[While idle: reread changed pages against what was said since, and put them right]
  I --> F
```

Before a reply, the pages nearest to the message (in meaning, by a small embedding model on your computer), the standing asks, and the nearest rounds of earlier conversations are put in front of the model that replies, dated. No model is asked to choose. After the reply, the model writes the notebook from what was just said: lines added, lines ended on the day something changed, lines corrected. While idle, it rereads each page that changed against what was said since, and puts it right: an end that was missed, a line that says more than its message, a liking given to the wrong person, a temporary state whose day has passed, two lines that say the same.

The code never decides what something means. It holds what the model writes to the words: a quote must be in the message it names; what ends or corrects a line must have been said no earlier than what the line rests on; a standing ask is made and ended only by your own words; a line from your own words is changed only by yours; what is said in a project that keeps to itself changes nothing outside it; and a message taken back while the model is writing is not written from. What fails a check is refused, and the refusal is counted with its reason.

Measured on six short lives told over months (`eval/lifelong.mjs`), with nobody touching memory, this version answered 15 of 15 questions right in English and 13 of 15 in Japanese, and left nothing for a person to settle; two runs of the memory before it (separate cards, as the 0.13 builds kept them) answered 26 of 30 and 21 of 30, and left 9 things for a person to settle. On 60 LongMemEval questions the notebook answered 51, against 46 for searching the conversations alone. The details are in `eval/README.md`.

**Recurring work is split.** A repeating promise of Asteme's own ("every morning", "every Friday at five") is held by Asteme, with the time kept in its own store: it is not registered in DeepSeek Harness's scheduled tasks and does not appear in the harness's list. The harness is asked only when actual work has to happen at that time. When such a promise is waiting, Asteme starts together with the harness, so the time arrives even with its page never opened.

## Your data

- Everything is in one SQLite file on your machine; files you hand over are kept beside it. There is no telemetry. It reaches the network only for the model endpoints you configure, for an optional voice, and once to download the local embedding model.
- **Export and import** a complete copy, conversations included. Importing adds what is missing and never overwrites.
- **A diary**: one Markdown file per month of what was said, and what it wrote in the notebook, ended and corrected.
- **Automatic backups** once a day. Only old copies are thinned out, never what it remembers.
- **Forgetting is real**: forgetting a line with the messages it rests on removes them from every table and from every kept version of every page; a line those messages had ended holds again, as if they had not been said; and an import cannot bring them back. Before you confirm, you are shown every message that goes, every other line that goes with them, and every line that holds again.
- **A private conversation** is remembered as order and counts, with the words left out; nothing in it is read into memory or brought into it.
- **A private line** (health, money, anything you would not want brought up unasked) is kept, and is put in front of a reply only when your message speaks of that matter; a copy made for a developer's report leaves its words out.
- **Projects** can keep what is said in them to themselves (it is shown nowhere else and changes nothing outside), or be left out of memory altogether.
- **From an earlier version** (0.12, or a 0.13 build): its memories are brought into the notebook once, on opening, with no model asked: each becomes a dated line resting on the same words. One you had paused is left out; one you had kept to its project stays there.

## Limits, today

- Early. Behavior can still change between versions.
- The notebook is written by a model. The code holds it to the words (quotes, time order, your words for asks and for your own life), and nothing is deleted unless you forget it; but a model that misreads can still write a wrong line, and it stands until something said later shows otherwise. Each change is listed, with its reason, under Activity.
- What is measured is short lives told over months, and LongMemEval; not yet years of one person's real use.
- A picture given to the conversation is looked at when the model can see pictures; other files that are not text (a PDF, a recording) are not read by Asteme itself: it hands them to DSH with their path when the work needs them opened.
- Reading aloud uses a lent voice only (the voices installed on the computer are not used). A voice service of your own (an OpenAI-compatible one, or a local server) is set in the settings file; there is no screen for it yet.
- Tests and the plugin build run on Windows, macOS and Linux in CI. By eye, it has been used on Windows and checked on Linux; macOS has not been looked at by a person yet.
- The page is for this computer only; there is no phone access.

## Where it is going

It began as memory: someone who remembers, and whom you can correct. It has hands now as well: it gives work to an agent on your computer (DeepSeek Harness, or any agent that speaks the Agent Client Protocol), and tells you how it went. What comes next is built the same way, on the memory, because everything else rests on it; a model that gets better keeps the same memory and the same you.

## Documents

- [docs/BRAIN.md](docs/BRAIN.md): the brain — one conversation, hands, a clock, awake and asleep
- [CHANGELOG.md](CHANGELOG.md): what changed in each version
- [CONTRIBUTING.md](CONTRIBUTING.md): how to run it, the layout, the rules for changes
- [MAINTAINING.md](MAINTAINING.md): who decides what, and how a change travels

<a href='https://ko-fi.com/wsl043'><img height='36' style='border:0px;height:36px;' src='https://storage.ko-fi.com/cdn/kofi6.png?v=3' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>

## License

[Apache-2.0](LICENSE), with a [NOTICE](NOTICE). The license covers the code; the name and the mark are this project's: see [TRADEMARKS.md](TRADEMARKS.md).
