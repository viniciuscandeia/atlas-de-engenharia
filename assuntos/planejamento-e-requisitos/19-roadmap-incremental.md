---
assunto: planejamento-e-requisitos
topico: roadmap-incremental
resumo: Como sequenciar a construção de um sistema em incrementos verticais refinados por iteração, com roadmap por resultados em horizontes de certeza decrescente, marcos com critério de saída verificável, trabalho técnico como item de primeira classe e replanejamento por evidência.
quando_ler: ao transformar escopo e requisitos em uma ordem de construção, ao montar ou revisar um roadmap, ao decidir onde entram arquitetura e requisitos não funcionais no plano, ao ser pressionado por datas e escopo fixos, ou ao perceber que o plano virou lista de promessas.
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/02-atributos-de-qualidade, planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/04-analise-de-trade-offs, planejamento-e-requisitos/05-riscos-premissas-e-incertezas, planejamento-e-requisitos/13-historias-de-usuario-e-fatiamento, planejamento-e-requisitos/14-criterios-de-aceite-e-bdd, planejamento-e-requisitos/15-mvp-produto-minimo-viavel, planejamento-e-requisitos/16-arquitetura-minima-viavel, planejamento-e-requisitos/17-estimativa, planejamento-e-requisitos/18-priorizacao-de-escopo, entrega-continua, integracao-e-legado, decisoes-e-documentacao, produto-ux-e-processo]
---
# Roadmap incremental e planejamento de entregas

## Conceitos

**O que é.** Roadmap é o plano de direção e de sequência de um sistema: que resultados serão perseguidos, em que ordem aproximada e com que grau de certeza. Não é contrato de datas nem lista de funcionalidades prometidas. Seu trabalho é responder "o que vem primeiro e por quê", manter todos alinhados à direção e permitir mudar a ordem sem perder o fio.

**Incremental e iterativo são duas ideias distintas.**

- *Incremental* trata do **que** cada entrega contém: versões sucessivas, cada uma utilizável e com funcionalidade visível ao usuário. O incremento é **vertical** (atravessa todas as camadas técnicas de uma capacidade), nunca uma camada técnica completa (todo o banco, depois toda a regra, depois toda a interface).
- *Iterativo* trata do **como** o trabalho se repete: constrói-se uma versão aproximada, avalia-se com uso real ou com especialistas, e revisita-se a mesma área para corrigir e elevar a qualidade. Começa por uma visão difusa do todo e a torna nítida por ciclos.
- Combinadas, formam o desenvolvimento iterativo e incremental: o roadmap define a sequência de incrementos; dentro de cada capacidade, ciclos curtos refinam o que foi construído. Só incremento sem iteração exige ideia totalmente formada de antemão e estimativa exata; só iteração sem incremento nunca entrega valor utilizável.

**Roadmap por resultados × por funcionalidades × por datas.**

- *Por funcionalidades e datas*: lista de itens numa linha do tempo. Mostra o quê e quando, não o porquê. Cada item listado é lido como promessa, e entregar o item passa a contar como sucesso mesmo que o problema continue.
- *Por resultados*: cada item de nível alto é um problema a resolver ou um resultado mensurável a atingir (mudança de comportamento do usuário, redução de risco, capacidade operacional). Soluções ficam abertas até o momento de decidir.
- *Por temas*: agrupamento de problemas por foco de um período. Só serve quando ligado a um resultado mensurável; um tema sozinho agrupa desejos.

**Horizontes e certeza decrescente.** O roadmap distribui certeza no tempo, em três faixas com nomes agora, próximo e depois:

- *Agora*: trabalho em andamento, bem definido, quebrado em tarefas, com maior confiança.
- *Próximo*: começa quando o agora acabar, menos detalhado, pode depender do que o agora revelar.
- *Depois*: problemas maiores e vagos, mantidos à vista sem comprometer solução. Ganham detalhe ao se aproximar.

É a aplicação do planejamento em ondas (rolling wave): planeja-se em detalhe só o trabalho próximo; o distante fica em alto nível e é detalhado conforme riscos, premissas e marcos se tornam conhecidos. Cada projeto define o que significa "estar em Agora" (o que precisa ser verdade para entrar).

