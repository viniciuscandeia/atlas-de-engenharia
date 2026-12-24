---
assunto: resiliencia-e-tolerancia-a-falhas
topico: arquitetura-celular-e-reducao-do-raio-de-impacto
resumo: Particionar o sistema em células independentes atrás de um roteador fino, e atribuir clientes a combinações de recursos (shuffle sharding), para que uma falha atinja uma fração pequena e conhecida dos usuários.
quando_ler: ao projetar um serviço multiusuário que precisa limitar quantos clientes uma falha, um deploy ruim ou um cliente abusivo podem atingir
relacionados: [resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/12-load-shedding, resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados, resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha, resiliencia-e-tolerancia-a-falhas/18-arquitetura-multi-regiao, banco-de-dados, multi-tenancy, entrega-continua]
---
# Arquitetura celular e redução do raio de impacto

## Conceitos

**Raio de impacto (blast radius)** é a fração de usuários, requisições ou recursos afetada por uma única falha: defeito de código, deploy ruim, requisição envenenada, cliente que gera sobrecarga, erro de configuração ou queda de infraestrutura. Mede-se como `usuários_afetados / usuários_totais` no pior caso plausível de uma falha. Em um sistema de instância única, o raio é 100% por construção. O objetivo da técnica não é impedir falhas, e sim transformar "falha total" em "falha parcial de tamanho conhecido".

**Fronteira de isolamento de falha** é um limite estrutural além do qual o efeito de uma falha não se propaga: processo, pool de recursos, máquina, zona de disponibilidade, região, conta, célula. Quanto mais componentes compartilhados cruzam a fronteira, mais fraca ela é. Uma fronteira só vale pelo que ela de fato impede, e deve ser verificada por teste, não por desenho (ver [bulkhead](./08-bulkhead-e-isolamento-de-recursos.md) para isolamento dentro de um processo ou serviço, e [redundância e domínios de falha](./15-redundancia-e-dominios-de-falha.md) para infraestrutura).

**Célula** é uma instância completa e independente da carga de trabalho: tem tudo que precisa para operar (computação, armazenamento, filas, caches, configuração) e atende apenas um subconjunto dos clientes. Células não compartilham estado entre si e não chamam umas às outras no caminho normal de requisição. Se há 10 células e uma falha, 90% das requisições não são afetadas. Uma célula não é, necessariamente, mais hardware: um serviço de 30 máquinas pode continuar com 30 máquinas, apenas agrupadas em células com um roteador na frente.

**Arquitetura celular** tem três componentes:

| Componente | Papel | Regra de ouro |
|---|---|---|
| Roteador de células | Recebe todas as requisições, extrai a chave de partição e encaminha à célula certa; apresenta um endpoint único | A camada mais fina possível: só roteia |
| Célula | Carga de trabalho completa e autônoma | Não compartilha estado nem dependências de dados em tempo de requisição |
| Plano de controle | Cria e remove células, aloca clientes, migra clientes, publica o mapeamento | Fora do caminho quente; a queda dele não derruba o tráfego |

**Chave de partição** é o atributo que decide a célula de uma requisição: identificador do cliente, do recurso ou da conta. Precisa alinhar-se ao "grão" do serviço, isto é, à divisão natural da carga com mínima interação entre partições, e estar disponível em quase toda chamada.

**Que falhas a célula contém.** Células contêm bem as falhas que escalam com carga ou com mudança: sobrecarga causada por um ou poucos clientes, deploy defeituoso, requisição que dispara um defeito latente (poison pill), esgotamento de cotas e limites, corrupção de dados. Não foram feitas para conter falhas de dependências compartilhadas nem pontos únicos de falha, e não são domínios de failover: uma célula que perde sua zona de disponibilidade perde os clientes dela, a menos que haja réplica da célula em outra zona (mecanismo de recuperação de desastre, não da célula em si).

**Shuffle sharding** é uma técnica complementar, não um sinônimo de célula. Em vez de atribuir cada cliente a um shard fixo, atribui-se a ele uma combinação pseudoaleatória de `k` entre `n` recursos (um "shard virtual"). Um cliente problemático degrada apenas os `k` recursos dele; outro cliente só é totalmente afetado se tiver exatamente a mesma combinação, e a maioria perde no máximo um recurso. Com a requisição repetida por um cliente tolerante a falhas, o outro cliente continua servido pelos recursos restantes.

