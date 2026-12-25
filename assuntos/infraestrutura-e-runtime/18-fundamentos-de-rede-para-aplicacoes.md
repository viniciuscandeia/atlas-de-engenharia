---
assunto: infraestrutura-e-runtime
topico: fundamentos-de-rede-para-aplicacoes
resumo: "O mínimo de rede que o projetista de aplicações precisa dominar: camadas, endereçamento, NAT, ciclo de vida da conexão, tempo ocioso, esgotamento de portas, MTU, rede de sobreposição e método de diagnóstico."
quando_ler: "ao desenhar a comunicação entre processos, ao investigar erros intermitentes de conexão (reset, timeout) ou ao dimensionar saída de tráfego por NAT e pools de conexão"
relacionados: [infraestrutura-e-runtime/06-orquestracao-de-conteineres, infraestrutura-e-runtime/11-desligamento-gracioso, infraestrutura-e-runtime/19-dns, infraestrutura-e-runtime/20-tls-e-gestao-de-certificados, infraestrutura-e-runtime/21-proxies-e-proxy-reverso, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, infraestrutura-e-runtime/26-segmentacao-de-rede, infraestrutura-e-runtime/27-conectividade-privada-e-trafego-de-saida, escalabilidade-e-performance/, resiliencia-e-tolerancia-a-falhas/, apis-e-contratos/, custo-e-eficiencia/]
---
# Fundamentos de rede para quem constrói aplicações

## Conceitos

**Pilha em camadas.** A comunicação é dividida em camadas que escondem detalhes da inferior. Para quem constrói aplicações importam quatro: enlace (quadros entre vizinhos diretos), rede (pacotes endereçados, roteados salto a salto, sem garantia de entrega), transporte (fluxos entre processos, com ou sem garantias) e aplicação (semântica: requisição, resposta, mensagem).

**Camada de transporte versus camada de aplicação, na prática.**

- Transporte (L4) enxerga a tupla: protocolo, endereço e porta de origem, endereço e porta de destino. Não enxerga o conteúdo. Um intermediário em L4 encaminha ou traduz fluxos de bytes e decide por conexão. Todas as requisições de uma conexão vão ao mesmo destino.
- Aplicação (L7) enxerga o protocolo da aplicação: caminho, cabeçalhos, método, identidade. Um intermediário em L7 termina a conexão do cliente, interpreta mensagens e abre outra conexão ao destino. Pode rotear, repetir, limitar e observar por requisição, ao custo de mais processamento e de ser um ponto de terminação (a conexão do cliente e a do destino são independentes, com tempos ociosos e ciclos de vida distintos).
- Consequência: o que o cliente chama de "uma chamada" não é uma conexão. Uma conexão pode carregar muitas chamadas, e uma chamada pode atravessar várias conexões encadeadas.

**Argumento fim a fim.** Garantias completas (entrega, integridade, idempotência) só podem ser verificadas nas pontas. A rede melhora a probabilidade de sucesso, mas não substitui confirmação, deduplicação e verificação na aplicação.

**Endereçamento e sub-redes.** Um endereço identifica uma interface. Um prefixo (endereço mais comprimento de máscara) define uma sub-rede: o conjunto de endereços alcançáveis sem passar por roteador. Cada host decide, pela tabela de rotas, se o destino é local (entrega direta) ou remoto (envia ao roteador padrão). Roteadores escolhem o próximo salto pelo prefixo mais específico que casa. Faixas privadas não são roteáveis na internet pública. Sobreposição de prefixos entre redes que precisam se comunicar impede o roteamento correto.

**Tradução de endereços (NAT).** Um dispositivo reescreve endereços (e portas) de pacotes ao cruzar uma fronteira. No caso de saída comum, muitos hosts privados compartilham poucos endereços públicos: cada conexão de saída recebe um par (endereço público, porta de origem) e o dispositivo guarda uma entrada de estado numa tabela para devolver as respostas. Pontos que decorrem disso:

- A tabela tem tamanho finito e as entradas têm temporizador de inatividade.
- O espaço de portas por (endereço público, destino) é finito (16 bits, na prática dezenas de milhares utilizáveis).
- O NAT é um intermediário com estado: uma conexão ociosa por mais que o temporizador deixa de existir para ele, sem aviso às pontas.

**Ciclo de vida de uma conexão de transporte confiável.**

