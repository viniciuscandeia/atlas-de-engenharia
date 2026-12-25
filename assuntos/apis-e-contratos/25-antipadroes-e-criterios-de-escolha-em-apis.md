---
assunto: apis-e-contratos
topico: antipadroes-e-criterios-de-escolha-em-apis
resumo: "Catálogo de antipadrões de design de API, lista de prontidão para produção e mapa de decisão que calibra o rigor ao tipo de consumidor e ao custo de mudança."
quando_ler: "ao revisar um contrato de API antes de publicá-lo, ao diagnosticar uma API difícil de evoluir ou ao decidir quanto rigor de design aplicar a uma API interna, de parceiros ou pública"
relacionados: [apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/02-estilos-de-api-e-criterios-de-escolha, apis-e-contratos/09-paginacao, apis-e-contratos/10-formato-de-erro, apis-e-contratos/12-idempotency-keys, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/16-versionamento-de-api, apis-e-contratos/18-contrato-de-rate-limiting-e-quotas, apis-e-contratos/24-governanca-e-ciclo-de-vida-de-apis]
---
# Antipadrões e critérios de escolha em APIs

## Conceitos

**Antipadrão de API** é uma decisão de design que parece razoável no momento, é repetida com frequência e produz custo recorrente para consumidores ou para quem mantém o contrato. O que distingue um antipadrão de um simples erro é a recorrência e a assimetria de custo: corrigir antes da publicação custa uma edição de especificação; corrigir depois custa coordenação com todos os consumidores.

**Contrato publicado é permanente na prática.** Uma API pública é um compromisso: o que pode ser adicionado depois não pode, em geral, ser removido. A Lei de Hyrum amplia isso: com consumidores suficientes, todo comportamento observável passa a ser dependência de alguém, esteja ou não documentado. A interface efetiva é a documentada mais tudo o que o servidor faz de forma observável (ordem dos itens, formato de identificadores, latência, texto de mensagens de erro, presença ou ausência de campos). Consequência diretiva: tudo o que a API expõe sem querer vira contrato.

**Custo de mudança** é a variável que organiza este tópico. Ele depende de quantos consumidores existem, de quanto controle o dono da API tem sobre eles e de quão rápido eles conseguem atualizar. O rigor de design deve acompanhar esse custo, não o gosto do time.

**Duas famílias de falha.**

- *Acoplamento*: o contrato espelha a implementação (banco, classes, filas, topologia de serviços), de modo que mudar o interior exige mudar o contrato.
- *Omissão*: o contrato não declara o que o consumidor precisa para operar com segurança (limites, erros, paginação, idempotência, política de mudança), então cada consumidor descobre por tentativa e erro, e o comportamento acidental vira dependência.

**Tipos de consumidor** (eixo de calibração): consumidor interno do mesmo time (mudança coordenada em um deploy), interno de outros times (mudança coordenada por conversa, ciclos distintos), parceiros (contrato formal, número limitado, relacionamento comercial) e público (desconhecido, sem coordenação possível, ciclo de atualização arbitrário).

Este tópico sintetiza os demais do assunto em forma de decisão. Antipadrões de mensageria estão em [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/), limites de escalabilidade em [escalabilidade e performance](../escalabilidade-e-performance/), segurança de API em [segurança por design](../seguranca-por-design/) e code smells em [design de código](../design-de-codigo/). Nenhum é explicado aqui.

## Regras