**Matemática combinatória do shuffle sharding.** Seja `n` o número de recursos (workers) e `k` o tamanho do shard virtual de cada cliente.

- Número de shards virtuais possíveis: `C(n, k) = n! / (k! (n-k)!)`.
- Probabilidade de dois clientes distintos terem o mesmo shard (compartilharem todos os `k`): `1 / C(n, k)`.
- Probabilidade de um segundo cliente compartilhar exatamente `j` recursos com o primeiro (hipergeométrica): `C(k, j) · C(n-k, k-j) / C(n, k)`.
- Fração do serviço afetada se a falha de um cliente derruba apenas o shard dele: aproximadamente `1 / C(n, k)` dos clientes (os que têm combinação idêntica), contra `k/n` na partição fixa em que o shard tem `k` recursos.

Exemplos: com `n = 8` e `k = 2`, há `C(8,2) = 28` shards; partição fixa em 4 shards de 2 deixa 1/4 (25%) dos clientes junto do problemático, e shuffle sharding deixa 1/28 (cerca de 3,6%), sete vezes melhor. Nesse caso, a probabilidade de outro cliente compartilhar pelo menos um worker é `1 - C(6,2)/28 = 13/28`, mas compartilhar os dois é 1/28. Com `n = 100` e `k = 5`, `C(100,5) = 75.287.520`, e a chance de colisão total entre dois clientes é de cerca de `1,3 × 10^-8`. Com `n = 2048` e `k = 4`, há da ordem de `7,3 × 10^11` combinações, o bastante para dar a cada cliente uma combinação única e limitar a dois o máximo de recursos compartilhados entre quaisquer dois. O número de combinações cresce muito mais rápido que o número de recursos, e por isso a técnica melhora com escala. O cálculo é idealizado: pressupõe clientes distribuídos uniformemente pelas combinações e `k` pequeno em relação a `n`.

**Relação entre células e shuffle sharding.** Célula particiona o conjunto de clientes em grupos disjuntos (raio de impacto = tamanho da célula). Shuffle sharding cria grupos que se sobrepõem parcialmente (raio de impacto = clientes com combinação idêntica), sem exigir cópia inteira do sistema, e geralmente não custa mais recursos do que o shard fixo, pois só redistribui os existentes. Combinam-se: células na camada externa, shuffle sharding dentro da célula ou em camadas internas compartilhadas (fila, pool de trabalhadores, servidores de nomes). Aplicação recursiva (shuffle sharding em várias camadas) isola até "o cliente do cliente".

**Estampas de implantação (deployment stamps)** é o mesmo padrão sob outro nome, visto do lado de implantação: várias cópias independentes de todos os componentes, inclusive repositórios de dados, cada uma servindo um número predefinido de inquilinos. Escala quase linearmente, serve de anéis de implantação (grupos de clientes que recebem versões em cadências diferentes) e limita o raio de impacto.

## Regras

