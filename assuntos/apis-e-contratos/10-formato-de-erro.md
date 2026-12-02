---
assunto: apis-e-contratos
topico: formato-de-erro
resumo: "Como a API comunica falhas ao consumidor: envelope de erro único, código estável legível por máquina separado da mensagem humana, erros por campo, sinal de retentabilidade, correlação e evolução do catálogo como contrato."
quando_ler: "ao definir o corpo de resposta de falha de uma API nova, ao padronizar erros entre serviços, ao adicionar um código de erro ou ao decidir o que o cliente deve fazer diante de uma falha"
relacionados: [apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/03-apis-orientadas-a-recursos, apis-e-contratos/11-contrato-de-escrita-e-concorrencia, apis-e-contratos/12-idempotency-keys, apis-e-contratos/13-operacoes-de-longa-duracao, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/18-contrato-de-rate-limiting-e-quotas, apis-e-contratos/20-comunicacao-em-tempo-real-com-o-cliente, apis-e-contratos/21-design-de-sdk, erros-e-validacao, resiliencia-e-tolerancia-a-falhas, observabilidade-e-operacao, seguranca-por-design]
---
# Formato de erro no contrato

## Conceitos

**Erro como parte do contrato.** A resposta de falha é tão contratual quanto a de sucesso. O consumidor escreve código que se ramifica sobre ela: decide se tenta de novo, se mostra mensagem ao usuário, se corrige um campo, se abre chamado de suporte. Tudo o que o código do consumidor lê passa a ser interface pública e só muda com as regras de compatibilidade ([14](./14-compatibilidade-e-evolucao-de-schema.md)).

**Três públicos, três campos distintos.** Um erro serve a (1) o código do cliente, que precisa de um identificador estável e enumerável; (2) o desenvolvedor, que precisa de explicação específica da ocorrência; (3) o suporte e a operação, que precisam de um identificador para achar a requisição nos registros. Misturar os três em um único texto livre obriga o cliente a analisar texto, e analisar texto quebra a cada reformulação de mensagem.

**Camadas de sinalização.**

| Camada | Quem lê | Função | Estabilidade |
|---|---|---|---|
| Código de status do protocolo | Intermediários, bibliotecas genéricas, clientes simples | Classe grossa: culpa do cliente, culpa do servidor, autenticação, conflito, limite | Estável; semântica definida pelo protocolo |
| Código de erro da aplicação (tipo) | Código do cliente | Identifica a condição específica e permite ramificar | Contratual: não muda de significado |
| Mensagem curta e detalhe | Humanos (desenvolvedor, às vezes usuário final) | Explica e orienta a correção | Não contratual (exceto regras de localização) |
| Metadados estruturados | Código do cliente e humano | Parâmetros da ocorrência (limite, campo, valor aceito) sem precisar analisar texto | Chaves publicadas são contratuais |
| Identificador de ocorrência/correlação | Suporte e operação | Ligar a resposta ao registro do servidor | Único por ocorrência |

**Código de status não basta.** Dezenas de condições distintas compartilham "requisição inválida" ou "conflito". O código de status classifica; o código de erro da aplicação especifica. Em contrapartida, o código de erro não substitui o status: intermediários (proxies, balanceadores, caches, bibliotecas de retentativa, monitoramento) só entendem o status.

**Formato padronizado de detalhes de problema.** O padrão aberto dominante para APIs sobre o protocolo web define um objeto com cinco membros: `type` (URI que identifica o tipo do problema, identificador primário), `status` (cópia do código de status), `title` (resumo curto e constante por tipo), `detail` (explicação da ocorrência) e `instance` (identificador da ocorrência), mais membros de extensão livres. Clientes devem ignorar extensões desconhecidas, o que permite evolução. Outros guias usam estruturas equivalentes com nomes diferentes (`code`, `message`, `target`, `details`, lista `errors`, `reason`+`domain`+`metadata`). A forma varia; o conjunto de responsabilidades é o mesmo.

**Erro por campo.** Falha de validação com vários campos inválidos precisa devolver uma lista de violações, cada uma com localização do problema (ponteiro para o campo), código da regra violada e mensagem. A validação em si (forma, semântica) é tratada em [../erros-e-validacao/](../erros-e-validacao/); aqui interessa apenas como ela aparece no contrato.

**Retentabilidade.** Dizer ao cliente se vale tentar de novo, e quando, é função do contrato de erro. A política de retentativa (backoff, jitter, orçamento) pertence a [../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/); o contrato só precisa expor o sinal de forma inequívoca.

