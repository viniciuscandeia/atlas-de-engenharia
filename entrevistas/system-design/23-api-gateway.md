---
categoria: system-design
slug: api-gateway
titulo: "Projete um API gateway"
dificuldade: pleno
frequencia: alta
atlas: [infraestrutura-e-runtime/24-gateway-de-api, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, identidade-e-acesso/10-tokens-de-acesso, observabilidade-e-operacao/06-tracing-distribuido, infraestrutura-e-runtime/23-descoberta-de-servicos]
---

# Projete um API gateway

## Pergunta

Projete o API gateway de uma plataforma com dezenas de microserviços: um ponto de entrada único para clientes web, mobile e parceiros externos, que autentica, limita taxa, roteia para o serviço certo e entrega observabilidade. A pergunta testa se você sabe separar o que pertence ao gateway (preocupações transversais e roteamento) do que não pertence (regra de negócio), e se consegue dimensionar e tornar resiliente um componente que está no caminho de **todas** as requisições.

## Esclarecimentos

Perguntas que valem fazer, e as respostas que vou assumir:

**Requisitos funcionais**
- Rotear por host, caminho, método e cabeçalhos para o serviço de destino (camada 7), com balanceamento entre instâncias.
- Autenticar na borda: token JWT de usuários, chave de API de parceiros. Autorização grossa (escopo/plano) no gateway; autorização fina (dono do recurso) nos serviços.
- Limitar taxa e cota por consumidor, por plano e por rota (resposta 429 com `Retry-After`).
- Resiliência para os destinos: timeout, retentativa limitada, disjuntor (circuit breaker).
- Terminação TLS, validação básica de requisição (tamanho, formato, cabeçalhos obrigatórios), CORS, listas de IP permitidos/bloqueados.
- Versionamento de API e liberação gradual (canário por percentual ou cabeçalho).
- Observabilidade: log de acesso, métricas por rota, propagação de `traceparent` e `X-Request-Id`.
- Opcional por rota: cache de respostas GET públicas e agregação de chamadas (padrão BFF).

**Requisitos não funcionais**
- Sobrecarga adicionada pelo gateway: p99 abaixo de 10 ms (soma de todos os filtros ativos).
- Disponibilidade maior que a de qualquer serviço atrás dele (99,99%): ele é o ponto único lógico, então não pode ser ponto único físico.
- Mudança de configuração (nova rota, novo limite) efetiva em segundos, sem reiniciar nem derrubar conexões.
- Escala horizontal: instâncias sem estado local relevante.

**Fora de escopo**: portal do desenvolvedor, cobrança por uso, transformação de payload complexa (XML para JSON), WAF completo (cito como camada antes do gateway), malha de serviços para tráfego leste-oeste.

## Estimativas

Premissas: 1 bilhão de requisições por dia na borda, pico de 5x a média, 10 mil consumidores de parceiros e 20 milhões de usuários ativos por dia.

- **Média**: 1 × 10⁹ / 86.400 ≈ **11.600 req/s**. **Pico**: 5 × 11.600 ≈ **58.000 req/s**.
- **Capacidade por instância**: assumo ~10.000 req/s por instância (proxy assíncrono com 4 vCPUs e filtros leves). Com meta de 40% de uso no pico, para absorver a perda de uma zona: 58.000 / (10.000 × 0,4) ≈ 14,5, então **~15 instâncias**, distribuídas em 3 zonas (5 por zona; perdendo uma zona, as 10 restantes rodam a ~58% do pico, ainda dentro da folga).
- **Banda**: requisição média de 2 KB e resposta média de 10 KB: 58.000 × 12 KB ≈ 700 MB/s ≈ **5,6 Gbps** no pico, dividido entre as instâncias (~370 Mbps cada). Rede não é o gargalo; CPU de TLS e de filtros é.
- **Orçamento de latência**: cada filtro custa de ~1 a 5 ms em implementações típicas, e um gateway com autenticação, limite de taxa, transformação e log pode somar 5 a 20 ms (ordem de grandeza citada em guias de entrevista). Meu alvo de p99 < 10 ms exige: JWT validado localmente (sem rede), limite de taxa com contador local e sem ida ao Redis na maioria das requisições, transformação mínima.
- **Tabela de rotas**: 300 serviços × ~15 rotas = ~4.500 rotas × ~1 KB de política ≈ **4,5 MB**. Cabe inteira na memória de cada instância; a busca por rota é feita em estrutura em árvore (prefixo), não varrendo uma lista.
- **Limites de taxa**: 10 mil chaves de parceiros mais 20 M de usuários/dia. Chaves ativas simultâneas ~5 M × ~100 B (contador + marca de tempo) ≈ **500 MB** no armazém compartilhado. Se **toda** requisição consultasse o Redis: 58.000 consultas/s, viável para um cluster, mas somaria ~1 ms de ida e volta e criaria uma dependência no caminho quente. Por isso o desenho abaixo consulta o armazém compartilhado em lotes (ver Aprofundamentos).
- **Logs**: 58.000 linhas/s × 300 B ≈ 17 MB/s no pico, ~1,5 TB/dia brutos. Amostrar sucessos (por exemplo 10%) e guardar 100% dos erros reduz uma ordem de grandeza.

