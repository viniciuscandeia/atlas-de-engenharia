---
assunto: multi-tenancy
topico: quotas-por-tenant
resumo: "Quota como contrato de consumo por tenant: tipos de limite, definição por plano com sobrescrita, medição distribuída, onde aplicar, comportamento ao exceder e falha do medidor."
quando_ler: "ao definir o que cada tenant pode consumir, ao projetar o medidor de uso ou a verificação de limite no caminho da requisição, ou ao tratar um tenant que excedeu seu limite"
relacionados: [multi-tenancy/01-fundamentos-e-modelos-de-tenancy, multi-tenancy/04-garantia-de-isolamento-e-prevencao-de-vazamento, multi-tenancy/05-noisy-neighbor, multi-tenancy/10-configuracao-e-personalizacao-por-tenant, multi-tenancy/11-observabilidade-e-medicao-por-tenant, multi-tenancy/13-antipadroes-e-evolucao-da-arquitetura-multi-tenant, apis-e-contratos, resiliencia-e-tolerancia-a-falhas, custo-e-eficiencia, componentes-comuns-de-produto, identidade-e-acesso]
---
# Quotas e limites por tenant

## Conceitos

**Quota** é o valor máximo de um recurso ou ação que um tenant pode consumir, definido por contrato (plano, acordo, política) e conhecido do tenant. É um atributo do produto: pode ser vendida, documentada, consultada e negociada.

**Rate limiting de proteção** é outra coisa: um mecanismo do sistema para sobreviver a sobrecarga, ajustado à capacidade real e invisível no contrato. As duas coisas compartilham a mecânica de contar e rejeitar, mas divergem em dono, motivo e previsibilidade:

| Aspecto | Quota (contrato) | Proteção (sistema) |
|---|---|---|
| Origem do valor | Plano, negociação, política comercial | Capacidade medida e SLO |
| Quem vê | O tenant (documentado, consultável) | Só a operação |
| Estabilidade | Estável, muda por decisão comercial | Dinâmica, pode ser adaptativa |
| Soma dos limites | Pode superar a capacidade (sobrevenda controlada) | Deve caber na capacidade |
| Resposta ao exceder | Definida por tipo de quota | Rejeitar ou degradar o que for menos valioso |

Contrato da API (cabeçalhos, códigos) está em [apis-e-contratos](../apis-e-contratos/). Algoritmos de limitação e proteção contra sobrecarga estão em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/). A contenção de recursos compartilhados está em [05-noisy-neighbor](./05-noisy-neighbor.md). Este tópico trata do modelo de quota por tenant.

### Tipos de limite

| Tipo | O que limita | Exemplo de dimensão | Natureza do contador |
|---|---|---|---|
| Taxa | Operações por intervalo curto | requisições/s, mensagens/min | Janela deslizante ou balde de fichas; estado efêmero |
| Concorrência | Operações em andamento ao mesmo tempo | consultas simultâneas, jobs ativos | Semáforo com liberação garantida (lease com expiração) |
| Volume acumulado | Estoque que cresce e encolhe | armazenamento, registros, usuários, itens, projetos | Gauge: sobe e desce; deve reconciliar com a fonte da verdade |
| Orçamento por período | Consumo somado em ciclo | chamadas/mês, minutos de processamento/mês, tokens/mês | Contador monotônico zerado no início do ciclo |

Regra de escolha: o tipo de limite deve cair na dimensão que **satura primeiro** ou que **custa dinheiro**. Limitar requisições/s não protege um sistema cujo gargalo é concorrência em um ponto de fan-out; limitar volume não protege contra rajada de CPU.

### Rígido, flexível e rajada

