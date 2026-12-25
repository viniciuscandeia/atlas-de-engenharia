---
assunto: produto-ux-e-processo
topico: analise-de-comportamento-de-uso
resumo: "Como ler comportamento agregado de usuários com funis, coortes e curvas de retenção, definir ativação e retenção conforme a frequência natural de uso e evitar erros de interpretação."
quando_ler: "ao definir retenção ou ativação de um produto, montar um funil, projetar relatório de coortes ou interpretar uma mudança de métrica agregada"
relacionados: [produto-ux-e-processo/10-metricas-de-produto-e-arvore-de-metricas, produto-ux-e-processo/12-metricas-de-produto-e-decisoes-tecnicas, produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b, produto-ux-e-processo/17-validade-e-armadilhas-de-experimentos, produto-ux-e-processo/09-feedback-continuo-de-usuarios-em-producao, engenharia-de-dados-e-analitica, observabilidade-e-operacao]
---
# Análise de comportamento de uso: funis, coortes e retenção

Este tópico trata da leitura do comportamento agregado dos usuários. Não cobre o projeto e a taxonomia dos eventos que alimentam a análise (ver [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/) e [componentes-comuns-de-produto](../componentes-comuns-de-produto/)), nem o armazém, os pipelines e a qualidade dos dados (ver [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/)), nem a inferência causal por experimento (ver [14-fundamentos-de-experimentacao-e-testes-a-b](./14-fundamentos-de-experimentacao-e-testes-a-b.md) e [17-validade-e-armadilhas-de-experimentos](./17-validade-e-armadilhas-de-experimentos.md)). A definição e a hierarquia das métricas estão em [10-metricas-de-produto-e-arvore-de-metricas](./10-metricas-de-produto-e-arvore-de-metricas.md).

## Conceitos

**Evento crítico.** Ação que representa valor real entregue ao usuário (corrida concluída, mensagem enviada, relatório gerado), não mera presença (abrir o aplicativo). É a base de "usuário ativo" e de "retido". Escolher o evento errado produz uma retenção que mede hábito de abrir, não valor.

**Intervalo de uso natural.** Frequência com que um usuário saudável deveria voltar: diária (mensageria, jogos), semanal (exercício, planejamento), mensal (folha, fatura), trimestral ou anual (viagem, declaração). Toda janela de medição (coorte, retenção, churn) deve ser compatível com esse intervalo. Medir produto semanal em janelas diárias mostra quase zero de retenção; medir produto diário em janelas mensais esconde o abandono.

**Coorte.** Grupo de usuários que compartilham uma característica de entrada, observado ao longo do tempo desde o ponto de entrada de cada um (tempo relativo, não calendário).

- *Coorte de aquisição*: por data de primeiro uso, cadastro ou primeira compra. Responde "quando" a retenção mudou (efeito de versão, campanha, mudança de onboarding).
- *Coorte comportamental*: por ações realizadas (ou não) em uma janela, independentemente da data de entrada. Responde "por que" alguns retêm e outros não, e gera hipóteses sobre ativação.
- Combinação recomendada: coorte de aquisição para achar a tendência, comportamental para explicá-la.

**Tabela triangular de coortes.** Linhas = coortes; coluna 0 = tamanho da coorte; colunas seguintes = percentual ativo após cada período desde a entrada. Ler:

- *na horizontal*: a curva de uma coorte;
- *na vertical*: coortes comparadas no mesmo ponto do ciclo de vida (melhorando ou piorando?);
- *na diagonal*: eventos de calendário que afetam todas as coortes ao mesmo tempo (lançamento, queda de serviço, feriado, sazonalidade);
- *faixa horizontal anômala*: efeito específico da coorte (campanha, canal, mercado novo);
- *picos verticais periódicos*: renovação, fim de teste gratuito, ciclo de cobrança.

**Curva de retenção.** Percentual da coorte ativo em função do tempo desde a entrada. Três formatos:

- *Declinante até zero*: sem encaixe produto-mercado para aquela população; crescer topo de funil só repassa usuários por um balde furado.
- *Achatando (platô)*: parcela estável volta sempre; quanto mais alto o platô, mais saudável o produto.
- *Sorriso*: a curva sobe depois de um mínimo (retorno de inativos, efeito de rede, melhoria do produto).
Quase todo produto acaba decaindo no longo prazo; o objetivo prático é: se declina, achatar; se achata, elevar o platô; se sorri, manter.