**Níveis de plano.** Visão e objetivos → roadmap (direção, 6 a 12 meses ou mais em produto estabelecido) → plano de release (conjunto de incrementos para uma entrega, com bandas de escopo) → plano de ciclo curto (detalhe de execução). Cada nível é revisado em cadência própria e o de baixo nunca contradiz o de cima sem atualizá-lo.

**Marco e critério de saída.** Marco é ponto de decisão (continuar, ajustar, parar), não data de entrega. Tem critério de saída verificável: um conjunto de afirmações que se confirmam ou não por inspeção ou medição. Marcos de abertura típicos verificam concordância sobre escopo e estimativas aproximadas, riscos identificados com mitigação e requisitos certos entendidos. Marcos de elaboração verificam que existe arquitetura executável que endereça os maiores riscos e os requisitos de qualidade críticos.

**Sequenciamento.** Três forças ordenam incrementos, e nenhuma domina sozinha:

- *Valor*: benefício para usuário e negócio por custo; o mais valioso primeiro, de modo que o final do roadmap possa ser cortado se o orçamento ou o prazo acabar.
- *Risco*: o que ameaça a viabilidade (técnico, de mercado, de equipe, de integração) é testado cedo, antes de se investir em escala.
- *Dependência*: o que outros itens exigem vem antes; evita-se bloqueio em fila (item posterior parado esperando item anterior inacabado).

**Primeira fatia ponta a ponta.** O primeiro incremento é a menor travessia utilizável por todas as camadas que prove os componentes principais conectados (ver [arquitetura mínima viável](./16-arquitetura-minima-viavel.md) e [MVP](./15-mvp-produto-minimo-viavel.md)). A pergunta de planejamento deixa de ser "o que queremos na versão 1" e passa a ser "o que é o mínimo que afeta usuários ou o nosso aprendizado".

**Forma da curva de uma entrega.** Dentro de uma entrega, o trabalho se organiza em três etapas:

1. *Abertura*: construir as necessidades essenciais de ponta a ponta, em versão mínima. A incerteza é máxima; o objetivo é aprender e descartar hipóteses ruins barato.
2. *Meio*: acrescentar flexibilidade, segurança e aplicação de regras de negócio, quando o formato do produto já foi confirmado.
3. *Fim*: refinar interface, desempenho e conforto, aproveitando o que foi aprendido. Reserva-se parte do tempo final (ordem de um terço) para adições e adaptações imprevistas.
O valor marginal das histórias decresce com o tempo; quando a curva achata, é hora de entregar e cortar a cauda de valor modesto.

**Roadmap técnico alinhado ao de produto.** O roadmap técnico (arquitetura, plataforma, confiabilidade, segurança, dívida) deriva das metas do roadmap de produto: descreve os investimentos tecnológicos necessários para viabilizá-las. Não é um plano paralelo; é uma visão do mesmo plano pela ótica do que precisa ser verdadeiro no sistema. Roadmap diz o porquê, o quê e o quando em alto nível; o plano técnico diz o como.

## Regras

