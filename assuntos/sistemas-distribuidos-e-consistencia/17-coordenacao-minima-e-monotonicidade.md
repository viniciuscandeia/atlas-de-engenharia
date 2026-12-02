---
assunto: sistemas-distribuidos-e-consistencia
topico: coordenacao-minima-e-monotonicidade
resumo: Critérios para decidir, por invariante e por operação, se coordenação é inevitável (teorema CALM, confluência de invariantes) e técnicas para reformular operações de modo que não precisem coordenar.
quando_ler: ao decidir se uma operação replicada ou concorrente precisa de lock, consenso ou transação distribuída; ao projetar uma regra de negócio (unicidade, limite, integridade referencial) sobre dados em mais de um nó; ao revisar um caminho crítico que espera coordenação.
relacionados: [sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos, sistemas-distribuidos-e-consistencia/05-cap-e-pacelc, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, sistemas-distribuidos-e-consistencia/13-commit-atomico-e-transacoes-distribuidas, sistemas-distribuidos-e-consistencia/15-saga, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, sistemas-distribuidos-e-consistencia/19-crdts, sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes, resiliencia-e-tolerancia-a-falhas, banco-de-dados/12-transacoes-e-niveis-de-isolamento]
---
# Evitar coordenação: monotonicidade e confluência de invariantes

## Conceitos

**Coordenação** é toda troca de mensagens que existe só para decidir ordem ou para saber que "já se ouviu tudo": consenso, commit atômico, lock distribuído, barreira global, leitura linearizável. Ela não transporta dados necessários ao cálculo; ela serializa decisões. Seu custo é duplo: latência (pelo menos uma ida e volta entre nós, ou entre regiões, na rota crítica) e disponibilidade (durante partição, quem precisa coordenar com o lado isolado para). Filas de espera também amplificam o efeito: a lentidão de quem espera propaga para quem vem atrás.

**Coordenação incidental versus intrínseca.** Incidental é consequência de uma escolha de implementação (ex.: contador em variável única que exige lock). Intrínseca é propriedade do problema: nenhuma implementação inteligente a elimina. O trabalho deste tópico é separar as duas e empurrar o sistema para o lado incidental-eliminável.

**Monotonicidade.** Um programa P é monotônico se, para entradas S ⊆ T, vale P(S) ⊆ P(T): receber mais informação só acrescenta conclusões, nunca retira. Exemplos: "existe um ciclo de espera entre transações" (ciclo visto com informação parcial continua existindo); união de conjuntos; junção; filtro; projeção; fecho transitivo. Não monotônicos: "não existe caminho até este objeto" (coleta de lixo distribuída), diferença de conjuntos, negação, quantificador universal, contagem comparada a limite ("todos já responderam"), atribuição sobrescrevendo valor, remoção.

**Teorema CALM (Consistência como Lógica Monotônica).** Um programa tem implementação distribuída consistente e livre de coordenação se, e somente se, for monotônico. Contrapositiva operacional: toda parte não monotônica exige coordenação para ser consistente. Equivalência prática: livre de coordenação é o mesmo que disponível sob partição, portanto CALM delimita, dentro do espaço de programas, onde consistência e disponibilidade coexistem (não contradiz CAP; refina). "Consistente" aqui significa **confluência do resultado do programa**: a mesma saída para qualquer ordem e agrupamento das entradas. Não significa recência nem mesma ordem de aplicação nas réplicas; essas garantias de armazenamento ficam fora do critério.

**Confluência e composição.** Uma operação é confluente se o conjunto de saídas independe da ordem e do agrupamento das entradas. Operações confluentes compõem: ligar a saída de uma confluente à entrada de outra mantém a confluência. Programas montados só com blocos confluentes são confluentes por construção.

**Propriedades algébricas que produzem confluência.** Para o estado de uma réplica e a função de combinação (ou aplicação de operação):

