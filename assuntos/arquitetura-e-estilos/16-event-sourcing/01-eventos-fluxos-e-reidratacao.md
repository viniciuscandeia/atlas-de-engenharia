---
assunto: "arquitetura-e-estilos"
topico: "16-event-sourcing/01-eventos-fluxos-e-reidratacao"
resumo: "Como o estado deixa de ser a fonte de verdade e vira derivação do histórico: modelagem de eventos de domínio, fluxo por agregado, reidratação por dobra de eventos e decisão de comando por função pura."
quando_ler: "ao modelar eventos e fluxos de um domínio, ao desenhar o ciclo carregar, decidir e anexar de um comando, ou ao revisar um \"event sourcing\" cujos eventos são só registros de mudança de campo"
relacionados: [arquitetura-e-estilos/14-arquitetura-orientada-a-eventos, arquitetura-e-estilos/15-cqrs, arquitetura-e-estilos/16-event-sourcing/02-concorrencia-snapshots-e-fluxos-longos, arquitetura-e-estilos/16-event-sourcing/03-projecoes-e-modelos-de-leitura, arquitetura-e-estilos/16-event-sourcing/05-quando-usar-limites-e-armadilhas, design-de-codigo, banco-de-dados/04-chaves-e-integridade-referencial, decisoes-e-documentacao]
---
# Eventos, fluxos e reidratação

## Conceitos

**Inversão da fonte de verdade.** Em um sistema com estado como fonte, a linha ou o documento atual é o registro oficial e o histórico, se existir, é um subproduto. Em event sourcing a ordem se inverte: a fonte de verdade é a sequência ordenada e imutável de eventos de domínio; o estado atual é uma consequência calculada, que pode ser descartada e refeita a qualquer momento. Toda mudança de estado nasce de um evento; nenhuma mudança acontece por atribuição direta.

**Evento de domínio.** Registro de um fato que já aconteceu no negócio. Propriedades que definem o evento:

- Está no passado e é imutável: não se altera nem se desfaz; só um evento posterior pode anular ou corrigir o efeito de um anterior.
- Descreve a **intenção de negócio**, não a mudança de dado: "dois assentos foram reservados para a participante X" carrega o porquê; "campo `assentos_livres` passou a 42" só carrega o resultado.
- Carrega os parâmetros que descrevem o fato (quem, o quê, quanto, em que condição), nos termos da linguagem do domínio.
- Difere de **comando**: o comando é um pedido (pode ser rejeitado, está no imperativo); o evento é o resultado aceito (não se discute, está no passado).

**Fluxo (stream) de eventos.** Cada instância de agregado (ou de outro limite de consistência) tem seu próprio fluxo: a lista ordenada de todos os eventos daquela instância, identificada por um identificador de fluxo. A ordem total existe dentro do fluxo; entre fluxos diferentes não há ordem garantida. Como cada fluxo é independente, o armazenamento particiona naturalmente pelo identificador do fluxo. O agregado como padrão tático de modelagem (limites de consistência, invariantes) está em [design-de-codigo](../../design-de-codigo/); aqui ele só define onde termina um fluxo.

**Reidratação.** O estado de uma instância é obtido por dobra: parte-se de um estado inicial e aplica-se cada evento, em ordem, a uma função que devolve o novo estado. Rebuild completo, estado em um instante passado e depuração por reprodução são a mesma operação com pontos de parada diferentes.

**Separação entre decidir e aplicar.** O tratamento de um comando tem duas funções distintas, que podem ser puras:

- `decide(comando, estado) -> lista de eventos`: aplica as regras de negócio. Pode devolver lista vazia (comando repetido e idempotente) ou sinalizar rejeição.
- `evolve(estado, evento) -> estado`: apenas registra o efeito do fato. Não valida, não consulta, não tem efeito colateral, porque os eventos já aconteceram e precisam ser aplicados sem falhar, hoje e daqui a anos.
- Completam o conjunto um `estado inicial` explícito e, quando existe, um `é terminal` (estado final, que permite descarregar da memória e arquivar o fluxo). Esse conjunto é o "decider".

**Ciclo de um comando.**

1. Carregar os eventos do fluxo (ou o último snapshot mais os eventos posteriores) e reidratar o estado; guardar a versão do fluxo lida.
2. Chamar `decide` com o comando e o estado.
3. Anexar os eventos produzidos ao fluxo, de forma condicional à versão lida (controle de concorrência: [02](./02-concorrencia-snapshots-e-fluxos-longos.md)).
4. Só depois disso, derivar leituras e publicar (ver [03](./03-projecoes-e-modelos-de-leitura.md) e o tópico [15-cqrs](../15-cqrs.md)).

