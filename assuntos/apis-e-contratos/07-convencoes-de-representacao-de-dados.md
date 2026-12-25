---
assunto: apis-e-contratos
topico: convencoes-de-representacao-de-dados
resumo: "Convenções transversais sobre a forma das mensagens de uma API (nomes, ausência versus nulo versus padrão, enumerações, números, datas, dinheiro, identificadores, envelopes, polimorfismo, identificador de requisição) que devem ser fixadas antes da primeira publicação."
quando_ler: "ao definir o guia de estilo de uma API nova, ao modelar o primeiro schema de mensagens, ou ao revisar um contrato em que clientes divergem sobre campo ausente, nulo, enumeração, número grande ou data"
relacionados: [apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/03-apis-orientadas-a-recursos, apis-e-contratos/06-descricao-formal-de-contratos, apis-e-contratos/09-paginacao, apis-e-contratos/10-formato-de-erro, apis-e-contratos/11-contrato-de-escrita-e-concorrencia, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/25-antipadroes-e-criterios-de-escolha-em-apis]
---
# Convenções de representação de dados no contrato

## Conceitos

**Convenção de representação** é uma decisão transversal sobre a forma das mensagens, tomada uma vez e aplicada a todos os recursos e operações. Ela não descreve o que a API faz; descreve como todo dado é escrito no fio. O valor está na previsibilidade: um consumidor que aprendeu uma resposta deve acertar as demais sem ler a documentação de cada uma.

**Por que fixar cedo.** Mudar o nome de um campo, o formato de uma data ou o tipo de um identificador depois da publicação é uma mudança incompatível (ver [compatibilidade e evolução de schema](./14-compatibilidade-e-evolucao-de-schema.md)). Convenções são as decisões de maior custo de reversão e menor custo de decisão inicial. O guia de estilo da API existe para registrá-las.

**Quatro estados de um campo.** Em formatos textuais com valor nulo, um campo pode estar: *ausente* (a chave não aparece), *nulo* (a chave aparece com o literal nulo), *vazio* (string, lista ou objeto sem conteúdo) ou *padrão* (zero, falso, string vazia, que é também o valor "não informado" em muitos formatos binários). O formato textual padrão de intercâmbio define o literal nulo mas não lhe dá semântica; a semântica é do contrato. Em formatos com esquema e presença implícita, o valor padrão é indistinguível de "não informado", salvo marcação explícita de presença.

**Enumeração aberta e fechada.** Uma enumeração *fechada* é um conjunto que o contrato promete nunca ampliar. Uma enumeração *aberta* (extensível) é um conjunto com valores conhecidos hoje e que pode ganhar valores. O cliente que trata toda enumeração como fechada quebra quando o servidor adiciona um valor; por isso o contrato precisa declarar qual é qual e como o cliente reage a valor desconhecido.

**Identificador opaco.** Cadeia de caracteres que o cliente apenas armazena e devolve, sem interpretar estrutura, ordem, tamanho ou conteúdo. A opacidade é o que permite ao servidor trocar a estratégia de geração, o particionamento ou o formato interno sem quebrar clientes. A geração em si está em [tempo, dinheiro e identificadores](../tempo-dinheiro-e-identificadores/).

**Envelope.** Objeto externo que embrulha o dado principal (por exemplo, um objeto com campos `dados`, `meta` e `links`). O corpo direto devolve o recurso como objeto de topo, deixando metadados para cabeçalhos do protocolo.

**União discriminada.** Valor que pode ser de uma entre várias formas, distinguidas por um campo literal (o discriminador) cujo valor determina quais outros campos existem.

**Identificador de requisição.** Valor único por requisição, gerado ou aceito pelo servidor e devolvido ao cliente em todas as respostas, para correlação em suporte e logs. Tracing distribuído completo está em [observabilidade e operação](../observabilidade-e-operacao/).

## Regras

### Nomenclatura

