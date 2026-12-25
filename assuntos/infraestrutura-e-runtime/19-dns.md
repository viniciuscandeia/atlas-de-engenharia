---
assunto: infraestrutura-e-runtime
topico: dns
resumo: "DNS como dependência crítica: resolução, camadas de cache (inclusive no runtime e em conexões persistentes), TTL, cache negativo, roteamento por DNS e seus limites, zonas privadas, DNS do agrupamento e modos de falha."
quando_ler: "ao escolher TTL, desenhar failover ou troca de endereço, configurar zonas públicas/privadas, depurar falha intermitente de resolução ou projetar clientes que usam nomes de host"
relacionados: [infraestrutura-e-runtime/18-fundamentos-de-rede-para-aplicacoes, infraestrutura-e-runtime/20-tls-e-gestao-de-certificados, infraestrutura-e-runtime/21-proxies-e-proxy-reverso, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, infraestrutura-e-runtime/23-descoberta-de-servicos, infraestrutura-e-runtime/11-desligamento-gracioso, infraestrutura-e-runtime/26-segmentacao-de-rede, resiliencia-e-tolerancia-a-falhas, escalabilidade-e-performance]
---
# DNS na prática

## Conceitos

**O que é.** DNS é um banco de dados hierárquico, distribuído e com cache, que mapeia nomes a dados (endereços, aliases, serviços, texto). Toda conexão por nome de host depende dele antes do primeiro byte de aplicação: a resolução precede o handshake de transporte e de TLS e soma sua latência a cada conexão nova. Trate-o como dependência crítica de leitura: se não resolve, nada conecta.

**Hierarquia e delegação.** O espaço de nomes é uma árvore; o nome de um nó é a sequência de rótulos até a raiz, do mais específico ao mais geral (rótulo até 63 octetos, nome completo até 255). A árvore é dividida em **zonas**. Cada zona é administrada por um conjunto de servidores autoritativos. O pai **delega** uma subárvore publicando registros NS no ponto de corte. Quando o servidor do filho tem nome dentro da própria zona delegada, o pai publica também **glue** (endereço do servidor) para evitar dependência circular. Uma zona deve estar em pelo menos dois servidores independentes.

**Papéis.**

- **Servidor autoritativo**: guarda a zona e responde com dados locais, com erro ou com um *referral* (indicação do próximo servidor na cadeia).
- **Resolvedor recursivo**: faz o trabalho pelo cliente. Parte da raiz (ou de dados em cache), segue referrals (raiz → TLD → zona do domínio) e devolve a resposta final. Guarda tudo em cache e atende muitos clientes.
- **Resolvedor stub**: a biblioteca do sistema/runtime no cliente. Em geral só pergunta a um recursivo configurado e pode ter cache próprio.

**Caminho de uma consulta e camadas de cache.** Cada seta abaixo é um ponto onde a resposta pode já estar guardada:

```
aplicação → cache do runtime da linguagem → cache do sistema operacional / agente local
         → resolvedor recursivo (rede/provedor/cluster) → [cache do recursivo]
         → raiz → TLD → servidor autoritativo da zona
```

Além do DNS em si, existe uma camada que o TTL não alcança: **conexões persistentes** (pools, keep-alive, HTTP/2, canais gRPC, WebSocket). Elas resolvem o nome **uma vez** ao conectar e mantêm o endereço pelo tempo de vida da conexão. Mudar o DNS não derruba nem redireciona conexões já abertas.

**TTL.** Tempo, em segundos, durante o qual um resolvedor pode reutilizar o registro. TTL 0 proíbe cache. O prazo é um limite superior de reuso por cada camada, não uma garantia de que todos reagirão exatamente em TTL segundos; camadas somam atrasos (o valor restante no recursivo mais o cache local mais o runtime), e algumas ignoram ou impõem piso/teto próprios. O TTL restante é decrementado conforme o registro envelhece no cache, então um cliente pode ver "o antigo" por até um TTL cheio após a mudança, contado a partir do último refresco do cache mais antigo.

