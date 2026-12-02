---
assunto: produto-ux-e-processo
topico: descoberta-continua-e-mapeamento-de-oportunidades
resumo: "Como tornar a descoberta um hábito semanal: resultado desejado, árvore de oportunidades e soluções, premissas classificadas e mapeadas, escolha do que testar primeiro e registro das decisões."
quando_ler: "ao decidir o que construir antes de comprometer escopo, ao receber uma ideia ou solução pronta, ao estruturar a rotina de descoberta de um time, ou ao escolher qual premissa testar primeiro"
relacionados: [produto-ux-e-processo/01-fundamentos-de-produto-e-processo, produto-ux-e-processo/04-pesquisa-qualitativa-com-usuarios, produto-ux-e-processo/07-prototipacao-e-validacao-de-hipoteses, produto-ux-e-processo/10-metricas-de-produto-e-arvore-de-metricas, produto-ux-e-processo/13-metas-e-alinhamento-por-resultados, planejamento-e-requisitos]
---
# Descoberta contínua e mapeamento de oportunidades

## Conceitos

**Descoberta contínua** é tomar decisões de produto de forma permanente, com contato regular com usuários, em vez de concentrá-las numa fase anterior ao desenvolvimento. Todo produto digital muda depois de lançado; logo, a pergunta "o que construir a seguir" nunca se encerra. O hábito mínimo é contato com usuários **pelo menos uma vez por semana**, feito pelas mesmas pessoas que decidem e constroem, com atividades pequenas ligadas a um resultado desejado.

**Trio de produto.** Núcleo mínimo que conduz a descoberta: uma pessoa de produto, uma de design e uma de engenharia. As três entrevistam juntas, mapeiam juntas, escolhem juntas a oportunidade-alvo, geram e testam soluções juntas. O modelo oposto é a passagem em cadeia (cada função termina e entrega à próxima), que produz requisitos impossíveis de construir como escritos e retrabalho. A engenharia participa porque viabilidade técnica muda quais soluções existem, e não só quanto custam.

**Resultado desejado (outcome).** Mudança de comportamento ou sentimento do usuário que move o negócio. Três camadas:

| Camada | Exemplo genérico | Característica |
|---|---|---|
| Resultado de negócio | receita, retenção, custo | indicador defasado; o time não o controla diretamente |
| Resultado de produto | proporção de usuários que concluem a tarefa-chave; nota de "ficaria muito decepcionado sem o produto" | indicador antecedente de comportamento; o time influencia |
| Métrica de tração | uso de uma funcionalidade específica | escopo estreito; prende o time a uma solução |

O resultado de produto é o escopo padrão da descoberta. Para chegar a ele parte-se do resultado de negócio e pergunta-se: quais comportamentos de usuário geram esse resultado? Métricas e árvore de métricas: [./10-metricas-de-produto-e-arvore-de-metricas.md](./10-metricas-de-produto-e-arvore-de-metricas.md). Metas e alinhamento: [./13-metas-e-alinhamento-por-resultados.md](./13-metas-e-alinhamento-por-resultados.md).

**Árvore de oportunidades e soluções** (ASO). Diagrama de quatro níveis que liga o resultado às ações:

```
Resultado desejado (raiz)
 └─ Espaço de oportunidades (necessidades, dores, desejos do usuário)
     └─ Oportunidade-alvo (uma só por vez)
         └─ Espaço de soluções (>= 3 candidatas)
             └─ Testes de premissas (por solução)
```

- **Oportunidade**: necessidade, dor ou desejo não atendido, descrito do ponto de vista do usuário. Vem de histórias reais coletadas em entrevistas.
- **Solução**: produto, funcionalidade ou serviço que endereça uma oportunidade.
- **Premissa**: algo que precisa ser verdade para a solução funcionar. Cada passo em que se espera uma ação do usuário é uma premissa.

**Separação problema/solução.** A árvore existe para impedir que uma ideia pronta vire requisito. A oportunidade é o "porquê"; a solução, um dos vários "como". Pedido de stakeholder, ticket de suporte e dado de uso são **insumo para investigar**, não oportunidade já validada.

**Cinco categorias de premissa** (rótulos importam menos que cobrir todas):

| Categoria | Pergunta |
|---|---|
| Desejabilidade | o usuário quer isso e fará o necessário para obter valor? |
| Usabilidade | o usuário consegue usar? |
| Viabilidade técnica (feasibility) | conseguimos construir com o tempo, as habilidades e a tecnologia disponíveis? |
| Viabilidade de negócio | funciona para o negócio (aquisição, monetização, contratos, conformidade, marca)? |
| Ética | pode causar dano ao construir? |

