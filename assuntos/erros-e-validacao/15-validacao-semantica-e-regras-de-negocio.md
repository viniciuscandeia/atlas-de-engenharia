---
assunto: erros-e-validacao
topico: validacao-semantica-e-regras-de-negocio
resumo: "Como validar o que vai além da forma: coerência entre campos, regras dependentes de contexto, de estado e de serviços externos, a janela entre verificar e agir, e a distinção entre rejeição de negócio e entrada malformada."
quando_ler: "ao implementar uma regra que precisa de dados além do próprio payload (existência, unicidade, saldo, transição de estado, serviço externo) ou ao decidir onde uma regra de negócio deve morar"
relacionados: [erros-e-validacao/12-fundamentos-de-validacao-e-camadas, erros-e-validacao/13-validacao-de-forma-e-parsing-na-fronteira, erros-e-validacao/16-acumulacao-e-relato-de-erros-de-validacao, erros-e-validacao/17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento, erros-e-validacao/02-taxonomia-de-erros, erros-e-validacao/08-pontos-de-tratamento-e-estrategias-de-recuperacao, banco-de-dados/INDICE, concorrencia-e-estado, design-de-codigo, seguranca-por-design, identidade-e-acesso]
---
# Validação semântica e regras dependentes de estado

## Conceitos

**Três níveis que não se confundem.**

- **Validação de forma (sintática):** a entrada tem a estrutura, os tipos, os tamanhos e o formato esperados. Decide-se olhando só o próprio dado. Ver [Validação de forma e parsing na fronteira](./13-validacao-de-forma-e-parsing-na-fronteira.md).
- **Validação semântica:** a entrada, já bem formada, faz sentido. Subdivide-se em cinco famílias, da mais barata à mais cara:
  1. *Intrínseca ao valor:* o valor pertence ao domínio do conceito (percentual entre 0 e 100, data de nascimento não futura, dígito verificador correto).
  2. *Coerência interna (entre campos):* campos que só têm sentido juntos (início <= fim, moeda compatível com o valor, país compatível com o formato do documento, "se o tipo é X então o campo Y é obrigatório").
  3. *Dependente de contexto de quem chama:* a mesma entrada é válida para um chamador e inválida para outro (limite por perfil, janela de operação por região, canal de origem). Aqui o contexto é parâmetro da regra, e não propriedade do objeto.
  4. *Dependente de estado:* a regra consulta o que o sistema sabe agora (a entidade referenciada existe, o identificador ainda não foi usado, há saldo, o pedido está em um estado que admite cancelamento, a transição é permitida). O resultado pode mudar sem que a entrada mude.
  5. *Dependente de serviço externo:* o estado relevante mora em outro sistema (cadastro de terceiros, antifraude, cálculo de frete, verificação de endereço).
- **Regra de negócio:** política da organização expressa como condição sobre o domínio. Toda validação semântica é regra de negócio; nem toda regra de negócio é validação (cálculo de preço, escolha de fluxo, derivação de campo não são validar).
- **Invariante:** condição que o modelo deve manter verdadeira **sempre**, em qualquer estado observável, dentro da sua fronteira de consistência. Invariante é do modelo; validação é da operação. Violar invariante é bug ou corrupção; falhar uma validação é uso normal do sistema.

**Validade é contextual.** Um objeto não é "válido" ou "inválido" de forma absoluta: é válido *para uma ação* (aceitar o pedido, faturar, cancelar, persistir um rascunho). Um método único `isValid` esconde essa dependência e induz a ou rejeitar rascunhos legítimos ou deixar passar estados inaceitáveis para ações mais exigentes. Modele a pergunta como "esta entrada/entidade é aceitável para a ação A, neste contexto, neste estado?".

**Rejeição de negócio não é entrada malformada.**

| Aspecto | Malformada (forma) | Rejeição de negócio (semântica) |
|---|---|---|
| Causa | O dado não está no formato/tipo/limite | O dado é legível, mas a regra não permite |
| Depende de estado? | Não | Frequentemente |
| Repetir a mesma requisição | Falha sempre igual | Pode passar depois (saldo, estado) ou nunca (regra permanente) |
| Culpado | Cliente que montou a requisição errada | Situação do negócio; o cliente pode precisar agir no mundo, não no código |
| Código/categoria | Erro de requisição inválida | Erro de regra violada, com código de domínio estável |
| Quem deve tratar | Desenvolvedor do cliente | Usuário ou processo do cliente |