1. **DEVE** adotar uma única convenção de caixa para todos os nomes de campo do contrato (caixa serpente ou camelo) e não misturar. Porque: a consistência importa mais que a escolha; as fontes divergem entre as duas e todas exigem uniformidade.
2. **DEVE** usar o mesmo nome para o mesmo conceito e nomes diferentes para conceitos diferentes, em todos os recursos e em APIs usadas em conjunto. Porque: vocabulário divergente (`cliente_id` aqui, `customer` ali) obriga o consumidor a manter um dicionário.
3. **DEVE** usar substantivos no singular para campos escalares e objetos e plural para listas. Porque: o plural comunica cardinalidade sem consultar o schema.
4. **DEVE** restringir nomes ao conjunto seguro de caracteres (letras ASCII minúsculas, dígitos, separador único) e nunca iniciar por dígito. Porque: nomes com pontos, colchetes ou barras colidem com caminhos de filtro, de máscara de campos e com geradores de código.
5. **DEVERIA** evitar preposições e verbos em nomes de campo (`motivo_do_erro` vira `motivo_erro`; `desabilitar` vira `desabilitado`) e fixar uma ordem única entre substantivo e qualificador em todo o contrato. Porque: ordem fixa torna os nomes previsíveis.
6. **DEVERIA** nomear booleanos como estado (`desabilitado`, `ativo`) ou com prefixo uniforme (`is`/`has`), escolhendo uma forma só. Porque: mistura de formas é a inconsistência mais comum em campos booleanos.
7. **DEVERIA** nomear instantes com sufixo uniforme (`_em`, `_at` ou `_time`), datas de calendário com `_data` e durações com unidade no nome quando a representação for numérica. Porque: o sufixo revela o tipo semântico (instante, dia civil, intervalo) sem abrir o schema.
8. **EVITAR** palavras reservadas de linguagens, o nome do objeto envolvente repetido em seus campos (`usuario.usuario_nome`) e abreviações que não sejam universais. Porque: geram identificadores inválidos em clientes gerados e ruído.
9. **EVITAR** que a convenção de nomes dos campos do corpo acompanhe automaticamente a da linguagem do servidor. Porque: a convenção é do contrato, não da implementação; o cliente gerado adapta a caixa à sua linguagem.

### Ausência, nulo e padrão

10. **DEVE** definir no guia a semântica de campo ausente e de campo nulo para leitura e para escrita separadamente, e aplicá-la a todos os recursos. Porque: sem regra única, cada cliente implementa a sua e a evolução quebra pelo lado que ninguém testou.
11. **DEVERIA** tratar ausente e nulo como equivalentes na leitura ("sem valor") e na escrita total (criação, substituição), e atribuir significado distinto apenas na atualização parcial por fusão (ver regra 13). Porque: é a posição dominante nos guias e a que menos exige que clientes preservem a diferença.
12. **DEVERIA** omitir na resposta campos sem valor em vez de enviar nulo, a menos que o contrato exija a chave para estabilidade de forma. Porque: reduz payload e evita que clientes se apoiem em nulo como estado.
13. **DEVE** documentar, em atualizações parciais, a regra única: ou *ausente = não alterar* e *nulo = limpar* (fusão), ou máscara de campos explícita que lista o que muda. Porque: sem regra, "não enviei" e "quero apagar" se confundem. O detalhe do contrato de escrita está em [contrato de escrita e concorrência](./11-contrato-de-escrita-e-concorrencia.md).
14. **DEVE** usar lista vazia (`[]`) para "nenhum elemento" e nunca nulo ou ausência para coleções. Porque: elimina um ramo de tratamento em todo cliente.
15. **DEVE** distinguir "não informado" de "valor padrão" apenas quando o domínio exigir, e nesse caso representar com presença explícita (campo opcional rastreado, ou enumeração com valor "não especificado"). Porque: um zero ou falso padrão que também significa "não informado" corrompe silenciosamente leituras e atualizações.
16. **DEVE** nomear explicitamente, quando o servidor calcula um valor que o cliente não enviou, dois campos distintos: o do cliente (devolvido como enviado) e um campo somente de saída com o valor efetivo (por exemplo `endereco` e `endereco_efetivo`). Porque: o servidor nunca deve sobrescrever campo do cliente; devolver o valor calculado no mesmo campo impede a reconciliação.
17. **EVITAR** nulo em booleanos; usar enumeração de três estados nomeados se o terceiro estado existir. Porque: nulo em booleano cria lógica de três valores sem nome.
18. **EVITAR** usar string vazia ou valor mágico (`0`, `-1`, `"N/A"`) como sentinela de "sem valor". Porque: a sentinela vira dado válido em algum cliente e é indistinguível de entrada real.
19. **DEVERIA** anotar cada campo de entrada no contrato com seu comportamento: obrigatório, opcional, somente saída, somente entrada, imutável. Porque: geradores e validadores dependem disso, e o contrato fica auto-descritivo. Adicionar obrigatoriedade a campo existente é incompatível; relaxar é compatível.

### Enumerações

