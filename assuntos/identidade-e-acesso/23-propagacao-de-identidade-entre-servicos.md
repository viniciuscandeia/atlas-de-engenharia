---
assunto: identidade-e-acesso
topico: propagacao-de-identidade-entre-servicos
resumo: "Como a identidade do usuário final e a do serviço chamador atravessam uma cadeia de chamadas: repasse versus troca de token, token interno emitido na borda, delegação versus personificação, atores encadeados, fluxos assíncronos e autorização em cada salto."
quando_ler: "ao desenhar chamadas entre serviços internos que precisam saber quem é o usuário, ao decidir se repassa o token recebido, ou ao levar identidade para filas e tarefas em segundo plano"
relacionados: [identidade-e-acesso/10-tokens-de-acesso, identidade-e-acesso/13-autorizacao-delegada, identidade-e-acesso/20-arquitetura-de-decisao-de-autorizacao, identidade-e-acesso/22-identidade-de-cargas-de-trabalho, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais, identidade-e-acesso/27-acesso-privilegiado-e-governanca-de-acessos]
---
# Propagação de identidade e delegação entre serviços

## Conceitos

**Duas identidades em toda chamada interna.** Numa cadeia de chamadas existem sempre dois principais distintos: o **sujeito** (quem pediu: usuário final ou sistema de origem) e o **ator** (quem está chamando agora: o serviço). Possuir o contexto do sujeito não prova a identidade do ator. Todo desenho de propagação precisa responder separadamente: "quem é o ator?" (autenticação do serviço, ver [Identidade de cargas de trabalho](./22-identidade-de-cargas-de-trabalho.md)) e "em nome de quem ele age?" (contexto do sujeito, tema deste tópico).

**Propagar** é fazer o contexto do sujeito acompanhar a requisição por todos os saltos, de modo que cada serviço consiga tomar sua própria decisão de autorização. Não é o mesmo que autenticar o usuário (ver [Fundamentos de identidade e acesso](./01-fundamentos-de-identidade-e-acesso.md)) nem emitir o token de acesso original (ver [Tokens de acesso e de identidade](./10-tokens-de-acesso.md)).

**Quatro formas de propagar** (do mais simples ao mais robusto):

1. **Repasse do token externo.** O serviço reenvia o mesmo token que recebeu do cliente. Simples; todo serviço que o recebe passa a ser um ponto de vazamento de uma credencial portável e com audiência ampla.
2. **Asserção do serviço chamador.** O serviço extrai atributos do usuário e os reenvia num cabeçalho ou documento próprio, assinado por ele. A assinatura prova quem enviou, não que ele tem o direito de afirmar aquela identidade; qualquer serviço comprometido pode mentir sobre o usuário.
3. **Troca de token.** O serviço apresenta o token do sujeito a um emissor central (serviço de emissão de tokens) e recebe outro, com **audiência restrita** ao destino, escopo reduzido e, se for o caso, com a identidade do ator registrada junto com a do sujeito.
4. **Token interno normalizado emitido na borda.** Na entrada do sistema, um componente valida a credencial externa (de qualquer tipo) e obtém de um emissor interno um token de vida curta, assinado, no formato único que os serviços internos entendem. O token externo **nunca atravessa a borda**. Os serviços internos desconhecem os mecanismos externos de autenticação.

**Delegação versus personificação.**

- *Delegação*: o ator mantém a própria identidade e age como representante do sujeito. As duas identidades constam do token; a trilha de auditoria diz "serviço A, em nome de Maria".
- *Personificação*: o ator recebe os direitos do sujeito e fica indistinguível dele naquele contexto. A trilha diz apenas "Maria". Perde-se a capacidade de saber qual serviço agiu e de limitar o que serviços podem fazer.
- Nenhum dos dois se aplica quando o serviço age por conta própria (tarefa de sistema, sem usuário): então a identidade é só a do serviço.

**Cadeia de atores.** Quando A chama B e B chama C, o token de C pode registrar a sequência de atores aninhada (mais recente por fora). Para **decisão de acesso**, considera-se o sujeito e o ator corrente; os atores anteriores servem a auditoria e diagnóstico.

**Redução monotônica de privilégio.** A cada salto o token pode ser trocado por outro com audiência, escopo e prazo iguais ou menores, nunca maiores. O emissor aplica o limite; o pedido de um token "mais restrito" pelo serviço não substitui a imposição pelo emissor.

