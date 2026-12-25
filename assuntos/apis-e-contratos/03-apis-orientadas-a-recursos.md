---
assunto: apis-e-contratos
topico: 03-apis-orientadas-a-recursos
resumo: "Como modelar recursos, endereços e a semântica dos métodos e códigos de status do protocolo HTTP, incluindo ações fora do CRUD, negociação de conteúdo e quando a hipermídia compensa."
quando_ler: "ao desenhar os recursos e rotas de uma API HTTP nova, ao escolher método ou código de status, ao modelar uma ação que não é criar/ler/atualizar/remover, ou ao decidir se a API terá links hipermídia"
relacionados: [apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/02-estilos-de-api-e-criterios-de-escolha, apis-e-contratos/11-contrato-de-escrita-e-concorrencia, apis-e-contratos/12-idempotency-keys, apis-e-contratos/13-operacoes-de-longa-duracao, apis-e-contratos/10-formato-de-erro, apis-e-contratos/09-paginacao, apis-e-contratos/08-filtragem-ordenacao-e-projecao, apis-e-contratos/16-versionamento-de-api]
---
# APIs orientadas a recursos e semântica do protocolo

## Conceitos

**Recurso.** Qualquer conceito do domínio que merece nome: um documento, um pedido, uma coleção, um serviço que varia no tempo, uma entidade física. Formalmente é um mapeamento, com semântica fixa, de um identificador para um conjunto de valores que muda ao longo do tempo. O que distingue um recurso de outro é a semântica do mapeamento, não o conteúdo atual. "A versão mais recente do contrato" e "o contrato assinado em 10/03" são recursos diferentes, mesmo que hoje tenham o mesmo conteúdo. Um recurso pode não ter valor ainda (aponta para o vazio) e continua sendo endereçável.

**Representação.** Sequência de bytes mais metadados (tipo de mídia, data de modificação) que captura o estado atual ou desejado de um recurso. O cliente nunca manipula o recurso, só representações dele. O mesmo recurso pode ter várias representações; a negociação de conteúdo escolhe entre elas.

**Identificador.** Endereço estável do recurso. Quem emite o identificador é responsável por manter sua semântica ao longo do tempo. O identificador nomeia o conceito, não a implementação (tabela, classe, serviço interno).

**Coleção.** Recurso cujo conteúdo é um conjunto de recursos de um mesmo tipo. É um recurso próprio, com endereço próprio, distinto dos itens que contém.

**Singleton.** Recurso do qual só existe uma instância dentro do seu pai (configuração de uma conta, perfil de um usuário). Não tem coleção, não precisa de listagem e não é criado nem removido pelo cliente de forma independente do pai.

**Interface uniforme.** Característica central do estilo: poucos verbos genéricos, com semântica conhecida por todo intermediário e cliente, aplicados a muitos recursos. Quatro componentes: identificação de recursos, manipulação por representações, mensagens autodescritivas e hipermídia como motor do estado da aplicação. O ganho é desacoplar cliente e servidor e permitir que intermediários (caches, proxies, gateways) ajam sem conhecer o domínio. O custo é eficiência: a informação trafega em forma padronizada, não otimizada para cada caso.

**Sem estado entre requisições.** Cada requisição carrega tudo que o servidor precisa para entendê-la. O estado da conversa fica no cliente; o estado dos recursos fica no servidor. Isso permite escalar horizontalmente e repetir ou rotear qualquer requisição para qualquer instância.

**Níveis de maturidade (modelo de Richardson).** Escala didática, não de conformidade:

| Nível | O que adiciona | Sinal |
|---|---|---|
| 0 | O protocolo é só transporte: um endpoint, um verbo, resposta de sucesso até para falha | Erro de negócio com status de sucesso |
| 1 | Recursos com endereços individuais | Vários endereços, ainda um só verbo |
| 2 | Verbos e códigos de status com o significado do protocolo | Leitura é segura e repetível; erro tem status de erro |
| 3 | Controles de hipermídia: respostas dizem o que se pode fazer a seguir | Links com relações nomeadas |

O nível 2 é o piso prático da indústria. A posição original do estilo é que só o nível 3 merece o nome REST.

**Propriedades dos métodos.**

