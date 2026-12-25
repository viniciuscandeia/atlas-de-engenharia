---
assunto: ia-como-componente
topico: custo-por-token-e-economia-de-inferencia
resumo: "Modelo de custo de chamadas a modelos (tokens, contexto, passos de agente) e alavancas de redução (prefixo reaproveitado, caches, cascata, lote, destilação) com orçamentos e travas contra consumo descontrolado."
quando_ler: "ao projetar ou revisar qualquer funcionalidade que chama um modelo em produção, ao estimar custo por usuário ou ao definir orçamento, cota ou teto de gasto para agentes"
relacionados: [ia-como-componente/05-engenharia-de-prompts-e-de-contexto, ia-como-componente/06-escolha-e-adaptacao-de-modelos, ia-como-componente/12-geracao-aumentada-por-recuperacao, ia-como-componente/14-arquiteturas-de-agentes, ia-como-componente/20-fallback-roteamento-e-confiabilidade-de-inferencia, ia-como-componente/22-latencia-e-vazao-de-inferencia, ia-como-componente/23-observabilidade-de-aplicacoes-de-ia, ia-como-componente/31-antipadroes-e-criterios-de-decisao-em-ia, custo-e-eficiencia, escalabilidade-e-performance, multi-tenancy]
---
# Custo por token e economia de inferência

## Conceitos

**Token.** Unidade de cobrança e de processamento do modelo. Texto, imagem e áudio viram tokens; a contagem depende do tokenizador do modelo, então o mesmo texto custa quantidades diferentes em modelos diferentes.

**Modelo de custo de uma chamada.**

```
custo_chamada = tokens_entrada_novos   * preço_entrada
              + tokens_entrada_em_cache * preço_leitura_cache   (fração do preço de entrada)
              + tokens_escrita_cache    * preço_escrita_cache   (acima do preço de entrada)
              + tokens_saída            * preço_saída           (várias vezes o preço de entrada)
```

Três fatos estruturam toda a economia:

1. **Saída é mais cara que entrada** por token, e é gerada token a token. Limitar a saída corta custo e latência ao mesmo tempo.
2. **Entrada é cobrada a cada chamada.** O modelo não tem memória entre chamadas: a conversa inteira, as instruções, as definições de ferramentas e os documentos recuperados são reenviados e recobrados a cada turno.
3. **Preços variam em ordens de grandeza entre modelos.** A diferença entre o modelo maior e o menor de uma mesma família, ou entre fornecedores, chega a 10x–100x. Escolher o modelo certo por tarefa é a alavanca de maior retorno.

**Efeito do número de passos.** Um agente repete a chamada a cada passo e cada passo reenvia o histórico acumulado. Com contexto inicial C e crescimento médio g por passo, os tokens de entrada somados em N passos valem aproximadamente `N*C + g*N*(N-1)/2`: crescimento **quadrático** em N. Dobrar o limite de passos mais que dobra os tokens. Quando o histórico só cresce por acréscimo, o prefixo em cache cobre também o histórico já enviado: cada passo custa cerca de (histórico × preço de leitura) + (acréscimo × preço de escrita). O termo quadrático continua, a uma fração do preço. Reescrever o meio do histórico perde esse desconto dali em diante.

**Unidades de custo.** Custo por token é insumo. As métricas de decisão são:

- **por requisição** (soma das chamadas de modelo, ferramentas e recuperação que ela dispara);
- **por usuário ou tenant** (por período, para cota e preço);
- **por funcionalidade** (para decidir se vale manter);
- **por resultado útil** (custo total dividido pelas tarefas concluídas com sucesso). Esta é a métrica que importa: um modelo barato que falha e exige repetição pode custar mais por resultado que um modelo caro que acerta de primeira.

**Alavancas e o que sacrificam.** Cada alavanca troca custo por outra coisa (ver tabela de decisão): qualidade (modelo menor, contexto reduzido, saída limitada), latência (lote, cascata com tentativas sucessivas), frescor (cache), esforço de engenharia (destilação) ou risco de resposta errada (cache semântico).

