---
categoria: orientacao-a-objetos
slug: logger
titulo: "Projete um framework de logging"
dificuldade: junior
frequencia: alta
atlas: [observabilidade-e-operacao/03-logs-estruturados, observabilidade-e-operacao/08-amostragem-e-controle-de-volume-de-telemetria, design-de-codigo/10-padroes-de-projeto-gof/03-padroes-estruturais, design-de-codigo/10-padroes-de-projeto-gof/08-instancia-unica-global-e-alternativas, design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando, design-de-codigo/06-principios-solid/02-aberto-fechado, design-de-codigo/09-injecao-de-dependencia]
---

# Projete um framework de logging

## Pergunta

Projete uma biblioteca de logging como `java.util.logging`, Log4j ou o módulo `logging` do Python: o código da aplicação chama `logger.info(...)`, e a mensagem vai para um ou mais destinos (console, arquivo), formatada, apenas se o nível for suficiente. É uma pergunta clássica de nível júnior porque cabe em 30 minutos e mostra se o candidato separa **quem registra**, **como formata** e **para onde envia**, e se sabe dizer onde cada padrão se encaixa sem exagerar.

## Requisitos

**Funcionais**
- Níveis ordenados: `DEBUG < INFO < WARN < ERROR`. Mensagem abaixo do nível mínimo é descartada.
- Vários destinos simultâneos (console e arquivo, por exemplo), cada um com seu nível mínimo.
- Formato configurável por destino (texto simples ou JSON).
- Loggers nomeados em hierarquia (`app.pagamentos.pix`) que herdam nível e destinos do pai.
- Novos destinos e formatos entram sem alterar o código existente.

**Não funcionais e premissas**
- Seguro para várias threads (ou tarefas concorrentes): linhas não se misturam.
- Chamada desabilitada é barata: não monta a mensagem se o nível a descartaria.
- Falha de um destino (disco cheio) nunca derruba a aplicação nem impede os outros destinos.
- Fora de escopo: rotação de arquivos, envio por rede, configuração por arquivo (aparecem em Extensões).

## Entidades e responsabilidades

| Entidade | Responsabilidade |
|---|---|
| `LogLevel` | Enumeração ordenada com valor numérico. |
| `LogRecord` | Evento imutável: instante, nível, nome do logger, mensagem, contexto (pares chave-valor) e erro opcional. |
| `Logger` | Ponto de entrada do usuário. Decide se o nível está habilitado, cria o `LogRecord` e entrega aos destinos. Tem nome, nível opcional e pai. |
| `Appender` | Destino: recebe um `LogRecord` e o escreve (`ConsoleAppender`, `FileAppender`). Tem nível mínimo próprio e um `Formatter`. |
| `Formatter` | Converte `LogRecord` em texto (`TextFormatter`, `JsonFormatter`). |
| `LoggerFactory` | Registro de loggers por nome; devolve sempre a mesma instância para o mesmo nome e monta a hierarquia. |

Divisão que o entrevistador espera ouvir: o `Logger` **não escreve** em lugar nenhum, o `Appender` **não decide** se o nível passa no logger, e o `Formatter` **não conhece** o destino.

## Diagrama de classes

```mermaid
classDiagram
    class LoggerFactory {
        -loggers Map~string, Logger~
        +getLogger(name) Logger
        +root() Logger
    }
    class Logger {
        -name
        -level LogLevel
        -parent Logger
        -appenders Appender[]
        -additive bool
        +debug(msg)
        +info(msg)
        +warn(msg)
        +error(msg, err)
        +addAppender(a)
        +isEnabled(level) bool
        -effectiveLevel() LogLevel
    }
    class LogRecord {
        +time
        +level
        +logger
        +message
        +context
        +error
    }
    class Appender {
        <<interface>>
        +append(record)
        +close()
    }
    class Formatter {
        <<interface>>
        +format(record) string
    }
    class ConsoleAppender
    class FileAppender
    class AsyncAppender
    class TextFormatter
    class JsonFormatter
    LoggerFactory "1" o-- "many" Logger
    Logger --> Logger : parent
    Logger "1" o-- "many" Appender
    Logger ..> LogRecord : cria
    Appender --> Formatter
    Appender <|.. ConsoleAppender
    Appender <|.. FileAppender
    Appender <|.. AsyncAppender
    AsyncAppender o-- Appender : delega
    Formatter <|.. TextFormatter
    Formatter <|.. JsonFormatter
```

## Padrões aplicados

