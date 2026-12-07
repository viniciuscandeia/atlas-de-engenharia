---
categoria: casos-reais
slug: netflix-personalizacao-artwork
titulo: "Como a Netflix escolhe a capa de cada título para cada usuário com bandits"
empresa: "Netflix"
ano: 2018
dificuldade: senior
frequencia: alta
atlas: [produto-ux-e-processo/18-alternativas-ao-teste-a-b-classico, produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b, produto-ux-e-processo/16-infraestrutura-de-experimentacao, ia-como-componente/32-sistemas-de-recomendacao-e-ranqueamento, escalabilidade-e-performance/20-cache-distribuido, resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks]
---

# Como a Netflix escolhe a capa de cada título para cada usuário com bandits

## Contexto e escala

A Netflix é um serviço de streaming. Na palestra "Artwork Personalization at Netflix" (Justin Basilico, QCon SF, 5 de novembro de 2018), os slides trazem estes números: mais de 80% do que as pessoas assistem vem das recomendações; as imagens são pedidas a mais de 20 milhões de requisições por segundo no pico; o resultado final foi liberado para uma base de mais de 130 milhões de membros.

O texto abaixo vem dos slides da palestra (fonte primária). O post de blog da Netflix sobre o tema retornou 403 e não foi aberto, então nada aqui depende dele.

## O problema

Cada título tem uma imagem (artwork) que o membro vê antes de decidir. Os slides defendem que uma boa imagem é representativa, informativa, engajante e diferenciada, e que também precisa ser **pessoal**: quem gosta de certo ator ou de certo gênero responde a imagens diferentes. O objetivo: escolher a imagem para que o membro entenda se provavelmente vai gostar do título, para maximizar satisfação e retenção.

Os desafios listados nos slides: (1) **atribuição**: só se pode mostrar uma imagem por vez, então não se sabe se o play veio da recomendação ou da imagem, ou de ambas; (2) **efeito da mudança**: se a imagem muda do dia 1 para o dia 2, qual causou o play, e a mudança confunde o membro?; (3) **sentido e clickbait**: criativos escolhem as imagens disponíveis, mas o algoritmo precisa continuar robusto; (4) **escala**: servir imagem para qualquer título do catálogo, chamado da home, busca e galerias, a mais de 20 milhões de requisições por segundo.

## Por que a solução óbvia falhou

**Solução óbvia: filtragem colaborativa clássica.** Recomendar itens que usuários parecidos escolheram. Os slides notam que o membro só pode dar play em imagens que a Netflix escolhe: o sistema precisa **decidir** o que mostrar e aprender com a consequência da própria decisão, não apenas prever com dados já existentes. A palestra conclui que era preciso "algo mais" que recomendação tradicional, e apresenta o bandit.

**Solução óbvia 2: teste A/B de uma imagem por título.** Mostra uma imagem a metade dos usuários e outra à outra metade, espera o ciclo, escolhe a vencedora para todos. Isso decide uma imagem global, não por pessoa, e cada ciclo custa tempo de tráfego. Esta lacuna é **inferência** minha; os slides não comparam com A/B de imagem única, mas mostram o A/B apenas como forma de validar o próprio bandit em escala.

## Solução recomendada

A Netflix modelou a escolha de imagem como **contextual bandit**:

