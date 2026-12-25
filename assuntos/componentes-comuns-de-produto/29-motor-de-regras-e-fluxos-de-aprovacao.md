---
assunto: componentes-comuns-de-produto
topico: motor-de-regras-e-fluxos-de-aprovacao
resumo: "Como externalizar regras de negócio (tabelas de decisão, expressões, versionamento com vigência, simulação, auditoria) e modelar fluxos de aprovação (alçadas, delegação, prazos, escalonamento, quatro olhos) sem criar uma linguagem de programação mal ferramentada."
quando_ler: "ao decidir tirar regra de negócio do código, ao projetar tabela de decisão ou fluxo de aprovação configurável, ou ao notar que a configuração de regras ganhou laços, variáveis e funções"
relacionados: [componentes-comuns-de-produto/25-arquitetura-de-backoffice, componentes-comuns-de-produto/27-correcao-manual-de-dados, componentes-comuns-de-produto/10-arquitetura-de-notificacoes, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha, concorrencia-e-estado, mensageria-e-processamento-assincrono, identidade-e-acesso, entrega-continua, tempo-dinheiro-e-identificadores, testes-e-qualidade]
---
# Motor de regras e fluxos de aprovação configuráveis

## Conceitos

**Regra de negócio externalizada**: decisão que o negócio quer mudar em ritmo diferente do ciclo de entrega do código (limite de crédito por perfil, faixa de desconto, elegibilidade, roteamento, alçada de aprovação). Externalizar é guardar a regra como **dado** versionado, avaliado por um componente genérico, em vez de `if` espalhado.

**Motor de regras**: componente que recebe fatos de entrada (contexto) e uma base de regras e devolve uma decisão. Há dois modelos computacionais distintos:

- **Avaliação de decisão (funcional)**: entrada → saída, sem efeito colateral e sem regra que dispare outra regra. É o caso de tabelas de decisão e expressões. Determinístico, testável, reproduzível.
- **Regras de produção (condição → ação com encadeamento)**: a ação de uma regra altera fatos e dispara outras regras; a ordem de avaliação é implícita. Poderoso e perigoso: cada regra parece correta isolada, o conjunto se comporta de forma imprevisível, e a depuração é difícil. A fonte dominante recomenda limitar ou eliminar o encadeamento.

**Tabela de decisão**: forma tabular de uma combinação de condicionais. Cada linha (regra) tem condições de entrada e saídas. A **política de acerto** define o que acontece quando mais de uma linha casa:

| Política | Semântica |
|---|---|
| Única | no máximo uma linha casa; mais de uma é erro de modelagem e a avaliação falha |
| Qualquer | várias podem casar, mas todas devem produzir a mesma saída; saída diferente viola a política |
| Primeira | vale a primeira linha que casa, na ordem da tabela (a ordem vira semântica) |
| Ordem de regra | todas as que casam, devolvidas na ordem da tabela |
| Coleta | todas as que casam, sem ordem garantida; com agregador (soma, mínimo, máximo, contagem) devolve um valor |

**Linguagem de expressão**: sublinguagem pequena para condições e cálculos (`valor > 5000 e perfil em ["A","B"]`). Seguro quando é **interpretada por avaliador próprio** com conjunto fechado de operadores e funções, sem acesso a reflexão, E/S, rede, relógio ou memória do processo.

**Linguagem específica de domínio (DSL)**: linguagem pequena para um aspecto do sistema. A DSL **externa** tem sintaxe própria e parser próprio; a **interna** é uma API fluente na linguagem hospedeira. Valor principal: comunicação com o especialista do domínio, não permitir que usuário final programe sozinho.

**Vigência**: intervalo em que uma versão de regra se aplica. Duas datas distintas: **vigência** (quando o negócio quer que valha, dimensão de negócio) e **publicação** (quando o sistema aprendeu a regra, dimensão de sistema). Reproduzir decisão passada exige as duas (bitemporalidade, ver [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/)).

**Fluxo de aprovação**: sequência de etapas em que pessoas ou papéis autorizam, rejeitam ou devolvem um pedido. Elementos: **etapa**, **alçada** (limite de poder de aprovação por valor, risco ou tipo), **aprovador** (papel resolvido em pessoa no momento), **delegação** (transferência temporária e limitada de poder), **prazo** (SLA da etapa), **escalonamento** (o que acontece quando o prazo estoura), **cancelamento** (retirada do pedido ou da etapa) e **decisão registrada** (quem, quando, o quê, por quê).

