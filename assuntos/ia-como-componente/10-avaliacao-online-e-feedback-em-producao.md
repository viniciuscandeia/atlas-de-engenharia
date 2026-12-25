---
assunto: ia-como-componente
topico: avaliacao-online-e-feedback-em-producao
resumo: "Como medir a qualidade de um componente de IA com tráfego real: sinais explícitos e implícitos, amostragem para revisão, execução em sombra, comparação de variantes, métricas substitutas e o ciclo que devolve falhas de produção ao conjunto de avaliação."
quando_ler: "ao definir como saber se um componente de IA está bom depois de entrar em produção, ao projetar captura de feedback, ao planejar a troca de modelo ou prompt com tráfego real, ou ao fechar o ciclo entre falhas observadas e o conjunto de avaliação"
relacionados: [ia-como-componente/02-nao-determinismo-e-modos-de-falha-de-modelos, ia-como-componente/07-versionamento-de-prompts-e-modelos, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/09-modelo-como-juiz-e-avaliacao-humana, ia-como-componente/23-observabilidade-de-aplicacoes-de-ia, ia-como-componente/24-experiencia-de-produto-com-ia, ia-como-componente/25-privacidade-e-governanca-de-dados-em-ia, ia-como-componente/28-drift-e-monitoramento-de-modelos, ia-como-componente/29-retreinamento-e-aprendizado-continuo]
---
# Avaliação online e feedback em produção

## Conceitos

**Avaliação offline** mede o sistema contra um conjunto fixo de casos com critério conhecido (ver [avaliação de sistemas de IA](./08-avaliacao-de-sistemas-de-ia.md)). **Avaliação online** mede o sistema com tráfego real, depois que ele está exposto a usuários. As duas se complementam: a offline é barata, repetível e roda antes da entrega; a online é a única que vê a distribuição real de entradas, os usos que ninguém previu e o resultado que importa ao negócio.

Em produção quase nunca existe gabarito. A pergunta central muda de "a resposta bate com o esperado?" para "que evidência indireta, barata e confiável mostra que o usuário foi bem atendido?". Quatro famílias de evidência respondem a isso:

- **Sinais explícitos**: o usuário avalia ou corrige de propósito (polegar, nota, formulário, correção textual). Têm alta precisão semântica, mas cobertura muito baixa (da ordem de poucos por cento das interações) e viés de seleção: respondem os muito satisfeitos e os muito insatisfeitos.
- **Sinais implícitos**: comportamento observado sem pedir nada. Cobertura próxima de total, interpretação ambígua. Exemplos: aceitar a saída sem edição, editar muito, regenerar, reformular a mesma pergunta, abandonar a sessão, copiar a saída para outra ferramenta, repetir a consulta, escalar para humano, o artefato gerado ser de fato enviado ou mantido.
- **Revisão de amostra**: humanos ou um modelo avaliador (ver [modelo como juiz e avaliação humana](./09-modelo-como-juiz-e-avaliacao-humana.md)) rotulam uma fração das interações reais. É a única fonte de julgamento de qualidade com semântica clara em produção, e custa por unidade.
- **Resultado de negócio**: conversão, tarefa concluída, tempo até resolver, retrabalho, reabertura de chamado, custo por atendimento. É o que importa, mas chega tarde, com ruído e confundido por outros fatores.

**Métrica substituta (proxy)** é uma medida barata e rápida usada no lugar do que realmente se quer. Todo sinal implícito é um proxy. O risco estrutural é que, ao se tornar alvo de otimização, o proxy deixa de refletir o objetivo (efeito de Goodhart): uma saída pode ser "aceita" porque é curta e plausível, não porque está certa.

**Execução em sombra (shadow)**: a variante candidata recebe uma cópia do tráfego real, produz saída, e essa saída é registrada e avaliada, mas nunca chega ao usuário nem causa efeito colateral. Mede qualidade, custo e latência da candidata sem risco para o usuário, mas não mede reação do usuário, pois ele não vê a saída.

