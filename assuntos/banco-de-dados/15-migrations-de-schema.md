---
assunto: "banco-de-dados"
topico: "migrations-de-schema"
resumo: "Como mudar o esquema de um banco vivo sem indisponibilidade: migrations versionadas, DDL que bloqueia × online, tabela sombra, backfill em lotes, avanço corretivo e verificação em CI."
quando_ler: "ao criar ou alterar tabelas, colunas, índices ou constraints em banco com dados e tráfego, ou ao desenhar o fluxo de migrations de um repositório"
relacionados: [banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/05-modelagem-fisica-e-tipos-de-dados, banco-de-dados/09-indices, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/16-particionamento, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/23-cdc-captura-de-mudancas]
---
# Migrations e evolução de schema

## Conceitos

**Migration**: unidade versionada, pequena e imutável que leva o banco do estado N ao estado N+1. Contém DDL (esquema), DML de dados de referência ou correção, e eventualmente código de banco (visões, funções). Cada banco registra em uma **tabela de histórico** quais migrations aplicou, com identificador, checksum e instante. O histórico faz cada banco (local, CI, homologação, produção) informar a própria versão.

**Dois modelos de controle**

- **Versionado (baseado em mudança)**: o repositório guarda a sequência de scripts. Todos os ambientes executam os mesmos arquivos, na mesma ordem. É determinístico, auditável e não exige inspecionar o banco alvo. O autor planeja cada passo.
- **Declarativo (baseado em estado)**: o repositório guarda o esquema desejado e uma ferramenta calcula o plano de diferenças contra o banco alvo. É ágil em desenvolvimento local, mas o SQL executado é gerado na hora de aplicar, varia por contexto e exige revisão do plano em tempo real. Não sabe distinguir renomear de remover+criar, nem expressar backfill.
- **Híbrido**: declarativo no desenvolvimento local, geração de arquivo versionado (diff) revisado e commitado, e só o versionado chega a ambientes compartilhados.

**Esquema, dados e código evoluem juntos.** Uma refatoração de banco tem três partes: a mudança do esquema, a migração dos dados e a atualização do código de acesso. Tratar só a primeira quebra produção.

**Por que DDL é perigoso em banco vivo.** Três mecanismos:

1. **Lock exclusivo**: muitas formas de `ALTER TABLE` exigem o lock mais forte da tabela, que bloqueia leitura e escrita.
2. **Reescrita da tabela**: algumas mudanças copiam todas as linhas e índices (tempo proporcional ao tamanho, até 2× de disco, bloqueio durante a cópia).
3. **Fila de locks**: um DDL que espera um lock conflitante faz todas as consultas posteriores esperarem atrás dele. O estrago começa antes de o DDL rodar. Uma transação longa aberta, mesmo parada, basta para formar a fila.

**Três famílias de técnica**

1. **DDL metadado-apenas ou online nativo**: o motor altera o catálogo (ou constrói índice sem bloquear escritas) sem reescrever dados ou sem bloquear DML. O modo online não é livre de lock: ainda toma lock exclusivo breve de metadados, no mínimo ao final, e por isso espera transações abertas e forma fila como qualquer DDL. Em replicação que reexecuta o comando, a réplica só o inicia depois que ele termina na origem e segura as escritas concorrentes até concluir: operação de horas gera horas de atraso.
2. **Online schema change externo (tabela sombra)**: cria cópia da tabela com o novo esquema, copia linhas em pedaços, mantém a cópia sincronizada com as escritas em andamento, e troca as tabelas com um rename atômico. A sincronização usa **triggers** na tabela original ou **leitura do log de replicação** (assíncrona, sem custo na transação, pausável).
3. **Parallel change (expand → migrate → contract)** na camada de dados: adiciona a estrutura nova ao lado da velha, migra dados e leitores, remove a velha depois. Para mudanças incompatíveis (renomear, trocar tipo, dividir tabela). A coordenação com versões de aplicação e pipeline de deploy está em `../entrega-continua/` (não coberta aqui).

**Protocolo de esquema em sistemas distribuídos.** Quando servidores não migram ao mesmo tempo, qualquer mudança que torne um estado intermediário inconsistente pode corromper dados. A solução formal é decompor a mudança em passos intermediários (por exemplo: delete-only → write-only → pública) de modo que nunca coexistam mais de duas versões adjacentes do esquema. É o fundamento teórico do parallel change.

