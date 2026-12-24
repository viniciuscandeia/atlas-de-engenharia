---
assunto: "construcao-do-zero"
topico: "contratos"
resumo: "Fase 06 da construção do zero: o foco é fixar, antes do primeiro código, as convenções de contrato que quebram consumidores se mudarem depois (estilo, descrição formal, formato de erro, semântica de escrita, idempotência, política de evolução) e o contrato das operações do escopo mínimo e das integrações com terceiros."
quando_ler: "com módulos e decisões de dados fechados, antes de construir o esqueleto e sempre que surgir a primeira fronteira entre o sistema e um consumidor ou fornecedor"
relacionados: [construcao-do-zero/05-decisoes-de-dados, construcao-do-zero/07-esqueleto-ambulante-com-pipeline, construcao-do-zero/09-primeira-fatia-vertical-com-testes, apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/02-estilos-de-api-e-criterios-de-escolha, apis-e-contratos/06-descricao-formal-de-contratos, apis-e-contratos/10-formato-de-erro, apis-e-contratos/12-idempotency-keys, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, integracao-e-legado/04-camada-anticorrupcao, testes-e-qualidade/10-testes-de-contrato]
---
# Fase 06: contratos

## Conceitos

**Foco desta fase.** Fixar as poucas convenções que valem para toda fronteira do sistema e descrever, em artefato legível por máquina, as operações do escopo mínimo. Contrato aqui é toda fronteira em que os dois lados evoluem em ritmos diferentes: a interface entre o servidor e seus clientes (inclusive a própria interface de usuário), as interfaces públicas entre módulos e a fronteira com cada terceiro. Não é projetar a API inteira.

**Por que vem aqui.** Depois da fase 05, porque identificadores, dinheiro e tempo aparecem em todo contrato com a forma já decidida. Antes da fase 07, porque o esqueleto implementa uma operação real pelo contrato e verifica no pipeline que a implementação concorda com a descrição. Convenção mudada depois do primeiro consumidor é mudança incompatível.

**Convenções de mão única e detalhes de mão dupla.**

| Decidir agora (vale para todas as operações) | Pode crescer por adição depois |
|---|---|
| Estilo da interface e onde fica a descrição formal | Novas operações e novos campos opcionais |
| Formato único de erro, com código estável separado da mensagem | Novos códigos de erro |
| Semântica de escrita: criação, atualização, repetição segura | Filtros, ordenação, projeção |
| Paginação de toda coleção que cresce | Tamanhos de página, novos cursores |
| Representação de identificador, dinheiro e tempo no fio | Novos tipos de recurso |
| Política de evolução: só adição; como se trata mudança incompatível | Versões novas, se um dia forem necessárias |
| Onde entra a identidade do chamador e a do cliente | Novos papéis e escopos |

**O que sai pronto.**

| Artefato | Forma mínima |
|---|---|
| Registro de decisão das convenções | Um registro, no formato da fase 04 |
| Descrição formal do contrato | As operações do escopo mínimo, com entradas, saídas e erros, no repositório |
| Tabela de códigos de erro | Código estável, significado, se o cliente pode repetir |
| Interfaces públicas dos módulos | O que cada módulo oferece aos outros; o resto é privado |
| Fronteira com cada terceiro | Interface própria do sistema e tradução para o formato do fornecedor |
| Plano de verificação | Como o pipeline detecta divergência entre descrição e implementação e quebra de compatibilidade |

**Fios que continuam aqui.** Segurança: o contrato define que a identidade do chamador e a do cliente vêm de fonte autenticada, nunca de campo livre do corpo, e que toda operação é autorizada por objeto; a implementação é das fases 07 e 08. Testes: a descrição formal é a fonte dos testes de contrato e de parte dos dados de teste. Operação: o identificador de correlação e o código de erro estável decididos agora são o que torna um incidente diagnosticável na fase 10.

**Iteração.** A descrição formal cresce a cada fatia, sempre por adição. As convenções só mudam por registro de decisão novo.

**Onde está o conhecimento.**