## Regras

### Estrutura e envelope

1. **DEVE** usar um único formato de erro em toda a API (todos os endpoints, todos os serviços atrás do mesmo gateway), inclusive para erros gerados por infraestrutura (rota inexistente, limite excedido, falha de autenticação, corpo malformado). Porque: um cliente com dois parsers de erro tem sempre um caminho sem tratamento.
2. **DEVE** servir o corpo de erro com um tipo de mídia próprio e identificável (formato padronizado de detalhes de problema, quando em protocolo web), distinto do tipo de mídia de sucesso. Porque: o cliente decide como interpretar o corpo antes de analisá-lo.
3. **DEVE** preferir um formato padronizado aberto (formato padronizado de detalhes de problema) a inventar um. Porque: bibliotecas, gateways e ferramentas de observabilidade já o entendem; inventar custa integração em cada consumidor.
4. **DEVE** incluir em todo erro: código de erro estável da aplicação, mensagem humana curta e identificador da ocorrência. **DEVERIA** incluir link de documentação do código. Porque: são os três públicos da seção Conceitos.
5. **DEVE** repetir no corpo o código de status do protocolo e mantê-lo idêntico ao status real da resposta. Porque: intermediários podem reescrever o status; a divergência torna o corpo ambíguo. Quando houver divergência, o status do protocolo prevalece para fins de roteamento e retentativa.
6. **DEVE** usar o código de status correto da classe correta (4xx para falha atribuível ao cliente, 5xx para falha do servidor) e o mais específico disponível dentro da classe. Detalhes de semântica de status: [03](./03-apis-orientadas-a-recursos.md). Porque: clientes genéricos tratam status desconhecido pela sua classe.
7. **EVITAR** retornar status de sucesso com corpo de erro ("200 com `success: false`"). Porque: quebra caches, monitoramento, bibliotecas de retentativa e qualquer lógica baseada em status.
8. **EVITAR** campos de erro com tipos variáveis (ora texto, ora objeto, ora lista). Porque: o esquema do erro precisa ser tão estável e tipado quanto o de qualquer outra resposta.

### Código de erro (catálogo)

9. **DEVE** separar o código legível por máquina da mensagem legível por humano. O cliente ramifica **somente** sobre o código (e metadados estruturados), nunca sobre texto. Porque: mensagens são reformuladas, traduzidas e corrigidas; códigos não.
10. **DEVE** tratar o código de erro como identificador opaco, estável e único: a mesma condição sempre produz o mesmo código, e condições logicamente diferentes nunca compartilham um. Porque: ambiguidade em qualquer dos dois sentidos obriga o cliente a recorrer à mensagem.
11. **DEVE** escolher um formato lexical único e restrito para códigos (por exemplo, caixa alta com sublinhado, comprimento máximo, conjunto de caracteres definido) e, quando houver mais de um serviço, um espaço de nomes ou domínio que torne o par (domínio, código) globalmente único. Porque: evita colisão entre equipes e permite validar códigos no pipeline de contrato.
12. **DEVE** publicar o catálogo de códigos (código, status associado, significado, causa típica, ação recomendada ao cliente, retentável ou não) como parte da documentação e da especificação formal ([06](./06-descricao-formal-de-contratos.md)). Porque: código não documentado não pode ser tratado com segurança.
13. **DEVE** nomear o código pela condição, não pela implementação ou pela camada ("saldo insuficiente", não "erro na rotina de débito"). Porque: o nome precisa sobreviver a refatorações internas.
14. **DEVERIA** manter o catálogo pequeno e orientado a decisão do cliente: crie códigos distintos para erros que o código do cliente pode tratar de forma diferente em tempo de execução e reutilize códigos comuns para erros de uso não recuperáveis (bugs que o integrador corrige). Porque: catálogo inchado vira ruído; catálogo raso força análise de texto.
15. **DEVERIA** oferecer, quando o domínio pede granularidade crescente, uma hierarquia de especificidade: código de topo estável e grosso, mais um detalhe interno mais específico que pode ganhar valores novos. Porque: o cliente simples trata o topo; o sofisticado trata o detalhe; o topo não precisa mudar.
16. **EVITAR** reaproveitar um código existente com significado diferente, e **EVITAR** remover ou renomear código publicado. Porque: ambos são mudanças incompatíveis (ver seção de evolução).
17. **EVITAR** códigos numéricos opacos sem nome legível, e **EVITAR** reutilizar o código de status do protocolo como único código de erro. Porque: perdem expressividade e dificultam depuração.

