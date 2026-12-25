---
assunto: engenharia-de-dados-e-analitica
topico: orquestracao-de-pipelines
resumo: "Como coordenar ETL e pipelines de dados como grafos de dependência: tarefa versus ativo, gatilhos, sensores, retentativa, tempo limite, concorrência, prazos e implantação."
quando_ler: "ao desenhar ou revisar a coordenação de pipelines de dados: dependências, agendamento, gatilhos por dado, retentativas, prazos e promoção entre ambientes"
relacionados: [engenharia-de-dados-e-analitica/05-pipelines-em-lote, engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento, engenharia-de-dados-e-analitica/03-etl-versus-elt-e-transformacao, engenharia-de-dados-e-analitica/18-testes-de-pipelines-de-dados, engenharia-de-dados-e-analitica/17-observabilidade-de-dados, engenharia-de-dados-e-analitica/19-contratos-de-dados, mensageria-e-processamento-assincrono, entrega-continua]
---
# Orquestração de pipelines de dados

## Conceitos

**Pipeline de dados (ETL e variantes).** Sequência de etapas que extrai dados de fontes, transforma e carrega em destinos analíticos (ver [ETL versus ELT](./03-etl-versus-elt-e-transformacao.md) e [pipelines em lote](./05-pipelines-em-lote.md)). Orquestrar é decidir **quando** cada etapa roda, **em que ordem**, **com quais parâmetros** e **o que fazer quando falha**. Não é executar a transformação.

**Grafo de dependência acíclico.** O pipeline é um grafo dirigido sem ciclos. Nós são unidades de trabalho; arestas dizem "B só começa depois de A". O orquestrador percorre o grafo, dispara nós cujas dependências terminaram e registra o estado de cada execução (pendente, em execução, sucesso, falha, ignorada, upstream falhou).

**Dois modelos de nó.**

- **Orientado a tarefa:** o nó é uma ação ("rodar carga X"). O grafo descreve passos. O orquestrador sabe que a ação rodou, não o que ela produziu.
- **Orientado a ativo de dados:** o nó é o dado produzido (tabela, arquivo, modelo). Cada ativo declara de quais ativos upstream depende e a função que o materializa. O grafo é a linhagem. O orquestrador sabe qual dado está atualizado, desatualizado ou sem verificação, e pode disparar por estado do dado.

Diferença prática: na visão por tarefa, "o job das 02h terminou" não diz se a tabela consumida está fresca. Na visão por ativo, a pergunta "esta tabela está atualizada até quando?" tem resposta direta, e a dependência entre pipelines vira dependência entre ativos, sem acoplar horários. Tarefas continuam adequadas para efeitos que não produzem dado catalogável (notificar, limpar, publicar).

**Gatilhos.**

- **Por tempo:** expressão de calendário. Cada execução cobre um **intervalo de dados** (início, fim) e só dispara depois que o intervalo termina.
- **Por evento:** sinal externo (chegada de arquivo, mensagem, chamada de API) cria a execução.
- **Por chegada de dado (ciente de dados):** a conclusão bem-sucedida de um produtor atualiza um ativo; consumidores declaram quais ativos esperam. Falha ou ignorada não conta como atualização.
- **Manual/reprocesso:** execução com parâmetros explícitos (ver [backfill e reprocessamento](./07-backfill-e-reprocessamento.md)).

**Sensor.** Tarefa cujo único trabalho é esperar uma condição externa (arquivo existe, partição de outro pipeline concluída, linha em tabela de controle). Três modos de espera: (a) mantém o recurso de execução ocupado o tempo todo, (b) libera o recurso entre verificações e é reagendado, (c) delega a espera a um componente assíncrono leve. O primeiro esgota a capacidade se houver muitos sensores.

**Parametrização por intervalo.** Cada execução recebe o intervalo de dados que deve processar e lê/escreve apenas essa fatia (partição). Isso torna a execução reproduzível e permite reprocessar qualquer intervalo.

