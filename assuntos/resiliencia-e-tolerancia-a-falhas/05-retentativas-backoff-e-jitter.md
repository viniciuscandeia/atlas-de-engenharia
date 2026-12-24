---
assunto: "resiliencia-e-tolerancia-a-falhas"
topico: "retentativas-backoff-e-jitter"
resumo: "Quando e como repetir uma operação que falhou sem amplificar a carga: classificação de falhas, backoff exponencial com teto, jitter, limites, orçamento de retentativas, camada única e sinal de sobrecarga."
quando_ler: "ao projetar ou revisar qualquer chamada remota que possa falhar de forma transitória, ao definir política padrão de cliente, ou ao investigar tempestade de retentativas"
relacionados: [resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/12-load-shedding, resiliencia-e-tolerancia-a-falhas/21-analise-de-modos-de-falha-e-composicao-de-padroes]
---
# Retentativas com backoff e jitter

## Conceitos

**Retentativa** é reenviar a mesma requisição após uma falha, na esperança de que a causa tenha desaparecido. Só funciona quando a falha é **transitória**: perda momentânea de conectividade, reinício de instância, limitação temporária de taxa, contenção otimista, tempo esgotado causado por pico passageiro. Contra falha permanente (requisição inválida, permissão negada, defeito de lógica) a retentativa só gasta recursos.

**Retentativa é egoísta.** Cada tentativa extra consome capacidade do servidor. Quando a causa da falha é sobrecarga, retentar aumenta a carga que causou a falha. Com N retentativas por chamada e falha total, o sistema recebe 1+N vezes o trabalho original. Esse é o mecanismo de **amplificação de carga** e a base da **tempestade de retentativas** (retry storm, ou thundering herd): clientes que retentam demais e cedo demais impedem a recuperação do serviço. Em falhas metaestáveis, a retentativa é o efeito sustentador mais comum: o gatilho (pico, falha parcial) já passou, mas a carga extra de retentativas mantém o serviço degradado (ver [03](./03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md)).

**Amplificação por camadas.** Se cada camada faz k **tentativas** (1 original + k−1 retentativas), a camada mais baixa de n camadas recebe até k^n vezes a carga original: 3 tentativas em 5 camadas dão 3^5 = 243; 4 tentativas (3 retentativas) em 3 camadas dão 4^3 = 64.

**Backoff** é a espera crescente entre tentativas. O **backoff exponencial** dobra a espera a cada tentativa até um **teto** (cap):

```
espera(n) = min(teto, base * 2^n)
```

**Sincronização.** Backoff determinístico não dissolve picos: clientes que falharam no mesmo instante esperam o mesmo tempo e voltam juntos, em ondas cada vez mais espaçadas mas igualmente altas. Aleatoriedade quebra o laço de sincronização (resultado clássico de redes: o acaso desfaz a correlação entre quem não conhece o estado dos demais). **Jitter** é essa aleatoriedade aplicada à espera.

**Variantes de jitter** (com `n` = número da tentativa, `anterior` = última espera):

| Variante | Fórmula | Comportamento |
|---|---|---|
| Sem jitter | `min(teto, base*2^n)` | Ondas sincronizadas; maior número de chamadas desperdiçadas |
| Jitter total (full) | `aleatório(0, min(teto, base*2^n))` | Espalha ao máximo; menos chamadas totais; em geral o menor tempo de conclusão agregado |
| Jitter igual (equal) | `t = min(teto, base*2^n); t/2 + aleatório(0, t/2)` | Garante espera mínima de t/2; espalha menos que o total; ligeiramente mais trabalho |
| Jitter descorrelacionado | `min(teto, aleatório(base, anterior*3))` | Cresce a partir da espera anterior, não do número da tentativa; trabalho comparável ao jitter total |

Resultado das simulações de contenção (clientes disputando um mesmo recurso): sem jitter o trabalho total cresce de forma aproximadamente quadrática com o número de clientes; jitter total e descorrelacionado reduzem o trabalho a algo próximo de linear, e o jitter igual fica entre eles. A posição dominante recomenda jitter total como padrão por ser o mais simples e o mais eficaz.