1. **DEVE** tratar o roadmap como plano de direção e sequência, com resultado ou problema como unidade de nível alto; funcionalidades entram como hipóteses de solução subordinadas ao resultado. Porque: item de funcionalidade vira promessa, e entregá-lo passa a valer como sucesso mesmo sem resolver o problema.
2. **DEVE** construir por incrementos verticais utilizáveis, nunca por camadas técnicas inteiras. Porque: fases por camada adiam o valor e a integração para o fim e escondem os riscos de ponta a ponta até quando corrigir custa mais.
3. **DEVE** planejar iteração explicitamente: cada capacidade importante recebe tempo reservado para revisão e refino após o primeiro uso. Porque: iteração não planejada nunca acontece, e a primeira versão acaba tratada como final.
4. **DEVE** ordenar incrementos por valor, risco e dependência, registrando o critério que decidiu cada posição. Porque: ordenar só por valor posterga riscos fatais; só por risco entrega tarde; só por dependência segue a arquitetura e não o usuário. A priorização em si fica em [priorização de escopo](./18-priorizacao-de-escopo.md).
5. **DEVE** colocar cedo (primeiros incrementos) o que é arquiteturalmente significativo e o que tem maior incerteza, sob a forma da primeira fatia ponta a ponta. Porque: decisões estruturais são as mais caras de reverter e as hipóteses de maior risco precisam falhar enquanto o custo de falhar é baixo.
6. **DEVE** distribuir a certeza pelos horizontes: detalhe e compromisso só no horizonte próximo; o distante permanece em nível de problema e resultado. Porque: detalhar o futuro distante gera plano que será refeito e dá falsa precisão.
7. **DEVE** dar a cada incremento um nome ou propósito curto e a descrição do benefício para o negócio e para o usuário. Porque: sem essa declaração não há como avaliar se o incremento deve ser entregue, cortado ou adiado.
8. **DEVE** definir critério de saída verificável para cada marco, em termos de evidência (medição, demonstração, teste), não de atividade concluída. Porque: marco por atividade ("módulo pronto") permite declarar sucesso sem prova de que o resultado foi atingido.
9. **DEVE** incluir no roadmap, como itens de primeira classe, a evolução arquitetural e os requisitos não funcionais, cada um com resultado de negócio, cenário mensurável ([cenários de atributos de qualidade](./03-cenarios-de-atributos-de-qualidade.md)) e posição por risco ou dependência. Porque: trabalho que não "entrega funcionalidade" some quando disputa capacidade com funcionalidade, e o sistema perde a capacidade de absorver os incrementos seguintes.
10. **DEVE** justificar trabalho técnico com a mesma régua usada para funcionalidades: quantos usuários afeta, que risco de continuidade elimina, que limite de capacidade remove, que prazo externo (fim de suporte, conformidade) impõe. Porque: "dívida técnica" sem impacto declarado perde sempre a disputa de priorização.
11. **DEVE** tratar datas como exceção explícita: data aparece só onde há restrição real e externa (obrigação legal, evento, dependência contratual), marcada como compromisso de alta integridade com risco declarado. Porque: data em item incerto vira promessa, gera estimativa inflada e perda de confiança quando o prazo escorrega.
12. **DEVE** apresentar previsões como faixas e bandas, não como ponto: "entrará" (cabe mesmo no cenário lento), "pode entrar" (cabe no cenário rápido) e "fora do plano" (não cabe). Previsão não é compromisso. A aritmética da faixa está em [estimativa](./17-estimativa.md). Porque: ponto único esconde a variação e leva o lado rápido a ser lido como garantia.
13. **DEVE** incluir folga explícita para trabalho desconhecido (descobertas, integração, retrabalho por feedback) em qualquer previsão de escopo fixo ou de data fixa. Porque: sem ela, a previsão parece mais segura do que é.
14. **DEVE** replanejar por gatilho de evidência e em cadência fixa, atualizando previsão a cada ciclo curto e roadmap quando o conhecimento muda (ver Decisões). Porque: defender previsão desatualizada é o modo mais comum de o plano perder aderência à realidade.
15. **DEVE** manter incrementos pequenos o bastante para limitar a perda se um falhar por completo; quanto mais incerto o passo, menor ele deve ser. Como ordem de grandeza de referência, passos de poucos por cento do orçamento e do prazo totais. Porque: passo grande esconde falha até tarde demais para recuperar.
16. **DEVERIA** ordenar também por viabilidade de corte: o que é mais valioso vem antes, para que o fim do roadmap seja o que se aceita perder em caso de aperto. Porque: dá previsibilidade de resultado mesmo com prazo ou orçamento variável.
17. **DEVERIA** prender prazo e capacidade e deixar o escopo variar dentro de cada release, com o escopo mínimo valioso protegido e o restante cortável. Porque: fixar escopo, prazo e custo ao mesmo tempo elimina a única variável de ajuste.
18. **DEVERIA** pôr o trabalho de análise e projeto uma iteração adiante da construção do mesmo incremento. Porque: mantém o horizonte próximo pronto sem antecipar detalhe do distante.
19. **DEVERIA** ligar o roadmap técnico ao de produto por itens compartilhados e revisá-los juntos, com engenharia participando desde o rascunho. Porque: roadmap técnico criado em isolamento gera expectativas irreais e perde janelas de oportunidade.
20. **DEVERIA** verificar, ao revisar, quantos itens do roadmap anterior atingiram o resultado que justificava sua inclusão. Porque: mede se o roadmap está orientado a resultado ou a entrega.
21. **EVITAR** roadmap como lista datada de funcionalidades entregue a stakeholders como compromisso. Porque: é o antipadrão central; transforma planejamento em negociação de prazos.
22. **EVITAR** liberação única no final (big bang) e fases por camada ("fase 1: dados, fase 2: serviços, fase 3: interface"). Porque: nada é utilizável nem testável de ponta a ponta até o fim, o feedback chega tarde e os riscos de integração concentram-se no último momento.
23. **EVITAR** marcar tudo como obrigatório. Porque: sem itens cortáveis não há troca possível e a previsão de bandas perde sentido.
24. **EVITAR** misturar no mesmo incremento itens sem relação só porque são fáceis. Porque: acrescenta risco de prazo por valor pequeno.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há incerteza grande sobre o que o usuário quer ou sobre viabilidade | Prefira ciclos iterativos curtos sobre uma fatia ponta a ponta, com hipótese e critério de aprendizado por ciclo | Se o problema é bem conhecido e estável, priorize incrementos que entreguem capacidades completas, com iteração menor |
| O horizonte é distante (além do próximo trimestre) | Descreva em nível de problema e resultado, sem solução nem data | Se está em Agora, detalhe em tarefas verificáveis e critérios de aceite ([critérios de aceite e BDD](./14-criterios-de-aceite-e-bdd.md)) |
| Existe restrição externa de data (lei, evento, contrato) | Registre como compromisso explícito, com risco declarado, e planeje por bandas de escopo dentro dela | Sem restrição, publique o roadmap por horizontes, sem datas |
| Escopo desejado não cabe na data fixa | Remova itens de menor valor, divida itens grandes para antecipar a parte mais valiosa, simplifique mantendo o resultado, antecipe o incerto para aprender mais cedo, só então renegocie data | Não adicione capacidade sem considerar que o efeito é tardio e parcial |
| O escopo é fixo e a data é a incógnita | Entregue faixa de datas calculada por faixa de vazão e fração de escopo já visível | Se escopo e data são ambos fixos, a pergunta passa a ser "é viável e com que risco?"; trate como risco ([riscos](./05-riscos-premissas-e-incertezas.md)) |
| Item depende de premissa não verificada | Antecipe o item ou crie incremento exploratório que a teste (spike, prova de conceito) | Se a premissa é barata de reverter, deixe-a em Próximo e registre-a como premissa |
| Requisito não funcional exige mudança estrutural (capacidade, disponibilidade, segurança) | Coloque o ganho estrutural antes do primeiro incremento que o exige, com cenário mensurável como critério de saída | Se o requisito é só ajuste de parâmetro, inclua no incremento que o toca |
| Trabalho técnico disputa capacidade com funcionalidade | Reserve fatia fixa de capacidade por ciclo para evolução da base, e leve itens grandes ao roadmap com justificativa de resultado | Não deixe como "se sobrar tempo"; some na primeira pressão de prazo |
| Algo muda o que se sabe (hipótese refutada, risco materializado, mudança de mercado ou de restrição) | Replaneje o horizonte afetado e registre a decisão e o motivo ([decisões](../decisoes-e-documentacao/)) | Se nada mudou, mantenha o roadmap e atualize apenas as previsões de ciclo |
| Há dependência entre times ou componentes | Planeje para maximizar concorrência e remova bloqueios em fila; sincronize dependências na cadência do plano | Se a dependência é de interface, defina contrato cedo ([apis e contratos](../apis-e-contratos/)) |
| Precisa decidir como liberar o incremento ao usuário (flags, canário, janelas) | Trate como assunto de entrega, não de roadmap: [entrega contínua](../entrega-continua/) | Roadmap só diz que o incremento existe e qual critério o aprova |
| O incremento é migrar legado | Use as técnicas de migração incremental de [integração e legado](../integracao-e-legado/) | O roadmap apenas ordena as etapas de migração por risco e valor |
| Processo de equipe (ciclos, cerimônias) precisa ser definido | Defina em [produto, UX e processo](../produto-ux-e-processo/) | O roadmap independe da cadência interna de execução |

