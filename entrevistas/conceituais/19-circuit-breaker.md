---
categoria: conceituais
slug: circuit-breaker
titulo: "Como funciona o padrão circuit breaker e quando usá-lo?"
dificuldade: pleno
frequencia: media
atlas: [resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks, resiliencia-e-tolerancia-a-falhas/12-load-shedding]
---

# Como funciona o padrão circuit breaker e quando usá-lo?

## Pergunta

O que é um *circuit breaker* em chamadas entre serviços? Descreva os estados, como ele decide abrir e fechar, como se combina com *timeout* e *retry*, e em que casos não vale a pena.

## Resposta em 30 segundos

O *circuit breaker* é um intermediário que envolve a chamada a uma dependência remota e **para de chamá-la quando ela está falhando**, em vez de insistir e acumular requisições penduradas. Tem três estados: **fechado** (chamadas passam e o breaker conta falhas), **aberto** (ao passar de um limite de falhas, as chamadas **falham na hora**, sem tocar a dependência, por um tempo de espera) e **semiaberto** (depois da espera, deixa passar poucas chamadas de teste: se dão certo, fecha; se falham, reabre). Ele resolve dois problemas: protege o **chamador** (não gasta *threads*, conexões e memória esperando *timeouts*) e dá **fôlego à dependência** (para de receber carga que só atrapalha a recuperação). Não substitui *timeout*, *retry* com *backoff* e *fallback*: é uma peça de um conjunto.

## Solução recomendada

Resposta completa, em seis partes.

**1. Por que existe.** Chamada remota falha por motivos transitórios (rede lenta, recurso sobrecarregado) ou por falhas longas. Para as transitórias, *retry* ajuda. Para as longas, insistir é desperdício, e o pior efeito é o acúmulo: cada chamada espera até o *timeout*, segurando *thread*, conexão e memória; esses recursos acabam e **partes não relacionadas do sistema** falham junto (falha em cascata). A saída é falhar rápido e só chamar quando há chance razoável de sucesso (descrição do padrão na Microsoft; origem em *Release It!*, de Michael Nygard, segundo Fowler).

Conta (Lei de Little: simultaneidade = taxa × latência): 200 req/s para uma dependência que normalmente responde em 80 ms mantém ~16 chamadas simultâneas. Se ela passa a demorar até o *timeout* de 30 s, a simultaneidade sobe para 200 × 30 = **6.000 chamadas** pendentes, contra um *pool* de, digamos, 200 *threads*. Em poucos segundos o serviço chamador também está fora do ar, sem nunca ter falhado por culpa própria.

**2. Máquina de estados.**

```mermaid
stateDiagram-v2
    [*] --> Fechado
    Fechado --> Aberto: taxa de falhas ou de chamadas lentas<br/>passa do limite (com volume mínimo)
    Aberto --> SemiAberto: tempo de espera expira
    SemiAberto --> Fechado: chamadas de teste dão certo
    SemiAberto --> Aberto: qualquer teste falha<br/>(reinicia a espera)
    Fechado --> Fechado: sucesso / falha dentro do limite
```

- **Fechado**: as chamadas passam. O breaker registra o resultado numa janela. Na versão simples, conta falhas dentro de um intervalo; a contagem reinicia periodicamente para que falhas ocasionais não abram o circuito. Variantes mais robustas usam **taxa de falhas** (ex.: 50%) em vez de contagem absoluta e limites diferentes por tipo de erro (Fowler).
- **Aberto**: toda chamada falha imediatamente com uma exceção específica (no Resilience4j, `CallNotPermittedException`), sem tocar a dependência. Um temporizador define quando testar de novo.
- **Semiaberto**: um número limitado de chamadas passa. Isso evita que uma dependência que está voltando seja inundada por todo o tráfego de uma vez. Se as chamadas de teste dão certo, o breaker fecha e zera os contadores; se qualquer uma falha, reabre e reinicia o temporizador (Microsoft).

**3. Parâmetros que você precisa saber defender.** Tomando o Resilience4j como referência (valores padrão da documentação):

| Parâmetro | Padrão | Para que serve |
|---|---|---|
| `slidingWindowType` / `slidingWindowSize` | contagem / 100 | janela das últimas N chamadas (ou dos últimos N segundos) |
| `minimumNumberOfCalls` | 100 | só avalia a taxa depois de N chamadas; evita abrir por 1 falha em 2 chamadas |
| `failureRateThreshold` | 50% | taxa de falhas que abre o circuito |
| `slowCallDurationThreshold` / `slowCallRateThreshold` | 60 s / 100% | chamada lenta conta como falha: cobre o caso de a dependência não errar, só demorar |
| `waitDurationInOpenState` | 60 s | tempo aberto antes de testar |
| `permittedNumberOfCallsInHalfOpenState` | 10 | quantas chamadas de teste |

