---
assunto: integracao-e-legado
topico: coexistencia-e-migracao-de-dados-do-legado
resumo: "Como legado e sistema novo convivem, como os dados mudam de dono por entidade, como validar equivalência (execução paralela, comparação, reconciliação) e como planejar virada, retorno e congelamento."
quando_ler: "ao planejar a substituição de um sistema em produção, ao migrar dados históricos para um novo modelo ou ao desenhar a virada e o plano de retorno"
relacionados: [integracao-e-legado/14-encapsulamento-de-sistemas-legados, integracao-e-legado/15-strangler-fig, integracao-e-legado/11-reconciliacao-com-sistemas-externos, integracao-e-legado/04-camada-anticorrupcao, integracao-e-legado/03-modelo-canonico-e-traducao-de-dados, integracao-e-legado/19-antipadroes-e-criterios-de-escolha-em-integracao, banco-de-dados/15-migrations-de-schema, banco-de-dados/23-cdc-captura-de-mudancas]
---
# Coexistência, migração de dados e virada do legado

## Conceitos

**Coexistência.** Período em que o sistema antigo e o novo operam ao mesmo tempo sobre o mesmo domínio. Dura de semanas a anos. Todo o risco da substituição concentra-se nela: dados duplicados, regras divergentes, dois conjuntos de operadores e dois pontos de falha. A coexistência é custo, não estado final: deve ter data-alvo de término e dono.

**Fonte de verdade (dono do dado).** Para cada entidade, em cada instante, exatamente um sistema é autoritativo: é onde a escrita é aceita primeiro e de onde se resolve qualquer conflito. A cópia no outro sistema é derivada. A migração consiste em trocar o dono, entidade por entidade, e não em "copiar o banco".

**Duas fontes de verdade simultâneas** (qualquer sistema aceita escrita para a mesma entidade) é o estado mais caro e frágil. Só aceite-o com resolução de conflito explícita e prazo curto.

**Escrita dupla (dual write).** A aplicação grava nos dois sistemas na mesma operação lógica. Não existe transação atômica entre dois armazenamentos independentes: uma das gravações pode falhar, o processo pode cair entre elas, e duas requisições concorrentes podem chegar aos dois lados em ordens diferentes. O resultado é divergência silenciosa que cresce com o tempo.

**Sincronização unidirecional.** Um lado é dono; mudanças fluem dele para o outro por captura de mudanças, eventos ou leitura incremental. Tem sentido único de conflito (o dono vence). É o padrão padrão de coexistência.

**Sincronização bidirecional.** Ambos os lados aceitam escrita e replicam um ao outro. Exige detecção de ciclo (eco), regra de conflito determinística e identificadores estáveis. É a mais difícil de construir e operar; evite salvo necessidade real (por exemplo, retorno após a virada, ou virada gradual por região com escrita nos dois lados).

**Transferência de propriedade por entidade.** Fases clássicas, com pequenas variações entre autores, para cada entidade ou fatia de dados: (1) expandir: o novo lado passa a receber os dados, o antigo segue dono; (2) copiar histórico e sincronizar mudanças; (3) mudar leituras para o novo lado, comparando resultados; (4) mudar escritas: o novo lado vira dono e o antigo passa a ser derivado (ou deixa de receber); (5) contrair: parar de sincronizar e remover o caminho antigo. É a mesma lógica de "expandir, migrar, contrair" aplicada a dados, com um dono bem definido em cada fase.

**Execução paralela com comparação.** Executa-se a mesma operação nos dois sistemas e compara-se o resultado; o usuário recebe sempre o resultado do sistema ainda autoritativo. Existem três formas: (a) comparação de leituras em linha (o código antigo e o novo respondem à mesma consulta, só o antigo é devolvido); (b) execução sombra (o sistema novo recebe uma cópia das requisições e processa sem efeito externo; só se comparam saídas); (c) execução paralela completa de processos de negócio (por exemplo, um fechamento mensal calculado nos dois sistemas e comparado). Em (a) e (b) o ganho é detectar divergência com dados e tráfego reais, que testes sintéticos não cobrem.

**Migração de dados históricos.** Carga do acervo existente para o novo modelo: mapeamento de campos e códigos (de-para), limpeza, transformação, carga, validação e reconciliação pós-carga. O legado costuma conter dados inválidos que o sistema antigo tolera (e nos quais o negócio passou a confiar). O novo modelo, mais estrito, os rejeita. A qualidade dos dados é o maior fator de incerteza do cronograma.

