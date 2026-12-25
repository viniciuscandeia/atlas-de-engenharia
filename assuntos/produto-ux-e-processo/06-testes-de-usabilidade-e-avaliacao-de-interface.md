---
assunto: produto-ux-e-processo
topico: testes-de-usabilidade-e-avaliacao-de-interface
resumo: "Como avaliar uma interface ou estrutura de navegação com usuários (teste moderado ou não, pensar em voz alta, ordenação de cartões, teste de árvore) e sem usuários (avaliação heurística, percurso cognitivo), com desenho de tarefas, amostra, medidas e severidade."
quando_ler: "ao planejar uma rodada de teste de usabilidade, ao validar navegação antes de construir a interface, ao decidir entre avaliação por especialista e teste com usuários, ou ao priorizar problemas de usabilidade encontrados"
relacionados: [produto-ux-e-processo/04-pesquisa-qualitativa-com-usuarios, produto-ux-e-processo/05-pesquisa-quantitativa-e-questionarios, produto-ux-e-processo/07-prototipacao-e-validacao-de-hipoteses, produto-ux-e-processo/08-operacao-de-pesquisa-e-gestao-de-achados, produto-ux-e-processo/02-descoberta-continua-e-mapeamento-de-oportunidades, arquitetura-de-clientes/19-acessibilidade]
---
# Testes de usabilidade e avaliação de interface

## Conceitos

**Usabilidade** é a medida em que usuários específicos alcançam objetivos específicos, com eficácia, eficiência e satisfação, em um contexto de uso específico (definição da norma ISO 9241-11). Os três componentes viram as medidas do teste:

- **Eficácia**: o usuário completou a tarefa corretamente? Medida: taxa de sucesso na tarefa.
- **Eficiência**: com que esforço? Medidas: tempo na tarefa, número de passos, erros, diretividade do caminho.
- **Satisfação**: como o usuário percebeu a experiência? Medidas: questionário pós-tarefa (uma pergunta de facilidade percebida) e questionário pós-teste padronizado.

**Teste de usabilidade** é um método em que pesquisadores observam pessoas tentando executar tarefas realistas com uma ou mais interfaces, para encontrar problemas e oportunidades. Elementos mínimos: facilitador, tarefas, artefato testado (protótipo ou produto) e participante.

**Eixos de variação do teste**

| Eixo | Opções | Efeito |
|---|---|---|
| Presença do facilitador | moderado (ao vivo) × não moderado (participante sozinho, ferramenta entrega tarefas e coleta gravação e métricas) | Moderado permite perguntas de aprofundamento; não moderado escala e roda em paralelo, mas com roteiro fixo. |
| Local | presencial × remoto | Remoto costuma custar menos e ser mais rápido; presencial ainda é preferível quando viável. |
| Natureza | formativo (achar e corrigir problemas, poucos participantes, qualitativo) × somativo (medir desempenho ou comparar, mais participantes, quantitativo) | Define amostra, métricas e como reportar. |

**Protocolo de pensar em voz alta**: o participante verbaliza o que pensa enquanto executa a tarefa. Dá acesso ao raciocínio por trás do comportamento. É qualitativo, não gera estatística, e verbalizar continuamente é artificial para a maioria das pessoas.

**Métodos de inspeção (sem usuários)**: especialistas e a equipe examinam a interface contra critérios.

- **Avaliação heurística**: avaliadores comparam a interface com um conjunto de heurísticas e listam violações. O conjunto mais usado tem 10 heurísticas: visibilidade do estado do sistema; correspondência com o mundo real; controle e liberdade do usuário; consistência e padrões; prevenção de erros; reconhecimento em vez de recordação; flexibilidade e eficiência de uso; design estético e minimalista; ajuda para reconhecer, diagnosticar e recuperar de erros; ajuda e documentação.
- **Percurso cognitivo**: método de inspeção orientado a tarefa, focado em quão fácil é para um usuário novo aprender a interface. Em cada passo a equipe responde quatro perguntas: (1) o usuário tentará obter o resultado certo? (2) notará que a ação correta está disponível? (3) associará a ação correta ao resultado desejado? (4) após a ação, perceberá que progride rumo ao objetivo? Qualquer "não" reprova o passo.

**Métodos de arquitetura de informação**

