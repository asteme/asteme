<p align="center">
  <img src="docs/banner.de.jpg" alt="Asteme: jemand, mit dem du sprichst, und jedes Mal derselbe. Es führt sein eigenes Notizbuch über dich und hält es selbst richtig." width="100%">
</p>

<p align="center">
  <a href="https://github.com/asteme/asteme/actions/workflows/test.yml"><img src="https://github.com/asteme/asteme/actions/workflows/test.yml/badge.svg" alt="tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-3c6eb4" alt="license: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A5%2022.13-3c873a" alt="node 22.13 or newer">
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.zh.md">中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.fr.md">Français</a> · Deutsch · <a href="README.ru.md">Русский</a> · <a href="README.pt.md">Português</a>
</p>

<p align="center"><a href="https://asteme.github.io/asteme/de/">Website</a></p>

**Eine lokale KI mit Langzeitgedächtnis, mit der du sprichst.** Sie läuft auf deinem Rechner mit dem Sprachmodell deiner Wahl, bewahrt alles, woran sie sich erinnert, in einer einzigen SQLite-Datei auf und lässt sich als Plugin für [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), als eigene Seite oder als MCP-Gedächtnisserver für jeden Agenten nutzen.

Eine Minute: Etwas, das vor langer Zeit gesagt wurde, kommt zurück, wenn sein Moment da ist, ein Versprechen wird gehalten, und der Himmel zeigt alles, woran Asteme sich erinnert. Mit Ton ist dazu ein Klavier zu hören. Der Film ist auf Englisch.

https://github.com/user-attachments/assets/fb9aff91-1248-4deb-847e-577771f62fae

<details>
<summary>Was der Film zeigt, in Worten</summary>

Ein Geburtstagsabend: „Heute Geburtstag. Fühlt sich an, als liefe mir die Zeit davon.“ Asteme antwortet mit einem Satz von vor drei Jahren: „Wenn ich mit vierzig das Buch noch nicht angefangen habe, erinnere mich daran, wer ich war.“ Die Erinnerung öffnet sich neben dem Gespräch, mit dem genauen Satz, auf dem sie beruht, und dem Tag, an dem er gesagt wurde. Asteme sagt, es werde am Samstagmorgen nachfragen, und am Samstagmorgen spricht es zuerst: „Was macht das Buch?“ „Zwei Seiten. Sie sind schlecht.“ „Zwei Seiten gibt es jetzt. An deinem Geburtstag gab es keine.“ Dann der Himmel: Ein Wort wird getippt, und alles, was je über das Buch gesagt wurde, tritt aus den Sternen hervor. Alles ist erfunden; es ist niemandes echtes Gespräch.

</details>

# ASTEME

Asteme ist jemand, mit dem du sprichst, und jedes Mal derselbe. Es führt sein eigenes Notizbuch über dich: was du ihm sagst, datiert, und jede Zeile beruht auf den Worten, die du gesagt hast. Es schreibt das Notizbuch nach jedem Gespräch, stellt es selbst richtig, wenn sich etwas ändert, und holt die Seiten, auf die es ankommt, in den Sinn, wenn du von ihnen sprichst. Niemand muss es pflegen.

Es läuft auf deinem Rechner. Alles, was es sich merkt, liegt in einer einzigen SQLite-Datei; was du ihm gibst, wird neben dieser Datei aufbewahrt.

Heute hat es zwei Formen:

- **Im DeepSeek Harness**, als Plugin: Das Gespräch ist ein Bildschirm im Harness, und ein Einstellungsfeld sitzt daneben.
- **Für sich allein**, als Gehirn: eine Seite auf diesem Rechner, ausgeliefert von `brain/cli.mjs`.

Beide sprechen, erinnern sich und halten Versprechen, auf derselben Maschinerie. Jede hat ihren eigenen Speicher: Das Plugin nutzt den Speicher des Harness-Profils, und das eigenständige Gehirn nutzt den Speicher aus seiner Einstellungsdatei oder einen Speicher pro Person mit `--person <name>`. `export` und `import` schreiben eine ganze Person heraus und lesen sie wieder ein, so lässt sich eine Person zwischen den beiden verschieben. Sonst sehen sie die Speicher des jeweils anderen nicht.

