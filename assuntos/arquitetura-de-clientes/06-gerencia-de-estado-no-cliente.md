---
assunto: arquitetura-de-clientes
topico: gerencia-de-estado-no-cliente
resumo: "Como classificar o estado de um cliente, decidir onde cada parte vive, escolher o modelo de gerência e reatividade, derivar em vez de duplicar e tornar estados impossíveis irrepresentáveis."
quando_ler: "ao desenhar o modelo de estado de uma aplicação cliente, ao decidir entre estado local e armazenamento central, ao investigar inconsistência entre telas ou renderizações excessivas"
relacionados: [arquitetura-de-clientes/01-fundamentos-de-arquitetura-de-clientes, arquitetura-de-clientes/02-componentizacao-e-composicao-de-interface, arquitetura-de-clientes/07-estado-de-servidor-e-busca-de-dados-no-cliente, arquitetura-de-clientes/08-roteamento-e-navegacao-no-cliente, arquitetura-de-clientes/09-formularios-e-entrada-de-dados, arquitetura-de-clientes/14-estados-de-interface-e-resiliencia-a-rede, arquitetura-de-clientes/15-persistencia-local-no-cliente, arquitetura-de-clientes/17-performance-web, arquitetura-de-clientes/25-antipadroes-e-criterios-de-escolha-em-clientes, concorrencia-e-estado, sistemas-distribuidos-e-consistencia, arquitetura-e-estilos]
---
# Gerência de estado no cliente

## Conceitos

**Estado** é todo dado que, em um instante, determina o que a interface mostra e como reage. A interface declarativa é função do estado (`tela = f(estado)`): se o estado está certo, a tela está certa. Quase todo bug visual de cliente é um estado errado, duplicado, obsoleto ou impossível.

**Complexidade e estado.** O estado é a principal fonte de complexidade acidental: cada variável mutável multiplica os caminhos possíveis do programa, e o raciocínio sobre o sistema exige conhecer todas as combinações. Dois eixos classificam o que existe:

- **Estado essencial**: dado de entrada que o sistema precisa reter porque será consultado de novo (texto digitado, item escolhido, preferência).
- **Estado acidental**: tudo que poderia ser omitido em um mundo ideal, sobretudo **dado derivado** (calculável a partir do essencial) e caches de cálculo. Dado derivado nunca é essencial, mesmo quando aparece nos requisitos do usuário; só o dado de entrada é.

**Taxonomia do estado no cliente** (a pergunta decisiva é quem é a fonte da verdade e qual o tempo de vida):

| Tipo | Fonte da verdade | Vida | Exemplos |
|---|---|---|---|
| Local de interface (de elemento) | O próprio componente | Enquanto o componente existe | painel aberto, foco, aba ativa, hover, campo em edição não confirmado |
| Compartilhado de aplicação | O cliente | Sessão ou mais | usuário autenticado (identidade), tema, idioma, carrinho em montagem, seleção entre telas distantes |
| Cópia de dados do servidor | O servidor; o cliente guarda réplica | Até invalidar | lista de pedidos, perfil. Tratada em [estado de servidor](./07-estado-de-servidor-e-busca-de-dados-no-cliente.md) |
| De navegação | A URL e o histórico | Por rota | rota, parâmetros, filtros e página compartilháveis. Ver [roteamento](./08-roteamento-e-navegacao-no-cliente.md) |
| De formulário | O formulário, até o envio | Por interação | valores, erros, campos tocados. Ver [formulários](./09-formularios-e-entrada-de-dados.md) |
| Persistido | Armazenamento local | Entre sessões | rascunho, preferências, fila offline. Ver [persistência local](./15-persistencia-local-no-cliente.md) |
| Derivado | Nenhuma: é calculado | Instantâneo | contagem, lista filtrada, "tudo concluído", rótulo formatado |

**Estado de tela × estado de elemento.** Estado de tela é o *que* exibir (dados já preparados para apresentação); estado de elemento é a propriedade intrínseca de um controle (visível, expandido). Lógica de negócio produz o estado de tela e deve ser aplicada **antes** da lógica de interface; o inverso faria o negócio depender da interface.

