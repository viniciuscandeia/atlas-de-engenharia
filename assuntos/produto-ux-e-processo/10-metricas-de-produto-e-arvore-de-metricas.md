---
assunto: produto-ux-e-processo
topico: metricas-de-produto-e-arvore-de-metricas
resumo: "Como escolher métrica norte, decompô-la em métricas de entrada (árvore), classificar métricas por modelos de categorias, definir cada uma sem ambiguidade e evitar vaidade e efeitos perversos de metas."
quando_ler: "ao definir o que um produto ou funcionalidade deve medir, ao propor metas numéricas, ao revisar um painel de métricas ou ao decidir quais eventos o sistema precisa registrar"
relacionados: [produto-ux-e-processo/01-fundamentos-de-produto-e-processo, produto-ux-e-processo/11-analise-de-comportamento-de-uso, produto-ux-e-processo/12-metricas-de-produto-e-decisoes-tecnicas, produto-ux-e-processo/13-metas-e-alinhamento-por-resultados, produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b, produto-ux-e-processo/17-validade-e-armadilhas-de-experimentos, produto-ux-e-processo/22-metricas-de-fluxo-de-trabalho, produto-ux-e-processo/27-antipadroes-e-criterios-de-escolha-em-produto-e-processo, observabilidade-e-operacao, engenharia-de-dados-e-analitica]
---
# Métricas de produto: modelos, hierarquia e definição

## Conceitos

**Métrica** é uma quantidade calculada de forma repetível a partir de observações, usada para reduzir a incerteza sobre uma pergunta que alguém precisa decidir. Uma métrica sem decisão associada é ruído. Medir não exige exatidão: exige que a incerteza diminua o bastante para escolher entre alternativas.

**Cadeia de clarificação.** Para medir algo vago ("qualidade", "engajamento"), pergunte: se isso importa, que diferença observável produz? Se é observável, é detectável como quantidade ou faixa. Se é detectável como faixa, é mensurável. O ponto de partida é sempre a decisão que a medição apoia.

**Métrica norte (north star).** Uma única métrica que expressa o valor que o usuário recebe do produto e que lidera a receita em vez de segui-la. Propriedades que a qualificam:

- reflete valor entregue ao usuário, não só atividade (visitas, cadastros);
- comunica a estratégia do produto a quem a lê;
- está dentro da esfera de influência do produto (não é tendência de mercado);
- é indicador antecedente do resultado de negócio (receita, margem);
- fica um nível além do alcance direto: se um time consegue movê-la diretamente, ela provavelmente é só um gatilho, não valor.

**Métricas de entrada (input metrics).** Fatores que, em conjunto, produzem a métrica norte e que times conseguem mover com trabalho cotidiano. A métrica norte é o resultado; as entradas são as alavancas. Em geral são poucas (3 a 5) e cobrem dimensões como amplitude (quantos usuários), frequência, profundidade e eficiência.

**Árvore de métricas.** Decomposição hierárquica de um resultado em termos de fatores que o determinam, de preferência por identidade aritmética ou causal plausível:

```
resultado de negócio (consequente, lento)
  └─ métrica norte (valor entregue por período)
       ├─ entrada A: amplitude   = usuários que ativam
       ├─ entrada B: frequência  = sessões de valor por usuário ativo
       ├─ entrada C: profundidade= valor por sessão
       └─ entrada D: retenção    = proporção que continua ativa
             └─ métricas de trabalho do time (o que um time muda na semana)
```

Cada nível é hipótese sobre causa, não prova. Folhas devem ser acionáveis por um time; a raiz deve interessar à liderança. Métricas de proteção (guardrail) ficam ao lado da árvore: não são alavancas, são o que não pode piorar.

**Indicadores antecedentes e consequentes.** Consequente (lagging) descreve o que já aconteceu e é preciso, mas lento (receita, cancelamento anual). Antecedente (leading) prediz o consequente e responde cedo, mas depende de uma suposição de correlação que precisa ser verificada (taxa de ativação, retorno em 7 dias). Equipes que só olham consequentes descobrem problemas tarde; equipes que só olham antecedentes podem otimizar um proxy que deixou de correlacionar.

