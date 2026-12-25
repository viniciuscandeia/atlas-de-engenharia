---
assunto: ia-como-componente
resumo: "Como projetar, integrar, avaliar, proteger e operar modelos (de linguagem e de aprendizado de máquina clássico) como componentes de sistema: contrato probabilístico, integração, avaliação, recuperação, agentes, segurança, custo, operação, governança e sistemas de recomendação e ranqueamento."
quando_ler: "antes de colocar qualquer modelo no caminho de um produto, ao revisar uma funcionalidade com IA, ao escolher entre prompt, recuperação, ferramentas, agentes ou ajuste fino, ao projetar recomendação ou ranqueamento, ou ao operar modelo em produção"
---
# IA como componente: índice

Modelo é componente com contrato probabilístico: erra de forma normal, muda sem deploy e falha em silêncio. Todo tópico abaixo deriva dessa premissa. Leia as regras-núcleo primeiro; abra o tópico só para o detalhe.

## Regras-núcleo

1. **DEVE** justificar o modelo contra uma heurística ou regra medida como linha de base, e subir a escada de complexidade (regras, chamada única, recuperação, fluxo fixo, agente, multiagente, ajuste fino) um degrau por vez, com evidência. Porque complexidade desnecessária custa em avaliação, custo e falhas. Ver [01](./01-fundamentos-de-ia-como-componente.md), [31](./31-antipadroes-e-criterios-de-decisao-em-ia.md).
2. **DEVE** isolar o modelo atrás de interface própria (porta e adaptador, gateway único), sem tipos do fornecedor fora do adaptador. Porque a troca de modelo e de provedor é certa. Ver [03](./03-integracao-com-modelos-de-linguagem.md), [06](./06-escolha-e-adaptacao-de-modelos.md), [20](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md).
3. **DEVE** tratar a saída do modelo como entrada não confiável: validar forma e semântica na fronteira, nunca corrigir em silêncio, manter política de negócio em código determinístico. Porque a saída é uma amostra, não uma derivação. Ver [02](./02-nao-determinismo-e-modos-de-falha-de-modelos.md), [04](./04-saidas-estruturadas-e-validacao-de-respostas.md).
4. **DEVE** versionar prompt, modelo (versão datada), parâmetros, ferramentas, esquemas e índices como um conjunto imutável, registrado em toda chamada, tratar toda troca como migração com avaliação de regressão e reexecutar amostra fixa também sem troca. Porque o comportamento muda sem mudança de código, inclusive com versão fixada. Ver [07](./07-versionamento-de-prompts-e-modelos.md), [23](./23-observabilidade-de-aplicacoes-de-ia.md).
5. **DEVE** definir critérios de sucesso e conjunto de avaliação antes de otimizar prompt ou escolher modelo, com portão de regressão que só libera quando a não inferioridade é demonstrada. Porque sem medição toda mudança é palpite. Ver [08](./08-avaliacao-de-sistemas-de-ia.md), [05](./05-engenharia-de-prompts-e-de-contexto.md).
6. **DEVE** validar juiz automático contra rótulos humanos do próprio domínio, reportar concordância com intervalo de confiança e manter revisão humana por amostragem; **DEVE** devolver falhas de produção ao conjunto de avaliação. Porque juízes têm vieses e o mundo muda. Ver [09](./09-modelo-como-juiz-e-avaliacao-humana.md), [10](./10-avaliacao-online-e-feedback-em-producao.md).
7. **DEVE** avaliar recuperação e geração separadamente em sistemas com recuperação e aplicar permissão do usuário na consulta, antes de o contexto chegar ao modelo. Porque o diagnóstico depende da etapa e o vazamento entre usuários nasce no índice. Ver [12](./12-geracao-aumentada-por-recuperacao.md), [11](./11-embeddings-e-busca-vetorial.md).
8. **DEVE** impor limites de passos, tempo e custo no código do agente, validar argumentos de ferramentas no hospedeiro e gravar a intenção antes de todo efeito, com chave gerada pelo código, concluindo a intenção pendente antes de consultar o modelo de novo. Porque erro compõe por passo, argumentos do modelo são entrada hostil e o modelo repete ou muda a ação após uma queda. Ver [13](./13-uso-de-ferramentas-por-modelos.md), [14](./14-arquiteturas-de-agentes.md), [16](./16-sistemas-multiagente.md).
9. **DEVE** classificar ações por efeito, reversibilidade e alcance, aplicar a política em código fora do modelo e exigir, nas irreversíveis, aprovação humana vinculada à ação exata e à versão do alvo, com prazo, negação por omissão e reconferência na execução. Porque instrução em prompt não é controle. Ver [17](./17-supervisao-humana-e-controle-de-autonomia.md).
10. **DEVE** quebrar a combinação dado privado, conteúdo não confiável e canal de saída; filtros probabilísticos são camada extra, nunca controle único. Porque prompt injection não tem correção análoga à de consultas parametrizadas. Ver [18](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md), [19](./19-guardrails-de-entrada-e-saida.md).
11. **DEVE** definir por funcionalidade o comportamento sem modelo (caminho determinístico, fila, resposta honesta), classificar a falha antes de retentar e ter chave de desligamento. Porque o provedor falha e rejeição de conteúdo não se retenta. Ver [20](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md), [01](./01-fundamentos-de-ia-como-componente.md).
12. **DEVE** impor teto duro de passos, tokens e gasto por tarefa, atribuir custo por usuário e funcionalidade manter prefixo de prompt estável e compactar histórico só em degraus raros. Porque os tokens de um agente crescem de forma quadrática, e o cache só barateia o que não foi reescrito. Ver [21](./21-custo-por-token-e-economia-de-inferencia.md), [22](./22-latencia-e-vazao-de-inferencia.md).
13. **DEVE** decidir por funcionalidade entre agir, perguntar e silenciar; toda saída de modelo deve ser editável, descartável e reversível, com caminho sem IA. **EVITAR** exibir confiança não calibrada. Porque o componente é falível. Ver [24](./24-experiencia-de-produto-com-ia.md).
14. **DEVE** impor a política de dados em gateway único com falha fechada, mascarar antes da chamada, incluir identidade e tenant na chave de cache, memória e índice, e propagar exclusões aos derivados, inclusive vetores, que têm a mesma classe do texto de origem. Porque dado enviado ao provedor e dado memorizado são difíceis de recolher. Ver [25](./25-privacidade-e-governanca-de-dados-em-ia.md), [11](./11-embeddings-e-busca-vetorial.md), [15](./15-memoria-e-estado-de-agentes.md).
15. **DEVE** tratar modelo de aprendizado de máquina como função de código, dados, configuração e ambiente versionados; promover só por portão (piso, catraca contra o vigente, fatias, equivalência treino-serving) e monitorar drift com triagem antes de retreinar. Porque a maioria dos alertas de drift é defeito de pipeline. Ver [26](./26-ciclo-de-vida-de-modelos-de-aprendizado-de-maquina.md), [27](./27-serving-de-modelos-em-producao.md), [28](./28-drift-e-monitoramento-de-modelos.md), [29](./29-retreinamento-e-aprendizado-continuo.md).
16. **DEVE** classificar o risco pelo efeito sobre a pessoa, escolher e registrar o critério de equidade, medir desempenho por grupo e oferecer revisão humana com autoridade e canal de contestação. **EVITAR** revisão apenas formal. Ver [30](./30-ia-responsavel.md).
17. **DEVE** estruturar recomendação e ranqueamento em funil (candidatos, ranqueamento, reordenação), usar uma só definição de atributo no treino e no serviço, registrar exposição (item, posição, versão, propensão) e decidir lançamento online, monitorando concentração e cobertura entre ciclos de retreino. Porque o modelo treina com o que o próprio sistema exibiu e a métrica offline não mede o efeito real. Ver [32](./32-sistemas-de-recomendacao-e-ranqueamento.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|---|---|---|---|
| 01 | [Fundamentos de IA como componente](./01-fundamentos-de-ia-como-componente.md) | Contrato probabilístico, regras × modelo × híbrido, dívida técnica de ML, fronteira do componente. | Antes de decidir se uma funcionalidade usa modelo ou ao colocá-lo no caminho crítico. |
| 02 | [Não determinismo e modos de falha](./02-nao-determinismo-e-modos-de-falha-de-modelos.md) | Fontes de variabilidade, falhas silenciosas, composição de erros, votação, efeitos idempotentes. | Quando a saída do modelo alimenta código, decisão ou efeito colateral. |
| 03 | [Integração com modelos de linguagem](./03-integracao-com-modelos-de-linguagem.md) | Contrato de chamada, tokens, contexto, fluxo, término, limites de taxa, porta e adaptador. | Ao projetar a camada que chama o modelo, tratar truncamento, recusa e histórico. |
| 04 | [Saídas estruturadas e validação](./04-saidas-estruturadas-e-validacao-de-respostas.md) | Esquema, geração restrita, validação em três níveis, reparo limitado, valores inventados. | Quando a resposta do modelo é consumida por código. |
| 05 | [Engenharia de prompts e de contexto](./05-engenharia-de-prompts-e-de-contexto.md) | Estrutura, exemplos, encadeamento, separação instrução/dado, orçamento de contexto, otimização por avaliação. | Ao escrever, revisar ou evoluir prompts e decidir o que entra no contexto. |
| 06 | [Escolha e adaptação de modelos](./06-escolha-e-adaptacao-de-modelos.md) | Filtros duros, avaliação própria, escada de adaptação, API × operação interna. | Ao selecionar modelo ou decidir entre prompt, recuperação e ajuste fino. |
| 07 | [Versionamento de prompts e modelos](./07-versionamento-de-prompts-e-modelos.md) | Conjunto imutável versionado, fixação de versão, depreciação, migração, reversão. | Ao ir para produção, receber aviso de depreciação ou trocar de versão. |
| 08 | [Avaliação de sistemas de IA](./08-avaliacao-de-sistemas-de-ia.md) | Critérios binários, análise de erros, conjuntos, métricas por tarefa, portão de regressão, estatística. | Antes de mudar prompt, modelo ou contexto; ao criar o portão do pipeline. |
| 09 | [Modelo como juiz e avaliação humana](./09-modelo-como-juiz-e-avaliacao-humana.md) | Rubricas binárias, vieses, calibração, concordância, anotação, custo. | Ao avaliar saídas abertas ou usar modelo como avaliador. |
| 10 | [Avaliação online e feedback em produção](./10-avaliacao-online-e-feedback-em-producao.md) | Sinais explícitos e implícitos, amostragem, sombra, variantes, ciclo falha → caso de avaliação. | Ao medir qualidade com tráfego real e projetar captura de feedback. |
| 11 | [Embeddings e busca vetorial](./11-embeddings-e-busca-vetorial.md) | Métricas, índices aproximados, quantização, filtragem, migração azul-verde. | Ao projetar busca semântica ou trocar o modelo de embedding de um índice. |
| 12 | [Geração aumentada por recuperação](./12-geracao-aumentada-por-recuperacao.md) | Ingestão, segmentação, recuperação híbrida, reordenação, citação, acesso, avaliação por etapa. | Ao projetar assistente sobre documentos próprios ou depurar respostas erradas. |
| 13 | [Uso de ferramentas por modelos](./13-uso-de-ferramentas-por-modelos.md) | Projeto de ferramentas, validação de argumentos, catálogo, resultados grandes, erros, idempotência. | Ao expor funções do sistema a um modelo. |
| 14 | [Arquiteturas de agentes](./14-arquiteturas-de-agentes.md) | Fluxo × agente, padrões de composição, laço, limites, recuperação de erros, avaliação de trajetória. | Ao decidir se algo é agente e ao desenhar seu laço e limites. |
| 15 | [Memória e estado de agentes](./15-memoria-e-estado-de-agentes.md) | Compactação, memória persistente, checkpoint, esquecimento, isolamento, envenenamento. | Quando o agente precisa lembrar entre sessões ou sobreviver a interrupções. |
| 16 | [Sistemas multiagente](./16-sistemas-multiagente.md) | Quando dividir, topologias, delegação autossuficiente, verificação, confiança entre agentes. | Ao decidir se a tarefa pede mais de um agente. |
| 17 | [Supervisão humana e controle de autonomia](./17-supervisao-humana-e-controle-de-autonomia.md) | Classificação de ações, menor privilégio, aprovação sem fadiga, interrupção, subida gradual. | Ao dar ferramentas com efeito colateral a um modelo. |
| 18 | [Prompt injection e segurança](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md) | Modelo de ameaças, trifeta letal, exfiltração, defesas arquiteturais, teste adversarial. | Quando o modelo lê texto de fora do operador e tem dados, ferramentas ou saída externa. |
| 19 | [Guardrails de entrada e saída](./19-guardrails-de-entrada-e-saida.md) | Pontos de controle, famílias de verificador, streaming, ação de bloqueio, calibração. | Ao desenhar o pipeline exposto a usuários e decidir o que fazer quando um filtro dispara. |
| 20 | [Fallback, roteamento e confiabilidade](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md) | Cadeia de fallback, degradação sem IA, limites do provedor, filas, retentativas, gateway. | Ao projetar a camada de acesso a modelos e o comportamento em falha. |
| 21 | [Custo por token e economia](./21-custo-por-token-e-economia-de-inferencia.md) | Modelo de custo, métricas por resultado, caches, cascata, lote, tetos e cotas. | Ao estimar custo, definir orçamento ou limitar agentes. |
| 22 | [Latência e vazão](./22-latencia-e-vazao-de-inferencia.md) | TTFT, TPOT, prefill/decode, paralelização, fluxo, agrupamento, concorrência. | Ao definir metas de tempo de resposta ou dimensionar serviço de inferência. |
| 23 | [Observabilidade de aplicações de IA](./23-observabilidade-de-aplicacoes-de-ia.md) | Registro por chamada, rastreio, proteção de conteúdo, qualidade em produção, reprodução, objetivos. | Ao desenhar telemetria ou depurar resposta ruim em produção. |
| 24 | [Experiência de produto com IA](./24-experiencia-de-produto-com-ia.md) | Agir × perguntar × silenciar, confiança calibrada, correção, desfazer, recusa, espera, feedback. | Ao desenhar interface ou fluxo cuja saída vem de um modelo. |
| 25 | [Privacidade e governança de dados](./25-privacidade-e-governanca-de-dados-em-ia.md) | Política de dados, mascaramento, vazamento entre usuários, contrato com provedor, exclusão. | Ao decidir que dados vão ao modelo ou atender pedido de exclusão. |
| 26 | [Ciclo de vida de modelos de ML](./26-ciclo-de-vida-de-modelos-de-aprendizado-de-maquina.md) | Etapas, registro, maturidade, portão de promoção, rubrica de prontidão. | Ao projetar ou auditar sistema que treina e promove modelos. |
| 27 | [Serving de modelos](./27-serving-de-modelos-em-producao.md) | Lote × online × fluxo, consistência de atributos, sombra, canário, contrato. | Ao decidir como o modelo treinado será consumido. |
| 28 | [Drift e monitoramento de modelos](./28-drift-e-monitoramento-de-modelos.md) | Tipos de shift, detecção, monitoramento sem rótulos, segmentos, alertas, triagem. | Ao projetar monitoramento ou investigar queda de qualidade sem mudança de código. |
| 29 | [Retreinamento e aprendizado contínuo](./29-retreinamento-e-aprendizado-continuo.md) | Gatilhos, do zero × incremental, janela, portões, rótulos, laços de realimentação. | Ao decidir quando e como retreinar. |
| 30 | [IA responsável](./30-ia-responsavel.md) | Risco, equidade, explicabilidade, documentação, contestação, gestão de risco. | Quando a IA afeta pessoas (crédito, emprego, acesso a serviços). |
| 31 | [Antipadrões e critérios de decisão](./31-antipadroes-e-criterios-de-decisao-em-ia.md) | Antipadrões, ordem de complexidade, lista de prontidão para produção. | Ao decidir se e como usar IA e antes de liberar a usuários. |
| 32 | [Sistemas de recomendação e ranqueamento](./32-sistemas-de-recomendacao-e-ranqueamento.md) | Funil em estágios, filtragem colaborativa e por conteúdo, partida a frio, paridade de atributos, diversidade, avaliação offline × online, viés de exposição, ciclos de realimentação, latência e cache. | Ao projetar feed, sugestão ou busca ordenada por modelo, ou ao investigar concentração e queda de diversidade. |

## Ordem de leitura sugerida

- **Funcionalidade nova com modelo de linguagem:** 01, 31, 06, 03, 04, 05, 08, 07, 20, 19, 23.
- **Decidir se usa IA ou qual técnica:** 01, 31, 06, 12, 14.
- **Assistente sobre documentos próprios:** 11, 12, 08, 18, 25.
- **Agente com ferramentas:** 13, 14, 15, 17, 18, 08, 21; 16 só se um agente único não bastar.
- **Segurança antes de expor a usuários:** 18, 19, 17, 25, 24.
- **Qualidade caiu ou respostas ruins:** 23, 10, 08, 09, 07, 02; 28 e 29 se for modelo de ML clássico.
- **Problema de performance:** 22, 21, 03, 20.
- **Custo crescendo:** 21, 22, 06, 14.
- **Crescimento de volume ou de usuários:** 20, 21, 22, 25, 11.
- **Trocar de modelo ou de provedor:** 07, 06, 08, 20, 03.
- **Modelo de ML clássico em produção:** 26, 27, 28, 29, 30.
- **Recomendação ou ranqueamento:** 32, 27, 08, 10, 28, 29; 30 se afeta pessoas.
- **Revisão de governança e risco:** 30, 25, 17, 23, 31.

## Bibliografia essencial

Livros (texto integral raramente aberto; ver registro de fontes):

- Chip Huyen, *AI Engineering*: <https://huyenchip.com/books/>
- Chip Huyen, *Designing Machine Learning Systems*: resumo oficial em <https://github.com/chiphuyen/dmls-book/blob/main/summary.md>
- Barocas, Hardt, Narayanan, *Fairness and Machine Learning*: <https://fairmlbook.org/>
- Christoph Molnar, *Interpretable Machine Learning*: <https://christophm.github.io/interpretable-ml-book/>
- Falk, *Practical Recommender Systems*: <https://www.manning.com/books/practical-recommender-systems>

Artigos:

- Sculley et al., dívida técnica oculta em ML: <https://papers.nips.cc/paper_files/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf>
- ML Test Score (rubrica de 28 testes): <https://research.google/pubs/the-ml-test-score-a-rubric-for-ml-production-readiness-and-technical-debt-reduction/>
- Wang et al., autoconsistência: <https://arxiv.org/abs/2203.11171>
- Liu et al., posição da informação em contextos longos: <https://arxiv.org/abs/2307.03172>
- Chen, Zaharia, Zou, deriva de comportamento de LLM: <https://arxiv.org/abs/2307.09009>
- Zheng et al., modelo como juiz: <https://arxiv.org/abs/2306.05685>
- Yao et al., ReAct: <https://arxiv.org/abs/2210.03629>
- Cemri et al., falhas de sistemas multiagente: <https://arxiv.org/abs/2503.13657>
- Debenedetti et al., padrões de projeto para agentes seguros: <https://arxiv.org/html/2506.08837v3>
- Lewis et al., RAG: <https://arxiv.org/abs/2005.11401>
- Chen et al., FrugalGPT: <https://arxiv.org/abs/2305.05176>
- Mitchell et al., cartões de modelo: <https://arxiv.org/abs/1810.03993>
- Kleinberg et al., equidade e impossibilidade: <https://arxiv.org/abs/1609.05807>
- Covington et al., redes neurais para recomendação (funil de dois estágios): <https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/45530.pdf>
- Koren et al., fatoração de matriz para recomendação: <https://datajobs.com/data-science-repo/Recommender-Systems-%5BNetflix%5D.pdf>
- Chaney et al., ciclos de realimentação e homogeneização: <https://arxiv.org/abs/1710.11214>

Blogs e guias:

- Applied LLMs: <https://applied-llms.org/>
- Eugene Yan, padrões com LLMs: <https://eugeneyan.com/writing/llm-patterns/>
- Chip Huyen, plataforma de IA generativa: <https://huyenchip.com/2024/07/25/genai-platform.html>
- Chip Huyen, agentes: <https://huyenchip.com/2025/01/07/agents.html>
- Hamel Husain, evals: <https://hamel.dev/blog/posts/evals/>
- Anthropic, agentes eficazes: <https://www.anthropic.com/engineering/building-effective-agents>
- Anthropic, engenharia de contexto: <https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents>
- Simon Willison, trifeta letal: <https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/>
- Google, Rules of ML: <https://developers.google.com/machine-learning/guides/rules-of-ml>
- Google, MLOps (níveis de maturidade): <https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning>
- OWASP Top 10 para LLM: <https://genai.owasp.org/llm-top-10/>
- NIST AI RMF: <https://www.nist.gov/itl/ai-risk-management-framework>
- Google PAIR, guia de IA centrada em pessoas: <https://pair.withgoogle.com/chapter/explainability-trust/>
- Google, curso de sistemas de recomendação (estágios): <https://developers.google.com/machine-learning/recommendation/overview/types>
- Eugene Yan, projeto de sistemas de descoberta: <https://eugeneyan.com/writing/system-design-for-discovery/>

Registro completo de URLs: [`_pesquisa/fontes/ia-como-componente.md`](../../_pesquisa/fontes/ia-como-componente.md).
