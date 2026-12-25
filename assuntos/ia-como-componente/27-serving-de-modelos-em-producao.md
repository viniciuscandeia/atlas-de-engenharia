---
assunto: ia-como-componente
topico: serving-de-modelos-em-producao
resumo: "Como entregar predições de modelos de aprendizado de máquina clássico: lote, online ou fluxo; embutido ou serviço; consistência de atributos entre treino e inferência; implantação com risco controlado, reversão e contrato de entrada e saída."
quando_ler: "ao decidir como um modelo treinado vai ser consumido por uma aplicação, ao desenhar o caminho de atributos entre treino e inferência ou ao planejar a troca segura de uma versão de modelo em produção"
relacionados: [ia-como-componente/01-fundamentos-de-ia-como-componente, ia-como-componente/07-versionamento-de-prompts-e-modelos, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/10-avaliacao-online-e-feedback-em-producao, ia-como-componente/20-fallback-roteamento-e-confiabilidade-de-inferencia, ia-como-componente/22-latencia-e-vazao-de-inferencia, ia-como-componente/23-observabilidade-de-aplicacoes-de-ia, ia-como-componente/26-ciclo-de-vida-de-modelos-de-aprendizado-de-maquina, ia-como-componente/28-drift-e-monitoramento-de-modelos, ia-como-componente/29-retreinamento-e-aprendizado-continuo, entrega-continua, escalabilidade-e-performance, engenharia-de-dados-e-analitica, apis-e-contratos]
---
# Serving de modelos em produção

Escopo: aprendizado de máquina clássico (modelos treinados sobre atributos tabulares, séries, sinais) em produção. O ciclo completo está em [26](./26-ciclo-de-vida-de-modelos-de-aprendizado-de-maquina.md); este tópico cobre a fatia "entregar predições". Drift e monitoramento estão em [28](./28-drift-e-monitoramento-de-modelos.md); retreinamento em [29](./29-retreinamento-e-aprendizado-continuo.md). Mecânica genérica de blue/green e canary está em [entrega-continua](../entrega-continua/); escala horizontal e balanceamento em [escalabilidade-e-performance](../escalabilidade-e-performance/); processamento de streams e pipelines de dados de treino em [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/); otimização de latência de inferência em [22](./22-latencia-e-vazao-de-inferencia.md).

## Conceitos

**Predição** é a aplicação de um artefato de modelo (função aprendida + parâmetros) a um vetor de atributos para produzir uma saída (classe, escore, valor, ranking). Servir é tudo o que existe entre "o artefato foi treinado" e "o consumidor recebeu a predição": obter atributos, carregar o modelo, executar, devolver, registrar.

**Três modos de predição.**

- **Lote (batch)**: o modelo roda sobre um conjunto grande de entradas conhecidas, em agenda ou sob demanda; resultados são gravados em armazenamento e lidos depois. Sem restrição de latência por requisição; throughput e custo dominam.
- **Online (síncrono)**: o modelo roda no momento da requisição e a resposta volta ao chamador; latência por requisição é restrição de primeira classe.
- **Por fluxo (streaming)**: o modelo roda sobre eventos conforme chegam, e a predição é emitida como novo evento ou gravada. Latência de segundos, acoplamento a um motor de processamento de fluxo e a estado (janelas, agregações).

**Pré-computação.** Predizer em lote antes do pedido e servir por consulta chave→predição. Troca frescor por latência e custo previsível. É a forma "online" mais barata: a requisição vira leitura de chave.

**Atributos (features) por frescor.**

- *Em lote*: calculados em pipeline periódico sobre histórico; baratos e estáveis, porém velhos.
- *Quase tempo real*: calculados por um pipeline de fluxo e lidos no momento da predição; velhos em segundos, complexidade fora do caminho da requisição.
- *Em tempo real (na requisição)*: calculados a partir do payload e de lookups no instante da chamada; frescos, mas somam latência direta e só cabem para cálculos simples.

