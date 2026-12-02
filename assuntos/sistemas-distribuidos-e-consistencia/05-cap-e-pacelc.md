---
assunto: sistemas-distribuidos-e-consistencia
topico: cap-e-pacelc
resumo: Enunciado exato do CAP, seus equívocos, a extensão PACELC (latência versus consistência sem partição) e como decidir por operação o comportamento durante e após a partição.
quando_ler: ao escolher entre recusar, atrasar ou aceitar escritas replicadas; ao ouvir "esse sistema é CP/AP"; ao projetar modo degradado e reconciliação pós-partição.
relacionados: [sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/15-saga, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade, sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes, resiliencia-e-tolerancia-a-falhas]
---
# CAP e PACELC

## Conceitos

**Enunciado do teorema CAP.** Em um modelo assíncrono de rede (mensagens podem ser atrasadas ou perdidas sem limite), é impossível implementar um registrador de leitura e escrita que seja ao mesmo tempo linearizável e totalmente disponível se a rede puder particionar. Em outras palavras: durante uma partição, é preciso abrir mão de linearizabilidade ou de disponibilidade total. Sem partição, nada no teorema impede ter as duas.

**Definições formais (as do teorema, não as do uso coloquial).**

| Letra | Definição formal | Diferença do uso coloquial |
|---|---|---|
| C | Linearizabilidade: toda operação parece ocorrer atomicamente, em alguma ordem consistente com a ordem em tempo real. Se a operação B começa depois que A terminou, B enxerga o estado de A ou um mais novo. | Não é o "C" de ACID (invariantes). Não é "consistência eventual". Não é isolamento serializável. |
| A | Toda requisição recebida por **qualquer nó não falho** recebe uma resposta que não seja erro, em tempo finito. | Não basta "algum nó responde". Não basta "o serviço está no ar para a maioria dos clientes". |
| P | A rede pode atrasar ou descartar mensagens arbitrariamente entre nós. | Partição é propriedade do ambiente, não uma escolha de projeto. Em rede real não existe a opção "sem P". |

**Escopo estreito do modelo.** O teorema trata de um único registrador. Ele não cobre transações multiobjeto, falhas de nó (queda, disco cheio, defeito de software), nem **latência**: um sistema "disponível" no sentido do teorema pode responder muito lentamente. A única falha modelada é a partição de rede.

**Consequência prática.** Brewer observa que o CAP proíbe apenas uma parte pequena do espaço de projeto: consistência perfeita e disponibilidade perfeita **durante** uma partição, que é rara. Consistência e disponibilidade são grandezas contínuas, não bits. A escolha pode variar por subsistema, operação, dado, usuário e momento.

**Partição como limite de tempo.** Na prática, partição é detectada por timeout: "a resposta não chegou em T". Insistir em esperar indefinidamente é escolher consistência sobre disponibilidade; encurtar T faz o sistema entrar em modo de partição mais vezes, inclusive quando a rede só está lenta. Portanto latência e partição são a mesma decisão vista de ângulos diferentes. A detecção é local: nós podem discordar sobre se há partição.

**Por que CP/AP por sistema inteiro engana.**

- Um mesmo sistema tem operações com garantias diferentes: leituras que podem ser servidas por réplica local sem ser linearizáveis, escritas que exigem maioria, leituras "com sincronização" que são linearizáveis.
- A garantia depende de configuração (tamanho de quórum, nível de leitura, modo de réplica), não do produto.
- Replicação com líder único e leitura assíncrona não é nem linearizável nem disponível no sentido formal; isolamento por snapshot é deliberadamente não linearizável. Nenhum se encaixa na grade CP/AP.
- Dois bits não capturam tolerância a falhas, latência, modelo de programação e operabilidade. Dois sistemas rotulados "AP" podem ter garantias muito distintas (um com ordem total de escritas na minoria somente-leitura, outro com conflitos concorrentes irrestritos).
- Quando se redefine "consistência" ou "disponibilidade" para caber no rótulo, o teorema deixa de se aplicar e a citação perde valor.

**Equívocos comuns.**