**Modelos de categorias.** Não são métricas; são listas de categorias para decidir explicitamente o que incluir ou excluir.

| Modelo | Categorias | Foco | Quando é mais útil |
|---|---|---|---|
| Funil de aquisição a receita (AARRR) | aquisição, ativação, retenção, indicação, receita | ciclo de vida de negócio do cliente | produtos com funil de conversão e crescimento |
| HEART | felicidade (atitude), engajamento, adoção, retenção, sucesso de tarefa | experiência do usuário em escala | qualidade de UX de produto ou funcionalidade |
| Metas, sinais, métricas | processo, não categorias | ligar meta a medição | sempre, como passo que antecede qualquer modelo |

Os dois modelos sobrepõem retenção; HEART acrescenta atitude e sucesso de tarefa, AARRR acrescenta receita e indicação. Não é obrigatório usar todas as categorias: omitir uma é decisão explícita (engajamento pode não fazer sentido em ferramenta de trabalho compulsória, onde importam mais sucesso de tarefa e felicidade).

**Métrica de vaidade.** Número que parece bom e não muda nenhuma decisão. Sinais típicos: total acumulado que só cresce, contagem bruta sem denominador, sem relação causal clara com valor (visualizações, cadastros acumulados, downloads, seguidores). Teste útil: o que eu faria diferente se o número subisse ou caísse 20%? Se nada, é vaidade. Nota: uma métrica de vaidade pode servir como antecedente fraco, desde que ninguém a manipule e a correlação seja verificada; o erro é tratá-la como objetivo.

**Definição operacional.** Especificação que permite a duas pessoas calcularem o mesmo número a partir do mesmo dado. Campos mínimos: nome, pergunta de decisão, fórmula (numerador e denominador), população elegível, janela de tempo e fuso, evento ou fato que conta, exclusões (robôs, testes internos, contas de teste), granularidade, fonte única de verdade, dono, frequência de cálculo e limitações conhecidas.

**Lei de Goodhart (e de Campbell).** Quando uma medida vira meta, deixa de ser boa medida: quanto mais uma métrica quantitativa orienta decisões e incentivos, mais pressão há para distorcê-la ou jogá-la. É o mecanismo pelo qual métrica de entrada vira alvo e para de medir o que media. A formulação tem origem em Goodhart (1975, economia monetária) e em Campbell (anterior, ciências sociais); a frase popular vem de Strathern, que a parafraseou.

## Regras

