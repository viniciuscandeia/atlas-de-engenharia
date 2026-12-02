---
assunto: ia-como-componente
topico: uso-de-ferramentas-por-modelos
resumo: "Como declarar, validar, executar e devolver resultados de ferramentas que um modelo solicita, projetando cada ferramenta para o modelo como consumidor."
quando_ler: "ao expor funções do sistema a um modelo, ao desenhar o catálogo de ferramentas de um agente ou ao depurar chamadas de ferramenta incorretas"
relacionados: [ia-como-componente/04-saidas-estruturadas-e-validacao-de-respostas, ia-como-componente/05-engenharia-de-prompts-e-de-contexto, ia-como-componente/14-arquiteturas-de-agentes, ia-como-componente/17-supervisao-humana-e-controle-de-autonomia, ia-como-componente/18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos, ia-como-componente/02-nao-determinismo-e-modos-de-falha-de-modelos, apis-e-contratos]
---
# Uso de ferramentas por modelos

## Conceitos

**Ferramenta** é uma função do sistema que o modelo pode pedir para ser executada. O modelo nunca executa nada: ele emite um texto estruturado (nome da ferramenta + argumentos) e o código hospedeiro decide se, como e com que permissões executa. O resultado volta ao modelo como nova mensagem na conversa. Todo "agente que usa ferramentas" é esse ciclo repetido.

**Ciclo básico**

1. O hospedeiro envia ao modelo a conversa e o **catálogo**: para cada ferramenta, nome, descrição em linguagem natural e esquema de parâmetros.
2. O modelo responde com texto, ou com uma ou mais **solicitações de ferramenta**, cada uma com identificador de chamada, nome e argumentos.
3. O hospedeiro valida os argumentos, aplica políticas, executa e coleta o resultado.
4. O hospedeiro devolve cada resultado associado ao identificador da chamada. O modelo continua: nova solicitação ou resposta final.

**Categorias de ferramenta** (por efeito):

- *Leitura/percepção*: recuperam conhecimento (busca, consulta a dados). Sem efeito colateral.
- *Extensão de capacidade*: calculadora, interpretador de código, tradutor. Determinísticas e sem efeito externo.
- *Escrita/ação*: enviar mensagem, alterar registro, mover dinheiro. Têm efeito colateral e risco; exigem as garantias da seção de idempotência.

**O modelo é o consumidor.** O contrato de uma ferramenta é lido por um leitor probabilístico, sem acesso ao código, que só enxerga nome, descrição, esquema e as respostas anteriores. Isso muda o projeto: nomes e textos são parte da interface tão quanto a assinatura; respostas são formatadas para raciocínio, não para outro programa; erros são instrução para a próxima tentativa. Um bom teste: uma pessoa que só visse o que o modelo vê conseguiria usar a ferramenta sem erro?

**O esquema não garante valores corretos.** Mecanismos de geração restrita (modo estrito) podem garantir que a chamada tenha forma válida e nome existente, mas não que os valores sejam corretos, autorizados ou seguros. Os argumentos são **entrada não confiável**, equivalente a entrada de usuário (ver [prompt injection](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md)).

**Execução paralela.** O modelo pode emitir várias solicitações no mesmo turno quando elas são independentes. O hospedeiro deve estar pronto para recebê-las, executá-las (em paralelo, se seguro) e devolver todos os resultados, cada um ligado ao seu identificador.

**Protocolos padronizados.** Um protocolo aberto de ferramentas e contexto separa quem hospeda o modelo (cliente) de quem implementa as ferramentas (servidor): o cliente descobre ferramentas por listagem paginada, o modelo seleciona, o cliente chama, o servidor devolve conteúdo (texto, imagem, áudio, link ou recurso embutido) e opcionalmente dados estruturados com esquema de saída. O servidor pode notificar mudança na lista. Há dois canais de erro: erro de protocolo (ferramenta inexistente, argumentos inválidos) e erro de execução (falha da API, regra de negócio), este último devolvido no resultado com indicador de erro para que o modelo o veja. Ganho: uma ferramenta implementada uma vez serve vários clientes. Custo: superfície de confiança maior (descrições e anotações de servidores terceiros são não confiáveis).

