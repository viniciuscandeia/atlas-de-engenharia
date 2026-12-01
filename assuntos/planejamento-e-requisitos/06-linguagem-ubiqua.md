---
assunto: planejamento-e-requisitos
topico: linguagem-ubiqua
resumo: Vocabulário único e preciso, compartilhado por especialistas de domínio e time técnico, usado na fala, na documentação, no código e nos testes dentro de um contexto, com glossário vivo e tratamento de sinônimos, homônimos e idioma.
quando_ler: ao iniciar a conversa com especialistas de domínio, ao nomear conceitos no código ou em testes, ao notar que negócio e time técnico usam palavras diferentes para a mesma coisa (ou a mesma palavra para coisas diferentes), ao decidir em que idioma nomear o domínio
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/08-bounded-contexts, planejamento-e-requisitos/09-context-mapping, planejamento-e-requisitos/10-event-storming, planejamento-e-requisitos/11-domain-storytelling-e-modelagem-colaborativa, planejamento-e-requisitos/14-criterios-de-aceite-e-bdd, design-de-codigo/, decisoes-e-documentacao/]
---
# Linguagem ubíqua

## Conceitos

**Definição.** Linguagem ubíqua é o vocabulário preciso, derivado do modelo do domínio, que especialistas de negócio e desenvolvedores usam entre si, em todas as formas de comunicação do time: conversa, diagramas, documentos, código e testes. O termo é de Eric Evans (DDD). "Ubíqua" significa presente em todo lugar onde o time se comunica, sem dialeto separado para cada papel.

**Problema que resolve.** Sem linguagem comum surgem dialetos: o negócio usa seu jargão, o time técnico usa termos de projeto, e o código usa um terceiro vocabulário. Cada fronteira entre dialetos exige tradução, e tradução perde informação. Os defeitos de entendimento nascem aí: a regra que o especialista descreveu não é a regra que o código executa, e ninguém percebe porque as duas partes usam palavras parecidas com significados diferentes. Um padrão recorrente é o "telefone sem fio" entre entrevista, requisito, desenho e código: quanto mais etapas com nomes próprios, mais termos de domínio se perdem antes de chegar ao software.

**Linguagem e modelo são a mesma coisa.** A linguagem é a expressão verbal do modelo de domínio. Mudar uma palavra do vocabulário é mudar o modelo; mudar o modelo exige mudar as palavras, os nomes no código e os testes. Por isso a linguagem funciona como teste do modelo: se uma frase natural do especialista fica desajeitada ou impossível de dizer com os termos do modelo, o modelo está errado ou incompleto. Software tolera mal ambiguidade, então a linguagem precisa ser mais precisa que a fala de negócio cotidiana.

**Propriedades exigidas do vocabulário.**

- Reflete o modelo mental dos especialistas sobre o funcionamento do negócio, não a conveniência técnica.
- Clara e consistente: um termo, um significado, dentro do contexto.
- Livre de suposições implícitas e de detalhes irrelevantes.
- Sem jargão técnico de infraestrutura nos nomes de conceitos de negócio, e sem generalização excessiva ("item", "entidade", "registro") que apague o significado para o negócio.

**Escopo: uma linguagem por contexto delimitado.** A linguagem é consistente dentro de um contexto, não na empresa inteira. O mesmo termo pode ter significados legítimos diferentes em contextos diferentes (homônimo), e unificar o modelo de uma organização grande é inviável ou antieconômico. A mudança de significado de uma palavra é um dos sinais mais confiáveis de que existe uma fronteira de modelo. Como delimitar contextos está em [./08-bounded-contexts.md](./08-bounded-contexts.md); como traduzir entre linguagens de contextos vizinhos está em [./09-context-mapping.md](./09-context-mapping.md).

**Meios de captura.**

- Fala e código são os registros duráveis. Documentos envelhecem e podem ser descartados quando custam mais que valem.
- Glossário: lista de termos com definição curta, sinônimos rejeitados e motivo da rejeição. É apoio para consulta e onboarding, não a fonte da verdade; a fonte é o uso real no código e na conversa.
- Esboços informais do domínio, com nomes de coisas e ações rotulados.
- Cenários descritos em voz alta com os elementos do modelo; viram casos de uso, testes e exemplos executáveis (ver [./14-criterios-de-aceite-e-bdd.md](./14-criterios-de-aceite-e-bdd.md)).