**Cobertura deste tópico.** Aqui está o modelo de custo específico de inferência de modelos de linguagem. Economia unitária geral, FinOps e custo de infraestrutura estão em [custo-e-eficiencia](../custo-e-eficiencia/). Camadas de cache, invalidação e stampede em geral estão em [escalabilidade-e-performance](../escalabilidade-e-performance/). Cota por tenant como mecanismo está em [multi-tenancy](../multi-tenancy/). Latência está em [22-latencia-e-vazao-de-inferencia](./22-latencia-e-vazao-de-inferencia.md). A lógica de fallback e de roteamento por confiabilidade está em [20-fallback-roteamento-e-confiabilidade-de-inferencia](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md); aqui o roteamento aparece só como alavanca de custo.

### Alavancas em detalhe

**Reaproveitamento de prefixo.** O provedor (ou o servidor próprio) guarda o estado já computado de um prefixo do prompt. Chamadas seguintes com o mesmo prefixo, byte a byte, pagam uma fração do preço de entrada por esses tokens e começam a responder mais cedo. A escrita inicial costuma custar um acréscimo; há duração limitada da entrada (minutos, renovada a cada uso) e um tamanho mínimo de prefixo abaixo do qual nada é guardado. Qualquer alteração antes do ponto de corte invalida o que vem depois, então a ordem do prompt é decisão de custo: conteúdo estável primeiro (definições de ferramentas, instruções, exemplos fixos, documentos longos), conteúdo variável por último (data, identificador do usuário, pergunta).

**Cache de resposta exato.** Chave é o hash da entrada normalizada mais versão de prompt, modelo e parâmetros. Acerto devolve a resposta sem chamar o modelo. Seguro quando a saída depende só da chave. Não serve para consultas específicas do usuário ou sensíveis ao tempo.

**Cache de resposta semântico.** Chave é o embedding da pergunta; acerto quando a similaridade passa de um limiar. Dois riscos: (a) perguntas parecidas com respostas diferentes (entidade trocada, número diferente, negação) devolvem a resposta errada com confiança; (b) o custo e a falha dos componentes (embedding, busca vetorial, limiar) só compensam com taxa de acerto alta, o que ocorre quando o tráfego concentra poucas perguntas repetidas. É seguro quando: o domínio tem perguntas repetidas e canônicas (FAQ, suporte de primeiro nível), a resposta não depende de usuário, de tempo nem de dados mutáveis, o erro é barato e o limiar foi calibrado em pares reais. Alternativa mais segura: chaves estruturadas (identificador do item, par de identificadores, opção de menu) em vez de similaridade livre.

**Cascata e roteamento.** Cascata: tenta primeiro o modelo mais barato; um avaliador de confiança decide se aceita a resposta ou escala para o próximo. Roteamento: um classificador leve escolhe o modelo antes da chamada. A pesquisa que popularizou o padrão reporta redução de custo muito grande mantendo a qualidade do melhor modelo isolado em benchmarks, mas depende de um avaliador confiável e de tráfego em que uma fração grande de consultas seja fácil; o resultado de benchmark não se transfere sem medir no tráfego próprio.

**Lote não interativo.** Trabalho sem urgência (avaliações, enriquecimento, classificação em massa, resumos pré-computados) vai por interface assíncrona com janela de conclusão de horas, em troca de desconto relevante (da ordem de metade do preço). Pré-computar offline também troca latência de segundos por consulta de milissegundos.

**Redução de contexto.** Menos tokens de entrada: recuperar menos e melhores trechos, compactar histórico antigo, remover resultados de ferramentas já usados, podar instruções redundantes. As duas ações sobre o histórico invalidam o prefixo a partir do ponto alterado: faça em degraus raros (regra 21). Contexto longo também degrada qualidade, então reduzir costuma ajudar nos dois eixos. Ver [05-engenharia-de-prompts-e-de-contexto](./05-engenharia-de-prompts-e-de-contexto.md) e [12-geracao-aumentada-por-recuperacao](./12-geracao-aumentada-por-recuperacao.md).

**Limitação de saída.** Teto de tokens de saída por chamada (que inclui o raciocínio interno, quando houver), formato conciso exigido no prompt, saída estruturada em vez de prosa. Um teto baixo demais trunca a resposta: tratar truncamento como falha detectável, não como resposta válida.