- **Ambiente:** a home da Netflix. **Aprendiz:** o seletor de imagem de um título. **Ação:** mostrar uma imagem específica. **Recompensa:** engajamento positivo do membro. **Contexto:** membro, dispositivo, página etc.
- **Imagens como ações:** os criativos fornecem um conjunto de imagens com variedade de design; há custo para criar cada imagem e retorno decrescente.
- **Recompensa:** a métrica mostrada é a *take fraction* (fração de vezes em que a imagem mostrada levou a play). Exemplo do slide: 1/3.
- **Explorar × explotar:** mostrar a melhor imagem atual ou testar outra para aprender. Estratégias apresentadas: ε-greedy (ruído na política gulosa; regret ilimitado), UCB (otimismo diante da incerteza; exige atualizar rápido) e Thompson Sampling (escolher pela probabilidade de ser a melhor; a aleatoriedade continua explorando sem atualização, mas as probabilidades de ação são difíceis de calcular). Variantes contextuais: modelo de regressão por imagem com política gulosa, LinUCB e Thompson Sampling com regressão bayesiana.
- **Avaliação offline com replay:** a partir de ações logadas, mede-se a take fraction offline com o método de replay (Li et al., 2011), citado nos slides. Prós: métrica não enviesada quando se usam as probabilidades logadas, fácil de calcular, recompensas reais. Contras: exige muitos dados e tem variância alta se há poucos casamentos; estimação *doubly robust* ajuda. Os slides mostram resultados de replay com ganho dos algoritmos sobre baseline aleatório. O nome IPS, usado no resumo do pesquisador, não aparece nos slides.
- **Sistema:** o bandit roda em **pré-computação online assíncrona**: para cada título em cada perfil, escolhe a imagem e guarda o mapeamento título→imagem no EVCache (cache distribuído da Netflix). Na requisição, a UI puxa o mapeamento do perfil uma vez. Motivo (slides): o código de UI existente assumia busca de imagem rápida, um mapa em memória de ID de vídeo para URL, e não se queria reescrever toda a UI. A alternativa, computar ao vivo, daria dados mais frescos e contexto completo, mas impõe SLAs rígidos, alta disponibilidade e algoritmos simples; a pré-computação aceita algoritmos moderadamente complexos e dilui custo, ao preço de algum atraso e de computar para quem não será servido.
- **Logging:** na pré-computação registra imagem escolhida, **probabilidade de exploração**, conjunto candidato e *snapshot* dos fatos para gerar features; no reward, se a imagem foi renderizada na UI e se houve play, com o ID da pré-computação. Rewards são unidos aos snapshots, as features são geradas com DeLorean (encoders compartilhados online e offline), o treino roda em Spark e o modelo é publicado.
- **Monitoramento e resiliência:** acompanha-se a qualidade do modelo (previsão contra comportamento real), reserva-se uma fração dos dados para uma política simples (ex.: ε-greedy) como sanidade, e há degradação graciosa: seleção personalizada, depois fallback não personalizado, depois imagem padrão.

```mermaid
flowchart LR
    subgraph Offline
      PL[Logs de pré-computação: imagem, prob. de exploração, candidatos, snapshot] --> J[Join com rewards]
      RL[Logs de play e impressão] --> J
      J --> F[Features via DeLorean] --> T[Treino com Spark] --> M[Modelo do bandit]
    end
    M --> P[Pré-computação por título e perfil]
    P --> C[(EVCache: título para imagem)]
    P --> PL
    U[UI pede imagem] --> E[Edge] --> C
    C -->|hit| U
    C -.->|falha: fallback não personalizado, depois imagem padrão| U
    U --> RL
```

## Resultados

Os slides trazem: o A/B test mostrou que funciona; o rollout para a base de mais de 130 milhões de membros; o benefício foi maior em títulos menos conhecidos; e a competição entre títulos por atenção leva a uma **compressão das métricas offline**. Os slides não trazem o tamanho do ganho em números (a palestra remete ao post de blog, que não foi aberto). Resultados de replay são mostrados como gráfico de lift sobre baseline aleatório, sem valores no texto extraído.

## Lição reaproveitável

Padrão: **tratar a escolha como bandit contextual (decidir, logar a probabilidade da decisão, aprender da recompensa) e servir o resultado pré-computado em cache**.

1. Quando a ação que você escolhe determina o feedback que recebe (feedback parcial), supervisionado puro não basta: é preciso explorar.
2. Logue sempre a probabilidade com que cada ação foi escolhida e o conjunto de candidatas; sem isso a avaliação offline não enviesada (replay, estimadores de contrafactual) fica impossível.
3. Quando o caminho quente exige latência de mapa em memória, mova a inteligência para uma pré-computação assíncrona e mantenha o contrato de leitura trivial.
4. Tenha degradação graciosa e uma política simples de sanidade rodando em fração do tráfego.