1. **DEVE** definir, por escrito, o raio de impacto máximo aceitável por falha (por exemplo, "nenhuma falha única atinge mais de 10% dos clientes") e derivar o número de células disso. Porque: sem meta numérica, o tamanho da célula vira opinião e o isolamento não é verificável.
2. **DEVE** tratar a célula como unidade completa e independente: nenhum armazenamento, fila, cache, pool de conexões ou serviço de caminho quente compartilhado entre células. Porque: qualquer componente compartilhado reintroduz uma falha de raio 100%.
3. **DEVE** manter o roteador mínimo: extrai a chave, consulta o mapeamento, encaminha. Sem lógica de negócio, sem agregação, sem autorização complexa. Porque: ele é o único componente que enxerga todas as células e, portanto, o ponto único de falha do modelo.
4. **DEVE** construir o roteador como componente também celularizado e escalável horizontalmente, com seus limites, tamanho e observabilidade tratados como os de uma célula, e com o mapeamento carregado em memória a partir de uma cópia local (última versão válida). Porque: se o roteador cair ou perder o plano de controle, o tráfego precisa continuar fluindo; ver [estabilidade estática](./14-estabilidade-estatica-e-planos-de-controle-e-de-dados.md).
5. **DEVE** manter o plano de controle fora do caminho de requisição: a falha dele impede criar, migrar ou remover células, mas não impede servir tráfego. Porque: separar plano de controle de plano de dados evita que a operação de gestão derrube o serviço.
6. **DEVE** escolher a chave de partição alinhada ao grão do serviço e presente na maioria das chamadas (direta ou por transformação simples). Porque: chamadas sem chave exigem consulta a todas as células, o que reintroduz acoplamento e carga.
7. **DEVE** prever como atender um cliente maior que uma célula, definindo uma segunda dimensão de escala (por exemplo, cliente + subconta, cliente + região) ou célula dedicada. Porque: um cliente que não cabe em uma célula força escalar verticalmente ou recusar o cliente.
8. **DEVE** limitar o tamanho máximo da célula por capacidade testada (TPS, número de inquilinos, volume de dados) e usar o mesmo tamanho em todas as instalações. Porque: células de tamanhos diferentes têm comportamentos diferentes e tornam o teste em escala completa inviável.
9. **DEVE** testar cada célula em carga plena e operá-la com folga sobre o limite (não na borda), mais controle de admissão ([load shedding](./12-load-shedding.md)) que respeite o limite conhecido. Porque: o raio de impacto só é limitado se a célula não colapsa por sobrecarga própria.
10. **DEVE** ter, desde o primeiro dia, mais de uma célula e um mecanismo de migração de clientes entre células. Porque: com uma só célula, suposições do tipo "só existe uma" se infiltram no código, e migração improvisada sob pressão é onde se perde dados.
11. **DEVE** implantar mudanças célula por célula (ou conjunto de células por onda), com validação e reversão entre ondas, começando por células de baixo impacto. Porque: o deploy é a causa mais comum de falha, e a célula transforma o deploy gradual em contenção estrutural (estratégias detalhadas em [entrega-continua](../entrega-continua/)).
12. **DEVE** tornar toda a observabilidade ciente de célula: métricas, logs e traces com o identificador da célula, painéis por célula e alarmes por célula, além do agregado. Porque: a falha de uma célula some na média global e não se consegue operar dezenas de pilhas sem essa dimensão.
13. **DEVE** proibir chamadas diretas entre células; se uma operação atravessa células (varredura, agregação), ela volta pelo roteador. Porque: dependências célula-a-célula criam cadeias de propagação de falha.
14. **DEVE** incluir uma tabela de sobreposição (override) no roteador, para fixar chaves específicas em células específicas, qualquer que seja o algoritmo de mapeamento. Porque: permite testes, quarentena de cliente problemático e roteamento de clientes muito grandes.
15. **DEVE** realizar uma análise de modos de falha da célula (componente, causa, probabilidade, mitigação) e verificar que nenhuma falha parcial ou total dentro dela afeta outra célula. Porque: a fronteira só é real se cada acoplamento escondido foi procurado; ver [análise de modos de falha](./21-analise-de-modos-de-falha-e-composicao-de-padroes.md).
16. **DEVERIA** usar shuffle sharding em camadas compartilhadas internas à célula (pools de trabalhadores, filas, balanceadores) quando houver muitos clientes e poucos recursos físicos. Porque: reduz o raio de impacto de um cliente envenenador sem multiplicar a infraestrutura.
17. **DEVERIA** exigir clientes (e chamadores internos) tolerantes a falha de um destino, com retentativa para outro membro do shard virtual (ver [retentativas](./05-retentativas-backoff-e-jitter.md)). Porque: o isolamento no servidor só mantém o cliente disponível se o chamador contorna o recurso perdido.
18. **DEVERIA** tratar a instância atual como "célula zero" na migração de um sistema legado: coloca-se o roteador à frente e distribui-se o tráfego aos poucos para novas células. Porque: permite adoção incremental, sem reescrita.
19. **DEVERIA** definir uma política de posicionamento de clientes (capacidade total e usada por célula, participação de cada cliente, custo de mover uma chave, afinidade entre chaves). Porque: sem alocação planejada surgem células quentes e a distribuição apodrece com o tempo.
20. **EVITAR** células de zona única sem plano de recuperação, quando o serviço é global ou de uma só região. Porque: a perda da zona derruba toda a fração de clientes naquelas células; o desenho "célula multizona" ou "célula de zona única com réplica" resolve isso à custa de custo e complexidade.
21. **EVITAR** células quando o isolamento não paga o custo operacional (ver Decisões). Porque: dezenas de instâncias exigem automação, observabilidade e implantação que um sistema pequeno não amortiza.
22. **EVITAR** que dados de configuração ou de referência sejam publicados em todas as células ao mesmo tempo. Porque: uma configuração ruim propagada globalmente anula o isolamento; publique em ondas, com validação e última versão boa preservada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Uma falha total em um sistema multiusuário é inaceitável para o negócio ou para o SLA | Adote células com meta numérica de raio de impacto | Instância única com [bulkhead](./08-bulkhead-e-isolamento-de-recursos.md) e boa redundância |
| O sistema é simples e escala vertical ou horizontalmente em uma única instância | Não use células; use redundância e deploy gradual | Avalie células se houver limites de escala duros (conexões, cotas, tamanho de dados) |
| Só um componente precisa escalar ou isolar | Particione apenas esse componente (por exemplo, [sharding de dados](../banco-de-dados/INDICE.md)) | Replique a pilha inteira (células) se vários componentes têm acoplamento de falha |
| A chave natural (cliente) pode produzir um cliente maior que uma célula | Chave composta (cliente + segunda dimensão) ou célula dedicada | Chave simples |
| Precisa de distribuição uniforme sem estado de mapeamento | Hash da chave com módulo sobre um número grande e fixo de buckets lógicos mapeados a células | Mapeamento completo se precisar de controle fino por chave |
| Precisa mover clientes com frequência e controlar células quentes | Mapeamento explícito ou por faixas, mais tabela de override | Hash com buckets lógicos, que tem menos estado |
| Mapeamento por módulo simples e número de células vai mudar | Não use módulo direto sobre o número de células (reatribui quase tudo); use buckets lógicos fixos ou hash consistente | Módulo direto só se o número de células nunca mudar |
| Muitos clientes, poucos recursos compartilhados dentro da célula | Shuffle sharding com `C(n,k)` muito maior que o número de clientes | Shard fixo se o número de combinações for pequeno demais |
| Clientes não toleram falha de destino (sem retentativa) | Corrija os clientes antes; shuffle sharding não protege sem isso | Células, que isolam sem exigir comportamento do cliente |
| Cliente exige isolamento forte, ou pago, de dados e desempenho | Célula dedicada a esse cliente | Célula compartilhada (ver [multi-tenancy](../multi-tenancy/)) |
| Falha de zona ou região precisa ser tolerada | Combine com redundância entre zonas e [multi-região](./18-arquitetura-multi-regiao.md); células não são failover | Aceite a falha na proporção das células da zona |
| Um fluxo atravessa várias células (varredura, agregação) | Roteie pelo roteador; reduza a fração desses fluxos; considere desnormalizar | Reveja a chave de partição |
| Precisa escolher o tamanho da célula | Equilibre: grande o bastante para o maior cliente e para ganhar escala; pequena o bastante para testar em carga plena e para limitar o raio | Reduza o tamanho até o teste em escala real ser barato |
| Vai migrar sistema legado | Legado vira célula zero, roteador na frente, novas células aos poucos | Reescrita em bloco (arriscada) |
| Há dezenas ou centenas de células | Investimento em automação de implantação, observabilidade por célula, ferramenta de migração | Poucas células grandes (menos operação, raio maior) |