**Virada (cutover).** Momento em que o dono de uma entidade ou o tráfego de um fluxo muda de sistema. **Virada única** (big bang) troca tudo de uma vez, normalmente com janela de congelamento. **Virada gradual** troca por fatias (entidade, cliente, região, tipo de produto, percentual de tráfego) e mantém coexistência durante o intervalo.

**Plano de retorno (rollback).** Procedimento previamente ensaiado para devolver a autoridade ao sistema antigo. O retorno só é "sem perda" se o sistema antigo tiver recebido as escritas feitas no novo desde a virada. Existe um **ponto sem retorno**: instante a partir do qual voltar significa reparar dados, não reverter. Esse ponto deve ser declarado, não descoberto.

**Congelamento.** Período em que o escopo de mudança do legado (e às vezes de dados cadastrais ou de regra) é suspenso, para que o alvo da migração pare de se mover. Pode ser congelamento de código, de schema, de cadastro ou de escrita (parada total) durante a virada.

**Arquitetura transitória.** Componentes que só existem para a coexistência: sincronizadores, tradutores, roteadores, comparadores, bases temporárias. São investimento com prazo de vida; tratam-se como código de produção (testes, monitoramento, dono) e removem-se no fim. Escritos como "descartáveis", costumam falhar no momento mais crítico.

**Fronteira deste tópico.** A mecânica de schema (DDL online, backfill, expandir/contrair de colunas) está em [migrations de schema](../banco-de-dados/15-migrations-de-schema.md). A captura de mudanças como mecanismo está em [CDC](../banco-de-dados/23-cdc-captura-de-mudancas.md). A ordem de implantação entre schema e aplicação, e o descomissionamento do sistema antigo, são do assunto [entrega-continua](../entrega-continua/). A consistência entre escritas (outbox, sagas) está em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/). Retenção e arquivamento do acervo estão em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/). Aqui trata-se do plano de convivência e da transferência de propriedade.

## Regras

### Propriedade e sincronização

1. **DEVE** declarar, para cada entidade e em cada fase, um único sistema dono, registrado em tabela de propriedade visível ao time. Porque: sem dono explícito, conflitos são resolvidos por acaso e a divergência é irrecuperável.
2. **DEVE** migrar propriedade por entidade ou fatia vertical (capacidade com seus dados), nunca "tabela por tabela" sem considerar quem lê e escreve. Porque: separar apenas a fachada ou apenas o armazenamento mantém o acoplamento e dobra o custo.
3. **DEVE** preferir sincronização unidirecional a partir do dono, com mecanismo que registre a mudança de forma durável (captura de mudanças, evento transacional ou leitura incremental). Porque: o sentido único dá regra de conflito trivial e permite reprocessar.
4. **EVITAR** escrita dupla síncrona na aplicação como mecanismo de sincronização duradouro. Porque: não é atômica, diverge silenciosamente sob falha parcial, concorrência e reordenação, e transfere a complexidade para toda a aplicação.
5. **DEVE**, se a escrita dupla for inevitável (por exemplo, para viabilizar retorno rápido), restringi-la a janela curta e delimitada, tornar cada escrita idempotente e identificável (chave de negócio estável, nunca chave gerada de forma independente em cada lado), definir qual escrita é primária e qual é "melhor esforço", e verificar divergência continuamente por comparação. Porque: sem isso a divergência só é percebida pelo usuário.
6. **DEVE** definir, antes de ligar qualquer sincronização bidirecional, a regra de conflito (por exemplo: dono por campo, versão, último evento por relógio lógico), a prevenção de eco e o prazo de existência. Porque: sem regra determinística os dois lados convergem para estados diferentes.
7. **DEVE** usar identificadores estáveis entre os sistemas (mapa de correlação entre o identificador antigo e o novo, ou preservar o antigo como chave alternativa). Porque: reconciliação, retorno e referências externas dependem de correlacionar registros.
8. **DEVE** passar a sincronização pela tradução de modelo (camada anticorrupção) em vez de espelhar o modelo antigo no novo. Porque: o espelhamento perpetua o modelo legado ([camada anticorrupção](./04-camada-anticorrupcao.md), [modelo canônico](./03-modelo-canonico-e-traducao-de-dados.md)).
9. **DEVE** garantir que uma carga em lote (backfill) não sobrescreva dado mais novo gravado durante a coexistência: comparar versão ou instante de modificação, ou aplicar a carga apenas a registros ainda não alterados. A captura de mudanças começa antes da extração, e exclusão vinda dela vira lápide com versão no destino, mesmo que o registro ainda não exista lá. Porque: carga de histórico concorrente com escrita viva destrói dados corretos, e "registro ausente" sem lápide faz a carga recriar o que foi apagado.
10. **DEVERIA** copiar dados "preguiçosamente" (na primeira atualização do registro) combinado a um backfill final para o restante, e executar o backfill fora do horário de pico e fora do banco de produção quando possível (réplica, extração offline). Porque: reduz carga no sistema vivo e diminui o volume que o backfill precisa tratar.

