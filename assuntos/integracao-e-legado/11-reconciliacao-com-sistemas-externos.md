---
assunto: integracao-e-legado
topico: reconciliacao-com-sistemas-externos
resumo: "Como detectar, classificar e corrigir divergências entre o estado local e o de um sistema externo, com comparação em camadas, janelas de corte, reparo controlado e métricas contínuas."
quando_ler: "ao integrar com terceiro que guarda estado próprio (pagamentos, cadastro, estoque, status), ao desenhar job de conferência periódica ou ao investigar divergência recorrente entre os dois lados"
relacionados: [integracao-e-legado/01-fundamentos-de-integracao-entre-sistemas, integracao-e-legado/06-consumo-de-apis-de-terceiros, integracao-e-legado/09-consumo-de-webhooks-de-terceiros, integracao-e-legado/10-polling-e-sincronizacao-incremental, integracao-e-legado/12-integracao-por-arquivo, integracao-e-legado/13-integracao-em-lote, integracao-e-legado/18-operacao-e-observabilidade-de-integracoes, sistemas-distribuidos-e-consistencia, componentes-comuns-de-produto]
---
# Reconciliação com sistemas externos

## Conceitos

**Reconciliação** é o processo recorrente de comparar o estado que o sistema local acredita ter com o estado que o sistema externo declara ter, classificar cada diferença e levá-la a um destino: ignorar (explicada), corrigir sozinho ou encaminhar a uma pessoa. É um **controle detectivo**: não impede a divergência, limita por quanto tempo e em que volume ela sobrevive sem ser notada.

**Por que a divergência é inevitável.** Os dois lados não compartilham transação. Retentativa, idempotência, webhooks e polling reduzem a divergência, mas não a eliminam, porque:

- A chamada pode ter efeito no terceiro e a resposta se perder (timeout com efeito aplicado). O lado local fica sem saber.
- Eventos e notificações podem ser perdidos, duplicados, atrasados ou entregues fora de ordem.
- O terceiro altera estado por fora do fluxo: operador dele, estorno, expiração, correção, migração, bug.
- Os dois lados aplicam regras diferentes (arredondamento, fuso, definição de "concluído").
- Há defeitos locais: versão com erro, deploy no meio de processamento, dado corrompido, DLQ esquecida.
- Cada parte mantém uma versão própria do mesmo fato, e os formatos, nomes de campo, unidades e significados de data diferem.

Como não há atomicidade entre entidades independentes, a incerteza precisa ser tratada na lógica de negócio: reconciliar é o mecanismo que fecha a incerteza depois do fato.

**Níveis de comparação (do mais barato ao mais caro)**

| Nível | O que compara | Custo | O que detecta |
|---|---|---|---|
| Totais/agregados | contagem e soma por fatia (dia, tipo, parceiro) | muito baixo | que existe divergência e em qual fatia |
| Resumos (digest) | hash ou checksum por bloco de chaves ou por faixa de tempo | baixo | qual bloco diverge, sem trafegar linhas |
| Registro a registro | chave de correlação mais campos relevantes | alto | faltante, sobrando, divergente, duplicado |
| Saldo/estado final | posição consolidada (saldo, quantidade, status corrente) | baixo | efeito líquido, não a causa |

A abordagem eficiente é **em funil**: totais primeiro; só nas fatias que divergem, resumos; só nos blocos que divergem, comparação registro a registro. Comparar o volume inteiro linha a linha todo dia é desperdício, e comparar só totais mascara erros que se compensam (um faltante e um sobrando de mesmo valor).

**Classes de diferença**

| Classe | Definição | Exemplo |
|---|---|---|
| Faltante local | existe no externo, não no local | pagamento aprovado lá, sem registro aqui |
| Faltante externo | existe no local, não no externo | pedido enviado aqui, terceiro nunca recebeu |
| Divergente | existe nos dois, campos relevantes diferem | status, valor, data, quantidade |
| Duplicado | mesma chave ou mesmo fato aparece mais de uma vez | evento processado em dobro |
| Em trânsito | contraparte esperada ainda não chegou, dentro do prazo esperado | liquidação que leva um dia útil |
| Explicado/tolerado | diferença dentro de tolerância ou regra conhecida | centavos de arredondamento |

