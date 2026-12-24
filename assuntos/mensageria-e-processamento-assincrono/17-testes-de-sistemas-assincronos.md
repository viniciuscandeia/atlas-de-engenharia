---
assunto: mensageria-e-processamento-assincrono
topico: testes-de-sistemas-assincronos
resumo: "Como verificar consumidores e produtores de mensagens: cenários de falha de entrega, espera por condição, broker real × substituto, tempo controlável e replay de workflows."
quando_ler: "ao escrever ou revisar testes de consumidores, produtores, tarefas agendadas ou workflows duráveis, ou ao decidir entre broker real e substituto em memória nos testes"
relacionados: [mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas, mensageria-e-processamento-assincrono/14-agendamento-de-tarefas, mensageria-e-processamento-assincrono/15-workflows-de-longa-duracao-e-execucao-duravel, testes-e-qualidade]
---
# Verificação de comportamento em fluxos assíncronos

## Conceitos

**Problema.** Código que consome e publica mensagens roda sob entrega com duplicata, reordenação, atraso, perda e reinício do processo. Um teste que só envia uma mensagem e confere o efeito exercita o caminho feliz de uma semântica que o sistema real não garante. Ver [semânticas de entrega](./04-semanticas-de-entrega-e-confirmacao.md).

**Três eixos de incerteza.**

- *Entrega*: o que o intermediário pode fazer com a mensagem (duplicar, reordenar, atrasar, perder, reentregar após falha).
- *Tempo*: quando o efeito aparece (não há ponto de retorno que indique "terminou") e quando disparam temporizadores e agendamentos.
- *Fidelidade do ambiente*: quanto o intermediário de teste se comporta como o de produção.

**Espera por condição.** Em vez de pausar por um tempo fixo, o teste consulta periodicamente uma condição observável (linha gravada, mensagem publicada, contador) e retorna assim que ela vale; falha com um limite máximo e uma mensagem que diz o que não ocorreu. A pausa fixa é sempre longa demais (suíte lenta) ou curta demais (teste instável).

**Substituto em memória.** Implementação local da interface de envio e recebimento, sem rede, sem persistência, sem política real de confirmação e reentrega. É rápido e determinístico, mas só reproduz o que o autor do substituto modelou.

**Tempo controlável.** Relógio injetado ou ambiente de teste que avança o tempo virtualmente, de modo que um temporizador de dias dispare em milissegundos. Vale para agendadores e para workflows duráveis (ver [agendamento](./14-agendamento-de-tarefas.md) e [workflows duráveis](./15-workflows-de-longa-duracao-e-execucao-duravel.md)).

**Replay de workflow.** Reexecutar o código atual de um workflow contra o histórico de eventos gravado de execuções reais. Se o código gera comandos diferentes dos que o histórico registra (não determinismo), o replay falha. É a verificação de que uma mudança de código não quebra execuções em andamento.

**Mensagem de teste em produção.** Padrão clássico: injetar mensagens marcadas por cabeçalho no fluxo real, separar os resultados na saída e compará-los com o esperado. Complementa monitoramento de vivacidade, que não prova correção do que é produzido.

**Fora de escopo.** Pirâmide e estratégia de teste em geral e testes de contrato de mensagens: [testes-e-qualidade](../testes-e-qualidade/). Injeção de falhas em produção: [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/). Verificação formal: [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/).

## Regras

