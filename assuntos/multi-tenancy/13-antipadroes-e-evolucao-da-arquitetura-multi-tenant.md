---
assunto: multi-tenancy
topico: antipadroes-e-evolucao-da-arquitetura-multi-tenant
resumo: "Erros recorrentes de multi-tenancy, caminhos para converter um sistema de tenant único em multi-tenant, sinais de que o modelo de tenancy deve mudar e lista de prontidão para produção."
quando_ler: "ao revisar uma arquitetura multi-tenant antes de produção, ao converter um sistema de cliente único em multi-tenant, ao consolidar instâncias dedicadas ou ao decidir mudar o modelo de tenancy"
relacionados: [multi-tenancy/01-fundamentos-e-modelos-de-tenancy, multi-tenancy/02-modelos-de-isolamento-de-dados, multi-tenancy/03-resolucao-e-propagacao-do-contexto-de-tenant, multi-tenancy/04-garantia-de-isolamento-e-prevencao-de-vazamento, multi-tenancy/05-noisy-neighbor, multi-tenancy/06-quotas-por-tenant, multi-tenancy/07-posicionamento-e-roteamento-de-tenants, multi-tenancy/08-ciclo-de-vida-do-tenant, multi-tenancy/09-evolucao-de-schema-e-versoes-entre-tenants, multi-tenancy/10-configuracao-e-personalizacao-por-tenant, multi-tenancy/11-observabilidade-e-medicao-por-tenant, multi-tenancy/12-criptografia-e-conformidade-por-tenant]
---
# Antipadrões e evolução de uma arquitetura multi-tenant

## Conceitos

**Antipadrão de multi-tenancy** é uma decisão que parece barata no início e cobra o preço quando o número de tenants cresce, quando um tenant se torna atípico ou no primeiro incidente de isolamento. Quase todos têm a mesma raiz: o tenant tratado como detalhe de implementação (um filtro, um valor de configuração, uma cópia de ambiente) em vez de dimensão de primeira classe do sistema.

**Tenant de primeira classe** significa que o identificador do tenant existe em todos os dados, em todo contexto de requisição, em toda unidade de trabalho assíncrona, em toda métrica, em todo log e em toda operação administrativa. Os tópicos [03](./03-resolucao-e-propagacao-do-contexto-de-tenant.md) e [04](./04-garantia-de-isolamento-e-prevencao-de-vazamento.md) tratam do mecanismo. Este tópico trata do que acontece quando isso falta e de como chegar lá a partir de um sistema que não nasceu assim.

**Evolução de tenancy** é a mudança do modelo de implantação ou de isolamento ao longo da vida do produto. O número de tenants, o perfil do maior tenant, as exigências de conformidade e o preço cobrado mudam. O modelo inicial deixa de servir. A arquitetura deve tornar essa mudança uma operação planejada (mover tenants entre implantações, tiers e modelos), não uma reescrita. Ver [01](./01-fundamentos-e-modelos-de-tenancy.md) e [07](./07-posicionamento-e-roteamento-de-tenants.md).

**Instância dedicada por cliente não é, por si só, multi-tenancy.** Se cada cliente roda numa cópia própria com código, configuração e processo de implantação que divergem, o que existe é um produto instalado muitas vezes. Instâncias dedicadas só contam como modelo de tenancy legítimo (silo) quando saem do mesmo código-base, dos mesmos artefatos e de uma automação única, e quando há um plano de controle que as conhece. A distinção entre tenant lógico e implantação física é central: um tenant pertence a uma implantação, e uma implantação pode abrigar um ou muitos tenants.

**Ponto de vista dominante nas fontes**: a migração para multi-tenant é decisão de negócio antes de ser técnica (segmentos, tiers, preço, experiência de serviço) e começa pelos serviços compartilhados ao redor da aplicação (identidade, onboarding, métricas, cobrança, operação ciente de tenant), mesmo que a aplicação ainda rode em silo por tenant. Conversão que começa só pela otimização de custo da aplicação costuma errar o alvo.

## Regras

### Antipadrões de projeto