**Status: in Entwicklung.** Asteme wird noch gebaut. Das Verhalten kann sich ändern, und es kann versagen oder Daten verlieren. Verlass dich noch nicht für etwas Wichtiges darauf.

## Was daran anders ist

Gedächtnis für ein Sprachmodell ist meistens eine Suche: Text, der der Nachricht ähnelt, wird geholt und dem Modell vorgelegt. Asteme behält diese Suche und unterscheidet sich darin, was es daneben behält.

**Es führt sein eigenes Notizbuch, und niemand pflegt es.** Eine Seite für jedes Ding in deinem Leben (wo du wohnst, deine Arbeit, deine Tochter, wie du deine Post geschrieben haben willst), mit datierten Zeilen. Nach einem Gespräch schreibt es, was es beim nächsten Mal wissen wollen würde; wenn es nichts zu tun hat, liest es die geänderten Seiten gegen das, was seither gesagt wurde, neu und stellt sie richtig. Nichts wartet auf dich: Es gibt keine Schlange von Erinnerungen zum Bestätigen und kein „Gilt das noch?“.

**Was sich geändert hat, wird beendet, nicht gelöscht, und die Zeit entscheidet, was jetzt gilt.** „Wir sind nach Osaka zurückgezogen“ beendet an diesem Tag die Zeile über Fukuoka, in deinen Worten, und die alte Zeile bleibt als das, was vorher war. Etwas früher Gesagtes kann niemals etwas später Gesagtes beenden, was ein Modell auch vorzieht. „Ich bin bis Freitag in Tokio“ gilt bis Freitag und geht dann von selbst vorbei.

**Jede Zeile endet bei deinen eigenen Worten.** Jede Zeile zitiert die Nachricht, auf der sie beruht, und der Code prüft, ob das Zitat wirklich in dieser Nachricht steht, bevor etwas geschrieben wird. Was du über dein eigenes Leben gesagt hast, ändert nur, was du sagst, nicht etwas, das der Assistent zu dir gesagt hat. Öffne eine Zeile, und du siehst jede Nachricht, auf der sie beruht, Wort für Wort, wann sie so geworden ist, wann und warum sie endete und jede Fassung ihrer Seite.

**Was du gesagt hast, wird so gefunden, wie du es gesagt hast.** Neben dem Notizbuch werden auch die Gespräche selbst durchsucht, in der Sprache, in der sie geführt wurden. Ein Datum, eine Zahl, die Reihenfolge der Ereignisse, was Asteme selbst dir letzten Monat gesagt hat: Das kommt in den Worten zurück, die damals gebraucht wurden, zusammen mit dem Tag.

**Was du ihm aufträgst einzuhalten, bleibt vor Augen.** „Wenn ich nach einem Rezept frage, prüfe es auf Erdnüsse.“ „Wenn ich gerade einem Kunden einen Termin versprechen will, erinnere mich daran, zuerst Mira zu fragen.“ So ein Auftrag wird nicht dem Gedächtnis überlassen: Er steht vor jeder Antwort, wird dir gezeigt und endet, wenn du es sagst.

**Eine Antwort wartet nicht auf die Erinnerung.** Vor einer Antwort wird kein Modell gefragt: Die nächsten Seiten, die Aufträge und die nächsten Runden früherer Gespräche werden so, wie sie sind, mit Datum davorgelegt.

**Was privat ist, bleibt aus dem Weg.** Eine Zeile über deine Gesundheit, dein Geld oder etwas anderes, das du nicht ungefragt zur Sprache gebracht haben willst, wird behalten und kommt nur in den Sinn, wenn du selbst davon sprichst.

**Es hält Versprechen.** „Frag mich im Juni noch einmal“ wird ein Versprechen, das Asteme selbst hält, einmal oder wiederholt, und es spricht zuerst, wenn die Zeit kommt.

