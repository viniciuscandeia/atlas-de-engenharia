---
assunto: integracao-e-legado
topico: indisponibilidade-de-terceiros
resumo: "Política de produto e arquitetura para quando o sistema externo está fora, lento ou errando: classificar a dependência, aceitar e processar depois, expor estados pendentes, alternar provedor, drenar o acúmulo sem derrubar o terceiro e compor o acordo de nível de serviço do fornecedor na disponibilidade prometida."
quando_ler: "ao projetar qualquer fluxo que dependa de um sistema externo, ao definir o que o usuário vê quando o terceiro cai, ao prometer disponibilidade própria, ao planejar provedor alternativo ou ao desenhar a recuperação depois de uma queda do fornecedor"
relacionados: [integracao-e-legado/01-fundamentos-de-integracao-entre-sistemas, integracao-e-legado/02-padroes-de-integracao-empresarial, integracao-e-legado/04-camada-anticorrupcao, integracao-e-legado/06-consumo-de-apis-de-terceiros, integracao-e-legado/07-sandbox-e-testes-de-integracoes-com-terceiros, integracao-e-legado/09-consumo-de-webhooks-de-terceiros, integracao-e-legado/11-reconciliacao-com-sistemas-externos, integracao-e-legado/17-dependencia-de-fornecedores-e-multiplos-provedores, integracao-e-legado/18-operacao-e-observabilidade-de-integracoes, resiliencia-e-tolerancia-a-falhas, mensageria-e-processamento-assincrono, sistemas-distribuidos-e-consistencia, observabilidade-e-operacao]
---
# Indisponibilidade e degradação de terceiros

Este tópico trata da **decisão** (de produto e de arquitetura) sobre o que o sistema faz enquanto um sistema externo está fora, lento ou errando. Os mecanismos de baixo nível (limite de tempo, retentativa, recuo exponencial, disjuntor, compartimentos, fallback) estão em [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/). Filas, filas de mensagens mortas e reprocessamento como mecanismo estão em [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/). O padrão de caixa de saída está em [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/). Metas e orçamento de erro próprios estão em [observabilidade e operação](../observabilidade-e-operacao/).

## Conceitos

**Todo terceiro vai falhar.** Um sistema externo está fora do seu controle de implantação, de capacidade, de mudança e de manutenção. Ele falha de forma total (erro claro), parcial (alguns recursos ou alguns clientes), lenta (a pior forma: segura recursos do chamador) ou **errada** (responde com sucesso e dado incorreto, ou duplica efeitos). A política de indisponibilidade responde, para cada dependência e cada operação, a uma pergunta: *o que o usuário e o negócio recebem quando isto não responde?*

**Classificação da dependência.** Por operação, não por fornecedor, porque o mesmo fornecedor pode ser crítico em uma operação e opcional em outra:

| Classe | Definição | Comportamento durante a queda |
|---|---|---|
| **Crítica** | Sem a resposta do terceiro a operação não pode ser concluída nem ter seu resultado garantido (ex.: autorizar pagamento com saldo real, validar identidade exigida por lei no instante do ato). | Falha explícita e rápida, ou alternativa equivalente (provedor alternativo). A disponibilidade da operação fica limitada à do terceiro. |
| **Adiável** | A operação pode ser aceita agora e concluída depois, sem que o negócio perca o valor (ex.: emitir documento fiscal, enviar pedido a fornecedor, notificar parceiro, registrar em sistema contábil). | Aceitar, persistir a intenção, mostrar estado pendente, encaminhar quando o terceiro voltar. |
| **Opcional** | A operação principal é correta sem o terceiro; ele só enriquece (ex.: sugestão de endereço, cotação indicativa, enriquecimento cadastral, análise não bloqueante). | Omitir o enriquecimento, usar dado antigo ou valor padrão, preencher depois se ainda fizer sentido. |

**Armazenar e encaminhar (store and forward).** O remetente entrega a intenção a um armazenamento durável próprio e considera o trabalho aceito; um mecanismo separado encaminha ao terceiro até obter confirmação. O receptor não precisa estar no ar no momento do envio. O ganho é desacoplar a disponibilidade do fluxo do usuário da disponibilidade do terceiro. O custo é um modelo de programação mais difícil (resposta posterior, correlação, estados intermediários), ordem de chegada não garantida, e a obrigação de comunicar o estado intermediário ao usuário.

