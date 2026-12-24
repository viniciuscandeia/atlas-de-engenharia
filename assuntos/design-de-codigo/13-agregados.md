---
assunto: "design-de-codigo"
topico: "agregados"
resumo: "Agregado como fronteira de consistência transacional: raiz, invariantes verdadeiras, agregados pequenos, referência por identidade, consistência eventual entre agregados e sintomas de fronteira errada."
quando_ler: "ao decidir quais entidades e objetos de valor formam uma unidade de gravação, ao modelar uma regra que envolve mais de um objeto, ou ao diagnosticar contenção, conflitos de versão e transações que tocam vários objetos de domínio"
relacionados: [design-de-codigo/11-organizacao-da-logica-de-negocio, design-de-codigo/12-entidades-e-objetos-de-valor, design-de-codigo/14-servicos-de-dominio-fabricas-e-especificacoes, design-de-codigo/15-eventos-de-dominio-no-codigo, design-de-codigo/16-servicos-de-aplicacao-e-objetos-de-transferencia, design-de-codigo/18-repository, design-de-codigo/19-unidade-de-trabalho-e-fronteira-transacional, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/13-locks-e-contencao-no-banco]
---
# DDD tático: agregados

## Conceitos

**Agregado** é um conjunto de entidades e objetos de valor tratado como uma unidade para fins de alteração de dados. Um único objeto do conjunto é a **raiz do agregado**; o mundo externo só mantém referência à raiz e só altera o interior chamando operações da raiz. A raiz é a guardiã das regras do conjunto: nenhuma operação externa consegue deixar o interior num estado que viole uma regra, porque todo caminho de alteração passa por ela.

**Fronteira de consistência.** A fronteira do agregado delimita o que é garantidamente consistente ao fim de cada transação. Tudo que está dentro obedece às suas invariantes depois de qualquer operação; a consistência do que está fora é irrelevante para o agregado. Na prática, "agregado" é sinônimo de **fronteira de consistência transacional**: é o conjunto mínimo de dados que precisa ser lido, validado e gravado junto para que uma regra seja imposta de forma atômica.

**Invariante verdadeira.** Regra de negócio que precisa valer a cada transação, sem janela de inconsistência tolerável. É diferente de:

- regra que o negócio tolera ver atrasada por segundos, minutos ou dias (consistência eventual);
- **invariante falsa**: restrição imposta pelo desenvolvedor por conveniência de composição ("não permitir remover o pai se houver filhos") sem que o negócio exija atomicidade.

**O agregado não é um grafo de objetos.** Compor objetos porque "A tem B" na linguagem ubíqua leva a agregados enormes. A pergunta que define a fronteira não é "o que pertence a quê", e sim "que dados precisam estar consistentes entre si no mesmo instante".

**Unidade de carga e de gravação.** O agregado é carregado inteiro e gravado inteiro (ou de forma que o resultado seja equivalente). Isso dá ao repositório uma regra simples: um repositório por agregado, retornando apenas raízes. O custo do agregado é, portanto, o custo de carregar e gravar tudo que ele contém.

**Versão do agregado.** Para impedir que duas alterações concorrentes sobre o mesmo agregado se sobrescrevam, a raiz guarda a versão com que foi lida, e a gravação só vale se essa ainda for a versão armazenada; a própria gravação incrementa o número. Aqui interessa o efeito no modelo: **quanto maior a fronteira, maior a chance de duas operações não relacionadas colidirem na mesma versão**. O mecanismo no banco está em [locks e contenção](../banco-de-dados/13-locks-e-contencao-no-banco.md) e a escolha otimista × pessimista está no assunto `concorrencia-e-estado` (link: `../concorrencia-e-estado/`).

**Local identity.** Entidades internas ao agregado só precisam de identidade local (única dentro do agregado); ninguém de fora as referencia diretamente. Só a raiz precisa de identidade global.

