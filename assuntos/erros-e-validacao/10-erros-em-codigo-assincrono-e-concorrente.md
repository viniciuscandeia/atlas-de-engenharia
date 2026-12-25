---
assunto: erros-e-validacao
topico: erros-em-codigo-assincrono-e-concorrente
resumo: "Como garantir que erros de trabalho que não roda na pilha de quem o iniciou sejam observados, agregados, distinguidos de cancelamento e prazo, e preservem causa e contexto."
quando_ler: "ao projetar ou revisar tarefas em segundo plano, promessas/futuros, fan-out paralelo, callbacks, fluxos assíncronos ou qualquer código que dispara trabalho e não espera por ele no mesmo ponto"
relacionados: [erros-e-validacao/04-mecanismos-de-sinalizacao-de-erros, erros-e-validacao/06-design-de-tipos-e-codigos-de-erro, erros-e-validacao/07-propagacao-traducao-e-contexto-entre-camadas, erros-e-validacao/08-pontos-de-tratamento-e-estrategias-de-recuperacao, erros-e-validacao/09-limpeza-de-recursos-e-garantias-de-seguranca-a-excecoes, erros-e-validacao/11-falha-parcial-em-operacoes-em-lote, erros-e-validacao/20-registro-e-agregacao-de-erros, concorrencia-e-estado, resiliencia-e-tolerancia-a-falhas, mensageria-e-processamento-assincrono, observabilidade-e-operacao]
---
# Erros em código assíncrono e concorrente

## Conceitos

**O problema central: o erro não tem para onde subir.** Em código síncrono, uma falha sobe pela pilha de chamadas até o primeiro tratador. Em código assíncrono ou concorrente, o trabalho roda em outra pilha, em outro momento e, às vezes, em outro processo. Quando ele falha, a pilha de quem o iniciou já seguiu adiante ou terminou. Sem um mecanismo explícito que ligue a falha a alguém, o erro é descartado, e o sistema segue "saudável" com o trabalho não feito.

**Erro observado e não observado.** Um erro é *observado* quando algum código o consumiu (aguardou o resultado, anexou um tratador, leu o campo de falha). É *não observado* quando a tarefa falhou e ninguém olhou. Erro não observado é o modo de falha dominante deste tópico: não há exceção na tela, não há log, não há métrica. Os runtimes reagem de formas diferentes (ignorar, registrar, derrubar o processo, disparar um gancho global), e cabe ao desenho do sistema não depender disso.

**Quatro modelos de entrega do erro ao dono.**

| Modelo | Como o erro chega ao dono | Risco típico |
|---|---|---|
| Resultado de uma promessa/futuro | Quando alguém aguarda (ou consulta) o resultado | Ninguém aguarda: erro perdido |
| Escopo estruturado (tarefas filhas presas a um escopo pai) | O escopo só termina quando todas as filhas terminam; o erro de qualquer filha é relançado no pai | Exige disciplina: tarefa lançada fora de escopo foge da garantia |
| Supervisão por vínculo (processos isolados com sinais de saída; um supervisor observa) | Sinal de término com motivo enviado a quem está ligado ou monitorando | Falha sem supervisor ligado some; reiniciar sem limite mascara o defeito |
| Callback de erro / gancho global | Função registrada é chamada na falha | Esquecer o callback; erro no próprio callback; perda de causalidade |

**Duas classes de falha dentro da tarefa.** Seguindo a distinção de [taxonomia](./02-taxonomia-de-erros.md): *erro esperado* (entrada inválida, indisponibilidade de dependência) é dado, e o chamador decide; *defeito* (invariante violada, estado inesperado) indica que o estado compartilhado pode estar corrompido. A diferença pesa mais aqui, porque derrubar uma tarefa que compartilha memória com outras não isola o dano. A posição dominante em desenhos tolerantes a falha: isolar por processo/ator e deixar a unidade com defeito terminar, em vez de tentar continuar com estado suspeito (ver [fail fast](./03-fail-fast-assercoes-e-programacao-defensiva.md)).

