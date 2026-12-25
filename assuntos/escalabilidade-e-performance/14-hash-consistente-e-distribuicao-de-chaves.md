---
assunto: escalabilidade-e-performance
topico: hash-consistente-e-distribuicao-de-chaves
resumo: Como mapear chaves ou requisições a nós de forma estável quando o conjunto de nós muda, comparando hash por módulo, anel com nós virtuais, rendezvous, hash por salto, tabela de consulta estável, carga limitada e tabela de roteamento explícita.
quando_ler: ao escolher como rotear requisições ou chaves a nós com estado ou cache local, ao dimensionar um cache distribuído, ao adicionar afinidade a um balanceador, ou quando adicionar/remover um nó causa uma onda de misses ou de movimentação de dados
relacionados: [escalabilidade-e-performance/13-balanceamento-de-carga, escalabilidade-e-performance/20-cache-distribuido, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/12-servicos-stateless-e-externalizacao-de-estado, banco-de-dados/18-sharding]
---
# Hash consistente e distribuição de chaves entre nós

## Conceitos

**Problema.** Existe um conjunto de nós N e um fluxo de chaves (identificadores de objeto, de sessão, de usuário, de partição) ou de requisições. Toda chave deve ir sempre ao mesmo nó, e clientes independentes devem concordar sobre esse nó sem se consultarem a cada requisição. O conjunto N muda: nós entram, saem, falham. A técnica certa mantém três propriedades ao mesmo tempo:

- **Determinismo sem coordenação:** a função `nó = f(chave, visão_dos_nós)` produz o mesmo resultado em qualquer cliente que tenha a mesma visão.
- **Equilíbrio:** cada nó recebe fração próxima de 1/n das chaves, ou de uma fração proporcional ao seu peso.
- **Movimento mínimo (monotonicidade):** ao adicionar um nó, só chaves que passam a pertencer ao nó novo se movem; nenhuma chave migra entre dois nós antigos. Ao remover um nó, só as chaves dele se movem.

**Por que existe.** O uso original é cache distribuído e roteamento com afinidade: quando o nó certo é trocado, o dado que ele mantinha (cache quente, estado em memória, partição local) é perdido ou precisa ser transferido. Quanto menos chaves mudam de dono por evento de topologia, menor o custo do evento.

**Hash por módulo (`hash(chave) mod n`).** É equilibrado e O(1), mas não preserva movimento mínimo. Ao ir de n para n+1 nós, a chave permanece no mesmo nó apenas se `hash mod n == hash mod (n+1)`, o que ocorre para cerca de 1/(n+1) das chaves. Logo cerca de n/(n+1) das chaves mudam de dono, contra o mínimo teórico de 1/(n+1). Para n = 10, escalar para 11 remapeia aproximadamente 91% das chaves quando bastariam 9%. Em um cache isso é uma tempestade de misses simultâneos (ver [stampede e modos de falha de cache](./18-stampede-e-modos-de-falha-de-cache.md)). Hash por módulo só serve quando n é fixo durante a vida dos dados.

**Variantes.** A tabela resume o que cada uma garante. "Peso" significa suporte natural a nós de capacidades diferentes.

| Variante | Memória | Custo de consulta | Equilíbrio | Remoção de nó arbitrário | Movimento ao mudar | Peso |
|---|---|---|---|---|---|---|
| Módulo | O(1) | O(1) | Bom | Sim (mas remapeia quase tudo) | ~n/(n+1) das chaves | Difícil |
| Anel, 1 ponto por nó | O(n) | O(log n) com busca ordenada | Ruim: pico/média cresce como ln n | Sim | Mínimo | Pontos proporcionais |
| Anel com nós virtuais | O(n·V) | O(log(n·V)) | Melhora com V (desvio ~ 1/√V) | Sim | Mínimo | Nós virtuais proporcionais |
| Anel multi-sonda (várias consultas por chave, 1 ponto por nó) | O(n) | O(K) consultas | Pico/média ≈ K/(K−1); K = 1+1/ε dá 1+ε | Sim | Mínimo | Possível, menos direto |
| Rendezvous (maior peso aleatório) | O(n) (só a lista) | O(n) por chave | Muito bom, sem estado extra | Sim | Mínimo | Natural, via logaritmo |
| Hash por salto | O(1) | O(ln n) esperado | Praticamente perfeito | **Não**: só adiciona ou remove o último balde | Mínimo (1/(n+1)) | Não |
| Tabela de consulta de preenchimento por permutação | O(M), M primo ≫ n | O(1) | Quase perfeito | Sim | Pouco acima do mínimo (≈ 2× o mínimo em um relato) | Por número de entradas, grosseiro |

