---
assunto: "sistemas-distribuidos-e-consistencia"
topico: "consistencia-eventual-na-pratica"
resumo: "Como projetar com convergência assíncrona: o que a consistência eventual garante, como medir a janela de inconsistência, quais mecanismos fazem réplicas convergirem e como o produto lida com leitura defasada."
quando_ler: "ao aceitar replicação assíncrona ou escrita com disponibilidade acima de consistência, ao definir um limite de defasagem aceitável, ao desenhar telas que mostram dado que pode estar velho ou ao decidir quais invariantes exigem coordenação"
relacionados: [sistemas-distribuidos-e-consistencia/05-cap-e-pacelc, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/08-garantias-de-sessao, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/11-protocolos-epidemicos-e-associacao-ao-grupo, sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox, sistemas-distribuidos-e-consistencia/15-saga, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade, sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes, banco-de-dados/INDICE]
---
# Consistência eventual na prática

## Conceitos

**Definição operacional.** Consistência eventual é uma garantia de vivacidade (algo bom acontece um dia), não de segurança (nada ruim acontece nunca). Ela diz: se não houver novas escritas em um item, todas as réplicas acabam retornando o último valor escrito. Duas coisas ficam em aberto e são o que o projetista precisa preencher:

1. **Quando**: a definição não impõe prazo. "Eventualmente" pode ser 5 ms ou 5 dias. Sem medida e sem mecanismo de convergência ativo, a garantia é vazia.
2. **O que se vê antes**: durante a janela, leituras podem retornar valores antigos, valores fora de ordem, valores que desaparecem e voltam, e leituras diferentes em réplicas diferentes. A definição também só cobre o estado de repouso. Ela não promete nada sobre qual valor vence quando há escritas concorrentes (ver [conflitos em replicação](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md)): "convergir" e "convergir para o valor certo" são propriedades distintas.

**Janela de inconsistência.** Intervalo entre a confirmação de uma escrita e o instante a partir do qual todo observador é garantido a ver esse valor. Fatores que a alargam:

- número de réplicas (mais réplicas, mais destinos para propagar; réplicas de leitura em grande número recebem atualização de forma preguiçosa);
- latência de comunicação entre nós, principalmente entre sites ou regiões;
- carga do sistema (propagação disputa recursos com o tráfego);
- configuração de quórum: se tamanho de leitura + tamanho de escrita ≤ número de réplicas, a leitura pode não tocar nenhuma réplica que recebeu a escrita (ver [quóruns](./09-quoruns.md));
- o cronograma do mecanismo de propagação (período de envio de log, validade de cache, intervalo da anti-entropia);
- falhas: nó indisponível, partição de rede, fila de entrega acumulada.

Em operação sem falhas o máximo pode ser estimado a partir das latências. Com falhas, a janela passa a ser dominada pelo tempo de detecção e reparo, que tem cauda longa.

**Medida de defasagem em duas dimensões** (modelo probabilístico de defasagem limitada):

- **k-defasagem**: probabilidade de a leitura retornar uma das últimas k versões. Responde "quão consistente é a consistência eventual". Com quóruns parciais aleatórios, a probabilidade de ler algo mais velho que k versões cai de forma exponencial em k.
- **t-visibilidade**: probabilidade de uma leitura iniciada t unidades de tempo depois de uma escrita confirmada ver essa escrita. Responde "quão eventual é a eventual". Sobrescrever o item reinicia a contagem, então o intervalo entre escritas do mesmo item limita a t-visibilidade da anterior.
- **combinada (k, t)**: ver uma das últimas k versões t depois.

O modelo é uma lente de análise e previsão, não um mecanismo que imponha limite determinístico. Ele decompõe a latência em quatro componentes (envio da escrita, confirmação, leitura, resposta) e estima a janela por simulação com as distribuições reais de latência. Resultados empíricos relevantes para decisão: a cauda das latências de escrita domina o tempo para alta probabilidade de leitura consistente (trocar armazenamento lento por rápido reduziu o tempo para 99,9% de leituras consistentes de ~45 ms para ~2 ms em um ambiente de produção); e configurações eventuais costumam chegar a leituras consistentes em dezenas de milissegundos enquanto ganham latência relevante no percentil 99,9. Ou seja: em operação sadia a janela é curta, mas a cauda e as falhas é que causam os incidentes.

