---
assunto: resiliencia-e-tolerancia-a-falhas
topico: rate-limiting-como-protecao
resumo: Limitar a taxa ou a concorrência por chamador para proteger a capacidade e garantir justiça, com chave, camadas, valor do limite, limitação no cliente e política de falha do limitador.
quando_ler: ao decidir quem pode consumir quanto de um serviço, ao proteger uma dependência frágil, ao definir onde e por qual identidade aplicar limites, ou ao desenhar o que acontece quando o limitador falha.
relacionados: [resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting, resiliencia-e-tolerancia-a-falhas/12-load-shedding, resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados, apis-e-contratos, multi-tenancy, seguranca-por-design]
---
# Rate limiting como proteção do sistema

## Conceitos

**Rate limiting (limitação de taxa)** é a rejeição deliberada, por chamador, do tráfego que excede um limite pré-definido. O limite é uma propriedade do par (chamador, recurso), não do estado instantâneo do servidor. O objetivo é que o excesso de um chamador não degrade os demais nem esgote a capacidade. Os termos *throttling* e *limitação de taxa* são usados quase como sinônimos; neste tópico, "limitar" abrange tanto limites de taxa (requisições por unidade de tempo) quanto de concorrência (requisições em andamento ao mesmo tempo).

**Objetivos legítimos** (cada um leva a decisões de projeto diferentes):

1. **Proteger contra abuso acidental**: script descontrolado, bug de cliente que entra em laço, reconexão em massa, retentativa sem controle. É o caso mais frequente e o mais importante para resiliência. Defesa contra abuso intencional e fraude pertence a [seguranca-por-design](../seguranca-por-design/) e ao tópico de abuso (assunto de segurança); aqui só interessa o tráfego legítimo que se excede.
2. **Garantir justiça (fairness)**: cada chamador deve perceber o serviço como se fosse o único (experiência "single-tenant"). Como as cargas dos chamadores são em geral não correlacionadas, um pico súbito costuma vir de um só chamador, e limitar por chamador rejeita apenas o excesso dele.
3. **Proteger uma dependência frágil**: o limite é aplicado nas chamadas de saída, para que o sistema não inunde uma dependência lenta ou com erros (ver "limitação no lado do cliente").
4. **Tornar a capacidade previsível**: limites explícitos viram teto de utilização e insumo para dimensionamento e custo.

**Rate limiting versus load shedding.** São mecanismos complementares com objetivos distintos:

| Aspecto | Rate limiting | Load shedding (ver [12](./12-load-shedding.md)) |
|---|---|---|
| Pergunta que responde | "Este chamador já usou mais do que lhe cabe?" | "Este servidor está sobrecarregado agora?" |
| Gatilho | Contador por chave contra um limite configurado | Sinal de saturação local (utilização, atraso de fila, concorrência) |
| Quem é rejeitado | O chamador que excedeu o seu limite | Tráfego de menor prioridade ou o excedente, independentemente de quem o enviou |
| Protege contra | Um chamador dominar a capacidade; pico de um só tenant | Soma de cargas (inclusive legítimas) acima da capacidade; degradação do que já foi aceito |
| Falha típica se usado sozinho | Todos os chamadores dentro da cota ainda somam mais que a capacidade | Um chamador abusivo faz todos receberem erro |
| Sinal ao cliente | Erro de cota (cliente deve reduzir a taxa) | Erro de indisponibilidade temporária (servidor está sem capacidade) |

Rate limiting sem load shedding deixa o serviço exposto à soma de chamadores bem-comportados (a soma das cotas pode superar a capacidade, e isso é intencional). Load shedding sem rate limiting faz um chamador abusivo derrubar a experiência de todos. Use os dois, em camadas.

**Limite de taxa versus limite de concorrência.** Taxa (requisições/s) e concorrência (requisições em andamento) protegem gargalos diferentes. Se o recurso que satura primeiro é CPU, fila ou uma dependência com concorrência fixa, um limite de taxa não protege: requisições lentas se acumulam e a concorrência explode mesmo com taxa constante. Limite de concorrência é o mais adequado para endpoints caros e para quem processa trabalho em paralelo; ver também [bulkhead](./08-bulkhead-e-isolamento-de-recursos.md).

