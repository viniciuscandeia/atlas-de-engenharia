---
assunto: decisoes-e-documentacao
topico: documentacao-viva-e-docs-como-codigo
resumo: "Como manter documentação técnica interna correta ao longo do tempo: junto ao código, versionada, revisada, derivada do sistema quando possível, organizada por necessidade do leitor, com dono e validade, e legível por pessoas e agentes de IA."
quando_ler: "ao decidir onde e como documentar um sistema, ao criar o documento de entrada de um repositório, ao definir rotina de revisão ou descarte de documentos, ou ao preparar documentação para consumo por agentes de IA"
relacionados: [decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, decisoes-e-documentacao/04-fundamentos-de-documentacao-de-arquitetura, decisoes-e-documentacao/06-diagramas-complementares-e-diagramas-como-codigo, decisoes-e-documentacao/10-conformidade-e-erosao-arquitetural, decisoes-e-documentacao/19-antipadroes-e-criterios-de-escolha-em-decisoes-e-documentacao, apis-e-contratos, sociotecnico, observabilidade-e-operacao, design-de-codigo, planejamento-e-requisitos, testes-e-qualidade]
---
# Documentação viva e documentação como código

## Conceitos

**Documentação é transferência de conhecimento.** Um documento cumpre seu papel quando o leitor passa a saber ou a conseguir fazer algo que não conseguiria sem ele. Documento que ninguém lê ou em que ninguém confia tem custo de manutenção e valor nulo, ou negativo quando induz a erro.

**Apodrecimento (documentation rot).** Documentação diverge do sistema porque o sistema muda por um fluxo (revisão, testes, publicação) e o documento muda por outro, ou por nenhum. O problema central não é escrever, é manter. Toda decisão deste tópico reduz o custo de manter ou a quantidade de coisa a manter.

**Documentação como código (docs as code).** Tratar documento como artefato de engenharia: texto puro com marcação leve, em controle de versão, no mesmo repositório do que descreve (ou em repositório com o mesmo fluxo), alterado na mesma mudança que altera o código, revisado por pares, validado por automação (links, formatação, exemplos) e publicado por pipeline. Rastreado por issues como qualquer defeito. Efeito colateral útil: a mudança de funcionalidade pode ser bloqueada sem a mudança de documento correspondente.

**Documentação viva (living documentation).** Documentação que evolui na mesma cadência do sistema e continua confiável sem esforço manual proporcional. Quatro propriedades: **confiável** (o leitor não precisa se perguntar se está atual), **de baixo esforço** (custo de evolução e manutenção baixo), **colaborativa** (qualquer pessoa pode corrigir; comunicação vem antes do documento) e **reveladora** (mostra o que o sistema realmente é, inclusive o que ninguém lembrava). Meio principal: o conhecimento mora o mais perto possível do código, que é a fonte da verdade, e o documento é extraído ou verificado a partir dele.

**Fonte única de verdade.** Cada fato tem um lugar canônico. Todo outro lugar que o mencione é derivado (gerado) ou é um link. Duplicação manual é a causa mais comum de divergência.

**Três origens do conhecimento documentável:**

| Origem | Exemplos de conhecimento | Forma de documentar |
|---|---|---|
| Sistema (código, configuração, esquemas, testes, sistema em execução) | contratos, esquema de dados, dependências entre módulos, comportamento esperado, variáveis de configuração, grafo de chamadas entre serviços | **Derivar**: gerar a partir da fonte; nunca copiar à mão |
| Intenção e contexto (por que, restrições, alternativas descartadas, fronteiras) | motivos de decisão, invariantes, modelo mental do domínio, mapa do código | **Escrever à mão**, curto, estável, versionado junto ao código |
| Procedimento e aprendizado (como fazer, como começar) | tutoriais, guias de tarefa | **Escrever à mão e executar** (ou testar) sempre que possível |

**Quatro tipos de documento por necessidade do leitor.** Cada documento atende uma única necessidade; misturar necessidades produz texto que serve mal a todas:

| Tipo | Necessidade do leitor | Natureza | Forma |
|---|---|---|---|
| Tutorial | "Quero aprender" (estudo) | Conduz o iniciante por uma experiência guiada com resultado garantido | Passos numerados, ambiente controlado, sem desvios nem escolhas |
| Guia de tarefa (how-to) | "Quero resolver este problema" (trabalho) | Receita para um objetivo concreto, para quem já tem base | Sequência de ações orientada ao objetivo, título no formato "como fazer X" |
| Referência | "Preciso consultar um fato" (trabalho) | Descrição neutra, completa e precisa da máquina | Estrutura espelha a do sistema; sem opinião, sem instrução |
| Explicação | "Quero entender" (estudo) | Contexto, motivos, alternativas, ligações entre conceitos | Texto discursivo; aceita opinião e história |

Os quatro formam um quadrante: ação vs. cognição (fazer vs. saber) e estudo vs. trabalho (aprender vs. aplicar). Documentos adicionais comuns em organizações grandes se encaixam nesse esquema ou são complementares: documento de projeto (design doc) registra objetivos, estratégia, trade-offs e alternativas de uma mudança (ver [03](./03-registros-de-decisao-de-arquitetura.md)); página de entrada de seção (landing page) só aponta para outros documentos.

**Documento de entrada de repositório.** Primeira coisa que um leitor (pessoa ou agente) vê. Responde: o que é, para quem, como rodar e testar, onde está cada coisa, como contribuir, onde está o resto da documentação. Pode ser dividido em documento de entrada (visão e comandos), guia de contribuição e **mapa do código** (arquitetura física). O mapa do código é um mapa de país, não um atlas de estados: poucos parágrafos, módulos grossos, como se relacionam e onde ficar para fazer cada tipo de mudança.

**Código como documentação, com limite.** Código claro é a descrição mais precisa do comportamento, e esforço de legibilidade é o primeiro investimento. Mas código não é automaticamente claro e não registra intenção, restrições nem o que foi rejeitado. Legibilidade no código é tema de [design-de-codigo](../design-de-codigo/); aqui o foco é o que fica fora do código.

## Regras