20. **DEVE** declarar para cada enumeração se é fechada ou aberta, e tratar como aberta por padrão qualquer enumeração que descreva domínio de negócio. Porque: domínios de negócio ganham valores; fechada é exceção prometida.
21. **DEVE** exigir de clientes que valor desconhecido de enumeração aberta seja preservado e tratado por caminho de fallback definido (ignorar, exibir genérico, rejeitar sem travar), nunca por falha de desserialização. Porque: é isso que permite ao servidor ampliar o conjunto sem quebrar clientes. O servidor **DEVE** rejeitar valor desconhecido apenas em entrada, e pode devolver valores novos em saída.
22. **DEVE** incluir em enumerações com representação numérica um valor zero reservado como "não especificado" sem significado de negócio. Porque: o padrão do formato (zero) não pode ser uma escolha válida, ou a omissão vira dado.
23. **DEVE** serializar enumerações como cadeia legível e estável (maiúsculas com separador, ou minúsculas com hífen, uma só convenção), nunca como ordinal numérico. Porque: ordinais mudam com reordenação e são ilegíveis em logs.
24. **DEVERIA** usar campo de texto com valores documentados, em vez de enumeração, quando o conjunto muda com frequência (mais de algumas vezes por ano). Porque: enumerações pressupõem raridade de mudança.
25. **DEVERIA** usar o padrão externo (códigos de idioma, país, moeda, tipo de mídia) em vez de inventar enumeração. Porque: padrões já resolveram evolução e cobertura.
26. **DEVE** nunca remover, renomear ou reaproveitar valor publicado; marcar como obsoleto e manter. Porque: clientes antigos continuam enviando e recebendo o valor.
27. **EVITAR** booleano quando o domínio pode ganhar um terceiro estado; usar enumeração mesmo que comece com dois valores. Porque: trocar booleano por enumeração depois é mudança incompatível.

### Números

28. **DEVE** limitar inteiros que transitam como número no formato textual ao intervalo seguro de inteiros de dupla precisão (±(2^53 − 1)). Porque: acima disso, parsers comuns arredondam em silêncio.
29. **DEVE** representar como string decimal os inteiros que podem exceder esse intervalo (identificadores de 64 bits, contadores grandes, nanossegundos) e documentar o formato. Porque: é o único caminho interoperável; o formato textual deixa faixa e precisão a critério da implementação.
30. **DEVE** declarar para todo campo numérico seu subtipo (inteiro de 32 ou 64 bits, ponto flutuante, decimal exato) no contrato. Porque: "número" sozinho não diz o suficiente para gerar código correto.
31. **DEVE** representar quantias que exigem exatidão decimal como string decimal ou como inteiro na menor unidade, nunca como ponto flutuante. Porque: ponto flutuante binário não representa a maioria das frações decimais. Precisão e arredondamento em [tempo, dinheiro e identificadores](../tempo-dinheiro-e-identificadores/).
32. **EVITAR** valores não finitos (infinito, não-número), expoentes extremos e dependência de zeros à direita. Porque: o formato textual padrão não os admite ou os trata de modo não portável.
33. **EVITAR** objetos com chaves duplicadas e dependência da ordem de membros. Porque: parsers divergem (último vence, rejeita, mantém todos) e objeto é conjunto não ordenado. Ordem significativa exige lista.

### Datas, durações e dinheiro

34. **DEVE** representar instantes como string no perfil estrito de timestamp da internet (data e hora com `T` e `Z` maiúsculos, com deslocamento explícito), normalizados para UTC na saída. Porque: texto ordenável, sem ambiguidade de fuso e legível; numéricos de época escondem a unidade.
35. **DEVE** aceitar na entrada deslocamentos numéricos e normalizar na saída. Porque: o cliente pode ter só o horário local, e o servidor é o ponto de normalização.
36. **DEVE** usar tipo próprio de data de calendário (apenas data) para dia civil e nunca um instante à meia-noite. Porque: instante à meia-noite muda de dia ao trocar de fuso.
37. **DEVE** enviar identificador de fuso em campo separado quando o valor for hora local futura (compromisso agendado). Porque: regras de fuso mudam e o instante só é determinável no momento certo. Detalhes em [persistência e transporte de tempo](../tempo-dinheiro-e-identificadores/03-persistencia-e-transporte-de-tempo.md).
38. **DEVERIA** representar durações em formato textual padronizado com unidade, ou em inteiro com a unidade no nome do campo (`timeout_segundos`). Porque: duração sem unidade é a fonte clássica de bug de fator mil.
39. **DEVE** representar dinheiro como objeto com `valor` (string decimal ou inteiro na menor unidade) e `moeda` (código padronizado de três letras), nunca como número solto. Porque: valor sem moeda é ambíguo e ponto flutuante perde exatidão. Tratar o objeto como tipo fechado e compor (`preco`, `preco_com_desconto`), não herdar.
40. **DEVERIA** usar códigos padronizados para país, idioma e moeda em vez de nomes livres. Porque: são estáveis e comparáveis.

### Identificadores opacos