**Orquestrar versus computar.** O orquestrador é um plano de controle: agenda, rastreia estado, retenta, alerta. A computação pesada (junções grandes, agregações, ML) roda em motores de dados ou clusters dedicados; a tarefa só submete o trabalho, acompanha e verifica o resultado. Misturar os papéis faz o escalonador sofrer: memória e CPU do orquestrador passam a limitar o pipeline, falhas do trabalho derrubam o plano de controle e o isolamento de dependências some.

**Prazo de entrega (SLA/deadline).** Horário limite em que um resultado deve estar pronto. É propriedade do pipeline ou do ativo, medido contra o intervalo ou o horário de referência, e gera alerta quando violado, independentemente de haver falha explícita (um pipeline travado ou atrasado não falha, apenas não termina).

**Escopo.** Este tópico não cobre agendamento genérico e execução adiada de mensagens nem workflows duráveis de longa duração, tratados em [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/); nem esteira de entrega contínua geral ([entrega contínua](../entrega-continua/)); nem a mecânica de backfill ([tópico 07](./07-backfill-e-reprocessamento.md)).

## Regras

1. **DEVE** tratar cada tarefa como uma transação: ou deixa saída completa e válida, ou nenhuma saída visível (escrever em área temporária e promover por troca atômica). Porque: o orquestrador retenta, e saída parcial corrompe consumidores.
2. **DEVE** tornar cada tarefa idempotente e determinística para um dado intervalo: sobrescrever a partição inteira de saída ou usar upsert por chave, nunca anexar cegamente. Porque: reexecução por retentativa, falha parcial ou reprocesso não pode duplicar nem alterar o resultado.
3. **DEVE** ler a entrada por intervalo fixo recebido como parâmetro, nunca "o mais recente disponível" nem a hora atual do relógio. Porque: entre duas tentativas a fonte muda e o resultado deixa de ser reproduzível.
4. **DEVE** manter o orquestrador como plano de controle e delegar computação pesada a motor externo, passando referências (caminhos, identificadores, intervalo), não os dados. Porque: dados grandes no orquestrador estouram memória e acoplam disponibilidade de controle e de computação.
5. **DEVE** manter o código de definição do grafo leve: sem consulta a banco, chamada de rede ou importação pesada no nível que o orquestrador reavalia continuamente. Porque: essa definição é lida repetidamente e lentidão nela atrasa o agendamento de todos os pipelines.
6. **DEVE** configurar tempo limite por execução em toda tarefa que depende de recurso externo, e tempo limite total em todo sensor. Porque: sem limite, uma dependência travada ocupa capacidade indefinidamente e o atraso passa despercebido.
7. **DEVE** configurar retentativa com número máximo e espera crescente, apenas para erros transitórios; falhas determinísticas (dado inválido, erro de lógica, violação de contrato) devem falhar de imediato. Porque: retentar erro permanente atrasa o alerta e gasta capacidade.
8. **DEVE** separar o tempo limite por tentativa do tempo limite total de espera de um sensor, e entender que retentativas não zeram o relógio total. Porque: confundir os dois produz sensores que esperam para sempre ou falham cedo demais.
9. **DEVE** usar sensores que liberam a capacidade entre verificações (reagendamento ou espera assíncrona) para esperas longas. Porque: sensor que segura o recurso o tempo todo causa travamento por esgotamento de capacidade.
10. **DEVE** limitar concorrência por recurso compartilhado usando pools/filas com número de vagas (um pool por banco de origem, API com cota, cluster). Porque: protege sistemas externos de sobrecarga e evita que um pipeline monopolize os executores.
11. **DEVE** definir prazo de entrega para pipelines ou ativos com consumidor que tem hora de uso, com alerta de atraso distinto de alerta de falha. Porque: atraso silencioso é o modo de falha mais comum de lote.
12. **DEVE** fazer tarefas finais de limpeza rodarem independentemente do resultado anterior (regra de disparo "todas concluídas"). Porque: recursos temporários vazam quando a limpeza só roda em sucesso.
13. **DEVE** garantir que a execução como um todo falhe se qualquer tarefa essencial falhar, mesmo quando a regra de disparo da última tarefa é permissiva (tarefa "vigia" dependente de todas). Porque: sem isso a execução pode aparecer como sucesso com ramo falho.
14. **DEVE** manter credenciais e endereços fora do código das tarefas, em cofre de segredos/conexões nomeadas por ambiente. Porque: o mesmo grafo precisa rodar em ambientes diferentes sem edição.
15. **DEVERIA** modelar ativos de dados (não só tarefas) quando vários pipelines ou times consomem as mesmas tabelas. Porque: dependência declarada pelo dado dispensa coordenação por horário e expõe frescor por ativo.
16. **DEVERIA** expressar dependência entre pipelines por evento de ativo atualizado (ou por sensor de partição concluída), não por horários "folgados" combinados entre times. Porque: horário folgado quebra quando o produtor atrasa e esconde a dependência real.
17. **DEVERIA** particionar o dado por intervalo de tempo e evitar que uma partição dependa de muitas partições passadas. Porque: dependência do passado serializa reprocessos e impede paralelismo.
18. **DEVERIA** deixar a verificação de qualidade como etapa do grafo (ou verificação anexada ao ativo) antes de sinalizar o dado como pronto. Porque: sucesso da tarefa não prova dado correto (ver [qualidade de dados](./16-qualidade-de-dados.md)).
19. **DEVERIA** ter uma tarefa de verificação de saída (existência, contagem, frescor) após cargas que o destino não valida sozinho. Porque: detecta saída ausente de tarefa que "terminou" sem produzir.
20. **DEVERIA** isolar dependências de bibliotecas por tarefa (ambiente pré-construído ou contêiner) quando pipelines exigem versões incompatíveis. Porque: um único ambiente compartilhado vira ponto de conflito em toda atualização.
21. **DEVERIA** usar o modelo de ativos com política de atualização automática (executar quando upstream mudou ou quando passou do frescor aceito) em vez de acumular agendas por tabela. Porque: reduz agendas redundantes e execuções sem dado novo.
22. **EVITAR** passar volume de dados pela comunicação entre tarefas do orquestrador; passe só valores pequenos e caminhos. Porque: esse canal é armazenado no banco de metadados e não escala.
23. **EVITAR** depender de disco local entre tarefas. Porque: tarefas podem rodar em máquinas diferentes.
24. **EVITAR** ciclos de agendamento por tempo coordenados entre pipelines de times diferentes por horários fixos ("A roda 02:00, B às 03:00"). Porque: acoplamento oculto e frágil.
25. **EVITAR** sensor com intervalo de verificação mais curto do que a granularidade em que a fonte muda. Porque: consome capacidade sem ganho de latência.
26. **EVITAR** apagar tarefas do grafo que já tiveram execuções que precisam de auditoria sem preservar o histórico. Porque: tarefas removidas somem das visões e seus registros ficam inacessíveis.
27. **EVITAR** retentativas nas camadas de orquestrador e de motor de computação ao mesmo tempo sem contabilizar o produto. Porque: três tentativas em cada camada viram nove e podem duplicar efeitos.
28. **DEVE**, ao expirar ou abandonar uma tentativa, cancelar o trabalho que ela submeteu ao motor externo e confirmar o cancelamento antes de retentar. Porque: o tempo limite encerra só a espera do orquestrador; a consulta abandonada continua rodando e grava depois da tentativa nova.
29. **DEVE** manter no máximo uma execução ativa por (ativo, partição), incluindo reprocesso manual e backfill, e levar o número da tentativa até a publicação, que rejeita tentativa mais antiga que a última aceita. Porque: o cancelamento pode falhar, e a exclusão mútua do orquestrador não alcança um processo que ele já deu por morto.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O resultado é uma tabela/arquivo consumido por outros pipelines ou times | Modelar como ativo de dados com dependências declaradas | Modelar como tarefa (efeitos sem dado catalogável) |
| Produtor e consumidor são do mesmo time e rodam sempre juntos | Um grafo único com dependência de tarefa | Pipelines separados ligados por evento de ativo ou sensor |
| Consumidor deve rodar quando o produtor concluir, qualquer que seja o horário | Gatilho por chegada de dado (ativo atualizado) | Gatilho por tempo, se a necessidade é um horário fixo de negócio |
| Consumidor precisa tanto de horário fixo quanto de dado pronto | Agenda por tempo combinada com condição de dado (rodar no horário só se o ativo estiver atualizado) | Apenas um dos dois |
| Fonte externa sinaliza chegada (arquivo, mensagem) | Gatilho por evento (empurrado) ou sensor de verificação | Agendamento periódico com sensor de existência |
| Espera esperada é longa ou há muitos sensores | Sensor com liberação de capacidade entre verificações ou espera assíncrona | Sensor que segura recurso, só se a espera é de segundos |
| Dependência entre pipelines com intervalos de dados diferentes (diário × horário) | Dependência por ativo/partição com mapeamento explícito de intervalo | Sensor com deslocamento explícito, documentado |
| Erro é transitório (rede, limite de taxa, indisponibilidade breve) | Retentativa com espera crescente e teto de tentativas | Falha imediata (erro de dado ou lógica) |
| Tarefa chama sistema externo que pode travar | Tempo limite por tentativa + retentativa limitada | Aceitar sem limite só em tarefa sob controle total |
| Vários pipelines martelam a mesma fonte | Pool com vagas por fonte e prioridade | Nada, se a fonte tolera a carga |
| Resultado tem hora de consumo | Prazo de entrega com alerta de atraso | Apenas alerta de falha |
| Cargas muito pesadas | Tarefa submete ao motor externo e acompanha | Computar no orquestrador apenas para tarefas leves (milissegundos a poucos segundos) |
| Pipelines com dependências de biblioteca conflitantes | Ambiente isolado por tarefa (ambiente pré-construído ou contêiner) | Ambiente único compartilhado |
| Trabalho precisa de fluxo durável de dias com intervenção humana | Ver workflows duráveis em [mensageria](../mensageria-e-processamento-assincrono/) | Orquestrador de dados (lote) |
| Reprocessar intervalo histórico | Execução parametrizada por intervalo (ver [tópico 07](./07-backfill-e-reprocessamento.md)) | Reexecutar o pipeline sem parâmetro de intervalo |

