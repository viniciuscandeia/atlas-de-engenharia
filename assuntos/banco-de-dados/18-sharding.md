---
assunto: "banco-de-dados"
topico: "sharding"
resumo: "Como distribuir dados entre vários servidores independentes (sharding): quando é inevitável, escolha da chave de shard, estratégias, custos em junções, transações e unicidade, rebalanceamento online e a alternativa de SQL distribuído."
quando_ler: "ao suspeitar que um único servidor de escrita não vai mais bastar, ao escolher chave de distribuição, ao desenhar roteamento entre bancos ou ao planejar resharding"
relacionados: [banco-de-dados/16-particionamento, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/09-indices, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/15-migrations-de-schema, banco-de-dados/11-acesso-a-dados-pela-aplicacao, banco-de-dados/19-escolha-do-modelo-de-dados, banco-de-dados/20-modelagem-nao-relacional, banco-de-dados/21-oltp-olap-e-armazenamento-colunar]
---
# Sharding e bancos distribuídos horizontalmente

## Conceitos

**Sharding** é dividir o conjunto de dados em subconjuntos disjuntos (shards), cada um hospedado por um servidor ou grupo de réplicas independente, de modo que escrita, armazenamento e consulta escalem somando servidores. Cada shard é um banco completo para o seu subconjunto. É o único meio de ultrapassar o teto de escrita e de armazenamento de um único primário; réplicas de leitura ([17-replicacao-e-replicas-de-leitura](./17-replicacao-e-replicas-de-leitura.md)) só escalam leitura.

Diferenças que evitam confusão:

- **Particionamento local** ([16-particionamento](./16-particionamento.md)) divide dados dentro de um servidor: ajuda manutenção e poda de dados, mas não adiciona capacidade de escrita. Sharding adiciona. Os dois combinam: shard por tenant, partição por tempo dentro do shard.
- **Replicação** copia o mesmo dado; sharding separa dados diferentes. Em produção cada shard costuma ser também replicado.
- **Shard lógico** é a unidade de dados (um schema, um intervalo de chaves, um bucket). **Shard físico** é o servidor que hospeda um ou muitos shards lógicos. Separar os dois é a decisão estrutural mais valiosa: mover um shard lógico entre servidores é barato; reclassificar linhas entre shards lógicos é caro.

Componentes de todo sistema com shards:

1. **Chave de shard**: coluna (ou combinação) cujo valor decide onde a linha mora.
2. **Função de distribuição**: mapeia valor da chave para shard lógico (intervalo, hash, diretório).
3. **Mapa de shards**: tabela shard lógico → servidor físico, pequena, replicada e versionada.
4. **Roteador**: camada que lê o mapa e envia cada comando ao shard certo (biblioteca na aplicação, proxy ou o próprio banco distribuído).
5. **Processo de movimentação**: copiar, verificar e trocar tráfego sem parar o serviço.

### Estratégias de distribuição

| Estratégia | Como funciona | Ponto forte | Ponto fraco |
|---|---|---|---|
| Intervalo (range) | Faixas contíguas de valores da chave por shard | Varreduras por faixa locais; divisão de faixa simples | Chave monotônica (tempo, sequência) concentra todas as escritas na última faixa (hot spot) |
| Hash módulo N | `hash(chave) mod N` | Distribuição uniforme, simples | Mudar N remapeia quase tudo; só serve com número fixo de shards lógicos |
| Hash em faixas fixas | Espaço de hash cortado em P faixas iguais (P >> servidores), faixas atribuídas a servidores | Uniforme, rebalanceia movendo faixas inteiras, sem rehash | Perde varredura por faixa da chave original |
| Hash consistente (anel) | Servidores e chaves no mesmo anel; chave vai ao próximo servidor no sentido horário; vários pontos (nós virtuais) por servidor | Entrada/saída de servidor afeta só vizinhos; capacidade heterogênea via número de pontos | Posições aleatórias desbalanceiam; maior complexidade operacional que faixas fixas |
| Diretório / lookup | Tabela explícita chave (ou grupo) → shard | Máxima flexibilidade: mover um tenant, isolar um cliente grande | O diretório é ponto único de consulta e consistência; precisa de cache e atualização atômica |
| Por entidade/tenant | Chave = identificador do tenant ou da entidade-raiz; tudo dela no mesmo shard | Consultas, junções e transações locais ao shard | Entidades gigantes viram shards quentes; exige isolamento especial |

