<p align="center">
  <img src="docs/banner.fr.jpg" alt="Asteme : quelqu'un à qui vous parlez, et le même à chaque fois. Il tient son propre carnet sur vous et le corrige lui-même." width="100%">
</p>

<p align="center">
  <a href="https://github.com/asteme/asteme/actions/workflows/test.yml"><img src="https://github.com/asteme/asteme/actions/workflows/test.yml/badge.svg" alt="tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-3c6eb4" alt="license: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A5%2022.13-3c873a" alt="node 22.13 or newer">
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.zh.md">中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · Français · <a href="README.de.md">Deutsch</a> · <a href="README.ru.md">Русский</a> · <a href="README.pt.md">Português</a>
</p>

<p align="center"><a href="https://asteme.github.io/asteme/fr/">Site</a></p>

**Une IA locale à qui l'on parle, dotée d'une mémoire à long terme.** Elle tourne sur votre ordinateur avec le modèle de langage de votre choix, garde tout ce dont elle se souvient dans un seul fichier SQLite, et s'utilise comme plugin de [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), comme une page à part entière ou comme serveur de mémoire MCP pour n'importe quel agent.

Une minute : une phrase dite il y a longtemps revient quand son moment arrive, une promesse est tenue, et le ciel montre tout ce dont Asteme se souvient. Si vous mettez le son, un piano joue en fond. Le film est en anglais.

https://github.com/user-attachments/assets/fb9aff91-1248-4deb-847e-577771f62fae

<details>
<summary>Ce que montre le film, en quelques mots</summary>

Un soir d'anniversaire : « C'est mon anniversaire aujourd'hui. J'ai l'impression que le temps m'est compté. » Asteme répond par une phrase dite trois ans plus tôt : « Si je n'ai pas commencé le livre à quarante ans, rappelle-moi qui j'étais. » Le souvenir s'ouvre à côté de la conversation, avec la phrase exacte sur laquelle il repose et le jour où elle a été dite. Asteme dit qu'elle posera la question samedi matin, et samedi matin elle parle la première : « Où en est le livre ? » « Deux pages. Elles sont mauvaises. » « Deux pages existent maintenant. Le jour de ton anniversaire, il n'y en avait aucune. » Puis le ciel : on tape un mot, et tout ce qui a été dit un jour sur le livre sort d'entre les étoiles. Tout est inventé ; ce n'est la conversation réelle de personne.

</details>

# ASTEME

Asteme est quelqu'un à qui vous parlez, et le même à chaque fois. Elle tient son propre carnet sur vous : ce que vous lui dites, daté, et chaque ligne s'appuie sur les mots que vous avez dits. Elle écrit le carnet après chaque conversation, le corrige d'elle-même quand quelque chose change, et fait revenir à l'esprit les pages qui comptent quand vous en parlez. Personne n'a à s'en occuper.

Elle tourne sur votre ordinateur. Tout ce qu'elle retient tient dans un seul fichier SQLite ; ce que vous lui confiez est gardé à côté de ce fichier.

Aujourd'hui, elle a deux formes :

- **Dans DeepSeek Harness**, comme plugin : la conversation est un écran du harness, et un panneau de réglages se tient à côté.
- **Seule**, comme cerveau : une page sur cet ordinateur, servie par `brain/cli.mjs`.

Les deux parlent, retiennent et tiennent parole, sur la même machinerie. Chacune a son propre magasin : le plugin utilise le magasin du profil du harness, et le cerveau autonome utilise le magasin de son fichier de réglages, ou un magasin par personne avec `--person <name>`. `export` et `import` écrivent et ramènent une personne entière, de sorte qu'une personne peut passer de l'un à l'autre. Sinon, ils ne voient pas le magasin de l'autre.

**Statut : en développement.** Asteme est encore en construction. Le comportement peut changer, et elle peut échouer ou perdre des données. Ne vous appuyez pas encore sur elle pour quoi que ce soit d'important.

## Ce qui la distingue

Pour un modèle de langage, la mémoire est le plus souvent une recherche : on va chercher le texte qui ressemble au message et on le place devant le modèle. Asteme garde cette recherche, et se distingue par ce qu'elle garde à côté d'elle.