1. **DEVE** exercitar todo consumidor contra a matriz mínima de falhas de entrega: (a) mesma mensagem duas ou mais vezes; (b) mensagens fora de ordem dentro da mesma chave; (c) mensagem atrasada que chega depois de outra mais nova da mesma entidade; (d) mensagem que nunca chega; (e) falha no meio do processamento, depois do efeito e antes da confirmação; (f) falha antes do efeito; (g) reinício do consumidor com mensagem em voo; (h) mensagem malformada ou venenosa. Porque: são exatamente as condições que a entrega "pelo menos uma vez" permite.
2. **DEVE** afirmar sobre o estado final observável (efeitos no armazenamento, mensagens publicadas, contadores), não sobre o número de chamadas internas. Porque: o estado é o contrato; chamadas internas mudam em refatoração.
3. **DEVE** testar idempotência comparando o estado após N entregas com o estado após 1 entrega. Porque: "não explodiu" não prova ausência de efeito duplicado. Ver [consumidores idempotentes](./06-consumidores-idempotentes-e-deduplicacao.md).
4. **DEVE** simular a falha entre efeito e confirmação injetando erro no ponto exato (após gravar, antes de confirmar) e deixando o intermediário reentregar. Porque: é a janela que gera duplicata real, e só a reentrega real prova que o consumidor sobrevive a ela.
5. **DEVE** usar espera por condição com limite máximo e mensagem de falha descritiva em todo teste que cruze fronteira assíncrona. Porque: elimina pausas fixas e instabilidade.
6. **DEVE** definir o limite máximo da espera com folga sobre o pior caso do ambiente de integração contínua e nunca usá-lo como medida de desempenho. Porque: limite apertado vira instabilidade em máquina lenta; desempenho se mede em teste próprio.
7. **DEVE** provar a ausência de efeito (mensagem descartada, duplicata ignorada) esperando um sinal positivo posterior, como uma mensagem sentinela enviada depois e processada, e só então conferindo que o efeito indevido não ocorreu. A sentinela só vale se o consumidor a processa depois da mensagem sob teste: mesma chave de ordenação, processamento serial por chave e nenhum desvio para retentativa com atraso. Nos demais casos, espere um sinal terminal da própria mensagem (registro de processada ou descartada, confirmação observada no intermediário, entrada na fila de falhas). Porque: esperar por algo que não deve acontecer só pode ser feito por pausa fixa; a sentinela dá um ponto de sincronização.
8. **DEVE** isolar dados por teste (chaves, tópicos, filas ou prefixos únicos, correlation id próprio). Porque: mensagens remanescentes de um teste contaminam o seguinte e geram falhas que dependem da ordem de execução.
9. **DEVE** executar uma suíte de integração contra o tipo real de intermediário usado em produção, em ambiente efêmero e descartável, para os cenários em que confirmação, reentrega, ordem por partição, retenção ou atraso sejam parte do comportamento sob teste. Porque: substitutos em memória escondem exatamente esses defeitos.
10. **DEVE** usar tempo injetável (relógio abstrato, ambiente de tempo virtual) em qualquer código com temporizador, expiração, agendamento, backoff ou prazo. Porque: esperar o tempo real torna o teste lento ou impraticável, e o relógio de parede torna o teste não determinístico.
11. **DEVE** expressar retentativas e backoff em termos do relógio injetado e verificar a sequência de tentativas e intervalos com tempo virtual. Porque: o teste deve conferir a política (crescimento do limite, teto e aleatoriedade, com a fonte aleatória também injetada), não esperar que ela transcorra. Ver [retentativas](./08-retentativas-no-consumidor-e-mensagens-venenosas.md).
12. **DEVE**, para workflows duráveis, executar replay do código modificado contra históricos reais representativos (abertos e fechados) em integração contínua, e falhar a construção com qualquer divergência. Porque: mudança incompatível com execuções em andamento só aparece quando elas são retomadas, em produção.
13. **DEVE** selecionar para replay os históricos dos tipos de workflow afetados pela mudança, incluindo caminhos raros (compensação, cancelamento, timeout, retentativa). Porque: replay só cobre os caminhos presentes no histórico.
14. **DEVERIA** manter um pequeno conjunto de históricos gravados e versionados como fixtures, além dos baixados do ambiente real. Porque: protegem caminhos raros contra regressão mesmo quando o ambiente não os contém mais.
15. **DEVERIA** testar atividades e passos de workflow isoladamente, com contexto simulado, e o workflow com atividades substituídas por implementações de mesma assinatura. Porque: separa lógica de orquestração (determinística) de efeitos (não determinísticos).
16. **DEVERIA** verificar a política de confirmação do consumidor: confirma só depois do efeito durável; em erro transitório não confirma; em erro permanente encaminha para tratamento de venenosa. Porque: a posição da confirmação define se a falha causa perda ou duplicata. Ver [DLQ](./09-dead-letter-queue-e-reprocessamento.md).
17. **DEVERIA** testar ordem por chave com várias partições e vários consumidores concorrentes e não apenas com um consumidor. Porque: ordem só é garantida dentro da unidade de ordenação; com um consumidor o defeito não aparece. Ver [particionamento e ordem](./07-particionamento-ordem-e-grupos-de-consumidores.md).
18. **DEVERIA** repetir testes concorrentes e de reordenação com sementes aleatórias registradas e reprodutíveis. Porque: falha encontrada com semente desconhecida não pode ser reproduzida nem corrigida com confiança.
19. **DEVERIA**, ao injetar falha no intermediário (partição, queda de nó), classificar cada escrita como confirmada ou não e conferir no fim que toda confirmada sobreviveu; escritas não confirmadas que aparecem são contadas à parte. Porque: perda só existe para o que foi confirmado ao cliente; é a única definição verificável de perda.
20. **DEVERIA** marcar mensagens de teste enviadas ao fluxo real por campo de cabeçalho, nunca por valor especial no dado de negócio. Porque: valores especiais alteram a semântica dos dados e vazam para consumidores reais.
21. **EVITAR** pausa fixa (`dormir(2s)`) como sincronização. Porque: é a causa dominante de instabilidade e de suíte lenta.
22. **EVITAR** substituto em memória como única evidência de correção de confirmação, reentrega, ordem ou persistência. Porque: o substituto implementa o que o autor imaginou, não o contrato do intermediário.
23. **EVITAR** compartilhar um intermediário de teste de longa duração entre suítes sem isolamento. Porque: estado residual produz falhas não reproduzíveis.
24. **EVITAR** relógio de parede dentro de lógica testável (`agora()` global). Porque: impede avançar o tempo e fixar o resultado.
25. **EVITAR** afirmar que a ausência de falhas em N execuções comprova corretude concorrente. Porque: testes por injeção de falhas encontram defeitos, não provam sua ausência.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Lógica de negócio do consumidor sem dependência de semântica do intermediário | Teste unitário chamando o tratador diretamente com a mensagem | Teste de integração com intermediário |
| Comportamento depende de confirmação, reentrega, ordem por partição, retenção, atraso ou transação | Intermediário real, efêmero e isolado | Substituto em memória aceitável |
| Intermediário real é pesado demais para todo teste | Suíte rápida com substituto + suíte menor com broker real em CI, cobrindo a matriz de falhas | Broker real em tudo |
| Teste precisa esperar efeito assíncrono | Espera por condição com limite máximo | Se a condição não é observável, expor um ponto de observação (evento, contador, tabela) |
| Teste precisa provar que algo não ocorreu | Com ordem serial por chave, enviar sentinela posterior na mesma chave, esperar por ela, então conferir ausência; sem essa ordem, esperar o sinal terminal da própria mensagem | Pausa fixa curta só como último recurso, documentada |
| Código usa temporizador, expiração ou backoff | Relógio injetado e tempo virtual | Se a plataforma não oferece relógio controlável, encapsular o tempo atrás de interface própria |
| Agendador externo já mantém o tempo | Testar a lógica da tarefa direta e a configuração do agendamento (expressão de periodicidade, fuso) com tempo virtual | Testar o agendador de produção em ambiente de integração para disparo real |
| Workflow durável tem execuções em andamento e vai mudar | Replay de históricos reais em CI antes do merge | Sem execuções em andamento, replay ainda protege regressões de determinismo |
| Replay falha por não determinismo | Introduzir versionamento do código do workflow (ramificação por versão) e reexecutar replay | Se todas as execuções antigas terminaram, aposentar histórico e remover ramo |
| Mudança altera o formato de mensagens em trânsito | Teste de contrato (ver [apis-e-contratos](../apis-e-contratos/)) | Fora deste tópico |
| Precisa verificar a saúde de um componente em produção | Mensagem de teste marcada por cabeçalho com verificador de saída | Heartbeat apenas prova vivacidade, não correção |
| Precisa de confiança sobre perda sob falha do intermediário | Teste de injeção de falha com contagem de confirmadas × sobreviventes | Documentar a configuração de durabilidade e confiar no fornecedor com monitoramento em produção |