**Descoberta.** Os termos vêm de ouvir como especialistas falam do negócio e de oficinas colaborativas que forçam a explicitação de eventos e vocabulário ([./10-event-storming.md](./10-event-storming.md), [./11-domain-storytelling-e-modelagem-colaborativa.md](./11-domain-storytelling-e-modelagem-colaborativa.md)). Também vêm de documentos, formulários e regulamentos do negócio, mas esses são insumo, não autoridade: o consenso entre especialistas e time prevalece sobre o jargão do setor ou a terminologia padrão da indústria, quando divergem.

**Fora de escopo deste tópico.** Modelagem tática (entidades, objetos de valor, agregados) e convenções gerais de nomes no código estão em [../design-de-codigo/](../design-de-codigo/). Este tópico trata do vocabulário de domínio, não de estilo de nomeação.

## Regras

1. **DEVE** definir o escopo da linguagem como um contexto delimitado e tratar a linguagem como válida somente dentro dele. Porque: uma linguagem única para a empresa inteira força significados incompatíveis a coexistir e produz termos vagos.
2. **DEVE** usar o mesmo termo para o mesmo conceito na conversa, nos requisitos, nos diagramas, no código, nos testes e na interface do usuário do contexto. Porque: cada tradução entre dialetos é uma fonte de defeito de entendimento.
3. **DEVE** tratar mudança de termo como mudança de modelo e propagá-la: renomear no código, nos testes, no glossário e nos artefatos de requisito na mesma entrega. Porque: se o vocabulário muda só na fala, o código vira um dialeto morto.
4. **DEVE** nomear conceitos de negócio com o vocabulário dos especialistas, não com termos técnicos ou genéricos inventados pelo time. Porque: renomear "Produto" para "Item" ou "Carrinho" para "ListaDeItens" cria uma camada de tradução permanente entre time e negócio.
5. **DEVE** confirmar o significado de cada termo com o especialista em vez de presumi-lo, perguntando o que acontece antes e depois do conceito, quem mais o usa, quando ele se comporta diferente e como se distingue de conceitos parecidos. Porque: palavras familiares carregam significados distintos entre áreas.
6. **DEVE** resolver cada ambiguidade de forma explícita: escolher um termo canônico por conceito, registrar os sinônimos rejeitados e, para homônimos, atribuir cada significado a um contexto. Porque: ambiguidade deixada em aberto reaparece como defeito tarde, quando o custo de correção é alto.
7. **DEVE** manter termos externos (de sistemas legados, parceiros ou padrões de mercado) fora do vocabulário do domínio, traduzindo-os numa fronteira explícita de integração. Porque: nomes crípticos ou de outro modelo contaminam a linguagem e o modelo.
8. **DEVERIA** manter um glossário curto, versionado junto ao código ou à documentação do contexto, com: termo canônico, definição de uma ou duas frases, sinônimos rejeitados, contexto de validade e exemplo de uso. Porque: serve de consulta para novos membros e registra decisões de vocabulário.
9. **DEVERIA** exercitar a linguagem em voz alta com os especialistas, descrevendo cenários com os termos do modelo e anotando as frases que soam artificiais. Porque: a fala é o teste mais barato de adequação do modelo e é onde as melhores formulações aparecem.
10. **DEVERIA** escrever testes, nomes de casos de teste e mensagens de erro de negócio na linguagem do domínio, de modo que um especialista consiga ler o teste e reconhecer a regra. Porque: o teste é a documentação executável da linguagem e acusa deriva.
11. **DEVERIA** envolver pelo menos um representante de cada disciplina (negócio, desenho, engenharia, qualidade) nas conversas de descoberta de termos, e negociar nomes em conjunto, sem que um papel dite a linguagem. Porque: termos que todos entendem sem ambiguidade só emergem quando todos participam.
12. **DEVERIA** definir, no início, a política de idioma (ver Decisões) e registrá-la como decisão de arquitetura. Porque: sem política, o código mistura idiomas ao acaso.
13. **DEVERIA** usar artefatos visíveis para ambos os lados (telas, protótipos, mensagens) como teste da linguagem: rótulo diferente do termo do negócio é defeito. Porque: negócio e engenharia leem os mesmos artefatos, e descompasso de rótulo expõe vocabulário divergente.
14. **EVITAR** criar um glossário extenso, separado do código e sem dono. Porque: documentação estática envelhece rápido e passa a contradizer o código, tornando-se fonte de confusão.
15. **EVITAR** traduzir termos para "facilitar" a compreensão do time técnico antes de o time dominar o vocabulário original. Porque: a simplificação precoce é a origem da camada de tradução permanente.
16. **EVITAR** vocabulário técnico (nomes de padrões, de mecanismos de armazenamento ou de infraestrutura) nos nomes de conceitos de negócio. Porque: especialistas não reconhecem esses termos e deixam de validar o modelo.
17. **EVITAR** impor uma linguagem global por decreto (um dicionário corporativo obrigatório para todos os contextos). Porque: apaga diferenças legítimas de significado e é ignorado na prática.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Mesmo termo com significados diferentes em áreas distintas (homônimo) | Confirmar com especialistas de cada área; se o comportamento e as regras diferem, tratar como dois conceitos em dois contextos e nomear com precisão em cada um; registrar a relação no mapa de contextos | Se o significado é o mesmo e só a descrição varia, consolidar em uma definição única |
| Nomes diferentes para o mesmo conceito dentro de um contexto (sinônimo) | Escolher um termo canônico com os especialistas, registrar os demais como rejeitados no glossário e renomear no código | Se os nomes distinguem nuances reais, são conceitos diferentes: nomear cada um |
| Um termo novo aparece no código sem origem no negócio | Levar ao especialista: ou é um conceito de domínio ainda não nomeado (incluir na linguagem) ou é detalhe técnico (isolar fora do vocabulário do domínio) | Se o especialista rejeita, remover ou renomear no código |
| Uma frase natural do especialista não pode ser dita com os termos do modelo | Tratar como defeito de modelo: experimentar formulações alternativas, escolher a que cabe na fala e refatorar o código | Se a frase é jargão operacional sem relevância para o software, não incorporar |
| Domínio em português (ou outro idioma não inglês) e equipe técnica usa inglês no código | Padrão dominante: termos de negócio no idioma dos especialistas; vocabulário técnico (construções da linguagem de programação, bibliotecas, padrões) em inglês; documentar a política | Se há restrição concreta (ferramentas sem suporte a acentos, equipe internacional sem domínio do idioma do negócio), usar tudo em inglês com glossário bilíngue mantido por quem altera o código |
| Domínio compartilhado entre contextos com idiomas ou vocabulários diferentes | Cada contexto mantém seu vocabulário; traduzir nas fronteiras de integração | Se não há fronteira de integração nítida, rever o recorte dos contextos |
| Time novo ou aumentado, onboarding frequente | Manter glossário curto e revisado em cada ciclo, com exemplos | Se o time é estável e pequeno, priorizar fala e código e descartar documento que ninguém consulta |
| Termo vem de sistema legado ou de parceiro | Traduzir para o termo do domínio numa camada de tradução na fronteira | Se o termo externo já é o termo do negócio, adotá-lo |
| A linguagem muda por novo entendimento | Refatorar nomes no código, testes e glossário na mesma entrega; comunicar ao time | Se a mudança é só do especialista A e o B discorda, voltar à conversa antes de mudar |