**Cancelamento e estouro de prazo não são defeitos.** Cancelamento é uma decisão de quem detém a tarefa (usuário desistiu, irmã falhou, escopo encerrou). Estouro de prazo é uma condição do ambiente. Ambos são *terminações previstas* que precisam ser propagadas para interromper o trabalho e liberar recursos, mas não indicam bug no código da tarefa e não devem disparar alerta, retentativa cega nem contagem de taxa de erro como se fossem falhas. O mecanismo de propagação costuma reaproveitar o canal de exceções, o que cria o risco inverso: um tratador genérico "captura tudo" engole o cancelamento e a tarefa não para.

**Múltiplos erros simultâneos.** N operações paralelas podem falhar ao mesmo tempo, com causas independentes. A maioria dos canais de erro carrega um erro por vez. Há três respostas: (a) *primeira falha vence* e as demais são descartadas ou anexadas como secundárias; (b) *erro composto* que contém todos os erros e permite tratar por tipo; (c) *resultado por item* (sem erro composto: cada operação devolve sucesso ou falha, ver [falha parcial em lote](./11-falha-parcial-em-operacoes-em-lote.md)). O erro composto é um conjunto não ordenado de falhas independentes e é diferente de causa encadeada (A causou B): confundir os dois destrói a causalidade.

**Rastro e contexto se perdem nas fronteiras.** A pilha de chamadas de uma tarefa termina na raiz da tarefa, e não no código que a criou. Ao capturar a falha em um ponto e relançá-la em outro, o rastro original se perde, a menos que seja preservado explicitamente (causa encadeada, rastro capturado no ponto de criação, identificador de correlação). Ver [propagação e contexto](./07-propagacao-traducao-e-contexto-entre-camadas.md).

## Regras

