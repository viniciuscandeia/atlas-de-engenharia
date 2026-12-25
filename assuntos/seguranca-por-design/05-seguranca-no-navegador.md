---
assunto: seguranca-por-design
topico: seguranca-no-navegador
resumo: "Modelo de segurança do navegador e defesas web: política de mesma origem, CORS, XSS, CSP estrita, tipos confiáveis, CSRF, cookies, cabeçalhos, clickjacking, SRI, terceiros, redirecionamentos e dados no cliente."
quando_ler: "ao projetar ou revisar qualquer aplicação que serve páginas ou APIs consumidas por navegador, ao definir cabeçalhos de resposta, política de conteúdo, CORS, cookies, ou ao incluir script de terceiros na página"
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/03-owasp-top-ten-e-catalogos-de-riscos, seguranca-por-design/04-validacao-como-defesa-e-injecao, seguranca-por-design/06-ssrf-e-controle-de-saida, seguranca-por-design/07-seguranca-de-uploads, seguranca-por-design/11-menor-privilegio-e-isolamento, seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos, identidade-e-acesso, arquitetura-de-clientes]
---
# Segurança no navegador e na fronteira web

Escopo: o que o navegador impõe sozinho, o que o servidor deve declarar para ele e as defesas estruturais contra script injetado, requisição forjada, sobreposição de interface e código de terceiros. Fora de escopo, com ponteiro: sessão e armazenamento de tokens de autenticação (ver [identidade e acesso](../identidade-e-acesso/)); arquitetura de aplicações cliente (ver [arquitetura de clientes](../arquitetura-de-clientes/)); injeção no lado do servidor (ver [04 — Validação como defesa e injeção](./04-validacao-como-defesa-e-injecao.md)).

## Conceitos

**Origem.** Tupla (esquema, host, porta). Duas URLs são da mesma origem só se as três coincidem. Caminho não conta. Documentos `about:blank` e URLs `javascript:` herdam a origem de quem os criou; URLs `data:` recebem origem opaca nova. Origem opaca serializa como `null`.

**Política de mesma origem (SOP).** Regra do navegador que isola documentos de origens diferentes. O comportamento é assimétrico:

| Operação entre origens | Padrão | Consequência de projeto |
|---|---|---|
| Escrita (links, redirecionamentos, envio de formulário, requisição "simples") | Permitida | A requisição **chega ao servidor**, com cookies se a política de cookie deixar. Sem defesa de CSRF, o servidor executa. |
| Incorporação (script, imagem, estilo, mídia, frame) | Permitida | Vaza metadados (dimensões, existência, tempo). Script de outra origem roda com os privilégios **da página que o incorporou**. |
| Leitura (resposta de fetch/XHR, DOM de outro frame) | Bloqueada | É a única coisa que o SOP protege de fato: confidencialidade da **resposta** para o script de outra origem. |

Armazenamento web (local, de sessão, banco no cliente) é particionado por origem. Cookies usam outra definição: escopo por domínio, não por porta nem esquema, e um host pode definir cookie para domínio pai (exceto sufixo público). Cookie, portanto, atravessa subdomínios e esquemas de forma que o resto do modelo não atravessa.

**Compartilhamento entre origens (CORS).** Mecanismo em que o servidor **relaxa a leitura** do SOP para origens nomeadas, via cabeçalhos de resposta. Não é controle de acesso. Não impede que a requisição seja enviada, só decide se o script do outro site **lê** a resposta. Clientes que não são navegador ignoram CORS. Requisições "simples" (método GET/HEAD/POST, cabeçalhos seguros, tipo de conteúdo de formulário ou texto puro) dispensam pré-voo exatamente porque um formulário HTML já poderia enviá-las; por isso CORS nunca substitui defesa de CSRF. Requisições com método não simples, cabeçalho customizado ou tipo `application/json` disparam pré-voo (OPTIONS), e o navegador só envia a requisição real se o pré-voo autorizar.

**Script injetado (XSS).** Código do atacante executa na origem da vítima e, por isso, herda tudo que a origem pode: ler o DOM, chamar a API com a sessão, ler armazenamento web, forjar interface. Três variantes por **onde a mistura de dado com código ocorre**:

| Variante | Fluxo | Defesa estrutural primária |
|---|---|---|
| Refletida | Dado da requisição é ecoado na resposta do servidor | Codificação de saída por contexto no ponto de emissão |
| Armazenada | Dado persistido é emitido depois para outros usuários | Codificação de saída por contexto no ponto de emissão; sanitização de HTML quando o produto precisa de HTML do usuário |
| Baseada em documento (DOM) | Script do cliente leva uma **fonte** controlável (URL, fragmento, nome de janela, mensagem entre janelas, armazenamento) a um **sumidouro** perigoso | Usar APIs de sumidouro que tratam dado como texto; tipos confiáveis para impor isso |