1. **DEVE** decidir, antes de escrever, se o conhecimento é derivável do sistema. Se é, gerar; se não é, escrever à mão. Porque: cópia manual de fato derivável diverge no primeiro dia de mudança.
2. **DEVE** guardar a documentação no mesmo repositório que descreve (ou sob o mesmo fluxo de mudança: versão, revisão, pipeline), próxima do código que descreve. Porque: o autor da mudança vê o documento afetado no mesmo diff, e a revisão cobre ambos.
3. **DEVE** incluir a atualização de documentação na definição de pronto da mudança que a invalida e verificar isso na revisão. Porque: documentação adiada para "depois" não é feita; o benefício chega tarde e o custo é imediato.
4. **DEVE** manter cada fato em um único lugar canônico e fazer os demais lugares gerarem a partir dele ou apontarem por link. Porque: duas fontes manuais divergem; quando duas já existem, escolher a canônica e depreciar a outra.
5. **DEVE** dar a cada documento um único propósito e um único tipo (tutorial, guia de tarefa, referência ou explicação). Porque: documento misto não serve a nenhuma necessidade, e fica impossível dizer o que é "correto" nele.
6. **DEVE** gerar a referência a partir de código, esquemas, contratos ou configuração, e a publicar pelo pipeline. Porque: referência é o tipo mais volumoso e o mais sujeito a divergência; é também o mais mecanicamente derivável.
7. **DEVE** tornar executáveis ou testados os exemplos e procedimentos (trechos de código, comandos de instalação, passos de tutorial) por CI, e falhar o build quando quebrarem. Porque: exemplo que não roda é a forma mais frequente de documentação errada e destrói a confiança no restante.
8. **DEVE** atribuir dono a cada documento ou diretório de documentos (equipe ou papel, não pessoa isolada) e registrá-lo em metadado legível por máquina. Porque: documento sem dono é o que apodrece; nenhuma outra medida de frescor funciona sem alguém a quem cobrar.
9. **DEVE** registrar data da última revisão (não da última edição) e quem revisou, e exibi-las ao leitor. Porque: o leitor precisa estimar confiança em segundos; data de edição de correção ortográfica não atesta correção do conteúdo.
10. **DEVE** ter rotina automática de frescor: lembrete ao dono quando a revisão vence, e aviso visível "pode estar desatualizado" no documento vencido. Porque: revisão que depende de lembrança humana não acontece.
11. **DEVE** detectar documentação órfã: sem dono ativo, sem leitura nem edição por período definido, referenciando arquivos, comandos ou símbolos que não existem mais. Porque: órfãos são o ruído dominante e a principal fonte de resposta errada, inclusive para agentes.
12. **DEVE** descartar de forma deliberada: apagar o documento obsoleto, ou, se há links externos, substituí-lo por aviso curto que aponte para a informação atual. Porque: o histórico fica no controle de versão; manter o documento morto só engana o leitor.
13. **DEVE** documentar o que tem interesse por longo prazo, para muitas pessoas, ou é crítico e difícil de recriar. Porque: o padrão é não documentar; cada documento é um passivo de manutenção que precisa se justificar.
14. **DEVE** manter um documento de entrada por repositório com: propósito, público, como construir, rodar e testar, mapa do código, como contribuir e onde está o restante da documentação (índice). Porque: é o ponto de entrada de toda pessoa nova e de todo agente; sem ele, a descoberta custa muitas vezes mais que a mudança em si.
15. **DEVE** manter o mapa do código curto, citando nomes de módulos e tipos (encontráveis por busca) em vez de links diretos para arquivos, e declarar os invariantes e as fronteiras, inclusive as ausências ("a camada de domínio não depende da camada de apresentação"). Porque: links para arquivos quebram; invariantes explícitos orientam mudanças e são verificáveis (ver [10](./10-conformidade-e-erosao-arquitetural.md)).
16. **DEVERIA** revisar o mapa do código poucas vezes por ano, não a cada mudança, e mantê-lo em nível que não mude a cada mudança. Porque: documento de alto nível e estável não precisa de sincronização contínua.
17. **DEVERIA** gerar diagramas a partir de modelo, código ou telemetria quando representarem estrutura derivável (ver [06](./06-diagramas-complementares-e-diagramas-como-codigo.md)). Porque: diagrama desenhado à mão é a forma mais comum de documento defasado.
18. **DEVERIA** usar anotações ou convenções de nomenclatura no código para extrair documentação (glossário de domínio, catálogo de módulos, lista de decisões vigentes), com vocabulário de anotações próprio da equipe. Porque: o conhecimento fica ao lado do que descreve e o catálogo se atualiza com a compilação; se o glossário não pode ser extraído, é sinal de que o código não expressa o domínio.
19. **DEVERIA** fazer pelo menos três revisões distintas em documentos importantes: técnica (precisão, por especialista), de público (clareza, por alguém de fora do domínio) e de escrita (consistência, estilo). Porque: autor não enxerga o que o leitor não sabe.
20. **DEVERIA** definir o público primário de cada documento (nível de experiência, conhecimento do domínio, propósito) e declarar, no início, para quem o documento não serve. Porque: leitores que sabem o que procuram precisam de consistência; leitores que tropeçam no documento precisam de visão geral e de aviso de que chegaram ao lugar errado.
21. **DEVERIA** separar documentação para consumidores (quem usa) de documentação para mantenedores (quem opera e altera). Porque: necessidades, vocabulário e estabilidade diferem.
22. **DEVERIA** estruturar documentação para consumo por agentes: arquivos pequenos de um só assunto, título descritivo, metadados no início, resumo de uma linha, "quando ler", links relativos explícitos, índice por pasta, e texto autocontido por seção. Porque: agentes recuperam por trechos e têm janela de contexto limitada; trecho que depende de contexto fora dele é mal recuperado e mal interpretado.
23. **DEVERIA** oferecer um arquivo-índice curado na raiz da documentação, em texto puro, com nome, resumo e lista de links com uma linha de descrição cada, e fornecer versões em texto puro das páginas publicadas em formato visual. Porque: reduz ruído de navegação e custo de tokens; o agente segue só os links relevantes.
24. **DEVERIA** escrever instruções para agentes (como rodar testes, convenções, o que não mexer) em arquivo versionado no repositório, tratado como documentação normal (dono, revisão, testes das instruções quando possível). Porque: instruções erradas para agente produzem mudanças erradas em escala.
25. **EVITAR** wiki sem dono, fora do fluxo de revisão e versão. Porque: gera documentos obsoletos e duplicados; a migração para o mesmo fluxo do código, com dono, revisão e rastreio de defeitos, é o remédio comprovado.
26. **EVITAR** documentar o que muda a cada mudança de código (assinaturas, listas de campos, valores de configuração) em texto escrito à mão. Porque: é derivável e vai divergir.
27. **EVITAR** documentação que repete o que o código já diz ("incrementa o contador"). Porque: dobra o custo e só adiciona risco de contradição; documente intenção, restrição e motivo.
28. **EVITAR** anunciar em dobro ou resumir o documento no próprio documento por extenso; EVITAR textos longos de "visão geral" com conteúdo que não leva a nenhuma ação. Porque: leitor técnico escaneia; cada parágrafo precisa merecer a leitura.
29. **DEVE** escrever com clareza técnica: voz ativa com sujeito explícito, verbos precisos no lugar de "ser/ocorrer/acontecer" quando possível, um termo para cada conceito em todo o corpo de documentos (glossário), frases curtas com uma ideia, dados no lugar de adjetivos vagos ("p95 abaixo de 200 ms", não "muito rápido"), listas numeradas para sequências e com marcadores para o restante, títulos descritivos, texto de link que descreve o destino, texto alternativo em imagens. Porque: ambiguidade em texto técnico vira defeito em quem o executa, inclusive agentes que o seguem literalmente.
30. **DEVERIA** nomear o tipo no título do documento por convenção ("Como fazer X", "Referência de Y", "Entendendo Z", "Tutorial: primeiro W"). Porque: o leitor decide em segundos se aquele é o documento certo; a busca fica mais precisa.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O fato é derivável de código, esquema, configuração, contrato ou teste | Gerar o documento no pipeline e publicar; tratar a saída como artefato de build, não como arquivo editado à mão | Escrever à mão, curto, junto ao código |
| O conhecimento é intenção, restrição ou motivo (o "porquê") | Documento de explicação ou registro de decisão, versionado junto ao código | Se é "como fazer", guia de tarefa; se é "o que é", referência |
| O leitor está aprendendo do zero | Tutorial com resultado garantido, testado em CI | Guia de tarefa para quem já tem base |
| O leitor tem um problema concreto | Guia de tarefa, título no formato "como fazer X", sem explicação teórica longa (link para a explicação) | Referência, se ele só precisa consultar um fato |
| O documento mistura passos, explicação e listas de fatos | Dividir em tipos distintos, com links entre eles | Manter junto só se tiver menos de uma tela e um único público |
| Dois documentos dizem coisas diferentes sobre o mesmo fato | Escolher o canônico, corrigir, apagar ou transformar o outro em link | Se não for possível decidir, o dono do assunto decide; sem dono, apagar ambos e reescrever a partir do código |
| Documento passou da data de revisão | Dono revisa e atualiza a data, ou marca como vencido com aviso visível | Se o dono não existe mais ou ninguém lê, descartar |
| Documento não tem leitura nem edição há um período longo (por exemplo, 6 a 12 meses) e não é regulatório | Descartar | Se é obrigação legal ou contratual, mover para arquivo morto marcado e fora da busca padrão |
| Há links externos para um documento descartado | Deixar um aviso curto apontando o substituto | Apagar completamente |
| A documentação é consumida por agentes | Arquivos curtos, metadados, índice, termos fixos, texto autocontido por seção; verificar com perguntas reais | Para humanos apenas: pode ser mais discursivo, mas ainda curto |
| Repositório novo | Documento de entrada + mapa do código + comandos de construção e teste desde o primeiro commit | Em repositório antigo, começar pelo documento de entrada e o mapa do código |
| O código-fonte tem menos de cerca de 10 mil linhas | Documento de entrada basta | A partir daí, adicionar mapa do código |
| Há técnicos de escrita na organização | Concentrá-los nos documentos que cruzam equipes e fronteiras de API; equipes escrevem o restante | Sem redatores, usar revisão de público por pessoa de fora do domínio |
| É preciso dar visibilidade à documentação de um sistema vivo (dependências entre serviços, uso) | Extrair do sistema em execução (traces, catálogo de serviços) e publicar como visão gerada | Diagrama desenhado à mão só se estável e com dono e data |
| A mudança altera comportamento visível | Bloquear o merge sem a atualização do documento afetado (verificação na revisão ou em CI) | Registrar dívida de documentação com dono e prazo, só em exceção |

