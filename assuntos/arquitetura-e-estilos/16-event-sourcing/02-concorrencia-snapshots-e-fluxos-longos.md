---
assunto: arquitetura-e-estilos
topico: 16-event-sourcing/02-concorrencia-snapshots-e-fluxos-longos
resumo: Consistência na escrita por versão esperada do fluxo, quando snapshots são necessários e as alternativas para fluxos de vida longa (ciclos de vida com fechamento de período, resumo de passagem e arquivamento).
quando_ler: ao implementar o anexar de eventos com concorrência otimista, ao decidir se um agregado precisa de snapshot, ou ao modelar entidades cujo histórico cresce sem limite
relacionados: [arquitetura-e-estilos/16-event-sourcing/01-eventos-fluxos-e-reidratacao, arquitetura-e-estilos/16-event-sourcing/03-projecoes-e-modelos-de-leitura, arquitetura-e-estilos/16-event-sourcing/04-evolucao-correcao-e-dados-pessoais, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/13-locks-e-contencao-no-banco, concorrencia-e-estado, sistemas-distribuidos-e-consistencia, escalabilidade-e-performance]
---
# Concorrência, snapshots e fluxos de vida longa

## Conceitos

**Versão do fluxo.** Número do último evento do fluxo (1, 2, 3, ...). Quem carrega o fluxo guarda a versão lida. Essa versão é a base do controle de concorrência e da ordem dentro do fluxo.

**Concorrência otimista por versão esperada.** O anexar é condicional: "anexe estes eventos se, e somente se, a versão atual do fluxo ainda for N". Se outro escritor anexou no meio tempo, a versão atual é maior que N e o armazém rejeita. O primeiro escritor vence; o segundo recebe um conflito, recarrega o fluxo (aplicando os eventos que perdeu), reavalia a decisão sobre o estado novo e tenta de novo, ou devolve o conflito a quem pediu. Não há bloqueio durante a decisão: a lógica de negócio roda sobre estado lido sem lock, e a verificação é atômica só no momento do anexar. O mesmo mecanismo vale para qualquer escritor: duas instâncias do serviço, duas threads, dois comandos simultâneos.

**Valores especiais de expectativa.** Além de "versão N": "o fluxo não deve existir" (cria-se a instância, com unicidade garantida pelo identificador do fluxo), "o fluxo deve existir" e "qualquer versão" (sem verificação). O primeiro garante uma só criação por identificador (um único turno de número 8 no posto 3). Ele não garante sozinho "no máximo um turno aberto por posto", porque o turno 9 é outro identificador (ver regra 6). O último desliga a proteção e só serve para eventos sem invariante.

**Dois tipos de conflito, dois tratamentos.**

- *Conflito técnico de tentativa*: dois comandos disputaram o mesmo fluxo. Tratamento automático: recarregar, redecidir, repetir poucas vezes.
- *Conflito de edição com base em dado visto pelo usuário*: a tela mostrou uma versão e, ao enviar o comando, o fluxo já avançou. Tratamento: a leitura devolve a versão do fluxo junto com os dados, o comando a carrega de volta, e a divergência é devolvida ao usuário, que decide. Repetir sozinho aqui aplicaria a ação do usuário sobre um estado que ele não viu.

**Ordem.** A ordem dentro do fluxo é a versão, não o horário. Horários de relógio de máquinas diferentes não ordenam eventos com segurança. Consumidores globais (projeções, assinaturas) usam a posição global do log.

**Conflito entre fluxos.** A concorrência otimista protege um fluxo. Uma regra que envolve dois fluxos (um estoque que cai enquanto um pedido é feito) não é protegida por ela e precisa de reconciliação de negócio: avisar o cliente, criar pendência, estornar por evento compensatório.

**Snapshot.** Cópia serializada do estado do agregado em uma versão do fluxo. Para reidratar, carrega-se o snapshot mais recente e dobram-se só os eventos posteriores. É uma otimização de leitura: o fluxo de eventos continua sendo a fonte de verdade, e todo snapshot pode ser descartado e regerado. Tem custo: ocupa armazenamento, atrasa a escrita se gerado no mesmo momento do anexar, fica obsoleto quando a função `evolve` ou a forma do estado muda, e precisa ser consistente com os eventos.