**Fronteira com outros tópicos.** O laço de controle, planejamento e parada do agente está em [arquiteturas de agentes](./14-arquiteturas-de-agentes.md). Permissões e aprovação humana estão em [supervisão humana](./17-supervisao-humana-e-controle-de-autonomia.md). Saída estruturada sem execução está em [saídas estruturadas](./04-saidas-estruturadas-e-validacao-de-respostas.md). Chaves de idempotência de requisições e desenho de APIs estão em [apis-e-contratos](../apis-e-contratos/).

## Regras

### Catálogo, nomes e descrições

1. **DEVE** dar a cada ferramenta um propósito distinto e uma fronteira clara em relação às vizinhas. Porque: ferramentas sobrepostas confundem a seleção e levam a estratégias ineficientes.
2. **DEVE** escrever a descrição como onboarding de um colega novo: o que faz, quando usar, quando não usar, o que cada parâmetro significa, formatos esperados, limitações e o que a ferramenta não retorna. Porque: a descrição é o fator de maior peso no desempenho de uso; ajustes pequenos geram ganhos grandes.
3. **DEVE** usar nomes de parâmetros inequívocos (`id_usuario`, não `usuario`) e nomes de ferramenta com verbo + recurso, com prefixo de serviço/recurso quando o catálogo cresce. Porque: o prefixo desambigua a seleção; prefixo versus sufixo varia por modelo, então meça.
4. **DEVE** restringir parâmetros com tipos, enumerações, limites e padrões em vez de texto livre quando o domínio é finito. Porque: transforma erro possível em erro impossível.
5. **DEVE** projetar a ferramenta para o fluxo de trabalho, não espelhar endpoints um a um. Porque: um modelo gasta contexto e passos para compor chamadas de baixo nível; uma ferramenta que agrega (ex.: "verificar disponibilidade e agendar") reduz erros e custo.
6. **DEVERIA** preferir ferramenta de busca que devolve só o relevante a ferramenta de listagem que despeja tudo. Porque: o contexto é limitado e resultados irrelevantes degradam o raciocínio.
7. **DEVERIA** aplicar mistake-proofing (poka-yoke) nos argumentos: exigir caminhos absolutos, identificadores canônicos, unidades explícitas, em vez de aceitar várias formas. Porque: removeu uma classe inteira de erro em casos reais sem mudar o modelo.
8. **DEVERIA** incluir exemplos de entrada válida (inclusive com opcionais omitidos) para ferramentas com objetos aninhados ou formatos delicados, validando cada exemplo contra o esquema. Porque: mostra padrões que a descrição não comunica bem; custa tokens, então use onde há ambiguidade.
9. **DEVERIA** preferir formatos de argumento que o modelo escreve com facilidade: texto próximo ao que existe na internet, sem contagem de linhas, sem escape pesado (código dentro de JSON), com espaço para raciocinar antes de se comprometer. Porque: formatos que exigem prever contadores ou escapar texto geram erros mecânicos.
10. **EVITAR** pedir ao modelo valores que o código já conhece (identificador de sessão, usuário autenticado, data atual). Porque: cada valor pedido é um valor que pode ser errado ou forjado; o hospedeiro deve injetar.
11. **EVITAR** parâmetro que solicite "raciocínio passo a passo" do modelo; peça justificativa curta ou evidência. Porque: alguns provedores tratam extração de raciocínio como violação e o campo vira ruído.

### Tamanho do catálogo

