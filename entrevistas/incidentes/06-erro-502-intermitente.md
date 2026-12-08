---
categoria: incidentes
slug: erro-502-intermitente
titulo: "Erros 502 intermitentes atrás do load balancer: como você diagnostica?"
dificuldade: pleno
frequencia: media
atlas: [observabilidade-e-operacao/20-debugging-em-producao, observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento, escalabilidade-e-performance/13-balanceamento-de-carga, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, observabilidade-e-operacao/06-tracing-distribuido]
---

# Erros 502 intermitentes atrás do load balancer: como você diagnostica?

## Cenário

São 14h20. O alerta de taxa de erro 5xx disparou: cerca de 0,5% a 2% das requisições à API pública voltam `502 Bad Gateway`, em rajadas curtas, sem padrão óbvio. Os clientes reclamam de "falhas aleatórias" e o retry deles às vezes resolve. A arquitetura: cliente → CDN → load balancer (balanceador de carga, camada 7) → 12 instâncias da aplicação (contêineres em Kubernetes) → banco e serviços internos. Não houve queda total: o `/health` responde 200.

O 502 significa que **o proxy recebeu uma resposta inválida, ou nenhuma resposta utilizável, do upstream** (o servidor atrás dele). Ele é gerado pelo proxy, não pela aplicação. Isso já organiza o raciocínio: a pergunta central é "por que a conexão do proxy com o alvo falhou naquele instante?", e não "qual bug de negócio devolveu erro?".

## Perguntas a fazer

Cada pergunta elimina uma família de hipóteses:

- **Quem gera o 502?** CDN, load balancer ou ingress? Os logs de acesso do ALB registram o status gerado pelo balanceador (`elb_status_code`) e o status da resposta do alvo (`target_status_code`); este último só é gravado se houve conexão com o alvo e ele respondeu, senão fica `-`. Um 502 do balanceador com `target_status_code` igual a `-` indica que o alvo não chegou a devolver uma resposta.
- **Quando começou e o que mudou?** Deploy, mudança de configuração, escala automática, troca de certificado, ajuste de timeout. O Google SRE recomenda perguntar "o que mudou" antes de tudo, porque mudanças de código, configuração ou carga são gatilhos comuns.
- **É uniforme ou concentrado?** Por instância, por zona, por rota, por tamanho de resposta, por cliente, por método HTTP. Concentração aponta a causa.
- **Qual a relação com a carga?** Aparece em pico (saturação) ou em vale (conexões ociosas expirando)? A resposta distingue "alvo sobrecarregado" de "conexão reutilizada que já foi fechada".
- **O 502 é rápido ou lento?** Falha em milissegundos sugere reset de conexão; falha após dezenas de segundos sugere timeout (e seria mais um 504).
- **A requisição tinha efeito colateral?** Define se o retry é seguro (ver Follow-ups).

## Mitigação imediata

Antes de achar a causa, reduza o dano, como orienta o capítulo de troubleshooting do SRE book: restaurar o serviço primeiro, causa raiz depois, e preservar evidências (logs) antes de reiniciar qualquer coisa.

1. **Declarar e comunicar**: abrir o incidente, definir um responsável, avisar o canal de suporte com o escopo ("~1% das requisições, retry resolve").
2. **Se começou com um deploy ou mudança de configuração**: reverter ou pausar o rollout (`kubectl rollout undo deployment/api`). É a mitigação de maior retorno.
3. **Se uma instância ou zona concentra os erros**: tirá-la do balanceamento (cordon/drain do nó, deregistro do alvo) em vez de reiniciar às cegas.
4. **Se há saturação**: aumentar réplicas (`kubectl scale deployment/api --replicas=20`) e, se existir, ativar degradação (desligar funcionalidades caras por feature flag).
5. **Orientar os clientes a repetir** requisições idempotentes com backoff, apenas como paliativo temporário.
6. **Não** reiniciar todos os pods de uma vez: destrói evidência e pode transformar 1% de erro em 100%.

## Diagnóstico

Ordem por probabilidade, cada hipótese com o sinal que a confirma ou descarta.