- **Strategy** → `Formatter` e `Appender`. Cada um é uma família de comportamentos intercambiáveis escolhida por configuração. É o ponto que garante "novos destinos e formatos sem alterar o código existente" (aberto/fechado).
- **Observer (fan-out)** → o `Logger` entrega o mesmo `LogRecord` a uma lista de `Appender`s sem conhecer nenhum deles. É a forma mais simples de ter vários destinos.
- **Decorator** → `AsyncAppender` embrulha qualquer `Appender` e o torna assíncrono, sem que o logger perceba. Poderia embrulhar também um filtro ou um limitador de taxa.
- **Registro por nome em vez de Singleton clássico** → `LoggerFactory` é um objeto injetável que guarda os loggers por nome e um logger raiz. Um acesso estático global (`LoggerFactory.default`) existe só por conveniência, mas o `Logger` e os `Appender`s recebem dependências pelo construtor, para que o teste crie uma fábrica nova.
- **Hierarquia de nomes (herança de configuração)** → o nível efetivo é o do próprio logger ou do ancestral mais próximo que o definiu; os destinos do pai também recebem o evento, a menos que `additive = false`. É a mesma semântica de Log4j e do módulo `logging` do Python, e evita configurar logger por logger.
- **Chain of Responsibility** → é a alternativa que muitos guias propõem (um handler por nível passando ao próximo). Escolhi o fan-out por filtro de nível porque aqui todos os destinos habilitados recebem o evento, em vez de um único tratador "capturar" a requisição; a cadeia faria sentido se cada elo pudesse barrar ou transformar o evento, como em filtros.

## Solução recomendada

**Decisão**: `Logger` com **nível efetivo herdado** e lista de `Appender`s; cada `Appender` tem **nível mínimo próprio** e um `Formatter` injetado; `LogRecord` **imutável** criado só depois de passar pelo teste de nível; mensagem aceita **função preguiçosa** para não pagar a montagem quando desabilitada; **falha em um appender é isolada** (capturada e reportada no stderr, sem propagar); `AsyncAppender` opcional como decorator com fila limitada.

```typescript
// ---------- níveis e evento ----------
enum LogLevel { DEBUG = 10, INFO = 20, WARN = 30, ERROR = 40 }

interface LogRecord {
  readonly time: Date;
  readonly level: LogLevel;
  readonly logger: string;
  readonly message: string;
  readonly context: Readonly<Record<string, unknown>>;
  readonly error?: Error;
}

// ---------- formatação ----------
interface Formatter { format(r: LogRecord): string }

class TextFormatter implements Formatter {
  format(r: LogRecord): string {
    const err = r.error ? `\n${r.error.stack ?? r.error.message}` : "";
    return `${r.time.toISOString()} ${LogLevel[r.level].padEnd(5)} [${r.logger}] ${r.message}${err}`;
  }
}
class JsonFormatter implements Formatter {
  format(r: LogRecord): string {
    return JSON.stringify({
      ts: r.time.toISOString(), level: LogLevel[r.level], logger: r.logger, msg: r.message,
      ...r.context, ...(r.error ? { error: r.error.message, stack: r.error.stack } : {}),
    });
  }
}

// ---------- destinos ----------
interface Appender {
  readonly minLevel: LogLevel;
  append(r: LogRecord): void;
  close(): void;
}

class ConsoleAppender implements Appender {
  constructor(private formatter: Formatter, readonly minLevel = LogLevel.DEBUG) {}
  append(r: LogRecord) {
    const line = this.formatter.format(r);
    (r.level >= LogLevel.WARN ? console.error : console.log)(line);
  }
  close() {}
}

import { appendFileSync } from "node:fs";
class FileAppender implements Appender {
  constructor(private path: string, private formatter: Formatter, readonly minLevel = LogLevel.INFO) {}
  append(r: LogRecord) { appendFileSync(this.path, this.formatter.format(r) + "\n"); }
  close() {}
}

/** Decorator: tira a escrita do caminho do chamador; descarta o mais antigo quando a fila enche. */
class AsyncAppender implements Appender {
  private queue: LogRecord[] = [];
  private scheduled = false;
  dropped = 0;
  constructor(private inner: Appender, private capacity = 10_000) {}
  get minLevel() { return this.inner.minLevel; }
  append(r: LogRecord) {
    if (this.queue.length >= this.capacity) { this.queue.shift(); this.dropped++; } // política explícita de sobrecarga
    this.queue.push(r);
    if (!this.scheduled) { this.scheduled = true; setImmediate(() => this.drain()); }
  }
  private drain() {
    this.scheduled = false;
    for (const r of this.queue.splice(0)) this.inner.append(r);
  }
  close() { this.drain(); this.inner.close(); }
}

// ---------- logger ----------
type Message = string | (() => string);

class Logger {
  private appenders: Appender[] = [];
  constructor(
    readonly name: string,
    private parent: Logger | null,
    private level: LogLevel | null = null,
    private additive = true,
  ) {}

  setLevel(l: LogLevel | null) { this.level = l; }
  addAppender(a: Appender) { this.appenders.push(a); }
  setAdditive(v: boolean) { this.additive = v; }

  private effectiveLevel(): LogLevel {
    for (let l: Logger | null = this; l; l = l.parent) if (l.level !== null) return l.level;
    return LogLevel.INFO; // a raiz sempre define; este valor é só proteção
  }
  isEnabled(level: LogLevel): boolean { return level >= this.effectiveLevel(); }

  debug(msg: Message, ctx: Record<string, unknown> = {}) { this.log(LogLevel.DEBUG, msg, ctx); }
  info(msg: Message, ctx: Record<string, unknown> = {}) { this.log(LogLevel.INFO, msg, ctx); }
  warn(msg: Message, ctx: Record<string, unknown> = {}) { this.log(LogLevel.WARN, msg, ctx); }
  error(msg: Message, err?: Error, ctx: Record<string, unknown> = {}) { this.log(LogLevel.ERROR, msg, ctx, err); }

  private log(level: LogLevel, msg: Message, context: Record<string, unknown>, error?: Error) {
    if (!this.isEnabled(level)) return; // caminho barato: nada é montado
    const record: LogRecord = Object.freeze({
      time: new Date(), level, logger: this.name,
      message: typeof msg === "function" ? msg() : msg,
      context: Object.freeze({ ...context }), error,
    });
    this.dispatch(record);
  }

  private dispatch(record: LogRecord) {
    for (let l: Logger | null = this; l; l = l.additive ? l.parent : null) {
      for (const a of l.appenders) {
        if (record.level < a.minLevel) continue;
        try { a.append(record); }
        catch (e) { console.error(`[logging] appender falhou: ${(e as Error).message}`); } // isola a falha
      }
    }
  }
}

// ---------- registro ----------
class LoggerFactory {
  private loggers = new Map<string, Logger>();
  private readonly rootLogger = new Logger("root", null, LogLevel.INFO);
  root(): Logger { return this.rootLogger; }

  getLogger(name: string): Logger {
    let logger = this.loggers.get(name);
    if (!logger) {
      const dot = name.lastIndexOf(".");
      const parent = dot === -1 ? this.rootLogger : this.getLogger(name.slice(0, dot));
      logger = new Logger(name, parent);
      this.loggers.set(name, logger);
    }
    return logger;
  }
}

// ---------- uso ----------
const factory = new LoggerFactory();
factory.root().addAppender(new ConsoleAppender(new TextFormatter(), LogLevel.INFO));
factory.root().addAppender(new AsyncAppender(new FileAppender("app.log", new JsonFormatter())));
factory.getLogger("app.pagamentos").setLevel(LogLevel.DEBUG);

const log = factory.getLogger("app.pagamentos.pix");
log.debug(() => `payload: ${JSON.stringify(bigObject())}`); // só monta se DEBUG estiver ativo
log.error("falha ao cobrar", new Error("timeout"), { pedido: "A-123" });
declare function bigObject(): unknown;
```

