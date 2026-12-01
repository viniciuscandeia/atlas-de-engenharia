---
assunto: arquitetura-e-estilos
topico: dados-em-arquiteturas-de-servicos
resumo: Quem é dono de cada dado, como os demais serviços o acessam e como atender consultas e relatórios que cruzam serviços sem acoplar-se aos bancos internos.
quando_ler: ao dividir dados entre serviços, ao decidir se serviços podem compartilhar banco ou tabela, ao desenhar consulta ou relatório que junta dados de vários serviços.
relacionados: [arquitetura-e-estilos/08-arquitetura-baseada-em-servicos-e-soa, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/10-granularidade-de-servicos-e-monolito-distribuido, arquitetura-e-estilos/12-interacao-entre-servicos-orquestracao-e-coreografia, arquitetura-e-estilos/13-decomposicao-de-monolito-em-servicos, arquitetura-e-estilos/15-cqrs, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/23-cdc-captura-de-mudancas, sistemas-distribuidos-e-consistencia, engenharia-de-dados-e-analitica]
---
# Propriedade e acesso a dados em arquiteturas de serviços

## Conceitos

**Por que o tema decide o estilo.** Uma arquitetura de serviços só entrega implantação, evolução e escala independentes se os dados também forem independentes. Serviços que se chamam por API mas leem e escrevem as mesmas tabelas continuam acoplados pelo esquema: qualquer mudança de coluna exige coordenação, e uma transação longa de um serviço bloqueia outro. Por isso a divisão de dados é a decisão mais cara de reverter em todo o estilo, e costuma ser a parte mais difícil da divisão de um monólito (ver [decomposição de monólito em serviços](./13-decomposicao-de-monolito-em-servicos.md)).

**Propriedade de dado.** Um serviço é dono de um dado quando é o único com autoridade para alterá-lo e para impor suas regras de negócio e invariantes. Propriedade é definida pela **escrita**: ler dados alheios (por meios controlados) é aceitável; escrever em dado alheio é o problema. O dono é a única fonte de verdade; qualquer outra cópia é derivada e potencialmente defasada.

**Dados do lado de dentro e do lado de fora.** Há duas categorias com propriedades diferentes. *Dado interior* é o dado privado do serviço, mutável, protegido por transações locais e encapsulado atrás da lógica do serviço; só a lógica do serviço o altera. *Dado exterior* é o que circula entre serviços em mensagens ou respostas de API; como não pode participar de uma transação compartilhada, deve ser tratado como um instantâneo do passado, identificado e preferencialmente imutável ou versionado, e nunca como o valor "atual". Quase todo problema de dados entre serviços nasce de tratar dado exterior como se fosse interior (por exemplo, guardar uma cópia e assumir que ela continua verdadeira).

**Três níveis de isolamento do armazenamento.** "Banco por serviço" é um princípio sobre acesso, não sobre infraestrutura. Do menor ao maior custo operacional: (1) tabelas privadas dentro de um banco compartilhado; (2) um esquema privado por serviço, com credenciais próprias e permissões restritas a esse esquema; (3) um servidor de banco por serviço. Os níveis 1 e 2 compartilham servidor mas não compartilham dados; o nível 3 isola também desempenho e falhas, e se justifica por vazão alta, requisitos de armazenamento distintos ou isolamento de falhas. O que define o princípio é que **nenhum outro serviço lê ou escreve diretamente nas tabelas do dono**; a barreira deve ser imposta por permissões, porque a convenção sozinha é contornada.

**Banco de integração.** Banco único que serve de armazenamento comum a várias aplicações e, assim, de mecanismo de integração entre elas. Seu esquema precisa atender a todos os clientes e tende a unir modelos que deveriam ser separados; costuma ser controlado por uma equipe à parte, e cada mudança é negociada entre todas as equipes que o usam. O banco vira o ponto de acoplamento mais profundo do sistema. Em arquiteturas de serviços é o antipadrão central deste tópico.

**Propriedade de tabela: três situações.**

