<p align="center">
  <img src="docs/banner.es.jpg" alt="Asteme: alguien con quien hablas, y el mismo cada vez. Lleva su propio cuaderno sobre ti y lo corrige por sí mismo." width="100%">
</p>

<p align="center">
  <a href="https://github.com/asteme/asteme/actions/workflows/test.yml"><img src="https://github.com/asteme/asteme/actions/workflows/test.yml/badge.svg" alt="tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-3c6eb4" alt="license: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A5%2022.13-3c873a" alt="node 22.13 or newer">
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.zh.md">中文</a> · <a href="README.ja.md">日本語</a> · Español · <a href="README.fr.md">Français</a> · <a href="README.de.md">Deutsch</a> · <a href="README.ru.md">Русский</a> · <a href="README.pt.md">Português</a>
</p>

<p align="center"><a href="https://asteme.github.io/asteme/es/">Sitio</a></p>

**Una IA local con la que hablas, con memoria a largo plazo.** Funciona en tu ordenador con el modelo de lenguaje que elijas, guarda todo lo que recuerda en un solo archivo SQLite y se usa como plugin de [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), como una página propia o como servidor de memoria MCP para cualquier agente.

Un minuto: algo dicho hace mucho vuelve cuando llega su momento, se cumple una promesa y el cielo muestra todo lo que Asteme recuerda. Si activas el sonido, suena un piano de fondo. El vídeo está en inglés.

https://github.com/user-attachments/assets/fb9aff91-1248-4deb-847e-577771f62fae

<details>
<summary>Lo que muestra el vídeo, en palabras</summary>

Una noche de cumpleaños: «Hoy es mi cumpleaños. Siento que se me acaba el tiempo». Asteme responde con una frase de tres años antes: «Si a los cuarenta no he empezado el libro, recuérdame quién era». El recuerdo se abre junto a la conversación, con la frase exacta en la que se apoya y el día en que se dijo. Asteme dice que preguntará el sábado por la mañana, y el sábado por la mañana habla primero: «¿Cómo va el libro?». «Dos páginas. Son malas». «Ahora existen dos páginas. El día de tu cumpleaños no había ninguna». Después, el cielo: se escribe una palabra y todo lo que se ha dicho alguna vez sobre el libro sale de entre las estrellas. Todo es inventado; no es la conversación real de nadie.

</details>

# ASTEME

Asteme es alguien con quien hablas, y el mismo cada vez. Recuerda lo que le dices junto con la situación a la que se aplica, trae un recuerdo de vuelta cuando esa situación se vuelve a presentar, y cambia lo que te viene a la mente según lo que dio usarlo.

Funciona en tu ordenador. Todo lo que recuerda está en un solo archivo SQLite; lo que le entregas se guarda junto a ese archivo.

Hoy tiene dos formas:

- **Dentro de DeepSeek Harness**, como plugin: la conversación es una pantalla del harness, y un panel de ajustes se sienta a su lado.
- **Por su cuenta**, como cerebro: una página en este ordenador, servida por `brain/cli.mjs`.

Los dos hablan, recuerdan y cumplen promesas sobre la misma maquinaria. Cada uno tiene su propio almacén: el plugin usa el almacén del perfil del harness, y el cerebro independiente usa el almacén de su archivo de ajustes, o un almacén por persona con `--person <name>`. `export` e `import` escriben y devuelven una persona completa, de modo que una persona se puede trasladar entre los dos. Fuera de eso, no ven el almacén del otro.

**Estado: en desarrollo.** Asteme todavía se está construyendo. El comportamiento puede cambiar, y puede fallar o perder datos. Todavía no te apoyes en él para nada importante.

## Qué tiene de distinto

La memoria para un modelo de lenguaje es casi siempre una búsqueda: se trae el texto que se parece al mensaje y se pone delante del modelo. Asteme también empieza ahí, y se distingue por lo que ocurre alrededor.

