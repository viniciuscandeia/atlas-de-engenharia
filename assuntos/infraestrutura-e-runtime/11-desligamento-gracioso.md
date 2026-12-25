---
assunto: infraestrutura-e-runtime
topico: desligamento-gracioso
resumo: "Sequência correta de término de um processo gerenciado: deixar de receber tráfego, esperar a propagação da retirada, parar de aceitar, concluir o trabalho em curso, fechar dependências e sair antes do prazo de carência."
quando_ler: "ao projetar o tratamento do pedido de término de um serviço, worker ou consumidor de fila, ao dimensionar o prazo de carência, ou ao investigar erros durante substituição de instâncias"
relacionados: [infraestrutura-e-runtime/02-aplicacao-de-doze-fatores, infraestrutura-e-runtime/06-orquestracao-de-conteineres, infraestrutura-e-runtime/09-inicializacao-do-processo-e-sinais, infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao, infraestrutura-e-runtime/21-proxies-e-proxy-reverso, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, infraestrutura-e-runtime/23-descoberta-de-servicos, infraestrutura-e-runtime/28-manutencao-e-atualizacao-da-plataforma-de-execucao, entrega-continua, mensageria-e-processamento-assincrono, resiliencia-e-tolerancia-a-falhas, escalabilidade-e-performance]
---
# Desligamento gracioso e drenagem de conexões

## Conceitos

**Desligamento gracioso** é a segunda metade do ciclo de vida de um processo gerenciado por plataforma: ao receber o pedido de término, o processo conclui (ou devolve) o que já aceitou, deixa de aceitar o que é novo, libera dependências e sai por conta própria. O oposto é o **término forçado**: o sistema operacional mata o processo sem aviso, perdendo requisições em voo, escritas parciais e mensagens não confirmadas.

**Pedido de término.** A plataforma avisa por um sinal "peça para parar" (convencionalmente `SIGTERM`, tratável) e, vencido um prazo, envia o sinal de morte incondicional (`SIGKILL`, não tratável). O intervalo entre os dois é o **prazo de carência**. Como o sinal chega ao processo e quem o recebe (processo raiz, repasse a filhos) é tema de [09-inicializacao-do-processo-e-sinais](./09-inicializacao-do-processo-e-sinais.md); este tópico trata do que acontece depois que o sinal chegou.

**Por que a plataforma pede término.** Substituição de versão, redução de escala, reagendamento por pressão de recursos, manutenção de nó, falha de verificação de vitalidade, preempção de capacidade barata. Em ambiente elástico o término é rotina, não exceção: um serviço que erra a cada término tem uma taxa de erro proporcional à frequência de substituições.

**A corrida central.** Quando o término é solicitado, dois processos independentes disparam em paralelo e sem ordem garantida:

1. o **plano de controle do ciclo de vida** avisa o processo (gancho de pré-término, depois sinal);
2. o **plano de roteamento** retira a instância dos destinos de tráfego (lista de endpoints, balanceadores, proxies, caches de DNS, malha).

A retirada se propaga por vários componentes (agente de rede do nó, controlador de entrada, balanceador externo, malha), cada um com sua latência, e **não há garantia de tempo máximo**. Se o processo parar de aceitar conexões antes de a última peça do roteamento aprender que ele saiu, novos clientes recebem recusa de conexão ou reset. Se ele simplesmente morrer, requisições em voo falham. Quase todo erro "inexplicável" em substituições vem dessa corrida.

