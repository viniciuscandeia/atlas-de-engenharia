---
assunto: resiliencia-e-tolerancia-a-falhas
topico: analise-de-modos-de-falha-e-composicao-de-padroes
resumo: Como analisar modos de falha de um desenho, compor timeout, retentativa, circuit breaker, bulkhead, limitação e descarte na ordem certa, dimensionar a resiliência por risco e revisar a prontidão.
quando_ler: ao fechar o desenho de um sistema ou serviço novo, ao revisar a resiliência de uma arquitetura existente, ou ao encadear padrões de resiliência em uma chamada remota
relacionados: [resiliencia-e-tolerancia-a-falhas/01-fundamentos-de-resiliencia-e-confiabilidade, resiliencia-e-tolerancia-a-falhas/02-modos-de-falha-em-sistemas-distribuidos, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/11-rate-limiting-como-protecao, resiliencia-e-tolerancia-a-falhas/12-load-shedding, resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks, resiliencia-e-tolerancia-a-falhas/20-chaos-engineering]
---
# Análise de modos de falha e composição dos padrões de resiliência

## Conceitos

**Falha versus erro.** Erro é evento esperado na operação normal (entrada inválida, conflito de versão) e tratado pela lógica de negócio. Falha é evento inesperado que impede o componente de operar normalmente (partição de rede, disco cheio, dependência indisponível, sobrecarga) e exige desenho específico para a classe de falha. A análise de modos de falha trata de falhas.

**Modo de falha.** Maneira específica pela qual um componente ou dependência deixa de cumprir seu papel: indisponível, lento, retornando erro, retornando dado errado, aceitando e perdendo, parcialmente degradado. "Lento" é o modo mais perigoso: consome recursos do chamador por todo o prazo, enquanto "fora do ar" costuma falhar rápido.

**Análise de modos de falha e efeitos (FMEA/FMA).** Técnica estruturada: decompor o desenho em componentes e dependências, enumerar modos de falha de cada um, descrever o efeito no fluxo do usuário e no sistema, estimar severidade e probabilidade, definir detecção e mitigação, priorizar. É feita **antes** de construir (o custo de mudar o desenho é mínimo) e revisada com a operação real.

**Raio de impacto.** Extensão do dano de uma falha: quais serviços, clientes, regiões e processos de negócio são afetados.

**Dependência forte e fraca.** Forte: sem ela o fluxo não cumpre seu propósito. Fraca: sua ausência degrada uma funcionalidade, mas o fluxo principal continua. A classificação depende do **fluxo**, não do componente: o mesmo serviço pode ser forte no fluxo de checkout e fraco na navegação.

**Dependência escondida.** Dependência não declarada no desenho: DNS, relógio, emissão de certificado, resolução de configuração, descoberta de serviço, cache que virou obrigatório por acidente (cache de latência que na prática é cache de capacidade), serviço de autenticação.

**Composição de padrões.** Cada padrão (prazo, retentativa, circuit breaker, bulkhead, limitação, descarte, fallback) resolve um problema e introduz um custo. Empilhados, eles interagem: alguns se reforçam, outros se anulam ou se amplificam. A ordem de encadeamento define o comportamento.

**Princípios da teoria de sistemas complexos que sustentam a análise.** Sistemas complexos operam permanentemente degradados, com defeitos latentes; acidentes exigem vários fatores combinados, não uma causa raiz única; as defesas são em camadas; mudanças criam novos modos de falha; segurança é propriedade emergente do sistema inteiro, mantida continuamente, e não de um componente. Consequência prática: a análise nunca é "concluída", e remendos pós-incidente que só aumentam acoplamento pioram o conjunto.

## Regras

### Análise de modos de falha