Esses padrões são ponto de partida, não receita. Escolha de projeto: ajuste `minimumNumberOfCalls` ao volume real (num serviço de 5 req/s, 100 chamadas levam 20 s para encher a janela) e `waitDurationInOpenState` ao tempo típico de recuperação da dependência (segundos para falha de rede, minutos para reinício).

**4. Como combina com *timeout*, *retry*, *bulkhead* e *fallback*.**
- **Timeout primeiro**: o breaker só enxerga falha quando a chamada termina. Com *timeout* longo demais, as *threads* já ficaram presas antes do circuito abrir (a Microsoft cita isso como limitação). Defina o *timeout* a partir da latência da dependência (a AWS sugere usar um percentil alto, como o p99,9, da latência do serviço chamado, aceitando uma pequena taxa de falsos *timeouts*).
- **Retry com cuidado**: o padrão de *retry* tenta de novo esperando sucesso; o breaker evita operação com chance baixa de sucesso. Podem ser combinados, mas a lógica de *retry* deve **parar de tentar quando o breaker sinaliza que a falha não é transitória** (Microsoft). Além disso, *retries* se multiplicam entre camadas: a AWS calcula que 3 tentativas em cada uma de 5 camadas multiplicam a carga sobre o banco em falha por 243; recomenda tentar em **um único ponto** da pilha.
- **Bulkhead**: um limite de chamadas simultâneas por dependência impede que uma dependência lenta consuma todo o *pool*, mesmo antes de o breaker decidir abrir. É a segunda linha de defesa.
- **Fallback**: o chamador precisa saber o que fazer com a exceção do breaker: degradar funcionalidade, chamar uma alternativa, servir dado do cache (possivelmente velho), enfileirar o pedido ou mostrar erro claro. Sem *fallback*, o breaker só troca um erro lento por um erro rápido, o que ainda é melhor, mas não é resiliência.

**5. Granularidade e operação.**
- **Um breaker por dependência (e, se preciso, por partição dela)**. Um breaker único para um armazenamento com vários *shards* mistura sinais: um *shard* doente derruba o acesso aos saudáveis, ou o contrário (Microsoft, "diferenciação de recursos").
- **Estado observável**: registre cada mudança de estado, exponha o estado como métrica, alerte quando abre, e permita **abrir ou fechar manualmente** (Fowler e Microsoft). Uma abertura de circuito costuma ser o primeiro sinal de problema maior.
- **Falha acelerada**: se a resposta já diz "tente em N minutos" (HTTP 429 ou 503 com `Retry-After`), o breaker pode abrir de imediato por pelo menos esse tempo.
- **Concorrência**: o breaker é compartilhado por muitas *threads*; a implementação não pode adicionar bloqueio por chamada.

**6. Esqueleto mínimo (TypeScript) para mostrar que você entende a mecânica.**

```typescript
type Estado = "FECHADO" | "ABERTO" | "SEMI_ABERTO";

class CircuitoAberto extends Error {}

class CircuitBreaker {
  private estado: Estado = "FECHADO";
  private resultados: boolean[] = [];   // janela deslizante por contagem: true = sucesso
  private abertoEm = 0;
  private testesEmAndamento = 0;
  private sucessosNoTeste = 0;

  constructor(
    private readonly tamanhoJanela = 20,
    private readonly minimoDeChamadas = 10,
    private readonly limiteDeFalhas = 0.5,
    private readonly esperaAbertoMs = 30_000,
    private readonly chamadasDeTeste = 3,
  ) {}

  async executar<T>(chamada: () => Promise<T>): Promise<T> {
    this.avaliarTransicaoPorTempo();
    if (this.estado === "ABERTO") throw new CircuitoAberto("circuito aberto");
    if (this.estado === "SEMI_ABERTO") {
      if (this.testesEmAndamento >= this.chamadasDeTeste) throw new CircuitoAberto("testes em curso");
      this.testesEmAndamento++;
    }
    try {
      const r = await chamada();   // o timeout da chamada é responsabilidade de quem a constrói
      this.registrar(true);
      return r;
    } catch (e) {
      this.registrar(false);
      throw e;
    }
  }

  private avaliarTransicaoPorTempo(): void {
    if (this.estado === "ABERTO" && Date.now() - this.abertoEm >= this.esperaAbertoMs) {
      this.estado = "SEMI_ABERTO";
      this.testesEmAndamento = 0;
      this.sucessosNoTeste = 0;
    }
  }

  private registrar(ok: boolean): void {
    if (this.estado === "SEMI_ABERTO") {
      if (!ok) return this.abrir();
      if (++this.sucessosNoTeste >= this.chamadasDeTeste) { this.estado = "FECHADO"; this.resultados = []; }
      return;
    }
    this.resultados.push(ok);
    if (this.resultados.length > this.tamanhoJanela) this.resultados.shift();
    const falhas = this.resultados.filter((r) => !r).length;
    if (this.resultados.length >= this.minimoDeChamadas && falhas / this.resultados.length >= this.limiteDeFalhas) this.abrir();
  }

  private abrir(): void { this.estado = "ABERTO"; this.abertoEm = Date.now(); }
}
```

