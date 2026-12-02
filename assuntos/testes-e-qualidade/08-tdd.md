---
assunto: testes-e-qualidade
topico: 08-tdd
resumo: "Ciclo vermelho-verde-refatorar, passos pequenos, estratégias para chegar ao verde, TDD de dentro para fora e de fora para dentro, efeito sobre o design, limites e evidência empírica."
quando_ler: "ao decidir se e como conduzir uma funcionalidade ou correção com testes escritos primeiro, ao revisar um fluxo de TDD que gera testes frágeis ou design excessivamente indireto, ou ao justificar o uso de teste depois"
relacionados: [testes-e-qualidade/01-fundamentos-de-testes-e-qualidade, testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu, testes-e-qualidade/05-anatomia-de-testes-e-test-smells, testes-e-qualidade/06-testabilidade, testes-e-qualidade/07-dubles-de-teste, testes-e-qualidade/11-testes-ponta-a-ponta-e-de-aceitacao, testes-e-qualidade/12-testes-de-aprovacao-snapshot-e-caracterizacao, design-de-codigo, planejamento-e-requisitos]
---
# TDD: desenvolvimento guiado por testes

## Conceitos

**Definição.** TDD é uma técnica de programação em que nenhum código de produção é escrito sem que antes exista um teste automatizado que falhe por causa da ausência desse código. Duas regras a resumem: escrever código novo só após um teste falhar, e eliminar duplicação. O resultado direto é código autotestável (cada comportamento tem um teste que quebra se o comportamento quebrar). O efeito indireto, discutido adiante, é pressão sobre o design.

**Ciclo vermelho-verde-refatorar.**

- **Vermelho:** escrever um teste pequeno para o próximo comportamento, executá-lo e vê-lo falhar pelo motivo esperado.
- **Verde:** alterar o código de produção o mínimo necessário para o teste (e todos os anteriores) passar, mesmo que o código fique feio.
- **Refatorar:** com a barra verde, melhorar a estrutura do código novo e do antigo sem mudar comportamento, removendo a duplicação criada no verde.

**Forma canônica (cinco passos).** (1) Escrever a lista de testes: cenários de comportamento a cobrir, inclusive o que não pode quebrar. (2) Transformar exatamente um item em teste concreto, executável e automatizado. (3) Fazer esse teste e todos os anteriores passarem, anotando na lista o que for descoberto. (4) Opcionalmente refatorar. (5) Repetir até a lista esvaziar. Esse é o núcleo; fluxos que divergem dele e funcionam são legítimos, mas devem ser chamados de outra coisa ou justificados.

**Dois tipos de decisão de design.** Decisão de *interface* (como o comportamento é invocado) acontece principalmente ao escrever o teste. Decisão de *implementação* (como o sistema realiza o comportamento) acontece principalmente na refatoração. Misturar as duas no mesmo passo é a fonte da maioria dos ciclos confusos.

**Dois chapéus.** Fazer passar e fazer bem-feito são atividades distintas. Primeiro fazer funcionar, depois melhorar a estrutura, nunca ao mesmo tempo.

**Estratégias para chegar ao verde** (da mais direta à mais conservadora):

- **Implementação óbvia:** se você sabe o que digitar e consegue fazê-lo rápido, digite a implementação real.
- **Falsificar:** retornar uma constante que satisfaz o teste e, em passos seguintes, trocar constantes por variáveis até emergir a lógica real. A constante é um marcador da lógica que falta.
- **Triangular:** adicionar um segundo exemplo, mais específico, que torna a constante insustentável e força a generalização. Só se generaliza com dois ou mais exemplos. Reservar para quando não se sabe qual é a abstração correta.

**Tamanho do passo como marcha.** Implementação óbvia é a marcha alta; ao receber vermelho inesperado, reduzir a marcha (falsificar), depois triangular e, se ainda travar, parar e repensar. Referência prática de um dos criadores: não ficar no vermelho por mais de cerca de um minuto; se passar disso, o passo foi grande demais e deve ser desfeito e subdividido.

**Lista de testes.** Instrumento de análise de comportamento e de critério de término. Contém comportamentos, não decisões de implementação. É viva: cresce durante o trabalho. Ordenar os itens é habilidade; boa ordem leva rápido aos pontos decisivos do design, má ordem gera retrabalho.

**Duas direções de TDD.**