1. **DEVE** priorizar e nomear os fluxos (de usuário e de sistema) por criticidade antes de analisar componentes. Porque: o efeito de uma falha só tem significado em relação a um fluxo; sem criticidade não há como decidir quanto mitigar.
2. **DEVE** decompor o desenho em componentes por camada (entrada, rede, computação, dados, armazenamento, serviços de apoio como autenticação, mensageria e segredos, saída) e sobrepor os fluxos para ver quais componentes cada passo usa. Porque: a lista de componentes sem fluxo esconde pontos únicos de falha.
3. **DEVE** mapear dependências internas e externas de cada passo do fluxo, incluindo as escondidas, registrando para cada uma: dono, disponibilidade prometida, limites de escala, comportamento sob falha e classificação forte ou fraca. Porque: a disponibilidade máxima do fluxo é limitada pelas dependências fortes em série.
4. **DEVE** analisar leitura e escrita separadamente. Porque: impacto e mitigação diferem (leitura pode vir de réplica ou cache; escrita pode ser enfileirada ou rejeitada).
5. **DEVE** considerar, para cada componente, no mínimo estes modos: indisponível, lento, erro intermitente, resposta incorreta ou parcial, sobrecarga, falha de zona e de região, configuração errada, erro de operador, manutenção planejada, ataque de negação de serviço e exaustão de recurso (conexões, threads, descritores, disco, cotas). Porque: lista fixa evita omissões por viés do analista.
6. **DEVE** registrar por linha: componente, modo, efeito no fluxo e no usuário, raio de impacto, severidade, probabilidade, detecção, mitigação, dono. Porque: sem detecção e dono a mitigação não é exercida.
7. **DEVE** testar dependências fracas com requisições que **travam**, não apenas que falham. Porque: dependência "opcional" lenta bloqueia o caminho crítico se não houver prazo e isolamento.
8. **DEVERIA** estimar probabilidade em escala qualitativa (muito baixa a alta) e severidade pelo efeito no fluxo; priorizar por severidade × probabilidade e documentar explicitamente as falhas aceitas sem mitigação além de redundância. Porque: mitigar eventos raríssimos custa mais que o risco.
9. **DEVERIA** realizar a análise com quem opera e com quem implementa, e repeti-la a cada mudança relevante de desenho, após incidentes e após experimentos de injeção de falhas ([20](./20-chaos-engineering.md)). Porque: o documento inicial é teórico; só a operação real o corrige.
10. **EVITAR** tratar a análise como entrega única ou como formulário preenchido por uma pessoa isolada. Porque: vira artefato obsoleto sem valor de decisão.

### Composição dos padrões em uma chamada remota

