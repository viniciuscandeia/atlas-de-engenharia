---
assunto: produto-ux-e-processo
topico: 12-metricas-de-produto-e-decisoes-tecnicas
resumo: "Como ligar atributos técnicos (latência, confiabilidade, qualidade) a métricas de produto: estimar efeito causal, definir métricas de proteção, justificar investimento técnico e converter metas de produto em orçamentos e requisitos não funcionais."
quando_ler: "ao justificar trabalho técnico com impacto no usuário, ao definir métricas de proteção de um experimento ou lançamento, ao converter uma meta de produto em alvo de latência ou disponibilidade, ou ao interpretar correlação entre métrica técnica e de negócio"
relacionados: [produto-ux-e-processo/10-metricas-de-produto-e-arvore-de-metricas, produto-ux-e-processo/11-analise-de-comportamento-de-uso, produto-ux-e-processo/13-metas-e-alinhamento-por-resultados, produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b, produto-ux-e-processo/17-validade-e-armadilhas-de-experimentos, produto-ux-e-processo/18-alternativas-ao-teste-a-b-classico, observabilidade-e-operacao/, escalabilidade-e-performance/, planejamento-e-requisitos/, custo-e-eficiencia/]
---
# Métricas de produto ligadas a decisões técnicas

## Conceitos

**Ponte técnico-produto.** Decisões técnicas (cache, arquitetura de renderização, redundância, política de retentativa, tamanho de payload) mudam o que o usuário percebe: tempo de resposta, falhas visíveis, consistência. A percepção muda comportamento (abandono, frequência de uso, conversão, retorno) e o comportamento move as métricas de negócio. A cadeia é: **atributo técnico → experiência percebida → comportamento → métrica de produto → resultado de negócio**. Cada elo tem uma métrica própria e um grau de incerteza próprio. Pular elos produz argumentos frágeis.

**Três famílias de métricas nesta ponte.**

- **Métricas de experiência derivadas de sinal técnico:** medem o que o usuário viveu, medidas no cliente real (tempo até conteúdo útil, tempo até a interface responder a um toque, fração de sessões com erro visível, fração de ações concluídas sem nova tentativa). Diferem de métricas de servidor porque incluem rede, dispositivo e renderização.
- **Métricas de produto sensíveis ao técnico:** conversão, ações por usuário, sessões por usuário, retenção, abandono. São o "efeito".
- **Métricas de proteção (guardrails):** métricas que **não devem piorar** quando se persegue um ganho. Duas classes: (a) *organizacionais*, protegem o negócio e a experiência (latência, taxa de erro, receita, cancelamentos, reclamações); (b) *de confiança*, protegem a validade do experimento (razão de amostras esperada, perda de eventos, falhas de instrumentação).

**Estimativa causal do efeito técnico.** A forma mais confiável de medir quanto o desempenho vale é o **experimento de lentidão**: degradar de propósito, de modo controlado, uma fração aleatória de usuários (por exemplo +100 ms e +250 ms) e medir a queda nas métricas de produto. Assume-se aproximação linear em torno do ponto de operação, de modo que o ganho de uma aceleração equivalente tem módulo próximo ao da perda. A sensibilidade medida vale para um deslocamento uniforme da latência e perto do ponto de operação; fora disso é extrapolação. Evita-se assim ter de construir a melhoria para medi-la. Serve também para isolar o efeito de uma funcionalidade nova que adiciona carga: compara-se a funcionalidade com um braço apenas lento.

**Ordem de grandeza (referência, não alvo).** Experimentos publicados por grandes serviços de busca e varejo mostram que cada 100 ms de latência adicional custa algo entre ~0,2% e ~1% de consultas por usuário ou de receita, e que atrasos de segundos custam percentuais de um dígito. Os valores dependem de produto, dispositivo, ponto da jornada e linha de base. Use como hipótese a ser testada, nunca como parâmetro de cálculo sem medir localmente. Efeitos podem persistir após a remoção do atraso, o que indica dano de longo prazo ao hábito de uso.