- **Ordenação de cartões** (generativo): participantes agrupam cartões de conteúdo e nomeiam os grupos. Aberta (participante cria grupos), fechada (grupos pré-definidos) ou híbrida. Revela modelos mentais; produz um nível de categorias, não uma navegação completa.
- **Teste de árvore** (avaliativo): participantes recebem uma árvore textual de categorias (sem layout, visual ou conteúdo) e uma tarefa de achar onde algo estaria. Mede sucesso, tempo e diretividade (ir direto ou oscilar entre categorias). Valida a hierarquia antes de qualquer interface existir.

**Severidade**: combinação de frequência (quão comum), impacto (quão difícil de superar), persistência (se o usuário tropeça uma vez ou sempre) e impacto de mercado (dano à percepção do produto). Escala usual de 0 a 4: 0 não é problema; 1 cosmético; 2 menor; 3 maior, prioridade alta; 4 catástrofe, corrigir antes do lançamento.

**Vieses de leitura.** O efeito estético-usabilidade (Kurosu e Kashimura, 1995) faz usuários perceberem interfaces atraentes como mais fáceis do que são; em teste, o participante pode ter dificuldade na tarefa e ainda assim dar nota alta e comentar só o visual. A lei de Miller (1956, cerca de 7 itens) trata de memória imediata e de julgamento absoluto, não de tamanho de menu; Cowan (2001) estima a capacidade central média em cerca de 4 chunks.

## Regras

