---
assunto: sistemas-distribuidos-e-consistencia
topico: conflitos-em-replicacao-multi-lider-e-sem-lider
resumo: Como detectar escritas concorrentes aceitas em várias réplicas e como resolvê-las (ou preveni-las) sem perder dados em silêncio.
quando_ler: ao permitir escrita em mais de uma réplica ou região, ao escolher "última escrita vence" como política, ao modelar remoção, unicidade ou invariantes sob escrita concorrente
relacionados: [sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade, sistemas-distribuidos-e-consistencia/02-relogios-fisicos-e-incerteza-de-tempo, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/19-crdts, sistemas-distribuidos-e-consistencia/20-sincronizacao-offline-e-local-first, sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes, sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, banco-de-dados/17-replicacao-e-replicas-de-leitura]
---
# Detecção e resolução de conflitos em replicação multi-líder e sem líder

## Conceitos

**Escrita aceita em mais de um ponto.** Em replicação com líder único, toda escrita passa por um nó que impõe uma ordem total; não há conflito de escrita, só atraso de réplica (ver [../banco-de-dados/17-replicacao-e-replicas-de-leitura.md](../banco-de-dados/17-replicacao-e-replicas-de-leitura.md)). Em **multi-líder** (vários nós, tipicamente um por região ou datacenter, aceitam escrita e replicam entre si de forma assíncrona) e em **sem líder** (qualquer réplica da chave aceita escrita e o cliente ou um coordenador usa [quóruns](./09-quoruns.md)), duas escritas podem ser aceitas sem que nenhuma conheça a outra. A ordem total desaparece e algo precisa substituí-la.

**Concorrente não é "simultâneo no relógio".** Duas escritas são **concorrentes** quando nenhuma delas dependia causalmente da outra: o autor de cada uma não tinha visto o resultado da outra. Duas escritas separadas por horas podem ser concorrentes (partição, réplica atrasada, dispositivo isolado); duas escritas no mesmo milissegundo podem ser sequenciais (a segunda leu a primeira). A pergunta correta é "B partiu de um estado que já continha A?", e não "B tem timestamp maior?". Ferramentas de causalidade estão em [03-relogios-logicos-e-causalidade](./03-relogios-logicos-e-causalidade.md); aqui só se usa o resultado.

**Conflito.** Estado em que duas ou mais versões concorrentes do mesmo item existem e o sistema precisa decidir o valor convergente. Há três níveis, em ordem crescente de dificuldade:

1. **Escrita-escrita no mesmo item:** duas versões do mesmo registro.
2. **Conflito semântico entre itens:** duas escritas em itens diferentes que, juntas, violam uma regra (dois cadastros com o mesmo e-mail em réplicas distintas; duas reservas do último assento; saldo negativo por dois saques). Nenhuma comparação de versões de um único item detecta isso.
3. **Conflito de remoção:** remoção concorrente com atualização, ou remoção que "volta" porque uma réplica atrasada ainda guarda o item.

**Detecção sintática × semântica.** Detecção *sintática* declara conflito entre quaisquer duas operações concorrentes, sem conhecer o significado delas: é genérica e conservadora (gera falsos conflitos). Detecção *semântica* usa pré-condições da aplicação (dois agendamentos da mesma sala só conflitam se os horários se sobrepõem): é precisa e específica por domínio. O mesmo vale para resolução: sintática (escolher uma versão por regra mecânica) ou semântica (combinar versões com lógica de negócio).

**Quando o conflito é detectado.** Em líder único, no momento da escrita (a transação aborta ou espera). Em multi-líder e sem líder, em geral **depois**, de forma assíncrona, quando as réplicas trocam dados: o usuário que causou o conflito já recebeu confirmação e pode nem estar presente. Consequência de projeto: a resolução não pode "perguntar ao autor" como padrão; deve ser automática, ou o conflito precisa ser exposto como estado de dados que alguém resolverá depois.

