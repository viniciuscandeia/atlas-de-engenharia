---
assunto: ia-como-componente
topico: escolha-e-adaptacao-de-modelos
resumo: "Como escolher modelo e grau de adaptação por tarefa: filtros duros, avaliação própria, escada prompt → exemplos → recuperação → ajuste fino → destilação, API versus operação interna, e como manter a troca de modelo barata."
quando_ler: "ao selecionar um modelo para uma funcionalidade nova, ao decidir entre prompt, recuperação e ajuste fino, ao decidir entre API de terceiros e modelo próprio, ou ao avaliar o risco de dependência de fornecedor"
relacionados: [ia-como-componente/03-integracao-com-modelos-de-linguagem, ia-como-componente/05-engenharia-de-prompts-e-de-contexto, ia-como-componente/07-versionamento-de-prompts-e-modelos, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/12-geracao-aumentada-por-recuperacao, ia-como-componente/20-fallback-roteamento-e-confiabilidade-de-inferencia, ia-como-componente/21-custo-por-token-e-economia-de-inferencia, ia-como-componente/27-serving-de-modelos-em-producao, ia-como-componente/25-privacidade-e-governanca-de-dados-em-ia]
---
# Escolha e adaptação de modelos

## Conceitos

**Escolha de modelo** é selecionar, entre candidatos disponíveis, o que atende a uma tarefa específica dentro de restrições de qualidade, latência, custo, contexto, licença e residência de dados. **Adaptação** é o conjunto de técnicas para aproximar um modelo geral da tarefa. As técnicas formam uma **escada de adaptação**, ordenada do mais barato e reversível ao mais caro e rígido:

| Degrau | O que muda | O que custa | O que resolve |
|---|---|---|---|
| 1. Prompt (instruções) | Entrada do modelo | Minutos; sem dados de treino | Formato, tom, regras simples, decomposição da tarefa |
| 2. Exemplos no prompt (poucos exemplos) | Entrada do modelo | Curadoria de poucos exemplos; tokens extras por chamada | Padrão de saída difícil de descrever em texto |
| 3. Recuperação (contexto externo) | Conhecimento fornecido por chamada | Índice, pipeline de recuperação, latência e tokens extras | Fatos privados, volumosos ou que mudam; rastreabilidade da fonte |
| 4. Ajuste fino | Pesos do modelo | Dados rotulados de qualidade, treino, avaliação, nova versão a cada mudança de base | Comportamento, estilo, sintaxe, regras que o prompt não fixa; modelo menor com qualidade equivalente |
| 5. Destilação | Pesos de um modelo pequeno, treinado a partir das saídas de um grande | Geração e filtragem de dados sintéticos, treino, avaliação | Reduzir custo e latência em tarefa estável e de alto volume |

**Modelo de memória.** Recuperação altera o que o modelo *vê* (memória não paramétrica, atualizável e removível editando o índice). Ajuste fino altera o que o modelo *é* (memória paramétrica, só muda com novo treino). Daí a regra prática dominante: ajuste fino para **comportamento** (forma, estilo, regras); recuperação para **conhecimento** (fatos, atualidade, proveniência).

**Ajuste fino eficiente em parâmetros.** Técnicas que congelam os pesos base e treinam matrizes pequenas adicionais (adaptadores de baixo posto) reduzem de forma drástica parâmetros treináveis e memória de treino, sem latência adicional na inferência quando mescladas, com qualidade próxima ou igual ao ajuste completo nos casos reportados. Isso torna o ajuste fino viável com poucos recursos e permite manter um modelo base compartilhado com um adaptador pequeno por tarefa. Ainda assim, o custo dominante é produzir dados de qualidade, não a computação.

**Destilação.** Um modelo grande (ou conjunto de modelos) ensina um modelo pequeno, mais barato de servir. Na forma clássica o aluno aprende das probabilidades do professor; em sistemas com modelos de linguagem, é comum o professor gerar exemplos que servem de dados de ajuste fino do aluno. Motivação original: o conjunto é caro demais para servir a muitos usuários.

**Critérios de seleção.** Separam-se em dois grupos:

- **Duros (eliminatórios):** modo de implantação permitido (nuvem de terceiro, nuvem própria, local), privacidade e residência de dados, licença e restrições de uso, janela de contexto mínima, limites de recursos, suporte a modalidades e a saída estruturada necessárias.
- **Graduais (comparáveis):** qualidade **na sua tarefa e nos seus dados**, latência (primeiro token e total), custo por unidade de trabalho, vazão, robustez a variações de entrada, estabilidade entre versões.

**Rankings públicos** servem só para montar a lista curta: pontuações dependem de detalhes de prompt e implementação, medem tarefas genéricas e podem estar contaminadas por dados de treino. A decisão vem de avaliação própria.

**Dependência de fornecedor** é o custo de sair: acoplamento a formatos de requisição, a recursos exclusivos, a comportamento específico de um modelo (prompts calibrados para ele), a dados de ajuste fino ligados a uma base proprietária, e a preço e disponibilidade fora do seu controle.

## Regras

1. **DEVE** construir avaliação própria da tarefa antes de escolher modelo ou técnica de adaptação. Porque: sem medida, nenhuma comparação entre modelos ou degraus da escada é defensável. Detalhes em [avaliação de sistemas de IA](./08-avaliacao-de-sistemas-de-ia.md).
2. **DEVE** aplicar filtros duros (implantação, privacidade, licença, contexto, residência de dados) antes de qualquer comparação de qualidade. Porque: um modelo excelente que não pode legalmente ou tecnicamente ser usado é desperdício de avaliação.
3. **DEVE** usar rankings públicos apenas para formar a lista curta de candidatos, nunca como decisão final. Porque: medem tarefa genérica, são sensíveis a detalhes de implementação e podem estar contaminados.
4. **DEVE** subir a escada de adaptação um degrau por vez, parando no primeiro que atinge a meta medida. Porque: cada degrau acima custa mais e prende mais.
5. **DEVE** começar por um baseline simples (regra, modelo clássico, modelo menor, solução existente) e exigir que a opção sofisticada o supere por margem que justifique o custo. Porque: a solução mais simples que resolve o problema vence; escolher o "estado da arte" sem medir é a armadilha comum.
6. **DEVE** usar recuperação, não ajuste fino, para injetar conhecimento factual mutável, volumoso ou que exija citação de fonte. Porque: fatos nos pesos não se atualizam nem se removem sem novo treino e não têm proveniência.
7. **DEVE** usar ajuste fino quando o defeito é de comportamento (formato, estilo, sintaxe, regra) que testes mostram que prompt e exemplos não corrigem de forma estável. Porque: é o único degrau que muda o comportamento base.
8. **DEVE** comparar os candidatos com o mesmo esforço de otimização de prompt e configuração. Porque: entusiasmo por um candidato enviesa o resultado.
9. **DEVE** medir custo como custo total de propriedade: chamadas ou computação, engenharia, manutenção, atraso de entrega e risco (segurança, confiabilidade, dependência). Porque: o preço por token é uma fração da conta; operar internamente tem custos ocultos.
10. **DEVE** isolar o modelo atrás de uma camada própria de acesso (interface única, formato interno de mensagens, configuração de modelo externa ao código). Porque: reduz a troca de modelo ou fornecedor a mudança de configuração e reavaliação. Ver [integração com modelos de linguagem](./03-integracao-com-modelos-de-linguagem.md).
11. **DEVE** manter o conjunto de avaliação e os dados de ajuste fino como ativos próprios, independentes do modelo. Porque: são o que torna a troca barata; sem eles cada migração recomeça do zero.
12. **DEVE** avaliar por fatias (segmentos críticos de entrada) e não só pela média. Porque: um modelo com média melhor pode ser pior num grupo que importa.
13. **DEVERIA** considerar modelo menor ajustado ou destilado quando a tarefa é estreita, estável e de alto volume. Porque: custo e latência caem, e a qualidade na tarefa estreita pode igualar a do modelo grande.
14. **DEVERIA** preferir ajuste fino eficiente em parâmetros antes do ajuste completo, partindo de base menor. Porque: custa menos, itera mais rápido e permite um adaptador por tarefa sobre a mesma base.
15. **DEVERIA** gerar dados de ajuste fino a partir de traços reais de produção revisados, complementados por dados sintéticos filtrados por verificações automáticas e revisão humana. Porque: dados curados são o gargalo; um sistema de avaliação maduro também gera dados.
16. **DEVERIA** reavaliar a escolha periodicamente e a cada versão nova de modelo. Porque: preço, qualidade e disponibilidade mudam rápido; modelos abertos e pequenos têm reduzido a distância para os maiores. Ver [versionamento de prompts e modelos](./07-versionamento-de-prompts-e-modelos.md).
17. **DEVERIA** registrar a decisão (candidatos, critérios, resultados, o que faria reverter) como registro de decisão. Porque: permite reabrir a escolha com fatos. Ver [decisões e documentação](../decisoes-e-documentacao/).
18. **EVITAR** ajustar fino para "ensinar fatos". Porque: induz alucinação confiante, não atualiza e não cita fonte.
19. **EVITAR** ajuste fino sem dados suficientes, sem avaliação anterior e sem teste de regressão em outras tarefas. Porque: o ganho numa tarefa pode degradar outras (custo de alinhamento).
20. **EVITAR** depender de recurso exclusivo de um fornecedor no caminho crítico sem camada de adaptação e plano de saída. Porque: transforma preço e disponibilidade do fornecedor em risco do seu produto.
21. **EVITAR** cache semântico de respostas sem medir a taxa de acerto e o risco de colisão entre consultas parecidas com respostas diferentes. Porque: devolve resposta errada com aparência de correta; o valor depende de tráfego concentrado.
22. **DEVERIA** avaliar o esforço de raciocínio como alavanca por tarefa, junto com a escolha do modelo, e fixar o menor nível que atinge a meta. Porque: o mesmo modelo com mais raciocínio pode dispensar um modelo maior, mas multiplica tokens de saída e latência.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há restrição legal ou contratual sobre onde os dados trafegam | Filtrar para implantação em ambiente próprio ou contratar nuvem com garantias de residência e sem retenção/treino sobre seus dados | Seguir a avaliação com todos os candidatos |
| Tarefa nova, sem medida de qualidade | Montar conjunto de avaliação com casos reais antes de comparar | Comparar candidatos nesse conjunto |
| O modelo erra por não saber o fato (dado privado, recente, volumoso) | Recuperação com fonte citável ([RAG](./12-geracao-aumentada-por-recuperacao.md)) | Ver linha seguinte |
| O modelo sabe o fato mas erra a forma, o estilo ou a regra | Instruções melhores, depois exemplos, depois ajuste fino | Revisar a especificação da tarefa |
| Prompt e exemplos atingem a meta com margem | Parar aí; investir em avaliação e monitoramento | Subir um degrau |
| Casos de falha consistentes resistem a prompt e exemplos, e há dados de qualidade | Ajuste fino eficiente em parâmetros sobre base menor | Reconsiderar modelo base maior ou reformular a tarefa |
| Tarefa estreita, estável, alto volume, custo ou latência acima da meta com o modelo grande | Destilar ou ajustar modelo pequeno com dados gerados pelo grande e validados | Manter modelo grande com cache de prefixo e roteamento ([roteamento](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md)) |
| Tarefas diversas, cobertura aberta, volume baixo ou médio | Modelo geral por API | Avaliar modelo próprio só se houver restrição dura |
| Volume alto e estável, equipe com competência de operação, ou restrição dura de dados/latência | Avaliar operação interna com custo total comparado ([serving](./27-serving-de-modelos-em-producao.md)) | Manter API e revisar o ponto de virada a cada trimestre |
| Dados sensíveis que não podem sair, sem equipe para operar | Contratar implantação isolada do fornecedor ou modelo aberto gerenciado | Operar internamente com o custo de equipe orçado |
| Modelo com raciocínio ajustável erra tarefas de vários passos | Comparar níveis de esforço, em qualidade, custo e latência, antes de trocar de modelo | Escolher modelo pela tarefa sem raciocínio |
| Consultas com dificuldade muito variável | Roteador que envia as simples a modelo barato e as difíceis a modelo forte | Modelo único |
| Um fornecedor é ponto único de falha ou de preço | Camada de acesso única, segundo fornecedor testado na avaliação, fallback | Aceitar o risco com plano de saída documentado |
| Meta de custo exige reduzir tokens | Prompt mais curto, cache de prefixo, modelo menor ([custo por token](./21-custo-por-token-e-economia-de-inferencia.md)) | Revisar o desenho da funcionalidade |

