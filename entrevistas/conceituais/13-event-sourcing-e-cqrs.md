---
categoria: conceituais
slug: event-sourcing-e-cqrs
titulo: "O que são event sourcing e CQRS, e quando vale usá-los?"
dificuldade: senior
frequencia: alta
atlas: [arquitetura-e-estilos/15-cqrs, arquitetura-e-estilos/16-event-sourcing/01-eventos-fluxos-e-reidratacao, arquitetura-e-estilos/16-event-sourcing/02-concorrencia-snapshots-e-fluxos-longos, arquitetura-e-estilos/16-event-sourcing/03-projecoes-e-modelos-de-leitura, arquitetura-e-estilos/16-event-sourcing/04-evolucao-correcao-e-dados-pessoais, arquitetura-e-estilos/16-event-sourcing/05-quando-usar-limites-e-armadilhas, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/04-acoplamento-residual-e-consistencia-eventual]
---

# O que são event sourcing e CQRS, e quando vale usá-los?

## Pergunta

Explique *event sourcing* e CQRS: o que cada um resolve, como se relacionam e em que situações você os adotaria (ou não).

## Resposta em 30 segundos

**CQRS** (*Command Query Responsibility Segregation*) separa o modelo que **altera** dados (comandos, com validação e regras de negócio) do modelo que **consulta** (leituras otimizadas para a tela). Podem ser apenas dois modelos sobre o mesmo banco, ou bancos separados sincronizados por eventos. **Event sourcing** guarda **a sequência de eventos** que mudaram o estado (`PedidoCriado`, `ItemAdicionado`, `PedidoCancelado`) como fonte da verdade, em vez do estado atual; o estado é obtido **reproduzindo** os eventos, e *snapshots* aceleram isso. Combinam bem: o armazém de eventos é o lado de escrita e **projeções** dos eventos montam os modelos de leitura. Os ganhos são auditoria completa, histórico, reconstrução de estado e leituras sob medida; os custos são consistência eventual entre escrita e leitura, evolução de eventos, complexidade operacional e conflito com o direito ao apagamento de dados. Minha posição: **para a maioria dos sistemas e das partes de um sistema, CRUD basta**; adoto os dois **seletivamente** no núcleo em que o histórico é requisito de negócio (livro-razão, pedidos, reservas) e o resto continua simples.

## Solução recomendada

**Escolha: adotar CQRS e event sourcing de forma seletiva, só em subdomínios em que auditoria e histórico são requisito, com concorrência otimista por fluxo, *snapshots*, projeções idempotentes e estratégia de evolução de eventos definida desde o início.**

**1. CQRS: o que muda.**
- **Comando** expressa intenção de negócio ("Reservar quarto"), não uma atualização de campo ("status = reservado"). Pode falhar por regra de negócio.
- **Consulta** nunca altera dados; devolve DTOs prontos para a tela, sem regra de domínio.
- Os níveis de adoção: (a) dois modelos no mesmo banco; (b) bancos distintos (um relacional para escrita, um documental ou de busca para leitura), sincronizados por eventos; (c) combinado com *event sourcing*.
- A literatura é consistente em um aviso: CQRS é útil em algumas situações, mas **para a maioria dos sistemas acrescenta complexidade arriscada**; aplica-se a um contexto delimitado específico, não ao sistema inteiro. Se o problema é só relatório pesado, uma réplica ou um banco de relatórios resolve sem CQRS completo.

**2. Event sourcing: o que muda.**
- Cada entidade (agregado) tem seu **fluxo de eventos**, ordenado e imutável. Eventos só são **acrescentados**; correção se faz com **evento compensatório** (`ReservaCancelada` compensa `QuartoReservado`).
- O estado atual é obtido por **reidratação**: carregar o fluxo e aplicar cada evento. Fowler lembra que também se pode reconstruir o estado em qualquer instante, útil para consulta temporal e depuração com eventos reais.
- **Snapshots**: a cada N eventos grava-se o estado; a reidratação carrega o último snapshot e reproduz só o que veio depois. É otimização, não fonte da verdade.
- **Projeções** (visões materializadas): assinam os eventos e mantêm modelos de leitura. Podem ser descartadas e reconstruídas reproduzindo os eventos, o que permite criar novas visões depois.