## API

O gateway tem dois contratos distintos: o que ele expõe a quem chama (plano de dados) e a API administrativa que o configura (plano de controle).

**Plano de dados (visto pelo cliente)**

```http
GET https://api.exemplo.com/v2/pedidos/123
Authorization: Bearer <jwt>
→ encaminha para pedidos-svc:  GET /pedidos/123
   + X-Request-Id, traceparent, X-User-Id, X-User-Scopes   (cabeçalhos de identidade assinados pelo gateway)

Respostas geradas pelo próprio gateway:
401  credencial ausente, inválida ou expirada          (WWW-Authenticate)
403  escopo/plano insuficiente
404  nenhuma rota casa
413  corpo maior que o limite da rota
429  limite excedido                                    (Retry-After, RateLimit-Remaining)
502  destino devolveu resposta inválida / conexão recusada
503  disjuntor aberto ou nenhuma instância saudável
504  timeout do destino
```

**Plano de controle (administração)**

```http
PUT    /admin/v1/rotas/{id}        { "match": {"host":"api.exemplo.com","prefixo":"/v2/pedidos","metodos":["GET","POST"]},
                                     "destino": {"cluster":"pedidos-svc","reescrita":"/pedidos"},
                                     "politica": {"auth":"jwt","escopo":"pedidos:ler","limite":"plano","timeout_ms":800,
                                                  "retentativas":1,"cache_ttl_s":0} }
GET    /admin/v1/rotas?servico=pedidos-svc
POST   /admin/v1/rotas/{id}/canario { "percentual": 5, "destino": "pedidos-svc-v2" }
PUT    /admin/v1/consumidores/{id}  { "plano": "pro", "chaves": ["..."], "ips_permitidos": ["203.0.113.0/24"] }
POST   /admin/v1/publicacoes        → valida, gera versão N da configuração e inicia a distribuição
POST   /admin/v1/publicacoes/{n}/reverter
```

Toda alteração é versionada, validada antes de publicar (rotas conflitantes, destino inexistente, regex inválida) e auditável (quem, quando, diff).

## Modelo de dados

O caminho quente **não consulta banco**: ele lê a configuração já carregada na memória e, no máximo, o armazém de contadores. O banco pertence ao plano de controle.

```
rotas         (id PK, host, prefixo, metodos[], cluster_destino, reescrita, politica_json, versao)
clusters      (id PK, descoberta: dns|registro, lb: round_robin|menos_conexoes|pesos, health_check, disjuntor_json)
consumidores  (id PK, tipo: usuario|parceiro, plano, chaves_hash[], ips_permitidos[], status)
planos        (id PK, req_por_segundo, rajada, cota_mensal)
chaves_jwt    (issuer, kid, chave_publica, valida_ate)           -- espelho do conjunto de chaves públicas do provedor de identidade
publicacoes   (versao PK, criado_por, criado_em, snapshot_hash, estado: validada|distribuida|revertida)
auditoria     (id, ator, acao, antes, depois, ts)
```

