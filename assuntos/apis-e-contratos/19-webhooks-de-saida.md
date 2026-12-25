---
assunto: apis-e-contratos
topico: webhooks-de-saida
resumo: "Como projetar um provedor que entrega eventos por HTTP a endereços registrados pelos clientes: garantias, assinatura, retentativas, isolamento, proteção contra SSRF e ferramentas de depuração e reconciliação."
quando_ler: "ao projetar ou revisar um sistema que notifica clientes por callbacks HTTP, ou ao documentar o contrato de entrega de eventos para terceiros"
relacionados: [apis-e-contratos/12-idempotency-keys, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/15-schema-de-eventos-como-contrato, apis-e-contratos/16-versionamento-de-api, apis-e-contratos/18-contrato-de-rate-limiting-e-quotas, apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente, apis-e-contratos/23-documentacao-e-experiencia-do-desenvolvedor, mensageria-e-processamento-assincrono, seguranca-por-design, resiliencia-e-tolerancia-a-falhas, observabilidade-e-operacao]
---
# Webhooks de saída

## Conceitos

**Webhook de saída** é uma requisição HTTP POST que o sistema provedor envia, por iniciativa própria, a um endereço (endpoint) que o cliente registrou, para informar que um evento ocorreu. O provedor é o cliente HTTP; o cliente da plataforma é o servidor. Isso inverte as premissas de uma API comum: o provedor não controla a disponibilidade, a latência, a segurança nem a correção do destino, e o destino é uma URL escolhida por terceiros.

Modelo mental: um **serviço de entrega** com cinco peças.

1. **Cadastro de endpoints**: URL, tipos de evento assinados, segredo de assinatura, estado (ativo, pausado, desativado).
2. **Geração do evento**: o fato de negócio vira um registro de evento imutável, com identificador estável. A publicação confiável desse registro está em [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/) (padrão de outbox).
3. **Fan-out**: um evento gera uma **entrega** por endpoint assinante. A entrega é a unidade de estado, retentativa e log.
4. **Trabalhadores de envio**: fazem a chamada HTTP, em rede isolada, com prazos e limites.
5. **Superfície do cliente**: log de entregas, reenvio, consulta de eventos, envio de teste.

**Garantias realistas.** A semântica prometida é **ao menos uma vez**, sem garantia de ordem. Entrega exatamente uma vez não existe em HTTP com receptor externo: se o provedor não recebe o 2xx (timeout, queda de conexão), ele não sabe se o receptor processou, e só pode reenviar. Portanto duplicatas são parte do contrato, e o provedor entrega ao receptor o meio de deduplicar (identificador de entrega estável). Reordenação decorre de retentativas, concorrência e filas por endpoint; o provedor documenta isso e dá ao receptor dados para tratar (timestamp do evento, versão do recurso).

**Entrega versus evento.** O evento é o fato (mesmo identificador para todos os destinos). A tentativa é uma chamada HTTP. Uma entrega agrupa as tentativas de um evento para um endpoint. O identificador que o receptor usa para deduplicar permanece igual em todas as tentativas daquela entrega.

**Carga enxuta (thin) versus completa (fat/snapshot).**

- Enxuta: tipo, identificador do evento, identificador do recurso e, no máximo, um ou dois campos de uso comum. O receptor consulta a API para obter o estado atual. Prós: menos dados sensíveis em trânsito, sem versão de schema a manter, sem estado obsoleto, autorização aplicada na consulta. Contras: uma chamada extra por evento e carga adicional na API do provedor.
- Completa: o estado do recurso (e às vezes o estado anterior) vai no corpo. Prós: sem chamada extra, bom como trilha de auditoria. Contras: o schema vira contrato versionado, o dado pode chegar obsoleto, vaza mais dado a quem controla o destino, payload cresce.
- A posição dominante nas fontes: ambas são válidas; a enxuta vence para recursos que mudam com frequência ou sensíveis, a completa vence quando a consulta posterior é cara ou inviável para o receptor. Mistas (enxuta mais campos comuns) são aceitas.

## Regras

### Contrato de entrega e documentação