**1. Timeout de keep-alive do alvo menor que o idle timeout do balanceador (a causa mais comum de 502 intermitente com carga baixa).** O balanceador reaproveita conexões persistentes com o alvo. Se a aplicação fecha a conexão ociosa antes de o balanceador desistir dela, a requisição seguinte vai por uma conexão já fechada e recebe `RST`/`FIN`. A documentação do ALB lista exatamente este caso: o alvo fecha a conexão com `RST` ou `FIN` enquanto o balanceador tem requisição pendente, e pede para verificar se o keep-alive do alvo é menor que o idle timeout do balanceador.
- Confirma: erros esparsos, sem correlação com carga, com `target_status_code` igual a `-`; no log do nginx, mensagens como `upstream prematurely closed connection` ou `recv() failed (104: Connection reset by peer)`; captura de pacotes mostra RST logo após uma requisição em conexão ociosa.
- Comandos: `kubectl exec <pod> -- ss -tnoi state established '( sport = :8080 )'` para ver conexões; `tcpdump -nn -i any 'tcp port 8080 and (tcp[tcpflags] & tcp-rst != 0)'` no nó do alvo; revisar `keepalive_timeout` do servidor da aplicação e o idle timeout do balanceador (padrão de 60 s em muitos balanceadores; confirme no seu).

**2. Instâncias saindo do ar durante deploy, escala-para-baixo ou despejo (eviction).** Pods recebendo `SIGTERM` e morrendo com requisições em andamento, ou ainda recebendo tráfego depois de terminar. A documentação do Kubernetes descreve que o hook `preStop` roda antes do `SIGTERM` e que, esgotado o período de tolerância (30 s por padrão), vem o `SIGKILL`; a avaliação da retirada do Pod dos EndpointSlices acontece ao mesmo tempo em que o kubelet inicia o desligamento. Como a página não dá garantia de tempo, é prudente supor uma janela em que ainda chegue tráfego.
- Confirma: pico de 502 alinhado com `kubectl rollout history`, eventos de HPA ou `kubectl get events --sort-by=.lastTimestamp`; no balanceador, o alvo aparece como `draining`/`deregistered`; o 502 some entre deploys.
- A documentação do ALB também cita o 502 quando o período de deregistration delay expira com requisição em curso.

**3. Alvo falhando ou reiniciando: `OOMKilled`, crash, `CrashLoopBackOff`, travamento de processo (todos os workers presos).**
- Confirma: `kubectl get pods -o wide` com `RESTARTS` crescendo; `kubectl describe pod <pod>` com `Last State: Terminated, Reason: OOMKilled`; `kubectl logs <pod> --previous`; métricas de memória em serra; fila de requisições do servidor cheia.

**4. Saturação de conexões ou de workers.** Pool de threads esgotado, backlog de `accept` cheio, limite de descritores de arquivo, esgotamento de portas efêmeras (NAT/SNAT).
- Confirma: `ss -s` com muitos `TIME-WAIT` ou `SYN-RECV`; `cat /proc/<pid>/limits`; `netstat -s | grep -i -E 'overflow|listen'`; latência do alvo subindo antes dos erros.

**5. Resposta malformada ou grande demais para o proxy.** Cabeçalhos de resposta acima do limite (a documentação do ALB cita 32 KB no cabeçalho de resposta), `Content-Length` incoerente com o corpo, cabeçalho inválido gerado por um filtro.
- Confirma: 502 concentrado em uma rota ou um perfil de usuário (cookies/cabeçalhos grandes); `curl -sv -o /dev/null https://api.exemplo.com/rota-suspeita` mostrando o tamanho dos cabeçalhos.

**6. Falha de handshake TLS entre proxy e alvo, ou certificado/cipher incompatível em parte das instâncias.**
- Confirma: erros de SSL no log do proxy, apenas em instâncias com certificado rotacionado; `openssl s_client -connect <ip-do-alvo>:8443`.

**7. Health check mal calibrado.** Alvo marcado como saudável por um `/health` trivial enquanto o caminho real está quebrado, ou removido e reinserido repetidamente (flapping).
- Confirma: transições de estado dos alvos no console do balanceador; `/health` que não toca a dependência crítica.

**Método de análise dos logs** (a primeira coisa a rodar, antes de qualquer hipótese). No log de acesso do balanceador, agrupar os 502 por alvo, minuto e rota:

```bash
# exemplo para o formato de log do ALB (campo 5 = alvo, 9 = status do balanceador, 10 = status do alvo); ajuste ao seu formato
awk '$9==502 {print $5, $10}' alb-access.log | sort | uniq -c | sort -rn | head
```

Em seguida, separar: `HTTPCode_ELB_502_Count` (gerado pelo balanceador) de `HTTPCode_Target_5XX_Count` (resposta de erro que o próprio alvo devolveu, que seria outra investigação: 500/503 da aplicação). Misturar as duas métricas é o erro mais frequente.

## Causas raiz comuns

