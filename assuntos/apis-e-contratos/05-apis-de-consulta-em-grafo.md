---
assunto: apis-e-contratos
topico: apis-de-consulta-em-grafo
resumo: "Como desenhar, executar, proteger e evoluir uma API em que o cliente declara a forma dos dados sobre um schema tipado: tipos, nulabilidade, mutações, conexões, agrupamento de carregamentos, limites de custo, consultas persistidas, erros parciais, evolução sem versões e composição de schemas."
quando_ler: "ao projetar ou revisar uma API de consulta em grafo, ao decidir nulabilidade ou formato de erro de um campo, ao limitar o custo de consultas arbitrárias ou ao depreciar um campo sem versionar o schema"
relacionados: [apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/02-estilos-de-api-e-criterios-de-escolha, apis-e-contratos/06-descricao-formal-de-contratos, apis-e-contratos/08-filtragem-ordenacao-e-projecao, apis-e-contratos/09-paginacao, apis-e-contratos/10-formato-de-erro, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/16-versionamento-de-api, apis-e-contratos/17-deprecacao-e-sunset, apis-e-contratos/18-contrato-de-rate-limiting-e-quotas, apis-e-contratos/24-governanca-e-ciclo-de-vida-de-apis, banco-de-dados/11-acesso-a-dados-pela-aplicacao]
---
# APIs de consulta em grafo

## Conceitos

**Modelo.** Uma API de consulta em grafo expõe um único endpoint e um **schema tipado** que descreve um grafo de objetos. O cliente envia um **documento de consulta** com a forma exata dos dados que quer; a resposta espelha essa forma. O servidor nunca decide quais campos retornar: quem decide é o cliente. Isso elimina over-fetching e under-fetching e reduz viagens de rede, ao custo de mover complexidade para o servidor (execução, custo, segurança, evolução).

**Peças do schema.**

- **Tipo objeto**: conjunto de campos; cada campo tem tipo de saída e pode ter argumentos nomeados.
- **Escalar e enum**: folhas do grafo. Escalares customizados carregam semântica (data-hora, URL); enum representa conjunto fechado de valores.
- **Interface**: contrato de campos comuns com significado semântico. **União**: agrupa tipos sem campos comuns (resultado de busca). O cliente usa fragmentos condicionais por tipo concreto e um campo de nome do tipo para discriminar.
- **Tipo de entrada**: objeto estruturado para argumentos, sem campos com argumentos próprios e separado dos tipos de saída.
- **Raízes de operação**: leitura, escrita (mutação) e, opcionalmente, assinatura. Campos de leitura de raiz podem executar em paralelo; campos de mutação de raiz executam em série, na ordem do documento.

**Nulabilidade.** Todo campo é anulável por padrão. A marca de não-nulo é uma **promessa** ao cliente. Se um campo não-nulo falha, o valor nulo **propaga** ao pai anulável mais próximo, que vira nulo; se não houver pai anulável, a resposta inteira perde os dados. Em listas a nulabilidade vale por nível: lista anulável, elemento anulável, ambos ou nenhum. A linguagem não consegue exigir lista não vazia.

**Execução.** Cada campo é preenchido por um **resolvedor**: função do objeto pai, dos argumentos e de um contexto por requisição que devolve o valor. A execução desce campo a campo; irmãos podem resolver concorrentemente. Resolvedores triviais leem a propriedade homônima do objeto pai.

**Problema de consultas em cascata (N+1).** Se o resolvedor de um campo de objeto filho consulta a fonte de dados uma vez por pai, uma lista de N pais gera 1 + N consultas, e cada nível aninhado multiplica o problema. O resolvedor não enxerga os irmãos, por isso a correção estrutural é o **agrupamento de carregamentos** (ver Regras 11 a 14). Detalhes de N+1 e ORM no acesso ao banco: [banco-de-dados/11-acesso-a-dados-pela-aplicacao](../banco-de-dados/11-acesso-a-dados-pela-aplicacao.md).

**Resposta e erros.** A resposta tem até três chaves: dados, erros e extensões (metadados livres); ao menos dados ou erros está presente. Dois tipos de erro:

- **Erro de requisição**: sintaxe, campo inexistente, tipo de variável errado. Ocorre antes da execução; resposta sem dados.
- **Erro de campo**: falha durante a execução. O campo vira nulo, os demais continuam e a resposta é **parcial**: dados e erros juntos, cada erro com caminho até o campo.

Esta é uma diferença central em relação ao [estilo orientado a recursos](./03-apis-orientadas-a-recursos.md): o status do transporte quase sempre indica apenas que a requisição foi processada, e o sucesso real exige inspecionar a resposta. Formato geral de erro: [10-formato-de-erro](./10-formato-de-erro.md).

**Identidade global de objetos.** Um padrão consolidado: interface de objeto identificável com um único campo de identificador não-nulo, globalmente único, e um campo de raiz que recebe o identificador e devolve o objeto. Dois objetos com o mesmo identificador numa resposta DEVEM ser iguais em todos os campos comuns. Permite recarga e cache normalizado no cliente. Gerência de estado no cliente: [arquitetura-de-clientes](../arquitetura-de-clientes/).