**Estados visíveis ao usuário.** Aceitar-e-processar-depois só é honesto se o produto expõe o estado real. Três estados distintos, que não devem ser fundidos:

- **Pendente:** a intenção foi aceita e persistida; o terceiro ainda não foi acionado ou ainda não confirmou.
- **Resultado desconhecido:** a chamada foi enviada, mas não se sabe se o terceiro a executou (limite de tempo, conexão caída após o envio). Não é falha nem sucesso. Exige consulta de estado ou reconciliação antes de qualquer reenvio com efeito colateral.
- **Concluído / Rejeitado:** resultado definitivo e confirmado pelo terceiro.

**Fila de reenvio com limite de idade.** Intenções pendentes não podem esperar para sempre: algumas perdem sentido (cotação vencida, janela de oferta encerrada, confirmação cuja urgência passou). Cada intenção carrega um prazo de validade (limite de idade) e uma política ao vencer: descartar com aviso, escalar para tratamento manual, ou cancelar e compensar.

**Provedor alternativo.** Um segundo fornecedor (ou um modo manual) capaz de cumprir a mesma operação. Pode estar **ativo-ativo** (divide o tráfego), **ativo-reserva** (recebe tráfego só em contingência) ou **frio** (contratado e integrado, mas só habilitado por decisão). Exige que a lógica de negócio fale com uma interface interna estável e que cada fornecedor seja traduzido por um adaptador (ver [camada anticorrupção](./04-camada-anticorrupcao.md) e [dependência de fornecedores e múltiplos provedores](./17-dependencia-de-fornecedores-e-multiplos-provedores.md)).

**Janela de manutenção do fornecedor.** Indisponibilidade **anunciada** e previsível. Tratada como uma queda planejada: o sistema deve saber a janela, pausar o encaminhamento antes dela (em vez de falhar contra uma porta fechada), acumular de forma controlada e drenar depois.

**Recuperação e drenagem.** Quando o terceiro volta, há um acúmulo (intenções pendentes mais clientes que esperavam). Despejar tudo de uma vez é o jeito mais comum de derrubá-lo de novo: a recuperação é um momento de risco porque todos os que aguardavam chamam ao mesmo tempo. A drenagem deve ser **controlada pelo lado que sofre** (taxa, concorrência e prioridade definidas por quem pode ser sobrecarregado), com aumento gradual de carga.

**Composição da disponibilidade.** A disponibilidade de um serviço é função da frequência e da duração das indisponibilidades: `disponibilidade = MTTF / (MTTF + MTTR)`. Um serviço não pode ser mais disponível do que a interseção das suas dependências críticas. Com N dependências críticas únicas independentes, cada uma contribui com 1/N da indisponibilidade induzida; a regra prática é que cada dependência crítica tenha **um "9" a mais** do que a meta do serviço. Só dependências críticas entram na conta: dependência adiável ou opcional bem tratada sai dela, e esse é o objetivo da classificação.

**O que o acordo de nível de serviço (SLA) do fornecedor realmente diz.** É um compromisso contratual de piso, quase sempre com compensação financeira limitada (créditos), medido pelo fornecedor, com exclusões (manutenção, força maior, uso fora do limite contratado) e janela de medição mensal. Não é previsão de comportamento nem garantia sobre latência, correção ou duração máxima de um incidente. Para compor a própria promessa, use o histórico medido do fornecedor, não o número do contrato.

## Regras

