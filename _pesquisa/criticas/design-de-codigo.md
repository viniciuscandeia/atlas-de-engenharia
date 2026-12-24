---
assunto: design-de-codigo
tipo: critica de conteudo
data: 2026-12-24
---
# Crítica: design-de-codigo

## Achados

### A01 · baixa · [verificável] · `03-legibilidade-nomes-e-funcoes.md` › Exemplo agnóstico ("Depois")
- **Problema:** `descontoDe(pedido)` chama `subtotal(pedido)`, função que não existe: `subtotal` é variável local de `calcularTotal`. Seguindo o pseudocódigo, o desconto não tem de onde tirar a base; a alternativa óbvia (chamar `calcularTotal`) entra em recursão infinita.
- **Consequência:** o exemplo-modelo de legibilidade não fecha; quem o copia precisa inventar a função ausente e pode recalcular o subtotal duas vezes ou criar o ciclo.
- **Correção:** passar a base como parâmetro: `retorna subtotal - descontoDe(pedido.cliente, subtotal)` e `funcao descontoDe(cliente, subtotal)`; ou extrair `subtotalDe(pedido)` e usá-la nas duas funções.
- **Fonte:** não se aplica (leitura do pseudocódigo).
- **Destino:** aplicado: `descontoDe(cliente, subtotal)` recebe a base como parâmetro

### A02 · média · [verificável] · `06-principios-solid/03-substituicao-de-liskov.md` › Conceitos (Propriedade de substituição)
- **Problema:** o enunciado traduzido diz "o comportamento de P não muda quando o1 é substituído por o2". O original é "the behavior of P is unchanged when o1 is substituted for o2": o1 (do subtipo S) entra no lugar de o2 (do tipo T). Em português, "o1 é substituído por o2" diz o contrário (o2 entra no lugar de o1), isto é, que o objeto do supertipo pode substituir o do subtipo.
- **Consequência:** o enunciado formal do princípio fica invertido justamente no tópico que promete "formulação precisa"; quem raciocina a partir dele conclui que a exigência recai sobre o supertipo. Fica em média, e não alta, porque a formulação de Martin na frase seguinte e todas as regras do tópico usam a direção correta.
- **Correção:** "…o comportamento de P não muda quando o2 é substituído por o1 (o1 é usado no lugar de o2), então S é subtipo de T."
- **Fonte:** Martin, "The Liskov Substitution Principle", que cita Liskov: "...when o1 is substituted for o2 then S is a subtype of T" — aberto na cópia https://www.labri.fr/perso/clement/enseignements/ao/LSP.pdf (a URL citada pelo tópico, https://courses.cs.duke.edu/compsci307d/current/readings/lsp.pdf, não respondeu) e em https://en.wikipedia.org/wiki/Liskov_substitution_principle; ver Conferência factual.
- **Destino:** aplicado: enunciado corrigido (o2 é substituído por o1), conferido no artigo de Martin; a referência aponta para a cópia que abriu, também no 06/06

### A03 · média · [verificável] · `08-paradigma-funcional-e-imutabilidade/05-nucleo-funcional-e-casca-imperativa.md` › Exemplo agnóstico (`tratarPedido`)
- **Problema:** a casca faz `repositório.reservasDo(dia)` → `decidirReserva(...)` → `repositório.gravar(r)` → `mensageria.publicar(...)` sem nenhuma fronteira de consistência. (a) Verificar-e-agir: duas requisições simultâneas leem 38 lugares ocupados, cada uma pede 2, ambas recebem `Sucesso` e gravam: 42 em capacidade 40. O núcleo puro está certo e o caso de uso está errado. (b) `gravar` seguido de `publicar` é escrita dupla: queda entre os dois perde o evento, contra o que `15-eventos-de-dominio-no-codigo.md` e `19-unidade-de-trabalho-e-fronteira-transacional.md` exigem. O tópico não avisa em Conceitos, Regras nem no "Limite do padrão".
- **Consequência:** o leitor conclui que "ler, decidir, aplicar" basta; o sanduíche vira receita de overbooking e de evento perdido, e a pureza do núcleo dá falsa segurança porque os testes de tabela passam.
- **Correção:** acrescentar regra: "o ciclo ler-decidir-aplicar DEVE rodar dentro de uma fronteira de consistência (transação com isolamento suficiente, versão otimista do agregado ou restrição no armazenamento); a pureza do núcleo não protege contra leitura obsoleta". No exemplo, abrir unidade de trabalho em volta de leitura e gravação com conflito de versão, e trocar `mensageria.publicar` por registro do evento na mesma transação (link para 15 e 19 e para `../../concorrencia-e-estado/`).
- **Fonte:** não se aplica (execução passo a passo do pseudocódigo com duas requisições); contradição interna com as regras-núcleo 13 do `INDICE.md`.
- **Destino:** aplicado: conceito, regras 14 e 15, checklist e antipadrões novos; exemplo com unidade de trabalho, versão da agenda do dia, evento gravado na mesma transação, repetição tratada e percurso sob falha