**Por que se aceita o custo.** Escrita em vários pontos compra três coisas: escrita local de baixa latência por região, continuidade de escrita durante falha de enlace entre regiões ou de um nó, e tolerância à queda de um datacenter inteiro. O custo é exatamente este tópico: detectar, resolver e raciocinar sobre estados divergentes. A frequência real de conflito costuma ser baixa quando o desenho evita concorrência no mesmo item (uma medição publicada em um serviço de carrinho em produção mostrou cerca de 99,94% das leituras vendo uma única versão), e o aumento de versões divergentes vem mais do número de escritores concorrentes (inclusive programas automáticos) do que de falhas.

**Instabilidade como pano de fundo.** Trabalho clássico sobre replicação "atualizar em qualquer lugar" com propagação preguiçosa mostra que a taxa de reconciliações cresce rapidamente com o número de réplicas e a taxa de escrita, levando a "delírio do sistema" (réplicas que divergem sem conserto automático). A saída proposta ali é restringir o que pode ser escrito concorrentemente (operações comutativas, propriedade por nó), o que se alinha às regras de prevenção abaixo.

### Metadados de causalidade

- **Timestamp físico por escrita.** Barato, mas impõe ordem total sobre escritas que eram concorrentes (ver [02-relogios-fisicos-e-incerteza-de-tempo](./02-relogios-fisicos-e-incerteza-de-tempo.md)). Não detecta conflito: descarta a "perdedora". Se relógios divergem, um cliente com relógio sistematicamente atrasado nunca vê suas escritas vencerem, e um com relógio adiantado sempre vence.
- **Vetor de versões (por réplica).** Lista de pares (identificador de réplica, contador). Compara-se dois vetores: se todos os contadores de A são menores ou iguais aos de B, A é ancestral de B e pode ser descartada (reconciliação sintática, sem perda); se cada um tem algum contador maior, as versões são concorrentes. O cliente devolve, na escrita, o **contexto** que recebeu na leitura; é isso que permite ao servidor saber o que a escrita "viu".
- **Vetor por cliente.** Detecta corretamente, mas o tamanho cresce com o número de clientes (milhões); inviável.
- **Vetor por servidor com escrita coordenada por qualquer réplica.** Quando dois clientes escrevem concorrentemente na mesma réplica com o mesmo contexto, um contador por réplica pode fazer a segunda escrita parecer descendente da primeira e **sobrescrevê-la** (atualização perdida) ou, na variante conservadora, criar falsos conflitos.
- **Vetor de versões pontilhado (dotted).** Acrescenta ao vetor um único ponto (réplica, contador) que identifica exatamente o evento da escrita. Captura causalidade por completo, sem perder atualizações e sem falsos conflitos, com tamanho limitado pelo grau de replicação e não pelo número de clientes.
- **Truncamento.** Para limitar tamanho, alguns sistemas removem o par mais antigo quando o vetor passa de um limiar (valor de exemplo na fonte: 10). Isso torna imprecisa a relação de descendência e pode gerar falsos conflitos ou perda de informação causal. Aceitável só quando o número de coordenadores distintos por chave é naturalmente pequeno.

## Regras