Na prática os sistemas maduros combinam: hash (ou valor opaco) da chave de tenant → shard lógico em número fixo grande → mapa para servidor físico. Isso dá uniformidade e movimentação por unidade inteira.

### O que muda quando se shardeia

Perde-se, ou passa a custar caro, tudo que atravessa shards:

- **Junções entre shards**: sem co-localização exigem várias consultas e combinação na aplicação ou em um nó coordenador, com tráfego de rede proporcional ao volume.
- **Transações multi-shard**: atomicidade exige protocolo de confirmação em duas fases ou consenso (teoria fora do escopo; ver assunto de sistemas distribuídos). Mais latência, mais falhas parciais, menos disponibilidade. Sem esse protocolo, o resultado é commit parcial.
- **Unicidade e FKs**: o banco de cada shard só enforça constraint local. Unicidade global só existe se a coluna única incluir a chave de shard ou houver estrutura global separada. FK entre shards não existe ([04-chaves-e-integridade-referencial](./04-chaves-e-integridade-referencial.md)).
- **Índices secundários**: um índice por shard (local) obriga a consultar todos os shards quando o filtro não contém a chave de shard (scatter-gather). Um índice global (particionado por termo) torna a leitura direcionada mas faz toda escrita tocar dois shards.
- **Agregações e ordenação global**: cada shard calcula parcial; um coordenador combina. Paginação profunda e `ORDER BY` global são caras.
- **Migrations de esquema**: DDL precisa ser aplicado e coordenado em todos os shards ([15-migrations-de-schema](./15-migrations-de-schema.md)).
- **IDs**: geração de identificadores únicos entre shards é problema separado (assunto de geração de IDs); aqui basta saber que embutir o shard no ID permite roteamento sem consulta ao mapa.

### Hot spots e desbalanceamento

Quatro causas: (1) chave monotônica com intervalo; (2) baixa cardinalidade (poucos valores distintos, shard não divisível); (3) alta frequência de poucos valores (um tenant ou item celebridade concentra tráfego ou volume); (4) acesso desigual no tempo (picos). Hash resolve (1); só divisão da entidade, isolamento em shard dedicado ou cache resolvem (2) e (3). Um valor de chave não se divide entre shards: um tenant maior que um servidor exige chave composta mais fina ou redesenho.

### SQL distribuído (NewSQL)

Bancos SQL distribuídos movem para dentro do banco o que no sharding manual é código da aplicação: o espaço de chaves ordenado é cortado automaticamente em faixas, cada faixa é replicada por consenso (quórum de réplicas), faixas grandes ou quentes se dividem sozinhas, o balanceador move réplicas entre nós, e transações abrangem várias faixas com atomicidade e isolamento forte. O custo permanece: transação entre faixas distantes paga latência de consenso e coordenação; chave sequencial ainda cria hot spot de faixa; e desenho de esquema e de chave primária continua sendo decisão do projetista. Variantes baseadas em relógios sincronizados fazem leituras consistentes sem coordenação extra, ao custo de infraestrutura de tempo.

## Regras

