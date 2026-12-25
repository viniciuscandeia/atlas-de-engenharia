---
assunto: ia-como-componente
topico: fallback-roteamento-e-confiabilidade-de-inferencia
resumo: "Como manter uma funcionalidade com modelo de pé: cadeia de fallback com equivalência imperfeita, degradação sem IA, roteamento por tarefa, limites do provedor, filas, retentativas caras e fluxo interrompido, concentrados em uma camada intermediária de acesso a modelos."
quando_ler: "ao projetar a camada de acesso a modelos, definir o que acontece quando o provedor falha, atinge limite de taxa ou degrada, ou ao decidir roteamento e retentativas de chamadas de modelo"
relacionados: [ia-como-componente/02-nao-determinismo-e-modos-de-falha-de-modelos, ia-como-componente/03-integracao-com-modelos-de-linguagem, ia-como-componente/04-saidas-estruturadas-e-validacao-de-respostas, ia-como-componente/06-escolha-e-adaptacao-de-modelos, ia-como-componente/07-versionamento-de-prompts-e-modelos, ia-como-componente/19-guardrails-de-entrada-e-saida, ia-como-componente/21-custo-por-token-e-economia-de-inferencia, ia-como-componente/22-latencia-e-vazao-de-inferencia, ia-como-componente/23-observabilidade-de-aplicacoes-de-ia, ia-como-componente/24-experiencia-de-produto-com-ia]
---
# Fallback, roteamento e confiabilidade de inferência

## Conceitos

**Inferência como dependência instável.** Uma chamada de modelo é lenta (segundos a dezenas de segundos), cara por chamada, não determinística e sujeita a cotas impostas pelo provedor. Falhas de provedor são frequentes, não excepcionais. A disponibilidade da funcionalidade é, no melhor caso, o produto das disponibilidades de tudo que ela atravessa, e o provedor é um elo que você não controla.

**Fallback.** Caminho alternativo acionado quando o caminho primário falha, está saturado ou excede o prazo. Há quatro níveis, do mais barato ao mais distante:

1. outra implantação ou região do mesmo modelo (barato, mas compartilha domínio de falha);
2. outro modelo do mesmo provedor;
3. outro provedor (domínio de falha independente);
4. modelo autohospedado, como último recurso de capacidade e de soberania de dados.

Abaixo desses níveis fica a **degradação sem modelo**: caminho determinístico, resposta em cache, resposta pré-escrita ou entrega para humano.

**Equivalência imperfeita.** Modelos alternativos formatam, recusam, raciocinam e seguem instruções de forma diferente. Um prompt ajustado para o modelo primário pode perder qualidade em outro (relatos de campo mostram queda de dezenas de pontos percentuais em classificação após troca de versão). Fallback troca disponibilidade por variância de saída; a cadeia deve ser desenhada assumindo essa troca, não escondendo-a.

**Roteamento.** Escolher, por requisição, qual modelo ou caminho atende. Os critérios são: tipo de tarefa (classificador de intenção), complexidade, tamanho de contexto, política de dados e saúde dos backends. Roteamento por custo é tratado em [custo por token e economia de inferência](./21-custo-por-token-e-economia-de-inferencia.md); aqui o foco é confiabilidade e adequação.

**Camada intermediária de acesso a modelos (gateway).** Ponto único por onde passam todas as chamadas, que oferece interface uniforme para modelos autohospedados e de provedores, e onde se concentram controles transversais: credenciais, cotas, roteamento, fallback, retentativas, cache, registro e guardrails. Se a API de um provedor muda, só o gateway muda.

**Limites do provedor.** Cotas por requisições por minuto e por tokens (entrada e saída separados), tetos de gasto, limites de crescimento rápido de uso e respostas de sobrecarga. Cotas são tipicamente aplicadas por algoritmo de balde de fichas (reposição contínua), podendo disparar em janelas menores que a nominal (60 por minuto pode valer como 1 por segundo). O que vale é a cota do provedor para sua organização: chaves adicionais na mesma organização normalmente compartilham a mesma cota.

**Fluxo (streaming) interrompido.** Respostas emitidas em fluxo podem falhar depois de a conexão já ter respondido com sucesso: o erro chega como evento dentro do fluxo, ou o fluxo simplesmente termina sem motivo de término. Código que só olha o status inicial não percebe.

Mecânica genérica de timeouts, retentativas, circuit breaker e degradação graciosa: [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/). Algoritmos de limitação de taxa: idem. Indisponibilidade de APIs de terceiros em geral: [integração e legado](../integracao-e-legado/). Este tópico cobre só o que muda por a dependência ser um modelo.