**Por que a técnica existe.** Sem fronteira explícita, qualquer código altera qualquer objeto, as regras se espalham, e não há como raciocinar sobre concorrência: a unidade de bloqueio, de versão, de cache e de particionamento vira acidental. O agregado dá uma unidade única para consistência, concorrência, transação e distribuição.

## Regras

1. **DEVE** desenhar a fronteira a partir das invariantes verdadeiras: inclua no agregado apenas os dados que precisam estar consistentes entre si a cada transação. Porque: a fronteira existe para impor regras atômicas, não para refletir a estrutura de composição do modelo.
2. **DEVE** permitir acesso ao interior somente pela raiz; objetos internos não são retornados para fora de forma que permita alterá-los sem passar pela raiz. Porque: se o interior é alterável por fora, a raiz não consegue garantir as invariantes.
3. **DEVERIA** alterar um agregado por transação e propagar o efeito nos demais por evento, em outra transação. As exceções aceitas estão na regra 16. Porque: transação sobre vários agregados reintroduz contenção, impede particionar os dados por identidade e costuma indicar fronteira errada.
4. **DEVE** referenciar outros agregados por identidade (identificador global), não por referência direta de objeto. Porque: referência direta puxa o outro agregado para dentro da carga e da tentação de modificá-lo, e impede mover ou particionar o armazenamento.
5. **DEVE** validar todas as invariantes do agregado dentro da raiz (ou de objetos internos que ela controla), de modo que o agregado nunca saia de uma operação em estado inválido. Porque: a promessa do agregado é consistência ao fim de cada operação.
6. **DEVERIA** projetar agregados pequenos: raiz mais o mínimo de atributos e objetos de valor necessários. Porque: agregados pequenos carregam menos dados, colidem menos e têm menos falhas de transação.
7. **DEVERIA** preferir objetos de valor a entidades como partes internas: se a parte pode ser substituída por inteiro quando muda, ela é valor. Porque: valores são serializados junto com a raiz, são imutáveis, mais simples de testar e dispensam armazenamento rastreado à parte (ver [entidades e objetos de valor](./12-entidades-e-objetos-de-valor.md)).
8. **DEVERIA** usar consistência eventual para regras que cruzam agregados, comunicadas por eventos de domínio com a identidade do agregado de origem (ver [eventos de domínio no código](./15-eventos-de-dominio-no-codigo.md)). Porque: regra que atravessa agregados não precisa estar atualizada a todo instante; basta ser resolvida dentro de um prazo definido com o negócio.
9. **DEVERIA** perguntar "de quem é o trabalho de deixar isso consistente?": se é do usuário que executa o caso de uso, busque consistência transacional dentro de um agregado; se é de outro usuário ou do sistema, aceite consistência eventual. Porque: separa invariantes reais de preferência técnica por transação atômica ou por mensagens.
10. **DEVERIA** resolver dependências de outros agregados na camada que chama o agregado (serviço de aplicação ou serviço de domínio), passando-as como argumento à operação da raiz, em vez de a raiz consultar repositórios. Porque: mantém o agregado livre de infraestrutura e evita carregamento escondido (ver [serviços de aplicação](./16-servicos-de-aplicacao-e-objetos-de-transferencia.md)).
11. **DEVERIA** tratar regra que envolve várias instâncias do mesmo tipo (por exemplo, unicidade global de um atributo) fora do agregado, num serviço de domínio ou de aplicação, com apoio de restrição de unicidade no armazenamento quando houver. Porque: uma instância não conhece as outras; isso não é invariante do agregado (ver [serviços de domínio](./14-servicos-de-dominio-fabricas-e-especificacoes.md)).
12. **DEVERIA** carregar e gravar o agregado inteiro pelo repositório, sem expor cargas parciais do interior como se fossem o agregado. Porque: carga parcial permite decidir sobre estado incompleto e quebrar invariantes. Consultas de leitura que não alteram o agregado podem usar modelos de leitura próprios.
13. **DEVERIA** definir, para toda coleção interna, um limite esperado e verificável (ou removê-la do agregado). Porque: coleção sem limite faz o agregado crescer com o tempo e degrada carga, gravação e contenção.
14. **EVITAR** agregados criados por conveniência de navegação ou de composição ("Cliente contém Pedidos, que contêm Itens, que contêm..."). Porque: o grafo cresce sem limite e todas as operações passam a pagar o custo do todo.
15. **EVITAR** restrições de remoção ou de existência entre agregados impostas por estrutura ("não remover enquanto houver filhos") quando o negócio não as exige como atômicas. Porque: são invariantes falsas e forçam a fusão de agregados; trate com verificação, evento ou estado do filho.
16. **DEVE** limitar as exceções à regra 3 aos casos abaixo e registrar cada uma (caso de uso, agregados, motivo e o que a encerraria):
    - (a) o negócio exige atomicidade entre agregados que não cabem em um só, como a transferência entre duas contas;
    - (b) a operação cruza módulos de um monolito de banco único, sem extração planejada ([monolito modular](../arquitetura-e-estilos/07-monolito-modular.md), regra 21); um registro vale para o sistema inteiro, e a exceção acaba quando um dos módulos vira candidato a serviço;
    - (c) criação em lote de agregados novos, por conveniência de interface;
    - (d) não há mecanismo assíncrono (mensagem, temporizador, tarefa em segundo plano);
    - (e) uma transação global é imposta por política ou sistema legado.

    Em todas elas, cada agregado mantém suas invariantes e sua versão conferida na gravação, os agregados são gravados em ordem fixa de identificador, e nenhuma chamada remota roda dentro da transação. Exceto em (e), todos ficam no mesmo armazenamento transacional. Porque: a exceção troca contenção por atomicidade, e só compensa quando a troca é consciente.