1. **DEVE** definir, antes de recrutar, a pergunta de pesquisa, o artefato, o perfil de usuário e as tarefas, derivando cada tarefa de um objetivo real do usuário. Porque: teste sem objetivo gera lista de opiniões, não decisão.
2. **DEVE** escrever tarefas como cenário com motivação e objetivo em linguagem cotidiana, sem citar rótulos de menu, nomes de botão ou passos. Porque: citar o rótulo entrega a resposta e esconde se o usuário o entende.
3. **DEVE** fornecer na tarefa todos os dados necessários (datas, nomes, valores) sem inventar pistas de navegação. Porque: tarefa vaga mede interpretação do enunciado, não a interface.
4. **DEVE** pedir que o participante execute a ação na interface, nunca que diga onde clicaria. Porque: comportamento observado é mais fiel que comportamento declarado.
5. **DEVE** fazer um piloto das tarefas e do roteiro antes da rodada, obrigatório em teste não moderado. Porque: sem facilitador ninguém corrige enunciado ambíguo ou falha de ferramenta durante a sessão.
6. **DEVE** manter o facilitador neutro: calar, incentivar a continuar falando ("o que você está pensando?"), não dar dicas, não fazer perguntas indutoras, e marcar e descartar trechos em que a intervenção pode ter influenciado o comportamento. Porque: o facilitador é a principal fonte de viés em teste moderado.
7. **DEVE** usar participantes representativos do público real (atuais ou com necessidades equivalentes). Porque: usuário errado produz problemas que não existem e esconde os que existem.
8. **DEVE** classificar severidade de cada problema por critérios explícitos (frequência, impacto, persistência) e, para avaliação por especialistas, usar a média de cerca de três avaliadores independentes. Porque: nota de um só avaliador é pouco confiável.
9. **DEVE** tratar a regra de "5 usuários" como regra de descoberta de problemas em um grupo homogêneo, não como regra de medição. Porque: ela não serve para comparar interfaces, estimar tempos ou taxas de sucesso.
10. **DEVE** testar com um mínimo de 3 usuários por grupo distinto quando houver grupos muito diferentes (por exemplo, perfis com tarefas e conhecimento distintos). Porque: a fórmula supõe usuários comparáveis.
11. **DEVERIA** preferir várias rodadas pequenas (cerca de 3 a 5 participantes) com correção entre elas a um estudo grande único. Porque: cada rodada confere se a correção funcionou, pega problemas introduzidos pela correção e chega a problemas mais profundos de estrutura e fluxo.
12. **DEVERIA** fazer observadores da equipe assistirem às sessões e realizar um debrief curto logo após, listando os problemas mais graves. Porque: a equipe que vê o usuário errar se convence mais rápido do que lendo relatório.
13. **DEVERIA** corrigir primeiro os problemas mais graves, preferindo ajustes pequenos a redesenho amplo, e aceitar corrigir poucos itens por ciclo. Porque: nenhuma equipe corrige tudo, e ciclo curto e sustentável supera ciclo grande abandonado.
14. **DEVERIA** usar mais de um avaliador independente em avaliação heurística (3 a 5), com avaliação individual antes de consolidar. Porque: um avaliador, por experiente que seja, perde problemas, e ver os achados dos outros contamina.
15. **DEVERIA** restringir cada avaliação heurística a um escopo (uma tarefa, seção, perfil ou dispositivo) e limitar cada avaliador a 1 a 2 horas. Porque: escopo aberto dilui a atenção e a consolidação.
16. **DEVERIA** validar com teste de árvore a hierarquia que sai de uma ordenação de cartões antes de construir a navegação. Porque: resultados de ordenação são ambíguos e só mostram um nível.
17. **DEVERIA** incluir no teste de árvore uma tarefa de aquecimento fácil, e tarefas sobre rótulos propostos por stakeholders ou onde a ordenação divergiu. Porque: aquecimento ambienta e filtra desatentos; as demais atacam as dúvidas reais.
18. **EVITAR** usar avaliação por especialista como substituta do teste com usuários. Porque: ela estima problemas prováveis; uma violação de heurística nem sempre é problema real, e contexto e trade-offs importam.
19. **EVITAR** quantificar (percentuais, médias de tempo) com amostra de teste formativo sem intervalo de confiança. Porque: amostras pequenas dão estimativas imprecisas da população.
20. **EVITAR** ordenação de cartões com mais de cerca de 50 cartões ou com cartões de rótulos parecidos. Porque: cansaço gera grupo "diversos", e palavras repetidas induzem agrupamento por semelhança de texto.
21. **EVITAR** ordenação híbrida, salvo confiança em uma ou duas categorias. Porque: categorias pré-definidas empurram o participante para a estrutura existente.
22. **DEVE** incluir na avaliação uma passada de acessibilidade: executar as tarefas críticas só com teclado e com leitor de tela, e inspecionar a interface contra os critérios de [acessibilidade](../arquitetura-de-clientes/19-acessibilidade.md). Porque: uma interface aprovada em usabilidade pode ser inutilizável com tecnologia assistiva, e o acesso é exigência legal em vários mercados.
23. **DEVERIA** incluir, em cada ciclo de rodadas, ao menos um participante que usa tecnologia assistiva (recrutamento na regra 7 de [operação de pesquisa](./08-operacao-de-pesquisa-e-gestao-de-achados.md)), sem generalizar o resultado dele. Porque: usuários revelam problemas que a conferência de critérios não mostra, e a sessão sozinha não comprova conformidade; os dois se completam.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Objetivo é achar e corrigir problemas de um design em evolução | Teste formativo, moderado, 3 a 5 participantes por grupo, várias rodadas | Se o objetivo é medir ou comparar, teste somativo com intervalo de confiança: ~40 participantes para estimar uma taxa (±15 pontos); para comparar dois designs, amostra calculada pela diferença que importa |
| Precisa entender o porquê do comportamento, protótipo ainda instável ou pergunta aberta | Moderado, com pensar em voz alta | Se a pergunta é focada em um elemento ou uma mudança pequena, ou o prazo é curto, não moderado |
| Quer rapidez e menor custo de logística | Remoto | Se há dispositivo físico, contexto de uso ou público sem acesso remoto, presencial |
| Teste não moderado | Tarefas autoexplicativas, piloto, recrutamento acima do necessário (no-show e sessões inúteis) | Se não dá para escrever tarefa sem esclarecimento, mudar para moderado |
| Não há usuário acessível agora, ou é fase inicial de protótipo | Avaliação heurística e/ou percurso cognitivo para limpar problemas óbvios antes do teste | Se já há acesso a usuários, teste com usuários; heurística só complementa |
| Interface nova, complexa ou desconhecida do usuário, tarefa com sequência de passos | Percurso cognitivo | Se o padrão é bem conhecido (fluxo de compra convencional), percurso é exagero: heurística ou teste direto |
| Quer cobertura ampla de princípios em um fluxo existente | Avaliação heurística, 3 a 5 avaliadores | Se a dúvida é de aprendizado de usuário novo em tarefa específica, percurso cognitivo |
| Não sabe como o usuário agrupa e nomeia o conteúdo | Ordenação aberta (qualitativa com 15 ou mais participantes; quantitativa com 30 a 50 ou mais) | Se já há estrutura candidata, teste de árvore |
| Há estrutura de navegação candidata | Teste de árvore: qualitativo com poucos moderados; quantitativo com amostra maior, precedido de piloto qualitativo | Se a estrutura ainda não existe, ordenação de cartões primeiro |
| Público tem 2 grupos muito distintos | 3 a 4 participantes por grupo | 3 ou mais grupos: ao menos 3 por grupo |
| Problema com baixa frequência (p. ex. 10% dos usuários) | Aumentar amostra ou combinar com dados de uso em produção | Se o problema atinge cerca de 31% ou mais, cinco participantes bastam para vê-lo |
| Resultado pede decisão de lançar ou não | Severidade 0 a 4: bloquear com qualquer 4 aberto; vários 3 pedem revisão | Se restam só 1 e 2, liberar e registrar a dívida |
| Barreira impede concluir tarefa crítica com tecnologia assistiva | Severidade 4: bloqueia o lançamento, qualquer que seja a frequência na amostra | Se há caminho, mas com esforço maior, severidade pelo impacto |
| Quer um número de satisfação para acompanhar | Questionário padronizado de 10 itens (0 a 100, média de mercado cerca de 68), com intervalo de confiança | Se só precisa de diagnóstico por tarefa, uma pergunta de facilidade percebida após cada tarefa |

