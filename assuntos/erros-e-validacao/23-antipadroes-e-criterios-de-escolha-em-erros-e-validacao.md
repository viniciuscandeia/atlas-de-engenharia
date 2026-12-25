---
assunto: erros-e-validacao
topico: antipadroes-e-criterios-de-escolha-em-erros-e-validacao
resumo: "Catálogo de antipadrões de tratamento de erros e de validação (sintoma, causa, correção) e roteiro de decisão que liga tipo de erro, sinalização, ponto de tratamento, camada de validação e mensagem."
quando_ler: "ao definir a política de erros de um sistema novo, ao revisar código com captura de erro ou validação, ou ao diagnosticar falhas em produção que passaram sem alerta"
relacionados: [erros-e-validacao/01-fundamentos-de-erros-e-validacao, erros-e-validacao/02-taxonomia-de-erros, erros-e-validacao/03-fail-fast-assercoes-e-programacao-defensiva, erros-e-validacao/04-mecanismos-de-sinalizacao-de-erros, erros-e-validacao/06-design-de-tipos-e-codigos-de-erro, erros-e-validacao/07-propagacao-traducao-e-contexto-entre-camadas, erros-e-validacao/08-pontos-de-tratamento-e-estrategias-de-recuperacao, erros-e-validacao/12-fundamentos-de-validacao-e-camadas, erros-e-validacao/13-validacao-de-forma-e-parsing-na-fronteira, erros-e-validacao/17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento, erros-e-validacao/19-mensagens-de-erro-por-audiencia, erros-e-validacao/20-registro-e-agregacao-de-erros, erros-e-validacao/21-reducao-de-casos-de-erro-por-design, erros-e-validacao/22-verificacao-dos-caminhos-de-erro]
---
# Antipadrões e critérios de escolha em erros e validação

## Conceitos

Este tópico é uma síntese transversal. Os mecanismos estão em [04](./04-mecanismos-de-sinalizacao-de-erros.md), a classificação em [02](./02-taxonomia-de-erros.md), os pontos de tratamento em [08](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md) e as camadas de validação em [12](./12-fundamentos-de-validacao-e-camadas.md). Aqui ficam o que dá errado na prática e como decidir.

**Por que os antipadrões se concentram no caminho de erro.** O código de erro roda raramente, quase nunca é exercitado e costuma ser escrito com pressa, como obrigação e não como funcionalidade. Um estudo de falhas catastróficas em sistemas distribuídos de produção concluiu que a maioria delas poderia ter sido evitada com testes simples do código de tratamento de erros, a "última linha de defesa", e que os padrões recorrentes eram tratadores vazios, genéricos demais ou com marcas de "fazer depois". Ver [22](./22-verificacao-dos-caminhos-de-erro.md).

**Quatro modelos mentais que sustentam o catálogo.**

1. *Quem causou o erro.* Falha do programador (violação de contrato, estado impossível), falha de design da API (condição comum sinalizada como exceção) e condição externa (arquivo ausente, rede fora, entrada inválida de usuário) pedem tratamentos opostos. Falha do programador não se captura: corrige-se o código ou aborta-se a unidade de trabalho. Condição externa sempre se trata. Condição comum com sinalização excepcional se evita com variante que não lança.
2. *Quem pode agir.* Um erro só deve ser capturado onde existe uma ação útil a tomar: repetir, usar alternativa, desfazer, traduzir, informar. Sem ação, deixe subir.
3. *Validar é parsear.* Verificar entrada e descartar a conclusão obriga cada função seguinte a verificar de novo (ou a confiar sem prova). Converter a entrada em um tipo que só admite valores válidos transfere a prova para o sistema de tipos ([13](./13-validacao-de-forma-e-parsing-na-fronteira.md)).
4. *Menos casos de erro é melhor que mais tratadores.* Tratamento de condições especiais é uma das maiores fontes de complexidade. Primeiro redefina a operação para que a condição deixe de ser erro (remover item ausente é sucesso; intervalo fora dos limites vira vazio), depois mascare em nível baixo, depois agregue tratadores, e só então exponha ([21](./21-reducao-de-casos-de-erro-por-design.md)).

