---
assunto: concorrencia-e-estado
topico: maquinas-de-estado-explicitas
resumo: "Modelar o ciclo de vida de entidades como máquina de estados com tabela de transições única, transição atômica condicionada ao estado atual, tratamento de eventos duplicados ou fora de ordem, histórico e evolução com instâncias em andamento."
quando_ler: "ao projetar uma entidade com campo status ou vários booleanos de situação, ao tratar eventos externos (callbacks, mensagens) que mudam estado, ou ao corrigir transições inválidas e corridas de estado"
relacionados: [concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito, concorrencia-e-estado/02-condicoes-de-corrida, concorrencia-e-estado/09-operacoes-atomicas-e-algoritmos-sem-bloqueio, concorrencia-e-estado/16-antipadroes-e-criterios-de-escolha-em-concorrencia, sistemas-distribuidos-e-consistencia, mensageria-e-processamento-assincrono, design-de-codigo, ciclo-de-vida-dos-dados, arquitetura-e-estilos]
---
# Máquinas de estado explícitas e transições válidas

## Conceitos

**Máquina de estados finita (FSM).** Conjunto finito de estados, um estado inicial, eventos de entrada e uma relação de transição: (estado, evento) → estado seguinte. Em cada instante a entidade está em exatamente um estado. O comportamento diante de um evento depende só do estado atual e do evento (e de guardas), não de um histórico implícito.

**Vocabulário.**

- **Estado**: situação durável e mutuamente exclusiva com as demais (ex.: `rascunho`, `pago`, `cancelado`). Não é "o que aconteceu"; é "em que situação está".
- **Evento**: fato ou comando que pede mudança (`pagamento_confirmado`, `cancelar`). Evento não é estado.
- **Transição**: aresta (origem, evento, destino).
- **Guarda**: condição booleana adicional que pode bloquear uma transição que, pela tabela, seria permitida (ex.: saldo suficiente).
- **Ação**: efeito executado ao transitar (gravar, notificar). Ações com efeito externo devem ser separadas da mudança de estado persistida (ver Regras).
- **Estado terminal**: sem transições de saída. Entidade em estado terminal é imutável quanto ao ciclo de vida.
- **Máquina de Mealy × Moore**: saída associada à transição (Mealy) ou ao estado (Moore). Na prática de negócio, "ação na transição" e "ação ao entrar no estado" são as duas formas; escolha uma convenção por sistema.

**Statecharts (extensão).** Resolvem a explosão de estados de FSMs planas com: **hierarquia** (estado composto contém subestados; transição definida no pai vale para todos os filhos), **regiões paralelas** (subestados ortogonais ativos ao mesmo tempo, cada um uma máquina independente), **histórico** (pseudo-estado que lembra o último subestado ativo), estados finais e guardas.

**Estado implícito.** O problema que a técnica resolve: a situação da entidade está codificada em combinações de booleanos (`pago`, `enviado`, `cancelado`), campos nulos (`data_envio` nulo ou não) e checagens espalhadas em `if`. N booleanos permitem 2^N combinações; só poucas são válidas, e nada impede as inválidas (`cancelado` e `enviado` ao mesmo tempo). A máquina explícita troca isso por um único campo de estado com conjunto fechado de valores e uma tabela que diz quais mudanças existem.

**Estados inválidos irrepresentáveis.** Quando a linguagem permite, cada estado carrega apenas os dados que fazem sentido nele (o estado "pago" tem dados de pagamento; o "rascunho" não). No armazenamento relacional, aproxima-se isso com restrições de integridade que ligam estado a presença de colunas (ver Exemplo). O tratamento por tipos no código é do tópico de design de código: [../design-de-codigo/](../design-de-codigo/).

**Fronteira com outros tópicos.** Este tópico trata do ciclo de vida de uma entidade dentro de um limite transacional. Workflows de longa duração e execução durável ficam em [../mensageria-e-processamento-assincrono/](../mensageria-e-processamento-assincrono/); sagas e máquinas replicadas por consenso em [../sistemas-distribuidos-e-consistencia/](../sistemas-distribuidos-e-consistencia/); event sourcing como estilo em [../arquitetura-e-estilos/](../arquitetura-e-estilos/); política de auditoria e retenção do histórico em [../ciclo-de-vida-dos-dados/](../ciclo-de-vida-dos-dados/). O padrão de projeto State em [../design-de-codigo/](../design-de-codigo/).