### Mensagem, detalhe e localização

18. **DEVE** escrever a mensagem para humanos em linguagem simples, curta, acionável (diz o que fazer, não só o que falhou) e sem pressupor conhecimento da implementação. Porque: é o que o desenvolvedor lê primeiro.
19. **DEVE** colocar todo dado específico da ocorrência que o cliente possa precisar em código (limite excedido, valor mínimo, nome do campo, recurso envolvido) em metadados estruturados nomeados, não só embutido no texto da mensagem. Porque: dados dentro de texto obrigam a análise de texto.
20. **DEVE** declarar que a mensagem e o detalhe **não** são contratuais (podem mudar de redação) e que apenas o código e as chaves de metadados publicadas são. Porque: define o que o cliente pode e não pode usar.
21. **DEVE** manter o título constante por tipo de erro (variando só por localização) e restringir a variação por ocorrência ao detalhe. Porque: título estável permite agrupamento em painéis e alertas.
22. **DEVERIA** negociar o idioma da mensagem pela preferência de idioma do cliente enviada na requisição, com idioma padrão documentado, e devolver o idioma efetivamente usado junto da mensagem localizada. Porque: o servidor é quem conhece os textos; o cliente não deve traduzir códigos por conta própria quando a mensagem é exibida ao usuário final.
23. **DEVE** garantir que a localização afeta somente texto: nunca código, chaves de metadados, nem estrutura. Porque: comportamento do cliente não pode depender do idioma.
24. **EVITAR** mensagens que sejam exibidas diretamente ao usuário final sem que o contrato diga que são seguras para isso. Porque: mensagem de desenvolvedor pode conter jargão ou detalhe indevido; marque explicitamente qual campo é próprio para exibição ao usuário.
25. **DEVE** garantir que o corpo de erro não vaza detalhes internos (rastreamento de pilha, consultas, nomes de host, versões, existência de recursos que o chamador não pode ver). Regras completas em [../erros-e-validacao/](../erros-e-validacao/) e [../seguranca-por-design/](../seguranca-por-design/). Porque: erro detalhado demais é vetor de reconhecimento.

### Erros por campo e múltiplos erros

26. **DEVE** devolver, em falha de validação, todas as violações detectáveis de uma vez (não só a primeira), em lista estruturada. Cada item **DEVE** conter: localização do campo, código da regra violada e mensagem; **DEVERIA** conter metadados da regra (limite, formato esperado). Porque: forçar o usuário a corrigir um campo por tentativa degrada a experiência e multiplica chamadas.
27. **DEVE** localizar o campo por referência estável e não ambígua: ponteiro hierárquico para o documento de entrada (corpo), nome do parâmetro de consulta ou nome do cabeçalho, com indicação de qual dos três é a origem. Porque: a mesma lista serve a formulários, scripts e SDKs.
28. **DEVE** usar, para campos do corpo, a mesma notação de caminho que o contrato usa para o esquema, e indexar elementos de listas explicitamente. Porque: o cliente precisa mapear o erro de volta ao seu objeto de entrada.
29. **DEVE** definir o que acontece quando o erro não pertence a nenhum campo (regra entre campos, estado do recurso): item sem localização, ou localização do objeto pai, documentado. Porque: nem todo erro de validação é de um campo.
30. **DEVERIA** fixar a ordem das violações (por exemplo, a ordem do documento de entrada) ou declarar que a ordem não é significativa. Porque: testes de contrato e a interface do cliente dependem disso.
31. **DEVE** escolher o status de uma resposta com vários erros pelo código mais geralmente aplicável da classe quando eles diferem (um status 4xx genérico para vários 4xx distintos), e **DEVE** devolver um único tipo de erro de topo cuja lista de detalhes contém os itens. Porque: um status só pode ser um; o código de topo resume e a lista detalha.
32. **DEVERIA** limitar o tamanho da lista de erros (número máximo documentado, com indicação de truncamento). Porque: entrada maliciosa ou muito defeituosa não deve gerar resposta ilimitada.
33. **EVITAR** misturar, na mesma lista, erros de natureza diferente (validação de entrada e falha de dependência). Porque: o cliente trata as classes de forma diferente; se ocorrerem juntos, devolva o mais relevante ou urgente como erro de topo.