Em produção, use uma biblioteca madura (Resilience4j na JVM, Polly no .NET, ou o recurso do *service mesh*), que cobre chamadas lentas, métricas e concorrência real. O esqueleto não conta chamadas lentas e é de uma só *thread* de eventos.

## Exemplo

Serviço de checkout chama um serviço antifraude (p99 normal de 80 ms) com *timeout* de 500 ms, *pool* de 100 conexões e 200 req/s.

- **Sem breaker**: o antifraude entra em degradação e passa a responder em 10 s. Cada chamada espera os 500 ms do *timeout* e falha, mas 200 req/s × 0,5 s = 100 chamadas simultâneas esgotam o *pool*; checkouts que nem dependem do antifraude (consultar pedido) ficam sem conexão. O antifraude, por sua vez, recebe mais *retries* e demora mais para recuperar.
- **Com breaker (janela de 50 chamadas, mínimo de 20, limite de 50% de falhas ou chamadas lentas, espera de 30 s, 5 testes)**: as primeiras chamadas só terminam (com falha) no *timeout* de 500 ms; assim que ~20 delas falham, o circuito abre, e o *pool* já chegou perto de encher (200 req/s × 0,5 s = 100 chamadas em voo). A partir daí, cada chamada falha em microssegundos e o *pool* fica livre.
- ***Fallback* escolhido** (decisão de negócio): aprovar pedidos de baixo valor e marcá-los para análise assíncrona; enviar os de alto valor para uma fila de revisão manual. O cliente não vê erro; o risco financeiro é limitado pelo teto de valor.
- **Recuperação**: depois de 30 s, 5 chamadas de teste. Se o antifraude voltou, o circuito fecha; se não, reabre por mais 30 s. Um alerta dispara na primeira abertura.

## Quando usar e quando evitar

- **Use** em chamadas síncronas a dependências remotas que podem falhar por tempo prolongado ou ficar lentas (outros serviços, APIs de terceiros, bancos compartilhados), principalmente quando o chamador atende tráfego de usuário e há um *fallback* razoável.
- **Use** para proteger uma dependência que se recupera mal sob carga (o breaker reduz a pressão).
- **Evite** para recursos locais (estruturas em memória): só acrescenta custo (Microsoft).
- **Evite** como substituto de tratamento de erros de negócio: erro de validação ou "não encontrado" não deve contar como falha da dependência.
- **Evite** em arquiteturas orientadas a mensagens, em que falhas já vão para fila de mensagens mortas e reprocessamento; isolamento e retentativa embutidos costumam bastar (Microsoft).
- **Evite** duplicar: se o *service mesh* ou o balanceador já faz detecção de *outliers* e ejeção, um breaker na aplicação pode só acrescentar complexidade, a menos que você precise de *fallback* específico de negócio.
- **Cuidado** se a espera do circuito é inaceitável para o caso de uso (por exemplo, uma operação crítica única que precisa ser tentada sempre): nesse caso, prefira *retry* com limite e alerta.

## Pegadinhas

