---
categoria: conceituais
slug: balanceador-l4-vs-l7
titulo: "Qual a diferença entre um load balancer de camada 4 e de camada 7?"
dificuldade: pleno
frequencia: alta
atlas: [escalabilidade-e-performance/13-balanceamento-de-carga, infraestrutura-e-runtime/21-proxies-e-proxy-reverso, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, infraestrutura-e-runtime/24-gateway-de-api, infraestrutura-e-runtime/20-tls-e-gestao-de-certificados, infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao, infraestrutura-e-runtime/18-fundamentos-de-rede-para-aplicacoes, infraestrutura-e-runtime/25-malha-de-servicos]
---

# Qual a diferença entre um load balancer de camada 4 e de camada 7?

## Pergunta

Explique a diferença entre um balanceador de carga de camada 4 e um de camada 7. Em que situações você escolhe cada um?

## Resposta em 30 segundos

O de **camada 4** (transporte) decide com o que está nos cabeçalhos de TCP/UDP: IP e porta de origem e destino. Ele não lê o conteúdo; escolhe um servidor por **conexão** e repassa os bytes. É simples, rápido e serve a qualquer protocolo sobre TCP/UDP (banco, cache, TLS repassado). O de **camada 7** (aplicação) **termina a conexão do cliente**, lê a requisição (método, URL, cabeçalhos, *cookies*) e abre outra conexão até o servidor escolhido. Isso permite **rotear por caminho ou host**, balancear **por requisição** (e não por conexão), terminar TLS, reescrever cabeçalhos, redirecionar e limitar taxa, ao custo de mais processamento por requisição. Minha regra: **L7 para tráfego HTTP/gRPC da aplicação, L4 para TCP puro e como porta de entrada de grande volume**, e em desenhos grandes uso as duas em camadas: L4 na borda (IP estável, escala) e L7 logo atrás (roteamento inteligente).

## Solução recomendada

**Resposta recomendada: decidir pelo que o tráfego exige, com L7 como padrão para HTTP/gRPC e L4 para TCP genérico, combinando as duas em duas camadas quando o volume e a necessidade de roteamento justificam.**

**1. O que cada um enxerga e como encaminha.**
- **L4**: usa informações de transporte, principalmente IP e porta. Encaminha pacotes de ida e volta ao servidor e faz NAT. Em implementações gerenciadas, a escolha do servidor usa um *hash* do fluxo (protocolo, IP e porta de origem e destino; no caso da NLB da AWS, também o número de sequência TCP) e **cada conexão TCP fica presa a um único destino durante toda a vida**. Conexões diferentes do mesmo cliente podem ir a servidores diferentes.
- **L7**: lê a requisição inteira. O balanceador **termina** a conexão do cliente, decide e abre uma conexão nova até o servidor. Por isso pode mandar `/video` para um conjunto de servidores e `/cobranca` para outro, mais protegido. Na ALB da AWS, regras de listener são avaliadas por prioridade e podem usar caminho, host, cabeçalhos, método, parâmetros e IP de origem; também há redirecionamento, resposta fixa e autenticação de usuários antes de rotear.

**2. Tabela de decisão.**

| Critério | L4 | L7 |
|---|---|---|
| Decide com | IP, porta, protocolo de transporte | URL, host, cabeçalhos, *cookies*, método, corpo |
| Unidade de balanceamento | conexão | requisição (ou fluxo HTTP/2) |
| Protocolos | qualquer sobre TCP/UDP | HTTP, HTTPS, gRPC, WebSocket (conforme o produto) |
| Custo por requisição | menor | maior (termina conexão, interpreta) |
| Recursos extras | health checks, ocultar rede interna, fila de conexões, limite de taxa por conexão | tudo do L4 mais reescrita de cabeçalho, redirecionamento, persistência por *cookie*, limite de taxa por requisição, roteamento por conteúdo |
| TLS | pode repassar sem ler ou terminar, conforme o produto | termina e enxerga o conteúdo (e metadados como SNI) |
| Bom para | bancos, caches, brokers, tráfego TLS opaco, entrada de volume muito alto | APIs, sites, microsserviços, gRPC, canário por cabeçalho |

**3. Quando eu escolho cada um.**
- **L7** quando o roteamento depende do conteúdo (várias APIs atrás de um domínio, versão por cabeçalho, canário), quando preciso de métricas por rota/status, de terminação de TLS com regras, de afinidade por *cookie* ou de proteção na camada HTTP (WAF, limitação de taxa por usuário).
- **L4** para serviços que não são HTTP (PostgreSQL, Redis, MQTT), quando o balanceador não deve interpretar o tráfego (TLS fim a fim), quando o requisito é **IP estático**, baixíssima latência extra e muito volume.
- **Duas camadas** em sistemas grandes: um L4 de entrada (IP estável, escala horizontal fácil, absorve picos de conexão) encaminhando para uma frota de L7 (proxies reversos ou gateways), que roteiam por conteúdo para os serviços. Escolha de projeto: a frota L7 pode ser escalada e atualizada sem mexer no IP público.