1. **DEVE** prometer e documentar semântica ao menos uma vez, possibilidade de duplicatas e ausência de garantia de ordem. Porque: o receptor projeta idempotência e tolerância a desordem a partir do que está escrito.
2. **DEVE** incluir em toda entrega um identificador estável entre tentativas (identificador da entrega) e o timestamp do fato (momento de ocorrência, com precisão suficiente para comparar), e DEVERIA incluir versão ou `updated_at` do recurso. Porque: deduplicação e descarte de eventos obsoletos dependem desses campos.
3. **DEVE** publicar a política de retentativa (cronograma, prazo total), a janela de reenvio manual, o prazo mínimo de deduplicação que decorre dos dois, o timeout por tentativa, o critério de sucesso, o critério de desativação automática e a lista de endereços IP de origem, se houver. Porque: o receptor dimensiona resposta rápida, retenção de identificadores, alertas e firewall conforme o contrato publicado.
4. **DEVE** tratar como sucesso apenas respostas 2xx e como falha qualquer outro desfecho (não 2xx, timeout, reset de conexão, falha de TLS). Porque: ambiguidade no critério gera perda silenciosa ou duplicação inesperada.
5. **DEVE** definir os tipos de evento com nomenclatura hierárquica e estável (`recurso.acao`), cada tipo com schema único, exemplos e schema formal. Ver [schema de eventos como contrato](./15-schema-de-eventos-como-contrato.md). Porque: o receptor roteia pelo tipo e valida pelo schema.
6. **DEVE** permitir que o receptor ignore campos desconhecidos e documentar que novos campos e novos tipos de evento são mudanças compatíveis. Ver [compatibilidade e evolução de schema](./14-compatibilidade-e-evolucao-de-schema.md). Porque: sem isso toda evolução quebra clientes.
7. **DEVERIA** versionar o payload por endpoint (versão escolhida no cadastro) ou usar cargas enxutas, que quase não precisam de versão. Ver [versionamento de API](./16-versionamento-de-api.md). Porque: o formato enviado não pode mudar sob um endpoint já funcionando.
8. **DEVERIA** manter o payload pequeno (ordem de dezenas de KB no máximo) e enviar referência para ativos grandes. Porque: payload grande aumenta timeouts e custo de reentrega.

### Cadastro, assinatura de tipos e verificação

9. **DEVE** permitir assinatura por endpoint e por tipo de evento, com filtragem no provedor, e permitir vários endpoints para os mesmos eventos. Porque: reduz carga e tráfego inútil e atende fan-out por equipe ou ambiente.
10. **DEVE** exigir HTTPS e rejeitar HTTP no cadastro, não no envio. Porque: a assinatura garante integridade e autenticidade, não confidencialidade; e o erro aparece cedo ao cliente.
11. **DEVERIA** verificar o endpoint no cadastro com um desafio de uso único (enviar um valor que o receptor precisa devolver, ou aceitar consentimento explícito do receptor, inclusive com taxa máxima). Porque: impede que o sistema seja usado para enviar tráfego a quem não pediu e valida que o cliente controla a URL.
12. **DEVE** oferecer API (e não só painel) para criar, listar, atualizar, pausar e remover endpoints. Porque: clientes automatizam provisionamento.
13. **EVITAR** colocar credenciais na URL do endpoint ou exigir autenticação por parâmetro de query. Porque: URLs são registradas em logs e proxies.

### Assinatura criptográfica e proteção contra repetição