**Definições de retenção** (com a mesma coorte e o mesmo evento crítico):

| Tipo | Fórmula | Quando usar |
|---|---|---|
| Retorno no dia N (limitada) | ativos exatamente no período N ÷ coorte do período 0 | uso diário ou hábito rígido |
| Retorno no dia N ou depois (ilimitada) | ativos no período N ou em qualquer posterior ÷ coorte | uso esporádico; seu complemento é o churn acumulado |
| Retorno em faixa (customizada) | ativos em qualquer período dentro da faixa ÷ coorte, por faixa | cadência conhecida e não padrão |
| Retenção de receita | receita da coorte no período N ÷ receita inicial | assinatura e recorrência; pode passar de 100% com expansão enquanto a retenção de usuários cai |

**Ativação e momento de valor.** Ativação é a taxa com que novos usuários chegam ao primeiro momento em que percebem o valor central. "Momento de valor" (aha) só é um bom alvo se for um comportamento mensurável, dentro de uma janela de tempo, que prediz retenção posterior. Sentir valor e o comportamento que prediz retenção podem ser coisas diferentes.

**Fases da retenção.** Inicial (adoção ou dormência, onde ocorre a maior parte do churn), intermediária (o novo deixa de ser novidade; criar hábito) e longa (manter valor com evolução do produto).

**Contabilidade de crescimento.** Em cada período, a base ativa se decompõe em novos, atuais (retidos), ressuscitados (voltaram após inatividade) e perdidos (churn). Razão de crescimento = (novos + ressuscitados) ÷ perdidos; acima de 1 a base cresce, abaixo de 1 encolhe. Uma curva de retenção única mistura esses grupos; a decomposição mostra qual deles move a base.

**Funil.** Sequência ordenada de passos que levam a um resultado (ativação, compra, conclusão); cada passo mostra quantos entram, quantos avançam e quanto tempo levam. Serve para localizar o passo de maior perda, não para explicar a causa dela.

**Segmentação.** Quebra de qualquer métrica por atributo relevante ao negócio (canal, plano, perfil, dispositivo, país, papel do usuário, coorte). Previne o paradoxo de Simpson e revela que a média esconde grupos com comportamento oposto.

**Frequência e profundidade.** Frequência: quantos períodos ativos por janela (ex.: dias ativos por semana); razão ativos diários ÷ ativos mensais é um indicador de engajamento que antecede a queda de retenção. Profundidade: quantas funcionalidades ou quanto volume de uso por usuário ativo. Retenção agregada pode esconder funcionalidades fracas, então medir também por funcionalidade.

**Churn.** Fração da base (ou da receita) perdida no período. Em produto sem contrato, "perdido" é uma inatividade definida a partir do intervalo natural de uso (ex.: sem evento crítico por 2 a 3 intervalos naturais); sem essa definição explícita, o churn não é comparável entre períodos.

## Regras