Uma formulação equivalente em quatro riscos (valor, usabilidade, viabilidade técnica, viabilidade de negócio) atribui cada risco a uma função do trio e recomenda atacar cedo os riscos de valor e de negócio.

## Regras

1. **DEVE** definir o resultado desejado antes de mapear oportunidades. Porque: sem raiz, toda necessidade parece relevante e a árvore vira lista de desejos.
2. **DEVE** expressar o resultado como comportamento ou sentimento do usuário que o time influencia (resultado de produto), não como indicador defasado de negócio nem como métrica de tração de uma funcionalidade. Porque: o primeiro é inalcançável no ciclo curto e o segundo amarra o time a uma solução.
3. **DEVE** manter contato com usuários pelo menos uma vez por semana, conduzido pelo trio. Porque: decisões diárias sem insumo do usuário reproduzem a descoberta como fase.
4. **DEVE** derivar oportunidades de histórias de comportamento passado coletadas em entrevistas (técnica: [./04-pesquisa-qualitativa-com-usuarios.md](./04-pesquisa-qualitativa-com-usuarios.md)). Porque: oportunidade inventada ou extraída de uma única conversa é palpite.
5. **DEVE** descrever a oportunidade do ponto de vista do usuário, sem citar solução. Porque: uma solução disfarçada elimina alternativas antes de compará-las.
6. **DEVE** aplicar o teste da solução disfarçada: se existe uma só maneira de endereçar o item, é solução; pergunte "por quê" até aparecer a necessidade subjacente. Porque: o teste é objetivo e barato.
7. **DEVE** organizar oportunidades em árvore (filhas são subconjunto da mãe; irmãs são distintas e endereçáveis separadamente), não em lista plana. Porque: a hierarquia permite decidir rápido e entregar valor em filhas pequenas.
8. **DEVE** escolher **uma** oportunidade-alvo por vez e começar assim que houver um primeiro rascunho do espaço de oportunidades. Porque: polir a árvore antes de agir é adiar aprendizado.
9. **DEVE** comparar oportunidades entre si ("qual é mais importante") em vez de aprovar ou reprovar cada uma isolada. Porque: ranquear é mais fácil e exige menos dados que estimar valor absoluto.
10. **DEVE** gerar pelo menos três soluções candidatas para a oportunidade-alvo e testá-las em comparação. Porque: validar uma só ideia confirma o viés; comparar produz decisão melhor.
11. **DEVE** gerar soluções apenas para a oportunidade-alvo, não para a árvore inteira. Porque: brainstorm amplo produz ideias que nunca serão avaliadas.
12. **DEVE** quebrar a ideia em premissas individuais e levantá-las nas cinco categorias antes de decidir o que testar. Porque: testar a ideia inteira é lento e o fracasso não diz qual parte falhou.
13. **DEVE** escrever cada premissa como algo que o usuário (ou o negócio) precisa fazer ou ser, e específica. Porque: premissa vaga gera teste grande; específica gera teste de uma hora.
14. **DEVE** priorizar premissas por importância para a ideia e força da evidência existente, testando primeiro as de alta importância e pouca evidência. Porque: são as que podem derrubar a ideia.
15. **DEVE** registrar cada decisão de descoberta: resultado, oportunidade-alvo e por quê, soluções comparadas, premissas, testes, evidência e decisão (seguir, ajustar, descartar, trocar alvo). Porque: sem registro o time repete discussões e perde a justificativa de por que algo não foi feito (ver [./08-operacao-de-pesquisa-e-gestao-de-achados.md](./08-operacao-de-pesquisa-e-gestao-de-achados.md)).
16. **DEVERIA** estimar impacto de oportunidades com quatro fatores: tamanho da oportunidade, fatores de mercado, fatores da empresa e fatores do usuário. Porque: cobre valor e alinhamento sem entrar em custo.
17. **DEVERIA** deixar esforço fora da avaliação de oportunidades. Porque: viabilidade é avaliada depois, por teste de premissas, e custo cedo descarta oportunidades difíceis mas valiosas (priorização de escopo e custo do atraso pertencem ao assunto [../planejamento-e-requisitos/](../planejamento-e-requisitos/)).
18. **DEVERIA** começar com o menor teste de premissa concluível em uma hora e repetir diariamente. Porque: velocidade de aprendizado depende de testes pequenos e frequentes.
19. **DEVERIA** realizar a descoberta em trio com papéis cruzados (todos entrevistam, todos mapeiam). Porque: compartilhar o contexto evita requisito intransponível e retrabalho.
20. **DEVERIA** rever a árvore sempre que o aprendizado mudar o entendimento: reformular, agrupar, mover de ramo. Porque: o espaço de oportunidades evolui.
21. **EVITAR** uma árvore para a empresa inteira. Porque: cada trio precisa de uma árvore sob o seu resultado, ou ninguém a mantém.
22. **EVITAR** abrir árvore nova quando só muda a oportunidade-alvo. Porque: nova árvore só se justifica quando muda o resultado direcional.
23. **EVITAR** reagir a uma única entrevista, ticket ou conversa comercial. Porque: um caso isolado não mostra frequência nem contexto.
24. **EVITAR** descartar oportunidade só porque parece difícil de resolver. Porque: dificuldade não é irrelevância; filhas menores podem destravá-la.
25. **EVITAR** fixar metas de desempenho numéricas antes da descoberta. Porque: em resultado novo e complexo, primeiro vêm metas de aprendizado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Chega uma ideia ou pedido já em forma de solução | Pergunte "por quê" até a necessidade; registre como oportunidade candidata; confirme em entrevistas | Se a necessidade já está evidenciada por histórias, ligue-a à árvore |
| O item tem uma só forma de ser atendido | Trate como solução e pendure sob a oportunidade que a motiva | Trate como oportunidade |
| O resultado é indicador de negócio defasado | Derive o resultado de produto: qual comportamento o move? | Use-o direto como raiz |
| O resultado é uso de uma funcionalidade | Suba um nível para o comportamento ou sentimento que ela deveria mudar | Mantenha |
| Resultado novo e complexo | Comece com meta de aprendizado | Com resultado conhecido, use meta de desempenho |
| Há rascunho de espaço de oportunidades | Escolha o alvo e avance | Faça mais entrevistas antes de mapear |
| Duas oportunidades candidatas a alvo | Compare por tamanho, mercado, empresa, usuário | Se empatam, escolha a de menor risco de teste |
| Oportunidade grande e difícil | Quebre em filhas menores e ataque uma | Se já é pequena, gere soluções |
| Risco alto, diferenciador ou inovação necessária | Compare 3 ou mais soluções com testes de premissa | Com risco baixo e prazo curto, 1 ou 2 soluções bastam |
| Premissa de alta importância e pouca evidência | Teste primeiro (premissa de salto de fé) | Alta importância e muita evidência: não teste agora |
| Premissa de baixa importância | Ignore | Reavalie se a importância mudar |
| Teste simples cabe em uma hora | Execute hoje | Se exige construção, reduza a premissa ou use sondagem técnica (spike) |
| Teste refuta a premissa crítica | Descarte ou refine a solução; volte à comparação | Se confirma, teste a próxima premissa de maior risco |
| Todas as soluções falham | Troque a oportunidade-alvo | Árvore nova só se o resultado direcional mudar |
| Novo aprendizado contradiz a estrutura | Reorganize a árvore | Mantenha |
| Teste exige protótipo ou simulação | Siga [./07-prototipacao-e-validacao-de-hipoteses.md](./07-prototipacao-e-validacao-de-hipoteses.md) | Use teste mais leve (pergunta única, mineração de dados) |

