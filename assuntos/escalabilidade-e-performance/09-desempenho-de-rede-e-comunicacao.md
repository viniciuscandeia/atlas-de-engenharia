---
assunto: escalabilidade-e-performance
topico: desempenho-de-rede-e-comunicacao
resumo: Como o custo de cada ida e volta, de cada conexão e de cada byte, somado ao fan-out entre componentes, determina a latência e a vazão de um sistema distribuído, e como reduzi-lo.
quando_ler: ao desenhar interfaces entre componentes, ao decidir granularidade de chamadas, lotes, compressão ou formato de payload, ao investigar latência alta com CPU ociosa, ou ao decidir onde implantar componentes que conversam muito.
relacionados: [escalabilidade-e-performance/01-fundamentos-de-desempenho-e-escalabilidade, escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas, escalabilidade-e-performance/07-orcamento-de-latencia, escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria, escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao, escalabilidade-e-performance/13-balanceamento-de-carga, escalabilidade-e-performance/22-cdn, escalabilidade-e-performance/26-antipadroes-e-limites-de-escalabilidade, apis-e-contratos, resiliencia-e-tolerancia-a-falhas, banco-de-dados/11-acesso-a-dados-pela-aplicacao]
---
# Desempenho de rede e de comunicação entre componentes

## Conceitos

**A rede não é gratuita nem instantânea.** Quatro das oito falácias da computação distribuída ("a rede é confiável", "a latência é zero", "a largura de banda é infinita", "o custo de transporte é zero") são a origem da maioria dos problemas de desempenho entre componentes. Uma chamada remota se parece com uma chamada local no código, mas custa de centenas de microssegundos a centenas de milissegundos, falha parcialmente e tem variância alta.

**Componentes da latência de uma troca de mensagens.**

- *Propagação*: distância dividida pela velocidade do sinal. Em fibra, a regra prática é ~200.000 km/s; só depende de distância e meio, e não se reduz com mais banda. Ordens de grandeza de ida e volta (RTT) ideal: ~42 ms entre costa leste e oeste dos EUA, ~56 ms entre Nova York e Londres, ~160 ms entre Nova York e Sydney (na prática 200 a 300 ms).
- *Transmissão*: tamanho do payload dividido pela taxa do enlace. Domina em payloads grandes e links lentos.
- *Processamento*: serialização, desserialização, criptografia, tratamento no destino.
- *Fila*: espera em buffers de rede e em filas do próprio servidor. Buffers grandes demais produzem atraso crescente sob carga (bufferbloat).

**Latência, e não banda, costuma dominar.** Para trocas pequenas e frequentes (a maioria do tráfego entre serviços), o tempo total é aproximadamente `número_de_idas_e_voltas × RTT + bytes / banda + processamento`. Aumentar a banda só reduz o segundo termo. O primeiro termo só cai se houver menos idas e voltas ou se os componentes ficarem mais próximos.

**Custo de estabelecer uma conexão.** Uma conexão de transporte confiável nova custa pelo menos 1 RTT antes de qualquer dado de aplicação (handshake de três vias); com criptografia de transporte sobre ela, somam-se mais 1 a 2 RTTs, conforme a versão do protocolo. Em RTT de 56 ms, são ≥ 56 ms só para abrir a conexão, mesmo com banda infinita.

**Partida lenta e janela de congestionamento.** O remetente limita os dados em trânsito a `min(janela do receptor, janela de congestionamento)`. A janela de congestionamento começa pequena (10 segmentos é o padrão atual) e dobra a cada RTT até o limite ou a perda. Consequência: uma conexão recém-aberta transmite devagar nos primeiros RTTs, e transferências curtas e em rajada ficam limitadas pelo RTT, não pela banda. Medição de referência (RTT 56 ms, 5 Mbps, payload de 64 KB): conexão nova ~264 ms; conexão já aquecida e reutilizada ~96 ms. Após período ocioso, muitas pilhas reduzem a janela de volta ao valor inicial, o que "esfria" conexões persistentes de tráfego em rajadas.

**Produto banda × atraso (BDP).** `BDP = banda × RTT` é o volume máximo de dados em trânsito sem confirmação. Para saturar o enlace, a janela e os buffers precisam ser ≥ BDP. Uma janela de 16 KB com RTT de 100 ms limita a vazão a ~1,3 Mbps, qualquer que seja a banda do enlace. Em enlaces de longa distância e alta banda (replicação entre regiões, transferência em massa), buffers subdimensionados são causa clássica de vazão baixa.