**Experimento online (A/B)**: o tráfego é dividido aleatoriamente entre variantes que o usuário vê de fato. Só ele mede o efeito causal sobre comportamento e resultado. O desenho estatístico (tamanho de amostra, poder, correção de comparações múltiplas) e o mecanismo de liberação gradual são tratados em [produto, UX e processo](../produto-ux-e-processo/) e [entrega contínua](../entrega-continua/); aqui só se trata o que é específico de componentes de IA.

**Ciclo de feedback (data flywheel)**: falha observada em produção vira caso de avaliação; o caso orienta a correção; a correção é validada contra o conjunto ampliado; a nova versão gera novos dados. Cada volta aumenta o conjunto de avaliação e reduz a distância entre o que se testa e o que ocorre. O ciclo tem três atividades interdependentes: medir qualidade, depurar falhas e alterar o sistema. A velocidade de iteração é limitada pela mais lenta das três.

**Fronteiras**: a coleta técnica de traços e telemetria das chamadas está em [observabilidade de aplicações de IA](./23-observabilidade-de-aplicacoes-de-ia.md); eventos de analytics de produto, em [componentes comuns de produto](../componentes-comuns-de-produto/); feature flags e canary como mecanismo, em [entrega contínua](../entrega-continua/); testes em produção em geral, em [testes e qualidade](../testes-e-qualidade/); mudanças na distribuição das entradas, em [drift e monitoramento de modelos](./28-drift-e-monitoramento-de-modelos.md).

## Regras