1. **DEVE** decidir, por tipo de dado, se escrita em vários pontos é necessária. Porque: cada ponto de escrita adicional multiplica os estados divergentes que a aplicação precisa saber tratar; se latência local e disponibilidade em partição não são requisitos reais, líder único evita todo este tópico.
2. **DEVE** preferir **evitar o conflito por desenho** antes de resolvê-lo: dar a cada item um único "dono" de escrita (região de origem do usuário, partição por chave com líder fixo, escritor único por agregado) e rotear escritas do item sempre ao dono. Porque: o conflito que não ocorre não precisa de política, não perde dado e não exige tratamento semântico; é a estratégia mais simples e a mais recomendada nas fontes.
3. **DEVE** tratar a posse como mutável com cuidado: se o dono muda (failover, usuário viaja, região cai), há uma janela em que duas réplicas aceitam escrita para o mesmo item e o conflito volta. Porque: "evitar por desenho" falha exatamente nas transições; o desenho precisa de política de resolução também para elas.
4. **DEVE** classificar cada tipo de dado em uma destas categorias antes de escolher a política: (a) imutável ou escrito uma vez (nenhum conflito possível, desde que o identificador seja único); (b) valor completo substituível, onde perder a escrita concorrente é aceito; (c) valor que acumula contribuições (conjuntos, contadores, listas), que exige fusão; (d) valor com invariante entre itens (unicidade, saldo, capacidade), que exige coordenação ou compensação. Porque: não existe uma política universal; a escolha certa é função da semântica do dado.
5. **DEVE** detectar concorrência por metadados de causalidade (vetor de versões, preferencialmente pontilhado), e não por comparação de timestamps físicos, sempre que a perda de uma escrita não for aceitável. Porque: timestamps ordenam o que era concorrente e descartam uma das versões sem avisar.
6. **DEVE** exigir que o cliente devolva o contexto de causalidade lido ao escrever (leia-modifique-escreva com contexto), e rejeitar ou tratar como concorrente escrita sem contexto onde o dado é mutável. Porque: sem contexto, o servidor não distingue "substituir o que li" de "escrever às cegas", e cria irmãs falsas ou sobrescreve.
7. **DEVE** documentar, para cada tipo de dado com última-escrita-vence, o que se perde e por que é aceitável. Porque: a perda é silenciosa; sem registro, ninguém sabe que é uma decisão e não um defeito.
8. **DEVERIA** usar última-escrita-vence apenas quando se cumpre pelo menos uma destas condições: o dado é imutável ou cada escrita carrega o estado completo e correto, sem depender do que foi lido antes; a perda de uma escrita concorrente é negligenciável para o negócio (sessão, preferência de exibição, marca de "visto por último"); só o dono do item o altera. Porque: nessas condições, "a mais recente" é uma resposta correta ou inofensiva; fora delas, a política descarta trabalho legítimo.
9. **DEVERIA**, quando usar timestamp, tratar a desordem de relógio como parte do desenho: usar relógio híbrido ou lógico com desempate determinístico (identificador de réplica) e nunca depender de relógio de cliente. Porque: o resultado precisa ser o mesmo em todas as réplicas e o relógio de cliente é arbitrário.
10. **DEVE** garantir que a função de resolução seja **determinística e independente da ordem de chegada**: dado o mesmo conjunto de versões, todas as réplicas produzem o mesmo resultado. Preferir funções **associativas, comutativas e idempotentes** (união, máximo, soma de contribuições identificadas). Porque: as versões chegam em ordens diferentes a réplicas diferentes e a mesma versão pode chegar mais de uma vez (reenvio); sem essas propriedades as réplicas divergem para sempre. Tipos de dados que convergem por construção estão em [19-crdts](./19-crdts.md).
11. **DEVE** que a função de resolução não dependa de relógio local, aleatoriedade, estado externo mutável ou ordem de execução. Porque: cada réplica a executa em momento e ambiente diferentes e o resultado precisa ser idêntico.
12. **DEVE**, quando o sistema mantém **versões irmãs** (todas as versões concorrentes preservadas), entregar todas ao leitor com o contexto combinado e exigir que a escrita seguinte, feita com esse contexto, substitua o conjunto. Porque: a escrita com contexto combinado afirma "vi todas"; é o mecanismo que colapsa as irmãs em uma versão.
13. **DEVERIA** fundir irmãs **na escrita** (o servidor aplica a função de fusão quando recebe a segunda versão) quando a regra é automática e simples, e **na leitura** (o leitor recebe as irmãs e funde, gravando o resultado de volta) quando a regra precisa de contexto que só a aplicação tem ou a escrita precisa ser barata. Porque: fusão na escrita dá leituras simples e custo na escrita; fusão na leitura mantém a escrita sempre aceita, mas empurra a complexidade e o custo para cada leitor e deixa irmãs acumularem se ninguém lê.
14. **DEVE** limitar o crescimento de irmãs (alerta por número de versões por item, resolução de fundo, política de teto) e tratar leitura que devolve mais de uma versão como caminho normal, não exceção. Porque: escritores automáticos concorrentes e partições longas produzem dezenas de irmãs; código que assume "uma versão" quebra em produção.
15. **DEVE** tratar remoção como escrita com identidade e causalidade: registrar uma **lápide** (marca de remoção com versão) em vez de apagar o item, e só descartar a lápide depois de ter certeza de que todas as réplicas a viram, ou depois de uma janela maior que o atraso máximo tolerado de qualquer réplica. Porque: se uma réplica apaga item e metadados, uma réplica atrasada pode reintroduzi-lo, ou a réplica que apagou não consegue decidir se uma atualização é mais nova que a remoção (ambiguidade atualização/remoção).
16. **DEVE** definir explicitamente o resultado de remoção concorrente com atualização: (a) remoção vence, (b) atualização vence (o item "ressuscita" com o novo conteúdo), ou (c) mantém ambos como irmãs. Porque: sem regra, o resultado depende da ordem de chegada; fusão ingênua por união de versões faz itens removidos reaparecerem (comportamento observado em carrinho de compras com fusão por união).
17. **DEVE** dimensionar a retenção de lápides pelo pior atraso de réplica e pelo tempo máximo de partição, com reparo ativo ([07-consistencia-eventual-na-pratica](./07-consistencia-eventual-na-pratica.md)): réplica que ficou ausente por mais que a retenção deve ser reconstruída do zero, não reintegrada. Porque: lápide descartada cedo equivale a apagar sem metadados; o dado removido volta com a réplica antiga.
18. **DEVE** tratar **unicidade e invariantes entre itens** como problemas que nenhuma resolução de versões resolve: escolher entre (a) rotear toda escrita da chave de unicidade a um único dono, (b) reservar o recurso antes (consulta a uma autoridade, ver [16-reserva-reconciliacao-e-invariantes-entre-servicos](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md)), (c) aceitar a violação e **compensar** depois, com detecção por varredura e ação de negócio definida, ou (d) confluência: manter o invariante apenas se ele for preservado por qualquer ordem das operações ([17-coordenacao-minima-e-monotonicidade](./17-coordenacao-minima-e-monotonicidade.md)). Porque: restrições de unicidade e de saldo são verificadas localmente em cada réplica, e duas réplicas podem aceitar valores que só em conjunto violam a regra.
19. **DEVERIA** modelar operações como **intenções com pré-condição** (reservar assento 12A se estiver livre; debitar 50 se o saldo permitir), com uma ação alternativa para quando a pré-condição falha ao ser reavaliada na ordem final. Porque: detecção e resolução semânticas por operação evitam falsos conflitos e codificam a regra de negócio onde ela pode ser executada deterministicamente em todas as réplicas.
20. **DEVE**, em topologia multi-líder, impedir laços de propagação: toda escrita carrega o identificador do líder de origem e um líder não reenvia escrita que veio dele. Porque: em topologias circulares ou com vários caminhos, a mesma escrita circula indefinidamente ou é aplicada duas vezes.
21. **DEVERIA** preferir topologia **todos-com-todos** (ou malha parcial com redundância) a circular ou estrela para propagação de escritas. Porque: circular e estrela têm ponto único de falha na propagação (um nó caído interrompe o fluxo até reconfiguração manual) e aumentam a latência de convergência.
22. **DEVE**, em topologia todos-com-todos, ter metadados de causalidade na replicação: sem eles, uma escrita que depende de outra (atualizar um registro recém-criado) pode chegar a uma réplica **antes** da criação, por caminhos de rede com latências diferentes, e ser aplicada a um registro inexistente. Porque: a replicação assíncrona entre pares não preserva ordem causal; apenas ordenar por timestamp de origem não basta quando relógios divergem, e é necessário rastrear dependências (vetor de versões ou "aplicar só quando as dependências já foram aplicadas").
23. **EVITAR** comparar timestamps de réplicas diferentes como se fossem comparáveis sem estratégia explícita de relógio. Porque: a diferença de relógio entre máquinas é maior que o intervalo entre escritas que se quer ordenar.
24. **EVITAR** "resolver" conflito tornando a escrita síncrona entre todas as réplicas depois da falta. Porque: sincronia entre líderes elimina o motivo de ter vários líderes; se o requisito é consistência forte, usar consenso ([12-consenso-e-maquina-de-estados-replicada](./12-consenso-e-maquina-de-estados-replicada.md)) ou líder único.
25. **DEVE** testar com partição, relógio dessincronizado, reenvio e reordenação de mensagens, e verificar após a cura que **toda escrita confirmada ou está presente no estado final ou foi descartada por uma regra declarada**. Porque: os defeitos desta área só aparecem sob concorrência e falha; teste de caminho feliz não os encontra.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Latência local de escrita e disponibilidade em partição não são requisitos | Líder único; ignore este tópico | Escrita em vários pontos, com política por tipo de dado |
| Cada item tem naturalmente um autor ou região de origem | Partição de autoria: só o dono escreve; réplicas fora do dono só leem | Passe para detecção e resolução |
| Dado é imutável ou escrito uma vez com identificador único | Sem política de conflito; garanta unicidade do identificador | Classifique o dado (regra 4) |
| Cada escrita carrega o estado completo e perder a concorrente é aceitável | Última-escrita-vence com relógio híbrido e desempate determinístico; documente a perda | Preserve versões irmãs |
| Dado acumula contribuições independentes (itens, curtidas, marcas) | Função de fusão associativa, comutativa e idempotente, ou tipo convergente por construção | Fusão com lógica de negócio sobre irmãs |
| Fusão precisa de contexto de negócio ou de decisão humana | Preserve irmãs, entregue ao leitor com contexto, fusão na leitura | Fusão automática na escrita |
| Regra de fusão é simples e total (nunca falha) | Fusão no servidor ao receber a versão concorrente | Fusão na leitura |
| Há remoção | Lápide versionada, regra explícita para remoção × atualização, retenção dimensionada | Nunca apague item e metadados de uma vez |
| Há restrição de unicidade ou invariante entre itens | Dono único da chave, reserva prévia, ou compensação com detecção | Não deixe a restrição só no banco local da réplica |
| Invariante é preservado por qualquer ordem de operações | Aceite escrita local sem coordenação | Coordene ou compense |
| Topologia precisa tolerar queda de nó | Todos-com-todos ou malha redundante, com identificador de origem e rastreio de dependência | Circular ou estrela só com reconfiguração automática |
| Versões irmãs passam de um teto | Resolução de fundo e alerta | Falha de leitura controlada com degradação documentada |
| Requisito é consistência forte entre regiões | Consenso ou líder único por item | Multi-líder com resolução |