1. "Escolha 2 de 3." Falso: P não é opcional; a escolha real é C versus A **apenas durante** a partição.
2. "CA existe." Um sistema "CA" simplesmente perde disponibilidade quando a partição ocorre, como um CP. Na prática: sistemas que sacrificam C para ter A, e os demais.
3. "Consistência eventual é sempre mais disponível." Só parcialmente verdadeiro; depende das definições e das operações (por exemplo, quóruns estritos falham na minoria; quóruns frouxos preservam escrita mas destroem linearizabilidade).
4. "CAP explica por que bancos NoSQL relaxam consistência." Normalmente o motivo cotidiano é **latência**, que o CAP não modela.
5. "Disponível" significa "rápido". Não: o teorema ignora tempo de resposta.
6. "C do CAP é o C de ACID." Não; ACID-C é preservação de invariantes da aplicação.

**PACELC (Abadi).** Se há partição (P), escolha entre disponibilidade (A) e consistência (C); senão (E, *else*), escolha entre latência (L) e consistência (C). A segunda metade é o trade-off de todo dia, porque partições são raras e réplicas são usadas o tempo todo.

**Origem do trade-off L/C.** Manter réplicas consistentes por rede de longa distância exige pelo menos uma mensagem de rede no caminho crítico da escrita (ou da leitura). Isso custa dezenas a centenas de milissegundos. Para reduzir latência, a replicação precisa ser assíncrona, e replicação assíncrona reduz consistência por definição. Resultado formal relacionado: para obter linearizabilidade, o tempo de resposta de leituras e escritas é, no mínimo, proporcional à incerteza dos atrasos da rede. Modelos mais fracos podem ser muito mais rápidos.

**Quatro classificações PACELC** (usadas como rótulo de **configuração/operação**, não de produto):

| Classe | Em partição | Sem partição | Exemplo de política |
|---|---|---|---|
| PA/EL | Mantém disponibilidade, aceita divergência | Prioriza latência, replica assíncrono | Carrinho, feed, contadores aproximados |
| PC/EC | Recusa operações para preservar consistência | Paga latência para manter consistência | Saldo, estoque crítico, locks |
| PC/EL | Recusa quando o dono do dado está inalcançável | Replica assíncrono em operação normal | Dado com dono único (mestre por item) e réplicas atrasadas para leitura |
| PA/EC | Aceita divergência na partição | Consistência forte sem partição | Raro; a divergência aceita só em modo degradado |

**Heurística de retardo (delay-sensitivity).** Alternativa à grade C/A: perguntar "quanto a latência desta operação cresce se o atraso de rede crescer?". Operações cuja latência é insensível ao atraso de rede (servidas localmente) toleram partição; operações cuja latência acompanha o atraso (precisam de maioria ou do líder) degradam ou param.

**Comportamento durante e após a partição (ciclo de Brewer).** (1) detectar a partição; (2) entrar em modo de partição: limitar algumas operações e **registrar informação extra** sobre o que foi feito; (3) na cura, restaurar consistência e **compensar** erros cometidos.

## Regras