1. **DEVE** modelar o contrato a partir das tarefas e entidades de negócio do consumidor, não das tabelas, classes ou mensagens internas. Porque: o contrato sobrevive à implementação; cada tabela exposta é uma dependência que impede refatorar o armazenamento e ainda aumenta a superfície de ataque e o risco de vazamento de dados.
2. **DEVE** manter uma camada de mapeamento explícita entre o modelo interno e o modelo do contrato. Porque: o mapeamento é o ponto onde mudanças internas são absorvidas sem tocar os consumidores.
3. **DEVE** tratar como interface pública tudo o que o servidor emite: nomes de campos, formatos de identificadores, ordenação padrão, valores padrão, códigos de erro e mensagens estruturadas. Porque: pela Lei de Hyrum, o consumidor depende do que observa, e mudar o observável é quebra mesmo sem alteração de esquema.
4. **DEVE** declarar paginação em toda coleção que possa crescer, desde a primeira versão, com limite máximo e tamanho padrão documentados. Porque: introduzir paginação depois é mudança incompatível, e coleção sem limite é causa clássica de resposta lenta e de falha em cascata.
5. **DEVE** usar códigos de status que reflitam o resultado real e reportar falhas com um formato de erro estruturado e estável (tipo de erro legível por máquina, mensagem para humanos, detalhes por campo quando aplicável). Porque: sucesso com erro no corpo quebra cache, monitoramento, políticas de repetição e bibliotecas cliente, que decidem pelo código. Ver [formato de erro](./10-formato-de-erro.md).
6. **DEVE** tornar idempotente toda operação de escrita que o cliente possa repetir por timeout ou falha de rede, com chave de idempotência fornecida pelo cliente quando o método não for idempotente por natureza. Porque: sem isso, cada retry é um risco de duplicação de efeito (cobrança, pedido, envio). Ver [idempotency keys](./12-idempotency-keys.md).
7. **DEVE** documentar todo limite que o consumidor pode atingir (tamanho de página, tamanho de corpo, taxa de requisições, quotas, tempo máximo de operação, tamanho máximo de campos) e sinalizar o esgotamento de forma padronizada, com indicação de quando tentar de novo. Porque: limite não documentado só é descoberto em produção, e o valor descoberto vira contrato. Ver [rate limiting](./18-contrato-de-rate-limiting-e-quotas.md).
8. **DEVE** tornar abertos (extensíveis) os conjuntos de valores enumerados em respostas, documentar que novos valores podem aparecer e exigir que clientes tratem valor desconhecido com comportamento padrão seguro. Porque: enumeração fechada transforma cada novo valor em quebra; enumeração aberta custa uma linha de documentação.
9. **DEVE** classificar cada mudança como compatível ou incompatível antes de publicá-la e verificar isso por ferramenta contra a especificação anterior. Porque: quebra silenciosa nasce de revisão humana que não enxerga campo que mudou de tipo, formato ou padrão. Ver [compatibilidade e evolução](./14-compatibilidade-e-evolucao-de-schema.md).
10. **DEVE** exigir de consumidores tolerância a campos desconhecidos (leitor tolerante: lê só o que usa, ignora o resto) e documentar essa exigência. Porque: sem ela, adicionar campo, que é a mudança mais comum e barata, passa a ser quebra.
11. **DEVE** limitar a API ao que há caso de uso concreto. Na dúvida, deixar de fora. Porque: acrescentar é possível, remover não; cada elemento exposto é compromisso permanente.
12. **DEVERIA** oferecer ao consumidor meios de reduzir round trips sem multiplicar endpoints: recursos compostos pensados para a tarefa, expansão opcional de relacionamentos, seleção de campos, operações em lote com limite. Porque: API granular demais (um endpoint por atributo) obriga múltiplas chamadas por tarefa; API gorda demais entrega dados que o consumidor não usa. O equilíbrio vem do padrão de uso real.
13. **DEVERIA** adiar versionamento explícito até haver necessidade de quebra, e antes disso preferir evolução aditiva. Porque: versionar prematuramente multiplica superfícies para manter, testar e documentar sem benefício; versionar tarde demais, sem mecanismo previsto, deixa o dono sem saída. Prever o mecanismo (identificador de versão ou negociação) é barato; criar a versão 2 sem necessidade não é. Ver [versionamento](./16-versionamento-de-api.md).
14. **DEVERIA** ter política de deprecação publicada antes da primeira deprecação, com prazo mínimo, sinal legível por máquina na resposta e medição de uso por consumidor. Porque: sem medição não se sabe quem será quebrado; sem prazo, ninguém migra. Ver [deprecação e sunset](./17-deprecacao-e-sunset.md).
15. **DEVERIA** devolver ao cliente apenas o que ele precisa do erro: nunca rastros de pilha, nomes de tabelas, consultas, caminhos de arquivo ou nomes de classes. Porque: vazam implementação, ajudam atacantes e criam dependência sobre texto que ninguém prometeu manter.
16. **DEVERIA** modelar operações longas como recurso de operação consultável, com resposta imediata de aceitação e forma de acompanhar o resultado, em vez de segurar a conexão. Porque: operação longa síncrona estoura timeouts de clientes e intermediários e induz retries que duplicam trabalho. Ver [operações de longa duração](./13-operacoes-de-longa-duracao.md).
17. **EVITAR** expor identificadores internos sequenciais, chaves de partição ou detalhes de armazenamento como parte do contrato. Porque: tornam o identificador previsível, acoplam o contrato ao esquema e impedem migrar o armazenamento.
18. **EVITAR** semântica diferente para o mesmo conceito em endpoints diferentes (paginação, filtros, formato de data, nomes de campos). Porque: o consumidor aprende uma vez; inconsistência custa em cada integração. Ver [convenções de representação](./07-convencoes-de-representacao-de-dados.md).
19. **EVITAR** campos obrigatórios novos em requisições existentes e mudança de valor padrão dentro da mesma versão. Porque: ambos quebram clientes que não mudaram.
20. **EVITAR** que o design nasça da implementação: gerar o contrato a partir do código sem revisão. Porque: o contrato passa a refletir acidentes (campos internos, nomes de classes) e a mudar sempre que o código muda. Em contrato-primeiro, a especificação é revisada antes do código. Ver [descrição formal de contratos](./06-descricao-formal-de-contratos.md).