```mermaid
flowchart LR
    UI[Interface] -->|comando| H[Manipulador de comando]
    H -->|carrega fluxo| ES[(Armazém de eventos)]
    H -->|"anexa eventos<br/>(versão esperada)"| ES
    ES -->|"eventos (outbox / assinatura)"| P1[Projeção: pedidos por cliente]
    ES --> P2[Projeção: busca]
    ES --> X[Integrações externas]
    P1 --> RM1[(Leitura 1)]
    P2 --> RM2[(Leitura 2)]
    UI -->|consulta| RM1
```

**3. Como o comando funciona, passo a passo.**
1. O manipulador carrega o fluxo do agregado (último snapshot + eventos seguintes) e **reidrata**.
2. Executa a regra de negócio; se válida, produz novos eventos.
3. Anexa os eventos ao fluxo **informando a versão esperada**. Se outro processo anexou eventos nesse meio tempo, a gravação é rejeitada; o manipulador recarrega, reavalia a regra e tenta de novo. É a **concorrência otimista** típica de armazéns de eventos (aqui, uma restrição de unicidade em `(id_do_fluxo, versão)` faz esse papel).
4. Os eventos gravados chegam às projeções e integrações pelo mecanismo de entrega (assinatura do armazém ou *outbox*), **no mínimo uma vez**; as projeções precisam ser **idempotentes** (guardar a última posição processada).

**4. Esqueleto (TypeScript).**

```typescript
interface EventoDeDominio { tipo: string; dados: unknown; ocorridoEm: string }

class Reserva {
  private estado: "NOVA" | "CONFIRMADA" | "CANCELADA" = "NOVA";
  versao = 0;
  private pendentes: EventoDeDominio[] = [];

  static reidratar(eventos: EventoDeDominio[]): Reserva {
    const r = new Reserva();
    eventos.forEach((e) => r.aplicar(e));
    return r;
  }

  confirmar(): void {
    if (this.estado !== "NOVA") throw new Error("reserva não está em estado NOVA");
    this.registrar({ tipo: "ReservaConfirmada", dados: {}, ocorridoEm: new Date().toISOString() });
  }

  eventosPendentes(): EventoDeDominio[] { return this.pendentes; }

  private registrar(e: EventoDeDominio): void { this.aplicar(e); this.pendentes.push(e); }
  private aplicar(e: EventoDeDominio): void {
    if (e.tipo === "ReservaConfirmada") this.estado = "CONFIRMADA";
    if (e.tipo === "ReservaCancelada") this.estado = "CANCELADA";
    this.versao += 1;
  }
}

async function confirmarReserva(store: EventStore, id: string): Promise<void> {
  const historico = await store.ler(id);
  const reserva = Reserva.reidratar(historico);
  reserva.confirmar();
  // falha com ConflitoDeVersao se alguém anexou eventos depois da leitura
  await store.anexar(id, reserva.eventosPendentes(), historico.length);
}
```

```sql
CREATE TABLE eventos (
  fluxo_id   uuid        NOT NULL,
  versao     int         NOT NULL,
  tipo       text        NOT NULL,
  dados      jsonb       NOT NULL,
  ocorrido_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (fluxo_id, versao)   -- conflito de versão = violação de chave = concorrência otimista
);
```

**5. Desenho dos eventos.** Um evento deve capturar a **intenção de negócio** ("dois assentos reservados"), não só o estado resultante ("assentos restantes = 42"): o primeiro permite novas projeções e auditoria com significado; o segundo reduz o armazém a um registro de mudanças sem semântica. Fowler acrescenta que eventos com diferenças ("somar 10") facilitam reverter, enquanto valores absolutos exigem guardar o valor anterior.

**6. Evolução dos eventos.** Eventos persistem para sempre e podem ser reproduzidos anos depois. Estratégias (combinadas): **desserialização tolerante** (ignorar campos desconhecidos, valores padrão para ausentes), **versão no evento** e **upcasting** (função que converte evento antigo para o esquema atual na leitura, mantendo o armazenado intacto); reescrita no lugar é último recurso, pois destrói a trilha de auditoria. Um erro que gerou eventos errados não some ao corrigir o código: exige eventos compensatórios ou *upcaster*.

**7. Dados pessoais.** A imutabilidade conflita com leis de apagamento. Guarde dados pessoais **fora** do armazém, referenciados por identificador, ou cifre-os com chave por titular e **destrua a chave** (*crypto-shredding*) quando necessário. Defina isso antes de gravar o primeiro evento.