## Regras

1. **DEVE** concentrar todo acesso a modelos em uma camada intermediária única, sem chamadas diretas de provedor espalhadas pela aplicação. Porque: fallback, cotas, credenciais, registro e troca de provedor só são consistentes em um ponto de controle.
2. **DEVE** classificar cada falha antes de reagir: erro duro (5xx, conexão recusada, timeout), limite de taxa, degradação de latência, falha de fluxo, rejeição por política de conteúdo, requisição inválida, teto de gasto. Porque: cada classe pede resposta diferente e tratar todas como "tentar de novo" piora o incidente.
3. **DEVE** tratar rejeição por política de conteúdo e requisição malformada como não retentáveis e sem fallback automático (encaminhar para remediação). Teto de gasto também não se retenta no mesmo domínio de cobrança: segue para elo de outro domínio, se a política permitir, ou para o caminho sem modelo. Porque: repetir só adiciona latência e custo, mas o teto de um provedor não diz nada sobre o outro nem sobre o caminho determinístico.
4. **DEVE** respeitar a indicação de espera do provedor em limites de taxa (cabeçalho de tempo de espera, quando existir) e usar recuo exponencial com jitter nos demais casos, nunca retentar imediatamente. Porque: retentativas sincronizadas mantêm o provedor sobrecarregado (efeito manada).
5. **DEVE** limitar as tentativas por elo (uma ou duas) e no total da cadeia, impor orçamento de tempo total (prazo único que cobre tentativas e fallbacks) e reservar, em cada elo, o tempo dos elos seguintes. Porque: tentativas demais atrasam o fallback que funcionaria, estouram o prazo do usuário e deixam o elo independente sem tempo.
6. **DEVE** garantir que só uma camada retenta. Se o gateway retenta, o cliente do provedor abaixo dele deve ter retentativas desligadas. Porque: retentativas em camadas se multiplicam (3 x 3 = 9 chamadas).
7. **DEVE** validar a saída de qualquer modelo de fallback contra o mesmo esquema e as mesmas verificações do primário, antes de entregar. Porque: o alternativo pode formatar diferente; ver [saídas estruturadas e validação](./04-saidas-estruturadas-e-validacao-de-respostas.md).
8. **DEVE** definir, por funcionalidade, o comportamento quando nenhum modelo está disponível, antes de ir a produção (degradação, fila, mensagem explícita ou escalonamento a humano). Porque: "erro genérico" é uma escolha de produto não feita; ver [experiência de produto com IA](./24-experiencia-de-produto-com-ia.md).
9. **DEVE** filtrar candidatos do fallback por política antes de ranquear por custo ou disponibilidade: residência de dados, dados regulados, contratos, suporte a ferramentas e esquemas, segurança. Porque: failover que ignora política envia dados para destino inválido.
10. **DEVE** registrar em cada chamada o modelo pedido, o modelo que respondeu, número de tentativas, motivo do fallback e classe da falha. Porque: sem isso o fallback esconde a falha original e a qualidade não é atribuível; ver [observabilidade](./23-observabilidade-de-aplicacoes-de-ia.md).
11. **DEVE** detectar fluxo incompleto pela ausência de motivo de término ao fechar o fluxo, e tratar erros que chegam dentro do fluxo. Porque: fluxos terminam sem exceção.
12. **DEVE** retentar uma chamada com fluxo somente se nada visível ao usuário nem efeito colateral (ferramenta executada) já ocorreu. Porque: repetir depois disso duplica texto ou ação.
13. **DEVERIA** manter versões de prompt por modelo (variantes por família) em vez de um prompt único assumido portátil, e medir cada variante em avaliação automática. Porque: prompts não migram sem perda; ver [versionamento](./07-versionamento-de-prompts-e-modelos.md) e [avaliação](./08-avaliacao-de-sistemas-de-ia.md).
14. **DEVERIA** fixar versão exata do modelo em produção e promover versões novas só após execução em sombra e avaliação. Porque: mudanças silenciosas de versão alteram comportamento.
15. **DEVERIA** preferir verificação passiva de saúde (taxa de erro em tráfego real) combinada com disjuntor por backend, com sonda ocasional em estado meio aberto. Porque: é mais barato que sondar chamadas caras e reflete as condições reais.
16. **DEVERIA** usar o orçamento restante informado pelo provedor (cabeçalhos de cota) para decidir roteamento e controle de admissão, em vez de supor cota por chave. Porque: a cota é compartilhada pela organização.
17. **DEVERIA** priorizar requisições por classe (interativa, em segundo plano, em lote) e retirar carga (shed load) das menos importantes primeiro. Porque: sob escassez de cota, o tráfego interativo não pode competir com processamento em lote.
18. **DEVERIA** mover trabalho tolerante a atraso para interface assíncrona ou em lote do provedor, quando existir, com cota própria. Porque: libera cota interativa e costuma ser mais barato.
19. **DEVERIA** aumentar o tráfego de forma gradual em cargas agendadas ou em lote, espalhando requisições. Porque: provedores limitam o ritmo de crescimento do uso, e rajadas geram limite de taxa mesmo abaixo da cota nominal.
20. **EVITAR** fallback para modelo pior sem sinalizar degradação quando a diferença de qualidade importa ao usuário ou ao negócio. Porque: o usuário decide melhor com a informação; em casos de risco, preferir recusar a responder pior.
21. **EVITAR** cobrir todas as requisições com chamada duplicada (hedging). Porque: dobra custo e carga; reservar para caminhos sensíveis à cauda de latência, disparando a segunda chamada só após atraso próximo ao p95, e nunca em chamadas com efeito colateral.
22. **EVITAR** trocar de provedor no meio de um fluxo de forma transparente. Porque: o usuário veria saída reiniciada ou inconsistente; decidir por caminho entre armazenar, aceitar reinício ou confirmar o primeiro token antes de transmitir.
23. **EVITAR** múltiplas chaves da mesma organização como estratégia de capacidade. Porque: compartilham cota; capacidade real vem de projetos, contas ou provedores independentes (respeitando contrato).
24. **DEVE** separar três prazos em chamadas com fluxo: até o primeiro token (ligado ao p99 medido), ociosidade entre eventos e total. O primeiro decide a troca de elo; os outros dois marcam fluxo interrompido. Porque: um prazo único corta resposta longa saudável ou demora a perceber fluxo parado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Erro duro rápido (5xx, conexão recusada) | Retentar no máximo 1 a 2 vezes com recuo e jitter; depois fallback para próximo nível. Prazo esgotado não se repete no mesmo backend: vá ao próximo | Se persistente, abrir disjuntor do backend |
| Limite de taxa com tempo de espera informado e espera cabe no orçamento | Aguardar o tempo e retentar no mesmo backend | Se não cabe, rotear a outro backend ou enfileirar |
| Limite de taxa sem tempo de espera | Marcar backend em resfriamento curto; rotear a outro | Se todos saturados, fila priorizada ou degradação |
| Teto de gasto atingido | Não retentar no mesmo domínio de cobrança; alertar; seguir para elo de outro domínio, se a política e o orçamento próprio permitirem, ou para o caminho sem modelo | Aumentar teto é decisão humana |
| Rejeição por política de conteúdo | Não fazer fallback automático; resposta de recusa ou revisão | Só trocar de modelo se a política do negócio autoriza e a nova resposta passa nos guardrails |
| Entrada excede a janela de contexto do modelo | Rotear a modelo de janela maior (ou reduzir contexto) | Falhar de forma explícita |
| Resposta lenta mas bem-sucedida | Impor prazo ligado ao SLO; depois fallback ou hedging só onde a cauda importa | Aceitar quando o caminho é em lote |
| Saída do fallback falha no esquema | Retentar uma vez no mesmo fallback com instrução de correção; depois próximo nível | Degradar |
| Tarefa simples e bem definida | Roteador (classificador pequeno ou regras) envia a modelo menor | Modelo maior por padrão |
| Existe caminho determinístico aceitável | Usar como último nível da cadeia | Mensagem explícita de indisponibilidade ou fila |
| Ação com efeito colateral (envio, pagamento) | Nunca retentar às cegas; usar chave de idempotência e confirmar estado | Escalar para humano |
| Fluxo caiu antes de qualquer saída visível | Retentar a requisição inteira, no mesmo backend ou no próximo | Se já houve saída, marcar como interrompida |
| Fluxo caiu após saída visível, texto livre | Oferecer continuação explícita, ou continuar passando a instrução e o texto parcial | Descartar e regerar apenas se o usuário aceitar reinício |
| Fluxo caiu em saída estruturada ou argumentos de ferramenta | Descartar o parcial e regerar | Nunca concatenar parciais sem validar |
| Provedor único aceitável (risco baixo, funcionalidade opcional) | Fallback só de degradação, sem segundo provedor | Dois provedores quando a funcionalidade é crítica |
| Dados regulados ou restritos | Cadeia só com destinos aprovados, mesmo que menor | Nunca ampliar a cadeia sem aprovação de política |