**Cache negativo.** Respostas "o nome não existe" (NXDOMAIN) e "o nome existe, mas não há esse tipo" (NODATA) também são guardadas. O TTL negativo é o menor entre o campo MINIMUM do SOA e o TTL do próprio SOA, devolvido na seção de autoridade. Respostas negativas sem SOA não devem ser guardadas. Falhas de servidor (SERVFAIL) e servidor inacessível podem ser guardadas por poucos minutos (no máximo cinco, segundo o padrão). Consequência prática: consultar um nome **antes** de criá-lo faz clientes lembrarem a inexistência pelo TTL negativo.

**Cache expirado servido (serve-stale).** Resolvedores podem devolver dado vencido quando não conseguem atualizá-lo (autoritativo fora do ar), com TTL curto (30 s recomendado) e limite máximo de idade (1 a 3 dias sugerido). Isso torna o recursivo mais resiliente a indisponibilidade da zona, mas também prolonga a vida de dados antigos.

**Tipos de registro relevantes para aplicações.**

| Tipo | Uso | Restrição que importa |
|---|---|---|
| A / AAAA | nome → endereço IPv4 / IPv6 | vários registros formam um conjunto; a ordem não é garantia de balanceamento |
| CNAME | alias para outro nome | não pode coexistir com outros dados no mesmo nome; no apex da zona quebra NS/SOA/MX |
| NS | delegação e servidores da zona | não apontar NS para CNAME |
| SOA | parâmetros da zona e TTL negativo | o campo MINIMUM governa o cache negativo |
| MX / TXT | e-mail e verificação de propriedade | fora do escopo aqui; ver componentes-comuns-de-produto |
| SRV | serviço → host + porta + prioridade/peso | só vale se o cliente consulta SRV; muitos clientes ignoram |
| CAA | quais autoridades podem emitir certificados | consultado na emissão (ver [TLS e certificados](./20-tls-e-gestao-de-certificados.md)) |
| PTR | endereço → nome (zona reversa) | usado por logs e verificações; zona reversa é delegada separadamente |

Alias no apex: como CNAME é proibido ali, provedores oferecem registros sintéticos ("alias"/"flattening") que o servidor autoritativo resolve internamente e responde como A/AAAA. Não é padrão do protocolo; o TTL efetivo passa a ser decidido pelo provedor.

**Roteamento por DNS.** O servidor autoritativo devolve respostas diferentes conforme uma política: simples, **ponderada** (proporções), por **latência** (região de menor latência), por **geografia/proximidade**, por **origem de IP**, **failover** ativo-passivo e resposta com **vários valores** saudáveis. Políticas com verificação de saúde removem de respostas os alvos reprovados. Essas políticas decidem **quem recebe a resposta de uma consulta**, e não quem recebe cada requisição: a decisão é tomada no momento da consulta, para o recursivo que perguntou, e depois reaproveitada pelo cache e por conexões persistentes. A localização é estimada a partir do endereço do resolvedor (ou de uma dica de sub-rede do cliente, quando existe), e não do usuário final.

**Zonas privadas e resolução dividida (split-horizon).** Uma zona **privada** só é visível a consultas originadas de redes associadas a ela. A mesma zona pública pode coexistir com uma privada de mesmo nome (split-horizon): clientes internos veem endereços privados e clientes externos veem os públicos ou nenhum. Isso vale também para resolução entre redes: para uma rede resolver nomes de outra, é preciso associar a zona às duas redes ou encaminhar consultas de um resolvedor a outro por regra (encaminhamento condicional por sufixo de domínio).

**DNS interno do agrupamento (orquestrador).** O orquestrador publica nomes para seus serviços: um nome estável por serviço resolve para um endereço virtual; um serviço "sem endereço virtual" (headless) resolve para os endereços de todas as instâncias prontas; registros SRV existem para portas nomeadas. Cada instância recebe uma configuração de resolvedor com **domínios de busca** (namespace, `svc`, domínio do agrupamento) e um **limiar de pontos**: nomes com menos pontos que o limiar passam primeiro pela expansão pelos domínios de busca e só depois são consultados literalmente. Efeito: um nome externo como `api.exemplo.com` (2 pontos) gera várias consultas inúteis antes da correta, multiplicando carga e latência sobre o DNS do agrupamento. Veja [descoberta de serviços](./23-descoberta-de-servicos.md) para o uso de registro dedicado.