| Tema | Tópico dono |
|---|---|
| O que compõe um contrato, explícito e implícito | [fundamentos de design de API e contrato](../apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato.md) |
| Recursos, RPC, consulta em grafo, eventos: critérios | [estilos de API e critérios de escolha](../apis-e-contratos/02-estilos-de-api-e-criterios-de-escolha.md) |
| Artefato formal como fonte única da verdade | [descrição formal de contratos](../apis-e-contratos/06-descricao-formal-de-contratos.md) |
| Envelope de erro único e código estável | [formato de erro](../apis-e-contratos/10-formato-de-erro.md) |
| Classificar erros para decidir tratamento e retentativa | [taxonomia de erros](../erros-e-validacao/02-taxonomia-de-erros.md) |
| Substituição, atualização parcial, validador de versão | [contrato de escrita e concorrência](../apis-e-contratos/11-contrato-de-escrita-e-concorrencia.md) |
| Chave do cliente que torna a retentativa segura | [idempotency keys](../apis-e-contratos/12-idempotency-keys.md) |
| Mudança compatível e incompatível; consumidor tolerante | [compatibilidade e evolução de schema](../apis-e-contratos/14-compatibilidade-e-evolucao-de-schema.md) |
| Conviver com mudança incompatível | [versionamento de API](../apis-e-contratos/16-versionamento-de-api.md) |
| Isolar o modelo do domínio do modelo de um sistema externo | [camada anticorrupção](../integracao-e-legado/04-camada-anticorrupcao.md) |
| Projetar o lado cliente de uma API que não se controla | [consumo de APIs de terceiros](../integracao-e-legado/06-consumo-de-apis-de-terceiros.md) |
| Verificar compatibilidade entre consumidor e provedor | [testes de contrato](../testes-e-qualidade/10-testes-de-contrato.md) |

## Regras

1. **DEVE** tratar como contrato tudo o que o consumidor consegue observar e declarar o que é garantido. Porque: comportamento observável vira dependência de alguém. Ver [fundamentos de design de API e contrato](../apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato.md).
2. **DEVE** escolher o estilo da interface pelas forças do problema e registrar a alternativa descartada. Porque: estilo errado custa caro depois de publicado. Ver [estilos de API](../apis-e-contratos/02-estilos-de-api-e-criterios-de-escolha.md).
3. **DEVE** manter uma descrição formal do contrato como fonte única, no repositório, revisada como código, e prever a verificação automática de que a implementação concorda com ela. Porque: descrição que não é verificada diverge em silêncio. Ver [descrição formal de contratos](../apis-e-contratos/06-descricao-formal-de-contratos.md).
4. **DEVE** modelar as operações pelo que o consumidor precisa fazer, não pelas tabelas da fase 05. Porque: contrato que espelha o banco expõe o esquema e impede mudá-lo.
5. **DEVE** definir um único formato de erro, com código estável legível por máquina separado da mensagem humana e identificador da ocorrência. Porque: o cliente só ramifica com segurança sobre código estruturado. Ver [formato de erro](../apis-e-contratos/10-formato-de-erro.md).
6. **DEVE** definir como se repete com segurança toda escrita que tem efeito externo ou financeiro, por chave fornecida pelo cliente. Porque: perda de resposta é normal em rede e a repetição cega duplica o efeito. Ver [idempotency keys](../apis-e-contratos/12-idempotency-keys.md).
7. **DEVE** paginar desde a primeira versão toda coleção que cresce. Porque: acrescentar paginação depois quebra consumidores.
8. **DEVE** declarar a política de evolução antes da primeira versão: mudar só por adição, consumidor ignora campo desconhecido, e o caminho para mudança incompatível. Porque: sem política, toda adição vira negociação. Ver [compatibilidade e evolução de schema](../apis-e-contratos/14-compatibilidade-e-evolucao-de-schema.md).
9. **DEVE** pôr cada terceiro atrás de uma interface do próprio sistema, com tradução na borda e comportamento definido para tempo esgotado e resultado desconhecido. Porque: tipo, erro e enumeração do fornecedor não podem vazar para o domínio. Ver [camada anticorrupção](../integracao-e-legado/04-camada-anticorrupcao.md) e [consumo de APIs de terceiros](../integracao-e-legado/06-consumo-de-apis-de-terceiros.md).
10. **DEVE** definir a interface pública de cada módulo e tratar o restante como privado. Porque: é o que mantém possível a divisão futura decidida como adiada na fase 04.
11. **DEVERIA** descrever agora só as operações do escopo mínimo e implementar cada uma na fatia que a entrega. Porque: operação descrita e não usada é contrato sem consumidor que o valide.
12. **DEVERIA** calibrar o rigor ao público do contrato: mesmo time, outro time, parceiro ou público. Porque: o custo do erro cresce com o número de consumidores que não se controla.
13. **EVITAR** versão nova como primeira resposta a uma mudança. Porque: versões vivas são custo permanente; mudança por adição resolve a maioria dos casos. Ver [versionamento de API](../apis-e-contratos/16-versionamento-de-api.md).
14. **EVITAR** contrato de evento, webhook ou mensageria nesta fase se a fase 04 adiou a mensageria. Porque: contrato sem transporte decidido é especulação.

