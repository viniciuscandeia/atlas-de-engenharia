---
resumo: "20 perguntas de entrevista de incidentes e problemas cotidianos com resposta modelo."
quando_ler: "ao treinar investigar e resolver um problema em produção: mitigação, diagnóstico, causa raiz e prevenção."
---
# Incidentes e problemas cotidianos

Voltar para [entrevistas](../INDICE.md).

| # | Pergunta | Dificuldade | Frequência |
|---|---|---|---|
| 01 | [A API ficou lenta em produção: como você investiga?](01-api-lenta-em-producao.md) | pleno | alta |
| 02 | [A memória do serviço só cresce até o OOM: como você encontra o vazamento?](02-vazamento-de-memoria-em-producao.md) | pleno | alta |
| 03 | [O pool de conexões com o banco esgotou e o serviço retorna 503: o que fazer?](03-pool-de-conexoes-esgotado.md) | senior | alta |
| 04 | [Uma chave quente do cache expirou e o banco caiu sob carga: como evitar o cache stampede?](04-cache-stampede-apos-expiracao.md) | senior | alta |
| 05 | [O cliente foi cobrado duas vezes: como investigar e evitar com idempotência?](05-cobranca-duplicada-no-pagamento.md) | senior | alta |
| 06 | [Erros 502 intermitentes atrás do load balancer: como você diagnostica?](06-erro-502-intermitente.md) | pleno | media |
| 07 | [O deploy quebrou só parte dos usuários: rollback, feature flag ou correção para frente?](07-deploy-quebrou-parte-dos-usuarios.md) | senior | alta |
| 08 | [Os dados ficaram inconsistentes entre microsserviços: como corrigir e prevenir?](08-dados-inconsistentes-entre-servicos.md) | senior | alta |
| 09 | [O job noturno não terminou ou rodou em duplicidade: como tornar o batch seguro para reexecutar?](09-job-noturno-nao-terminou.md) | pleno | alta |
| 10 | [Uma chave de API foi commitada no repositório: qual é a resposta ao incidente?](10-segredo-vazado-no-repositorio.md) | pleno | alta |
| 11 | [Uma API de terceiros ficou lenta e derrubou seu serviço: timeouts, circuit breaker e bulkhead](11-dependencia-externa-lenta-ou-fora.md) | senior | alta |
| 12 | [Retries em várias camadas amplificaram uma falha parcial: como conter a tempestade de retries?](12-tempestade-de-retries.md) | senior | alta |
| 13 | [Uma mudança de configuração publicada globalmente derrubou tudo: como responder e prevenir?](13-mudanca-de-configuracao-derrubou-tudo.md) | staff | alta |
| 14 | [O banco de dados está com CPU a 100%: como você diagnostica queries e índices?](14-banco-com-cpu-a-100-por-cento.md) | senior | media |
| 15 | [A fila está acumulando mensagens e o consumer lag cresce: como investigar?](15-fila-acumulando-consumer-lag.md) | senior | media |
| 16 | [O cache está servindo dado velho: como investigar invalidação e TTL?](16-cache-servindo-dado-velho.md) | pleno | media |
| 17 | [Uma migração de banco travou a tabela em produção: como alterar tabelas grandes sem downtime?](17-migracao-de-banco-travou-tabela.md) | senior | media |
| 18 | [A latência p99 subiu mas a média não: como você investiga a cauda?](18-latencia-p99-sobe-media-nao.md) | senior | media |
| 19 | [Usuários não veem o que acabaram de gravar por causa do atraso da réplica: como resolver?](19-leitura-de-replica-com-dado-atrasado.md) | senior | media |
| 20 | [Um certificado TLS expirou e derrubou a API: como prevenir e responder?](20-certificado-tls-expirado.md) | pleno | media |
