---
assunto: apis-e-contratos
topico: contrato-de-rate-limiting-e-quotas
resumo: "Contrato visível do limite de taxa: identidade limitada, unidades, janela curta versus quota longa, resposta 429 com orientação de retentativa, cabeçalhos de limite/restante/reinício, planos e mudança de limites sem quebrar clientes."
quando_ler: "ao definir quanto e como uma API limita seus consumidores, ao desenhar a resposta de limite excedido ou ao documentar, mudar ou aumentar limites de um cliente"
relacionados: [apis-e-contratos/10-formato-de-erro, apis-e-contratos/12-idempotency-keys, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/17-deprecacao-e-sunset, apis-e-contratos/21-design-de-sdk, apis-e-contratos/23-documentacao-e-experiencia-do-desenvolvedor, resiliencia-e-tolerancia-a-falhas, multi-tenancy, seguranca-por-design]
---
# Rate limiting: contrato, cabeçalhos e quotas por cliente

Este tópico trata do que o consumidor enxerga: o que é limitado, por qual identidade, em que unidade, como o servidor informa e como o cliente reage. Não trata de como o limite é implementado nem de por que o servidor se protege. Pontos vizinhos, por link:

- Algoritmos de limitação e limitação como proteção/load shedding: ver [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/).
- Quotas por tenant: ver [multi-tenancy](../multi-tenancy/).
- Abuso e fraude: ver [segurança por design](../seguranca-por-design/).
- Retentativa, backoff e jitter como técnica no cliente: ver [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/). Aqui só aparece o que o servidor deve dizer para viabilizá-las.
- Gateway de API como ponto de aplicação: ver [infraestrutura e runtime](../infraestrutura-e-runtime/).

## Conceitos

**Limite de taxa (rate limit)**: teto de consumo por janela curta (segundos a horas), que se recompõe sozinho. Protege capacidade e justiça entre clientes. Excedê-lo é transitório: esperar resolve.

**Quota**: teto de consumo por período longo (dia, mês) ou de alocação (número de recursos que a identidade pode manter). Está ligada a plano, contrato e cobrança. Excedê-la pode exigir esperar o ciclo, comprar mais ou pedir aumento. Dois subtipos:

- *Quota de taxa de consumo*: volta quando o período vira.
- *Quota de alocação*: volta quando o cliente libera recursos, não com o tempo.

**Diferença que o contrato precisa tornar explícita**: o cliente reage de modo diferente. Limite de janela curta: espere alguns segundos e continue. Quota esgotada: parar, avisar o responsável, possivelmente mudar de plano. Tratar os dois como o mesmo erro faz clientes entrarem em laço de retentativa contra uma quota que só volta daqui a dias.

**Identidade limitada (partição)**: o sujeito ao qual o contador se aplica. Opções, da mais confiável à menos: usuário final autenticado, credencial/chave de acesso, aplicação cliente registrada, conta/organização contratante, origem de rede (endereço), e por fim o conjunto de requisições anônimas. Várias dimensões podem coexistir (por exemplo, por credencial e por operação).

**Unidade de limite**: o que é contado. Quatro formas usuais: número de requisições; custo ponderado (operação cara ou de escrita consome mais pontos que leitura); concorrência (requisições em andamento ao mesmo tempo, independente de taxa); volume (bytes processados, itens retornados, tokens). A unidade faz parte do contrato, porque o cliente precisa prever consumo.

**Política versus estado**: a *política* é o que está contratado (quota, janela, unidade); o *estado* é o que resta agora. Política muda raramente e pode ir na documentação e em um cabeçalho informativo; estado muda a cada requisição e vai em cabeçalho de resposta.

**Plano (rate plan)**: agrupamento nomeado de limites e quotas por nível de serviço (gratuito, pago, parceiro). Liga o limite à relação comercial e ao acordo de nível de serviço.

**Resposta ao exceder**: status 429 (Too Many Requests) com orientação de quando tentar de novo. O padrão HTTP não define como a origem identifica o usuário nem como conta requisições; define só o status, um cabeçalho opcional de espera e a recomendação de explicar a condição no corpo. Respostas 429 não devem ser armazenadas por cache.