**Confiabilidade e retenção.** A confiabilidade só importa até onde o usuário a percebe. Alvos acima do que o usuário distingue (outros componentes do caminho dele já são menos confiáveis) têm retorno nulo. A meta de confiabilidade é decisão de produto: depende do que o usuário aceita, das alternativas que tem e de como o uso muda com a disponibilidade. Falhas pesam mais em ações de alto custo (pagamento, envio de conteúdo longo) do que em leitura.

**Qualidade percebida e uso.** Qualidade percebida (fluidez, ausência de saltos de layout, consistência de dados exibidos, correção) é medida por sinais técnicos de experiência mais pesquisas curtas. O elo com uso é frequentemente fraco e lento; trate-o como hipótese de longo prazo, validada por coortes ([11](./11-analise-de-comportamento-de-uso.md)).

**Orçamento de desempenho.** Limite numérico por jornada e por percentil para uma métrica de experiência, derivado de uma meta de produto e verificado continuamente (em integração contínua e em produção). Diferente de SLO: o orçamento restringe o que se pode adicionar a uma página ou fluxo; o SLO descreve o nível de serviço prometido. A definição e o cálculo de SLI, SLO e error budget estão em [observabilidade-e-operacao](../observabilidade-e-operacao/). Limiares de experiência na web estão em [arquitetura-de-clientes](../arquitetura-de-clientes/17-performance-web.md). Técnicas de otimização estão em [escalabilidade-e-performance](../escalabilidade-e-performance/). Cenários de atributos de qualidade estão em [planejamento-e-requisitos](../planejamento-e-requisitos/). Custo como requisito está em [custo-e-eficiencia](../custo-e-eficiencia/).

## Regras