**Limite nominal não é capacidade.** Capacidade é o que a frota consegue servir; limite é a cota por chamador. A soma das cotas pode legitimamente exceder a capacidade total, porque é improvável que todos os chamadores atinjam o teto ao mesmo tempo. O efeito colateral é que um chamador acima da cota recebe erro mesmo com folga na frota; por isso cotas devem ser visíveis, gerenciáveis e, quando possível, deixar o chamador "pegar emprestada" capacidade ociosa (burst sobre folga), devolvida quando o dono da capacidade precisar dela.

## Regras

1. **DEVE** definir o objetivo de cada limitador (abuso acidental, justiça, proteção de dependência, previsibilidade de custo) antes de escolher chave, valor e camada. Porque: o objetivo determina a chave e o comportamento em falha; um limite "por precaução" sem objetivo vira causa de incidente.
2. **DEVE** combinar rate limiting com load shedding e com limite de concorrência, não escolher um só. Porque: cada um cobre um modo de falha que os outros não cobrem (chamador dominante, soma de chamadores, requisições lentas acumuladas).
3. **DEVE** limitar por identidade autenticada do chamador (conta, tenant, credencial de integração) como chave primária, com o recurso ou a operação como dimensão adicional quando o custo varia. Porque: é a unidade pela qual se quer justiça e pela qual a cota pode ser negociada e explicada.
4. **DEVE** definir uma política explícita para tráfego sem identidade (não autenticado, credencial inválida, origem desconhecida): aplicar limite por origem de rede ou por bucket compartilhado "anônimo", mais restrito que o dos identificados. Porque: sem isso, o tráfego não identificado fica sem limite ou, pior, consome o limite de alguém.
5. **DEVERIA** usar limite por origem de rede (endereço) apenas como camada grosseira de última instância, nunca como chave de justiça. Porque: endereços são compartilhados (NAT, proxies corporativos) e mutáveis, e punem inocentes ou deixam passar abusadores.
6. **DEVE** aplicar limites em camadas (borda, serviço, cliente) com valores coerentes entre si: o limite de uma camada externa não pode ser menor que o necessário para o tráfego legítimo que a camada interna aceita, e a camada interna deve ser o limite efetivo de negócio. Porque: limites contraditórios geram erros que ninguém consegue explicar nem depurar.
7. **DEVE** derivar o valor do limite da capacidade medida (teste de carga até além do ponto de quebra, em unidade de recurso real) e revisá-lo quando custo por requisição, dependências ou SLO mudarem. Porque: um limite escolhido por intuição ou copiado de outro serviço protege nada ou rejeita tráfego saudável.
8. **DEVE** normalizar o custo das operações: operações mais caras (escritas, relatórios, varreduras) consomem mais da cota que operações baratas, ou têm cotas próprias. Porque: limite uniforme por requisição abre um vetor de esgotamento via a operação mais cara.
9. **DEVE** decidir e documentar a política de falha do limitador (aberto ou fechado) por limitador, e testá-la por injeção de falha. Porque: a falha do armazenamento de contadores é um evento esperado e a resposta padrão (acidental) costuma ser a errada.
10. **DEVERIA** falhar aberto em limitadores cujo objetivo é justiça ou proteção contra abuso acidental, com timeout curto na consulta ao contador e captura de exceções em todos os níveis. Porque: o limitador existe para proteger a disponibilidade; derrubar a API por falha do limitador inverte o propósito.
11. **DEVE** falhar fechado (ou degradar para um limite local conservador) quando o limitador protege recurso cujo excesso causa dano irreversível ou custo ilimitado, e **DEVERIA** preferir o limite local conservador ao fechamento total. Porque: abrir sem proteção nesses casos transforma a falha do limitador em incidente de segurança ou de custo.
12. **DEVE** manter um limitador local de segurança (por instância, com valor generoso) mesmo quando o limite principal é global e centralizado. Porque: é a rede de proteção quando o contador compartilhado fica indisponível.
13. **DEVE** lançar todo limitador novo em modo de observação (conta e registra o que bloquearia, sem bloquear) antes de ativá-lo, e ter chave de desligamento (kill switch) operável sem deploy. Porque: limites mal calibrados bloqueiam tráfego legítimo; observação mostra o impacto real antes do dano.
14. **DEVE** tornar configuração de limites alterável em tempo de execução, com trilha de auditoria. Porque: durante um incidente, implantar para ajustar limite é lento e arriscado.
15. **DEVE** tornar a rejeição mais barata que o trabalho que ela evita: rejeitar no início do pipeline, antes de autenticação pesada, desserialização ou política complexa; e testar a carga do próprio caminho de rejeição. Porque: uma enxurrada de requisições rejeitadas ainda pode saturar o serviço.
16. **DEVE** retornar ao chamador um erro de cota distinguível de erro de indisponibilidade do servidor e que informe quando tentar de novo (contrato em [apis-e-contratos](../apis-e-contratos/)). Porque: sem sinal distinguível o cliente não sabe se deve reduzir a taxa ou esperar o servidor se recuperar.
17. **DEVE** fazer o cliente respeitar o sinal de limitação: retentativa com backoff e jitter, orçamento de retentativas e interrupção de retentativas quando o erro é frequente ([05](./05-retentativas-backoff-e-jitter.md)). Porque: clientes limitados que retentam sem controle multiplicam a carga e transformam o limite em amplificador.
18. **DEVE** propagar sinais de limitação recebidos de dependências para os chamadores, em vez de escondê-los com retentativa silenciosa ou erro genérico. Porque: se o sinal é absorvido, os chamadores não desaceleram e a sobrecarga volta para cima em cascata ([03](./03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md)).
19. **DEVERIA** aplicar limitação no lado do cliente (limite de concorrência por dependência e limitação adaptativa) em chamadores internos de alto volume. Porque: rejeitar localmente poupa rede e servidor e propaga o estado do backend para os clientes mais depressa.
20. **DEVERIA** instrumentar cada rejeição com chave, limite, operação e identidade, e alarmar sobre limitação ampla (muitos chamadores ao mesmo tempo). Porque: limitação generalizada indica limite errado, capacidade insuficiente ou incidente, não abuso.
21. **EVITAR** usar cache como substituto de limite. Porque: cache reduz a carga média, mas não limita o pico; cada falha de cache chega à origem.
22. **EVITAR** limites configurados uma vez e esquecidos. Porque: custo por operação, capacidade de dependências e SLO mudam, e limitadores adaptativos não acompanham todos os tipos de deriva.

