---
assunto: identidade-e-acesso
topico: tokens-de-acesso
resumo: "Como escolher, emitir, validar e proteger tokens de acesso e de identidade: opaco versus autocontido, validações obrigatórias, algoritmos, rotação de chaves, introspecção, vida curta, vínculo ao remetente e tokens atenuáveis."
quando_ler: "ao definir o formato de token entre serviços e clientes, ao implementar ou revisar a validação de tokens em uma API, ao planejar rotação de chaves de verificação ou ao reduzir o impacto de token roubado"
relacionados: [identidade-e-acesso/01-fundamentos-de-identidade-e-acesso, identidade-e-acesso/09-sessoes, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais, identidade-e-acesso/12-autenticacao-por-tipo-de-cliente, identidade-e-acesso/13-autorizacao-delegada, identidade-e-acesso/14-autenticacao-federada-e-logon-unico, identidade-e-acesso/23-propagacao-de-identidade-entre-servicos, identidade-e-acesso/24-chaves-de-api-e-credenciais-de-maquina, seguranca-por-design]
---
# Tokens de acesso e de identidade

## Conceitos

**Token** é uma credencial portátil: uma cadeia de caracteres que o cliente apresenta a um serviço para provar que alguém (ou algo) foi autenticado e/ou autorizado a fazer algo. Diferente de uma sessão tradicional, em que o segredo é só uma referência a estado guardado no servidor que o emitiu ([sessões](./09-sessoes.md)), o token pode ser verificado por um serviço diferente do emissor. É por isso que tokens aparecem quando há várias APIs, vários clientes ou fronteiras entre organizações. Sessão e token resolvem o mesmo problema (manter o estado autenticado) com trade-offs distintos; um token opaco guardado no servidor é, na prática, um identificador de sessão com outro nome.

**Dois formatos.**

- **Token opaco (por referência):** valor aleatório sem significado. Todo o contexto (sujeito, escopo, validade) fica no emissor; quem recebe consulta o emissor para descobrir o que o token vale (introspecção) ou o recebe de um intermediário confiável que já fez a consulta.
- **Token autocontido (por valor, assinado):** carrega as declarações (claims) no próprio valor e é protegido por assinatura (ou MAC). Qualquer serviço com a chave de verificação valida sem chamar o emissor.

**Declarações essenciais.** Emissor (quem emitiu), audiência (que serviço pode aceitar), sujeito (a quem se refere), validade (expiração, às vezes início), identificador único do token, cliente que o obteve e escopo (o que permite). O padrão de perfil para tokens de acesso autocontidos torna obrigatórios emissor, expiração, audiência, sujeito, cliente, instante de emissão e identificador; escopo entra quando foi solicitado.

**Token de acesso versus token de identidade.** Têm finalidades diferentes e públicos diferentes:

- *Token de acesso*: destinado ao **serviço protegido** (a API). Diz o que o portador pode fazer. O cliente que o carrega **não deve** interpretar seu conteúdo: ele não é o destinatário.
- *Token de identidade*: destinado ao **cliente**. Diz quem se autenticou, como e quando. Não deve ser enviado a APIs como credencial.
Como as estruturas são parecidas, confundir um com o outro é fonte clássica de falha (ver Regras). Fluxos de emissão estão em [autorização delegada](./13-autorizacao-delegada.md) e [federação](./14-autenticacao-federada-e-logon-unico.md).

**Portador versus vinculado ao remetente.** Token ao portador (bearer) funciona para quem o apresentar: vazou, foi usado. Token **vinculado ao remetente** (sender-constrained) amarra o token a uma chave que só o cliente legítimo possui; o serviço exige prova de posse dessa chave a cada requisição. Duas famílias: prova de posse no nível da aplicação (cliente assina uma prova por requisição) e vínculo ao certificado de cliente da camada de transporte.