1. **DEVE** definir retenção como retorno ao evento crítico, nunca como abertura ou login, a menos que a abertura seja o próprio valor. Porque: a retenção por presença infla o número e esconde o abandono real.
2. **DEVE** fixar a janela de medição pelo intervalo de uso natural e registrar essa decisão junto da métrica. Porque: janela diária em produto semanal mostra queda inexistente; janela mensal em produto diário esconde-a.
3. **DEVE** escolher o tipo de retenção pela cadência: limitada no dia N para hábito diário, ilimitada ("N ou depois") para uso esporádico, faixas para cadência conhecida e irregular. Porque: usuário que pula o dia exato conta como perdido na versão limitada, embora volte no dia seguinte.
4. **DEVE** analisar retenção por coorte (tempo relativo), e só então agregar. Porque: a média ponderada por tamanho de coorte é dominada pelas coortes grandes e mascara piora ou melhora nas novas.
5. **DEVE** exibir o tamanho (n) de cada coorte e de cada segmento ao lado do percentual e não concluir com n pequeno. Porque: percentual extremo em grupo pequeno costuma ser ruído.
6. **DEVE** tratar a curva por forma: se declina a zero, corrigir valor central antes de investir em aquisição; se acha um platô, mirar o nível do platô. Porque: o ganho de uma tática de topo de funil se perde quando o balde está furado.
7. **DEVE** tratar um comportamento inicial "preditor de retenção" como hipótese até validar causalmente (experimento que aumente a taxa do comportamento e meça se a retenção sobe). Porque: usuários motivados fazem o comportamento e ficam por razões independentes dele.
8. **DEVE** comparar retidos e perdidos ao procurar um preditor, nunca só retidos. Porque: olhar só sobreviventes faz qualquer comportamento popular parecer causa (viés de sobrevivência).
9. **DEVE** controlar canal, período e segmento ao comparar quem fez e quem não fez o comportamento candidato. Porque: uma campanha atípica sozinha cria correlação falsa.
10. **DEVE** exigir que a diferença entre coortes comportamentais persista até o horizonte relevante (ex.: dia 30), não apenas nos primeiros dias. Porque: curvas que convergem cedo indicam estímulo de curto prazo, não hábito.
11. **DEVE** definir cada etapa do funil a partir do comportamento observado (sequências reais de eventos), validar a ordem com dados e entrevistas, e fixar a janela máxima entre etapas. Porque: funil desenhado pela interface ideal ignora atalhos, loops e re-entradas do caminho real.
12. **DEVE** definir a unidade do funil (usuário, sessão, conta, pedido) e a regra de contagem (primeira vez, qualquer vez, estrita em ordem ou não). Porque: unidades e regras diferentes dão taxas diferentes para o mesmo caminho.
13. **DEVE** segmentar o funil e a retenção por atributos relevantes e conferir se a conclusão vale dentro de cada segmento antes de aceitá-la no agregado. Porque: o paradoxo de Simpson inverte tendências quando muda a composição.
14. **DEVE** separar efeito de calendário (diagonal) de efeito de coorte (linha) e de efeito de ciclo de vida (coluna) antes de atribuir causa. Porque: sazonalidade e eventos externos aparecem como "mudança de comportamento".
15. **DEVERIA** acompanhar a decomposição novos, atuais, ressuscitados e perdidos, e a razão de crescimento, junto da curva. Porque: a base pode crescer só por ressuscitados ou cair só por perdas, e a curva única não mostra isso.
16. **DEVERIA** calcular retenção de longo prazo como cadeia de razões (dia 1 ÷ dia 0, dia 7 ÷ dia 1, ...). Porque: localiza onde a curva vaza: queda do dia 1 pede ação de ativação; queda só na razão seguinte pede ação de engajamento na primeira semana.
17. **DEVERIA** dividir a análise em retenção inicial, intermediária e longa, com ações e donos distintos. Porque: as causas e as alavancas mudam entre as fases.
18. **DEVERIA** usar granularidade de coorte compatível com a pergunta (diária na primeira semana, semanal no primeiro mês, mensal depois) e evitar coortes largas que misturam antes e depois de uma mudança. Porque: coorte larga dilui o efeito de uma versão específica.
19. **DEVERIA** acompanhar retenção também por funcionalidade e por segmento de maior valor. Porque: o agregado esconde funcionalidades fracas e pode ser sustentado por um subgrupo.
20. **DEVERIA** acompanhar a qualidade, não só o volume, de cada segmento (ex.: taxa de ativação do canal). Porque: cadastro estável pode esconder queda de qualidade dos novos usuários.
21. **DEVERIA** tratar toda conclusão de coorte como gerador de hipótese e registrar o próximo passo (experimento, entrevista, revisão de sessões). Porque: análise que termina no gráfico não muda decisão.
22. **EVITAR** comparar retenção com um "número bom" universal. Porque: o mesmo percentual significa coisas diferentes por categoria, frequência de uso e fase do produto; comparar com pares comparáveis e com o histórico próprio.
23. **EVITAR** otimizar o produto para coortes de adotantes iniciais como se representassem o mercado. Porque: adotantes iniciais costumam reter mais e não representam o usuário seguinte.
24. **EVITAR** relatórios de retenção sem data de corte de maturidade. Porque: coortes recentes têm células incompletas que parecem piora; marcar células ainda imaturas ou excluí-las. Na retenção ilimitada, comparar toda coorte com o mesmo horizonte de observação: sem ele, a coorte antiga teve mais tempo para voltar e a recente parece pior mesmo com comportamento igual.
25. **EVITAR** tratar queda de retenção como pior quando houve mudança de mix de entrada (novo canal, novo país). Porque: o mix de entrada altera o agregado sem que o produto tenha piorado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Intervalo de uso natural é diário | Retenção limitada nos dias 1, 7 e 30, coortes diárias na primeira semana | Veja as linhas seguintes |
| Intervalo é semanal ou mensal | Períodos de semana ou mês, retenção ilimitada ou em faixa, coortes semanais ou mensais | Mapear a distribuição real do tempo entre usos e definir a janela pelo percentil alto (ex.: 80-90%) do intervalo observado |
| Uso é esporádico (compra, viagem, declaração) | Retenção ilimitada com horizonte longo; considerar taxa de recompra e tempo até a segunda compra | Retenção por frequência de uso é pouco informativa |
| Há receita recorrente | Acompanhar retenção de usuários e de receita separadamente; olhar coortes por data de contratação | Sem receita direta, usar retenção por evento crítico |
| Curva declina até zero | Revisar valor central e ativação para um grupo pequeno; não escalar aquisição | Curva com platô: elevar o platô por segmentos e funcionalidades |
| Curva sobe depois do mínimo (sorriso) | Investigar o que traz o retorno (efeito de rede, melhorias) e preservar | Curva estável: monitorar |
| Quer achar o comportamento inicial que prediz retenção | Gerar candidatos (coortes comportamentais e entrevistas), comparar retidos e perdidos, controlar canal e período, depois validar por experimento | Sem capacidade de experimento: tratar como hipótese e usar como sinal de monitoração, nunca como meta única |
| Candidato sobe com a intervenção mas retenção não | Descartar como causa; era sintoma de engajamento prévio | Se a retenção subiu e persiste no horizonte, adotar como alvo de ativação |
| Funil tem queda grande em uma etapa | Segmentar a queda por canal, dispositivo e coorte; revisar sessões e entrevistar quem desistiu ali | Queda uniforme em todos os segmentos sugere problema de definição da etapa ou de instrumentação |
| Métrica agregada melhorou ou piorou | Decompor por segmento, por coorte e por mix de entrada antes de agir | Se a direção é a mesma dentro de cada segmento, a leitura agregada é confiável |
| Muitos usuários inativos que voltam | Analisar o gatilho do retorno e se viram atuais ou saíram de novo | Campanha de reativação só vale se o retornado se mantiver |
| Pouco tráfego (coortes pequenas) | Agrupar períodos, ampliar a janela de coorte e mostrar intervalo de incerteza | Com volume alto, reduzir a granularidade |

