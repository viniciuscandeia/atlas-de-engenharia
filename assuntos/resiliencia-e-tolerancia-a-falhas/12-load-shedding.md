---
assunto: resiliencia-e-tolerancia-a-falhas
topico: load-shedding
resumo: Recusar deliberadamente parte do trabalho (controle de admissão, descarte por prioridade e por prazo, filas disciplinadas, limites de concorrência adaptativos) para manter a vazão útil sob sobrecarga.
quando_ler: ao projetar a entrada de qualquer serviço que possa receber mais carga do que processa, ao definir o que acontece acima da capacidade, ou ao investigar um serviço que "fica lento e cai" em picos.
relacionados: [resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos, resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting, resiliencia-e-tolerancia-a-falhas/11-rate-limiting-como-protecao, resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks]
---
# Load shedding e controle de admissão

## Conceitos

**Vazão total e vazão útil (goodput).** Vazão total é a taxa de requisições que chega ao servidor. Vazão útil é a parte concluída sem erro e a tempo de o cliente ainda usar a resposta. Um servidor sem proteção, ao receber mais do que processa, vê a vazão útil cair, não estabilizar: o trabalho concorrente aumenta contenção (travas, troca de contexto, coleta de memória, disputa de E/S), as filas crescem, a latência ultrapassa o prazo do cliente e a resposta chega depois que o cliente desistiu. Trabalho feito para uma requisição abandonada é desperdício puro, e o cliente ainda tenta de novo, o que aumenta a carga oferecida. Quando a latência mediana alcança o prazo do cliente, cerca de metade das requisições falha: latência vira indisponibilidade.

**Load shedding (descarte de carga).** Recusar de propósito, o mais cedo e o mais barato possível, parte das requisições, para que as aceitas terminem dentro do prazo. A vazão útil sobe (ou deixa de cair) porque o servidor gasta capacidade só em trabalho que será aproveitado. O ideal de projeto é uma curva de vazão útil que sobe até a capacidade, estabiliza num patamar e permanece plana quando a carga oferecida continua a crescer. Rejeitar custa algo: acima de certa taxa, o próprio custo de rejeitar reduz a vazão útil, então a rejeição precisa ser muito mais barata que o processamento.

**Controle de admissão.** Mecanismo que decide, na entrada e por requisição, aceitar, enfileirar ou rejeitar. Combina: um sinal de sobrecarga, uma política de qual carga sacrificar primeiro (prioridade) e um local de execução (cliente, balanceador, borda do serviço, dentro do serviço).

**Diferença para rate limiting.** Rate limiting aplica cotas fixas por chamador, independentes do estado do servidor ([tópico 10](./10-algoritmos-de-rate-limiting.md), [tópico 11](./11-rate-limiting-como-protecao.md)). Load shedding reage ao estado real do servidor e decide a quem recusar naquele momento. Os dois se complementam: a cota protege contra o chamador abusivo; o descarte protege contra a soma de chamadores legítimos, contra perda de capacidade e contra dependência lenta. Back-pressure em filas e consumidores é outro assunto (tópico 8 do plano do assunto de mensageria) e não é coberto aqui.

**Sinais de sobrecarga.** Fila crescente, tempo de espera na fila, concorrência em andamento, uso de CPU/memória e latência percebida. Cada um tem falha própria (ver Decisões).

**Fila boa e fila ruim.** Fila boa absorve rajada: o atraso sobe e volta. Fila ruim (fila permanente, "standing queue") nunca esvazia: atraso alto, utilização sem ganho. Só a fila ruim exige intervenção. O atraso mínimo numa janela curta é o indicador que melhor separa as duas; a média também serve, com janela e alvo maiores (ver Decisões).

**Limite de concorrência.** Número máximo de requisições simultâneas em processamento. Pela lei de Little, concorrência = taxa × latência, então um limite de concorrência acompanha automaticamente mudanças de escala e de custo por requisição, enquanto um limite em requisições por segundo envelhece. Limite adaptativo estima esse valor continuamente a partir da latência, com a mesma lógica de controle de congestão de redes: aumentar devagar enquanto não há sinal de fila, reduzir rápido quando há.

**Prioridade (criticidade).** Atributo da requisição que define a ordem de sacrifício. Sob sobrecarga o sistema rejeita um nível só depois de rejeitar todos os inferiores. É ortogonal à latência exigida.