1. **DEVE** introduzir o identificador de tenant desde o primeiro esquema e o primeiro contexto de requisição, mesmo que só exista um cliente. Porque: acrescentar tenant depois exige tocar todas as tabelas, consultas, caches, filas, arquivos, índices e relatórios, e cada omissão vira vazamento ou falha de isolamento.
2. **DEVE** tornar o filtro de tenant automático e centralizado (camada de acesso a dados, política no banco, repositório com escopo obrigatório), e a ausência de contexto de tenant DEVE falhar fechado. Porque: filtro escrito à mão em cada consulta falha na primeira consulta nova, no primeiro relatório ad hoc e no primeiro script de manutenção.
3. **DEVE** testar o isolamento continuamente (testes que tentam ler e escrever dados de outro tenant em cada endpoint, job e consulta). Porque: o vazamento por filtro esquecido não aparece em teste funcional de tenant único.
4. **DEVE** manter um único código-base e um único processo de implantação para todos os tenants, inclusive os dedicados. Porque: ramificação por cliente multiplica o custo de correção, teste e atualização por N e torna impossível manter todos na mesma versão.
5. **DEVE** expressar diferenças entre tenants como configuração, direitos (entitlements), extensões em pontos definidos ou perfis por tier, nunca como `if tenant == "x"` no código. Porque: condicional por cliente no código é fork disfarçado e acumula-se sem dono. Ver [10](./10-configuracao-e-personalizacao-por-tenant.md).
6. **NÃO DEVE** tratar instância dedicada por cliente como "já é multi-tenant". Porque: sem plano de controle, automação e código único, o custo operacional cresce linearmente com o número de clientes e as atualizações viram projetos por cliente.
7. **DEVE** prever o tenant gigante: medir a distribuição de tamanho por tenant, definir o que acontece quando um tenant ultrapassa o limite do recurso compartilhado (mover para implantação própria, particionar dentro do tenant, aplicar tier) e ter a ferramenta de movimentação pronta antes do primeiro caso. Porque: o tenant atípico aparece depois que o modelo está cristalizado, e mover sem ferramenta é migração manual com o cliente mais importante. Ver [05](./05-noisy-neighbor.md), [06](./06-quotas-por-tenant.md) e [07](./07-posicionamento-e-roteamento-de-tenants.md).
8. **DEVE** escopar por tenant (par tenant + valor) a unicidade dos dados de negócio, como nome de recurso, slug, número de documento e e-mail de contato num cadastro, e NÃO DEVE devolver mensagens que revelem a existência de um valor em outro tenant. Porque: unicidade global faz o sistema responder "já existe" para um valor que pertence a outro cliente, vazando existência, e impede dois clientes de usarem o mesmo nome legítimo. O identificador de login é outro caso: pertence à conta da pessoa, que pode estar em vários tenants, e segue [modelagem de contas e identidades](../identidade-e-acesso/02-modelagem-de-contas-e-identidades.md).
9. **DEVE**, quando o identificador precisa ser global (conta de login, domínio personalizado), resolver a colisão sem revelar quem possui o valor: resposta igual exista ou não o valor, e prova de posse por canal fora de banda. **EVITAR** unicidade global nos demais casos. Porque: o requisito técnico justifica a unicidade, não a revelação.
10. **DEVE** construir ferramentas por tenant desde cedo: consultar, suspender, exportar, restaurar, apagar, mover, reprocessar e inspecionar um tenant sem tocar nos outros. Porque: a ausência dessas ferramentas transforma cada pedido de cliente (restaurar dados, excluir conta, investigar lentidão) em intervenção manual de risco sobre dados compartilhados. Ver [08](./08-ciclo-de-vida-do-tenant.md).
11. **DEVE** propagar o tenant para todo trabalho fora da requisição (filas, jobs agendados, cache, arquivos, buscas, notificações). Porque: o contexto some na fronteira assíncrona e o job processa sem escopo ou com o escopo do último tenant.
12. **DEVE** incluir o tenant em métricas, logs e rastros desde o início, com cardinalidade controlada. Porque: sem isso o noisy neighbor, o custo por tenant e a investigação de incidente ficam cegos. Ver [11](./11-observabilidade-e-medicao-por-tenant.md).
13. **EVITAR** isolamento por tabela por tenant dentro de um mesmo banco e coluna extra para um único tenant. Porque: o primeiro não escala em número de tenants e torna consulta, gestão e atualização cada vez mais difíceis; o segundo cria divergência de esquema por cliente. Para dados customizados, use tabela de extensão ou campos genéricos modelados uma vez. Ver [02](./02-modelos-de-isolamento-de-dados.md) e [09](./09-evolucao-de-schema-e-versoes-entre-tenants.md).
14. **DEVE** automatizar implantação, provisionamento e mudanças de esquema, e registrar a versão de esquema por tenant ou por unidade de dados quando houver mais de uma. Porque: processo manual deixa o ambiente em estado inconsistente e um erro de implantação num ambiente compartilhado derruba todos os tenants.
15. **EVITAR** acoplar a aplicação a uma única versão de esquema. Porque: em frota grande os tenants são atualizados em momentos diferentes. A versão nova deve conviver com ao menos uma versão anterior, e mudanças destrutivas devem ser divididas em várias versões.