> Nota (posição minoritária): parte dos praticantes recomenda começar já pelo modelo mais forte disponível para estabelecer o teto de qualidade e só depois descer em custo. A posição dominante nas fontes é filtrar por restrições duras e baseline simples primeiro. As duas convergem em um ponto: o teto medido do modelo mais forte é útil como referência e como gerador de dados para destilação.

> Nota (posição minoritária): há quem trate recuperação e ajuste fino como alternativas excludentes. A posição dominante é que são complementares (comportamento no ajuste fino, conhecimento na recuperação) e frequentemente combinados.

### Operar internamente versus consumir por API

| Dimensão | API de terceiro | Operação interna |
|---|---|---|
| Início | Rápido, sem infraestrutura | Lento: capacidade, serving, observabilidade |
| Qualidade de ponta | Normalmente acesso aos modelos mais capazes | Modelos abertos; a diferença vem diminuindo, mas varia por tarefa |
| Dados | Saem do seu ambiente; exige contrato, retenção e residência | Ficam dentro; você assume todas as proteções de entrada e saída |
| Custo | Variável por uso; previsível só com volume estável; preço pode mudar | Fixo de capacidade mais equipe; compensa com volume alto e uso constante |
| Controle e personalização | Limitado ao que o fornecedor expõe | Total: pesos, adaptadores, parâmetros de inferência |
| Estabilidade de versão | Fornecedor pode descontinuar ou alterar o modelo | Você congela a versão pelo tempo que quiser |
| Limites de taxa e disponibilidade | Dependem do fornecedor | Dependem da sua capacidade |
| Atualizações | Melhorias chegam sem esforço (e mudanças de comportamento também) | Você incorpora cada melhoria |
| Latência | Rede e fila compartilhada | Controlável (proximidade, lote, otimização), com trabalho |
| Risco principal | Dependência e privacidade | Custo oculto, competência e subutilização |

