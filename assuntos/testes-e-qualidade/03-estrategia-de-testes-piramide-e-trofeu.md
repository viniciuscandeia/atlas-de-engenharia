---
assunto: testes-e-qualidade
topico: estrategia-de-testes-piramide-e-trofeu
resumo: "Como distribuir o esforço de teste entre níveis (pirâmide, troféu, favo de mel, quadrantes), alocar por risco e arquitetura, sair de portfólios invertidos e escrever e revisar uma estratégia de testes com dados de defeitos escapados."
quando_ler: "ao definir ou revisar a estratégia de testes de um sistema novo ou existente, ao decidir quantos testes de cada nível escrever, ou ao diagnosticar uma suíte lenta, frágil ou que deixa defeitos escaparem"
relacionados: [testes-e-qualidade/01-fundamentos-de-testes-e-qualidade, testes-e-qualidade/02-niveis-e-escopos-de-teste, testes-e-qualidade/09-testes-de-integracao, testes-e-qualidade/10-testes-de-contrato, testes-e-qualidade/11-testes-ponta-a-ponta-e-de-aceitacao, testes-e-qualidade/17-cobertura-e-metricas-de-eficacia-de-testes, testes-e-qualidade/20-suite-de-testes-em-escala, testes-e-qualidade/23-testes-exploratorios-e-qualidade-manual, testes-e-qualidade/25-gestao-de-defeitos-e-testes-de-regressao, testes-e-qualidade/26-antipadroes-e-criterios-de-escolha-em-testes]
---
# Estratégia de testes: pirâmide, troféu e outras formas de portfólio

Este tópico trata da **distribuição** do esforço entre níveis de teste. A definição de cada nível está em [02 Níveis e escopos de teste](./02-niveis-e-escopos-de-teste.md). As etapas do pipeline de entrega pertencem a [entrega-continua](../entrega-continua/) e a definição de pronto a [produto-ux-e-processo](../produto-ux-e-processo/25-definicao-de-pronto-e-politicas-explicitas.md); aqui só se aponta para elas.

## Conceitos

**Portfólio de testes.** Conjunto de testes automáticos e manuais de um sistema, visto pela proporção entre níveis (granularidade e escopo). A "forma" é uma metáfora para essa proporção. Uma forma é uma **regra prática de alocação**, não uma fórmula nem uma meta numérica.

**Premissa central de todas as formas.** Cada teste tem um custo (escrita, execução, manutenção, diagnóstico de falha) e entrega confiança. O custo por teste cresce e a precisão do diagnóstico cai com o escopo do teste. A forma ideal é a que maximiza confiança por unidade de custo **dado o sistema real**. Trocar de forma é trocar de premissa sobre onde está o risco e onde está o custo.

**Pirâmide de automação.** Muitos testes pequenos e rápidos na base, menos testes de integração e de serviço no meio, pouquíssimos testes via interface no topo. Premissas que a sustentam:

- Testes de escopo pequeno são rápidos, determinísticos e apontam a causa da falha.
- Testes pela interface são lentos, caros de manter e mais sujeitos a não determinismo, o que corrói a confiança neles.
- A lógica de negócio pode ser isolada em unidades testáveis sem montar o sistema inteiro.
- Há uma camada intermediária (por serviço ou API, abaixo da interface) que dá boa parte do benefício do ponta a ponta sem a complexidade da interface.
- Exceção declarada pela própria origem do modelo: se testes de alto nível forem rápidos, confiáveis e baratos de alterar, os de baixo nível se tornam menos necessários.

**Casquinha de sorvete (antipadrão).** Pirâmide invertida: dominância de testes de interface lentos e frágeis, poucos testes de unidade, muito teste manual no topo. Resultado: feedback lento, suíte instável, diagnóstico caro.