**Tokens atenuáveis.** Credenciais ao portador construídas com cadeia de MACs em que **qualquer portador pode adicionar restrições** (limitar caminho, ação, prazo, destino) sem falar com o emissor, e nunca remover. Permitem delegação com menor privilégio de forma offline. Restrições dependentes de terceiros exigem prova adicional de que o terceiro concordou.

**Chaves de verificação.** Tokens assinados com chave assimétrica são verificados com a chave pública do emissor, distribuída por um documento de chaves publicado em endereço conhecido, em que cada chave tem identificador. A geração, o armazenamento e o ciclo de vida das chaves de assinatura pertencem a [seguranca-por-design](../seguranca-por-design/); aqui tratamos de como o verificador as consome e de como girá-las sem quebrar clientes.

**Fronteira com outros tópicos.** Renovação e revogação: [11](./11-renovacao-e-revogacao-de-credenciais.md). Fluxos de emissão: [13](./13-autorizacao-delegada.md). Tokens entre serviços internos: [23](./23-propagacao-de-identidade-entre-servicos.md). Credenciais de integradores: [24](./24-chaves-de-api-e-credenciais-de-maquina.md).

## Regras

1. **DEVE** tratar todo token como segredo e transportá-lo apenas por canal criptografado, em cabeçalho (nunca em URL ou em logs). Porque: quem o possui age como o sujeito; URLs vazam em logs, históricos e cabeçalhos de origem.
2. **DEVE** validar, a cada requisição, antes de qualquer autorização: assinatura (ou resultado de introspecção) com algoritmo e chave esperados, emissor exato, audiência contendo o próprio serviço, expiração (e início, se houver), tipo do token. Rejeitar se qualquer uma falhar. Porque: token válido para outro serviço ou de outro tipo não é prova para este.
3. **DEVE** fixar a lista de algoritmos aceitos no verificador, por configuração, e associar cada chave a um único algoritmo. **Nunca** ler o algoritmo do cabeçalho do token para decidir como verificar. Porque: confusão de algoritmo (aceitar "nenhum", trocar assimétrico por MAC usando a chave pública como segredo) é a falha mais repetida em validação de tokens assinados.
4. **DEVE** rejeitar o algoritmo "nenhum" e tokens sem assinatura em qualquer caminho de aceitação. Porque: o padrão geral do formato exige que a implementação o suporte, mas perfis de tokens de acesso o proíbem.
5. **DEVE** preferir assinatura assimétrica para tokens verificados por serviços diferentes do emissor. Porque: segredo compartilhado de MAC permitiria a cada verificador forjar tokens.
6. **DEVE** exigir audiência e validá-la contra o identificador do próprio serviço; se um emissor serve vários serviços, o token carrega audiência específica. Porque: sem isso, um token obtido para o serviço A é aceito pelo B (ataque de substituição entre serviços).
7. **DEVE** usar tipo explícito (por exemplo, um valor de tipo no cabeçalho exclusivo para tokens de acesso) e regras de validação mutuamente exclusivas entre tipos de token do mesmo emissor (tipos, audiências, conjuntos de declarações ou chaves distintos). Porque: impede aceitar token de identidade como token de acesso e vice-versa.
8. **DEVE** tratar cabeçalhos do token como entrada não confiável: o identificador de chave só pode escolher entre chaves já conhecidas do verificador (nunca virar consulta, caminho de arquivo ou comando); URLs de chave embutidas no token (para buscar chave remota) devem ser ignoradas ou restritas a lista de permissão. Porque: injeção e SSRF via cabeçalho controlado pelo atacante.
9. **DEVE** emitir tokens de acesso com **vida curta** (minutos), dimensionada pelo dano tolerável de um token roubado e pela latência de revogação aceitável, e tolerar defasagem de relógio de poucos minutos na validação. Porque: token autocontido não pode ser revogado individualmente sem estado; a expiração é o seu limite de dano. Renovação: [11](./11-renovacao-e-revogacao-de-credenciais.md).
10. **DEVE** que o verificador busque chaves de um documento de chaves publicado pelo emissor, em endereço configurado (não derivado do token), com cache e, ao encontrar identificador de chave desconhecido, uma releitura limitada por taxa. Porque: permite rotação sem reimplantar verificadores e impede que um atacante force buscas ilimitadas.
11. **DEVE** girar chaves de assinatura com sobreposição: publicar a nova chave de verificação antes de começar a assinar com ela, parar de assinar com a antiga, e só retirá-la depois de passado o maior tempo de vida de token emitido por ela mais o tempo máximo de cache dos verificadores. Porque: elimina a janela em que clientes têm tokens válidos que nenhum verificador reconhece.
12. **DEVE** manter o conteúdo do token mínimo: sem segredos, sem dados pessoais desnecessários, sem dados que mudam com frequência. Porque: o conteúdo de um token assinado é legível por quem o possui (cliente, proxies, logs); assinatura não é confidencialidade. Se for imprescindível, cifrar ou usar token opaco.
13. **DEVERIA** usar token opaco com introspecção quando for necessário revogar imediatamente, esconder dados do cliente e de terceiros, ou o token for emitido para destinatários fora do controle do emissor. Porque: o estado fica com o emissor, que decide a cada consulta.
14. **DEVERIA** usar identificadores de sujeito diferentes por serviço destinatário (pseudônimos) quando a correlação entre serviços for um risco de privacidade. Porque: o sujeito estável em todos os tokens permite rastrear o usuário entre serviços.
15. **DEVERIA** vincular ao remetente (prova de posse) tokens de alto valor: acesso financeiro, administrativo, de clientes públicos de longa duração. Porque: token roubado sozinho passa a ser inútil.
16. **DEVERIA** que o serviço rejeite token vinculado quando apresentado sem a prova, e nunca o aceite como ao portador. Porque: do contrário o vínculo é contornável por rebaixamento.
17. **DEVERIA** exigir que clientes tratem o token de acesso como opaco: não ler, não decidir nada por seu conteúdo. Porque: o formato é contrato entre emissor e serviço; o cliente que depende dele quebra quando o formato muda.
18. **EVITAR** armazenar token de acesso em local legível por scripts da página (armazenamento do navegador acessível a JavaScript). Porque: qualquer injeção de script o exfiltra. Alternativas por tipo de cliente: [12](./12-autenticacao-por-tipo-de-cliente.md).
19. **EVITAR** tokens de acesso de vida longa ou sem expiração. Porque: viram credencial permanente e irrevogável quando autocontidos.
20. **EVITAR** usar token de identidade como credencial de API. Porque: sua audiência é o cliente; qualquer serviço que o aceite deixa de verificar a audiência correta.
21. **EVITAR** compactar dados antes de cifrar dentro de token cifrado e **EVITAR** segredos de baixa entropia como chave de MAC. Porque: compressão vaza informação por tamanho; senhas viram chaves quebráveis por dicionário.
22. **DEVE**, ao usar introspecção, exigir que o chamador se autentique, responder apenas `ativo: falso` para token desconhecido, expirado, revogado ou não destinado ao chamador (sem motivo), e permitir cache só com TTL menor que a expiração do token e que a latência de revogação tolerada. Porque: o endpoint é um oráculo de validade de tokens; cache prolonga o uso de token revogado.
23. **DEVE** ao emitir tokens atenuáveis, tratar token sem nenhuma restrição como de privilégio total e recusar o que não tiver as restrições mínimas exigidas pelo serviço; todas as restrições devem ser avaliadas e **todas** devem ser verdadeiras. Porque: restrições só estreitam; a ausência de uma restrição obrigatória é um buraco.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há um só serviço verificador, que é o próprio emissor, ou o número de verificações é baixo | Token opaco (ou sessão): consulta local ao estado | Avalie token autocontido |
| Vários serviços precisam validar sem chamar o emissor; latência e disponibilidade do emissor importam | Token autocontido assinado, vida curta, audiência por serviço | Token opaco com introspecção e cache curto |
| Precisa revogar já, ou o cliente não pode ver o conteúdo, ou o token sai para terceiros | Token opaco com introspecção | Autocontido com vida curta + lista de revogação consultada de forma limitada ([11](./11-renovacao-e-revogacao-de-credenciais.md)) |
| Borda pública usa token opaco, mas serviços internos precisam de declarações | Gateway introspecta e emite token interno autocontido de vida curta e audiência interna | Propague o token externo (pior: amplia exposição) ([23](./23-propagacao-de-identidade-entre-servicos.md)) |
| Token de alto valor ou cliente público com credencial longa | Vincular ao remetente por prova de posse | Ao portador com vida muito curta |
| Cliente consegue manter certificado de cliente de transporte e o terminador de TLS expõe o certificado ao serviço | Vínculo por certificado | Prova de posse no nível da aplicação (funciona através de intermediários) |
| Portador quer delegar subconjunto de seu acesso a outro sem falar com emissor | Token atenuável | Peça novo token ao emissor com escopo reduzido |
| Emissor serve vários tipos de token | Tipos explícitos e validação mutuamente exclusiva | Um emissor por tipo |
| Verificador encontra identificador de chave desconhecido | Relê o documento de chaves (limite de taxa); se persistir, rejeita | Nunca buscar chave em URL vinda do token |
| Cliente precisa saber quem logou | Token de identidade, validado pelo cliente (audiência = cliente) | Não extraia identidade do token de acesso |

