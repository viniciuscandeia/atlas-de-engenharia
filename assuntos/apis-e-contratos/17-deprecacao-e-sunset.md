---
assunto: apis-e-contratos
topico: deprecacao-e-sunset
resumo: "Como retirar versões, endpoints, campos e comportamentos de uma API: política pública, sinalização legível por máquina, medição de uso por consumidor, comunicação, brownouts, desligamento e exceções."
quando_ler: "ao definir a política de ciclo de vida de uma API, ao marcar algo como obsoleto, ao planejar o desligamento de uma versão ou endpoint, ou quando um consumidor relevante não migra."
relacionados: [apis-e-contratos/16-versionamento-de-api, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/06-descricao-formal-de-contratos, apis-e-contratos/10-formato-de-erro, apis-e-contratos/18-contrato-de-rate-limiting-e-quotas, apis-e-contratos/21-design-de-sdk, apis-e-contratos/23-documentacao-e-experiencia-do-desenvolvedor, apis-e-contratos/24-governanca-e-ciclo-de-vida-de-apis, apis-e-contratos/15-schema-de-eventos-como-contrato, observabilidade-e-operacao, integracao-e-legado, sociotecnico]
---
# Deprecação e sunset

## Conceitos

**Deprecação** é o anúncio de que um elemento do contrato (versão, endpoint, campo, valor de enumeração, parâmetro, comportamento) não deve mais ser usado e será removido. Deprecar **não altera o comportamento**: o elemento continua funcionando igual. **Sunset** (desligamento) é o momento em que o elemento deixa de responder como antes. Entre os dois existe um intervalo de migração. Deprecação sem data de sunset é só um conselho.

Fases do ciclo, em ordem:

1. **Ativo**: suportado, sem aviso.
2. **Deprecado (advisory)**: marcado e anunciado, funciona normalmente, não aceita novos adotantes.
3. **Deprecado com data (compulsório)**: data de desligamento publicada, medição de uso ativa, comunicação direcionada.
4. **Brownout**: indisponibilidades programadas e curtas, que forçam dependentes ocultos a aparecer.
5. **Desligado (sunset)**: o elemento falha de forma definida e documentada.
6. **Removido**: código, infraestrutura e documentação retirados; a resposta de "túmulo" pode ser mantida.

Por que existe: todo elemento mantido custa código, testes, documentação, suporte e superfície de segurança, e atrasa a evolução do substituto. Por outro lado, a lei de Hyrum vale: com usuários suficientes, alguém depende de qualquer comportamento observável. Por isso retirar é difícil e exige processo, não só um anúncio. Deprecação sem dono, prazo e mecanismo de aplicação ("esperança não é estratégia") raramente termina.

Conceitos de apoio:

- **Compromisso de estabilidade**: o que o provedor promete publicamente e por quanto tempo. A política de deprecação é a metade final desse compromisso; o versionamento ([16](./16-versionamento-de-api.md)) é a outra.
- **Escopo do aviso**: o sinal aplica-se ao recurso que o devolve. O provedor pode documentar escopo maior (a API inteira), mas clientes genéricos só entendem o sentido básico.
- **Consumidor identificável**: cliente cujo uso pode ser atribuído a uma credencial, aplicação registrada ou identificador de cliente. Sem isso não há como alcançar quem depende.
- **Brownout**: falha intencional, curta e agendada do elemento deprecado, anunciada antes, para revelar consumidores esquecidos.

Este tópico não cobre a escolha do esquema de versões ([16](./16-versionamento-de-api.md)), nem clientes móveis antigos em campo (ver [../arquitetura-de-clientes/](../arquitetura-de-clientes/)), nem a substituição gradual de legado ([../integracao-e-legado/](../integracao-e-legado/)), nem débito técnico ([../decisoes-e-documentacao/](../decisoes-e-documentacao/)).

## Regras

### Política

