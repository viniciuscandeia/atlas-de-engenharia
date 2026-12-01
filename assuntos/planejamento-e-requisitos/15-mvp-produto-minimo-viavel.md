---
assunto: "planejamento-e-requisitos"
topico: "mvp-produto-minimo-viavel"
resumo: "MVP como experimento de aprendizado e instrumento de corte de escopo: hipótese mais arriscada, tipos de MVP, distinção entre MVP, protótipo, PoC, MMF e earliest testable/usable/lovable, critérios de corte e qualidade mínima inegociável."
quando_ler: "ao receber um pedido de \"primeira versão\" ou \"MVP\", ao definir o que entra e o que fica fora do primeiro release, ao notar que o escopo inicial é grande demais para validar algo, ou quando um MVP está prestes a virar produto sem replanejamento."
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/04-analise-de-trade-offs, planejamento-e-requisitos/05-riscos-premissas-e-incertezas, planejamento-e-requisitos/13-historias-de-usuario-e-fatiamento, planejamento-e-requisitos/14-criterios-de-aceite-e-bdd, planejamento-e-requisitos/16-arquitetura-minima-viavel, planejamento-e-requisitos/17-estimativa, planejamento-e-requisitos/18-priorizacao-de-escopo, planejamento-e-requisitos/19-roadmap-incremental, produto-ux-e-processo, seguranca-por-design, testes-e-qualidade, decisoes-e-documentacao]
---
# MVP: produto mínimo viável e definição de escopo mínimo

## Conceitos

**Problema que resolve.** Construir um produto completo antes de qualquer contato com usuários reais aposta tudo em premissas não verificadas sobre quem é o cliente, que problema ele tem e se pagará (ou usará) a solução. Se a premissa estiver errada, todo o esforço é perdido. O MVP existe para descobrir isso cedo e barato. É uma técnica de **redução de incerteza de produto**, não uma técnica de redução de tamanho de entrega por si só.

**Definição operacional adotada.** MVP é a versão de um produto (ou de um experimento que o substitui) que permite à equipe coletar a maior quantidade de aprendizado validado sobre os clientes com o menor esforço. O critério de sucesso é o que se aprendeu, não o que se entregou. Consequência direta: sem hipótese declarada e sem medição planejada, o que existe não é um MVP, é uma primeira versão pequena.

**Ciclo construir-medir-aprender.** O MVP é o passo "construir" de um ciclo de três etapas:

1. *Construir* o mínimo necessário para testar uma hipótese.
2. *Medir* o comportamento observável de pessoas reais (cadastro, uso, pagamento, retorno), não opiniões declaradas.
3. *Aprender* e decidir: **perseverar** (a hipótese se sustenta), **pivotar** (mudar uma hipótese central do produto, da estratégia ou do canal) ou **abandonar**.

O ciclo deve ser o mais curto possível; todo processo que acelera o ciclo ajuda, todo processo que o alonga atrapalha.

**Hipótese de salto de fé.** Toda ideia de produto repousa em poucas premissas das quais o resto depende. Costumam cair em três famílias:

- *Desejabilidade*: o problema existe, é relevante e o público-alvo se importa o bastante para mudar de comportamento.
- *Viabilidade (de negócio)*: o público pagará, ou gerará valor, a um custo que sustenta o negócio; o canal de aquisição funciona.
- *Exequibilidade (técnica)*: é possível construir a solução com o custo, a latência e a qualidade exigidos.

A **hipótese mais arriscada** é a de maior impacto e menor evidência: se for falsa, as demais não importam. O MVP é desenhado para testar *essa* primeiro. Ver o tratamento geral de premissas e risco em [05-riscos-premissas-e-incertezas](./05-riscos-premissas-e-incertezas.md); aqui a mesma lógica é aplicada ao escopo de produto.

**Tipos de MVP.** Todos testam comportamento real com o mínimo de construção. Escolha pelo tipo de hipótese e pelo custo de construir:

| Tipo | O que é | Hipótese típica que testa |
|---|---|---|
| Página de apresentação (landing page) | Descrição da proposta de valor com chamada para ação (cadastro, lista de espera, pré-venda). Nada é construído por trás. | Há demanda e a mensagem de valor é compreendida. |
| Fake door (porta falsa) | Elemento de interface ou anúncio que oferece uma funcionalidade ainda inexistente e mede quantos tentam usá-lo. | Há interesse em uma funcionalidade específica antes de construí-la. |
| Vídeo de demonstração | Gravação que mostra o produto em uso, quando o software real é caro ou difícil de exibir. Mede cadastros após a exibição. | Pessoas adotariam uma experiência muito melhor que a atual, mesmo sem saber que têm o problema. |
| Concierge | O serviço é entregue **manualmente** a poucos clientes, que sabem que há uma pessoa por trás. Cada passo manual revela o que precisa ser automatizado. | O valor entregue resolve o problema; quais são o fluxo e as regras reais. |
| Mágico de Oz (Wizard of Oz) | A interface parece um produto automatizado, mas as operações são feitas manualmente nos bastidores, **sem o usuário saber**. | Os usuários adotam a experiência automatizada; o valor depende da automação ou só do resultado? |
| Funcionalidade única (single-feature) | Produto real, completo e funcional, mas restrito a uma só funcionalidade (ou a um só fluxo de ponta a ponta) para um só público. | O fluxo central entrega valor repetível e há retenção. |
| Fatia vertical em produção (release mínimo utilizável) | Menor release que atravessa todas as camadas e é usado por clientes reais; escopo derivado de um mapa de histórias. | Os resultados desejados são alcançados por usuários reais com o produto real. |

**Distinções que evitam confusão.**

| Termo | Finalidade | Público | Descartável? |
|---|---|---|---|
| **MVP** | Aprender sobre clientes e mercado (testa hipótese de negócio/valor). | Clientes reais, em geral early adopters. | Parte pode ser; o aprendizado não. |
| **Protótipo** | Explorar, demonstrar ou refinar um desenho (interface, interação, fluxo). | Interno ou usuários em teste moderado; pode não ter comportamento real. | Normalmente sim. |
| **Prova de conceito (PoC) / spike** | Verificar se algo é **tecnicamente** possível (exequibilidade). | Time de engenharia. | Normalmente sim. |
| **MMF (minimum marketable feature)** | Menor conjunto de funcionalidades que entrega valor identificável ao cliente e pode ser vendido/lançado; tem retorno próprio. Foco em **ganhar**. | Mercado. | Não. |
| **MMP (minimum marketable product)** | Menor produto que pode ser colocado no mercado com valor suficiente para vender; composto de um ou mais MMFs. | Mercado. | Não. |
| **Earliest testable product** | Primeira versão com a qual clientes conseguem *fazer* algo, voltada a aprender. | Poucos usuários. | Pode ser. |
| **Earliest usable product** | Primeira versão que early adopters usam de boa vontade, ainda sem polimento. | Early adopters. | Não. |
| **Earliest lovable product** | Primeira versão que clientes amam, recomendam e pagam. | Mercado amplo. | Não. |

Regra de leitura: MVP responde "devemos construir isto, e para quem?"; PoC responde "conseguimos construir isto?"; protótipo responde "como isto deve parecer/funcionar?"; MMF/MMP respondem "o que é o mínimo que já vale vender?". Misturar as perguntas é a origem da maior parte dos MVPs mal definidos.

**Metáfora de evolução (skateboard).** Entregar peças parciais de um produto final (um pneu, depois outro) não gera valor utilizável nem aprendizado. Entregar em cada passo algo que atende à necessidade de fundo (ir do ponto A ao ponto B), de forma cada vez melhor (patinete, bicicleta, moto, carro), gera feedback a cada passo. O "skateboard" é a menor coisa que se pode pôr nas mãos de usuários reais para obter feedback. A metáfora serve para a postura (pensar grande, entregar pequeno e funcional), não como plano literal.

**Termo "viável".** "Mínimo" sugere "o mais cru possível" e "viável" significa coisas diferentes para pessoas diferentes. Daí a recomendação de nomear explicitamente o que está sendo entregue (testável, utilizável ou amável) em vez de usar a sigla como rótulo vago. Dentro do MVP, "viável" tem sentido preciso: qualidade suficiente para que a medição seja confiável (ver a regra 7).