**Reutilização e multiplexação.** Reutilizar uma conexão elimina o handshake e a partida lenta nas requisições seguintes: com N requisições sequenciais, economiza-se (N−1) × RTT de estabelecimento. Em protocolos sem multiplexação, uma conexão atende uma resposta por vez; para paralelismo é preciso abrir várias conexões (custo de memória, CPU e janelas independentes). Em protocolos com multiplexação, várias requisições concorrentes viajam intercaladas em uma única conexão, cada uma em seu fluxo, com controle de fluxo por crédito por fluxo e por conexão.

**Bloqueio de cabeça de fila (head-of-line blocking, HOL).** Ocorre quando um item atrasado impede que itens atrás dele, que já poderiam ser entregues, avancem. Existe em dois níveis:

- *Nível de aplicação*: em uma conexão sem multiplexação, uma resposta lenta atrasa todas as seguintes na mesma conexão (e enviar várias requisições em fila, "pipelining", não resolve, pois as respostas ainda saem em ordem). A multiplexação resolve este nível.
- *Nível de transporte*: o transporte confiável e ordenado entrega bytes em ordem; um segmento perdido atrasa todos os fluxos multiplexados naquela conexão até a retransmissão, e a perda reduz a janela de congestionamento da conexão inteira. Multiplexar muitos fluxos sobre uma única conexão ordenada troca o HOL de aplicação pelo HOL de transporte. Transportes modernos com fluxos independentes (sobre datagramas) entregam cada fluxo sem esperar os demais, e combinam o handshake de transporte com o de criptografia em 1 RTT (e 0 RTT em retomada, sem proteção contra repetição de mensagem, logo só para operações idempotentes).

**Interface tagarela × granular × agregada.** Uma interface *tagarela* (chatty) exige várias idas e voltas para uma operação lógica (ex.: uma chamada por atributo, ou um laço que chama o serviço remoto por item, o padrão "N+1"). O custo é `N × RTT` mais a sobrecarga fixa por chamada (cabeçalhos, autenticação, serialização, fila). Uma interface *agregada* devolve o necessário em uma chamada, ao custo de payloads maiores e de acoplamento ao caso de uso. O desenho correto é um ponto entre os dois, decidido por padrão de uso real: dados acessados juntos viajam juntos; dados raros ficam à parte.

**Lote (batching) e pipelining.** *Agrupar em lote* é enviar vários itens em uma única mensagem/chamada, amortizando o custo fixo por mensagem. Aumenta a vazão e reduz o custo por item, mas, se o lote é formado por espera (acumular até N itens ou T milissegundos), adiciona latência individual de até T. *Pipelining* é enviar a próxima requisição sem esperar a resposta da anterior; reduz o tempo ocioso do enlace, mas as respostas voltam em ordem e herdam HOL.

**Paralelização de chamadas independentes.** Se as chamadas não dependem uma da outra, emiti-las em paralelo faz a latência ser `max(latências)` em vez de `soma(latências)`. O custo: mais carga instantânea no destino, e a latência do conjunto passa a ser a do mais lento (ver fan-out).

**Fan-out e amplificação de carga.** Fan-out é uma requisição de entrada gerar N requisições internas. Efeitos:

- *Amplificação de carga*: 1 requisição externa vira N internas, e as dependências sofrem N vezes a taxa de entrada (e, com camadas encadeadas, N × M).
- *Amplificação da cauda*: se cada chamada tem probabilidade `p` de ser lenta, a probabilidade de uma requisição que espera N chamadas ser lenta é `1 − (1 − p)^N`. Com p = 1% e N = 100, 63% das requisições ficam lentas (resultado do artigo "The Tail at Scale"). Mesmo com p = 0,01% e N = 2.000, quase 1 em 5 ficam lentas. Com N = 1, a cauda aparece 1% das vezes; com N = 10, cerca de 10%.
- *Cadeias seriais*: a latência é a soma, e a variância das somas cresce; cada salto acrescenta RTT, fila e cauda.

**Payload, formato e compressão.**