1. **DEVE** classificar cada dependência externa **por operação** em crítica, adiável ou opcional, e registrar a classificação junto com o comportamento durante a queda. Porque: sem decisão prévia, o comportamento durante a queda é o acaso do que o código fizer, e a decisão tomada no meio do incidente é a pior.
2. **DEVE** dar a cada operação crítica uma resposta explícita e rápida quando o terceiro está fora (erro claro ao usuário ou alternativa equivalente), nunca espera indefinida. Porque: espera longa converte falha do terceiro em esgotamento de recursos próprios.
3. **DEVE** tratar como adiável tudo o que o negócio permitir, aceitando a intenção em armazenamento durável **na mesma transação local** que o fato de negócio, e encaminhando depois. Porque: reduz o número de dependências críticas e, com isso, o teto de disponibilidade imposto por terceiros.
4. **DEVE** persistir a intenção antes de responder "aceito" ao usuário. Porque: aceitar sem persistir é prometer o que um reinício apaga.
5. **DEVE** modelar explicitamente os estados pendente, resultado desconhecido e concluído/rejeitado, e mostrá-los ao usuário e ao suporte com linguagem que diga o que acontece a seguir e até quando. Porque: ocultar o estado gera repetição de ação pelo usuário, duplicidade e chamados.
6. **DEVE** tratar "resultado desconhecido" como estado próprio: consultar o estado no terceiro ou reconciliar antes de reenviar qualquer operação com efeito colateral, e enviar sempre com chave de idempotência estável por intenção. Porque: reenvio cego após limite de tempo duplica cobranças, pedidos e notificações (ver [consumo de APIs de terceiros](./06-consumo-de-apis-de-terceiros.md) e [reconciliação com sistemas externos](./11-reconciliacao-com-sistemas-externos.md)).
7. **DEVE** atribuir a toda intenção pendente um limite de idade e uma ação ao vencer (descartar, escalar a humano, cancelar e compensar). Porque: fila sem prazo acumula operações obsoletas que, executadas tarde, causam dano.
8. **DEVE** drenar o acúmulo com taxa limitada, concorrência limitada e aumento gradual, e com capacidade de pausar e ajustar a taxa sem nova implantação. Porque: a volta do terceiro é o momento de maior risco de nova queda por pico de carga.
9. **DEVE** dar prioridade, na drenagem, ao tráfego novo e às intenções mais urgentes, e separar a capacidade da drenagem (lote) da capacidade do tráfego ao vivo. Porque: o acúmulo antigo não pode consumir a cota que o tráfego corrente precisa.
10. **DEVE** usar o histórico **medido** de disponibilidade e duração de incidentes do fornecedor para compor a promessa própria, e tratar o SLA contratual como piso, não como estimativa. Porque: o contrato é um limite jurídico, não o comportamento esperado.
11. **DEVE** garantir que a meta de disponibilidade prometida a clientes não exceda o que as dependências críticas sustentam, ou então reduzir a promessa, ou reduzir a criticidade da dependência. Porque: o que a matemática não sustenta será corrigido por um incidente.
12. **DEVERIA** registrar e acompanhar as janelas de manutenção do fornecedor como dado de configuração (calendário), pausar o encaminhamento antes da janela e retomar com drenagem controlada depois. Porque: chamar um sistema em manutenção gera erros inúteis, alarmes falsos e carga ao reabrir.
13. **DEVERIA** manter provedor alternativo para operações críticas de alta receita ou de alta exposição regulatória, e só nelas, depois de comparar o custo com a perda esperada. Porque: o alternativo custa integração, teste contínuo, contrato e divergência funcional; só se paga quando a queda do principal custa mais.
14. **DEVERIA** exercitar a contingência regularmente (alternância real em tráfego baixo, ensaio de falha injetada). Porque: caminho raro que não roda apodrece e falha no dia em que é necessário.
15. **DEVERIA** definir, por operação, o critério objetivo e o responsável para ativar e desativar a contingência (por taxa de erro e latência medidas, não por impressão). Porque: alternância sem critério é lenta ou oscila.
16. **DEVERIA** fazer o estado de degradação ser observável: contagem de pendentes, idade do mais antigo, taxa de drenagem, volume em resultado desconhecido, modo de contingência ativo. Porque: o acúmulo silencioso é o sintoma de que o desvio ficou permanente (ver [operação e observabilidade de integrações](./18-operacao-e-observabilidade-de-integracoes.md)).
17. **EVITAR** tratar dependência opcional como crítica por conveniência de código (chamada síncrona sem alternativa). Porque: uma lentidão do enriquecimento passa a degradar a operação principal.
18. **EVITAR** retentativa infinita ou sem limite de idade como política de indisponibilidade. Porque: converte uma queda curta em acúmulo crescente e em reenvio de operações vencidas.
19. **EVITAR** alternar de provedor automaticamente em operações com efeito colateral sem resolver antes o resultado desconhecido na chamada anterior. Porque: o mesmo ato pode ser executado nos dois fornecedores.
20. **EVITAR** depender de decisão humana no caminho crítico da mitigação quando a meta é apertada. Porque: quando uma pessoa é acionada, o orçamento de indisponibilidade já foi consumido; contingência de baixo risco deve ser automática, com reversão simples.
21. **EVITAR** que o modo degradado seja mais complexo que o normal. Porque: lógica elaborada de degradação roda raramente, quebra sem ser notada e pode acionar modos indesejados.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O negócio aceita concluir a operação depois e o valor não se perde | Classifique como adiável: persistir a intenção, estado pendente, encaminhar depois | Classifique como crítica |
| A operação principal é correta sem a resposta do terceiro | Classifique como opcional: omitir, usar dado antigo ou padrão, completar depois se ainda valer | Adiável ou crítica |
| Operação crítica e existe equivalente funcional em outro fornecedor | Provedor alternativo com adaptador e critério de alternância | Falha explícita e rápida; comunique ao usuário; considere reduzir a promessa |
| Operação crítica sem alternativa viável e a promessa exige mais que o terceiro sustenta | Reduzir a promessa própria ou reengenhar para torná-la adiável | Manter, com capacidade de contingência manual documentada |
| Resultado desconhecido após limite de tempo ou queda de conexão | Marcar desconhecido; consultar estado ou reconciliar; reenviar só com idempotência | Se o terceiro não oferece consulta nem idempotência: não reenviar automaticamente; escalar a tratamento manual |
| Intenção pendente passou do limite de idade | Aplicar a ação de vencimento (descartar com aviso, cancelar e compensar, escalar) | Se o valor ainda existe, estender o prazo conscientemente e registrar |
| Terceiro anunciou manutenção | Pausar o encaminhamento antes da janela, acumular, drenar depois com taxa controlada | Sem aviso prévio: tratar como queda e deixar a detecção automática pausar |
| Terceiro voltou e há acúmulo | Drenar com taxa e concorrência limitadas, subindo gradualmente, tráfego novo com prioridade | Se aparecerem erros ou aumento de latência no terceiro, reduzir a taxa imediatamente |
| Fornecedor com SLA alto no contrato | Compor a promessa com o histórico medido do fornecedor, não com o contrato | Sem histórico: assumir pior caso razoável e medir desde o primeiro dia |
| Promessa própria acima do que as dependências críticas permitem | Reduzir criticidade (adiar, opcionalizar), ou reduzir a promessa | Contratar fornecedor melhor ou alternativo |
| Falha do terceiro é lenta, não clara | Tratar como queda pelo limite de tempo da operação; cortar chamadas antes de esgotar recursos | Se tolerável, aceitar e processar depois |
| Alternar de provedor automaticamente | Só se as operações forem idempotentes ou sem efeito colateral e o resultado desconhecido estiver resolvido | Alternância manual por decisão de um responsável com critério registrado |