- **Limite rígido**: nunca ultrapassado, mesmo com capacidade ociosa. Serve a custo controlado, contrato fixo e dimensões em que excesso causa dano (usuários licenciados, armazenamento provisionado).
- **Limite flexível**: ultrapassável enquanto houver capacidade sobrando; o tráfego dentro da quota tem prioridade sobre o excedente, e o excedente é cortado primeiro quando outro tenant precisa da capacidade. O empréstimo deve ser quase invisível ao tomador e devolvido instantaneamente ao dono.
- **Rajada (burst)**: tolerância de curta duração acima da taxa sustentada. Modela-se com balde de fichas (capacidade = rajada, reposição = taxa sustentada) ou compondo dois baldes (baixa taxa/alta rajada + alta taxa/baixa rajada) para limitar o pico da rajada.
- **Aviso antecipado**: limiares (por exemplo 80% e 100%) disparam notificação ao tenant antes do bloqueio. Quota que bloqueia sem aviso vira incidente de suporte.
- **Tolerância**: faixa acima do limite (por exemplo 5 a 10%) em que o sistema avisa mas não bloqueia, para evitar corte por oscilação de medição.

### Comportamento ao exceder

| Ação | Quando cabe | Custo/risco |
|---|---|---|
| Rejeitar | Taxa, concorrência, volume rígido; cliente pode repetir ou ajustar | Pior experiência; exige mensagem acionável |
| Enfileirar/diferir | Trabalho assíncrono ou de baixa prioridade | Fila cresce; precisa de teto e de prioridade entre tenants |
| Degradar | Funcionalidade não essencial (resolução menor, resultado parcial, dado defasado) | Complexidade de produto; precisa ser explícita |
| Permitir e cobrar excedente | Orçamento por período com contrato de excedente | Exige medição confiável e faturamento (ver [custo-e-eficiencia](../custo-e-eficiencia/) e [componentes-comuns-de-produto](../componentes-comuns-de-produto/)) |
| Permitir e só avisar | Fase inicial (modo de observação) ou cliente estratégico | Perde a função de proteção; deve ter prazo |

A cobrança e o faturamento do uso não pertencem a este tópico; aqui basta emitir o evento de excedente de forma confiável.

### Hierarquia de limites

Os limites aninham-se: **tenant → subconta/workspace → usuário → chave de API/integração**. Regras:

- O limite do filho nunca soma mais do que o do pai de forma que o pai seja violado: a verificação avalia todos os níveis aplicáveis e aplica o **mais restritivo**.
- Subconta pode ter reserva (parte garantida do pai) ou apenas teto (compete pelo saldo do pai). Definir qual, por dimensão.
- A chave de API serve para medir e limitar; não é mecanismo de segurança nem de identidade do tenant (ver [identidade-e-acesso](../identidade-e-acesso/)).
- Direito de uso (*entitlement*: o que o contrato inclui, inclusive quantidades compradas) é outro mecanismo, descrito em [configuração por tenant](./10-configuracao-e-personalizacao-por-tenant.md); papéis dentro do tenant ficam em [identidade-e-acesso](../identidade-e-acesso/). O direito diz **o que foi comprado**; a quota **aplica** o limite no caminho da requisição.

### Quota por plano com sobrescrita

Modelo de dados em três camadas, resolvidas em ordem:

1. **Catálogo de dimensões**: cada dimensão tem chave, tipo (taxa, concorrência, volume, orçamento), unidade, janela, rigidez e ação ao exceder. É dado, não código.
2. **Valor por plano**: tabela plano × dimensão → valor (e rajada, tolerância).
3. **Sobrescrita por tenant**: tabela tenant × dimensão → valor, com motivo, autor, data de criação e **data de expiração**. Quantidade comprada não se edita aqui: a sobrescrita é gerada do direito de uso pelo evento comercial, com a mesma vigência.

Resolução: `sobrescrita_do_tenant ?? valor_do_plano ?? padrão_da_dimensão`. Nenhum `if tenant == X` no código. Detalhes de configuração por tenant em [10-configuracao-e-personalizacao-por-tenant](./10-configuracao-e-personalizacao-por-tenant.md).

### Medição de uso

