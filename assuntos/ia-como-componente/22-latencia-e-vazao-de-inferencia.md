---
assunto: ia-como-componente
topico: latencia-e-vazao-de-inferencia
resumo: "Como medir, reduzir e trocar latência por vazão em componentes de IA generativa, do lado de quem consome (reestruturar chamadas) e de quem opera (agrupamento, quantização, concorrência)."
quando_ler: "ao definir metas de tempo de resposta de uma função com modelo de linguagem, ao reestruturar um fluxo de várias chamadas lento ou ao dimensionar a concorrência de um serviço de inferência"
relacionados: [ia-como-componente/03-integracao-com-modelos-de-linguagem, ia-como-componente/05-engenharia-de-prompts-e-de-contexto, ia-como-componente/06-escolha-e-adaptacao-de-modelos, ia-como-componente/14-arquiteturas-de-agentes, ia-como-componente/20-fallback-roteamento-e-confiabilidade-de-inferencia, ia-como-componente/21-custo-por-token-e-economia-de-inferencia, ia-como-componente/23-observabilidade-de-aplicacoes-de-ia, ia-como-componente/24-experiencia-de-produto-com-ia, ia-como-componente/27-serving-de-modelos-em-producao]
---
# Latência e vazão de inferência

## Conceitos

**Por que a latência de geração é diferente.** Um modelo de linguagem gera a saída um token por vez, e cada token depende dos anteriores. O tempo de uma chamada não é quase constante como o de uma consulta a banco de dados: cresce com o tamanho da saída e, em menor grau, com o da entrada. Latência de geração é, em primeira aproximação, `fila + processamento do prompt + (n_tokens_saída × tempo_por_token) + rede`.

**Duas fases de uma chamada.**

- *Pré-preenchimento (prefill)*: o modelo processa o prompt inteiro em paralelo. É limitado por computação. Determina o tempo até o primeiro token.
- *Decodificação (decode)*: gera um token por passagem. É limitado principalmente pela largura de banda de memória (os pesos e o cache de chaves e valores precisam ser lidos a cada passo), não por computação. Determina o ritmo da saída.

Essa divisão explica quase todas as técnicas deste tópico: reduzir o prompt e reutilizar prefixos ataca a primeira fase; reduzir tokens de saída, modelo menor, quantização e decodificação especulativa atacam a segunda; agrupar requisições aproveita o fato de que a segunda fase subutiliza a computação.

**Métricas.**

| Métrica | Definição | Quem sente |
|---|---|---|
| Tempo até o primeiro token (TTFT) | do envio da requisição ao primeiro token não vazio; inclui fila, prefill e rede | usuário em interface de fluxo |
| Tempo por token de saída (TPOT) / latência entre tokens (ITL) | média do intervalo entre tokens após o primeiro: `(latência_total − TTFT) / (n_saída − 1)` | velocidade de leitura percebida |
| Latência total (ponta a ponta) | `TTFT + (n_saída − 1) × TPOT` | quem consome a resposta completa (código, outro modelo, lote) |
| Vazão do sistema (tokens/s) | tokens de saída totais ÷ janela de tempo, somando todas as requisições | operador, custo por unidade |
| Vazão por usuário | tokens de saída de uma requisição ÷ sua latência total; tende a `1/TPOT` | usuário |
| Requisições por segundo | requisições concluídas ÷ janela | operador |

Convenções divergem: algumas ferramentas incluem o TTFT na média do TPOT, outras não. Registre a fórmula usada. Meça sempre em percentis (p50, p95, p99), por modelo, tarefa e tipo de requisição, nunca só a média.

**Latência percebida × latência total.** Resposta em fluxo (streaming) reduz o tempo até algo aparecer, não o tempo até terminar. Só é benefício quando um humano lê o resultado parcial. Se o consumidor é código que precisa da resposta completa (validação de formato estruturado, chamada de ferramenta), a métrica que importa é a total.