**8. Efeitos externos na reprodução.** Reproduzir eventos não pode reenviar e-mails nem cobrar de novo. Os gateways para o mundo externo precisam ser desligados no modo de reprodução (ponto levantado por Fowler), e as reações a eventos devem ser idempotentes.

## Exemplo

Plataforma de pagamentos com carteira digital.

- **Escrita**: o agregado `Carteira` registra `DepositoRealizado`, `SaqueRealizado`, `TransferenciaEnviada`. A regra "saldo não pode ficar negativo" roda na reidratação do agregado antes de anexar `SaqueRealizado`. Dois saques simultâneos: ambos leem versão 120, o primeiro anexa a 121; o segundo recebe conflito, recarrega, vê o saldo novo e, se não houver saldo, o comando falha.
- **Leitura**: a projeção "extrato por cliente" é uma tabela relacional atualizada pelos eventos; outra projeção alimenta um índice de busca para o suporte; uma terceira alimenta a detecção de fraude. O extrato pode atrasar alguns segundos: a tela mostra o resultado do comando que acabou de executar, sem esperar a projeção.
- **Auditoria e correção**: o regulador pede o saldo da conta X em 15 de março: reproduz-se o fluxo até essa data. Um bug de cálculo de tarifa é corrigido no código, e uma projeção nova é reconstruída reprocessando todo o histórico.
- **Fora do núcleo**: cadastro de perfil e preferências ficam em CRUD comum; não precisam de histórico.

## Quando usar e quando evitar

- **Use event sourcing** quando a trilha de auditoria e a reconstrução histórica são requisito (finanças, saúde, regulação), quando a intenção das mudanças importa para o negócio, quando há várias visões derivadas dos mesmos fatos e quando a contenção de escrita por agregado é alta e o modelo de apenas anexar ajuda.
- **Use CQRS** quando as necessidades de leitura e escrita divergem muito (formato, escala, segurança), em interfaces orientadas a tarefas e em domínios com regras de escrita complexas.
- **Evite os dois** em CRUD simples, protótipos e MVPs, dados de referência e catálogos, equipes sem experiência em arquitetura orientada a eventos, e quando é preciso consistência imediata entre escrita e leitura.
- **Evite event sourcing como "log de tudo"** no sistema inteiro: Fowler e a documentação da Azure recomendam usar onde de fato se precisa do histórico. Para auditoria simples, uma tabela de auditoria basta.
- **Não confunda o armazém de eventos com um broker** (por exemplo, o Kafka): o broker distribui eventos, mas em geral não tem consulta por fluxo nem concorrência otimista por agregado.

## Pegadinhas

- **CQRS não exige event sourcing, e vice-versa.** Podem-se ter dois modelos sobre o mesmo banco relacional (CQRS sem eventos), ou eventos como fonte da verdade com leitura direta de projeções simples.
- **Consistência eventual é a regra** quando leitura e escrita são separadas: o usuário grava e a tela de lista ainda mostra o dado antigo. Mitigações: devolver o resultado no retorno do comando, interface otimista, ou token de causalidade para a consulta esperar a projeção alcançar.
- **Evento não é comando nem mensagem de integração**: evento é fato passado, imutável, nomeado no passado; eventos de baixo nível do armazém muitas vezes precisam ser traduzidos em eventos de integração estáveis para outros contextos.
- **Imutável não é "sem correção"**: corrige-se anexando evento compensatório. Só em último caso se reescreve histórico.
- **Reprodução com efeitos colaterais**: cuidado com e-mails, cobranças e chamadas externas ao reconstruir projeções.
- **Snapshots não são a fonte da verdade**; podem ser regerados.
- **Eventos que geram eventos** podem entrar em laço infinito.
- **Consultas ad hoc ficam difíceis**: não há SQL sobre o estado atual no armazém; é preciso projeção para cada necessidade.
- **Testes**: o estilo natural é dado-quando-então (dado estes eventos, quando este comando, então estes novos eventos), mas é preciso também testar projeções, idempotência e caminhos de evolução de esquema.
- **Migrar para ou sair de event sourcing é caro** e a escolha restringe o desenho futuro daquela parte do sistema.

## Follow-ups do entrevistador

