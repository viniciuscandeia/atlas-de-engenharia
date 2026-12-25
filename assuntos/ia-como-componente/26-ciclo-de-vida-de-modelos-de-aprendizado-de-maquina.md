---
assunto: ia-como-componente
topico: ciclo-de-vida-de-modelos-de-aprendizado-de-maquina
resumo: "Ciclo de vida do modelo clássico de aprendizado de máquina como artefato derivado de código e dados: etapas, registro, reprodutibilidade, validação antes da promoção, maturidade de automação e prontidão para produção."
quando_ler: "ao projetar, auditar ou automatizar um sistema que treina, promove e opera modelos de aprendizado de máquina em produção"
relacionados: [ia-como-componente/01-fundamentos-de-ia-como-componente, ia-como-componente/07-versionamento-de-prompts-e-modelos, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/27-serving-de-modelos-em-producao, ia-como-componente/28-drift-e-monitoramento-de-modelos, ia-como-componente/29-retreinamento-e-aprendizado-continuo, ia-como-componente/30-ia-responsavel]
---
# Ciclo de vida de modelos de aprendizado de máquina em produção

## Conceitos

**Modelo como artefato derivado.** Um modelo treinado não é escrito: é produzido por uma função `treinar(código, dados, configuração, ambiente) -> artefato`. Em produção o sistema muda em três eixos independentes: código, dados e modelo. Qualquer um pode exigir nova versão do sistema. O modelo só é tão reproduzível quanto as quatro entradas da função.

**Código de ML é minoria.** Em sistemas reais o código de treino é uma fração pequena; o restante é coleta de dados, validação, extração de características, configuração, infraestrutura de serving e monitoramento. A dívida técnica específica de ML vem de: entrelaçamento (alterar uma entrada altera todas — "mudar qualquer coisa muda tudo"), consumidores não declarados da saída do modelo, dependências de dados instáveis ou subutilizadas, laços de realimentação ocultos, código de cola, "selvas" de pipelines, caminhos experimentais mortos, dívida de configuração e mudanças no mundo externo.

**Etapas e artefatos.**

| Etapa | Produz |
|---|---|
| Formulação do problema | Definição da tarefa, métrica de negócio, métrica offline, critério de sucesso, linha de base simples, requisitos de latência/custo/explicabilidade |
| Dados e características | Conjunto de dados versionado, esquema, estatísticas, definição de características compartilhada entre treino e serving, divisão treino/validação/teste |
| Experimentação | Execuções registradas (parâmetros, métricas, versões de código e dados), código de pipeline |
| Treinamento | Modelo candidato, metadados de execução, curvas e métricas |
| Validação | Relatório de avaliação (global, por fatia, contra linha de base e contra o modelo em produção), decisão de promoção |
| Empacotamento | Artefato imutável: pesos + código de pré/pós-processamento + dependências + assinatura de entrada/saída |
| Registro | Entrada no registro de modelos com versão, estágio e linhagem |
| Implantação | Modelo em serving (ver [serving](./27-serving-de-modelos-em-producao.md)), com liberação gradual |
| Monitoramento | Métricas de dados, de predição, de qualidade e de sistema (ver [drift](./28-drift-e-monitoramento-de-modelos.md)) |
| Retreinamento | Novo candidato disparado por agenda, dado novo ou degradação (ver [retreinamento](./29-retreinamento-e-aprendizado-continuo.md)) |

**Pipeline de treino é o produto.** Em maturidade alta o que se implanta é o pipeline que produz modelos, não o modelo isolado. O mesmo código de pipeline roda em desenvolvimento, pré-produção e produção ("simetria experimental-operacional").

**Registro de modelos e armazém de metadados.** O registro guarda versões de modelos aprovadas ou candidatas com estágio (candidato, homologação, produção, arquivado) e ponteiro para a linhagem. O armazém de metadados guarda cada execução: versão do pipeline e dos componentes, parâmetros, quem executou, tempos, ponteiros para artefatos intermediários (permitindo retomar de um passo falho), métricas e ponteiro para o modelo anterior (comparação e reversão).

**Níveis de maturidade de automação.**