**Ampulheta (antipadrão parcial).** Muitos testes de unidade, muitos testes ponta a ponta e quase nada no meio. Surge quando a camada de integração é difícil de montar. A falha costuma ser localizada só no nível mais alto, e o defeito de integração entre componentes escapa ou só aparece tarde. Em alguns contextos a ampulheta é tolerada como estado transitório (por exemplo, quando se exige cobertura ponta a ponta antes de uma etapa de qualidade manual), mas não deve ser alvo.

**Troféu.** Forma proposta para código de cliente rico em uma base de código única: camada base de análise estática (tipos, regras de estilo e erro), poucos testes de unidade, a maior camada de testes de integração (vários componentes juntos, fronteiras externas simuladas) e poucos testes ponta a ponta no topo. Premissas: a análise estática elimina uma classe inteira de erros a custo quase nulo; testes que se parecem com o uso real dão mais confiança; testes de unidade excessivamente isolados acoplam-se à implementação. O próprio autor restringe o escopo: pensado para uma base de código própria (monólito), não para serviços distribuídos sem adaptação.

**Favo de mel.** Forma proposta para microsserviços: a maior camada é de testes de integração do próprio serviço, exercitando-o pelas suas bordas (entradas e saídas explícitas, dependências reais ou próximas das reais); poucos testes de "detalhe de implementação" para lógica isolada e complexa; e idealmente **nenhum** teste "integrado", isto é, que passa ou falha pela correção de outro sistema. Premissas: a complexidade de um serviço pequeno está nas interações, não nas entranhas; muitos testes de unidade acoplam o teste à implementação e travam refatoração; o serviço inteiro é a nova "unidade". Custo aceito: a suíte roda em segundos, não milissegundos, e o diagnóstico exige seguir a pilha de chamadas.

**Terminologia é o ponto frágil.** "Unidade" e "integração" significam coisas diferentes em comunidades diferentes. Há dois estilos de teste de unidade: **solitário** (colaboradores trocados por dublês) e **sociável** (colaboradores reais). Quem critica a pirâmide geralmente chama de "unidade" o teste solitário e de "integração" algo próximo do teste de unidade sociável. Por isso grande parte da disputa pirâmide × troféu × favo é de vocabulário. A conclusão dominante entre os autores das formas: percentuais são distração; o que importa é ter testes com fronteiras claras, rápidos, confiáveis e que falham apenas por motivos úteis.

**Quadrantes de teste.** Modelo de planejamento orientado a propósito, não a nível. Dois eixos: voltado ao negócio × voltado à tecnologia; e testes que **guiam o desenvolvimento** (apoiam a equipe) × testes que **criticam o produto** (procuram deficiências no produto pronto). Mapeamento usual:

- Q1 (tecnologia, guia): unidade e componente, em grande parte automáticos e escritos por desenvolvedores.
- Q2 (negócio, guia): exemplos executáveis e testes funcionais ou de aceitação de comportamento, derivados de critérios de aceite.
- Q3 (negócio, critica): exploratório, usabilidade, aceitação pelo usuário, em geral manual.
- Q4 (tecnologia, critica): desempenho, carga, segurança, resiliência, compatibilidade, com ferramentas.
Os quadrantes não indicam proporção nem ordem; indicam **tipos de perguntas** que a estratégia precisa responder. Pirâmide e quadrantes se complementam: a pirâmide trata sobretudo de Q1 e Q2 automáticos.

**Alocação por risco.** Em vez de cobertura uniforme, o esforço de teste de cada área acompanha o produto *probabilidade de falha × impacto da falha*, ajustado pela capacidade de detectar a falha por outros meios (monitoramento, reversão rápida). Áreas de alto risco recebem mais níveis, mais variação de técnica e mais exploração; áreas de baixo risco recebem o mínimo.

**Estratégia de testes escrita.** Documento curto e versionado que fixa: o que se quer garantir, como o portfólio é distribuído e por quê, quem faz o quê, o que fica de fora e como se saberá que está funcionando. É uma hipótese revisável, não um contrato.

## Regras

