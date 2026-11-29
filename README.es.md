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

Asteme es alguien con quien hablas, y el mismo cada vez. Lleva su propio cuaderno sobre ti: lo que le dices, con fecha, y cada línea se apoya en las palabras que dijiste. Escribe el cuaderno después de cada conversación, lo corrige por sí mismo cuando algo cambia y trae a la mente las páginas que importan cuando hablas de ellas. Nadie tiene que cuidarlo.

Funciona en tu ordenador. Todo lo que recuerda está en un solo archivo SQLite; lo que le entregas se guarda junto a ese archivo.

Hoy tiene dos formas:

- **Dentro de DeepSeek Harness**, como plugin: la conversación es una pantalla del harness, y un panel de ajustes se sienta a su lado.
- **Por su cuenta**, como cerebro: una página en este ordenador, servida por `brain/cli.mjs`.

Los dos hablan, recuerdan y cumplen promesas sobre la misma maquinaria. Cada uno tiene su propio almacén: el plugin usa el almacén del perfil del harness, y el cerebro independiente usa el almacén de su archivo de ajustes, o un almacén por persona con `--person <name>`. `export` e `import` escriben y devuelven una persona completa, de modo que una persona se puede trasladar entre los dos. Fuera de eso, no ven el almacén del otro.

**Estado: en desarrollo.** Asteme todavía se está construyendo. El comportamiento puede cambiar, y puede fallar o perder datos. Todavía no te apoyes en él para nada importante.

## Qué tiene de distinto

La memoria para un modelo de lenguaje es casi siempre una búsqueda: se trae el texto que se parece al mensaje y se pone delante del modelo. Asteme conserva esa búsqueda y se distingue por lo que guarda a su lado.

**Lleva su propio cuaderno, y nadie lo cuida.** Una página por cada asunto de tu vida (dónde vives, tu trabajo, tu hija, cómo te gusta que te escriban el correo), con líneas fechadas. Después de una conversación escribe lo que querría saber la próxima vez; cuando está libre, relee las páginas que cambiaron contra lo que se ha dicho desde entonces y las corrige. Nada te espera: no hay cola de recuerdos que confirmar ni ningún «¿esto sigue siendo cierto?».

**Lo que cambia se termina, no se borra, y el tiempo decide qué es ahora.** «Nos hemos vuelto a mudar a Osaka» termina ese día la línea sobre Fukuoka, con tus palabras, y la línea antigua queda como lo que era antes. Algo dicho antes no puede terminar nunca algo dicho después, prefiera lo que prefiera un modelo. «Estoy en Tokio hasta el viernes» vale hasta el viernes y luego pasa solo.

**Cada línea termina en tus propias palabras.** Cada línea cita el mensaje en el que se apoya, y el código comprueba que la cita está de verdad en ese mensaje antes de escribir nada. Lo que dijiste sobre tu propia vida solo lo cambia lo que tú dices, no algo que el asistente te dijo a ti. Abre una línea y ves cada mensaje en el que se apoya, palabra por palabra, cuándo pasó a ser así, cuándo terminó y por qué, y cada versión de su página.

**Lo que dijiste se encuentra tal como lo dijiste.** Junto al cuaderno, se buscan también las propias conversaciones, en el idioma en que se mantuvieron. Una fecha, un número, el orden en que ocurrieron las cosas, lo que el propio Asteme te dijo el mes pasado: vuelven con las palabras que se usaron y con el día.

**Lo que le pides que respete se mantiene a la vista.** «Siempre que te pida una receta, comprueba si lleva cacahuetes». «Si estoy a punto de prometerle una fecha a un cliente, recuérdame que pregunte primero a Mira». Una petición así no se deja en manos de la memoria: está presente antes de cada respuesta, se te muestra y termina cuando tú lo dices.

**Una respuesta no espera a la memoria.** Antes de una respuesta no se pregunta a ningún modelo: las páginas más cercanas, las peticiones y los turnos más cercanos de conversaciones anteriores se ponen delante tal como están, con fecha.

**Lo privado se queda aparte.** Una línea sobre tu salud, tu dinero o cualquier otra cosa que no querrías que saliera sin que la pidas se guarda, y solo viene a la mente cuando tú mismo hablas de ese asunto.

**Cumple promesas.** «Pregúntame otra vez en junio» se convierte en una promesa que Asteme sostiene por sí mismo, una sola vez o repetida, y habla primero cuando llega el momento.