**Quatro olhos (maker-checker)**: quem solicita ou prepara não pode ser quem aprova. **Segregação de funções (SoD)**: nenhuma pessoa acumula funções que, juntas, permitem fraude ou erro sem detecção; as funções clássicas a separar são autorização, custódia, registro e conciliação.

**Padrões de fluxo de controle** (catálogo de padrões de workflow): sequência, divisão paralela, sincronização, escolha exclusiva, junção N-de-M, **escolha adiada** (a escolha depende de evento externo, p.ex. o primeiro aprovador que age), **marco** (atividade habilitada só até um marco), múltiplas instâncias (um pedido, N aprovadores) e **cancelamento** de atividade ou de caso. Todo desenho de aprovação é composição desses padrões.

Este tópico trata do **modelo de configuração e da semântica** de regras e aprovações. Não cobre máquina de estado no código ([concorrencia-e-estado](../concorrencia-e-estado/)), execução durável de fluxos longos ([mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/)), autorização por políticas ([identidade-e-acesso](../identidade-e-acesso/)) nem feature flags ([entrega-continua](../entrega-continua/)).

## Regras

1. **DEVE** justificar a externalização por mudança real: a regra muda com frequência diferente do código, por pessoas diferentes, ou precisa de vigência e auditoria próprias. Porque: externalizar tem custo permanente (ferramenta, versionamento, teste, depuração) e só compensa quando o ritmo de mudança o paga.
2. **DEVE** manter no código regra estável, regra com lógica algorítmica e regra que o negócio não vai alterar sozinho. Porque: código tem tipo, teste, revisão, depurador e refatoração; configuração livre não tem.
3. **DEVE** começar por tabela de decisão ou lista plana de condições sobre atributos nomeados, antes de qualquer linguagem de expressão. Porque: tabela é auditável por leigo e de cobertura verificável.
4. **DEVE** tornar a avaliação uma função pura: mesma entrada e mesma versão de regra geram a mesma saída, sem relógio, sorteio ou E/S dentro da regra. Porque: sem isso não há reprodução, simulação nem teste confiável. Datas "de hoje" entram como parte do contexto.
5. **DEVE** usar avaliador interpretado com conjunto fechado de operadores, tipos e funções, e limites de tempo, profundidade e tamanho. Porque: expressão configurável é entrada não confiável; avaliar com o interpretador da linguagem hospedeira é execução arbitrária de código.
6. **DEVE** declarar o **esquema de entrada** da regra (atributos, tipos, nulabilidade, unidades) e validar regra e contexto contra ele ao salvar e ao avaliar. Porque: erro de nome ou tipo vira decisão errada silenciosa.
7. **DEVE** definir a política de acerto de cada tabela e validar **completude** (toda entrada possível casa alguma linha ou há linha padrão explícita) e **ausência de conflito** (políticas única e qualquer). Porque: lacuna e sobreposição são as duas falhas típicas de tabela.
8. **DEVE** definir comportamento para nenhuma regra casar e para erro de avaliação: negar ou encaminhar para revisão humana, nunca aprovar por omissão. Porque: o padrão seguro é negar.
9. **DEVE** tratar regra publicada como **imutável**: mudança gera nova versão com `vigente_de`, `vigente_ate`, autor, aprovador e motivo. Porque: versão mutável impede reproduzir o passado.
10. **DEVE** registrar em cada decisão: identificador e versão das regras avaliadas, entrada completa (ou referência imutável a ela), saída, linha ou regra que casou, momento da avaliação e solicitante. Porque: "por que isso foi negado?" precisa de resposta mecânica meses depois.
11. **DEVE** escolher a versão pela data de referência do negócio (data do fato, não do processamento) quando a regra for retroativa, e gravar a data usada. Porque: reprocessamento tardio não pode aplicar a regra errada.
12. **DEVE** testar toda mudança de regra antes de publicar: casos-exemplo versionados com a regra, e **simulação** da versão candidata sobre amostra de decisões passadas, com relatório de diferenças (quem muda de resultado). Porque: o impacto de uma linha de tabela costuma ser invisível na leitura.
13. **DEVE** publicar regra por fluxo próprio (rascunho → validação automática → revisão por outra pessoa → publicação agendada com vigência) com quatro olhos. Porque: a regra é código de produção em forma de dado e merece o mesmo controle de mudança.
14. **DEVERIA** permitir reversão de regra criando nova versão que reaplica o conteúdo anterior, nunca apagando. Porque: histórico linear preserva a auditoria.
15. **DEVERIA** limitar o motor a um contexto estreito, com poucas regras por decisão, e uma decisão por tabela. Porque: se a base exige algoritmo sofisticado de otimização para ficar rápida, já tem mais regras do que alguém consegue compreender.
16. **DEVERIA** compor decisões grandes como grafo acíclico de decisões pequenas (cada uma com entradas e saídas nomeadas) em vez de uma tabela gigante. Porque: decomposição mantém cada tabela legível e testável.
17. **EVITAR** encadeamento (ação de regra que altera fato lido por outra regra) e ordem implícita. Porque: é a fonte dominante de comportamento imprevisível e de depuração cara.
18. **EVITAR** laços, variáveis mutáveis, funções definidas pelo usuário, chamadas de rede e acesso a banco dentro de regra. Porque: cada um aproxima a configuração de uma linguagem de programação sem depurador, teste nem revisão.
19. **EVITAR** prometer que "o negócio escreve as regras sem programador". Porque: na prática a autoria de regras exige disciplina de modelagem e teste; o ganho real é velocidade de mudança com governança, não ausência de engenharia.
20. **DEVE** modelar o aprovador por **papel e alçada**, resolvido em pessoa no momento da criação da etapa e registrado. Porque: fluxo preso a nomes quebra com férias, saída e reorganização.
21. **DEVE** definir alçada por critério objetivo (valor, risco, tipo, cumulativo no período) vindo da tabela de decisão, e permitir mais de uma etapa quando o limite exige. Porque: a alçada é regra de negócio e deve ter o mesmo versionamento das demais.
22. **DEVE** impor SoD no momento da decisão, no servidor: o solicitante não aprova o próprio pedido, o mesmo usuário não aprova duas etapas da mesma instância, e quem altera a regra não aprova a primeira operação que a usa quando isso criar conflito. Porque: restrição só na interface é contornável.
23. **DEVE** impor quatro olhos também à delegação: o delegado herda a alçada apenas até o limite do delegante, com início, fim e escopo, e herda também os impedimentos do delegante (se o delegante era o solicitante ou já decidiu outra etapa, o delegado está impedido). Porque: delegação é o atalho clássico para burlar SoD.
24. **DEVE** associar prazo a cada etapa pendente, com lembrete antes do vencimento e ação explícita no vencimento (escalonar ao superior, redistribuir ao grupo, expirar o pedido). Porque: pedido sem dono nem prazo envelhece em silêncio.
25. **DEVE** tornar o escalonamento determinístico e finito (cadeia de superiores com fim, e destino final definido). Porque: escalonamento circular ou sem destino trava o fluxo.
26. **NÃO DEVE** aprovar automaticamente por silêncio (aprovação tácita) salvo decisão formal de negócio para classe de baixo risco, registrada na própria regra. Porque: expirar por padrão deve negar ou encaminhar, não conceder.
27. **DEVE** definir cancelamento por etapa e por instância, com quem pode cancelar, em quais estados e o efeito sobre decisões já tomadas. Porque: cancelar após aprovação parcial deixa estado ambíguo se não for especificado.
28. **DEVE** tratar a aprovação como **vinculada ao conteúdo aprovado**: guardar resumo ou versão do pedido no momento da aprovação e invalidar aprovações se o pedido mudar de forma material. Porque: aprovar A e executar A' é a falha mais comum de fluxo de aprovação.
29. **DEVE** registrar cada decisão da etapa como evento imutável (quem, papel em exercício, em nome de quem, quando, decisão, justificativa, versão da regra de alçada). Porque: a trilha é o controle compensatório e a evidência de auditoria.
30. **DEVERIA** permitir decisão paralela com regra de junção explícita (todos, N de M, o primeiro que agir) e tratar os pendentes quando a junção se resolve (cancelar os restantes). Porque: sem regra de junção o comportamento dos demais aprovadores é indefinido.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A regra muda mais de uma vez por ciclo de entrega, por quem não programa, ou exige vigência e auditoria próprias | Externalize como tabela de decisão versionada | Mantenha no código, com teste |
| A lógica tem laços, estado, cálculo iterativo ou integração | Código (ou função pura registrada e versionada com o código) | Tabela ou expressão simples |
| Decisão é combinação de poucos atributos com saída discreta (faixa, categoria, alçada) | Tabela de decisão com política única | Expressão em regra única |
| Linhas se sobrepõem de propósito, com prioridade | Política "primeira" ou "ordem de regra" documentada, com testes de ordem | Reescreva até virar única e disjunta |
| Cálculo composto (faixa, soma de componentes) | Coleta com agregador, ou decisões encadeadas em grafo acíclico | Uma tabela por componente |
| Precisa de condição aritmética ou textual | Linguagem de expressão interpretada, fechada e com limites | Atributos derivados calculados antes, no código |
| Usuário avançado precisa de vocabulário próprio do domínio | DSL externa pequena com parser e validador | Tabela com listas de valores controladas |
| Regra deve valer a partir de data futura ou retroativa | Versão com vigência e data de referência no contexto | Publicação imediata sem vigência |
| Regra afeta dinheiro, crédito, acesso ou compliance | Publicação com quatro olhos e simulação obrigatória | Publicação com revisão simples |
| Tentação de usar encadeamento de regras | Decompor em decisões sequenciais com entradas e saídas explícitas | Se for inevitável, limite de iterações, ordem explícita e trilha de disparos |
| Pedido de aprovação simples (um aprovador por valor) | Uma etapa com alçada vinda da tabela | Fluxo de várias etapas |
| Mais de um aprovador exigido | Etapas sequenciais ou paralelas com regra de junção explícita | Papel único com quórum |
| Aprovador ausente | Delegação com período e limite, ou redistribuição ao grupo | Escalonar ao superior no vencimento |
| Prazo vence sem decisão | Escalonar; no fim da cadeia, expirar com negação ou encaminhar a um responsável nomeado | Nunca aprovar por silêncio |
| Pedido muda depois de aprovado | Invalidar aprovações e reiniciar a alçada | Se a mudança for não material, registrar e manter |
| Organização pequena sem pessoas para SoD | Controles compensatórios: trilha, revisão posterior independente, relatório de exceções | Separar funções |
| A base tem centenas de regras com dependências | Reestruturar em decisões menores por contexto | Avaliar uso de motor de produção com ferramental, simulação e cobertura |