1. Abertura: três mensagens (SYN, SYN+ACK, ACK). Custa um RTT inteiro antes de qualquer dado da aplicação. Com criptografia de transporte, soma-se mais ida e volta (ver [TLS](./20-tls-e-gestao-de-certificados.md)).
2. Transferência: janela de recepção (controle de fluxo, o receptor limita o emissor) e janela de congestionamento (o emissor limita-se pela rede). A janela de congestionamento começa pequena e dobra por RTT (partida lenta). Conexão nova é lenta nos primeiros RTTs mesmo com banda sobrando.
3. Fechamento ordenado: cada lado envia FIN. Quem fecha primeiro (fechamento ativo) fica em estado de espera final por 2×MSL (4 minutos na especificação), retendo a tupla para impedir que segmentos atrasados contaminem uma nova conexão com a mesma tupla.
4. Fechamento abortivo: segmento de reset (RST) descarta o estado imediatamente. Chega à aplicação como "conexão reiniciada pelo par" ou erro de escrita em conexão quebrada.

**Conexões persistentes.** Reutilizar a conexão elimina o custo de abertura, a partida lenta e o consumo de portas e de entradas de NAT por requisição. É a otimização individual de maior efeito sobre latência e sobre capacidade de saída. Custo: a conexão passa a ter vida longa e fica exposta a temporizadores de intermediários e a reinícios do outro lado.

**Tempo ocioso e sondas de manutenção.** Todo dispositivo com estado no caminho (NAT, firewall com estado, balanceador, proxy) descarta o estado de uma conexão sem tráfego após um limite próprio. Quando a ponta volta a enviar, o dispositivo não reconhece o fluxo e responde com reset ou simplesmente descarta (a ponta só percebe após retransmissões esgotadas). Sondas de manutenção (keepalive de transporte, ou ping de aplicação) geram tráfego mínimo para renovar esses temporizadores e detectar pares mortos. A especificação do TCP trata a sonda como opcional, desligada por padrão, ativável por conexão, com intervalo padrão não inferior a duas horas. Esse padrão é muito maior que os limites de intermediários de nuvem, então o padrão não protege nada.

**Esgotamento de portas efêmeras.** Cada conexão de saída ocupa uma porta de origem local, sorteada de uma faixa efêmera. A tupla (origem, porta, destino, porta) precisa ser única. Para um mesmo destino fixo, o número de conexões simultâneas e recém-fechadas é limitado pelo tamanho da faixa. Conexões fechadas ativamente ficam retidas no estado de espera final, e portas não voltam ao uso imediatamente. Padrão de falha: muitas conexões curtas para o mesmo destino, ou laços de retentativa imediata, esgotam a faixa e novas conexões falham com erro de endereço em uso ou ficam sem resposta ao SYN.

**Esgotamento de portas/entradas no NAT.** O mesmo fenômeno ocorre no dispositivo: é por (endereço público, destino) que o espaço de portas é limitado, não pelo total. Pode ocorrer com baixa utilização geral, se todo o tráfego vai a um destino único. Sintomas: timeouts de abertura sob pico, SYN sem resposta, métrica de falha de alocação de portas do dispositivo diferente de zero.

**Tamanho máximo de unidade de transmissão (MTU, MSS e descoberta do caminho).** MTU é o maior pacote que um enlace carrega. MSS é o maior segmento de dados que o transporte envia, anunciado na abertura (MSS ≈ MTU − cabeçalhos IP e transporte). Se um pacote maior que a MTU de algum salto chega, ou ele é fragmentado, ou é descartado com aviso ICMP "fragmentação necessária" ao emissor (descoberta de MTU do caminho). Quando firewalls descartam esse ICMP, ocorre o "buraco negro de MTU": a abertura e mensagens pequenas funcionam, e transferências maiores travam. Encapsulamento (túneis, redes de sobreposição, VPN) subtrai bytes da MTU efetiva. Valores padrão sem negociação: 536 bytes de MSS em IPv4 e 1220 em IPv6.

**Rede de sobreposição em agrupamentos de contêineres.** O modelo usual exige que cada instância tenha um endereço próprio e que instâncias em nós diferentes se alcancem sem tradução de endereço. Como a rede física do nó não conhece os prefixos das instâncias, o plugin de rede usa uma de duas estratégias: encapsular (pacote da instância dentro de outro pacote entre nós: sobreposição) ou anunciar rotas aos roteadores. Implicações: cabeçalho extra reduz a MTU efetiva; há dois níveis de endereço (nó e instância) e um terceiro para endereços virtuais de serviço (traduzidos por regras em cada nó, que também mantêm estado de conexão); as faixas de nós, instâncias e serviços não podem se sobrepor entre si nem com as redes alcançadas por VPN ou interconexão. Tráfego de saída do agrupamento normalmente passa por NAT.

