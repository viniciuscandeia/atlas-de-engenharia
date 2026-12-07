---
categoria: casos-reais
slug: linkedin-espresso
titulo: "Espresso: document store distribuído do LinkedIn"
empresa: "LinkedIn"
ano: 2015
dificuldade: senior
frequencia: media
atlas: [banco-de-dados/19-escolha-do-modelo-de-dados, banco-de-dados/20-modelagem-nao-relacional, banco-de-dados/18-sharding, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/23-cdc-captura-de-mudancas, banco-de-dados/15-migrations-de-schema, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover]
---

# Espresso: document store distribuído do LinkedIn

## Contexto e escala

O LinkedIn, rede profissional, apresentou o Espresso em post de engenharia de 21 de janeiro de 2015 (Aditya Auradkar e Tom Quiggle). Escala declarada no post: cerca de 30 aplicações (Member Profile, InMail, partes da Homepage e dos aplicativos móveis), mais de uma dúzia de clusters de produção, milhões de registros por segundo no pico e "fonte da verdade" para centenas de terabytes de dados (sem contar réplicas).

O projeto nasceu em 2011, quando o time de Distributed Data Systems listou os requisitos: elasticidade, consistência (leitura após escrita e leituras eventualmente consistentes, índices secundários consistentes, transações dentro de uma partição), distribuição configurável (número de partições e fator de replicação por banco), tolerância a falhas sem intervenção de operador, indexação secundária, evolução de esquema sem parada e sem DBA, fluxo de captura de mudanças e carga em massa de conjuntos de dados offline (por exemplo, vindos do HDFS).

## O problema

Dois sistemas pré-existentes não atendiam. Segundo o post:

**Bancos relacionais estilo Oracle**
- Evolução de esquema exigia `ALTER TABLE` caros e intervenção manual de DBA.
- Provisionar shards era manual e com configuração específica por aplicação.
- Failover entre data centers usava modo mestre/escravo, com coordenação de DBA e alguma parada.
- Custo: hardware caro e licenças anuais de software.

**Voldemort (chave-valor)** atendia bem o acesso por chave, mas faltava um fluxo de captura de mudanças consistente na linha do tempo e outros recursos de banco relacional.

## Por que a solução óbvia falhou

**Continuar com o relacional e adicionar mais shards.** O problema não era capacidade de uma tabela, e sim o custo operacional repetido: cada shard novo, cada mudança de esquema e cada failover demandavam trabalho manual, e o licenciamento crescia junto.

**Usar o chave-valor para tudo.** Funcionava para acesso por chave, mas o produto precisava de documentos agrupados (todas as mensagens de uma caixa de entrada), índices secundários, transações locais e, principalmente, um stream de mudanças ordenado para alimentar índices de busca e caches. O post não explica por que o Voldemort não poderia ganhar esses recursos; apenas aponta a falta (a decisão de construir foi uma escolha, e uma leitura de que adaptar custaria mais é **inferência**).

## Solução recomendada

O Espresso é um armazenamento de documentos distribuído, com roteamento por partição, MySQL por baixo e coordenação delegada a componentes dedicados.

**Modelo de dados.** Hierarquia banco, tabela, coleção, documento. Esquemas de banco e tabela em JSON; esquema de documento em Avro, com evolução zero downtime (adicionar campo opcional permite promover documentos da versão 1 à 2). A chave da tabela tem várias partes: a primeira é a **chave de partição**, as demais são subchaves. Exemplo do post: tabela `Messages` com `MailboxID` como chave de partição e `MessageID` como subchave; `/MailboxDB/Messages/100` é uma **coleção** (todas as mensagens da caixa 100) e uma chave completa é um **documento**.

**Componentes.**

