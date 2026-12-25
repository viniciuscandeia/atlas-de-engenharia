---
assunto: observabilidade-e-operacao
topico: metricas-tipos-modelo-e-cardinalidade
resumo: "Como modelar métricas como séries temporais: escolha do tipo (contador, medidor, histograma, resumo), coleta por puxar ou empurrar, temporalidade, rótulos, controle de cardinalidade, agregação correta de latência, nomenclatura e unidades."
quando_ler: "ao criar uma métrica nova, ao adicionar um rótulo a uma métrica existente, ao escolher entre histograma e resumo, ao decidir coleta por puxar ou empurrar, ou ao investigar custo e lentidão do armazenamento de métricas"
relacionados: [observabilidade-e-operacao/01-fundamentos-de-observabilidade-e-operabilidade, observabilidade-e-operacao/02-instrumentacao-de-aplicacoes, observabilidade-e-operacao/03-logs-estruturados, observabilidade-e-operacao/05-selecao-de-sinais-de-monitoramento, observabilidade-e-operacao/06-tracing-distribuido, observabilidade-e-operacao/07-propagacao-de-contexto-e-correlacao-de-sinais, observabilidade-e-operacao/08-amostragem-e-controle-de-volume-de-telemetria, observabilidade-e-operacao/09-pipeline-de-telemetria, observabilidade-e-operacao/11-indicadores-de-nivel-de-servico, escalabilidade-e-performance]
---
# Métricas: tipos, modelo de dados e cardinalidade

## Conceitos

**Métrica como série temporal.** Uma métrica é um nome mais um conjunto de pares chave-valor (rótulos ou atributos, também chamados dimensões). Cada combinação única de nome e rótulos é uma **série temporal**: uma sequência de pares (instante, valor numérico). O armazenamento, a memória, o custo e o tempo de consulta crescem com o **número de séries**, não com o número de nomes de métrica. Esse é o fato central do tópico.

**Os quatro tipos.**

| Tipo | Semântica | Operação válida | Pergunta que responde |
|---|---|---|---|
| Contador | Valor que só cresce (zera apenas ao reiniciar o processo). Conta eventos ou acumula quantidade. | Taxa (derivada por tempo), incremento em janela. Nunca o valor bruto. | Quantos por segundo? Quantos erros na última hora? |
| Medidor | Valor instantâneo que sobe e desce. | Último valor, mínimo, máximo, média em janela. Nunca taxa. | Quanto há agora? (fila, memória, conexões abertas, temperatura) |
| Histograma | Contagem de observações em faixas (buckets), mais contagem total e soma. | Soma entre instâncias e estimativa de quantil a partir das faixas. | Qual a distribuição (latência, tamanho)? Que fração passou do limite? |
| Resumo | Quantis calculados no cliente, mais contagem e soma. | Só leitura do quantil pré-calculado. **Não agregável.** | Qual o quantil de uma única instância, com janela fixa? |

Regra de ouro de escolha: se o valor pode diminuir, é medidor; se só acumula, é contador. Somar e contagem de um histograma ou resumo são contadores e agregam normalmente; é isso que permite calcular a média (taxa da soma dividida pela taxa da contagem).

**Histograma clássico, exponencial e sketch.**

- *Histograma de faixas fixas:* uma série por faixa (cumulativa, com limite superior inclusivo e faixa final infinita). Fronteiras escolhidas na instrumentação; mudá-las é disruptivo. Erro do quantil limitado pela largura da faixa que contém o quantil.
- *Histograma exponencial (faixas em progressão geométrica, resolução configurável):* armazenado como um ponto composto por série. Erro relativo limitado pela resolução, não depende de escolher fronteiras, e faixas de resolução maior reduzem sem perda de correção para resoluções menores, o que permite agregar origens diferentes.
- *Sketch de quantis com erro relativo:* estrutura compacta mesclável, com garantia formal de erro relativo (o valor estimado do quantil fica em ±α do valor real). Mesclar sketches de várias instâncias é tão preciso quanto construir um só com todos os dados. Contraste: sketches clássicos limitam erro de **rank**, que pode gerar erro relativo arbitrariamente grande em dados com cauda longa.

