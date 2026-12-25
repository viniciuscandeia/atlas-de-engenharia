---
assunto: "escalabilidade-e-performance"
topico: "balanceamento-de-carga"
resumo: "Como distribuir requisições entre instâncias: camada, topologia, algoritmo, sinais de saúde e carga, partida e drenagem, localidade e o balanceador como ponto de falha."
quando_ler: "ao colocar mais de uma instância atrás de um ponto de entrada, ao escolher algoritmo ou camada de balanceamento, ao investigar desequilíbrio de carga, picos de erro em deploys ou tráfego concentrado em uma instância"
relacionados: [escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao, escalabilidade-e-performance/11-escala-vertical-e-horizontal, escalabilidade-e-performance/12-servicos-stateless-e-externalizacao-de-estado, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/23-elasticidade-e-autoscaling, escalabilidade-e-performance/26-antipadroes-e-limites-de-escalabilidade, resiliencia-e-tolerancia-a-falhas, infraestrutura-e-runtime]
---
# Balanceamento de carga

## Conceitos

**Balanceamento de carga** é a decisão, tomada por um componente, de qual instância (backend) atende cada unidade de trabalho (pacote, conexão ou requisição). Ele permite escalar horizontalmente ([11](./11-escala-vertical-e-horizontal.md)) esconder instâncias individuais atrás de um único ponto de acesso e retirar ou adicionar instâncias sem que o cliente perceba. Só funciona bem se as instâncias forem intercambiáveis ([12](./12-servicos-stateless-e-externalizacao-de-estado.md)); afinidade de sessão é a exceção e tem custo.

**Objetivo real.** Não é "igualar contagem de requisições". É manter a utilização da instância mais carregada baixa, porque ela define a capacidade utilizável do conjunto e, via cauda ([02](./02-latencia-percentis-e-cauda.md)), a latência percebida. Um conjunto que reserva 1000 unidades de CPU mas tem a instância mais quente a 100% enquanto a média é 70% desperdiça cerca de 30% da reserva. Métrica-guia: razão entre a utilização da instância mais e menos carregada, e o p99 de utilização por instância.

### Camadas de atuação

| Camada | Unidade decidida | Vê | Ganha | Perde |
|---|---|---|---|---|
| Rede/transporte (L3/L4) | pacote ou conexão | endereços, portas, protocolo de transporte | altíssima vazão, baixo custo por unidade, protocolo-agnóstico, não termina criptografia | não enxerga requisição: uma conexão longa fixa todas as suas requisições numa instância; sem roteamento por conteúdo, sem retry por requisição, sem métricas por requisição |
| Aplicação (L7) | requisição (ou fluxo multiplexado) | método, caminho, cabeçalhos, corpo, resultado | balanceia por requisição, roteia por conteúdo, retenta, mede latência e erro por instância, ejeta por erro real, divide tráfego por versão | custo de CPU maior, termina e reabre conexões, adiciona um salto e uma fonte de latência, precisa entender o protocolo |

Regra de ouro: **conexão longa e multiplexada** (muitas requisições sobre uma conexão) quebra o balanceamento por conexão. A conexão é distribuída uma vez; todas as requisições seguintes seguem para a mesma instância, e o desequilíbrio persiste por horas. Tráfego desse tipo exige balanceamento por requisição (L7) ou renovação periódica de conexões.

### Topologias

1. **Balanceador dedicado no meio (proxy intermediário).** Camada fixa entre clientes e backends. Simples de operar e de observar; o cliente não precisa de lógica. Custo: um salto a mais e um componente que precisa ser escalado e tornado resiliente.
2. **Borda (edge).** Mesmo modelo, exposto à internet, concentrando terminação de criptografia, proteção contra abuso e roteamento global.
3. **Balanceamento no cliente (biblioteca embutida).** O cliente conhece a lista de backends (por descoberta de serviço) e escolhe sozinho. Sem salto extra, sem ponto único, melhor desempenho. Custo: lógica replicada em cada linguagem e versão de cliente, atualizações lentas, cada cliente só vê a própria carga.
4. **Proxy lateral (sidecar).** Um proxy por instância cliente, na mesma máquina, faz o balanceamento por ele. Preserva as vantagens do cliente inteligente sem biblioteca por linguagem; custo: um processo extra por instância, latência local e complexidade operacional.
5. **Balanceador de rede em dois estágios.** Camada L4 distribui pacotes entre uma frota de balanceadores L7, que distribuem requisições entre backends. Padrão para tráfego grande: o L4 escala e é barato, o L7 entrega a inteligência.