**Segurar o estado perto de quem o usa (colocalização).** Estado vive no nível mais baixo que ainda dê dono correto. Quando dois irmãos precisam do mesmo dado, ele sobe ao ancestral comum mínimo ("elevação de estado"); só quando a passagem por camadas intermediárias dói de verdade recorre-se a um contexto compartilhado ou armazenamento central. Passar dados por vários níveis não é problema por si; composição (passar elementos prontos como conteúdo) costuma eliminar a passagem.

### Modelos de gerência

**Fluxo unidirecional.** Modelo (estado), visão (função do modelo) e atualização (função que, dada uma mensagem e o estado atual, produz o novo estado). Eventos do usuário viram mensagens; a atualização gera novo estado; a visão é recalculada. Nenhuma visão escreve no estado diretamente nem em outra visão. Benefício: toda mudança passa por um ponto rastreável.

**Armazenamento central com ações e redutores.** Um estado único, imutável, alterado só por **ações** (descrição serializável do que aconteceu) processadas por **redutores** (funções puras `(estado, ação) → novo estado`). Efeitos colaterais ficam fora do redutor, em camada própria (middleware, ouvintes de ação, efeitos). Dá registro de eventos, reprodução e viagem no tempo; custa cerimônia (ação, redutor, seletor para cada fatia).

**Estado colocalizado / por componente.** Cada componente ou módulo possui e expõe o próprio estado por mecanismo local (variável reativa, objeto observável de módulo). Menos cerimônia; coordenação entre módulos exige contratos explícitos.

**Objetos de estado do módulo (state holders).** Classe ou módulo que guarda o estado de uma tela ou elemento, recebe eventos, delega negócio a camadas inferiores e expõe estado imutável de leitura. Relação 1:1 com o elemento que serve. Um state holder de tela pode depender de outro de interface; **nunca** o contrário nem de outro de tela (vida mais curta depende de vida mais longa ou igual; receber só os valores e funções de que precisa, não a instância inteira).

**Reatividade.** Três famílias:

- **Observador/assinatura**: quem muda notifica interessados. Simples; sincronização implícita, difícil de seguir sem depurador, risco de vazamento por assinatura não cancelada e de ordem de notificação indefinida.
- **Fluxos (streams) observáveis**: sequência assíncrona de valores composta por operadores. Poderoso para eventos no tempo (digitação com atraso, cancelamento, combinação); curva de aprendizado e depuração difíceis, e fácil de transformar tudo em fluxo sem necessidade.
- **Sinais (reatividade de granularidade fina)**: valor gravável (`estado`), valor calculado (`derivado`) com rastreio automático de dependências, avaliação preguiçosa, memoização por igualdade e execução sem estados intermediários visíveis ("glitch-free"). Efeitos são ligados por cima, com agendamento e limpeza. Atualiza só o que depende do valor, sem reexecutar o componente inteiro. Modelo "push-pull": a escrita avisa, a leitura recalcula.
- **Detecção de mudança por comparação**: o runtime compara estado anterior e novo (por referência ou por igualdade profunda) e recalcula a árvore afetada. Depende de **imutabilidade**: se o objeto muda no lugar, a comparação por referência não vê a mudança; se objetos são recriados sem mudar, há atualização desnecessária.

**Estado derivado e memoização.** Derivar é calcular na leitura. Memoizar é guardar o último resultado por dependências, para não recalcular. Memoização é otimização local de desempenho, não fonte de verdade: o cache pode ser descartado sem perda.

**Normalização.** Entidades relacionais guardadas por identificador em tabelas planas (`entidades[id]`), com relações por lista de ids, em vez de aninhadas. Cada fato vive em um lugar; atualização toca um registro, não uma árvore de cópias.

**Estados impossíveis.** Vários booleanos independentes (`carregando`, `erro`, `sucesso`) geram `2^n` combinações, a maioria sem sentido. Substituir por **uma variável com valores exclusivos** (`ocioso | carregando | sucesso | falha`) ou, melhor, por união discriminada em que cada variante carrega só os dados que ela permite (`falha` carrega `erro`; `sucesso` carrega `dados`). Máquinas de estado e **statecharts** (hierarquia, regiões paralelas, guardas, estados históricos, transições com atraso) levam isso adiante: só transições declaradas existem. Técnica geral em [concorrência e estado](../concorrencia-e-estado/); aqui o foco é aplicá-la à interface.