1. **DEVE** garantir que toda tarefa iniciada tenha um dono que observe seu resultado ou erro (aguardar, anexar tratador, ou pertencer a um escopo que aguarde). Tarefa "dispare e esqueça" só é aceitável se o próprio corpo da tarefa tiver tratador de topo que registra e sinaliza a falha. Porque: erro não observado é erro perdido, e o sistema continua aparentando saúde.
2. **DEVE** instalar um tratador de último recurso por contexto de execução (tarefa raiz, thread de pool, laço de eventos, processo) que registre com contexto e, conforme a política, encerre o processo ou a unidade isolada. Porque: é a rede de segurança para o que escapou das regras 1 e 3; hoje ele é o único registro de falhas silenciosas.
3. **DEVE** retornar (ou aguardar) a promessa/futuro em cada elo de uma cadeia assíncrona. Chamada assíncrona cujo resultado é descartado ("flutuante") rejeita sem que a cadeia perceba. Porque: o tratador no fim da cadeia só vê o que está encadeado.
4. **DEVE** preferir escopo estruturado: tarefas filhas não sobrevivem ao escopo que as criou, e o escopo só conclui depois que todas as filhas terminaram (com sucesso, erro ou cancelamento). Detalhes do modelo em [concorrência estruturada](../concorrencia-e-estado/). Porque: é a única forma que dá, por construção, propagação de erro ao pai e ausência de tarefas órfãs.
5. **DEVE** cancelar as tarefas irmãs quando uma filha falha de forma irrecuperável, e **DEVE** aguardar o término delas (incluindo a limpeza) antes de relançar o erro no pai. Porque: o pai não pode desenrolar a pilha enquanto ramos filhos ainda rodam e usam seus recursos.
6. **DEVE** tratar cancelamento e estouro de prazo como categorias próprias, distintas de falha: tipo ou estado dedicado, nunca mensagem de texto; não contam na taxa de erro; não disparam alerta de defeito. Porque: misturá-los gera alarme falso e retentativa de algo que o chamador queria parar.
7. **DEVE** deixar o cancelamento propagar: tratadores genéricos que capturam "qualquer erro" **DEVEM** reemitir o sinal de cancelamento ou excluí-lo do filtro. Porque: engolir o cancelamento deixa a tarefa rodando e invalida o encerramento ordenado.
8. **DEVE** executar a limpeza de recursos também no caminho de cancelamento e de prazo, e a limpeza **DEVE** ser protegida de novo cancelamento enquanto roda, com prazo próprio. Ver [limpeza de recursos](./09-limpeza-de-recursos-e-garantias-de-seguranca-a-excecoes.md). Porque: cancelar sem liberar vaza conexões, travas e arquivos; limpeza cancelável não termina.
9. **DEVE** representar falhas simultâneas sem perdê-las: erro composto com acesso a todos os erros filhos, ou (primeira falha + demais anexadas como secundárias), ou resultado por item. Silenciar as demais é decisão explícita e registrada, não efeito colateral. Porque: o erro descartado costuma ser a causa raiz ou o dado de diagnóstico que faltava.
10. **DEVE** permitir tratar erro composto *por tipo* (separar o que se sabe tratar do que não se sabe), repropagando o restante intacto, e achatar composições aninhadas antes de iterar. Porque: sem filtragem por tipo, o chamador recorre a "capturar tudo" ou a inspecionar o primeiro filho.
11. **DEVE** preservar causa e contexto ao cruzar a fronteira assíncrona: manter o erro original como causa, anexar identificador de correlação/operação, nome da tarefa e, quando barato, o ponto de criação da tarefa. Porque: a pilha da tarefa não mostra quem a pediu.
12. **DEVE** definir, antes de implementar, a política para falha em N operações paralelas (ver tabela em Decisões): falhar tudo, falhar rápido e cancelar o resto, tolerar parcial, ou aguardar todas e reportar. Porque: o comportamento padrão da primitiva de composição raramente é o que o requisito pede.
13. **DEVERIA** distinguir, no tratador de topo, defeito (violação de invariante, estado inesperado) de falha esperada: defeito encerra a unidade isolada (ou o processo, se não houver isolamento), falha esperada vira resultado ou motivo de retentativa. Porque: seguir em frente após defeito em memória compartilhada propaga corrupção.
14. **DEVERIA** usar isolamento de falha (processo, ator, ou unidade com estado próprio e comunicação por mensagem) e supervisão fora da unidade que falha, com política de reinício limitada (intensidade máxima em janela de tempo) e escalonamento ao supervisor superior. Porque: o código de trabalho fica sem defensividade, o código de recuperação é genérico e reinício ilimitado transforma defeito em laço infinito.
15. **DEVERIA** propagar o prazo e o sinal de cancelamento como parâmetro explícito de contexto por toda a cadeia de chamadas assíncronas, e verificá-lo em pontos de suspensão e em laços longos. A estratégia de prazos como resiliência está em [resiliência](../resiliencia-e-tolerancia-a-falhas/). Porque: cancelamento é cooperativo; sem pontos de verificação, a tarefa só para quando termina por conta própria.
16. **DEVERIA** distinguir "abortado pelo ambiente" de "falhou por causa própria" ao decidir o que é erro de quem: o erro de uma irmã cancelada por causa de outra falha é consequência, e não deve aparecer como erro raiz no relatório. Porque: relatórios com N erros de cancelamento escondem o único erro real.
17. **DEVERIA** registrar a falha uma única vez, no ponto de tratamento, com a cadeia de causas, e não em cada elo que a relança. Ver [registro e agregação](./20-registro-e-agregacao-de-erros.md). Porque: log duplicado por camada polui e inflaciona contadores.
18. **DEVERIA** impor limite de concorrência e de fila em fan-out e tratar a rejeição por saturação como erro de capacidade explícito (não como falha da tarefa). Porque: fila sem limite transforma lentidão em memória esgotada, um erro tardio e mudo.
19. **EVITAR** tratadores globais que apenas silenciam (marcar como observado sem registrar). Porque: reproduzem exatamente o problema que o gancho existe para evitar.
20. **EVITAR** relançar um erro assíncrono de forma que apague o rastro (criar nova exceção sem causa; capturar a mensagem como texto). Porque: a única evidência de onde o erro nasceu some.
21. **EVITAR** esperar com consulta repetida (laço de espera ativa) pelo término da tarefa para ler seu erro; usar aguardo, continuação ou escopo. Porque: desperdiça CPU e costuma esconder condição de corrida entre término e leitura do erro.
22. **EVITAR** erro em callback/ouvinte que derrube o produtor ou que seja engolido: isolar cada ouvinte, registrar sua falha e, se houver mais de um, compor os erros. Porque: um assinante com defeito não pode impedir que os demais recebam o evento nem passar despercebido.
23. **EVITAR** retentativa dentro da tarefa filha sem coordenação com o escopo pai (ele já pode ter cancelado a tarefa). Retentativa de mensagens no consumidor está em [mensageria](../mensageria-e-processamento-assincrono/). Porque: retenta-se trabalho que o dono já desistiu de esperar.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O trabalho é parte da operação do chamador e o resultado importa | Escopo estruturado ou aguardar resultado; erro sobe ao dono | Se for trabalho de fundo independente, ver próxima linha |
| Trabalho de fundo sem dono natural (limpeza periódica, envio de telemetria) | Tarefa com tratador de topo que registra, conta e, se repetidamente falha, sinaliza saúde degradada | Supervisor com política de reinício limitada |
| Todas as N operações paralelas são necessárias para o resultado | Falhar rápido: na primeira falha cancelar as irmãs, aguardar término, relançar (anexando as falhas secundárias) | Se o resultado parcial serve, "tolerar parcial" |
| Resultado parcial é útil (agregador de fontes, painel) | Aguardar todas até um prazo, coletar sucesso/falha por item, devolver parcial com lista de falhas e indicação de incompletude | Falha total se a parcial for enganosa |
| Basta uma operação ter sucesso (réplicas, hedging) | Retornar a primeira com sucesso e cancelar as demais; se todas falham, erro composto com todos os motivos | Se as réplicas não são equivalentes, não use "primeira que vence" |
| Falhas simultâneas independentes precisam ser todas visíveis | Erro composto tratável por tipo | Primeira vence + secundárias anexadas, se o consumidor só trata um erro |
| Operações paralelas são itens homogêneos de um lote | Resultado por item (ver [lote](./11-falha-parcial-em-operacoes-em-lote.md)) | Erro composto se o lote é tudo-ou-nada |
| O chamador cancelou ou o prazo estourou | Estado/tipo de cancelamento ou de prazo; limpar; não alertar como defeito | Se o prazo expirou em dependência externa e o chamador ainda espera, converter em erro de indisponibilidade/tempo esgotado no limite do componente |
| A tarefa viola invariante (defeito) e compartilha memória | Encerrar a unidade mais ampla que compartilha o estado; reiniciar limpa | Se isolada por processo/ator, encerrar só a unidade |
| Erro em fluxo/stream de itens | Definir sinal terminal: erro encerra o fluxo e é entregue uma vez ao consumidor; o produtor é cancelado | Se itens são independentes, erro por item no próprio fluxo (valor-resultado) |
| Erro em callback de API sem retorno | Callback com dois caminhos (sucesso/erro) ou converter para promessa/futuro na borda | Registrar e sinalizar no tratador de topo |
| Tratador de erro precisa recuperar, não só registrar | Tratar dentro da tarefa/escopo antes de a falha virar terminal | O tratador global de último recurso só registra e encerra: a tarefa já terminou |