## Decisões

**O que fazer agora e o que adiar**

| Se | Faça | Senão |
|---|---|---|
| o único consumidor é a interface do próprio time, implantada junto | Convenções e descrição formal enxutas; evolução coordenada é aceitável | Rigor de contrato externo: política de evolução, detecção de quebra, aviso de mudança |
| a operação cria cobrança, reserva de recurso ou chama terceiro | Chave de idempotência obrigatória no contrato | Repetição simples basta para leitura e escrita naturalmente idempotente |
| duas pessoas podem alterar o mesmo recurso | Validador de versão na escrita | Última escrita vence, declarado no contrato |
| a coleção pode crescer sem limite | Paginação com tamanho padrão e máximo | Lista simples, com limite declarado |
| o terceiro tem ambiente de teste | Fixar o contrato usado e verificar contra o ambiente de teste no esqueleto | Simulador próprio derivado da documentação, com verificação periódica |
| a operação demora mais que o prazo do cliente | Contrato assíncrono: aceite e consulta de estado | Resposta síncrona |

**Adiado nesta fase, com o gatilho que tira do adiamento**

| Adiado | Gatilho |
|---|---|
| Operações fora do escopo mínimo | A fatia que as entrega entrar em construção |
| Versionamento formal | Primeira mudança incompatível inevitável com consumidor externo |
| Filtros, ordenação e projeção ricos | Necessidade concreta de uma tela ou integração |
| Limites de taxa e quotas no contrato | Primeiro consumidor externo ou primeiro abuso medido |
| Eventos, webhooks e canal em tempo real | Consumidor que precise reagir sem consultar, ou a mensageria sair do adiamento |
| Biblioteca cliente e portal de documentação | Consumidores externos em número que justifique |

**Rigor conforme o porte**

| Contexto | Rigor |
|---|---|
| Protótipo descartável | Nenhum contrato formal; interface direta |
| Produto pequeno (1 a 3 pessoas) | Um registro de convenções, descrição formal das operações do escopo mínimo, interface própria para cada terceiro; cerca de 1 dia |
| Sistema crítico ou regulado | Revisão de design do contrato, testes de contrato dos dois lados, política publicada de mudança e descontinuação, trilha de quem chamou o quê |

## Checklist

**Ao planejar**

- [ ] As decisões de identificador, dinheiro e tempo da fase 05 estão registradas?
- [ ] Os consumidores e os terceiros do escopo mínimo estão listados?
- [ ] Sabe-se quem controla cada consumidor (mesmo time, outro time, externo)?

**Ao revisar (critério para avançar)**

- [ ] As convenções estão em um registro de decisão com alternativa descartada?
- [ ] Toda operação do escopo mínimo está na descrição formal, com entradas, saídas e erros?
- [ ] O formato de erro é único e a tabela de códigos existe?
- [ ] Toda escrita com efeito externo ou financeiro tem regra de repetição segura?
- [ ] Toda coleção que cresce tem paginação?
- [ ] A política de evolução está escrita?
- [ ] Nenhuma operação expõe nome de tabela, chave interna ou tipo de fornecedor?
- [ ] Cada terceiro tem interface própria e comportamento definido para falha e tempo esgotado?
- [ ] Está definido como o pipeline vai verificar implementação contra descrição?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Operações de criar, ler, alterar e apagar para cada tabela | Redesenhar pelas tarefas do consumidor |
| Cada operação devolve erro em um formato | Envelope único com código estável |
| Sucesso no status com a falha no corpo | Status coerente com o resultado |
| Tela repete a cobrança quando a rede oscila | Chave de idempotência na escrita |
| Documento de API escrito à mão depois do código | Descrição formal primeiro, verificada no pipeline |
| Tipos e códigos de erro do provedor de pagamento dentro do domínio | Interface própria com tradução na borda |
| Identificador do cliente lido de campo do corpo da requisição | Derivar da identidade autenticada |
| Contrato completo de 60 operações antes do primeiro código | Cortar para o escopo mínimo |
| "Depois a gente versiona" | Escrever a política de evolução agora, mesmo com uma linha |

