---
categoria: casos-reais
slug: github-gh-ost-migracao-de-schema
titulo: "gh-ost: migração de schema online sem triggers"
empresa: "GitHub"
ano: 2016
dificuldade: senior
frequencia: alta
atlas: [banco-de-dados/15-migrations-de-schema, entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao, banco-de-dados/23-cdc-captura-de-mudancas, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/13-locks-e-contencao-no-banco]
---

# gh-ost: migração de schema online sem triggers

## Contexto e escala

O GitHub usa MySQL com um mestre e réplicas, com o motor InnoDB. Em 1º de agosto de 2016 o time de infraestrutura de banco liberou como código aberto (licença MIT) o gh-ost, ferramenta de migração de schema online "sem triggers", escrita principalmente por Shlomi Noach. A fonte diz que a empresa faz mudanças de schema várias vezes por dia e que, na data do post, o gh-ost já executava todas as migrações de produção. O post não traz números de tráfego; apenas que há tabelas "vazias e de muitas centenas de GB".

## O problema

Adicionar, mudar ou remover colunas e índices em MySQL bloqueia a tabela no comportamento padrão. Com um produto que evolui diariamente, isso precisa acontecer sem impacto ao usuário, sem janelas de madrugada e sem derrubar o mestre. Com o crescimento de volume, o GitHub passou a tratar muitas migrações como "operações de risco": algumas só rodavam fora do horário de pico ou em fins de semana, outras causavam indisponibilidade do MySQL de forma recorrente.

## Por que a solução óbvia falhou

As opções existentes, segundo a fonte:

1. **Migrar numa réplica e promovê-la a mestre:** exige mais hosts, mais tempo e rastreamento por host (réplicas que caem, restauram backup ou são provisionadas depois); a promoção causa uma breve indisponibilidade; coordenar várias mudanças ao mesmo tempo é difícil.
2. **Online DDL nativo do InnoDB:** só é "online" no servidor onde roda; o fluxo de replicação serializa o `ALTER` e causa atraso de replicação; não pode ser interrompido (matar no meio gera rollback longo ou corrupção do dicionário de dados); não faz throttle nem pausa sob carga.
3. **Ferramentas por triggers** (pt-online-schema-change, Facebook OSC, LHM, oak-online-alter-table), que o GitHub usava havia anos. Todas criam uma tabela *fantasma* (ghost) com o novo schema, copiam linhas aos poucos e propagam cada INSERT/UPDATE/DELETE do original para a fantasma por **triggers**, até trocar as tabelas. Problemas relatados:
   - triggers são código interpretado, que soma custo a cada query da tabela migrada;
   - disputam locks numa segunda tabela dentro da mesma transação da query original; o GitHub viu "quase ou completo travamento" de tabela ou banco inteiro e paradas de segundos a um minuto ao remover triggers de tabela movimentada (locks de metadados);
   - **não pausam de verdade**: dá para suspender a cópia de linhas, mas não os triggers, pois removê-los perde dados; o mestre caiu pela carga dos triggers mesmo com a migração em throttle;
   - impedem rodar migrações concorrentes e não permitem testar de modo fiel numa réplica (a réplica aplica de forma single-thread, em statement-based).

## Solução recomendada

O gh-ost troca triggers por **leitura do binlog**: ele se conecta como se fosse uma réplica, lê os eventos de mudança (o binlog deve estar em formato por linha; a fonte diz que, se o mestre usa formato por statement, o gh-ost lê de uma réplica que traduz isso, e pode reconfigurá-la) e aplica as mudanças na tabela fantasma de forma assíncrona. Também faz a cópia de linhas em lotes. Escritas de cópia e de eventos do binlog são serializadas pelo próprio gh-ost, de modo que o mestre vê uma única conexão escrevendo de modo sequencial, algo próximo de um ETL.

Como o gh-ost controla todas as escritas, o throttle é **total**: suspende cópia e aplicação (só mantém batimentos cardíacos mínimos numa tabela interna). Os controles de throttle são: carga (por exemplo `Threads_running=30`), atraso de replicação (heartbeat próprio), query arbitrária (ex.: só em certo horário), arquivo-sentinela e comando do usuário via socket UNIX ou TCP. Parâmetros como `chunk-size` e `max-lag-millis` mudam com a migração em execução, sem reiniciar.

O **cut-over** (troca final) usa, conforme a documentação do projeto, um swap atômico em dois passos: uma conexão segura um lock enquanto outra tenta o `RENAME` atômico; uma tabela-sentinela impede que o `RENAME` execute antes da hora. Ou a troca ocorre atômica (as conexões pendentes ficam bloqueadas por pouco tempo e seguem na tabela nova) ou falha por timeout e o sistema volta ao estado anterior. A fonte também permite **adiar** o cut-over com um arquivo-sentinela: a cópia termina, o gh-ost segue aplicando mudanças e a troca só acontece quando o operador liberar.