- **De dentro para fora (clássico, centrado no estado):** começa pelas unidades do domínio e sobe. Usa objetos reais sempre que possível, dublês só para o que é inconveniente, e verifica estado. O design da fronteira externa emerge por último.
- **De fora para dentro (centrado em colaboração):** começa por um teste na fronteira externa do sistema e deixa as expectativas sobre colaboradores definirem o próximo componente a construir. Dublês de colaboradores com comportamento relevante; verificação por interação. Detalhes de dublês em [Dublês de teste](./07-dubles-de-teste.md).

**Ciclo duplo (de fora para dentro com aceitação).** Laço externo: um teste de aceitação do comportamento de ponta a ponta falha e permanece vermelho enquanto a funcionalidade não existe. Laço interno: ciclos de vermelho-verde-refatorar de unidade constroem as peças até o teste de aceitação passar. Antes do primeiro teste de aceitação, constrói-se o **esqueleto andante**: a menor fatia de funcionalidade real que pode ser construída, implantada e testada de ponta a ponta de forma automática. Ver [Testes ponta a ponta e de aceitação](./11-testes-ponta-a-ponta-e-de-aceitacao.md).

**TDD como técnica de design e seus limites.** Escrever o teste antes obriga a pensar no uso (interface) antes da implementação e produz código testável por construção (ver [Testabilidade](./06-testabilidade.md)). Mas TDD não dita o design: a pressão evolutiva é fraca e o resultado depende das decisões individuais. O limite é o *dano de design induzido por teste*: quando o desejo de isolar cada unidade de qualquer dependência lenta ou real leva a camadas extras de indireção, injeção em excesso e colaboradores artificiais criados só para permitir o teste, o design fica mais caro de mudar. A causa dominante apontada é o isolamento forçado, não o TDD em si.

**Unidade de isolamento.** Na leitura moderna do TDD, o que se isola é o *teste* (um teste não afeta outro), e a unidade testada é um *comportamento* acessível pela superfície pública (um caso de uso, uma porta), não uma classe ou método. Testar por classe acopla o teste à estrutura interna e quebra a cada refatoração.

**Quando testar depois é razoável.** Exploração e protótipos descartáveis (spike) cujo objetivo é aprender, não produzir código final; saída de interface visual cujo valor está em ver; código declarativo sem lógica; código legado sem testes, onde primeiro se cobre o comportamento atual com testes de caracterização ([Testes de aprovação, snapshot e caracterização](./12-testes-de-aprovacao-snapshot-e-caracterizacao.md)) e só depois se altera. Teste-depois ainda exige que o código autotestável exista antes de se considerar o trabalho pronto.

**Evidência empírica (síntese).**

- Estudos de caso industriais (três equipes de um fornecedor e uma de outro) reportaram densidade de defeitos pré-lançamento entre 40% e 90% menor que projetos comparáveis sem TDD, com aumento subjetivo de 15% a 35% no tempo inicial de desenvolvimento. Limites: comparação post hoc, quatro equipes, tempo relatado por gerentes, adoção voluntária.
- Família de 12 experimentos controlados: sem vantagem de TDD sobre desenvolver iterativamente com teste depois; novatos tiveram qualidade levemente superior com teste depois; a tarefa explicava a maior parte da variação; profissionais pioraram mais que estudantes sob TDD.
- Estudo de dissecação do processo (39 profissionais, 82 observações): o que se associou a qualidade e produtividade foi a *granularidade* (passos pequenos) e a *uniformidade* (ritmo constante), não a *sequência* teste-antes. Muito esforço de refatoração associou-se negativamente, provavelmente por refatoração misturada ao verde.
- Conclusão defensável: a evidência é mista e dependente de contexto. O benefício parece vir de passos curtos e feedback frequente; teste-primeiro é um jeito, não o único, de obtê-los.

## Regras

