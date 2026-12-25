---
assunto: erros-e-validacao
topico: propagacao-traducao-e-contexto-entre-camadas
resumo: "Como o erro viaja da origem até quem o trata: propagar, embrulhar com contexto ou traduzir, sem vazar detalhes de camadas inferiores e sem perder a causa raiz."
quando_ler: "ao definir como cada camada (repositório, serviço, aplicação, borda) reage a erros vindos de baixo, ao escrever o mapeamento de erros internos para respostas externas ou ao consumir uma dependência com vocabulário de erros próprio"
relacionados: [erros-e-validacao/01-fundamentos-de-erros-e-validacao, erros-e-validacao/02-taxonomia-de-erros, erros-e-validacao/04-mecanismos-de-sinalizacao-de-erros, erros-e-validacao/06-design-de-tipos-e-codigos-de-erro, erros-e-validacao/08-pontos-de-tratamento-e-estrategias-de-recuperacao, erros-e-validacao/19-mensagens-de-erro-por-audiencia, erros-e-validacao/20-registro-e-agregacao-de-erros, apis-e-contratos, integracao-e-legado, observabilidade-e-operacao]
---
# Propagação, tradução e enriquecimento de erros entre camadas

## Conceitos

**Caminho do erro.** Um erro nasce em um ponto (origem: validação, falha de E/S, violação de regra) e sobe pela pilha de chamadas e pelas camadas até um ponto de tratamento (ver [08](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md)). Em cada fronteira de camada o código tem três opções:

| Operação | O que faz | Efeito na abstração |
|---|---|---|
| **Propagar** | Deixa o erro passar como está (retorno direto, ou exceção que atravessa). | Expõe o tipo e o vocabulário da camada inferior ao chamador. |
| **Embrulhar (anotar)** | Cria um novo erro com contexto (operação, identificadores, parâmetros) e guarda o original como causa. O tipo observável pode continuar sendo o do original. | Acrescenta informação para diagnóstico; não muda o que o chamador consegue decidir. |
| **Traduzir** | Converte o erro em outro do vocabulário da camada atual e guarda o original como causa (encadeamento). | Esconde a implementação; o chamador decide com base no vocabulário do contrato da camada. |

**Erro como parte do contrato.** Os erros que uma operação pode sinalizar fazem parte da sua interface, no mesmo nível dos parâmetros e do retorno. Um tipo de erro da camada inferior que atravessa uma fronteira vira dependência dos chamadores: trocar a implementação (outro banco, outro protocolo, outro fornecedor) passa a quebrar quem tratava aquele tipo. Esse é o vazamento de abstração aplicado a erros.

**Causa raiz e rastro.** Traduzir sem guardar a causa destrói o diagnóstico: o rastro de pilha e a mensagem originais somem. O mecanismo padrão é o **encadeamento** (ou *wrapping*): o novo erro carrega o original como campo de causa, e o rastro do original permanece acessível para logs e depuração, enquanto a camada superior trabalha apenas com o erro novo.

**Contexto.** Cada camada sabe algo que a de baixo não sabe: qual caso de uso estava em execução, qual entidade, qual usuário lógico. Um erro "arquivo não encontrado" só é útil quando vem acompanhado de "ao carregar o perfil do cliente X". O contexto deve ser acrescentado **uma vez por camada**, só com o que aquela camada sabe e as camadas inferiores não sabem.

**Borda do sistema.** É a última camada: converte o erro interno em uma categoria de resposta externa (códigos, corpo, mensagem). A estrutura do corpo e os códigos de status pertencem ao contrato (ver [apis-e-contratos](../apis-e-contratos/)); este tópico trata só do mapeamento interno → categoria e de onde ele fica.

**Dependências.** Erros recebidos de um sistema externo chegam no vocabulário dele. Se atravessarem como estão, o vocabulário do terceiro invade o domínio. A solução é traduzi-los na fronteira do adaptador para o vocabulário do seu sistema. A camada anticorrupção completa para terceiros está em [integracao-e-legado](../integracao-e-legado/).

