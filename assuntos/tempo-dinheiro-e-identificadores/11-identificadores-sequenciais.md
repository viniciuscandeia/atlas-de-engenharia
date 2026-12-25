---
assunto: tempo-dinheiro-e-identificadores
topico: identificadores-sequenciais
resumo: "Identificadores gerados por contador: por que têm lacunas e ordem diferente da confirmação, como alocar em blocos sem coordenar a cada ID, o que vazam e como obter numeração realmente sem lacunas com seu custo de serialização."
quando_ler: "ao escolher contador como identificador, ao distribuir geração entre nós, ao receber exigência de numeração contínua (documento fiscal, pedido) ou ao dimensionar a largura de um identificador inteiro"
relacionados: [tempo-dinheiro-e-identificadores/10-propriedades-e-criterios-de-identificadores, tempo-dinheiro-e-identificadores/12-identificadores-aleatorios, tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo, tempo-dinheiro-e-identificadores/14-identificadores-expostos-e-legiveis, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/18-sharding, seguranca-por-design, sistemas-distribuidos-e-consistencia]
---
# Identificadores sequenciais e numeração sem lacunas

Critérios gerais de escolha de identificador estão em [10-propriedades-e-criterios-de-identificadores](./10-propriedades-e-criterios-de-identificadores.md). Este tópico trata só da família "contador".

## Conceitos

**Identificador sequencial**: valor inteiro tirado de um contador que só avança. Serve para identidade (distinguir registros). Compacto, indexa bem porque inserções caem no fim do índice e é legível por humanos.

**Contador não transacional.** Para escalar, o contador avança de forma atômica e imediata, fora do controle de commit e rollback da transação que o consultou. O valor entregue nunca volta. Daí duas propriedades que surpreendem:

- **Lacunas**: valor consumido por transação desfeita, por falha antes do commit, por inserção que calcula o valor e depois descobre conflito, por descarte de valores em cache de sessão ou por reinício do nó. Lacuna é comportamento normal, não defeito.
- **Ordem de alocação ≠ ordem de confirmação**: a transação A pega 100, a B pega 101, B confirma antes de A. Um leitor que processa "tudo com id maior que o último visto" lê 101 e nunca mais enxerga 100 quando ele aparecer.

**Alocação em blocos (hi/lo e variantes)**: o ponto central entrega um bloco de N valores consecutivos a cada nó ou cliente (o "hi"), e o nó distribui localmente os N valores (o "lo") sem nova coordenação. Troca coordenação por ID por coordenação por bloco. O preço: mais lacunas (bloco não consumido se perde no reinício), ordem global ainda mais fraca (cada nó consome seu bloco em seu ritmo) e colisão com qualquer escritor que não participe do esquema.

**Faixas por nó**: variante estática. Cada nó recebe uma classe do espaço (por exemplo, valores com resto fixo módulo K, ou um intervalo reservado). Sem coordenação em tempo de execução, mas K e a divisão são decisões difíceis de mudar, e a taxa dos nós diverge.

**Ponto único de coordenação**: o contador central é gargalo e ponto único de falha. Mitigações comuns: dois ou mais geradores com faixas disjuntas (pares/ímpares) atrás de balanceamento, aceitando dessincronia entre eles; ou alocação em blocos.

**Numeração sem lacunas** é problema distinto de identidade. É exigência de negócio ou norma (documentos fiscais, faturas, pedidos auditáveis) de que o conjunto de números emitidos seja contínuo, sem buracos nem repetições, dentro de um escopo. Só se obtém com um contador transacional: o incremento faz parte da mesma transação que grava o documento, trava a linha do contador até o commit e, portanto, serializa todos os emissores do escopo. Contador não transacional não serve.

**Sequências por escopo**: um contador por tenant, por série, por ano, por tipo de documento. A chave de escopo define quanta serialização existe: escopos independentes não se bloqueiam.

**Vazamento**: identificador contíguo revela volume (quantos registros existem), ritmo (quantos por dia, medindo em dois instantes), ordem relativa (qual veio antes) e permite enumeração (ir de 1 a N). Amostras de números sequenciais permitem estimar o total emitido: com k valores observados e máximo m, o estimador clássico é m + m/k − 1 (problema dos tanques alemães). Defesa contra acesso indevido por enumeração é autorização, não ocultação: ver [seguranca-por-design](../seguranca-por-design/).