Essa distinção deve aparecer no tipo/código do erro (ver [Taxonomia de erros](./02-taxonomia-de-erros.md) e [Design de tipos, hierarquias e códigos de erro](./06-design-de-tipos-e-codigos-de-erro.md)): quem consome decide retry, correção do input ou ação humana a partir dela.

**Pré-condição, invariante e checagem de entrada.** Uma operação do modelo declara pré-condições (por exemplo "só se pode entregar um pedido que está pago e ainda não entregue"). Chamar a operação com a pré-condição violada é erro de programação do chamador (o chamador deveria ter consultado antes); a **consulta** da pré-condição fica exposta ao chamador como função sem efeito colateral, para uso pela interface e pela camada de aplicação. Isso separa *perguntar* de *fazer*.

**Pureza versus completude.** Três propriedades concorrem quando uma regra precisa de dados que o modelo não carrega (unicidade, existência em outro agregado): manter todas as regras dentro do modelo (completude), manter o modelo sem acesso a I/O (pureza) e não carregar dados em excesso (desempenho). Só se mantêm duas. A posição dominante em modelagem rica é sacrificar completude de forma controlada, em vez de dar acesso a I/O ao modelo, ou então estruturar a operação como *ler, decidir, gravar*.

## Regras

1. **DEVE** classificar cada regra por **o que ela precisa saber** (só o valor; outros campos; contexto do chamador; estado local; estado de outro agregado; sistema externo) antes de decidir onde ela mora. Porque: o ponto de implementação, o custo e o modo de falha decorrem dessa dependência.
2. **DEVE** executar validação de forma antes da semântica e a semântica barata antes da cara (valor, campos, contexto, estado local, estado remoto, externo). Porque: evita consultas desnecessárias e impede que dados malformados cheguem a regras que presumem forma correta.
3. **DEVE** manter regras intrínsecas ao valor e as invariantes no próprio tipo/modelo (construtor, operação de mudança de estado), de modo que um valor inválido não exista. Porque: quem recebe o objeto não precisa revalidar e a regra não pode ser esquecida por um novo caminho de entrada.
4. **DEVE** tratar a checagem feita antes da operação como **otimização e mensagem amigável**, e a garantia final como responsabilidade de um mecanismo atômico no momento de efetivar (restrição no armazenamento, escrita condicional, bloqueio, versão). Porque: entre verificar e agir o estado pode mudar (janela de verificação e uso); checar antes sem garantir atomicamente depois produz violações raras e difíceis de reproduzir. Mecanismos em [banco-de-dados](../banco-de-dados/INDICE.md) e [concorrencia-e-estado](../concorrencia-e-estado/).
5. **DEVE** mapear a violação detectada pelo mecanismo atômico (conflito de unicidade, versão desatualizada, linha não afetada) para o **mesmo erro de negócio** que a checagem prévia emitiria. Porque: para o chamador, "já existe" é "já existe", seja detectado cedo ou na efetivação; vazar erro técnico de armazenamento quebra o contrato.
6. **DEVE** expressar transições de estado como tabela explícita (estado de origem, evento, estado de destino, condições) e rejeitar transições não listadas com erro de domínio que carrega estado atual e evento tentado. Porque: transição inválida é o erro semântico mais comum em ciclo de vida e precisa ser testável e diagnosticável.
7. **DEVE** tornar o contexto do chamador um **parâmetro explícito** da regra (perfil, canal, região, horário de referência, tenant), nunca lido de estado global ou ambiente. Porque: regras com contexto implícito são intestáveis e não reproduzíveis. A decisão de *quem pode* fazer a ação é autorização, tratada em [identidade-e-acesso](../identidade-e-acesso/); aqui entra só o que muda o significado da regra de negócio.
8. **DEVE** receber o relógio e outras fontes não determinísticas por parâmetro ou dependência injetada em regras que dependem do tempo. Porque: sem isso a regra não é testável em limites (virada de dia, fuso).
9. **DEVE** tratar regras que dependem de serviço externo com política explícita para as quatro saídas: *aprovado*, *reprovado*, *indeterminado* (lento, indisponível, resposta inválida) e *aprovado com ressalva*. Porque: confundir "não consegui verificar" com "reprovado" ou com "aprovado" gera falsos bloqueios ou furos; a escolha entre abrir ou fechar em caso de indeterminado é decisão de negócio e deve estar registrada por regra (ver [Pontos de tratamento e estratégias de recuperação](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md)).
10. **DEVE** aplicar limite de tempo, e não só retentativa, às chamadas externas usadas em validação síncrona, e escolher entre rejeitar com erro retentável, aceitar de forma pendente ou degradar. Porque: validação síncrona presa em dependência lenta derruba a capacidade do próprio serviço.
11. **DEVERIA** aceitar a operação em estado **pendente de verificação** e concluir a validação externa de forma assíncrona quando o serviço externo é lento (horas, revisão humana) ou instável, com estado e compensação definidos para o caso de reprovação posterior. Porque: o resultado da verificação passa a ser um evento do ciclo de vida, não um bloqueio de requisição.
12. **DEVERIA** concentrar cada regra em **um único lugar de definição** e compor regras por combinadores (e, ou, não) sobre predicados nomeados, em vez de espalhar `if` equivalentes pelos fluxos. Porque: regra duplicada diverge; regra nomeada vira vocabulário do negócio, testável isoladamente.
13. **DEVERIA** separar a regra (decide e explica) da orquestração (busca dados, chama a regra, persiste): a regra recebe os dados já carregados e devolve veredicto com motivo. Porque: regra pura testa sem infraestrutura e o custo de I/O fica visível em um só lugar.
14. **DEVERIA** devolver, para cada regra violada, **código estável, campo(s) envolvido(s) e dados do contexto necessários para agir** (limite, valor atual, estados permitidos), sem expor dados que o chamador não pode ver. Porque: permite correção sem adivinhação e tradução por audiência ([Mensagens de erro por audiência](./19-mensagens-de-erro-por-audiencia.md)).
15. **DEVERIA** distinguir regras que **bloqueiam** de regras que apenas **avisam** (ou exigem confirmação explícita). Porque: nem toda inconsistência deve impedir a operação; bloquear por tudo faz o usuário contornar o sistema.
16. **EVITAR** que o objeto de domínio passe por estado inválido para depois ser "validado" por método posterior (modelo que aceita tudo e expõe `isValid`). Porque: quebra a fronteira de consistência e deixa janela em que código usa o objeto inválido.
17. **EVITAR** colocar regra de negócio no controlador/camada de transporte ou em esquema de validação declarativo genérico quando ela precisa de estado. Porque: conhecimento de domínio vaza da camada que deveria guardá-lo e fica duplicado entre pontos de entrada.
18. **EVITAR** que o modelo de domínio acesse diretamente repositório, rede ou relógio para validar. Porque: contamina a parte mais complexa e mais testada do sistema com I/O; prefira o modelo ler dados já carregados.
19. **EVITAR** reportar na resposta pública se um identificador "existe" quando isso revela informação sensível (enumeração de contas). Porque: a validação de existência e unicidade pode ser oráculo de enumeração; ver [seguranca-por-design](../seguranca-por-design/).