> Nota (posição minoritária 1): alguns autores definem "incremental" como construir peças finalizadas que só têm valor quando o conjunto fica completo, e usam a palavra para criticar essa prática. A definição dominante, adotada aqui, é a de versões sucessivas utilizáveis; a prática criticada corresponde a incremento por camada ou por peça isolada.

> Nota (posição minoritária 2): há quem proponha abolir o roadmap e conduzir o produto por visão e objetivos mensuráveis por time, com compromissos de data só em casos excepcionais, porque roadmap tende a virar lista de promessas. A posição dominante mantém o roadmap, mas por resultados, em horizontes e sem datas por padrão, o que preserva a coordenação entre times e a comunicação com stakeholders.

> Nota (limite): os horizontes e as proporções citadas (fatia final de cerca de um terço reservada a imprevistos, passos de poucos por cento do total, horizonte de 6 a 12 meses) são referências de prática, não regras exatas; calibre com a velocidade de mudança do mercado e do sistema.

## Checklist

**Ao planejar**

- [ ] Cada item de nível alto do roadmap tem problema ou resultado mensurável, e não só nome de funcionalidade.
- [ ] Existe primeira fatia ponta a ponta definida, com os componentes principais conectados e critério de aceite.
- [ ] Incrementos são verticais; nenhum é "camada pronta".
- [ ] A ordem de cada incremento declara o critério que a decidiu (valor, risco, dependência ou restrição externa).
- [ ] Riscos e premissas de maior impacto ([riscos e premissas](./05-riscos-premissas-e-incertezas.md)) têm incremento ou investigação nos primeiros horizontes.
- [ ] Requisitos não funcionais críticos têm cenário mensurável e estão em algum horizonte, com resultado de negócio declarado.
- [ ] Trabalho de arquitetura e dívida aparece com impacto e justificativa na mesma régua das funcionalidades.
- [ ] Cada marco tem critério de saída verificável e decisão associada (continuar, ajustar, parar).
- [ ] Há iteração planejada para as capacidades de maior incerteza.
- [ ] Horizonte Agora está detalhado; Próximo está em alto nível; Depois está em problemas.
- [ ] Datas aparecem só onde há restrição real, marcadas como compromisso com risco declarado.
- [ ] Previsões de release estão em bandas e incluem folga para trabalho desconhecido.
- [ ] Cadência de revisão do roadmap e gatilhos de replanejamento estão definidos.
- [ ] Roadmap técnico e de produto compartilham itens e foram escritos juntos.