Pontos que defendo:
- **Dois filtros de nível, com papéis diferentes.** O do logger corta cedo, antes de criar o evento; o do appender permite "tudo em arquivo, só `WARN` no console". É o mesmo desenho do módulo `logging` do Python (nível no logger e no handler).
- **`LogRecord` imutável** é seguro de passar a uma fila ou de entregar a vários appenders.
- **Concorrência.** Num runtime com várias threads (Java, por exemplo), `append` de um appender de arquivo precisa ser sincronizado (um lock por arquivo) ou passar por uma fila com uma única thread consumidora, que é a função do `AsyncAppender`. A lista de appenders deve ser copiada ao escrever (copy-on-write) para que adicionar um appender não quebre a iteração.
- **Falha isolada.** Disco cheio no arquivo não pode impedir o console nem lançar exceção ao chamador; o erro vai para o stderr.

## Extensões

- **Rotação de arquivos** (por tamanho ou por dia): outro `Appender` ou uma estratégia de rotação injetada no `FileAppender`.
- **Contexto por requisição** (ID de correlação, usuário): contexto herdado do fluxo da requisição e anexado a todo `LogRecord`, em vez de repassado manualmente.
- **Filtros** (`Filter`): interface `accept(record): boolean` por logger ou appender, para regras como "descarta health checks".
- **Amostragem e limitação de taxa** para mensagens repetidas em laços quentes.
- **Destinos remotos** (agente de coleta, HTTP): sempre atrás do `AsyncAppender` e com política de descarte definida.
- **Configuração externa** (arquivo ou variáveis de ambiente) e troca de nível em tempo de execução.
- **Logs estruturados** como padrão: `JsonFormatter` com campos fixos (`ts`, `level`, `logger`, `msg`) e contexto como campos, não concatenado na mensagem.

## Erros comuns

