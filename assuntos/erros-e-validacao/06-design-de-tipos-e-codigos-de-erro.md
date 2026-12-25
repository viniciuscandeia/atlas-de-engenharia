---
assunto: erros-e-validacao
topico: 06-design-de-tipos-e-codigos-de-erro
resumo: "Como projetar os erros que um módulo expõe: granularidade por reação do chamador, hierarquia versus variantes fechadas, código estável separado da mensagem, dados estruturados, causa encadeada e evolução compatível."
quando_ler: "ao definir os erros públicos de um módulo, biblioteca ou serviço, ao criar um catálogo de códigos, ou ao revisar se uma mudança de erro quebra chamadores"
relacionados: [erros-e-validacao/02-taxonomia-de-erros, erros-e-validacao/04-mecanismos-de-sinalizacao-de-erros, erros-e-validacao/07-propagacao-traducao-e-contexto-entre-camadas, erros-e-validacao/19-mensagens-de-erro-por-audiencia, erros-e-validacao/21-reducao-de-casos-de-erro-por-design, apis-e-contratos]
---
# Design de tipos, hierarquias e códigos de erro

## Conceitos

**Erro como parte da interface pública.** Tudo que um chamador pode observar de uma falha (o tipo, o código, os campos, a causa exposta, até a existência de uma condição) é contrato. Chamadores escrevem lógica sobre isso, então mudar um erro é mudar a interface, com as mesmas regras de compatibilidade de um tipo de retorno. A distinção entre falha esperada (parte do contrato) e defeito de programação está em [Taxonomia de erros](./02-taxonomia-de-erros.md); o mecanismo de sinalização (exceção, tipo resultado, código de retorno) está em [Mecanismos de sinalização](./04-mecanismos-de-sinalizacao-de-erros.md). Este tópico trata do **conteúdo e da forma** do erro, qualquer que seja o mecanismo.

**Critério central de granularidade: a reação.** Um erro merece identidade própria (tipo, variante ou código) quando o chamador pode ou deve reagir de forma diferente a ele. Duas causas diferentes que levam à mesma reação formam um só erro com a causa em dados; uma causa única que exige reações distintas conforme o contexto é um sinal de que o erro está no nível de abstração errado.

**Quatro camadas de informação, com públicos distintos.**

| Camada | Público | Estabilidade | Exemplo |
|---|---|---|---|
| Classe de reação (categoria) | código do chamador | muito estável | `NAO_ENCONTRADO`, `INDISPONIVEL`, `ENTRADA_INVALIDA` |
| Código específico | código do chamador, suporte, documentação | estável, versionado como API | `SALDO_INSUFICIENTE` |
| Dados estruturados | código do chamador, log, apresentação | só cresce | `saldo_disponivel`, `valor_solicitado` |
| Mensagem | humano (desenvolvedor, operador) | pode mudar | "Saldo menor que o valor solicitado." |

**Causa encadeada.** Um erro de alto nível pode guardar o erro de baixo nível que o originou, para diagnóstico. A causa é visível a quem inspeciona a cadeia, e por isso cada causa exposta passa a ser compromisso de compatibilidade (ver Regras 12 a 14). Tradução entre camadas é tratada em [Propagação e tradução](./07-propagacao-traducao-e-contexto-entre-camadas.md).

**Hierarquia versus conjunto fechado.**

- *Hierarquia aberta* (tipos que herdam de tipos): permite tratar "qualquer erro de armazenamento" com um só ponto de captura e permite que novos subtipos apareçam sem alterar o código existente. Custo: chamadores não conseguem garantir que cobriram todos os casos, e adicionar subtipo muda silenciosamente o que um tratador genérico recebe.
- *Conjunto fechado de variantes* (soma etiquetada): o compilador ou o verificador pode exigir tratamento exaustivo; adicionar variante é mudança visível (quebra deliberada). Custo: toda variante nova é mudança incompatível para quem faz correspondência exaustiva.
- *Par categoria + código*: um tipo de erro único, com um campo de categoria de conjunto pequeno e fixo e um campo de código de conjunto aberto. É o formato dominante em fronteiras de rede, onde não há sistema de tipos compartilhado.