"Em trânsito" não é erro: é diferença de tempo, e deve ser rotulada à parte do defeito real. Um registro em trânsito costuma casar na execução seguinte.

**Fonte de verdade por campo.** Em uma integração raramente um lado é soberano em tudo. O terceiro tende a ser a autoridade sobre fatos que ele executa (status de liquidação, saldo, identificador que ele emite); o local, sobre fatos que ele origina (intenção do cliente, regra de negócio, vínculo interno). A reconciliação precisa de uma tabela explícita campo → autoridade, caso contrário cada divergência vira debate.

## Regras

1. **DEVE** tratar a divergência como certa e prever reconciliação desde o desenho de qualquer integração em que o terceiro guarde estado. Porque: retentativa e idempotência reduzem, mas não zeram, os casos em que os lados discordam.
2. **DEVE** ter chave de correlação estável em ambos os lados: id local enviado ao terceiro (como referência do cliente) e id do terceiro guardado localmente, os dois persistidos antes ou junto da primeira chamada. Porque: sem chave comum o casamento vira heurística por valor e data, com falsos casamentos.
3. **DEVE** persistir o que foi enviado e o que foi recebido (payload ou campos relevantes, com horário local e horário do terceiro). Porque: sem o histórico não há como explicar uma diferença depois.
4. **DEVE** definir, por campo, qual lado é a fonte de verdade e qual ação tomar quando divergirem. Porque: regra implícita produz correção inconsistente e sobrescritas em ida e volta.
5. **DEVE** comparar ambos os lados com o mesmo corte temporal (mesma data-hora limite de extração e mesmo critério de data). Porque: sem corte comum, registros recentes parecem faltantes e exclusões inflam contagens.
6. **DEVE** modelar "esperado, contraparte ainda não chegou" como estado distinto de "divergente", com prazo de vencimento. Porque: evita falso positivo e permite agir sobre o que passou do prazo.
7. **DEVE** guardar tempo de evento, tempo de chegada e tempo de vigência separadamente. Porque: qualquer um dos lados pode chegar primeiro, e a janela de corte depende de qual tempo se usa.
8. **DEVE** tornar a reconciliação idempotente e reexecutável para qualquer janela. Porque: o job falha no meio, a janela precisa ser reprocessada e o resultado não pode duplicar correções nem exceções.
9. **DEVE** registrar cada exceção com identidade estável (chave, classe, janela, versão da regra), estado e histórico de decisões (quem ou o que decidiu, quando, por quê). Porque: sem identidade a mesma diferença reabre a cada execução, e sem histórico não há auditoria.
10. **DEVE** classificar antes de agir, e só automatizar reparo de classes cuja causa e correção são conhecidas e reversíveis. Porque: reparo automático de causa desconhecida propaga o erro para o outro lado.
11. **DEVE** tornar o reparo automático seguro: usa a mesma operação idempotente do fluxo normal, não apaga o estado anterior (cria nova versão ou lançamento compensatório) e é limitado por volume por execução. Porque: um erro de regra não pode corrigir milhares de registros de uma vez.
12. **DEVE** encaminhar à fila de tratamento manual tudo que for ambíguo (mais de um candidato, identificador ausente, valor fora da tolerância, classe desconhecida) com contexto suficiente para decidir. Porque: forçar casamento esconde o problema e contamina a base.
13. **DEVE** medir a reconciliação como controle contínuo: taxa de casamento automático, contagem por classe, idade das exceções abertas, tempo até resolução, valor financeiro ou impacto em aberto, e tendência por parceiro. Porque: o controle só protege se alguém notar que ele piorou.
14. **DEVE** alertar por limiar e tendência (taxa de divergência acima do histórico, exceção envelhecida além do prazo, job que não rodou), não por registro isolado. Porque: alerta por registro gera ruído e acaba ignorado.
15. **DEVERIA** usar o funil totais → resumos → registro a registro, com comparação por faixa de chaves ou por partição de tempo. Porque: reduz tráfego e custo de leitura nos dois lados.
16. **DEVERIA** comparar apenas os atributos que importam para o negócio, normalizados (arredondamento, fuso, caixa, formato) antes da comparação. Porque: comparar tudo gera divergência artificial e custo.
17. **DEVERIA** reconciliar incrementalmente (só o que mudou desde o último ponto de controle confirmado) e fazer uma varredura completa mais espaçada. Porque: o incremental barato perde exclusões e mudanças sem marca de alteração, e a varredura completa recupera isso.
18. **DEVERIA** reconciliar primeiro os dados de apoio (cadastros, configurações, referências) e depois os dados transacionais que dependem deles. Porque: transação divergente por cadastro divergente gera exceções em cascata.
19. **DEVERIA** definir tolerância por campo e por classe (exata para identificadores e totais contratuais; faixa em valor e data para campos sujeitos a arredondamento ou conversão). Porque: sem tolerância, toda diferença trivial exige intervenção humana; tolerância larga demais esconde erro.
20. **DEVERIA** reconciliar com frequência proporcional ao risco e ao custo do erro (quase em tempo real para dinheiro e estoque, diária ou semanal para cadastros). Porque: a frequência equilibra detecção rápida contra custo de processamento e carga no terceiro.
21. **DEVERIA** devolver a causa raiz de classes recorrentes ao fluxo normal (corrigir o mapeamento, o tratamento de evento, o timeout), em vez de só reparar o sintoma. Porque: reconciliação que repara a mesma classe toda semana está compensando um defeito.
22. **EVITAR** casar por valor mais data quando existe chave. Porque: dois registros legítimos com mesmo valor e dia casam errado, e a falha só aparece como saldo divergente depois.
23. **EVITAR** sobrescrever o local com o dado do terceiro (ou o contrário) sem consultar a tabela de autoridade por campo. Porque: gera ida e volta e apaga fatos legítimos.
24. **EVITAR** executar reconciliação que consome a mesma cota e capacidade do tráfego operacional do terceiro. Porque: o controle derruba o fluxo que deveria proteger; use janelas de baixa carga e limitação de taxa (veja [Consumo de APIs de terceiros](./06-consumo-de-apis-de-terceiros.md)).
25. **EVITAR** tratar a reconciliação como substituta do fluxo principal. Porque: ela detecta com atraso; o fluxo principal ainda precisa ser correto e idempotente (veja [Polling e sincronização incremental](./10-polling-e-sincronizacao-incremental.md) e [Consumo de webhooks](./09-consumo-de-webhooks-de-terceiros.md)).
26. **DEVE** condicionar o reparo a partir de retrato do terceiro à versão, ou ao instante de atualização dado pelo terceiro, na própria escrita: o retrato só é aplicado se for mais novo que o último estado externo já aplicado no local. Porque: uma notificação pode ter atualizado o local depois da geração do retrato, e o reparo devolveria o registro ao estado antigo.
27. **DEVE** indexar os dois lados pela mesma chave e dividir em fatias por essa chave ou por outro atributo igual nos dois lados, nunca por campo comparado. Porque: status ou data diferente põe o mesmo registro em fatias distintas, e a divergência aparece como um faltante de cada lado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Volume grande e comparação linha a linha cara | Funil: totais por fatia, depois resumos por bloco, depois registros só nos blocos divergentes | Comparação direta registro a registro |
| Terceiro oferece arquivo de movimentação ou extrato | Reconciliar contra o arquivo (veja [Integração por arquivo](./12-integracao-por-arquivo.md)) com o mesmo corte | Consultar por API com paginação por ponto de controle |
| Terceiro só oferece consulta unitária | Reconciliar por amostra e por prioridade (itens pendentes, antigos, de maior valor) | Se houver listagem por intervalo de tempo, varrer por janela |
| Existe marca de alteração confiável nos dois lados | Incremental por marca de alteração mais varredura completa espaçada | Varredura completa por janela de tempo da entidade |
| Diferença é "faltante" e dentro do prazo esperado | Rotular em trânsito, reavaliar na próxima execução | Fora do prazo: abrir exceção |
| Diferença de valor dentro da tolerância configurada | Marcar como explicada, registrar o delta | Fora: classificar divergente e abrir exceção |
| Causa conhecida, correção reversível e idempotente | Reparo automático com limite de volume e registro | Fila manual com contexto |
| Mais de um candidato ou chave ausente | Fila manual; não forçar casamento | Se houver regra de desempate determinística aprovada, aplicá-la e registrar |
| Campo cuja autoridade é o terceiro | Corrigir o local a partir do terceiro, por operação idempotente | — |
| Campo cuja autoridade é o local | Reenviar ou corrigir no terceiro pela via oficial; se não houver via, tratar manualmente | Nunca editar o estado do terceiro por canal não suportado |
| Campo sem autoridade definida | Parar a automação, definir a regra, registrar a decisão | Fila manual até definir |
| Fato com efeito financeiro ou irreversível divergente | Sempre revisão humana, mesmo com regra conhecida | Reparo automático só para efeito reversível |
| Mesma classe se repete acima do limiar | Abrir correção no fluxo principal | Manter o reparo com monitoramento |
| Terceiro entrega eventos fora de ordem ou antes da expectativa local | Guardar como exceção de preparo (staging) e casar depois | Descartar apenas com regra explícita e registro |