**Ao revisar**

- [ ] O que foi entregue no período atingiu o resultado que o justificava? Quantos itens não atingiram e por quê?
- [ ] A ordem real seguiu a ordem planejada? Se não, qual evidência motivou a mudança e ela foi registrada?
- [ ] Algum item "pronto" depende de camada ou componente ainda não entregue?
- [ ] O horizonte Próximo ganhou detalhe proporcional à sua proximidade?
- [ ] Previsões atualizadas ao fim do último ciclo; a faixa diverge do plano anterior e a divergência foi comunicada?
- [ ] Trabalho técnico entregue removeu a restrição que o justificava (capacidade, risco, custo)?
- [ ] Há itens marcados como obrigatórios que, olhados de novo, são cortáveis?
- [ ] Há data atribuída a item sem restrição externa real?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Roadmap é uma linha do tempo com datas por funcionalidade, distribuída como compromisso | Reescrever por resultados e horizontes; manter data só para restrição externa, como compromisso explícito |
| Plano com fases "banco", "serviços", "interface", "integração" | Refatiar em incrementos verticais; a primeira fatia atravessa todas as camadas |
| Entrega única no fim, com testes e integração concentrados na última fase (big bang) | Introduzir incrementos utilizáveis e integração contínua do fim a fim desde o primeiro ciclo |
| Sucesso medido por funcionalidades entregues, nunca por resultado | Associar cada item a resultado mensurável e revisar o anterior pelo resultado |
| Todos os itens marcados como prioridade máxima ou obrigatórios | Forçar ordem total e bandas: "entra", "pode entrar", "fora" |
| Previsão de ponto único, nunca atualizada | Previsão em faixa, com folga para desconhecido, atualizada a cada ciclo |
| Datas empurradas repetidamente; estimativas infladas para "garantir" | Remover data do item incerto; usar bandas; separar previsão de compromisso |
| Evolução arquitetural e requisitos não funcionais ausentes do roadmap ("se sobrar tempo") | Incluí-los como itens com cenário, resultado de negócio e posição por risco |
| Itens técnicos descritos como "dívida técnica" e sempre derrotados na priorização | Reescrever em termos de risco de continuidade, limite de capacidade, custo ou prazo externo, com dado de apoio |
| Primeira versão tratada como final; ninguém planeja revisão | Reservar capacidade de iteração e marcar as capacidades onde a primeira versão é hipótese |
| Incremento só "demonstrável", nunca utilizável pelo usuário | Redefinir pronto como utilizável e com critério de aceite; separar "demonstrável" de "liberável" |
| Roadmap técnico em arquivo separado, sem relação com os itens de produto | Fundir em visão única ou ligar item a item às metas de produto |
| Um item no horizonte Agora depende de algo do Próximo ainda inacabado (bloqueio em fila) | Reordenar por dependência ou dividir o item para remover a espera |
| Plano de longo prazo detalhado (tarefas, responsáveis) para meses à frente | Voltar ao nível de problema e detalhar ao se aproximar (onda seguinte) |
| Replanejamento só quando o plano já falhou publicamente | Definir gatilhos e cadência; revisar quando a evidência mudar, não quando o prazo vencer |
| Marco "concluído" com base em atividade (módulo escrito), sem evidência de resultado | Reescrever o critério de saída em evidência verificável |
| Incremento recheado de itens sem relação, só porque eram fáceis | Remover do incremento; cada item deve servir ao propósito declarado dele |