**Fronteira deste tópico.** Antipadrões de resiliência (retentativas sem limite, ausência de timeout), de API e de testes ficam nos assuntos [resiliência](../resiliencia-e-tolerancia-a-falhas/), [APIs](../apis-e-contratos/) e [testes](../testes-e-qualidade/). Code smells em geral ficam em [design de código](../design-de-codigo/).

## Regras

1. **DEVE** tratar ou propagar todo erro explicitamente; nunca descartá-lo em silêncio. Porque: erro ignorado vira corrupção de estado ou falha distante e sem pista. Se ignorar for deliberado, o motivo vai em comentário de uma linha e o evento é registrado em nível baixo.
2. **DEVE** capturar o tipo mais específico que se sabe tratar, nunca o tipo-raiz "qualquer erro" fora de um limite de processo ou requisição. Porque: captura genérica engole falhas de programador e erros fatais junto com os esperados.
3. **DEVE** manter um tratador global no limite de cada unidade de trabalho (requisição, mensagem, tarefa, processo) que registra com contexto completo e responde de forma genérica. Porque: garante que nada escape sem registro e que nada vaze ao cliente.
4. **DEVE** capturar apenas onde houver ação concreta (recuperar, compensar, traduzir, enriquecer, limpar). Porque: captura sem ação só acrescenta código e esconde a origem.
5. **DEVE** tratar um erro uma única vez: ou registra e trata, ou propaga. **EVITAR** registrar e relançar em cada camada. Porque: gera N entradas de log para um evento, polui a agregação e impede contar ocorrências reais ([20](./20-registro-e-agregacao-de-erros.md)).
6. **DEVE** preservar a causa original ao traduzir ou embrulhar um erro (cadeia de causas e pilha). Porque: a tradução entre camadas ([07](./07-propagacao-traducao-e-contexto-entre-camadas.md)) é necessária, mas perder a causa torna a falha indiagnosticável.
7. **DEVE** distinguir erro de programador, condição externa e erro de validação de entrada, com tipos ou códigos distintos. **EVITAR** um erro genérico único. Porque: o chamador só consegue decidir (repetir, corrigir, abortar, avisar o usuário) se a categoria é observável ([06](./06-design-de-tipos-e-codigos-de-erro.md)).
8. **EVITAR** exceção como fluxo de controle: terminar laço, escolher ramo ou sinalizar resultado comum com exceção. Porque: é lento, esconde bugs reais atrás do mesmo tratador e confunde leitor. Para condições comuns, use variante que não lança, tipo resultado ou verificação prévia.
9. **DEVE** tratar verificação prévia como otimização, não como garantia, quando o estado externo pode mudar entre verificar e agir. Porque: a condição de corrida continua existindo; a operação ainda precisa tratar a falha.
10. **DEVE** validar na fronteira e converter para tipos que carregam a prova (identificador válido, valor positivo, lista não vazia). **EVITAR** validadores que retornam apenas "ok" e descartam o que provaram. Porque: o resto do código para de revalidar e de assumir.
11. **DEVE** manter cada regra de validação com uma fonte única de verdade e reutilizá-la nas camadas que a aplicam. **EVITAR** cópias divergentes no cliente, no servidor e no armazenamento. Porque: duplicatas divergem e produzem comportamento inconsistente ([17](./17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento.md)).
12. **DEVE** tratar validação de interface do cliente como conveniência e a do servidor como a autoritativa. Porque: o cliente é controlado por quem pode ser hostil.
13. **DEVE** produzir mensagens por audiência: ao usuário, o que aconteceu e o que fazer, sem detalhes internos; ao operador, contexto técnico completo no registro. **EVITAR** devolver pilha, consulta, caminho ou versão ao cliente. Porque: vazamento facilita reconhecimento por atacantes e mensagem vaga não ajuda ninguém ([19](./19-mensagens-de-erro-por-audiencia.md)).
14. **DEVE** acumular e relatar todos os erros de validação de uma entrada de uma vez quando eles forem independentes. Porque: relato um por vez obriga o usuário a reenviar várias vezes ([16](./16-acumulacao-e-relato-de-erros-de-validacao.md)).
15. **DEVERIA** abortar a unidade de trabalho (fail fast) ao detectar violação de contrato interno, em vez de tentar continuar. Porque: estado possivelmente corrompido gera dano maior que a interrupção ([03](./03-fail-fast-assercoes-e-programacao-defensiva.md)). Isso só é seguro com isolamento e estado transitório separado do persistente.
16. **EVITAR** programação defensiva paranoica: checar a mesma invariante em todas as camadas, converter valores impossíveis em padrões silenciosos, "garantir" tipos já garantidos. Porque: duplica código, esconde bugs ao mascarar o estado impossível e cria caminhos nunca testados.
17. **DEVE** testar os caminhos de erro (injeção de falha, entradas inválidas, auditoria de tratadores vazios) com o mesmo rigor do caminho feliz. Porque: é onde se concentram as falhas graves ([22](./22-verificacao-dos-caminhos-de-erro.md)).
18. **DEVE** escrever a política de erros e validação como convenção da equipe (ver Checklist) e verificá-la por análise estática onde possível. Porque: consistência não se sustenta por memória coletiva.