1. **DEVE** publicar uma política de deprecação antes do primeiro consumidor externo: o que pode ser deprecado, prazo mínimo entre anúncio e desligamento por tipo de elemento, canais de aviso, quem aprova exceções. Porque: sem compromisso público, consumidores não podem planejar e cada desligamento vira negociação.
2. **DEVE** incluir na política, no mínimo: prazo mínimo de aviso; as fases do ciclo; como e onde os avisos aparecem; o comportamento após o desligamento; o que **não** é coberto (versões em pré-lançamento ou experimentais, correções de segurança urgentes); como pedir extensão. Porque: são as cinco coisas que um consumidor precisa saber para decidir quando migrar.
3. **DEVE** diferenciar níveis de estabilidade (experimental, pré-lançamento, estável) com prazos distintos, e proibir que um elemento nasça já deprecado em qualquer nível. Porque: experimentos precisam sair rápido; contratos estáveis precisam de prazo longo; elemento "nascido deprecado" é contradição.
4. **DEVERIA** fixar prazos mínimos proporcionais ao custo de migração do consumidor. Referências usuais: cerca de 6 meses para pré-lançamento; 12 meses ou mais para versão estável com consumidores externos ou integrações em dispositivos e sistemas de terceiros; semanas para uso estritamente interno e controlado. Porque: o prazo deve cobrir o ciclo de planejamento do consumidor, não o do provedor.
5. **DEVE** obter o consentimento do prazo junto a parceiros externos relevantes e a aprovação dos clientes antes do desligamento definitivo, ou registrar a exceção formalmente (ver Exceções). Porque: desligar uma API em uso por quem não foi ouvido é incidente provocado pelo provedor.
6. **DEVE** designar um responsável nomeado por cada deprecação em curso, com meta de remoção e marcos intermediários. Porque: deprecação sem dono estaciona indefinidamente.
7. **DEVERIA** planejar a retirada na criação: ao lançar um elemento, saber como o consumidor sairá dele e quanto tempo se compromete a mantê-lo. Porque: é muito mais barato projetar a saída do que improvisá-la.

### Sinalização no contrato

8. **DEVE** marcar o elemento como deprecado na especificação formal do contrato (campo, parâmetro, operação, valor de enumeração), com a explicação e o substituto na descrição. Porque: geradores de SDK, documentação, linters e verificadores de mudança consomem a especificação ([06](./06-descricao-formal-de-contratos.md)).
9. **DEVE** sinalizar a deprecação também em tempo de execução, nas respostas do elemento deprecado, com o cabeçalho padronizado de deprecação (data de início ou planejada) e, quando houver data, o cabeçalho padronizado de desligamento (nomes e formatos nas Referências). Porque: a especificação só é lida em tempo de desenvolvimento; o cabeçalho chega ao cliente que já está em produção.
10. **DEVE** garantir que a data de desligamento não seja anterior à data de deprecação. Porque: a combinação é incoerente e o padrão manda o desenvolvedor consultar o provedor.
11. **DEVE** tratar a data de desligamento como compromisso do provedor, ainda que o padrão a defina como dica para o cliente. Porque: o cliente a usa para agendar a migração; se ela mudar, deve mudar por anúncio explícito.
12. **DEVERIA** adicionar às respostas uma ligação de relação padronizada para a documentação da deprecação e/ou para o guia de migração. Porque: leva o desenvolvedor do log ao procedimento em um clique.
13. **DEVERIA** repetir o aviso em canais que o desenvolvedor realmente vê: avisos de compilação/execução do SDK ([21](./21-design-de-sdk.md)), mensagens de CLI, console do desenvolvedor, changelog, e-mail ao contato registrado. Porque: o cabeçalho sozinho não é lido por humanos.
14. **DEVERIA** monitorar também no lado do cliente: bibliotecas e gateways do consumidor que registram os cabeçalhos de deprecação e desligamento e abrem alerta. Porque: transforma o sinal em ação automática.
15. **DEVE** manter o sinal em **todas** as respostas do elemento deprecado, inclusive erros e respostas condicionais. Porque: clientes que só exercitam o caminho de erro também precisam saber.
16. **EVITAR** o cabeçalho de desligamento enquanto não houver data decidida. Porque: ele significa "deixará de responder"; um sunset sem compromisso erosiona a confiança em todos os outros.
17. **EVITAR** deprecar por mudança de comportamento silenciosa ("deprecação furtiva"). Porque: mudar semântica sem aviso é quebra de contrato, não deprecação ([14](./14-compatibilidade-e-evolucao-de-schema.md)).

### Medição e descoberta de consumidores

