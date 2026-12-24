---
assunto: mensageria-e-processamento-assincrono
topico: back-pressure-e-controle-de-fluxo
resumo: "Como um sistema assíncrono reage quando o produtor é mais rápido que o consumidor: filas limitadas, bloquear × descartar × acumular, demanda e créditos, pré-busca, limite de concorrência, propagação da pressão até a origem e acúmulo que não drena."
quando_ler: "ao dimensionar fila, pré-busca ou concorrência de consumidores, ao ligar um consumidor a uma dependência mais lenta, ao decidir política de descarte ou ao investigar fila que só cresce"
relacionados: [mensageria-e-processamento-assincrono/01-fundamentos-de-comunicacao-assincrona, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, mensageria-e-processamento-assincrono/13-prioridade-justica-e-isolamento-de-cargas, mensageria-e-processamento-assincrono/16-operacao-e-dimensionamento-de-sistemas-de-filas]
---
# Back-pressure e controle de fluxo

## Conceitos

**Problema.** Em todo sistema assíncrono há pelo menos um ponto onde a taxa de chegada pode superar a taxa de saída. Se isso dura mais que um pico, algo precisa ceder. Não existe quarta opção além das três respostas possíveis: **bloquear** o produtor (back-pressure), **descartar** trabalho (shedding) ou **acumular** (buffer). Acumular sem limite não é uma resposta: é adiar a escolha para o momento em que a memória ou o disco acabarem.

**Back-pressure.** Sinal que vai do ponto saturado de volta para quem produz a carga e o faz reduzir a taxa. Pode ser implícito (a escrita no canal demora porque o buffer encheu) ou explícito (o consumidor declara quanto aceita). É um mecanismo de controle de fluxo do sistema inteiro, não de um componente.

**Fila limitada × ilimitada.**

- Fila limitada tem capacidade fixa. Ao encher, obriga uma decisão visível: bloquear, rejeitar ou descartar.
- Fila ilimitada nunca recusa. A latência cresce junto com a profundidade, o consumo de recursos cresce sem aviso, e o colapso vem tarde, grande e difícil de diagnosticar. Ela troca um limite explícito por um limite oculto (memória, disco, tempo de espera do cliente).
- Uma fila ilimitada não tem problema de capacidade que se compre com mais hardware: tem problema de **taxa**. As únicas correções reais são acelerar o consumidor, desacelerar o produtor ou descartar trabalho.

**Por que o acúmulo piora a sobrecarga.**

- Latência de espera = profundidade ÷ taxa de saída. Mensagem velha frequentemente já não tem valor quando é atendida (o cliente desistiu, o dado foi superado), então o consumidor gasta capacidade em trabalho inútil, e a capacidade útil cai exatamente quando mais se precisa dela.
- Fila maior que a memória rápida do processador causa mais falhas de cache no consumidor, tornando-o mais lento justamente sob pressão.
- Retentativas e reentregas do trabalho que expirou somam-se à carga nova.
- Recuperar exige capacidade **sobressalente**: depois de uma interrupção de uma hora, o consumidor precisa de cerca do dobro da capacidade normal por mais uma hora para zerar a fila. Se a capacidade máxima não ultrapassa muito a carga normal, o acúmulo não drena nunca (ver "acúmulo que nunca se recupera").

**Nivelamento de carga pela fila (queue-based load leveling).** Padrão em que uma fila fica entre produtores de ritmo variável e um serviço que processa em ritmo estável. A fila absorve **picos transitórios**; o serviço dimensiona-se para a carga média, não para o pico. Condições de validade: a taxa média de entrada deve ser menor que a taxa de saída; a fila tem profundidade máxima definida; o consumidor tem taxa limitada para não repassar o pico à dependência seguinte. Quando a média de entrada excede a de saída, o padrão deixa de nivelar e passa a só adiar.

**Controle por demanda e por créditos.** Em vez de o produtor empurrar e o consumidor sofrer, o consumidor informa quanto pode receber (créditos, janela, demanda acumulada) e o produtor nunca envia além disso. Propriedades:

- A demanda é aditiva: pedidos sucessivos se somam.
- O número de itens em trânsito fica limitado pela demanda em aberto, então as filas intermediárias ficam limitadas por construção.
- Pedir um item por vez gera espera por confirmação a cada item (parar e esperar) e desperdiça vazão; o consumidor deve pedir em lotes e renovar a demanda antes de esvaziar o buffer.
- Se a fonte não pode ser desacelerada (sensor, tráfego externo), o produtor ainda deve respeitar o limite do consumidor, e então precisa acumular em buffer próprio limitado ou descartar.

**Pré-busca (prefetch) e limite de não confirmadas.** Em brokers com confirmação, o consumidor declara o máximo de mensagens entregues e ainda não confirmadas que aceita manter. É o mecanismo de crédito do consumo: o broker só entrega mais quando o consumidor confirma. Esse limite define quanto trabalho fica retido na memória do consumidor e invisível para os demais consumidores.

- Muito baixo: o consumidor espera pela rede entre uma mensagem e a seguinte; a vazão despenca, sobretudo com latência de rede alta.
- Muito alto: mensagens ficam presas num consumidor lento enquanto outros ficam ociosos, a memória do consumidor cresce, e uma queda reenvia um lote grande.
- Sem limite (confirmação automática ou pré-busca zero): o consumidor pode ser inundado; só é aceitável para consumidor que processa com folga e em ritmo estável, e a perda na queda é maior (ver [semânticas de entrega e confirmação](./04-semanticas-de-entrega-e-confirmacao.md)).

**Limite de concorrência do consumidor.** É o número máximo de mensagens em processamento simultâneo por instância e no total. Relação de Little: concorrência = taxa de chegada × tempo médio de processamento. A 100 mensagens/s e 100 ms por mensagem bastam cerca de 10 unidades concorrentes; a 10 s por mensagem são necessárias cerca de 1.000, o que esgota qualquer pool. Essa relação serve nos dois sentidos: ela dimensiona o mínimo para dar conta da carga e fornece o teto que protege a dependência (concorrência × número de instâncias × taxa por unidade ≤ capacidade da dependência). Dimensionar o pool em si está fora do escopo: ver [concorrência e estado](../concorrencia-e-estado/).

**Propagação até a origem.** Proteger um salto não protege a cadeia. A pressão só resolve o problema quando chega a quem origina a carga, que então pode adiar, reduzir, agrupar ou falhar com mensagem clara. Em cada fronteira (cliente → entrada → broker → consumidor → dependência) deve existir uma política declarada: bloquear, rejeitar, descartar ou aceitar com limite. Fronteira sem política é um buffer ilimitado disfarçado.

**Descarte.** Política explícita de qual trabalho perder quando o limite é atingido:

- *Descartar o mais novo* (rejeitar a entrada): falha rápida, o produtor sabe e pode reenviar; preserva a ordem e o histórico. Serve para trilhas de auditoria e comandos que o remetente consegue repetir.
- *Descartar o mais antigo*: mantém o dado mais recente; serve para telemetria, estado que se sobrescreve, cotações, sincronizações completas periódicas.
- *Descartar por valor ou por classe*: protege o crítico e sacrifica o opcional (ver [prioridade, justiça e isolamento](./13-prioridade-justica-e-isolamento-de-cargas.md)).
- *Descarte por idade na saída* (validade): ao retirar da fila, mensagem acima da idade máxima é encaminhada a um desvio ou descartada em vez de processada.
- Descarte silencioso nunca é aceitável: todo descarte incrementa métrica, entra em alerta e registra o tipo da mensagem.

**Acúmulo que nunca se recupera.** Estado em que a fila não drena mesmo com a carga normalizada. Causas típicas: capacidade máxima de consumo próxima da carga normal; trabalho velho sem valor consumindo capacidade; dependência que não suporta o ritmo de drenagem; reentregas que realimentam a fila; consumidor que reprocessa o que já expirou. A defesa é de projeto, não de operação: planejar o cenário de acúmulo antes de ele existir.