## Exemplo agnóstico

Continuação do sistema de locação de equipamentos (ficha no [índice](./INDICE.md)).

```
fase: 06 (dia 9 de 30)
ADR-007  Convenções de contrato
  estilo: orientado a recursos sobre o protocolo web; alternativa descartada: chamadas de procedimento
  descrição formal: arquivo único no repositório; pipeline verifica implementação contra ele
  identidade: usuário e locadora vêm do token autenticado, nunca do corpo
  no fio: identificadores com prefixo (res_, ctr_, eqp_); dinheiro {quantia_centavos, moeda}; datas locais e instantes em formato padrão
  erro: envelope único {codigo, mensagem, ocorrencia, campos[]}
  escrita: toda criação aceita chave de idempotência; alteração exige a versão lida
  evolução: só adição; cliente ignora campo desconhecido; mudança incompatível exige registro de decisão novo

operacoes_do_escopo_minimo (6):
  consultar_disponibilidade(loja, periodo)            -> lista paginada de equipamentos livres
  criar_reserva(equipamento, periodo, locatario)      -> reserva + caução pré-autorizada   [idempotente por chave]
  cancelar_reserva(reserva)                           -> reserva cancelada, caução liberada
  abrir_contrato(reserva)                             -> contrato                           [idempotente por chave]
  registrar_devolucao(contrato, data)                 -> contrato encerrado + cobrança      [idempotente por chave]
                                                         (provedor fora: contrato encerra e a cobrança fica pendente de nova tentativa)
  consultar_contrato(contrato)                        -> contrato com diárias e cobranças

codigos_de_erro:
  periodo_indisponivel   conflito com reserva existente        não repetir
  entrada_invalida       erro por campo                        não repetir
  nao_encontrado         recurso inexistente ou de outra locadora (mesma resposta)   não repetir
  acesso_negado          papel sem permissão                   não repetir
  pagamento_indisponivel provedor fora ou tempo esgotado        repetir com a mesma chave

fronteira_com_terceiros:
  PortaDePagamento: pre_autorizar(valor, chave), capturar(id, valor), liberar(id)
    tradução para o provedor na borda; tempo esgotado = resultado desconhecido -> consultar estado antes de repetir
  identidade: provedor adotado (ADR-003); o sistema só valida o token e lê usuário, locadora e papel

interfaces_publicas_dos_modulos:
  reservas  oferece: verificar_disponibilidade, obter_reserva
  cobranca  oferece: calcular_diarias, registrar_cobranca
```

`nao_encontrado` responde igual para recurso inexistente e para recurso de outra locadora, para que o contrato não revele a existência de dados alheios (Q2).

## Referências

**Livros**

- Arnaud Lauret, *The Design of Web APIs*, 2ª ed. — https://www.manning.com/books/the-design-of-web-apis-second-edition — embasa: projetar a partir das necessidades do consumidor, descrever a API em especificação formal e evoluí-la sem quebrar compatibilidade (aberta só a página da editora, com a descrição do livro; texto não aberto).

**Blogs**

- Brandur Leach, "Designing robust and predictable APIs with idempotency" (Stripe, 2017) — https://stripe.com/blog/idempotency — embasa: a resposta pode se perder depois de o efeito ocorrer; chave única por operação torna a repetição segura; repetir com recuo exponencial e variação aleatória.
- Martin Fowler, "ContractTest" — https://martinfowler.com/bliki/ContractTest.html — embasa: dublê de serviço externo diverge do serviço real e precisa de verificação periódica contra ele, no ritmo de mudança do fornecedor.

**Sites/guias de referência**

- Microsoft, Azure Architecture Center, "Web API design best practices" — https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design — embasa: não espelhar a estrutura interna do banco; cliente e serviço evoluem de forma independente; adicionar campo não quebra cliente que ignora o desconhecido; paginação com limite máximo; abordagem de contrato primeiro; identificação do cliente em API compartilhada por vários clientes.
- IETF, RFC 9457, "Problem Details for HTTP APIs" (2023) — https://www.rfc-editor.org/rfc/rfc9457 — embasa: formato padronizado de erro legível por máquina, com tipo, título, detalhe e instância, e membros de extensão que o cliente deve ignorar se não conhecer.