## Regras

1. **DEVE** declarar a hipótese que o MVP testa, em forma falseável, antes de decidir qualquer escopo. Porque: sem hipótese não há aprendizado a medir e o MVP degenera em release pequeno sem critério de parada.
2. **DEVE** definir, antes de construir, o critério de sucesso e de fracasso em números observáveis (ex.: "X% dos visitantes se cadastram", "Y clientes usam o fluxo duas vezes em 14 dias") e o que será feito em cada resultado. Porque: critério definido depois da medição é racionalização.
3. **DEVE** escolher a hipótese a testar pelo maior risco (alto impacto × baixa evidência), não pela mais fácil de testar nem pela mais interessante de construir. Porque: o aprendizado só começa de verdade quando se ataca o que mais ameaça o produto.
4. **DEVE** escolher o tipo de MVP mais barato que ainda testa a hipótese com comportamento real. Porque: o objetivo é aprendizado máximo com esforço mínimo; construir software quando uma página, um vídeo ou um processo manual bastam é desperdício.
5. **DEVE** medir comportamento (cadastro, uso, retenção, pagamento), não intenção declarada (pesquisas, "eu usaria"). Porque: o que as pessoas fazem é mais confiável do que o que dizem que fariam.
6. **DEVE** definir para quem o MVP é: um público-alvo específico, normalmente early adopters que sentem o problema com intensidade. Porque: um MVP para "todo mundo" não tem escopo coerente e produz sinal ambíguo.
7. **DEVE** manter, mesmo no MVP, a qualidade mínima necessária para que o resultado do teste seja confiável e para que ninguém seja prejudicado: segurança e privacidade dos dados do usuário, integridade dos dados e das operações financeiras, conformidade legal exigida no domínio, correção do fluxo central, e capacidade de observar o que o teste precisa medir. Porque: defeito de qualidade contamina a medição (o usuário rejeita o defeito, não a ideia) e certos danos (vazamento, perda de dinheiro, violação legal) são irreversíveis independentemente do estágio.
8. **DEVE** cortar escopo pelo critério "isto é necessário para testar a hipótese?"; o que não é necessário sai, mesmo que seja desejável. Porque: toda funcionalidade extra aumenta complexidade, custo de testes, tempo de chegada e tempo de adoção, sem aumentar o aprendizado.
9. **DEVE** registrar explicitamente o que ficou fora (lista de adiados, com motivo) e o que foi simplificado por atalho consciente. Porque: sem registro, atalho vira dívida invisível e o corte vira disputa recorrente. Ver [../decisoes-e-documentacao/](../decisoes-e-documentacao/).
10. **DEVE** planejar a decisão pós-MVP (perseverar, pivotar, abandonar) e reservar tempo para agir sobre o que for aprendido. Porque: MVP cujo resultado não muda nenhuma decisão foi custo sem retorno.
11. **DEVERIA** colocar o primeiro teste em contato com usuários reais no menor prazo viável, mesmo com um único usuário. Porque: até um usuário revela surpresas que análise prévia não prevê, e quanto mais tarde o contato, maior o custo de corrigir.
12. **DEVERIA** derivar o escopo do release mínimo de um mapa da jornada do usuário (backbone + fatias horizontais), priorizando resultados desejados em vez de funcionalidades. Porque: fatiar por resultado mantém cada release utilizável de ponta a ponta. Ver [13-historias-de-usuario-e-fatiamento](./13-historias-de-usuario-e-fatiamento.md).
13. **DEVERIA** calibrar a escolha do MVP pelo contexto e por julgamento, não por fórmula; um MVP de seis meses pode ser grande avanço sobre anos de desenvolvimento sem contato, e ainda assim ser maior que o necessário. Porque: não existe tamanho universal; revisar a hipótese e o tipo de teste antes de construir quase sempre revela uma versão mais barata.
14. **DEVERIA** dar nome claro ao que se entrega (testável, utilizável, amável, ou MMF/MMP) em vez de "MVP". Porque: o rótulo vago dá a cada interessado uma expectativa diferente de qualidade e escopo.
15. **DEVERIA** deixar as decisões estruturais de maior custo de reversão registradas como risco, mesmo que o MVP use solução simples agora. Porque: o MVP que dá certo vira produto, e arquitetura que não admite evolução obriga reescrita. Detalhes em [16-arquitetura-minima-viavel](./16-arquitetura-minima-viavel.md).
16. **EVITAR** construir um MVP "grande": se o escopo exige muitos meses e muitas funcionalidades antes do primeiro contato com o mercado, é entrega em big bang com outro nome. Porque: reproduz o risco que o MVP deveria eliminar.
17. **EVITAR** tratar o MVP como "versão ruim de propósito" ou como desculpa para entregar baixa qualidade. Porque: "viável" exige qualidade suficiente para medir demanda de forma confiável; produto inutilizável não mede demanda, mede frustração.
18. **EVITAR** transformar o MVP em produto sem replanejamento (revisão de arquitetura, de qualidade, de requisitos não funcionais, de estimativa). Porque: atalhos aceitáveis para um teste com poucos usuários não sustentam operação em escala. Ver [19-roadmap-incremental](./19-roadmap-incremental.md).
19. **EVITAR** usar MVP quando o problema é bem conhecido, a solução é clara e o objetivo é apenas construí-la. Porque: o MVP acrescenta o custo de aprender deliberadamente do primeiro release (conversas, medição); se não há o que aprender, esse custo é sobrecarga.
20. **EVITAR** ignorar o feedback obtido ou deixar de agir sobre ele. Porque: é a falha mais comum depois de construir: coletar sinal e seguir o plano original.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A hipótese mais arriscada é "há demanda?" | Teste de demanda sem produto: página de apresentação, fake door, vídeo ou pré-venda. | Se o risco é de valor entregue, use concierge ou mágico de Oz. |
| O risco é "o serviço resolve o problema e como é o fluxo real?" | Concierge: entregue manualmente a poucos clientes e documente cada passo. | Se o fluxo já é conhecido, vá para funcionalidade única ou release mínimo. |
| O risco é "usuários aceitam a experiência automatizada?" e a automação é cara | Mágico de Oz: interface real, operação manual nos bastidores. | Se o usuário precisa saber que há uma pessoa (confiança, ética), use concierge declarado. |
| O risco é técnico ("é possível?") | PoC/spike descartável. Não chame de MVP. | Se o risco é de valor, um PoC não responde; volte à hipótese. |
| O risco é de desenho de interação | Protótipo de baixa fidelidade com usuários. | Se o risco é de adoção em comportamento real, protótipo não basta. |
| O fluxo central precisa de retenção para validar | Funcionalidade única real, para um público restrito, com medição de retorno. | Se não há retenção a medir, teste mais barato antes. |
| Já há evidência de demanda e o objetivo é entrar no mercado | Defina MMF/MMP: menor conjunto vendável, ordenado por retorno. | Se a demanda ainda é incerta, volte ao MVP de aprendizado. |
| Quer decidir se um item entra no MVP | Pergunte: "sem isto o teste da hipótese deixa de ser válido ou de ser seguro?" Se sim, entra. | Se não, vai para a lista de adiados, com motivo. |
| O MVP validou a hipótese | Replaneje: requisitos não funcionais, arquitetura, estimativa, roadmap. | Se invalidou, pivote ou abandone com a decisão registrada; não acrescente funcionalidades para "salvar". |
| Os interessados pedem "mais uma coisa só" no MVP | Exija ligação com a hipótese; senão, adie. | Se a ligação existe, troque por algo de mesmo esforço em vez de somar. |
| Domínio regulado, financeiro, de saúde ou com dados pessoais sensíveis | Reduza **público e volume**, não controles obrigatórios. | Se o controle não puder ser cumprido no mínimo, use concierge fechado ou piloto restrito. |

