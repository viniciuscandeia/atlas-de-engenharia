---
assunto: banco-de-dados
topico: escolha-do-modelo-de-dados
resumo: Critérios para escolher entre relacional, documento, chave-valor, colunar largo, grafo e modelos especializados, com o relacional como padrão e a persistência poliglota como exceção justificada.
quando_ler: ao decidir qual tipo de banco usar num sistema novo ou num novo componente, ao avaliar adicionar um segundo banco, ou ao suspeitar que o banco atual não serve para a carga
relacionados: [banco-de-dados/01-fundamentos-do-modelo-relacional, banco-de-dados/03-modelagem-logica-e-normalizacao, banco-de-dados/06-desnormalizacao-consciente, banco-de-dados/07-padroes-de-modelagem-recorrentes, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/16-particionamento, banco-de-dados/18-sharding, banco-de-dados/20-modelagem-nao-relacional, banco-de-dados/21-oltp-olap-e-armazenamento-colunar, banco-de-dados/23-cdc-captura-de-mudancas, sistemas-distribuidos-e-consistencia, decisoes-e-documentacao, custo-e-eficiencia, componentes-comuns-de-produto, ia-como-componente]
---
# Escolha do modelo de dados e do tipo de banco

## Conceitos

**Modelo de dados** é a forma como o banco apresenta a informação e as operações permitidas sobre ela: tabelas com relações (relacional), agregados hierárquicos autocontidos (documento), pares chave-valor opacos (chave-valor), linhas com famílias de colunas esparsas particionadas por chave (colunar largo, ou wide-column), nós e arestas (grafo), e modelos especializados para um tipo de dado e de consulta (séries temporais, busca textual, vetores de similaridade, arrays científicos). O modelo decide quais perguntas são baratas, quais são caras e quais são impossíveis sem código na aplicação.

**Escolher o modelo é escolher o formato das consultas, não o formato dos dados.** Quase qualquer dado cabe em qualquer modelo. O que difere é o custo de responder cada pergunta e de manter a consistência ao alterar. A decisão parte de três eixos:

1. **Padrões de acesso**: quais leituras e escritas existem, com que frequência, latência, seletividade e variabilidade. Consultas conhecidas e fixas favorecem modelos desenhados em torno da consulta (documento, chave-valor, colunar largo). Consultas imprevisíveis, ad hoc e com junções favorecem o relacional.
2. **Forma e relacionamentos dos dados**: dados em árvore lidos sempre inteiros (agregado) versus dados com muitas relações muitos-para-muitos e referências compartilhadas versus grafos com travessias de profundidade variável.
3. **Garantias exigidas**: atomicidade multi-registro, integridade referencial, isolamento, durabilidade, consistência entre réplicas, escala de escrita e disponibilidade durante partição de rede.

**Famílias e o que cada uma troca.**

| Família | Força real | Limite real |
|---|---|---|
| Relacional | Consultas ad hoc, junções, integridade declarativa, transações multi-linha, otimizador maduro, independência de dados (o esquema de armazenamento pode mudar sem quebrar consultas) | Escala de escrita horizontal exige trabalho explícito (particionamento, sharding); impedância entre objetos da aplicação e linhas; esquema rígido pede migrações |
| Documento | Agregado lido e gravado como um todo, esquema flexível por documento, boa localidade, mapeamento direto para objetos | Junções e relações muitos-para-muitos viram código na aplicação ou duplicação; atualização parcial de agregado grande é cara; integridade entre documentos fica por conta da aplicação |
| Chave-valor | Latência previsível e altíssima vazão em acesso por chave; simples de operar e de escalar horizontalmente | Sem consulta por valor nem índices secundários nativos; o valor é opaco; junção e multi-get são da aplicação |
| Colunar largo | Escrita massiva e leitura por chave de partição e faixa de ordenação, escala horizontal quase linear, disponibilidade alta | Consulta tem de ser conhecida antes de modelar; sem junções e com índices secundários limitados; consistência normalmente ajustável e mais fraca |
| Grafo | Travessias profundas e de comprimento variável, consultas por padrão de relacionamento | Útil quando a pergunta é sobre caminhos e vizinhança; menos útil para agregação em massa; escala horizontal é difícil; todo grafo também se representa com duas tabelas (nós e arestas) |
| Séries temporais | Ingestão contínua ordenada por tempo, compressão, retenção e agregação por janela, descarte barato de dados antigos | Pouco adequado a atualizações pontuais e a relações entre entidades |
| Busca textual | Índice invertido, relevância, filtros e facetas sobre texto | Transações fracas ou ausentes; é uma visão derivada, não fonte de verdade |
| Vetorial | Busca aproximada por similaridade de embeddings | Resultado aproximado; tende a virar recurso de um banco de uso geral |

