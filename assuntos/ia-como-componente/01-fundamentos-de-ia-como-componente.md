---
assunto: ia-como-componente
topico: fundamentos-de-ia-como-componente
resumo: "Como tratar um modelo estatístico como componente de sistema: contrato probabilístico, critérios para escolher modelo, regras ou híbrido, tipos de componente, dívida técnica própria e isolamento atrás de fronteira."
quando_ler: "antes de decidir se uma funcionalidade usa modelo, ao desenhar a fronteira de um componente de IA, ou ao colocar um modelo no caminho crítico de um produto"
relacionados: [ia-como-componente/02-nao-determinismo-e-modos-de-falha-de-modelos, ia-como-componente/03-integracao-com-modelos-de-linguagem, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/20-fallback-roteamento-e-confiabilidade-de-inferencia, ia-como-componente/26-ciclo-de-vida-de-modelos-de-aprendizado-de-maquina, ia-como-componente/31-antipadroes-e-criterios-de-decisao-em-ia]
---
# Fundamentos de IA como componente de sistema

## Conceitos

**Componente de IA.** Parte do sistema cujo comportamento é aprendido de dados (ou herdado de um modelo pré-treinado), não escrito como lógica explícita. A entrada é mapeada para uma saída por uma função estatística: a saída é uma estimativa, não uma derivação. Ele roda dentro de um sistema comum (rede, armazenamento, filas, interface) e herda todos os problemas de engenharia de software, mais problemas próprios.

**Contrato probabilístico.** Um componente determinístico promete "para a entrada X, a saída é Y". Um componente de IA promete, no máximo, "para a distribuição de entradas D, a saída é aceitável com taxa de acerto p, medida em tal conjunto de avaliação". Consequências:

- Erro é propriedade normal do componente, não defeito a eliminar. O desenho do sistema precisa de taxa de erro aceitável, custo por tipo de erro e caminho de tratamento do erro.
- Não existe teste unitário que prove corretude; existe avaliação estatística sobre amostras (ver [avaliação de sistemas de IA](./08-avaliacao-de-sistemas-de-ia.md)).
- A mesma entrada pode produzir saídas diferentes ou mudar de saída após atualização do modelo (ver [não determinismo e modos de falha](./02-nao-determinismo-e-modos-de-falha-de-modelos.md)).

**Propriedades que quebram premissas usuais de engenharia de software.**

| Premissa usual | O que acontece com modelo |
|---|---|
| Comportamento especificado antes de construir | O comportamento é descoberto por medição; a "especificação" é um conjunto de exemplos e métricas. Modelo é usado exatamente onde o comportamento não cabe em lógica explícita. |
| Módulos encapsulam e isolam mudanças | Mudar qualquer entrada, parâmetro ou dado de treino pode alterar o comportamento inteiro (princípio "mudar qualquer coisa muda tudo"). |
| Código é a única fonte de verdade | Dados de treino, rótulos e pesos também determinam o comportamento e precisam de versionamento e dono. |
| Sem mudança de código, sem mudança de comportamento | O mundo muda (distribuição dos dados); o comportamento efetivo degrada sem nenhum deploy. |
| Falha é visível (exceção, código de erro) | Falha é silenciosa: resposta bem formada e errada. |
| Dependência é versionada e estável | O fornecedor do modelo pode atualizar, descontinuar ou alterar custo, limite e política sem aviso proporcional. |
| Saída reproduzível em teste | Reprodutibilidade parcial ou nula; testes viram avaliações com tolerância. |
| Código dependente é detectável por análise estática | Consumidores e dependências de dados são difíceis de enumerar sem ferramenta própria. |

**Dependência de dados.** O modelo depende de dados em três momentos: treino (ou adaptação), entrada em produção (features, contexto, documentos recuperados) e feedback (rótulos, correções, cliques). Dependência de dado custa mais que dependência de código porque o compilador e a análise estática não a enxergam.