1. **DEVE** registrar, por interação, entrada, saída, versão do prompt, do modelo e da configuração, contexto recuperado e chamadas de ferramenta, de modo que qualquer sinal de feedback possa ser ligado à versão exata que o produziu. Porque: sem esse vínculo não se atribui melhora ou piora a uma mudança, nem se reproduz a falha (ver [versionamento de prompts e modelos](./07-versionamento-de-prompts-e-modelos.md)).
2. **DEVE** tratar feedback explícito como sinal esparso e enviesado: usá-lo para calibrar e diagnosticar, não como métrica única de qualidade. Porque: a cobertura é baixa e a amostra de quem responde não representa a população.
3. **DEVE** definir, antes do lançamento, para cada sinal implícito, o que ele significa, o que o confunde e como será validado contra rótulos humanos. Porque: regenerar pode indicar erro ou apenas desejo de outro formato; aceitar sem editar pode indicar qualidade ou falta de atenção.
4. **DEVE** calibrar periodicamente cada proxy contra uma amostra rotulada por humanos e contra o resultado de negócio, e rebaixar ou trocar o proxy que divergir. Porque: um proxy não validado acaba otimizado em detrimento do valor real.
5. **DEVE** manter revisão humana contínua de uma amostra de interações reais, mesmo com avaliador automático. Porque: o avaliador automático só vê os modos de falha que alguém já nomeou; novas falhas aparecem apenas quando uma pessoa lê dados reais.
6. **DEVE** amostrar de forma estratificada (por intenção, segmento, versão, resultado de sinais implícitos) e incluir sempre casos com sinal negativo, e uma fatia aleatória simples para estimar a taxa geral. Porque: amostra aleatória pura subrepresenta categorias raras e propensas a falha; amostra só de casos negativos não estima prevalência.
7. **DEVE** converter toda falha confirmada em produção em caso de avaliação versionado, com entrada, contexto, critério de aprovação e origem, e rodá-lo em toda mudança futura. Porque: sem isso a mesma falha reaparece após a próxima troca de modelo ou prompt.
8. **DEVE** exigir execução em sombra e avaliação sobre tráfego espelhado antes de expor usuários a modelo ou prompt novo quando a mudança for de risco médio ou alto. Porque: a avaliação offline não cobre a distribuição real e a sombra não tem custo de qualidade para o usuário.
9. **DEVE** garantir que a execução em sombra não produza efeito colateral externo (escrita, envio, cobrança, ação de ferramenta com efeito) e que seu custo e carga sejam limitados. Porque: a cópia executa o fluxo inteiro; ferramentas com efeito duplicariam ações reais.
10. **DEVE** comparar variantes com atribuição aleatória estável por usuário ou sessão, métrica principal declarada antes, métricas de proteção (guardrails) e verificação de integridade da divisão. Porque: comparação sem aleatorização confunde variante com perfil de usuário ou horário; ver [produto, UX e processo](../produto-ux-e-processo/) para o desenho estatístico.
11. **DEVE** incluir como métricas de proteção, em toda comparação, pelo menos: taxa de falha técnica e de saída inválida, latência, custo por interação, taxa de recusa, taxa de violação de política e escalonamento a humano. Porque: uma variante pode melhorar o proxy principal degradando custo, segurança ou robustez.
12. **DEVE** separar o que se otimiza do que se usa para decidir: manter um indicador de resultado de negócio e uma amostra rotulada como juízes finais, não usados para ajustar prompt ou modelo. Porque: o que é otimizado diretamente deixa de ser medida independente.
13. **DEVE** capturar feedback sem bloquear o fluxo do usuário, de modo opcional e contextual, e informar o uso dos dados. Porque: pedido intrusivo reduz a conversão da tarefa e a taxa de resposta, e uso não informado cria risco legal (ver [privacidade e governança de dados em IA](./25-privacidade-e-governanca-de-dados-em-ia.md)).
14. **DEVE** aplicar minimização, mascaramento de dados pessoais, base legal, retenção e controle de acesso a toda interação armazenada para revisão ou avaliação, e excluir do conjunto de avaliação o que o usuário não autorizou ou pediu para apagar. Porque: o conjunto de avaliação concentra conteúdo real e vira passivo de privacidade.
15. **DEVERIA** projetar a interface de modo que o feedback seja subproduto da tarefa: propor uma saída que o usuário aceita, edita ou rejeita, e registrar a edição como correção. Porque: gera rótulos de alta cobertura sem pedir esforço extra (ver [experiência de produto com IA](./24-experiencia-de-produto-com-ia.md)).
16. **DEVERIA** acompanhar sinais simples e estáveis ao longo do tempo (comprimento de entrada e saída, formato, taxa de recusa, uso de ferramentas, distribuição de tópicos) com alertas por desvio. Porque: detectam mudança de uso ou de comportamento do modelo antes de qualquer rótulo existir.
17. **DEVERIA** usar um avaliador automático sobre a amostra de produção para escalar a cobertura, desde que sua concordância com revisores humanos seja medida (precisão e revocação por classe, não só concordância global). Porque: em classes desbalanceadas a concordância global esconde falhas do avaliador.
18. **DEVERIA** registrar, para cada rótulo humano, uma crítica curta em texto. Porque: a crítica alimenta a descoberta de modos de falha, o ajuste do avaliador e, quando for o caso, dados de refinamento.
19. **DEVERIA** executar a variante candidata em sombra por período que cubra os ciclos de uso (dia da semana, picos, sazonalidade) antes de qualquer exposição, e só então expor uma fatia pequena com todos os sinais comportamentais já instrumentados desde a primeira requisição. Porque: períodos curtos subestimam a variância e a cauda de entradas.
20. **DEVERIA** reportar resultados com intervalo de confiança e calcular tamanho de amostra antes de decidir. Porque: oscilações diárias pequenas são confundidas com mudança real.
21. **EVITAR** usar sinal implícito de curto prazo como única justificativa de promoção de uma variante. Porque: ele mede reação imediata, não correção nem benefício duradouro.
22. **EVITAR** treinar ou ajustar o sistema diretamente sobre feedback bruto sem filtragem, deduplicação e verificação. Porque: o feedback de usuário é ruidoso, pode ser adversarial e carrega o viés de quem responde.
23. **EVITAR** deixar o conjunto de avaliação crescer sem curadoria (duplicatas, casos obsoletos, rótulos conflitantes). Porque: aprovação deixa de significar algo e a execução fica lenta e cara.
24. **EVITAR** assumir que um aumento de uso é aumento de qualidade. Porque: mais regenerações, sessões mais longas e mais mensagens por tarefa podem indicar pior desempenho.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Não há gabarito e é preciso um indicador diário | Combine sinais implícitos com amostra rotulada por humanos para calibrá-los | Use apenas o conjunto de avaliação offline, sabendo que ele não vê a distribuição real |
| Vai trocar de modelo ou prompt e a saída não pode afetar o usuário até ser validada | Execução em sombra com avaliação sobre o tráfego espelhado | Se a mudança for trivial e reversível, vá direto à exposição parcial |
| O fluxo tem efeito colateral externo (escrita, envio, ação) | Em sombra, substitua as ferramentas com efeito por simulações ou registre a ação pretendida sem executar | Se não for possível simular, avalie offline com replay de entradas registradas |
| É preciso saber a reação do usuário e o efeito no negócio | Experimento com atribuição aleatória e métricas de proteção | Se o volume for pequeno, use revisão de amostra pareada em vez de teste estatístico de sinal comportamental |
| Só interessa comparar qualidade textual de duas variantes | Reexecute entradas de produção registradas nas duas e compare com avaliador calibrado | Se o avaliador não for calibrado, revisão humana cega de amostra |
| O volume é muito alto e o custo de avaliar tudo é inviável | Amostragem estratificada com fatia aleatória de controle | Se o volume for baixo, avalie todas as interações |
| Sinal implícito é ambíguo (muitas regenerações, mas tarefa concluída) | Encaminhe esses casos a revisão humana e não os conte como erro automático | Se a ambiguidade for sistemática, descarte o sinal |
| O feedback explícito é raro | Torne o gesto de custo mínimo e contextual; use-o para diagnóstico | Não force: perguntar demais piora a tarefa |
| Uma falha de produção é confirmada | Crie o caso de avaliação, corrija e valide com o conjunto ampliado | Se a falha não for reproduzível, guarde o registro como observação com contexto e acompanhe a recorrência |
| Proxy melhora e resultado de negócio não | Rebaixe o proxy, revise a calibração e procure o descolamento | Se ambos sobem, mantenha e continue calibrando |
| A mudança é de risco alto (domínio regulado, ação irreversível) | Sombra, revisão humana de amostra e exposição parcial com humano no circuito (ver [supervisão humana](./17-supervisao-humana-e-controle-de-autonomia.md)) | Para risco baixo, sombra curta e exposição parcial bastam |
| Precisa decidir entre A/B fixo e alocação adaptativa | A/B com divisão fixa para decisão defensável e análise limpa | Alocação adaptativa só se há baixa tolerância a servir a variante pior, ciclo de feedback curto e infraestrutura de estado para a alocação |