14. **DEVE** assinar o corpo exato dos bytes enviados, junto com identificador da entrega e timestamp da tentativa, concatenados com separador inequívoco (`id.timestamp.corpo`). Porque: assinar só o corpo permite reaplicar uma entrega antiga; assinar uma versão reserializada quebra a verificação.
15. **DEVE** usar HMAC com hash de pelo menos 256 bits (segredo único por endpoint) ou assinatura assimétrica; **EVITAR** hashes quebrados. Porque: segredo por endpoint limita o dano de um vazamento; assimétrica permite não repúdio e não obriga o provedor a revelar um segredo ao receptor.
16. **DEVE** enviar identificador, timestamp e assinatura em cabeçalhos próprios, e o timestamp DEVE ser renovado a cada tentativa (o timestamp do fato fica no payload). Porque: a janela de frescor deve valer para a tentativa, não para o evento, que pode ter dias.
17. **DEVE** documentar a verificação do receptor em duas partes, com prazos diferentes. *Contra reapresentação:* corpo bruto, comparação em tempo constante, relógio sincronizado e janela de tolerância do timestamp (referência: cerca de 5 minutos, nunca zero). *Contra duplicata:* guardar o identificador da entrega por pelo menos o prazo total de retentativa mais a janela de reenvio manual, com restrição de unicidade, gravado na mesma transação do efeito ou do enfileiramento local. Porque: cada tentativa chega com timestamp novo e válido, horas ou dias depois; guardar o identificador só por 5 minutos deixa a retentativa tardia repetir o efeito, e gravá-lo antes do efeito, em transação separada, perde o evento se o processo cair no meio.
18. **DEVE** gerar o segredo com entropia alta (24 a 64 bytes aleatórios) e exibir no cadastro com prefixo que o identifique como segredo de webhook. Porque: segredos fracos e sem marcação passam despercebidos em varreduras de vazamento.
19. **DEVE** suportar rotação sem indisponibilidade: durante a janela de sobreposição, assinar com o segredo novo e o antigo e enviar todas as assinaturas, separadas por espaço, no mesmo cabeçalho; o receptor aceita se qualquer uma verificar. O segredo antigo expira em prazo configurável (referência: até 7 dias). Porque: a troca nunca é atômica entre provedor e receptor.
20. **DEVERIA** oferecer rotação imediata (revogação sem sobreposição) para o caso de comprometimento. Porque: quando o segredo vazou, a sobreposição é risco.
21. **DEVERIA** incluir o identificador do endpoint no conteúdo assinado quando se usa chave compartilhada entre endpoints (modo assimétrico). Porque: impede que uma entrega assinada para um endpoint seja reapresentada a outro que confia na mesma chave.
22. **EVITAR** chaves ou segredos em logs, na resposta do log de entregas e em mensagens de erro. Porque: o log de entregas é visível ao cliente e a terceiros que ele convide.

### Retentativas, prazos e desativação

23. **DEVE** retentar com backoff exponencial e jitter, durante um prazo de horas a dias (referências: ~8 tentativas em 24 a 27 horas; ou até 3 dias). Porque: implantações e quedas do receptor passam de segundos; sem jitter, falhas simultâneas voltam juntas e derrubam o receptor em recuperação.
24. **DEVE** definir timeout total por tentativa (referência: entre 10 e 30 s) cobrindo conexão, TLS e leitura da resposta, e limitar o tamanho lido da resposta. Porque: leitura lenta byte a byte (slowloris) prende trabalhadores se só houver timeout por leitura.
25. **DEVE** tratar 3xx como falha e **NÃO DEVE** seguir redirecionamentos (ou, se seguir, validar cada salto com a mesma proteção e limitar a quantidade). Porque: redirecionamento é um caminho clássico de contorno da validação de destino.
26. **DEVE** respeitar `Retry-After` em 429 e 503, até um teto próprio que caiba no prazo total; tratar 429, 502 e 504 como sinal de carga e reduzir a taxa para aquele endpoint. Porque: o receptor está pedindo alívio, mas quem controla o destino não pode adiar a entrega indefinidamente.
27. **DEVE** tratar 410 como pedido do receptor para parar: desativar o endpoint, cancelar as entregas pendentes dele e avisar o dono. Porque: é o único sinal explícito de descontinuação, e o dono pode não saber que o receptor respondeu assim.
28. **DEVE** manter a mesma identidade de entrega em todas as tentativas e registrar cada tentativa (instante, status, latência, trecho da resposta). Porque: o log e a deduplicação dependem disso.
29. **DEVE** desativar automaticamente endpoints que falham continuamente por vários dias, **após notificar o dono por outro canal** (e-mail, painel, webhook operacional), e DEVERIA pausar temporariamente (disjuntor) ao detectar falha repetida em janela curta. Porque: tentativas para destinos mortos desperdiçam capacidade; desativar sem avisar causa perda silenciosa. Notificações em si estão fora do escopo: ver [componentes comuns de produto](../componentes-comuns-de-produto/).
30. **DEVE** conservar eventos de entregas esgotadas por um prazo definido para reenvio manual em vez de descartá-los. Porque: o cliente corrige o receptor e quer recuperar o que perdeu. O mecanismo de fila de mensagens mortas está em [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).
31. **DEVERIA** permitir que o cliente ajuste o número de tentativas ou o prazo dentro de limites. Porque: contextos diferem (processamento financeiro versus notificação informativa).