### Retentabilidade e espera

34. **DEVE** tornar a retentabilidade dedutível sem ambiguidade a partir do contrato: cada código do catálogo declara se é retentável (inalterado), retentável após ação do cliente, ou não retentável. Porque: o cliente não deve adivinhar a partir do status.
35. **DEVERIA** incluir um campo explícito de retentabilidade no corpo quando a mesma classe de status cobrir casos retentáveis e não retentáveis (por exemplo, limite por quota esgotada versus limite por rajada momentânea). Porque: o status sozinho é ambíguo nesses casos.
36. **DEVE** usar o mecanismo de espera do protocolo (cabeçalho padronizado de espera, em segundos ou data) como fonte autoritativa do intervalo mínimo antes da próxima tentativa, e **DEVERIA** repetir o valor em metadado estruturado quando o corpo for consumido sem cabeçalhos. Porque: código de cliente não deve ler tempo de espera de texto; o cabeçalho é compreendido por bibliotecas genéricas. Contrato de limites: [18](./18-contrato-de-rate-limiting-e-quotas.md).
37. **DEVE** deixar claro, no catálogo, que retentar só é seguro automaticamente quando a operação é idempotente ou protegida por chave de idempotência ([12](./12-idempotency-keys.md)). Porque: "retentável" descreve a falha, e a segurança da repetição depende também da operação.
38. **DEVE** sinalizar como não retentáveis, sem alteração da requisição, os erros do cliente (entrada inválida, não autenticado, sem permissão, recurso inexistente, violação de pré-condição) e como candidatos à retentativa os erros de indisponibilidade transitória. **DEVE** tratar erros de conflito de concorrência como retentáveis só em nível mais alto (reler o estado e refazer a decisão), não como repetição cega ([11](./11-contrato-de-escrita-e-concorrencia.md)). Porque: repetir cegamente uma requisição inválida só gera carga.
39. **EVITAR** expor nos erros uma política de retentativa completa (número de tentativas, curva de backoff). Porque: isso é política do cliente e da plataforma de resiliência; o contrato informa apenas o sinal e o intervalo mínimo.

### Correlação e rastreabilidade

40. **DEVE** incluir em toda resposta de erro um identificador único da ocorrência, gerado ou propagado pelo servidor, e **DEVE** registrá-lo nos logs do servidor junto do contexto completo. Porque: é o elo entre o que o cliente viu e o que o servidor sabe; o corpo não deve carregar o contexto interno.
41. **DEVERIA** devolver o mesmo identificador também em cabeçalho de resposta, em respostas de sucesso e de erro, e aceitar um identificador enviado pelo cliente com limite de formato e tamanho. Porque: permite correlacionar sucessos suspeitos e é independente do formato do corpo.
42. **DEVERIA** propagar o identificador (ou o contexto de rastreamento distribuído) entre os serviços internos e devolver ao cliente o identificador da borda. Porque: um só identificador deve levar do cliente à causa raiz. Ver [../observabilidade-e-operacao/](../observabilidade-e-operacao/).
43. **EVITAR** usar o identificador de ocorrência como código de erro, ou o código como identificador de ocorrência. Porque: um é por tipo, o outro é por evento.

### Operações em lote, assíncronas e streaming

44. **DEVE** definir, para operações em lote, um modelo de erro de dois níveis: erro do lote como um todo (formato padrão) e resultado por item, em que cada item carrega seu próprio estado e, se falhou, um erro no mesmo formato padrão com referência ao item (índice ou identificador do cliente). Detalhes do contrato de lote: [11](./11-contrato-de-escrita-e-concorrencia.md). Porque: o consumidor precisa saber quais itens refazer.
45. **DEVE** decidir e documentar a atomicidade do lote: tudo ou nada (um erro de topo e nenhum efeito) ou sucesso parcial (resposta com resultados mistos). Porque: o cliente trata os dois casos de forma radicalmente diferente.
46. **DEVERIA** sinalizar sucesso parcial com um código de status que não induza o cliente a achar que tudo funcionou, e sempre expor o resultado por item no corpo. Porque: o status do protocolo é único para o lote, e o detalhe por item é onde mora a verdade.
47. **DEVE** representar a falha de uma operação de longa duração como um estado final da própria operação contendo o erro no formato padrão, não como falha da requisição que a iniciou. Ver [13](./13-operacoes-de-longa-duracao.md). Porque: o ato de aceitar a operação já foi bem-sucedido; o erro pertence ao resultado.
48. **DEVE**, em fluxos de streaming (eventos enviados pelo servidor, conexões bidirecionais, fluxos longos), definir como o erro é comunicado depois que o status do protocolo já foi enviado: um evento ou mensagem de erro com o mesmo formato padrão, mais regra de encerramento (o fluxo termina, ou continua, e se o cliente pode retomar a partir de um marcador). Ver [20](./20-comunicacao-em-tempo-real-com-o-cliente.md). Porque: depois do início do fluxo o status não pode mais mudar.
49. **DEVE**, em fluxos, diferenciar erro do fluxo inteiro (encerra) de erro de um elemento (o fluxo continua), quando ambos existirem. Porque: o cliente decide entre reconectar e ignorar.
50. **DEVE**, em mensagens assíncronas (webhooks, filas), reportar falha de entrega e de processamento por canais e formatos separados dos de resposta síncrona, mas reutilizar a estrutura de erro padrão. Ver [19](./19-webhooks-de-saida.md). Porque: o consumidor reaproveita o mesmo tratamento.