> Nota (posição minoritária): parte da prática (alocação adaptativa/bandits, aprendizado contínuo sobre feedback direto) defende que o próprio tráfego deve ajustar o sistema em tempo quase real. A posição dominante em componentes com modelos de linguagem é manter um humano ou um conjunto de avaliação curado entre o feedback e a mudança, porque o feedback de usuário é ruidoso como sinal de aprendizado. Ver [retreinamento e aprendizado contínuo](./29-retreinamento-e-aprendizado-continuo.md).

> Nota (posição minoritária): há quem trate a avaliação offline como suficiente para a maioria das mudanças de prompt e reserve o experimento online para produtos maduros. A posição adotada aqui é que a revisão contínua de dados reais é obrigatória em qualquer maturidade, e o experimento online é reservado a mudanças de impacto relevante.

## Checklist

**Ao planejar**

- [ ] Cada interação é registrada com versão de prompt, modelo, configuração e contexto, e o identificador de interação é propagado até o ponto onde o feedback é capturado.
- [ ] Lista de sinais definida: explícitos, implícitos, resultado de negócio, cada um com significado, confusões possíveis e dono.
- [ ] Para cada proxy, plano de calibração com amostra rotulada por humanos e periodicidade.
- [ ] Rotina de revisão de amostra definida: quem lê, com que frequência, com qual estratificação, e onde os achados são registrados.
- [ ] Rótulos iniciais binários (bom/ruim) com campo de crítica em texto, para começar simples.
- [ ] Caminho falha de produção, caso de avaliação, correção e reexecução descrito e com responsável.
- [ ] Estratégia de liberação definida: sombra, comparação com aleatorização, exposição parcial, critério de promoção e de reversão.
- [ ] Métricas de proteção definidas (falha técnica, latência, custo, recusa, política, escalonamento).
- [ ] Execução em sombra isolada de efeitos colaterais, com teto de custo e carga.
- [ ] Política de privacidade: minimização, mascaramento, retenção, acesso, consentimento e exclusão cobrindo traços, feedback e conjunto de avaliação.
- [ ] Interface projetada para capturar feedback como subproduto da tarefa, sem bloqueio.
- [ ] Separação entre indicadores usados para otimizar e indicadores usados para decidir.

