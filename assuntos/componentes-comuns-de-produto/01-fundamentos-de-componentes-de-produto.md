---
assunto: componentes-comuns-de-produto
topico: fundamentos-de-componentes-de-produto
resumo: "Propriedades transversais de componentes de produto (busca, arquivos, notificações, importação, relatórios, analytics, cobrança, backoffice) e critério para construir, comprar ou integrar."
quando_ler: "ao planejar qualquer componente recorrente de produto, antes de decidir construir, comprar ou adotar código aberto, ou ao desenhar a fronteira com um fornecedor"
relacionados: [componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados, componentes-comuns-de-produto/06-fundamentos-de-busca-textual, componentes-comuns-de-produto/08-sincronizacao-e-reindexacao-do-indice, componentes-comuns-de-produto/10-arquitetura-de-notificacoes, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha, integracao-e-legado, decisoes-e-documentacao]
---
# Fundamentos de componentes comuns de produto

## Conceitos

**Componente comum de produto** é uma capacidade que quase todo produto de software precisa, que o usuário espera encontrar e que raramente é o diferencial do negócio: busca, armazenamento e entrega de arquivos, notificações, importação e exportação em lote, relatórios, analytics de produto, cobrança e ferramentas de backoffice. Cada um tem um problema de domínio pequeno na superfície e uma cauda longa de requisitos operacionais por baixo (reentrega, limites, permissões, auditoria, custo). Quase todo o risco está nessa cauda, não no caso feliz.

Um componente, no sentido de arquitetura, é uma unidade substituível e atualizável de forma independente. Substituível é a palavra decisiva neste tópico: a fronteira de um componente de produto deve permitir trocar a implementação (própria, código aberto ou serviço externo) sem reescrever o domínio.

**Fonte da verdade (sistema de registro)** é o armazenamento que guarda a versão autoritativa de um dado. Se dois lugares divergem, o valor da fonte da verdade é, por definição, o correto. **Dado derivado** é produzido a partir da fonte da verdade e pode ser reconstruído a partir dela: índice de busca, cache, tabela de relatório, visão materializada, evento de analytics reprocessável, miniatura de imagem. A derivação é uma função: `derivado = f(fonte, versão_do_código)`. Quando a função muda ou o derivado se corrompe, reconstrói-se. Essa distinção é o eixo de quase todo o resto: define o que precisa de backup rigoroso, o que pode ser descartado e o que a recuperação de desastre deve cobrir.

**Trabalho assíncrono com estado visível**: operações demoradas ou dependentes de terceiros (importar planilha, gerar relatório, enviar e-mail, processar arquivo) não cabem em uma requisição. O componente aceita o pedido, devolve um identificador e expõe um estado consultável (`pendente`, `em_andamento`, `concluído`, `falhou`, `cancelado`) com progresso e causa de falha legível. O estado é um dado de primeira classe, não um log escondido.

**Reexecução segura (idempotência)**: qualquer passo assíncrono será executado mais de uma vez (reentrega de mensagem, retentativa do usuário, falha parcial). O resultado de repetir deve ser igual ao de executar uma vez.

**Auditabilidade**: o componente registra quem pediu o quê, quando, com que resultado e por qual caminho (usuário, administrador, sistema), de forma consultável e imutável.

**Isolamento do núcleo de domínio**: o núcleo de domínio não conhece o mecanismo do componente. Fala com ele por uma interface expressa na linguagem do próprio produto ("indexar documento", "enviar mensagem transacional"), não na do fornecedor ou da biblioteca.

**Construir, comprar ou integrar**: três modos de obter o componente. Construir é ter código e operação próprios. Comprar é contratar um serviço gerenciado e pagar por uso. Adotar código aberto é hospedar e operar um software de terceiros. O custo de cada um não está na adoção, está na operação e na mudança ao longo de anos.

## Regras