**Es spricht von sich aus.** Etwas, das dir unangenehm war, bleibt ihm im Kopf, ohne feste Zeit. Wenn du nach einer Weile zurückkommst, kann es fragen, wie es gelaufen ist, oder nichts sagen: das entscheidet es selbst, und was es behält, siehst du, und du kannst es zurücknehmen.

**Es zeigt, was es sich merkt.** Jede Zeile des Notizbuchs ist ein Stern an einem Himmel hinter dem Gespräch; die Zeilen einer Seite sitzen beieinander, die vor der letzten Antwort stehen, leuchten, und die, die nicht mehr gelten, sind blass. Pack den leeren Himmel an, und du bist mitten unter ihnen.

## In einer Minute ausprobieren

Node 22.13 oder neuer. Nichts zu installieren, kein API-Schlüssel.

```
git clone https://github.com/asteme/asteme.git
cd asteme
npm run demo
```

Die Demo spielt zwei Wochen mit einem Nutzer gegen ein Modell nach Drehbuch durch und erzählt, was das Gedächtnis tut:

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

Die Tests laufen genauso: `npm test`.

Um das Gespräch ohne Modell anzusehen, starte die Vorschau der Seite selbst:

```
DEMO=1 ALL=900 node brain/preview.mjs 4173 de
```

Öffne dann `http://127.0.0.1:4173/?token=preview` auf diesem Rechner (in PowerShell zuerst die beiden Variablen setzen: `$env:DEMO=1; $env:ALL=900`). Nichts darin ist das echte Gespräch von jemandem.

## Verwendung

**Was es braucht.** Node 22.13 oder neuer (im DeepSeek Harness der Node des Harness selbst, den DSH 0.2.3 mit 24.22.3 oder neuer will). Ein Sprachmodell: im DeepSeek Harness das, das du dort ohnehin benutzt; für sich allein oder über MCP jeder OpenAI-kompatible Endpunkt (eine URL, ein Modellname und ein Schlüssel). Etwa 400 MB Abhängigkeiten, und beim ersten Gebrauch wird einmalig ein Embedding-Modell von etwa 120 MB heruntergeladen (multilingual-e5-small; es liegt in `~/.cache/asteme/models` und läuft auf deinem Rechner). Die Demo oben braucht nur Node.

### Im DeepSeek Harness

Installiere das Plugin `dsh-asteme` (Plugins → Plugin hinzufügen; es kommt von npm, und DSH aktualisiert es von dort). Während der Installation fragt DSH, ob Installationsskripte für drei Pakete erlaubt werden, von denen es abhängt (onnxruntime-node, protobufjs, sharp); erlaube sie, und es läuft weiter. Danach erscheint **ASTEME** in der Seitenleiste.

- Das Gespräch füllt den Bildschirm. Das Notizbuch öffnet sich daneben; „Einstellungen“ betrifft das Gespräch: wie es aussieht, Asteme selbst (Name, Gesicht, Art zu sprechen, Stimmung), Stimme und Denken. „Notizbuch“ betrifft alles, was es behält: die Suche, die Sterne und im DSH das Feld. Die Erinnerungseinstellungen stehen auch in den Einstellungen von DSH selbst, unter Asteme.
- Das Feld zeigt, was nicht ins Gespräch gehört: die letzte Antwort (was vor ihr stand), das Notizbuch, seine Aktivität (was es geschrieben, beendet und korrigiert hat und was der Code abgelehnt hat), die Charta und die Einstellungen. Es gibt darin nichts für dich zu erledigen.
- Neben jedem Gespräch, im Sitzungs-Panel von DSH (DSH 0.2.3 und später), sagt Astemes Abschnitt, ob das Gespräch erinnert wird, mit dem Schalter, was vor seiner letzten Antwort stand und welche Zeilen daraus geschrieben wurden.
- In den eigenen Sitzungen des Harness tut der Agent seine Arbeit wie zuvor, mit seinen eigenen Werkzeugen, und auch dort spricht Asteme: derselbe Name, dieselbe Art zu sprechen, dasselbe Gedächtnis. Die Ausnahme ist eine Sitzung, die Asteme selbst öffnet, um Arbeit abzugeben: Sie bleibt schlicht DeepSeek Harness und bekommt nichts von Asteme. Das Gespräch mit Asteme geht über alle hinweg weiter, und Asteme kann zuerst sprechen.