## Decisões

### Calibração do rigor por tipo de consumidor

| Se o consumidor é | Faça | Senão |
|---|---|---|
| Mesmo time, deploy conjunto | Contrato leve, evolução aditiva por convenção, mudança incompatível coordenada em um release, testes de contrato no pipeline | Se o acoplamento de release começar a atrasar entregas, trate como consumidor de outro time |
| Outro time interno, ciclos distintos | Especificação formal revisada, verificação automática de compatibilidade, canal de aviso de mudança, deprecação com prazo curto (semanas) e medição de uso | Se não há como medir quem usa, não remova nada até haver |
| Parceiro com contrato comercial | Tudo acima, mais política de versões e prazo de suporte por escrito, ambiente de teste estável, limites e quotas por cliente, documentação completa | Se o parceiro é crítico para receita, trate mudança incompatível como projeto de migração gerenciado |
| Público desconhecido | Rigor máximo: paginação, idempotência, limites, erros padronizados, enumerações abertas, documentação e SDK, política de deprecação longa, nenhuma quebra dentro da versão | Se não é possível sustentar essa carga, não publique; mantenha como API de parceiros |

### Escolha entre técnicas dos demais tópicos

| Se | Faça | Senão |
|---|---|---|
| O consumidor é frontend próprio com telas bem conhecidas | Considere API orientada à tela ou consulta flexível para reduzir round trips; aceite acoplamento maior porque o custo de mudança é baixo | Recursos estáveis e genéricos, para não amarrar clientes desconhecidos a telas. Ver [estilos de API](./02-estilos-de-api-e-criterios-de-escolha.md) |
| Muitos consumidores desconhecidos | Contrato orientado a recursos, estável, aditivo, com documentação e SDK. Ver [orientadas a recursos](./03-apis-orientadas-a-recursos.md) | Se o domínio é de ações e não de entidades, RPC com contrato definido por linguagem de interface. Ver [RPC](./04-apis-rpc-e-linguagens-de-definicao-de-interface.md) |
| Cliente precisa de subconjuntos variáveis do mesmo recurso | Seleção de campos ou expansão opcional. Ver [filtragem e projeção](./08-filtragem-ordenacao-e-projecao.md) | Se os usos são poucos e fixos, recursos dedicados por caso de uso |
| A coleção pode passar de algumas dezenas de itens | Paginação por cursor opaco. Ver [paginação](./09-paginacao.md) | Para coleções pequenas, fixas e limitadas por regra de negócio, documentar o limite e ainda reservar o mecanismo de paginação |
| A escrita tem efeito externo irreversível | Chave de idempotência obrigatória, com janela de retenção documentada | Para escrita naturalmente idempotente (substituição total por identificador), basta a semântica do método |
| A operação passa de poucos segundos no percentil alto | Operação assíncrona com recurso de status. Ver [longa duração](./13-operacoes-de-longa-duracao.md) | Síncrona, com limite de tempo documentado |
| O consumidor precisa ser notificado de eventos | Webhook para consumidores externos, fluxo contínuo para clientes conectados. Ver [webhooks](./19-webhooks-de-saida.md) e [tempo real](./20-comunicacao-em-tempo-real-com-o-cliente.md) | Consulta periódica com cabeçalhos condicionais se a latência tolera |
| Há necessidade de quebra | Nova versão ou novo recurso lado a lado, com deprecação da antiga | Se a quebra puder ser evitada com campo novo e comportamento padrão antigo, evite a versão nova |
| Consumidores integram por biblioteca | SDK gerado da especificação e testado contra o contrato. Ver [SDK](./21-design-de-sdk.md) | Documentação e exemplos executáveis, se há poucos consumidores |