**Por que média de quantis é errada.** Um quantil (p95, p99) de uma instância não carrega informação sobre o número de observações nem sobre a forma da distribuição das outras. O p95 global **não é** função da média dos p95 locais: duas instâncias com 10 e 10.000 requisições pesam igual na média, e a distribuição combinada pode ter p95 muito diferente de qualquer um dos locais. Agregação correta: somar as **contagens por faixa** (ou mesclar sketches) entre instâncias e **depois** estimar o quantil sobre a distribuição combinada. Máximo dos quantis é apenas um limite superior grosseiro. Teoria de percentis e cauda de latência: ver [escalabilidade-e-performance](../escalabilidade-e-performance/).

**Coleta por puxar (pull) versus empurrar (push).**

- *Puxar:* o sistema de monitoramento consulta periodicamente um ponto de exposição de cada alvo, que mantém o estado atual em memória. O coletor conhece a lista esperada de alvos (descoberta de serviço), então **alvo sem resposta é um sinal** (a coleta falha e a série "up" vira 0). Alvos inspecionáveis à mão, coletor substituível, duas réplicas idênticas do coletor para alta disponibilidade (quando cada uma tem armazenamento próprio ou o destino comum deduplica por rótulo de réplica; sem isso, particionar os alvos, ver [09-pipeline-de-telemetria](./09-pipeline-de-telemetria.md)), controle central sobre o que é coletado e a que ritmo.
- *Empurrar:* o alvo envia dados a um destino. Funciona através de firewall e NAT, serve a trabalhos curtos e a eventos. Exige que cada fonte conheça o destino, e fontes sem controle podem inundar o armazenamento; ausência de dados é ambígua (parou de enviar ou parou de existir?).
- Ambos os modelos escalam; o gargalo é a ingestão e a gravação de amostras, não quem inicia a conexão.

**Temporalidade.**

- *Cumulativa:* cada ponto repete o total desde um instante de início fixo. O emissor guarda estado por série, mas lacunas de coleta não perdem contagem (a próxima amostra recupera o total). Reinício do processo aparece como queda e é tratado como reinício de contador.
- *Delta:* cada ponto cobre só o intervalo desde o ponto anterior. Tira estado do emissor e facilita amostragem, mas **perder um ponto perde contagem** para sempre, e converter para cumulativo exige que todos os pontos de uma série cheguem ao mesmo destino.
- Dois tempos acompanham cada ponto de contagem: o instante da observação e o **instante de início**. Início posterior ao anterior sinaliza reinício; início igual à observação sinaliza reinício com estado perdido (sua contribuição para a taxa é zero).

**Taxas e reinícios.** A taxa de um contador é (último − primeiro) / duração, com ajuste de quedas: se o valor cai, assume-se reinício e a contagem recomeça de zero. Por isso a taxa **deve ser calculada antes de agregar** entre instâncias: somar contadores brutos esconde reinícios (a soma pode até continuar subindo) e produz taxas falsas. Taxa instantânea (usa só os dois últimos pontos) serve para gráfico de séries voláteis, não para alerta.

**Rótulos: o que são e o que custam.** Rótulos distinguem variantes de **uma mesma grandeza** (operação, código de status, estágio). O número de séries é aproximadamente o **produto** das cardinalidades de cada rótulo, multiplicado pelo número de faixas se for histograma de faixas fixas. Crescimento composto: 2×7×5×12 = 840 séries; um aumento modesto em cada dimensão (3×8×6×12) dá 1.728.

**Cardinalidade.** Número de séries distintas de uma métrica (ou do sistema). Aumenta por: valores ilimitados em rótulo (identificador de usuário, e-mail, URL com parâmetros, identificador de requisição, mensagem de erro), rótulos que muitas instâncias combinam (réplica × rota × código), histogramas multiplicados por outros rótulos, e rotatividade ("churn": identificadores efêmeros como nome de pod ou versão que renovam as séries a cada implantação, deixando séries antigas no índice). Dimensão de alta cardinalidade pertence a **evento estruturado (log) ou trace**, não à métrica: ver [03-logs-estruturados](./03-logs-estruturados.md) e [06-tracing-distribuido](./06-tracing-distribuido.md).

