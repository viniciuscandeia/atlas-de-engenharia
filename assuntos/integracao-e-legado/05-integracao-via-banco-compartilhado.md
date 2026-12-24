---
assunto: integracao-e-legado
topico: integracao-via-banco-compartilhado
resumo: "Banco usado como ponto de integração entre sistemas: riscos de acoplamento, técnicas para conviver com ele (visões, esquema de integração, somente leitura, tabelas de troca) e saída incremental para interfaces explícitas."
quando_ler: "ao precisar ler ou escrever dados de outro sistema direto no banco dele, ao herdar um banco usado por vários sistemas, ou ao planejar a retirada desse acesso direto"
relacionados: [integracao-e-legado/01-fundamentos-de-integracao-entre-sistemas, integracao-e-legado/02-padroes-de-integracao-empresarial, integracao-e-legado/03-modelo-canonico-e-traducao-de-dados, integracao-e-legado/04-camada-anticorrupcao, integracao-e-legado/10-polling-e-sincronizacao-incremental, integracao-e-legado/14-encapsulamento-de-sistemas-legados, integracao-e-legado/15-strangler-fig, integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado, integracao-e-legado/19-antipadroes-e-criterios-de-escolha-em-integracao, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/15-migrations-de-schema, banco-de-dados/23-cdc-captura-de-mudancas]
---
# Integração via banco de dados compartilhado

## Conceitos

**Banco de integração** é um banco que armazena dados de mais de uma aplicação e, por isso, é também o meio pelo qual elas trocam informação. Contrasta com o **banco de aplicação**, que pertence a uma única aplicação e só é acessado por ela. A integração acontece "por efeito colateral": o sistema A grava uma linha, o sistema B a lê, e nenhum contrato foi declarado.

**Por que acontece.** Quase sempre por conveniência, não por projeto:

- Não exige camada de integração: o dado já está lá, basta consultar.
- Consistência imediata: o que uma aplicação grava com sucesso fica visível às outras no momento do commit, com transações já disponíveis.
- Sistemas legados ou de terceiros instalados localmente não expõem interface, mas expõem o banco.
- Relatórios, conciliações e integrações pontuais crescem como "só uma consulta" e viram dependência permanente.
- Em empresas, o banco central costuma ser controlado por uma organização separada das equipes das aplicações.

**Schema como contrato implícito.** Toda tabela, coluna, tipo, valor de domínio (códigos de status), chave e até a ordem de gravação que um consumidor externo usa passa a ser contrato, mesmo sem ninguém ter decidido isso. Diferentemente de uma API, não há versão, não há documentação de compatibilidade e não há como saber quem depende do quê sem inspecionar cada consumidor.

**O que o acoplamento cria**

- **Acoplamento de evolução:** mudança de schema por um sistema pode quebrar os outros. Mudanças aditivas (nova coluna) costumam ser seguras; mudanças destrutivas (renomear, remover, mudar tipo ou significado) tornam-se coordenações entre equipes.
- **Acoplamento de runtime:** transação longa de um sistema bloqueia linhas ou tabelas que outro usa; consulta pesada de um degrada todos; falha ou manutenção do banco derruba todos juntos.
- **Regras duplicadas:** quem escreve direto na tabela contorna as regras de negócio do dono do dado (validações, cálculos derivados, eventos, auditoria) e as reimplementa de forma divergente. Quem lê reinterpreta o significado dos campos por conta própria.
- **Modelo único forçado:** o schema precisa servir a todos os clientes, ficando mais genérico, mais complexo, ou ambos, e unifica o que deveriam ser contextos delimitados distintos.
- **Dependências invisíveis:** o dono do dado não sabe quem lê, com que frequência e quais colunas; não consegue otimizar, arquivar nem remover nada com segurança.
- **Segurança e rastreabilidade:** credenciais compartilhadas entre aplicações e administração impedem saber quem fez o quê e concedem mais acesso que o necessário.
- **Paralisia de decomposição:** enquanto várias equipes alteram o schema ativamente, separá-lo ou refatorá-lo fica quase impossível.