**Local × global.** Local escolhe instância dentro de um datacenter ou zona. Global escolhe a região ou datacenter (por resolução de nomes, endereço compartilhado ou roteamento aplicativo). Os dois níveis são independentes e devem ser projetados separadamente. Failover e arquitetura multi-região tratados em [resiliência](../resiliencia-e-tolerancia-a-falhas/); proxies, descoberta, gateways e malha em [infraestrutura](../infraestrutura-e-runtime/).

### Algoritmos

| Algoritmo | Como decide | Estado necessário | Bom para | Falha típica |
|---|---|---|---|---|
| Aleatório | uniforme | nenhum | simples, evita sincronização entre balanceadores | variância: algumas instâncias ficam ociosas, outras enfileiram |
| Rodízio (round robin) | próxima da fila | contador | requisições de custo parecido, instâncias idênticas | ignora custo variável e capacidade desigual; com vários balanceadores sincronizados, ondas |
| Rodízio ponderado | rodízio com pesos | pesos | capacidades heterogêneas (hardware misto) | pesos estáticos ficam obsoletos |
| Menos conexões / menos requisições ativas | menor contagem de requisições em andamento | contagem local por instância | custo muito variável, requisições longas | contagem local vê só a própria carga; instância que falha rápido parece ociosa e atrai tráfego |
| Escolha entre duas aleatórias (P2C) | sorteia 2, fica com a menos carregada | contagem ou carga por instância | padrão geral; robusto a informação defasada e a vários balanceadores | pouco efeito se a medida de carga é ruim |
| Menor latência (ponderada por tempo de resposta) | prefere a de menor latência observada | média móvel de latência | instâncias heterogêneas, variação de vizinhança | efeito manada na mais rápida; instância que falha rápido tem latência baixa |
| Ponderado por utilização reportada | pesos dinâmicos a partir de taxa de consultas, erros e utilização informadas pela instância | informação devolvida nas respostas | carga heterogênea e custo imprevisível | atraso na informação; exige protocolo de reporte |
| Por hash (de chave, IP, sessão) | hash mapeia chave a instância | tabela ou anel | afinidade, cache local por chave, balanceadores L4 sem estado de conexão | desequilíbrio por chaves quentes; ver [14](./14-hash-consistente-e-distribuicao-de-chaves.md) |

**Por que duas escolhas aleatórias funcionam.** Com sorteio uniforme e uma só escolha, a instância mais carregada de *n* tem carga que cresce como log n / log log n. Sorteando duas e escolhendo a menos carregada, cai exponencialmente, para log log n: a segunda escolha dá quase todo o benefício da informação, e a terceira rende muito menos. Na prática o ganho vem de dois efeitos: (a) usa-se informação de carga, então evita-se instância ocupada; (b) a aleatoriedade impede que todos os clientes enxerguem a mesma "melhor" instância ao mesmo tempo, que é a causa do efeito manada quando a informação é defasada. Em simulação com informação atualizada periodicamente, "sempre a menos carregada" ganha com dado fresco, mas passa a perder até para o aleatório conforme o dado envelhece; P2C é o melhor em uma faixa ampla de defasagem e só perde para o aleatório quando a informação fica muito velha. Custo constante por decisão e sem coordenação.

## Regras