> Nota (posição minoritária): parte dos especialistas em segurança de APIs recomenda abandonar o formato JSON assinado de uso geral para tokens de acesso e preferir tokens opacos ou formatos com menos opções de algoritmo e cabeçalho, justamente pela superfície de armadilhas de validação. A posição dominante em padrões e guias é continuar usando-o com perfil restrito (tipo explícito, algoritmos fixos, validações obrigatórias).

> Nota (divergência sobre vida curta): o perfil de tokens e os guias concordam em "vida curta", mas o valor varia; trate minutos como regra e justifique números maiores pelo risco do recurso.

## Checklist

**Ao planejar**

- [ ] Decidido o formato (opaco, autocontido, híbrido na borda) e registrada a razão: revogação, dados expostos, número de verificadores.
- [ ] Definidos emissor, audiência por serviço, conjunto de declarações e vida do token.
- [ ] Definido o conjunto fixo de algoritmos e o tipo explícito de cada token.
- [ ] Plano de rotação de chaves com sobreposição e valor máximo de cache dos verificadores.
- [ ] Definido quais recursos exigem vínculo ao remetente.
- [ ] Definido onde o cliente guarda o token ([12](./12-autenticacao-por-tipo-de-cliente.md)).
- [ ] Lista de dados que **nunca** entram no token.
- [ ] Relação com sessão decidida: quando a sessão com cookie basta e o token não é necessário ([09](./09-sessoes.md)).