1. **DEVE** definir, por escrito e antes de debater proporções, o vocabulário dos níveis usado no sistema (ver [02](./02-niveis-e-escopos-de-teste.md)). Porque: a mesma palavra ("unidade", "integração") designa coisas diferentes e invalida qualquer comparação entre formas.
2. **DEVE** tratar a forma do portfólio como consequência de uma análise de risco e de arquitetura, não como alvo numérico. Porque: percentuais fixos desviam o foco da qualidade dos testes; a própria proposta original admite que a mistura varia por equipe.
3. **DEVE** empurrar cada verificação para o nível mais baixo que ainda a detecta com confiança. Porque: níveis baixos são mais rápidos, estáveis e apontam a causa.
4. **DEVE** limitar os testes de nível mais alto ao que os níveis inferiores não conseguem verificar (fluxos críticos de valor, ligação entre partes, caminho feliz de integração), sem repetir casos de borda já cobertos abaixo. Porque: duplicação entre níveis multiplica custo de manutenção sem aumentar confiança.
5. **DEVE** adicionar um teste de nível inferior quando um teste de nível superior falha e nenhum inferior falhou. Porque: o defeito precisa ser localizável e a lacuna do nível baixo é o que a falha revelou.
6. **DEVE** remover testes de alto nível redundantes, mesmo caros de escrever. Porque: o custo já gasto não justifica manutenção futura (falácia do custo irrecuperável).
7. **DEVE** escolher a forma-base pela arquitetura: lógica rica e isolável tende à pirâmide; serviço pequeno cuja complexidade está nas interações tende ao favo; cliente rico com código de interface tende ao troféu; biblioteca tende à pirâmide com forte camada de contrato de API pública. Porque: cada forma assume onde mora o risco e onde está o custo.
8. **DEVE** cobrir as fronteiras entre serviços com testes de contrato ou de integração do serviço isolado, não com testes ponta a ponta amplos. Porque: o teste ponta a ponta entre times faz a falha de um depender da correção de outro e é difícil de depurar e de atribuir. Ver [10](./10-testes-de-contrato.md) e [09](./09-testes-de-integracao.md).
9. **DEVE** incluir na estratégia as perguntas que os quadrantes de crítica ao produto cobrem (exploratório, não funcionais, segurança), mesmo quando o portfólio automático estiver bem formado. Porque: a pirâmide só trata de verificação automática de comportamento esperado.
10. **DEVE** definir critérios de revisão da estratégia baseados em dados observáveis (defeitos escapados, tempo de feedback, taxa de instabilidade, custo de manutenção). Porque: sem dados a forma é opinião e envelhece com a arquitetura.
11. **DEVERIA** classificar cada defeito escapado pelo nível mais baixo em que poderia ter sido detectado e pela razão de não ter sido (ausência de teste, teste fraco, ambiente, dado, requisito). Porque: é o sinal mais direto para mover o investimento entre níveis. Ver [25](./25-gestao-de-defeitos-e-testes-de-regressao.md).
12. **DEVERIA** organizar as etapas de execução por velocidade e escopo, não por tipo de teste, para que o feedback rápido venha primeiro. Porque: a ordem do pipeline define quanto custa descobrir uma falha.
13. **DEVERIA** usar análise estática (tipos, regras de erro e estilo) como camada de base barata em qualquer forma, principalmente em linguagens onde não é padrão. Porque: elimina erros de classe inteira sem executar o sistema.
14. **DEVERIA** tratar interfaces programáticas (API, linha de comando, mensagens) também como "interface de usuário" para decidir o que o teste de topo exercita. Porque: em muitos sistemas o topo útil não é a tela.
15. **DEVERIA** converter achados de teste exploratório em testes automáticos de regressão quando viável. Porque: o achado manual não protege a próxima versão. Ver [23](./23-testes-exploratorios-e-qualidade-manual.md).
16. **EVITAR** impor a mesma proporção a todos os componentes de um sistema. Porque: componentes de risco e arquitetura diferentes pedem formas diferentes.
17. **EVITAR** medir a "forma" apenas por contagem de testes. Porque: o que importa é tempo de feedback, instabilidade e capacidade de detectar defeitos; contagem esconde testes lentos que valem por vários rápidos. Ver [17](./17-cobertura-e-metricas-de-eficacia-de-testes.md).
18. **EVITAR** testes de unidade solitários, com dublês de tudo, em código que é essencialmente orquestração. Porque: o teste espelha a implementação, quebra a cada refatoração e não prova que as partes funcionam juntas. Ver [07](./07-dubles-de-teste.md).
19. **EVITAR** testes que dependem de sistemas de outras equipes em ambiente compartilhado. Porque: a falha deixa de ser informação sobre o sistema sob teste.
20. **EVITAR** reescrever a estratégia a cada incidente. Porque: um incidente é uma amostra; revise por tendência de dados e por mudança de arquitetura.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Lógica de negócio rica, isolável em funções ou objetos sem muita colaboração externa | Pirâmide: base larga de testes de unidade (sociáveis quando o colaborador é barato), camada intermediária de integração, poucos testes de topo | Veja as linhas seguintes conforme a arquitetura |
| Serviço pequeno cuja complexidade está nas interações (banco, filas, outros serviços) | Favo de mel: testes de integração do serviço pelas bordas como camada principal; testes de detalhe só para lógica isolada complexa; contrato nas fronteiras | Se houver lógica densa e independente de I/O, mantenha uma base de unidade para ela |
| Cliente rico (interface, estado local, chamadas a API) em base de código própria | Troféu: análise estática + integração de componentes com fronteiras externas simuladas + poucos testes de unidade e de topo | Se o cliente é fino e a lógica está no servidor, teste no servidor e use poucos testes de interface |
| Biblioteca ou SDK consumido por terceiros | Pirâmide forte em unidade + testes de contrato de API pública + testes de compatibilidade entre versões | Sem consumidores externos, reduza a camada de contrato |
| Monólito legado sem testes | Comece por testes de caracterização e integração nas áreas de maior risco; baixe o nível aos poucos conforme extrai unidades (ver [12](./12-testes-de-aprovacao-snapshot-e-caracterizacao.md)) | Não tente atingir a pirâmide ideal antes de ter segurança mínima |
| Sistema distribuído com muitos times e serviços | Contratos entre serviços + integração por serviço + pouquíssimos fluxos ponta a ponta críticos | Não escale testes ponta a ponta com o número de serviços |
| Área de alto impacto de falha (dinheiro, segurança, dado irreversível) | Mais níveis de verificação, técnicas variadas, revisão e exploração dirigida | Área de baixo impacto e fácil de reverter: teste mínimo e confie em monitoramento |
| Portfólio invertido (casquinha de sorvete) | Aplique o procedimento de migração abaixo | Se a suíte de topo é rápida, estável e barata, pode ser aceitável mantê-la |
| Suíte rápida e confiável no topo (ponta a ponta barato) | Reduza testes de baixo nível redundantes | Se não for rápida ou estável, mantenha pirâmide |
| Defeitos escapam por ausência de verificação de contrato | Aumente a camada de contrato ou integração | Se escapam por requisito errado, o problema é de requisito e exploração, não de forma |
| Time discorda sobre "o que é unidade" | Fixe o vocabulário antes de comparar formas | Se há acordo, discuta proporção por dados |