- Tamanho de payload entra em dois termos: transmissão (bytes/banda) e partida lenta (mais bytes = mais RTTs de janela em conexões novas ou frias). Cabeçalhos textuais repetidos podem dominar: em um exemplo de HTTP/1.x, 352 bytes de cabeçalho para 15 bytes de corpo (~96% de sobrecarga); cabeçalhos típicos têm 500 a 800 bytes sem contar credenciais e cookies. Compressão de cabeçalhos com tabela de estado compartilhada por conexão elimina boa parte disso, ao custo de estado por conexão.
- *Compressão de corpo*: algoritmos de uso geral reduzem texto estruturado (HTML, CSS, script, dados textuais) em 60 a 80%; não ajudam em dados já comprimidos (imagem, áudio, vídeo, arquivos compactados), e comprimir duas vezes pode aumentar o tamanho. Custa CPU na compressão (proporcional ao nível) e, em menor grau, na descompressão, além de latência de buffer se for preciso comprimir antes de enviar. Compensa quando `tempo_de_transmissão_economizado > tempo_de_CPU_gasto` (links lentos, longa distância, payload grande e compressível); não compensa em LAN rápida com payloads pequenos ou já densos.
- *Formato binário com esquema* × *textual autodescritivo*: o binário é menor e mais rápido de analisar e serializar; o textual é legível, depurável e dispensa esquema compartilhado. O binário exige esquema versionado para ser interpretado e regras de evolução (nunca reutilizar identificador de campo removido); formatos binários de mensagem assumem mensagem pequena a média (cabendo em memória), e não substituem compressão em dados grandes. Antes de trocar de formato, medir: em muitos sistemas o custo dominante é o RTT, não a serialização.

**Streaming de respostas.** Em vez de montar uma resposta inteira na memória do servidor e só então enviá-la, enviar em partes à medida que ficam prontas. Reduz o tempo até o primeiro byte, o pico de memória e o efeito de respostas grandes sobre a cauda. Exige que o cliente processe de forma incremental e que haja um protocolo de término e de erro no meio do fluxo.

**Proximidade.** O RTT entre dois componentes é um piso físico. Componentes que se chamam muitas vezes por operação devem ficar na mesma zona (ou mesmo no mesmo host/processo); cada fronteira de zona ou região multiplica o custo de cada ida e volta (frações de milissegundo dentro de uma zona, poucos ms entre zonas da mesma região, dezenas a centenas de ms entre regiões).

## Regras