- **Contador exato**: cada evento incrementa de forma atômica e durável. Necessário quando o número alimenta cobrança, quota rígida contratual ou auditoria. Custa latência e escalabilidade (ponto de coordenação).
- **Contador aproximado**: contadores locais por nó, sincronização assíncrona, janela deslizante aproximada (média ponderada da janela anterior e da atual). Erros de poucos por cento são aceitáveis para taxa e proteção; o erro típico é permitir uma fração acima do limite, raramente bloquear quem está abaixo.
- **Distribuição do limite entre nós**: dividir a quota pelo número de nós (simples, mas supõe tráfego uniforme); rotear cada chave a um nó rastreador por hash consistente (escala com muitas chaves, mas chave muito quente vira gargalo); compartilhar taxas observadas de forma assíncrona (aguenta tráfego desigual, custa acurácia).
- **Reserva em lotes (lease de cota)**: um alocador central entrega a cada nó um lote de unidades; o nó consome localmente e renova quando acaba. Troca precisão por latência: o excesso máximo é limitado pelo tamanho dos lotes em circulação.
- **Alta cardinalidade** (chaves por IP, por objeto): contador exato por chave é inviável; usar estruturas de contagem aproximada para os maiores consumidores.
- **Volume acumulado**: o contador incremental deriva da realidade (falhas, exclusões, reprocessamento). **Reconciliar** periodicamente contra a fonte da verdade e corrigir o contador, registrando a diferença.
- **Janela e reinício**: orçamento por período usa janela de calendário (zerado em instante fixo, com fuso e regra de início de ciclo definidos por tenant) ou janela móvel. Janela fixa admite o dobro do limite na virada; janela deslizante evita isso ao custo de mais estado.
- **Custo normalizado**: operações têm custos diferentes; cobrar a mais cara por unidade maior (leitura 1, escrita 5, consulta pesada 20) ou cobrar o mínimo na entrada e debitar o custo real depois, permitindo saldo temporariamente negativo.
- **Métrica indicativa**: quando medir tudo é caro, escolher uma métrica representativa (dados armazenados, transações-chave, requisições) e revisar periodicamente se ela ainda reflete o custo real. Medir é pré-requisito da quota; observabilidade por tenant está em [11-observabilidade-e-medicao-por-tenant](./11-observabilidade-e-medicao-por-tenant.md).

### Onde verificar

| Camada | Verifica | Vantagem | Limite |
|---|---|---|---|
| Borda/gateway | Taxa e concorrência por tenant/chave, orçamento grosso | Rejeição barata, antes de gastar recurso | Não conhece o custo real da operação nem o estado interno |
| Serviço | Concorrência, custo normalizado, quotas funcionais | Conhece a operação e o tenant resolvido | Cada serviço repete lógica sem biblioteca comum |
| Recurso | Volume acumulado (criar item, usuário, arquivo), concorrência em recurso escasso | Verificação na mesma transação da escrita, com saldo condicional ou linha travada (contar e depois inserir deixa duas escritas passarem juntas) | Mais perto do gargalo; rejeição já custou trabalho |

Combinar camadas: borda para o barato e grosso, serviço/recurso para o específico. Rejeitar deve custar menos que atender; se recusar exige autenticação pesada ou análise profunda, uma enxurrada de rejeições ainda satura o sistema.

### Serviço de quota indisponível

Quando o medidor ou o serviço de quota não responde, a verificação precisa de política definida **por dimensão**:

- **Falhar aberta** (permite): para taxa e proteção cujo erro é tolerável e cuja indisponibilidade do medidor não deve derrubar o produto.
- **Falhar fechada** (bloqueia): para quota rígida com dano financeiro ou de conformidade se excedida, ou para consumo caro e irreversível.
- **Degradar para decisão local**: usar o último valor conhecido, a cota local em lote ou um limite conservador por nó até o medidor voltar.

## Regras