**Ordem dos eventos de uma chamada.** Entre a chamada do cliente e o processo de destino: (1) o nome é resolvido para endereço ([DNS](./19-dns.md)); (2) o cliente reutiliza conexão do pool ou abre uma (SYN/ACK, e negociação de criptografia); (3) o host de origem consulta a tabela de rotas e envia ao roteador padrão; (4) pacotes atravessam roteadores, possivelmente com NAT e filtros com estado; (5) chegam a um intermediário de borda ou balanceador, que em L4 encaminha o fluxo e em L7 termina a conexão e abre outra ([proxies](./21-proxies-e-proxy-reverso.md), [borda](./22-entrada-de-trafego-e-borda.md)); (6) no nó de destino, regras traduzem o endereço virtual para o de uma instância, possivelmente encapsulando entre nós; (7) o núcleo do sistema operacional entrega ao socket do processo que escuta na porta; (8) a aplicação lê, processa e responde pelo caminho inverso, usando o estado guardado em cada intermediário.

## Regras

1. **DEVE** tratar cada intermediário com estado (NAT, firewall, balanceador, proxy) como dono de um temporizador de inatividade e levantar o valor de cada um no caminho. Porque: conexão ociosa além do menor deles é derrubada sem aviso e causa reset ou travamento intermitente.
2. **DEVE** manter, salto a salto, o tempo ocioso de quem **recebe** a conexão maior que o de quem a **abre**: pool do cliente < intermediário que termina a conexão < servidor. NAT e firewall não terminam a conexão, só a derrubam: o ocioso de quem abre fica abaixo do temporizador deles, ou a conexão usa sonda (regra 3). Porque: quem reutiliza a conexão deve ser quem a fecha; se o outro lado fecha primeiro, a requisição cai numa conexão morta.
3. **DEVE** habilitar sonda de manutenção (transporte ou aplicação) em conexões longas e ociosas, com intervalo menor que o menor temporizador do caminho. Porque: o padrão do protocolo (duas horas, desligado) é maior que os limites reais.
4. **DEVE** reutilizar conexões (pool com limite de tamanho) em vez de abrir uma por requisição, para qualquer destino de alta frequência. Porque: evita o RTT de abertura, a partida lenta, o consumo de portas e de entradas de NAT.
5. **DEVE** distinguir erro em conexão reutilizada de erro em conexão nova: reset ou fechamento ao enviar numa conexão recém-tirada do pool indica estado velho, não falha do destino. Porque: tratá-los igual gera falsos alarmes ou retentativas indevidas (a política de retentativa em si está em [resiliência](../resiliencia-e-tolerancia-a-falhas/)).
6. **DEVE** garantir idempotência ou deduplicação de operações que podem ser reenviadas após reset ambíguo. Porque: a ponta que envia não sabe se o destino processou antes da queda (argumento fim a fim; ver [APIs](../apis-e-contratos/)).
7. **DEVE** planejar prefixos de endereço (nós, instâncias, serviços, redes locais, redes remotas) sem sobreposição antes de criar o agrupamento ou a rede. Porque: mudar faixa depois exige recriar recursos.
8. **DEVE** dimensionar a saída por NAT pelo número de destinos distintos e pelas conexões simultâneas por destino, não só pela vazão total. Porque: o limite é por (endereço público, destino).
9. **DEVERIA** monitorar contagem de conexões por estado (em especial espera final), falhas de alocação de portas no NAT e retransmissões. Porque: o esgotamento é visível antes do impacto ao usuário.
10. **DEVERIA** fechar conexões do lado que recebe a requisição quando o protocolo permitir (servidor fecha ativamente) ou usar mecanismo que evite acúmulo de estados de espera final no lado cliente. Porque: o estado retido pesa em quem fecha ativamente, e o cliente é quem consome portas efêmeras.
11. **DEVERIA** configurar MSS/MTU de forma consistente na sobreposição (MTU da instância ≤ MTU do nó − overhead do encapsulamento) e permitir ICMP de fragmentação necessária. Porque: evita o buraco negro de MTU.
12. **DEVERIA** diagnosticar por camadas, de baixo para cima, medindo cada etapa separadamente (nome, rota, conexão, criptografia, resposta). Porque: "não conecta" é sintoma de qualquer camada.
13. **EVITAR** laços de retentativa imediata ou reconexão sem recuo. Porque: criam tempestade de aberturas, esgotam portas e agravam a falha.
14. **EVITAR** restringir a faixa de portas de origem a um intervalo estreito. Porque: reduz diretamente o número de conexões simultâneas por destino.
15. **EVITAR** um único endereço público de saída para toda a organização quando há poucos destinos de alto volume. Porque: concentra o espaço de portas num ponto único.
16. **EVITAR** presumir que "a conexão está aberta" significa "o par está vivo". Porque: sem tráfego ou sonda, nenhum dos lados detecta queda silenciosa (por exemplo, perda de energia, NAT que esqueceu o fluxo).
17. **EVITAR** colocar lógica que depende do conteúdo em intermediário L4, ou decisão por conexão onde se precisa balancear por requisição. Porque: em L4, uma conexão longa fica presa a um destino, e o balanceamento fica desigual.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Precisa rotear/limitar/observar por requisição ou fazer balanceamento fino | Intermediário L7 | L4 (mais simples e barato, sem terminar a conexão) |
| Clientes mantêm poucas conexões muito longas multiplexando requisições | L7 ou balanceamento por requisição, para evitar desbalanceamento | L4 basta |
| Conexão fica ociosa por minutos | Sonda de manutenção com intervalo < menor temporizador do caminho | Se há tráfego frequente, nenhuma sonda extra |
| Não se conhece o menor temporizador ocioso do caminho | Medir (ocioso → enviar → observar reset) e assumir o menor, com margem | Assumir valor conservador (curto) e sondar |
| Reset ao reutilizar conexão do pool | Descartar a conexão, abrir outra e tentar uma vez se a operação é segura | Se a operação não é idempotente, propagar erro ambíguo |
| Muitos fluxos curtos ao mesmo destino pelo mesmo NAT | Pool persistente, mais endereços de saída, NAT dedicado por sub-rede | Reduzir churn de conexão e aplicar recuo nas retentativas |
| Falha de abertura só sob pico, sem erro no destino | Verificar esgotamento de portas locais e do NAT | Investigar roteamento e filtros |
| Transferências pequenas funcionam e grandes travam | Suspeitar de MTU/MSS (buraco negro) | Investigar perda e congestionamento |
| Sobreposição reduz a MTU efetiva | Baixar MTU das instâncias e fixar MSS | Roteamento direto sem encapsulamento, se a rede permite |
| Rede de sobreposição ou roteamento direto | Roteamento direto quando a rede física aceita anunciar prefixos (sem overhead) | Sobreposição quando a rede física é opaca |
| Falha de conectividade | Seguir o método de diagnóstico abaixo | — |