> Nota (posição minoritária): células não são vistas por todos como domínio de failover. A posição dominante (adotada aqui) é que o propósito da célula é limitar o impacto, e a recuperação de falha de infraestrutura é outro mecanismo. Parte da literatura trata a célula de zona única com réplica em outra zona como alternativa viável; ela existe, mas com custo maior e mecanismo de replicação próprio.

> Nota (posição minoritária): alguns serviços usam a zona de disponibilidade como célula e "esvaziam" a zona com falha desviando o tráfego (drenagem), em vez de particionar por chave de cliente. É uma variante útil para mitigar falhas de infraestrutura sem diagnóstico, mas exige que cada serviço seja replicado em cada zona e que cada zona suporte sozinha todo o tráfego. É complementar, não substitui a partição por chave.

> Nota (posição minoritária): o raio de impacto pode também ser controlado por separação de função, de localização e de tempo (credenciais com validade curta, chaves por localidade), o que é uma leitura mais ligada a segurança, e não só a disponibilidade; as duas leituras são compatíveis.

## Checklist

**Ao planejar**

- [ ] Meta numérica de raio de impacto definida (por exemplo, percentual máximo de clientes por falha).
- [ ] Chave de partição escolhida, presente na maioria das chamadas, com plano para clientes que excedem uma célula.
- [ ] Limite máximo da célula derivado de teste de carga (TPS, inquilinos, dados), com folga operacional.
- [ ] Número de células e tamanho padrão decididos; análise de custo de N cópias feita.
- [ ] Algoritmo de mapeamento escolhido (completo, faixas, módulo sobre buckets, hash consistente) e tabela de override prevista.
- [ ] Roteador desenhado como componente mínimo, celularizado, com cópia local do mapeamento e comportamento definido quando o plano de controle cai.
- [ ] Plano de controle separado: provisionar, alocar, migrar, remover, publicar mapeamento.
- [ ] Mecanismo de migração online entre células definido antes da primeira entrega (clonar, tornar autoritativo, redirecionar, esquecer).
- [ ] Estratégia de implantação em ondas por célula, com reversão e critérios de avanço.
- [ ] Observabilidade por célula (métricas, logs, traces, alarmes) e correlação ao identificador da célula.
- [ ] Decisão explícita sobre zona única versus multizona, e sobre recuperação de desastre (células não substituem).
- [ ] Análise de modos de falha da célula e lista de dependências compartilhadas, cada uma justificada.
- [ ] Mínimo de duas células desde o início (a atual como célula zero, em caso de migração).