**Posição dominante.** Banco de integração deve ser evitado; quando existir, deve ser tratado como estado transitório e contido. O benefício real (consistência imediata e simplicidade inicial) raramente compensa o custo de evolução. Os mecanismos de captura de mudanças, de migração de schema com compatibilidade e de réplicas são tratados em outros assuntos: ver [CDC](../banco-de-dados/23-cdc-captura-de-mudancas.md), [migrations de schema](../banco-de-dados/15-migrations-de-schema.md) e [replicação](../banco-de-dados/17-replicacao-e-replicas-de-leitura.md). Dados por serviço em arquiteturas distribuídas ficam em [arquitetura-e-estilos](../arquitetura-e-estilos/).

### Técnicas para conviver com ele

Em ordem crescente de desacoplamento:

1. **Acesso somente leitura com papéis dedicados.** Cada consumidor externo usa credencial própria, com privilégio mínimo e sem permissão de escrita nas tabelas do dono. Torna visível quem acessa e elimina a escrita que contorna regras.
2. **Esquema (namespace) dedicado de integração com visões.** O dono publica um esquema separado cujas visões projetam apenas as colunas e linhas que podem ser consumidas, com nomes e tipos estáveis. O schema interno pode mudar desde que a visão seja mantida. A visão é interface pública: tem dono, versão e política de depreciação. Limites: normalmente é somente leitura, exige o mesmo motor de banco do schema de origem, aumenta o acoplamento físico de implantação e pode virar ponto único de falha. Visão materializada evita carga nas tabelas de origem ao custo de dado possivelmente defasado.
3. **Tabelas de troca (interface, staging, caixa de saída/entrada).** Tabelas planas, criadas só para integração, com contrato próprio, em que um lado grava e o outro consome. Ver seção própria abaixo.
4. **Serviço envoltório do banco (database wrapping service).** Um serviço fino torna-se o único acesso autorizado; dependências de banco viram dependências de serviço. Permite projeções sofisticadas, aceita escritas por chamada de API (portanto reaplica as regras do dono), concentra observabilidade e permite mudar o interior sem afetar consumidores. Custos: consumidores precisam migrar de acesso direto para chamadas, pode virar gargalo de desempenho, é ruim para carga de extração em massa e, sozinho, apenas contém o problema, sem resolvê-lo.
5. **Interface de dados como serviço.** Para consumo majoritariamente de leitura, publica-se uma base separada, alimentada a partir da origem por um mecanismo de mapeamento e captura de mudanças, ajustada às necessidades dos consumidores. O banco interno fica livre para mudar; o custo é manter o mapeamento e aceitar consistência eventual.

### Saída incremental

A saída segue um fio condutor: **conter, tornar visível, substituir o acesso, transferir a propriedade, remover**.

1. **Conter:** congelar o crescimento. Nenhuma tabela nova de terceiros no schema; nenhum novo consumidor direto.
2. **Inventariar:** descobrir todos os consumidores (credenciais, logs de consulta, grep em repositórios, entrevistas) e, por consumidor, quais objetos usa, se lê ou escreve, com que frequência e com que latência aceitável.
3. **Dar interface ao que é lido:** visão ou esquema de integração primeiro (barato, sem mudar a semântica); depois serviço ou fluxo de eventos quando o consumo exigir regras, agregação ou escrita.
4. **Redirecionar um consumidor por vez**, começando pelos de leitura de baixo risco, mantendo o caminho antigo ativo até a prova de equivalência (execução em paralelo com comparação de resultados).
5. **Revogar a permissão direta** do consumidor migrado. Sem revogação, o acesso volta.
6. **Tratar escritas externas:** cada escritor passa a chamar uma operação do dono (comando por API ou mensagem) em vez de gravar na tabela. Só então a tabela deixa de ter dois donos.
7. **Transferir a propriedade do dado** ao sistema que é sua fonte da verdade; quem precisa de cópia mantém a sua, sincronizada por evento ou captura de mudanças. Ver [coexistência e migração de dados](./16-coexistencia-e-migracao-de-dados-do-legado.md) e [strangler fig](./15-strangler-fig.md).
8. **Remover** visões e tabelas de troca ao fim do período de depreciação, comunicado com antecedência (meses ou anos em ambientes com muitos consumidores).