**Lo que recuerda es la situación, no las palabras.** Una vez corregiste un memorando: «pon la decisión primero, la directora solo lee tres líneas». Días después pides una página para un inversor. No comparten ninguna palabra, pero es la misma situación (un lector con poco tiempo que tiene que decidir), y el recuerdo vuelve.

**Lo que dijiste se encuentra tal como lo dijiste.** Junto a lo que ha aprendido, se buscan las propias conversaciones, en el idioma en que se mantuvieron. Una fecha, un número, el orden en que ocurrieron las cosas, lo que el propio Asteme te dijo el mes pasado: vuelven con las palabras que se usaron y con el día.

**Lo que le pides que respete se mantiene a la vista.** «Siempre que te pida una receta, comprueba si lleva cacahuetes». «Si estoy a punto de prometerle una fecha a un cliente, recuérdame que pregunte primero a Mira». Una petición así no se deja en manos de la memoria: está presente antes de cada respuesta, se te muestra y termina cuando tú lo dices.

**Lo que dices cambia la memoria; cómo te lo tomaste, no.** Dile que un recuerdo está mal y se vuelve a examinar. Dile que uno no corresponde a cierto tipo de situación y se mantendrá fuera de situaciones así. Cuando algo hacía falta y no vino a la mente, aprende a recordarlo en ese caso. Hablarle con brusquedad no cambia nada: un recordatorio que pediste no se calla porque una vez resultó inoportuno. Nada se desvanece por ser antiguo, y nada se borra porque el almacén haya crecido.

**Cada recuerdo termina en tus propias palabras.** Cada uno conserva la frase exacta de la que salió. Abre un recuerdo y ves en qué se apoya, dónde se aplica, cada vez que se usó y cómo fue, y cada cambio que se le hizo. Si dices que algo está mal, tu palabra pesa más que la del modelo.

**Cumple promesas.** «Pregúntame otra vez en junio» se convierte en una promesa que Asteme sostiene por sí mismo, una sola vez o repetida, y habla primero cuando llega el momento.

**Habla por su cuenta.** Algo que te inquietaba se le queda en la cabeza, sin hora fijada. Cuando vuelves al cabo de un rato puede preguntarte cómo fue, o no decir nada: eso lo decide por sí mismo, y lo que guarda lo ves tú y puedes retirarlo.

**Muestra lo que recuerda.** Cada recuerdo es una estrella en un cielo detrás de la conversación, más brillante cuanto más ha servido. Agarra el cielo vacío y estarás entre ellas.

## Pruébalo en un minuto

Node 22.13 o posterior. Nada que instalar, ninguna clave de API.

```
git clone https://github.com/asteme/asteme.git
cd asteme
npm run demo
```

La demo reproduce dos semanas con un usuario frente a un modelo guionizado y narra lo que hace la memoria:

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

Las pruebas se ejecutan de la misma manera: `npm test`.

Para ver la conversación sin un modelo, ejecuta la vista previa de la propia página:

```
DEMO=1 ALL=900 node brain/preview.mjs 4173 es
```

Luego abre `http://127.0.0.1:4173/?token=preview` en este ordenador (en PowerShell, define antes las dos variables: `$env:DEMO=1; $env:ALL=900`). Nada de lo que hay dentro es la conversación real de nadie.

## Cómo usarlo

**Lo que necesita.** Node 22.13 o posterior. Un modelo de lenguaje: dentro de DeepSeek Harness, el que ya usas allí; por su cuenta o por MCP, cualquier punto de conexión compatible con OpenAI (una URL, un nombre de modelo y una clave). Unos 400 MB de dependencias, y en el primer uso se descarga una sola vez un modelo de embeddings de unos 120 MB (multilingual-e5-small; se guarda en `~/.cache/asteme/models` y se ejecuta en tu ordenador). La demo de arriba solo necesita Node.

### Dentro de DeepSeek Harness

