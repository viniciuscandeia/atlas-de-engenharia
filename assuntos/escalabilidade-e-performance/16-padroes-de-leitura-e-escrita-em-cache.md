---
assunto: escalabilidade-e-performance
topico: padroes-de-leitura-e-escrita-em-cache
resumo: Padrões de integração entre cache e fonte de verdade (cache-aside, read-through, write-through, write-behind, write-around, refresh-ahead), granularidade do que se cacheia, topologia em processo × remota × em dois níveis e critérios de escolha por perfil de carga e tolerância a dados obsoletos.
quando_ler: ao decidir quem carrega e quem atualiza um cache, ao escolher entre invalidar ou atualizar na escrita, ao avaliar escrita atrasada, ou ao desenhar cache em dois níveis para uma leitura quente.
relacionados: [escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache, escalabilidade-e-performance/20-cache-distribuido, escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao, escalabilidade-e-performance/12-servicos-stateless-e-externalizacao-de-estado, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, banco-de-dados/11-acesso-a-dados-pela-aplicacao, banco-de-dados/17-replicacao-e-replicas-de-leitura, sistemas-distribuidos-e-consistencia, mensageria-e-processamento-assincrono]
---
# Padrões de leitura e escrita em cache

## Conceitos

**Fonte de verdade (origem).** O componente cujo conteúdo é autoritativo: banco, serviço downstream ou resultado de um cálculo. O cache é uma cópia derivada, descartável e reconstruível. Todo padrão deste tópico responde a duas perguntas: **quem popula** o cache (leitura) e **quem o mantém coerente com a origem** (escrita).

**Dois eixos de classificação.**

1. **Onde mora a lógica de integração.**
   - *Cache lateral* (side cache, "look-aside"): a aplicação conversa com o cache e com a origem e orquestra as duas. É o cache-aside.
   - *Cache em linha* (inline cache, "cache-as-origem"): a aplicação conversa só com o cache; o cache carrega e grava na origem por meio de um carregador e de um escritor configurados nele. São o read-through, o write-through e o write-behind.
2. **Quando o dado entra e quando a origem é atualizada.** Reativo (só após um miss) ou proativo (antes de ser pedido); escrita síncrona (origem e cache na mesma operação) ou assíncrona (origem depois).

**Os padrões em uma frase cada.**

| Padrão | Leitura: quem carrega | Escrita: quem atualiza | Frescor |
|---|---|---|---|
| Cache-aside (carga sob demanda) | Aplicação, após miss | Aplicação grava na origem e **invalida** (ou atualiza) a entrada | Pode ficar obsoleto até a próxima leitura após invalidação ou até expirar; sem garantia contra escritores externos |
| Read-through | Cache, via carregador, após miss | Não define (combina-se com um dos de escrita) | Igual ao cache-aside: refletem a origem no momento da carga |
| Write-through | Não define (combina-se com read-through ou cache-aside) | Cache grava na origem e na entrada na mesma operação | Leitor vê o valor novo logo após a escrita bem-sucedida |
| Write-behind (escrita atrasada, write-back) | Não define | Cache confirma a escrita e grava na origem depois, em lote ou com atraso | Cache à frente da origem; a origem fica obsoleta durante a janela |
| Write-around | Aplicação, após miss | Aplicação grava só na origem; o cache não é tocado | Entrada antiga permanece até expirar ou ser invalidada |
| Refresh-ahead (renovação antecipada) | Cache ou rotina em segundo plano recarrega antes de expirar | Não define | Frescor limitado pelo intervalo de renovação; elimina o miss de entradas quentes |

**Cache-aside.** Leitura: consulta o cache; em miss, lê a origem, grava no cache e devolve. Escrita: grava na origem e depois invalida a entrada correspondente. A próxima leitura repopula. Exige menos suporte do cache (basta um armazenamento chave-valor), mas espalha a lógica de cache por todos os chamadores. O custo de um miss é de três idas: consulta ao cache, consulta à origem, gravação no cache.

**Read-through.** O cache tem um carregador que sabe buscar na origem. O chamador faz `get(chave)` e o cache decide se carrega. Vantagens: código de aplicação mais simples, política de carga uniforme, ponto único para coalescer cargas concorrentes da mesma chave. Desvio: o caminho até a origem fica menos visível, e a disponibilidade do cache passa a compor a da origem (o cache em linha está no caminho crítico).