> Nota (posição minoritária): parte da literatura de microsserviços e de cliente rico defende que a pirâmide é "ativamente prejudicial" nesses contextos, por acoplar testes à implementação e subponderar as interações. A posição dominante entre os autores mais citados é mais branda: a disputa é em boa parte de vocabulário (unidade solitária × sociável) e os percentuais importam menos que a qualidade e a velocidade dos testes. Este tópico adota a segunda e registra a primeira como critério de escolha por arquitetura. Outra posição minoritária: a ampulheta pode ser tolerada quando há exigência de cobertura ponta a ponta antes de uma etapa manual de qualidade.

> Nota (limite de evidência): as proporções numéricas citadas na literatura (por exemplo, 70/20/10 entre unidade, integração e ponta a ponta) são orientação aproximada, atribuída a uma fonte secundária neste levantamento; não são resultado empírico.

### Como migrar de um portfólio invertido

1. Meça: duração total e por nível, taxa de instabilidade, tempo médio de diagnóstico, número de testes por nível, defeitos escapados por nível de detecção possível.
2. Congele o crescimento do topo: nenhum novo teste de interface sem justificar por que o nível inferior não serve.
3. Para cada teste de topo, pergunte qual a menor verificação que o substitui (unidade, integração de componente, contrato). Escreva a substituta, mantenha as duas por um ciclo e depois remova o teste de topo.
4. Introduza a camada intermediária (API ou serviço sem interface) onde ela não existe; é o que sai da ampulheta.
5. Reduza o topo a um conjunto pequeno de fluxos de valor, com dono definido.
6. Converta o teste manual repetitivo em automático no nível mais baixo viável; preserve o manual para exploração.
7. Acompanhe as métricas do passo 1 por tendência. Pare quando o tempo de feedback e a instabilidade ficarem dentro do orçamento definido na estratégia.