**Conexões.** Padrão de paginação por cursor: o campo retorna um tipo "conexão" com lista de arestas (cada uma com o nó e um cursor opaco) e um objeto de informação de página (existe próxima, existe anterior, primeiro e último cursor). Argumentos: `first`/`after` para frente, `last`/`before` para trás. Paginação em geral: [09-paginacao](./09-paginacao.md).

**Custo.** Como o cliente escolhe a consulta, a mesma API aceita uma consulta barata e outra que devora o servidor. O controle é composto: limite de profundidade, de largura e de tamanho de lista, análise de custo estático, limite de tempo e restrição do conjunto de consultas aceitas (consultas persistidas).

**Consulta persistida.** O documento é registrado no servidor e identificado por um hash do conteúdo; em produção o cliente envia só o identificador e as variáveis. Dois modos: **automático** (o servidor aprende o documento na primeira vez; ganho de banda, sem segurança) e **registrado** (manifesto publicado no build; permite lista de permissão, ou seja, rejeitar o que não está registrado).

**Evolução sem versões.** Como o cliente pede campos explicitamente, adicionar tipos e campos não quebra ninguém. O schema evolui continuamente: adiciona-se o substituto, marca-se o antigo como depreciado, migram-se os clientes com base em dados de uso, remove-se. Ver [14-compatibilidade-e-evolucao-de-schema](./14-compatibilidade-e-evolucao-de-schema.md), [16-versionamento-de-api](./16-versionamento-de-api.md) e [17-deprecacao-e-sunset](./17-deprecacao-e-sunset.md).

**Composição.** Vários serviços, cada um dono de uma fatia do domínio, contribuem com sub-schemas que são compostos em um **grafo único**. Tipos compartilhados (entidades) são ligados por uma chave; um roteador divide a consulta, chama cada serviço e junta o resultado. Uma verificação de composição bloqueia mudanças incompatíveis antes da publicação.

## Regras

**Design do schema**

1. **DEVE** modelar o domínio de negócio, não tabelas, telas nem a API anterior. Porque: o schema vive mais que a tela e o banco; acoplar a eles propaga cada refatoração aos clientes.
2. **DEVE** esconder detalhes de implementação (tabelas de junção, distinções técnicas sem significado de negócio, colunas com nome legado) e nomear campos pelo significado para o usuário. Porque: o grafo é uma abstração; vazamento de implementação torna a mudança interna um quebra-contrato.
3. **DEVE** adicionar campos apenas quando um caso de uso real exigir. Porque: adicionar é seguro e remover é quebra de contrato; o schema cresce por demanda.
4. **DEVE** retornar o objeto relacionado, não a chave estrangeira (`autor: Usuario`, não `autorId`). Só o identificador do próprio objeto aparece como identificador. Porque: o cliente navega o grafo em uma consulta, sem segunda ida à API.
5. **DEVE** fazer os objetos de negócio principais implementarem a interface de objeto identificável, com identificador global único e opaco. Porque: habilita recarga, cache normalizado e consulta por identificador.
6. **DEVERIA** agrupar campos intimamente relacionados em sub-objeto (uma lista de regras e seu indicador de "ativa", por exemplo). Porque: evita estados inválidos e nulabilidade estranha.
7. **DEVERIA** usar enum para conjuntos fechados e escalar customizado para valores com formato definido; **EVITAR** escalar customizado para regra de negócio (nome de usuário). Porque: o escalar move validação para a camada do grafo, mas cada cliente e servidor precisa implementá-lo.
8. **DEVERIA** expor respostas calculadas por regra de negócio no servidor (`temProduto(id)`) e **também** os dados brutos. Porque: evita reimplementar a regra em cada cliente sem impedir usos não previstos. Se o campo calculado não cabe no modelo, o modelo provavelmente está errado.
9. **DEVE** documentar todo tipo e todo campo não óbvio com descrição no schema. Porque: a descrição vira documentação e ajuda de ferramentas, ver [23-documentacao-e-experiencia-do-desenvolvedor](./23-documentacao-e-experiencia-do-desenvolvedor.md).
10. **DEVE** escolher uma convenção de nomes e aplicá-la sem exceção (campos e argumentos em camelCase, tipos em PascalCase, valores de enum em maiúsculas com sublinhado, booleanos com prefixo `é`/`tem`, listas no plural, campos de raiz sem verbo `buscar`). Porque: consistência reduz o custo de aprender e permite lint automático.

**Polimorfismo**

11. **DEVERIA** escolher a forma de polimorfismo pela relação entre os tipos: união quando não há campos comuns; interface simples quando poucos campos comuns representam um comportamento; interface-base apenas se o comportamento comum é complexo e a explosão combinatória é controlável; tipo concreto único com campo de união quando há várias dimensões de variação. Porque: interface-base inchada esconde diferenças e multiplica tipos.