**Backoff e jitter não reduzem carga sustentada.** Eles espalham picos curtos no tempo. Backoff só reduz o trabalho total quando o número de clientes seriais é limitado (por exemplo, trabalhadores consultando uma fila: ao esperar mais, geram menos requisições). Com muitos clientes independentes, novos clientes chegam sem saber que os outros recuaram e a carga total não cai. Sobrecarga de longo prazo só se resolve reduzindo carga (ver [12](./12-load-shedding.md)); adiar carga não resolve. Por isso backoff e jitter são necessários mas não suficientes: precisam de **limite de tentativas** e de **orçamento de retentativas**.

**Orçamento de retentativas** (retry budget) limita o total de retentativas como fração do tráfego, não apenas por requisição. Duas formas comuns:

- **Por requisição:** no máximo ~3 tentativas por requisição.
- **Por cliente/processo:** retentativa só é permitida enquanto a proporção de retentativas sobre o total de requisições recentes estiver abaixo de um limiar (da ordem de 10%). Com limite por requisição de 3 e orçamento de 10%, o pior caso de amplificação cai de quase 3x para cerca de 1,1x.
- **Balde de fichas (token bucket):** cada sucesso deposita uma fração de ficha (exemplo: 0,1); cada retentativa consome uma ficha inteira; o balde tem tamanho limitado e começa cheio. Com poucas falhas o comportamento equivale a "N retentativas"; com muitas falhas, só ~0,1 retentativa por chamada passa, limitando a amplificação. Não é perfeito: ainda adiciona alguma carga e, com milhares de clientes de baixo tráfego individual, a estimativa local piora e o balde esvazia devagar.

**Variante de circuit breaker só para retentativas:** primeiras tentativas sempre saem; retentativas param quando a taxa recente de falhas passa de um limiar. Evita o problema de bloquear tráfego em falha parcial, mas é modal (clientes alternam entre retentar e não retentar) e, com cada cliente amostrando localmente, dispara cedo. Ver [07](./07-circuit-breaker.md).

**Camada única.** Retentativa deve ocorrer em um só ponto da pilha: a camada imediatamente acima da que rejeitou, ou a borda, conforme quem tem contexto completo da operação. Camadas intermediárias falham rápido e devolvem o erro para cima.

**Sinal de sobrecarga do servidor.** O servidor distingue "sobrecarregado, tente de novo (talvez em outra instância)" de "sobrecarregado, **não** retente". O segundo é emitido quando o servidor percebe que muitas instâncias estão sobrecarregadas (por exemplo, por histograma de quantas vezes as requisições recebidas já foram tentadas). O cliente que recebe o segundo devolve o erro a quem chamou. O servidor também pode informar quando o cliente deve voltar; cabeçalhos e campos de contrato para isso estão em [apis-e-contratos](../apis-e-contratos/).

**Fronteiras deste tópico.** Redelivery e retentativa em consumidores de fila e dead letter queue: [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/). Chaves de idempotência em APIs: [apis-e-contratos](../apis-e-contratos/). Requisições de reserva (hedged/tied requests) como técnica de latência de cauda: [escalabilidade-e-performance](../escalabilidade-e-performance/). Aqui elas aparecem apenas como variante limitada de retentativa (regra 17).

## Regras