1. **DEVE** contar e orçar as idas e voltas sequenciais de cada operação crítica (o "caminho crítico de rede") e multiplicar pelo RTT do enlace real entre os componentes. Porque: `N × RTT` costuma explicar a latência observada com CPU ociosa; ver [orçamento de latência](./07-orcamento-de-latencia.md).
2. **DEVE** reutilizar conexões persistentes entre componentes que conversam repetidamente, por meio de um conjunto limitado de conexões mantidas abertas, e nunca abrir uma conexão por requisição. Porque: cada abertura custa ≥ 1 RTT (mais o de criptografia) e recomeça a partida lenta.
3. **DEVE** configurar o tempo de ociosidade de conexões persistentes de forma coerente em toda a cadeia (cliente < balanceador/proxy < servidor), e tratar com repetição segura as requisições idempotentes que falham por conexão fechada pelo outro lado. Porque: fechamento assimétrico gera erros intermitentes em conexões "mortas" reutilizadas.
4. **DEVE** preferir um transporte com multiplexação a abrir muitas conexões paralelas para o mesmo destino, e remover contornos do modelo antigo (concatenação excessiva, múltiplos nomes de host para o mesmo serviço). Porque: uma conexão bem aquecida com fluxos independentes tem menos custo de handshake, memória e competição entre janelas.
5. **DEVE** eliminar laços que chamam um serviço remoto (ou o banco) uma vez por item (N+1): substituir por uma chamada em lote, por uma consulta com junção ou por uma leitura por conjunto de identificadores. Porque: o custo cresce linearmente com N × RTT e a carga no destino com N.
6. **DEVE** emitir em paralelo as chamadas independentes de uma mesma operação, com limite de concorrência e prazo (deadline) por chamada. Porque: a latência vira `max` em vez de `soma`; sem limite, o paralelismo vira rajada no destino.
7. **DEVE** limitar o fan-out por requisição (teto de N chamadas internas, paginação interna, limite de itens por lote) e documentá-lo como parte do contrato interno. Porque: o fan-out ilimitado amplifica carga e cauda sem proteção natural.
8. **DEVE** propagar um prazo total (deadline) pela cadeia de chamadas e cancelar o trabalho restante quando o chamador desiste. Porque: sem cancelamento, os componentes continuam gastando recursos em respostas que ninguém espera, amplificando a carga durante a degradação.
9. **DEVE** definir limite de tamanho de payload e de itens por lote em entrada e saída, e rejeitar acima dele. Porque: payloads sem teto causam picos de memória, respostas lentas e bloqueio de conexão.
10. **DEVERIA** projetar interfaces internas em torno do caso de uso (agregadas, com seleção de campos opcional), preservando interfaces granulares para usos raros; evitar tanto a interface de uma chamada por atributo quanto a resposta "tudo para todos". Porque: reduz idas e voltas sem pagar bytes que ninguém usa. Contrato e versionamento: ver [APIs e contratos](../apis-e-contratos/).
11. **DEVERIA** agrupar escritas e leituras pequenas em lotes com dois limites simultâneos, tamanho máximo e tempo máximo de espera, e escolher o tempo máximo a partir do orçamento de latência do chamador. Porque: o lote por tamanho puro pode esperar indefinidamente em baixa carga; o lote por tempo puro pode ser pequeno demais em alta carga.
12. **DEVERIA** definir, por lote, semântica de falha parcial (resultado por item, não "tudo ou nada" opaco), idempotência por item e limite de tamanho. Porque: sem isso, uma repetição do lote inteiro duplica efeitos e uma falha em um item invalida os demais.
13. **DEVERIA** comprimir respostas textuais acima de um limiar de tamanho (da ordem de centenas de bytes a poucos KB), com nível de compressão moderado em tempo real e nível alto pré-computado para conteúdo estático, e nunca comprimir conteúdo já comprimido. Porque: abaixo do limiar o ganho é nulo; acima, reduz 60 a 80% com custo de CPU controlável.
14. **DEVERIA** medir antes de comprimir ou trocar de formato: tempo de CPU por requisição, bytes antes/depois e RTT efetivo do enlace. Porque: o ganho depende de ser o enlace ou a CPU o gargalo.
15. **DEVERIA** usar formato binário com esquema versionado entre serviços internos de alto volume, e manter formato textual nas bordas públicas e em tráfego de baixo volume. Porque: o ganho de serialização compensa o custo de esquema só quando o volume é grande; depuração em texto é valiosa.
16. **DEVERIA** usar streaming para respostas grandes ou geradas incrementalmente, em vez de montar tudo em memória. Porque: reduz o tempo até o primeiro byte e a memória por requisição.
17. **DEVERIA** colocar na mesma zona (ou mesmo processo) componentes que trocam muitas mensagens por operação, e aceitar chamadas entre regiões apenas fora do caminho crítico ou com agregação. Porque: o RTT é um piso físico; ver [CDN](./22-cdn.md) para aproximar conteúdo do usuário.
18. **DEVERIA** dimensionar buffers de envio e recepção ao produto banda × atraso em enlaces de alta banda e longa distância (replicação, transferência em massa). Porque: janela menor que o BDP limita a vazão independentemente da banda.
19. **DEVERIA** limitar retentativas (orçamento de retentativas, recuo exponencial com jitter) e considerá-las parte do fan-out. Porque: timeouts mais retentativas aumentam a taxa de chegada justamente quando a latência sobe, gerando colapso; ver [resiliência](../resiliencia-e-tolerancia-a-falhas/).
20. **DEVERIA** considerar requisições de segurança ("hedged") apenas para leituras idempotentes de cauda crítica: reenviar a uma segunda réplica após esperar o percentil 95 da latência esperada, cancelar a que sobrar, e marcar a segunda como menor prioridade. Porque: reduz a cauda drasticamente com ~2 a 5% de carga adicional; sem a espera, dobra a carga.
21. **EVITAR** transmitir pela rede objetos como se fossem locais (acesso a atributo a atributo, grafos de objetos remotos). Porque: cada acesso vira uma ida e volta.
22. **EVITAR** esperar o lote encher quando o chamador está bloqueado em uma resposta síncrona de latência curta. Porque: o ganho de vazão não compensa a latência adicionada.
23. **EVITAR** uma conexão única, multiplexada e ordenada como único canal para tráfego de natureza muito distinta (mensagens pequenas sensíveis à latência junto com transferências grandes) quando há perda de pacotes relevante. Porque: o HOL de transporte afeta todos os fluxos; usar conexões separadas por classe de tráfego ou transporte com fluxos independentes.
24. **EVITAR** ativar 0-RTT, "dados no primeiro pacote" ou equivalente em operações não idempotentes. Porque: essas mensagens iniciais podem ser reapresentadas por um atacante ou pela rede.
25. **EVITAR** compressão de dados que misturam segredos e conteúdo controlado por atacante no mesmo fluxo comprimido. Porque: o tamanho resultante vaza informação sobre o segredo; por isso mecanismos modernos de compressão de cabeçalhos evitam esse risco.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Uma operação exige várias chamadas sequenciais ao mesmo componente | Colapsar em uma chamada agregada ou em lote | Se as chamadas dependem do resultado anterior, mover o consumidor para perto do destino ou mover a lógica para o destino |
| Chamadas são independentes | Emitir em paralelo com teto de concorrência e deadline | Manter sequencial só se o destino não aguenta a rajada |
| Chamadas ao mesmo destino, mesmo tipo, de várias requisições concorrentes | Agrupar de forma transparente em um lote por janela curta (ms) e distribuir o resultado | Chamada individual se a janela estoura o orçamento de latência |
| Lote definido por tamanho e tempo; baixa carga e latência crítica | Reduzir o tempo máximo de espera (ou lote de 1) | Aumentar o tamanho do lote quando a prioridade é vazão (ex.: processamento em segundo plano) |
| Cliente precisa só de parte do recurso | Seleção de campos ou recurso resumido | Resposta completa se quase todos os clientes usam quase tudo |
| Payload textual, compressível, > poucos KB, link com RTT ou banda limitantes | Comprimir | Não comprimir se for pequeno, já comprimido, ou a CPU for o gargalo e a LAN rápida |
| Conteúdo estático ou semiestático | Pré-comprimir no nível máximo e servir | Compressão em tempo real, nível médio, para respostas dinâmicas |
| Serviço interno de alto volume com CPU gasta em serialização (medido no perfil) | Formato binário com esquema | Manter formato textual se o custo dominante é RTT ou o volume é baixo |
| Muitas conexões novas por segundo, handshake no perfil | Pool/keep-alive; terminar a criptografia perto do cliente; retomada de sessão | Reduzir a rotatividade de conexões no cliente antes de otimizar o servidor |
| Perda de pacotes relevante e muitos fluxos concorrentes na mesma conexão | Transporte com fluxos independentes ou mais de uma conexão | Uma conexão multiplexada basta em redes de baixa perda (datacenter) |
| Resposta grande ou gerada incrementalmente | Streaming | Resposta completa, se pequena e se o cliente precisa dela inteira para agir |
| Cauda alta com fan-out grande em leitura idempotente | Requisição de segurança (hedged) após o p95; limitar fan-out; aceitar resposta parcial ("bom o suficiente") quando o produto permite | Não usar em escritas não idempotentes nem com destino já saturado |
| Fan-out amplia pedidos em ordens de grandeza | Teto por requisição, requisição "canário" a 1 ou 2 destinos antes de enviar a milhares, prioridade menor para tráfego interno derivado | Revisar o desenho para reduzir o N (índice, pré-agregação, cache; ver [redução de trabalho](./10-reducao-de-trabalho-no-caminho-da-requisicao.md)) |
| Componentes trocam > ~5 a 10 mensagens por operação | Co-localizar (mesma zona, mesmo processo) | Aceitar a distância só se a operação for assíncrona |
| Enlace de longa distância e alta banda com vazão baixa | Verificar janela/buffer ≥ BDP; verificar perda | Várias conexões paralelas para transferência em massa, se não for possível ajustar a janela |