- **Seguro:** o cliente não pede nem espera mudança de estado. Pode haver efeito colateral que o cliente não pediu (log, métrica).
- **Idempotente:** enviar a mesma requisição N vezes tem o mesmo efeito pretendido que enviar uma. A resposta pode diferir (a segunda remoção devolve "não encontrado").
- **Cacheável:** a resposta pode ser reaproveitada por intermediários sob regras explícitas (detalhes em [cache HTTP](../escalabilidade-e-performance/)).

| Método | Seguro | Idempotente | Significado |
|---|---|---|---|
| GET | sim | sim | Obter a representação atual do recurso. Corpo de requisição não tem significado definido |
| HEAD | sim | sim | Como GET, sem corpo na resposta |
| OPTIONS | sim | sim | Descobrir as comunicações possíveis para o alvo |
| PUT | não | sim | Criar ou substituir o estado do recurso pela representação enviada |
| DELETE | não | sim | Remover a associação entre o endereço e o recurso |
| POST | não | não | Pedir ao recurso alvo que processe a representação segundo a semântica dele |
| PATCH | não | não (a menos que o contrato garanta) | Aplicar alterações parciais descritas em um documento de patch |

## Regras

### Modelagem de recursos

1. **DEVE** modelar recursos a partir de conceitos do domínio e de seus relacionamentos, não de tabelas, classes ou serviços internos. Porque: expor o esquema de armazenamento acopla o contrato público à implementação e qualquer refatoração interna vira mudança incompatível.
2. **DEVE** nomear recursos e coleções com substantivos do vocabulário do domínio e manter a URL sem verbos. Porque: o verbo já está no método do protocolo; verbo na URL duplica a ação e leva ao nível 0 disfarçado.
3. **DEVE** usar um padrão único de plural, caixa e separador em todos os segmentos (por exemplo, coleções no plural e segmentos em minúsculas com hífen). Porque: consistência é o que permite ao cliente prever endereços e a ferramentas gerar código.
4. **DEVE** tratar a coleção como recurso próprio e o item como recurso filho identificado dentro dela (`/pedidos` e `/pedidos/{id}`). Porque: dá endereço estável para listar, criar e para operar sobre o item.
5. **DEVE** identificar cada instância com um identificador opaco e estável, nunca reaproveitado. Porque: o identificador vai para links, logs e integrações; mudá-lo quebra todos. Para escolha do formato do identificador, veja [tempo, dinheiro e identificadores](../tempo-dinheiro-e-identificadores/).
6. **DEVE** aninhar um recurso sob outro apenas quando ele não existe sem o pai, e nesse caso o endereço completo identifica o filho. Porque: aninhar recurso independente cria dois endereços para a mesma coisa e hierarquias rígidas.
7. **DEVERIA** limitar a profundidade a três níveis (coleção/item/coleção ou pouco além) e referenciar entidades independentes pelo identificador no corpo. Porque: endereços longos são frágeis, e cada nível extra obriga o cliente a conhecer toda a cadeia de pais.
8. **DEVERIA** dar a cada recurso um único pai canônico e manter o grafo de pais e filhos sem ciclos. Porque: ciclos tornam impossível definir endereço, ciclo de vida de remoção e permissões herdadas.
9. **DEVERIA** modelar o recurso no grau de granularidade dos casos de uso do cliente, agregando dados que sempre são usados juntos. Porque: muitos recursos pequenos geram APIs "tagarelas", com várias idas e voltas por tela; e recursos que espelham tabelas forçam junções no cliente.
10. **DEVERIA** manter pequeno o número de tipos de recurso (da ordem de 4 a 8 por API coesa) e oferecer só os recursos úteis para os casos de uso reais. Porque: cada recurso é superfície a documentar, testar, versionar e manter.
11. **DEVE** garantir que toda coleção possa ser listada e todo recurso possa ser lido por GET, exceto onde o conceito proíbe (singleton não lista). Porque: o cliente precisa verificar o estado depois de qualquer mutação.
12. **DEVE** usar o mesmo esquema de representação do recurso em leitura, criação e atualização, salvo campos somente de saída. Porque: esquemas diferentes por operação impedem o ciclo ler, editar e devolver.
13. **DEVERIA** oferecer consistência forte nas operações de gerenciamento: após criação bem-sucedida, a leitura devolve o recurso; após atualização, devolve os valores finais; após remoção, devolve "não encontrado" (ou estado de removido se a remoção for lógica). Porque: o cliente usa o término da chamada como sinal para começar a operação dependente. Quando isso não puder valer, o contrato DEVE declarar a janela de consistência eventual.
14. **DEVE** manter o servidor sem estado de sessão entre requisições; o que persiste é o estado dos recursos. Porque: a requisição precisa ser repetível e roteável para qualquer instância.