> Nota (posição minoritária): parte da indústria e dos fornecedores defende motor de regras de produção com encadeamento como plataforma central e autoria pelo próprio negócio. A posição dominante nas fontes técnicas independentes é mais cautelosa: embuti-lo como componente restrito, com poucas regras, sem encadeamento, e preferir DSL ou tabelas feitas sob medida ao contexto. Este tópico adota a segunda.

> Nota (terminologia): "quatro olhos", "maker-checker" e "controle dual" são usados quase como sinônimos. Aqui, quatro olhos é a regra (duas pessoas distintas) e SoD é o princípio mais amplo (separar funções incompatíveis).

## Checklist

**Ao planejar**
- [ ] Cada regra candidata tem justificativa de mudança (frequência, autor, vigência, auditoria); as demais ficam no código.
- [ ] Decidido o formato (tabela, expressão, DSL) e o conjunto fechado de operadores e funções.
- [ ] Esquema de entrada declarado (atributos, tipos, nulos, unidades).
- [ ] Política de acerto por tabela e comportamento para "nenhuma regra casa" e "erro de avaliação" (padrão: negar ou revisão humana).
- [ ] Modelo de versão com `vigente_de`, `vigente_ate`, data de referência e momento de publicação.
- [ ] Definido o que compõe o registro de decisão e por quanto tempo é retido.
- [ ] Fluxo de publicação de regra com rascunho, validação, revisão por outra pessoa, simulação e vigência.
- [ ] Mapa de papéis, alçadas e matriz de funções incompatíveis (SoD).
- [ ] Regras de delegação (escopo, limite, início, fim), prazos, escalonamento com destino final e cancelamento.
- [ ] Definido o que invalida uma aprovação já dada.
- [ ] Critérios objetivos que sinalizam "o motor virou linguagem de programação" e plano de reação.

