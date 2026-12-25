---
assunto: ia-como-componente
topico: antipadroes-e-criterios-de-decisao-em-ia
resumo: "Antipadrões recorrentes em sistemas com IA, ordem de introdução de complexidade, critérios de decisão entre técnicas e lista de prontidão para produção."
quando_ler: "ao decidir se e como usar IA numa funcionalidade, ao escolher entre prompt, recuperação, ferramentas, agentes ou ajuste fino, e antes de liberar uma funcionalidade com IA a usuários reais"
relacionados: [ia-como-componente/01-fundamentos-de-ia-como-componente, ia-como-componente/02-nao-determinismo-e-modos-de-falha-de-modelos, ia-como-componente/07-versionamento-de-prompts-e-modelos, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/12-geracao-aumentada-por-recuperacao, ia-como-componente/14-arquiteturas-de-agentes, ia-como-componente/16-sistemas-multiagente, ia-como-componente/17-supervisao-humana-e-controle-de-autonomia, ia-como-componente/18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos, ia-como-componente/19-guardrails-de-entrada-e-saida, ia-como-componente/21-custo-por-token-e-economia-de-inferencia, ia-como-componente/23-observabilidade-de-aplicacoes-de-ia, decisoes-e-documentacao, observabilidade-e-operacao]
---
# Antipadrões e critérios de decisão em sistemas com IA

Este tópico é a síntese transversal do assunto. Não detalha as técnicas: aponta para os tópicos que as detalham e entrega critérios para escolher entre elas, sinais de erro de aplicação e uma lista de prontidão para produção.

## Conceitos

**Dois eixos de erro.** Falhas de projeto em sistemas com IA caem em dois grupos. (1) *Aplicação errada*: usar IA onde uma regra, uma consulta ou um algoritmo clássico resolveria. (2) *Complexidade errada*: usar a técnica certa cedo demais ou em excesso (recuperação, agentes, vários agentes, ajuste fino) sem evidência medida de que a camada anterior falhou.

**Distância entre demonstração e produto.** Uma demonstração prova que o caso feliz é possível. O produto exige tratar a cauda de casos: alucinação, latência, indisponibilidade do provedor, custo, conformidade, segurança, entradas hostis e mudança de comportamento do modelo. Essa cauda é a maior parte do trabalho. O que fecha a distância é um sistema de avaliação, dados reais de uso, controles determinísticos ao redor do modelo e operação (observabilidade, versionamento, plano de reversão). O modelo é um componente; o produto é o sistema em volta dele.

**Dívida técnica específica de IA.** Além da dívida comum de código, sistemas com aprendizado acumulam dívida em: erosão de fronteiras entre módulos, emaranhamento (mudar uma entrada altera todas as outras), laços de retroalimentação ocultos, consumidores não declarados da saída do modelo, dependências de dados instáveis, excesso de configuração e mudanças do mundo externo. Em sistemas com modelo de linguagem, o equivalente prático são prompts acoplados a uma versão de modelo, saídas consumidas sem contrato e dependência de comportamento não documentado do provedor.

**Escada de complexidade.** Cada degrau aumenta o esforço e a superfície de falha. A avaliação ([08](./08-avaliacao-de-sistemas-de-ia.md)) não é degrau: é pré-requisito de todos, inclusive do primeiro. Só se sobe quando ela mostra que o degrau atual não atende:

1. Sem IA: regra, consulta, heurística, algoritmo clássico (ver [01](./01-fundamentos-de-ia-como-componente.md)).
2. Uma chamada ao modelo, com prompt bem projetado, exemplos e saída estruturada ([04](./04-saidas-estruturadas-e-validacao-de-respostas.md), [05](./05-engenharia-de-prompts-e-de-contexto.md)).
3. Recuperação de conhecimento externo ([12](./12-geracao-aumentada-por-recuperacao.md)).
4. Fluxo fixo de várias etapas (encadeamento, roteamento, paralelização) com ferramentas ([13](./13-uso-de-ferramentas-por-modelos.md)).
5. Agente com laço autônomo ([14](./14-arquiteturas-de-agentes.md)).
6. Vários agentes ([16](./16-sistemas-multiagente.md)).
7. Ajuste fino e hospedagem própria ([06](./06-escolha-e-adaptacao-de-modelos.md)).

A ordem entre os degraus 3 e 7 não é rígida (o ajuste fino pode vir antes de agentes quando o problema é de formato ou estilo, não de conhecimento), mas a regra é invariável: **nenhum degrau sem medição que justifique**.

## Regras