1. **DEVE** separar, no modelo e no código, quota contratual de proteção do sistema. Porque: têm donos, valores e respostas diferentes; misturá-las faz o limite comercial mascarar capacidade e vice-versa.
2. **DEVE** definir, para cada dimensão de consumo, tipo de limite, unidade, janela, rigidez e ação ao exceder em um catálogo de dados. Porque: dimensão sem contrato explícito vira comportamento improvisado e inconsistente.
3. **DEVE** escolher a dimensão limitada pelo componente que satura primeiro ou pelo custo que gera. Porque: limite de taxa não protege gargalo de concorrência, armazenamento ou custo por consumo.
4. **DEVE** atribuir cada consumo a um tenant resolvido do contexto confiável antes de contar (ver [03-resolucao-e-propagacao-do-contexto-de-tenant](./03-resolucao-e-propagacao-do-contexto-de-tenant.md)). Porque: contador atribuído ao tenant errado é vazamento de cobrança e de limite.
5. **DEVE** resolver o limite efetivo como sobrescrita do tenant, depois valor do plano, depois padrão, sem ramificação por tenant no código. Porque: exceção comercial não pode exigir deploy nem criar caminho de código especial.
6. **DEVE** exigir motivo, autor e data de expiração em toda sobrescrita, com revisão periódica; a gerada do direito de uso leva a vigência e a referência do contrato. Porque: exceções permanentes sem dono acumulam e distorcem o modelo de plano.
7. **DEVE** aplicar o limite mais restritivo ao longo da hierarquia tenant, subconta, usuário e chave. Porque: um nível inferior não pode burlar o teto do superior.
8. **DEVE** tornar a configuração de limites alterável em tempo de execução, com trilha de auditoria. Porque: durante incidente ou negociação é preciso mudar o limite sem implantação.
9. **DEVE** definir a política de falha do medidor (aberta, fechada ou local) por dimensão e testá-la. Porque: a escolha implícita é quase sempre a errada para alguma dimensão.
10. **DEVE** liberar a concorrência por mecanismo com expiração (lease/TTL) em vez de depender só do decremento explícito. Porque: processo que morre sem decrementar vaza o contador até o tenant ficar bloqueado para sempre.
11. **DEVE** reconciliar contadores de volume acumulado contra a fonte da verdade. Porque: incrementos e decrementos perdidos fazem o contador divergir.
12. **DEVE** usar contador exato e durável quando o número alimenta cobrança ou quota rígida contratual. Porque: contagem aproximada em faturamento gera disputa.
13. **DEVE** retornar, ao exceder, qual limite foi atingido, o escopo afetado, o quanto foi consumido, quando reinicia e o que fazer. Porque: rejeição sem contexto impede o cliente de se adaptar e gera chamado de suporte.
14. **DEVE** expor ao tenant consumo atual, limites vigentes e histórico por dimensão, por interface e por API. Porque: o tenant só consegue ficar abaixo do limite se o enxergar.
15. **DEVERIA** lançar toda nova quota em modo de observação (conta e registra o que bloquearia, sem bloquear) antes de aplicar. Porque: revela tenants legítimos que seriam cortados e permite calibrar o limite.
16. **DEVERIA** emitir avisos nos limiares (por exemplo 80%, 100%) antes do bloqueio. Porque: bloqueio sem aviso é a principal causa de incidente causado por quota.
17. **DEVERIA** colocar o verificador atrás de chave de desligamento (kill switch) e alarmar a taxa de bloqueios por tenant. Porque: bug no limitador não pode derrubar o produto, e bloqueio em massa é sinal de erro de configuração ou de abuso.
18. **DEVERIA** normalizar o custo por operação (peso por tipo de chamada). Porque: tratar toda requisição como igual permite esgotar capacidade com poucas chamadas caras.
19. **DEVERIA** somar os limites além da capacidade apenas com proteção de sistema ativa por baixo. Porque: sobrevenda é legítima, pois nem todos os tenants atingem o teto juntos, mas sem proteção vira esgotamento.
20. **DEVERIA** tratar o aumento de limite como processo com fluxo, aprovação e, onde fizer sentido, aumento automático por histórico de uso. Porque: pedidos ad hoc por canal informal não escalam e não deixam rastro.
21. **EVITAR** quota que só existe como cabeçalho de API ou configuração do gateway sem medição própria. Porque: some quando o gateway muda e não cobre uso fora da API.
22. **EVITAR** contagem síncrona central no caminho de toda requisição para limites de taxa. Porque: soma latência e cria ponto único de falha; preferir contagem local com sincronização assíncrona.
23. **EVITAR** janela fixa para limite de taxa sensível. Porque: admite o dobro do limite na virada da janela.
24. **EVITAR** substituir quota por cache ou autoescala. Porque: cache baixa a carga média e não limita o pico; autoescala custa dinheiro e demora, e sem teto o tenant abusivo vira custo ilimitado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A dimensão satura CPU/consultas por tempo | Limite de taxa com rajada por tenant | Se satura recurso exclusivo, limite de concorrência |
| Operações longas ou fan-out | Limite de concorrência com lease | Limite de taxa simples |
| Recurso cresce e persiste (dados, usuários, itens) | Quota de volume com verificação na escrita e reconciliação | Contador incremental sem verificação transacional |
| Consumo é faturável | Orçamento por período com contador exato e durável | Contador aproximado local basta |
| Excedente causa custo ou dano | Limite rígido | Limite flexível com prioridade da cota própria |
| Tenant mal comporta-se mas não é malicioso | Degradar ou enfileirar com prioridade menor | Rejeitar com mensagem acionável |
| Trabalho é assíncrono | Enfileirar com teto e justiça entre tenants | Rejeitar na entrada |
| Medidor falha e a dimensão é taxa ou proteção | Falhar aberta, com alarme | Falhar fechada se for quota rígida contratual |
| Medidor falha e há cota local em lote | Decidir localmente até o limite do lote | Usar último valor conhecido com limite conservador |
| Limite precisa valer em muitos nós, tolerância de erro de poucos por cento | Contadores locais com sincronização assíncrona | Dividir a quota pelo número de nós se o tráfego for uniforme |
| Limite precisa ser exato (cobrança, rígido) | Contador atômico central ou lease de cota em lotes | Aproximado só com margem de segurança |
| Pico de abertura de ciclo ou virada de janela | Janela deslizante ou aleatorização do reinício | Janela de calendário se o contrato exigir |
| Tenant pede mais limite | Sobrescrita com expiração, aprovação e registro | Aumento automático se o uso comprovar crescimento |
| Plano novo | Valores no catálogo por plano | Nunca código novo por plano |
| Quota nova ou limiar novo | Modo de observação primeiro | Aplicar direto só se o risco de corte indevido for nulo |