**Ao revisar**
- [ ] A mesma entrada com a mesma versão produz a mesma saída (teste de reprodução com decisão histórica).
- [ ] Tabelas verificadas para lacuna e sobreposição.
- [ ] Nenhuma regra executa código arbitrário; limites de tempo, profundidade e tamanho presentes.
- [ ] Versão publicada não pode ser editada; reversão gera nova versão.
- [ ] Decisão registra versão da regra, entrada, saída e regra que casou.
- [ ] Simulação sobre amostra real mostra diferenças antes da publicação.
- [ ] SoD verificada no servidor (solicitante, etapas repetidas, delegado, autor da regra).
- [ ] Prazo e escalonamento testados com relógio simulado; cadeia termina.
- [ ] Mudança material do pedido invalida aprovações.
- [ ] Sem aprovação tácita fora de exceção formal.
- [ ] Testes cobrem negação, expiração, cancelamento, delegação e junção paralela.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Configuração com variáveis, laços, funções definidas pelo usuário ou "scripts" | Congelar o conjunto de construções; mover lógica para código versionado e expor como função nomeada |
| Regras que disparam outras regras e a ordem importa | Decompor em decisões sequenciais com saídas explícitas |
| Só uma pessoa entende a base de regras e há "regra mágica" sem dono | Dono por tabela, testes obrigatórios, documentação gerada da própria regra |
| Mudar uma regra exige deploy mesmo assim | O formato não é dado: ou voltar ao código, ou separar o pipeline de publicação |
| Mudança de regra publicada sem teste, direto em produção | Fluxo com rascunho, simulação e revisão por outra pessoa |
| Não é possível dizer qual regra produziu uma decisão antiga | Registrar versão e entrada na decisão; guardar versões imutáveis |
| Regra editada no lugar, histórico perdido | Versão imutável com vigência |
| Regra avaliada com a data do processamento em reprocessamentos | Data de referência explícita no contexto |
| Avaliador de expressão usa o interpretador da linguagem hospedeira | Interpretador próprio, restrito, com limites |
| Tabela sem linha padrão e com lacunas de cobertura | Validar completude; linha padrão explícita |
| Linhas sobrepostas resolvidas "pela ordem" sem documentação | Declarar política e testar a ordem, ou reescrever como disjuntas |
| Centenas de regras, algoritmo de otimização necessário para o desempenho | Reduzir escopo, particionar por contexto, remover regras mortas |
| Regra acessa banco ou serviço remoto durante a avaliação | Buscar os dados antes e passar como contexto |
| Aprovador cadastrado como pessoa, não papel | Papel resolvido no momento, com registro da pessoa |
| Solicitante consegue aprovar o próprio pedido por delegação ou pela segunda etapa | SoD no servidor: exclusões herdadas pela delegação e unicidade de aprovador por instância |
| Pedido aprovado e depois editado sem nova aprovação | Vincular aprovação ao conteúdo; invalidar na mudança material |
| Pedidos pendentes há semanas sem dono | Prazo por etapa, escalonamento com destino final, painel de pendências |
| Aprovação automática por tempo | Expirar com negação ou encaminhar; exceção só por regra formal |
| Delegação ilimitada ou sem prazo | Delegação com início, fim, escopo e limite |
| Aprovadores paralelos continuam pendentes depois que a junção resolveu | Regra de junção que cancela os restantes e registra o motivo |
| Administrador edita decisão ou aprovação direto no banco | Correção por fluxo próprio com trilha (ver [27-correcao-manual-de-dados](./27-correcao-manual-de-dados.md)) |