### Modelo pequeno especializado versus modelo geral maior

Um modelo pequeno especializado supera ou iguala um geral maior quando **todas** as condições valem: tarefa estreita e bem definida; dados de qualidade e conjunto de avaliação disponíveis; entradas dentro de distribuição conhecida; volume suficiente para amortizar treino e manutenção; e tolerância a falhar mais fora do domínio. O modelo geral continua melhor quando a tarefa é aberta, muda com frequência, exige raciocínio amplo ou conhecimento do mundo, ou o volume é baixo. Combinação comum: modelo pequeno na maior parte do tráfego, com escalada ao modelo forte quando a confiança é baixa.

## Checklist

**Ao planejar**

- [ ] Tarefa descrita em termos mensuráveis (entrada, saída esperada, critério de aceite).
- [ ] Conjunto de avaliação próprio com casos reais, incluindo casos difíceis e fatias críticas.
- [ ] Filtros duros listados: implantação, privacidade, residência de dados, licença, contexto, modalidades, saída estruturada.
- [ ] Baseline simples definido (regra, modelo clássico ou menor).
- [ ] Lista curta de candidatos (de rankings públicos e fontes próprias), incluindo ao menos um de fornecedor ou família distinta.
- [ ] Metas numéricas de qualidade, latência (primeiro token e total), custo por unidade de trabalho e vazão.
- [ ] Custo total de propriedade estimado para API e operação interna, com volume projetado.
- [ ] Plano de subida na escada: degrau atual, critério para subir, dados necessários.
- [ ] Camada de acesso ao modelo e configuração externa definidas.
- [ ] Plano de saída do fornecedor: o que muda, quanto custa, quanto tempo.
- [ ] Responsável e frequência da reavaliação.

**Ao revisar**