### Decisão de versionar

| Se | Faça | Senão |
|---|---|---|
| A mudança é aditiva (campo, endpoint, valor de enum aberto) | Publique sem nova versão, com nota de mudança | |
| A mudança altera tipo, formato, significado, valor padrão ou remove algo | Nova versão major, ou novo recurso, com período de convivência | Reavalie se o ganho justifica o custo de duas versões |
| Há só um consumidor, interno, controlado | Mude e atualize o consumidor no mesmo release | Se não controla o consumidor, não faça |

> Nota (posição minoritária): parte das diretrizes defende evitar versionar e evoluir apenas por extensão compatível, com versão de contrato somente via negociação de tipo de mídia; outras tratam o identificador de versão na URL como mais simples, visível e amigável a cache. A posição dominante nas fontes é a mesma nos dois campos: priorizar compatibilidade e só criar versão quando a quebra for inevitável. A escolha do mecanismo está em [versionamento](./16-versionamento-de-api.md).

> Nota (posição minoritária): a cobrança de enumerações abertas e de campo "total de resultados" varia. Algumas diretrizes desencorajam retornar contagem total porque ela é cara e instável em coleções grandes; outras a permitem como estimativa documentada.

## Checklist

**Ao planejar**

- [ ] Os consumidores estão classificados (mesmo time, internos, parceiros, públicos) e o nível de rigor foi escolhido de acordo.
- [ ] Os casos de uso foram escritos como código de consumidor antes de implementar, e o contrato nasceu deles.
- [ ] O contrato não depende de nomes de tabelas, classes ou mensagens internas; a camada de mapeamento está desenhada.
- [ ] Toda coleção que pode crescer tem paginação, tamanho máximo e padrão.
- [ ] Toda escrita repetível tem estratégia de idempotência decidida.
- [ ] Os modos de erro estão listados (validação, não encontrado, conflito, limite, indisponibilidade) com formato estável.
- [ ] Os limites (corpo, taxa, quota, tempo, tamanho de campo) estão definidos e serão documentados.
- [ ] Há política de compatibilidade, de versionamento e de deprecação escrita antes da publicação.
- [ ] Está decidido quem é o dono do contrato e como a mudança é aprovada.

**Ao revisar (prontidão para produção)**

Contrato

- [ ] A especificação formal existe, é a fonte da documentação e está sob controle de versão.
- [ ] Nenhum campo, valor ou formato existe só porque a implementação o produz.
- [ ] Enumerações de resposta são extensíveis e documentadas como tais.
- [ ] Campos obrigatórios foram revisados; só os realmente necessários são obrigatórios.
- [ ] Identificadores são opacos para o consumidor e estáveis.
- [ ] Datas, valores monetários, unidades e fusos seguem convenção única.
- [ ] Respostas vazias são coleções vazias, não ausência ou nulo ambíguo.