1. **DEVE** esgotar alternativas mais simples antes de shardear: índices e consultas corretas ([09-indices](./09-indices.md), [10-otimizacao-de-consultas](./10-otimizacao-de-consultas.md)), cache, réplicas de leitura, hardware maior, arquivamento e remoção de dados frios, particionamento local, separação vertical (mover grupos de tabelas independentes para servidores próprios). Porque: sharding é a mudança de maior custo permanente em complexidade e a mais difícil de reverter.
2. **DEVE** medir o gatilho antes de decidir: teto de escrita do primário sustentado acima de ~70% da capacidade, volume por servidor perto do limite operacional (backup, restauração e manutenção/compactação deixam de caber em janela), ou limite de conexões/IOPS. Porque: decidir por intuição gera sharding prematuro ou tardio.
3. **DEVERIA** iniciar a migração com folga (meses antes do teto): migrar sob pressão limita as opções, pois cópia e backfill adicionam carga ao sistema já saturado. Porque: a experiência relatada de quem esperou é de ter de contornar o próprio gargalo para migrar.
4. **DEVE** escolher a chave de shard pelo padrão de acesso dominante: a coluna presente em quase todas as consultas e transações do caminho crítico (em geral o identificador do tenant, da conta ou da entidade-raiz). Porque: consulta com a chave vai a um shard; sem a chave vai a todos.
5. **DEVE** exigir da chave: alta cardinalidade, distribuição de frequência razoavelmente uniforme, valor estável (não muda depois do insert) e não monotônica quando usada por intervalo. Porque: baixa cardinalidade e alta frequência criam shards indivisíveis; mudar a chave de uma linha equivale a movê-la entre servidores.
6. **DEVE** co-localizar todas as tabelas que são consultadas e transacionadas juntas, usando a mesma chave de shard (e o mesmo mapa) em todas elas, e propagar essa chave para as tabelas filhas. Porque: só assim junções, transações e FKs continuam locais.
7. **DEVE** pôr a chave de shard em toda consulta do caminho quente e em toda chave primária e unicidade compostas (`(chave_shard, id)`). Porque: sem ela o roteamento vira scatter-gather e a unicidade não é garantível.
8. **DEVE** usar número fixo e grande de shards lógicos (centenas a milhares, dimensionado por tamanho de dados e crescimento) mapeados a poucos servidores físicos, e escalar movendo shards lógicos inteiros. Porque: evita reclassificar linhas; hash módulo do número de servidores remapearia quase tudo.
9. **DEVERIA** escolher a contagem de shards lógicos com muitos divisores (ex.: 480, 960) em vez de potência de 2 pura quando se quer crescer a frota em passos pequenos. Porque: permite 32 → 40 → 48 servidores sem dobrar a frota.
10. **DEVE** manter o mapa de shards pequeno, versionado, com mudança atômica e cache invalidável nos roteadores. Porque: roteador com mapa defasado grava no lugar errado.
11. **DEVE** tratar como exceção explícita e revisada qualquer consulta ou transação multi-shard; contá-las e monitorar. Porque: crescem silenciosamente com novas funcionalidades e anulam o ganho do sharding.
12. **DEVE** substituir FKs e unicidades globais por mecanismos explícitos: unicidade incluindo a chave de shard; tabela de lookup global para atributos únicos (e-mail, nome de usuário) mantida de forma consistente; verificação assíncrona de integridade. Porque: o banco deixou de poder garantir.
13. **DEVERIA** replicar em todos os shards as tabelas pequenas, quase estáticas e lidas por todos (catálogos, moedas, países) como tabelas de referência. Porque: tornam as junções com elas locais; a escrita é rara e pode ser coordenada.
14. **DEVERIA** evitar transações multi-shard no caminho crítico, preferindo desenho que as torne desnecessárias (agregado dentro de um shard) ou sagas com compensação para o que sobrar. Porque: protocolo de confirmação distribuída reduz disponibilidade e eleva latência.
15. **DEVE** usar índice secundário local quando o filtro quase sempre traz a chave de shard e global (lookup particionado por seu próprio valor) quando consultas por outro atributo são frequentes e precisam ser direcionadas; aceitar que o global custa escrita em dois shards e fica assíncrono ou exige coordenação. Porque: é a troca central entre custo de leitura e custo de escrita.
16. **DEVE** isolar entidades desproporcionais (tenant gigante, usuário celebridade) em shard dedicado via diretório ou divisão de faixa, e monitorar tamanho por valor de chave. Porque: um valor de chave não se divide sozinho.
17. **DEVE** executar resharding como fluxo online: criar destino, copiar o histórico mantendo replicação contínua das mudanças, verificar a equivalência, trocar leituras, depois escritas com pausa curta **imposta na própria origem** e replicação reversa para rollback, e só então remover a origem. Porque: é o único roteiro sem janela de indisponibilidade longa e reversível; pausar só no roteador deixa passar a escrita de quem tem mapa defasado, que se perde com a origem.
18. **DEVE** validar cópia com comparação de dados por faixas e leituras sombra (ler dos dois lados e comparar) antes de trocar tráfego; a verificação deveria ser feita por pessoa ou código independente do que migrou. Porque: erro de cópia pode passar despercebido pela própria lógica que o gerou.
19. **DEVE** limitar a pressão da cópia sobre a origem (taxa, janela, réplica como fonte) e exigir lag de replicação baixo antes do corte. Porque: copiar pesado derruba a produção que se quer proteger.
20. **DEVERIA** preparar a aplicação para sharding em duas fases quando houver risco: fase lógica (shards lógicos no mesmo servidor, ex.: views ou schemas, com roteamento já ativo e reversível por configuração) e depois fase física (mover dados e trocar tráfego). Porque: separa o risco de reescrever o código do risco de mover dados.
21. **DEVE** isolar o roteamento em uma camada única de acesso a dados ([11-acesso-a-dados-pela-aplicacao](./11-acesso-a-dados-pela-aplicacao.md)); nenhum código de domínio decide shard. Porque: permite trocar estratégia, mapa e topologia sem tocar no domínio.
22. **DEVE** coordenar migrations de esquema por shard com ordem, controle de versão por shard e tolerância a esquemas divergentes temporariamente. Porque: DDL aplicado em parte dos shards deixa o sistema inconsistente.
23. **EVITAR** chave de shard monotônica em estratégia por intervalo. Porque: todas as escritas novas vão para um único shard.
24. **EVITAR** chave de baixa cardinalidade (status, país, tipo). Porque: número máximo de shards úteis fica limitado e surgem blocos indivisíveis.
25. **EVITAR** hash módulo do número de servidores físicos. Porque: adicionar servidor remapeia a maior parte dos dados.
26. **EVITAR** timestamp como chave de distribuição em dados de séries temporais; distribuir por entidade/tenant e particionar por tempo dentro do shard. Porque: intervalos de tempo se espalham por todos os shards e a ingestão se concentra no mais recente.
27. **EVITAR** shardear antes de a pressão ser real e medida, e shardear tabelas que cabem num servidor. Porque: o custo operacional é permanente; apenas as tabelas grandes ou de maior escrita precisam.
28. **EVITAR** reconstruir um banco distribuído na aplicação (consenso, transação distribuída, rebalanceador próprios). Porque: é caro e fácil de errar; se a necessidade for forte, adotar banco distribuído pronto.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Gargalo é leitura (CPU, conexões, relatórios) | Réplicas de leitura, cache, otimização | Considere sharding só se o gargalo for escrita ou volume |
| Gargalo é escrita ou tamanho do dado após índices, cache e hardware maior | Planeje sharding ou banco distribuído | Mantenha servidor único + réplicas |
| Há grupos de tabelas sem relação transacional entre si | Separação vertical (servidor por domínio) antes do horizontal | Vá ao horizontal |
| Uma tabela concentra o volume | Shardear só ela e suas dependentes co-localizadas | Shardear o conjunto do domínio |
| Produto multi-tenant, quase tudo é consultado por tenant | Chave = tenant; shards lógicos fixos; hash do tenant | Escolha a entidade-raiz dominante |
| Não há chave única dominante no modelo | Chaves diferentes por grupo de tabelas co-localizadas (um grupo por entidade-raiz), duplicando dados quando necessário | Reavalie o modelo ou use banco distribuído |
| Consultas por faixa da chave são essenciais | Intervalo, com chave não monotônica (prefixo de entidade + tempo) | Hash |
| Escritas por chave monotônica dominam | Hash (ou prefixo de hash na chave) | Intervalo é aceitável se a carga for baixa |
| Número de servidores muda com frequência | Shards lógicos fixos e muitos + mapa, ou hash consistente com nós virtuais | Hash em faixas fixas |
| Precisa mover tenants individuais ou isolar clientes grandes | Diretório (mapa por tenant) com padrão por hash | Função pura sem diretório |
| Consultas frequentes por atributo que não é a chave | Índice global (lookup) mantido por quem escreve | Aceite scatter-gather se for raro ou barato |
| Precisa de atomicidade entre entidades de shards diferentes | Redesenhe para o mesmo shard; senão saga com compensação e idempotência | Confirmação em duas fases só em casos raros e medidos |
| Precisa de transações fortes globais, junções gerais e crescimento horizontal, e a equipe não quer operar roteamento | Banco SQL distribuído | Sharding na aplicação ou em middleware de roteamento |
| Dado multirregião com exigência de residência/latência por região | Chave com prefixo de região; banco distribuído com posicionamento por região | Sharding por tenant com mapa regional |
| Cargas analíticas sobre todos os shards | Exporte por captura de mudanças para armazenamento analítico ([21-oltp-olap-e-armazenamento-colunar](./21-oltp-olap-e-armazenamento-colunar.md)) | Evite relatórios no OLTP shardeado |
| Modelo é naturalmente chave-valor/documento de alta escala | Considere armazenamento nativo distribuído ([19-escolha-do-modelo-de-dados](./19-escolha-do-modelo-de-dados.md), [20-modelagem-nao-relacional](./20-modelagem-nao-relacional.md)) | Mantenha relacional shardeado |