**Exaustão**: todo inteiro tem largura finita. Contador de 32 bits com sinal acaba em ~2,1 bilhões, e lacunas e blocos consomem faixa mais rápido que a contagem de linhas. Ao estourar, a inserção falha (ou, pior, em tipos sem verificação, dá a volta). Migrar a largura de uma chave referenciada por muitas tabelas é caro.

## Regras

1. **DEVE** tratar lacunas como normais em qualquer identificador de contador, e nunca atribuir significado de negócio à continuidade. Porque: o contador não é desfeito por rollback, falha ou cache.
2. **DEVE** tratar a ordem do identificador como ordem de alocação, não de confirmação. Porque: transações confirmam em ordem diferente da que alocaram.
3. **DEVE** usar largura de 64 bits (ou maior) para identificadores internos novos de tabelas que crescem. Porque: 32 bits esgotam com lacunas e blocos bem antes do que a contagem de linhas sugere, e a migração de largura é cara.
4. **DEVE** monitorar a ocupação da faixa (valor atual / máximo da largura) com alerta em limiares (por exemplo 50%, 70%, 85%) e projeção de data de esgotamento pela taxa de consumo. Porque: a exaustão deve virar tarefa planejada, não incidente.
5. **DEVE** usar contador transacional, na mesma transação que grava o documento, quando regra de negócio ou norma exigir numeração sem lacunas. A emissão DEVE ser idempotente por documento: repetir a chamada devolve o número já atribuído. Porque: só o incremento atrelado ao commit é desfeito junto com a transação, e a repetição após resposta perdida consumiria outro número.
6. **DEVE** separar o número de negócio (sem lacunas, atribuído na emissão) do identificador técnico (chave, com lacunas, atribuído na criação). Porque: a serialização cara fica restrita ao momento da emissão e não ao ciclo de vida inteiro do registro.
7. **DEVE** atribuir o número sem lacunas o mais tarde possível dentro da transação (último passo antes do commit) e manter a transação curta. Porque: a trava no contador dura até o commit, e tudo o que vem depois dela serializa.
8. **DEVE** definir explicitamente o escopo do contador (tenant, série, ano, tipo) e criar uma linha de contador por escopo. Porque: cada escopo serializa só a si mesmo e a reinicialização anual ou por série é regra de negócio.
9. **DEVE** tratar cancelamento em numeração sem lacunas como evento registrado: o número já emitido é mantido e o documento é marcado como cancelado ou inutilizado, nunca apagado, e a reutilização do número é proibida. Porque: a continuidade exigida é do conjunto de números, e a trilha de auditoria precisa explicar cada um.
10. **DEVERIA** consumir sequencial por polling incremental ("id maior que o último") apenas com margem de segurança ou com marcador de confirmação (por exemplo, só ler ids abaixo do menor id de transação em aberto, ou usar um carimbo gravado no commit). Porque: o id alocado pode aparecer depois de ids maiores.
11. **DEVERIA** usar alocação em blocos quando a taxa de geração tornar o contador central um gargalo e o consumidor aceitar lacunas. Porque: reduz as idas ao ponto de coordenação por um fator igual ao tamanho do bloco.
12. **DEVERIA** dimensionar o bloco pela taxa de consumo por nó e pelo desperdício tolerável em reinício (bloco inteiro perdido). O tamanho fica livre para mudar se o alocador guarda o próximo valor; se guarda só o número do bloco (faixa = bloco × N), N é fixo. Porque: bloco grande reduz contenção e aumenta lacuna e consumo de faixa, e mudar N em `bloco × N` sobrepõe faixas já entregues.
13. **DEVERIA** fazer todo escritor da mesma tabela usar o mesmo esquema de alocação (inclusive cargas em lote, scripts e outras aplicações). Porque: quem insere fora do esquema colide com faixas reservadas.
14. **DEVERIA** reservar bit ou faixa para o nó de origem apenas se a divisão for estável (número de nós conhecido e fixo), e registrar a divisão como parte do contrato. Porque: reconfigurar faixas estáticas com dados já gerados é difícil.
15. **EVITAR** expor identificador sequencial interno em superfície pública (URL, API, documento, protocolo) quando volume, ritmo ou ordem forem sensíveis. Porque: contiguidade revela volume e permite estimar o total e enumerar; usar identificador separado (ver [14-identificadores-expostos-e-legiveis](./14-identificadores-expostos-e-legiveis.md)).
16. **EVITAR** usar sequencial como verdade sobre ordem temporal ou causal entre nós. Porque: contadores independentes progridem em ritmos distintos e não capturam ordem entre nós; para ordem por tempo ver [13-identificadores-ordenaveis-por-tempo](./13-identificadores-ordenaveis-por-tempo.md).
17. **EVITAR** "reaproveitar lacunas" (preencher buracos por job ou retry). Porque: cria condições de corrida, quebra a monotonia e consumidores incrementais perdem linhas.
18. **EVITAR** gerar número sem lacunas por `max(numero) + 1`. Porque: duas transações concorrentes leem o mesmo máximo, produzem duplicata ou dependem de isolamento forte com repetição de tentativa.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Só precisa distinguir registros, nó único de escrita | Contador do banco, 64 bits, lacunas aceitas | — |
| Vários nós gravam e o contador central é gargalo | Alocação em blocos com tamanho dimensionado | Contador central com réplicas de faixa disjunta (pares/ímpares), se poucas escritas |
| Muitos nós, sem ponto central desejável, sem exigir contiguidade | Escolha outra família: [aleatório](./12-identificadores-aleatorios.md) ou [ordenável por tempo](./13-identificadores-ordenaveis-por-tempo.md) | — |
| Norma ou negócio exige números contínuos | Contador transacional por escopo, atribuído no fim da transação | Se a norma só exige unicidade e ordem crescente, aceitar lacunas e documentar |
| Exigência de continuidade só em fechamentos (período fechado) | Preenchimento pós-commit: numerar por ordem estável em job ao fechar o período | Contador transacional na emissão |
| Escopo tem muita concorrência (um tenant muito ativo) | Subdividir o escopo se a norma permitir (série por ponto de emissão) | Aceitar a fila e encurtar a transação |
| Identificador aparece em URL ou API pública | Expor ID separado (aleatório ou derivado) e manter o sequencial interno | Se tiver de expor o sequencial, impor autorização por objeto e aceitar vazamento de volume |
| Consumidor lê "maior que o último" | Marcador de confirmação ou margem, ou fila/log com ordem de commit | Releitura de janela deslizante com idempotência |
| Ocupação da faixa > ~70% e crescimento linear | Planejar migração de largura (nova coluna, cópia gradual, troca) | Aumentar a faixa se a largura for suficiente (reiniciar de valor negativo, só se o tipo permitir e o consumo for entendido) |
| Dois sistemas geram na mesma tabela | Um só gerador, ou faixas disjuntas e documentadas | Prefixo/coluna de origem na chave composta |