**Visões da instância durante o término.** Uma instância em término já não é "pronta" para roteamento comum, mas ainda pode estar "servindo": alguns planos de roteamento expõem as duas condições separadamente para que clientes sofisticados (proxies com drenagem) continuem enviando tráfego já em curso. Prontidão sinalizada pelo próprio processo (ver [10-verificacoes-de-saude-e-prontidao](./10-verificacoes-de-saude-e-prontidao.md)) **não** evita a corrida, e o papel dela depende da plataforma. Onde a plataforma retira o destino ao pedir o término, a queda de prontidão chega depois e não basta. Onde o balanceador só aprende pela própria sonda (máquinas virtuais atrás de balanceador, por exemplo), reprovar a prontidão é o mecanismo de retirada, e a propagação leva pelo menos `intervalo × limiar de reprovação + tempo de desregistro`. Nos dois casos: reprovar a prontidão e continuar servindo durante a espera.

**Drenagem de conexões.** É o processo de levar uma instância (ou proxy) a zero conexões ativas sem corte abrupto: pede-se a cada cliente que não reutilize a conexão (cabeçalho de fechamento em HTTP/1; aviso de saída em HTTP/2 e HTTP/3), conclui-se o que está em curso e fecha-se o resto ao fim do prazo. Conexões que não podem receber esse pedido (promovidas a canal persistente, túneis) precisam de protocolo próprio da aplicação. O algoritmo de drenagem no balanceador é tema de [escalabilidade-e-performance](../escalabilidade-e-performance/).

**Fronteiras.** Como substituir instâncias progressivamente (lotes, canário) é [entrega-continua](../entrega-continua/); como a mensageria confirma e reentrega mensagens é [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/); software projetado para morrer a qualquer instante (crash-only) é [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/); interrupções voluntárias e drenagem de nós são parte de [28-manutencao-e-atualizacao-da-plataforma-de-execucao](./28-manutencao-e-atualizacao-da-plataforma-de-execucao.md). Aqui está apenas o comportamento do processo e a configuração do término.

## Regras

### Sequência

1. **DEVE** executar o desligamento nesta ordem: (a) sinalizar "não pronto", parar de buscar da fila e de iniciar trabalho agendado ou exclusivo, e aguardar a propagação da retirada ainda atendendo requisições; (b) parar de aceitar requisições (fechar o ouvinte); (c) concluir o trabalho em curso dentro de um prazo interno e liberar cada posse assim que o trabalho dela parar (regra 28); (d) fechar dependências de saída (pools de banco, clientes de fila, conexões a outros serviços), nessa ordem inversa à de abertura; (e) descarregar logs, métricas e traços; (f) sair com código de êxito. Porque: trocar a ordem gera falhas específicas (fechar o banco antes de concluir requisições causa erros em requisições que passariam; parar o ouvinte antes da propagação causa recusas de conexão).
2. **DEVE** tratar o sinal de término e iniciar o desligamento na primeira ocorrência; sinais repetidos **DEVEM** ser idempotentes (não reiniciar nem abortar a drenagem em curso). Porque: plataformas e operadores reenviam o sinal; um segundo sinal que mata o processo anula o desligamento gracioso.
3. **DEVE** sair por conta própria assim que a drenagem terminar, sem esperar o prazo inteiro. Porque: o prazo é teto, não alvo; esperar até o fim alonga implantações e mantém recursos ocupados.
4. **DEVE** aplicar um prazo interno de drenagem menor que o prazo de carência da plataforma, com margem para fechar dependências e descarregar telemetria. Porque: ao estourar o prazo da plataforma o término é forçado e o trabalho restante se perde de qualquer jeito.
5. **DEVE** distinguir "estou em término" de "estou doente": o processo em término **NÃO DEVE** reiniciar-se por falha de vitalidade nem encerrar-se de imediato porque a prontidão caiu. Porque: verificação de vitalidade em instância que está drenando pode matá-la antes da hora, e a prontidão cair é esperado.

### A corrida entre retirada e término