1. **DEVE** balancear por requisição (L7 ou cliente inteligente) quando há conexões longas ou multiplexadas. Porque: balancear por conexão fixa a carga na instância escolhida durante toda a vida da conexão.
2. **DEVE** usar L4 na frente de frota L7 em tráfego grande, e L7 sozinho em tráfego moderado onde roteamento por conteúdo, retry e métricas por requisição importam. Porque: L4 escala barato; L7 dá observabilidade e controle, mas custa CPU e um salto.
3. **DEVERIA** adotar escolha entre duas aleatórias como algoritmo padrão para cargas com custo variável ou vários balanceadores independentes. Porque: reduz o desequilíbrio sem coordenação e sem efeito manada.
4. **DEVERIA** usar rodízio simples só quando instâncias e requisições são homogêneas. Porque: sem isso, a dispersão de utilização chega a ~2x entre instâncias; custo de requisições varia por ordens de grandeza.
5. **DEVE** contar erros recentes como carga adicional (ou ejetar a instância) em qualquer algoritmo que use contagem de requisições ativas ou latência. Porque: instância que falha rápido parece ociosa e rápida, e atrai o tráfego de todo o conjunto ("sumidouro").
6. **DEVE** combinar verificação ativa de saúde com detecção passiva de anomalia (ejeção por erros em tráfego real). Porque: a ativa pega morte total, a passiva pega degradação parcial que a sonda não vê. A definição das verificações está em [observabilidade e operação](../observabilidade-e-operacao/).
7. **DEVE** limitar a fração do conjunto que pode ser ejetada ao mesmo tempo. Porque: sem teto, uma falha correlacionada ou um limiar mal calibrado esvazia o conjunto e transforma degradação em indisponibilidade total.
8. **DEVERIA** aumentar o tempo de ejeção a cada reincidência e reduzi-lo gradualmente quando a instância se comporta. Porque: instância instável que volta de imediato produz erros repetidos.
9. **DEVE** definir um limiar de pânico: quando a fração de instâncias saudáveis cai abaixo dele, ou se ignora o estado de saúde e distribui entre todas, ou se falha rápido, conforme o serviço. Porque: concentrar todo o tráfego nas poucas instâncias saudáveis as derruba em cascata; o comportamento correto depende de o serviço degradar parcialmente ou falhar por inteiro.
10. **DEVE** introduzir instâncias novas com início gradual: peso crescente em janela configurada, com piso inicial pequeno. Porque: instância recém-iniciada está com caches, pools e compilação frios e sofre com o tráfego integral, o que gera picos de latência e erro.
11. **DEVE** drenar antes de remover: a instância entra em estado de "saindo" (continua atendendo o que já tem, avisa que não quer trabalho novo), conclui requisições em andamento e só então encerra, após intervalo de drenagem maior que o tempo de propagação para os clientes e que a requisição mais longa esperada. Porque: remoção abrupta derruba requisições em andamento e provoca erros em cada deploy.
12. **DEVERIA** limitar o número de backends com que cada cliente mantém conexão (subconjuntos) quando há muitos clientes e muitos backends, com atribuição determinística e balanceada, não aleatória. Porque: conexões e sondas consomem memória e CPU nos dois lados; subconjuntos aleatórios pequenos geram desequilíbrio grande.
13. **DEVERIA** preferir a mesma zona (localidade) enquanto houver capacidade, transbordando o excesso para outras zonas proporcionalmente à capacidade livre. Porque: reduz latência e custo de tráfego entre zonas sem sobrecarregar a zona local.
14. **DEVE** tratar o balanceador como componente com capacidade, redundância e modo de falha definidos (ver Decisões). Porque: ele está no caminho de todo o tráfego; sem redundância é ponto único de falha, sem folga é gargalo.
15. **EVITAR** afinidade de sessão como solução de estado. Porque: concentra carga, quebra a distribuição quando a instância sai e esconde estado que deveria estar externalizado ([12](./12-servicos-stateless-e-externalizacao-de-estado.md)).
16. **EVITAR** sondas e atualizações de peso sincronizadas entre muitos balanceadores. Porque: sincronização cria ondas de tráfego e efeito manada.
17. **EVITAR** limite fixo e baixo de requisições ativas por conexão como único mecanismo de proteção. Porque: só detecta sobrecarga extrema e pode marcar todos os backends como indisponíveis quando as requisições são legitimamente longas. Rejeição proativa de carga fica em [resiliência](../resiliencia-e-tolerancia-a-falhas/).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Tráfego com protocolo variado, vazão muito alta, sem necessidade de inspecionar conteúdo | L4 | L7 |
| Precisa de roteamento por conteúdo, retry, métricas por requisição, divisão de tráfego por versão | L7 | L4 |
| Escala muito grande | L4 distribuindo para frota L7 | L7 único com redundância |
| Muitas conexões longas ou multiplexadas | L7 por requisição, ou renovar conexões periodicamente | L4 por conexão aceitável |
| Requisições homogêneas, instâncias idênticas | rodízio | P2C com menos requisições ativas |
| Custo de requisição muito variável | P2C por requisições ativas | pesos dinâmicos por utilização reportada |
| Hardware heterogêneo | pesos por capacidade normalizada (unidade comum de CPU) | rodízio simples |
| Vários balanceadores independentes ou clientes inteligentes | P2C ou aleatório | menos requisições ativas global (exige estado compartilhado, evitar) |
| Precisa de afinidade por chave (cache local, estado em memória) | hash consistente ([14](./14-hash-consistente-e-distribuicao-de-chaves.md)) com limite de carga | balanceamento sem afinidade |
| Poucos clientes, poucos backends | todos conectam a todos | subconjunto determinístico por rodadas |
| Muitos clientes e backends | subconjunto de ~20 a 100 backends por cliente, escolhido de modo determinístico | conjunto completo |
| Pode-se alterar o cliente e há muitas linguagens | proxy lateral | biblioteca no cliente (poucas linguagens) ou balanceador central (clientes não controlados) |
| Ponto de entrada do balanceador | endereço compartilhado entre vários nós (roteadores distribuem entre eles) com rastreio de conexão e hash consistente como reserva | balanceador único com standby (aceita risco e janela de failover) |
| Escolha global de região, clientes bem mapeáveis | resolução de nomes com mapeamento de rede para localização | endereço compartilhado anunciado de vários locais |
| Mudança de região precisa ser rápida e previsível | endereço compartilhado ou redirecionamento aplicativo | resolução de nomes (limitada por cache e TTL ignorado) |
| Serviço que degrada parcialmente | pânico: espalhar entre todos | serviço que falha por inteiro: pânico "falhar rápido" |
| Falha de instância precisa ser detectada em tráfego real | ejeção por erros consecutivos e por taxa estatística | só sonda ativa |

