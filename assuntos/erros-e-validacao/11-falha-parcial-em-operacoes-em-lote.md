---
assunto: erros-e-validacao
topico: falha-parcial-em-operacoes-em-lote
resumo: "Como modelar, interromper, relatar e reexecutar operações que agem sobre vários itens e podem ter sucesso em alguns e falhar em outros."
quando_ler: "ao projetar comando em lote, laço sobre coleção, consumidor de mensagens em lote ou qualquer operação N-para-1 em que um item pode falhar sem os demais."
relacionados: [erros-e-validacao/02-taxonomia-de-erros, erros-e-validacao/04-mecanismos-de-sinalizacao-de-erros, erros-e-validacao/07-propagacao-traducao-e-contexto-entre-camadas, erros-e-validacao/08-pontos-de-tratamento-e-estrategias-de-recuperacao, erros-e-validacao/16-acumulacao-e-relato-de-erros-de-validacao, erros-e-validacao/20-registro-e-agregacao-de-erros, apis-e-contratos, resiliencia-e-tolerancia-a-falhas, mensageria-e-processamento-assincrono, sistemas-distribuidos-e-consistencia]
---
# Falha parcial e erros por item em operações em lote

## Conceitos

**Operação em lote**: uma unidade lógica de trabalho que age sobre N itens independentes ou semi-independentes. **Falha parcial**: ao fim, K itens (0 < K < N) deram certo e N−K falharam. O estado resultante não é "sucesso" nem "falha": é um terceiro resultado que o modelo de retorno precisa representar explicitamente. Um tipo de retorno binário (sucesso/exceção) força o código a mentir: ou esconde as falhas, ou descarta os sucessos.

Duas semânticas de base:

- **Tudo ou nada (atômico)**: ou todos os itens são aplicados, ou nenhum é. Exige uma fronteira transacional que cubra todos os itens. O chamador só precisa tratar dois estados.
- **Melhor esforço (sucesso parcial)**: cada item é aplicado ou rejeitado de forma independente; o resultado informa o destino de cada um. O chamador precisa tratar N destinos possíveis.

Há um espectro entre os dois: **atômico por grupo** (cada subconjunto, como "itens do mesmo pedido", é tudo ou nada, mas grupos são independentes) e **atômico por pedaço** (o lote é fatiado em blocos de tamanho fixo, cada bloco numa transação; se um bloco falha, isola-se o item culpado reprocessando o bloco item a item).

**Resultado por item**: estrutura que associa a cada item de entrada (por posição e, melhor, por identificador estável) um desfecho: aplicado, rejeitado com erro tipado, ignorado ou não tentado. O resultado do lote é o **agregado** desses desfechos mais contadores e um desfecho global derivado.

**Limiar de aborto**: critério que interrompe o lote antes do fim por acúmulo de erros (contagem absoluta, taxa, ou erro de uma classe específica). Existe porque, quando quase tudo falha, a causa raiz costuma ser comum (dependência fora do ar, dado de entrada corrompido, defeito de código) e continuar apenas multiplica o dano e o ruído.

**Continuação após erro**: seguir para o próximo item depois de uma falha. Só é seguro se itens são independentes e a falha de um não deixa o recurso compartilhado (transação, conexão, estado em memória) contaminado.

**Reexecução**: refazer apenas o que falhou. Depende de saber exatamente o que foi aplicado (resultado por item persistido) e de a operação por item ser segura para repetição (ver [idempotência e deduplicação](../mensageria-e-processamento-assincrono/) para o conceito; aqui só se trata do que o lote precisa fazer para usá-la).

Distinção de erro por item (esperado, específico daquele elemento: dado inválido, conflito, item inexistente) versus erro do lote (infraestrutura, autorização global, formato do envelope): o primeiro vira entrada no resultado; o segundo aborta o lote inteiro e é sinalizado como erro da operação (ver [taxonomia de erros](./02-taxonomia-de-erros.md)).

## Regras