1. **DEVE** começar pela decisão e pelo objetivo, depois pelo sinal, depois pela métrica (metas, sinais, métricas). Porque: métrica sem meta não orienta ação e a discussão de metas expõe discordâncias entre pessoas do time antes de medir.
2. **DEVE** escolher métrica norte que meça valor entregue ao usuário por período (por exemplo, usuários que concluíram o resultado que vieram buscar), não atividade nem receita. Porque: receita é consequente; atividade pode subir sem valor.
3. **DEVE** garantir que a métrica norte não possa ser movida diretamente por um único time, só por suas entradas. Porque: se moves direto, é gatilho ou meta de vaidade, e a árvore perde função.
4. **DEVE** decompor a métrica norte em poucas entradas (3 a 5) que cada time consiga mover e atribuir a elas um dono. Porque: entradas sem dono não geram trabalho; muitas entradas diluem foco.
5. **DEVE** escrever a definição operacional completa (campos listados em Conceitos) antes de calcular a primeira vez e versionar mudanças. Porque: sem isso dois painéis exibem números diferentes para o mesmo nome e a discussão vira sobre o número, não sobre o produto.
6. **DEVE** expressar métricas como razões, taxas ou médias por usuário, com denominador explícito, e fixar a coorte e a janela. Porque: totais crescem com a base e escondem deterioração.
7. **DEVE** acompanhar cada métrica de alvo com pelo menos uma métrica de contrapeso (proteção) que detecte o efeito perverso mais provável. Porque: otimizar um número isolado o degrada à custa de outro (velocidade versus qualidade, conversão versus retenção).
8. **DEVE** registrar, para cada antecedente, a hipótese de correlação com o consequente e reavaliá-la com dados periodicamente. Porque: proxies perdem validade quando o comportamento ou o produto mudam.
9. **DEVERIA** usar um modelo de categorias (funil de conversão, categorias de experiência) como lista de verificação para não esquecer dimensões, e decidir por escrito quais categorias ficam de fora. Porque: lacunas por esquecimento levam a pontos cegos; lacunas por decisão são aceitas.
10. **DEVERIA** combinar atitude (pesquisa) com comportamento (uso) e com achados qualitativos. Porque: nenhuma métrica isolada captura a experiência; triangulação dificulta jogar o sistema e revela o porquê.
11. **DEVERIA** limitar o foco a uma métrica de maior prioridade por vez (a que mede o maior risco atual) e trocá-la quando o estágio do produto mudar. Porque: produtos em estágios diferentes têm riscos diferentes (valor, retenção, crescimento, economia unitária).
12. **DEVERIA** definir linha de corte, prazo e resposta antes de ver os resultados. Porque: metas fixadas depois dos dados são racionalizações.
13. **DEVERIA** preferir métricas sensíveis, resistentes à manipulação e mensuráveis em tempo útil como entradas. Porque: o ciclo de aprendizado depende de sinal rápido e confiável.
14. **EVITAR** métrica norte que seja receita, contagem acumulada, visualizações ou downloads. Porque: ou chega tarde, ou só cresce, ou não tem relação clara com valor.
15. **EVITAR** vincular remuneração, promoção ou punição individual a uma métrica única. Porque: é o gatilho principal da lei de Goodhart.
16. **EVITAR** copiar a métrica norte ou os valores de referência de outra empresa. Porque: modelo de negócio e estágio diferem; use referências como ponto de partida e meça sua própria linha de base.
17. **EVITAR** tratar correlação entre entrada e norte como causa. Porque: só experimento controlado ou análise causal justifica investir em uma alavanca; veja [fundamentos de experimentação](./14-fundamentos-de-experimentacao-e-testes-a-b.md).
18. **EVITAR** tratar "o que dá para medir hoje" como "o que importa". Porque: métrica disponível por conveniência desvia o foco; quando faltar dado, registre a lacuna e peça instrumentação, em vez de trocar o objetivo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O produto entrega um resultado repetido ao usuário (reservar, publicar, resolver) | Métrica norte = quantidade de usuários (ou contas) que obtiveram o resultado por semana ou mês | Se o valor é contínuo (consumo), use tempo ou volume de consumo qualificado, com contrapeso de qualidade |
| Produto em fase inicial, sem retenção comprovada | Métrica de maior prioridade = retorno espontâneo (retenção por coorte) | Se já retém, priorize crescimento ou economia unitária |
| O time quer uma meta de volume (cadastros, visualizações) | Reformule como razão com denominador e etapa de ativação (por exemplo, % que ativa em 7 dias) | Se não há decisão associada, não meça |
| Precisa diagnosticar experiência de uma funcionalidade | Use categorias de experiência (atitude, engajamento, adoção, retenção, sucesso de tarefa) com metas, sinais, métricas | Para ciclo de negócio e conversão, use funil de aquisição a receita |
| Produto de uso obrigatório (ferramenta interna, fluxo regulatório) | Dê peso a sucesso de tarefa e atitude; trate engajamento só por funcionalidade | Em produto de livre escolha, engajamento e retenção entram no centro |
| Dois times dizem ter "o mesmo número" e divergem | Publique a definição operacional e a consulta única; derive ambos dela | Se as populações são intencionalmente diferentes, dê nomes diferentes |
| Métrica virou alvo com incentivo | Adicione contrapeso, rotacione ou reduza o peso do alvo, revise a definição e verifique manipulação por amostragem qualitativa | Se o incentivo é indispensável, escolha métricas difíceis de forjar e agregue em nível de time |
| Antecedente e consequente divergem há vários ciclos | Reavalie a hipótese: o proxy perdeu validade | Se divergem por ruído sazonal, estenda a janela |
| A árvore tem uma folha que não é acionável por nenhum time | Decomponha mais ou remova da árvore | Se é fator externo, trate como contexto, não como meta |
| Falta evento para calcular uma entrada | Registre a lacuna e envie requisito de instrumentação (veja [instrumentação e esquema de eventos](../engenharia-de-dados-e-analitica/)) | Não troque a entrada por proxy fácil sem registrar a perda de fidelidade |
| Métrica é operacional (disponibilidade, latência, erros) | Trate como indicador de nível de serviço (veja [observabilidade e operação](../observabilidade-e-operacao/)) | Se afeta experiência, use como contrapeso na árvore |
| Métrica é do fluxo de entrega (lead time, vazão) | Veja [métricas de fluxo de trabalho](./22-metricas-de-fluxo-de-trabalho.md) | Não misture com métricas de produto na mesma árvore |