- [ ] Decisão apoiada em avaliação própria, não só em ranking público.
- [ ] Candidatos receberam o mesmo esforço de otimização.
- [ ] Resultados por fatia, não só média.
- [ ] Ajuste fino justificado por falha medida que prompt, exemplos e recuperação não resolveram.
- [ ] Conhecimento factual vem de recuperação, não de ajuste fino.
- [ ] Regressão testada em tarefas vizinhas após ajuste fino.
- [ ] Dados de ajuste fino com origem, licença e tratamento de dados pessoais verificados ([privacidade](./25-privacidade-e-governanca-de-dados-em-ia.md)).
- [ ] Nenhum recurso exclusivo de fornecedor no caminho crítico sem adaptador.
- [ ] Trocar de modelo exige apenas configuração e rodar a avaliação (testado, não presumido).
- [ ] Decisão registrada com condições de reversão.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Modelo escolhido por posição em ranking público | Avaliar finalistas no conjunto próprio e decidir por ele |
| Equipe discute modelo sem nenhum conjunto de casos | Montar avaliação primeiro; discussão sem medida é opinião |
| Ajuste fino como primeira resposta a qualquer erro | Voltar à escada: prompt, exemplos, recuperação, depois ajuste fino |
| Ajuste fino para "ensinar" documentos da empresa | Recuperação sobre os documentos |
| Prompts calibrados com truques de um modelo específico espalhados pelo código | Centralizar prompts por modelo em configuração versionada |
| Nome do modelo ou do fornecedor escrito no código de negócio | Camada de acesso com alias lógico por tarefa |
| Troca de modelo estimada em semanas porque ninguém sabe o que quebra | Avaliação automatizada reexecutável; troca como experimento rotineiro |
| Dados de ajuste fino guardados só dentro do serviço do fornecedor | Manter cópia própria, versionada e independente do fornecedor |
| Operação interna adotada "para economizar" sem contar equipe e ociosidade | Comparar custo total com o volume real; manter API se o uso é baixo ou irregular |
| Modelo grande para classificação simples e estável | Testar modelo pequeno ajustado ou modelo clássico contra o baseline |
| Média alta mascara falha num segmento de usuários | Avaliar por fatias e fixar metas por fatia |
| Ajuste fino degrada outras funcionalidades que compartilham o modelo | Teste de regressão multitarefa; adaptador separado por tarefa |
| Dependência de um único fornecedor sem fallback | Segundo candidato qualificado na avaliação e roteamento de contingência |
| Cache semântico devolve resposta de outra pergunta | Chaves restritas, medição de acerto, ou cache apenas de prefixo e de entradas exatas |
| Escolha feita uma vez e nunca revista | Reavaliação periódica e a cada versão nova |

## Exemplo agnóstico

Seleção e adaptação para uma tarefa de classificação de solicitações com justificativa, em pseudocódigo neutro.

```
# 1. Ativos próprios (independentes de modelo)
conjunto_avaliacao = carregar("casos_reais_rotulados")      # com fatias: idioma, canal, tipo_cliente
metricas = {acuracia_por_fatia, latencia_p95, custo_por_1000_chamadas}
metas   = {acuracia_min: 0.92, acuracia_min_por_fatia: 0.88,
           latencia_p95_max_ms: 800, custo_max_por_1000: 4.00}

# 2. Filtros duros
candidatos = todos_os_modelos()
candidatos = filtrar(candidatos, dados_podem_sair_do_ambiente == permitido)
candidatos = filtrar(candidatos, licenca_permite_uso_comercial)
candidatos = filtrar(candidatos, contexto_max >= 8000 e saida_estruturada == suportada)
lista_curta = escolher(candidatos, de_ranking_publico + de_familias_distintas, n=4)
lista_curta += [baseline_regras, modelo_classico]

# 3. Escada: parar no primeiro degrau que atinge as metas
para degrau em [prompt, prompt_com_exemplos, prompt_com_recuperacao, ajuste_fino, destilacao]:
    para modelo em lista_curta:
        sistema = montar(modelo, degrau, esforco_de_otimizacao = IGUAL_PARA_TODOS)
        resultado = avaliar(sistema, conjunto_avaliacao, metricas)   # por fatia
        registrar(resultado)
    vencedor = melhor_que_atende(metas, resultados_do_degrau)
    se vencedor existe:
        parar

# 4. Decisão sobre implantação
tco_api     = custo_chamadas(volume) + engenharia_integracao + risco_dependencia
tco_interno = capacidade_ociosa + equipe_operacao + manutencao + atualizacoes
se restricao_dura_de_dados ou tco_interno < tco_api com margem:
    implantacao = interna
senao:
    implantacao = api

# 5. Troca barata
config_modelos = {
    "classificador_solicitacao": {modelo: vencedor.id, versao: vencedor.versao,
                                  prompt: "classif_v7", fallback: segundo_colocado.id}
}
codigo_de_negocio chama: acesso_modelo("classificador_solicitacao", entrada)   # nunca o nome do modelo

# 6. Gatilho de reavaliação
agendar(reavaliar(lista_curta + novos_modelos, conjunto_avaliacao), periodicidade = trimestral)
ao_lancar_versao_nova(modelo_em_uso): reavaliar(modelo_em_uso.nova_versao)
```