**Por que tudo isto importa.** O DNS é uma dependência compartilhada que falha de forma correlacionada e confusa: cache torna o estado inconsistente entre clientes, a falha parece de rede ou de aplicação, e as correções (trocar endereço, failover) têm latência de cache que ninguém controla por inteiro.

## Regras

1. **DEVE** tratar o DNS como dependência crítica com SLO próprio, métricas (taxa de erro, latência, NXDOMAIN, SERVFAIL, timeouts) e alarmes no resolvedor usado pela aplicação. Porque: falha de resolução se manifesta como erro genérico de conexão e leva horas para ser diagnosticada sem telemetria.
2. **DEVE** definir TTL por função do registro, nunca um padrão único. Registros estáticos (NS, MX, endereços de infraestrutura que não mudam) usam TTL longo; registros que participam de troca de endereço ou failover usam TTL curto. Porque: TTL longo reduz carga e latência; TTL curto reduz o tempo de reversão, mas multiplica consultas e dependência do autoritativo.
3. **DEVE** reduzir o TTL **antes** de uma mudança planejada, esperar o TTL antigo expirar completamente, mudar, e só depois restaurar o valor longo. Porque: o TTL só vale para o que já está em cache a partir da próxima gravação; reduzir junto com a mudança não ajuda quem tem o valor antigo guardado.
4. **DEVE** manter o endereço antigo ativo e respondendo (ou redirecionando) durante pelo menos o TTL anterior mais a folga das camadas de runtime após a troca. Porque: clientes com cache e conexões persistentes continuam usando o destino antigo.
5. **DEVE** configurar explicitamente, em cada runtime de cliente, o tempo de cache de resolução positiva e negativa, e verificar o que o runtime faz por padrão. Porque: há runtimes cujo padrão é guardar resolução bem-sucedida indefinidamente em certas condições, o que torna o TTL do DNS irrelevante.
6. **DEVE** limitar o tempo de vida de conexões persistentes (reciclagem periódica, limite de requisições por conexão, drenagem em desligamento) para que mudanças de endereço sejam eventualmente adotadas. Porque: a resolução ocorre só ao conectar. Ver [desligamento gracioso](./11-desligamento-gracioso.md).
7. **DEVE** definir TTL negativo moderado (da ordem de minutos, não horas; acima de um dia é problemático) e evitar consultar nomes que ainda não existem em fluxos de provisionamento. Porque: nome consultado antes da criação fica "inexistente" nos caches até o TTL negativo vencer.
8. **DEVE** publicar cada zona em pelo menos dois servidores autoritativos independentes (preferencialmente em redes e, se o risco justificar, em provedores distintos). Porque: um único autoritativo é ponto único de falha de todo o domínio.
9. **DEVE** usar CNAME apenas onde permitido (nunca no apex nem junto de outros dados no mesmo nome) e evitar cadeias longas de aliases. Porque: viola o protocolo e cada salto soma consultas e TTLs.
10. **DEVE** escolher o mecanismo de cada nome por necessidade: nome estável para endereço estável, e registro de descoberta/balanceador para destinos que mudam com frequência. Porque: DNS com TTL curto não substitui um ponto de entrada estável. Ver [entrada de tráfego](./22-entrada-de-trafego-e-borda.md) e [proxies](./21-proxies-e-proxy-reverso.md).
11. **DEVE** deixar failover rápido para camadas que reagem por requisição ou conexão (balanceador, proxy, cliente com várias tentativas), usando DNS apenas como camada lenta e grosseira de redirecionamento regional. Porque: o tempo de reação do DNS é limitado por cache e conexões persistentes que ele não controla. A arquitetura multi-região em si está em [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/).
12. **DEVE** garantir que verificações de saúde do roteamento por DNS testem o que é próprio daquele destino (o ponto de entrada responde a uma requisição real, há capacidade local, as dependências exclusivas da região funcionam), e não só a porta aberta. Dependência compartilhada entre os destinos fica fora e vai para alarme. Exigir N falhas consecutivas para retirar e um tempo mínimo saudável antes de voltar, e prever o modo de último recurso (todos reprovados). Porque: só a porta aberta mantém destino quebrado; dependência compartilhada reprova todos juntos (ver [10](./10-verificacoes-de-saude-e-prontidao.md), regra 8); sem política para "todos reprovados", a resposta pode ser vazia, causando indisponibilidade total.
13. **DEVE** documentar e automatizar (infraestrutura como código) zonas, registros, delegações e TTLs, com revisão e plano de reversão. Porque: edição manual de DNS é causa frequente de incidentes e a mudança tem propagação lenta de reverter. Ver [infraestrutura como código](./15-infraestrutura-como-codigo.md).
14. **DEVERIA** usar zonas privadas para nomes internos, em vez de publicar endereços privados em zona pública. Porque: vaza topologia interna e produz respostas inúteis fora da rede.
15. **DEVERIA** que o resolvedor local das cargas seja um recursivo próximo (agente local ou cache por nó) com múltiplos upstreams e timeout/retry configurados. Porque: reduz latência, protege o resolvedor central de picos e tolera falha de um upstream.
16. **DEVERIA** reduzir a amplificação de consultas por domínios de busca: usar nomes totalmente qualificados (terminados em ponto) para destinos externos ou ajustar o limiar de pontos nas cargas que falam principalmente com nomes externos. Porque: cada nome curto pode gerar várias consultas antes da correta e sobrecarregar o DNS do agrupamento.
17. **DEVERIA** habilitar serve-stale no recursivo próprio, com limite máximo de idade. Porque: mantém clientes resolvendo durante indisponibilidade do autoritativo (aceitando dado possivelmente antigo).
18. **DEVERIA** monitorar a expiração de domínio, delegação e assinatura da zona (quando assinada). Porque: expirar o registro do domínio ou perder a cadeia de validação derruba tudo de uma vez.
19. **EVITAR** o endereço IP literal fixo em configuração, código ou listas de permissão sem justificativa; quando inevitável, documente quem é o dono e a rotina de atualização. Porque: ignora o DNS e o failover dele, e quebra silenciosamente quando o provedor muda o endereço.
20. **EVITAR** TTL 0 ou muito baixo (poucos segundos) como política geral. Porque: aumenta a latência, a carga no autoritativo e a exposição à falha dele; muitos resolvedores impõem um piso e o ganho é ilusório. Valor baixo é exceção temporária para uma mudança planejada.
21. **EVITAR** depender de ordem dos registros ou de balanceamento por rotação de respostas como distribuição de carga. Porque: recursivos e clientes reordenam, guardam em cache e fixam o primeiro; a distribuição observada é enviesada.
22. **EVITAR** resolver nomes na rota crítica de cada requisição sem cache local confiável. Porque: transforma cada requisição em dependência síncrona do DNS.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Endereço do destino é estável e a zona raramente muda | TTL longo (horas a dias) | TTL curto só nos nomes que mudam |
| Vai trocar o endereço de um nome | Baixe TTL, espere o TTL antigo, troque, mantenha o antigo vivo por TTL + folga de runtime, restaure TTL | Se o antigo desaparecer imediatamente, aceite erro para clientes com cache |
| Precisa reagir a falha de instância em segundos | Balanceador, proxy ou cliente com múltiplos endereços e reconexão | DNS com verificação de saúde só para falha regional ou instância grande |
| Precisa de failover entre regiões | Failover/saúde por DNS como camada grossa, com TTL curto e recursos de cada região capazes de absorver a carga | Se a recuperação precisa ser instantânea, use ponto de entrada de endereço único (anycast ou balanceador global) |
| Quer distribuir tráfego por proporção (migração gradual, canário) | Política ponderada, aceitando granularidade grossa e atraso de TTL | Se a proporção precisa ser exata e imediata, faça no balanceador/malha |
| Quer aproximar usuário do destino | Roteamento por latência/geografia, ciente de que a decisão usa a localização do resolvedor | Se a precisão importa, uma camada de borda que enxerga o IP do cliente |
| Nome só deve existir dentro da rede | Zona privada associada às redes certas | Se for acessado de fora, zona pública sem dados internos |
| Mesmo nome deve apontar a destinos diferentes dentro e fora | Split-horizon (zona privada + pública) e teste das duas visões | Prefira nomes distintos se a divergência confundir operação |
| Duas redes precisam resolver nomes uma da outra | Associar a zona privada às duas, ou encaminhamento condicional por sufixo | Evitar copiar zonas manualmente |
| Clientes são de longa duração (pools, streams) | Reciclar conexões e limitar cache do runtime | Se for impossível, use ponto de entrada estável (endereço fixo atrás de balanceador) |
| Instâncias de um serviço no agrupamento mudam o tempo todo | Nome de serviço estável do orquestrador; headless só para clientes que precisam ver todas as instâncias | Registro dedicado de descoberta ([23](./23-descoberta-de-servicos.md)) quando há metadados, saúde por instância e subconjuntos |
| Domínio é crítico e o autoritativo é ponto de falha | Segundo provedor autoritativo (zona replicada por transferência ou automação) | Um provedor, com monitoração e plano de migração testado |
| Ficou criado um nome que já foi consultado inexistente | Aguarde TTL negativo ou crie com antecedência | Em testes, use nomes únicos que ninguém consultou antes |

