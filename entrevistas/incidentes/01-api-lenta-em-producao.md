---
categoria: incidentes
slug: api-lenta-em-producao
titulo: "A API ficou lenta em produção: como você investiga?"
dificuldade: pleno
frequencia: alta
atlas: [observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento, observabilidade-e-operacao/06-tracing-distribuido, observabilidade-e-operacao/18-gestao-de-incidentes, observabilidade-e-operacao/20-debugging-em-producao, escalabilidade-e-performance/04-metodologias-de-analise-de-desempenho, banco-de-dados/10-otimizacao-de-consultas, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, entrega-continua/12-rollback-e-roll-forward]
---

# A API ficou lenta em produção: como você investiga?

## Cenário

São 14h20. O canal de suporte avisa que "o app está lento". O painel mostra a latência p95 do serviço de pedidos passando de 180 ms para 2,4 s nos últimos 20 minutos; a taxa de erros ainda é baixa (0,4%), mas começam a aparecer `504` no balanceador. Você é o responsável de plantão. Não há acusação de causa: pode ser código, banco, dependência, rede ou carga.

A pergunta mede se o candidato **segue um método** (conter o dano, delimitar o problema, formular hipóteses testáveis, verificar a recuperação) ou se "sai chutando" (reinicia tudo, aumenta a máquina, culpa o banco).

## Perguntas a fazer

Antes de tocar em qualquer coisa, delimite o problema. Cada resposta elimina uma família de causas:

- **Quem sente?** Todos os usuários ou um recorte (um tenant, uma região, uma versão do app, um endpoint)? Recorte pequeno sugere dado, rota ou cliente específico; tudo lento sugere recurso compartilhado.
- **Quando começou e como?** Degrau súbito (mudança, expiração, falha de dependência) ou rampa (vazamento, crescimento de fila, dado acumulando)?
- **O que mudou?** Deploy, flag, migração, configuração, certificado, campanha de marketing, job em lote, escala do cluster. A mudança mais recente é a hipótese de maior probabilidade.
- **É lentidão ou erro?** Latência alta com erro baixo aponta para fila e espera; erro alto com latência baixa aponta para falha rápida (dependência fora).
- **Qual percentil?** Média alta com p50 normal não existe; p99 alto com p50 normal indica cauda (ver o caso [A latência p99 subiu e a média não](./18-latencia-p99-sobe-media-nao.md)).
- **Qual o impacto no negócio?** Define a urgência e se vale uma mitigação que degrade funcionalidade.
- **Alguma dependência anuncia incidente?** Página de status do provedor de nuvem, do gateway de pagamento, do banco gerenciado.

## Mitigação imediata

Princípio do livro de SRE do Google: o primeiro objetivo é **estancar o sangramento**, não achar a causa. Desviar tráfego, descartar carga ou desligar um subsistema, preservando evidências (logs e métricas) para depois. Ordem prática, da ação mais barata e reversível para a mais invasiva:

1. **Declarar o incidente** e abrir a sala de guerra: um comandante, um canal, um relógio. Quem investiga não é quem comunica.
2. **Se houve mudança correlacionada, reverter.** `kubectl rollout undo deployment/pedidos` ou desligar a feature flag responsável. Rollback de código não desfaz migração de banco: confirme antes.
3. **Se há saturação clara, ganhar folga:** aumentar réplicas (`kubectl scale deployment/pedidos --replicas=12`), desde que o gargalo não seja o banco (mais instâncias contra um banco saturado piora).
4. **Proteger o que funciona:** ativar *load shedding* ou limite de taxa em rotas não críticas, desligar funcionalidade cara (recomendações, busca com ordenação complexa), servir resposta em cache ou degradada.
5. **Retirar a instância ruim.** Se a lentidão está em um nó, tirá-lo do balanceador em vez de investigar com ele recebendo tráfego.
6. **Não reiniciar às cegas.** Reiniciar apaga a evidência (heap, threads, conexões) e frequentemente volta ao mesmo estado. Se for inevitável, antes capture *thread dump*/perfil de uma instância.
7. **Comunicar** o status (impacto, hipótese, próximo update em 15 min).

