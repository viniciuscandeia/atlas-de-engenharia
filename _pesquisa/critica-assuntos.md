# Crítica final dos assuntos

Base analisada: `assuntos.json` (28 assuntos, 11 fronteiras) e `topicos/banco-de-dados.json` (24 tópicos). Cada achado está marcado como **[verificável]**, quando decorre da comparação dos dois arquivos, ou **[julgamento]**, quando vem de experiência de projeto. Os verificáveis têm prioridade.

## Veredito

A estrutura está boa e não precisa de reforma. A divisão em 28 assuntos é coerente, as fronteiras mais difíceis (idempotência, migrations, validação, cache, saga e outbox) já têm dono, e os tópicos de banco de dados são completos e bem delimitados entre si. O que resta são três tipos de ajuste: referências órfãs criadas pela geração de banco de dados, o escopo do assunto 4 que ficou desatualizado em relação ao que foi gerado, e dois assuntos inchados (10 e 4). Recomendo no máximo dois assuntos novos.

## 1. Lacunas

### 1.1 Referências órfãs: banco de dados aponta para um assunto que não lista o item [verificável]

| Tópico de banco de dados | Empurra para | Problema | Correção |
|---|---|---|---|
| `locks-e-contencao-no-banco` | "locks distribuídos" no assunto 15 | O 15 não lista locks distribuídos, nem o 7. | Incluir em 15 o tópico obrigatório "locks distribuídos, leases e fencing tokens". |
| `oltp-olap-e-armazenamento-colunar` | "processamento de streams" no assunto 8 | O 8 só tem "filas × streams" (transporte). Janelas, watermarks, estado e junções em stream não têm dono. | Incluir "processamento de streams" como tópico obrigatório (em 8 ou no assunto novo da seção 3.2). |
| `oltp-olap-e-armazenamento-colunar` e `cdc-captura-de-mudancas` | "ETL com legado" no assunto 25 | Em `assuntos.json` o ETL é do 8, e o 25 diz explicitamente que não cobre ETL. | Corrigir os dois `nao_cobre` para "ETL (8); integração por arquivo e batch com terceiros (25)". |
| `acesso-a-dados-pela-aplicacao` | "padrão Repository" no assunto 3 | O 3 não lista padrões de persistência (Repository, Unit of Work). | Incluir em 3 o tópico obrigatório "padrões de persistência no código". |
| `replicacao-e-replicas-de-leitura` | cobre "topologias multi-região" só do ponto de vista do banco | Multi-região como decisão de arquitetura (ativo-ativo, roteamento geográfico, residência de dados) não aparece em nenhum assunto. | Incluir "arquitetura multi-região" como tópico obrigatório em 6. |
| `operacao-e-saude-do-banco` e `modelagem-fisica-e-tipos-de-dados` | "controle de acesso do banco" e "criptografia em repouso" no assunto 10 | O 10 não menciona segurança no nível do banco (papéis, privilégios, segurança por linha, mascaramento). | Incluir em 10 o tópico "segurança da camada de dados". |

### 1.2 Escopo do assunto 4 desatualizado [verificável]

Os 24 tópicos gerados cobrem bem mais do que o `escopo` de `assuntos.json` declara: pool de conexões, N+1 e ORM, locks e deadlocks, lógica no banco (views, triggers, procedures), armazenamento interno, modelagem não relacional, modelagem dimensional e operação do banco. Enquanto o JSON não refletir isso, os geradores dos outros assuntos vão duplicar esses temas (pool de conexões em 5, N+1 em 3 ou 5, operação em 12). Correção: reescrever `escopo` e `nao_cobre` do assunto 4 a partir dos tópicos gerados e acrescentar em `fronteiras` as linhas "pool de conexões: 4", "N+1 e ORM: 4" e "saúde do banco: 4; observabilidade genérica: 12".

### 1.3 Tópicos obrigatórios que faltam [julgamento]

Mantive só o que um sistema de produção não dispensa:

- **Assunto 15**: modelos de concorrência (threads, laço de eventos, atores), E/S bloqueante × não bloqueante, dimensionamento de pools de threads, deadlock e starvation. Hoje o escopo trata só de corrida, locking e máquina de estado.
- **Assunto 26**: modelos de computação (máquina virtual, contêiner com orquestração, funções sem servidor) e critérios de escolha; ciclo de vida do processo (verificações de saúde e prontidão, desligamento gracioso); gateway de API e malha de serviços.
- **Assunto 9**: comunicação em tempo real com o cliente (conexão persistente, eventos enviados pelo servidor, polling longo). Não aparece em nenhum assunto.
- **Assunto 10**: protocolos de autenticação delegada e federada, MFA e identidade entre serviços; testes de segurança (análise estática e dinâmica, fuzzing, pentest).
- **Assunto 14**: texto: Unicode, codificação, normalização, ordenação e comparação. É fonte tão comum de defeito quanto data e moeda, e não está em 14, 19 nem 4.
- **Assunto 27**: experimentação e testes A/B, com fronteira para feature flags (13) e testes em produção (11).
- **Assunto 23**: cobrança, assinaturas e razão contábil de partidas dobradas; ferramentas de backoffice e suporte (impersonação auditada, correção manual de dados).
- **Assunto 24**: agentes e uso de ferramentas; versionamento de prompts e modelos; aprendizado de máquina clássico em produção (serving, drift, retreinamento). O assunto está com `topicos_obrigatorios` e `nao_cobre` vazios.
- **Assunto 19**: estratégias de renderização (servidor, cliente, estática, hidratação); distribuição de clientes móveis e convivência com versões antigas em campo; observabilidade no cliente.
- **Assunto 18**: licenças de código aberto e construir × comprar. O 10 cobre vulnerabilidade de dependências, mas não licenciamento.
- **Assunto 25**: consumo de webhooks de terceiros (o 9 só cobre webhooks de saída).
- **Assunto 3**: paradigma funcional e imutabilidade, injeção de dependência, modularização em pacotes.
- **Assunto 2**: estilos ausentes (pipeline, microkernel/plug-in, sem servidor) e critérios de granularidade de serviços, incluindo o antipadrão do monolito distribuído.

### 1.4 Escopos mal descritos

- **Vocabulário de um fornecedor em banco de dados [verificável, impacto baixo]**: os escopos em `topicos/banco-de-dados.json` usam termos como `EXPLAIN`, GIN/GiST/BRIN, vacuum, `SKIP LOCKED` e "slots de replicação", contra a regra agnóstica do `modelo-topico.md`. O markdown já gerado em `assuntos/banco-de-dados/` saiu quase todo genérico; uma busca por termos de produto fora de Referências só encontrou resíduos em `09-indices.md` (GiST, SP-GiST, BRIN) e `13-locks-e-contencao-no-banco.md`. Basta limpar esses dois arquivos e orientar os próximos geradores a escrever os escopos em termos genéricos.
- **"Privacidade by design e LGPD" (10) e "direitos do titular" (17)**: a base é agnóstica; tratar LGPD e GDPR como exemplos de regime, não como escopo.
- **"Idempotência local" (15)**: termo vago e ausente da fronteira de idempotência. Definir ou remover.
- **Assunto 28**: é um agrupamento de três domínios sem relação entre si. Funciona, desde que cada domínio vire subpasta e o assunto declare o critério de entrada de novos domínios.

## 2. Sobreposições e fronteiras ambíguas

Todas verificáveis nos arquivos.

1. **Locking (4 × 15)**: a fronteira diz "isolamento em 4; concorrência na aplicação em 15", mas o tópico `locks-e-contencao-no-banco` já ficou com coluna de versão para bloqueio otimista e `SELECT FOR UPDATE`, que são exatamente o "locking otimista e pessimista" do 15. Correção: 4 é dono do mecanismo no banco; 15 é dono da decisão (quando usar otimista ou pessimista, tratamento de conflito e nova tentativa) e de tudo o que acontece fora do banco. Atualizar a linha de `fronteiras`.
2. **Replicação (4) × consistência (7)**: `replicacao-e-replicas-de-leitura` inclui quóruns, resolução de conflitos de escrita, read-your-writes e leituras monotônicas, que são "modelos de consistência" e "resolução de conflitos" do 7. Correção: 7 define os modelos, quóruns e estratégias de conflito; 4 trata só da mecânica e do efeito operacional, com link. Acrescentar em `fronteiras`.
3. **Roteamento de leituras**: aparece em `acesso-a-dados-pela-aplicacao` e em `replicacao-e-replicas-de-leitura`. Deixar em replicação e manter só o link no outro.
4. **Testes de contrato**: listados em 9 ("contract testing") e em 11 ("testes de contrato"), sem linha em `fronteiras`. Sugestão: dono em 11; o 9 só referencia.
5. **Rate limiting**: aparece duas vezes dentro do próprio 9 (escopo e tópico obrigatório), além de 6 e 22, e ninguém é dono dos algoritmos (token bucket, janela deslizante). Sugestão: algoritmos em 6; o 9 fica com contrato e quotas por cliente em um único item.
6. **Eventos**: estilo em 2 (event-driven, event sourcing), contrato em 9, transporte em 8, consistência em 7, CDC em 4. Falta a linha em `fronteiras` dizendo isso.
7. **Lote e ETL**: ETL em 8, integração por arquivo e batch em 25, importação e exportação em lote em 23. Fronteira sem dono declarado; é a origem da referência errada da seção 1.1.
8. **Saga (7) × workflows de longa duração (8)**: saga orquestrada e execução durável são quase o mesmo mecanismo. Declarar: padrão e garantias em 7, motor de execução em 8.
9. **Formato de erro (9) × taxonomia de erros (16)**, e **histórico e versionamento de linhas (tópico `padroes-de-modelagem-recorrentes`) × auditoria de dados (17)**: sobreposições menores; basta uma linha em `fronteiras` para cada (contrato × taxonomia; mecanismo × política).
10. **Migrations (4 × 13)**: a fronteira existe, mas o tópico `migrations-de-schema` já cobre backfill, DDL online, reversão e o catálogo de refatorações, que na prática é o expand/contract. O 13 deve ficar restrito à ordem de implantação entre schema e versões da aplicação e apontar para o 4.

