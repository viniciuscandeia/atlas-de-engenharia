---
assunto: arquitetura-de-clientes
tipo: critica de conteudo
data: 2026-12-24
---
# Crítica: arquitetura-de-clientes

## Achados

### A01 · média · [verificável] · `01-fundamentos-de-arquitetura-de-clientes.md` › Exemplo agnóstico (bloco 4, `confirmar_pedido`)
- **Problema:** o exemplo trata `resposta.erro_de_rede` com `acao="tentar de novo"` em uma escrita não idempotente (confirmar pedido) sem chave de idempotência, e o ramo `senão` grava `resposta.pedido` para qualquer resposta que não seja erro de rede, inclusive a rejeição por `versao_cliente < versao_minima` e a recusa de validação, que o próprio comentário do servidor prevê.
- **Consequência:** quem copia o fluxo duplica pedido quando a confirmação chegou ao servidor e só a resposta se perdeu, e trata rejeição do servidor como sucesso. Contradiz a regra-núcleo 8 do INDICE, a regra 16 de `07` e a regra 33 de `09`.
- **Correção:** gerar `chave = nova_chave_de_idempotencia()` uma vez por intenção, antes do primeiro envio, e reenviar com a mesma chave; separar três ramos: erro de rede (manter dados, repetir com a mesma chave), rejeição do servidor (`versao_minima` leva à tela de atualização; erro de validação volta ao formulário) e sucesso (atualiza o repositório).
- **Fonte:** não se aplica (percurso do pseudocódigo); coerência com `../apis-e-contratos/12-idempotency-keys.md`.
- **Destino:** aplicado: uma chave por intenção, gravada com o comando antes do envio, e ramos para sem resposta, versão não suportada e recusa definitiva no exemplo do 01.

### A02 · baixa · [verificável] · `INDICE.md` › Bibliografia essencial
- **Problema:** "Gustafson, Resilient Web Design". O livro é de Jeremy Keith, como os tópicos 01, 08 e 11 citam. Aaron Gustafson é o autor do artigo "Understanding Progressive Enhancement", citado em 11.
- **Consequência:** citação atribuída à pessoa errada no arquivo que todo leitor abre primeiro.
- **Correção:** "Keith, Resilient Web Design".
- **Fonte:** https://resilientwebdesign.com/ (página do livro: "Resilient Web Design, by Jeremy Keith").
- **Destino:** aplicado: autoria corrigida para Keith no INDICE.md (autor conferido em resilientwebdesign.com).

### A03 · baixa · [verificável] · `02-componentizacao-e-composicao-de-interface.md` › Exemplo agnóstico (blocos 3 e 5)
- **Problema:** (1) `usarMetodos` substitui o estado por `{carregando: verdadeiro}` e por `{erro, carregando: falso}`, sem `metodos`; `Pagamento` executa `metodos.mapear(...)` antes de testar `carregando` e `erro`, então quebra na troca de país e em toda falha. (2) `aoTentarNovamente = recarregar` usa uma função que `usarMetodos` não devolve. (3) `selecionadoId` sobrevive à troca de `pais`: o botão Confirmar fica habilitado com um método que não está mais na lista. (4) a busca escrita à mão em efeito contradiz a regra 22 de `07` e os dois booleanos soltos (`carregando`, `erro`) contradizem a regra 5 de `06`.
- **Consequência:** o exemplo que deveria ensinar estado mínimo e pureza reproduz três antipadrões da própria pasta.
- **Correção:** `usarMetodos` devolve união fechada (`carregando | falha{erro, recarregar} | pronto{metodos}`); `Pagamento` trata os estados antes de mapear; `selecionadoId` é derivado para `nulo` quando o id não está na lista atual (ou o componente é recriado por chave `pais`); nota apontando que em produto real a busca passa pela camada de cache de `07`.
- **Fonte:** não se aplica (percurso do pseudocódigo).
- **Destino:** aplicado: `usarMetodos` devolve carregando, falha ou pronto, cancela a busca superada, e a seleção é derivada; trocar de país recria o componente.

### A04 · baixa · [verificável] · `04-modularizacao-da-aplicacao-cliente.md` › Regra 2 × Exemplo agnóstico (regras verificáveis)
- **Problema:** a regra 2 e o Conceito dizem "apresentação → domínio → dados (via abstração)"; o exemplo declara `tag(domain) pode depender de: nada` e `tag(data) pode depender de: domain`, com o modelo `Pedido` em `data/pedidos/public`. `RegrasDePreco.calcularTotal(pedido)` vive em `domain/` e recebe `Pedido`, que está em `data/`: a regra automática do próprio exemplo reprova o código do exemplo.
- **Consequência:** o agente não sabe para que lado aponta a seta entre domínio e dados nem onde moram os modelos; qualquer escolha viola metade do texto.
- **Correção:** decidir uma forma e alinhar regra e exemplo. A coerente com "dependências para dentro": modelos de domínio (`Pedido`) e a interface `PedidosRepositorio` em `domain/`; `data/` implementa e depende de `domain/`; regra 2 reescrita como "apresentação → domínio ← dados (dados implementam o contrato que o domínio define)".
- **Fonte:** não se aplica (percurso do exemplo).
- **Destino:** aplicado: forma única apresentação → domínio ← dados no conceito, na tabela, na regra 2, no checklist e no exemplo; modelos e contrato em `domain/`.

### A05 · média · [verificável] · `05-composicao-de-front-ends-independentes.md` › Regra 22 × `../identidade-e-acesso/12-autenticacao-por-tipo-de-cliente.md` regras 8 a 11
- **Problema:** "o hospedeiro obtém a credencial e a entrega às partes, que a enviam em suas requisições". Em identidade-e-acesso/12 a posição dominante para aplicação de navegador é o intermediário no servidor: "Nenhum token chega ao JavaScript", sessão por cookie opaco `HttpOnly`. Entregar a credencial a cada parte põe o token no JavaScript de todos os times, exatamente onde um XSS de qualquer parte o lê.
- **Consequência:** arquitetura de micro front-ends com token portador distribuído no navegador, contra a recomendação do assunto dono de autenticação.
- **Correção:** "DEVE tratar autenticação como responsabilidade do hospedeiro e do seu intermediário no servidor: a sessão é um cookie opaco, as partes chamam APIs de mesma origem e não recebem credencial; o hospedeiro entrega às partes só a identidade para exibição. Quando não houver componente servidor, vale a exceção de identidade-e-acesso/12 regra 11 (token só em memória, vida curta), entregue por função do hospedeiro e nunca gravado pelas partes." Ajustar o `config` do exemplo (já só leva `usuario: Identidade`, que está correto).
- **Fonte:** `../identidade-e-acesso/12-autenticacao-por-tipo-de-cliente.md` (linhas 18, 50 a 53).
- **Destino:** aplicado: regra 22 reescrita: sessão por cookie opaco, partes sem credencial, exceção sem componente servidor remetida a identidade-e-acesso/12.

### A06 · média · [julgamento] · `05-composicao-de-front-ends-independentes.md` › Regra 19 e Exemplo (manifesto de descoberta)
- **Problema:** o hospedeiro executa `importarComTempoMaximo(entrada.url)` com a URL que o manifesto devolve, e nenhuma regra, decisão ou checklist trata a integridade dessa cadeia: origem permitida, política de conteúdo, verificação de integridade do pacote, quem pode escrever no manifesto. O exemplo ainda lê `entrada.alturaMinima`, `entrada.rota` e `entrada.nome`, campos que o manifesto mostrado não tem.
- **Consequência:** o manifesto vira o ponto único que decide que código roda com a sessão do usuário em todas as páginas; quem o altera (ou o serviço de descoberta comprometido) executa código arbitrário no produto inteiro.
- **Correção:** regra nova: "DEVE restringir as origens de onde partes podem ser carregadas (lista fechada na política de conteúdo do hospedeiro), publicar o manifesto com controle de escrita e trilha de auditoria e, quando a URL for versionada e imutável, registrar no manifesto o resumo criptográfico do pacote e verificá-lo na carga." Link para `../seguranca-por-design/05-seguranca-no-navegador.md` e `13-seguranca-da-cadeia-de-suprimentos.md`. Completar o manifesto do exemplo com os campos usados.
- **Fonte:** não se aplica.
- **Destino:** aplicado: regra 31 e item de checklist novos; manifesto com resumo, altura e rota; origem e integridade conferidas; carga que chega depois da troca de rota é descartada.