- Um único `Logger` com `if (destino === "arquivo") ... else ...`: cada destino novo exige editar a classe.
- Misturar formatação e destino: o `FileAppender` monta a string ele mesmo e ninguém consegue trocar o formato.
- Singleton global mutável que impede testar (estado vaza entre testes).
- Concatenar a mensagem antes de checar o nível: custo de serialização pago por logs que são descartados.
- Escrita síncrona em disco no caminho da requisição sem discutir o custo, ou fila assíncrona **ilimitada** que consome toda a memória sob rajada.
- Deixar exceção do appender subir ao código de negócio.
- Linhas misturadas entre threads por falta de sincronização.
- Aplicar Chain of Responsibility, Singleton, Factory e Builder todos juntos para um problema que Strategy mais fan-out resolve; padrão sem necessidade é erro, não virtude.

## Follow-ups do entrevistador

- **Como adicionar um destino novo (por exemplo, enviar erros por e-mail)?** → Nova classe que implementa `Appender` com `minLevel = ERROR`; é registrada no logger. Nenhuma classe existente muda.
- **Como evitar que o log deixe a aplicação lenta?** → `AsyncAppender` com fila limitada e política de descarte explícita (descarta o mais antigo e conta os descartados); nível desabilitado retorna antes de criar qualquer objeto; mensagens preguiçosas.
- **O que acontece com os logs pendentes se o processo morrer?** → Os que estão na fila se perdem; é o preço do assíncrono. Para `ERROR` ou `FATAL` crítico, pode-se escrever de forma síncrona ou fazer flush ao receber sinal de encerramento (`close`).
- **Como funciona a herança de nível?** → O nível efetivo é o do primeiro ancestral com nível definido; `app.pagamentos.pix` sem nível usa o de `app.pagamentos`, que foi para `DEBUG`.
- **Por que dois níveis (logger e appender)?** → O logger decide se o evento existe; o appender decide se aquele destino o quer. Permite arquivo detalhado e console enxuto sem duplicar loggers.
- **Singleton é boa ideia aqui?** → Uma instância por processo é conveniente, mas é melhor um registro injetável com acesso global opcional; o Singleton clássico trava testes e configuração por ambiente.
- **Como testaria?** → Um `Appender` em memória que guarda os registros; asserts sobre nível, herança, falha isolada e o descarte do `AsyncAppender` com capacidade 2.

## Ligações com o Atlas

- [Logs estruturados](../../assuntos/observabilidade-e-operacao/03-logs-estruturados.md): campos fixos e contexto em vez de texto concatenado, o que o `JsonFormatter` implementa.
- [Amostragem e controle de volume de telemetria](../../assuntos/observabilidade-e-operacao/08-amostragem-e-controle-de-volume-de-telemetria.md): o que fazer quando o volume de logs ameaça o sistema.
- [Padrões estruturais](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/03-padroes-estruturais.md): Decorator, a base do `AsyncAppender`.
- [Padrões comportamentais: algoritmo, estado e comando](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando.md): Strategy em `Formatter` e `Appender`.
- [Instância única, global e alternativas](../../assuntos/design-de-codigo/10-padroes-de-projeto-gof/08-instancia-unica-global-e-alternativas.md): por que um registro injetável vence o Singleton clássico.
- [Aberto-fechado](../../assuntos/design-de-codigo/06-principios-solid/02-aberto-fechado.md): destinos e formatos novos sem editar código existente.
- [Injeção de dependência](../../assuntos/design-de-codigo/09-injecao-de-dependencia.md): `Formatter` e `Appender` recebidos pelo construtor, o que torna o teste simples.

## Referências

**Blogs**
- Nishchal Nishant, "LLD Problems" — https://nishchalnishant.gitbook.io/system-design/lld-problems/problems — embasa: o problema "Logger Library" listado com Chain of Responsibility, Singleton e estratégia de destino (sink).

**Sites/guias de referência**
- Apache Software Foundation, "Log4j Core: Architecture" — https://logging.apache.org/log4j/2.x/manual/architecture.html — embasa: separação Logger / LoggerConfig / Appender / Layout / Filter, hierarquia por prefixo de nome, herança de nível e aditividade (`additivity`).
- Python Software Foundation, "Logging HOWTO" — https://docs.python.org/3/howto/logging.html — embasa: Logger, Handler, Filter e Formatter, nível no logger e no handler separadamente, nível efetivo herdado, propagação pela hierarquia e `getLogger(__name__)`.
- Refactoring.Guru, "Chain of Responsibility" — https://refactoring.guru/design-patterns/chain-of-responsibility — embasa: quando a cadeia faz sentido (ordem e decisão por elo) e o contra de requisições sem tratador.
- Hello Interview, "Low-Level Design: Delivery" — https://www.hellointerview.com/learn/low-level-design/in-a-hurry/delivery — embasa: método da entrevista e o aviso de não forçar padrões.