> Nota (posição minoritária): há quem defenda broker real em todos os testes de consumidor, descartando substitutos. A posição dominante, adotada aqui, é híbrida: substituto para lógica e velocidade, broker real para os cenários em que o contrato do intermediário é o objeto do teste. Outra posição minoritária prefere esperar por condição com intervalos de consulta exponenciais; a fixa de poucas dezenas de milissegundos é suficiente na maioria dos casos e mais simples de raciocinar.

> Nota (posição minoritária): o replay de workflows é descrito pela documentação do fornecedor como suficiente para detectar incompatibilidade determinística, mas não valida a semântica de negócio da mudança: continua sendo necessário teste funcional do novo comportamento.

## Checklist

**Ao planejar**

- [ ] Listar para cada consumidor a matriz de falhas (duplicata, reordenação, atraso, perda, falha no meio, reinício, venenosa) e o resultado esperado em cada uma.
- [ ] Decidir quais cenários exigem intermediário real e quais bastam com substituto; registrar o motivo.
- [ ] Definir como cada teste observa o efeito (condição consultável, sentinela, evento de teste).
- [ ] Definir a fonte de tempo injetável para código com temporizador ou agendamento.
- [ ] Prever isolamento de dados por teste (chaves, tópicos, prefixos).
- [ ] Para workflows duráveis, definir a origem dos históricos de replay e o passo de CI que os baixa.
- [ ] Definir limite máximo de espera com folga para o ambiente de CI mais lento.