As variantes refletida e armazenada também podem terminar em sumidouro de DOM (resposta do servidor lida por script e gravada com interpretação de HTML). A classificação diz onde consertar, não se o cliente participa.

**Política de segurança de conteúdo (CSP).** Cabeçalho que declara de onde scripts, estilos, frames e conexões podem vir e o que pode executar. É **segunda camada**: reduz o dano de uma falha de codificação, não substitui a codificação.

**Tipos confiáveis.** Mecanismo imposto pelo navegador via CSP: sumidouros perigosos (HTML, script, URL de script) só aceitam objetos tipados produzidos por políticas nomeadas pelo desenvolvedor, em vez de strings. Move a revisão de "milhares de atribuições" para "poucas políticas auditáveis". Não fornece sanitizador; a política deve sanitizar ou rejeitar.

**Requisição forjada entre sites (CSRF).** O site do atacante induz o navegador da vítima a enviar uma requisição que muda estado ao site-alvo, carregando credenciais ambientes (cookies, autenticação do navegador). A defesa prova **intenção originada na própria aplicação**.

**Sobreposição de interface enganosa (clickjacking).** O site do atacante enquadra a página-alvo invisível ou sobreposta para capturar cliques da vítima. Variante: janela de topo separada que troca de conteúdo entre cliques, que não passa por enquadramento e exige confirmação de transação no servidor.

**Isolamento entre origens.** Cabeçalhos que separam grupos de navegação e processos (política de abridor, de incorporador, de recurso) para neutralizar vazamentos de canal lateral de hardware e referências a janelas abertas. Habilita também recursos poderosos que exigem "isolamento de origem cruzada".

**Integridade de sub-recursos (SRI).** O navegador compara o hash do script ou estilo baixado com o hash declarado na tag; divergência bloqueia o carregamento. Defende contra comprometimento do host de terceiros, não contra terceiro malicioso desde o início.

## Regras

### Mesma origem e CORS

1. **DEVE** tratar SOP como proteção de **leitura de resposta** apenas e projetar toda operação que muda estado como se requisições entre origens chegassem ao servidor. Porque: escritas e incorporações entre origens são permitidas por padrão.
2. **DEVE** autenticar e autorizar no servidor toda requisição, independentemente de CORS. Porque: CORS é política do navegador; atacante usa cliente que a ignora.
3. **DEVE** responder CORS a partir de lista explícita de origens exatas (esquema, host, porta, comparação por igualdade). Porque: comparação por prefixo ou sufixo aceita domínios do atacante parecidos com o seu.
4. **NUNCA** refletir o valor de `Origin` sem validar contra a lista, aceitar a origem `null` ou combinar curinga com credenciais. Porque: reflexão cega equivale a liberar qualquer site a ler respostas autenticadas; `null` é produzível por frame isolado, redirecionamento e documento local.
5. **DEVE** emitir `Vary: Origin` sempre que o valor de permissão depender da origem da requisição. Porque: sem isso, cache compartilhado serve a resposta de uma origem a outra.
6. **DEVERIA** permitir somente os métodos, cabeçalhos e tempo de cache de pré-voo estritamente necessários. Porque: cada permissão extra amplia a superfície; curinga não é aceito em modo com credenciais.
7. **EVITAR** confiar em subdomínios inteiros. Porque: XSS ou tomada de um subdomínio abandonado vira acesso de leitura ao site principal.
8. **EVITAR** relaxar o SOP por mutação de domínio de documento. Porque: mecanismo obsoleto que enfraquece o isolamento; usar CORS para rede e troca de mensagens entre janelas para comunicação.
9. **DEVE**, ao usar troca de mensagens entre janelas, enviar com origem de destino explícita (nunca curinga) e, ao receber, comparar `origin` por igualdade exata e validar o formato do dado. Porque: mensagem é fonte de DOM XSS e de CSRF no cliente.

### Script injetado

10. **DEVE** codificar toda saída de dado não confiável de acordo com o **contexto de emissão** (corpo HTML, atributo com aspas, string de script, URL, CSS), no ponto de emissão. Porque: codificação errada para o contexto não protege; cobertura importa, uma única omissão basta para o ataque.
11. **DEVE** usar o mecanismo de renderização que codifica por padrão e tratar cada escape hatch (inserção de HTML bruto, "marcar como confiável") como ponto de revisão obrigatória. Porque: é onde a proteção automática termina.
12. **DEVE** preferir sumidouros de texto (atribuir texto, criar nó de texto, atributo de nome fixo) a sumidouros de HTML. Porque: eliminam a classe de bug em vez de filtrá-la.
13. **DEVE**, quando o produto exige HTML do usuário, sanitizar com biblioteca de sanitização mantida e atualizada, não alterar o resultado depois e nunca usar regex. Porque: parsing de HTML é mais difícil do que parece e mutação posterior reabre a falha.
14. **NUNCA** interpolar dado não confiável em bloco de script, comentário HTML, CSS bruto, nome de atributo ou de tag, manipulador de evento em string, ou em avaliação dinâmica de código (`eval` e equivalentes com string). Porque: não há codificação segura nesses contextos.
15. **DEVE** validar esquema de URL vinda de dado (permitir só `http` e `https`; recusar `javascript:` e `data:`) antes de usá-la em `href`, `src`, redirecionamento. Porque: esquema executável é injeção sem tags.
16. **DEVE** habilitar tipos confiáveis em modo de imposição em aplicações novas e migrar as existentes via modo relatório e política padrão de migração. Porque: transforma DOM XSS de "achado por revisão" em erro de execução.
17. **NUNCA** depender de filtro genérico no servidor (interceptador que "limpa" saída, WAF) como defesa de XSS. Porque: não conhece o contexto, não vê dado vindo de serviços internos nem o DOM.