> Nota (posição minoritária): a definição original do termo, atribuída a Frank Robinson, parte de otimizar retorno sobre risco para o fornecedor e para o cliente, determinando o produto pelas funcionalidades ponderadas por receita dos clientes-alvo mais relevantes, e não pelo aprendizado. A posição dominante hoje, de Eric Ries, define MVP pelo aprendizado validado com menor esforço. Há ainda crítica ao próprio termo (Kniberg), que propõe os nomes testável/utilizável/amável porque "mínimo" e "viável" geram expectativas conflitantes. Este tópico adota a definição por aprendizado e recomenda nomear o estágio entregue.

> Nota (posição minoritária): o MMF/MMP foca em **ganhar** (retorno, ordem por ROI), enquanto o MVP foca em **aprender**. Algumas organizações usam as siglas como sinônimos; isso é prejudicial porque os critérios de corte divergem. O corte do MVP pergunta "o que testa a hipótese?"; o do MMF pergunta "o que já vale vender?".

## Checklist

**Ao planejar**

- [ ] Existe uma frase de hipótese falseável ("Acreditamos que <público> fará <comportamento> porque <motivo>")?
- [ ] A hipótese testada é a de maior risco (impacto × falta de evidência), com justificativa?
- [ ] O público-alvo do teste é específico e acessível (quem, quantos, como chegar)?
- [ ] O tipo de MVP é o mais barato que testa a hipótese com comportamento real?
- [ ] Critérios de sucesso e fracasso estão definidos em números, com prazo, antes de construir?
- [ ] A decisão para cada resultado (perseverar, pivotar, abandonar) está escrita?
- [ ] Todo item do escopo se liga à hipótese ou a um requisito de qualidade inegociável?
- [ ] A lista de adiados existe, com motivo e condição para reconsiderar?
- [ ] O que será medido e como a medição será coletada está planejado (sem isso, não há teste)?
- [ ] Os requisitos inegociáveis (segurança, privacidade, integridade, legalidade, correção do fluxo central) estão listados e estimados dentro do prazo do MVP?
- [ ] O nome do que se entrega (testável, utilizável, amável, MMF/MMP) está acordado com os interessados?
- [ ] Há data de primeiro contato com usuários reais, e ela é a menor possível?
- [ ] Os atalhos conscientes estão registrados como dívida, com quem decide quando pagá-los?