**Erro "pela causa" versus "pela ação".** Modelar pela causa ("disco cheio", "timeout de DNS") descreve o mundo e ajuda o diagnóstico, mas obriga o chamador a conhecer todas as causas e a mapeá-las para uma decisão. Modelar pela ação ("tentar de novo", "corrigir a entrada", "pedir permissão") descreve a decisão e mantém o chamador estável quando surgem causas novas. A posição dominante: **classificar por ação na superfície do erro (categoria) e preservar a causa como dado e como cadeia**, de modo que as duas necessidades sejam atendidas sem misturar.

**Eliminar o erro antes de modelá-lo.** Cada erro exposto é interface que todo chamador precisa entender e tratar. Antes de criar um tipo, verificar se a operação pode ser redefinida para que a condição deixe de ser erro (ver [Redução de casos de erro por design](./21-reducao-de-casos-de-erro-por-design.md)).

## Regras

### Granularidade

1. **DEVE** criar identidade própria de erro (tipo, variante ou código) apenas quando existir uma reação diferente do chamador. Porque: identidades sem reação distinta só aumentam a superfície de interface e o custo de tratamento.
2. **DEVE** agrupar causas que levam à mesma reação sob um só erro e carregar a causa específica como dado. Porque: o chamador decide pela ação, e a causa fina continua disponível para diagnóstico.
3. **DEVE** documentar, para cada operação pública, quais erros ela pode produzir e em que condições. Porque: o conjunto de erros é parte do contrato, e o chamador não consegue tratar o que não sabe que existe.
4. **DEVERIA** preferir um erro padrão já conhecido na plataforma ou no domínio (argumento inválido, estado inválido, não encontrado) a criar um novo. Porque: reduz o que o chamador precisa aprender e evita a explosão de tipos.
5. **EVITAR** um erro genérico único ("falha", "erro interno") para condições que o chamador precisa distinguir. Porque: obriga a inspecionar mensagem de texto para decidir, o que é frágil e quebra a cada reescrita.
6. **EVITAR** um tipo por local de lançamento, por função ou por linha de código. Porque: erros devem descrever condições do domínio, não a estrutura interna do módulo.

### Hierarquia, variantes e categorias

7. **DEVE** manter hierarquias rasas (no máximo dois ou três níveis) e com um critério único de especialização, a reação ou o domínio. Porque: árvores profundas e com critérios misturados tornam impossível prever qual tratador captura o quê.
8. **DEVE** usar conjunto fechado de variantes quando o chamador precisa tratar todos os casos e o conjunto muda raramente; tratar a adição de variante como mudança incompatível. Porque: a exaustividade só vale se o conjunto for realmente fechado.
9. **DEVE** usar categoria fechada (poucas classes de reação) mais código aberto quando o erro atravessa fronteira de processo ou de versão. Porque: o consumidor antigo precisa tratar com segurança um código que ainda não conhece, recorrendo à categoria.
10. **DEVERIA** expor ao chamador o **comportamento** observável do erro (é transitório? é permanente? o chamador errou?) como propriedade consultável, em vez de exigir conhecer o tipo concreto. A propriedade informa a natureza da falha; a decisão de repetir é de quem conhece a operação e exige também idempotência, prazo e orçamento ([02](./02-taxonomia-de-erros.md), regra 6). Porque: o chamador testa a capacidade sem depender do módulo que definiu o erro.
11. **EVITAR** que o código ou a categoria de um erro seja derivado do nome de um tipo interno, de classe de implementação ou de caminho de arquivo. Porque: refatoração interna passaria a alterar o contrato.

### Causa e encadeamento

12. **DEVE** preservar a causa original ao traduzir ou embrulhar um erro (cadeia ou campo de causa), com a pilha de execução quando disponível. Porque: sem a causa, o diagnóstico de produção perde a origem.
13. **DEVE** decidir explicitamente, para cada erro de dependência, se ele é exposto como parte do contrato ou escondido (preservado só como texto e log). Porque: expor a causa torna o erro da dependência um compromisso seu; trocar de dependência depois quebra quem o inspecionou.
14. **DEVERIA** traduzir erros de baixo nível para o vocabulário da abstração do módulo antes de expô-los ("falha de armazenamento" e não "erro de índice fora do intervalo do arquivo"). Porque: o erro vazado revela e prende a implementação.
15. **EVITAR** tratar o mesmo erro mais de uma vez (registrar e relançar em cada camada). Porque: gera log duplicado e esconde onde a decisão foi tomada; anotar contexto e propagar, tratar uma única vez em [Pontos de tratamento](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md).