Instala el plugin `dsh-asteme` (Plugins → Añadir plugin; viene de npm, y DSH lo actualiza desde ahí). Durante la instalación, DSH pide permiso para ejecutar los scripts de instalación de tres paquetes de los que depende (onnxruntime-node, protobufjs, sharp); dáselo y continúa. Después **ASTEME** aparece en la barra lateral.

- La conversación llena la pantalla. Los recuerdos se abren al lado; «Ajustes» trata de la conversación: cómo se ve, Asteme en sí (nombre, rostro, forma de hablar, ánimo), voz y pensamiento. «Memoria» trata de todo lo que recuerda: la búsqueda, las estrellas y, dentro de DSH, cada lugar donde se cuida la memoria. Los ajustes de memoria también están en los ajustes propios de DSH, dentro de Asteme.
- El panel guarda lo que no pertenece a la conversación: revisión, memoria, actividad, carta, ajustes.
- En las sesiones propias del harness el agente hace su trabajo como antes, con sus propias herramientas, y allí también habla Asteme: el mismo nombre, la misma forma de hablar, la misma memoria. La excepción es una sesión que el propio Asteme abre para encargar trabajo: esa sigue siendo DeepSeek Harness tal cual y no recibe nada de Asteme. La conversación con Asteme sigue a través de todas ellas, y Asteme puede hablar primero.

### Por su cuenta

```
npm run brain
```

Los ajustes se leen de `~/.asteme/brain.json` (o de la ruta en `ASTEME_CONFIG`). Una clave nunca se escribe en el archivo; `keyEnv` nombra la variable de entorno que la contiene.

```json
{ "model": { "url": "https://your-endpoint/v1", "name": "your-model", "keyEnv": "YOUR_KEY_ENV" },
  "judge": { "keyEnv": "YOUR_JUDGE_KEY_ENV" },
  "workers": { "dsh": { "command": "dsh", "args": ["acp"], "about": "an agent with files and a shell" } },
  "store": "~/.asteme/memory.sqlite", "port": 4170, "language": "en" }
```

La página responde solo en este ordenador y solo con el token de la dirección que se imprime. Un trabajador (worker) es un agente que recibe palabras y responde con palabras por el Agent Client Protocol; DSH siempre está a mano dentro del harness, y se pueden añadir otros en el archivo.

Una voz compatible con OpenAI se puede prestar de la misma manera con `voice: { url, model, voices, keyEnv }`.

### Como memoria para cualquier agente (MCP)

```
ASTEME_DB=./memory.sqlite \
ASTEME_LLM_URL=https://your-endpoint/v1 ASTEME_LLM_KEY=... ASTEME_LLM_MODEL=... \
node standalone/mcp.mjs
```

Un servidor MCP sobre stdio. El agente llama a `asteme_recall` con cada mensaje del usuario antes de responder y a `asteme_observe` con su respuesta después.

### Como biblioteca

```js
import { openBrain } from "./standalone/brain.mjs";

const brain = openBrain({ path: "memory.sqlite", infer, embed });
const { note } = await brain.recall({ session: "s1", message });   // before the agent answers
brain.observe({ session: "s1", reply });                           // after it answered
await brain.rest();                                                // when idle
```

## La conversación

