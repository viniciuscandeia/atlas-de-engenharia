---
assunto: mensageria-e-processamento-assincrono
topico: prioridade-justica-e-isolamento-de-cargas
resumo: "Como impedir que um tipo de trabalho ou um originador atrase os demais em filas e pools de trabalhadores compartilhados: prioridade sem inanição, filas por classe de trabalho, justiça entre originadores, limite de concorrência por chave e grupos de trabalhadores dedicados."
quando_ler: "ao desenhar filas e pools de consumidores compartilhados por vários tipos de trabalho ou vários clientes, ou ao investigar atraso em uma fila causado por outro tipo de trabalho ou por um único originador"
relacionados: [mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, mensageria-e-processamento-assincrono/12-jobs-em-background, mensageria-e-processamento-assincrono/14-agendamento-de-tarefas, mensageria-e-processamento-assincrono/16-operacao-e-dimensionamento-de-sistemas-de-filas, multi-tenancy, resiliencia-e-tolerancia-a-falhas, concorrencia-e-estado]
---
# Prioridade, justiça e isolamento entre cargas de trabalho

## Conceitos

**Problema central.** Uma fila first-in-first-out (FIFO) atendida por um pool único de trabalhadores não sabe quem enviou cada mensagem, quanto custa processá-la nem quão urgente ela é. Qualquer lote grande, tarefa lenta ou reprocessamento em massa entra na frente de tudo que chegar depois. O sintoma é latência de espera, não erro: a profundidade da fila e a idade das mensagens sobem para todos, nenhum alarme de falha dispara e a reclamação chega por suporte. Adicionar trabalhadores esvazia o backlog mais rápido, mas não muda quem é atendido primeiro.

**Quatro eixos independentes.** Não confundir:

| Eixo | Pergunta | Mecanismo típico |
|---|---|---|
| Prioridade | O que é mais urgente ou importante? | Valor de prioridade na mensagem; uma fila por nível |
| Classe de trabalho | O que tem perfil de latência/custo diferente? | Fila e pool separados por classe (rápido × lento × em massa) |
| Justiça | Quem tem direito a uma fatia equilibrada? | Rodízio, fila por originador, embaralhamento, limite por chave |
| Isolamento | Quanto uma carga pode machucar outra? | Capacidade reservada, pools dedicados, concorrência limitada |

**Prioridade** reordena trabalho por importância e, por definição, é injusta: serve o alto antes do baixo. **Justiça** reparte capacidade entre originadores do mesmo nível, sem ordem de importância entre eles. Misturar os dois sem separar causa a inanição de um e fome de outro.

**Inanição (starvation).** Tarefas de prioridade baixa nunca são processadas porque sempre há trabalho mais prioritário. Ocorre quando consumidores só olham a fila de menor prioridade se as demais estiverem vazias (prioridade estrita) e a chegada de alta prioridade é contínua.

**Perfis de latência.** Trabalho interativo (segundos), de rotina (minutos) e em massa (horas) têm objetivos distintos. Pela Lei de Little, concorrência em uso = taxa de chegada × tempo de processamento: um tipo de trabalho lento ocupa muitos trabalhadores mesmo com taxa de chegada baixa. Um pool compartilhado esgota por causa de poucos itens lentos.

**Originador.** Quem enfileira: cliente, inquilino, usuário, integração, serviço interno, job de migração. É a unidade de justiça. **Chave de concorrência** é o atributo da mensagem (originador, recurso, dependência de destino) sobre o qual se limita quantas execuções simultâneas existem.

**Camadas de defesa.** O front-door (admissão com limite de taxa) não basta: depois que o trabalho está enfileirado, a fila compartilhada não permite isolar cargas. O componente assíncrono precisa se proteger sozinho com filas separadas, limites de concorrência e descarte deliberado.

## Regras

### Prioridade