### Dados anexados

16. **DEVE** anexar ao erro o estado relevante no momento da falha como campos nomeados, tipados e legíveis por máquina (valor recebido, limite violado, identificador do recurso). Porque: quem trata ou diagnostica precisa dos fatos sem reconstruí-los a partir do texto.
17. **DEVE** duplicar em campo estruturado todo valor específico da ocorrência que apareça na mensagem. Porque: máquinas não devem analisar texto para recuperar dados.
18. **DEVE** tornar os dados do erro imutáveis após a criação. Porque: erros circulam por camadas e threads, e mutação cria falhas de diagnóstico difíceis de reproduzir.
19. **DEVERIA** acrescentar apenas campos que tenham uso programático ou de diagnóstico concreto. Porque: cada campo publicado é compromisso de compatibilidade.
20. **EVITAR** colocar dados sensíveis (credenciais, documentos pessoais, segredos) em campo, mensagem ou causa. Porque: erros são registrados, copiados para tíquetes e devolvidos a clientes; ver [Mensagens por audiência](./19-mensagens-de-erro-por-audiencia.md).

### Códigos estáveis e mensagens

21. **DEVE** separar o código (identificador estável, legível por máquina) da mensagem (texto para humanos), e fazer o código, nunca o texto, ser a base de toda decisão programática. Porque: a mensagem precisa poder ser reescrita, traduzida e melhorada sem quebrar ninguém.
22. **DEVE** identificar cada erro por um par (domínio ou módulo, código) globalmente único, em que o mesmo erro usa sempre o mesmo par e erros logicamente diferentes nunca compartilham. Porque: "mesmo erro" é definido pela ação que o chamador tomaria para resolvê-lo.
23. **DEVE** nomear códigos pela condição, não pela decisão do implementador, em formato uniforme (por exemplo, maiúsculas com sublinhado, curto e significativo, com limite de tamanho). Porque: nomes como `ERRO` ou `FALHA_1` não dizem nada; nomes que descrevem a condição servem de documentação e de termo de busca.
24. **DEVE** tratar código publicado como imutável: nunca reutilizar, renomear ou mudar o significado. Porque: o valor já está em código de chamadores, painéis, alertas e documentação.
25. **DEVERIA** manter um catálogo versionado dos códigos (código, categoria, condição, campos, ação recomendada, desde quando) e checá-lo em teste ou em geração de código. Porque: o catálogo evita duplicatas e sustenta a Regra 24; o formato de catálogo exposto em API está em [APIs e contratos](../apis-e-contratos/).
26. **DEVERIA** definir convenção de nomes dos campos (mesmo nome para o mesmo conceito em todos os códigos do domínio). Porque: consumidores generalizam o tratamento.
27. **EVITAR** códigos numéricos opacos sem nome simbólico e códigos que embutem informação mutável (versão, instância, texto). Porque: números opacos pioram a leitura em logs e embutir dado mutável quebra a estabilidade.
28. **EVITAR** exigir que a mensagem seja estável. Porque: ela é para humanos; se uma dependência depende de uma mensagem, o defeito está na falta de código ou de campo.

### Evolução compatível