> Nota (posição minoritária): há quem defenda **sempre** ter um provedor alternativo para toda dependência crítica. A posição dominante (e a adotada aqui) é que o alternativo só se justifica onde a perda esperada pela queda supera o custo contínuo de integrar, testar e manter dois fornecedores; para o restante, adiar a operação ou reduzir a promessa é mais barato. A fonte sobre composição de disponibilidade também admite reduzir a meta publicada como solução legítima, e muitas vezes a correta.

> Nota (posição minoritária): há quem trate a recuperação como problema só do fornecedor. A posição dominante é que o chamador também é responsável por não sincronizar suas chamadas na volta do terceiro (espaçamento, aleatoriedade, limite de taxa), porque o acúmulo é criado pelo próprio chamador.

## Checklist

**Ao planejar**

- [ ] Listei toda dependência externa por operação e classifiquei cada uma em crítica, adiável ou opcional.
- [ ] Para cada operação, escrevi o comportamento durante a queda: o que o usuário vê, o que é persistido, o que é descartado.
- [ ] Para cada adiável, defini o estado pendente, o texto mostrado ao usuário, o limite de idade e a ação ao vencer.
- [ ] Defini como detectar resultado desconhecido e como resolvê-lo (consulta de estado, reconciliação) antes de qualquer reenvio.
- [ ] Cada envio tem chave de idempotência estável por intenção.
- [ ] Calculei o teto de disponibilidade: dependências críticas únicas, histórico medido do fornecedor, minha meta, número de "9".
- [ ] Decidi, com custo e perda esperada, onde vale ter provedor alternativo e de que tipo (ativo, reserva, frio).
- [ ] Defini critério, responsável e reversão para ativar a contingência.
- [ ] Defini a política de drenagem: taxa máxima, concorrência, prioridade, subida gradual, botão de pausa.
- [ ] Registrei janelas de manutenção do fornecedor e o comportamento nelas.
- [ ] Li o SLA do fornecedor: o que mede, quem mede, exclusões, janela, compensação, duração máxima de incidente.
- [ ] Planejei como testar a degradação e a contingência (falha injetada, ensaio de alternância, teste de drenagem).