- **Comutatividade:** a ordem de duas operações não altera o resultado (a∘b = b∘a).
- **Associatividade:** o agrupamento não altera o resultado ((a∘b)∘c = a∘(b∘c)); permite agregar em lote e em árvore.
- **Idempotência:** aplicar a mesma operação duas vezes equivale a uma (a∘a = a); permite entrega "pelo menos uma vez".
Juntas (apelidadas de "ACID 2.0": associativa, comutativa, idempotente, distribuída) definem consistência por trabalho que acontece pelo menos uma vez, em qualquer lugar e em qualquer ordem. Uma junção de semirreticulado (a∘b = menor limite superior) tem as três por definição; é a base formal dos tipos replicados convergentes (detalhes em [CRDTs](./19-crdts.md)).

**Confluência de invariantes (I-confluence).** Monotonicidade garante determinismo, mas não garante que uma regra de negócio seja preservada; comutatividade tampouco. A condição precisa para regras de aplicação é: um conjunto de transações T é I-confluente em relação a um invariante I se, para quaisquer dois estados alcançáveis a partir de um ancestral comum, cada um obtido por execuções que preservaram I, o **merge** dos dois estados também satisfaz I. Teorema: um sistema globalmente válido executa T com disponibilidade transacional, sem coordenação e convergindo, se e somente se T é I-confluente em relação a I. Regra informal: coordenação só pode ser evitada se toda decisão local de commit é globalmente válida (decisões locais compõem). Se duas decisões locais válidas podem produzir um estado convergido inválido, e a réplica não consegue distinguir isso com informação local, então alguém precisa coordenar para que só uma delas confirme.

**Relação entre os três critérios.**

| Critério | Pergunta | Precisão | Custo de análise |
|---|---|---|---|
| Monotonicidade (CALM) | A saída só cresce com a entrada? | Conservador: não monotônico não implica "precisa coordenar" na prática, só "pode precisar" | Baixo (sintático) |
| Comutatividade | A ordem importa? | Suficiente, nem sempre necessário | Médio |
| I-confluência | O merge preserva o invariante declarado? | Necessário e suficiente, mas só para invariantes declarados | Alto (prova por par invariante x operação) |

**Limite da análise.** I-confluência só protege invariantes que foram especificados completa e corretamente. Invariante omitido vira violação silenciosa. Sem especificação de correção, serialização é a estratégia "ótima" por ser a única segura para qualquer invariante.

**Coordenação tem lugar legítimo.** O objetivo não é zero coordenação, e sim mínima: manter na rota crítica só o que é intrinsecamente não confluente, e deslocar o resto para segundo plano. A alternativa à prevenção é compensar depois ("pedir desculpas") quando o custo de erro é aceito pelo negócio.

## Regras