## Decisões

**Roteiro de decisão (percorra na ordem para cada ponto do código).**

| Pergunta | Se a resposta é... | Então |
|---|---|---|
| 1. A condição pode ser eliminada por design? | Sim: operação idempotente, valor vazio válido, tipo que não admite o estado | Elimine o erro ([21](./21-reducao-de-casos-de-erro-por-design.md)); não crie tratador |
| 2. Quem causou? | Violação de contrato interno (bug) | Asserção/abortar unidade de trabalho; não capturar; corrigir causa |
| | Entrada do usuário ou de sistema externo inválida | Validação na fronteira, erro de validação, mensagem ao chamador |
| | Condição do ambiente (rede, disco, dependência) | Erro tratável; política de recuperação ([08](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md)) |
| | Falha fatal (memória, corrupção) | Não tratar; deixar terminar com registro |
| 3. A condição é comum no fluxo normal? | Sim (busca sem resultado, conversão de texto do usuário) | Ausência explícita, tipo resultado ou variante sem exceção |
| | Não (raro, realmente excepcional) | Exceção ou erro com caminho separado |
| 4. O chamador imediato consegue agir? | Sim | Sinalize de forma que ele não possa ignorar (tipo resultado, exceção verificada, código obrigatório de checar) |
| | Não | Deixe propagar até o ponto que pode (limite da unidade de trabalho) |
| 5. Onde tratar? | Onde existe ação: repetir, alternativa, compensar, traduzir | Ali, com tipo específico |
| | Em lugar nenhum | Tratador global do limite: registra e responde genericamente |
| 6. Cruza fronteira de camada ou módulo? | Sim | Traduza para o vocabulário da camada, preservando a causa |
| 7. Quem lê a mensagem? | Usuário final | Texto acionável, sem detalhes internos, com identificador de correlação |
| | Operador/desenvolvedor | Registro estruturado com contexto, uma vez |
| | Sistema chamador | Código estável, categoria, campos legíveis por máquina |

**Mecanismo de sinalização por contexto.**

| Se | Faça | Senão |
|---|---|---|
| Falha é parte esperada do contrato e o chamador imediato decide (parse, busca, validação) | Tipo resultado ou ausência explícita | Exceção |
| Falha é rara, vem de profundidade e o tratamento fica longe | Exceção com tipo específico | Resultado com propagação manual em toda a cadeia |
| Linguagem sem exceções ou código de caminho crítico de desempenho | Código de retorno ou resultado, com verificação forçada por tipo ou análise | Exceção |
| Violação de contrato | Asserção/abortar | Nunca resultado ou código tratável |

**Camada de validação por risco.**