## Regras

1. **DEVE** classificar cada dado pelo tipo da taxonomia antes de escolher onde ele mora. Porque: o tipo define fonte da verdade, tempo de vida e ferramenta; escolher a ferramenta primeiro leva a tudo no armazenamento central.
2. **DEVE** ter uma única fonte da verdade por fato. Todo o resto é derivado ou referência por identificador. Porque: duas cópias divergem, e a divergência aparece como tela inconsistente.
3. **DEVE** guardar o estado mínimo e derivar o resto na leitura (contagem, filtro, "todos marcados", nome completo, rótulos). Porque: estado derivado guardado exige código de sincronização que, esquecido, produz inconsistência.
4. **DEVE** guardar a identidade da seleção (id), não o objeto selecionado, quando o objeto também existe em uma lista. Porque: edição na lista não chega a uma cópia guardada na seleção.
5. **DEVE** representar modos mutuamente exclusivos com uma variável de estado fechada (união discriminada ou máquina), não com booleanos independentes. Porque: torna estados impossíveis irrepresentáveis.
6. **DEVE** tratar estado como imutável: produzir novo valor a cada mudança; nunca alterar no lugar. Porque: detecção de mudança, memoização, histórico e depuração dependem de identidade estável de valores antigos.
7. **DEVE** manter funções de descrição da tela e redutores puros: sem rede, sem temporizador, sem escrita em estado compartilhado. Porque: o runtime pode reexecutá-los, descartá-los ou chamá-los fora de ordem.
8. **DEVE** deixar o estado de navegação na URL quando precisa ser compartilhável, recarregável ou voltar pelo histórico (filtro, página, aba, item aberto). Porque: duplicar em armazenamento interno quebra voltar, recarregar e compartilhar link.
9. **DEVE** manter a cópia de dados do servidor em mecanismo próprio de cache com chaves e invalidação, não misturada ao estado de interface. Porque: tem problemas distintos (obsolescência, concorrência, repetição); ver [estado de servidor](./07-estado-de-servidor-e-busca-de-dados-no-cliente.md).
10. **DEVE** colocalizar: manter o estado no nível mais baixo que preserva dono único, subindo só quando outro componente precisar. Porque: reduz acoplamento, limita o raio de renderização e facilita remover código.
11. **DEVE** manter valores de formulário em edição como estado local do formulário e enviar ao armazenamento central só no envio ou em marcos relevantes. Porque: cada tecla no armazenamento global dispara trabalho desnecessário e polui o histórico.
12. **DEVE** passar a quem consome apenas o estado e as funções de que precisa, não o objeto que guarda o estado (state holder, armazenamento inteiro). Porque: evita múltiplos escritores e dificulta depuração; mantém o componente testável e reutilizável.
13. **DEVE** modelar toda operação assíncrona com estados explícitos e verificar o estado atual antes de aplicar um resultado (aplicar "sucesso" só se estava "carregando"; descartar respostas de leituras superadas). Em escrita não há resposta a descartar: a repetição leva a mesma chave de idempotência e aceita a resposta de qualquer tentativa. Porque: respostas fora de ordem e duplicadas são a causa mais comum de estado impossível, e ignorar o resultado de uma escrita não a desfaz no servidor.
14. **DEVERIA** usar armazenamento central quando houver estado compartilhado entre ramos distantes da árvore, regras de transição não triviais, necessidade de registro de eventos/reprodução ou várias fontes de eventos escrevendo o mesmo estado. Porque: é onde o ganho de rastreabilidade supera a cerimônia.
15. **DEVERIA** normalizar coleções de entidades referenciadas em mais de um lugar ou atualizadas individualmente. Porque: uma única atualização por fato, busca por id em tempo constante e fim de cópias divergentes.
16. **DEVERIA** nomear fatias do estado central por tipo de dado ou área funcional (`autenticação`, `pedidos`, `ui`), não por tela ou componente. Porque: telas mudam; o dado permanece.
17. **DEVERIA** declarar derivações com função de seleção ou valor calculado memoizado, em um só lugar, reutilizada por todos os consumidores. Porque: cálculo espalhado diverge e recalcula a cada leitura.
18. **DEVERIA** usar máquina de estados ou statechart quando o comportamento tem fluxo com vários modos, transições condicionais, tempo (esgotar, repetir) ou regiões paralelas (ex.: assistente, upload com cancelamento, autenticação em etapas). Porque: transições proibidas deixam de existir em vez de serem filtradas por `if` espalhados.
19. **DEVERIA** persistir só o estado essencial que precisa sobreviver (e versionar o esquema), reidratando e recalculando o derivado. Porque: persistir derivado envelhece e persistir tudo cria migrações caras. Ver [persistência local](./15-persistencia-local-no-cliente.md).
20. **EVITAR** estado global como depósito padrão (tudo no armazenamento central). Porque: acopla módulos, impede remoção isolada e faz qualquer mudança potencialmente afetar toda tela.
21. **EVITAR** copiar propriedade recebida para estado local ("espelhar entrada"). Porque: o estado local ignora atualizações posteriores da entrada; use a entrada diretamente ou torne a identidade do componente dependente da chave.
22. **EVITAR** sincronizar dois estados por efeito ("quando A mudar, escreva B"). Porque: cria renderização extra, estado intermediário visível e laços; derive B de A.
23. **EVITAR** estruturas profundamente aninhadas no estado. Porque: atualizar exige copiar toda a cadeia de ancestrais e propaga trocas de identidade a quem não mudou.
24. **EVITAR** colocar objetos mutáveis de instância (conexões, nós de interface, relógios) no estado reativo. Porque: não são comparáveis nem serializáveis; vivem em referências de ciclo de vida.
25. **EVITAR** um único contexto/armazenamento que mistura valores com ritmos de mudança diferentes. Porque: qualquer mudança notifica todos os consumidores; separe por frequência de mudança ou use seleção por fatia.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Só um componente usa o dado e ele morre com o componente | Estado local do componente | Suba ao ancestral comum mínimo |
| Irmãos precisam do mesmo dado | Elevar ao ancestral comum; repassar valor e função de mudança | Se a passagem atravessa muitos níveis intermediários, tente composição (passar elementos prontos) antes de contexto |
| Muitos componentes distantes precisam do dado, que muda raramente (tema, usuário, idioma) | Contexto/provedor compartilhado por área | Dado que muda a cada interação e é lido por muitos: armazenamento com seleção por fatia ou sinais |
| Estado compartilhado com transições não triviais, várias fontes de eventos, necessidade de auditoria ou reprodução | Armazenamento central com ações e redutores | Estado por módulo com state holder; sem cerimônia de ações |
| Dado vem do servidor | Camada própria de cache com invalidação (ver [tópico 07](./07-estado-de-servidor-e-busca-de-dados-no-cliente.md)) | Dado puramente do cliente: taxonomia acima |
| Valor reflete a navegação (filtro, página, aba, item aberto) | URL como fonte da verdade | Dado efêmero que não precisa ser compartilhado: estado local |
| Formulário | Estado local do formulário; central só ao enviar | Formulário em assistente multi-etapa que vive entre rotas: guardar rascunho em estado de módulo/persistido |
| Valor pode ser calculado de outro | Derivar na leitura; memoizar só se o custo medido justificar | Valor com entrada do usuário que não tem função inversa: é estado essencial |
| Dois ou mais booleanos mutuamente exclusivos | Variável de estado fechada ou união discriminada | Flags realmente independentes: mantenha separadas |
| Fluxo com modos, tempos, regiões paralelas, cancelamento | Máquina de estados/statechart | Poucos modos lineares: união discriminada simples basta |
| Entidades referenciadas em vários lugares ou editadas individualmente | Normalizar (tabela por id + listas de ids) | Dado só para exibição, lido inteiro e substituído por completo: pode ficar aninhado |
| Atualizações finas de muitos valores dependentes e custo de renderização medido alto | Reatividade de granularidade fina (sinais) ou seleção por fatia | Detecção por comparação com imutabilidade e memoização resolve na maioria dos casos |
| Evento assíncrono composto no tempo (atraso, cancelamento, combinação de fontes) | Fluxos observáveis ou máquina com tempo | Callback único: sem fluxo |
| Estado precisa sobreviver a recarga/encerramento | Persistir o essencial, versionar esquema | Reconstruível do servidor ou da URL: não persistir |
| Aplicação pequena, estado majoritariamente local | Mecanismos nativos do framework (local + elevação + contexto) | Introduza biblioteca de estado só quando uma dor concreta aparecer |