## Regras

### Organização e fluxo

1. **DEVE** versionar todo artefato de banco (DDL, dados de referência, código de banco, correções de dados) no mesmo repositório do código que o usa. Porque: cada versão do código precisa de um esquema rastreável e reproduzível.
2. **DEVE** aplicar mudanças apenas por migrations executadas por ferramenta, nunca por DDL manual em ambiente compartilhado. Porque: mudança manual cria deriva entre ambientes e quebra reprodutibilidade.
3. **DEVE** tratar migration já aplicada em ambiente compartilhado como imutável. Para corrigir, criar nova migration. Porque: o checksum do histórico detecta edição, e reescrever o passado deixa bancos em estados divergentes.
4. **DEVE** manter cada migration pequena e com uma única intenção (uma mudança de esquema, ou um backfill, não os dois). Porque: facilita revisão, retomada após falha e isolamento de locks.
5. **DEVE** garantir que cada migration seja executada uma única vez por banco e em ordem total, com lock global de execução (um único executor por banco). Porque: execuções concorrentes de duas instâncias da aplicação corrompem o histórico.
6. **DEVERIA** tornar cada migration idempotente quando o motor permitir (`IF NOT EXISTS`, `IF EXISTS`, checagem de catálogo). Porque: DDL parcialmente aplicado (sem transação) precisa poder ser reexecutado após falha.
7. **DEVERIA** dar a cada desenvolvedor e ao CI um banco próprio, descartável e reconstruível do zero pelas migrations. Porque: permite testar migrations sem coordenação e prova que a sequência completa funciona.
8. **DEVERIA** integrar migrations na linha principal ao menos diariamente e deixar o CI aplicá-las em banco limpo e rodar a suíte inteira. Porque: conflitos de ordem e de esquema aparecem cedo e pequenos.
9. **DEVERIA** centralizar o acesso a dados em uma camada identificável. Porque: refatorações de banco exigem saber onde cada coluna é usada.
10. **EVITAR** gerar migrations automaticamente de um diff de estado e aplicá-las sem revisão humana. Porque: o gerador não sabe a intenção (rename vs. drop+add perde dados) nem o custo de lock.

### Segurança do DDL em banco vivo

11. **DEVE** definir, na sessão da migration, um **tempo limite de espera por lock curto** (ordem de segundos) e um limite de duração do comando maior, e falhar rápido com nova tentativa em vez de esperar indefinidamente. Porque: impede a formação de fila de locks que derruba o tráfego atrás do DDL.
12. **DEVE** executar migrations de DDL fora de transações de longa duração e garantir que não haja transações antigas abertas no momento. Porque: DDL aguarda transações que tocam a tabela, e uma transação parada trava tudo atrás dele.
13. **DEVE** consultar a matriz de bloqueio do motor em uso para cada operação nova antes de escrevê-la (qual lock, se reescreve, se permite DML concorrente). Porque: o mesmo comando tem custos opostos entre motores e versões.
14. **DEVE** construir índice em tabela grande com o modo que não bloqueia escritas e, se o modo exigir, fora de transação. Porque: o modo padrão bloqueia escritas durante toda a construção.
15. **DEVE** verificar e remover índice inválido deixado por construção concorrente que falhou (violação de unicidade, deadlock, cancelamento). Porque: o índice inválido é ignorado pelas consultas, mas continua custando escrita.
16. **DEVE** adicionar constraint (chave estrangeira, check, não nulo) em duas fases quando o motor suportar: registrar sem validar linhas existentes (só novas linhas são checadas) e validar depois com lock fraco. Porque: a validação completa sob lock forte varre a tabela inteira.
17. **DEVE** adicionar coluna **sem reescrita**: nula ou com default constante/não volátil quando o motor guarda o default no catálogo. Para default volátil ou calculado, adicionar a coluna sem default, definir o default, e preencher em lotes. Porque: o default volátil reescreve a tabela.
18. **DEVERIA** adicionar coluna não nula em passos: coluna nula → default para novas linhas → backfill → constraint não nula (em duas fases, como na regra 16). Porque: `NOT NULL` direto varre a tabela sob lock forte.
19. **DEVERIA** definir chave primária na criação da tabela. Porque: adicioná-la depois reconstrói a tabela.
20. **EVITAR** trocar tipo de coluna, reordenar colunas, converter charset/collation ou remover chave primária em lugar. Porque: normalmente reescrevem a tabela e bloqueiam escrita. Alargar texto de tamanho variável costuma ser exceção, mas depende dos limites internos de armazenamento do motor.
21. **EVITAR** combinar vários subcomandos de alteração em um único `ALTER` sem checar o lock resultante. Porque: o lock efetivo é o do subcomando mais forte.

