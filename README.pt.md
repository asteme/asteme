<p align="center">
  <img src="docs/banner.pt.jpg" alt="Asteme: alguém com quem você conversa, e sempre a mesma pessoa. Mantém o próprio caderno sobre você e o corrige sozinho." width="100%">
</p>

<p align="center">
  <a href="https://github.com/asteme/asteme/actions/workflows/test.yml"><img src="https://github.com/asteme/asteme/actions/workflows/test.yml/badge.svg" alt="tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-3c6eb4" alt="license: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A5%2022.13-3c873a" alt="node 22.13 or newer">
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.zh.md">中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.es.md">Español</a> · <a href="README.fr.md">Français</a> · <a href="README.de.md">Deutsch</a> · <a href="README.ru.md">Русский</a> · Português
</p>

<p align="center"><a href="https://asteme.github.io/asteme/pt/">Site</a></p>

**Uma IA local com quem você conversa, com memória de longo prazo.** Roda no seu computador com o modelo de linguagem que você escolher, guarda tudo o que lembra em um único arquivo SQLite e pode ser usada como plugin do [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), como uma página própria ou como servidor de memória MCP para qualquer agente.

Um minuto: algo dito há muito tempo volta quando chega a hora, uma promessa é cumprida e o céu mostra tudo o que o Asteme lembra. Se você ligar o som, um piano toca ao fundo. O vídeo está em inglês.

https://github.com/user-attachments/assets/fb9aff91-1248-4deb-847e-577771f62fae

<details>
<summary>O que o vídeo mostra, em palavras</summary>

Uma noite de aniversário: “Hoje é meu aniversário. Parece que o tempo está acabando.” O Asteme responde com uma frase de três anos antes: “Se aos quarenta eu não tiver começado o livro, me lembre de quem eu era.” A lembrança se abre ao lado da conversa, com a frase exata em que se apoia e o dia em que foi dita. O Asteme diz que vai perguntar no sábado de manhã, e no sábado de manhã fala primeiro: “Como vai o livro?” “Duas páginas. Estão ruins.” “Agora existem duas páginas. No seu aniversário não havia nenhuma.” Depois, o céu: uma palavra é digitada, e tudo o que já foi dito sobre o livro sai do meio das estrelas. É tudo inventado; não é a conversa real de ninguém.

</details>

# ASTEME

O Asteme é alguém com quem você conversa, e sempre a mesma pessoa. Ela mantém o próprio caderno sobre você: o que você lhe conta, com data, cada linha apoiada nas palavras que você disse. Ela escreve o caderno depois de cada conversa, corrige-o sozinha quando as coisas mudam, e traz à mente as páginas que importam quando você fala delas. Ninguém precisa cuidar dele.

Ela roda no seu computador. Tudo o que ela lembra fica em um único arquivo SQLite; o que você entrega a ela é guardado ao lado desse arquivo.

Hoje ela tem duas formas:

- **Dentro do DeepSeek Harness**, como plugin: a conversa é uma tela no harness, e um painel de configurações fica ao lado dela.
- **Sozinha**, como cérebro: uma página neste computador, servida por `brain/cli.mjs`.

As duas conversam, lembram e cumprem promessas, na mesma maquinaria. Cada uma tem seu próprio armazenamento: o plugin usa o armazenamento do perfil do harness, e o cérebro autônomo usa o armazenamento do seu arquivo de configurações, ou um armazenamento por pessoa com `--person <name>`. `export` e `import` gravam e trazem de volta uma pessoa inteira, então uma pessoa pode ser movida entre as duas. Fora isso, elas não veem o armazenamento uma da outra.

**Status: em desenvolvimento.** O Asteme ainda está sendo construído. O comportamento pode mudar, e ela pode falhar ou perder dados. Ainda não confie nela para nada importante.

## O que ela tem de diferente

A memória para um modelo de linguagem é, na maioria das vezes, uma busca: o texto parecido com a mensagem é trazido e posto diante do modelo. O Asteme mantém essa busca, e se distingue pelo que guarda ao lado dela.

**Ela mantém o próprio caderno, e ninguém cuida dele.** Uma página para cada assunto da sua vida (onde você mora, seu trabalho, sua filha, como você gosta que escrevam seus e-mails), com linhas datadas. Depois de uma conversa ela escreve o que gostaria de saber na próxima vez; quando está ociosa, relê as páginas que mudaram à luz do que foi dito desde então, e as corrige. Nada espera por você: não há fila de lembranças para confirmar e nenhum “isto ainda é verdade?”.