**Exemplares.** Um exemplar é uma observação individual (valor, instante e identificadores de trace e span) anexada a uma faixa de histograma ou a um contador. Liga a métrica agregada ao trace que a explica sem pôr o identificador de trace em rótulo. Quem ingere pode descartar exemplares; trate-os como ajuda de navegação, não como dado garantido. Detalhes de correlação: [07-propagacao-de-contexto-e-correlacao-de-sinais](./07-propagacao-de-contexto-e-correlacao-de-sinais.md).

**Resolução, agregação e downsampling.** Intervalo de coleta é a resolução temporal: picos mais curtos que o intervalo desaparecem. Downsampling reduz resolução para retenção longa; só é seguro para agregados que compõem: contadores (preservar o valor final ou soma de deltas), soma e contagem de histogramas, máximo, mínimo. Não é seguro reduzir quantis pré-calculados nem médias sem a contagem.

**Métricas derivadas.** Métricas calculadas a partir de logs ou traces (contagem de eventos de erro, duração de spans convertida em histograma) cobrem sistemas sem instrumentação direta. Custo: dependem do pipeline de eventos e herdam sua amostragem; se os eventos são amostrados, a métrica derivada é **viesada** a menos que a contagem seja corrigida pelo peso da amostra. Ver [08-amostragem-e-controle-de-volume-de-telemetria](./08-amostragem-e-controle-de-volume-de-telemetria.md).

## Regras