> Nota (posição minoritária): parte dos praticantes recomenda ordenar a cadeia por menor custo ou por menor latência medida e deixar o gateway trocar dinamicamente; a posição dominante, adotada aqui, é cadeia explícita, ordenada e filtrada por política, com roteamento dinâmico apenas dentro de grupos equivalentes já avaliados.

> Nota (posição minoritária): alguns sistemas de roteamento em cascata (modelo barato primeiro, caro se a confiança for baixa) são vendidos como solução de confiabilidade. A pesquisa original os apresenta como técnica de custo e acurácia; a decisão de confiança depende de um avaliador aprendido por tarefa. Tratar como roteamento por custo, não como fallback de disponibilidade.

## Como projetar a cadeia de fallback

**Desenho.** Para cada funcionalidade, escreva a cadeia explícita:

1. primário (modelo, versão, prompt);
2. mesma família em outra região ou implantação;
3. outro modelo/provedor, com prompt e verificadores próprios;
4. caminho sem modelo.

Cada elo tem: condições de entrada (classes de falha), orçamento de tempo, variante de prompt, esquema de saída esperado e política de dados.

**Equivalência.** Para cada par (primário, alternativo):

- execute o conjunto de avaliação da funcionalidade nos dois e registre a diferença; elos abaixo de um piso de qualidade não entram na cadeia;
- mantenha um esquema de saída comum e validadores comuns;
- verifique recursos exigidos (ferramentas, saída estruturada, tamanho de contexto, modalidades); o alternativo sem o recurso não é alternativo;
- teste o comportamento de recusa e o tom, porque diferem entre modelos.