**Ao revisar**

- [ ] Toda decisão de promoção cita métrica principal, métricas de proteção, intervalo de confiança e tamanho de amostra.
- [ ] A divisão do tráfego foi verificada quanto à proporção esperada entre variantes antes de ler resultados.
- [ ] Os proxies foram recalibrados no período e a correlação com rótulos humanos e com resultado de negócio foi registrada.
- [ ] A fatia aleatória de controle existe e os casos de sinal negativo estão representados.
- [ ] As últimas falhas confirmadas viraram casos de avaliação; o conjunto cresceu e passou por curadoria.
- [ ] A concordância do avaliador automático com humanos foi medida por classe, não só global.
- [ ] Nenhum dado pessoal sem base legal ou autorização está no conjunto de avaliação.
- [ ] A sombra não gerou efeito externo e seu custo ficou dentro do teto.
- [ ] Aumento de uso não foi lido como aumento de qualidade sem outra evidência.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Polegar para cima é a única métrica de qualidade | Complementar com sinais implícitos, amostra rotulada e resultado de negócio; tratar o polegar como calibração |
| Métrica sobe e reclamações também | Proxy descolado do valor; recalibrar contra revisão humana e resultado de negócio |
| Troca de modelo vai direto para 100% do tráfego após passar na avaliação offline | Sombra, depois exposição parcial com métricas de proteção |
| A sombra dispara e-mails, escritas ou ações reais | Isolar ferramentas com efeito; simular ou apenas registrar a intenção |
| Falhas conhecidas voltam depois de cada troca de prompt ou modelo | Converter cada falha em caso versionado e rodá-lo em toda mudança |
| Ninguém lê interações reais; só se olham painéis agregados | Rotina fixa de leitura de amostra por humanos com registro de achados |
| Conjunto de avaliação só tem casos sintéticos limpos | Acrescentar casos reais, incluindo os difíceis e ambíguos |
| Prompt é ajustado até maximizar a métrica que também decide a promoção | Reservar amostra e indicador de negócio não usados na otimização |
| Pedido de nota após cada resposta e queda de conclusão da tarefa | Feedback opcional, contextual e raro; priorizar sinais de comportamento |
| Regeneração tratada sempre como erro | Classificar por contexto; encaminhar ambíguos a revisão |
| Amostra só dos casos com polegar para baixo usada para estimar taxa de erro | Adicionar fatia aleatória simples para estimar prevalência |
| Comparação de variantes sem aleatorização (antes versus depois) | Atribuição aleatória estável por usuário ou sessão, ou ao menos execução simultânea |
| Feedback bruto entra direto em dados de refinamento | Filtrar, deduplicar, verificar com avaliador e revisão, retirar dados sensíveis |
| Traços com dados pessoais guardados sem prazo | Mascaramento, retenção e acesso definidos antes de coletar |
| Avaliador automático nunca é reconferido contra humanos | Medir concordância por classe e recalibrar em cadência |
| Conjunto de avaliação cresce sem remoção de obsoletos | Curadoria periódica: remover duplicatas, aposentar casos que não refletem mais o produto |