> Nota (posição minoritária): parte da prática defende o menor número de requisições ativas por cliente como padrão. A experiência em larga escala mostra que, com contagem apenas local e requisições dominadas por espera de E/S, a dispersão continua próxima de 2x, semelhante ao rodízio, e só os pesos dinâmicos reportados pela instância estreitaram o intervalo de forma marcante. P2C é a recomendação dominante quando não se tem sinais de utilização reais.

> Nota (posição minoritária): resolução de nomes costuma ser vista como balanceamento global suficiente. Seus limites (cache em resolvedores, TTL ignorado, resolvedor que oculta a localização real do cliente, resposta limitada em tamanho, nenhum controle de proporção) fazem dela apropriada para granularidade grossa e mudanças lentas; para controle fino, usa-se endereço compartilhado ou decisão no nível de aplicação.

## Sinais de saúde e carga na decisão

- **Saúde binária** (sondas ativas): decide se a instância entra ou não no conjunto. Barata, mas cega a degradação parcial.
- **Saúde passiva** (observação do tráfego real): erros consecutivos, erros de gateway, falhas de conexão, taxa de sucesso comparada à média do conjunto, percentual de falha acima de um limiar fixo. Instâncias com poucas requisições são ignoradas para evitar ruído estatístico; a comparação estatística só roda se houver instâncias suficientes com tráfego suficiente.
- **Estado "degradada"**: a instância continua no conjunto, mas só recebe tráfego quando as saudáveis escasseiam.
- **Estado "saindo" (lame duck)**: a instância sinaliza que atende o que tem, mas não quer novo trabalho; a mudança é propagada em 1 a 2 idas e voltas de rede quando há conexões persistentes ou sondas leves.
- **Carga reportada pela instância**: taxa de consultas, taxa de erro e utilização devolvidas em cada resposta (inclusive nas sondas). Falhas reduzem a nota da instância. É o sinal mais informativo para pesos, e custa um campo extra no protocolo.
- **Normalização**: utilização em unidade comum de CPU entre máquinas de gerações diferentes; variação de vizinhança (outras cargas na mesma máquina) chega a ~20%.