### Semântica dos métodos

15. **DEVE** usar GET (e HEAD) apenas para leitura, sem mudança de estado pedida pelo cliente. Porque: caches, rastreadores, pré-carregamento e retentativas automáticas assumem que GET é seguro; um GET que apaga algo é apagado por um robô.
16. **DEVE** usar PUT somente quando o cliente envia a representação completa e conhece o endereço final, e garantir que repetir o PUT idêntico produza o mesmo estado. Porque: a idempotência é o que autoriza retentativa automática depois de falha de conexão.
17. **DEVE** usar POST na coleção para criar quando o servidor atribui o identificador, e responder 201 com o cabeçalho de localização do novo recurso. Porque: PUT exige que o cliente escolha o endereço; quem escolhe o endereço deve ser quem o controla.
18. **DEVE** tratar POST como não idempotente e não retentar automaticamente sem mecanismo de deduplicação; quando a retentativa for necessária, adotar [idempotency keys](./12-idempotency-keys.md). Porque: o protocolo proíbe cliente e proxy de repetir automaticamente requisição não idempotente, e repetir uma criação duplica o recurso.
19. **DEVE** fazer DELETE idempotente: remover o que já foi removido não pode ter efeito adicional. Porque: o cliente que perdeu a resposta precisa poder repetir sem medo; o status da segunda chamada pode ser "não encontrado", e o contrato deve dizer se isso é tratado como sucesso.
20. **DEVE** definir PATCH com formato de documento de patch explícito e um tipo de mídia próprio, e documentar se é idempotente. Porque: o método só diz "aplique alterações parciais"; sem formato declarado cada cliente inventa o seu. Os detalhes de atualização parcial e concorrência estão em [contrato de escrita e concorrência](./11-contrato-de-escrita-e-concorrencia.md).
21. **DEVE** responder 405 com a lista de métodos aceitos para o recurso quando o método não for suportado, e 501 quando o servidor não reconhece o método. Porque: é como o cliente descobre o que pode fazer sem ler documentação.
22. **EVITAR** enviar corpo em GET e DELETE. Porque: o protocolo não define significado para ele, e intermediários podem descartá-lo.
23. **EVITAR** usar POST como túnel para tudo (um endpoint, uma ação no corpo). Porque: perde segurança, idempotência e cache por método, e leva a API ao nível 0.
24. **DEVERIA** usar o método QUERY quando os critérios da consulta não cabem na URL ou são sensíveis, e cliente, servidor e intermediários do caminho o suportam; senão, aceitar POST e documentar que a operação é de leitura. Porque: QUERY leva corpo e é seguro, idempotente e cacheável, então intermediários podem repetir; POST não diz nada disso. O método é de 2026: verificar o suporte em proxies, gateways e bibliotecas caso a caso. Filtros em [filtragem, ordenação e projeção](./08-filtragem-ordenacao-e-projecao.md).

### Códigos de status

25. **DEVE** usar a classe correta: 2xx sucesso, 3xx redireção, 4xx erro causado pelo cliente (repetir sem mudar não ajuda), 5xx erro do servidor (repetir pode ajudar). Porque: clientes genéricos, bibliotecas e monitores decidem retentativa e alarme só pela classe.
26. **DEVERIA** usar 5xx apenas para falha do servidor e nunca para entrada inválida do cliente. Porque: monitores e retentativas tratam 5xx como defeito a corrigir ou repetir.
27. **DEVE** nunca devolver 2xx com falha no corpo, salvo resposta de vários resultados declarada no contrato, como lote parcial com 207 e resultado por item ([11](./11-contrato-de-escrita-e-concorrencia.md)). Porque: quebra todo tratamento genérico de erro, de métricas e de retentativa.
28. **DEVE** usar o código mais específico entre os oficiais e restringir-se ao subconjunto comum que o cliente distingue de fato. Porque: códigos raros exigem lógica específica no cliente que ninguém escreve; o detalhe fino vai no corpo de erro ([formato de erro](./10-formato-de-erro.md)).
29. **DEVE** associar sucesso a método assim:

| Situação | Status |
|---|---|
| Leitura, atualização ou remoção concluída com corpo | 200 |
| Recurso criado | 201 com localização do novo recurso, e de preferência representação no corpo |
| Aceito para processamento posterior, ainda não concluído | 202 com endereço de acompanhamento ([operações de longa duração](./13-operacoes-de-longa-duracao.md)) |
| Concluído sem corpo a devolver | 204 |
| Resultado do trabalho assíncrono está em outro recurso | 303 apontando para ele |

30. **DEVE** diferenciar os erros do cliente que realmente mudam a ação dele:

| Status | Use quando | O cliente deve |
|---|---|---|
| 400 | Requisição malformada ou ilegível (sintaxe, parâmetro inválido) | Corrigir e reenviar |
| 401 | Credenciais ausentes ou inválidas; DEVE vir com o desafio de autenticação | Autenticar-se (veja [identidade e acesso](../identidade-e-acesso/)) |
| 403 | Identificado, mas sem permissão | Não repetir com as mesmas credenciais |
| 404 | Recurso inexistente, ou existência não pode ser revelada | Conferir o endereço |
| 405 | Método não suportado neste recurso; DEVE listar os permitidos | Usar um método permitido |
| 406 | Nenhuma representação atende ao pedido de negociação | Mudar o que aceita |
| 409 | Conflito com o estado atual do recurso (duplicidade, transição inválida) | Resolver o conflito e tentar de novo |
| 410 | Removido de forma intencional e definitiva | Parar de usar |
| 412 | Pré-condição da requisição falsa (controle de versão otimista) | Reler e refazer |
| 415 | Formato do corpo não suportado | Mudar o tipo de conteúdo |
| 422 | Sintaxe e tipo corretos, mas a regra de negócio ou a validação semântica rejeita | Corrigir os dados |
| 429 | Limite de uso excedido ([rate limiting](./18-contrato-de-rate-limiting-e-quotas.md)) | Esperar |

31. **DEVE** documentar, no contrato, qual dos 400 ou 422 a API usa para erro de validação e usar sempre o mesmo. Porque: a escolha entre os dois é convenção; o que importa é a consistência.
32. **DEVE** dar a quem não tem direito a mesma resposta, com o mesmo corpo, exista ou não o recurso: 403 nos dois casos quando o direito é decidido sem consultar o recurso (sobre a coleção ou o pai); 404 nos dois casos quando depende do próprio recurso (dono, inquilino). Porque: responder 403 para o que existe e 404 para o que não existe revela a existência; o protocolo permite o 404 como ocultamento.
33. **DEVE** em 301/308 (permanente) e 302/307 (temporária) usar 307 e 308 quando o método e o corpo precisam ser preservados. Porque: 301 e 302 permitem que clientes troquem POST por GET.
34. **DEVERIA** evitar redireções em API de máquina para máquina, salvo o 303 de fim de operação assíncrona e migração de endereço. Porque: cada salto custa uma ida e volta e clientes diferem em segui-las com credenciais.

### Ações que não são CRUD

35. **DEVE** tentar primeiro os padrões, nesta ordem, antes de criar método customizado:
    1. transformar a ação em campo do recurso (ativar vira um estado atualizado por PATCH ou PUT);
    2. transformar a ação em recurso (um bloqueio, um cancelamento, uma aprovação, um pagamento se tornam substantivos que se criam, se leem e se removem);
    3. transformar a ação em sub-recurso ou singleton (marcar com estrela vira `PUT .../estrela`);
    4. só então usar método customizado.
    Porque: cada passo mantém a interface uniforme, preserva idempotência e deixa a ação consultável e auditável como estado.