**O que mudou é encerrado, não apagado, e o tempo decide o que vale agora.** “Voltamos para Osaka” encerra naquele dia a linha sobre Fukuoka, nas suas palavras, e a linha antiga fica como o que era antes. Algo dito antes nunca pode encerrar algo dito depois, por mais que um modelo prefira. “Estou em Tóquio até sexta” vale até sexta e depois passa sozinho.

**Toda linha termina nas suas próprias palavras.** Cada linha cita a mensagem em que se apoia, e o código confere se a citação está mesmo nessa mensagem antes de escrever qualquer coisa. O que você disse sobre a própria vida só muda pelo que você diz, e não por algo que o assistente disse a você. Abra uma linha e você vê cada mensagem em que ela se apoia, palavra por palavra, quando passou a valer, quando terminou e por quê, e cada versão da página.

**O que você disse é encontrado do jeito que você disse.** Ao lado do caderno, as próprias conversas são buscadas, no idioma em que aconteceram. Uma data, um número, a ordem em que as coisas aconteceram, o que o próprio Asteme disse a você no mês passado: tudo volta nas palavras que foram usadas, com o dia.

**O que você pede para ela seguir fica sempre à frente.** “Sempre que eu pedir uma receita, confira se tem amendoim.” “Se eu estiver prestes a prometer uma data a um cliente, me lembre de perguntar à Mira primeiro.” Um pedido assim é escrito só a partir das suas próprias palavras e só termina por elas; ele fica diante de toda resposta, não fica por conta da memória, e é mostrado a você.

**A resposta não espera a memória.** Antes de uma resposta nenhum modelo é consultado: as páginas mais próximas, os pedidos e as rodadas mais próximas de conversas anteriores são postos à frente como estão, com data.

**O que é privado fica fora do caminho.** Uma linha sobre a sua saúde, o seu dinheiro ou qualquer outra coisa que você não gostaria que fosse trazida sem ser pedida fica guardada, e só vem à mente quando você mesmo fala desse assunto.

**Ela cumpre promessas.** “Pergunte de novo em junho” vira uma promessa que o Asteme mantém sozinha, uma vez ou repetida, e ela fala primeiro quando a hora chega.

**Ela fala por conta própria.** Algo que incomodava você fica na cabeça dela sem hora marcada. Quando você volta depois de um tempo, ela pode perguntar como foi, ou não dizer nada: é ela quem decide, e o que ela guarda fica à sua vista e você pode retirar.

**Ela mostra o que lembra.** Cada linha do caderno é uma estrela num céu atrás da conversa; as linhas de uma mesma página ficam juntas, as que estão à frente da última resposta brilham, e as que não valem mais ficam fracas. Segure o céu vazio e você está entre elas.

## Experimente em um minuto

Node 22.13 ou mais recente. Nada para instalar, nenhuma chave de API.

```
git clone https://github.com/asteme/asteme.git
cd asteme
npm run demo
```

A demo reproduz duas semanas com um usuário diante de um modelo roteirizado e narra o que a memória faz:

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

Os testes rodam do mesmo jeito: `npm test`.

Para ver a conversa sem modelo, rode a prévia da própria página:

```
DEMO=1 ALL=900 node brain/preview.mjs 4173 pt
```

Depois abra `http://127.0.0.1:4173/?token=preview` neste computador (no PowerShell, defina as duas variáveis antes: `$env:DEMO=1; $env:ALL=900`). Nada ali é a conversa real de alguém.

## Como usar

**Do que ela precisa.** Node 22.13 ou mais recente (dentro do DeepSeek Harness, o Node do próprio harness, que o DSH 0.2.3 quer em 24.22.3 ou mais recente). Um modelo de linguagem: dentro do DeepSeek Harness, o que você já usa lá; sozinha ou via MCP, qualquer endpoint compatível com OpenAI (uma URL, um nome de modelo e uma chave). Cerca de 400 MB de dependências, e no primeiro uso um modelo de embeddings de cerca de 120 MB é baixado uma única vez (multilingual-e5-small; fica em `~/.cache/asteme/models` e roda no seu computador). A demo acima só precisa do Node.

### No DeepSeek Harness

Instale o plugin `dsh-asteme` (Plugins → Adicionar plugin; ele vem do npm, e o DSH o atualiza de lá). Durante a instalação, o DSH pede para permitir scripts de instalação de três pacotes dos quais ele depende (onnxruntime-node, protobufjs, sharp); permita e ele continua. O **ASTEME** aparece então na barra lateral.