Para ler dados de um legado sem depender do schema interno, a ordem de preferência é: interface oficial do legado (API, exportação) > serviço envoltório próprio > esquema de integração com visões somente leitura > leitura direta de tabelas internas, esta última só com camada anticorrupção e teste de contrato (ver [camada anticorrupção](./04-camada-anticorrupcao.md) e [encapsulamento de legados](./14-encapsulamento-de-sistemas-legados.md)).

### Tabelas de troca: quando são aceitáveis

Tabela de troca é uma tabela com contrato explícito, desenhada apenas para a integração, em que o produtor insere registros e o consumidor os processa (modelo de fila em tabela). É aceitável quando:

- ambos os lados já operam sobre o mesmo servidor de banco e não há interface melhor viável (legado sem API, produto de terceiros instalado localmente);
- o volume é moderado e a latência tolerada é de segundos a minutos;
- há dono único do contrato, com campos estáveis, versão do formato, identificador único de mensagem e coluna de estado;
- a inserção ocorre na mesma transação da mudança de negócio do produtor (garantia de que não se perde evento), e o consumidor é idempotente.

Estrutura mínima: identificador único, tipo e versão do evento, chave do dado de negócio, carga útil em formato neutro, instante de criação, estado (pendente, em processamento, concluído, erro), contagem de tentativas, instante de processamento, mensagem de erro. Políticas obrigatórias: retenção e arquivamento, reprocessamento de erros, monitoramento de idade do registro pendente mais antigo. O consumo por varredura segue [polling e sincronização incremental](./10-polling-e-sincronizacao-incremental.md). Quando o banco comporta um broker de mensagens de verdade, prefira-o (ver [mensageria](../mensageria-e-processamento-assincrono/)).

> Nota (posição minoritária): alguns autores aceitam o banco compartilhado como solução duradoura em organizações pequenas, com poucos sistemas, equipe única e necessidade forte de consistência transacional entre eles, desde que o banco seja retrocompatível com todas as versões em produção e sem tabelas quentes escritas por vários sistemas. A posição dominante é tratá-lo como transitório; adote a minoritária apenas com custo de coordenação medido e baixo.

## Regras