### Evolução do catálogo

51. **DEVE** tratar como **compatível** adicionar um membro novo opcional ao corpo de erro e adicionar uma chave nova de metadado, desde que o contrato já declare que clientes ignoram campos desconhecidos. Porque: é evolução aditiva ([14](./14-compatibilidade-e-evolucao-de-schema.md)).
52. **DEVE** tratar como **incompatível** remover ou renomear um código, mudar o significado de um código, devolver outro código para a mesma condição, mudar o status associado a um código, remover uma chave de metadado publicada ou mudar o tipo de um membro. Porque: o código do cliente se ramifica sobre cada um desses elementos.
53. **DEVE** tratar a **adição de um código novo para uma condição que antes era reportada por outro código** como incompatível (é "outro código para a mesma condição"), e **DEVERIA** exigir nova versão da API ou ativação opcional pelo cliente. Porque: o cliente tem um tratamento para o código antigo e nenhum para o novo.
54. **DEVE** tratar a adição de um código novo para uma condição **genuinamente nova** (nova funcionalidade, nova regra) como compatível **somente se** o contrato obriga o cliente a ter um tratamento padrão para códigos desconhecidos (por classe do status e retentabilidade declarada) e se o catálogo declara que é extensível. Porque: sem esse contrato de tolerância, qualquer código novo pode quebrar clientes.
55. **DEVE** documentar no contrato que o cliente trata código desconhecido pelo status do protocolo e, quando existir, pelo sinal de retentabilidade e pela categoria; nunca como erro fatal de interpretação. Porque: é o que torna o catálogo extensível.
56. **DEVERIA** marcar códigos em desuso e mantê-los em respostas pelo período de deprecação ([17](./17-deprecacao-e-sunset.md)). Porque: remoção sem aviso é mudança incompatível.
57. **DEVERIA** validar o catálogo em integração contínua: todo código emitido pelo servidor existe no catálogo; todo código removido ou alterado falha a verificação de compatibilidade do contrato. Porque: o catálogo deriva sem controle quando só é checado por revisão humana.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| API sobre protocolo web e sem formato legado a preservar | Adote o formato padronizado de detalhes de problema com extensões (código estável, correlação, lista de erros) | Se já há formato legado amplamente usado, mantenha-o e acrescente os campos que faltam de forma aditiva; planeje convergência por versão |
| O cliente precisa ramificar por condição específica | Código de erro da aplicação estável e documentado | Se apenas a classe importa, o status do protocolo basta; não crie códigos sem consumidor |
| Mesma classe de status cobre casos retentáveis e não retentáveis | Campo explícito de retentabilidade e cabeçalho de espera | Se cada código tem um único comportamento, a declaração no catálogo basta |
| Falha de validação com vários campos | Um erro de topo de validação com lista de violações por campo | Falha de campo único: ainda use a mesma lista, com um item, para manter o formato uniforme |
| Erro vale ser exibido ao usuário final | Campo de mensagem própria para exibição, localizado, marcado como seguro | Se não, o cliente mapeia o código para texto próprio; não exiba a mensagem de desenvolvedor |
| Lote com independência entre itens | Sucesso parcial com resultado por item e erro padrão por item | Itens interdependentes: tudo ou nada com erro de topo e indicação do item culpado |
| Falha após início de streaming | Mensagem de erro no fluxo com formato padrão e regra de encerramento | Se o protocolo permitir status final (campos de rodapé), use-o em conjunto, nunca como único canal |
| Novo código para condição nova | Adicione ao catálogo; compatível se há contrato de tolerância a desconhecidos | Sem esse contrato, trate como incompatível e versione |
| Necessidade de granularidade que muda com frequência | Código de topo estável mais detalhe interno extensível | Se a granularidade é estável, um nível só |
| Precisa de múltiplos idiomas | Negociação de idioma, texto localizado, código nunca localizado | Um idioma só: declare qual e não finja localização |