**O relacional é o padrão sensato.** O modelo relacional dominou todos os concorrentes por cinco décadas porque a linguagem declarativa, a independência de dados e o otimizador absorveram as boas ideias dos rivais. Sistemas que rejeitaram o modelo acabaram oferecendo linguagem declarativa semelhante, transações e suporte a JSON converge nos dois sentidos. Bancos relacionais emulam chave-valor sem esforço, armazenam documentos em tipo JSON indexável, oferecem busca textual, séries por partição temporal, grafos por tabelas e CTE recursiva, e vetores por extensão. O inverso (reengenheirar um chave-valor para modelo complexo) não é trivial. Por isso o relacional é o ponto de partida, e qualquer outro modelo precisa se justificar.

**Persistência poliglota** é usar mais de uma tecnologia de armazenamento no mesmo sistema, cada uma para o dado que melhor atende. Resolve dois problemas: arrasto de desenvolvimento ao forçar um modelo onde ele não se encaixa, e carga intensiva que exige escala em cluster. Custa: operação, monitoramento, backup e restauração, segurança e atualização de cada tecnologia; aprendizado da equipe; perda de transação única entre os dados (consistência passa a ser trabalho de aplicação ou de integração); duplicação e sincronização de dados entre stores; superfície de falha maior. O custo é por tecnologia, não por caso de uso.

**Banco multimodelo** é um único motor que expõe mais de um modelo (por exemplo relacional com documento, grafo e chave-valor). Reduz o número de componentes operados. O limite: cada modelo adicional tende a ser menos maduro, otimizado e testado do que um motor especializado, e o desempenho nos extremos (volume ou profundidade de travessia muito altos) pode não bastar. Avalie o modelo secundário como se fosse um produto separado.

**Tecnologia "chata" e orçamento de inovação.** Cada tecnologia nova consome atenção e risco da organização, que é finita; tecnologias consolidadas têm modos de falha conhecidos e novas têm incógnitas desconhecidas. O custo de adoção (operar, monitorar, testar, treinar, depurar às 3 da manhã) supera o custo de construir. Otimize para o sistema inteiro, não para o problema isolado: escolha a opção "menos pior" para o maior número de problemas.

## Regras