**Estado do padrão de cabeçalhos**: o conjunto de campos `RateLimit-Policy`, `RateLimit` e `RateLimit-Partition` está em rascunho no grupo de trabalho de APIs HTTP da IETF (a versão lida é a 12), ainda não é RFC. Antes dele, a prática dominante eram cabeçalhos próprios de cada provedor, com nomes de limite, restante e reinício e semânticas diferentes (reinício como instante absoluto em um, segundos relativos em outro). Trate o rascunho como direção, não como garantia de interoperabilidade.

## Regras

1. **DEVE** definir e documentar, para cada limite, quatro coisas: identidade limitada, unidade, janela (ou período) e escopo (global ou por operação). Porque: sem as quatro, o cliente não consegue prever consumo nem diagnosticar um 429.
2. **DEVE** responder ao limite excedido com status 429, nunca com 200 e erro no corpo, nem com 5xx. Porque: 429 diz "o problema é o ritmo do cliente, espere"; 5xx dispara alarmes e retentativas de falha de servidor, e 200 esconde o problema de proxies, métricas e bibliotecas.
3. **DEVE** incluir em toda resposta 429 de taxa, concorrência ou quota por período uma indicação de quando tentar de novo (cabeçalho padrão de espera, em segundos relativos). Porque: é o que permite ao cliente recuperar-se sozinho sem adivinhar; segundos relativos evitam erro por defasagem de relógio entre cliente e servidor. Quota de alocação não se recompõe com o tempo: **NÃO DEVE** trazer espera inventada.
4. **DEVE** descrever no corpo do 429, no formato de erro padrão da API (ver [formato de erro](./10-formato-de-erro.md)), qual limite foi violado, de que tipo (taxa, quota, concorrência) e o que fazer. Porque: o padrão HTTP recomenda explicar a condição, e o tipo determina se esperar adianta.
5. **DEVE** distinguir no contrato limite de taxa de quota esgotada, por código de erro estável legível por máquina (por exemplo `LIMITE_DE_TAXA_EXCEDIDO`, `QUOTA_ESGOTADA`, `LIMITE_DE_CONCORRENCIA_EXCEDIDO`), e informar o horário ou espera até a recomposição quando existir. Porque: clientes automáticos decidem entre esperar segundos e parar e alertar.
6. **DEVE** garantir que a indicação de espera nunca aponte para antes do que o servidor de fato aceitará. Porque: espera subestimada gera nova rodada de 429 e tráfego inútil; se ambos existirem (cabeçalho de espera e campos de janela), o de espera prevalece e não deve ser menor que o fim da janela efetiva.
7. **DEVERIA** expor em respostas bem-sucedidas, não só em 429, o estado do limite: limite/política, restante e tempo até o reinício. Porque: permite ao cliente ajustar o ritmo antes de ser bloqueado.
8. **DEVERIA** adotar os nomes de campo do padrão em rascunho para os cabeçalhos de estado, em vez de inventar novos, e documentar explicitamente qual versão adota. Porque: aumenta a chance de bibliotecas genéricas entenderem a API; o rascunho pode mudar, então registre a versão.
9. **DEVE** declarar o formato do reinício no cabeçalho (segundos restantes ou instante absoluto) e usar sempre o mesmo. Porque: a mistura é a fonte mais comum de bug de cliente; segundos relativos são a escolha mais robusta.
10. **DEVE** tratar o valor "restante" como informativo, nunca como garantia. Porque: o estado pode ser distribuído e aproximado entre réplicas, e um valor positivo não promete que a próxima requisição será aceita; o contrato deve dizer isso.
11. **DEVERIA** limitar por identidade autenticada (credencial ou aplicação) sempre que possível e reservar a origem de rede para o tráfego anônimo. Porque: endereço de rede atinge muitos clientes legítimos atrás do mesmo ponto de saída e é fácil de rotacionar por quem abusa.
12. **DEVE** definir um limite mais baixo e documentado para clientes não identificados, e deixar claro que autenticar eleva o teto. Porque: dá incentivo para identificação e protege a API aberta; o 429 anônimo deve dizer "autentique-se para limite maior".
13. **DEVERIA** declarar limites distintos por operação (leitura barata, escrita, busca pesada, exportação, criação em massa), preferivelmente por custo ponderado quando as diferenças forem grandes. Porque: um único teto global pune operações baratas e deixa as caras sem proteção.
14. **DEVERIA** oferecer limite de concorrência separado do de taxa para operações longas ou pesadas e sinalizá-lo com código próprio. Porque: reduzir a taxa não resolve excesso de requisições simultâneas, e o cliente precisa saber que deve serializar.
15. **DEVE** tratar mudança de limite como mudança de contrato: reduzir limite, trocar unidade, janela ou identidade é potencialmente quebra de compatibilidade. Porque: integrações calibradas ao limite antigo passam a falhar; siga [compatibilidade e evolução](./14-compatibilidade-e-evolucao-de-schema.md) e [deprecação e sunset](./17-deprecacao-e-sunset.md).
16. **DEVERIA** anunciar reduções com antecedência, observar o impacto antes de impor (modo só observação, registrando quem seria bloqueado) e só então aplicar. Porque: permite ajustar o limite ou contatar clientes afetados antes de causar falha.
17. **DEVERIA** publicar um canal e um processo para pedido de aumento, com prazo de antecedência para picos conhecidos (promoções, migrações). Porque: o limite padrão não cobre todo uso legítimo e o aumento leva tempo operacional.
18. **DEVE** documentar a tabela de limites por plano e operação, a semântica dos cabeçalhos, os códigos de erro e o comportamento esperado do cliente (ver [documentação e experiência do desenvolvedor](./23-documentacao-e-experiencia-do-desenvolvedor.md)). Porque: limite não documentado vira surpresa em produção.
19. **DEVE** manter os cabeçalhos de estado consistentes com a política efetivamente aplicada, inclusive sob falha do contador. Porque: dado de limite incorreto leva o cliente a se auto-limitar sem necessidade ou a estourar o teto.
20. **DEVERIA** evitar emitir cabeçalhos de limite em respostas de redirecionamento e em respostas servidas de cache. Porque: um restante baixo pode impedir o cliente de seguir um redirecionamento, e dado em cache descreve um estado que já não existe.
21. **DEVE** definir o que é contado: requisições rejeitadas por 429 contam ou não? Requisições com erro de validação (4xx) contam? Requisições repetidas com a mesma chave de idempotência contam uma ou várias vezes ([idempotency keys](./12-idempotency-keys.md))? Porque: cada resposta muda a conta do cliente, e a ambiguidade gera disputa.
22. **EVITAR** limites que o cliente só descobre ao ser bloqueado e que mudam sem aviso. Porque: o cliente bem-comportado não consegue se adaptar a alvo móvel invisível.
23. **EVITAR** expor no contrato detalhes que revelem a capacidade interna total ou que permitam contornar a proteção (limites globais do sistema, contadores de outros clientes). Porque: o limite visível ao cliente é o dele; capacidade operacional é informação sensível.
24. **DEVE** esperar do cliente bem-comportado: respeitar a indicação de espera, não retentar imediatamente, espalhar retentativas com aleatoriedade, limitar concorrência, preferir busca por filtro a varredura completa, e tratar quota esgotada como parada, não como retentativa. Porque: sem essa contrapartida documentada, o servidor não tem base para penalizar mau comportamento.
25. **DEVERIA** deixar claro no contrato a consequência de ignorar o limite (bloqueio temporário, suspensão da chave). Porque: insistir em enviar requisições sob 429 é o comportamento que mais custa ao servidor e o que justifica sanção.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O consumo se recompõe sozinho em segundos a horas | Trate como limite de taxa: 429, código `LIMITE_DE_TAXA_EXCEDIDO`, espera relativa curta | Se só volta com o ciclo ou com ação do cliente, trate como quota: código `QUOTA_ESGOTADA`, informe o horário de reinício e que esperar curto não adianta |
| Operações têm custos muito diferentes | Unidade de custo ponderado (pontos por operação), documente a tabela | Se as diferenças são pequenas, conte requisições e dê limites por operação só nas caras |
| Operação é longa ou pesada | Limite de concorrência separado, código `LIMITE_DE_CONCORRENCIA_EXCEDIDO` | Se for curta e barata, limite de taxa basta |
| Quota de alocação esgotada (número de recursos existentes) | Código próprio (`QUOTA_DE_ALOCACAO_ESGOTADA`), `retryable: false`, sem espera; ação do cliente: liberar recurso ou pedir aumento. Status 409 ou 403, um só, documentado | 429 só se o contrato já o usa para todas as quotas, porque bibliotecas genéricas o repetem |
| Cliente tem credencial ou aplicação identificada | Limite por essa identidade, no plano contratado | Se não identificado: limite menor por origem de rede, documentado, com mensagem "autentique-se" |
| Muitas pessoas compartilham a mesma origem de rede legítima (rede corporativa) | Estimule identidade autenticada e não use origem como único eixo | Se não há como autenticar, aceite limite mais alto por origem e proteja por outros meios |
| Existem planos | Limites por plano, tabela documentada, plano visível ao cliente | Se há um único nível, documente o limite único e o processo de aumento |
| O limite muda com frequência (adaptativo) | Informe o estado a cada resposta e mantenha a política estável | Se o limite é fixo, a política informativa e a documentação bastam |
| Vai reduzir ou alterar a semântica de um limite | Anuncie, rode em modo observação, aplique de forma gradual, trate como mudança de contrato | Se só aumenta o limite, pode aplicar sem aviso prévio |
| O cliente pede aumento | Processo documentado, com prazo, e confirmação do novo limite por plano ou exceção da conta | Se for pico pontual, aceite aumento temporário com data de fim |
| Servidor sob capacidade reduzida (não por culpa do cliente) | Responda com status de serviço indisponível e espera, não com 429 | Se o excedente é do cliente, 429 |
| Uso suspeito de automação indevida | Use um tipo de problema distinto ("uso anormal") com 429, e encaminhe a investigação para [segurança por design](../seguranca-por-design/) | Se é apenas excesso, tipo de limite excedido |