41. **DEVE** representar todo identificador como string, mesmo que internamente numérico. Porque: trocar o tipo do identificador depois é incompatível; string absorve numérico, composto, UUID ou codificado.
42. **DEVE** documentar identificadores como opacos: o cliente guarda e devolve o valor inteiro, inclusive o prefixo de tipo (`ped_7Hq3zN`), e nunca interpreta, ordena, incrementa, corta ou extrai partes. Porque: preserva a liberdade de mudar geração, sharding e formato.
43. **DEVE** garantir que um identificador seja único, estável durante a vida do recurso e nunca reciclado para outro recurso. Porque: reuso faz referências antigas apontarem para o recurso errado.
44. **DEVERIA** expor o identificador do recurso em um campo de nome único e convencional (`id`) e referências a outros recursos em `<recurso>_id` ou como objeto referência, sempre string. Porque: o cliente constrói referências sem consultar documentação.
45. **DEVERIA** orientar o cliente a armazenar o identificador, não URLs completas. Porque: identificadores sobrevivem a mudanças de versão e de caminho; URLs não.
46. **DEVE** tratar identificadores compostos como opacos também: a composição interna não faz parte do contrato. Porque: expor a estrutura a transforma em contrato.
47. **EVITAR** identificadores sequenciais previsíveis em APIs públicas e qualquer semântica de negócio embutida (prefixo de região, data). Porque: vazam volume e permitem enumeração; semântica embutida impede a mudança. A verificação de autorização continua obrigatória (ver [segurança por design](../seguranca-por-design/)).
48. **DEVE** tratar cursores de paginação e tokens de continuação como opacos da mesma forma. Ver [paginação](./09-paginacao.md).

### Envelope, corpo direto, cabeçalhos e corpo

49. **DEVE** usar sempre um objeto como valor de topo de qualquer resposta, inclusive coleções (`{ "itens": [...] }`), nunca uma lista nua. Porque: lista nua não aceita campos novos de topo (próxima página, total) sem quebrar clientes.
50. **DEVERIA** devolver o recurso diretamente como objeto de topo nas respostas de recurso único, sem envelope genérico (`dados`/`meta`), e carregar metadados de protocolo em cabeçalhos (localização do recurso criado, validadores de cache, limites de taxa, identificador de requisição). Porque: o envelope duplica o que o protocolo já oferece, fragiliza clientes que leem o corpo sem o contexto do protocolo e quebra ferramentas genéricas. O mecanismo existe; use-o.
51. **DEVERIA** usar envelope em coleções, com chave nomeada para os itens e metadados de página ao lado. Porque: a coleção é onde metadados de corpo (cursor, indicador de próxima página) realmente existem.
52. **PODE** adotar envelope completo e uniforme quando um padrão de mercado o exigir ou quando clientes não tiverem acesso a cabeçalhos (ambientes restritos, intermediários que descartam cabeçalhos); nesse caso aplicar em todas as respostas e nunca misturar. Porque: consistência supera a escolha.
53. **DEVE** manter no corpo o que descreve o recurso ou o resultado de negócio e nos cabeçalhos o que descreve o transporte (tipo de conteúdo, cache, taxa, correlação). Porque: mistura cria dois lugares para a mesma informação e divergência entre eles.
54. **DEVE** manter o formato de erro em estrutura única e separada do formato de sucesso; sucesso e erro nunca coexistem na mesma resposta, salvo resposta de vários resultados declarada no contrato (lote parcial, com resultado por item, e consulta em grafo). Ver [formato de erro](./10-formato-de-erro.md).
55. **EVITAR** devolver sucesso HTTP com corpo de erro e repetir o código de status no corpo como única fonte. Porque: quebra caches, monitoramento e clientes que decidem pelo status.

### Polimorfismo e uniões discriminadas

56. **DEVE** distinguir variantes por um campo discriminador literal e obrigatório, presente em toda variante, de valor de enumeração aberta, e nunca inferir a variante pela presença de campos. Porque: inferência por forma quebra quando uma variante ganha um campo que a outra já tinha.
57. **DEVE** garantir que o cliente trate discriminador desconhecido por caminho de fallback definido (preservar e ignorar). Porque: variantes novas serão adicionadas; é o mesmo problema das enumerações abertas.
58. **DEVERIA** escolher entre três formas, uma por união, e documentá-la: discriminador com campos de todas as variantes no mesmo nível; discriminador mais objeto específico da variante; ou objeto por facetas opcionais. Porque: facetas permitem combinações; discriminador simples é o mais simples de validar e gerar.
59. **EVITAR** hierarquias profundas de herança no contrato e uniões com muitas variantes que compartilham poucos campos. Porque: geradores de cliente lidam mal; composição é mais robusta.
60. **EVITAR** campos anuláveis para modelar "só existe em algumas variantes". Porque: nulo mistura "não se aplica" com "sem valor"; variante resolve melhor.

### Identificador de requisição