**Execução e agrupamento**

12. **DEVE** resolver relações aninhadas por **carregador agrupado**: cada resolvedor registra a chave que precisa; o carregador acumula as chaves de um mesmo ciclo de execução e faz uma única busca em lote. Porque: transforma 1 + N consultas em 2, independentemente de a lista ter 10 ou 10.000 itens.
13. **DEVE** garantir que a função de lote devolva uma lista com o **mesmo tamanho e a mesma ordem** das chaves recebidas, preenchendo ausentes com valor nulo ou erro. Porque: o carregador casa resultado e chamador por posição; desalinhamento entrega o dado de uma pessoa a outra.
14. **DEVE** criar as instâncias de carregador **por requisição** e nunca compartilhá-las entre requisições. Porque: o cache interno do carregador é memoização da requisição; compartilhar vaza dados entre usuários com permissões diferentes. Cache compartilhado é outro assunto: [escalabilidade-e-performance](../escalabilidade-e-performance/).
15. **DEVERIA** invalidar a entrada do carregador após uma mutação que altera o objeto lido na mesma requisição. Porque: a memoização ficaria com o valor antigo.
16. **DEVERIA** tratar desempenho de forma contínua e orientada por dados: medir resolvedores e consultas reais dos clientes, e otimizar o que o tráfego usa. Porque: o perfil de uso muda a cada release de cliente.
17. **EVITAR** lógica de autorização espalhada dentro dos resolvedores sem camada única. Porque: o campo pode ser alcançado por muitos caminhos do grafo; regra duplicada diverge. Autorização fina: [identidade-e-acesso](../identidade-e-acesso/).

**Nulabilidade**

18. **DEVE** decidir a nulabilidade de cada campo perguntando "o que pode falhar e o nulo é um resultado aceitável?". Porque: o não-nulo é promessa permanente; falha em campo não-nulo derruba o pai.
19. **DEVE** declarar campos que dependem de outro serviço, de banco separado ou de autorização por campo como **anuláveis**. Porque: limita o raio de dano de uma falha a um campo, e a resposta parcial continua útil.
20. **DEVERIA** declarar listas como não-nulas com elementos não-nulos (lista vazia, nunca nula) e booleanos como não-nulos. Usar texto anulável só quando "ausente" e "vazio" têm significados distintos. Porque: o cliente não precisa tratar três estados onde há dois.
21. **DEVE** tratar mudança de nulabilidade como mudança de contrato: tornar uma saída anulável quebra clientes tipados; tornar uma entrada obrigatória quebra chamadores. Porque: geradores de código no cliente fixam a forma.
22. **EVITAR** campo não-nulo na raiz dos resultados que podem falhar. Porque: um único erro zera `dados` por completo.

**Mutações**

23. **DEVE** modelar mutações como **ações de negócio** com verbos do domínio (`publicarColecao`, `despublicarColecao`), não CRUD genérico com um grande "atualizar". Porque: cada ação tem validações, efeitos e permissões próprios.
24. **DEVE** usar um único argumento de entrada (objeto de entrada) e retornar um **tipo de resposta** (payload) próprio de cada mutação, nunca a entidade crua. Porque: o payload aceita campos novos (erros, objetos afetados) sem quebrar.
25. **DEVE** separar, em atualizações, o argumento que seleciona o alvo (normalmente não-nulo) dos dados da mudança. Quando a entrada aceita exatamente uma de várias formas (por identificador ou por código, por exemplo), **DEVERIA** usar objeto de entrada do tipo "um só campo" (OneOf), em vez de vários campos opcionais validados à mão. Porque: evita ambiguidade entre "campo omitido" e "campo a limpar", e o schema passa a dizer que as formas se excluem.
26. **DEVERIA** marcar campos de entrada como obrigatórios só quando a operação é impossível sem eles, preferir tipos fracos (texto) quando o formato é inequívoco mas caro de validar no cliente, e tipos fortes quando o formato é ambíguo mas fácil de validar. Porque: o servidor valida de qualquer forma; obrigatoriedade excessiva trava a evolução.
27. **DEVERIA** aceitar vários itens em mutações de relacionamento (adicionar ou remover vários produtos de uma coleção). Porque: o caso comum é em lote. Concorrência e lote em geral: [11-contrato-de-escrita-e-concorrencia](./11-contrato-de-escrita-e-concorrencia.md); repetição segura: [12-idempotency-keys](./12-idempotency-keys.md).
28. **DEVERIA** prefixar o nome das mutações com o objeto (`colecaoCriar`) ou adotar verbo-primeiro de forma consistente. Porque: agrupar facilita descoberta em schemas grandes.
29. **DEVE** lembrar que campos de mutação na raiz executam em série, mas campos aninhados de uma mutação não. Porque: efeitos colaterais dependentes de ordem devem estar em campos de raiz distintos ou dentro de uma só mutação.

**Erros**