1. **DEVE** classificar cada dado do componente como fonte da verdade ou derivado antes de modelar armazenamento. Porque: a classificação decide backup, consistência exigida, forma de recuperação e quem pode escrever.
2. **DEVE** permitir escrita no dado derivado apenas pelo processo de derivação. Porque: escrita manual em derivado cria divergência que a próxima reconstrução apaga ou, pior, que passa a ser tratada como verdade.
3. **DEVE** garantir que todo dado derivado possa ser reconstruído do zero por um procedimento documentado e testado, com tempo estimado. Porque: um derivado que ninguém sabe reconstruir é, na prática, uma fonte da verdade sem backup.
4. **DEVE** expor estado consultável para todo trabalho assíncrono iniciado por usuário, com identificador estável, estados finitos, progresso quando mensurável e motivo de falha acionável. Porque: sem estado visível o usuário repete o pedido, gerando duplicidade e carga, e o suporte não consegue responder.
5. **DEVE** tornar idempotente toda operação assíncrona, com chave de idempotência derivada do pedido (não gerada a cada tentativa) e efeito colateral externo protegido por essa chave. Porque: entrega "no mínimo uma vez" é o padrão de qualquer fila ou provedor.
6. **DEVE** definir, para cada tarefa, limites explícitos: tamanho máximo, tempo máximo, número de retentativas com espera crescente e destino final das que esgotam (fila de falhas com alerta e reprocessamento manual). Porque: tarefa sem limite vira incidente em carga atípica.
7. **DEVE** registrar trilha de auditoria de ações que alteram dados, concedem acesso ou envolvem dinheiro, incluindo o ator real quando há atuação em nome de outro. Porque: reconstruir "quem fez isso" depois do fato sem registro prévio é impossível.
8. **DEVE** isolar o componente atrás de uma interface própria do produto, escrita em termos de capacidade e não de recurso do fornecedor, e manter os tipos do fornecedor confinados ao adaptador. Porque: o vazamento de tipos, códigos de erro e semântica de fornecedor para o domínio é o que transforma troca de fornecedor em reescrita.
9. **DEVE** manter os dados do produto sob posse do produto: identificadores próprios, cópia ou export completo dos dados e dos metadados, sem depender de identificador interno do fornecedor como chave primária de negócio. Porque: sem isso o dado fica refém do contrato.
10. **DEVE** isolar dados por tenant (quando o produto é multi-tenant) em todo componente, inclusive nos derivados, índices e arquivos. Porque: componentes são onde o vazamento entre clientes costuma ocorrer. Ver [multi-tenancy](../multi-tenancy/).
11. **DEVE** medir o componente em produção: taxa de sucesso por tipo de tarefa, idade da tarefa mais antiga na fila, atraso entre fonte e derivado, custo por unidade. Porque: sem essas métricas o sinal de que a solução simples não basta chega tarde. Ver [observabilidade-e-operacao](../observabilidade-e-operacao/).
12. **DEVERIA** começar pela solução mais simples que cumpre o requisito e já cabe na infraestrutura existente (por exemplo, busca por consulta no banco relacional, fila como tabela, relatório como consulta), com a interface de fronteira já desenhada para trocar depois. Porque: o custo de antecipar capacidade não usada é construção, atraso, manutenção e correção, e a fronteira limpa mantém a troca barata.
13. **DEVERIA** tratar cada nova tecnologia adotada como consumo de uma verba limitada de inovação da equipe: gastá-la no que diferencia o produto, não em componentes comuns. Porque: operar tecnologia nova em produção custa mais do que o ganho de conveniência inicial.
14. **DEVERIA** definir, ao adotar fornecedor, a saída antes da entrada: formato de export, custo de migração estimado e um teste periódico de exportação e reimportação. Porque: saída que nunca foi ensaiada não existe.
15. **DEVERIA** registrar a decisão construir/comprar/integrar como registro de decisão com critérios, alternativas, premissas e gatilhos de revisão. Ver [decisoes-e-documentacao](../decisoes-e-documentacao/).
16. **EVITAR** escrever o mesmo dado em dois sistemas na mesma operação do usuário (escrita dupla). Porque: uma das escritas falha ou chega fora de ordem e os sistemas divergem sem aviso. Escreva na fonte da verdade e derive por evento ou captura de mudança. Ver [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/).
17. **EVITAR** expor ao domínio o modelo de consulta, de filtro ou de erro do fornecedor como se fosse o contrato do produto. Porque: o produto herda limitações e vocabulário de quem pode ser trocado.
18. **EVITAR** promover um componente a serviço separado, fila dedicada ou infraestrutura própria sem sinal medido de necessidade. Porque: cada peça nova é mais um ponto de falha, de deploy e de plantão.
19. **EVITAR** abstração "genérica" que tente cobrir todos os fornecedores possíveis. Porque: o mínimo denominador comum vaza ou empobrece; desenhe a interface a partir do que o produto precisa e valide com dois adaptadores reais (por exemplo, o atual e um simulado).