> Nota (posição minoritária): parte da literatura defende que coorte de retenção em tabela é métrica de resultado (defasada) e não diz o que fazer; recomenda priorizar métricas que antecedam (engajamento, ativação) e experimentos. A posição dominante, adotada aqui, usa a tabela como instrumento de diagnóstico e de geração de hipóteses, acompanhada de indicadores antecedentes. Também não há consenso sobre quando o platô aparece nem sobre qual retenção é "boa": varia por categoria e frequência de uso; trate qualquer número como referência de categoria, nunca como meta universal.

## Checklist

**Ao planejar**

- [ ] O evento crítico está definido e representa valor, não presença.
- [ ] O intervalo de uso natural está documentado e a janela de medição deriva dele.
- [ ] O tipo de retenção (limitada, ilimitada, faixa, receita) está escolhido e justificado.
- [ ] A definição de usuário ativo, de perdido e de ressuscitado está escrita e é a mesma em todos os relatórios.
- [ ] A coorte de aquisição e a data de entrada de cada usuário estão definidas (e como tratar reativações).
- [ ] O funil tem unidade, ordem, janela entre etapas e regra de contagem definidas.
- [ ] Os segmentos obrigatórios (canal, plano, perfil, dispositivo) estão listados.
- [ ] Existe um plano de validação causal para cada candidato a momento de valor (experimento ou, na falta, limitação declarada).
- [ ] Há data de corte de maturidade para coortes recentes.

**Ao revisar**