### Mudanças incompatíveis

22. **DEVE** fazer **expand → migrate → contract** para renomear coluna/tabela, trocar tipo, dividir ou fundir estruturas: criar a nova, escrever nas duas (dual write), preencher o histórico, mover leituras, tornar a velha opcional (remover `NOT NULL` ou dar default), parar de escrever nela, remover a velha em migration posterior. Porque: renomear em lugar quebra imediatamente todo cliente que usa o nome antigo.
23. **DEVE** entregar a migration de **expansão** (aditiva, retrocompatível) antes do código que a usa, e a de **contração** (destrutiva) só depois que nenhum cliente, job, relatório ou consumidor externo usa a estrutura velha. Porque: cada passo deve ser compatível com a versão de código imediatamente anterior e posterior (nunca mais de duas versões coexistem).
24. **DEVERIA** comparar, em produção, o resultado lido da estrutura velha com o da nova e alertar em qualquer divergência antes de trocar as leituras. Porque: bugs de dual write só aparecem com tráfego real.
25. **DEVERIA** tornar a estrutura velha ruidosa (falhar ou logar) antes de apagá-la. Porque: revela chamadores esquecidos enquanto ainda é reversível.
26. **DEVE** iniciar o backfill só depois que todas as instâncias estiverem em dual write; se a ordem for inversa, rerodá-lo do início (checkpoint zerado) depois disso. Porque: linhas gravadas por instância sem dual write, atrás do ponto já percorrido, ficam sem a estrutura nova. O backfill não basta: linha que uma instância preencheu nas duas formas e outra, ainda sem dual write, alterou depois só na velha fica preenchida e vencida. Por isso, depois do backfill, **DEVE** rodar um **reparo** que regrava toda linha em que a forma nova difere da calculada a partir da velha, até zero divergências, e só então mover a leitura (ver [migrations coordenadas com a implantação](../entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao.md)).
27. **DEVE** expor estrutura antiga por visão ou trigger de compatibilidade durante o período de transição quando há consumidores que não controlamos, e removê-la com data. Porque: a transição sem prazo vira dívida permanente.

### Tabela sombra (online schema change externo)

28. **DEVE** usar ferramenta de online schema change quando a operação exige reescrita de tabela grande e o motor não faz online nativo, e preferi-la mesmo com modo online quando há réplicas de leitura ou perda máxima apertada e o DDL atrasaria as réplicas pela duração inteira. Porque: cópia em pedaços com sincronização mantém a tabela disponível e pode ser estrangulada por atraso.
29. **DEVERIA** preferir sincronização por **leitura do log de replicação** a triggers em tabelas de tráfego alto. Porque: triggers pagam custo dentro da transação do cliente, competem por locks, não podem ser pausados sem perder dados e tornam impraticável rodar várias migrações ao mesmo tempo.
30. **DEVE** estrangular (throttle) a cópia por atraso de réplicas, carga do servidor (conexões ativas) e sinal manual (arquivo ou comando), com limite crítico que aborta. Porque: a cópia compete com o tráfego e pode atrasar réplicas.
31. **DEVE** exigir chave primária ou única na tabela migrada. Porque: o replay de deletes e atualizações precisa identificar linhas.
32. **DEVE** testar a migração numa réplica ou clone antes de produção (copiar, trocar, comparar as duas tabelas). Porque: valida a ferramenta e o tempo sem risco.
33. **DEVERIA** adiar o corte (rename atômico) para uma janela escolhida, mantendo a sombra sincronizada. Porque: o corte é o único ponto de risco e deve ser controlado por humano.
34. **EVITAR** adicionar índice único por sombra com cópia que ignora duplicatas. Porque: linhas duplicadas são descartadas em silêncio.
35. **EVITAR** tabelas com chaves estrangeiras referenciando-as sem plano explícito para o rename. Porque: o rename atômico não funciona com referências; é preciso reconstruir ou recriar as constraints.

### Backfill e migração de dados