### A04 · alta · [verificável] · `09-injecao-de-dependencia.md` › Exemplo agnóstico (`ConfirmarPedido.executar` e `principal`)
- **Problema:** três falhas ao seguir o pseudocódigo. (a) A raiz cria `UnidadeDeTrabalho`, o repositório grava nela e o `finalmente` só chama `unidade.descartar()`: não há `confirmar()` em lugar nenhum, então `pedidos.salvar(p)` nunca é efetivado (ou depende de autocommit que o exemplo não declara). (b) `pagamentos.cobrar(...)` é chamada remota feita com a unidade de trabalho aberta e antes de qualquer verificação de estado do pedido: pedido já confirmado é cobrado de novo; cobrança aprovada seguida de falha em `salvar` deixa cobrança sem confirmação. (c) O gateway é embrulhado em `PagamentoComRepeticao` sem chave de idempotência: a repetição de um `cobrar` cujo resultado se perdeu cobra duas vezes.
- **Consequência:** o exemplo, que será copiado como esqueleto de raiz de composição e de caso de uso, contradiz a regra-núcleo 13 do `INDICE.md` ("manter chamadas remotas fora da janela transacional", "um caso de uso, um commit") e ensina repetição de operação não idempotente.
- **Correção:** no caso de uso: carregar e validar o estado (`p.podeConfirmar()`), cobrar com chave de idempotência derivada do pedido fora da transação, depois abrir a unidade, confirmar e `unidade.confirmar()`; na raiz, `confirmar()` no caminho de sucesso e `descartar()` no `finalmente`. Anotar no decorador de repetição que ele só vale para operação idempotente (link para `../resiliencia-e-tolerancia-a-falhas/`).
- **Fonte:** não se aplica (leitura do pseudocódigo); contradição com `19-unidade-de-trabalho-e-fronteira-transacional.md`.
- **Destino:** aplicado: exemplo refeito em duas transações curtas com a cobrança entre elas, estado `AGUARDANDO_PAGAMENTO` e chave por tentativa; o caso de uso recebe a fábrica de unidades e confirma; decorador de repetição condicionado à idempotência; teste, variante funcional e percurso sob falha ajustados; o 19 (regra 1, Decisões, checklist) admite as duas unidades em volta de uma chamada remota com efeito


### A05 · média · [verificável] · `13-agregados.md` › Regras 3 e 16; `14-servicos-de-dominio-fabricas-e-especificacoes.md` › Exemplo agnóstico (1) e Decisões

- **Problema:** o tópico 13 enuncia a mesma regra duas vezes com forças diferentes: regra 3 "**DEVE** alterar no máximo um agregado por transação" (sem exceção) e regra 16 "**EVITAR** modificar dois agregados na mesma transação. Quando houver razão forte [...] registre a exceção". O checklist do 13 repete a forma absoluta ("Nenhum serviço de aplicação grava dois agregados na mesma transação"). Já o tópico 14 usa como exemplo canônico de serviço de domínio justamente o caso proibido: `TransferirFundos` faz `contas.salvar(origem); contas.salvar(destino)` dentro de uma única transação, e a tabela de Decisões do 14 manda "Serviço de domínio em uma transação" quando a consistência não pode ser eventual. O 15 (regra 6 e nota minoritária 2) trata a regra como padrão com exceção aceita.
- **Consequência:** quem lê só o 13 conclui que transferência entre duas contas na mesma transação é proibida; quem lê o 14 copia o exemplo. Um revisor que use o checklist do 13 reprova o exemplo do 14. A regra mais citada do DDD tático fica sem força definida no Atlas.
- **Correção:** unificar a força: no 13, trocar a regra 3 por "**DEVERIA** alterar um agregado por transação" (ou fundi-la com a 16, mantendo as quatro razões de exceção de Vernon) e ajustar o item de checklist para "exceto exceção registrada". No 14, anotar no exemplo 1 que ele é a exceção consciente (invariante de negócio exige atomicidade entre as duas contas, mesmo armazenamento transacional, controle de versão em cada conta) e apontar para a regra 16 do 13.
- **Fonte:** Vernon, *Effective Aggregate Design, Part II*, seção "Reasons to Break the Rules" — https://www.dddcommunity.org/wp-content/uploads/files/pdf_articles/Vernon_2011_2.pdf (ver Conferência factual).
- **Destino:** aplicado: 13, regra 3, passa a DEVERIA; a regra 16 vira a lista única de cinco exceções, com condições, e inclui o monolito modular de banco único; 14, 15, 16, 19, 11 e `INDICE.md` apontam para ela. "Desempenho de consulta" saiu da lista: em Vernon é razão para referência direta, não para transação com vários agregados