- **Router:** proxy HTTP sem estado. Extrai o banco da URL, calcula o hash da chave de partição e encaminha ao nó de armazenamento certo, com tabela de roteamento em cache local atualizada via ZooKeeper. Multi-gets entre partições são espalhados em paralelo e depois mesclados.
- **Storage nodes:** hospedam conjuntos de partições. Os documentos são guardados com metadados (checksum, data de modificação, versão do esquema, flags). O motor é plugável, e todas as implantações de produção usam MySQL com InnoDB; os binlogs do MySQL fazem a replicação dentro do cluster e alimentam o Databus. Índices secundários são atualizados sincronamente com os dados, então a consulta depois da escrita nunca devolve resultado velho. Transações são locais: não há transação entre coleções, pois elas podem estar em partições e nós diferentes.
- **Helix (gerência de cluster):** calcula o estado ideal e emite transições para aproximar o estado real; restrições: exatamente 1 mestre por partição, até *n* escravos configuráveis, distribuição uniforme, nunca duas réplicas da mesma partição no mesmo nó, e promoção de um escravo quando o mestre cai.
- **Databus (captura de mudanças):** transmite as transações na ordem de commit a partir dos logs do MySQL, usado para alimentar índices de busca, caches e a replicação entre data centers.
- **Data replicator:** consumidor do Databus que repassa commits entre clusters geo-replicados, em lotes por partição, com checkpoint no ZooKeeper.
- **Snapshot service:** restaura backups, gera arquivos Avro por tabela para ETL no HDFS e arquivos de bootstrap para consumidores novos do Databus.

**Consistência e falhas.** Cada partição tem um relógio de 64 bits, o **SCN** (System Change Number): 32 bits altos de geração e 32 baixos de sequência. Cada transação confirmada incrementa a sequência; cada troca de mestre incrementa a geração e zera a sequência (exemplo do post: de (1,4) vira (2,1) após failover). Nós registram znodes efêmeros no ZooKeeper; a falha é detectada por fechamento de socket ou perda de batimento; o Helix promove um escravo. Há uma janela curta de indisponibilidade de escrita, e o router lê dos escravos enquanto isso. Backups são por partição, com o SCN registrado, para a instância restaurada alcançar as mudanças posteriores.

```mermaid
flowchart LR
    C[Cliente HTTP] --> R[Router sem estado]
    R -->|hash da chave de partição| M[Storage node: mestre da partição, MySQL]
    R -->|leitura eventual| S[Storage node: escravo da partição]
    M -->|binlog: replicação intra-cluster| S
    M -->|commits em ordem, com SCN| DB[Databus]
    DB --> IDX[Índices de busca e caches]
    DB --> DR[Data replicator]
    DR --> RC[Outro data center]
    H[Helix] -->|estado ideal: 1 mestre, n escravos| M
    H --> S
    ZK[(ZooKeeper)] --> H
    ZK --> R
```

## Resultados

O post traz escala e requisitos, não benchmark. O que ele afirma:

- Cerca de 30 aplicações, mais de uma dúzia de clusters de produção, milhões de registros por segundo no pico, centenas de terabytes como fonte da verdade.
- Evolução de esquema sem DBA e sem parada, failover automático, fator de replicação e partições configuráveis por banco: são propriedades descritas do desenho.
- O texto não traz comparação de custo, latência ou disponibilidade com o Oracle ou o Voldemort, nem números de ganho.

## Lição reaproveitável

Padrão: **particionar pela chave que agrupa o acesso, manter a atomicidade só dentro da partição, delegar a coordenação a um gerenciador de cluster e expor um stream ordenado de mudanças** (partição + mestre por partição + log como fonte de derivados).

1. Escolha a chave de partição para que o que se lê junto fique junto (todas as mensagens de uma caixa): isso viabiliza transações locais e consultas por coleção sem coordenação distribuída.
2. Delegue posicionamento de partições, eleição e redistribuição a um gerenciador declarativo (aqui, o Helix com restrições de 1 mestre e *n* escravos), no lugar de scripts e DBAs.
3. Publique as mudanças em ordem de commit com um relógio por partição; índices, caches e outros data centers viram consumidores, e backups ganham ponto de retomada.
4. Evolução de esquema como característica de primeira classe: esquema versionado e regras de compatibilidade evitam o `ALTER TABLE` em produção.