> Nota (posição minoritária): fontes de produto orientadas a risco tratam a descoberta como redução de quatro riscos por ideia, atribuídos a funções, e não como árvore de oportunidades; a terminologia difere, mas as duas visões concordam em atacar cedo valor e viabilidade de negócio, e em juntar design e engenharia desde o início. Esta base adota a árvore como estrutura e usa os quatro riscos como lente nas cinco categorias de premissa.

> Nota (posição minoritária): alguns autores tratam a ética como parte de viabilidade de negócio; adote categoria separada porque dano ao usuário não aparece em métricas de negócio no curto prazo.

> Nota (ordem de números): a cadência de testes por semana citada por praticantes experientes (da ordem de 15 a 20 testes pequenos) vem de relato de equipes maduras, não de regra. O piso a adotar é: um contato com usuários e pelo menos um teste de premissa por semana.

## Checklist

**Ao planejar**

- [ ] O resultado desejado está escrito como comportamento ou sentimento influenciável pelo time, com ligação explícita ao resultado de negócio?
- [ ] Existe um trio (produto, design, engenharia) nomeado, com um horário semanal fixo de contato com usuários?
- [ ] Os usuários-alvo para entrevistas estão definidos e há recrutamento automático ou recorrente?
- [ ] Há uma árvore sob o resultado, com oportunidades vindas de histórias reais e não de palpite?
- [ ] Cada folha do espaço de oportunidades passa no teste da solução disfarçada?
- [ ] Há uma oportunidade-alvo única com justificativa registrada (tamanho, mercado, empresa, usuário)?
- [ ] Existem pelo menos três soluções candidatas para o alvo?
- [ ] As premissas foram levantadas nas cinco categorias (mapa de jornada, leitura da árvore, perfil do cliente, auditoria de dados, pré-mortem)?
- [ ] As premissas estão ordenadas por importância × evidência e a primeira a testar está escolhida?
- [ ] Existe um local único onde as decisões de descoberta ficam registradas?