**Envelope do evento.** Além da carga útil de negócio, cada evento gravado leva metadados padrão:

| Campo | Função |
|---|---|
| identificador do fluxo | a que instância pertence |
| versão no fluxo | número sequencial dentro do fluxo; base do controle de concorrência e da ordem |
| posição global | posição única e crescente no log inteiro; base de consumidores e projeções. É atribuída ao anexar e só aparece no commit, então a ordem de aparição pode diferir (ver [03](./03-projecoes-e-modelos-de-leitura.md)) |
| tipo do evento | nome estável e explícito, independente de nomes de classe ou módulo |
| versão do esquema | para conversão na leitura ([04](./04-evolucao-correcao-e-dados-pessoais.md)) |
| identificadores de correlação e causa | rastrear qual comando e qual evento originaram este |
| autor e horários | quem agiu; quando ocorreu no negócio; quando foi registrado |

**Armazém de eventos.** Exige apenas: ler um fluxo inteiro em ordem; anexar um lote de eventos a um fluxo de modo atômico e condicional à versão esperada; ler o log a partir de uma posição global (para projeções e assinaturas), sem pular transações ainda abertas. Um banco relacional serve, com uma tabela de eventos de chave única `(fluxo_id, versao)`, desde que o controle de versão e a leitura por posição sejam construídos. Um broker de mensagens não é armazém de eventos (ver [05](./05-quando-usar-limites-e-armadilhas.md)).

## Regras

1. **DEVE** nomear eventos no passado e na linguagem do negócio (`PedidoCancelado`, `AssentosReservados`), validada com especialistas do domínio. Porque: o evento é o vocabulário permanente do sistema e a base de toda projeção e auditoria.
2. **DEVE** modelar a intenção e os dados do fato, não o delta de campos. Porque: eventos centrados em estado reduzem o armazém a um log de mudanças sem significado e impedem projeções novas sobre o histórico.
3. **DEVE** definir um fluxo por limite de consistência (instância de agregado) e verificar invariantes apenas dentro de um fluxo. Porque: a ordem total e o controle de versão só existem por fluxo.
4. **DEVE** manter `evolve` sem validação, sem efeitos colaterais, sem relógio e sem acesso externo. Porque: toda reidratação reexecuta eventos antigos; se `evolve` pode falhar ou produzir efeitos, o histórico deixa de ser reproduzível.
5. **DEVE** manter `decide` determinística: hora atual, valores externos e identificadores gerados entram pelo comando ou pelo estado. Porque: a mesma entrada produz sempre os mesmos eventos, o que torna os testes (dado estado e comando, esperar eventos) triviais e a depuração reprodutível.
6. **DEVE** decidir com o estado reidratado do próprio fluxo, nunca com um modelo de leitura. Porque: o modelo de leitura é eventualmente consistente e a decisão sobre dado atrasado viola invariantes.
7. **DEVE** persistir os eventos antes de publicá-los ou projetá-los, e tratar a publicação como efeito derivado do armazenamento. Porque: o armazenamento é a verdade; publicar antes cria eventos que nunca existiram. A garantia entre armazenamento e publicação está em [sistemas-distribuidos-e-consistencia](../../sistemas-distribuidos-e-consistencia/).
8. **DEVE** gravar no próprio evento os dados externos de que o fato depende (preço praticado, taxa de câmbio usada). Porque: na reidratação e no reprocessamento o valor externo de hoje difere do valor da época.
9. **DEVE** incluir versão no fluxo, posição global, tipo explícito, versão do esquema, correlação e causa no envelope. Porque: sem esses metadados, controle de concorrência, evolução e auditoria não são possíveis depois.
10. **DEVERIA** devolver lista vazia em `decide` quando o comando repetido já foi atendido, e registrar um evento de rejeição apenas se o negócio quiser ver a rejeição no histórico. Porque: evita eventos duplicados em reenvios e mantém o histórico limpo de ruído técnico.
11. **DEVERIA** preferir eventos descritos como diferença ("acrescentou 10") ou com os dados de origem a eventos de valor absoluto ("passou a 110") quando for preciso reverter. Porque: a reversão de uma diferença é o evento oposto; com valor absoluto é preciso guardar o valor anterior.
12. **EVITAR** eventos genéricos de CRUD (`Criado`, `Atualizado`, `Excluído`) e eventos que só informam o estado resultante. Porque: apagam a intenção, que é a razão de existir da técnica.
13. **EVITAR** decisão que lê vários fluxos. Porque: cada fluxo é um limite de consistência; ler dois sem controle comum permite decidir sobre combinações inconsistentes. Processos que cruzam agregados são tema de [12-interacao-entre-servicos-orquestracao-e-coreografia](../12-interacao-entre-servicos-orquestracao-e-coreografia.md).
14. **EVITAR** dependência do tipo de evento em nomes de classe, de módulo ou de pacote. Porque: uma refatoração de código alteraria silenciosamente o nome gravado e quebraria a leitura do histórico.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O evento seria "Atualizado" com lista de campos | Perguntar ao negócio o que aconteceu e dividir em eventos com nome de fato (`EnderecoAlterado` por mudança de casa, `EnderecoCorrigido` por erro de digitação) | Se a distinção realmente não existe, o dado provavelmente não pede event sourcing (ver [05](./05-quando-usar-limites-e-armadilhas.md)) |
| A decisão precisa de dado de outro agregado | Passar o dado como fato no comando, ou coordenar por processo entre agregados | Mover o dado para dentro do limite de consistência, se a invariante exigir consistência imediata |
| O comando pode ser reenviado | Detectar por identificador do comando guardado nos metadados dos eventos, ou fazer `decide` devolver vazio | Aceitar duplicata apenas se o efeito for naturalmente idempotente |
| Evento depende de dado externo mutável | Gravar o valor no evento | Se for volumoso, gravar identificador e versão imutável do dado referenciado |
| Fluxo teria vida muito longa | Modelar ciclos com abertura e fechamento ([02](./02-concorrencia-snapshots-e-fluxos-longos.md)) | Fluxo único, se o ciclo de vida for curto |
| Estado em memória do agregado for caro de reconstruir | Medir primeiro; só então snapshot ou cache ([02](./02-concorrencia-snapshots-e-fluxos-longos.md)) | Reidratar a cada comando |
| Persistência de eventos e consulta arbitrária forem necessárias | Projeção ([03](./03-projecoes-e-modelos-de-leitura.md)) | Nunca consultar o armazém de eventos por conteúdo |