1. **DEVE** decidir e documentar a semântica do lote (atômica, parcial ou por grupo) antes de implementar, e expô-la no nome, na assinatura ou na configuração. Porque: o chamador só consegue tratar corretamente a resposta se souber se "sucesso" significa tudo aplicado.
2. **DEVE** usar tudo ou nada quando os itens têm invariante conjunto (soma, ordem, dependência entre si, "ou todos os lançamentos ou nenhum") ou quando a fronteira transacional já cobre todos os itens a baixo custo. Porque: parcial nesse caso deixa o sistema num estado que nenhuma regra de negócio descreve.
3. **DEVERIA** usar sucesso parcial quando itens são independentes, o lote é grande, ou a atomicidade exigiria um bloqueio longo ou uma transação distribuída. Porque: um item ruim não deve reter milhares de bons; o custo de reverter o lote inteiro cresce com N.
4. **DEVE** tornar o sucesso parcial explícito no contrato do chamador (opt-in) quando uma operação atômica já existente ganhar a variante parcial; o padrão continua atômico. Porque: mudar a semântica de uma operação existente quebra chamadores que assumem atomicidade.
5. **DEVE** retornar um resultado por item, não uma exceção única, quando a semântica é parcial. Cada entrada traz: identificador do item (posição e chave de negócio), desfecho, e, na falha, um erro tipado com a mesma estrutura que a operação unitária retornaria. Porque: o chamador precisa agir sobre cada falha (corrigir, descartar, reenviar) e o erro por item deve ser reaproveitável pelo tratamento já existente.
6. **DEVE** correlacionar resultado e entrada de forma inequívoca: por posição estável na entrada e, quando houver, por chave de negócio ou identificador do item; nunca por ordem implícita de uma lista de sucessos mais uma lista de falhas separadas. Porque: listas separadas perdem a posição original e impedem reexecução seletiva.
7. **DEVE** representar o desfecho global derivado do resultado: todos aplicados, parcial, todos falharam. Quando todos falham, o desfecho global deve ser tratado como falha da operação (não como "sucesso com N erros"). Porque: consumidores e monitoramento que só olham o estado global não podem tomar uma falha total por sucesso.
8. **DEVE** distinguir **não tentado** de **falhou** no resultado quando o lote aborta no meio. Porque: itens não tentados são seguros para reenviar sem análise; itens que falharam podem exigir correção antes.
9. **DEVE** validar tudo que é barato e independente de estado **antes** de aplicar qualquer item (forma, tamanho máximo do lote, duplicatas dentro do lote, escopo do dono). Erros do envelope abortam o lote inteiro e nada é aplicado. Porque: rejeita cedo, evita parcial desnecessário e separa erro do lote de erro por item.
10. **DEVE** limitar o tamanho do lote e documentar o máximo. Porque: lote sem teto torna o resultado, a transação e o tempo de resposta imprevisíveis, e amplia o raio de dano de uma falha.
11. **DEVE** definir o limiar de aborto de forma explícita (contagem absoluta, taxa sobre itens processados, ou classe de erro) quando a semântica é parcial e o lote pode ser longo. Porque: sem limiar, uma causa comum (dependência indisponível) gera N falhas idênticas, custo e ruído.
12. **DEVE** abortar imediatamente em erro sistêmico (indisponibilidade de dependência, autorização revogada, esgotamento de recurso, defeito de programação) e **não** contá-lo como erro por item. Porque: esses erros não dizem nada sobre o item e se repetirão em todos os seguintes (ver [pontos de tratamento e recuperação](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md)).
13. **DEVERIA** usar limiar de **taxa** (erros ÷ processados, com um mínimo de amostra) para lotes grandes e limiar de **contagem** para lotes pequenos. Porque: contagem fixa é arbitrária em lotes enormes; taxa sem mínimo de amostra aborta por um erro no primeiro item.
14. **DEVE** tratar o item-que-estoura-o-limite como parte do resultado (registrado), com o restante marcado "não tentado". Porque: o relato precisa fechar a soma: aplicados + rejeitados + não tentados = N.
15. **DEVE** isolar a falha de um item de forma que não contamine os seguintes: transação própria por item (ou por bloco com reprocessamento item a item em caso de falha), estado local descartado, recurso compartilhado restaurado. Porque: uma transação já marcada como inválida faz todos os itens seguintes falharem por motivo alheio.
16. **DEVE** persistir o resultado por item, ou o ponto de progresso, quando o lote é longo ou reexecutável. Porque: sem isso a reexecução não sabe o que já foi aplicado e recai em reprocessar tudo.
17. **DEVE** exigir que a operação por item seja segura para repetição (idempotente por chave de negócio ou chave de operação) antes de oferecer reexecução ou retentativa automática do lote. Porque: reexecutar um lote parcialmente aplicado, sem isso, duplica os itens que já deram certo.
18. **DEVE** permitir reexecução seletiva: aceitar como entrada o subconjunto dos itens que falharam (ou o mesmo lote com a mesma chave de operação por item) e devolver novo resultado completo para aquele subconjunto. Porque: o chamador não deve ter de reconstruir o lote.
19. **DEVE** classificar cada erro por item como **retentável** (transitório, conflito de concorrência, dependência momentânea), **corrigível** (dado inválido: reenviar só depois de corrigir) ou **terminal** (violação de regra que nunca passará). Porque: o chamador e o reprocessador decidem a ação a partir da classe; retentar erro terminal é desperdício e ruído.
20. **DEVE** retentar erros transitórios **dentro** do tratamento do item, com limite, antes de registrá-los como falha do item. Erros resolvidos por retentativa interna não aparecem no resultado. Porque: relatar ao chamador o que o próprio sistema resolveu cria ruído e retentativas externas redundantes.
21. **DEVERIA** enviar itens que esgotaram as retentativas ou são terminais para um destino de análise manual (fila de mensagens mortas, tabela de pendências) com contexto suficiente para diagnóstico e reprocessamento. Porque: itens perdidos silenciosamente são o pior desfecho de um lote.
22. **DEVE** agregar o relato com contadores por desfecho e por classe/código de erro, mantendo o detalhe por item acessível (paginado ou por referência quando for grande). Porque: um resumo sem detalhe não permite agir; um detalhe sem resumo não permite triagem.
23. **DEVERIA** limitar o detalhe devolvido inline (ex.: primeiros K erros mais contadores por código) e oferecer o relatório completo por referência. Porque: milhares de erros no corpo da resposta estouram limites de tamanho e sufocam o chamador.
24. **DEVE** usar compensação (desfazer semântico item a item) em vez de rollback quando o lote atômico não é viável por cruzar fronteiras transacionais, e **DEVE** registrar o progresso da própria compensação, porque ela também pode falhar. Porque: sem registro, uma compensação interrompida deixa o estado indefinido.
25. **EVITAR** lançar exceção no primeiro erro quando a semântica é parcial e fingir que o lote "falhou". Porque: o chamador perde a informação dos itens aplicados e tende a reenviar tudo, duplicando.
26. **EVITAR** engolir erros por item (capturar, registrar e seguir sem refletir no resultado). Porque: o chamador acredita em sucesso total; só o log sabe da perda (ver [mecanismos de sinalização](./04-mecanismos-de-sinalizacao-de-erros.md)).
27. **EVITAR** depender de ordem de execução entre itens em lote parcial a menos que a ordem seja contrato explícito. Porque: paralelismo, particionamento e reexecução quebram a ordem; se a ordem importa, a falha de um item exige tratar os seguintes (ver regra 28).
28. **DEVE** definir, quando a ordem ou dependência entre itens importa, o que acontece com os itens dependentes de um item que falhou: **pular** (marcar "não tentado por dependência") ou **abortar o grupo**. Porque: aplicar o item seguinte sem o anterior produz estado inconsistente.
29. **DEVE** registrar em log estruturado, por lote, o identificador do lote, N, contagens por desfecho, limiar acionado e duração, e por item de falha o identificador, a classe e o código do erro (ver [registro e agregação de erros](./20-registro-e-agregacao-de-erros.md)). Porque: sem identificador de lote não há como correlacionar o resultado devolvido com a investigação.
30. **DEVE** ter timeout total do lote e por item. Porque: um item travado sem limite retém o lote inteiro e, em semântica parcial, esconde que os demais já foram aplicados.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Itens têm invariante conjunta (saldo, ordem, "todos ou nenhum" de negócio) | Tudo ou nada em uma transação | Considere parcial |
| Itens independentes e lote grande | Sucesso parcial com resultado por item | Atômico se barato |
| Fronteira transacional não cobre todos os itens (vários armazenamentos, serviços externos) | Parcial com compensação registrada ou atomicidade por grupo | Atômico |
| Operação síncrona com resposta imediata e transação simples | Atômico (mais simples de consumir) | Parcial só com contrato explícito |
| Operação longa/assíncrona (resultado depois) | Parcial com resultado consultável por item | Atômico se o volume for pequeno |
| Operação atômica existente precisa aceitar parcial | Opt-in explícito; padrão permanece atômico | Nova operação/versão |
| Erro afeta um item (dado, conflito, inexistente) | Registrar no resultado e seguir | — |
| Erro é sistêmico (dependência fora, autorização, defeito) | Abortar o lote já; itens restantes "não tentados" | — |
| Taxa de erro alta no início do lote | Abortar por limiar (taxa com amostra mínima) | Seguir se o limiar não foi atingido |
| Dado financeiro/regulatório que não tolera descarte | Limiar zero (aborta ao primeiro erro) ou atômico | Tolerar perda controlada se o domínio permitir |
| Erro transitório no item | Retentar dentro do item, com limite; só então registrar | — |
| Erro corrigível (dado inválido) | Registrar como rejeitado; reenvio só após correção | — |
| Erro terminal ou retentativas esgotadas | Destino de análise manual com contexto | — |
| Falha em escrita de bloco com N itens | Reprocessar o bloco item a item em transações próprias e isolar o culpado | Falhar o bloco se o custo for baixo |
| Muitos erros no relato | Contadores por código + primeiros K + relatório completo por referência | Detalhe inline se N for pequeno |
| Reexecução desejada | Resultado por item persistido + operação idempotente por item | Não oferecer reexecução automática |
| Todos os itens falharam | Tratar como falha da operação | — |
| Consumidor de mensagens em lote | Reportar quais mensagens falharam e confirmar as demais; devolver só as falhas | Falhar o lote inteiro só se não houver como reportar por item |
| Mensagens do lote têm ordem por chave | Ao falhar uma, parar as seguintes da mesma chave (ou grupo) | Seguir se a ordem não importa |