**Elle tient son propre carnet, et personne ne s'en occupe.** Une page par sujet de votre vie (où vous habitez, votre travail, votre fille, la façon dont vous aimez que l'on vous écrive un courrier), avec des lignes datées. Après une conversation, elle écrit ce qu'elle voudrait savoir la prochaine fois ; quand elle est libre, elle relit les pages qui ont changé au regard de ce qui a été dit depuis, et les corrige. Rien ne vous attend : il n'y a pas de file de souvenirs à confirmer ni de « est-ce toujours vrai ? ».

**Ce qui change est clos, pas effacé, et le temps décide de ce qui est maintenant.** « Nous sommes revenus à Osaka » clôt ce jour-là la ligne sur Fukuoka, dans vos mots, et l'ancienne ligne reste comme ce qui était avant. Ce qui a été dit plus tôt ne peut jamais clore ce qui a été dit plus tard, quoi qu'un modèle préfère. « Je suis à Tokyo jusqu'à vendredi » tient jusqu'à vendredi puis passe tout seul.

**Chaque ligne aboutit à vos propres mots.** Chaque ligne cite le message sur lequel elle repose, et le code vérifie que la citation est bien dans ce message avant que quoi que ce soit ne soit écrit. Ce que vous avez dit de votre propre vie n'est changé que par ce que vous dites, pas par ce que l'assistant vous a dit. Ouvrez une ligne et vous voyez chaque message sur lequel elle repose, mot pour mot, quand elle est devenue ainsi, quand et pourquoi elle s'est close, et chaque version de sa page.

**Ce que vous avez dit se retrouve tel que vous l'avez dit.** À côté du carnet, on cherche aussi dans les conversations elles-mêmes, dans la langue où elles ont eu lieu. Une date, un nombre, l'ordre des événements, ce qu'Asteme elle-même vous a dit le mois dernier : ils reviennent dans les mots qui ont été employés, avec le jour.

**Ce que vous lui demandez de respecter reste sous ses yeux.** « Chaque fois que je te demande une recette, vérifie si elle contient des cacahuètes. » « Si je m'apprête à promettre une date à un client, rappelle-moi de demander d'abord à Mira. » Une telle demande n'est pas laissée à la mémoire : elle est présente avant chaque réponse, elle vous est montrée et elle prend fin quand vous le dites.

**Une réponse n'attend pas la mémoire.** Avant une réponse, aucun modèle n'est sollicité : les pages les plus proches, les demandes et les tours les plus proches de conversations antérieures sont placés devant tels quels, datés.

**Ce qui est privé reste à l'écart.** Une ligne sur votre santé, votre argent ou toute autre chose que vous ne voudriez pas voir surgir sans qu'on vous le demande est gardée, et ne revient à l'esprit que quand vous parlez vous-même de ce sujet.

**Elle tient parole.** « Redemande-moi en juin » devient une promesse qu'Asteme porte elle-même, une seule fois ou répétée, et elle parle la première quand le moment arrive.

**Elle parle d'elle-même.** Ce qui vous préoccupait lui reste en tête, sans heure fixée. Quand vous revenez après un moment, elle peut vous demander comment cela s'est passé, ou ne rien dire : c'est à elle de décider, et ce qu'elle garde vous est montré, et vous pouvez le retirer.

**Elle montre ce dont elle se souvient.** Chaque ligne du carnet est une étoile dans un ciel derrière la conversation ; les lignes d'une même page se tiennent ensemble, celles qui sont devant la dernière réponse brillent, et celles qui ne valent plus sont pâles. Saisissez le ciel vide et vous êtes parmi elles.

## L'essayer en une minute

Node 22.13 ou plus récent. Rien à installer, aucune clé d'API.

```
git clone https://github.com/asteme/asteme.git
cd asteme
npm run demo
```

La démo rejoue deux semaines avec un utilisateur face à un modèle scripté et raconte ce que fait la mémoire :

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

Les tests se déroulent de la même manière : `npm test`.

Pour regarder la conversation sans modèle, lancez l'aperçu de la page elle-même :