**Sobrecarga subsequente.** Se uma requisição de usuário precisa de K chamadas a serviços sobrecarregados e cada uma é rejeitada de forma independente com probabilidade p, a tarefa completa tem probabilidade (1−p)^K. Rejeição aleatória e independente por chamada pode levar o sucesso de ponta a ponta perto de zero mesmo com cada serviço "funcionando". Por isso a decisão de descarte precisa ser consistente ao longo da cadeia (mesma prioridade, mesmo critério de usuário), não sorteada de novo a cada salto.

## Regras

1. **DEVE** ter, em todo serviço com carga externa, um limite explícito acima do qual novas requisições são rejeitadas em vez de enfileiradas sem limite. Porque: sem limite, o excesso vira fila, memória e latência, e o serviço cai ou trabalha só para requisições já abandonadas.
2. **DEVE** projetar o serviço para continuar aceitando o máximo que a capacidade permite e rejeitar só o excedente. Porque: desligar todo o tráfego quando sobrecarregado converte degradação parcial em indisponibilidade total (erro comum).
3. **DEVE** tornar a rejeição muito mais barata que o processamento: decidir antes de desserializar corpo, autenticar por completo, consultar dependência ou gravar log síncrono. Porque: se rejeitar custa quase tanto quanto servir, a vazão útil cai assim mesmo.
4. **DEVE** usar como sinal primário atraso de fila (tempo entre chegada e início do processamento) ou concorrência em andamento, e não latência de resposta nem taxa de requisições. Porque: latência de resposta inclui o tempo de dependências e gera falso positivo; taxa de requisições ignora que o custo por requisição muda.
5. **DEVE** classificar cada requisição por criticidade na borda do sistema e propagar a classe a todas as chamadas derivadas. Porque: serviços internos não sabem a importância original da requisição; a classe herdada permite descarte coerente na cadeia.
6. **DEVE** descartar primeiro o que o usuário não percebe: tráfego em lote, pré-busca especulativa, rastreadores, reprocessamento. Só depois o que é interativo. Porque: o objetivo é preservar a experiência crítica.
7. **DEVE** proteger acima de tudo as verificações de saúde do balanceador e o tráfego de controle. Porque: se elas expiram, o balanceador retira instâncias e a frota encolhe durante a sobrecarga.
8. **DEVE** receber e aplicar o prazo da requisição, e descartar sem processar toda requisição cujo prazo já venceu ou vencerá antes de poder ser concluída (ver [tópico 4](./04-timeouts-e-propagacao-de-prazos.md)). Porque: resposta tardia não tem valor e consome capacidade que serviria requisição viva.
9. **DEVE** limitar fila por tamanho e por idade, medindo o tempo de espera ao desenfileirar, e descartar o que ficou velho demais. Porque: fila não limitada transforma sobrecarga em latência universal.
10. **DEVE** devolver um erro de sobrecarga distinguível de erro de lógica, com indicação de se vale tentar de novo (ver [tópico 5](./05-retentativas-backoff-e-jitter.md)). Porque: o cliente precisa recuar; um erro genérico induz retentativa imediata.
11. **DEVE** testar com carga muito acima do ponto de ruptura (várias vezes a capacidade), em rampa gradual e em pulso súbito, e medir vazão útil e disponibilidade percebida pelo cliente. Porque: sem isso o serviço falha da pior forma, e os caminhos de descarte, raramente exercitados, falham quando necessários.
12. **DEVERIA** usar limite de concorrência adaptativo quando o custo por requisição, o número de instâncias ou a latência de dependências variam. Porque: o limite certo muda com escala, hardware, perfil de tráfego e implantações; ajuste manual não acompanha.
13. **DEVERIA** usar ordem LIFO (a mais recente primeiro) ou descarte por idade na fila quando há prazo de cliente. Porque: sob fila longa, a requisição mais antiga provavelmente já foi abandonada; atender a mais nova entrega valor, e a antiga seria descartada de qualquer modo.
14. **DEVERIA** gerar prioridade fina (classe de requisição mais um fator por usuário) quando uma requisição de usuário toca vários serviços. Porque: um mesmo usuário recebe tratamento consistente em toda a cadeia, evitando sobrecarga subsequente.
15. **DEVERIA** propagar o nível de admissão corrente do servidor de volta ao chamador (na resposta), para que o chamador descarte localmente antes de enviar. Porque: economiza rede e CPU do servidor sobrecarregado.
16. **DEVERIA** priorizar chamadas que concluem trabalho já iniciado (fim de transação, páginas seguintes) sobre trabalho novo. Porque: abandonar uma sequência no meio desperdiça todas as chamadas anteriores.
17. **DEVERIA** projetar APIs com trabalho limitado por requisição (paginação, tamanho máximo). Porque: custo previsível torna a admissão viável.
18. **DEVERIA** acionar o descarte só depois do nível de utilização em que o escalonamento automático reage. Porque: se o descarte mantém a utilização baixa, o escalonamento nunca dispara e a falta de capacidade fica mascarada.
19. **EVITAR** retentativa em mais de uma camada da pilha. Porque: tentativas multiplicam (3 camadas × 3 tentativas = 27 chamadas ao fundo da pilha); só a camada imediatamente acima de quem rejeita tenta de novo.
20. **EVITAR** limites de conexões no proxy ou no balanceador como mecanismo principal. Porque: não distinguem prioridade e a contagem bruta engana; use-os como último recurso, altos, e deixe o servidor descartar com informação local.
21. **EVITAR** contar requisições rejeitadas rapidamente nas métricas de latência. Porque: com 60% de rejeição, a mediana parece ótima enquanto as requisições bem-sucedidas estão lentas. Meça separadamente.
22. **EVITAR** filas na frente do servidor que escondem a espera dele (filas de excesso no balanceador). Porque: o servidor não sabe quanto a requisição esperou; prefira rejeição imediata (transbordo) ou carimbo de chegada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Quer decidir "estou sobrecarregado" e o servidor processa em fila ou pool de threads | Use atraso de fila acima de um alvo pequeno em relação ao prazo, em uma de duas variantes, sem misturar os parâmetros: **média** em janela de 1 s ou 2.000 requisições, alvo de ~20 ms; ou **mínimo** em intervalo de ~100 ms, alvo de ~5 ms | Se não há fila visível, use concorrência em andamento ou carga do executor (threads prontas por processador, suavizada) |
| O custo por requisição é uniforme e a saturação é de CPU | Utilização de CPU como sinal secundário, com limiares por criticidade | Não use CPU sozinha: CPU alta com requisições ainda atendidas a tempo não é sobrecarga |
| O serviço é limitado por E/S ou por dependência lenta | Sinal baseado em latência ou atraso de fila; limite de concorrência | CPU subestima a sobrecarga porque a CPU fica ociosa |
| Há escalonamento automático por utilização | Iniciar o descarte só acima do alvo de utilização do escalonador | Sem escalonador, limiar pode ser mais baixo |
| Capacidade estável, serviço único, custo uniforme | Limite de concorrência fixo, calibrado por teste de carga, pode bastar | Variação de escala/custo: limite adaptativo |
| O limite adaptativo precisa reagir a carga em rajadas | Usar percentil alto (P90–P95) com suavização e agregação de 2–30 s, limites mínimo (núcleos) e máximo (múltiplo da concorrência observada) | Sem limites, o limite deriva para cima em carga baixa e corrige devagar |
| Tráfego tem classes (usuário, lote, saúde) | Descarte por criticidade: sacrifica níveis baixos primeiro; níveis altos têm limiares mais altos | Se não há classes, descarte uniforme só como fallback |
| Requisição de usuário toca vários serviços | Prioridade herdada da borda + fator por usuário (hash rotacionado) | Prioridade local por chamador só se a cadeia é rasa |
| Fila tem prazo de cliente conhecido | Descartar por idade ou LIFO | Sem prazo, FIFO limitado por tamanho e idade |
| Rajada curta e previsível | Fila pequena (relativa ao pool) absorve a rajada | Tráfego estável: fila minúscula ou nula; falhar rápido e redirecionar a outra instância |
| Muitas instâncias sobrecarregadas | Erro "não tente de novo", propague ao chamador | Poucas instâncias: retentativa imediata em outra instância |
| Chamadores confiáveis e cooperativos | Limitação adaptativa no cliente: rejeita localmente quando a razão pedidas/aceitas excede um fator K (padrão ~2) | Chamadores esporádicos têm pouca visibilidade: confiar no descarte do servidor |