1. **DEVE** escolher o tipo pelo comportamento do valor: só cresce, contador; sobe e desce, medidor; distribuição, histograma. Porque: tipo errado torna a taxa, o reinício e a agregação incorretos.
2. **DEVE** usar taxa (nunca valor bruto) para consultar e alertar sobre contadores, e calcular a taxa **antes** de agregar entre séries. Porque: o ajuste de reinício só funciona por série.
3. **DEVE** medir latência e tamanhos como histograma (ou sketch mesclável) quando houver mais de uma instância. Porque: só distribuições com contagens por faixa agregam entre instâncias.
4. **DEVE** agregar quantis somando contagens por faixa (ou mesclando sketches) e estimando o quantil depois. Porque: média ou máximo de quantis locais não é o quantil global.
5. **DEVE** estimar a cardinalidade antes de criar ou alterar um rótulo: listar valores possíveis de cada rótulo, multiplicar, multiplicar pelo número de faixas se houver histograma, projetar para o crescimento de 12 meses. Porque: o custo é multiplicativo e só aparece depois de implantado.
6. **DEVE** restringir valores de rótulo a um conjunto **pequeno, limitado e conhecido em tempo de projeto** (enumeração, rota normalizada, classe de status). Porque: valor ilimitado produz séries ilimitadas.
7. **DEVE** normalizar rotas e consultas antes de usar como rótulo (modelo de rota com parâmetro substituído, nunca a URL real). Porque: a URL real inclui identificadores e abre cardinalidade ilimitada.
8. **DEVE** nomear com prefixo de domínio, grandeza, unidade base e sufixo de tipo (ver regra de nomenclatura abaixo) e usar **uma única unidade e uma única grandeza** por métrica. Porque: nome e unidade visíveis evitam erros em painéis e alertas e colisão entre séries de unidades diferentes.
9. **DEVE** expressar tempo em segundos, tamanhos em bytes, proporções como razão de 0 a 1. Porque: unidade base elimina conversões e erro de escala entre equipes.
10. **DEVE** inicializar com zero as séries que se sabe que podem existir (todas as combinações de enumeração fechada). Porque: série ausente quebra taxas e alertas na primeira ocorrência (a primeira amostra não tem referência anterior).
11. **DEVE** garantir que a soma ou a média de uma métrica entre todos os seus rótulos tenha sentido. Se não tiver, separe em métricas distintas (ex.: capacidade da fila e comprimento atual da fila). Porque: a mesma métrica deve medir a mesma coisa em todos os valores de rótulo.
12. **DEVE** definir faixas de histograma de fronteira fixa com cobertura da faixa de interesse e **uma fronteira exatamente em cada limite de SLO ou de decisão**. Porque: fração sob um limite só é exata se houver faixa naquele limite; senão é interpolada.
13. **DEVE** coletar jobs curtos de lote por empurrar a um intermediário que guarda o último estado (último sucesso, duração por estágio, instante da última execução) e **não** por rótulos de identificador de execução. Porque: o job termina antes de ser coletado; identificador de execução cria séries ilimitadas.
14. **DEVERIA** preferir histograma exponencial (ou sketch com erro relativo) a histograma de fronteira fixa quando o armazenamento suportar. Porque: dispensa escolher fronteiras e dá erro relativo conhecido.
15. **DEVERIA** preferir coleta por puxar para serviços de longa vida com descoberta de serviço. Porque: a ausência do alvo vira sinal, a configuração fica central e o coletor controla a carga.
16. **DEVERIA** manter quase toda métrica sem rótulos ou com rótulos de cardinalidade baixa e adicionar dimensões conforme casos de uso concretos. Porque: remover um rótulo depois quebra consultas; começar pequeno custa menos.
17. **DEVERIA** impor limite de séries por métrica e por alvo na coleta, com falha visível (métrica própria de descartes) em vez de silêncio. Porque: um deploy ruim não pode derrubar o armazenamento de todos.
18. **DEVERIA** registrar o instante de início em contadores cumulativos. Porque: permite distinguir contador novo de contador antigo e detectar reinício com perda de estado.
19. **DEVERIA** anexar exemplares (identificador de trace) a faixas de histogramas de latência e de erro. Porque: leva do sintoma agregado a um caso concreto em um passo.
20. **EVITAR** valores de rótulo ilimitados: identificador de usuário, e-mail, identificador de requisição, de sessão, de trace, endereço IP, mensagem de erro livre, carimbo de tempo. Porque: cada valor novo é uma série nova.
21. **EVITAR** pôr nomes de rótulo no nome da métrica, e valores de rótulo no nome da métrica. Porque: duplica informação, quebra agregação e não reduz séries.
22. **EVITAR** gerar nomes de métrica por código ou em tempo de execução. Porque: dificulta consultar e inflaciona séries.
23. **EVITAR** resumo (quantis calculados no cliente) quando houver mais de uma instância ou quando a janela ou o quantil puder precisar de mudança. Porque: quantis pré-calculados não agregam e não se recalculam.
24. **EVITAR** médias sem contagem e porcentagens de porcentagens. Porque: a média de médias é incorreta quando os tamanhos de grupo diferem; agregue soma e contagem separadamente.
25. **EVITAR** medidor para algo que se quer taxa (ex.: "requisições por segundo" exportado como medidor). Porque: a amostragem perde eventos entre leituras; exporte contador e calcule a taxa.
26. **EVITAR** ampliar histogramas com muitas faixas e muitos rótulos ao mesmo tempo. Porque: o produto de faixas e rótulos domina o custo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O valor só cresce e interessa a taxa ou o total em janela | Contador | Se pode diminuir, medidor |
| O valor é um estado instantâneo (fila, memória, conexões) | Medidor | Se interessa taxa de eventos, contador |
| Interessa distribuição agregável entre instâncias (latência, tamanho) | Histograma (exponencial se disponível) ou sketch mesclável | Se só há uma instância e janela fixa serve, resumo |
| Interessa a fração de requisições abaixo de um limite (SLO) | Histograma com faixa exatamente no limite | Faixa próxima gera interpolação e erro |
| Precisa de erro relativo garantido em cauda longa | Sketch com erro relativo ou histograma exponencial de boa resolução | Faixas fixas com fronteiras geométricas finas |
| Serviço de longa vida com descoberta de serviço | Puxar | Se atrás de NAT ou firewall sem acesso de entrada, empurrar |
| Job de lote curto | Empurrar estado final a intermediário | Se roda mais que a cada ~15 min, tornar daemon e coletar por puxar |
| Evento, não amostra periódica de estado | Log estruturado ou trace | Se é contagem agregada, contador |
| Dimensão tem valores ilimitados ou > ~100 | Mover para log ou trace; agregar na origem | Se ≤ ~10 e limitada, rótulo |
| Dimensão tem entre ~10 e ~100 valores | Aceitar só em poucas métricas do sistema, com limite imposto | Reduzir agrupando (classe em vez de valor) |
| Emissor sem estado persistente e coletor único | Temporalidade delta | Se há perdas ou vários destinos, cumulativa |
| Rede com perdas de coleta | Temporalidade cumulativa | Delta só com transporte confiável |
| Retenção longa de dados antigos | Downsampling de agregados que compõem (contagem, soma, máx) | Manter bruto por menos tempo |
| Métrica a partir de logs ou traces | Gerar no pipeline antes da amostragem | Se após amostragem, corrigir pelo peso de amostra |
| Quer ligar métrica a uma ocorrência concreta | Exemplar na faixa do histograma | Se o armazenamento não suporta, log com identificador de trace |
| Valor com unidade escalada (ms, MB) | Converter para unidade base no nome e no valor | Nunca misturar unidades na mesma métrica |