1. **DEVE** declarar cada invariante de aplicação por escrito (formal ou em prosa precisa) antes de decidir a estratégia de concorrência. Porque: coordenação só pode ser dispensada em relação a um invariante conhecido; sem ele, a única escolha segura é serializar.
2. **DEVE** classificar cada par (invariante, operação) como confluente ou não confluente antes de escolher o mecanismo. Porque: a resposta é por par, não por sistema; a mesma regra pode ser confluente para inserção e não confluente para remoção.
3. **DEVE** tratar como exigindo coordenação, por padrão, todo par não classificado ou desconhecido. Porque: o erro seguro é coordenar de mais, não de menos; classificação incompleta só pode ser relaxada com prova.
4. **DEVE** exigir coordenação (ou reformulação, ou compensação aceita) para: unicidade de valor escolhido pelo cliente, limite inferior com decremento, limite superior com incremento, sequência sem lacunas, exclusão de recurso referenciado por inserções concorrentes, "no máximo um" e "pelo menos um" sob remoção concorrente. Porque: são os casos em que duas decisões locais válidas convergem para estado inválido.
5. **DEVE** gerar unicidade por particionamento do espaço de identificadores (por réplica, por região ou por faixa reservada) em vez de verificar existência global, quando o requisito é "algum valor único" e não "este valor específico". Porque: a atribuição por faixas disjuntas é confluente; verificar existência antes de inserir não é.
6. **DEVE** representar remoções como crescimento: lápide (marca de remoção imutável) ou conjunto de remoções ao lado do conjunto de inserções. Porque: remoção por sobrescrita é não monotônica e depende da ordem; duas coleções que só crescem comutam.
7. **DEVE** tornar cada operação do caminho livre de coordenação idempotente, pela identidade única da operação ou por semântica naturalmente idempotente. Porque: entrega pelo menos uma vez e reprocessamento são a regra; sem idempotência, a comutatividade não basta (ver [exactly-once](./18-ilusao-do-exactly-once.md) e [resiliência](../resiliencia-e-tolerancia-a-falhas/)).
8. **DEVE** modelar estado como acúmulo de fatos imutáveis (eventos, lançamentos, versões) e derivar o valor corrente por função monotônica ou agregação associativa, em vez de sobrescrever campos. Porque: sobrescrita é não monotônica; lançamentos são comutativos e associativos.
9. **DEVE** isolar a parte que exige coordenação em operações pontuais, de baixa frequência ou fora do caminho de interação do usuário (fechamento, confirmação, reclamação de espaço, coleta de lixo lógica). Porque: o benefício vem de tirar coordenação da rota crítica, não de aboli-la.
10. **DEVE** manter escopo mínimo da coordenação: por entidade, por recurso ou por partição, nunca global. Porque: coordenação por chave escala com o número de chaves; coordenação global escala com nada.
11. **DEVERIA** substituir "leitura seguida de escrita condicional" por operação que carrega a intenção (incrementar, adicionar ao conjunto, marcar como visto). Porque: a intenção comuta onde o valor lido não comuta.
12. **DEVERIA** expressar o resultado de uma operação não confluente como convite a decidir em duas fases: aceitar localmente como palpite, confirmar depois com coordenação ou compensar. Porque: separa o que o usuário vê agora do que o negócio garante depois.
13. **DEVERIA** reservar capacidade por partição antes de operar localmente (cotas, bilhetes, fichas de estoque) quando o limite global é rígido. Porque: transforma uma restrição global em várias locais que são verificáveis sem comunicação; a coordenação passa a ocorrer só ao redistribuir cotas.
14. **DEVERIA** acompanhar a violação aceita por compensação com medição (taxa de violações, custo de reparação). Porque: a decisão de "pedir desculpas" é de negócio e só se sustenta com números.
15. **EVITAR** deduzir "confluente" a partir de teste em ambiente único ou de poucos casos. Porque: confluência é propriedade para todas as ordens e agrupamentos; a prova deve ser por argumento (algébrico ou por contradição sobre o merge) ou por verificação sistemática.
16. **EVITAR** validar invariantes não confluentes na camada de aplicação com "verificar e depois gravar" sem isolamento serializável ou restrição aplicada pelo armazenamento. Porque: a verificação concorrente sofre corrida; a restrição só é segura onde é imposta atomicamente (ver [transações e isolamento](../banco-de-dados/12-transacoes-e-niveis-de-isolamento.md)).
17. **EVITAR** usar "última escrita vence" em campo que acumula (saldo, contador, quantidade). Porque: perde atualizações concorrentes mesmo quando cada uma isolada era válida.
18. **EVITAR** considerar monotonicidade suficiente para correção de negócio. Porque: um programa monotônico é determinístico, mas pode deterministicamente violar um limite que ninguém declarou.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Invariante só proíbe valores por registro (não nulo, formato, faixa, lista de valores proibidos) | Verificar localmente; sem coordenação | — |
| Invariante é unicidade e o requisito é "algum valor único" | Particionar o espaço de identificadores por réplica ou faixa; sem coordenação | Se o requisito é "este valor específico" (nome de usuário, chave natural), coordenar (decisor único por chave, consenso por chave) |
| Invariante é unicidade de valor escolhido pelo cliente e colisão é rara e reparável | Aceitar localmente, detectar na convergência, compensar (renomear, mesclar, notificar) | Reservar o valor em decisor único antes de aceitar |
| Invariante é integridade referencial e operações só inserem | Garantir visibilidade causal ou atômica do pai junto ao filho; sem coordenação | — |
| Integridade referencial com remoção concorrente de pai | Remoção em cascata (confluente) ou remoção lógica por lápide com o pai nunca reutilizado | Coordenar remoção e inserção do filho sobre o mesmo pai |
| Contador com limite inferior e só incrementos (ou limite superior e só decrementos) | Sem coordenação: o limite nunca é ameaçado | — |
| Contador com limite inferior e decrementos (estoque, saldo, vagas) | Reservar cotas por partição (direitos de decremento locais) e coordenar só a redistribuição | Coordenar cada decremento; ou aceitar exceder e compensar se o negócio tolerar |
| Sequência densa e sem lacunas (numeração fiscal, ordem estrita) | Coordenar atribuição (decisor único por sequência) | Se lacunas são aceitas: identificadores únicos não sequenciais por faixa, e numeração final em segundo plano |
| Visão derivada (índice, agregado materializado, contagem) deve refletir dados primários | Atualizar de forma atômica e visível junto aos dados; agregado comutativo | — |
| Remoção que precisa liberar recurso de verdade (espaço, identificador) | Lápide imediata e coleta coordenada em segundo plano | Remoção coordenada na rota crítica só se espaço for crítico |
| Operação não é idempotente | Atribuir identidade à operação e lembrar as processadas | Reformular para semântica naturalmente idempotente (definir valor em vez de incrementar, quando a ordem é fornecida) |
| Regra de negócio não confluente e custo de violação é baixo e reparável | Não coordenar; compensar (ver [reserva e reconciliação](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md), [saga](./15-saga.md)) | Coordenar na rota crítica |
| Regra não confluente e violação é irreversível, legal ou financeiramente grave | Coordenar (ver [consenso](./12-consenso-e-maquina-de-estados-replicada.md), [commit atômico](./13-commit-atomico-e-transacoes-distribuidas.md)) | — |
| Todos os nós ficam em uma só região e a coordenação custa pouco | Coordenar a parte não confluente; economia de complexidade | Se há várias regiões ou o requisito é disponibilidade sob partição, ver [consistência entre regiões](./21-consistencia-de-dados-entre-regioes.md) |
| Não se sabe se o invariante é confluente | Tratar como não confluente e coordenar; planejar análise posterior | — |