## Regras

1. **DEVE** tratar o conjunto de erros que uma camada pode sinalizar como parte da sua interface pública, documentá-lo e mantê-lo estável. Porque: o erro que atravessa a fronteira vira dependência de quem chama.
2. **DEVE** traduzir, na fronteira de cada camada, erros de camadas inferiores para o vocabulário da própria camada quando o chamador não tem como (ou não deveria) tratá-los no vocabulário original. Porque: evita que detalhes de infraestrutura (banco, rede, serialização) vazem para o domínio e para o cliente.
3. **DEVE** preservar o erro original como causa em toda tradução ou embrulho (encadeamento), mantendo mensagem e rastro de pilha acessíveis. Porque: sem a causa raiz o diagnóstico depende de reproduzir a falha.
4. **DEVE** decidir explicitamente, por tipo de erro, se a causa será **exposta** à inspeção programática dos chamadores (embrulho que preserva identidade, permitindo casar o erro original) ou **opaca** (apenas texto e rastro para diagnóstico). Porque: expor a causa é um compromisso de API; a escolha padrão deve ser a opaca.
5. **DEVE** tratar cada erro **uma vez**: ou o código o trata (e não propaga) ou o propaga/embrulha/traduz (e não o registra em log). O registro acontece no ponto de tratamento. Porque: registrar e propagar gera linhas duplicadas por camada e tira o contexto de quem finalmente decide.
6. **DEVE** acrescentar contexto que a camada atual conhece e a inferior não (operação, identificador de negócio, etapa), sem repetir o texto da causa nem os campos que ela já tem. Porque: contexto duplicado produz mensagens longas e ilegíveis; contexto faltando impede localizar a falha.
7. **DEVE** concentrar o mapeamento erro interno → categoria externa em **um único lugar** na borda (tabela ou função de mapeamento), com categoria padrão segura para erro desconhecido. Porque: regras espalhadas por rotas ou controladores divergem e deixam um erro novo cair em resposta inadequada.
8. **DEVE** garantir que o mapeamento da borda não copie mensagem, texto da causa nem rastro para o cliente; a resposta usa categoria, código estável e mensagem pensada para a audiência (ver [19](./19-mensagens-de-erro-por-audiencia.md)). Porque: causa e rastro revelam estrutura interna e são superfície de ataque.
9. **DEVE** traduzir erros de dependências na fronteira do adaptador/cliente que as encapsula, usando o vocabulário do domínio local (por exemplo, "indisponível, tentar de novo", "rejeitado por regra", "não encontrado"), e nunca repassar códigos ou tipos do terceiro para camadas superiores. Porque: o vocabulário externo muda sem aviso e acopla o domínio ao fornecedor.
10. **DEVERIA** classificar o erro traduzido por **propriedades de decisão** (recuperável/fatal, transitório/permanente, culpa do chamador/culpa do sistema; ver [02](./02-taxonomia-de-erros.md)), preservando essas propriedades na tradução. "Transitório" não basta para repetir: a decisão também depende da operação (idempotência ou chave), e efeito possivelmente já aplicado é um erro distinto de indisponibilidade. Porque: quem trata precisa saber se vale repetir, avisar o usuário ou abortar; perder essa informação força o chamador a inspecionar a causa.
11. **DEVERIA** permitir que o chamador teste **comportamento** do erro (ex.: "é transitório?") em vez de tipo ou valor específico do erro. Porque: comportamento é estável sob troca de implementação; tipos e valores concretos acoplam.
12. **DEVERIA** preferir **eliminar** o erro por definição da operação (semântica que cobre o caso, ou mascarar no nível baixo) a traduzi-lo e propagá-lo por várias camadas (ver [21](./21-reducao-de-casos-de-erro-por-design.md)). Porque: cada erro novo na interface é um ponto a mais de tratamento e tradução.
13. **DEVERIA** deixar passar sem tradução (apenas anotar) erros que a camada superior já entende no mesmo vocabulário, como violação de pré-condição do próprio chamador. Porque: tradução redundante só adiciona camadas de erro sem ganho de abstração.
14. **DEVERIA** limitar a profundidade de embrulhos a um por fronteira de camada. Porque: cadeias longas com a mesma mensagem repetida escondem a causa útil.
15. **EVITAR** perder o rastro ao traduzir (criar erro novo apenas com texto, sem causa). Porque: é o defeito mais comum e o mais caro de diagnosticar.
16. **EVITAR** capturar erro, registrar e continuar como se nada tivesse acontecido, salvo decisão explícita de degradar (ver [08](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md)). Porque: o chamador perde a informação de que a operação falhou.
17. **EVITAR** capturadores genéricos que traduzem qualquer erro para um único tipo "erro interno" já nas camadas baixas. Porque: apaga distinções (transitório × permanente, entrada inválida × falha) de que as camadas superiores precisam; a generalização pertence à borda.
18. **EVITAR** lançar erros de dependência para o domínio apenas para "não esconder nada". Porque: transparência total é vazamento de abstração; o diagnóstico é atendido pela causa encadeada.
19. **DEVE** converter erros de programação (violação de invariante, estado impossível) em falha rápida (ver [03](./03-fail-fast-assercoes-e-programacao-defensiva.md)), e não traduzi-los para erros de negócio. Porque: embrulhar um bug como erro esperado faz o sistema tratar como recuperável uma situação em que o estado pode estar corrompido.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A camada atual não tem nada a acrescentar e o vocabulário do erro já é o da camada superior | **Propagar** sem alteração | Embrulhar ou traduzir |
| A camada sabe contexto útil (operação, identificador) e o chamador trata o erro do mesmo tipo | **Embrulhar** com contexto, preservando causa | Traduzir |
| O erro pertence ao vocabulário de uma camada inferior (infraestrutura, dependência) e o chamador não deveria depender dele | **Traduzir** para erro do contrato da camada e encadear a causa | Propagar |
| Há mais de uma causa técnica equivalente para o mesmo significado de negócio (ex.: duas formas de "não encontrado") | **Traduzir** todas para o mesmo erro de contrato | Manter tipos separados |
| O chamador precisa decidir repetir/abortar | Traduzir **preservando a propriedade de decisão** (transitório, permanente) no erro novo | Erro genérico sem propriedade |
| O erro representa bug (invariante violada) | **Falha rápida**, sem tradução para erro de negócio | Tratar como erro esperado |
| O chamador precisa casar a causa original (caso raro e justificado) | **Expor a causa** de forma deliberada e documentar como parte do contrato | Causa opaca (padrão) |
| O erro vem de uma dependência externa | Traduzir **no adaptador**, com vocabulário local; guardar código/corpo original só como detalhe de diagnóstico | Nunca repassar o código do terceiro |
| Erro chega à borda | Consultar a **tabela única** de mapeamento; categoria padrão segura se desconhecido | Falha de configuração: proibir erro sem categoria definida |
| A mesma situação pode ser evitada redefinindo a operação (idempotente, valor neutro) | **Eliminar** o erro na interface | Manter erro e documentar |
| Já existe um ponto de tratamento/registro acima | Não registrar aqui; apenas anotar e propagar | Tratar e registrar uma vez, aqui |

