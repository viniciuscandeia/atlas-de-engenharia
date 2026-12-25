---
assunto: testes-e-qualidade
topico: testes-de-contrato
resumo: "Como verificar, sem subir o sistema inteiro, que consumidor e provedor que evoluem em separado continuam compatíveis: contratos dirigidos pelo consumidor, verificação por schema, mensagens e decisão de implantar pela matriz de compatibilidade."
quando_ler: "ao integrar dois serviços ou componentes com ciclos de entrega independentes, ao substituir testes de integração amplos por verificação de compatibilidade, ao testar eventos e mensagens ou ao decidir se uma versão pode ser implantada"
relacionados: [testes-e-qualidade/02-niveis-e-escopos-de-teste, testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu, testes-e-qualidade/07-dubles-de-teste, testes-e-qualidade/09-testes-de-integracao, testes-e-qualidade/11-testes-ponta-a-ponta-e-de-aceitacao, testes-e-qualidade/14-isolamento-hermeticidade-e-dependencias-externas, testes-e-qualidade/18-testes-de-sistemas-concorrentes-e-distribuidos, apis-e-contratos, mensageria-e-processamento-assincrono, entrega-continua]
---
# Testes de contrato

Escopo deste tópico: a técnica de teste que verifica compatibilidade entre partes. A descrição formal de contratos, as regras de compatibilidade de schema, o schema de eventos como contrato e o versionamento de API pertencem a [apis-e-contratos](../apis-e-contratos/). Contratos de dados analíticos pertencem a [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/).

## Conceitos

**Contrato.** Conjunto de expectativas sobre a interação entre duas partes: formato de requisições e respostas (ou de mensagens), campos obrigatórios, tipos, códigos de status, e o que cada lado precisa para funcionar. Contrato de teste não é o contrato de negócio nem o SLA.

**Consumidor e provedor.** Consumidor é o lado que precisa do dado ou da operação; provedor é o lado que os fornece. Os termos servem também para mensageria, onde "cliente e servidor" não se aplicam: o produtor da mensagem é o provedor, quem a processa é o consumidor.

**Teste de contrato.** Teste que verifica cada lado da integração isoladamente contra uma representação compartilhada do contrato, e não contra o outro lado real. O consumidor roda contra um dublê que reproduz o contrato; o provedor roda contra as expectativas registradas. Duas metades separadas, ligadas por um artefato (o contrato), substituem um teste que exige os dois lados no ar.

**Problema que resolve.** Em sistemas com partes implantadas em separado, a quebra mais comum é de compatibilidade: o provedor remove ou altera um campo e o consumidor falha em produção. Testes de integração amplos e ponta a ponta detectam isso tarde, exigem ambiente com todas as partes, são lentos, instáveis e não dizem qual parte quebrou. Contratos dão feedback rápido, localizado e sem ambiente compartilhado, e permitem implantar cada parte de forma independente.

**Abordagens.**

| Abordagem | Quem escreve o contrato | Como nasce | Alcance |
|---|---|---|---|
| Dirigido pelo consumidor | Cada consumidor, via seus próprios testes | Exemplos concretos (requisição + resposta mínima) gerados pelo código que consome | Apenas o que consumidores usam |
| Dirigido pelo provedor | O provedor | Especificação publicada da interface, validada contra a implementação | Tudo que o provedor declara |
| Baseado em schema, bidirecional | Ambos | Consumidor publica o que espera (a partir de dublês); provedor publica a especificação verificada; uma ferramenta cruza os dois | Compatibilidade entre o declarado e o esperado, sem replay |

**Contrato dirigido pelo consumidor.** O consumidor registra suas expectativas; a obrigação efetiva do provedor é a união das expectativas dos consumidores existentes. O provedor executa essas expectativas como testes. Mudança que viola uma expectativa é detectada antes de implantar. Consequências: campos que ninguém consome podem ser removidos com segurança; o provedor sabe quem depende de quê; o acoplamento não some, apenas fica visível e gerenciável. Um breaking change continua sendo breaking: o contrato diz o que é breaking para os consumidores conhecidos.