> Nota (posição minoritária): parte da literatura de redes e de serviços usa o controle de atraso de fila como mecanismo principal (descarta ao observar atraso mínimo acima do alvo). Um estudo de produção de microsserviços encontrou que ele alterna entre rejeitar quase tudo e quase nada, e é indiferente à cadeia de chamadas (favorece tarefas de uma só chamada). A posição dominante em serviços com cadeia profunda é separar duas responsabilidades: um rejeitor por prioridade, guiado por atraso de fila, e um limite de concorrência adaptativo.

> Nota (posição minoritária): alguns autores preferem CPU como sinal por simplicidade e porque coincide com o sinal do escalonador. Funciona bem para serviços limitados por CPU; falha para serviços limitados por E/S.

## Checklist

**Ao planejar**

- [ ] Definir a capacidade medida (não estimada) de cada serviço e o comportamento desejado a 2×, 5× e 10× essa capacidade.
- [ ] Definir classes de criticidade (por exemplo, crítica, padrão, descartável, em lote) e quem as atribui na borda.
- [ ] Escolher o sinal de sobrecarga por serviço e o limiar; registrar por que não CPU ou latência de resposta, quando for o caso.
- [ ] Definir onde o descarte roda (cliente, borda, dentro do serviço) e como a prioridade e o prazo trafegam.
- [ ] Garantir que verificações de saúde e tráfego de controle têm prioridade máxima e caminho próprio.
- [ ] Definir o formato do erro de sobrecarga e o contrato de retentativa (ver [tópico 5](./05-retentativas-backoff-e-jitter.md)).
- [ ] Definir como descarte e escalonamento automático convivem (quem dispara primeiro, qual limiar).
- [ ] Planejar os testes de carga acima do ponto de ruptura e os alarmes de descarte.
- [ ] Levantar todas as filas implícitas (pools de threads, executores, buffers de socket, filas de balanceador).