> Nota (posição minoritária): parte da literatura trata a numeração fiscal contínua como obrigação de aplicação sobre um contador transacional único; outra linha defende preencher a numeração só no fechamento do período (job pós-commit) e aceitar números provisórios antes disso. A posição dominante em sistemas de emissão online é o contador transacional na emissão; o preenchimento no fechamento é adequado quando o negócio tolera número provisório.

> Nota (posição minoritária): alguns autores preferem identificadores opacos (aleatórios ou ordenáveis) a sequenciais por quase todos os motivos acima; outros defendem o sequencial de 64 bits como a opção mais simples e eficiente quando só um nó escreve. A posição adotada aqui: sequencial é boa escolha para chave interna de nó único, ruim para exposição externa e para escrita distribuída.

## Checklist

**Ao planejar**

- [ ] A chave é identidade ou há exigência de continuidade? Separei número de negócio de identificador técnico?
- [ ] Largura de 64 bits? Projetei consumo de faixa considerando lacunas e blocos?
- [ ] Defini alerta de ocupação e projeção de esgotamento?
- [ ] Número de nós que geram e política de geração (central, bloco, faixa) estão decididos?
- [ ] Tamanho do bloco e desperdício em reinício foram dimensionados?
- [ ] Quando exigir numeração sem lacunas: escopo, série, reinício (ano) e regra de cancelamento definidos?
- [ ] A vazão máxima por escopo da numeração sem lacunas cabe na taxa de emissão esperada (≈ 1 / duração da transação)?
- [ ] Quais consumidores leem por "id maior que o último"? Como lidam com id tardio?
- [ ] O identificador aparece em superfície externa? Se sim, o que revela de volume e ritmo?

**Ao revisar**