## Exemplo agnóstico

Roadmap de um sistema de pedidos, por resultados e horizontes. Pseudocódigo declarativo; os campos são ilustrativos.

```
roadmap "sistema-de-pedidos":
  objetivos:
    O1: "cliente conclui um pedido sem ajuda de atendente" (meta: 70% de conclusão sem contato)
    O2: "sistema sustenta pico de 5x o volume atual sem degradar" (meta: p95 de latência <= 800 ms)

  horizonte AGORA (detalhado, em andamento):
    incremento I1 "fatia ponta a ponta"
      proposito: provar o caminho completo com o mínimo de cada componente
      escopo_vertical: [criar pedido, pagar, confirmar] via interface -> serviço -> dados -> integração de pagamento
      riscos_atacados: [R2 "integração de pagamento aceita o nosso fluxo"]
      beneficio_negocio: "primeira receita real, com volume controlado"
      beneficio_usuario: "compra mínima funcional"
      criterio_de_saida:
        - 20 pedidos reais concluídos em ambiente de produção
        - rollback de pagamento verificado em teste
        - CEN-01 aprovado (carga base, p95 <= 800 ms)
      iteracao_planejada: "revisar fluxo de pagamento após primeiros 20 pedidos"

  horizonte PROXIMO (alto nível, pode mudar com o que I1 revelar):
    incremento I2 "meio de pagamento adicional e cancelamento"
      depende_de: [I1]
      resultado_alvo: "O1"
    incremento T1 "separação de leitura e escrita do catálogo"
      tipo: arquitetura
      justificativa: "O2 exige 5x; entra em AGORA se o teste de carga de I1 mostrar saturação abaixo de 5x"
      cenario_mensuravel: CEN-02 (carga 5x, p95 <= 800 ms)
      depende_de: [resultado do teste de carga de I1]

  horizonte DEPOIS (problemas, sem solução nem data):
    - "cliente não sabe o status do pedido depois de pago"
    - "operação não consegue corrigir pedido sem acesso direto ao banco"

  datas:
    - "obrigação fiscal do módulo de nota entra em vigor em <data externa>"  # compromisso explícito, risco: ALTO

release_plan I1, I2 e T1 (data alvo D):
  vazão_ciclo: 8 a 12 pontos      # faixa, não média
  ciclos_ate_D: 6
  folga_desconhecido: 20% do total conhecido
  entra:        itens, na ordem, cujo total acumulado * 1,2 <= 8*6 = 48     # até 40 pontos conhecidos
  pode_entrar:  os seguintes, com total acumulado * 1,2 <= 12*6 = 72        # de 40 a 60 pontos conhecidos
  fora_do_plano: o restante

gatilhos_de_replanejamento:
  - teste de carga de I1 reprova CEN-01 ou CEN-02
  - hipótese de O1 refutada por medição em 4 semanas
  - premissa R2 muda (fornecedor altera regra)
  cadência: previsão a cada ciclo; roadmap a cada marco ou gatilho
```