- **Única:** apenas um serviço escreve na tabela; os demais, no máximo, leem por API. Não há problema a resolver: atribua a tabela ao serviço que escreve.
- **Comum:** a maioria ou todos os serviços precisam escrever na mesma tabela (exemplo típico: trilha de auditoria). Resolve-se criando um serviço dono dedicado e fazendo os demais enviarem seus registros a ele, em geral de forma assíncrona.
- **Conjunta:** dois ou poucos serviços precisam escrever na mesma tabela, porque o modelo mistura mais de um conceito de domínio. É o caso mais difícil.

**Quatro técnicas para propriedade conjunta.** (a) *Divisão de tabela:* separar a tabela por colunas, cada parte com um dono, ligadas por uma chave comum. (b) *Domínio de dados:* os serviços envolvidos compartilham um esquema delimitado, aberto apenas a eles. (c) *Delegação:* um serviço é o dono e o outro pede as escritas a ele pela API. (d) *Consolidação:* fundir os serviços, porque a necessidade de escrever o mesmo dado indica que eram um só.

**Quatro opções para ler dado que não é seu.**

- **Chamada entre serviços:** o consumidor pede o dado ao dono em tempo de execução. Sempre atual e sem cópia, mas acopla disponibilidade e latência ao dono.
- **Replicação de colunas:** o consumidor mantém no próprio banco uma cópia somente leitura das poucas colunas de que precisa, alimentada por eventos, lote ou captura de mudanças. Leitura local e rápida; consistência eventual e manutenção do mecanismo de sincronização.
- **Cache replicado:** cópia em memória distribuída, populada e invalidada a partir do dono. Latência mínima para leitura muito quente; invalidação difícil e operação cara.
- **Domínio de dados compartilhado:** consumidor e dono usam o mesmo esquema delimitado. Leitura forte e local, ao custo de acoplar esquema e implantação.

**Consultas que cruzam serviços.** Sem junção no banco, há duas famílias: *composição* (um compositor chama cada dono e junta o resultado em memória, na borda ou em um serviço) e *visão materializada* (um banco de leitura, desenhado para a consulta, mantido por eventos publicados pelos donos). A segunda é o mecanismo de dados do estilo descrito em [CQRS](./15-cqrs.md).

**Relatórios e análises.** São usuários como quaisquer outros, com necessidades de leitura muito diferentes das de escrita operacional: agregam dados de várias fontes, varrem grandes volumes e toleram defasagem. Atendê-los lendo os bancos internos recria o banco de integração; a alternativa é um **banco de relatórios** separado, com esquema próprio, alimentado de forma controlada.

**Dados de referência.** Dados estáveis, lidos por muitos e alterados raramente por uma administração (países, moedas, categorias, tabelas de alíquotas). São a exceção mais comum e menos arriscada à regra "um dono, sem acesso direto", mas ainda precisam de dono, de versão e de um caminho de distribuição.

**Custo estrutural.** Separar dados elimina junções entre serviços, chaves estrangeiras entre esquemas e transações locais que cobrem mais de um serviço. Esses não são defeitos a corrigir; são o preço do estilo. Cada um precisa de um substituto explícito: composição ou visão para a junção, verificação ou reconciliação na aplicação para a integridade referencial, e coordenação com consistência eventual para a transação (ver [saga e consistência](../sistemas-distribuidos-e-consistencia/)).

**Fora do escopo deste tópico (consulte os vizinhos).** Saga, outbox, transações distribuídas e modelos de consistência estão em [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/) e [mensageria](../mensageria-e-processamento-assincrono/). Captura de mudanças, replicação e sharding como mecanismos de banco estão em [replicação e réplicas de leitura](../banco-de-dados/17-replicacao-e-replicas-de-leitura.md) e [captura de mudanças](../banco-de-dados/23-cdc-captura-de-mudancas.md); integridade referencial dentro de um banco, em [chaves e integridade referencial](../banco-de-dados/04-chaves-e-integridade-referencial.md); transações locais, em [transações e isolamento](../banco-de-dados/12-transacoes-e-niveis-de-isolamento.md). A escolha do modelo de dados está em [escolha do modelo de dados](../banco-de-dados/19-escolha-do-modelo-de-dados.md). Pipelines analíticos e malha de dados estão em [engenharia de dados e analítica](../engenharia-de-dados-e-analitica/). A separação de modelos de leitura e escrita como estilo está em [CQRS](./15-cqrs.md), e as técnicas para dividir o banco durante a migração, em [decomposição de monólito em serviços](./13-decomposicao-de-monolito-em-servicos.md).