30. **DEVE** retornar falhas de negócio esperadas (validação, conflito, regra violada) como **dados tipados** no payload da operação (lista de erros do usuário com campo e mensagem, ou união de resultado com tipos de erro) e reservar o mecanismo de erros da resposta para falhas inesperadas (infraestrutura, bug, indisponibilidade). Porque: o cliente trata erro de negócio com código normal e não precisa interpretar texto.
31. **DEVE** fazer a maioria dos campos do payload de mutação ser anulável, exceto os sempre disponíveis mesmo na falha. Porque: em caso de erro o objeto resultante não existe.
32. **DEVE** incluir no erro de execução ("erro de campo" nas edições antigas da especificação) mensagem, caminho e um código estável legível por máquina em extensões; **NÃO DEVE** vazar rastros, SQL ou nomes internos em produção. Porque: o código é o contrato de tratamento; detalhes internos ajudam atacantes a inferir o schema.
33. **DEVE** documentar ao cliente que uma resposta com erros e dados é válida e deve ser consumida como parcial. Porque: clientes que descartam a resposta ao ver erros jogam fora dados corretos.
34. **EVITAR** devolver sempre sucesso no transporte quando a requisição inteira é inválida: erro de requisição (sintaxe, validação, autenticação ausente) DEVERIA usar o código de falha apropriado do transporte. Porque: balanceadores, monitoramento e retentativas dependem dele.

**Paginação**

35. **DEVE** paginar todo campo de lista potencialmente grande ou ilimitado por conexões; listas pequenas, limitadas e estáticas podem ser listas simples. Porque: sem paginação um campo devolve dados sem teto, o que é vetor de negação de serviço.
36. **DEVE** tratar o cursor como **opaco**: o servidor o gera; o cliente só o devolve. Porque: permite trocar a estratégia de paginação sem quebrar clientes.
37. **DEVE** manter a ordenação estável entre páginas, exigir um limite máximo no argumento de tamanho e rejeitar valores negativos. Porque: páginas inconsistentes duplicam ou perdem itens; tamanho sem teto anula o limite de custo.
38. **EVITAR** combinar argumentos para frente e para trás na mesma chamada. Porque: o resultado e os indicadores de página ficam confusos. Quando o servidor não consegue calcular barato "existe anterior" ao paginar para frente, pode devolver falso; documente isso.

**Limites de custo e proteção**

39. **DEVE** aplicar em camadas: limite de tempo por requisição, limite de profundidade (e outro, menor, para aninhamento de listas), limite de largura (campos de raiz e apelidos por documento), tamanho máximo de página, análise de custo por requisição e limite de taxa orçado em custo. Porque: cada camada cobre uma forma de abuso que as outras deixam passar.
40. **DEVE** rejeitar a consulta por profundidade e custo **antes** de executar. Porque: custo depois da execução já foi gasto.
41. **DEVE** calcular o custo estático supondo o tamanho máximo de cada lista: o argumento de tamanho informado, o valor padrão se omitido, ou um teto declarado no schema. Porque: sem limite de lista conhecido a estimativa é inútil. Exemplo: 50 itens com 10 filhos cada contam 50 + 500 nós.
42. **DEVERIA** cobrar custo por pontos em janela de tempo (consultas caras gastam mais do orçamento), expor o custo ao cliente em campo de extensão e permitir estimá-lo antes de rodar. Porque: o limite por número de requisições trata igual uma consulta barata e uma que custa mil vezes mais. Contrato de limites: [18-contrato-de-rate-limiting-e-quotas](./18-contrato-de-rate-limiting-e-quotas.md).
43. **DEVERIA** usar o custo dinâmico (contagem durante a execução) para abortar ao ultrapassar o teto e o custo pós-resposta para ajustar o orçamento com precisão. Porque: estático dá um limite superior, dinâmico dá a realidade.
44. **DEVERIA** desabilitar introspecção em produção quando a API não é pública e **DEVE** mascarar mensagens de erro de validação. Porque: reduz a descoberta do schema, mas é segurança por obscuridade: não substitui lista de permissão e autorização.

**Consultas persistidas**

45. **DEVERIA**, para clientes próprios, usar consultas persistidas **registradas** no build com lista de permissão; o servidor executa só documentos conhecidos. Porque: elimina consulta arbitrária e dispensa análise de custo no caminho quente, além de reduzir banda.
46. **DEVERIA** introduzir a lista de permissão em fases: aceitar identificadores, depois modo de auditoria (registrar o que não está registrado), depois rejeitar o desconhecido, depois só identificadores. Porque: bloquear sem ver o tráfego derruba clientes legítimos.
47. **DEVE** manter o limite de custo mesmo com lista de permissão em APIs que têm clientes externos. Porque: a lista de permissão não serve a API pública, em que terceiros precisam escrever suas próprias consultas.
48. **NÃO DEVE** tratar o nome do cliente (cabeçalho livre) como identidade; usar credencial verificável. Porque: qualquer chamador pode forjá-lo.
49. **EVITAR** modo automático quando o objetivo é segurança. Porque: ele aprende qualquer documento enviado, então só reduz banda.