36. **DEVE** executar backfill **em lotes pequenos** por faixa de chave primária (ex.: 1.000 a 10.000 linhas), com transação por lote, pausa entre lotes e retomada pela última chave processada. Porque: uma única `UPDATE` gigante segura locks, incha o log de transações e atrasa réplicas.
37. **DEVE** rodar backfill **fora da transação da migration de esquema**, como job separado e reexecutável. Porque: misturá-lo mantém lock de DDL durante toda a cópia.
38. **DEVE** tornar o backfill **idempotente** (só atualiza linhas ainda não preenchidas), com o predicado `nova_coluna IS NULL` repetido **no comando que grava** e o valor calculado a partir do dado atual da linha. Porque: permite parar, retomar e rerodar, e impede que valor lido antes sobrescreva o que o dual write gravou no intervalo.
39. **DEVE** monitorar atraso de réplicas, carga e duração por lote, e ajustar tamanho do lote e pausa dinamicamente. Porque: o backfill é carga de produção.
40. **DEVERIA** ler da réplica ou de uma fonte offline e escrever com baixa prioridade. Porque: não disputa recursos do caminho crítico.
41. **DEVERIA** validar o resultado por contagem e amostra (ou checksum por faixa) antes de apertar constraints ou trocar leituras. Porque: backfill silenciosamente incompleto corrompe a fase seguinte.
42. **EVITAR** gatilhos de negócio disparando durante o backfill (ou desativá-los de forma controlada). Porque: efeitos colaterais em milhões de linhas (eventos, e-mails, auditoria).
43. **EVITAR** carregar tabelas inteiras na memória do script. Porque: a memória é proporcional ao tamanho da tabela.

### Reversão × avanço corretivo

44. **DEVERIA** preferir **avanço corretivo** (nova migration que conserta) a rollback em produção. Porque: o rollback de DDL com dados perdidos é impossível e o rollback de dados escritos depois é incompleto.
45. **DEVE** exigir rota de recuo para migrations **aditivas**: basta o código ignorar a estrutura nova; a remoção fica para depois. Porque: o recuo seguro é o código voltar à versão anterior, não o esquema.
46. **DEVE** tratar migrations **destrutivas** (drop de coluna/tabela, truncamento, conversão com perda) como irreversíveis: exigir cópia ou backup verificado e a fase de contração separada e tardia. Porque: não há como restaurar dados apagados sem backup.
47. **DEVERIA** escrever scripts de "undo" só para ambiente de desenvolvimento, se for útil. Porque: em produção o desfazer raramente é seguro, e o script não testado engana.
48. **DEVERIA** usar transação por migration quando o motor suporta DDL transacional (tudo ou nada), e registrar passos manualmente quando não suporta (DDL com commit implícito). Porque: em motores sem DDL transacional a falha no meio deixa estado parcial.

### Verificação em CI

49. **DEVE** aplicar todas as migrations a um banco vazio no CI e rodar a suíte de testes. Porque: prova que a sequência é executável do zero.
50. **DEVE** aplicar as migrations novas sobre uma cópia do esquema (e idealmente do volume) da versão de produção. Porque: pega erros que só ocorrem com dados reais (violação de constraint, tempo longo).
51. **DEVE** rodar um **linter de DDL perigoso** que reprova operações do catálogo da seção Decisões (índice sem modo concorrente, `NOT NULL` direto, rename de coluna, troca de tipo, FK validada na criação, backfill dentro de DDL) com exceção explícita e justificada em comentário. Porque: transforma conhecimento operacional em gate automático.
52. **DEVERIA** comparar o esquema resultante das migrations com o esquema declarado (detecção de deriva) e com o ambiente real periodicamente. Porque: detecta edição manual ou migration editada.
53. **DEVERIA** medir o tempo de lock e a duração de cada migration em homologação com volume parecido com o de produção. Porque: o tempo em tabela pequena não prevê o de tabela grande.
54. **DEVERIA** verificar o arquivo de integridade da sequência (hash encadeado ou checksum) no CI. Porque: detecta dois ramos que adicionaram migrations conflitantes.

### Times e ramos paralelos