61. **DEVE** gerar no servidor, para toda requisição, um identificador único e opaco e devolvê-lo em cabeçalho de resposta, inclusive em respostas de erro e de limite de taxa. Porque: é o dado que o cliente cola no chamado de suporte.
62. **DEVE** incluir o identificador em todos os logs da requisição e, em respostas de erro, também no corpo do erro. Porque: permite a busca de ponta a ponta; clientes às vezes só preservam o corpo.
63. **DEVERIA** aceitar identificador de correlação opcional enviado pelo cliente, registrá-lo e devolvê-lo ao lado do identificador do servidor, sem confiar nele para unicidade ou segurança, validando tamanho e conjunto de caracteres. Porque: o cliente consegue correlacionar chamadas de múltiplos serviços; confiar no valor enviado permite injeção em logs.
64. **DEVE** propagar o identificador de correlação para chamadas a serviços a jusante. Porque: sem isso o rastreio se perde na primeira fronteira. O tracing distribuído completo está em [observabilidade e operação](../observabilidade-e-operacao/).
65. **EVITAR** reutilizar o identificador de requisição como chave de idempotência. Porque: são papéis distintos (correlação versus deduplicação); ver [idempotency keys](./12-idempotency-keys.md).

### Tolerância a campos desconhecidos

66. **DEVE** exigir de clientes que ignorem campos desconhecidos em respostas. Porque: é o que torna a adição de campos compatível.
67. **DEVERIA** rejeitar campo desconhecido em entrada de comando, com erro de validação que aponta o campo, em todos os recursos da API ([rigor e tolerância na entrada](../erros-e-validacao/14-rigor-tolerancia-e-normalizacao-de-entrada.md)). Ignorar é exceção declarada no contrato; é o caso do campo somente de saída que o cliente leu e devolveu, se a API decidir aceitá-lo. Porque: responder sucesso a um campo digitado errado faz o cliente achar que a mudança foi aplicada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Convenção de caixa ainda não definida | Escolha uma (serpente ou camelo) no guia antes do primeiro schema e valide por lint | Aceite a existente e documente; nunca misture |
| Campo sem valor em resposta | Omita a chave | Envie nulo apenas se a estabilidade de forma de uma estrutura fixa for requisito explícito |
| Atualização parcial precisa limpar campo | Fusão: ausente = manter, nulo = limpar; ou máscara de campos | Se o domínio precisa armazenar nulo como valor real, use máscara de campos, não fusão |
| Distinguir "não informado" de valor padrão | Presença explícita no schema | Se não for necessário, trate ausente = padrão e documente |
| Enumeração de negócio | Aberta, com fallback no cliente | Fechada só se prometer nunca ampliar (ex.: dois polos físicos) |
| Conjunto muda várias vezes por ano | Campo de texto com valores documentados | Enumeração aberta com tratamento de desconhecido |
| Existe padrão externo (país, moeda, idioma, tipo de mídia) | Use o padrão | Defina enumeração própria aberta |
| Inteiro pode passar de 2^53 − 1 | String decimal | Número, com limite documentado |
| Quantia monetária | Objeto `{valor, moeda}` com valor decimal em string ou inteiro na menor unidade | Nunca ponto flutuante |
| Instante | Texto de timestamp com `Z`, UTC | Hora local futura: data-hora local mais identificador de fuso |
| Dia de calendário | Tipo apenas data | Nunca instante à meia-noite |
| Duração | Texto padronizado com unidade ou inteiro com unidade no nome | Nunca inteiro sem unidade |
| Qualquer identificador | String opaca | Nunca número exposto como contrato |
| Resposta de recurso único | Corpo direto, metadados em cabeçalhos | Envelope uniforme se padrão exigir ou cabeçalhos inacessíveis |
| Resposta de coleção | Objeto de topo com chave nomeada de itens e metadados de página | Nunca lista nua |
| Tipo de dado com variantes | Discriminador literal obrigatório | Facetas opcionais quando combinações são válidas |
| Cliente envia correlação própria | Registrar e devolver junto ao identificador do servidor | Sem correlação do cliente: só identificador do servidor |

> Nota (posição minoritária) sobre caixa: um guia corporativo de grande porte defende camelo para JSON por herança da linguagem e outro defende serpente por legibilidade e por padrão de serializadores de servidor; ambas as posições exigem uniformidade. A escolha em si é arbitrária; a inconsistência não é.
>
> Nota (posição minoritária) sobre ausente versus nulo: um guia de grande porte exige que ausente e nulo tenham a mesma semântica em todo o contrato, com exceção da fusão de documentos; outro formato define nulo como representação normal de relação de cardinalidade um vazia e de links inexistentes. Adote a regra do guia e declare as exceções por tipo.
>
> Nota (posição minoritária) sobre envelope: um guia de grande porte e um formato de mercado exigem que todo documento use um objeto de topo com membros nomeados (`data`, `errors`, `meta`); a posição dominante entre guias pragmáticos é corpo direto para recurso e envelope só em coleção. A exigência universal de objeto de topo é consensual; o envelope uniforme em recurso único não é.
>
> Nota (posição minoritária) sobre enumerações: um guia de grande porte de definição de interface orienta enumeração fechada de valores de baixa rotatividade com valor zero reservado, e campo de texto para conjuntos que mudam com frequência; guias de nuvem recomendam enumeração extensível por padrão. As duas convergem: valor desconhecido deve ser tolerado pelo cliente.