Leitura: I1 é fatia vertical, de risco e arquitetura significativa; T1 é item técnico com cenário e justificativa mensurável, posicionado por dependência de evidência; datas aparecem só onde há restrição externa; Depois traz problemas, não soluções.

## Referências

**Livros**

- Patton, J. *User Story Mapping* — material de curso do próprio autor ("Building Better Products Using User Story Mapping") — https://courses.cs.northwestern.edu/394/slides/spr12/Patton%20Building%20Better%20Products%20Using.pdf — embasa: fatiar releases em fatias valiosas, roadmap com propósito e benefício por release, fixar tempo e custo e variar escopo, diferença entre incrementar e iterar, abertura/meio/fim e tempo reservado ao final, cortar a cauda de valor modesto.
- Cohn, M. *Agile Estimating and Planning*, cap. 13 "Release Planning Essentials" — páginas do autor sobre planejamento de data fixa e de escopo fixo (não é o texto do capítulo) — https://www.mountaingoatsoftware.com/agile/agile-planning-and-forecasting/fixed-date-planning e https://www.mountaingoatsoftware.com/agile/agile-planning-and-forecasting/fixed-scope-planning — embasa: previsão em faixas, bandas entra/pode entrar/fora, folga para trabalho desconhecido, previsão não é compromisso, atualização a cada ciclo.
- Gilb, T. *Principles of Software Engineering Management* (1988), capítulos sobre entrega evolutiva — (não aberto: citado por conhecimento consolidado); a regra de passos pequenos, ordenação por valor e risco e entrega frequente a stakeholders está confirmada pelo artigo do próprio autor e pelo histórico de Larman e Basili listados abaixo.
- Lombardo, C. T.; McCarthy, B.; Ryan, E.; Connors, M. *Product Roadmaps Relaunched*, caps. 2 e 5 (componentes do roadmap, temas e resultados) — (não aberto: citado por conhecimento consolidado); a regra de roadmap por resultados e temas ligados a objetivos está confirmada por Bastow (ProdPad) e pelo guia de roadmaps por resultados listados abaixo.

**Artigos/papers**