> Nota (posição minoritária): parte da comunidade defende armazenamento central único para todo o estado do cliente, pela previsibilidade e por ferramentas de reprodução. A posição dominante nas fontes (guias oficiais da própria biblioteca de armazenamento central, guias de plataforma e autores de referência) é que o "estado único" não obriga a pôr tudo lá: valores locais ficam nos componentes e o armazenamento é um único lugar para o que é de fato global.

> Nota (posição minoritária): alguns autores preferem eliminar a distinção entre estado local e global usando átomos/sinais minúsculos e compostos. Funciona bem quando a granularidade fina é necessária; sem essa necessidade, reintroduz o problema de saber onde cada valor mora.

## Checklist

**Ao planejar**

- [ ] Cada dado do cliente classificado como local, compartilhado, cópia do servidor, de navegação, de formulário, persistido ou derivado.
- [ ] Fonte da verdade nomeada para cada fato; nenhum fato com duas fontes.
- [ ] Lista de valores derivados com sua função de derivação e local único.
- [ ] Estados de cada operação assíncrona e de cada modo da interface enumerados como variável fechada ou máquina; transições proibidas listadas.
- [ ] Estado de navegação mapeado para a URL.
- [ ] Decisão registrada: qual estado é central e por quê (compartilhado, transições complexas, auditoria).
- [ ] Coleções referenciadas em mais de um lugar normalizadas por id.
- [ ] Política de persistência: o que persiste, versão do esquema, o que se recalcula.
- [ ] Orçamento de renderização: quais valores mudam por interação de alta frequência e quem os lê.