> Nota (posição minoritária): parte dos autores de pipelines de dados trata a comparação de totais como suficiente para "qualidade" e dispensa o casamento por registro. A posição dominante em integrações com efeito de negócio é manter os dois, porque erros que se compensam passam pelos totais.

> Nota (posição minoritária): há quem defenda reparo sempre automático ("o terceiro está certo, copie"). A posição dominante limita isso aos campos em que o terceiro é autoridade e a correção é reversível.

## Checklist

**Ao planejar**

- [ ] Mapeei, por entidade, que dado cada lado guarda e qual lado é autoridade em cada campo.
- [ ] Defini a chave de correlação e onde ela é gravada (local antes da chamada; do terceiro ao receber a resposta).
- [ ] Sei de onde virá o dado do terceiro (API de listagem, arquivo, evento) e qual é o seu atraso típico.
- [ ] Defini corte temporal comum, critério de data e fuso para os dois lados.
- [ ] Listei as classes de diferença e o destino de cada uma (ignorar, reparo automático, fila manual).
- [ ] Defini tolerâncias por campo e prazos de "em trânsito" por tipo de operação.
- [ ] Defini frequência de execução e janela de menor carga para o terceiro.
- [ ] Defini volume máximo de reparo automático por execução e o gatilho de interrupção.
- [ ] Defini as métricas, os limiares de alerta e quem responde a cada alerta.
- [ ] Previ o histórico de exceções (identidade, estado, decisões) e o prazo de retenção.