**Habla por su cuenta.** Algo que te inquietaba se le queda en la cabeza, sin hora fijada. Cuando vuelves al cabo de un rato puede preguntarte cómo fue, o no decir nada: eso lo decide por sí mismo, y lo que guarda lo ves tú y puedes retirarlo.

**Muestra lo que recuerda.** Cada línea del cuaderno es una estrella en un cielo detrás de la conversación; las líneas de una misma página van juntas, las que están delante de la última respuesta brillan y las que ya no valen están tenues. Agarra el cielo vacío y estarás entre ellas.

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

**Lo que necesita.** Node 22.13 o posterior (dentro de DeepSeek Harness, el Node del propio harness, que DSH 0.2.3 quiere en 24.22.3 o posterior). Un modelo de lenguaje: dentro de DeepSeek Harness, el que ya usas allí; por su cuenta o por MCP, cualquier punto de conexión compatible con OpenAI (una URL, un nombre de modelo y una clave). Unos 400 MB de dependencias, y en el primer uso se descarga una sola vez un modelo de embeddings de unos 120 MB (multilingual-e5-small; se guarda en `~/.cache/asteme/models` y se ejecuta en tu ordenador). La demo de arriba solo necesita Node.

### Dentro de DeepSeek Harness

Instala el plugin `dsh-asteme` (Plugins → Añadir plugin; viene de npm, y DSH lo actualiza desde ahí). Durante la instalación, DSH pide permiso para ejecutar los scripts de instalación de tres paquetes de los que depende (onnxruntime-node, protobufjs, sharp); dáselo y continúa. Después **ASTEME** aparece en la barra lateral.

- La conversación llena la pantalla. El cuaderno se abre al lado; «Ajustes» trata de la conversación: cómo se ve, Asteme en sí (nombre, rostro, forma de hablar, ánimo), voz y pensamiento. «Cuaderno» trata de todo lo que guarda: la búsqueda, las estrellas y, dentro de DSH, el panel. Los ajustes de memoria también están en los ajustes propios de DSH, dentro de Asteme.
- El panel muestra lo que no pertenece a la conversación: la última respuesta (lo que tenía delante), el cuaderno, su actividad (lo que escribió, terminó y corrigió, y lo que el código rechazó), la carta y los ajustes. No hay nada en él que tú tengas que resolver.
- Junto a cada conversación, en el panel de sesiones de DSH (DSH 0.2.3 y posterior), la sección de Asteme dice si la conversación se recuerda, con el interruptor, lo que tenía delante su última respuesta y las líneas escritas a partir de ella.
- En las sesiones propias del harness el agente hace su trabajo como antes, con sus propias herramientas, y allí también habla Asteme: el mismo nombre, la misma forma de hablar, la misma memoria. La excepción es una sesión que el propio Asteme abre para encargar trabajo: esa sigue siendo DeepSeek Harness tal cual y no recibe nada de Asteme. La conversación con Asteme sigue a través de todas ellas, y Asteme puede hablar primero.

### Por su cuenta

```
npm run brain
```

Los ajustes se leen de `~/.asteme/brain.json` (o de la ruta en `ASTEME_CONFIG`). Una clave nunca se escribe en el archivo; `keyEnv` nombra la variable de entorno que la contiene.

```json
{ "model": { "url": "https://your-endpoint/v1", "name": "your-model", "keyEnv": "YOUR_KEY_ENV" },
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

Un servidor MCP sobre stdio. El agente llama a `asteme_recall` con cada mensaje del usuario antes de responder y a `asteme_observe` con su respuesta después; `asteme_rest`, cuando la conversación se detiene, escribe el cuaderno y corrige las páginas que cambiaron.

### Como biblioteca

```js
import { openBrain } from "./standalone/brain.mjs";