| Nível | Descrição | Sinais |
|---|---|---|
| 0 — manual | Cientista executa cada passo, em geral em cadernos; entrega o modelo a engenharia, que o implanta | Poucas versões por ano; sem CI/CD; sem monitoramento; risco de defasagem treino-serving |
| 1 — pipeline automatizado | Treinamento contínuo: pipeline orquestrado, validação automática de dados e modelo, gatilhos de execução, armazém de metadados; opcionalmente armazém de características | Modelo retreina com dado novo; componentes modulares e conteinerizados |
| 2 — CI/CD do pipeline | Construção, teste e implantação automáticos do próprio pipeline; registro de modelos; entrega contínua do serviço de predição | Experimentos novos viram produção rápido e com segurança; análise de dados e de modelo ainda parcialmente manuais |

**Variáveis de sucesso operacional (pesquisa com engenheiros de ML).** Velocidade (iterar rápido, validar cedo), validação (avaliação em várias etapas) e versionamento (de dados, código, modelo e conjuntos de avaliação). Corrigir cedo supera corrigir tarde; o gargalo costuma ser a velocidade de iteração, não o poder de computação.

**Prontidão para produção.** Um rubrica de 28 testes e necessidades de monitoramento, em quatro grupos de sete (dados, modelo, infraestrutura de ML, monitoramento), expressa prontidão como asserções verificáveis. A pontuação final é limitada pela seção mais fraca, de modo que excelência em um grupo não compensa ausência em outro.

**Divisão de responsabilidades.** Quem treina (cientista/engenheiro de modelagem) responde por formulação, características, experimentos, métricas e relatório de validação. Quem opera (engenharia de ML/plataforma) responde por pipeline automatizado, empacotamento, implantação, monitoramento, reversão e custo. A responsabilidade pelo resultado de negócio é compartilhada; a fronteira de times é tratada em [sociotecnico](../sociotecnico/).

## Regras

