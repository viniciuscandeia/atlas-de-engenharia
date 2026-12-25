---
assunto: apis-e-contratos
topico: contrato-de-escrita-e-concorrencia
resumo: "Semântica das escritas em uma API: substituição versus atualização parcial, máscaras de campos, criação e upsert, remoção lógica, validadores de versão contra atualização perdida e operações em lote atômicas ou com sucesso parcial."
quando_ler: "ao definir operações de criar, atualizar, remover ou enviar em lote em uma API, ou ao decidir como clientes concorrentes evitam sobrescrever mudanças uns dos outros"
relacionados: [apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/03-apis-orientadas-a-recursos, apis-e-contratos/07-convencoes-de-representacao-de-dados, apis-e-contratos/10-formato-de-erro, apis-e-contratos/12-idempotency-keys, apis-e-contratos/13-operacoes-de-longa-duracao, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, banco-de-dados/INDICE.md]
---
# Contrato de escrita: atualização parcial, concorrência e operações em lote

## Conceitos

**Escrita** é qualquer operação que modifica o estado de um recurso: criar, substituir, atualizar parcialmente, remover. O contrato de escrita define o que o cliente envia, o que o servidor garante e o que devolve. Três problemas dominam o desenho.

1. **Ambiguidade da ausência.** Em um corpo de atualização parcial, um campo ausente pode significar "não mexa" ou "limpe". Sem convenção explícita, o servidor adivinha e o cliente é surpreendido. Valores padrão da linguagem (zero, string vazia, falso) agravam: um `false` enviado é indistinguível de um `false` que nunca foi informado.
2. **Atualização perdida (lost update).** Dois clientes leem a mesma versão, editam localmente e gravam. A última gravação vence e apaga a primeira sem que ninguém perceba. O contrato precisa dar ao cliente um meio de dizer "só grave se o recurso ainda estiver na versão que li".
3. **Falha parcial em lote.** Enviar N operações em uma requisição economiza viagens de rede, mas obriga o contrato a dizer o que acontece quando a operação K falha: tudo desfeito ou o restante aplicado.

### Substituição total versus atualização parcial

- **Substituição total:** o corpo representa o recurso inteiro e o estado anterior é descartado. É idempotente por natureza. Fragilidade: um cliente que desconhece um campo novo adicionado pelo servidor o apaga ao devolver o corpo antigo. Por isso, adicionar campos a um recurso substituível por inteiro tende a ser mudança incompatível (ver [compatibilidade e evolução de schema](./14-compatibilidade-e-evolucao-de-schema.md)).
- **Atualização parcial:** o corpo descreve apenas a mudança. O método de atualização parcial do protocolo HTTP não é seguro nem idempotente por definição, embora uma requisição específica possa ser construída para ser. O servidor deve aplicar todas as mudanças ou nenhuma, nunca expondo representação parcialmente modificada.

### Formatos de atualização parcial

| Formato | Como descreve a mudança | Limites |
|---|---|---|
| **Documento de fusão (merge patch)** | Espelha a forma do recurso. Membro presente substitui; membro com valor nulo remove; objeto aninhado é fundido recursivamente. | Não consegue gravar nulo como valor (nulo significa remover). Arrays são substituídos por inteiro. Inadequado para documentos em que nulo tem significado próprio. |
| **Lista de operações (patch por operações)** | Array ordenado de operações (adicionar, remover, substituir, mover, copiar, testar) endereçadas por ponteiro de caminho. Aplicadas em sequência, atomicamente. | Mais verboso. Endereçamento de array por índice é frágil sob concorrência. A operação "testar" permite precondição dentro do próprio documento. |
| **Corpo parcial com máscara de campos** | O corpo traz o recurso parcial e uma lista explícita de caminhos de campos a aplicar. Campo na máscara é sobrescrito (mesmo que ausente no corpo, vira limpo); campo fora da máscara é preservado. | Exige que cliente e servidor entendam a sintaxe de caminhos. Sintaxe para itens de mapa e de listas precisa ser definida. |
| **Operação nomeada (comando)** | Endpoint específico para uma mudança de domínio ("cancelar", "aprovar"). | Não é atualização genérica. Serve para campos de estado e transições, que não devem ser graváveis diretamente. |