- [ ] Nenhum código assume contiguidade ou usa `max + 1`.
- [ ] Nenhuma lógica de negócio ordena por id como se fosse ordem de confirmação.
- [ ] Todos os escritores da tabela usam o mesmo esquema de alocação.
- [ ] Contador sem lacunas é incrementado na mesma transação do documento e no fim dela.
- [ ] Emitir duas vezes o mesmo documento, em sequência ou ao mesmo tempo, devolve o mesmo número e não avança o contador.
- [ ] Cancelamento mantém o número e o registro; número não é reutilizado.
- [ ] Largura do tipo e ocupação atual medidas; alerta ativo.
- [ ] IDs sequenciais não aparecem em URLs ou respostas públicas sem autorização por objeto.
- [ ] Referências (chaves estrangeiras, filas, logs, caches, clientes) usam a mesma largura do identificador.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Relatório fiscal "pula" números e alguém tenta preencher manualmente | Separar número de negócio; usar contador transacional; registrar cancelados/inutilizados |
| `max(numero) + 1` ou `count(*) + 1` para numerar | Linha de contador por escopo, travada na transação |
| Documento já emitido muda de número, ou surge lacuna, depois de timeout e nova tentativa | Travar o documento, devolver o número existente se já emitido e só então tocar no contador |
| Número de documento atribuído na criação do rascunho | Atribuir na emissão, no fim da transação |
| Job incremental perde registros esporádicos | Ler apenas ids abaixo do limite confirmado, ou usar marcador de commit/log de mudanças |
| Duplicata de número após "reaproveitar lacuna" | Proibir reuso; lacuna entre identificadores técnicos é aceita |
| Inserção falha com "valor fora de faixa" em produção | Monitorar ocupação; migrar a largura antes do limiar; usar 64 bits desde o início |
| Chave 32 bits referenciada por dezenas de tabelas | Planejar migração gradual (coluna nova, backfill, troca) com janela e testes |
| Cliente consegue estimar volume de pedidos pelos números dele | Expor identificador de cobrança opaco; sequencial só interno |
| Usuário muda o número na URL e vê objeto alheio | Autorização por objeto (ver [seguranca-por-design](../seguranca-por-design/)); não confiar em "adivinhação difícil" |
| Duas aplicações inserem na mesma tabela e colidem | Gerador único ou faixas disjuntas; alocação em bloco só com todos os escritores no esquema |
| Contador de emissão vira gargalo global | Escopo por tenant/série/ponto de emissão; transação curta; trabalho caro antes da atribuição |
| Pares/ímpares com dois geradores e ordem usada como tempo | Não usar o id para ordem temporal; manter carimbo de tempo próprio |
| Todos os pedidos de um tenant disputando um contador global | Contador por escopo (tenant) |
| Bloco grande + reinícios frequentes consumindo a faixa | Reduzir o bloco ou o número de reinícios; recalcular projeção de esgotamento |

## Exemplo agnóstico

Esquema neutro para numeração sem lacunas por escopo e para alocação em blocos.

```text
-- Contador transacional por escopo (série + ano)
tabela contador_documento(
  escopo_tenant, serie, ano,         -- chave primária composta
  ultimo_numero inteiro64 não nulo
)

tabela documento(
  id_tecnico inteiro64,              -- contador comum, pode ter lacunas
  escopo_tenant, serie, ano,
  numero inteiro64 nulo,             -- número de negócio, atribuído só na emissão
  estado { rascunho, emitido, cancelado },
  único(escopo_tenant, serie, ano, numero)
)

função emitir(documento_id):
  validar e preparar tudo que for caro (cálculos, regras, assinatura prévia)
  iniciar transação
    doc = SELECT ... FROM documento WHERE id_tecnico = documento_id FOR UPDATE
    se doc.estado = emitido: retornar doc.numero     -- repetição: mesmo número, contador intacto
    se doc.estado != rascunho: erro "documento não pode ser emitido"
    se doc mudou desde a preparação: desfazer e preparar de novo
    -- criar a linha do contador se não existir (inserir se ausente), depois:
    novo = incrementar_e_ler(
      UPDATE contador_documento
         SET ultimo_numero = ultimo_numero + 1
       WHERE escopo = (t, s, a)
       RETURNING ultimo_numero)       -- trava a linha até o commit
    linhas = UPDATE documento SET numero = novo, estado = emitido
              WHERE id_tecnico = documento_id AND estado = rascunho
    se linhas = 0: desfazer a transação e falhar     -- outro caminho mudou o estado sem a trava
  confirmar transação                 -- rollback desfaz também o incremento
  retornar novo
-- Ao desfazer, o número volta ao contador: sem lacuna.
-- Resposta perdida após o commit: a repetição encontra "emitido" e devolve o mesmo número.
-- Ordem de travas fixa, documento e depois contador, para não haver deadlock.
-- Vazão por escopo ≈ 1 / duração da transação (do incremento ao commit).

função cancelar(documento_id):        -- nunca apaga, nunca reusa o número
  UPDATE documento SET estado = cancelado, motivo, autor
   WHERE id_tecnico = documento_id AND estado = emitido   -- 0 linhas: já cancelado ou nunca emitido

-- Alocação em blocos por nó (hi/lo)
tabela alocador(nome, proximo_valor inteiro64)

função novo_bloco(tamanho):
  fim = incrementar_e_ler(alocador.proximo_valor, passo = tamanho)   -- atômico; uma ida ao ponto central
  retorna faixa [fim - tamanho, fim - 1]        -- faixas nunca se sobrepõem, mesmo com tamanhos diferentes

nó:
  faixa = novo_bloco(N); cursor = faixa.início
  proximo_id():                     -- sob exclusão mútua no processo
    se cursor > faixa.fim: faixa = novo_bloco(N); cursor = faixa.início
    retorna cursor++                -- local, sem coordenação
-- Reinício do nó descarta o resto do bloco: lacuna esperada.
-- Escritor fora do esquema pode colidir com [início, fim]: proibir.

-- Alerta de exaustão
ocupação = valor_atual / máximo_da_largura
taxa = (valor_atual - valor_ha_7_dias) / 7
dias_restantes = (máximo - valor_atual) / taxa
alertar se ocupação > 0,7 ou dias_restantes < prazo_de_migração
```