29. **DEVE** tratar como compatíveis: adicionar campo novo, adicionar código novo dentro de uma categoria existente, melhorar a mensagem, enriquecer a causa. **DEVE** tratar como incompatíveis: remover ou renomear código, mudar categoria de um código, remover campo, mudar o tipo de um campo, passar a produzir um erro que antes não existia em uma condição já coberta, deixar de embrulhar a causa que alguém inspeciona. Porque: define o que pode mudar sem aviso.
30. **DEVE** exigir que consumidores tratem código desconhecido pela categoria e que a categoria desconhecida caia em tratamento seguro (como falha não classificada, sem repetição automática). Porque: sem isso, qualquer código novo é incompatível na prática.
31. **DEVE** manter campos já publicados presentes, mesmo que vazios, e só acrescentar campos novos. Porque: remover um campo quebra quem o lê.
32. **DEVERIA** descontinuar em vez de remover: marcar o código como obsoleto, produzir o substituto em paralelo quando possível e remover só após o prazo de migração. Porque: dá tempo aos chamadores.
33. **DEVERIA** anunciar como mudança de interface, e não como correção interna, a troca do erro produzido para uma condição antes coberta por outro. Porque: chamadores com tratamento exaustivo ou com repetição baseada no erro antigo mudam de comportamento.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O chamador reage de forma diferente a duas causas | Dois erros (códigos ou variantes) distintos | Um erro, causa em campo de dados |
| O chamador reage igual a muitas causas | Uma categoria de reação, com causa em dado e cadeia | Não criar tipo novo |
| Há reação definida (repetir, corrigir entrada, pedir permissão) | Expor a natureza da falha (transitória, entrada inválida, sem permissão) como propriedade consultável da categoria | Deixar só diagnóstico (log, causa) |
| O conjunto de erros é pequeno, estável e exige tratamento exaustivo | Conjunto fechado de variantes | Categoria fechada + código aberto |
| O erro cruza processo, rede ou versão | Par categoria + código estável + campos | Tipos herdados só dentro do mesmo processo |
| Várias famílias de erro dentro do mesmo módulo | Hierarquia rasa, com critério único (domínio) | Variantes planas |
| O chamador precisa capturar "qualquer erro do módulo X" | Tipo-base do módulo | Capturar categoria |
| A causa vem de dependência substituível | Esconder: traduzir para o vocabulário do módulo, preservar só como texto e log | Expor a causa documentada, assumindo o compromisso |
| A condição não precisa ser reportada se o resultado final é correto (remoção de item já ausente, intervalo fora dos limites com semântica de recorte) | Redefinir a operação para que não seja erro | Reportar como erro com código estável |
| Condição rara, irrecuperável, que viola invariante | Defeito: falhar de forma rápida e ruidosa, sem código no contrato | Tratar como erro esperado |
| O módulo tem poucos chamadores e poucas condições | Categoria pequena + um campo de código | Catálogo versionado e geração de código |
| Surge condição nova | Novo código dentro de categoria existente | Nova categoria só se a reação for realmente nova (incompatível) |

> Nota (posição minoritária): parte da comunidade defende erros **opacos** por padrão, em que o chamador só sabe que falhou e o módulo expõe no máximo comportamento consultável, nunca tipos nem valores sentinela exportados, para manter liberdade de evolução. A posição dominante em fronteiras de serviço é diferente: códigos estáveis legíveis por máquina são obrigatórios. As duas convergem em dois pontos: não exportar tipos internos como contrato e preferir consulta de comportamento a identidade de tipo.

> Nota (posição minoritária): a ideia de que **exceções verificadas** declaradas na assinatura tornam as falhas parte visível do contrato tem defensores; outros consideram o custo de cerimônia e de versionamento alto. Aqui adotou-se a posição neutra: a visibilidade do conjunto de erros no contrato é desejável, e quem a obtém por assinatura, documentação ou tipo resultado deve fazê-lo de modo consistente.

## Checklist

**Ao planejar**

- [ ] Para cada operação pública, listei as condições de falha que o chamador pode observar e a reação esperada para cada uma.
- [ ] Verifiquei quais condições podem ser eliminadas redefinindo a operação (idempotência, recorte, valor vazio) antes de criá-las como erro.
- [ ] Defini poucas categorias de reação e o mapeamento de cada código para uma categoria.
- [ ] Escolhi hierarquia, variantes fechadas ou categoria + código conforme o alcance (mesmo processo, entre versões, entre redes).
- [ ] Decidi quais causas de dependências serão expostas e quais ficam escondidas.
- [ ] Defini o formato e a convenção de nomes dos códigos, dos campos e o procedimento de registro no catálogo.
- [ ] Defini a regra de compatibilidade (o que é adição segura, o que quebra) e o tratamento de código desconhecido.

**Ao revisar**