> Nota (posição minoritária): parte da literatura de arquitetura de serviços defende granularidade fina e comunicação frequente entre serviços por razões de coesão e autonomia, tratando a latência como custo aceitável. A posição dominante em desempenho é que o número de idas e voltas no caminho crítico é a variável mais cara; reconcilie com a agregação na borda (composição de respostas) e com a co-localização, em vez de abrir mão da separação de responsabilidades.

> Nota (posição minoritária): o pipelining de requisições em protocolos sem multiplexação é considerado, na prática, falho em ambientes de uso geral (intermediários defeituosos, HOL, complexidade), mas pode dar ganho relevante em canais controlados fora do navegador; avalie caso a caso e meça.

## Checklist

**Ao planejar**

- [ ] Mapear, para cada operação crítica, o grafo de chamadas: quantas são sequenciais, quantas paralelas, qual o N de fan-out.
- [ ] Obter o RTT real entre cada par de componentes (mesma zona, entre zonas, entre regiões) e calcular `idas_e_voltas × RTT` no orçamento de latência.
- [ ] Decidir a localização dos componentes pela intensidade de conversa, não só por organização de equipes.
- [ ] Definir granularidade das interfaces a partir dos padrões de acesso (dados lidos juntos viajam juntos) e prever seleção de campos ou recursos resumidos.
- [ ] Definir teto de fan-out, teto de itens por lote, teto de tamanho de payload e deadline propagado.
- [ ] Escolher transporte e política de conexões (persistentes, limite do pool, ociosidade coerente na cadeia, multiplexação).
- [ ] Definir política de compressão (limiar, níveis, tipos excluídos) e de formato (textual na borda, binário interno só se medido).
- [ ] Definir semântica de lote (falha parcial, idempotência por item) e de retentativa (orçamento, jitter).
- [ ] Prever amplificação: taxa de entrada × fan-out × retentativas = carga nas dependências; compare com a capacidade (ver [capacity planning](./24-capacity-planning.md)).