> Nota (posição minoritária): algumas correntes de desenvolvimento ágil defendem que o código e os testes são a documentação e que documento escrito é desperdício. A posição dominante nas fontes, adotada aqui, é que código claro é o primeiro passo mas não cobre intenção, restrições nem contexto; o que deve ser escrito é pouco e deve ter justificativa.

> Nota (posição minoritária): uma parte da literatura sobre mapa do código recomenda não tentar sincronizá-lo com o código e apenas revisá-lo poucas vezes ao ano, em vez de verificar por automação. A posição aqui é combinar as duas coisas: manter o mapa curto e estável (para que a revisão rara baste) e verificar por automação o que for verificável (referências a módulos e arquivos que existem).

> Nota (posição minoritária): a separação rígida em quatro tipos é discutida na prática; em documentos pequenos pode haver mistura leve (um tutorial com uma frase de explicação com link). O que não deve ser misturado é o propósito dominante.

## Checklist

**Ao planejar**

- [ ] Listei os conhecimentos a documentar e classifiquei cada um como derivável, de intenção ou de procedimento.
- [ ] Para cada derivável, defini a fonte, o gerador e onde a saída é publicada.
- [ ] Defini a estrutura de pastas por tipo (tutorial, guia de tarefa, referência, explicação) e onde ficam registros de decisão e mapa do código.
- [ ] Defini dono (equipe ou papel) por área de documentação e o metadado onde ele é registrado.
- [ ] Defini periodicidade de revisão por tipo (referência gerada: a cada build; explicação: poucas vezes ao ano; guia de tarefa: a cada mudança relevante do procedimento).
- [ ] Defini o critério de documento órfão e o processo de descarte.
- [ ] Defini checagens de CI: links, formato, exemplos executados, metadados obrigatórios, referências a símbolos existentes.
- [ ] Defini o conteúdo do documento de entrada e do mapa do código.
- [ ] Defini o glossário e o guia de estilo adotado.
- [ ] Defini como agentes encontram e leem a documentação (índice, metadados, arquivos pequenos, instruções de agente).