### Política de segurança de conteúdo

18. **DEVE** adotar CSP **estrita baseada em nonce ou hash**, não em lista de hosts permitidos. Porque: em estudo sobre 100 bilhões de páginas, cerca de 95% das políticas com lista de hosts eram contornáveis, por endpoints permitidos que hospedam JSONP ou bibliotecas com gadgets.
19. **DEVE** gerar o nonce por resposta, com aleatoriedade criptográfica (≥ 128 bits), emiti-lo somente via motor de template que sabe quais tags são da aplicação, e nunca por middleware que carimba toda tag `script` da saída. Porque: nonce reutilizável ou carimbado em script injetado anula a política.
20. **DEVE** usar hash em vez de nonce para páginas estáticas ou cacheadas. Porque: nonce por resposta exige resposta dinâmica.
21. **DEVE** incluir `strict-dynamic` junto ao nonce/hash, `object-src 'none'` e `base-uri` restrito ou `'none'`. Porque: `strict-dynamic` propaga a confiança a scripts criados por script confiável sem lista de hosts; `object-src` fecha o vetor de executáveis legados; `<base>` injetado reescreve URLs relativas e carrega scripts do atacante.
22. **DEVE** definir `frame-ancestors` e `form-action` explicitamente. Porque: não herdam de `default-src`.
23. **DEVE** remover da aplicação manipuladores de evento em linha, URLs `javascript:` e avaliação dinâmica de string, em vez de abrir exceções (`unsafe-inline`, `unsafe-eval`). Porque: cada exceção devolve o contorno que a política fechava.
24. **DEVE** entregar CSP como cabeçalho HTTP em **todas** as respostas HTML. Porque: a forma em meta tag não impõe `frame-ancestors`, `sandbox` nem relatório.
25. **DEVE** implantar em modo somente relatório, corrigir violações e só então impor; manter relatório ligado depois. Porque: políticas rígidas quebram páginas legadas silenciosamente.
26. **EVITAR** uma política única corporativa para todas as aplicações. Porque: força exceções amplas e enfraquece as aplicações modernas.

### Requisições forjadas entre sites

27. **DEVE** nunca alterar estado em GET/HEAD/OPTIONS. Porque: SameSite Lax e navegação de topo permitem GET entre sites.
28. **DEVE** exigir token anti-CSRF em toda requisição que altera estado: token sincronizado (aplicação com estado) ou token assinado ligado à sessão (duplo envio assinado, aplicação sem estado), enviado em campo de formulário ou cabeçalho, nunca em cookie sozinho, URL ou log. Porque: prova que o código da própria aplicação originou a requisição.
29. **NUNCA** usar duplo envio ingênuo (cookie igual a parâmetro, sem assinatura). Porque: injeção de cookie por subdomínio irmão ou rede o contorna.
30. **DEVE** validar metadados de busca (`Sec-Fetch-Site`) como sinal primário adicional: rejeitar métodos inseguros vindos de `cross-site` e também de `same-site`, salvo se o modelo de ameaças confia nos subdomínios irmãos; recorrer a verificação de `Origin`/`Referer` por igualdade exata quando os metadados faltarem. Porque: navegador impõe o cabeçalho e script não consegue forjá-lo. O guia de referência aceita metadados com essa reserva como defesa principal quando só há navegadores modernos; aqui o token da regra 28 continua exigido, porque cobre também subdomínio irmão e cliente antigo.
31. **NUNCA** tratar ausência ou `null` de `Origin`/`Referer` como prova de origem legítima. Porque: ausência é controlável pelo atacante em alguns fluxos.
32. **DEVE** definir `SameSite` explicitamente em cookies de sessão (Lax no mínimo, Strict quando o fluxo permitir) como camada adicional. Porque: o escopo é "mesmo site" (domínio registrável), não mesma origem: subdomínios irmãos e tomadas de subdomínio seguem como mesmo site.
33. **DEVERIA**, em APIs de navegador que não precisam de formulário, exigir cabeçalho customizado e rejeitar tipos de conteúdo "simples". Porque: força pré-voo, que o CORS restritivo nega a origens estranhas.
34. **DEVE** exigir confirmação adicional (reautenticação, código de uso único) em ações de alto valor. Porque: XSS derrota todo token de CSRF; confirmação fora de banda limita o estrago.
35. **DEVE** impedir que o cliente gere requisições de mudança de estado a partir de entrada não confiável (fragmento de URL, nome de janela, mensagem). Porque: CSRF no cliente não é barrado por token nem por SameSite.
36. **DEVE** proteger também o formulário de login (token pré-sessão) e renovar o identificador de sessão no login. Porque: login CSRF faz a vítima operar na conta do atacante; fixação de sessão.
37. **NUNCA** usar CAPTCHA, identificador estático do usuário como token ou rotação frequente como defesa de CSRF. Porque: não provam intenção.