1. **DEVE** retentar somente falhas transitórias ou parciais: tempo esgotado, conexão recusada ou interrompida, indisponibilidade temporária, limitação de taxa com espera indicada, conflito de concorrência otimista. Porque: contra falha permanente a retentativa nunca tem sucesso e só consome capacidade.
2. **DEVE** tratar como não retentáveis erros de requisição inválida, autenticação e autorização, recurso inexistente (salvo consistência eventual comprovada), violação de regra de negócio e erros de programação. Porque: a resposta seria a mesma e o servidor já informou que a requisição não serve.
3. **DEVE** limitar o número de tentativas por requisição (tipicamente 2 a 3 retentativas) e a duração total da sequência. Porque: retentar indefinidamente é a forma mais simples de gerar tempestade de retentativas e a condição que originou a requisição costuma ter mudado.
4. **DEVE** usar backoff exponencial com teto e jitter em toda retentativa que não seja a primeira imediata. Porque: backoff sem aleatoriedade mantém clientes sincronizados e o teto evita esperas inúteis.
5. **DEVERIA** usar jitter total como padrão. Porque: é o mais simples e, nas simulações, combina o menor trabalho total com o menor tempo de conclusão; usar jitter igual ou descorrelacionado só com razão específica (garantir espera mínima, por exemplo).
6. **DEVE** aplicar jitter também a temporizadores periódicos e tarefas agendadas (renovação de cache, verificações de saúde, sincronizações, trabalhos diários). Porque: clientes alinhados ao relógio disparam no mesmo segundo e geram picos previsíveis.
7. **DEVE** impor um orçamento de retentativas por cliente/processo (balde de fichas ou proporção de retentativas sobre tráfego) além do limite por requisição. Porque: o limite por requisição ainda permite amplificação de até (1+N)x em falha generalizada; o orçamento a reduz para perto de 1,1x.
8. **DEVE** retentar em uma única camada da pilha e fazer as demais falharem rápido. Porque: tentativas se multiplicam entre camadas (3^5 = 243x em cinco camadas com três tentativas cada).
9. **DEVERIA** escolher a camada de retentativa pela posse do contexto: quem sabe se a operação é idempotente, quanto prazo resta e se há alternativa. Porque: retentar muito acima desperdiça trabalho já feito por camadas inferiores; retentar muito abaixo não enxerga o prazo nem a semântica.
10. **DEVE** retentar operação com efeito colateral apenas se for idempotente ou carregar chave/token de idempotência (ver [06](./06-idempotencia-conceito.md) e [apis-e-contratos](../apis-e-contratos/)). Porque: o servidor pode ter processado a requisição e perdido a resposta; sem idempotência a retentativa duplica o efeito.
11. **DEVE** garantir que a soma de tentativas, esperas e timeouts caiba no prazo total da requisição original e propagar o prazo restante (ver [04](./04-timeouts-e-propagacao-de-prazos.md)). Porque: retentar depois que o chamador desistiu é trabalho puro de desperdício, e cada tentativa deve ter timeout menor ou igual ao prazo restante.
12. **DEVE** parar de retentar quando o servidor sinalizar "não retente" ou indicar espera maior que o prazo restante, devolvendo o erro ao chamador. Porque: o servidor tem a visão agregada da sobrecarga que o cliente não tem.
13. **DEVE** respeitar a indicação de espera enviada pelo servidor como piso do backoff (somando jitter). Porque: ignorá-la anula a proteção que o servidor tenta aplicar.
14. **DEVERIA** emitir do servidor o sinal de "sobrecarregado, não retente" quando a taxa de requisições já retentadas for alta, e "sobrecarregado, retente" apenas para sobrecarga local e pequena. Porque: sem sinal distinto, o cliente trata todo erro de sobrecarga como convite a retentar.
15. **DEVERIA** classificar a falha antes de escolher a estratégia: cancelar (permanente), retentar imediatamente (falha rara e isolada, como pacote corrompido, no máximo uma vez e em outra instância se possível) ou retentar após espera (indisponibilidade ou ocupação). Porque: a espera deve refletir a probabilidade de a causa ter passado.
16. **DEVERIA** registrar falhas intermediárias como informativas e só a falha da última tentativa como erro, e expor métricas de taxa de retentativas e de orçamento esgotado. Porque: evita ruído de alertas e torna visível a amplificação, que costuma aparecer como sintoma tardio.
17. **DEVERIA** usar requisição de reserva (segunda requisição a outra réplica após um atraso próximo ao percentil alto de latência) apenas em operações idempotentes, com orçamento próprio e pequeno e cancelamento da concorrente. Porque: reduz latência de cauda, mas é retentativa especulativa e amplifica carga se não for limitada (técnica em [escalabilidade-e-performance](../escalabilidade-e-performance/)).
18. **EVITAR** retentativa imediata e em laço sem espera. Porque: o serviço ainda não se recuperou e a carga extra impede a recuperação.
19. **EVITAR** retentar quando o próprio cliente está saturado ou quando a causa é falta de capacidade crônica. Porque: retentativa não substitui escala; falhas frequentes de ocupação indicam que o recurso precisa de mais capacidade ou de rate limiting (ver [11](./11-rate-limiting-como-protecao.md)).
20. **EVITAR** implementar retentativa própria quando a biblioteca cliente, a malha de serviços ou o gateway já oferecem política com backoff, jitter e orçamento. Porque: duas camadas retentando é amplificação multiplicativa; escolha uma e desative a outra.
21. **DEVERIA** usar jitter determinístico por instância apenas quando a reprodutibilidade de análise de incidente for requisito, e aleatório por chamada nos demais casos. Porque: deslocamentos fixos por instância tornam padrões de sobrecarga repetíveis, mas jitter por chamada espalha melhor.
22. **DEVE** testar a política contra falha total, falha parcial e latência alta, medindo amplificação máxima de carga. Porque: o comportamento só aparece sob falha e é a causa mais comum de incidentes sustentados.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Falha é requisição inválida, permissão negada, regra de negócio ou erro de lógica | Não retente; devolva o erro | Siga para a próxima linha |
| Servidor sinalizou "não retente" | Não retente; propague o erro ao chamador | Siga |
| Falha é conexão interrompida, timeout, indisponibilidade ou limitação temporária | Retente com backoff exponencial, teto e jitter total | Trate como permanente e devolva o erro |
| Operação tem efeito colateral e não é idempotente | Torne-a idempotente (chave, token) antes de habilitar retentativa; sem isso, não retente | Retente normalmente |
| Orçamento de retentativas esgotado | Devolva o erro sem retentar | Consuma ficha e retente |
| Prazo restante não comporta a próxima espera mais o tempo mínimo útil da chamada | Devolva o erro agora | Aguarde e tente |
| Pilha tem várias camadas | Retente só em uma (a que tem contexto e prazo); as demais falham rápido | Sem camadas: retente no cliente |
| Cliente interativo (usuário aguardando) | Poucas retentativas, esperas curtas, falhe rápido com mensagem | Cliente em lote: mais tentativas e teto maior, sem passar do prazo do lote |
| Falha rara e isolada (um pacote perdido) | Uma retentativa imediata, de preferência em outra instância | Espera com backoff |
| Muitos clientes independentes sem estado compartilhado | Orçamento local por balde de fichas + jitter | Poucos clientes seriais: backoff já reduz trabalho |
| Sobrecarga sustentada visível nas métricas | Reduza carga (load shedding, rate limiting); não aumente retentativas | Falha transitória: política padrão |
| Requisição precisa de menor latência de cauda e é idempotente | Considere requisição de reserva com orçamento próprio | Não use |