- [ ] A tabela mostra o tamanho de cada coorte e marca células imaturas.
- [ ] A leitura foi feita nos três eixos (linha, coluna, diagonal) e o efeito de calendário foi descartado ou nomeado.
- [ ] A conclusão vale em cada segmento relevante, não só no total.
- [ ] O preditor candidato foi comparado entre retidos e perdidos, com canal e período controlados.
- [ ] A diferença entre coortes persiste no horizonte relevante.
- [ ] Mudança de mix de entrada foi descartada como causa da variação.
- [ ] O funil foi construído do comportamento real e a perda em cada etapa foi segmentada.
- [ ] O relatório diz qual decisão ou hipótese a análise alimenta.
- [ ] Nenhuma afirmação causal foi feita a partir de dados observacionais.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Retenção calculada sobre "abriu o aplicativo" | Trocar pelo evento crítico de valor |
| Retenção diária para produto de uso semanal | Reancorar a janela no intervalo natural |
| Uma única curva média para toda a base | Quebrar por coorte de aquisição e por segmento |
| Retenção "melhorou" só porque entrou coorte grande de um canal de alta qualidade | Comparar por canal e por coorte; ponderar pelo mix |
| Receita retida subindo e usuários caindo vistos como "tudo bem" | Acompanhar as duas retenções; investigar dependência de expansão em base que encolhe |
| "Quem faz X em 7 dias retém mais, logo vamos forçar X" | Validar por experimento; comparar com perdidos que também fizeram X |
| Preditor baseado só em usuários que ficaram | Incluir perdidos na comparação |
| Coortes mensais largas cobrindo uma mudança de versão | Usar coortes semanais ou diárias em torno da mudança |
| Célula recente de coorte lida como piora | Marcar imaturidade; esperar o período completar |
| Funil desenhado pela tela ideal, com passos que ninguém segue | Reconstruir a partir de sequências observadas de eventos |
| Funil com unidade de contagem inconsistente entre etapas | Fixar uma unidade e uma regra de contagem para todo o funil |
| Conclusão agregada contradita dentro de cada segmento | Reportar por segmento; investigar mudança de composição (paradoxo de Simpson) |
| Pico de queda numa data para todas as coortes | Procurar evento externo, falha ou sazonalidade (diagonal) |
| Percentual impressionante em coorte de poucas dezenas de usuários | Mostrar n e incerteza; não agir sem volume |
| Número de referência de outra categoria usado como meta | Comparar com pares da mesma categoria e com a própria série |
| Análise entregue como gráfico, sem hipótese e sem dono | Anexar hipótese, próxima ação e responsável |
| Churn calculado sem definição de inatividade | Definir inatividade em múltiplos do intervalo natural e aplicá-la de modo uniforme |

## Exemplo agnóstico

Esquema neutro de eventos (a captura e a taxonomia ficam em outros tópicos):

```
eventos(usuario_id, tipo_evento, ocorrido_em)
usuarios(usuario_id, entrou_em, canal, plano)
```

Retenção ilimitada ("N ou depois") por coorte semanal, com horizonte fixo H = 8 semanas, produto de uso semanal, evento crítico = `valor_entregue`:

```sql
-- semana de entrada de cada usuário
WITH base AS (
  SELECT usuario_id, canal,
         date_trunc('week', entrou_em) AS semana_coorte
  FROM usuarios
),
-- semanas em que cada usuário teve evento crítico
ativas AS (
  SELECT DISTINCT usuario_id,
         date_trunc('week', ocorrido_em) AS semana_ativa
  FROM eventos
  WHERE tipo_evento = 'valor_entregue'
)
SELECT b.semana_coorte,
       n.k AS semanas_desde_entrada,
       count(*) AS tamanho_coorte,
       -- voltou em alguma semana entre k e k + 8 (mesmo horizonte para toda coorte)
       avg(CASE WHEN EXISTS (
             SELECT 1 FROM ativas a
             WHERE a.usuario_id = b.usuario_id
               AND a.semana_ativa BETWEEN b.semana_coorte + n.k * INTERVAL '7 days'
                                      AND b.semana_coorte + (n.k + 8) * INTERVAL '7 days')
                THEN 1.0 ELSE 0.0 END) AS retencao_n_ou_depois
FROM base b
CROSS JOIN (VALUES (0),(1),(2),(4),(8),(12)) AS n(k)
-- somente células maduras: o horizonte inteiro (semana k + 8) já terminou
WHERE b.semana_coorte + (n.k + 8 + 1) * INTERVAL '7 days' <= current_date
GROUP BY b.semana_coorte, n.k
ORDER BY b.semana_coorte, n.k;
```

Regras embutidas: coorte pelo tempo relativo à entrada; tamanho da coorte ao lado do percentual; células sem o horizonte completo excluídas; evento crítico em vez de login. Para a versão limitada (no período exato N), troque o `BETWEEN` por `a.semana_ativa = b.semana_coorte + k semanas`; a célula fica madura quando a semana k termina. Repita a consulta com `GROUP BY canal` e confirme que a direção da tendência é a mesma em cada canal antes de aceitar a leitura agregada.

Validação de um comportamento inicial candidato (pseudocódigo):