**Training-serving skew (inconsistência treino-inferência).** Diferença entre como um atributo é calculado/distribuído no treino e na inferência. Causas típicas: duas implementações do mesmo cálculo (uma para treino em lote, outra para o caminho online), fontes de dados distintas, tratamento de nulos ou categorias novas diferente, janela temporal diferente, vazamento de informação futura no treino. O modelo não falha com erro: degrada silenciosamente.

**Repositório de atributos (feature store).** Camada que padroniza definição, armazenamento e acesso a atributos, com duas faces: leitura em lote (histórico com consistência temporal, para treino) e leitura de baixa latência por chave (para inferência). Valor central: uma só definição de atributo para treino e serving, mais descoberta e reuso. Limite: muitos repositórios guardam valores materializados e não gerenciam o código que os calcula; é preciso verificar se a definição de cálculo também é compartilhada.

**Modelo embutido versus serviço dedicado.** *Embutido*: o artefato é carregado como biblioteca no processo da aplicação; sem salto de rede, ciclo de implantação acoplado ao da aplicação. *Serviço dedicado*: processo separado expõe o modelo por contrato de rede; ciclo de vida, escala e hardware independentes, ao custo de um salto de rede e de um componente a operar.

**Artefato servível.** Pacote versionado contendo: parâmetros do modelo, definição das transformações de entrada (ou referência versionada a elas), esquema de entrada e saída, metadados (versão dos dados de treino, métricas de avaliação, dono, data) e dependências de execução. Formato portável (representação de grafo ou de árvores independente do framework de treino) reduz acoplamento entre quem treina e quem serve.

**Servível com ciclo de vida gerenciado.** Boas plataformas separam: quem *descobre* versões (fonte), quem *carrega/descarrega* (carregador), quem *decide a política* (gerenciador) e quem *responde a clientes*. Isso permite várias versões carregadas ao mesmo tempo, rollout gradual e troca sem perda de disponibilidade.

**Estratégias de implantação de modelo.**

- *Sombra (shadow)*: a requisição vai ao modelo atual e ao candidato; só a resposta do atual é entregue; a do candidato é registrada. Risco zero para o usuário; custo de inferência aproximadamente dobra.
- *Canário*: candidato recebe pequena fração do tráfego real, que cresce se as métricas se sustentam e é cortada se não.
- *Teste A/B*: divisão aleatória e estável de tráfego entre variantes, com comparação estatística de métricas de negócio e de modelo. Exige amostra suficiente.
- *Intercalação (interleaving)*: em ranking, mistura resultados de dois modelos numa mesma lista e mede preferência do usuário; exige amostra bem menor que A/B.
- *Bandit (disputa adaptativa entre variantes)*: roteamento com estado que desloca tráfego para a variante melhor conforme os resultados chegam; mais eficiente em amostras (a literatura cita ordem de grandeza menos de dados que A/B para a mesma confiança), porém mais difícil de implementar e de auditar.

**Reversão.** Retornar o tráfego à versão anterior do modelo sem reimplantar a aplicação. Exige que a versão anterior continue carregável, que o contrato seja compatível e que os atributos que ela consome ainda existam.

**Inferência na borda/dispositivo.** Executar o modelo no dispositivo do usuário ou em nó local. Ganhos: latência sem rede, funcionamento offline, dados não saem do dispositivo, custo central menor. Custos: modelo comprimido/limitado em tamanho, heterogeneidade de hardware, distribuição de versões por atualização de cliente (ver [arquitetura-de-clientes](../arquitetura-de-clientes/)), dificuldade de observar e de reverter.

**Contrato do serviço de predição.** Interface estável entre o modelo e seus consumidores: esquema de entrada (campos, tipos, unidades, obrigatoriedade, tratamento de ausentes), esquema de saída (predição, escore/probabilidade, identificador e versão do modelo, indicador de incerteza ou de entrada fora do domínio), códigos de erro, semântica de timeout e de degradação, e compatibilidade entre versões. Conceito geral em [apis-e-contratos](../apis-e-contratos/).

## Regras