- A conversa ocupa a tela. O caderno abre ao lado; “Configurações” é sobre a conversa: como ela aparece, o próprio Asteme (nome, rosto, jeito de falar, humor), voz e pensamento. “Caderno” é sobre tudo o que ela mantém: a busca, as estrelas e, dentro do DSH, o painel. As configurações de memória também estão nas configurações do próprio DSH, em Asteme.
- O painel mostra o que não pertence à conversa: a última resposta (o que estava à frente dela), o caderno, a atividade dela (o que escreveu, encerrou e corrigiu, e o que o código recusou), a carta e as configurações. Não há nada nele para você resolver.
- Ao lado de cada conversa, no painel de Sessões do DSH (DSH 0.2.3 e posteriores), a seção do Asteme diz se a conversa é lembrada, com o interruptor, o que estava à frente da última resposta e as linhas escritas a partir dela.
- Nas sessões do próprio harness o agente faz o trabalho dele como antes, com as próprias ferramentas, e quem fala ali também é o Asteme: o mesmo nome, o mesmo jeito de falar, a mesma memória. A exceção é uma sessão que o próprio Asteme abre para passar trabalho adiante: essa continua sendo o DeepSeek Harness puro e não recebe nada do Asteme. A conversa com o Asteme continua por cima de todas elas, e o Asteme pode falar primeiro.

### Sozinha

```
npm run brain
```

As configurações são lidas de `~/.asteme/brain.json` (ou do caminho em `ASTEME_CONFIG`). Uma chave nunca é escrita no arquivo; `keyEnv` nomeia a variável de ambiente que a guarda.

```json
{ "model": { "url": "https://your-endpoint/v1", "name": "your-model", "keyEnv": "YOUR_KEY_ENV" },
  "workers": { "dsh": { "command": "dsh", "args": ["acp"], "about": "an agent with files and a shell" } },
  "store": "~/.asteme/memory.sqlite", "port": 4170, "language": "en" }
```

A página responde só neste computador e só com o token do endereço impresso. Um worker é um agente que recebe palavras e responde em palavras pelo Agent Client Protocol; o DSH está sempre à mão dentro do harness, e outros podem ser acrescentados no arquivo.

Uma voz compatível com OpenAI pode ser emprestada do mesmo jeito, com `voice: { url, model, voices, keyEnv }`.

### Como memória para qualquer agente (MCP)

```
ASTEME_DB=./memory.sqlite \
ASTEME_LLM_URL=https://your-endpoint/v1 ASTEME_LLM_KEY=... ASTEME_LLM_MODEL=... \
node standalone/mcp.mjs
```

Um servidor MCP via stdio. O agente chama `asteme_recall` com cada mensagem do usuário antes de responder e `asteme_observe` com a resposta depois; `asteme_rest`, quando a conversa dá uma pausa, escreve o caderno e corrige as páginas que mudaram.

### Como biblioteca

```js
import { openBrain } from "./standalone/brain.mjs";

const brain = openBrain({ path: "memory.sqlite", infer, embed });
const { note } = await brain.recall({ session: "s1", message });   // before the agent answers
brain.observe({ session: "s1", reply });                           // after it answered
await brain.rest();                                                // when idle
```

## A conversa