> Nota (posição minoritária): parte da literatura defende falhar **sempre aberta** na proteção de borda (o limitador nunca deve derrubar o produto). A posição dominante para quota contratual é decidir por dimensão, pois quota rígida com dano financeiro ou de conformidade deve falhar fechada ou decidir localmente.

> Nota (posição minoritária): alguns autores preferem limites sempre rígidos por previsibilidade de custo; a literatura de justiça entre tenants prefere flexível com prioridade da cota própria, por aproveitar capacidade ociosa. O paradoxo da quota: quota rígida faz a disponibilidade percebida cair mesmo com capacidade sobrando, e por isso convém ajudar o cliente a ficar abaixo do limite.

## Checklist

**Ao planejar**

- [ ] Listei as dimensões de consumo (taxa, concorrência, volume, orçamento) e o recurso que satura primeiro em cada uma.
- [ ] Cada dimensão tem tipo, unidade, janela, rigidez, tolerância, rajada e ação ao exceder.
- [ ] Separei quota contratual de proteção do sistema e defini donos de cada uma.
- [ ] Defini valores por plano e o mecanismo de sobrescrita por tenant com expiração e auditoria.
- [ ] Defini a hierarquia de limites (tenant, subconta, usuário, chave) e a regra do mais restritivo.
- [ ] Escolhi contador exato ou aproximado por dimensão, justificando pelo uso (cobrança ou proteção).
- [ ] Defini o ponto de verificação (borda, serviço, recurso) e o custo de rejeitar.
- [ ] Defini a política de falha do medidor por dimensão (aberta, fechada, local).
- [ ] Defini a janela, o fuso e o instante de reinício de cada orçamento por período.
- [ ] Planejei o modo de observação, os avisos, a superfície de consumo ao tenant e o fluxo de pedido de aumento.
- [ ] Defini quem recebe o alarme quando muitos tenants estão sendo limitados.