1. **DEVE** medir a experiência no cliente real, por percentil (p75/p95/p99), segmentada por dispositivo, rede e região, e não só latência de servidor ou média. Porque: a média esconde a cauda onde estão os usuários que abandonam, e o servidor não vê rede nem renderização.
2. **DEVE** tratar o efeito de desempenho sobre produto como hipótese causal a ser confirmada por experimento (lentidão controlada ou melhoria randomizada) antes de usá-lo como número de investimento. Porque: correlação observacional entre rapidez e conversão é contaminada por dispositivo, rede e perfil do usuário.
3. **DEVE** acompanhar toda mudança de produto com um conjunto fixo de métricas de proteção técnicas: latência de ponto a ponto (p75 e p95), taxa de erro visível ao usuário, taxa de falha em ações críticas, e custo por requisição/usuário quando relevante. Porque: ganho de engajamento obtido à custa de página mais pesada ou mais erros é dívida invisível.
4. **DEVE** definir para cada métrica de proteção uma direção (não piorar), um limite de tolerância (margem de não inferioridade) e uma ação automática ou humana ao violar (bloquear rollout, reverter). Porque: guardrail sem limite e sem ação vira painel decorativo.
5. **DEVE** incluir verificações de confiança em todo experimento (razão de amostras, cobertura de instrumentação) antes de interpretar qualquer efeito. Porque: efeito sobre dados inválidos leva a decisão errada com aparência de rigor. Ver [17](./17-validade-e-armadilhas-de-experimentos.md).
6. **DEVE** derivar alvos técnicos a partir de necessidade do usuário e meta de produto, e não do desempenho atual do sistema. Porque: alvo copiado da linha de base trava o time em esforço sem retorno ou cristaliza um nível que o usuário não valoriza.
7. **DEVE** declarar o elo causal e a incerteza ao justificar trabalho técnico (por exemplo, "reduzir p75 em 300 ms; efeito esperado entre X% e Y% de conversão nesta jornada; confiança baseada em experimento de lentidão com tamanho Z"). Porque: intervalo honesto é mais defensável que ponto único.
8. **DEVERIA** diluir o efeito pelo tamanho do segmento afetado antes de somá-lo ao total (ganho de 10% em segmento de 1% do tráfego é ~0,1% no total). Porque: evita superestimar o retorno de otimizações localizadas.
9. **DEVERIA** converter o efeito estimado em valor monetário ou de usuário por unidade de melhoria (por exemplo, valor anual de 10 ms no caminho crítico), e compará-lo ao custo de engenharia. Porque: permite priorizar trabalho técnico no mesmo critério que funcionalidades.
10. **DEVERIA** manter um orçamento de desempenho por jornada crítica, verificado em integração contínua e em produção, com processo definido para violação. Porque: sem teto explícito, cada mudança pequena é razoável e a soma degrada a experiência.
11. **DEVERIA** executar o experimento de lentidão periodicamente (ou após mudança grande de público, dispositivo ou produto) para recalibrar o valor da latência. Porque: a sensibilidade muda com o produto e com as expectativas do usuário.
12. **DEVERIA** usar métricas de experiência agregadas por sessão e por usuário, e não só por requisição. Porque: o usuário decide com base na sessão; métricas por requisição pesam excessivamente usuários muito ativos.
13. **EVITAR** usar correlação entre métrica técnica e métrica de produto como prova de causa, sobretudo em dados agregados sem controle de confundidores. Porque: veja a seção de antipadrões.
14. **EVITAR** mais de poucos guardrails ativos por experimento, com alertas ruidosos. Porque: muitos testes simultâneos elevam falsos alarmes; priorize os que protegem decisão real.
15. **EVITAR** maximizar uma única métrica de produto de curto prazo sem proteção técnica e de longo prazo. Porque: ganhos imediatos (cliques, exibições) podem corroer retenção e confiança.
16. **EVITAR** fixar disponibilidade ou latência "o mais alta possível" como meta. Porque: cada nove adicional tem custo crescente e o usuário deixa de perceber o ganho além de certo ponto.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Precisa saber quanto vale reduzir latência e não há estimativa local | Rodar experimento de lentidão em fração pequena (dois níveis de atraso, duração suficiente para cobrir ciclo semanal) | Se não for possível randomizar, usar experimento natural ou série temporal com controle e declarar menor confiança |
| Mudança de produto adiciona carga (mais dados, mais scripts, mais chamadas) | Incluir braço "apenas lento" para separar efeito da funcionalidade do efeito do atraso | Se o custo de teste for alto, medir a latência adicionada e subtrair o efeito estimado por sensibilidade conhecida |
| Experimento melhora métrica de produto e piora guardrail técnico dentro da margem | Liberar, registrar a dívida e agendar correção | Se fora da margem, reverter ou corrigir antes de ampliar |
| Meta de produto é qualitativa ("tela rápida") | Converter em métrica de experiência, percentil e limite (ex.: p75 abaixo de X ms na jornada Y) com base em pesquisa de usuário e dados de sensibilidade | Se não houver dados, começar pelos limiares de [performance web](../arquitetura-de-clientes/17-performance-web.md), no percentil e na medição de campo definidos lá, e apertar conforme a sensibilidade medida |
| Precisa justificar trabalho técnico sem experimento possível | Apresentar cadeia causal explícita, dados de correlação com controles, referência externa rotulada como hipótese e intervalo de efeito | Se a evidência for só correlação bruta, pedir um piloto ou experimento antes do compromisso grande |
| Correlação forte aparece entre métrica técnica e de produto | Verificar confundidores (dispositivo, rede, mix de usuários), direção causal e agregação; confirmar por experimento | Se não for possível, tratá-la como indício para priorizar teste, não como estimativa de efeito |
| Alvo de confiabilidade em debate | Derivar da tolerância do usuário, do custo da falha e das alternativas dele; ver [observabilidade-e-operacao](../observabilidade-e-operacao/) | Se faltar dado, começar com alvo menos rígido e tornar o orçamento de erro explícito |
| Efeito do desempenho parece nulo no experimento | Checar se a página testada influencia a métrica, se a diferença medida foi suficiente, e rodar teste A/A para validar o aparato | Se tudo estiver válido, aceitar que a velocidade pode não ser o gargalo para esse público e investir em outro lugar |
| Efeito observado é grande demais para ser verdade | Aplicar a lei de Twyman: tratar como suspeito, investigar instrumentação e interação com outros experimentos | Se reproduzido em reteste independente, aceitar |