> Nota (posição minoritária): parte dos praticantes defende nomear tudo em inglês (inclusive o domínio) e manter um glossário de tradução para o idioma do negócio. A vantagem é uma única língua no código e boa compatibilidade com bibliotecas e ferramentas; o custo é que o glossário pode se desalinhar do código e que especialistas pouco fluentes passam a validar termos artificiais. A posição dominante nas fontes consultadas é manter os termos de negócio no idioma dos especialistas e o vocabulário técnico em inglês. A base para a política de idioma consiste em uma única fonte aberta com recomendação explícita (as demais confirmam apenas que a tradução precoce degrada a linguagem); trate a escolha como decisão de equipe e registre-a.

> Nota (posição minoritária): há quem trate o glossário como secundário e sustente que apenas a fala e o código importam como registro da linguagem; documentos devem ser descartados quando difíceis de manter. A posição dominante é manter o glossário, mas pequeno e subordinado ao código.

## Checklist

**Ao planejar**

- [ ] O contexto cuja linguagem será construída está identificado ([./08-bounded-contexts.md](./08-bounded-contexts.md))?
- [ ] Os especialistas de domínio que validam os termos estão nomeados e disponíveis?
- [ ] Há um representante de cada disciplina nas sessões de descoberta?
- [ ] A técnica de descoberta está escolhida (conversa, oficina de eventos, narrativa de domínio)?
- [ ] A política de idioma (domínio e código) está decidida e registrada?
- [ ] Existe local e dono para o glossário (junto ao código, versionado)?
- [ ] Os termos externos (legado, parceiros) estão listados com seus equivalentes no domínio?
- [ ] Há plano para renomear no código e nos testes quando o vocabulário mudar?

**Ao revisar**