### Für sich allein

```
npm run brain
```

Die Einstellungen werden aus `~/.asteme/brain.json` gelesen (oder aus dem Pfad in `ASTEME_CONFIG`). Ein Schlüssel steht nie in der Datei; `keyEnv` nennt die Umgebungsvariable, die ihn enthält.

```json
{ "model": { "url": "https://your-endpoint/v1", "name": "your-model", "keyEnv": "YOUR_KEY_ENV" },
  "workers": { "dsh": { "command": "dsh", "args": ["acp"], "about": "an agent with files and a shell" } },
  "store": "~/.asteme/memory.sqlite", "port": 4170, "language": "en" }
```

Die Seite antwortet nur auf diesem Rechner und nur mit dem Token in der angezeigten Adresse. Ein Worker ist ein Agent, der über das Agent Client Protocol Worte entgegennimmt und in Worten antwortet; DSH ist im Harness immer zur Hand, andere lassen sich in der Datei hinzufügen.

Eine OpenAI-kompatible Stimme lässt sich auf dieselbe Weise ausleihen, mit `voice: { url, model, voices, keyEnv }`.

### Als Erinnerung für jeden Agenten (MCP)

```
ASTEME_DB=./memory.sqlite \
ASTEME_LLM_URL=https://your-endpoint/v1 ASTEME_LLM_KEY=... ASTEME_LLM_MODEL=... \
node standalone/mcp.mjs
```

Ein MCP-Server über stdio. Der Agent ruft `asteme_recall` mit jeder Nutzernachricht vor der Antwort auf und `asteme_observe` mit seiner Antwort danach; `asteme_rest` schreibt, wenn das Gespräch pausiert, das Notizbuch und stellt geänderte Seiten richtig.

### Als Bibliothek

```js
import { openBrain } from "./standalone/brain.mjs";

const brain = openBrain({ path: "memory.sqlite", infer, embed });
const { note } = await brain.recall({ session: "s1", message });   // before the agent answers
brain.observe({ session: "s1", reply });                           // after it answered
await brain.rest();                                                // when idle
```

## Das Gespräch