1. **DEVE** escolher o modo de predição pelo requisito de frescor e pela cardinalidade das entradas, não por preferência tecnológica: lote quando entradas são conhecidas de antemão e o valor da predição não decai em horas; online quando a entrada só existe no momento da requisição ou o contexto de sessão muda a resposta. Porque: lote é mais simples e barato, online é a única opção para entradas novas.
2. **DEVE** garantir que o código (ou a definição declarativa) que transforma dados brutos em atributos seja o mesmo no treino e na inferência, versionado junto do modelo. Porque: duas implementações divergem com o tempo e causam degradação silenciosa difícil de rastrear.
3. **DEVE** versionar o artefato servível de forma imutável, com identificador único, e registrar no resultado de cada predição a versão do modelo que a gerou. Porque: sem isso não há reprodutibilidade, atribuição de falha nem reversão confiável (ver [07](./07-versionamento-de-prompts-e-modelos.md)).
4. **DEVE** definir e validar o esquema de entrada na borda do serviço de predição, rejeitando ou sinalizando valores fora de faixa, tipos errados, atributos ausentes e categorias desconhecidas, conforme política explícita. Porque: o modelo aceita qualquer vetor numérico e responde sem erro com lixo.
5. **DEVE** expor no contrato a versão do modelo e o tratamento de falha (o que o consumidor faz sem predição: valor padrão, regra de negócio, última predição conhecida). Porque: o consumidor precisa de um caminho degradado definido (ver [20](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md)).
6. **DEVE** registrar, para uma amostra (ou todas) das predições, os atributos efetivamente usados, a predição, a versão e um identificador de correlação para juntar o desfecho real depois. Porque: é o insumo de monitoramento, de avaliação online e de retreinamento ([10](./10-avaliacao-online-e-feedback-em-producao.md), [28](./28-drift-e-monitoramento-de-modelos.md)).
7. **DEVE** manter a versão anterior do modelo carregável e roteável até a nova ser considerada estável, e ensaiar a reversão. Porque: reverter é a mitigação mais rápida de uma regressão de modelo.
8. **DEVE** validar um candidato com tráfego real (sombra, canário ou A/B) antes de promover a 100%, quando o custo de uma predição ruim é relevante. Porque: um conjunto de teste estático não prevê o comportamento sob a distribuição atual de produção.
9. **DEVE** passar o candidato por verificações automáticas antes de qualquer tráfego: compatibilidade com o ambiente de execução, teste de contrato, teste de carga (taxa e latência) e limiar de qualidade preditiva em dados reservados. Porque: falhas de integração e de desempenho são mais baratas de achar antes do tráfego.
10. **DEVERIA** preferir pré-computação (lote ou quase tempo real) com leitura por chave quando o universo de entradas é limitado e a latência alvo é muito menor que o custo do modelo. Porque: transforma inferência custosa em consulta barata e previsível.
11. **DEVERIA** colocar atributos caros ou complexos em pipelines de lote ou de fluxo e calcular em tempo real apenas atributos baratos e específicos da requisição. Porque: cálculo na requisição soma latência direta e escala mal.
12. **DEVERIA** registrar os atributos no momento da predição e reutilizá-los como dados de treino ("registrar e esperar"), quando o volume permitir. Porque: elimina por construção a divergência entre o que o modelo viu no treino e o que viu em produção, e economiza recomputação.
13. **DEVERIA** usar um repositório de atributos quando vários modelos compartilham atributos, ou quando há atributos de frescor quase tempo real que precisam de valores históricos corretos no tempo para treino. Porque: centraliza definição, dono e acordo de nível de serviço do atributo e dá consistência por construção.
14. **DEVERIA** servir como serviço dedicado quando o modelo tem ciclo de atualização próprio, hardware especializado, múltiplos consumidores ou exige rollout gradual independente da aplicação. Porque: desacopla ciclos de implantação e escala.
15. **DEVERIA** manter o serviço de predição sem estado de sessão (estado em atributos lidos por chave, não na memória do processo). Porque: permite escalar horizontalmente e trocar instâncias sem perda de contexto.
16. **DEVERIA** carregar a nova versão antes de descarregar a antiga quando a disponibilidade importa, e descarregar antes de carregar apenas quando memória é o fator limitante. Porque: evita janela sem nenhuma versão servindo.
17. **DEVERIA** incluir chave de correlação na requisição e devolvê-la na resposta, sobretudo em predição em lote. Porque: reassocia saída e entrada sem depender de ordem.
18. **EVITAR** reimplementar a lógica de atributos "para produção" separadamente da usada no treino. Porque: é a fonte mais comum de skew.
19. **EVITAR** tratar lote como sinônimo de barato: para atributos com estado em janelas deslizantes, o processamento por fluxo pode custar menos que recomputar o histórico a cada ciclo. Porque: lote recalcula dados antigos; fluxo só processa o delta.
20. **EVITAR** promover um modelo apenas por métrica offline quando o sistema tem laços de realimentação (a predição altera os dados futuros). Porque: a métrica offline não captura o efeito da própria decisão.
21. **EVITAR** retirar ou alterar semanticamente um atributo, campo de saída ou escala de escore sem versionar o contrato. Porque: consumidores não declarados quebram em silêncio.
22. **EVITAR** embutir o modelo na aplicação quando ele precisa ser reversível sem nova implantação da aplicação ou é compartilhado por vários serviços. Porque: o ciclo acoplado impede reversão rápida e gera cópias divergentes.
23. **EVITAR** modelo na borda sem mecanismo de atualização, de telemetria mínima e de versão mínima aceita. Porque: não há como corrigir nem observar uma frota de dispositivos sem ele.
24. **DEVE** registrar e verificar a idade de cada atributo lido contra o frescor declarado, com política explícita para atributo vencido (abster, valor padrão ou regra). Porque: lote atrasado ou fluxo parado alimenta o modelo com dado velho sem nenhum erro.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Entradas conhecidas de antemão e valor da predição dura horas ou mais | Predição em lote, gravar resultado, consumir por leitura | Predição online ou por fluxo |
| Entrada só existe na requisição, ou contexto de sessão muda a resposta | Predição online | Lote com pré-computação |
| Eventos contínuos, atributos com estado em janelas, resposta em segundos aceitável | Predição por fluxo (ver [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/)) | Online se precisa de resposta ao chamador |
| Universo de entradas pequeno o bastante para enumerar e só uma fração das predições será usada | Pré-computar e servir por chave; considerar online só para a cauda | Online para tudo |
| Nova entrada ou usuário anônimo sem predição pré-computada | Caminho online ou valor padrão definido | Aceitar degradação documentada |
| Atributo exige cálculo pesado | Pipeline de lote ou fluxo; leitura por chave na inferência | Calcular na requisição só se for barato |
| Vários modelos compartilham atributos, ou há atributos de fluxo que precisam de histórico consistente | Repositório de atributos com leitura em lote (treino) e por chave (serving) | Biblioteca de transformações compartilhada e versionada com o modelo |
| Repositório de atributos não gerencia o código de cálculo | Compartilhar também a definição de cálculo; testar equivalência treino × serving | Aceitar risco de skew e monitorar distribuições |
| Ciclo de atualização do modelo é mais rápido que o da aplicação, ou há vários consumidores | Serviço de inferência dedicado | Embutido |
| Latência de rede é inaceitável, uso offline ou dados não podem sair do dispositivo, e o modelo cabe após compressão | Inferência na borda | Serviço central |
| Quer risco zero ao usuário e aceita custo ~2× de inferência | Sombra | Canário |
| Quer limitar o raio de impacto e medir sob tráfego real | Canário com fração crescente e critério de corte | A/B se precisa de inferência causal |
| Precisa de conclusão estatística sobre efeito em métrica de negócio e há tráfego | A/B com divisão estável por unidade de randomização | Bandit se amostra é escassa ou custo de variante ruim é alto |
| Comparar rankers com pouca amostra | Intercalação | A/B |
| Muitas variantes ou custo alto de exposição à pior variante | Bandit, com registro da política de roteamento | A/B com poucas variantes |
| Nova versão com esquema de entrada ou saída incompatível | Nova versão de contrato, rodar as duas em paralelo, migrar consumidores | Evolução compatível (campos opcionais novos) |
| Regressão detectada após promoção | Reverter o roteamento para a versão anterior, depois investigar | Corrigir à frente apenas se a reversão não for possível |
| Memória ampla e disponibilidade crítica | Carregar nova antes de descarregar antiga | Descarregar antes de carregar |