**Destilação.** Um modelo menor (aluno) é treinado para imitar as saídas, ou as distribuições de probabilidade, de um modelo maior (professor); no uso corrente com modelos de linguagem, o professor gera rótulos ou respostas sobre uma amostra do tráfego real e o aluno é ajustado nelas. Retorno: custo e latência por chamada muito menores numa tarefa estreita. Preço: custo de geração, curadoria e avaliação do conjunto, manutenção do aluno quando o professor ou a tarefa mudam, perda em casos raros fora da distribuição. Ver [06-escolha-e-adaptacao-de-modelos](./06-escolha-e-adaptacao-de-modelos.md).

**Operar o próprio modelo.** Custo fixo (aceleradores reservados, operação) contra custo variável por token. O ponto de equilíbrio depende da utilização: aceleradores ociosos custam o mesmo que ocupados. Só compensa com volume alto e estável, carga previsível, modelo aberto suficiente para a tarefa e equipe capaz de operar; ver [27-serving-de-modelos-em-producao](./27-serving-de-modelos-em-producao.md).

## Regras

1. **DEVE** medir tokens de entrada, de entrada em cache, de saída e custo por chamada, com tags de usuário, tenant, funcionalidade, versão de prompt e modelo. Porque: sem atribuição não há orçamento, cota nem decisão de otimização; use os números de uso devolvidos pelo provedor, não estimativas locais, e reconcilie com a fatura.
2. **DEVE** definir métrica de custo por resultado útil, não só por requisição. Porque: modelo barato com taxa de falha alta e repetição custa mais por tarefa concluída.
3. **DEVE** impor teto duro no laço de agente: máximo de passos, máximo de tokens acumulados e máximo de gasto por tarefa, conferidos **antes** de cada chamada com o pior caso dela, com parada limpa e erro explícito ao estourar. Porque: os tokens crescem de forma quadrática com os passos, e conferir só depois deixa a última chamada passar do teto.
4. **DEVE** impor limite de saída (tokens) em toda chamada e tratar truncamento como falha. Porque: saída é o token mais caro e a geração sem limite é o vetor típico de gasto inesperado.
5. **DEVE** aplicar cota por usuário e por tenant (tokens ou custo por janela) na borda, antes da chamada ao modelo: reservar o máximo estimado em operação atômica e liquidar pelo gasto real em todos os retornos, inclusive falha. Definir a resposta ao exceder (recusar, degradar para modelo menor, enfileirar). Porque: ler o gasto e somar depois deixa pedidos simultâneos passarem juntos, e falha não cobrada torna a repetição grátis. Mecanismo de cota em [multi-tenancy](../multi-tenancy/).
6. **DEVE** ter orçamento global com alerta em limiares (por exemplo 50%, 80%) e corte automático ou degradação no teto, e chave de emergência (kill switch) por funcionalidade. Porque: alerta sozinho chega tarde; a detecção por fatura mensal é falha de controle.
7. **DEVE** ordenar o prompt com conteúdo estável no início e variável no fim, e manter o prefixo estável byte a byte (sem data, identificador nem ordem instável de ferramentas no prefixo). Porque: qualquer mudança no prefixo invalida o reaproveitamento e o custo volta ao preço cheio.
8. **DEVE** medir a taxa de acerto do reaproveitamento de prefixo (tokens lidos de cache sobre tokens totais de entrada) e alertar quando cair. Porque: uma alteração inocente do prompt pode zerar o benefício sem erro visível.
9. **DEVE** incluir versão de prompt, modelo, parâmetros e escopo de usuário ou tenant na chave de qualquer cache de resposta. Porque: sem isso, resposta de um prompt antigo ou de outro tenant é servida como atual (vazamento de dados entre tenants é falha de segurança, não de custo).
10. **DEVE** cachear apenas respostas que passaram nos guardrails e na validação. Porque: cache transforma uma resposta ruim em resposta ruim repetida.
11. **DEVERIA** preferir cache exato, ou com chave estruturada, a cache semântico. Porque: o semântico adiciona componentes que falham e devolve respostas erradas para perguntas parecidas; usar só com limiar calibrado, domínio de baixo risco e taxa de acerto medida e justificada.
12. **DEVERIA** rotear por tarefa: tarefas simples (classificação, extração, reescrita curta) para modelo pequeno, tarefas de raciocínio longo para o maior, com avaliação offline por classe de tarefa. Porque: a diferença de preço entre modelos é a maior alavanca e a qualidade necessária varia por tarefa.
13. **DEVERIA** usar cascata só com avaliador de confiança validado em conjunto rotulado, registrar taxa de escalada e custo médio por resultado. Porque: avaliador ruim aceita respostas erradas baratas ou escala tudo e soma o custo dos dois modelos.
14. **DEVERIA** mandar para processamento em lote todo trabalho sem usuário esperando (avaliações, enriquecimento, indexação, relatórios). Porque: desconto grande e sem pressão de limite de taxa interativo.
15. **DEVERIA** reduzir contexto antes de trocar de modelo: menos trechos recuperados, resultados de ferramentas já enxutos ao entrar no histórico, compactação conforme a regra 21. Porque: corta custo, latência e ruído sem mexer no modelo.
16. **DEVERIA** considerar destilação ou ajuste de modelo pequeno quando uma tarefa estreita tem volume alto e estável, conjunto de avaliação pronto e modelo grande comprovadamente acima do necessário. Porque: o custo por chamada cai ordens de grandeza e a latência melhora.
17. **DEVERIA** propagar identificador de atribuição (usuário, tenant, funcionalidade, tarefa) por todas as chamadas de um agente ou fluxo, inclusive subagentes. Porque: custo de subchamadas sem etiqueta aparece como "outros" e não pode ser cortado.
18. **EVITAR** otimizar custo sem avaliação de qualidade do mesmo conjunto antes e depois. Porque: toda alavanca (modelo menor, contexto menor, cache) degrada alguma coisa; sem medida a regressão é descoberta pelo usuário. Ver [08-avaliacao-de-sistemas-de-ia](./08-avaliacao-de-sistemas-de-ia.md).
19. **EVITAR** repetir automaticamente chamadas falhas sem teto e sem espaçamento. Porque: repetição cega multiplica o custo exatamente quando o sistema está degradado; ver [20-fallback-roteamento-e-confiabilidade-de-inferencia](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md).
20. **EVITAR** decidir pelo preço de tabela por token isolado. Porque: o custo real inclui tokens de raciocínio interno cobrados como saída, tokens de ferramentas, repetições por falha e a fração acertada do cache.
21. **DEVERIA** compactar o histórico em degraus raros, ao cruzar um limiar da janela, e não a cada passo. Porque: cada compactação relê a preço cheio o que vem depois do ponto alterado; só compensa se ainda houver muitos passos pela frente.
22. **DEVERIA** ajustar o esforço de raciocínio por classe de tarefa, com avaliação, e estimar custo com os tokens de raciocínio medidos. Porque: eles são cobrados como saída e podem superar várias vezes a resposta visível.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Prefixo grande (instruções, ferramentas, documentos) repetido entre chamadas em minutos | Reaproveitamento de prefixo, com ordem estável | Se o prefixo é menor que o mínimo do provedor ou nunca se repete, ignore |
| Mesma entrada exata se repete e a saída independe do usuário e do tempo | Cache exato com versão de prompt e modelo na chave | Sem repetição, não monte cache |
| Muitas perguntas parecidas, domínio de baixo risco, taxa de acerto alta e medida | Cache semântico com limiar calibrado e escopo por tenant | Chave estruturada ou cache exato; sem isso, chamar o modelo |
| Resposta depende de usuário, preço, estoque, hora ou dado mutável | Não cachear (ou TTL curtíssimo com chave que inclua o estado) | Cache normal |
| Tráfego misto, com grande fração de tarefas fáceis | Roteador por classe de tarefa ou cascata com avaliador validado | Modelo único; reavaliar quando o tráfego mudar |
| Nenhum humano esperando a resposta | Lote assíncrono | Interativo; reduzir contexto e saída |
| Tarefa estreita, volume alto e estável, conjunto de avaliação pronto | Destilar ou ajustar modelo pequeno | Modelo grande com prompt melhor |
| Custo domina por contexto longo | Recuperar menos; compactar histórico em degraus raros | Considerar modelo com preço de entrada menor |
| Agente com custo imprevisível | Teto de passos, de tokens e de gasto por tarefa; modelo menor nos passos de rotina | Fluxo fixo (sem laço) quando os passos são conhecidos |
| Volume alto, estável, previsível e modelo aberto basta | Avaliar operar o próprio modelo (custo total incluindo operação e ociosidade) | Pagar por token |
| Usuário ou tenant excede a cota | Recusar com mensagem clara, ou degradar para modelo menor, ou enfileirar para lote | Se for cliente pagante, alertar o responsável da conta antes de cortar |
| Orçamento global atinge o limiar | Alertar e degradar funcionalidades de menor valor primeiro | No teto: corte automático e kill switch |