**Delegado confuso.** Um serviço com muitos privilégios é induzido por um chamador com poucos a usar a autoridade do serviço em benefício do chamador. A causa é verificar a permissão do programa e não a do solicitante, deixando a designação do recurso (id, caminho) viajar sem a autoridade que a acompanha. Em microsserviços aparece quando o serviço interno confia no gateway ou em qualquer chamador interno e usa credencial própria para acessar o recurso pedido.

**Confiança implícita no perímetro (antipadrão).** Supor que "quem chega pela rede interna é legítimo e o contexto de usuário que traz é verdadeiro". Um único serviço comprometido passa a agir como qualquer usuário. O modelo moderno é: nenhuma confiança mútua derivada de rede; cada serviço autentica o chamador e valida o contexto do sujeito; o perímetro continua como camada complementar, não como controle único.

**Assíncrono.** Em fila ou tarefa agendada o token original pode expirar antes do consumo. Alternativas: carregar o contexto (não o token) assinado na mensagem; trocar por token de delegação no momento do consumo; ou emitir uma **alça de delegação** restrita (escopo, audiência e número de renovações limitados), vinculada ao serviço executor, que permite obter novos tokens sem o usuário presente. Ver seção Decisões.

## Regras

1. **DEVE** autenticar o serviço chamador independentemente do contexto de usuário. Porque: o contexto do usuário não prova quem está chamando; sem isso, qualquer processo na rede que conheça um token age como o usuário.
2. **DEVE** distinguir no token interno o sujeito (quem pediu) do ator (quem chama). Porque: a política e a auditoria dependem dessa distinção; sem ela, não há como limitar o que serviços fazem em nome de usuários nem responder "qual serviço executou isto".
3. **DEVE** autorizar a ação e o recurso em cada serviço, em cada salto, com base no sujeito, no ator e no objeto acessado. Porque: assinatura válida prova integridade, não concede permissão; verificação só no gateway não garante a operação a jusante.
4. **DEVE** validar, em todo token recebido: assinatura, algoritmo permitido, emissor confiável, **audiência igual ao próprio serviço**, tipo de token, validade. Porque: aceitar "qualquer token assinado pelo emissor" permite confusão de audiência e de tipo.
5. **DEVE** rejeitar a requisição quando o contexto de identidade estiver ausente, inválido ou não puder ser verificado. Porque: falhar aberto converte indisponibilidade do emissor em escalada de privilégio.
6. **DEVE** terminar a autenticação externa na borda e não deixar tokens externos (nem refresh, nem credenciais primárias) entrarem na malha interna. Porque: reduz a superfície de vazamento e isola os serviços internos de mudanças nos mecanismos externos.
7. **DEVE** remover, na borda, qualquer cabeçalho de identidade interno enviado pelo cliente e impedir que clientes contornem o proxy. Porque: caso contrário o cliente forja o contexto que o interior confia.
8. **DEVE** emitir tokens internos com vida curta (minutos ou menos), audiência restrita e escopo mínimo. Porque: o token interno é portável e não resistente a replay; vida curta limita a janela de abuso.
9. **DEVE** garantir que cada troca só reduza ou mantenha privilégios, e que o emissor imponha isso (identificador da transação, sujeito e audiência de domínio imutáveis). Porque: um serviço comprometido não pode ampliar o que recebeu.
10. **DEVE** autenticar o solicitante e autorizar a troca no emissor (quais serviços podem agir por quais sujeitos, para quais destinos). Porque: troca sem autenticação do cliente deixa qualquer portador de token comprometido trocá-lo por outros.
11. **DEVE** manter separados os privilégios de emissão e de verificação de tokens internos. Porque: serviços de aplicação que só verificam não podem virar emissores de identidade.
12. **DEVE** para fluxos assíncronos reavaliar a autorização no momento da execução, com as permissões atuais do sujeito. Porque: a permissão capturada na enfileiração pode ter sido revogada horas antes.
13. **DEVE** tratar credencial de delegação de longa duração como segredo de alto valor: vinculada ao serviço executor (não ao portador), com audiência e escopo fixos e não ampliáveis, número de renovações limitado, uma por tarefa. Porque: é o equivalente a um refresh token; vazada, dá acesso sem o usuário.
14. **DEVERIA** preferir token interno emitido na borda (ou troca por salto com audiência restrita) ao repasse do token externo. Porque: o repasse amplia pontos de vazamento e exige audiência ampla.
15. **DEVERIA** usar identidade do serviço baseada em prova de posse de chave (autenticação mútua de transporte ou token vinculado ao remetente) em vez de segredo compartilhado. Porque: elimina o chamador-por-conhecer-um-token.
16. **DEVERIA** enviar ao receptor apenas os atributos de que ele precisa e preferir identificadores pseudônimos. Porque: claims podem conter dado pessoal; assinatura não dá confidencialidade.
17. **DEVERIA** carregar o nível e o método de autenticação do usuário (e se houve elevação) no token interno. Porque: serviços sensíveis precisam exigir nível mínimo sem reconsultar a borda (ver [Autenticação adaptativa, elevação e reautenticação](./08-autenticacao-adaptativa-e-reautenticacao.md)).
18. **DEVERIA** registrar em logs o identificador da transação, o sujeito e o ator, e nunca o token completo. Porque: permite auditoria e correlação sem criar um repositório de credenciais (propagação de contexto de rastreamento: ver [observabilidade-e-operacao](../observabilidade-e-operacao/)).
19. **EVITAR** usar a credencial própria do serviço para ler/escrever o recurso quando a ação nasce de um usuário, sem verificar o direito do usuário ao recurso. Porque: é o delegado confuso.
20. **EVITAR** aceitar o contexto de usuário apenas por vir de rede interna, de um gateway ou de um chamador assinado. Porque: um serviço comprometido ou um proxy contornado emite qualquer usuário.
21. **EVITAR** ampliar a audiência do token do cliente só para o repasse funcionar. Porque: a restrição de audiência é o que limita o impacto de um vazamento.
22. **EVITAR** guardar token de acesso, refresh token ou credencial primária do usuário em mensagens de fila, bancos de tarefas ou logs. Porque: filas e bancos são lidos por muitos componentes e duram mais que a sessão.
23. **EVITAR** personificação onde delegação serve. Porque: personificar apaga o ator da trilha e remove a capacidade de limitar serviços.
24. **EVITAR** devolver token ou asserção interna em respostas ao cliente. Porque: expõe um credencial interna e revela a estrutura interna.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há um único tipo de credencial externa, poucos serviços, todos no mesmo perfil de validação e o token é destinado a eles | Repasse do token externo, com cada serviço validando audiência | Token interno emitido na borda |
| Existem vários mecanismos externos (cookie, token móvel, token de parceiro) alimentando os mesmos serviços | Token interno normalizado na borda; serviços internos só validam ele | Troca por salto, se os tipos externos forem poucos |
| O destino precisa de audiência ou escopo distintos, ou a política exige ver o ator | Troca de token no emissor central, por salto, com delegação explícita | Reutilizar o token interno do domínio (propagação sem alteração) |
| Domínio de confiança grande, muitos saltos, latência sensível | Token interno de vida curta, propagado sem alteração dentro do domínio, com substituição restrita (só reduz) pelo emissor | Troca por salto, aceitando dependência e custo do emissor |
| Serviço precisa pedir a outro algo com atributos do usuário | Reenvie o token interno do emissor; o receptor autoriza com sujeito+ator | Se só houver asserção do serviço, restrinja a casos pontuais e a atributos de baixo risco |
| A ação nasce de usuário e o serviço tem privilégio maior que ele | Autorize o direito do usuário ao recurso (use a identidade do sujeito na consulta ou verifique-a) | Nunca confie só na permissão do serviço |
| Tarefa em segundo plano curta (segundos a poucos minutos), mensagem consumida logo | Mensagem carrega o contexto do sujeito e um token interno de vida curta; consumidor valida | Trocar no consumo |
| Tarefa assíncrona que roda horas depois ou é agendada, com usuário ausente | Carregar na mensagem apenas o identificador do sujeito e o escopo permitido; no consumo o serviço executor obtém token por troca/alça de delegação restrita, reavaliando política e o estado atual do sujeito | Se não houver mecanismo de alça: reautenticar o usuário no momento da execução ou tratar como ação de sistema (identidade só do serviço) e reautorizar com os dados da mensagem |
| Ação de sistema sem usuário (lote, manutenção) | Identidade só do serviço, com permissões mínimas próprias; registrar quem a disparou como dado da tarefa, não como identidade | Nunca fabricar contexto de usuário |
| Contexto de identidade precisa ir em mensagem e o consumidor confia no broker | Assinar o contexto (integridade, emissor autorizado, destinatário, prazo) e validar no consumo | Não propagar identidade pela mensagem; reconsultar a origem |
| Operadores humanos precisam agir como o usuário | Fora deste tópico: ver [Acesso privilegiado e governança de acessos](./27-acesso-privilegiado-e-governanca-de-acessos.md) | — |