## Regras

1. **DEVE** atribuir cada dado a exatamente um serviço que o escreve e impõe suas invariantes. Porque: sem dono único não há quem garanta regras, e conflitos de escrita viram corrupção silenciosa.
2. **DEVE** tratar a propriedade como propriedade de escrita e definir, para cada tabela ou agregado, quais serviços podem apenas ler e por qual canal. Porque: leitura controlada é barata; escrita compartilhada é o que impede evolução independente.
3. **DEVE** impedir o acesso direto de outros serviços ao armazenamento do dono por permissão (credencial própria por serviço, grants restritos ao próprio esquema), e não só por convenção. Porque: a convenção é contornada no primeiro prazo apertado.
4. **DEVE** expor o dado a terceiros por contrato publicado (API, evento ou esquema de relatório) e tratar esse contrato como interface versionada, não como espelho das tabelas internas. Porque: o contrato permite refatorar o esquema interno sem quebrar consumidores (ver [APIs e contratos](../apis-e-contratos/)).
5. **EVITAR** banco de integração compartilhado entre serviços. Porque: acopla esquema, implantação e desempenho em tempo de execução, e anula a implantação independente, que é a razão do estilo.
6. **DEVE** classificar cada caso de acesso a dado alheio por consistência exigida, frequência de leitura, volatilidade do dado e disponibilidade do dono antes de escolher entre chamada, replicação, cache ou domínio compartilhado. Porque: cada opção troca acoplamento, defasagem e custo operacional de forma diferente.
7. **DEVE** tratar toda cópia de dado alheio como somente leitura, derivada e potencialmente defasada, com fonte, versão ou carimbo de tempo visíveis, e nunca escrever nela para "corrigir". Porque: escrever na cópia cria uma segunda fonte de verdade que ninguém reconcilia.
8. **DEVE** replicar apenas as colunas de que o consumidor precisa, não tabelas inteiras. Porque: a cópia mínima reduz o acoplamento a mudanças de esquema do dono e o volume a sincronizar.
9. **DEVE** definir, para cada réplica ou visão, o atraso máximo aceitável, o que o consumidor faz com dado defasado e como a cópia é reconstruída do zero. Porque: sem isso a defasagem vira defeito intermitente impossível de diagnosticar.
10. **DEVERIA** preferir chamada entre serviços quando o dado muda com frequência, a consistência forte é requisito de negócio e a chamada não está no caminho crítico, aplicando tempo-limite, nova tentativa limitada, disjuntor e resposta degradada. Porque: sem essas proteções a disponibilidade do consumidor fica limitada pela do dono e pela dos demais na cadeia (ver [resiliência](../resiliencia-e-tolerancia-a-falhas/)).
11. **EVITAR** cadeias longas de chamadas síncronas só para obter dados. Porque: a disponibilidade de uma cadeia em série é o produto das disponibilidades de cada elo, e a latência soma.
12. **DEVE** compor consultas que cruzam serviços na borda (ou em um serviço compositor) apenas quando o volume intermediário for pequeno e a consulta for limitada por chave, filtro ou página. Porque: a junção em memória sobre grandes conjuntos é ineficiente e multiplica a carga nos donos.
13. **DEVE** usar visão materializada alimentada por eventos quando a consulta cruza serviços com volume grande, ordenação, filtro por atributos de vários donos ou alta frequência. Porque: o custo da junção é pago uma vez, na escrita, e não a cada leitura.
14. **DEVE** resolver propriedade conjunta antes de separar os bancos, escolhendo uma das quatro técnicas e registrando o motivo. Porque: deixar duas escritas na mesma tabela cria exatamente o banco de integração que se queria evitar.
15. **DEVE** modelar o conceito de domínio que faltava quando duas partes escrevem o "mesmo" registro (por exemplo, um cadastro genérico escrito por financeiro e logística). Porque: a tabela compartilhada costuma esconder um conceito (como "cliente") que merece dono próprio.
16. **DEVERIA** considerar consolidação quando dois serviços precisam escrever o mesmo dado de modo atômico e as demais técnicas ficam mais complexas que a fusão. Porque: dois serviços que não vivem separados são um único serviço com custo de rede (ver [granularidade e monólito distribuído](./10-granularidade-de-servicos-e-monolito-distribuido.md)).
17. **DEVE** atribuir dado de referência a um dono único e distribuí-lo com versão crescente; os consumidores devem tolerar versões antigas. Porque: dado de referência publicado é sempre do passado, e a versão permite saber de qual passado.
18. **DEVERIA** distribuir dado de referência pequeno e de mudança rara como configuração ou código implantado com o serviço, e reservar serviço ou réplica sincronizada para volume, complexidade ou regras relevantes. Porque: é a opção mais simples, e mudar arquivo de configuração é mais seguro que alterar tabela viva.
19. **DEVE** alimentar bancos de relatórios por um mecanismo controlado pela equipe dona do serviço ou por eventos publicados, e não por consultas ad hoc ao banco interno. Porque: o esquema de relatório vira contrato; o esquema interno continua livre para mudar.
20. **DEVE** substituir a chave estrangeira entre serviços por identificador opaco mais política explícita de integridade (aceitar referência órfã e exibi-la de modo definido, verificar na escrita, ou reconciliar em lote), decidida com o dono do negócio. Porque: o banco deixa de garantir a referência e a decisão de produto passa a ser da aplicação.
21. **DEVE** usar identificadores de dados que nunca são reutilizados e que identificam o dado de forma estável no tempo. Porque: referências guardadas em outros serviços e em cópias ficariam ambíguas se o identificador fosse reciclado.
22. **EVITAR** esperar consistência forte entre serviços por meio de cópias. Porque: cópia é por natureza eventual; se o negócio exige invariante atômica entre dois dados, eles pertencem ao mesmo dono ou ao mesmo domínio de dados.
23. **DEVERIA** tornar o consumidor tolerante a duplicatas e a reordenação nas mensagens que alimentam réplicas e visões. Porque: a entrega costuma ser pelo menos uma vez, e o estado derivado precisa convergir mesmo assim (ver [mensageria](../mensageria-e-processamento-assincrono/)).