**Write-through.** Toda escrita passa pelo cache, que grava a origem de forma síncrona e atualiza a própria entrada. O leitor nunca vê um valor mais velho que a última escrita confirmada (dentro de um mesmo cache; entre réplicas do cache a coerência depende de invalidação, tema do tópico de invalidação). Custos: escrita mais lenta (duas gravações na mesma operação) e poluição do cache com dados escritos que ninguém lê. Quase sempre combinado com carga sob demanda: um nó novo ou vazio não tem os dados já existentes na origem.

**Write-behind.** O cache grava na própria memória, marca a entrada como suja e devolve sucesso; um processo do cache envia as entradas sujas à origem depois (após um atraso, quando a fila enche ou na evicção da entrada). Ganhos: latência de escrita igual à do cache, **coalescência** (várias atualizações da mesma chave viram uma gravação) e **lote** (muitas chaves em uma operação de escrita), absorção de picos de escrita e proteção da origem. Custos: janela de perda de dados, origem obsoleta, ordem de gravação potencialmente diferente da ordem de aplicação, e leitores que acessam a origem diretamente (relatórios, outros serviços) enxergando estado atrasado.

**Write-around.** A escrita vai direto à origem e o cache só é populado na leitura. Evita encher o cache com dados escritos e nunca lidos (carga com muita escrita e leitura rara dos mesmos itens, como logs, importações em massa). O custo é que a primeira leitura após a escrita é sempre um miss; sem invalidação, a entrada antiga continua servida.

**Refresh-ahead.** Em vez de esperar a expiração, o sistema recarrega a entrada antes que ela expire (por acesso recente, por agenda ou por dois limites de validade: após o limite brando tenta renovar; se a origem falhar, serve o valor antigo até o limite duro). Serve para chaves quentes de custo de recarga alto, para conjuntos pequenos e estáveis (dados mestres, configuração) e para ocultar miss da latência do usuário. Não serve para cauda longa de chaves frias: renovar o que ninguém lê desperdiça origem.

**Invalidar × atualizar na escrita (cache-aside).** Invalidar (apagar a entrada) é idempotente, repetível sem dano e não exige que o escritor saiba o formato cacheado. Atualizar o valor no cache exige que o escritor calcule exatamente o que o leitor guardaria e é vulnerável a reordenação de escritas concorrentes. A prática dominante em escala é apagar. Condições de corrida dessa escolha pertencem ao tópico [17-invalidacao-e-consistencia-de-cache](./17-invalidacao-e-consistencia-de-cache.md).

**Granularidade: o que cachear.**

| Unidade | Chave típica | Vantagem | Risco |
|---|---|---|---|
| Entidade (um registro por identificador) | `tipo:id` | Alta reutilização entre consultas; invalidação precisa na escrita da entidade; pouco espaço por entrada | Montar uma tela exige várias leituras (N chamadas ao cache); não resolve consultas por filtro |
| Resultado de consulta (lista, agregação, contagem) | Hash da consulta normalizada e dos parâmetros | Poupa consulta cara; um acesso ao cache por consulta | Invalidar é difícil: uma escrita pode afetar muitas consultas; alta cardinalidade de chaves derruba a taxa de acerto; duplica dados entre listas |
| Fragmento (parte renderizada ou calculada de uma resposta) | Identificador do fragmento mais variante (idioma, perfil) | Reutiliza partes estáveis de respostas dinâmicas; TTLs distintos por parte | Composição e variantes multiplicam chaves; fragmentos inconsistentes entre si na mesma tela |
| Resposta completa (resposta de endpoint ou página inteira) | Rota, parâmetros e variações relevantes | Maior economia por acerto; serve na borda ou no cache HTTP | Qualquer dado interno alterado invalida tudo; risco de vazar dados entre usuários se a chave omitir uma variação de contexto |

Regra de bolso: cachear o menor pedaço **reutilizado por muitas requisições** e **invalidável por um evento conhecido**. Quanto mais agregado o objeto, maior a economia por acerto e pior o controle de frescor.

**Memoização.** Cache de resultado de função pura (mesmos argumentos, mesmo resultado), geralmente em processo, com chave derivada dos argumentos. Só é segura quando a função não depende de estado externo mutável; caso dependa, é um cache comum e exige expiração e invalidação. Em processo, deve ter limite de tamanho e política de evicção, ou vira vazamento de memória.