**Evolução**

50. **DEVE** preferir mudanças **aditivas**: novos campos, tipos, mutações e argumentos opcionais com padrão que preserve o comportamento. Porque: clientes antigos nunca pedem o que não conhecem.
51. **DEVE** classificar cada mudança: **segura** (adicionar campo; tornar entrada opcional), **perigosa** (adicionar valor de enum, adicionar implementação de interface ou membro de união: clientes podem não tratar o desconhecido) e **quebra** (remover ou renomear, mudar tipo, tornar argumento obrigatório, tornar anulável uma saída não-nula). O inverso, tornar não-nula uma saída anulável, não quebra o cliente que já tratava o nulo, mas **DEVERIA** ser classificado como perigoso: a partir daí a falha do campo anula o pai (regra 18). Porque: o veredito automático em CI depende dessa classificação.
52. **DEVE** executar o ciclo: adicionar substituto, marcar o antigo como depreciado com motivo e caminho de migração, manter o antigo funcional (delegando ao novo), migrar, remover. Porque: depreciar sem substituto deixa o cliente sem saída.
53. **DEVE** medir o uso de cada campo depreciado por cliente (log de operações e contador no resolvedor) e remover só com uso zero ou abaixo de limite acordado, com janela de observação longa (a prática comum é cerca de 30 dias). Porque: remover por calendário e não por uso quebra clientes silenciosos.
54. **DEVE** rodar detecção de mudança incompatível em CI a cada alteração do schema e exigir aprovação manual para uma quebra intencional. Porque: o schema é o contrato, ver [06-descricao-formal-de-contratos](./06-descricao-formal-de-contratos.md).
55. **DEVERIA** orientar clientes a tratar valor de enum desconhecido de forma segura (valor-padrão). Porque: adicionar valor é "perigoso" por construção.
56. **EVITAR** versionar o schema inteiro (`v2`) como primeira resposta. Porque: o modelo foi desenhado para evitar; reserve nova versão para ruptura de domínio. Ver [16-versionamento-de-api](./16-versionamento-de-api.md).

**Composição**

57. **DEVE** manter **um só grafo** para a organização, com implementação distribuída entre equipes, e um registro único e autoritativo do schema. Porque: vários grafos por equipe forçam o cliente a conhecer a topologia interna.
58. **DEVE** atribuir cada tipo e campo a um serviço dono, ligar entidades compartilhadas por chave e verificar a composição em CI antes de publicar. Porque: duas equipes definindo o mesmo campo de modo incompatível só aparecem na produção sem a verificação.
59. **DEVERIA** separar a camada do grafo (roteador e composição) da camada de serviços, em vez de embutir a funcionalidade do grafo em cada serviço. Porque: preocupações transversais (custo, autenticação, log) ficam em um ponto.
60. **DEVERIA** começar com um schema monolítico e tratá-lo como o primeiro sub-schema ao decompor. Porque: composição exige roteador, registro e pessoas para operá-los; só vale com várias equipes independentes.
61. **DEVE** registrar em log estruturado toda operação (identificador do documento, cliente, campos, custo, duração, erros). Porque: é a fonte para decidir depreciação, otimização e abuso.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Vários clientes com necessidades de dados diferentes, telas que agregam muitas entidades | Considerar API em grafo | Estilo orientado a recursos ou RPC: ver [02-estilos-de-api-e-criterios-de-escolha](./02-estilos-de-api-e-criterios-de-escolha.md) |
| Lista pode crescer sem limite ou é ordenada por critério variável | Conexão com cursor opaco e teto de tamanho | Lista simples se pequena, limitada e estática |
| Campo vem de outro serviço, banco separado ou tem autorização própria | Anulável | Não-nulo só se a falha deve derrubar o pai |
| Campo sempre existe e nenhuma falha de dependência o afeta (identificador, tipo) | Não-nulo | Anulável por dúvida |
| Falha esperada de negócio em mutação | Erro como dado no payload (lista de erros ou união de resultados) | Erro de campo só para falha inesperada |
| Cliente precisa distinguir vários tipos de erro de negócio | União de resultado com tipos de erro específicos | Lista genérica de erros do usuário com campo e mensagem |
| Tipos relacionados sem campos comuns | União | Interface se há comportamento comum |
| Variação em várias dimensões independentes | Tipo único com campo de união | Interface-base (cuidado com explosão combinatória) |
| API só de clientes próprios | Consultas persistidas registradas com lista de permissão | API pública: análise de custo, profundidade, limite de taxa por pontos |
| Quer só reduzir banda | Modo automático | Registrado se também quer restringir |
| Clientes externos escrevem consultas livres | Custo estático e limite de taxa orçado em custo | Consulta persistida |
| Resolvedor chama a fonte uma vez por item de lista | Carregador agrupado por requisição | Busca antecipada com junção apenas se o campo é sempre pedido |
| Uma equipe, um domínio | Schema monolítico | Composição só com várias equipes independentes e infraestrutura para operá-la |
| Mudança aditiva | Publicar | Dependendo do tipo: depreciar e migrar |
| Mudança quebra | Substituto, depreciar, medir uso, remover | Ruptura total de domínio: avaliar nova API versionada |
| Entrada precisa distinguir "omitido", "nulo" e "valor" | Documentar a semântica ou usar indicador explícito (`limparBio`) | Campo único ambíguo |
| Entrada aceita exatamente uma entre várias formas | Objeto de entrada OneOf, com cada forma em um campo | Vários campos opcionais com validação no servidor, só se as ferramentas dos clientes não suportarem OneOf |