## Diagnóstico

Método: os **quatro sinais dourados** (latência, tráfego, erros, saturação) dizem *onde olhar*; o **USE** de Brendan Gregg (utilização, saturação, erros por recurso) diz *qual recurso*; o **tracing** diz *em que etapa a requisição gasta o tempo*. Pergunte "o quê, onde e por quê" e **bisseccione**: divida o caminho cliente → borda → serviço → dependências ao meio e veja de que lado a lentidão está.

Primeiro corte (2 minutos): o tempo está **dentro do serviço** ou **esperando alguém**? Em um trace de requisição lenta, compare a duração do span do serviço com a soma dos spans filhos (banco, cache, HTTP externo). Se quase todo o tempo está em um span filho, o problema é a dependência; se está no próprio span, é CPU, GC, lock ou fila interna.

Hipóteses, da mais provável para a menos provável, com o sinal que confirma:

| # | Hipótese | Sinal / comando que confirma |
|---|---|---|
| 1 | **Mudança recente** (deploy, flag, config, migração) | Linha do tempo de deploys sobreposta ao gráfico de latência; degrau coincide com o horário; `kubectl rollout history deployment/pedidos` |
| 2 | **Banco lento** (consulta sem índice, plano mudou, lock, N+1) | Span do banco domina o trace; `SELECT pid, now()-query_start AS dur, wait_event_type, query FROM pg_stat_activity WHERE state <> 'idle' ORDER BY dur DESC;` e `EXPLAIN (ANALYZE, BUFFERS)` da consulta suspeita; slow query log; muitas consultas idênticas por requisição indica N+1 |
| 3 | **Pool de conexões esgotado** (banco, HTTP) | Métrica de espera por conexão do pool crescendo, latência alta com CPU baixa; `pg_stat_activity` perto de `max_connections`; threads bloqueadas esperando conexão no *thread dump* |
| 4 | **Dependência externa lenta** (pagamento, serviço interno) | Span do cliente HTTP longo; latência e erro da própria dependência no painel dela; timeouts sem circuit breaker acumulando threads |
| 5 | **Saturação do serviço** (CPU, memória, GC, threads) | `kubectl top pods`, `vmstat 1` (fila de execução `r` maior que o número de CPUs), tempo de pausa do GC, uso de memória subindo até o limite do contêiner, *throttling* de CPU do cgroup |
| 6 | **Pico de tráfego ou tempestade de retentativas** | Taxa de requisições acima do normal; razão requisições/usuários subindo (retentativas), mesmo cliente repetindo; falha em cascata |
| 7 | **Rede ou DNS** | `curl -o /dev/null -s -w 'dns=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\n' https://api/..`; `mtr`; retransmissões em `ss -ti`; latência de resolução no CoreDNS |
| 8 | **Disco ou vizinho barulhento** | `iostat -x 1` com `%util` e `await` altos; uso de CPU *steal* em `vmstat`; mesma lentidão em todas as aplicações do nó |

Condução: abra **uma hipótese por vez**, defina antes qual resultado a refuta e anote a ação e o horário. Resultado negativo também conta: "não é o banco" elimina um ramo e evita refazer a verificação. Cuidado com efeitos colaterais da própria investigação (log em nível `debug` em produção pode piorar a lentidão).

## Causas raiz comuns

- Consulta nova ou plano de execução que mudou após atualização de estatísticas, volume de dados ou migração (índice faltando, `seq scan`).
- **N+1** introduzido em um *refactor* de ORM: uma consulta vira centenas por requisição e só dói com dado real.
- Pool de conexões pequeno demais ou conexões vazadas; a lentidão aparece como fila, não como CPU.
- Chamada síncrona a dependência sem *timeout* ou com timeout maior que o orçamento da requisição.
- Retentativas sem *backoff* e sem limite amplificando uma degradação pequena em sobrecarga total.
- Cache frio ou invalidado em massa (deploy que limpou o cache), com *stampede* sobre o banco.
- Vazamento de memória levando a GC contínuo; job em lote concorrente competindo por I/O.
- Limite de recursos do contêiner (CPU *throttling*) abaixo da necessidade real.