17. **EVITAR** que o agregado dependa de infraestrutura (repositório, relógio global, serviços externos) em suas operações. Porque: dificulta teste e esconde cargas e efeitos fora da fronteira.
18. **EVITAR** dividir um agregado a ponto de a regra verdadeira ficar sem dono. Porque: agregado pequeno demais não consegue impor a invariante e a regra migra para código de serviço sem proteção transacional.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Duas informações precisam estar consistentes a cada transação, mesmo sem regra explícita do negócio (ex.: nome e descrição do mesmo item) | Coloque no mesmo agregado | Separe em agregados distintos |
| A regra só envolve dados de um objeto e suas partes | Imponha na raiz | Se envolve outros agregados, veja as linhas abaixo |
| A regra envolve mais de um agregado e o negócio tolera atraso | Consistência eventual: a operação altera um agregado e publica evento; outro tratador altera o seguinte em outra transação | Se o negócio exige imediatez, é indício de invariante que precisa de um agregado só: reavalie a fronteira; se eles não cabem em um só, exceção (a) da regra 16 |
| Um caso de uso "precisa" alterar vários agregados atomicamente | Questione o caso de uso: o objetivo do usuário pode abranger várias transações; ou descubra conceito novo que una os agregados | Fundir se a invariante for verdadeira e o agregado resultante continuar pequeno; se não, uma transação sobre os dois como exceção registrada (regra 16) |
| A parte interna é substituível por inteiro quando muda | Modele como objeto de valor | Se tem ciclo de vida e identidade local, entidade interna |
| Coleção interna cresce sem limite ou além de dezenas a poucas centenas de itens | Promova o item a agregado próprio, com identidade da raiz anterior; mantenha na raiz só o que a invariante exige (ex.: contador, soma, limite) | Se o conjunto é pequeno, limitado e usado quase sempre junto, mantenha dentro |
| A invariante é do tipo "soma dos itens não pode ultrapassar X" com muitos escritores concorrentes | Mantenha itens e total no mesmo agregado e trate conflito com controle de versão e nova tentativa | Se a contenção é alta, avalie reservar capacidade em passos (consistência eventual com compensação) |
| A regra é global entre instâncias (unicidade de e-mail, de documento) | Serviço de domínio ou de aplicação consulta, com restrição de unicidade no armazenamento como defesa final | Não coloque a consulta dentro do agregado |
| A interface precisa exibir dados de vários agregados | Monte a visão por consulta própria (vários repositórios, ou modelo de leitura dedicado) | Não una agregados só para facilitar a tela |
| Há parte grande e raramente usada (texto longo, anexo) que pesa na carga | Mova para objeto de valor de carga tardia, ou para agregado próprio referenciado por identidade | Mantenha no agregado só se for pequeno ou sempre usado |
| Não há mecanismo de mensagens ou tarefa assíncrona disponível | Reavalie o modelo; se não houver saída, exceção (d) da regra 16, de preferência quando um só usuário trabalha naqueles agregados por vez | Não torne o agregado grande para compensar a falta de mecanismo |
| O mesmo agregado sofre conflitos de versão frequentes entre usuários que fazem trabalhos independentes | Divida: separe a parte contestada em agregado próprio | Se o conflito é raro, repita a operação com a versão nova |