### A07 · média · [verificável] · `06-gerencia-de-estado-no-cliente.md` › Exemplo agnóstico (redutor `EnvioDeComentario`) e "Pontos"
- **Problema:** (1) o exemplo aplica a uma escrita a técnica de leitura "descartar resposta superada": `Enviando{1}` falha por tempo esgotado, o usuário reenvia (`Enviando{2}`), o `Sucesso(1)` atrasado é ignorado pela guarda e `Sucesso(2)` chega: o servidor gravou dois comentários e a tela mostra um envio. O texto final elogia justamente isso ("a resposta atrasada de um envio anterior é descartada"). (2) nenhuma transição volta a `Ocioso`, e `podeEnviar` exclui `Enviado` enquanto o redutor aceita `Enviar` em `Enviado`: depois do primeiro comentário o botão nunca mais habilita.
- **Consequência:** duplicidade silenciosa em toda escrita modelada por esse molde; formulário travado após o primeiro sucesso.
- **Correção:** para escrita, o identificador da tentativa é a chave de idempotência, criada ao entrar em `Enviando` pela primeira vez e reutilizada no reenvio (`Falhou{motivo, chave}` → `Enviando{chave}`); a resposta de qualquer tentativa com a mesma chave é aceita. Acrescentar `(Enviado, RascunhoAlterado) -> Ocioso` e alinhar `podeEnviar` com o redutor. Reescrever a frase final: descarte por identidade vale para leituras; escritas repetidas dependem de idempotência no servidor (`../apis-e-contratos/12-idempotency-keys.md`).
- **Fonte:** não se aplica (percurso do pseudocódigo).
- **Destino:** aplicado: regra 13, checklist e redutor: `SemResposta` guarda chave e texto, repete com a mesma chave e aceita sucesso atrasado de qualquer tentativa.

### A08 · média · [verificável] · `07-estado-de-servidor-e-busca-de-dados-no-cliente.md` › Exemplo agnóstico (`revalidar`, `cancelar`, `invalidarPrefixo`)
- **Problema:** três defeitos no caminho de leitura. (1) `p.aoTerminar: e.promessaEmVoo = nulo` não confere se a promessa ainda é a registrada: `cancelar` zera o campo, uma nova `revalidar` grava `p2`, e quando a busca cancelada `p1` termina ela apaga `p2`; a deduplicação se perde e a resposta de `p2` é descartada se uma terceira busca trocar o controle. (2) `invalidarPrefixo` chama `revalidar`, que devolve a promessa em voo se houver: uma busca de outra chave da família, iniciada antes da escrita, é reaproveitada, seu resultado pré-escrita recebe `buscadoEm = agora()` e fica "fresco" pelo prazo inteiro. (3) `ler` com entrada em `falhou` e sem valor chama `revalidar` a cada leitura: em interface declarativa isso é uma rajada de requisições sem recuo enquanto a rede estiver fora.
- **Consequência:** depois de salvar, listas da mesma família continuam mostrando o estado anterior como se fosse atual (o antipadrão que o tópico lista); requisições duplicadas; tempestade de buscas em falha.
- **Correção:** `p.aoTerminar: se e.promessaEmVoo == p: e.promessaEmVoo = nulo`; em `invalidarPrefixo`, cancelar a busca em voo antes de revalidar (`cancelar(k); revalidar(k)`); em `ler`, não revalidar entrada em `falhou` antes de `proximaTentativaEm` (recuo com jitter, regra 16).
- **Fonte:** não se aplica (percurso do pseudocódigo).
- **Destino:** aplicado: regra 8 e nota: o padrão varia entre bibliotecas, com as duas documentações abertas.

### A09 · média · [verificável] · `07-estado-de-servidor-e-busca-de-dados-no-cliente.md` › Regra 10 e Exemplo agnóstico (`escrever`)
- **Problema:** a receita de atualização otimista só é correta com uma escrita por vez na chave. Duas escritas concorrentes A e B sobre a mesma lista: A guarda `v0` e aplica `v1`; B guarda `v1` e aplica `v2`. Se A falha, restaura `v0` e apaga o efeito otimista de B, que ainda vai ter sucesso; se B falha, restaura `v1`, que contém o efeito de A já revertido ou ainda não confirmado. Além disso, o `finalmente` de A invalida e revalida enquanto B está em voo: a busca devolve o servidor sem B e sobrescreve o valor otimista de B (o item "pula" e volta).
- **Consequência:** marcar dois itens em sequência rápida, o caso mais comum de otimismo, produz reversão errada e piscada; a regra 10 é apresentada como completa.
- **Correção:** acrescentar à regra 10 e ao exemplo: (a) desfazer aplicando o inverso da própria mudança sobre o valor corrente (remover o item provisório pelo id, reverter o campo daquele item), não restaurando a foto inteira; (b) revalidar só quando não houver outra escrita em voo para a mesma família (contador de escritas pendentes por prefixo); (c) enquanto o contador for maior que zero, buscas da família ficam canceladas ou têm o resultado descartado.
- **Fonte:** https://tkdodo.eu/blog/concurrent-optimistic-updates-in-react-query sustenta a parte da invalidação com outra escrita em voo (ver Conferência factual); a parte da reversão por foto vem do percurso do pseudocódigo, o artigo não a trata.
- **Destino:** aplicado: conceito, regra 10, checklist, antipadrão e exemplo: desfaz só a própria mudança e revalida quando a última escrita da família termina.

### A10 · baixa · [verificável] · `07-estado-de-servidor-e-busca-de-dados-no-cliente.md` › Regra 8 e primeira Nota minoritária
- **Problema:** "em vez de aceitar o padrão (frescor zero, que revalida a cada uso)" e "a posição dominante em guias de camada de cache de consulta é, na prática, a mesma (padrão zero)". Frescor zero é o padrão de uma biblioteca; outras têm padrão oposto (ler do cache sem revalidar nunca) ou janela de deduplicação de segundos. O texto, que deve ser agnóstico, afirma como geral o comportamento de um produto.
- **Consequência:** quem usa biblioteca com padrão "cache primeiro" lê a regra, conclui que o pior caso é excesso de requisições e fica com dado velho indefinidamente.
- **Correção:** "DEVE definir prazo de frescor explícito por tipo de dado e conhecer o padrão da biblioteca adotada: há bibliotecas cujo padrão é revalidar a cada uso e outras cujo padrão é nunca revalidar o que está em cache." Ajustar a nota no mesmo sentido.
- **Fonte:** https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults e https://www.apollographql.com/docs/react/data/queries (ver Conferência factual).
- **Destino:** aplicado: exemplo refeito: busca cancelada ou substituída não toca na entrada, invalidação cancela antes de revalidar, falha tem recuo e nenhuma entrada fica presa em "buscando".

### A11 · média · [verificável] · `08-roteamento-e-navegacao-no-cliente.md` › Exemplo agnóstico (`navegar`, `ao_voltar_ou_avancar`, `guarda`)
- **Problema:** (1) em voltar/avançar o navegador já trocou a entrada ativa antes de o tratador rodar; `salvar_rolagem(historico.entrada_atual)` grava a rolagem da tela que está saindo na entrada de destino e `restaurar_rolagem(historico.entrada_atual)` lê esse mesmo valor: a rolagem "restaurada" é a da página errada, contra a regra 16. (2) se a navegação por voltar for cancelada (`resultado.cancelado`), o endereço já mudou e a tela não: endereço e tela divergem, contra a regra 6. (3) `guarda` é definida e nunca chamada; `navegar` dispara código e dados antes de qualquer verificação, contra a regra 15. (4) `origem` não é definida e não há ramo de erro para a rota `erro = ...` declarada.
- **Consequência:** o roteador copiado do exemplo quebra exatamente os três comportamentos que as regras 6, 15 e 16 exigem.
- **Correção:** salvar a rolagem ao sair, antes de qualquer mudança de entrada (no início de `navegar` para navegação nova; continuamente ou no evento de saída para voltar/avançar, guardada por chave da entrada anterior); `ao_voltar_ou_avancar` recebe a entrada de destino e não chama `historico.substituir`; em cancelamento de voltar/avançar, renderizar o destino mesmo assim ou restaurar a entrada anterior; chamar `guarda(nav, sessao)` logo após `casar` e antes de `em_paralelo`; acrescentar `se resultado.erro: renderizar(rota.erro)`.
- **Fonte:** https://developer.mozilla.org/en-US/docs/Web/API/Window/popstate_event (ver Conferência factual).
- **Destino:** aplicado: exemplo refeito: rolagem salva pela entrada que sai, voltar não regrava o histórico, guarda antes de carregar, e telas de erro e não encontrado.