1. **DEVE** tratar todo objeto de banco consumido por outro sistema como contrato público, com dono nomeado, documentação e política de depreciação. Porque: o schema vira contrato de qualquer forma; a escolha é só entre contrato explícito e implícito.
2. **DEVE** manter inventário atualizado de quem lê e quem escreve em cada objeto compartilhado. Porque: sem inventário não se sabe o que pode mudar nem o que pode ser removido.
3. **DEVE** dar a cada sistema consumidor credencial própria com privilégio mínimo. Porque: permite rastrear acessos, limitar danos e revogar um consumidor sem afetar os demais.
4. **DEVE** impedir escrita de sistemas externos em tabelas de negócio do dono. Porque: a escrita direta contorna validações, derivações, auditoria e eventos do dono do dado.
5. **DEVE** manter qualquer mudança de schema compatível com todas as versões em produção dos consumidores durante o período de depreciação. Porque: remoção em passo único quebra consumidores que o dono nem conhece.
6. **DEVE** isolar consumidores externos por esquema de integração, visão ou tabela de troca em vez de apontá-los para tabelas internas. Porque: o interior continua livre para refatorar enquanto a superfície pública se mantém.
7. **DEVE** manter transações de consumidores externos curtas e com limite de tempo, e consultas pesadas fora do horário crítico ou contra cópia. Porque: bloqueio e carga de um consumidor degradam o dono e todos os demais (ver [locks e contenção](../banco-de-dados/13-locks-e-contencao-no-banco.md)).
8. **DEVE** tornar consumidores de tabela de troca idempotentes e registrar estado de processamento. Porque: reentrega e reinício são normais em varredura.
9. **DEVERIA** cobrir as dependências de consumidores com testes automatizados de contrato, executados no pipeline do dono do schema e que quebram o build quando uma mudança afeta um consumidor. Porque: detecta a quebra antes da produção, no lugar em que ela é causada.
10. **DEVERIA** concentrar o acesso ao banco, em cada consumidor, em uma camada única de tradução. Porque: quando o schema mudar, só um ponto precisa ser ajustado, e não regras espalhadas.
11. **DEVERIA** registrar para cada visão publicada seu dono e o prazo de suporte. Porque: visão sem dono apodrece quando a origem muda.
12. **DEVERIA** definir uma data-alvo e um plano para eliminar o banco de integração, mesmo que distante. Porque: sem horizonte, a contenção vira estado permanente.
13. **DEVERIA** comunicar mudanças destrutivas com antecedência a todas as equipes consumidoras. Porque: o dono nem sempre conhece todos os consumidores.
14. **EVITAR** colocar regras de negócio novas no schema compartilhado (gatilhos, procedimentos que consumidores chamam). Porque: aprofunda o acoplamento e dificulta a extração (ver [lógica no banco](../banco-de-dados/14-logica-no-banco.md)).
15. **EVITAR** que mais de um sistema escreva na mesma tabela ("tabela quente"). Porque: gera disputa de bloqueio, conflitos de regra e ambiguidade de propriedade.
16. **EVITAR** depender de ordem física, valores de identificadores gerados, plano de execução ou comportamento não documentado do banco do dono. Porque: nenhum desses itens é contrato e mudam sem aviso.
17. **EVITAR** construir novas integrações diretas ao banco de outro sistema quando há alternativa de interface com custo comparável. Porque: cada novo consumidor aumenta o custo da saída.
18. **EVITAR** usar o serviço envoltório como destino final sem plano de transferência de propriedade. Porque: ele contém a dívida, mas não a quita.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Existe interface oficial (API, exportação, eventos) com latência e volume adequados | Use a interface e não toque no banco | Avalie as opções abaixo |
| O sistema alvo é legado ou de terceiro sem interface e você só precisa ler | Esquema de integração com visões somente leitura, credencial dedicada, teste de contrato; camada anticorrupção no consumidor | Se não é possível criar objetos no banco do outro, leitura de tabelas com camada de tradução isolada e monitoramento de quebra |
| Você controla o banco e há vários leitores | Esquema de integração com visões, versionadas e com dono | Se visões não bastam (regra, agregação, escrita), serviço envoltório |
| Há escritores externos na tabela do dono | Serviço envoltório ou comando por mensagem; revogue a escrita direta | Se impossível a curto prazo, tabela de troca de entrada validada pelo dono, com processamento pelo próprio dono |
| Leitura pesada ou analítica sobre dados do sistema transacional | Cópia ou réplica dedicada ao consumidor (ver [replicação](../banco-de-dados/17-replicacao-e-replicas-de-leitura.md)) | Visão materializada com janela de atualização acordada |
| Precisa de eventos de mudança sem alterar o sistema de origem | Captura de mudanças a partir do log do banco ([CDC](../banco-de-dados/23-cdc-captura-de-mudancas.md)) | Tabela de troca alimentada por gatilho, aceitando o acoplamento ao schema de origem |
| Volume baixo, latência de segundos a minutos tolerada, dois lados no mesmo banco | Tabela de troca com contrato, estado e idempotência | Broker de mensagens ou interface de serviço |
| Volume alto ou latência baixa exigida em tabela de troca | Migre para fila de mensagens ou fluxo de eventos | Particione, arquive e monitore a idade do pendente mais antigo |
| Muitos consumidores e ninguém sabe quem são | Inventarie por credencial e log de acesso; separe credenciais antes de qualquer mudança | Congele o schema até concluir o inventário |
| Mudança de schema destrutiva necessária | Fase de transição com objeto antigo mantido por visão sobre o novo, depreciação comunicada e removida ao fim | Adie, ou faça mudança aditiva e migre consumidores um a um |
| Sistemas pequenos, equipe única, transação entre eles essencial | Banco compartilhado aceito, com regras 5, 7 e 15 e teste de contrato | Banco por sistema com interface explícita |
| Precisa trocar o legado por um novo sistema | Esquema de integração + strangler fig; transfira a propriedade do dado por área ([strangler fig](./15-strangler-fig.md)) | Corte único só com janela de parada aceita e plano de retorno |