Plano de controle: banco relacional pequeno (alguns MB, escrita rara, consistência forte). Plano de dados: instantâneo imutável dessa configuração em memória. Contadores de limite de taxa: armazém chave-valor em memória:

```
rl:{consumidor}:{rota_ou_plano}:{janela}  →  tokens restantes / contagem   (TTL = tamanho da janela)
```

## Solução recomendada

**Decisão**: separar **plano de controle** e **plano de dados**. O plano de dados é uma frota de proxies **sem estado, assíncronos e não bloqueantes** (modelo de evento, como Envoy, NGINX ou Kong; escolho um proxy pronto e o estendo com filtros, em vez de escrever um do zero) atrás de um balanceador de camada 4 em 3 zonas. Cada requisição passa por uma **cadeia de filtros em ordem fixa**; a configuração chega por **instantâneo versionado empurrado do plano de controle** e é trocada atomicamente na memória. O limite de taxa combina **balde de fichas local** com **cota global em lotes** no Redis; a autenticação valida **JWT localmente** com chaves públicas em cache; os destinos são protegidos por **timeout, retentativa limitada e disjuntor**.

```mermaid
flowchart LR
    C[Clientes web / mobile / parceiros] --> EDGE[CDN e WAF<br/>DDoS, bots]
    EDGE --> L4[Balanceador L4<br/>3 zonas]
    L4 --> GW1[Gateway 1]
    L4 --> GW2[Gateway 2]
    L4 --> GWN[Gateway N]
    subgraph Filtros["Cadeia de filtros em cada instância"]
        direction LR
        F1[TLS e validação<br/>tamanho, formato] --> F2[Autenticação<br/>JWT / chave de API]
        F2 --> F3[Autorização grossa<br/>escopo e plano]
        F3 --> F4[Limite de taxa<br/>local + global]
        F4 --> F5[Roteamento<br/>e canário]
        F5 --> F6[Resiliência<br/>timeout, retry, disjuntor]
    end
    GW1 --- Filtros
    F6 --> S1[pedidos-svc]
    F6 --> S2[usuarios-svc]
    F6 --> S3[pagamentos-svc]
    F4 -. cota em lotes .-> RL[(Redis<br/>contadores)]
    F2 -. chaves públicas em cache .-> IDP[Provedor de identidade<br/>JWKS]
    CP[Plano de controle<br/>API admin + banco + validação] -->|instantâneo versionado| GW1
    CP -->|instantâneo versionado| GW2
    CP -->|instantâneo versionado| GWN
    GW1 -. logs, métricas, traces .-> OBS[(Pipeline de telemetria)]
    SD[Registro de serviços / DNS] --> GW1
```

**Fluxo de uma requisição (caminho quente)**
1. TLS é terminado no gateway; valida método, tamanho máximo do corpo, cabeçalhos obrigatórios. Requisição malformada é rejeitada aqui, antes de gastar recurso de qualquer serviço.
2. **Roteamento primeiro**, para saber a política da rota (qual auth, qual limite). Rota inexistente: 404 imediato.
3. **Autenticação**: JWT é validado localmente (assinatura com a chave pública do `kid`, `exp`, `iss`, `aud`); chave de API é buscada por hash em tabela local. Falhou: 401, a cadeia termina (curto-circuito).
4. **Autorização grossa**: o escopo do token ou o plano do consumidor permite essa rota? Não: 403.
5. **Limite de taxa**, depois da autenticação para poder limitar por consumidor e não só por IP. Excedeu: 429 com `Retry-After`.
6. Escolhe instância saudável do cluster (menos conexões, ou pesos durante canário), aplica timeout da rota e propaga o prazo restante; falha de conexão idempotente tem **uma** retentativa em outra instância; disjuntor aberto responde 503 sem tocar o destino.
7. Encaminha com identidade já verificada em cabeçalhos (`X-User-Id`, escopos) e `traceparent`; o serviço confia nesses cabeçalhos **somente** porque a rede interna só aceita tráfego do gateway (mTLS ou política de rede).
8. Resposta volta, é registrada (log de acesso, métricas por rota e por código) e, se a rota permitir, entra no cache de GET.