### Máscara de campos

A máscara resolve a ambiguidade de ausência: **o que está na máscara é escrito; o que não está é preservado**. Convenções comuns:

- Caminhos referem-se a campos do recurso, não da requisição, com separador de nível (por exemplo `endereco.cidade`).
- Máscara omitida: tratar como "todos os campos preenchidos (não vazios) do corpo". Em linguagens onde "preenchido" confunde com valor padrão, essa regra é a fonte clássica de bugs; exigir máscara explícita é mais seguro.
- Máscara presente e vazia: nenhuma mudança, devolver o recurso atual.
- Curinga (`*`): substituição total. É convenção da API, não padrão universal; só use se documentado.
- Caminho inválido ou de campo somente leitura: rejeitar com erro de validação, nunca ignorar em silêncio.

### Criação, identificador e upsert

- **Identificador gerado pelo servidor:** o cliente envia o corpo sem identificador em uma operação de "criar na coleção"; a resposta traz o identificador e a localização do novo recurso. Não é idempotente sem apoio adicional (ver [idempotency keys](./12-idempotency-keys.md)).
- **Identificador escolhido pelo cliente:** o cliente envia o identificador (ou o nome do recurso) e o servidor valida formato e unicidade. Convém restringir o formato aceito. O contrato declara o que a repetição recebe:
  - *Identificador como chave de deduplicação* (padrão): repetir com o mesmo conteúdo devolve o recurso já criado, com significado de sucesso; conteúdo diferente devolve conflito. O cliente que perdeu a resposta repete e segue.
  - *Criação estrita* (precondição "não existe"): qualquer repetição falha, mesmo a do próprio autor. Só serve se o cliente, ao receber a falha, relê o recurso e compara com o que enviou, para saber se a criação anterior foi dele. Ver [idempotency keys](./12-idempotency-keys.md).
- **Upsert (criar se não existir):** substituição total no endereço do recurso é naturalmente upsert quando o identificador é do cliente. Para atualização parcial, upsert deve ser **opt-in explícito** na requisição, porque transforma um erro de "não encontrado" (muitas vezes um erro do cliente) em criação silenciosa. Quando permitido, os campos obrigatórios da criação continuam exigidos, e a autorização de criar deve ser checada à parte da de atualizar.
- **Criar só se não existir:** uma precondição "nenhuma versão existente" torna a criação segura contra corrida entre dois clientes que escolheram o mesmo identificador.

### Remoção lógica

Remoção lógica marca o recurso como removido em vez de apagá-lo. Reflexos no contrato:

- O recurso removido carrega campos observáveis: instante da remoção e instante previsto de purga definitiva.
- A leitura direta por identificador devolve o recurso marcado (e não "não encontrado"); listagens o omitem por padrão e oferecem opção explícita para incluí-lo.
- Existe operação de restauração; restaurar recurso que não está removido retorna conflito.
- Recriar um recurso com o mesmo identificador durante o período de retenção deve ser definido (em geral, conflito).
- Remoção física, retenção e conformidade com apagamento de dados pertencem ao [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/).

### Controle de concorrência exposto ao cliente

O servidor entrega junto de cada representação um **validador de versão** (marca de versão opaca, derivada do estado ou de um contador). O cliente o devolve na escrita como **precondição**. Se a versão atual difere, a escrita é rejeitada e nada muda; o cliente reconcilia (relê, mescla, tenta de novo ou pergunta ao usuário). Isto é concorrência otimista **no contrato**; como o banco a implementa (bloqueio otimista ou pessimista de linha) está em [banco de dados](../banco-de-dados/INDICE.md).

- **Validador forte:** identifica representação byte a byte. A precondição de escrita exige comparação forte.
- **Validador fraco:** indica equivalência semântica. Serve a cache, não a proteção de escrita.
- **Precondição "existe e é esta versão":** protege atualização e remoção.
- **Precondição "não existe":** protege criação.
- **Validador por instante de modificação:** possível, mas de resolução limitada (um segundo, por exemplo) e pior que a marca de versão. Preferir a marca de versão.
- **Exigir a precondição:** o servidor pode rejeitar escritas sem precondição com um status específico de "precondição obrigatória", forçando clientes a participar do protocolo. Sem exigência, o cliente que omite a precondição reintroduz a atualização perdida.
- Cache HTTP e validação de resposta em cache ficam em [03-apis-orientadas-a-recursos](./03-apis-orientadas-a-recursos.md); aqui interessa só o uso do validador em escrita.