> Nota (posição minoritária): parte dos praticantes defende TTL curto (30 a 60 s) em todos os registros de aplicação, para ter reversão rápida e simplicidade operacional. A posição dominante nas fontes é diferenciar por função e baixar o TTL só antes de mudanças ou em registros de failover, pelo custo de carga, latência e dependência do autoritativo, e porque resolvedores e runtimes não respeitam TTLs muito baixos de forma uniforme. Também há divergência sobre o TTL "longo": o padrão antigo recomenda dias, enquanto a prática atual de plataformas costuma usar de minutos a poucas horas; adote o valor mais curto que a carga no autoritativo tolera para registros que podem precisar de troca.

> Nota (posição minoritária): alguns tratam o roteamento ponderado por DNS como mecanismo adequado de canário. Ele serve para proporções grosseiras; fica sujeito a cache e a conexões persistentes, que concentram carga em poucos clientes. Para canário preciso, use camada de proxy.

## Checklist

**Ao planejar**

- [ ] Listei todos os nomes de que o sistema depende (internos, externos, de terceiros) e quem resolve cada um.
- [ ] Defini TTL por nome conforme a função, com justificativa registrada.
- [ ] Verifiquei o cache de resolução (positivo e negativo) de cada runtime e cliente envolvido, e os valores configurados.
- [ ] Defini o tempo máximo de vida das conexões persistentes e como a troca de endereço será adotada.
- [ ] Defini se failover/roteamento por DNS é a camada correta; o tempo de reação é compatível com o objetivo de recuperação.
- [ ] Zonas públicas e privadas, delegações e visões (split-horizon) estão desenhadas, e as redes que resolvem cada zona, mapeadas.
- [ ] Há pelo menos dois autoritativos independentes por zona e plano para falha do provedor.
- [ ] Resolvedor das cargas tem upstreams redundantes, timeout e retry definidos.
- [ ] Há plano para pico de consultas (cache local, serve-stale, limites de taxa) e para a falha total do DNS (o que continua funcionando sem resolver).
- [ ] Domínios, certificados e assinaturas de zona têm renovação monitorada.