**Anel (hash consistente clássico).** O espaço de saída da função de hash é tratado como círculo. Nós e chaves são projetados no mesmo círculo. A chave pertence ao primeiro nó encontrado caminhando no sentido horário. Adicionar um nó afeta apenas o intervalo entre ele e seu predecessor; remover afeta só o intervalo do removido, que passa ao sucessor.

Dois defeitos do anel simples: intervalos de tamanhos muito diferentes (as distâncias entre pontos aleatórios seguem aproximadamente uma exponencial, então o maior intervalo é da ordem de ln n / n e o pico/média cresce como ln n) e indiferença à heterogeneidade dos nós.

**Nós virtuais.** Cada nó físico recebe V pontos no anel (V da ordem de log n para garantias assintóticas, na prática de dezenas a centenas). O intervalo total de um nó é a soma de V intervalos pequenos, o que reduz a variância. Medições reportadas: com 100 nós virtuais por nó, o desvio padrão da carga fica em torno de 10% da média e o intervalo de confiança de 99% vai de ≈0,76× a ≈1,28× a média; com 200 o desvio cai (uma fonte reporta ≈5%; a teoria de soma de V exponenciais prevê queda proporcional a 1/√V). Custo: memória e tempo de construção O(n·V), e **V não pode mudar online** sem quebrar a consistência, então deve ser dimensionado para o maior n esperado.

Nós virtuais também resolvem a falha em cascata: com 1 ponto por nó, os dados de um nó removido vão todos para um único sucessor, que pode sobrecarregar e cair em seguida. Com muitos pontos espalhados, as chaves do nó removido se distribuem por quase todos os sobreviventes.

**Rendezvous (maior peso aleatório).** Para cada chave, calcula-se `score(chave, nó) = hash(chave, nó)` para todo nó e escolhe-se o de maior score. Sem anel, sem tabela, sem memória além da lista de nós. Remover um nó só move as chaves dele, cada uma para o seu segundo colocado; adicionar um nó só atrai as chaves em que ele vira o primeiro. Custo O(n) por consulta, aceitável com poucos nós ou quando a consulta é amortizada (cache da decisão por chave). Variante hierárquica (nós em árvore fixa de clusters) dá O(log n), com menos uniformidade e exigindo acordo prévio sobre a árvore. Para obter os k melhores nós (réplicas ou lista de failover) basta pegar os k maiores scores.

Pesos: com `score = −peso / ln(u)`, onde `u` é o hash normalizado em (0,1), a probabilidade de um nó vencer é proporcional ao seu peso, sem recalcular os demais ao mudar um peso.

**Hash por salto.** Função pura de `(chave, n)` para um número de balde em `0..n−1`, sem estado, em poucas linhas, com expectativa de cerca de ln(n)+1 iterações. Equilíbrio praticamente perfeito e movimento mínimo quando n cresce (cada chave move com probabilidade 1/(n+1), e só para o balde novo). Restrição estrutural: os baldes são números consecutivos, então só se pode crescer ou encolher pela ponta. Não remove um balde do meio e não retorna "nome de servidor", retorna um índice que o chamador mapeia para um nó. Serve a armazenamento particionado por índice (partição i = balde i), não a cache de nós que falham aleatoriamente.

**Tabela de consulta de preenchimento por permutação.** Cada nó gera uma permutação pseudoaleatória das M posições de uma tabela (M primo, bem maior que n) a partir de dois hashes do seu nome (um `deslocamento` e um `passo`). Os nós se alternam, em rodízio, reivindicando a primeira posição ainda livre de sua permutação, até a tabela encher. A consulta é `tabela[hash(chave) mod M]`, O(1). O rodízio dá carga quase perfeitamente igual, ao custo de mover um pouco mais de chaves que o mínimo quando um nó some, e de reconstruir a tabela inteira a cada mudança. É a escolha para balanceadores de pacotes ou de requisições onde o equilíbrio vale mais que a retenção máxima, e onde há outro mecanismo (rastreamento de conexão) que amortece o remapeamento. Em um experimento com 1000 nós e M = 65537, o anel e o rendezvous exigiam superdimensionar os nós em 29,7% e 49,5% para absorver o desequilíbrio; com M = 655373 caía para 10,3% e 12,3%; a tabela por permutação ficou quase perfeita com os dois tamanhos.