### Cookies

38. **DEVE** emitir cookie de sessão com `Secure`, `HttpOnly`, `SameSite` explícito, sem `Domain` e com `Path=/`; usar prefixo de host (`__Host-`) quando possível. Porque: o prefixo faz o navegador recusar cookie sem `Secure`, com `Domain` ou fora da raiz, e impede sobrescrita por subdomínio.
39. **DEVE** usar `SameSite=None` somente com `Secure` e quando houver necessidade comprovada de uso entre sites (conteúdo incorporado de terceiros, cookie de terceiro); preferir cookies particionados nesse caso. Porque: `None` reabre o envio entre sites.
40. **DEVE** definir expiração (`Max-Age`) proporcional ao risco e apagar cookie com `Max-Age=0`. Porque: cookie sem expiração vive até o navegador fechar, mas não necessariamente no servidor.
41. **EVITAR** `Domain` em cookie de sessão. Porque: ele **amplia** o envio para todos os subdomínios; omitido, vale só para o host emissor.
42. **NUNCA** tratar `Path` como fronteira de segurança. Porque: script de outro caminho da mesma origem acessa o cookie via frame.
43. Detalhes de sessão e token ficam em [identidade e acesso](../identidade-e-acesso/); aqui só o mínimo de atributos.

### Cabeçalhos de resposta

44. **DEVE** emitir em produção, em todas as respostas aplicáveis: `Strict-Transport-Security` (≥ 1 ano, `includeSubDomains` após garantir HTTPS em todos os subdomínios; `preload` só depois de estabilizar), `X-Content-Type-Options: nosniff` (com `Content-Type` correto em tudo), `Referrer-Policy` explícita (`strict-origin-when-cross-origin` no mínimo), CSP (regras 18 a 26), `frame-ancestors` (regra 22), `Permissions-Policy` desligando recursos não usados, e `Cache-Control` adequado (`no-store` para resposta sensível, `private` para conteúdo por usuário). Porque: cada um fecha uma classe de ataque sem custo de código.
45. **DEVE** responder HTTP com redirecionamento permanente para HTTPS **sem** o cabeçalho HSTS (ignorado em HTTP) e emitir HSTS nas respostas HTTPS. Porque: HSTS não protege a primeira visita; só a lista pré-carregada protege.
46. **DEVE** desativar o filtro legado de XSS do navegador (omitir o cabeçalho ou `0`) e não emitir cabeçalhos de pinagem de chave nem de transparência de certificado. Porque: o filtro legado cria XSS em sites seguros; os demais foram abandonados.
47. **DEVERIA** remover cabeçalhos que revelam tecnologia do servidor. Porque: facilitam fingerprint, embora não sejam controle de segurança.
48. **DEVERIA** adotar `Cross-Origin-Opener-Policy: same-origin` em páginas autenticadas que não dependem de comunicação com popups de outra origem. Porque: corta a referência de janela e isola o grupo de navegação.
49. **DEVE** impor `Cross-Origin-Embedder-Policy` e `Cross-Origin-Resource-Policy` apenas quando precisar de isolamento de origem cruzada (memória compartilhada, temporizador de alta precisão) ou quiser proteger recursos de leitura especulativa; começar em modo relatório. Porque: bloqueia recursos de terceiros que não consentiram e quebra fluxos de pagamento e login federado por popup.
50. **DEVE** servir `Cross-Origin-Resource-Policy: same-site` ou `same-origin` em respostas que não devem ser incorporadas por outros sites (dados de usuário, imagens privadas). Porque: o navegador bloqueia a resposta antes de chegar ao processo do atacante.

### Clickjacking

51. **DEVE** usar `frame-ancestors 'none'` (ou `'self'`, ou lista exata) em todas as respostas HTML e, por compatibilidade, `X-Frame-Options: DENY`/`SAMEORIGIN`. Porque: a diretiva substitui o cabeçalho antigo, que não aceita lista de origens.
52. **EVITAR** scripts "quebra-quadro" como defesa. Porque: enquadramento duplo, interceptação de saída de página e atributos de isolamento de frame os derrotam.
53. **DEVE** exigir confirmação no servidor (reautenticação ou código) para transações críticas. Porque: troca de janela de topo (clickjacking duplo) não passa por enquadramento.
54. **DEVE**, ao hospedar conteúdo não confiável (upload, widget), servi-lo de origem separada e, se enquadrado, com atributo de isolamento (`sandbox`) mínimo. Porque: origem separada limita o dano de script nesse conteúdo (ver [07 — Segurança de uploads](./07-seguranca-de-uploads.md)).