36. **DEVE** usar método customizado apenas para funcionalidade que realmente não cabe nos métodos padrão (importar/exportar, transação, análise, operações imperativas como mover ou renomear). Porque: método customizado não é reconhecido por intermediários, não aproveita ferramentas genéricas e cada um precisa de documentação própria.
37. **DEVE** em método customizado: nomear com verbo mais substantivo, sem os verbos padrão, sem preposições; usar POST para o que tem efeito colateral e GET só para leitura; separar o verbo do recurso por um delimitador distinto de segmento (por exemplo, `/pedidos/{id}:cancelar`). Porque: o delimitador impede colisão com identificadores de filhos e mantém o recurso alvo claro.
38. **DEVE** preferir recurso de ação (substantivo da transição, criado por POST na coleção ou por PUT em endereço determinístico) quando a ação tem resultado que precisa de histórico, estado, consulta posterior ou repetição segura. Porque: o recurso de ação carrega identificador, estado e auditoria; o método customizado, não.
39. **DEVE** modelar transições de estado (aprovar, enviar, cancelar) como mudança de estado do recurso, com regras de transição válidas rejeitadas por 409 e documentadas, não como campo livre alterável por qualquer cliente. Porque: o servidor é dono da máquina de estados; o cliente só pede a transição.
40. **EVITAR** o endpoint genérico de "executar" com nome da ação no corpo. Porque: é um túnel: o contrato não diz nada sobre efeitos e segurança de cada ação.
41. **EVITAR** modelar remoção lógica ou restauração como verbos novos quando um campo de estado resolve. Porque: o estado "removido" mantém a leitura consistente (remover, depois ler, retorna o estado).

### Negociação de conteúdo

42. **DEVERIA** definir um único formato padrão de representação e aceitar negociação (formato, idioma, compressão) por cabeçalhos de pedido, devolvendo os cabeçalhos de variação correspondentes. Porque: permite evoluir formatos sem mudar o endereço do recurso.
43. **DEVE** responder 406 quando não puder atender ao formato pedido e 415 quando não aceitar o formato do corpo enviado. Porque: o cliente distingue erro no que envia de erro no que pede.
44. **DEVE** declarar o tipo de mídia em toda resposta com corpo e usar tipos padronizados. Porque: mensagens autodescritivas são o que permite a intermediários e ferramentas processar sem convenção externa.
45. **EVITAR** selecionar a representação por parâmetro de URL quando a negociação por cabeçalho serve (exceto onde o cliente não controla cabeçalhos). Porque: parâmetro cria endereços distintos para o mesmo recurso e quebra cache. Estratégias de versão em [versionamento](./16-versionamento-de-api.md).

### Hipermídia

46. **DEVERIA** incluir em toda representação o endereço do próprio recurso (`self`) e, em coleções, os links de navegação (próxima, anterior), com endereços absolutos. Porque: custa pouco, evita que o cliente monte URL e é o formato mínimo de hipermídia que todo cliente aproveita. Veja [paginação](./09-paginacao.md).
47. **DEVE** quando adotar links de estado, usar nomes de relação padronizados ou identificadores de relação fixos, e dizer no contrato o método de cada relação. Porque: um link não informa o método; sem a relação documentada o cliente não sabe usá-lo.
48. **DEVERIA** usar links que exponham ações disponíveis conforme o estado atual do recurso (pedido pago mostra "cancelar", pedido enviado não) quando a máquina de estados é complexa e varia por perfil. Porque: o cliente deixa de duplicar regras de habilitação de botões.
49. **DEVE** quando a API for declarada REST no sentido original, manter o ponto de entrada único e conduzir toda transição por links e formulários da resposta, sem endereços fixos conhecidos fora de banda. Porque: sem isso o termo é só rótulo. Se esse custo não é aceitável, **EVITAR** usar o rótulo e documentar a API como HTTP orientada a recursos de nível 2.
50. **EVITAR** hipermídia por enfeite: links que o cliente nunca segue, formatos proprietários sem especificação ou links sem relação documentada. Porque: custo de bytes e de manutenção sem ganho de desacoplamento.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O conceito existe no domínio e tem identidade própria | Recurso com endereço e coleção | Campo de outro recurso |
| A entidade só existe dentro de outra | Aninhe sob o pai | Recurso de topo com referência por identificador |
| Há 1 instância por pai (configuração, perfil) | Singleton sem coleção, lido por GET e alterado por PUT ou PATCH | Coleção |
| O cliente escolhe o identificador e o pedido é a representação completa | PUT no endereço final | POST na coleção; o servidor atribui |
| Criar recurso e o cliente pode repetir por falha de rede | POST com chave de idempotência | PUT com identificador determinístico fornecido pelo cliente |
| Alterar poucos campos | PATCH com formato declarado | PUT com a representação completa |
| Ação é mudança de estado simples | Campo de estado atualizado por PUT/PATCH | Próxima linha |
| Ação tem histórico, resultado ou precisa ser repetida com segurança | Recurso de ação (substantivo da transição) | Próxima linha |
| Ação é imperativa, sem resultado persistente e sem equivalente padrão | Método customizado com POST e delimitador de verbo | Rever o modelo: talvez falte um recurso |
| Operação não conclui dentro do tempo da requisição | 202 e recurso de acompanhamento | Resposta síncrona com 200/201 |
| Estado inválido para a transição pedida | 409 | 422 se for validação de dado |
| Corpo ilegível ou parâmetro malformado | 400 | 422 se legível e semanticamente inválido |
| Revelar existência é vazamento | Mesma resposta exista ou não o recurso (regra 32): 404 se o direito depende dele, 403 se é decidido antes de consultá-lo | 403 com o motivo |
| Clientes são terceiros e longevos, e o fluxo varia por estado e perfil | Considerar links de ações (nível 3 parcial) | Nível 2 com `self` e links de paginação |
| Clientes são conhecidos e atualizáveis em conjunto | Nível 2 com documentação formal | Nível 3 só onde a navegação por estado compensa |