**Ao revisar**

- [ ] Nenhuma operação de usuário espera indefinidamente por terceiro.
- [ ] Operação aceita como adiável está persistida de forma durável antes da resposta "aceito".
- [ ] A interface distingue pendente, resultado desconhecido e concluído/rejeitado.
- [ ] Nenhum reenvio automático de operação com efeito colateral ocorre sem idempotência ou resolução do desconhecido.
- [ ] Toda fila de reenvio tem limite de idade e destino para o vencido.
- [ ] A drenagem tem taxa limitada, pausável e ajustável sem implantação, e não toma capacidade do tráfego novo.
- [ ] A promessa de disponibilidade publicada é compatível com as dependências críticas.
- [ ] Há métrica e alerta para quantidade de pendentes, idade do mais antigo, desconhecidos e modo de contingência.
- [ ] A contingência foi exercitada em produção ou em ambiente equivalente nos últimos meses.
- [ ] A alternância de provedor é reversível e não duplica efeitos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Todas as dependências tratadas como críticas; qualquer queda externa derruba a tela | Reclassificar por operação; adiar e opcionalizar o que o negócio permitir |
| Mensagem genérica de erro quando o terceiro cai | Mensagem específica por classe, com estado e próximo passo |
| Usuário repete a ação por não saber se funcionou; duplicidades | Estados pendente e desconhecido visíveis; idempotência por intenção |
| Fila de reenvio crescente sem teto de idade; operações vencidas executadas dias depois | Limite de idade com ação de vencimento |
| Terceiro cai de novo logo após voltar | Drenagem com taxa limitada, subida gradual, prioridade ao tráfego novo |
| Meta própria de quatro "9" com três dependências críticas de dois "9" | Recalcular com histórico medido; adiar, opcionalizar ou reduzir a promessa |
| Equipe cita o número do contrato do fornecedor como disponibilidade esperada | Medir; compor com histórico; usar contrato só como piso |
| Provedor alternativo integrado e nunca exercitado | Ensaios periódicos de alternância com tráfego real baixo |
| Alternância automática gera cobrança ou pedido em dois fornecedores | Gravar o provedor na intenção antes da chamada e resolver o resultado desconhecido nele antes de trocar; a chave de idempotência só vale dentro do provedor que a recebeu |
| Contingência que só uma pessoa sabe acionar | Procedimento escrito, critério objetivo, reversão simples, automação onde o risco for baixo |
| Erros em rajada toda semana no mesmo horário | Calendário de manutenção do fornecedor; pausar o encaminhamento antes da janela |
| Pendentes acumulam por semanas sem alarme | Métricas de idade do mais antigo e alerta |
| Reenvio cego após limite de tempo | Consultar estado ou reconciliar antes; chave de idempotência |
| Modo degradado com lógica própria complexa e nunca testado | Degradação simples, exercitada, com chave de desligamento rápido |
| Contrato de fornecedor assinado sem ler exclusões, medição e janela | Revisar cláusulas antes da integração; refletir limites no desenho |

## Exemplo agnóstico

Operação adiável com estados explícitos, fila de reenvio com limite de idade e drenagem controlada. Pseudocódigo neutro.