Erros e status

- [ ] Sucesso sempre usa código de sucesso e falha sempre usa código de falha.
- [ ] O formato de erro é único, estruturado, com tipo legível por máquina.
- [ ] Mensagens de erro não expõem pilha, consulta, caminho ou identificadores internos.
- [ ] Erros de validação identificam o campo e a regra.
- [ ] O consumidor distingue erro repetível de erro permanente pelo contrato.

Escrita e concorrência

- [ ] Escritas repetíveis são idempotentes ou aceitam chave de idempotência.
- [ ] Atualizações concorrentes têm mecanismo de detecção de conflito.
- [ ] Operações em lote têm limite de tamanho e semântica clara de sucesso parcial.
- [ ] Operações longas são assíncronas e consultáveis.

Volume e limites

- [ ] Nenhuma coleção devolve resultado ilimitado.
- [ ] Limites de taxa e quotas por cliente estão definidos, sinalizados na resposta e documentados.
- [ ] Tamanhos máximos de requisição, resposta e campos estão documentados e são validados.
- [ ] O custo de uma chamada é previsível: sem filtros arbitrários que percorram o armazenamento inteiro.

Evolução

- [ ] Existe verificação automática de compatibilidade no pipeline contra a versão publicada.
- [ ] A política de versionamento e deprecação está publicada.
- [ ] Há como medir o uso por consumidor e por versão.
- [ ] O caminho de remoção de um endpoint está definido: aviso, prazo, medição, desligamento.

Consumo e operação