### Conversão de tenant único para multi-tenant

16. **DEVE** definir primeiro o que é um tenant (cliente, divisão, ambiente, consumidor, grupo) e a cardinalidade entre tenant, usuário e implantação. Porque: a definição errada propaga-se para chaves, autorização, cobrança e contratos, e é cara de reverter.
17. **DEVE** conduzir a conversão em fases pequenas, cada uma entregável e reversível: (a) serviços compartilhados e plano de controle; (b) contexto de tenant na entrada e na propagação; (c) coluna de tenant nos dados, inicialmente preenchida com um valor único; (d) imposição do escopo e do isolamento; (e) consolidação de instâncias; (f) remoção do caminho antigo. Porque: a conversão em um só passo mistura mudança de dados, de código e de implantação sem ponto de retorno.
18. **DEVE** preencher retroativamente o identificador de tenant em etapas: adicionar a coluna como opcional, gravar o tenant em toda escrita nova, preencher o histórico em lotes limitados e verificáveis, validar que nenhuma linha ficou sem tenant e só então tornar a coluna obrigatória e incluí-la nas chaves e índices. Porque: a coluna obrigatória aplicada de uma vez bloqueia tabelas grandes e esconde linhas órfãs. A técnica de preenchimento e de migração está em [banco-de-dados](../banco-de-dados/15-migrations-de-schema.md).
19. **DEVE** derivar o tenant de linhas relacionadas quando a tabela não tem dono direto (por exemplo, linha filha herda o tenant da linha pai) e conferir que pai e filha pertencem ao mesmo tenant por chave composta. Porque: referências cruzando tenants são vazamento potencial e erro silencioso de integridade. Ver [banco-de-dados](../banco-de-dados/04-chaves-e-integridade-referencial.md).
20. **DEVE** reavaliar chaves primárias e estrangeiras, índices únicos, sequências, numeração por documento e chaves de cache para incluir o tenant. Porque: a unicidade e a ordenação que valiam para um cliente passam a colidir ou a vazar entre clientes.
21. **DEVE** auditar tudo que guarda estado fora do banco principal (arquivos, índices de busca, caches, filas, segredos, agendamentos, configuração, webhooks) e dar a cada um chave ou espaço de nomes por tenant. Porque: a conversão costuma cobrir o banco e esquecer o resto, onde o vazamento é mais silencioso.
22. **DEVE** mapear identidade para tenant antes de migrar dados: um usuário pertence a um ou a vários tenants, o tenant é conhecido na autenticação e o contexto é imposto na borda. Ver [03](./03-resolucao-e-propagacao-do-contexto-de-tenant.md).
23. **DEVE** manter os clientes existentes funcionando durante a conversão, apresentando o serviço compartilhado (identidade, onboarding, métricas) na frente de uma aplicação que ainda pode rodar em silo. Porque: isso entrega valor e feedback cedo e separa a modernização do negócio da modernização da aplicação.
24. **DEVE** comparar resultados antes e depois da consolidação (contagens, somas de controle, amostras funcionais) por tenant, e manter a instância antiga até o fim de uma janela de retorno. Antes da troca, voltar é descongelar a antiga e apagar a cópia; depois da primeira escrita no destino, só há volta sem perda com replicação reversa ([07](./07-posicionamento-e-roteamento-de-tenants.md)), ou a perda é declarada e aceita antes. Porque: a consolidação é a etapa em que dados de clientes se misturam fisicamente; o erro precisa ser detectável e reversível.
25. **EVITAR** reescrita completa como estratégia padrão. Porque: a conversão incremental com a mesma aplicação em silo é viável e preserva o negócio; reescrever só se justifica quando o acoplamento ao tenant único é estrutural. Para o método geral de migração de legado, ver [integracao-e-legado](../integracao-e-legado/).

