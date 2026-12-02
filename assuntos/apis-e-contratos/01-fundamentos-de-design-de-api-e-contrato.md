---
assunto: apis-e-contratos
topico: fundamentos-de-design-de-api-e-contrato
resumo: "Uma API é um contrato entre partes que evoluem em ritmos diferentes: o que o compõe (explícito e implícito), como projetá-lo a partir do consumidor e como avaliar a qualidade do design."
quando_ler: "ao criar ou revisar qualquer interface exposta a outro time, cliente ou parceiro, antes de escolher estilo, formato ou ferramenta"
relacionados: [apis-e-contratos/02-estilos-de-api-e-criterios-de-escolha, apis-e-contratos/06-descricao-formal-de-contratos, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/16-versionamento-de-api, apis-e-contratos/24-governanca-e-ciclo-de-vida-de-apis, apis-e-contratos/25-antipadroes-e-criterios-de-escolha-em-apis]
---
# Fundamentos de design de API e contrato

## Conceitos

**API como contrato.** Uma API é a superfície pela qual uma parte (consumidor) depende de outra (provedor) sem conhecer sua implementação. Provedor e consumidor são implantados, versionados e mantidos em ritmos diferentes. O contrato é o conjunto de promessas que permite essa independência: o provedor pode mudar por dentro, o consumidor pode continuar funcionando sem coordenação. Se o contrato é vago, toda mudança exige negociação; se é rígido demais, nada pode evoluir.

**Contrato explícito.** É o que o provedor declara e se compromete a manter: operações, formatos de entrada e saída, campos obrigatórios e opcionais, códigos de erro documentados, tipos, limites, garantias (idempotência, ordenação), semântica de cada operação. Idealmente é descrito em um artefato legível por máquina e documentação (ver [descrição formal de contratos](./06-descricao-formal-de-contratos.md)).

**Contrato implícito.** É tudo o que os consumidores conseguem observar e acabam usando sem que esteja prometido: ordem de campos ou de itens de lista, formato textual de mensagens de erro, latência típica, valores de IDs (comprimento, ordenação, previsibilidade), presença de campos extras, comportamento em caso de entrada inválida, campos nunca nulos "na prática", tamanho de página efetivo, ordem dos efeitos colaterais. A lei de Hyrum resume: com usuários suficientes, todo comportamento observável será dependência de alguém. Com consumidores suficientes, o contrato efetivo converge para a implementação. Consequência: o contrato real é a união do explícito com o observável, e o provedor precisa decidir conscientemente o que deixar observável.

**Tipos de compatibilidade** (três eixos independentes):

- **Fonte**: o código do consumidor, ao atualizar a biblioteca cliente, ainda compila e roda.
- **Fio (wire)**: clientes antigos continuam conversando corretamente com servidores novos, incluindo serialização e desserialização.
- **Semântica**: o consumidor continua obtendo os resultados que um desenvolvedor razoável esperaria. Mudança de comportamento visível é quebra mesmo sem alteração de assinatura e mesmo que o comportamento antigo nunca tenha sido documentado; classificar exige julgamento.

**Interface publicada.** Distinção útil de Fowler: o que importa não é público versus privado dentro do código, e sim publicado (usado por código fora do seu controle) versus não publicado. Interface não publicada muda em uma única passada, atualizando todos os chamadores. Interface publicada exige tratamento de compatibilidade, porque você não alcança os chamadores.

**Custo de mudança por público.**

| Público | Quem controla os consumidores | Custo de corrigir erro de design | Consequência |
|---|---|---|---|
| Interna (mesmo time ou produto) | Você | Baixo: migração coordenada, uma passada | Pode evoluir rápido, mas só enquanto a propriedade for única |
| Interna entre times | Parcialmente | Médio: depende de agenda e prioridade alheia | Tratar como parceira quando o outro time não puder migrar no seu prazo |
| Parceiros | Ninguém, mas há relação contratual e canal de comunicação | Alto: exige aviso, prazo e suporte | Contrato escrito, janela de depreciação negociada |
| Pública | Ninguém, número desconhecido | Muito alto, na prática irreversível | Erros ficam "para sempre"; só se adiciona, raramente se remove |