1. **DEVE** ter um teste vermelho observado antes de escrever código de produção do comportamento. Porque: sem ver o teste falhar, não se sabe se ele consegue detectar a ausência do comportamento.
2. **DEVE** executar o teste após cada passo e conferir o motivo da falha no vermelho. Porque: falha por erro de montagem do teste dá falsa confiança no verde seguinte.
3. **DEVE** trabalhar com um teste concreto por vez, mantendo o restante como itens da lista. Porque: converter a lista inteira em testes de uma vez causa retrabalho quando a primeira decisão invalida as demais e desmotiva por ausência de verde.
4. **DEVE** manter a lista de testes por escrito, com comportamentos e não detalhes de implementação, e atualizá-la ao descobrir casos. Porque: define o critério de término e evita perder ideias sem abandonar o teste atual.
5. **DEVE** refatorar com todos os testes verdes e sem mudar comportamento. Porque: refatoração sem rede de segurança ou misturada a novo comportamento deixa de ser refatoração.
6. **DEVE** separar "fazer passar" de "fazer bem-feito" (dois chapéus). Porque: cada atividade tem critério de sucesso diferente e a mistura aumenta o tempo no vermelho.
7. **DEVE** desfazer e reduzir o passo quando o vermelho durar além de poucos minutos. Porque: vermelho longo indica passo grande demais e perda de feedback.
8. **DEVE** escrever asserções reais, com valores esperados derivados de raciocínio independente. Porque: colar o resultado calculado pelo código como esperado ou remover asserção para passar anula a dupla verificação que dá valor ao TDD.
9. **DEVERIA** escolher a estratégia para o verde pela confiança: implementação óbvia quando sabe, falsificar quando não sabe, triangular quando a abstração é incerta. Porque: ajusta o passo ao risco.
10. **DEVERIA** testar comportamento pela superfície pública, nomeando testes pelo cenário e não pelo método. Porque: testes acoplados à estrutura interna quebram em refatoração legítima.
11. **DEVERIA** gatilhar um novo teste por novo comportamento ou requisito, não por nova classe ou método. Porque: classes e métodos surgem na refatoração e já estão cobertos pelo teste do comportamento.
12. **DEVERIA** deixar a refatoração parar quando o ciclo atual está limpo. Porque: continuar a arrumar é fuga do próximo teste difícil e abstração precoce.
13. **DEVERIA** apagar testes que não acrescentam cobertura única nem comunicam comportamento. Porque: cobertura duplicada é acoplamento que custa manutenção.
14. **DEVERIA** começar funcionalidade com camada de aceitação e esqueleto andante quando o sistema tem várias camadas ou integrações. Porque: expõe cedo o risco de construção, implantação e integração.
15. **EVITAR** adicionar testes unitários para cada colaborador novo extraído na refatoração. Porque: acopla a suíte à estrutura interna e impede refatorações futuras.
16. **EVITAR** tornar elementos internos públicos apenas para testá-los. Porque: alarga a API e destrói o encapsulamento que os testes deveriam proteger.
17. **EVITAR** generalizar com um único exemplo. Porque: duplicação é sinal para olhar, não ordem para abstrair; sem dois casos a abstração é palpite.
18. **EVITAR** dublê de tudo que não é a unidade; isolar o que é lento, não determinístico ou de terceiros. Porque: isolamento total produz design indireto e testes que passam com expectativas erradas.
19. **EVITAR** dogma de "sempre" ou "nunca" para TDD. Porque: o valor depende do tipo de trabalho; ver Decisões.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Sabe a implementação e leva segundos para escrevê-la | Implementação óbvia | Falsificar com constante e generalizar |
| Falsificar não revela a abstração | Triangular com um segundo exemplo | Voltar à implementação óbvia quando a forma ficar clara |
| Vermelho inesperado ou passo longo | Reduzir a marcha, desfazer, escolher teste menor | Se persistir, parar e reordenar a lista |
| Domínio rico em regras, funções puras, algoritmos, cálculos | TDD de dentro para fora com estado | Considerar teste de propriedade ([ver tópico](./15-testes-de-propriedade.md)) |
| Funcionalidade atravessa camadas e a fronteira externa é incerta | De fora para dentro com ciclo duplo e esqueleto andante | De dentro para fora, construindo o domínio e ligando à borda no fim |
| Colaboradores têm comportamento relevante e ainda não existem | Dublês de papéis (de fora para dentro), verificando interação nas fronteiras | Objetos reais; dublê só para o que é lento ou externo |
| Equipe com refatorações quebrando muitos testes | Testar comportamento pela porta pública, remover dublês internos | Aceitar o custo e manter testes de unidade só em fronteiras estáveis |
| Não se sabe como resolver o problema (exploração) | Spike descartável sem testes; depois reescrever com TDD ou cobrir com testes | Se o spike virar produção, cobrir antes de continuar |
| Código legado sem testes | Testes de caracterização e quebra de dependência, depois TDD para o código novo | Não reescrever sem rede de segurança |
| Saída visual, configuração declarativa, cola sem lógica | Teste depois, de aceitação, ou revisão visual | TDD só se houver lógica de decisão |
| Defeito reportado | Reproduzir com teste vermelho antes de corrigir | Se não reproduzível, instrumentar e investigar antes de escrever teste |
| Suíte lenta torna o ciclo inviável | Escolher o menor escopo que dá feedback em segundos | Manter o ciclo no nível mais baixo e rodar aceitação em segundo plano |
| TDD mandatório imposto sem treino | Treinar, pareamento, medir passos e ritmo | Deixar a equipe adotar voluntariamente e avaliar resultado |