**Ao revisar**

- [ ] A árvore mostra o resultado na raiz e nenhuma solução no espaço de oportunidades?
- [ ] Alguma oportunidade foi baseada em uma única fonte (entrevista, ticket, pedido)?
- [ ] A última entrevista aconteceu há menos de uma semana?
- [ ] A comparação entre soluções foi feita de fato, com evidência por premissa, ou só reforçou a favorita?
- [ ] Os testes foram feitos sobre premissas isoladas, não sobre a ideia inteira?
- [ ] Cada teste registrou hipótese, critério de decisão, resultado e decisão tomada?
- [ ] Houve revisão da estrutura depois de novos aprendizados?
- [ ] O escopo entregue corresponde à solução que sobreviveu aos testes?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Raiz da árvore é "lançar funcionalidade X" ou "aumentar uso de X" | Subir para o comportamento ou sentimento que X deveria mudar |
| Oportunidades redigidas como "precisamos de um painel", "adicionar filtro" | Aplicar o teste da solução disfarçada; perguntar por quê; reescrever como necessidade |
| Oportunidades redigidas do ponto de vista da empresa ("usuário deve engajar mais") | Reescrever do ponto de vista do usuário, com base no que ele disse |
| Árvore com uma só solução por oportunidade | Gerar ao menos três alternativas antes de testar |
| Soluções brainstormadas para todos os ramos ao mesmo tempo | Escolher o alvo e gerar soluções só para ele |
| Descoberta "feita" em um sprint inicial e nunca mais revisitada | Cadência semanal de contato e de testes |
| Entrevistas feitas só por quem faz pesquisa ou só por produto | Trio entrevista junto; engenharia e design presentes |
| Decisão "valida ou não valida" para cada ideia isolada | Comparar e ranquear alternativas |
| Teste da ideia inteira como protótipo completo | Quebrar em premissas; testar a de maior risco |
| Todas as premissas "parecem ok" porque ninguém as escreveu | Fazer pré-mortem e leitura da jornada passo a passo |
| Teste só de desejabilidade, nunca de viabilidade técnica, de negócio ou ética | Cobrir as cinco categorias; engenharia e negócio apontam suas premissas |
| Ticket de suporte ou pedido de cliente tratado como oportunidade confirmada | Usar como insumo para entrevistar e ver o contexto |
| Oportunidade descartada por parecer difícil | Quebrar em filhas e reavaliar |
| Árvore nova a cada ciclo | Manter a árvore e só trocar o alvo |
| Meta numérica fixada antes de aprender | Meta de aprendizado primeiro |
| Decisões só em memória ou em reuniões | Registro único consultável (ver seção Exemplo) |

## Exemplo agnóstico

Registro de uma decisão de descoberta (esquema neutro, uma entrada por ciclo semanal).

```
decisao_de_descoberta:
  id: DD-014
  data: 2026-03-10
  trio: [produto, design, engenharia]
  resultado:
    negocio: reduzir cancelamento de assinaturas
    produto: "% de contas que concluem a tarefa-chave nos 14 primeiros dias" (de 35% para 50%)
  evidencia_de_origem:
    entrevistas_na_semana: 3
    historias: [H-201, H-203, H-207]
  oportunidades_mapeadas:
    - id: O-1  texto: "Não sei por onde começar depois de criar a conta"     filhas: [O-1a, O-1b]
    - id: O-2  texto: "Não consigo trazer meus dados antigos"               filhas: []
    - id: O-3  texto: "Esqueço de voltar ao produto depois do primeiro uso" filhas: []
  oportunidade_alvo: O-1a   # "Não sei qual é o primeiro passo"
  criterios_alvo: {tamanho: alto, mercado: neutro, empresa: alinhado, usuario: recorrente em 3/3 histórias}
  solucoes_candidatas:
    - S-1: guia passo a passo na primeira sessão
    - S-2: modelo pré-preenchido para começar
    - S-3: mensagem personalizada de orientação enviada por canal externo
  premissas:
    - {id: P-1, sol: S-2, categoria: desejabilidade, texto: "Usuário aceita editar um modelo pronto em vez de começar vazio", importancia: alta, evidencia: baixa}
    - {id: P-2, sol: S-2, categoria: viabilidade_tecnica, texto: "Conseguimos gerar o modelo a partir de 3 respostas", importancia: alta, evidencia: media}
    - {id: P-3, sol: S-1, categoria: usabilidade, texto: "Usuário completa o guia sem abandonar", importancia: media, evidencia: baixa}
  proximo_teste: {premissa: P-1, formato: "teste de uma pergunta com 5 usuários da amostra", prazo: 2 dias, criterio: ">= 4 de 5 escolhem editar o modelo"}
  resultado_do_teste: pendente
  decisao: pendente   # seguir | ajustar | descartar | trocar_alvo
```