**Mecanismos de convergência.** Três camadas, de mais rápida a mais lenta, cada uma cobrindo a falha da anterior:

| Mecanismo | Quando atua | O que cobre | Custo |
|---|---|---|---|
| Propagação direta da escrita (envio a todas as réplicas na escrita) | Imediato, melhor esforço | Caso comum, sem falhas | Latência de cauda se esperar confirmação |
| Entrega adiada de escrita (nó substituto guarda a escrita com uma dica do destino correto e a entrega quando o destino volta) | Falha **temporária** do destino | Escrita aceita durante indisponibilidade curta | Armazenamento da dica; dicas se perdem se o substituto cair antes de entregar; dependente de pouca troca de membros |
| Reparo na leitura (o coordenador da leitura compara respostas e reescreve as réplicas defasadas) | Oportunista, na leitura | Itens lidos com frequência | Escrita extra no caminho de leitura; **não** cobre itens raramente lidos |
| Anti-entropia (processo em segundo plano compara réplicas e transfere o que falta) | Periódico | Falha **permanente** do destino, dicas perdidas, itens frios | Leitura/hash de dados em lote; atraso pode ser grande; não preserva ordem de escrita |

**Árvore de hash (Merkle) na anti-entropia.** Folhas são hashes de itens individuais; nós internos são hashes dos filhos. Duas réplicas trocam a raiz de cada faixa de chaves que mantêm em comum. Raízes iguais significam faixas idênticas, sem transferência. Raízes diferentes levam a descer comparando filhos até as folhas, identificando exatamente as chaves divergentes. Efeito: tráfego e leituras de disco proporcionais ao tamanho da **diferença**, não ao tamanho do dado. Custo: a árvore precisa ser mantida e recalculada quando as faixas de chaves mudam (entrada ou saída de nós), então um esquema de partição de faixas fixas reduz esse custo.

**Modelo BASE.** Basicamente disponível (falha parcial não derruba tudo: se os usuários estão particionados em cinco bancos, a queda de um afeta 20%), estado mutável (o estado pode mudar sem nova entrada, enquanto a convergência acontece), eventualmente consistente. É o contraponto otimista de ACID, que é pessimista e força consistência ao fim de cada operação. Justificativa quantitativa: disponibilidade de uma operação é o **produto** das disponibilidades dos componentes exigidos. Dois bancos a 99,9% em uma transação distribuída dão ~99,8%, cerca de 43 minutos a mais de indisponibilidade por mês. A técnica central é desacoplar as atualizações: registrar o fato na unidade que o possui, enfileirar a consequência na **mesma transação local** e aplicar a consequência em outro componente, com idempotência (ver [escrita dupla e outbox](./14-escrita-dupla-e-outbox.md)). Atenção: BASE não é uma alternativa geral a ACID; é um conjunto de escolhas para dados em que o negócio aceita atraso, e a escolha de onde relaxar exige o produto na decisão, porque a inconsistência temporal não pode ser escondida do usuário final.

**O que fica fora deste tópico.** Roteamento de leitura para réplicas e atraso de replicação de um banco: [banco-de-dados](../banco-de-dados/INDICE.md). Garantias por sessão (ler o que escrevi, leituras monotônicas): [garantias de sessão](./08-garantias-de-sessao.md). Resolução de escritas concorrentes: [conflitos](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md). Cache: [escalabilidade-e-performance](../escalabilidade-e-performance/). Interface otimista no cliente: [arquitetura-de-clientes](../arquitetura-de-clientes/).

## Regras