**Escopo.** Algoritmos de limitação de taxa (balde de fichas etc.) e descarte de requisições no caminho síncrono: [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/). Teoria de filas e modelagem de capacidade: [escalabilidade e performance](../escalabilidade-e-performance/). Quotas por tenant: [multi-tenancy](../multi-tenancy/). Este tópico trata do fluxo **entre produtor e consumidor assíncronos**.

## Regras

1. **DEVE** limitar toda fila, buffer e canal em memória (capacidade máxima em mensagens ou bytes) e definir o que acontece ao atingir o limite. Porque: fila ilimitada apenas adia a falha e a torna maior e mais difícil de diagnosticar.
2. **DEVE** escolher explicitamente, por fluxo, uma das três respostas (bloquear, descartar, acumular com limite) e documentá-la ao lado do contrato do fluxo. Porque: a escolha implícita é sempre "acumular sem limite".
3. **DEVE** calcular o limite da fila a partir de uma meta de latência: profundidade máxima ≈ latência máxima aceitável × taxa de saída sustentável. Porque: a profundidade é a latência de espera em outra unidade; tamanho "grande por segurança" viola a meta sem avisar.
4. **DEVE** propagar a pressão até quem origina a carga, ou documentar o salto onde a propagação para e por que isso é aceitável. Porque: pressão contida no meio da cadeia só move o acúmulo de lugar.
5. **DEVE** usar confirmação manual com limite de mensagens não confirmadas por consumidor em consumo de trabalho com custo variável. Porque: sem o limite o broker empurra a fila inteira para a memória do primeiro consumidor.
6. **DEVE** limitar a concorrência total de consumo de modo que concorrência × instâncias × taxa por unidade não exceda a capacidade medida da dependência a jusante. Porque: o consumidor é o ponto em que a fila deixa de proteger e passa a atacar a dependência.
7. **DEVE** limitar também a escala automática dos consumidores a um teto derivado da capacidade da dependência. Porque: escalar consumidores por tamanho da fila sem teto apenas transfere a sobrecarga para a dependência compartilhada.
8. **DEVE** medir a idade da mensagem na retirada (e a idade da tentativa inicial, sem reentregas) e alertar sobre ela, além da profundidade. Porque: profundidade sem taxa de saída não diz se a fila drena; idade diz o que o usuário sente.
9. **DEVE** contar e alertar todo descarte, com tipo e motivo. Porque: descarte silencioso é perda de dados sem rastro.
10. **DEVE** tornar o trabalho que pode ser repetido seguro de repetir (idempotência) onde a pressão se resolve por rejeição e reenvio. Porque: o produtor só reenvia com segurança quando a repetição não duplica efeito (ver [consumidores idempotentes](./06-consumidores-idempotentes-e-deduplicacao.md)).
11. **DEVERIA** pedir demanda em lotes e renová-la antes de esvaziar o buffer local. Porque: pedido unitário gera espera por item; lote grande demais prende trabalho e consome memória.
12. **DEVERIA** começar a pré-busca em um valor moderado (dezenas a poucas centenas para mensagens curtas; 1 a poucas unidades para mensagens longas ou de duração muito variável) e ajustar por medição. Porque: o valor ótimo depende de latência de rede, tempo de processamento e número de consumidores; não existe constante universal.
13. **DEVERIA** aplicar validade (idade máxima) a mensagens cujo valor decai com o tempo e descartar ou desviar as expiradas na retirada. Porque: processar com atraso o que já perdeu utilidade gasta a capacidade necessária para o trabalho vivo.
14. **DEVERIA** separar o acúmulo antigo do tráfego novo (fila de acúmulo processada só quando a fila viva estiver em dia) quando a ordem de chegada não for obrigatória. Porque: aproxima o atendimento "mais novo primeiro" e evita que o novo espere atrás do velho.
15. **DEVERIA** reduzir o limite de admissão do produtor proporcionalmente ao acúmulo de sua carga quando for possível medir o acúmulo por origem. Porque: o responsável pelo acúmulo sente a pressão antes dos demais.
16. **DEVERIA** usar espera exponencial com variação aleatória nas retentativas de quem recebe rejeição por pressão. Porque: retentativas sincronizadas ampliam a carga que gerou a rejeição (ver [retentativas no consumidor](./08-retentativas-no-consumidor-e-mensagens-venenosas.md)).
17. **DEVERIA** manter capacidade sobressalente de drenagem (capacidade máxima de consumo bem acima da carga normal, e dependência capaz de absorver a drenagem). Porque: sem folga, o acúmulo após uma interrupção não drena.
18. **EVITAR** aumentar o limite da fila como resposta a rejeições ou bloqueios frequentes. Porque: se o limite é atingido com regularidade, o problema é de taxa; mais espaço só aumenta a latência.
19. **EVITAR** consumo sem limite de não confirmadas (confirmação automática, pré-busca ilimitada) fora de consumidores leves e estáveis. Porque: sob lentidão a memória do consumidor cresce sem sinal e a queda perde tudo que estava retido.
20. **EVITAR** colocar uma fila entre componentes só para "resolver lentidão" de um gargalo permanente. Porque: a fila esconde o limite e quebra garantias fim a fim (retorno, tempo limite, perda silenciosa) sem aumentar a vazão.
21. **EVITAR** tratar tempo limite ou limitação de taxa fixa como substitutos de back-pressure. Porque: o tempo limite detecta lentidão mas não reduz carga, e o limite fixo fica obsoleto quando a capacidade muda.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Perder a mensagem é inaceitável e o produtor pode esperar | Bloquear o produtor com fila limitada (propagar a espera) | Ver linhas seguintes |
| Perder é inaceitável mas o produtor não pode esperar (origem externa) | Persistir em fila durável com limite alto **e** rejeitar na borda ao atingir o limite; alertar cedo | Descartar conforme valor do dado |
| O dado mais novo substitui o antigo (telemetria, estado, cotação) | Descartar o mais antigo, ou manter só o último valor por chave | Descartar o mais novo |
| A história importa (auditoria, comandos) e o remetente consegue repetir | Rejeitar a entrada nova (descartar o mais novo) com sinal claro ao produtor | Bloquear |
| A mensagem perde valor com o tempo (resposta a usuário, notificação urgente) | Definir idade máxima; descartar ou desviar ao retirar | Sem validade, mas com limite de profundidade |
| Há picos curtos, média de entrada < capacidade de saída | Nivelamento por fila limitada, dimensionada pela meta de latência | Aumentar capacidade ou reduzir a entrada; fila não resolve |
| A dependência a jusante é mais lenta que o consumidor | Limitar concorrência/taxa do consumidor ao que a dependência suporta; fila absorve a diferença até o limite; produtor recebe a pressão | Isolar em consumidor próprio com limite independente |
| Consumo de trabalho com duração variável e vários consumidores | Pré-busca baixa (poucas mensagens) para distribuir justo | Pré-busca maior se mensagens são curtas e uniformes |
| Mensagens curtas, rede com latência, um consumidor | Pré-busca maior (dezenas a centenas) para encher o canal | Reduzir se a memória ou o reenvio na queda doem |
| Fila crescendo, carga normal retornou, taxa de saída > taxa de entrada | Pico absorvível: observar o tempo previsto de drenagem | Se taxa de saída ≤ entrada: acúmulo crônico, agir (ver tabela de antipadrões) |
| Acúmulo grande e mensagens velhas sem valor | Desviar o antigo para fila de acúmulo (ou descartar) e atender o vivo primeiro | Escalar consumidores até o teto da dependência |
| Origem tem a taxa controlável (outro serviço seu) | Propagar rejeição ou redução de limite até lá | Descartar e contar na borda |
| Ordem estrita é exigida | Limitar por partição/grupo; bloquear em vez de reordenar ou descartar | Descarte seletivo é aceitável se a semântica permitir |