6. **DEVE** atrasar o início do encerramento do ouvinte por um intervalo de propagação, enquanto a instância continua aceitando e atendendo normalmente. Esse atraso pode ser feito por um gancho de pré-término (que bloqueia o envio do sinal) ou por uma espera dentro do próprio tratador do sinal. Porque: a retirada do roteamento é assíncrona e sem ordem frente ao sinal; durante a janela, a instância ainda recebe tráfego novo legítimo.
7. **DEVE** dimensionar o intervalo de propagação pela latência medida da cadeia de roteamento (agente de rede, entrada, balanceador externo, malha), com margem, e não por valor "padrão" copiado. Porque: cadeias mais longas e balanceadores externos com registro de saída lento (dezenas de segundos) quebram esperas curtas.
8. **DEVERIA** preferir a espera feita pela plataforma (ação de espera nativa no gancho) à espera por comando dentro da imagem. Porque: não exige binário de espera nem shell na imagem mínima, e não depende do processo da aplicação.
9. **DEVERIA** ser capaz de usar sinais de roteamento mais ricos quando disponíveis (condição "terminando mas ainda servindo" em proxies que a entendem), reduzindo a dependência de uma espera fixa. Porque: o cliente de roteamento passa a saber que deve parar de enviar tráfego novo mas manter o corrente.
10. **EVITAR** confiar só na queda de prontidão, sem espera de propagação. Porque: quando a plataforma retira o destino no pedido de término, a mudança de prontidão chega depois; quando o balanceador depende da própria sonda, ela é o mecanismo, mas só vale após `intervalo × limiar de reprovação + tempo de desregistro`.

### Prazo de carência

11. **DEVE** dimensionar o prazo de carência como soma do pior caso: `espera de propagação + (maior trabalho em voo + margem de drenagem) + devolução de mensagens + fechamento de dependências + descarga de telemetria + folga`. Fases em série somam, uma vez por dependência fechada; o que drena em paralelo divide um só prazo. Porque: o contador começa quando o término é solicitado, então o gancho de pré-término e o tratamento do sinal consomem o mesmo orçamento.
12. **DEVE** medir a duração real dos desligamentos (histograma por instância) e revisar o prazo quando o percentil alto se aproximar do teto. Porque: prazo estimado envelhece com o código e com a carga.
13. **EVITAR** prazos de carência longos como solução para cargas de longa duração (conexões de horas, transcodificações). Porque: durante o prazo a instância fica invisível à coleta de métricas pelo roteamento, sem verificação de vitalidade, e coexiste com a versão nova, o que dobra recursos em substituições e complica depuração. Use o padrão de manter o conjunto antigo até esvaziar (ver Decisões).
14. **EVITAR** gancho de pré-término sem teto próprio. Porque: gancho travado consome todo o prazo e o processo é morto sem ter recebido o sinal.

### Conexões persistentes e fluxos contínuos

15. **DEVE** fechar primeiro as conexões ociosas e sinalizar às ativas que não reutilizem a conexão (fechamento ao fim da requisição em curso), depois aguardar as requisições em voo. Porque: conexão ociosa reutilizada por um cliente logo após o fechamento do ouvinte gera reset.
16. **DEVE** avisar aplicações com canais persistentes (websocket, fluxos de eventos, streaming bidirecional) por mensagem de protocolo de "vou sair, reconecte", encerrar o canal com código de fechamento claro e distribuir as reconexões no tempo (atraso aleatório no cliente). Porque: o pedido de fechamento de conexão HTTP não alcança canais promovidos; reconexão simultânea de todos os clientes vira tempestade de reconexões.
17. **DEVERIA** limitar a duração máxima de conexões e fluxos no servidor (fechamento periódico) mesmo fora de término. Porque: conexões de vida finita tornam a drenagem curta por construção.
18. **DEVE** garantir que clientes (internos e de terceiros) tolerem fechamento e retentem requisições idempotentes em nova conexão. Porque: nenhum desligamento é perfeito; o cliente é a segunda linha de defesa (ver [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/)).
19. **EVITAR** drenagem "todos de uma vez" em proxies com muitas conexões longas; preferir drenagem gradual com probabilidade crescente e fechamentos espalhados no restante do prazo. Porque: evita rajada de reconexões na instância sucessora.