### Sinais de que a entidade precisa de máquina explícita
Responde à pergunta "quando modelar": qualquer um destes basta.

1. Existe campo `status`/`situação`, ou dois ou mais booleanos de situação, ou datas nulas que significam "já passou por X".
2. Operações têm pré-condições do tipo "só pode se estiver Y" repetidas em vários pontos do código.
3. Mudanças de situação chegam de mais de um ator (usuário, rotina agendada, callback externo, consumidor de mensagens).
4. O negócio pergunta "como chegou a este estado?" ou "por que não pode cancelar?".
5. Já houve bug de combinação impossível ou de transição aplicada duas vezes.
6. Novos estados são previsíveis (ciclo de vida que vai crescer).

Não vale a pena: entidade com um único ciclo trivial (ativa/inativa) sem pré-condições nem concorrência. Um booleano isolado e honesto é mais simples que uma máquina.

## Regras

1. **DEVE** representar a situação da entidade por um único campo de estado com conjunto fechado e enumerado de valores, nunca por combinação de booleanos ou nulos. Porque: combinações de flags admitem estados impossíveis e escondem o ciclo de vida.
2. **DEVE** definir a tabela de transições como dado declarativo único (origem, evento, destino, guarda opcional) e fazê-la a única porta de mudança de estado. Porque: regras espalhadas divergem; uma tabela é revisável, testável e gerável em diagrama.
3. **DEVE** proibir escrita direta do campo de estado fora da função de transição (visibilidade, módulo único, permissões de escrita, gatilho ou restrição no armazenamento quando viável). Porque: um único caminho de bypass desfaz a garantia da tabela.
4. **DEVE** tratar a tabela como deny by default: par (estado, evento) ausente é transição proibida e é rejeitado com erro explícito contendo estado atual, evento e transições permitidas. Porque: erro claro acelera diagnóstico; aceitar silenciosamente cria estados fantasmas.
5. **DEVE** aplicar a transição de forma atômica e condicionada ao estado lido: `atualizar ... definir estado = destino onde id = X e estado = origem esperada`, e verificar que exatamente uma linha mudou. Porque: sem a condição, duas requisições concorrentes lidas no mesmo estado aplicam transições conflitantes (atualização perdida).
6. **DEVE** distinguir os resultados de uma tentativa de transição: aplicada; repetição idempotente (já está no destino desse evento); ainda não aplicável (evento adiantado); rejeitada em definitivo; perdeu a corrida. Porque: cada um pede resposta diferente ao chamador e à fila de reentrega.
7. **DEVE** tornar eventos externos idempotentes: deduplicar por identificador de evento ou tratar "já no destino" como sucesso sem efeito. Porque: entrega "pelo menos uma vez" duplica eventos por construção.
8. **DEVE** separar, na camada de entrega, a rejeição **definitiva** (estado terminal, ou evento de etapa já ultrapassada), que é não retentável e se confirma com registro, do evento **ainda não aplicável** (a tabela tem caminho do estado atual até uma origem dele), que é reentregue com recuo e teto ou estacionado e reavaliado após a próxima transição. Porque: reentregar um evento que nunca será válido gera laço infinito, e confirmar um adiantado perde o evento e prende a entidade.
9. **DEVE** gravar a mudança de estado e o registro de histórico na mesma transação. Porque: histórico fora da transação diverge do estado após falha.
10. **DEVE** manter ações com efeito externo (e-mail, chamada a terceiros) fora da transação de transição, disparadas depois do commit por mecanismo que sobreviva a falha (registro de intenção na mesma transação, entrega separada). Porque: efeito externo não é revertido por rollback e pode ser executado em tentativa que perde a corrida.
11. **DEVE** declarar explicitamente estados terminais e rejeitar qualquer transição a partir deles. Porque: "cancelado que volta a ativo" é fonte clássica de inconsistência contábil.
12. **DEVE** verificar a máquina por análise estática em teste automatizado: todo estado alcançável do inicial; todo estado não terminal tem ao menos uma saída; todo terminal é intencional; toda transição referencia estados existentes; nenhum estado "sorvedouro" acidental. Porque: estados mortos e inalcançáveis aparecem nas evoluções da tabela e só quebram em produção.
13. **DEVE** versionar a máquina e migrar dados antes ou junto com a mudança de código (ver Decisões sobre evolução). Porque: instâncias persistidas em estados que a nova versão desconhece ficam presas ou lançam erro.
14. **DEVERIA** guardar um contador de versão (ou carimbo monotônico) na entidade, incrementado a cada transição, e usá-lo como condição de escrita quando o evento carrega a versão que o produtor conhecia. Porque: detecta evento calculado sobre estado já ultrapassado, mesmo quando o estado atual coincide por acaso.
15. **DEVERIA** modelar eventos de reentrada por estado de origem (`cancelar` válido a partir de `pago` e `separando`, inválido a partir de `entregue`) em vez de guardas ad hoc em código. Porque: mantém a regra visível na tabela.
16. **DEVERIA** manter a máquina pequena: poucas dezenas de estados e nomes que descrevem situação de negócio, não etapa técnica. Porque: máquina grande indica mistura de responsabilidades (ver estados hierárquicos).
17. **DEVERIA** gerar diagrama e documentação a partir da tabela. Porque: documentação escrita à mão envelhece.
18. **EVITAR** estados "intermediários" para suportar chamadas externas lentas sem modelá-los (`processando` sem timeout nem saída para falha). Porque: entidades ficam presas; todo estado transitório precisa de saída por sucesso, falha e expiração.
19. **EVITAR** usar `else`/`default` genérico ao despachar por estado. Porque: ao adicionar estado novo, o ramo genérico trata errado em silêncio; prefira tratamento exaustivo que falhe na compilação ou no teste.
20. **EVITAR** inferir estado a partir de outros dados em leituras ("se `data_envio` não é nula, está enviado") quando já existe campo de estado. Porque: duas fontes da verdade divergem.
21. **EVITAR** modelar com máquina o que é pipeline linear sem concorrência nem retrocesso, quando um campo de etapa e uma função bastam. Porque: custo sem benefício.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Entidade com dois ou mais booleanos de situação ou datas "já ocorreu" | Substitua por campo de estado único mais tabela de transições; mantenha datas como dados do estado, não como indicador | Se há um só booleano sem pré-condições, mantenha-o |
| Duas requisições podem transitar a mesma entidade | Escrita condicional no estado origem (comparar e trocar) com verificação de linhas afetadas | Se transição exige ler outras entidades, use bloqueio de linha na leitura ou controle otimista por versão ([./11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md](./11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md)) |
| Contenção alta e transição curta | Escrita condicional e repetição limitada do pedido (reler, revalidar, reaplicar) | Se contenção é crônica, serialize por entidade (fila por chave) ([./13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md](./13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md)) |
| Evento chega e a entidade já está no destino desse evento | Sucesso idempotente, sem reexecutar ações, sem nova linha de histórico (ou linha marcada como repetição) | Se destino igual mas dados do evento diferem, registre conflito para análise |
| Evento chega para estado ultrapassado (ex.: "enviado" após "entregue") | Descartar com registro de rejeição e confirmar a mensagem; não reaplicar | Se o evento carrega dado útil que não altera estado (ex.: código de rastreio), grave-o como dado sem transitar |
| Evento chega adiantado (pressupõe transição anterior que não ocorreu) | Escolha uma política única: (a) não confirmar e deixar reentregar, com recuo e teto; (b) estacionar o evento e reavaliar após a próxima transição, com prazo; (c) aplicar transição implícita só se a tabela a declarar | Esgotado o teto ou o prazo, fila de falhas e alerta; nunca aplicar "salto" não declarado na tabela |
| Produtor garante ordem por chave | Processe em ordem e trate violação como defeito, com alerta | Se não garante, use versão/sequência no evento e ordene ou descarte por ela |
| Várias fontes de evento com semânticas diferentes (usuário, terceiro) | Mapeie cada evento externo para evento interno canônico antes da tabela; códigos desconhecidos são registrados e ignorados | Não deixe a tabela depender de vocabulário de terceiros |
| Estados se multiplicam por combinação de dimensões independentes (pagamento × entrega) | Duas máquinas (ou regiões paralelas) com dimensão própria, ligadas por regras de coordenação explícitas | Se a dimensão é só um dado, mantenha um campo comum |
| Várias transições compartilham a mesma regra (ex.: "cancelar" vale em 5 estados) | Estado pai com a transição declarada uma vez (hierarquia) ou conjunto de origens na linha da tabela | Se só dois estados compartilham, repita a linha |
| Precisa retomar o subestado anterior após interrupção (suspensão e retomada) | Registre o subestado em campo próprio (histórico) ou use pseudo-estado de histórico | Se o retorno é sempre ao mesmo ponto, aponte para ele diretamente |
| Estados novos ou renomeados com instâncias persistidas | Expandir e contrair: adicione o novo estado e aceite ambos; migre dados; só então retire o antigo e suas transições | Se a mudança é incompatível, versione a máquina e mantenha a tabela antiga até esvaziar |
| Mudança desloca semântica de um estado existente | Crie estado novo em vez de mudar o significado do antigo | Reuso silencioso de nome quebra relatórios e consumidores |
| Quer provar ausência de estado morto, inalcançável ou beco sem saída | Teste de grafo sobre a tabela (alcançabilidade e saída) a cada mudança | Para protocolos com várias máquinas concorrentes, use verificação de modelo (ver sistemas distribuídos) |
| Transição exige chamada a terceiro | Duas transições com estado intermediário e expiração, ou registro de intenção processado fora da transação | Não segure bloqueio de linha durante chamada externa |