- Keep-alive da aplicação (por exemplo, o padrão curto de alguns servidores HTTP) menor que o idle timeout do balanceador.
- Desligamento sem drenagem: aplicação não trata `SIGTERM`, ou o ponto de entrada (shell) engole o sinal, ou o pod some dos endpoints depois de já ter parado de aceitar conexões.
- Limite de memória do contêiner abaixo do uso real em picos, causando `OOMKilled` e conexões cortadas.
- Pool de workers pequeno demais para o tráfego, com backlog cheio e `RST` do kernel.
- Mudança recente de cabeçalhos (cookies maiores, token JWT maior) estourando o limite do proxy.
- Health check superficial que mantém instâncias doentes no balanceamento.

## Solução recomendada

**Decisão**: tratar o 502 como falha de *camada de conexão* e corrigi-la na raiz com três mudanças combinadas, em vez de mascarar com retries no cliente ou aumentar réplicas.

1. **Alinhar timeouts em cascata**: o timeout ocioso de cada camada deve ser maior que o da camada à frente dela. Regra: quem *abre* a conexão deve ser quem desiste dela primeiro, então o `keep-alive` de quem *recebe* (a aplicação) deve ser maior que o tempo ocioso de quem reaproveita a conexão (o balanceador). Exemplo: balanceador com 60 s, aplicação com 65 s ou mais; é uma escolha de projeto com margem de segurança, não um número mágico. Vale em cada salto: no nginx como proxy, as conexões ao upstream são reaproveitadas via `keepalive` no bloco `upstream`, com `keepalive_timeout` (60 s por padrão) e `keepalive_requests`, e o servidor de aplicação atrás dele precisa manter a conexão por mais tempo que isso.
2. **Desligamento gracioso e retirada ordenada do balanceamento**: tratar `SIGTERM` (parar de aceitar novas conexões, concluir as em andamento), fazer a readiness falhar primeiro, aplicar um `preStop` curto (um `sleep` de poucos segundos para a retirada do endpoint propagar) e definir `terminationGracePeriodSeconds` maior que `preStop` + a requisição mais longa. O deregistration delay do balanceador deve ser maior que a requisição mais longa.
3. **Health check de verdade e dimensionamento**: readiness que valida o que importa (sem estourar timeouts por dependência lenta), limite de memória com folga sobre o P99 de uso, pool de workers dimensionado por teste de carga.

Por que esta e não "só retry": o retry esconde o sintoma e multiplica carga (tempestade de retries) justamente quando o sistema está degradado. O retry continua útil, mas como segunda linha de defesa, só para métodos idempotentes e com backoff e jitter.

Validar a correção: reproduzir com `hey`/`k6` mantendo conexões ociosas por mais de 60 s e depois disparando rajadas (o padrão que dispara o caso 1), e com `kubectl rollout restart` sob carga constante (o padrão do caso 2). A taxa de `HTTPCode_ELB_502_Count` deve ficar em zero nos dois testes.

## Prevenção

- **Alertas**: taxa de 502 do balanceador separada da taxa de 5xx do alvo; alerta por orçamento de erro (burn rate), não por limiar fixo; alerta em reinícios de pod e `OOMKilled`.
- **Dashboards**: 502/504 por alvo e por zona, tempo de conexão ao alvo, conexões ativas e reutilizadas, estado dos alvos (healthy/draining).
- **Testes**: teste de carga com conexões ociosas e de deploy sob carga rodando no CI de release; teste que falha se o keep-alive da aplicação for menor ou igual ao do balanceador (validação de configuração).
- **Guardrails**: configuração de timeouts versionada em um só lugar, com comentário do porquê; `PodDisruptionBudget` para limitar quantos pods saem de uma vez; rollout gradual com análise automática de taxa de erro.
- **Runbook** de 502: primeiro classificar (balanceador vs alvo), depois correlacionar com mudanças, depois checar as 7 hipóteses nesta ordem.

## Erros comuns

- Reiniciar tudo "para ver se melhora", destruindo evidência e causando indisponibilidade real.
- Culpar o código da aplicação sem checar se o 502 foi gerado pelo balanceador (a aplicação nem viu a requisição).
- Aumentar o timeout do balanceador achando que resolve: pode agravar o descompasso de keep-alive.
- Olhar só a taxa média: 0,5% somado esconde 100% de falha em uma instância ou uma rota.
- Usar `/health` que sempre responde 200, ou que depende do banco e derruba todas as instâncias de uma vez quando o banco oscila.
- Confundir 502 (conexão/resposta inválida), 503 (sem alvo disponível) e 504 (alvo não respondeu a tempo), que têm causas diferentes.
- Adicionar retry automático em operações não idempotentes (cobrança, criação de pedido) para "resolver" o 502.

## Follow-ups do entrevistador