> Nota (posição minoritária): a análise de I-confluência pressupõe que as réplicas se fundem por uma função de merge conhecida (em geral, união de versões ou tipo com merge definido). Parte da literatura prefere restringir-se à monotonicidade sintática (programas em lógica relacional) por ser verificável por ferramenta, aceitando que é conservadora: há programas semanticamente monotônicos que sintaticamente parecem não ser. A posição dominante na prática de engenharia é combinar as duas: monotonicidade para o desenho de dados e fluxos, I-confluência para decidir caso a caso regras declaradas.

> Nota (posição minoritária): comutatividade pura costuma ser tratada como critério de projeto suficiente, e pode ser, desde que se aceite que não preserva invariantes de limite (contador comutativo não impede saldo negativo). Os dois critérios convivem; I-confluência é o que decide quando o invariante é um limite.

## Checklist

**Ao planejar**

- [ ] Listei todos os invariantes de negócio da funcionalidade (unicidade, limites, integridade referencial, ordem, visões derivadas).
- [ ] Para cada invariante, listei as operações que podem violá-lo (inserir, remover, incrementar, decrementar, atualizar).
- [ ] Classifiquei cada par como confluente, não confluente ou desconhecido (desconhecido tratado como não confluente).
- [ ] Para cada par não confluente, escolhi: coordenar, reformular para confluente, reservar cota, ou compensar, com o custo de erro registrado.
- [ ] Defini o escopo da coordenação (por chave, por partição) e a frequência esperada dela.
- [ ] Conferi se a coordenação está na rota crítica do usuário; se está, avaliei deslocá-la para segundo plano.
- [ ] Defini a identidade única de cada operação e a política de duplicatas.
- [ ] Defini como remoções são representadas (lápide ou conjunto de remoções) e como o espaço é recuperado.
- [ ] Conferi o comportamento sob partição: quais operações continuam disponíveis, quais param.
- [ ] Defini como a divergência é visível (métrica) e quem decide quando a taxa de violação aceita fica alta demais.

**Ao revisar**