## Decisões

**Por qual identidade limitar**

| Se | Faça | Senão |
|---|---|---|
| O chamador é autenticado e é a unidade de justiça (conta, tenant) | Chave = identidade do chamador, mais operação/recurso quando o custo varia | Ver linhas abaixo |
| O custo varia muito por operação | Débito ponderado (operação cara = vários tokens) ou cota por classe de operação; cobrar o custo real após a chamada quando só é conhecido depois | Cota uniforme por requisição é aceitável só se custos forem homogêneos |
| Há credenciais de integração distintas sob a mesma conta | Chave = credencial, com teto agregado por conta | Chave = conta |
| Tráfego não autenticado ou identidade inválida | Bucket anônimo compartilhado e restrito, mais limite por origem de rede como camada grosseira | Rejeitar antes de qualquer trabalho caro |
| Cardinalidade da chave é praticamente ilimitada (endereços, objetos, linhas) | Estruturas aproximadas de itens mais frequentes (heavy hitters, filtros de contagem) para limitar memória | Contadores exatos por chave só se a cardinalidade for pequena |
| Uma chave concentra tráfego (chave quente) | Migrar o controle dessa chave para decisão local nas instâncias | Contador central sem tratamento de chave quente |

**Em quais camadas limitar**

| Camada | O que limitar | Característica |
|---|---|---|
| Borda (gateway, balanceador) | Taxa grosseira por identidade/origem, filtragem de tráfego claramente abusivo | Protege a frota de tráfego que não deveria nem chegar; barata, pouco contexto de negócio |
| Serviço | Taxa e concorrência por chave de negócio, com custo por operação | Limite efetivo de justiça; conhece identidade, operação e custo |
| Dependência/recurso compartilhado | Concorrência por partição, por pool ou por dependência (bulkhead) | Protege o gargalo real; ver [08](./08-bulkhead-e-isolamento-de-recursos.md) |
| Cliente (chamador interno) | Limite de saída e limitação adaptativa por dependência | Impede que o chamador inunde um serviço menor; atua antes da rede |