**Ao revisar**

- [ ] Não existem laços com chamada remota por item (N+1), inclusive escondidos em camadas de acesso a dados ou em bibliotecas cliente.
- [ ] Chamadas independentes estão em paralelo, com limite de concorrência e deadline.
- [ ] Conexões são reutilizadas; nenhuma abertura por requisição; ociosidade e fechamento tratados.
- [ ] Respostas textuais grandes estão comprimidas; nada é comprimido duas vezes; o conteúdo estático é pré-comprimido.
- [ ] O tamanho dos payloads e dos lotes tem teto; respostas grandes usam streaming ou paginação.
- [ ] Retentativas somam-se ao fan-out e têm orçamento; não há retentativa em todas as camadas simultaneamente.
- [ ] Nenhuma operação não idempotente usa envio antecipado de dados (0-RTT) ou "hedging".
- [ ] Os percentis altos (não só a média) foram medidos sob fan-out real; ver [latência e cauda](./02-latencia-percentis-e-cauda.md).
- [ ] Quantidade de idas e voltas por operação é observável (traço distribuído com contagem de chamadas por requisição); ver [observabilidade](../observabilidade-e-operacao/).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Latência alta com CPU e banda baixas em todos os componentes | Contar idas e voltas sequenciais; colapsar, paralelizar ou co-localizar |
| Um endpoint dispara dezenas de consultas/chamadas por requisição (N+1), crescente com o tamanho da resposta | Consulta por conjunto, junção, ou chamada em lote; pré-carregar relacionamentos |
| Interface com uma chamada por atributo, clientes fazem 3 a 10 chamadas para montar um objeto | Recurso agregado com seleção de campos; dados raros em chamada separada |
| Resposta "tudo para todos" muito grande, maior parte ignorada pelo cliente | Seleção de campos, recurso resumido, paginação; separar dados quentes de frios |
| Cada requisição abre uma conexão nova; picos de handshake no perfil; muitos sockets em fechamento | Pool/keep-alive, limite de conexões, retomada de sessão |
| Erros intermitentes de "conexão reiniciada" em conexões reutilizadas | Ociosidade do cliente menor que a do servidor/proxy; repetição segura de requisições idempotentes |
| Muitos nomes de host/conexões paralelas para o mesmo serviço em transporte multiplexado | Uma conexão por destino, remover o particionamento de hosts |
| Uma chamada lenta (cauda) trava a operação inteira com fan-out; p99 muito maior que p50 | Deadline por chamada, requisição de segurança em leitura idempotente, resposta parcial, canário |
| Fan-out de 1 para milhares sem teto; uma consulta ruim derruba dezenas de destinos | Teto por requisição, canário em 1 ou 2 destinos, prioridade menor para derivadas |
| Retentativas em todas as camadas multiplicam a carga durante degradação (tempestade de retentativas) | Retentativa só em uma camada, orçamento por cliente, recuo com jitter, deadline propagado |
| Lote que só dispara ao encher; latência alta em baixa carga | Limite duplo de tamanho e tempo; tempo derivado do orçamento |
| Lote de tudo ou nada; repetição do lote duplica efeitos | Resultado por item e idempotência por item |
| Compressão ligada a tudo; CPU alta e tamanho igual ou maior | Excluir formatos já comprimidos, limiar mínimo, nível moderado, pré-compressão do estático |
| Troca para formato binário sem medir; ganho nulo porque o gargalo era o RTT | Perfil: se o tempo está em espera de rede, atacar idas e voltas, não o formato |
| Transferência entre regiões com vazão muito abaixo da banda | Verificar janela e buffers contra o BDP; conexões paralelas; verificar perda |
| Componentes que se chamam centenas de vezes por operação implantados em regiões ou zonas diferentes | Co-localizar, replicar os dados lidos, ou tornar assíncrono |
| Respostas montadas inteiras em memória antes de enviar; pico de memória e primeiro byte tardio | Streaming com envio incremental |
| Balanceamento por conexão com conexões persistentes longas: carga desigual entre instâncias após reconexões | Balanceamento por requisição/fluxo e reciclagem periódica de conexões; ver [balanceamento de carga](./13-balanceamento-de-carga.md) |
| Aceitar a falácia "é só chamar a função" ao extrair um serviço | Tratar toda fronteira de rede como custo de RTT, falha parcial e variância; reavaliar a fronteira |