**Alternativas ao snapshot.**

- *Medir antes*: armazéns de eventos carregam dezenas e até centenas de eventos de um fluxo em tempo desprezível; o problema costuma ser hipotético.
- *Cache em memória do agregado*: manter a instância carregada e, a cada comando, ler só os eventos novos (versão maior que a em memória). Só a primeira carga após reinício lê tudo.
- *Fluxos curtos por ciclo de vida*: a alternativa estrutural, descrita abaixo.

**Fluxos de vida longa e fechamento de período.** Fluxos longos custam mais do que a leitura: mantêm vivos esquemas antigos de evento, exigem manter snapshots, aumentam a chance de conflito (um agregado que acumula histórico tende a acumular responsabilidade) e tornam o conjunto difícil de entender. A modelagem temporal procura os ciclos naturais do domínio (turno de caixa, dia de operação de uma clínica, mês ou ano contábil, pregão) e limita o fluxo ao período ativo.

- *Fechamento*: um evento de fechamento carrega o resumo de que o próximo período precisa (saldo final, divergências declaradas), não o histórico inteiro. O próximo período abre com um evento de abertura que contém esse resumo. O evento de fechamento é um fato do negócio (resultado de uma operação verificada), não uma cópia técnica de estado como o snapshot.
- *Fluxo corrente único* (o mesmo identificador, sempre o período atual): operação simples, correções em períodos fechados mais difíceis.
- *Fluxo por período* (identificador inclui o número do período): períodos fechados ficam imutáveis e endereçáveis; exige orquestração para que só um período esteja ativo.
- *Arquivamento*: com o período seguinte aberto, os eventos do período fechado podem ir para armazenamento frio. Reconstruções de projeções que precisem desses eventos devem prever que eles chegarão fora de ordem e com posições novas, por isso o horário e os identificadores de negócio devem estar dentro dos dados do evento, e os tratadores devem ser idempotentes. Se períodos fechados ainda podem ser corrigidos, mantenha-os acessíveis.

## Regras