### A06 · alta · [verificável] · `15-eventos-de-dominio-no-codigo.md` › Exemplo agnóstico

- **Problema:** o cenário declara que "o aviso externo não pode ser perdido", mas o pseudocódigo o perde em dois caminhos. (1) `UnidadeDeTrabalho.confirmar()` persiste os eventos na transação, confirma e então chama `despacharEmMemoria`; o evento de integração só entra na `caixaDeSaida` dentro do manipulador `PublicarFatoParaOutroContexto`, que roda **depois** da confirmação, em outra unidade. Se o processo cair entre `confirmarTransacao()` e esse manipulador, o pedido está confirmado e nada chega à caixa de saída; o exemplo não mostra nenhum processo que releia os eventos persistidos e os redespache. (2) O laço `enquanto fila não vazia e profundidade <= LIMITE` sai em silêncio quando o limite é atingido, descartando os eventos que restam na fila (o contador, além disso, conta eventos processados, não profundidade de cascata). Também não há tratamento para exceção de um manipulador: do jeito escrito, a falha do primeiro impede os seguintes.
- **Consequência:** o leitor copia o padrão "persistir + despachar em memória pós-commit" acreditando ter entrega garantida, e perde eventos de integração em toda queda de processo e em toda cascata longa. É exatamente o modo de falha que a tabela de Decisões do próprio tópico manda evitar ("Persistir o evento na mesma transação e entregá-lo por processo separado").
- **Correção:** fazer o aviso externo seguir a regra do tópico: ou o manipulador que grava na caixa de saída roda **antes** da confirmação, na mesma transação do pedido (é escrita local, sem E/S externa), ou o despacho pós-confirmação é feito por um processo que lê os eventos persistidos e marca cada um como despachado (com manipuladores idempotentes). No laço, ao atingir o limite, falhar com erro e registrar os eventos pendentes em vez de sair calado; isolar a falha de cada manipulador (capturar, registrar, deixar o evento pendente para nova tentativa).
- **Fonte:** o próprio tópico, seção "Onde o assunto deixa de ser design de código" e Decisões; Percival e Gregory, cap. 8 — https://www.cosmicpython.com/book/chapter_08_events_and_message_bus.html
- **Destino:** aplicado: o evento de integração vai para a caixa de saída na mesma transação; as demais reações viram pendências duráveis, uma por manipulador, executadas por despachante separado com efeito e conclusão na mesma transação; falha isolada, quarentena com alerta e limite de cascata com erro; regras 9 e 13, Decisões e antipadrões ajustados

### A07 · baixa · [julgamento] · `11-organizacao-da-logica-de-negocio.md` › Exemplo agnóstico (3); `13-agregados.md` › Exemplo agnóstico

- **Problema:** os dois exemplos usam `publicar` de um jeito que o tópico 15 classifica como antipadrão. No 11, o caso de uso `CancelarPedido` cria e publica `PedidoCancelado` ele mesmo, antes de `confirmar transação` (o 15, regra 2, manda o agregado criar e apenas registrar o evento; a regra 10 proíbe publicar para fora antes da confirmação). No 13, a raiz `ItemBacklog.comprometerCom` executa `publicar ItemComprometido(...)` dentro do método do agregado (o 15 lista "Agregado chama diretamente um despachador global" como antipadrão e o 13, regra 17, manda o agregado não depender de infraestrutura). No 13, além disso, `comprometerCom` não muda o `status` para COMPROMETIDO, embora `estimarHorasRestantes` volte para esse estado.
- **Consequência:** três tópicos vizinhos mostram três mecânicas diferentes para o mesmo evento; o leitor não sabe qual copiar.
- **Correção:** nos dois exemplos, trocar `publicar X` por `eventos.acrescentar(X)` (registro na raiz) com um comentário "despacho pela unidade de trabalho, ver 15"; no 13, acrescentar `status = COMPROMETIDO` em `comprometerCom`.
- **Fonte:** `15-eventos-de-dominio-no-codigo.md`, regras 2, 3 e 10.
- **Destino:** aplicado: no 11 e no 13 a raiz registra o evento em `eventos`; `comprometerCom` muda o status para COMPROMETIDO; o 16 grava os eventos na caixa de saída; cancelamento repetido não gera segundo evento