> Nota (posição minoritária): parte da prática ainda orquestra só por tarefa e tempo, tratando ativo de dados como camada opcional de metadados. A posição dominante em ferramentas recentes é a orientação a ativos com gatilho por dado; adote-a quando houver múltiplos consumidores. Para pipelines pequenos, isolados e de um único time, o grafo de tarefas por tempo continua suficiente.

> Nota (posição minoritária): a fonte de referência para prazos de entrega mudou entre versões: o mecanismo de SLA por tarefa de versões antigas foi removido e substituído por alertas de prazo (deadline) por execução. O princípio (alerta de atraso, separado de falha) permanece; verifique o recurso disponível na versão em uso.

### Dependência entre pipelines de times diferentes

1. Publique o dado como **ativo com dono**, nome estável e contrato (ver [contratos de dados](./19-contratos-de-dados.md)).
2. O consumidor declara o ativo como entrada. A atualização bem-sucedida do produtor dispara o consumidor; falha ou execução ignorada do produtor não dispara.
3. Se o orquestrador for diferente entre times, use o evento empurrado (o produtor registra "ativo X atualizado, intervalo I" por API/mensagem) ou uma tabela de controle lida por sensor. Evite compartilhar horários.
4. Alinhe intervalos: diário consumindo horário exige mapear "dia D = 24 partições horárias de D"; defina a regra de espera (todas as 24) e o que fazer se faltar uma (alerta, não esperar para sempre).
5. Registre o consumidor no catálogo/linhagem para que o time produtor saiba quem quebra se mudar (ver [linhagem](./20-linhagem-de-dados.md)).