55. **DEVE** garantir ordem única e sem lacunas ambíguas: usar prefixo temporal (data/hora) ou número sequencial com detecção de conflito no merge. Porque: dois ramos criando a "migration 42" geram versões divergentes.
56. **DEVE** definir uma política para migrations que chegam fora de ordem (mais antiga que a última aplicada): ou o executor as rejeita, ou as aplica apenas com revisão explícita. Porque: aplicar silenciosamente pode produzir estado diferente do testado.
57. **DEVERIA** ter um dono por tabela ou domínio revisando migrations que a alteram, e proibir migrations que alterem esquema de outro domínio sem aviso. Porque: reduz conflito de intenção entre times.
58. **DEVERIA** quando houver conflito de merge de migrations: renumerar a mais nova, reconstruir banco limpo e rerodar migrations e testes. Porque: é o único jeito de provar a convivência.
59. **DEVERIA** manter migrations curtas e mergear cedo. Porque: ramo longo com migration pendurada tende a conflitar.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Ambientes compartilhados, auditoria, vários times, CI sem acesso ao banco | Migrations versionadas | Declarativo só em desenvolvimento local |
| Desenvolvimento local rápido | Declarativo gerando arquivo versionado revisado (híbrido) | Escrever migrations à mão |
| Adicionar coluna nula ou com default constante | DDL direto (metadado-apenas) após confirmar no motor | Coluna sem default → definir default → backfill em lotes |
| Adicionar coluna não nula | Coluna nula → default → backfill → constraint em duas fases | Evitar `NOT NULL` direto em tabela grande |
| Criar índice em tabela grande com tráfego | Modo concorrente/online, fora de transação | Janela de manutenção só se o motor não tem modo online |
| Criar índice único em tabela grande | Concorrente + verificar duplicatas antes | Backfill de limpeza antes de criar |
| Adicionar FK ou check | Registrar sem validar, validar depois | Em motor sem isso, avaliar tabela sombra ou janela |
| Remover coluna | Parar de ler → torná-la opcional (sem `NOT NULL` ou com default) → parar de escrever → esperar → drop em migration posterior | Se o motor faz drop como metadado, ainda assim exigir contração tardia |
| Renomear coluna ou tabela | Expand/contract com dual write e backfill | Visão de compatibilidade durante a transição |
| Trocar tipo de coluna | Coluna nova + dual write + backfill + troca de leitura + drop | Em lugar apenas para alargamento comprovadamente sem reescrita |
| Operação que reescreve tabela grande e o motor não faz online | Tabela sombra via log de replicação | Triggers se não há acesso ao log; janela se tabela pequena |
| Motor faz online nativo, a operação é longa e há réplicas de leitura ou failover que depende delas | Tabela sombra com throttle por atraso | Online nativo com timeout de lock e checagem de transações longas, se o atraso das réplicas for aceitável |
| Tabela pequena (milissegundos de lock) e baixo tráfego | DDL direto com timeout de lock | — |
| Backfill > poucos milhares de linhas | Job em lotes, idempotente, com throttle | `UPDATE` único só em tabela pequena |
| Migration aditiva falhou em produção | Avançar corrigindo ou recuar o código; manter estrutura | Evitar rollback do DDL |
| Migration destrutiva errada | Restaurar de cópia ou backup verificado | Não há atalho: por isso a contração fica separada |
| Motor tem DDL transacional | Uma transação por migration | Passos pequenos e idempotentes e tratamento manual de falha parcial |
| Dois ramos com a mesma versão | Renumerar a mais nova e reconstruir banco | Prefixo temporal para reduzir colisão |
| Consumidores externos usam a estrutura | Período de transição com visão e prazo | Sem consumidores externos, contração mais rápida |

**Catálogo de operações perigosas e alternativas** (aplicável a qualquer motor, confirmar a matriz local):

| Operação | Risco | Alternativa segura |
|---|---|---|
| Coluna com default volátil | Reescreve a tabela | Sem default → definir default → backfill em lotes |
| Índice no modo padrão | Bloqueia escritas durante toda a construção | Modo concorrente/online (fora de transação) |
| FK/check validado na criação | Lock forte + varredura total | Sem validar → validar em migration separada |
| `NOT NULL` direto | Varredura total sob lock forte | Se o motor aceita `NOT NULL` não validado: registrar sem validar → validar. Senão: check "não nulo" sem validar → validar → `NOT NULL` → remover check |
| Renomear coluna/tabela | Quebra clientes ativos | Expand/contract |
| Trocar tipo de coluna | Reescrita da tabela | Coluna nova + migração |
| Remover coluna | Quebra clientes e perde dados | Parar de usar → contrair depois |
| Backfill em transação única | Locks longos, log inchado, lag | Lotes fora de transação |
| DDL sem timeout de lock | Fila de locks derruba o tráfego | Timeout curto + retentativa |
| Várias alterações por `ALTER` | Lock do pior subcomando | Passos separados |