### Validação e execução paralela

11. **DEVE** validar equivalência com dados de produção antes de trocar a leitura ou a escrita: comparar saídas do novo sistema com as do antigo e investigar toda divergência até zerá-la ou classificá-la como diferença aceita e documentada. Porque: testes não cobrem os dados sujos e comportamentos implícitos dos quais os usuários dependem.
12. **DEVE**, na comparação em linha, devolver sempre o resultado do sistema autoritativo e isolar falhas e lentidão do caminho candidato (exceção do candidato não propaga; tempo é medido; o candidato roda com limite de tempo e percentual ajustável). Porque: o experimento não pode degradar nem alterar o comportamento visível.
13. **DEVE** restringir a comparação em linha a operações sem efeito colateral (leituras, cálculos puros). Para escritas, usar execução sombra com destino isolado, saídas externas desligadas (notificações, cobranças, mensagens) ou comparação de efeitos esperados. Porque: executar o candidato com efeitos reais duplica cobranças, mensagens e mutações.
14. **DEVE** normalizar antes de comparar (arredondamento, ordem de coleção, fuso, campos voláteis como carimbo de data e identificadores gerados) e registrar por divergência o contexto: entrada, valor antigo, valor novo, duração. Porque: sem normalização o ruído esconde divergências reais; sem contexto a investigação é inviável.
15. **DEVE** definir critério de saída numérico para a fase paralela (por exemplo, taxa de divergência não explicada igual a zero por N ciclos completos de negócio, incluindo fechamentos mensais e sazonalidade). Porque: "parece bom" não é critério, e muitas divergências só aparecem em eventos raros.
16. **DEVERIA** rodar o experimento só pelo tempo necessário para ganhar confiança e então removê-lo, junto com o caminho de controle. Porque: operações duplicadas custam e o código de comparação vira dívida.
17. **DEVERIA** acrescentar, em cada fase de troca de caminho, uma proteção que falhe de forma visível se algum código ainda usar o caminho antigo (erro explícito no acesso à estrutura que está sendo aposentada). Porque: garante que nenhum consumidor esquecido continue dependendo do modelo antigo.

### Migração de dados históricos

18. **DEVE** executar a migração de histórico como processo repetível, idempotente e automatizado (script versionado, parametrizável, reexecutável do zero), jamais como atividade manual única. Porque: haverá várias execuções de ensaio e uma final, e a reexecução parcial após falha precisa ser segura.
19. **DEVE** produzir e manter um documento de mapeamento (campo origem, campo destino, transformação, regra para nulo, domínio de códigos, tratamento de rejeitos), revisado pelo dono do negócio. Porque: o mapeamento é a especificação da migração; sem revisão do negócio, erros semânticos passam em qualquer validação técnica.
20. **DEVE** perfilar os dados de origem antes de projetar a carga (distribuição, nulos, duplicidades, violações de integridade, formatos de data e texto, códigos não documentados). Porque: o perfil dimensiona a limpeza e revela regras implícitas.
21. **DEVE** decidir, por classe de dado inválido, entre corrigir na origem, corrigir na transformação, carregar marcado (com indicador de qualidade) ou rejeitar para fila de tratamento manual, sem descartar nada em silêncio. Porque: perda silenciosa de registros é a falha mais comum e mais cara.
22. **DEVE** separar três camadas: extração fiel (cópia bruta preservada), transformação (regras versionadas) e carga. Porque: permite reexecutar a transformação sem reextrair e reconciliar contra a cópia bruta.
23. **DEVE** reconciliar após a carga: contagens por entidade e por partição, somas de controle de campos numéricos relevantes (totais monetários, quantidades), amostragem de registros comparada campo a campo, verificação de integridade referencial e de unicidade no destino, e conferência de invariantes de negócio (por exemplo, saldo = soma dos lançamentos). Compare também o conjunto de identificadores nos dois sentidos. Porque: contagem igual não prova conteúdo igual, e um registro ressuscitado compensa um perdido.
24. **DEVE** tratar a conciliação como relatório com diferenças explicadas, cada uma com causa e decisão (aceita, corrigida, aberta); a migração só encerra com zero diferenças abertas. Porque: diferença não explicada é defeito latente.
25. **DEVERIA** migrar o histórico em ondas ordenadas por dependência (cadastros de referência, entidades principais, dependentes, movimentos) e por relevância (dados ativos antes dos inativos). Porque: reduz o volume da janela final e permite ensaiar cedo com o subconjunto que mais importa.
26. **DEVERIA** avaliar se todo o acervo precisa migrar: dados sem uso, fora do prazo de retenção ou apenas consultáveis podem ficar em arquivo somente leitura acessível por consulta, em vez de entrar no novo modelo ([ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/)). Porque: cada registro migrado é registro a limpar, validar e manter.
27. **EVITAR** corrigir dados no destino "à mão" após a carga sem refletir a correção no processo. Porque: a próxima execução reintroduz o erro e a migração deixa de ser reproduzível.