> Nota (posição minoritária): parte dos autores de statecharts defende modelar quase tudo com hierarquia e regiões paralelas desde o início. A posição dominante em sistemas de negócio, adotada aqui, é começar com máquina plana, e introduzir hierarquia ou paralelismo só diante de repetição de regras ou de dimensões independentes visíveis. A própria documentação de statecharts reconhece curva de aprendizado e custo extra em gráficos pequenos.

> Nota (posição minoritária): há quem prefira bloqueio pessimista de linha em toda transição por simplicidade mental. A posição dominante para transições curtas é a escrita condicional no estado esperado, porque não segura bloqueio entre leitura e escrita e falha de forma detectável. O bloqueio é preferível quando a regra precisa ler dados de outras linhas de forma consistente.

> Nota (posição minoritária): alguns tratam a repetição de evento duplicado como erro. A posição dominante, adotada aqui, é tratá-la como sucesso idempotente, porque a entrega de eventos é no mínimo uma vez.

## Checklist

**Ao planejar**

- [ ] Os sinais de necessidade foram confirmados (campo de situação, pré-condições repetidas, múltiplos atores, bugs de combinação).
- [ ] Estados listados em nomes de negócio; cada um mutuamente exclusivo; terminais marcados.
- [ ] Eventos listados separados dos estados; origem de cada evento (usuário, rotina, terceiro) identificada.
- [ ] Tabela de transições escrita como dado (origem, evento, destino, guarda); diagrama gerado dela.
- [ ] Definido o que acontece com par (estado, evento) ausente (rejeição com erro claro) e com repetição (idempotência).
- [ ] Definida a política para evento adiantado, tardio e duplicado, por fonte de evento.
- [ ] Mecanismo de atomicidade escolhido (escrita condicional no estado origem, com verificação de linhas afetadas).
- [ ] Decidido onde vive o histórico e que ele é gravado na mesma transação.
- [ ] Ações externas separadas do commit (registro de intenção).
- [ ] Todo estado transitório tem saída por falha e por expiração.
- [ ] Plano de evolução: como estados novos e removidos convivem com instâncias antigas.