**Distribuição de configuração**: o plano de controle valida a mudança, gera a versão N, e cada instância a baixa (fluxo contínuo iniciado pela instância, com reconexão) e a ativa de forma atômica. Publicação em etapas: 1 instância (canário de configuração), depois 10%, depois todas, com reversão automática se a taxa de 5xx subir. Se o plano de controle cair, os gateways continuam servindo com a última configuração boa: **o plano de dados nunca depende do plano de controle para atender requisições**.

## Aprofundamentos

**1. Limite de taxa distribuído sem pôr o Redis no caminho de cada requisição.** Cada instância tem um **balde de fichas local** (rajada) e **reserva lotes de fichas** do contador global, por exemplo 100 fichas por vez por consumidor ativo. Enquanto o lote durar, a decisão é local (nanossegundos); quando acaba, uma chamada ao Redis (operação atômica de decremento por script) reabastece. É o mesmo modelo de dois estágios descrito na documentação do Envoy: balde local absorvendo rajadas e limite global afinando a checagem. Erro máximo: cada instância pode ter até um lote "em mãos", então o limite efetivo pode passar um pouco do configurado (N instâncias × tamanho do lote). Para planos pequenos, reduza o lote; para cotas mensais, a imprecisão é irrelevante. **E se o Redis cair?** Decisão por rota: *fail-open* com limite local conservador para rotas comuns (disponibilidade acima de precisão), *fail-closed* para rotas caras ou de pagamento. Chave de contagem: consumidor + rota (ou plano), nunca só IP (NAT corporativo enche o balde de milhares de usuários).

**2. Autenticação e revogação.** Validar JWT na borda evita criptografia e ida à rede repetidas em cada serviço. As chaves públicas do provedor de identidade ficam em cache com renovação periódica e renovação sob demanda quando aparece um `kid` desconhecido (com limite, para um atacante não forçar buscas em loop). O custo: JWT é válido até expirar, então a **revogação** exige tokens de vida curta (5 a 15 min) mais uma lista de bloqueio pequena e propagada (por `jti` ou por usuário) para casos de emergência. Para chaves de API de parceiros, armazene só o hash e compare em tempo constante. Nunca confie em cabeçalho de identidade vindo de fora: o gateway **remove** `X-User-*` da requisição de entrada antes de preencher os seus.

**3. Resiliência: o gateway não pode amplificar falhas.** Timeout por rota menor que o do cliente, com propagação do prazo restante. Retentativa só para métodos idempotentes e conexão que falhou *antes* de enviar o corpo, no máximo 1, e com orçamento (por exemplo, retentativas limitadas a 10% do tráfego do cluster) para não gerar tempestade de retentativas. **Disjuntor** por cluster: abre quando a taxa de erro ou de timeouts passa de um limiar numa janela, fica aberto um tempo, entra em meio aberto com poucas sondagens. Isolamento por cluster (limite de conexões e requisições pendentes por destino, o padrão *bulkhead*), para um serviço lento não esgotar os recursos do gateway e derrubar os demais. Remoção passiva de instâncias com erros consecutivos (detecção de *outlier*) além dos health checks ativos.

**4. Disponibilidade do próprio gateway e da configuração.** Frota em 3 zonas, instâncias idênticas e descartáveis, implantação gradual do próprio gateway. O ponto de maior risco é a **configuração ruim**: um regex errado ou uma rota sobreposta derruba tudo de uma vez. Mitigações: validação estática no plano de controle, teste de "repetição" com amostra de tráfego real contra a nova configuração antes de publicar, publicação em etapas e reversão em um comando. Uma versão anterior sempre fica pronta.

## Trade-offs e gargalos