1. **DEVE** partir dos padrões de acesso e das garantias exigidas, não da tecnologia nem da moda. Porque: o modelo só é "certo" em relação a uma carga e a requisitos de consistência.
2. **DEVE** documentar, antes de escolher, as consultas principais (com frequência, latência alvo, volume e seletividade), o volume de dados em 1 e 3 anos, a taxa de escrita, a necessidade de transação multi-registro e a tolerância a leitura desatualizada. Porque: sem esses números a escolha é opinião e não pode ser revista com critério.
3. **DEVE** adotar banco relacional de uso geral como padrão inicial, salvo requisito mensurável que ele não atenda. Porque: cobre a maioria das cargas, dá consultas ad hoc para requisitos que ainda não existem e tem o ecossistema operacional mais maduro.
4. **DEVE** exigir de um modelo alternativo uma justificativa por escrito ligada a um requisito medido (volume, latência, forma de consulta, escala de escrita, disponibilidade), com prova de conceito sobre dados e consultas realistas. Porque: a vantagem de modelos alternativos só existe em regimes específicos.
5. **DEVE** designar uma única fonte de verdade para cada dado. Stores adicionais (cache, busca, vetorial, analítico) são visões derivadas, reconstruíveis a partir da fonte. Porque: duas fontes de verdade divergem e não há transação entre elas.
6. **DEVE** definir, para toda visão derivada, o mecanismo de sincronização (ver [captura de mudanças](./23-cdc-captura-de-mudancas.md)), o atraso tolerado e o procedimento de reconstrução total. Porque: sincronização sem dono produz inconsistência silenciosa.
7. **DEVE** registrar a escolha como decisão de arquitetura com contexto, alternativas descartadas e critérios de revisão (ver `../decisoes-e-documentacao/`). Porque: a razão da escolha se perde antes de o custo aparecer.
8. **DEVE** verificar, para qualquer banco candidato, as garantias reais de consistência, isolamento e durabilidade nas condições de falha esperadas (partição, falha de nó, relógio errado), e não os valores anunciados. Porque: há bancos que anunciam garantias que falham em teste independente.
9. **DEVERIA** preferir relacional com coluna JSON a um banco de documentos quando só parte do registro é variável ou quando há relacionamentos entre os registros. Porque: mantém transações, junções e integridade onde importam e flexibilidade onde é preciso.
10. **DEVERIA** manter a estrutura dentro do documento relativamente fixa e o documento pequeno, mesmo em campo JSON. Porque: a atualização costuma travar a linha inteira; documentos grandes e variáveis geram contenção e consultas difíceis.
11. **DEVERIA** limitar o número de tecnologias de armazenamento ao mínimo e tratar cada nova como decisão coletiva, com plano de operação (backup, restauração testada, monitoramento, atualização, segurança) pronto antes do uso em produção. Porque: o custo operacional é por tecnologia e recai sobre quem estiver de plantão.
12. **DEVERIA** modelar o acesso por consulta em modelos orientados a consulta (documento, colunar largo, chave-valor) e validar que as consultas futuras plausíveis não exigem junção. Porque: nesses modelos a consulta nova que não foi prevista costuma exigir remodelar e migrar dados.
13. **DEVERIA** isolar a tecnologia de armazenamento atrás de uma interface de repositório de domínio quando a decisão for incerta. Porque: reduz o custo de trocar, mas não elimina; os modelos têm semânticas diferentes que vazam pela interface.
14. **EVITAR** escolher banco de documentos "para não ter de definir esquema". Porque: o esquema existe de qualquer forma, passa a estar implícito no código e a cada leitura (schema-on-read), e dados antigos precisam ser tratados por todas as versões do código.
15. **EVITAR** escolher chave-valor ou colunar largo para dados com consultas desconhecidas ou ad hoc. Porque: sem índice secundário nem junção, cada pergunta nova vira varredura ou código.
16. **EVITAR** banco de grafo apenas porque os dados "têm relacionamentos". Porque: qualquer banco relacional tem relacionamentos; grafo compensa para travessias de profundidade variável, não para junções de poucos níveis.
17. **EVITAR** tratar busca textual, cache ou banco vetorial como fonte de verdade. Porque: oferecem garantias transacionais fracas e podem exigir reconstrução completa do índice.
18. **EVITAR** persistência poliglota por consequência de cada serviço escolher "seu" banco sem governança. Porque: o resultado é proliferação de tecnologias que ninguém sabe operar.
19. **EVITAR** "escala web" como justificativa sem número. Porque: um único nó relacional bem indexado e dimensionado atende volumes muito maiores do que se supõe; escalar leitura com réplicas (ver [replicação](./17-replicacao-e-replicas-de-leitura.md)) e particionar (ver [particionamento](./16-particionamento.md)) vêm antes de trocar de modelo.

## Decisões

**Roteiro de decisão (em ordem; pare no primeiro "sim" justificado por número).**