**Ao revisar**

- [ ] O verificador não lê o algoritmo do token; "nenhum" é rejeitado; chave e algoritmo estão ligados.
- [ ] Emissor, audiência, expiração e tipo são verificados em todos os caminhos de aceitação.
- [ ] Identificador de chave e URLs de chave do cabeçalho são tratados como não confiáveis.
- [ ] Tokens de identidade não passam em APIs.
- [ ] Tokens não aparecem em URLs, logs, métricas ou mensagens de erro.
- [ ] O documento de chaves é lido de endereço configurado, com cache e limite de releitura.
- [ ] Testes de rejeição existem para cada validação (assinatura trocada, audiência errada, expirado, tipo errado, algoritmo trocado).
- [ ] Introspecção exige autenticação do chamador e responde só `ativo: falso` quando negada.
- [ ] Token vinculado nunca é aceito como ao portador.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| O código de verificação usa `alg` do cabeçalho para escolher o algoritmo | Fixar algoritmos aceitos na configuração do verificador |
| Verificador aceita token sem checar audiência | Exigir audiência e comparar ao identificador do serviço |
| API aceita token de identidade como token de acesso | Tipo explícito + validação exclusiva por tipo |
| Segredo MAC compartilhado entre muitos serviços | Assinatura assimétrica; verificadores só com chave pública |
| Chave de assinatura trocada de repente e clientes recebem 401 em massa | Rotação com sobreposição (publicar antes, retirar depois) |
| Token cheio de dados pessoais, papéis e permissões completas | Token mínimo; resolver permissões no serviço ([20](./20-arquitetura-de-decisao-de-autorizacao.md)) |
| Token de acesso com validade de dias ou sem expiração | Vida de minutos + renovação ([11](./11-renovacao-e-revogacao-de-credenciais.md)) |
| Token no armazenamento do navegador acessível por scripts | Cookie protegido ou padrão adequado ao cliente ([12](./12-autenticacao-por-tipo-de-cliente.md)) |
| Introspecção sem autenticação do chamador ou com cache longo | Autenticar chamador; TTL de cache menor que a latência de revogação |
| Cliente decodifica o token de acesso para ler o perfil | Usar token de identidade ou endpoint de informações do usuário |
| Token é usado como sessão de navegador sem plano de revogação | Sessão com estado ([09](./09-sessoes.md)) ou token opaco |
| Busca de chave por URL contida no token | Chaves só do documento de chaves configurado |
| Logs registram cabeçalho de autorização | Mascarar; nunca registrar token completo |