- **El principio.** Un almacén nuevo, o uno borrado del todo, todavía no tiene a nadie dentro. Una vez, antes de la conversación, pide un nombre, cómo llamarte y cómo hablarte (cualquiera de las tres cosas puede quedarse vacía, o saltarse todo) y entonces se le despierta. Que lo despierten y le den un nombre es su primer recuerdo: esa estrella cae en el cielo vacío, se queda en su centro como la más brillante, y después habla primero.
- **Estrellas.** Una estrella es un recuerdo; los más nuevos están cerca del centro, los más antiguos lejos, y los que más han servido brillan más. Arrastra el cielo vacío, pellizca o haz doble clic para entrar; arrastra para mover, usa la rueda para avanzar entre ellas (y retroceder, hasta donde llega el cielo) y Mayús+arrastrar para girar. Por mucho que se haya girado, un tirón sigue moviendo lo que está bajo la mano; `0` o «Nivelar el cielo» lo pone derecho otra vez. Lo que se aprende de nuevo cae al cielo como una estrella fugaz (esto se puede desactivar).
- **Búsqueda.** Escribe en el cuadro de búsqueda y las estrellas que coinciden vienen hacia él, de una en una, en un arco suelto. La rueda o ↑↓ avanza entre ellas, Intro o un clic abre una, y el resto se queda tenue en el cielo.
- **Un recuerdo.** Abre una estrella para ver sus palabras, en qué se apoya, cuándo se aprendió, y para decir que sigue siendo cierto, que ya no lo es, ponerlo en pausa u olvidarlo con sus fuentes.
- **Promesas.** Una promesa es una línea bajo la respuesta que la hizo, la próxima vez en la cabecera, y se puede cancelar diciéndolo.
- **Respuestas y reacciones.** Cualquier mensaje se puede responder en el sitio; Asteme puede poner un emoji en el tuyo, y tú puedes poner uno en el suyo.
- **Marcas de lectura.** Cada lado puede ver cuándo lo leyó el otro. Se pueden desactivar en ambos sentidos.
- **Retirar un mensaje.** Un mensaje tuyo se puede retirar; lo que Asteme dijo en respuesta se va con él, y el trabajo que encargó por causa de él se reclama.
- **Archivos.** Añade, pega o suelta hasta seis archivos en un mensaje. Los archivos de texto se leen; una imagen se mira cuando el modelo puede ver imágenes; un PDF o cualquier otra cosa se pasa a un trabajador cuando hace falta.
- **Voz.** Las respuestas se pueden leer en voz alta con la voz de DeepSeek cuando el harness tiene una clave de DeepSeek; las palabras leídas se envían a DeepSeek. Lo que se lee son las palabras, no los id ni los códigos largos.
- **Mientras estabas en otra parte.** Cuando Asteme ha dicho algo que no has visto, se enciende una estrella de su icono en la barra lateral del harness, y una pestaña del navegador lo cuenta en su título. Abrir Asteme puede llevar a la conversación o a lo que espera en la memoria; eso se elige en los ajustes del panel.

## Cómo funciona

```mermaid
flowchart LR
  M[Your message] --> R[Recall by situation]
  R --> A[Decide what belongs in the reply]
  A --> P[Reply]
  P --> O[Read how it went from what you say next]
  O --> S[Look back while idle: reread, compare, draw lessons]
  S --> R
  O --> R
```

Antes de una respuesta, el mensaje trae lo más cercano a él por significado: recuerdos y turnos de conversaciones anteriores tal como se dijeron. Una llamada al modelo lee la situación y decide cuáles corresponden. Después de la respuesta, el intercambio se lee hacia la memoria, y tu frase se guarda como base de lo que se aprenda. Más tarde, lo que escribes a continuación se lee para saber qué dices sobre un recuerdo que se usó: que está mal o que no corresponde ahí. Eso lo cambia; que estuvieras satisfecho, no. Cuando está libre, relee los intercambios que destacaron (una corrección, una sorpresa, una promesa), compara recuerdos que pueden contradecirse o decir dos veces lo mismo (y entonces se queda con uno) y saca lecciones de ocasiones distintas.

El código nunca decide qué significa algo. Comprueba la estructura: que una cita sea exacta, que un id exista, que una revisión no se haya movido. El significado queda para el modelo, y todo lo que el modelo escribe tiene que apuntar a un registro guardado.