> Nota (posição minoritária): parte da literatura recomenda não confiar em resolução manual de irmãs pela aplicação, preferindo sempre estruturas de dados que fundem sozinhas (tipos convergentes). A posição dominante nas fontes de sistemas em produção é mais pragmática: usar fusão automática quando o dado a admite, e irmãs com lógica de negócio quando não. Uma outra posição minoritária, de textos sobre bancos de dados distribuídos, aceita última-escrita-vence como padrão para toda a base, justificada por simplicidade; as medições de perda em caso de concorrência (abaixo) e a análise de relógios desaconselham isso como padrão para dados mutáveis.

> Nota (divergência de terminologia): "versões irmãs", "conflitos", "revisões concorrentes" e "ramos" designam a mesma coisa. "Vetor de versões" e "relógio vetorial" são usados de forma intercambiável em parte dos textos; o rigor distingue vetor de versões (versões de dados em réplicas) de relógio vetorial (eventos em processos). Este tópico usa vetor de versões.

## Checklist

**Ao planejar**

- [ ] Cada tipo de dado foi classificado: imutável, valor substituível, acumulativo, com invariante entre itens.
- [ ] Para cada tipo de dado mutável com escrita em vários pontos, existe estratégia declarada: dono único, última-escrita-vence com justificativa, fusão determinística ou irmãs.
- [ ] Onde há dono único, está definido o que ocorre na troca de dono (failover, mudança de região do usuário).
- [ ] Onde se usa última-escrita-vence, está registrado que dados se perdem e por que é aceitável, e o relógio usado é híbrido/lógico com desempate determinístico.
- [ ] A detecção usa vetor de versões (preferência: pontilhado) com contexto na leitura e na escrita, e o limite de truncamento (se houver) foi avaliado.
- [ ] Funções de fusão são determinísticas, comutativas, associativas e idempotentes; testadas com ordens e repetições distintas.
- [ ] Remoção usa lápide versionada; a regra remoção × atualização está escrita; a retenção da lápide é maior que o pior atraso e partição.
- [ ] Unicidade e invariantes entre itens têm mecanismo próprio (dono único, reserva, compensação, confluência) e não dependem de verificação local por réplica.
- [ ] Topologia de propagação escolhida; identificador de origem impede laços; dependências causais são respeitadas.
- [ ] Há limite e alerta para número de irmãs por item e processo de resolução de fundo.
- [ ] Está decidido como o conflito não resolvido aparece ao usuário ou operador.