## Decisões

### Construir, comprar ou adotar código aberto

| Se | Faça | Senão |
|---|---|---|
| O componente é indiferenciado (todo concorrente tem o mesmo) e há fornecedor maduro, com export de dados e preço previsível | Compre ou integre serviço externo atrás de fronteira própria | Se o preço escala de forma desproporcional ao valor, reavalie construir ou hospedar código aberto |
| O componente contribui diretamente para o diferencial competitivo (regra de negócio única, experiência que o cliente escolhe por causa dele) | Construa e invista como produto, com dono e roadmap | Se só uma parte diferencia, compre o resto e construa a camada fina que diferencia |
| Há requisito regulatório ou de residência de dados que o fornecedor não atende | Hospede código aberto ou construa, com a conformidade dentro do escopo | Se o fornecedor atende por contrato, compare o custo de evidência de conformidade das duas rotas |
| A equipe já opera a tecnologia candidata em produção e o volume cabe nela | Reutilize-a (solução embutida no que já existe) | Se exigir tecnologia nova, conte como gasto de inovação e planeje operação, monitoramento e plantão |
| O produto está em fase de validação (MVP) e o componente não é o que se valida | Compre ou use a solução embutida mais simples | Registre gatilho de revisão: reavalie com dados de uso, sem apego ao custo já gasto |
| O custo total de três a cinco anos de construir (equipe, plantão, segurança, atualizações) supera o do fornecedor | Compre | Se o orçamento do fornecedor passa da equipe necessária para construir, construa, mas inclua manutenção contínua na conta |
| O fornecedor é crítico no caminho do usuário e sua indisponibilidade derruba o fluxo principal | Compre com degradação planejada (fila local, modo reduzido, segundo fornecedor para o canal crítico) | Se for caminho não crítico, retentativa assíncrona basta |

### Quando a solução simples embutida no banco deixa de bastar

| Sinal medido | Passo seguinte | Senão |
|---|---|---|
| Consulta de busca textual passa do orçamento de latência com dados reais, ou o requisito pede relevância, tolerância a erros, facetas ou várias línguas | Índice de busca dedicado como dado derivado (ver [06](./06-fundamentos-de-busca-textual.md) e [08](./08-sincronizacao-e-reindexacao-do-indice.md)) | Mantenha busca no banco com índice adequado |
| Fila em tabela causa contenção de bloqueios, atrasos de entrega ou compete com a carga transacional | Broker de mensagens dedicado | Ajuste a consulta de retirada e o particionamento da tabela |
| Relatórios pesados degradam o banco transacional | Réplica de leitura, depois tabela de agregação, depois armazém analítico | Agende fora do pico e limite período e volume |
| Arquivos no banco inflam backup e replicação | Armazenamento de objetos com metadados no banco (ver [02](./02-armazenamento-de-arquivos-e-metadados.md)) | Mantenha só se forem pequenos e raros |
| Volume de eventos de analytics sufoca o banco de produção | Coleta assíncrona para armazém próprio | Amostragem e agregação na origem |
| Disparo de e-mail em volume exige reputação de remetente, filtros e retorno de entrega | Provedor especializado de entrega (ver [10](./10-arquitetura-de-notificacoes.md)) | Servidor próprio só com equipe de entregabilidade |