> Nota (posição minoritária): parte da literatura (e a prática de plataformas de lote/legadas) trata a predição em lote como o padrão e a online como exceção. A posição dominante em fontes recentes é inversa na intenção: a escolha decorre do requisito de frescor, e lote é em boa parte herança de infraestrutura, não vantagem intrínseca; fluxo pode ser mais barato que lote para atributos com estado.

> Nota (posição minoritária): o guia de entrega contínua de ML de um grande provedor de nuvem menciona canário e A/B mas não sombra. Sombra é descrita em outras fontes como a forma mais segura de implantar. Adotar sombra quando o custo de duplicar inferência for aceitável.

## Checklist

**Ao planejar**

- [ ] Requisito de frescor da predição e latência alvo definidos; modo (lote, online, fluxo ou pré-computado) escolhido com justificativa.
- [ ] Origem de cada atributo classificada (lote, quase tempo real, na requisição) e dono definido.
- [ ] Definição de atributos única para treino e serving (repositório, biblioteca compartilhada ou transformação embutida no artefato).
- [ ] Decisão embutido × serviço dedicado × borda registrada com os critérios acima.
- [ ] Artefato servível: formato, esquema de entrada/saída, metadados, versão dos dados de treino e métricas incluídos.
- [ ] Contrato publicado: campos, tipos, unidades, ausentes, versão do modelo na resposta, erros, timeout, comportamento degradado do consumidor.
- [ ] Estratégia de implantação escolhida (sombra, canário, A/B, intercalação, bandit) com critério objetivo de promoção e de corte.
- [ ] Plano de reversão: versão anterior mantida, tempo-alvo de reversão, dono da decisão.
- [ ] Registro de predições com atributos, versão e chave de correlação, e plano de junção com desfechos.
- [ ] Caminho para entradas sem predição pré-computada (novo usuário, chave ausente).
- [ ] Consumidores conhecidos listados; mudança de contrato com aviso e versão.