> Nota (posição minoritária): parte da literatura de sistemas reativos defende que *toda* a cadeia use demanda (pull) de ponta a ponta, sem filas intermediárias de tamanho relevante. A posição dominante em mensageria corporativa é mais pragmática: aceitar fila limitada durável como amortecedor de picos e aplicar demanda/pré-busca só no último trecho (broker → consumidor), com rejeição na borda. Outra visão minoritária é que filas que "só resolvem" picos nunca devem existir entre componentes do mesmo processo; para fronteiras entre processos independentes, mantém-se a fila limitada.

## Checklist

**Ao planejar**

- [ ] Identifiquei, por fluxo, o gargalo real (dependência, I/O, CPU) e sua capacidade medida.
- [ ] Declarei a resposta ao excesso: bloquear, descartar (qual política) ou acumular com limite.
- [ ] Defini a meta de latência de ponta a ponta e derivei dela a profundidade máxima de cada fila.
- [ ] Verifiquei que a taxa média de entrada é menor que a de saída e que existe folga para drenar após interrupção.
- [ ] Defini quem recebe a pressão final (produtor, usuário, origem externa) e como ela chega lá.
- [ ] Defini pré-busca ou demanda inicial e o limite de concorrência por instância e total.
- [ ] Defini o teto da escala automática de consumidores com base na dependência.
- [ ] Defini validade (idade máxima) por tipo de mensagem e o destino das expiradas.
- [ ] Defini as métricas: profundidade, idade na retirada, taxa de entrada e saída, descartes, rejeições, bloqueios.
- [ ] Defini o que acontece ao dependente quando a drenagem começar (taxa máxima de drenagem).