> Nota (posição minoritária): parte dos autores aceita a asserção assinada pelo serviço chamador (cabeçalho de identidade com integridade protegida por chave compartilhada) quando só uns poucos serviços têm permissão de modificá-la e a confiança vem de ela ser gerada na borda. É o que fazem grandes plataformas de streaming; a posição dominante, em guias de segurança, é preferir emissor designado e token verificável, restringindo asserção de serviço a casos pontuais. Outra minoria defende credenciais atenuáveis (capabilities encadeadas por assinatura) como substituto ao token por salto: o portador acrescenta restrições sem consultar o emissor, ao custo de operar um modelo próprio de autorização.

> Nota (rascunhos): o token de transação e a alça de delegação assíncrona são rascunhos em desenvolvimento, não padrões finais. Adote o princípio (borda emite, vida curta, sem ampliar privilégio, vinculado ao executor) e isole o formato atrás de uma interface para trocá-lo depois.

## Checklist

**Ao planejar**

- [ ] Liste os principais de cada chamada: quem é o sujeito, quem é o ator em cada salto.
- [ ] Defina onde a credencial externa termina e qual emissor produz o token interno.
- [ ] Defina o formato do token interno: sujeito, ator (ou cadeia), audiência, escopo, nível de autenticação, id de transação, expiração.
- [ ] Defina a tabela de quem pode trocar token por quem, para quais destinos e escopos.
- [ ] Escolha como o serviço se autentica (identidade de carga de trabalho).
- [ ] Para cada fluxo assíncrono: quanto tempo entre enfileirar e executar? O que acontece se o usuário perder acesso nesse intervalo?
- [ ] Planeje a indisponibilidade do emissor (falha fechada, sem aceitar credencial inválida).
- [ ] Defina quais ações exigem nível mínimo de autenticação e como o receptor o vê.
- [ ] Decida o que é logado (sujeito, ator, id de transação) e o que nunca é (token).