**Ao revisar**

- [ ] Há alguma pausa fixa? Substituir por espera por condição.
- [ ] Testes de duplicata comparam estado final entre 1 e N entregas?
- [ ] Existe teste da falha entre efeito e confirmação com reentrega real?
- [ ] Existe teste de reordenação por chave e de mensagem atrasada?
- [ ] Testes de ausência usam sentinela na mesma chave ou o sinal terminal da própria mensagem?
- [ ] Testes de ordem usam mais de um consumidor ou partição?
- [ ] Cenários dependentes de contrato do intermediário rodam contra broker real?
- [ ] Temporizadores e backoff rodam em tempo virtual?
- [ ] Mudança em workflow durável passou por replay de históricos representativos, incluindo caminhos raros?
- [ ] Testes são independentes entre si (podem rodar em qualquer ordem e em paralelo)?
- [ ] Sementes aleatórias estão registradas na saída do teste?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| `dormir(N)` após publicar e antes de afirmar | Espera por condição com limite máximo |
| Teste passa sozinho e falha em CI ou em paralelo | Isolar dados, remover estado compartilhado, aumentar folga do limite |
| Só existe teste do caminho feliz do consumidor | Aplicar a matriz de falhas de entrega |
| Teste de idempotência chama o tratador uma vez | Entregar N vezes e comparar o estado com 1 entrega |
| Consumidor testado só com substituto em memória e defeito de confirmação ou ordem apareceu em produção | Suíte com broker real efêmero para esses cenários |
| Teste de ausência passa porque a conferência rodou antes do processamento | Sentinela posterior na mesma chave, ou sinal terminal da própria mensagem |
| Teste de agendamento dura o tempo real do intervalo | Relógio injetado ou tempo virtual |
| Backoff validado por esperar a soma dos atrasos | Verificar a sequência de intervalos em tempo virtual |
| Afirmações sobre contagem de chamadas ao serviço de mensagens simulado | Afirmar sobre o estado final observável |
| Mudança em workflow durável é publicada sem replay | Passo de CI com replay e falha obrigatória |
| Histórico de replay baixado só de execuções recentes e bem-sucedidas | Incluir execuções abertas, longas e com compensação |
| Substituto em memória reentrega automaticamente sem política real (ou nunca reentrega) | Registrar suas limitações e cobrir reentrega no teste com broker real |
| Mensagens de teste em fluxo real usam número de pedido fixo | Marcar por cabeçalho e separar na saída |
| Falha intermitente "resolvida" com repetição automática do teste | Achar a corrida; repetição só mascara, mantê-la fora da suíte principal |
| Teste de perda sob falha conta mensagens lidas sem separar confirmadas | Classificar cada escrita e comparar confirmadas × sobreviventes |

## Exemplo agnóstico

Pseudocódigo. Fixture de intermediário real efêmero, relógio injetável, espera por condição, sentinela e falha entre efeito e confirmação.