## Decisões

**Quando o banco pode ser compartilhado.** A posição dominante é evitar. As exceções aceitáveis são estas, todas com escopo declarado:

| Situação | Aceitável? | Condição |
|---|---|---|
| Vários serviços no mesmo servidor, cada um com esquema e credenciais próprias | Sim | Sem leitura nem escrita entre esquemas; é só consolidação de infraestrutura |
| Serviços do mesmo contexto delimitado e da mesma equipe, que precisam de consistência forte | Sim, como domínio de dados | Esquema aberto só a esses serviços; nenhum serviço de outro domínio acessa; implantações alinhadas |
| Dado de referência estático e estável, lido por todos | Sim, com ressalvas | Somente leitura para os consumidores; mudança tratada como tarefa administrativa; preferir cópia ou configuração |
| Cópia de relatório alimentada por mecanismo da equipe dona do serviço | Sim | Versionado e implantado junto com o serviço; esquema de destino tratado como contrato |
| Estado transitório de migração ou legado que ainda não pôde ser dividido | Sim, temporário | Prazo e plano de saída registrados |
| Vários serviços de equipes diferentes escrevendo as mesmas tabelas "por conveniência" | Não | Atribuir dono ou aplicar técnica de propriedade conjunta |

**Propriedade de tabela.**