## Solução recomendada

**Decisão**: um roteiro fixo, **mitigar primeiro com a ação reversível mais barata, delimitar o escopo por métricas e traces, e só então atacar a causa raiz com uma hipótese por vez**; depois, corrigir na origem e provar a recuperação com os mesmos indicadores que acusaram o problema.

```mermaid
flowchart TD
    A[Alerta: latência acima do SLO] --> B[Declarar incidente e delimitar<br/>quem, quando, o que mudou]
    B --> C{Mudança recente<br/>correlaciona?}
    C -- sim --> D[Reverter deploy ou flag]
    C -- não --> E{Saturação óbvia?}
    E -- sim --> F[Ganhar folga: escalar o que não é gargalo,<br/>desligar o caro, shed load]
    E -- não --> G[Trace de requisição lenta]
    D --> G
    F --> G
    G --> H{Onde está o tempo?}
    H -- span de banco --> I[pg_stat_activity, EXPLAIN, locks, N+1]
    H -- span externo --> J[Timeout, circuit breaker, fallback]
    H -- no próprio serviço --> K[USE: CPU, GC, threads, pool, fila]
    I --> L[Corrigir causa raiz]
    J --> L
    K --> L
    L --> M[Verificar: p95 e p99 de volta ao SLO<br/>por janela combinada]
    M --> N[Postmortem sem culpa + guardrails]
```

Aplicando ao exemplo (p95 de 2,4 s, banco com span dominante): o deploy das 13h50 incluiu uma nova tela de listagem. O `pg_stat_activity` mostra a mesma consulta 300 vezes por requisição (N+1) e a CPU do banco em 95%. **Mitigação**: desligar a flag da tela nova (latência cai em 2 minutos). **Correção definitiva**: trocar o laço de consultas por uma única consulta com `JOIN` (ou `WHERE id = ANY($1)`), adicionar um teste que falha se o número de consultas por requisição passa de um limite, e reativar a flag gradualmente (5%, 25%, 100%) com a latência como critério de avanço.

**Verificação**: considere resolvido só quando o indicador voltou ao nível normal por uma janela acordada (por exemplo 30 minutos com carga normal), não quando "um teste passou".

## Prevenção

- **SLO de latência com alerta por taxa de queima** (ex.: p95 < 300 ms em 99% das janelas de 5 min). Alerte em sintoma (latência, erro), use causa (CPU, pool) como painel de apoio.
- **Traces com amostragem** que preserve as requisições lentas, e um ID de correlação em logs, para ligar sintoma e causa em minutos.
- **Painel padrão por serviço** com os quatro sinais dourados, saturação do pool de conexões e latência das dependências.
- **Deploy progressivo** (canário, flag) com análise automática de latência e reversão automática quando passa do limite.
- **Testes de desempenho no pipeline** e teste que conta consultas por requisição para pegar N+1.
- **Timeouts** menores que o orçamento da requisição, *circuit breaker*, retentativas com *backoff* e jitter e **limite de retentativas**.
- **Runbook** com os comandos acima e **postmortem sem culpa** registrando também as hipóteses descartadas.

## Erros comuns

- Reiniciar ou escalar às cegas sem delimitar o escopo, perdendo evidência (ou piorando um banco saturado).
- Procurar a causa raiz antes de estancar o dano com um rollback que levaria 2 minutos.
- Olhar só a média ou só CPU. Latência com CPU baixa quase sempre é espera (pool, lock, dependência).
- Testar várias hipóteses ao mesmo tempo e não saber qual mudança resolveu.
- Confundir correlação com causa: um pico de erros no mesmo horário é pista, não prova.
- Aumentar `timeout` ou número de retentativas para "resolver", amplificando a sobrecarga.
- Dar o incidente por encerrado sem verificar o indicador de usuário e sem postmortem.

## Follow-ups do entrevistador