1. **DEVE** tratar dados, código de treino, configuração e ambiente como entradas versionadas de uma função que produz o modelo. Porque: sem as quatro versões fixadas não há reprodução nem auditoria.
2. **DEVE** registrar, para cada modelo candidato ou em produção: identificador do commit de código, identificador imutável do conjunto de dados (hash ou instantâneo com carimbo temporal), esquema e estatísticas dos dados, hiperparâmetros, sementes aleatórias, versões de dependências e imagem de execução, métricas globais e por fatia, executor e data, e ponteiro para o modelo anterior. Porque: é o mínimo para reproduzir, comparar, auditar e reverter.
3. **DEVE** armazenar o modelo em registro com versões imutáveis e estágios explícitos; implantação lê do registro, nunca de caminho avulso. Porque: garante rastreabilidade do que está servindo e reversão em um passo.
4. **DEVE** empacotar pré-processamento, pós-processamento e modelo como uma unidade versionada, com assinatura de entrada/saída. Porque: versões diferentes de transformação entre treino e serving causam defasagem silenciosa.
5. **DEVE** validar os dados antes de treinar: falha de esquema (característica ausente, tipo errado) interrompe o pipeline; desvio estatístico dispara investigação ou retreino. Porque: modelo treinado com dado corrompido passa despercebido.
6. **DEVE** exigir antes da promoção: métricas sobre conjunto de teste reservado só para a avaliação final; comparação contra linha de base simples e contra o modelo em produção; desempenho aceitável nas fatias importantes; teste de compatibilidade com a interface do serviço. Porque: a média global esconde regressões localizadas.
7. **DEVE** definir limiares de promoção em duas formas: piso absoluto e não regressão relativa ao modelo atual (catraca). Porque: degradação gradual passa por piso fixo; queda súbita passa por comparação relativa só se houver piso.
8. **DEVE** liberar de modo gradual (sombra, canário ou teste A/B) e ter reversão testada para a versão anterior. Porque: métricas offline não garantem comportamento online.
9. **DEVE** testar o pipeline: testes unitários de código de características e de especificação do modelo; teste de que o treino converge e consegue sobreajustar uma amostra pequena; ausência de valores não numéricos; cada componente produz seus artefatos; teste de integração ponta a ponta. Porque: o pipeline é código de produção.
10. **DEVE** garantir que treino e serving produzam a mesma predição para a mesma entrada (teste de equivalência). Porque: é a causa mais comum de falha silenciosa.
11. **DEVE** manter linha de base simples e confirmar que o modelo complexo a supera por margem que justifica o custo. Porque: simplicidade reduz dívida e risco.
12. **DEVE** verificar que a métrica offline correlaciona com o resultado de negócio (por exemplo, com pequeno experimento usando modelo deliberadamente degradado). Porque: otimizar métrica descolada do negócio produz modelo "bom" inútil.
13. **DEVERIA** definir a escala de maturidade alvo por sistema (0, 1 ou 2) segundo frequência de mudança, número de pipelines e custo do erro, e não perseguir o nível 2 por padrão. Porque: automação tem custo; pipelines raros e estáveis podem ficar no nível 1.
14. **DEVERIA** compartilhar definição de características entre treino e serving (armazém de características ou biblioteca única) quando há várias equipes ou modelos reutilizando características. Porque: reduz defasagem e retrabalho.
15. **DEVERIA** reduzir não determinismo (sementes, ordem de dados, treino distribuído) e documentar o que não for eliminável, com tolerância de métrica aceita. Porque: reprodutibilidade exata nem sempre é viável; reprodutibilidade dentro de tolerância é.
16. **DEVERIA** reutilizar o mesmo código de pipeline entre ambientes e promover entre ambientes por gatilhos automáticos até a pré-produção, com aprovação humana para produção. Porque: separa verificação mecânica de decisão de risco.
17. **DEVERIA** pontuar a prontidão periodicamente com a rubrica de 28 testes e tratar a menor pontuação de grupo como a nota do sistema. Porque: expõe a lacuna crítica, não a média.
18. **DEVERIA** declarar consumidores da saída do modelo e versionar o contrato de saída. Porque: consumidores não declarados tornam mudanças do modelo perigosas.
19. **DEVERIA** remover características sem valor medido (importância, custo de latência e memória) e caminhos experimentais mortos. Porque: reduzem dívida e superfície de falha.
20. **EVITAR** implantar a partir de caderno ou máquina individual. Porque: perde linhagem e reprodutibilidade.
21. **EVITAR** reutilizar o conjunto de teste para ajuste de hiperparâmetros ou seleção de modelo. Porque: invalida a estimativa de generalização.
22. **EVITAR** promoção manual sem relatório registrado. Porque: a decisão deixa de ser auditável.
23. **EVITAR** ramificações de experimento sem registro de execução: cada experimento relevante precisa de linhagem mesmo que nunca seja promovido. Porque: permite explicar por que uma alternativa foi descartada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Modelo muda poucas vezes por ano e há poucos pipelines | Mantenha nível 1 (pipeline automatizado, promoção manual) | Se há muitos pipelines ou experimentação frequente, vá ao nível 2 |
| Dados novos chegam continuamente e o mundo muda | Gatilhos de retreino por agenda e por evento de dados/degradação | Retreino sob demanda com monitoramento de idade do modelo |
| Falha de esquema de dados | Interrompa o pipeline e alerte | Desvio estatístico: dispare retreino ou investigação |
| Candidato supera a baseline offline | Siga para validação por fatias e liberação gradual | Não promova; registre o experimento |
| Candidato piora fatia crítica mesmo com média melhor | Bloqueie a promoção ou exija decisão humana documentada | Promova com canário |
| Rótulos chegam rápido | Meça qualidade online diretamente e use como gatilho | Rótulos lentos: monitore entradas e distribuição de saídas como proxy |
| Modelo muda mais devagar que a aplicação | Serviço separado ou modelo como dado carregado em tempo de execução | Modelo pequeno e estável: embutir no artefato da aplicação |
| Dúvida se há reprodutibilidade | Retreine com mesmos dados e código em ambiente limpo e compare métricas dentro de tolerância | Se divergir além da tolerância, investigue fontes de não determinismo antes de promover |
| Muitos modelos compartilham características | Armazém de características | Biblioteca versionada compartilhada |
| Sistema regulado ou de alto impacto | Aprovação humana na promoção, relatório de equidade por fatia e retenção de linhagem | Aprovação automática com limiares |

> Nota (posição minoritária): parte das fontes descreve o registro de modelos apenas como armazenamento de artefato com estágios, sem componente separado; outras o tratam como componente central do nível 2. A recomendação aqui trata o registro como obrigatório a partir do nível 1, pois reversão e auditoria dependem dele.

> Nota (posição minoritária): há quem trate o treinamento contínuo como aprendizado online e atualização por lote pequena; a posição dominante, adotada aqui, é retreinar em lotes por pipeline versionado. Detalhes em [retreinamento e aprendizado contínuo](./29-retreinamento-e-aprendizado-continuo.md).

## Checklist

**Ao planejar**