1. **DEVE** testar se uma solução sem modelo resolve o problema antes de introduzir IA. Porque: regras, consultas e algoritmos clássicos são determinísticos, mais baratos e auditáveis; lançar sem aprendizado é válido quando ele não é indispensável.
2. **DEVE** definir métrica de sucesso e conjunto de avaliação antes de escolher a técnica e antes de otimizar. Porque: sem medição, toda mudança é impressão; o ciclo de corrigir uma falha e criar outra é o sintoma típico ([08](./08-avaliacao-de-sistemas-de-ia.md)).
3. **DEVE** subir a escada de complexidade um degrau por vez, com evidência de falha do degrau anterior registrada. Porque: cada camada adicional multiplica custo, latência, modos de falha e esforço de depuração.
4. **DEVE** preferir fluxo fixo a agente quando os passos são conhecidos de antemão. Porque: a probabilidade de falha cresce com o número de decisões autônomas, e o agente custa mais em latência e dinheiro ([14](./14-arquiteturas-de-agentes.md)).
5. **DEVE** impor limites a qualquer laço autônomo: máximo de iterações, orçamento de custo, escopo mínimo de permissões e ponto de aprovação humana em ações irreversíveis. Porque: erros se acumulam e o agente pode agir sobre o mundo ([17](./17-supervisao-humana-e-controle-de-autonomia.md)).
6. **DEVE** tratar filtros probabilísticos (classificadores, modelo como juiz, instruções no prompt) como defesa em profundidade, nunca como único controle de segurança. Porque: eles falham de forma imprevisível; o controle que garante a propriedade é determinístico (autorização, validação, isolamento, privilégio mínimo) ([18](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md), [19](./19-guardrails-de-entrada-e-saida.md)).
7. **DEVE** tratar a saída do modelo como entrada não confiável: validar contra esquema e sanitizar antes de qualquer consumidor, inclusive outros sistemas ([04](./04-saidas-estruturadas-e-validacao-de-respostas.md)). Porque: saída usada sem validação propaga erro e permite injeção.
8. **DEVE** fixar a versão do modelo e versionar prompts, esquemas e configurações junto do código, com avaliação obrigatória a cada mudança de versão ([07](./07-versionamento-de-prompts-e-modelos.md)). Porque: dependência não versionada muda o comportamento sem aviso e quebra o sistema sem alteração de código.
9. **DEVE** ter modo de falha definido: o que o usuário vê e o que o sistema faz quando o modelo erra, recusa, expira ou está indisponível ([20](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md), [24](./24-experiencia-de-produto-com-ia.md)). Porque: a falha de modelo é rotina, não exceção.
10. **DEVE** ler amostras reais de entradas e saídas de forma recorrente, com rótulos humanos para calibrar qualquer avaliador automático ([09](./09-modelo-como-juiz-e-avaliacao-humana.md), [10](./10-avaliacao-online-e-feedback-em-producao.md)). Porque: métricas automáticas sem calibração enganam e o que se aprende lendo dados não aparece em painéis.
11. **DEVERIA** medir custo e qualidade juntos, comparando contra baselines simples (modelo menor, fluxo fixo, chamada única repetida). Porque: ganhos aparentes de agentes complexos muitas vezes vêm de gastar mais, não de projetar melhor ([21](./21-custo-por-token-e-economia-de-inferencia.md)).
12. **DEVERIA** avaliar com conjunto de validação separado do usado para ajustar prompts e agentes. Porque: sem separação, o sistema faz sobreajuste ao próprio benchmark e se mostra frágil em produção.
13. **DEVERIA** começar por usos internos ou de baixo risco, com humano no laço, e só então expor a clientes. Porque: calibra o risco e gera dados reais antes da exposição.
14. **DEVERIA** usar ferramentas e abstrações de terceiros só quando se entende o que enviam ao modelo. Porque: abstrações escondem prompts e respostas, dificultam depuração e induzem complexidade desnecessária.
15. **EVITAR** ajuste fino antes de esgotar prompt, exemplos e recuperação. Porque: exige dados anotados, avaliação própria e, em geral, hospedagem; para conhecimento novo, a recuperação é mais barata e atualizável.
16. **EVITAR** treinar modelo do zero quando modelos existentes servem. Porque: custo e risco desproporcionais ao ganho na enorme maioria dos casos.
17. **EVITAR** prompt monolítico com milhares de tokens cobrindo todos os casos. Porque: piora casos simples e é impossível de avaliar por partes; prefira prompts curtos com responsabilidade única.
18. **EVITAR** probabilidade ou confiança do modelo como indicador de correção **sem calibração medida no próprio tráfego**. Porque: sem essa medida ela não corresponde de forma confiável à veracidade; calibrada, serve de limiar em [guardrails](./19-guardrails-de-entrada-e-saida.md), cascata e interface.
19. **EVITAR** adicionar IA para parecer moderno ou terceirizar a escolha de casos de uso a "ideias de toda a empresa". Porque: gera muitas aplicações pequenas, de baixo retorno e alto custo de manutenção; priorize por retorno esperado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Uma regra, consulta ou algoritmo clássico atinge a meta medida | Não use IA | Avance na escada |
| Tarefa bem definida, passos conhecidos | Chamada única ou fluxo fixo | Considere agente |
| Número de passos imprevisível e há ambiente que dá feedback verificável | Agente com limites e supervisão | Fluxo fixo com roteamento |
| Falta conhecimento (dados privados, recentes, grandes) | Recuperação | Melhore prompt e exemplos |
| Falta formato, estilo ou comportamento estável, e prompt+exemplos já foram esgotados e medidos | Ajuste fino | Mantenha prompt |
| Requisito de privacidade, custo ou controle impede o provedor externo | Hospedagem própria de modelo | Provedor gerenciado |
| Tarefa é classificação ou extração com rótulos disponíveis | Avalie modelo pequeno dedicado contra modelo de linguagem geral | Modelo de linguagem com saída estruturada |
| Uma tarefa se divide em subtarefas independentes ou com contextos incompatíveis e o agente único mede mal | Considere vários agentes | Agente único com ferramentas melhores |
| A ação é irreversível, financeira ou de alto impacto | Humano aprova; autorização determinística | Autonomia com auditoria |
| A propriedade exigida é de segurança ou conformidade | Controle determinístico (autorização, validação, isolamento) | Filtro probabilístico apenas como camada adicional |
| Decisão afeta várias equipes, é cara de reverter ou fixa fornecedor/modelo/estratégia de dados | Registrar como decisão de arquitetura | Anotar no código ou no PR |