### A12 · média · [verificável] · `09-formularios-e-entrada-de-dados.md` › Regra 33, regra 36 e Exemplo agnóstico (`aoEnviar`, `aoSairDoCampo`)
- **Problema:** (1) `enviar(payload(...), chaveIdempotencia)` usa uma chave que o exemplo não cria nem guarda, e nenhuma regra diz o ciclo de vida dela no cliente: criada uma vez por intenção, reutilizada em "tentar de novo" (regra 36) e depois de recarregar ou reabrir o rascunho (regra 37), trocada quando o conteúdo muda. Se a chave nasce dentro de `aoEnviar`, cada nova tentativa após tempo esgotado é uma operação nova e duplica. (2) `aoSairDoCampo` faz `campo.erro = validar(campo)` sem olhar a origem: passar com Tab por um campo com erro do servidor apaga o erro sem o valor ter mudado, contra a regra 26.
- **Consequência:** a proteção contra duplicidade que a regra 33 delega ao servidor não funciona no caso que a motivou (repetir após tempo esgotado, duas abas, recarga); erro do servidor some da tela e o reenvio falha de novo.
- **Correção:** regra nova na seção "Envio e duplicidade": "DEVE gerar a chave de idempotência quando o formulário entra em `enviando` pela primeira vez para aquele conteúdo, guardá-la no estado do formulário (e no rascunho persistido), reutilizá-la em toda nova tentativa e descartá-la no sucesso ou quando o payload mudar." No exemplo: `form.chave = form.chave ou novaChave()` antes de `enviar`, `form.chave = nulo` em `aoAlterar` e no sucesso; em `aoSairDoCampo`, `se campo.erro.origem != servidor: campo.erro = validar(campo)`.
- **Fonte:** `../apis-e-contratos/12-idempotency-keys.md` e sua crítica (`_pesquisa/criticas/apis-e-contratos.md`, A05, sobre o cliente do exemplo).
- **Destino:** aplicado: regra 63, fase `pendente` e exemplo: conteúdo e chave gravados antes do envio e repetidos até sucesso, recusa definitiva ou desistência da pessoa. Difere da correção sugerida: editar o texto não troca a chave de um envio sem resposta.

### A13 · média · [julgamento] · `10-estrategias-de-renderizacao.md` › Conceitos ("Componentes só de servidor"), regras 10 e 11
- **Problema:** o tópico trata componentes só de servidor apenas como leitura e diz que a interatividade vem de componentes de cliente. Falta a outra metade do modelo: funções de servidor chamadas pelo cliente (escritas disparadas da interface) são pontos de entrada HTTP públicos, mesmo quando nenhum link as expõe, e os argumentos serializados que chegam do cliente são entrada não confiável. Busquei "função de servidor", "ação de servidor", "server action" e "server function" em `assuntos/`: nada sobre isso.
- **Consequência:** o agente trata a função como chamada interna, sem autenticação, autorização nem validação de argumentos; é a classe de falha que gerou as correções de segurança mais graves desse modelo.
- **Correção:** regra nova: "DEVE tratar toda função de servidor invocável pelo cliente como endpoint público: autenticar, autorizar por recurso e validar a forma dos argumentos dentro da função, sem confiar em que ela só é chamada pela interface que a importa; manter o runtime de componentes de servidor atualizado, porque a desserialização da fronteira é superfície de ataque." Antipadrão correspondente e link para `12` e `../seguranca-por-design/`.
- **Fonte:** https://react.dev/reference/rsc/use-server (seção de segurança: argumentos são controlados pelo cliente e a autorização deve ser validada em cada função) e https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components (ver Conferência factual).
- **Destino:** aplicado: conceito, regra 25 e checklist: função de servidor invocável é endpoint público.

### A14 · baixa · [verificável] · `11-hidratacao-e-interatividade-progressiva.md` › Exemplo agnóstico (marcação da ilha)
- **Problema:** dentro de `<script type="application/json">` o exemplo escreve `{"postId": 42, "total": 3}  <!-- escapado, sem segredos -->`. O conteúdo de `script` é texto: o comentário faz parte da cadeia e `lerJSON` falha. O formulário nativo `method="POST"` também aparece sem campo anti-falsificação, embora funcione com cookie de sessão.
- **Consequência:** o exemplo de estado inicial não é lido pelo carregador do próprio exemplo.
- **Correção:** mover a anotação para fora do elemento `script`; acrescentar ao formulário o campo oculto de proteção contra falsificação de requisição com remissão a `../seguranca-por-design/05-seguranca-no-navegador.md`.
- **Fonte:** não se aplica (percurso do exemplo).
- **Destino:** aplicado: comentário retirado de dentro do elemento de dados; campo antifalsificação no formulário, com remissão.

### A15 · média · [verificável] · `12-fronteira-entre-cliente-e-back-end.md` › Conceitos (BFF), regra 14 × `../identidade-e-acesso/12-autenticacao-por-tipo-de-cliente.md`
- **Problema:** o tópico define BFF só como camada de agregação e manda "manter preocupações transversais (autenticação do perímetro...) fora do código de adaptação do BFF". Em identidade-e-acesso/12 o mesmo nome designa o componente confidencial que executa o fluxo de autorização, guarda os tokens e mantém a sessão por cookie da aplicação de navegador (regras 8 a 10). O leitor que segue a regra 14 daqui tira do BFF justamente o papel que o assunto vizinho lhe dá, e nada no tópico 12 avisa da segunda acepção.
- **Consequência:** BFF de aplicação web projetado sem custódia de tokens, com token no JavaScript, ou dois componentes distintos chamados BFF sem que o time perceba.
- **Correção:** em Conceitos: "Em aplicação de navegador, o BFF costuma acumular um segundo papel: intermediário de autenticação, que guarda os tokens no servidor e fala com o navegador por cookie de sessão; ver identidade-e-acesso/12." Reescrever a regra 14: fora do BFF ficam limitação de taxa, roteamento e observabilidade de perímetro; a custódia de sessão e de tokens do navegador é do BFF (ou de um intermediário dedicado à frente dele), nunca do cliente.
- **Fonte:** `../identidade-e-acesso/12-autenticacao-por-tipo-de-cliente.md` (linhas 18 e 50 a 52).
- **Destino:** aplicado: conceito, regra 14 e checklist: BFF como intermediário de autenticação, com remissão a identidade-e-acesso/12.

### A16 · média · [verificável] · `12-fronteira-entre-cliente-e-back-end.md` › Exemplo agnóstico (BFF móvel e `aoCancelar`)
- **Problema:** (1) `GET /movel/pedido/{id}/tela` chama `servicoPedidos.obter(id)` sem autenticar o chamador nem repassar a identidade; a checagem de dono só aparece no `POST .../cancelar`. O texto final afirma "a regra de dono está só no serviço", mas na leitura nada mostra o serviço recebendo de quem é a chamada: qualquer id devolve a tela de qualquer pedido. (2) o tempo limite de 300 ms vale também para o dado principal `p`, e o exemplo não diz o que responder quando ele falha. (3) o cliente decide por `resultado.codigo == 409`, o status HTTP, e ignora o código de erro `FORA_DO_PRAZO` que o servidor envia; qualquer outro 409 (conflito de versão) vira "Fora do prazo". (4) 403, erro de rede e 5xx não são tratados.
- **Consequência:** o exemplo de referência da fronteira ensina leitura sem controle de acesso por objeto e ramificação por status, contra a regra 3 do próprio tópico e contra a correção já aplicada em apis-e-contratos/12 (decidir pelo código do corpo).
- **Correção:** no BFF: `chamador = autenticar(requisicao)` e `servicoPedidos.obter(id, em_nome_de = chamador)`, com o serviço devolvendo 404 ou 403 a quem não é dono; `se p falhou: responder erro` (só os secundários degradam). No cliente: `se resultado.erro.codigo == "FORA_DO_PRAZO": ...; senão tratar por categoria` conforme `14`.
- **Fonte:** `_pesquisa/criticas/apis-e-contratos.md` A05 (decidir pelo código de erro, não pelo status); `../erros-e-validacao/19-mensagens-de-erro-por-audiencia.md` regra 9.
- **Destino:** aplicado: BFF autentica e repassa a identidade, falha do dado principal responde erro, cancelamento repetido responde sucesso, e o cliente decide pelo `code` com saída para rede, 401 e 5xx.