**Vazão × latência.** Atender mais requisições por segundo por acelerador exige juntá-las em lotes maiores. Lotes maiores aumentam o tempo de cada requisição individual. Elevar a concorrência sobe a vazão até saturar; depois disso a latência cresce sem ganho de vazão. O ponto de operação correto fica na borda da meta de latência (SLO), não no máximo de vazão.

**Latência de cauda.** Num fluxo com várias chamadas em sequência ou em paralelo, o tempo total é dominado pelos piores casos. Se uma requisição precisa esperar N respostas independentes, a probabilidade de pegar ao menos uma lenta cresce rapidamente com N (um serviço com 1% de respostas lentas, consultado em 100 pontos em paralelo, tem ~63% das requisições afetadas). Isso vale para fan-out de chamadas a modelos e para agentes com muitos passos. Orçamento de latência e análise geral de cauda estão em [escalabilidade-e-performance](../escalabilidade-e-performance/).

## Regras

**Medição**

1. **DEVE** medir TTFT, TPOT e latência total separadamente, em p50 e p95 (p99 quando houver SLO), por modelo, tarefa e tamanho de entrada/saída. Porque: otimizações diferentes atacam fases diferentes; a média esconde a cauda.
2. **DEVE** registrar tokens de entrada, tokens de saída, tokens em cache e (quando existir) tokens de raciocínio em cada chamada. Porque: sem isso não se explica a latência observada nem se confirma que uma otimização funcionou. Ver [observabilidade-de-aplicacoes-de-ia](./23-observabilidade-de-aplicacoes-de-ia.md).
3. **DEVE** medir antes de otimizar e comparar com a mesma carga e a mesma distribuição de tamanhos. Porque: o ganho de várias técnicas depende fortemente do perfil de carga.
4. **DEVERIA** definir a meta por tipo de interação: TTFT para interativo em fluxo, latência total para consumo por máquina, vazão para processamento em lote. Porque: a mesma técnica pode melhorar uma métrica e piorar outra.

**Consumo (quem chama o modelo)**

5. **DEVE** limitar a saída ao necessário: pedir formato curto, só os campos que o sistema usa, e definir um teto de tokens de saída. Porque: a latência cresce de forma aproximadamente linear com os tokens gerados, e eles são o maior componente controlável.
6. **DEVE** calcular em código o que já é conhecido (identificadores, valores copiados da entrada, campos derivados) em vez de pedir ao modelo para gerá-los. Porque: cada token evitado é tempo evitado.
7. **DEVE** executar em paralelo chamadas sem dependência de dados entre si, com limite de concorrência e tratamento de falha parcial. Porque: a latência do conjunto passa a ser a da mais lenta, não a soma.
8. **DEVERIA** fundir etapas sequenciais curtas em uma só chamada quando uma única chamada tem a informação necessária (por exemplo, reescrever a pergunta e decidir se há busca). Porque: cada chamada adiciona rede, fila e prefill.
9. **DEVERIA** usar o modelo menor e mais rápido, e o menor esforço de raciocínio, que ainda atinjam a meta de qualidade em cada etapa, validados em avaliação própria da etapa. Porque: etapas de classificação, extração e roteamento raramente exigem o modelo maior, e o raciocínio adia o primeiro token visível. Ver [escolha-e-adaptacao-de-modelos](./06-escolha-e-adaptacao-de-modelos.md).
10. **DEVERIA** estruturar o prompt com a parte estável (instruções, exemplos, definições de ferramentas) no início e a variável no fim, e manter o prefixo idêntico entre chamadas. Porque: provedores e servidores reutilizam o processamento de prefixos repetidos, reduzindo TTFT e custo. Ver [engenharia-de-prompts-e-de-contexto](./05-engenharia-de-prompts-e-de-contexto.md).
11. **DEVERIA** remover contexto irrelevante e marcação desnecessária da entrada. Porque: prefill cresce com a entrada.
12. **DEVE** usar resposta em fluxo quando um humano lê a saída, e exibir progresso real em tarefas longas. Porque: reduz espera percebida sem custo de qualidade. Detalhes de interface em [experiencia-de-produto-com-ia](./24-experiencia-de-produto-com-ia.md).
13. **DEVE**, ao combinar fluxo com moderação ou validação da saída, acumular texto suficiente para verificar antes de exibir. Porque: exibir conteúdo que depois é reprovado é pior que um pequeno atraso.
14. **EVITAR** usar modelo quando a resposta já existe em dado, regra, modelo de texto ou API. Porque: a chamada mais rápida é a que não acontece.
15. **EVITAR** execução especulativa de chamadas com efeito colateral (escrita, pagamento, envio). **DEVE** restringir a especulação a leituras idempotentes e medir o custo da aposta errada. Porque: descartar uma leitura custa tokens; descartar uma escrita custa dano.
16. **DEVERIA** colocar prazo por chamada e total por fluxo, com cancelamento das chamadas pendentes quando o resultado deixa de ser necessário. Em chamada com fluxo, use três prazos, derivados do TTFT e do TPOT medidos: primeiro token, ociosidade e total ([20](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md), regra 24). Porque: chamadas penduradas consomem concorrência e inflam a cauda.