> Nota (posição minoritária): parte dos autores aceita agregados maiores quando as invariantes realmente exigem e o uso é de baixo paralelismo (por exemplo, um item de pedido que precisa respeitar o limite do pedido). No caso trabalhado por Vernon, o agregado com tarefas internas foi mantido porque a proteção da invariante valia mais que o custo estimado, deixando a divisão como opção futura.

> Nota (posição minoritária): quando o armazenamento controla versão por entidade interna e não só pela raiz, alterações em partes diferentes não colidem; a análise de contenção muda. Se o agregado é gravado como um único documento, a raiz é alterada a cada mudança de qualquer parte, e a conta de contenção volta a ser a do agregado inteiro.

> Nota (posição minoritária): permitir referência direta de objeto (carga tardia) a outro agregado é aceito por Vernon como exceção, para aliviar o custo de consultas, desde que o tamanho e o desempenho tenham sido pesados. A posição dominante é referência por identidade.

> Nota (posição minoritária): Percival e Gregory preferem o número de versão no domínio, incrementado pelo próprio agregado ao mudar de estado. Funciona se a condição da gravação usar a versão lida, guardada à parte. A posição daqui evita o incremento duplo.

### Como descobrir a fronteira a partir das invariantes

1. Liste as regras do negócio em frases da linguagem ubíqua, no formato "sempre que X, Y deve valer".
2. Para cada regra, pergunte: o usuário que age precisa que ela valha já, no mesmo commit? Ou pode haver atraso? Quem é responsável por restabelecer a consistência?
3. Marque como invariantes verdadeiras só as que exigem atomicidade. Descarte invariantes falsas (existência em cascata, composição por conveniência).
4. Agrupe os dados envolvidos em cada invariante verdadeira. Esse grupo é um agregado candidato; sua raiz é o objeto por onde toda operação naturalmente entra.
5. Se duas invariantes compartilham dados, os dois grupos se fundem; se compartilham apenas identidade, ficam separados e se relacionam por identidade.
6. Estime o tamanho (quantidade de objetos e bytes) na carga típica e na pior carga; estime a concorrência (quantos usuários alteram a mesma instância ao mesmo tempo).
7. Se o custo for alto, procure a regra que forçou o agrupamento e teste com o negócio se ela admite consistência eventual.
8. Valide com os casos de uso: cada comando deve alterar um agregado. Caso de uso que altera vários é sinal para voltar ao passo 2 ou para registrar uma exceção da regra 16.

### Dimensionamento a partir de padrões de uso

