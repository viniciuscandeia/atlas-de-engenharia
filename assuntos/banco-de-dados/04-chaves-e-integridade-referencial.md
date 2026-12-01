---
assunto: banco-de-dados
topico: chaves-e-integridade-referencial
resumo: Como fazer o banco garantir invariantes com chaves, unicidade, chaves estrangeiras, CHECK, NOT NULL e exclusão, e o que validar no banco versus na aplicação.
quando_ler: ao modelar tabelas novas, ao definir relacionamentos e ações de deleção, ou ao decidir remover/omitir chaves estrangeiras
relacionados: [banco-de-dados/01-fundamentos-do-modelo-relacional, banco-de-dados/03-modelagem-logica-e-normalizacao, banco-de-dados/05-modelagem-fisica-e-tipos-de-dados, banco-de-dados/09-indices, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/15-migrations-de-schema, banco-de-dados/16-particionamento, banco-de-dados/18-sharding]
---
# Chaves, constraints e integridade referencial

## Conceitos

**Constraint** é uma regra declarada no esquema que o banco verifica em toda escrita, por qualquer caminho (aplicação, script, correção manual, outro serviço). Violação gera erro e a escrita é rejeitada. É a única garantia que vale para todos os escritores e que é imune a condições de corrida entre requisições concorrentes.

**Tipos de constraint e o que cada uma garante**

| Constraint | Invariante |
|---|---|
| NOT NULL | a coluna sempre tem valor |
| CHECK | uma expressão booleana sobre a própria linha é verdadeira (resultado NULL também passa) |
| UNIQUE | nenhuma outra linha tem a mesma combinação de valores |
| PRIMARY KEY | UNIQUE + NOT NULL, identificador da linha; no máximo uma por tabela |
| FOREIGN KEY | todo valor referenciador existe na tabela referenciada (integridade referencial) |
| EXCLUDE (exclusão) | para qualquer par de linhas, ao menos um dos operadores declarados dá falso ou NULL (ex.: intervalos não se sobrepõem); nem todo banco oferece |

**Chave candidata** é qualquer conjunto mínimo de colunas que identifica a linha. A **chave primária** é a candidata escolhida como identidade principal e alvo padrão de FKs. As demais candidatas continuam existindo e devem ser protegidas por UNIQUE.

**Chave natural**: formada por atributos do domínio (código fiscal, sigla, par de identificadores). **Chave substituta**: valor sem significado de negócio, gerado pelo sistema. **Chave composta**: mais de uma coluna. A geração de identificadores substitutos (sequências, UUID etc.) não é tratada aqui: ver [../tempo-dinheiro-e-identificadores/](../tempo-dinheiro-e-identificadores/).

**Chave estrangeira** liga tabela referenciadora (filha) a tabela referenciada (pai). A referência deve apontar para PK, UNIQUE ou índice único não parcial. A FK não cria índice na coluna da filha em todos os bancos; em alguns ele é criado implicitamente, em outros não, e a ausência dele é a causa mais comum de lentidão e bloqueio em deleções no pai.

**Ações referenciais** (`ON DELETE` / `ON UPDATE`):

| Ação | Efeito ao apagar/alterar a linha pai |
|---|---|
| NO ACTION (padrão) | permite, mas a FK precisa estar satisfeita ao fim da verificação; pode ser adiada se a constraint for adiável |
| RESTRICT | rejeita de imediato; não pode ser adiada |
| CASCADE | propaga: apaga (ou atualiza) as linhas filhas |
| SET NULL | zera as colunas da filha (exige colunas anuláveis) |
| SET DEFAULT | aplica o valor padrão (o default precisa satisfazer a FK; suporte irregular entre bancos) |

**MATCH em FK composta**: no comportamento padrão basta uma coluna NULL para a linha escapar da verificação; com MATCH FULL só escapa se todas forem NULL. Para impedir escape, declare as colunas referenciadoras NOT NULL.

**Constraint adiável (deferrable)**: UNIQUE, PRIMARY KEY, FK e EXCLUDE podem ter a verificação movida do fim do comando para o commit da transação (`DEFERRABLE INITIALLY DEFERRED/IMMEDIATE`). NOT NULL e CHECK são sempre imediatos. Serve para inserir ciclos de referência, trocar valores únicos entre linhas e carregar dados fora de ordem dentro de uma transação.

**Unicidade e NULL**: por padrão, NULLs não são iguais entre si numa constraint UNIQUE, então várias linhas com NULL passam. Há opção de tratar NULLs como iguais em alguns bancos; o comportamento varia entre produtos.