> Nota (posição minoritária): a posição original do estilo (Fielding) é que uma API que não é guiada por hipermídia não é REST e que endereços fixos, estrutura de recursos e tipos de recurso conhecidos pelo cliente violam a restrição. Guias de grande uso na indústria adotam o nível 2 como obrigatório e o nível 3 como opcional, porque a integração costuma ser escrita contra a documentação, não descobrindo links em tempo de execução. Esta base adota a posição dominante (nível 2 obrigatório, links como investimento seletivo) e recomenda não chamar de REST o que não é guiado por hipermídia.

> Nota (posição minoritária): alguns guias aceitam endpoints fora do modelo de recursos (como uma busca) documentados explicitamente em vez de forçar um recurso artificial; a posição dominante, adotada aqui, é tentar campo, recurso ou sub-recurso antes e usar método customizado apenas quando nada disso expressa a ação.

> Nota (posição minoritária): alguns guias usam 400 para toda falha de validação; outros reservam 422 para validação semântica. As duas são defensáveis; vale a que o contrato declara e aplica sem exceção.

## Checklist

**Ao planejar**

- [ ] Listei os conceitos do domínio e seus relacionamentos antes de olhar o esquema de armazenamento.
- [ ] Cada recurso tem identificador opaco e estável e um único pai canônico.
- [ ] Decidi coleção, item, singleton e aninhamento só quando a existência depende do pai.
- [ ] Cada ação fora do CRUD passou pela ordem: campo, recurso de ação, sub-recurso/singleton, método customizado.
- [ ] Mapeei cada operação a um método com propriedades conhecidas (seguro, idempotente) e documentei a idempotência de POST e PATCH.
- [ ] Defini a tabela de status por operação, incluindo os de erro, e a regra única para 400 versus 422.
- [ ] Decidi o nível de maturidade pretendido (2, ou 3 com escopo declarado) e se a API usará o rótulo REST.
- [ ] Defini o formato padrão, a negociação e os tipos de mídia, inclusive o do patch.
- [ ] Defini a estratégia de consistência das operações de gerenciamento e declarei exceções eventuais.

**Ao revisar**

- [ ] Nenhuma URL contém verbo (exceto método customizado com delimitador, documentado).
- [ ] Nenhum GET altera estado; nenhum corpo em GET ou DELETE.
- [ ] Nenhuma falha devolve 2xx.
- [ ] Criação devolve 201 com localização; operação adiada devolve 202 com acompanhamento.
- [ ] 405 lista os métodos permitidos; 401 traz o desafio de autenticação.
- [ ] Repetir PUT e DELETE idênticos não muda o resultado.
- [ ] Leitura, criação e atualização compartilham o mesmo esquema do recurso.
- [ ] Profundidade de aninhamento até três níveis e sem ciclos.
- [ ] Nenhum recurso espelha tabela só por existir a tabela.
- [ ] Links, quando existem, têm relação documentada e endereço absoluto.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Um único endpoint recebe tudo por POST e o corpo diz a operação | Separar em recursos e usar o método com a semântica correta |
| Todas as respostas são 200 e o erro está no corpo | Usar o status que representa o resultado |
| URLs com verbos (`/criarPedido`, `/buscarCliente`) | Substantivos, método do protocolo; ação como recurso ou delimitador |
| GET que cancela, aprova ou dispara processamento | POST (ou recurso de ação); GET apenas leitura |
| Uma coleção por tabela, com chaves estrangeiras expostas | Recursos do domínio e referências por identificador |
| Cliente precisa de cinco chamadas para montar uma tela | Recurso agregado ou representação com relacionados embutidos sob pedido |
| Aninhamento de quatro ou mais níveis para sempre alcançar um filho | Promover o filho a recurso de topo e referenciar o pai |
| PUT parcial que ignora campos ausentes | PATCH para parcial, PUT para substituição total |
| POST de criação repetido pelo cliente duplica o recurso | Chave de idempotência ou identificador determinístico |
| Mesmo erro de validação ora 400 ora 422 | Uma regra, documentada |
| 403 para o que existe e 404 para o que não existe | A mesma resposta nos dois casos (regra 32) |
| Status 500 para entrada inválida do cliente | 4xx específico |
| Estado do recurso editável como texto livre e transições sem validação | Máquina de estados no servidor, 409 para transição inválida |
| Chamar de REST uma API sem hipermídia e com endereços fixos | Descrever como HTTP orientada a recursos, ou adotar hipermídia de fato |
| Links no corpo sem relação documentada nem método | Documentar a relação ou removê-los |
| Remoção devolve 404 na segunda tentativa e o cliente trata como falha | Declarar no contrato que 404 após remoção bem-sucedida é aceitável |