Dimensione com contas de ordem de grandeza, não com intuição: quantos objetos internos existem na média e no pior caso, quantas operações por dia acontecem no mesmo agregado, quantos atores concorrentes, qual a taxa de conflito aceitável. Exemplo de raciocínio: se um agregado tem 12 tarefas com 12 registros de estimativa cada, ele tem cerca de 150 objetos; carregar uma parte por vez com carga tardia reduz o custo, mas multiplica leituras. Revise com dados reais de produção depois de lançado.

- Número de objetos carregados por operação típica: manter dezenas, não milhares.
- Frequência de escrita concorrente na mesma instância: se for habitual, separe.
- Tamanho dos atributos: texto longo ou binário não pertence ao caminho quente.
- Carga tardia e consulta agregada (soma calculada pelo armazenamento) evitam carregar partes só para conferir um total.

### Relações entre agregados

- **Referência por identidade** (um para um e muitos para um): o agregado guarda o identificador do outro. Navegação é feita por quem chama, que busca o outro agregado pelo repositório.
- **Um para muitos ilimitado**: não guarde a coleção no pai; o filho guarda o identificador do pai. O pai não "contém" os filhos; consultas por pai listam os filhos.
- **Muitos para muitos**: guarde a associação como agregado ou objeto de valor próprio, na parte que a regra de negócio exige, ou construa a visão por evento. Cada lado guarda apenas identidades.
- **Relação com regra de consistência**: se a relação carrega invariante (ex.: item só pode ser comprometido se estiver planejado), a regra é verificada com dados já carregados pelo chamador, e o efeito no outro agregado é aplicado por evento.
- **Dados de outro agregado necessários à decisão**: o chamador carrega e passa como argumento (ou como objeto de valor com o que importa). A operação da raiz não faz consulta.
- **Entre contextos delimitados**: apenas identidades e eventos cruzam a fronteira (ver `../arquitetura-e-estilos/` para contextos delimitados).

### Carregamento, gravação e versão

- O repositório devolve o agregado completo e grava o agregado completo; a unidade de trabalho confirma uma transação por comando (ver [Repository](./18-repository.md) e [Unit of Work](./19-unidade-de-trabalho-e-fronteira-transacional.md)).
- A versão é incrementada em um só lugar: a gravação condicionada (`versao = versao + 1 onde versao = :lida`). A raiz, ou o mapeador, só guarda a versão lida e nunca a altera. Se a raiz também incrementasse, a condição compararia com um número que o armazenamento ainda não tem e toda gravação falharia. Quem precisa do número novo na mesma transação (por exemplo, na mensagem de saída) usa `lida + 1`.
- Alterações independentes que não afetam a invariante central não precisam subir a versão da raiz se o armazenamento controla versão por parte; se o agregado é gravado como um todo, qualquer alteração sobe a versão, mesmo em parte interna.
- Conflito de versão é um resultado esperado do modelo, não exceção rara: o código de aplicação decide entre repetir o comando com o agregado recarregado e devolver o erro ao usuário (assunto `concorrencia-e-estado`: `../concorrencia-e-estado/`).
- Bloqueio no banco, nível de isolamento e deadlock são assunto de [transações e isolamento](../banco-de-dados/12-transacoes-e-niveis-de-isolamento.md) e [locks e contenção](../banco-de-dados/13-locks-e-contencao-no-banco.md).

### Consistência eventual entre agregados: protocolo

1. O comando altera o agregado A e, dentro da mesma transação, registra o evento de domínio com o identificador de A (e do que o tratador precisa).
2. Um tratador assíncrono recebe o evento, carrega o agregado B pelo identificador, executa um comando em B, numa transação própria.
3. Se B falhar por conflito de versão, o tratador não confirma o evento, que é reentregue e tentado de novo até um limite; passado o limite, compensar ou reportar para intervenção.
4. O tratador deve ser idempotente: o mesmo evento pode chegar mais de uma vez.
5. A interface deve aceitar o estado intermediário: exibir indicação de que o dado pode estar desatualizado, ou mostrar o valor na próxima leitura.
6. A garantia de que o evento não se perde e a distribuição entre serviços estão em `../mensageria-e-processamento-assincrono/` e `../sistemas-distribuidos-e-consistencia/`.