## Exemplo agnóstico

Esquema neutro de tabela de decisão versionada, avaliação e registro de decisão.

```
-- Regra: conjunto de versões de uma tabela de decisão
tabela_decisao(id, nome, esquema_entrada, politica_acerto, saida_padrao)
versao_tabela(
  tabela_id, versao,
  vigente_de, vigente_ate NULL,
  publicada_em, publicada_por, aprovada_por, motivo,
  estado,                      -- rascunho | validada | publicada | arquivada
  hash_conteudo                -- imutável após publicada
)
linha_tabela(tabela_id, versao, posicao, condicoes JSON, saidas JSON)

-- Decisão tomada (append-only)
decisao_registrada(
  id, tabela_id, versao, data_referencia, avaliada_em,
  solicitante, entrada JSON, saida JSON, linha_casada, resultado -- casou | padrao | erro
)

-- Alçada: saída da tabela
tabela alcada_aprovacao: entradas {tipo, valor, risco}
  linha 1: risco != "alto" e valor <= 1000           -> {papeis: ["analista"], etapas: 1}
  linha 2: risco != "alto" e 1000 < valor <= 20000   -> {papeis: ["gerente"], etapas: 1}
  linha 3: risco = "alto" ou valor > 20000           -> {papeis: ["gerente","diretor"], etapas: 2}
  politica: unica (linhas disjuntas); padrao: {papeis: ["comite"], etapas: 1}
```