> Nota (posição minoritária): alguns guias de plataforma preferem um objeto de erro aninhado numa chave de topo (`error`) com código, mensagem, alvo e lista de detalhes, e exigem que o código apareça também em cabeçalho próprio; o padrão aberto de detalhes de problema usa o próprio corpo como o objeto e identifica o tipo por URI. Escolha pela consistência interna e pelo ecossistema de ferramentas; as responsabilidades de cada campo são as mesmas. Outra divergência: o padrão aberto recomenda, com vários problemas de tipos diferentes, devolver só o mais relevante, enquanto a especificação de documentos de recursos e o guia de plataforma permitem lista completa. Esta base adota lista para validação (erros do mesmo tipo) e um único erro de topo para tipos diferentes.

> Nota (posição minoritária): um guia de plataforma sustenta que erros parciais em lote devem ser evitados, preferindo operações assíncronas em que cada falha é um erro padrão em uma operação de longa duração. A posição dominante em APIs de lote síncrono é o resultado por item; use a minoritária quando o lote é grande o bastante para exceder o orçamento de latência.

> Nota (posição minoritária): quanto à adição de códigos, um guia de plataforma permite modelar o código como enumeração aberta, na qual novos valores não são incompatíveis, mas desencoraja novos códigos de topo sem mudança de versão do serviço. Esta base segue a leitura mais conservadora (regras 53 e 54).

## Checklist

**Ao planejar**

- [ ] Um único formato de erro definido para toda a superfície da API, inclusive erros de infraestrutura.
- [ ] Formato padronizado adotado ou desvio justificado e documentado.
- [ ] Catálogo inicial de códigos com significado, status, ação do cliente e retentabilidade.
- [ ] Formato lexical dos códigos e regra de unicidade/espaço de nomes definidos.
- [ ] Contrato declara o que é estável (código, chaves de metadado) e o que não é (texto).
- [ ] Contrato declara que clientes ignoram campos desconhecidos e tratam códigos desconhecidos por status e retentabilidade.
- [ ] Modelo de erros de validação por campo (localização, código da regra, ordem, limite de itens).
- [ ] Modelo de erro para lote (atomicidade, resultado por item), operações longas e streaming.
- [ ] Identificador de ocorrência gerado na borda e propagado até os registros.
- [ ] Política de localização (idioma padrão, negociação, o que é localizado).
- [ ] Revisão de segurança do conteúdo dos erros (sem vazamento de detalhes internos).

**Ao revisar**