**Ao revisar**

- [ ] Toda fila tem limite de tamanho e de idade, e a idade é verificada ao desenfileirar.
- [ ] A rejeição ocorre antes de trabalho caro e não gera log síncrono por requisição rejeitada.
- [ ] Requisições com prazo vencido são descartadas sem processamento.
- [ ] A prioridade é herdada nas chamadas derivadas e não é sobrescrita sem justificativa.
- [ ] Rejeições aparecem em métricas com cliente, operação e classe; há alarme para volume relevante.
- [ ] Respostas rápidas de rejeição estão fora das métricas de latência de sucesso.
- [ ] Taxa de falso positivo do descarte é próxima de zero quando há capacidade (se não, o limiar está sensível ou há desbalanceamento entre instâncias).
- [ ] O descarte não impede o escalonador de agir; a folga para perda de uma zona de disponibilidade foi testada até a ruptura.
- [ ] Retentativas ocorrem em uma única camada, com orçamento, e o erro "não tentar de novo" é honrado.
- [ ] O limite adaptativo tem mínimo, máximo e teste de deriva em carga baixa.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Latência sobe, depois a taxa de erro sobe, e o serviço só se recupera quando o tráfego cai muito abaixo do pico | Falta limite de admissão; adicionar rejeição por atraso de fila e prazo; ver [tópico 3](./03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md) |
| Fila ilimitada ou fila de milhares de itens na frente de um pool pequeno | Limitar tamanho e idade; fila pequena relativa ao pool |
| FIFO estrito com prazo curto de cliente: o servidor atende o que o cliente já abandonou | Descartar por idade; LIFO adaptativo sob fila longa |
| Rejeição 50% aleatória por chamada em cadeia de várias chamadas | Prioridade consistente por usuário/classe ao longo da cadeia |
| Todas as requisições têm a mesma prioridade, inclusive lote e verificação de saúde | Classificar na borda; saúde no topo, lote embaixo |
| Limite de requisições/s fixo copiado de um teste antigo | Limite de concorrência (fixo calibrado ou adaptativo) |
| Descarte e escalonamento disparam na mesma utilização, e a frota nunca aumenta | Escalonar antes de descartar; alarme sobre rejeições como sinal de capacidade |
| Rejeição cara: log detalhado síncrono, desserialização completa, consulta antes de rejeitar | Mover a decisão para o início do caminho; amostrar logs |
| Cliente repete imediatamente o erro de sobrecarga em todas as camadas | Retentativa só na camada imediata, com orçamento (por exemplo, retentativas ≤ ~10% das requisições) e backoff |
| O serviço desliga todo o tráfego ao detectar sobrecarga | Aceitar até a capacidade, rejeitar só o excedente |
| Latência mediana "ótima" durante o incidente, mas usuários falham | Separar métricas de requisições rejeitadas das aceitas; medir disponibilidade no cliente |
| Limite adaptativo cresce sem parar em carga baixa; na sobrecarga corrige tarde | Impor máximo (múltiplo da concorrência observada) e mínimo |
| Descarte nunca foi exercitado em produção | Testes periódicos acima da capacidade; operar algumas instâncias perto da sobrecarga |

