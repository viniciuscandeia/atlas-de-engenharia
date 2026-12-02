---
assunto: apis-e-contratos
topico: 02-estilos-de-api-e-criterios-de-escolha
resumo: "Compara os estilos orientado a recursos, RPC, consulta em grafo e orientado a eventos (modelo mental, restrições, acoplamento, perfil de uso) e dá critérios para escolher e combinar estilos."
quando_ler: "ao decidir qual estilo de interface expor para um consumidor novo, ao adicionar um segundo estilo sobre o mesmo domínio ou ao revisar uma API que diz seguir um estilo mas viola suas restrições"
relacionados: [apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/03-apis-orientadas-a-recursos, apis-e-contratos/04-apis-rpc-e-linguagens-de-definicao-de-interface, apis-e-contratos/05-apis-de-consulta-em-grafo, apis-e-contratos/06-descricao-formal-de-contratos, apis-e-contratos/15-schema-de-eventos-como-contrato, apis-e-contratos/25-antipadroes-e-criterios-de-escolha-em-apis, arquitetura-e-estilos, mensageria-e-processamento-assincrono]
---
# Estilos de API e critérios de escolha

## Conceitos

**Estilo de API** é o conjunto de restrições que define o modelo mental da interação entre cliente e servidor: o que o cliente nomeia (recurso, procedimento, campo de um grafo, evento), quem controla a forma da resposta e quanto o cliente precisa saber de antemão. O estilo não é o protocolo de transporte nem o formato de serialização; é a disciplina aplicada sobre eles. Um estilo só entrega seus benefícios se suas restrições forem respeitadas: imitar a superfície (URLs, verbos, sintaxe) sem as restrições entrega o custo sem o benefício.

Quatro estilos cobrem a maior parte dos sistemas.

**1. Orientado a recursos (REST e derivados).**

- Modelo mental: o servidor expõe substantivos identificáveis (recursos) e o cliente os manipula por representações, usando um pequeno conjunto fixo de operações genéricas com semântica conhecida por intermediários (seguro, idempotente, cacheável).
- Restrições (tese original): cliente-servidor, sem estado entre requisições, cache explícito, interface uniforme, sistema em camadas, código sob demanda (opcional). A interface uniforme se decompõe em: identificação de recursos, manipulação por representações, mensagens autodescritivas e hipermídia como motor do estado da aplicação.
- Acoplamento: ao protocolo genérico e ao modelo de recursos, não a procedimentos específicos. Com hipermídia, o cliente depende dos tipos de mídia e das relações de link, não da estrutura de URLs; sem hipermídia, o cliente embute o conhecimento das URLs e dos fluxos (acoplamento próximo ao de RPC).
- Custo aceito: a interface uniforme é eficiente para o caso geral e subótima para o caso específico; sem estado repete informação por requisição; modelar ações que não são CRUD exige disciplina.
- Perfil em que se sai melhor: APIs públicas e de longa vida, muitos consumidores desconhecidos, necessidade de cache e de intermediários genéricos (proxies, CDNs), evolução independente de cliente e servidor.

**2. Chamada de procedimento remota (RPC).**

- Modelo mental: o cliente chama uma operação nomeada com argumentos tipados e recebe um resultado, como uma chamada de função. A ideia original é tornar a computação distribuída tão simples quanto a local.
- Restrições: o contrato é a lista de operações e seus tipos, normalmente numa linguagem de definição de interface (IDL) da qual se geram stubs de cliente e servidor. Frequentemente há esquema binário, streaming e prazos (deadlines) por chamada.
- Acoplamento: forte e explícito às operações, à ordem em que devem ser chamadas e aos tipos. Em troca, é o estilo mais direto e o que melhor exprime ações de domínio (aprovar, cancelar, recalcular).
- Custo aceito: a "ilusão de localidade". Rede falha, tem latência e semântica de falha parcial; ocultar isso em stubs gera chamadas finas demais (chatty), sem timeout e sem tratamento de retentativa. Intermediários genéricos entendem pouco da semântica de cada operação.
- Perfil: comunicação interna servidor a servidor, baixa latência, alto volume, equipes que controlam os dois lados e podem atualizar clientes e servidores em conjunto, streaming bidirecional.