**Ao revisar**

- [ ] Teste de equivalência: mesmos dados brutos → mesmos atributos no treino e na inferência, com tolerância declarada.
- [ ] Nenhuma lógica de atributo duplicada em duas linguagens ou bases de código sem teste cruzado.
- [ ] Atributos usados no treino não incluem informação disponível só depois do momento da predição.
- [ ] Validação de esquema na borda do serviço; política para valores inválidos documentada e testada.
- [ ] Versão do modelo presente em respostas e em logs.
- [ ] Teste de carga (taxa e latência) e teste de contrato rodaram antes do primeiro tráfego.
- [ ] Reversão foi exercitada em ambiente de teste, não só descrita.
- [ ] Sombra/canário/A/B tem tamanho de amostra e duração suficientes para a conclusão pretendida.
- [ ] Serviço sem estado de sessão em memória; recursos e política de carga/descarga de versões definidos.
- [ ] Modelos na borda têm canal de atualização, versão mínima aceita e telemetria.
- [ ] Alertas de distribuição de atributos e de predições ligados ao monitoramento de [28](./28-drift-e-monitoramento-de-modelos.md).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Métrica offline boa e resultado ruim em produção, sem erros nos logs | Suspeitar de skew: comparar distribuições de atributos treino × serving; unificar a definição de atributos |
| Equipe "reescreve" a lógica de atributos para o caminho online | Compartilhar uma única definição; teste de equivalência; ou transformação embutida no artefato |
| Modelo entregue como arquivo solto via cópia manual, sem versão nem metadados | Artefato imutável versionado em registro, com esquema e métricas |
| Resposta do serviço sem versão do modelo | Incluir versão e identificador de correlação em toda resposta e log |
| Serviço aceita qualquer vetor e devolve um escore | Validar esquema e domínio na borda; sinalizar entrada fora de domínio |
| Todas as predições feitas online mesmo com universo enumerável e baixa taxa de uso | Pré-computar e servir por chave |
| Lote noturno único para algo que perde valor em minutos | Quase tempo real ou online, com atributos de fluxo |
| Atributo complexo calculado dentro da requisição, latência cresce com a carga | Mover para pipeline assíncrono e ler por chave |
| Troca de modelo direta para 100% do tráfego | Sombra ou canário com critério de corte; A/B se o efeito precisa ser medido |
| Reversão exige novo build e implantação da aplicação | Roteamento por versão; versão anterior mantida carregada |
| Consumidores desconhecidos leem as saídas do modelo | Registrar consumidores; contrato versionado; acesso controlado |
| Saída do modelo vira entrada de outro modelo sem contrato | Tratar como dependência declarada, versionada e monitorada |
| Escala da saída ou limiar muda com novo modelo e os consumidores não são avisados | Versionar a semântica do escore; recalibrar e comunicar; rodar em paralelo |
| Modelo na borda sem como saber que versão cada dispositivo roda | Telemetria de versão e política de versão mínima |
| Comparação A/B encerrada cedo com poucos dados | Calcular tamanho de amostra antes; usar intercalação ou bandit se amostra é limitante |
| Predições não registradas; degradação só descoberta por reclamação | Registrar predição, atributos e versão; juntar com desfecho real |