### A08 · média · [verificável] · `13-agregados.md` › "Carregamento, gravação e versão" e Exemplo; `17-padroes-de-mapeamento-objeto-relacional-no-codigo.md` › Regra 19 e Antipadrões; `12-entidades-e-objetos-de-valor.md` › Exemplo

- **Problema:** os tópicos discordam sobre quem é dono do número de versão do controle otimista. O 13 afirma "O número de versão faz parte do modelo do agregado: é incrementado quando uma operação altera o estado" e o exemplo faz `versao = versao + 1` dentro de `ItemBacklog.estimarHorasRestantes`. O 17, regra 19, diz que se "**DEVE** manter no mapeador (ou no mapeamento) a informação puramente de persistência: chave substituta, versão para concorrência otimista", lista "Classes de domínio com campos só de persistência (versão, chave...)" como antipadrão e, no exemplo, guarda a versão em `escopo.versoes[p]`, incrementando no `UPDATE ... versao = versao + 1 onde versao = :versaoLida`. O 19 incrementa no `UPDATE`. O 12 põe `versao: Inteiro` como campo da entidade.
- **Consequência:** quem combina o exemplo do 13 com o mapeador do 17/19 incrementa duas vezes, ou pior, usa a versão já incrementada em memória como "versão lida" no `WHERE`, e toda gravação passa a falhar com falso conflito (0 linhas afetadas). O leitor também não sabe se deve expor a versão no modelo (necessária para o cliente devolvê-la em edição de várias requisições, como no 19) ou escondê-la.
- **Correção:** fixar uma regra única e repeti-la nos três tópicos: a versão é incrementada em **um** lugar, a gravação condicionada (`UPDATE ... SET versao = versao + 1 WHERE versao = :lida`), nunca pela raiz; a raiz (ou o mapeador) apenas carrega a versão lida. No 13, remover `versao = versao + 1` do exemplo e trocar "é incrementado quando uma operação altera o estado" por "é incrementado pela gravação". No 17, rebaixar a regra 19 para DEVERIA e registrar a exceção: a versão pode ficar como campo somente leitura da raiz quando precisa ir e voltar do cliente.
- **Fonte:** Fowler, *Optimistic Offline Lock* — https://www.martinfowler.com/eaaCatalog/optimisticOfflineLock.html; Percival e Gregory, cap. 7 (versão no modelo, incrementada pelo serviço/modelo, como alternativa declarada) — https://www.cosmicpython.com/book/chapter_07_aggregate.html
- **Destino:** aplicado: só a gravação condicionada incrementa a versão (13, 17, 12; o 19 já fazia assim); regra 19 do 17 passa a DEVERIA com a exceção do campo somente leitura; nota minoritária no 13 para a versão incrementada no domínio

### A09 · média · [verificável] · `20-modularizacao-em-pacotes.md` › Conceitos ("Tensão entre os três")

- **Problema:** a frase "REP e CRP são inclusivos (tendem a pacotes maiores e depois menores, respectivamente, conforme o consumidor); CCP é inclusivo para o mantenedor [...] mas exclusivo contra pacotes que mudam por motivos distintos" se contradiz: chama o CRP de "inclusivo" e, no mesmo parêntese, diz que ele leva a pacotes menores. Um princípio que tira classes do pacote é, pela própria definição usada no texto, exclusivo. A classificação conhecida da fonte que o tópico cita (Martin, *Clean Architecture*, cap. 13) é REP e CCP inclusivos (pacote maior), CRP exclusivo (pacote menor); essa parte fica **não confirmada**, porque o capítulo devolveu 403 e o artigo "Granularity" aberto não traz o diagrama de tensão.
- **Consequência:** o leitor não consegue usar a tensão para decidir: não sabe qual princípio pede para juntar e qual pede para separar, e a frase seguinte ("pacotes que privilegiam só o CRP fragmentam a mudança") só faz sentido se o CRP for o exclusivo.
- **Correção:** reescrever em uma linha por princípio: REP e CCP juntam (o primeiro pelo que é lançado e reutilizado junto, o segundo pelo que muda junto); CRP separa (não obrigar o consumidor a depender do que não usa). Manter a frase sobre o peso do CCP no início e de REP/CRP com o surgimento de consumidores. Abrir o cap. 13 para conferir os termos "inclusivo" e "exclusivo" antes de mantê-los.
- **Fonte:** contradição interna do parágrafo; Martin, *Clean Architecture*, cap. 13 — https://www.oreilly.com/library/view/clean-architecture-a/9780134494272/ch13.xhtml (não aberto: 403); Martin, "Granularity" — https://staff.cs.utu.fi/~jounsmed/doos_06/material/Granularity.pdf (aberto; define os três princípios, sem o trecho da tensão).
- **Destino:** aplicado: REP e CCP juntam, CRP separa, sem os termos inclusivo e exclusivo; o cap. 13 segue bloqueado, e a direção foi conferida em resumo de terceiro, citado