> Nota (posição minoritária): a regra de que cinco usuários revelam cerca de 85% dos problemas (modelo de descoberta com taxa média de 31% por usuário) é criticada por tratar 31% como constante. Em produtos maduros, problemas costumam afetar menos de 10% dos usuários e exigem amostras bem maiores (cerca de 18 usuários para 85% de confiança em um problema de 10%; cerca de 189 para um de 1%). A posição dominante prática, adotada aqui, é: cinco por grupo e por rodada, várias rodadas, e total acumulado de 15 a 20 participantes, ampliando quando o problema procurado é raro.

> Nota (posição minoritária): uma linha de prática enxuta prega apenas 3 participantes por rodada, em ritmo fixo (por exemplo, uma manhã por mês), priorizando consistência sobre rigor amostral. Adote quando o gargalo é a equipe não fazer teste nenhum.

## Checklist

**Ao planejar**

- [ ] Pergunta de pesquisa e decisão que o resultado alimenta estão escritas.
- [ ] Artefato testado e seu nível de fidelidade definidos (cabe aos testes de protótipo: ver [prototipação e validação](./07-prototipacao-e-validacao-de-hipoteses.md)).
- [ ] Perfil de participante e número de grupos distintos definidos; amostra calculada por grupo e por rodada.
- [ ] Recrutamento com folga para no-show (mais em remoto) e para sessões descartadas.
- [ ] Tarefas derivadas de objetivos reais, sem rótulos da interface, com dados completos, com critério de sucesso e caminho(s) correto(s) definidos.
- [ ] Piloto das tarefas e do roteiro feito; ferramentas e gravação testadas.
- [ ] Roteiro do facilitador com texto de abertura, pedido de pensar em voz alta, prompts neutros permitidos e consentimento.
- [ ] Métricas escolhidas por componente (eficácia, eficiência, satisfação) e forma de reportar incerteza.
- [ ] Para ordenação de cartões: 30 a 50 cartões, rótulos sem palavras repetidas, rotulagem dos grupos após agrupar.
- [ ] Para teste de árvore: árvore até o nível dos destinos, respostas corretas por tarefa, tarefa de aquecimento, tarefas sobre pontos controversos.
- [ ] Para inspeção: escopo, conjunto de heurísticas, avaliadores (3 a 5), formato de registro e cronograma.
- [ ] Passada só com teclado e com leitor de tela planejada para as tarefas críticas.
- [ ] Observadores da equipe convidados e horário de debrief reservado.

**Ao revisar**