### Operações em lote

Lote agrupa várias operações do mesmo tipo (obter, criar, atualizar, remover) em uma requisição. A decisão central é a semântica de falha:

- **Atômico:** todas as operações têm sucesso ou nenhuma é aplicada. Resposta simples; exige transação sobre todos os itens, o que limita tamanho do lote e a distribuição entre partições.
- **Sucesso parcial:** cada item tem resultado próprio. Resposta contém um resultado por item (identificado pela posição ou por chave) com sucesso ou erro individual. Exige que o cliente trate lote misto e que cada item seja independente.
- Lotes de leitura são atômicos por convenção: se um item não pode ser lido, a requisição falha; quem quer resultados parciais usa listagem.
- Importação e exportação de volume feitas pelo usuário ficam em [documentação e experiência do desenvolvedor](./23-documentacao-e-experiencia-do-desenvolvedor.md) e no assunto de [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/), não aqui.

### O que a resposta de uma escrita devolve

- **Criação:** estado de criado, a representação completa do recurso criado (com identificador, versão e campos calculados) e a localização do recurso.
- **Atualização e substituição:** representação completa e atual, incluindo a nova versão. Sem isso o cliente precisa reler e perde a atomicidade da visão.
- **Remoção:** corpo vazio; para remoção lógica, a representação marcada como removida.
- **Respostas parciais** são permitidas quando o contrato oferece projeção de campos (ver [filtragem, ordenação e projeção](./08-filtragem-ordenacao-e-projecao.md)).
- **Operação demorada:** devolver um recurso de operação em vez do recurso (ver [operações de longa duração](./13-operacoes-de-longa-duracao.md)).
- Erros seguem o [formato de erro](./10-formato-de-erro.md).

## Regras