## Checklist

**Ao planejar**

- [ ] Liste as invariantes verdadeiras e descarte as falsas; para cada uma, anote quem é responsável por manter a consistência.
- [ ] Cada agregado candidato tem uma raiz clara e identidade global; as partes internas têm identidade local ou são valores.
- [ ] Cada caso de uso altera um agregado; os que alteram vários foram questionados com o negócio e se enquadram em uma exceção da regra 16.
- [ ] Referências a outros agregados são identificadores.
- [ ] Toda regra entre agregados tem um prazo de consistência acordado com o negócio.
- [ ] Toda coleção interna tem limite esperado ou foi promovida a agregado.
- [ ] Foi feita a estimativa de objetos carregados, bytes e escritores concorrentes por instância.
- [ ] Regras globais (unicidade) têm dono fora do agregado e defesa no armazenamento.
- [ ] A interface não exige uma única transação sobre vários agregados, salvo criação em lote registrada como exceção.
- [ ] Os eventos entre agregados carregam identidades e são tratados de forma idempotente.

**Ao revisar**

- [ ] Nenhum método retorna coleção interna mutável ou entidade interna que permita alterar o estado sem a raiz.
- [ ] Nenhum campo guarda referência direta a outro agregado (exceto exceção documentada).
- [ ] Nenhum serviço de aplicação grava dois agregados na mesma transação, exceto exceção registrada (regra 16).
- [ ] A raiz não chama repositório, relógio global nem serviço externo.
- [ ] Todo estado novo é validado antes de ser aceito; o agregado nunca fica inválido entre chamadas.
- [ ] Há teste de concorrência: duas alterações simultâneas na mesma instância, uma é rejeitada e a invariante vale.
- [ ] Há teste de que a alteração de um agregado não conflita com a de outro que não compartilha invariante.
- [ ] O repositório só devolve raízes de agregado.
- [ ] Taxas de conflito de versão e tempo de carga por operação são monitoradas por tipo de agregado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Agregado raiz contém coleções de várias categorias de filhos (itens, marcos, ciclos) e cresce com o tempo | Separe cada categoria em agregado próprio e referencie o pai por identidade |
| Conflitos de versão frequentes entre usuários fazendo trabalhos sem relação | Divida a fronteira; a invariante que forçou a união provavelmente é falsa |
| Operação simples carrega milhares de objetos para adicionar um elemento | Promova a coleção a agregado próprio, ou mantenha na raiz só o resumo exigido pela invariante |
| Mesma transação grava dois ou mais agregados, sem exceção registrada | Reavalie a fronteira ou use evento com consistência eventual |
| Retentativas em cadeia por falha de transação em casos de uso comuns | Reduza o agregado; use limite de tentativas e compensação |
| Modelo "travado": toda mudança de regra exige alterar muitos objetos e testes | A fronteira está larga ou fina demais; reveja as invariantes |
| Objetos internos retornados e alterados por fora da raiz | Feche o acesso e exponha comandos na raiz |
| Raiz recebe repositório ou serviço injetado para buscar outros agregados | Busque antes, no chamador, e passe os dados como argumento |
| Campo com referência a outro agregado carregada junto | Troque por identificador; carregue sob demanda no chamador |
| Regra de unicidade ou limite global implementada dentro de uma instância | Mova para serviço, com restrição de unicidade ou contador no armazenamento |
| Agregado reduzido a identidade e poucos campos, enquanto as regras ficam em serviços | Reagrupe os dados que a invariante exige sob a raiz |
| Texto longo ou binário no agregado, carregado em todas as operações | Separe em objeto de valor de carga tardia ou agregado próprio |
| Remoção bloqueada por existência de filhos, sem exigência do negócio | Trate como regra de estado ou verificação; não funda os agregados |
| Cascata de eventos entre agregados com ciclo (A atualiza B que atualiza A) | Revise a invariante; um dos lados provavelmente pertence ao outro |