> Nota (posição minoritária): parte da prática trata falha de uma tarefa filha em escopo como "falhar rápido, cancelar irmãs"; há desenhos de supervisão (ator/processo) em que o padrão é o oposto, isolar a falha e manter as irmãs. As duas posições coexistem: a primeira para trabalho que forma uma unidade lógica, a segunda para trabalho independente. Escolha por unidade lógica, não por preferência de biblioteca.

> Nota (posição minoritária): alguns defendem tratar cancelamento exatamente como erro comum para simplificar o modelo (um único canal). A posição dominante em guias de runtimes é separá-lo, porque cancelamento não deve disparar alerta, retentativa ou contagem de erro, e porque tratadores genéricos que o engolem quebram o encerramento.

> Nota (posição minoritária): sobre erro composto, parte dos desenhos mantém "primeira falha vence, demais como suprimidas" por ser mais simples para consumidores comuns; a alternativa de agregado completo com tratamento por tipo é preferida quando as falhas são independentes e todas relevantes.

## Checklist

**Ao planejar**

- [ ] Toda tarefa em segundo plano tem dono identificado (quem observa o erro) ou tratador de topo com registro.
- [ ] Política de falha escrita para cada fan-out: falhar rápido, tolerar parcial, aguardar todas, primeira com sucesso.
- [ ] Cancelamento e prazo definidos como categorias próprias, com tipo/estado dedicado e tratamento de métricas separado.
- [ ] Prazo e sinal de cancelamento fluem como parâmetro de contexto até a camada mais baixa.
- [ ] Representação de múltiplos erros decidida (erro composto, primeira + secundárias, ou resultado por item) e documentada no contrato.
- [ ] Contexto de correlação (identificador da operação, da tarefa-mãe) é copiado para dentro de cada tarefa.
- [ ] Limite de concorrência, de fila e de reinício definido; comportamento ao saturar definido.
- [ ] Tratador de último recurso por contexto de execução definido, com decisão sobre encerrar ou não o processo.
- [ ] Unidade de isolamento de falha escolhida (o que compartilha memória cai junto).