1. **DEVE** distinguir "não enviado" de "limpar" com mecanismo explícito (máscara de campos, ou convenção de remoção em documento de fusão). Porque: sem isso, o servidor interpreta ausência de forma arbitrária e apaga ou preserva dados contra a intenção do cliente.
2. **DEVE** tornar campos somente leitura, de estado calculado ou de identidade não graváveis em atualização e rejeitar caminhos inválidos com erro de validação. Porque: ignorar em silêncio esconde bugs do cliente e permite escrita indireta de estado.
3. **DEVERIA** oferecer atualização parcial como operação principal de modificação e deixar a substituição total apenas para recursos pequenos e estáveis. Porque: substituição total faz clientes antigos apagarem campos que não conhecem e transforma cada novo campo em risco de quebra.
4. **DEVE** aplicar uma atualização parcial de forma atômica: todas as mudanças ou nenhuma. Porque: expor recurso parcialmente modificado viola qualquer invariante do recurso.
5. **DEVE** expor um validador de versão em toda representação de recurso modificável e aceitá-lo como precondição em atualização, substituição e remoção. Porque: é o único meio de o contrato impedir atualização perdida sem bloqueio no cliente.
6. **DEVE** comparar o validador com comparação forte na escrita e rejeitar divergência sem alterar o recurso, com status de precondição falha. A comparação e a gravação **DEVEM** ser uma operação atômica no armazenamento: escrita condicional à versão, trava de linha antes da leitura ou isolamento serializável com nova tentativa ([controle otimista](../concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md)). Porque: validador fraco aceita representações diferentes como iguais; e ler, comparar e gravar dentro de uma transação de leitura confirmada deixa duas requisições passarem no teste com a mesma versão, e a segunda apaga a primeira.
7. **DEVERIA** exigir a precondição em recursos de alto risco de colisão (configuração compartilhada, saldos, documentos editados por pessoas) e responder com status de precondição obrigatória quando faltar. Porque: precondição opcional é ignorada por clientes preguiçosos.
8. **DEVE** devolver na falha de precondição informação suficiente para reconciliar (estado atual ou como obtê-lo, versão atual). Porque: o cliente precisa decidir entre reler, mesclar ou descartar.
9. **DEVE** devolver, em toda escrita bem-sucedida, a representação completa atual do recurso com a nova versão. Porque: o cliente encadeia a próxima escrita sem uma leitura extra que poderia pegar versão já modificada por terceiros.
10. **DEVE** tornar o upsert opt-in explícito, exigir os campos obrigatórios de criação quando ele criar e verificar autorização de criação. Porque: upsert implícito converte erro de endereçamento em criação silenciosa e amplia privilégios sem querer.
11. **DEVE** usar a precondição "não existe" na criação com identificador escolhido pelo cliente quando duplicata for erro, e documentar que o cliente relê e compara ao receber a falha. Porque: duas criações simultâneas com o mesmo identificador, sem isso, competem e a última pode sobrescrever; e a falha recebida numa repetição pode ser o sucesso da tentativa anterior.
12. **DEVE** validar formato, tamanho e unicidade de identificadores escolhidos pelo cliente e documentar a regra. Porque: identificador do cliente entra em caminhos de URL e em chaves de armazenamento.
13. **DEVE** documentar a semântica de remoção lógica: campos observáveis, visibilidade em leitura e listagem, restauração, purga, recriação com mesmo identificador. Porque: cada ponto omitido vira divergência entre clientes.
14. **DEVE** escolher e declarar para cada operação em lote se é atômica ou de sucesso parcial, e declarar o tamanho máximo do lote. Porque: o cliente não consegue tratar falhas sem saber o contrato, e lote ilimitado é vetor de abuso.
15. **DEVE**, em lote com sucesso parcial, devolver resultado por item correlacionável (posição ou chave) e status do lote que reflita o conjunto (sucesso total, parcial, falha total). Porque: um status de sucesso único esconde falhas individuais.
16. **DEVE** manter o comportamento atômico como padrão de um lote existente e introduzir sucesso parcial somente por opção explícita do cliente. Porque: mudar o padrão quebra clientes que assumem tudo ou nada.
17. **DEVERIA** devolver resultados de lote na mesma ordem das entradas. Porque: o cliente correlaciona sem lógica extra.
18. **DEVE** rejeitar lote vazio e lote com itens de escopos incompatíveis (por exemplo de pais diferentes quando o pai foi declarado no lote). Porque: lote vazio é quase sempre bug do cliente e escopo cruzado burla autorização.
19. **EVITAR** documento de fusão em recursos em que nulo é valor legítimo ou em que arrays são editados por item. Porque: o formato não consegue gravar nulo nem editar parte de array.
20. **EVITAR** endereçar item de array por índice em atualização por operações sem precondição de versão. Porque: outro cliente pode ter inserido item antes, e a operação atinge o item errado.
21. **EVITAR** campos de estado graváveis por atualização genérica; usar operação nomeada para transições. Porque: a atualização genérica contornaria regras de transição.
22. **EVITAR** usar lote para encapsular transação de negócio entre recursos heterogêneos. Porque: lote é conveniência de transporte; transações de negócio exigem operação de domínio própria.
23. **EVITAR** validador derivado só do instante de modificação com resolução baixa. Porque: duas escritas no mesmo intervalo produzem o mesmo validador.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Recurso evolui (campos novos ao longo do tempo) | Atualização parcial com máscara de campos | Substituição total só se o recurso for pequeno, estável e fechado |
| Clientes são heterogêneos (vários SDKs, linguagens com valor padrão confuso) | Máscara explícita e obrigatória | Documento de fusão, se nulo nunca é valor válido |
| O recurso é documento JSON simples, sem nulos significativos e sem edição de arrays | Documento de fusão (simples, de baixa cerimônia) | Máscara ou lista de operações |
| Precisa de edição granular de lista, mover/copiar ou precondição interna | Lista de operações com operação de teste | Máscara tratando a lista como valor inteiro |
| Mudança é transição de estado ou ação de domínio | Operação nomeada | Atualização genérica |
| Dois ou mais clientes podem editar o mesmo recurso | Validador de versão como precondição obrigatória | Validador opcional se escrita concorrente for rara e a perda tolerável |
| Cliente escolhe o identificador e precisa repetir com segurança | Identificador como chave de deduplicação: mesmo conteúdo devolve o recurso existente, conteúdo diferente é conflito | Criação estrita com precondição "não existe", com releitura e comparação no cliente; upsert opt-in se sobrescrever for aceitável |
| Itens do lote dependem entre si ou o cliente prefere tudo-ou-nada | Lote atômico, com limite de tamanho | Sucesso parcial, com resultado por item |
| Lote é grande, itens independentes e retentar parte é barato | Sucesso parcial, ou lote assíncrono com relatório de falhas por posição | Lotes menores e atômicos |
| Operação do lote é demorada | Lote devolvendo operação de longa duração | Resposta síncrona |
| Leitura em lote | Atômica, ordem da entrada | Listagem com filtro, se resultado parcial é aceitável |
| Recurso removível com período de arrependimento | Remoção lógica com restauração | Remoção física imediata |
| Clientes devem ver o resultado sem reler | Devolver representação completa com nova versão | Corpo vazio só para remoção |