> Nota (posição minoritária): parte da comunidade defende que erros de dependências nunca devem ser embrulhados de modo inspecionável e que cada pacote exponha só erros **opacos**, testados por comportamento; outra parte aceita um conjunto pequeno e documentado de erros sentinela ou tipos públicos como parte do contrato. A regra 4 adota a posição dominante (opaco por padrão, exposição deliberada e documentada). Também há quem questione "definir erros fora da existência" por entender que muitos casos excepcionais não podem ser removidos, só movidos; a regra 12 usa o princípio como preferência, não como obrigação.

## Checklist

**Ao planejar**

- [ ] Listar as camadas e, para cada fronteira, o conjunto de erros que a camada pode sinalizar (contrato de erros).
- [ ] Definir, por camada, o vocabulário de erros (poucos tipos/categorias, com propriedades de decisão).
- [ ] Decidir onde ocorre cada tradução (adaptador de dependência, fronteira do serviço, borda) e quem registra em log.
- [ ] Definir a política padrão: causa opaca; exposição de causa só por exceção documentada.
- [ ] Desenhar a tabela de mapeamento erro interno → categoria externa em um único módulo da borda, com padrão seguro.
- [ ] Mapear os erros de cada dependência externa para o vocabulário local (tabela de tradução por dependência).
- [ ] Decidir quais erros podem ser eliminados por design antes de criá-los.