### Isolamento e capacidade

32. **DEVE** manter estado, fila e controle de taxa por endpoint, e limitar a concorrência por endpoint e a taxa por cliente. Porque: sem isso um destino lento ocupa os trabalhadores e atrasa todos os demais (vizinho barulhento).
33. **DEVE** enviar sempre de trabalhadores assíncronos, nunca na thread da requisição que gerou o evento. Porque: um destino lento não pode segurar a API do provedor.
34. **DEVERIA** usar disjuntor por endpoint: ao abrir, as tentativas passam ao agendamento de retentativa sem ocupar conexões. Porque: limita desperdício e protege o receptor.
35. **DEVERIA** respeitar a taxa máxima que o receptor declarar (no consentimento ou por 429) e oferecer limite configurável por endpoint. Ver [rate limiting e quotas](./18-contrato-de-rate-limiting-e-quotas.md). Porque: o provedor, e não o receptor, é o lado que tem o poder de gerar rajadas.
36. **DEVERIA** separar filas ou pools por classe de cliente ou prioridade quando houver cargas muito desiguais. Porque: evita que um cliente grande consuma toda a capacidade de envio.

### Proteção contra requisições forjadas a redes internas (SSRF)

37. **DEVE** tratar a URL registrada como entrada hostil e conectar só a endereço de unicast global, em IPv4 e IPv6, recusando todo o resto, conforme a regra 8 de [SSRF e controle de saída](../seguranca-por-design/06-ssrf-e-controle-de-saida.md). O endereço de metadados do provedor em uso **DEVE** ser conferido à parte, porque nem sempre é link-local. Porque: o cliente controla o destino, e uma lista de faixas proibidas escrita de memória esquece alguma (o espaço compartilhado `100.64.0.0/10`, o IPv4 embutido em IPv6, os túneis de transição).
38. **DEVE** validar o endereço **no momento de cada conexão**, inclusive em retentativas e reenvios, resolvendo o nome uma vez e conectando àquele IP exato; **NÃO DEVE** validar no cadastro e resolver de novo no envio. Porque: o DNS do cliente pode mudar depois do cadastro, e o DNS rebinding retorna IP público na checagem e privado na conexão.
39. **DEVE** enviar todo o tráfego por um proxy de saída dedicado que resolve e filtra destinos, executado a partir de um segmento de rede sem acesso a serviços internos; o proxy é a única rota dos trabalhadores à internet. Porque: se a validação em código falhar, o ambiente ainda não alcança nada valioso.
40. **DEVERIA** restringir a HTTPS e à porta padrão. Porque: elimina grande parte dos serviços internos acessíveis por outras portas.
41. **DEVE** truncar sempre o corpo da resposta guardado no log de entregas (referência: 1 KB), limitar o tamanho lido e omitir o corpo quando a conexão foi recusada pela proteção de saída ou o endpoint nunca respondeu 2xx. Porque: SSRF cego usa o log de entregas visível ao cliente como canal de exfiltração.

### Reenvio, log, reconciliação e testes

43. **DEVE** oferecer log de entregas visível ao cliente (por evento e por endpoint: estados entregue, pendente, falho; cada tentativa com status HTTP, latência e próxima tentativa agendada), por API e por painel. Porque: a primeira pergunta do cliente é "o evento foi enviado?".
44. **DEVE** oferecer reenvio manual de um evento e de um intervalo de falhas, com os mesmos identificadores de evento e de entrega e novo timestamp de tentativa; documentar a janela máxima em que o reenvio é possível. Porque: recuperação de queda longa exige reprocessar sem pedir suporte, e identificador novo faria o receptor repetir o efeito.
45. **DEVE** oferecer endpoint de **consulta de eventos** (listar por tipo e intervalo de tempo, com paginação, ver [paginação](./09-paginacao.md)) com a mesma estrutura do payload e retenção documentada. Porque: reconciliação periódica corrige o que a entrega não garante (perda após fim de retentativas, desordem).
46. **DEVERIA** oferecer envio de evento de teste para um endpoint, geração de exemplos por tipo e instruções para testar contra ambiente local (túnel ou encaminhador de linha de comando). Porque: ciclo de feedback curto reduz erros de integração.
47. **DEVERIA** oferecer endpoint para confirmar a validade de uma entrega suspeita (recibo) ou ao menos permitir consultar o evento pela API. Porque: o receptor pode verificar a existência do evento sem confiar no corpo recebido.