### A17 · média · [verificável] · `13-interface-dirigida-pelo-servidor.md` › Tabela "Fronteira servidor × cliente", regras 10 e 11, Exemplo agnóstico
- **Problema:** (1) a tabela põe "texto já formatado e localizado" no servidor e "idioma do sistema, formatação de moeda" no cliente; a regra 11 manda o servidor enviar texto formatado e a regra 10 manda o cliente resolver "formatação de moeda". A requisição do exemplo não envia localidade nem fuso, então o servidor não tem como localizar. (2) o payload do exemplo não passa pelo cliente do exemplo: `c5` e `c6` são referenciados e não existem em `dados` (o estágio 2 "valida ids, referências" devolve tela de contingência); `titulo:1` não está em `tipos-suportados`, e a resposta traz `carrossel:2` e `mapa_interativo:1`, que `montar` teria trocado ou removido. (3) a checagem de nó essencial desconhecido está dentro do laço de renderização, depois de nós já desenhados, contra a regra 5.
- **Consequência:** preço exibido com moeda ou separador da localidade errada, porque cada lado supõe que o outro formata; exemplo que não serve de caso de teste dourado.
- **Correção:** regra única: valores monetários trafegam como quantia + código de moeda; o servidor formata quando recebe a localidade na requisição (cabeçalho obrigatório ao lado das capacidades), senão o cliente formata com a localidade do aparelho; nunca os dois. Tirar "formatação de moeda" de um dos lados da tabela conforme a escolha. No exemplo: acrescentar `localidade` e `fuso` à requisição, `titulo:1` às capacidades, `c5`/`c6` a `dados`, e mover a decisão de essencial para `compilar`.
- **Fonte:** não se aplica (percurso do exemplo); coerência com `20-internacionalizacao-de-texto.md` e `../tempo-dinheiro-e-identificadores/`.
- **Destino:** aplicado: um lado só formata: o servidor quando recebe localidade e fuso, senão o cliente; tabela, regras 10 e 11, checklist e exemplo alinhados, com o essencial desconhecido decidido antes de desenhar.

### A18 · alta · [verificável] · `15-persistencia-local-no-cliente.md` › Regra 17 × `14-estados-de-interface-e-resiliencia-a-rede.md` regra 24 × `09-formularios-e-entrada-de-dados.md` regra 28
- **Problema:** 15 regra 17: "DEVE apagar, no encerramento de sessão, todo dado local ligado ao usuário (bancos, caches, arquivos...), e fazê-lo também no caso de sessão expirada ou revogada". 14 regra 24: sessão expirada deve "preservar o trabalho em andamento (rascunho, formulário), levar o usuário à reautenticação e retomar". 09 regra 28: "reautenticar mantendo o rascunho". O exemplo de 15 (`encerrarSessao`) apaga todos os bancos do usuário, o que inclui rascunhos e itens ainda não enviados, a classe "exclusivo do dispositivo" para a qual o próprio tópico diz que perda é falha de produto.
- **Consequência:** expiração de sessão é evento de rotina (inatividade, aparelho offline por horas). Quem segue 15 apaga rascunhos e escritas pendentes a cada expiração; quem segue 14 mantém dado de uma conta legível no aparelho sem sessão. As duas regras são DEVE e se anulam.
- **Correção:** separar três casos na regra 17 e no exemplo. (a) Saída pedida pelo usuário: apagar tudo; se houver dado exclusivo não enviado, avisar e oferecer enviar ou descartar antes. (b) Sessão expirada: apagar caches de resposta e material de sessão; manter os dados exclusivos do dispositivo, vinculados ao identificador da conta e inacessíveis pela interface até a reautenticação da mesma conta; apagar se outra conta entrar ou após prazo máximo definido. (c) Revogação, conta desativada ou sinal de comprometimento: apagar tudo, sem exceção. Ajustar 14 regra 24 e 09 regra 28 para remeter a essa regra.
- **Fonte:** não se aplica (contradição interna entre três tópicos).
- **Destino:** aplicado: três casos separados na regra 17 do 15, com tabela, sinal que distingue cada caso, prazo, saídas do estado bloqueado, retomada após fechamento e aviso entre abas; 14 (regra 24) e 09 (regras 28 e 40) remetem a ela; fechado também em `identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais.md`, regra 31, que manda o 401 final trazer um `code` que separe sessão expirada de sessão revogada ou conta desativada.

### A19 · média · [verificável] · `15-persistencia-local-no-cliente.md` › Exemplo agnóstico (`abrir`, `migrar`, `gravar`, `aoRequisitar`)
- **Problema:** (1) `MIGRACOES` tem chaves 1 a 4; em banco recém-criado a versão de origem é 0 (ou inexistente), `migrar` lança "sem caminho de 0" e `iniciar` cai no plano de falha, que tenta exportar rascunhos de um banco que não existe: toda primeira execução e toda execução pós-despejo passam pelo ramo de erro, justamente os casos que a regra 2 exige funcionar. (2) `se db.versaoNoDisco > SCHEMA_ATUAL` vem depois de `bancoLocal.abrir(versaoDesejada = SCHEMA_ATUAL)`; a regra 8 do próprio tópico diz que abrir com versão menor falha, então o teste nunca é alcançado. (3) em cota excedida, `liberarEspaco(db, politica = "mais antigos primeiro", ate = 20%)` não distingue classe: os registros mais antigos podem ser rascunhos e itens não enviados. (4) `aoRequisitar` usa "rede primeiro, cache como reserva" para navegação sem limite de tempo, o caso que 14 descreve como espera do tempo-limite inteiro em rede que finge funcionar.
- **Consequência:** primeira abertura falha ou "refaz dados locais" sem motivo; rebaixamento de versão quebra sem modo seguro; cota cheia apaga o único dado que não pode ser perdido.
- **Correção:** acrescentar `0: (db) -> criarEsquemaInicial(db)`; tratar a versão maior no erro de abertura (`falhar com versaoMaior: retornar modoSeguro()`); `liberarEspaco(db, classes = [recriavel], ...)` e, se não bastar, degradar com aviso sem tocar em exclusivos; navegação com "rede primeiro com limite curto (ex.: 3 s), depois cache".
- **Fonte:** https://developer.mozilla.org/en-US/docs/Web/API/IDBVersionChangeEvent/oldVersion (versão de origem 0 quando o banco ainda não existe) e https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB (erro de versão ao abrir com número menor que o do disco); ver Conferência factual.
- **Destino:** aplicado: migração desde a versão 0, versão maior tratada como falha de abertura com modo seguro, liberação de espaço só de recriáveis, exportação antes de recriar e limite curto na navegação.