O custo cresce com o número de consumidores porque cada um: (a) depende do comportamento observável, não só do documentado; (b) tem calendário próprio; (c) pode ter parado de ser mantido; (d) amplifica o custo de suporte e de comunicação. O provedor não consegue enumerar quem depende do quê. Uma API pública tem um conjunto desconhecido de consumidores, então a estimativa de impacto de qualquer remoção é "indeterminado".

**API como produto.** O consumidor é cliente: tem jornada (descobrir, entender, integrar, operar, migrar), tem alternativas e paga o custo de aprender e integrar. O produto inclui contrato, documentação, exemplos, mensagens de erro, ambiente de teste, política de mudanças e canal de suporte. Decisões se medem por tempo até a primeira chamada bem-sucedida e por volume de suporte. Efeito mensurável de um bom design: menos chamados de suporte e mais autonomia do consumidor. Um design ruim vira passivo permanente.

**Design orientado ao consumidor.** Parte-se dos casos de uso e objetivos do consumidor, não do modelo interno de dados nem da organização interna de serviços. O modelo interno vaza em nomes de campos, em granularidade das operações, em IDs técnicos, em estados internos e em decomposição do domínio que só faz sentido para quem opera o sistema. A API deve expor capacidades do domínio de forma independente de uma tela ou fluxo específico (reutilizável por muitos consumidores) e, ao mesmo tempo, atender de forma natural os casos de uso reais. Equilíbrio: acoplar a API a um único consumidor a torna inútil para os demais; desacoplá-la totalmente de qualquer caso de uso a torna inutilizável.

**Contrato primeiro versus código primeiro.**

- **Contrato primeiro**: o contrato é projetado e revisado antes da implementação, em artefato versionado no repositório; serve de fonte única de verdade, permite servidor simulado (mock) para validar com consumidores, gera documentação, validação e testes.
- **Código primeiro**: a implementação existe e o contrato é derivado (anotações, reflexão, extração). Rápido para começar; o contrato tende a refletir o modelo interno, a revisão de design acontece tarde e mudanças acidentais de código viram mudanças acidentais de contrato.
- Variante recomendada pela fonte dominante: contrato primeiro que continua sendo a fonte de verdade durante toda a vida da API, com cada mudança passando pelo mesmo ciclo de projeto e feedback. "Fase única de design" é uma ilusão: o design continua enquanto a API evolui. O pior caso é ter duas cópias divergentes do contrato ("duas fontes de mentiras").

**Qualidades de uma boa API** (critérios verificáveis, ver Decisões e Checklist):

- **Consistência**: o mesmo conceito tem o mesmo nome, a mesma forma e o mesmo comportamento em toda a superfície e entre APIs da mesma organização. Esquemas uniformes para a mesma entidade em leitura e escrita; formatos padronizados de erro, de listas, de paginação.
- **Previsibilidade e mínima surpresa**: o comportamento segue o que o usuário esperaria; surpresa justifica esforço extra de implementação e até perda de desempenho.
- **Facilidade de uso correto e dificuldade de uso incorreto**: tipos específicos em vez de textos genéricos, parâmetros que não se confundem, erros reportados cedo e com contexto, poucos parâmetros por operação, ausência de ordem implícita entre chamadas.
- **Pequena, mas completa**: tão pequena quanto possível, mas não menos. Adicionar é barato; remover é quase impossível. Peso conceitual importa mais que volume.
- **Faz uma coisa bem**: funcionalidade fácil de explicar; dificuldade de dar nome é mau sinal.
- **Independente da implementação**: não vazar formato de armazenamento, tipos de erro internos, ajustes de desempenho ou escolhas de algoritmo. Todo parâmetro de ajuste é suspeito.
- **Documentada de forma exaustiva**: cada operação, parâmetro (unidades, formato, propriedade), pré-condição, pós-condição, efeito colateral e erro.
- **Adequada ao público**: um parceiro externo precisa de mais estabilidade e documentação que um consumidor interno do mesmo time.

## Regras