> Nota (posição minoritária): uma parte dos praticantes defende o cache semântico como ganho amplo de custo e latência para qualquer aplicação conversacional. A posição dominante nas fontes consultadas é cautelosa: o valor é duvidoso fora de tráfego muito repetitivo, por causa de falsos acertos e do custo dos componentes; prefira chaves estruturadas.

> Nota (limites do ponto de equilíbrio): não há limiar universal de volume em que operar o modelo próprio vence o pagamento por token. Depende da utilização média do hardware, do tamanho do modelo aberto que atende a tarefa, do custo de equipe e do preço de tabela vigente, que cai rápido ao longo do tempo. Refazer o cálculo a cada trimestre; conta feita uma vez envelhece.

## Checklist

**Ao planejar**

- [ ] Estimar tokens de entrada e saída por requisição típica, p95 e pior caso, para cada funcionalidade.
- [ ] Calcular custo por requisição, por usuário ativo por mês e por resultado útil; comparar com a receita ou o valor da funcionalidade.
- [ ] Para agentes, modelar custo em função do número de passos (tokens crescem de forma quadrática; separe leitura de cache, escrita e entrada nova) e fixar o teto de passos e de gasto.
- [ ] Escolher o modelo por classe de tarefa com avaliação, não por preferência.
- [ ] Definir ordem do prompt com prefixo estável e identificar o que fica no final.
- [ ] Definir limites de saída por chamada e comportamento no truncamento.
- [ ] Definir cotas por usuário e tenant, orçamento global, limiares de alerta e ação no teto.
- [ ] Separar o que vai a lote do que é interativo.
- [ ] Definir identificadores de atribuição e onde são propagados.
- [ ] Decidir quais respostas são cacheáveis, com chave, escopo e TTL.