- **Der Anfang.** Ein neuer Speicher, oder ein geleerter, hat noch niemanden darin. Einmal, vor dem Gespräch, fragt es nach einem Namen, wie es dich nennen soll und wie es mit dir sprechen soll (alles davon kann leer bleiben, oder ganz übersprungen werden), und dann wird es geweckt. Geweckt und benannt zu werden ist die erste Zeile seines Notizbuchs: Dieser Stern fällt in den leeren Himmel, bleibt in dessen Mitte, und dann spricht es zuerst.
- **Sterne.** Ein Stern ist eine Zeile des Notizbuchs, und die Zeilen einer Seite sitzen beieinander; die neueste ist nahe der Mitte, die älteste weit draußen. Was du ihm aufgetragen hast einzuhalten, und was bald ansteht, leuchten am hellsten, und eine Zeile, die nicht mehr gilt, ist blass. Zieh den leeren Himmel, zoom ihn mit zwei Fingern oder doppelklicke ihn, um hineinzugehen; Ziehen bewegt, das Rad führt zwischen ihnen hindurch (vor und zurück, so weit der Himmel reicht), Shift-Ziehen dreht. Wie weit es auch gedreht wurde, ein Ziehen bewegt weiter, was unter der Hand liegt; `0` oder „Himmel ausrichten“ stellt es wieder richtig hin. Etwas neu Gelerntes fällt als Sternschnuppe in den Himmel (das lässt sich abschalten).
- **Suche.** Tippe ins Suchfeld, und die passenden Sterne kommen einer nach dem anderen in einem lockeren Bogen herbei. Rad oder ↑↓ bewegt durch sie, Enter oder ein Klick öffnet einen, und die übrigen bleiben blass im Himmel.
- **Eine Zeile.** Öffne einen Stern, um seine Worte zu sehen, jede Nachricht, auf der er beruht (vollständig), wann er so geworden ist, wann und warum er endete, wie sich seine Seite verändert hat, und um ihn mit den Nachrichten, auf denen er beruht, vergessen zu lassen. Korrigiert wird er, indem du es im Gespräch sagst.
- **Versprechen.** Ein Versprechen ist eine Zeile unter der Antwort, die es gegeben hat, beim nächsten Mal im Kopfbereich, und es lässt sich absagen, indem du es sagst.
- **Antworten und Reaktionen.** Jede Nachricht lässt sich an Ort und Stelle beantworten; Asteme kann ein Emoji auf deine setzen, und du kannst eines auf seine setzen.
- **Lesemarken.** Jede Seite kann sehen, wann die andere gelesen hat. Beide Richtungen lassen sich abschalten.
- **Eine Nachricht zurücknehmen.** Eine deiner Nachrichten lässt sich zurücknehmen; was Asteme darauf geantwortet hat, geht mit, und Arbeit, die es dafür vergeben hat, wird zurückgerufen.
- **Dateien.** Bis zu sechs Dateien in einer Nachricht hinzufügen, einfügen oder ablegen. Textdateien werden gelesen; ein Bild wird angesehen, wenn das Modell Bilder sehen kann; ein PDF oder etwas anderes wird bei Bedarf an einen Worker weitergegeben.
- **Stimme.** Antworten können von DeepSeeks Stimme vorgelesen werden, wenn der Harness einen DeepSeek-Schlüssel oder eine Konto-Anmeldung hat; die vorgelesenen Worte werden an DeepSeek gesendet. Wo DSHs eigenes Vorlesen an ist (DSH 0.2.3 und später, in den Plugins), liest Asteme darüber, mit der dort gewählten Stimme. Vorgelesen werden die Worte, nicht IDs oder lange Codes.
- **Während du woanders warst.** Wenn Asteme etwas gesagt hat, das du nicht gesehen hast, leuchtet ein Stern seines Symbols in der Seitenleiste des Harness, und ein Browser-Tab zählt es im Titel. Asteme zu öffnen kann zum Gespräch führen oder zur letzten Antwort und zum Notizbuch; das wird in den Einstellungen des Feldes gewählt.

## Wie es funktioniert

```mermaid
flowchart LR
  M[Deine Nachricht] --> F[Nächste Seiten, Aufträge und frühere Runden: kein Modellaufruf]
  F --> P[Antwort]
  P --> W[Notizbuch schreiben: datierte Zeilen, die deine Worte zitieren]
  W --> I[Wenn nichts zu tun ist: geänderte Seiten gegen das seither Gesagte neu lesen und richtigstellen]
  I --> F
```

Vor einer Antwort werden dem Modell, das antwortet, die Seiten, die der Nachricht am nächsten liegen (der Bedeutung nach, mit einem kleinen Embedding-Modell auf deinem Rechner), die bestehenden Aufträge und die nächsten Runden früherer Gespräche mit Datum vorgelegt. Kein Modell wird gefragt, etwas auszuwählen. Nach der Antwort schreibt das Modell das Notizbuch aus dem, was gerade gesagt wurde: Zeilen hinzugefügt, Zeilen an dem Tag beendet, an dem sich etwas geändert hat, Zeilen korrigiert. Wenn es nichts zu tun hat, liest es jede Seite, die sich geändert hat, gegen das, was seither gesagt wurde, neu und stellt sie richtig: ein verpasstes Ende, eine Zeile, die mehr sagt als ihre Nachricht, eine Vorliebe, die der falschen Person gegeben wurde, ein vorübergehender Zustand, dessen Tag vorbei ist, zwei Zeilen, die dasselbe sagen.