- **Por que só 1% e não 100%?** → Porque a falha depende de uma corrida: só as requisições que caem numa conexão ociosa que o alvo acabou de fechar, ou num pod que está saindo, falham. O resto trafega normalmente.
- **Como diferenciar 502 de 504 na prática?** → 502: o alvo fechou, resetou ou devolveu algo inválido; costuma ser rápido. 504: o alvo aceitou a conexão mas não respondeu antes do timeout; costuma demorar exatamente o valor do timeout. Os histogramas de latência por status mostram o padrão.
- **O load balancer deve fazer retry?** → Só para falhas de conexão e métodos idempotentes, com limite de tentativas e orçamento global de retry. Para `POST` não idempotente, só com chave de idempotência.
- **E se o 502 vem do CDN e não do balanceador?** → Compare o cabeçalho de identificação do CDN nos logs e teste a origem diretamente (`curl --resolve` direto no balanceador); o log de acesso de cada camada diz qual devolveu o status.
- **Como detectar isso antes dos clientes?** → Monitoramento sintético com conexões ociosas e teste de deploy sob carga; alertas de burn rate sobre o SLO de disponibilidade.
- **O que muda com HTTP/2 ou gRPC?** → Conexões multiplexadas e longas; o balanceador pode enviar `GOAWAY` ao atingir o limite de requisições por conexão, e clientes precisam reconectar sem tratar isso como erro.

## Ligações com o Atlas

- [Debugging em produção](../../assuntos/observabilidade-e-operacao/20-debugging-em-producao.md): método de investigação com logs, métricas e traços sem agravar o incidente.
- [Seleção de sinais de monitoramento](../../assuntos/observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento.md): por que separar métricas do balanceador e do alvo.
- [Balanceamento de carga](../../assuntos/escalabilidade-e-performance/13-balanceamento-de-carga.md): health checks, conexões persistentes e drenagem.
- [Timeouts e propagação de prazos](../../assuntos/resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos.md): hierarquia de timeouts entre camadas.
- [Idempotência (conceito)](../../assuntos/resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md): quando o retry de um erro 5xx é seguro.
- [Circuit breaker](../../assuntos/resiliencia-e-tolerancia-a-falhas/07-circuit-breaker.md): contenção de tempestade de retries contra um alvo degradado.
- [Tracing distribuído](../../assuntos/observabilidade-e-operacao/06-tracing-distribuido.md): seguir a requisição que nunca chegou à aplicação.

## Referências

**Livros**
- Betsy Beyer et al. (org.), *Site Reliability Engineering*, cap. 12 "Effective Troubleshooting" — https://sre.google/sre-book/effective-troubleshooting/ — embasa: método hipotético-dedutivo, triagem (restaurar o serviço primeiro, preservar logs), perguntar "o que mudou", armadilhas de correlação.

**Blogs**
- Akhil Mittal, "Scenario-based debugging interview questions for SRE" — https://dev.to/akhil_mittal/scenario-based-debugging-interview-questions-for-sre-1ol2 — embasa: roteiro básico para 502 (logs do balanceador, saúde do backend, `kubectl get pods`, health checks, DNS/rede).

**Sites/guias de referência**
- AWS, "Troubleshoot your Application Load Balancers" — https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-troubleshooting.html — embasa: lista de causas de 502 (RST/FIN do alvo, keep-alive menor que idle timeout, deregistration delay, cabeçalho de resposta acima de 32 KB, erro de handshake TLS), 503 e 504, e as métricas `HTTPCode_ELB_5XX_Count` e `HTTPCode_Target_5XX_Count`.
- AWS, "Access logs for your Application Load Balancer" — https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-access-logs.html — embasa: ordem dos campos do log (alvo na posição 5, `elb_status_code` na 9, `target_status_code` na 10) e a convenção `-` quando o alvo não respondeu.
- nginx, "Module ngx_http_upstream_module" — https://nginx.org/en/docs/http/ngx_http_upstream_module.html — embasa: `keepalive`, `keepalive_timeout` (60 s padrão), `keepalive_requests`, `max_fails` e `fail_timeout`.
- Kubernetes, "Termination of Pods" — https://kubernetes.io/docs/concepts/workloads/pods/pod-termination/ — embasa: `preStop` antes do `SIGTERM`, período de tolerância de 30 s por padrão, `SIGKILL` ao fim, e a avaliação da retirada dos EndpointSlices em paralelo ao desligamento.
- Kubernetes, "Pod Lifecycle" — https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/ — embasa: o Pod sai dos EndpointSlices quando a readiness falha. O `sleep` de poucos segundos no `preStop` é prática de projeto, não afirmação das páginas.
