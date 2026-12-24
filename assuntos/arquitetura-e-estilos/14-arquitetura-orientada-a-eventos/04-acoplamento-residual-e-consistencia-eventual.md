---
assunto: arquitetura-e-estilos
topico: 14-arquitetura-orientada-a-eventos/04-acoplamento-residual-e-consistencia-eventual
resumo: O que a inversão do acoplamento entre produtor e consumidor resolve, o acoplamento que permanece (semântico, de formato, de ordem, de ritmo), a consistência eventual como consequência do estilo e como tratá-la no desenho de regras e da experiência do usuário.
quando_ler: ao avaliar o que muda quando um evento é alterado, ao definir invariantes que cruzam fronteiras, ou ao desenhar telas e fluxos que convivem com dados que ainda não propagaram
relacionados: [arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/10-granularidade-de-servicos-e-monolito-distribuido, arquitetura-e-estilos/11-dados-em-arquiteturas-de-servicos, arquitetura-e-estilos/15-cqrs, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/01-eventos-comandos-consultas-e-mensagens, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/03-topologias-fluxo-erros-e-requisicao-resposta, sistemas-distribuidos-e-consistencia, apis-e-contratos, arquitetura-de-clientes, produto-ux-e-processo]
---
# Acoplamento residual e consistência eventual

## Conceitos

**O que a inversão resolve.** O estilo desacopla produtor e consumidor em três dimensões:

- **Espaço**: nenhum conhece o outro nem sabe quantos existem. O produtor não mantém referência a consumidores; um novo consumidor entra sem alterar o produtor nem os demais.
- **Tempo**: não precisam estar ativos ao mesmo tempo. O produtor publica enquanto o consumidor está fora; o consumidor processa depois.
- **Sincronização**: o produtor não bloqueia ao publicar, e o consumidor é notificado fora do fluxo principal do produtor.

Efeito: remove dependências explícitas, reduz a coordenação e favorece escalabilidade, elasticidade e tolerância a falha por componente.

**O que não desaparece.** Desacoplar a invocação não desacopla o significado. O acoplamento muda de forma e de lugar, e fica menos visível:

| Acoplamento residual | Como se manifesta | Onde tratar |
|---|---|---|
| **Semântico** | Consumidores dependem do significado do fato: o que `PedidoConfirmado` implica (pagamento autorizado? estoque reservado?). Mudar o significado sem mudar a estrutura quebra consumidores sem erro. | Definição do evento no catálogo, com garantias explícitas, nome de negócio, dono e testes de contrato |
| **De formato** | Campos, tipos, unidades e opcionalidade fazem parte de um contrato público; produtor e consumidores são implantados em momentos diferentes. | Política de compatibilidade e versão: [apis-e-contratos](../../apis-e-contratos/) |
| **De ordem** | Consumidores supõem que `PedidoPago` chega depois de `PedidoConfirmado`, ou que dois eventos da mesma entidade chegam em sequência. Com várias instâncias, reentrega e reprocessamento, a suposição falha. | Projetar para tolerar ordem arbitrária, ou limitar a ordem a uma chave; detalhes em [mensageria-e-processamento-assincrono](../../mensageria-e-processamento-assincrono/) e [sistemas-distribuidos-e-consistencia](../../sistemas-distribuidos-e-consistencia/) |
| **De comportamento esperado** | O produtor "conta" que alguém reaja (evento como comando disfarçado). | Passar a comando com destinatário e tratamento de falha ([01](./01-eventos-comandos-consultas-e-mensagens.md)) |
| **De ritmo e volume** | Consumidor lento acumula atraso; produtor rápido inunda o canal; mudança no volume de eventos afeta quem consome. | Dimensionamento, monitoramento de atraso, contrapressão em [mensageria-e-processamento-assincrono](../../mensageria-e-processamento-assincrono/) |
| **De disponibilidade (se há consulta de volta)** | O consumidor que consulta o produtor a cada evento depende da disponibilidade e da latência do produtor. | Evento com dados suficientes ou cópia local ([02](./02-padroes-de-uso-e-conteudo-do-evento.md)) |
| **De descoberta** | O produtor não sabe quem consome; não sabe quem quebra quando muda um evento. | Catálogo com consumidores registrados, política de depreciação, testes de contrato do lado do consumidor |
| **De plataforma** | Todos dependem do canal, do formato de serialização e das garantias que a infraestrutura dá. | Documentar as garantias assumidas; isolar por adaptador ([03 — hexagonal](../03-arquitetura-hexagonal.md)) |
| **De exposição de dados** | O evento é visível a todos os assinantes, mesmo os que não deveriam; dados pessoais e sensíveis se espalham. | Mínimo necessário, canais por público, mascaramento: [seguranca-por-design](../../seguranca-por-design/) |