**Ao revisar**

- [ ] Nenhum estado guarda valor que possa ser calculado de outro.
- [ ] Nenhuma propriedade espelhada em estado local sem chave de reinício.
- [ ] Nenhum efeito cujo único papel seja copiar um estado em outro.
- [ ] Nenhum conjunto de booleanos com combinações inválidas.
- [ ] Redutores e funções de descrição puros; nenhum efeito colateral no corpo.
- [ ] Nenhuma mutação in-place; atualizações geram novos valores.
- [ ] Respostas assíncronas só aplicadas se o estado atual permite; respostas de leituras superadas descartadas; escrita repetida com a mesma chave.
- [ ] Seleções guardam id, não cópia do objeto.
- [ ] Nenhum consumidor recebe o objeto inteiro do armazenamento ou do state holder quando precisa de uma parte.
- [ ] Atualização de um valor não reexecuta componentes que não o leem (medido, não suposto).
- [ ] Assinaturas e efeitos com limpeza correspondente.
- [ ] Estado compartilhável pela URL realmente está na URL.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Duas telas mostram valores diferentes para o mesmo dado | Eliminar a cópia; uma fonte da verdade e referência por id |
| Código "quando X mudar, atualize Y" em vários lugares | Tornar Y derivado de X |
| Estado guarda `total`, `quantidade`, `listaFiltrada` junto com a lista original | Remover; derivar com função de seleção memoizada |
| Item selecionado não reflete edição feita na lista | Guardar `idSelecionado` e buscar o item na lista na leitura |
| Combinações como `carregando = true` e `erro != nulo` ao mesmo tempo | Variável de estado fechada ou união discriminada |
| Botão enviar permanece ativo/inativo errado após falha em certas sequências | Máquina de estados com transições explícitas e guardas |
| Resposta antiga sobrescreve resposta nova | Verificar estado e identidade da requisição antes de aplicar; cancelar a superada |
| Todo o estado (inclusive campo de texto) no armazenamento central | Reclassificar; local ou de formulário onde couber |
| Qualquer mudança em um valor faz a tela inteira renderizar | Colocalizar, separar por ritmo de mudança, seleção por fatia, ou granularidade fina; medir antes |
| Objetos recriados a cada renderização acionam recálculo em cadeia | Estabilizar identidade (memoização, valores primitivos como dependência) ou moldar para igualdade correta |
| Comparação não detecta mudança (tela não atualiza) | Atualizar de forma imutável; nunca alterar no lugar |
| Estado profundamente aninhado com atualizações verbosas e propensas a erro | Normalizar: tabela por id e listas de ids |
| Contexto único com tema, usuário, carrinho e filtros; tudo re-renderiza | Separar por ritmo de mudança e por área |
| Camadas passando propriedade que não usam (verdadeira dor) | Composição (passar elementos como conteúdo) antes de contexto |
| Estado persistido deixa tela quebrada após atualização do app | Versionar esquema persistido; persistir só o essencial; migrar ou descartar |
| Efeito sincroniza estado com URL e com armazenamento em laço | Escolher uma fonte (URL) e derivar o restante dela |
| Armazenamento central com dezenas de ações de "setX" sem semântica | Ações que descrevem o evento ("pedidoConfirmado"), não a atribuição |
| Passar o armazenamento/state holder inteiro aos componentes de apresentação | Passar estado de leitura e funções de evento específicas |
| Assinatura que nunca é cancelada; memória cresce com navegação | Limpeza atrelada ao ciclo de vida; preferir assinatura gerenciada pelo runtime |
| Depuração exige procurar "quem escreveu aqui" sem resposta | Ponto único de escrita (ações/atualização), registro de eventos, leitura imutável |