Der Code entscheidet nie, was etwas bedeutet. Er hält, was das Modell schreibt, an die Worte: Ein Zitat muss in der Nachricht stehen, die es nennt; was eine Zeile beendet oder korrigiert, darf nicht früher gesagt worden sein als das, worauf die Zeile beruht; ein bestehender Auftrag entsteht und endet nur durch deine eigenen Worte; eine Zeile aus deinen eigenen Worten ändert nur deine; was in einem Projekt gesagt wird, das für sich bleibt, ändert nichts außerhalb; und aus einer Nachricht, die zurückgenommen wird, während das Modell schreibt, wird nicht geschrieben. Was eine Prüfung nicht besteht, wird abgelehnt, und die Ablehnung wird mit ihrem Grund gezählt.

An sechs kurzen Leben, die über Monate erzählt werden (`eval/lifelong.mjs`), gemessen, ohne dass jemand die Erinnerung angefasst hat, beantwortete diese Version im Englischen 15 von 15 Fragen richtig und im Japanischen 13 von 15 und ließ nichts für einen Menschen zu erledigen; zwei Läufe der Erinnerung davor (getrennte Karten, wie die 0.13-Builds sie hielten) beantworteten 26 von 30 und 21 von 30 und ließen 9 Dinge für einen Menschen zu erledigen. Bei 60 LongMemEval-Fragen beantwortete das Notizbuch 51, gegenüber 46 beim Durchsuchen der Gespräche allein. Die Einzelheiten stehen in `eval/README.md`.

**Wiederkehrende Arbeit ist getrennt.** Ein wiederkehrendes Versprechen von Asteme selbst („jeden Morgen“, „jeden Freitag um fünf“) hält Asteme, mit der Zeit in seinem eigenen Speicher: Es ist nicht in den geplanten Aufgaben von DeepSeek Harness eingetragen und erscheint nicht in der Liste des Harness. Der Harness wird nur gefragt, wenn zu dieser Zeit tatsächlich Arbeit anfällt. Wenn ein solches Versprechen wartet, startet Asteme zusammen mit dem Harness, damit die Zeit auch dann kommt, wenn seine Seite nie geöffnet wird.

## Deine Daten

- Alles liegt in einer SQLite-Datei auf deinem Rechner; Dateien, die du übergibst, werden daneben aufbewahrt. Es gibt keine Telemetrie. Es erreicht das Netz nur für die Modell-Endpunkte, die du einrichtest, für eine optionale Stimme, und einmal, um das lokale Embedding-Modell herunterzuladen.
- **Exportieren und importieren** einer vollständigen Kopie, Gespräche eingeschlossen. Importieren ergänzt, was fehlt, und überschreibt nie.
- **Ein Tagebuch**: eine Markdown-Datei pro Monat darüber, was gesagt wurde und was es ins Notizbuch geschrieben, beendet und korrigiert hat.
- **Automatische Sicherungen** einmal am Tag. Ausgedünnt werden nur alte Kopien, nie das, was es sich merkt.
- **Vergessen ist echt**: eine Zeile mit den Nachrichten zu vergessen, auf denen sie beruht, entfernt sie aus jeder Tabelle und aus jeder behaltenen Fassung jeder Seite; eine Zeile, die diese Nachrichten beendet hatten, gilt wieder, als wären sie nicht gesagt worden; und ein Import kann sie nicht zurückbringen. Bevor du bestätigst, siehst du jede Nachricht, die geht, jede andere Zeile, die mit ihnen geht, und jede Zeile, die wieder gilt.
- **Ein privates Gespräch** wird als Reihenfolge und Anzahl erinnert, mit ausgelassenen Worten; nichts daraus wird in die Erinnerung gelesen oder in sie hineingebracht.
- **Eine private Zeile** (Gesundheit, Geld, alles, was du nicht ungefragt zur Sprache gebracht haben willst) wird behalten und nur dann vor eine Antwort gelegt, wenn deine Nachricht von diesem Ding spricht; eine Kopie für einen Entwicklerbericht lässt ihre Worte aus.
- **Projekte** können, was in ihnen gesagt wird, für sich behalten (es wird nirgends sonst gezeigt und ändert nichts außerhalb) oder ganz aus der Erinnerung herauslassen.
- **Aus einer früheren Version** (0.12 oder ein 0.13-Build): Deren Erinnerungen werden beim Öffnen einmal ins Notizbuch gebracht, ohne dass ein Modell gefragt wird: Jede wird eine datierte Zeile, die auf denselben Worten beruht. Eine, die du pausiert hattest, bleibt aus; eine, die du bei ihrem Projekt gehalten hattest, bleibt dort.