**Consequência: o evento é um contrato com consumidores desconhecidos.** Quanto mais consumidores e mais afastados em equipe, maior o custo de mudar. Quando o contrato se estende demais, nasce um monólito distribuído em que nenhum serviço é realmente autônomo ([10](../10-granularidade-de-servicos-e-monolito-distribuido.md)).

**Consistência eventual como consequência do estilo.** Como produtor e consumidores se comunicam por canais assíncronos, os dados não ficam imediatamente consistentes depois da publicação. Cada consumidor processa no seu ritmo; há uma janela mensurável entre o instante em que o produtor muda o estado e o instante em que todos os consumidores o refletem, e durante ela partes do sistema têm visões diferentes do estado atual. É uma troca deliberada: favorece disponibilidade e particionamento em certos fluxos, aceitando consistência eventual, enquanto outros fluxos podem exigir consistência mais forte.

**Onde a consistência forte precisa ficar.** Uma invariante que precisa valer em todo instante deve ficar dentro de uma única fronteira transacional (um agregado, um serviço, um armazenamento). Regras que cruzam essas fronteiras não valem a todo instante; resolvem-se em algum prazo, por processamento de eventos ou em lote. Quem decide se uma operação precisa ser atômica é o negócio, não a infraestrutura. Se uma operação sempre precisa ser atômica entre dois agregados, é sinal de que a fronteira está errada ou o agregado deveria ser maior. Detalhes e escolhas sobre transações e consistência: [sistemas-distribuidos-e-consistencia](../../sistemas-distribuidos-e-consistencia/).

> Nota (posição minoritária): há divergência sobre transação única entre agregados. Uma corrente do projeto orientado ao domínio defende uma transação por agregado e consistência eventual entre agregados. Outra aceita uma transação única que cubra agregados quando eles são efeitos colaterais do mesmo comando, despachando os eventos de domínio imediatamente antes do commit. Ambas são válidas; dependem do requisito do negócio, da escala necessária e do investimento em código de detecção e compensação. Em eventos de integração entre serviços, a transação única não existe, então vale a consistência eventual.

**Efeito na experiência do usuário.** Como o sistema aceita um pedido antes de todo o efeito ter propagado, a interface vê estados intermediários. Padrões usados na prática:

| Situação | Padrão | Limite |
|---|---|---|
| Ação cujo resultado final depende de processamento posterior | **Estado pendente explícito** ("em processamento") até chegar o evento de desfecho ou expirar um prazo | Mostrar "concluído" antes da hora engana o usuário |
| Resultado previsível (criação de item, mudança de status) | **Atualização otimista**: mostra o esperado de imediato e reconcilia com a leitura quando a projeção alcança | Não serve para resultado calculado no servidor, validação posterior que pode rejeitar ou listas compartilhadas com outros usuários |
| Usuário vê os dados que acabou de escrever | **Leitura das próprias escritas**: a resposta da escrita devolve o estado resultante, ou a leitura posterior espera uma versão mínima | Funciona bem para uma entidade; para listas exige outra estratégia |
| Confirmação crítica (pagamento, envio) | **Consulta por versão**: a escrita devolve a versão; o cliente consulta até a leitura alcançar, com espera crescente e limite | Custa caro em ações de alta frequência |
| Falha tardia | **Reversão visível** com comunicação do motivo, ou compensação explicada | Compensação silenciosa gera chamados de suporte |
| Dados de painel atualizados periodicamente | Nenhum tratamento especial; mostrar "atualizado em" | — |
| Repetição por impaciência ou duplo clique | Chave de idempotência no comando; botão em estado de envio | Sem isso, o usuário duplica ações |

A causa de chamados de suporte e ações repetidas é ignorar a lacuna entre aceitar e concluir. A latência de propagação, portanto, é requisito não funcional que precisa de número (por exemplo, "o percentil 99 propaga em 5 s") e de teste com atraso artificial. Detalhes do lado do cliente: [arquitetura-de-clientes](../../arquitetura-de-clientes/) e [produto-ux-e-processo](../../produto-ux-e-processo/).

## Regras