### Consumidores de fila e tarefas em lote

20. **DEVE** parar de buscar mensagens novas **antes** de qualquer outro passo de fechamento, sem esperar a propagação do roteamento (que só afeta o ouvinte), e só então concluir as mensagens em processamento. Porque: continuar buscando durante a drenagem cria trabalho que não terminará.
21. **DEVE** confirmar apenas mensagens cujo processamento terminou; as não concluídas **DEVEM** ser devolvidas à fila (rejeição explícita) ou deixadas sem confirmação para reentrega. Porque: confirmar antes de concluir perde trabalho; a semântica exata de confirmação e reentrega está em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/).
22. **DEVE** tornar o processamento idempotente ou transacional. Porque: término forçado, estouro do prazo e reentrega após fim do prazo de visibilidade geram processamento duplicado inevitável.
23. **DEVE** manter o prazo de ocultação/visibilidade da mensagem no broker coerente com o prazo de carência: se o trabalho em curso não puder terminar no prazo interno, devolver imediatamente a mensagem em vez de deixar o broker esperar o fim da ocultação. Porque: espera passiva atrasa a reentrega pelo mesmo tempo da ocultação.
24. **DEVERIA** em tarefas em lote longas gravar pontos de retomada (progresso persistido) e, ao receber o pedido de término, concluir o lote corrente ou gravar o ponto e sair. Porque: permite retomar sem refazer.
25. **DEVERIA** para trabalho que não cabe em nenhum prazo razoável usar execução particionada em unidades curtas e retomáveis. Porque: reduz o custo de qualquer término (inclusive forçado).
26. **EVITAR** agendamentos que iniciam novos ciclos de trabalho após o pedido de término (temporizadores internos, varreduras periódicas). Porque: o relógio interno continua disparando durante a drenagem.

### Fechamento de dependências

27. **DEVE** fechar dependências de saída apenas depois de concluir o trabalho que as usa, e dar a cada fechamento um teto de tempo. Porque: fechar cedo causa erros em requisições drenáveis; fechar sem teto trava a saída.
28. **DEVE** liberar locks, liderança e leases só depois de concluir ou salvar em ponto de retomada o trabalho que depende deles, e logo em seguida. Se o prazo de drenagem estourar com esse trabalho ainda em curso, **NÃO** liberar: sair, encerrando a renovação junto com o processo, e deixar a posse vencer pelo próprio prazo; o token de fencing nas escritas barra o que chegar tarde. O registro de presença na descoberta sai antes, junto com a retirada do tráfego (ver [23-descoberta-de-servicos](./23-descoberta-de-servicos.md)). Porque: liberar antes de parar cria dois donos; não liberar depois de parar faz o sucessor esperar o prazo inteiro (ver [execução exclusiva e eleição de líder](../concorrencia-e-estado/13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md), regra 11).
29. **DEVE** descarregar logs, métricas e traços pendentes antes de sair, com teto de tempo. Porque: a telemetria do desligamento é a evidência de que ele funcionou.

### Proxies auxiliares acoplados

30. **DEVE** coordenar a ordem de saída entre aplicação e proxy auxiliar acoplado (malha): o proxy só pode parar depois de a aplicação terminar suas chamadas de saída; a aplicação só pode ser considerada drenada depois de o proxy terminar de encaminhar as respostas de entrada. Porque: se o proxy sai antes, as chamadas de saída da aplicação em curso falham; se a aplicação sai antes, o proxy recusa o tráfego restante. Ver [25-malha-de-servicos](./25-malha-de-servicos.md) e [21-proxies-e-proxy-reverso](./21-proxies-e-proxy-reverso.md).

### Verificação