## Exemplo agnóstico

Cenário: escore de risco para pedidos. Atributos: histórico do cliente (lote diário), contagem de pedidos nos últimos 10 minutos (fluxo) e valor do pedido (na requisição).

```text
# 1. Definição única de atributos (usada por treino e serving)
feature_set "risco_pedido" v3:
  cliente_media_30d      : source=lote_diario    key=cliente_id   freshness=36h   # em moeda de referência
  cliente_pedidos_10min  : source=fluxo          key=cliente_id   freshness=60s
  valor_pedido           : source=requisicao     convertido para a moeda de referência, taxa registrada
  derivado razao_valor   = valor_pedido / max(cliente_media_30d, 1.0)

# 2. Artefato servível (imutável)
model_artifact "risco" version=2026-12-02.1:
  parametros          : <arquivo do modelo em formato portável>
  feature_set         : risco_pedido v3
  esquema_entrada     : {cliente_id:str, valor_pedido:decimal>=0, moeda:enum}
  esquema_saida       : {escore:float[0,1], modelo_versao:str, fora_de_dominio:bool}
  metricas_offline    : {auc: 0.87, janela_teste: "2026-10..11"}
  dados_treino_versao : snapshot_2026-11-30

# 3. Serviço de predição (online)
function predict(req):
  validate(req, esquema_entrada) or return erro(ENTRADA_INVALIDA)
  attrs = repo_atributos.read(feature_set, key=req.cliente_id)   # lote + fluxo
  for a in attrs:                                                # antes de derivar qualquer coisa
      if a is missing or idade(a) > a.freshness:                 # idade do último lote ou da última marca do fluxo
          log_predicao(corr_id=req.corr_id, versao=v, atributos=attrs, escore=null, motivo=a.nome)
          return {escore: null, fora_de_dominio: true, modelo_versao: v}  # consumidor aplica regra padrão
  attrs.valor_pedido = converter(req.valor_pedido, req.moeda, MOEDA_REFERENCIA)
  attrs.razao_valor  = derive(attrs)
  s = model(v).run(attrs)
  log_predicao(corr_id=req.corr_id, versao=v, atributos=attrs, escore=s)
  return {escore: s, modelo_versao: v, fora_de_dominio: false}

# 4. Implantação do candidato
route_policy:
  atual     = 2026-11-15.2  (serve a resposta)
  candidato = 2026-12-02.1
  fase 1 sombra   : 100% das requisições também vão ao candidato; só registro
                    promover se: distribuição do escore e latência dentro do limite
  fase 2 canário  : 5% -> 25% -> 100% a cada 24h
                    divisão estável: hash(cliente_id, id_da_implantacao); o cliente não alterna de versão
                    corte automático se: erro > limite, p95 > limite, taxa de aprovação fora da faixa
  reversão        : route_policy.atual permanece carregado por 7 dias; trocar = alterar o roteamento

# 5. Consistência
teste_equivalencia: para amostra de 1000 clientes,
  attrs_treino(cliente, t) == attrs_serving(cliente, t)  dentro de tolerância

# 6. Junção de desfechos (alimenta avaliação e monitoramento)
join(log_predicao, desfecho_real) por corr_id -> métricas por versão e por janela
```