11. **DEVE** definir um prazo total (deadline) da operação na borda e propagá-lo; cada chamada a jusante usa o tempo restante, e o trabalho cujo prazo já estourou é descartado, não executado. Porque: sem prazo total, retentativas e filas somam tempos e trabalho inútil continua consumindo recursos depois que o cliente desistiu ([04](./04-timeouts-e-propagacao-de-prazos.md)).
12. **DEVE** aplicar timeout **por tentativa**, menor que o prazo total restante, e a retentativa **fora** do timeout. Porque: o timeout limita cada tentativa; a retentativa só repete se ainda houver orçamento de prazo.
13. **DEVE** encadear, de fora para dentro: fallback/degradação → prazo total → controle de admissão e limitação do lado cliente → retentativa com orçamento → bulkhead (limite de concorrência por dependência) → circuit breaker → timeout por tentativa → chamada. "Por fora" quer dizer que envolve: o padrão de fora vê só o resultado do que está dentro. Fallback fica por fora de tudo para mascarar a falha final. Porque: com bulkhead e disjuntor por dentro da retentativa, cada tentativa disputa vaga, consulta o circuito e alimenta sua contagem, e a vaga é devolvida durante o backoff; por fora, eles veriam a operação inteira como uma só chamada. Veja a nota minoritária sobre variações.
14. **DEVE** contar o tempo de espera por vaga no bulkhead e na fila contra o prazo total, e rejeitar imediatamente quando a vaga não vier a tempo. Porque: fila sem limite transforma sobrecarga em latência e depois em timeout em massa.
15. **DEVE** tratar "circuito aberto" e "rejeitado por limitação/bulkhead cheio" como erros **não retentáveis** no mesmo nível. Porque: retentar contra um circuito aberto ou contra um limite local reintroduz a carga que o padrão acabou de recusar.
16. **DEVE** retentar em **um único nível** da pilha de chamadas (normalmente o mais próximo do usuário ou o mais próximo da dependência, por decisão explícita) e nos demais níveis falhar rápido. Porque: retentativas em N camadas com k tentativas multiplicam a carga por k elevado a N sobre a camada inferior já em dificuldade (três tentativas em cinco camadas geram 243 vezes a carga).
17. **DEVE** limitar retentativas por um orçamento (fração das chamadas bem-sucedidas, em balde de fichas, ou teto por processo) além do limite por requisição, e usar backoff exponencial com jitter ([05](./05-retentativas-backoff-e-jitter.md)). Porque: com falha total, N retentativas fazem o sistema trabalhar 1+N vezes mais exatamente quando não pode.
18. **DEVE** retentar apenas operações idempotentes ou protegidas por chave de idempotência, e apenas erros potencialmente transitórios ([06](./06-idempotencia-conceito.md)). Porque: retentar efeito colateral não idempotente duplica ações; retentar erro permanente só gasta recursos.
19. **DEVE** definir o timeout de cada tentativa pelo percentil da latência da dependência que corresponda à taxa de falso timeout aceitável (por exemplo, p99,9 para 0,1%), ajustado para latência de rede. Porque: timeout alto desperdiça recursos; timeout baixo gera retentativas e tempestade de carga.
20. **DEVE** garantir que a soma do pior caso (tentativas × timeout + esperas de backoff + fila) caiba no prazo total do nível acima. Porque: timeouts internos maiores que o externo produzem trabalho órfão.
21. **DEVE** fazer o servidor descartar cedo (descarte por limite de requisições em voo ou por tempo de fila, com resposta distinta de sobrecarga) e fazer o cliente reagir à resposta de sobrecarga com recuo e sem retentativa imediata ([12](./12-load-shedding.md)). Porque: sem o sinal, o cliente interpreta sobrecarga como falha transitória e retenta.
22. **DEVE** isolar dependências fracas do caminho crítico com prazo curto, bulkhead próprio e fallback definido ([08](./08-bulkhead-e-isolamento-de-recursos.md), [13](./13-degradacao-graciosa-e-fallbacks.md)). Porque: dependência opcional não pode consumir o recurso compartilhado do caminho obrigatório.
23. **DEVERIA** deixar o circuito proteger principalmente as retentativas (primeira tentativa sempre sai; retentativa só sai com o circuito fechado ou com orçamento) quando há muitos clientes pequenos. Porque: disjuntores independentes por cliente abrem cedo demais com amostra pequena e alternam entre dois modos.
24. **DEVERIA** usar limites de concorrência adaptativos no servidor, em vez de apenas taxas fixas por cliente, para o descarte. Porque: a capacidade real varia com custo da requisição e saúde das dependências.
25. **EVITAR** fallback que chama outro serviço remoto sujeito às mesmas falhas, ou que roda raramente e nunca foi exercitado. Porque: o fallback vira a próxima falha em cascata e quebra justo quando é necessário.
26. **EVITAR** combinar chamada síncrona com fila interna ilimitada antes do bulkhead. Porque: a fila anula o limite de concorrência.
27. **EVITAR** mecanismos que alternam modo (circuito, descarte binário) sem teste dos dois modos. Porque: comportamento modal raro é onde moram as falhas de recuperação lenta.

### Proporcionalidade

28. **DEVE** ligar o nível de resiliência de cada fluxo e componente à criticidade do fluxo, ao objetivo de nível de serviço e ao custo ([20](./20-chaos-engineering.md) trata de validação; o custo detalhado fica no tópico dedicado em `../custo-e-eficiencia/`). Porque: resiliência máxima em tudo é inviável e cria complexidade que ela própria falha.
29. **DEVE** alinhar a disponibilidade e a recuperação das dependências fortes às metas do próprio serviço, ou reduzir o número de dependências fortes. Porque: a disponibilidade composta de n dependências fortes em série é o produto das disponibilidades.
30. **DEVERIA** começar pelo mínimo comum a todo cliente remoto (prazo, timeout, retentativa limitada, falha rápida, limites de recurso) e adicionar bulkhead, disjuntor, redundância e degradação conforme a análise indicar. Porque: o mínimo comum elimina a maior parte dos incidentes recorrentes a custo baixo.
31. **EVITAR** adicionar padrão sem uma linha da análise de falhas que o justifique. Porque: padrão sem motivo é configuração a mais para errar e comportamento a mais para testar.

### Prontidão e revisão