> Nota (posição minoritária): as diretrizes de design de API de grande fornecedor tornam o lote **síncrono sempre atômico** e restringem o sucesso parcial a operações assíncronas de longa duração. Outras fontes (processamento de mensagens, frameworks de lote) tratam parcial como normal. Adote: parcial para volume e independência; atomicidade quando a transação é barata e a invariante é conjunta. A regra "síncrono deve ser atômico" é uma restrição de contrato de API, não uma lei geral de processamento de coleções; para ela, veja [apis-e-contratos](../apis-e-contratos/).

> Nota (posição minoritária): lançar exceção quando **todos** os itens do lote de mensagens falham, em vez de devolver a lista completa de falhas, é defendido para que a falha apareça em métricas de erro da plataforma. Equivale, para a reentrega, a devolver todos os itens como falhos; a escolha é de observabilidade, não de correção.

## Checklist

**Ao planejar**

- [ ] A semântica (atômica, parcial, por grupo) está decidida, nomeada e documentada.
- [ ] Há tamanho máximo do lote e timeout total e por item.
- [ ] Os erros foram classificados em: do lote (aborta), do item (registra), sistêmico (aborta e marca não tentado).
- [ ] O limiar de aborto está definido (contagem ou taxa com amostra mínima) e é testável.
- [ ] A operação por item é idempotente ou há chave de operação por item.
- [ ] Está definido como correlacionar resultado e entrada (posição + chave de negócio).
- [ ] Está definido o que acontece com itens dependentes de um item que falhou.
- [ ] O isolamento por item está desenhado (transação própria, recurso restaurado).
- [ ] O resultado por item é persistido se o lote for longo ou reexecutável.
- [ ] Há destino para itens terminais ou com retentativas esgotadas.
- [ ] O formato do relato agregado (contadores, primeiros K, referência ao detalhe) está definido.