## Exemplo agnóstico

Admissão na borda do serviço com sinal de atraso de fila, prioridade e prazo (pseudocódigo):

```text
constantes:
  ALVO_ATRASO      = 20 ms        # alvo do atraso MÉDIO de fila (pequeno vs prazo de 500 ms)
  JANELA           = min(1 s, 2000 requisições)
  PASSO_REDUCAO    = 5 %          # reduz a admissão quando sobrecarregado
  PASSO_RECUPERA   = 1 %          # recupera devagar (evita oscilação)

estado:
  nivel_corte      # requisições com prioridade pior que isto são rejeitadas
  histograma[p]    # contagem de requisições recebidas por prioridade p
  limite_conc      # limite de concorrência (fixo ou adaptativo)
  em_andamento

ao_chegar(req):
  histograma[req.prioridade] += 1
  se req.classe == SAUDE: aceitar_direto(req); retornar  # nunca descartar
  se req.prazo_restante <= custo_minimo: rejeitar(req, "PRAZO_VENCIDO"); retornar
  se req.prioridade pior que nivel_corte:
      rejeitar(req, "SOBRECARGA", retentar = false_se_muitas_instancias)
      retornar                                           # decisão barata, sem log síncrono
  req.t_chegada = agora()
  fila.inserir(req, ordem = LIFO_se_fila_longa_senão FIFO)

ao_desenfileirar(req):
  espera = agora() - req.t_chegada
  janela.registrar_atraso(espera)
  se espera > req.prazo_restante ou espera > TETO_IDADE:
      rejeitar(req, "EXPIRADA"); retornar
  se em_andamento >= limite_conc: devolver_a_fila_ou_rejeitar(req); retornar   # conferir e somar é atômico
  em_andamento += 1
  tentar: processar(req)
  finalmente: em_andamento -= 1

a_cada_fim_de_janela:
  se janela.atraso_medio > ALVO_ATRASO:
      alvo = admitidos_na_janela * (1 - PASSO_REDUCAO)
  senão:
      alvo = admitidos_na_janela + PASSO_RECUPERA * recebidos_na_janela
  nivel_corte = menor_nivel_tal_que(soma_acumulada(histograma) >= alvo)
  limite_conc = ajustar_por_latencia(limite_conc)        # sobe 1 sem fila; cai rápido com fila
  resposta.inclui(nivel_corte)                           # chamador descarta localmente antes de enviar
  histograma.zerar(); janela.zerar()                     # a próxima janela conta do zero
```

Ajuste adaptativo do limite (esboço): se o percentil de latência da janela ficar bem acima da latência de referência, reduzir o limite de forma multiplicativa; se ficar abaixo, aumentar em 1; aplicar mínimo (núcleos disponíveis) e máximo (por exemplo, 10 × concorrência observada).

Prioridade composta na borda: `prioridade = (classe_de_negocio, hash(usuario, semente_da_hora) mod 128)`. A semente muda de hora em hora para que o mesmo usuário não seja sempre o primeiro a ser sacrificado, e o mesmo usuário recebe tratamento constante dentro da hora.

## Respostas às perguntas-chave

**Por que rejeitar aumenta o total de requisições bem-sucedidas?** Porque acima da capacidade a vazão útil cai por contenção e por trabalho tardio; rejeitar o excedente mantém a vazão útil no patamar da capacidade. Resultados publicados: com rejeição por prioridade e concorrência adaptativa, a vazão útil permaneceu perto da capacidade a 2–3× a carga suportável, enquanto o controle sem prioridade e sem concorrência caiu para cerca de 40% da capacidade e o serviço sem proteção parou de funcionar.

**Qual sinal usar?** Atraso de fila ou concorrência em andamento como primários; CPU como secundário, sobretudo quando é o sinal do escalonador. Evite latência de resposta (contaminada por dependências) e taxa de requisições (custo variável). Um estudo comparativo mostrou o sinal de atraso de fila disparando na saturação real, enquanto um limiar de tempo de resposta disparava cedo e exigia ajuste por serviço.

**Como classificar por criticidade?** Atribuir classe na borda por tipo de ação (poucas dezenas de ações mapeadas, as não listadas recebem a menor prioridade), propagar a classe em todas as chamadas derivadas e escolher limiares crescentes por classe; requisições iniciadas pelo usuário acima de pré-busca, acima de lote.