## Exemplo agnóstico

Domínio: pedidos de venda de uma loja. Esquema neutro, endereços relativos à raiz da API.

```
Recursos
  /clientes                       coleção
  /clientes/{cliente}             item
  /clientes/{cliente}/preferencias  singleton (1 por cliente)
  /pedidos                        coleção
  /pedidos/{pedido}               item
  /pedidos/{pedido}/itens         coleção filha (só existe dentro do pedido)
  /pedidos/{pedido}/itens/{item}
  /pedidos/{pedido}/pagamentos    coleção de recurso de ação
  /pedidos/{pedido}/cancelamento  sub-recurso/singleton (PUT cria, GET consulta)
  /exportacoes-de-pedidos         recurso de ação com resultado assíncrono

Operações
  criar pedido (servidor atribui o id, com chave de idempotência)
    POST /pedidos
    cabeçalho de chave de idempotência: 7c1e...
    { "cliente": "clientes/42", "itens": [ { "produto": "produtos/9", "quantidade": 2 } ] }

    201 Created
    Location: /pedidos/1001
    { "id": "1001", "estado": "aberto", "total": {"valor": "59.80", "moeda": "BRL"},
      "links": { "self": "/pedidos/1001", "pagamentos": "/pedidos/1001/pagamentos" } }

  ler: GET /pedidos/1001 -> 200 | 404
  substituir preferências (singleton): PUT /clientes/42/preferencias -> 200
  alterar um campo: PATCH /pedidos/1001 com documento de patch -> 200 | 409 | 415 | 422

  pagar (ação com histórico: recurso de ação)
    POST /pedidos/1001/pagamentos { "meio": "cartao", "valor": "59.80" }
    201 Created, Location: /pedidos/1001/pagamentos/1
    409 Conflict se o pedido não está em estado "aberto"

  cancelar (transição de estado, idempotente)
    PUT /pedidos/1001/cancelamento { "motivo": "desistência" }
    200 (já existia, mesmo efeito) | 201 (criado agora) | 409 se já enviado

  exportar (longa duração)
    POST /exportacoes-de-pedidos { "periodo": "2026-01" }
    202 Accepted, Location: /exportacoes-de-pedidos/55
    GET /exportacoes-de-pedidos/55 -> 200 { "estado": "em-andamento" }
    ao concluir: 303 See Other, Location: /arquivos/990

  método customizado (último recurso; efeito sem equivalente padrão)
    POST /pedidos/1001:reabrir
    200 | 409

Erros comuns
  corpo ilegível                      400
  campo quantidade = -1               422 (ou 400, conforme a regra do contrato)
  DELETE /pedidos/9999 (inexistente)  404
  PUT em recurso que não aceita       405 com a lista de métodos permitidos
  pedido de formato indisponível      406
  corpo em formato não suportado      415
```

Raciocínio do exemplo: "pagar" tem estado, histórico e consulta, então é recurso de ação; "cancelar" é uma transição única e idempotente, então vira sub-recurso; "exportar" é demorado, então devolve 202 e um recurso de acompanhamento; "reabrir" não tem resultado persistente próprio e só aparece como método customizado depois de esgotar campo e recurso.