31. **DEVE** testar o desligamento sob carga contínua e verificar zero erros observáveis no cliente durante a substituição de instâncias. Porque: erros de desligamento só aparecem com tráfego real em voo.
32. **DEVERIA** registrar eventos estruturados do desligamento: sinal recebido, fim da espera de propagação, ouvinte fechado, conexões restantes, fim da drenagem, código de saída, duração. Porque: permite medir e depurar.
33. **DEVERIA** alertar sobre saídas por término forçado (código de morte por sinal incondicional) acima de taxa-base. Porque: cada ocorrência é um desligamento que não coube no prazo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Serviço de requisições curtas atrás de roteamento por lista de destinos | Espera de propagação (gancho ou tratador), depois fechar ouvinte e drenar | Sem roteamento intermediário (cliente fala direto): pular a espera, manter drenagem |
| Roteamento passa por balanceador externo com registro de saída lento | Medir o tempo real de saída do balanceador e usar esse valor como espera de propagação | Usar o mesmo atraso do roteamento interno com margem |
| Imagem mínima sem shell | Usar ação de espera nativa do gancho, ou espera no tratador do sinal | Comando de espera na imagem |
| Aplicação não trata o sinal (software de terceiros) | Gancho de pré-término que dispara o desligamento nativo do software e aguarda | Tratar o sinal no código |
| Duração máxima de requisição < ~30 s | Manter prazo de carência próximo do padrão e dimensioná-lo pela soma da regra 11 | Elevar o prazo apenas até cobrir a soma; não além |
| Cargas de horas (websocket, streaming, transcodificação) | Padrão de manter o conjunto antigo até esvaziar, com redução automática de escala a zero; avisar clientes para migrarem | Prazo longo só se o orquestrador e as métricas suportarem e o custo dobrado for aceito |
| Consumidor de fila com tarefas curtas | Parar de buscar, concluir, confirmar, sair | Tarefas longas: devolver à fila ou gravar ponto de retomada |
| Instância em capacidade preemptível com aviso curto | Levantar o aviso do provedor e fazer a soma da regra 11 caber em `aviso - intervalo de sondagem - margem`; devolver trabalho imediatamente ([28](./28-manutencao-e-atualizacao-da-plataforma-de-execucao.md)) | Se não cabe, capacidade estável |
| Código de término em linguagem com pool de threads ou laços assíncronos | Sinalizar cancelamento a cada tarefa com prazo; aguardar o conjunto | Contar apenas com fechar o ouvinte |
| Verificação de vitalidade pode matar durante drenagem | Manter a vitalidade verdadeira durante o desligamento; só prontidão cai | Suspender a vitalidade pelo mecanismo da plataforma |

> Nota (posição minoritária): a documentação oficial de um orquestrador dominante diz que o gancho de pré-término termina **antes** do sinal ser enviado; um guia de fornecedor de nuvem descreve o gancho e o sinal como paralelos. Adote a leitura da documentação do orquestrador (sequencial, mesmo orçamento de prazo) e verifique na versão em uso.
>
> Nota (posição minoritária): parte dos autores prefere tratar a espera de propagação dentro do tratador do sinal, mantendo o ouvinte aberto, em vez de usar gancho de pré-término. Funciona, mas só se o processo realmente recebe o sinal (ver tópico 09) e se a espera estiver no mesmo orçamento do prazo; o gancho tem a vantagem de não exigir mudança de código.

## Checklist

**Ao planejar**

- [ ] A sequência de desligamento está escrita: aceitar até a propagação, parar, concluir, fechar, sair.
- [ ] A latência de propagação da retirada foi medida em cada camada (nó, entrada, balanceador externo, malha).
- [ ] A maior requisição, o maior fluxo e a maior tarefa foram identificados.
- [ ] O prazo de carência é a soma explícita das fases com folga, e o prazo interno é menor.
- [ ] Há política para conexões persistentes: aviso, fechamento, reconexão escalonada.
- [ ] Consumidores de fila têm ordem "parar de buscar, concluir, confirmar o concluído, devolver o resto".
- [ ] Tarefas em lote têm ponto de retomada ou unidades curtas.
- [ ] Liderança e locks só são liberados depois de o trabalho deles parar; se o prazo estourar antes, vencem sozinhos.
- [ ] Ordem de saída entre aplicação e proxy acoplado está definida.
- [ ] Clientes têm retentativa para requisições idempotentes.

