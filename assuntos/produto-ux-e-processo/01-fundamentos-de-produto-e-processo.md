---
assunto: produto-ux-e-processo
topico: fundamentos-de-produto-e-processo
resumo: "Resultado versus entrega, os quatro riscos de produto, ciclo construir-medir-aprender, descoberta e entrega em paralelo e o papel da engenharia na descoberta."
quando_ler: "ao receber um pedido de funcionalidade para construir, ao decidir quanto investir antes de codificar, ou ao avaliar se um time opera como fábrica de funcionalidades"
relacionados: [produto-ux-e-processo/02-descoberta-continua-e-mapeamento-de-oportunidades, produto-ux-e-processo/07-prototipacao-e-validacao-de-hipoteses, produto-ux-e-processo/10-metricas-de-produto-e-arvore-de-metricas, produto-ux-e-processo/13-metas-e-alinhamento-por-resultados, produto-ux-e-processo/20-fundamentos-de-agilidade-e-pensamento-lean, produto-ux-e-processo/27-antipadroes-e-criterios-de-escolha-em-produto-e-processo, planejamento-e-requisitos, sociotecnico]
---
# Fundamentos de produto, UX e processo para quem projeta sistemas

## Conceitos

**Entrega (output)** é aquilo que o time produz: funcionalidade, release, página, integração. **Resultado (outcome)** é a mudança de comportamento de usuários ou clientes, e o efeito dela no negócio, que a entrega provoca. Entregar não garante resultado: uma funcionalidade pode ser construída no prazo, dentro do escopo e ainda assim ser ignorada. Quem projeta sistemas só controla diretamente a entrega; o valor só existe quando o resultado acontece. Por isso o que o time mede define o que o time otimiza.

**Armadilha da construção (build trap)**: organização que mede sucesso por volume e prazo de entregas passa a lançar funcionalidades para cumprir cronograma, sem verificar se atendem necessidades reais. O sintoma estrutural é o **time de funcionalidades (feature team)**: recebe do roadmap uma lista de funcionalidades com datas, é cobrado por entrega e não tem responsabilidade sobre valor. O contraponto é o **time de produto (product team)**: multifuncional (produto, design, engenharia), recebe problemas com resultados de negócio a atingir, tem liberdade para escolher a solução e é cobrado pelo resultado.

**Os quatro riscos de produto.** Toda ideia carrega quatro incertezas, e construir só resolve bem uma delas:

| Risco | Pergunta | Natureza da evidência |
|---|---|---|
| Valor | Clientes vão comprar e usuários vão escolher usar? | Comportamento observado, não opinião declarada |
| Usabilidade | Usuários conseguem descobrir como usar? | Observação de uso de protótipo ou produto |
| Viabilidade técnica | A engenharia consegue construir com o tempo, as habilidades e a tecnologia disponíveis? | Análise técnica, prova de conceito, medição |
| Viabilidade de negócio | A solução funciona para as demais áreas: vendas, financeiro, jurídico, parceiros, marca, custo de aquisição? | Validação com as áreas afetadas, modelo de custo e receita |

Responsabilidade típica: produto responde por valor e viabilidade de negócio; design por usabilidade; engenharia por viabilidade técnica. Responder não é decidir sozinho: as soluções são definidas em colaboração entre as três disciplinas.

**Ciclo construir-medir-aprender.** Laço de feedback: identificar o problema, construir a menor coisa que gere aprendizado, medir como usuários respondem, decidir entre perseverar, ajustar ou mudar de direção. A unidade de progresso é o **aprendizado validado** (evidência obtida por experimento), não a quantidade construída. Todo processo deve encurtar o tempo de uma volta do laço. Métricas só servem se acionáveis, isto é, se mostram causa e efeito e mudam uma decisão.

**Descoberta e entrega em trilhas paralelas.**