18. **DEVE** medir, por consumidor, o uso de todo elemento deprecado desde o dia do anúncio: contagem de chamadas, última chamada, versão do cliente/SDK, ambiente. Porque: sem a lista de quem ainda usa, não se sabe se é seguro desligar nem a quem avisar ([../observabilidade-e-operacao/](../observabilidade-e-operacao/)).
19. **DEVE** exigir identificação do consumidor (credencial por aplicação, identificador de cliente, contato registrado) como condição de uso da API. Porque: tráfego anônimo não pode ser avisado.
20. **DEVERIA** acompanhar uma curva de adoção do substituto e uma curva de uso do deprecado, com metas por marco (ex.: 50%, 90%, 99% migrado). Porque: permite decidir cedo se o prazo é viável.
21. **DEVERIA** combinar fontes: logs de acesso, métricas por cliente, busca em código próprio, tickets de suporte, programa de parceiros. Porque: logs só mostram quem chamou nos últimos dias; sistemas de uso sazonal ou raro escapam.
22. **DEVE** tratar chamadores sem identificação restante como risco aceito explicitamente, com decisão registrada. Porque: não existe como avisá-los; o comportamento pós-desligamento é o único canal.

### Comunicação

23. **DEVE** anunciar a deprecação em um canal oficial permanente (changelog público) com: o que muda, por quê, data de deprecação, data de desligamento, substituto, guia de migração, contato. Porque: é a fonte única e citável.
24. **DEVE** avisar diretamente cada consumidor ainda ativo, por contato registrado, em marcos fixos (ex.: no anúncio, a 50% do prazo, a 90 dias, a 30 dias, a 7 dias do sunset), com o uso medido dele. Porque: aviso genérico é ignorado; aviso com "você fez N chamadas ontem" é lido.
25. **DEVE** publicar um guia de migração antes ou junto do anúncio: mapeamento de-para, diferenças de semântica, exemplos antes/depois, como testar, como voltar atrás. Porque: o prazo só é justo se existe caminho documentado.
26. **DEVERIA** oferecer ferramentas de migração quando a mudança for mecânica (script de conversão, modo de compatibilidade, verificador que aponta usos). Porque: reduz o custo do consumidor e o suporte do provedor.
27. **DEVERIA** disponibilizar um ambiente de teste do substituto com a mesma credencial, antes do anúncio de deprecação. Porque: ninguém migra para algo que não pode validar.
28. **DEVE** garantir que o substituto esteja estável e disponível antes de anunciar a deprecação. Porque: deprecar sem destino transfere o problema ao consumidor.
29. **EVITAR** avisos em excesso e não acionáveis. Porque: fadiga de alerta faz os avisos importantes serem ignorados; cada aviso deve dizer o próximo passo e aparecer no momento da ação.

### Desligamento

30. **DEVERIA** executar brownouts antes do desligamento definitivo: janelas curtas e crescentes (ex.: 1 hora, depois 12, depois 24 ou 48 horas), em horários anunciados, em que o elemento deprecado falha com status de indisponibilidade temporária, código de erro próprio de brownout, fim previsto da janela e link do guia. A resposta definitiva de removido **DEVE** ficar para depois do desligamento. Porque: revela dependentes ocultos com dano limitado; já o "removido permanentemente" faz clientes e intermediários desistirem de vez de algo que volta em horas.
31. **DEVE** anunciar o calendário completo dos brownouts no canal oficial e por contato direto, com data, hora em UTC e duração. Porque: brownout surpresa é indisponibilidade não comunicada.
32. **DEVE** definir a resposta pós-desligamento antes de desligar: status de erro estável e distinto de erro genérico (ex.: "removido permanentemente", ou redirecionamento quando existir equivalente exato), corpo no formato de erro padrão com código de erro específico e link do guia de migração ([10](./10-formato-de-erro.md)). Porque: quem esqueceu de migrar precisa descobrir a causa em segundos.
33. **DEVE** desligar de forma reversível primeiro: bloqueio no gateway/roteamento, com código ainda no lugar, e só depois de um período de observação remover código e dados. Porque: permite religar se aparecer dependente crítico.
34. **DEVERIA** desligar por etapas de exposição (consumidores de menor risco, ambientes não produtivos, depois restante) quando a base é grande. Porque: reduz o raio de dano de um dependente não identificado.
35. **DEVERIA** acompanhar o desligamento com monitoramento reforçado: taxa de erro do elemento removido por consumidor, tickets, canal de contato com plantão. Porque: a janela de maior risco é nas primeiras horas.
36. **DEVE** preservar a resposta pós-desligamento (túmulo) por tempo longo após a remoção. Porque: sem ela, quem chega depois recebe erro opaco de "não encontrado".
37. **DEVE** remover também documentação, exemplos, SDKs, dados exclusivos e regras de infraestrutura do elemento. Porque: sobra de código morto vira superfície de ataque e custo; documentação residual induz novos adotantes.
38. **DEVERIA** impedir novos usos durante a deprecação: bloqueio de novas credenciais, aviso na análise estática/revisão de código do próprio provedor, lista de quem pode depender. Porque: o número de dependentes só pode decrescer.

