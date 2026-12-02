---
assunto: produto-ux-e-processo
topico: gestao-e-refinamento-de-backlog
resumo: "Como manter a fila de trabalho saudável: lista ordenada e finita, detalhe proporcional à proximidade, refinamento que gera entendimento compartilhado, capacidade reservada por classe de trabalho, descarte e trabalho não planejado."
quando_ler: "ao desenhar ou auditar o processo de entrada, refinamento e ordenação de trabalho de um time, ou ao decidir como dividir capacidade entre funcionalidade, defeito, débito técnico e operação"
relacionados: [produto-ux-e-processo/02-descoberta-continua-e-mapeamento-de-oportunidades, produto-ux-e-processo/07-prototipacao-e-validacao-de-hipoteses, produto-ux-e-processo/21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso, produto-ux-e-processo/22-metricas-de-fluxo-de-trabalho, produto-ux-e-processo/23-cadencias-e-ritos-do-time, produto-ux-e-processo/25-definicao-de-pronto-e-politicas-explicitas, produto-ux-e-processo/26-retrospectivas-e-melhoria-continua]
---
# Gestão e refinamento de backlog

## Conceitos

**Backlog** é a lista ordenada e emergente do que se pretende fazer para melhorar o produto. É a fonte única de trabalho do time: o que não está nela não deveria ser trabalhado, e o que está nela tem uma posição relativa explícita. Uma pessoa responsável (dono de produto) responde pela ordem e pela transparência; decisões aparecem no conteúdo e na ordem, não em negociações paralelas.

**Refinamento** é a atividade contínua de decompor itens e defini-los com mais precisão (descrição, ordem, tamanho, riscos). Não é uma reunião obrigatória nem uma fase de documentação: é o processo pelo qual o time chega a entendimento compartilhado suficiente para assumir o item com confiança.

**Gradiente de clareza (modelo DEEP).** Um backlog saudável é:

- **D**etalhado na medida certa: topo pequeno e claro; fundo grande e vago.
- **E**stimado: estimativas menos precisas quanto mais distante o item.
- **E**mergente: itens entram, saem e mudam de posição conforme o aprendizado.
- **P**riorizado: o mais valioso no topo.

**Limiar de refinamento.** Refina-se até ter *confiança*, não *certeza*: o time sabe o bastante para acreditar que o item cabe na próxima iteração. Incerteza que pode inflar muito o tamanho deve ser resolvida antes; incerteza pequena pode ser resolvida durante a construção.

**Classes de trabalho.** O backlog mistura naturalmente naturezas com perfis de custo do atraso e de previsibilidade diferentes: funcionalidade, defeito, débito técnico, trabalho operacional e trabalho não planejado. Tratá-las numa fila única com disputa caso a caso faz o trabalho de longo prazo perder para o urgente.

**Backlog finito versus apostas.** Posição minoritária mas relevante: em vez de manter um backlog acumulado, decide-se periodicamente quais poucas apostas bem definidas entram no próximo ciclo; o que não é escolhido é descartado e só volta se alguém o defender de novo.

**Backlog e descoberta.** Itens de backlog originados de descoberta são, no fundo, hipóteses sobre valor. O backlog deve registrar qual hipótese o item testa ou realiza (ver [descoberta contínua](./02-descoberta-continua-e-mapeamento-de-oportunidades.md) e [prototipação e validação](./07-prototipacao-e-validacao-de-hipoteses.md)).

Fora de escopo deste tópico (tratado em outros): histórias de usuário e fatiamento, critérios de aceite e BDD, técnicas de priorização e custo do atraso, estimativa (ver `../planejamento-e-requisitos/`); gestão de débito técnico (ver `../sociotecnico/` e `../design-de-codigo/`); gestão de defeitos (ver `../testes-e-qualidade/`). Aqui trata-se apenas de como esses itens convivem na fila e na capacidade.

## Regras