- [ ] Há documentação com exemplos executáveis, fluxo de início rápido e catálogo de erros.
- [ ] Existe ambiente de teste para consumidores com dados previsíveis.
- [ ] Identificador de correlação é aceito e devolvido para suporte e diagnóstico.
- [ ] Métricas por operação, por consumidor e por código de resposta existem e têm alertas.
- [ ] Há metas de nível de serviço declaradas e canal de comunicação de incidentes.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| **Contrato espelha o banco**: uma coleção por tabela, nomes de coluna nos campos, chaves estrangeiras expostas como inteiros internos, a mudança de esquema obriga mudar o contrato | Redesenhar por entidade e tarefa de negócio; introduzir camada de mapeamento; identificadores opacos; migrar com campos novos aditivos e deprecar os antigos |
| **API tagarela (granular demais)**: uma tarefa do cliente exige muitas chamadas em sequência, um endpoint por atributo, problema de N+1 do lado do cliente | Agregar em recursos pensados para a tarefa, oferecer expansão ou seleção de campos, operações em lote com limite; medir chamadas por tarefa no cliente |
| **API gorda demais**: toda resposta devolve tudo; clientes móveis descartam 90% do corpo | Seleção de campos, separação entre dados quentes e frios, visões resumidas; medir bytes úteis por resposta |
| **Vazamento de detalhes internos**: pilha de execução, mensagem de driver de banco, nome de classe, identificador interno sequencial, topologia de serviços na resposta | Mapear todas as falhas a um catálogo de erros próprio; registrar o detalhe só no servidor; identificadores opacos |
| **Erros genéricos**: um único tipo "erro interno" ou "requisição inválida" para tudo, mensagem em texto livre que o cliente interpreta por substring | Catálogo de tipos de erro legíveis por máquina, campo e regra violados, indicação de repetibilidade. Ver [formato de erro](./10-formato-de-erro.md) |
| **Sucesso com erro no corpo**: código de sucesso com indicador de falha na carga | Código de status coerente com o resultado; em lote, resposta de múltiplos resultados com status por item |
| **Quebra silenciosa**: mudou tipo, formato, ordem, padrão ou semântica sem aviso; clientes quebram sem erro de esquema | Verificação automática de compatibilidade no pipeline, testes de contrato dirigidos pelo consumidor, nota de mudança, medição de uso |
| **Versionamento prematuro**: versão 2 criada sem quebra real, três versões mantidas, correções replicadas | Evoluir de forma aditiva; reservar o mecanismo e criar versão só quando necessário; consolidar versões antigas com deprecação |
| **Sem estratégia de versionamento**: primeira quebra obriga improviso, sem identificador de versão e sem política | Definir política e mecanismo antes da publicação, mesmo que a primeira versão fique sem uso |
| **Enumeração fechada**: cada novo valor exige nova versão ou quebra clientes que fazem comutação exaustiva | Enum aberto em respostas, documentação "podem surgir novos valores", cliente com ramo padrão |
| **Coleção sem paginação**: a lista cresce e a resposta leva segundos ou estoura memória; adicionar paginação agora é quebra | Paginar desde o início; ao corrigir tarde, criar novo recurso ou nova versão com paginação e manter o antigo com limite duro documentado e prazo de saída |
| **Paginação por deslocamento em dados que mudam**: itens pulados ou repetidos entre páginas, custo crescente para páginas profundas | Cursor opaco; documentar a garantia de consistência. Ver [paginação](./09-paginacao.md) |
| **Escrita sem idempotência**: repetir por timeout duplica cobrança, pedido ou envio | Chave de idempotência por operação, armazenamento do resultado, janela documentada. Ver [idempotency keys](./12-idempotency-keys.md) |
| **Limites não documentados**: tamanho de corpo, taxa, quota e tempo só aparecem como falha em produção | Documentar, validar e sinalizar cada limite; incluir nos testes de contrato |
| **Operação longa síncrona**: requisição segura a conexão por dezenas de segundos; timeouts e retries em cascata | Aceitar, devolver recurso de operação, informar quando consultar de novo. Ver [longa duração](./13-operacoes-de-longa-duracao.md) |
| **Interpretação de texto**: o cliente decide por substring de mensagem, formato de data não declarado, ordenação não prometida | Declarar formalmente tudo o que o cliente pode usar; randomizar ou variar o que não é promessa (ordem sem garantia) para evitar dependência |
| **Semântica inconsistente**: paginação, filtros, datas e nomes mudam de endpoint para endpoint | Guia de estilo, verificação automática de estilo no pipeline, revisão de contrato centralizada |
| **Contrato gerado do código sem revisão**: campos internos aparecem e desaparecem a cada refatoração | Contrato-primeiro, revisão da especificação antes do código, verificação de compatibilidade entre versões |
| **Sem caminho de saída**: endpoints antigos nunca são desligados porque ninguém sabe quem os usa | Medir uso por consumidor, política de deprecação, sinal legível por máquina na resposta, datas de desligamento. Ver [deprecação e sunset](./17-deprecacao-e-sunset.md) |
| **Rigor desalinhado**: API pública tratada como interna (sem limites, sem política de mudança) ou API interna de um time tratada como pública (cerimônia que atrasa entregas) | Reclassificar o consumidor e aplicar a tabela de calibração |
| **Dependência de comportamento acidental**: consumidores dependem de ordem de itens, tempo de resposta ou formato de identificador não prometido | Declarar o que não é garantido; mudar o acidental de propósito de tempos em tempos (ordem aleatória quando não prometida); testes de consumidor |

### Sinais de que o contrato está acoplado demais à implementação

- O nome de um campo é o nome de uma coluna, de uma propriedade de classe ou de um campo de mensagem interna.
- A mudança de esquema do armazenamento exige mudar a especificação da API.
- Identificadores são chaves internas sequenciais e previsíveis.
- A estrutura do payload reproduz a estrutura de tabelas (junções expostas, tabelas de associação como recursos).
- A forma do erro depende da biblioteca ou camada que falhou.
- A ordem e o filtro padrão dependem do índice que existe hoje.
- Uma refatoração interna sem mudança de comportamento de negócio gera diferença no diff da especificação.
- Para entender um campo é preciso ler o código do servidor.
- O contrato menciona tecnologia (formato de armazenamento, nome de fila, nome de serviço).

Cada sinal tem a mesma correção: reintroduzir a camada de mapeamento e redesenhar o contrato em termos do domínio do consumidor.

### Erros de design mais caros de corrigir depois da publicação