**Contrato por exemplo versus por schema.** Contrato por exemplo descreve interações concretas e só testa o que é consumido. Schema descreve todas as formas válidas, mas não prova que o consumidor chama corretamente nem que usa só o que o schema garante. Verificar apenas que o provedor cumpre o próprio schema (teste de contrato "do provedor") é útil, porém menos eficaz para pegar bugs de integração, porque ignora o uso real.

**Contrato de dublê.** Variante mais simples: teste, rodado separadamente contra o serviço real, que confirma que os dublês usados nos testes comuns ainda refletem o formato real. Verifica formato, não dados exatos. Segue o ritmo de mudança do serviço externo (por exemplo, diário), não o do pipeline do consumidor.

**Estados do provedor.** Pré-condições que o provedor deve montar antes de reproduzir uma interação ("existe um usuário com id X", "o estoque está zerado"). O consumidor nomeia o estado; o provedor mapeia o nome para código que prepara dados ou dublês de dependências. Descrevem o provedor, nunca o consumidor.

**Contratos de mensagens.** Em integração assíncrona, o objeto testado é a mensagem colocada no canal, não a troca requisição-resposta. O teste mira a lógica de domínio (gerar a mensagem no provedor, tratar a mensagem no consumidor), não o adaptador de protocolo do broker. O artefato do contrato substitui o broker de mensagens. Isso exige separar adaptador de protocolo e lógica de domínio (portas e adaptadores).

**Matriz de compatibilidade.** Tabela de versões de consumidor × versões de provedor já verificadas entre si, com resultado. Um repositório de contratos guarda os contratos publicados por versão do consumidor e os resultados de verificação publicados por versão do provedor. Registrar quais versões estão em cada ambiente permite a pergunta "esta versão pode ser implantada neste ambiente?": sim se toda versão integrada já presente no ambiente alvo tem verificação bem-sucedida com ela.

**O que não testam.** Comportamento de negócio do provedor (regras, cálculos, efeitos colaterais além do necessário para a resposta), desempenho, segurança ponta a ponta, nem a correção do consumidor além de tratar a resposta. Verificam forma e compatibilidade de interação. Cobrir regra de negócio é papel de testes de componente e unidade ([02](./02-niveis-e-escopos-de-teste.md)); fluxo completo é de [ponta a ponta](./11-testes-ponta-a-ponta-e-de-aceitacao.md).

## Regras