### A20 · média · [verificável] · `14-estados-de-interface-e-resiliencia-a-rede.md` › Regra 25 e Exemplo agnóstico (`carregar`)
- **Problema:** (1) a regra 25 só colapsa renovações de requisições simultâneas do mesmo contexto. Duas abas (ou aplicativo e extensão de compartilhamento) com token de renovação rotativo renovam ao mesmo tempo, a segunda apresenta um token já trocado, o emissor detecta reuso e revoga a família: usuário deslogado nas duas. `../identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais.md` (regra 19, decisões e antipadrão "deslogados após abrir várias abas") exige serialização no cliente além da tolerância no servidor; aqui não há a metade do cliente. (2) no exemplo, `renovarSessaoUmaVez().entao(() => carregar(...)); retornar` não tem ramo de falha (a região fica em "carregando" para sempre) nem limite: se a nova credencial também recebe 401, o ciclo renova e recarrega sem fim. (3) com 429 ou 503 o laço espera `instrucaoDeEspera` inteira dentro das tentativas automáticas, mostrando esqueleto por minutos, contra as regras 15 e 23 (exibir o estado com previsão). (4) não há identidade da carga: duas chamadas de `carregar` para a mesma região (troca de filtro) aplicam a resposta que chegar por último. (5) `atualizando` não volta a `falso` no caminho de erro.
- **Consequência:** logout "aleatório" com várias abas; região travada ou laço de renovação contra o servidor de identidade; espera muda de minutos.
- **Correção:** regra 25: "...uma única renovação por requisições concorrentes e por contextos concorrentes (abas, processos): trava entre contextos ou contexto único responsável pela renovação, com os demais relendo a credencial renovada; ver identidade-e-acesso/11 regra 19. Com sessão por cookie mantida por intermediário no servidor, a serialização fica no servidor." No exemplo: `renovarSessaoUmaVez()` com `.senao(() => regiao.fase = "sessao_expirada")`, no máximo uma renovação por carga; espera instruída acima de poucos segundos sai do laço para o estado "limitado/indisponível" com previsão e reagenda; token de carga comparado antes de aplicar o resultado; `atualizando = falso` em todos os desfechos.
- **Fonte:** `../identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais.md` (linhas 68, 92 e 146).
- **Destino:** aplicado: regra 25 do 14 vale entre abas e processos, com remissão a identidade-e-acesso/11; exemplo com identidade da carga, renovação única, renovação sem resposta separada da recusada e fases `limitado` e `sessao_expirada`.

### A21 · baixa · [verificável] · `14-estados-de-interface-e-resiliencia-a-rede.md` › Regra 17 e checklist × `09-formularios-e-entrada-de-dados.md` regra 31
- **Problema:** 14 pede "bloquear duplo envio na interface" e o checklist confere "botão de envio é bloqueado durante a requisição"; 09 regra 31 manda manter o botão "focável e habilitado" e trata botão desabilitado no envio como antipadrão.
- **Consequência:** revisor que usa o checklist de 14 reprova a implementação que 09 exige, e o contrário.
- **Correção:** em 14: "ignorar reenvios por guarda de estado enquanto a requisição está em curso (o botão permanece focável; ver 09 regra 31)" e o item de checklist no mesmo termo.
- **Fonte:** não se aplica.
- **Destino:** aplicado: regra 17, checklist e antipadrão do 14: ignorar por guarda de estado, com o botão focável, como na regra 31 do 09.

### A22 · média · [verificável] · `23-convivencia-com-versoes-antigas-em-campo.md` › Exemplo agnóstico (contrato de política, `avaliarPolitica`, encerramento em etapas)
- **Problema:** o contrato tem um só campo `versao_minima` e uma data `bloqueio_a_partir_de`, e o exemplo não fecha em nenhuma das duas leituras. (i) Se `versao_minima` já sobe em T0 (é o que `avaliarPolitica` supõe ao devolver `AVISO_SUAVE` para quem está abaixo dela antes da data), o bloco seguinte diz que o servidor responde `CLIENTE_VERSAO_NAO_SUPORTADA` "a qualquer rota quando a versão está abaixo do piso": o cliente mostra aviso dispensável enquanto todas as chamadas falham. (ii) Se `versao_minima` só sobe em T (é o que a linha do tempo diz), o ramo `AVISO_SUAVE` nunca é alcançado e nada no contrato diz ao cliente quais versões serão bloqueadas na data; elas só recebem o aviso genérico de "abaixo da recomendada". Além disso, a decisão usa `dataAtual` do aparelho (relógio atrasado adia o bloqueio no cliente, e o servidor já recusa) e não há tratamento, no cliente, do erro de versão recebido em uma rota qualquer.
- **Consequência:** quem copia o contrato entrega ou um aplicativo "com aviso suave" que não funciona, ou um encerramento sem o aviso crescente que as regras 16 e 17 exigem.
- **Correção:** separar os campos: `versao_minima` (em vigor, a mesma que o servidor aplica) e `proxima_versao_minima` + `vigora_em`. Em `avaliarPolitica`: abaixo de `versao_minima` → bloqueio; abaixo de `proxima_versao_minima` → aviso com urgência crescente até `vigora_em`; abaixo de `versao_recomendada` → aviso dispensável. Usar a hora do servidor devolvida na resposta, não a do aparelho. Acrescentar: "ao receber `CLIENTE_VERSAO_NAO_SUPORTADA` em qualquer rota, exibir a tela de bloqueio com os dados do corpo".
- **Fonte:** não se aplica (percurso do exemplo contra as regras 2, 16 e 17 do próprio tópico).
- **Destino:** aplicado: `versao_minima` é a em vigor; `proxima_versao_minima` e `vigora_em` só graduam o aviso, com a hora do servidor; quem bloqueia é o servidor.

### A23 · baixa · [verificável] · `23-convivencia-com-versoes-antigas-em-campo.md` › Exemplo agnóstico (`compararVersao`, resposta 426)
- **Problema:** (1) `compararVersao` percorre `zip(partes(a), partes(b))`, que para no menor comprimento: `4.8` e `4.8.1` saem iguais, e o cliente `4.8` passa por um piso `4.8.1`. O exemplo existe para ilustrar a regra 4 (comparação correta). A função é definida como `compararVersao` e chamada como `comparar`. (2) O status 426 significa, no HTTP, que o servidor exige troca de protocolo e vem com o cabeçalho `Upgrade` indicando o protocolo; usá-lo para "atualize o aplicativo" foge da semântica e pode ser tratado por intermediários e bibliotecas como negociação de protocolo.
- **Consequência:** versão abaixo do piso liberada em caso de número com menos componentes; status com significado diferente do pretendido.
- **Correção:** "completar com zeros a lista mais curta antes de comparar" (ou comparar o número de compilação monotônico). Na resposta, usar um status de erro de cliente genérico da convenção do produto (por exemplo 400 ou 403, conforme `../apis-e-contratos/`) e deixar a distinção no `codigo` estável do corpo, que é o que a regra 26 pede.
- **Fonte:** https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/426 (definição e cabeçalho `Upgrade`; remete à RFC 9110, seção 15.5.22, não aberta por inteiro).
- **Destino:** aplicado: 400 com o corpo de erro padrão e `code` próprio no lugar do 426; regra 26 explica; comparação completa com zeros.

### A24 · média · [verificável] · `25-antipadroes-e-criterios-de-escolha-em-clientes.md` › Exemplo agnóstico (esquema de política de versões) × `23` regra 9 × `16` regra 9
- **Problema:** o esquema define `versao_minima_suportada: N-3` e `campos_novos: opcionais por no minimo 2 ciclos`. Um campo que passa a obrigatório depois de 2 ciclos quebra o cliente N-3, que ainda é suportado e nunca o envia. O tópico 23 (regra 9) e o 16 (regra 9) dizem que o contrato só muda de forma aditiva enquanto houver cliente suportado que não conhece a mudança.
- **Consequência:** a política "síntese" da pasta autoriza exatamente o antipadrão listado em 16 ("servidor adiciona campo obrigatório; clientes antigos falham ao enviar").
- **Correção:** trocar por "campos_novos: opcionais enquanto houver versão suportada que não os envia (no mínimo até a versão mínima suportada passar da versão que os introduziu)".
- **Fonte:** não se aplica (contradição entre tópicos da pasta).
- **Destino:** aplicado: campo novo opcional enquanto houver versão suportada que não o envia.

### A25 · baixa · [verificável] · `25-antipadroes-e-criterios-de-escolha-em-clientes.md` › Exemplo agnóstico (`escolher_arquitetura_de_rota`) × tabela "Renderização por tipo de produto"
- **Problema:** a regra 1 e a tabela tratam "precisa funcionar sem rede" como critério que leva a cliente com persistência local; o roteiro em pseudocódigo não consulta esse critério. Produto offline com sessão curta (coleta em campo, conferência de estoque) cai no passo 2 e recebe "servidor por requisição". Em `classificar`, `destino` nunca é gravado em `mapa`.
- **Consequência:** o roteiro contradiz a tabela no caso em que a escolha errada é mais cara de reverter.
- **Correção:** inserir antes do passo 2: `se perfil.precisa_funcionar_sem_rede: retornar { renderizacao: "cliente com casca instalável", estado: persistência local + sincronização }`; em `classificar`, `mapa[item] = destino`.
- **Fonte:** não se aplica.
- **Destino:** aplicado: ramo de uso sem rede antes dos demais; `mapa` iniciado e preenchido.