1. **DEVE** anexar sempre com versão esperada igual à versão lida na reidratação. Porque: sem a verificação, dois escritores decidem sobre o mesmo estado e ambos gravam, violando invariantes.
2. **DEVE** tratar a rejeição por conflito recarregando o fluxo e redecidindo, com limite de tentativas, ou devolvendo o conflito ao chamador. Porque: reaplicar os eventos já decididos sobre um estado desatualizado reproduz o erro que o controle de versão evitou.
3. **DEVE** gravar de forma atômica todos os eventos que um comando produz para um mesmo fluxo. Porque: um fluxo com metade da decisão é um estado inválido que nenhuma regra previu.
4. **DEVE** usar a versão do fluxo, e não o horário, para ordenar eventos de um fluxo. Porque: relógios de máquinas diferentes divergem e empatam.
5. **DEVE** fazer a leitura devolver a versão do fluxo e o comando de edição trazê-la de volta, quando o usuário edita com base em dado exibido. Porque: o conflito deixa de ser silencioso e vira decisão do usuário.
6. **DEVE** impor unicidade por "fluxo não deve existir" sobre um identificador derivado da regra. Para "no máximo um período aberto", use um destes desenhos: fluxo corrente único por posto, em que `decide` recusa abrir com outro aberto; ou fluxo por período em cadeia, em que o período n+1 só abre a partir do evento de fechamento do n, e fluxo fechado nunca reabre. Porque: a chave impede criar o mesmo período duas vezes, mas não impede abrir o 9 com o 8 ainda aberto.
7. **DEVE** tornar todo snapshot descartável, gravado com a versão do fluxo que representa e invalidado quando a função `evolve` ou a forma do estado mudar. Porque: um snapshot gerado por código antigo reidrata um estado errado sem avisar.
8. **DEVERIA** medir o tempo de reidratação antes de introduzir snapshots e só introduzi-los quando o requisito de desempenho estiver confirmado. Porque: snapshot é custo permanente (armazenamento, migração, obsolescência) para um ganho que muitas vezes não existe.
9. **DEVERIA** preferir fluxos curtos por ciclo de vida a snapshots como primeira resposta a fluxos que crescem. Porque: resolve também esquemas antigos, conflitos e complexidade, não só a leitura.
10. **DEVERIA** tornar comandos idempotentes (identificador de comando nos metadados, ou `decide` que devolve vazio para repetição). Porque: reenvio após timeout não pode duplicar eventos.
11. **DEVERIA**, quando o snapshot for necessário, gerá-lo em ponto escolhido (a cada N eventos, após certo tipo de evento, em segundo plano) e não a cada anexar. Porque: gerá-lo a cada escrita transfere o custo da leitura para a escrita.
12. **EVITAR** "qualquer versão" em eventos que participam de invariantes. Porque: desliga a única proteção de consistência do fluxo.
13. **EVITAR** repetir automaticamente a ação do usuário depois de conflito de edição. Porque: o usuário decidiu sobre um estado que mudou.
14. **EVITAR** tentar invariantes atômicas entre fluxos por transação distribuída; modele a regra dentro de um fluxo ou reconcilie por compensação. Porque: o custo de coordenação anula o ganho de escala por fluxo independente.
15. **EVITAR** usar horário de relógio como identificador de ordem global ou de lock. Porque: não é monotônico entre máquinas.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Conflito de anexar vindo de concorrência interna entre comandos | Recarregar, redecidir e repetir com limite de tentativas | Se conflitos são frequentes no mesmo fluxo, reduzir o agregado ou serializar comandos por fluxo (fila por instância) |
| Conflito de edição sobre dado exibido ao usuário | Devolver o conflito ao usuário com o estado atual | Repetição automática só se o comando for comutativo com a mudança concorrente |
| Fluxo pequeno (dezenas a centenas de eventos) | Reidratar sempre | Medir e então decidir |
| Fluxo grande e leitura medida como gargalo | Primeiro, ciclos de vida com fechamento; depois, cache em memória; por último, snapshot | Snapshot direto se não houver ciclo natural no domínio |
| Há ciclo natural de abertura e fechamento | Fluxo por período, com evento de fechamento carregando resumo; se correções em período fechado são frequentes, mantenha os fluxos fechados acessíveis, sem arquivar | Fluxo corrente único, se a operação simples pesa mais e correções em período fechado são raras |
| Períodos fechados raramente lidos | Arquivar em armazenamento frio após abrir o próximo | Manter no armazém se houver correção ou reconstrução frequente |
| Invariante abrange dois fluxos | Reconciliação de negócio com eventos compensatórios | Reunir os dois dentro de um limite de consistência, se a regra exigir consistência imediata |
| Snapshot necessário | Gerar em ponto escolhido, com versão do fluxo e do esquema do estado | Gerar em segundo plano se o custo de escrita for crítico |
| Precisar ordenar eventos entre fluxos | Posição global do log para consumo; carregar ordem causal por metadados de causa | Não presumir ordem entre fluxos que não a têm |

> Nota (posição minoritária): parte da literatura de cinco a dez anos atrás sugere gerar snapshot a cada N eventos (N na casa das centenas) como prática padrão e usar carimbo de horário para ordenar eventos; a posição dominante hoje é medir antes, preferir fluxo curto, e ordenar por versão do fluxo e posição global. Para o caso em que a leitura do fluxo for realmente cara, "a cada N" continua válido, com N calibrado por medição no seu armazém.

> Nota (posição minoritária): alguns autores toleram uma pequena condição de corrida (por exemplo, dois turnos abertos) e tratam a ocorrência por compensação, em vez de impor unicidade estrita. Aceitável apenas quando o negócio confirma que a exceção é rara e barata de corrigir.