**Ao revisar**

- [ ] Não há chamada assíncrona cujo resultado é descartado sem tratador (promessa/futuro flutuante).
- [ ] Toda cadeia retorna o resultado de cada elo; nenhum elo lança trabalho solto.
- [ ] Nenhum tratador "capture tudo" engole sinal de cancelamento.
- [ ] Limpeza roda em sucesso, erro, cancelamento e prazo, e é protegida de novo cancelamento.
- [ ] Ao relançar, a causa original é mantida (não só a mensagem).
- [ ] Quando várias tarefas falham, nenhum erro é descartado sem registro; erro composto é achatado antes de iterar.
- [ ] Erros de tarefas canceladas por consequência não aparecem como erro raiz.
- [ ] Tratador global existe e registra (não só marca como observado).
- [ ] Ouvintes/callbacks têm falha isolada e registrada.
- [ ] Testes cobrem: falha de uma filha, falhas simultâneas, cancelamento durante limpeza, prazo estourado, tarefa sem dono.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tarefa lançada e referência descartada; falhas só aparecem como "trabalho que nunca ocorreu" | Dono explícito (escopo/aguardar) ou tratador de topo que registra |
| Cadeia de promessas com um elo que não retorna o resultado; erro "some" | Retornar cada elo; aguardar |
| Aguardar N tarefas em sequência e só o erro da primeira é visto | Aguardar todas e compor erros, ou escopo que cancela irmãs |
| Fan-out com "primeira falha rejeita": as demais continuam rodando e escrevendo estado | Cancelar irmãs e aguardar término antes de seguir |
| Processo "saudável" mas fila de tarefas parada; contador de erros zerado | Registrar no tratador de topo; métrica de tarefas falhas e de tarefas sem observador |
| Cancelamento aparece como erro 5xx/alerta | Categoria própria; fora da taxa de erro de defeito |
| Tratador "catch all" no laço da tarefa; tarefa continua após cancelamento | Reemitir o cancelamento ou excluí-lo do filtro |
| Limpeza interrompida por cancelamento; conexão/trava vazada | Proteger a seção de limpeza e dar prazo próprio |
| Relançar criando novo erro só com a mensagem, sem causa; log só mostra o ponto de relançamento | Encadear causa; manter rastro original |
| Log de erro idêntico repetido por camada | Registrar uma vez no ponto de tratamento |
| Tratador global que só silencia para "limpar o log" | Registrar e contar; decidir encerramento |
| Reinício automático da unidade em laço apertado | Limite de intensidade por janela e escalonamento ao supervisor superior |
| Ouvinte com defeito impede os demais de receber o evento | Isolar cada ouvinte; compor erros |
| Espera ativa pelo término para ler o erro | Aguardar ou usar continuação/escopo |
| Retentativa em cada nível (tarefa, escopo, cliente) multiplicando tentativas | Retentativa em um só nível, com orçamento total |
| Executor com fila ilimitada; falha tardia por memória | Limite e política de rejeição visível ao chamador |
| Tratador do pai recebe "erro de cancelamento" de 40 filhas e perde o erro real | Marcar causa raiz; filtrar cancelamentos consequentes do relatório |