| Se | Faça | Senão |
|---|---|---|
| Só um serviço escreve | Propriedade única: atribua ao escritor; os demais leem por canal controlado | n/a |
| Quase todos os serviços escrevem (auditoria, histórico, registro comum) | Serviço dono dedicado; os demais enviam registros, de preferência de forma assíncrona | Se a perda de registro for inaceitável, torne o envio confiável ou use a técnica de delegação |
| Dois serviços escrevem e as colunas de cada um são disjuntas | Divisão de tabela por colunas, com chave comum | A integridade entre as partes passa a ser da aplicação |
| Dois serviços escrevem e a integridade atômica é inegociável | Domínio de dados delimitado a esses serviços | Ou consolidação, se o domínio de dados crescer |
| Um dos serviços é o dono semântico claro | Delegação: o outro pede as escritas por API | Aceita acoplamento de execução e latência extra; boa como passo de migração |
| As demais técnicas ficam mais complexas que a fusão | Consolidar os serviços | Manter separados e assumir o custo de coordenação |

**Acesso a dado alheio.**

| Se | Faça | Senão |
|---|---|---|
| Dado muda com frequência, consistência forte exigida, volume pequeno por chamada, dono rápido e confiável | Chamada entre serviços, com tempo-limite, disjuntor e degradação | Se o dono é gargalo ou o caminho é muito quente, passe para cópia |
| Leitura frequente, dado relativamente estável, poucas colunas, defasagem aceitável | Replicação de colunas somente leitura, alimentada por eventos ou captura de mudanças | Se o esquema do dono muda muito, prefira chamada com contrato estável |
| Caminho de leitura extremamente quente, dados cabem em memória, muito mais leitura que escrita | Cache replicado com política de invalidação explícita | Se o conjunto não cabe em memória ou a operação não comporta, use replicação de colunas |
| Serviços do mesmo contexto e equipe, consistência forte, migração em fases | Domínio de dados compartilhado | Se as equipes forem diferentes ou a implantação independente for requisito, não use |
| Dado de referência pequeno e raro de mudar | Configuração ou código implantado com o serviço | Se houver volume ou regras: serviço de dados de referência ou réplica sincronizada |
| Mais de um tipo de dado a ler | Combinar: domínio de dados para o que exige integridade forte, chamada para o que exige valor atual no instante | Evitar uma única opção por padrão para todos os casos |

**Consulta que cruza serviços.**

| Se | Faça | Senão |
|---|---|---|
| Poucos donos, resultado pequeno, consulta por chave | Composição de API: chamar os donos em paralelo e juntar em memória | Se um dono estiver indisponível, devolva resposta parcial marcada |
| Filtro ou ordenação por atributos de vários donos, volume grande, alta frequência | Visão materializada alimentada por eventos dos donos | Se o atraso for inaceitável, reavalie as fronteiras: os dados talvez pertençam ao mesmo serviço |
| A consulta é sempre a mesma tela ou listagem | Visão desenhada só para ela (modelo de leitura) | Composição, se o tráfego for baixo |
| Apenas um dono tem os campos filtrados e os demais só enriquecem | Consulte o dono e enriqueça em seguida por composição | Replique as colunas de filtro no dono da consulta |

**Relatório e análise.**

| Se | Faça | Senão |
|---|---|---|
| Painel pequeno, poucos números recentes | Chamadas aos donos (composição) | Se crescer, passe para banco de relatórios |
| Relatórios periódicos com defasagem de horas ou dias | Banco de relatórios alimentado em lote por rotina da equipe dona do serviço, versionada com ele | Eventos, se os donos já os publicam |
| Dado mais fresco e eventos disponíveis | Alimentação por eventos publicados pelos donos | Lote, se os eventos não carregam todos os dados necessários |
| Volume muito grande, análise histórica | Encaminhe para a plataforma analítica (ver [engenharia de dados e analítica](../engenharia-de-dados-e-analitica/)) | Evitar ler os bancos internos |
| Exigência de "tempo real" para relatório | Validar a necessidade real; muitos relatórios toleram defasagem | Relatório especial com leitura direta do dono, por exceção |

> Nota (posição minoritária 1, banco compartilhado): parte das fontes aceita o banco compartilhado como padrão válido quando a refatoração é cara, a consistência ACID é essencial e se quer operar um só banco, desde que se evitem tabelas quentes escritas por vários serviços e as mudanças de esquema sejam sempre retrocompatíveis. Adote como posição de partida o banco por serviço e trate o compartilhamento como exceção delimitada e registrada.