**Ao revisar**

- [ ] Nenhuma dependência compartilhada de caminho quente entre células (dados, filas, caches, configuração, certificados).
- [ ] Nenhuma chamada direta célula-a-célula; fluxos multicélula passam pelo roteador.
- [ ] Roteador sem lógica de negócio; seu limite e seu comportamento sob falha foram testados.
- [ ] Configuração e dados de referência são publicados em ondas, não em todas as células ao mesmo tempo.
- [ ] Nenhum deploy atinge todas as células de uma vez; há um critério de parada e reversão entre ondas.
- [ ] A célula suporta o limite declarado em teste de carga, e o load shedding atua antes do limite.
- [ ] Simulou-se a perda de uma célula e confirmou-se que só a fração prevista de clientes foi afetada.
- [ ] Migração entre células foi exercitada em produção (ou ambiente equivalente), não só desenhada.
- [ ] Distribuição de clientes por célula monitorada; células quentes identificadas e tratadas.
- [ ] Se usa shuffle sharding: `C(n,k)` excede o número de clientes, e os clientes tentam outro membro do shard em caso de falha.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma única célula "para começar", com o código assumindo que só existe uma | Ter duas ou mais células desde o início, ou tratar o legado como célula zero atrás de um roteador |
| Banco, fila ou cache compartilhado entre todas as células | Cada célula com seu armazenamento; se algo precisa ser compartilhado, tratá-lo como ponto único de falha e protegê-lo explicitamente |
| Roteador com regras de negócio, autenticação complexa ou agregação | Reduzir à extração da chave, consulta de mapeamento e encaminhamento; mover o resto para dentro da célula |
| Roteador sem cópia local do mapeamento, consultando o plano de controle a cada requisição | Carregar o mapeamento em memória, atualizar de forma assíncrona e manter a última versão válida ao perder o plano de controle |
| Plano de controle no caminho de dados | Separar: provisionamento e migração fora do caminho quente |
| Módulo direto sobre o número de células e adição de célula que reatribui quase todos os clientes | Buckets lógicos fixos (milhares) mapeados a células, ou hash consistente |
| Mapeamento por faixas com células quentes recorrentes | Mapeamento completo ou com override, rebalancear com migração |
| Um cliente cresce além do limite da célula e o sistema não consegue servi-lo | Segunda dimensão na chave, ou célula dedicada, planejadas desde o início |
| Células de tamanhos diferentes e sem limite máximo declarado | Tamanho máximo único, testado em carga plena |
| Operar na borda da capacidade da célula | Manter folga e aplicar load shedding antes do limite |
| Deploy simultâneo em todas as células | Ondas por célula, com validação e reversão; células de teste ou de menor risco primeiro |
| Configuração global empurrada a todas as células de uma vez | Publicação em ondas, validação prévia, última versão boa preservada |
| Painel só com agregado global | Métricas, alarmes e traces por célula; um identificador de célula em toda a telemetria |
| Migração de cliente entre células feita à mão e sem ensaio | Automatizar migração em quatro fases; ensaiar antes da necessidade |
| Cliente que quebra a célula é migrado sem quarentena e contamina a próxima | Colocar o cliente em célula de quarentena (override) até diagnosticar |
| Shuffle sharding em clientes que não tentam outro destino | Corrigir o cliente (retentativa para outro membro) antes de confiar no isolamento |
| Shuffle sharding com `C(n,k)` menor que o número de clientes e distribuição desigual | Aumentar `n` ou `k`, ou trocar por células fixas; verificar a distribuição real |
| Células de zona única tratadas como "multizona" na prática, com réplica nunca testada | Decidir explicitamente a estratégia de recuperação; testar o failover periodicamente |
| Rotulagem de "arquitetura celular" em sistema com dependências compartilhadas e sem fronteira testável | Listar dependências compartilhadas, remover ou celularizar, e testar a perda de uma célula |