## Referências

**Livros**

- Chip Huyen, *Designing Machine Learning Systems* (O'Reilly, 2022), cap. 7 (implantação: predição em lote e online, borda e nuvem) e cap. 9 (aprendizado contínuo e teste em produção) — não abertos (citado por conhecimento consolidado); a estrutura do cap. 9 e as definições de sombra, A/B, canário, intercalação e bandit foram conferidas num resumo de leitura aberto: https://aiden-jeon.github.io/blog/p/chapter-9.-continual-learning-and-test-in-production — embasa: estratégias de implantação de modelo e cifras de amostra (A/B versus bandit); batch × online × fluxo confirmado pelo blog do autor abaixo.
- Valliappa Lakshmanan, Sara Robinson, Michael Munn, *Machine Learning Design Patterns* (O'Reilly, 2020) — https://research.google/pubs/machine-learning-design-patterns/ — embasa: padrões Transform (separar entradas, atributos e transformações para levar o modelo à produção) e Keyed Predictions (predições em lote em larga escala); capítulos de serving resiliente (função de serving sem estado) citados por conhecimento consolidado, não abertos.

**Artigos/papers**

- Crankshaw et al., *Clipper: A Low-Latency Online Prediction Serving System* (NSDI 2017) — https://arxiv.org/abs/1612.03079 — embasa: camada de serving entre aplicação e frameworks, com cache, batching e seleção adaptativa de modelo; foco em latência, vazão e robustez do serving.
- Sculley et al., *Hidden Technical Debt in Machine Learning Systems* (NeurIPS 2015) — https://papers.nips.cc/paper_files/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf — embasa: consumidores não declarados, laços de realimentação, dívida de dados e de configuração (só o resumo foi legível na abertura).

**Blogs**

- Chip Huyen, *Real-time machine learning: challenges and solutions* — https://huyenchip.com/2022/01/02/real-time-machine-learning-challenges-and-solutions.html — embasa: lote × online × fluxo, atributos em lote/quase tempo real/na requisição, skew, "registrar e esperar", limites de repositórios de atributos, validação antes de aprendizado contínuo.
- Uber Engineering, *Meet Michelangelo: Uber's Machine Learning Platform* — https://www.uber.com/blog/michelangelo-machine-learning-platform/ — embasa: predição em lote e online em plataforma real, repositório de atributos com leitura offline/online, expressões de transformação dentro da configuração do modelo, empacotamento do artefato, identificação de modelo por UUID/tag para rollout e A/B, registro de predições juntado a desfechos.

**Sites/guias de referência**

- Google Cloud, *MLOps: Continuous delivery and automation pipelines in machine learning* — https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning — embasa: níveis de maturidade, skew e repositório de atributos, registro de modelos, verificações antes do deploy (contrato, carga, qualidade), canário/A/B, monitoramento e gatilhos de retreinamento.
- TensorFlow Serving, *Architecture* — https://www.tensorflow.org/tfx/serving/architecture — embasa: servíveis, versões múltiplas simultâneas, fonte/carregador/gerenciador, políticas de versão (preservar disponibilidade × preservar recursos), batcher.