- [ ] Os nomes de conceitos de negócio no código, nos testes, nas telas e nas mensagens coincidem com os termos do glossário?
- [ ] Um especialista consegue ler os nomes dos testes e reconhecer as regras?
- [ ] Cada termo tem um só significado no contexto, e há registro dos sinônimos rejeitados?
- [ ] Os homônimos entre áreas foram atribuídos a contextos distintos?
- [ ] Termos de legado ou de parceiro estão confinados à camada de tradução?
- [ ] O glossário reflete a última mudança de modelo?
- [ ] Nomes genéricos ou técnicos (item, objeto, dado, manager, helper) foram substituídos por termos do negócio onde há conceito de domínio?
- [ ] Os requisitos e as histórias usam os mesmos termos do código?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Time técnico e negócio descrevem o mesmo conceito com palavras diferentes; reuniões gastam tempo "traduzindo" | Escolher termo canônico com os especialistas, adotar no código e registrar no glossário |
| Classe, tabela ou função com nome técnico genérico onde existe termo de negócio ("Item", "Registro", "Processador") | Renomear para o termo do domínio; se não existe termo, perguntar ao especialista |
| O código usa um nome, a interface outro e a documentação um terceiro | Alinhar os três ao termo canônico na mesma entrega |
| Conversa de negócio exige tabela de equivalência para o desenvolvedor entender | Eliminar a camada de tradução: trazer o vocabulário do negócio para o código |
| Uma mesma palavra aparece com significados diferentes dentro do mesmo contexto, causando discussões circulares | Separar em dois termos ou dois contextos; resolver com os especialistas |
| Termos de legado ou de parceiro aparecem na lógica de domínio | Isolar numa camada de tradução; usar termos do domínio internamente |
| Especialistas deixaram de revisar protótipos ou testes porque "não entendem" | Reescrever nomes em linguagem do negócio; envolver os especialistas nos exemplos |
| Frases importantes do especialista nunca chegam ao código nem a texto escrito | Capturar a formulação, validar com o especialista e incorporar ao modelo e aos testes |
| Código com soluções de contorno para exprimir o que o negócio diz de modo simples | Tratar como defeito de modelo; experimentar formulações alternativas e refatorar |
| Reexplicação repetida do mesmo termo a cada novo membro ou a cada reunião | Registrar no glossário e revisar o glossário junto com o código |
| Glossário extenso, sem dono e desatualizado, contradiz o código | Reduzir ao essencial, versionar junto ao código e dar dono; descartar o que ninguém consulta |
| Mistura aleatória de idiomas nos nomes (termos de negócio ora em um idioma, ora em outro) | Aplicar a política de idioma registrada e refatorar gradualmente |
| Dicionário corporativo único imposto a todas as áreas | Substituir por uma linguagem por contexto e traduções explícitas nas fronteiras |
| Mudança de vocabulário só na conversa, sem refatoração | Renomear código, testes e glossário e comunicar o time |
| Equipe renomeia conceitos "para ficar mais técnico" ou "mais genérico" | Reverter ao termo do negócio; manter a precisão |

## Exemplo agnóstico

Cenário: sistema de gestão de contratos de aluguel de equipamentos. Os especialistas dizem "locação", "locatário", "devolução" e "reserva". O time técnico, sem conversa prévia, tinha nomeado as estruturas como `Pedido`, `Cliente`, `Retorno` e `Bloqueio`.

**Glossário do contexto "Locação"** (formato mínimo)

```
termo canônico : Locação
definição      : acordo pelo qual um locatário usa um equipamento por um período e valor combinados
rejeitados     : Pedido, Aluguel (motivo: "Pedido" é do contexto de Compras; "Aluguel" é usado só na fala informal)
exemplo        : "A locação é encerrada quando o equipamento é devolvido e conferido."

termo canônico : Reserva
definição      : compromisso de manter o equipamento disponível a um locatário numa data futura, sem posse ainda
rejeitados     : Bloqueio (motivo: Bloqueio, no contexto de Cobrança, significa restrição de crédito)
exemplo        : "Uma reserva vira locação no momento da retirada."

homônimo       : Cliente
  em Locação   : locatário, quem assina e usa o equipamento
  em Cobrança  : pagador, quem recebe a fatura (pode não ser o locatário)
  ação         : dois termos, dois contextos; relação registrada no mapa de contextos
```

**Código e teste na linguagem do domínio** (pseudocódigo)