> Nota (posição minoritária 2, dados de referência): uma fonte recomenda, na maioria dos casos, manter dado de referência em configuração ou código, e reservar um serviço só para volume e regras grandes; outras tratam a réplica sincronizada ou o serviço de referência como a solução geral. A regra acima reflete as duas: simples e implantado com o serviço para dados pequenos; serviço ou réplica para o resto.

> Nota (posição minoritária 3, relatórios): a defesa de dados em tempo real para análise é contestada: o risco é decidir sobre um quadro incompleto e reagir cedo demais a oscilações. Valide a necessidade de frescor antes de pagar por ele.

## Checklist

**Ao planejar**

- [ ] Cada dado tem um dono único que escreve e impõe invariantes, registrado em uma matriz serviço × dado.
- [ ] Para cada dado, está definido quem apenas lê e por qual canal (chamada, cópia, cache, evento, relatório).
- [ ] Cada serviço tem esquema próprio e credencial própria, com permissão apenas sobre o que é dele.
- [ ] Tabelas com mais de um escritor foram resolvidas (dono dedicado, divisão, domínio de dados, delegação ou consolidação), com a justificativa anotada.
- [ ] Cada acesso a dado alheio tem a opção escolhida com base em consistência exigida, volatilidade, frequência de leitura e disponibilidade do dono.
- [ ] Defasagem máxima aceitável e conduta com dado defasado estão definidas para cada cópia.
- [ ] As junções, chaves estrangeiras e transações que se perdem foram listadas, cada uma com um substituto aprovado pelo negócio.
- [ ] As consultas que cruzam serviços foram classificadas em composição ou visão materializada, por volume e frequência.
- [ ] Os relatórios têm destino próprio e mecanismo de alimentação definido; nenhum lê banco interno de serviço.
- [ ] Os dados de referência têm dono, versão e forma de distribuição; é conhecido quem os consome.
- [ ] Identificadores entre serviços são opacos, estáveis e nunca reutilizados.
- [ ] Exceções de compartilhamento têm escopo, equipe responsável e prazo ou condição de revisão.

**Ao revisar**

- [ ] Nenhum serviço lê ou escreve nas tabelas de outro, nem por consulta administrativa "provisória".
- [ ] As permissões do banco impedem o acesso entre esquemas, conforme o desenho.
- [ ] Não há duas rotas de escrita para o mesmo dado (nem a cópia recebe escritas do consumidor).
- [ ] As cópias são reconstruíveis do zero a partir do dono, e há teste ou procedimento para isso.
- [ ] Consumidores de eventos toleram duplicatas e reordenação, e o atraso é monitorado.
- [ ] Chamadas entre serviços têm tempo-limite, limite de tentativas, disjuntor e comportamento degradado definidos.
- [ ] A composição não produz junção ineficiente sobre grandes volumes nem chamada por item (N+1 entre serviços).
- [ ] O contrato de relatório ou de visão é versionado e mudar o esquema interno não o quebra.
- [ ] Referências entre serviços têm tratamento definido para o caso de o dado referido desaparecer.
- [ ] Nenhum acoplamento "temporário" por banco ficou sem data de saída.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Duas equipes alteram o mesmo esquema e cada mudança exige reunião de coordenação | Atribuir dono; separar esquemas; expor contrato |
| Um serviço faz consulta SQL direta em tabela de outro serviço "porque é mais rápido" | Chamada por contrato, cópia somente leitura alimentada pelo dono ou visão |
| Transação longa de um serviço trava outro serviço que usa as mesmas tabelas | Separar o armazenamento; aplicar isolamento de dados |
| Tabela genérica "cliente" ou "item" escrita por vários serviços com colunas de cada um | Reconhecer o conceito faltante e dar-lhe dono, ou dividir a tabela por colunas |
| Serviço de "dados" que só expõe CRUD de todas as tabelas para todos | Redesenhar por capacidade de negócio; o dono deve impor regras, não repassar tabelas |
| Cópia local que recebe atualização do consumidor "para ganhar tempo" | Proibir escrita na cópia; enviar o pedido ao dono |
| Réplica sem versão, sem carimbo de tempo e sem plano de reconstrução | Incluir versão e origem; criar rotina de reprocessamento |
| Composição que chama o dono uma vez por item de uma lista | Chamada em lote, página ou visão materializada |
| Cadeia de cinco serviços em série só para montar uma tela | Compor em paralelo na borda ou materializar uma visão |
| Relatórios que consultam diretamente o banco operacional dos serviços | Banco de relatórios próprio com esquema contratual |
| Esquema de relatório alterado sem aviso por uma equipe e quebrado pela outra | Versionar o contrato; implantar a rotina de carga junto com o serviço |
| Dado de referência copiado por cada serviço sem dono, versões divergentes | Dono único, versão crescente, distribuição controlada |
| Esperar consistência forte entre dois serviços lendo cópias | Colocar os dados sob o mesmo dono ou aceitar consistência eventual com compensação |
| Chave estrangeira "lógica" entre serviços sem política para órfãos | Decidir com o negócio: tolerar e exibir, verificar na escrita ou reconciliar |
| Mesmo identificador reaproveitado após exclusão | Nunca reutilizar; usar identificador único e estável |
| Compartilhamento "temporário" de banco sem plano de saída | Registrar prazo, responsável e passos; revisar periodicamente |