- **Descoberta**: trabalho de aprendizado rápido e validação. Confirma que usuários reais querem o resultado e encontra uma solução útil, usável e viável. Usa ciclos curtos (de horas a poucos dias) e duração irregular.
- **Entrega**: construção de software de qualidade de produção, com foco em previsibilidade e qualidade.
- São dois tipos de trabalho e de raciocínio, **não** duas equipes e **não** fases sequenciais. Descoberta não termina quando a entrega começa nem no lançamento: medir e aprender continuam em produção.
- Construir software de produção é a forma mais cara de testar uma ideia. Só se constrói quando formas mais baratas de aprender não bastam ou quando a confiança já é alta.
- Cada ciclo de descoberta parte de uma aposta (problema, solução proposta, métrica de sucesso), escolhe a suposição mais arriscada, testa com um experimento e termina em uma decisão: construir, descartar ou continuar aprendendo. Descoberta bem feita descarta boa parte das ideias.

**Engenharia na descoberta.** Engenheiros participam da descoberta como parceiros, não como executores de requisitos. Contribuem com o que só eles sabem: o que é barato ou caro, o que a tecnologia disponível torna possível e que ainda não foi imaginado, onde estão riscos de desempenho, integração e dados, e como transformar uma hipótese em protótipo ou experimento barato. Tratar descoberta como fase de cronograma que termina com a entrega de um protótipo não validado à engenharia gera ciclos longos de construção, vários releases e produto decepcionante.

## Regras

1. **DEVE** declarar, para cada iniciativa, o resultado esperado (mudança de comportamento mensurável) além da entrega. Porque: sem resultado declarado não há como saber se a entrega funcionou.
2. **DEVE** classificar uma iniciativa pelos quatro riscos antes de investir em construção e registrar qual é o mais incerto. Porque: construir elimina bem só o risco técnico; os outros três costumam ser descobertos tarde e caro.
3. **DEVE** atacar primeiro o risco mais alto e mais barato de testar, em geral valor e negócio. Porque: é o que mais frequentemente invalida a ideia inteira.
4. **DEVE** tratar uma funcionalidade pedida como hipótese: problema, solução proposta, métrica de sucesso. Porque: transforma opinião em algo testável e permite descartar.
5. **DEVE** incluir engenheiros na descoberta desde o início, com tempo reservado. Porque: informação técnica (custo, limite, alternativa) muda a decisão de produto e é barata quando chega cedo.
6. **DEVE** definir o menor experimento que reduz o risco (entrevista, protótipo, teste com dados reais, prova de conceito técnica) antes de construir versão de produção. Porque: produção é a forma mais cara de aprender.
7. **DEVE** definir a decisão antes do experimento (o que fará se der X, o que fará se der Y). Porque: sem critério prévio o aprendizado é racionalizado ou ignorado.
8. **DEVE** instrumentar o que for entregue para medir o resultado em produção. Porque: o aprendizado não termina no lançamento e sem medição o laço não fecha.
9. **DEVERIA** manter descoberta e entrega no mesmo time, com o mesmo backlog de prioridades, em ritmo contínuo. Porque: separar em times ou fases gera repasse de protótipo não validado e perda de contexto.
10. **DEVERIA** medir o time por resultados e acompanhar entregas apenas como indicador de fluxo. Porque: medir por entrega reproduz a armadilha da construção.
11. **DEVERIA** usar métricas acionáveis (mudam uma decisão, mostram causa e efeito) em vez de totais cumulativos. Porque: números que só crescem não dizem se houve aprendizado.
12. **EVITAR** receber roadmap de funcionalidades com datas como forma primária de pedido. Porque: fixa a solução e a data antes de saber se o problema existe.
13. **EVITAR** usar clientes reais como cobaias de software incompleto quando um protótipo ou teste barato responderia à pergunta. Porque: é caro, arriscado para a reputação e lento.
14. **EVITAR** tratar a descoberta como atividade exclusiva de produto e design. Porque: a equipe inteira responde pelo resultado e a engenharia detém informação decisiva.
15. **EVITAR** esperar descoberta "terminar" para a engenharia começar a trabalhar. Porque: a engenharia pode preparar infraestrutura, protótipos e provas de conceito em paralelo; o contrário gera ociosidade ou pressão por construir cedo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O pedido chega como funcionalidade com data | Reformule como problema e resultado esperado; liste os quatro riscos | Se já há problema, resultado e evidência de valor, siga para riscos de usabilidade e técnico |
| Risco de valor alto e sem evidência de comportamento | Teste de demanda ou protótipo com usuários antes de qualquer construção | Prossiga para usabilidade |
| Risco de usabilidade alto | Protótipo navegável testado com usuários | Prossiga para viabilidade |
| Risco técnico alto (desempenho, integração, tecnologia nova) | Prova de conceito técnica limitada no tempo, feita por engenheiros dentro da descoberta | Estime normalmente |
| Risco de negócio alto (jurídico, custo, parceiros, canal) | Valide com as áreas afetadas antes de construir | Registre a premissa e siga |
| Experimento barato responde à pergunta | Use-o e decida (construir, descartar, continuar) | Construa a menor versão de produção que gere aprendizado, instrumentada |
| Prazo externo inegociável (regulatório, contrato) | Trate a entrega como restrição e use a descoberta para decidir como cumprir com menor desperdício | Use a descoberta também para decidir se vale fazer |
| O time é cobrado por entrega e há pressão para "não ficar ocioso" | Explique a incerteza da descoberta, mostre aprendizado a cada ciclo curto e mantenha engenharia em protótipos e preparação | Se não houver espaço, registre o risco como dívida de produto |
| Time pequeno, poucos recursos | Mantenha as duas trilhas na mesma equipe e faça ciclos de descoberta de horas ou dias | Em time maior, mantenha a mesma equipe responsável pela descoberta e entrega do problema |