## Checklist

**Ao planejar**

- [ ] Guia de estilo da API escrito e versionado antes do primeiro schema.
- [ ] Convenção de caixa, de sufixos temporais, de booleanos e de plurais decidida e automatizada em lint sobre a descrição formal do contrato ([descrição formal de contratos](./06-descricao-formal-de-contratos.md)).
- [ ] Glossário de vocabulário de domínio com um termo por conceito.
- [ ] Semântica de ausente, nulo, vazio e padrão definida para leitura, escrita total e atualização parcial.
- [ ] Política de enumerações (aberta por padrão), de valor desconhecido e de valor zero reservado.
- [ ] Representação de inteiros grandes, decimais, instantes, dias, durações e dinheiro fixada.
- [ ] Identificadores: string opaca, nunca reciclada, regras de armazenamento pelo cliente.
- [ ] Decisão de envelope por tipo de resposta registrada; objeto de topo garantido em coleções.
- [ ] Política de campos desconhecidos em entrada e em saída.
- [ ] Identificador de requisição: geração, cabeçalho, presença em erros e logs, correlação do cliente.
- [ ] Padrão de união discriminada escolhido.

**Ao revisar**

- [ ] Todo campo novo segue nome, caixa, sufixo e tipo do guia.
- [ ] O mesmo conceito tem o mesmo nome em todos os recursos.
- [ ] Nenhum campo usa nulo com significado que difira do guia.
- [ ] Nenhuma coleção devolve nulo ou lista nua.
- [ ] Toda enumeração declara aberta ou fechada e tem fallback documentado.
- [ ] Nenhum inteiro de 64 bits em número; nenhuma quantia monetária em ponto flutuante.
- [ ] Todo instante tem deslocamento explícito; nenhum dia de calendário é um instante.
- [ ] Todo identificador é string e nenhum cliente de teste depende de seu formato.
- [ ] Respostas de erro e de limite de taxa carregam o identificador de requisição.
- [ ] Campos obrigatórios, somente saída e imutáveis estão anotados no contrato.
- [ ] A mudança não remove, renomeia ou muda o tipo de campo ou valor publicado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Recursos diferentes usam `cliente`, `customer` e `buyer` para o mesmo conceito | Glossário único, renomear em nova versão e manter aliases temporários |
| `data_criacao`, `createdAt` e `criado` no mesmo contrato | Convenção única de caixa e de sufixo temporal, aplicada por lint |
| Campo vem ora como nulo, ora ausente, ora `""` | Regra única; normalizar na saída |
| Atualização parcial que apaga campos quando o cliente omite | Fusão (ausente = manter) ou máscara de campos |
| Booleano que depois precisou de terceiro estado | Enumeração desde o início |
| Cliente quebra ao receber valor novo de enumeração | Fallback para desconhecido; enumeração aberta declarada |
| Enumeração numérica por ordinal | Cadeia legível e estável; valor zero reservado |
| Identificador numérico de 64 bits chegando arredondado ao cliente | String decimal |
| Preço como `19.9` em ponto flutuante | Objeto com valor decimal exato e moeda |
| Data de aniversário enviada como instante e exibida com um dia a menos | Tipo apenas data |
| `timeout: 30` sem unidade | `timeout_segundos` ou duração textual |
| Cliente extrai o ano ou a região do identificador | Opacidade documentada; remover semântica embutida |
| Identificador numérico sequencial exposto publicamente | String opaca não previsível; autorização por recurso |
| Lista nua como corpo de coleção | Objeto de topo com chave nomeada |
| Envelope genérico duplicando status e cabeçalhos em toda resposta | Corpo direto para recurso; metadados em cabeçalhos |
| Sucesso HTTP com `{"erro": ...}` no corpo | Status coerente; formato de erro separado |
| Variante inferida pela presença de um campo | Discriminador literal obrigatório |
| Suporte sem como localizar a requisição do cliente | Identificador de requisição em cabeçalho e no corpo do erro |
| Servidor confia no identificador de correlação do cliente como chave única | Validar e tratar como dado não confiável |

## Exemplo agnóstico

Guia de estilo mínimo (trecho normativo), seguido de exemplos de mensagens com pseudocódigo de cliente.