## Exemplo agnóstico

Matriz de propriedade (artefato de planejamento, uma linha por dado):

```
dado               dono        escritores   leitores e canal
-----------------  ----------  -----------  -----------------------------------------
pedido             pedidos     pedidos      faturamento (evento), atendimento (API)
cliente            clientes    clientes     pedidos (cópia: id, nome, segmento)
catalogo_item      catalogo    catalogo     pedidos (cópia: id, nome, preco_base)
estoque            logistica   logistica    pedidos (chamada: consulta pontual)
auditoria          auditoria   todos->fila  auditoria (único acesso ao armazenamento)
pais, moeda        referencia  referencia   todos (configuração versionada)
```

Cópia de colunas no consumidor, alimentada por eventos do dono (somente leitura, com versão):

```
-- esquema do consumidor (pedidos)
tabela cliente_copia(
  cliente_id     identificador   chave primaria,
  nome           texto,
  segmento       texto,
  versao_origem  inteiro,        -- versão no dono; só aplica se for maior
  atualizado_em  instante
)

ao receber evento ClienteAlterado(id, nome, segmento, versao):
  se versao > copia.versao_origem(id):          -- idempotente e tolera reordenação
      gravar copia(id, nome, segmento, versao, agora)
```

Composição na borda (consulta por chave, volume pequeno):

```
funcao detalhe_pedido(pedido_id):
  pedido = pedidos.obter(pedido_id)                          -- dono do pedido
  em paralelo, com tempo-limite e disjuntor:
      cliente = clientes.obter(pedido.cliente_id)
      itens   = catalogo.obter_lote(pedido.itens.ids)         -- lote, não um por um
  se cliente falhou: cliente = campos_da_copia_local(pedido) marcados como "defasado"
  retornar montar(pedido, cliente, itens)
```

Visão materializada para listagem que filtra por atributos de vários donos:

```
tabela visao_pedidos_cliente(pedido_id, cliente_id, nome_cliente, segmento,
                             total, status, atualizado_em)

ao receber PedidoCriado | PedidoAtualizado | ClienteAlterado:
    recalcular linhas afetadas; gravar em visao_pedidos_cliente
consulta: listar pedidos por segmento e status, paginada, sem chamar os donos
recuperação: reprocessar o histórico de eventos para reconstruir a visão
```

Banco de relatórios com esquema contratual versionado:

```
rotina_de_carga_pedidos (versionada e implantada com o serviço de pedidos):
    le o esquema interno de pedidos
    escreve em relatorio.pedidos_v2(pedido_id, data, total, cliente_id, ...)
consumidores de relatório leem apenas relatorio.*_vN; mudança de esquema = nova versão
```

Dado de referência com versão:

```
referencia.moedas versao 17 = [(BRL, 2 casas), (USD, 2 casas), ...]
cada serviço carrega a versão mais recente conhecida, registra qual usou
e aceita receber a versão 18 sem reiniciar; a 16 ainda é válida para dados antigos
```

## Referências

**Livros**

- Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani, *Software Architecture: The Hard Parts*, caps. 9 (propriedade de dados e transações distribuídas) e 10 (acesso a dados distribuídos) — (não aberto: citado por conhecimento consolidado) — embasa: tipos de propriedade de tabela (única, comum, conjunta), técnicas de propriedade conjunta e as quatro opções de acesso a dados alheios; confirmado, quanto à taxonomia, por resenhas de terceiros: https://study-notes-dge.pages.dev/system-design/software-architecture---the-hard-parts/chapters/ch09-data-ownership-distributed-transactions e https://study-notes-dge.pages.dev/system-design/software-architecture---the-hard-parts/chapters/ch10-distributed-data-access
- Sam Newman, *Building Microservices* (1ª ed., 2015), cap. "Splitting the Monolith" (trecho de amostra oficial da editora) — https://www.thoughtworks.com/content/dam/thoughtworks/documents/books/bk_building-microservices-chapter-5_en.pdf — embasa: perda de chaves estrangeiras e de transações ao separar esquemas, dados estáticos compartilhados (duplicar, tratar como código ou serviço), tabelas e dados compartilhados mutáveis, separar o esquema antes do serviço, banco de relatórios, bomba de dados mantida pela equipe do serviço, bomba de dados por eventos, chamadas de serviço para relatório.

**Artigos/papers**

- Pat Helland, *Data on the Outside versus Data on the Inside*, CIDR 2005 — https://www.cidrdb.org/cidr2005/papers/P12.pdf — embasa: dado interior × exterior, dado exterior como instantâneo imutável e versionado, dados de referência com um serviço publicador e versões crescentes, coleções compartilhadas com dono único, identificadores que não se reutilizam.
- Pat Helland, *Life beyond Distributed Transactions: an Apostate's Opinion*, CIDR 2007 — https://www.ics.uci.edu/~cs223/papers/cidr07p15.pdf — embasa: transações atômicas restritas a uma entidade, atividade por parceiro, idempotência diante de entrega pelo menos uma vez.

**Blogs**

- Martin Fowler, *IntegrationDatabase* — https://martinfowler.com/bliki/IntegrationDatabase.html — embasa: definição do banco de integração, custos de acoplamento e a posição de evitá-lo.
- Martin Fowler, *ReportingDatabase* — https://martinfowler.com/bliki/ReportingDatabase.html — embasa: banco de relatórios separado, formas de alimentação (lote, mensagens, visões replicadas), cautela com "tempo real".
- Martin Kleppmann, *Turning the database inside out* — https://martin.kleppmann.com/2015/03/04/turning-the-database-inside-out.html — embasa: índices, caches e visões materializadas como dados derivados mantidos a partir de um registro ordenado de mudanças.

**Sites/guias de referência**

- Chris Richardson, *Pattern: Database per service* — https://microservices.io/patterns/data/database-per-service.html — embasa: tabelas, esquema ou servidor por serviço, credenciais separadas como barreira, vantagens e desvantagens.
- Chris Richardson, *Pattern: Shared database* — https://microservices.io/patterns/data/shared-database.html — embasa: benefícios (transação ACID, operação simples) e acoplamento em desenvolvimento e execução.
- Chris Richardson, *Pattern: API Composition* — https://microservices.io/patterns/data/api-composition.html — embasa: composição de consulta em memória e sua ineficiência com grandes volumes.
- Chris Richardson, *Pattern: CQRS* — https://microservices.io/patterns/data/cqrs.html — embasa: visão materializada alimentada por eventos e atraso de réplica.
- Microsoft Learn, *Data sovereignty per microservice* — https://learn.microsoft.com/en-us/dotnet/architecture/microservices/architect-microservice-container-applications/data-sovereignty-per-microservice — embasa: dono dos dados por serviço, relação com contexto delimitado, consistência eventual no lugar de integridade distribuída.
- AWS Prescriptive Guidance, *Shared-database-per-service pattern* — https://docs.aws.amazon.com/prescriptive-guidance/latest/modernization-data-persistence/shared-database.html — embasa: condições em que o banco compartilhado é aceitável, tabelas quentes e mudanças retrocompatíveis.