| Contexto | Rigor mínimo |
|---|---|
| Protótipo descartável, dados próprios, sem usuários | Validação na fronteira por forma; erros fatais aceitáveis; sem tipos refinados |
| Sistema interno com usuários conhecidos | Parsing na fronteira, mensagens claras, tratador global, registro com correlação |
| Sistema exposto à internet | Tudo acima, entrada tratada como hostil, mensagens sem vazamento, limites de tamanho e taxa, validação autoritativa no servidor |
| Dinheiro, saúde, identidade, segurança física | Tudo acima, mais tipos que tornam estados ilegais irrepresentáveis, invariantes também no armazenamento, trilha de auditoria de rejeições, testes de falha obrigatórios, falha fechada |
| Processamento em lote ou mensageria | Erro por item, isolamento da falha, fila de mortos, idempotência ([11](./11-falha-parcial-em-operacoes-em-lote.md)) |

O rigor sobe com o custo de um erro silencioso, não com a complexidade do código.

> Nota (posição minoritária): parte da escola de projeto de interfaces defende abolir quase todas as exceções do contrato ("definir erros fora da existência") e outra parte defende exceções verificadas como contrato explícito; ambas concordam que erro de programador não se trata e que erro ignorado é o pior caso. Há também quem trate falha total ("deixar quebrar") como política padrão para qualquer erro inesperado; é dominante apenas onde há supervisão e isolamento de processos.

> Nota (posição minoritária): defensores de validação "tolerante na entrada" (aceitar e normalizar o que for razoável) divergem dos defensores de rigor estrito. A posição dominante em contextos de segurança é rigor na fronteira, com normalização explícita e documentada ([14](./14-rigor-tolerancia-e-normalizacao-de-entrada.md)).

## Checklist

**Ao planejar (política de erros de um sistema novo)**

- [ ] Taxonomia adotada e documentada: programador, ambiente, entrada, fatal ([02](./02-taxonomia-de-erros.md)).
- [ ] Mecanismo de sinalização padrão por camada e as exceções à regra, com critério.
- [ ] Ponto de tratamento global por tipo de unidade de trabalho (requisição, mensagem, tarefa, processo).
- [ ] Esquema único de resposta de erro para chamadores externos, com código estável, categoria e identificador de correlação.
- [ ] Mapa de tradução entre camadas, indicando quais erros cruzam cada fronteira.
- [ ] Camadas de validação definidas: fronteira (forma), domínio (regras), armazenamento (invariantes finais).
- [ ] Fonte única das regras de validação e como cliente e servidor a consomem.
- [ ] Política de mensagens por audiência e lista do que nunca pode aparecer em resposta.
- [ ] Política de registro: nível, contexto mínimo, quem registra (uma vez) e como agrupar.
- [ ] Política de repetição e idempotência para erros do ambiente.
- [ ] Modo de falha por contexto (aberto ou fechado) para componentes de segurança.
- [ ] Orçamento de rigor calibrado ao risco (tabela de Decisões).

**Convenções de equipe que precisam estar escritas**

- [ ] Quando lançar, quando retornar resultado, quando abortar.
- [ ] Proibição de tratador vazio sem justificativa e de captura do tipo-raiz fora dos limites.
- [ ] Regra de "registra ou propaga, nunca os dois".
- [ ] Regra de preservar a causa ao traduzir.
- [ ] Nomes, hierarquia e códigos de erro; onde ficam os tipos de erro.
- [ ] Estilo de mensagem (voz, ação sugerida, idioma) e política de internacionalização.
- [ ] Onde se valida e em qual forma (tipos refinados na fronteira, construtores que validam).
- [ ] Como testar caminhos de erro (injeção de falha, casos inválidos obrigatórios em revisão).
- [ ] Regras de análise estática automatizadas para os antipadrões abaixo.

**Ao revisar**