### A10 · baixa · [verificável] · `22-code-smells.md` › Conceitos (smells em código funcional) e Referências

- **Problema:** o texto diz que os smells próprios foram "catalogados a partir de literatura cinzenta e validados por pesquisa com desenvolvedores de um ecossistema funcional (35 smells, 23 deles específicos)". O artigo citado para isso ("Code Smells in Elixir: Early Results from a Grey Literature Review") relata 18 smells novos além dos 22 clássicos e põe a pesquisa com desenvolvedores como trabalho futuro. Os números 23 específicos + 12 tradicionais vêm do README do catálogo, que remete a um segundo artigo dos autores (EMSE, 2023), ausente das Referências do tópico. A validação por pesquisa fica **não confirmada**: nenhuma das duas fontes abertas a afirma e o artigo de 2023 não foi aberto.
- **Consequência:** quem confere a referência encontra outros números e nenhuma validação.
- **Correção:** abrir o artigo de 2023, citá-lo nas Referências e manter "validados por pesquisa" só se ele sustentar; caso contrário, reduzir a frase a "o catálogo mantido pelos autores lista 23 smells específicos e 12 tradicionais".
- **Fonte:** Vegi e Valente — https://ar5iv.labs.arxiv.org/html/2203.08877; catálogo — https://github.com/lucasvegi/Elixir-Code-Smells/blob/main/README.md
- **Destino:** aplicado em parte do que foi pedido: os números e a validação procedem (tese de Vegi, UFMG, 2024: questionário com 181 desenvolvedores), então a afirmação ficou; entrou a referência que faltava e "literatura cinzenta" virou "estudo de método misto"

### A11 · baixa · [verificável] · `06-principios-solid/06-relacao-criticas-e-excessos.md` › tabela de críticas, regra 5 e Referências

- **Problema:** as propriedades CUPID aparecem como "composável, de propósito claro, previsível, idiomático, baseado no domínio". A segunda letra, no artigo citado, é "Unix philosophy: does one thing well". "De propósito claro" apaga o nome e o sentido da propriedade (fazer uma coisa bem, vista de fora), que é justamente o contraponto de North ao princípio da responsabilidade única.
- **Consequência:** o leitor que procura a origem do "U" não a reconhece, e a relação com a responsabilidade única, que o próprio tópico discute, perde o gancho.
- **Correção:** trocar por "filosofia Unix (faz uma coisa bem)" nas três ocorrências.
- **Fonte:** Dan North, "CUPID — for joyful coding" — https://dannorth.net/blog/cupid-for-joyful-coding/
- **Destino:** aplicado: "filosofia Unix: faz uma coisa bem" nas três ocorrências

### A12 · baixa · [verificável] · `19-unidade-de-trabalho-e-fronteira-transacional.md` › Exemplo agnóstico; `10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando.md` › Exemplo (Command com desfazer)

- **Problema:** dois exemplos não fecham com o que declaram. (1) No 19, o caso de uso chama `uow.registrarIntencao(PedidoAprovado(pedido.id))`, mas a interface `UnidadeDeTrabalho` declarada linhas acima só tem `pedidos`, `estoques`, `confirmar()` e `descartar()`; a operação que grava a caixa de saída na mesma transação, ponto central do exemplo, não existe no contrato. (2) No 10/04, `executarComando(c): c.executar(); historico[atual++] = c   // descarta o que vem depois` não descarta nada: a atribuição sobrescreve uma posição e os comandos seguintes continuam no histórico. Só não falha porque o exemplo não tem refazer.
- **Consequência:** no 19, o leitor não sabe onde mora a operação de caixa de saída (unidade de trabalho ou repositório próprio). No 10/04, quem acrescentar refazer sobre esse histórico reexecuta comandos de um ramo abandonado.
- **Correção:** no 19, declarar `registrarIntencao(evento)` na interface (ou um repositório `caixaDeSaida` entre os campos). No 10/04, truncar de fato (`historico = historico[0..atual]; historico.adicionar(c); atual++`) ou tirar o comentário.
- **Fonte:** os próprios arquivos.
- **Destino:** aplicado: `registrarIntencao(evento)` declarada na interface do 19; histórico do 10/04 virou pilha, sem o comentário falso

### A13 · baixa · [verificável] · `23-refatoracao/03-catalogo-compor-mover-e-organizar-dados.md` › Exemplo agnóstico (passo 1)