- [ ] Cada validação "consulta, depois grava" sobre invariante não confluente roda sob isolamento serializável ou restrição aplicada pelo armazenamento.
- [ ] Nenhum campo acumulativo usa sobrescrita (última escrita vence).
- [ ] Nenhum identificador "único" é gerado por consulta de máximo mais um em ambiente replicado.
- [ ] Remoção não deixa referências pendentes sob inserção concorrente.
- [ ] Operações reexecutadas (retry, replay, duplicata de mensagem) não duplicam efeito.
- [ ] Há teste de reordenação, duplicação e atraso de mensagens, e o estado final é igual.
- [ ] Há teste de concorrência que tenta violar cada invariante não confluente.
- [ ] Toda compensação tem dono, prazo e medição.
- [ ] A coordenação remanescente tem escopo mínimo documentado e orçamento de latência.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Toda escrita passa por um líder único ou por lock global "por segurança" | Classificar invariantes; coordenar só os pares não confluentes; o resto escreve local |
| Verificação de unicidade na aplicação (consulta, depois insere) sob isolamento fraco; registros duplicados aparecem sob carga | Restrição de unicidade aplicada pelo armazenamento sob decisor único, ou atribuição por faixa disjunta |
| Dois nós atribuem "próximo número" lendo o máximo atual; números repetidos após partição | Faixas por réplica; ou decisor único se a sequência precisa ser densa |
| Saldo, estoque ou vagas como campo único sobrescrito; atualizações perdidas | Lançamentos (fatos) somados; para limite, cotas por partição ou reserva coordenada |
| Contador comutativo usado para impedir valor negativo | Reconhecer que comutar não preserva limite; reservar direitos de decremento ou coordenar a decisão de aceitar |
| Remoção que apaga o pai enquanto outro nó insere filho; referência pendente | Remoção em cascata, lápide, ou ordem causal entre inserção do pai e do filho |
| Remoção física imediata replicada por sobrescrita; item "ressuscita" após merge | Lápide mais coleta coordenada em segundo plano |
| Consenso ou commit distribuído para operação que é naturalmente comutativa (adicionar ao conjunto, marcar como lido) | Aplicar local e propagar; coordenação desnecessária |
| Ausência de identidade da operação; retry duplica efeito | Chave de idempotência por operação e registro das processadas |
| Apologia sem medição: "compensamos depois" sem taxa nem dono | Medir violações, definir limite e responsável; se estoura o limite, voltar a coordenar |
| Coordenação sobre o conjunto inteiro de dados (barreira global) quando a regra é por entidade | Reduzir o escopo para a chave ou partição |
| Argumento "é monotônico, logo está correto" para regra com limite | Declarar o invariante e checar I-confluência; monotonicidade só dá determinismo |
| Conclusão "é confluente" baseada em um teste que passou | Prova por par invariante x operação ou verificação sistemática de ordens |

## Exemplo agnóstico

Problema: carrinho de compras replicado em vários nós, com compra (checkout) que reduz estoque de um limite global. Passos: separar o que comuta do que não comuta.

```
-- Estado do carrinho como dois conjuntos que só crescem (confluentes)
adicionados   : conjunto de (id_op, item, qtd)
removidos     : conjunto de id_op

adicionar(item, qtd):
    id_op = novo_id_unico()                  -- idempotência
    adicionados.inserir((id_op, item, qtd))  -- comuta com tudo, inclusive repetido

remover(id_op_alvo):
    removidos.inserir(id_op_alvo)            -- lápide; comuta com adicionar

conteudo():                                  -- função monotônica sobre os dois conjuntos
    return { a in adicionados : a.id_op not in removidos }   -- cuidado: conteudo() lido em um
                                                              -- instante é visão parcial; só vale
                                                              -- como palpite até o fechamento

merge(A, B):
    return (A.adicionados ∪ B.adicionados, A.removidos ∪ B.removidos)  -- assoc, comut, idemp

-- Fechamento do carrinho NÃO comuta com adicionar/remover: precisa saber o que veio antes.
-- Reformulação monotônica: o fechamento carrega o manifesto das operações que o precedem.
fechar(manifesto_ids):
    esperar até que todas as ops em manifesto_ids estejam aplicadas neste nó   -- espera por dados,
    pedido = conteudo()                                                        -- não por consenso

-- Estoque com limite inferior (qtd >= 0): decremento NÃO é I-confluente.
-- Reformulação por cotas: cada nó recebe direito local de decremento.
cota[no]   : inteiro >= 0       -- soma das cotas = estoque disponível (fato coordenado raramente)

reservar(no, qtd):
    se cota[no] >= qtd:
        cota[no] -= qtd                      -- decisão local, sem comunicação; mantém invariante
        devolver OK
    senão:
        devolver ESGOTADO_LOCAL              -- só então: pedir redistribuição (coordenada, em segundo plano)

redistribuir(no_origem, no_destino, qtd):    -- operação coordenada, rara, por produto
    consenso_por_produto { cota[no_origem] -= qtd ; cota[no_destino] += qtd }

-- Alternativa "palpite e desculpa": aceitar o pedido localmente (palpite),
-- confirmar em segundo plano, compensar (cancelar e pedir desculpa) se o estoque acabou.
-- Só quando o negócio aceita o custo de cancelar; medir a taxa.
```