**El trabajo recurrente está separado.** Una promesa repetida de Asteme («cada mañana», «cada viernes a las cinco») la sostiene Asteme, con la hora guardada en su propio almacén: no se registra en las tareas programadas de DeepSeek Harness y no aparece en la lista del harness. Solo se le pide al harness cuando de verdad hay que hacer trabajo a esa hora. Cuando una promesa así está esperando, Asteme arranca junto con el harness, de modo que la hora llega aunque su página no se abra nunca.

## Tus datos

- Todo está en un archivo SQLite en tu máquina; los archivos que entregas se guardan junto a él. No hay telemetría. Solo llega a la red para los puntos de conexión de modelo que configures, para un juez o una voz opcionales, y una vez para descargar el modelo local de embeddings.
- **Exportar e importar** una copia completa, conversaciones incluidas. Importar añade lo que falta y nunca sobrescribe.
- **Un diario**: un archivo Markdown por mes con lo que se dijo, lo que sacó de ello y cómo fue.
- **Copias de seguridad automáticas** una vez al día. Solo se adelgazan las copias antiguas, nunca lo que recuerda.
- **Olvidar es de verdad**: olvidar un recuerdo con sus mensajes de origen los quita de todas las tablas, y una importación no puede traerlos de vuelta.
- **Una conversación privada** se recuerda como orden y recuentos, con las palabras fuera; nada de ella se lee hacia la memoria ni se trae desde ella.
- **Los proyectos** pueden guardar para sí lo que se aprende en ellos, y un solo recuerdo se puede limitar a su proyecto.

## Límites, hoy

- Temprano. El comportamiento todavía puede cambiar entre versiones.
- Una respuesta puede esperar a la memoria: leer la situación y elegir de ella es una llamada al modelo, y con un modelo de razonamiento tarda de diez a veinte segundos, a veces más. Un modelo de decisión pequeño (el juez) puede ocupar ese lugar cuando se configura, y entonces la respuesta ya no lo espera.
- Una imagen entregada a la conversación se mira cuando el modelo puede ver imágenes; los demás archivos que no son texto (un PDF, una grabación) no los lee Asteme mismo: se los pasa a DSH con su ruta cuando el trabajo necesita abrirlos.
- Leer en voz alta usa solo una voz prestada (las voces instaladas en el ordenador no se usan). Un servicio de voz propio (uno compatible con OpenAI, o un servidor local) se ajusta en el archivo de ajustes; todavía no hay pantalla para ello.
- Las pruebas y la compilación del plugin se ejecutan en Windows, macOS y Linux en CI. A ojo, se ha usado en Windows y se ha revisado en Linux; macOS todavía no lo ha mirado una persona.
- La página es solo para este ordenador; no hay acceso desde el teléfono.

## Hacia dónde va

Empezó como memoria: alguien que recuerda, y a quien puedes corregir. Ahora también tiene manos: encarga trabajo a un agente de tu ordenador (DeepSeek Harness, o cualquier agente que hable el Agent Client Protocol) y te cuenta cómo salió. Lo que venga después se construye igual, sobre la memoria, porque todo lo demás descansa en ella; un modelo que mejora conserva la misma memoria y la misma persona.

## Documentos

- [docs/BRAIN.md](docs/BRAIN.md): el cerebro — una conversación, manos, un reloj, despierto y dormido
- [CHANGELOG.md](CHANGELOG.md): qué cambió en cada versión
- [CONTRIBUTING.md](CONTRIBUTING.md): cómo ejecutarlo, la estructura, las reglas para los cambios
- [MAINTAINING.md](MAINTAINING.md): quién decide qué, y cómo viaja un cambio

<a href='https://ko-fi.com/wsl043'><img height='36' style='border:0px;height:36px;' src='https://storage.ko-fi.com/cdn/kofi6.png?v=3' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>

## Licencia

[Apache-2.0](LICENSE), con un [NOTICE](NOTICE). La licencia cubre el código; el nombre y la marca son de este proyecto: véase [TRADEMARKS.md](TRADEMARKS.md).