**Decisões de IA que merecem registro formal** (ver [decisoes-e-documentacao](../decisoes-e-documentacao/)): adotar IA onde havia alternativa determinística; escolha de provedor ou de modelo hospedado e política de versão; modelo de dados e de retenção para entradas e saídas; autonomia concedida a agentes e quais ações exigem aprovação humana; estratégia de recuperação (fonte, atualização, isolamento por inquilino); ajuste fino ou treino próprio; critérios e limiares de avaliação que liberam release; política de fallback e degradação; uso de modelo como juiz. Cada registro lista alternativas descartadas, evidência medida e gatilho de revisão (por exemplo, mudança de versão de modelo ou de preço).

> Nota (posição minoritária): parte da literatura de engenharia de aprendizado de máquina recomenda usar ajuste fino e modelos dedicados mais cedo quando há dados rotulados abundantes e a tarefa é estreita, porque o resultado costuma ser mais barato e rápido em produção. A posição dominante para aplicações com modelos de linguagem é a escada acima; a exceção é válida quando medida.

> Nota (posição minoritária): alguns autores defendem desenhar para múltiplos agentes desde o início em domínios muito amplos. A posição dominante é medir primeiro o agente único e só dividir quando houver ganho demonstrado.

## Checklist

**Ao planejar**

- [ ] Alternativa sem IA foi testada e a evidência de insuficiência está registrada.
- [ ] Meta de qualidade, custo e latência está definida em números.
- [ ] Conjunto de avaliação inicial existe, com amostras reais ou representativas e casos de borda.
- [ ] Degrau da escada escolhido é o mais simples que passa; subir exige evidência.
- [ ] Papel do humano e modo de falha para o usuário estão desenhados.
- [ ] Decisões custosas de reverter estão registradas como decisões de arquitetura.
- [ ] Equipe cobre especialista de domínio, engenharia de dados e operação, não só desenvolvimento de prompts.

**Ao revisar (prontidão para produção)**

*Avaliação e qualidade*

- [ ] Suíte de testes automáticos roda a cada mudança de prompt, modelo, esquema ou código de recuperação, com limiares definidos.
- [ ] Avaliador automático (se houver) foi calibrado contra rótulos humanos.
- [ ] Conjunto de validação é separado do usado para ajustar o sistema.
- [ ] Cobertura de casos adversos e fora do escopo (incluindo "não sei") verificada.

*Dependências e versionamento*

- [ ] Versão do modelo fixada; prompts, esquemas e configurações versionados; reversão testada.
- [ ] Plano para depreciação ou mudança de modelo do provedor.
- [ ] Consumidores da saída do modelo declarados e com contrato validado.