**Ao revisar**

- [ ] Nenhum código escreve o campo de estado fora da função de transição.
- [ ] Nenhum `else`/`default` genérico despacha por estado.
- [ ] Nenhum booleano ou nulo duplica a informação do estado.
- [ ] A atualização testa o estado esperado e o código verifica linhas afetadas igual a 1.
- [ ] Teste de concorrência: duas transições simultâneas do mesmo estado; só uma vence, a outra recebe rejeição clara.
- [ ] Teste de duplicidade e ordem: evento repetido, adiantado e tardio produzem o resultado definido.
- [ ] Teste de grafo: tudo alcançável do inicial; todo não terminal tem saída; terminais intencionais.
- [ ] Rejeição definitiva não provoca reentrega; evento adiantado não é confirmado e perdido, e sua reentrega tem teto.
- [ ] Migração cobre linhas existentes em todos os estados removidos ou renomeados.
- [ ] Histórico registra origem, destino, evento, ator, instante e identificador de correlação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Entidade com `ativo`, `pago`, `enviado`, `cancelado` booleanos | Campo de estado único com enumeração; restrição que impeça combinações |
| Campos nulos usados como marcador de etapa (`data_envio` nula = ainda não enviado) | Estado explícito; datas passam a ser dados do estado, com restrição ligando estado à presença do dado |
| `if (pedido.pago && !pedido.cancelado && ...)` repetido em vários serviços | Tabela de transições e uma função de consulta "pode fazer X no estado S" |
| Atualização `definir estado = novo onde id = X` sem condição no estado | Acrescentar `e estado = origem` e checar linhas afetadas |
| Ler estado, validar em memória, gravar depois sem proteção | Escrita condicional ou controle otimista por versão |
| Estado terminal que aceita transição ("reabrir" cancelado por atalho) | Criar nova entidade ou novo estado declarado na tabela com regras próprias |
| Consumidor falha com erro 5xx em evento que nunca será válido e a fila reentrega para sempre | Classificar como rejeição definitiva, registrar e confirmar |
| Evento adiantado é confirmado e descartado; entidade presa à espera de um evento que já chegou | Tratar como ainda não aplicável: reentrega com recuo e teto, ou estacionar e reavaliar |
| Evento duplicado executa a ação duas vezes (dois e-mails, dois estornos) | Idempotência por identificador de evento ou por estado destino já alcançado |
| Evento tardio sobrescreve estado mais avançado | Ordenação por versão/sequência ou grafo sem arestas para trás; descartar tardios |
| Estado `processando` sem timeout, entidades presas por dias | Expiração com transição para `falhou` ou `pendente`, mais rotina de recuperação |
| Tabela de transições duplicada no front, no back e em relatórios | Fonte única; os outros consomem a consulta "transições permitidas" |
| Despacho por `switch` com `default` que ignora | Despacho exaustivo; teste que falha ao incluir estado novo |
| Remover estado do código sem migrar linhas | Expandir, migrar, contrair; verificar contagem por estado antes de remover |
| Estados que explodem por combinação (`pago_enviado_pendente_devolucao`) | Máquinas ou regiões independentes por dimensão |
| Máquina enorme com estados técnicos (`passo_7_concluido`) | Separar processo orquestrado (outro tópico) da situação de negócio da entidade |
| Histórico reconstruído a partir da linha atual | Tabela de histórico append-only gravada na transição |