1. **DEVE** usar teste de contrato quando duas partes têm ciclos de entrega independentes ou pertencem a equipes diferentes. Porque: é onde a quebra de compatibilidade acontece e onde o teste amplo é mais caro e menos informativo.
2. **DEVE** verificar o contrato nos dois lados: o consumidor contra um dublê derivado do contrato e o provedor contra as expectativas registradas. O teste do consumidor afirma o valor de exemplo que o dublê devolveu, já mapeado para o objeto do consumidor. Porque: verificar só um lado deixa dublê e implementação divergirem sem alarme, e afirmar só o tipo aprova um cliente que lê o campo errado.
3. **DEVE** gerar o contrato a partir do código ou dos testes do consumidor, nunca mantê-lo à mão em paralelo. Porque: contrato manual deriva da realidade e vira documentação desatualizada.
4. **DEVE** ser estrito nas requisições e frouxo nas respostas: valores exatos só onde o consumidor controla o dado; na verificação do provedor, checar das respostas só tipo e estrutura do que é efetivamente usado. Porque: expectativa rígida de resposta quebra o provedor por mudança inofensiva e gera atrito entre equipes.
5. **DEVE** ignorar campos extras na resposta durante a verificação. Porque: outros consumidores podem depender deles e adição compatível não pode falhar o contrato.
6. **DEVE** declarar no contrato só o que o consumidor realmente usa. Porque: cada campo declarado é um compromisso que trava a evolução do provedor.
7. **DEVE** manter cada interação verificável de forma isolada, sem depender de outra interação executada antes. Porque: dependência entre interações recria a fragilidade dos testes de integração.
8. **DEVE** modelar estados do provedor como descrição do que o provedor possui, com nomes estáveis e poucos. Porque: estados que codificam contexto do consumidor ou conteúdo da requisição acoplam os dois lados e tornam a verificação frágil.
9. **DEVE** publicar contratos e resultados de verificação em repositório central, identificados pela versão do artefato (hash de commit ou versão), mais a branch. Porque: sem versão exata a decisão de implantar sofre condição de corrida.
10. **DEVE** registrar cada implantação (versão e ambiente, inclusive pré-produção) no repositório de contratos. Porque: a consulta de implantabilidade só é correta se conhece o que está em cada ambiente.
11. **DEVE** consultar a matriz de compatibilidade antes de implantar, com resolução automática das integrações do ambiente alvo, e bloquear o pipeline em resposta negativa. Porque: é o que substitui a suíte ponta a ponta como guarda de implantação.
12. **DEVE** testar mensagens no nível da lógica de domínio (produzir e tratar o payload), com o contrato no lugar do broker. Porque: o objeto do contrato é a mensagem, e testar o adaptador de protocolo reintroduz dependência de infraestrutura.
13. **DEVERIA** tratar contrato novo ainda não verificado como pendente: sua falha reporta ao repositório e impede o consumidor de implantar, mas não quebra o build do provedor. Porque: caso contrário um consumidor que declara funcionalidade nova bloqueia a entrega de um provedor que continua compatível com tudo que está em produção.
14. **DEVERIA** disparar a verificação do provedor também quando um contrato novo ou alterado é publicado, não apenas quando o provedor muda. Porque: a mudança pode partir do consumidor e o provedor precisa descobri-la.
15. **DEVERIA** evitar dados aleatórios nos exemplos. Porque: contratos idênticos passam a parecer diferentes, perdendo reuso de resultados de verificação e gerando reverificação inútil.
16. **DEVERIA** adotar verificação baseada em schema quando o provedor é difícil de alterar, é terceiro, ou quando já há especificação formal confiável e o custo de verificação por replay é alto. Porque: reaproveita a especificação existente e dispensa configurar estados do provedor.
17. **DEVERIA** executar teste de contrato de dublê contra serviço externo em ritmo próprio (por exemplo, periódico), fora do caminho de commit. Porque: segue a velocidade de mudança do terceiro, não a do próprio código.
18. **DEVERIA** tratar falha de contrato de dublê como tarefa de atualização de dublês e como conversa com o mantenedor, não necessariamente como build quebrado. Porque: a causa é mudança externa que exige decisão, não correção local imediata.
19. **DEVERIA** executar a decisão de implantar em modo apenas informativo antes de torná-la bloqueante. Porque: permite validar o pipeline e a cobertura de contratos sem parar entregas.
20. **EVITAR** usar teste de contrato para validar regra de negócio, valores específicos ou desempenho. Porque: não é seu propósito, e transforma o contrato em teste funcional duplicado e rígido.
21. **EVITAR** contratos que repliquem o schema inteiro do provedor no lado do consumidor. Porque: perde a vantagem de testar só o consumido e trava remoções seguras.
22. **EVITAR** gerar contrato a partir de chamadas a serviço real em ambiente compartilhado como parte do teste do consumidor. Porque: reintroduz instabilidade e dependência de ambiente; o teste do consumidor deve ser hermético.
23. **EVITAR** teste de contrato quando só há uma equipe, um deploy conjunto e as duas partes estão no mesmo repositório com teste de integração rápido. Porque: o custo de manter contratos e repositório supera o benefício.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Consumidores conhecidos e acessíveis, provedor da mesma organização | Contrato dirigido pelo consumidor com verificação no pipeline do provedor | Contrato de dublê ou verificação por schema |
| Muitos consumidores desconhecidos (API pública) | Verificação dirigida pelo provedor (especificação formal + testes de conformidade) e política de depreciação; contrato de consumidor só para consumidores conhecidos críticos | Consumidor dirigido apenas se houver canal para registrar contratos |
| Provedor é terceiro e não aceita rodar seus testes | Teste de contrato de dublê periódico contra o serviço real ou sandbox | Monitoramento sintético em produção ([22](./22-testes-em-producao.md)) |
| Já existe especificação formal mantida e confiável | Verificação baseada em schema bidirecional | Dirigido pelo consumidor com exemplos |
| Provedor exige dados complexos e estados numerosos | Reduzir superfície de contrato ou migrar para schema | Estados enxutos, nomeados pelo que o provedor guarda |
| Integração assíncrona (fila, tópico) | Contrato de mensagem sobre lógica de domínio, adaptador fora do teste | Se o broker adiciona semântica relevante (ordem, entrega), testar em [integração](./09-testes-de-integracao.md) |
| Quer saber se uma versão pode ir a um ambiente | Consulta de implantabilidade com versão exata e ambiente alvo | Teste ponta a ponta mínimo apenas para os fluxos críticos |
| Contrato novo falha na verificação do provedor | Marcar como pendente: bloquear implantação do consumidor, não o build do provedor | Se o contrato já foi verificado antes, falha é regressão: bloquear o provedor |
| Equipes diferentes divergem sobre expectativa | Negociar: o contrato torna a dependência explícita; remover expectativa abusiva ou ajustar escopo | Provedor protege sua integridade conceitual e recusa demanda fora do mandato |
| Uma equipe, um deploy, integração rápida | Teste de integração direto ([09](./09-testes-de-integracao.md)) | Contrato quando surgir separação de ciclos |