### A26 · baixa · [verificável] · `20-internacionalizacao-de-texto.md` › Conceitos (Expansão)
- **Problema:** "até 10 caracteres, +200% a +300%; 11 a 20, +180% a +200%; 21 a 30, +160% a +180%; 31 a 50, +140% a +160%; acima de 70, +30%". A tabela da fonte dá 200–300%, 180–200%, 160–180%, 140–160%, 151–170% (faixa de 51 a 70, omitida no tópico) e 130%. São tamanhos relativos ao original: o próprio tópico converte a última linha (130% virou +30%) e não converte as demais. Lidas como acréscimo, as primeiras faixas ficam 100 pontos acima da fonte (o texto curto dobra ou triplica; não triplica ou quadruplica).
- **Consequência:** número citado errado e incoerente dentro da mesma frase.
- **Correção:** "até 10 caracteres, o texto traduzido ocupa de 2 a 3 vezes o original (+100% a +200%); 11 a 20, +80% a +100%; 21 a 30, +60% a +80%; 31 a 50, +40% a +60%; 51 a 70, +51% a +70%; acima de 70, +30%".
- **Fonte:** https://www.w3.org/International/articles/article-text-size (tabela "Average expansion"; o exemplo da página trata razão 3 como "300% expansion").
- **Destino:** aplicado: percentuais corrigidos para acréscimo sobre o original, com a faixa de 51 a 70.

### A27 · baixa · [verificável] · `20-internacionalizacao-de-texto.md` › Exemplo agnóstico (`mensagem`)
- **Problema:** a cadeia percorrida já inclui a reserva (`[pt-BR, pt, reserva]`). O registro `traducao_ausente` só ocorre quando a chave falta em todos os catálogos, inclusive na reserva, e a linha seguinte formata `catalogo(RESERVA)[chave]`, que acabou de não existir. Quando a chave falta só no idioma ativo (o caso que a tabela de Decisões manda registrar), nada é registrado.
- **Consequência:** tradução ausente fica invisível na telemetria; o caso extremo devolve nulo ou quebra, contra a regra 8.
- **Correção:** registrar quando `loc != idiomaAtivo` ao encontrar a chave; no fim, `registrar("chave_inexistente", chave)` e devolver um texto neutro definido, nunca a chave crua.
- **Fonte:** não se aplica (percurso do pseudocódigo).
- **Destino:** aplicado: queda na reserva e chave inexistente registradas em separado; devolve texto neutro, nunca a chave crua.

### A28 · baixa · [verificável] · `03-sistemas-de-design-e-bibliotecas-de-componentes.md` › Referências (Design Tokens Format Module)
- **Problema:** a referência descreve o formato como "rascunho de prévia 2025.10" e diz que "o texto avisa que não deve ser implementado como estável". A versão 2025.10 é um relatório final do grupo comunitário, de 28 de outubro de 2025, e declara "This specification is considered stable". O aviso de instabilidade é do rascunho de editores em `/tr/drafts/format/`, que é outra coisa.
- **Consequência:** o leitor conclui que não há formato estável de tokens para adotar e inventa o próprio.
- **Correção:** "*Design Tokens Format Module 2025.10* (relatório final do grupo comunitário, versão estável, 28/10/2025) — https://www.designtokens.org/tr/2025.10/format/"; manter o rascunho de editores só como indicação de trabalho em curso.
- **Fonte:** https://www.designtokens.org/tr/2025.10/format/
- **Destino:** aplicado: versão 2025.10, estável, no conceito e na referência; rascunho citado como trabalho em curso.

### A29 · baixa · [verificável] · `03-sistemas-de-design-e-bibliotecas-de-componentes.md` › Decisões (estilos de terceiros em camada) e Exemplo agnóstico
- **Problema:** (1) "estilos de terceiros na camada de menor prioridade" só rebaixa as declarações normais. Para declarações marcadas como importantes a ordem das camadas se inverte: a primeira camada declarada vence as demais, e importantes em camada vencem importantes fora de camada. CSS legado e de terceiros costuma estar cheio dessas marcas, e na camada mais baixa elas ficam imbatíveis. O texto registra o caso do estilo fora de camada, mas não este. (2) O exemplo traz `botao.espaco.lateral -> primitivo.espaco.4`, referência de token de componente a primitivo, que a regra 2 proíbe sem exceção ("nunca primitivos").
- **Consequência:** a decisão falha justamente contra o CSS que motivou a camada; o exemplo ensina a exceção que a regra nega.
- **Correção:** acrescentar à linha da tabela: "remover ou neutralizar as marcas de importância do CSS de terceiros antes de pô-lo em camada, porque para declarações importantes a camada declarada primeiro é a que vence". No exemplo, apontar para `semantico.espaco.controle`.
- **Fonte:** https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@layer ("the priority is reversed when the !important flag is used").
- **Destino:** aplicado: inversão para declarações importantes no conceito, na tabela e no exemplo; componente aponta para o semântico.

### A30 · baixa · [verificável] · `17-performance-web.md` › Conceitos ("Dispositivo e rede de referência") e tabela de orçamentos
- **Problema:** o tópico apresenta como "referência global recente" os números da edição de 2024 da série citada (celular de ~US$ 350 de 2020-2021, ~7 Mbps de descida, ~1,4 Mbps de subida, ~94 ms; orçamentos de 365 KiB de JS para 3 s). A mesma série tem edição de 2026, publicada em novembro de 2025, com outra base (aparelho de ~US$ 250, 9 Mbps de descida, 3 Mbps de subida, 100 ms) e outros orçamentos (para 3 s: 1,2 MiB no total com 0,62 MiB de JS no perfil pesado em JS; 2,0 MiB com 0,3 MiB de JS no perfil leve).
- **Consequência:** informação superada apresentada como atual; os orçamentos antigos são mais apertados, então o erro é conservador, mas o esquema de exemplo (`js_total_kib: 365`, `rtt_ms: 94`) fica datado sem aviso.
- **Correção:** datar os números ("referência de 2024") e acrescentar a edição de 2026 com seus valores, ou substituir a tabela pela atual; dizer que a série é revista a cada um ou dois anos e que o número deve ser relido na fonte.
- **Fonte:** https://infrequently.org/2025/11/performance-inequality-gap-2026/ (edição atual); https://infrequently.org/2024/01/performance-inequality-gap-2024/ (sustenta os números do tópico).
- **Destino:** aplicado: dispositivo, rede e orçamentos da edição de 2026 no 16, no 17 e no INDICE.md. O preço do aparelho não foi confirmado e ficou fora.

### A31 · média · [julgamento] · `21-arquiteturas-de-clientes-moveis.md` › Conceitos ("Permissões em tempo de uso"), regra 8, tabela Permissões e Exemplo
- **Problema:** "Duas recusas costumam tornar a recusa permanente", a linha "O sistema indica que vale explicar (recusa anterior única) → mostrar explicação e pedir de novo" e `sistema.recomenda_explicar(CÂMERA)` descrevem o comportamento de uma plataforma (a fonte aberta, de uma só plataforma, sustenta exatamente isso). O texto apresenta como modelo comum. A fonte da outra plataforma citada no tópico é sobre ciclo de vida, não sobre permissões, e a página de permissões dela não abriu nesta conferência; fica não confirmado que lá o diálogo do sistema aparece uma única vez e que não existe o sinal "vale explicar".
- **Consequência:** fluxo desenhado com "segunda chance" pode não ter segunda chance em parte das plataformas: o botão de pedir de novo não faz nada, e a tela explicativa precisa vir antes do primeiro e único pedido.
- **Correção:** declarar o contexto: "o número de pedidos permitidos varia por plataforma: em algumas o diálogo aparece uma única vez, em outras a segunda recusa o torna permanente. Projete como se houvesse um só pedido: explicação própria antes dele, e caminho para as configurações depois." Marcar a linha "recusa anterior única" como válida só onde a plataforma oferece esse sinal.
- **Fonte:** https://developer.android.com/training/permissions/requesting (sustenta "mais de uma recusa = permanente" para essa plataforma); https://developer.apple.com/documentation/uikit/requesting-access-to-protected-resources não abriu (não confirmado).
- **Destino:** aplicado: número de pedidos varia por plataforma, projetar como se houvesse um só; exemplo com saída para cada estado. A segunda plataforma foi confirmada na fonte oficial.