## Checklist

**Ao planejar**

- [ ] Vocabulário dos níveis registrado e consistente com [02](./02-niveis-e-escopos-de-teste.md).
- [ ] Arquitetura do sistema descrita (monólito, serviços, cliente rico, biblioteca) e forma-base escolhida com justificativa.
- [ ] Mapa de riscos por área: probabilidade, impacto, capacidade de detecção por outros meios.
- [ ] Para cada área de risco alto, os níveis e técnicas que a protegem estão listados.
- [ ] Perguntas dos quatro quadrantes respondidas (apoio ao desenvolvimento e crítica do produto, negócio e tecnologia).
- [ ] Fronteiras entre componentes ou serviços têm contrato ou teste de integração definido.
- [ ] Lista curta e nomeada de fluxos de topo com dono.
- [ ] Orçamento de feedback definido (tempo máximo por etapa, taxa tolerada de instabilidade).
- [ ] Camada de análise estática prevista.
- [ ] Itens explicitamente não testados e a razão.
- [ ] Indicadores e cadência de revisão da estratégia definidos.

**Ao revisar**

- [ ] A distribuição real por nível foi medida, não estimada.
- [ ] Há teste de topo que duplica caso já coberto abaixo?
- [ ] Alguma falha de topo ocorreu sem falha inferior, e houve teste inferior adicionado?
- [ ] Defeitos escapados do período foram classificados por nível de detecção possível e causa.
- [ ] A arquitetura mudou desde a última revisão (novo serviço, nova interface, nova integração)?
- [ ] Testes dependem de sistema de outra equipe em ambiente compartilhado?
- [ ] Suíte cabe no orçamento de feedback; instabilidade dentro do limite.
- [ ] Testes de unidade dependem de dublês demais e quebram em refatoração sem mudança de comportamento?
- [ ] Achados exploratórios do período viraram teste automático onde cabia?
- [ ] A estratégia foi atualizada com decisões e datas de revisão.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Maioria dos testes passa pela interface; suíte leva horas | Aplicar migração de portfólio invertido; empurrar verificações para níveis inferiores; limitar o topo |
| Muito teste manual repetitivo de regressão no fim do ciclo | Automatizar no nível mais baixo viável; manter manual só para exploração |
| Muitos testes de unidade e de ponta a ponta, quase nada entre eles; defeitos de integração aparecem tarde | Criar camada intermediária (integração por componente, contrato); reduzir ponta a ponta |
| Meta de proporção fixa (por exemplo "70% unidade") cumprida com testes triviais | Trocar a meta por indicadores de feedback, instabilidade e escape de defeitos |
| Cobertura uniforme exigida em todo o código | Alocar esforço por risco; relaxar em código de baixo impacto |
| Refatoração interna quebra dezenas de testes sem mudar comportamento | Reescrever testes para observar comportamento nas bordas; reduzir dublês e testes acoplados à estrutura |
| Teste ponta a ponta falha porque outro time publicou algo | Substituir por contrato e integração isolada; reservar ponta a ponta para poucos fluxos com dono |
| Ponta a ponta sem dono, ninguém remove testes obsoletos | Atribuir dono por fluxo e prazo de revisão; remover o que não protege fluxo vivo |
| Discussão interminável "isso é unidade ou integração?" | Fixar vocabulário por escopo e dependências; julgar por velocidade, determinismo e utilidade da falha |
| Estratégia copiada de outro projeto, ignorando a arquitetura | Refazer a escolha de forma-base a partir de risco e arquitetura |
| Estratégia escrita uma vez e nunca revista | Cadência de revisão com dados de defeitos escapados e de suíte |
| Defeito escapa e a resposta é "mais testes de ponta a ponta" | Classificar o escape; criar o teste no nível mais baixo que o detectaria |
| Topo que dá falha, é ignorado e "re-executado até passar" | Tratar instabilidade como defeito do teste; consertar ou remover (ver [19](./19-testes-flaky.md)) |
| Só automação; ninguém explora o produto | Incluir sessões exploratórias e verificação de não funcionais no plano |