> Nota (posição minoritária): "descoberta" e "entrega" aparecem às vezes como etapas distintas de um funil (descobrir, definir, desenvolver, entregar) com portões entre elas. A posição dominante nas fontes é o laço contínuo e paralelo; o modelo por etapas só é defensável como visualização, nunca como transferência de responsabilidade entre equipes.

> Nota (posição minoritária): a divisão de responsabilidades (produto, design e engenharia por risco) é um padrão de referência, não regra. Em contextos sem papel de design dedicado, o risco de usabilidade deve ser atribuído explicitamente a alguém.

## Checklist

**Ao planejar**

- [ ] O resultado esperado está escrito como mudança de comportamento mensurável, separado da entrega?
- [ ] Os quatro riscos estão avaliados e o mais incerto está identificado?
- [ ] Existe um experimento mais barato que construir, com critério de decisão definido antes?
- [ ] Há engenheiro participando da definição do problema e da solução?
- [ ] A medição do resultado em produção está prevista (eventos, consulta, linha de base)?
- [ ] A iniciativa tem um dono de resultado, não só de entrega?

**Ao revisar**

- [ ] Houve decisão registrada ao fim do experimento (construir, descartar ou continuar)?
- [ ] Algo foi descartado ou mudou em função da descoberta? Se nada mudou nunca, a descoberta é teatro.
- [ ] O resultado em produção foi comparado com a expectativa?
- [ ] O time é avaliado por resultado, e não por quantidade de funcionalidades?
- [ ] A informação técnica (custo, limite, alternativa) chegou antes da decisão de escopo?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Time recebe roadmap com funcionalidades e datas, não problemas com metas | Reformular em problema e resultado; negociar solução e data a partir de evidência |
| Sucesso comemorado no lançamento e ninguém olha uso depois | Definir métrica de resultado e data de revisão antes de construir |
| Descoberta feita por produto e design e "entregue" à engenharia como especificação ou protótipo | Engenharia na descoberta desde o início; mesma equipe nas duas trilhas |
| Descoberta como fase com portão, sempre antes de qualquer código | Ciclos curtos e contínuos em paralelo à entrega |
| Toda ideia validada avança; nada é descartado | Critério de decisão antes do experimento; contar ideias descartadas |
| Prioridade definida pelo stakeholder que pediu e responsabilidade de valor atribuída a ele, não ao time | Responsabilidade de valor e viabilidade no time; stakeholders trazem problemas e contexto |
| Gestor de produto vira gerente de projeto; confusão com design e gestão de entrega | Reafirmar papéis por risco; tirar gestão de cronograma do dono de produto |
| Metas por resultado viram lista de funcionalidades disfarçada | Reescrever metas como mudança de comportamento mensurável |
| Engenheiros ociosos geram pressão para construir antes de saber o quê | Usar engenharia em protótipos, preparação de infraestrutura e provas de conceito |
| Lançar versão de produção só para "aprender com o cliente" | Prototipar e testar antes; produção só com confiança suficiente |
| Métricas de volume (releases, funcionalidades, pontos) como sucesso | Métricas acionáveis de resultado; volume só como fluxo |
| Time "missionário ou mercenário", baixa responsabilização | Dar autonomia sobre a solução em troca de responsabilidade pelo resultado |