**Quando aplicar:** muitos times com dados de domínio diferentes, alto volume, necessidade de consultas por coleção, índices e stream de mudanças, e custo operacional manual do relacional virou o gargalo.

**Quando não aplicar:** o conjunto de dados cabe confortavelmente em um banco relacional gerenciado; os dados exigem transações entre partições; a equipe não tem capacidade de operar um sistema próprio. O Espresso permite apenas transações dentro de uma partição, e isso é limite, não detalhe. Construir um armazenamento próprio é decisão cara: o post não discute alternativas de mercado, então qualquer comparação com produtos atuais fica fora do que a fonte sustenta.

## Como usar numa entrevista

Cite em: "projete um armazenamento de documentos ou chave-valor distribuído", "como particionar e replicar um banco com failover automático", "como manter índices e caches derivados do banco consistentes" e "como evoluir esquema sem downtime".

Frase pronta: "O LinkedIn construiu o Espresso porque o Oracle exigia DBA para shard, esquema e failover, e o Voldemort não tinha stream de mudanças ordenado. Particionam por chave (MailboxID), com um mestre por partição e escravos, transações só dentro da partição, o Helix cuidando de quem é mestre, e o Databus transmitindo commits em ordem para índices, caches e outros data centers."

Aprofundamentos que o entrevistador pode puxar: o que o SCN resolve (ordem por partição e detecção de troca de geração); o que perde na janela de failover; por que índice secundário sincronizado com a escrita e o que isso custa; como restaurar uma partição de backup e alcançar o stream.

## Ligações com o Atlas

- [Escolha do modelo de dados](../../assuntos/banco-de-dados/19-escolha-do-modelo-de-dados.md): quando documento por chave de partição ganha do relacional.
- [Modelagem não relacional](../../assuntos/banco-de-dados/20-modelagem-nao-relacional.md): desenhar coleções em torno do padrão de acesso.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): partição por hash da chave e roteamento.
- [Replicação e réplicas de leitura](../../assuntos/banco-de-dados/17-replicacao-e-replicas-de-leitura.md): mestre e escravos por partição.
- [CDC: captura de mudanças](../../assuntos/banco-de-dados/23-cdc-captura-de-mudancas.md): o papel do Databus lendo logs do banco.
- [Migrations de schema](../../assuntos/banco-de-dados/15-migrations-de-schema.md): o custo do `ALTER TABLE` que o Espresso evita.
- [Compatibilidade e evolução de schema](../../assuntos/apis-e-contratos/14-compatibilidade-e-evolucao-de-schema.md): regras de compatibilidade do Avro.
- [Detecção de falhas e failover](../../assuntos/resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover.md): znodes efêmeros, batimento e promoção de escravo.
- Perguntas relacionadas: [Key-value store](../system-design/15-key-value-store.md).

## Referências

**Blogs**
- Aditya Auradkar e Tom Quiggle, *Introducing Espresso: LinkedIn's hot new distributed document store*, LinkedIn Engineering, 21/01/2015 — https://engineering.linkedin.com/espresso/introducing-espresso-linkedins-hot-new-distributed-document-store — embasa: escala, motivação (Oracle e Voldemort), requisitos de 2011, modelo de dados, router, storage nodes, Helix, Databus, SCN e failover (fonte primária da empresa)

**Sites/guias de referência**
- Apache Helix, página oficial — https://helix.apache.org/ — embasa: Helix como framework genérico de gerência de cluster para recursos particionados e replicados, com modelo de estados declarativo (a página não menciona a origem no LinkedIn)
- LinkedIn, repositório do Databus no GitHub — https://github.com/linkedin/databus — embasa: Databus como sistema de captura de mudanças a partir de logs de transação, com latência de milissegundos e suporte a fontes Oracle (fonte primária da empresa)