**Ao revisar**

- [ ] Nenhum TTL 0 ou de poucos segundos sem justificativa e prazo para reverter.
- [ ] CNAME não está no apex nem coexistindo com outros dados; não há cadeia longa de aliases.
- [ ] SOA com valores coerentes (MINIMUM moderado, serial monotônico, refresh/retry/expire dentro do esperado).
- [ ] Verificações de saúde testam o que é próprio de cada destino, sem dependência compartilhada entre eles, e o modo de "todos reprovados" foi simulado.
- [ ] Nomes externos nas cargas do agrupamento não geram expansão por domínios de busca (ou o custo foi medido).
- [ ] Nenhum IP literal hardcoded em código/config sem dono.
- [ ] Mudança de DNS passa por revisão, aplicada por automação, com reversão documentada.
- [ ] Métricas e alarmes de resolução (erros, latência, NXDOMAIN/SERVFAIL) existem e foram vistos num exercício.
- [ ] Houve teste de que clientes de longa duração adotam o novo endereço após a troca.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Após trocar o endereço, parte dos clientes continua no antigo por horas ou até reiniciar | Cache do runtime sem teto ou conexões persistentes sem reciclagem: limitar o cache, reciclar conexões, manter o antigo vivo |
| Reduzir o TTL no mesmo momento da mudança e "esperar propagar" | Reduzir antes, esperar o TTL anterior vencer, depois mudar |
| "Propagação do DNS" usada como explicação sem medição | Não existe propagação ativa: são caches expirando. Meça por resolvedor e por runtime |
| Nome recém-criado "não existe" para alguns clientes | Cache negativo: criar antes de consultar, TTL negativo menor, esperar |
| Failover por DNS prometido como "segundos" | O objetivo real é TTL + caches + conexões; usar camada de balanceamento para reação rápida |
| Todas as instâncias reprovam a verificação e o nome some ou responde vazio | Definir modo de último recurso (responder todos) e tirar da verificação a dependência compartilhada entre os destinos |
| Verificação de saúde de DNS só verifica porta aberta | Verificar uma requisição real no ponto de entrada e as dependências exclusivas do destino |
| Um só provedor autoritativo ou uma só região de DNS | Segundo provedor ou mais de um conjunto de servidores independentes |
| DNS interno sobrecarregado, latência alta em chamadas de saída | Reduzir expansão por domínios de busca (nomes totalmente qualificados), cache local por nó, escalar o resolvedor do agrupamento |
| Pico de consultas por reinício em massa ou tempestade de retries | Cache local, retry com backoff e jitter, serve-stale, limite de concorrência de resolução |
| Endereço privado em zona pública | Mover para zona privada |
| Nome interno com resposta diferente conforme a rede e ninguém sabe qual visão vale | Documentar visões, testar de cada rede e nomear de modo inequívoco |
| IP literal hardcoded que quebra quando o provedor muda endereço | Usar nome; se inevitável, dono e rotina de atualização |
| Rotação de A como "balanceador" e carga desigual | Balanceador/proxy de verdade; DNS só entrega o endereço dele |
| Registro apex em CNAME que derruba e-mail e delegação | Usar A/AAAA ou recurso de alias do provedor |
| NS apontando para CNAME ou delegação "lame" (servidor não autoritativo) | Corrigir para registros de endereço e conferir se cada servidor delegado responde com autoridade |
| Mudança manual no painel de DNS sem revisão | Infraestrutura como código com revisão e reversão |
| Domínio expira ou assinatura da zona vence | Renovação automática e alarme com antecedência |