**Ao revisar**

- [ ] Não há ramificação por identificador de tenant no código de limites.
- [ ] O tenant vem do contexto confiável, não do corpo da requisição.
- [ ] Contadores de concorrência têm expiração; contadores de volume têm reconciliação.
- [ ] A virada de janela foi testada (instante exato, fuso, ciclo mensal curto).
- [ ] A falha do medidor foi simulada e o comportamento por dimensão confere com a decisão.
- [ ] A rejeição retorna limite, consumo, reinício e orientação.
- [ ] Existe chave de desligamento e métrica de bloqueios por tenant e por dimensão.
- [ ] O custo da verificação no caminho crítico foi medido sob carga, incluindo o caminho de rejeição.
- [ ] Sobrescritas vencidas são revertidas ou revisadas.
- [ ] Os limites internos de proteção do sistema são distintos e documentados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Limite por plano codificado em condicionais (`if plano == ...`) | Catálogo de dimensões e tabela plano × dimensão |
| `if tenant == X` para dar exceção | Sobrescrita por tenant em dado, com expiração |
| Sobrescritas sem data de fim e sem dono | Exigir motivo, autor e validade; revisão periódica |
| Uma única quota de "requisições/s" para tudo | Dimensões por tipo e custo normalizado |
| Contador de concorrência que só cresce até travar o tenant | Lease com expiração e reconciliação |
| Contador de volume nunca reconciliado | Reconciliar contra a fonte da verdade e registrar a divergência |
| Medidor central síncrono em toda requisição, derrubando o produto quando cai | Contagem local assíncrona, política de falha explícita, cota local em lote |
| Falha aberta ou fechada por acaso, igual para todas as dimensões | Política por dimensão, testada |
| Bloqueio sem aviso e sem mensagem acionável | Avisos por limiar; resposta com limite, consumo e reinício |
| Tenant não enxerga o próprio consumo | Painel e API de uso e limites |
| Aumento de limite por mensagem informal, sem rastro | Fluxo de pedido, aprovação e registro |
| Quota usada para autorizar funcionalidade (plano dá acesso) | Direito de uso no sistema de entitlements ([configuração por tenant](./10-configuracao-e-personalizacao-por-tenant.md)); quota só aplica quantidade |
| Chave de API tratada como identidade ou segurança do tenant | Chave só para medir e limitar; identidade resolvida em contexto confiável |
| Contagem aproximada alimentando cobrança | Contador exato e durável para o que é faturável |
| Janela fixa com pico dobrado na virada | Janela deslizante ou aleatorização |
| Rejeição cara (autenticação pesada, análise profunda) | Rejeitar o mais cedo possível; testar o caminho de rejeição |
| Cache ou autoescala no lugar de limite | Teto por tenant mais cache e autoescala como complementos |
| Todo tenant com o mesmo limite apesar de tamanhos distintos | Camadas por plano, com sobrescrita para clientes grandes |
| Limites somando muito acima da capacidade, sem proteção por baixo | Proteção do sistema ativa e revisão periódica da sobrevenda |

## Exemplo agnóstico

Esquema neutro (SQL padrão) do catálogo, plano e sobrescrita:

```sql
CREATE TABLE quota_dimensao (
  chave            VARCHAR(64) PRIMARY KEY,   -- 'api.requisicoes_por_s'
  tipo             VARCHAR(16) NOT NULL,      -- 'taxa' | 'concorrencia' | 'volume' | 'orcamento'
  unidade          VARCHAR(32) NOT NULL,
  janela_segundos  INTEGER,                   -- NULL para volume e concorrência
  rigidez          VARCHAR(8)  NOT NULL,      -- 'rigida' | 'flexivel'
  acao_ao_exceder  VARCHAR(16) NOT NULL,      -- 'rejeitar' | 'enfileirar' | 'degradar' | 'registrar_excedente'
  falha_do_medidor VARCHAR(8)  NOT NULL,      -- 'aberta' | 'fechada' | 'local'
  limiar_aviso_pct INTEGER     NOT NULL DEFAULT 80
);

CREATE TABLE quota_plano (
  plano     VARCHAR(32), dimensao VARCHAR(64) REFERENCES quota_dimensao(chave),
  valor     BIGINT NOT NULL, rajada BIGINT, tolerancia_pct INTEGER DEFAULT 0,
  PRIMARY KEY (plano, dimensao)
);

CREATE TABLE quota_sobrescrita (
  tenant_id VARCHAR(64), dimensao VARCHAR(64) REFERENCES quota_dimensao(chave),
  valor     BIGINT NOT NULL, rajada BIGINT, tolerancia_pct INTEGER DEFAULT 0,
  motivo    VARCHAR(256) NOT NULL, autor VARCHAR(64) NOT NULL,
  criado_em TIMESTAMP NOT NULL,
  expira_em TIMESTAMP,                        -- NULL só para a derivada de direito de uso sem fim
  PRIMARY KEY (tenant_id, dimensao, criado_em)  -- nova linha a cada mudança: o histórico fica
);
```

Resolução do limite e verificação em camadas, em pseudocódigo:

```
função limite_efetivo(nivel, dimensao):               // devolve sempre {valor, tolerancia_pct}
    s = sobrescrita mais recente de (nivel, dimensao) com expira_em nulo ou > agora
    retornar s ?? plano_do(nivel).registro_de(dimensao) ?? padrao(dimensao)

função verificar(contexto, dimensao, custo, op_id):   // op_id: o mesmo em toda repetição do pedido
    dim    = catalogo[dimensao]
    niveis = [tenant, subconta, usuario, chave] do contexto que têm limite na dimensão
    tetos  = para cada n em niveis: {n, teto: lim.valor * (1 + lim.tolerancia_pct / 100)}
    se dim.rigidez == 'rigida' ou dim é faturável: retornar reservar(dim, tetos, custo, op_id)
    retornar estimar(dim, tetos, custo)

// Rígida ou faturável: decidir e debitar são a mesma operação atômica
função reservar(dim, tetos, custo, op_id):
    // uma transação do medidor: debita todos os níveis, em ordem fixa, só se o custo couber em todos;
    // se um nega, nenhum é debitado; op_id repetido devolve a decisão já tomada, sem debitar de novo
    r = medidor.reservar_se_couber(op_id, dim, tetos, custo, validade)
    se medidor indisponível: retornar pela_falha(dim)
    se r negou: retornar excedido(dim, r.nivel)
    retornar PERMITIR(r)
    // depois da operação: medidor.confirmar(op_id), gravado junto do efeito (tabela de saída).
    // Reserva vencida sem confirmação é conferida contra o efeito: confirma se ocorreu, estorna se não.

// Flexível ou taxa: estimativa rápida; o excesso sob concorrência é aceito
função estimar(dim, tetos, custo):
    para cada {nivel, teto} em tetos:
        uso = medidor.estimar(nivel, dim, janela_atual)
        se medidor indisponível:
            d = pela_falha(dim)
            se d nega: retornar d
            continuar                                 // próximo nível: não há uso para comparar
        se uso + custo > teto: retornar excedido(dim, nivel)
        se uso + custo >= teto * dim.limiar_aviso_pct / 100: emitir_aviso_uma_vez_por_ciclo(nivel, dim)
    medidor.debitar_assincrono(niveis de tetos, dim, custo)   // todos os níveis verificados
    retornar PERMITIR

função pela_falha(dim):
    'aberta'  -> alarmar; PERMITIR
    'fechada' -> NEGAR(motivo = "medidor_indisponivel")
    'local'   -> consumir cota_local_em_lote; esgotada, NEGAR

função excedido(dim, nivel):
    registrar_evento_excedente(nivel, dim)
    retornar dim.acao_ao_exceder com {dimensao, limite, uso, reinicia_em, escopo: nivel}

// Concorrência: concessão curta, renovada enquanto a operação roda
função executar_com_vaga(tenant, dimensao, operacao):
    vaga = medidor.adquirir_vaga(tenant, dimensao, validade_curta)   // condicional e atômica
    se vaga é nula: retornar NEGAR
    tentar:
        renovar a vaga em intervalos menores que a validade; se falhar, cancelar a operação
        retornar operacao()
    finalmente:
        medidor.liberar(vaga)                         // queda do processo: a vaga vence sozinha

// Reconciliação de volume: corrige por diferença, nunca por valor absoluto
a cada hora, para cada tenant:
    na mesma transação (ou no mesmo ponto do registro de mudanças):
        real = contar_na_fonte_da_verdade(tenant, 'volume.itens')
        lido = medidor.ler(tenant, 'volume.itens')
    delta = real - lido
    se delta != 0:
        registrar_divergencia(tenant, delta)
        medidor.ajustar(tenant, 'volume.itens', delta)   // preserva o que entrou depois da leitura
```