> Nota (posição minoritária): o texto clássico de 2005 coloca a lógica de seleção (qual regra tratar qual evento) no próprio objeto de evento, e vê um processador separado que escolhe por tipo como cheiro de código; a prática atual predominante em linguagens com tipos soma e funções puras prefere `decide` e `evolve` como funções fora do evento, com o evento como dado simples. As duas posições concordam que o evento não deve ser lugar de efeitos nem de leitura externa; adote a forma que seu estilo de código favorece.

## Checklist

**Ao planejar**

- [ ] Cada fluxo corresponde a um limite de consistência com identificador estável.
- [ ] Eventos têm nome no passado, em termos do negócio, validados com especialistas.
- [ ] Cada evento responde "o que aconteceu e por quê", não "o que mudou no campo".
- [ ] Dados externos de que o fato depende estão no evento.
- [ ] Envelope definido: versão do fluxo, posição global, tipo explícito, versão do esquema, correlação, causa, autor e horários.
- [ ] Armazém suporta anexar condicional por versão e leitura por posição global limitada à posição segura ([03](./03-projecoes-e-modelos-de-leitura.md)).
- [ ] Há estimativa de tamanho de fluxo por instância e ciclo de vida (abertura e fechamento) definido.

**Ao revisar**

- [ ] `evolve` não valida, não consulta e não tem efeito colateral.
- [ ] `decide` não lê relógio, armazenamento nem serviços; recebe tudo pelo comando ou estado.
- [ ] Nenhuma decisão usa modelo de leitura como entrada.
- [ ] Nenhum nome de tipo gravado depende de nome de classe.
- [ ] Testes seguem o formato dado eventos, quando comando, então eventos esperados.
- [ ] Nenhum evento é publicado antes de persistido.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Eventos `XAtualizado` com mapa de campos | Reanalisar com o domínio e criar eventos de fato; manter o evento genérico só se o negócio realmente não diferencia |
| Evento guarda só o valor resultante | Guardar a intenção e os dados do fato; derivar o resultado em `evolve` |
| `evolve` lança exceção ou chama serviço | Mover a regra para `decide`; `evolve` apenas registra |
| Comando decidido a partir de uma consulta ao modelo de leitura | Decidir sobre o estado reidratado do fluxo |
| Reexecução do histórico reenvia mensagens ou cobra de novo | Separar projeções (reprodutíveis) de reações a eventos (efeitos que não se repetem em replay) |
| Fluxo único que acumula todo o histórico de uma entidade de longa vida | Modelar ciclos de vida com fechamento ([02](./02-concorrencia-snapshots-e-fluxos-longos.md)) |
| Eventos criados "por precaução" sem uso de negócio | Registrar só fatos com valor de domínio; persistir todo comando e evento em log técnico à parte, se necessário para diagnóstico |
| Tipo de evento renomeado na refatoração e histórico ilegível | Registro explícito de tipos gravados, com testes que leem amostras antigas |