**Ao revisar**

- [ ] Nenhum tipo de erro de infraestrutura ou de terceiro aparece em assinaturas ou documentação de camadas superiores.
- [ ] Toda tradução guarda a causa original (rastro e mensagem recuperáveis).
- [ ] Não há "registra e propaga" no mesmo ponto; cada erro é registrado uma única vez.
- [ ] O contexto acrescentado não repete a mensagem da causa e traz identificadores úteis.
- [ ] Nenhuma mensagem de causa, consulta, caminho interno ou rastro chega ao cliente.
- [ ] Erro desconhecido cai na categoria padrão segura, e não em sucesso nem em categoria específica.
- [ ] Erros de programação não foram convertidos em erros de negócio.
- [ ] As propriedades de decisão (transitório/permanente) sobrevivem à tradução.
- [ ] Existe teste para cada linha da tabela de mapeamento e para cada tradução de dependência (ver [22](./22-verificacao-dos-caminhos-de-erro.md)).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Camada de domínio importa tipos de erro do driver de banco ou do cliente HTTP | Traduzir no repositório/adaptador para erros do contrato do domínio |
| Cliente recebe texto de consulta, nome de tabela, caminho de arquivo ou rastro | Mapeamento único na borda que emite só categoria, código estável e mensagem da audiência |
| Mesma falha aparece 3–4 vezes nos logs, uma por camada | Registrar só no ponto de tratamento; demais camadas só propagam/anotam |
| Erro novo criado só com texto, sem causa | Encadear a causa em toda tradução |
| Mensagem final "falha ao X: falha ao Y: falha ao Z: arquivo não encontrado" repetindo termos | Cada camada acrescenta só o que sabe; evitar repetir o texto da causa |
| Um único tipo "erro interno" construído já no repositório | Manter distinções nas camadas baixas; generalizar só na borda |
| `if (erro.tipo == tipoDoTerceiro)` espalhado pelo domínio | Traduzir no adaptador; o domínio testa só o vocabulário local |
| Mapeamento de status em cada controlador/rota | Centralizar na tabela única da borda |
| Erro desconhecido vira resposta de sucesso ou categoria "não encontrado" | Padrão seguro: categoria de falha interna, registrada e alertada |
| Bug (invariante violada) embrulhado como erro "de negócio" e devolvido ao cliente | Falha rápida; fora do mapeamento de erros esperados |
| Captura ampla `catch tudo` que engole e segue | Capturar apenas o que sabe tratar; senão propagar/traduzir |
| Chamadores comparam texto da mensagem para decidir | Expor código/propriedade estável no erro; nunca decidir por texto |
| Tradução perde a informação "repetível" e o chamador sempre repete ou nunca repete | Carregar propriedade de decisão no erro traduzido |
| Erro de dependência mostrado ao usuário com o código do terceiro | Traduzir para mensagem do seu domínio; guardar o código só como diagnóstico interno |

## Exemplo agnóstico