- **A lentidão é só em um endpoint. E agora?** → Compare o trace desse endpoint com o de um rápido; costuma ser consulta específica, dado grande de um cliente ou dependência exclusiva dele. Filtre a latência por rota e por tenant.
- **Tudo parece normal nos dashboards, mas usuários reclamam.** → Meça do ponto de vista do usuário (monitoramento sintético e métricas no cliente), verifique percentis altos (p99) e regiões ou versões específicas; a métrica agregada pode estar escondendo o recorte.
- **O rollback não resolveu.** → A mudança não era a causa, ou o estado já foi alterado (cache frio, migração, fila acumulada). Volte à bisseção e olhe dados e dependências.
- **Como saber se é o banco ou a aplicação?** → Compare o tempo do span da consulta no trace com o tempo da própria execução no banco (`EXPLAIN ANALYZE`, slow log). Se a consulta é rápida no banco mas lenta no serviço, o atraso é pool, rede ou serialização.
- **Escalar horizontalmente resolve?** → Só se o gargalo é CPU ou threads do serviço. Se for banco ou lock, mais instâncias aumentam a contenção.
- **Como evitar que se repita?** → SLO com alerta, deploy progressivo com reversão automática, teste de regressão de desempenho e postmortem com ações com dono e prazo.

## Ligações com o Atlas

- [Seleção de sinais de monitoramento](../../assuntos/observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento.md): quais sinais olhar primeiro (golden signals, RED, USE).
- [Tracing distribuído](../../assuntos/observabilidade-e-operacao/06-tracing-distribuido.md): descobrir em qual span a requisição gasta o tempo.
- [Gestão de incidentes](../../assuntos/observabilidade-e-operacao/18-gestao-de-incidentes.md): papéis, comunicação e a postura "mitigar antes de diagnosticar".
- [Debugging em produção](../../assuntos/observabilidade-e-operacao/20-debugging-em-producao.md): investigar sem piorar o sistema.
- [Metodologias de análise de desempenho](../../assuntos/escalabilidade-e-performance/04-metodologias-de-analise-de-desempenho.md): USE, bisseção e hipótese-teste.
- [Otimização de consultas](../../assuntos/banco-de-dados/10-otimizacao-de-consultas.md): planos de execução, índices e N+1.
- [Falhas em cascata e sobrecarga](../../assuntos/resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md): por que retentativas e escala cega agravam o incidente.
- [Rollback e roll-forward](../../assuntos/entrega-continua/12-rollback-e-roll-forward.md): quando reverter é seguro e quando a migração impede.

## Referências

**Livros**
- Beyer et al., *Site Reliability Engineering*, cap. "Effective Troubleshooting" — https://sre.google/sre-book/effective-troubleshooting/ — embasa: estancar o sangramento primeiro, método hipótese-teste, bisseção, "o quê/onde/por quê", resultados negativos, registrar cada ação.
- Beyer et al., *Site Reliability Engineering*, cap. "Monitoring Distributed Systems" — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: quatro sinais dourados, latência de sucesso separada da de erro, percentis em vez de média, alertar por sintoma.

**Blogs**
- Akhil Mittal, "Scenario-Based Debugging Interview Questions for SRE" — https://dev.to/akhil_mittal/scenario-based-debugging-interview-questions-for-sre-1ol2 — embasa: ordem de investigação (dashboards, logs, rede, banco, escala, correção, postmortem) para o cenário de API lenta.

**Sites/guias de referência**
- Brendan Gregg, "The USE Method" — https://www.brendangregg.com/usemethod.html — embasa: utilização, saturação e erros por recurso; saturação como fila.
- Atypical Esper, "Production Engineering" (Dev Atlas) — https://atypicalesper.github.io/dev-atlas/engineering/08-system-design/03-sde3-senior-topics/02-production-engineering — embasa: medir p50/p95/p99 antes de otimizar, separar CPU/I/O/dependência, N+1 e `EXPLAIN ANALYZE`.
- Webasha, "DevOps interview: production troubleshooting" — https://www.webasha.com/blog/devops-interview-production-troubleshooting — embasa: definir sintoma e escopo, não confundir coincidência com causa, rollback exige checar compatibilidade de dados, restart pode apagar evidência.