- **Problema:** o passo 1 aplica "Substituir Temporária por Consulta" à variável `total`, que é um acumulador atribuído a cada volta do laço. A mecânica do mesmo tópico manda antes "confirme que a variável é atribuída uma só vez", e a entrada "Dividir Variável" trata acumulador como caso à parte.
- **Consequência:** quem segue o exemplo aplica a receita a um caso que a pré-condição da receita exclui; em laço que também faz outra coisa, o resultado muda comportamento.
- **Correção:** nomear o passo pelo que ele é: Extrair Função sobre o laço inteiro (precedido de Separar Laço se o laço fizer mais de uma tarefa), devolvendo o total, e depois Internalizar Variável.
- **Fonte:** o próprio tópico, entradas "Substituir Temporária por Consulta" e "Separar Laço"; catálogo — https://refactoring.com/catalog/
- **Destino:** aplicado: passo 1 é Extrair Função sobre o laço e passo 2 é Internalizar Variável

### A14 · baixa · [verificável] · `24-codigo-legado-e-costuras.md` › Exemplo (passo 3); `INDICE.md` › Bibliografia

- **Problema:** dois deslizes de consistência. (1) No passo 3 do 24, a linha nova no legado chama `aplicarDesconto(soma(...), this.regra)`, mas `regra` não existe na classe nem entrou no construtor parametrizado do passo 1. (2) O INDICE do assunto marca "Wadler, The Expression Problem (05, 08)", mas o 05 não cita Wadler; só os subtópicos 04 e 06 do 08 citam.
- **Consequência:** exemplo que não fecha no ponto em que mostra a "única linha nova"; índice bibliográfico que aponta para tópico errado.
- **Correção:** no 24, acrescentar `regra` como parâmetro do construtor, com padrão de produção, no passo 3. No INDICE, trocar "(05, 08)" por "(08)".
- **Fonte:** os próprios arquivos.
- **Destino:** aplicado: `regra` entra no construtor com padrão de produção; índice corrigido para (08)

## Conferência factual

| # | Afirmação | Tópico | URL aberta | Resultado |
|---|---|---|---|---|
| 1 | Propriedade de Liskov: "o comportamento de P não muda quando o1 é substituído por o2" | `06-principios-solid/03` | https://www.labri.fr/perso/clement/enseignements/ao/LSP.pdf (cópia do artigo de Martin; a URL citada pelo tópico não respondeu) e https://en.wikipedia.org/wiki/Liskov_substitution_principle | não sustenta: o original diz "when o1 is substituted for o2" (o1 entra no lugar de o2). Achado A02 |
| 2 | Alterar um agregado por transação é regra com exceções; quatro razões para quebrá-la | `13`, `14`, `15` | https://www.dddcommunity.org/wp-content/uploads/files/pdf_articles/Vernon_2011_2.pdf | sustenta: Vernon chama de "rule of thumb" e lista as quatro razões que a regra 16 do 13 repete. Confirma a fonte de A05 (o problema lá é a regra 3 absoluta e o exemplo do 14) |
| 3 | Taxonomia de smells em cinco famílias, de Mäntylä e Lassenius | `22` | https://mmantyla.github.io/BadCodeSmellsTaxonomy (a cópia de curso citada não respondeu) | sustenta |
| 4 | 20 dos 22 smells clássicos se aplicam a código funcional; smells próprios "validados por pesquisa com desenvolvedores (35 smells, 23 específicos)" | `22` | https://ar5iv.labs.arxiv.org/html/2203.08877 e https://github.com/lucasvegi/Elixir-Code-Smells/blob/main/README.md | sustenta em parte: 20 de 22 e 23 + 12 conferem; a validação por pesquisa não aparece nas fontes abertas. Achado A10 |
| 5 | Tufano et al.: 200 projetos, 579.671 commits, 9.164 analisados à mão | `22` | https://people.lu.usi.ch/bavotg/papers/icse2015_badSmells.pdf | sustenta |
| 6 | Propriedades CUPID | `06-principios-solid/06` | https://dannorth.net/blog/cupid-for-joyful-coding/ | sustenta em parte: o "U" é "Unix philosophy". Achado A11 |
| 7 | DRY: todo conhecimento com representação única, não ambígua e autoritativa | `04` | https://www.artima.com/articles/orthogonality-and-the-dry-principle | sustenta em parte: a entrevista traz "single representation"; "não ambígua e autoritativa" é a redação do livro, não aberto. Sem achado |
| 8 | "Duplicação custa muito menos que a abstração errada"; remédio: reinserir, podar, reabstrair | `04` | https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction | sustenta |
| 9 | YAGNI: quatro custos (construir, atraso, carregar, reparar); não vale para práticas habilitadoras | `04`, `26` | https://martinfowler.com/bliki/Yagni.html | sustenta |
| 10 | Responsabilidade única "trata de pessoas"; formulação por ator | `06-principios-solid/01` | https://blog.cleancoder.com/uncle-bob/2014/05/08/SingleReponsibilityPrinciple.html | sustenta em parte: o artigo fala de pessoas e de "razão para mudar"; a palavra "ator" não aparece nele, vem do livro (resumo de terceiros citado). Sem achado: o tópico cita as duas fontes |
| 11 | 16 dos 23 padrões simplificados ou eliminados por recursos de linguagem; retrospectiva de Gamma sobre o Singleton | `10/01`, `10/07`, `10/08` | https://en.wikipedia.org/wiki/Design_Patterns | sustenta |
| 12 | REP, CCP e CRP: quais são inclusivos e quais exclusivos | `20` | https://www.oreilly.com/library/view/clean-architecture-a/9780134494272/ch13.xhtml (403) e https://staff.cs.utu.fi/~jounsmed/doos_06/material/Granularity.pdf (aberto, sem o trecho) | não abriu. Achado A09 registra a contradição interna e deixa a classificação como não confirmada |
| 13 | Murphy-Hill et al.: mais de 13.000 programadores, 240.000 refatorações com ferramenta, 3.400 commits; mensagens de commit não indicam refatoração; refatoração intercalada | `23/05` | https://people.scs.carleton.ca/~jeanpier/Fall2021/Topic%204-%20About%20Smells%20and%20Refactoring/5-%20HowWeRefactor-icse09.pdf | sustenta, inclusive "quase 90% à mão", "cerca de 40% em lote" e "cerca de 90% das configurações padrão" |
| 14 | Ponto de retorno do design chega "em semanas, não em meses" e não é mensurável | `26` | https://martinfowler.com/bliki/DesignStaminaHypothesis.html | sustenta |
| 15 | Ciclomática: M = E − N + 2P; limite superior de testes para cobertura de ramos; tetos 10 e 15; evidência inconclusiva ao controlar tamanho | `25` | https://en.wikipedia.org/wiki/Cyclomatic_complexity | sustenta |