> Nota (posição minoritária): parte dos praticantes experientes concluiu que o TDD estrito de unidade com isolamento produz mais dano de design do que benefício em sistemas web de camada fina e prefere testes de sistema como principal ferramenta, usando teste-primeiro raramente. A posição dominante entre autores do método é que o dano vem de isolamento excessivo e de testes acoplados à estrutura, não do ciclo, e que se corrige testando comportamento pela fronteira. Há ainda a posição de que o TDD é porta de entrada para código autotestável e que o essencial é o código autotestável, não o método de chegar a ele.

> Nota (posição minoritária sobre evidência): os experimentos controlados não mostram vantagem do teste-primeiro sobre teste imediatamente depois em ciclos curtos; os estudos industriais mostram ganhos grandes mas são observacionais e com adoção voluntária. Registrar que o que mais se sustenta é o passo curto e o ritmo uniforme.

## Checklist

**Ao planejar**

- [ ] Lista de testes escrita com comportamentos, incluindo o que não pode quebrar.
- [ ] Direção escolhida (de dentro para fora ou de fora para dentro) e justificada pelo risco.
- [ ] Para funcionalidade em camadas: esqueleto andante e teste de aceitação definidos.
- [ ] Primeiro teste escolhido pelo menor passo que ensina algo relevante do design.
- [ ] Ambiente com ciclo de teste em segundos; escopo do teste rápido definido.
- [ ] Trabalho de exploração marcado como spike descartável, com critério para descartar ou cobrir.

**Ao revisar**

- [ ] Cada comportamento novo tem teste cuja falha foi observada antes do verde.
- [ ] Testes nomeados por cenário; nenhum teste dedicado a método interno.
- [ ] Refatoração do histórico não alterou testes (ou só renomeações), sinal de acoplamento baixo.
- [ ] Nenhuma asserção removida ou alimentada com saída do próprio código.
- [ ] Dublês só em fronteiras (lento, externo, não determinístico) ou em papéis conscientes.
- [ ] Sem elementos tornados públicos só para teste.
- [ ] Sem camadas de indireção que existam apenas para permitir teste.
- [ ] Passos do histórico pequenos e regulares; commits no verde.
- [ ] Testes redundantes (sem cobertura única, sem valor de comunicação) removidos.
- [ ] Lista de testes esvaziada ou itens restantes explicitamente adiados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Etapa de refatoração sistematicamente pulada; código é um agregado de fragmentos | Reservar a refatoração como passo obrigatório do ciclo; tratar duplicação como gatilho |
| Todos os testes da lista escritos de uma vez e todos vermelhos | Um teste por vez; manter o resto como lista |
| Teste sem asserção para elevar cobertura | Remover ou acrescentar asserção que pode falhar; cobertura não é objetivo |
| Valor esperado copiado da saída do código | Calcular o esperado independentemente (à mão, outra fonte) |
| Vermelho durando dezenas de minutos | Reverter ao último verde e escolher teste menor |
| Teste novo escrito durante a refatoração para cada classe extraída | Apagar; manter só testes do comportamento na porta pública |
| Um teste por método da classe | Reorganizar por cenário de comportamento |
| Refatoração simples quebra dezenas de testes | Reduzir uso de dublês internos; testar pela fronteira estável |
| Camadas de serviço, comando e repositório sem justificativa de domínio | Reunificar; isolar só o que é lento ou externo; ver [Testabilidade](./06-testabilidade.md) |
| Dublês de tudo e testes que passam com sistema quebrado na integração | Substituir dublês por objetos reais onde baratos; acrescentar testes de integração e contrato |
| Elementos privados expostos para teste | Testar pelo comportamento público; extrair componente real se a lógica merece teste próprio |
| Suíte de aceitação vermelha por longos períodos, ignorada | Ter um teste de aceitação ativo por funcionalidade em curso; manter o resto verde |
| Cobertura de 100% como meta do ciclo | Medir eficácia ([ver tópico](./17-cobertura-e-metricas-de-eficacia-de-testes.md)), não linhas executadas |
| Dogma de TDD em exploração, interface visual ou código declarativo | Spike descartável ou teste depois; aplicar TDD onde há lógica de decisão |
| Teste só passa em ordem específica ou com estado compartilhado | Isolar testes entre si; ver [Anatomia de testes e test smells](./05-anatomia-de-testes-e-test-smells.md) |
| TDD mandatório sem treino e com cobrança de métrica de linhas | Treino, pareamento, avaliação por defeitos escapados e tempo de ciclo |
| Descrição de requisitos confundida com teste de unidade | Tratar BDD e especificação por exemplos em [Planejamento e requisitos](../planejamento-e-requisitos/) |