**Ao revisar**

- [ ] Nenhuma escrita é descartada por comparação de timestamp sem estar na lista de perdas aceitas.
- [ ] Nenhuma resolução depende de relógio local, aleatoriedade ou ordem de chegada.
- [ ] Toda leitura que pode devolver várias versões é tratada no código chamador.
- [ ] Remoções não apagam metadados antes da retenção e não "ressuscitam" itens após reparo de réplica antiga.
- [ ] Restrições de unicidade não estão só como índice único local em cada réplica.
- [ ] Teste com partição, relógio adiantado/atrasado, mensagem duplicada e reordenada verifica perda zero fora das regras declaradas.
- [ ] Métricas existem: taxa de conflito, irmãs por item, lápides retidas, atraso de convergência, violações de invariante detectadas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Última-escrita-vence aplicada a listas, contadores ou documentos editados por mais de um ator | Fusão por união/soma identificada, tipo convergente ou irmãs com fusão |
| Usuários reclamam que "salvei e sumiu" depois de editar de dois dispositivos ou regiões | Detectar concorrência por causalidade e preservar versões; ao menos fusão por campo |
| Cliente com relógio errado "sempre perde" ou "sempre ganha" | Remover relógio de cliente da decisão; relógio híbrido no servidor com desempate |
| Itens removidos reaparecem após reparo ou retorno de réplica | Lápides versionadas com retenção maior que o pior atraso; reconstruir réplicas ausentes por mais que a retenção |
| Fusão por união de versões no carrinho/lista e a remoção não "pega" | Representar remoção como elemento (lápide por item) ou usar conjunto com remoção observada |
| Duas réplicas aceitaram o mesmo identificador/e-mail/assento | Dono único da chave, reserva prévia ou compensação; índice único local não basta |
| Saldo ou estoque negativo após partição | Orçamento por réplica, reserva, ou compensação definida; ver [16-reserva-reconciliacao-e-invariantes-entre-servicos](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md) |
| Resolução em cada réplica dá resultado diferente | Tornar a função determinística e independente de ordem; testar com permutações |
| Atualização aplicada a registro inexistente em réplica remota | Rastrear dependências causais na replicação; só aplicar após as dependências |
| Mensagens circulando entre líderes sem fim, ou escritas duplicadas | Identificador de origem por escrita e supressão no reenvio |
| Fila crescente de irmãs não resolvidas | Resolução de fundo, teto e alerta; fusão na escrita se a regra for total |
| Vetor de versões cresce sem limite | Limitar coordenadores por chave; vetor pontilhado; truncamento só com avaliação de risco |
| Conflito "resolvido" tornando todas as escritas síncronas | Escolher entre consenso/líder único e multi-líder; não misturar sem decisão |
| Troca de dono (failover) gera divergência não tratada | Política de resolução própria para a janela de transição; fencing do dono antigo |
| Operador resolve conflitos à mão sem registro | Trilha de auditoria de resoluções e regra automática para os casos recorrentes |