32. **DEVE** conduzir uma revisão de prontidão para produção sobre tolerância a falhas antes do lançamento, com perguntas objetivas e respostas registradas (ver Checklist). Porque: lançamento é o momento em que as suposições do desenho encontram tráfego real.
33. **DEVE** testar cada componente até quebrar (rampa gradual e pico súbito) e verificar que ele descarta carga em vez de cair e volta ao normal sem intervenção humana. Porque: comportamento sob sobrecarga não se deduz do código.
34. **DEVE** verificar o reinício em massa e a partida a frio (caches vazios, conexões a abrir, clientes reconectando em bloco). Porque: a recuperação costuma falhar mais que a falha original.
35. **DEVERIA** manter o conhecimento da análise ligado à operação: cada modo de falha com detecção e runbook apontados (ver [12 de observabilidade e operação](../observabilidade-e-operacao/)). Porque: mitigação sem detecção nem procedimento não é exercida.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A dependência é forte no fluxo | Alinhar sua meta de disponibilidade e recuperação à do serviço; considerar redundância, caminho alternativo ou remover a dependência | Tratá-la como fraca: prazo curto, bulkhead próprio, fallback |
| A dependência é fraca e o fallback é barato (omitir recurso, valor em cache, padrão) | Fallback local, sem chamada remota | Falhar a funcionalidade com mensagem clara, sem derrubar o fluxo |
| A operação é idempotente e a falha tende a ser transitória | Retentar com backoff, jitter e orçamento, em um nível | Não retentar; exigir chave de idempotência antes de habilitar |
| Já existe retentativa em outra camada | Desligar nesta camada e propagar o erro | Habilitar aqui, com orçamento |
| Muitos clientes pequenos (processos curtos, instâncias efêmeras) | Orçamento de retentativas compartilhado ou limitação no servidor; disjuntor só como guarda de retentativas | Disjuntor local por cliente com amostra suficiente |
| Dependência compartilhada por fluxos de criticidades diferentes | Bulkhead por criticidade ou por cliente | Pool único com limite alto, aceitando a contenção |
| Servidor próximo da saturação | Descartar cedo com sinal de sobrecarga e priorizar tráfego crítico | Enfileirar com limite curto e descarte por idade |
| Falha com probabilidade muito baixa e redundância já cobre | Aceitar e registrar | Mitigar na medida do custo do risco |
| Falha de alta severidade e média ou alta probabilidade | Mitigar, detectar e testar com injeção de falhas | Registrar como risco aceito com dono |
| Retentativa e circuito ambos desejados | Retentativa com orçamento por fora do circuito ([07](./07-circuit-breaker.md)); circuito aberto encerra a sequência | Só orçamento de retentativa quando o circuito for difícil de testar |
| Prazo restante menor que a latência mínima útil da dependência | Falhar imediatamente | Executar a tentativa com o menor entre o timeout normal e o prazo restante |

> Nota (posição minoritária): parte da literatura de operação em larga escala desaconselha o circuito aberto "global" por seu comportamento modal (difícil de testar, recuperação lenta) e prefere orçamento de retentativas por balde de fichas, que é gradual. A posição dominante em bibliotecas e livros de estabilidade mantém o disjuntor como padrão de primeira classe. Este tópico adota ambos, com preferência pelo orçamento quando há muitos clientes pequenos.

> Nota (posição minoritária): há variação sobre a ordem exata. **Disjuntor por fora da retentativa**: vale quando se quer que o circuito julgue a operação inteira e conte só a falha que sobrevive às retentativas; em troca, ele recebe uma amostra por operação, demora mais a abrir e não interrompe a sequência em curso. **Bulkhead por fora da retentativa**: vale quando o limite deve ser de operações, não de chamadas em voo; a vaga fica presa durante o backoff e o limite precisa ser maior. Nas duas, a espera por vaga conta no prazo e a rejeição não é retentada.

> Nota (posição minoritária): matrizes de FMEA com notas numéricas de severidade, ocorrência e detecção (número de prioridade de risco) vêm da engenharia de manufatura. Em software, a escala qualitativa e a priorização por efeito no fluxo são o uso corrente; use pontuação numérica só se a organização já a adota.

## Checklist

**Ao planejar**