## Início gradual, drenagem e pré-aquecimento

- **Início gradual**: peso sobe numa janela de segundos por instância, com piso (ex.: 10% do peso) e curva ajustável. Entra em vigor quando a instância entra no conjunto e quando se recupera de não saudável para saudável; termina ao fim da janela, ao sair do conjunto ou ao falhar numa sonda. Ajuda quando poucas instâncias entram juntas; quando todas são novas, todas sobem juntas e o efeito some.
- **Pré-aquecimento**: aproveitar o estado "saindo" ou "inicializando" para executar tráfego sintético ou carregar caches antes de receber tráfego real; instâncias reiniciadas costumam ser lentas por um período.
- **Drenagem** (sequência): sinal de término recebido; instância entra em "saindo" e avisa clientes; requisições em andamento terminam; contagem ativa chega a zero; encerra após intervalo de drenagem (da ordem de 10 a 150 s, conforme a complexidade dos clientes e a duração das requisições).
- **Conexões longas na drenagem**: fechar conexões de forma graciosa (aviso de fim e nova conexão pelo cliente), pois conexões persistentes podem sobreviver à remoção.

## Localidade, zonas e balanceamento global

- **Zona local primeiro, de forma limitada pela capacidade.** Se a zona do cliente tem proporção maior do conjunto de origem do que do conjunto de destino, enviar tudo localmente sobrecarregaria o destino local: mantém-se local a fração que cabe e o resto vai a outras zonas conforme a capacidade livre. Se a proporção é menor, a zona local do destino absorve tudo e ainda sobra para outras. Pré-condições: ambos os conjuntos fora de pânico, número suficiente de instâncias no destino, e preferência local habilitada.
- **Prioridades e pesos por localidade**: grupos de backends por proximidade, com prioridade (preferir o mais próximo) e peso (dividir entre localidades). Quando a disponibilidade de um nível cai, o tráfego desce para o seguinte; um fator de sobreprovisionamento mede quanto de degradação um nível tolera antes de transbordar.
- **Resolução de nomes**: devolve vários endereços e o cliente escolhe um qualquer; sem pesos efetivos; o cliente não sabe qual é o mais próximo; resolvedores recursivos escondem o cliente real (extensões de sub-rede do cliente ajudam em parte); cache e TTL ignorado tornam o efeito imprevisível e a mudança lenta; resposta limitada em tamanho. Serve para escolher região por proximidade aproximada, não para controle fino.
- **Endereço compartilhado entre locais (anycast)**: o roteamento de rede leva o cliente ao local anunciado mais próximo; resolução de nomes por servidores anycast também reduz a latência até o servidor de nomes. Controle de proporção é grosseiro (muda-se anunciando ou retirando); exige capacidade e conectividade saudáveis em cada local.
- **Endereço virtual no L4**: o endereço não pertence a uma interface; é compartilhado por muitas máquinas, e o balanceador de rede encaminha cada pacote ao backend. Encapsulamento permite que balanceador e backend estejam em domínios de difusão diferentes, ao custo de cabeçalhos extras que podem exceder o MTU e causar fragmentação.
- **Hash por conexão e mudança de conjunto**: hash módulo N remapeia quase tudo quando N muda; usar rastreio de conexão como mecanismo principal e hash consistente como reserva sob estresse, de modo que a maioria das conexões existentes sobreviva. Detalhes em [14](./14-hash-consistente-e-distribuicao-de-chaves.md).

## O balanceador como gargalo e ponto de falha