## Exemplo agnóstico

Funcionalidade: calcular o preço total de um pedido com desconto por quantidade. O exemplo mostra lista de testes, falsificar, triangular e refatorar; a direção é de dentro para fora.

```
Lista de testes
  [ ] pedido vazio custa 0
  [ ] um item de preço 10 custa 10
  [ ] dois itens de preço 10 custam 20
  [ ] 10 ou mais itens do mesmo produto têm 10% de desconto
  [ ] itens de produtos diferentes não somam quantidade para o desconto
  [ ] quantidade negativa é rejeitada

Ciclo 1  (vermelho)
  teste "pedido vazio custa 0":
    pedido = novoPedido()
    afirmar(pedido.total() == 0)
  executar -> falha: "total" não existe        (motivo esperado)
Ciclo 1  (verde, falsificar)
  total() { retornar 0 }
  executar -> passa; marcar o item da lista

Ciclo 2  (vermelho)
  teste "um item de preço 10 custa 10":
    pedido = novoPedido(); pedido.adicionar("A", preco=10, qtd=1)
    afirmar(pedido.total() == 10)
  executar -> falha: esperado 10, obtido 0
Ciclo 2  (verde, falsificar)
  total() { se linhas vazio retornar 0; senão retornar 10 }
  executar -> passa

Ciclo 3  (triangular)
  teste "dois itens de preço 10 custam 20": adicionar("A",10,2) -> total 20
  executar -> falha: esperado 20, obtido 10
  total() { retornar soma(linha.preco * linha.qtd para cada linha) }
  executar -> passa  (a constante deu lugar à lógica com dois exemplos)

Ciclo 4  (vermelho)
  teste "10 itens do mesmo produto têm 10% de desconto":
    adicionar("A", 10, 10) -> afirmar(total == 90)
  executar -> falha: esperado 90, obtido 100
Ciclo 4  (verde, implementação óbvia)
  total() {
    soma = 0
    para cada linha: bruto = preco*qtd
                     soma += (linha.qtd >= 10) ? bruto*0.9 : bruto
    retornar soma
  }
  executar -> passa

Refatorar (tudo verde, sem mudar comportamento)
  extrair "descontoPorQuantidade(linha)" como função interna
  nomear o limite 10 e a taxa 0.1 como constantes
  NÃO criar teste novo para a função extraída: o comportamento já é
  coberto pelo teste do ciclo 4 via pedido.total()

Descoberta durante o ciclo 4
  adicionar à lista: "arredondamento do total em 2 casas"  -> não interromper o ciclo atual
```

Variante de fora para dentro com ciclo duplo, para uma funcionalidade que atravessa camadas:

```
Esqueleto andante
  build + implantação automatizados; um teste ponta a ponta
  "requisição de pedido vazio retorna total 0" passa com implementação mínima
Laço externo (aceitação, permanece vermelho até o fim)
  teste de aceitação: "cliente envia pedido com 10 itens e vê total com desconto"
Laço interno (unidade, ciclos curtos)
  a camada de entrada precisa de um calculador de preço (papel ainda inexistente)
  teste da entrada usa dublê do papel "calculador"        -> descobre a interface
  implementar a entrada, ficar verde
  teste do calculador real, por estado, como no exemplo acima
  ligar os dois; o teste de aceitação passa
Verificar
  existe teste de integração entre a entrada e o calculador reais?  (sem ele, o dublê pode mentir)
```

## Referências

**Livros**