> Nota (posição minoritária): parte da literatura de APIs REST puras trata o método de atualização parcial apenas como "aplicar um documento de instruções" (documento de fusão ou lista de operações) e rejeita máscaras como estilo de RPC. A posição dominante em guias de grande escala é a máscara de campos ou o documento de fusão, conforme o recurso. Há também quem ofereça só substituição total com precondição obrigatória por simplicidade; funciona em recursos pequenos, mas herda a fragilidade a campos novos.

> Nota (posição minoritária): a ausência de precondição pode ser tolerada ("last write wins") em recursos de baixo valor. A posição dominante é permitir a ausência por padrão e exigir somente onde a perda é cara; contratos com consistência estrita preferem exigir sempre.

> Nota (posição minoritária): uma das diretrizes citadas exige que o lote síncrono seja atômico e reserva o sucesso parcial ao lote assíncrono, com as falhas nos metadados da operação. O exemplo deste tópico usa lote síncrono com 207; se os itens demoram, prefira a operação de longa duração ([13](./13-operacoes-de-longa-duracao.md)).

## Checklist

**Ao planejar**

- [ ] Para cada recurso: substituição total, atualização parcial ou ambas? Qual formato de atualização parcial e por quê?
- [ ] Como o cliente limpa um campo? Está documentado, inclusive para campos opcionais, mapas e listas?
- [ ] Lista de campos somente leitura e de estado definida e rejeitada na escrita.
- [ ] Máscara: sintaxe de caminho, comportamento se omitida, se vazia, com curinga e com caminho inválido.
- [ ] Quem escolhe o identificador (cliente ou servidor)? Regra de formato e unicidade.
- [ ] Upsert é permitido? Se sim, como o cliente o solicita e como a autorização é checada.
- [ ] Remoção lógica: campos, visibilidade, restauração, purga, recriação com mesmo identificador.
- [ ] Validador de versão presente em todo recurso modificável; qual tipo (forte) e qual a origem.
- [ ] Precondição obrigatória ou opcional, e o status devolvido quando faltar ou divergir.
- [ ] Operações em lote: quais, atômicas ou parciais, tamanho máximo, ordem, forma do resultado por item.
- [ ] Forma da resposta de cada escrita (corpo, versão, localização).
- [ ] Idempotência de cada escrita tratada (ver [idempotency keys](./12-idempotency-keys.md)).

**Ao revisar**