```
// antes: nomes técnicos, regra opaca
function processar(pedido, cliente):
    if pedido.status == 3 and cliente.flag_b == false:
        pedido.status = 4

// depois: linguagem do especialista
function encerrarLocacao(locacao, conferencia):
    require locacao.estaEmAndamento()
    require conferencia.equipamentoDevolvido()
    locacao.encerrar(conferencia)

test "locação em andamento é encerrada quando o equipamento devolvido é conferido":
    dado   locacao = locacaoEmAndamento(locatario, equipamento)
    quando encerrarLocacao(locacao, conferenciaComEquipamentoDevolvido())
    então  locacao.estaEncerrada() é verdadeiro

test "locação já encerrada não pode ser encerrada de novo":
    dado   locacao = locacaoEncerrada()
    quando encerrarLocacao(locacao, qualquerConferencia())
    então  erro "locação já encerrada"
```

**Política de idioma registrada** (decisão de arquitetura, uma linha por regra):

```
- Termos de negócio: português, sem acento no identificador, com o termo acentuado no glossário.
- Construções, padrões e infraestrutura: inglês.
- Termos do legado: traduzidos na camada de integração; nunca na lógica de domínio.
- Mudança de termo: renomear código, testes e glossário na mesma entrega.
```

## Referências

**Livros**

- Vaughn Vernon, *Implementing Domain-Driven Design*, capítulo 1 (capítulo de amostra da editora, seção "How To Do DDD") — https://www.informit.com/articles/article.aspx?p=1944876&seqNum=3 — embasa: construção da linguagem por consenso entre especialistas e desenvolvedores, glossário com alternativas rejeitadas, fala e código como registro durável, cenários mapeados a casos de uso, testes na linguagem, uma linguagem por contexto delimitado.
- Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software*, capítulo 2 "Communication and the Use of Language" (não aberto: citado por conhecimento consolidado) — embasa: origem do conceito e do princípio de que mudança de linguagem é mudança de modelo; confirmado pelo texto aberto do Domain-Driven Design Reference (Artigos) e por Fowler (Blogs).
- Vlad Khononov, *Learning Domain-Driven Design*, capítulo 2 "Discovering Domain Knowledge" (não aberto: citado por conhecimento consolidado; páginas da editora retornaram acesso negado) — embasa: linguagem clara, consistente, livre de ambiguidade e de suposições implícitas, que reflete o modelo mental dos especialistas, usada em conversa, documentação, código e testes; confirmado, quanto à clareza e ao uso por todo o time, pelas fontes abertas de Fowler e do blog da Tanzu.

**Artigos/papers**

- Eric Evans, *Domain-Driven Design Reference: Definitions and Pattern Summaries* (2015), seção "Ubiquitous Language" e "Continuous Integration" (lido com extração de texto do PDF) — https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf — embasa: dialetos separados e tradução como perda de conhecimento; objeções de especialistas e atenção dos desenvolvedores à ambiguidade; experimentar expressões alternativas e refatorar; mudança de linguagem é mudança de modelo; uso da mesma linguagem em diagramas, escrita e fala; fragmentação do modelo em times maiores.

**Blogs**

- Martin Fowler, "Ubiquitous Language" (bliki) — https://martinfowler.com/bliki/UbiquitousLanguage.html — embasa: definição, linguagem fundada no modelo, fala como teste do modelo, responsabilidade compartilhada, evolução com o entendimento.
- Martin Fowler, "Bounded Context" (bliki) — https://martinfowler.com/bliki/BoundedContext.html — embasa: polissemia, impraticabilidade de um modelo único em organização grande, uma linguagem por contexto, mudança de linguagem como sinal de fronteira.
- VMware Tanzu, "The Importance of Ubiquitous Language" — https://blogs.vmware.com/tanzu/blog-the-importance-of-ubiquitous-language/ — embasa: telefone sem fio entre etapas, custo da camada de tradução, negociação coletiva de termos, uso de desenhos como teste de linguagem, glossário.
- Codeminer42, "DDD Studies: Between Fishermen and Developers" — https://blog.codeminer42.com/ddd-studies-between-fishermen-and-developers/ — embasa: perguntas para confirmar significado, sinônimos entre papéis, glossário vivo, nomes de código derivados do modelo, isolamento de termos de legado.

**Sites/guias de referência**

- DDD Crew, *Bounded Context Canvas* — https://github.com/ddd-crew/bounded-context-canvas — embasa: seção de linguagem ubíqua como lista dos termos centrais do contexto com seus significados.
- Noti.st, "When the Ubiquitous Language Isn't English" (slides) — https://noti.st/punkstarman/WLhpbe/slides — embasa: opções de idioma (tudo em inglês, termos de negócio no idioma nativo com código em inglês, camada de glossário de tradução), regra prática dominante e a opção minoritária.