### Terceiros, integridade e redirecionamentos

55. **DEVE** tratar todo script de terceiro na página como código com os **mesmos privilégios da aplicação**: inventariar, justificar, remover o desnecessário, fixar versão. Porque: o navegador não isola script incorporado de forma comum.
56. **DEVE** carregar script e estilo de terceiros com SRI e `crossorigin` anônimo, de versão imutável. Porque: comprometimento do host do terceiro não altera o que executa; sem `crossorigin` o navegador recusa a verificação.
57. **DEVERIA** impor a exigência de integridade por política (`Integrity-Policy` em modo relatório, depois imposição). Porque: acha tags sem hash.
58. **DEVE**, quando o terceiro precisa mudar sem aviso (tag de métricas, widget de pagamento), isolar em frame de origem separada com `sandbox` mínimo e permissões restritas, e comunicar por troca de mensagens com origem validada. Porque: SRI não funciona com conteúdo dinâmico; frame limita a leitura do DOM e dos cookies da aplicação.
59. **DEVERIA** hospedar na própria origem (com hash) os recursos estáticos de terceiros críticos. Porque: elimina a dependência de disponibilidade e integridade externa.
60. **DEVE** restringir `connect-src`, `img-src`, `frame-src` ao necessário. Porque: limita para onde um script comprometido pode exfiltrar.
61. **DEVE** nunca aceitar destino de redirecionamento vindo da requisição sem mapeamento. Preferir: identificador resolvido no servidor; para retorno local, aceitar só caminho relativo validado; para externo, lista de permissão por componentes analisados (esquema, host canônico, porta) comparados por igualdade, rejeitando credenciais embutidas na URL e correspondência por prefixo ou sufixo. Porque: redirecionamento aberto vira phishing com domínio legítimo e peça em cadeias de OAuth e SSRF.
62. **DEVERIA** exibir página de confirmação em links externos. Porque: dá à vítima o destino real.

### Dados sensíveis no cliente

63. **NUNCA** guardar credenciais, segredos ou dados sensíveis em armazenamento web persistente. Porque: qualquer script da origem os lê; XSS exfiltra; sobrevive ao fechamento do navegador.
64. **DEVE** usar armazenamento de sessão quando persistência não for necessária e tratar o conteúdo como não confiável ao ler (pode ter sido gravado por XSS). Porque: o armazenamento é compartilhado por toda a origem.
65. **DEVERIA** hospedar aplicações diferentes em origens diferentes, em vez de caminhos. Porque: armazenamento e DOM são compartilhados dentro da origem.
66. **EVITAR** colocar dado sensível em URL (fragmentos e consultas vão para histórico, relatórios de referência e logs). Porque: vazamento por canais laterais.
67. **DEVE** emitir `Cache-Control: no-store` em resposta com dado sensível. Porque: evita cópia em cache do navegador e de intermediários.
68. Armazenamento de token de autenticação: ver [identidade e acesso](../identidade-e-acesso/).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Página renderizada no servidor, dinâmica | CSP estrita com nonce por resposta + `strict-dynamic` | Se estática/cacheada, CSP estrita com hash |
| Aplicação não consegue remover manipuladores em linha | Refatorar para escuta de eventos em script com nonce | Só como exceção temporária, em modo relatório, com prazo; nunca `unsafe-inline` sem nonce/hash como solução final |
| Precisa de HTML do usuário | Sanitizador mantido + tipos confiáveis com política que o chama | Preferir formato restrito (texto com marcação limitada) em vez de HTML |
| API consumida por outro site de navegador | CORS com lista exata, `Vary: Origin`, credenciais só se necessário | Se for pública e sem dados do usuário, curinga sem credenciais |
| API consumida somente pela própria aplicação | Sem CORS (mesma origem), cabeçalho customizado + validação de `Origin` | Se front e API ficam em origens distintas, CORS restrito + token anti-CSRF |
| Aplicação com estado de sessão no servidor | Token sincronizado por sessão | Sem estado: token assinado ligado ao identificador de sessão |
| Cookie de sessão usado só em navegação própria | `SameSite=Strict` ou `Lax` + prefixo de host | Fluxo que exige envio entre sites: `None; Secure` + token + validação de metadados de busca |
| Precisa de memória compartilhada ou temporizador preciso | Isolamento de origem cruzada (COOP + COEP), migração por relatório | Não impor COEP; manter COOP quando possível |
| Há login ou pagamento por popup de terceiro | Testar COOP com opção que preserva comunicação; avaliar `same-origin-allow-popups` | Não impor COOP `same-origin` até migrar |
| Terceiro estático e versionado | SRI + `crossorigin` + política de integridade | Dinâmico: frame de origem separada com `sandbox` |
| Retorno pós-login/ação | Caminho local relativo validado | Destino externo: ID mapeado no servidor ou lista exata |
| Conteúdo enviado por usuário precisa ser exibido | Origem separada (domínio distinto) | Nunca na origem principal (ver [07](./07-seguranca-de-uploads.md)) |