> Nota (posição minoritária): alguns provedores respondem com 403 (proibido) em vez de 429 ao exceder limites, e confiam em cabeçalhos e mensagem para distinguir de falta de permissão. A posição dominante e a do padrão HTTP é 429; adote 403 só por compatibilidade com clientes já existentes e documente a exceção.

> Nota (posição minoritária): o rascunho de cabeçalhos permite que o servidor não envie `RateLimit-Policy` ou que mantenha só a política; já outros guias de API recomendam enviar sempre o trio limite, restante e reinício. Para APIs com cliente pesadamente automatizado, enviar o estado em toda resposta (regra 7) é preferível; para APIs de baixo volume, só em 429 pode bastar.

## Checklist

**Ao planejar**

- [ ] Definida a identidade limitada para cliente autenticado, aplicação e anônimo.
- [ ] Definidas as unidades (requisições, custo, concorrência, volume) e a tabela de custo por operação.
- [ ] Separados limite de taxa (janela curta) e quota (período longo ou alocação), cada um com código de erro estável.
- [ ] Definidos os planos e o que cada um libera, por operação.
- [ ] Definido o que conta (rejeitadas, erros de validação, repetições idempotentes).
- [ ] Escolhidos os cabeçalhos de estado, o formato do reinício (relativo em segundos) e a versão do padrão em rascunho adotada.
- [ ] Definido o processo de pedido de aumento e o prazo de antecedência.
- [ ] Definida a política de mudança de limites (aviso, modo observação, prazo).
- [ ] Escrita a seção de comportamento esperado do cliente e a consequência de ignorá-lo.