## Exemplo agnóstico

**1. Roteador fino com mapeamento por buckets lógicos e override**

```
CONSTANTES
  BUCKETS = 16384                 // fixo; só a tabela bucket→célula muda

ESTADO DO ROTEADOR (em memória, carregado de cópia local e atualizado do plano de controle)
  tabela_bucket_celula : array[BUCKETS] de id_celula
  override             : mapa chave → id_celula          // quarentena, teste, cliente enorme
  versao_mapeamento    : inteiro

função rotear(requisição):
  chave = extrair_chave_particao(requisição)             // ex.: id do cliente
  se chave ausente: devolver erro 400                    // não adivinha, não varre todas as células
  se chave em override: celula = override[chave]
  senão:
    bucket = hash_estavel(chave) mod BUCKETS             // hash estável, igual em toda a frota
    celula = tabela_bucket_celula[bucket]
  se celula está_drenada ou indisponível:
    devolver erro 503 com cabeçalho "celula=<id>"        // não desvia para outra célula: desviar espalharia a falha
  encaminhar(requisição, endpoint_da(celula))            // sem lógica de negócio aqui

ao perder o plano de controle:
  continuar com a última tabela válida (estabilidade estática)
```

**2. Migração online de uma chave entre células (quatro fases)**

```
migrar(chave, origem, destino):                  // cada passo é gravado e pode ser repetido
  1. clonar:        copiar dados de origem → destino como cópia NÃO autoritativa; manter replicação
  2. promover:
     a. travar:     a origem recusa escrita para a chave ("tente após N"); anotar a posição final dela
     b. drenar:     esperar posição do destino == posição final da origem; conferir contagem e soma
                    de verificação
     c. trocar:     marcar a cópia do destino como autoritativa; a origem segue travada
  3. redirecionar:  override[chave] = destino (versão nova do mapeamento); origem deixa marcador
                    que responde "moveu para destino" a requisições atrasadas
  4. esquecer:      após o período de segurança, apagar dados da origem e remover marcador
  falha ou prazo estourado antes de 2c: destravar a origem, que continua autoritativa, e descartar a cópia
  falha de 2c em diante: não voltar; repetir a partir do passo gravado (destravar a origem criaria dois donos)
```

**3. Shuffle sharding: atribuição e verificação**

```
// n recursos (workers); cada cliente recebe k deles
função shard_do_cliente(id_cliente, n, k):
  semente = hash_estavel(id_cliente)
  embaralhar a lista [0..n-1] com gerador pseudoaleatório inicializado por semente
  devolver os k primeiros                                    // determinístico por cliente

verificar(n, k, clientes):
  total_shards = C(n, k)
  se total_shards < clientes:  alertar                        // haverá colisões totais
  colisao_total = 1 / total_shards                            // por par de clientes
  contar pares com shard idêntico em `clientes`               // deve ficar perto do esperado

// no cliente (obrigatório para o isolamento valer)
função chamar(id_cliente, requisição):
  para destino em shard_do_cliente(id_cliente, n, k) em ordem aleatória:
    resposta = tentar(destino, requisição, timeout)
    se sucesso: devolver resposta
  erro: todos os destinos do shard falharam
```