| Pergunta | Se sim | Senão |
|---|---|---|
| 1. Há requisito medido que um banco relacional de uso geral, com índices, réplicas de leitura e particionamento, não atende? | Passe à pergunta 2 | Use relacional. Fim. |
| 2. O dado é série temporal pura (ingestão contínua por tempo, consulta por janela, retenção por idade)? | Armazenamento de séries temporais, ou relacional particionado por tempo se o volume permitir | Pergunta 3 |
| 3. A carga é analítica (varrer e agregar muitas linhas, poucas colunas, leitura pesada)? | Armazenamento colunar analítico, fora do OLTP (ver [OLTP, OLAP e colunar](./21-oltp-olap-e-armazenamento-colunar.md)) | Pergunta 4 |
| 4. A pergunta central é busca textual com relevância, facetas e tolerância a erro de digitação? | Motor de busca como visão derivada (ver `../componentes-comuns-de-produto/`) | Pergunta 5 |
| 5. A pergunta central é similaridade semântica por embeddings? | Índice vetorial: primeiro o recurso do banco existente; depois motor dedicado (ver `../ia-como-componente/`) | Pergunta 6 |
| 6. O acesso é quase só por chave primária, sem consulta por valor, com latência ou vazão que o relacional não entrega (cache, sessão, contadores, filas simples)? | Chave-valor | Pergunta 7 |
| 7. O dado é um agregado hierárquico lido e gravado inteiro, de esquema variável, com poucas relações entre agregados? | Documento (ou relacional com coluna JSON se houver relações ou transações multi-registro) | Pergunta 8 |
| 8. A escrita é massiva e distribuída, a consulta é por chave de partição mais faixa, e a disponibilidade em partição pesa mais que consistência forte? | Colunar largo, com consultas modeladas de antemão | Pergunta 9 |
| 9. A pergunta central é caminho, alcance ou padrão em relacionamentos de profundidade variável (muitos saltos), e junções recursivas no relacional já foram medidas e falharam? | Grafo | Volte ao relacional e reveja o requisito |

**Forma do dado e do acesso.**

| Se | Faça | Senão |
|---|---|---|
| Dados muito relacionados, consultas variadas, integridade importa | Relacional normalizado | Veja linhas abaixo |
| Parte do registro é variável (atributos opcionais por tipo) | Relacional com coluna JSON para a parte variável e colunas tipadas para o resto | Documento só se tudo for variável |
| Agregado sempre lido inteiro, pouca relação entre agregados | Documento, ou relacional com o agregado numa coluna JSON | Relacional |
| Relações muitos-para-muitos e referências compartilhadas entre entidades | Relacional | Documento exigiria duplicar ou juntar na aplicação |
| Muitas escritas por segundo, chave bem distribuída, consulta por chave | Chave-valor ou colunar largo | Relacional particionado |
| Transação atômica entre vários registros é requisito | Relacional (ou motor distribuído com transações fortes, após validar) | Modelos com atomicidade só por registro exigem compensação |

**Número de bancos.**

| Se | Faça | Senão |
|---|---|---|
| Um banco atende com folga | Um banco | Considere um segundo |
| Um segundo modelo atende a um requisito medido e o motor atual não o suporta | Adote com visão derivada e fonte única de verdade, plano de operação completo e dono | Estenda o banco atual (extensão, tipo JSON, recurso multimodelo) |
| Um segundo modelo é conveniência de desenvolvimento | Não adote | |
| O motor multimodelo cobre o caso | Prefira se o desempenho do modelo secundário passou em teste com carga real | Use motor dedicado |
| Já há vários bancos | Inventarie, nomeie donos e consolide o que não justificar o custo | |

**Avaliação de um candidato além do marketing.**

| Critério | Como verificar |
|---|---|
| Garantias de consistência e isolamento | Análises independentes de testes de falha, documentação do modelo de consistência, teste próprio com injeção de falhas |
| Durabilidade | Comportamento do commit (fsync, replicação síncrona), configurações padrão, relatos de perda de dados |
| Maturidade | Anos em produção em cargas parecidas com a sua, versão estável, histórico de incidentes, cadência de correções |
| Operação | Backup consistente e restauração testada, atualização sem parada, observabilidade, ferramentas de migração |
| Saída | Formato de exportação, linguagem de consulta padrão ou proprietária, custo de migrar para outro motor |
| Licença e modelo de fornecimento | Risco de mudança de licença, dependência de um único fornecedor |
| Desempenho | Benchmark com seus dados e consultas, não os de benchmark publicado; medir cauda de latência (p99) |
| Comunidade e contratação | Disponibilidade de profissionais e de documentação |