- [ ] Nenhuma resposta de erro com status de sucesso.
- [ ] Status e código de erro consistentes: o status do corpo é o da resposta.
- [ ] Todo código emitido está no catálogo; nenhum código reutilizado com outro significado.
- [ ] Nenhum dado necessário ao cliente existe só dentro do texto da mensagem.
- [ ] Erros de validação listam todas as violações, com localização estável.
- [ ] Retentabilidade e espera aparecem de forma legível por máquina onde o status é ambíguo.
- [ ] Identificador de ocorrência presente em toda falha e encontrável nos logs.
- [ ] Mudança proposta no catálogo classificada (aditiva, incompatível) e checada por ferramenta de compatibilidade.
- [ ] Erros fora do fluxo síncrono (lote, operação longa, stream, webhook) usam a mesma estrutura.
- [ ] Exemplos de erro presentes na especificação formal e testados contra o servidor.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Status de sucesso com `success: false` no corpo | Usar status de erro da classe correta |
| Cliente analisa texto da mensagem para decidir comportamento | Introduzir código estável e metadados estruturados; declarar a mensagem não contratual |
| Mensagem contém dado (limite, valor) que o cliente precisa | Mover o dado para metadado nomeado |
| Dois formatos de erro (um do gateway, outro do serviço) | Normalizar na borda para o formato único |
| Mesmo código para condições diferentes, ou vários códigos para a mesma condição | Um código por condição; dividir ou unificar com versionamento do catálogo |
| Código renomeado numa refatoração | Restaurar o código; só mudar com versão ou período de transição |
| Código "ERRO_INTERNO" para tudo | Separar por decisão do cliente: indisponibilidade, bug, dependência, quota |
| Validação devolve só o primeiro erro | Devolver a lista completa com localização por campo |
| Localização do campo é texto livre ("o campo nome está vazio") | Ponteiro estável para o campo mais código da regra |
| Retentativa cega do cliente em qualquer 5xx e em erros de validação | Declarar retentabilidade por código, usar cabeçalho de espera, exigir idempotência |
| Espera informada só no texto ("tente em 30 s") | Cabeçalho padronizado de espera e metadado estruturado |
| Erro devolve rastreamento de pilha, SQL ou nome de host | Remover do corpo; registrar no servidor com identificador de ocorrência |
| Identificador de correlação ausente ou só no corpo de alguns erros | Gerar na borda, devolver em corpo e cabeçalho, registrar em log |
| Lote devolve status de sucesso e esconde falhas parciais | Resultado por item, atomicidade documentada |
| Stream cai sem sinal de erro estruturado | Mensagem de erro padrão no fluxo e regra de encerramento |
| Mensagem de desenvolvedor mostrada ao usuário final | Campo separado para mensagem de exibição, localizada |
| Mensagens traduzidas mudam o código ou a estrutura | Localizar apenas o texto |
| Catálogo existe só no código do servidor | Publicar no contrato e verificar em integração contínua |
| Código novo lançado sem tolerância a desconhecidos no cliente | Declarar o tratamento padrão no contrato e nos SDKs ([21](./21-design-de-sdk.md)) antes do lançamento |

## Exemplo agnóstico

Erro de validação com vários campos (pseudocódigo em notação de objeto):

```
resposta:
  status_protocolo: 422            // mesmo valor no corpo
  tipo_de_midia: detalhes-de-problema
  cabecalhos:
    id-da-requisicao: "req_7f3a91"
  corpo:
    type: "https://api.exemplo/erros/validacao-falhou"   // identificador estável do tipo
    code: "VALIDACAO_FALHOU"                             // estável, legível por máquina
    status: 422
    title: "Dados inválidos"                             // constante por tipo
    detail: "2 campos não passaram na validação."        // específico da ocorrência
    instance: "req_7f3a91"                               // identifica a ocorrência
    retryable: false                                     // não adianta repetir igual
    locale: "pt-BR"
    errors:                                              // limite documentado: 50 itens
      - pointer: "/cliente/email"
        source: "body"
        code: "FORMATO_INVALIDO"
        detail: "Informe um e-mail no formato nome@dominio."
        meta: { formato_esperado: "email" }
      - pointer: "/itens/2/quantidade"
        source: "body"
        code: "FORA_DO_INTERVALO"
        detail: "A quantidade deve estar entre 1 e 100."
        meta: { minimo: 1, maximo: 100 }
```

Erro retentável de limite, com espera:

```
resposta:
  status_protocolo: 429
  cabecalhos:
    espera-minima-segundos: 12
    id-da-requisicao: "req_c04d22"
  corpo:
    type: "https://api.exemplo/erros/limite-excedido"
    code: "LIMITE_DE_TAXA_EXCEDIDO"
    status: 429
    title: "Limite de requisições excedido"
    detail: "Aguarde antes de nova tentativa."
    instance: "req_c04d22"
    retryable: true
    retry_after_seconds: 12
    limit_scope: "por_cliente"
```

Resultado de lote com sucesso parcial:

```
resposta:
  status_protocolo: 207           // lote misto; detalhe por item
  corpo:
    resultados:
      - indice: 0, estado: "ok", id: "A1"
      - indice: 1, estado: "erro",
        erro: { code: "SALDO_INSUFICIENTE", status: 409, retryable: false,
                instance: "req_91b2.1", detail: "..." }
```

Mensagem de erro em fluxo contínuo (depois do início do fluxo):

```
evento: erro
dados: { code: "FONTE_INDISPONIVEL", retryable: true,
         retry_after_seconds: 5, instance: "req_55aa", terminal: true,
         retomar_de: "marcador-8841" }
// terminal=true: o servidor encerra o fluxo; o cliente reconecta a partir do marcador
```

Lado do cliente (regra de tratamento, sem depender de texto):