### Retentativa, tempo limite e atraso, por tarefa

- **Tempo limite por tentativa:** > 1,5 a 2 vezes a duração p95 observada, ajustado à tolerância do negócio.
- **Retentativas:** 2 a 4 para chamadas externas, com espera exponencial e jitter; 0 para tarefas não idempotentes que você não conseguiu tornar idempotentes (e corrija a causa).
- **Política por tipo de erro:** erros transitórios retentam; erro de validação e contrato falham direto; algumas esperas (limite de taxa) reagendam sem consumir tentativa, com teto de reagendamentos.
- **Alerta de atraso:** definido contra o prazo do pipeline, não contra a duração da tarefa, e disparado enquanto a execução ainda roda ("não vai dar tempo").
- **Alerta de falha:** só após esgotar as retentativas, para não gerar ruído a cada tentativa.
- **Tarefa presa:** detecção de ausência de sinal de vida (processo morto sem reportar) com marcação automática como falha e, depois de cancelar o trabalho externo, retentativa se houver (regras 28 e 29).

### Promoção e teste entre ambientes

1. **Mesmo grafo, configuração por ambiente.** Variáveis (conexões, caminhos, nomes de esquema, pools) vêm de configuração do ambiente; o código do grafo é idêntico.
2. **Testes em camadas:**
   - carga do grafo sem erro de importação e com estrutura esperada (dependências, ausência de ciclos);
   - testes unitários da lógica de cada tarefa e dos sensores, com conexões simuladas;
   - execução do grafo completo em ambiente isolado com dados de amostra;
   - pipelines de integração que exercitam os serviços reais (segredos, banco, armazenamento) para validar atualizações do próprio orquestrador.