**Ao revisar**

- [ ] A mudança de código afeta algum documento? Ele está atualizado neste mesmo diff?
- [ ] O documento tem um único tipo e um único propósito, com título que o diz?
- [ ] Existe fato escrito à mão que poderia ser derivado? Existe fato duplicado em dois lugares?
- [ ] O documento tem dono, data de última revisão e quem revisou?
- [ ] Os exemplos, comandos e passos rodam em CI?
- [ ] Os links, nomes de módulos e símbolos citados existem?
- [ ] O texto usa voz ativa, termos consistentes, frases curtas e dados em vez de adjetivos?
- [ ] O documento nomeia o público e o que não cobre?
- [ ] O documento de entrada permite a uma pessoa nova rodar, testar e achar o código em minutos?
- [ ] Algum documento deve ser apagado em vez de atualizado?
- [ ] Um agente consegue responder a perguntas típicas só com o índice e dois ou três arquivos?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Wiki sem dono, com páginas duplicadas e contraditórias | Migrar o que vale para o repositório, com dono e revisão; apagar o restante |
| Documento descreve comando ou campo que não existe mais | Gerar a referência; testar comandos em CI; apagar o trecho |
| Diagrama de arquitetura desenhado em ferramenta externa, sem versão, com data antiga | Gerar a partir de modelo ou código, ou versionar junto ao código com dono e data de revisão |
| Um arquivo único com tutorial, referência, explicação e opinião | Dividir por tipo e linkar entre eles |
| Tutorial que exige decisões do leitor ou explica teoria no meio | Tirar escolhas e teoria; linkar a explicação |
| Guia de tarefa que lista todas as opções de configuração | Mover as opções para a referência e linkar |
| Referência com opinião, recomendações ou narrativa | Mover para explicação ou guia de tarefa |
| Documentação "atualizada" só por correção ortográfica; data de edição usada como prova de frescor | Separar data de revisão de conteúdo da data de edição |
| Documento de entrada com só o nome do projeto | Acrescentar propósito, comandos, mapa do código, como contribuir |
| Mapa do código com links para arquivos específicos e detalhes de implementação | Citar nomes de módulos e tipos, manter só fronteiras e invariantes; detalhes vão para documentos de módulo ou para o código |
| Mapa do código com 40 páginas | Reduzir ao nível de país; mover o resto para explicações por módulo |
| Decisão "documentar tudo" com cobertura medida por número de páginas | Medir por perguntas respondidas e por uso; adotar "o padrão é não documentar" |
| Documentação como entrega separada do projeto, escrita no fim | Incluir no diff da mudança; bloquear merge sem ela |
| Comentário que repete o código ("soma a e b") | Remover; comentar o motivo ou a restrição (ver [design-de-codigo](../design-de-codigo/)) |
| Documentos órfãos em busca interna; resultados antigos aparecem primeiro | Marcar vencidos, rebaixar na busca, descartar |
| Agente de IA cita procedimento antigo ou inexistente | Apagar ou marcar o documento vencido; adicionar metadado de validade que o agente lê; indexar só o vigente |
| Agente recupera trecho que depende de "como visto acima" | Tornar cada seção autocontida e com termos completos |
| Texto cheio de "pode ser", "extremamente rápido", "em geral" sem dados | Trocar por números, condições e exceções explícitas |
| Mesmo conceito com três nomes diferentes | Escolher um, registrar no glossário e corrigir o corpo |
| Documento em português com trechos em duas variantes de estilo, títulos em caixa alta inconsistentes | Adotar guia de estilo, validar por linter de texto em CI |
| Documentação só para quem já sabe, sem tutorial nem documento de entrada | Escrever o caminho do iniciante e testá-lo com alguém de fora |
| Redatores técnicos dedicados a uma só equipe que já sabe escrever | Redirecionar para documentos que cruzam equipes |