Rotina semanal mínima (pseudocódigo):

```
toda semana:
    entrevistar >= 1 usuario        # o trio escolhe quem
    atualizar_arvore(historias_novas)
    se alvo_atual esta resolvido ou refutado: escolher_novo_alvo()
    premissa = maior(importancia, 1 - evidencia) entre premissas_abertas
    executar_teste_menor_possivel(premissa)
    registrar(decisao_de_descoberta)
```

## Referências

**Livros**

- Teresa Torres, *Continuous Discovery Habits* (2021), partes sobre resultados, mapeamento de oportunidades, geração de soluções e teste de premissas — https://www.producttalk.org/continuous-discovery-habits/ (página oficial do livro, conteúdo do capítulo não aberto; conteúdo confirmado pela resenha https://www.ybrikman.com/blog/2023/03/02/continuous-discovery-habits/ e pelos artigos da autora abaixo) — embasa: ciclo resultado, oportunidades, soluções, testes de premissas; tipos de resultado; comparar e contrastar; cadência semanal.
- David J. Bland e Alexander Osterwalder, *Testing Business Ideas* (não aberto: citado por conhecimento consolidado; capítulo de mapeamento de premissas), confirmado pelo artigo de Product Talk sobre teste de premissas (https://www.producttalk.org/assumption-testing/), que adota o mapeamento de premissas por importância e evidência — embasa: priorização de premissas por importância × evidência.
- Marty Cagan, *Inspired* (não aberto: citado por conhecimento consolidado; capítulos sobre descoberta de produto e riscos), confirmado por https://www.svpg.com/four-big-risks/ — embasa: quatro riscos (valor, usabilidade, viabilidade técnica, viabilidade de negócio) e trabalho conjunto de produto, design e engenharia.

**Artigos/papers**

- Product Talk, "Opportunity Solution Trees: Visualize Your Discovery to Stay Aligned and Drive Outcomes" — https://www.producttalk.org/opportunity-solution-tree/ — embasa: estrutura da árvore, teste da solução disfarçada, escolha de alvo, comparar 3 soluções, erros comuns.
- Product Talk, "Assumption Testing" — https://www.producttalk.org/assumption-testing/ — embasa: cinco categorias de premissa, técnicas de levantamento, priorização, cadência de testes.
- Product Talk, "Opportunity Mapping" — https://www.producttalk.org/opportunity-mapping/ — embasa: estrutura mãe/filha, irmãs, revisão da árvore.
- Product Talk, "Product Outcomes" — https://www.producttalk.org/2021/08/product-outcomes/ — embasa: resultado de negócio versus de produto, como derivar o resultado.

**Blogs**

- Product Talk, "Continuous Discovery" — https://www.producttalk.org/2021/05/continuous-discovery/ — embasa: definição, contato semanal, atividades pequenas de pesquisa.
- Product Talk, "Product Trio" — https://www.producttalk.org/product-trio/ — embasa: composição e prática do trio, comparação com passagem em cadeia.
- Silicon Valley Product Group, "Four Big Risks" — https://www.svpg.com/four-big-risks/ — embasa: quatro riscos, donos e momento de abordá-los.
- Yevgeniy Brikman, resenha de *Continuous Discovery Habits* — https://www.ybrikman.com/blog/2023/03/02/continuous-discovery-habits/ — embasa: três tipos de resultado, mapa 2x2 de premissas, teste de simulação, 15 a 20 testes por semana.

**Sites/guias de referência**

- Product Talk — https://www.producttalk.org/ (artigos acima) — embasa: vocabulário e método de descoberta contínua.
- Silicon Valley Product Group — https://www.svpg.com/product-discovery-principles/ (aberta; cobertura limitada de descoberta contínua) — embasa: contexto de descoberta de solução e viabilidade de negócio.