**Carga limitada (bounded loads).** Hash consistente e rendezvous só equilibram tanto quanto uma atribuição aleatória: com m clientes e n servidores, se m/n não for bem maior que log n, há servidores com Θ(log n / log log n) vezes a média. Carga limitada impõe teto rígido: capacidade de cada nó = ⌈(1+ε)·m/n⌉. A chave segue a regra normal (anel ou rendezvous), mas se o nó escolhido está cheio, anda para o próximo na ordem do anel (ou para o próximo da lista de preferência) até achar nó com folga. Garantias: nenhum nó acima do teto; cada inserção ou remoção move em média O(1/ε²) outras chaves, independente do total. ε pequeno equilibra melhor mas move mais; ε grande retém mais afinidade. Com ε = 0,25 o teto é 125% da média. A "carga" contada pode ser conexões abertas ou requisições em voo, o que torna a técnica um híbrido entre afinidade e menor carga.

**Tabela de roteamento explícita (partições fixas).** Em vez de calcular o nó por função do conjunto de nós, particiona-se o espaço de chaves em Q partições fixas (Q ≫ número de nós) e mantém-se uma tabela `partição → nó`. A função de hash só mapeia chave para partição e nunca muda. Mover dados é mover partições inteiras, com plano explícito. Vantagens: separa particionamento de posicionamento, move unidades de tamanho conhecido (um arquivo por partição), permite arquivar e rebalancear por decisão, e o tamanho da informação de membership é muito menor que o de um anel com muitos tokens por nó (um sistema real reduziu em três ordens de grandeza). Custos: a tabela precisa de um dono e de distribuição consistente, e Q limita o crescimento máximo do cluster. Detalhes de rebalanceamento e escolha da chave de partição em bancos estão em [sharding](../banco-de-dados/18-sharding.md).

**Chaves quentes.** Nenhuma função de hash resolve a chave mais acessada que a capacidade de um nó. O hash espalha **chaves**, não **tráfego**: se uma chave recebe, digamos, 30% das requisições, o nó dono dela recebe pelo menos 30%, qualquer que seja n. Adicionar nós não ajuda, porque a chave continua num só lugar. Mitigações, da mais barata à mais cara:

1. Cache local em processo, com TTL curto (segundos) e tamanho limitado, no cliente ou no balanceador. Serve leitura que tolera pequena defasagem.
2. Replicar a chave quente sob sufixos determinísticos (`chave#0 … chave#R−1`): leitores sorteiam um sufixo, escritores atualizam todos. R vem de configuração ou do hash da identidade do leitor, nunca de sorteio por requisição no lado da escrita. A escrita custa R vezes mais.
3. Para chaves com muita escrita: dividir a chave em sufixos aleatórios na escrita e agregar na leitura (leitura vira varredura de R partes), ou acumular escritas em memória e descarregar em lote, ou usar contadores que se combinam sem coordenação.
4. Coalescência de requisições idênticas em voo, para que uma expiração da chave quente gere uma única ida à origem.
5. Carga limitada: faz o excedente da chave quente transbordar para os sucessores, o que funciona para cache e para trabalho sem estado exclusivo da chave; não serve quando só o dono pode atender.
6. Detectar antes: medir frequência de acesso por chave (ou por partição), porque o sintoma (um nó saturado) se parece com falta de capacidade.

## Regras