## Cobertura

| Tópico | Lido por inteiro | Achados |
|---|---|---|
| `INDICE.md` | sim | A14 |
| `01-fundamentos-de-design-de-codigo.md` | sim | sem achados |
| `02-coesao-e-acoplamento.md` | sim | sem achados |
| `03-legibilidade-nomes-e-funcoes.md` | sim | A01 |
| `04-abstracao-duplicacao-e-simplicidade.md` | sim | sem achados |
| `05-fundamentos-de-orientacao-a-objetos.md` | sim | sem achados |
| `06-principios-solid/INDICE.md` | sim | sem achados |
| `06-principios-solid/01-responsabilidade-unica.md` | sim | sem achados |
| `06-principios-solid/02-aberto-fechado.md` | sim | sem achados |
| `06-principios-solid/03-substituicao-de-liskov.md` | sim | A02 |
| `06-principios-solid/04-segregacao-de-interfaces.md` | sim | sem achados |
| `06-principios-solid/05-inversao-de-dependencia.md` | sim | sem achados |
| `06-principios-solid/06-relacao-criticas-e-excessos.md` | sim | A11 |
| `07-contratos-invariantes-e-modelagem-com-tipos.md` | sim | sem achados |
| `08-paradigma-funcional-e-imutabilidade/INDICE.md` | sim | sem achados |
| `08-.../01-funcoes-puras-e-efeitos.md` | sim | sem achados |
| `08-.../02-imutabilidade-e-estruturas-persistentes.md` | sim | sem achados |
| `08-.../03-funcoes-de-ordem-superior-composicao-e-colecoes.md` | sim | sem achados |
| `08-.../04-tipos-algebricos-ausencia-de-valor-e-encadeamento.md` | sim | sem achados |
| `08-.../05-nucleo-funcional-e-casca-imperativa.md` | sim | A03 |
| `08-.../06-funcional-e-oo-adocao-e-armadilhas.md` | sim | sem achados |
| `09-injecao-de-dependencia.md` | sim | A04 |
| `10-padroes-de-projeto-gof/INDICE.md` | sim | sem achados |
| `10-.../01-natureza-do-padrao-e-catalogo.md` | sim | sem achados |
| `10-.../02-padroes-criacionais.md` | sim | sem achados |
| `10-.../03-padroes-estruturais.md` | sim | sem achados |
| `10-.../04-comportamentais-algoritmo-estado-e-comando.md` | sim | A12 |
| `10-.../05-comportamentais-colaboracao-e-travessia.md` | sim | sem achados |
| `10-.../06-distincao-entre-padroes-parecidos.md` | sim | sem achados |
| `10-.../07-padroes-e-recursos-de-linguagem.md` | sim | sem achados |
| `10-.../08-instancia-unica-global-e-alternativas.md` | sim | sem achados |
| `10-.../09-refatoracao-para-padroes-e-uso-excessivo.md` | sim | sem achados |
| `11-organizacao-da-logica-de-negocio.md` | sim | A07 |
| `12-entidades-e-objetos-de-valor.md` | sim | A08 |
| `13-agregados.md` | sim | A05, A07, A08 |
| `14-servicos-de-dominio-fabricas-e-especificacoes.md` | sim | A05 |
| `15-eventos-de-dominio-no-codigo.md` | sim | A06 |
| `16-servicos-de-aplicacao-e-objetos-de-transferencia.md` | sim | sem achados |
| `17-padroes-de-mapeamento-objeto-relacional-no-codigo.md` | sim | A08 |
| `18-repository.md` | sim | sem achados |
| `19-unidade-de-trabalho-e-fronteira-transacional.md` | sim | A12 |
| `20-modularizacao-em-pacotes.md` | sim | A09 |
| `21-design-de-interfaces-de-modulos-e-bibliotecas.md` | sim | sem achados |
| `22-code-smells.md` | sim | A10 |
| `23-refatoracao/INDICE.md` | sim | sem achados |
| `23-refatoracao/01-definicao-e-passos-seguros.md` | sim | sem achados |
| `23-refatoracao/02-quando-refatorar-e-quando-nao.md` | sim | sem achados |
| `23-refatoracao/03-catalogo-compor-mover-e-organizar-dados.md` | sim | A13 |
| `23-refatoracao/04-catalogo-condicionais-interfaces-e-heranca.md` | sim | sem achados |
| `23-refatoracao/05-ferramentas-e-separacao-no-historico.md` | sim | sem achados |
| `23-refatoracao/06-mudancas-de-grande-porte-no-codigo.md` | sim | sem achados |
| `23-refatoracao/07-refatorar-ou-reescrever-e-descontrole.md` | sim | sem achados |
| `24-codigo-legado-e-costuras.md` | sim | A14 |
| `25-metricas-e-analise-estatica-de-codigo.md` | sim | sem achados |
| `26-calibragem-do-design-ao-contexto.md` | sim | sem achados |