## Exemplo agnóstico

Carrinho replicado em várias réplicas que aceitam escrita, com fusão na réplica (regra 13). Cada elemento guarda as escritas ainda não vistas umas pelas outras, cada uma com o seu **ponto**; a remoção é uma escrita como as demais, cujo valor é a lápide.

```
-- Esquema neutro: um Estado por carrinho em cada réplica
Estado {
  elementos: mapa<id_elemento, conjunto<Escrita>>   -- mais de uma Escrita = irmãs concorrentes
  vetor: mapa<replica, contador>                    -- todos os pontos que esta réplica já incorporou
}
Escrita { ponto: (replica, contador), valor: quantidade | REMOVIDO }

cobre(vetor, (r, n)) = vetor[r] >= n

-- Leitura: valor resolvido, irmãs e contexto
funcao ler(estado):
  retorna (resolver de cada elemento, estado.elementos, contexto = estado.vetor)

-- Escrita (alterar quantidade, adicionar ou remover) na réplica r; atômica e durável
funcao alterar(estado, r, id_elemento, valor, contexto):
  se contexto não <= estado.vetor: sincronizar antes ou recusar   -- o cliente viu o que r ainda não tem
  estado.vetor[r] += 1
  nova = Escrita{ ponto: (r, estado.vetor[r]), valor }
  mantidas = { e em estado.elementos[id_elemento] : não cobre(contexto, e.ponto) }
  estado.elementos[id_elemento] = mantidas + {nova}               -- só some o que o cliente viu

-- Fusão de dois estados inteiros (comutativa, associativa, idempotente)
funcao fundir(A, B):
  para cada id em A.elementos ou B.elementos:
    resultado.elementos[id] =
        { e de A : e está em B, ou não cobre(B.vetor, e.ponto) }
      + { e de B : e está em A, ou não cobre(A.vetor, e.ponto) }
      -- coberta e ausente = o outro lado viu e substituiu; não coberta = o outro lado não viu
  resultado.vetor = maximo por entrada (A.vetor, B.vetor)         -- parte da fusão, não acessório
  retorna resultado

-- Regra semântica: só para irmãs, e só na leitura
funcao resolver(irmas):
  vivas = { e em irmas : e.valor != REMOVIDO }
  se vivas é vazio: retorna REMOVIDO
  retorna maximo(e.valor para e em vivas)
  -- política declarada: alteração vence remoção concorrente; entre reduções concorrentes vale a menor
  -- redução. Se cada incremento precisa contar, use um contador convergente (tópico 19).

-- Coleta de lapides: todas as réplicas viram, e passou a retenção para réplica ausente
funcao coletar_lapides(estado):
  para cada Escrita e com valor REMOVIDO:
    se idade(e) > RETENCAO e todas as réplicas têm vetor que cobre e.ponto: descartar e
    -- o vetor permanece: é ele que impede uma cópia antiga de voltar

-- Invariante entre itens (unicidade): nao e resolvido por fusao de versoes
funcao registrar_email(email, usuario):
  dono = dono_da_chave("email:" + email)       -- roteamento por chave, um unico escritor
  retorna dono.inserir_se_ausente(email, usuario)  -- falha se ja existir
```