**Dependência de fornecedor.** Quando o modelo é consumido como serviço externo, ele é uma dependência de terceiros com latência, custo, quota, política de uso, ciclo de vida de versões e dados que saem do perímetro. Quando é hospedado internamente, a dependência passa a ser de infraestrutura e de pessoal. Nos dois casos o contrato precisa ser tratado como instável.

**Tipos de componente e onde se encaixam.**

| Tipo | Entrada → saída | Papel típico na arquitetura | Cuidados centrais |
|---|---|---|---|
| Modelo preditivo clássico (classificação, regressão, ranqueamento, detecção de anomalia, previsão de série) | Atributos estruturados → rótulo ou número, com escore | Decisão ou priorização dentro de um fluxo: aprovar, ordenar, estimar, alertar | Dados rotulados, deriva, calibração de limiar, treino e serving consistentes (ver [ciclo de vida](./26-ciclo-de-vida-de-modelos-de-aprendizado-de-maquina.md), [drift](./28-drift-e-monitoramento-de-modelos.md)) |
| Modelo de linguagem (gerativo) | Texto/contexto → texto (ou chamada estruturada) | Interpretar, gerar, resumir, extrair, orquestrar passos; fronteira de linguagem natural | Não determinismo, saída livre, injeção via entrada, custo por volume de texto (ver [integração](./03-integracao-com-modelos-de-linguagem.md), [prompt injection](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md)) |
| Modelo de embeddings | Conteúdo → vetor numérico | Representação para busca por similaridade, agrupamento, deduplicação, recomendação; peça de infraestrutura, não produto final | Vetores só são comparáveis dentro do mesmo modelo/versão; reindexação ao trocar (ver [embeddings e busca vetorial](./11-embeddings-e-busca-vetorial.md)) |

Estes tipos se combinam: embeddings alimentam a recuperação, o modelo de linguagem gera a resposta, um modelo preditivo ranqueia ou classifica (ver [RAG](./12-geracao-aumentada-por-recuperacao.md) e [agentes](./14-arquiteturas-de-agentes.md)).

**Dívida técnica específica.** Sistemas com aprendizado de máquina têm toda a dívida de software comum mais um conjunto adicional que vive no nível do sistema, não do código. Formas conhecidas:

| Forma | Definição |
|---|---|
| Entrelaçamento (CACE) | Sinais se misturam no modelo; alterar a distribuição, adicionar ou remover uma entrada altera o papel de todas as outras. Melhorias não se isolam. |
| Cascata de correção | Modelo B treinado sobre a saída do modelo A para corrigir um caso ligeiramente diferente. Cria dependência e pode travar melhorias de A. |
| Consumidores não declarados | A saída do modelo é lida por sistemas que ninguém registrou (arquivos, logs, endpoints abertos). Mudar o modelo quebra consumidores invisíveis. |
| Dependências de dados instáveis | Entradas produzidas por outro sistema ou outro modelo que muda ao longo do tempo sem aviso. |
| Dependências de dados subutilizadas | Entradas legadas, agrupadas ou de ganho marginal que tornam o sistema vulnerável sem benefício. |
| Laços de realimentação | O modelo influencia os dados que o treinam (direto) ou interage com outro sistema pelo mundo (oculto). Comportamento difícil de prever antes do lançamento. |
| Código de cola | Grande quantidade de código para acomodar um pacote genérico; prende o sistema às peculiaridades desse pacote. |
| Selva de pipelines | Preparação de dados crescida por acréscimos: raspagens, junções, amostragens e arquivos intermediários sem desenho de conjunto. |
| Caminhos experimentais mortos | Ramos experimentais deixados no código de produção; complexidade e risco crescem exponencialmente. |
| Dívida de abstração | Ausência de interfaces firmes para dados, modelos e predições; as fronteiras se confundem. |
| Dívida de configuração | Configuração (features, janelas de dados, hiperparâmetros) maior que o código e sem revisão ou verificação. |
| Limiares fixos em mundo dinâmico | Limiares escolhidos à mão que ficam inválidos quando o modelo ou o mundo muda. |