**Ao revisar**

- [ ] Todo laço de agente tem teto de passos, de tokens e de gasto, e termina com erro explícito.
- [ ] Toda chamada tem limite de saída e o truncamento é tratado.
- [ ] O prefixo é estável: nada variável antes do ponto de corte; taxa de acerto de prefixo é medida.
- [ ] Cache de resposta: chave inclui versão de prompt, modelo, parâmetros e escopo de tenant; só guarda respostas validadas.
- [ ] Cache semântico: limiar calibrado com pares reais, taxa de falso acerto medida, domínio de baixo risco.
- [ ] Cascata ou roteador: avaliador validado, taxa de escalada e custo por resultado registrados.
- [ ] Cota por usuário e tenant reservada antes da chamada e liquidada em todo retorno, inclusive erro; testada com pedidos simultâneos e com falha repetida.
- [ ] Alerta de orçamento e kill switch existem e foram exercitados.
- [ ] Custo atribuído por usuário, tenant, funcionalidade e versão; reconciliado com a fatura do provedor.
- [ ] Repetição de chamadas falhas tem teto e espaçamento.
- [ ] Toda otimização tem avaliação de qualidade antes e depois.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Fatura mensal é a primeira vez que o time vê o gasto | Medir por chamada com atribuição; alertas por limiar; orçamento com corte |
| Agente sem teto de passos; um laço consome o orçamento do dia | Teto de passos, tokens e gasto; detecção de repetição de ação; parada com erro |
| Prompt com data, identificador ou ordem aleatória de ferramentas no início | Mover o variável para o fim; ordenar ferramentas de forma determinística |
| Taxa de acerto do prefixo cai a zero após um deploy | Alerta de taxa de acerto; teste que compara o prefixo entre versões |
| Cache semântico devolve resposta de outro item, número ou pessoa | Chave estruturada ou cache exato; subir o limiar; excluir domínios de alto risco; reavaliar o valor |
| Cache sem tenant na chave serve resposta de um cliente a outro | Escopo por tenant na chave; tratar como incidente de segurança |
| Modelo maior em toda chamada, inclusive classificação trivial | Roteador por classe de tarefa; modelo pequeno com avaliação |
| Cascata em que o avaliador é o mesmo modelo barato e aprova tudo | Avaliador independente e validado em rótulos; medir taxa de aceitação indevida |
| Histórico inteiro da conversa reenviado indefinidamente | Resumir turnos antigos; descartar resultados de ferramentas usados; limitar janela |
| Sem limite de saída; respostas longas e caras sem ganho | Teto de tokens de saída; pedir formato conciso; saída estruturada |
| Cota só no cliente (interface) | Cota no servidor, na borda, antes da chamada |
| Corte de custo comemorado sem avaliação; qualidade cai e o suporte sobe | Avaliação no mesmo conjunto antes e depois; custo por resultado útil |
| Repetição automática ilimitada em erro do provedor | Repetição com teto, espaçamento exponencial e disjuntor |
| Trabalho de madrugada (indexação, relatórios) em modo interativo | Mover para lote assíncrono |
| Comparar "modelo próprio" com preço de tabela ignorando ociosidade e equipe | Custo total por token efetivo na utilização real |
| Custo de subagentes sem etiqueta, agrupado em "outros" | Propagar a atribuição por todo o fluxo |