Três traços para conferir:

- **Redução × outra alteração.** Estado comum X = 3, ponto `(A,1)`. A réplica A reduz X para 1, ponto `(A,2)`; B, sem ver isso, só adiciona Y. Na fusão, `(A,1)` está coberto pelo vetor de A e sai; `(A,2)` não está coberto por B e fica. X = 1. Aplicar `maximo` às duas cópias do carrinho devolveria 3 e apagaria a redução.
- **Remoção × cópia parada.** A remove X; B só guarda a cópia antiga. O vetor de A cobre o ponto antigo e X continua removido.
- **Remoção × alteração concorrente.** A remove X e B muda X para 5 sem ver a remoção. As duas escritas ficam como irmãs, e a política declarada devolve 5.

Propriedades a verificar por teste, sobre estados completos (elementos **e** vetor): `fundir(A,B) == fundir(B,A)`; `fundir(fundir(A,B),C) == fundir(A,fundir(B,C))`; `fundir(A,A) == A`; e, após partição seguida de cura, toda escrita confirmada está no estado ou foi substituída por outra que a viu.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 5 (Replication: replicação multi-líder, tratamento de conflitos de escrita, topologias, replicação sem líder, escritas concorrentes, vetores de versões) — https://dataintensive.net/ (página oficial, aberta; o texto do capítulo não foi aberto: citado por conhecimento consolidado) — embasa: conflito por desenho, última-escrita-vence, irmãs, topologias. Confirmado por fontes abertas: https://davidnbr.github.io/ddia-platform/learn/multi-leader/ e https://stevesuave.github.io/ddia-wiki-quartz/conflict-resolution (resumos do capítulo), e pelos artigos abaixo.
- Alex Petrov, *Database Internals* (parte de replicação e consistência) — não aberto: citado por conhecimento consolidado; embasa apenas o contexto geral de reconciliação, sem regra deste tópico.