1. **DEVE** tratar como contrato tudo o que um consumidor pode observar, não só o que está documentado, e decidir deliberadamente o que fica prometido. Porque: com consumidores suficientes, comportamento observável vira dependência e qualquer mudança nele pode quebrar alguém.
2. **DEVE** separar por escrito o que é garantido do que é detalhe não garantido (ordem, formato de texto de erro, valores de ID, campos extras, latência). Porque: sem a declaração, o consumidor assume que tudo é garantido; com ela, a quebra de uma suposição proibida é responsabilidade dele.
3. **DEVE** começar o design pelos casos de uso e objetivos do consumidor, escritos como cenários, antes de qualquer modelo de dados ou decomposição interna. Porque: solicitações chegam como soluções propostas; a necessidade real costuma admitir design melhor e mais geral.
4. **DEVE** manter uma única fonte de verdade do contrato, versionada junto ao código, e derivar dela documentação, validação, simulação e testes. Porque: duas cópias do contrato divergem e a divergência só aparece em produção.
5. **DEVE** classificar qualquer mudança em compatível ou incompatível nos três eixos (fonte, fio, semântica) antes de publicá-la, e tratar mudança de comportamento observável como potencialmente incompatível. Porque: quebra semântica não altera assinatura e passa por verificações puramente estruturais. Detalhes em [compatibilidade e evolução de schema](./14-compatibilidade-e-evolucao-de-schema.md).
6. **DEVE** escalar o rigor de design e de gestão de mudança ao público: interno do mesmo time é leve; entre times e parceiros exige revisão e política de depreciação; público exige revisão formal e aprovação para qualquer quebra. Porque: o custo de erro cresce com o número e a opacidade dos consumidores.
7. **DEVE** escrever código de consumo contra o design antes de implementar o provedor (uso real, simulação, protótipo) e manter esse código como exemplo e teste. Porque: surpresas de usabilidade aparecem ao usar, não ao ler a especificação.
8. **DEVERIA** começar com uma especificação curta (uma página) e circulá-la entre o maior número possível de consumidores potenciais, detalhando só conforme a confiança aumenta. Porque: especificação curta é fácil de mudar enquanto a mudança é gratuita.
9. **DEVERIA** manter a superfície pequena: na dúvida, deixar de fora operação, campo ou parâmetro. Porque: adicionar é possível a qualquer momento, remover não.
10. **DEVERIA** projetar capacidades reutilizáveis, independentes de uma tela ou fluxo, e resolver necessidades específicas de um consumidor sem acoplar o contrato comum a ele. Porque: contrato acoplado a um consumidor força os demais a contornar ou duplicar.
11. **DEVERIA** usar um vocabulário único, com o mesmo termo para o mesmo conceito em toda a superfície, e esquemas idênticos para a mesma entidade em todas as operações em que ela aparece. Porque: consistência é o principal fator de aprendizado sem leitura de documentação.
12. **DEVERIA** devolver informação estruturada para tudo que o consumidor possa querer inspecionar, em vez de texto a ser interpretado. Porque: dado só disponível em texto leva o consumidor a analisá-lo e transforma o formato do texto em contrato de fato.
13. **DEVERIA** tratar identificadores como valores opacos na documentação e dizer isso explicitamente. Porque: consumidores que interpretam o conteúdo do ID impedem mudar sua geração.
14. **DEVERIA** declarar na documentação que listas de valores enumerados podem crescer, e que o consumidor deve tolerar valores desconhecidos. Porque: adicionar valor passa a ser mudança compatível; remover continua sendo quebra.
15. **EVITAR** vazar detalhes de implementação (formato de armazenamento, nomes internos de tabelas e serviços, estados internos, parâmetros de ajuste, exceções internas). Porque: confundem o consumidor e tiram a liberdade de trocar a implementação.
16. **EVITAR** especificar demais o comportamento (algoritmo, ordem de processamento, tempo exato). Porque: toda promessa adicional é uma restrição permanente.
17. **EVITAR** deformar o contrato para ganhar desempenho de uma implementação atual. Porque: o problema de desempenho costuma ser resolvido depois; o contrato deformado permanece.
18. **EVITAR** declarar uma API como "interna" para evitar rigor quando já existem consumidores fora do seu controle. Porque: o que define o custo de mudança é quem controla os consumidores, não o rótulo.
19. **EVITAR** expor o modelo interno de dados espelhado (uma operação por tabela ou entidade interna). Porque: acopla consumidores à estrutura de armazenamento e a qualquer reorganização interna.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há ou haverá consumidores fora do seu controle (outros times com agenda própria, parceiros, público) | Contrato primeiro: projetar, revisar com consumidores e simular antes de implementar | Código primeiro é aceitável para consumidor único sob seu controle, desde que o contrato derivado seja revisado como se fosse projetado |
| Já existe código em produção sem contrato | Derivar o contrato do código como ponto de partida, revisá-lo, corrigir inconsistências em mudança planejada e passar a tratá-lo como fonte de verdade | Se o código mudará de qualquer forma, projetar o contrato desejado e migrar |
| Contrato é derivado do código | Revisar o contrato gerado em cada mudança (diff do contrato) como parte do processo de revisão | Sem revisão do diff do contrato, mudanças acidentais viram quebras |
| Consumidor pede campo ou operação específica para sua tela | Recuperar o objetivo por trás do pedido, avaliar se serve a outros consumidores e projetar a capacidade, não o campo | Se o caso é realmente exclusivo, oferecer extensão isolada (operação ou visão dedicada) sem poluir a superfície comum |
| Não há certeza se a funcionalidade é necessária | Deixar de fora | Incluir só com caso de uso concreto de pelo menos um consumidor real |
| Consumidores desconhecidos em número e identidade | Presumir dependência de todo comportamento observável; mudanças só aditivas; quebra só com versionamento e depreciação ([versionamento](./16-versionamento-de-api.md), [depreciação](./17-deprecacao-e-sunset.md)) | Com consumidores enumeráveis e contactáveis, coordenar a migração com prazo e acompanhamento |
| API interna, mesmo time, implantação conjunta | Contrato leve, mudanças coordenadas; ainda assim registrar o contrato | Se as implantações deixam de ser conjuntas, promover o rigor para o nível de API entre times |
| Mudança altera comportamento sem alterar assinatura | Tratar como candidata a quebra; avaliar se um consumidor razoável é afetado; se for, comunicar e versionar | Se for correção de comportamento claramente contrário ao documentado, registrar como correção e avisar |
| Escolha entre estilos de API (recursos, RPC, consulta em grafo) | Ver [estilos de API e critérios de escolha](./02-estilos-de-api-e-criterios-de-escolha.md) | — |
| Vai definir padrões para várias equipes | Padronizar convenções num guia com justificativa e checagem automática (ver [governança](./24-governanca-e-ciclo-de-vida-de-apis.md)) | Sem guia, a consistência depende de revisores e se degrada |