**Ao revisar**

- [ ] Nenhuma fila, canal ou buffer sem limite no caminho (inclusive filas internas de bibliotecas e de pools).
- [ ] Todo ponto de descarte conta e alerta; nenhum descarte silencioso.
- [ ] Consumidores com confirmação manual e limite de não confirmadas; o valor tem justificativa medida.
- [ ] Concorrência × instâncias × taxa por unidade cabe na capacidade da dependência.
- [ ] Escala automática tem teto e não ultrapassa a capacidade da dependência.
- [ ] Rejeições na borda chegam ao cliente com sinal claro e orientação de espera.
- [ ] Retentativas têm espera exponencial com variação aleatória e limite.
- [ ] Há alerta sobre idade de mensagem e sobre profundidade crescente com taxa de saída ≤ entrada.
- [ ] O plano de acúmulo existe: como separar o velho, como limitar a drenagem, quem decide descartar.
- [ ] Houve teste de carga até o ponto de ruptura, com consumidor lento e com dependência indisponível.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Fila sem limite configurado; memória ou disco do broker crescem de forma monótona | Definir limite por meta de latência e política de excesso; rejeitar na borda |
| Latência de ponta a ponta sobe sem erro algum; a profundidade só cresce | Tratar como excesso de taxa; limitar admissão, descartar por idade, acelerar consumo até o teto da dependência |
| Aumentar o tamanho da fila a cada incidente | Remover a causa de taxa; reduzir o limite para que o excesso apareça cedo |
| Um consumidor retém centenas de mensagens enquanto outros ficam ociosos | Reduzir a pré-busca; distribuir por menor número de não confirmadas |
| Consumidor lento recebe tudo: memória cresce, queda reenvia o lote inteiro | Confirmação manual com pré-busca limitada; pedir demanda em lotes menores |
| Pré-busca 1 e vazão baixa com rede lenta | Elevar a pré-busca até estabilizar a vazão, medindo memória e reenvio |
| Escala automática por tamanho da fila e a dependência passa a dar erro | Teto de escala e de concorrência ligados à capacidade da dependência |
| Fila drena durante o dia mas a dependência cai justo na drenagem | Limitar a taxa de drenagem; separar tráfego novo do acúmulo antigo |
| Mensagens expiradas processadas por horas depois de uma interrupção | Validade na retirada; fila de acúmulo; "mais novo primeiro" para tráfego em tempo real |
| Descarte sem métrica; perda descoberta por reclamação | Contar, alertar e registrar o tipo de todo descarte; amostrar o conteúdo |
| Rejeição na borda sem orientação de espera; clientes repetem imediatamente | Informar tempo de espera; espera exponencial com variação aleatória no cliente |
| Pressão chega ao serviço A mas o serviço B atrás da fila continua exposto | Política de pressão em cada fronteira; documentar a que não tem e por quê |
| Mensagem em processamento além do prazo de visibilidade é reentregue e processada em paralelo | Parar o trabalho quando o prazo vence ou renovar o prazo periodicamente; limitar o paralelismo por mensagem |
| Um tenant ou carga ocupa a fila inteira e atrasa os demais | Filas ou limites por carga, desvio de excesso para fila própria (ver [prioridade e isolamento](./13-prioridade-justica-e-isolamento-de-cargas.md)) |
| Fila usada para "consertar" um gargalo permanente | Corrigir o gargalo ou assumir a rejeição; a fila só serve para pico |
| Tempo limite como única proteção | Combinar com limite de concorrência, de fila e rejeição explícita |