**Ao revisar**

- [ ] Todo 429 de taxa, concorrência ou quota por período traz espera relativa; todo 429 traz código e corpo no formato de erro padrão; quota de alocação não traz espera.
- [ ] 429 de taxa e de quota são distinguíveis por máquina.
- [ ] O cabeçalho de espera nunca é menor que o tempo real até a próxima requisição aceita.
- [ ] O estado do limite aparece em respostas de sucesso (ou a omissão está documentada).
- [ ] Sem cabeçalhos de limite em redirecionamentos ou respostas de cache; 429 não é cacheável.
- [ ] Cliente anônimo tem limite menor e a mensagem orienta a autenticar.
- [ ] A documentação lista limites por plano e por operação, semântica dos campos e exemplos de 429.
- [ ] Reduções de limite passaram por aviso e observação antes de impor.
- [ ] Os valores de "restante" estão descritos como informativos.
- [ ] Teste de contrato cobre 429 com e sem espera, e a retomada após o prazo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Excesso retorna 200 com erro no corpo, ou 500/503 | Retornar 429 com espera e código estável |
| 429 sem indicação de espera nem corpo | Incluir espera em segundos e erro no formato padrão |
| Clientes retentam em laço fechado contra quota mensal esgotada | Código `QUOTA_ESGOTADA` distinto, com data de reinício e orientação de parar |
| Reinício ora em segundos, ora em instante absoluto, entre endpoints | Padronizar em segundos relativos e documentar |
| Limite global único para leitura e escrita | Limites por operação ou custo ponderado |
| Limite só por endereço de rede, atingindo usuários atrás de um mesmo ponto de saída | Limitar por credencial/aplicação, endereço só para anônimos |
| Limites descobertos só ao bloquear, sem documentação nem estado nas respostas | Publicar tabela por plano e expor estado nas respostas |
| Limite reduzido sem aviso e causando falhas em massa | Aviso, modo observação, aplicação gradual, tratar como mudança de contrato |
| Clientes dependem do valor exato de "restante" | Documentar como informativo; tolerar variação entre respostas |
| Cabeçalhos de limite em redirecionamento fazem o cliente parar de seguir | Omitir em 3xx |
| Espera enviada menor do que o servidor aceita | Calcular espera pelo pior caso e nunca abaixo do fim da janela |
| Aumento de limite só por conversa informal, sem registro | Processo documentado, com prazo e confirmação do novo limite |
| Planos e limites escritos só em material comercial, ausentes da documentação técnica | Tabela única técnica e comercial, versionada |
| Todo erro 429 tratado como abuso e punido | Separar excesso de taxa de uso anormal; só o segundo escala |