## Checklist

**Ao planejar**

- [ ] Confirmado que não há interface oficial adequada antes de optar por acesso ao banco.
- [ ] Definido quem é o dono de cada objeto compartilhado e de cada visão ou tabela de troca.
- [ ] Credencial dedicada e privilégio mínimo por consumidor; escrita direta proibida salvo exceção documentada.
- [ ] Contrato escrito: colunas, tipos, domínios de valores, semântica de nulos, fuso e unidade, latência esperada.
- [ ] Estimado o impacto de carga do consumidor sobre o dono (frequência, volume, bloqueios) e definida a janela.
- [ ] Definida a estratégia de depreciação e de remoção, com data-alvo.
- [ ] Decidido o mecanismo de detecção de mudanças (varredura por coluna de estado ou marca de tempo, captura de log, evento).
- [ ] Plano de saída em etapas e critério de equivalência (execução em paralelo) definidos.

**Ao revisar**

- [ ] Nenhum consumidor lê tabelas internas que não estejam no contrato.
- [ ] Nenhum sistema externo escreve em tabela de negócio do dono.
- [ ] Testes de contrato falham se uma mudança de schema quebra um consumidor.
- [ ] Consumidores de tabela de troca são idempotentes, tratam erro e reprocessam com limite de tentativas.
- [ ] Transações dos consumidores têm limite de duração; consultas pesadas não rodam no horário de pico.
- [ ] Existe monitoramento de idade do pendente mais antigo, tamanho da tabela de troca e falhas por consumidor.
- [ ] Inventário de consumidores está atualizado e há plano para cada um migrar.
- [ ] Retenção e arquivamento de tabelas de troca configurados.
- [ ] Visões têm dono e prazo de suporte registrados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Sistemas distintos usando a mesma credencial de banco | Credenciais e papéis por consumidor; revogar o acesso compartilhado |
| Consumidor lendo tabelas internas e interpretando códigos de status por conta própria | Esquema de integração com visões que expõem o significado; camada de tradução |
| Dois ou mais sistemas escrevendo na mesma tabela | Definir um dono; demais escrevem por comando ao dono ou tabela de troca de entrada |
| Mudança de coluna aprovada "porque só o sistema X usa", e o sistema Y quebra | Inventário por credencial e log; teste de contrato no pipeline do dono |
| Gatilhos e procedimentos do dono chamados por outros sistemas como API | Substituir por operação publicada no serviço envoltório; congelar o procedimento |
| Relatório ou integração pesada derrubando o desempenho do sistema transacional | Cópia ou réplica dedicada; visão materializada; janela fora do pico |
| Tabela de troca sem estado, sem retenção e sem dono, que cresce sem limite | Coluna de estado, política de arquivamento, dono e alerta de idade do pendente |
| Consumidor da tabela de troca processa duas vezes e duplica efeitos | Identificador único de mensagem e processamento idempotente |
| Visão que ninguém mantém, quebrada após mudança na origem | Dono nomeado, teste de contrato, tratar a visão como interface de serviço |
| Serviço envoltório criado, mas consumidores continuam acessando o banco direto | Revogar permissões diretas após cada migração; medir acessos diretos até zero |
| Banco compartilhado "temporário" há anos, sem plano | Data-alvo, plano de saída em etapas e dono da migração |
| Consumidores dependendo de ordem de linhas, de valores de chaves geradas ou de plano de execução | Ordenar explicitamente; usar identificadores de negócio estáveis; remover a dependência |