1. **DEVE** manter uma única lista ordenada, com ordem total (sem empates de "alta prioridade" em massa) e um único responsável pela ordem. Porque: vários donos ou muitos itens "críticos" tornam a ordem inútil e empurram a decisão para quem executa.
2. **DEVE** variar o detalhe com a distância da execução: topo pronto para ser assumido numa iteração; meio decomposto em partes menores e com riscos conhecidos; fundo como intenção em uma frase. Porque: detalhar o distante é desperdício, pois prioridades e conhecimento mudam antes de ele ser executado.
3. **DEVE** parar de refinar um item quando o time acredita, com confiança razoável, que ele cabe na próxima iteração. Porque: eliminar toda a incerteza gera falsa precisão e transforma refinamento em sessão de projeto.
4. **DEVE** resolver antes da seleção qualquer incerteza que possa aumentar muito o tamanho (dado desconhecido, dependência externa, decisão de produto pendente). Porque: é a causa principal de surpresas no meio da iteração.
5. **DEVE** produzir entendimento compartilhado entre produto, design e engenharia no refinamento (conversa sobre regras, exemplos e perguntas abertas), não apenas texto preenchido por uma pessoa. Porque: a descrição escrita sozinha transfere o problema para o momento da implementação.
6. **DEVE** reservar capacidade por classe de trabalho como política explícita e revisável (por exemplo, uma fatia fixa para trabalho técnico e operacional e uma folga para não planejado), em vez de negociar caso a caso. Porque: sem reserva, o trabalho que não tem demandante forte é sempre adiado.
7. **DEVE** calibrar a reserva com dados do próprio time (média de trabalho não planejado e de interrupções em várias iterações), não com percentual copiado. Porque: não existe percentual universal; as fontes divergem e dependem do contexto.
8. **DEVE** descartar de fato itens que perderam valor, são duplicados, não se alinham à meta do produto ou não serão feitos; remover é responsabilidade do dono de produto tanto quanto adicionar. Porque: um backlog inflado esconde indecisão e piora a busca e a ordenação.
9. **DEVERIA** limitar o tamanho do backlog a algo que o dono de produto consegue reler e reordenar (horizonte de poucas iterações com detalhe, o resto como lista curta de ideias). Porque: não há tamanho ideal, mas listas que ninguém lê deixam de ser backlog.
10. **DEVERIA** manter lista separada de ideias ainda não prontas, fora da fila ordenada. Porque: preserva o que pode ter valor sem poluir o que será executado.
11. **DEVERIA** fazer refinamento em sessões curtas e frequentes, com cerca de dois terços do time em rodízio, e envolver o time inteiro apenas em itens grandes e muito incertos. Porque: reduz custo de reunião mantendo o aprendizado distribuído.
12. **DEVERIA** chegar ao refinamento com o item preparado pelo dono de produto (contexto, hipótese, restrições) e com as perguntas em aberto explícitas. Porque: sessão sem preparo vira coleta de requisitos em grupo.
13. **DEVERIA** registrar em cada item de origem na descoberta a hipótese ou resultado desejado e o sinal que mostrará se funcionou. Porque: permite descartar ou rever o item quando a hipótese cair.
14. **DEVERIA** tratar trabalho não planejado de forma visível: contar, classificar, retirar da folga reservada e, ao estourar a reserva, remover itens planejados explicitamente. Porque: absorver em silêncio destrói previsibilidade e esconde a causa.
15. **EVITAR** refinar muito cedo (itens distantes) e muito tarde (sem tempo para buscar respostas com partes interessadas). Porque: ambos geram retrabalho ou itens não selecionáveis.
16. **EVITAR** transformar o refinamento em design completo da solução. Porque: fecha decisões antes de haver informação e reduz autonomia de quem constrói.
17. **EVITAR** usar o backlog como arquivo morto de pedidos para "não dizer não". Porque: cria expectativa falsa e custo de manutenção sem valor.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Item no topo não cabe numa iteração | Decomponha antes de selecionar (ver fatiamento em `../planejamento-e-requisitos/`) | Selecione |
| Há incerteza que muda muito o tamanho | Resolva primeiro (pergunta, experimento, conversa com a parte interessada) e adie o item | Siga e trate a incerteza menor durante a construção |
| Item distante parece "importante" | Mantenha em uma frase | Não detalhe |
| O time quase sempre atinge 100% do planejado | Suspeite de planejamento conservador; aumente ambição | Mantenha |
| O time falha com frequência no planejado ou carrega trabalho para a iteração seguinte | Revise o refinamento (limiar, preparo, participantes) antes de culpar execução | Mantenha |
| Trabalho técnico e operacional é sempre empurrado | Fixe fatia de capacidade como política e meça | Mantenha a negociação caso a caso só se a fatia real já é estável |
| Trabalho não planejado recorrente passa da folga | Investigue a causa (defeito, operação, dependência) e ajuste reserva ou ataque a origem | Mantenha a folga |
| Item sem movimento há várias iterações | Pergunte: ainda vale? ainda entendemos o porquê? é duplicado? a meta mudou? Descarte ou mova para ideias | Mantenha com justificativa |
| Muitos cartões de pergunta em aberto numa conversa de refinamento | Item ainda não pronto: levante respostas e volte | Aprove para seleção |
| Muitas regras num mesmo item na conversa | Item grande: fatie | Aprove |
| Time com ciclo fixo longo e poucas apostas bem definidas | Considere apostas em vez de backlog acumulado | Mantenha backlog ordenado com descarte periódico |

