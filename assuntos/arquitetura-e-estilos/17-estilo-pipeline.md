---
assunto: "arquitetura-e-estilos"
topico: "estilo-pipeline"
resumo: "Estilo de dutos e filtros: etapas independentes que só conhecem um formato de entrada e um de saída, ligadas por canais; o que garante a componibilidade, como tratar erro no meio do duto, onde o estilo serve e onde vira camisa de força."
quando_ler: "ao decompor um processamento sequencial de dados em etapas reutilizáveis, ao projetar uma cadeia de interceptadores de requisição, ao decidir entre pipeline e outros estilos, ou ao revisar um pipeline que perde, duplica ou reordena trabalho."
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos, arquitetura-e-estilos/18-microkernel-e-plug-ins, arquitetura-e-estilos/19-arquitetura-sem-servidor, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, mensageria-e-processamento-assincrono, engenharia-de-dados-e-analitica, integracao-e-legado, erros-e-validacao, concorrencia-e-estado, design-de-codigo, entrega-continua]
---
# Estilo pipeline (dutos e filtros)

## Conceitos

### Definição
Estilo em que o sistema é uma composição de **filtros** (componentes que leem dados de entrada, aplicam uma transformação local e escrevem dados de saída) ligados por **dutos** (conectores que apenas transportam dados de uma saída para a próxima entrada). Toda a lógica está nos filtros; os dutos não têm regra de negócio.

Invariantes do estilo (formulação clássica):

- Filtros são entidades independentes e **não compartilham estado** entre si.
- Um filtro **não conhece a identidade** dos filtros vizinhos. Sua especificação pode restringir o que aparece na entrada e garantir o que aparece na saída, mas não nomeia quem produz ou consome.
- A **correção do resultado não depende da ordem de escalonamento** dos filtros (supondo escalonamento justo).
- Filtros trabalham de forma incremental: a saída pode começar antes de a entrada terminar.

Especializações conhecidas: **pipeline** (topologia restrita a uma sequência linear), **duto limitado** (quantidade máxima de dados no canal), **duto tipado** (os dados entre dois filtros têm tipo bem definido). Uma rede geral de filtros pode ter ramificação e junção; o pipeline linear é o caso comum.

Caso degenerado: se cada filtro consome **toda** a entrada antes de produzir saída, o duto vira apenas armazenamento intermediário e o sistema é **sequencial em lotes**, estilo distinto. Muitos "pipelines" de compilação e de carga de dados são, na prática, sequenciais em lotes.

### Tipos de filtro
Taxonomia usada na literatura de estilos de arquitetura para o pipeline:

| Tipo | Portas | Função | Exemplos |
|---|---|---|---|
| Produtor (fonte) | só saída | inicia o fluxo | leitor de arquivo, ouvinte de rede, consulta |
| Transformador | entrada e saída | altera todo ou parte do dado (enriquece, refina, converte) | conversão de formato, agregação, cálculo |
| Testador | entrada e saída | avalia critério e decide descartar, repassar ou desviar | validação, limiar, checagem de política |
| Consumidor (sumidouro) | só entrada | encerra o fluxo | persistência, exibição, notificação |

Um filtro pode combinar operações (por exemplo, testar e depois transformar). A separação em tipos serve para nomear responsabilidades, não é regra rígida.

### Modos de ativação dos filtros

- **Ativo**: roda em seu próprio fluxo de execução (processo ou thread), lê da entrada e escreve na saída em laço. Permite concorrência real entre estágios.
- **Passivo por empurrão (push)**: é chamado como procedimento pelo estágio anterior, que lhe entrega o dado.
- **Passivo por puxão (pull)**: é chamado como função pelo estágio seguinte, que lhe pede o dado.
- **Híbrido**: pipelines reais misturam estágios que empurram e estágios que puxam.

Push combina com fonte que gera dados continuamente. Pull combina com consumidor que controla o ritmo (a quantidade de dado precisa ser administrada). Fonte e sumidouro também podem ser ativos ou passivos.

### Escalas em que a mesma ideia aparece