- **Gateway único vs. um gateway por tipo de cliente (BFF).** Escolhi **um gateway de plataforma** para preocupações transversais, e deixo agregação específica de cliente numa camada BFF *por trás* dele (ou como rotas agregadoras separadas). O BFF dentro do gateway único vira gargalo de desenvolvimento: todo time mexe no mesmo componente. Se houver poucos clientes bem distintos (web, mobile, parceiros) e times dedicados, um gateway por cliente é o caminho, ao custo de duplicar a camada transversal.
- **Gerenciado vs. autoprovisionado.** Um gateway gerenciado do provedor de nuvem reduz a operação e custa mais por requisição; um proxy aberto (Kong, Envoy, NGINX) dá controle, extensibilidade e custo previsível, mas é você quem opera. Escolho autoprovisionado porque a escala estimada (58 mil req/s no pico) torna o preço por requisição relevante e o controle de latência importa. Para um produto novo e pequeno, comece gerenciado.
- **Autenticar no gateway vs. em cada serviço.** Centralizar remove duplicação e padroniza, mas concentra confiança: se o gateway for contornado (acesso direto ao serviço), tudo fica aberto. Por isso a rede interna só aceita tráfego do gateway e os serviços ainda fazem autorização fina. É defesa em profundidade, não substituição.
- **Latência vs. recursos.** Cada filtro soma milissegundos. Habilite por rota apenas o que ela precisa (rota pública de catálogo não precisa de transformação nem de JWT), e mantenha transformações mínimas. Transformação de corpo é o que mais cresce sem controle.
- **Gateway vs. malha de serviços.** O gateway cuida do tráfego norte-sul (cliente para plataforma); a malha cuida de leste-oeste (serviço para serviço) com mTLS e políticas. São complementares. Uma malha com *ingress* pode fazer o papel do gateway, mas costuma ter menos recursos de produto de API (planos, chaves, transformação).
- **Cache de respostas no gateway.** Útil para GET público e não específico do usuário; perigoso se a chave de cache ignorar a identidade. Só por rota, com TTL curto e chave explícita.
- **Gargalos reais**: CPU de TLS (mitigue com retomada de sessão e HTTP/2), conexões abertas para os destinos (reuso e *pool*), o armazém de contadores sob consumidor muito ativo (lotes) e a propagação de configuração com milhares de rotas (instantâneo incremental).

## Erros comuns

- Colocar **regra de negócio** no gateway (decidir preço, validar regra de domínio). Ele vira monólito distribuído e gargalo de equipe.
- Descrever em detalhe autenticação e limite de taxa e **esquecer o roteamento**, que é o trabalho central do gateway.
- Uma única instância ou um balanceador sem redundância na frente: o gateway vira o ponto único de falha da empresa.
- Limitar taxa **por IP apenas**, ou antes de autenticar, sem separar por consumidor.
- Consultar o Redis a cada requisição sem dizer o custo de latência nem o que acontece quando ele cai.
- Retentativas sem limite, sem idempotência e sem orçamento, que transformam uma lentidão em tempestade de requisições.
- Confiar em cabeçalho de identidade enviado pelo cliente, ou serviços aceitando tráfego sem passar pelo gateway.
- Mudar configuração à mão em produção, sem validação, versão e reversão.
- Habilitar todos os recursos em todas as rotas, somando latência sem necessidade.
- Esquecer observabilidade: sem `X-Request-Id` e `traceparent` ninguém rastreia uma falha que atravessa serviços.

## Follow-ups do entrevistador

- **Como você faz um lançamento canário de uma nova versão de serviço?** → Rota com destinos ponderados (5% para a v2, 95% para a v1) ou por cabeçalho para equipe interna; acompanhe taxa de erro e latência por destino; promova ou reverta mudando só o peso, sem tocar no cliente.
- **Como autentica mobile, web e parceiros de forma diferente?** → Política por rota ou por host: JWT de usuário (OAuth 2.0/OIDC) para web e mobile, chave de API ou mTLS para parceiros. O filtro de autenticação é plugável por política; o restante da cadeia é igual.
- **Como o gateway descobre as instâncias dos serviços?** → Por DNS do orquestrador ou registro de serviços, com atualização contínua e health checks; o gateway mantém a lista na memória e não resolve nome a cada requisição.
- **E WebSocket e gRPC?** → Proxy L7 sustenta ambos; para conexões longas, o limite é por conexão e por mensagens, o timeout é de inatividade e o desligamento exige drenagem gradual das conexões.
- **Como evoluir versões de API (v1, v2) sem quebrar clientes?** → Versão no caminho ou cabeçalho mapeada em rotas diferentes, com transformação mínima para compatibilidade e data de desativação comunicada com cabeçalho `Sunset`.
- **Como impedir que um parceiro derrube a plataforma com uma rajada?** → Plano com taxa e rajada, cota mensal, concorrência máxima por consumidor, e prioridade menor para tráfego de parceiros quando o cluster está saturado (descarte seletivo de carga).
- **Como depurar uma requisição lenta?** → Pelo `traceparent`: o span do gateway mostra tempo em cada filtro e no destino; métricas por rota (p50/p99, 4xx/5xx); amostra de logs de acesso com o motivo da decisão (autenticado, limite, rota).
- **O que muda para multirregião?** → Um gateway por região com GeoDNS ou anycast na frente; a mesma configuração publicada em todas as regiões; contadores de limite regionais (cota global dividida entre regiões) em vez de um Redis global.