## Exemplo agnóstico

Cenário: um produto tem itens de backlog, ciclos e lançamentos. Primeira tentativa (errada): um agregado "Produto" contém todos. Segunda (correta): quatro agregados ligados por identidade.

```
# Errado: fronteira por composição
agregado Produto {
  id: ProdutoId
  nome, descricao
  itens: Lista<ItemBacklog>        # cresce sem limite
  lancamentos: Lista<Lancamento>   # cresce sem limite
  ciclos: Lista<Ciclo>             # cresce sem limite
}
# Efeito: planejar um item e agendar um lançamento colidem na mesma versão de Produto.

# Certo: fronteiras por invariante
agregado Produto        { id: ProdutoId; nome; descricao }          # nome e descricao mudam juntos
agregado ItemBacklog    { id: ItemId; produtoId: ProdutoId;         # referência por identidade
                          cicloId: CicloId?; lancamentoId: LancamentoId?;
                          tarefas: Lista<Tarefa> (<= ~12)           # limite esperado
                          status; versao /* lida; só a gravação incrementa */ }
agregado Lancamento     { id: LancamentoId; produtoId; periodo; itensAgendados: Lista<ItemId> }
agregado Ciclo          { id: CicloId; produtoId; periodo; itensComprometidos: Lista<ItemId> }
```

Invariante verdadeira dentro de `ItemBacklog`: o status é "concluído" se e somente se todas as tarefas têm zero horas restantes.

```
classe ItemBacklog (raiz) {
  eventos = []                                        # só registra; a unidade de trabalho despacha (ver 15)

  estimarHorasRestantes(tarefaId, horas, hoje) {
    tarefa = this.tarefas.buscar(tarefaId)            # só a raiz acessa o interior
    tarefa.definirHorasRestantes(horas, hoje)         # valor por dia substitui o anterior
    if (todasTarefasZeradas() and status != CONCLUIDO) status = CONCLUIDO
    else if (horas > 0 and status == CONCLUIDO)        status = COMPROMETIDO
  }

  comprometerCom(ciclo: Ciclo /* dados já carregados pelo chamador */) {
    exigir status == AGENDADO
    this.cicloId = ciclo.id                           # guarda só a identidade
    status = COMPROMETIDO
    eventos.acrescentar(ItemComprometido(this.id, this.cicloId))   # efeito no Ciclo vem por evento
  }
}

# Serviço de aplicação: um agregado por transação
comando planejarItem(produtoId, dados) {
  transação {
    produto = produtos.obter(produtoId)               # só valida a existência/regras do produto
    item = produto.planejarItem(dados)                # fábrica: cria o agregado novo
    itens.adicionar(item)                             # grava ItemBacklog; Produto não muda
  }
}

# Tratador do evento: outra transação, outro agregado
ao receber ItemComprometido(itemId, cicloId) {
  transação {
    ciclo = ciclos.obter(cicloId)
    ciclo.registrarItemComprometido(itemId)           # idempotente: repetir não duplica
  }
}
```

Controle de versão visto do modelo: duas pessoas carregam `ItemBacklog` na versão 5; a primeira gravação encontra a 5 e a troca por 6; a segunda, também condicionada à 5, não encontra a linha e recebe conflito. O chamador recarrega, reaplica o comando e tenta de novo, ou devolve o erro. Em agregados pequenos esse conflito é raro; em um agregado "Produto" grande ele seria rotineiro.

Regra global fora do agregado:

```
comando alterarEmail(usuarioId, novoEmail) {
  transação {
    se existeOutroUsuarioComEmail(novoEmail) falhar(EmailEmUso)   # serviço, não o agregado
    usuario = usuarios.obter(usuarioId)
    usuario.alterarEmail(novoEmail)                               # regras locais do próprio usuário
    usuarios.salvar(usuario)                                      # restrição de unicidade no armazenamento
  }                                                               # como última defesa contra corrida
}
```