## Exemplo agnóstico

Estratégia de testes mínima para um sistema fictício de pedidos, com um serviço de pedidos, um serviço de pagamento de outro time e um cliente web rico.

```text
ESTRATÉGIA DE TESTES — sistema "pedidos"           versão 1.2   revisão: trimestral

1. OBJETIVO
   Detectar regressão de regras de negócio em minutos; proteger fluxo de cobrança.

2. VOCABULÁRIO
   unidade   = lógica sem I/O; colaboradores baratos reais ou dublê somente em fronteira
   integração de serviço = serviço pelas bordas, com banco real em ambiente efêmero e
                           dependência externa substituída por dublê verificado por contrato
   contrato  = expectativa do consumidor executada contra o provedor
   topo      = fluxo completo em ambiente integrado

3. MAPA DE RISCO (probabilidade x impacto)
   cobrança e estorno           alto   alto   -> unidade densa + integração + contrato + exploração
   cálculo de frete e desconto  médio  alto   -> unidade (tabela de decisão) + integração
   catálogo e busca             médio  baixo  -> integração mínima + monitoramento
   telas administrativas        baixo  baixo  -> análise estática + 1 teste de componente

4. FORMA-BASE POR COMPONENTE
   serviço de pedidos : favo de mel com base de unidade para regras de preço
   cliente web        : troféu (análise estática, integração de componentes, topo mínimo)
   fronteira pagamento: contrato (consumidor) + dublê verificado; sem teste de topo cruzando times

5. TOPO (máximo 5 fluxos, cada um com dono)
   comprar com pagamento aprovado | pagamento recusado | cancelar pedido pago | ...

6. NÃO FUNCIONAL / CRÍTICA DO PRODUTO
   carga de fechamento de pedido: por release | sessão exploratória: por release |
   revisão de segurança de autenticação: por mudança relevante

7. ORÇAMENTO
   análise estática + unidade: < 2 min | integração: < 10 min | topo: < 15 min
   instabilidade tolerada: < 1% das execuções do estágio vermelhas sem defeito (não 1% por teste; ver tópico 19)

8. REVISÃO (cadência: trimestral e a cada mudança de arquitetura)
   para cada defeito escapado: componente, nível mais baixo que detectaria, causa
   regra de decisão: se >= 3 escapes por mesma causa no trimestre -> ajustar portfólio
   registrar: o que mudou, por quê, data da próxima revisão
```