> Nota (posição minoritária): algumas equipes defendem **migrations com `down`/rollback** como obrigatórias e testam o ciclo up→down→up no CI. A posição dominante (versionamento imutável com avanço corretivo) considera o `down` em produção ilusório para mudanças destrutivas. Uma posição intermediária mantém `down` só para ambientes de desenvolvimento e testes.

> Nota (posição minoritária): em equipes pequenas e produto único, ferramentas declarativas em produção (plano revisado em tempo de deploy) são aceitas. A posição dominante em ambientes regulados ou com múltiplos ambientes é manter migrations versionadas como artefato único promovido entre ambientes.

## Checklist

**Ao planejar**

- [ ] A mudança é aditiva (expand) ou destrutiva (contract)? Cada uma está em migration/entrega separada?
- [ ] Consultei a matriz de lock e reescrita do motor para cada operação (lock, rewrite, DML concorrente)?
- [ ] Qual o tamanho da tabela em produção e o tempo esperado? Há tráfego alto nela?
- [ ] Preciso de coluna/tabela nova + dual write + backfill (renome, troca de tipo, divisão)?
- [ ] O backfill será job em lotes, idempotente, retomável, com throttle e métricas?
- [ ] Defini tempo limite de lock e de comando para a sessão da migration e a política de retentativa?
- [ ] Existe transação longa ou job pesado agendado na hora planejada?
- [ ] Quem consome essa estrutura (código, relatórios, ETL, CDC, consumidores externos)? Todos foram avisados e migrados?
- [ ] Qual o recuo? (código volta à versão anterior; estrutura permanece). Há backup/cópia para destrutivas?
- [ ] Há índice, FK ou constraint a criar em tabela grande? Planejei a versão em duas fases ou concorrente?
- [ ] Atraso de réplicas e CDC suportam a carga da migration e do backfill?

**Ao revisar**

- [ ] Migration pequena, uma intenção, nome e versão sem conflito com outros ramos?
- [ ] Nenhuma migration aplicada foi editada? Checksum do histórico válido?
- [ ] Linter de DDL perigoso passou ou há exceção justificada?
- [ ] DDL tem timeout de lock; índice grande usa modo concorrente fora de transação?
- [ ] Constraints novas em duas fases; `NOT NULL` não aplicado direto em tabela grande?
- [ ] Backfill fora da migration de esquema, em lotes, com predicado idempotente?
- [ ] Compatível com a versão de código anterior (expansão) e a próxima (contração)?
- [ ] Migration destrutiva só depois de a estrutura ficar sem leitores/escritores comprovadamente?
- [ ] CI aplicou do zero e sobre esquema de produção, rodando testes?
- [ ] Sem DML de negócio com efeito colateral escondido na migration?
- [ ] Índices inválidos remanescentes verificados após falha?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Migration editada depois de aplicada em staging/produção | Reverter a edição e criar nova migration |
| `ALTER` manual em produção "só dessa vez" | Registrar como migration; criar detecção de deriva |
| Fila de requisições travada logo após o deploy de uma migration | Definir timeout de lock; checar transações longas; usar modo online |
| Migration que roda minutos e derruba leitura/escrita | Reescrita de tabela: trocar por tabela sombra ou expand/contract |
| Índice criado no modo padrão e "congelou" escrita | Modo concorrente fora de transação |
| Índice inválido listado após falha | Remover e recriar (ou reconstruir concorrentemente) |
| `UPDATE` único em milhões de linhas dentro da migration | Job em lotes fora da migration |
| Atraso de réplicas e CDC cresce durante backfill | Throttle por atraso; lote menor; pausa maior |
| Rename de coluna em um deploy só, com erros em instâncias antigas | Expand/contract |
| Drop de coluna no mesmo deploy que remove o uso | Separar: parar de usar → esperar → drop depois |
| Down script que perde dados ou nunca foi testado | Avanço corretivo; undo só em dev |
| Dois ramos criaram a mesma versão de migration | Renumerar; prefixo temporal; checagem de conflito no CI |
| Ambientes com esquemas diferentes sem explicação | Detecção de deriva; proibir DDL manual |
| Migration só testada em banco pequeno | Testar sobre cópia com volume realista |
| `NOT NULL` direto em tabela de 100M linhas | Duas fases: `NOT NULL` não validado, ou check não validado onde o motor não o aceita |
| Dados de correção misturados com DDL na mesma migration | Separar em passos com intenção única |
| Ferramenta de sombra com triggers em tabela de tráfego muito alto | Sombra por log de replicação |
| Migração dependente de dados específicos do ambiente | Parametrizar por seed/fixture; evitar IDs de produção embutidos |
| Estrutura "temporária" de compatibilidade nunca removida | Data de remoção e tarefa de contração |