## Exemplo agnóstico

Pipeline de chamada com atribuição, cota, cache, roteamento, teto e registro de custo. Pseudocódigo.

```
função responder(req):                       # req: usuário, tenant, funcionalidade, entrada
  ctx = {usuario, tenant, funcionalidade, tarefa_id = novo_id(), versão_prompt, gasto = 0}
  se kill_switch(funcionalidade): devolver erro(INDISPONÍVEL_TEMPORARIAMENTE)

  # 1. cache exato; cacheável = resposta sem dado do usuário nem contexto filtrado pela permissão dele
  # (se depender do usuário, inclua o id dele na chave); a chave usa a política de roteamento, não o modelo sorteado
  chave = hash(normalizar(req.entrada), versão_prompt, versão_roteamento, parâmetros, tenant)
  se cacheável(funcionalidade) e (r = cache.ler(chave)):
      registrar(ctx, custo=0, origem="cache"); devolver r

  # 2. reserva atômica nas cotas do usuário, do tenant e do dia; todas ou nenhuma
  reserva = reservar([usuario, tenant, global_do_dia], MAX_GASTO_TAREFA, id = ctx.tarefa_id)
  se reserva == nulo:
      devolver erro(COTA_EXCEDIDA) ou enfileirar_lote(req)     # modelo menor só com reserva menor própria
  útil = falso
  tente:
      resp = executar_tarefa(req, ctx)
      se resp.ok e cacheável(funcionalidade): cache.gravar(chave, resp, ttl)
      útil = resp.ok; devolver resp
  finalmente:                                 # sucesso, erro ou limite: tudo é cobrado
      liquidar(reserva, ctx.gasto)            # idempotente; processo morto é liquidado pelo uso registrado
      registrar_resultado(ctx, útil, ctx.gasto)

função executar_tarefa(req, ctx):
  modelo = roteador.escolher(classificar(req))          # pequeno por padrão
  prompt = [ instruções_fixas, definições_ferramentas_ordenadas, exemplos_fixos ]   # prefixo estável
         + histórico(req)                                # só por acréscimo; compactado ao cruzar o limiar
         + [ contexto_recuperado(req), req.entrada ]     # novo neste turno, no fim

  para passo em 1..MAX_PASSOS:
      saldo = MAX_GASTO_TAREFA - ctx.gasto - custo_entrada(modelo, prompt)    # a preço cheio: pior caso
      max_saída = min(LIMITE_SAÍDA, saldo / preço_saída(modelo))              # inclui raciocínio
      se max_saída < SAÍDA_MÍNIMA: devolver erro(LIMITE_DE_TAREFA)
      resp = chamar(modelo, prompt, max_saída)
      ctx.gasto += custo(resp.uso) se resp.uso existe senão pior_caso(modelo, prompt, max_saída)
      registrar_uso(ctx, passo, modelo, resp.uso)       # entrada, cache lido e escrito, raciocínio, saída
      se resp.falhou:   devolver erro(resp.classe)      # retentativa e troca de provedor no tópico 20
      se resp.truncada: devolver erro(SAÍDA_TRUNCADA)
      se resp.pede_ferramenta:
          prompt += resp.blocos + resultado_enxuto(executar(resp))           # acréscimo, sem reescrever
          continuar
      # cascata opcional: a próxima volta confere de novo o teto, com o preço do modelo maior
      se modelo != modelo_grande e confiança(resp) < LIMIAR:
          modelo = próximo_modelo(modelo); continuar
      devolver ok(resp) se validar(resp) senão erro(SAÍDA_INVÁLIDA)
  devolver erro(LIMITE_DE_TAREFA)
```