```
funcao tratar(resposta):
  se resposta.corpo.code em catalogo_conhecido:
      executar tratamento_do_codigo(resposta.corpo)
  senao se resposta.status em 5xx ou 429:
      se resposta.corpo.retryable != falso: agendar_retentativa(espera = max(cabecalho_espera, politica_local))
      senao: propagar_erro_com(instance)
  senao:
      propagar_erro_com(instance)          // 4xx desconhecido: não repetir
```

## Referências

**Livros**

- Olaf Zimmermann, Mirko Stocker, Daniel Lübke, Uwe Zdun et al., *Patterns for API Design: Simplifying Integration with Loosely Coupled Message Exchanges*, padrão Error Report (a.k.a. API Fault Management, Error Code and Message) — https://microservice-api-patterns.org/patterns/quality/qualityManagementAndGovernance/ErrorReport — embasa: separação entre código legível por máquina e texto para humanos, independência do protocolo de transporte, forças (expressividade, segurança, internacionalização, interoperabilidade). Aberta a página oficial do padrão (site dos autores), não o texto do capítulo do livro; as regras de catálogo e de evolução estão confirmadas pelas fontes abertas abaixo.
- Phil Sturgeon, *Build APIs You Won't Hate*, capítulo 4 (indicado pela própria página do padrão acima como leitura de detalhe para REST sobre HTTP) — (não aberto: citado por conhecimento consolidado) — embasa: corpo de erro consistente e códigos de status corretos; confirmado pelo padrão aberto de detalhes de problema e pelo guia de documentos de recursos abaixo.

**Artigos/papers**

- IETF, RFC 9457, *Problem Details for HTTP APIs* — https://www.rfc-editor.org/rfc/rfc9457.html — embasa: membros `type`, `status`, `title`, `detail`, `instance`, extensões ignoradas por clientes desconhecedores, tipo como identificador primário, status redundante e consistência com o status real, recomendação de devolver o problema mais relevante quando há vários, exemplo de validação com lista de erros e ponteiro, cautela com vazamento de detalhes internos.
- IETF, RFC 9110, *HTTP Semantics*, seções de códigos de status e `Retry-After` — https://www.rfc-editor.org/rfc/rfc9110.html — embasa: classes 4xx e 5xx, códigos 400, 409, 422 e 503 como códigos registrados, formato do cabeçalho de espera (segundos ou data). Abertos apenas os trechos de registro e gramática; o texto semântico das seções de status não foi lido.
- JSON:API Specification, seção Errors — https://jsonapi.org/format/#errors — embasa: lista `errors`, membros `id`, `links`, `status`, `code`, `title`, `detail`, `source` (`pointer`, `parameter`, `header`), `meta`; regra de usar o status mais geralmente aplicável com vários erros.

**Blogs**

- Nenhum blog aberto. A busca por artigos do autor de *Build APIs You Won't Hate* não retornou páginas utilizáveis. O mínimo de três tipos é atendido por livro, artigo e site/guia.

**Sites/guias de referência**

- Google AIP-193, *Errors* — https://google.aip.dev/193 — embasa: erro estruturado obrigatório com `ErrorInfo` (`reason`, `domain`, `metadata`), unicidade do par (`reason`, `domain`), formato lexical do código, metadados para dados dinâmicos, mensagem localizada com idioma, link de ajuda, regras do que é incompatível (mudar `reason`/`domain`, remover chave de metadado), um tipo de detalhe por resposta, posição sobre erros parciais.
- Google AIP-194, *Automatic retry* — https://google.aip.dev/194 — embasa: quais classes de erro são retentáveis (apenas indisponibilidade transitória), quais não, que conflitos/abortos se repetem em nível mais alto, que operações transacionais e não idempotentes não devem ser retentadas automaticamente.
- Microsoft, *REST API Guidelines* (diretrizes do Azure), seção de respostas de erro — https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md — embasa: objeto `error` com `code`, `message`, `target`, `details`, `innererror`, código também em cabeçalho, códigos como contrato, enumeração aberta, outros campos não contratuais, uso de cabeçalho de espera em vez de texto, restrição a novos códigos de topo sem mudança de versão.
- Stripe, *API reference: Errors* — https://docs.stripe.com/api/errors — embasa: erro com `type`, `code`, `message`, `param`, `doc_url`, `decline_code`; separação entre tipos de erro e códigos; uso do campo de parâmetro para exibir erro junto do campo; tabela de status e orientação de backoff para 429.