Para modelos de linguagem consumidos como serviço soma-se: dívida de prompts (texto como código sem versão nem teste), dívida de avaliação (sem conjunto de casos, toda mudança é fé) e dívida de fornecedor (acoplamento a um modelo específico). Ver [versionamento de prompts e modelos](./07-versionamento-de-prompts-e-modelos.md).

**Fronteira de componente de IA.** Interface estável entre o resto do sistema e o modelo, que expõe um contrato próprio (entrada tipada, saída tipada com escore/confiança, erros explícitos, metadados de versão) e esconde o modelo concreto. É a aplicação do princípio de encapsulamento a um componente cuja implementação muda por razões não controladas.

**Escopo deste tópico.** Detalhes de cada técnica estão nos tópicos seguintes; teoria de treinamento está fora do assunto; atributos de qualidade e análise de trade-offs em geral estão em [planejamento e requisitos](../planejamento-e-requisitos/); estilos de arquitetura estão em [arquitetura e estilos](../arquitetura-e-estilos/).

**Mapa do assunto.**

- Natureza do componente: [02](./02-nao-determinismo-e-modos-de-falha-de-modelos.md), [30](./30-ia-responsavel.md), [31](./31-antipadroes-e-criterios-de-decisao-em-ia.md).
- Modelos de linguagem: [03](./03-integracao-com-modelos-de-linguagem.md), [04](./04-saidas-estruturadas-e-validacao-de-respostas.md), [05](./05-engenharia-de-prompts-e-de-contexto.md), [06](./06-escolha-e-adaptacao-de-modelos.md), [07](./07-versionamento-de-prompts-e-modelos.md).
- Avaliação: [08](./08-avaliacao-de-sistemas-de-ia.md), [09](./09-modelo-como-juiz-e-avaliacao-humana.md), [10](./10-avaliacao-online-e-feedback-em-producao.md).
- Conhecimento e ação: [11](./11-embeddings-e-busca-vetorial.md), [12](./12-geracao-aumentada-por-recuperacao.md), [13](./13-uso-de-ferramentas-por-modelos.md), [14](./14-arquiteturas-de-agentes.md), [15](./15-memoria-e-estado-de-agentes.md), [16](./16-sistemas-multiagente.md), [17](./17-supervisao-humana-e-controle-de-autonomia.md).
- Segurança e confiabilidade: [18](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md), [19](./19-guardrails-de-entrada-e-saida.md), [20](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md).
- Custo, desempenho e operação: [21](./21-custo-por-token-e-economia-de-inferencia.md), [22](./22-latencia-e-vazao-de-inferencia.md), [23](./23-observabilidade-de-aplicacoes-de-ia.md).
- Produto e governança: [24](./24-experiencia-de-produto-com-ia.md), [25](./25-privacidade-e-governanca-de-dados-em-ia.md).
- Modelos próprios em produção: [26](./26-ciclo-de-vida-de-modelos-de-aprendizado-de-maquina.md), [27](./27-serving-de-modelos-em-producao.md), [28](./28-drift-e-monitoramento-de-modelos.md), [29](./29-retreinamento-e-aprendizado-continuo.md).

## Regras