Três camadas: repositório (acesso a dados), serviço de aplicação e borda. Pseudocódigo neutro.

```
// Contrato de erros do domínio (vocabulário próprio)
Erro DominioNaoEncontrado { recurso, id }
Erro DominioConflito      { recurso, id, motivo }
Erro DominioRejeitado     { motivo }                          // regra de negócio recusou; repetir igual não muda
Erro DominioIndisponivel  { operacao, transitorio: true }     // esta chamada comprovadamente não teve efeito
Erro DominioResultadoDesconhecido { operacao, chave }         // pode ter tido efeito: consultar pela chave ou repetir com a MESMA chave
Erro DominioInterno       { operacao }                        // bug ou falha não classificada

// Todo erro tem: causa (opcional, opaca), contexto (lista de chave=valor), propriedades de decisão.

// --- Repositório: traduz erros do mecanismo de armazenamento ---
funcao repositorio.buscarCliente(id):
    tente:
        linha = armazenamento.consultar("clientes", id)
    capture falha de armazenamento f:
        se f.ehTimeout() ou f.ehConexaoPerdida():
            lance DominioIndisponivel(operacao="buscarCliente", causa=f)   // leitura: sem efeito a desfazer
        senão:
            lance DominioInterno(operacao="buscarCliente", causa=f)
    se linha vazio:
        lance DominioNaoEncontrado(recurso="cliente", id=id)    // não é erro técnico: resultado ausente
    retorne mapear(linha)

// --- Serviço: anota contexto que só ele conhece; não traduz o que já é do domínio ---
funcao servico.atualizarEndereco(idCliente, novoEndereco):
    cliente = repositorio.buscarCliente(idCliente)     // erro de domínio atravessa
        // se precisar de contexto:
        // captura erro e -> relance anotar(erro, "ao atualizar endereço", idCliente=idCliente)
    validar(novoEndereco)                              // erro de validação: ver tópicos 12-16
    repositorio.salvar(cliente.comEndereco(novoEndereco))

// --- Cliente de dependência externa: tradução na fronteira do adaptador ---
funcao adaptadorPagamento.cobrar(pedido):
    chave = pedido.id + ":" + pedido.tentativaDeCobranca      // gravada antes da chamada; igual em toda repetição
    tente:
        resposta = terceiro.cobrar(pedido, chave)
    capture falha ao conectar f:                              // nada foi enviado
        lance DominioIndisponivel(operacao="cobrar", causa=f)
    capture falha de transporte depois do envio f:            // tempo esgotado, conexão interrompida
        lance DominioResultadoDesconhecido(operacao="cobrar", chave=chave, causa=f)
    escolha resposta.codigo:
        "OK":                    retorne ComprovanteDePagamento(...)
        "SALDO_INSUF", "LIMITE": lance DominioRejeitado(motivo="fundos_insuficientes", causa=resposta)
        "SERVICO_FORA":          lance DominioIndisponivel(operacao="cobrar", causa=resposta)   // o contrato do terceiro diz: recusado antes de processar
        padrão:                  lance DominioResultadoDesconhecido(operacao="cobrar", chave=chave, causa=resposta)
                                 // "TIMEOUT", erro interno ou código não mapeado não provam que a cobrança não ocorreu
    // o código do terceiro vive apenas na causa; o domínio nunca o lê
    // se uma chamada anterior com a mesma chave ficou desconhecida, só consulta ou resposta conclusiva a resolve;
    // um DominioIndisponivel posterior fala apenas da chamada atual

// --- Borda: tabela única, categoria padrão segura, sem vazar causa ---
TABELA_BORDA = {
    DominioNaoEncontrado -> categoria "nao_encontrado",
    DominioConflito      -> categoria "conflito",
    DominioRejeitado     -> categoria "regra_de_negocio",
    DominioIndisponivel  -> categoria "indisponivel_tentar_depois",
    DominioResultadoDesconhecido -> categoria "em_verificacao",       // não convida a refazer o pedido
    DominioInterno       -> categoria "falha_interna",
}
PADRAO = categoria "falha_interna"

funcao borda.tratar(erro):
    categoria = TABELA_BORDA.obter(tipoDe(erro)) ou PADRAO
    registrar(erro, incluindo causa, contexto e rastro, id_de_correlacao)   // único ponto de log
    retorne resposta(categoria, codigo_estavel(erro), mensagem_para_audiencia(categoria))
    // mensagem e causa originais nunca entram na resposta
```