## Decisões

| Se a regra depende de | Onde implementar | Observação |
|---|---|---|
| Só do valor | Tipo/construtor do valor (parse, não validate) | Valor inválido não existe; ver [Fundamentos de validação](./12-fundamentos-de-validacao-e-camadas.md) |
| De outros campos da mesma entidade | Construtor/operação da entidade ou tipo composto | Se vale em todo estado, é invariante; se vale só para uma ação, é pré-condição da ação |
| De vários campos do payload antes de existir entidade | Tipo de comando/entrada com construtor próprio | Reporte todos os campos em conflito ([Acumulação e relato](./16-acumulacao-e-relato-de-erros-de-validacao.md)) |
| Do contexto do chamador (não autorização) | Regra pura com o contexto como parâmetro | Autorização fica em [identidade-e-acesso](../identidade-e-acesso/) |
| Do estado do próprio agregado | Operação do agregado (pré-condição + consulta `pode_x`) | Transição inválida vira erro de domínio |
| De outro agregado ou de coleção (existência, unicidade, saldo global) | Camada de aplicação lê, passa os dados à regra pura; garantia final atômica na gravação | Alternativa: serviço de domínio recebendo dados já lidos |
| De unicidade ou integridade referencial | Checagem prévia para mensagem + restrição no armazenamento como garantia | Detalhes de restrições em [banco-de-dados](../banco-de-dados/INDICE.md); aqui só o mapeamento do erro |
| De saldo/estoque/limite compartilhado | Escrita condicional atômica ("subtrair se saldo >= valor") ou bloqueio | Verificar antes e subtrair depois, separados, é corrida |
| De serviço externo, resposta em milissegundos e disponibilidade alta | Chamada síncrona com limite de tempo e política para "indeterminado" | Cache curto quando o dado externo muda pouco e o risco permite |
| De serviço externo lento, instável ou com revisão humana | Aceitar como pendente; validar assíncrono; compensar | Modele o estado "em verificação" no ciclo de vida |
| De regra que muda com frequência por negócio | Regra como dados/configuração versionada, avaliada por motor simples | Só se a variabilidade for real; versão da regra aplicada deve ser registrada |
| Mesma regra necessária em cliente e servidor | Servidor é autoridade; cliente replica só para resposta rápida | Ver [Consistência das regras entre cliente, servidor e armazenamento](./17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento.md) |
| Rascunho ou salvamento parcial permitido | Validar por ação (salvar rascunho vs enviar) | Evita um único `isValid` para ações com exigências diferentes |