**Ao revisar**

- [ ] Nenhum laço captura erro por item sem refleti-lo no resultado.
- [ ] A soma aplicados + rejeitados + não tentados = N está garantida por teste.
- [ ] Falha total é reportada como falha, não como sucesso com erros.
- [ ] Erro sistêmico não é contado como erro por item nem seguido N vezes.
- [ ] Reexecução do mesmo lote não duplica itens já aplicados (teste com lote parcialmente aplicado).
- [ ] Retentativa interna não vaza para o resultado; o limite de retentativas existe.
- [ ] Erro de um item não contamina os seguintes (transação, estado compartilhado).
- [ ] Detalhe de erros inline é limitado; há como obter o completo.
- [ ] Logs trazem identificador do lote, contagens e erros por item com classe e código.
- [ ] Testes cobrem: todos ok, todos falham, parcial, aborto por limiar, lote vazio, lote acima do máximo, item duplicado no lote, reexecução.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Laço com `try/catch` que só registra em log e devolve sucesso | Acumular desfecho por item e devolver resultado parcial |
| Exceção no primeiro erro, e o chamador reenvia tudo | Semântica parcial com resultado por item, ou atomicidade real |
| Resposta "ok" com contador de erros > 0 e nenhum identificador | Incluir identificador e erro tipado por item |
| Duas listas (sucessos, falhas) sem posição | Resultado ordenado pela entrada, com índice e chave |
| Lote de 100 mil itens com um único limite de tempo | Teto de tamanho, fatiamento, timeout por item |
| Mesmo erro de dependência repetido N vezes no relato | Abortar em erro sistêmico; agrupar por código |
| Sem limiar: o lote termina após falhar 99% | Limiar de taxa com amostra mínima |
| Limiar por taxa que aborta no primeiro item (1/1 = 100%) | Exigir mínimo de amostra |
| Falha de escrita de um bloco derruba o bloco inteiro sem isolar o culpado | Reprocessar o bloco item a item em transações próprias |
| Transação compartilhada: após um erro, todos os itens seguintes falham | Transação por item (ou por bloco com reprocessamento) |
| Reexecução do lote duplica registros | Idempotência por chave de negócio ou de operação por item |
| Retentativa automática de erro terminal | Classificar o erro; retentar só transitórios |
| Retentativa interna e do chamador somam e multiplicam carga | Retentar em um só nível; resultado só mostra o que sobrou |
| Todos falharam e a resposta é "sucesso parcial 0/N" | Falha da operação com erro agregado |
| Itens perdidos sem destino quando esgotam as retentativas | Fila de mortas ou pendências com contexto |
| Relato com 50 mil erros inline | Contadores, primeiros K e referência ao completo |
| Itens com ordem dependente executados em paralelo sem controle | Particionar por chave de ordem; parar o grupo na falha |
| Item não tentado marcado como falho (ou o inverso) | Desfechos distintos: não tentado, rejeitado, aplicado |
| Compensação sem registro de progresso | Persistir passos e estado da compensação; passos idempotentes |
| Mudar operação atômica existente para parcial sem aviso | Opt-in explícito; padrão atômico |