## Exemplo agnóstico

Troca planejada do endereço de um serviço, com TTL e atraso de runtime explícitos.

```
# Dados do nome: api.exemplo.interno
estado_inicial:
  registro: A  api.exemplo.interno -> 10.0.0.10   TTL = 3600 s
  runtime_cliente: cache_resolucao = 60 s ; vida_maxima_conexao = 300 s

margem_total = TTL_antigo + cache_runtime + vida_conexao
             = 3600 + 60 + 300 = 3960 s   # ~66 min

passo 1 (T0)    reduzir TTL: A api -> 10.0.0.10  TTL = 60
passo 2 (T0+3600+folga) TTL antigo já expirou em todos os caches
passo 3 (T1)    trocar: A api -> 10.0.1.20  TTL = 60 ; manter 10.0.0.10 respondendo
passo 4 (T1+300+60+60) clientes com conexão antiga reciclada e cache expirado
passo 5 (T2)    verificar métricas: 0 conexões novas para 10.0.0.10
passo 6 (T2)    desligar 10.0.0.10 ; restaurar TTL = 3600
```

Cliente com resolução tolerante a falha (pseudocódigo):

```
função conectar(nome, porta):
    endereços = resolver(nome, timeout=1s, tentativas=2)   # cache de runtime com teto
    se endereços vazio e existe_ultima_resolução_boa(nome):
        endereços = ultima_resolução_boa(nome)             # serve-stale no cliente, com idade máxima
    para cada e em embaralhar(endereços):
        c = tentar_conectar(e, porta, timeout=500ms)
        se c: retorna c
    lançar erro_de_resolução_ou_conexão

pool:
    vida_maxima_conexão = 300 s ± jitter
    ao expirar: abrir nova conexão (resolve de novo), drenar a antiga
```