**Ao revisar**

- [ ] Nenhum serviço interno recebe o token externo bruto.
- [ ] Cabeçalhos de identidade vindos do cliente são removidos na borda.
- [ ] Todo serviço valida assinatura, emissor, audiência, tipo e validade; rejeita ausente/inválido.
- [ ] Cada operação sensível autoriza sujeito+ator+recurso no próprio serviço.
- [ ] Nenhum caminho usa credencial de serviço para recurso de usuário sem checar o direito do usuário.
- [ ] Trocas só reduzem audiência, escopo e prazo; o emissor impõe.
- [ ] Mensagens e tarefas não guardam token do usuário; reautorização ocorre na execução.
- [ ] Credenciais de delegação de longa duração: vinculadas ao executor, limitadas, uma por tarefa, revogáveis em cascata.
- [ ] Teste de comprometimento: um serviço interno tomado consegue emitir token para usuário arbitrário? Consegue chamar serviços sem transação válida?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Serviços internos aceitam um cabeçalho "id do usuário" sem verificação | Token interno verificável emitido na borda; serviços validam assinatura e audiência |
| O mesmo token do cliente circula por toda a cadeia e tem audiência "todos os serviços" | Audiência restrita por destino ou token interno por domínio |
| Serviço A usa conta de serviço poderosa para buscar o documento cujo id o usuário informou | Autorizar o usuário sobre o objeto (sujeito no token, verificação no serviço) |
| "Está atrás do gateway, então não precisa autorizar" | Autorização em cada salto; o gateway só complementa |
| Chamada interna carrega só o id do usuário, sem identificar o serviço chamador | Autenticação do serviço (identidade de carga de trabalho) mais contexto do sujeito |
| Token do usuário gravado na mensagem e usado horas depois (expirado ou, pior, de longa duração) | Identificador do sujeito + reautorização na execução, ou alça de delegação restrita |
| Consumidor da fila usa credencial de sistema ampla "porque o token expirou" | Troca/alça restrita e reavaliação de política; ou ação de sistema explícita com permissões mínimas |
| Troca de token sem autenticar o serviço solicitante, ou emissor que emite qualquer escopo pedido | Autenticar solicitante, autorizar a troca, impor limite no emissor |
| Serviços de aplicação assinam e emitem identidades de usuário | Emissor designado; serviços só verificam |
| Logs contêm o token completo | Registrar id da transação, sujeito, ator; no máximo um hash do token |
| Token interno devolvido ao cliente em resposta ou erro | Nunca devolver; remover na saída |
| Personificação usada em toda parte; auditoria só mostra o usuário | Delegação com ator registrado |
| Suporte "entra como o usuário" usando o mesmo mecanismo da propagação | Mecanismo distinto, auditado e restrito (ver [Acesso privilegiado e governança de acessos](./27-acesso-privilegiado-e-governanca-de-acessos.md)) |