12. **DEVE** manter pequeno o conjunto de ferramentas disponíveis por turno e medir a acurácia de seleção com diferentes tamanhos. Porque: mais ferramentas elevam a confusão e consomem contexto com descrições; guias de provedor apontam algo como menos de ~20 ferramentas por turno como referência prática, não limite rígido.
13. **DEVERIA** carregar ferramentas sob demanda quando o catálogo for grande: busca de ferramentas (o modelo ou um módulo recupera as relevantes por descrição, como no benchmark de APIs com 53 interfaces), roteamento por intenção para subconjuntos, ou ferramentas consolidadas com parâmetro de ação. Porque: o custo de contexto e a ambiguidade crescem com o catálogo.
14. **DEVERIA** consolidar operações estreitamente relacionadas em uma ferramenta com parâmetro de ação apenas quando as operações compartilham contexto e schema; separar quando os esquemas divergem. Porque: consolidar reduz ambiguidade, mas um parâmetro de ação com esquemas incompatíveis vira antipadrão de "ferramenta faz-tudo".
15. **DEVERIA** monitorar a distribuição de chamadas por ferramenta, as mais mal usadas e as nunca usadas, e substituir ferramentas que o modelo não aprende a usar com confiabilidade. Porque: não há método infalível para dimensionar; a medição guia.

### Validação e execução segura de argumentos

16. **DEVE** validar todo argumento no hospedeiro contra o esquema antes de executar, mesmo com modo estrito de geração. Porque: forma válida não implica valor válido, e provedores diferentes têm garantias diferentes.
17. **DEVE** tratar argumentos como entrada hostil: parametrizar consultas, normalizar e restringir caminhos a uma raiz, limitar comandos a listas permitidas, nunca montar texto executável por concatenação. Porque: o modelo pode ser induzido (por conteúdo externo ou usuário) a emitir argumentos maliciosos.
18. **DEVE** verificar autorização com a identidade do usuário final, no código da ferramenta, não na descrição ou no prompt. Porque: texto não é controle de acesso; o modelo pode ser persuadido a ignorá-lo. Detalhes de aprovação em [supervisão humana](./17-supervisao-humana-e-controle-de-autonomia.md).
19. **DEVE** rejeitar ferramenta inexistente, parâmetro desconhecido ou valor fora do domínio com erro explicativo, sem tentar "adivinhar" a intenção em silêncio. Porque: correção silenciosa esconde falhas de projeto e pode executar a ação errada.
20. **DEVERIA** impor limites operacionais: tempo máximo por chamada, número máximo de chamadas por turno e por tarefa, limite de taxa, tamanho máximo de argumentos. Porque: um laço defeituoso do modelo vira abuso de recurso sem esses tetos.
21. **DEVERIA** registrar em log de auditoria cada chamada (identificador, ferramenta, argumentos, usuário, resultado, duração), com mascaramento de dados sensíveis. Porque: sem registro, não há depuração nem prova do que o agente fez.
22. **DEVERIA** pedir ao modelo, quando a ação for cara ou irreversível, que declare os valores dos parâmetros e a evidência e exibir isso para validação antes da execução. Porque: inspecionar parâmetros é a defesa dominante contra valores plausíveis e errados.

### Chamadas paralelas

23. **DEVE** tratar o caso de múltiplas solicitações por turno e devolver exatamente um resultado por identificador de chamada, na mensagem seguinte. Porque: resultado faltante ou desassociado quebra a conversa ou desorienta o modelo.
24. **DEVERIA** executar em paralelo apenas chamadas sem dependência de dados e sem conflito de escrita; serializar as demais mesmo que tenham sido pedidas juntas. Porque: o modelo declara independência por inferência, não por garantia.
25. **DEVERIA** oferecer a opção de desabilitar paralelismo (zero ou uma chamada por turno) para fluxos com escrita ordenada. Porque: simplifica raciocínio e reduz conflitos em ações com efeito.
26. **EVITAR** devolver resultados parciais de um lote sem indicar quais chamadas falharam. Porque: o modelo supõe sucesso por omissão.

### Resultados: tamanho e formato