**Índice único parcial**: índice único com predicado (`WHERE ...`) que só considera um subconjunto das linhas. Implementa unicidade condicional ("apenas uma linha ativa por X"). Não é expressável como constraint UNIQUE e não serve como alvo de FK.

## Regras

1. **DEVE** declarar uma chave primária em toda tabela. Porque: linhas sem identidade impedem referência, atualização precisa, deduplicação e replicação baseada em linha.
2. **DEVE** proteger toda chave natural/candidata com UNIQUE, mesmo quando existe chave substituta como PK. Porque: a chave substituta não impede duplicatas do negócio.
3. **DEVE** declarar NOT NULL em toda coluna que o domínio exige, e tratar NOT NULL como o padrão (anulável é a exceção justificada). Porque: NULL propaga lógica de três valores, escapa de FKs, de UNIQUE e de CHECKs.
4. **DEVE** declarar FK para todo relacionamento entre tabelas do mesmo banco, salvo exceção documentada (ver Decisões). Porque: sem FK, órfãos aparecem por deleção concorrente, script, bug ou correção manual, e a aplicação só percebe quando quebra.
5. **DEVE** criar índice nas colunas referenciadoras da FK, com a coluna da FK na primeira posição (índice composto serve; índice parcial não). Porque: deleção ou alteração do pai varre a filha inteira sem ele, com bloqueios longos.
6. **DEVE** escolher explicitamente a ação referencial de cada FK em vez de depender do padrão implícito. Porque: a escolha expressa a regra de negócio (posse versus referência) e é revisável.
7. **DEVE** usar RESTRICT (ou NO ACTION) quando o pai é entidade independente que não pode sumir enquanto referenciada (produto, cliente, conta, tabela de domínio). Porque: apagar por engano deve falhar alto, não destruir histórico.
8. **DEVERIA** usar CASCADE apenas quando a filha é parte do pai (item do pedido, linha de configuração), não existe sem ele, e o volume por pai é limitado. Porque: a deleção em cascata é atômica e dispensa N consultas, mas executa dentro da transação do pai e pode bloquear muito.
9. **DEVERIA** usar SET NULL apenas para referência opcional cujo vazio tem significado ("sem responsável"), com coluna anulável, e restringir a lista de colunas zeradas quando a FK composta compartilha colunas com a PK. Porque: zerar coluna que faz parte da PK falha.
10. **DEVE** nomear explicitamente as constraints, com padrão consistente (`tabela_coluna_tipo`). Porque: mensagens de erro, migrations, ferramentas de diagnóstico e remoção dependem do nome.
11. **DEVE** expressar em CHECK invariantes de linha única (faixas, estados válidos, combinações de colunas, "se A então B não nulo"). Porque: são baratos, imediatos e valem para todo escritor.
12. **EVITAR** CHECK que consulta outras linhas ou tabelas, e CHECK que usa função cujo resultado muda com o tempo ou com configuração. Porque: o banco assume imutabilidade, não reavalia linhas existentes e restaurações de backup podem falhar; use UNIQUE, EXCLUDE, FK ou gatilho de constraint.
13. **DEVE** usar índice único parcial para unicidade condicional (uma linha "ativa", um "principal", um registro "vigente" por entidade) e para unicidade de NULL quando o banco não suporta NULLs não distintos. Porque: sem isso a regra fica numa verificação "consulta e depois insere" que corre em concorrência.
14. **DEVE** usar constraint de exclusão (ou unicidade temporal declarativa, quando existir) para intervalos que não podem se sobrepor por recurso (reservas, vigências, alocações). Porque: UNIQUE não expressa "sobreposição" e a verificação na aplicação tem janela de corrida.
15. **DEVE** garantir que tipo, tamanho, sinal e collation das colunas de FK sejam idênticos aos da coluna referenciada. Porque: divergência causa erro de criação, comparação sem índice ou conversão implícita (ver [./05-modelagem-fisica-e-tipos-de-dados.md](./05-modelagem-fisica-e-tipos-de-dados.md)).
16. **DEVERIA** usar chave composta como PK em tabelas de associação muitos-para-muitos (as duas FKs), sem coluna substituta extra. Porque: a PK composta já é a unicidade necessária e, em armazenamento agrupado pela PK, melhora a localidade das consultas por um dos lados.
17. **DEVERIA** propagar a chave de partição/tenant nas FKs compostas (`(tenant_id, id)`) em modelos multi-inquilino. Porque: impede que uma linha de um inquilino referencie linha de outro e mantém a FK compatível com particionamento por inquilino.
18. **EVITAR** manter lógica de deleção em cascata em callbacks da aplicação ou em ORMs quando o banco pode fazê-la. Porque: operações em lote ignoram callbacks, e a remoção linha a linha gera N+1.
19. **EVITAR** desligar verificação de FK de forma global ou de sessão, e se for necessário (carga em massa), revalidar depois. Porque: religar a verificação não revalida o que entrou enquanto estava desligada.
20. **EVITAR** FK polimórfica (coluna `tipo` + coluna `id` apontando para várias tabelas). Porque: o banco não pode verificá-la; use uma tabela de associação por alvo, ou tabela pai comum.
21. **DEVE** tratar a violação de constraint como resultado esperado na aplicação: capturar o erro específico (pelo nome da constraint) e traduzi-lo. Porque: a constraint é a fonte da verdade e a verificação prévia da aplicação é só otimização de mensagem.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Existe atributo de domínio estável, curto, obrigatório e único (código de moeda, sigla de estado) | Chave natural como PK | Chave substituta como PK + UNIQUE na chave natural |
| A chave natural é longa, mutável, opcional, composta por muitas colunas ou reutilizada por outros sistemas com regras próprias | Chave substituta + UNIQUE na natural | Natural |
| A tabela é puramente associativa (N:N) sem atributos de identidade própria | PK composta das duas FKs | Substituta só se outras tabelas precisarem referenciar a associação por coluna única |
| A PK é referenciada por muitas filhas e está em muitos índices | Priorizar PK curta (substituta) | Natural curta é aceitável |
| Armazenamento agrupado pela PK e consultas dominantes por outra coluna | Considerar PK que coincida com o padrão de acesso, ou índice cobrindo | Aceitar o custo do índice secundário |
| Filha é parte do pai e é pequena por pai | `ON DELETE CASCADE` | RESTRICT |
| Pai é entidade independente ou é tabela de domínio | `ON DELETE RESTRICT` (ou NO ACTION) | CASCADE apenas com justificativa |
| Referência opcional que deve sobreviver ao pai | `ON DELETE SET NULL` (coluna anulável) | RESTRICT |
| Deleção do pai arrasta milhões de filhas | Não usar CASCADE; apagar em lotes controlados e FK com RESTRICT/NO ACTION | CASCADE |
| `ON UPDATE` | Evitar atualizar chaves; se for inevitável, `ON UPDATE RESTRICT` ou CASCADE conscientemente | Chave imutável por regra |
| Ciclo entre tabelas, troca de valores únicos, carga fora de ordem | Constraint adiável dentro da transação | Reordenar as escritas |
| Invariante de uma só linha | CHECK / NOT NULL | — |
| Invariante entre linhas da mesma tabela (unicidade, sobreposição) | UNIQUE, índice único parcial, EXCLUDE | Serialização explícita (ver [./12-transacoes-e-niveis-de-isolamento.md](./12-transacoes-e-niveis-de-isolamento.md)) |
| Invariante entre tabelas que não é referência (soma, quantidade, contagem) | Gatilho/restrição específica no banco ou transação serializável | Verificação na aplicação com bloqueio explícito, aceitando o risco documentado |
| Regra de negócio mutável, dependente de contexto, de serviço externo ou de política | Aplicação (com banco guardando o piso estrutural) | Constraint |
| Relacionamento entre bancos ou serviços diferentes | Sem FK; reconciliação periódica, eventos e deleção por rotina | — |
| Banco particionado/fragmentado impede FK entre partições/fragmentos | Manter FK dentro da unidade de distribuição (mesma chave de partição); entre unidades, FK lógica + auditoria | Remover FK com compensação |
| Escrita muito intensa e a FK mostrou ser o gargalo medido | Manter FK com índice; só remover após medir e com auditoria de órfãos | Remover é último recurso |
| Tabela grande ao adicionar FK/CHECK | Adicionar sem validar e validar depois (ver [./15-migrations-de-schema.md](./15-migrations-de-schema.md)) | Adição direta apenas fora de horário |