> Nota (posição minoritária): a tese de que "um tamanho não serve para todos" sustenta que motores especializados superam por ordem de grandeza os de uso geral em cargas muito específicas (fluxo de eventos, armazém de dados analítico). Essa posição segue válida para essas cargas e levou à divisão entre OLTP e armazenamento colunar analítico; a posição dominante, em revisão posterior dos mesmos autores, é que para dados operacionais o relacional estendido continua vencendo e os demais modelos convergem para ele.

> Nota (posição minoritária): a visão de persistência poliglota como direção inevitável (um sistema típico terá vários stores) é mais antiga e entusiasta; a prática posterior favorece cautela: o custo operacional por tecnologia e o princípio de orçamento de inovação limitam a adoção, e a regra efetiva é "poliglota só com justificativa medida".

## Checklist

**Ao planejar**

- [ ] Listei as 5 a 10 consultas e escritas mais importantes, com frequência, latência alvo e volume.
- [ ] Estimei volume de dados e taxa de escrita para 1 e 3 anos, com os números e a premissa de cada um.
- [ ] Declarei os requisitos de consistência: transação multi-registro, integridade referencial, leitura desatualizada tolerada e por quanto tempo.
- [ ] Identifiquei se as consultas são conhecidas e estáveis ou se haverá consultas ad hoc.
- [ ] Verifiquei por que o relacional de uso geral não atende, com medição ou estimativa fundamentada, antes de considerar outro modelo.
- [ ] Considerei a variante relacional com coluna JSON antes de considerar banco de documentos.
- [ ] Defini a fonte única de verdade de cada dado e quais stores são visões derivadas.
- [ ] Defini o mecanismo, o atraso tolerado e o procedimento de reconstrução de cada visão derivada.
- [ ] Planejei operação do banco novo: backup, restauração testada, monitoramento, atualização, segurança e dono.
- [ ] Verifiquei garantias do candidato em fonte independente e fiz prova de conceito com carga e dados realistas, incluindo falhas.
- [ ] Verifiquei o caminho de saída: como exportar e migrar.
- [ ] Registrei a decisão com alternativas descartadas e gatilhos de revisão.

**Ao revisar**