### Exceções

39. **DEVE** registrar toda exceção (extensão de prazo, exceção por consumidor, manutenção pós-sunset) com consumidor, motivo, nova data, responsável da aprovação e custo estimado. Porque: exceção sem registro vira regra tácita.
40. **DEVERIA** priorizar, para consumidor relevante que não migra a tempo, nesta ordem: ajuda técnica direta com a migração; extensão com prazo curto e fixo; manutenção isolada e paga ou com contrapartida; adaptador do lado do provedor com custo explícito. Porque: ordenar do menos ao mais custoso mantém a data como incentivo.
41. **DEVE** manter segurança como fator de corte: elemento com falha de segurança grave pode ser desligado sem respeitar o prazo normal, com comunicação imediata e mitigação, porque o risco ao consumidor supera o da quebra. A política deve prever esse caso. Porque: evita decidir sob pressão sem regra.
42. **EVITAR** extensões sem data ("até migrarem"). Porque: o prazo deixa de existir e a deprecação nunca termina.
43. **EVITAR** pausar o desligamento por um único consumidor sem custo. Porque: ensina todos os demais a esperar.

### Eventos e outros contratos

44. **DEVERIA** aplicar o mesmo ciclo a schemas de eventos, webhooks e arquivos trocados, com prazo, anúncio e medição de consumidores por assinatura ([15](./15-schema-de-eventos-como-contrato.md), [19](./19-webhooks-de-saida.md)). Porque: o dano de quebrar contrato assíncrono é maior e menos visível.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Elemento nunca foi estável (experimental, pré-lançamento) | Remover com aviso curto e prazo do nível de estabilidade | Seguir a política do nível estável |
| Há substituto equivalente e estável | Anunciar deprecação com data de sunset e guia | Não deprecar ainda; construir o substituto antes |
| Só consumidores internos, todos identificáveis | Prazo curto, migração coordenada, sem brownout se todos confirmaram | Prazo da política externa |
| Consumidores externos | Prazo longo, consentimento de parceiros, brownouts, contato direto | n/a |
| Mudança é mecânica | Fornecer ferramenta/modo de compatibilidade | Guia manual com exemplos |
| Uso medido do deprecado chega a zero e fica assim por um ciclo completo de uso | Desligar com bloqueio reversível | Continuar medindo e avisando |
| Uso restante vem de poucos consumidores identificados | Contato direto, plano individual de migração | Brownout para localizar o restante |
| Uso restante é de tráfego não identificado | Brownouts crescentes; depois desligar com resposta explícita | n/a (não há outra via) |
| Consumidor relevante não migra a tempo | Estender uma única vez com data fixa e custo explícito | Desligar e manter plano de recuperação rápida |
| Risco de segurança grave | Desligar já, comunicar, oferecer mitigação | Seguir o calendário normal |
| Mudança de campo opcional, de baixo impacto | Marcar na especificação, avisar no changelog, prazo menor | Tratar como deprecação de endpoint |
| Remoção muda a semântica de um comportamento sem elemento visível | Nova versão e deprecação da antiga ([16](./16-versionamento-de-api.md)) | Mudança aditiva ([14](./14-compatibilidade-e-evolucao-de-schema.md)) |

> Nota (posição minoritária): algumas organizações nunca desligam versões antigas e isolam o comportamento antigo em camadas de compatibilidade, preferindo pagar o custo de manutenção a quebrar consumidores. Funciona quando a compatibilidade é barata e o negócio tolera o custo; ao contrário, a posição dominante é ter política e retirar. Outra divergência: a norma de cabeçalho de desligamento a considera pouco adequada para a fase "deprecado mas ainda funcionando"; na prática ela é usada assim mesmo, desde que a data seja firme.