3. **Promoção:** desenvolvimento (execução local do grafo com dados pequenos) → homologação (dados sintéticos ou amostra mascarada, mesma topologia) → produção. Promover é publicar o artefato versionado, não editar em produção.
4. **Implantação segura:** pausar pipelines durante atualização do orquestrador, fazer backup dos metadados antes de mudanças, retomar primeiro poucos pipelines de teste; considerar um mesmo repositório servindo vários ambientes com filtro por ambiente.
5. **Isolamento de dependências:** iterar com ambientes criados por execução; em produção, ambientes pré-construídos e revisados ou contêineres.
6. Para a esteira de build, versionamento e aprovação em si, ver [entrega contínua](../entrega-continua/); para testes de dados, ver [testes de pipelines](./18-testes-de-pipelines-de-dados.md).

## Checklist

**Ao planejar**

- [ ] Cada nó é tarefa ou ativo, e a escolha está justificada (consumidores múltiplos → ativo).
- [ ] Cada tarefa é idempotente e escreve por partição/intervalo, com saída atômica.
- [ ] O intervalo de dados é parâmetro; nenhuma tarefa lê "agora" ou "o mais recente".
- [ ] A computação pesada está fora do orquestrador; a tarefa só submete e verifica.
- [ ] Gatilho escolhido por caso (tempo, evento, dado) e dependências entre pipelines expressas por dado, não por horário.
- [ ] Sensores com modo que libera capacidade e com tempo limite total.
- [ ] Retentativa, espera, tempo limite e política por tipo de erro definidos por tarefa.
- [ ] Pools definidos para fontes e destinos com limite de concorrência.
- [ ] Prazo de entrega e alerta de atraso definidos para cada saída com horário de consumo.
- [ ] Dono, canal de alerta e runbook por pipeline.
- [ ] Estratégia de ambientes, segredos por ambiente e isolamento de dependências decididos.
- [ ] Verificações de qualidade posicionadas antes de marcar o dado como pronto.

**Ao revisar**