**Topologia do cache.**

| Topologia | Latência | Consistência | Falha e operação |
|---|---|---|---|
| Em processo (local) | Acesso em memória, sem rede nem serialização | Cada instância tem sua cópia; instâncias divergem; carga na origem cresce com o tamanho da frota | Instância nova ou reiniciada começa fria; sem infraestrutura adicional |
| Remoto (compartilhado) | Uma ida pela rede por acesso; serialização | Uma visão única para toda a frota; carga na origem independe do tamanho da frota | Mais um componente a operar, escalar e proteger; sua indisponibilidade afeta a origem; sobrevive a implantações |
| Em dois níveis (local + remoto) | Hot keys em memória; restante em uma ida | Duas camadas de obsolescência: o local pode estar atrás do remoto | Se o remoto cair, o local ainda absorve parte da carga; invalidação precisa alcançar as duas camadas |

**Cache em dois níveis (cache próximo, near cache).** O nível local (L1) fica em cada instância, pequeno e de validade curta; o remoto (L2) é compartilhado. Leitura: L1, depois L2, depois origem, preenchendo no caminho de volta. Escrita: grava na origem, invalida L2 e propaga a invalidação aos L1 (por mensagem de difusão) ou aceita que L1 expire sozinho em segundos. A validade curta do L1 é o limite superior de obsolescência quando a difusão falha.

**Falhas por padrão.**

| Padrão | Cache falha ou vem vazio | Origem falha |
|---|---|---|
| Cache-aside | Aplicação cai para a origem; latência e carga sobem; recuperável porque o cache é só aceleração (a origem precisa suportar o tráfego sem cache) | Hits continuam servidos; misses falham, a menos que a aplicação sirva valor expirado |
| Read-through | O cache em linha é parte do caminho: se indisponível, a aplicação precisa de um segundo caminho direto à origem ou fica fora do ar | O carregador falha; o cache pode servir o valor expirado se configurado para isso, ou propagar o erro |
| Write-through | Escrita falha ou é feita só na origem (decisão explícita); entradas ausentes até a próxima escrita ou carga | A escrita falha ao chamador e o cache **não** deve ser atualizado (origem primeiro, cache depois, ou desfazer) |
| Write-behind | Entradas sujas ainda não persistidas **são perdidas** se o cache e suas réplicas caírem | Escritor repete; se persistir a falha, fila cresce até o limite e escritas passam a falhar ou a ser descartadas |
| Write-around | Apenas leituras sofrem; escritas intactas | Escritas falham normalmente; cache continua servindo o que tem |
| Refresh-ahead | Perde a renovação; volta a carga reativa | Renovação falha: servir o valor antigo até o limite duro, depois falhar |

## Regras