```
// ---------- utilitário ----------
funcao esperar_ate(condicao, maximo = 15s, intervalo = 50ms, descricao):
    limite = relogio_real.agora() + maximo
    enquanto relogio_real.agora() < limite:
        se condicao(): retornar
        dormir(intervalo)              // consulta periódica, nunca espera total
    falhar("condição não satisfeita em " + maximo + ": " + descricao)

// ---------- fixture ----------
antes_de_todos:
    broker = subir_broker_efemero()    // mesmo tipo de produção, descartável
por_teste:
    prefixo = id_unico()
    fila_entrada = broker.criar_fila(prefixo + "-entrada")
    fila_saida   = broker.criar_fila(prefixo + "-saida")
    banco = banco_limpo()
    relogio = RelogioVirtual(inicio = T0)
    aleatorio = GeradorAleatorio(semente = 42)           // semente registrada na saída do teste
    consumidor = Consumidor(broker, banco, relogio, aleatorio, fila_entrada, fila_saida)
    consumidor.iniciar()

// ---------- 1. duplicata ----------
teste "mensagem duplicada produz o mesmo estado que uma entrega":
    m = mensagem(id = "m1", entidade = "E1", tipo = "creditar", valor = 10)
    publicar(fila_entrada, m)
    publicar(fila_entrada, m)
    publicar(fila_entrada, m)
    publicar(fila_entrada, sentinela(entidade = "E1"))
    esperar_ate(() => banco.processou_sentinela("E1"), "sentinela processada")
    afirmar banco.saldo("E1") == 10
    afirmar contar(fila_saida, tipo = "creditado", id = "m1") == 1

// ---------- 2. reordenação e atraso ----------
teste "versão antiga que chega depois da nova não sobrescreve":
    publicar(fila_entrada, atualizar(entidade = "E1", versao = 2, nome = "novo"))
    publicar(fila_entrada, atualizar(entidade = "E1", versao = 1, nome = "velho"))
    publicar(fila_entrada, sentinela(entidade = "E1"))
    esperar_ate(() => banco.processou_sentinela("E1"), "sentinela processada")
    afirmar banco.ler("E1").nome == "novo"

// ---------- 3. falha entre efeito e confirmação ----------
teste "falha após gravar e antes de confirmar é seguida de reentrega sem efeito duplicado":
    consumidor.injetar_falha(ponto = "apos_efeito_antes_confirmar", vezes = 1)
    publicar(fila_entrada, mensagem(id = "m2", entidade = "E2", tipo = "creditar", valor = 5))
    esperar_ate(() => broker.confirmadas(fila_entrada) >= 1, "mensagem confirmada após reentrega")
    afirmar banco.saldo("E2") == 5                       // efeito ocorreu uma única vez
    afirmar broker.entregas_de("m2") >= 2                // reentrega aconteceu de fato

// ---------- 4. reinício com mensagem em voo ----------
teste "reinício do consumidor não perde mensagem":
    consumidor.pausar_no_meio_de("m3")                   // mensagem recebida, não confirmada
    consumidor.encerrar_abruptamente()
    novo = Consumidor(broker, banco, relogio, aleatorio, fila_entrada, fila_saida)
    novo.iniciar()
    esperar_ate(() => banco.existe_efeito("m3"), "m3 processada após reinício")

// ---------- 5. venenosa ----------
teste "mensagem malformada vai para a fila de falhas sem bloquear a seguinte":
    publicar_bruto(fila_entrada, bytes_invalidos())
    publicar(fila_entrada, mensagem(id = "m4", entidade = "E4", tipo = "creditar", valor = 1))
    esperar_ate(() => banco.existe_efeito("m4"), "mensagem válida processada")
    esperar_ate(() => contar(fila_de_falhas(fila_entrada)) == 1, "venenosa isolada")

// ---------- 6. tempo virtual: backoff ----------
teste "tentativas seguem a política de backoff":
    servico_externo.falhar_proximas(4)
    publicar(fila_entrada, mensagem(id = "m5", ...))
    intervalos = []
    repetir 4 vezes:
        esperar_ate(() => consumidor.tentativas_registradas > intervalos.tamanho, "nova tentativa")
        intervalos.adicionar(consumidor.ultimo_atraso_agendado)
        relogio.avancar(consumidor.ultimo_atraso_agendado)   // sem espera real
    para n em 0..3:                                      // jitter total: base = 1s, teto = 30s
        afirmar 0 <= intervalos[n] <= minimo(30s, 1s * 2^n)
    afirmar nem_todos_iguais_ao_limite(intervalos)       // a aleatoriedade está ligada

// ---------- 7. tempo virtual: agendamento ----------
teste "tarefa diária dispara uma vez por dia":
    agendador = Agendador(relogio, banco)
    agendador.registrar("fechamento", periodicidade = "diaria 02:00")
    relogio.avancar_ate(T0 + 3 dias)
    afirmar banco.execucoes("fechamento") == 3

// ---------- 8. replay de workflow durável (CI) ----------
passo_de_ci "replay":
    tipos = tipos_de_workflow_afetados(diff)
    historicos = baixar_historicos(tipos, abertos = verdadeiro, fechados = verdadeiro, amostra = representativa)
              + carregar_fixtures_versionadas("historicos/")
    para cada h em historicos:
        resultado = reexecutar(codigo_atual, h)
        se resultado.nao_deterministico: registrar_falha(h.id, resultado.comando_divergente)
    se houve_falha: falhar_construcao()

// ---------- 9. perda sob falha do intermediário (teste dedicado, não na suíte rápida) ----------
teste_de_falha "toda escrita confirmada sobrevive à partição":
    confirmadas, nao_confirmadas = [], []
    para i em 1..1000:
        resultado = produtor.enviar_sincrono(i, exigir_confirmacao_total = verdadeiro)
        (resultado.ok ? confirmadas : nao_confirmadas).adicionar(i)
        se i == 300: rede.isolar(lider_atual())
        se i == 600: rede.isolar_totalmente(lider_atual()); aguardar_eleicao()
    rede.restaurar()
    lidas = ler_tudo(topico)
    perdidas = confirmadas - lidas
    afirmar perdidas.vazio()
    registrar(nao_confirmadas intersecao lidas)          // reportado à parte
```

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, capítulo System Management, padrão Test Message — https://www.enterpriseintegrationpatterns.com/patterns/messaging/TestMessage.html — embasa: mensagens de teste marcadas por cabeçalho no fluxo real, verificador de saída, complemento de heartbeat.
- Chris Richardson, *Microservices Patterns*, capítulos 9 e 10 (testes) — https://microservices.io/book e https://www.manning.com/books/microservices-patterns — embasa: apenas a existência do capítulo e a menção a testes de componente e de contrato; o texto dos capítulos não foi aberto (não aberto: citado por conhecimento consolidado). A regra de isolar o serviço com dublês de teste foi confirmada na página do padrão em https://microservices.io/patterns/testing/service-component-test.html.

