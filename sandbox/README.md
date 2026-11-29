# Sandbox

Run the loop without DeepSeek Harness:

```
node sandbox/demo.mjs
```

`story.mjs` plays six weeks with one user against the real notebook: what Asteme writes after a conversation, a plan with a day, a correction, a move that ends a line, a private matter, and a night of going back over the pages that puts one right and is refused one edit. `demo.mjs` narrates it and then asks the notebook the questions a person would ask: why does it think that, what happened to the old address, what did it do, what did it refuse.

No API key, no network, no DSH.

| Port | Sandbox | Real host |
| --- | --- | --- |
| infer(purpose, prompt, maxTokens) | scripted answers per purpose | a model call per purpose |
| embed(texts, kind) | a small vocabulary of situations (`test/helpers.mjs`) | local multilingual embedding model |
| records | one ingested event per message | DSH session events |
| scheduling | direct calls | turn end, idle, background interval |

To try another behavior, edit the scripted answers in `story.mjs`. The core does not import anything from the host, so changes here cannot break the adapter. The same story feeds the panel preview (`node client/preview/snapshot.mjs`), and `test/adapter.test.mjs` checks that what the panel is shown of it has pages, lines, a last reply and a day-by-day.