> Nota (posição minoritária): parte da literatura anterior (contratos como pacto entre organizações) trata o contrato dirigido pelo consumidor como prática para comunidade fechada e conhecida de serviços, não para APIs abertas; é consistente com a decisão acima. Outra posição minoritária defende contrato dirigido pelo provedor como padrão por exigir menos coordenação, mas a posição dominante na prática de microsserviços é dirigido pelo consumidor para integrações internas, porque só ele revela o uso real.

## Checklist

**Ao planejar**

- [ ] Mapear integrações entre partes com ciclos de entrega independentes e quem é consumidor e provedor de cada uma.
- [ ] Decidir a abordagem por integração (consumidor, provedor, schema, dublê) conforme a tabela de decisões.
- [ ] Definir o repositório de contratos e a identificação de versão (commit e branch) dos artefatos.
- [ ] Definir como cada ambiente é registrado após implantação, incluindo pré-produção.
- [ ] Definir responsabilidades: quem resolve contrato falho, como o provedor negocia expectativa abusiva.
- [ ] Separar adaptador de protocolo e lógica de domínio nas integrações de mensagens.
- [ ] Planejar o rollout em etapas: um teste manual, publicação no repositório, execução em pull requests, consulta de implantabilidade, execução nos pipelines de implantação.

**Ao revisar**