### A32 · baixa · [verificável] · `15-persistencia-local-no-cliente.md` › Conceitos ("Modelo de despejo por origem") e Referências
- **Problema:** "...sem interação do usuário por cerca de sete dias podem ser apagados, com exceção de aplicativos instalados na tela inicial" é atribuído à página de cotas e despejo citada. A página sustenta o despejo de sete dias, mas a única exceção que traz é a de cookies definidos pelo servidor; sobre aplicativo instalado ela fala de cota, não de despejo. A exceção está na publicação do fabricante do navegador, com outra redação: o aplicativo instalado tem contador de dias de uso próprio, e não se espera que perca os dados.
- **Consequência:** afirmação correta com fonte que não a sustenta; a redação "exceção" promete mais do que o fabricante afirma.
- **Correção:** "aplicativos instalados na tela inicial têm contador de uso próprio, separado do navegador, e na prática não sofrem esse despejo" e acrescentar a referência abaixo.
- **Fonte:** https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/ ; https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- **Destino:** aplicado: contador próprio do aplicativo na tela inicial, com a fonte do WebKit.

### A33 · baixa · [verificável] · `24-observabilidade-no-cliente.md` › Regra 17 e Exemplo agnóstico (`aoIrParaSegundoPlano`, `aoRequisitar`)
- **Problema:** (1) regra 17: "amostrar **menos** erros e falhas fatais que métricas de desempenho" quer dizer descartar menos, mas lê-se como coletar menos; a tabela de Decisões diz o contrário da leitura literal ("mantenha falhas fatais em 100% ou quase"). (2) `lote = fila.retirarAte(64KB)` tira os eventos da fila persistente antes do envio; se o processo morre entre retirar e devolver (o momento é a ida para segundo plano, quando isso mais acontece), o lote se perde. No navegador, o envio "garantido" na descarga não devolve resultado, então `se resultado falhou` não é observável. (3) `aoRequisitar` põe o cabeçalho de rastro em toda requisição; a regra 12 limita à própria origem. Enviado a terceiros, vaza identificador e provoca verificação prévia entre origens. O contexto leva `sessao.id` no lugar de um identificador de rastro por requisição.
- **Consequência:** leitura invertida da amostragem; perda dos eventos da sessão que terminou mal; cabeçalho próprio exposto a terceiros.
- **Correção:** regra 17: "manter taxa de amostragem mais alta (perto de 100%) para erros e falhas fatais do que para métricas de desempenho". Exemplo: `lote = fila.lerAte(64KB)`, enviar, e `fila.remover(lote)` só com confirmação; onde não há confirmação, cada evento leva identificador para o coletor deduplicar. `aoRequisitar`: `se mesmaOrigemOuPermitida(req): cabeçalho = novoContexto(idRastro = novoId(), ...)`.
- **Fonte:** não se aplica (percurso do pseudocódigo contra as regras 12 e 14 do próprio tópico).
- **Destino:** aplicado: regra 17, leitura do lote sem remover, remoção só com confirmação, id por evento, reenvio na abertura e cabeçalho de rastro só para origem própria.

### A34 · média · [julgamento] · `22-distribuicao-de-clientes-moveis.md` › Regras e Decisões (lacuna: exigências recorrentes das lojas)
- **Problema:** o tópico trata a revisão como único veto da loja. Falta a exigência recorrente de atualização da base técnica: as lojas só aceitam envio (inclusive de atualização e de correção urgente) de binário compilado contra versão recente do sistema, com prazo anual. Na conferência, a regra vigente de uma delas era: desde 31/08/2026, aplicativo novo e atualização precisam ter como alvo o nível de API 36; aplicativo existente abaixo do nível 35 deixa de ser oferecido a usuários novos em aparelhos mais recentes.
- **Consequência:** o trem de lançamentos e o plano de hotfix não reservam o trabalho anual de subir o alvo; no dia do incidente, a correção de uma linha é recusada no envio até o aplicativo ser migrado, o que pode levar semanas. Aplicativo "estável e sem mudanças" some para usuários novos.
- **Correção:** acrescentar regra: "DEVE manter calendário das exigências de base técnica de cada loja (versão alvo do sistema, versão mínima das ferramentas de compilação, declarações obrigatórias) e subir o alvo com meses de folga em relação ao prazo. Porque: fora do prazo a loja recusa qualquer envio, inclusive a correção urgente." Acrescentar linha em Decisões e item no checklist; lembrar a nota do tópico de que políticas mudam e devem ser relidas na fonte.
- **Fonte:** https://support.google.com/googleplay/android-developer/answer/11926878 (aberta nesta conferência); a exigência equivalente da outra loja não foi aberta (não confirmado).
- **Destino:** aplicado: regra 26, linha em Decisões e item de checklist. As duas lojas foram conferidas na fonte oficial.

### A35 · baixa · [verificável] · `16-build-empacotamento-e-compatibilidade-de-plataformas.md` › Exemplo agnóstico (`load_chunk`) × regra 8 e tabela de Decisões
- **Problema:** a regra 8 manda "tentar uma vez de novo e, persistindo, oferecer recarga"; a tabela diz "recarga automática somente se não houver estado local não salvo". O exemplo recarrega a página na primeira falha, sem nova tentativa de importação e sem verificar estado não salvo.
- **Consequência:** falha passageira de rede ao abrir um painel recarrega a página e descarta o formulário em edição.
- **Correção:** `catch LoadError: tentar dynamic_import(name) mais uma vez; se falhar: se not session.retried_once and not ha_estado_nao_salvo(): reload_page() senão show("Nova versão disponível. Recarregar.")`.
- **Fonte:** não se aplica (percurso do exemplo contra a regra 8).
- **Destino:** aplicado: duas tentativas de importação, uma recarga no máximo e só sem estado não salvo; depois, erro com ação.

## Conferência factual

Fontes abertas em 2026-12-24. "Não abriu" significa que a página devolveu só o título ou foi truncada antes do trecho.