- [ ] Problema formulado com métrica de negócio, métrica offline e correlação verificada entre elas.
- [ ] Linha de base simples definida e implementada.
- [ ] Nível de maturidade alvo escolhido e justificado.
- [ ] Esquema de dados, estatísticas esperadas e política de versionamento de dados definidos.
- [ ] Registro de modelos e armazém de metadados escolhidos, com campos mínimos listados.
- [ ] Critérios de promoção (piso, catraca, fatias, equidade) escritos antes do primeiro treino.
- [ ] Estratégia de liberação gradual e de reversão definida.
- [ ] Papéis: quem aprova promoção, quem responde pelo alerta, quem decide retreino.
- [ ] Consumidores do modelo e contrato de saída identificados.
- [ ] Requisitos de privacidade e conformidade aplicados ao pipeline de dados (ver [privacidade e governança](./25-privacidade-e-governanca-de-dados-em-ia.md)).

**Ao revisar**

- [ ] Dado um modelo em produção, é possível recuperar commit, dados, parâmetros, ambiente e métricas?
- [ ] Treino reproduz o resultado dentro da tolerância declarada?
- [ ] Teste de equivalência treino-serving existe e roda no pipeline.
- [ ] Conjunto de teste final nunca foi usado em ajuste.
- [ ] Validação por fatias e comparação contra o modelo atual constam do relatório de promoção.
- [ ] Testes do pipeline cobrem características, especificação do modelo e integração.
- [ ] Reversão foi exercitada, não apenas documentada.
- [ ] Rubrica de prontidão aplicada; menor grupo identificado e com plano.
- [ ] Características sem valor e caminhos experimentais mortos removidos.
- [ ] Monitoramento de idade do modelo, dados de entrada, estabilidade numérica e regressão de desempenho computacional ativo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Modelo em produção veio de caderno; ninguém sabe com que dados foi treinado | Pipeline automatizado + registro + metadados de execução obrigatórios |
| Métrica melhora offline, negócio não se move | Verificar correlação offline-online; revisar a formulação do problema |
| Serviço de predição se comporta diferente da avaliação | Teste de equivalência; empacotar pré-processamento com o modelo; armazém de características |
| Promoção decidida por média global | Validação por fatias e catraca contra o modelo atual |
| Hiperparâmetros ajustados no conjunto de teste | Separar validação e teste; teste reservado só para a avaliação final |
| Modelo não retreinado há meses, sem alerta | Monitorar idade e degradação; gatilhos de retreino |
| Cada mudança no modelo quebra um consumidor desconhecido | Declarar consumidores; contrato de saída versionado |
| Dezenas de scripts de cola e pipelines ad hoc | Consolidar em pipeline modular único; reduzir código de cola |
| Caminhos experimentais antigos no código de produção | Remover; mover experimentos para ramificações registradas |
| Reversão exige retreinar | Manter versões anteriores no registro e pontos de reversão exercitados |
| Equipe de ciência e de engenharia "jogam por cima do muro" | Contrato de entrega (artefato + relatório de validação), propriedade compartilhada do pipeline |
| Alerta de dados ignorado por ruído | Ajustar limiares; alertar apenas por invariantes de dados relevantes |
| Retreino automático promove sozinho um modelo pior | Mesmo portão de validação em todo retreino, automatizado ou não |

## Exemplo agnóstico

Pipeline de treino e portão de promoção, em pseudocódigo.

```
pipeline treinar_e_promover(gatilho):
    dados   = obter_instantaneo(fonte, versao_alvo)          # identificador imutável
    relatorio_dados = validar(dados, esquema_esperado, estatisticas_referencia)
    se relatorio_dados.erro_de_esquema: abortar_e_alertar()
    se relatorio_dados.desvio_estatistico e nao liberado_por_pessoa(dados.id): marcar_para_investigacao(); parar()

    # corte por tempo: treino até T1, validação (T1, T2], teste final (T2, T3]
    # T2 é posterior ao último dado usado no treino do modelo em produção
    divisao = dividir_por_tempo(dados, T1, T2, T3)
    caract  = extrair_caracteristicas(divisao, definicao_versionada)
    candidato = treinar(caract.treino, hiperparametros, semente)

    # fase 1, seleção: a validação já foi usada para escolher, então é otimista e não decide promoção
    se avaliar(candidato, caract.validacao) < minimo_para_seguir: registrar("reprovado na validação"); parar()

    # fase 2, decisão: os três modelos nos mesmos exemplos do teste final, uma única vez por candidato
    metricas  = avaliar(candidato, caract.teste_final)
    por_fatia = avaliar_por_fatia(candidato, caract.teste_final, fatias_criticas)
    d_atual   = diferenca_pareada(candidato, modelo_em_producao, caract.teste_final)
    d_base    = diferenca_pareada(candidato, linha_de_base_simples, caract.teste_final)

    execucao = registrar_metadados(
        codigo = commit_atual, dados = dados.id, esquema = dados.esquema,
        hiperparametros, semente, ambiente = imagem_id,
        metricas, por_fatia, modelo_anterior = modelo_em_producao.id, gatilho)

    ok = metricas.principal >= piso_absoluto
         e ic_inferior(d_atual) >= -tolerancia_regressao          # não inferioridade: tópico 08, regra 39
         e ic_inferior(d_base) > margem_minima
         e todas(f.valor >= piso_fatia[f] para f em por_fatia)
         e teste_equivalencia_treino_serving(candidato)
         e teste_compatibilidade_interface(candidato)
    se nao ok: registrar(execucao, "reprovado"); parar()

    pacote = empacotar(candidato, pre_processamento, pos_processamento,
                       dependencias, assinatura)
    versao = registro.publicar(pacote, estagio="candidato", linhagem=execucao.id)

    aprovacao = (ambiente == "producao") ? aprovacao_humana(versao, relatorio) : automatica
    se aprovacao != APROVADO: registrar(execucao, "não aprovado"); parar()
    implantar_gradual(versao, modo="sombra"→"canario"→"total",
                      reverter_se = monitor.regressao(versao))
```