**Ao revisar**

- [ ] O job é idempotente e reexecutável para qualquer janela passada.
- [ ] A comparação usa chave de correlação e não valor mais data.
- [ ] "Em trânsito" está separado de "divergente" e vence por prazo.
- [ ] Os dados dos dois lados são normalizados antes de comparar.
- [ ] Todo reparo automático é idempotente, reversível ou compensatório, limitado em volume e condicionado a o retrato ser mais novo que o estado local.
- [ ] Casos ambíguos vão para a fila manual com contexto, nunca são casados à força.
- [ ] Cada decisão (automática ou humana) registra autor, horário e motivo, sem apagar o resultado anterior.
- [ ] O job não compete com o tráfego operacional pela cota do terceiro.
- [ ] Há alerta para job que não rodou e para queda na taxa de casamento.
- [ ] Classes recorrentes têm item aberto para corrigir a causa no fluxo principal.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Ninguém sabe quantos registros divergem; a descoberta vem de reclamação do cliente | Job periódico com métricas e alerta por limiar |
| Reconciliação só compara totais e fecha "ok" | Descer ao registro nas fatias divergentes; totais que se compensam escondem erro |
| Casamento por valor e data | Chave de correlação persistida nos dois lados |
| Todo faltante vira incidente na hora | Estado "esperado" com prazo; abrir exceção só após o vencimento |
| Extração dos dois lados em horários diferentes, gerando falsos positivos toda manhã | Mesmo corte temporal e mesmo critério de data |
| Job sobrescreve o local com o dado do terceiro sem regra | Tabela de autoridade por campo |
| Correções manuais direto no banco sem registro | Fila de tratamento com ações auditadas e versionamento (as ferramentas de backoffice ficam em [componentes-comuns-de-produto](../componentes-comuns-de-produto/)) |
| Mesma exceção reabre a cada execução | Identidade estável da exceção e estado persistido |
| Fila manual cresce sem dono nem prazo | Idade máxima, responsável, alerta de envelhecimento |
| Reparo automático em lote sem limite | Limite por execução e interrupção ao exceder |
| Reconciliação derruba o terceiro ou estoura a cota | Janela de baixa carga, paginação com limitação de taxa, incremental |
| A mesma classe de divergência se repete por meses | Corrigir a causa no fluxo principal; reparo vira exceção rara |
| Resultado da reconciliação nunca é revisado | Relatório de tendência periódico com dono |
| Tolerância zero para tudo | Tolerância por campo; o resto vai para revisão |
| Tolerância larga demais "para limpar a fila" | Revisar tolerâncias com dado histórico e limitar por valor absoluto e percentual |