- [ ] Nenhum tratador vazio ou que só registra e segue sem decidir.
- [ ] Nenhuma captura do tipo-raiz fora de limite de unidade de trabalho.
- [ ] Nenhum laço ou ramo controlado por exceção.
- [ ] Nenhum trecho que registra e relança; causa preservada nas traduções.
- [ ] Erros distinguíveis pelo chamador; nenhum erro genérico único.
- [ ] Validação concentrada na fronteira; entrada convertida em tipo que carrega a prova.
- [ ] Nenhuma regra duplicada entre cliente, servidor e armazenamento sem fonte única.
- [ ] Mensagens sem pilha, consulta, caminho, versão ou existência de conta.
- [ ] Verificações prévias seguidas de tratamento da falha real (corrida).
- [ ] Sem checagens redundantes da mesma invariante nem valores padrão que mascaram estado impossível.
- [ ] Cada caminho de erro novo tem teste.

## Antipadrões

| Sinal observável | Causa | Correção |
|---|---|---|
| **Erro engolido.** Tratador vazio, ou que só registra e continua como se nada tivesse ocorrido; sistema "funciona" com dados errados ou incompletos | Pressa, medo de interrupção, tratador "temporário" nunca revisitado | Tratar, propagar ou abortar. Se ignorar for intencional, comentar o motivo e registrar. Regra de análise estática que proíbe tratador vazio |
| **Captura genérica.** Captura do tipo-raiz em meio a lógica de negócio; falhas de programador e erros fatais somem junto com os esperados | Preguiça de enumerar tipos; tratar "qualquer coisa" por precaução | Capturar o tipo específico. O tipo-raiz fica só no limite da unidade de trabalho, com registro e resposta genérica |
| **Exceção como fluxo de controle.** Laço que termina por falha de índice; tentativa e captura para decidir ramo; exceção para "não encontrado" comum | Hábito, API sem variante que não lança | Verificação prévia (lembrando da corrida), variante sem exceção, ausência explícita ou resultado |
| **Registrar e relançar.** Mesmo erro aparece em cada camada do registro, com pilhas duplicadas; contadores inflados | Cada camada "faz a sua parte" | Registrar uma vez, no ponto que trata ou no limite; as outras camadas só propagam, acrescentando contexto à causa |
| **Perda da causa.** Erro traduzido sem a causa original; relançamento que reinicia a pilha; mensagem "falha ao processar" | Tradução apressada | Embrulhar preservando causa; relançar preservando a pilha; contexto de negócio acrescentado, não substituído |
| **Erro genérico único.** Todo erro vira o mesmo tipo ou código; chamador só sabe que falhou | Evitar projetar tipos e códigos | Categorias observáveis (programador, ambiente, entrada, conflito, ausência) e códigos estáveis ([06](./06-design-de-tipos-e-codigos-de-erro.md)) |
| **Explosão de tipos de erro.** Um tipo por mensagem, sem tratamento diferenciado por trás | Excesso inverso | Um tipo só se o chamador reage de forma diferente; detalhe vai em campos, não em tipos |
| **Validação espalhada.** Mesma verificação em controlador, serviço, repositório, cada uma com variação; entrada parcialmente processada antes de achar o erro inválido | Ausência de fronteira de parsing; cada camada "garante" a sua | Parsear tudo na fronteira antes de agir; camadas internas recebem tipos já válidos |
| **Validação duplicada e divergente.** Cliente aceita o que servidor rejeita (ou vice-versa); armazenamento com restrição diferente | Regras copiadas à mão | Fonte única (esquema compartilhado ou gerado); servidor autoritativo; armazenamento com as invariantes finais |
| **Validar e descartar a prova.** Função `validar` retorna nada ou booleano e o dado segue como texto ou número cru; checagens repetidas adiante | Validação como etapa separada do uso | Função que parseia e retorna tipo refinado (construtor que valida); entradas já refinadas nas assinaturas internas |
| **Mensagem que vaza.** Resposta com pilha, consulta, caminho, versão, distinção "usuário não existe" × "senha errada" | Erro interno repassado ao cliente em desenvolvimento e esquecido em produção | Tratador global com resposta genérica e identificador de correlação; detalhe só no registro; perfil de produção sem modo detalhado |
| **Mensagem que não ajuda.** "Erro inesperado", "Entrada inválida" sem campo, motivo ou ação | Mensagem escrita para quem escreveu o código | Dizer qual campo, qual regra e o que fazer; um erro por campo; texto revisado como parte da interface |
| **Programação defensiva paranoica.** Checagem de nulo e de faixa em todas as camadas; valor padrão para estado impossível; captura "por garantia" | Desconfiança sem fronteira definida | Confiar em tipos refinados internos; validar na fronteira; para invariantes internas, asserção que aborta |
| **Retorno silencioso de padrão.** Função devolve vazio, zero ou nulo em caso de falha, indistinguível de resultado real | Querer "não quebrar" | Resultado explícito ou erro; ausência modelada no tipo ([05](./05-ausencia-de-valor-e-nulos.md)) |
| **Código de retorno ignorável.** Valor de erro que o chamador pode descartar sem aviso | Linguagem permite; ninguém exige uso | Tipo resultado que força o uso; análise estática de retornos descartados |
| **Falha de limpeza.** Recurso vazado quando há erro; exceção lançada dentro de bloco final que substitui a original | Limpeza só no caminho feliz | Construções de escopo automáticas; limpeza que não lança ([09](./09-limpeza-de-recursos-e-garantias-de-seguranca-a-excecoes.md)) |
| **Tratador que mente.** Reporta sucesso depois de compensação parcial; estado deixado pela metade | Ausência de atomicidade em falha | Desfazer completamente ou sinalizar estado parcial; operação atômica quando possível |
| **Tratador nunca exercitado.** Código de erro com defeito próprio, comentários de "tratar depois" | Caminho de erro sem teste | Injeção de falha; revisão por busca de tratadores vazios e marcas de pendência |