### Geração do evento

48. **DEVE** gerar o evento na mesma transação da mudança de estado (outbox) em vez de chamar o envio direto do código de negócio. Porque: caminhos de código novos esquecem de emitir e uma queda entre commit e envio perde o evento. Ver [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).
49. **DEVE** definir o que o evento significa quando o estado muda várias vezes seguidas: um evento por transição, cada um com versão ou timestamp do recurso. Porque: receptores precisam comparar para ignorar obsoletos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O recurso muda muito, é sensível ou tem schema instável | Carga enxuta com identificadores; receptor consulta a API | Carga completa versionada por endpoint |
| O receptor típico não tem como consultar a API depois (ambiente fechado, consulta cara) | Carga completa | Enxuta com campos comuns |
| Clientes e provedor são a mesma organização | Segredo simétrico (HMAC) por endpoint | Assinatura assimétrica, que não expõe segredo ao receptor |
| Chave assimétrica compartilhada entre endpoints | Incluir identificador do endpoint no conteúdo assinado | Segredo por endpoint, sem esse campo |
| A ordem importa para o negócio do receptor | Documentar ausência de garantia; enviar versão/timestamp; incentivar consultar o estado atual | Se for essencial, oferecer entrega ordenada por recurso como recurso separado e documentado, com custo de bloqueio de fila |
| Endpoint responde 410 | Desativar na hora, cancelar as pendentes e avisar o dono | Retentar conforme cronograma |
| Endpoint falha por vários dias | Avisar o dono e, vencido o prazo do aviso, desativar | Manter ativo enquanto houver sucesso intermitente |
| Falhas repetidas em janela curta | Disjuntor por endpoint | Seguir o cronograma normal |
| Destino responde com 429 ou 503 e `Retry-After` | Respeitar o prazo e reduzir a taxa | Backoff normal |
| Cliente precisa de rotação por vazamento | Rotação imediata | Rotação com sobreposição (padrão) |
| Receptor perdeu eventos além da janela de reenvio | Reconciliar pelo endpoint de consulta de eventos | Aumentar retenção do reenvio |
| Muitos tipos de evento com baixo uso | Assinatura por tipo e filtragem no provedor | Enviar tudo e deixar o receptor filtrar (evitar) |

> Nota (posição minoritária): alguns provedores oferecem entrega ordenada por recurso (fila por chave que bloqueia ao primeiro erro). A posição dominante é não garantir ordem, porque o bloqueio de cabeça de fila degrada o isolamento entre eventos e destinos. Também é minoritária a validação de endpoint por desafio no cadastro: a maioria dos provedores a dispensa e confia em HTTPS, assinatura e proteção de saída; as fontes de especificação recomendam como extensão.

> Nota (posição minoritária): o cronograma exato varia (24 horas a 3 dias; 8 tentativas). Não há valor correto; o que importa é publicar o cronograma e manter jitter.

## Checklist

**Ao planejar**

- [ ] A semântica (ao menos uma vez, sem ordem, duplicatas possíveis) está escrita no contrato.
- [ ] Há identificador de entrega estável entre tentativas, timestamp do fato e versão do recurso.
- [ ] Decidido por tipo de evento: carga enxuta ou completa, e como evolui o schema.
- [ ] Assinatura definida: o que entra no conteúdo assinado, algoritmo, formato do segredo, janela de tolerância.
- [ ] Rotação com sobreposição e revogação imediata especificadas.
- [ ] Cronograma de retentativas, timeout por tentativa e política de desativação definidos e publicáveis.
- [ ] Estado e limites por endpoint e por cliente desenhados (fila, concorrência, disjuntor).
- [ ] Proxy de saída, segmento de rede isolado e validação do IP na conexão desenhados.
- [ ] Geração do evento na mesma transação da mudança de estado.
- [ ] Superfícies do cliente previstas: API de endpoints, log de entregas, reenvio, consulta de eventos, evento de teste.
- [ ] Retenção de eventos e janela de reenvio definidas, e o prazo mínimo de deduplicação do receptor publicado.