> Nota (posição minoritária): algumas fontes preferem hash consistente com nós virtuais como mecanismo padrão; a prática dominante em bancos relacionais shardeados é número fixo de shards lógicos com mapa explícito (equivalente à estratégia de partições de tamanho igual do mesmo trabalho que popularizou o anel), porque desacopla particionamento de posicionamento e facilita arquivar, copiar e verificar. Outra divergência: parte da literatura recomenda shardear tardiamente por simplicidade; a experiência de quem migrou sob pressão recomenda começar a preparação cedo, mantendo a ativação tardia.

> Nota (posição minoritária): há quem recuse índices secundários globais e prefira sempre scatter-gather com índice local para manter a escrita simples. Vale quando o número de shards é pequeno; deixa de valer com dezenas de shards e consultas frequentes por outro atributo.

## Checklist

**Ao planejar**

- [ ] Gargalo medido (escrita, volume, conexões) e alternativas sem sharding documentadas como esgotadas.
- [ ] Separação vertical avaliada.
- [ ] Lista das consultas e transações do caminho crítico, com a coluna de cada uma que serviria de chave.
- [ ] Chave escolhida com cardinalidade, frequência, monotonicidade e estabilidade verificadas sobre dados reais.
- [ ] Distribuição dos maiores valores de chave medida (maior tenant cabe em um servidor?).
- [ ] Conjuntos de tabelas co-localizadas definidos; tabelas de referência identificadas.
- [ ] Número de shards lógicos definido e justificado (crescimento, divisores, conexões por consulta distribuída).
- [ ] Desenho do mapa de shards e do roteador, incluindo cache e invalidação.
- [ ] Substituto para cada FK e unicidade global afetada.
- [ ] Política para consultas e transações multi-shard (proibir, medir, saga).
- [ ] Plano de migração online: dupla escrita ou replicação, backfill, verificação, corte, rollback.
- [ ] Plano de migrations de esquema, backup, restauração e observabilidade por shard.
- [ ] Alternativa de banco distribuído comparada em custo, latência e operação.