1. **DEVE** justificar o uso de modelo contra a alternativa de regras ou heurística, por escrito, antes de construir. Porque: uma heurística simples costuma entregar boa parte do ganho, com custo de manutenção menor e comportamento explicável.
2. **DEVE** definir a métrica de sucesso, o conjunto de avaliação e a linha de base (a regra ou o processo atual) antes de treinar, escolher ou integrar o modelo. Porque: sem linha de base não há como saber se o modelo agrega valor, e sem métrica toda mudança é opinião.
3. **DEVE** tratar o componente de IA como dependência não confiável: validar a saída na fronteira, impor limites de tempo, volume e ação, e tratar erro explícito. Porque: a falha típica é uma resposta bem formada e errada, que nenhum mecanismo comum de exceção captura.
4. **DEVE** isolar o componente atrás de uma interface própria do sistema (contrato de entrada, de saída e de erro), sem expor tipos, parâmetros ou formatos do fornecedor ao restante do código. Porque: permite trocar de modelo, de fornecedor ou voltar para regras sem reescrever os consumidores.
5. **DEVE** prever um caminho degradado para quando o modelo estiver errado, lento, indisponível ou desligado: regra de reserva, resposta em cache, fila para revisão humana ou recurso desativado. Porque: modelo no caminho crítico sem alternativa transforma incidente do fornecedor ou degradação de qualidade em indisponibilidade do produto.
6. **DEVE** incluir um mecanismo de desligamento (chave de funcionalidade) que desative o componente sem novo deploy. Porque: erros de comportamento aparecem em produção e a resposta mais rápida é remover o modelo do caminho.
7. **DEVE** registrar a versão do modelo, do prompt ou da configuração, e dos dados usados em cada saída persistida ou decisão tomada. Porque: sem essa linhagem não se reproduz nem se explica uma decisão passada, e a regressão não se localiza.
8. **DEVE** declarar os consumidores da saída do modelo (registro explícito, acesso controlado, contrato versionado). Porque: consumidores não declarados prendem o modelo e transformam toda melhoria em risco.
9. **DEVE** tratar a decisão de colocar o modelo no caminho crítico como decisão de arquitetura com dono, registrada (ver [decisões e documentação](../decisoes-e-documentacao/)). Porque: ela fixa custo, risco e dívida por longo prazo.
10. **DEVERIA** começar pela solução mais simples que atende o requisito: regra, depois modelo pré-existente consumido como serviço, depois adaptação, e só por último treino próprio. Porque: cada degrau de sofisticação custa ordens de grandeza mais esforço e dívida.
11. **DEVERIA** usar as regras e heurísticas existentes como entrada ou como barreira do modelo, e não descartá-las. Porque: regras codificam conhecimento de domínio e restrições de negócio que o modelo não garante.
12. **DEVERIA** manter a política de negócio (limites, permissões, valores máximos, bloqueios) em código determinístico separado do modelo. Porque: o modelo estima, a política decide; misturar os dois impede auditar e mudar a política sem retreinar.
13. **DEVERIA** preferir o menor e mais simples modelo que atinge a meta, com saída interpretável quando a depuração e a auditoria importarem. Porque: custo, latência e capacidade de investigar defeitos crescem com a complexidade.
14. **DEVERIA** separar o teste da infraestrutura (dados chegam, serving reproduz o resultado do treino) do teste da qualidade do modelo. Porque: a maior parte dos defeitos de sistemas com modelo está no encanamento, não no algoritmo.
15. **DEVERIA** versionar sinais de entrada produzidos por outros sistemas e congelar cópia até que a nova versão seja avaliada. Porque: "melhorias" silenciosas em entradas degradam o consumidor de modo difícil de diagnosticar.
16. **DEVERIA** revisar periodicamente entradas de dados e ramos experimentais, removendo o que não contribui (avaliação por remoção de uma entrada por vez). Porque: dependências subutilizadas e caminhos mortos só trazem risco.
17. **DEVERIA** tratar configuração do componente (features, janelas, limiares, parâmetros de inferência) como código: repositório, revisão, diferença visível entre versões. Porque: em sistemas maduros a configuração supera o código em volume e erro de configuração é caro.
18. **EVITAR** modelo onde um erro único e irreversível é inaceitável e não há revisão humana nem barreira determinística. Porque: o contrato é estatístico; sempre haverá erro.
19. **EVITAR** treinar ou hospedar modelo próprio antes de validar o valor do produto com uma alternativa mais barata. Porque: infraestrutura de treino e serving é custo fixo alto sobre uma hipótese não testada.
20. **EVITAR** encadear um modelo corretivo sobre a saída de outro. Porque: cria cascata de correção; é melhor incorporar o caso ao modelo original ou assumir um modelo separado.
21. **EVITAR** colocar ramos experimentais no código de produção sem prazo de remoção. Porque: a complexidade das combinações cresce de modo explosivo e o histórico mostra falhas graves por ramos obsoletos.
22. **EVITAR** deixar o modelo atualizar-se sozinho a partir de seus próprios resultados sem aleatorização, isolamento ou verificação. Porque: laços de realimentação enviesam os dados de treino e são difíceis de enxergar.