Esquema mínimo do registro (neutro):

```
modelo_versao(id, nome, versao, estagio, caminho_artefato, assinatura,
              commit_codigo, id_conjunto_dados, esquema_dados_hash,
              hiperparametros, semente, imagem_ambiente,
              metricas_globais, metricas_por_fatia, modelo_anterior_id,
              executado_por, executado_em, aprovado_por, aprovado_em)
```

## Referências

**Livros**

- Chip Huyen, *Designing Machine Learning Systems* (O'Reilly, 2022), caps. 6 a 10 (desenvolvimento e avaliação offline, implantação, mudança de distribuição e monitoramento, aprendizado contínuo e teste em produção, infraestrutura e MLOps) — (não aberto: citado por conhecimento consolidado; página da editora retornou 403) — embasa: etapas do ciclo, avaliação offline e online, retreinamento; confirmado por Google Cloud, ml-ops.org e Fowler abaixo.

**Artigos/papers**

- Kreuzberger, Kühl, Hirschl, *Machine Learning Operations (MLOps): Overview, Definition, and Architecture* — https://arxiv.org/abs/2205.02302 — embasa: definição de MLOps, princípios, componentes, papéis e fluxo (apenas resumo aberto).
- Shankar, Garcia, Hellerstein, Parameswaran, *Operationalizing Machine Learning: An Interview Study* — https://arxiv.org/abs/2209.09125 — embasa: variáveis velocidade, validação e versionamento; ciclo contínuo de coleta, experimentação, avaliação em etapas e monitoramento (apenas resumo aberto).
- Breck et al., *The ML Test Score: A Rubric for ML Production Readiness and Technical Debt Reduction* — https://research.google/pubs/the-ml-test-score-a-rubric-for-ml-production-readiness-and-technical-debt-reduction/ — embasa: 28 testes e necessidades de monitoramento (página com resumo); lista dos testes por grupo conferida em https://laszlo.substack.com/p/article-review-the-ml-test-score. A regra de pontuação pela menor seção vem do conhecimento do paper e não foi confirmada nas páginas abertas.
- Sculley et al., *Hidden Technical Debt in Machine Learning Systems* — https://papers.nips.cc/paper_files/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf — embasa: categorias de dívida técnica (lista confirmada pelo resumo; texto completo não extraível; demais detalhes por conhecimento consolidado).

**Blogs**

- Sato, Wider, Windheuser, *Continuous Delivery for Machine Learning* — https://martinfowler.com/articles/cd4ml.html — embasa: três eixos de mudança (código, dados, modelo), pipelines de dados/ML/implantação, versionamento, padrões de implantação (embutido, serviço, modelo como dado), testes antes da promoção, monitoramento.

**Sites/guias de referência**

- Google Cloud, *MLOps: Continuous delivery and automation pipelines in machine learning* — https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning — embasa: níveis 0, 1 e 2, validação de dados e de modelo, armazém de metadados, armazém de características, gatilhos, testes de CI/CD.
- ml-ops.org, *MLOps Principles* — https://ml-ops.org/content/mlops-principles — embasa: versionamento, testes de dados/modelo/infraestrutura, reprodutibilidade, monitoramento, três níveis de automação.