**Ao revisar**

- [ ] O processo recebe de fato o sinal (processo raiz, repasse) e o trata na primeira ocorrência.
- [ ] Nenhum fechamento de dependência ocorre antes do fim da drenagem; todos têm teto de tempo.
- [ ] Nenhum temporizador ou varredura inicia trabalho após o pedido de término.
- [ ] Gancho de pré-término tem teto e cabe no prazo.
- [ ] O desligamento foi exercitado sob carga com taxa de erro no cliente zero.
- [ ] Duração de desligamento e término forçado são medidos e alertados.
- [ ] Verificação de vitalidade não mata instância que está drenando.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Picos de erro de conexão recusada ou reset a cada implantação ou redução de escala, com tratador de sinal "correto" | Corrida com a retirada: acrescentar espera de propagação antes de fechar o ouvinte |
| Logs mostram sinal recebido e saída imediata | Tratar o sinal como início de drenagem, não como saída |
| Erros em requisições que "deveriam" ter terminado, com falha de banco durante o desligamento | Fechar dependências só depois da drenagem |
| Instâncias morrem sempre exatamente no prazo de carência | Drenagem sem fim (conexão presa, tarefa sem teto): impor prazo interno e fechar à força o resto |
| Consumidor perde ou duplica mensagens a cada substituição | Parar de buscar primeiro; confirmar só o concluído; idempotência |
| Gancho de pré-término de 60 s com prazo de 30 s | Somar fases; gancho nunca maior que o orçamento |
| Prazo de carência de horas para "esperar o último usuário" | Conjunto antigo até esvaziar; aviso de migração aos clientes |
| Todas as conexões persistentes reconectam no mesmo segundo | Atraso aleatório no cliente; fechamento escalonado no servidor |
| Retirada via mudança de prontidão do próprio processo, mas erros persistem | Falta a espera de propagação: continuar atendendo até o roteamento aprender, e só então fechar o ouvinte |
| Tarefa exclusiva roda em duas instâncias a cada implantação | Liderança liberada antes de o trabalho parar: parar ou salvar, depois liberar |
| Processo some sem registro de desligamento | Registro estruturado das fases; alerta de término forçado |
| Espera fixa copiada de tutorial (ex.: 5 s) sem medida | Medir a propagação real e usar o valor com margem |
| Proxy acoplado sai antes da aplicação; chamadas de saída falham no fim | Coordenar ordem de saída aplicação–proxy |
| Verificação de vitalidade reinicia a instância durante a drenagem | Manter vitalidade verdadeira durante o desligamento |

## Exemplo agnóstico

Pseudocódigo do tratador de término de um serviço com ouvinte, consumidor de fila e uma tarefa exclusiva (líder). Os valores são parâmetros, não recomendações fixas.