## Exemplo agnóstico

Cenário: sistema local envia ordens a um terceiro e guarda o status que ele devolve. O terceiro publica, uma vez por dia, listagem de ordens por intervalo de tempo.

```text
-- esquema neutro
ordem_local(id_local PK, id_externo NULL, valor, moeda, status, criada_em, atualizada_em,
            externo_aplicado_em NULL)                 -- instante do terceiro no último estado externo aplicado
ordem_externa_snapshot(janela, gerado_em, id_externo, id_local_ref NULL, valor, moeda, status,
                       atualizada_em_externa)
excecao(id PK, chave_correlacao, classe, janela, estado, versao_regra,
        aberta_em, vence_em, ultima_decisao_por, ultima_decisao_em, motivo)

AUTORIDADE = { status: EXTERNO, valor: EXTERNO, moeda: EXTERNO, id_externo: EXTERNO,
               vinculo_cliente: LOCAL }
TOLERANCIA = { valor: abs<=0.01, status: exata }
PRAZO_EM_TRANSITO = { criar_ordem: 30min, liquidacao: 1 dia util }

funcao reconciliar(janela_inicio, janela_fim):
    corte = menor(agora(), gerado_em do retrato) - ATRASO_DE_ASSENTAMENTO   -- mesmo corte nos dois lados
    janela_fim = min(janela_fim, corte)

    -- 1) totais por fatia: faixa da chave de correlação, igual nos dois lados
    para cada fatia em hash(id_local) mod B, mais a fatia SEM_REFERENCIA (só do externo, id_local_ref nulo):
        t_local = agregar(ordem_local, janela, fatia)         -- contagem e soma
        t_ext   = agregar(ordem_externa_snapshot, janela, fatia)   -- retrato mais recente
        se t_local == t_ext e digest(local, fatia) == digest(ext, fatia):   -- digest cobre chave, valor, moeda, status
            continuar
        -- 2) registro a registro, só na fatia que divergiu
        comparar_registros(fatia)

funcao comparar_registros(fatia):
    local = indexar_por(ordem_local, fatia, chave=id_local)
    ext   = indexar_por(ordem_externa_snapshot, fatia, chave=id_local_ref)   -- mesma chave

    para cada chave em uniao(local.chaves, ext.chaves):
        -- segunda passada antes de dar por faltante: sem o filtro da janela (criação perto da
        -- virada do dia) e por id_externo (o terceiro perdeu ou não recebeu a referência local)
        l = local[chave] ou buscar(ordem_local, id_local = chave)
        e = ext[chave]   ou buscar(ordem_externa_snapshot, id_local_ref = chave)
                         ou (se l.id_externo existe) buscar(ordem_externa_snapshot, id_externo = l.id_externo)
        tratar(chave, classificar(l, e), l, e)

    se fatia == SEM_REFERENCIA:
        para cada e em ordem_externa_snapshot da fatia:
            l = buscar(ordem_local, id_externo = e.id_externo)
            tratar(l.id_local ou e.id_externo, classificar(l, e), l, e)

funcao classificar(l, e):
    se l == nulo:  retornar FALTANTE_LOCAL
    se e == nulo:
        se idade(l) < PRAZO_EM_TRANSITO[l.tipo]: retornar EM_TRANSITO
        retornar FALTANTE_EXTERNO
    se duplicado(l) ou duplicado(e): retornar DUPLICADO
    se dentro_da_tolerancia(l, e, TOLERANCIA): retornar EXPLICADO
    se l.externo_aplicado_em > e.atualizada_em_externa: retornar EM_TRANSITO   -- o retrato é mais velho que o local
    retornar DIVERGENTE

funcao tratar(chave, classe, l, e):
    caso classe:
      EM_TRANSITO:   registrar_observacao(chave); retornar     -- reavalia na próxima execução
      EXPLICADO:     registrar_delta(chave, l, e); retornar
      FALTANTE_LOCAL (e com id_local_ref valido, e causa=evento perdido):
                     reparar(chave, classe, e, "reparo por evento perdido")
      DIVERGENTE em campo com AUTORIDADE = EXTERNO e valor_monetario nao muda
                e (l.externo_aplicado_em nulo ou < e.atualizada_em_externa):
                     reparar(chave, classe, e, "alinhado ao externo")
      outros:        abrir_ou_atualizar_excecao(chave, classe)           -- fila manual, mesma identidade se repetir

funcao reparar(chave, classe, e, motivo):
    se reparos_na_execucao >= LIMITE:
        abrir_ou_atualizar_excecao(chave, classe); interromper_reparos_e_alertar(); retornar
    transacao:
        -- insere se ausente; se existe, atualiza SE externo_aplicado_em nulo ou < e.atualizada_em_externa.
        -- a condição vai na própria escrita: um webhook pode ter chegado depois da leitura de l.
        -- grava externo_aplicado_em = e.atualizada_em_externa e uma nova versão, sem apagar a anterior
        aplicou = aplicar_estado_externo(e)
        se aplicou: registrar_decisao(chave, "SISTEMA", motivo); reparos_na_execucao += 1
    -- não aplicou: o local já é mais novo; reavalia na próxima execução

-- métricas por execução
publicar(taxa_casamento_auto, qtd_por_classe, idade_maxima_excecao_aberta,
         valor_em_aberto, duracao_do_job, ultima_execucao_ok)
```