## Decisões

**Regras, modelo ou híbrido**

| Se | Faça | Senão |
|---|---|---|
| A lógica cabe em regras que um especialista consegue enumerar, e o conjunto muda pouco | Use regras determinísticas | Considere modelo |
| O comportamento desejado não se descreve em regras (percepção, linguagem natural, padrões sutis, muitos fatores correlacionados) | Use modelo | Use regras |
| Há exigência de decisão exata, auditável e reproduzível (cálculo financeiro, autorização, conformidade legal) | Use regras; modelo só sugere ou prioriza | Modelo pode decidir com barreira de política |
| Não há dados suficientes nem representativos, nem linha de base medida | Lance com heurística e instrumente a coleta de dados | Avalie modelo contra a heurística medida |
| A heurística existente ficou complexa, frágil e cheia de exceções, e há dados | Migre para modelo, mantendo a heurística como entrada ou fallback | Mantenha a heurística |
| A tarefa é gerar, resumir, extrair ou classificar texto livre | Use modelo de linguagem com validação de saída | Considere modelo preditivo clássico se a saída é um rótulo de conjunto fechado e há dados rotulados |
| A entrada é estruturada, o alvo é um número ou rótulo e há histórico rotulado | Use modelo preditivo clássico | Use regras ou modelo de linguagem conforme o caso |
| É preciso similaridade, busca por significado, deduplicação ou recomendação | Use embeddings com índice de vizinhos | Use busca lexical se termos exatos bastam |
| Regras cobrem a maioria dos casos e o resto é ambíguo | Híbrido: regras para o caso claro, modelo para a cauda, humano para o incerto | Regras puras |
| Erro tem custo alto e a precisão não é perfeita | Híbrido com barreira determinística e revisão humana | Modelo autônomo só se o custo do erro for baixo |

**Posição no sistema**

| Se | Faça | Senão |
|---|---|---|
| O resultado do modelo não é essencial (sugestão, enriquecimento, ordenação) | Coloque fora do caminho crítico; falha degrada para o padrão sem modelo | Prossiga para a próxima linha |
| O modelo precisa decidir no fluxo principal | Caminho crítico com limite de tempo, fallback, desligamento e validação de saída | Torne-o assíncrono se o usuário não precisa da resposta imediata |
| A resposta pode esperar | Processe de forma assíncrona (lote ou fila) e armazene o resultado | Online, com orçamento de latência explícito |
| Os mesmos dados de entrada se repetem | Cache de resultado com chave segura e invalidação por versão do modelo | Sem cache |

**Origem do modelo**

| Se | Faça | Senão |
|---|---|---|
| Existe modelo pronto, consumido como serviço, que cumpre o requisito | Consuma como serviço atrás da fronteira | Avalie hospedagem própria |
| Há restrição de privacidade, custo em escala, latência ou controle que o serviço não atende | Hospede modelo aberto ou próprio | Mantenha o serviço |
| Os resultados do modelo pronto não bastam e há dados de qualidade | Adapte (instruções e contexto primeiro, depois ajuste fino) | Treine do zero apenas com dados e justificativa fortes (ver [escolha e adaptação de modelos](./06-escolha-e-adaptacao-de-modelos.md)) |
| A capacidade não diferencia o negócio | Compre ou reuse | Construa só o que dá vantagem competitiva |

> Nota (posição minoritária): parte da literatura de práticas de ML recomenda migrar para modelo cedo, assim que houver dados, porque heurísticas complexas são difíceis de manter e modelos são mais fáceis de atualizar. A posição dominante, adotada aqui, é começar sem modelo quando uma heurística entrega a maior parte do ganho, e migrar quando há dados, linha de base medida e a complexidade da heurística passa a custar mais que a do modelo.

> Nota (posição minoritária): alguns autores defendem que a fronteira de abstração perfeita é inatingível com modelos, porque o modelo é usado justamente onde o comportamento não pode ser especificado. A posição adotada é a prática, não a perfeita: fronteira de contrato, validação e versionamento reduzem o acoplamento, mesmo sem eliminá-lo.