> Nota (posição minoritária): defensores de ampla pluralidade de métricas e críticos da métrica norte única argumentam que uma só métrica amplifica a lei de Goodhart e esconde danos a longo prazo (viciar, estimular conteúdo extremo). A posição dominante, adotada aqui, mantém uma métrica norte, mas exige contrapesos, triangulação com pesquisa qualitativa e revisão periódica da métrica.

> Nota (posição minoritária): alguns autores consideram toda métrica de vaidade inútil. A posição dominante em produto trata o termo como diagnóstico (sem decisão associada, só cresce) e admite uso como antecedente fraco quando a correlação é verificada e não há manipulação.

> Nota (divergência de vocabulário): "indicadores-chave" ou "metas" às vezes são usados como sinônimos de métrica. Aqui, métrica é o número, meta é o valor-alvo em data e objetivo é o resultado desejado. A gestão por metas está em [metas e alinhamento por resultados](./13-metas-e-alinhamento-por-resultados.md).

## Checklist

**Ao planejar**

- [ ] Há uma decisão ou objetivo que a métrica apoia, escrito em uma frase.
- [ ] A cadeia de clarificação foi aplicada: o que mudaria no mundo observável se o conceito estivesse presente?
- [ ] A métrica norte mede valor entregue por período e é antecedente da receita.
- [ ] A métrica norte não pode ser movida direto por um único time.
- [ ] A árvore tem 3 a 5 entradas, cada uma com dono e ligada à norte por hipótese explícita.
- [ ] Cada entrada tem uma métrica de contrapeso ou proteção.
- [ ] Foi decidido por escrito quais categorias de experiência ou de funil ficam de fora e por quê.
- [ ] Cada métrica tem definição operacional completa: fórmula, população, janela, fuso, exclusões, fonte, dono.
- [ ] Métricas são razões, taxas ou médias por usuário, com denominador explícito.
- [ ] Os eventos necessários existem ou há requisito de instrumentação registrado.
- [ ] Linha de corte, prazo e resposta combinados antes de ver o resultado.
- [ ] A lacuna entre "o que importa" e "o que dá para medir" foi registrada.

**Ao revisar**