> Nota (posição minoritária): uma abordagem rejeita o backlog central: cada área mantém suas listas, e apenas apostas bem definidas entram a cada ciclo; o que não é escolhido é descartado e quem acredita nele volta a defendê-lo. A posição dominante mantém um backlog único, mas concorda no ponto essencial: o que ninguém vai fazer deve ser removido.

> Nota (posição minoritária): sobre capacidade, parte das fontes defende que qualidade interna não é negociável contra escopo (reduzi-la desacelera o time em semanas), o que favorece reserva fixa; outra parte aceita equilibrar caso a caso por valor. Percentuais citados na prática (da ordem de 70 a 80% para planejado) são heurísticas sem base normativa.

## Checklist

**Ao planejar**

- [ ] Existe uma lista única, ordenada, com um responsável pela ordem.
- [ ] A política de capacidade por classe de trabalho (funcionalidade, defeito, débito, operação, não planejado) está escrita e visível.
- [ ] A reserva foi calibrada com dados de iterações anteriores, ou há plano de medir por algumas iterações.
- [ ] Há uma cadência de refinamento (curta, frequente) e critério de "pronto para seleção" acordado (ver [definição de pronto e políticas explícitas](./25-definicao-de-pronto-e-politicas-explicitas.md)).
- [ ] Há uma regra de descarte (idade, duplicata, alinhamento com a meta) e uma lista de ideias separada.
- [ ] Itens originados de descoberta trazem a hipótese e o sinal de sucesso.
- [ ] Participantes mínimos definidos: produto, design e engenharia (rodízio), com o time todo apenas para itens muito incertos.

**Ao revisar**

- [ ] O topo é pequeno, claro e selecionável; o fundo é vago e curto.
- [ ] Todo item do topo tem as perguntas em aberto explícitas e nenhuma incerteza de grande impacto não tratada.
- [ ] Surpresas descobertas após o início de uma iteração são raras; quando ocorrem, entram na retrospectiva (ver [retrospectivas](./26-retrospectivas-e-melhoria-continua.md)).
- [ ] O trabalho transferido de uma iteração para outra é baixo.
- [ ] O percentual de planejado atingido gira em torno de 80%, nem 100% constante nem falhas frequentes.
- [ ] Nenhum item antigo sem justificativa; nenhuma duplicata.
- [ ] A fatia técnica e operacional foi de fato consumida (não foi absorvida por funcionalidade).
- [ ] O trabalho não planejado foi contado e classificado; a folga reflete a realidade.
- [ ] A fila respeita o limite de trabalho em progresso (ver [fluxo e limite de WIP](./21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso.md) e [métricas de fluxo](./22-metricas-de-fluxo-de-trabalho.md)).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Backlog com centenas de itens que ninguém relê | Descarte em lote com critérios; mova ideias vivas para lista separada |
| Todos os itens com o mesmo nível de detalhe | Reaplique o gradiente: detalhe só no topo |
| Refinamento de itens a meses de distância | Pare; refine só o que provavelmente entra nas próximas iterações |
| Sessão de refinamento de horas, com todos presentes, que acaba em design completo | Encurte, use rodízio de dois terços, pare no limiar de confiança |
| Descrição preenchida por uma pessoa sozinha e entregue ao time | Conversa com produto, design e engenharia; registre regras, exemplos e perguntas |
| Item entra na iteração e é bloqueado por dúvida de produto | Resolva incertezas de grande impacto antes da seleção |
| Débito técnico e trabalho operacional só entram "quando sobrar tempo" | Fatia de capacidade fixa, política explícita e visível |
| Percentual de reserva copiado de outra empresa e nunca revisado | Meça o não planejado real por várias iterações e ajuste |
| Trabalho não planejado absorvido sem rastro; entrega atrasa sem explicação | Classifique, conte, consuma a folga e remova itens planejados ao estourar |
| Muitos itens "alta prioridade" | Ordem total; força uma decisão de trade-off |
| Vários donos da ordem ou ordem alterada por pressão lateral | Um responsável; mudanças passam por ele |
| Itens antigos mantidos "por segurança" | Pergunta de revalidação; descarte sem culpa |
| Meta de iteração sempre 100% atingida | Planejamento folgado; aumente ambição |
| Itens sem hipótese ou resultado esperado | Acrescente o porquê; sem porquê, candidato a descarte |