**Exercício contínuo.** Um elo nunca exercitado falha quando necessário. Envie uma fração pequena do tráfego (ou execute em sombra) pelos alternativos para detectar quebra de prompt, cota esgotada ou credencial expirada antes do incidente. Realize ensaios periódicos de falha (derrubar o primário em ambiente controlado).

**Sinalização.** Registre qual elo respondeu. Quando o elo é materialmente inferior, o produto pode sinalizar ao usuário ou restringir funcionalidades (por exemplo, desligar ações automáticas e manter só sugestões).

## Degradação quando nenhum modelo está disponível

O comportamento é decisão de produto, tomada por funcionalidade, em ordem de preferência:

1. **Caminho determinístico equivalente**: regras, busca por palavra-chave no lugar de busca semântica, modelo clássico pequeno local, ordenação por heurística. Funciona quando o modelo é uma otimização sobre um processo que já existia.
2. **Resposta pré-computada ou em cache**: apenas de respostas já validadas e passadas por guardrails; marcar como possivelmente defasada.
3. **Resposta honesta sem IA**: "não consigo gerar agora", com a ação manual disponível e sem perder a entrada do usuário.
4. **Fila e resposta adiada**: aceitar o pedido, informar prazo, processar quando o serviço voltar; só para tarefas tolerantes a atraso.
5. **Escalonamento a humano**: para fluxos em que o resultado é indispensável.

Princípios: a funcionalidade com IA nunca deve ser o único caminho para tarefas essenciais do produto; a falha do modelo não pode corromper dados nem executar ação parcial; o usuário nunca recebe texto de erro técnico nem resposta inventada para esconder a indisponibilidade. A resposta "não sei" ou "não encontrei" é um estado válido do produto, não uma falha.

## Limites de taxa e de capacidade do provedor

1. **Conheça as dimensões.** Requisições, tokens de entrada, tokens de saída (cotas separadas), concorrência, teto de gasto periódico, limite de crescimento de uso. O limite que dispara é o mais restritivo.
2. **Estime antes de enviar.** O gateway estima tokens da requisição (entrada conhecida, saída limitada pelo máximo configurado) e controla admissão local, para falhar ou enfileirar localmente em vez de receber a recusa do provedor. Tokens servidos de cache de prompt podem não contar na cota de entrada em alguns provedores; verifique o contrato do provedor.
3. **Leia os cabeçalhos.** Use cota restante e instante de reposição devolvidos pelo provedor como sinal de roteamento.
4. **Controle de concorrência por backend.** Limite de requisições simultâneas por implantação evita auto-sobrecarga; excedido o limite, enfileirar ou rotear, não disparar e esperar a recusa.
5. **Resfriamento por backend.** Após limite de taxa, tirar o backend do conjunto por um intervalo curto e voltar automaticamente; ou por taxa de falhas acima de um limiar na janela.
6. **Capacidade por classe de tráfego.** Reserve parcela da cota para tráfego interativo e deixe o restante ao tráfego em segundo plano e em lote; use cotas por equipe ou aplicação no gateway para que um consumidor não esgote os demais.
7. **Capacidade reservada.** Para carga previsível e crítica, avalie camadas de prioridade ou capacidade provisionada contratadas com o provedor, em vez de depender da cota compartilhada.
8. **Teto de gasto.** Esgotado, a recusa não traz tempo de espera e retentar é inútil: tratar como incidente de capacidade, não de taxa.