- [ ] O número de tecnologias de armazenamento está justificado por requisito, e cada uma tem dono.
- [ ] Nenhum dado tem duas fontes de verdade.
- [ ] Os stores derivados são reconstruíveis e a reconstrução foi testada.
- [ ] Consultas ad hoc ou novas não exigem varredura, junção na aplicação ou remodelagem do banco.
- [ ] Atualizações parciais não reescrevem agregados grandes nem geram contenção.
- [ ] Integridade que o banco não impõe está coberta por verificação e por rotina de detecção de inconsistência.
- [ ] Os sinais de modelo errado (ver Antipadrões) não estão presentes, ou há plano para eles.
- [ ] As métricas de decisão (latência p99, vazão, tamanho, custo) estão sendo medidas e comparadas aos números do planejamento.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Banco de documentos com cópias do mesmo dado em muitos documentos, e atualizações que precisam alterar várias cópias | Normalizar o dado compartilhado (referência) ou migrar para relacional; se a duplicação for intencional, tratá-la como visão derivada |
| Aplicação faz junção manual: busca ids e consulta outro conjunto em laço | Modelo relacional ou desnormalização planejada; consulta única com junção |
| Esquema "livre" com campos que só algumas versões do código entendem; código com ramificações por versão do documento | Esquema explícito e versionado, migração dos documentos antigos, validação na escrita |
| Chave-valor onde se vasculha todas as chaves ou valores para responder uma consulta | Índice secundário ou modelo com consulta por valor (relacional ou documento com índice) |
| Colunar largo com consulta nova a cada sprint, exigindo reprocessar e remodelar tabelas | Relacional ou camada de consulta ad hoc; reservar o colunar largo para acessos fixos |
| Grafo usado para junções de 1 a 3 saltos, sem travessias profundas | Relacional com junção indexada |
| Dois bancos com o mesmo dado, sem direção de sincronização definida, e divergências descobertas por usuário | Escolher a fonte única; sincronização unidirecional por captura de mudanças; rotina de reconciliação |
| Cada equipe escolheu um banco diferente e ninguém consegue restaurar backup de todos | Padrão organizacional, inventário, dono por banco, consolidação |
| Cache ou índice de busca tratado como fonte de verdade; perda do cache leva a perda de dados | Mover a fonte de verdade para o banco durável; tratar o cache como descartável |
| Escolha do modelo por "escala futura" sem número; banco distribuído para 50 GB | Dimensionar com dados reais; começar em nó único com réplicas e índices |
| Consistência eventual aceita sem análise e depois aparecem saldos, estoques ou reservas incorretas | Mapear os invariantes de negócio; usar transação forte onde houver invariante entre registros (ver `../sistemas-distribuidos-e-consistencia/`) |
| Decisão baseada em benchmark do fornecedor | Benchmark próprio, com dados e consultas reais e cauda de latência |
| Coluna JSON usada para tudo, com consultas filtrando por campos internos sem índice | Promover campos filtrados e juntados a colunas tipadas, ou indexar a expressão ou o conteúdo |
| Documento JSON que cresce sem limite (lista que só aumenta) e é reescrito a cada atualização | Extrair a lista para tabela filha |
| Banco multimodelo adotado pelo modelo secundário, que falha na carga real | Medir o modelo secundário como produto separado; mover para motor dedicado se necessário |
| O banco "escolhido" não suporta o requisito de durabilidade configurado por padrão e ninguém sabe | Verificar e documentar a configuração de commit e replicação; testar a perda de nó |

## Exemplo agnóstico

Cenário: plataforma de pedidos com catálogo de produtos de atributos variáveis, pedidos com itens e pagamento, sessões de usuário, busca por texto no catálogo e recomendação de itens relacionados.

Passo 1: inventariar acessos.

```
Acesso                          Freq.        Latência    Forma           Consistência
A1 criar pedido (+ itens + pgto) 200/s        < 200 ms    multi-registro  forte (atômico)
A2 ler pedido por id             1.500/s      < 50 ms     agregado        forte
A3 listar pedidos do cliente     400/s        < 150 ms    faixa por data  forte
A4 ler produto por id            5.000/s      < 30 ms     agregado        leitura desatualizada 1 min OK
A5 buscar produto por texto      800/s        < 300 ms    texto, facetas  desatualizada 1 min OK
A6 sessão por token              6.000/s      < 5 ms      chave           perda tolerável
A7 relatórios gerenciais         diário       minutos     varredura+agreg desatualizada 1 h OK
```

Passo 2: aplicar o roteiro.

```
decisao(A1, A2, A3):
    atomicidade multi-registro + consultas variáveis -> relacional (fonte de verdade)
decisao(A4):
    atributos variáveis, agregado lido inteiro
    -> relacional com colunas tipadas (id, nome, preço, categoria)
       + coluna JSON para atributos variáveis
       (índice sobre o JSON para os filtros usados)
    não justifica documento separado: o produto se relaciona com pedido e estoque
decisao(A5):
    busca com relevância e facetas, relacional já medido: busca nativa não atingiu
    relevância pedida -> índice de busca como visão derivada,
    alimentado por captura de mudanças sobre a tabela de produtos
decisao(A6):
    acesso por chave, perda tolerável, latência de ms
    -> armazenamento chave-valor em memória, com expiração; descartável
decisao(A7):
    varredura analítica -> réplica de leitura primeiro; se pesar, cópia em armazenamento colunar
    analítico alimentada por captura de mudanças
recomendação de itens relacionados:
    consultas de 1 salto (itens comprados juntos) -> tabela de co-ocorrência no relacional
    grafo só se surgir requisito de profundidade variável medido
```