## Exemplo agnóstico

Validação em um serviço protegido (pseudocódigo):

```
CONFIG
  emissor_esperado   = "https://idp.exemplo"
  audiencia_propria  = "api-pedidos"
  algoritmos         = ["ASSIM_ASSIMETRICO_1"]      # fixo, nunca lido do token
  tipo_esperado      = "token-de-acesso"
  tolerancia_relogio = 60 s
  documento_chaves   = "https://idp.exemplo/chaves"  # configurado, não vem do token

funcao autenticar(requisicao):
  t = extrair_portador(requisicao.cabecalho_autorizacao)        # só do cabeçalho
  se t == nulo: rejeitar(401)

  (cab, decl, assinatura) = decodificar_estrito(t)              # falha -> rejeitar
  se cab.tipo != tipo_esperado:             rejeitar(401)
  se cab.algoritmo nao em algoritmos:        rejeitar(401)       # inclui "nenhum"

  chave = cache_chaves.obter(cab.id_chave)                        # só chaves conhecidas
  se chave == nulo:
     se cache_chaves.pode_recarregar():   recarregar(documento_chaves)  # limite de taxa
     chave = cache_chaves.obter(cab.id_chave)
  se chave == nulo ou chave.algoritmo != cab.algoritmo: rejeitar(401)

  se nao verificar(chave, cab, decl, assinatura): rejeitar(401)

  se decl.emissor != emissor_esperado:            rejeitar(401)
  se audiencia_propria nao em decl.audiencia:     rejeitar(401)
  agora = relogio()
  se agora > decl.expiracao + tolerancia_relogio: rejeitar(401)
  se decl.inicio e agora < decl.inicio - tolerancia_relogio: rejeitar(401)

  se decl.vinculo_chave != nulo:                  # token vinculado ao remetente
     prova = requisicao.cabecalho_prova
     se nao validar_prova(prova, requisicao.metodo, requisicao.url,
                          hash(t), decl.vinculo_chave): rejeitar(401)
  senao se recurso_exige_vinculo(requisicao): rejeitar(401)

  retorna Principal(sujeito = decl.sujeito, escopo = decl.escopo)  # autorização depois
```

Rotação de chave de assinatura (linha do tempo):