## Filas e priorização

- Fila na frente do gateway quando a demanda excede a cota: com **limite de tamanho**, **prazo de validade por item** (descartar o que já não interessa ao usuário) e **prioridade** por classe.
- Interativo: fila curta ou nenhuma; é preferível degradar a fazer o usuário esperar além do prazo. Segundo plano e lote: fila longa, com taxa controlada.
- Aplique pressão de retorno (back pressure) ao produtor quando a fila enche, em vez de crescer sem limite.
- Itens enfileirados devem ser idempotentes ou ter chave de idempotência, porque a reexecução depois de falha é normal.
- Meça tempo em fila separado de tempo de inferência. Ver [latência e vazão](./22-latencia-e-vazao-de-inferencia.md).

## Roteamento por tarefa e complexidade

- **Classificador de intenção** (modelo pequeno ou regras) decide para onde a requisição vai: modelo especializado, base de respostas, humano ou resposta pronta para fora de escopo, sem chamar o modelo grande. Classificadores pequenos são rápidos e baratos, e vários podem rodar em paralelo sem muita latência.
- **Preditor da próxima ação** quando há várias ações possíveis; pode escolher pedir esclarecimento em vez de adivinhar.
- **Complexidade**: tarefas simples e bem definidas vão a modelo menor; tarefas abertas ou de raciocínio vão ao maior. O roteador precisa ser avaliado: erro do roteador (mandar caso difícil ao modelo fraco) é falha silenciosa. Comece pelo modelo mais forte para estabelecer viabilidade, depois teste se um menor atinge resultado comparável.
- **Tamanho de contexto**: se a entrada ultrapassa a janela do modelo escolhido, truncar o contexto ou rotear a modelo de janela maior.
- **Alternativa ao roteador explícito**: cascata (tentar o menor primeiro, verificar, escalar) quando existe verificador barato e confiável.
- O roteador é componente com falha própria: precisa de padrão seguro (se o roteador falha ou há baixa confiança, vai ao modelo padrão ou ao caminho mais capaz) e de registro da decisão para auditoria. Roteamento por custo: ver [custo por token e economia de inferência](./21-custo-por-token-e-economia-de-inferencia.md).

## O que muda em retentativas de operações caras, lentas e não determinísticas

1. **Cada tentativa custa dinheiro e tempo.** Retentativa sequencial duplica a latência percebida; duplica as chamadas do provedor. O orçamento de tempo total manda, não o número de tentativas.
2. **Não determinismo muda o significado do "mesmo pedido".** Retentar pode produzir resposta diferente da primeira: não compare nem misture respostas de tentativas distintas; só uma tentativa é a "resposta". Retentativa de saída inválida (formato, esquema) é legítima e frequentemente resolve, mas é limitada (1 a 2 vezes) e deve incluir o erro de validação no segundo pedido quando útil.
3. **Falha de conteúdo é diferente de falha de transporte.** Resposta de baixa qualidade, recusa ou alucinação não é corrigida por repetir cegamente; use regeneração com verificador ou escale ao modelo mais capaz, ou a humano.
4. **Efeitos colaterais.** Uma chamada de modelo que dispara ferramentas não pode ser repetida às cegas; exija idempotência nas ferramentas, ou registre o que já foi executado e envie esse estado na nova tentativa. Ver [uso de ferramentas por modelos](./13-uso-de-ferramentas-por-modelos.md).
5. **Cancelar não é grátis.** Chamadas canceladas ou duplicadas podem ser cobradas por tokens parciais e consomem cota.
6. **Detecção de excesso.** Retentativas em massa durante degradação do provedor amplificam a carga; use disjuntor e orçamento de retentativas (fração das requisições que podem ser retentadas) em vez de apenas contagem por requisição.
7. **Variação de custo em loops de agente.** Em agentes, a probabilidade de sucesso cai com o número de passos; retentativas por passo multiplicam o custo. Limite passos totais e retentativas totais por tarefa. Ver [arquiteturas de agentes](./14-arquiteturas-de-agentes.md).