> Nota (posição minoritária): parte da literatura de desempenho recomenda desligar o reinício da partida lenta após ociosidade e usar conexões muito longas sempre abertas. A posição dominante em operação é combinar conexões persistentes com sondas e tempos ociosos alinhados, porque conexões eternamente abertas pagam o preço de intermediários com estado. Para escolha de protocolo e ajuste de desempenho, ver [escalabilidade e performance](../escalabilidade-e-performance/).

**Método de diagnóstico de conectividade (de baixo para cima, uma pergunta por passo).**

1. O nome resolve para o endereço esperado? (testar com resolvedor direto; ver [DNS](./19-dns.md)).
2. Existe rota do origem ao destino? (tabela de rotas, roteador padrão, filtros de sub-rede e grupos de segurança).
3. O destino responde na camada de rede? (ping pode ser bloqueado; não concluir só por ele).
4. A porta aceita conexão? (tentar abrir uma conexão simples de transporte. Resposta imediata de recusa = nada escutando ou regra explícita; silêncio e timeout = descarte por filtro ou rota; reset depois do estabelecimento = intermediário ou aplicação).
5. A negociação de criptografia fecha? (certificado, nome, protocolo; ver [TLS](./20-tls-e-gestao-de-certificados.md)).
6. A aplicação responde? (requisição mínima; separar tempo de conexão, tempo até o primeiro byte e tempo total).
7. Só falha às vezes? Correlacionar com ociosidade (reset em conexão reutilizada), com pico (esgotamento), com tamanho (MTU), com um nó ou destino específico (balanceamento, instância ruim).
8. Capturar pacotes no ponto mais próximo do sintoma e comparar com o outro lado: quem enviou SYN, quem respondeu, quem enviou RST ou FIN.