```
T0  publicar chave K2 no documento de chaves (ainda assina com K1)
T0 + max_cache_verificadores   -> todos conhecem K2
T1  passar a assinar com K2; K1 continua publicada
T1 + vida_max_token + max_cache -> nenhum token de K1 válido restante
T2  retirar K1 do documento
```

Introspecção (variante opaca):

```
POST /introspeccao   (chamador autenticado)
  token=<valor>
resposta: { ativo: falso }                                  # desconhecido, expirado, revogado, de outro destinatário
resposta: { ativo: verdadeiro, sujeito, escopo, audiencia, expiracao, vinculo_chave }
cache no chamador: ate min(expiracao, latencia_revogacao_tolerada)
```

## Referências

**Livros**

- Neil Madden, *API Security in Action*, capítulos sobre tokens, JWT e macaroons — https://www.manning.com/books/api-security-in-action — embasa: existência de material oficial sobre capacidades/macaroons e comparação de formatos de token (página da editora aberta; sem o texto dos capítulos) (não aberto: citado por conhecimento consolidado; confirmado pelas fontes abertas abaixo, capítulos 6 e 9: autenticação por token, JWT e macaroons).
- Justin Richer e Antonio Sanso, *OAuth 2 in Action*, capítulo sobre tokens — (não aberto: citado por conhecimento consolidado, capítulo 11) — embasa: opaco versus estruturado, introspecção; confirmado pela RFC 7662 e pelo guia em oauth.net.

**Artigos/papers**

- RFC 7519 JSON Web Token (JWT) — https://www.rfc-editor.org/rfc/rfc7519 — embasa: declarações registradas, passos de validação, "nenhum" e escolha de algoritmos pela aplicação.
- RFC 8725 JSON Web Token Best Current Practices — https://www.rfc-editor.org/rfc/rfc8725 — embasa: verificação de algoritmo, validação de emissor e audiência, tipo explícito, validação mutuamente exclusiva, cabeçalhos não confiáveis, entropia de chave.
- RFC 9068 JWT Profile for OAuth 2.0 Access Tokens — https://www.rfc-editor.org/rfc/rfc9068 — embasa: declarações obrigatórias, tipo `at+jwt`, passos de validação do serviço, privacidade, distinção entre token de acesso e de identidade.
- RFC 7662 OAuth 2.0 Token Introspection — https://www.rfc-editor.org/rfc/rfc7662 — embasa: requisição e resposta de introspecção, `ativo` falso sem motivo, autenticação do chamador, cache.
- RFC 9449 OAuth 2.0 Demonstrating Proof of Possession (DPoP) — https://www.rfc-editor.org/rfc/rfc9449 — embasa: prova de posse no nível da aplicação, vínculo por impressão da chave, nonce, replay, validações.
- RFC 8705 OAuth 2.0 Mutual-TLS Client Authentication and Certificate-Bound Access Tokens — https://www.rfc-editor.org/rfc/rfc8705 — embasa: vínculo por certificado de cliente, validação pelo serviço, introspecção, considerações de segurança.
- Birgisson et al., *Macaroons: Cookies with Contextual Caveats for Decentralized Authorization in the Cloud* (NDSS 2014) — https://research.google/pubs/macaroons-cookies-with-contextual-caveats-for-decentralized-authorization-in-the-cloud/ — embasa: credencial ao portador com restrições encadeadas por MAC que só estreitam (resumo da página; texto completo não lido).

**Blogs**

- Fly.io, "Macaroons Escalated Quickly" — https://fly.io/blog/macaroons-escalated-quickly/ — embasa: atenuação sem falar com o emissor, restrições de terceiros com prova de descarga, token sem restrição = privilégio total, revogação por identificador, custos de complexidade.

**Sites/guias de referência**

- oauth.net, "Access Tokens" — https://oauth.net/2/access-tokens/ — embasa: formato livre do token de acesso, cliente não deve interpretá-lo, ao portador versus vinculado ao remetente, token de identidade não vai a APIs.