- **O começo.** Um armazenamento novo, ou um apagado, ainda não tem ninguém dentro. Uma vez, antes da conversa, ela pergunta um nome, como chamar você e como falar com você (qualquer parte pode ficar vazia, ou tudo pode ser pulado), e então é despertada. Ser despertada e receber um nome é a primeira linha do caderno dela: essa estrela cai no céu vazio, fica no meio dele, e então ela fala primeiro.
- **Estrelas.** Uma estrela é uma linha do caderno, e as linhas de uma mesma página ficam juntas; a mais nova fica perto do centro, a mais antiga longe. O que você pediu para ela seguir e o que logo importa brilham mais, e uma linha que não vale mais fica fraca. Arraste o céu vazio, faça pinça ou dê dois cliques para entrar; arrastar move, a roda avança por entre elas (e recua, até onde o céu vai), Shift+arrastar gira. Por mais que tenha sido girado, um puxão ainda move o que está sob a mão; `0` ou “Nivelar o céu” coloca tudo no lugar certo de novo. Algo recém-aprendido cai no céu como estrela cadente (isso pode ser desligado).
- **Busca.** Digite na caixa de busca e as estrelas que combinam vêm até ela, uma de cada vez, num arco solto. A roda ou ↑↓ passa por elas, Enter ou um clique abre uma, e as outras ficam fracas no céu.
- **Uma linha.** Abra uma estrela para ver suas palavras, cada mensagem em que ela se apoia (inteira), quando passou a valer, quando e por que terminou, como a página mudou, e para mandar esquecê-la junto com as mensagens em que se apoia. Corrigir é feito dizendo isso na conversa.
- **Promessas.** Uma promessa é uma linha embaixo da resposta que a fez, na próxima vez no cabeçalho, e pode ser cancelada dizendo isso.
- **Respostas e reações.** Qualquer mensagem pode ser respondida no lugar; o Asteme pode pôr um emoji na sua, e você pode pôr um na dela.
- **Marcas de leitura.** Cada lado pode ver quando o outro leu. As duas direções podem ser desligadas.
- **Retomar uma mensagem.** Uma mensagem sua pode ser retomada; o que o Asteme disse em resposta vai junto, e o trabalho que ele repassou por causa dela é chamado de volta.
- **Arquivos.** Acrescente, cole ou solte até seis arquivos numa mensagem. Arquivos de texto são lidos; uma imagem é olhada quando o modelo consegue ver imagens; um PDF ou qualquer outra coisa é repassado a um worker quando é preciso.
- **Voz.** As respostas podem ser lidas em voz alta pela voz da DeepSeek quando o harness tem uma chave da DeepSeek ou uma conta conectada; as palavras lidas são enviadas à DeepSeek. Onde a leitura em voz alta do próprio DSH está ligada (DSH 0.2.3 e posteriores, em Plugins), o Asteme lê por ela, com a voz escolhida ali. O que é lido são as palavras, não ids ou códigos longos.
- **Enquanto você estava em outro lugar.** Quando o Asteme disse algo que você não viu, uma estrela do ícone dele na barra lateral do harness fica acesa, e uma aba do navegador conta isso no título. Abrir o Asteme pode levar à conversa ou à última resposta e ao caderno; isso é escolhido nas configurações do painel.

## Como funciona

```mermaid
flowchart LR
  M[Sua mensagem] --> F[Páginas próximas, pedidos e rodadas anteriores: sem chamada de modelo]
  F --> P[Resposta]
  P --> W[Escrever o caderno: linhas datadas citando suas palavras]
  W --> I[Ociosa: reler as páginas que mudaram contra o que foi dito desde então, e corrigi-las]
  I --> F
```

Antes de uma resposta, as páginas mais próximas da mensagem (em significado, medidas por um modelo pequeno de embeddings no seu computador), os pedidos em vigor e as rodadas mais próximas de conversas anteriores são postos diante do modelo que responde, com data. Nenhum modelo é chamado para escolher. Depois da resposta, o modelo escreve o caderno a partir do que acabou de ser dito: linhas acrescentadas, linhas encerradas no dia em que algo mudou, linhas corrigidas. Quando está ociosa, ela relê cada página que mudou à luz do que foi dito desde então, e a corrige: um encerramento que passou despercebido, uma linha que diz mais do que a sua mensagem, uma preferência atribuída à pessoa errada, um estado temporário cujo dia já passou, duas linhas que dizem a mesma coisa.

O código nunca decide o que algo significa. Ele prende o que o modelo escreve às palavras: uma citação precisa estar na mensagem que ela nomeia; o que encerra ou corrige uma linha não pode ter sido dito antes do que a linha tem por base; um pedido em vigor é criado e encerrado só pelas suas próprias palavras; uma linha feita das suas palavras só muda pelas suas; o que é dito num projeto que se fecha em si não muda nada fora dele; e uma mensagem retirada enquanto o modelo escreve não é usada para escrever. O que não passa numa conferência é recusado, e a recusa é contada com o motivo.

Medido em seis vidas curtas contadas ao longo de meses (`eval/lifelong.mjs`), sem ninguém tocar na memória, esta versão acertou 15 de 15 perguntas em inglês e 13 de 15 em japonês, e não deixou nada para uma pessoa resolver; duas rodadas da memória anterior (cartões separados, como as versões 0.13 guardavam) acertaram 26 de 30 e 21 de 30, e deixaram 9 coisas para uma pessoa resolver. Em 60 perguntas do LongMemEval, o caderno acertou 51, contra 46 só buscando nas conversas. Os detalhes estão em `eval/README.md`.

**O trabalho recorrente é separado.** Uma promessa repetida do próprio Asteme (“toda manhã”, “toda sexta às cinco”) é mantida pelo Asteme, com o horário guardado no armazenamento dele: ela não é registrada nas tarefas agendadas do DeepSeek Harness e não aparece na lista do harness. O harness só é chamado quando há trabalho de verdade a fazer naquele horário. Quando uma promessa assim está esperando, o Asteme inicia junto com o harness, para que a hora chegue mesmo que a página dele nunca seja aberta.

## Seus dados