> Nota (posição minoritária): guias de grandes organizações para serviços já em produção priorizam consistência com a API existente do serviço sobre consistência com o guia, para não quebrar consumidores. Outros preferem o guia novo em tudo que é novo. Adote: seguir o guia no que é novo e manter o padrão existente dentro da mesma superfície, até haver oportunidade de migração planejada.

> Nota (posição minoritária): há quem defenda código primeiro para prototipagem e produtos de ciclo curto, pela velocidade. A posição dominante em APIs com consumidores externos é contrato primeiro. O meio-termo comum é prototipar em código descartável e só então formalizar o contrato.

> Nota (posição minoritária): alguns tratam o contrato como imutável e criam um novo serviço a cada mudança (serviços imutáveis). Funciona com disciplina forte, mas multiplica serviços; a maioria prefere evolução compatível com versionamento.

## Checklist

**Ao planejar**

- [ ] Os consumidores (atuais e previstos) estão listados, com quem controla cada um e qual o canal de comunicação?
- [ ] O público está classificado (interno do time, entre times, parceiro, público) e o rigor de mudança correspondente está decidido?
- [ ] Os casos de uso estão escritos como cenários do consumidor, não como operações sobre o modelo interno?
- [ ] Os requisitos foram separados das soluções propostas (o que o consumidor quer alcançar, não o campo que pediu)?
- [ ] Há uma especificação curta circulada com consumidores reais antes da implementação?
- [ ] Existe código de consumo (ou simulação) escrito contra o design antes do provedor?
- [ ] A fonte única do contrato foi escolhida e está no repositório?
- [ ] Está decidido, e escrito, o que é garantido e o que não é (ordem, texto de erro, IDs opacos, campos extras, enumerações extensíveis)?
- [ ] Cada operação, campo e parâmetro tem caso de uso concreto (o que está "por precaução" foi removido)?
- [ ] Vocabulário, esquemas e formatos de erro e de lista seguem o guia ou as APIs existentes da organização?