**Ao revisar**

- [ ] Toda consulta do caminho quente traz a chave de shard.
- [ ] Nenhum código de domínio escolhe shard; só a camada de acesso.
- [ ] Chaves primárias e únicas das tabelas shardeadas contêm a chave de shard.
- [ ] Taxa de consultas multi-shard e scatter-gather é medida e dentro do orçamento.
- [ ] Carga, tamanho e latência por shard estão em painel; alerta para desvio.
- [ ] Resharding foi ensaiado em ambiente de teste com dados reais e rollback.
- [ ] Verificação de cópia independente da lógica de migração.
- [ ] Mapa de shards tem fonte única, é versionado e tem procedimento de falha.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Um shard com CPU ou disco muito acima dos demais, sempre o mesmo | Chave monotônica ou valor quente: hash, prefixo aleatório, isolamento do valor |
| Shard que não pode ser dividido ou movido por tamanho | Baixa cardinalidade ou valor gigante: chave composta mais fina ou isolamento dedicado |
| Quase todas as consultas aparecem em todos os shards | Chave não está nos filtros: reescolher chave ou criar índice global |
| Adicionar um servidor movimenta quase todos os dados | Hash módulo da frota: migrar para shards lógicos fixos + mapa |
| Duplicatas de valores "únicos" entre shards | Unicidade sem a chave de shard: tabela de lookup global ou incluir a chave |
| Linhas órfãs entre shards | FK entre shards inexistente: verificação assíncrona, exclusão em cascata orquestrada |
| Commit parcial após falha numa operação que toca dois shards | Reduzir a operação a um shard ou usar saga idempotente com compensação |
| Tabela de diretório lenta, ou roteadores discordando de onde está o dado | Cache com invalidação por versão; mudança atômica no mapa |
| Ordenação ou paginação global lentas | Paginar por chave dentro de shard; coordenador com merge limitado; índice de leitura dedicado |
| Migração de esquema aplicada em alguns shards | Orquestrador com estado por shard e compatibilidade entre versões |
| Resharding exige janela longa de parada | Replicação contínua + corte curto + reversão; ensaiar |
| Número de conexões explode (consultas × shards) | Pool de proxy, limitar scatter-gather, reduzir shards por servidor |
| Relatórios no banco shardeado travam o OLTP | Exportar por CDC para armazenamento analítico |
| Time operando consenso, 2PC e rebalanceador próprios | Adotar banco distribuído pronto ou middleware de roteamento maduro |