**Ao revisar**

- [ ] O escopo cresceu desde a definição inicial? Cada acréscimo tem ligação com a hipótese?
- [ ] O MVP pode ser reduzido a um tipo mais barato sem perder a validade do teste?
- [ ] A medição mostra comportamento ou apenas opinião?
- [ ] O resultado foi comparado com os critérios definidos antes, sem reinterpretação?
- [ ] Houve decisão registrada após o resultado, e foi cumprida?
- [ ] Antes de ampliar para produção, requisitos não funcionais, arquitetura e estimativa foram revistos?
- [ ] Atalhos do MVP que não devem ir para produção estão identificados e com plano de remoção?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "MVP" com lista de dezenas de funcionalidades e meses de prazo antes de qualquer usuário. | Reduzir à hipótese de maior risco; escolher tipo de MVP mais barato; marcar data de primeiro contato real. |
| Ninguém consegue dizer o que se espera aprender ou que número decidirá. | Escrever hipótese e critério de sucesso/fracasso antes de continuar. |
| MVP definido como "o que dá para fazer em N semanas". | Definir pela hipótese; o prazo passa a limitar o tipo de teste, não a substituir a pergunta. |
| Escopo definido por consenso de todos os interessados ("cada um pôs o que quis"). | Cortar pelo critério "testa a hipótese?"; o resto vai para a lista de adiados. |
| Entrega de peças parciais sem fluxo utilizável ponta a ponta (só backend, só tela, só cadastro). | Fatiar verticalmente: menor fluxo completo que o usuário consegue usar. |
| Primeira versão instável, lenta ou com dados corrompidos, justificada como "é só MVP". | Restaurar o mínimo de qualidade do fluxo central; defeito invalida a medição. |
| Dados pessoais ou financeiros sem proteção "porque são poucos usuários". | Controles de segurança e privacidade não são cortáveis; reduzir público e volume em vez disso. |
| Teste de demanda baseado em pesquisa de opinião ("você usaria?"). | Medir ação: cadastro, pré-compra, uso repetido. |
| Concierge ou mágico de Oz sem registro dos passos manuais. | Documentar cada passo manual: é a especificação da automação. |
| Resultado ruim, e o time responde acrescentando mais funcionalidades. | Voltar à hipótese; considerar pivô ou abandono em vez de ampliar escopo. |
| Resultado ignorado: o plano original segue como se o teste não tivesse existido. | Impor a decisão pós-MVP com dono e data; registrar a decisão. |
| MVP em produção sem revisão de arquitetura, capacidade e operação. | Replanejar antes de escalar: requisitos não funcionais, arquitetura, estimativa, roadmap. |
| "MVP" usado para PoC, protótipo e primeiro release indistintamente. | Nomear cada um pela pergunta que responde (possível? como parece? devemos construir? vale vender?). |
| Equipe constrói automação completa para testar um fluxo que poderia ser manual. | Trocar por concierge ou mágico de Oz; automatizar o que o teste confirmar. |
| Vieses do concierge: resultado explicado pelo carisma de quem atende. | Padronizar o roteiro e repetir com mais de uma pessoa antes de concluir. |
| Estimativa do MVP assume que não haverá retrabalho depois de feedback. | Reservar capacidade explícita para ajustes após o primeiro contato. Ver [17-estimativa](./17-estimativa.md). |