> Nota (posição minoritária): para APIs com uma única parte consumidora e controlada, parte da literatura dispensa política formal e brownouts, bastando coordenação direta.

## Checklist

**Ao planejar**

- [ ] A política de deprecação está publicada, com prazo mínimo por nível de estabilidade.
- [ ] Todo consumidor externo é identificável e tem contato registrado.
- [ ] O substituto existe, está estável e foi testado em ambiente de validação.
- [ ] O guia de migração e o mapa de-para estão escritos.
- [ ] Existe um responsável nomeado e metas por marco (uso medido, adoção do substituto).
- [ ] A medição de uso por consumidor está ativa antes do anúncio.
- [ ] A resposta pós-desligamento e o calendário de brownouts estão definidos.
- [ ] O prazo foi combinado com parceiros externos relevantes.

**Ao revisar**

- [ ] O elemento está marcado como deprecado na especificação formal.
- [ ] As respostas trazem cabeçalho de deprecação, de desligamento (se houver data) e link para o guia.
- [ ] A data de desligamento não é anterior à de deprecação.
- [ ] O anúncio saiu no changelog e por contato direto, com o uso medido de cada consumidor.
- [ ] Bloqueio de novos usos está ativo.
- [ ] Cada exceção está registrada com data e responsável.
- [ ] O desligamento é reversível por bloqueio antes da remoção de código.
- [ ] Documentação, SDKs, dados e regras do elemento foram removidos após o sunset.
- [ ] A resposta pós-desligamento é estável, específica e persistente.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Deprecação só em nota de rodapé da documentação | Marcar na especificação, no cabeçalho de resposta e no changelog |
| Aviso sem data de desligamento | Fixar e publicar data; sem data é só conselho |
| Data de desligamento que muda a cada mês | Tratar como compromisso; mudar só por anúncio com justificativa e uma vez |
| Ninguém sabe quem ainda chama o endpoint | Instrumentar uso por consumidor; exigir credencial identificada |
| Desligamento no dia marcado sem nenhum ensaio | Brownouts crescentes antes do sunset |
| Brownout sem aviso | Calendário publicado e contato direto antes de cada janela |
| Corte com erro genérico "não encontrado" ou erro de servidor | Resposta específica, estável, com link do guia |
| Substituto "quase pronto" no momento do anúncio | Só anunciar com substituto estável e validado |
| Aviso enviado a lista genérica | Contato por consumidor com o uso medido |
| Deprecação sem dono ou sem marcos | Nomear responsável; metas e revisão periódica |
| Prorrogação sem data | Extensão única, data fixa, custo explícito |
| Campo deprecado ainda aceito em novos clientes | Bloquear novos usos; documentar o substituto |
| Remoção do código no mesmo dia do desligamento | Bloquear primeiro; remover após período de observação |
| Mensagens de deprecação em todo chamado do SDK, sem prioridade | Avisos acionáveis, relevantes, agrupados por consumidor |
| Versão antiga mantida para sempre "por segurança" | Política com prazo; custo de manutenção visível |
| Mudança de semântica passada como correção | Nova versão e deprecação do comportamento antigo |

## Exemplo agnóstico

Linha do tempo de uma versão estável de API com consumidores externos, 12 meses de prazo mínimo:

```
T0      Substituto estável publicado; ambiente de teste aberto.
T0+0    Anúncio: changelog + e-mail por consumidor + marcação na especificação.
        Respostas da versão antiga passam a trazer:
          <cabeçalho-deprecação>: <data de T0 como timestamp>
          <cabeçalho-desligamento>: <data de T0+12m em HTTP-date>
          Link: <url do guia>; rel="<relação de deprecação>"
        Medição de uso por consumidor ligada; novas credenciais não recebem
        acesso à versão antiga.
T0+6m   Revisão: uso restante por consumidor; contato direto aos que
        permanecem; ferramenta de migração oferecida.
T0+9m   Contato direto com quem tem uso > 1% do tráfego; plano individual.
T0+11m  Brownout 1: 1 hora, em horário comercial, anunciado.
T0+11m+1w  Brownout 2: 12 horas. Uma semana depois, brownout 3: 24 horas.
        Durante a janela: 503 com Retry-After até o fim dela, código
        "VERSAO_EM_BROWNOUT" e link do guia.
T0+12m  Desligamento: bloqueio no gateway. Resposta fixa:
          status "removido permanentemente"
          corpo: { type: "https://api.exemplo/erros/versao-removida", code: "VERSAO_REMOVIDA",
                   status: 410, title: "Versão removida", detail: "...", instance: "req_...", guia: "<url>" }
T0+12m+30d  Sem incidentes: remover código, regras e documentação.
        Resposta de túmulo mantida por tempo longo.
```