```
// Esquema neutro
tabela intencao_externa(
  id                 // identificador estável; também é a chave de idempotência
  operacao           // tipo: emitir_documento, notificar_parceiro, ...
  payload
  provedor           // gravado antes da chamada; não muda enquanto o resultado for desconhecido
  estado             // PENDENTE | EM_ENVIO | DESCONHECIDO | CONCLUIDO | REJEITADO | EXPIRADO | TRATAMENTO_MANUAL
  criada_em
  expira_em          // limite de idade
  tentativas
  proxima_tentativa_em
  reservada_ate      // posse do encaminhador; maior que consulta + envio + margem
  geracao            // sobe a cada reserva; toda gravação confere que ainda é a sua
  resultado_externo  // referência retornada pelo terceiro, se houver
)

// 1) Aceitação: persiste a intenção na mesma transação do fato de negócio.
funcao aceitar(fato, operacao, payload, validade):
  transacao:
    gravar(fato)
    inserir intencao_externa(id=novo_id(), estado=PENDENTE,
                             expira_em=agora()+validade, ...)
  retornar "aceito, em processamento"       // o usuário vê PENDENTE

// 2) Encaminhador: roda separado do fluxo do usuário.
funcao encaminhar(id):
  se politica.pausada(operacao) ou em_janela_de_manutencao(operacao):
    retornar                                  // acumula, não falha

  i = reservar(id)                            // confirmado antes de qualquer chamada
    // uma só atualização condicional, em estado PENDENTE | EM_ENVIO | DESCONHECIDO, com reservada_ate e
    // proxima_tentativa_em vencidos: geracao += 1, tentativas += 1, reservada_ate = agora() + RESERVA;
    // EM_ENVIO vira DESCONHECIDO: alguém caiu entre enviar e marcar
  se i é nulo: retornar                       // outro encaminhador tem a posse, ou já terminou

  // Primeiro resolver o desconhecido, no provedor que recebeu a chamada; só depois olhar o vencimento.
  se i.estado == DESCONHECIDO:
    r = consultar_estado(i.provedor, i.id)
    se r.existe:       marcar(i, CONCLUIDO ou REJEITADO, r); retornar
    se r.indisponivel:
      se agora() > i.expira_em: alertar_pendente_vencido(i)
      reagendar(i, estado = DESCONHECIDO); retornar
    // r.nao_existe não prova que o pedido não está a caminho
    se agora() > i.expira_em ou i.provedor não deduplica por chave
       ou a retenção da chave no provedor já venceu:
      marcar(i, TRATAMENTO_MANUAL); retornar  // nunca descartar, compensar nem reenviar às cegas

  se agora() > i.expira_em:                   // só chega aqui quem está PENDENTE: nunca foi executada
    aplicar_politica_de_vencimento(i)         // EXPIRADO: descartar com aviso, escalar, compensar
    retornar

  // grava EM_ENVIO e o provedor, com confirmação, antes da chamada; zero linhas = perdeu a posse
  se não gravar(i, estado = EM_ENVIO, provedor = i.provedor ou escolher_provedor(i.operacao)): retornar
  resp = enviar(i.provedor, i.payload, chave_idempotencia = i.id, limite_tempo = T)
  caso resp:
    sucesso:        marcar(i, CONCLUIDO, resp.ref)
    rejeicao_def:   marcar(i, REJEITADO, resp.motivo)
    nao_executado:                            // conexão recusada, limite excedido: o pedido não entrou
                    se i estava DESCONHECIDO: reagendar(i, DESCONHECIDO)  // a chamada anterior segue em dúvida
                    senão: reagendar(i, PENDENTE, provedor = nulo, espera_com_aleatoriedade)
    limite_tempo / conexao_caida / erro_interno:
                    reagendar(i, DESCONHECIDO)
// marcar, reagendar e gravar só valem com a mesma geracao; marcar e reagendar liberam a reserva

// 3) Drenagem controlada: lado do chamador respeitando o limite do terceiro.
laco drenar():
  taxa = taxa_inicial                                  // baixa
  enquanto existe pendente:
    // pendentes: PENDENTE, DESCONHECIDO e EM_ENVIO com reserva e espera vencidas
    lote = selecionar_pendentes(ordem = urgencia desc, criada_em asc,
                                limite = min(taxa, cota_de_lote))
    // a cota de lote nunca consome a cota reservada ao tráfego novo
    para cada i em lote com concorrencia <= C: encaminhar(i.id)
    se taxa_de_erro(janela) > limite_erro ou latencia_p99(janela) > limite_lat:
      taxa = taxa / 2                                  // recua
    senao:
      taxa = min(taxa * 1.2, taxa_maxima)              // sobe gradualmente
    esperar(intervalo)

// 4) Contingência de provedor, só para operação crítica que a justifique.
funcao escolher_provedor(operacao):
  se contingencia.ativa(operacao) e criterio_objetivo_atendido():
    retornar provedor_alternativo
  retornar provedor_principal
// Só é consultada quando a intenção não tem provedor gravado, isto é, nenhuma chamada em dúvida.

// 5) Teto de disponibilidade (conta): promessa <= produto das dependências críticas únicas
//    (histórico medido), dado que cada uma contribui com ~1/N do orçamento de indisponibilidade.
//    Ex.: 5 críticas independentes com 99,9% => teto próximo de 99,5%, antes dos defeitos próprios.
```