*Segurança e dados*

- [ ] Ameaças de injeção de instruções, vazamento de dados e agência excessiva avaliadas ([18](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md)).
- [ ] Permissões do sistema são mínimas e verificadas fora do modelo.
- [ ] Saída validada e sanitizada antes de uso por outros componentes.
- [ ] Tratamento de dados pessoais e retenção definidos ([25](./25-privacidade-e-governanca-de-dados-em-ia.md)).
- [ ] Consumo limitado (taxa, orçamento, tamanho de entrada e de saída).

*Confiabilidade e operação*

- [ ] Timeout, repetição com limite, fallback e degradação definidos e testados.
- [ ] Traces de entradas, contexto, chamadas de ferramentas e saídas são registrados e pesquisáveis ([23](./23-observabilidade-de-aplicacoes-de-ia.md)).
- [ ] Métricas de qualidade em produção, custo e latência por funcionalidade com alertas.
- [ ] Canal de feedback do usuário e rotina de revisão de amostras ([10](./10-avaliacao-online-e-feedback-em-producao.md)).
- [ ] Liberação gradual com possibilidade de desligar a funcionalidade sem novo deploy.
- [ ] Revisão geral de prontidão operacional concluída (ver [observabilidade-e-operacao](../observabilidade-e-operacao/)).

*Produto e governança*

- [ ] Usuário sabe que interage com IA e que a saída pode errar; correção e recusa são fáceis ([24](./24-experiencia-de-produto-com-ia.md)).
- [ ] Riscos de viés, danos e conformidade avaliados ([30](./30-ia-responsavel.md)).
- [ ] Dono nomeado para qualidade, custo e incidentes.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| A tarefa tem entrada e regra conhecidas, mas passa por modelo (formatar, validar, roteamento fixo, cálculo) | Substituir por código determinístico; manter o modelo só onde há linguagem ou ambiguidade real |
| Demonstração aprovada sem conjunto de testes; "funciona nos exemplos que mostramos" | Montar suíte de avaliação com amostras reais e casos de borda antes de qualquer promessa de data |
| Corrigir uma falha cria outras; ninguém sabe se a versão nova é melhor | Criar avaliação automática e executar a cada mudança; só liberar se passar nos limiares |
| Agente autônomo para fluxo cujos passos são sempre os mesmos | Substituir por fluxo fixo; reservar agente a passos imprevisíveis |
| Estrutura de vários agentes antes de medir um agente único | Voltar ao agente único; dividir só com ganho medido |
| Banco vetorial e recuperação sofisticada para um corpus pequeno ou conhecimento que cabe no contexto | Começar com busca por termos ou contexto direto; elevar com base em medição de revocação |
| Ajuste fino por moda ou antes de testar exemplos no prompt | Esgotar prompt, exemplos e recuperação com avaliação; ajustar só se medido insuficiente |
| "O prompt proíbe isso" como controle de segurança; filtro de classificador como única barreira | Aplicar autorização, validação e isolamento determinísticos; filtro como camada extra |
| Saída do modelo executada ou renderizada sem validação | Validar contra esquema e sanitizar; tratar como entrada não confiável |
| Modelo referenciado por alias móvel; prompt editado em produção sem registro | Fixar versão, versionar prompts, exigir avaliação para trocar |
| Estruturas de abstração de terceiros que escondem o prompt real e atrapalham depuração | Chamar a interface direta ou garantir visibilidade total do texto enviado |
| Prompt gigante que tenta cobrir todos os casos | Dividir em prompts de responsabilidade única, avaliados separadamente |
| Avaliador por modelo sem calibração humana; só notas médias | Calibrar com rótulos binários humanos e medir precisão e revocação do avaliador |
| Resultado de benchmark público usado como prova de adequação ao caso | Avaliar no próprio domínio, com custo e conjunto separado |
| Nenhuma leitura de dados reais; painel só com métricas agregadas | Rotina de revisão de amostras de traces |
| Sem desligamento rápido nem fallback; incidente do provedor derruba a funcionalidade | Definir degradação, timeout, alternância e chave de desligamento |
| Escolha de casos de uso por "todo mundo propõe ideias"; muitas provas de conceito sem dono | Priorizar por retorno e risco; poucas iniciativas com dono e meta |
| Falha atribuída ao modelo quando o problema é de interface, fluxo ou papel do humano | Estudar uso real antes de trocar de modelo |

## Exemplo agnóstico

Registro de decisão e porta de liberação para uma funcionalidade "resumir chamado de suporte".