## Exemplo agnóstico

### 1. Tabela de transições como dado

```
estados:   rascunho, enviado, pago, separando, entregue, cancelado, devolvido
iniciais:  rascunho
terminais: cancelado, devolvido

transicoes (origem, evento, destino, guarda):
  rascunho   , enviar              , enviado   , itens_nao_vazios
  enviado    , pagamento_confirmado, pago      , valor_pago == valor_total
  enviado    , cancelar            , cancelado , -
  pago       , iniciar_separacao   , separando , -
  pago       , cancelar            , cancelado , -        # estorno é ação da transição
  separando  , entregar            , entregue  , -
  entregue   , devolver            , devolvido , dentro_do_prazo

dados gravados com o estado de destino:
  pago      : pago_em = instante do evento
  entregue  : entregue_em = instante do evento
  cancelado : pago_em = nulo
```

Verificação estática (roda em teste a cada mudança da tabela):

```
funcao verificar(tabela):
  alcancaveis = busca_em_largura(a partir de iniciais, usando tabela)
  erro se (estados - alcancaveis) nao vazio             # estado inalcançável
  para cada s em estados:
    se s nao em terminais e saidas(s) vazio: erro       # beco sem saída acidental
    se s em terminais e saidas(s) nao vazio: erro       # terminal com saída
  erro se algum destino ou origem nao esta em estados
  erro se existem duas linhas com mesma (origem, evento) e guardas nao exclusivas
```

### 2. Função única de transição (esquema neutro)