## Ligações com o Atlas

- [Gateway de API](../../assuntos/infraestrutura-e-runtime/24-gateway-de-api.md): papéis, limites e o que não deve morar no gateway.
- [Entrada de tráfego e borda](../../assuntos/infraestrutura-e-runtime/22-entrada-de-trafego-e-borda.md): camadas de balanceamento, TLS e WAF antes do gateway.
- [Algoritmos de rate limiting](../../assuntos/resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting.md): balde de fichas, janela deslizante e o custo de cada um.
- [Circuit breaker](../../assuntos/resiliencia-e-tolerancia-a-falhas/07-circuit-breaker.md): estados do disjuntor e como evitar propagar falha.
- [Timeouts e propagação de prazos](../../assuntos/resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos.md): prazo por rota e repasse do tempo restante aos serviços.
- [Tokens de acesso](../../assuntos/identidade-e-acesso/10-tokens-de-acesso.md): JWT, validade, revogação e validação local.
- [Tracing distribuído](../../assuntos/observabilidade-e-operacao/06-tracing-distribuido.md): propagar contexto pelo gateway e correlacionar a requisição.
- [Descoberta de serviços](../../assuntos/infraestrutura-e-runtime/23-descoberta-de-servicos.md): como o gateway encontra instâncias saudáveis.

## Referências

**Sites/guias de referência**
- Microsoft, "API gateways", Azure Architecture Center — https://learn.microsoft.com/en-us/azure/architecture/microservices/design/gateway — embasa: padrões de roteamento, agregação e offloading de preocupações transversais; problemas de falar direto com serviços; opções (proxy reverso, ingress de malha, gerenciado) e gestão de mudanças de configuração.
- Hello Interview, "API Gateway" (deep dive) — https://hellointerview.com/learn/system-design/deep-dives/api-gateway — embasa: ciclo de vida da requisição (validação, middleware, roteamento, transformação, cache opcional), escala horizontal sem estado, gateways regionais com GeoDNS, e o aviso de não esquecer o roteamento.
- Chris Richardson, padrão "API Gateway / Backends for Frontends", microservices.io — https://microservices.io/patterns/apigateway.html — embasa: gateway como ponto único de entrada, composição de APIs, variação BFF por tipo de cliente, custo de complexidade e salto extra, recomendação de implementação reativa para alta carga.
- Envoy, "Global rate limiting" — https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/other_features/global_rate_limiting — embasa: limite global via serviço externo, balde local combinado ao global em dois estágios.

**Blogs**
- Techinterview.org, "System Design: API Gateway Architecture — Kong, AWS API Gateway, Envoy" — https://www.techinterview.org/post/3233474191/system-design-api-gateway-architecture-kong-aws-api-gateway-envoy-authentication-rate-limiting-request-routing-transformation/?format=md — embasa: validação de JWT no gateway, 429 com `Retry-After`, disjuntor, canário por percentual, antipadrões (lógica de negócio, instância única) e ordem de grandeza de 1 a 5 ms por filtro.
- Robin Ali, "Backend System Design Questions" — https://robinali34.github.io/blog_system_design/2025/11/04/backend-system-design-questions — embasa: foco de entrevista em roteamento, limite de taxa, autenticação e versionamento, com alto throughput e baixa latência.