## Exemplo agnóstico

Cenário: serviço que gera automaticamente uma lista de compras a partir das preferências de cada cliente.

```text
# Cartão de hipótese (preencher antes de qualquer construção)
hipotese_id:        H1
publico_alvo:       famílias com 2+ pessoas que planejam refeições semanais (10 a 20 pessoas)
premissa_critica:   clientes pagam por receber plano semanal pronto, sem ferramenta própria
categoria_risco:    desejabilidade/viabilidade     # não exequibilidade: isso é problema de H3
evidencia_atual:    nenhuma comportamental         # só entrevistas informais
impacto_se_falsa:   alto (invalida o produto)
-> risco = impacto alto × evidência baixa → testar H1 primeiro

# Ranking de hipóteses
H1 pagam pelo plano pronto           impacto alto  evidência baixa   → TESTAR AGORA
H2 aceitam fornecer preferências     impacto médio evidência média   → testar junto no mesmo teste
H3 motor de otimização de preços     impacto médio evidência baixa   → PoC técnico separado (não é MVP)
H4 integração com varejistas         impacto baixo (por ora)         → adiado

# Escolha do tipo de MVP (o mais barato que testa H1)
tipo:               concierge
o_que_acontece:     uma pessoa monta cada lista manualmente, com planilha, e entrega por mensagem;
                    cliente sabe que há uma pessoa envolvida
escopo_dentro:      coletar preferências; montar lista semanal; entregar; cobrar
escopo_fora:        cadastro automático, aplicativo, otimização de preço, integrações,
                    painel, múltiplos varejistas       → LISTA DE ADIADOS (motivo: não testa H1)
qualidade_inegociavel:
  - dados pessoais dos clientes armazenados com acesso restrito e consentimento registrado
  - cobrança correta (sem cobrança dupla ou perda de valor)
  - entrega da lista no prazo prometido (é o fluxo central)
  - registro de cada passo manual executado (para especificar a futura automação)

# Critérios (definidos antes)
sucesso:    >= 6 de 15 clientes pagam a segunda semana
fracasso:   <= 2 de 15 pagam a segunda semana
ambiguo:    3 a 5 → estender a 4 semanas e revisar o roteiro (sem acrescentar escopo)

# Decisão pós-teste (escrita antes)
se sucesso:   iniciar automação pelo passo manual mais caro; replanejar requisitos não funcionais,
              arquitetura e estimativa; só então ampliar público
se fracasso:  entrevistar os que não pagaram; pivotar uma hipótese (público, preço ou canal)
              ou abandonar; registrar a decisão
prazo_total:  4 semanas; primeiro contato com clientes: semana 1

# Teste de pertencimento de cada item de escopo
para cada item do backlog:
    se item não testa H1 e não é qualidade inegociável:
        mover para ADIADOS com motivo e condição para reconsiderar
    senão:
        manter no MVP
```