- [ ] Cada código tem condição documentada, categoria, campos e ação recomendada.
- [ ] Nenhuma decisão do chamador depende do texto da mensagem.
- [ ] Todo valor da mensagem específico da ocorrência aparece em campo estruturado.
- [ ] Não existe um erro genérico único usado para condições distintas, nem tipo por local de lançamento.
- [ ] Nenhum código foi reutilizado, renomeado ou teve o significado mudado; nenhum campo publicado foi removido.
- [ ] Erros de dependência não vazam sem decisão explícita; a causa é preservada.
- [ ] Dados sensíveis não aparecem em mensagem, campo ou causa.
- [ ] Há teste que falha quando o catálogo e o código divergem (código sem registro, ou registro sem uso).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Um único tipo "erro" com só mensagem de texto | Acrescentar categoria, código e campos; decidir por código |
| Chamador faz correspondência de substring na mensagem | Expor código ou campo e remover a dependência do texto |
| Dezenas de tipos que o chamador trata todos do mesmo jeito | Colapsar em uma categoria; causa em dado |
| Um tipo por função, por arquivo ou por local de lançamento | Modelar por condição de domínio e reação |
| Hierarquia de cinco ou mais níveis, com critérios misturados (camada, causa, domínio) | Achatar; um critério único por nível |
| Código reaproveitado para outro significado após refatoração | Novo código; o antigo fica obsoleto |
| Código derivado do nome de classe ou do caminho interno | Nome simbólico estável, independente da implementação |
| Códigos numéricos sem nome, só mapeados em planilha externa | Nome simbólico mais número opcional |
| Mensagem com valores e sem campos equivalentes | Duplicar em campos estruturados |
| Tratamento exaustivo quebra a cada nova variante em consumidores externos | Categoria fechada + código aberto, com padrão seguro para desconhecido |
| Erro da dependência exposto "por acaso" e vira contrato | Traduzir para vocabulário do módulo; decidir exposição |
| Tradução descarta a causa original | Encadear causa e pilha |
| Registro do mesmo erro em cada camada | Anotar contexto e propagar; registrar uma vez no ponto de tratamento |
| Erros capturados e ignorados com bloco vazio | Tratar de fato, ou documentar o motivo da supressão |
| Dados sensíveis na mensagem ou no campo | Removê-los; manter só identificadores seguros |
| Condição trivial reportada como erro em toda chamada (item já ausente, intervalo vazio) | Redefinir a semântica para que seja resultado normal |
| Mensagem é "melhorada" e um consumidor quebra | Consumidor deve usar código; a mensagem não é contrato |

## Exemplo agnóstico

Catálogo mínimo de um módulo de pagamentos (formato neutro) e seu uso.