Procedimento de revisão com dados (pseudocódigo):

```text
para cada defeito escapado no período:
    nivel_ideal = menor nível em que um teste detectaria o defeito
    causa       = {sem_teste, teste_fraco, ambiente, dado, requisito, fora_do_escopo}
    registrar(componente, nivel_ideal, causa)

agrupar por (componente, nivel_ideal, causa)
para cada grupo com contagem >= limiar:
    se causa == sem_teste:     criar teste em nivel_ideal; avaliar subir a camada
    se causa == teste_fraco:   fortalecer asserções; considerar mutação (ver 16)
    se causa == requisito:     reforçar exploração e exemplos com o negócio
    se causa == ambiente/dado: rever isolamento e dados de teste (ver 13, 14)

comparar tendência: tempo de feedback, instabilidade, escapes por 100 mudanças
se tendência piora ou arquitetura mudou: reabrir escolha de forma-base
```

## Referências

**Livros**

- Mike Cohn, *Succeeding with Agile*, capítulo sobre automação de testes (origem da pirâmide) — https://martinfowler.com/bliki/TestPyramid.html (página que atribui a origem e resume o modelo; o livro em si não foi aberto: citado por conhecimento consolidado, capítulo "The Forgotten Layer of the Test Automation Pyramid") — embasa: origem da pirâmide, camada intermediária de serviço, casquinha de sorvete.
- Lisa Crispin e Janet Gregory, *Agile Testing: A Practical Guide for Testers and Agile Teams*, capítulo 8 (quadrantes) — https://www.informit.com/articles/article.aspx?p=2730111&seqNum=4 (trecho publicado pela editora; só os eixos negócio × tecnologia e guiar × criticar foram confirmados no texto aberto, a numeração Q1 a Q4 vem de conhecimento consolidado do livro) — embasa: quadrantes de teste como perguntas de propósito, não de nível.

**Artigos/papers**

- Toby Clemson, "Testing Strategies in a Microservice Architecture" — https://martinfowler.com/articles/microservice-testing/ (aberta apenas a introdução e o sumário; o corpo não foi lido) — embasa apenas a premissa de que a partição de rede obriga a reconsiderar estratégias de testes de monólito.

**Blogs**

- Martin Fowler, "On the Diverse And Fantastical Shapes of Testing" — https://martinfowler.com/articles/2021-test-shapes.html — embasa: troféu e favo como reação à pirâmide, testes sociáveis × solitários, percentuais como distração, foco em testes com fronteiras claras.
- Ham Vocke, "The Practical Test Pyramid" — https://martinfowler.com/articles/practical-test-pyramid.html — embasa: camadas, empurrar testes para baixo, remover duplicação, topo mínimo, exploratório, escapes como feedback, organizar pipeline por velocidade.
- Martin Fowler, "TestPyramid" — https://martinfowler.com/bliki/TestPyramid.html — embasa: origem, camada de serviço, exceção quando testes de alto nível são rápidos e baratos, casquinha de sorvete, UI como segunda linha de defesa.
- Kent C. Dodds, "The Testing Trophy and Testing Classifications" — https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications — embasa: camadas do troféu, análise estática, integração como maior camada, escopo restrito a base de código única.
- Spotify Engineering, "Testing of Microservices" — https://engineering.atspotify.com/2018/01/testing-of-microservices — embasa: favo de mel, testes de detalhe de implementação, testes integrados a evitar.
- Mike Wacker, "Just Say No to More End-to-End Tests", Google Testing Blog — https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html — aberto, mas só os comentários dos leitores foram retornados; usado apenas como indicação secundária de lentidão e instabilidade do ponta a ponta e das proporções aproximadas 70/20/10.

**Sites/guias de referência**

- Martin Fowler, "Testing Strategies in a Microservice Architecture" (guia publicado em site) — https://martinfowler.com/articles/microservice-testing/ — ver nota acima: só introdução e sumário abertos.