### Consolidação de instâncias dedicadas

26. **DEVE** unificar primeiro versão, esquema e configuração das instâncias (levar todas ao mesmo código e ao mesmo esquema) e só depois mover dados. Porque: instâncias divergentes carregam forks de dados e de comportamento que a consolidação precisa resolver antes, não durante.
27. **DEVE** inventariar as diferenças por cliente (campos, regras, integrações, relatórios) e classificá-las em: vira configuração, vira extensão, vira recurso de produto, ou é descartada com acordo do cliente. Porque: sem esse inventário, a consolidação ou perde comportamento ou reproduz o código ramificado dentro do ambiente compartilhado.
28. **DEVE** migrar por ondas de tenants (piloto pequeno, depois grupos), com ferramenta de mover tenant repetível, verificação e retorno. Porque: a primeira onda revela as diferenças que o inventário não viu.
29. **DEVE** reconciliar identificadores no destino: colisão de chaves, de números sequenciais, de nomes únicos e de referências entre registros, remapeando por tenant. Porque: duas instâncias independentes têm chaves que se repetem.
30. **DEVE** preservar para clientes que exigem isolamento forte o modelo dedicado, como implantação do mesmo código e da mesma automação, não como exceção manual. Porque: a consolidação total ignora exigências de conformidade, residência de dados e desempenho de alguns tenants. Ver [12](./12-criptografia-e-conformidade-por-tenant.md).

### Evolução do modelo de tenancy