## Exemplo agnóstico

Operação: "montar a página de pedidos de um cliente", em um serviço que depende de três outros (cadastro, preços, estoque). RTT entre serviços na mesma zona: 1 ms; entre regiões: 80 ms. Serviço de preços: p50 = 5 ms, p99 = 200 ms.

**Versão tagarela (ruim)**
```
pedidos = pedidos.listar(cliente)                     # 1 chamada
para cada pedido em pedidos:                          # N = 40
    cliente_info = cadastro.obter(pedido.cliente)     # N chamadas
    para cada item em pedido.itens:                   # M = 5 por pedido
        preco  = precos.obter(item.sku)               # N*M = 200 chamadas
        saldo  = estoque.obter(item.sku)              # N*M = 200 chamadas
# 1 + 40 + 200 + 200 = 441 chamadas sequenciais
# na mesma zona: 441 x 1 ms = ~441 ms só de RTT, mais fila e processamento
# com o serviço de preços em outra região: 200 x 80 ms = 16 s
```

**Versão agregada, paralela e limitada (boa)**
```
pedidos = pedidos.listar(cliente, limite = 40)                         # 1 ida e volta
skus    = unico(flatten(pedido.itens.sku para cada pedido))            # ex.: 120 SKUs
ids_cli = unico(pedidos.cliente)

# três chamadas em lote, independentes, em paralelo, com deadline de 150 ms
[cadastros, precos, estoques] = em_paralelo(
    cadastro.obter_varios(ids_cli),                                   # lote <= 100 itens
    precos.obter_varios(skus),                                         # lote <= 200 itens
    estoque.obter_varios(skus),                                        # lote <= 200 itens
    deadline = 150ms, concorrencia_maxima = 3)

montar_resposta(pedidos, cadastros, precos, estoques)
# 2 idas e voltas sequenciais (listar, depois o conjunto paralelo)
# latência de rede ~ 1 + max(latencias das 3 chamadas) ms, nao a soma de 441
```

**Controle de cauda e de amplificação**
```
funcao obter_varios_com_seguranca(destino, ids):
    tentativa1 = enviar(destino.replica_A, ids)
    se nao responde_em(tentativa1, p95_esperado(destino)):        # ex.: 20 ms
        tentativa2 = enviar(destino.replica_B, ids, prioridade = baixa)
    resultado = primeira_resposta(tentativa1, tentativa2)
    cancelar(a_outra)
    retornar resultado

# carga adicional esperada: ~5% (só as requisicoes além do p95 sao duplicadas)
# aplica-se apenas a leitura idempotente; teto de fan-out por requisicao: 3 destinos,
# lote <= 200 itens, orcamento de retentativa: 10% das requisicoes do cliente.
```

**Regra de lote com limite duplo**
```
buffer = []
ao_chegar(item): buffer.adicionar(item); se tamanho(buffer) >= 100: despachar()
a_cada 5 ms: se buffer nao vazio: despachar()        # latencia adicional <= 5 ms
despachar(): enviar_lote(buffer); registrar_tamanho_do_lote(buffer); buffer = []
```

**Estimativa de cauda com fan-out**
```
p_lenta_por_chamada = 1%                  # p99 de uma chamada é "lento"
N = 3  : 1 - 0,99^3   = ~3%   das operações veem uma chamada lenta
N = 100: 1 - 0,99^100 = ~63%  das operações veem uma chamada lenta
# conclusão: com fan-out grande, o p99 de cada destino vira a mediana da operação
```

## Referências

**Livros**

- Ilya Grigorik, *High Performance Browser Networking*, caps. "Primer on Latency and Bandwidth", "Building Blocks of TCP", "HTTP/1.X", "HTTP/2", "Optimizing Application Delivery" (livro publicado abertamente online pelo autor) — https://hpbn.co/ — embasa: componentes de latência, custo do handshake, partida lenta e janela inicial, BDP, HOL em TCP e em HTTP/1.x e HTTP/2, reutilização de conexões, pipelining, compressão e sobrecarga de cabeçalhos.
- Ilya Grigorik, *High Performance Browser Networking*, cap. "Building Blocks of TCP" — https://hpbn.co/building-blocks-of-tcp/ — embasa: 1 RTT por conexão nova, IW10, exemplo de 264 ms (nova) × 96 ms (reutilizada), janela × BDP, reinício de partida lenta após ociosidade.
- Ilya Grigorik, *High Performance Browser Networking*, cap. "HTTP/1.X" — https://hpbn.co/http1x/ — embasa: economia de (N−1) × RTT com keep-alive, limite de seis conexões por origem, custos do sharding de hosts, concatenação e sobrecarga de cabeçalhos (352 bytes para 15 de corpo).
- Ilya Grigorik, *High Performance Browser Networking*, cap. "HTTP/2" — https://hpbn.co/http2/ — embasa: multiplexação em uma conexão por origem, HOL persistente no nível de transporte, compressão de cabeçalhos com estado.
- Ilya Grigorik, *High Performance Browser Networking*, cap. "Primer on Latency and Bandwidth" — https://hpbn.co/primer-on-latency-and-bandwidth/ — embasa: propagação, transmissão, processamento e fila; RTT de referência (NY–Londres ~56 ms, NY–Sydney ~160 ms ideal); latência × banda; última milha.
- Ilya Grigorik, *High Performance Browser Networking*, cap. "Optimizing Application Delivery" — https://hpbn.co/optimizing-application-delivery/ — embasa: compressão de 60 a 80% em texto, reutilização de conexões, redução de requisições, custo de cookies/cabeçalhos.