```mermaid
flowchart LR
    APP[Aplicação] -->|INSERT UPDATE DELETE| ORIG[(Tabela original no mestre)]
    ORIG -->|binlog| BL[[Binlog]]
    BL -->|lê como réplica| GH[gh-ost]
    ORIG -->|cópia em lotes| GH
    GH -->|1 conexão, escrita serializada| GHOST[(Tabela fantasma com novo schema)]
    THR{{Throttle: carga, lag, query, arquivo, socket}} -.pausa tudo.-> GH
    GH ==>|cut-over: RENAME atômico, adiável| SWAP[Tabela fantasma assume o nome]
```

**Como o GitHub ganhou confiança:** `--test-on-replica` roda a migração numa réplica, para a replicação, troca e desfaz a troca e deixa as duas tabelas para comparação. Réplicas dedicadas executavam continuamente uma migração "vazia" (`engine=innodb`) em todas as tabelas de produção, comparando checksum da tabela original e da fantasma. Foram milhares de migrações bem-sucedidas em réplicas antes da primeira no mestre.

## Resultados

- A fonte **não publica números de desempenho** (latência, carga ou tempo de migração antes e depois); os ganhos são qualitativos: pausa total, controle dinâmico, auditoria por socket e teste em réplica.
- Fato citado: o gh-ost passou a executar todas as migrações de produção do GitHub, diariamente, e as tabelas de produção, de vazias a centenas de GB, tinham passado por várias migrações de teste em réplica com checksum idêntico.
- O custo declarado: o trabalho ainda dependia de binlog por linha e de uma réplica ou mestre configurados para isso.

## Lição reaproveitável

Padrão: **capturar mudanças pelo log do banco (CDC) em vez de ganchos síncronos no caminho de escrita**, para desacoplar a carga da migração da carga da aplicação e ganhar controle (pausa, throttle, teste).

**Quando aplicar:** copiar ou transformar dado vivo enquanto a origem recebe escrita (migração de schema, mover tenant, reindexação, réplica para outro sistema); sempre que a operação em segundo plano precise ser pausável.

**Quando não aplicar:** tabelas pequenas, em que um `ALTER` nativo online termina em instantes; ambientes sem binlog por linha acessível; mudanças que o próprio banco já faz de forma instantânea. Também exige cuidado com chaves estrangeiras e com triggers existentes na tabela (**inferência**: o post não discute essas restrições, que constam na documentação do projeto, que não foi lida por inteiro aqui).

## Como usar numa entrevista

Cite em: "como alterar uma tabela de 500 GB sem downtime", "migração de banco travou a tabela" (incidente), "CDC: para que serve?", "expand/contract em migrações" e "como testar uma operação perigosa em produção".

Frase pronta: "Ferramentas por trigger, como o pt-osc, pagam o custo em cada escrita e não pausam de verdade, porque desligar o trigger perde dados. O GitHub fez o gh-ost ler o binlog e aplicar numa tabela fantasma por uma única conexão serializada: dá para pausar tudo, ajustar parâmetros com a migração rodando e adiar o RENAME final. Eu seguiria esse desenho, validando antes em réplica com checksum."

Aprofundamentos: o que acontece se o cut-over falhar; como lidar com atraso de replicação; por que o `RENAME` precisa de sentinela; compatibilidade de código com os dois schemas durante a migração.

## Ligações com o Atlas

- [Migrations e evolução de schema](../../assuntos/banco-de-dados/15-migrations-de-schema.md): DDL que bloqueia versus online, tabela sombra e backfill.
- [Migrations sem downtime coordenadas com a implantação](../../assuntos/entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao.md): a ordem entre mudança de schema e de código.
- [CDC: captura de mudanças](../../assuntos/banco-de-dados/23-cdc-captura-de-mudancas.md): ler o log do banco é a ideia central do gh-ost.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): atraso de replicação como sinal de throttle e réplica como ambiente de teste.
- [Locks e contenção no banco](../../assuntos/banco-de-dados/13-locks-e-contencao-no-banco.md): a disputa de locks dos triggers e o lock de metadados no fim da migração.
- Pergunta relacionada: [Migração de banco travou a tabela](../incidentes/17-migracao-de-banco-travou-tabela.md).

## Referências

**Blogs**
- Shlomi Noach (GitHub), *gh-ost: GitHub's online schema migration tool for MySQL*, 2016 — https://github.blog/news-insights/company-news/gh-ost-github-s-online-migration-tool-for-mysql/ — embasa: alternativas e limites, problemas dos triggers, funcionamento, throttle, teste em réplica e uso em produção (fonte primária da empresa)

**Sites/guias de referência**
- Documentação do gh-ost, *Why triggerless?* — https://raw.githubusercontent.com/github/gh-ost/master/doc/why-triggerless.md — embasa: custo de interpretação, locks e impossibilidade de pausar triggers
- Documentação do gh-ost, *Cut-over step* — https://raw.githubusercontent.com/github/gh-ost/master/doc/cut-over.md — embasa: swap atômico em dois passos com tabela-sentinela e a falha do rename não atômico do Facebook OSC