**Perguntas antes de colocar o modelo no caminho crítico**

| Pergunta | Se a resposta for "não" ou "não sei" |
|---|---|
| Existe linha de base sem modelo, medida? | Medir primeiro; o ganho do modelo é desconhecido |
| Há métrica e conjunto de avaliação representativos da produção? | Construir antes de integrar (ver [avaliação](./08-avaliacao-de-sistemas-de-ia.md)) |
| Qual a taxa de erro aceitável e o custo de cada tipo de erro? | Definir com o dono do produto; sem isso não há critério de liberação (ver [planejamento e requisitos](../planejamento-e-requisitos/)) |
| O que acontece quando o modelo erra, atrasa ou some? | Projetar fallback e desligamento (ver [fallback e confiabilidade](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md)) |
| Há barreira determinística para ações irreversíveis? | Adicionar política em código e supervisão humana (ver [supervisão humana](./17-supervisao-humana-e-controle-de-autonomia.md)) |
| Quem é dono do modelo, dos dados e do alerta de degradação? | Atribuir dono antes de liberar |
| Os dados enviados ao modelo podem sair do perímetro? | Tratar privacidade e governança (ver [privacidade](./25-privacidade-e-governanca-de-dados-em-ia.md)) |
| Qual o custo por requisição em volume real e a latência no percentil alto? | Estimar (ver [custo](./21-custo-por-token-e-economia-de-inferencia.md), [latência](./22-latencia-e-vazao-de-inferencia.md)) |
| A experiência do usuário tolera erro e incerteza? | Projetar a interface para o erro (ver [experiência de produto](./24-experiencia-de-produto-com-ia.md)) |
| Como detectar degradação em produção, sem rótulo imediato? | Definir monitoramento e feedback (ver [observabilidade](./23-observabilidade-de-aplicacoes-de-ia.md), [avaliação online](./10-avaliacao-online-e-feedback-em-producao.md)) |
| Como trocar de modelo ou de fornecedor sem reescrever consumidores? | Introduzir a fronteira de contrato |

## Checklist

**Ao planejar**

- [ ] O problema foi enunciado como entrada, saída, métrica e custo de cada tipo de erro.
- [ ] Existe alternativa sem modelo (regra, heurística, processo manual) e ela foi medida como linha de base.
- [ ] A decisão regras × modelo × híbrido está registrada com o motivo.
- [ ] O tipo de componente foi escolhido (preditivo, de linguagem, embeddings) e seu lugar na arquitetura está desenhado.
- [ ] O conjunto de avaliação, a meta de qualidade e o critério de liberação estão definidos.
- [ ] A fronteira do componente tem contrato de entrada, saída (com confiança e versão) e erro.
- [ ] Há fallback, limite de tempo, limite de custo e chave de desligamento.
- [ ] A política de negócio e as ações irreversíveis ficam em código determinístico ou com aprovação humana.
- [ ] Dados de treino, contexto e feedback têm origem, dono, retenção e base de privacidade definidos.
- [ ] Os consumidores previstos da saída do modelo estão listados.
- [ ] Há dono nomeado para o modelo, os dados e o alerta de degradação.
- [ ] O custo em volume real e a latência no percentil alto foram estimados.
- [ ] A estratégia de saída do fornecedor (troca de modelo, retorno às regras) está descrita.

**Ao revisar**