1. **DEVE** usar a definição formal ao falar de CAP (linearizabilidade, disponibilidade em qualquer nó não falho, rede assíncrona com perdas). Porque: com definições frouxas o teorema não se aplica e o argumento de projeto fica inválido.
2. **DEVE** decidir C versus A **por operação e por invariante**, não por sistema. Porque: a mesma aplicação tem operações que toleram divergência e outras que não.
3. **DEVE** definir, para cada operação com invariante, uma política explícita para o caso de partição: recusar, atrasar (registrar intenção e executar depois) ou aceitar com risco e reparar depois. Porque: o comportamento implícito é decidido por timeouts aleatórios e se torna acidente.
4. **DEVE** escrever o orçamento de risco de qualquer operação aceita durante a partição (limite de valor, limite de quantidade, janela de tempo). Porque: sem limite, o dano potencial é ilimitado e a compensação inviável.
5. **DEVE** registrar, no modo de partição, o histórico necessário à reconciliação (operações aceitas, versão ou ordem causal, efeitos externos visíveis). Porque: recuperar erro externalizado exige saber o que foi visível.
6. **DEVE** projetar a cura da partição: detecção da volta, reexecução ou mesclagem determinística, e compensação de invariantes violados. Porque: aceitar escrita sem plano de convergência produz divergência permanente.
7. **DEVE** tratar ações externalizadas (cobrança, e-mail, entrega) como atrasáveis: registrar a intenção e executar quando houver consistência. Porque: não há como desfazer o que o mundo exterior já viu, só compensar.
8. **DEVE** escolher timeouts de detecção como decisão de projeto, medindo o atraso real de rede. Porque: o timeout é o que define quando "lento" vira "partição".
9. **DEVERIA** raciocinar com PACELC em duas camadas: política na partição e política no caso normal (latência versus consistência), cada uma por operação. Porque: o custo diário é de latência, e ignorá-lo leva a pagar consistência forte onde ela não é necessária ou a perdê-la onde é.
10. **DEVERIA** preferir operações comutativas, monotônicas ou mesclagem automática para o que for aceito em partição (ver [coordenação mínima](./17-coordenacao-minima-e-monotonicidade.md)). Porque: elas convergem sem coordenação e sem perder escritas.
11. **DEVERIA** reservar coordenação forte (maioria, líder, lock) para os poucos invariantes que não toleram violação transitória (ver [reserva e invariantes](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md)). Porque: coordenação custa latência e disponibilidade em toda operação.
12. **DEVERIA** expor ao chamador, por operação, qual garantia foi obtida (lido da réplica local, confirmado por maioria, pendente). Porque: o cliente precisa saber se a resposta é definitiva.
13. **EVITAR** rotular produtos ou sistemas como "CP" ou "AP" em documentos de projeto. Porque: o rótulo esconde configuração, operação e latência.
14. **EVITAR** afirmar "disponibilidade total" sem testar partição real ou simulada. Porque: a maioria dos sistemas chamados de altamente disponíveis não atende a definição formal.
15. **EVITAR** compensar por escolha ingênua de "última escrita vence" em dados que o usuário considera importantes. Porque: descarta escritas silenciosamente (ver [conflitos](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md)).
16. **EVITAR** confundir o C do CAP com invariantes de domínio. Porque: um sistema linearizável ainda pode violar regras de negócio em transações multiobjeto.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A operação protege invariante que não pode ser violada nem transitoriamente (saldo negativo, estoque zero real) | Durante partição: recusar na minoria; exigir maioria ou dono do dado (comportamento "consistente") | Se aceitar risco, definir limite e compensação |
| Violação do invariante é reparável por compensação barata (estorno, taxa, reposição) | Aceitar com limite de risco (teto por operação, por usuário, por janela) e compensar na cura | Recusar |
| A operação tem efeito externo irreversível (cobrança, envio, notificação) | Atrasar: gravar intenção durável e executar após consolidação | Se for obrigatório executar já, exigir maioria antes |
| A operação é comutativa/monotônica (somar contador, adicionar a conjunto, marcar flag) | Aceitar localmente e mesclar na cura | Usar coordenação |
| A leitura tolera dado levemente defasado | Servir de réplica local (baixa latência, sem pagar L/C) e informar a idade | Ler do líder ou por quórum |
| A leitura precisa refletir a última escrita confirmada (confirmação de pagamento ao usuário que acabou de pagar) | Ler do dono do dado ou por quórum; ou garantias de sessão (ver [garantias de sessão](./08-garantias-de-sessao.md)) | Aceitar defasagem e comunicar |
| O caminho crítico cruza regiões e a latência importa | Replicar de forma assíncrona e aceitar janela de divergência (EL) | Replicar de forma síncrona e pagar o RTT (EC) |
| Partição é provável e prolongada (clientes offline, borda) | Projetar o fluxo de reconciliação como primeira classe (ver [sincronização offline](./20-sincronizacao-offline-e-local-first.md)) | Tratar como exceção rara com modo somente-leitura |
| Dado tem um dono natural (por usuário, por conta, por região) | Atribuir um líder por item e recusar escrita fora dele na partição | Replicação multilíder com resolução de conflitos |
| Operação precisa de ordem total entre nós | Consenso (ver [consenso](./12-consenso-e-maquina-de-estados-replicada.md)); aceitar indisponibilidade na minoria | Ordem causal ou parcial, se bastar |

> Nota (posição minoritária): Há quem proponha abandonar o CAP e usar só a análise de sensibilidade ao atraso (delay-sensitivity), por julgar as definições do CAP ambíguas e o resultado de pouca utilidade prática. A posição dominante em engenharia é manter o CAP como limite teórico estreito, evitar os rótulos CP/AP e complementar com PACELC e análise por operação, como aqui.