1. **DEVE** declarar, por entidade ou fluxo, o limite de defasagem aceito em unidade de tempo e em versões (ex.: "p99 ≤ 2 s, nunca mais que 1 versão atrás para saldo exibido"). Porque: "eventual" sem número não é testável nem monitorável.
2. **DEVE** medir a janela de inconsistência em produção, não só estimá-la. Porque: a estimativa por modelo assume distribuições de latência e ausência de falhas que mudam com carga e incidentes.
3. **DEVE** ter pelo menos dois mecanismos de convergência independentes (um rápido e um de varredura de fundo). Porque: reparo na leitura nunca alcança dados frios e entrega adiada se perde junto com o nó que a guardava.
4. **DEVE** tornar aplicação de mensagens e de atualizações replicadas idempotente e tolerante a reordenação. Porque: propagação em segundo plano reentrega, duplica e reordena; um incremento em linha aplicado duas vezes corrompe o total.
5. **DEVE** registrar a escrita e a mensagem que a propaga na mesma transação local quando houver desacoplamento entre componentes. Porque: sem isso uma falha entre as duas etapas deixa o sistema permanentemente divergente, não eventualmente consistente.
6. **DEVE** fornecer um caminho de leitura forte (coordenada) para operações cujo resultado decide uma ação irreversível. Porque: decidir com leitura defasada transforma a janela em erro de negócio.
7. **DEVE** classificar cada invariante de negócio como "tolera divergência temporária e compensação" ou "exige coordenação" antes de escolher o armazenamento (ver seção Decisões). Porque: invariantes de unicidade, limite e saldo não negativo não sobrevivem à escrita concorrente em réplicas independentes.
8. **DEVE** tornar o estado intermediário nomeado e visível no modelo de dados (ex.: `pendente`, `confirmado`, `falhou`). Porque: estado implícito não pode ser exibido, consultado nem compensado.
9. **DEVERIA** executar anti-entropia com limite de taxa e janela de baixa carga, comparando por hash hierárquico em vez de varredura completa. Porque: a varredura completa compete com tráfego e escala com o volume total, não com a diferença.
10. **DEVERIA** rodar teste de convergência periódico em produção (escrever marcador, ler de todas as réplicas, registrar o tempo até concordância). Porque: é a única medida direta da janela real, incluindo cauda.
11. **DEVERIA** definir como expira e se descarta dica não entregue, com alerta quando ultrapassar o limite. Porque: dica que nunca é entregue vira divergência permanente silenciosa.
12. **DEVERIA** pensar a UX junto com a engenharia: mostrar o resultado da ação do próprio usuário de imediato e rotular dados que podem estar defasados. Porque: o usuário tolera atraso conhecido, não resultado que contradiz a ação que acabou de fazer.
13. **EVITAR** considerar "pior caso = janela média". Porque: a cauda de latência de escrita domina o tempo até alta probabilidade de consistência.
14. **EVITAR** reparo na leitura como único mecanismo. Porque: itens raramente lidos ficam sem réplicas e com durabilidade reduzida.
15. **EVITAR** valor relógio-de-parede como árbitro de "último vence" quando perder uma escrita for inaceitável. Porque: o vencedor depende de relógios dessincronizados e descarta a outra escrita sem aviso.
16. **EVITAR** adotar eventual por reflexo "porque escala". Porque: o custo recai no produto e em todo consumidor do dado, e a maioria das aplicações tem partes que exigem leitura forte.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Atraso de segundos entre ação e visibilidade é aceitável para o negócio e o dado é derivado (contadores, agregados, índices, feeds) | Propague de forma assíncrona e eventual; trate o derivado como cache reconstruível | Mantenha o dado na mesma unidade transacional do fato |
| O invariante é de **unicidade**, **limite** ou **não negativo** (saldo, estoque, nome único) | Coordene (dono único do dado, escrita serializada, ou reserva com confirmação) | Aceite divergência com compensação, se o negócio tolera e há processo de reversão (ver [reserva e reconciliação](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md)) |
| Operação toca dados de duas unidades de dados independentes | Registre o fato na primeira e propague a consequência por mensagem durável e idempotente (ver [outbox](./14-escrita-dupla-e-outbox.md), [saga](./15-saga.md)) | Se atomicidade imediata for indispensável, use [commit atômico](./13-commit-atomico-e-transacoes-distribuidas.md) e aceite o custo de disponibilidade |
| O usuário acabou de escrever e vai reler | Garanta ao menos ler as próprias escritas (ver [garantias de sessão](./08-garantias-de-sessao.md)) | Mostre o resultado local da ação com rótulo de pendência |
| Decisão irreversível depende da leitura (cobrar, liberar acesso, cancelar) | Leitura forte ou verificação condicional no momento da escrita | Reconciliação posterior, se o risco financeiro for limitado |
| Janela medida p99 > limite declarado | Aumente a frequência dos mecanismos de convergência, reduza fan-out de réplicas síncronas, ou eleve o nível de leitura | Revise o limite com o produto; não esconda a violação |
| Itens frios podem divergir sem ninguém ler | Anti-entropia contínua com hash hierárquico | Aceite durabilidade reduzida explicitamente, com monitoramento |
| Membros do cluster mudam com frequência | Faixas de chave estáveis para reduzir recálculo de árvores; entrega adiada com limites de tempo | Prefira anti-entropia a depender de dicas |
| Usuário precisa ver dado que pode estar velho | Exiba com marca de tempo ou rótulo "atualizando" e ofereça releitura | Se o erro custa caro, bloqueie a ação até confirmar |