## 3. Escopos inchados

### 3.1 Assunto 10, segurança por design: dividir [julgamento, prioridade alta]

Tem 9 itens de escopo e 6 tópicos obrigatórios, misturando três disciplinas: identidade e acesso; segurança de aplicação e de plataforma; privacidade e conformidade. Proposta: criar **identidade-e-acesso** (autenticação, federação, MFA, sessões, autorização fina RBAC/ABAC/ReBAC, identidade entre serviços) e manter no 10 threat modeling, criptografia, segredos, supply chain, OWASP, uploads, abuso e fraude e testes de segurança. Privacidade e frameworks de conformidade podem ficar no 10 ou ir para o 17; o importante é sair do mesmo arquivo de autenticação.

### 3.2 Assunto 4, banco de dados: retirar a parte analítica [julgamento, prioridade média]

São 24 tópicos, e três deles (OLAP e colunar, modelagem dimensional e parte de CDC) pertencem à engenharia de dados, que hoje está espalhada: ETL em 8, eventos de analytics e relatórios em 23, métricas em 27, e sem dono para processamento de streams, qualidade de dados, contratos de dados e linhagem. Duas opções:

- **Opção A (mais limpa)**: criar o assunto **engenharia-de-dados-e-analitica**, movendo `modelagem-dimensional` e a parte de warehouse e lakehouse de `oltp-olap-e-armazenamento-colunar` do 4, "ETL e pipelines de dados" do 8, e acrescentando processamento de streams, qualidade, contratos e linhagem. Custo: os 24 arquivos de `assuntos/banco-de-dados/` já existem, então a mudança exige mover `21-oltp-olap-e-armazenamento-colunar.md` (ou parte dele) e `22-modelagem-dimensional.md`, renumerar, e corrigir o `INDICE.md`, os `relacionados` e os links relativos dos demais tópicos.
- **Opção B (mais barata)**: manter os tópicos no 4 e apenas dar dono aos órfãos, incluindo em 8 os tópicos obrigatórios "processamento de streams" e "qualidade, contratos e linhagem de dados".

### 3.3 Demais

- **Assunto 12** (observabilidade mais gestão de incidentes, on-call e toil) e **assunto 19** (web, mobile, acessibilidade e i18n) são grandes, mas coesos. Não dividir; usar subpastas.
- **Assunto 8** fica do tamanho certo se o ETL sair (opção A).
- **Assunto 15** está no extremo oposto: depois que banco de dados absorveu a mecânica de locks, ficou fino. Os tópicos sugeridos em 1.1 e 1.3 resolvem; não é caso de fusão.
- Os demais (1, 5, 6, 7, 9, 11, 13, 14, 16, 17, 18, 20, 21, 22, 25, 26, 27) estão em tamanho adequado.

## Ordem de prioridade

1. Atualizar `escopo`, `nao_cobre` e `fronteiras` do assunto 4 conforme os tópicos gerados (1.2), antes de gerar qualquer outro assunto.
2. Corrigir as referências órfãs (1.1): locks distribuídos, processamento de streams, ETL 8 × 25, Repository, multi-região, segurança da camada de dados.
3. Redefinir as fronteiras locking 4 × 15 e replicação 4 × 7, e remover a duplicação de roteamento de leituras (2.1 a 2.3).
4. Acrescentar em `fronteiras`: testes de contrato, rate limiting (algoritmos), eventos, lote e ETL, saga × workflows (2.4 a 2.8).
5. Dividir o assunto 10 criando identidade-e-acesso (3.1).
6. Decidir entre as opções A e B para engenharia de dados (3.2).
7. Acrescentar os tópicos obrigatórios de 1.3, começando por 15, 26, 9 e 14.
8. Limpar os resíduos de vocabulário de fornecedor em `09-indices.md` e `13-locks-e-contencao-no-banco.md` (1.4).