## Exemplo agnóstico

Ciclo completo em pseudocódigo, sem tecnologia específica.

```
# 1. Registro por interação (ligação de feedback à versão exata)
interaction = {
  id, usuario_pseudonimo, momento,
  entrada, saida, contexto_recuperado, chamadas_de_ferramenta,
  versao: { prompt, modelo, configuracao },
  variante,                       # controle | candidata
  sinais: []                      # preenchido depois
}

# 2. Captura de sinais (assíncrona, sem bloquear o usuário)
on evento(interacao_id, tipo):
  # tipo em: aceitou, editou(distancia), regenerou, reformulou,
  #          copiou, abandonou, escalou, avaliou(positivo|negativo, texto?)
  anexar(interaction[interacao_id].sinais, evento)

# 3. Amostragem para revisão (diária)
amostra = união(
  aleatoria_simples(todas, n = N_BASE),
  estratificada(por = [intencao, segmento, versao], n = N_ESTRATO),
  todas onde sinal_negativo_forte ou sinal_ambiguo
)
amostra = mascarar_dados_pessoais(amostra)
rotulos = revisao_humana(amostra)     # bom/ruim + critica curta
registrar(rotulos)

# 4. Calibração do proxy
para cada proxy P:
  r = relacao(P, rotulos)             # precisão/revocação, por classe
  se r < limiar_minimo: marcar P como "nao confiavel", abrir investigacao

# 5. Falha confirmada vira caso de avaliação
para cada rotulo onde resultado == ruim e motivo confirmado:
  caso = {
    entrada, contexto, criterio_de_aprovacao,
    origem: "producao", interacao_id, data, versao_que_falhou
  }
  adicionar(conjunto_de_avaliacao, caso)   # com curadoria e dedup

# 6. Liberação de uma nova variante
def liberar(candidata):
  se nao passa(avaliacao_offline(candidata, conjunto_de_avaliacao)): recusar
  # sombra: tráfego espelhado, sem efeito para o usuário
  para cada requisicao em trafego_espelhado por periodo >= ciclo_de_uso:
    saida = executar(candidata, requisicao, ferramentas = simuladas)
    registrar(saida, versao = candidata)
  relatorio = avaliar(saidas_sombra, avaliador_calibrado, amostra_humana)
  se relatorio.pior_que(controle, guardrails): recusar
  # exposição parcial com aleatorização estável
  atribuir(usuario -> variante, hash(usuario, id_experimento) % 100 < FATIA_INICIAL)
  instrumentar_sinais_desde_a_primeira_requisicao()
  verificar_proporcao_da_divisao()
  decidir_apos(tamanho_de_amostra_calculado, intervalo_de_confianca)
  promover se: limite_inferior(principal - controle) >= -margem_declarada e o mesmo vale para cada guardrail,
               com o sinal ajustado para que positivo seja melhor   # não inferioridade: tópico 08, regra 39
               e indicador de negócio nao piorou
  senao: reverter

# 7. Aposentadoria
revisar_conjunto_de_avaliacao(a cada trimestre): remover obsoletos, resolver conflitos
```

Pontos de atenção do exemplo: a decisão de promoção usa um indicador (negócio e amostra humana) que não é o que se otimizou; a sombra nunca executa ferramentas com efeito real; todo rótulo carrega o identificador da interação e a versão.

## Referências

**Livros**