```
funcao transitar(id, evento, id_evento, versao_conhecida?):
  inicio transacao
    linha = ler(entidade, id)                     # estado e versao atuais
    se existe(historico, id_evento):              # deduplicação por evento
       retornar REPETICAO
    regra = tabela[(linha.estado, evento)]
    se regra ausente:
       se linha.estado em destinos(tabela, evento):   # mesmo fato com outro identificador
          registrar_divergencia_se_dados_diferem(id, evento)
          retornar REPETICAO
       se existe_caminho(tabela, linha.estado, origens(tabela, evento)):
          retornar AINDA_NAO_APLICAVEL                # adiantado: reentregar com teto ou estacionar
       registrar_rejeicao(id, evento, linha.estado)
       retornar REJEITADA_DEFINITIVA(estado_atual = linha.estado,
                                     permitidos = eventos_validos(linha.estado))
    se regra.guarda existe e nao avaliar(regra.guarda, linha):
       registrar_rejeicao(id, evento, linha.estado)
       retornar REJEITADA_DEFINITIVA(motivo = "guarda")
    afetadas = executar:
       UPDATE entidade
          SET estado = :destino, versao = versao + 1,
              <dados do estado de destino>            # ex.: pago_em = :instante
        WHERE id = :id AND estado = :origem AND versao = :versao_lida
    se afetadas != 1:
       reverter; retornar PERDEU_CORRIDA            # chamador relê e decide
    INSERT INTO historico (id_evento, entidade_id, de, para, evento,
                           ator, ocorrido_em, correlacao)
    INSERT INTO intencoes_externas (entidade_id, acao, chave_idempotencia)
  fim transacao   # commit; entrega das intenções ocorre depois
  retornar APLICADA
```

Pontos de leitura: a condição `estado = :origem` é a garantia contra transições conflitantes; a deduplicação por `id_evento` (com restrição de unicidade no histórico) cobre corrida entre duas entregas do mesmo evento; `PERDEU_CORRIDA` leva a uma repetição limitada (reler, reavaliar a tabela, tentar de novo) e, se o estado novo já é o destino, o resultado vira REPETICAO. Para comando síncrono de usuário, `AINDA_NAO_APLICAVEL` vira erro com os eventos permitidos, sem reentrega. Em máquina com ciclos, um evento tardio também pode ter caminho até a origem; aí a distinção exige versão ou sequência no evento, e o teto de reentrega limita o erro.

### 3. Restrições de esquema que aproximam "estados ilegais irrepresentáveis"

```
CREATE TABLE pedido (
  id           ... PRIMARY KEY,
  estado       ... NOT NULL CHECK (estado IN ('rascunho','enviado','pago',
                   'separando','entregue','cancelado','devolvido')),
  versao       integer NOT NULL DEFAULT 0,
  pago_em      timestamp NULL,
  entregue_em  timestamp NULL,
  CHECK ( (estado IN ('pago','separando','entregue','devolvido')) = (pago_em IS NOT NULL) ),
  CHECK ( (estado IN ('entregue','devolvido')) = (entregue_em IS NOT NULL) )
);
CREATE TABLE historico_pedido (
  id_evento    ... PRIMARY KEY,           -- unicidade: deduplicação
  pedido_id    ... NOT NULL, de_estado ..., para_estado ..., evento ...,
  ator ..., ocorrido_em timestamp NOT NULL, correlacao ...
);
```

Observação: a restrição `devolvido` exigindo `pago_em` assume que só pedido pago pode ser devolvido; ajuste conforme a tabela. Cancelado não aparece em `pago_em` porque cancelar após pagar exige estorno modelado como ação, e o dado de pagamento permanece no histórico, não na linha.

### 4. Evento fora de ordem

```
estado atual: entregue
chega:        evento "iniciar_separacao" (atrasado)
tabela:       (entregue, iniciar_separacao) ausente
resultado:    REJEITADA_DEFINITIVA(permitidos = [devolver]); registrado; mensagem confirmada.
              Dado útil do evento (ex.: instante) gravado como dado, sem transitar.

estado atual: rascunho
chega:        evento "pagamento_confirmado" (adiantado: "enviar" ainda não foi processado)
tabela:       (rascunho, pagamento_confirmado) ausente, mas rascunho -> enviado leva à origem
resultado:    AINDA_NAO_APLICAVEL; mensagem não confirmada, reentregue com recuo.
              Depois de "enviar", a reentrega aplica enviado -> pago.
              Esgotado o teto: fila de falhas e alerta.
```