## Exemplo agnóstico

Cenário: o sistema Pedidos (dono) tem tabelas internas. O sistema Faturamento precisa ler pedidos confirmados e devolver o status de faturamento.

Etapa 1, esquema de integração somente leitura (tabelas internas intactas):

```sql
-- esquema de integração, mantido pelo dono de Pedidos
CREATE VIEW integracao.pedido_confirmado_v1 AS
SELECT p.id            AS pedido_id,
       p.cliente_id    AS cliente_id,
       p.valor_total   AS valor_total,        -- decimal, moeda em campo separado
       p.moeda         AS moeda,
       p.confirmado_em AS confirmado_em       -- instante em UTC
FROM   interno.pedido p
WHERE  p.situacao = 'CONFIRMADO';              -- valor interno traduzido: consumidor não vê o código

GRANT SELECT ON integracao.pedido_confirmado_v1 TO papel_faturamento;
-- nenhuma permissão de escrita nem acesso ao esquema interno
```

Etapa 2, resposta do consumidor por tabela de troca de entrada, validada e aplicada pelo dono (Faturamento nunca atualiza a tabela de pedidos):

```sql
CREATE TABLE integracao.faturamento_resultado_v1 (
  mensagem_id     UUID PRIMARY KEY,          -- idempotência
  pedido_id       BIGINT NOT NULL,
  resultado       VARCHAR(20) NOT NULL,      -- 'FATURADO' | 'REJEITADO'
  detalhe         VARCHAR(500),
  criado_em       TIMESTAMP NOT NULL,
  estado          VARCHAR(20) NOT NULL DEFAULT 'PENDENTE', -- PENDENTE|PROCESSADO|ERRO
  tentativas      INT NOT NULL DEFAULT 0,
  proxima_em      TIMESTAMP,                 -- espera entre tentativas
  ultimo_erro     VARCHAR(500),
  processado_em   TIMESTAMP
);
GRANT INSERT ON integracao.faturamento_resultado_v1 TO papel_faturamento;
```

Pseudocódigo do processador do dono:

```
loop a cada N segundos:
  ids = SELECT mensagem_id FROM faturamento_resultado_v1
        WHERE estado = 'PENDENTE' AND (proxima_em IS NULL OR proxima_em <= agora)
        ORDER BY criado_em LIMIT 100
  para cada id em ids:
    tentar:
      transação:
        msg = ler e travar id SE ainda PENDENTE, pulando linha travada por outro processador
        se msg é nula: seguir para o próximo id
        se não pedido_existe(msg.pedido_id) ou não transição_válida(msg.resultado): lançar erro
        aplicar_regra_de_negócio(msg)          // regras do dono reaplicadas
        marcar msg PROCESSADO                  // mesma transação do efeito
    em qualquer erro:                          // a transação acima foi desfeita
      transação separada, SE ainda PENDENTE:   // o contador não pode se perder com o efeito
        tentativas += 1; ultimo_erro = erro; proxima_em = agora + espera crescente
        se tentativas >= MAX: marcar ERRO e alertar
métrica: idade da mensagem PENDENTE mais antiga; alerta se maior que limite
```