- [ ] O contrato é gerado pelos testes do consumidor e declara só o que é usado?
- [ ] A verificação do provedor checa tipo e estrutura das respostas, não valores literais desnecessários?
- [ ] O teste do consumidor afirma o valor de exemplo do contrato, e falharia se o cliente lesse outro campo ou caísse em valor padrão?
- [ ] Dinheiro aparece como valor decimal em texto mais moeda, nunca como "número"?
- [ ] Cada interação roda sozinha, sem depender de outra?
- [ ] Estados do provedor descrevem dados do provedor e têm nomes estáveis?
- [ ] Verificação do provedor roda no pipeline dele e é disparada por contrato novo ou alterado?
- [ ] Contrato pendente não quebra o build do provedor, mas bloqueia o consumidor?
- [ ] Consulta de implantabilidade usa versão exata e ambiente alvo, e bloqueia o pipeline?
- [ ] Nenhuma regra de negócio ou desempenho está sendo validada via contrato?
- [ ] Exemplos não usam dados aleatórios?
- [ ] Todo consumidor real (incluindo mobile e jobs) tem contrato, ou a lacuna está registrada?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Contrato com todos os campos e valores literais da resposta; provedor quebra a cada ajuste inofensivo | Verificar tipo e estrutura; declarar só o consumido; ignorar campos extras |
| Teste do consumidor só afirma "é número" ou "não é nulo" | Declarar exemplo com casamento por tipo e afirmar o valor do exemplo |
| Contrato escrito à mão e desatualizado em relação ao código | Gerar a partir dos testes do consumidor |
| Interações que só passam em sequência (criar, depois consultar) | Isolar cada uma com estado do provedor apropriado |
| Estados do provedor numerosos, com nomes que carregam dados do consumidor | Reduzir a poucos estados que descrevem o provedor |
| Provedor não roda os contratos, ou só roda quando ele mesmo muda | Pipeline do provedor com gatilho em contrato novo e alterado |
| Contrato novo quebra o build do provedor que continua compatível com produção | Contratos pendentes: falham sem bloquear o provedor |
| Implantação decidida por "último verde" sem versão exata ou sem ambiente | Consulta com versão exata, ambiente alvo e registro de implantações |
| Consumidores desconhecidos ou não cobertos por contrato | Inventariar consumidores via contratos e logs de uso; para API aberta, depreciar com prazo e usar verificação dirigida pelo provedor |
| Contrato usado para validar regra de negócio ou latência | Mover para teste de componente ou de carga |
| Teste de consumidor chama o provedor real | Rodar contra dublê derivado do contrato; teste contra o real é outro (contrato de dublê) |
| Contrato nunca vira ação; falha fica vermelha por semanas | Responsáveis definidos, prazo de resolução e política de bloqueio |
| Estados do provedor inseridos manualmente em ambiente compartilhado | Preparar dados ou dublês dentro do próprio teste do provedor |
| Mensagem testada passando pelo broker real em todo teste de contrato | Testar a lógica de domínio e usar o contrato no lugar do broker |
| Equipe adota a técnica sem alinhamento e a abandona | Começar pequeno, mostrar bugs evitados e envolver as duas equipes (ver custos) |

**Custos organizacionais.** Exige coordenação entre equipes: alguém mantém o repositório de contratos, pipelines dos dois lados precisam se conhecer, e o provedor assume obrigações externas à sua fronteira. Pode haver pressão de consumidores sobre o escopo do provedor; o provedor deve proteger sua integridade. Exige disciplina de registrar implantações. O retorno cresce com o número de integrações e equipes; em contexto pequeno e acoplado, o custo pode não compensar.

## Exemplo agnóstico

Cenário: serviço de pedidos (consumidor) lê preço de um serviço de catálogo (provedor) e um serviço de faturamento consome o evento `PedidoConfirmado`.

```
# 1. Teste do consumidor (pedidos) — gera o contrato
test "obtém preço de produto existente":
  contrato.dado("produto P1 existe")                      # estado do provedor
  contrato.quando(GET "/produtos/P1")
  contrato.entao(status 200, corpo {
      id:    tipo(texto, exemplo "P1"),
      preco: { valor: formato(decimal em texto, 2 casas, exemplo "10.50"),
               moeda: formato(3 letras maiúsculas, exemplo "BRL") } })
  # o dublê devolve o exemplo; a verificação do provedor checa só tipo e formato
  dublê = contrato.iniciarDublê()
  preco = clienteCatalogo(dublê).preco("P1")
  afirmar preco == Dinheiro("10.50", "BRL")               # campo errado ou valor padrão 0 falha aqui

# o contrato resultante é publicado com: consumidor=pedidos, versão=<commit>, branch=<b>

# 2. Verificação do provedor (catálogo) — no pipeline dele
estado "produto P1 existe": inserir produto{id:"P1", preco:{valor:"10.50", moeda:"BRL"}}
verificar(contratosPublicadosPara("catalogo"), alvo=catalogoEmExecuçãoLocal)
publicarResultado(provedor=catalogo, versão=<commit>)
# campos extras na resposta são ignorados; só id e preco são checados

# 3. Mensagem — lado provedor (pedidos produz evento)
test "gera PedidoConfirmado":
  mensagem = servicoDePedidos.montarEventoConfirmado(pedido(id="O1"))   # lógica de domínio
  contrato.afirmar(mensagem, { tipo: "PedidoConfirmado", pedidoId: tipo(texto, exemplo "O1"),
                               total: { valor: formato(decimal em texto, 2 casas, exemplo "21.00"),
                                        moeda: formato(3 letras maiúsculas, exemplo "BRL") } })

# 3b. Mensagem — lado consumidor (faturamento trata evento)
test "trata PedidoConfirmado":
  faturamento.tratar(mensagemDoContrato)                  # sem broker
  fatura = faturamento.faturaDoPedido("O1")
  afirmar fatura.total == Dinheiro("21.00", "BRL")

# 4. Decisão no pipeline, após build e antes de implantar
se naoPodeImplantar(aplicacao="pedidos", versao=<commit>, ambienteAlvo="producao"):
    falhar pipeline
implantar
registrarImplantacao(aplicacao="pedidos", versao=<commit>, ambiente="producao")
```