## Exemplo agnóstico

Pseudocódigo de um fluxo com fila limitada, rejeição na borda, pré-busca, validade e teto de concorrência.

```text
# Configuração derivada de medição (não de palpite)
capacidade_dependencia   = 200 req/s            # medida em teste de carga
tempo_medio_processo     = 0.050 s
concorrencia_por_instancia = 8
max_instancias           = floor(capacidade_dependencia * tempo_medio_processo / concorrencia_por_instancia)  # = 1,25 -> 1
# teto real = min(max_instancias_por_dependencia, max_instancias_por_custo)
meta_latencia_espera     = 30 s
taxa_saida_sustentavel   = 150 msg/s             # abaixo da capacidade, com folga
profundidade_maxima      = meta_latencia_espera * taxa_saida_sustentavel   # = 4500
idade_maxima_msg         = 60 s                  # mensagem cai de valor

# Produtor / borda
função admitir(msg):
    se fila.profundidade >= profundidade_maxima:
        métrica("rejeitada_por_pressao").incrementar(tipo = msg.tipo)
        retornar REJEITADA(espera_sugerida = estimar_drenagem(fila))   # propaga ao cliente
    fila.publicar(msg com carimbo = agora())
    retornar ACEITA

# Consumidor
configurar consumo:
    modo_confirmacao   = manual
    max_nao_confirmadas = 20            # pré-busca: ajustar medindo vazão e memória
    concorrencia       = concorrencia_por_instancia   # semáforo local

laço:
    msg = fila.receber()                # só chega se não confirmadas < 20
    se agora() - msg.carimbo > idade_maxima_msg:
        métrica("descartada_por_idade").incrementar(tipo = msg.tipo)
        fila.confirmar(msg)             # descarte consciente, contado
        continuar
    semáforo.adquirir()                 # bloqueia o laço: back-pressure local
    executar_async:
        tentar:
            dependencia.processar(msg)
            fila.confirmar(msg)
        em erro transitório ou não classificado, com msg.entregas < limite_entregas:
            fila.rejeitar_com_atraso(msg, espera_exponencial_com_jitter)
        em qualquer outro erro:             # permanente, ou limite esgotado
            fila_morta.enviar(msg, motivo)  # durável antes de confirmar; se falhar, rejeitar com atraso
            fila.confirmar(msg)             # nenhum caminho deixa a vaga de não confirmada presa
        finalmente:
            semáforo.liberar()

# Dependência fora do ar: pausar o consumo, em vez de esgotar entregas (tópico 08)

# Observabilidade e alarme
a cada 10 s:
    idade_cabeca = agora() - fila.mais_antiga().carimbo
    se idade_cabeca > 0.7 * meta_latencia_espera: alertar("fila envelhecendo")
    se taxa_entrada_media(5 min) >= taxa_saida_media(5 min) e profundidade crescendo:
        alertar("acúmulo que não drena")   # ação: limitar admissão, desviar antigo, descartar por idade

# Plano de acúmulo (acionado por operação)
se idade_cabeca > limite_critico:
    mover mensagens com idade > idade_maxima_msg para fila_acumulo   # processada só com fila viva vazia
    limitar admissão do produtor responsável proporcionalmente ao seu acúmulo
```