## Exemplo agnóstico

Cenário: dividir `cliente.nome_completo` em `primeiro_nome` e `sobrenome` numa tabela de 200 milhões de linhas, sem indisponibilidade. Mudança incompatível, logo expand → migrate → contract.

```text
-- Migration 0101 (EXPANSÃO, metadado-apenas, retrocompatível)
definir timeout_espera_lock = 3s; definir timeout_comando = 60s
ALTER TABLE cliente ADD COLUMN primeiro_nome TEXT;        -- nula, sem default
ALTER TABLE cliente ADD COLUMN sobrenome TEXT;

-- Deploy A: aplicação grava nas DUAS formas (dual write)
--   gravar(nome_completo); gravar(primeiro_nome, sobrenome = dividir(nome_completo))
--   leitura ainda usa nome_completo
--   o backfill só começa quando TODAS as instâncias estiverem no Deploy A

-- Job de backfill (fora de migration; idempotente; retomável)
ultima = checkpoint("cliente_split") ou 0
loop:
    lote = SELECT id FROM cliente
           WHERE id > ultima AND primeiro_nome IS NULL
           ORDER BY id LIMIT 5000
    se lote vazio: parar
    fim = maior id do lote
    BEGIN
      -- parte1/parte2: mesma regra de divisão da aplicação; parte1 nunca devolve nulo
      UPDATE cliente SET primeiro_nome = parte1(nome_completo), sobrenome = parte2(nome_completo)
       WHERE id > ultima AND id <= fim
         AND primeiro_nome IS NULL     -- linha que o dual write preencheu após o SELECT fica intacta
    COMMIT                             -- conflito de serialização: repetir o lote
    ultima = fim; salvar checkpoint    -- queda antes daqui só repete um lote já preenchido
    enquanto atraso_replica > 1s ou carga > limite: dormir()   -- throttle
    dormir(pausa_entre_lotes)

-- Reparo (mesmos lotes por faixa de id): linha que instância sem dual write alterou depois de preenchida
--   UPDATE cliente SET primeiro_nome = parte1(nome_completo), sobrenome = parte2(nome_completo)
--    WHERE id na faixa AND nome_completo IS NOT NULL
--      AND (primeiro_nome, sobrenome) IS DISTINCT FROM (parte1(nome_completo), parte2(nome_completo))
--   desligar antes do Deploy C: dali em diante copiaria nome_completo vencido sobre o valor novo
-- Verificação: linhas com primeiro_nome IS NULL = 0 e linhas divergentes (condição do reparo) = 0

-- Migration 0102 (constraint em duas fases, sem varredura sob lock forte)
ALTER TABLE cliente ADD CONSTRAINT nn_primeiro CHECK (primeiro_nome IS NOT NULL) NOT VALID
-- (migration 0103, separada)
VALIDATE CONSTRAINT nn_primeiro                              -- lock fraco

-- Deploy B: aplicação LÊ de primeiro_nome/sobrenome; compara com a forma antiga e alerta
-- Migration 0104 (relaxar a estrutura velha; antes do Deploy C, senão todo INSERT falha)
ALTER TABLE cliente ALTER COLUMN nome_completo DROP NOT NULL  -- se a coluna for obrigatória
-- Deploy C: aplicação deixa de comparar com nome_completo e de gravá-lo
-- Deploy D: nome_completo falha ruidosamente se lida; aguardar ciclo completo de relatórios/jobs

-- Migration 0105 (CONTRAÇÃO, destrutiva, semanas depois; backup verificado)
ALTER TABLE cliente DROP COLUMN nome_completo;
```