Dinheiro vai como decimal em texto mais moeda, conforme [convenções de representação de dados](../apis-e-contratos/07-convencoes-de-representacao-de-dados.md): "número" aceitaria ponto flutuante.

Fluxo: o consumidor publica contrato; o provedor verifica e publica resultado; a consulta cruza o contrato da versão a implantar com os resultados das versões presentes no ambiente alvo; o registro de implantação mantém a matriz fiel.

## Referências

**Livros**

- Marie Cruz e Lewis Prescott, *Contract Testing in Action*, visão geral e sumário por capítulo — https://www.manning.com/books/contract-testing-in-action — embasa: abordagens dirigida pelo consumidor e bidirecional, contratos para eventos, matriz e consulta de implantabilidade em pipeline, migração de testes de integração e ponta a ponta para contratos, adoção pela equipe (não aberto o texto do livro, apenas a página da editora).
- Sam Newman, *Building Microservices*, capítulo sobre testes (não aberto: citado por conhecimento consolidado) — embasa: contratos dirigidos pelo consumidor como alternativa a testes ponta a ponta em microsserviços; regra confirmada pelas demais fontes abertas abaixo.

**Artigos/papers**

- Ian Robinson, *Consumer-Driven Contracts: A Service Evolution Pattern* — https://martinfowler.com/articles/consumerDrivenContracts.html — embasa: contrato do provedor versus do consumidor, contrato derivado da união de expectativas, evolução segura, benefícios e limites (comunidade fechada, não substitui versionamento, acoplamento exposto e não eliminado).

**Blogs**

- Martin Fowler, *ContractTest* — https://martinfowler.com/bliki/ContractTest.html — embasa: contrato de dublê, execução em ritmo próprio, falha como tarefa de atualização e conversa com mantenedores, formato acima de dados.

**Sites/guias de referência**

- Documentação do Pact, página inicial — https://docs.pact.io/ — embasa: contrato por exemplo, só o consumido é testado, mensagens como objeto de teste, distinção do teste de conformidade com especificação.
- Documentação do Pact, como funciona — https://docs.pact.io/getting_started/how_pact_works — embasa: teste do consumidor contra dublê, replay na verificação do provedor, estados do provedor, mensagens e separação porta/adaptador.
- Documentação do Pact, estados do provedor — https://docs.pact.io/getting_started/provider_states — embasa: estados como precondições do provedor, isolamento entre interações, estado descreve o provedor.
- Documentação do Pact, regras de correspondência — https://docs.pact.io/getting_started/matching — embasa: estrito em requisições e frouxo em respostas, matcher de tipo com valor de exemplo (o dublê devolve o exemplo ao consumidor, o provedor é verificado só pelo tipo), campos extras ignorados, evitar dados aleatórios, excesso de matchers como mau cheiro.
- Documentação do Pact, can-i-deploy — https://docs.pact.io/pact_broker/can_i_deploy — embasa: matriz de compatibilidade, registro de implantações, versão exata, resolução automática de dependências, modo dry run.
- Documentação do Pact, pacts pendentes — https://docs.pact.io/pact_broker/advanced_topics/pending_pacts — embasa: contrato pendente não quebra o build do provedor.
- Documentação do Pact, comparações — https://docs.pact.io/getting_started/comparisons — embasa: vantagens e limites do dirigido pelo consumidor frente a abordagens dirigidas pelo provedor.
- Documentação do Pact, rota de adoção — https://docs.pact.io/pact_nirvana — embasa: rollout em etapas até a implantação independente sem suíte ponta a ponta.