### Onde cada tipo de dado vive

| Se o dado... | É | Trate como |
|---|---|---|
| Foi informado pelo usuário ou por um sistema como fato do negócio | Fonte da verdade | Backup, migração versionada, auditoria |
| Pode ser recalculado de outro dado com código conhecido | Derivado | Reconstruível, sem backup obrigatório (mas com procedimento de reconstrução) |
| Registra algo que aconteceu e não pode ser recalculado (pagamento, consentimento, evento de auditoria) | Fonte da verdade, mesmo que pareça log | Imutável, com retenção definida |
| É cópia de dado de fornecedor sem origem local | Derivado do fornecedor, mas fonte local se o fornecedor não permitir recuperar | Trate como fonte da verdade até testar a recuperação |

> Nota (posição minoritária): parte da literatura de arquitetura de dados defende tornar o log de eventos a única fonte da verdade e todo o resto derivado (aproveitamento total de reprocessamento). A posição dominante em produtos comuns é mais conservadora: o banco transacional é a fonte da verdade, eventos derivam dele, e o modelo de eventos como verdade fica para domínios em que a história é o produto (por exemplo, razão contábil, ver [18](./18-razao-contabil-de-partidas-dobradas.md)). Separar modelo de escrita e modelos de leitura também traz custo: consistência eventual e mais complexidade, e deve valer só para as partes que justificam.

> Nota (posição minoritária): defensores da regra "construir o que diferencia, comprar o resto" admitem exceções. Há casos em que construir um componente indiferenciado vale pela redução de dependência, pelo custo em escala ou por conformidade. A regra funciona como padrão inicial, não como lei.

## Checklist

**Ao planejar**

- [ ] O componente está listado como diferencial ou indiferenciado, com justificativa.
- [ ] Dados classificados em fonte da verdade e derivado; para cada derivado, há procedimento de reconstrução e estimativa de duração.
- [ ] Interface de fronteira escrita em linguagem do produto; tipos do fornecedor ficam no adaptador.
- [ ] Estados do trabalho assíncrono definidos, com transições válidas e mensagem de falha ao usuário.
- [ ] Chave de idempotência definida para cada operação com efeito externo.
- [ ] Limites (tamanho, tempo, retentativas, concorrência por tenant) e destino das falhas definidos.
- [ ] Trilha de auditoria especificada (ator, ação, alvo, resultado, origem).
- [ ] Isolamento por tenant verificado também em índice, cache e arquivos.
- [ ] Alternativas avaliadas por custo total de três a cinco anos, incluindo operação, plantão, segurança e conformidade.
- [ ] Plano de saída do fornecedor: formato de export, custo estimado, responsável.
- [ ] Sinais de mudança de solução definidos e medidos (latência, atraso, custo por unidade).
- [ ] Decisão registrada com gatilhos de revisão.

**Ao revisar**