## Checklist

**Ao planejar**

- [ ] Prefixos de nós, instâncias, serviços e redes remotas definidos sem sobreposição e com folga de crescimento.
- [ ] Lista dos intermediários com estado no caminho cliente → destino e o temporizador ocioso de cada um.
- [ ] Pools de conexão dimensionados, com limite máximo e tempo ocioso menor que o menor temporizador do caminho; em cada salto, quem recebe a conexão tem ocioso maior que quem a abre.
- [ ] Sondas de manutenção definidas para conexões longas (intervalo e quem as envia).
- [ ] Capacidade de saída por NAT calculada por destino e por conexões simultâneas.
- [ ] MTU efetiva com encapsulamento conhecida e ICMP de fragmentação permitido.
- [ ] Operações reenviáveis idempotentes ou deduplicadas.
- [ ] Métricas previstas: conexões por estado, falhas de alocação de portas, retransmissões, resets, tempo de conexão.

**Ao revisar**

- [ ] Nenhum cliente abre conexão nova por requisição para destino frequente.
- [ ] Quem recebe a conexão não a fecha por ociosidade antes de quem a abriu, em cada salto (o servidor é maior que o intermediário que o chama, não só que o cliente).
- [ ] Erros de "conexão reiniciada" em conexão reutilizada têm tratamento próprio.
- [ ] Reconexões e retentativas têm recuo e limite.
- [ ] Faixa de portas efêmeras e endereços de saída não estão restritos sem motivo.
- [ ] Nenhuma decisão assume que "L4 ou L7" é equivalente: o balanceamento por requisição foi verificado onde é preciso.
- [ ] Runbook de diagnóstico cobre nome, rota, porta, criptografia e aplicação, nesta ordem.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Erros de reset ou timeout aparecendo após períodos sem tráfego, na primeira requisição | Alinhar tempos ociosos (cliente < caminho < servidor) e ligar sondas |
| Falhas de abertura só em horário de pico, sem erro no destino | Verificar esgotamento de portas local e no NAT; pool, mais endereços de saída, recuo |
| Milhares de conexões em espera final no cliente | Reutilizar conexões; fechar ativamente no servidor quando possível |
| Cliente abre e fecha uma conexão por requisição | Pool persistente com limites |
| Retentativa imediata em laço após falha de conexão | Recuo exponencial com jitter e limite |
| Requisições pequenas passam, respostas grandes travam | Verificar MTU/MSS e bloqueio de ICMP de fragmentação |
| Uma instância do destino recebe muito mais carga que as outras | Conexões longas presas por balanceamento L4: balancear por requisição (L7) ou limitar a vida das conexões |
| "Ping funciona, então a rede está ok" | Testar a porta e a aplicação; o ping testa só a camada de rede e pode ser filtrado |
| Faixas de rede do agrupamento sobrepostas às da VPN ou da rede corporativa | Replanejar prefixos antes de crescer; evitar sobreposição |
| Todos os serviços saem por um único endereço público | Distribuir saída por mais endereços ou NAT por sub-rede |
| Operação não idempotente reenviada após reset | Chave de idempotência e deduplicação no destino |
| Sonda de manutenção com intervalo de horas (padrão) | Intervalo menor que o menor temporizador do caminho |

## Exemplo agnóstico

Pool de conexões com alinhamento de tempos e tratamento de conexão velha (pseudocódigo):

```
// valores levantados do caminho
menor_ocioso_caminho = min(ocioso(nat), ocioso(firewall), ocioso(balanceador))  // ex.: 350 s
ocioso_pool_cliente  = 0.5 * menor_ocioso_caminho      // 175 s: cliente descarta antes de qualquer intermediário
sonda_intervalo      = 0.3 * menor_ocioso_caminho      // só se a conexão precisa ficar viva
// servidor nunca fecha antes de quem reutiliza a conexão com ele
se ha intermediario que termina a conexao (L7):
    ocioso_servidor  = 1.2 * max(ocioso(intermediarios L7))   // 350 s -> 420 s
senao:
    ocioso_servidor  = 1.5 * ocioso_pool_cliente              // 175 s -> 262 s

pool = Pool(max = N, ocioso_max = ocioso_pool_cliente, sonda = sonda_intervalo)

funcao chamar(destino, req):
    con = pool.obter(destino)               // reutiliza ou abre (SYN/ACK + criptografia)
    tentativa = 1
    repita:
        resultado = con.enviar_e_receber(req, limite = restante(req.prazo))
        se resultado.ok: pool.devolver(con); retorne resultado
        se resultado.erro == RESET ou FECHADA_PELO_PAR:
            se con.veio_do_pool e req.idempotente e tentativa == 1:
                pool.descartar(con); con = pool.abrir_novo(destino); tentativa += 1
                continue                    // conexão velha: uma troca, sem recuo
        pool.descartar(con); lance erro     // sobe para a política de resiliência; se a requisição já saiu, o resultado é desconhecido
```