**Custos de FK (o que se paga).** Cada insert/update na filha lê o pai (com bloqueio compartilhado da linha pai para impedir deleção concorrente). Cada delete/update de chave no pai procura filhas. Em escrita concorrente sobre o mesmo pai, esse bloqueio compartilhado pode causar espera e deadlock entre transações que tocam pai e filha em ordens diferentes. Em geral o custo é pequeno comparado ao risco de dados inconsistentes e é dominado pela falta de índice na filha. Ver [./13-locks-e-contencao-no-banco.md](./13-locks-e-contencao-no-banco.md).

**O que se perde sem FK.** Órfãos por deleção concorrente; impossibilidade de confiar em JOIN interno (resultados silenciosamente menores); ações em cascata; documentação executável do relacionamento; otimizações de plano baseadas na existência garantida do pai (eliminação de junção). Quem remove FK assume: rotina de detecção de órfãos, ordem de escrita (pai antes da filha) e ordem de deleção (filha antes do pai) na aplicação, e tratamento de falha parcial.

**Posição de práticas de grandes bases de código**: FK em quase toda coluna `_id`, `ON DELETE CASCADE` na imensa maioria dos casos, e exceções só para relações entre bancos, polimórficas e colunas que não são referências. Essa é a posição de uma fonte específica e mais agressiva que a regra geral de escolher a ação por relacionamento (regras 6 a 9).