- [ ] Nenhuma tarefa cita rótulo, menu ou passo da interface.
- [ ] Participantes são do público-alvo; grupos distintos têm cobertura mínima.
- [ ] Trechos com intervenção do facilitador marcados ou descartados.
- [ ] Cada problema registra: onde, o que aconteceu, evidência (sessão ou participante), heurística violada (quando inspeção), frequência, impacto, persistência e severidade.
- [ ] Severidade atribuída de forma independente por mais de um avaliador e consolidada pela média.
- [ ] Achados de inspeção estão marcados como hipóteses a confirmar com usuários.
- [ ] Números de amostra pequena trazem intervalo de confiança ou são apresentados como qualitativos.
- [ ] Problemas ordenados por severidade e ligados a ação, dono e nova rodada de verificação.
- [ ] Achados registrados no repositório de pesquisa (ver [operação de pesquisa e gestão de achados](./08-operacao-de-pesquisa-e-gestao-de-achados.md)).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tarefa diz "clique em Configurações e altere o idioma" | Reescrever como cenário: "você prefere ler o produto em outro idioma; faça isso". |
| Tarefa pede "onde você clicaria para...?" | Pedir que execute a ação; comportamento, não previsão. |
| Facilitador explica a tela quando o participante hesita | Silêncio, depois prompt neutro; registrar a dúvida como achado. |
| Perguntas indutoras: "isso foi fácil, né?" | Perguntas abertas: "o que você achou desse passo?". |
| Relatório só com opiniões soltas do tipo "participante gostou" | Reportar sucesso, tempo, erros e problemas com severidade. |
| "Cinco usuários bastam" usado para estimar taxa de sucesso ou comparar dois designs | Para estimar uma taxa, ~40 participantes (margem de ±15 pontos a 95%); 20 dão ±20 pontos, só ordem de grandeza (14 sucessos em 20: de 48% a 86%). Para comparar designs, n por grupo ≈ 16·p(1 − p)/δ² (tópico [14](./14-fundamentos-de-experimentacao-e-testes-a-b.md)): 70% contra 85% pede ~120 por grupo; ou desenho pareado, com cada participante usando os dois em ordem alternada. 5 vale só para descoberta. |
| Um único estudo grande com 20 participantes sem correção intermediária | Quatro rodadas de 5 com correção entre elas. |
| Um participante apenas, conclusões generalizadas | Mínimo de 3 por grupo para ver a variação de comportamento. |
| Heurística aplicada por uma pessoa só, resultado tratado como verdade | 3 a 5 avaliadores independentes e confirmação com usuários. |
| Todo achado de inspeção tratado como defeito a corrigir | Triar por contexto e trade-off; violação intencional se valida com usuários. |
| Percurso cognitivo em fluxo padrão e conhecido | Trocar por heurística rápida ou teste direto. |
| Ordenação de cartões com 100 cartões e grupo "diversos" gigante | Reduzir a 30 a 50 cartões, rever rótulos repetidos. |
| Nomes de grupos da ordenação aberta usados direto como rótulos de menu | Tratar como insumo e validar rótulos com teste de árvore. |
| Navegação construída direto da ordenação, sem validar | Teste de árvore da hierarquia antes de construir. |
| Tarefa de árvore cuja resposta aparece idêntica no rótulo da categoria | Reescrever sem o rótulo exato. |
| Severidade definida por quem mais fala na reunião | Escala 0 a 4 com critérios explícitos e média de avaliadores. |
| Teste não moderado lançado sem piloto | Piloto com 1 ou 2 participantes; reescrever tarefas ambíguas. |
| Lista de 40 problemas sem priorização | Ordenar por severidade, tratar poucos por ciclo (tweak, não redesenho). |
| Teste feito só no fim, com a interface pronta | Rodadas pequenas contínuas desde o protótipo. |
| Resultado do teste concluído como "usável" porque o participante elogiou o visual e deu nota alta após tarefa difícil | Decidir por comportamento (sucesso, tempo, erros, desvios), não por nota e elogio; usar sondas neutras e abertas que levem a atenção além do visual (efeito estético-usabilidade). |
| Limitar menu ou lista a "7 ± 2" itens citando Miller | Miller descreve memória imediata, não menu; Cowan (2001) aponta capacidade em cerca de 4 chunks. Menu é interface de reconhecimento: os itens ficam visíveis e não exigem recordar. Dimensionar por agrupamento e rótulos validados em teste de árvore e ordenação de cartões, sem número mágico. |

## Exemplo agnóstico

Pseudocódigo de um plano de rodada de teste e de um registro de problema.