- Tudo fica em um arquivo SQLite na sua máquina; os arquivos que você entrega são guardados ao lado dele. Não há telemetria. Ela só chega à rede para os endereços de modelo que você configurar, para uma voz opcional, e uma vez para baixar o modelo local de embeddings.
- **Exportar e importar** uma cópia completa, com as conversas. Importar acrescenta o que falta e nunca sobrescreve.
- **Um diário**: um arquivo Markdown por mês com o que foi dito, e o que ela escreveu no caderno, encerrou e corrigiu.
- **Cópias automáticas** uma vez por dia. Só cópias antigas são descartadas, nunca o que ela lembra.
- **Esquecer é de verdade**: esquecer uma linha junto com as mensagens em que se apoia remove essas mensagens de todas as tabelas e de cada versão guardada de cada página; uma linha que essas mensagens tinham encerrado volta a valer, como se não tivessem sido ditas; e uma importação não consegue trazê-las de volta. Antes de você confirmar, são mostradas todas as mensagens que vão, todas as outras linhas que vão com elas e todas as linhas que voltam a valer.
- **Uma conversa privada** é lembrada como ordem e contagem, sem as palavras; nada dela é lido para a memória nem trazido para ela.
- **Uma linha privada** (saúde, dinheiro, qualquer coisa que você não gostaria que fosse trazida sem ser pedida) fica guardada, e só é posta diante de uma resposta quando a sua mensagem fala desse assunto; uma cópia feita para um relatório de desenvolvimento deixa as palavras dela de fora.
- **Projetos** podem guardar para si o que é dito neles (não é mostrado em nenhum outro lugar e não muda nada fora), ou ficar de fora da memória por completo.
- **De uma versão anterior** (0.12, ou uma versão 0.13): as lembranças dela são trazidas para o caderno uma vez, ao abrir, sem consultar nenhum modelo: cada uma vira uma linha datada apoiada nas mesmas palavras. Uma que você tinha pausado fica de fora; uma que você tinha preso ao projeto continua lá.

## Limites, hoje

- Cedo. O comportamento ainda pode mudar entre versões.
- O caderno é escrito por um modelo. O código o prende às palavras (citações, ordem no tempo, as suas palavras para os pedidos e para a sua própria vida), e nada é apagado a menos que você esqueça; mas um modelo que lê errado ainda pode escrever uma linha errada, e ela fica até que algo dito depois mostre o contrário. Cada mudança é listada, com o motivo, em Atividade.
- O que se mede são vidas curtas contadas ao longo de meses, e o LongMemEval; ainda não anos de uso real de uma pessoa.
- Uma imagem entregue à conversa é olhada quando o modelo consegue ver imagens; outros arquivos que não são texto (um PDF, uma gravação) não são lidos pelo próprio Asteme: ele os entrega ao DSH com o caminho quando o trabalho precisa que sejam abertos.
- A leitura em voz alta usa só uma voz emprestada (as vozes instaladas no computador não são usadas). Um serviço de voz seu (um compatível com OpenAI, ou um servidor local) é configurado no arquivo de configurações; ainda não há tela para isso.
- Os testes e o build do plugin rodam no CI em Windows, macOS e Linux. A olho, ele foi usado no Windows e conferido no Linux; o macOS ainda não foi olhado por uma pessoa.
- A página é só para este computador; não há acesso pelo telefone.

## Para onde vai

Começou como memória: alguém que lembra, e a quem você pode corrigir. Agora também tem mãos: passa trabalho a um agente no seu computador (DeepSeek Harness, ou qualquer agente que fale o Agent Client Protocol) e conta a você como foi. O que vem depois é construído do mesmo jeito, sobre a memória, porque todo o resto se apoia nela; um modelo que melhora mantém a mesma memória e o mesmo você.

## Documentos

- [docs/BRAIN.md](docs/BRAIN.md): o cérebro — uma conversa, mãos, um relógio, acordado e dormindo
- [CHANGELOG.md](CHANGELOG.md): o que mudou em cada versão
- [CONTRIBUTING.md](CONTRIBUTING.md): como rodar, a estrutura, as regras para mudanças
- [MAINTAINING.md](MAINTAINING.md): quem decide o quê, e como uma mudança viaja

<a href='https://ko-fi.com/wsl043'><img height='36' style='border:0px;height:36px;' src='https://storage.ko-fi.com/cdn/kofi6.png?v=3' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>

## Licença

[Apache-2.0](LICENSE), com um [NOTICE](NOTICE). A licença cobre o código; o nome e a marca são deste projeto: ver [TRADEMARKS.md](TRADEMARKS.md).