> Nota (posição minoritária): parte da comunidade prefere nulabilidade **semântica**: declarar mais campos como não-nulos (comunicando que o nulo só ocorre por erro) e deixar o cliente tratar o erro de execução, em vez de anular "por segurança". O argumento é que o nulo anulável induz verificações inúteis. A posição dominante, adotada aqui, é anular campos que dependem de falhas externas. Há também uma proposta de marca "não-nulo semântico" que separa as duas intenções. Outra divergência: erros de negócio como união tipada versus lista genérica de erros do usuário; ambas são aceitáveis, a união é mais precisa e a lista é mais simples de evoluir.

> Nota (posição minoritária): mutações com nome noun-first ou verb-first dividem equipes; o essencial é a consistência.

## Checklist

**Ao planejar**

- [ ] Os tipos foram esboçados a partir do domínio, antes de campos, nomes e nulabilidade.
- [ ] Nenhum tipo ou campo espelha tabela, tela ou nome legado.
- [ ] Há convenção de nomes escrita e lint automático.
- [ ] Cada campo tem decisão explícita de nulabilidade, com a fonte da falha anotada.
- [ ] Toda lista foi classificada: paginada por conexão ou pequena e limitada.
- [ ] Mutações são ações de negócio, com entrada única e payload próprio.
- [ ] A política de erro (negócio como dado; inesperado em erros de execução; códigos estáveis) está definida.
- [ ] A estratégia de carregamento agrupado por requisição está decidida para toda relação.
- [ ] Os limites de profundidade, largura, página, custo, tempo e taxa estão definidos antes de abrir a API.
- [ ] Há decisão sobre consultas persistidas e lista de permissão por tipo de cliente.
- [ ] Há registro único de schema, dono por campo, verificação de composição e detecção de quebra em CI.
- [ ] O log estruturado de operações e o rastreio de uso por campo e por cliente existem.

**Ao revisar**

- [ ] Nenhum campo não-nulo depende de outro serviço ou de autorização por campo.
- [ ] Nenhum campo de lista sem limite de tamanho; todo argumento de tamanho tem teto.
- [ ] Nenhum resolvedor consulta a fonte por item sem passar por carregador agrupado.
- [ ] Carregadores são criados por requisição; a função de lote preserva tamanho e ordem.
- [ ] Mutações não devolvem a entidade crua e não expõem CRUD genérico.
- [ ] O cursor é opaco e a ordenação é estável.
- [ ] Erros de produção não vazam rastros nem detalhes internos; cada um tem código estável.
- [ ] O cliente trata resposta parcial (dados e erros juntos).
- [ ] Toda mudança no schema foi classificada (segura, perigosa, quebra) e a CI passou.
- [ ] Todo campo depreciado tem substituto, motivo, prazo e medida de uso.
- [ ] O identificador de objeto é global, opaco e recarregável pelo campo de raiz.
- [ ] Nenhuma regra de autorização está duplicada nos resolvedores sem camada única.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Schema com `usuario_id`, tabelas de junção ou um tipo por tela | Remodelar pelo domínio; retornar objetos, não chaves |
| Número de consultas ao banco cresce com o tamanho da lista | Carregador agrupado por requisição |
| Carregador singleton compartilhado entre requisições | Instância por requisição; limpar após mutação |
| Função de lote devolve resultado em outra ordem ou com tamanho diferente | Reordenar e preencher ausentes com nulo ou erro |
| Uma falha em um campo secundário zera toda a resposta | Tornar o campo anulável; não propagar por campos não-nulos |
| Tudo é não-nulo "para simplificar o cliente" | Anular campos dependentes de falha externa |
| Tudo é anulável sem critério | Revisar campo a campo; listas e booleanos não-nulos |
| Mutação `atualizarX` com dezenas de campos opcionais | Dividir em ações de negócio |
| Mutação devolve a entidade crua | Payload próprio com erros e campos anuláveis |
| Erro de validação aparece só como texto no erro de execução | Erro tipado com campo e código no payload |
| Cliente descarta toda resposta que tem `erros` | Consumir como parcial e tratar por caminho |
| Cliente interpreta ou monta o cursor | Cursor opaco; devolver só o que o servidor gerou |
| Lista sem teto de `first` | Teto de página e custo estático |
| Consulta com 100 apelidos do mesmo campo | Limite de largura por documento |
| Limite de requisições por minuto trata igual qualquer consulta | Orçamento em pontos de custo |
| API pública só com lista de permissão | Custo, profundidade e taxa para terceiros |
| Lista de permissão ativada sem período de auditoria | Fases: identificadores, auditoria, rejeição |
| Nome do cliente em cabeçalho usado como identidade | Credencial verificável |
| Introspecção desligada como única defesa | Lista de permissão, custo e autorização |
| Campo removido por calendário, sem medir uso | Medir uso por cliente e remover quando for zero |
| Valor de enum novo derruba cliente antigo | Cliente com valor-padrão; tratar como mudança perigosa |
| `v2` do schema inteiro por uma mudança pontual | Mudança aditiva e depreciação |
| Cada equipe publica seu grafo separado | Grafo único, implementação distribuída |
| Dois serviços definem o mesmo campo de forma incompatível | Dono por campo e verificação de composição |
| Todos os campos do grafo repetem a mesma checagem de acesso | Camada única de autorização |