const brain = openBrain({ path: "memory.sqlite", infer, embed });
const { note } = await brain.recall({ session: "s1", message });   // before the agent answers
brain.observe({ session: "s1", reply });                           // after it answered
await brain.rest();                                                // when idle
```

## La conversación

- **El principio.** Un almacén nuevo, o uno borrado del todo, todavía no tiene a nadie dentro. Una vez, antes de la conversación, pide un nombre, cómo llamarte y cómo hablarte (cualquiera de las tres cosas puede quedarse vacía, o saltarse todo) y entonces se le despierta. Que lo despierten y le den un nombre es la primera línea de su cuaderno: esa estrella cae en el cielo vacío, se queda en su centro, y después habla primero.
- **Estrellas.** Una estrella es una línea del cuaderno, y las líneas de una misma página van juntas; lo más nuevo está cerca del centro, lo más antiguo lejos. Lo que le pediste que respete y lo que está por llegar brillan más, y una línea que ya no vale está tenue. Arrastra el cielo vacío, pellizca o haz doble clic para entrar; arrastra para mover, usa la rueda para avanzar entre ellas (y retroceder, hasta donde llega el cielo) y Mayús+arrastrar para girar. Por mucho que se haya girado, un tirón sigue moviendo lo que está bajo la mano; `0` o «Nivelar el cielo» lo pone derecho otra vez. Lo que se aprende de nuevo cae al cielo como una estrella fugaz (esto se puede desactivar).
- **Búsqueda.** Escribe en el cuadro de búsqueda y las estrellas que coinciden vienen hacia él, de una en una, en un arco suelto. La rueda o ↑↓ avanza entre ellas, Intro o un clic abre una, y el resto se queda tenue en el cielo.
- **Una línea.** Abre una estrella para ver sus palabras, cada mensaje en el que se apoya (entero), cuándo pasó a ser así, cuándo y por qué terminó, cómo cambió su página, y para hacerlo olvidar con los mensajes en los que se apoya. Corregirla se hace diciéndolo en la conversación.
- **Promesas.** Una promesa es una línea bajo la respuesta que la hizo, la próxima vez en la cabecera, y se puede cancelar diciéndolo.
- **Respuestas y reacciones.** Cualquier mensaje se puede responder en el sitio; Asteme puede poner un emoji en el tuyo, y tú puedes poner uno en el suyo.
- **Marcas de lectura.** Cada lado puede ver cuándo lo leyó el otro. Se pueden desactivar en ambos sentidos.
- **Retirar un mensaje.** Un mensaje tuyo se puede retirar; lo que Asteme dijo en respuesta se va con él, y el trabajo que encargó por causa de él se reclama.
- **Archivos.** Añade, pega o suelta hasta seis archivos en un mensaje. Los archivos de texto se leen; una imagen se mira cuando el modelo puede ver imágenes; un PDF o cualquier otra cosa se pasa a un trabajador cuando hace falta.
- **Voz.** Las respuestas se pueden leer en voz alta con la voz de DeepSeek cuando el harness tiene una clave de DeepSeek o una sesión de cuenta iniciada; las palabras leídas se envían a DeepSeek. Donde la lectura en voz alta propia de DSH está activada (DSH 0.2.3 y posterior, en Plugins), Asteme lee a través de ella, con la voz elegida allí. Lo que se lee son las palabras, no los id ni los códigos largos.
- **Mientras estabas en otra parte.** Cuando Asteme ha dicho algo que no has visto, se enciende una estrella de su icono en la barra lateral del harness, y una pestaña del navegador lo cuenta en su título. Abrir Asteme puede llevar a la conversación o a la última respuesta y al cuaderno; eso se elige en los ajustes del panel.

## Cómo funciona

```mermaid
flowchart LR
  M[Tu mensaje] --> F[Páginas más cercanas, peticiones y turnos anteriores: sin llamada al modelo]
  F --> P[Respuesta]
  P --> W[Escribir el cuaderno: líneas fechadas que citan tus palabras]
  W --> I[Cuando está libre: releer las páginas cambiadas contra lo dicho desde entonces y corregirlas]
  I --> F