- [ ] Reexecutar qualquer intervalo produz saída idêntica sem duplicar?
- [ ] Há consulta a banco, chamada de rede ou importação pesada no nível de definição do grafo?
- [ ] Algum sensor segura recurso durante a espera? Algum sem tempo limite total?
- [ ] Alguma tarefa sem tempo limite chama sistema externo?
- [ ] Retentativas estão aplicadas a erros permanentes? Há retentativa multiplicada entre camadas?
- [ ] Existe dependência entre times baseada em horário combinado?
- [ ] Alguma execução pode aparecer como sucesso com ramo falho (falta vigia)?
- [ ] Tarefas de limpeza rodam mesmo em falha upstream?
- [ ] Grandes volumes passam pelo canal de comunicação entre tarefas?
- [ ] O grafo é idêntico entre ambientes, e só a configuração difere?
- [ ] Existe teste de carga do grafo e de estrutura no CI?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tarefa lê tabela ordenada pela data mais recente ou usa `agora()` para filtrar | Ler a partição do intervalo recebido por parâmetro |
| Tarefa insere linhas sem chave e duplica na retentativa | Sobrescrever partição ou upsert por chave |
| Orquestrador com memória alta, trabalhadores caindo ao processar dataframes grandes | Mover transformação para motor de dados; tarefa só dispara e acompanha |
| Todas as vagas de execução ocupadas por sensores esperando | Modo com liberação de capacidade ou espera assíncrona, e pool próprio para sensores |
| Sensor sem tempo limite espera dias | Tempo limite total e comportamento ao expirar (falhar ou ignorar, conforme criticidade) |
| "Pipeline B roda 1h depois de A para dar tempo" | Dependência por ativo/evento, ou sensor de partição concluída |
| Execução marcada como sucesso mas uma tarefa ficou ignorada por falha anterior | Tarefa vigia dependente de todas, regra de falha se qualquer upstream falhou |
| Alerta de falha só dispara depois do horário de negócio | Alerta de atraso contra o prazo, ainda com execução em curso |
| Falha por erro de dado é retentada 5 vezes antes do alerta | Política por tipo: falha imediata para erro de dado |
| Retentativa no orquestrador e no motor, efeito duplicado | Definir a camada responsável e idempotência no destino |
| Fonte de origem derrubada por picos de leituras de 30 pipelines | Pool com vagas por origem e escalonamento por prioridade |
| Definição do grafo demora segundos para carregar, agendamento atrasa | Mover consulta e importação para dentro das tarefas |
| Edição manual de pipelines em produção | Artefato versionado, promoção por esteira |
| Segredo no código ou diferente por ambiente na definição | Conexões nomeadas lidas do cofre por ambiente |
| Partição de hoje depende de todas as anteriores | Remodelar para depender só de entradas imutáveis do próprio intervalo |
| Um único ambiente de dependências com conflitos a cada atualização | Isolamento por tarefa (ambiente pré-construído ou contêiner) |
| Backfill precisa de mexer no código para trocar datas | Parâmetro de intervalo na execução manual |
| Ativo marcado como atualizado por tarefa que falhou ou foi ignorada | Só sucesso atualiza o ativo |

## Exemplo agnóstico

Dois pipelines de times diferentes; o consumidor depende do ativo, não do horário. Pseudocódigo neutro.

```text
# Time A (produtor)
ativo vendas_dia_limpa:
  particionado_por: dia
  depende_de: [vendas_dia_bruta]
  computar(intervalo, tentativa):         # tentativa: número crescente por partição
    trabalho = submeter_ao_motor(
      sql = "grava em vendas_limpa_preparo/:tentativa
             SELECT ... FROM vendas_bruta WHERE dia = :intervalo.inicio",
      params = {intervalo, tentativa})
    esperar_conclusao(trabalho, timeout_tentativa = 45min)
      ao expirar: cancelar(trabalho); confirmar_cancelamento(trabalho); falhar
  verificacoes_no_preparo:                # reprovou: a partição publicada continua a anterior
    - contagem_linhas na faixa esperada para o dia
    - frescor <= 2h                       # só na execução agendada; reprocesso de dia antigo não avalia
  publicar(intervalo, tentativa):
    trocar_particao(vendas_limpa, dia = intervalo.inicio, origem = preparo/tentativa)
      somente_se tentativa > ultima_publicada(dia)
  politica_execucao:
    retentativas: 3, espera: exponencial(2min, teto 20min)
    falha_imediata_em: [ErroDeContrato, ErroDeValidacao]
    concorrencia: 1 por (ativo, dia), inclusive reprocesso manual
    pool: "motor_batch", vagas: 4
  prazo_entrega: dia + 1 as 06:00   # alerta de atraso enquanto roda

# Time B (consumidor)
ativo painel_vendas_dia:
  particionado_por: dia
  depende_de: [vendas_dia_limpa]          # dispara quando A atualiza o dia
  gatilho: ativo_atualizado(vendas_dia_limpa)
  computar(intervalo):
    submeter_ao_motor(sql_agregacao, params = {intervalo})
  prazo_entrega: dia + 1 as 07:00

# Nenhum horario combinado entre A e B. Falha ou ignorada em A nao dispara B.
# Reprocesso: executar(vendas_dia_limpa, intervalo = 2026-03-10)
#   reescreve so a particao de 2026-03-10; B e disparado em seguida.

# Grafo de tarefas (efeitos sem ativo):
tarefa notificar_canal depende_de [painel_vendas_dia]
tarefa limpar_temporarios regra_disparo: todas_concluidas
tarefa vigia regra_disparo: alguma_falhou, depende_de: todas  # falha a execucao
```