1. **DEVE** definir um número pequeno de níveis de prioridade (2 a 4), cada um com objetivo mensurável de latência (ex.: "processar em até 10 s"). Porque: prioridades sem objetivo viram inflação (todo mundo marca "alta") e não orientam alocação de capacidade.
2. **DEVE** decidir explicitamente se prioridade é estrita ou ponderada e documentar o risco de inanição. Porque: prioridade estrita com chegada alta contínua deixa a classe baixa sem processamento para sempre.
3. **DEVE** garantir progresso mínimo para a classe baixa por pelo menos um destes meios: reserva de capacidade (consumidores dedicados), atendimento ponderado entre filas (ex.: 8 de alta para 2 de média para 1 de baixa a cada rodada) ou envelhecimento (elevar a prioridade com a idade da mensagem). Porque: é a única forma de evitar inanição sem abandonar a prioridade.
4. **DEVERIA** preferir uma fila (ou assinatura) por nível de prioridade a uma única fila ordenada por prioridade quando o sistema de mensageria não oferece ordenação por prioridade com custo previsível. Porque: filas separadas permitem escalar, monitorar e limitar cada nível de forma independente.
5. **DEVERIA** limitar a prioridade que o originador pode atribuir (a política decide, não o produtor, ou o produtor tem teto por contrato). Porque: caso contrário o originador mais ruidoso escolhe "alta" e esmaga os demais.
6. **EVITAR** prioridade estrita com um pool único quando há trabalho de baixa prioridade com prazo (ex.: relatório diário que precisa sair até certa hora). Porque: o prazo é violado em dias de pico sem aviso.
7. **EVITAR** usar prioridade para compensar falta de capacidade. Porque: priorizar apenas escolhe quem atrasa; se a soma das cargas de alta prioridade excede a capacidade, a solução é capacidade ou descarte.
8. **EVITAR** prioridade quando há dependência de ordem entre mensagens de níveis diferentes. Porque: reordenar por prioridade quebra a ordem causal e produz estados inconsistentes (ver [07](./07-particionamento-ordem-e-grupos-de-consumidores.md)).

### Classes de trabalho e latência esperada

9. **DEVE** separar em filas e pools distintos o trabalho com perfis de latência e custo muito diferentes (rápido interativo × lento × reprocessamento em massa). Porque: um tipo lento em fila compartilhada ocupa os trabalhadores e atrasa o rápido por Lei de Little.
10. **DEVE** rotear reprocessamento em massa, importações e retransmissões de backlog (ver [09](./09-dead-letter-queue-e-reprocessamento.md)) para uma fila própria, de baixa prioridade e com concorrência limitada. Porque: mensagens reenviadas em lote são o caso típico de "primeiro a chegar atrasa todos".
11. **DEVE** escolher a fila no ponto de publicação por tipo de dado ou classe, de modo que o consumidor infira o tratamento pelo canal. Porque: um canal por tipo de dado é o padrão clássico de roteamento e evita ramificação dentro do consumidor.
12. **DEVERIA** dimensionar cada pool pela taxa de chegada × tempo de processamento da sua classe, com folga para rajadas. Porque: dimensionar pelo conjunto mascara a classe que satura.
13. **DEVERIA** medir a idade da mensagem no momento do consumo (idade na primeira tentativa, sem contar retentativas) por classe. Porque: a idade revela atraso independentemente do tempo de processamento e filtra ruído de retentativas deliberadas.
14. **EVITAR** criar uma fila por valor de chave de cardinalidade ilimitada sem avaliar o custo de consulta. Porque: consumidores precisam varrer todas as filas e o custo de sondagem não escala para milhares ou milhões de originadores.

### Justiça entre originadores

15. **DEVE** tornar o originador (ou outra chave de justiça) visível ao agendador: como atributo da mensagem, como parte do nome da fila ou como chave do limite. Porque: sem isso nenhum mecanismo consegue ser justo.
16. **DEVE** aplicar limite de admissão ou de concorrência por originador com margem de rajada, ajustável conforme o originador cresce. Porque: o limite é a barreira contra o pico não planejado de um originador.
17. **DEVE** medir atraso (idade, tempo na fila) por originador, não só agregado. Porque: um percentil agregado esconde o originador que sofre.
18. **DEVERIA** usar rodízio entre originadores com trabalho pendente quando todos têm o mesmo direito, e rodízio ponderado quando há contratos diferentes. Porque: rodízio dá a cada originador ativo parcela igual de capacidade, independente do volume enfileirado por cada um.
19. **DEVERIA** desviar o excesso acima da taxa configurada de um originador para uma fila de transbordamento (baixa prioridade), em vez de rejeitar ou atrasar tudo. Porque: preserva o trabalho do excedente e aproxima uma fila de prioridade usando apenas filas simples. O desvio pode ser feito pelo produtor ou pelo consumidor.
20. **DEVERIA** usar embaralhamento (shuffle sharding) quando o número de originadores for grande demais para uma fila cada: mapear cada originador, por hash, a um subconjunto pequeno de k filas dentro de um conjunto de n, e enfileirar na menos carregada do subconjunto. Porque: o originador ruidoso só prejudica originadores cujo subconjunto coincide inteiramente com o seu; com C(n,k) combinações o impacto é minúsculo.
21. **EVITAR** fila única compartilhada sem chave quando existir qualquer originador capaz de enviar volume muito maior que a média (importações, integrações, lotes). Porque: um único originador esgota a capacidade dos demais.
22. **EVITAR** descartar trabalho do originador excessivo quando perda não for aceitável. Porque: limite que descarta só serve onde descartar é aceitável; senão use atraso (throttling) ou transbordamento.