- [ ] Fluxos de usuário e de sistema listados e ordenados por criticidade, com objetivo de nível de serviço de cada um.
- [ ] Desenho decomposto por camada; fluxos sobrepostos aos componentes; pontos únicos de falha marcados.
- [ ] Dependências internas e externas, incluindo escondidas (nomes, relógio, certificados, configuração, autenticação, descoberta), com dono e comportamento sob falha.
- [ ] Cada dependência classificada como forte ou fraca por fluxo; metas das fortes alinhadas às do serviço.
- [ ] Tabela de modos de falha preenchida: componente, modo (incluindo lento e resposta incorreta), efeito, raio de impacto, severidade, probabilidade, detecção, mitigação, dono.
- [ ] Leitura e escrita analisadas separadamente.
- [ ] Prazo total definido na borda e regra de propagação do prazo restante.
- [ ] Um único nível de retentativa por caminho de chamada, decidido e documentado; orçamento de retentativas definido.
- [ ] Ordem de encadeamento dos padrões definida e registrada para cada tipo de chamada remota (padrão: regra 13).
- [ ] Limites de recurso por dependência (concorrência, filas, conexões) com valores justificados.
- [ ] Fallbacks de cada dependência fraca descritos, locais e sem chamada remota quando possível.
- [ ] Nível de resiliência por fluxo justificado por risco e custo; falhas aceitas registradas com dono.

**Ao revisar**

- [ ] Alguma chamada remota sem timeout, ou com timeout padrão da biblioteca nunca verificado?
- [ ] Soma do pior caso (tentativas × timeout + backoff + espera de fila) cabe no prazo da camada superior?
- [ ] Há retentativa em mais de uma camada do mesmo caminho?
- [ ] Existe orçamento ou teto agregado de retentativas, ou só limite por requisição?
- [ ] Erros de circuito aberto, bulkhead cheio e sobrecarga estão excluídos da retentativa?
- [ ] Operações retentadas são idempotentes?
- [ ] Dependência fraca foi testada com respostas que travam?
- [ ] Filas, pools, resultados de consulta e pedidos em voo são limitados?
- [ ] O servidor descarta cedo sob saturação e sinaliza sobrecarga distintamente?
- [ ] O fallback foi exercitado recentemente e não depende dos mesmos modos de falha?
- [ ] Reinício em massa, partida a frio e reconexão simultânea de clientes foram testados?
- [ ] Teste até quebrar mostrou descarte em vez de queda e retorno automático ao normal?
- [ ] Cada falha mitigada tem detecção, alerta e procedimento apontados, e o monitoramento do próprio monitoramento existe?
- [ ] Redundância cobre falha de máquina, rack, zona e (quando exigido) região, e a restauração de dados foi ensaiada?
- [ ] Mudanças de configuração, dados e código têm liberação gradual e reversão?
- [ ] A tabela de modos de falha foi atualizada após o último incidente ou mudança de desenho?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Chamada remota sem timeout ou com timeout "infinito" por padrão | Prazo total e timeout por tentativa em toda chamada; lint ou revisão obrigatória |
| Retentativa em cliente, em gateway, em serviço intermediário e em biblioteca de acesso ao mesmo recurso | Um único nível de retentativa; demais camadas falham rápido |
| Tempestade de retentativas após pequena falha; carga a jusante bem acima do tráfego de entrada | Orçamento de retentativas, backoff com jitter, circuito protegendo retentativas |
| Todas as threads ou conexões presas aguardando uma dependência lenta (threads bloqueadas) | Timeout, bulkhead por dependência, falha rápida |
| Dependência "opcional" derruba o fluxo quando lenta | Prazo curto, isolamento, fallback local, teste com resposta travada |
| Fila interna ilimitada antes do limite de concorrência | Fila curta com descarte por idade ou por tamanho |
| Timeouts internos maiores que o externo; trabalho continua após o cliente desistir | Propagar prazo restante e cancelamento; checar o prazo antes de cada etapa |
| Fallback que chama outro serviço remoto ou nunca é executado | Fallback local, estático ou em cache; exercitar regularmente em parte da frota |
| Cache que passou a ser obrigatório (frio causa colapso) | Tratar como capacidade; sobreprovisionar, aquecer, subir carga gradualmente |
| Cliente que reage a erro de sobrecarga com retentativa imediata | Sinal de sobrecarga não retentável, recuo no cliente |
| Autoataque: promoção, campanha ou lote interno gera pico que o próprio sistema não suporta | Aviso prévio entre equipes, limitação, orçamento de capacidade, jitter em agendamentos |
| Efeito manada: expiração simultânea de cache, reinício simultâneo, tarefas agendadas no mesmo segundo | Jitter ou deslocamento fixo por instância, coalescência de requisições, expiração escalonada |
| Capacidades desbalanceadas: camada de entrada escala, banco ou serviço de apoio não | Limites de concorrência por camada alinhados; descarte na entrada compatível com a capacidade do gargalo |
| Resultados ilimitados de consulta ou resposta | Paginação, teto de tamanho, limite de tempo |
| Análise de falhas feita uma vez e esquecida | Revisão a cada mudança, incidente e experimento |
| Pós-incidente que adiciona mais padrões sem remover causa e sem teste | Reavaliar a tabela de modos de falha; remover acoplamento antes de adicionar mecanismo |
| Mesma configuração de resiliência copiada para todo serviço | Perfis por criticidade; valores derivados da latência real da dependência |
| Disjuntor ou descarte nunca testado em seus dois modos | Testar abertura, meio-aberto e recuperação com injeção de falhas |
| Um único ponto compartilhado (autenticação, configuração, nomes) sem plano de degradação | Cache local com validade, estabilidade estática, caminho de decisão sem consulta remota |