## Exemplo agnóstico

Política de capacidade e de refinamento de um time, em pseudocódigo (valores ilustrativos, a calibrar):

```
politica_capacidade (por iteração, em % da capacidade medida):
  funcionalidade_planejada : 60   # itens do topo, na ordem
  tecnico_e_plataforma     : 20   # itens do backlog técnico, ordenados pelo dono de produto
  operacao_e_defeitos      : 10   # fila própria, itens pequenos
  folga_nao_planejada      : 10   # consumida só por trabalho que não pôde esperar
regra_estouro:
  se folga_nao_planejada esgotada:
    remover item planejado de menor valor e registrar no log de não planejado
revisao: a cada 3 iterações, comparar consumo real com a política

backlog:
  zona_pronta   (proximas 1-2 iteracoes): itens pequenos, perguntas abertas = 0 críticas
  zona_decomposta (3-5 iteracoes): itens médios, riscos listados, hipótese ligada
  zona_ideias   : uma frase cada; sem estimativa; sem compromisso

item:
  id, titulo, origem, hipotese, sinal_de_sucesso, classe (func|tecnico|op|defeito)
  tamanho_aproximado, riscos, perguntas_em_aberto, ultima_revisao

sessao_refinamento (curta, ~2/3 do time em rodizio):
  para cada item do topo:
    mapear: regras, exemplos, perguntas
    se perguntas_criticas > 0       -> devolver ao dono de produto
    senao se regras demais          -> fatiar
    senao se time confia que cabe   -> marcar "pronto para selecao"

revisao_de_idade (periodica):
  para cada item sem movimento há N iteracoes:
    se (sem valor | duplicado | fora da meta | porquê esquecido) -> descartar ou mover para ideias
```

## Referências

**Livros**

- Kenneth Rubin, *Essential Scrum*, capítulos sobre o product backlog e o grooming/refinamento — (não aberto: citado por conhecimento consolidado) — embasa: backlog como lista ordenada e emergente, refinamento contínuo e detalhe proporcional à proximidade (confirmado pelo Scrum Guide e pelo Mountain Goat nas Referências abaixo).
- Ryan Singer, *Shape Up*, cap. "Bets, Not Backlogs" — https://basecamp.com/shapeup/2.1-chapter-07 — embasa: posição minoritária de apostas em vez de backlog central, descarte sem rastreamento, listas descentralizadas e período de respiro para correção de defeitos.

**Artigos/papers**

- Ken Schwaber e Jeff Sutherland, *The Scrum Guide*, seção Product Backlog — https://scrumguides.org/scrum-guide.html — embasa: backlog como lista ordenada, refinamento contínuo, responsável único pela ordem, dimensionamento pelo time que executa.
- Matt Wynne, *Introducing Example Mapping* — https://cucumber.io/blog/bdd/example-mapping-introduction/ — embasa: cartões de história/regras/exemplos/perguntas, limite de tempo e sinais de item pronto ou não pronto.

**Blogs**

- Mountain Goat Software, *Product Backlog Refinement* — https://www.mountaingoatsoftware.com/agile/product-backlog/refinement — embasa: limiar de refinamento, erros comuns, rodízio de participantes e sinais de saúde.
- Mountain Goat Software, *Make the Product Backlog DEEP* — https://www.mountaingoatsoftware.com/blog/make-the-product-backlog-deep — embasa: os quatro atributos DEEP e o gradiente de detalhe.
- Mountain Goat Software, *Rethink the Refinement Session: Less Time, Better Outcomes* — https://www.mountaingoatsoftware.com/blog/rethink-the-refinement-session-less-time-better-outcomes — embasa: sessões curtas com cerca de dois terços do time em rodízio.
- Mountain Goat Software, *Product Backlog Health* — https://www.mountaingoatsoftware.com/agile/product-backlog/product-backlog-health — embasa: sinais de problema, tamanho, itens antigos e descarte como responsabilidade do dono de produto.
- Martin Fowler, *Technical Debt* — https://martinfowler.com/bliki/TechnicalDebt.html — embasa: custo de juros na entrega de funcionalidades e pagamento oportuno de débito nas áreas tocadas.
- Martin Fowler, *Tradable Quality Hypothesis* — https://martinfowler.com/bliki/TradableQualityHypothesis.html — embasa: qualidade interna como habilitadora de velocidade, argumento a favor de reserva de capacidade técnica.

**Sites/guias de referência**

- Scrum Guide em scrumguides.org (acima) e Basecamp Shape Up (acima).