**3. Consulta em grafo.**

- Modelo mental: o servidor publica um esquema tipado de objetos conectados; o cliente escreve uma consulta declarando exatamente os campos e as relações que quer, e a resposta espelha a consulta. Operações de escrita (mutações) e de assinatura (push) são parte do mesmo esquema.
- Restrições: esquema fortemente tipado, ponto de entrada único, validação da consulta contra o esquema antes da execução, introspecção. Evolução por adição de campos e depreciação, não por versões.
- Acoplamento: ao esquema (aos nomes de tipos e campos), não a endpoints. Dá ao cliente controle sobre a forma, o que desacopla o ciclo de entrega do front-end do back-end, mas move para o servidor o risco de consultas arbitrariamente caras.
- Custo aceito: cache HTTP por recurso deixa de funcionar de graça (tudo passa por um ponto único, normalmente com POST); exige limites de profundidade, de custo e de taxa por consulta, e cuidado com N+1 na resolução de campos; autorização precisa ser por campo. Na prática é RPC com linguagem de consulta, e é útil enxergá-lo assim.
- Perfil: clientes heterogêneos e em mudança rápida (web, móvel, TV) sobre um domínio rico em relações, em que o custo de múltiplas viagens e de campos em excesso importa, geralmente com um servidor de agregação entre clientes e serviços.

**4. Orientado a eventos.**

- Modelo mental: produtores publicam fatos ocorridos em canais; consumidores se inscrevem e reagem de forma assíncrona. O cliente não chama o servidor; ele reage a mensagens.
- Restrições: contrato descreve canais, operações (enviar/receber) e o esquema da mensagem, não pedido e resposta. Há entrega com semântica própria (ordem, duplicidade), tratada em [mensageria](../mensageria-e-processamento-assincrono/) e na estratégia arquitetural em [arquitetura e estilos](../arquitetura-e-estilos/).
- Acoplamento: ao esquema do evento e à semântica do fato; produtor não conhece consumidores (acoplamento temporal baixo), mas todo consumidor depende do esquema, o que torna o schema o contrato mais caro de mudar (ver [15-schema-de-eventos-como-contrato](./15-schema-de-eventos-como-contrato.md)).
- Perfil: notificação de mudanças a múltiplos interessados, integração assíncrona entre contextos, fluxos de longa duração, desacoplamento temporal. Event sourcing e a arquitetura orientada a eventos como estilo arquitetural, e o transporte das mensagens, estão fora deste tópico.

**Um tipo de contrato não é um estilo.** Descrever em formato legível por máquina (ver [06-descricao-formal-de-contratos](./06-descricao-formal-de-contratos.md)) vale para qualquer estilo. O contrato muda de natureza: no estilo de recursos descreve substantivos e representações; em RPC, operações e tipos; em grafo, o esquema; em eventos, canais e mensagens.

**Dimensões de comparação.**

| Dimensão | Recursos | RPC | Grafo | Eventos |
|---|---|---|---|---|
| O cliente nomeia | recurso (identificador) | operação | campos e relações | canal/tipo de evento |
| Quem define a forma da resposta | servidor (representação) | servidor (tipo de retorno) | cliente (consulta) | produtor (esquema) |
| Semântica genérica entendida por intermediários | alta (verbos, cache, códigos) | baixa | baixa (ponto único) | depende do transporte |
| Cache nativo | alto | baixo (exige trabalho) | baixo | não se aplica |
| Expressividade de ações de domínio | média (exige modelar) | alta | média (mutações nomeadas) | alta (fato nomeado) |
| Acoplamento dominante | protocolo + modelo de recursos | operações + tipos + ordem | esquema | esquema do evento |
| Controle de custo por requisição | simples (endpoint fixo) | simples | difícil (consulta livre) | n/a (fluxo) |
| Evolução | tipos de mídia, campos opcionais, versão | campos numerados/opcionais, novas operações | adicionar campo, depreciar | evolução compatível de esquema |

## Regras