> Nota (posição minoritária): parte da literatura de sistemas replicados defende que a garantia "eventual" pura é fraca demais para ser uma base de projeto e que o ponto de partida deve ser sempre um modelo mais forte (causal ou de sessão), concedendo menos só onde medido. A posição dominante em engenharia de produto, adotada aqui, é aceitar eventual para dados classificados como tolerantes, mas exigir ao menos garantias de sessão para o dado que o usuário acabou de escrever. Outra nota minoritária: há quem trate anomalias de isolamento fraco e consistência eventual como o mesmo problema (pouca ordem entre concorrentes) e argumente que o caminho é raciocinar sobre invariantes da aplicação, não sobre nomes de anomalia; ver [coordenação mínima](./17-coordenacao-minima-e-monotonicidade.md).

## Checklist

**Ao planejar**

- [ ] Cada dado replicado tem limite de defasagem declarado (tempo e versões) e dono de negócio que o aprovou.
- [ ] Cada invariante foi classificado: tolera divergência com compensação ou exige coordenação.
- [ ] Existe caminho de leitura forte para decisões irreversíveis.
- [ ] Mecanismos de convergência escolhidos: rápido (propagação, entrega adiada, reparo na leitura) e de fundo (anti-entropia).
- [ ] Operações de aplicação de atualizações são idempotentes e independentes de ordem, ou carregam identificador de deduplicação.
- [ ] Fato e mensagem de propagação gravados na mesma transação local.
- [ ] Estados intermediários nomeados no modelo e mapeados para estados de tela.
- [ ] Definido o que o usuário vê durante a janela e o que fazer quando ela é violada.
- [ ] Definidas as métricas: defasagem por réplica, idade da dica mais antiga, volume de divergência encontrado pela anti-entropia, tempo de convergência do marcador.
- [ ] Plano de teste cobre defasagem injetada, partição, reentrega e reordenação.

**Ao revisar**