```
CONVENÇÕES FIXADAS NO DIA 1
  caixa:            lower_snake_case em todo campo
  booleano:         estado sem prefixo (arquivado, nao ativo)
  instante:         sufixo _em ; "2026-03-04T14:05:09.123Z" (UTC, T e Z maiúsculos)
  dia civil:        sufixo _data ; "1990-07-21"
  duração:          sufixo _segundos (inteiro) ou texto "PT30S"
  identificador:    string opaca, campo "id" ; referências "<recurso>_id"
  dinheiro:         { "valor": "19.90", "moeda": "BRL" }
  inteiro grande:   string decimal
  ausente = nulo = "sem valor" em leitura e escrita total
  atualização parcial: ausente = manter ; nulo = limpar (apenas campos anuláveis)
  enumeração:       aberta por padrão ; cadeia MAIÚSCULA_COM_SEPARADOR ; valor zero = NAO_ESPECIFICADO
  coleção:          { "itens": [...], "proxima_pagina": "<opaco>" }
  erro:             type, code, status, title, detail, instance (id da requisição)
```

Resposta de recurso único (corpo direto):

```
HTTP 200
Id-Requisicao: r_8f3k2m1x9q
Validador: "v42"

{
  "id": "ped_7Hq3zN",
  "cliente_id": "cli_Ax91Lp",
  "status": "AGUARDANDO_PAGAMENTO",
  "total": { "valor": "199.80", "moeda": "BRL" },
  "criado_em": "2026-03-04T14:05:09.123Z",
  "entrega_prevista_data": "2026-03-12",
  "itens": [],
  "observacao": null                      // equivale a ausente
}
```

Resposta de coleção (objeto de topo, metadados ao lado):

```
HTTP 200
{
  "itens": [ { "id": "ped_1", ... }, { "id": "ped_2", ... } ],
  "proxima_pagina": "eyJvIjoyMH0"         // opaco; ausente na última página
}
```

União discriminada com discriminador de enumeração aberta:

```
{ "id": "pag_1", "meio": "CARTAO",  "ultimos_digitos": "4242" }
{ "id": "pag_2", "meio": "BOLETO",  "linha_digitavel": "..." }
```

Pseudocódigo de cliente tolerante:

```
funcao tratarPagamento(p):
    escolha p.meio:
        "CARTAO": exibirCartao(p.ultimos_digitos)
        "BOLETO": exibirBoleto(p.linha_digitavel)
        padrao:   exibirGenerico(p.id)        // meio desconhecido: preserva e não quebra

funcao lerPedido(r):
    ignorar campos desconhecidos em r
    itens = r.itens ?? []                     // nulo ou ausente viram lista vazia
    total = decimalExato(r.total.valor)       // nunca ponto flutuante
    // r.id é guardado e devolvido como está; nunca analisado
```

Atualização parcial por fusão:

```
PATCH /pedidos/ped_7Hq3zN
{ "observacao": "deixar na portaria" }        // altera só a observação
{ "observacao": null }                        // limpa a observação
{ }                                           // nada muda
```

Resposta de erro com identificador de requisição:

```
HTTP 503
Id-Requisicao: r_9d2n4p6t1w
Content-Type: application/problem+json
Retry-After: 5
{ "type": "https://api.exemplo/erros/indisponivel", "code": "INDISPONIVEL", "status": 503,
  "title": "Serviço indisponível", "detail": "Tente de novo em instantes.",
  "instance": "r_9d2n4p6t1w", "retryable": true, "retry_after_seconds": 5 }
```

## Referências

**Livros**

- Mark Massé, *REST API Design Rulebook*, cap. 4 (Metadata Design) e cap. 5 (Representation Design) — https://www.oreilly.com/library/view/rest-api-design/9781449317904/ch05.html (acesso negado ao texto, 403; lista de capítulos confirmada por resultado de busca) — (não aberto: citado por conhecimento consolidado) — embasa: preferência por JSON como representação, organização de metadados em cabeçalhos e representação consistente de coleções e erros; as regras deste tópico que vêm dele estão confirmadas pelas outras fontes abertas abaixo.
- Phil Sturgeon, *Build APIs You Won't Hate* — https://apisyouwonthate.com/books/build-apis-you-wont-hate — embasa: escopo do livro (dados embutidos de forma consistente, paginação, HATEOAS, evolução de schema e depreciação); só a página oficial de descrição foi lida, sem texto de capítulo. — https://www.bennadel.com/blog/3227-build-apis-you-wont-hate-by-phil-sturgeon.htm — embasa: resenha que confirma o escopo (endpoints, códigos de erro como índices estáveis, versionamento como risco calculado).
- JJ Geewax, *API Design Patterns* — (não aberto: citado por conhecimento consolidado) — embasa: padrões de presença de campo, valores efetivos e semântica de comportamento de campo; confirmado pelas orientações abertas do mesmo autor/organização em aip.dev, listadas abaixo.