## Checklist

**Ao planejar**

- [ ] O armazém oferece anexar condicional por versão esperada (ou há chave única `(fluxo_id, versao)`).
- [ ] Cada comando define o que fazer em conflito: repetir, devolver ao usuário ou reconciliar.
- [ ] A leitura para telas devolve a versão do fluxo.
- [ ] Estimativa de eventos por fluxo ao longo da vida da instância; ciclo de vida identificado quando o fluxo cresce sem limite.
- [ ] Decisão de snapshot depende de medição documentada, não de suposição.
- [ ] Regras de unicidade mapeadas para "fluxo não deve existir"; regra de "no máximo um aberto" com fluxo corrente único ou cadeia de fechamento e abertura.
- [ ] Política de arquivamento de períodos fechados e de correção em período fechado definida.

**Ao revisar**

- [ ] Nenhum anexar usa "qualquer versão" em fluxo com invariante.
- [ ] O laço de repetição tem limite de tentativas e recarrega o estado a cada tentativa.
- [ ] Snapshots trazem versão do fluxo e versão do esquema do estado, e são regeráveis.
- [ ] Eventos de fechamento carregam resumo de negócio, não cópia de estado.
- [ ] Eventos que podem ser arquivados trazem horário e identificadores de negócio nos dados.
- [ ] Nenhuma ordenação entre eventos usa horário de relógio.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Duas reservas aceitas em paralelo para o último assento | Anexar com versão esperada e recarregar em conflito |
| Laço de repetição que reenvia os mesmos eventos já decididos | Recarregar e redecidir a cada tentativa |
| Fluxo de uma conta com anos de eventos e snapshot a cada anexar | Fluxo por período com evento de fechamento; snapshot só se medido |
| Snapshots antigos reidratando estado errado após mudança de código | Invalidar por versão do esquema do estado; regerar a partir dos eventos |
| Taxa alta de conflito em um mesmo fluxo | Agregado grande demais: dividir; ou serializar comandos por instância |
| Ordenação por horário gera inversões entre máquinas | Ordenar por versão do fluxo e posição global |
| Reprocessamento duplica efeitos ao rebuscar dados arquivados | Tratadores idempotentes; chave de negócio nos eventos |
| Sistema de mensagens usado como armazém e leitura do fluxo por entidade impossível | Armazém com leitura por fluxo e anexar condicional; mensageria só para distribuir |

## Exemplo agnóstico

```
anexar(fluxo_id, eventos, versao_esperada):
  inicia transação
    versao_atual = max(versao) em eventos onde fluxo_id = ?   // 0 se não existe
    se versao_esperada é NAO_DEVE_EXISTIR e versao_atual > 0: abortar ConflitoDeVersao
    se versao_esperada é DEVE_EXISTIR e versao_atual == 0: abortar ConflitoDeVersao
    se versao_esperada é numérica e versao_atual != versao_esperada: abortar ConflitoDeVersao
    para cada evento em eventos, com i = 0, 1, 2...:
      inserir (fluxo_id, versao_atual + 1 + i, proxima_posicao_global(), evento...)
  confirma
  se violou a chave única (fluxo_id, versao):          // outro escritor anexou depois do max()
    transação revertida, nada gravado
    se versao_esperada é DEVE_EXISTIR ou QUALQUER: repetir anexar, com limite de tentativas
    senão: devolver ConflitoDeVersao                    // o mesmo conflito da verificação acima
// a leitura do max() é só um atalho; quem decide a corrida é a chave única
// a ordem em que proxima_posicao_global() aparece para leitores é tratada em 03

tratar_com_repeticao(comando, max_tentativas = 3):
  repetir ate max_tentativas:
    (estado, versao) = carregar(comando.fluxo_id)   // recarrega: vê eventos que perdeu
    resultado = decide(comando, estado)
    se resultado é Rejeitado: devolver resultado
    se resultado é vazio: devolver Aceito           // comando repetido, já atendido
    tentar anexar(comando.fluxo_id, resultado, versao)
      sucesso: devolver Aceito
      ConflitoDeVersao: continuar
  devolver Conflito

// Fechamento de período: no máximo um turno aberto por posto, com um fluxo por turno
decide(FecharTurno{}, estado Aberto):
  devolver [TurnoFechado{posto_id, numero, saldo_final, divergencia}]
decide(qualquer comando que reabra, estado Fechado):
  devolver Rejeitado("turno fechado é definitivo")    // correção entra como evento de ajuste

abrir_proximo_turno(posto_id, n):                     // n = número do último turno conhecido; 0 = nenhum
  se n == 0: saldo = saldo inicial informado na instalação do posto
  senão:
    ultimo = último estado do fluxo "Turno-{posto_id}-{n}"
    se ultimo não está Fechado: devolver Rejeitado("turno {n} ainda aberto ou inexistente")
    saldo = ultimo.saldo_final
  eventos = decide(AbrirTurno{posto_id, numero = n+1, saldo_inicial = saldo}, EstadoInicial)
  anexar("Turno-{posto_id}-{n+1}", eventos, NAO_DEVE_EXISTIR)
// duas aberturas simultâneas a partir do mesmo n: a segunda recebe ConflitoDeVersao
// n desatualizado: o fluxo n+1 já existe, e a abertura também falha
```