```
DEMO=1 ALL=900 node brain/preview.mjs 4173 fr
```

Ouvrez ensuite `http://127.0.0.1:4173/?token=preview` sur cet ordinateur (dans PowerShell, définissez d'abord les deux variables : `$env:DEMO=1; $env:ALL=900`). Rien de ce qu'elle contient n'est la vraie conversation de qui que ce soit.

## L'utiliser

**Ce qu'il lui faut.** Node 22.13 ou plus récent (dans DeepSeek Harness, le Node du harness lui-même, que DSH 0.2.3 veut en 24.22.3 ou plus récent). Un modèle de langage : dans DeepSeek Harness, celui que vous y utilisez déjà ; seule ou par MCP, n'importe quel point de terminaison compatible OpenAI (une URL, un nom de modèle et une clé). Environ 400 Mo de dépendances, et au premier usage un modèle d'embeddings d'environ 120 Mo est téléchargé une seule fois (multilingual-e5-small ; il est conservé dans `~/.cache/asteme/models` et tourne sur votre ordinateur). La démo ci-dessus ne demande que Node.

### Dans DeepSeek Harness

Installez le plugin `dsh-asteme` (Plugins → Ajouter un plugin ; il vient de npm, et DSH le met à jour depuis là). Pendant l'installation, DSH demande d'autoriser les scripts d'installation de trois paquets dont il dépend (onnxruntime-node, protobufjs, sharp) ; autorisez-les et il continue. **ASTEME** apparaît alors dans la barre latérale.

- La conversation occupe tout l'écran. Le carnet s'ouvre à côté ; « Réglages » concerne la conversation : son apparence, Asteme elle-même (nom, visage, façon de parler, humeur), la voix et la réflexion. « Carnet » concerne tout ce qu'elle garde : la recherche, les étoiles et, dans DSH, le panneau. Les réglages de mémoire sont aussi dans les réglages propres à DSH, sous Asteme.
- Le panneau montre ce qui n'a pas sa place dans la conversation : la dernière réponse (ce qui était devant elle), le carnet, son activité (ce qu'elle a écrit, clos et corrigé, et ce que le code a refusé), la charte et les réglages. Il n'y a rien pour vous à y régler.
- À côté de chaque conversation, dans le panneau des sessions de DSH (DSH 0.2.3 et ultérieur), la section d'Asteme dit si la conversation est retenue, avec l'interrupteur, ce qui était devant sa dernière réponse et les lignes écrites à partir d'elle.
- Dans les sessions propres au harness, l'agent fait son travail comme avant, avec ses propres outils, et là aussi, c'est Asteme qui parle : le même nom, la même façon de parler, la même mémoire. L'exception est une session qu'Asteme ouvre elle-même pour confier un travail : celle-là reste DeepSeek Harness tel quel et ne reçoit rien d'Asteme. La conversation avec Asteme se poursuit à travers toutes ces sessions, et elle peut y parler la première.

### Seule

```
npm run brain
```

Les réglages sont lus dans `~/.asteme/brain.json` (ou le chemin indiqué par `ASTEME_CONFIG`). Une clé n'est jamais écrite dans le fichier ; `keyEnv` nomme la variable d'environnement qui la contient.

```json
{ "model": { "url": "https://your-endpoint/v1", "name": "your-model", "keyEnv": "YOUR_KEY_ENV" },
  "workers": { "dsh": { "command": "dsh", "args": ["acp"], "about": "an agent with files and a shell" } },
  "store": "~/.asteme/memory.sqlite", "port": 4170, "language": "en" }
```

La page ne répond que sur cet ordinateur et seulement avec le jeton de l'adresse affichée. Un travailleur (worker) est un agent qui reçoit des mots et répond par des mots via l'Agent Client Protocol ; DSH est toujours à portée de main dans le harness, et d'autres peuvent être ajoutés dans le fichier.

Une voix compatible OpenAI peut être prêtée de la même façon avec `voice: { url, model, voices, keyEnv }`.

### Comme mémoire pour n'importe quel agent (MCP)