### Limite de concorrência por chave

23. **DEVE** limitar a concorrência por chave (originador, recurso, dependência de destino) com contador atômico, semáforo ou limitador distribuído, adquirido antes da execução e liberado ao final em qualquer desfecho (sucesso, erro, tempo esgotado). Porque: vazamento de permissão trava a chave para sempre.
24. **DEVE** associar a permissão de concorrência a um prazo (lease) ou a batimento (heartbeat). Porque: se o consumidor morre sem liberar, a permissão expira e a chave volta a processar.
25. **DEVE**, quando o limite da chave estiver esgotado, devolver a mensagem à fila com atraso (ou movê-la para fila de espera da chave) em vez de manter o trabalhador bloqueado esperando. Porque: trabalhador esperando ocupa slot do pool e propaga o bloqueio de uma chave às demais.
26. **DEVERIA** empilhar dois níveis de limite: um por originador (justiça) e um global por dependência (proteger o destino). Porque: justiça sozinha não impede que a soma dos originadores sobrecarregue uma dependência.
27. **DEVERIA** definir a chave de forma estável e consistente em todas as mensagens (mesmo identificador canônico). Porque: identificadores diferentes para o mesmo originador dividem o limite em vários.
28. **DEVERIA** limitar também o trabalhador em voo (itens buscados, mas não confirmados) por chave. Porque: pré-busca grande acumula mensagens de uma chave nas mãos de poucos trabalhadores e esconde as demais.
29. **EVITAR** limite de concorrência por chave que dependa de ordem de chegada para equilíbrio. Porque: chaves bloqueadas no início da fila podem esconder chaves livres atrás delas (head-of-line blocking); o agendador deve varrer por chave, não por posição.
30. **EVITAR** confundir limite de concorrência com limite de taxa: concorrência limita execuções simultâneas; taxa limita inícios por unidade de tempo. Porque: tarefas lentas estouram a concorrência sem estourar a taxa. Algoritmos de taxa estão em [resiliência](../resiliencia-e-tolerancia-a-falhas/).

### Pools dedicados × compartilhados

31. **DEVE** usar pool dedicado para classes com objetivo de latência estrito, risco de contágio de falha (dependência instável, tarefas travadoras) ou perfil de recursos muito diferente (CPU intensivo, memória grande). Porque: falha ou saturação em uma classe não pode afetar outra.
32. **DEVERIA** usar pool compartilhado com reserva mínima por classe e capacidade ociosa emprestável (consumidores podem atender outra classe se a sua está vazia, devolvendo quando a própria classe voltar a ter trabalho). Porque: combina o isolamento do mínimo garantido com a eficiência de não deixar capacidade parada.
33. **DEVERIA** escalar cada pool pelo comprimento ou pela idade da sua fila. Porque: reação por classe evita que a carga de uma classe dirija o dimensionamento de outra.
34. **EVITAR** um pool dedicado por originador, exceto para originadores de contrato que exigem isolamento forte ou para atacantes/abusadores isolados temporariamente. Porque: custo de capacidade ociosa, de monitoramento e de operação cresce linearmente com o número de pools.
35. **DEVERIA** poder mover um originador problemático para capacidade dedicada de contenção (quarentena) sem alterar os demais. Porque: dá resposta rápida a abuso ou a bug no cliente sem tocar na malha comum.

### Isolamento de trabalho lento e de reprocessamento em massa