```
# configuração (todos em segundos); o prazo cobre o pior caso
PROPAGACAO   = medida_da_cadeia_de_roteamento + margem   # ex.: 15; 0 se o gancho da plataforma já esperou
DRENAGEM_MAX = maior_trabalho_em_voo + margem            # ex.: 15; um só prazo para tudo que drena em paralelo
DEVOLUCAO    = 2                                         # todas as mensagens não concluídas, em paralelo
FECHAMENTO   = 5                                         # por dependência, fechadas em série
TELEMETRIA   = 2
PRAZO_INTERNO    = PROPAGACAO + DRENAGEM_MAX + DEVOLUCAO + 2 * FECHAMENTO + TELEMETRIA   # 15+15+2+10+2 = 44
PRAZO_PLATAFORMA = tempo_do_gancho + PRAZO_INTERNO + folga                               # 0+44+3 = 47

ao_receber(SINAL_TERMINO):
    se nao trocar_atomico(estado, de=qualquer_exceto(TERMINANDO), para=TERMINANDO):
        retornar                                # sinal repetido: não reinicia nem aborta
    fim = relogio_monotonico() + PRAZO_INTERNO
    teto(fase) = max(0, min(fase, fim - relogio_monotonico()))
    em_paralelo, ao_chegar(fim): sair(1)        # nenhuma fase travada passa daqui; não libera posse

    # 1. parar trabalho novo; continuar atendendo enquanto a retirada se propaga
    marcar_pronto(falso)
    remover_registro_de_presenca(teto=teto(1))  # em segundo plano; se falhar, o registro vence sozinho
    consumidor.parar_de_buscar()
    agendador.suspender()
    exclusivo.parar_ao_fim_da_unidade(ao_parar = liberar_lideranca)
        # salva o ponto de retomada, para e só então libera; até parar, segue renovando a posse
    dormir(teto(PROPAGACAO))

    # 2. parar de aceitar
    ouvinte.parar_de_aceitar()

    # 3. drenar tudo em paralelo contra o mesmo prazo
    fechar_ociosas(ouvinte.conexoes)
    pedir_que_nao_reutilizem(ouvinte.conexoes_ativas)   # fechamento ao fim da requisicao
    avisar_canais_persistentes(codigo="reconecte", atraso_aleatorio=0..10)
    aguardar_todos([ouvinte.requisicoes_em_voo == 0,
                    consumidor.mensagens_em_processamento == 0,
                    exclusivo.parou], ate=teto(DRENAGEM_MAX))
    para cada msg ainda em processamento, em paralelo:
        cancelar(msg); consumidor.devolver(msg, teto=teto(DEVOLUCAO))   # rejeicao explicita; sem confirmar
    se nao exclusivo.parou:
        exclusivo.cancelar()                            # posse NÃO liberada; a renovação só para com a saída
        registrar("posse mantida até vencer")           # escritas levam token de fencing: a tardia é recusada
    fechar_a_forca(ouvinte.conexoes_restantes)

    # 4. fechar dependencias (ordem inversa a da abertura), com teto
    fechar(cliente_de_fila,  teto=teto(FECHAMENTO))
    fechar(pool_de_banco,    teto=teto(FECHAMENTO))

    # 5. telemetria e saida
    registrar(fase_final, duracao, restantes)
    descarregar(telemetria, teto=teto(TELEMETRIA))
    sair(0)

# morte súbita (sem sinal): nada acima roda. A posse vence, a mensagem não confirmada
# reaparece e a idempotência absorve a repetição.
```

Teste de aceitação:

```
gerar carga continua com X requisicoes/s e Y canais persistentes
repetir N vezes: pedir termino de uma instancia e esperar a sucessora ficar pronta
medir: erros no cliente (esperado 0), reconexoes, duracao do desligamento,
       codigo de saida (esperado 0, nunca morte por sinal incondicional),
       mensagens perdidas (0) e duplicadas (tratadas por idempotencia)
```

## Referências

**Livros**