## Respostas em fluxo interrompidas

- **Detecção**: ao fechar o fluxo, exigir motivo de término válido; ausência significa resposta incompleta. Tratar também eventos de erro dentro do fluxo (o status inicial já foi sucesso).
- **Antes de qualquer saída visível**: retentar a requisição inteira (mesmo backend ou próximo elo).
- **Depois de saída visível, texto livre**: preferir marcar a resposta como interrompida e oferecer continuação; ou continuar do ponto, enviando a instrução original e o texto parcial. A continuação deve prever que o modelo pode retomar ou responder que a saída já atende; trate as duas.
- **Saída estruturada ou argumentos de ferramenta**: nunca concatenar parcial com continuação; descartar e regerar, validando contra o esquema.
- **Fonte da verdade da continuação**: reconstruir do estado canônico da conversa guardado no servidor, não de mensagens parciais em memória.
- **Troca de elo no meio do fluxo**: evitar; o alternativo pode reiniciar ou divergir. Opções por caminho: armazenar a resposta inteira antes de entregar (perde latência percebida), aceitar reinício sinalizado, ou só começar a transmitir após o primeiro token confirmado.
- **Guardrails de saída** em fluxo são parciais: decida entre armazenar, avaliar em janelas ou aceitar o risco. Ver [guardrails de entrada e de saída](./19-guardrails-de-entrada-e-saida.md).
- Registre estado distinto "interrompida", com contagem de retentativas e origem do fallback.

## Camada intermediária de acesso a modelos: responsabilidades

| Responsabilidade | O que concentrar |
|---|---|
| Interface única | Contrato interno estável; adaptadores por provedor; troca de provedor sem tocar a aplicação |
| Credenciais | Chaves do provedor só no gateway; aplicações recebem credencial do gateway com escopo |
| Controle de acesso e cotas | Permissões de modelo por equipe ou aplicação; limites de uso e de gasto |
| Roteamento | Regras por tarefa, tamanho de contexto, política de dados, saúde dos backends |
| Fallback e resfriamento | Cadeia explícita, classificação de falhas, disjuntor e resfriamento por backend |
| Retentativas | Única camada que retenta; orçamento total de tempo e de tentativas |
| Controle de admissão e filas | Estimativa de tokens, concorrência por backend, prioridade, prazo |
| Cache | Respostas validadas, quando aplicável |
| Guardrails e validação | Verificações comuns de entrada, saída e esquema, aplicadas igualmente a todos os elos |
| Registro e métricas | Modelo pedido x respondente, tentativas, motivos, tokens, latência, custo atribuído |
| Versões | Versão exata de modelo e de prompt por rota; promoção gradual |

Cuidados: o gateway vira ponto único de falha; implante-o com redundância, mantenha-o fino (sem lógica de negócio), e mantenha caminho de contorno documentado. Ele não deve esconder do chamador o que importa (modelo usado, degradação), e sua latência adicional deve ser medida. Construir, adotar produto de prateleira ou mistura: pelo critério de quanto de roteamento e política próprios o produto exige.

## Checklist

**Ao planejar**

- [ ] Todas as chamadas de modelo passam por uma camada única.
- [ ] Cadeia de fallback escrita por funcionalidade, com níveis (região, modelo, provedor, sem modelo) e condições de entrada.
- [ ] Cada elo alternativo avaliado no mesmo conjunto de avaliação, com piso de qualidade e verificação de recursos exigidos.
- [ ] Comportamento "nenhum modelo disponível" definido e aprovado pelo produto, por funcionalidade.
- [ ] Classes de falha mapeadas para ação (retentar, esperar, rotear, degradar, recusar).
- [ ] Orçamento de tempo total e máximo de tentativas definidos; só uma camada retenta.
- [ ] Cotas do provedor conhecidas (requisições, tokens de entrada e saída, gasto, crescimento) e reservas por classe de tráfego definidas.
- [ ] Política de dados aplicada ao filtro de candidatos do fallback.
- [ ] Estratégia de fluxo interrompido definida por caminho (armazenar, reiniciar sinalizado, continuar).
- [ ] Idempotência definida para toda ação com efeito colateral.
- [ ] Versões de modelo fixadas; variantes de prompt por modelo.

**Ao revisar**