Etapa 3, saída: quando existir uma API de eventos de Pedidos, Faturamento passa a consumi-los; a visão e a tabela de troca entram em depreciação (aviso, execução em paralelo com comparação, revogação do privilégio, remoção).

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, capítulo "Integration Styles" (padrão Shared Database) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/SharedDataBaseIntegration.html — embasa: definição do estilo, forças (consistência, concorrência, schema unificado difícil, pressão organizacional) e desvantagens.
- Sam Newman, *Monolith to Microservices*, capítulo 4 "Decomposing the Database" (padrões Shared Database, Database View, Database Wrapping Service, Database-as-a-Service Interface) — https://samnewman.io/books/monolith-to-microservices/ — embasa: sumário e nomes dos padrões (a página do livro não traz o texto; o conteúdo dos padrões foi confirmado por fontes abertas secundárias abaixo; texto do capítulo não aberto: citado por conhecimento consolidado, capítulo 4).
- Scott Ambler e Pramod Sadalage, *Refactoring Databases: Evolutionary Database Design*, capítulos 5 e 9 — https://www.martinfowler.com/books/refactoringDatabases.html — embasa: descrição do livro e da disciplina de mudança controlada do schema; a página não trata de múltiplas aplicações (não aberto: citado por conhecimento consolidado, a regra de período de transição/depreciação foi confirmada pelo artigo de design evolutivo abaixo).

**Artigos/papers**

- Martin Fowler e Pramod Sadalage, "Evolutionary Database Design" — https://www.martinfowler.com/articles/evodb.html — embasa: padrão Shared Database como risco de quebra entre aplicações, repositório único do banco com testes de contrato, mudanças aditivas versus destrutivas, fase de transição com visões e comunicação prévia.
- Sam Newman, "Migrating Monoliths to Microservices with Decomposition" (InfoQ) — https://www.infoq.com/articles/migrating-monoliths-to-microservices-with-decomposition/ — embasa: acesso direto ao banco só em casos muito limitados e temporários, interface de serviço explícita no lugar do acesso direto, perda de joins e integridade referencial na separação.

**Blogs**

- Martin Fowler, "IntegrationDatabase" (bliki) — https://martinfowler.com/bliki/IntegrationDatabase.html — embasa: definição de banco de integração versus banco de aplicação, acoplamento de schema, schema genérico que une contextos, evolução negociada e recomendação de evitar.
- Ignacio Herrera, notas de "Database View" e "Database Wrapping Service" (handbook de arquitetura, baseado em Newman) — https://herrera-ignacio.github.io/architect-handbook/legacy/architectures/microservices/decomposing-database/database-view — embasa: visão como solução quando não é viável decompor, ocultação de informação, limitação somente leitura, visão materializada, mesmo motor de banco, dono da visão. Wrapping service: https://herrera-ignacio.github.io/architect-handbook/legacy/architectures/microservices/decomposing-database/database-wrapping-service — embasa: serviço fino que converte dependência de banco em dependência de serviço, limitações e passos.

**Sites/guias de referência**

- AWS Prescriptive Guidance, "Controlling access with the database wrapper service pattern" — https://docs.aws.amazon.com/prescriptive-guidance/latest/database-decomposition/access-about-dbws.html — embasa: quando usar, benefícios, limitações, fases (criar, redirecionar e revogar acesso direto, monitorar) e práticas.
- AWS Prescriptive Guidance, "Controlling database access during decomposition" — https://docs.aws.amazon.com/prescriptive-guidance/latest/database-decomposition/access.html — embasa: crescimento descontrolado, paralisia de decomposição, credenciais compartilhadas e privilégio mínimo.
- AWS Prescriptive Guidance, "Shared-database-per-service pattern" — https://docs.aws.amazon.com/prescriptive-guidance/latest/modernization-data-persistence/shared-database.html — embasa: acoplamento de desenvolvimento e de runtime (bloqueio entre serviços), tabelas quentes, mudanças retrocompatíveis e a posição minoritária de banco compartilhado aceito.
- enterpriseintegrationpatterns.com, página "Shared Database" — https://www.enterpriseintegrationpatterns.com/patterns/messaging/SharedDataBaseIntegration.html — embasa: padrões relacionados (transferência de arquivo, invocação remota, mensageria).