1. **DEVE** tratar cada evento externo como contrato público com dono, esquema, versão e política de compatibilidade, e registrar quem o consome. Porque: o produtor não vê os consumidores, e mudar sem aviso quebra em silêncio.
2. **DEVE** documentar no evento o que ele garante semanticamente (por exemplo, "pagamento autorizado, estoque ainda não reservado"), não só os campos. Porque: o acoplamento semântico é o mais caro e o menos visível.
3. **DEVE** projetar consumidores para ordem não garantida e entrega repetida, ou impor ordem só por chave e documentá-la. Porque: com várias instâncias e reentrega, suposições de ordem e de entrega única falham.
4. **DEVE** manter invariantes que precisam valer a todo instante dentro de uma única fronteira transacional. Porque: eventos não dão atomicidade entre fronteiras.
5. **DEVE** perguntar ao negócio qual janela de inconsistência é aceitável por fluxo e transformar a resposta em requisito mensurável. Porque: "eventual" sem prazo não é requisito testável.
6. **DEVE** tornar visível, na interface e na API, o estado entre aceitar e concluir (pendente, em processamento, concluído, falhou). Porque: a lacuna existe de qualquer modo; escondê-la induz erro e repetição.
7. **DEVE** tornar idempotentes os comandos acionados por usuário (chave de idempotência) em fluxos que passam por canais assíncronos. Porque: repetição por impaciência e reentrega do canal duplicam efeitos.
8. **DEVERIA** devolver na resposta da escrita o estado resultante quando a tela precisa mostrá-lo de imediato. Porque: dispensa leitura sobre uma projeção que talvez ainda não tenha alcançado.
9. **DEVERIA** usar atualização otimista só quando o resultado é previsível e a rejeição é rara, com reconciliação prevista. Porque: em resultado calculado no servidor, a tela se corrige de forma visível e confunde.
10. **DEVERIA** versionar eventos de forma que consumidores ignorem campos desconhecidos e aceitem versões que não reconhecem. Porque: produtor e consumidores são implantados em momentos diferentes.
11. **EVITAR** consistência eventual onde o negócio exige consistência forte entre serviços. Porque: a janela de divergência fere a regra; o estilo trabalha contra esse requisito.
12. **EVITAR** que consumidores dependam da ordem implícita de eventos de entidades diferentes. Porque: não há ordem global entre fluxos independentes.
13. **EVITAR** colocar dados sensíveis em eventos sem necessidade. Porque: o evento é visível a todos os assinantes, inclusive os que não deveriam vê-lo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A regra precisa valer em todo instante | Mantê-la numa fronteira transacional; reveja a fronteira se ela cruza serviços | Se pode haver janela, eventos e consistência eventual |
| O negócio tolera atraso por fluxo | Defina o prazo, meça a propagação, projete a UI com estado pendente | Se não tolera, chamada direta e transação local |
| A tela precisa mostrar o que o usuário acabou de fazer | Devolver o estado na resposta da escrita ou leitura por versão | Se o resultado é previsível, atualização otimista |
| Resultado depende de cálculo ou validação posterior | Estado pendente explícito, sem otimismo | Para resultado previsível e raro de falhar, otimista |
| O consumidor precisa de ordem | Ordem por chave e versão no evento; descartar o antigo só se o evento traz o estado completo; se traz só a diferença, segurar até chegar a versão anterior | Se não precisa, projetar sem ordem |
| Um evento vai mudar de forma | Nova versão compatível; período de convivência; depreciação anunciada | Se quebrante, novo evento com nome novo |
| Um evento contém dado sensível | Reduzir, mascarar ou criar canal por público | Se necessário, controlar acesso ao canal |

## Checklist

**Ao planejar**

- [ ] Para cada fluxo está dito quais invariantes são fortes (dentro de uma fronteira) e quais são eventuais, com a janela aceita em número.
- [ ] Cada evento externo tem contrato (campos, garantias semânticas, versão, dono) e registro de consumidores.
- [ ] A interface foi desenhada com os estados pendente, concluído e falhou, e com tratamento de falha tardia.
- [ ] Comandos acionados por usuário têm chave de idempotência.
- [ ] Há plano de convivência de versões e de depreciação.

**Ao revisar**