## Exemplo agnóstico

Pseudocódigo de fluxo completo: borda, salto síncrono, tarefa assíncrona.

```
// 1. Borda: termina a credencial externa e obtém o token interno
function bordaAtender(req):
    req.cabecalhos.removerTodos(prefixo = "interno-")          // regra 7
    cred   = validarCredencialExterna(req)                      // qualquer tipo
    se cred invalida: return 401
    tokenInterno = emissor.emitir(
        solicitante  = identidadeDoServico("borda"),            // autentica o ator
        sujeito      = cred.sujeito,
        escopo       = escopoPermitido(cred, rota(req)),
        audiencia    = "dominio-interno",
        nivelAuth    = cred.nivel,
        ttl          = minutos(5))                              // id de transação gerado pelo emissor
    req.cabecalhos["interno-token"] = tokenInterno
    return encaminhar(req)                                      // o token externo não segue

// 2. Serviço intermediário: valida, autoriza, chama o próximo
function servicoPedidos.criar(req):
    chamador = autenticarServico(req.conexao)                   // regra 1: quem abriu a conexão, à parte do token
    se chamador invalido: return 401
    ctx = validar(req.cabecalhos["interno-token"],
                  emissorConfiavel, audiencia = "dominio-interno",   // exceção à regra 4: token propagado no domínio (ver Decisões)
                  algoritmos = PERMITIDOS, tipo = "interno", exigir = [assinatura, validade])
    se ctx invalido: return 401                                 // falha fechada
    se chamador != ctx.ator e chamador nao em autorizadosARepassar("pedidos"): return 403   // token capturado não basta
    se !politica.permite(sujeito = ctx.sujeito, ator = ctx.ator,
                         acao = "criar", recurso = req.pedido): return 403
    // precisa de outra audiência ou delegação explícita:
    tokenPagto = emissor.trocar(
        solicitante  = identidadeDoServico("pedidos"),
        tokenSujeito = ctx,
        audiencia    = "pagamentos",
        escopo       = ["cobrar"] ∩ ctx.escopo)                 // só reduz
    // token resultante: sujeito = Maria, ator = pedidos, cadeia = [borda, pedidos]
    return chamar("pagamentos", req, tokenPagto)

// 3. Fila: nada de token do usuário na mensagem
function servicoPedidos.agendarExportacao(ctx, filtro):
    alca = emissor.emitirAlcaDelegacao(                         // opcional: ver Decisões
        solicitante  = identidadeDoServico("pedidos"),
        executor     = "trabalhador",                           // regra 13: o emissor recusa renovação de qualquer outro
        tokenSujeito = ctx,
        audiencia    = "relatorios", escopo = ["ler-pedidos"],
        renovacoesMax = 6, validade = horas(24))
    cofre.guardar(chaveTarefa, alca)                            // cifrada, uma por tarefa
    fila.publicar({ tarefa: id, sujeitoId: ctx.sujeito.id,
                    filtro, escopo: ["ler-pedidos"] })          // sem credencial

function trabalhador.executar(msg):
    se tarefa(msg.tarefa).estado é final: return                // reentrega da mensagem
    alca  = cofre.obter(msg.tarefa)
    token = emissor.renovar(solicitante = identidadeDoServico("trabalhador"),
                            alca)                               // confere o executor; reavalia política e sujeito atual
    se token.erro é transitorio: repetir depois                 // emissor fora do ar: a tarefa espera, sem outra credencial
    se token recusado:                                          // sujeito sem direito, alça vencida ou renovações esgotadas
        encerrar(msg.tarefa, "nao-autorizada"); return
    chamar("relatorios", msg.filtro, token)                     // o receptor autoriza sujeito+ator
    encerrar(msg.tarefa, "concluida")

function encerrar(tarefa, estado):                              // sucesso ou falha definitiva
    marcarTarefa(tarefa, estado)
    emissor.revogarAlca(tarefa); cofre.apagar(tarefa)           // idempotentes; varredura periódica cobre queda no meio
    // se não há alça: reautorizar via emissor com sujeitoId (reconsulta) ou executar como ação de sistema
```