> Nota (posição minoritária): a documentação de operação de grande escala em um dos livros de confiabilidade recomenda, para sobrecarga local e pequena, retentar **imediatamente** (de preferência em outra instância) e não menciona jitter nem backoff no capítulo de sobrecarga; o capítulo de falhas em cascata do mesmo livro, porém, manda sempre usar backoff exponencial randomizado. Adota-se a posição dominante: backoff com jitter por padrão; retentativa imediata só em instância diferente, uma vez, e só para falha isolada.

> Nota (posição minoritária): parte da literatura argumenta que circuit breakers completos são pouco úteis comparados a limites locais por balde de fichas, por serem modais e difíceis de testar. A posição aqui: orçamento de retentativas é o controle primário; circuit breaker é complemento (ver [07](./07-circuit-breaker.md)).

> Nota (posição minoritária): trabalhos recentes afirmam que tempestade de retentativas é apenas uma parte dos comportamentos metaestáveis reais. Mesmo assim, a retentativa permanece o efeito sustentador mais frequentemente relatado em incidentes.

## Checklist

**Ao planejar**

- [ ] A operação é idempotente ou terá chave de idempotência antes de ser retentada?
- [ ] Lista de falhas retentáveis e não retentáveis definida e documentada por dependência.
- [ ] Camada única de retentativa escolhida; as outras desativadas ou configuradas para falhar rápido.
- [ ] Número máximo de tentativas, base, teto, tipo de jitter e orçamento definidos por dependência.
- [ ] Prazo total derivado do requisito do usuário; soma de tentativas e esperas cabe nele.
- [ ] Timeout por tentativa definido e menor que o prazo restante.
- [ ] Contrato do servidor define sinais de "sobrecarregado, retente" e "não retente" e a indicação de espera.
- [ ] Amplificação máxima calculada para o pior caso (por requisição e por camada).
- [ ] Temporizadores periódicos e tarefas agendadas têm jitter.

**Ao revisar**