Em ordem aproximada de custo de correção (cresce com o número de consumidores):

1. Ausência de paginação em coleções (quebra a forma da resposta).
2. Tipos, formatos e significados de campos errados (quebra parsing e regras).
3. Contrato que espelha o armazenamento (prende a implementação).
4. Identificadores inadequados (previsíveis, internos, mutáveis, ou com formato que clientes interpretam).
5. Enumerações fechadas e campos obrigatórios em excesso.
6. Sucesso com erro no corpo e erros sem estrutura (clientes escrevem lógica própria para contornar).
7. Falta de idempotência (corrigir exige novo mecanismo e mudança de cliente).
8. Falta de política de versão e deprecação (impossível retirar o que já existe sem contrato prévio).

Erros baratos de corrigir: documentação, mensagens de texto livre que não foram prometidas, ordem de campos, adição de campos opcionais, adição de limites documentados que já valiam na prática.

## Exemplo agnóstico

Revisão de prontidão de um contrato fictício de pedidos, em pseudocódigo declarativo. Contrato inicial, com antipadrões:

```
# antes
GET /order_rows                        # espelha tabela
  -> 200 [ {id: 4812, cust_fk: 77, status_cd: 3, created: "03/12/26 10:00"}, ... ]  # sem paginação, sem limite, enum numérico fechado
GET /order_rows/4812/total             # um endpoint por atributo
POST /createOrder                      # sem idempotência
  -> 200 { ok: false, msg: "ERR_DB_DEADLOCK: lock timeout on t_order" }       # erro no corpo, vaza detalhe
```

Contrato revisado:

```
# depois
GET /orders?status=open&page_size=50&page_token=<opaco>
  -> 200 {
       items: [ {id: "ord_9f3a...", customer_id: "cus_21b7...", status: "OPEN",   # enum aberto, identificadores opacos
                 total: {amount: "129.90", currency: "BRL"},                      # formato único documentado
                 created_at: "2026-12-03T10:00:00Z"}, ... ],
       next_page_token: "<opaco ou ausente na última página>"
     }
     # documentado: page_size máx. 200, padrão 50; "status" pode ganhar novos valores

POST /orders
  cabeçalho: chave-de-idempotência: <uuid do cliente>                              # repetição devolve o resultado original
  -> 201 { id: "ord_...", ... }
  -> 409 { code: "OPERACAO_EM_ANDAMENTO", retryable: true, ... }                   # mesma chave, ainda executando
  -> 422 { code: "CHAVE_COM_OUTRO_CONTEUDO", retryable: false, ... }               # chave reutilizada com outro corpo
  -> 429 { code: "LIMITE_DE_TAXA_EXCEDIDO", retry_after_seconds: 12, ... }         # limite sinalizado
  -> 503 { code: "INDISPONIVEL", retryable: true, ... }                            # sem detalhe interno
  # erros em formato único: { type, code, status, title, detail, instance, retryable,
  #                           errors: [ {pointer, code, detail} ] }

GET /orders/{id}?expand=customer         # evita N chamadas quando o cliente precisa do cliente junto
```

Verificação de pipeline (pseudocódigo):

```
para cada mudança de especificação:
    diff = comparar(especificacao_publicada, especificacao_proposta)
    se diff contém {campo removido, tipo alterado, obrigatório novo, padrão alterado,
                    valor removido de enum, limite reduzido}:
        falhar("mudança incompatível: exige nova versão ou novo recurso")
    senão:
        registrar_nota_de_mudanca(diff)
```

## Referências

**Livros**