> Nota (posição minoritária): parte dos praticantes argumenta que os valores publicados de sensibilidade à latência vêm de buscadores e varejo de massa e subestimam ou superestimam o efeito em produtos de nicho ou de uso profissional, em que o usuário tem pouca escolha. A posição dominante (aqui adotada) é usá-los como ordem de grandeza e medir localmente. Outra ressalva minoritária: métricas de experiência padronizadas da indústria podem não correlacionar com o negócio de todo produto, e a correlação por percentil pode ser mais forte que na média da sessão, por isso a escolha da agregação importa.

## Checklist

**Ao planejar**

- [ ] A cadeia atributo técnico → experiência → comportamento → métrica de produto está escrita, com a métrica de cada elo.
- [ ] Há métricas de experiência medidas no cliente real, por percentil e por segmento.
- [ ] A sensibilidade local (valor de 100 ms, de um ponto de disponibilidade) foi medida ou está marcada como hipótese.
- [ ] Os guardrails técnicos fixos da mudança estão listados, com direção, tolerância e ação ao violar.
- [ ] Há verificação de confiança do experimento (razão de amostras, cobertura de eventos).
- [ ] A meta de produto foi convertida em alvo técnico (percentil, limite, jornada) e em orçamento de desempenho quando aplicável.
- [ ] O efeito esperado do trabalho técnico foi diluído pelo segmento afetado e expresso com intervalo.
- [ ] Confundidores conhecidos (dispositivo, rede, sazonalidade) estão tratados no desenho.

**Ao revisar**

- [ ] O argumento usa evidência causal ou declara explicitamente que é correlação.
- [ ] Nenhum guardrail organizacional piorou além da margem; nenhum alerta de confiança disparou.
- [ ] A melhoria de produto não foi comprada com aumento de latência, erro ou custo.
- [ ] Efeitos de curto prazo foram checados contra retenção ou coortes de prazo maior quando a mudança afeta hábito.
- [ ] Resultados excepcionalmente grandes foram investigados antes de serem comunicados.
- [ ] O orçamento de desempenho foi atualizado ou a violação tratada pelo processo combinado.
- [ ] Os alvos técnicos têm dono e são revistos quando a meta de produto muda.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Páginas mais rápidas têm mais conversão, logo acelerar dobra a conversão" a partir de dados observacionais | Controlar por dispositivo, rede e perfil; confirmar por experimento de lentidão ou melhoria randomizada |
| Correlação forte em dados agregados que some ao segmentar (ou aparece só no percentil alto) | Analisar por segmento e percentil; verificar paradoxo de Simpson e viés de sobrevivência (usuários lentos abandonam e saem da amostra) |
| Direção causal invertida: usuários engajados navegam mais fundo e acionam caminhos mais pesados ou mais cacheados | Randomizar a variável técnica; não inferir causa a partir da associação |
| Relatório de latência só com média de servidor | Medir percentis no cliente real e por segmento |
| Guardrails definidos depois que o resultado "ruim" aparece | Fixar o conjunto de proteção, limites e ações antes de lançar o experimento |
| Experimento vence em métrica de produto, mas ninguém olha o custo técnico (peso, erro, carga) | Incluir latência, erro e custo entre os guardrails obrigatórios |
| Painel com dezenas de guardrails que disparam sempre | Reduzir ao conjunto que bloqueia decisão; ajustar limites a variância real |
| Justificativa de investimento técnico baseada em história de outra empresa, sem teste local | Usar como hipótese, rodar experimento local ou piloto e apresentar intervalo |
| Meta técnica "p99 abaixo de X" sem vínculo com jornada ou comportamento | Derivar a meta de uma meta de produto e da sensibilidade medida |
| Alvo de confiabilidade igual ao que o sistema já entrega, ou "100%" | Basear em tolerância do usuário e custo marginal; usar orçamento de erro para decidir |
| Atribuir à aceleração um ganho de produto que veio de outra mudança simultânea | Isolar por experimento ou fazer análise de contribuição com braços separados |
| Otimizar a métrica que mais se move em vez da que mais importa (lei de Goodhart) | Manter métrica de objetivo, métricas guia e guardrails; revisar quando o proxy se descolar |
| Ignorar efeito de longo prazo ("o teste de duas semanas não mostrou queda") | Medir período de pós-tratamento e coortes; desconfiar de efeito de novidade e de adaptação |
| Perda de eventos de telemetria tratada como melhora de latência (sobrevivência do que foi medido) | Verificar cobertura de eventos e razão de amostras antes de comparar |