- [ ] Nenhum laço de retentativa sem limite de tentativas e de tempo.
- [ ] Nenhuma retentativa sem espera com jitter (exceto a única imediata justificada).
- [ ] Nenhuma retentativa de erro de cliente, autenticação ou validação.
- [ ] Nenhuma retentativa de operação com efeito colateral sem idempotência.
- [ ] Orçamento de retentativas existe, é por cliente/processo e é observável.
- [ ] Não há retentativa em duas camadas (biblioteca, malha, gateway, código de aplicação).
- [ ] O cliente respeita a indicação de espera do servidor e o sinal "não retente".
- [ ] Retentativa não prossegue depois que o prazo do chamador expirou.
- [ ] Logs registram falhas intermediárias como informativas; métricas de taxa de retentativas expostas.
- [ ] Teste de falha total mostra amplificação dentro do limite projetado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Laço `enquanto verdadeiro` retentando sem espera | Limite de tentativas e duração; backoff exponencial com jitter |
| Picos periódicos de requisições em intervalos regulares após uma falha | Backoff sem jitter: adicionar jitter total |
| Carga no banco 10x a 200x a carga do usuário durante incidente | Retentativa em várias camadas: manter em uma só |
| Taxa de requisições permanece alta após o gatilho original terminar | Retentativas sustentando metaestabilidade: orçamento, load shedding, redução de carga |
| Mesmo erro de validação ou autorização repetido várias vezes | Classificar e não retentar erros permanentes |
| Registros duplicados após timeout | Retentativa de operação não idempotente: chave de idempotência |
| Cliente retenta depois que o chamador já desistiu | Propagar prazo; cancelar retentativas ao expirar |
| Clientes ignoram a indicação de espera e o sinal "não retente" | Tornar essas indicações parte do contrato e testá-las |
| Alerta de erro em cada tentativa falha intermediária | Logar como informação; erro só na última tentativa |
| Teto de backoff alto sem limite de tentativas, com clientes retentando em taxa constante indefinidamente | Limitar tentativas além do teto |
| Muitos clientes pequenos, cada um com balde de fichas próprio que nunca esvazia | Complementar com limite no servidor ou gateway e sinal de sobrecarga |
| Retentativa usada para mascarar saturação crônica | Escalar o recurso ou aplicar rate limiting |
| Todos os instantes de jobs diários coincidem na virada do dia | Jitter nos agendamentos |
| Requisição de reserva sem orçamento, disparando em toda chamada | Limitar a uma pequena fração do tráfego, apenas idempotentes |

## Exemplo agnóstico

Política de cliente com camada única, prazo, jitter total e orçamento por balde de fichas.

```
constantes:
  MAX_TENTATIVAS   = 3            # 1 original + 2 retentativas
  BASE             = 50 ms
  TETO             = 2 s
  FICHA_POR_SUCESSO= 0.1
  CAPACIDADE_BALDE = 10

estado do processo (por dependência):
  balde = CAPACIDADE_BALDE        # começa cheio

funcao chamar(requisicao, prazo_absoluto):
  ultimo_erro = nulo
  para n em 0 .. MAX_TENTATIVAS-1:
    restante = prazo_absoluto - agora()
    se restante <= 0: retornar erro(PRAZO_ESGOTADO, ultimo_erro)

    resposta = enviar(requisicao, timeout = min(TIMEOUT_TENTATIVA, restante))

    se resposta.ok:
      balde = min(CAPACIDADE_BALDE, balde + FICHA_POR_SUCESSO)
      retornar resposta

    ultimo_erro = resposta.erro
    se nao retentavel(resposta.erro):               # validação, autorização, regra de negócio, circuito aberto
      retornar erro(resposta.erro)
    se resposta.sinal == NAO_RETENTE:               # servidor já viu sobrecarga ampla
      retornar erro(resposta.erro)
    se requisicao.tem_efeito_colateral e nao requisicao.idempotente:
      retornar erro(resposta.erro)
    se n == MAX_TENTATIVAS-1: parar
    se balde < 1:                                   # orçamento esgotado
      retornar erro(ORCAMENTO_ESGOTADO, resposta.erro)

    balde = balde - 1
    espera = aleatorio(0, min(TETO, BASE * 2^n))    # jitter total
    se resposta.espera_indicada:                    # piso dado pelo servidor, mais o jitter
      espera = resposta.espera_indicada + espera
    se espera >= prazo_absoluto - agora():
      retornar erro(PRAZO_ESGOTADO, resposta.erro)
    dormir(espera)

  retornar erro(TENTATIVAS_ESGOTADAS, ultimo_erro)

# Camadas intermediárias chamam enviar() diretamente (sem este laço) e
# devolvem o erro para a camada dona da política.
```

Servidor, lado do sinal de sobrecarga:

```
ao receber requisicao:
  registrar_histograma(requisicao.numero_da_tentativa)
  se sobrecarregado_local():
    se proporcao_de_retentativas_recentes() > LIMIAR:
      responder(SOBRECARREGADO_NAO_RETENTE)
    senao:
      responder(SOBRECARREGADO_RETENTE, espera_indicada = X)
```

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 21 "Handling Overload" — https://sre.google/sre-book/handling-overload/ — embasa: retentativa imediata em outra instância para sobrecarga local, orçamento de 3 tentativas por requisição e 10% por cliente (amplificação ~1,1x), sinal "overloaded; don't retry", histogramas de tentativas, retentativa só na camada imediatamente acima.
- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 22 "Addressing Cascading Failures" — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: backoff exponencial randomizado sempre, limite de retentativas por requisição, orçamento por processo, amplificação entre camadas (64 chamadas), distinção retentável/não retentável, sinal de sobrecarga específico.
- Michael T. Nygard, *Release It!* (2ª ed.), capítulos de padrões de estabilidade (Timeouts, Circuit Breaker, Fail Fast) — (não aberto: citado por conhecimento consolidado) — embasa: retentativa e timeout como parte de um conjunto de padrões de estabilidade; a regra de falhar rápido, confirmada pelas fontes abertas acima.
- Roberto Vitillo, *Understanding Distributed Systems* (cap. sobre resiliência, retentativas e backoff) — (não aberto: citado por conhecimento consolidado) — embasa: backoff exponencial com jitter e retentativas por camada, confirmados pelas fontes abertas acima.

**Artigos/papers**

- Dean, Barroso, "The Tail at Scale", CACM 2013 — https://research.google/pubs/the-tail-at-scale/ — embasa: tolerância à latência de cauda reaproveitando recursos de tolerância a falhas (apenas o resumo foi aberto; requisição de reserva é citada como variante limitada, sem detalhe extraído da fonte).
- Bronson et al., "Metastable Failures in Distributed Systems", HotOS 2021 — https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf — embasa: o PDF abriu mas o texto não foi extraído; a síntese (retentativa como efeito sustentador de falha metaestável) vem de resultados de busca (https://usenix.org/node/281493 e https://brooker.co.za/blog/2021/05/24/metastable/) e deve ser conferida no original.

**Blogs**

- Marc Brooker, "Fixing retries with token buckets and circuit breakers" — https://brooker.co.za/blog/2022/02/28/retries.html — embasa: amplificação (1+N), balde de fichas (0,1 por sucesso, 1 por retentativa), breaker só de retentativas e sua modalidade, limites com muitos clientes.
- Marc Brooker, "Will it help? Backoff, jitter, and retry policy" (blog, 2022-08-11) — https://brooker.co.za/blog/2022/08/11/backoff.html — embasa: backoff ajuda em picos curtos, não reduz carga sustentada com muitos clientes independentes; uso combinado de backoff, jitter e política de retentativa.
- Marc Brooker, "Timeouts, retries, and backoff with jitter" (Amazon Builders' Library) — https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter — embasa: retentativa egoísta, camada única (3^5 = 243x), classificação 4xx/5xx, idempotência por token, teto e limite de tentativas, jitter também em temporizadores, jitter determinístico por instância, preferência por limites locais em vez de circuit breaker.
- Fórmulas de jitter total, igual e descorrelacionado — https://gist.github.com/bric3/2e6616c851614d2bd0fda330d24a6117 — embasa: as três fórmulas (derivadas do artigo "Exponential Backoff And Jitter", da AWS Architecture Blog, cuja página não pôde ser lida; a comparação de trabalho total e tempo de conclusão da seção Conceitos vem de conhecimento consolidado desse artigo e do blog de Brooker em https://brooker.co.za/blog/2015/03/21/backoff.html, que cita a ideia de que o acaso quebra a sincronização).

**Sites/guias de referência**

- Azure Architecture Center, "Retry pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/retry — embasa: estratégias cancelar/imediata/com espera, impacto em desempenho (interativo vs lote), idempotência, retentativa só onde há contexto completo, logs informativos para falhas intermediárias, quando não usar.
- Azure Architecture Center, "Retry Storm antipattern" — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/retry-storm/ — embasa: thundering herd, limitar tentativas e duração, backoff, respeitar indicação de espera, não retentar erro de requisição inválida, sinalização do servidor, detecção.