36. **DEVE** impor tempo máximo de execução por tarefa e, para tarefas longas legítimas, batimento de visibilidade (estender a reserva da mensagem enquanto há progresso). Porque: reserva menor que o tempo de processamento redeliveria a mensagem e a executaria em paralelo, gerando sobrecarga autoinfligida.
37. **DEVE** isolar reprocessamento em massa por fila, limite de concorrência e, se possível, janela de horário. Porque: o reprocessamento disputa a mesma dependência do tráfego ao vivo.
38. **DEVERIA** processar primeiro o trabalho recente quando a frescura importa (comportamento LIFO aproximado): mensagens acima de certa idade são deslocadas para uma fila de backlog atendida só quando a fila ao vivo está curta. Porque: tempo-real prefere dado novo; o antigo é completado conforme sobra capacidade.
39. **DEVERIA** aplicar expiração (TTL) ou substituição a mensagens que perdem valor com o tempo (estado cheio recente torna deltas antigos inúteis). Porque: processar o obsoleto gasta capacidade que o corrente precisa.
40. **DEVERIA** aplicar contrapressão ao produtor proporcional ao backlog da sua carga (ver [10](./10-back-pressure-e-controle-de-fluxo.md)), exceto onde aceitar o trabalho é crítico e a priorização interna cuida do resto. Porque: fila compartilhada sem visibilidade por carga não deixa filtrar o backlog por originador; filas por carga viabilizam isso.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há classes de urgência distintas e o volume de alta é limitado e previsível | Fila por nível com atendimento ponderado e reserva mínima para baixa | Fila única FIFO |
| A soma da alta prioridade pode exceder a capacidade | Descartar/atrasar na origem (limite) e dimensionar capacidade; prioridade não resolve | Prioridade estrita pode bastar |
| A classe baixa tem prazo | Reserva de capacidade ou envelhecimento | Prioridade estrita com monitoramento da idade |
| Tipos de trabalho têm duração muito diferente (ordens de grandeza) | Filas e pools separados por classe de latência | Pool único com limite de concorrência por tipo |
| Número pequeno e estável de originadores (dezenas) | Fila por originador com rodízio entre elas | Embaralhamento ou limite por chave |
| Milhares a milhões de originadores | Fila compartilhada com limite de concorrência por chave e transbordamento; ou embaralhamento sobre n filas | Fila por originador só para os grandes |
| Originador isolado precisa de contenção imediata | Mover para fila e pool de quarentena | Limite por chave mais severo |
| Dependência de destino tem capacidade finita | Limite global por dependência além do por originador | Só por originador |
| Mensagens de uma chave precisam de ordem estrita | Concorrência 1 por chave (ver [07](./07-particionamento-ordem-e-grupos-de-consumidores.md)) | Concorrência N por chave |
| Backlog enorme após interrupção | Sem ordem por chave e com dado perecível: sidelining do antigo, LIFO aproximado, capacidade extra temporária | Drenar em FIFO com capacidade extra |
| Trabalho com perda aceitável (obsolescência) | TTL e descarte | Atraso com transbordamento |
| Quotas contratuais e modelo de isolamento por inquilino | Seguir [multi-tenancy](../multi-tenancy/) | — |
| Pool dedicado custa mais que o ganho | Pool compartilhado com reserva mínima e empréstimo | Pool dedicado só para a classe crítica |

> Nota (posição minoritária): parte da literatura de produto sustenta que justiça entre originadores se resolve só com camadas de prioridade (fila de "bem-comportados" e fila de "pesados"). A posição dominante nas fontes de engenharia é que isso exige rastrear taxa por originador, o limite se desloca com o tempo e originadores pesados ainda inundam a fila baixa; por isso se prefere limite de concorrência por chave ou rodízio, mantendo prioridade para urgência.

> Nota (posição minoritária): "construir justiça" em casa só se justifica quando a fila é o núcleo do produto ou o escalonamento é incomum; fontes de fornecedores recomendam adotar camada de execução que já ofereça justiça (esta afirmação vem de uma fonte comercial e deve ser lida com esse viés).

## Checklist

**Ao planejar**

- [ ] Classes de trabalho listadas, cada uma com objetivo de latência, perfil de custo, dependências e volume esperado.
- [ ] Originadores identificados; definida a chave de justiça e onde ela viaja na mensagem.
- [ ] Decidido entre prioridade estrita, ponderada ou com envelhecimento, com mecanismo explícito contra inanição.
- [ ] Reprocessamento em massa e importações têm fila, limite de concorrência e prioridade próprios.
- [ ] Limites de concorrência por chave e globais por dependência definidos, com lease/heartbeat e liberação garantida.
- [ ] Política para excesso de um originador escolhida: atraso, transbordamento ou descarte, conforme tolerância a perda.
- [ ] Pools dedicados × compartilhados decididos por classe, com reserva mínima e política de empréstimo.
- [ ] Teto de prioridade que o produtor pode atribuir definido.
- [ ] Tempo máximo de execução e batimento de visibilidade alinhados ao tempo real de processamento.
- [ ] Rota para quarentena de originador definida.