> Nota (posição minoritária): parte dos praticantes de bancos fragmentados ou de altíssima escala abre mão de FKs por completo e garante integridade na aplicação e em varreduras assíncronas. A posição dominante em bancos relacionais de nó único ou partição por tenant é manter FKs; remover é trade-off de escala que exige compensação explícita.

> Nota (posição minoritária): defensores de chave natural pura argumentam que a substituta em todas as tabelas esconde duplicatas e adiciona uma junção. A posição dominante é substituta + UNIQUE na natural quando a natural é instável ou larga; natural pura em tabelas de domínio pequenas e imutáveis e em tabelas associativas.

> Nota (posição minoritária): alguns exigem CHECK reforçando regra de negócio complexa no banco via gatilho. A posição dominante é limitar o banco a invariantes estruturais e estáveis, e deixar regras voláteis na aplicação.

**Banco × aplicação: quem garante o quê**

| Garantia | No banco | Na aplicação |
|---|---|---|
| Identidade, unicidade, referência, não nulo, domínio de valores estável | Sempre | Pré-verificação opcional para mensagem amigável |
| Intervalo sem sobreposição, "uma linha ativa por X" | Sempre (exclusão / índice único parcial) | Nunca como única barreira |
| Formato de entrada, normalização de texto, regras de UX | Só o piso estrutural (tamanho, tipo) | Validação nas fronteiras: ver [../seguranca-por-design/](../seguranca-por-design/) |
| Regras que mudam por configuração, plano, país, política | — | Sim |
| Autorização e permissões | — | Sim |
| Efeitos fora do banco (arquivos, filas, serviços) | — | Sim, via rotina ou evento |

## Checklist

**Ao planejar**

- [ ] Cada tabela tem PK e cada chave candidata tem UNIQUE.
- [ ] Cada coluna obrigatória é NOT NULL; as anuláveis têm justificativa.
- [ ] Cada relacionamento tem FK, com ação `ON DELETE` escolhida pela semântica (posse × referência).
- [ ] Cada FK tem índice na coluna filha (coluna da FK na primeira posição).
- [ ] Tipo, tamanho e collation das colunas de FK coincidem com os da referenciada.
- [ ] Invariantes de uma linha estão em CHECK.
- [ ] Unicidades condicionais e sobreposições estão em índice único parcial ou exclusão.
- [ ] Constraints têm nomes previsíveis.
- [ ] Relações que não podem ter FK (entre bancos, entre fragmentos) têm plano de reconciliação.
- [ ] A tabela é multi-inquilino? A chave do inquilino está nas PKs/FKs compostas.

**Ao revisar**