**4. O caso que separa quem entende: gRPC e HTTP/2.** gRPC multiplexa muitas chamadas numa **única conexão HTTP/2 de longa duração**. Um balanceador L4 decide por conexão, então todas as chamadas daquele cliente seguem para o mesmo servidor; se a carga por conexão varia muito, a distribuição fica desigual (e, escolha de projeto: réplicas novas só recebem tráfego quando alguém abre conexão nova). A documentação do gRPC descreve que o proxy L7 interpreta HTTP/2 e consegue distribuir os fluxos de uma mesma conexão por vários servidores. As saídas são: balanceador L7 que entende HTTP/2, ou balanceamento no cliente (resolver todos os endereços e distribuir as chamadas), possivelmente, como paliativo de projeto, com tempo máximo de vida de conexão no servidor para forçar clientes a reconectar.

**5. Configuração mínima para ilustrar (HAProxy).** O modo é definido por seção; um mesmo processo pode ter L4 para o banco e L7 para a web.

```haproxy
frontend web
    bind :443 ssl crt /etc/certs/site.pem
    mode http
    acl api path_beg /api
    use_backend api_servers if api
    default_backend web_servers

frontend banco
    bind :5432
    mode tcp
    default_backend postgres
```

**6. Custos e riscos do L7 que preciso nomear.** Termina TLS, então guarda chaves e vê dados sensíveis; mais CPU por requisição; é um componente a mais que pode virar gargalo ou ponto único de falha se mal dimensionado; e para chegar ao servidor com o IP real do cliente é preciso cabeçalho (`X-Forwarded-For` ou equivalente) em vez do IP de origem do pacote. Em L4, a preservação do IP de origem depende do produto e do tipo de destino.

```mermaid
flowchart LR
    U[Clientes] --> L4["L4 na borda<br/>IP estático, TCP/TLS"]
    L4 --> L7a["L7 (proxy/gateway) A"]
    L4 --> L7b["L7 (proxy/gateway) B"]
    L7a -->|"/pedidos"| S1[Serviço de pedidos]
    L7a -->|"/pagamentos"| S2[Serviço de pagamentos]
    L7b -->|"/pedidos"| S1
    L7b -->|"/pagamentos"| S2
    U2[Aplicações] -->|"TCP puro"| L4db["L4 interno"] --> DB[(Réplicas de banco)]
```

## Exemplo

Uma loja tem três serviços atrás de `api.exemplo.com`: catálogo, carrinho e pagamentos, além de um Redis e um Postgres.

- Um **L7** (ALB, Envoy, NGINX ou HAProxy em modo HTTP) termina TLS e roteia `/catalogo/*`, `/carrinho/*` e `/pagamentos/*` para grupos de servidores diferentes. Faz *health check* HTTP em `/saude` por grupo, e o canário de pagamentos recebe 5% por regra de peso, tudo sem mudar o cliente.
- O tráfego dos serviços até o Postgres e o Redis passa por **L4** (modo TCP): não há o que interpretar, e o importante é distribuir conexões e tirar réplicas doentes.
- O time de parceiros precisa **liberar IPs fixos** em seus firewalls: um **L4 com IPs estáticos** na frente da frota L7 resolve, e a frota L7 pode ser trocada sem avisar os parceiros.
- Os serviços internos conversam por gRPC: ao descobrir que três réplicas recebem 100% do tráfego e as novas ficam paradas, a equipe troca o balanceamento por conexão (L4) por L7 com HTTP/2 ou por balanceamento no cliente.

## Quando usar e quando evitar

- **Use L7** para APIs e sites com roteamento por conteúdo, canário, autenticação na entrada, observabilidade por rota e gRPC.
- **Evite L7** onde o tráfego não é HTTP, onde o balanceador não pode ter acesso aos dados (TLS fim a fim) ou onde cada microssegundo de latência e cada milhão de conexões por segundo importa mais que o roteamento.
- **Use L4** para TCP/UDP genéricos, bancos e caches, IP estático e entrada de volume muito alto.
- **Evite L4** quando precisa distribuir **requisições** (gRPC, HTTP/2 de longa duração) ou rotear por caminho, host ou cabeçalho.
- **Evite o excesso**: uma camada L7 bem dimensionada já resolve a maioria dos sistemas pequenos; só acrescente L4 na frente quando houver motivo (IP fixo, escala de conexões, protocolo não HTTP).

## Pegadinhas

- **"Camada 7 é mais lenta" não é regra absoluta.** A diferença existe (L7 faz mais por requisição), mas em hardware moderno a distância pode ser pequena; decida por funcionalidade primeiro.
- **L4 não é "sem TLS".** Um L4 pode repassar TLS sem ler, ou, em alguns produtos, terminar TLS no listener; o que ele não faz é rotear pelo conteúdo HTTP.
- **Balancear por conexão não é balancear por carga** quando uma conexão leva muitas requisições (HTTP/2, gRPC, conexões persistentes de banco): a distribuição fica desigual.
- **Afinidade de sessão** (*sticky*) por *cookie* só é possível em L7; em L4 só por IP de origem, que quebra atrás de NAT corporativo.
- **O balanceador também é ponto de falha**: precisa de redundância (várias instâncias/zonas) e *health checks* bem calibrados (superficial para tirar nó morto, profundo com cuidado para não derrubar a frota inteira por falha de dependência).
- **IP do cliente**: atrás de L7 o servidor vê o IP do balanceador; use cabeçalho e só confie nele quando vem do proxy de confiança.
- **Camadas do modelo OSI são aproximação.** Produtos reais misturam (por exemplo, balanceador de camada 3 com recursos de L7 em alguns casos); explique pelo que o componente de fato lê.