**Artigos/papers**

- (nenhum aberto)

**Blogs**

- Kyle Kingsbury (Aphyr), "Jepsen: Kafka" — https://aphyr.com/posts/293-jepsen-kafka — embasa: metodologia de injeção de partição, classificação de escritas em confirmadas × não confirmadas e definição de perda (confirmada e ausente na leitura final).

**Sites/guias de referência**

- Documentação do Temporal, "Testing suite" (Python) — https://docs.temporal.io/develop/python/testing-suite — embasa: avanço automático de temporizadores em ambiente de teste, substituição de atividades por implementações de mesma assinatura, replay de históricos em CI com falha obrigatória, determinismo, tempo global por instância do ambiente.
- Documentação do Testcontainers, módulo Kafka — https://java.testcontainers.org/modules/kafka/ — embasa: subir um broker real de nó único efêmero dentro do teste e ressalvas de configuração de listeners em cenários multi-rede.
- Awaitility, "Usage" — https://github.com/awaitility/awaitility/wiki/Usage — embasa: espera por condição com limite máximo, intervalo de consulta configurável, exceção de timeout descritiva, trocar pausa fixa por condição.
- microservices.io, Testing e Service Component Test — https://microservices.io/testing/index.html — embasa: substituição de serviços invocados por dublês para testes rápidos, e o risco de os dublês divergirem do comportamento real.