- [ ] Nenhum `ON DELETE CASCADE` em pai independente ou com volume ilimitado de filhas.
- [ ] Nenhum SET NULL em coluna NOT NULL ou parte da PK.
- [ ] FK composta com colunas anuláveis: MATCH FULL ou NOT NULL decidido.
- [ ] UNIQUE com coluna anulável: o comportamento de NULL é intencional.
- [ ] Nenhum CHECK consulta outras tabelas ou usa função não imutável.
- [ ] A aplicação trata erro de violação por nome de constraint, sem verificação "consulta depois insere" como única defesa.
- [ ] FKs removidas por desempenho ou fragmentação têm medição, rotina de órfãos e dono.
- [ ] Verificação de FK nunca ficou desligada em produção sem revalidação posterior.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Coluna `*_id` sem FK, "porque a aplicação cuida" | Declarar FK (ou documentar exceção com rotina de órfãos) |
| Tabela com `id` substituto e sem UNIQUE na chave de negócio; duplicatas aparecem | Adicionar UNIQUE; limpar duplicatas antes |
| Toda tabela tem `id` autogerado, inclusive associativas | PK composta nas associativas |
| Consulta "existe? então insere" para garantir unicidade | UNIQUE (ou índice único parcial) e tratar o erro de violação |
| Colunas `tipo` + `id` apontando para várias tabelas | Tabela de associação por alvo ou supertipo comum com FK |
| Deleção do pai demora minutos e bloqueia | Falta índice na filha, ou CASCADE grande: indexar, apagar em lotes |
| `ON DELETE CASCADE` em cliente, produto ou conta | RESTRICT; usar arquivamento/inativação (ver [./07-padroes-de-modelagem-recorrentes.md](./07-padroes-de-modelagem-recorrentes.md)) |
| Valor de domínio fixo apenas em CHECK ou enumeração e a lista muda com frequência | Tabela de domínio + FK |
| JOIN interno retorna menos linhas do que o esperado, sem erro | Órfãos: adicionar FK e limpar |
| Cargas rodam com verificação de FK desligada e nunca revalidam | Validar após a carga; alarme de órfãos |
| CHECK que depende de data atual ou de outra tabela | Gatilho de constraint, EXCLUDE, FK ou regra na aplicação |
| Duas reservas sobrepostas para o mesmo recurso | Constraint de exclusão por (recurso, intervalo) |
| Dois registros "ativos" para a mesma entidade | Índice único parcial sobre `WHERE ativo` |
| FK removida "por desempenho" sem medição | Medir; restaurar FK e indexar a filha |
| Atualização de chave primária em cascata rotineira | Chave imutável; separar identidade de atributo mutável |

## Exemplo agnóstico

Esquema neutro de pedidos, com posse (itens), referência independente (produto), referência opcional (responsável), unicidade condicional e sobreposição.

```sql
CREATE TABLE cliente (
  id          BIGINT NOT NULL,
  documento   VARCHAR(20) NOT NULL,
  nome        VARCHAR(200) NOT NULL,
  CONSTRAINT cliente_pk PRIMARY KEY (id),
  CONSTRAINT cliente_documento_uq UNIQUE (documento)       -- chave natural protegida
);

CREATE TABLE produto (
  id      BIGINT NOT NULL,
  sku     VARCHAR(40) NOT NULL,
  preco   DECIMAL(12,2) NOT NULL,
  CONSTRAINT produto_pk PRIMARY KEY (id),
  CONSTRAINT produto_sku_uq UNIQUE (sku),
  CONSTRAINT produto_preco_ck CHECK (preco >= 0)
);

CREATE TABLE pedido (
  id              BIGINT NOT NULL,
  cliente_id      BIGINT NOT NULL,
  responsavel_id  BIGINT,                                    -- opcional
  status          VARCHAR(20) NOT NULL,
  criado_em       TIMESTAMP NOT NULL,
  CONSTRAINT pedido_pk PRIMARY KEY (id),
  CONSTRAINT pedido_status_ck CHECK (status IN ('ABERTO','PAGO','CANCELADO')),
  CONSTRAINT pedido_cliente_fk FOREIGN KEY (cliente_id)
      REFERENCES cliente (id) ON DELETE RESTRICT,            -- entidade independente
  CONSTRAINT pedido_responsavel_fk FOREIGN KEY (responsavel_id)
      REFERENCES usuario (id) ON DELETE SET NULL             -- opcional: sobrevive ao pai
);
CREATE INDEX pedido_cliente_ix ON pedido (cliente_id);       -- índice da coluna da FK
CREATE INDEX pedido_responsavel_ix ON pedido (responsavel_id);

CREATE TABLE pedido_item (                                   -- associativa: PK composta
  pedido_id   BIGINT NOT NULL,
  produto_id  BIGINT NOT NULL,
  quantidade  INT NOT NULL,
  CONSTRAINT pedido_item_pk PRIMARY KEY (pedido_id, produto_id),
  CONSTRAINT pedido_item_qtd_ck CHECK (quantidade > 0),
  CONSTRAINT pedido_item_pedido_fk FOREIGN KEY (pedido_id)
      REFERENCES pedido (id) ON DELETE CASCADE,              -- item é parte do pedido
  CONSTRAINT pedido_item_produto_fk FOREIGN KEY (produto_id)
      REFERENCES produto (id) ON DELETE RESTRICT
);
CREATE INDEX pedido_item_produto_ix ON pedido_item (produto_id);  -- PK já cobre pedido_id

-- Unicidade condicional: no máximo um endereço principal por cliente.
CREATE UNIQUE INDEX endereco_principal_uq ON endereco (cliente_id) WHERE principal;

-- Sobreposição: um recurso não pode ter duas reservas com intervalos que se cruzam.
-- (sintaxe de exclusão, onde o banco oferece)
CREATE TABLE reserva (
  recurso_id  BIGINT NOT NULL,
  periodo     INTERVALO_DE_TEMPO NOT NULL,                   -- [inicio, fim)
  EXCLUDE (recurso_id WITH =, periodo WITH SOBREPOE)
);

-- Constraint adiável: trocar posições únicas dentro de uma transação.
CREATE TABLE fila_item (
  fila_id BIGINT NOT NULL,
  posicao INT NOT NULL,
  CONSTRAINT fila_item_pos_uq UNIQUE (fila_id, posicao) DEFERRABLE INITIALLY IMMEDIATE
);
-- BEGIN; ADIAR CONSTRAINT fila_item_pos_uq; UPDATE ... posicao = posicao + 1; COMMIT;
```