- [ ] Nenhum tipo, parâmetro ou formato do fornecedor vaza para fora da fronteira.
- [ ] A saída do modelo é validada (formato, faixa, consistência) antes de ser usada.
- [ ] O fluxo com o componente desligado ou falhando foi testado.
- [ ] Cada decisão ou saída persistida registra versão do modelo, do prompt/configuração e dos dados.
- [ ] Não há consumidores não declarados da saída (logs, arquivos, endpoints abertos).
- [ ] Entradas vindas de outros sistemas são versionadas ou monitoradas contra mudança silenciosa.
- [ ] Não há modelo corretivo encadeado sobre a saída de outro modelo.
- [ ] Não há ramos experimentais mortos nem configuração sem revisão.
- [ ] Limiares de decisão têm processo de recalibração.
- [ ] Existe monitoramento de qualidade, não apenas de disponibilidade.
- [ ] A avaliação roda automaticamente a cada mudança de modelo, prompt, dado ou configuração.
- [ ] A dívida assumida deliberadamente está registrada, com plano de pagamento.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Modelo escolhido antes de formular o problema ou medir uma regra simples | Voltar à linha de base: medir regra, depois decidir |
| Funcionalidade com modelo sem métrica, sem conjunto de avaliação e sem dono | Definir métrica e avaliação; sem elas não liberar |
| Chamada ao modelo espalhada pelo código, com tipos e parâmetros do fornecedor | Concentrar em um adaptador atrás de interface própria |
| Falha do modelo derruba a tela ou o fluxo inteiro | Limite de tempo, fallback e degradação graciosa |
| Saída do modelo usada como verdade sem validação (executa ação, grava no banco, repassa ao usuário) | Validar na fronteira; ação irreversível exige política e aprovação |
| Regras de negócio embutidas no texto de instruções ao modelo | Mover para código determinístico; o modelo recebe só o que precisa estimar |
| Modelo corrige o modelo, em camadas | Incorporar o caso ao modelo original ou separar o problema |
| Qualquer pessoa consome a predição pelo log ou por arquivo | Registrar consumidores, restringir acesso, publicar por interface versionada |
| Melhoria numa feature de entrada "quebra" o modelo sem aviso | Versionar a entrada, congelar até avaliar, monitorar distribuição |
| Pipeline de preparação com dezenas de passos sem dono nem testes | Redesenhar com visão de conjunto; testar de ponta a ponta |
| Cada experimento vira um `if` no código de produção | Ambiente de experimento separado; remover ramos por prazo |
| Limiar de decisão fixado à mão e esquecido | Calibrar em dados de validação e reavaliar a cada nova versão |
| Sistema "funciona na demonstração" e nunca é medido em produção | Avaliar em amostras reais e monitorar continuamente |
| Equipes de pesquisa e engenharia separadas, modelo tratado como caixa-preta | Equipe mista, contrato explícito e responsabilidade conjunta |
| O modelo retreina com os dados que ele mesmo gerou | Reservar tráfego aleatório, isolar dados, verificar o laço |
| Treino de modelo próprio antes de validar valor com alternativa mais simples | Começar por regras ou serviço pronto; treinar só com evidência |
| Interface prometendo exatidão e sem caminho de correção | Projetar para o erro (ver [experiência de produto](./24-experiencia-de-produto-com-ia.md)) |

## Exemplo agnóstico

Fronteira de componente de IA com política determinística, fallback e desligamento. O consumidor conhece só o contrato; o modelo é um detalhe de implementação trocável.

```
// Contrato do componente (o restante do sistema só conhece isto)
tipo Pedido      = { id, entrada_tipada }
tipo Resultado   = { rotulo, confianca: 0..1, origem: "modelo"|"regra"|"humano",
                     versao_modelo, versao_config, motivo_fallback? }
tipo Decisao     = { acao, resultado: Resultado }

interface Classificador:
    classificar(pedido: Pedido, prazo_ms: int) -> Decisao     // nunca lança erro do fornecedor

// Implementação com fronteira
funcao classificar(pedido, prazo_ms):                         // um só ponto de saída
    resultado = obter_resultado(pedido, prazo_ms)
    decisao   = politica_negocio.aplicar(pedido, resultado)  // determinística: limites, permissões, bloqueios
    registrar_auditoria(pedido.id, resultado, decisao)       // também em degradação e revisão humana
    return decisao

funcao obter_resultado(pedido, prazo_ms):
    se chave_desligada("classificador_modelo"):
        return regra_reserva(pedido, motivo_fallback = "desligado")   // origem = "regra"

    tente:
        bruto = adaptador_modelo.inferir(pedido, prazo = prazo_ms)   // único ponto que conhece o fornecedor
        resultado = validar(bruto)                            // formato, faixa, rótulo no conjunto permitido
    capture Timeout, ErroFornecedor, SaidaInvalida como erro:
        metricas.incrementar("fallback", motivo = erro.tipo)
        return regra_reserva(pedido, motivo_fallback = erro.tipo)

    se resultado.confianca < LIMIAR_CONFIGURADO:             // limiar versionado, recalibrado em validação
        return encaminhar_revisao_humana(pedido, resultado)  // origem = "humano", rotulo = pendente
    return resultado

// Avaliação contínua (fora do caminho crítico)
a cada mudança de modelo, instruções, dado ou configuração:
    para cada caso em conjunto_avaliacao:                    // amostras reais, com rótulos esperados
        decisao = classificar(caso.pedido, prazo_ms = P)
    se fracao(decisao.resultado.origem == "regra") > TETO_FALLBACK: falhar("o modelo não foi medido")
    comparar acerto, custo e latência com a linha de base (regra) e com a versão anterior
    bloquear liberação se a métrica ficar abaixo da meta
```