## Grenzen, heute

- Früh. Das Verhalten kann sich zwischen Versionen noch ändern.
- Das Notizbuch schreibt ein Modell. Der Code hält es an die Worte (Zitate, zeitliche Reihenfolge, deine Worte für Aufträge und für dein eigenes Leben), und nichts wird gelöscht, außer du vergisst es; aber ein Modell, das sich verliest, kann trotzdem eine falsche Zeile schreiben, und sie bleibt, bis etwas später Gesagtes das Gegenteil zeigt. Jede Änderung steht mit ihrem Grund unter Aktivität.
- Gemessen sind kurze Leben über Monate und LongMemEval; noch nicht Jahre echten Gebrauchs durch einen Menschen.
- Ein Bild, das dem Gespräch gegeben wird, wird angesehen, wenn das Modell Bilder sehen kann; andere Dateien, die kein Text sind (ein PDF, eine Aufnahme), liest Asteme selbst nicht: Es gibt sie DSH mit ihrem Pfad, wenn die Arbeit sie geöffnet braucht.
- Vorlesen nutzt nur eine ausgeliehene Stimme (die auf dem Rechner installierten Stimmen werden nicht verwendet). Ein eigener Stimmdienst (ein OpenAI-kompatibler oder ein lokaler Server) wird in der Einstellungsdatei eingerichtet; einen Bildschirm dafür gibt es noch nicht.
- Tests und der Plugin-Build laufen in CI unter Windows, macOS und Linux. Mit den Augen benutzt wurde es unter Windows, geprüft unter Linux; macOS hat noch kein Mensch angesehen.
- Die Seite ist nur für diesen Rechner; es gibt keinen Zugriff vom Telefon.

## Wohin es geht

Es begann als Erinnerung: jemand, der sich erinnert und den du korrigieren kannst. Inzwischen hat es auch Hände: Es gibt Arbeit an einen Agenten auf deinem Rechner (DeepSeek Harness oder jeden Agenten, der das Agent Client Protocol spricht) und sagt dir, wie es ausgegangen ist. Was als Nächstes kommt, wird genauso gebaut, auf der Erinnerung, weil alles andere auf ihr ruht; ein Modell, das besser wird, behält dieselbe Erinnerung und dich, wie du bist.

## Dokumente

- [docs/BRAIN.md](docs/BRAIN.md): das Gehirn — ein Gespräch, Hände, eine Uhr, wach und schlafend
- [CHANGELOG.md](CHANGELOG.md): was sich in jeder Version geändert hat
- [CONTRIBUTING.md](CONTRIBUTING.md): wie man es startet, der Aufbau, die Regeln für Änderungen
- [MAINTAINING.md](MAINTAINING.md): wer was entscheidet und wie eine Änderung wandert

<a href='https://ko-fi.com/wsl043'><img height='36' style='border:0px;height:36px;' src='https://storage.ko-fi.com/cdn/kofi6.png?v=3' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>

## Lizenz

[Apache-2.0](LICENSE), mit einer [NOTICE](NOTICE). Die Lizenz gilt für den Code; der Name und die Marke gehören zu diesem Projekt: siehe [TRADEMARKS.md](TRADEMARKS.md).
