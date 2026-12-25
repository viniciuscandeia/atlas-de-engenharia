---
assunto: identidade-e-acesso
resumo: "Como identificar, autenticar, autorizar e registrar quem acessa o quê: contas, credenciais, sessões, tokens, federação, modelos de autorização, identidade de serviços e governança de acessos."
quando_ler: "ao desenhar, revisar ou migrar login, sessão, token, permissões, integrações entre serviços, chaves de API ou administração de acessos; abra este índice primeiro e siga para o tópico indicado"
---
# Identidade e acesso: índice

Os 28 tópicos seguem das ideias básicas às decisões de escolha. Cada regra-núcleo abaixo aponta para o tópico com detalhes, pseudocódigo e fontes. Segurança geral fica em `../seguranca-por-design/`.

## Regras-núcleo

1. **DEVE** tratar identificação, autenticação, autorização e registro como componentes distintos, porque misturá-los esconde falhas e impede trocar um mecanismo sem tocar nos outros. Ver [01](01-fundamentos-de-identidade-e-acesso.md).
2. **DEVE** negar por padrão e mediar toda rota, tarefa e canal administrativo no servidor dono do dado, porque verificação no cliente é cosmética e rota sem política vira brecha. Ver [16](16-fundamentos-de-autorizacao.md).
3. **DEVE** autorizar por objeto todo identificador que vem do cliente (caminho, corpo, lote), porque a falha mais comum de API é acessar o objeto de outro usuário. Ver [16](16-fundamentos-de-autorizacao.md).
4. **DEVE** chavear a conta por identificador interno opaco, imutável e nunca reutilizado, com a identidade externa como par (emissor, sujeito); **EVITAR** e-mail como chave, porque ele muda, é reciclado e permite pré-sequestro. Ver [02](02-modelagem-de-contas-e-identidades.md), [25](25-ciclo-de-vida-de-contas.md).
5. **DEVE** guardar senha só como derivação lenta e memória-intensiva, com sal único e comparação em tempo constante; **DEVERIA** exigir comprimento e lista de bloqueio em vez de regras de composição e expiração, porque isso reduz o dano de um vazamento sem empurrar o usuário a más escolhas. Ver [03](03-autenticacao-por-senha.md).
6. **DEVE** responder de forma idêntica (conteúdo, status e tempo) a conta inexistente, senha errada e conta bloqueada, e limitar tentativas por conta, autenticador e origem, porque a diferença permite enumerar contas e a força bruta cega. Ver [04](04-protecao-dos-fluxos-de-autenticacao.md).
7. **DEVE** dar à recuperação de conta a mesma garantia da autenticação que ela substitui, porque o caminho mais fraco define o nível real da conta. Ver [05](05-recuperacao-de-conta-e-verificacao-de-contato.md), [06](06-autenticacao-multifator.md).
8. **DEVERIA** preferir fatores resistentes a phishing (passkeys, chaves de segurança) e exigi-los de contas privilegiadas; códigos e push apenas elevam o custo do atacante. Ver [06](06-autenticacao-multifator.md), [07](07-passkeys-e-autenticacao-sem-senha.md).
9. **DEVE** impor expiração por inatividade e absoluta no servidor, renovar o segredo de sessão no login e encerrar as demais sessões na troca de senha (todas, na redefinição por recuperação), porque só o servidor controla o encerramento. Ver [09](09-sessoes.md), [11](11-renovacao-e-revogacao-de-credenciais.md).
10. **DEVE** fixar algoritmos aceitos e validar assinatura, emissor, audiência, expiração e tipo de todo token; **DEVERIA** usar vida curta e, na renovação de cliente público, rotação com detecção de reuso ou vínculo ao remetente (em cliente confidencial com token vinculado, a rotação é dispensável), porque token autocontido não é revogável antes de expirar. Ver [10](10-tokens-de-acesso.md), [11](11-renovacao-e-revogacao-de-credenciais.md).
11. **DEVE** usar código de autorização com PKCE e redirecionamento por igualdade exata em clientes interativos; **EVITAR** fluxo implícito e concessão de senha. Ver [13](13-autorizacao-delegada.md), [12](12-autenticacao-por-tipo-de-cliente.md).
12. **DEVE** validar toda declaração federada (assinatura com chave configurada, emissor, audiência, repetição) e nunca vincular conta por e-mail não verificado. Ver [14](14-autenticacao-federada-e-logon-unico.md).
13. **DEVERIA** escolher o modelo de autorização mais simples que expresse as regras (papéis, atributos ou relações), com permissões atômicas no código e decisão separada da aplicação. Ver [17](17-controle-de-acesso-baseado-em-papeis.md), [18](18-controle-de-acesso-baseado-em-atributos-e-politicas.md), [19](19-controle-de-acesso-baseado-em-relacoes.md), [20](20-arquitetura-de-decisao-de-autorizacao.md).
14. **DEVE** dar identidade verificável a cargas de trabalho e propagar a identidade do chamador entre serviços, autorizando em cada salto; rede interna não é identidade. Ver [22](22-identidade-de-cargas-de-trabalho.md), [23](23-propagacao-de-identidade-entre-servicos.md).
15. **DEVE** mostrar chave de API uma vez, guardar só o resumo, dar escopo mínimo, prazo e rotação com sobreposição, e prender credenciais de integração a conta de serviço. Ver [24](24-chaves-de-api-e-credenciais-de-maquina.md).
16. **DEVE** tratar desativação como evento de segurança que corta sessões, tokens e chaves, e dar privilégio alto só sob demanda, com prazo, aprovação e registro. Ver [25](25-ciclo-de-vida-de-contas.md), [26](26-provisionamento-e-desprovisionamento.md), [27](27-acesso-privilegiado-e-governanca-de-acessos.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|---|---|---|---|
| 01 | [Fundamentos de identidade e acesso](01-fundamentos-de-identidade-e-acesso.md) | Quatro etapas, vocabulário, níveis de garantia, fronteiras de confiança, princípios de proteção | Antes de qualquer desenho com usuários ou serviços |
| 02 | [Modelagem de contas, identidades e credenciais](02-modelagem-de-contas-e-identidades.md) | Entidades, normalização de identificadores, vinculação segura, pré-sequestro | Ao modelar o cadastro e o esquema de contas |
| 03 | [Autenticação por senha](03-autenticacao-por-senha.md) | Política moderna, armazenamento, migração de hashes, troca de senha | Ao implementar ou auditar login por senha |
| 04 | [Proteção dos fluxos de autenticação](04-protecao-dos-fluxos-de-autenticacao.md) | Força bruta, enumeração, limitação, desafios, avisos | Ao expor login, cadastro ou recuperação à internet |
| 05 | [Recuperação de conta e verificação de contato](05-recuperacao-de-conta-e-verificacao-de-contato.md) | Redefinição, troca de contato, perda de fator, suporte | Ao desenhar "esqueci a senha" ou troca de e-mail |
| 06 | [Autenticação multifator](06-autenticacao-multifator.md) | Fatores, resistência a phishing, quando exigir, adoção gradual | Ao introduzir ou endurecer segundo fator |
| 07 | [Passkeys e autenticação sem senha](07-passkeys-e-autenticacao-sem-senha.md) | Cerimônias, validação, credenciais sincronizadas, migração | Ao adotar passkeys ou eliminar senha |
| 08 | [Autenticação adaptativa e reautenticação](08-autenticacao-adaptativa-e-reautenticacao.md) | Elevação, recência, sinais de risco, avaliação contínua | Ao proteger operações sensíveis por nível e recência |
| 09 | [Sessões](09-sessoes.md) | Modelos opaco e autocontido, ciclo de vida, expirações, armazenamento | Ao escolher ou revisar o mecanismo de sessão |
| 10 | [Tokens de acesso e de identidade](10-tokens-de-acesso.md) | Validação, chaves, introspecção, vínculo ao remetente | Ao emitir ou aceitar tokens |
| 11 | [Renovação e revogação](11-renovacao-e-revogacao-de-credenciais.md) | Rotação, famílias, listas de negação, eventos | Ao definir logout, encerramento e revogação |
| 12 | [Autenticação por tipo de cliente](12-autenticacao-por-tipo-de-cliente.md) | SPA, nativo, linha de comando, dispositivo, conexões persistentes | Ao autenticar um tipo novo de cliente |
| 13 | [Autorização delegada](13-autorizacao-delegada.md) | Fluxos, escopos, consentimento, requisições empurradas | Ao dar acesso a terceiros ou operar servidor de autorização |
| 14 | [Autenticação federada e logon único](14-autenticacao-federada-e-logon-unico.md) | Confiança IdP/RP, validação de asserção, descoberta, logout | Ao integrar provedores externos ou corporativos |
| 15 | [Provedor de identidade: construir, adotar, migrar](15-provedor-de-identidade-construir-ou-adotar.md) | Posições de autenticação, resiliência, migração de usuários | Ao decidir entre construir e adotar, ou migrar |
| 16 | [Fundamentos de autorização](16-fundamentos-de-autorizacao.md) | Modelo, mediação completa, objeto e campo, listagens | Ao implementar qualquer checagem de permissão |
| 17 | [RBAC](17-controle-de-acesso-baseado-em-papeis.md) | Papéis, hierarquia, separação de funções, papéis por tenant | Ao desenhar papéis e permissões |
| 18 | [ABAC e políticas como código](18-controle-de-acesso-baseado-em-atributos-e-politicas.md) | Atributos, combinação, teste e implantação de políticas | Quando papéis explodem ou o contexto decide |
| 19 | [ReBAC](19-controle-de-acesso-baseado-em-relacoes.md) | Tuplas, herança, consistência, listagem | Quando o acesso depende de relações entre objetos |
| 20 | [Arquitetura de decisão e aplicação](20-arquitetura-de-decisao-de-autorizacao.md) | PEP/PDP, distribuição de política, cache, registro de decisões | Ao centralizar ou distribuir a autorização |
| 21 | [Organizações, grupos e administração delegada](21-organizacoes-grupos-e-administracao-delegada.md) | Associações, convites, teto de concessão, propriedade | Ao suportar várias organizações e administradores locais |
| 22 | [Identidade de cargas de trabalho](22-identidade-de-cargas-de-trabalho.md) | Atestação, documentos curtos, domínios de confiança, esteiras | Ao autenticar serviços e tarefas sem segredo estático |
| 23 | [Propagação de identidade entre serviços](23-propagacao-de-identidade-entre-servicos.md) | Troca de token, delegação, deputado confuso, fluxos assíncronos | Ao encadear chamadas em nome do usuário |
| 24 | [Chaves de API e credenciais de máquina](24-chaves-de-api-e-credenciais-de-maquina.md) | Formato, armazenamento, rotação, exposição, assinatura | Ao emitir credenciais a integradores |
| 25 | [Ciclo de vida de contas](25-ciclo-de-vida-de-contas.md) | Estados, revogação por transição, encerramento, inatividade | Ao definir suspensão, exclusão e reativação |
| 26 | [Provisionamento e desprovisionamento](26-provisionamento-e-desprovisionamento.md) | JIT, push, pull, protocolo de diretório, reconciliação | Ao sincronizar usuários com diretórios de clientes |
| 27 | [Acesso privilegiado e governança de acessos](27-acesso-privilegiado-e-governanca-de-acessos.md) | Acesso sob demanda, emergência, revisão, registro | Ao governar administradores e acesso de operadores |
| 28 | [Antipadrões e critérios de escolha](28-antipadroes-e-criterios-de-escolha-em-identidade-e-acesso.md) | Matrizes de decisão, roteiro de evolução, 20 antipadrões | Para decidir ou revisar uma arquitetura completa |

## Ordem de leitura sugerida

- **Sistema novo:** 01, 02, 03, 09, 10, 16, 17, 25, 28. Depois 06 e 07 se houver risco de tomada de conta.
- **Login com provedor externo ou logon único corporativo:** 14, 13, 10, 26, 21, 15.
- **Endurecer um sistema existente após incidente:** 04, 05, 06, 11, 09, 28.
- **Falha de autorização (acesso a dados de outrem):** 16, 20, 17, 18, 19, 21.
- **Aplicação web, móvel ou de linha de comando:** 12, 13, 09, 10, 11.
- **Microsserviços e integrações:** 22, 23, 24, 10, 20.
- **Clientes corporativos e crescimento de volume (várias organizações, administradores locais):** 21, 17, 26, 27, 19.
- **Migrar ou trocar o provedor de identidade:** 15, 03, 11, 14, 26.
- **Auditoria, conformidade e acesso privilegiado:** 27, 25, 20, 01.
- **Revisão de arquitetura em uma tarde:** 01, 28, depois o tópico de cada antipadrão encontrado.

## Bibliografia essencial

Livros e normas mais citados entre os tópicos. A lista completa de URLs abertas está em `../../_pesquisa/fontes/identidade-e-acesso.md`.

- NIST SP 800-63-4, Digital Identity Guidelines (partes A, B, C): https://pages.nist.gov/800-63-4/sp800-63b.html. Citado em quase todos os tópicos.
- OWASP Cheat Sheet Series (autenticação, sessão, autorização, senha, recuperação, MFA): https://cheatsheetseries.owasp.org/
- Saltzer e Schroeder, The Protection of Information in Computer Systems: https://web.mit.edu/Saltzer/www/publications/protection/Basic.html
- Hardy, The Confused Deputy: https://css.csail.mit.edu/6.5660/2011/readings/confused-deputy.html
- Anderson, Security Engineering (capítulos 3, 4 e 6 publicados pelo autor): https://www.cl.cam.ac.uk/~rja14/book.html
- RFC 6749 (OAuth 2.0): https://datatracker.ietf.org/doc/html/rfc6749 e RFC 9700 (boas práticas de segurança): https://www.rfc-editor.org/rfc/rfc9700.html
- RFC 7519 (JWT) e RFC 8725 (boas práticas de JWT): https://www.rfc-editor.org/rfc/rfc7519, https://www.rfc-editor.org/rfc/rfc8725
- OpenID Connect Core: https://openid.net/specs/openid-connect-core-1_0.html
- W3C WebAuthn: https://www.w3.org/TR/webauthn-3/
- Pang et al., Zanzibar (autorização por relações): https://research.google/pubs/zanzibar-googles-consistent-global-authorization-system/
- NIST SP 800-162 (ABAC): https://nvlpubs.nist.gov/nistpubs/specialpublications/nist.sp.800-162.pdf
- Sandhu, Ferraiolo e Kuhn, modelo NIST para RBAC: https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=916402
- RFC 7642, 7643 e 7644 (provisionamento por protocolo de diretório): https://datatracker.ietf.org/doc/html/rfc7642
- Google, Building Secure and Reliable Systems (capítulos 5 e 8): https://google.github.io/building-secure-and-reliable-systems/raw/ch05.html
- SPIFFE e SPIRE (identidade de cargas de trabalho): https://spiffe.io/docs/latest/spiffe-about/spiffe-concepts/
- Madden, API Security in Action (livro, não aberto): https://www.manning.com/books/api-security-in-action
- Wilson e Hingnikar, Solving Identity Management in Modern Applications (livro, não aberto): https://www.google.com/books/feeds/volumes?q=isbn:9781484250952