### Diagnóstico

**Inconsistência.** Para cada valor errado na tela: (1) qual é a fonte da verdade? (2) existe outra cópia? (3) há derivado guardado? (4) alguém escreve sem passar pelo ponto único? (5) uma resposta assíncrona antiga foi aplicada? Corrigir elimina a cópia, não propaga a sincronização.

**Atualizações excessivas.** (1) Medir antes: perfilar quais componentes renderizam e por quê. (2) Verificar a identidade de entradas (objetos/funções recriados). (3) Verificar largura da assinatura: componente lê fatia grande demais. (4) Verificar alta frequência (movimento, digitação) em estado compartilhado: localizar. (5) Só então memoizar ou adotar granularidade fina. Otimizar a ferramenta de estado raramente resolve o que é problema de colocalização.

## Exemplo agnóstico

Tela de lista de pedidos com busca, seleção, envio e modos exclusivos. Pseudocódigo neutro.

```
// ---- Classificação ----
// termoDeBusca, pagina      -> navegação (URL)
// pedidosPorId, idsOrdenados -> cópia do servidor (cache próprio), normalizada
// idSelecionado             -> local da tela (guarda id, não objeto)
// rascunhoDoComentario      -> local do formulário
// usuarioAutenticado, tema  -> compartilhado de aplicação
// listaVisivel, total, haSelecao -> DERIVADOS (nunca guardados)

// ---- Estado fechado para a operação assíncrona ----
tipo EnvioDeComentario =
    | Ocioso
    | Enviando    { chave, texto }     // chave de idempotência: criada uma vez por comentário
    | SemResposta { chave, texto }     // rede ou tempo esgotado: pode ter sido gravado
    | Recusado    { motivo }           // o servidor respondeu que não gravou
    | Enviado

// ---- Redutor puro: só transições permitidas ----
função atualizar(estado: EnvioDeComentario, msg) -> EnvioDeComentario:
    escolha (estado, msg):
        (Ocioso | Recusado | Enviado, Enviar(chaveNova, texto)) -> Enviando { chaveNova, texto }
        (SemResposta{chave, texto}, Repetir)                    -> Enviando { chave, texto }   // mesma chave
        (SemResposta, Desistir)                                 -> Ocioso    // a tela avisa que ele pode aparecer
        (Enviando{chave} | SemResposta{chave}, Sucesso(c))   se c == chave -> Enviado          // de qualquer tentativa
        (Enviando{chave} | SemResposta{chave}, Recusa(c, m)) se c == chave -> Recusado { m }
        (Enviando{chave, texto}, SemRetorno(c))              se c == chave -> SemResposta { chave, texto }
        (_, _)                                                  -> estado    // duplo clique, resposta de outra chave

// ---- Derivados: calculados na leitura, memoizados por dependências ----
derivado listaVisivel = idsOrdenados
        .mapear(id => pedidosPorId[id])
        .filtrar(p => p.descricao.contem(termoDeBusca))

derivado total      = listaVisivel.tamanho
derivado pedidoAtual = idSelecionado == nulo ? nulo : pedidosPorId[idSelecionado]
derivado podeEnviar  = envio é Ocioso, Recusado ou Enviado  E  rascunhoDoComentario != ""
derivado podeRepetir = envio é SemResposta

// ---- Fluxo unidirecional ----
// evento do usuário -> mensagem -> atualizar(estado, msg) -> novo estado -> tela = f(estado)
// efeitos (rede) disparados por camada própria; resultados retornam como mensagens
// ao entrar em Enviado, o rascunho é limpo se ainda for igual ao texto enviado
```