- **Breaker não protege de dependência lenta com *timeout* longo.** Sem *timeout* curto e sem *bulkhead*, as *threads* ficam presas antes de ele abrir (Microsoft).
- **Contar apenas erros ignora lentidão.** Uma dependência que responde em 25 s sem errar derruba o chamador; inclua taxa de chamadas lentas como gatilho (Resilience4j tem limite de chamada lenta separado).
- **Janela pequena demais, sem volume mínimo, abre por ruído**: 1 falha em 2 chamadas é 50% de erro. Por isso existe `minimumNumberOfCalls`.
- **Semiaberto mal calibrado oscila.** Abrir, testar cedo demais e reabrir cria o efeito "pisca-pisca"; espera longa demais mantém erro depois de a dependência se curar (Microsoft). Dá para aumentar a espera de forma progressiva a cada reabertura.
- **Um breaker para tudo.** Um único breaker para uma dependência com vários *shards*, rotas ou tenants mistura sinais e bloqueia chamadas saudáveis (Microsoft).
- **A AWS tem ressalvas.** Em *The Amazon Builders' Library*, o artigo sobre *timeouts* e *retries* nota que breakers introduzem comportamento modal difícil de testar e podem atrasar a recuperação, e descreve limitar retentativas localmente com um balde de fichas (*token bucket*) como alternativa. Resposta madura: conhecer as duas posições e justificar.
- **Efeito manada na volta**: se milhares de instâncias fecham o circuito ao mesmo tempo, reenviam todo o tráfego de uma vez. Por isso o semiaberto é limitado e vale adicionar *jitter* ao tempo de espera.
- **Idempotência**: *retry* e *replay* de chamadas só são seguros se a operação for idempotente; o breaker não resolve isso.
- **Estado local por instância**: cada instância tem seu próprio breaker e aprende por conta própria. Isso é aceitável e simples; compartilhar estado entre instâncias adiciona dependência e raramente compensa.

## Follow-ups do entrevistador

- **Qual a diferença entre *circuit breaker* e *retry*?** → *Retry* tenta de novo esperando que a falha seja transitória. O breaker deixa de tentar quando a falha parece persistente. Combinam-se: o *retry* passa pelo breaker e para quando ele abre.
- **E se o *fallback* também falhar?** → Tenha *fallbacks* em camadas e um último estado de erro explícito e rápido para o usuário. Nunca faça o *fallback* chamar a mesma dependência que está falhando.
- **Como você testa um circuit breaker?** → Teste unitário da máquina de estados com relógio injetável (abre no limite, não abre abaixo do mínimo de chamadas, semiaberto reabre ao primeiro erro) e teste de injeção de falha e latência (*chaos*) em ambiente de teste para ver o comportamento de ponta a ponta.
- **O que você monitoraria?** → Estado do breaker (gauge), número de transições, chamadas rejeitadas por circuito aberto, taxa de falhas e de chamadas lentas na janela, e latência da dependência. Alerta na abertura.
- **Isso se aplica a mensageria?** → Em geral, menos: o consumidor pode pausar o consumo ou enviar a mensagem para nova tentativa com atraso; a fila já absorve o *backpressure*.
- **Como evitar que o breaker abra por erro 4xx do cliente?** → Classifique exceções: só falhas de infraestrutura (5xx, *timeout*, conexão recusada) contam; erro de validação ou de negócio é ignorado na contagem.

## Ligações com o Atlas

- [Circuit breaker](../../assuntos/resiliencia-e-tolerancia-a-falhas/07-circuit-breaker.md): estados, janelas, parâmetros e armadilhas em profundidade.
- [Falhas em cascata, sobrecarga e metaestabilidade](../../assuntos/resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md): o problema que o breaker ajuda a conter.
- [Timeouts e propagação de prazos](../../assuntos/resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos.md): o *timeout* que precisa existir antes do breaker.
- [Retentativas, backoff e jitter](../../assuntos/resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md): como não amplificar a falha com *retries*.
- [Bulkhead e isolamento de recursos](../../assuntos/resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos.md): limite de simultaneidade por dependência.
- [Degradação graciosa e fallbacks](../../assuntos/resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks.md): o que fazer quando o circuito está aberto.
- [Load shedding](../../assuntos/resiliencia-e-tolerancia-a-falhas/12-load-shedding.md): proteção do lado do servidor, complementar ao breaker no cliente.

## Referências

**Blogs**
- Martin Fowler, "CircuitBreaker" — https://martinfowler.com/bliki/CircuitBreaker.html — embasa: mecanismo, estados, limiares por contagem ou taxa, monitoramento e operação manual; origem em *Release It!*.
- Amazon Builders' Library, "Timeouts, retries and backoff with jitter" — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: *timeout* por percentil, amplificação de *retries* entre camadas (243x), ressalvas sobre breakers e uso de *token bucket*.

**Sites/guias de referência**
- Microsoft, "Circuit Breaker pattern" (Azure Architecture Center) — https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker — embasa: estados e transições, semiaberto limitado, quando usar e quando não usar, combinação com *retry*, granularidade por recurso, *timeouts* longos.
- Resilience4j, "CircuitBreaker" — https://resilience4j.readme.io/docs/circuitbreaker — embasa: janela por contagem ou tempo, limiares de falha e de chamada lenta, `minimumNumberOfCalls`, espera no estado aberto, chamadas permitidas no semiaberto e valores padrão.