> Nota (posição minoritária): parte da prática defende manter listas de hosts na CSP como camada extra além de nonce (para navegadores sem suporte a `strict-dynamic`). A posição dominante, adotada aqui, é política estrita sem depender de lista; listas ficam só como fallback ignorado por navegadores modernos.
>
> Nota (posição minoritária): alguns guias aceitam SameSite como defesa suficiente de CSRF em implantações restritas. O guia dominante o trata como defesa em profundidade, porque o escopo é "mesmo site", não mesma origem, e não cobre CSRF no cliente nem GET que muda estado.
>
> Nota (posição minoritária): `HttpOnly` não impede XSS de **usar** a sessão (o script chama a API da própria origem). Protege apenas contra roubo do valor do cookie.

## Checklist

**Ao planejar**

- [ ] Mapeou origens da aplicação (frontend, API, subdomínios, conteúdo de usuário, terceiros) e decidiu quais compartilham sessão.
- [ ] Definiu domínio separado para conteúdo não confiável.
- [ ] Listou todo script, estilo, frame e conexão de terceiros e o motivo de cada um.
- [ ] Decidiu o modelo de CSRF (token sincronizado ou assinado) e onde o token trafega.
- [ ] Decidiu atributos de cookie por tipo de cookie (sessão, preferências, terceiros).
- [ ] Previu implantação de CSP e dos cabeçalhos de isolamento em modo relatório antes da imposição.
- [ ] Definiu mapeamento de destinos de redirecionamento.
- [ ] Planejou o que **nunca** vai ao armazenamento do cliente.

**Ao revisar**