- [ ] Nenhuma atualização depende de "campo ausente = limpar" ou "campo ausente = preservar" sem declarar.
- [ ] Atualização parcial é atômica e testada com um campo inválido no meio.
- [ ] Duas escritas simultâneas com a mesma versão resultam em um sucesso e uma falha de precondição (teste em paralelo, não em sequência).
- [ ] Escrita sem precondição, em recurso que a exige, é rejeitada com o status certo.
- [ ] Resposta de escrita traz versão nova; a versão antiga não é mais aceita.
- [ ] Lote vazio, acima do limite, com itens duplicados e com um item inválido tem comportamento definido e testado.
- [ ] Lote com sucesso parcial não responde "sucesso" quando todos os itens falharam.
- [ ] Campos de estado não são graváveis pela atualização genérica.
- [ ] Erros seguem o formato padronizado ([formato de erro](./10-formato-de-erro.md)).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Atualização com corpo parcial sem máscara: campos não enviados voltam a valor padrão ou campos com valor padrão são ignorados | Exigir máscara explícita ou adotar documento de fusão com semântica documentada |
| A última gravação sempre vence; relatos de "minha edição sumiu" | Validador de versão como precondição; recusar divergência |
| Substituição total como única operação de modificação em recurso que ganha campos | Adicionar atualização parcial; congelar substituição total |
| Cliente relê o recurso após cada escrita para obter a versão | Devolver representação completa e a versão na resposta |
| Atualização genérica grava o campo "status" | Operação nomeada para transições; campo somente leitura |
| Upsert acontece sem o cliente pedir; erro de digitação no identificador cria recursos fantasma | Upsert opt-in; "não encontrado" por padrão |
| Lote devolve sucesso global com falhas escondidas no corpo | Status que reflita o conjunto e resultado por item |
| Lote ilimitado, corpo de MB e tempo de requisição imprevisível | Limite de itens e de bytes documentado; rejeitar acima do limite |
| Resultados de lote em ordem diferente da entrada, sem chave de correlação | Mesma ordem ou chave de correlação |
| Edição de lista por índice fecha em item errado após mudança concorrente | Substituir a lista inteira sob precondição, ou endereçar por chave estável |
| Validador de versão por segundo; duas edições rápidas passam | Marca de versão derivada do estado ou contador |
| Remoção lógica invisível ao contrato: "não encontrado" ora para apagado, ora para inexistente | Campos de remoção e leitura do recurso marcado |
| Precondição checada fora da transação de escrita, ou por ler e comparar sem trava | Escrita condicional à versão; zero linhas afetadas é precondição falha |

## Exemplo agnóstico

Recurso `documento` com versão opaca. Pseudocódigo neutro.

```
# Leitura
GET /documentos/42
-> 200
   validador: "v7"
   corpo: { id: 42, titulo: "Plano", resumo: "x", rotulos: ["a","b"], versao: "v7" }

# Atualização parcial com máscara e precondição
PATCH /documentos/42
  condicao_versao: "v7"
  mascara: ["resumo", "titulo"]
  corpo: { titulo: "Plano 2" }          # resumo na máscara e ausente do corpo => limpo

servidor:
  1. autenticar e autorizar
  2. se condicao_versao ausente e recurso exige => erro PRECONDICAO_OBRIGATORIA
  3. validar máscara: todo caminho existe e é gravável, senão erro VALIDACAO
  4. dentro de uma transação:
       atual = ler(42); se não existe => erro NAO_ENCONTRADO
       se atual.versao != condicao_versao => erro PRECONDICAO_FALHOU (com versao atual)
       novo = aplicar(atual, corpo, mascara)    # campos fora da máscara preservados
       validar_invariantes(novo)
       linhas = atualizar documento com novo, versao = proxima_versao()
                onde id = 42 e versao = condicao_versao     # é esta condição que protege
       se linhas == 0 => desfazer, reler e responder PRECONDICAO_FALHOU (ou NAO_ENCONTRADO)
  5. responder 200 com recurso completo e nova versao "v8"

# Cliente concorrente, ainda em "v7"
PATCH /documentos/42  condicao_versao: "v7" ...
-> 412 { type: "https://api.exemplo/erros/precondicao-falhou", code: "PRECONDICAO_FALHOU",
         status: 412, title: "Versão desatualizada", instance: "req_2b81d0",
         retryable: false, versao_atual: "v8" }   # nada alterado; cliente relê e mescla

# Criação com identificador do cliente, sem duplicar
PUT /documentos/novo-1
  condicao: "nao_existe"
  corpo: {...}
-> 201 com recurso e localização, ou 412 PRECONDICAO_FALHOU se já existe
# Se o 201 se perdeu, a repetição recebe 412: o cliente faz GET /documentos/novo-1 e compara.
#   igual ao que enviou   => a criação anterior foi dele: sucesso
#   diferente             => outro criou: escolher outro identificador ou avisar

# Lote com sucesso parcial opt-in
POST /documentos:atualizar-em-lote
  modo: "parcial"            # padrão seria "atomico"
  itens: [ {id: 1, condicao_versao: "v3", mascara: [...], corpo: {...}},
           {id: 2, ...}, {id: 3, ...} ]      # máx. 100 itens

resposta: 207
  situacao: "parcial"
  resultados: [
    {posicao: 0, ok: true,  recurso: {...}},
    {posicao: 1, ok: false, erro: {code: "PRECONDICAO_FALHOU", status: 412, ...}},
    {posicao: 2, ok: true,  recurso: {...}} ]
# modo "atomico": qualquer falha desfaz tudo e a resposta é um único erro
```