Pseudocódigo da aplicação: tratar a violação como resultado normal.

```text
try:
    inserir(endereco)
except ViolacaoDeConstraint as e:
    if e.nome == "endereco_principal_uq": responder("já existe endereço principal")
    elif e.nome == "pedido_cliente_fk":   responder("cliente inexistente")
    else: propagar(e)
```

## Referências

**Livros**

- Bill Karwin, *SQL Antipatterns, Volume 1*, sumário (ID Required, Keyless Entry, Polymorphic Associations, mini-antipadrões de chave estrangeira) — https://pragprog.com/titles/bksap1/sql-antipatterns-volume-1/ — embasa: lista de antipadrões de chave (PK obrigatória por convenção, ausência de constraints, FK polimórfica, órfãos e tipos incompatíveis em FK). Só o sumário foi lido; o texto dos capítulos não foi aberto.

**Artigos/papers**

- Lukas Eder, "The Cost of Useless Surrogate Keys in Relationship Tables" (artigo técnico com benchmark) — https://blog.jooq.org/the-cost-of-useless-surrogate-keys-in-relationship-tables/ — embasa: PK composta em tabelas associativas e efeito do agrupamento pela PK em consultas por chave secundária.

**Blogs**

- thoughtbot, "Referential Integrity with Foreign Keys" — https://thoughtbot.com/blog/referential-integrity-with-foreign-keys — embasa: integridade na aplicação não protege operações em lote, órfãos, cascata no banco evita N+1, NOT NULL ainda necessário.

**Sites/guias de referência**

- Documentação do PostgreSQL, Constraints — https://www.postgresql.org/docs/current/ddl-constraints.html — embasa: CHECK/NOT NULL/UNIQUE/PK/FK, ações referenciais, MATCH, EXCLUDE, índice na coluna referenciadora, limites de CHECK.
- Documentação do PostgreSQL, SET CONSTRAINTS — https://www.postgresql.org/docs/current/sql-set-constraints.html — embasa: constraints adiáveis, quais tipos são adiáveis, NOT NULL e CHECK sempre imediatos.
- Documentação do PostgreSQL, Unique Indexes — https://www.postgresql.org/docs/current/indexes-unique.html — embasa: NULLs distintos por padrão e opção de tratá-los como iguais.
- Documentação do PostgreSQL, Partial Indexes — https://www.postgresql.org/docs/current/indexes-partial.html — embasa: índice único parcial para unicidade condicional.
- Documentação do PostgreSQL, Range Types (constraints sobre ranges) — https://www.postgresql.org/docs/current/rangetypes.html — embasa: exclusão para intervalos sem sobreposição, combinação com igualdade escalar.
- Documentação do MySQL, FOREIGN KEY Constraints — https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html — embasa: ações referenciais, índice exigido, tipos compatíveis, limitação com particionamento, cascatas sem gatilhos, verificação desligável sem revalidação.
- GitLab, Foreign keys and associations (guia de desenvolvimento) — https://docs.gitlab.com/ee/development/database/foreign_keys.html — embasa: FK em quase toda coluna de referência, CASCADE predominante, índice antes da FK, adição com validação posterior, FK e particionamento, alternativa de FK lógica entre bancos.