Coerência entre camadas: limite da borda **maior ou igual** ao do serviço para o mesmo chamador (a borda só filtra o grosseiro); registre o limite efetivo e a camada que rejeitou em toda rejeição; evite o mesmo chamador ter cotas diferentes em camadas diferentes sem relação documentada; ao mudar um limite, revise todas as camadas na mesma mudança.

**Limite estático versus derivado da capacidade medida**

| Se | Faça | Senão |
|---|---|---|
| Capacidade é estável e o custo por requisição varia pouco | Limite estático por chamador, derivado de teste de carga, com margem; revisão periódica | Limite derivado de sinal de saturação |
| Capacidade ou custo variam com carga, mix de operações ou estado da dependência | Limite adaptativo (ajusta por latência, fila ou taxa de aceitação) **sempre** com teto máximo fixo e piso | Estático com margem maior |
| A soma das cotas excede a capacidade (intencional) | Complementar com load shedding por prioridade; cotas por criticidade | Cotas somam ≤ capacidade (mais simples, mais ocioso) |
| Cliente grande ou crescimento esperado | Cota inicial com burst generoso e aumento automático conforme uso | Cota fixa quando o chamador depende dela (controle de custo, produto) |

**Como derivar o valor do limite (procedimento)**

1. Meça capacidade em recurso real (CPU, memória, conexões, I/O) por unidade de frota, não em requisições/s, porque o custo por requisição muda.
2. Teste de carga **além** do ponto de quebra; o desejável é que o goodput (trabalho útil) se mantenha plano perto da saturação. Meça disponibilidade e latência vistas pelo cliente.
3. Defina a capacidade utilizável (com margem para falha de uma unidade de isolamento e para o tempo de escalar).
4. Reparta em cotas: soma das cotas pode exceder a capacidade (sobre-assinatura), na proporção da probabilidade de pico simultâneo, e proteja o restante com load shedding.
5. Execute em modo de observação, compare com tráfego real, ajuste, ative.
6. Meça as rejeições de chamadores que estão dentro do uso planejado: devem ser zero. Reveja a cota de quem é rejeitado de forma recorrente enquanto a frota tem folga. Rejeitar acima da cota com folga na frota é esperado; o critério de falso positivo zero por capacidade vale para o [load shedding](./12-load-shedding.md).

**Quando o limitador falha: aberto ou fechado**

| Se | Faça | Senão |
|---|---|---|
| Objetivo é justiça ou abuso acidental; excesso pontual é tolerável | Falhar **aberto**, com timeout curto, exceção capturada, alerta e limite local de segurança ativo | — |
| O excesso causa dano irreversível, custo ilimitado ou é vetor de segurança (ex.: tentativa de credenciais, operação com efeito financeiro) | Falhar **fechado** ou degradar para limite local conservador | Falhar aberto com teto local |
| Armazenamento de contadores é distribuído e compartilhado | Degradar para limite local por instância (quota dividida pelo número de instâncias, ou valor conservador) | Fechado só para operações críticas |
| Limitador tem dependência própria no caminho crítico de todas as requisições | Tornar a consulta assíncrona/aproximada ou local; medir a latência que o limitador adiciona | Consulta síncrona ao contador central |

**Contador local versus central**

| Se | Faça | Senão |
|---|---|---|
| Tráfego do chamador é bem distribuído entre instâncias | Dividir o limite pelo número de instâncias, com reconciliação periódica | Contador central |
| Tráfego é desigual (balanceamento por conexão, vários balanceadores, caches de resolução de nomes) | Contador central ou compartilhamento assíncrono das taxas observadas | Divisão simples |
| Muitas chaves, necessidade de precisão | Contadores centralizados por hash consistente, com tratamento de chave quente | Local com precisão menor |