- [ ] Nenhuma chamada direta de provedor fora do gateway.
- [ ] Rejeição de conteúdo e erro de requisição não disparam fallback nem retentativa; teto de gasto segue só para outro domínio de cobrança ou para o caminho sem modelo.
- [ ] Com o primário parado até o prazo, o provedor independente ainda recebe o tempo de que precisa (testado).
- [ ] Retentativas com recuo exponencial e jitter; respeito ao tempo de espera do provedor.
- [ ] Saída do fallback passa pelo mesmo esquema e validadores.
- [ ] Registro mostra modelo pedido, modelo respondente, tentativas e motivo.
- [ ] Fluxo sem motivo de término é tratado como incompleto.
- [ ] Teste de falha ensaiado: primário derrubado, limite de taxa simulado, fluxo cortado, todos indisponíveis.
- [ ] Fração de tráfego exerce os alternativos regularmente.
- [ ] Fila com limite, prazo e prioridade; tráfego interativo protegido.
- [ ] Redundância do próprio gateway e caminho de contorno.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Chamadas ao provedor espalhadas em vários serviços, cada um com sua chave e sua lógica de retentativa | Gateway único |
| Retentativa imediata após limite de taxa; pico de 429 durante incidente | Recuo com jitter, espera informada, resfriamento, roteamento |
| Retentativas somadas em camadas (SDK, gateway, aplicação) | Uma única camada retenta |
| Fallback para modelo "equivalente" nunca avaliado nem exercitado | Avaliar, exercitar com tráfego pequeno e ensaiar |
| Fallback que muda formato da saída e quebra o consumidor | Esquema comum e validadores comuns |
| Várias chaves da mesma organização como "capacidade extra" | Provedores ou contas independentes; controle de admissão |
| Fallback automático depois de rejeição por política | Tratar como não retentável |
| Mensagem de erro técnica ou resposta inventada quando o modelo cai | Degradação definida pelo produto |
| Fluxo que termina sem erro e o cliente exibe resposta cortada como completa | Exigir motivo de término |
| Concatenar texto de duas tentativas de saída estruturada | Descartar e regerar |
| Duplicar toda requisição para reduzir latência | Hedging só em caminhos sensíveis à cauda, após atraso p95, sem efeitos colaterais |
| Lote noturno dispara tudo de uma vez e derruba o tráfego interativo | Taxa gradual, cota reservada, fila priorizada |
| Roteador simples sem avaliação nem padrão seguro | Avaliar roteador; padrão para o modelo mais capaz em caso de dúvida |
| Gateway sem redundância ou com lógica de negócio | Gateway fino, replicado, com contorno |
| Troca silenciosa de versão do modelo | Versão fixada, sombra, promoção avaliada |

## Exemplo agnóstico

```text
rota "resumo-de-atendimento":
  cadeia:                                     # prazo = tempo do elo inteiro, com as tentativas dele
    1. primario    modelo=A  versao=A.3  prompt=pA  prazo=6s  tentativas=2
    2. regiao-alt  modelo=A  versao=A.3  prompt=pA  prazo=4s  tentativas=1
    3. provedor-B  modelo=B  versao=B.1  prompt=pB  prazo=8s  tentativas=1   (aprovado por política)
    4. sem-modelo  resumo = primeiras N linhas + etiqueta "resumo automático indisponível"
  orcamento_total = 20s                       # 6 + 4 + 8 cabem, com folga
  prazo_primeiro_token = 3s   ociosidade = 2s
  esquema_saida = ResumoV2   (validação idêntica em todos os elos)

funcao chamar(rota, entrada, classe_trafego):
  fim = agora() + rota.orcamento_total
  cobranca_esgotada = {}
  se nao admissao.permite(rota, estimar_tokens(entrada), classe_trafego):
    retornar enfileirar_ou_degradar(rota, entrada, classe_trafego)

  para elo em rota.cadeia, exceto o último:
    se elo.backend.em_resfriamento() ou disjuntor(elo.backend).aberto()
       ou elo.dominio_de_cobranca em cobranca_esgotada: continuar
    fim_do_elo = min(agora() + elo.prazo, fim - soma(prazo dos elos seguintes))
    pedido = entrada
    para tentativa em 1..elo.tentativas:
      se agora() >= fim_do_elo: sair_do_elo
      resposta, falha = invocar(elo, pedido, total = fim_do_elo - agora(),
                                rota.prazo_primeiro_token, rota.ociosidade)
      se falha == nenhuma e nao (fluxo_completo(resposta) e valida(resposta, rota.esquema_saida)):
        falha = "saida_invalida"
      classe = classificar(falha)
      registrar(rota, elo, tentativa, classe ou "ok")
      disjuntor(elo.backend).registrar(classe)     # só erro duro e tempo esgotado contam como falha
      se falha == nenhuma: retornar resposta

      pode_repetir(espera) = tentativa < elo.tentativas e agora() + espera < fim_do_elo
      escolher classe:
        "politica_conteudo", "requisicao_invalida":
          retornar recusa_ou_remediacao(classe)    # sem retentar, sem fallback
        "teto_de_gasto":
          alertar(); cobranca_esgotada.adicionar(elo.dominio_de_cobranca); sair_do_elo
        "limite_de_taxa":
          elo.backend.resfriar(espera_informada ou padrao)
          se espera_informada != nulo e pode_repetir(espera_informada): dormir(espera_informada)
          senao: sair_do_elo
        "erro_duro":
          recuo = recuo_exponencial(tentativa) + jitter()
          se pode_repetir(recuo): dormir(recuo) senao: sair_do_elo
        "tempo_esgotado":                          # sem primeiro token: repetir aqui gasta o tempo do próximo
          sair_do_elo
        "saida_invalida":
          pedido = entrada + erro_de_validacao(resposta)
        "fluxo_interrompido":
          se algo_visivel_enviado(): retornar marcar_interrompida(parcial)
  # cadeia esgotada
  retornar degradar(rota, entrada)    # caminho 4 ou mensagem honesta; nunca erro técnico
```