- [ ] Nenhuma mudança de estado em GET; toda mudança exige token e validação de origem.
- [ ] CSP: nonce por resposta ou hash, `strict-dynamic`, `object-src 'none'`, `base-uri`, `frame-ancestors`, `form-action`; sem `unsafe-inline` nem `unsafe-eval` sem nonce/hash; entregue como cabeçalho; relatório ativo.
- [ ] Nenhum uso de sumidouro de HTML, `eval` ou inserção de HTML bruto sem sanitização e política de tipos confiáveis.
- [ ] CORS: lista exata, sem reflexão cega, sem `null`, sem curinga com credenciais, `Vary: Origin` presente.
- [ ] Troca de mensagens entre janelas: origem de destino explícita e verificação exata do remetente.
- [ ] Cookies de sessão com `Secure`, `HttpOnly`, `SameSite`, prefixo de host, sem `Domain`.
- [ ] HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control` e `frame-ancestors` presentes em todas as respostas; filtro legado de XSS desligado.
- [ ] Todo `<script src>` e `<link>` de terceiro com SRI e `crossorigin`; sem versões flutuantes.
- [ ] Redirecionamentos não aceitam URL arbitrária.
- [ ] Sem segredo ou dado sensível em armazenamento persistente do cliente nem em URL.
- [ ] Testes automatizados verificam a presença e o valor dos cabeçalhos em rotas representativas, inclusive páginas de erro.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| `Access-Control-Allow-Origin` devolve o `Origin` recebido, com credenciais permitidas | Lista exata de origens; validar antes de refletir; `Vary: Origin` |
| Lista de origens CORS validada por `contains`/sufixo/prefixo | Igualdade exata de esquema, host e porta |
| CORS aberto "para resolver o erro" em API com cookie | Corrigir a origem do cliente ou usar mesma origem; nunca curinga com credenciais |
| CORS tratado como autenticação da API | Autenticar e autorizar no servidor em toda requisição |
| CSP com `unsafe-inline` e lista de hosts de CDN | Migrar para nonce/hash + `strict-dynamic`; refatorar manipuladores em linha |
| Middleware que adiciona o nonce a toda tag `script` da resposta | Emitir nonce só em tags geradas pelo template da aplicação |
| CSP só em meta tag ou só na página inicial | Cabeçalho em todas as respostas HTML |
| CSP nunca testada em modo relatório, quebra e desligada em produção | Modo relatório primeiro; corrigir; impor |
| Sanitizador caseiro com regex sobre HTML | Biblioteca de sanitização mantida; tipos confiáveis |
| Atribuição de dado de URL a sumidouro de HTML | Atribuir como texto; criar nós com API de DOM |
| Escape hatch de renderização usado para "exibir HTML do banco" | Sanitizar na emissão; tipar via política |
| Token anti-CSRF apenas em cookie comparado a parâmetro, sem assinatura | Token assinado ligado à sessão ou token sincronizado |
| Confiança na ausência de `Origin`/`Referer` | Exigir presença ou metadados de busca; recusar quando ambíguo |
| `SameSite=Lax` como única defesa e GET que apaga ou transfere | Mudança de estado só em método inseguro + token |
| Cookie de sessão com `Domain=exemplo.com` | Sem `Domain`, prefixo de host |
| Sessão ou token em armazenamento local do navegador | Cookie `HttpOnly` ou armazenamento só em memória (ver identidade e acesso) |
| `<script src>` de CDN sem `integrity`, versão `latest` | Versão fixa + SRI + `crossorigin`, ou cópia própria com hash |
| Gerenciador de tags que injeta scripts arbitrários em páginas de pagamento | Isolar em frame sandbox de origem separada ou excluir de páginas sensíveis |
| `redirect?url=` aceita qualquer destino | Mapear ID no servidor ou lista exata por componentes analisados |
| Página de usuário servida na mesma origem da aplicação | Domínio separado para conteúdo de usuário |
| Frame-buster em JavaScript como única proteção | `frame-ancestors` + confirmação de transação |
| Cabeçalho `X-XSS-Protection: 1; mode=block` | Remover ou `0`; usar CSP |
| HSTS emitido em resposta HTTP e `includeSubDomains` com subdomínio sem HTTPS | Redirecionar para HTTPS sem HSTS; só incluir subdomínios cobertos por HTTPS |
| Troca de mensagens com `"*"` e `if (e.origin.indexOf(...))` | Origem exata no envio e na recepção |

## Exemplo agnóstico

Resposta HTML de uma página autenticada (pseudocódigo de servidor, neutro quanto a linguagem e framework):

```
função renderizar_pagina(requisicao, resposta):
    nonce = base64(bytes_aleatorios_criptograficos(16))     // novo por resposta

    resposta.cabecalhos = {
        "Content-Security-Policy":
            "script-src 'nonce-" + nonce + "' 'strict-dynamic'; " +
            "object-src 'none'; base-uri 'none'; " +
            "frame-ancestors 'none'; form-action 'self'; " +
            "require-trusted-types-for 'script'; trusted-types app-html",
        "Strict-Transport-Security": "max-age=63072000; includeSubDomains",   // preload só após estabilizar
        "X-Content-Type-Options":    "nosniff",
        "Referrer-Policy":           "strict-origin-when-cross-origin",
        "Permissions-Policy":        "geolocation=(), camera=(), microphone=()",
        "Cross-Origin-Opener-Policy":"same-origin",
        "Cache-Control":             "no-store",
        "Set-Cookie":                "__Host-sid=" + sessao.id + "; Secure; HttpOnly; SameSite=Lax; Path=/"
    }

    token_csrf = hmac_sha256(segredo_servidor, sessao.id + ":" + aleatorio_por_sessao)
    resposta.corpo = template("pagina", { nonce: nonce, csrf: token_csrf, dados: dados })
    // template codifica por contexto por padrão; tag de script da aplicação recebe nonce

função tratar_mutacao(requisicao):
    se requisicao.metodo em {GET, HEAD, OPTIONS}: rejeitar(405)
    site = requisicao.cabecalho("Sec-Fetch-Site")
    se site presente:                                        // lista do que passa; valor desconhecido é recusado
        se site == "same-site" e não CONFIA_EM_SUBDOMINIOS: rejeitar(403)
        se site não em {"same-origin", "same-site", "none"}: rejeitar(403)
    senão:
        origem = requisicao.cabecalho("Origin") ou origem_de(requisicao.cabecalho("Referer"))
        // origem = esquema, host e porta; URL inválida conta como ausente, e "null" nunca é igual
        se origem ausente ou origem != ORIGEM_CONFIGURADA: rejeitar(403)
    se não comparar_tempo_constante(requisicao.token_csrf, esperado(sessao)): rejeitar(403)
    ... autorizar e executar ...

função cors(requisicao, resposta):
    origem = requisicao.cabecalho("Origin")
    resposta.cabecalho("Vary", "Origin")
    se origem em LISTA_EXATA_DE_ORIGENS:                    // igualdade, nunca prefixo
        resposta.cabecalho("Access-Control-Allow-Origin", origem)
        resposta.cabecalho("Access-Control-Allow-Credentials", "true")

função destino_redirecionamento(parametro_id):
    retornar TABELA_SERVIDOR[parametro_id] ou "/inicio"      // sem URL vinda do cliente