## Exemplo agnóstico

Esquema neutro, multi-tenant, 480 shards lógicos em 8 servidores.

```
-- mapa (pequeno, replicado, versionado)
shard_map(shard_logico int primary key, servidor text, versao int)
-- 480 linhas; shard_logico 0..59 -> srv1, 60..119 -> srv2, ...

-- roteamento (na camada de acesso a dados)
function shard_de(tenant_id):
    return hash64(tenant_id) mod 480          -- função fixa; nunca mod número de servidores

function conectar(tenant_id):
    s = shard_de(tenant_id)
    return pool[ mapa_em_cache[s].servidor ], schema = "s" + pad(s)

-- tabelas co-localizadas: todas levam tenant_id e usam a mesma chave
pedido(tenant_id, pedido_id, cliente_id, total,  primary key (tenant_id, pedido_id))
item_pedido(tenant_id, pedido_id, item_id, qtd,  primary key (tenant_id, pedido_id, item_id))
cliente(tenant_id, cliente_id, nome,              primary key (tenant_id, cliente_id))

-- junção local ao shard: sempre filtra por tenant_id
select p.pedido_id, i.qtd
from pedido p join item_pedido i
  on i.tenant_id = p.tenant_id and i.pedido_id = p.pedido_id
where p.tenant_id = :t and p.cliente_id = :c

-- tabela de referência: cópia idêntica em todos os shards
moeda(codigo primary key, nome)

-- unicidade global (e-mail único) via lookup global, fora dos shards de dados
indice_email(email primary key, tenant_id)
-- escrever indice_email e linha do tenant: primeiro reservar o e-mail; se o insert no shard falhar, liberar (compensação)
```

Mover o shard lógico 17 do srv1 para o srv9 (resharding online, nível de shard lógico):

```
1. criar schema s017 vazio no srv9, mesma versão de esquema
2. iniciar replicação contínua srv1.s017 -> srv9.s017 e copiar o histórico (taxa limitada)
3. comparar por faixas de tenant_id (contagem e checksum) e amostras de leitura sombra
4. quando lag < limite: trocar leituras do shard 17 para srv9; observar
5. corte de escrita, com limite de poucos segundos:
   a. em srv1, negar escrita em s017 aos papéis da aplicação (o papel da replicação continua escrevendo)
      e esperar terminarem as transações já abertas
   b. esperar lag zero; se o limite estourar, devolver a escrita em srv1 e abortar o corte
   c. parar srv1 -> srv9 e iniciar a replicação reversa srv9 -> srv1 a partir desse ponto (rollback)
   d. liberar escrita em srv9.s017 e publicar shard_map(17) = srv9 com versao+1
   -- queda no meio: enquanto o mapa não foi publicado, srv1 ainda é o dono; desfazer d, c e a, e recomeçar
6. srv1.s017 segue negando escrita da aplicação: roteador com mapa defasado recebe "shard movido",
   recarrega o mapa e repete; nenhuma escrita cai na origem
7. após período de segurança e nova verificação, apagar s017 do srv1
```