Métricas derivadas a publicar: custo por requisição (p50, p95), por usuário e tenant por período, por funcionalidade, por resultado útil; taxa de acerto de prefixo e de cache; taxa de escalada da cascata; taxa de truncamento; gasto contra orçamento. Ver [23-observabilidade-de-aplicacoes-de-ia](./23-observabilidade-de-aplicacoes-de-ia.md).

## Referências

**Livros**

- Chip Huyen, *AI Engineering: Building Applications with Foundation Models* (O'Reilly, 2025), capítulos sobre otimização de inferência e arquitetura de aplicações (roteamento, cache, gateway) — https://huyenchip.com/books/ — embasa: existência e escopo do livro (página oficial aberta, sem sumário); o conteúdo de custo, cache e roteamento é complementado pelo ensaio do mesmo autor abaixo (não aberto: citado por conhecimento consolidado, capítulos de inferência e de arquitetura).

**Artigos/papers**

- Lingjiao Chen, Matei Zaharia, James Zou, *FrugalGPT: How to Use Large Language Models While Reducing Cost and Improving Performance* — https://arxiv.org/abs/2305.05176 — embasa: três estratégias (adaptação de prompt, aproximação de modelo, cascata), diferença de preço de ordens de grandeza entre modelos, reduções de custo reportadas pela cascata.
- Geoffrey Hinton, Oriol Vinyals, Jeff Dean, *Distilling the Knowledge in a Neural Network* — https://arxiv.org/abs/1503.02531 — embasa: destilação como transferência de conhecimento de um modelo ou conjunto grande para um modelo único mais barato de implantar (somente o resumo foi lido; o texto do PDF não foi extraído).

**Blogs**

- Chip Huyen, *Building A Generative AI Platform* — https://huyenchip.com/2024/07/25/genai-platform.html — embasa: roteador e gateway como controle de custo e de uso, cache exato com política de remoção, ceticismo quanto ao cache semântico, exclusão de consultas específicas do usuário ou sensíveis ao tempo.
- Eugene Yan, *Patterns for Building LLM-based Systems & Products* — https://eugeneyan.com/writing/llm-patterns/ — embasa: riscos do cache semântico (perguntas parecidas com respostas diferentes), chaves estruturadas como alternativa, taxa de acerto e distribuição de tráfego, pré-computação offline.
- Yan, Bischof, Frye, Husain, Liu, Shankar, *What We Learned from a Year of Building with LLMs* — https://applied-llms.org/ — embasa: cache economiza custo e latência, cachear só o que passou nos guardrails, testar modelo menor antes, custo cresce com o contexto, latência depende mais da saída, ajuste fino tem custos reais.

**Sites/guias de referência**

- Documentação pública de cache de prompt de um provedor de modelos — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — embasa: prefixo reaproveitado byte a byte, ordem ferramentas, sistema, mensagens, invalidação por mudança, multiplicadores de escrita e leitura, duração renovada a cada uso, tamanho mínimo, medição pelos contadores de uso.
- Documentação pública de processamento em lote de um provedor de modelos — https://platform.claude.com/docs/en/build-with-claude/batch-processing — embasa: lote assíncrono com redução de custo de cerca de 50% e conclusão em geral em menos de uma hora (só o início da página foi lido).