**Ao revisar**

- [ ] O corpo assinado é exatamente o corpo enviado, sem reserialização.
- [ ] O timestamp da tentativa muda a cada tentativa; o identificador não muda.
- [ ] Segredo único por endpoint, nunca em logs nem na resposta de listagem de entregas.
- [ ] 3xx não é seguido; só 2xx é sucesso; 410 desativa; `Retry-After` é respeitado.
- [ ] Em toda conexão, só unicast global é aceito, em IPv4 e IPv6 (o teste cobre `100.64.0.0/10`, IPv4 embutido em IPv6 e o endereço de metadados do provedor, link-local ou não).
- [ ] Trabalhadores de envio não alcançam rede interna sem passar pelo proxy.
- [ ] Um endpoint lento não aumenta a latência de entrega dos demais (teste de carga com destino lento).
- [ ] O corpo da resposta no log é sempre truncado, e omitido quando a proteção de saída recusou o destino.
- [ ] O dono é notificado antes da desativação automática.
- [ ] Documentação inclui exemplo executável de verificação de assinatura e de deduplicação, e lista de IPs de origem.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| O código de negócio chama o HTTP do cliente dentro da transação ou da requisição | Registrar o evento em outbox e enviar de trabalhadores assíncronos |
| Uma fila única para todos os endpoints; um destino lento atrasa todo mundo | Estado e concorrência por endpoint, disjuntor, timeout total |
| Assinatura calculada sobre JSON reserializado ou só sobre o corpo, sem timestamp | Assinar bytes exatos com identificador e timestamp da tentativa |
| Mesmo segredo para todos os endpoints | Segredo por endpoint |
| Timestamp do evento reutilizado como timestamp de assinatura em retentativas | Timestamp novo por tentativa; timestamp do fato só no payload |
| Receptor sem janela de tolerância ("tolerância 0") ou sem relógio sincronizado | Documentar janela (cerca de 5 min) e verificação de recenticidade obrigatória |
| Receptor esquece os identificadores depois da janela de tolerância e repete o efeito na retentativa do dia seguinte | Guardar o identificador por todo o prazo de retentativa mais a janela de reenvio, na transação do efeito |
| Validar a URL no cadastro e resolver DNS depois no envio | Resolver uma vez e conectar ao IP validado; repetir a cada tentativa |
| Seguir redirecionamentos de forma automática | Tratar 3xx como falha |
| Retentativa com intervalo fixo e curto, sem jitter | Backoff exponencial com jitter, cronograma de horas a dias |
| Desativar o endpoint sem avisar | Notificar o dono antes e permitir reativar com reenvio |
| Payload completo com dados sensíveis para um destino não verificado | Carga enxuta ou verificação do endpoint |
| Prometer "exatamente uma vez" ou "em ordem" | Documentar ao menos uma vez, sem ordem; entregar identificador e versão |
| Log de entregas só interno; o cliente abre chamado para saber se enviou | Log por API e painel, com tentativas e próxima retentativa |
| Reenvio gera novo identificador de evento ou de entrega | Manter os identificadores; o receptor deduplica |
| Corpo de resposta completo exibido no log | Truncar sempre; omitir quando a proteção de saída recusou o destino |
| Sem endpoint de consulta; clientes perdem eventos esgotados | Consulta por tipo e intervalo, para reconciliação periódica |

## Exemplo agnóstico

Esquema neutro do cadastro e da entrega.