```

Cliente (pseudocódigo de browser): scripts da aplicação carregados com `nonce`; dado de URL atribuído como **texto**; HTML do usuário passa por política nomeada `app-html` que chama o sanitizador; recursos de terceiros estáticos com `integrity` e `crossorigin`; mensagens entre janelas enviadas com origem de destino explícita e recebidas com comparação exata de `origin`.

## Referências

**Livros**

- Michal Zalewski, *The Tangled Web: A Guide to Securing Modern Web Applications* (No Starch Press, 2011), partes I a III (isolamento de conteúdo e herança de origem, vida fora da política de mesma origem, tratamento de scripts maliciosos, reconhecimento de conteúdo, novos recursos de segurança) — https://nostarch.com/tangledweb — embasa: modelo de origem, composição entre sites, riscos de adivinhação de tipo de conteúdo, uso de SOP para compartimentar aplicações. Aberta a página oficial (sumário e temas); o texto dos capítulos não foi aberto, e as regras vêm confirmadas pelas fontes abertas abaixo (não aberto: citado por conhecimento consolidado, capítulos sobre isolamento de conteúdo e "dealing with rogue scripts").

**Artigos/papers**

- Lukas Weichselbaum, Michele Spagnuolo, Sebastian Lekies, Artur Janc, *CSP Is Dead, Long Live CSP! On the Insecurity of Whitelists and the Future of Content Security Policy* (2016) — https://research.google/pubs/csp-is-dead-long-live-csp-on-the-insecurity-of-whitelists-and-the-future-of-content-security-policy/ — embasa: regra 18 (estimativas de ~95% de políticas contornáveis, 14 dos 15 domínios mais permitidos com endpoints inseguros) e a origem de `strict-dynamic`. Aberta a página de resumo do artigo, não o PDF.

**Blogs**

- PortSwigger Web Security Academy, CORS — https://portswigger.net/web-security/cors — embasa: regras 3, 4 e 7 (reflexão de origem, `null`, confiança em subdomínio, correspondência por prefixo/sufixo).
- PortSwigger Web Security Academy, DOM-based XSS — https://portswigger.net/web-security/cross-site-scripting/dom-based — embasa: fontes e sumidouros de DOM, distinção refletida/armazenada/DOM nos Conceitos.

**Sites/guias de referência**

- OWASP Cheat Sheet Series, Content Security Policy — https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html — embasa: regras 18 a 26 (nonce, hash, `strict-dynamic`, `object-src`, `base-uri`, `frame-ancestors`, modo relatório, meta tag).
- OWASP Cheat Sheet Series, Cross-Site Scripting Prevention — https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html — embasa: regras 10 a 17 (codificação por contexto, sumidouros, sanitização, escape hatches, tipos confiáveis, filtros genéricos).
- OWASP Cheat Sheet Series, Cross-Site Request Forgery Prevention — https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — embasa: regras 27 a 37 (token sincronizado, duplo envio assinado, metadados de busca, verificação de origem, SameSite, CSRF no cliente).
- OWASP Cheat Sheet Series, HTTP Headers — https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html — embasa: regras 44 a 50 (conjunto mínimo de cabeçalhos, valores, cabeçalhos obsoletos).
- OWASP Cheat Sheet Series, Clickjacking Defense — https://cheatsheetseries.owasp.org/cheatsheets/Clickjacking_Defense_Cheat_Sheet.html — embasa: regras 51 a 54.
- OWASP Cheat Sheet Series, Unvalidated Redirects and Forwards — https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html — embasa: regras 61 e 62.
- OWASP Cheat Sheet Series, HTML5 Security — https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html — embasa: regras 9 e 63 a 65 (troca de mensagens, armazenamento web, sandbox de frame, CORS).
- OWASP Secure Headers Project — https://owasp.org/www-project-secure-headers/ — aberto; a página remete o conteúdo ao repositório do projeto, usada só como confirmação do escopo.
- MDN Web Docs, Same-origin policy — https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy — embasa: Conceitos (tupla de origem, assimetria escrita/incorporação/leitura, armazenamento, mutação de domínio obsoleta).
- MDN Web Docs, Cross-Origin Resource Sharing — https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS — embasa: pré-voo, requisições simples, credenciais, `Vary: Origin`, limites do CORS.
- MDN Web Docs, Using HTTP cookies — https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies — embasa: regras 38 a 42 (atributos, prefixos, `Domain`, `Path`).
- MDN Web Docs, Subresource Integrity — https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Subresource_Integrity — embasa: regras 56 e 57.
- MDN Web Docs, Trusted Types API — https://developer.mozilla.org/en-US/docs/Web/API/Trusted_Types_API — embasa: Conceitos e regra 16.
- MDN Web Docs, Strict-Transport-Security — https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Strict-Transport-Security — embasa: regras 44 e 45 (pré-carregamento, primeira visita, redirecionamento sem cabeçalho).
- web.dev, Mitigate cross-site scripting with a strict CSP — https://web.dev/articles/strict-csp — embasa: nonce versus hash, fallback, refatoração de manipuladores em linha.
- web.dev, Making your website cross-origin isolated using COOP and COEP — https://web.dev/articles/cross-origin-isolation-guide — embasa: regras 48 a 50 e decisões sobre isolamento de origem cruzada.