## Referências

**Livros**

- Betts et al. (Microsoft patterns & practices), *Exploring CQRS and Event Sourcing*, Reference 4 "A CQRS and ES Deep Dive" — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/jj591577(v=pandp.10) — embasa: versão do agregado e modos otimista e pessimista, número de versão no modelo de leitura e no comando, fila por instância de agregado, snapshots só úteis com muitos eventos, cache em memória como alternativa.
- Betts et al., *Exploring CQRS and Event Sourcing*, Reference 3 "Introducing Event Sourcing" — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/jj591559(v=pandp.10) — embasa: snapshot como opção que se mede (ex.: a cada 100 eventos), cache em memória como alternativa, chave de evento por identificador de agregado e ordem.

**Artigos/papers**

- Greg Young, *Events as a Storage Mechanism* (atribuição segundo o livro acima) — https://cqrs.wordpress.com/documents/events-as-storage-mechanism/ — embasa: snapshot como cópia do estado em um instante, snapshots assíncronos, o fluxo permanece a verdade.

**Blogs**

- Oskar Dudycz, *Optimistic concurrency for pessimistic times* — https://event-driven.io/en/optimistic_concurrency_for_pessimistic_times/ — embasa: versão esperada na escrita, rejeição em conflito, premissa de conflito raro, versão não numérica possível.
- Oskar Dudycz, *How to do snapshots in Marten* — https://event-driven.io/en/how_to_do_snapshots_in_marten/ — embasa: snapshot como otimização e não padrão, custo na escrita, alternativas (fluxo curto, fechamento de período).
- Kurrent, *How to model event sourced systems efficiently* — https://kurrentdb.kurrent.io/blog/how-to-model-event-sourced-systems-efficiently/ — embasa: problemas de fluxos longos, modelagem temporal, fechamento de período, resumo de passagem, fluxo único versus por período, unicidade por "fluxo não deve existir", arquivamento.
- Oskar Dudycz, *Event streaming is not event sourcing* — https://event-driven.io/en/event_streaming_is_not_event_sourcing/ — embasa: armazém com anexar condicional versus broker, fluxos curtos, snapshot sem ser padrão.
- Jérémie Chassaing, *Functional Event Sourcing Decider* — https://thinkbeforecoding.com/post/2021/12/17/functional-event-sourcing-decider — embasa: ciclo carregar, decidir, anexar com versão esperada, repetição após conflito, snapshot indexado pela implementação de `evolve`.

**Sites/guias de referência**

- Microsoft Azure Architecture Center, *Event Sourcing pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing — embasa: concorrência otimista (rejeita, recarrega, reavalia, repete), snapshots como otimização regenerável, conflito entre fluxos tratado por reconciliação, idempotência.