> Nota (posição minoritária): parte da comunidade defende coletar por empurrar para tudo (modelo centrado em eventos e agentes locais) e a favor de temporalidade delta por menor estado no emissor. A posição dominante em monitoramento de serviços é puxar por padrão (ausência detectável, configuração central) e cumulativa; as fontes abertas tratam a diferença como secundária e não como critério principal de escolha. Uma segunda divergência: o limite "≤ 10 valores por rótulo" é regra prática de um autor, não norma; o critério operacional real é o orçamento total de séries do armazenamento.

> Nota (posição minoritária): resumo tem erro de quantil configurável e geralmente baixo, e consulta mais barata, o que o torna defensável para uma única instância com janela fixa. A posição dominante, com histogramas exponenciais, é preferir histograma em quase todo caso e reservar resumo para o caso sem agregação.

## Checklist

**Ao planejar**

- [ ] Defini a pergunta que a métrica responde e o tipo correspondente (contador, medidor, histograma).
- [ ] Listei cada rótulo, seus valores possíveis e o limite superior; multipliquei para estimar séries por instância e por sistema, incluindo as faixas do histograma.
- [ ] Projetei a cardinalidade para 12 meses (réplicas, clientes, rotas, versões).
- [ ] Verifiquei que nenhum rótulo é identificador de usuário, requisição, sessão, trace, IP ou texto livre.
- [ ] Decidi o destino de cada dimensão: métrica (limitada), log ou trace (ilimitada).
- [ ] Nome com prefixo de domínio, grandeza, unidade base e sufixo de tipo.
- [ ] Faixas do histograma cobrem a faixa de interesse e incluem os limites de SLO.
- [ ] Defini o modo de coleta (puxar ou empurrar) e o intervalo de coleta compatível com a menor duração de evento que preciso enxergar.
- [ ] Defini retenção e downsampling por métrica.
- [ ] Defini o limite de séries e o que acontece ao excedê-lo.

**Ao revisar**

- [ ] Contadores consultados por taxa, com taxa calculada antes de agregar.
- [ ] Nenhuma média de quantis, nenhuma soma de quantis, nenhum máximo de quantis usado como quantil global.
- [ ] Soma e média da métrica entre todos os rótulos têm significado.
- [ ] Séries inicializadas com zero para enumerações fechadas.
- [ ] Rotas normalizadas; valores de rótulo vêm de conjunto fechado.
- [ ] Nenhuma métrica gerada por nome dinâmico.
- [ ] Contagem de séries por métrica medida em produção e dentro do orçamento; as dez maiores métricas conhecidas.
- [ ] Alerta de queda brusca de séries ou de aumento de séries novas por hora (sinal de rotatividade).
- [ ] Exemplares presentes nos histogramas de latência e de erro.
- [ ] Unidades consistentes entre métricas, painéis e alertas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Rótulo com identificador de usuário, e-mail, requisição ou IP | Remover o rótulo; registrar no log ou trace; agregar por classe (plano, região) |
| Contagem de séries cresce sem relação com o tráfego, ou salta após implantação | Procurar rótulo com valor efêmero (versão, nome de instância gerado); limitar no coletor |
| Painel mostra "p99 médio" ou média de p99 entre instâncias | Trocar por histograma agregado por soma de faixas, com quantil calculado depois |
| Resumo exportando quantis por instância e consulta com média sobre eles | Migrar para histograma ou sketch mesclável |
| Taxa mostra pico negativo ou salto gigante após reinício | Usar taxa sobre contador por série, antes de agregar; verificar instante de início |
| Soma de contadores brutos entre instâncias, depois taxa | Inverter a ordem: taxa por instância, depois soma |
| Latência exportada como medidor "último valor" ou "média da janela" | Histograma da latência por requisição |
| Quantil estimado "preso" no limite da última faixa finita | Adicionar faixas até cobrir a cauda real, ou usar histograma exponencial |
| Fração sob o SLO calculada com faixa em fronteira vizinha | Pôr faixa exatamente no limite de SLO |
| Nome com `_ms` e outro com `_seconds` para a mesma grandeza | Unificar em unidade base; renomear com período de convivência |
| Nome contém o valor de um rótulo (`erros_http_500_total`) | Uma métrica `http_respostas_total` com rótulo de classe de status |
| Percentual exportado (0 a 100) em uma métrica e razão (0 a 1) em outra | Padronizar em razão de 0 a 1 |
| Série some quando não há eventos; alerta de taxa nunca dispara | Inicializar com zero |
| Job de lote com rótulo de identificador de execução | Rótulos fixos; guardar último sucesso e duração em medidores |
| Alerta sobre taxa instantânea que oscila e reinicia a contagem de espera | Usar taxa em janela, não só os dois últimos pontos |
| Média de médias (latência média por instância tirada em média) | Soma e contagem separadas, divididas após agregar |
| Métrica derivada de logs amostrados sem correção | Gerar antes da amostragem ou corrigir pelo peso |
| Sistema coleta tudo "por via das dúvidas" e a conta de armazenamento cresce | Auditar as dez maiores métricas; remover o que nenhum painel ou alerta usa |