**4. Perda de uma célula (verificação)**

```
dado: 10 células, ~10% dos clientes cada
ação: injetar falha total na célula 3
esperado:
  - clientes das células ≠ 3: taxa de erro inalterada
  - clientes da célula 3: erro; alarme por célula dispara; roteador não desvia para outra célula
  - nenhuma célula vizinha mostra aumento de latência ou erro
reprova se: qualquer outra célula degradar (há dependência oculta compartilhada)
```

## Referências

**Livros**

- Adkins, Beyer, Blankinship, Lewandowski, Oprea, Stubblefield (org.), *Building Secure and Reliable Systems*, cap. 8 "Design for Resilience" (seções "Controlling the Blast Radius" e "Failure Domains and Redundancies") — https://google.github.io/building-secure-and-reliable-systems/raw/ch08.html — embasa: conceito de raio de impacto por compartimentos, separação de função, localização e tempo, domínios de falha como cópias funcionalmente isoladas, isolamento de dados, última configuração boa, custos operacionais de domínios, armadilhas de redundância e failover.

**Artigos/papers**

- Amazon Web Services, *Reducing the Scope of Impact with Cell-Based Architecture* (whitepaper do Well-Architected) — https://docs.aws.amazon.com/wellarchitected/latest/reducing-scope-of-impact-with-cell-based-architecture/reducing-scope-of-impact-with-cell-based-architecture.html (versão PDF lida: https://docs.aws.amazon.com/pdfs/wellarchitected/latest/reducing-scope-of-impact-with-cell-based-architecture/reducing-scope-of-impact-with-cell-based-architecture.pdf) — embasa: definição de célula e componentes, chave de partição e grão, algoritmos de mapeamento (completo, faixas, módulo, hash consistente), tabela de override, roteador mínimo e resiliência do roteador, dimensionamento de célula, posicionamento, migração em fases, implantação em ondas, observabilidade por célula, boas práticas (célula zero, várias células e migração desde o início), célula não é domínio de failover.
- Amazon Web Services, *What is a cell-based architecture?* — https://docs.aws.amazon.com/wellarchitected/latest/reducing-scope-of-impact-with-cell-based-architecture/what-is-a-cell-based-architecture.html — embasa: analogia de anteparas, isolamento de poison pills e deploys defeituosos, exemplo de 10 células e 90% preservado.

**Blogs**

- Colm MacCárthaigh, *Workload isolation using shuffle-sharding*, Amazon Builders' Library — https://builder.aws.com/content/3F06NpJ8YeoIGP8VHTw4n81pFn8/workload-isolation-using-shuffle-sharding (redirecionado de https://aws.amazon.com/builders-library/workload-isolation-using-shuffle-sharding/) — embasa: shuffle sharding, exemplo de 8 workers e 28 combinações, 2048 servidores de nomes com 4 por domínio, contenção de poison pill e inundação, necessidade de clientes tolerantes a falha, ausência de custo adicional.
- Slack Engineering, *Slack's Migration to a Cellular Architecture* — https://slack.engineering/slacks-migration-to-a-cellular-architecture/ — embasa: falha cinza como motivação, célula por zona de disponibilidade com serviços isolados (siloing), drenagem de tráfego com roteamento ponderado, custo de replicar serviços e de dimensionar cada zona para todo o tráfego, mitigação genérica sem diagnóstico.

**Sites/guias de referência**

- Microsoft, *Deployment Stamps pattern*, Azure Architecture Center — https://learn.microsoft.com/en-us/azure/architecture/patterns/deployment-stamp — embasa: estampas como células, quando usar e quando não, custo, mínimo de duas estampas, movimentação entre estampas, roteamento com serviço de resolução inquilino→estampa e sua alta disponibilidade, deriva de configuração, capacidade por estampa, anéis de implantação.