31. **DEVE** manter o tenant lógico separado da implantação física, com um catálogo de tenants (tenant → implantação → recursos) e roteamento consultando o catálogo. Porque: mover um tenant entre implantações, tiers ou regiões depende desse mapeamento, e sem ele a mudança de modelo exige alterar o código.
32. **DEVE** definir sinais mensuráveis de mudança de modelo (ver Decisões) e revisá-los periodicamente. Porque: o modelo certo para 10 tenants raramente é o certo para 10.000, nem para um tenant que cresce 100 vezes.
33. **DEVERIA** projetar o código-base para suportar mais de um modelo ao mesmo tempo (compartilhado para a maioria, dedicado para poucos, regional para alguns). Porque: o modelo híbrido é o destino mais comum e custa pouco se previsto desde cedo.
34. **DEVE** limitar o número de modelos suportados. Porque: cada modelo adicional multiplica engenharia, teste, liberação, suporte e documentação.
35. **DEVE** tratar a movimentação de tenant como funcionalidade de produto com ferramenta, verificação, janela de manutenção definida e retorno. Porque: é a operação que viabiliza todas as outras evoluções. Ver [07](./07-posicionamento-e-roteamento-de-tenants.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O sistema é novo e tem um cliente | Inclua tenant no esquema, no contexto e na observabilidade agora; implante em modelo simples | Planeje a conversão incremental (regra 17) |
| Cada cliente tem a própria cópia, com código ou configuração divergente | Unifique código, esquema e implantação primeiro; depois decida entre manter dedicado (silo automatizado) ou consolidar | Se já há código único e automação, trate o dedicado como modelo legítimo e passe ao plano de controle |
| Um tenant passa a dominar carga, volume ou latência no compartilhado | Aplique cota e limitação; se persistir, mova-o para implantação própria ou partição própria | Mantenha compartilhado e monitore |
| Tenants novos exigem residência, chaves próprias ou isolamento contratual | Ofereça tier dedicado ou regional do mesmo código | Mantenha no compartilhado |
| O número de tenants no compartilhado se aproxima do limite do recurso (conexões, tamanho, throughput, quantidade de objetos) | Particione por grupo de tenants (shards ou stamps) com catálogo e roteamento | Aumente o recurso apenas enquanto o custo for linear |
| O custo por tenant no dedicado supera a receita ou a equipe não acompanha o número de implantações | Consolide em compartilhado os tenants sem exigência de isolamento | Mantenha dedicado onde a exigência é contratual e cobre o custo |
| Um ambiente compartilhado atende a poucos tenants grandes com perfil muito diferente | Avalie dedicado ou partição por tenant | Mantenha compartilhado com cotas |
| O ambiente compartilhado já tem dezenas de tenants e a atualização gera incidentes em todos | Introduza anéis de implantação, sinalizadores de recurso e agrupamento de tenants por risco | Mantenha implantação única |
| Cliente pede customização que exige código próprio | Ofereça configuração, extensão em ponto definido ou recurso de produto com direito por tier | Recuse, ou cobre e implemente como recurso geral |
| A lista de tenants é pequena (cerca de uma dezena) e estável | Trate o tenant como configuração da implantação | Acima disso, trate o tenant como dado com plano de controle e onboarding automatizado |
| Há muitos tenants com ciclo de vida frequente (entrada, saída, upgrade) | Construa plano de controle com fluxo assíncrono e catálogo | Fluxo manual documentado é aceitável só enquanto o volume for baixo |

> Nota (posição minoritária): parte das fontes de arquitetura de software como serviço recomenda começar sempre pelo isolamento mais forte (silo) e consolidar depois, porque reduz o risco de vazamento no início. A posição dominante, adotada aqui, é decidir pelo negócio (segmentos, preço, conformidade) e pelo número esperado de tenants, mantendo tenant como dimensão de primeira classe em qualquer modelo para que a mudança seja possível. Outra divergência: parte da literatura acadêmica sobre reengenharia trata a multi-tenancy compartilhada de ponta a ponta como o objetivo; a prática dominante em guias de plataforma trata o híbrido como destino normal.

> Nota (posição minoritária sobre politica no banco): parte dos guias avisa que a imposição do isolamento por política no banco é complexa de projetar, testar e manter, e que muitas soluções não a usam. A posição adotada é que a imposição deve existir em pelo menos uma camada central e independente do código de cada consulta; a escolha da camada (aplicação ou banco) é do projeto. Ver [04](./04-garantia-de-isolamento-e-prevencao-de-vazamento.md).

## Checklist

**Ao planejar**

- [ ] O tenant está definido (quem é, cardinalidade com usuário e implantação) e o catálogo de tenants existe.
- [ ] Todo dado, evento, arquivo, cache e segredo tem tenant em sua chave ou espaço de nomes.
- [ ] O filtro de tenant é imposto de forma centralizada e falha fechado sem contexto.
- [ ] Unicidades de dados de negócio são escopadas por tenant; identificador de login é da conta; erros não revelam existência em outro tenant.
- [ ] Existe plano para o tenant gigante (limite, ferramenta de mover, tier).
- [ ] Diferenças entre tenants são configuração, direito ou extensão; não há ramificação de código por cliente.
- [ ] Há um único código-base e uma única automação de implantação, inclusive para dedicados.
- [ ] Ferramentas por tenant planejadas: consultar, suspender, exportar, restaurar, apagar, mover.
- [ ] Na conversão: fases, ordem (serviços compartilhados, contexto, coluna, imposição, consolidação) e critério de retorno definidos.
- [ ] Na consolidação: inventário de diferenças por cliente, ondas e reconciliação de chaves planejados.
- [ ] Sinais de mudança de modelo definidos, com dono e periodicidade de revisão.

**Ao revisar**

- [ ] Nenhuma consulta, job ou script de manutenção roda sem escopo de tenant.
- [ ] Testes de isolamento tentam acessar dados de outro tenant em cada ponto de entrada e passam.
- [ ] Contexto de tenant atravessa filas, jobs, cache e armazenamento de arquivos.
- [ ] Métricas, logs e rastros têm tenant; é possível ver consumo e erros por tenant.
- [ ] Cotas e limitação por tenant existem e foram testadas com carga de um tenant ruidoso.
- [ ] Implantação e mudanças de esquema são automatizadas; a versão de esquema por tenant é conhecida.
- [ ] Onboarding e encerramento (exportação, apagamento, retenção) são automatizados e testados.
- [ ] Restaurar um tenant isoladamente foi ensaiado.
- [ ] Acesso de suporte ao ambiente do tenant é explícito, de menor privilégio, com prazo e auditável.
- [ ] Requisitos de conformidade, residência e chaves por tenant estão atendidos ou têm tier definido.
- [ ] Nomes de domínio e subdomínios por tenant são gerenciados e removidos no encerramento (sem registro pendente aproveitável por terceiros).
- [ ] Testes de escala foram feitos variando o número de tenants, não só o volume total.
- [ ] Objetivos de nível de serviço por tier estão definidos e medidos por tenant.
- [ ] Plano de comunicação por tenant existe (quem está em qual implantação, quem é afetado).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tabelas sem coluna de tenant; "só temos um cliente" | Introduzir tenant no esquema agora; seguir a conversão em fases (regras 17 e 18) |
| Consultas com `WHERE tenant_id = ?` escrito à mão em cada repositório; relatório novo esquece o filtro | Escopo automático na camada de acesso; política de isolamento central; teste de varredura de consultas sem escopo |
| Contexto de tenant guardado em variável global ou de módulo; job processa com o tenant de outra requisição | Contexto explícito por unidade de trabalho; propagar em mensagens e jobs; falhar sem contexto |
| `if cliente == "x"` espalhado; ramos de código por cliente | Substituir por configuração, direito ou extensão; apagar o ramo depois da migração |
| Um repositório ou ambiente por cliente "porque é mais fácil de customizar" | Código único com implantação automatizada; customização por configuração ou extensão |
| "Multi-tenant" que é uma instância por cliente sem plano de controle nem automação | Construir plano de controle, catálogo de tenants e implantação única; ou assumir que é produto instalado e precificar assim |
| Um tenant representa a maior parte do volume e degrada os demais; mover é manual e demora dias | Ferramenta de movimentação, cotas por tenant, tier dedicado |
| Cadastro recusa um valor com "já existe" que pertence a outro tenant | Unicidade por tenant; mensagem sem revelar existência |
| Contagem de tenants cresce e o esquema ganha colunas ou tabelas por cliente | Modelar extensão genérica uma vez; proibir alteração de esquema por tenant |
| Alterações de esquema aplicadas à mão; ninguém sabe a versão de cada banco | Pipeline automatizado e registro de versão por tenant |
| Suporte entra na base compartilhada com acesso irrestrito para "resolver rápido" | Acesso de suporte com escopo de tenant, prazo e auditoria; ferramentas por tenant |
| Métricas e logs agregados; ninguém sabe qual tenant causou o pico | Tenant em toda telemetria; painel e alerta por tenant |
| Encerramento de cliente exige script manual; dados residuais ficam em cache, busca e arquivos | Fluxo de encerramento automatizado com inventário de todos os armazenamentos |
| Domínio ou subdomínio do cliente continua apontando para recurso liberado | Remover registros no encerramento; verificar propriedade do domínio na criação |
| Cobrança calculada por ferramenta de monitoramento em tempo real, ou por precisão desnecessária | Medir consumo por tenant com granularidade suficiente para custo e preço, sem tratar monitoramento como faturamento |
| Migração para multi-tenant começa pela otimização de infraestrutura sem definir segmentos, tiers e preço | Começar pela estratégia de negócio e pelos serviços compartilhados |
| Cada onda de consolidação descobre diferenças novas entre clientes | Inventariar diferenças antes; pilotar com um tenant pequeno |

## Exemplo agnóstico

Conversão incremental de um sistema de tenant único (esquema neutro).

```text
-- Fase 0: tenant como dimensão
tenants(id, nome, estado, implantacao_id, tier)            -- catálogo
implantacoes(id, regiao, modelo)                            -- 'compartilhada' | 'dedicada'

-- Fase 1: coluna opcional, valor único para o histórico
ALTER TABLE pedidos ADD COLUMN tenant_id NULL;
-- toda escrita nova já grava o tenant do contexto da requisição

-- Fase 2: preenchimento retroativo em lotes
repita:
    UPDATE pedidos SET tenant_id = :tenant_inicial
     WHERE tenant_id IS NULL  LIMITE 5000;
    registrar progresso;  esperar se a carga do banco estiver alta
até que SELECT COUNT(*) FROM pedidos WHERE tenant_id IS NULL = 0

-- Fase 3: imposição
ALTER TABLE pedidos ALTER COLUMN tenant_id SET NOT NULL;
UNIQUE (tenant_id, numero);                                 -- unicidade por tenant
FOREIGN KEY (tenant_id, cliente_id) REFERENCES clientes (tenant_id, id);
-- índices principais passam a começar por tenant_id

-- Camada de acesso: escopo obrigatório
funcao consultar(tabela, predicado):
    t = contexto_atual().tenant
    se t é nulo: erro("sem contexto de tenant")             -- falha fechado
    retorna executar(tabela, (predicado) E tenant_id = t)   -- parênteses: um OU no predicado não escapa do filtro

-- Mensagens assíncronas carregam o tenant
publicar(fila, {tenant: t, corpo: ...})                      -- t do contexto; nulo: erro
consumir(msg):                                              -- canal autenticado: só produtores internos publicam
    se msg.tenant é nulo ou não existe no catálogo: enviar à fila de erro; retornar
    se o estado do tenant não permite jobs: adiar ou descartar conforme a matriz do tópico 08; retornar
    tentar:   definir_contexto(msg.tenant); processar(msg.corpo)     -- idempotente: a entrega pode repetir
    ao final: limpar_contexto()                             -- inclusive em erro

-- Fase 4: consolidação por ondas
migracao(instancia_antiga PK, tenant_id, estado)            -- congelada | copiando | verificado | trocado | concluido | abortado
mapa_chave(tenant_id, tabela, chave_antiga, chave_nova)     -- PK nos três primeiros: repetir reusa a mesma chave

para cada onda em [piloto, grupo_a, grupo_b]:
    para cada instancia_antiga na onda, exceto as já em 'concluido':
        m = obter_ou_criar(migracao, instancia_antiga)      -- tenant_id gerado uma só vez
        se m.estado != 'trocado': tentar:                   -- caiu depois da troca: segue direto para o fim
            congelar_escritas(instancia_antiga); m.estado = 'copiando'
            para cada tabela, dos pais para os filhos, em lotes:
                nova = mapa_chave.obter_ou_criar(m.tenant_id, tabela, chave_antiga)
                inserir na compartilhada com (tenant_id, nova), referências traduzidas pelo mapa;
                    se já existe: ignorar                   -- retomada não duplica
            verificar(contagens, somas_de_controle, amostra_funcional); m.estado = 'verificado'
        se falhar:                                          -- cliente volta a operar onde estava
            apagar da compartilhada as linhas de m.tenant_id; m.estado = 'abortado'
            descongelar_escritas(instancia_antiga); parar a onda
        se m.estado == 'verificado':
            em uma transação: tenants.implantacao_id = compartilhada; m.estado = 'trocado'
        iniciar replicação reversa para a antiga, ou registrar a perda aceita em caso de volta
        liberar roteamento; m.estado = 'concluido'
        manter instancia_antiga somente leitura até o fim da janela de retorno
    observar a onda antes de iniciar a próxima

-- Voltar depois de 'trocado': congelar o destino, confirmar que a antiga alcançou, trocar o catálogo, liberar.
-- Sem replicação reversa, as escritas feitas no destino se perdem.

-- Sinais de revisão do modelo (avaliar a cada trimestre)
alerta se: maior tenant > X% da carga da implantação
alerta se: tenants por implantação > 80% do limite do recurso
alerta se: custo por tenant dedicado > receita do tenant
alerta se: incidentes de implantação afetando todos > N por trimestre
```

## Referências

**Livros**

- Tod Golding, *Building Multi-Tenant SaaS Architectures: Principles, Practices, and Patterns Using AWS* (O'Reilly, 2024), capítulos sobre fundamentos, gestão de tenants, autenticação e roteamento, isolamento, implantação e operações — https://www.oreilly.com/library/view/building-multi-tenant-saas/9781098140632/ (não aberto: citado por conhecimento consolidado; a página da editora respondeu 403, e só os títulos de capítulo foram vistos em resultados de busca) — embasa: o tenant como dimensão de primeira classe, o plano de controle e as ferramentas por tenant (confirmado por Azure Architecture Center e AWS SaaS Architecture Fundamentals, abaixo).

**Artigos/papers**

- Cor-Paul Bezemer e Andy Zaidman, *Multi-Tenant SaaS Applications: Maintenance Dream or Nightmare?* (IWPSE-EVOL 2010) e relatório técnico relacionado sobre reengenharia de aplicação de tenant único em multi-tenant — https://repository.tudelft.nl/record/uuid:d2e87722-f370-4a38-8d8c-adf686a12bf5 (abertos apenas o resumo e os metadados; texto completo não acessado) — embasa: multi-tenancy compartilhada reduz custo de implantação e manutenção quando bem implementada, e a conversão de aplicação de tenant único exige abordagem de reengenharia conceitual.

**Blogs**

- Nenhum blog aberto com sucesso. A tentativa de abrir o AWS Partner Network Blog (migração para SaaS com abordagem minimamente invasiva) e o AWS Architecture Blog (portabilidade de tenants entre tiers) retornou apenas navegação do site, sem o corpo dos artigos.

**Sites/guias de referência**

- Microsoft, Azure Architecture Center, *Multitenancy checklist* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/checklist — embasa: a lista de prontidão (considerações de negócio, confiabilidade, segurança, custo, operação e desempenho; suporte de acesso mínimo e com prazo; mapeamento de requisição a tenant; teste contínuo de isolamento; automação do ciclo de vida do tenant).
- Microsoft, Azure Architecture Center, *Noisy Neighbor antipattern* — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/noisy-neighbor/noisy-neighbor — embasa: sinais de contenção, governança de recursos, medição por tenant e remanejamento de tenants entre implantações.
- Microsoft, Azure Architecture Center, *Tenancy models for a multitenant solution* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/tenancy-models — embasa: definição de tenant, separação entre tenant lógico e implantação, modelos vertical e horizontalmente particionados, custos de suportar vários modelos e preservar a identidade lógica do tenant ao mudar de modelo.
- Microsoft, Azure Architecture Center, *Architectural approaches for deployment and configuration of multitenant solutions* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/approaches/deployment-configuration — embasa: antipadrões de implantação manual e de ramificação por tenant, lista de tenants como configuração ou como dado, limite prático de cerca de dez tenants para o primeiro modelo.
- Microsoft, Azure Architecture Center, *Architectural approaches for storage and data in multitenant solutions* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/approaches/storage-data — embasa: antipadrões de dados (tabela por tenant, coluna por tenant, mudança manual de esquema, dependência de uma versão única de esquema) e a ressalva sobre a complexidade da segurança por linha.
- Amazon Web Services, *SaaS Architecture Fundamentals*, seção *SaaS migration* — https://docs.aws.amazon.com/whitepapers/latest/saas-architecture-fundamentals/saas-migration.html — embasa: migração guiada pelo negócio antes da técnica, serviços compartilhados (identidade, onboarding, métricas, cobrança) na frente da aplicação mesmo em silo, evolução posterior da aplicação.
- Amazon Web Services, *SaaS Lens* do Well-Architected Framework — https://docs.aws.amazon.com/wellarchitected/latest/saas-lens/saas-lens.html — embasa: uso de lente de revisão por pilar como método de avaliação de prontidão (abertos apenas a introdução e a disponibilidade da lente).