## Referências

**Livros**

- Bas Harenslak, Julian de Ruiter, *Data Pipelines with Apache Airflow*, caps. 3 (agendamento por intervalos), 6 (acionamento de fluxos, sensores, dependência entre DAGs), 12 e seguintes (boas práticas e implantação) — https://www.manning.com/books/data-pipelines-with-apache-airflow (página da editora aberta; o texto dos capítulos não foi aberto: citado por conhecimento consolidado) — embasa: sensores e acionamento entre pipelines, execução por intervalo; confirmado pelas páginas de documentação listadas abaixo.
- Joe Reis, Matt Housley, *Fundamentals of Data Engineering*, cap. 2 (ciclo de vida) e subcorrentes de orquestração (não aberto: citado por conhecimento consolidado) — embasa: orquestração como subcorrente do ciclo de vida; confirmado por demais fontes.

**Artigos/papers**

- (nenhum aberto)

**Blogs**

- Maxime Beauchemin, "Functional Data Engineering: a modern paradigm for batch data processing" (cópia/resumo aberto; o original em plataforma de blog retornou acesso negado) — https://matkosoric.github.io/blogs/functional-data-engineering — embasa: tarefas puras, partição como unidade mínima de alteração, sobrescrita integral de partição, evitar dependência de partições passadas.

**Sites/guias de referência**

- Documentação do Apache Airflow, "Best Practices" — https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html — embasa: tarefa como transação, idempotência, leitura por intervalo fixo, código leve na definição, tarefa vigia e de limpeza, testes, isolamento de dependências, implantação e atualização.
- Documentação do Apache Airflow, "Tasks" — https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/tasks.html — embasa: tempo limite por execução, tempo limite de sensor, política de retentativa por tipo de erro, regras de disparo, substituição de SLA por alertas de prazo, detecção de tarefas sem sinal de vida.
- Documentação do Apache Airflow, "Sensors" — https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/sensors.html — embasa: modos de sensor e ocupação de vagas.
- Documentação do Apache Airflow, "Pools" — https://airflow.apache.org/docs/apache-airflow/stable/administration-and-deployment/pools.html — embasa: limite de concorrência por recurso.
- Documentação do Apache Airflow, "Scheduler" — https://airflow.apache.org/docs/apache-airflow/stable/administration-and-deployment/scheduler.html — embasa: intervalo de dados (execução após o fim do período) e limite de execuções por vagas.
- Documentação do Apache Airflow, "Asset-Aware Scheduling" — https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/asset-scheduling.html — embasa: produtores e consumidores de ativos, atualização só em sucesso, condições E/OU, combinação tempo + ativo, eventos externos.
- Documentação do Dagster, "Concepts" — https://dagster.io/docs/getting-started/concepts — embasa: ativos definidos por software versus operações, sensores, agendas, partições, verificações de ativo, locais de código e implantação.