Se em vez disso a operação exigisse reescrita (trocar tipo do identificador), a mesma sequência vale com coluna nova, ou se troca por tabela sombra: criar `cliente_nova`, copiar em pedaços, replicar mudanças pelo log, validar, trocar por rename atômico no horário escolhido.

## Referências

**Livros**

- Scott W. Ambler e Pramod J. Sadalage, *Refactoring Databases: Evolutionary Database Design* — https://martinfowler.com/books/refactoringDatabases.html — embasa: refatoração de banco em três partes (esquema, dados, código de acesso), esquema em "movimento constante mas controlado"
- Scott W. Ambler e Pramod J. Sadalage, catálogo de refatorações (site do livro) — https://databaserefactoring.com/ — embasa: categorias de refatoração (arquitetural, estrutural, qualidade de dados, integridade referencial, transformação) e exemplos (rename, split, replace column)

**Artigos/papers**

- Ian Rae et al., *Online, Asynchronous Schema Change in F1* (VLDB 2013) — https://research.google/pubs/online-asynchronous-schema-change-in-f1/ — embasa: mudança online e assíncrona exige decompor em passos seguros com servidores no máximo uma versão de esquema atrás

**Blogs**

- Martin Fowler e Pramod Sadalage, *Evolutionary Database Design* — https://martinfowler.com/articles/evodb.html — embasa: tudo como migration, histórico de versões, banco por desenvolvedor, integração contínua, fase de transição
- Martin Fowler, *Parallel Change* — https://martinfowler.com/bliki/ParallelChange.html — embasa: expand → migrate → contract
- Stripe Engineering, *Online migrations at scale* — https://stripe.com/blog/online-migrations — embasa: dual write, backfill offline, troca de leituras e escritas, verificação por comparação em produção, remoção
- GitHub Engineering, *gh-ost: GitHub's online schema migration tool for MySQL* — https://github.blog/news-insights/company-news/gh-ost-github-s-online-migration-tool-for-mysql/ — embasa: tabela sombra por log de replicação, limitações de triggers, throttling, corte controlado, teste em réplica

**Sites/guias de referência**

- PostgreSQL, *ALTER TABLE* — https://www.postgresql.org/docs/current/sql-altertable.html — embasa: níveis de lock por subcomando, regras de reescrita, default não volátil sem reescrita, NOT VALID/VALIDATE, SET NOT NULL com check válido
- PostgreSQL, *CREATE INDEX* — https://www.postgresql.org/docs/current/sql-createindex.html — embasa: construção concorrente (duas varreduras, índice inválido em falha, fora de transação, partições)
- PostgreSQL, *Client Connection Defaults* — https://www.postgresql.org/docs/current/runtime-config-client.html — embasa: tempos limite de lock, de comando e de transação ociosa
- PostgreSQL, *Explicit Locking* — https://www.postgresql.org/docs/current/explicit-locking.html — embasa: lock exclusivo conflita com todos os modos e quais comandos o adquirem
- MySQL, *Online DDL Operations* — https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-operations.html — embasa: algoritmos instantâneo/in-place/cópia, matriz de operações por permitir DML concorrente e reconstruir a tabela
- MySQL, *Online DDL Limitations* — https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-limitations.html — embasa: lock exclusivo de metadados breve e sempre exigido na fase final, espera por transações abertas, atraso de réplica pela duração do DDL
- PostgreSQL, *Release 18* — https://www.postgresql.org/docs/18/release-18.html — embasa: `NOT NULL` criado sem validar linhas existentes
- Percona Toolkit, *pt-online-schema-change* — https://docs.percona.com/percona-toolkit/pt-online-schema-change.html — embasa: tabela sombra com triggers, limitações (PK, FKs, triggers existentes), throttle por lag e carga
- Strong Migrations (README) — https://github.com/ankane/strong_migrations — embasa: catálogo de operações perigosas e alternativas, backfill em lotes, timeouts de lock
- Flyway, *Versioned Migrations* — https://documentation.red-gate.com/flyway/flyway-concepts/migrations/versioned-migrations — embasa: execução única em ordem, checksum, imutabilidade, tabela de histórico, avanço corretivo
- Atlas, *Declarative vs Versioned* — https://atlasgo.io/concepts/declarative-vs-versioned — embasa: trade-offs declarativo × versionado e abordagem híbrida