```text
# Categorias (conjunto fechado, mapeiam para reação do chamador)
categoria ENTRADA_INVALIDA   -> corrigir a entrada; não repetir igual
categoria NAO_ENCONTRADO     -> recurso não existe
categoria CONFLITO           -> estado atual impede; reler e decidir
categoria INDISPONIVEL       -> transitório; repetir com espera só se a operação for idempotente ou levar chave
categoria NAO_CLASSIFICADO   -> padrão seguro para desconhecido; sem repetição automática

# Catálogo de códigos (aberto; só cresce; nunca reutiliza)
codigo SALDO_INSUFICIENTE
  categoria: CONFLITO
  campos:   saldo_disponivel: Dinheiro, valor_solicitado: Dinheiro
  desde:    v1
codigo CONTA_ENCERRADA
  categoria: CONFLITO
  campos:   conta_id: Id
  desde:    v1
codigo LIMITE_DIARIO_EXCEDIDO
  categoria: CONFLITO
  campos:   limite: Dinheiro, acumulado: Dinheiro
  desde:    v2            # novo código na categoria existente: compatível
codigo ARMAZENAMENTO_INDISPONIVEL
  categoria: INDISPONIVEL
  campos:   (nenhum)      # pode surgir na confirmação: a gravação pode ter ocorrido
  causa:    escondida     # detalhe do repositório fica só em log e na cadeia
  desde:    v1

# Estrutura do erro
tipo ErroDoModulo {
  dominio:   "pagamentos"            # parte do par (dominio, codigo)
  codigo:    texto                   # estável, nunca alterado
  categoria: Categoria               # derivada do catálogo
  campos:    mapa imutável nome -> valor
  mensagem:  texto                   # humano; pode mudar
  causa:     ErroDoModulo?           # encadeada, não parte do contrato salvo documentação
  transitorio: booleano              # derivada da categoria; sozinha não autoriza repetir
}

# Produção
funcao transferir(origem, destino, valor, chave):
    tentar:
        # uma unidade atômica: chave de idempotência, checagem do saldo com a conta travada, gravação
        r = repositorio.transferir(origem, destino, valor, chave)
    capturar falha_de_infra como f:
        falhar ErroDoModulo(codigo = "ARMAZENAMENTO_INDISPONIVEL",
                            causa = f,                         # preserva diagnóstico
                            mensagem = "Não foi possível confirmar a transferência.")
    se r é saldo_insuficiente:
        falhar ErroDoModulo(
            codigo = "SALDO_INSUFICIENTE",
            campos = {saldo_disponivel: r.saldo, valor_solicitado: valor},
            mensagem = "Saldo menor que o valor solicitado.")   # valores também em campos

# Consumo: decisão por código ou categoria, nunca por texto
tentar:
    transferir(a, b, v, chave)                 # chave criada uma vez por intenção do usuário
capturar e como ErroDoModulo:
    escolha e.codigo:
        "SALDO_INSUFICIENTE": mostrar_saldo(e.campos.saldo_disponivel)
        outro:
            escolha e.categoria:
                INDISPONIVEL:      repetir_com_espera(mesma chave, prazo, orçamento)
                ENTRADA_INVALIDA:  pedir_correcao()
                outro:             escalar(e)    # código desconhecido: tratamento seguro

# Teste de contrato do catálogo
para cada codigo usado no código-fonte: afirmar que existe no catálogo
para cada codigo do catálogo publicado na versão N: afirmar que existe na versão N+1
```

## Referências

**Livros**

- Joshua Bloch, *Effective Java*, 3ª ed., capítulo 10 (itens 69 a 77: exceções, padrão, tradução e encadeamento, documentação, informação de captura de falha) — https://madplay.github.io/en/effectivejava-chapter10-exceptions — embasa: Regras 3, 4, 12, 14, 16, 20, 33; reação do chamador e abstração de falha. (não aberto o texto do livro; lido o resumo por item de terceiro; citado por conhecimento consolidado e confirmado pelas fontes abertas de Go Blog e Microsoft Learn)
- John Ousterhout, *A Philosophy of Software Design*, capítulo 10 (Define Errors Out of Existence) — https://lamb.github.io/a-philosophy-of-software-design/define-errors-out-of-existence.html — embasa: custo de exceções como interface, redefinir a semântica para eliminar o erro, mascarar, agregar e falhar de forma rápida, e risco de exagerar. (resumo por capítulo; texto do livro não aberto)

**Artigos/papers**

- Google, AIP-193: Errors — https://google.aip.dev/193 — embasa: par (reason, domain) único; formato e limites de código; metadados que só crescem; mensagem separada de código; estabilidade de mensagem; localização e links de ajuda.

**Blogs**

- Dave Cheney, *Don't just check errors, handle them gracefully* — https://dave.cheney.net/2016/04/27/dont-just-check-errors-handle-them-gracefully — embasa: erros opacos, valor sentinela e tipos exportados como acoplamento, verificação de comportamento em vez de tipo, anotação de contexto e tratar o erro uma só vez.
- Joe Duffy, *The Error Model* — https://joeduffyblog.com/2016/02/07/the-error-model/ — embasa: separar erro recuperável de defeito, modo de falha como parte do contrato visível, versionamento de falhas como mudança de API, tratamento local por operação. (lidos os primeiros 100.000 caracteres)

**Sites/guias de referência**

- The Go Blog, *Working with Errors in Go 1.13* — https://go.dev/blog/go1.13-errors — embasa: encadeamento de causa, "embrulhar torna o erro parte da API", decisão de expor ou ocultar a causa, evolução compatível ao embrulhar sentinelas.
- Microsoft Learn, *Best practices for exceptions* — https://learn.microsoft.com/en-us/dotnet/standard/exceptions/best-practices-for-exceptions — embasa: preferir tipos predefinidos, criar tipo novo só quando necessário, propriedades extras só com uso programático, causa interna, estado consistente após falha.