- Larman, C.; Basili, V. R. "Iterative and Incremental Development: A Brief History", *IEEE Computer*, 36(6), 2003 — https://mosaicprojects.com.au/PDF-Gen/History_of_Iterative_and_Incremental_Development.pdf — embasa: ciclos de tempo fixo de semanas, risco avaliado a cada iteração e atenção cedo a risco e arquitetura central, requisitos que só se fecham na última etapa de construção, incrementos pequenos em projetos grandes com requisitos mutáveis.
- Gilb, T. "Decomposition of Software Development Projects: How to Design Small Incremental Steps" — https://www.methodsandtools.com/archive/decomp.html — embasa: passos limitados a poucos por cento do orçamento e do prazo, ordenação por benefício/custo, divisão por valor e por risco, andaimes temporários, entrega a stakeholders reais, resultados mensuráveis.
- Hartshorne, B. "Getting Tech Debt onto the Product Roadmap", InfoQ — https://www.infoq.com/articles/getting-tech-debt-on-roadmap — embasa: justificar trabalho técnico com a mesma régua das funcionalidades, reenquadrar em problema de negócio, usar dados (objetivos de nível de serviço, incidentes), fechar o ciclo mostrando a restrição removida.
- "Lean Enterprise", InfoQ (artigo sobre o livro de Humble, Molesky e O'Reilly) — https://www.infoq.com/articles/lean-enterprise — embasa: resultados mensuráveis em vários horizontes, apostas menores com decisões de financiamento mais frequentes, crítica a planos anuais de longo alcance, resultados em vez de saída.

**Blogs**

- Bastow, J. "Now-Next-Later roadmap", ProdPad — https://www.prodpad.com/blog/invented-now-next-later-roadmap/ — embasa: colunas agora/próximo/depois, certeza distribuída no tempo, roadmap sem datas por padrão com prazos só onde são sensíveis ao tempo, priorizar problemas, ligar iniciativa a objetivo, definir o que cada horizonte significa.
- Cagan, M. "The Alternative to Roadmaps", SVPG — https://www.svpg.com/the-alternative-to-roadmaps/ — embasa: itens de roadmap viram promessas implícitas, compromissos de alta integridade só quando necessários, medir resultado e não saída, revisar o roadmap do ano anterior; é também a fonte da posição minoritária de abolir o roadmap.
- Adzic, G. "Waterfall trap", gojko.net — https://gojko.net/2007/12/04/waterfall-trap — embasa: confundir entrega incremental com desenvolvimento iterativo recria o problema do desenvolvimento em cascata, qualidade construída por ciclos, estratégias sob data fixa.
- Industrial Logic. "What's the best way to deliver and grow systems?" — https://industriallogic.com/blog/evolution-cupcakes-and-skeletons — embasa: pergunta da primeira versão ("o mínimo que afeta usuários ou nosso aprendizado"), cortes verticais em vez de camadas, equilibrar risco de mercado, de equipe e técnico mais valor para escolher o que evoluir.
- Damiani, E. "The 11 Secrets of Iterative and Incremental Product Development", Mozilla UX blog — https://blog.mozilla.org/ux/2019/05/the-11-secrets-of-iterative-and-incremental-product-development-a-lightining-talk/ — embasa: núcleo robusto primeiro e incrementos sobre ele, iterações curtas em tempo, trabalho e objetivo; fonte da definição divergente de "incremental" da nota minoritária.
- Patton, J., via InfoQ, "Iterating and Incrementing" — https://www.infoq.com/news/2008/01/iterating-and-incrementing — embasa: iteração precisa ser planejada, incremento permite liberar o que existe se o prazo estourar, iteração serve para achar a solução certa.

**Sites/guias de referência**

- Agile Alliance, Glossary: "Incremental Development" — https://www.agilealliance.org/glossary/incremental-development/ — embasa: incremento como versão utilizável com funcionalidade visível, vertical e não por camada técnica; incremental e iterativo não são idênticos.
- Wikipedia, "Iterative and incremental development" — https://en.wikipedia.org/wiki/Iterative_and_incremental_development — embasa: definições combinadas, lista de controle de tarefas revisada continuamente, fases de abertura, elaboração (arquitetura que ataca os maiores riscos e requisitos não funcionais), construção e transição, análise e projeto uma iteração à frente.
- Wikipedia, "Rolling-wave planning" — https://en.wikipedia.org/wiki/Rolling-wave_planning — embasa: planejamento em ondas, curto prazo sobre premissas de alto nível que se tornam mais detalhadas e confiáveis ao longo do projeto.
- IBM Rational, "Concept: Lifecycle Objectives Milestone" (cópia do ISCTE) — https://home.iscte-iul.pt/~hro/RUPSmallProjects/core.base_rup/guidances/concepts/lifecycle_objectives_9E53DCF8.html — embasa: marco como ponto de decisão (continuar ou abortar) com critérios de acordo sobre escopo e estimativas, requisitos certos, riscos identificados com mitigação, valores aproximados refinados nas fases seguintes.
- ProductPlan, "Outcome-Driven Roadmaps" — https://www.productplan.com/learn/outcome-driven-roadmaps/ — embasa: roadmap por resultados versus por funcionalidades, objetivo mais meta com prazo, solução em aberto, temas só úteis quando ligados a resultado mensurável.
- LeadDev, "How to craft a realistic technology roadmap" — https://leaddev.com/process/how-craft-realistic-technology-roadmap — embasa: roadmap técnico derivado das metas do de produto, roadmap versus plano técnico, bloqueio em fila e concorrência, revisão regular, dívida arquitetural, envolver engenharia cedo.