Dimensionamento de saída por NAT:

```
portas_por_endereco_destino ≈ 55_000   // espaço por (endereço público, destino)
conexoes_simultaneas_alvo   = instancias * tamanho_pool_por_destino   // por zona, já com uma zona fora
enderecos_publicos_min      = teto(conexoes_simultaneas_alvo / (0.5 * portas_por_endereco_destino))
// 0,5 = folga para espera final e picos; se destinos == 1, o limite vale para a organização inteira
```

Diagnóstico de intermitência (saída esperada por hipótese):

```
se erro ocorre na 1ª requisição após ociosidade  -> temporizador ocioso
se erro ocorre só em pico, na abertura           -> esgotamento de portas
se erro ocorre só com payload > ~1400 bytes      -> MTU/MSS
se erro ocorre em um nó/instância específico     -> rota, filtro ou instância
```

## Referências

**Livros**

- Ilya Grigorik, *High Performance Browser Networking*, caps. "Primer on Latency and Bandwidth" e "Building Blocks of TCP" — https://hpbn.co/primer-on-latency-and-bandwidth/ — embasa: latência como gargalo (propagação, transmissão, enfileiramento, processamento), partida lenta, janelas, custo do handshake, reutilização de conexões. (Textos online do próprio autor, abertos.)
- James Strong e Vallery Lancey, *Networking and Kubernetes* (O'Reilly, 2021; título de catálogo "Kubernetes Networking") — https://www.google.com/books/feeds/volumes?q=isbn:9781492081654 — embasa: apenas o registro do livro foi aberto (não aberto: citado por conhecimento consolidado), tratando de endereçamento, CNI, sobreposição e Services; a regra sobre sobreposição está confirmada pela documentação aberta do Kubernetes abaixo.
- W. Richard Stevens, *TCP/IP Illustrated, Volume 1* (não aberto: citado por conhecimento consolidado), caps. de TCP (abertura/fechamento, estados de espera, keepalive) — embasa: ciclo de vida da conexão e estado de espera final, confirmado pelo RFC 9293 aberto abaixo.

**Artigos/papers**

- J. H. Saltzer, D. P. Reed, D. D. Clark, *End-to-End Arguments in System Design* (1984) — https://web.mit.edu/Saltzer/www/publications/endtoend/endtoend.pdf — embasa: argumento fim a fim (garantias verificadas nas pontas). (O PDF foi acessado, mas o texto não foi legível pela ferramenta: citado por conhecimento consolidado.)

**Blogs**

- Deepgram, *Understanding NAT Port Exhaustion* — https://developers.deepgram.com/docs/understanding-nat-port-exhaustion — embasa: esgotamento de portas no NAT, limite por destino, causas (churn, espera final, retentativa imediata), mitigação e métricas.

**Sites/guias de referência**

- IETF, RFC 9293, *Transmission Control Protocol (TCP)* — https://www.rfc-editor.org/rfc/rfc9293.html — embasa: estados da conexão, 2×MSL (4 min), MSS padrão (536/1220), RST, keepalive (opcional, desligado por padrão, intervalo ≥ 2 h), falhas de conexão (R1/R2), portas de 16 bits.
- Kubernetes, *Cluster Networking* — https://kubernetes.io/docs/concepts/cluster-administration/networking/ — embasa: faixas de endereço não sobrepostas (instâncias, serviços, nós), plugins de rede, endereços virtuais de serviço.
- hpbn.co, *Building Blocks of TCP* — https://hpbn.co/building-blocks-of-tcp/ — embasa: handshake custa um RTT, janela de congestionamento inicial, produto banda-atraso, reutilização de conexão.