```
endpoint(id, cliente_id, url, estado{ativo|pausado|desativado},
         tipos_assinados[], versao_payload, segredos[{valor, expira_em}],
         taxa_max_por_min, falhando_desde|null, avisado_em|null)

evento(id, tipo, criado_em_fato, recurso_id, recurso_versao, dados|null,
       distribuido_em|null)                                  -- só distribuido_em muda

entrega(id, evento_id, endpoint_id, estado{pendente|enviando|entregue|esgotada|cancelada},
        proxima_tentativa_em, reivindicada_por|null, reivindicada_ate|null,
        UNIQUE(evento_id, endpoint_id))

tentativa(entrega_id, n, enviada_em, status_http|null, latencia_ms, erro|null)
```

Evento na mesma transação do fato (outbox) e fan-out que pode ser repetido:

```
transação: atualizar recurso; inserir evento(...)

-- processo separado
para cada evento com distribuido_em nulo:
  transação:
    para cada endpoint ativo assinante do tipo:
      inserir_se_ausente entrega(evento, endpoint, pendente, agora)   -- a unicidade absorve a repetição
    evento.distribuido_em = agora
```

Envio (trabalhador em rede isolada; a única saída é o proxy, que resolve o nome e checa o endereço):

```
eu = novo_identificador()
entrega = reivindicar(endpoint ativo, eu)       -- atualização atômica: pendente vencida, ou enviando com
                                                -- reivindicada_ate vencida, vira enviando, por eu, até agora + POSSE
                                                -- concorrência limitada por endpoint; POSSE > timeout_total
ts = agora_em_segundos()                        -- novo a cada tentativa
corpo = serializar(evento, versao_payload)      -- bytes finais, nunca reserializados
base = entrega.id + "." + ts + "." + corpo
assinaturas = [ base64(hmac_sha256(decodificar(s.valor), base)) para s em segredos vigentes ]
resp = proxy_de_saida.post(endpoint.url, corpo,
            cabecalhos{ id: entrega.id, timestamp: ts,
                        assinatura: juntar(" ", ["v1," + a para a em assinaturas]) },
            timeout_total=15s, max_resposta=64KB, seguir_redirecionamento=nao)
        -- no proxy: ip = resolver(host); se porta != 443 ou nao destino_publico(ip): erro "destino_proibido";
        --           senao conectar a esse mesmo ip

transação:                                      -- toda mudança da entrega é condicional a reivindicada_por = eu
  registrar_tentativa(entrega, resp)
  se 200 <= resp.status < 300:
      entrega = entregue; endpoint.falhando_desde = nulo; endpoint.avisado_em = nulo
  senao se resp.status == 410:
      endpoint = desativado; entregas não concluídas do endpoint = cancelada; pedir_aviso_ao_dono(...)
  senao:                                        -- inclui erro de rede, timeout e destino_proibido: o DNS pode mudar
      endpoint.falhando_desde = endpoint.falhando_desde ou agora
      proxima = agora + maior(backoff_exp(n) com jitter, menor(Retry-After, TETO_DE_ESPERA))
      se proxima passa do prazo total: entrega = esgotada     -- evento mantido para reenvio manual
      senao: entrega = pendente, proxima_tentativa_em = proxima

-- rotina periódica
endpoint falhando há mais de DIAS_PARA_AVISO e sem aviso:  pedir_aviso_ao_dono; avisado_em = agora
endpoint avisado há mais de DIAS_PARA_DESATIVAR e ainda falhando:  desativado; cancelar pendentes
```

Se o trabalhador cair depois de enviar e antes de gravar, a posse vence e a entrega sai de novo com o mesmo identificador: é a duplicata que o contrato já promete.

Verificação no receptor (documentada pelo provedor):

```
id, ts, sigs = cabecalhos
base = id + "." + ts + "." + corpo_bruto
esperada = base64(hmac_sha256(segredo, base))
recusar se nenhuma das sigs "v1,x" tem x igual a esperada (comparacao em tempo constante)
recusar se abs(agora - ts) > TOLERANCIA               -- reapresentação: ~5 min, nunca 0

transação:
  se inserir_se_ausente(recebidos, id, expira_em = agora + PRAZO_DE_DEDUPLICACAO):
      inserir trabalho na fila local                  -- ou aplicar o efeito, se for local e curto
                                                      -- se o id já existe, não fazer nada
responder 2xx                                         -- só depois do commit, nos dois casos

PRAZO_DE_DEDUPLICACAO >= prazo total de retentativa + janela de reenvio manual (publicados pelo provedor)
```

