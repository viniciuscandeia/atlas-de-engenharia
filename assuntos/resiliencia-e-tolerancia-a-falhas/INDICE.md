---
assunto: "resiliencia-e-tolerancia-a-falhas"
resumo: "Como projetar sistemas distribuídos que continuam úteis sob falha: modos de falha, cascata e sobrecarga, timeouts, retentativas, idempotência, isolamento, redundância, failover, recuperação, multi-região, desastre e verificação por experimento."
quando_ler: "Ao definir meta de disponibilidade, projetar ou revisar chamadas entre serviços (timeout, retentativa, circuit breaker, bulkhead), proteger contra sobrecarga, dimensionar redundância e reserva, planejar failover, recuperação de desastre ou multi-região, investigar incidente em cascata ou planejar teste de falhas."
---

# Resiliência e tolerância a falhas: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Os tópicos trazem regras numeradas, tabela de decisões, checklist, antipadrões e exemplo em pseudocódigo.

## Regras-núcleo

1. DEVE tratar toda chamada remota como capaz de falhar e de ter resultado desconhecido; definir meta de disponibilidade por fluxo crítico, nunca 100%, porque o serviço não supera a interseção de suas dependências críticas e o custo cresce de forma não linear por nove. Ver [01](01-fundamentos-de-resiliencia-e-confiabilidade.md).
2. DEVE catalogar modos de falha por ponto de integração (parada, lentidão, falha cinzenta, partição, esgotamento, configuração, dado envenenado) com detecção e resposta, porque lentidão prende recursos de quem chama e é pior que dependência fora do ar. Ver [02](02-modos-de-falha-em-sistemas-distribuidos.md), [21](21-analise-de-modos-de-falha-e-composicao-de-padroes.md).
3. DEVE atacar o laço sustentador, não só o gatilho, e medir vazão útil (sucesso dentro do prazo do cliente), porque realimentação positiva mantém o sistema em estado ruim depois que a causa some. Ver [03](03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md).
4. DEVE definir timeout explícito em toda chamada que cruza processo, com prazo absoluto na borda, propagado como tempo restante e com cancelamento do trabalho abandonado, porque espera sem limite esgota threads e conexões. Ver [04](04-timeouts-e-propagacao-de-prazos.md).
5. DEVE retentar só falha transitória, em uma única camada da pilha, com backoff exponencial, teto, jitter, limite por requisição e orçamento global (~10%), porque retentativa em camadas multiplica a carga (3^5 = 243x) e vira tempestade. Ver [05](05-retentativas-backoff-e-jitter.md).
6. DEVE retentar operação com efeito colateral só se for idempotente (estado-alvo ou identificador do cliente reutilizado, gravado atomicamente com o efeito, com janela de retenção), porque retentativa sem idempotência transforma falha ambígua em duplicidade de negócio. Ver [06](06-idempotencia-conceito.md).
7. DEVERIA proteger chamada síncrona com circuit breaker por taxa de erro em janela com volume mínimo, contando só erro de infraestrutura, timeout e lentidão, com sondas limitadas, porque dá folga ao chamado e evita gastar recursos em chamada condenada. Ver [07](07-circuit-breaker.md).
8. DEVE limitar concorrência por dependência de saída (bulkhead), com rejeição rápida ao exceder, filas limitadas por tamanho e idade e capacidade reservada ao tráfego crítico, porque um recurso compartilhado vira parada geral. Ver [08](08-bulkhead-e-isolamento-de-recursos.md).
9. DEVERIA limitar o raio de impacto por células independentes atrás de roteador mínimo e shuffle sharding quando o serviço for multiusuário, com implantação em ondas, porque uma falha deve atingir fração pequena e conhecida dos usuários. Ver [09](09-arquitetura-celular-e-reducao-do-raio-de-impacto.md).
10. DEVE combinar rate limiting por chamador, load shedding por saturação e limite de concorrência, rejeitando cedo e barato e lançando em modo de observação, porque cada mecanismo cobre um modo de falha distinto e rejeição tardia mantém o custo. Ver [10](10-algoritmos-de-rate-limiting.md), [11](11-rate-limiting-como-protecao.md), [12](12-load-shedding.md).
11. DEVE classificar dependências em críticas e opcionais e degradar com resposta alternativa declarada; EVITAR fallback sobre a mesma fonte compartilhada e falhar fechado quando o erro for irreversível, porque fallback é modo raro e sem teste que vira a causa do incidente. Ver [13](13-degradacao-graciosa-e-fallbacks.md).
12. DEVE manter o plano de dados servindo com estado local e capacidade já provisionada, sem chamar o plano de controle por requisição nem criar recursos durante a falha, porque a recuperação precisa ser redirecionamento. Ver [14](14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md).
13. DEVE eliminar pontos únicos de falha com cópias realmente independentes, dimensionando a reserva por domínio de falha (3 domínios: cerca de 50% de excesso), porque causa comum (versão, configuração, deploy) entra em série e anula a redundância. Ver [15](15-redundancia-e-dominios-de-falha.md).
14. DEVE tratar o veredito do detector como suspeita, cercar o antigo primário antes de promover e limitar a frequência de failover, porque sem cerca há split-brain e sem histerese há oscilação. Ver [16](16-deteccao-de-falhas-e-failover.md).
15. DEVE projetar partida e recuperação pelo mesmo caminho (crash-only), reentrar tráfego em degraus com jitter e separar verificação de vida de aptidão, porque reinício em massa e cache frio derrubam o que acabou de voltar. Ver [17](17-recuperacao-rapida-e-software-crash-only.md).
16. DEVE derivar RTO e RPO de análise de impacto no negócio, manter cópia imutável em domínio separado (replicação não é backup) e exercitar a recuperação medindo RTO e RPO reais; só adotar multi-região com requisito explícito, porque objetivo não comprovado é suposição. Ver [19](19-recuperacao-de-desastre-rto-e-rpo.md), [18](18-arquitetura-multi-regiao.md).
17. DEVERIA verificar a resiliência por experimentos com hipótese, raio de impacto limitado e aborto automático, e compor os padrões na ordem correta, proporcionais à criticidade, porque padrão não testado ou mal encadeado falha na hora em que importa. Ver [20](20-chaos-engineering.md), [21](21-analise-de-modos-de-falha-e-composicao-de-padroes.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Fundamentos de resiliência e confiabilidade](01-fundamentos-de-resiliencia-e-confiabilidade.md) | Defeito, erro e falha; disponibilidade e aritmética de nove; falha como estado normal | Definir meta de disponibilidade, dimensionar dependências críticas |
| 02 | [Modos de falha em sistemas distribuídos](02-modos-de-falha-em-sistemas-distribuidos.md) | Catálogo: parada, lentidão, falha cinzenta, partições, correlação, esgotamento, configuração | Revisar chamada entre processos, montar lista de falhas a tratar |
| 03 | [Falhas em cascata, sobrecarga e metaestabilidade](03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md) | Propagação por realimentação positiva, vazão útil, estados metaestáveis, saída | Cadeias de serviços, runbook de sobrecarga, incidente que não passa |
| 04 | [Timeouts e propagação de prazos](04-timeouts-e-propagacao-de-prazos.md) | Tipos de timeout, valor por percentil, prazo absoluto propagado, cancelamento | Definir timeouts, chamadas encadeadas, threads acumuladas |
| 05 | [Retentativas, backoff e jitter](05-retentativas-backoff-e-jitter.md) | Classificação de falhas, backoff, jitter, orçamento, camada única | Política de cliente, tempestade de retentativas |
| 06 | [Idempotência como conceito](06-idempotencia-conceito.md) | Definição, estratégias, efeitos externos, janela de validade | Operação que muda estado e será retentada, duplicidade após timeout |
| 07 | [Circuit breaker](07-circuit-breaker.md) | Estados, critérios, janelas, granularidade, sondagem, limitação adaptativa | Proteger chamada síncrona, circuito que abre demais ou oscila |
| 08 | [Bulkhead e isolamento de recursos](08-bulkhead-e-isolamento-de-recursos.md) | Semáforo, pool, filas limitadas, dimensionamento, crítico x não crítico | Várias dependências, separar prioridades, limites de concorrência |
| 09 | [Arquitetura celular e raio de impacto](09-arquitetura-celular-e-reducao-do-raio-de-impacto.md) | Células, roteador fino, partição, migração, shuffle sharding | Serviço multiusuário que precisa limitar impacto de falha ou deploy |
| 10 | [Algoritmos de rate limiting](10-algoritmos-de-rate-limiting.md) | Balde de fichas, balde furado, janelas, GCRA, concorrência, distribuição | Escolher ou implementar limitador local ou distribuído |
| 11 | [Rate limiting como proteção](11-rate-limiting-como-protecao.md) | Chave, camadas, valor do limite, limitação no cliente, falha do limitador | Decidir quem consome quanto, proteger dependência frágil |
| 12 | [Load shedding e controle de admissão](12-load-shedding.md) | Descarte por prioridade e prazo, filas, limites adaptativos | Entrada de serviço sujeito a sobrecarga, serviço que cai em picos |
| 13 | [Degradação graciosa e fallbacks](13-degradacao-graciosa-e-fallbacks.md) | Dependências críticas x opcionais, respostas alternativas, aberto x fechado | Desenhar resposta quando dependência falha, propor plano B |
| 14 | [Estabilidade estática e planos de controle e de dados](14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md) | Plano de dados autônomo, trabalho constante, bimodalidade, partida a frio | Separar administração de operação, distribuir configuração, automatizar recuperação |
| 15 | [Redundância e domínios de falha](15-redundancia-e-dominios-de-falha.md) | SPOF, domínios, ativa/morna/fria, N+1, independência real | Definir instâncias, zonas e reserva, achar pontos únicos |
| 16 | [Detecção de falhas e failover](16-deteccao-de-falhas-e-failover.md) | Batimento, detectores adaptativos, verificação de saúde, cerca, failback | Verificações de saúde, promoção de réplica, redirecionamento |
| 17 | [Recuperação rápida e crash-only](17-recuperacao-rapida-e-software-crash-only.md) | Crash-only, microrreinício, partida a frio, reentrada gradual | Reinício automático, aquecimento, estado que sobrevive à queda |
| 18 | [Arquitetura multi-região](18-arquitetura-multi-regiao.md) | Topologias, roteamento, afinidade, evacuação, reserva, residência de dados | Decidir se sobrevive à perda de região, ativo-passivo x ativo-ativo |
| 19 | [Recuperação de desastre, RTO e RPO](19-recuperacao-de-desastre-rto-e-rpo.md) | Objetivos por impacto, estratégias, plano, exercícios | Definir RTO e RPO, escolher cópia ou reserva, planejar exercício |
| 20 | [Chaos engineering e injeção de falhas](20-chaos-engineering.md) | Hipótese, raio de impacto, aborto, game days | Planejar verificação da resiliência, experimento em produção |
| 21 | [Análise de modos de falha e composição de padrões](21-analise-de-modos-de-falha-e-composicao-de-padroes.md) | FMA, ordem de composição dos padrões, proporcionalidade, prontidão | Fechar ou revisar desenho, encadear padrões em chamada remota |