Zonas (esquema neutro):

```
zona pública  exemplo.com      : www -> balanceador_publico (TTL 300), NS em 2 provedores
zona privada  exemplo.interno  : db -> 10.1.2.3  (TTL 300), associada às redes A e B
encaminhamento: rede A -> consultas sufixo "b.exemplo.interno" -> resolvedor da rede B
```

## Referências

**Livros**

- Ilya Grigorik, *High Performance Browser Networking*, capítulo "Primer on Web Performance" (publicado abertamente pelo autor) — https://hpbn.co/primer-on-web-performance/ — embasa: a resolução de nomes é etapa de latência antes da conexão de cada origem nova e pode ser antecipada (pré-resolução), custo de cada ida e volta de rede.
- Cricket Liu, Paul Albitz, *DNS and BIND* (não aberto: citado por conhecimento consolidado), capítulos sobre zonas, delegação e cache — embasa: delegação, glue, zonas autoritativas, funcionamento do cache e TTL; as regras de hierarquia e cache constam também das RFCs abertas abaixo.

**Artigos/papers**

- IETF, RFC 1034 — Domain Names: Concepts and Facilities — https://www.rfc-editor.org/rfc/rfc1034 — embasa: hierarquia, zonas, delegação, glue, resolvedor versus servidor de nomes, TTL, CNAME.
- IETF, RFC 2308 — Negative Caching of DNS Queries — https://www.rfc-editor.org/rfc/rfc2308 — embasa: cache negativo (NXDOMAIN e NODATA), uso do SOA, teto de uma a três horas, cache de SERVFAIL por no máximo cinco minutos.
- IETF, RFC 8767 — Serving Stale Data to Improve DNS Resiliency — https://www.rfc-editor.org/rfc/rfc8767 — embasa: servir dado vencido, TTL de 30 s para dado stale, idade máxima de 1 a 3 dias, riscos.
- IETF, RFC 1912 — Common DNS Operational and Configuration Errors — https://www.rfc-editor.org/rfc/rfc1912 — embasa: CNAME no apex, NS para CNAME, valores de SOA, reduzir TTL antes de mudanças, glue.
- IETF, RFC 9156 — DNS Query Name Minimisation to Improve Privacy — https://www.rfc-editor.org/rfc/rfc9156 — embasa: o recursivo envia apenas a parte do nome necessária a cada nível.

**Blogs**

- Cloudflare Blog, "Announcing 1.1.1.1: the fastest, privacy-first consumer DNS service" — https://blog.cloudflare.com/dns-resolver-1-1-1-1/ — embasa: papel do recursivo e da hierarquia, cache como principal fator de velocidade, cache negativo agressivo, cache distribuído.

**Sites/guias de referência**

- Documentação do Kubernetes, "DNS for Services and Pods" — https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/ — embasa: nomes de serviços, serviço headless, SRV, domínios de busca e limiar de pontos (ndots) no resolvedor das instâncias.
- Documentação da AWS, Route 53 "Choosing a routing policy" — https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-policy.html — embasa: políticas de roteamento por DNS (simples, ponderada, latência, geolocalização, failover, vários valores) e uso em zonas privadas.
- Documentação da AWS, Route 53 "How Amazon Route 53 averts failover problems" — https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover-problems.html — embasa: modo de último recurso quando todos os registros reprovam, partição de rede e divergência de saúde entre localidades.
- Documentação da Oracle, Java Networking Properties — https://docs.oracle.com/en/java/javase/21/core/java-networking.html — embasa: cache de resolução positiva e negativa no runtime da linguagem, com padrões que podem ser infinitos em certas condições.