**Ao revisar**

- [ ] O diff do contrato foi lido e cada mudança classificada nos eixos fonte, fio e semântica?
- [ ] Alguma mudança de comportamento observável, mesmo não documentado, foi tratada como possível quebra?
- [ ] Nenhum detalhe interno (nomes, estados, formatos de armazenamento, erros internos) aparece no contrato?
- [ ] Nomes fazem sentido sem documentação, e o mesmo termo significa a mesma coisa em todo lugar?
- [ ] Um consumidor consegue usar corretamente sem ler a implementação e é difícil usar incorretamente (tipos específicos, poucos parâmetros, sem ordem implícita)?
- [ ] Erros aparecem cedo, com código estável e contexto suficiente para diagnóstico, sem exigir interpretação de texto?
- [ ] Listas vazias são devolvidas como listas vazias, não como ausência ou valor especial que exija tratamento excepcional?
- [ ] A documentação cobre pré-condições, pós-condições, efeitos colaterais, unidades e erros?
- [ ] Existe tempo medido (ou estimado) até a primeira chamada bem-sucedida de um novo consumidor?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consumidor reclama de quebra após mudança "compatível" (ordem de itens, texto de erro, campo extra) | Declarar explicitamente o que não é garantido; tornar comportamento não garantido deliberadamente variável quando o risco de dependência for alto; devolver dado estruturado em vez de texto |
| Nomes e estruturas da API espelham tabelas ou classes internas | Redesenhar a partir dos casos de uso do consumidor; manter mapeamento interno separado |
| Cada tela nova gera operação ou campo novo, e a superfície cresce sem parar | Projetar capacidades reutilizáveis; oferecer composição, filtragem e projeção de campos ([filtragem, ordenação e projeção](./08-filtragem-ordenacao-e-projecao.md)) |
| Contrato derivado do código muda sem ninguém ter pedido | Gerar o contrato em cada compilação e comparar com o versionado; falhar a integração em mudança incompatível não aprovada |
| Contrato escrito e implementação divergem; documentação "está desatualizada" | Fonte única; validar requisições e respostas contra o contrato; testes de aderência ([testes de contrato](../testes-e-qualidade/)) |
| O mesmo conceito tem nomes diferentes em operações diferentes, ou formatos de data, erro e lista variam | Guia de convenções com verificação automática; migrar inconsistências em mudança planejada |
| Operações exigem ordem de chamadas não documentada ou parâmetros que se confundem | Reunir passos em uma operação ou tornar o estado explícito; tipos específicos; objeto de parâmetros nomeados |
| Mais de três ou quatro parâmetros posicionais do mesmo tipo | Parâmetros nomeados e tipos distintos |
| API "interna" com consumidores que o time não conhece | Inventariar consumidores (registro de uso, métricas por cliente); tratar como API entre times ou de parceiros |
| Erro de design descoberto com muitos consumidores e correção é "só trocar" | Expandir e contrair: introduzir o novo desenho ao lado do antigo, migrar com prazo, remover só ao fim (ver [depreciação](./17-deprecacao-e-sunset.md)) |
| Nenhum consumidor real viu a API antes do lançamento | Simulação do servidor e uso real de pelo menos um consumidor antes de congelar |
| Parâmetros de ajuste expostos (tamanho de buffer, algoritmo, tempo de cache) | Remover do contrato; escolher internamente; expor só garantias observáveis |
| Retorno nulo ou código especial para "nenhum resultado" | Devolver coleção vazia ou estado explícito |
| Contrato aprovado como "fase de design" e nunca mais revisto | Cada mudança passa pelo mesmo ciclo de projeto, feedback e revisão |

## Exemplo agnóstico

Ponto de partida errado, a partir do modelo interno, versus ponto de partida correto, a partir do objetivo do consumidor.