## Exemplo agnóstico

Modelo de resultado (esquema neutro):

```
Desfecho = APLICADO | REJEITADO | NAO_TENTADO

ResultadoItem {
  indice:        inteiro            // posição na entrada, 0..N-1
  chave:         texto              // identificador de negócio do item
  desfecho:      Desfecho
  erro:          Erro | nulo        // obrigatório se REJEITADO
  classe:        RETENTAVEL | CORRIGIVEL | TERMINAL | nulo
}

ResultadoLote {
  id_lote:       texto
  total:         inteiro
  aplicados:     inteiro
  rejeitados:    inteiro
  nao_tentados:  inteiro            // aplicados + rejeitados + nao_tentados == total
  encerrado:     booleano           // falso com o lote em execução ou após queda no meio
  abortado_por:  nulo | LIMIAR | PRAZO | ERRO_SISTEMICO | DEFEITO
  contagem_por_codigo: mapa<codigo, inteiro>
  itens:         lista<ResultadoItem>   // ou referência paginada se grande
  global:        TODOS_APLICADOS | PARCIAL | TODOS_FALHARAM
}
```

Processamento com limiar, isolamento e idempotência:

```
funcao processar_lote(itens, politica):
    validar_envelope(itens)                       // tamanho, duplicatas, escopo: erro aqui aborta tudo
    id_lote = criar_lote(itens, politica)         // antes de qualquer efeito, grava a entrada e um
                                                  // ResultadoItem NAO_TENTADO por item, com indice e chave
    retornar executar(id_lote)

funcao executar(id_lote):                         // uma execução por lote de cada vez (reserva com prazo)
    politica = politica_do(id_lote)
    prazo = novo Prazo(politica.tempo_total)
    pendentes = itens do lote NAO_TENTADO, ou REJEITADO com classe RETENTAVEL, em ordem de indice
    processados = 0; rejeitados = 0               // o limiar conta só esta execução
    abortado_por = nulo

    tentar:
        para x em pendentes:
            se prazo.expirado:                              abortado_por = PRAZO;  parar
            se abortar(politica, processados, rejeitados):  abortado_por = LIMIAR; parar
            se aplicar_item(id_lote, x, politica, prazo) == REJEITADO: rejeitados += 1
            processados += 1
    capturar erro_sistemico como e:
        registrar(e, id_lote); abortado_por = ERRO_SISTEMICO
    capturar qualquer outro erro:                 // defeito
        abortado_por = DEFEITO; relançar
    finalmente:
        // contadores e global derivam dos itens já gravados; os não alcançados continuam NAO_TENTADO.
        // Se esta gravação falhar, o erro é anexado ao original e o lote fica com encerrado = falso
        encerrar_lote(id_lote, abortado_por)
    retornar carregar(id_lote)

funcao aplicar_item(id_lote, x, politica, prazo):
    para tentativa em 1..politica.max_tentativas:
        tentar:
            transacao:                            // qualquer erro desfaz o efeito e o desfecho
                aplicar_idempotente(entrada(id_lote, x.indice), chave_operacao = x.chave)    // repetir não duplica
                gravar_desfecho(id_lote, x.indice, APLICADO)
            retornar APLICADO
        capturar erro_do_item como e:             // erro sistêmico e defeito sobem; o item continua como estava
            espera = espera_crescente(tentativa)
            se e.classe == RETENTAVEL e tentativa < politica.max_tentativas e prazo.restante > espera:
                esperar(espera); continuar
            gravar_desfecho(id_lote, x.indice, REJEITADO, e, e.classe)
            retornar REJEITADO

funcao abortar(politica, processados, rejeitados):
    se politica.max_erros definido e rejeitados > politica.max_erros: retornar verdadeiro
    se processados >= politica.amostra_minima e
       rejeitados / processados > politica.taxa_maxima:               retornar verdadeiro
    retornar falso

funcao reexecutar(id_lote):                       // também retoma o lote interrompido por queda
    retornar executar(id_lote)                    // mesmo lote, mesmos índices e chaves
```