- Bilgin Ibryam, Roland Huß, *Kubernetes Patterns* (2ª ed.), cap. 5 "Managed Lifecycle" — https://www.oreilly.com/library/view/kubernetes-patterns/9781492050278/ch05.html (acesso ao texto negado pela editora, resposta 403; o resultado de busca confirmou só o título e a abertura do capítulo) (não aberto: citado por conhecimento consolidado) — embasa: sinal de término, prazo de carência e ganchos de ciclo de vida como contrato com a plataforma; a regra é confirmada pela documentação aberta abaixo.
- Marko Lukša, Kevin Conner, *Kubernetes in Action* (2ª ed.), capítulo sobre ciclo de vida de pods e término — consulta à ficha da editora e prévia de metadados em https://www.manning.com/books/kubernetes-in-action-second-edition e em https://www.google.com/books/feeds/volumes?q=%22SIGTERM%22+%22grace+period%22+%22Kubernetes+in+Action%22 (só trechos curtos sobre prazo de carência e sinal; texto do capítulo não aberto: citado por conhecimento consolidado) — embasa: relação entre sinal de término, prazo de carência e morte incondicional.
- Michael T. Nygard, *Release It!* (2ª ed.) — (não aberto: citado por conhecimento consolidado), padrões de estabilidade e de implantação sem interrupção — embasa: a necessidade de que clientes tolerem fechamento e retentem; confirmado pelas fontes abertas abaixo.

**Artigos/papers**

- (nenhum utilizado)

**Blogs**

- LearnKube (antes learnk8s.io), "Graceful shutdown and zero downtime deployments in Kubernetes" — https://learnkube.com/graceful-shutdown — embasa: corrida entre retirada do endpoint e sinal, espera de propagação no gancho, prazo de carência, limites de prazos longos e padrão de manter o conjunto antigo até esvaziar.
- Google Cloud Blog, "Kubernetes best practices: terminating with grace" — https://cloud.google.com/blog/products/containers-kubernetes/kubernetes-best-practices-terminating-with-grace — embasa: sequência de término e recomendações de tratar o sinal e dimensionar o prazo (a descrição de paralelismo gancho/sinal é a posição minoritária da nota em Decisões).
- Encore, "Graceful shutdown for containers" — https://encore.dev/articles/graceful-shutdown-containers — embasa: ordem parar de aceitar, concluir, fechar bancos e filas, não confirmar mensagens inacabadas, prazo interno menor que o da plataforma, teste sob carga.
- The Twelve-Factor App, fator IX "Disposability" — https://12factor.net/disposability — embasa: web conclui requisições em curso e sai; worker devolve o trabalho à fila; tarefas reentrantes; robustez a morte súbita.

**Sites/guias de referência**

- Kubernetes, "Pod Lifecycle" — https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/ — embasa: resumo do ciclo de vida, sinal de término e prazo de carência; a sequência detalhada está na página abaixo.
- Kubernetes, "Termination of Pods" — https://kubernetes.io/docs/concepts/workloads/pods/pod-termination/ — embasa: gancho de pré-término antes do sinal, prazo de carência padrão, morte incondicional, e retirada do destino iniciada pelo plano de controle ao mesmo tempo que o desligamento local.
- Kubernetes, "Container Lifecycle Hooks" — https://kubernetes.io/docs/concepts/containers/container-lifecycle-hooks/ — embasa: gancho de pré-término bloqueia o envio do sinal, mesmo orçamento do prazo de carência, ação de espera executada pelo agente da plataforma, falha do gancho mata o contêiner.
- Kubernetes, "Explore Termination Behavior for Pods And Their Endpoints" — https://kubernetes.io/docs/tutorials/services/pods-and-endpoint-termination-flow/ — embasa: condições de endpoint em término ("pronto" falso, "servindo", "terminando") para drenagem por clientes de roteamento.
- AWS Prescriptive Guidance, "Configure container lifecycle hooks" — https://docs.aws.amazon.com/prescriptive-guidance/latest/ha-resiliency-amazon-eks-apps/lifecycle-hooks.html — embasa: avisos e recusas na corrida entre sinal e atualização de regras de rede, uso do gancho com espera para ajustar à latência de atualização de entrada/malha, morte incondicional ao fim do prazo.
- Envoy, "Draining" — https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/operations/draining — embasa: drenagem em proxy, fechamento de conexões HTTP (cabeçalho de fechamento, aviso de saída em HTTP/2), conexões promovidas não recebem o aviso, drenagem gradual com probabilidade crescente.