## Exemplo agnóstico

Política e estado em respostas bem-sucedidas (pseudo-HTTP, campos do rascunho em andamento):

```
GET /relatorios?periodo=2026-11 HTTP/1.1
Authorization: <credencial da aplicação>

HTTP/1.1 200 OK
RateLimit-Policy: "curta";q=100;w=60, "diaria";q=5000;w=86400
RateLimit: "curta";a=37;w=22, "diaria";a=4120;w=51000
```

Leitura: política "curta" de 100 requisições por 60 s e "diaria" de 5000 por 86400 s; restam 37 na janela curta (reinício em 22 s) e 4120 na diária. O cliente pode se auto-ritmar. Valor positivo não garante atendimento.

Limite de taxa excedido (recuperável por espera):

```
HTTP/1.1 429 Too Many Requests
Retry-After: 22
RateLimit: "curta";a=0;w=22
Content-Type: application/problem+json

{
  "type": "https://api.exemplo/erros/limite-excedido",
  "code": "LIMITE_DE_TAXA_EXCEDIDO",
  "status": 429,
  "title": "Limite de requisições excedido",
  "detail": "Limite 'curta' (100 requisições por 60 s) excedido para esta credencial.",
  "instance": "req_c04d22",
  "retryable": true,
  "retry_after_seconds": 22,
  "politicas_violadas": ["curta"]
}
```

Quota esgotada (não adianta esperar segundos):

```
HTTP/1.1 429 Too Many Requests
Retry-After: 51000
RateLimit: "diaria";a=0;w=51000
Content-Type: application/problem+json

{
  "type": "https://api.exemplo/erros/quota-esgotada",
  "code": "QUOTA_ESGOTADA",
  "status": 429,
  "title": "Quota esgotada",
  "detail": "Quota diária do plano 'basico' esgotada.",
  "instance": "req_c04d31",
  "retryable": true,
  "retry_after_seconds": 51000,
  "politicas_violadas": ["diaria"],
  "reinicio_em": "2026-12-02T00:00:00Z",
  "como_aumentar": "Solicite aumento ou mude de plano; ver documentação de limites."
}
```

Limite de concorrência (reduzir paralelismo):

```
HTTP/1.1 429 Too Many Requests
Retry-After: 2
Content-Type: application/problem+json

{
  "type": "https://api.exemplo/erros/limite-de-concorrencia",
  "code": "LIMITE_DE_CONCORRENCIA_EXCEDIDO",
  "status": 429,
  "title": "Limite de concorrência excedido",
  "detail": "Máximo de 10 exportações simultâneas por conta.",
  "instance": "req_c04d47",
  "retryable": true,
  "retry_after_seconds": 2
}
```

Cliente bem-comportado (esqueleto):

```
function chamar(req):
    repetir até limite_de_tentativas:
        resp = enviar(req)
        se resp.status != 429: devolver resp
        se resp.corpo.code == "QUOTA_ESGOTADA":
            alertar_responsavel(resp.corpo.reinicio_em)   // ausente em quota de alocação
            falhar("quota esgotada")              // não retentar
        espera = resp.retry_after ?? 1
        dormir(espera + aleatorio(0, espera * 0.2))
    falhar("limite persistente")

// ritmo preventivo
se resp.ratelimit.a < margem: reduzir_taxa_de_envio()
```