Pontos: nenhum booleano `enviando`/`erro` separado; nenhuma cópia do pedido selecionado; `total` e `podeEnviar` não são guardados; a resposta atrasada de uma tentativa com a mesma chave é aceita, e o servidor reconhece a repetição ([chaves de idempotência](../apis-e-contratos/12-idempotency-keys.md)); descartar por identidade vale para leituras; termo e página na URL permitem recarregar e compartilhar.

## Referências

**Livros**

- Luca Mezzalira, *Front-End Reactive Architectures* (Apress), cap. 2 "Architectures Comparison" (fluxo unidirecional, arquiteturas reativas), cap. 5 "MobX: Simple State Management" e cap. 6 "SAM: A Functional Reactive Pattern" — https://www.springer.com/de/book/9781484231791 (sumário de sete capítulos confirmado em resultados de busca de catálogos; texto não aberto: citado por conhecimento consolidado) — embasa: modelos de reatividade e gerência de estado; as regras de fluxo unidirecional, derivação e estado mínimo aqui estão confirmadas também pelo guia de estilo do Redux, pelo guia de Elm e pelo guia de estrutura de estado do React abaixo.
- Lydia Hallie e Addy Osmani, *Learning Patterns* (patterns.dev) — não aberto (domínio não resolveu no ambiente) — citado apenas como leitura complementar, sem embasar regra.

**Artigos/papers**

- Ben Moseley e Peter Marks, *Out of the Tar Pit*, seção 7.1 "State in the ideal world" e Tabela 1 — https://curtclifton.net/papers/MoseleyMarks06a.pdf — embasa: estado essencial × acidental; dado derivado é sempre estado acidental; derivar na leitura.
- Proposta de sinais do TC39 — https://github.com/tc39/proposal-signals — embasa: sinais gravável e calculado, rastreio automático de dependências, avaliação preguiçosa, memoização por igualdade, execução sem estados intermediários, modelo push-pull.
- Martin Fowler, *GUI Architectures* — https://martinfowler.com/eaaDev/uiArchs.html — embasa: separação entre apresentação e domínio, sincronização por observador (implícita e difícil de seguir), modelo de apresentação para estado de interface.

**Blogs**

- Kent C. Dodds, *Application State Management with React* — https://kentcdodds.com/blog/application-state-management-with-react — embasa: colocalização, elevação de estado, composição antes de contexto, separação entre cache de servidor e estado de interface, contextos separados.

**Sites/guias de referência**

- Redux, *Style Guide* — https://redux.js.org/style-guide/ — embasa: estado mínimo e derivação com seletores memoizados, normalização, um lugar para dados globais (valores locais ficam nos componentes), fatias por tipo de dado, imutabilidade e redutores puros, estados explícitos tratados como máquinas.
- React, *Choosing the State Structure* — https://react.dev/learn/choosing-the-state-structure — embasa: agrupar estado relacionado, evitar contradições, redundância, duplicação e aninhamento profundo; guardar id da seleção.
- Elm, *The Elm Architecture* — https://guide.elm-lang.org/architecture/ — embasa: modelo, visão e atualização; mensagens; fluxo unidirecional.
- statecharts.dev, *What is a statechart* — https://statecharts.dev/what-is-a-statechart.html — embasa: hierarquia, estados paralelos, guardas, estados históricos, transições automáticas e com atraso.
- Android Developers, *State holders and UI state* — https://developer.android.com/topic/architecture/ui-layer/stateholders — embasa: estado de tela × de elemento, lógica de negócio antes da lógica de interface, state holders 1:1, dependência só para vida igual ou maior, não passar o state holder aos componentes, estado o mais baixo possível.