## Ordem de leitura sugerida

- Sistema novo: 01, 02, 21, 04, 05, 06, 08, 13, 15, 19.
- Chamada entre serviços instável ou lenta: 04, 05, 06, 07, 08, 21.
- Pico de carga, serviço que "fica lento e cai": 03, 12, 11, 10, 05, 17.
- Incidente em cascata ou que não passa após a correção: 03, 02, 05, 12, 17, 14.
- Meta de disponibilidade e dimensionamento de redundância: 01, 15, 14, 16, 18.
- Failover, réplica ou verificação de saúde: 16, 02, 15, 17, 14.
- Plano de desastre ou multi-região: 19, 18, 15, 14, 16, 20.
- Serviço multiusuário (isolamento entre clientes): 09, 08, 11, 10, 12.
- Verificar o que já existe: 21, 20, 02, 13.

## Bibliografia essencial

Livros:

- Beyer et al. (org.), Site Reliability Engineering, capítulos sobre risco, cascata, sobrecarga, integridade de dados e testes. https://sre.google/sre-book/addressing-cascading-failures/ , https://sre.google/sre-book/handling-overload/ , https://sre.google/sre-book/embracing-risk/
- Nygard, Release It!, 2ª ed., antipadrões e padrões de estabilidade. https://pragprog.com/titles/mnee2/release-it-second-edition/
- Kleppmann, Designing Data-Intensive Applications, caps. 8 e 9. https://dataintensive.net/
- Google, Building Secure and Reliable Systems, caps. 8 e 9. https://google.github.io/building-secure-and-reliable-systems/raw/ch08.html