- [ ] Cada métrica responde "o que faremos diferente se mudar 20%?".
- [ ] Nenhuma métrica norte é receita, total acumulado, visualização ou download.
- [ ] Duas pessoas calculando a mesma métrica da definição chegam ao mesmo número (teste cego).
- [ ] Existe versão da definição e histórico de mudanças; mudanças de definição quebram séries e foram sinalizadas.
- [ ] A relação antecedente para consequente foi checada com dados recentes.
- [ ] Há sinais de jogo do sistema: métrica subindo com contrapeso caindo, mudança de definição conveniente, concentração de ganho em poucos casos.
- [ ] Incentivos individuais não dependem de uma única métrica.
- [ ] Métricas de atitude (pesquisa) e de comportamento (uso) aparecem juntas.
- [ ] Segmentos relevantes (novos e antigos, canais, planos) foram separados quando a média mistura populações.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Painel dominado por totais acumulados que só sobem | Troque por razões por coorte e janela fixa; exija denominador |
| Métrica norte é receita ou crescimento de cadastros | Substitua por valor entregue por período; mantenha receita como consequente |
| Cinco métricas "norte" ao mesmo tempo | Escolha uma por estágio; as demais viram entradas ou contrapesos |
| Entrada que nenhum time move ou cujo dono é "todos" | Atribua dono ou remova da árvore |
| Dois relatórios mostram valores diferentes com o mesmo nome | Publique definição operacional e consulta única; renomeie quando populações diferem |
| Definição só existe na cabeça de um analista | Escreva e versione a definição; teste cego com outra pessoa |
| Contagem de usuários ativos sobe e ninguém sabe se são novos ou recorrentes | Separe adoção e retenção; reporte por coorte |
| Meta de tempo de atendimento "melhorou" e a resolução piorou | Adicione contrapeso de resolução no primeiro contato; meça o resultado, não o processo |
| Tentativas de cancelamento abandonadas contadas como retenção | Medir retenção por comportamento posterior; revisar o fluxo que mascara a saída |
| Avaliações pressionadas pelo próprio avaliado (pedido de "nota máxima") | Combine nota com sucesso de tarefa e comportamento; amostre qualitativamente |
| Time acompanha só consequentes e descobre churn dois meses depois | Adicione antecedentes (ativação, retorno em 7 dias) com hipótese verificada |
| Antecedente continua "verde" enquanto o consequente cai | Reavalie correlação; o proxy foi otimizado até perder significado |
| Eventos tão cripticos que só analistas leem os números | Nomeie métricas e eventos em linguagem de negócio; abra o painel à organização |
| Metas fixadas depois de ver os dados | Fixar linha de corte, prazo e resposta antes |
| Valores de referência de outra empresa usados como meta | Medir a própria linha de base e melhorar em relação a ela |
| Correlação entre entrada e norte tratada como causa | Experimento controlado ou análise causal antes de investir na alavanca |
| Métrica escolhida porque já existe no sistema | Escolha pelo objetivo; se faltar dado, registre lacuna e peça instrumentação |

## Exemplo agnóstico

Produto: serviço onde clientes reservam e usam um recurso (agendamento). Passo a passo de metas, sinais, métricas e árvore.

```
Meta: clientes obtêm o resultado que vieram buscar, de forma repetida.

Métrica norte (valor entregue por semana)
  N = contas distintas com >= 1 reserva concluída e confirmada na semana ISO
      (conclui = estado "realizada", não "criada")

Árvore (a primeira linha é identidade aritmética)
  N(S) = estreantes(S) + N(S-1) * E3(S) + reativadas(S)
         estreantes = contas cuja 1ª reserva concluída cai em S
         reativadas = contas já ativadas antes, sem reserva em S-1, que concluem em S
  entradas:
    E1 ativação    = contas novas com 1ª reserva concluída em até 7 dias / contas novas  -> estreantes
    E2 reativação  = reativadas(S) / contas já ativadas que ficaram sem reserva em S-1   -> reativadas
    E3 retorno     = contas ativas em S-1 que concluem >= 1 reserva em S / contas ativas em S-1
    E4 sucesso     = reservas iniciadas que terminam concluídas / reservas iniciadas     -> as três parcelas
  fora da árvore:
    reservas por conta ativa (profundidade): 1 ou 5 reservas contam a mesma conta uma vez, logo não move N
  contrapesos:
    C1 satisfação (pesquisa pós-uso, mediana) -- não cair
    C2 taxa de cancelamento pelo cliente        -- não subir
    C3 custo de atendimento por reserva         -- não subir

Definição operacional (E3)
  nome:        retorno_semanal_1
  decisão:     priorizar melhoria de lembretes e reengajamento
  numerador:   contas_ativas(S-1) ∩ contas_com_reserva_concluida(S)
  denominador: contas_ativas(S-1)
  conta:       evento "reserva.concluida" com conta_id válido
  exclui:      contas de teste, contas internas, reservas geradas por importação
  janela:      semana ISO em UTC-3; corte às 00:00 de segunda
  granularidade: conta (não usuário)
  fonte única: tabela fato_reserva_concluida, versão 3 da definição
  dono:        time de retenção; revisão trimestral
  limites:     contas com múltiplos membros contam uma vez; mudança de fuso quebra série

Linha de corte (antes de ver dados)
  E3: sair de 38% para 45% em 2 trimestres; se < 40% no fim do primeiro,
      revisar hipótese de lembretes e priorizar investigação qualitativa.

Verificação de vaidade
  "total de reservas criadas": só sobe, sem denominador, não distingue conclusão
  -> descartada como alvo; mantida como contexto.

Verificação de jogo
  Se E1 ou E2 sobe e E3 cai: reserva irrisória só para a conta contar como ativa? amostrar 30 contas.
```