**Quando aplicar:** catálogo grande de itens, feedback rápido e frequente, variantes baratas, tráfego suficiente para aprender (thumbnails, manchetes, ordem de carrossel, preços promocionais com cuidado).

**Quando não aplicar:** recompensa muito atrasada ou rara, pouco tráfego, decisões em que errar ao explorar é caro ou antiético, ou quando o requisito é validar uma hipótese com inferência causal rigorosa (aí o A/B clássico continua adequado). Os slides também apontam o limite de recompensa de longo prazo, que ficou como trabalho futuro (aprendizado por reforço).

## Como usar numa entrevista

Cite em: "projete um sistema de recomendação", "como escolher a melhor variante sem esperar um A/B inteiro", "A/B test versus bandit", "como servir uma decisão de ML em milhões de requisições por segundo" e "explorar versus explotar".

Frase pronta: "Eu trataria a escolha da imagem como contextual bandit: cada imagem é uma ação, play é a recompensa, e eu logo a probabilidade de exploração para poder avaliar offline por replay. Para a escala, a Netflix pré-computa a imagem por título e perfil e guarda no cache; a UI só faz um lookup, e se o cache falhar cai para a imagem não personalizada e depois para a padrão."

Aprofundamentos que o entrevistador pode puxar: por que logar a probabilidade da ação; como evitar que o bandit só aprenda da própria saída; o que é regret; Thompson Sampling versus ε-greedy; viés de atribuição entre imagem e recomendação.

## Ligações com o Atlas

- [Alternativas ao teste A/B clássico](../../assuntos/produto-ux-e-processo/18-alternativas-ao-teste-a-b-classico.md): bandits como alternativa quando esperar ciclos de A/B é caro.
- [Fundamentos de experimentação e testes A/B](../../assuntos/produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b.md): como a Netflix ainda usa A/B para validar o bandit.
- [Infraestrutura de experimentação](../../assuntos/produto-ux-e-processo/16-infraestrutura-de-experimentacao.md): atribuição, logging e análise.
- [Sistemas de recomendação e ranqueamento](../../assuntos/ia-como-componente/32-sistemas-de-recomendacao-e-ranqueamento.md): onde o bandit se encaixa ao lado de filtragem colaborativa.
- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): o mapeamento pré-computado servido de cache.
- [Degradação graciosa e fallbacks](../../assuntos/resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks.md): cadeia personalizada, não personalizada, padrão.
- Pergunta relacionada: [Streaming de vídeo](../system-design/07-video-streaming.md).

## Referências

**Artigos/papers**
- Justin Basilico (Netflix), *Artwork Personalization at Netflix*, QCon SF 2018, slides — https://qconsf.com/sf2018/system/files/presentation-slides/2018-11_-_qcon_artwork_personalization_talk.pdf — embasa: escala, desafios, formulação como bandit, replay, arquitetura de pré-computação, logging, monitoramento e resultados (fonte primária da empresa)
- Lihong Li, Wei Chu, John Langford, Robert Schapire, *A Contextual-Bandit Approach to Personalized News Article Recommendation* — https://arxiv.org/abs/1003.0146 — embasa: formulação de contextual bandit para personalização; números do Yahoo (mais de 33 milhões de eventos, 12,5% de lift de cliques) são de outra empresa e não da Netflix; só a página de resumo foi aberta
- Lihong Li, Wei Chu, John Langford, Xuanhui Wang, *Unbiased Offline Evaluation of Contextual-bandit-based News Article Recommendation Algorithms* — https://arxiv.org/abs/1003.5956 — embasa: metodologia de replay para avaliação offline não enviesada de bandits contextuais; só a página de resumo foi aberta

**Sites/guias de referência**
- Wikipedia, *Multi-armed bandit* — https://en.wikipedia.org/wiki/Multi-armed_bandit — embasa: definições de explorar versus explotar, regret, ε-greedy, Thompson Sampling e bandit contextual