**Operação (quem serve o modelo)**

17. **DEVE** usar agrupamento contínuo (a cada iteração de geração, entra requisição nova no lugar da que terminou) em vez de lote estático para geração de texto. Porque: sequências terminam em momentos distintos; lote estático deixa o acelerador ocioso esperando a mais longa.
18. **DEVE** controlar a memória do cache de chaves e valores (alocação em blocos, compartilhamento de prefixos) e não reservar o comprimento máximo por requisição. Porque: o tamanho do lote possível é limitado por essa memória, e desperdício dela limita diretamente a vazão.
19. **DEVE** fixar a concorrência por réplica a partir de uma varredura de carga (por exemplo, 1, 2, 4, … 128 requisições simultâneas), escolhendo o maior valor que respeita o SLO de latência de cauda. Porque: o máximo de vazão quase sempre viola a latência.
20. **DEVERIA** escalar réplicas por métrica de fila ou de ocupação, não por CPU. Porque: o gargalo é memória e acelerador, e a latência explode com a saturação.
21. **DEVERIA** avaliar a quantização com o conjunto de avaliação da própria tarefa antes de adotar, comparando contra o modelo de precisão original. Porque: o custo em qualidade varia por modelo, tarefa e esquema, e médias de benchmark geral não o garantem. Ver [avaliacao-de-sistemas-de-ia](./08-avaliacao-de-sistemas-de-ia.md).
22. **DEVERIA** considerar decodificação especulativa quando o modelo grande é inevitável e a carga é de baixa concorrência. Porque: reduz TPOT sem alterar a distribuição de saída; o ganho encolhe quando o lote já satura o acelerador.
23. **DEVERIA** considerar separar prefill e decode em grupos de máquinas distintos apenas quando o volume justificar. Porque: as fases têm perfis de recurso opostos, mas a separação adiciona transferência de cache e complexidade.
24. **EVITAR** otimizar só vazão ou só latência. Porque: otimizar só latência eleva o custo por token; só vazão degrada a experiência. Trabalhe com a fronteira entre as duas.
25. **DEVERIA** usar chamada de processamento em lote assíncrono (com prazo de horas) para cargas sem usuário esperando. Porque: libera o caminho interativo e normalmente é mais barato. Custos em [custo-por-token-e-economia-de-inferencia](./21-custo-por-token-e-economia-de-inferencia.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Humano lê a saída e a latência total é alta | resposta em fluxo; foque em TTFT | otimize latência total (saída menor, modelo menor, paralelismo) |
| Consumidor é código que precisa da saída completa | reduza tokens de saída e use modelo menor; fluxo não ajuda | — |
| Latência dominada por tokens de saída | encurtar saída, pedir só campos necessários, calcular em código | se dominada por entrada: cortar contexto, reaproveitar prefixo |
| TTFT alto com prompt longo | prefixo estável no início, reaproveitamento de prefixo, cortar contexto | se TTFT é fila: mais réplicas ou limite de admissão |
| Fluxo com etapas independentes | paralelizar com limite e timeout | se há dependência de dados, tentar fundir em uma chamada |
| Etapa simples (classificar, extrair, rotear) | modelo menor, validado por avaliação | manter modelo maior só onde a avaliação mostrar perda |
| Fluxo de agente com muitas chamadas curtas | reduzir passos, fundir, manter conexão/estado entre turnos, paralelizar ferramentas | aceitar custo e informar progresso |
| Resposta determinável sem modelo | código, regra ou dado | usar modelo |
| Leitura especulativa barata e provável | disparar em paralelo, descartar se errada | aguardar a decisão |
| Ação com efeito colateral | nunca especular; aguardar verificação | — |
| Carga baixa/interativa, modelo grande | decodificação especulativa, modelo rápido | lote maior e concorrência mais alta |
| Carga alta, foco em vazão | agrupamento contínuo, lote maior, quantização | manter lotes menores para proteger o p99 |
| Memória do acelerador limita o lote | quantizar pesos e/ou cache; alocação em blocos | mais aceleradores |
| Precisa de menos memória e a perda de qualidade é aceitável pela avaliação | quantização de 8 bits em ponto flutuante primeiro (mais segura), depois inteiros de 8 ou 4 bits só de pesos | manter precisão original |
| Carga sem usuário esperando | lote assíncrono com prazo | caminho interativo |
| Latência de cauda de chamadas paralelas domina | chamada redundante (hedge) com atraso, cancelando a outra, só em leituras | reduzir fan-out |

> Nota (posição minoritária): parte da literatura recomenda combinar quantização agressiva (4 bits) em todo caso de custo. Estudos amplos mostram que 8 bits em ponto flutuante é praticamente sem perda e que 4 bits só em pesos é competitivo, mas com degradação dependente de modelo e tarefa; a posição dominante é validar por tarefa. Outra posição minoritária diz que o agrupamento deve ser por janela de tempo fixa (agrupamento dinâmico por tempo) para limitar a espera; para geração de texto, a posição dominante é o agrupamento contínuo por iteração, e a janela de tempo continua adequada a modelos de passada única (classificação, vetores).

## Checklist

**Ao planejar**

- [ ] Definiu qual métrica importa por interação (TTFT, TPOT, total, vazão) e o SLO em percentil.
- [ ] Estimou tokens de entrada e saída por etapa e o teto de saída.
- [ ] Mapeou o grafo de dependências das chamadas: o que é paralelizável, o que pode ser fundido, o que pode virar código.
- [ ] Escolheu o menor modelo por etapa, com critério de avaliação por etapa.
- [ ] Decidiu onde usar fluxo e onde a saída é consumida por código.
- [ ] Definiu timeouts por chamada e por fluxo e política de cancelamento.
- [ ] Planejou varredura de carga para fixar concorrência por réplica.
- [ ] Definiu como avaliar o impacto de quantização ou modelo menor na qualidade.

**Ao revisar**

- [ ] Há métricas separadas de TTFT, TPOT e total, em percentis, com tokens registrados.
- [ ] Prompt tem parte estável no início e prefixo idêntico entre chamadas.
- [ ] Nenhum campo conhecido é gerado pelo modelo.
- [ ] Chamadas independentes rodam em paralelo com limite de concorrência.
- [ ] Nenhuma especulação envolve efeito colateral.
- [ ] Saída tem teto de tokens e o tratamento de resposta truncada está definido.
- [ ] Concorrência por réplica sustenta o SLO no p95/p99, não só na média.
- [ ] Mudança de quantização ou de modelo passou pela avaliação da tarefa.
- [ ] Fila, ocupação do cache e tamanho de lote são observáveis.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Só a latência média é monitorada | Percentis por tarefa; separar TTFT e TPOT |
| Fluxo ligado em tudo, mas o consumidor é código | Reduzir tokens e modelo; fluxo não reduz latência total |
| Cinco chamadas em sequência onde duas bastariam | Fundir etapas; paralelizar as independentes |
| Modelo gera de volta texto que veio na entrada | Referenciar por posição/identificador e montar em código |
| Saída longa com justificativas que ninguém lê | Pedir formato curto; justificar só quando auditável |
| Prompt muda no início a cada requisição (data, identificador) | Mover o variável para o fim; prefixo estável |
| Modelo maior em todas as etapas "por segurança" | Avaliar por etapa e rebaixar onde não há perda |
| Lote estático ou tamanho fixo no serviço de geração | Agrupamento contínuo |
| Concorrência no máximo de vazão e p99 estourado | Varredura de carga; fixar na borda do SLO |
| Escala por CPU em serviço limitado por acelerador | Escalar por fila/ocupação |
| Quantização adotada por benchmark genérico | Reavaliar na tarefa; comparar com precisão original |
| Chamadas redundantes (hedge) sem cancelamento ou em escrita | Hedge com atraso, cancelamento e apenas em leituras |
| Timeout ausente; chamadas presas ocupam concorrência | Prazo por chamada e total; cancelar pendentes |
| Otimização aplicada sem baseline | Reverter e medir antes/depois com a mesma carga |
| Moderação da saída desligada para ganhar tempo de fluxo | Acumular janela mínima; verificar antes de exibir |

## Exemplo agnóstico

Fluxo de atendimento: entender a pergunta, consultar pedido, consultar política, responder.

```
# Antes: 4 chamadas sequenciais, modelo grande, saída livre
r1 = modelo_grande("reescreva a pergunta")             # 1,2 s
r2 = modelo_grande("decida se precisa de busca", r1)   # 1,5 s
r3 = busca_pedido(r1) ; r4 = busca_politica(r1)        # sequencial: 0,4 s + 0,5 s
resposta = modelo_grande(contexto_completo)            # 4,0 s, 400 tokens de saída
# total ≈ 7,6 s, TTFT ≈ 7,6 s

# Depois
etapa1 = modelo_pequeno(                               # fundiu r1+r2, saída curta
    prompt = PREFIXO_ESTAVEL + pergunta,
    saida  = {"consulta": texto, "precisa_busca": bool},
    max_tokens = 60)                                   # 0,4 s
pedido = politica = nulo
if etapa1.precisa_busca:
    (pedido, politica) = paralelo(                     # leituras independentes
        busca_pedido(etapa1.consulta, timeout=1s),
        busca_politica(etapa1.consulta, timeout=1s))   # 0,5 s = max das duas
status = pedido.status se pedido != nulo senao "não consultado"   # veio de dado, não do modelo
stream = modelo_grande(                                # prefixo estável: prefill reaproveitado
    prompt = PREFIXO_ESTAVEL + contexto_enxuto(pedido, politica),
    max_tokens = 200)
exibir_em_fluxo(stream)                                # TTFT ≈ 0,4 + 0,5 + 0,3 = 1,2 s
if stream.motivo_de_termino == LIMITE:                 # truncada: não apresentar como completa
    marcar_incompleta(); oferecer_continuacao()
# total ≈ 0,4 + 0,5 + 2,0 = 2,9 s

# Operação do serviço de geração (pseudocódigo de política)
para concorrencia em [1, 2, 4, 8, 16, 32, 64, 128]:
    medir(vazao_tokens_s, ttft_p95, tpot_p95, total_p95)
escolher maior concorrencia tal que total_p95 <= SLO
# se o ganho de vazão entre 64 e 128 for pequeno e o p99 dobrar, fixar 64
```

O ganho vem de: menos chamadas, saída menor, modelo menor nas etapas simples, paralelismo, prefixo estável e fluxo na resposta final. A geração final caiu de 4,0 s para 2,0 s principalmente porque o formato pedido é mais curto (até 200 tokens, contra 400): confirme na avaliação que a resposta curta atende e meça a taxa de truncamento. Nenhuma troca quebra o determinismo de campos que podem vir de dado. Reavalie a qualidade da etapa com modelo menor antes de promover.

## Referências

**Livros**

- Chip Huyen, *AI Engineering*, cap. 9 (Inference Optimization) — https://huyenchip.com/books/ (página oficial aberta; texto do capítulo não aberto: citado por conhecimento consolidado; as regras sobre TTFT, TPOT, prefill/decode, agrupamento e quantização foram confirmadas pelas fontes abertas abaixo) — embasa: distinção TTFT/TPOT, prefill × decode, agrupamento estático/dinâmico/contínuo, cuidado com qualidade em otimizações.

**Artigos/papers**

- Kwon et al., *Efficient Memory Management for Large Language Model Serving with PagedAttention* — https://arxiv.org/abs/2309.06180 — embasa: gestão do cache de chaves e valores em blocos, ganho de vazão de 2 a 4 vezes com a mesma latência.
- Crankshaw et al., *Clipper: A Low-Latency Online Prediction Serving System* — https://arxiv.org/abs/1612.03079 — embasa: agrupamento e cache para reduzir latência e aumentar vazão sem mudar o framework do modelo.
- Dean, Barroso, *The Tail at Scale*, CACM 56(2), 2013 — https://www.barroso.org/publications/TheTailAtScale.pdf (e resumo em https://research.google/pubs/the-tail-at-scale/) — embasa: amplificação da cauda por fan-out, requisições redundantes (hedged) com atraso e cancelamento, tied requests, respostas suficientemente boas.
- Leviathan, Kalman, Matias, *Fast Inference from Transformers via Speculative Decoding* — https://arxiv.org/abs/2211.17192 — embasa: modelo rascunho com verificação paralela, mesma distribuição de saída, ganho de 2x a 3x.
- Kurtic et al., *"Give Me BF16 or Give Me Death"? Accuracy-Performance Trade-Offs in LLM Quantization* — https://arxiv.org/abs/2411.02355 — embasa: custo em qualidade de quantizar (8 bits em ponto flutuante praticamente sem perda; 8 bits inteiro com 1 a 3% de degradação; 4 bits só de pesos competitivo) e adequação por cenário.

**Blogs**

- Yan, Bischof, Frye, Husain, Liu, Shankar, *What We Learned from a Year of Building with LLMs* — https://applied-llms.org/ — embasa: latência depende mais do tamanho da saída; modelos menores para etapas simples; cache elimina latência de geração.
- Anyscale, *How continuous batching enables 23x throughput in LLM inference* — https://www.anyscale.com/blog/continuous-batching-llm-inference — embasa: lote estático × contínuo, prefill × decode, comportamento de latência sob carga baixa e alta.
- DigitalOcean, *LLM inference benchmarking* — https://www.digitalocean.com/blog/llm-inference-benchmarking — embasa: TTFT, TPOT, ITL, varredura de concorrência, fronteira latência × vazão, ponto de operação na borda do SLA.

**Sites/guias de referência**

- Guia de otimização de latência de um provedor de modelos — https://developers.openai.com/api/docs/guides/latency-optimization — embasa: princípios (processar mais rápido, gerar menos tokens, menos entrada, menos requisições, paralelizar, fluxo, não usar modelo por padrão), prefixo estável, medir TTFT e total em p50/p95.
- Documentação de métricas de benchmarking de LLM — https://docs.nvidia.com/nim/benchmarking/llm/latest/metrics.html — embasa: definições e fórmulas de TTFT, ITL/TPOT, latência total, vazão por sistema e por usuário.
- Guia de otimização de inferência de uma biblioteca de modelos — https://huggingface.co/docs/transformers/main/en/llm_optims — embasa: cache de chaves e valores, decodificação especulativa, atenção eficiente, quantização (memória × latência), agrupamento contínuo.