Estimativa de vazamento: com k identificadores observados e maior valor m, o total tende a m + m/k − 1. Dois identificadores observados em instantes distintos, com delta Δ no intervalo T, revelam taxa Δ/T.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 9 (geradores de número de sequência, relógios físicos, carimbos de Lamport) — https://www.goodreads.com/notes/34626431-designing-data-intensive-applications/67383211-nikhil-goyal?page=9 (anotações de leitores, não o texto da editora; a página da editora respondeu 403) — embasa: geradores independentes por nó (pares/ímpares) não capturam ordem entre nós e progridem em ritmos distintos; relógios físicos contradizem causalidade; carimbo (contador, nó) dá ordem total compatível com causalidade. (parcialmente aberto: citado por conhecimento consolidado quanto ao texto integral do capítulo, e confirmado pela fonte aberta abaixo sobre ordem de alocação versus commit)

**Artigos/papers**

- Cobertura de artigo/paper acadêmico: nenhum aberto neste tópico. O estimador do problema dos tanques é coberto pelo artigo de referência listado em Sites.

**Blogs**

- Flickr Engineering, "Ticket Servers: Distributed Unique Primary Keys on the Cheap" — https://code.flickr.net/2010/02/08/ticket-servers-distributed-unique-primary-keys-on-the-cheap/ — embasa: servidor dedicado de tickets, dois geradores com faixas pares/ímpares atrás de balanceamento, ponto único de coordenação mitigado por redundância, dessincronia entre geradores, sequências separadas por tipo de entidade.
- Brandur Leach, "Identity Crisis: Sequence v. UUID as Primary Key" (edição 026 da newsletter) — https://brandur.org/nanoglyphs/026-ids — embasa: sequencial concentra inserções no fim do índice, vazamento de volume e ritmo, ordem crescente, limite de geração a um nó, preferência por 64 bits quando sequencial é adequado.
- Vlad Mihalcea, "The hi/lo algorithm" — https://vladmihalcea.com/the-hilo-algorithm/ — embasa: alocação em blocos (hi atribuído pelo banco, lo local), redução de idas ao ponto central.
- Franck Pachot (Yugabyte, dev.to), "No-gap sequence in PostgreSQL and YugabyteDB" — https://dev.to/yugabyte/no-gap-sequence-in-postgresql-and-yugabytedb-3feo — embasa: sequências não transacionais geram lacunas e não garantem ordem de commit, contador transacional por escopo, custo de serialização (queda de vazão e aumento de latência com concorrência), alternativa de preenchimento pós-commit no fechamento.

**Sites/guias de referência**

- PostgreSQL Documentation, "Sequence Manipulation Functions" — https://www.postgresql.org/docs/current/functions-sequence.html — embasa: valor entregue não é reaproveitado após abortar, lacunas sem aborto (conflito de inserção), sequências não servem para numeração sem lacunas, `setval`/`nextval` não são desfeitos por rollback, cache de sequência pode deixar o valor em disco à frente do valor entregue.
- Wikipedia, "German tank problem" — https://en.wikipedia.org/wiki/German_tank_problem — embasa: estimador N ≈ m + m/k − 1 a partir de números de série sequenciais observados, vazamento de volume de produção, exemplo histórico (estimativa estatística próxima dos registros reais).