Pontos de projeto: um adaptador por modelo; o rótulo, a confiança e as versões são parte do contrato; a regra de reserva é a linha de base e o fallback; a política de negócio é determinística; toda saída passa pela política e pela auditoria, inclusive a degradada; há chave de desligamento; a liberação depende da avaliação.

## Referências

**Livros**

- Chip Huyen, *Designing Machine Learning Systems* (O'Reilly, 2022), cap. 1 (visão geral de sistemas de ML, quando usar ML, pesquisa × produção), cap. 8 (mudança de distribuição e monitoramento), cap. 11 (natureza probabilística e experiência do usuário) — https://github.com/chiphuyen/dmls-book/blob/main/summary.md — embasa: abordagem sistêmica (dados, serving, monitoramento, manutenção), ML não resolve todo problema, visão geral dos capítulos.
- Chip Huyen, *Designing Machine Learning Systems* e *AI Engineering* (O'Reilly), páginas de apresentação dos livros — https://huyenchip.com/books/ — embasa: escopo dos livros (decisões de projeto de sistemas de ML; engenharia de aplicações sobre modelos fundacionais prontos). Texto integral não aberto: capítulos citados por conhecimento consolidado e confirmados por resumo oficial do repositório do livro e pelas fontes abaixo.

**Artigos/papers**

- D. Sculley et al., *Hidden Technical Debt in Machine Learning Systems*, NIPS 2015 — https://papers.nips.cc/paper_files/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf — embasa: erosão de fronteiras, entrelaçamento (CACE), cascatas de correção, consumidores não declarados, dependências de dados instáveis e subutilizadas, laços de realimentação, código de cola, selvas de pipelines, caminhos experimentais mortos, dívida de abstração, dívida de configuração, limiares fixos, monitoramento.
- Página do paper no repositório do fornecedor de pesquisa — https://research.google/pubs/hidden-technical-debt-in-machine-learning-systems/ — embasa: identificação bibliográfica (a página aberta não trazia o corpo do texto).

**Blogs**

- Eugene Yan, *Patterns for Building LLM-based Systems & Products* — https://eugeneyan.com/writing/llm-patterns/ — embasa: padrões de avaliação, recuperação, ajuste, cache, guardrails, UX defensiva e feedback como ciclo de dados.
- Yan, Bischof, Frye, Husain, Liu, Shankar, *What We Learned from a Year of Building with LLMs* — https://applied-llms.org/ — embasa: começar simples (instruções, avaliação, só depois ajuste), construir × comprar, o modelo não é o produto, fixar versões de modelo, evals e guardrails, humano no circuito.

**Sites/guias de referência**

- Martin Zinkevich, *Rules of Machine Learning: Best Practices for ML Engineering* — https://developers.google.com/machine-learning/guides/rules-of-ml — embasa: lançar sem ML quando uma heurística basta, métricas antes do modelo, usar heurísticas como entrada, testar a infraestrutura separadamente, reuso de código entre treino e serving, monitoramento de falhas silenciosas, dono por feature.