## Referências

**Livros**

- Chip Huyen, *AI Engineering*, capítulo de arquitetura de aplicações (roteador, gateway, cache, guardrails) — https://www.oreilly.com/library/view/ai-engineering/9781098166298/ — embasa: gateway, roteamento por intenção, fallback entre modelos (não aberto: citado por conhecimento consolidado, capítulo sobre arquitetura de aplicações de IA; a regra está confirmada pelo artigo do mesmo autor listado em Blogs).
- Michael T. Nygard, *Release It!*, 2ª ed., parte "Create Stability" (Timeouts, Circuit Breaker, Bulkheads, Fail Fast, Shed Load, Create Back Pressure, Governor) — https://pragprog.com/titles/mnee2/release-it-second-edition/ — embasa: padrões de estabilidade aplicados à dependência de inferência (sumário aberto; o conteúdo dos capítulos não foi aberto e vem de conhecimento consolidado).

**Artigos/papers**

- Lingjiao Chen, Matei Zaharia, James Zou, *FrugalGPT: How to Use Large Language Models While Reducing Cost and Improving Performance* — https://arxiv.org/abs/2305.05176 — embasa: cascata de modelos e roteamento como técnica de custo e acurácia (só o resumo foi aberto).

**Blogs**

- Chip Huyen, *Building A Generative AI Platform* — https://huyenchip.com/2024/07/25/genai-platform.html — embasa: gateway, roteador e classificador de intenção, fallback do gateway, retentativas e custo de latência, escalonamento a humano, streaming e guardrails.
- Eugene Yan, Bryan Bischof, Charles Frye, Hamel Husain, Jason Liu, Shreya Shankar, *What We Learned from a Year of Building with LLMs* — https://applied-llms.org/ — embasa: fixar versões de modelo, prompts não migram, execução em sombra, cache de respostas validadas, cauda de latência do provedor, falha composta em agentes.
- TrueFoundry, *LLM failover, load balancing and provider outages* — https://truefoundry.com/blog/llm-failover-load-balancing-provider-outages — embasa: classificação de falhas, ordem do fallback, verificação passiva, hedging, equivalência e política (texto de fornecedor de gateway; usar só as orientações genéricas).
- Atlassian Developer, *Forge LLMs API errors* — https://developer.atlassian.com/platform/forge/runtime-reference/forge-llms-api-errors/ — embasa: detecção de fluxo incompleto por motivo de término ausente e continuação a partir da saída parcial.

**Sites/guias de referência**

- LiteLLM, *Router: routing, fallbacks, retries, cooldowns* — https://docs.litellm.ai/docs/routing — embasa: fallback por ordem, fallback por janela de contexto e por política de conteúdo, resfriamento por implantação, retentativa em camada única, limite de concorrência por implantação.
- Anthropic, *Rate limits* — https://platform.claude.com/docs/en/api/rate-limits — embasa: cotas por requisições e tokens de entrada e saída, balde de fichas, limite de crescimento, cabeçalhos de cota e tempo de espera, teto de gasto sem tempo de espera, cache e cota de entrada.