## Exemplo agnóstico

Painel com três consultas em escopo estruturado e política "tolerar parcial" (o painel serve sem pedidos ou sem recomendações, mas não sem perfil), com cancelamento como categoria própria e erro composto.

```
// Tipos de término (neutros)
TerminoPorCancelamento      // pedido do dono/irmã; NÃO é defeito
TerminoPorPrazo             // prazo do contexto estourou
Falha(causa, contexto)      // erro real da tarefa
ErroComposto(falhas[])      // várias Falha simultâneas, independentes

funcao montarPainel(ctx, usuarioId):
    tentar:
        escopo(ctx, politica = aguardar_todas):          // filhas não sobrevivem ao escopo; falha de uma não cancela as irmãs
            tarefas = {
                perfil:  escopo.lançar(() -> buscarPerfil(escopo.ctx.com_prazo(PRAZO_SECAO), usuarioId)),
                pedidos: escopo.lançar(() -> buscarPedidos(escopo.ctx.com_prazo(PRAZO_SECAO), usuarioId)),
                recs:    escopo.lançar(() -> buscarRecomendacoes(escopo.ctx.com_prazo(PRAZO_SECAO), usuarioId)),
            }
        // só depois do bloco todas terminaram; o resultado de cada uma é lido a partir daqui
    capturar TerminoPorCancelamento:                     // o dono de ctx desistiu: o escopo cancelou e esperou as filhas
        limpar_protegido(prazo_proprio)                  // não cancelável
        relançar                                         // propaga; não registra como defeito
    capturar TerminoPorPrazo:                            // prazo de ctx, não o de uma seção
        retornar erro_tempo_esgotado(ctx.idCorrelacao)

    falhas = [(nome, t.falha) para (nome, t) em tarefas se t.falhou]     // inclui prazo de seção estourado
    se alguma falha não é IndisponibilidadeDependencia nem TerminoPorPrazo:
        lançar ErroComposto(falhas)                      // o que não sabe tratar sobe, com todas as causas; o topo registra
    se falhas não vazio: registrar(falhas, ctx.idCorrelacao)             // uma vez, com todas as causas
    se tarefas.perfil.falhou:
        retornar erro_indisponivel(ctx.idCorrelacao)     // sem perfil, o parcial seria enganoso
    retornar {
        perfil:  tarefas.perfil.valor,
        pedidos: tarefas.pedidos.valor ou SECAO_INDISPONIVEL,
        recs:    tarefas.recs.valor ou SECAO_INDISPONIVEL,
        incompleto: nomes(falhas)                        // o consumidor distingue "vazio" de "não carregou"
    }

// Tarefa de fundo sem dono natural: tratador de topo
funcao tarefaDeFundo(nome, trabalho, ctx):
    lançar_independente(() ->
        tentar: trabalho(ctx)
        capturar TerminoPorCancelamento: retornar          // saída normal
        capturar qualquer como e:
            registrar_com_contexto(nome, e, ctx.idCorrelacao)
            métricas.incrementar("tarefa_falhou", nome)
            se e é defeito: sinalizar_supervisor(nome, e)  // reinício limitado
    )

// Tratador global de último recurso (um por contexto de execução)
aoFalhaNãoObservada(tarefa, erro):
    registrar_com_contexto("não_observada", erro, tarefa.idCorrelacao)
    métricas.incrementar("falha_não_observada")
    se política == encerrar_em_defeito e erro é defeito: encerrar_processo_ordenadamente()

// Primeira com sucesso (réplicas): cancela as demais; todas falham -> ErroComposto
funcao primeiraComSucesso(ctx, réplicas):
    falhas = []
    escopo(ctx):
        para cada r em réplicas: escopo.lançar(() -> consultar(r))
        enquanto houver pendentes:
            t = escopo.próximaConcluída()
            se t.sucesso: escopo.cancelarRestantes(); retornar t.valor
            senão: falhas.adicionar(t.falha)
    lançar ErroComposto(falhas)
```