Esquema do token interno:

```
{
  sujeito:     "u-1234",
  ator:        "pedidos",                       // quem chama agora
  cadeia:      ["borda", "pedidos"],            // informativo; decisão usa sujeito + ator
  audiencia:   "pagamentos",
  escopo:      ["cobrar"],
  nivelAuth:   "alto",                          // do evento de login/elevação
  transacao:   "tx-9f21",                       // imutável na cadeia; auditoria e detecção de reuso
  emitidoEm / expiraEm: (5 min)
}
```

## Referências

**Livros**

- Prabath Siriwardena e Nuwan Dias, *Microservices Security in Action*, capítulos sobre segurança entre serviços e troca de token (não aberto: citado por conhecimento consolidado; página oficial aberta: apenas visão geral, sem sumário por capítulo) — https://www.manning.com/books/microservices-security-in-action — embasa: separação entre contexto do usuário e identidade do serviço, token na camada de aplicação, validação local ou online. Confirmado por OWASP Microservices Security Cheat Sheet e Identity Propagation Patterns.
- Neil Madden, *API Security in Action*, capítulos sobre autorização por capabilities e macaroons (não aberto: citado por conhecimento consolidado; página oficial aberta: apenas visão geral) — https://www.manning.com/books/api-security-in-action — embasa: credenciais atenuáveis e capabilities como forma de evitar o delegado confuso. Confirmado por Macaroons (Birgisson et al.) e The Confused Deputy.

**Artigos/papers**

- IETF, RFC 8693 OAuth 2.0 Token Exchange — https://datatracker.ietf.org/doc/html/rfc8693 — embasa: delegação versus personificação, sujeito e ator, claims de ator e de ator autorizado, cadeia aninhada, regras de segurança da troca.
- IETF OAuth WG, Transaction Tokens (rascunho) — https://datatracker.ietf.org/doc/draft-ietf-oauth-transaction-tokens/ — embasa: token interno de vida curta emitido na borda, imutabilidade, substituição restrita, não resistente a replay, não registrar token completo.
- Larry Zhu e Sam Currie, Delegation Handle for Asynchronous Identity Chaining (rascunho individual) — https://datatracker.ietf.org/doc/html/draft-zhu-oauth-async-delegation-00 — embasa: problema da identidade em fluxos assíncronos, alça de delegação limitada e vinculada ao executor, reavaliação de política na renovação.
- Google, BeyondProd — https://docs.cloud.google.com/docs/security/beyondprod — embasa: ausência de confiança mútua derivada de rede, identidade de serviço, tickets de contexto do usuário final separando usuário e serviço.
- Birgisson et al., Macaroons: Cookies with Contextual Caveats for Decentralized Authorization in the Cloud — https://research.google/pubs/macaroons-cookies-with-contextual-caveats-for-decentralized-authorization-in-the-cloud/ — embasa: credenciais atenuáveis com restrições contextuais (posição minoritária).
- Norm Hardy, The Confused Deputy (1988), via resumo em https://en.wikipedia.org/wiki/Confused_deputy_problem — embasa: definição e mitigação por capabilities (artigo original não aberto; resumo aberto).

**Blogs**

- Netflix Technology Blog, Edge Authentication and Token-Agnostic Identity Propagation (via espelho) — https://noise.getoto.net/2021/02/09/edge-authentication-and-token-agnostic-identity-propagation/ — embasa: autenticação na borda, identidade interna agnóstica a token com proteção de integridade, nível de autenticação, token externo não cruza a borda. Complemento: https://www.infoq.com/presentations/netflix-user-identity (palestra).

**Sites/guias de referência**

- OWASP, Identity Propagation Patterns Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Identity_Propagation_Patterns_Cheat_Sheet.html — embasa: os quatro padrões, regras de validação, riscos de cada um, separação entre emissão e verificação.
- OWASP, Microservices Security Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Microservices_Security_Cheat_Sheet.html — embasa: autenticar chamador separadamente, validação local versus online, autorização em cada serviço, gateway apenas complementar.