Pseudocódigo da decisão de desligamento por consumidor:

```
para cada consumidor c com uso_30d(elemento) > 0:
    se c.contato é nulo:        risco_aceito.registrar(c)
    senão se c.migrado:         ignorar
    senão:                      avisar(c, uso_medido(c), data_sunset)

se dias_para_sunset <= 0 e todos os consumidores relevantes migrados ou com exceção registrada:
    bloquear_no_gateway(elemento)
    manter_resposta_de_tumulo(elemento)
senão:
    estender_uma_vez(data_fixa) ou escalar para o dono
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright (orgs.), *Software Engineering at Google*, cap. 15 "Deprecation" — https://abseil.io/resources/swe-book/html/ch15.html — embasa: código como passivo, deprecação advisory versus compulsória, dono explícito, avisos acionáveis e relevantes, planejar a saída no projeto, lei de Hyrum, ferramentas de descoberta, migração e prevenção de retrocesso.
- Mehdi Medjaoui et al., *Continuous API Management*; JJ Geewax, *API Design Patterns* (não abertos: citados por conhecimento consolidado) — cap. sobre ciclo de vida/deprecação em ambos — embasa apenas a prática de tratar a retirada como etapa planejada do ciclo de vida; as regras acima estão confirmadas por fontes abertas.

**Artigos/papers**

- E. Wilde, RFC 8594, *The Sunset HTTP Header Field* — https://www.rfc-editor.org/rfc/rfc8594 — embasa: cabeçalho de desligamento (nome `Sunset`, valor HTTP-date futuro, dica não garantia), relação de link `sunset`, escopo, apropriado à fase em que o recurso deixa de funcionar, comportamentos possíveis após a data, considerações de segurança.
- S. Dalal e E. Wilde, RFC 9745, *The Deprecation HTTP Response Header Field* — https://www.rfc-editor.org/rfc/rfc9745 — embasa: cabeçalho de deprecação (nome `Deprecation`, valor Structured Field Date em segundos, ex. `@1688169599`), relação de link `deprecation`, deprecar não altera o comportamento, data de desligamento não anterior à de deprecação, escopo e segurança.

**Blogs**

- GitHub Changelog, "Brownout notice: API authentication via query parameters for 48 hours" — https://blog.github.com/changelog/2021-08-10-brownout-notice-api-authentication-via-query-parameters-for-48-hours/ — embasa: brownouts agendados e crescentes, hora em UTC e duração, data de remoção final, comunicação prévia da deprecação, migração por mudança do local da credencial.
- Stripe Engineering, "APIs as infrastructure: future-proofing Stripe with versioning" — https://stripe.com/blog/api-versioning — embasa: custo de manter versões antigas, compatibilidade de longa duração como compromisso, changelog gerado, dilema de retirar versões para quem não pode atualizar (a fonte não descreve política formal de prazos).

**Sites/guias de referência**

- Zalando, *RESTful API Guidelines*, seção de deprecação — https://opensource.zalando.com/restful-api-guidelines/ — embasa: refletir deprecação na especificação, obter aprovação de clientes antes do desligamento, consentimento de parceiros sobre o prazo, monitorar uso de API deprecada, adicionar cabeçalhos de deprecação e desligamento, monitorar esses cabeçalhos, não adotar APIs deprecadas.
- Google, AIP-185 (versionamento e deprecação) — https://google.aip.dev/185 — embasa: marcação de deprecação em campos e operações, período razoável e bem comunicado, 180 dias de referência para pré-lançamento, funcionalidade não pode chegar já deprecada a outro nível de estabilidade, alpha removível sem aviso.