- [ ] Nenhuma decisão irreversível usa leitura potencialmente defasada sem verificação condicional.
- [ ] Nenhum incremento em linha é aplicado a partir de mensagem sem deduplicação.
- [ ] Reparo na leitura não é o único mecanismo.
- [ ] Dicas e filas têm limite de idade, alerta e destino para o que expira.
- [ ] Anti-entropia tem limite de taxa e não varre dado inteiro quando há hash hierárquico.
- [ ] Mensagens de erro e rótulos de pendência existem e são testados.
- [ ] Os testes não dependem de `sleep` fixo para "esperar convergir".
- [ ] A métrica de janela inclui percentis altos, não só a média.
- [ ] Invariantes de unicidade e limite não dependem de escrita concorrente em réplicas independentes.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Documentação diz "consistência eventual" sem número | Declarar limite em tempo e versões; criar alerta |
| Tela de confirmação lê de réplica logo após a escrita e mostra dado antigo | Mostrar o resultado devolvido pela própria escrita ou garantir leitura das próprias escritas |
| Usuário reenvia o formulário porque "não salvou" | Estado `pendente` visível e botão desabilitado até confirmação |
| Contador diverge para sempre após falha entre inserir o fato e atualizar o agregado | Mensagem na mesma transação do fato; consumidor idempotente; rotina de reconciliação |
| Anti-entropia roda por varredura completa e sobrecarrega o horário de pico | Comparação por árvore de hash, limite de taxa, janela de baixa carga |
| Dados frios com réplicas faltando, descobertos só em recuperação de desastre | Anti-entropia contínua; auditoria de contagem de réplicas |
| Dicas acumulam sem entrega por semanas | Alerta de idade, limite e fallback para anti-entropia |
| Teste de integração com `sleep` de 2 s "para propagar" | Injetar atraso controlado, esperar condição com tempo limite e verificar a janela |
| Estoque ou saldo decrementado em réplicas independentes e fica negativo | Coordenar esse invariante (dono único, reserva) |
| "Último vence" por relógio sobrescreve escrita legítima | Versão causal ou resolução semântica (ver [conflitos](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md)) |
| Média de defasagem baixa, reclamações constantes | Medir p99/p99,9 e por réplica; investigar a cauda |
| Equipe evita eventual e usa coordenação em tudo | Reclassificar dados derivados e tolerantes; relaxar onde o negócio aceita |
| Equipe usa eventual em tudo e produto contorna com atualização manual | Identificar invariantes e fluxos que exigem leitura forte |

## Exemplo agnóstico

Fluxo de pedido com contador derivado, convergência em duas camadas e tela com estado pendente.

```text
-- Esquema neutro
pedido(id, cliente_id, valor, estado)          -- estado: pendente | confirmado | falhou
mensagem_saida(id, tipo, payload, criada_em, entregue)   -- uma por unidade, na MESMA transação do efeito
aplicado(mensagem_id)                          -- chave de deduplicação no consumidor
resumo_cliente(cliente_id, total_gasto, versao)  -- derivado, tolera defasagem

-- Escrita (unidade A)
INICIAR TRANSAÇÃO
  inserir pedido(id=P1, cliente_id=C1, valor=100, estado='pendente')
  inserir mensagem_saida(id=M1, tipo='pedido_criado', payload={P1,C1,100})
CONFIRMAR

-- Entrega (processo separado, em cada unidade; repete até sucesso)
PARA CADA m EM mensagem_saida ONDE entregue = falso:
  publicar(m)               -- pode duplicar; consumidor é idempotente
  marcar m.entregue = verdadeiro   -- só depois da confirmação do canal

-- Consumidor (unidade B), idempotente
AO RECEBER m:
  INICIAR TRANSAÇÃO
    SE existe aplicado(m.id) ENTÃO descartar
    SENÃO
      resumo_cliente.total_gasto += m.valor
      inserir aplicado(m.id)
      inserir mensagem_saida(id=derivado_de(m.id), tipo='pedido_aplicado', payload={P1})
  CONFIRMAR                 -- efeito, deduplicação e confirmação existem juntos ou não existem

-- Confirmação de volta (unidade A), idempotente
AO RECEBER 'pedido_aplicado':
  atualizar pedido definir estado='confirmado' ONDE id=P1 E estado='pendente'

-- Convergência em duas camadas
rápida:   entrega contínua + reentrega com recuo exponencial
de fundo: a cada T minutos, por faixa de clientes:
            h_a = hash_hierárquico(pedidos da faixa, unidade A)
            h_b = hash_hierárquico(contribuições aplicadas, unidade B)
            SE h_a != h_b ENTÃO descer na árvore, listar divergentes,
                                reenfileirar mensagens faltantes
          pedido 'pendente' além do limite COM contribuição aplicada:
                                reenfileirar 'pedido_aplicado'; sem isso o hash confere e ninguém percebe

-- Medição da janela
a cada N segundos:
  t0 = agora; escrever marcador(id=X) na unidade A
  repetir ler marcador de todas as réplicas até todas devolverem X
  registrar histograma(agora - t0); alertar se p99 > limite declarado

-- Tela
mostrar pedido com rótulo conforme estado:
  pendente   -> "Processando" (sem nova submissão possível)
  confirmado -> "Confirmado"
  falhou     -> "Não concluído" + ação de repetir
mostrar resumo_cliente com "atualizado há <idade>" se idade > limite
decisão irreversível (liberar crédito): ler pedido em modo forte e agir com escrita condicional
```