## Referências

**Livros**

- Brian Goetz et al., *Java Concurrency in Practice*, cap. 7.3 "Handling Abnormal Thread Termination" e cap. 7 (cancelamento e encerramento) (não aberto: citado por conhecimento consolidado; o capítulo 7.3 é a referência da regra de CERT abaixo, que foi aberta) — https://cmu-sei.github.io/secure-coding-standards/sei-cert-oracle-coding-standard-for-java/rules/thread-pools-tps/tps03-j — embasa: erro de tarefa em pool some se o resultado não for observado; tratador de exceção não capturada, gancho pós-execução e leitura do resultado como formas de observação.
- Joe Armstrong, *Making reliable distributed systems in the presence of software errors* (tese, 2003), cap. 3.5 (links, monitores, sinais de saída) e cap. 4.3 a 4.4 (workers, supervisores, "let it crash") — https://www.erlang.org/download/armstrong_thesis_2003.pdf — embasa: sinal de término com motivo propagado por vínculo; monitor sem morte conjunta; separação worker/supervisor; falha tratada fora da unidade que falha; criação atômica do vínculo na criação do processo. (Obra de livro-tese publicada abertamente pelo autor; lida via extração de texto do PDF.)

**Artigos/papers**

- Joe Armstrong, *Making reliable distributed systems in the presence of software errors* (mesma obra, cap. 5) — https://www.erlang.org/download/armstrong_thesis_2003.pdf — embasa: propagação ascendente do erro, em que cada nível pode tentar corrigir.
- PEP 654 — *Exception Groups and except\** — https://peps.python.org/pep-0654/ — embasa: motivação para erro composto (vários erros independentes e simultâneos), por que "primeiro erro vence" perde informação, `except*` filtra por tipo e repropaga o restante.

**Blogs**

- Nathaniel J. Smith, *Notes on structured concurrency, or: Go statement considered harmful* — https://vorpus.org/blog/notes-on-structured-concurrency-or-go-statement-considered-harmful/ — embasa: erro em tarefa de fundo é descartado sem escopo; escopo propaga erro ao pai, cancela irmãs e aguarda a limpeza; cancelamento cooperativo em pontos de verificação.
- Joe Duffy, *The Error Model* — https://joeduffyblog.com/2016/02/07/the-error-model/ — embasa: separação entre erro recuperável e defeito (abandono/fail-fast), isolamento por processo como condição para abandonar com segurança, risco de falhas assíncronas injetadas entre duas operações.

**Sites/guias de referência**

- Microsoft Learn, *Exception handling (Task Parallel Library)* — https://learn.microsoft.com/en-us/dotnet/standard/parallel-programming/exception-handling-task-parallel-library — embasa: embrulho de erros de tarefas em agregado, achatamento de agregados aninhados, tratamento filtrado, erro de filha destacada, cancelamento cooperativo como exceção própria, escalonamento de erro não observado quando a tarefa é coletada, gancho global de tarefa não observada.
- MDN Web Docs, *Using promises* — https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises — embasa: um tratador no fim da cadeia, promessa flutuante, eventos globais de rejeição não tratada, comportamento das combinações de promessas (rejeita na primeira falha, as demais continuam; "aguardar todas" para coletar todos os resultados), ausência de cancelamento embutido.
- Kotlin Docs, *Coroutine exception handling* — https://kotlinlang.org/docs/exception-handling.html — embasa: erro de filha cancela o pai, pai trata só após todas as filhas terminarem, primeira falha vence e demais viram suprimidas, cancelamento ignorado pelos tratadores, supervisão que isola falha sem cancelar irmãs, tratador global não recupera.
- SEI CERT Oracle Coding Standard for Java, regra TPS03-J — https://cmu-sei.github.io/secure-coding-standards/sei-cert-oracle-coding-standard-for-java/rules/thread-pools-tps/tps03-j — embasa: falha silenciosa em pool, e três formas compatíveis de observar (gancho pós-execução, fábrica de threads com tratador, leitura do resultado).