- **Entre processos**: programas pequenos de propósito único ligados por um interpretador de comandos, com texto em linhas como formato comum.
- **Dentro de um compilador**: análise léxica, sintática, semântica, otimização, geração de código. Historicamente organizado como passes completos (sequencial em lotes); a visão incremental e a visão de repositório compartilhado (tabelas de símbolos, árvore) surgiram porque os estágios precisam de contexto comum.
- **Dentro de uma aplicação**: **cadeia de interceptadores** (middleware) de processamento de requisição: autenticação, registro, compressão, tratamento de exceção, roteamento. Veja a seção sobre diferenças do estilo puro.
- **Entre serviços**: filtros implantados separadamente, ligados por filas (canais de mensagens), cada um com escala própria.
- **Processamento de dados e de sinais**: estágios de limpeza, enriquecimento e agregação (detalhes em [engenharia de dados e analítica](../engenharia-de-dados-e-analitica/)).

### Cadeia de interceptadores: o que difere do estilo puro
A cadeia de interceptadores é o estilo aplicado em processo, mas com três diferenças que o projetista deve tratar como decisão e não como detalhe:

1. **Bidirecional**: cada interceptador executa lógica **antes e depois** de chamar o próximo, e o resultado volta pela cadeia em ordem inversa (modelo "cebola"). No duto puro o dado só avança.
2. **Curto-circuito**: um interceptador pode **não chamar o próximo** e responder sozinho (cache, autenticação negada, arquivo estático). Equivale a um testador que desvia para o fim.
3. **Ordem é significativa e implícita**: o tratamento de exceção precisa ficar no começo para capturar falhas dos estágios seguintes; a autenticação precisa vir antes da autorização. A reordenação não é livre.
Também há **ramificação** (desvio por caminho ou por predicado, com ou sem reencontro do fluxo principal). Isso já foge do pipeline linear e aproxima o estilo de uma rede de filtros com roteamento.

### Fora do escopo deste tópico

- Pipelines de dados (carga, transformação, streams): [engenharia de dados e analítica](../engenharia-de-dados-e-analitica/).
- Roteamento de mensagens e padrões de integração empresarial: [integração e legado](../integracao-e-legado/).
- Filas, contrapressão e semânticas de entrega: [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).
- Pipeline de integração e entrega contínuas: [entrega contínua](../entrega-continua/).
- Cadeia de responsabilidade como padrão de código: [design de código](../design-de-codigo/).
- Extensão por plug-ins e funções sob demanda: [microkernel e plug-ins](./18-microkernel-e-plug-ins.md) e [estilo sem servidor](./19-arquitetura-sem-servidor.md). Seleção e combinação de estilos: [seleção, combinação e evolução](./21-selecao-combinacao-e-evolucao-de-estilos.md). Base conceitual: [fundamentos de estilos](./01-fundamentos-de-estilos-arquiteturais.md) e [arquitetura orientada a eventos](./14-arquitetura-orientada-a-eventos/INDICE.md).

### Por que existe
Resolve o problema de um processamento complexo e sequencial que, concentrado num módulo, acopla as etapas, duplica lógica entre fluxos parecidos e impede mudar, inserir, reordenar ou escalar etapas isoladamente. O estilo troca esse acoplamento por **contratos de entrada e saída** explícitos e pequenos.

### O contrato de um filtro
Descreve o dado que aceita, o dado que produz **e os efeitos que causa em outros sistemas**. Esquemas compatíveis não tornam etapas intercambiáveis: preservar dependências de dado e regras de negócio ao reordenar. Exemplo: publicar antes de validar expõe dado inválido.

## Regras