Isolar um tenant grande: criar entrada de diretório `tenant_shard(tenant_id -> shard_dedicado)` consultada antes da função de hash; o roteador tenta o diretório primeiro e cai no hash se não houver entrada.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 6 (Partitioning) — https://dataintensive.net/ — embasa: página oficial do livro (autor, formato, termos de destaque); a estrutura do capítulo (partição por intervalo e hash, índices secundários local e global, rebalanceamento, roteamento de requisições) é conhecimento geral sobre o livro, não confirmada no texto da página.
- Alex Petrov, *Database Internals*, parte II (Sistemas distribuídos) — https://www.databass.dev/ — embasa: página oficial; confirma o escopo da parte II (falhas, consenso, consistência); não confirma capítulo sobre particionamento.

**Artigos/papers**

- Giuseppe DeCandia et al., *Dynamo: Amazon's Highly Available Key-value Store*, SOSP 2007, seções 4.2 e 6.2 — https://www.read.seas.harvard.edu/~kohler/class/08w-dsi/decandia07dynamo.pdf — embasa: anel de hash consistente, nós virtuais, problemas da atribuição aleatória, estratégias de partição (tokens aleatórios; partições de tamanho igual; Q/S tokens por nó), desacoplamento entre particionamento e posicionamento.
- David Karger et al., *Consistent Hashing and Random Trees*, STOC 1997 — https://www.cs.princeton.edu/courses/archive/fall09/cos518/papers/chash.pdf — embasa: definição de função hash consistente (muda minimamente quando o intervalo de saída muda) e uso contra hot spots.

**Blogs**

- Notion Engineering, *Herding elephants: lessons learned from sharding Postgres at Notion* — https://www.notion.com/blog/sharding-postgres-at-notion — embasa: gatilhos (picos de CPU, vacuum, risco de esgotamento de ID de transação), chave por workspace, 480 shards lógicos em 32 servidores, dupla escrita com audit log, backfill, verificação e leituras sombra, lição de começar cedo.
- Figma Engineering, *How Figma's databases team lived to tell the scale* — https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/ — embasa: partição vertical antes da horizontal, grupos co-localizados, hash da chave contra hot spots, shard lógico (views) antes do físico, limitações (sem transação atômica entre shards, sem FK nem unicidade global, scatter-gather).

**Sites/guias de referência**

- Documentação do Vitess, *Vindexes* — https://vitess.io/docs/reference/features/vindexes/ — embasa: vindex primário e secundário, unicidade, hash funcional vs lookup, roteamento de consultas.
- Documentação do Vitess, *Reshard* — https://vitess.io/docs/reference/vreplication/reshard/ — embasa: fluxo de resharding online (criar, copiar, verificar, trocar tráfego, replicação reversa, concluir), origem somente leitura durante o corte de escrita, erro se o prazo estourar e cuidados.
- Documentação do MongoDB, *Shard Keys* — https://www.mongodb.com/docs/manual/core/sharding-shard-key/ — embasa: hashed vs ranged, cardinalidade, frequência, monotonicidade, chunks indivisíveis, consulta direcionada vs scatter-gather, refinar e refazer chave.
- Documentação do Citus, *Choosing a distribution column* — https://docs.citusdata.com/en/stable/sharding/data_modeling.html — embasa: co-localização, tabelas de referência, multi-tenant vs analítico, séries temporais.
- Documentação do Citus, *Cluster management* — https://docs.citusdata.com/en/stable/admin_guide/cluster_management.html — embasa: rebalanceamento com replicação lógica, isolamento de tenant, contagem de shards, limite de conexões.
- Documentação do CockroachDB, *Architecture overview* — https://docs.cockroachlabs.com/docs/stable/architecture/overview — embasa: SQL distribuído (faixas, divisão automática, replicação por consenso, transações distribuídas, camadas).