Tabela de limites documentada (exemplo de esquema neutro):

```
plano     | janela curta        | quota diária | concorrência | custo por operação
----------|---------------------|--------------|--------------|--------------------------
anonimo   | 20 / 60 s por origem| 500          | 2            | leitura=1
basico    | 100 / 60 s          | 5000         | 10           | leitura=1, escrita=5
parceiro  | 1000 / 60 s         | 100000       | 50           | leitura=1, escrita=5, exportação=50
```

## Referências

**Livros**

- Olaf Zimmermann, Mirko Stocker, Daniel Lübke, Uwe Zdun, Cesare Pautasso, *Patterns for API Design*, padrões Rate Limit e Pricing Plan (capítulo sobre qualidade e governança da API) — https://microservice-api-patterns.org/patterns/quality/qualityManagementAndGovernance/RateLimit — embasa: definição do padrão de limite de taxa, forças (economia, desempenho, confiabilidade, impacto de abuso, conhecimento do cliente), relação com plano de preços e acordo de nível de serviço, identificação obrigatória do cliente e exemplo de cabeçalhos de estado (página oficial dos autores do livro; o texto do livro em si não foi aberto, o padrão Pricing Plan não pôde ser aberto nesta pesquisa — citado por conhecimento consolidado).

**Artigos/papers**

- IETF HTTPAPI Working Group, *RateLimit header fields for HTTP* (Internet-Draft draft-ietf-httpapi-ratelimit-headers-12) — https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/ — embasa: campos de política, estado e partição, unidades de quota, regras de servidor e cliente, tipos de problema, avisos sobre redirecionamento, cache e valor positivo não garantido.
- M. Nottingham, R. Fielding, *RFC 6585 — Additional HTTP Status Codes*, seção 4 — https://www.rfc-editor.org/rfc/rfc6585.html#section-4 — embasa: significado do 429, cabeçalho de espera opcional, recomendação de explicar a condição, não definição de identidade e contagem, proibição de cache.
- R. Fielding, M. Nottingham, J. Reschke, *RFC 9110 — HTTP Semantics*, seção 10.2.3 (Retry-After) — https://www.rfc-editor.org/rfc/rfc9110.html — embasa: valor de espera em segundos relativos ou data HTTP, contagem a partir do recebimento da resposta.

**Blogs**

- Stripe Engineering, *Scaling your API with rate limiters* — https://stripe.com/blog/rate-limiters — embasa: tipos de limitador (taxa, concorrência, reserva por criticidade, utilização de workers), uso de 429 versus 503, lançamento em modo só observação, mensagens de erro acionáveis, falha aberta do limitador.

**Sites/guias de referência**

- Documentação da API REST do GitHub, limites de taxa — https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api — embasa: limites por identidade (anônimo, usuário, aplicação), limites secundários com custo em pontos e concorrência, cabeçalhos de limite/restante/usado/reinício, espera por cabeçalho ou ao menos um minuto, risco de bloqueio ao insistir, variação entre respostas.
- Documentação de API da Stripe, limites de taxa — https://docs.stripe.com/rate-limits — embasa: limites globais e por endpoint, limite de concorrência separado, cabeçalho com motivo do limite (taxa global, por endpoint, concorrência), diferenciar 429 de bloqueio de objeto, alocação de leitura por transação, pedido de aumento com antecedência de semanas, diferença entre ambiente de teste e produção.
- Google Cloud, *Rate-limiting strategies and techniques* — https://docs.cloud.google.com/architecture/rate-limiting-strategies-techniques — embasa: motivações (picos de carga, erro de configuração do cliente, controle de custo) e distinção entre quotas de recurso e de taxa.
- Google Cloud, *Cloud Quotas overview* — https://docs.cloud.google.com/docs/quotas/overview — embasa: quota de alocação versus quota de taxa, recomposição por período, pedidos de aumento, escopo por projeto.
- Zalando RESTful API Guidelines — https://opensource.zalando.com/restful-api-guidelines/ — embasa: existência da regra de usar 429 com cabeçalhos para limites (apenas o título da regra foi lido; detalhes não confirmados na página aberta).