## Exemplo agnóstico

Cenário: o time propõe reduzir 300 ms do p75 do carregamento da página de produto, ao custo de 6 semanas-pessoa.

```
# 1. Cadeia causal
latencia_p75_cliente -> abandono_na_pagina -> add_ao_carrinho -> conversao -> receita_por_visitante

# 2. Calibração local (experimento de lentidão)
braco_controle    : 80% do tráfego, sem atraso
braco_lento_100ms : 10% do tráfego, +100 ms no servidor
braco_lento_250ms : 10% do tráfego, +250 ms no servidor
duração           : >= 2 semanas (ciclo semanal completo)
guardrail_de_confiança : razão de amostras esperada, cobertura de eventos
resultado (hipotético): conversao: -0,5% por +100 ms (IC 95%: -0,7% a -0,3%)
                        pós-período: efeito residual de -0,1% por 1 semana

# 3. Estimativa para a melhoria proposta (hipótese, não medida)
#    O teste deslocou todas as requisições; a melhoria mexe no p75. Usar a redução MÉDIA por sessão.
reducao_p75           = 300 ms
reducao_media_sessao  = 180 ms            # medida em piloto: o ganho se concentra em parte das sessões
ganho_conversao       = 1,8 * 0,5% = 0,9%  (IC do teste: 0,54% a 1,26%)
fracao_do_tráfego_na_pagina = 60%
ganho_total_esperado  = 0,9% * 60% = 0,54% da conversão geral   (0,32% a 0,76%)
ressalva              = os 2 níveis validam a reta só entre 0 e +250 ms; acelerar está fora dessa faixa,
                        e o IC não cobre esse erro de modelo
valor_anual           = ganho_total * receita_anual_base
decisão               = comparar valor_anual (intervalo inferior) com custo de 6 semanas-pessoa;
                        confirmar com a própria melhoria em teste A/B antes de contar o ganho

# 4. Guardrails da mudança
proteger: p95 de latência da página, taxa de erro visível, custo por requisição, taxa de abandono do checkout
limite  : nenhum pode piorar mais que a margem (p95 +50 ms; erro +0,1 p.p.)
ação    : violação bloqueia ampliação do rollout e reverte

# 5. Orçamento derivado da meta
meta_de_produto  : conversão +0,5% no trimestre via página de produto
alvo_técnico     : p75 <= 2,0 s em rede móvel mediana (era 2,3 s)
orçamento_de_peso: não adicionar bytes ao caminho crítico sem remover equivalente
verificação      : integração contínua (lab) + monitoramento real por percentil
```

Interpretação: a decisão usa o limite inferior do intervalo, não o ponto central, e o trabalho só avança se esse limite superar o custo; mesmo assim, o ganho é hipótese até o teste da melhoria. O orçamento de desempenho mantém o ganho depois da entrega.

## Referências

**Livros**