1. **Dimensionar por pico e por perda de nó**: N nós com folga para continuar atendendo com N-1.
2. **Redundância ativa-ativa** entre nós L4 via roteamento de custo igual (cada pacote vai a um nó pelo roteador); nós iguais com a mesma função de hash para que qualquer um encaminhe a conexão ao mesmo backend.
3. **Sem estado compartilhado crítico**: rastreio de conexão local mais hash consistente como reserva; o estado deve poder ser reconstruído.
4. **Cliente inteligente ou proxy lateral** removem o salto central, mas trocam o gargalo por consistência de lógica entre clientes.
5. **Limitar o raio de dano**: balanceadores por serviço ou por partição de clientes; mudanças de configuração em implantação gradual.
6. **Observar**: utilização de CPU e de largura de banda do balanceador, tabela de conexões, erros por backend, desequilíbrio entre backends, latência adicionada pelo salto.

## Modos de falha típicos

| Modo | Mecanismo | Defesa |
|---|---|---|
| Efeito manada | informação de carga defasada leva todos à "melhor" instância; ou instância volta e recebe tráfego integral | escolha entre duas aleatórias, início gradual, evitar atualização sincronizada |
| Instância que falha rápido atrai tráfego | erro imediato mantém contagem ativa e latência baixas | contar erro como carga, ejeção passiva, mesmo comportamento em todos os algoritmos |
| Desequilíbrio estrutural | subconjuntos aleatórios, pesos obsoletos, conexões longas | subconjunto determinístico, pesos dinâmicos, renovar conexões |
| Cascata por concentração | poucas instâncias saudáveis recebem tudo | limiar de pânico, teto de ejeção, rejeição de carga |
| Ejeção em massa | limiar agressivo ou falha correlacionada | teto de fração ejetada, calibração por taxa estatística relativa à média |
| Onda de erros em deploy | remoção sem drenagem, início sem aquecimento | drenagem, estado "saindo", início gradual |
| Vizinho ruidoso | instância lenta por interferência | pesos por utilização, ejeção por taxa |
| Pânico errado | espalhar entre todas quando o serviço falha por inteiro, ou falhar rápido quando poderia degradar | escolher o modo por natureza do serviço |
| Balanceador saturado | CPU, banda ou tabela de conexões esgotadas | dimensionamento com folga N-1, escala horizontal, camadas L4+L7 |
| Mudança global lenta | cache de nomes, TTL ignorado | endereço compartilhado ou decisão aplicativa |

## Checklist

**Ao planejar**

- [ ] A camada (L4/L7) foi escolhida pela necessidade de roteamento por conteúdo, retry e métricas, e pela vida das conexões?
- [ ] As conexões longas/multiplexadas têm estratégia (balanceamento por requisição ou renovação periódica)?
- [ ] O algoritmo foi escolhido pela homogeneidade de custo e de capacidade, e há justificativa para não usar escolha entre duas?
- [ ] Há ejeção passiva além da sonda ativa, com teto de fração ejetada e tempo de ejeção crescente?
- [ ] O comportamento em pânico (espalhar × falhar rápido) foi definido por tipo de serviço?
- [ ] Há início gradual e drenagem com intervalos dimensionados?
- [ ] Subconjuntos (se aplicável) são determinísticos e dimensionados?
- [ ] A política de localidade respeita capacidade e define o transbordo?
- [ ] O próprio balanceador tem redundância, folga N-1 e plano de mudança gradual?

**Ao revisar**