**Artigos/papers**

- Giuseppe DeCandia et al., *Dynamo: Amazon's Highly Available Key-value Store* — https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf — embasa: vetores de versões, reconciliação sintática × semântica, carrinho com remoção que reaparece, truncamento do vetor (limiar de exemplo 10), política de timestamp, medição de versões divergentes, escritores automáticos.
- Nuno Preguiça, Carlos Baquero et al., *Dotted Version Vectors: Logical Clocks for Optimistic Replication* — https://arxiv.org/pdf/1011.5808 — embasa: limites dos timestamps físicos, vetor por cliente × por servidor, vetor pontilhado, irmãs e contexto de leitura.
- Yasushi Saito e Marc Shapiro, *Optimistic Replication* — https://pages.cs.wisc.edu/~remzi/Classes/739/Papers/saito-optimistic-05.pdf — embasa: detecção e resolução sintática × semântica, prevenção por mestre único e partição de propriedade, regra de escrita de Thomas, ambiguidade atualização/remoção e lápides (death certificates), topologias e propagação epidêmica.
- Douglas Terry et al., *Managing Update Conflicts in Bayou, a Weakly Connected Replicated Storage System* — https://www.cs.princeton.edu/courses/archive/fall15/cos518/papers/bayou.pdf — embasa: verificação de dependência e procedimento de fusão por escrita, detecção que cobre invariantes multi-item, conflito detectado longe do autor, escritas tentativas e confirmadas.
- Jim Gray, Pat Helland, Patrick O'Neil, Dennis Shasha, *The Dangers of Replication and a Solution* — https://pages.cs.wisc.edu/~zuyu/summaries/cs764/replication (resumo aberto; o PDF original não foi aberto) — embasa: replicação preguiçosa com atualização em qualquer lugar exige reconciliação que cresce com réplicas e taxa de escrita; propriedade por mestre; convergência por escrita com timestamp.

**Blogs**

- Kyle Kingsbury (Aphyr), *Call Me Maybe: Riak* — https://aphyr.com/posts/285-call-me-maybe-riak — embasa: perda de 71% das escritas confirmadas sob concorrência e cerca de 91% após partição com última-escrita-vence, irmãs com fusão associativa/comutativa/idempotente, recomendação de usar última-escrita-vence só para dados imutáveis ou de estado completo.
- Martin Kleppmann, *Please stop calling databases CP or AP* — https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html — embasa: multi-líder permanece disponível em partição ao custo de divergência; quóruns com reparo na leitura e quórum relaxado podem ressuscitar dados removidos.

**Sites/guias de referência**

- Jepsen, *Consistency Models* — https://jepsen.io/consistency — embasa: definição de modelo de consistência como propriedade de segurança e uso de dependências entre transações para definir fenômenos (apoio para testar após a cura; o conteúdo específico de multi-líder não foi coberto nessa página).