## Referências

**Livros**

- Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software*, cap. 6 (agregados) (não aberto: citado por conhecimento consolidado) — definição de agregado como unidade para alteração de dados, raiz, regra de que regras entre agregados não precisam estar atualizadas a todo instante (citada por Vernon, p. 128 da obra) — confirmado por Vernon, partes I e II, e pelo capítulo 7 de Percival e Gregory.
- Vaughn Vernon, *Implementing Domain-Driven Design*, cap. 10 (agregados) (não aberto: citado por conhecimento consolidado; o conteúdo equivalente foi lido nos artigos do mesmo autor abaixo) — regras de projeto de agregados — confirmado pelos artigos de Vernon.
- Harry Percival, Bob Gregory, *Architecture Patterns with Python*, cap. 7 "Aggregates and Consistency Boundaries" — https://www.cosmicpython.com/book/chapter_07_aggregate.html — embasa: agregado como fronteira de consistência, um repositório por agregado, escolha de agregado por invariantes, três lugares possíveis para incrementar a versão (domínio, serviço, unidade de trabalho), concorrência e tamanho estimado do agregado, custos e benefícios.

**Artigos/papers**

- Vaughn Vernon, *Effective Aggregate Design, Part I: Modeling a Single Aggregate* — https://www.dddcommunity.org/wp-content/uploads/files/pdf_articles/Vernon_2011_1.pdf — embasa: invariantes verdadeiras e falsas, agregados pequenos, valores como partes internas, falhas de transação por contenção, custo de coleções ilimitadas, "não confiar em todo caso de uso".
- Vaughn Vernon, *Effective Aggregate Design, Part II: Making Aggregates Work Together* — https://www.dddcommunity.org/wp-content/uploads/files/pdf_articles/Vernon_2011_2.pdf — embasa: referência por identidade, navegação resolvida pelo serviço de aplicação, consistência eventual por eventos de domínio com nova tentativa, pergunta "de quem é o trabalho?", razões para gravar vários agregados na mesma transação (lote pela interface, falta de mecanismo assíncrono, transação global).
- Vaughn Vernon, *Effective Aggregate Design, Part III: Gaining Insight Through Discovery* — https://www.dddcommunity.org/wp-content/uploads/files/pdf_articles/Vernon_2011_3.pdf — embasa: estimativa de custo do agregado por contas de ordem de grandeza, alternativa de dividir com consistência eventual, decisão de manter o agregado e deixar a divisão em reserva, exceção de referência direta com carga tardia.
- Pat Helland, *Life beyond Distributed Transactions: an Apostate's Opinion* — https://www.ics.uci.edu/~cs223/papers/cidr07p15.pdf — embasa: entidade (equivalente ao agregado) com chave única como escopo de serialização, dados disjuntos entre entidades, transações atômicas não atravessam entidades, mensagens endereçadas por chave com entrega ao menos uma vez e processamento idempotente.

**Blogs**

- Martin Fowler, *DDD_Aggregate* — https://martinfowler.com/bliki/DDD_Aggregate.html — embasa: agregado como unidade tratada em conjunto, acesso externo só pela raiz, transações não atravessam agregados, carga e gravação do agregado inteiro.
- Vladimir Khorikov, *Email uniqueness as an aggregate invariant* — https://enterprisecraftsmanship.com/posts/email-uniqueness-as-aggregate-invariant/ — embasa: agregado deve possuir apenas invariantes confinadas aos seus dados; invariantes entre instâncias ficam num serviço.
- Vladimir Khorikov, *Classes internal to an aggregate: entities or value objects?* — https://enterprisecraftsmanship.com/posts/classes-internal-to-an-aggregate-entities-or-value-objects/ — embasa: identidade local das partes internas e preferência por mover lógica para objetos de valor.