## Exemplo agnóstico

Domínio: reserva de assentos em uma conferência. Pseudocódigo neutro.

```
Estado  = { capacidade: int, reservados: int, cancelada: bool }
EstadoInicial = { capacidade: 0, reservados: 0, cancelada: false }

Eventos:
  ConferenciaAberta{conf_id, capacidade}
  AssentosReservados{conf_id, reserva_id, quantidade, solicitante}
  ReservaCancelada{conf_id, reserva_id, quantidade}

evolve(estado, evento):                       // pura, sem validação
  caso ConferenciaAberta:   estado com capacidade = evento.capacidade
  caso AssentosReservados:  estado com reservados = estado.reservados + evento.quantidade
  caso ReservaCancelada:    estado com reservados = estado.reservados - evento.quantidade

decide(comando, estado):                      // pura, sem relógio nem I/O
  caso ReservarAssentos{reserva_id, quantidade, solicitante}:
    se estado.reservados + quantidade > estado.capacidade:
      devolver Rejeitado("sem assentos suficientes")
    devolver [AssentosReservados{..., reserva_id, quantidade, solicitante}]

carregar(fluxo_id):
  eventos = armazem.ler_fluxo(fluxo_id)                  // em ordem
  estado  = dobrar(evolve, EstadoInicial, eventos)
  devolver (estado, versao = contar(eventos))

tratar(comando):
  (estado, versao) = carregar(comando.conf_id)
  resultado = decide(comando, estado)
  se resultado é Rejeitado: devolver resultado
  se resultado é vazio: devolver Aceito                  // comando repetido, nada a gravar
  armazem.anexar(comando.conf_id, resultado, versao_esperada = versao)   // ver 02
  devolver Aceito
```

Esquema relacional neutro para o armazém:

```sql
CREATE TABLE eventos (
  fluxo_id        VARCHAR(100) NOT NULL,
  versao          INTEGER      NOT NULL,           -- 1, 2, 3... dentro do fluxo
  posicao_global  BIGINT       NOT NULL UNIQUE,    -- crescente; pode aparecer fora de ordem (ver 03)
  tipo            VARCHAR(100) NOT NULL,
  versao_esquema  INTEGER      NOT NULL,
  carga           TEXT         NOT NULL,
  metadados       TEXT         NOT NULL,
  registrado_em   TIMESTAMP    NOT NULL,
  PRIMARY KEY (fluxo_id, versao)                   -- a unicidade implementa a versão esperada
);
```

## Referências

**Livros**

- Dominic Betts, Julián Domínguez, Grigori Melnik, Fernando Simonazzi, Mani Subramanian (Microsoft patterns & practices), *Exploring CQRS and Event Sourcing*, Reference 3 "Introducing Event Sourcing" — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/jj591559(v=pandp.10) — embasa: definição de evento (passado, imutável, intenção de negócio), fluxo por agregado, comparação com persistência por ORM, requisitos mínimos do armazém, persistir antes de publicar.
- Betts et al., *Exploring CQRS and Event Sourcing*, Reference 4 "A CQRS and ES Deep Dive" — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/jj591577(v=pandp.10) — embasa: eventos que capturam intenção, agregado que cria evento em vez de alterar estado, reidratação por reaplicação, comandos orientados a comportamento.

**Artigos/papers**

- Greg Young, *Events as a Storage Mechanism* (CQRS Documents; autoria atribuída pelo livro acima, a página aberta não traz autor) — https://cqrs.wordpress.com/documents/events-as-storage-mechanism/ — embasa: estado derivado por reaplicação, eventos como fatos no passado, armazenamento somente de anexação, partição por identificador de agregado.

**Blogs**

- Martin Fowler, *Event Sourcing* — https://martinfowler.com/eaaDev/EventSourcing.html — embasa: definição, log como registro do sistema, reversão por eventos de diferença, lógica de seleção no evento (nota minoritária), efeitos externos em replay.
- Jérémie Chassaing, *Functional Event Sourcing Decider* — https://thinkbeforecoding.com/post/2021/12/17/functional-event-sourcing-decider — embasa: `decide`, `evolve`, estado inicial, `é terminal`, função pura, rejeição explícita, testabilidade.
- Martin Kleppmann, *Stream processing, Event sourcing, Reactive, CEP… and making sense of it all* — https://martin.kleppmann.com/2015/01/29/stream-processing-event-sourcing-reactive-cep.html — embasa: eventos imutáveis como forma ideal de escrita, estado como agregação derivada do histórico.

**Sites/guias de referência**

- Microsoft Azure Architecture Center, *Event Sourcing pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing — embasa: fluxo por entidade, reidratação, eventos de intenção em vez de estado, separação entre armazenamento e distribuição.