## Exemplo agnóstico

Estimativa de cardinalidade antes de criar um histograma de latência de requisições:

```
metrica:  requisicoes_duracao_segundos   (histograma, fronteiras fixas)
rotulos:
  rota_normalizada   -> 40 valores (modelos de rota, nunca URL real)
  metodo             -> 5
  classe_status      -> 5   (2xx, 3xx, 4xx, 5xx, outro)
faixas (fronteiras em segundos):
  0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.3, 0.5, 1, 2.5, 5, 10, +inf  -> 13 faixas
  (0.3 é o limite do SLO; + séries de soma e contagem = 15 séries por combinação)
instancias: 30 hoje, 100 em 12 meses

combinacoes          = 40 * 5 * 5      = 1.000
series_por_instancia = 1.000 * 15      = 15.000
series_total_hoje    = 15.000 * 30     = 450.000
series_total_12m     = 15.000 * 100    = 1.500.000
```

Ações a partir da estimativa: nem todas as combinações ocorrem (se 25% ocorrem, 375.000 em 12 meses); aceitar só se o orçamento da métrica for maior que isso, o que é raro para uma única métrica; senão, reduzir `metodo` a classes (leitura, escrita), cortar rotas de baixa importância em "outras", ou usar histograma exponencial (uma série composta por combinação, sem multiplicar por 15). Limite de série na coleta: por alvo, logo acima do teto calculado (aqui, 20.000 por instância). Verifique o que a sua ferramenta faz ao exceder: em algumas a coleta inteira do alvo falha, e perdem-se também as métricas de alerta; em outras só o excedente é descartado. Nos dois casos alerte antes, a 80% do limite, e alerte sobre a falha ou o descarte (`coleta_series_descartadas_total`).

Agregação correta de p99 entre instâncias:

```
-- cada instância expõe contadores cumulativos por faixa: bucket(le=L, instancia=i)
por_instancia = taxa(bucket, janela=5min)          -- taxa antes de agregar
global_por_faixa = soma(por_instancia) agrupada por le
p99_global = quantil_estimado(0.99, global_por_faixa)   -- interpolado dentro da faixa

-- ERRADO:
media( p99(instancia_i) )    -- pesa igual uma instância com 10 req e outra com 10.000
```

Fração sob o limite de SLO (limite de 300 ms, com fronteira em 0.3):

```
fracao_ok = soma(taxa(bucket(le=0.3), 5min)) / soma(taxa(contagem, 5min))
-- taxa por instância (ajusta reinício), depois soma; sem requisições é 0/0: indefinida, não 100%
```

Nomenclatura:

```
pedidos_processados_total             (contador, contável, sem unidade)
fila_comprimento                      (medidor, itens)
fila_capacidade                       (medidor distinto; não misturar com comprimento)
requisicoes_duracao_segundos          (histograma, unidade base)
resposta_tamanho_bytes                (histograma)
disco_uso_razao                       (medidor, 0 a 1)
ultima_execucao_sucesso_timestamp_segundos   (medidor de lote)
build_info{versao="..."} = 1          (metadado)
```