> Nota (posição minoritária): Um autor defende que a distinção entre "CA" e "CP" é irrelevante, pois ambos perdem disponibilidade na partição. A maioria mantém a classificação CP/AP só para fins didáticos; este tópico adota a regra de não rotular sistemas.

Para o catálogo de modelos entre linearizável e eventual, veja [modelos de consistência](./06-modelos-de-consistencia.md). Para arquitetura multirregião e failover, veja o assunto [resiliência](../resiliencia-e-tolerancia-a-falhas/) e [consistência entre regiões](./21-consistencia-de-dados-entre-regioes.md).

## Checklist

**Ao planejar**

- [ ] Listei as operações do sistema e, para cada uma, o invariante que ela protege.
- [ ] Para cada operação, escolhi e registrei a política na partição: recusar, atrasar ou aceitar com risco.
- [ ] Para cada operação aceita com risco, defini teto de dano e mecanismo de compensação.
- [ ] Para cada leitura, decidi entre réplica local (latência) e leitura forte (consistência), e a idade máxima tolerada.
- [ ] Defini o timeout que caracteriza partição e como nós detectam e anunciam o modo de partição.
- [ ] Identifiquei ações externas irreversíveis e garanti que são atrasáveis.
- [ ] Defini o que é registrado no modo de partição para permitir reconciliação.
- [ ] Defini quem é dono de cada dado e o que acontece quando o dono está inalcançável.
- [ ] Defini o comportamento de cura: detecção, mesclagem determinística, compensação, intervenção humana.
- [ ] Defini como exibir ao usuário o estado "pendente" ou "degradado".

**Ao revisar**

- [ ] Nenhum documento rotula o sistema inteiro como CP ou AP; os rótulos estão por operação.
- [ ] As definições de consistência e disponibilidade usadas coincidem com as formais, ou o texto diz explicitamente que não.
- [ ] Existe teste de partição (injeção de falha de rede) cobrindo cada política.
- [ ] A reconciliação foi exercitada com escritas concorrentes reais, não só com um caso feliz.
- [ ] Os limites de risco são aplicados no servidor, não só no cliente.
- [ ] O trade-off de latência sem partição foi medido (latência por operação com e sem coordenação).
- [ ] A compensação é idempotente e auditável.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Nosso banco é CP" / "o serviço é AP" como justificativa de projeto | Substituir por tabela operação → política na partição → política sem partição |
| Dizer "escolhemos CA" | Reconhecer que partição ocorre; declarar o que acontece nela |
| Todas as operações exigem maioria, inclusive leituras triviais | Classificar leituras e servir localmente as que toleram defasagem |
| Todas as operações aceitas localmente, inclusive saldo e estoque | Isolar os invariantes críticos e protegê-los com coordenação ou reserva |
| Timeout infinito ou muito alto "para garantir consistência" | Definir timeout deliberado e política ao expirar; a espera infinita já é a escolha de C sobre A |
| Retry cego durante partição, duplicando efeitos | Idempotência, chaves de deduplicação e registro de intenção |
| Escrita aceita na minoria sem registrar o que foi aceito | Registrar histórico (versão, causalidade, efeitos externos) para reconciliar |
| Reconciliação por "última escrita vence" em dado de valor | Mesclagem semântica, estruturas convergentes ou escalonamento humano |
| Mesclagem de conjuntos que ressuscita itens excluídos | Registrar remoções (marcadores) ou usar tipo convergente que as represente |
| Cobrança ou notificação disparada durante modo degradado | Gravar intenção e executar após consolidação |
| Nenhum teste de partição | Teste com injeção de falha de rede e verificação das políticas |
| Medir só disponibilidade (uptime) e ignorar latência de coordenação | Medir percentis de latência por operação com e sem coordenação |
| Usar o CAP para justificar qualquer relaxamento de consistência sem partição | Para o caso sem partição, argumentar com PACELC (latência), não com CAP |

## Exemplo agnóstico

Sistema de contas com saldo e carrinho de compras, réplicas em dois sítios, A e B. Tabela de política por operação:

```
operação                  invariante                 na partição (P)                       sem partição (E)
-------------------------------------------------------------------------------------------------------------
ler_saldo_para_exibir      nenhum                     servir local + idade                  local (L)
ler_saldo_para_decidir     saldo exato                recusar na minoria                    líder/quórum (C)
debitar(conta, v)          saldo >= 0                 aceitar até teto T por janela,        síncrono no dono (C)
                                                      registrar em log_particao
transferir_entre_contas    dois invariantes           recusar                               transação coordenada
adicionar_ao_carrinho      nenhum forte               aceitar local, mesclar por união      assíncrono (L)
remover_do_carrinho        sem ressurreição           aceitar local com marcador remoção    assíncrono (L)
cobrar_cartao              externalizada              gravar intenção; executar na cura     executar após confirmação
```

Pseudocódigo do ciclo de partição:

```
função debitar(conta, v):
    se modo(conta) == NORMAL:
        retornar dono(conta).debitar_sincrono(v)        // paga latência, preserva invariante

    // modo PARTICAO: dono inalcançável após timeout
    se acumulado_na_janela(conta) + v <= TETO:
        log_particao.anexar({id: novo_id(), conta, v, ts_local, versao_vista})
        retornar OK_PENDENTE                            // sinaliza ao cliente que é provisório
    senão:
        retornar RECUSADO_INDISPONIVEL

função ao_curar_particao():
    para cada entrada em ordenar_deterministicamente(log_particao, outros_sitios):
        resultado = aplicar_idempotente(entrada)        // chave = entrada.id
        se resultado.violou_invariante(saldo < 0):
            compensar(entrada)                          // taxa, notificar, escalar para humano
    modo = NORMAL
    reexecutar intenções_externas_pendentes()
```

Observe: o teto T limita o dano; a aplicação idempotente permite repetir a reconciliação; a compensação corrige o que o teto não impediu.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 9 (Consistência e Consenso: linearizabilidade, custo da linearizabilidade, CAP) e cap. 5 (replicação) — (não aberto: citado por conhecimento consolidado; a página da editora retornou 403) — embasa: linearizabilidade como definição de C, custo de linearizabilidade em tempo de resposta proporcional à incerteza de atraso da rede, quóruns frouxos incompatíveis com linearizabilidade, crítica ao "escolha 2 de 3". Confirmado por: Kleppmann, "Please stop calling databases CP or AP" e Kleppmann, "A Critique of the CAP Theorem" (abaixo).

**Artigos/papers**

- Eric Brewer, "CAP Twelve Years Later: How the Rules Have Changed" — https://www.infoq.com/articles/cap-twelve-years-later-how-the-rules-have-changed/ — embasa: "2 de 3" enganoso, escolha por operação/subsistema, ciclo detectar–modo de partição–recuperar, invariantes, compensação, exemplo do caixa eletrônico com teto, ligação entre partição e latência.
- Martin Kleppmann, "A Critique of the CAP Theorem" — https://arxiv.org/abs/1509.05393 — embasa: ambiguidade das definições, crítica à leitura "eventual é mais disponível", estrutura alternativa de sensibilidade ao atraso.
- Daniel Abadi, "Consistency Tradeoffs in Modern Distributed Database System Design" (PACELC) — http://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf — (PDF aberto mas texto não extraído; o conteúdo de PACELC foi confirmado pelo blog do próprio autor abaixo).

**Blogs**

- Martin Kleppmann, "Please stop calling databases CP or AP" — https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html — embasa: definições formais de C, A, P do teorema, escopo estreito (um registrador, só partição, sem latência), inadequação dos rótulos, recomendação de raciocinar por propriedade.
- Daniel Abadi, "Problems with CAP, and Yahoo's little known NoSQL system" (DBMS Musings) — http://dbmsmusings.blogspot.com/2010/04/problems-with-cap-and-yahoos-little.html — embasa: enunciado do PACELC, origem do trade-off latência versus consistência (mensagem de rede no caminho crítico), as classes PA/EL, PC/EC, PC/EL, crítica à assimetria entre A e C e à ausência da letra L.

**Sites/guias de referência**

- Jepsen, "Linearizable" — https://jepsen.io/consistency/models/linearizable — embasa: definição de linearizabilidade e o fato de que não pode ser totalmente nem "sticky" disponível: em partição, alguns ou todos os nós não progridem.