Reconciliação:

```
GET /eventos?tipo=...&de=<instante>&ate=<instante>&cursor=...   -- mesma estrutura do payload
POST /entregas/{id}/reenviar   |   POST /endpoints/{id}/reenviar-falhas?de=...&ate=...
POST /endpoints/{id}/evento-de-teste
```

Para consumo do lado do receptor (idempotência, fila local, tratamento de desordem) ver [consumo de webhooks de terceiros](../integracao-e-legado/09-consumo-de-webhooks-de-terceiros.md) e [consumidores idempotentes](../mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md); para fila e retentativa como mecanismo, [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/); para segredos e criptografia, [segurança por design](../seguranca-por-design/); para modo de entrega por canal aberto em vez de callback, [comunicação em tempo real com o cliente](./20-comunicacao-em-tempo-real-com-o-cliente.md).

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, capítulo Messaging Channels (padrão Guaranteed Delivery; ver também Event Message e Idempotent Receiver) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/GuaranteedMessaging.html — embasa: entrega persistida até confirmação (ao menos uma vez) e necessidade de receptor idempotente. Página oficial dos autores; o texto integral do livro não foi aberto.

**Artigos/papers**

- Standard Webhooks Specification v1.0.0 — https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md — embasa: cabeçalhos de id/timestamp/assinatura, conteúdo assinado, HMAC e ed25519, rotação com múltiplas assinaturas, janela de tolerância, status (3xx falha, 410, 429, Retry-After), cronograma de retentativas, timeout 15-30 s, proteção contra SSRF e recursos recomendados (fan-out, replay, visibilidade).
- CloudEvents HTTP Webhook (entrega de eventos por webhook) — https://github.com/cloudevents/spec/blob/main/cloudevents/http-webhook.md — embasa: handshake de validação do endpoint (consentimento e taxa), proibição de seguir 3xx, semântica de 410, 429 e 202.

**Blogs**

- Svix, guia de boas práticas de webhooks (visão geral) — https://www.svix.com/resources/webhook-best-practices/ — embasa: visão geral de assinatura, replay, retentativas, SSRF e idempotência.
- Svix, boas práticas para quem envia webhooks — https://www.svix.com/resources/webhook-best-practices/sending/ — embasa: envelope de evento, outbox, timeouts de 5 a 30 s, isolamento por endpoint, segredo por endpoint, logs, replay.
- Svix, retentativas — https://www.svix.com/resources/webhook-best-practices/retries/ — embasa: backoff com jitter, publicação do cronograma, desativação após dias de falha, mensagens esgotadas.
- Svix, segurança — https://www.svix.com/resources/webhook-best-practices/security/ — embasa: HTTPS no cadastro, tolerância de 5 minutos, rotação com sobreposição, proxy de saída e sub-rede privada.

**Sites/guias de referência**

- webhooks.fyi, boas práticas para provedores — https://webhooks.fyi/best-practices/webhook-providers — embasa: lista de controle do provedor (id estável, assinatura do corpo bruto, notificar antes de desativar, lista de IPs, desafio de verificação, ferramentas de teste).
- webhooks.fyi, SSRF e segurança de saída — https://webhooks.fyi/security/ssrf — embasa: DNS rebinding, faixas bloqueadas, não seguir redirecionamentos, porta 443, proxy de saída, limite de resposta, omissão de corpo no log.
- webhooks.fyi, ordenação de eventos — https://webhooks.fyi/ops-experience/ordering — embasa: documentar a ausência de ordem, timestamps e versão, cargas enxutas, reconciliação periódica.
- Documentação da Stripe, webhooks — https://docs.stripe.com/webhooks — embasa: retentativas por até 3 dias, reenvio manual (janelas de 15 e 30 dias), ausência de garantia de ordem, deduplicação por id do evento, rotação com segredo antigo ativo por até 7 dias, tolerância de 5 minutos, cargas enxutas versus snapshot.
- Documentação do GitHub, boas práticas de webhooks — https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks — embasa: timeout de 10 s, identificador de entrega estável em reenvios, segredo de alta entropia, lista de IPs de origem.