## Exemplo agnóstico

Estrutura de documentação de um repositório, com metadados, geração e verificações (pseudocódigo e esquema neutro):

```
repositório/
  ENTRADA.md                       # propósito, público, como construir/rodar/testar, mapa, contribuir, índice
  MAPA-DO-CODIGO.md                # módulos grossos, relações, invariantes, fronteiras, preocupações transversais
  INSTRUCOES-AGENTE.md             # comandos de teste, convenções, o que não alterar
  docs/
    INDICE.md                      # tabela: documento | tipo | dono | quando ler
    tutoriais/primeiro-servico.md
    guias/como-adicionar-campo-ao-contrato.md
    explicacoes/por-que-consistencia-eventual-no-pedido.md
    decisoes/0007-escolha-do-formato-de-evento.md
    referencia/                    # GERADA; não editar à mão
      contrato-api.md              # gerada do esquema do contrato
      configuracao.md              # gerada do esquema de configuração
      glossario.md                 # gerado das anotações de domínio no código
  ferramentas/
    gerar-referencia               # roda no build; falha se saída difere do commitado
    verificar-docs                 # roda no CI
```

Metadado no início de cada documento escrito à mão:

```
---
tipo: guia-de-tarefa            # tutorial | guia-de-tarefa | referencia | explicacao | decisao
titulo: "Como adicionar um campo ao contrato"
dono: equipe-pedidos
ultima_revisao: 2026-11-04
revisado_por: equipe-pedidos
valido_ate: 2027-05-04          # vence 6 meses após a revisão
resumo: "Passos para adicionar campo opcional sem quebrar consumidores."
quando_ler: "ao alterar o contrato público de pedidos"
substitui: []                   # preenchido ao descartar
---
```

Verificação em CI, em pseudocódigo:

```
para cada documento em docs/ e raiz:
    exigir metadados: tipo, dono, ultima_revisao, valido_ate, resumo
    se hoje > valido_ate:
        marcar "VENCIDO" e notificar dono; se vencido há mais de 90 dias, abrir tarefa de descarte
    para cada link relativo: exigir que o destino exista
    para cada símbolo ou arquivo citado entre crases: exigir que exista no repositório
    para cada bloco de código marcado "executar": executar em ambiente isolado; falhar se erro
    se tipo == tutorial: executar passos do roteiro em ambiente limpo
    se algum fato de referencia/ difere do gerado a partir da fonte: falhar o build

para cada mudança com alteração em contrato, configuração ou comportamento visível:
    exigir alteração em documento afetado, ou marcação explícita "sem impacto em docs" com justificativa

relatório semanal:
    documentos sem dono, sem leitura nem edição há N meses, com referências quebradas
```