## Exemplo agnóstico

Tabela de modos de falha de um fluxo "finalizar pedido" (trecho):

```
fluxo: finalizar_pedido            criticidade: alta        objetivo: 99,9% / 30 dias

componente        modo                   efeito no fluxo              sev  prob   detecção              mitigação                                dono
servico_catalogo  lento (p99 > 5 s)      exibir itens demora          med  alta   latência p99          prazo 300 ms, bulkhead próprio,          time_catalogo
                                                                                                        fallback: último preço em cache local
servico_estoque   indisponível           reserva impossível           alta med   taxa de erro          falha rápida; aceitar pedido com         time_estoque
                                                                                                        reserva posterior (fila), se negócio permitir
servico_pagamento erro intermitente      cobrança falha parcial       alta med   taxa de erro          retentativa só com chave de idempotência, time_pagamento
                                                                                                        orçamento 10%, um nível, circuito protege
                                                                                                        retentativas
servico_recomend. travado (não responde) página principal bloqueada   med  baixa  fila/threads ocupadas bulkhead 5 conc., prazo 100 ms, fallback:     time_recomend.
                                                                                                        omitir bloco
banco_pedidos     escrita lenta          pedidos represados           alta baixa  latência de escrita   limite de concorrência, descarte por idade, time_dados
                                                                                                        resposta de sobrecarga distinta
autenticacao      indisponível           ninguém entra                alta baixa  taxa de erro          sessões válidas por tempo limitado,      time_identidade
                                                                                                        validação local de credencial
(aceito)          falha regional dupla   fluxo indisponível           alta muito  -                     risco aceito até a revisão semestral     arquiteto
                                                                          baixa
```

Cadeia da chamada ao serviço de pagamento (de fora para dentro):

```
funcao cobrar(pedido, prazo_total):
    tentar:
        retorna com_prazo(prazo_total) {                     // prazo propagado da borda
            admitir_ou_rejeitar(limite_cliente)              // lança LimiteExcedido
            para tentativa em 1..MAX_TENTATIVAS (=3):
                resultado = tentar_uma_vez(pedido)           // CircuitoAberto, BulkheadCheio e PrazoEsgotado
                                                             // saem do laço: não são retentados
                se resultado.ok: orcamento.depositar(0,1); retorna resultado
                se resultado.erro_permanente: retorna resultado       // ex.: cobrança recusada; não é indisponibilidade
                se resultado.sobrecarga: lançar ErroFinal             // servidor pediu recuo; não retenta
                se tentativa == MAX_TENTATIVAS: lançar ErroFinal
                espera = backoff_exponencial_com_jitter(tentativa)
                se prazo_restante <= espera + timeout_min: lançar PrazoEsgotado
                se não orcamento.consumir(1): lançar ErroFinal        // orçamento de retentativas esgotado
                dormir(espera)                                        // sem reter vaga
        }
    capturar LimiteExcedido, CircuitoAberto, PrazoEsgotado, BulkheadCheio, ErroFinal:
        // uma tentativa anterior pode ter cobrado sem responder: a fila repete com a MESMA chave
        retorna fallback_local(pedido, chave_idempotencia = pedido.id)   // "pagamento pendente" + cobrança enfileirada

funcao tentar_uma_vez(pedido):
    vaga = bulkhead_pagamento.obter(espera_max = min(50ms, prazo_restante))   // lança BulkheadCheio
    tentar:
        se prazo_restante < timeout_min: lançar PrazoEsgotado
        // o disjuntor consulta o estado, chama e registra o resultado de cada tentativa (tópico 07;
        // o erro de circuito aberto devolvido lá é lançado aqui);
        // erro permanente não conta como falha; timeout e sobrecarga contam
        retorna circuito_pagamento.chamar(                                    // lança CircuitoAberto
            () => chamar(pagamento, chave_idempotencia = pedido.id,
                         timeout = min(timeout_tentativa, prazo_restante)))
    finalmente:
        vaga.liberar()
```