- [ ] Nenhum caminho de código escreve diretamente em dado derivado fora do derivador.
- [ ] Reconstrução do derivado foi executada ao menos uma vez em ambiente de teste.
- [ ] Reexecutar a mesma tarefa duas vezes produz o mesmo resultado, comprovado por teste.
- [ ] Tarefa que esgota retentativas gera alerta e fica visível para reprocessamento.
- [ ] Tipos, códigos de erro e nomes do fornecedor não aparecem no domínio.
- [ ] Existe teste de contrato do adaptador com um duplo do fornecedor.
- [ ] Teste de exportação e reimportação do fornecedor foi feito recentemente.
- [ ] Métricas e alertas do componente existem e têm dono.
- [ ] Custos por unidade e teto de gasto monitorados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Índice, cache ou tabela de relatório é editado à mão para "consertar" um dado | Corrija a fonte e reexecute a derivação; bloqueie escrita direta |
| Ninguém sabe dizer quanto tempo levaria reconstruir o índice | Ensaie a reconstrução, registre a duração e automatize |
| Operação grava no banco e depois chama o fornecedor na mesma requisição, sem estratégia para a segunda falhar | Registre a intenção na mesma transação e entregue de forma assíncrona e idempotente |
| Usuário clica de novo porque "nada aconteceu" e gera duplicata | Estado visível, botão desabilitado durante a tarefa, chave de idempotência |
| Tarefas travadas em `em_andamento` há dias | Tempo máximo por tarefa, expiração de reserva, reprocessamento e alerta |
| Domínio importa tipos ou constantes do SDK do fornecedor | Mova para o adaptador e traduza para tipos do produto |
| Interface "genérica" com dezenas de opções passadas direto ao fornecedor | Reduza ao que o produto usa; acrescente opção somente com caso real |
| Chave primária de negócio é o identificador do fornecedor | Gere identificador próprio e guarde o do fornecedor como atributo mapeado |
| Fornecedor trocado exige alterar telas, regras e relatórios | Reforce a fronteira; meça o raio de mudança em cada troca simulada |
| Equipe constrói do zero um componente indiferenciado "porque é simples" | Compare custo total de cinco anos, incluindo manutenção e plantão |
| Tecnologia nova adotada por componente comum, sem dono e sem plantão | Volte à tecnologia já operada ou trate como gasto explícito de inovação |
| Componente promovido a serviço próprio antes de qualquer sinal medido | Mantenha módulo no processo atrás da interface; separe quando houver sinal |
| Auditoria só tem logs de aplicação que expiram em 30 dias | Registro de auditoria dedicado, imutável e com retenção definida |
| Dados de um tenant aparecem na busca de outro | Filtro de tenant obrigatório na camada de acesso do índice e teste de isolamento |
| Decisão de comprar nunca é revista, mesmo com custo explodindo | Gatilhos de revisão por custo e volume; reavalie com dados |

## Exemplo agnóstico

Fronteira de um componente com troca de fornecedor e dado derivado reconstruível. Pseudocódigo neutro.

```text
-- Fonte da verdade (esquema neutro)
documento(id, tenant_id, titulo, corpo, versao, atualizado_em)

-- Estado visível do trabalho assíncrono
tarefa_derivacao(
  id, tenant_id, tipo,             -- 'indexar_documento'
  documento_id, versao, geracao,   -- geracao = índice de destino
  chave_idempotencia,              -- hash(tipo, documento_id, versao, geracao)
  reservada_ate,                   -- reserva vencida volta a ser elegível
  estado,                          -- pendente | em_andamento | concluida | falhou
  tentativas, proxima_tentativa_em, erro_legivel,
  UNIQUE(chave_idempotencia)
)

-- Interface do produto (a fronteira)
interface IndiceDeBusca:
  gravar(geracao, tenant_id, doc_id, versao, campos) -> resultado   -- recusa versão menor ou igual
  remover(geracao, tenant_id, doc_id, versao)
  consultar(tenant_id, consulta_do_produto) -> lista de (doc_id, pontuacao)
  criar_geracao(tenant_id) -> geracao    -- índice vazio ao lado; a consulta segue na atual
  ativar(tenant_id, geracao)             -- troca o apontador de leitura

-- Adaptador A (fornecedor atual) e adaptador B (simulado em memória) implementam a interface.
-- Erros do fornecedor são traduzidos para: Transitorio | Permanente | LimiteExcedido.

-- 1. Escrita do usuário: uma única transação na fonte da verdade
transacao:
  atualizar documento ...; versao = versao + 1
  para cada geracao em uso (a ativa e a que está em construção):
    inserir tarefa_derivacao(chave = hash('indexar', id, versao, geracao), estado = 'pendente')
      ignorando conflito na chave_idempotencia
  -- excluir documento também sobe a versão e insere tarefa

-- 2. Trabalhador assíncrono
loop:
  t = reservar_proxima_tarefa(estado = 'pendente' ou reserva vencida, proxima_tentativa_em <= agora)
  doc = ler documento(t.documento_id)
  tentar:
    se doc ausente: indice.remover(t.geracao, t.tenant_id, t.documento_id, t.versao)
    senao: indice.gravar(t.geracao, doc.tenant_id, doc.id, doc.versao, campos(doc))   # sempre o estado atual
    marcar t 'concluida'
  capturar Transitorio:
    t.tentativas += 1
    se t.tentativas > LIMITE: marcar 'falhou' e alertar
    senao: devolver a 'pendente', proxima_tentativa_em = agora + espera_exponencial(t.tentativas)
  capturar Permanente:
    marcar 'falhou' com erro_legivel; alertar

-- 3. Reconstrução (procedimento documentado e ensaiado)
recriar_indice(tenant):
  g = indice.criar_geracao(tenant); registrar g como "em construção"    # as escritas passam a ir às duas
  para cada documento em lotes ordenados por id: enfileirar tarefa de indexação na geracao g
  esvaziar a fila de g; comparar ids e versões fonte x g e reenfileirar as diferenças, até zerar
  comparar amostra de conteúdo; indice.ativar(tenant, g); repetir a comparação; registrar duração
  descartar a geração anterior após a carência
```