Percurso sob falha: queda entre dois itens deixa cada desfecho gravado junto com o seu efeito, e `reexecutar` continua do primeiro pendente; queda no meio de um item desfaz os dois. Item `CORRIGIVEL` ou `TERMINAL` não volta por `reexecutar`: o corrigível entra por novo envio do chamador, com o dado corrigido.

Relato agregado entregue ao chamador: `global = PARCIAL; aplicados = 9_870; rejeitados = 130; contagem_por_codigo = {DADO_INVALIDO: 120, CONFLITO: 10}; itens` limitados aos primeiros K rejeitados, com referência ao relatório completo.

## Referências

**Livros**

- Michael Nygard, *Release It!* (2ª ed.), capítulos sobre padrões de estabilidade (Timeouts, Circuit Breaker, Bulkhead) — (não aberto: citado por conhecimento consolidado) — embasa: timeout por item e total, abortar em erro sistêmico em vez de repetir contra dependência degradada, isolamento da falha. Confirmado por Compensating Transaction (Microsoft Learn) e pelas fontes abertas abaixo.
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns* (padrões Splitter e Aggregator), página do padrão publicada pelos autores — https://www.enterpriseintegrationpatterns.com/patterns/messaging/Sequencer.html (página aberta: Splitter descrito como quebra de mensagem composta em mensagens individuais; não trata falha parcial) — embasa: modelo "dividir, processar cada item, reagregar".
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrão Aggregator — https://www.enterpriseintegrationpatterns.com/patterns/messaging/Aggregator.html — embasa: condições de completude (esperar todos, timeout, evento externo), correlação, ausência de mensagem como falha e risco de reenvio.