Percurso sob falha:

- Queda antes de `EM_ENVIO`: vencida a reserva, a intenção segue `PENDENTE` e é enviada como nova.
- Queda depois de `EM_ENVIO`, antes ou depois do envio: a próxima reserva a lê como `DESCONHECIDO` e consulta o mesmo provedor.
- Encaminhador que trava com a posse e acorda depois: a geração mudou, e o resultado dele não é gravado. Se já tinha gravado `EM_ENVIO`, ele ainda pode enviar; o provedor deduplica pela chave. Por isso, sem chave, a intenção vai para tratamento manual em vez de reenvio.
- Vencimento com resultado em dúvida: nunca é descarte nem compensação automática.

## Referências

**Livros**

- Michael T. Nygard, *Release It!* (2ª ed.), caps. 4–5 (padrões e antipadrões de estabilidade: pontos de integração, limite de tempo, disjuntor, compartimentos, falhar rápido) — https://github.com/nishantsbi/notes/blob/master/%5Bbook%5D%20release_it.md (notas de estudo do livro, aberto como resumo; texto do livro não aberto: citado também por conhecimento consolidado) — embasa: toda conexão externa falha, a confiabilidade real é limitada pela dependência mais fraca, desacoplar os níveis de serviço próprios dos das dependências.
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, caps. 1 e 2 e padrão Guaranteed Delivery — https://www.enterpriseintegrationpatterns.com/patterns/messaging/GuaranteedMessaging.html e https://www.enterpriseintegrationpatterns.com/patterns/messaging/Introduction.html (sites oficiais do livro) — embasa: armazenar e encaminhar, receptor que não precisa estar no ar, e custos do modelo assíncrono (ordem, modelo de programação mais difícil).
- Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Murphy (orgs.), *Site Reliability Engineering*, cap. "Addressing Cascading Failures" e boas práticas de serviços — https://sre.google/sre-book/addressing-cascading-failures/ e https://sre.google/sre-book/service-best-practices/ (texto oficial aberto pelos autores) — embasa: degradação graciosa, descarte de carga, retorno gradual do tráfego após a queda, separação de caches de latência e de capacidade, retentativas que amplificam falhas.

**Artigos/papers**

- Ben Treynor, Mike Dahlin, Vivek Rau, Betsy Beyer, *The Calculus of Service Availability*, ACM Queue, mar–abr 2017 — https://static.googleusercontent.com/media/sre.google/en//static/pdf/calculus_of.pdf (cópia do artigo hospedada pelo grupo de SRE; página em https://queue.acm.org/detail.cfm?id=3096459 não pôde ser aberta) — embasa: disponibilidade como MTTF/(MTTF+MTTR), regra do "9" extra, contribuição de 1/N por dependência crítica única, redução da promessa como opção legítima, tornar dependências assíncronas e não críticas, degradação graciosa, falhar aberto/fechado, alavancas de frequência, escopo e tempo de recuperação.

**Blogs**

- Amazon Builders' Library, *Avoiding overload in distributed systems by putting the smaller service in control* — https://builder.aws.com/content/3EukISjbJAGNdrxjKaN6RG0wlHG/avoiding-overload-in-distributed-systems-by-putting-the-smaller-service-in-control — embasa: risco da recuperação com clientes sincronizados, controle de ritmo pelo lado menor, descarte de carga, estabilidade estática com último estado conhecido.

**Sites/guias de referência**

- Google SRE Book (site oficial), capítulos citados acima — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: fila pequena, LIFO ou atraso controlado, retorno gradual e teste de degradação periódico.