```
PLANO_RODADA {
  pergunta:     "Usuários novos conseguem solicitar a segunda via de um documento?"
  artefato:     prototipo_v3
  grupos:       [ {perfil: "cliente novo", n: 5}, {perfil: "operador interno", n: 3} ]
  modo:         moderado, remoto, pensar_em_voz_alta
  recrutar:     n_planejado + 2   // folga para no-show
  tarefas: [
    { id: T1,
      cenario: "Você perdeu o documento do último pedido e precisa de outra cópia
                para entregar ao contador até sexta.",     // sem citar rótulos
      sucesso: caminho_correto_em_ate_3_min_sem_ajuda,
      dados:   {pedido: "#4821", prazo: "sexta"} },
    ...
  ]
  metricas: [sucesso_por_tarefa, tempo, erros, facilidade_percebida_1a7]
  fim_da_rodada: debrief_com_observadores(30min)
}

PROBLEMA {
  id: P7
  onde: "tela de pedidos, passo 2 de T1"
  evidencia: [sessao_2, sessao_4, sessao_5]      // 3 de 5
  heuristica: "correspondência com o mundo real"  // rótulo interno desconhecido
  frequencia: alta (3/5)   impacto: alto (abandonou)   persistencia: repetida
  severidade: [3, 4, 3] -> media 3.3  => prioridade alta
  acao: renomear rotulo e mostrar atalho; reverificar na rodada seguinte
}

FUNCAO proporcao_descoberta(p, n):   // chance de ver um problema de frequencia p em n usuarios
  retornar 1 - (1 - p) ^ n
  // proporcao_descoberta(0.31, 5) ~ 0.85 ; proporcao_descoberta(0.10, 5) ~ 0.41
```

Resumo de teste de árvore (esquema neutro):

```
ARVORE: Ajuda > Pedidos > [Segunda via, Cancelamento, Rastreio] ; Conta > ...
TAREFA_ARVORE { cenario: "Você precisa de outra cópia de um documento do pedido",
                correto: "Ajuda > Pedidos > Segunda via" }
RESULTADO { sucesso: 62%, direto: 38%, tempo_mediano: 21s,
            erros_comuns: ["Conta > Documentos"] }
DECISAO: mover/duplicar item sob "Conta" (hierarquia polimórfica) e retestar
```

## Referências

**Livros**

- Steve Krug, *Rocket Surgery Made Easy*, capítulos sobre teste caseiro mensal, recrutamento de 3 participantes, tarefas e roteiro, facilitador, observadores, debrief e correção ("ajustar em vez de redesenhar") — https://sensible.com/rocket-surgery-made-easy/ (página oficial, aberta; confirmada por https://csweb.wooster.edu/dguarnera/cs320/presentations/CS320-RSME.pdf, índice de slides aberto) — embasa: rotina de teste leve, 3 participantes por rodada, observadores, debrief, priorização dos problemas mais graves. Detalhes do texto não abertos: citado por conhecimento consolidado (capítulos de recrutamento, facilitação e correção).

**Artigos/papers**