> Nota (posição minoritária): fontes de operação em larga escala defendem limites **adaptativos** (derivados de latência ou fila) no lugar de valores estáticos por chamador, tratando sobrecarga como modo normal de operação. A posição dominante, adotada aqui, é manter limites por chamador explícitos e previsíveis (porque são negociáveis e explicáveis ao cliente) e delegar a adaptação à capacidade para o load shedding e para a limitação no lado do cliente, sempre com teto fixo.

> Nota (posição minoritária): alguns autores recomendam **429** para limite de cota do chamador e **503** para indisponibilidade do servidor, e outros serviços usam 503 também para limite por herança. A posição dominante é separar os dois sinais; o detalhe do contrato está em [apis-e-contratos](../apis-e-contratos/).

## Limitação no lado do cliente

Quando o chamador tem tráfego saindo para um serviço, ele pode limitar a si mesmo para proteger o servidor:

1. **Limite de concorrência por dependência.** O cliente conta requisições em andamento por serviço de destino; ao exceder o limite configurável, a nova requisição é marcada como erro imediatamente. Também impede que uma dependência lenta monopolize os recursos do cliente (equivale a um bulkhead de saída).
2. **Limitação adaptativa por taxa de aceitação.** O cliente mantém, numa janela curta (ordem de minutos), duas contagens: requisições tentadas e requisições aceitas pelo backend. Enquanto tentadas ≤ K × aceitas, nada é rejeitado localmente; acima disso, o cliente passa a rejeitar localmente com probabilidade crescente com a razão. Valor de K em torno de 2 propaga mudanças de estado do backend rapidamente; K menor é mais agressivo (ex.: 1,1 deixa passar cerca de uma rejeição a cada dez aceitas). Não exige dependências externas, mas funciona mal para clientes que enviam requisições esporadicamente. Mantenha estatísticas separadas por criticidade.
3. **Orçamento de retentativas.** Retentativa por requisição limitada (poucas tentativas) mais orçamento por cliente (retentativas só enquanto a razão retentativas/requisições for baixa, em torno de 10%), o que limita a amplificação no pior caso a pouco acima de 1× em vez de próximo a 3×. Retentar apenas na camada imediatamente acima da que rejeita, para evitar explosão combinatória na pilha de serviços. Detalhes em [05](./05-retentativas-backoff-e-jitter.md).
4. **Respeitar o sinal "não tente de novo".** Backends sobrecarregados podem sinalizar explicitamente que não vale retentar; o cliente deve honrar.
5. **Chamador síncrono falha rápido; chamador assíncrono aplica contrapressão.** Retentar um serviço frequentemente limitado só adiciona carga e atraso; trabalho assíncrono pode desacelerar o consumo até as requisições passarem.
6. **Quando o cliente é muito mais numeroso que o serviço (razão de cerca de 100× ou mais)**, não confie só em limitação no cliente: dê ao serviço menor o controle do ritmo (empurrar do serviço para o cliente, conexões invertidas, ou intermediário em armazenamento de objetos com estabilidade estática; ver [14](./14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md)). Nesse regime, pequenas mudanças ambientais (reconexão em massa, bug de frequência, tempestade de retentativas) sincronizam os clientes e o goodput cai a zero.

## Impedir que clientes limitados gerem mais carga

O risco central: rejeitar não é gratuito, e um cliente rejeitado tende a tentar de novo. Controles, do servidor ao cliente:

- **Servidor:** rejeição barata e cedo; erro de cota distinguível; informar quando tentar de novo; lembrar que respostas de rejeição muito rápidas podem atrair mais tráfego do balanceador, e em casos raros rejeitar rápido custa mais que segurar a requisição, de modo que atrasar levemente a rejeição até a latência de sucesso (sem prender threads da aplicação) é uma opção.
- **Cliente:** backoff exponencial com jitter, orçamento de retentativas, limite de concorrência, interrupção quando o erro é frequente, propagação de prazo ([04](./04-timeouts-e-propagacao-de-prazos.md)).
- **Camada intermediária:** não retentar silenciosamente sinais de limitação vindos de dependências; propagar o erro (ver regra 18).
- **Desenho de API que evita pressão de cota:** fluxos de mudanças em vez de polling, exportações assíncronas para leituras em massa, APIs em lote para escritas em massa, projeção local de dados de plano de controle.
- **Visibilidade de cota:** publicar métricas de uso e permitir alarmes do próprio chamador perto do limite.

## Checklist

**Ao planejar**

- [ ] Objetivo de cada limitador declarado (abuso acidental, justiça, dependência frágil, previsibilidade de custo).
- [ ] Gargalo que satura primeiro identificado por camada (taxa, concorrência, fila, CPU, dependência) e limite escolhido nessa dimensão.
- [ ] Chave definida (identidade, operação, custo); política para tráfego sem identidade decidida.
- [ ] Camadas e valores coerentes: borda ≥ serviço para o mesmo chamador; limite efetivo documentado.
- [ ] Capacidade medida por teste de carga além do ponto de quebra; cota derivada dela; sobre-assinatura intencional e coberta por load shedding.
- [ ] Política de falha (aberto/fechado) por limitador, com limite local de segurança e timeout na consulta ao contador.
- [ ] Contador local versus central decidido conforme distribuição do tráfego e cardinalidade da chave.
- [ ] Modo de observação, kill switch e configuração dinâmica auditada previstos.
- [ ] Comportamento do cliente definido: backoff, jitter, orçamento de retentativas, limite de concorrência.
- [ ] Relação entre cota e autoescala definida (limitar enquanto a capacidade escala; limitar não substitui escalar).

**Ao revisar**

- [ ] Todo limitador novo passou por observação antes de bloquear e tem alerta de frequência de disparo.
- [ ] Rejeição ocorre no início do pipeline e o caminho de rejeição foi testado sob carga.
- [ ] Erro de cota é distinguível do erro de indisponibilidade e orienta a retentativa.
- [ ] Rejeições registram chave, limite, operação, identidade e camada.
- [ ] Falha do armazenamento de contadores testada por injeção de falha; comportamento confere com a política.
- [ ] Nenhuma camada intermediária retenta silenciosamente sinais de limitação.
- [ ] Rejeições de chamadores dentro do uso planejado medidas e próximas de zero; cotas com rejeição recorrente e folga na frota revistas.
- [ ] Limites têm data de próxima revisão e dono.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Limite por endereço de rede como justiça entre clientes; usuários atrás de NAT recebem erro juntos | Chave por identidade autenticada; endereço só como camada grosseira |
| Todo o tráfego sem identidade cai no limite de um chamador legítimo, ou fica sem limite | Bucket anônimo próprio e restrito |
| Limite por requisições/s, mas o serviço satura por concorrência ou por dependência | Limite de concorrência e limite no gargalo real |
| Mesmo valor para leitura barata e relatório caro | Custo ponderado por operação |
| Limite da borda menor que o do serviço (ou contraditório); chamador recebe erro com cota restante | Alinhar camadas; borda ≥ serviço; registrar camada que rejeitou |
| Valor do limite copiado ou "chutado" | Derivar de teste de carga até além da quebra; revisar |
| Limitador falha aberto sem alarme, ou falha fechado e derruba a API | Política explícita por limitador, teto local e alerta |
| Consulta síncrona ao contador central sem timeout curto | Timeout, captura de exceções, limite local de segurança |
| Limitador ativado direto em produção bloqueia tráfego legítimo | Modo de observação, depois ativação gradual com kill switch |
| Clientes rejeitados retentam imediatamente e a carga sobe depois do limite | Backoff com jitter, orçamento de retentativas, interromper quando o erro é frequente |
| Camada intermediária converte erro de cota em erro genérico ou retenta silenciosamente | Propagar o sinal de limitação |
| Rejeição exige autenticação e desserialização completas; a enxurrada de rejeitados satura o serviço | Rejeitar cedo; testar o caminho de rejeição |
| Cache usado como "proteção" | Cache reduz carga média; limite limita o pior caso |
| Rejeições rápidas distorcem a latência: o serviço "parece" rápido | Métrica de latência separada para requisições bem-sucedidas |
| Contador local por instância com divisão do limite, mas tráfego concentrado numa instância | Contador central ou compartilhamento assíncrono |
| Limite adaptativo sem teto máximo | Sempre teto e piso fixos |
| Limites nunca revisados após mudança de custo ou de dependência | Revisão periódica com dono |