**Artigos/papers**

- Jeffrey Dean e Luiz André Barroso, "The Tail at Scale", *Communications of the ACM* 56(2), 2013 (PDF aberto: https://www.barroso.org/publications/TheTailAtScale.pdf; página: https://research.google/pubs/the-tail-at-scale/) — embasa: amplificação da cauda por fan-out (63% com 100 servidores), requisições de segurança após o p95 (~5% de carga extra; exemplo de 1,8 s para 74 ms com 2% de requisições adicionais), requisições amarradas, partições pequenas, requisições canário, resposta "boa o suficiente".
- M. Thomson e C. Benfield (eds.), RFC 9113 — HTTP/2 — https://www.rfc-editor.org/rfc/rfc9113.html — embasa: fluxos multiplexados em uma conexão, controle de fluxo por crédito (janela inicial de 65.535 octetos), compressão de cabeçalhos com estado por conexão, limite de fluxos concorrentes (recomendação ≥ 100), declaração de que o HOL de TCP não é resolvido.
- J. Iyengar e M. Thomson (eds.), RFC 9000 — QUIC — https://www.rfc-editor.org/rfc/rfc9000.html — embasa: fluxos independentes sobre datagramas sem HOL entre fluxos, handshake combinado de transporte e criptografia (1 RTT, 0 RTT sem proteção contra repetição), controle de fluxo por fluxo e por conexão, migração de conexão.
- Peter Deutsch et al., "The Eight Fallacies of Distributed Computing" (resumo e origem em https://en.wikipedia.org/wiki/Fallacies_of_distributed_computing) — embasa: falácias de latência zero, banda infinita e custo de transporte zero, e sua origem.

**Blogs**

- Marc Brooker, post sobre latência de cauda em chamadas paralelas e seriais — https://brooker.co.za/blog/2021/04/19/latency.html — embasa: cauda em chamadas paralelas (1% com 1 chamada, ~10% com 10) e em cadeias seriais de microsserviços.
- Marc Brooker, post sobre média, percentis e lei de Little — https://brooker.co.za/blog/2017/12/28/mean.html — embasa: relação entre latência média, vazão e lei de Little; retentativas por timeout aumentam a taxa de chegada quando a latência sobe.
- Cloudflare, "The Road to QUIC" — https://blog.cloudflare.com/the-road-to-quic/ — embasa: HOL de HTTP/2 sobre TCP, fluxos independentes, handshake de 1 RTT, menos rampa de janela, desafios de NAT, balanceamento e offload.

**Sites/guias de referência**

- MDN Web Docs, "Connection management in HTTP/1.x" — https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Connection_management_in_HTTP_1.x — embasa: conexões curtas × persistentes, pipelining e por que não foi adotado, sharding obsoleto, limite de seis conexões por domínio.
- MDN Web Docs, "Compression in HTTP" — https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Compression — embasa: compressão ponta a ponta × salto a salto, negociação de algoritmo, não comprimir conteúdo já comprimido, redução de até ~70% em alguns documentos.
- Microsoft Learn (Azure Architecture Center), "Chatty I/O antipattern" — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/chatty-io/ — embasa: interface tagarela e N+1, correção por agregação e lote, trade-off de respostas maiores, sintomas e diagnóstico (caso de 45 consultas por operação; vazão de 410 para 3.970 requisições por minuto após agregação).
- Protocol Buffers, "Overview" — https://protobuf.dev/overview/ — embasa: formato binário com esquema (menor e mais rápido que o textual), limitações (mensagem inteira em memória, não autodescritivo, sem compressão), regras de evolução de campos.