## Exemplo agnóstico

Schema neutro (sintaxe de descrição de tipos genérica), para uma loja com coleções e produtos:

```
interface Identificavel { id: ID! }              # global, opaco

type Colecao implements Identificavel {
  id: ID!
  titulo: String!
  regras: RegrasDaColecao!                       # sub-objeto, sem join exposto
  produtos(primeiros: Int!, apos: Cursor,
           ordem: OrdemProduto = MAIS_RECENTES): ConexaoDeProduto!
  temProduto(produto: ID!): Boolean!             # regra calculada no servidor
}

type Produto implements Identificavel {
  id: ID!
  titulo: String!
  estoque: Estoque                               # anulável: outro serviço
  colecoes(primeiras: Int!, apos: Cursor): ConexaoDeColecao!
  precoAntigo: Preco @depreciado("Use preco.original; remoção após 2027-06-01")
}

type ConexaoDeProduto { arestas: [ArestaDeProduto!]!  infoDePagina: InfoDePagina! }
type ArestaDeProduto  { no: Produto!  cursor: Cursor! }

input PublicarColecaoEntrada { colecao: ID!  canais: [ID!]! }
type  PublicarColecaoPayload { colecao: Colecao  errosDoUsuario: [ErroDoUsuario!]! }
type  ErroDoUsuario { campo: [String!]  mensagem: String!  codigo: CodigoDeErro! }

type Raiz {
  no(id: ID!): Identificavel
  colecao(id: ID!): Colecao
}
type Mutacoes {
  colecaoPublicar(entrada: PublicarColecaoEntrada!): PublicarColecaoPayload!
  colecaoDespublicar(entrada: DespublicarColecaoEntrada!): DespublicarColecaoPayload!
}
```

Resolvedor com carregamento agrupado, em pseudocódigo:

```
// uma instância por requisição; a chave leva todos os argumentos que mudam o resultado
carregarProdutos = novoCarregador(lote(chaves) {   // chave = (colecaoId, ordem, apos, primeiros), por valor
  para cada grupo de chaves com a mesma (ordem, primeiros):
    linhas do grupo =
      SELECT * FROM (
        SELECT k.indice, p.*,
               ROW_NUMBER() OVER (PARTITION BY k.indice ORDER BY <ordem>, p.id) AS posicao
        FROM chaves_do_grupo k
        JOIN produto_colecao pc ON pc.colecao_id = k.colecao_id
        JOIN produto p          ON p.id = pc.produto_id
        WHERE k.apos IS NULL OR <p vem depois de k.apos na mesma ordem>
      ) WHERE posicao <= primeiros + 1             // limite por coleção, no banco
  return chaves.map(k => linhasDaChave(k) ?? [])   // mesmo tamanho e ordem das chaves
})

resolver Colecao.produtos(colecao, args, ctx):
  validar(args.primeiros entre 1 e 100)            // teto de página
  linhas = ctx.carregarProdutos.carregar((colecao.id, args.ordem, args.apos, args.primeiros))
  return conexao(linhas.primeiras(args.primeiros), temProxima = tamanho(linhas) > args.primeiros)
```

Relação paginada só pode ser agrupada com limite por grupo no banco. Buscar todos os filhos com `IN` e cortar em memória lê a coleção inteira, e o custo estático deixa de valer.

Pipeline de entrada de uma consulta:

```
receber(documentoOuIdPersistido, variáveis)
  se id: doc = registro.buscar(id) ?? rejeitar("desconhecido")
  validar(doc, schema)                            // erro de requisição, sem dados
  verificar profundidade <= 10, aninhamento de listas <= 3, apelidos <= 20
  custo = estimar(doc, variáveis)                 // lista = tamanho máximo
  se custo > TETO_POR_REQUISICAO: rejeitar
  se !orcamento(cliente).debitar(custo): rejeitar com sinal de limite
  executar com prazo; falha em campo => nulo + erro com caminho e código
  registrar(idDoc, cliente, campos, custo, duração, erros)
```

Resposta parcial:

```
{ dados: { colecao: { titulo: "Verão",
                      produtos: { arestas: [ { no: { titulo: "Camisa", estoque: null } } ] } } },
  erros: [ { mensagem: "Serviço de estoque indisponível",
             caminho: ["colecao","produtos","arestas",0,"no","estoque"],
             extensoes: { codigo: "DEPENDENCIA_INDISPONIVEL" } } ] }
```

Ciclo de depreciação: (1) publicar `preco.original`; (2) marcar `precoAntigo` com motivo e data; (3) fazer `precoAntigo` delegar ao novo; (4) medir uso por cliente por 30 dias; (5) remover quando o uso for zero.

## Referências

**Livros**

- Marc-André Giroux, *Production Ready GraphQL*, capítulos de schema design, desempenho e segurança, ferramentas e arquitetura (descrição oficial do conteúdo; sumário completo e capítulos não abertos) — https://book.productionreadygraphql.com — embasa: escopo do design de schema orientado a casos de uso, segurança, evolução e arquitetura (gateway, composição). (não aberto: citado por conhecimento consolidado, capítulos de schema design e de desempenho e segurança; confirmado pelas fontes abertas abaixo)

**Artigos/papers**

- GraphQL Cursor Connections Specification — https://relay.dev/graphql/connections.htm — embasa: conexões, arestas, informação de página, cursor opaco, ordem estável, argumentos para frente e para trás, casos limite.
- GraphQL Specification (edição de setembro de 2026) — https://spec.graphql.org/September2026/ — embasa: tipo não-nulo, erros de requisição e de execução ("erro de campo" em edições antigas), objetos de entrada OneOf, entrada nula, raízes de operação, introspecção.
- GraphQL Cost Specification (rascunho da comunidade) — https://ibm.github.io/graphql-specs/cost-spec.html — embasa: peso, tamanho de lista, argumentos de fatiamento, custo estático, dinâmico e pós-resposta.

**Blogs**

- Principled GraphQL — https://principledgraphql.com/ — embasa: grafo único, implementação federada, registro de schema, schema abstrato orientado à demanda, desempenho iterativo, controle de acesso e demanda, log estruturado, separação da camada do grafo.
- Shopify GraphQL Design Tutorial — https://github.com/Shopify/graphql-design-tutorial/blob/master/TUTORIAL.md — embasa: domínio antes de tabelas e telas, adição cuidadosa de campos, nulabilidade de listas e booleanos, objetos em vez de chaves, mutações como ações de negócio, entrada e payload, lista de erros do usuário, polimorfismo.

**Sites/guias de referência**

- graphql.org, Schema — https://graphql.org/learn/schema/ — embasa: tipos, nulabilidade por nível de lista, interfaces, uniões, tipos de entrada, escalares.
- graphql.org, Execution — https://graphql.org/learn/execution/ — embasa: resolvedores, execução campo a campo, mutações em série, resolvedores assíncronos.
- graphql.org, Response — https://graphql.org/learn/response/ — embasa: dados, erros, extensões, resposta parcial, erros de requisição e de campo.
- graphql.org, Best Practices — https://graphql.org/learn/best-practices/ — embasa: índice de práticas (versionamento, paginação, cache, identificação).
- graphql.org, Schema Design — https://graphql.org/learn/schema-design/ — embasa: evolução sem versões, nulabilidade por padrão e propagação.
- graphql.org, Naming Conventions and Design Standards — https://graphql.org/learn/naming-design/ — embasa: convenções de nome, payloads, nulabilidade de listas e entradas, escalares, antipadrões.
- graphql.org, Schema Change Management — https://graphql.org/learn/governance-versioning/ — embasa: mudanças seguras, perigosas e quebras (inclui tornar anulável uma saída não-nula; não classifica o inverso), ciclo de depreciação, rastreio de uso, detecção em CI.
- graphql.org, Security — https://graphql.org/learn/security/ — embasa: profundidade, complexidade, taxa, documentos confiáveis, limites de paginação e largura, introspecção.
- graphql.org, Global Object Identification — https://graphql.org/learn/global-object-identification/ — embasa: interface de objeto identificável, campo de raiz de recarga, unicidade e campos plurais.
- graphql.org, Federation — https://graphql.org/learn/federation/ — embasa: sub-schemas, entidades e chaves, composição, roteamento, quando usar.
- DataLoader (repositório oficial) — https://github.com/graphql/dataloader — embasa: agrupamento por ciclo de execução, memoização por requisição, regras da função de lote, instância por requisição.
- GitHub Docs, rate limits e node limits da API em grafo — https://docs.github.com/en/graphql/overview/rate-limits-and-node-limits-for-the-graphql-api — embasa: obrigatoriedade e teto do argumento de tamanho, contagem de nós, limite de taxa por pontos.
- Apollo GraphOS, persisted queries — https://www.apollographql.com/docs/graphos/platform/security/persisted-queries — embasa: consulta persistida automática versus registrada, lista de permissão, fases de adoção, limitações.