1. **DEVE** manter cada filtro com uma única responsabilidade e um contrato explícito de entrada, saída e efeitos externos. Porque: é o que torna a etapa testável isoladamente e substituível.
2. **DEVE** impedir que filtros se conheçam: nenhum filtro referencia, importa ou assume a identidade de vizinhos; a composição é feita por um ponto externo (montador do pipeline). Porque: sem isso não há reordenação, reuso nem substituição.
3. **DEVE** proibir estado compartilhado entre filtros (variáveis globais, objetos mutáveis comuns, canais laterais). O que o próximo estágio precisa viaja no próprio dado. Porque: estado comum cria acoplamento invisível e quebra a independência da ordem de execução.
4. **DEVE** definir um formato de dados único e documentado para cada duto (idealmente versionado e com marca explícita de fim de entrada) e tratar mudança de formato como mudança de contrato. Porque: o formato é o único acoplamento restante entre estágios.
5. **DEVERIA** usar duto tipado (esquema validado nas bordas) em pipelines de produção. Porque: transforma incompatibilidade em erro precoce no ponto de ligação e não em corrupção silenciosa adiante.
6. **DEVERIA** colocar conversão de formato em um filtro adaptador dedicado, nas bordas do pipeline (entrada de fontes heterogêneas, saída para destinos variados), e não dentro de filtros de regra. Porque: preserva o formato interno comum e o reuso dos demais filtros.
7. **DEVE** fazer cada filtro tolerar campos que não conhece: opera sobre o que lhe pertence e repassa o restante inalterado. Porque: permite evoluir o dado sem alterar todos os estágios.
8. **DEVE** dar a cada item de trabalho um identificador estável e propagá-lo em registros (logs) e métricas de todo filtro. Porque: é a única forma de seguir um item pelo duto e saber em que estágio falhou.
9. **DEVE** tornar cada filtro **idempotente** quando houver reentrega ou nova tentativa: processar o mesmo item duas vezes produz o mesmo efeito de uma vez (chave de deduplicação, escrita condicional, resultado determinístico por entrada). Porque: sem isso, falha após enviar a saída e antes de confirmar a entrada duplica efeito (por exemplo, aplicar a marca d'água duas vezes).
10. **DEVE** confirmar (consumir definitivamente) a entrada de um filtro somente depois de a saída estar durável no duto seguinte. Porque: confirmar antes perde o item; confirmar depois e sem idempotência duplica. A escolha consciente é "pelo menos uma vez" mais idempotência.
11. **DEVE** definir, por estágio, a política de erro: nova tentativa com limite e espera crescente para falha transitória; **quarentena** (fila de itens mortos com motivo e identificador) para item inválido ou que esgotou as tentativas; abortar tudo só quando a integridade do conjunto estiver em risco. Porque: um item ruim não pode travar o fluxo nem desaparecer sem rastro.
12. **DEVE** tornar visível a quarentena (alerta, painel, reprocessamento controlado). Porque: item isolado e esquecido é perda de dado disfarçada.
13. **DEVERIA** usar compensação (desfazer o efeito de estágios concluídos, com registro de quais efeitos já ocorreram) quando uma falha tardia exigir reverter efeitos anteriores, em vez de transação global entre filtros. Porque: o estilo não oferece atomicidade fim a fim; compensação é recuperável após reinício.
14. **DEVERIA** gravar ponto de controle (checkpoint) por estágio quando o pipeline for longo ou caro, para reprocessar a partir do estágio que falhou. Porque: reprocessar do início desperdiça trabalho e amplia a janela de duplicação.
15. **DEVE** limitar o trabalho em andamento por filtro e a taxa com que suas instâncias chamam sistemas externos, e propagar contrapressão para a fonte quando o consumo não acompanhar. Porque: fila que cresce sem limite só adia a falha. Mecânica de filas e contrapressão em [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/).
16. **DEVE** preservar ordem por chave de negócio quando a ordem importar (particionar por chave e manter um único consumidor ordenado por partição) ou projetar filtros que aceitem qualquer ordem. Porque: instâncias paralelas e novas tentativas reordenam o resultado.
17. **EVITAR** passar dado grande pelo duto; passar uma referência a ele (cheque de retirada) e acrescentar responsabilidade de armazenamento, leitura e limpeza. Porque: dutos têm limite de tamanho e a cópia a cada estágio custa transferência e processamento.
18. **EVITAR** filtros que dependam de estado externo carregado a cada item. Porque: cada filtro paga carga, uso e persistência desse estado; se for inevitável, carregar uma vez por instância e tratar invalidação.
19. **EVITAR** o estilo quando o fluxo é interativo, dirigido por eventos com muitas rotas, ou exige resposta síncrona dependente de vários estágios. Porque: o estilo é transformacional e unidirecional; sem requisição-resposta nem estado global, a forma não casa com o problema.
20. **EVITAR** granularidade excessiva de filtros. Porque: cada fronteira acrescenta cópia, serialização, troca de contexto e ponto de falha; fundir estágios que sempre escalam e mudam juntos.
21. **DEVE** conceder a cada filtro apenas as permissões que usa (ler da entrada, escrever na saída, acessar os dados que processa); quando filtros precisam de isolamento de permissão, separar em fronteiras de hospedagem e identidades distintas. Porque: filtros no mesmo processo partilham fronteira de segurança.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Processamento é uma sequência de transformações de dados com contratos claros e unidirecional | Pipeline com filtros de responsabilidade única | Considerar outro estilo (camadas, orientado a eventos) |
| Etapas precisam de escala, hardware ou implantação diferentes | Filtros em hospedagens separadas ligados por canais duráveis | Filtros no mesmo processo, ligados por chamada direta |
| Estágios mudam e escalam sempre juntos | Fundir em um filtro (ou grupo no mesmo processo) | Manter separados |
| Conjunto de dados cabe em memória e a latência é crítica | Pipeline em processo com push/pull síncrono | Dutos duráveis, aceitando latência maior |
| Todo estágio precisa do conjunto inteiro (ordenar, agregar global) | Tratar como sequencial em lotes e esperar sem pseudo-streaming | Filtro incremental com janela, se a semântica permitir |
| Formatos de entrada variam por fonte | Filtro adaptador na borda convertendo ao formato interno único | Aceitar o formato mais comum e documentar a limitação |
| Item inválido ou esgotou tentativas | Quarentena com identificador e motivo, fluxo continua | Abortar só se integridade global estiver em risco |
| Falha tardia exige reverter efeito de estágios anteriores | Compensação com registro dos efeitos concluídos | Reprocessar a partir do ponto de controle, se os efeitos forem idempotentes |
| Ordem de chegada importa | Particionar por chave e preservar ordem por partição | Filtros tolerantes a qualquer ordem |
| Reordenar filtros for desejado | Reordenar somente após checar dependências de dado e regras (validar antes de publicar) | Fixar ordem no montador e documentar |
| Chamada síncrona, interativa, com muitas ramificações | Não usar pipeline como estilo geral; usar cadeia de interceptadores só no ponto de entrada | Estilo em camadas ou orientado a eventos |
| Precisa de extensão por terceiros sem recompilar | Ver [microkernel e plug-ins](./18-microkernel-e-plug-ins.md) | Pipeline com filtros registrados no montador |
| Estágios curtos, sob demanda, sem servidor fixo | Ver [estilo sem servidor](./19-arquitetura-sem-servidor.md) | Filtros hospedados continuamente |

> Nota (posição minoritária) sobre concorrência: a formulação clássica afirma que o estilo "naturalmente suporta execução concorrente" porque cada filtro pode ser uma tarefa independente. A literatura de padrões e as análises práticas relativizam: o ganho paralelo é frequentemente ilusório, porque custo de transferência, sincronização e troca de contexto pode superar o ganho, e filtros não incrementais (ordenação, agregação global) obrigam a esperar toda a entrada. Adote a posição prudente: medir antes de contar com o paralelismo.

> Nota (posição minoritária) sobre escala: resumos de livros de estilos classificam o pipeline como estilo monolítico (uma unidade de implantação, baixa escalabilidade e baixa elasticidade, alta simplicidade, modularidade e testabilidade). Guias de arquitetura em nuvem descrevem o mesmo padrão com filtros implantados e escalados separadamente. As duas leituras valem: o estilo em si não confere escala, a implantação escolhida sim, ao custo de complexidade operacional.

> Nota (posição minoritária) sobre erro: a recomendação clássica para filtros de texto é absorver o item errado, descartá-lo e seguir com o próximo, abortando só raramente. A posição dominante em pipelines com efeitos duráveis é tentar novamente e depois isolar o item em quarentena com visibilidade. Descartar sem rastro só é aceitável quando perder o item é inofensivo.

## Checklist

**Ao planejar**

- [ ] Cada etapa tem uma responsabilidade, entrada e saída definidas, e o contrato lista os efeitos externos.
- [ ] O formato de dados de cada duto está definido, versionado e com marca de fim de entrada.
- [ ] Os filtros não compartilham estado nem se conhecem; existe um montador externo.
- [ ] O estágio mais lento (menor capacidade) foi identificado, assim como filtros não incrementais.
- [ ] Decidido o modo de ativação (ativo/push/pull) e o tamanho dos buffers.
- [ ] Decidido o limite de concorrência por filtro e o que acontece quando a fila enche (contrapressão).
- [ ] Política de erro por estágio: tentativas, espera, quarentena, compensação, ponto de controle.
- [ ] Idempotência definida para cada filtro com efeito externo; pontos de confirmação da entrada definidos.
- [ ] Requisito de ordem (global, por chave, nenhum) explícito.
- [ ] Conferido que o problema é unidirecional e transformacional; sem requisição-resposta síncrona de múltiplos estágios.
- [ ] Decidido se os filtros compartilham processo ou ficam em hospedagens separadas, com justificativa de escala e isolamento.

**Ao revisar**

- [ ] Nenhum filtro importa, nomeia ou chama outro diretamente.
- [ ] Nenhuma variável global ou objeto mutável comum entre filtros; contexto viaja no dado.
- [ ] Reprocessar o mesmo item não duplica efeito (teste de reentrega).
- [ ] Um item inválido não derruba nem trava o fluxo e aparece na quarentena com identificador e motivo.
- [ ] Identificador do item aparece em todos os logs de todos os estágios.
- [ ] Ordem dos filtros respeita dependências de dado e regras (validar antes de publicar, tratar exceção primeiro, autenticar antes de autorizar).
- [ ] Conversões de formato estão em adaptadores de borda e não espalhadas nos filtros.
- [ ] Filas e buffers têm limite; existe alerta de profundidade e de idade do item mais antigo.
- [ ] Cada filtro tem somente as permissões de que precisa.
- [ ] Filtros sempre implantados juntos foram avaliados para fusão.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Filtro importa ou nomeia o vizinho; trocar uma etapa exige alterar outras | Remover a referência; montar a composição fora dos filtros |
| Etapas trocam informação por variável global, cache comum ou canal lateral | Fazer a informação viajar no dado; se for estado global genuíno, reconsiderar o estilo |
| Cada estágio converte o dado de e para um formato de texto genérico | Adotar formato interno tipado e comum; converter só nas bordas |
| Item falho aparece como perda silenciosa ou como duplicata no destino | Idempotência, confirmação após saída durável, quarentena com identificador |
| Um item ruim trava o pipeline ("mensagem venenosa" em laço de tentativas) | Limite de tentativas e envio para quarentena |
| Reprocessamento sempre recomeça do zero | Ponto de controle por estágio ou chaves idempotentes por item |
| Fila entre estágios cresce sem limite; latência explode | Limitar concorrência, aplicar contrapressão, escalar o gargalo ou o recurso compartilhado |
| Mais instâncias de um filtro, mas vazão não sobe | O gargalo é outro estágio, recurso compartilhado ou ordenação; medir por estágio |
| Resultados fora de ordem após paralelizar | Particionar por chave de negócio ou tornar filtros tolerantes à ordem |
| "Pipeline" em que cada estágio lê tudo e grava tudo em armazenamento intermediário | Reconhecer como sequencial em lotes; usar fluxo incremental só se houver ganho medido |
| Dezenas de filtros minúsculos que sempre mudam juntos | Fundir; o custo de cada fronteira supera o reuso |
| Estilo forçado em fluxo interativo ou com muita ramificação | Usar estilo adequado (camadas, orientado a eventos); pipeline só em subfluxos transformacionais |
| Reordenação de filtros "porque os esquemas batem" quebra regra de negócio | Verificar dependências de dado e efeitos antes de reordenar |
| Interceptadores dependem de ordem de registro sem documentação; exceção não é capturada | Documentar e testar a ordem; tratamento de exceção no começo da cadeia |
| Interceptador escreve na resposta depois que ela já foi enviada | Não chamar o próximo nem modificar resposta após o início do envio; respeitar o ciclo de vida |
| Dado grande copiado por todos os estágios | Passar referência ao dado com cheque de retirada, assumindo limpeza |

## Exemplo agnóstico

Pipeline de ingestão de imagens com canais duráveis, filtros idempotentes e quarentena.

```
# Contrato do item (formato único entre estágios)
Item { id, referencia_do_blob, metadados{...}, etapa_concluida }

# Montador externo: a ordem e as ligações ficam aqui, não nos filtros
pipeline = [
  produtor(ingestao)            -> canal_1
  testador(politica_conteudo)   -> canal_2     # invalido -> quarentena
  transformador(redimensionar)  -> canal_3
  transformador(marca_dagua)    -> canal_4
  transformador(remover_meta)   -> canal_5
  consumidor(publicar)
]

# Filtro genérico (ativo, um item por vez, entrega "pelo menos uma vez")
funcao executar_filtro(entrada, saida, quarentena, tentativas_max):
  repetir:
    item  = entrada.receber()                      # item fica invisível, não apagado
    chave = (item.id, nome_do_filtro)
    posse = novo_identificador()
    situacao = reservar(chave, posse, validade = prazo_de_posse)   # uma operação atômica, chave única:
                                                   # cria, ou toma uma reserva vencida
    se situacao == CONCLUIDO:    entrada.confirmar(item); continuar
    se situacao == EM_ANDAMENTO: entrada.devolver(item, espera = prazo_de_posse); continuar   # não conta tentativa
    tentar:
        resultado = aplicar(item)                  # puro em relação ao item; mantém item.id
        saida.enviar(resultado)                    # saída durável primeiro
        concluir(chave, se a posse ainda é minha)  # se não é, outro executor concluirá
        entrada.confirmar(item)                    # só depois da saída durável
    falha transitoria:
        liberar(chave, se a posse ainda é minha)
        se item.tentativas < tentativas_max:
            entrada.devolver(item, espera = exponencial(item.tentativas))
        senao:
            quarentena.enviar(item, motivo, estagio)
            entrada.confirmar(item)
    falha de validacao:
        quarentena.enviar(item, motivo, estagio)
        liberar(chave, se a posse ainda é minha)   # permite reprocessar depois de corrigido
        entrada.confirmar(item)

# a quarentena guarda um registro por (item.id, estagio): cópias não se acumulam

# Último estágio: o efeito externo é condicional à chave, no próprio destino
funcao publicar(item):
  destino.gravar_se_ausente(chave = item.id, item)   # repetir não publica de novo

# Cadeia de interceptadores em processo (mesma ideia, bidirecional)
funcao interceptador_excecao(requisicao, proximo):
  tentar: retornar proximo(requisicao)
  falha: retornar resposta_de_erro(requisicao.id)

funcao interceptador_autenticacao(requisicao, proximo):
  se nao autenticada(requisicao): retornar resposta_negada()   # curto-circuito
  retornar proximo(requisicao)

cadeia = [interceptador_excecao, interceptador_registro,
          interceptador_autenticacao, interceptador_roteamento]   # a ordem importa
```

Pontos a observar: a confirmação só ocorre após a saída durável. A reserva reduz trabalho repetido, mas não impede toda cópia: uma queda entre enviar e concluir, ou uma posse que vence com o filtro ainda rodando, manda a mesma saída duas vezes. A reentrega é segura porque a cópia leva o mesmo `item.id`, o estágio seguinte a reconhece pela chave e o efeito final é condicional à chave no destino. Se o destino não aceita essa condição, a garantia é "ao menos uma vez". Checar antes e registrar depois, em passos separados, não basta com instâncias paralelas; o item defeituoso sai do fluxo com motivo e identificador; a ordem dos filtros fica no montador; a cadeia de interceptadores trata exceção no início e permite curto-circuito.

## Referências

**Livros**

- Gregor Hohpe, Bobby Woolf, *Enterprise Integration Patterns*, padrão "Pipes and Filters" — https://www.enterpriseintegrationpatterns.com/patterns/messaging/PipesAndFilters.html (página oficial dos autores aberta; é um trecho: omite forças completas e consequências) — embasa: definição de filtro, duto e porta, problema (independência e flexibilidade), benefícios (mesma interface externa, adicionar, remover e reordenar filtros).
- Frank Buschmann et al., *Pattern-Oriented Software Architecture, Volume 1: A System of Patterns*, padrão "Pipes and Filters" (cap. 2) — https://www.google.com/books/feeds/volumes?q=%22Pipes+and+Filters%22+%22Buschmann%22+%22Pattern-Oriented+Software+Architecture%22 (feed de busca aberto: apenas metadados e trechos; texto do livro não aberto: citado por conhecimento consolidado, confirmado pelas notas de curso de Cunningham e pelo artigo de Hanmer abaixo, que descrevem os mesmos passos de implementação, variantes, benefícios e riscos) — embasa: passos de implementação, ativo e passivo, push e pull, tratamento de erro, benefícios e passivos.
- Mark Richards, Neal Ford, *Fundamentals of Software Architecture*, capítulo "Pipeline Architecture Style" (cap. 11 na 1ª ed.; cap. 12 na 2ª ed.) — https://www.google.com/books/feeds/volumes?q=%22pipeline+architecture%22+%22producer%22+%22transformer%22+%22tester%22+%22consumer%22 (feed de busca aberto: apenas metadados e trechos; texto do capítulo não aberto, páginas da editora retornaram acesso negado: citado por conhecimento consolidado, confirmado pelos dois resumos em blog abaixo) — embasa: taxonomia produtor, transformador, testador, consumidor; topologia de dutos unidirecionais ponto a ponto; leitura monolítica do estilo e suas características.

**Artigos/papers**

- David Garlan, Mary Shaw, "An Introduction to Software Architecture" (CMU, 1994), seção 3.1 "Pipes and Filters" e estudos de caso (KWIC, instrumentação, compiladores) — https://www.cs.cmu.edu/afs/cs/project/able/ftp/intro_softarch/intro_softarch.pdf (PDF aberto e lido por extração de texto) — embasa: invariantes (sem estado compartilhado, vizinhos anônimos, independência de ordem), especializações (pipeline, duto limitado, duto tipado), caso degenerado em lotes, propriedades boas e ruins (interatividade, correspondência entre fluxos, menor denominador comum de formato), tipos de duto na instrumentação.
- Robert Hanmer, "Pipes and Filters Redux" (PLoP 2011) — https://www.hillside.net/plop/2011/papers/B-10-Hanmer.pdf (PDF aberto e lido por extração de texto) — embasa: seis passos de implementação, variantes push, pull e híbrida, ilusão de ganho paralelo, estado compartilhado difícil, erro difícil de tratar, formato uniforme e custo de conversão, absorver o item errado, inadequação a sistemas interativos.
- M. D. McIlroy, E. N. Pinson, B. A. Tague, "UNIX Time-Sharing System: Foreword", Bell System Technical Journal, 1978 — https://danluu.com/mcilroy-unix/ (transcrição com comentário aberta, não o fac-símile original) — embasa: máximas de fazer uma coisa bem, tratar a saída de todo programa como futura entrada de outro, saída sem enfeites e sem exigência de entrada interativa.

**Blogs**

- "Understanding Pipeline Architecture" (Thirsty Explorer) — https://thirstyexplorer.substack.com/p/understanding-pipeline-architecture — embasa (como resumo secundário do capítulo de Richards e Ford): tipos de filtro e portas; avaliação qualitativa de simplicidade, modularidade, testabilidade, agilidade (altas) e de implantação, escalabilidade e desempenho (baixas); comunicação só unidirecional.
- Gabriel Romero, "Pipeline Architecture", em *Mastering Software Architecture* — https://romerogabriel.github.io/mastering-software-architecture/arch_styles/pipeline_arch — embasa (resumo secundário): definição dos quatro tipos de filtro, comparação com mapeamento e redução funcionais, exemplo de telemetria com testadores e transformadores, dutos ponto a ponto e reuso composicional.

**Sites/guias de referência**

- Microsoft, Azure Architecture Center, "Pipes and Filters pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/pipes-and-filters — embasa: contrato do filtro, composição, reordenação condicionada a dependências, vazão limitada pelo elo mais lento, contrapressão, ordem de mensagens, tamanho de carga e cheque de retirada, controle de acesso por filtro, idempotência, contexto e estado, tolerância a campos desconhecidos, tratamento de erro com tentativas, quarentena e identificador de rastreio, compensação, quando usar e quando não.
- Microsoft, "ASP.NET Core middleware" — https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/ — embasa: cadeia de interceptadores como pipeline de requisição, lógica antes e depois do próximo, curto-circuito e interceptador terminal, ramificação com ou sem reencontro, tratamento de exceção no começo, não alterar a resposta depois de iniciada.
- Notas de curso (H. Conrad Cunningham, Universidade do Mississippi), "Notes on Software Patterns: Pipes and Filters" — https://john.cs.olemiss.edu/~hcc/docs/Patterns/Pipes/Pipes.html — embasa: contexto, problema, forças e solução do padrão do livro de Buschmann et al., filtros ativos e passivos, formato de dados e marca de fim, tamanho de buffer, tratamento de erro, benefícios e passivos.