- [ ] Razão entre utilização máxima e média por instância está monitorada?
- [ ] Erros são contados na decisão (sem sumidouro)?
- [ ] Deploys não produzem picos de erro nem de latência?
- [ ] Nenhuma sondagem ou atualização de peso é sincronizada entre balanceadores?
- [ ] Existe afinidade de sessão? Se sim, há justificativa e plano de remoção.
- [ ] Capacidade do balanceador (CPU, banda, conexões) tem margem nos picos?
- [ ] Mudança global é testada quanto ao tempo real de propagação?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma instância a 100% de CPU e outras a 40% com rodízio | trocar por escolha entre duas ou pesos dinâmicos; verificar conexões longas |
| Instância com taxa de erro alta recebe mais tráfego que as outras | contar erros como carga; ejeção passiva |
| Picos de erro 5xx a cada implantação | drenagem e estado "saindo"; início gradual |
| Instância nova cai ao entrar | início gradual com piso pequeno e janela proporcional ao aquecimento |
| Todo o conjunto ejetado e serviço fora do ar | teto de ejeção; limiar de pânico |
| Conexão aberta há horas concentra carga | balanceamento por requisição ou fechamento gracioso periódico |
| Cada cliente conecta a todos os backends e as sondas saturam | subconjuntos determinísticos |
| Subconjuntos aleatórios com desequilíbrio de 50% a 150% | atribuição determinística por rodadas |
| Balanceador único sem redundância | frota ativa-ativa com endereço compartilhado |
| Hash módulo N em balanceador de conexões e queda de conexões ao mudar o conjunto | rastreio de conexão com hash consistente de reserva |
| Mudança de região demora horas | resolução de nomes com cache; usar endereço compartilhado ou decisão aplicativa |
| Afinidade de sessão para "resolver" estado | externalizar estado |
| Tráfego entre zonas dominando custo e latência | preferência por zona local com transbordo por capacidade |
| Limite fixo de 100 requisições por conexão marcando todos como indisponíveis | limite proporcional à duração das requisições; rejeição de carga em outra camada |

## Exemplo agnóstico

Escolha de backend por escolha entre duas aleatórias, com ejeção passiva, início gradual e drenagem:

```
estrutura Backend:
    id
    peso_base               # capacidade normalizada
    ativas = 0              # requisições em andamento (deste balanceador)
    erros_recentes = 0      # decai com o tempo
    erros_consecutivos = 0
    estado                  # NOVO, SAUDAVEL, SAINDO, EJETADO
    entrou_em
    ejetado_ate = 0
    ejecoes_seguidas = 0
    ultimo_decaimento = 0

constantes: JANELA_INICIO = 60s, PISO = 0.10, TETO_EJECAO = 0.50, LIMIAR_PANICO = 0.50, PERIODO_BOM = 5min

funcao peso_efetivo(b, agora):
    se b.estado == NOVO:
        f = max(PISO, (agora - b.entrou_em) / JANELA_INICIO)
        se f >= 1: b.estado = SAUDAVEL
        retorna b.peso_base * min(f, 1)
    retorna b.peso_base

funcao carga(b, agora):
    # erros recentes contam como carga para não criar sumidouro
    # o +1 é a requisição que chega: sem ele, com tudo ocioso o peso (e o início gradual) não teria efeito
    retorna (b.ativas + b.erros_recentes + 1) / peso_efetivo(b, agora)

funcao escolher(conjunto, agora):
    para b em conjunto onde b.estado == EJETADO e agora >= b.ejetado_ate:
        b.estado = NOVO; b.entrou_em = agora; b.erros_consecutivos = 0     # readmite com início gradual
    elegiveis = [b em conjunto onde b.estado em (NOVO, SAUDAVEL)]
    se tamanho(elegiveis) < LIMIAR_PANICO * tamanho(conjunto):
        elegiveis = [b em conjunto onde b.estado != SAINDO]   # modo pânico: ignora saúde
        # (alternativa por serviço: falhar rápido)
    se vazio(elegiveis): falhar("sem backend")
    se tamanho(elegiveis) == 1: escolhido = elegiveis[0]
    senao:
        x, y = sortear_dois_distintos(elegiveis)
        escolhido = x se carga(x, agora) <= carga(y, agora) senao y
    escolhido.ativas += 1            # atômico; antes de enviar
    retorna escolhido

# roda exatamente uma vez por escolha, em qualquer desfecho: sucesso, erro, prazo vencido, cancelamento
funcao ao_concluir(b, resultado, agora):
    b.ativas -= 1
    se resultado == ERRO:                             # inclui prazo vencido e conexão recusada
        b.erros_recentes += 1; b.erros_consecutivos += 1
    senao se resultado == SUCESSO:                    # recusa por ocupado (429) não é nem um nem outro
        b.erros_consecutivos = 0
        se b.ejecoes_seguidas > 0 e agora - b.ultimo_decaimento >= PERIODO_BOM:
            b.ejecoes_seguidas -= 1; b.ultimo_decaimento = agora
    se b.estado nao em (NOVO, SAUDAVEL): retorna      # já ejetado ou saindo: não ejetar de novo
    se b.erros_consecutivos >= N ou (amostra_suficiente(b) e taxa_sucesso(b) < media_conjunto - k*desvio):
        se ejetados(conjunto) + 1 <= TETO_EJECAO * tamanho(conjunto):      # conta só EJETADO ainda no prazo
            b.ejecoes_seguidas += 1
            b.ejetado_ate = agora + BASE_EJECAO * b.ejecoes_seguidas
            b.ultimo_decaimento = b.ejetado_ate
            b.estado = EJETADO

funcao drenar(b):
    b.estado = SAINDO              # não recebe novos; divulga aos clientes
    aguardar ate b.ativas == 0 ou agora > prazo_drenagem
    encerrar(b)
```