A geração faz parte da chave: sem ela, o documento que não mudou já tem tarefa concluída, a inserção é ignorada e ele nunca entra no índice novo. A `versao` do documento basta aqui porque todo o conteúdo vem de uma só entidade; se o índice junta dados de várias, a versão precisa cobrir todas. Isso e a reconstrução em detalhe estão em [08](./08-sincronizacao-e-reindexacao-do-indice.md).

O domínio só vê `IndiceDeBusca`. Trocar o fornecedor significa escrever o adaptador B, executar a reconstrução e alternar a configuração, sem tocar em regras de negócio nem em telas.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, parte "Derived Data" (introdução da parte III e capítulos de processamento de fluxos e do futuro dos sistemas de dados) — https://dataintensive.net/ — embasa: visão geral da obra (não aberto: citado por conhecimento consolidado a distinção entre sistemas de registro e dados derivados; a página abriu só a descrição do livro, e a distinção é confirmada pela resenha aberta abaixo).
- Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani, *Software Architecture: The Hard Parts* (não aberto: citado por conhecimento consolidado, capítulos sobre trade-offs e análise de decisões) — sem URL aberta — embasa: tratar toda escolha de fronteira como trade-off explícito, registrado em decisão.

**Artigos/papers**

- Dan McKinley, *Choose Boring Technology* — https://boringtechnology.club/ — embasa: verba limitada de inovação, custo de operar tecnologia nova, preferir o que já se opera e planejar retorno.
- Martin Fowler, *Yagni* — https://martinfowler.com/bliki/Yagni.html — embasa: custo de construção, atraso, manutenção e correção de recursos presumidos; exceção para práticas que facilitam mudar.
- Martin Fowler, James Lewis, *Microservices* — https://martinfowler.com/articles/microservices.html — embasa: componente como unidade substituível, fronteiras por capacidade de negócio, tolerância a falhas de fornecedores.

**Blogs**

- Henrik Warne, resenha de *Designing Data-Intensive Applications* — https://dev.to/henrikwarne/book-review-designing-data-intensive-applications-2307 — embasa: separação entre sistemas de registro e dados derivados, derivação assíncrona e reprocessável, verificação de ponta a ponta e identificadores para execução única.
- thoughtbot, *Build or buy: is it core business?* — https://thoughtbot.com/blog/build-or-buy-is-it-core-business — embasa: critério do núcleo do negócio, custo subestimado de construir, manutenção contínua, reavaliar decisões do MVP.
- Martin Fowler, *CQRS* — https://martinfowler.com/bliki/CQRS.html — embasa: modelo de escrita como origem e modelos de leitura como projeções, consistência eventual, aplicar só onde se justifica (nota minoritária).

**Sites/guias de referência**

- ThoughtWorks, *Technology Radar* — https://www.thoughtworks.com/radar — embasa: avaliar tecnologias por anéis de recomendação (adotar, experimentar, avaliar, cautela) e revisar a posição ao longo do tempo.