```

Antes de una respuesta, se ponen delante del modelo que responde, con fecha, las páginas más cercanas al mensaje (por significado, con un pequeño modelo de embeddings en tu ordenador), las peticiones vigentes y los turnos más cercanos de conversaciones anteriores. No se pregunta a ningún modelo que elija. Después de la respuesta, el modelo escribe el cuaderno con lo que se acaba de decir: líneas añadidas, líneas terminadas el día en que algo cambió, líneas corregidas. Cuando está libre, relee cada página que cambió contra lo que se ha dicho desde entonces y la corrige: un final que se pasó por alto, una línea que dice más que su mensaje, una preferencia dada a la persona equivocada, un estado temporal cuyo día ya pasó, dos líneas que dicen lo mismo.

El código nunca decide qué significa algo. Sujeta lo que el modelo escribe a las palabras: una cita tiene que estar en el mensaje que nombra; lo que termina o corrige una línea no puede haberse dicho antes de aquello en lo que la línea se apoya; una petición vigente solo se crea y se termina con tus propias palabras; una línea hecha de tus propias palabras solo cambia por las tuyas; lo que se dice en un proyecto que se guarda para sí no cambia nada fuera de él; y de un mensaje retirado mientras el modelo escribe, no se escribe. Lo que no pasa una comprobación se rechaza, y el rechazo se cuenta con su motivo.

Medido en seis vidas cortas contadas a lo largo de meses (`eval/lifelong.mjs`), sin que nadie tocara la memoria, esta versión respondió bien 15 de 15 preguntas en inglés y 13 de 15 en japonés, y no dejó nada para que una persona lo resolviera; dos pasadas de la memoria anterior (tarjetas separadas, como las guardaban las compilaciones 0.13) respondieron 26 de 30 y 21 de 30, y dejaron 9 cosas para que una persona las resolviera. En 60 preguntas de LongMemEval, el cuaderno respondió 51, frente a 46 al buscar solo en las conversaciones. Los detalles están en `eval/README.md`.

**El trabajo recurrente está separado.** Una promesa repetida de Asteme («cada mañana», «cada viernes a las cinco») la sostiene Asteme, con la hora guardada en su propio almacén: no se registra en las tareas programadas de DeepSeek Harness y no aparece en la lista del harness. Solo se le pide al harness cuando de verdad hay que hacer trabajo a esa hora. Cuando una promesa así está esperando, Asteme arranca junto con el harness, de modo que la hora llega aunque su página no se abra nunca.

## Tus datos

- Todo está en un archivo SQLite en tu máquina; los archivos que entregas se guardan junto a él. No hay telemetría. Solo llega a la red para los puntos de conexión de modelo que configures, para una voz opcional, y una vez para descargar el modelo local de embeddings.
- **Exportar e importar** una copia completa, conversaciones incluidas. Importar añade lo que falta y nunca sobrescribe.
- **Un diario**: un archivo Markdown por mes con lo que se dijo, y lo que escribió en el cuaderno, terminó y corrigió.
- **Copias de seguridad automáticas** una vez al día. Solo se adelgazan las copias antiguas, nunca lo que recuerda.
- **Olvidar es de verdad**: olvidar una línea con los mensajes en los que se apoya los quita de todas las tablas y de cada versión guardada de cada página; una línea que esos mensajes habían terminado vuelve a valer, como si no se hubieran dicho; y una importación no puede traerlos de vuelta. Antes de confirmar, se te muestra cada mensaje que se va, cada otra línea que se va con ellos y cada línea que vuelve a valer.
- **Una conversación privada** se recuerda como orden y recuentos, con las palabras fuera; nada de ella se lee hacia la memoria ni se trae desde ella.
- **Una línea privada** (salud, dinero, cualquier cosa que no querrías que saliera sin que la pidas) se guarda, y solo se pone delante de una respuesta cuando tu mensaje habla de ese asunto; una copia hecha para un informe de desarrollo deja fuera sus palabras.
- **Los proyectos** pueden guardar para sí lo que se dice en ellos (no se muestra en ningún otro sitio y no cambia nada fuera) o quedarse fuera de la memoria del todo.
- **Desde una versión anterior** (0.12, o una compilación 0.13): sus recuerdos se llevan al cuaderno una vez, al abrir, sin preguntar a ningún modelo: cada uno se convierte en una línea fechada que se apoya en las mismas palabras. Uno que habías puesto en pausa se queda fuera; uno que habías limitado a su proyecto sigue allí.

## Límites, hoy

- Temprano. El comportamiento todavía puede cambiar entre versiones.
- El cuaderno lo escribe un modelo. El código lo sujeta a las palabras (citas, orden temporal, tus palabras para las peticiones y para tu propia vida), y nada se borra a menos que tú lo olvides; pero un modelo que lee mal puede escribir una línea equivocada, y se queda hasta que algo dicho después muestre lo contrario. Cada cambio se lista, con su motivo, en Actividad.
- Lo medido son vidas cortas contadas a lo largo de meses y LongMemEval; todavía no años de uso real de una persona.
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