## Exemplo agnóstico

Limitador de serviço com chave por chamador, limite de taxa e de concorrência, política de falha por objetivo e rejeição barata.

```
# configuração (alterável em tempo de execução, auditada)
limites:
  rate_by_caller:      { tokens_por_s: 100, rajada: 200, modo: "enforce" }   # justiça
  concorrencia_por_chamador: { max: 20 }                                    # protege recurso caro
  anonimo:             { tokens_por_s: 10, rajada: 20, modo: "enforce" }    # tráfego sem identidade
  falha_do_contador:   "aberto"            # objetivo: justiça; "fechado" para operações críticas
  teto_local_por_instancia: { tokens_por_s: 400 }                           # rede de segurança

custo_por_operacao = { "leitura": 1, "escrita": 5, "relatorio": 20 }

funcao admitir(req):
    # 1. rejeitar barato e cedo, antes de autenticação pesada e parsing do corpo
    # a verificação leve não pode ser forjável (assinatura ou resumo da credencial conferido em cache
    # local); identidade só declarada devolve nulo, senão um terceiro gasta a cota de outro chamador
    chave = identidade_barata(req)
    limite = limites.rate_by_caller
    se chave é nula:
        chave = "anonimo:" + faixa_de_origem(req)
        limite = limites.anonimo

    custo = custo_por_operacao[req.operacao]

    # 2. rede de segurança local, sempre ativa
    se não local.tentar_consumir(teto_local_por_instancia, custo):
        registrar(rejeicao, chave, "teto_local", req.operacao)
        retornar erro_cota(tentar_novamente_em = estimativa(local))

    # 3. limite principal, com falha controlada
    tentar com timeout_curto:
        ok = contador_central.tentar_consumir(chave, custo, limite)
    capturar qualquer_falha:
        metrica("limitador_falhou")                    # alarme obrigatório
        ok = (limites.falha_do_contador == "aberto")   # decisão consciente por limitador

    se não ok:
        se limite.modo == "observar":
            registrar(rejeicao_simulada, chave, req.operacao)    # dark launch: não bloqueia
        senão:
            registrar(rejeicao, chave, "taxa", req.operacao)
            retornar erro_cota(tentar_novamente_em = estimativa(contador_central, chave))

    # 4. concorrência por chamador (para recurso caro)
    se não semaforo[chave].tentar_adquirir(limites.concorrencia_por_chamador.max):
        registrar(rejeicao, chave, "concorrencia", req.operacao)
        retornar erro_cota(tentar_novamente_em = curto)

    tentar:
        retornar executar(req)
    finalmente:
        semaforo[chave].liberar()


# lado do cliente: limitação adaptativa + orçamento de retentativas
funcao chamar(dependencia, req):
    stats = janela_de_2_minutos[dependencia][req.criticidade]
    K = 2
    stats.tentadas += 1                                # antes do sorteio: o descarte local também conta
    p_rejeitar = max(0, (stats.tentadas - K * stats.aceitas) / (stats.tentadas + 1))
    se aleatorio() < p_rejeitar:
        retornar erro_local("limitado_no_cliente")      # nunca chegou à rede
    resp = enviar(dependencia, req)
    se resp.aceita: stats.aceitas += 1
    se resp.é_erro_de_cota ou resp.é_indisponibilidade:
        se retentativas_usadas < 3 e orcamento.razao_retentativas() < 0.10 e resp.permite_retentar:
            dormir(backoff_exponencial_com_jitter(tentativa))
            retornar chamar(dependencia, req)
    retornar resp
```

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 21 "Handling Overload" — https://sre.google/sre-book/handling-overload/ — embasa: limites por cliente derivados de capacidade em recursos reais (não em consultas por segundo), sobre-assinatura de cotas, limitação adaptativa no cliente, criticidade, orçamentos de retentativa, sinais de utilização e retentativa apenas na camada imediatamente acima.
- Nygard, *Release It!*, 2ª ed. (Pragmatic Bookshelf), padrões de estabilidade (Steady State, Fail Fast, Bulkheads) e antipadrões de capacidade — (não aberto: citado por conhecimento consolidado) — embasa: rejeitar cedo e limitar entradas como proteção contra esgotamento de recursos; confirmado pelas fontes abertas acima.
- Adkins et al., *Building Secure and Reliable Systems*, cap. sobre design para resiliência (limitação de taxa, graceful degradation, controles por cliente) — (não aberto: citado por conhecimento consolidado) — embasa: aplicar controles de cota por cliente e limites de saída como defesa de disponibilidade; confirmado por *Site Reliability Engineering* e pelas fontes abertas acima.