1. **DEVE** escolher o estilo a partir das forças do problema (tipo de consumidor, controle sobre o cliente, latência, volume, necessidade de cache e de intermediários, ritmo de evolução, ferramental disponível) e registrar a decisão e as alternativas descartadas. Porque: escolha por moda ou familiaridade é a principal fonte de estilo errado, e a decisão é cara de reverter depois de consumidores integrados.
2. **DEVE** tratar a interface pública (consumidores que você não controla) como produto: padrão para o estilo mais universal e de menor acoplamento ao cliente, estável e cacheável. Porque: você não pode forçar atualização de clientes desconhecidos, então o custo de acoplamento recai sobre você por anos.
3. **DEVE** adotar um estilo por completo ou declarar explicitamente quais restrições dispensa. Porque: um estilo meio aplicado não dá os benefícios do estilo nem a clareza de outro; o nome promete propriedades (cache, seguro/idempotente, tipagem) que não existem.
4. **DEVE** em estilo orientado a recursos respeitar a semântica dos verbos (leitura segura sem efeito colateral, operações idempotentes onde o protocolo promete), usar códigos de status significativos e modelar ações como recursos ou como operações customizadas rotuladas, não esconder tudo em um verbo único. Porque: intermediários e clientes genéricos dependem dessa semântica; violá-la quebra cache, retentativas e prefetch.
5. **DEVE** em RPC projetar cada chamada como se pudesse falhar, atrasar e ser repetida: prazo explícito, erros tipados, idempotência nas escritas retentáveis, e granularidade de operação orientada ao caso de uso (não ao método interno). Porque: a ilusão de chamada local é o erro clássico do estilo.
6. **DEVE** em consulta em grafo impor limites de profundidade, complexidade/custo, paginação obrigatória em listas e autorização por campo, e tratar o carregamento de relações em lote. Porque: o cliente controla a forma da consulta, então o servidor precisa proteger a si mesmo de consultas abusivas e de N+1.
7. **DEVE** em estilo orientado a eventos tratar o esquema do evento como contrato público de longa vida, com evolução compatível, e documentar canais, esquemas e semântica de entrega. Porque: consumidores desconhecidos acumulam, e produtores não têm como forçar migração.
8. **DEVERIA** usar o estilo mais simples que satisfaz as forças dominantes e adicionar um segundo estilo só quando uma força distinta o exigir, com o mesmo modelo de domínio e as mesmas regras de autorização por trás. Porque: cada estilo exposto multiplica contrato, documentação, testes e superfície de segurança.
9. **DEVERIA** manter uma única fonte de verdade para o domínio (serviços/casos de uso) e fazer cada estilo ser uma camada fina de tradução sobre ela. Porque: lógica duplicada por estilo diverge e produz respostas inconsistentes para a mesma pergunta.
10. **DEVERIA** separar interface externa (estável, conservadora, versionada) de interface interna (pode ser mais eficiente e mudar em conjunto com seus consumidores), sem expor tipos internos na externa. Porque: acopla-se o contrato público à forma interna e impede refatorações.
11. **DEVERIA** usar a mesma convenção de nomes, erros, paginação e identificadores entre estilos expostos sobre o mesmo domínio (ver [01-fundamentos-de-design-de-api-e-contrato](./01-fundamentos-de-design-de-api-e-contrato.md)). Porque: consumidores que usam dois estilos devem encontrar o mesmo vocabulário.
12. **EVITAR** chamar de REST (ou de qualquer estilo) uma API que usa um único endpoint com um verbo e uma ação no corpo. Porque: é RPC sobre transporte HTTP; assumir outro estilo cria expectativas falsas e atrapalha cache e ferramentas.
13. **EVITAR** substituir estilo por tecnologia ("vamos usar X porque é mais rápido"). Porque: desempenho depende de formato de serialização, de granularidade e de rede, não só do estilo; e o estilo determina acoplamento, não só velocidade.
14. **EVITAR** expor ao cliente móvel ou web externo o mesmo estilo e a mesma granularidade da comunicação interna entre serviços. Porque: latência, compatibilidade e ritmo de atualização do cliente externo diferem; um agregador ou uma interface dedicada ao cliente absorve a diferença (ver [gateway de API](../arquitetura-e-estilos/)).
15. **EVITAR** usar eventos para operações que exigem resposta imediata e confirmação ao chamador (consulta, validação síncrona). Porque: estilo assíncrono desloca a confirmação e complica o fluxo; para operações demoradas, prefira a API de requisição e resposta assíncrona (ver [13-operacoes-de-longa-duracao](./13-operacoes-de-longa-duracao.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Consumidores desconhecidos, API pública, longa vida, cache e intermediários importam | Estilo orientado a recursos com semântica de protocolo respeitada; detalhes em [03-apis-orientadas-a-recursos](./03-apis-orientadas-a-recursos.md) | Considere RPC se não houver necessidade de cache e o consumidor for controlado |
| Servidor a servidor interno, baixa latência, alto volume, clientes e servidores evoluem juntos, streaming | RPC com IDL e geração de código; detalhes em [04-apis-rpc-e-linguagens-de-definicao-de-interface](./04-apis-rpc-e-linguagens-de-definicao-de-interface.md) | Recursos se precisar de visibilidade e ferramental HTTP genérico |
| Muitos clientes diferentes (web, móvel) querem formas distintas dos mesmos dados relacionados, front-end muda rápido | Camada de consulta em grafo sobre serviços existentes; [05-apis-de-consulta-em-grafo](./05-apis-de-consulta-em-grafo.md) | Endpoints dedicados por cliente (agregador) se os formatos forem poucos e estáveis |
| Operação é uma ação de domínio que não é CRUD (aprovar, cancelar, recalcular) | Operação customizada rotulada dentro do estilo de recursos, ou RPC se o domínio for majoritariamente de ações | Modelar a ação como recurso (um pedido de cancelamento) quando houver estado e histórico a consultar |
| Vários interessados precisam saber que algo aconteceu, sem o produtor conhecê-los | Eventos publicados com esquema versionado; [15-schema-de-eventos-como-contrato](./15-schema-de-eventos-como-contrato.md) | Webhooks de saída para consumidores externos ([19-webhooks-de-saida](./19-webhooks-de-saida.md)) |
| O cliente precisa de atualização em tempo real | Assinatura, push ou stream, conforme [20-comunicacao-em-tempo-real-com-o-cliente](./20-comunicacao-em-tempo-real-com-o-cliente.md) | Consulta periódica (polling) se a frequência for baixa e o custo, aceitável |
| Operação demorada | Requisição aceita com recurso de acompanhamento, ver [13-operacoes-de-longa-duracao](./13-operacoes-de-longa-duracao.md) | Evento de conclusão se houver consumidores assíncronos conhecidos |
| Você controla todos os clientes e pode atualizá-los juntos | Estilo mais eficiente e mais acoplado (RPC) é aceitável | Se não controla, prefira o menos acoplado |
| Mesmo domínio precisa servir cliente externo e comunicação interna | Dois estilos sobre o mesmo núcleo de domínio: externo estável (recursos), interno eficiente (RPC) | Um único estilo se a diferença de forças for pequena |
| Time pequeno, um tipo de consumidor, sem forças que diferenciem | Um só estilo, o mais simples para o ferramental disponível | Adiar o segundo estilo até haver uma força real |
| Consultas livres pelo cliente expõem o servidor a custo imprevisível e você não pode impor limites | Não use consulta em grafo; exponha endpoints de custo conhecido | Use com limites de custo, profundidade e quotas por cliente |
| Contrato precisa ser validado por consumidor, não só por quem publica | Contrato legível por máquina e testes de contrato; [06-descricao-formal-de-contratos](./06-descricao-formal-de-contratos.md) | Documentação textual só em projeto descartável |

Combinações recorrentes e seus papéis:

| Combinação | Papel de cada estilo | Atenção |
|---|---|---|
| Recursos externo + RPC interno | Recursos para parceiros e clientes; RPC entre serviços | Camada de tradução fina; não vazar tipos internos |
| Agregador em grafo + serviços internos | Grafo para clientes ricos; serviços por RPC ou recursos | Limites de custo, N+1, autorização por campo |
| Recursos + eventos | Estado e comandos por recursos; notificações por eventos | Consistência entre estado visível e evento (ver [mensageria](../mensageria-e-processamento-assincrono/)) |
| Recursos + webhooks | Mesmo domínio, push para integradores | Assinatura, retentativa e esquema versionado |
| RPC com streaming + tempo real | Fluxos contínuos internos ou para clientes controlados | Prazos, cancelamento e reconexão |

> Nota (posição minoritária): parte da literatura trata REST como sinônimo de HTTP com JSON e recursos em URLs, sem hipermídia, e considera isso suficiente na prática; a tese original e a posição dominante entre autores de pesquisa exigem hipermídia para chamar de REST e classificam o restante como "nível 2" ou RPC sobre HTTP. Para decidir, o que importa é saber quais propriedades você de fato obtém (identificação, verbos com semântica, cache, descoberta por links) e não o rótulo. Há também quem trate a consulta em grafo como estilo próprio e quem a trate como RPC com linguagem de consulta; a segunda leitura ajuda a antever acoplamento e perda de cache.

> Nota (posição minoritária): alguns guias de design de API de grandes organizações tratam recursos e RPC como o mesmo desenho (modelo orientado a recursos, mapeado para ambos), definindo um conjunto padrão de métodos (obter, listar, criar, atualizar, excluir) e permitindo métodos customizados só quando os padrão não cabem. A leitura prática é: o modelo de recursos é independente de transporte; o que diferencia os estilos é a quantidade de semântica genérica que o contrato promete aos intermediários e clientes.

## Checklist

**Ao planejar**

- [ ] Listei os tipos de consumidor (parceiro externo, cliente web, móvel, servidor interno, ferramenta de integração) e quais eu controlo e consigo atualizar.
- [ ] Anotei as forças dominantes: latência, volume, cache, tamanho de resposta, ritmo de mudança do cliente, streaming, tempo real.
- [ ] Verifiquei se a interface é pública, de parceiro ou interna, e escolhi estabilidade e acoplamento adequados.
- [ ] Decidi o estilo principal e anotei alternativas descartadas e o motivo.
- [ ] Se vou expor mais de um estilo, defini a camada de domínio única e quem é dono de cada contrato.
- [ ] Defini como cada estilo vai tratar erros, paginação, identificadores, autorização e limites de uso de forma consistente.
- [ ] Se o estilo é consulta em grafo: planejei limites de custo e profundidade, paginação, carregamento em lote e autorização por campo.
- [ ] Se o estilo é RPC: planejei prazo, erros tipados, idempotência e granularidade por caso de uso.
- [ ] Se o estilo é orientado a eventos: planejei esquema, evolução compatível, semântica de entrega e documentação de canais.
- [ ] Confirmei que o ferramental (geradores, documentação, testes de contrato, gateway, observabilidade) suporta o estilo escolhido.

**Ao revisar**

- [ ] O nome do estilo corresponde às propriedades reais (cache, verbos seguros e idempotentes, tipagem, hipermídia, esquema).
- [ ] Não há endpoint único com verbo único carregando ação no corpo disfarçado de recursos.
- [ ] Leituras não têm efeito colateral; escritas retentáveis são idempotentes ou têm chave de idempotência.
- [ ] Chamadas RPC têm prazo, tratam falha parcial e não formam sequências finas obrigatórias.
- [ ] Consultas em grafo têm limites, e resolvers evitam N+1.
- [ ] Eventos têm esquema versionado e dono, e o produtor não conhece consumidores.
- [ ] Estilos expostos sobre o mesmo domínio compartilham regras e autorização, sem lógica duplicada.
- [ ] A interface externa não vaza tipos nem granularidade internos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Um único endpoint recebe um verbo e uma ação no corpo, e a API se diz "REST" | Assumir que é RPC e projetá-lo como tal (operações nomeadas, erros tipados), ou migrar para recursos de verdade |
| Verbo de leitura causa efeito colateral (ex.: leitura que incrementa contador ou dispara cobrança) | Mover o efeito para operação de escrita; manter a leitura segura |
| Resposta de erro com status de sucesso e erro só no corpo | Usar status que diga a classe do erro (ver [10-formato-de-erro](./10-formato-de-erro.md)) |
| Recursos que espelham tabelas do banco, um por entidade, sem relação com casos de uso | Modelar recursos pelo vocabulário do domínio e pelos casos de uso do consumidor |
| Hipermídia prometida e links ausentes ou ignorados pelos clientes | Ou fornecer links e relações documentadas, ou declarar a API como "recursos sem hipermídia" e não prometer descoberta |
| RPC sem prazo; chamadas em cascata sem limite de tempo | Prazo por chamada, propagação de prazo, circuit breaker (ver [resiliência](../resiliencia-e-tolerancia-a-falhas/)) |
| Stubs gerados escondem rede; o chamador faz centenas de chamadas finas em laço | Operações em lote ou orientadas a caso de uso; agregar no servidor |
| Consulta em grafo sem limites, resolvers que consultam o banco por item | Limites de profundidade e custo, carregamento em lote, quotas por cliente |
| Consulta em grafo usada para substituir uma API pública simples com um só cliente | Endpoints diretos; o grafo se paga com muitos clientes heterogêneos |
| Cache de borda inoperante porque tudo é POST num ponto único | Consultas persistidas com identificador estável e cache por identificador, ou manter leituras cacheáveis em recursos |
| Autorização feita só na borda da consulta, não por campo | Autorizar por campo e por objeto na resolução |
| Dois estilos expostos com regras de negócio duplicadas que divergem | Camada de domínio única; estilos como tradução fina |
| Eventos usados como chamadas síncronas com espera por resposta em outro canal | Usar requisição e resposta (RPC ou recursos) ou o padrão assíncrono documentado em [13-operacoes-de-longa-duracao](./13-operacoes-de-longa-duracao.md) |
| Evento cujo esquema muda sem aviso porque "ninguém consome" | Tratar como contrato desde o início; registrar consumidores e testar compatibilidade |
| Tipos internos (entidades de persistência) expostos como contrato externo | Contrato externo próprio, mapeado do interno |
| Estilo escolhido por modismo sem registrar alternativas | Registrar a decisão com forças e alternativas (ver [decisões e documentação](../decisoes-e-documentacao/)) |
| Interface única para móvel e para servidor interno, com a pior combinação de custo e acoplamento | Separar interface externa de interna, ou adicionar camada de agregação |

## Exemplo agnóstico

Domínio neutro: pedidos de compra. O núcleo de domínio expõe casos de uso; três interfaces traduzem para estilos distintos.

```
// Núcleo de domínio (único dono das regras)
usecase obterPedido(id) -> Pedido
usecase listarPedidos(cliente, filtro, cursor) -> Pagina<Pedido>
usecase criarPedido(cliente, itens, chaveIdempotencia) -> Pedido
usecase cancelarPedido(id, motivo) -> Pedido        // ação de domínio, não CRUD

// 1. Interface externa, orientada a recursos (parceiros, clientes web e móvel simples)
GET    /pedidos/{id}                -> 200 representacao(Pedido) + validador de cache
GET    /pedidos?cliente=..&cursor=..-> 200 pagina de representacoes
POST   /pedidos  (chave de idempotência no cabeçalho) -> 201 Location: /pedidos/{id}
POST   /pedidos/{id}:cancelar       -> 200 | 409 se estado nao permite
// Leitura segura e cacheável; a ação customizada usa verbo com efeito colateral.

// 2. Interface interna, RPC (servidor a servidor)
service Pedidos {
  rpc Obter(ObterRequest)       returns (Pedido)     // prazo obrigatório
  rpc Criar(CriarRequest)       returns (Pedido)     // chave de idempotência no pedido
  rpc Cancelar(CancelarRequest) returns (Pedido)
  rpc AcompanharStatus(Id)      returns stream Evento // streaming servidor
}
// Esquema binário numerado, campos opcionais, geração de stubs.

// 3. Camada de agregação, consulta em grafo (clientes ricos)
type Pedido { id, status, itens: [Item], cliente: Cliente, entrega: Entrega }
query { pedido(id) { status itens { nome qtd } entrega { previsao } } }
// Limites: profundidade <= 5, custo <= 1000, listas paginadas, autorização por campo.
// Resolvers carregam Cliente e Entrega em lote para evitar N+1.

// 4. Eventos de domínio (interessados assíncronos)
channel pedidos.criado   payload { pedidoId, clienteId, total, ocorridoEm, versaoEsquema }
channel pedidos.cancelado payload { pedidoId, motivo, ocorridoEm, versaoEsquema }
// Esquema versionado, evolução compatível, produtor ignora consumidores.

// Regras de consistência entre interfaces
- mesmos identificadores, mesmo vocabulário de status, mesma regra de autorização
- mesmo formato de erro lógico (código, mensagem, detalhes) mapeado para cada transporte
- nenhuma regra de negócio dentro das camadas de tradução
```

## Referências

**Livros**

- Olaf Zimmermann, Mirko Stocker, Daniel Lübke, Uwe Zdun, Cesare Pautasso, *Patterns for API Design: Simplifying Integration with Loosely Coupled Message Exchanges*, capítulos de fundamentos e de papéis e responsabilidades dos endpoints — https://api-patterns.org/ — embasa: classificação de padrões de fundação (interface pública, de comunidade, interna da solução, integração de front-end e de back-end), papéis de endpoint e organização das decisões de design por qualidade; a página não compara estilos explicitamente (consulta do livro por conhecimento consolidado quanto ao raciocínio de escolha).
- Arnaud Lauret, *The Design of Web APIs* (2ª edição), capítulos introdutórios sobre estilos e design centrado no consumidor — https://www.manning.com/books/the-design-of-web-apis — embasa: abordagem orientada ao consumidor, cobertura de estilos (recursos, consulta em grafo, RPC) e tratamento de requisitos e tradeoffs no design (página oficial da editora; texto do livro não aberto: citado por conhecimento consolidado para o argumento "projete a partir do consumidor").
- Sam Newman, *Building Microservices* (2ª edição), capítulo sobre comunicação entre serviços — (não aberto: citado por conhecimento consolidado) — embasa: separação entre comunicação síncrona e assíncrona, escolha entre RPC, REST e eventos para comunicação interna e custo de acoplamento; a regra de separar interface interna de externa é confirmada também pela fonte aberta dos padrões de API acima.

**Artigos/papers**

- Roy Fielding, *Architectural Styles and the Design of Network-based Software Architectures* (tese), capítulo 5 — https://roy.gbiv.com/pubs/dissertation/rest_arch_style.htm — embasa: restrições do estilo orientado a recursos (cliente-servidor, sem estado, cache, interface uniforme, camadas, código sob demanda), as quatro restrições de interface (incluindo hipermídia) e os custos de desempenho de rede de cada restrição.
- Martin Fowler, *Richardson Maturity Model* — https://martinfowler.com/articles/richardsonMaturityModel.html — embasa: níveis de adoção (endpoint único, recursos, verbos, hipermídia) e a observação de que o nível 3 é pré-condição de REST na visão de Fielding.

**Blogs**

- Phil Sturgeon, *Understanding RPC, REST and GraphQL* — https://apisyouwonthate.com/blog/understanding-rpc-rest-and-graphql/ — embasa: comparação de forças e fraquezas (RPC simples e rápido mas acoplado, recursos para longa vida e cache, grafo para clientes que precisam de dados flexíveis com perda de cache HTTP), e o alerta de que muitas APIs "REST" são RPC sobre HTTP.

**Sites/guias de referência**

- Google Cloud API Design Guide — https://docs.cloud.google.com/apis/design — embasa: desenho orientado a recursos aplicável a REST e a RPC, métodos padrão e custom.
- Google AIP-136, métodos customizados — https://google.aip.dev/136 — embasa: usar métodos padrão sempre que couberem, custom só para ações que não cabem, GET só para leitura, POST para efeitos.
- GraphQL Learn — https://graphql.org/learn/ — embasa: modelo mental de consulta em grafo (esquema tipado, consulta especificada pelo cliente, validação, introspecção, mutações e assinaturas, evolução sem versões).
- gRPC, Core concepts — https://grpc.io/docs/what-is-grpc/core-concepts/ — embasa: RPC orientado a contrato (IDL), geração de stubs, tipos de chamada (unária e streaming) e prazos.
- AsyncAPI, Documento AsyncAPI — https://www.asyncapi.com/docs/concepts/asyncapi-document — embasa: contrato de API orientada a eventos descrevendo canais, mensagens e operações entre emissores e receptores.