Fluxo de ajuste de limite: tenant vê consumo e limites; pede aumento com justificativa; o fluxo aprova por faixa (automático até X, humano acima); o resultado vira linha em `quota_sobrescrita` com expiração, autor e motivo; um relatório lista as sobrescritas perto de expirar.

## Referências

**Livros**

- Tod Golding, *Building Multi-Tenant SaaS Architectures* (O'Reilly, 2024), cap. 14 (Tiering Strategies) e capítulos sobre noisy neighbor e métricas — https://www.oreilly.com/library/view/building-multi-tenant-saas/9781098140632/ — (não aberto: citado por conhecimento consolidado; a página da editora retornou 403) — embasa: limites e throttling associados a camadas de tenant; confirmado pelas fontes abertas abaixo e pelos resultados de busca que descrevem o capítulo.
- Betsy Beyer et al., *Site Reliability Engineering* (O'Reilly, 2016), cap. 21 (Handling Overload) — https://sre.google/sre-book/handling-overload/ — embasa: quotas por cliente que somam acima da capacidade, quotas globais, criticidade, rejeitar versus degradar, custo de rejeitar.

**Artigos/papers**

- Nenhum aberto. O tipo é coberto por livros, blogs e sites/guias.

**Blogs**

- Amazon Builders' Library, *Fairness in multi-tenant systems* — https://builder.aws.com/content/3Eupj3d2bo4fEvlzYbICMZNhQ3B/fairness-in-multi-tenant-systems — embasa: tipos de quota, limites rígidos e flexíveis, aplicação distribuída, custo variável por operação, aumento de limite, paradoxo da quota.
- Julien Desgats et al. (Cloudflare), *Counting things, a lot of different things* — https://blog.cloudflare.com/counting-things-a-lot-of-different-things/ — embasa: janela deslizante aproximada, contagem assíncrona fora do caminho crítico, precisão versus custo.
- Stripe Engineering Blog, *Scaling your API with rate limiters* — https://stripe.com/blog/rate-limiters — embasa: quatro tipos de limitador, lançamento em modo de observação, falha aberta, chaves de desligamento, mensagens acionáveis.

**Sites/guias de referência**

- Azure Architecture Center, *Throttling pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/throttling — embasa: limite na dimensão que satura primeiro, localização do contador, rejeição barata, configuração em tempo de execução, degradação e priorização.
- Azure Architecture Center, *Measure consumption* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/measure-consumption — embasa: métricas indicativas, transacionais e por requisição, estimativa versus exatidão, armazenamento confiável da medição.
- Google Cloud Architecture Center, *Rate-limiting strategies and techniques* — https://docs.cloud.google.com/architecture/rate-limiting-strategies-techniques — embasa: distinção entre quota de recurso e quota de taxa; pedido de aumento de quota.