**Artigos/papers**

- RFC 8259, *The JavaScript Object Notation (JSON) Data Interchange Format* — https://www.rfc-editor.org/rfc/rfc8259 — embasa: faixa e precisão de números (inteiros seguros ±(2^53 − 1)), chaves duplicadas, objeto não ordenado, literal nulo sem semântica.
- RFC 3339, *Date and Time on the Internet: Timestamps* — https://www.rfc-editor.org/rfc/rfc3339 — embasa: formato de instante, deslocamento explícito, `Z`, ordenação textual, uso de UTC.
- RFC 9557, *Date and Time on the Internet: Timestamps with Additional Information* — https://www.rfc-editor.org/rfc/rfc9557 — embasa: atualiza a RFC 3339; `Z` significa que o instante em UTC é conhecido e o deslocamento local não; sufixo para a zona.
- RFC 7396, *JSON Merge Patch* — https://www.rfc-editor.org/rfc/rfc7396 — embasa: nulo significa remoção na fusão, impossibilidade de armazenar nulo como valor, listas substituídas por inteiro.
- *JSON:API Specification* — https://jsonapi.org/format/ — embasa: objeto de topo obrigatório, `data` e `errors` nunca coexistem, identificadores como strings, regras de nomes de membro, ausência na atualização parcial, tolerância a membros desconhecidos.

**Blogs**

- Vinay Sahni, *Best Practices for Designing a Pragmatic RESTful API* — https://www.vinaysahni.com/best-practices-for-a-pragmatic-restful-api — embasa: corpo direto sem envelope por padrão, metadados em cabeçalhos, debate camelo versus serpente, armazenar identificadores em vez de URLs.

**Sites/guias de referência**

- Google AIP-126 (Enumerations) — https://google.aip.dev/126 — embasa: valor zero não especificado, conjuntos que mudam com frequência como texto, uso de padrões externos, booleano apenas sem flexibilidade futura.
- Google AIP-140 (Field names) — https://google.aip.dev/140 — embasa: uniformidade de nomes, plural, sem preposição, adjetivo antes do substantivo, sem verbos, booleanos.
- Google AIP-142 (Time and duration) — https://google.aip.dev/142 — embasa: tipos e sufixos para instante, data, hora, duração, unidade explícita em representação numérica.
- Google AIP-122 (Resource names) — https://google.aip.dev/122 — embasa: identificadores como string, nomes canônicos que o usuário armazena, estabilidade entre versões.
- Google AIP-129 (Server-modified values and defaults) — https://google.aip.dev/129 — embasa: campo do cliente nunca sobrescrito pelo servidor, campo somente de saída com valor efetivo.
- Google AIP-149 (Field presence) — https://google.aip.dev/149 — embasa: distinguir padrão de não informado só quando necessário, impacto de mudar a presença em campo existente.
- Google AIP-203 (Field behavior documentation) — https://google.aip.dev/203 — embasa: anotações de obrigatório, opcional, somente saída, imutável e quais mudanças são incompatíveis.
- Protocol Buffers, *Proto Best Practices* — https://protobuf.dev/best-practices/dos-donts/ — embasa: valor zero não especificado sem significado, booleano só para dois estados, nunca reutilizar números de campo, reservar remoções.
- Protocol Buffers, *ProtoJSON Format* — https://protobuf.dev/programming-guides/json/ — embasa: inteiros de 64 bits como string, nulo aceito como ausente, omissão de padrões, timestamp normalizado para Z.
- Microsoft, *Azure REST API Guidelines* — https://raw.githubusercontent.com/microsoft/api-guidelines/vNext/azure/Guidelines.md — embasa: não enviar nulo (omitir), ausente igual a nulo, nulo só em fusão, enumerações extensíveis por padrão, RFC 3339, identificador de requisição opaco devolvido em cabeçalho e usado em logs.
- Microsoft, *Graph REST API Guidelines* — https://github.com/microsoft/api-guidelines/blob/vNext/graph/GuidelinesGraph.md — embasa: nomenclatura, enumerações evolutivas, sufixos temporais, discriminador obrigatório quando o tipo é ambíguo, padrões hierarquia, facetas e conjunto plano.
- Zalando, *RESTful API Guidelines* — https://opensource.zalando.com/restful-api-guidelines/ — embasa: serpente obrigatória, ausente igual a nulo, sem nulo em booleano e lista vazia em vez de nulo, enumerações abertas, formatos de data, tipo dinheiro, identificadores strings opacas e nunca reciclados, objeto de topo, propagação de identificador de fluxo.