Pontos que o exemplo ilustra: a propriedade `transitorio` sobrevive à tradução (regra 10), mas só marca a chamada que comprovadamente não teve efeito; tempo esgotado em cobrança é resultado desconhecido, com a chave que permite resolver (ver [consumo de APIs de terceiros](../integracao-e-legado/06-consumo-de-apis-de-terceiros.md)); a ausência é tratada como resultado do domínio e não como falha técnica; o código do terceiro só existe na causa; o log acontece uma única vez, na borda; erro fora da tabela cai no padrão seguro.

## Referências

**Livros**

- Joshua Bloch, *Effective Java*, 3ª ed., Item 73 ("Throw exceptions appropriate to the abstraction") — https://dev.to/kylec32/effective-java-throw-exceptions-appropriate-to-the-abstraction-1d4e — embasa: tradução de exceção na fronteira da abstração, encadeamento da causa, exceções como parte da API, não abusar da tradução e preferir não lançar (resumo detalhado por item, não o texto do livro).
- John Ousterhout, *A Philosophy of Software Design*, cap. 10 ("Define Errors Out Of Existence") — https://yingang.github.io/aposd-zh/en/ch10.html — embasa: exceções como fonte de complexidade, eliminar erros por semântica, mascarar em nível baixo e agregar tratadores (resumo por capítulo; trechos finais do capítulo não constavam na página).
- Robert C. Martin, *Clean Code*, cap. 7 (tratamento de erros: contexto nas exceções, encapsular APIs de terceiros) (não aberto: citado por conhecimento consolidado). A regra 9 (traduzir erros de terceiros no adaptador) está confirmada pelas fontes abertas acima e abaixo.

**Artigos/papers**

- Wikipedia, "Exception chaining" — https://en.wikipedia.org/wiki/Exception_chaining — embasa: definição de encadeamento, preservação da causa e do rastro entre camadas, exceções no nível de abstração do chamador.

**Blogs**

- Dave Cheney, "Don't just check errors, handle them gracefully" — https://dave.cheney.net/2016/04/27/dont-just-check-errors-handle-them-gracefully — embasa: anotar erro com contexto, tratar cada erro uma só vez (não registrar e retornar), preferir erros opacos e testar comportamento em vez de tipo, erros como API pública.
- Joe Duffy, "The Error Model" — https://joeduffyblog.com/2016/02/07/the-error-model/ — embasa: separar erros recuperáveis de bugs (falha rápida), modos de falha como parte do contrato, custo de transformar erros perdendo informação de tipo (leitura parcial: primeiros ~100 mil caracteres).

**Sites/guias de referência**

- The Go Blog, "Working with Errors in Go 1.13" — https://go.dev/blog/go1.13-errors — embasa: encadeamento com `Unwrap`, inspeção da cadeia, embrulhar expõe o erro como parte da API, não embrulhar quando expõe detalhes de implementação, converter erro estrangeiro sem permitir inspeção.
- Google, AIP-193 "Errors" — https://google.aip.dev/193 — embasa: modelo de erro com código canônico, identificador estável de motivo+domínio, metadados para valores dinâmicos, mensagens que não presumem conhecimento da implementação, verificação de permissão antes de revelar existência. A página não trata de forma específica a propagação de erros de dependências (nesse ponto, a regra 9 apoia-se em Bloch, Cheney e na prática consolidada).