- Chip Huyen, *Designing Machine Learning Systems*, capítulo sobre implantação e teste em produção (avaliação online, sombra, A/B, bandits, canary) — https://huyenchip.com/books/ — embasa: escopo do livro (página oficial aberta); o conteúdo do capítulo é corroborado pelo artigo do mesmo autor abaixo (não aberto o texto do livro: citado por conhecimento consolidado).
- Chip Huyen, *AI Engineering*, capítulos de avaliação e de ciclo de feedback do usuário — https://huyenchip.com/books/ — embasa: escopo do livro (página oficial aberta); sinais explícitos e implícitos e ciclo de feedback corroborados por Yan et al. abaixo (não aberto o texto do livro: citado por conhecimento consolidado).
- Ron Kohavi, Diane Tang, Ya Xu, *Trustworthy Online Controlled Experiments*, capítulos sobre métricas e critério geral de avaliação (OEC), métricas de proteção e verificação de integridade da divisão — https://experimentguide.com/ — embasa: existência e escopo do livro (página oficial aberta); o conteúdo sobre métricas de proteção e verificação da divisão foi visto apenas em resumo de índice de resultado de busca (não aberto o texto do livro: citado por conhecimento consolidado). Esta é a regra com sustentação mais fraca por fonte aberta: confirmar no livro antes de tratar como definitiva.

**Artigos/papers**

- Yuhan Liu, Michael J. Q. Zhang, Eunsol Choi, *User Feedback in Human-LLM Dialogues: A Lens to Understand Users But Noisy as a Learning Signal* — https://arxiv.org/abs/2507.23158 — embasa: feedback implícito em logs de conversa é útil para entender usuários, mas é ruidoso e de ganho limitado como sinal de aprendizado (apenas o resumo foi lido).
- Shreya Shankar et al., *Operationalizing Machine Learning: An Interview Study* — https://arxiv.org/abs/2209.09125 — embasa: produção de ML como ciclo contínuo de coleta e rotulagem, experimentação, avaliação em implantação em múltiplos estágios e monitoramento; velocidade, validação e versionamento como variáveis de sucesso (apenas o resumo foi lido).

**Blogs**

- Hamel Husain, *Your AI Product Needs Evals* — https://hamel.dev/blog/posts/evals/ — embasa: registro de traços como pré-requisito, leitura de dados reais com rótulos binários, conversão de falhas em testes, ciclo de avaliar, depurar e alterar, calibração do avaliador com humanos (precisão e revocação separadas).
- Eugene Yan, Bryan Bischof, Charles Frye, Hamel Husain, Jason Liu, Shreya Shankar, *What We Learned from a Year of Building with LLMs* — https://applied-llms.org/ — embasa: feedback explícito e implícito, revisão diária de amostra, pipeline em sombra, reexecução de entradas registradas, entradas e saídas reais como melhores casos de teste, flywheel.
- Chip Huyen, *Real-time machine learning: challenges and solutions* — https://huyenchip.com/2022/01/02/real-time-machine-learning-challenges-and-solutions.html — embasa: A/B como padrão, bandits como alternativa eficiente em amostras porém com estado e ciclo de feedback curto, risco de laço de feedback que só testa itens populares.
- Tian Pan, *Human Feedback Latency: The 30-Day Gap Killing Your AI Improvement Loop* — https://tianpan.co/blog/2026-04-12-human-feedback-latency-the-30-day-gap-killing-your-ai-improvement-loop — embasa: baixa cobertura e latência do feedback explícito, catálogo de sinais implícitos, sombra seguida de exposição parcial, amostragem estratificada, intervalos de confiança e cálculo de poder. Fonte de opinião de praticante, sem revisão externa; os valores numéricos (fatia de 5 a 10%, cerca de 1% de amostra) devem ser tratados como pontos de partida, não como normas.

**Sites/guias de referência**

- Resultados de busca sobre o livro de Kohavi, Tang e Xu (índice e resumos de capítulos no site da editora) foram consultados apenas como listagem; a página do capítulo não pôde ser aberta (erro do servidor), por isso não é citada como fonte.