**Ao revisar**

- [ ] Idade da mensagem no consumo medida por classe e por originador (primeira tentativa).
- [ ] Alarmes por classe: profundidade, idade máxima e vazão; não só agregado.
- [ ] Teste de carga: um originador com 100x o volume médio não degrada a latência dos demais além do objetivo.
- [ ] Teste de inanição: sob alta prioridade contínua, a classe baixa ainda progride na taxa mínima definida.
- [ ] Teste de falha: consumidor morre segurando permissão de chave; a chave volta a processar após o prazo.
- [ ] Teste de dependência lenta: a classe afetada satura sem derrubar as demais.
- [ ] Limites de chave não bloqueiam trabalhadores ociosos esperando (devolução com atraso, não espera ativa).
- [ ] Custo de sondagem de múltiplas filas medido.
- [ ] Mensagens com chave inconsistente (mesmo originador, ids diferentes) não existem.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Fila única; um cliente faz importação e a latência de todos sobe | Limite de concorrência por chave, transbordamento ou fila de lote separada |
| Todo produtor marca "alta"; a fila baixa nunca anda | Teto de prioridade por produtor; política define a prioridade; reserva mínima |
| Mensagens de prioridade baixa com idade crescente indefinidamente | Envelhecimento, atendimento ponderado ou consumidores reservados |
| Trabalhadores parados esperando o limite de uma chave | Devolver a mensagem com atraso; varrer por chave |
| Adicionar trabalhadores a cada incidente, sem efeito na ordem de atendimento | Tratar quem é atendido primeiro (justiça), não só a vazão |
| Tarefa lenta repetida em paralelo por redelivery | Reserva maior que o tempo real, batimento ou parada no vencimento |
| Reprocessamento de DLQ derruba o tráfego ao vivo | Fila própria com concorrência limitada e janela de horário |
| Uma fila por originador com milhares de filas e sondagem custosa | Embaralhamento sobre n filas ou fila compartilhada com limite por chave |
| Pool dedicado por cliente com capacidade ociosa e operação pesada | Pool compartilhado com reserva; dedicar só em contratos que exigem |
| Percentil agregado ok, clientes reclamando | Medir atraso por originador |
| Limite de taxa descartando trabalho que não pode ser perdido | Throttling (atraso) ou transbordamento |
| Backlog pós-incidente processado em FIFO enquanto dado novo espera | Sidelining do antigo e LIFO aproximado, se não há ordem por chave e o dado perde valor com o tempo |
| Dois identificadores para o mesmo cliente nas mensagens | Normalizar a chave na publicação |
| Pré-busca grande segurando muitas mensagens de uma chave | Limitar itens em voo por chave e por trabalhador |

## Exemplo agnóstico

Pseudocódigo de agendador com prioridade ponderada entre classes, rodízio entre originadores dentro da classe e limite de concorrência por chave. Esquema neutro.