### 5. Evolução sem derrubar instâncias

```
v1: ... enviado -> pago ...
v2: insere "em_analise" entre enviado e pago

passo 1: código v2 aceita estados {enviado, em_analise, pago}; tabela v2 contém
         enviado->em_analise e em_analise->pago E ainda enviado->pago (compatibilidade).
passo 2: migração marca instâncias antigas conforme regra definida (ou as deixa).
passo 3: quando nenhuma instância depende do atalho antigo, remover enviado->pago.
```

Para remover um estado: bloquear novas entradas, drenar ou migrar as instâncias, confirmar contagem zero, só então retirar o estado e as arestas.

## Referências

**Livros**

- Miro Samek, *Practical UML Statecharts in C/C++, 2nd Edition* (cap. 2, "A Crash Course in UML State Machines"; cap. 5, padrões de estado) — https://oreilly.com/library/view/practical-uml-statecharts/9780750687065 — (não aberto: citado por conhecimento consolidado; página de índice listada em busca, texto não acessado; o conteúdo conceitual sobre hierarquia, regiões e execução até a conclusão foi confirmado por outras fontes abertas) — embasa: hierarquia de estados, regiões ortogonais, execução até a conclusão por evento.
- Scott Wlaschin, *Domain Modeling Made Functional* — https://www.google.com/books/feeds/volumes?q=isbn:9781680502541 (apenas descrição bibliográfica aberta; cap. sobre modelagem de estados como tipos) — embasa: estados como tipos distintos que carregam só os dados pertinentes; a mesma ideia confirmada em texto aberto do autor, listado em Blogs.

**Artigos/papers**

- David Harel, "Statecharts: A Visual Formalism for Complex Systems" (1987) — (não aberto: tentativa de acesso falhou; citado por conhecimento consolidado) — embasa: explosão de estados em FSMs planas, hierarquia, ortogonalidade, histórico; confirmado de forma resumida por statecharts.dev e pela especificação do W3C, listadas em Sites.

**Blogs**

- Scott Wlaschin, "Designing with types: Making illegal states unrepresentable" — https://fsharpforfunandprofit.com/posts/designing-with-types-making-illegal-states-unrepresentable/ — embasa: cada caso válido como uma alternativa de união; a combinação inválida não existe; mudança de regra gera erro de compilação nos pontos afetados.
- Scott Wlaschin, "Designing with types: Representing states" — https://fsharpforfunandprofit.com/posts/designing-with-types-representing-states/ — embasa: estados com dados próprios, funções de evento que recebem e devolvem a máquina inteira, despacho exaustivo contra `else` genérico, ressalva de uso (estados exclusivos, eventos externos, regras estáveis).
- Hillel Wayne, "Composing TLA+ Specifications with State Machines" — https://hillelwayne.com/post/composing-tla/ — embasa: máquina descrita só por transições válidas, estado terminal como término esperado (e não deadlock), liveness com justiça (progresso até o final), composição de máquinas.
- Interview/LLD "Order Tracking Low-Level Design: State Machine, Carrier Webhooks, and Split Shipments" — https://www.techinterview.org/post/3233468384/lld-order-tracking/ — embasa: mapa de transições válidas, rejeição de transição inválida, idempotência por estado já alcançado, não retentar evento impossível, tabela de histórico por transição; ressalva da própria fonte: atualizações em duas tabelas não atômicas (evitar).

**Sites/guias de referência**

- statecharts.dev — https://statecharts.dev/ — embasa: definições de hierarquia, estados paralelos, guardas, ações, histórico; custo e curva de aprendizado em gráficos pequenos; estados implícitos escondidos no código.
- W3C, State Chart XML (SCXML) — https://www.w3.org/TR/scxml/ — embasa: estados compostos, paralelos, finais e de histórico; transição com evento, guarda e alvo; guarda com erro conta como falso; evento sem transição correspondente é descartado; prioridade de conflito por profundidade e ordem; semântica de micropasso/macropasso.