Teste de comportamento dependente de defasagem:

```text
teste "tela mostra pendente enquanto a réplica atrasa"
  injetar atraso de 5 s na propagação para a unidade B
  enviar pedido
  asserir: tela mostra 'Processando'; botão de envio desabilitado
  remover atraso; esperar até estado='confirmado' com tempo limite de 10 s
  asserir: resumo_cliente.total_gasto == 100 exatamente uma vez

teste "reentrega duplicada não altera total"
  entregar M1 três vezes
  asserir: total_gasto == 100

teste "invariante exige coordenação"
  duas escritas concorrentes de estoque em réplicas diferentes
  asserir: estoque nunca < 0 (falha se invariante depender de eventual)
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo de replicação (atraso de replicação, reparo na leitura, anti-entropia) — https://dataintensive.net/ — embasa: escopo e posição do livro (a página oficial foi aberta, mas não traz o texto do capítulo; o conteúdo de reparo na leitura e anti-entropia é confirmado pelo paper de Dynamo e pelo artigo de Vogels abaixo) (não aberto: citado por conhecimento consolidado).

**Artigos/papers**

- Werner Vogels, "Eventually Consistent" — https://www.allthingsdistributed.com/2008/12/eventually_consistent.html — embasa: definição, janela de inconsistência e seus fatores, variantes (causal, leitura das próprias escritas, sessão, monotônica), limite prático da janela frente à próxima carga de página.
- Dan Pritchett, "BASE: An Acid Alternative", ACM Queue, 2008 — https://www.cs.swarthmore.edu/~soni/cs44/f18/BASEvsACID.pdf — embasa: modelo BASE, produto das disponibilidades, desacoplamento por fila persistente na mesma transação, idempotência e deduplicação, envolvimento do produto na escolha do que relaxar.
- DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store", SOSP 2007 — https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf — embasa: entrega adiada de escrita, quórum relaxado, reparo na leitura, anti-entropia com árvores de hash, observação de que versões divergentes são raras em operação e crescem com escritores concorrentes, e não com falhas.
- Peter Bailis et al., "Probabilistically Bounded Staleness for Practical Partial Quorums", VLDB 2012 — http://pbs.cs.berkeley.edu/pbs-vldb2012.pdf (também https://arxiv.org/pdf/1204.6082) — embasa: k-defasagem, t-visibilidade, modelo de decomposição da latência, efeito da cauda de latência de escrita sobre a janela, resultados empíricos.

**Blogs**

- Peter Bailis, "Understanding Weak Isolation Is a Serious Problem" — http://www.bailis.org/blog/understanding-weak-isolation-is-a-serious-problem/ — embasa: anomalias de garantias fracas, dependência da semântica da aplicação, semelhança com consistência eventual e a posição minoritária de raciocinar por invariantes.
- Werner Vogels, All Things Distributed (blog) — mesma publicação acima.

**Sites/guias de referência**

- Jepsen, "Consistency Models" — https://jepsen.io/consistency — embasa: definição de modelo de consistência como propriedade de segurança que delimita históricos legais.