**Por que atender primeiro as mais recentes?** Sob fila, as mais antigas têm maior chance de estarem com o prazo vencido. LIFO ou descarte por idade entrega valor às que ainda podem ter sucesso; as mais antigas seriam descartadas mesmo.

**Limites adaptativos ou fixos?** Fixos bastam com capacidade estável e custo uniforme. Adaptativos quando custo, escala, hardware ou dependências mudam: o valor certo varia por serviço, por endpoint, por nó e ao longo do dia, e o ajuste manual não escala.

**Como evitar que o descarte mascare a necessidade de escalar ou dispare tempestade de retentativas?** Iniciar o descarte apenas acima do alvo de utilização do escalonador, alarmar sobre rejeições, manter folga testada, e usar retentativa em uma só camada com orçamento e sinal explícito "não tentar de novo".

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 21 "Handling Overload" — https://sre.google/sre-book/handling-overload/ — embasa: criticidade em quatro níveis, limitação adaptativa no cliente (fator K ≈ 2), sinais de utilização e carga do executor, orçamento de retentativas (3 por requisição, ~10% por cliente), erro "não tentar de novo", conexões como carga.
- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 22 "Addressing Cascading Failures" — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: descarte e degradação graciosa, gestão de filas (tamanho, LIFO, controle de atraso), propagação de prazos, testes de sobrecarga, interação com escalonamento automático.

**Artigos/papers**

- Zhou et al., "Overload Control for Scaling WeChat Microservices", SoCC 2018 (versão HTML do arXiv 1806.04075) — https://ar5iv.labs.arxiv.org/html/1806.04075 — embasa: sobrecarga subsequente, atraso médio de fila como sinal (janela de 1 s ou 2.000 requisições, limiar 20 ms), prioridade de negócio e de usuário com hash rotacionado, ajuste adaptativo dos níveis de admissão (−5% / +1%), controle de admissão colaborativo, comparação com controle de atraso de fila e com SEDA.
**Blogs**

- Yanacek, "Using load shedding to avoid overload", Amazon Builders' Library — https://builder.aws.com/content/3Eun1EEyX6p2e3VYNyRLSJzLuMV/using-load-shedding-to-avoid-overload — embasa: vazão total × vazão útil, laço de retroalimentação da sobrecarga, custo da rejeição, testes além da ruptura, métricas, priorização (saúde, humano × rastreador), prazos, filas por idade, interação com escalonamento e folga de zona.
- Uber Engineering, "Cinnamon: Using Century Old Tech to Build a Mean Load Shedder" — https://www.uber.com/blog/cinnamon-using-century-old-tech-to-build-a-mean-load-shedder/ — embasa: rejeitor com controlador PID guiado por fila, fila de prioridade (6 camadas × 128 coortes), limite em andamento autoajustável, timeout de fila de ~1/3 do prazo, resultados de vazão útil frente a controle de atraso de fila.
- Uber Engineering, "Cinnamon Auto-Tuner: Adaptive Concurrency in the Wild" — https://www.uber.com/blog/cinnamon-auto-tuner-adaptive-concurrency-in-the-wild/ — embasa: por que limites estáticos falham, algoritmo adaptativo baseado em atraso, amostra P90 suavizada, limites mínimo e máximo, armadilhas de produção.
- InfoQ, resumo de "Service-level prioritized load shedding" (Netflix) — https://www.infoq.com/news/2024/11/netflix-load-shedding/ — embasa: classes (crítica, degradada, melhor esforço, em lote), usuário × pré-busca, limitador de concorrência, descarte só após o alvo de CPU do escalonador, resultado em incidente real (pré-busca a 20% e usuário acima de 99,4%). Fonte secundária; o post original do autor retornou erro 403.

**Sites/guias de referência**

- Verbete "CoDel" — https://en.wikipedia.org/wiki/CoDel — embasa: fila boa × fila ruim, alvo de 5 ms e intervalo de 100 ms, atraso mínimo por janela (apoio ao artigo de Nichols e Jacobson, ACM Queue 2012, que retornou 403 e não foi aberto).
- Netflix, repositório "concurrency-limits" — https://github.com/Netflix/concurrency-limits — embasa: limite de concorrência pela lei de Little, algoritmos baseados em atraso e em gradiente, particionamento por classe (por exemplo, 90% tráfego ativo, 10% lote), aplicação no servidor (rejeição) e no cliente (bloqueio/falha rápida).