> Nota (posição minoritária): parte da literatura de modelagem tática defende injetar um serviço de consulta no modelo (ou passar uma especificação que consulta o repositório) para manter todas as regras no domínio. A posição dominante em prática recente, adotada aqui, prioriza modelo sem I/O e aceita que a checagem dependente de estado externo ao agregado fique na camada de aplicação, desde que a regra em si permaneça uma função nomeada e a garantia final seja atômica.

> Nota (posição minoritária): para interfaces de edição de formulários (CRUD), alguns autores consideram aceitável deixar a validação por campo na camada de aplicação por ser mais simples de mapear para a tela, aceitando o vazamento de regra. Adote isso só quando o modelo for essencialmente de dados, sem comportamento; em modelo orientado a tarefas, use pré-condição com consulta.

## Checklist

**Ao planejar**

- [ ] Cada regra foi classificada por dependência (valor, campos, contexto, estado local, outro agregado, externo).
- [ ] Está decidido, por regra, se ela é invariante (sempre) ou pré-condição de uma ação (só nessa ação).
- [ ] Tabela de transições de estado das entidades com ciclo de vida está escrita, incluindo as proibidas e o erro de cada uma.
- [ ] Para cada checagem de estado, existe o mecanismo atômico que a garante no momento de efetivar.
- [ ] O erro da efetivação (conflito, versão) é mapeado para o mesmo erro de negócio da checagem prévia.
- [ ] Cada serviço externo usado na validação tem limite de tempo, política para "indeterminado" (abrir ou fechar) e decisão síncrono vs pendente.
- [ ] Está definido o código de erro estável de cada rejeição de negócio e como difere de entrada malformada.
- [ ] Relógio e contexto do chamador são parâmetros, não globais.
- [ ] Está definido quais regras bloqueiam e quais só avisam.

**Ao revisar**