```
ASTEME_DB=./memory.sqlite \
ASTEME_LLM_URL=https://your-endpoint/v1 ASTEME_LLM_KEY=... ASTEME_LLM_MODEL=... \
node standalone/mcp.mjs
```

Un serveur MCP sur stdio. L'agent appelle `asteme_recall` avec chaque message de l'utilisateur avant de répondre, puis `asteme_observe` avec sa réponse ; `asteme_rest`, quand la conversation s'interrompt, écrit le carnet et corrige les pages qui ont changé.

### Comme bibliothèque

```js
import { openBrain } from "./standalone/brain.mjs";

const brain = openBrain({ path: "memory.sqlite", infer, embed });
const { note } = await brain.recall({ session: "s1", message });   // before the agent answers
brain.observe({ session: "s1", reply });                           // after it answered
await brain.rest();                                                // when idle
```

## La conversation

- **Le début.** Un magasin neuf, ou vidé, n'a encore personne dedans. Une fois, avant la conversation, elle demande un nom, comment vous appeler et comment vous parler (chacun peut rester vide, ou tout être passé), puis elle est réveillée. Être réveillée et nommée est la première ligne de son carnet : cette étoile tombe dans le ciel vide, y reste au centre, puis elle parle la première.
- **Les étoiles.** Une étoile est une ligne du carnet, et les lignes d'une même page se tiennent ensemble ; les plus récentes sont près du centre, les plus anciennes au loin. Ce que vous lui avez demandé de respecter et ce qui approche brillent le plus, et une ligne qui ne vaut plus est pâle. Faites glisser le ciel vide, pincez ou double-cliquez pour y entrer ; glissez pour déplacer, molette pour avancer parmi elles (et reculer, aussi loin que va le ciel), Maj+glisser pour tourner. Quel que soit le nombre de tours, un tirage déplace toujours ce qui est sous la main ; `0` ou « Remettre le ciel d'aplomb » le remet dans le bon sens. Ce qui est nouvellement appris tombe dans le ciel comme une étoile filante (cela peut être désactivé).
- **Recherche.** Tapez dans le champ de recherche et les étoiles qui correspondent viennent vers lui, une par une, en un arc lâche. La molette ou ↑↓ les parcourt, Entrée ou un clic en ouvre une, et les autres restent pâles dans le ciel.
- **Une ligne.** Ouvrez une étoile pour voir ses mots, chaque message sur lequel elle repose (entier), quand elle est devenue ainsi, quand et pourquoi elle s'est close, comment sa page a changé, et pour la faire oublier avec les messages sur lesquels elle repose. La corriger se fait en le disant dans la conversation.
- **Les promesses.** Une promesse est une ligne sous la réponse qui l'a faite, la prochaine fois dans l'en-tête, et elle peut être annulée en le disant.
- **Réponses et réactions.** Tout message peut recevoir une réponse sur place ; Asteme peut mettre un emoji sur le vôtre, et vous pouvez en mettre un sur le sien.
- **Marques de lecture.** Chaque côté voit quand l'autre l'a lu. Les deux sens peuvent être désactivés.
- **Retirer un message.** Un de vos messages peut être retiré ; ce qu'Asteme a dit en réponse s'en va avec lui, et le travail qu'elle avait confié pour lui est rappelé.
- **Fichiers.** Ajoutez, collez ou déposez jusqu'à six fichiers dans un message. Les fichiers texte sont lus ; une image est regardée quand le modèle peut voir les images ; un PDF ou autre chose est transmis à un travailleur quand il le faut.
- **Voix.** Les réponses peuvent être lues à voix haute par la voix de DeepSeek quand le harness détient une clé DeepSeek ou une connexion de compte ; les mots lus sont envoyés à DeepSeek. Là où la lecture à voix haute propre à DSH est activée (DSH 0.2.3 et ultérieur, dans Plugins), Asteme lit à travers elle, avec la voix qui y est choisie. Ce qui est lu, ce sont les mots, pas les identifiants ni les longs codes.
- **Pendant que vous étiez ailleurs.** Quand Asteme a dit quelque chose que vous n'avez pas vu, une étoile de son icône s'allume dans la barre latérale du harness, et un onglet de navigateur le compte dans son titre. Ouvrir Asteme peut mener à la conversation ou à la dernière réponse et au carnet ; cela se choisit dans les réglages du panneau.