### Virada, retorno e congelamento

28. **DEVE** ensaiar a virada completa (carga, sincronização, troca de dono, validação, retorno) pelo menos uma vez em ambiente com dados e volume equivalentes aos de produção, cronometrando cada etapa. Porque: o ensaio revela duração real, dependências esquecidas e falhas de procedimento; sem ele a janela é palpite.
29. **DEVE** escrever o roteiro de virada como lista executável e numerada (responsável, comando ou ação, resultado esperado, tempo máximo, ponto de decisão go/no-go), com critérios objetivos de abortar. Porque: sob pressão, decisões improvisadas pioram a falha.
30. **DEVE** ter plano de retorno testado antes da virada, com: gatilhos objetivos, quem decide, tempo máximo de execução, como os dados escritos no novo sistema voltam ao antigo (ou por que perdê-los é aceitável) e o ponto sem retorno explícito. Porque: retorno nunca ensaiado é, na prática, inexistente.
31. **DEVE**, para permitir retorno sem perda após a virada, manter o sistema antigo atualizado com as escritas do novo (sincronização reversa) até declarar a estabilização e só então desligá-la. Porque: sem isso o retorno devolve um sistema defasado.
32. **DEVE** controlar a virada gradual por um ponto único de roteamento (configuração por entidade, cliente, região ou percentual) que decide qual sistema atende; o retorno deve ser uma mudança dessa configuração, não uma reimplantação. Porque: reduz o raio de impacto e torna o retorno rápido.
33. **DEVE** definir o período de congelamento com início, fim e escopo (código do legado, schema, cadastros, regras de negócio, integrações), comunicá-lo ao negócio e permitir exceções apenas por correção crítica, que também deve ser portada ao novo sistema. Porque: alvo móvel invalida mapeamento, ensaios e comparação.
34. **DEVERIA** preferir virada gradual quando o risco de equivalência for alto, houver muitos consumidores, as entidades forem independentes e o legado permitir roteamento; preferir virada única quando houver forte acoplamento entre entidades, impossibilidade de duas fontes coexistirem (regra regulatória, saldo único, estoque físico) ou custo da coexistência superior ao risco. Porque: a coexistência prolongada tem custo e superfície de falha próprios.
35. **DEVERIA** monitorar durante a estabilização, em painel dedicado: divergência entre sistemas, atraso da sincronização, erros por fluxo, latência, volume de registros em fila de tratamento e métricas de negócio (pedidos, cobranças, fechamentos). Porque: degradação de negócio costuma aparecer antes de erro técnico.
36. **DEVE** mapear antes da virada todas as dependências do legado, inclusive as ocultas: relatórios e extrações que leem o banco diretamente, rotinas agendadas, planilhas, integrações de terceiros apontadas para o endereço antigo, painéis de indicadores. Porque: dependências não documentadas só aparecem quando quebram em produção ([entendimento do legado](./14-encapsulamento-de-sistemas-legados.md)).
37. **DEVERIA** deixar o legado em modo somente leitura (e não desligado) durante a estabilização, preservando consulta, comparação e retorno. Porque: desligar cedo elimina a rede de segurança; manter escrita aberta cria duas fontes de verdade.
38. **EVITAR** declarar a migração concluída antes de remover a arquitetura transitória e o caminho antigo. Porque: caminho antigo mantido indefinidamente dobra a complexidade e a superfície de manutenção (remoção do sistema antigo em [entrega-continua](../entrega-continua/)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Legado e novo precisam convergir e um deles pode ser o único dono por entidade | Sincronização unidirecional a partir do dono; troca de dono por entidade | Considere bidirecional com regra de conflito explícita e prazo curto |
| Tentação de gravar nos dois sistemas dentro da requisição | Gravar no dono e propagar por registro durável (captura de mudanças ou evento transacional, ver [CDC](../banco-de-dados/23-cdc-captura-de-mudancas.md)) | Se inevitável: dual write em janela curta, idempotente, com comparação contínua e primária definida |
| Leitura do novo caminho precisa ser validada | Comparação em linha, devolvendo o antigo | Se há custo alto por leitura: amostragem por percentual |
| A operação tem efeito colateral | Execução sombra com saídas externas desligadas, ou comparação de efeitos esperados | Execução paralela completa de processo (ambos operam, só um é oficial) em janela controlada |
| Processo periódico de negócio (fechamento, folha, conciliação) | Rodar nos dois sistemas por vários ciclos e comparar totais | Para ciclo longo, replicar o processo sobre cópia congelada dos dados |
| Muitas entidades independentes, legado roteável, equivalência incerta | Virada gradual por fatia (cliente, região, tipo, percentual) | Virada única com congelamento, se houver forte acoplamento ou duas fontes forem inaceitáveis |
| Virada única | Ensaio completo, janela com roteiro cronometrado, ponto sem retorno declarado | Reduza o escopo da virada (mova primeiro dados de referência e consulta) |
| Retorno rápido e sem perda é requisito | Sincronização reversa (novo para antigo) ativa até estabilizar | Se perder escritas do intervalo é aceitável: reconciliação manual com registro das escritas pós-virada |
| Retorno com escrita simultânea em ambos os lados | Replicação bidirecional com regra de conflito | Evite: concentre escrita em um lado e use o outro como leitura |
| Muito histórico, pouco uso | Migrar apenas o ativo; arquivar o restante em somente leitura | Migrar tudo, em ondas por dependência e relevância |
| Dados de baixa qualidade, regras implícitas | Perfilar, definir classes de rejeito, carregar marcado e tratar fila | Se o negócio não decide: congelar o mapeamento e escalar a decisão antes do ensaio |
| Backfill concorre com escrita viva | Carga condicionada a versão ou instante, apenas sobre registros não alterados | Pare as escritas da fatia durante a carga (congelamento localizado) |
| Divergência persiste na comparação | Classificar: defeito do novo, defeito do legado, dado sujo ou diferença intencional; decidir por classe | Não ignore: divergência sem causa bloqueia a troca |

> Nota (posição minoritária): parte dos praticantes defende que a escrita dupla na aplicação é aceitável e até a opção mais simples, quando o volume é baixo, a aplicação é única e há comparação contínua. A posição dominante, adotada aqui, é evitá-la como mecanismo duradouro por não haver atomicidade entre os dois armazenamentos; se for usada, trate-a como etapa transitória e vigiada. Outra posição minoritária descarta a coexistência longa e recomenda virada única com ensaios exaustivos; vale quando duas fontes de verdade são inadmissíveis, mas concentra o risco em um único evento.

## Checklist

**Ao planejar**

- [ ] Inventário de entidades com dono atual, dono-alvo, sistemas que leem e escrevem, e ordem de transferência.
- [ ] Estratégia de coexistência escolhida por entidade (unidirecional, bidirecional, dual write transitório) e prazo máximo.
- [ ] Mapa de correlação de identificadores entre legado e novo.
- [ ] Perfil dos dados de origem e classes de rejeito definidas, com dono do negócio para cada decisão.
- [ ] Documento de mapeamento (de-para) revisado pelo negócio.
- [ ] Processo de migração idempotente, versionado e reexecutável do zero.
- [ ] Estratégia de validação: comparação em linha, execução sombra, execução paralela de processos, reconciliação pós-carga, com critérios numéricos de saída.
- [ ] Mapa de dependências ocultas do legado (relatórios, extrações, agendamentos, terceiros).
- [ ] Virada gradual ou única decidida com justificativa; ponto único de roteamento definido.
- [ ] Plano de retorno com gatilhos, decisor, tempo máximo, mecanismo de devolução de dados e ponto sem retorno.
- [ ] Período de congelamento com início, fim, escopo e processo de exceção.
- [ ] Ensaios agendados com volume de produção, incluindo ensaio de retorno.
- [ ] Arquitetura transitória com dono, testes, monitoramento e data de remoção.

**Ao revisar**

- [ ] Cada entidade tem exatamente um dono em cada fase; nenhuma escrita chega a dois donos sem regra de conflito.
- [ ] Nenhuma escrita dupla síncrona sem idempotência, primária definida e comparação contínua.
- [ ] Backfill não sobrescreve dado mais novo.
- [ ] Comparação em linha restrita a operações sem efeito colateral; falha do candidato não propaga.
- [ ] Comparador normaliza campos voláteis e registra contexto das divergências.
- [ ] Reconciliação cobre contagem, soma de controle, amostragem campo a campo, integridade referencial e invariantes de negócio.
- [ ] Nenhum registro é descartado em silêncio; rejeitos têm fila e responsável.
- [ ] Ensaio completo executado e cronometrado; roteiro e retorno validados.
- [ ] Sincronização reversa (ou alternativa aprovada) ativa durante a estabilização.
- [ ] Monitoramento de divergência, atraso e métricas de negócio ativo antes da virada.
- [ ] Legado em somente leitura após a virada; remoção de caminho antigo e de arquitetura transitória agendada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Aplicação grava no legado e no novo na mesma requisição, sem idempotência, e "depois reconciliamos" | Gravar no dono e propagar por registro durável; se mantiver dual write, torná-lo idempotente, com primária definida e comparação contínua |
| Duas fontes de verdade para a mesma entidade sem regra de conflito | Eleger dono por entidade ou por campo; regra determinística de conflito; prazo de término |
| Sincronização bidirecional com laço de eco ou valores que oscilam | Marcar a origem da mudança, ignorar eco, aplicar regra de conflito por versão |
| Migração feita por script manual executado uma vez, sem ensaio | Processo versionado, idempotente, reexecutável; pelo menos dois ensaios completos |
| Contagem de registros igual usada como prova de sucesso | Somas de controle, amostragem campo a campo, invariantes de negócio, integridade referencial |
| Registros inválidos descartados ou "ajustados" no script sem rastro | Classes de rejeito, fila de tratamento, registro de cada decisão |
| Backfill sobrescreve dados novos gravados durante a coexistência | Carga condicionada a versão ou instante; escrita da fatia congelada durante a carga |
| Comparação executa o candidato com efeito real (cobra, notifica, grava no mesmo destino) | Restringir a leituras; para escritas, execução sombra com saídas desligadas e destino isolado |
| Experimento comparativo ligado para sempre | Critério de saída, desligamento e remoção do caminho de controle |
| Divergências na comparação ignoradas por serem "poucas" | Classificar cada uma; critério de saída exige zero não explicadas |
| Virada em fim de semana sem ensaio, sem roteiro e sem retorno | Ensaio cronometrado, roteiro numerado, gatilhos de abortar, retorno testado |
| Retorno possível só em teoria, porque o legado não recebe as escritas do novo | Sincronização reversa ativa até estabilizar; ponto sem retorno declarado |
| Legado desligado no dia seguinte à virada | Somente leitura durante a estabilização; desligamento por decisão formal (ver [entrega-continua](../entrega-continua/)) |
| Relatórios e extrações quebram após a virada | Mapear dependências ocultas (leitura direta no banco, agendamentos) antes; manter visão compatível ou migrar consumidores |
| Requisitos do legado continuam mudando durante a migração | Congelamento com processo de exceção; portar correções críticas para os dois lados |
| Arquitetura transitória tratada como descartável, sem testes nem dono | Tratá-la como produção; planejar custo e remoção |
| Novo serviço usado só para novos clientes, caminho antigo nunca removido | Cada passo termina com consumidores redirecionados e código antigo removido |
| Modelo do legado espelhado no novo sistema pela sincronização | Traduzir por camada anticorrupção; modelar o destino pelo domínio ([camada anticorrupção](./04-camada-anticorrupcao.md)) |

## Exemplo agnóstico

Cenário: substituir o módulo de assinaturas de um sistema legado por um serviço novo, migrando entidade `assinatura` com virada gradual por cliente.

Tabela de propriedade (fonte única por entidade e fase):

```
entidade     | fase                | dono escrita | leitura servida por | sincronização
-------------+---------------------+--------------+---------------------+----------------------
assinatura   | F1 expandir         | LEGADO       | LEGADO              | LEGADO -> NOVO (captura de mudanças)
assinatura   | F2 leitura comparada| LEGADO       | LEGADO (+ compara)  | LEGADO -> NOVO
assinatura   | F3 leitura trocada  | LEGADO       | NOVO                | LEGADO -> NOVO
assinatura   | F4 escrita trocada  | NOVO         | NOVO                | NOVO -> LEGADO (retorno)
assinatura   | F5 contrair         | NOVO         | NOVO                | nenhuma; legado só leitura, depois removido
```

Em F3 a escrita vai ao legado e a leitura ao novo, que recebe a mudança com atraso. O fluxo precisa tolerar esse atraso, ou a leitura logo após a escrita do mesmo cliente vai ao dono (ver [captura de mudanças](../banco-de-dados/23-cdc-captura-de-mudancas.md)).

Roteamento por cliente (ponto único):

```
configuracao_roteamento:
  cliente_id -> { fase: F1..F5, atualizado_em }

funcao ler_assinatura(cliente_id, id):
  fase = rotear(cliente_id)
  se fase em (F1, F2):
      antigo = legado.ler(id)
      se fase == F2 e amostrar(percentual):
          tentar_com_limite_de_tempo:
              novo = novo.ler(id)
              comparar(normalizar(antigo), normalizar(novo), contexto={cliente_id, id})
          capturar qualquer erro: registrar; nunca propagar
      retornar antigo
  senao:
      retornar novo.ler(id)
```

Comparação (a divergência vira dado para investigar, não erro do usuário):

```
funcao comparar(a, b, contexto):
  se a == b: metrica("coincide")
  senao: gravar_divergencia({contexto, valor_antigo: a, valor_novo: b, em: agora()})
```

Carga do histórico, idempotente e segura contra escrita viva:

```
pré-condição: captura de mudanças LEGADO->NOVO ligada antes da primeira extração; exclusão capturada grava
              lápide com versão em NOVO, mantida até o fim das cargas (inclusive reexecuções da cópia bruta)
para cada lote de ids ordenados no legado:
    linha_bruta = legado.extrair(lote)                  # cópia fiel preservada
    para cada reg em linha_bruta:
        resultado = transformar(reg, regras_v7)          # mapeamento versionado
        se resultado.invalido:
            fila_rejeitos.adicionar(reg, motivo)         # nunca descartar em silêncio
            continuar
        novo.inserir_ou_atualizar_se(
            chave = mapa_id[reg.id],
            condicao = destino.versao ausente ou destino.versao <= reg.versao,   # lápide conta como versão
            valor = resultado.valor)
    registrar_checkpoint(lote)                           # reexecução retoma daqui
```

Reconciliação pós-carga (relatório com diferenças explicadas):

```
para cada particao (ex.: cliente_id mod 100):
    comparar contagem(legado, novo) - rejeitos
    comparar conjunto de ids: só no legado (perdido) e só no novo (ressuscitado)
    comparar soma(valor_mensal) e soma(saldo)
    comparar amostra aleatoria de 1% campo a campo
verificar integridade referencial e unicidade no destino
verificar invariante: saldo = soma(lancamentos) por assinatura
saída: tabela { particao, diferenca, causa, decisao: aceita|corrigida|aberta }
critério: zero 'aberta'
```

Roteiro de virada de um cliente (F3 para F4), com retorno:

```
pré-condições: divergência não explicada = 0 por 2 ciclos de fechamento; atraso sync < 5 s;
               sync reverso NOVO->LEGADO testado e ligado em modo sombra
1. congelar escrita do cliente no legado (janela de segundos)
2. drenar sincronização LEGADO->NOVO até atraso 0; conferir soma de controle do cliente
3. inverter sincronização: desligar LEGADO->NOVO; ligar NOVO->LEGADO a partir da posição atual do log de NOVO
4. rotear escrita do cliente para NOVO (fase F4); descongelar
5. monitorar 30 min: erros, divergência reversa, métricas de negócio
retorno (gatilho: erro > limite ou divergência de saldo):
1'. congelar escrita do cliente em NOVO
2'. drenar NOVO->LEGADO até atraso 0; conferir soma de controle do cliente
3'. inverter de novo: desligar NOVO->LEGADO; ligar LEGADO->NOVO a partir da posição atual do log do LEGADO,
    lida depois da drenagem, para não reaplicar o eco do sincronizador; ignorar também origem = sincronizador
4'. rotear escrita para LEGADO (fase F3); descongelar
    (a versão de cada registro continua do maior valor já usado nos dois lados, senão NOVO recusa a mudança)
ponto sem retorno: remoção do sync reverso, após estabilização de 2 ciclos de fechamento
```

## Referências

**Livros**

- Sam Newman, *Monolith to Microservices*, cap. 3 (Parallel Run, Branch by Abstraction, Strangler Fig) e cap. 4 (padrões de transição, transferência de propriedade dos dados, Synchronize Data in Application, Tracer Write) — https://samnewman.io/books/monolith-to-microservices/ — embasa: estrutura do livro e localização dos padrões de execução paralela e de sincronização de dados (página oficial aberta, apenas sumário e descrição dos capítulos). (não aberto: citado por conhecimento consolidado) o texto dos capítulos; a regra de que a transferência de propriedade e a sincronização devem ser incrementais e com fonte de verdade definida está confirmada pelo resumo do padrão Tracer Write e pelos artigos abaixo.
- Scott Ambler, Pramod Sadalage, *Refactoring Databases* (não aberto: citado por conhecimento consolidado) — embasa: refatoração de banco com período de transição em que estruturas antiga e nova coexistem (cap. sobre transição); confirmado de forma independente pelo padrão de mudança paralela e pelo artigo de migração online abaixo.

**Artigos/papers**

- Jacqueline Xu (Stripe Engineering), *Online migrations at scale* — https://stripe.com/blog/online-migrations — embasa: quatro fases (escrita dupla, troca de leituras, troca de escritas, remoção dos dados antigos), cópia preguiçosa mais backfill, comparação de leituras em produção, passos pequenos, erro explícito ao acessar a estrutura antiga, ativação gradual por percentual da escrita dupla.

**Blogs**

- Martin Fowler (e co-autores), *Patterns of Legacy Displacement* — https://martinfowler.com/articles/patterns-legacy-displacement/ — embasa: arquitetura transitória como investimento, interceptação de eventos, dark launching, canary, virada com congelamento ("stop the world"), arqueologia de dependências ocultas antes do corte, mudança de prática organizacional.
- Martin Fowler, *Parallel Change* — https://martinfowler.com/bliki/ParallelChange.html — embasa: expandir, migrar, contrair; liberação possível em qualquer fase; risco de não concluir a contração.
- GitHub Engineering, *Scientist: measure twice, cut over once* — https://blog.github.com/developer-skills/application-development/scientist/ — embasa: execução paralela comparada (controle devolvido, candidato observado, exceções do candidato não propagam, ordem aleatória, medição de duração), uso restrito a leituras sem efeito colateral, dados sujos que testes não cobrem, remoção do experimento ao concluir.
- Martin Fowler, *How to break a Monolith into Microservices* — https://www.martinfowler.com/articles/break-monolith-into-microservices.html — embasa: mover capacidade junto com seus dados, migração incremental quando leitores e escritores não migram juntos, cada passo termina com consumidores redirecionados e código antigo removido.

**Sites/guias de referência**

- Ignacio Herrera, *Tracer Write* (notas sobre decomposição de banco a partir do livro de Newman) — https://herrera-ignacio.github.io/architect-handbook/legacy/architectures/microservices/decomposing-database/tracer-write — embasa: fases de cópia, sincronização e troca de consumidores; duas fontes de verdade durante a transição; riscos de escrita não atômica e de sincronização bidirecional.
- Cockroach Labs, *Rollback Plan* (guia de migração) — https://docs.cockroachlabs.com/docs/molt/migration-considerations-rollback — embasa: estratégias de retorno (reconciliação manual, replicação reversa sob demanda ou bidirecional, escrita dupla), trade-offs entre velocidade, perda de dados e complexidade, e a distinção entre retorno antes e depois de novas escritas.