1. **DEVE** tratar a origem como única fonte de verdade e o cache como descartável: a aplicação precisa funcionar (mais lenta) com o cache vazio ou indisponível. Porque: cache que vira dependência de correção transforma uma falha de desempenho em falha de dados.
2. **DEVE**, em cache-aside, gravar na origem **antes** de invalidar a entrada. Porque: se a entrada for apagada antes da gravação, um leitor concorrente recarrega o valor antigo e o cache fica obsoleto por todo o tempo de validade.
3. **DEVE** definir validade (TTL) em toda entrada de cache-aside, mesmo quando houver invalidação explícita. Porque: a invalidação pode ser perdida, e a validade é o limite superior garantido de obsolescência.
4. **DEVE** fixar a tolerância a dado obsoleto por tipo de dado **antes** de escolher o padrão, e declará-la por escrito (segundos, minutos, "nunca obsoleto após escrita própria"). Porque: é ela, e não o desempenho, que seleciona o padrão.
5. **DEVE** garantir que dados sensíveis, específicos de usuário ou de tenant tenham a identidade do contexto na chave, ou não sejam cacheados em cache compartilhado. Porque: a chave que omite o contexto serve a resposta de um usuário a outro.
6. **DEVERIA** preferir invalidar (apagar) a atualizar a entrada na escrita em cache-aside. Porque: apagar é idempotente e não exige reproduzir a lógica de montagem do valor no escritor; atualizar reordena mal sob concorrência.
7. **DEVERIA** usar cache-aside como padrão inicial para cargas dominadas por leitura com origem de uso geral. Porque: precisa só de um armazenamento chave-valor, é tolerante a perda do cache e só guarda o que é pedido.
8. **DEVERIA** usar read-through quando várias partes do sistema leem o mesmo dado e se quer um ponto único de carga, coalescência de cargas concorrentes e política uniforme de validade. Porque: elimina a duplicação de lógica de cache nos chamadores.
9. **DEVERIA** combinar write-through com carga sob demanda e validade. Porque: sozinho deixa dados faltando após a subida de um nó novo e enche o cache com o que nunca é lido.
10. **DEVERIA** usar write-around para escritas em massa ou dados escritos e raramente relidos. Porque: preserva a capacidade do cache para o conjunto quente.
11. **DEVERIA** usar refresh-ahead só para chaves quentes e de recarga cara, com limite brando e limite duro de validade. Porque: evita miss do usuário sem renovar a cauda fria e mantém o valor antigo servível se a origem falhar.
12. **DEVERIA** cachear o menor objeto reutilizável por muitas requisições e invalidável por um evento conhecido (entidade antes de resultado, resultado antes de resposta inteira). Porque: controla frescor e taxa de acerto simultaneamente.
13. **DEVERIA**, em cache em dois níveis, manter o nível local pequeno e de validade curta (segundos), e propagar invalidação ao local quando a obsolescência precisar ser menor que essa validade. Porque: sem difusão, a validade do L1 define sozinha a obsolescência observável.
14. **DEVERIA** versionar o formato dos valores cacheados e tolerar entradas de formatos antigos e novos durante implantações. Porque: cache sobrevive a deploys; descartar tudo ao mudar o formato dispara recarga em massa.
15. **DEVERIA** cachear respostas negativas e erros da origem com validade própria e curta, distinta da das entradas positivas. Porque: sem isso, uma chave inexistente ou uma origem em falha é consultada a cada requisição.
16. **DEVE**, ao usar write-behind, tratar os dados confirmados e ainda não persistidos como **não duráveis**, e só usá-lo quando a perda da janela for aceitável ou mitigada (ver regra 17). Porque: a confirmação ao cliente ocorre antes da gravação durável.
17. **DEVE**, em write-behind, ter ao menos um destes: réplica síncrona da fila de entradas sujas, fila durável (log em disco ou broker) como etapa intermediária, ou idempotência com reaplicação a partir de uma fonte durável. Também **DEVE** limitar a fila, expor sua profundidade e a idade da entrada mais antiga e definir o comportamento ao encher (rejeitar escrita, aplicar contrapressão). Porque: sem limite, a fila consome memória; sem medida, a perda é invisível.
18. **DEVE**, em write-behind, definir se coalescer é aceitável e, se a ordem ou o histórico de cada atualização importarem (auditoria, saldo, evento), **EVITAR** coalescência e write-behind. Porque: coalescer descarta estados intermediários.
19. **EVITAR** write-behind para dados de dinheiro, estoque confirmado, identidade, auditoria ou qualquer dado cuja perda não possa ser refeita. Porque: a janela de perda não se justifica; use write-through ou escreva na origem e propague por outro caminho.
20. **EVITAR** escrever em origem e cache em duas gravações independentes sem tratar a falha da segunda (dupla escrita). Porque: as duas divergem em silêncio; escolha origem primeiro e invalidação, ou um escritor em linha, e trate o erro. Garantir atomicidade entre origem e outro armazenamento é tema de [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/) e de [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/).
21. **EVITAR** memoização em processo sem limite de tamanho e sem expiração. Porque: cresce com o espaço de argumentos e vaza memória.
22. **EVITAR** cachear quando a taxa de acerto esperada é baixa (consultas únicas por requisição, chaves de cardinalidade altíssima) ou o dado é barato de obter. Porque: a verificação e o preenchimento custam mais do que poupam e o cache vira risco sem ganho.
23. **DEVE** testar a carga com o cache desligado ou frio e confirmar que a origem e as proteções (limite de taxa, descarte de carga, servir valor antigo) sustentam o pior caso. Porque: sistemas viram "viciados" no cache e o caso de miss em massa derruba a origem. Os mecanismos de proteção estão em [18-stampede-e-modos-de-falha-de-cache](./18-stampede-e-modos-de-falha-de-cache.md).
24. **DEVE** medir taxa de acerto, latência de acerto e de miss, tamanho, evicções, carga na origem e, em write-behind, profundidade da fila. Porque: sem essas medidas, o padrão e as validades são palpite. Dimensionamento em [19-politicas-de-evicao-e-dimensionamento-de-cache](./19-politicas-de-evicao-e-dimensionamento-de-cache.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Carga dominada por leitura, padrões de acesso imprevisíveis, tolerância a obsolescência de segundos a minutos | Cache-aside com TTL; escrita invalida | Se leitura exige frescor após a escrita, vá para write-through |
| Muitos chamadores (ou serviços) leem o mesmo dado e o cache oferece carregador | Read-through (cache em linha) | Cache-aside com biblioteca compartilhada que encapsule a lógica |
| Leitura logo após a escrita deve ver o valor novo, e a leitura domina | Write-through (+ carga sob demanda + TTL) | Cache-aside com invalidação e aceite de um miss após a escrita |
| Escritas muito mais frequentes que leituras do mesmo item, perda da janela aceitável, picos de escrita | Write-behind com fila limitada, réplica da fila e monitoramento | Write-around ou escrita direta na origem; se a perda for inaceitável, nunca write-behind |
| Escrita em massa ou dado escrito e raramente relido | Write-around | Write-through se for relido logo |
| Conjunto pequeno, estável e lido em quase todo fluxo (dados mestres, configuração) | Pré-carga e refresh-ahead com limite brando/duro | Cache-aside com TTL longo |
| Chave quente com recarga cara e valor antigo aceitável durante a recarga | Refresh-ahead (renovação antes do vencimento) | Cache-aside com coalescência de cargas |
| Cauda longa de chaves, cada uma lida poucas vezes | Cache-aside sem renovação antecipada; considerar não cachear | Dimensionar o cache só para o conjunto quente |
| Leitura quente, instância única de cálculo local, dado imutável ou de baixa mutação | Cache em processo (ou memoização com limite) | Remoto, se a frota for grande e a divergência entre instâncias incomodar |
| Frota grande, dado mutável, divergência entre instâncias inaceitável | Cache remoto compartilhado | Em dois níveis com L1 de validade curta |
| Latência de rede ao cache remoto pesa na cauda, ou o remoto é frágil | Dois níveis: L1 pequeno e curto + L2 remoto | Só remoto, com limite de tempo agressivo e queda para a origem |
| Resultado de consulta com muitos parâmetros e invalidação difícil | Cachear entidades e recompor; ou resultado com TTL curto e aceite de obsolescência | Resultado com TTL longo só se o dado quase não muda |
| Resposta idêntica para muitos clientes e passível de cache HTTP/borda | Resposta completa em cache HTTP/borda ([21-cache-http](./21-cache-http.md), [22-cdn](./22-cdn.md)) | Fragmentos ou entidades no cache de aplicação |
| Dado pessoal, de autorização ou financeiro | Contexto na chave, cifragem, validade igual ao prazo de revogação declarado e invalidação por evento; operação de alto risco lê a origem ([17](./17-invalidacao-e-consistencia-de-cache.md), regra 29) | Não cachear |
| Função pura, cara e repetida | Memoização em processo com limite | Cache remoto se o resultado deve ser compartilhado |

> Nota (posição minoritária): parte da literatura, e o texto do fornecedor do cache em memória que recomenda a combinação, apresenta write-through + carga sob demanda + TTL como "a estratégia certa" para cargas gerais. A posição dominante em operações de grande escala é cache-aside com invalidação na escrita, porque funciona sobre um armazenamento chave-valor simples, dispensa o cache de conhecer o modelo de dados e perde o cache sem perder a correção. Write-through ganha onde o cache em linha já existe e a leitura imediata após a escrita é requisito.

> Nota (posição minoritária): fontes divergem sobre não cachear valores nulos. Uma recomenda não guardar nulo para evitar mascarar dados que aparecerão depois; outra recomenda cache negativo com TTL próprio e curto para proteger a origem. Adote o cache negativo com validade curta quando há risco de consultas repetidas por chaves inexistentes, e invalide-o na criação da entidade.

## Checklist

**Ao planejar**

- [ ] A origem de cada dado cacheado e o dono da escrita estão identificados.
- [ ] A tolerância a obsolescência está declarada por tipo de dado e aceita pelo negócio.
- [ ] O padrão foi escolhido pelo perfil leitura/escrita e pela tolerância, não por familiaridade.
- [ ] A unidade cacheada (entidade, consulta, fragmento, resposta) tem evento de invalidação conhecido.
- [ ] A chave inclui toda variação que muda o conteúdo (idioma, perfil, tenant, versão de formato).
- [ ] Há política para miss, erro da origem e valor nulo (cache negativo com validade curta).
- [ ] O comportamento com cache vazio, frio ou fora do ar foi desenhado e a origem suporta o pior caso.
- [ ] Se há dois níveis, a obsolescência máxima do L1 e a propagação de invalidação estão definidas.
- [ ] Se há write-behind: perda aceitável documentada, fila limitada, réplica ou log durável, política de fila cheia, comportamento na evicção e no desligamento controlado (esvaziar a fila antes de parar).
- [ ] Dado sensível ou de contexto específico tem chave com contexto ou está fora do cache compartilhado.
- [ ] Métricas previstas: acerto, miss, latências, carga na origem, evicção, profundidade e idade da fila.

**Ao revisar**

- [ ] O preenchimento é condicional (ficha ou versão), não uma gravação cega após o miss.
- [ ] Escrita grava a origem antes de invalidar o cache e trata a falha da invalidação (retentativa ou TTL curto).
- [ ] Toda entrada tem TTL; nenhuma memoização é ilimitada.
- [ ] Não há dupla escrita sem tratamento do erro da segunda.
- [ ] Leitores diretos da origem (relatórios, outros serviços) foram considerados quando há write-behind ou write-around.
- [ ] Nulos e erros não são cacheados com a validade das entradas positivas.
- [ ] Formato do valor é versionado e entradas antigas não quebram o leitor.
- [ ] Teste de carga rodou com cache desligado e frio.
- [ ] Hit ratio real justifica o cache; chaves de cardinalidade explosiva foram revistas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cache apagado antes de gravar a origem; valor antigo reaparece no cache após a escrita | Gravar a origem primeiro e invalidar depois; TTL como rede de segurança |
| Atualização direta do valor no cache em escritas concorrentes; cache com valor mais antigo que a origem | Invalidar em vez de atualizar, ou serializar escritas por chave, ou usar token de versão |
| Sem TTL, "porque invalidamos em todo lugar" | TTL em toda entrada; invalidação é otimização, não garantia |
| Dupla escrita independente (origem e cache) com tratamento de erro só do primeiro | Origem primeiro e invalidação; escritor em linha; reconciliação por evento |
| Write-behind para saldo, estoque, pedido ou auditoria | Write-through ou escrita direta na origem, com cache apenas de leitura |
| Fila de write-behind sem limite, sem métrica e sem esvaziamento no desligamento | Limitar, medir profundidade e idade, esvaziar ao parar, definir política de fila cheia |
| Coalescência ligada em dado cujo histórico importa | Desligar coalescência ou não usar write-behind |
| Cache de resultado de consulta por hash de todos os parâmetros, hit ratio baixo e invalidação impossível | Cachear entidades por identificador; limitar variações da chave; TTL curto |
| Chave sem identificador de usuário/tenant em resposta personalizada | Incluir o contexto na chave ou tirar do cache compartilhado |
| Cache em processo em frota grande, resultados diferentes por instância, carga na origem proporcional ao número de instâncias | Cache remoto compartilhado ou dois níveis com L1 curto |
| Dois níveis sem difusão de invalidação e com L1 de validade longa | Encurtar L1 ou difundir invalidação |
| Sistema não sobrevive sem cache (origem cai quando o cache esfria) | Limitar taxa, coalescer cargas, servir valor antigo, cache em dois níveis; testar sem cache |
| Memoização sem limite sobre argumentos de alta cardinalidade; memória cresce até reiniciar | Limite de tamanho, evicção e expiração |
| Mudança de formato do valor descarta todas as entradas de uma vez; picos de carga na origem | Versionar; ler formatos antigos e novos; migrar por expiração |
| Refresh-ahead aplicado ao conjunto inteiro, origem sob carga de renovação de itens frios | Renovar só chaves quentes (por acesso recente) |
| Erro da origem não cacheado: cada requisição repete a chamada que falha | Cache negativo com TTL curto próprio; servir valor antigo se aceitável |
| Cache usado em dado que quase nunca se repete | Remover o cache; otimizar a consulta ([10-reducao-de-trabalho-no-caminho-da-requisicao](./10-reducao-de-trabalho-no-caminho-da-requisicao.md)) |

## Exemplo agnóstico

Pseudocódigo de cache-aside com validade, cache negativo, dois limites de validade (brando e duro) e invalidação na escrita. Não depende de produto.

```
const TTL_POSITIVO   = 300s     // limite duro
const TTL_BRANDO     = 240s     // a partir daqui, tenta renovar
const TTL_NEGATIVO   = 30s      // chave inexistente

funcao ler_cliente(id):
    chave = "cliente:v3:" + id                 // v3 = versão do formato do valor
    r = cache.obter(chave)                     // ACERTO(entrada) | FALTA(ficha) | FALHA do cache

    se r é ACERTO:
        se r.entrada.ausente:                  // marcador de cache negativo
            retorne NULO
        se agora() - r.entrada.lido_em < TTL_BRANDO:
            retorne r.entrada.valor            // acerto fresco
        // acerto velho: um só renova, os demais seguem com o antigo; tolera falha da origem
        ficha = cache.pedir_ficha(chave)       // NULO se outro já renova
        se ficha == NULO: retorne r.entrada.valor
        tente:
            retorne carregar_e_gravar(chave, id, ficha)
        capture ErroOrigem:
            retorne r.entrada.valor            // serve o antigo até o limite duro

    // miss, ou cache fora (sem ficha: não grava). Coalescer e limitar a concorrência na origem aqui
    retorne carregar_e_gravar(chave, id, r é FALTA ? r.ficha : NULO)

funcao carregar_e_gravar(chave, id, ficha):
    lido_em = agora()                          // antes da leitura: carga lenta não rejuvenesce o dado
    valor = origem.buscar_cliente(id)          // pode lançar ErroOrigem
    se ficha != NULO:                          // preenchimento condicional: ver 17, regra 5
        // o cache rejeita se a chave foi invalidada depois de emitida a ficha; falha ao gravar é ignorada
        se valor == NULO: cache.gravar_com_ficha(chave, {ausente: verdadeiro}, ficha, validade = TTL_NEGATIVO)
        senao: cache.gravar_com_ficha(chave, {valor: valor, lido_em: lido_em}, ficha, validade = TTL_POSITIVO)
    retorne valor

funcao atualizar_cliente(id, dados):
    origem.atualizar_cliente(id, dados)        // 1) origem primeiro
    tente:
        cache.apagar("cliente:v3:" + id)       // 2) invalida depois (idempotente) e anula as fichas da chave
    capture ErroCache:
        registrar_e_reenfileirar_invalidacao(id)   // TTL limita o dano se a retentativa falhar
```

A ficha garante que uma carga iniciada antes da invalidação não sobrescreve o estado novo. Não garante leitura do valor novo entre as etapas 1 e 2, nem cobre invalidação perdida (teto: `TTL_POSITIVO`) ou carga feita de réplica atrasada, que exige versão ([17](./17-invalidacao-e-consistencia-de-cache.md)).

Variante em linha (write-through com carregador), onde a aplicação só fala com o cache:

```
cache_em_linha.configurar(
    carregador = (id) -> origem.buscar_cliente(id),            // read-through
    escritor   = (id, v) -> origem.gravar_cliente(id, v),      // write-through (síncrono)
    validade   = 300s)

cache_em_linha.gravar(id, v)   // grava na origem; se falhar, propaga o erro e NÃO atualiza a entrada
v = cache_em_linha.obter(id)   // miss => carregador; coalesce cargas da mesma chave
```

Variante write-behind (somente se a perda da janela for aceita):

```
cache_em_linha.configurar_escrita_atrasada(
    atraso = 5s, tamanho_lote = 100, coalescer = verdadeiro,
    capacidade_fila = 100000, ao_encher = REJEITAR_ESCRITA,
    replicas_da_fila = 1)                       // fila de sujas também em outra instância

// A confirmação ao cliente acontece ANTES da gravação na origem:
// monitore idade da entrada suja mais antiga e esvazie a fila no desligamento controlado.
```

Cache em dois níveis (leitura):

```
funcao ler(chave):
    v = L1.obter(chave)                        // em processo, validade curta (ex.: 5s)
    se v != NULO: retorne v
    r = L2.obter(chave)                        // remoto, validade longa (ex.: 300s)
    se r é ACERTO: v = r.valor
    senao:
        v = origem.buscar(chave)               // sob limite de concorrência
        se r é FALTA: L2.gravar_com_ficha(chave, v, r.ficha, validade = 300s)   // ver 17, regra 5
    L1.gravar(chave, v, validade = 5s)         // sem ficha: pode repor valor antigo por até 5s
    retorne v
```

Obsolescência máxima: a do L2 mais 5 s. Se 5 s for demais, difunda a invalidação e use marcador de preenchimento no L1.

## Referências

**Livros**

- Martin L. Abbott e Michael T. Fisher, *Scalability Rules: Principles for Scaling Web Sites*, 2ª ed., cap. 6 "Use Caching Aggressively" (regras 24 a 26: caches de aplicação, caches de objetos e camada própria para o cache de objetos) — https://www.informit.com/store/scalability-rules-principles-for-scaling-web-sites-9780134431604 — embasa: lista de regras do capítulo de cache (sumário aberto); o texto das regras não foi aberto (não aberto: citado por conhecimento consolidado), e o conteúdo usado aqui (cache de objetos como camada própria, cache de aplicação) está confirmado pelas demais fontes abertas.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 11 (dados derivados e caches como visão derivada da fonte de verdade) — (não aberto: citado por conhecimento consolidado) — embasa: o cache como cópia derivada e as armadilhas de escritas duplas; confirmado pelas fontes abertas abaixo.

**Artigos/papers**

- Rajesh Nishtala et al., *Scaling Memcache at Facebook*, NSDI 2013 — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf — embasa: cache look-aside carregado sob demanda; escrita grava a origem e apaga a entrada porque apagar é idempotente; cache não autoritativo; tokens de lease contra gravações obsoletas e rebanho; pool de reserva contra falha de nós; marcadores remotos para ler da origem enquanto a réplica está atrasada; invalidação derivada do log de confirmação do banco.
- Nathan Bronson et al., *TAO: Facebook's Distributed Data Store for the Social Graph*, USENIX ATC 2013 — https://files.usenix.org/s3fs-public/cdn/atc13-bronson.pdf — embasa: limites do cache look-aside (lógica de controle distribuída em clientes, mais modos de falha) e a alternativa de cache em linha em dois níveis, com seguidores que encaminham miss e escritas a um líder que serializa escritas, coalesce consultas à origem e envia mensagens de invalidação e recarga.

**Blogs**

- AWS Builders' Library, *Caching challenges and strategies* — https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies — embasa: cache lateral × em linha, cache local × externo, dois níveis, validade brando/duro, cache negativo, comportamento bimodal, carga com cache desligado, formatos versionados, riscos de segurança.
- Documentação de estratégias de cache do serviço gerenciado de cache em memória da AWS (carga sob demanda, write-through, TTL) — https://docs.aws.amazon.com/whitepapers/latest/database-caching-strategies-using-redis/caching-patterns.html — embasa: custo de miss em três idas, dados ausentes em nó novo no write-through, poluição do cache e combinação com TTL.
- Redis, *How to use Redis for Cache Prefetching Strategy* — https://redis.io/learn/howtos/solutions/caching-architecture/common-caching/write-behind-vs-write-through — embasa: pré-carga de dados mestres e comparação entre pré-carga, cache-aside e write-through.

**Sites/guias de referência**

- Microsoft Azure Architecture Center, *Cache-Aside pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside — embasa: fluxo do cache-aside, ordem de gravar a origem antes de invalidar, falta de garantia de consistência, cache local privado, quando não usar, comparação com write-through.
- Documentação do Hazelcast, *Working with an external data store* (read-through, write-through, write-behind) — https://docs.hazelcast.com/hazelcast/5.1/data-structures/working-with-external-data — embasa: carregador e escritor no cache, atraso e coalescência de escrita atrasada, lote, capacidade da fila, repetição em falha do armazenamento, carga inicial e réplica das entradas sujas.
- Documentação do Hazelcast 3.5, *Loading and storing persistent data* — https://docs.hazelcast.org/docs/3.5/manual/html/map-persistence.html — embasa: evicção força a gravação das entradas sujas, fila por nó e leitura que aciona o carregador.
- Documentação do Ehcache 3, *Caching patterns* — https://www.ehcache.org/documentation/3.10/caching-patterns.html — embasa: definição de cache-aside, read-through, write-through e write-behind, e a noção de cache como sistema de registro.