- [ ] Nenhuma regra de estado depende apenas de "consultar e depois gravar" sem garantia atômica.
- [ ] Mesma regra não aparece reimplementada em mais de um fluxo.
- [ ] O modelo não chama repositório/rede/relógio; a camada de aplicação carrega e entrega os dados.
- [ ] Respostas de erro de negócio trazem código, campo e dados para agir, sem vazar informação indevida.
- [ ] Falha ou lentidão do serviço externo não é tratada como aprovação nem como reprovação silenciosa.
- [ ] Existem testes para cada transição proibida, para a corrida (duas operações concorrentes) e para o serviço externo indisponível.
- [ ] Nenhum `isValid` único é usado para ações com exigências diferentes.
- [ ] Mensagens de existência/unicidade não permitem enumeração.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Checagem "existe?" seguida de inserção sem restrição no armazenamento; duplicatas aparecem sob carga | Garantia atômica na gravação e mapeamento do conflito para erro de negócio |
| Leitura de saldo, cálculo na aplicação e escrita separada; saldo negativo em concorrência | Escrita condicional atômica ou bloqueio; checagem prévia só para mensagem |
| Entidade com `isValid()` chamado "depois" por quem lembra | Operações com pré-condição; construção impossível de estado inválido |
| `if` do mesmo limite em controlador, serviço e job | Regra nomeada única, compartilhada |
| Regra que lê o relógio ou variável global dentro da condição | Relógio e contexto por parâmetro |
| Timeout do serviço externo vira erro interno genérico e o usuário repete sem fim | Política "indeterminado": erro retentável distinto, ou aceitar como pendente |
| Falha do antifraude tratada como "aprovado" por padrão, sem decisão de negócio registrada | Política explícita por regra, registrada e auditável |
| Entrada correta rejeitada com o mesmo código de campo malformado | Códigos separados: forma, regra violada, estado incompatível |
| Mensagem "estado inválido" sem dizer estado atual nem transições permitidas | Erro de transição com estado atual, evento e alternativas |
| Validação semântica executada antes da de forma, com exceções internas por campo nulo | Forma primeiro; regras semânticas presumem tipos corretos |
| Rejeitar salvamento de rascunho por regras que só valem para envio | Validação por ação |
| Validação de existência permite descobrir quais contas existem | Resposta uniforme e limitação de taxa; ver segurança |
| Motor de regras genérico para três condições estáveis | Funções simples; configuração só quando a variação for real |
| Retentativa agressiva de validação externa sobrecarrega o terceiro | Limite de tempo, disjuntor e cache curto; ver [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/) |

## Exemplo agnóstico

Operação "reservar quantidade de um item para um pedido", com regras de todos os níveis.

```
// 1. Forma (fronteira): converte entrada em comando tipado
comando = parseReservar(entrada)              // falha -> ENTRADA_MALFORMADA

// 2. Coerência interna do comando
se comando.dataInicio > comando.dataFim:
    erro(REGRA, "periodo_invalido", campos=[dataInicio, dataFim])

// 3. Orquestração (camada de aplicação): lê, decide com função pura, grava
funcao reservar(comando, contexto):
    existente = repositorio.buscarReservaAtiva(comando.pedidoId, comando.itemId)
    se existente != nulo: retornar respostaDaRepeticao(existente, comando)   // atalho; a garantia está no passo 5

    item    = repositorio.buscar(comando.itemId)
    se item == nulo: erro(REGRA, "item_inexistente")            // existência

    pedido  = repositorio.buscarPedido(comando.pedidoId)
    // regra pura: estado do pedido + contexto do chamador, tudo por parâmetro
    veredito = regras.podeReservar(pedido, item, comando, contexto, agora=relogio.agora())
    se veredito.reprovado:
        erro(REGRA, veredito.codigo, dados=veredito.dados)       // ex.: pedido_cancelado

    // 4. Serviço externo, fora da transação, com limite de tempo e política explícita
    r = antifraude.avaliar(pedido, limiteTempo=800ms)
    escolha r:
        reprovado      -> erro(REGRA, "reprovado_antifraude")
        indeterminado  -> situacao = PENDENTE_DE_VERIFICACAO     // o fluxo segue: reserva agora, conclui depois
        aprovado       -> situacao = CONFIRMADA

    q = comando.quantidade
    // 5. Efetivação: uma só unidade atômica; qualquer erro desfaz tudo
    atomico:
        // a reserva vem primeiro: repetição para aqui, antes de mexer no estoque
        nova = inserir reserva(pedido.id, item.id, q, situacao)  // restrição única: pedido + item, entre reservas ativas
            em conflito de unicidade: desfazer; retornar respostaDaRepeticao(
                repositorio.buscarReservaAtiva(pedido.id, item.id), comando)

        // o pedido validado no passo 3 ainda é o mesmo? cancelamento concorrente também muda a versão
        afetadas = "atualizar pedido set versao = versao + 1 onde id = :p e versao = :versaoLida"
        se afetadas == 0: erro(CONFLITO, "pedido_alterado")       // retentável: refazer reservar() desde a leitura, com limite

        afetadas = "atualizar estoque set reservado = reservado + :q
                    onde item = :id e (total - reservado) >= :q"
        se afetadas == 0: erro(REGRA, "estoque_insuficiente")

        se situacao == PENDENTE_DE_VERIFICACAO:
            inserir tarefa_pendente(reavaliarAntifraude, nova.id) // na mesma unidade: não existe tarefa sem reserva
    retornar nova

// Repetição após tempo esgotado recebe a reserva já feita; pedido diferente para o mesmo item é erro de negócio
funcao respostaDaRepeticao(existente, comando):
    se existente == nulo: erro(CONFLITO, "reserva_alterada")      // removida entre o conflito e a leitura: refazer
    se existente.quantidade == comando.quantidade: retornar existente
    erro(REGRA, "reserva_ja_existente")

// reavaliarAntifraude: aprovado -> CONFIRMADA; reprovado -> cancela a reserva e devolve o estoque, numa unidade atômica
// condicionada à situação ainda ser PENDENTE_DE_VERIFICACAO (executar duas vezes não devolve estoque duas vezes)

// Transição de estado do pedido como tabela
transicoes = {
  (RASCUNHO,       enviar)   -> ENVIADO,
  (ENVIADO,        pagar)    -> PAGO,
  (ENVIADO,        cancelar) -> CANCELADO,
  (PAGO,           entregar) -> ENTREGUE,
  (PAGO,           cancelar) -> CANCELADO   // com estorno
}
funcao aplicar(pedido, evento):
    destino = transicoes[(pedido.estado, evento)]
    se destino == nulo:
        erro(REGRA, "transicao_invalida", dados={estado: pedido.estado, evento, permitidos: eventosDe(pedido.estado)})
    retornar pedido.com(estado=destino)
```