```
funcao avaliar(tabela_id, contexto, data_referencia):
  versao = SELECT * FROM versao_tabela
           WHERE tabela_id = :t AND estado = 'publicada'
             AND vigente_de <= :data_referencia
             AND (vigente_ate IS NULL OR :data_referencia < vigente_ate)
  se versao nao unica: retornar falha("sem versao vigente ou sobreposta")
  se contexto nao casa versao.esquema_entrada: retornar falha("entrada invalida")   -- tipos e nulos
  casadas = [l PARA l EM linhas(versao) SE interpretar(l.condicoes, contexto)]
  conforme versao.politica_acerto:
    unica:  se len(casadas) > 1: retornar falha("conflito"); saida = casadas[0] ou padrao
    primeira: saida = casadas[0] ou padrao
  gravar decisao_registrada(resultado = casou | padrao, ...)
  retornar saida

funcao falha(motivo):                                -- toda falha deixa registro
  gravar decisao_registrada(resultado = erro, saida = motivo, ...)
  retornar REVISAO_HUMANA                            -- o chamador nega ou encaminha; nunca aprova
```

```
-- Fluxo de aprovação: instância e etapas
pedido_aprovacao(id, tipo, solicitante, conteudo_hash, revisao, alcada_versao, estado)
  -- revisao sobe a cada edição material; decisão de revisão anterior não vale
  -- estado: pendente | aprovado | rejeitado | cancelado | expirado
etapa(
  pedido_id, ordem, papel_exigido, prazo_em, junção,  -- todos | n_de_m | primeiro
  estado                                              -- aguardando | aberta | concluida | expirada
)
etapa_responsavel(pedido_id, ordem, pessoa)           -- resolvido do papel ao criar a etapa e registrado
decisao_etapa(id, pedido_id, ordem, decisor, em_nome_de NULL,
              resultado, justificativa, decidida_em, revisao, conteudo_hash)  -- append-only

funcao decidir(pedido_id, ordem, usuario, resultado, hash_visto):
  transacao:
    pedido = ler com bloqueio; etapa = ler com bloqueio       -- decisões simultâneas entram em fila
    exigir pedido.estado = 'pendente' e etapa.estado = 'aberta'
    exigir hash_visto = pedido.conteudo_hash                  -- decide sobre o que viu
    se usuario EM responsaveis(etapa): delegante = nulo
    senao: delegante = responsavel(etapa) com delegacao vigente para usuario, no escopo e no limite
           exigir delegante nao nulo
    pessoas = {usuario, delegante} sem nulos                  -- o delegado herda os impedimentos do delegante
    exigir pedido.solicitante NAO EM pessoas                  -- quatro olhos
    anteriores = decisor e em_nome_de das decisões da revisao atual, em qualquer etapa
    exigir pessoas sem interseção com anteriores              -- SoD entre etapas, com delegação
    gravar decisao_etapa(usuario, em_nome_de = delegante, pedido.revisao, pedido.conteudo_hash, ...)
    avançar_ou_encerrar(pedido, etapa)                        -- aplica a regra de junção

funcao editar_pedido(pedido_id, conteudo_novo):               -- único caminho de edição
  transacao:
    pedido = ler com bloqueio; exigir pedido.estado = 'pendente'
    pedido.conteudo_hash = hash(conteudo_novo)
    se mudança material:
      pedido.revisao += 1                                     -- decisões anteriores deixam de valer
      reavaliar alçada e recriar as etapas a partir da primeira
    senao: registrar a edição; nas próximas decisões vale o hash novo

funcao ao_vencer_prazo(pedido_id, ordem, prazo_disparado):
  transacao:
    pedido = ler com bloqueio; etapa = ler com bloqueio
    se etapa.estado != 'aberta' ou etapa.prazo_em != prazo_disparado: retornar   -- já decidida ou reatribuída
    se tem_superior(responsaveis(etapa)): reatribuir e criar novo prazo
    senao: etapa.estado = 'expirada'; pedido.estado = 'expirado'   -- negação ou encaminhamento ao responsável final
    notificar(...) pela caixa de saída

-- na execução do pedido aprovado: exigir hash(conteudo a executar) = pedido.conteudo_hash
```