Resposta a "onde está o código que faz X?" a partir do mapa do código (trecho):

```
## Módulos
- dominio-pedido: regras de pedido e preço. Não depende de persistência nem de transporte.
- adaptador-persistencia: implementa o repositório de pedidos. Depende de dominio-pedido.
- adaptador-api: expõe pedidos por HTTP; traduz erros de domínio em respostas.

## Invariantes
- dominio-pedido não importa adaptadores.
- Toda escrita em pedido passa pelo caso de uso CriarPedido ou AlterarPedido.

## Transversais
- Autorização: decidida na borda (adaptador-api); o domínio só recebe identidade.
```

## Referências

**Livros**

- Cyrille Martraire, *Living Documentation: Continuous Knowledge Sharing by Design* — https://www.infoq.com/articles/book-review-living-documentation/ (entrevista com o autor, aberta) e https://hilton.org.uk/blog/martraire-documentation-principles (comentário detalhado sobre os princípios do capítulo introdutório; "o padrão é não documentar") — embasa: quatro propriedades (confiável, baixo esforço, colaborativa, reveladora), conhecimento perto do código como fonte da verdade, documentação gerada por anotações e convenções, glossário e diagramas extraídos do código, critérios do que merece ser documentado. Texto integral do livro não aberto: o conteúdo acima vem da entrevista e do comentário; citado por conhecimento consolidado quanto à estrutura geral.
- Titus Winters, Tom Manshreck, Hyrum Wright (orgs.), *Software Engineering at Google*, cap. 10 "Documentation" — https://abseil.io/resources/swe-book/html/ch10.html — embasa: documentação como código (versionada, com dono, revisada), documento canônico e depreciação de duplicatas, tipos de documento, público (seekers e stumblers), três revisões, datas de frescor e lembretes, descarte de documentos obsoletos, redatores técnicos como recurso escasso.

**Artigos/papers**

- Martin Fowler, "Code as Documentation" — https://martinfowler.com/bliki/CodeAsDocumentation.html — embasa: código como documentação mais precisa, limite de que código não é automaticamente claro e não substitui outros documentos.

**Blogs**

- Aleksey Kladov (matklad), "ARCHITECTURE.md" — https://matklad.github.io/2021/02/06/ARCHITECTURE.md.html — embasa: conteúdo do mapa do código (visão geral, codemap, nomes em vez de links, invariantes por ausência, fronteiras, preocupações transversais), brevidade e revisão poucas vezes ao ano; recomendação do mapa para projetos de 10 mil a 200 mil linhas.
- Peter Hilton, "Martraire's principles of documentation" — https://hilton.org.uk/blog/martraire-documentation-principles — embasa: princípios de seleção do que documentar e o princípio de não documentar o que se recria a baixo custo.

**Sites/guias de referência**

- Diátaxis — https://diataxis.fr — embasa: quatro necessidades do leitor (tutorial, guia de tarefa, referência, explicação) como critério de conteúdo, estilo e arquitetura da documentação (a página aberta só nomeia os quatro; as definições detalhadas da tabela de Conceitos vêm de conhecimento consolidado do mesmo framework, não confirmado por página aberta).
- Write the Docs, "Docs as Code" — https://www.writethedocs.org/guide/docs-as-code/ — embasa: documentação com as mesmas ferramentas do código (controle de versão, texto puro, issues), revisão por pares, testes automatizados e bloqueio de funcionalidade sem documentação.
- Google, Technical Writing One: frases claras — https://developers.google.com/tech-writing/one/clear-sentences — embasa: verbos precisos, evitar sujeitos genéricos, dados no lugar de adjetivos vagos.
- Google Developer Documentation Style Guide, destaques — https://developers.google.com/style/highlights — embasa: voz ativa, segunda pessoa, listas, títulos em caixa de frase, texto de link descritivo, acessibilidade.
- llms.txt, proposta — https://llmstxt.org — embasa: arquivo-índice curado em texto puro para agentes, versões em texto puro das páginas, economia de contexto.