## Referências

**Livros**

- Dan Bergh Johnsson, Daniel Deogun e Daniel Sawano, *Secure by Design*, cap. 4 (validação em cinco verificações: origem, tamanho, léxico, sintaxe e semântica; contratos fail fast e invariantes em construtores) — https://livebook.manning.com/book/secure-by-design/chapter-4/ — embasa: ordem barata-para-cara da validação, invariantes no construtor, semântica como última verificação. (Aberto apenas o sumário do capítulo; o texto das seções não foi acessado, o restante do conteúdo vem de conhecimento consolidado; página do livro: https://www.manning.com/books/secure-by-design)
- Eric Evans, *Domain-Driven Design*, caps. sobre Specification e Domain Services (não aberto: citado por conhecimento consolidado) — embasa: regra como predicado nomeado e composível, serviço de domínio; confirmado de forma complementar pelas fontes de blog abaixo.
- Scott Wlaschin, *Domain Modeling Made Functional*, caps. de workflows, dependências e erros (não aberto: citado por conhecimento consolidado) — embasa: validação em fronteira, dependências externas explícitas, modelagem de lentidão de serviço externo; a posição de separar domínio puro e borda com I/O é confirmada por Khorikov abaixo.

**Artigos/papers**

- Sem fonte deste tipo aberta nesta pesquisa.

**Blogs**

- Vladimir Khorikov, "Validation and DDD", Enterprise Craftsmanship — https://enterprisecraftsmanship.com/posts/validation-and-ddd/ — embasa: diferença entre validação e invariante, quatro formas de colocar validação, pré-condição com consulta separada da operação, trade-off tarefa vs formulário.
- Vladimir Khorikov, "Domain model purity and completeness", Enterprise Craftsmanship — https://enterprisecraftsmanship.com/posts/domain-model-purity-completeness/ — embasa: trilema pureza, completude e desempenho; regras de unicidade fora do modelo; "ler, decidir, gravar".
- Martin Fowler, "ContextualValidation", martinfowler.com — https://martinfowler.com/bliki/ContextualValidation.html — embasa: validade depende da ação, evitar `isValid` único, perguntar se a falha deve impedir a ação.

**Sites/guias de referência**

- MITRE, CWE-367 Time-of-check Time-of-use (TOCTOU) Race Condition — https://cwe.mitre.org/data/definitions/367.html — embasa: janela entre verificação e uso, mitigação por bloqueio aplicado antes da checagem, redução da janela e reverificação.