```text
# Configuração
classes = [
  { nome: "interativa", peso: 8, pool_reservado: 20 },
  { nome: "rotina",     peso: 3, pool_reservado: 10 },
  { nome: "massa",      peso: 1, pool_reservado: 5  }   # nunca zero: evita inanição
]
limite_por_originador = 5          # execuções simultâneas
limite_por_dependencia["pagamentos"] = 50
teto_prioridade_do_produtor = "rotina"   # só serviços confiáveis usam "interativa"

# Publicação
publicar(msg):
    classe = classificar(msg.tipo)                 # canal por tipo/latência
    classe = min(classe, teto_do_produtor(msg.origem))
    msg.chave = normalizar(msg.originador)         # id canônico
    se taxa_do_originador(msg.chave) > limite_de_taxa(msg.chave):
        classe = "massa"                           # transbordamento, não descarte
    fila[classe].inserir(msg)

# Loop de cada trabalhador do pool
loop:
    classe = proxima_classe_ponderada()            # ciclo 8:3:1; pula classes vazias
    msg = fila[classe].proxima_por_rodizio_de_originador()
    se msg == nada:
        msg = emprestar_de_outra_classe()          # capacidade ociosa
    se msg == nada: dormir(curto); continuar

    se not adquirir(contador[msg.chave], limite_por_originador, lease=TTL):
        fila[classe].devolver(msg, atraso=jitter(2s..10s))   # nunca bloquear esperando
        continuar
    se not adquirir(contador[msg.destino], limite_por_dependencia[msg.destino], lease=TTL):
        liberar(contador[msg.chave])
        fila[classe].devolver(msg, atraso=jitter(2s..10s))
        continuar

    tentar:
        executar(msg, tempo_maximo=T, batimento_a_cada=T/3)
        confirmar(msg)
    capturar erro:
        agendar_retentativa_ou_dlq(msg)            # ver tópico 08
    finalmente:
        liberar(contador[msg.destino]); liberar(contador[msg.chave])

# Embaralhamento (muitos originadores)
n = 64 filas; k = 2
subconjunto(chave) = k filas escolhidas por hash(chave, 0..k-1)
enfileirar(msg): fila = menos_carregada(subconjunto(msg.chave)); fila.inserir(msg)
# C(64,2) = 2016 combinações; originador ruidoso afeta só quem coincide nas duas filas
```

Métricas mínimas: idade na primeira tentativa por classe e por originador, itens em voo por chave, taxa de devolução por limite, ocupação do pool por classe, profundidade das filas de transbordamento e de backlog.

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, padrões Competing Consumers (cap. 10/11), Message Dispatcher e Datatype Channel — https://www.enterpriseintegrationpatterns.com/patterns/messaging/CompetingConsumers.html — embasa: vários consumidores competindo em um canal ponto a ponto, limites de balanceamento por partição fixa e ordem; páginas oficiais do livro (excerto, não o capítulo completo)
- Idem, Message Dispatcher — https://www.enterpriseintegrationpatterns.com/patterns/messaging/MessageDispatcher.html — embasa: despachante e executores, correspondência entre mensagem e executor especializado
- Idem, Datatype Channel — https://www.enterpriseintegrationpatterns.com/patterns/messaging/DatatypeChannel.html — embasa: um canal por tipo de dado, receptor infere o tratamento pelo canal

**Artigos/papers**

- Nenhum artigo acadêmico aberto para este tópico; a lacuna é coberta pelos blogs de engenharia abaixo, de fontes primárias.

**Blogs**

- Amazon Builders' Library, *Avoiding insurmountable queue backlogs* — https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs — embasa: causas de backlog, filas por carga, embaralhamento, transbordamento, sidelining, LIFO aproximado, limites por carga, batimento de visibilidade, idade na primeira tentativa (endereço original em aws.amazon.com/builders-library redireciona para este)
- Amazon Builders' Library, *Workload isolation using shuffle-sharding* — https://builder.aws.com/content/3F06NpJ8YeoIGP8VHTw4n81pFn8/workload-isolation-using-shuffle-sharding — embasa: mecânica e matemática do embaralhamento (C(n,k)), necessidade de clientes tolerantes a falha
- Amazon Builders' Library, *Fairness in multi-tenant systems* — https://builder.aws.com/content/3Eupj3d2bo4fEvlzYbICMZNhQ3B/fairness-in-multi-tenant-systems — embasa: cotas, limites de concorrência e de taxa, rajada, descarte de carga, comportamento do cliente sob throttling
- Engineering at Meta, *FOQS: Scaling a distributed priority queue* — https://engineering.fb.com/2021/02/22/production-engineering/foqs-scaling-a-distributed-priority-queue/ — embasa: fila de prioridade distribuída, ordenação por prioridade e depois tempo de entrega, tópicos e namespaces com capacidade garantida, nack com atraso para retentativa
- Inngest, *Fixing noisy neighbor problems in multi-tenant queueing systems* — https://www.inngest.com/blog/fixing-multi-tenant-queueing-concurrency-problems — embasa: ruído de vizinho como latência, falha do FIFO, fila por inquilino × níveis de prioridade, concorrência por chave e empilhamento de limites (fonte de fornecedor, com viés comercial)

**Sites/guias de referência**

- Microsoft Learn, Azure Architecture Center, *Priority Queue pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/priority-queue — embasa: fila única × múltiplas filas, pool único × pools múltiplos, risco de inanição, aumento dinâmico de prioridade por idade, quando não usar