```text
# Objetivo do consumidor (cenário):
#   "Como loja, quero cobrar um pedido e saber se foi aprovado, sem conhecer
#    a estrutura interna de cobrança."

# Design a partir do modelo interno (evitar):
  op criar_registro_tabela_cobranca(id_interno_cliente, cod_status_int, flag_x)
  op atualizar_registro_tabela_cobranca(id_registro, cod_status_int)
  op ler_registro_tabela_cobranca(id_registro)
  # vaza: IDs internos, códigos de estado internos, sequência obrigatória
  # (criar -> atualizar -> ler), um consumidor precisa conhecer o processo

# Design a partir do consumidor (preferir):
  op cobrar_pedido(pedido_ref, valor: Dinheiro, meio_pagamento_ref)
     -> Cobranca { id: opaco, estado: ENUM_EXTENSIVEL, motivo?: Motivo }
  op consultar_cobranca(id)
     -> Cobranca
  erros: { codigo: estavel_e_documentado, mensagem: texto_livre_nao_contratual,
           detalhes?: estrutura_para_diagnostico }

# Declaração explícita do contrato:
  garantido:      campos obrigatórios, codigos de erro, semântica de cobrar_pedido
  nao_garantido:  ordem das cobranças em listas sem ordenação declarada,
                  conteúdo textual de mensagem, estrutura interna de id,
                  campos extras em respostas, latência exata
  extensivel:     estado pode ganhar valores; cliente DEVE tolerar valores novos

# Processo:
  1. cenário -> 2. spec de 1 página -> 3. simulação de servidor
  4. consumidor real escreve a integração contra a simulação
  5. ajustar contrato -> 6. implementar -> 7. validar implementação contra contrato
  8. toda mudança volta ao passo 1 com diff de contrato classificado
     em fonte / fio / semântica
```

## Referências

**Livros**

- Arnaud Lauret, *The Design of Web APIs* (2ª ed.), capítulos 2 (capacidades da API e acoplamento ao consumidor), 8 e 9 (design amigável e modelos de dados consistentes) e 16 (guias e governança) — https://www.manning.com/books/the-design-of-web-apis-second-edition — embasa: design orientado ao consumidor, API reutilizável e independente de contexto, consistência e padronização por guias (página oficial da editora; o texto do livro não foi aberto, só descrição e mapa de capítulos).
- Olaf Zimmermann et al., *Patterns for API Design*; JJ Geewax, *API Design Patterns*; James Higginbotham, *Principles of Web API Design* — (não aberto: citado por conhecimento consolidado; capítulos introdutórios sobre papéis, qualidade e design de API) — as regras aqui que dependem deles também estão confirmadas pelas fontes abertas abaixo.

**Artigos/papers**

- Joshua Bloch, *How to Design a Good API and Why it Matters* (slides da palestra) — https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/32713.pdf — embasa: características de uma boa API, processo (requisitos com ceticismo, especificação curta, escrever contra a API cedo), "pequena, mas não menos", independência da implementação, nomes consistentes, documentação, mínima surpresa, falha rápida, acesso programático em vez de texto, parâmetros e retornos apropriados.

**Blogs**

- Hyrum Wright, *Hyrum's Law* — https://www.hyrumslaw.com/ — embasa: comportamento observável vira dependência; contrato implícito converge para a implementação.
- Martin Fowler, *PublishedInterface* — https://martinfowler.com/bliki/PublishedInterface.html — embasa: interface publicada versus não publicada e custo de mudança.
- Phil Sturgeon (APIs You Won't Hate), *API Design-first vs Code-first* — https://apisyouwonthate.com/blog/api-design-first-vs-code-first/ — embasa: variantes de design-first e code-first, fonte única de verdade, simulação antes de codificar, divergência de duas cópias do contrato.

**Sites/guias de referência**

- Google Cloud, *API Design Guide* (índice) — https://docs.cloud.google.com/apis/design — embasa: orientação a recursos, nomes, compatibilidade e versionamento como tópicos de guia.
- Google, *AIP-180: Backwards compatibility* — https://google.aip.dev/180 — embasa: compatibilidade de fonte, fio e semântica; lista de mudanças compatíveis e quebras; mudança de comportamento como quebra.
- Microsoft, *Azure REST API Guidelines* — https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md — embasa: consistência, definição de quebra, partes do contrato (códigos de erro, campos obrigatórios, enumerações extensíveis, IDs opacos) e partes não contratuais.