- Betsy Beyer et al. (org.), *Site Reliability Engineering*, cap. 3 "Embracing Risk" e cap. 4 "Service Level Objectives" — https://sre.google/sre-book/introduction/ e https://sre.google/sre-book/service-level-objectives/ — embasa: confiabilidade como decisão de produto (100% é alvo errado; o usuário não distingue além de certo ponto), orçamento de erro como balanço entre velocidade de entrega e confiabilidade, e regras para derivar alvos da necessidade do usuário (começar frouxo, poucos alvos, métrica simples).
- Ron Kohavi, Diane Tang e Ya Xu, *Trustworthy Online Controlled Experiments*, cap. 7 "Metrics for Experimentation and the Overall Evaluation Criterion" e cap. 5 "Speed Matters" — https://www.cambridge.org/core/books/trustworthy-online-controlled-experiments/metrics-for-experimentation-and-the-overall-evaluation-criterion/4EA73D169EC43B58991D6824717E8FD3 — embasa: taxonomia de métricas (objetivo, guia, proteção organizacional e de confiança) e o experimento de lentidão como método de estimativa do valor do desempenho. (não aberto: citado por conhecimento consolidado; as regras sobre guardrails e experimento de lentidão estão confirmadas pelo resumo do artigo de regras práticas e pela página do artigo KDD 2013 abaixo)
- Nicole Forsgren, Jez Humble e Gene Kim, *Accelerate*, caps. 1 e 2 — (não aberto: citado por conhecimento consolidado) — embasa: ligação entre práticas técnicas de entrega e resultado organizacional; usado apenas como contexto, nenhuma regra deste tópico depende exclusivamente dele.

**Artigos/papers**

- Ron Kohavi, Alex Deng, Brian Frasca, Toby Walker, Ya Xu e Nils Pohlmann, *Online Controlled Experiments at Large Scale*, KDD 2013 — https://exp-platform.com/large-scale/ — embasa: experimentos negativos (degradar a experiência a curto prazo para aprender) devem ser executados; uso de alertas em vez de testes prévios exaustivos; cuidados de confiança (falsos positivos, interação entre experimentos).
- Ron Kohavi et al., *Seven Rules of Thumb for Web Site Experimenters* (KDD 2014), via resumo de Adrian Colyer — https://blog.acolyer.org/2017/09/26/seven-rules-of-thumb-for-web-site-experimenters/ — embasa: desenho do experimento de lentidão (frações de usuários com +100 ms e +250 ms por duas semanas), aproximação linear, ordem de grandeza do efeito de latência, lei de Twyman, diluição por tamanho de segmento, probabilidade real de acerto de um resultado aparentemente excepcional. (O resumo é secundário; as cifras devem ser tratadas como referência de ordem de grandeza.)
- Jake Brutlag, *Speed Matters for Google Web Search* (2009) — https://services.google.com/fh/files/blogs/google_delayexp.pdf — embasa: existência do experimento de atraso controlado (100 a 400 ms) com redução de buscas por usuário e efeito residual após remover o atraso. (Aberto, mas o PDF não foi legível pela ferramenta; os números vêm do resumo da sessão da conferência, abaixo.)

**Blogs**

- Resumo da sessão do Velocity 2009 (Schurman e Brutlag) — https://www.webperformance.com/load-testing-tools/blog/2009/06/velocity-conference-business-impact-of-performance/ — embasa: atraso de 2 s reduz receita por usuário em mais de 4%; atrasos de 100–400 ms aumentam abandono de forma significativa; satisfação continua a cair em seis semanas de lentidão; renderização incremental melhora satisfação. (Fonte secundária.)

**Sites/guias de referência**

- web.dev, *Relating site speed and business metrics* — https://web.dev/articles/site-speed-and-business-metrics — embasa: método (escolher uma página, medir em campo, criar variante mais rápida sem mudar a interface, dividir tráfego, segmentar e comparar), ressalvas para ausência de correlação (influência da página, diferença insuficiente, falha de teste, teste A/A, público insensível).
- web.dev, *Farfetch case study* — https://web.dev/case-studies/farfetch.md.txt — embasa: orçamentos de desempenho por jornada com processo de violação e verificação em integração contínua; correlação entre métricas de experiência e conversão usada em modelo de caso de negócio, confirmada por teste A/B (ganho de 1 a 5% de conversão).
- WPO Stats — https://wpostats.com/ — embasa: coletânea de estudos de caso que ligam desempenho a conversão, rejeição e receita; evidência heterogênea, majoritariamente observacional, usada como hipótese e não como parâmetro de cálculo.