Assuntos vizinhos: `concorrencia-e-estado/11` (versão incrementada pelo armazenamento na escrita) e `erros-e-validacao/INDICE` regra 14 (regra sobre estado compartilhado garantida de forma atômica na efetivação) foram conferidos por busca dirigida e reforçam A08 e A03; `arquitetura-e-estilos/04` concorda com o assunto sobre interface de implementação única. Nenhuma contradição nova entre assuntos foi encontrada; os vizinhos não foram lidos por inteiro.

## Temas ausentes do Atlas

Nenhum tema ausente firme. Foram buscados em `assuntos/` e encontrados em algum tópico: teste baseado em propriedades, separação comando-consulta, GRASP, conascência, objeto nulo, modelo anêmico, tipos fantasma, teste de mutação, chaves de funcionalidade, revisão de código, variância, máquina de estados, metaprogramação e reflexão, saga e gerenciador de processo, código gerado por assistente. Lacuna pequena, sem peso para virar tópico: variância e tipos genéricos só aparecem de passagem dentro do assunto (regras de assinatura em `06-principios-solid/03`).

## Veredito

Assunto de qualidade alta: 37 dos 55 arquivos sem achados, enunciados e autorias de princípios e padrões fiéis às fontes conferidas, contas dos exemplos corretas. Dois achados de severidade alta (A04 e A06), ambos em exemplos. Os problemas se concentram, como nos lotes anteriores, nos blocos de exemplo da parte de DDD tático e persistência (tópicos 08/05, 09, 13 a 15, 17, 19), que violam regras de consistência que o próprio assunto enuncia. Os três mais importantes:

1. **A06**: o exemplo de eventos de domínio promete que o aviso externo não se perde, mas só o grava na caixa de saída depois do commit, em memória, e descarta eventos em silêncio ao atingir o limite de profundidade.
2. **A05 e A08**: os tópicos 12, 13, 14, 15, 17 e 19 discordam sobre a força da regra "um agregado por transação" e sobre quem incrementa a versão do controle otimista; combinar os exemplos produz incremento duplo ou falso conflito.
3. **A04 e A03**: o exemplo de injeção de dependência nunca confirma a unidade de trabalho, cobra por chamada remota com ela aberta e repete a cobrança sem chave de idempotência (cobrança em dobro); o de núcleo funcional lê, decide e grava sem fronteira de consistência. Ambos contrariam a regra-núcleo 13 do INDICE.