Leitura do exemplo: carrinho (inserção e remoção) é livre de coordenação; fechamento vira espera por dados via manifesto; limite de estoque é o único ponto intrinsecamente não confluente, isolado em redistribuição rara por produto.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 12 (seções sobre aplicar restrições e unicidade, sistemas que evitam coordenação, e as noções de pontualidade e integridade) — (não aberto: citado por conhecimento consolidado) — embasa: a ideia de que uma restrição de unicidade exige decisor único ou consenso, que muitas outras restrições dispensam coordenação, e que pedir desculpas depois é decisão de negócio; confirmado por Bailis et al. (I-confluência) e Helland e Campbell (desculpas) abaixo.

**Artigos/papers**

- Joseph M. Hellerstein e Peter Alvaro, *Keeping CALM: When Distributed Consistency Is Easy* — https://arxiv.org/abs/1901.01930 e https://arxiv.org/pdf/1901.01930 — embasa: definição de monotonicidade, enunciado do teorema CALM, confluência e composição, distinção entre coordenação incidental e intrínseca, equivalência entre livre de coordenação e disponível sob partição, lápides, carrinho e fechamento com manifesto, coleta de lixo distribuída, deslocar coordenação do caminho crítico, compensação.
- Peter Bailis, Alan Fekete, Michael J. Franklin, Ali Ghodsi, Joseph M. Hellerstein e Ion Stoica, *Coordination Avoidance in Database Systems* — https://arxiv.org/pdf/1402.2237 — embasa: definição de I-confluência, teorema de necessidade e suficiência, tabela de classificação (unicidade de valor escolhido, unicidade por faixa, chave estrangeira em inserção e remoção, contadores com limite, visões materializadas), limites da análise e dependência de invariantes bem especificados.
- Peter Bailis, Alan Fekete, Michael J. Franklin, Ali Ghodsi, Joseph M. Hellerstein e Ion Stoica, *Feral Concurrency Control: An Empirical Investigation of Modern Application Integrity* — https://www.bailis.org/papers/feral-sigmod2015.pdf — embasa: distribuição real de invariantes em aplicações (a maioria é de formato e presença, confluente em inserção; unicidade e integridade referencial sob remoção não são) e o risco de validar na aplicação sem isolamento serializável.
- Pat Helland e Dave Campbell, *Building on Quicksand* — https://arxiv.org/pdf/0909.1788 — embasa: ACID 2.0 (associativa, comutativa, idempotente, distribuída), idempotência por identidade da operação, comutatividade de débitos e créditos, memórias, palpites e desculpas, e a observação de que leitura e escrita de armazenamento não comutam enquanto operações de aplicação podem comutar.
- Pat Helland, *Life beyond Distributed Transactions: an Apostate's Opinion* — https://www.ics.uci.edu/~cs223/papers/cidr07p15.pdf — embasa: escopo mínimo de coordenação por entidade (a unidade de trabalho atômica é um item), apoio à regra de isolar a coordenação em escopo estreito.

**Blogs**

- Peter Bailis, *When Does Consistency Require Coordination?* — http://www.bailis.org/blog/when-does-consistency-require-coordination/ — embasa: resumo de I-confluência, contraste com comutatividade e monotonicidade, contador comutativo que não preserva limite, recomendação de checar I-confluência antes de buscar algoritmo livre de coordenação, resultados do benchmark de pedidos sem coordenação.

**Sites/guias de referência**

- Nenhum aberto além dos blogs e artigos acima. Busca por posts de Murat Demirbas sobre CALM não retornou resultado utilizável e o blog não foi aberto.