## Follow-ups do entrevistador

- **Como o balanceador sabe que um servidor morreu?** → *Health checks* ativos (TCP: porta aceita conexão; HTTP: `GET /saude` retorna 200) e, em alguns produtos, detecção passiva por erros. Só encaminha para alvos saudáveis.
- **Que algoritmos existem?** → Rodízio (*round robin*), menos conexões ou menos requisições em andamento, *hash* por IP ou chave (afinidade), ponderado. A ALB, por exemplo, permite rodízio ou "menos requisições pendentes" por grupo de destino.
- **Dá para terminar TLS em L4?** → Depende do produto: a NLB da AWS tem listener TLS e pode terminar; um L4 puro repassa os bytes cifrados sem enxergar nada.
- **Por que gRPC desbalanceia com L4?** → Uma conexão HTTP/2 carrega muitas chamadas e L4 decide por conexão; use L7 que entende HTTP/2 ou balanceamento no cliente.
- **Onde entra o API gateway?** → É um L7 com responsabilidades de borda de API (autenticação, limite de taxa, transformação); costuma ficar atrás de um L4/L7 de entrada.
- **E o *service mesh*?** → Coloca proxies L7 ao lado de cada serviço, o que dá balanceamento por requisição entre serviços internos sem depender do balanceador de borda.
- **Como evitar que o balanceador seja ponto único de falha?** → Várias instâncias em zonas diferentes atrás de um endereço único (DNS com várias entradas, IP anycast ou IP flutuante) e capacidade para perder uma zona.

## Ligações com o Atlas

- [Balanceamento de carga](../../assuntos/escalabilidade-e-performance/13-balanceamento-de-carga.md): algoritmos, afinidade e escolha de camada.
- [Proxies e proxy reverso](../../assuntos/infraestrutura-e-runtime/21-proxies-e-proxy-reverso.md): o que um proxy L7 faz entre cliente e servidor.
- [Entrada de tráfego e borda](../../assuntos/infraestrutura-e-runtime/22-entrada-de-trafego-e-borda.md): onde L4 e L7 se posicionam na entrada do sistema.
- [Gateway de API](../../assuntos/infraestrutura-e-runtime/24-gateway-de-api.md): L7 com responsabilidades de API.
- [TLS e gestão de certificados](../../assuntos/infraestrutura-e-runtime/20-tls-e-gestao-de-certificados.md): terminação de TLS e onde guardar as chaves.
- [Verificações de saúde e prontidão](../../assuntos/infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao.md): como o balanceador decide quem recebe tráfego.
- [Fundamentos de rede para aplicações](../../assuntos/infraestrutura-e-runtime/18-fundamentos-de-rede-para-aplicacoes.md): conexões TCP, portas e o que cada camada enxerga.
- [Malha de serviços](../../assuntos/infraestrutura-e-runtime/25-malha-de-servicos.md): balanceamento L7 por requisição entre serviços internos.

## Referências

**Sites/guias de referência**
- AWS, "What is a Network Load Balancer?" (Elastic Load Balancing) — https://docs.aws.amazon.com/elasticloadbalancing/latest/network/introduction.html — embasa: balanceador de camada 4, *hash* de fluxo, conexão fixa a um destino, IP estático e listener TLS.
- AWS, "What is an Application Load Balancer?" — https://docs.aws.amazon.com/elasticloadbalancing/latest/application/introduction.html — embasa: balanceador de camada 7, regras por caminho, host, cabeçalho, redirecionamento, autenticação e algoritmos por grupo de destino.
- AWS, comparação entre balanceadores de aplicação, rede e gateway — https://aws.amazon.com/compare/the-difference-between-the-difference-between-application-network-and-gateway-load-balancing/ — embasa: camada OSI, o que cada um inspeciona e protocolos suportados.
- gRPC, "gRPC Load Balancing" — https://grpc.io/blog/grpc-load-balancing/ — embasa: proxy L3/L4 versus L7 e balanceamento no cliente para gRPC.
- donnemartin, *system-design-primer* (seção de balanceador de carga) — https://github.com/donnemartin/system-design-primer — embasa: L4 usa IP e porta e faz NAT; L7 termina a conexão e lê cabeçalhos e *cookies*; custo relativo.

**Blogs**
- HAProxy, "Layer 4 and layer 7 proxy mode" — https://www.haproxy.com/blog/layer-4-and-layer-7-proxy-mode — embasa: diferenças de capacidades entre modo TCP e HTTP, uso de cada um e configuração por seção.