## Referências

**Livros**

- JJ Geewax, *API Design Patterns*, Manning, 2021 (fundamentos de layout e nomes de recursos, métodos padrão, métodos customizados, mover, listar, remoção lógica) — https://www.manning.com/books/api-design-patterns — embasa: padrões de recursos, métodos padrão e customizados, remoção lógica. Aberto apenas o resumo oficial da editora; o texto do livro não foi lido, e as regras de método customizado estão confirmadas pelo guia AIP abaixo.
- Leonard Richardson, Mike Amundsen e Sam Ruby, *RESTful Web APIs*, O'Reilly, 2013 (capítulos sobre hipermídia e semântica de perfil) — (não aberto: citado por conhecimento consolidado; capítulos sobre hipermídia e sobre o desenho de recursos) — embasa: hipermídia como controle de transições e nomeação de relações; confirmado por Fielding e pelo artigo de Fowler abaixo.
- Subbu Allamaraju, *RESTful Web Services Cookbook*, O'Reilly, 2010 (capítulos sobre códigos de status, recursos e representações) — (não aberto: citado por conhecimento consolidado; receitas sobre uso de status e recursos de ação) — embasa: uso de recursos de ação para operações fora do CRUD; confirmado pelo guia de recursos da Zalando e pelo AIP-136.

**Artigos/papers**

- Roy Fielding, *Architectural Styles and the Design of Network-based Software Architectures*, tese de doutorado, cap. 5 — https://roy.gbiv.com/pubs/dissertation/rest_arch_style.htm — embasa: definição de recurso, identificador e representação; restrições cliente-servidor, sem estado, cache, interface uniforme (quatro componentes), camadas, código sob demanda.
- IETF, *RFC 9110, HTTP Semantics* — https://www.rfc-editor.org/rfc/rfc9110.html — embasa: métodos seguros e idempotentes, regra de retentativa, semântica de GET/HEAD/POST/PUT/DELETE/OPTIONS, definição das classes e códigos de status (201, 202, 204, 301, 303, 307, 308, 400, 401, 403, 404, 405, 406, 409, 410, 412, 415, 422, 5xx).

**Blogs**

- Martin Fowler, *Richardson Maturity Model* — https://martinfowler.com/articles/richardsonMaturityModel.html — embasa: níveis 0 a 3, o que cada um acrescenta, hipermídia e benefício de desacoplar endereços.
- Roy Fielding, *REST APIs must be hypertext-driven* — https://roy.gbiv.com/untangled/2008/rest-apis-must-be-hypertext-driven — embasa: as regras de hipermídia, entrada por um único endereço, efeito de endereços fixos e a posição minoritária sobre o rótulo REST.
- Vinay Sahni, *Best Practices for Designing a Pragmatic RESTful API* — https://www.vinaysahni.com/best-practices-for-a-pragmatic-restful-api — embasa: ações como campo ou sub-recurso, aninhamento, distinção 400 versus 422 e a crítica pragmática à hipermídia.

**Sites/guias de referência**

- Google, AIP-121 *Resource-oriented design* — https://google.aip.dev/121 — embasa: recursos e coleções, métodos padrão, singleton, consistência forte, sem estado, grafo de pais sem ciclos, não espelhar o banco.
- IETF, *RFC 10008, The HTTP QUERY Method* (junho de 2026) — https://www.rfc-editor.org/rfc/rfc10008.html — embasa: método com corpo, seguro, idempotente e com resposta cacheável, chave de cache que inclui o conteúdo.
- Google, AIP-136 *Custom methods* — https://google.aip.dev/136 — embasa: quando usar método customizado, nomes, verbo com delimitador, POST versus GET, métodos sobre recurso e sobre coleção.
- Microsoft, *Web API design best practices* — https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design — embasa: substantivos e plurais, limite de aninhamento, APIs tagarelas, não espelhar o banco, status por método, 202 com acompanhamento e 303, PATCH e formatos de patch, HATEOAS.
- Zalando, *RESTful API Guidelines* — https://opensource.zalando.com/restful-api-guidelines/ — embasa: nomes de recursos e sub-recursos, até três níveis, número de tipos de recurso, ações como recursos, subconjunto de status, negociação de conteúdo, nível 2 obrigatório e nível 3 opcional.