## Exemplo agnóstico

Pedido recebido: "adicionar exportação de relatório em formato tabular para todos os clientes até o fim do trimestre".

Reformulação como hipótese de produto (pseudocódigo de registro de iniciativa):

```
iniciativa:
  problema: "analistas refazem manualmente consolidações semanais"
  resultado_esperado:
    metrica: horas_semanais_de_consolidacao_manual (pesquisa + proxy de uso)
    linha_de_base: medir antes
    meta: -50% em 8 semanas após lançamento
  riscos:
    valor:      {incerteza: alta,  teste: "entrevistar 8 analistas; protótipo de exportação"}
    usabilidade:{incerteza: media, teste: "5 usuários no protótipo, tarefa cronometrada"}
    tecnica:    {incerteza: alta,  teste: "engenharia: prova de conceito com volume real; medir tempo de geração"}
    negocio:    {incerteza: media, teste: "jurídico: dados pessoais no arquivo? plano contratado inclui?"}
  ciclo_atual:
    aposta: "analistas exportariam semanalmente se levasse < 30s"
    suposicao_mais_arriscada: "volume real cabe na geração síncrona"
    experimento: prova_de_conceito_tecnica (1 dia)
    decisao_se: {tempo < 30s: construir síncrono, tempo > 30s: avaliar geração assíncrona com notificação, inviavel: descartar}
  medicao_em_producao: [evento_exportacao_iniciada, evento_exportacao_concluida, tempo_geracao]
  decisao_registrada: <preencher ao fim do ciclo: construir | descartar | continuar>
```

Efeito: o engenheiro descobre na descoberta (não após construir) que a geração síncrona estoura o tempo limite com volume real, e a solução muda de formato antes de qualquer release.

## Referências

**Livros**

- Melissa Perri, *Escaping the Build Trap*, partes 1 a 5 (visão geral) — https://www.melissaperri.com/book — embasa: tese de resultado versus entrega e armadilha da construção (página oficial do livro; texto integral não aberto)
- Eric Ries, *The Lean Startup*, princípios (aprendizado validado, laço construir-medir-aprender, métricas acionáveis) — https://theleanstartup.com/principles — embasa: ciclo construir-medir-aprender e unidade de progresso (página oficial; texto integral não aberto)
- Marty Cagan, *Inspired* (capítulos sobre descoberta de produto e os quatro riscos) — (não aberto: citado por conhecimento consolidado) — embasa: papéis por risco e engenharia na descoberta; confirmado por artigos abertos do mesmo autor abaixo

**Artigos/papers**

- Marty Cagan, *The Four Big Risks* — https://www.svpg.com/four-big-risks/ — embasa: definição dos quatro riscos, responsáveis típicos e redução cedo
- Marty Cagan, *Product vs. Feature Teams* — https://www.svpg.com/product-vs-feature-teams/ — embasa: diferença entre time de produto e de funcionalidades, e sinais de feature team
- Jeff Patton, *Dual-Track Development* — https://www.jpattonassociates.com/dual-track-development/ — embasa: trilhas paralelas, o que não é dual-track, ciclos curtos de descoberta

**Blogs**

- Silicon Valley Product Group, *Product Discovery* — https://www.svpg.com/product-discovery/ — embasa: discovery versus delivery, papel da engenharia, riscos de tratar descoberta como fase

**Sites/guias de referência**

- https://www.svpg.com/ (artigos abertos acima) e https://theleanstartup.com/principles — embasa: vocabulário comum do assunto