Simulação antes de publicar:

```
funcao simular(tabela_id, versao_candidata, amostra):
  para cada d EM amostra:                       -- decisões reais passadas
    nova = avaliar_com(versao_candidata, d.entrada, d.data_referencia)
    se nova != d.saida: diferencas.add(d.id, d.saida, nova)
  retornar {total, mudaram: len(diferencas), distribuicao_por_saida, exemplos}
```

## Referências

**Livros**
- Martin Fowler com Rebecca Parsons, *Domain-Specific Languages* (2010), visão geral e catálogo de padrões — https://martinfowler.com/books/dsl.html — embasa: DSL interna e externa, quando preferir DSL, valor de comunicação com o especialista do domínio.
- Martin Fowler, *Patterns of Enterprise Application Architecture*, capítulo sobre lógica de domínio — (não aberto: citado por conhecimento consolidado) — embasa: separação entre lógica de domínio e infraestrutura; regra confirmada pelas fontes abertas acima.
- van der Aalst et al., *Workflow Patterns* (MIT Press, 2016), (não aberto: citado por conhecimento consolidado; a versão em artigo foi aberta abaixo) — embasa: catálogo de padrões de fluxo de controle.

**Artigos/papers**
- W.M.P. van der Aalst, A.H.M. ter Hofstede, B. Kiepuszewski, A.P. Barros, *Workflow Patterns*, Distributed and Parallel Databases 14(1), 2003 (metadados e resumo) — https://eprints.qut.edu.au/9950 — embasa: padrões de workflow como linguagem comum, independente de produto.
- Workflow pattern (verbete com categorias do artigo de 2003) — https://en.wikipedia.org/wiki/Workflow_pattern — embasa: escolha adiada, marco, múltiplas instâncias, cancelamento.

**Blogs**
- Martin Fowler, *Rules Engine*, 2009 — https://martinfowler.com/bliki/RulesEngine.html — embasa: motor de regras como componente embutido, riscos do encadeamento, promessa de autoria pelo negócio, preferência por DSL restrita e poucas regras, testes com dados de produção.
- Martin Fowler, *Decision Table* (catálogo de DSLs) — https://martinfowler.com/dslCatalog/decisionTable.html — embasa: tabela de decisão como substituto legível de condicionais combinadas.

**Sites/guias de referência**
- OMG, *Decision Model and Notation (DMN)* — https://www.omg.org/spec/DMN/ — embasa: modelagem padronizada de decisões com notação gráfica e linguagem de expressão executável; uso junto de modelos de processo.
- Documentação de hit policies de uma implementação de DMN — https://docs.camunda.io/docs/components/modeler/dmn/decision-table-hit-policy/ — embasa: semântica das políticas de acerto única, qualquer, primeira, ordem de regra e coleta com agregador.
- Separation of duties — https://en.wikipedia.org/wiki/Separation_of_duties — embasa: definição de SoD, quatro funções a separar, quatro olhos, riscos e controles compensatórios.
- OWASP, *Authorization Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — embasa: negar por padrão, menor privilégio, necessidade de registrar decisões de autorização.