```
candidato = "criou_primeiro_item dentro de 3 dias da entrada"
para cada coorte semanal e cada canal:
    fez     = usuários da coorte que cumpriram candidato
    nao_fez = usuários da coorte que não cumpriram
    comparar retenção(dia 1, 7, 14, 30) de fez vs. nao_fez
    exigir: diferença persiste até dia 30 e se repete em cada canal
se persiste:
    experimento: variante que aumenta a taxa de "fez" (menos fricção até o item)
    medir: retenção do grupo da variante, não só a taxa de "fez"
    se taxa de "fez" sobe e retenção não -> candidato é sintoma, descartar
    se ambas sobem e persistem -> adotar como alvo de ativação
```

Funil por caminho real: extrair as sequências de eventos mais frequentes por usuário nos primeiros dias, agrupar em caminhos, escolher as 4 a 6 etapas que a maioria dos usuários que concluem realmente atravessa, fixar a janela máxima entre etapas (ex.: 7 dias) e calcular entrada, avanço e tempo mediano em cada etapa, segmentado por canal.

## Referências

**Livros**

- Alistair Croll e Benjamin Yoskovitz, *Lean Analytics*, parte sobre segmentos e coortes e capítulo sobre o estágio de aderência (stickiness) — (não aberto: citado por conhecimento consolidado; a página da editora retornou acesso negado) — embasa: coortes comparando grupos semelhantes ao longo do tempo, retenção e engajamento como foco do estágio de aderência; a regra de que o agregado esconde diferenças está confirmada pelas fontes abertas abaixo.
- Sean Ellis e Morgan Brown, *Hacking Growth*, capítulos sobre ativação, retenção e análise — https://grahammann.net/book-notes/hacking-growth-sean-ellis — resumo detalhado por tema (resenha, não o texto do livro) — embasa: ativação como taxa de chegada ao momento de valor, funil por etapas segmentado por canal, fases da retenção (inicial, intermediária, longa), coortes por entrada, canal e comportamento, métricas em razão e correlação como base de hipóteses.

**Artigos/papers**

- Amplitude, *Retention Lifecycle Framework* (2016) — https://amplitude.com/blog/retention-lifecycle-framework — embasa: usuários novos, atuais e ressuscitados, contabilidade de crescimento e razão de crescimento, crítica da curva única.
- Amplitude, *Mastering Retention* (playbook) — https://amplitude.com/books/mastering-retention/what-to-do-next-put-your-retention-work-into-action-to-get-results — só a introdução e o sumário foram lidos; os capítulos sobre evento crítico e intervalo de uso não foram acessíveis — embasa: estrutura do tratamento (evento crítico, intervalo de uso, retenção de novos, atuais e ressuscitados).
- Amplitude, *4 Logical Fallacies Ruining Your Analytics* — https://amplitude.com/blog/fallacies-ruining-analytics — embasa: paradoxo de Simpson em agregados de negócio, coortes comportamentais para separar causa de correlação, decomposição de métricas agregadas.
- UXCam, *Why most teams have the wrong aha moment* — https://uxcam.com/blog/why-most-teams-have-the-wrong-aha-moment/ — embasa: validação do momento de valor, teste causal por experimento, viés de sobrevivência, controle de coorte, persistência até o dia 30.

**Blogs**

- Amplitude, *Measure user retention* — https://amplitude.com/blog/measure-user-retention — embasa: retenção limitada, ilimitada e em faixa; escolha por padrão de uso; importância das primeiras 24 a 48 horas.
- Mixpanel, *Simpson's paradox and segmenting data* — https://mixpanel.com/blog/avoiding-data-fallacies-and-biases-simpsons-paradox-and-the-importance-of-segmenting-data/ — embasa: exemplo numérico do paradoxo de Simpson, recomendações de segmentação, qualidade do segmento, validação qualitativa.

**Sites/guias de referência**

- Sequoia Capital, *What is retention?* — https://articles.sequoiacap.com/retention — embasa: formatos de curva (declinante, platô, sorriso), janela pelo ritmo natural de uso, leitura de tabela triangular (horizontal, diagonal, vertical), cadeia de razões, ponderação por tamanho de coorte, retenção por funcionalidade.
- Amplitude, *The complete guide to cohort analysis* — https://amplitude.com/explore/analytics/cohort-analysis — embasa: coortes de aquisição e comportamentais, leitura de linhas e colunas, granularidade, tamanho de amostra, "coorte gera hipóteses, experimento prova".