## Referências

**Livros**

- Alistair Croll e Benjamin Yoskovitz, *Lean Analytics*, Parte 1 (Stop Lying to Yourself: métrica boa é comparativa, razão, muda comportamento; vaidade; antecedente e consequente; uma métrica que importa) — https://books.google.com/books/feeds/volumes?q=isbn:9781449335670 (página de catálogo aberta: Google Books; texto não aberto: o site da editora retornou acesso negado) (não aberto: citado por conhecimento consolidado) — confirmado por resumo detalhado em https://raw.githubusercontent.com/wondelai/skills/main/lean-analytics/SKILL.md — embasa: critérios de boa métrica (comparativa, razão, muda comportamento), estágios, métrica única com contrapeso e linha de corte.
- Douglas Hubbard, *How to Measure Anything*, cap. 2 (cadeia de clarificação) — https://www.howtomeasureanything.com/3rd-edition/ (página aberta: lista capítulos e materiais; texto não aberto) (não aberto: citado por conhecimento consolidado; a regra de medir como redução de incerteza e a cadeia de clarificação não foram confirmadas em fonte aberta além de resumos de busca) — embasa: medir como redução de incerteza e a cadeia de clarificação.
- Ron Kohavi, Diane Tang e Ya Xu, *Trustworthy Online Controlled Experiments*, cap. 6 (métricas de meta, de direcionamento e de proteção) — https://experimentguide.com/ (página oficial aberta) e resumo em https://alexakimenko.github.io/experiments/2023/10/02/experiments-part1-metrics — embasa: taxonomia meta, direcionamento (driver) e proteção (guardrail); direcionamento deve ser sensível, acionável e resistente a manipulação.

**Artigos/papers**

- Kerry Rodden, Hilary Hutchinson e Xin Fu, *Measuring the User Experience on a Large Scale: User-Centered Metrics for Web Applications* (CHI 2010) — https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/36299.pdf — embasa: HEART, PULSE, metas-sinais-métricas, normalização por usuário, omissão explícita de categorias, triangulação.
- Dave McClure, *Startup Metrics for Pirates* — https://www.slideshare.net/dmc500hats/startup-metrics-for-pirates-long-version — embasa: modelo de cinco estágios (aquisição, ativação, retenção, indicação, receita), múltiplos passos de conversão, dono por métrica.
- Marilyn Strathern, *'Improving Ratings': Audit in the British University System* (1997) — https://en.wikipedia.org/wiki/Goodhart%27s_law (só aparece nos resultados de busca, não aberta; artigo original não aberto: citado por conhecimento consolidado) — embasa: origem da formulação popular da lei de Goodhart.

**Blogs**

- Amplitude, *What Makes a Good vs Bad North Star Metric* — https://www.amplitude.com/blog/good-bad-north-star-metric — embasa: critérios da métrica norte, maus candidatos (vaidade, consequentes, receita), teste de valor ao cliente, regra "se movê-la direto, provavelmente não é boa".
- Amplitude, *Product metric pitfalls* — https://amplitude.com/blog/product-metric-pitfalls — embasa: vaidade, ratios por coorte, só consequentes, métricas incompreendidas.
- Mountain Goat Software, *Are Vanity Metrics Really All That Bad?* — https://www.mountaingoatsoftware.com/agile/are-vanity-metrics-really-all-that-bad — embasa: definição de vaidade como ausência de causa e efeito, uso como antecedente fraco, risco de manipulação.
- Nielsen Norman Group, *Campbell's Law* — https://www.nngroup.com/articles/campbells-law/ — embasa: lei de Goodhart e de Campbell em UX, exemplos de efeitos perversos, mitigações (combinar métricas, pesquisa qualitativa).

**Sites/guias de referência**

- Amplitude, *North Star Playbook* — https://amplitude.com/north-star — embasa: estrutura do framework (métrica norte e entradas conectando cliente, produto e negócio); capítulos não abertos além da página inicial. Critérios e entradas confirmados pela busca e pela postagem do blog acima.