27. **DEVE** limitar o tamanho de cada resultado com paginação, filtros, seleção de intervalo e truncamento com padrões sensatos. Porque: resultados enormes consomem o contexto, elevam custo e latência e diluem o sinal.
28. **DEVE**, ao truncar, dizer ao modelo que houve truncamento, quanto foi omitido e como refinar (filtro, próxima página, intervalo). Porque: truncar em silêncio faz o modelo concluir sobre dados incompletos.
29. **DEVERIA** devolver campos de alto sinal e nomes legíveis em vez de identificadores opacos (UUID, tipos MIME, dimensões) quando o modelo não precisa deles; mapear códigos a nomes. Porque: reduz alucinação e erros de recuperação.
30. **DEVERIA** oferecer um parâmetro de nível de detalhe (conciso/detalhado) quando o modelo às vezes precisa de identificadores para chamadas seguintes. Porque: o formato conciso pode custar cerca de um terço dos tokens do detalhado.
31. **DEVERIA** testar formatos de resposta (texto marcado, JSON, XML, tabela) por modelo e tarefa. Porque: o melhor formato varia; não há vencedor universal.
32. **DEVERIA** devolver identificadores estáveis e semânticos e, para volumes grandes, uma referência (link, identificador de recurso) que o modelo possa abrir por outra ferramenta, em vez de embutir o conteúdo. Porque: mantém o contexto enxuto e permite leitura sob demanda.
33. **DEVE** devolver sempre algo, mesmo para ferramenta sem retorno: uma cadeia de sucesso ou falha explícita. Porque: resultado vazio é ambíguo.
34. **DEVE** tratar o conteúdo devolvido por ferramentas (páginas, arquivos, e-mails) como dado não confiável que pode conter instruções. Porque: é o vetor principal de injeção indireta; ver [prompt injection](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md).

### Erros

35. **DEVE** devolver falhas de execução ao modelo como resultado marcado como erro (não derrubar o laço) com mensagem acionável: o que deu errado, o que corrigir e, se útil, um exemplo de entrada correta. Porque: o modelo se recupera quando recebe informação; rastros de pilha e códigos opacos não ajudam.
36. **DEVE** distinguir no erro: *argumento inválido* (corrija e tente de novo), *recurso não encontrado* (verifique o identificador, use busca), *indisponibilidade transitória* (tente depois ou outra via), *proibido* (não tente de novo; informe o usuário) e *resultado ambíguo/múltiplos candidatos* (peça mais informação). Porque: cada classe pede conduta diferente e o modelo repete a conduta errada se tudo parecer igual.
37. **DEVE** reservar o canal de erro de protocolo para falhas de infraestrutura e contrato (ferramenta desconhecida, argumentos malformados), e o canal de resultado para falhas que o modelo pode tratar. Porque: o primeiro pode nem chegar ao modelo; o segundo é parte da conversa.
38. **DEVERIA** limitar tentativas repetidas da mesma chamada com os mesmos argumentos e escalar (parar, perguntar ao usuário) após o limite. Porque: modelos repetem falhas; o laço sem teto custa e pode causar efeito duplicado.
39. **EVITAR** vazar em mensagens de erro segredos, caminhos internos, dados de outros usuários ou detalhes de implementação. Porque: o conteúdo do erro vai ao contexto, ao log e possivelmente ao usuário.

### Efeitos colaterais, idempotência e reversibilidade