- [ ] Nenhuma invariante forte cruza fronteira de serviço por eventos.
- [ ] Nenhum consumidor assume ordem global ou entrega única.
- [ ] A latência de propagação é medida e há alarme quando passa do prazo.
- [ ] O produtor consegue listar quem consome cada evento externo.
- [ ] Eventos não carregam dado pessoal além do necessário.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consumidores quebram quando o produtor "só" muda o significado de um campo | Contrato semântico documentado; testes de contrato; nova versão |
| Tela mostra dado antigo logo após o usuário salvar e ele salva de novo | Estado pendente, retorno do estado na escrita, leitura por versão |
| Regra de unicidade ou de saldo garantida por eventos entre serviços | Mover a invariante para uma fronteira transacional ou aceitar a violação com compensação |
| Consumidor depende de receber `A` antes de `B` | Ordem por chave e versão por entidade (descarte do antigo só com estado completo), ou projeto que tolere troca |
| Mudança de evento exige reunião com cinco times | Evento externo com dono, versionamento e depreciação; reduzir consumidores por evento |
| Usuário vê "sucesso" e depois a operação é desfeita sem explicação | Estado pendente até o desfecho; mensagem clara de reversão |
| "Consistência eventual" aceita sem prazo e ninguém mede | Requisito de latência de propagação e alarme |

## Exemplo agnóstico

```text
# Fronteira forte: uma transação local
Pedidos.confirmar(pedidoId):
  transação { verifica regras do pedido; grava estado = Confirmado; grava evento na saída }
  retorna { estado: "Confirmado", versao: 7 }       # resposta já traz o estado resultante

# Efeitos fora da fronteira: eventuais
Evento PedidoConfirmado -> Faturamento (janela aceita: 5 s no percentil 99)
                        -> Expedicao   (janela aceita: 1 min)

# Interface
tela do pedido:
  mostra estado = Confirmado, fatura = "em processamento"   # estado pendente explícito
  consulta fatura por versão >= 7 com espera crescente e limite
  ao chegar FaturaEmitida: mostra a fatura
  se chegar FaturaRecusada ou expirar prazo: mostra falha com motivo e ação de correção
  botão "confirmar" usa idDeduplicacao, repetições não duplicam o efeito
```

## Referências

**Livros**

- Cesar de la Torre e outros, *.NET Microservices: Architecture for Containerized .NET Applications* (livro eletrônico gratuito da editora), capítulo sobre eventos de domínio — https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/domain-events-design-implementation — embasa: transação única versus consistência eventual entre agregados, regra de uma transação por agregado, compensação em caso de falha.
- Gregor Hohpe, Bobby Woolf, *Enterprise Integration Patterns*, padrão Event Message — https://www.enterpriseintegrationpatterns.com/patterns/messaging/EventMessage.html (site de padrões do próprio livro) — embasa: evento como notificação cuja relevância é temporal, tratada logo pelo observador.
- Mark Richards, Neal Ford, *Fundamentals of Software Architecture*, capítulo sobre o estilo orientado a eventos (não aberto: citado por conhecimento consolidado) — embasa: consistência eventual e tratamento de erro como custos do estilo; confirmado pelo guia de arquitetura listado abaixo.

**Artigos/papers**

- Patrick Eugster, Pascal Felber, Rachid Guerraoui, Anne-Marie Kermarrec, *The Many Faces of Publish/Subscribe*, ACM Computing Surveys, 2003 — https://www.cs.princeton.edu/courses/archive/spr17/cos598D/PublishSubscribe03.pdf — embasa: desacoplamento em espaço, tempo e sincronização; definição de cada dimensão.

**Blogs**

- Oskar Dudycz, *Internal and external events, or how to design event-driven API* — https://event-driven.io/en/internal_external_events/ — embasa: acoplamento semântico e temporal ao expor eventos internos, risco de monólito distribuído, eventos como API.
- Derek Comartin, *Beware of Anti-Patterns in Event Driven Architecture* — https://codeopinion.com/beware-anti-patterns-in-event-driven-architecture/ — embasa: vazamento de estrutura interna em eventos como acoplamento de esquema, eventos como API pública, custo da ordem.
- Protean, *Eventual consistency in UIs* — https://docs.proteanhq.com/patterns/eventual-consistency-in-uis/ — embasa: estado pendente, atualização otimista, reconciliação, leitura das próprias escritas, consulta por versão e antipadrões de ignorar a lacuna (guia de um projeto específico; os padrões são práticas correntes, não norma).

**Sites/guias de referência**

- Microsoft Azure Architecture Center, *Event-driven architecture style* — https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/event-driven — embasa: consistência eventual como troca deliberada, janela de divergência, consumidores tolerantes a dado defasado, esquema e versionamento, exposição de informação em eventos.