- **Como lidar com a consistência eventual na interface?** → Devolver o novo estado na resposta ao comando, atualizar a tela de forma otimista, ou fazer a consulta esperar uma posição mínima da projeção (token de causalidade).
- **Como evitar gravar duas vezes o mesmo evento ao publicar?** → Gravar no armazém e publicar de forma atômica: o armazém é a própria fonte (assinatura sobre o log) ou usa-se *outbox*; consumidores são idempotentes por posição ou identificador do evento.
- **Como mudar o formato de um evento?** → Mudanças aditivas com desserialização tolerante; mudanças incompatíveis com versão do evento e *upcaster*; migração por cópia-transformação-publicação como alternativa; reescrever o armazém só em último caso.
- **E o direito ao esquecimento?** → Dados pessoais fora do armazém (referência por identificador) ou cifrados por titular com *crypto-shredding*.
- **Quando criar snapshot?** → Quando a reidratação ficar lenta, por exemplo a cada N eventos; equilibre custo de armazenamento e tempo de carga.
- **Como reconstruir uma projeção?** → Criar a nova projeção em paralelo, reproduzir o histórico, alcançar o fim do fluxo, trocar a leitura e descartar a antiga.
- **Event sourcing é o mesmo que ter uma fila de eventos?** → Não: a fila entrega mensagens e as descarta ou expira; o armazém de eventos é a fonte da verdade, durável, consultável por fluxo e com controle de versão.
- **Como garantir a ordem?** → Ordem total só dentro de um fluxo (agregado), garantida pela versão; entre fluxos, não há ordem global nem se deve depender dela.

## Ligações com o Atlas

- [CQRS](../../assuntos/arquitetura-e-estilos/15-cqrs.md): separação de modelos, níveis de adoção e custos.
- [Event sourcing: eventos, fluxos e reidratação](../../assuntos/arquitetura-e-estilos/16-event-sourcing/01-eventos-fluxos-e-reidratacao.md): como o estado nasce do fluxo de eventos.
- [Event sourcing: concorrência, snapshots e fluxos longos](../../assuntos/arquitetura-e-estilos/16-event-sourcing/02-concorrencia-snapshots-e-fluxos-longos.md): versão esperada e snapshots.
- [Event sourcing: projeções e modelos de leitura](../../assuntos/arquitetura-e-estilos/16-event-sourcing/03-projecoes-e-modelos-de-leitura.md): construção e reconstrução de leituras.
- [Event sourcing: evolução, correção e dados pessoais](../../assuntos/arquitetura-e-estilos/16-event-sourcing/04-evolucao-correcao-e-dados-pessoais.md): upcasting e crypto-shredding.
- [Event sourcing: quando usar, limites e armadilhas](../../assuntos/arquitetura-e-estilos/16-event-sourcing/05-quando-usar-limites-e-armadilhas.md): critério de adoção.
- [Escrita dupla e outbox](../../assuntos/sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md): publicar eventos de forma atômica com o estado.
- [Acoplamento residual e consistência eventual](../../assuntos/arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/04-acoplamento-residual-e-consistencia-eventual.md): efeitos de leituras defasadas.

## Referências

**Artigos/papers**
- Martin Fowler, "Event Sourcing" — https://martinfowler.com/eaaDev/EventSourcing.html — embasa: log de eventos como registro oficial, reconstrução e consulta temporal, snapshots, correção retroativa, efeitos externos na reprodução, benefícios e custos.
- Martin Fowler, "CQRS" — https://martinfowler.com/bliki/CQRS.html — embasa: modelos separados de comando e consulta, uso em contexto delimitado, aviso de complexidade e relação com event sourcing.

**Sites/guias de referência**
- Microsoft, "Event Sourcing pattern" (Azure Architecture Center) — https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing — embasa: fluxo por entidade, reidratação, concorrência otimista, versionamento e upcasting, idempotência, crypto-shredding e quando evitar.
- Microsoft, "CQRS pattern" (Azure Architecture Center) — https://learn.microsoft.com/en-us/azure/architecture/patterns/cqrs — embasa: separação de modelos em um ou dois armazéns, sincronização por eventos com outbox, consistência eventual e combinação com event sourcing.

**Blogs**
- TechInterview, "System design: event sourcing and CQRS" — https://www.techinterview.org/post/3233460885/system-design-event-sourcing-cqrs/ — embasa: restrição de unicidade em (agregado, sequência) para concorrência otimista, mitigações de consistência eventual e critérios de uso.