| # | Afirmação | Tópico | URL aberta | Resultado |
|---|---|---|---|---|
| 1 | Metas: LCP até 2,5 s, INP até 200 ms, CLS até 0,1, no percentil 75, separado por móvel e desktop | 17 | https://web.dev/articles/vitals | sustenta |
| 2 | Referência de rede e aparelho (~US$ 350, ~7 Mbps, ~1,4 Mbps, ~94 ms) e orçamentos (365 KiB de JS para 3 s etc.) como "referência global recente" | 17 | https://infrequently.org/2024/01/performance-inequality-gap-2024/ e https://infrequently.org/2025/11/performance-inequality-gap-2026/ | sustenta em parte: números conferem com a edição de 2024, que foi superada pela de 2026 (A30) |
| 3 | Cota calculada sobre o tamanho total do disco; despejo remove todos os dados da origem; melhor esforço × persistente | 15 | https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria | sustenta |
| 4 | Despejo proativo após ~7 dias sem interação, "com exceção de aplicativos instalados na tela inicial" | 15 | mesma página; https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/ | sustenta em parte: a página citada não traz a exceção; a publicação do fabricante traz, com outra redação (A32) |
| 5 | Abrir banco local com versão menor que a do disco falha; versão de origem é 0 em banco novo | 15 | https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB e https://developer.mozilla.org/en-US/docs/Web/API/IDBVersionChangeEvent/oldVersion | sustenta (e mostra que o exemplo não cobre a origem 0: A19) |
| 6 | Limiares de resposta ~0,1 s, ~1 s e ~10 s e o retorno exigido em cada faixa | 14 | https://www.nngroup.com/articles/response-times-3-important-limits/ | sustenta |
| 7 | Tabela de expansão de texto por comprimento ("+200% a +300%" até 10 caracteres ... "+30%" acima de 70) | 20 | https://www.w3.org/International/articles/article-text-size | sustenta em parte: valores são tamanho relativo, e a faixa 51 a 70 foi omitida (A26) |
| 8 | Norma de acessibilidade na versão 2.2, recomendação de dezembro de 2024; alvo mínimo de 24 px no nível AA; entrada redundante nível A; autenticação acessível nível AA | 19 | https://www.w3.org/TR/WCAG22/ | sustenta (a página traz "W3C Recommendation 12 December 2024"; aparência do foco, usada na regra 20, é nível AAA) |
| 9 | 95,9% das páginas iniciais com falhas detectáveis; contraste e texto alternativo como as duas falhas mais comuns | 19 | https://webaim.org/projects/million/ | sustenta (relatório de 2026) |
| 10 | Formato de tokens é "rascunho de prévia 2025.10", não estável | 03 | https://www.designtokens.org/tr/2025.10/format/ | não sustenta: relatório final de 28/10/2025, declarado estável (A28) |
| 11 | Ordem das camadas de cascata vence a especificidade; estilo fora de camada vence o em camada | 03 | https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@layer | sustenta; a mesma página traz a inversão para declarações importantes, ausente do tópico (A29) |
| 12 | Prazo de revisão: 50% em 24 h, 90% em 48 h | 22 | https://developer.apple.com/distribute/app-review/ | sustenta |
| 13 | Liberação gradual: seleção aleatória; interromper não reverte quem já recebeu; quem busca manualmente obtém a versão | 22 | https://support.google.com/googleplay/android-developer/answer/6346149 | sustenta em parte: as duas primeiras constam; a busca manual não consta nesta página (a página da outra loja, de onde a frase vem, não foi aberta; fica não confirmado, sem achado) |
| 14 | "Duas recusas costumam tornar a recusa permanente" | 21 | https://developer.android.com/training/permissions/requesting ; https://developer.apple.com/documentation/uikit/requesting-access-to-protected-resources | sustenta para uma plataforma; a segunda página não abriu (A31) |
| 15 | No evento de voltar/avançar a entrada corrente já é a de destino (base do achado A11) | 08 | https://developer.mozilla.org/en-US/docs/Web/API/Window/popstate_event | sustenta o achado |
| 16 | "Padrão frescor zero" como posição geral das camadas de cache de consulta (base do achado A10) | 07 | https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults e https://www.apollographql.com/docs/react/data/queries | sustenta o achado: uma biblioteca tem padrão "sempre obsoleto", a outra "cache primeiro, sem rede" |
| 17 | Escritas otimistas concorrentes: revalidar com outra escrita em voo sobrescreve o valor otimista (base do achado A09) | 07 | https://tkdodo.eu/blog/concurrent-optimistic-updates-in-react-query | sustenta em parte: cobre a invalidação; não trata a reversão por foto |
| 18 | Função de servidor invocável pelo cliente recebe argumentos controlados pelo cliente e precisa autorizar; falha crítica de dezembro de 2025 nesse mecanismo (base do achado A13) | 10 | https://react.dev/reference/rsc/use-server e https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components | sustenta o achado (a página `server-functions`, citada na primeira redação, não traz a seção de segurança) |
| 19 | Autor de *Resilient Web Design* (base do achado A02) | INDICE, 25 | https://resilientwebdesign.com/ | sustenta o achado: Jeremy Keith (o tópico 25 já cita certo; o INDICE não) |
| 20 | Status 426 como resposta de "versão do aplicativo não suportada" | 23 | https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/426 | não sustenta o uso: o status trata de troca de protocolo (A23); a RFC 9110 não abriu até a seção |
| 21 | Exigência de nível de API alvo para enviar atualização (base do achado A34) | 22 | https://support.google.com/googleplay/android-developer/answer/11926878 | sustenta o achado |

## Cobertura

| Tópico | Lido por inteiro | Achados |
|---|---|---|
| INDICE.md | sim | A02 |
| 01-fundamentos-de-arquitetura-de-clientes.md | sim | A01 |
| 02-componentizacao-e-composicao-de-interface.md | sim | A03 |
| 03-sistemas-de-design-e-bibliotecas-de-componentes.md | sim | A28, A29 |
| 04-modularizacao-da-aplicacao-cliente.md | sim | A04 |
| 05-composicao-de-front-ends-independentes.md | sim | A05, A06 |
| 06-gerencia-de-estado-no-cliente.md | sim | A07 |
| 07-estado-de-servidor-e-busca-de-dados-no-cliente.md | sim | A08, A09, A10 |
| 08-roteamento-e-navegacao-no-cliente.md | sim | A11 |
| 09-formularios-e-entrada-de-dados.md | sim | A12 (e A18, A21) |
| 10-estrategias-de-renderizacao.md | sim | A13 |
| 11-hidratacao-e-interatividade-progressiva.md | sim | A14 |
| 12-fronteira-entre-cliente-e-back-end.md | sim | A15, A16 |
| 13-interface-dirigida-pelo-servidor.md | sim | A17 |
| 14-estados-de-interface-e-resiliencia-a-rede.md | sim | A20, A21 (e A18) |
| 15-persistencia-local-no-cliente.md | sim | A18, A19, A32 |
| 16-build-empacotamento-e-compatibilidade-de-plataformas.md | sim | A35 |
| 17-performance-web.md | sim | A30 |
| 18-performance-mobile.md | sim | sem achados |
| 19-acessibilidade.md | sim | sem achados |
| 20-internacionalizacao-de-texto.md | sim | A26, A27 |
| 21-arquiteturas-de-clientes-moveis.md | sim | A31 |
| 22-distribuicao-de-clientes-moveis.md | sim | A34 |
| 23-convivencia-com-versoes-antigas-em-campo.md | sim | A22, A23 |
| 24-observabilidade-no-cliente.md | sim | A33 |
| 25-antipadroes-e-criterios-de-escolha-em-clientes.md | sim | A24, A25 |

Observação de escopo: fila local de escritas, sincronização offline e resolução de conflito estão fora da pasta por decisão registrada (`nao_cobre` em `_pesquisa/assuntos.json`; ficam em `sistemas-distribuidos-e-consistencia/20`), e o envio retomável de arquivo está em `componentes-comuns-de-produto/03`. Os tópicos 09, 14, 15 e 21 só remetem a eles; não há pseudocódigo desses temas aqui para percorrer. Esses dois tópicos vizinhos não foram lidos nesta crítica.

## Temas ausentes do Atlas

Busca feita em `assuntos/` antes de listar.

- **Armazenamento e cookies particionados por site de topo, e o fim prático do cookie de terceiros.** Só `seguranca-por-design/05` cita cookie particionado, em uma regra. Nenhum tópico diz o que isso muda no cliente: parte embutida em quadro de outro site não enxerga o armazenamento nem a sessão que tem quando aberta diretamente; login embutido, widget e front-end composto por quadros (tópico 05) quebram em silêncio. Caberia em `05` ou `15` desta pasta, com remissão a `identidade-e-acesso`.
- **Coordenação entre abas e contextos do mesmo cliente.** Aparece em fragmentos (`15` regra 9 para upgrade de banco; `identidade-e-acesso/11` regra 19 para renovação; `apis-e-contratos/20` regra 14 para conexão compartilhada). Falta o tratamento como tema: trava entre contextos, contexto responsável único, difusão de eventos entre abas (saída de sessão, troca de conta, nova versão), estado derivado que diverge entre abas. Ver A20.

## Veredito

A pasta é consistente no nível de regras e bem sustentada nas fontes de plataforma web: de 21 conferências, 13 sustentam o texto ou o achado sem ressalva. O problema está concentrado em dois lugares: nos exemplos em pseudocódigo, que em vários tópicos não resistem a dois atores ou a uma falha no meio (07, 08, 14, 15, 23), e na costura com `identidade-e-acesso`.

Os três problemas mais importantes:

1. **A18**: 15 manda apagar todo dado local quando a sessão expira; 14 e 09 mandam preservar o rascunho na mesma situação. São três regras DEVE que se anulam, e uma delas apaga o que o próprio tópico classifica como dado que não pode ser perdido.
2. **A05, A15 e A20**: sessão e credencial no cliente. 05 e 12 descrevem credencial entregue ao código do navegador e BFF sem papel de custódia, contra `identidade-e-acesso/12`; 14 não serializa a renovação entre abas, contra `identidade-e-acesso/11`.
3. **A08, A09 e A22**: os exemplos de cache de dados, de atualização otimista e de política de versão mínima têm corrida ou estado inalcançável, e são os trechos que mais se copiam.

Nenhum tópico ficou sem leitura integral. Os tópicos 18 e 19 não têm achados.