Leitura do exemplo: a fila limitada em 4.500 mensagens com saída de 150 msg/s garante espera máxima de 30 s; o semáforo transforma a lentidão da dependência em pressão sobre o laço de consumo; a pré-busca de 20 mantém o canal cheio sem prender trabalho em demasia; a rejeição na borda leva a pressão ao cliente; a validade impede que o consumidor gaste capacidade no que já não vale.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 11 (Stream Processing, seção sobre sistemas de mensageria: descartar, enfileirar ou aplicar back-pressure) — (não aberto: citado por conhecimento consolidado; trecho da regra corroborado por resumo de leitores em https://alivedise.github.io/backend-engineering-essentials/messaging/backpressure-and-flow-control e pelas fontes abertas abaixo) — embasa: as três respostas possíveis (descartar, acumular, bloquear), o risco de filas sem limite, consumidor lento e atraso.
- Roland Kuhn, Brian Hanafee e Jamie Allen, *Reactive Design Patterns*, cap. 16 (Flow control patterns: Pull, Managed Queue, Drop, Throttling) — página da editora aberta: https://www.manning.com/books/reactive-design-patterns (descrição e dados; sem o texto do capítulo; a página do capítulo em oreilly.com retornou 403) — (não aberto: citado por conhecimento consolidado; o conteúdo do capítulo) — embasa: fluxo por demanda (pull), fila gerenciada com métrica acionável e descarte sob sobrecarga severa; confirmado pela especificação de streams reativos e pelos blogs abaixo.
- Michael Nygard, *Release It!* — sugerido pelo curador; não aberto e não usado para embasar regra.

**Artigos/papers**

- Nenhum aberto. A especificação abaixo cumpre o papel de fonte normativa.

**Blogs**

- Amazon Web Services, "Avoiding insurmountable queue backlogs" (Amazon Builders' Library) — https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs (redirecionamento de https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/) — embasa: acúmulo que não drena (capacidade sobressalente), filas por carga e desvio de excesso, validade e fila de acúmulo, idade da mensagem como métrica, relação de Little para concorrência, prazo de visibilidade e reentrega paralela, pressão proporcional ao acúmulo.
- Fred Hébert, "Queues Don't Fix Overload" — https://ferd.ca/queues-don-t-fix-overload.html — embasa: filas apenas adiam e ampliam a falha; escolha entre back-pressure e descarte; pressão deve chegar à borda; identificar o gargalo real; idempotência como apoio à rejeição e reenvio.
- Martin Thompson, "Applying Back Pressure When Overloaded" (Mechanical Sympathy) — https://mechanical-sympathy.blogspot.com/2012/05/apply-back-pressure-when-overloaded.html — embasa: fila ilimitada eleva latência e esgota memória; fórmula latência máxima = (tempo da transação ÷ unidades concorrentes) × profundidade; rejeitar o excesso e sinalizar a montante; descartar dado velho quando a atualidade importa; monitorar profundidade.

**Sites/guias de referência**

- Reactive Streams, especificação (versão 1.0.4, README do repositório oficial) — https://github.com/reactive-streams/reactive-streams-jvm/blob/v1.0.4/README.md — embasa: demanda aditiva por `request(n)`; produtor nunca envia além do solicitado; buffers limitados controlados pelo consumidor; pedido unitário ineficiente; fonte que não desacelera exige buffer limitado ou descarte.
- Microsoft, Azure Architecture Center, "Queue-Based Load Leveling pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling — embasa: nivelamento de carga; fila cresce se a média de entrada excede a de saída; escala automática sem limitar a taxa agregada à dependência apenas transfere a sobrecarga; quando não usar.
- RabbitMQ, "Consumer Prefetch" — https://www.rabbitmq.com/docs/consumer-prefetch — embasa: limite de mensagens não confirmadas por consumidor; escopo por consumidor × por canal e custo da coordenação global.
- RabbitMQ, "Consumer Acknowledgements and Publisher Confirms" — https://www.rabbitmq.com/docs/confirms — embasa: confirmação automática sem limite inunda o consumidor; efeito da pré-busca em vazão e memória; faixa usual de dezenas a poucas centenas e ajuste por tentativa e erro.
- "Backpressure and Flow Control" (Backend Engineering Essentials) — https://alivedise.github.io/backend-engineering-essentials/messaging/backpressure-and-flow-control — embasa: estratégias bloquear/descartar mais antigo/descartar mais novo/shedding; descarte sempre contado; política por fronteira; sinais de acúmulo (profundidade sustentada, lag).