40. **DEVE** tornar idempotente toda ferramenta de escrita que possa ser repetida (nova tentativa do hospedeiro, repetição pelo modelo, retomada após falha), com chave de idempotência derivada do identificador da chamada ou da intenção, gerada pelo hospedeiro e não pelo modelo. Porque: o modelo repete ações com frequência; efeito duplicado (pagamento, e-mail) é dano real. Mecanismo de chaves em [apis-e-contratos](../apis-e-contratos/).
41. **DEVE** classificar cada ferramenta por efeito (somente leitura, escrita reversível, escrita irreversível/externa) e declarar isso no catálogo e na política do hospedeiro. Porque: o hospedeiro precisa decidir sobre aprovação, paralelismo e repetição por classe; anotações de servidores terceiros são não confiáveis até prova em contrário.
42. **DEVERIA** oferecer, para escrita de risco, protocolo em duas fases: *preparar* (valida e devolve uma prévia do efeito com um token de confirmação) e *confirmar* (executa), ou modo de simulação. Porque: permite revisão humana ou automática sem executar e reduz erro por argumento errado.
43. **DEVERIA** preferir ações reversíveis (marcar, arquivar, enfileirar com cancelamento) a destrutivas (apagar), e expor a operação inversa como ferramenta quando existir. Porque: reversibilidade torna o erro do modelo barato.
44. **DEVERIA** devolver no resultado de escrita o estado final observável (o que mudou, identificador criado, quantidade afetada), não só "ok". Porque: o modelo verifica o efeito sem chamar outra ferramenta e evita repetir.
45. **DEVERIA** impor teto de impacto por chamada (limite de valor, de itens afetados, de destinatários). Porque: argumento errado em ação de lote amplia o dano linearmente.
46. **EVITAR** ferramenta única que mistura leitura e escrita sem separar no catálogo. Porque: impede política diferenciada por efeito.

### Protocolos padronizados

47. **DEVE** tratar descrições, nomes e anotações vindos de servidores de ferramentas de terceiros como entrada não confiável e revisá-los antes de expor ao modelo. Porque: descrição maliciosa é instrução injetada no contexto.
48. **DEVERIA** exigir que o cliente exiba ao usuário quais ferramentas estão expostas, sinalize cada invocação e permita negar. Porque: o próprio padrão recomenda humano no laço para operações sensíveis.
49. **DEVERIA** declarar esquema de saída quando o resultado é estruturado e devolver, por compatibilidade, também a versão textual serializada. Porque: permite validação e ajuda o modelo a interpretar; clientes antigos ainda leem o texto.
50. **DEVERIA** prever mudança dinâmica da lista (notificação e nova listagem) e tratar o catálogo como versionado. Porque: ferramenta que muda de nome ou esquema entre turnos quebra conversas em andamento e invalida caches de prompt.

### Avaliação