## Exemplo agnóstico

Política de erros em pseudocódigo: um serviço com fronteira de parsing, tradução entre camadas e tratador global.

```
// Fronteira: parseia uma vez e devolve tipo que carrega a prova
tipo EmailValido = valor que só existe via construir()
funcao construir(texto) -> Resultado<EmailValido, ErroDeEntrada>:
    t = normalizar(texto)                      // regra explícita de normalização
    se nao formatoValido(t): retorne Erro(ErroDeEntrada(campo="email", regra="formato"))
    retorne Ok(EmailValido(t))

funcao tratarRequisicao(req):
    erros = []
    email  = construir(req.email);                     acumular erros se Erro
    itemId = construirItemId(req.item);                acumular erros se Erro
    chave  = construirChave(req.chaveDeIdempotencia);  acumular erros se Erro   // obrigatória: permite repetir sem duplicar
    se erros nao vazio: retorne resposta(400, categoria="entrada", problemas=erros)   // todos de uma vez
    // daqui em diante só existem tipos válidos: nenhuma revalidação
    r = reservar(email, itemId, chave)
    se r é Erro: retorne resposta(statusDe(r.codigo), codigo=r.codigo, mensagem=textoParaUsuario(r.codigo))
    retorne resposta(201, reserva=r.valor)

// Status por código, em um só lugar
statusDe = { ITEM_INEXISTENTE -> 404, ITEM_ESGOTADO -> 409, CHAVE_REUTILIZADA -> 422 }

// Camada de domínio: erro de negócio é valor de retorno com código estável, sem detalhes de infraestrutura
funcao reservar(email, itemId, chave):
    tente:
        // numa só unidade atômica: grava a chave, executa o bloco e grava o resultado (Ok ou Erro);
        // repetição devolve o resultado gravado; mesma chave com outros dados devolve Erro(CHAVE_REUTILIZADA)
        retorne repositorio.executarUmaVez(chave, dados=(email, itemId), () -> {
            // escrita condicional: não há janela entre verificar e agir
            linhas = repositorio.retirarUnidade(itemId)       // "disponivel = disponivel - 1 onde id = :item e disponivel > 0"
            se linhas == 0:
                codigo = "ITEM_ESGOTADO" se repositorio.existe(itemId) senao "ITEM_INEXISTENTE"
                retorne Erro(ErroDeNegocio(codigo))
            retorne Ok(repositorio.inserirReserva(email, itemId))
        })
    capture FalhaDeArmazenamento como e:       // específico, com ação: traduzir
        lance ErroIndisponivel("reserva", causa=e)   // preserva causa; não registra aqui

// Limite da unidade de trabalho: único lugar que captura "qualquer coisa"
funcao limite(req):
    tente:
        retorne tratarRequisicao(req)
    capture ErroIndisponivel como e:
        id = registrar(nivel=erro, contexto=req.correlacao, causa=e)   // registra uma vez, com pilha
        // a gravação pode ter ocorrido (falha na confirmação): repetir com a mesma chave devolve a mesma reserva
        retorne resposta(503, mensagem="Não foi possível confirmar. Tente novamente.", correlacao=id)
    capture qualquer como e:                      // bug ou fatal: nunca detalhe ao cliente
        id = registrar(nivel=critico, contexto=req.correlacao, causa=e)
        retorne resposta(500, mensagem="Erro interno.", correlacao=id)
```