Artigos:

- Bronson et al., Metastable Failures in Distributed Systems. https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf
- Treynor et al., The Calculus of Service Availability. https://sre.google/static/pdf/calculus_of.pdf
- Huang et al., Metastable Failures in the Wild. https://www.usenix.org/system/files/osdi22-huang-lexiang.pdf
- Huang et al., Gray Failure. https://www.microsoft.com/en-us/research/wp-content/uploads/2017/06/paper-1.pdf
- Candea e Fox, Crash-Only Software. https://www.usenix.org/legacy/events/hotos03/tech/full_papers/candea/candea.pdf
- Fox e Brewer, Harvest, Yield, and Scalable Tolerant Systems. https://users.ece.cmu.edu/%7Eadrian/731-sp04/readings/FB-cap.pdf
- Alquraan et al., An Analysis of Network-Partitioning Failures. https://www.usenix.org/system/files/osdi18-alquraan.pdf
- Cook, How Complex Systems Fail. https://how.complexsystems.fail/
- Basiri et al., Chaos Engineering. https://arxiv.org/abs/1702.05843

Guias e blogs de referência:

- Amazon Builders' Library, timeouts, retentativas e jitter. https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter
- Amazon Builders' Library, load shedding. https://builder.aws.com/content/3Eun1EEyX6p2e3VYNyRLSJzLuMV/using-load-shedding-to-avoid-overload
- Amazon Builders' Library, estabilidade estática. https://builder.aws.com/content/3K9SiqiJ369TGkkGzqPM95BuYWI/static-stability-using-availability-zones
- Brooker, retentativas e orçamento. https://brooker.co.za/blog/2022/02/28/retries.html
- Stripe, rate limiters. https://stripe.com/blog/rate-limiters
- Azure Architecture Center, padrões de resiliência (circuit breaker, bulkhead, retry, throttling). https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker
- Princípios do caos. https://principlesofchaos.org/

Registro completo das fontes abertas por tópico: `_pesquisa/fontes/resiliencia-e-tolerancia-a-falhas.md`.