- Kent Beck, *Test-Driven Development: By Example* (Addison-Wesley, 2002), capítulos de igualdade e dos padrões de barra verde — https://informit.com/articles/article.aspx?p=30641 — embasa: falsificar e triangular ("só generalize com dois ou mais exemplos"), implementação óbvia, lista de pendências durante o ciclo. As regras de duas linhas e a marcha de passos são confirmadas em https://stanislaw.github.io/2016-01-25-notes-on-test-driven-development-by-example-by-kent-beck.html (notas de leitura detalhadas, aberto).
- Steve Freeman e Nat Pryce, *Growing Object-Oriented Software, Guided by Tests*, capítulos 4 e 10 — (não aberto: citado por conhecimento consolidado; texto do livro retornou acesso negado) — embasa: ciclo duplo de aceitação e unidade, esqueleto andante. Confirmado por outra fonte aberta sobre a abordagem de fora para dentro: https://martinfowler.com/articles/mocksArentStubs.html
- Michael Feathers, *Working Effectively with Legacy Code*, capítulo 1 (trecho de amostra) — https://www.informit.com/articles/article.aspx?p=359417 — embasa: dilema de alterar código sem testes e a necessidade de cobrir antes de alterar (só o início do capítulo foi acessível; algoritmo de mudança e caracterização citados por conhecimento consolidado).
- David Farley, *Modern Software Engineering* — (não aberto: citado por conhecimento consolidado) capítulos sobre modularidade e separação de preocupações — embasa: TDD como desenho guiado por testabilidade; ideia confirmada por Fowler e Cooper abaixo.

**Artigos/papers**

- Nachiappan Nagappan, E. Michael Maximilien, Thirumalesh Bhat, Laurie Williams, "Realizing quality improvement through test driven development: results and experiences of four industrial teams", *Empirical Software Engineering* 13(3), 2008 — resenha https://neverworkintheory.org/2012/01/25/realizing-quality-improvement-through-test-driven-development.html e https://www.microsoft.com/en-us/research/exploding-software-engineering-myths/ — embasa: 40% a 90% menos defeitos (a pesquisa da empresa fala em 60% a 90%), 15% a 35% mais tempo, limites de adoção voluntária e amostra de quatro equipes.
- Davide Fucci et al., "A Dissection of the Test-Driven Development Process: Does It Really Matter to Test-First or to Test-Last?" — https://arxiv.org/abs/1611.05994v1 — embasa: granularidade e uniformidade associadas a qualidade e produtividade; sequência sem efeito importante.
- Adrian Santos et al., "A Family of Experiments on Test-Driven Development" — https://arxiv.org/abs/2011.11942 — embasa: ausência de vantagem de TDD sobre teste depois em ciclos curtos, peso da tarefa, piora de profissionais.

**Blogs**

- Kent Beck, "Canon TDD" — https://newsletter.kentbeck.com/p/canon-tdd — embasa: cinco passos, lista de testes, interface versus implementação, erros comuns (asserções removidas, lista inteira convertida, dois chapéus, refatoração excessiva, abstração precoce).
- Martin Fowler, "Test Driven Development" — https://martinfowler.com/bliki/TestDrivenDevelopment.html — embasa: ciclo vermelho-verde-refatorar, pular a refatoração como falha mais comum, ausência de dados empíricos no verbete.
- Martin Fowler, Kent Beck, David Heinemeier Hansson, "Is TDD Dead?" — https://martinfowler.com/articles/is-tdd-dead/ — embasa: dano de design induzido por teste, isolamento como causa, cobertura delta, contexto de uso.
- David Heinemeier Hansson, "TDD is dead. Long live testing." — https://dhh.dk/2014/tdd-is-dead-long-live-testing.html — embasa: posição minoritária sobre testes de sistema e dano de design.
- Martin Fowler, "Mocks Aren't Stubs" — https://martinfowler.com/articles/mocksArentStubs.html — embasa: clássico versus centrado em colaboração, de dentro para fora e de fora para dentro, tradeoffs de acoplamento.
- Notas da palestra de Ian Cooper, "TDD, Where Did It All Go Wrong" — https://keyvanakbary.github.io/learning-notes/talks/tdd-where-did-it-all-go-wrong — embasa: unidade de comportamento, teste pela porta pública, sem testes novos na refatoração, marchas (notas de terceiros sobre a palestra, não a palestra).

**Sites/guias de referência**

- martinfowler.com/bliki e o boletim de Kent Beck (newsletter.kentbeck.com) — as páginas acima fazem parte desses sites.