Rótulos permitidos: `rota_normalizada`, `metodo`, `classe_status`, `regiao`. Rótulos proibidos: `usuario`, `email`, `id_requisicao`, `trace_id`, `ip`, `mensagem_erro`. Quando a pergunta é "qual usuário sofreu o erro?", a resposta vem do evento estruturado, e o exemplar na faixa do histograma leva ao trace.

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 6 "Monitoring Distributed Systems" — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: média esconde cauda, faixas de histograma em progressão geométrica (fator ~3), escolha de resolução de coleta, simplicidade das regras de monitoramento, monitoramento de caixa-branca e de caixa-preta.
- Brazil, *Prometheus: Up & Running* (O'Reilly), caps. sobre tipos de métrica, rótulos e cardinalidade — (não aberto: citado por conhecimento consolidado; a página da editora respondeu 403). Embasa: contador, medidor, resumo e histograma, regra de não usar identificadores como rótulo. Confirmado pelas fontes abertas de site e blog abaixo.

**Artigos/papers**

- Masson, Rim, Lee, "DDSketch: A Fast and Fully-Mergeable Quantile Sketch with Relative-Error Guarantees" (VLDB 2019) — https://arxiv.org/abs/1908.10693 — embasa: garantia de erro relativo, mesclabilidade total, contraste com sketches de erro de rank. Somente o resumo foi lido (o PDF não foi extraível).

**Blogs**

- Brazil, "Cardinality is key", Robust Perception — https://www.robustperception.io/cardinality-is-key/ — embasa: estimar cardinalidade pelo produto dos valores de rótulo, faixas multiplicam séries, regra prática de ≤ 10 por métrica, poucas métricas dominam o custo, logs para alto detalhe.
- Brazil, "Pull doesn't scale - or does it?", Prometheus blog — https://prometheus.io/blog/2016/07/23/pull-does-not-scale-or-does-it/ — embasa: consequências operacionais de puxar versus empurrar, o gargalo real está na ingestão, riscos de inundação em empurrar, NAT e firewall.

**Sites/guias de referência**

- Prometheus, "Metric and label naming" — https://prometheus.io/docs/practices/naming/ — embasa: prefixo, unidade base, sufixos `_total` e unidade, um tipo de grandeza por métrica, não colocar rótulos no nome, teste de agregação, aviso de cardinalidade, tabela de unidades base, razão em vez de porcentagem.
- Prometheus, "Histograms and summaries" — https://prometheus.io/docs/practices/histograms/ — embasa: summary não agregável, histograma agregável, erro por largura de faixa versus erro de resolução em histogramas nativos, fração por limite, Apdex, regras práticas.
- Prometheus, "Instrumentation" — https://prometheus.io/docs/practices/instrumentation/ — embasa: limites de cardinalidade (~10 e ~100), inicialização com zero, medidor versus contador, custo em caminho crítico, jobs de lote.
- Prometheus, "Configuration" — https://prometheus.io/docs/prometheus/latest/configuration/configuration/ — embasa: limite de amostras por coleta que, excedido, faz a coleta inteira do alvo falhar.
- Prometheus, "FAQ" — https://prometheus.io/docs/introduction/faq/ — embasa: vantagens de puxar, uso de intermediário para jobs de lote.
- Prometheus, "Query functions" — https://prometheus.io/docs/prometheus/latest/querying/functions/ — embasa: taxa e reinício de contador, taxa antes de agregar, taxa instantânea só para gráficos, caveats da estimativa de quantil (última faixa, interpolação).
- OpenTelemetry, "Metrics Data Model" — https://opentelemetry.io/docs/specs/otel/metrics/data-model/ — embasa: soma, medidor, histograma, histograma exponencial, resumo legado, temporalidade cumulativa e delta, instante de início, exemplares.
- OpenMetrics, especificação — https://prometheus.io/docs/specs/om/open_metrics_spec/ — embasa: tipos, `_total` e `_created`, faixa final infinita e cumulativa, exemplares (limites e posição), sufixo de unidade, razões em vez de porcentagens.