**Artigos/papers**

- (nenhum aberto para este tópico; mínimo de 3 tipos coberto por livro, blog e sites)

**Blogs**

- Discussão de manutenedores (Powertools for AWS Lambda, TypeScript) sobre falha total versus parcial no processamento de lote de mensagens — https://github.com/aws-powertools/powertools-lambda-typescript/discussions/1785 — embasa: lançar erro em falha total equivale, para a reentrega, a devolver todos os itens como falhos; a escolha é de observabilidade (nota minoritária).

**Sites/guias de referência**

- Google, AIP-233 Batch methods: Create — https://google.aip.dev/233 — embasa: síncrono atômico; assíncrono atômico ou parcial; mapa índice→erro; todos falharam = erro agregado; limite máximo documentado; opt-in para parcial; retentativas internas fora do relato.
- Google, AIP-234 Batch methods: Update — https://google.aip.dev/234 — embasa: correlação por índice; ordem não definida; campos elevados consistentes; opt-in para parcial.
- Google, AIP-235 Batch methods: Delete — https://google.aip.dev/235 — embasa: atomicidade e relato por índice em exclusão em lote; nova versão para adotar parcial em API síncrona.
- Documentação de framework de processamento em lote (Spring Batch), Configuring Skip Logic — https://docs.spring.io/spring-batch/reference/step/chunk-oriented-processing/configuring-skip.html — embasa: limite único de itens pulados somando leitura, processamento e escrita; falha de escrita em bloco reprocessa item a item em transação própria; decisão de tolerância depende do significado do dado; cuidado com reaproveitar saída quando o escritor muta o item.
- Documentação de biblioteca de processamento de lotes de mensagens (AWS Lambda Powertools), Batch Processing — https://docs.aws.amazon.com/powertools/python/latest/utilities/batch/ — embasa: relatar apenas os itens que falharam e confirmar os demais; sucesso total devolve lista de falhas vazia; recomendação de idempotência porque a reentrega pode repetir itens; tratamento de ordem por grupo em filas ordenadas.
- Microsoft Learn, Compensating Transaction pattern — https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction — embasa: compensação como desfazer semântico, registro de progresso, passos idempotentes, retentativa antes de compensar, pontos sem retorno, intervenção humana e alerta com detalhe.