- Nielsen Norman Group, *Recognition vs. Recall in UX* — https://www.nngroup.com/articles/recognition-and-recall/ — embasa: menu como interface de reconhecimento (o sistema mostra as opções), em contraste com recordação.
- Nielsen Norman Group, *The Aesthetic-Usability Effect* — https://www.nngroup.com/articles/aesthetic-usability-effect/ — embasa: estudo de Kurosu e Kashimura (1995, 26 variações de interface de caixa eletrônico, 252 participantes); atratividade esconde problemas em teste; observar comportamento e usar sondas neutras.
- Nelson Cowan, *The magical number 4 in short-term memory: A reconsideration of mental storage capacity*, Behavioral and Brain Sciences 24(1), 2001, pp. 87-114 — https://www.cambridge.org/core/journals/behavioral-and-brain-sciences/article/magical-number-4-in-shortterm-memory-a-reconsideration-of-mental-storage-capacity/44023F1147D4A1D44BDC0AD226838496 — embasa: limite central médio de cerca de 4 chunks, não 7 (abstract).
- Jakob Nielsen, *Why You Only Need to Test with 5 Users* (NN/g) — https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/ — embasa: modelo de descoberta N×[1−(1−L)^n], L≈31%, 5 usuários ≈85%, grupos distintos, várias rodadas, amostras maiores para métodos quantitativos e ordenação de cartões.
- Jakob Nielsen, *10 Usability Heuristics for User Interface Design* (NN/g) — https://www.nngroup.com/articles/ten-usability-heuristics/ — embasa: lista e definição das 10 heurísticas.
- Jakob Nielsen, *Severity Ratings for Usability Problems* (NN/g) — https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/ — embasa: fatores de severidade, escala 0 a 4, uso de cerca de 3 avaliadores independentes.
- Nielsen Norman Group, *How to Conduct a Heuristic Evaluation* — https://www.nngroup.com/articles/how-to-conduct-a-heuristic-evaluation/ — embasa: 3 a 5 avaliadores, avaliação independente, escopo, consolidação, limites.
- Nielsen Norman Group, *Cognitive Walkthroughs* — https://www.nngroup.com/articles/cognitive-walkthroughs/ — embasa: papéis, passos e as quatro perguntas, limites.
- Nielsen Norman Group, *Thinking Aloud: The #1 Usability Tool* — https://www.nngroup.com/articles/thinking-aloud-the-1-usability-tool/ — embasa: protocolo, conduta do facilitador, armadilhas.
- Nielsen Norman Group, *Usability Testing 101* — https://www.nngroup.com/articles/usability-testing-101/ — embasa: elementos do teste, moderado × não moderado, remoto × presencial.
- Nielsen Norman Group, *Task Scenarios for Usability Testing* — https://www.nngroup.com/articles/task-scenarios-usability-testing/ — embasa: escrita de tarefas sem pistas, realistas, acionáveis.
- Nielsen Norman Group, *Tree Testing* — https://www.nngroup.com/articles/tree-testing/ — embasa: procedimento, métricas, tarefas, amostra, relação com ordenação de cartões.
- Nielsen Norman Group, *Card Sorting: Uncover Users' Mental Models* — https://www.nngroup.com/articles/card-sorting-definition/ — embasa: tipos, amostras, análise, armadilhas.
- Nielsen Norman Group, *Remote Usability Tests: Moderated and Unmoderated* — https://www.nngroup.com/articles/remote-usability-tests/ — embasa: trade-offs entre moderado e não moderado.
- Nielsen Norman Group, *How Many Participants for Quantitative Usability Studies* — https://www.nngroup.com/articles/summary-quant-sample-sizes/ — embasa: 40 participantes como recomendação para estudo quantitativo; margem de 15% com 39 e de 20% com 21, a 95%.

**Blogs**

- Jeff Sauro, MeasuringU, *Why you only need to test with five users (explained)* — https://measuringu.com/five-users/ — embasa: crítica à regra dos 5 usuários, matemática binomial, 10% exige 18 e 1% exige 189 usuários, rodadas iterativas.
- MeasuringU, *System Usability Scale* — https://measuringu.com/sus/ — embasa: questionário de 10 itens, pontuação 0 a 100, média ≈68, intervalo de confiança.
- MeasuringU, *Usability metrics* — https://measuringu.com/usability-metrics/ — embasa: uso de sucesso, tempo, erros e satisfação em testes formativos e somativos.

**Sites/guias de referência**

- W3C WAI, *Involving Users in Evaluating Web Accessibility* — https://www.w3.org/WAI/test-evaluate/involving-users/ — embasa: combinar avaliação com usuários e conferência de conformidade; poucos participantes não permitem generalizar.
- Lei 13.146/2015 (Lei Brasileira de Inclusão), art. 63 — https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13146.htm — embasa: acessibilidade obrigatória em sítios de empresas com sede ou representação comercial no país e de órgãos de governo.
- Diretiva (UE) 2019/882, arts. 2º e 4º — http://publications.europa.eu/resource/celex/32019L0882 — embasa: exigências de acessibilidade para os serviços listados, prestados a consumidores depois de 28 de junho de 2025, com isenção para microempresas prestadoras de serviço.
- Laws of UX, "Aesthetic-Usability Effect" — https://lawsofux.com/aesthetic-usability-effect/ — embasa: efeito, origem (Kurosu e Kashimura, Hitachi Design Center, 1995) e risco de problemas passarem despercebidos em teste.
- Laws of UX, "Miller's Law" — https://lawsofux.com/millers-law/ — embasa: enunciado (Miller, 1956), aviso contra usar o "número mágico" para justificar limites de design; a página não trata de menus nem explica Cowan, apenas o lista em leituras adicionais.
- ISO 9241-11, definição de usabilidade (eficácia, eficiência, satisfação, contexto de uso), conforme citada em https://en.wikipedia.org/wiki/Usability — embasa: definição de usabilidade (norma em si não aberta: acesso negado).
- Digital.gov (antigo usability.gov), tópico de usabilidade — https://digital.gov/topics/usability/ — embasa: definição de teste de usabilidade como medida de sucesso e satisfação, plano de pesquisa e consentimento.