## Referências

**Livros**

- Eric Ries, *The Lean Startup*, cap. 6 ("Test") e cap. 7 ("Measure") — https://theleanstartup.com/principles — embasa: ciclo construir-medir-aprender, aprendizado validado e pivô (princípios publicados pelo próprio autor; o texto do livro não foi aberto: citado por conhecimento consolidado, e a regra está confirmada pelas demais fontes abertas desta lista).
- Mark Denne e Jane Cleland-Huang, *Software by Numbers: Low-Risk, High-Return Development*, cap. sobre Minimum Marketable Features — http://accu.org/bookreviews/2004/roberts_275/ — embasa: definição de MMF como menor unidade que entrega retorno mensurável, ordenação por ROI e crítica de limitações do modelo (resenha técnica; texto do livro não aberto).
- Mark Denne e Jane Cleland-Huang, *Software by Numbers* (visão geral da metodologia de financiamento incremental) — https://www.leanessays.com/2004/02/incremental-funding.html — embasa: financiamento incremental, MMF com retorno próprio e uso do MMF para decidir o que e quando entregar.
- Jeff Patton, *User Story Mapping*, capítulos sobre MVP e fatias de release — (não aberto: citado por conhecimento consolidado) — embasa: derivar o release mínimo de um mapa de histórias por resultados desejados; regra confirmada também por Kniberg e pelas demais fontes abertas.

**Artigos/papers**

- Techcrunch, "Dropbox minimal viable product" (Eric Ries) — https://techcrunch.com/2011/10/19/dropbox-minimal-viable-product — embasa: MVP como vídeo de demonstração, teste de comportamento (cadastros) em vez de opinião, MVP como ferramenta de aprendizado e não como "menor produto possível".
- Eric Ries, "Minimum Viable Product: a guide" — https://www.startuplessonslearned.com/2009/08/minimum-viable-product-guide.html — embasa: definição de MVP por aprendizado validado, necessidade de julgamento contextual, custo do MVP (aprender deliberadamente) e uso de testes baratos (smoke tests).

**Blogs**

- Henrik Kniberg, "Making sense of MVP (Minimum Viable Product) – and why I prefer Earliest Testable/Usable/Lovable" — https://blog.crisp.se/2016/01/25/henrikkniberg/making-sense-of-mvp — embasa: confusão do termo, nomes testável/utilizável/amável, metáfora do skateboard, entrega pequena e incremental em vez de big bang.
- Ash Maurya (LEANSTACK), "How to identify your riskiest business model assumptions" — https://www.goodreads.com/author_blog_posts/6851051-how-to-identify-your-riskiest-business-model-assumptions?tab=book — embasa: testar primeiro a premissa de maior risco, e a crítica a escolher o risco por intuição ou lista padrão; (a página não define MVP).

**Sites/guias de referência**

- Agile Alliance, Glossário: Minimum Viable Product — https://www.agilealliance.org/glossary/mvp/ — embasa: definição de MVP por aprendizado, "viável" como qualidade suficiente para medir demanda, contraste com MMF/MMP (aprender × ganhar), armadilhas (MVP como só o menor conjunto de funcionalidades, baixa qualidade, não agir sobre o feedback).
- SyncDev, "Minimum Viable Product" — https://www.syncdev.com/minimum-viable-product/ — embasa: MVP centrado em público-alvo e no equilíbrio entre retorno e risco, funcionalidades essenciais apenas, complexidade e custo de QA que as extras acrescentam (a página não cita Robinson; a atribuição vem de fontes secundárias).
- The Lean Startup, Princípios — https://theleanstartup.com/principles — embasa: construir-medir-aprender, aprendizado validado, contabilidade de inovação e pivô.
- IONOS Digital Guide, "Minimum Viable Product" — https://www.ionos.com/digitalguide/startup/grow-your-business/minimum-viable-product-mvp/ — embasa: atribuição da cunhagem do termo a Frank Robinson e armadilhas comuns (construir tudo antes de testar, ignorar o feedback, entregar algo inutilizável, superprometer).