1. **DEVE** usar uma função de mapeamento com movimento mínimo (anel, rendezvous, hash por salto, tabela estável ou tabela de roteamento) sempre que o conjunto de nós puder mudar e o custo de mover uma chave for relevante (cache quente, estado em memória, dado local). Porque: hash por módulo remapeia cerca de n/(n+1) das chaves a cada mudança.
2. **DEVE** aceitar hash por módulo apenas quando n for fixo durante a vida dos dados, ou quando o remapeamento total for barato e planejado (reconstrução completa programada). Porque: é a única situação em que o custo de remapear é irrelevante.
3. **DEVE** usar função de hash estável entre processos, linguagens e versões, determinística (sem semente aleatória por processo), de boa dispersão, e não criptográfica quando só há distribuição em jogo. Porque: dois clientes com funções diferentes discordam sobre o dono de todas as chaves.
4. **DEVE** nomear nós, nós virtuais e baldes por identidade lógica estável (nome do nó, índice do nó virtual), nunca por endereço volátil ou ordem de descoberta. Porque: reiniciar um nó com outro endereço não pode mudar suas posições.
5. **DEVE** usar muitos pontos por nó (nós virtuais) ao usar anel, e fixar o número de pontos pelo maior n esperado. Porque: um ponto por nó gera pico/média da ordem de ln n e, ao remover um nó, despeja toda a carga dele num único sucessor.
6. **DEVE** dimensionar a folga de capacidade com o pico/média da variante escolhida, não com a média. Porque: o serviço precisa suportar o nó mais carregado, e mesmo com 100 nós virtuais ele fica na faixa de 1,3× a média.
7. **DEVE** tratar a lista de nós do hash como dado versionado e distribuído por um canal único (descoberta de serviço, configuração, coordenação), com a mesma ordem de aplicação para todos os clientes. Porque: clientes com visões diferentes enviam a mesma chave para nós diferentes (o espalhamento da chave entre visões é a medida de quanta duplicação isso gera).
8. **DEVE** definir, para dados com estado (não só cache), quem é o dono autoritativo e verificar a posse no destino (o nó rejeita ou redireciona requisição de partição que não é dele). Porque: durante a convergência de visões, o roteamento no cliente pode errar, e o hash sozinho não protege escrita.
9. **DEVE** separar "nó não saudável agora" de "nó fora da função de mapeamento". Para cache, ejetar temporariamente e manter o nó no anel, desviando as chaves dele para um pool de transbordo (ou para o próximo candidato, se a carga por chave for pouco assimétrica), com TTL curto no desvio; ao readmitir o nó com a memória intacta, esvaziá-lo antes, ou esperar o maior TTL que ele guardava, porque perdeu as invalidações do período; para estado, nunca tirar o dono do mapeamento por falha transitória sem plano de transferência. Porque: tirar e recolocar nós por oscilação de saúde gera remapeamentos repetidos e caches frios; e entregar uma chave muito quente a um vizinho pode derrubá-lo em seguida. Ver [cache distribuído](./20-cache-distribuido.md), regra 18.
10. **DEVERIA** usar carga limitada (ou carga como critério de desempate) quando houver afinidade e o desequilíbrio ou o excesso de carga de um nó causar violação de latência. Porque: afinidade pura equilibra apenas no agregado e deixa nós acima da média sob tráfego pequeno por nó.
11. **DEVERIA** escolher a variante pelo que domina o sistema: retenção (anel, rendezvous), equilíbrio (tabela por permutação, hash por salto), simplicidade com poucos nós (rendezvous), baldes numerados (hash por salto). Porque: cada variante troca um desses eixos por outro.
12. **DEVERIA** usar rendezvous ponderado ou nós virtuais proporcionais ao peso para nós heterogêneos, e reavaliar o peso quando a capacidade medida divergir da nominal. Porque: peso errado concentra carga em nós pequenos.
13. **DEVERIA** acrescentar nós de forma gradual (um por vez, com aquecimento) e antecipar a onda de misses dos intervalos recém-recebidos. Porque: adicionar muitos nós de uma vez remapeia a soma das frações e derruba a taxa de acerto de uma só vez.
14. **DEVERIA** preferir tabela de roteamento explícita com partições fixas quando há grandes volumes de dados a mover, necessidade de controle manual do posicionamento, nós muito heterogêneos, replicação por partição ou arquivamento por partição. Porque: um anel que muda sozinho com a topologia dá pouco controle sobre quando e quanto dado se move.
15. **DEVERIA** medir continuamente a distribuição real (chaves e requisições por nó, mínimo/máximo/média) e alertar para pico/média fora do orçamento. Porque: a distribuição teórica assume chaves de popularidade uniforme.
16. **DEVERIA** planejar mitigação de chave quente (cache local, replicação por sufixo, coalescência) para chaves cuja popularidade exceda a capacidade de um nó. Porque: função de hash não espalha tráfego de uma só chave.
17. **EVITAR** hash por módulo sobre número de nós variável, inclusive com autoscaling. Porque: cada evento de escala vira remapeamento quase total.
18. **EVITAR** hash por salto para nós que falham ou saem em ordem arbitrária. Porque: só dá para encolher pelo último balde; remover o do meio exige renumerar.
19. **EVITAR** número de nós virtuais pequeno "para poupar memória". Porque: 1000 nós com cem nós virtuais ocupam poucos MB, e o ganho de equilíbrio vale mais.
20. **EVITAR** hash consistente para equilibrar carga de trabalho sem afinidade. Porque: sem necessidade de manter a chave no mesmo nó, balanceamento por menor carga ou por escolha aleatória de duas opções (ver [balanceamento de carga](./13-balanceamento-de-carga.md)) equilibra melhor e não tem hot keys.
21. **EVITAR** usar a função de roteamento de chaves como mecanismo de consistência ou replicação. Porque: quóruns, replicação e consistência entre nós são outro assunto (ver [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Conjunto de nós fixo e o remapeamento total é aceitável | Hash por módulo | Variante de movimento mínimo |
| Cache distribuído ou afinidade com nós que entram e saem a qualquer momento | Anel com nós virtuais ou rendezvous | Tabela de roteamento explícita se o dado é grande |
| Poucos nós (dezenas) e simplicidade importa | Rendezvous | Anel com nós virtuais se n for grande demais para O(n) por consulta |
| Muitos nós (centenas ou mais) e consulta em caminho quente | Anel com nós virtuais, multi-sonda ou tabela por permutação | Rendezvous com decisão em cache |
| Memória por cliente é crítica e há muitos nós | Multi-sonda (O(n)) ou hash por salto (O(1)) | Anel com nós virtuais |
| O equilíbrio importa mais que reter o máximo de chaves (balanceador de requisições) | Tabela de consulta por permutação | Anel com nós virtuais e muitos pontos |
| Retenção máxima importa mais que equilíbrio (cache quente caro de reconstruir) | Anel com muitos nós virtuais ou rendezvous | Tabela por permutação com M maior |
| Partições numeradas de armazenamento que só crescem pela ponta | Hash por salto | Anel ou tabela de roteamento |
| Nós com capacidades diferentes | Rendezvous ponderado ou nós virtuais proporcionais | Hash por salto com vários baldes por nó, aceitando perder remoção arbitrária |
| Um nó recebe mais que a média com tráfego por nó pequeno | Carga limitada com ε explícito | Reservar capacidade para o pico/média medido |
| Chave quente de leitura que tolera defasagem | Cache local de TTL curto | Replicação por sufixo |
| Chave quente de leitura sem tolerância a defasagem | Não replicar em cache (R cópias não mudam juntas): servir do dono, com coalescência e limite de concorrência | Réplicas de leitura com validação de versão |
| Chave quente de escrita | Dividir a chave em partes e agregar, ou acumular em lote | Contador que se combina sem coordenação |
| Dado grande, rebalanceamento controlado, arquivamento por partição, replicação por partição | Partições fixas com tabela de roteamento | Anel com nós virtuais e transferência por intervalo |
| Visões de membership podem divergir por segundos | Para cache, aceitar misses; para estado, verificar posse no destino | Serviço de coordenação que publica a tabela com versão |
| Falha transitória de um nó de cache | Ejetar e desviar para pool de transbordo com TTL curto (ou próximo candidato, sem chaves muito quentes); manter na função; esvaziar ao readmitir | Remover da função só se a falha for longa |

> Nota (posição minoritária): a literatura de balanceamento de rede e de armazenamento em escala (a tabela por permutação, e a carga limitada) argumenta que o anel clássico foi desenhado para poucos servidores de cache e privilegia retenção sobre equilíbrio; para centenas de nós, o custo de memória do anel para um bom equilíbrio é "proibitivo". A posição dominante em sistemas de armazenamento continua sendo anel com nós virtuais ou partições fixas com tabela, e as duas visões não conflitam: dependem de qual eixo o sistema prioriza.

> Nota (posição minoritária): a documentação de um balanceador de produção relata que a tabela por permutação move cerca de duas vezes mais chaves que o anel ao remover nós, e que isso é aceitável para a maioria dos usos. Outras fontes descrevem remapeamento "ligeiramente" maior. Adote o pior caso (2×) ao dimensionar o custo de remapeamento.

## Checklist

**Ao planejar**

- [ ] Definido o que se perde quando uma chave muda de nó (cache frio, estado em memória, dado local) e o custo disso.
- [ ] Definido com que frequência o conjunto de nós muda (autoscaling, falha, implantação gradual) e quantos nós mudam por evento.
- [ ] Variante escolhida com base no eixo dominante (retenção, equilíbrio, simplicidade, memória) e registrada com a justificativa.
- [ ] Função de hash fixada, estável entre linguagens e versões, com vetores de teste.
- [ ] Nomeação estável de nós e nós virtuais definida; V fixado pelo maior n esperado.
- [ ] Pesos definidos para nós heterogêneos e regra para reavaliá-los.
- [ ] Orçamento de pico/média definido e folga de capacidade calculada a partir dele.
- [ ] Mecanismo de distribuição da lista de nós definido (fonte única, versionada), com tratamento de visões divergentes.
- [ ] Para dados com estado: verificação de posse no destino e plano de transferência de intervalos definidos.
- [ ] Política de ejeção temporária × remoção definida.
- [ ] Plano para chaves quentes (detecção, cache local, replicação por sufixo, coalescência) definido.
- [ ] Decidido se carga limitada é necessária e com qual ε.

**Ao revisar**

- [ ] Nenhum `hash mod n` com n variável.
- [ ] Testes de movimento: ao adicionar e remover um nó, a fração de chaves remapeadas fica próxima de 1/n (ou do limite da variante).
- [ ] Testes de equilíbrio: pico/média e coeficiente de variação medidos com n, V e distribuição de chaves reais.
- [ ] Dois clientes com a mesma visão produzem o mesmo mapeamento (teste de vetores entre implementações).
- [ ] Reinício de um nó com novo endereço não altera seu mapeamento.
- [ ] Remoção de um nó espalha a carga entre muitos sobreviventes, sem despejar em um só sucessor.
- [ ] Há métricas por nó (chaves, requisições, taxa de acerto) e por chave mais acessada.
- [ ] Há simulação de adição em lote de nós e do efeito na taxa de acerto e na origem.
- [ ] Para estado, o destino rejeita ou redireciona o que não é seu.
- [ ] A saída do nó por falha de saúde não é tratada como remoção permanente nem oscila.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Taxa de acerto do cache despenca ao escalar de n para n+1 nós | Trocar hash por módulo por variante de movimento mínimo |
| Um nó concentra várias vezes a média de chaves ou de requisições | Mais nós virtuais, multi-sonda, tabela por permutação ou carga limitada |
| Um nó cai e o vizinho cai em seguida | Nós virtuais para espalhar as chaves do removido; folga de capacidade; limite de carga |
| Um nó saturado enquanto os outros estão ociosos, mesmo após escalar | Chave quente: cache local, replicação por sufixo, coalescência; escalar não resolve |
| Clientes distintos mandam a mesma chave a nós diferentes | Visões divergentes ou funções de hash diferentes: fonte única versionada e vetores de teste |
| Chaves "andam" depois de reiniciar um nó | Nomear por identidade lógica estável |
| Oscilação de saúde causa remapeamentos repetidos | Ejeção temporária sem remover da função de mapeamento |
| Número de pontos do anel alterado em produção e quase tudo remapeia | Fixar V pelo maior n esperado; mudar V é migração planejada |
| Rendezvous com centenas de nós e consulta em caminho quente | Cachear a decisão, usar variante hierárquica ou migrar para anel, multi-sonda ou tabela |
| Hash por salto com remoção de nó do meio | Usar variante que aceita remoção arbitrária ou camada de mapeamento balde→nó |
| Memória de membership cresce com o número de tokens e a troca de visões se torna pesada | Partições fixas com tabela de roteamento, tabela compacta |
| Carga limitada com ε muito pequeno e movimentação alta a cada mudança | Aumentar ε; o custo cresce com 1/ε² |
| Adicionar vários nós de uma vez derruba o cache | Adicionar um por vez com aquecimento |
| Roteamento por hash usado para decidir onde ficam réplicas sem verificação de posse | Verificar posse no destino e usar lista de preferência explícita |

## Exemplo agnóstico

Pseudocódigo. `H(x)` é uma função de hash de 64 bits, estável e determinística. `u(x)` é `H(x)` normalizado para o intervalo aberto (0,1).

```text
# 1. Anel com nós virtuais e peso
construir_anel(nós):                       # nós: lista de (nome, peso)
    pontos = []
    para cada nó em nós:
        quantidade = V_BASE * nó.peso       # V_BASE fixado pelo maior n esperado
        para i em 0 .. quantidade-1:
            pontos.adicionar( (H(nó.nome + "#" + i), nó.nome) )
    ordenar pontos por posição
    devolver pontos

consultar_anel(pontos, chave):
    p = H(chave)
    i = menor índice com pontos[i].posição >= p        # busca binária
    se não existe: i = 0                               # volta ao início do anel
    devolver pontos[i].nome

# 2. Rendezvous ponderado
consultar_rendezvous(nós, chave):
    melhor = nulo; melhor_score = -infinito
    para cada nó em nós:
        score = - nó.peso / ln( u(chave + "|" + nó.nome) )
        se score > melhor_score: melhor = nó; melhor_score = score
    devolver melhor.nome
    # para réplicas: ordenar por score decrescente e pegar os k primeiros

# 3. Hash por salto (baldes 0..n-1, só cresce/encolhe pela ponta)
balde(chave64, n):
    b = -1; j = 0
    enquanto j < n:
        b = j
        chave64 = chave64 * CONSTANTE_LINEAR + 1       # gerador pseudoaleatório
        j = inteiro( (b + 1) * ( 2^31 / ((chave64 >> 33) + 1) ) )
    devolver b

# 4. Carga limitada sobre o anel
consultar_limitado(pontos, chave, carga, total_chaves, n, eps):
    teto = teto_inteiro( (1 + eps) * (total_chaves + 1) / n )
    i = posição inicial da chave no anel
    repetir:
        nó = pontos[i].nome
        se carga[nó] < teto: carga[nó] += 1; devolver nó
        i = (i + 1) mod tamanho(pontos)                # transborda ao próximo nó do anel
liberar(nó): carga[nó] -= 1                            # ao terminar a requisição ou conexão, inclusive com erro
# total_chaves e carga contam só o que está ativo; o teto (1 + eps) garante que sempre há nó com vaga.
# O destino depende da ordem de chegada e da carga vista por quem decide: serve a balanceamento e a cache,
# não a posse de dados, e o mesmo destino só se repete se a decisão ficar registrada ou for de um só componente.

# 5. Verificação de movimento (teste de propriedade)
mover = 0
para cada chave em amostra (>= 1.000.000 chaves):
    antes  = consultar(nós, chave)
    depois = consultar(nós + [novo_nó], chave)
    se antes != depois:
        mover += 1
        afirmar depois == novo_nó           # monotonicidade: só vai ao nó novo
afirmar mover / tamanho(amostra) aproximadamente 1 / (n + 1)
```

Verificações esperadas num teste com n = 10 nós: com `hash mod n`, escalar para 11 remapeia cerca de 91% das amostras; com as variantes acima, perto de 9%, todas indo para o nó novo. Medir também `max(carga_por_nó) / média(carga_por_nó)`: anel com 1 ponto por nó fica bem acima de 1,3 em n grande; com 100 a 200 nós virtuais, entre 1,1 e 1,3; multi-sonda com K = 21 converge para cerca de 1,05; rendezvous e hash por salto ficam perto de 1 para muitas chaves distintas.

Quando usar tabela explícita (partições fixas): `partição = H(chave) mod Q` (Q constante, por exemplo 4096); `nó = tabela[partição]`. Adicionar nó = escolher algumas partições de cada nó atual, copiá-las como unidades e só então atualizar `tabela` com nova versão.

## Referências

**Livros**

- Alex Xu, *System Design Interview: An Insider's Guide*, capítulo "Design Consistent Hashing" (página de amostra oficial da ByteByteGo) — https://bytebytego.com/courses/system-design-interview/design-consistent-hashing — embasa: problema do rehash por módulo, anel, nós virtuais, desvio padrão da carga (5% a 10% da média com 200 a 100 nós virtuais), chaves afetadas ao adicionar e remover servidor.
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 6 (Partitioning), via resenha técnica detalhada do capítulo — https://muratbuffalo.blogspot.com/2024/09/ddia-chp-6-partitioning.html — embasa: hash de chave espalha dados mas não elimina chave quente, sufixo aleatório em chave quente com leitura em todas as partições, partições fixas, particionamento dinâmico, formas de roteamento de requisições (qualquer nó com encaminhamento, camada de roteamento, clientes cientes das partições, serviço de coordenação). O livro em si não foi aberto; o conteúdo vem da resenha e deve ser lido junto com o capítulo.

**Artigos/papers**

- David Karger et al., *Consistent Hashing and Random Trees: Distributed Caching Protocols for Relieving Hot Spots on the World Wide Web* (STOC 1997) — https://www.cs.princeton.edu/courses/archive/fall09/cos518/papers/chash.pdf — embasa: definições de equilíbrio, monotonicidade, espalhamento e carga; construção com Θ(log C) pontos por balde; custo O(log C) de consulta numa árvore de busca balanceada; motivação de pontos quentes e visões inconsistentes.
- Giuseppe DeCandia et al., *Dynamo: Amazon's Highly Available Key-value Store* (SOSP 2007) — https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf — embasa: nós virtuais por heterogeneidade e uniformidade, as três estratégias de particionamento (T tokens aleatórios, partições iguais com T tokens, Q/S tokens com partições iguais), custo de bootstrapping e de arquivamento, redução da informação de membership em três ordens de grandeza.
- John Lamping, Eric Veach, *A Fast, Minimal Memory, Consistent Hash Algorithm* (2014) — https://arxiv.org/abs/1406.2294 — embasa: hash por salto (poucas linhas, sem armazenamento, mais uniforme que o anel clássico, baldes numerados sequencialmente; só o resumo foi aberto, o algoritmo e a complexidade esperada vêm da comparação em outras fontes).
- Vahab Mirrokni, Mikkel Thorup, Morteza Zadimoghaddam, *Consistent Hashing with Bounded Loads* (2016/2017) — https://arxiv.org/pdf/1608.01350 — embasa: carga máxima ⌈(1+ε)·m/n⌉, transbordo ao próximo nó não cheio, O(1/ε²) movimentos esperados por atualização, Θ(log n / log log n) de carga máxima em hash consistente e rendezvous sem limite.
- Ben Appleton, Michael O'Reilly, *Multi-probe consistent hashing* (2015) — https://arxiv.org/pdf/1505.00062 — embasa: múltiplas consultas por chave com 1 ponto por nó, pico/média 1+ε com K = 1+1/ε, tabela comparativa de memória e tempo entre salto, anel e multi-sonda, convergência do pico/média (e para anel com ln n pontos; 1,05 para K = 21).
- Daniel E. Eisenbud et al., *Maglev: A Fast and Reliable Software Network Load Balancer* (NSDI 2016) — https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/44824.pdf — embasa: tabela de consulta por permutação (deslocamento e passo, M primo, rodízio), comparação de equilíbrio com anel e rendezvous (superdimensionamento de 29,7% e 49,5% com M = 65537; 10,3% e 12,3% com M = 655373), troca de equilíbrio por resiliência.

**Blogs**

- Google Research Blog, *Consistent Hashing with Bounded Loads* (2017) — https://research.google/blog/consistent-hashing-with-bounded-loads/ — embasa: papel do parâmetro ε (equilíbrio versus consistência), algoritmo do anel com capacidade, uso em produção e relato de adoção em balanceador de código aberto com redução de largura de banda de cache.
- Damian Gryski, *Consistent Hashing: Algorithmic Tradeoffs* (apresentação publicada em slides; o texto do blog retornou acesso negado) — https://www.slideshare.net/slideshow/consistent-hashing-algorithmic-tradeoffs/93248669 — embasa: comparação de memória, tempo de consulta e restrições de remoção entre anel com nós virtuais (100 nós virtuais ≈ 10% de desvio; faixa 0,76× a 1,28×; ~4 MB para 1000 nós), rendezvous, salto, multi-sonda e tabela por permutação.

**Sites/guias de referência**

- Documentação do Envoy, *Load Balancers* (ring hash e Maglev) — https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/load_balancing/load_balancers — embasa: anel com tamanho mínimo/máximo e entradas proporcionais ao peso, tabela de 65537 entradas, tabela por permutação cerca de 10× mais rápida para construir e 5× para consultar, remapeia cerca de 2× mais chaves que o anel ao remover nós, dependência de um valor de hash fornecido pelo roteamento.
- Wikipedia, *Rendezvous hashing* — https://en.wikipedia.org/wiki/Rendezvous_hashing — embasa: algoritmo de maior peso, custo O(n), variante ponderada logarítmica, variante hierárquica O(log n), relação com hash consistente e movimento mínimo.
- *Hot spots and hot key mitigation*, guia de engenharia de backend — https://alivedise.github.io/backend-engineering-essentials/distributed-systems/hot-spots-and-hot-key-mitigation — embasa: detecção, cache local de TTL curto, divisão de chave por sufixo com N determinístico, particionamento de escrita, coalescência de requisições, escrita agregada em lote, contadores que se combinam sem coordenação (guia secundário, não acadêmico).