## Comment cela marche

```mermaid
flowchart LR
  M[Votre message] --> F[Pages les plus proches, demandes et tours antérieurs : aucun appel au modèle]
  F --> P[Réponse]
  P --> W[Écrire le carnet : lignes datées citant vos mots]
  W --> I[Quand elle est libre : relire les pages changées au regard de ce qui a été dit depuis, et les corriger]
  I --> F
```

Avant une réponse, les pages les plus proches du message (par le sens, grâce à un petit modèle d'embeddings sur votre ordinateur), les demandes en vigueur et les tours les plus proches de conversations antérieures sont placés devant le modèle qui répond, datés. Aucun modèle n'est sollicité pour choisir. Après la réponse, le modèle écrit le carnet à partir de ce qui vient d'être dit : des lignes ajoutées, des lignes closes le jour où quelque chose a changé, des lignes corrigées. Quand elle est libre, elle relit chaque page qui a changé au regard de ce qui a été dit depuis, et la corrige : une fin manquée, une ligne qui dit plus que son message, une préférence donnée à la mauvaise personne, un état temporaire dont le jour est passé, deux lignes qui disent la même chose.

Le code ne décide jamais de ce que quelque chose veut dire. Il tient ce que le modèle écrit aux mots : une citation doit se trouver dans le message qu'elle nomme ; ce qui clôt ou corrige une ligne ne doit pas avoir été dit plus tôt que ce sur quoi la ligne repose ; une demande en vigueur n'est faite et close que par vos propres mots ; une ligne issue de vos propres mots n'est changée que par les vôtres ; ce qui est dit dans un projet qui se garde pour lui ne change rien à l'extérieur ; et un message retiré pendant que le modèle écrit ne sert pas de source. Ce qui échoue à une vérification est refusé, et le refus est compté avec sa raison.

Mesuré sur six vies courtes racontées sur des mois (`eval/lifelong.mjs`), sans que personne ne touche à la mémoire, cette version a répondu juste à 15 questions sur 15 en anglais et à 13 sur 15 en japonais, et n'a rien laissé à une personne à régler ; deux passes de la mémoire d'avant (des cartes séparées, comme les versions 0.13 les gardaient) ont répondu 26 sur 30 et 21 sur 30, et laissé 9 choses à régler par une personne. Sur 60 questions de LongMemEval, le carnet a répondu à 51, contre 46 en cherchant seulement dans les conversations. Les détails sont dans `eval/README.md`.

**Le travail répétitif est séparé.** Une promesse répétée d'Asteme (« chaque matin », « chaque vendredi à cinq heures ») est portée par Asteme, l'heure gardée dans son propre magasin : elle n'est pas enregistrée dans les tâches planifiées de DeepSeek Harness et n'apparaît pas dans la liste du harness. Le harness n'est sollicité que quand un vrai travail doit avoir lieu à cette heure-là. Quand une telle promesse attend, Asteme démarre avec le harness, de sorte que l'heure arrive même si sa page n'est jamais ouverte.

## Vos données

- Tout est dans un seul fichier SQLite sur votre machine ; les fichiers que vous confiez sont gardés à côté. Il n'y a pas de télémétrie. Elle ne va sur le réseau que pour les points de terminaison de modèle que vous configurez, pour une voix facultative, et une fois pour télécharger le modèle d'embeddings local.
- **Exporter et importer** une copie complète, conversations comprises. L'import ajoute ce qui manque et n'écrase jamais rien.
- **Un journal** : un fichier Markdown par mois avec ce qui a été dit, et ce qu'elle a écrit dans le carnet, clos et corrigé.
- **Des copies de sauvegarde automatiques** une fois par jour. Seules les anciennes copies sont éclaircies, jamais ce qu'elle retient.
- **Oublier, c'est vraiment oublier** : oublier une ligne avec les messages sur lesquels elle repose les retire de toutes les tables et de chaque version gardée de chaque page ; une ligne que ces messages avaient close vaut de nouveau, comme s'ils n'avaient pas été dits ; et un import ne peut pas les ramener. Avant de confirmer, on vous montre chaque message qui s'en va, chaque autre ligne qui s'en va avec eux, et chaque ligne qui vaut de nouveau.
- **Une conversation privée** est retenue comme ordre et comptages, les mots laissés de côté ; rien n'en est lu vers la mémoire ni ramené depuis elle.
- **Une ligne privée** (santé, argent, tout ce que vous ne voudriez pas voir surgir sans qu'on vous le demande) est gardée, et n'est placée devant une réponse que quand votre message parle de ce sujet ; une copie faite pour un rapport de développement en laisse les mots de côté.
- **Les projets** peuvent garder pour eux ce qui y est dit (cela n'apparaît nulle part ailleurs et ne change rien à l'extérieur), ou être laissés hors de la mémoire tout à fait.
- **Depuis une version antérieure** (0.12, ou une version 0.13) : ses souvenirs sont amenés au carnet une fois, à l'ouverture, sans qu'aucun modèle ne soit sollicité : chacun devient une ligne datée qui repose sur les mêmes mots. Un que vous aviez mis en pause reste dehors ; un que vous aviez cantonné à son projet y reste.

## Limites, aujourd'hui

- Tôt. Le comportement peut encore changer d'une version à l'autre.
- Le carnet est écrit par un modèle. Le code le tient aux mots (citations, ordre du temps, vos mots pour les demandes et pour votre propre vie), et rien n'est supprimé à moins que vous ne l'oubliiez ; mais un modèle qui lit mal peut écrire une ligne fausse, et elle reste jusqu'à ce qu'une chose dite plus tard montre le contraire. Chaque changement est listé, avec sa raison, sous Activité.
- Ce qui est mesuré, ce sont des vies courtes racontées sur des mois, et LongMemEval ; pas encore des années d'un usage réel par une personne.
- Une image confiée à la conversation est regardée quand le modèle peut voir les images ; les autres fichiers qui ne sont pas du texte (un PDF, un enregistrement) ne sont pas lus par Asteme elle-même : elle les remet à DSH avec leur chemin quand le travail a besoin de les ouvrir.
- La lecture à voix haute n'utilise qu'une voix prêtée (les voix installées sur l'ordinateur ne sont pas utilisées). Un service de voix à vous (compatible OpenAI, ou un serveur local) se règle dans le fichier de réglages ; il n'y a pas encore d'écran pour cela.
- Les tests et la construction du plugin tournent sous Windows, macOS et Linux dans la CI. À l'œil, elle a été utilisée sous Windows et vérifiée sous Linux ; macOS n'a pas encore été regardé par une personne.
- La page n'est que pour cet ordinateur ; il n'y a pas d'accès depuis un téléphone.

## Où va ce projet

Tout a commencé par la mémoire : quelqu'un qui se souvient, et que vous pouvez corriger. Elle a maintenant des mains aussi : elle confie du travail à un agent sur votre ordinateur (DeepSeek Harness, ou tout agent qui parle l'Agent Client Protocol) et vous dit comment cela s'est passé. La suite se construit de la même façon, sur la mémoire, parce que tout le reste repose sur elle ; un modèle qui s'améliore garde la même mémoire et la même personne.

## Documents

- [docs/BRAIN.md](docs/BRAIN.md) : le cerveau — une conversation, des mains, une horloge, éveillé et endormi
- [CHANGELOG.md](CHANGELOG.md) : ce qui a changé à chaque version
- [CONTRIBUTING.md](CONTRIBUTING.md) : comment le lancer, la disposition, les règles pour les changements
- [MAINTAINING.md](MAINTAINING.md) : qui décide quoi, et comment un changement voyage

<a href='https://ko-fi.com/wsl043'><img height='36' style='border:0px;height:36px;' src='https://storage.ko-fi.com/cdn/kofi6.png?v=3' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>

## Licence

[Apache-2.0](LICENSE), avec un [NOTICE](NOTICE). La licence couvre le code ; le nom et la marque appartiennent à ce projet : voir [TRADEMARKS.md](TRADEMARKS.md).