Perguntas de revisão de prontidão para este fluxo (resposta registrada, com dono e data):

```
1. Qual o prazo total e o pior caso da soma tentativas × timeout + backoff?
2. Quem mais, acima desta chamada, retenta? (resposta esperada: ninguém)
3. O que o usuário vê se pagamento está fora por 10 minutos? Isso foi testado?
4. O que acontece na reinicialização simultânea de todas as instâncias do serviço de pagamento?
5. Quais métricas e alertas indicam circuito aberto, orçamento esgotado e bulkhead cheio?
```

## Referências

**Livros**

- Michael T. Nygard, *Release It! Design and Deploy Production-Ready Software*, 2ª ed., Parte "Create Stability" (antipadrões e padrões de estabilidade) e Parte "Design for Production" — https://pragprog.com/titles/mnee2/release-it-second-edition/ — embasa: catálogo de antipadrões (pontos de integração, reação em cadeia, falha em cascata, threads bloqueadas, autoataque, efeitos de escala, capacidades desbalanceadas, efeito manada, multiplicador de força, respostas lentas, resultados ilimitados) e padrões (timeouts, circuit breaker, bulkheads, fail fast, descarte de carga, contrapressão, governor). Só o índice oficial foi aberto; o texto dos capítulos não foi aberto: citado por conhecimento consolidado (capítulos 4 e 5), com confirmação pelas fontes abertas abaixo.
- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 22 "Addressing Cascading Failures" — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: limite e orçamento de retentativas, evitar retentativas em camadas, prazos e propagação, descarte de carga, degradação graciosa, teste até a falha, partida a frio e dependências não críticas fora do caminho crítico.
- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 27 "Reliable Product Launches at Scale" (lista de verificação de lançamento) — https://sre.google/sre-book/launch-checklist/ — embasa: perguntas de revisão de prontidão sobre arquitetura, dependências, capacidade, modos de falha e liberação.

**Artigos/papers**

- Richard I. Cook, *How Complex Systems Fail* — https://how.complexsystems.fail/ — embasa: acidentes sem causa raiz única, defeitos latentes, defesas em camadas, segurança como propriedade emergente, mudança como fonte de novos modos de falha.

**Blogs**

- Marc Brooker, *Fixing retries with token buckets and circuit breakers* — https://brooker.co.za/blog/2022/02/28/retries.html — embasa: amplificação por retentativa (1+N), orçamento por balde de fichas, disjuntor protegendo apenas retentativas, comportamento modal e limitações com muitos clientes pequenos.
- Amazon Builders' Library, *Timeouts, retries, and backoff with jitter* — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: multiplicação de carga por retentativas em várias camadas (243x), retentativa em um único ponto, escolha do timeout por percentil, jitter, quando não retentar, ressalvas sobre disjuntores.

**Sites/guias de referência**

- Microsoft Azure Well-Architected Framework, Reliability, *Architecture strategies for performing failure mode analysis* — https://learn.microsoft.com/en-us/azure/well-architected/reliability/failure-mode-analysis — embasa: processo de FMA (fluxos, decomposição, dependências, pontos de falha, mitigação, detecção, documentação), distinção entre falha e erro, dependências fortes e fracas, priorização por severidade e probabilidade, tabela de exemplo.
- Resilience4j, "Getting started" (ordem dos decoradores) — https://resilience4j.readme.io/docs/getting-started-3 — embasa: ordem padrão com a retentativa envolvendo o disjuntor, e a ordem inversa como opção configurável.
- Microsoft Learn, "Build resilient HTTP apps: Key development patterns" — https://learn.microsoft.com/en-us/dotnet/core/resilience/http-resilience — embasa: cadeia padrão, de fora para dentro: limite de concorrência, prazo total, retentativa, disjuntor, timeout por tentativa; na cadeia com requisições redundantes, o limite de concorrência fica dentro da repetição, antes do disjuntor.
- Azure Architecture Center, "Circuit Breaker pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker — embasa: retentativa que invoca a operação através do disjuntor e desiste quando ele indica falha não transitória.