## Referências

**Livros**

- Geewax, J. J., *API Design Patterns*, capítulo 8 (atualizações e leituras parciais, máscaras de campos) e capítulo 18 (operações em lote) — https://livebook.manning.com/book/api-design-patterns/chapter-8 — embasa: existência e escopo do capítulo sobre máscaras (apenas o sumário foi aberto; a sintaxe e a semântica descritas aqui vêm das fontes abertas abaixo; o capítulo 18 foi confirmado apenas por resultado de busca, não aberto: citado por conhecimento consolidado, com a regra de lote confirmada na AIP-233 e AIP-231)

**Artigos/papers**

- IETF, RFC 5789, *PATCH Method for HTTP* — https://www.rfc-editor.org/rfc/rfc5789 — embasa: atomicidade da atualização parcial, uso de precondição forte, códigos de erro (400, 404, 409, 412, 415, 422) e Accept-Patch.
- IETF, RFC 7396, *JSON Merge Patch* — https://www.rfc-editor.org/rfc/rfc7396 — embasa: algoritmo do documento de fusão, nulo como remoção e limites com arrays.
- IETF, RFC 6902, *JSON Patch* — https://www.rfc-editor.org/rfc/rfc6902 — embasa: lista de operações, aplicação sequencial, atomicidade e operação de teste.
- IETF, RFC 9110, *HTTP Semantics*, seção 13 (requisições condicionais) — https://www.rfc-editor.org/rfc/rfc9110#section-13.1.1 — embasa: precondição na escrita contra atualização perdida, comparação forte na condição de correspondência e condição de inexistência (leitura parcial: seção 13.1.1 e início da 13.1.2).
- IETF, RFC 6585, seção 3 (428 Precondition Required) — https://www.rfc-editor.org/rfc/rfc6585#section-3 — embasa: exigir requisição condicional para evitar atualização perdida.

**Blogs**

- Google Developers Blog, *Using field masks with update requests to Google APIs* — https://developers.googleblog.com/en/using-field-masks-with-update-requests-to-google-apis/ — embasa: ambiguidade entre campo omitido e campo a limpar; "na máscara é sobrescrito, fora da máscara é preservado".
- (Tentado e inacessível: APIs You Won't Hate, artigo sobre PUT versus PATCH, resposta 404.)

**Sites/guias de referência**

- Google AIP-134, *Standard Update* — https://google.aip.dev/134 — embasa: atualização parcial com máscara, máscara omitida/vazia/curinga, resposta com recurso completo, upsert opt-in, etag.
- Google AIP-154, *Resource freshness validation* — https://google.aip.dev/154 — embasa: validador de versão, comparação forte versus fraca, falha em divergência, exigência opcional.
- Google AIP-164, *Soft delete* — https://google.aip.dev/164 — embasa: campos de remoção e purga, restauração, visibilidade em leitura e listagem.
- Google AIP-233, *Batch Create* — https://google.aip.dev/233 — embasa: lote atômico por padrão, sucesso parcial por opção e só em lote assíncrono, falhas por posição, limite de itens, campos elevados ao nível do lote.
- RFC 4918, *HTTP Extensions for WebDAV*, seção 11.1 — https://www.rfc-editor.org/rfc/rfc4918 — embasa: 207 como status de várias operações independentes.
- Google AIP-231, *Batch Get* — https://google.aip.dev/231 — embasa: leitura em lote atômica, ordem da resposta igual à da entrada, rejeição de lote vazio.
- MDN Web Docs, *HTTP conditional requests* — https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Conditional_requests — embasa: problema da atualização perdida, concorrência otimista com precondição, criação com condição de inexistência, validação forte versus fraca.