**Artigos/papers**

- Maurer, "Fail at Scale", ACM Queue / Communications of the ACM, 2015 — resumo aberto em https://blog.acolyer.org/2015/11/19/fail-at-scale-controlling-queue-delay/ (a página original, https://cacm.acm.org/practice/fail-at-scale, retornou 403 e não foi aberta) — embasa: limite de concorrência no cliente por serviço de destino (requisição acima do limite é marcada como erro imediatamente), controlled delay e LIFO adaptativo no servidor, alerta de que mudanças de configuração implantadas rapidamente são causa comum de incidente.

**Blogs**

- Tarjan, "Scaling your API with rate limiters", Stripe Blog — https://stripe.com/blog/rate-limiters — embasa: os quatro mecanismos (taxa por usuário, concorrência, load shedder por frota com reserva para tráfego crítico, load shedder por utilização de workers), falhar aberto, kill switches, alertas, lançamento em modo de observação (dark launch) e início pelo limitador de taxa.
- Amazon Builders' Library, "Fairness in multi-tenant systems" — https://builder.aws.com/content/3Eupj3d2bo4fEvlzYbICMZNhQ3B/fairness-in-multi-tenant-systems — embasa: justiça como experiência single-tenant, chave por conta ou recurso, custo ponderado, chaves de alta cardinalidade, contador distribuído (divisão, hash consistente, compartilhamento assíncrono), cotas versus capacidade, relação com load shedding, comportamento de chamadores síncronos e assíncronos, avaliação segura de regras.
- Amazon Builders' Library, "Using load shedding to avoid overload" — https://builder.aws.com/content/3Eun1EEyX6p2e3VYNyRLSJzLuMV/using-load-shedding-to-avoid-overload — embasa: diferença entre load shedding e throttling, teste de carga além do ponto de quebra, falso positivo zero, custo da rejeição, métrica de latência separada, amplificação de retentativas.
- Amazon Builders' Library, "Avoiding overload in distributed systems by putting the smaller service in control" — https://builder.aws.com/content/3EukISjbJAGNdrxjKaN6RG0wlHG/avoiding-overload-in-distributed-systems-by-putting-the-smaller-service-in-control — embasa: inversão de escala (razão ~100×), serviço menor controla o ritmo, estabilidade estática, conexões invertidas.

**Sites/guias de referência**

- Azure Architecture Center, "Throttling pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/throttling — embasa: throttling como laço de controle, alinhar limite ao componente que satura primeiro, escolha de algoritmo, contador local versus central, rejeição barata, propagar sinais de dependências, limites adaptativos com teto, configuração em tempo de execução, controles de borda versus limitação interna, cache não substitui limite.
- Google Cloud Architecture Center, "Rate-limiting strategies and techniques" — https://docs.cloud.google.com/architecture/rate-limiting-strategies-techniques — embasa: motivação (carga súbita, erro de configuração de cliente, custo), cotas de recurso e de taxa, escopo zonal/regional/global; a página não detalha chave, camadas nem política de falha, que vêm das demais fontes.