```
decisao: resumo-de-chamado
degrau_atual: 2  # uma chamada, saída estruturada
evidencia_degrau_1: regra de extração cobre 38% dos chamados (amostra 500)
meta: aprovação humana 0.90, margem 0.02, em 900 casos; p95 < 3s; custo < X por chamado
subir_para_degrau_3_se: falhas por conhecimento ausente > 15% na suíte
subir_para_agente_se: (nunca previsto; passos são fixos)
versao_modelo: fixada
revisar_quando: troca de versão do modelo, aumento de custo > 20%

porta_de_liberacao(candidata):
  passou_suite = rodar_suite(candidata, conjunto_validacao_separado)
  se ic_inferior(passou_suite.qualidade) < meta.qualidade - meta.margem -> bloquear   # não demonstrada
  se passou_suite.casos_adversos_falhos > 0   -> bloquear
  se candidata.versao_modelo nao fixada       -> bloquear
  se fallback_testado == falso                -> bloquear
  se chave_de_desligamento == falso           -> bloquear
  liberar_gradual(1%, 10%, 50%, 100%) monitorando qualidade_online, custo, latencia
  em violacao de limiar -> reverter para versao_anterior
```

Por que 900 casos: com 200, o intervalo de 95% em torno de 0,90 tem cerca de ±4 pontos; para ±2 pontos são precisos perto de 860. Uma candidata que só empata com a meta ainda é bloqueada em parte das vezes: dimensione conforme [08](./08-avaliacao-de-sistemas-de-ia.md), regras 39 e 41.

## Referências

**Livros**

- Chip Huyen, *AI Engineering* (O'Reilly, 2025), capítulos sobre avaliação, padrões de arquitetura de aplicações e engenharia de prompts, RAG e agentes — https://huyenchip.com/books/ (página oficial aberta; texto do livro não aberto: citado por conhecimento consolidado) — embasa: escada prompt, recuperação, ajuste fino; avaliação como gargalo. Confirmado pelo artigo do mesmo autor abaixo e pelo guia de Yan et al.

**Artigos/papers**

- Sculley et al., *Hidden Technical Debt in Machine Learning Systems* — https://papers.neurips.cc/paper_files/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf — embasa: categorias de dívida técnica em sistemas com aprendizado (apenas o resumo foi legível na abertura).
- Breck et al., *The ML Test Score: A Rubric for ML Production Readiness and Technical Debt Reduction* — https://research.google/pubs/the-ml-test-score-a-rubric-for-ml-production-readiness-and-technical-debt-reduction/ — embasa: existência de rubrica de 28 testes e necessidades de monitoramento para prontidão (apenas a página-resumo foi aberta; detalhes por categoria não verificados).
- Kapoor et al., *AI Agents That Matter* — https://arxiv.org/abs/2407.01502 — embasa: avaliar custo junto com acurácia, conjuntos de validação separados, sobreajuste a benchmarks (resumo).

**Blogs**

- Anthropic, *Building effective agents* — https://www.anthropic.com/engineering/building-effective-agents — embasa: workflows vs. agentes, ordem de complexidade, antipadrão de frameworks e de complexidade prematura, limites para agentes.
- Yan et al., *What We Learned from a Year of Building with LLMs* — https://applied-llms.org/ — embasa: ordem prompt, avaliação, recuperação, ajuste fino; antipadrões (prompt monolítico, ajuste fino precoce, treino do zero); lacuna demonstração-produto.
- Hamel Husain, *Your AI Product Needs Evals* — https://hamel.dev/blog/posts/evals/ — embasa: ausência de avaliação como causa-raiz de fracasso, três níveis de avaliação, ciclo de correções que geram novas falhas.
- Chip Huyen, *Common pitfalls when building generative AI applications* — https://huyenchip.com/2025/01/16/ai-engineering-pitfalls.html — embasa: IA generativa quando desnecessária, começar complexo demais, superestimar a demonstração, abrir mão de avaliação humana.

**Sites/guias de referência**

- OWASP, *Top 10 for LLM Applications* — https://genai.owasp.org/llm-top-10/ — embasa: riscos (injeção de instruções, tratamento inadequado de saída, agência excessiva, consumo ilimitado, cadeia de suprimentos) que sustentam o controle determinístico e os itens de segurança da lista de prontidão.
- Google, *Rules of Machine Learning* — https://developers.google.com/machine-learning/guides/rules-of-ml — embasa: lançar sem aprendizado quando possível (regra 1), métricas primeiro, simplicidade e fases do projeto.