Pontos a observar: a ausência comum e o "esgotado" são resultado, convertidos em resposta no mesmo ponto que o recebe; "tente novamente" só é seguro porque a chave viaja com a requisição; a falha de infraestrutura é traduzida e propagada sem registro intermediário; só o limite captura o tipo-raiz e só ele registra; a mensagem ao cliente nunca carrega causa.

## Referências

**Livros**

- John Ousterhout, *A Philosophy of Software Design*, cap. 10 "Define Errors Out of Existence" — https://yingang.github.io/aposd-zh/en/ch10.html (renderização parcial do capítulo: introdução, conclusão e títulos de seção; trechos de mascarar, agregar e "just crash" não lidos) — embasa: exceções como fonte de complexidade; eliminar casos de erro por design, mascarar e agregar.
- Joshua Bloch, *Effective Java*, 3ª ed., cap. 10 (itens sobre usar exceções só para condições excepcionais e não ignorar exceções) — (não aberto: citado por conhecimento consolidado; a página da editora retornou 403; regras confirmadas pelas fontes abertas de Microsoft Learn e Lippert abaixo) — embasa: exceção como fluxo de controle e erro engolido.

**Artigos/papers**

- Ding Yuan et al., *Simple Testing Can Prevent Most Critical Failures* (OSDI 2014) — https://www.eecg.utoronto.ca/~stumm/Papers/Yuan-OSDI-14.pdf — embasa: 92% das falhas catastróficas por tratamento incorreto de erros já sinalizados; 58% achadas por teste simples do tratador.

**Blogs**

- Alexis King, *Parse, don't validate* — https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/ — embasa: validar e descartar a prova, validação espalhada ("shotgun parsing"), parsear na fronteira para tipos precisos.
- Eric Lippert, *Vexing exceptions* — https://ericlippert.com/2008/09/10/vexing-exceptions/ — embasa: classificação fatal, de programador, incômoda (design ruim) e externa, e o tratamento de cada uma.
- Joe Duffy, *The Error Model* — https://joeduffyblog.com/2016/02/07/the-error-model/ — embasa: bugs versus erros recuperáveis, erro ignorado como pior caso de códigos de retorno, abandono (fail fast) e critérios para escolher modelo de erro (apenas os primeiros 100 mil caracteres foram lidos).

**Sites/guias de referência**

- Microsoft Learn, *Best practices for exceptions* — https://learn.microsoft.com/en-us/dotnet/standard/exceptions/best-practices-for-exceptions — embasa: tratar só quando há recuperação, evitar exceções em condições comuns (variantes sem exceção), corrida entre verificar e agir, preservar pilha ao relançar, restaurar estado, tipos de exceção específicos.
- OWASP Cheat Sheet Series, *Error Handling Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html — embasa: resposta genérica ao cliente e detalhe só no servidor, vazamento de informação, tratador global, uso correto de classes de status.