- Michael T. Nygard, *Release It!* (2ª ed.), capítulo "Create Stability", seção "Stability Antipatterns" (Integration Points, Slow Responses, Unbounded Result Sets, entre outros) — https://pragprog.com/titles/mnee2/release-it-second-edition/ — embasa: coleções sem limite e respostas lentas como causas de falha em cascata; justificativa de limites e paginação desde o início (aberto apenas a página oficial com sumário e um trecho da prévia do Google Books; o conteúdo dos capítulos não foi lido, citado por conhecimento consolidado e confirmado pelas diretrizes abertas de paginação)
- Olaf Zimmermann et al., *Patterns for API Design* (Microservice API Patterns), categorias Foundation, Responsibility, Structure, Quality e Evolution — https://microservice-api-patterns.org/ — embasa: vocabulário de padrões (Pagination, Wish List, Rate Limit, Error Report, Version Identifier, Two In Production, Aggressive Obsolescence) e a classificação de tipos de API pelo público (pública, comunitária, interna à solução); (livro não aberto, apenas o site oficial do projeto; detalhes por capítulo citados por conhecimento consolidado)
- JJ Geewax, *API Design Patterns* (padrões de compatibilidade, paginação e idempotência, base das propostas de design de API abertas citadas abaixo) — (não aberto: citado por conhecimento consolidado) — embasa: as mesmas regras de paginação desde o início e compatibilidade, confirmadas pelas propostas abertas AIP-158 e AIP-180

**Artigos/papers**

- Joshua Bloch, "How to Design a Good API and Why it Matters" (slides, OOPSLA 2006) — https://www.cin.ufpe.br/~if669/files/MaterialDeEnsino/Referencias/api-design-oopsla-2006.pdf — embasa: "APIs públicas são para sempre", "pode sempre adicionar, nunca remover", não deixar detalhes de implementação vazarem, API tão pequena quanto possível, documentar tudo, falhar cedo
- Joshua Bloch, "API Design" (resumo da palestra) — https://www.infoq.com/articles/API-Design-Joshua-Bloch — embasa: "na dúvida, deixe de fora", escrever casos de uso antes de implementar, evitar limites fixos, princípio da menor surpresa

**Blogs**

- Hyrum Wright, "Hyrum's Law" — https://www.hyrumslaw.com/ — embasa: com consumidores suficientes, todo comportamento observável vira dependência, inclusive desempenho
- Martin Fowler, "Tolerant Reader" — https://martinfowler.com/bliki/TolerantReader.html — embasa: consumidor que lê só o que precisa e ignora campos desconhecidos permite evolução aditiva; ligação com contratos dirigidos pelo consumidor
- Phil Sturgeon, APIs You Won't Hate (blog) — https://apisyouwonthate.com/blog/ — embasa: tema de detecção automática de mudanças incompatíveis em especificações (apenas a página de listagem foi aberta; não se cita conteúdo de posts)

**Sites/guias de referência**

- Azure Architecture Center, antipadrão "Chatty I/O" — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/chatty-io/ — embasa: API tagarela, expor atributos individuais em chamadas separadas, equilíbrio com busca excessiva, sintomas e diagnóstico
- Azure Architecture Center, "Web API Design Best Practices" — https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design — embasa: evitar APIs que espelham a estrutura do banco, camada de mapeamento, evitar muitos recursos pequenos, operações assíncronas, paginação
- Google API Improvement Proposals, AIP-180 (compatibilidade retroativa) — https://google.aip.dev/180 — embasa: o que é mudança compatível e incompatível, enums extensíveis em respostas, padrões estáticos, compatibilidade semântica
- Google API Improvement Proposals, AIP-158 (paginação) — https://google.aip.dev/158 — embasa: paginação desde o início, adicioná-la depois é incompatível, tokens opacos, padrão não infinito
- Zalando RESTful API Guidelines — https://opensource.zalando.com/restful-api-guidelines/ — embasa: não expor pilha de execução, listas abertas de valores, paginação obrigatória e por cursor, não quebrar compatibilidade, chave de idempotência, formato padronizado de erro, código 429 para limite de taxa (posição minoritária sobre versionamento: evitar versionar e usar tipo de mídia, em vez de URL)
- Microsoft API Guidelines (Azure) — https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md — embasa: enums extensíveis, paginação tardia como quebra, operações de longa duração, repetição segura de requisições
- Microservice API Patterns, padrão Wish List — https://microservice-api-patterns.org/patterns/quality/dataTransferParsimony/WishList — embasa: seleção de campos para reduzir transferência e aliviar limites de taxa