Observação: com vários balanceadores independentes, cada um mantém `ativas` apenas das próprias requisições; a escolha entre duas ainda funciona sem coordenação porque a aleatoriedade desfaz a sincronia.

## Referências

**Livros**

- Betsy Beyer et al., *Site Reliability Engineering*, capítulo "Load Balancing in the Datacenter" — https://sre.google/sre-book/load-balancing-datacenter/ — embasa: subconjuntos determinísticos e aleatórios, estado lame duck e drenagem, limites do rodízio e do menos carregado, pesos dinâmicos por utilização reportada, sumidouro por falha rápida.
- Betsy Beyer et al., *Site Reliability Engineering*, capítulo "Load Balancing at the Frontend" — https://sre.google/sre-book/load-balancing-frontend/ — embasa: limites da resolução de nomes, endereço virtual, balanceador de rede, hash consistente com rastreio de conexão, encapsulamento e MTU, endereço compartilhado.
- Michael T. Nygard, *Release It!* (2ª ed.); Brendan Burns, *Designing Distributed Systems* — (não aberto: citado por conhecimento consolidado; capítulos sobre padrões de estabilidade e sobre réplicas e balanceamento) — não são fonte única de nenhuma regra acima.

**Artigos/papers**

- Eisenbud et al., "Maglev: A Fast and Reliable Software Network Load Balancer" (NSDI 2016), página de pesquisa — https://research.google/pubs/maglev-a-fast-and-reliable-software-network-load-balancer/ — embasa: balanceador de rede em software em máquinas comuns, distribuição por roteamento de custo igual, rastreio de conexão e hash consistente (apenas o resumo foi lido).
- Michael Mitzenmacher, "The Power of Two Choices in Randomized Load Balancing" (2001), https://www.eecs.harvard.edu/~michaelm/postscripts/tpds2001.pdf — (não aberto: o PDF foi baixado mas não pôde ser lido; citado por conhecimento consolidado) — embasa: redução da carga máxima de log n / log log n para log log n com duas escolhas; confirmada pelo blog de Brooker abaixo.

**Blogs**

- Marc Brooker, "Two Random Choices" — https://brooker.co.za/blog/2012/01/17/two-random.html — embasa: informação defasada gera efeito manada, simulação mostrando melhor de duas superior ao melhor-de-todos e ao aleatório em faixa ampla de defasagem.

**Sites/guias de referência**

- Documentação do Envoy, "Load balancing: overview" — https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/load_balancing/overview — embasa: balanceamento distribuído, pesos e prioridades por localidade.
- Documentação do Envoy, "Supported load balancers" — https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/load_balancing/load_balancers — embasa: rodízio ponderado, menos requisições com escolha entre duas e viés de requisições ativas, hash em anel, tabela de lookup, aleatório.
- Documentação do Envoy, "Panic threshold" — https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/load_balancing/panic_threshold — embasa: limiar de pânico e opção de falhar rápido.
- Documentação do Envoy, "Outlier detection" — https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/outlier — embasa: ejeção passiva, tempo de ejeção crescente, teto de fração ejetada.
- Documentação do Envoy, "Zone aware routing" — https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/load_balancing/zone_aware — embasa: preferência por zona local limitada por capacidade.
- Documentação do Envoy, "Slow start mode" — https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/load_balancing/slow_start — embasa: início gradual, piso e agressividade.