Resultado: um banco de verdade (relacional), duas visões derivadas descartáveis e reconstruíveis (busca, sessão), uma opcional (analítico). Três tecnologias, cada uma com requisito medido, dono e plano de operação. Sem banco de documentos, sem grafo.

Passo 3: reavaliar quando os gatilhos disparam.

```
revisar_se:
    p99 de A1 > 400 ms por 1 semana com índices e réplicas ajustados
    tamanho da tabela de pedidos > capacidade de um nó -> particionar, depois shardar
    taxa de escrita > capacidade de um nó primário
    consulta de A7 degrada A1 mesmo na réplica
    nova consulta com travessia de 4+ saltos entre entidades
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 2 "Data Models and Query Languages" (página oficial do livro; o sumário completo fica no site da editora, cuja página não pôde ser lida) — https://dataintensive.net/ — embasa: o livro compara modelos de dados e sistemas de armazenamento com seus trade-offs para apoiar a escolha por caso de uso; o conteúdo do capítulo 2 aqui citado (modelos relacional, documento e grafo, impedância objeto-relacional) vem do conhecimento do livro, não da página aberta.
- Pramod Sadalage e Martin Fowler, *NoSQL Distilled* (página oficial) — https://www.martinfowler.com/books/nosql.html — embasa: tese de persistência poliglota, ausência de árvore de decisão universal, critérios de desempenho, escalabilidade, facilidade de programação e compromissos de consistência.

**Artigos/papers**

- Michael Stonebraker e Andrew Pavlo, "What Goes Around Comes Around... And Around...", SIGMOD Record 53(2), 2024 — https://db.cs.cmu.edu/papers/2024/whatgoesaround-sigmodrec2024.pdf — embasa: o modelo relacional continua dominante; chave-valor, documento, colunar largo, busca, vetorial e grafo servem nichos ou convergem para o relacional; documento e colunar largo trocam junção e independência de dados por conveniência; grafo é sempre emulável por tabelas; relacional emula chave-valor e a conversão inversa é difícil.
- Michael Stonebraker e Uğur Çetintemel, "One Size Fits All: An Idea Whose Time Has Come and Gone", ICDE 2005 — https://cs.brown.edu/~ugur/fits_all.pdf — embasa: a posição minoritária de que cargas específicas (fluxos de eventos, armazéns de dados) são mais bem atendidas por motores especializados do que pelo motor de uso geral.

**Blogs**

- Martin Fowler, "PolyglotPersistence" — https://martinfowler.com/bliki/PolyglotPersistence.html — embasa: definição de persistência poliglota, custos (nova interface, desempenho exige conhecimento, consistência em cluster, perda da fonte única transacional), motivos para adotar e ressalva de que a maioria dos projetos ainda se beneficia do relacional.
- Dan McKinley, "Choose Boring Technology" — https://mcfunley.com/choose-boring-technology — embasa: orçamento de inovação, custo de operação e manutenção sobre o de construção, otimização pelo sistema inteiro e processo para adotar tecnologia nova.

**Sites/guias de referência**

- Documentação do PostgreSQL, "JSON Types" — https://www.postgresql.org/docs/current/datatype-json.html — embasa: relacional e documento coexistem na mesma aplicação; formato binário indexável versus texto; indexação do conteúdo e de expressões; recomendação de estrutura relativamente fixa; trava de linha inteira em qualquer atualização e, portanto, documentos pequenos.
- Jepsen, "Analyses" — https://jepsen.io/analyses — embasa: avaliação independente de garantias de consistência e durabilidade por testes com falhas de rede, relógio e nó; limitação de que ausência de achados não prova correção.
- Database of Databases (CMU), dbdb.io — https://dbdb.io/ — embasa: catálogo de bancos por modelo de dados (relacional, chave-valor, documento, grafo e outros), usado para mapear candidatos por família.