Pontos do exemplo: avaliação e dados pertencem ao projeto; degrau da escada sobe só se o anterior falha na meta; esforço igual entre candidatos; código de negócio conhece só um alias lógico, então trocar fornecedor é editar configuração e rodar a avaliação.

## Referências

**Livros**

- Chip Huyen, *AI Engineering* (O'Reilly, 2025), cap. 4 (Evaluate AI Systems: critérios, seleção de modelo, build vs buy) — https://alexstrick.com/posts/2025-01-22-notes-on-ai-engineering-chip-huyen-chapter-4.html (resenha técnica por capítulo; texto do livro não aberto: página da editora retornou acesso negado) — embasa: fluxo de seleção em quatro passos (filtro duro, informação pública, avaliação própria, monitoramento contínuo) e custo total de propriedade em build vs buy. Citado também por conhecimento consolidado, cap. 4 e 7 a 8 do livro, para a escada de adaptação; regras de seleção confirmadas pelas fontes abertas abaixo.
- Chip Huyen, *Designing Machine Learning Systems* (O'Reilly, 2022), cap. 6 — https://github.com/serodriguez68/designing-ml-systems-summary/blob/main/06-model-development-and-offline-evaluation.md (resumo por capítulo) — embasa: baseline simples primeiro, armadilha do estado da arte, avaliação além da acurácia (robustez, calibração, fatias).

**Artigos/papers**

- Hu et al., *LoRA: Low-Rank Adaptation of Large Language Models* — https://arxiv.org/abs/2106.09685 — embasa: ajuste fino eficiente com pesos base congelados, redução drástica de parâmetros treináveis e memória, sem latência extra, qualidade comparável ao ajuste completo.
- Hinton, Vinyals, Dean, *Distilling the Knowledge in a Neural Network* — https://arxiv.org/abs/1503.02531 — embasa: comprimir conjunto ou modelo grande em modelo menor mais fácil de servir; motivação de implantação.
- Lewis et al., *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks* — https://arxiv.org/abs/2005.11401 — embasa: memória paramétrica versus não paramétrica; recuperação para acesso a conhecimento, atualização e proveniência.

**Blogs**

- Eugene Yan, *Patterns for Building LLM-based Systems & Products* — https://eugeneyan.com/writing/llm-patterns/ — embasa: avaliação própria como ponto de partida, limites de benchmarks e juízes, recuperação para conhecimento e ajuste fino para comportamento, custo de alinhamento, começar por base menor com ajuste eficiente, cuidados com cache semântico.
- Chip Huyen, *Building A Generative AI Platform* — https://huyenchip.com/2024/07/25/genai-platform.html — embasa: camada de gateway para acesso unificado a modelos próprios e de terceiros, fallback, roteador por dificuldade, trade-offs de API versus operação interna (dados dentro, guardrails por conta própria).
- Hamel Husain, *Your AI Product Needs Evals* — https://hamel.dev/blog/posts/evals/ — embasa: avaliações por tarefa e não por benchmark geral, ajuste fino para sintaxe, estilo e regras versus recuperação para contexto e fatos, dados de ajuste fino curados a partir de traços e avaliação.

**Sites/guias de referência**

- Stanford HAI, *AI Index Report 2025* — https://hai.stanford.edu/ai-index/2025-ai-index-report — embasa: queda acentuada do custo de inferência por nível de capacidade e redução da distância entre modelos abertos e fechados, motivo para reavaliar a escolha periodicamente.