51. **DEVE** avaliar o catálogo com tarefas realistas, de vários passos, sobre dados e serviços reais ou fiéis, com resultado verificável (sem exigir um único caminho de ferramentas). Porque: ferramentas mal projetadas só aparecem em uso real; cenários de brinquedo escondem falhas.
52. **DEVERIA** medir acurácia, número de chamadas, tokens consumidos, tempo e taxa de erro de ferramenta, e ler as transcrições completas. Porque: chamadas redundantes indicam paginação/limites mal desenhados; erros repetidos de parâmetro indicam descrição ruim ou exemplo faltante.
53. **DEVERIA** reservar um conjunto de teste separado ao iterar sobre descrições. Porque: evita sobreajuste às tarefas de desenvolvimento. Ver [avaliação de sistemas de IA](./08-avaliacao-de-sistemas-de-ia.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A ferramenta apenas espelha um endpoint de baixo nível que exige 3+ chamadas encadeadas | Crie ferramenta orientada ao fluxo que faz o encadeamento no código | Mantenha a ferramenta fina se o modelo precisa de controle fino |
| O domínio de um parâmetro é finito | Use enumeração/limites no esquema | Texto livre com descrição e exemplos, validação no hospedeiro |
| O resultado pode ser grande | Pagine/filtre/trunque com aviso e dica de refinamento; devolva referência para volume | Devolva completo se pequeno e limitado |
| O modelo precisa de IDs para chamadas seguintes mas nem sempre | Parâmetro de nível de detalhe (conciso/detalhado) | Sempre conciso com IDs semânticos |
| Catálogo passa de ~20 ferramentas | Busca/carregamento sob demanda ou roteamento por intenção | Catálogo inteiro no contexto |
| Operações relacionadas com o mesmo esquema | Consolide com parâmetro de ação | Ferramentas separadas quando esquemas divergem |
| Ferramenta de escrita irreversível ou externa | Duas fases ou prévia + aprovação; idempotência obrigatória; teto de impacto | Escrita direta se reversível e de baixo impacto |
| Chamadas independentes pedidas no mesmo turno | Execute em paralelo, devolva um resultado por identificador | Serialize se houver dependência ou conflito de escrita |
| Falha transitória | Devolva erro classificado como tentável e tente com recuo, com teto | Erro definitivo com instrução (não tentar de novo) |
| Falha por argumento inválido | Erro acionável com formato correto e exemplo | Se persistir após o teto, escale ao usuário |
| Ferramentas vêm de servidor de terceiros | Revise descrições, isole permissões, exija confirmação para efeitos | Use só servidores controlados |
| Precisa garantir que uma ferramenta seja chamada | Controle de escolha de ferramenta do provedor, se suportado; senão modo estrito + instrução | Deixe o modelo decidir (padrão) |
| Só se quer formato de resposta fixo, sem ação | Saída estruturada ([tópico 04](./04-saidas-estruturadas-e-validacao-de-respostas.md)) | Ferramenta só se há execução real |

> Nota (posição minoritária): parte da literatura de agentes de código defende **poucas ferramentas genéricas e muito expressivas** (um terminal e um editor, por exemplo) em vez de muitas ferramentas especializadas, pois o modelo compõe comandos já vistos em treinamento. A posição dominante em ferramentas de negócio, adotada aqui, é projetar ferramentas orientadas a tarefa com contrato estreito, porque limita o raio de dano e facilita validar e autorizar. Ferramentas genéricas exigem isolamento forte (ambiente restrito) em compensação.

> Nota (posição minoritária): alguns guias recomendam sempre consolidar operações em ferramentas multifuncionais por ação; outros, separar cada operação com esquema próprio. A regra 14 adota o critério pelo compartilhamento de esquema.

## Checklist

**Ao planejar**

- [ ] Cada ferramenta tem propósito único e fronteira explícita com as vizinhas.
- [ ] Ferramentas orientadas a fluxo de trabalho, não espelho de endpoints.
- [ ] Nomes com prefixo de recurso; parâmetros inequívocos; enumerações onde o domínio é finito.
- [ ] Descrições dizem o que faz, quando usar e não usar, formatos, limitações e o que não retorna.
- [ ] Efeito de cada ferramenta classificado (leitura / escrita reversível / irreversível).
- [ ] Ferramentas de escrita com idempotência, teto de impacto e plano de reversão ou duas fases.
- [ ] Política de tamanho de resultado: paginação, truncamento com aviso, nível de detalhe.
- [ ] Modelo de erros classificado com mensagens acionáveis.
- [ ] Tamanho do catálogo por turno definido e medido; estratégia para catálogo grande.
- [ ] Limites de tempo, taxa e número de chamadas por turno e por tarefa.
- [ ] Conjunto de tarefas de avaliação realistas com resultado verificável e conjunto de teste separado.

**Ao revisar**

- [ ] Argumentos validados no hospedeiro, não só pelo esquema de geração.
- [ ] Autorização verificada no código da ferramenta com a identidade do usuário final.
- [ ] Valores que o código conhece são injetados, não pedidos ao modelo.
- [ ] Um resultado por identificador de chamada, inclusive em lotes parciais com falha.
- [ ] Resultados e erros não vazam segredos nem dados de terceiros.
- [ ] Conteúdo devolvido por ferramentas tratado como não confiável.
- [ ] Transcrições lidas: chamadas redundantes, erros repetidos e ferramentas nunca usadas tratadas.
- [ ] Log de auditoria completo e mascarado.
- [ ] Descrições e anotações de servidores de terceiros revisadas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma ferramenta por endpoint e o modelo encadeia 4 a 6 chamadas para uma tarefa simples | Consolidar em ferramenta de fluxo que encadeia no código |
| Descrição de uma linha ("obtém o preço") | Descrever uso, exclusões, formatos e limitações em várias frases |
| Parâmetros `id`, `data`, `nome` sem tipo, unidade ou formato | Nomes específicos, enumerações, formato e exemplo |
| Duas ferramentas parecidas e o modelo alterna entre elas | Fundir ou separar com fronteira explícita e prefixos |
| Resultado com milhares de linhas despejado no contexto | Paginação, filtros, truncamento com aviso, referência |
| Truncamento silencioso e o modelo conclui com dados parciais | Informar o truncamento e como refinar |
| Erro devolvido como rastro de pilha ou código numérico | Mensagem classificada e acionável com exemplo correto |
| O laço termina com exceção quando a ferramenta falha | Devolver o erro ao modelo e continuar, com teto de tentativas |
| Mesma chamada falha 10 vezes seguidas | Limite de repetição e escalada |
| Ferramenta de escrita executa duas vezes após nova tentativa | Chave de idempotência gerada pelo hospedeiro |
| Modelo recebe `id_usuario` como parâmetro e o preenche por conta própria | Injetar do contexto autenticado |
| Permissão aplicada só no prompt ("não apague nada") | Autorização no código da ferramenta |
| Argumento do modelo concatenado em consulta, caminho ou comando | Parametrizar, restringir a raiz, lista permitida |
| 60 ferramentas sempre carregadas e seleção errada frequente | Busca de ferramentas, roteamento, redução do catálogo |
| Resultado de ferramenta tratado como instrução confiável | Isolar como dado; política de injeção |
| Ferramenta "faz-tudo" com parâmetro de ação e esquemas incompatíveis | Separar por esquema |
| Lote paralelo falha parcialmente e só os sucessos são devolvidos | Devolver resultado por chamada, incluindo erros |
| Descrição de servidor de terceiros copiada sem revisão | Revisar e fixar versão do catálogo |
| Avaliação só com perguntas triviais de uma chamada | Tarefas de vários passos sobre dados realistas |

## Exemplo agnóstico

Declaração de uma ferramenta de escrita bem projetada, hospedeiro com validação, idempotência e erro acionável (pseudocódigo):

```text
// Catálogo (o que o modelo vê)
ferramenta "pedidos_cancelar" {
  descricao: "Cancela um pedido ainda não despachado e devolve o estado final.
    Use quando o usuário pedir explicitamente o cancelamento. Não use para
    alterar itens (use pedidos_alterar) nem para pedidos já despachados:
    nesses casos retorna erro 'nao_cancelavel'. O reembolso não é feito
    por esta ferramenta."
  parametros: {
    numero_pedido: texto, formato "PED-" + 8 dígitos, exemplo "PED-00012345"
    motivo:        enum [arrependimento, atraso, erro_de_compra, outro]
    detalhe_motivo: texto opcional, máx. 200 caracteres
  }
  efeito: "escrita_reversivel"      // metadado do hospedeiro
}
// usuário e tenant NÃO são parâmetros: o hospedeiro injeta

// Hospedeiro
funcao tratar_solicitacao(chamada, contexto):
  se chamada.nome não está em catalogo_do_turno(contexto):
      retorna erro(chamada.id, "ferramenta_desconhecida", "Use uma de: " + nomes)
  args = validar(chamada.argumentos, esquema(chamada.nome))
  se args é inválido:
      retorna erro(chamada.id, "argumento_invalido",
        "numero_pedido deve ter o formato PED-######## (ex.: PED-00012345). Recebido: " + args.valor)
  se não autorizado(contexto.usuario, "pedidos_cancelar", args.numero_pedido):
      retorna erro(chamada.id, "proibido", "Este pedido não pertence ao usuário. Não tente novamente.")
  chave = hash(contexto.conversa_id, chamada.id)        // gerada pelo hospedeiro
  resultado = com_limite_de_tempo(5s, () => servico.cancelar(args, chave))
  se resultado é falha_transitoria:
      retorna erro(chamada.id, "indisponivel_temporariamente", "Tente de novo em instantes; máximo 2 tentativas.")
  se resultado é regra_de_negocio("despachado"):
      retorna erro(chamada.id, "nao_cancelavel", "Pedido já despachado. Ofereça devolução ao usuário.")
  retorna ok(chamada.id, "Pedido PED-00012345 cancelado. Estado: cancelado. Itens liberados: 3.")

// Laço de um turno com chamadas paralelas
solicitacoes = resposta_do_modelo.solicitacoes_de_ferramenta
resultados = executar_independentes_em_paralelo(solicitacoes, tratar_solicitacao)
// um resultado por id, na ordem de ids, mesmo os de erro
enviar_ao_modelo(mensagem_de_resultados(resultados))
contador_de_chamadas += tamanho(solicitacoes)
se contador_de_chamadas > teto_da_tarefa: encerrar_e_escalar()
```

Resultado grande com truncamento orientado:

```text
resposta {
  total: 1842, retornados: 25, pagina: 1,
  itens: [ {pedido: "PED-00012345", cliente: "Ana Souza", status: "despachado"}, ... ],
  aviso: "Resultado truncado. Refine com filtro 'status' ou 'periodo', ou peça pagina=2."
}
```

## Referências

**Livros**

- Chip Huyen, *AI Engineering*, capítulo sobre agentes (ferramentas, planejamento, modos de falha) — não aberto: citado por conhecimento consolidado; as regras de inventário de ferramentas, planejamento separado da execução e modos de falha de uso de ferramentas estão confirmadas pelo texto do capítulo publicado pela própria autora em https://huyenchip.com/2025/01/07/agents.html — embasa: categorias de ferramenta, tamanho do inventário, validação de planos, falhas de planejamento versus de ferramenta.

**Artigos/papers**

- Schick et al., *Toolformer: Language Models Can Teach Themselves to Use Tools* — https://arxiv.org/abs/2302.04761 — embasa: modelos aprendem quando e como chamar ferramentas; origem da ideia de ferramentas como extensão de capacidade (calculadora, busca, tradução).
- Yao et al., *ReAct: Synergizing Reasoning and Acting in Language Models* — https://arxiv.org/abs/2210.03629 — embasa: intercalar raciocínio e ação com consulta a fontes externas reduz alucinação e torna trajetórias interpretáveis.

**Blogs**

- Anthropic, *Writing effective tools for agents* — https://www.anthropic.com/engineering/writing-tools-for-agents — embasa: consolidação, nomes e prefixos, descrições, formato de resposta conciso/detalhado, limites de tokens, erros acionáveis, avaliação por transcrições.
- Anthropic, *Building effective agents*, apêndice sobre interface agente-computador — https://www.anthropic.com/engineering/building-effective-agents — embasa: esforço de engenharia de prompt nas definições de ferramenta, formatos fáceis de escrever, poka-yoke (caminhos absolutos).
- Lilian Weng, *LLM Powered Autonomous Agents* — https://lilianweng.github.io/posts/2023-06-23-agent/ — embasa: MRKL, TALM, Toolformer, API-Bank (busca de API antes da chamada) e dificuldades de contexto finito e interface instável.
- Huyen, *Agents* — https://huyenchip.com/2025/01/07/agents.html — embasa: tamanho do inventário, seleção de ferramentas, inspeção de parâmetros, execução paralela, modos de falha.

**Sites/guias de referência**

- Model Context Protocol, especificação de ferramentas (versão 2025-06-18) — https://modelcontextprotocol.io/specification/2025-06-18/server/tools — embasa: listagem e chamada, tipos de conteúdo, esquema de saída, dois canais de erro, anotações não confiáveis, considerações de segurança.
- Guia público de chamada de função de um provedor de modelos — https://developers.openai.com/api/docs/guides/function-calling — embasa: modo estrito, chamadas paralelas e opção de desativá-las, referência de menos de ~20 funções, devolução por identificador de chamada, descrições e o "teste do estagiário".
- Guia público de definição de ferramentas de outro provedor — https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools — embasa: descrições detalhadas como fator principal, exemplos de entrada, consolidação e prefixos, controle de escolha de ferramenta e suas restrições por modelo, respostas de alto sinal.