Leitura do exemplo: o corte evita comparar o que ainda está assentando; os dois lados usam a mesma chave e a mesma fatia; o retrato só corrige o local quando é mais novo, e um local alterado com o mesmo instante externo é divergência real, que vira exceção; "em trânsito" vence por prazo; o reparo automático só atinge classes com causa conhecida e autoridade clara; o resto vira exceção com identidade estável; e o job publica métricas para que a própria reconciliação seja monitorada.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 12 (seção "Trust, but Verify": princípio fim a fim, auditoria e verificação de integridade de dados derivados) — https://books.google.com/books?id=p1heDgAAQBAJ — (não aberto: citado por conhecimento consolidado) — embasa: tratar os dados mantidos em dois sistemas como derivados que precisam de verificação periódica fim a fim; as regras de comparação, corte e classificação são confirmadas pelas fontes abertas abaixo.

**Artigos/papers**

- Pat Helland, *Life Beyond Distributed Transactions: An Apostate's Opinion* (CIDR 2007) — resumo aberto em https://blog.acolyer.org/2014/11/20/life-beyond-distributed-transactions/ — embasa: entidades como limite de atomicidade, mensagens repetidas e fora de ordem, necessidade de tratar incerteza na lógica de aplicação (o texto original na ACM Queue retornou HTTP 403 e não foi aberto; o resumo aberto não trata de reconciliação em si).

**Blogs**

- Hyperswitch, *Why Enterprise Payment Reconciliation Breaks at Scale* — https://hyperswitch.io/blog/why-enterprise-payment-reconciliation-breaks-at-scale — embasa: causas da divergência entre partes, classes de exceção, estado "esperado" separado de "divergente", exceção de preparo (staging), tempos de evento/chegada/vigência, versionamento das decisões manuais.

**Sites/guias de referência**

- Fivetran, *Data reconciliation* — https://www.fivetran.com/learn/data-reconciliation — embasa: funil contagem → agregados → chave, corte temporal comum, rótulo de diferença de tempo, tolerância por campo, registro de exceções por execução.
- IBM, *What is data reconciliation?* — https://www.ibm.com/think/topics/data-reconciliation — embasa: níveis transação/saldo/sistema-a-sistema, resolução por regra com tratamento humano para casos de julgamento, priorização por severidade, cadência, incremental, trilha de auditoria.
- Oracle, *Understanding the Transaction Matching Engine* — https://docs.oracle.com/en/cloud/saas/account-reconcile-cloud/suarc/admin_trans_match_overview_matching_engine_100x0f827b25.html — embasa: casamento 1:1, 1:N, N:1 e N:N com soma por origem, tolerâncias (faixa, percentual, percentual com teto), tolerância de data em calendário útil, não casar quando há candidatos ambíguos.
