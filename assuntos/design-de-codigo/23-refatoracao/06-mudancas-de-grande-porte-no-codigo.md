---
assunto: "design-de-codigo"
topico: "23-refatoracao/06-mudancas-de-grande-porte-no-codigo"
resumo: "Como conduzir uma mudança estrutural grande dentro de uma base de código sem interromper as entregas: mudança paralela (expandir, migrar, contrair), abstração de ramificação, método Mikado, refatoração de longo prazo e os critérios para escolher entre elas."
quando_ler: "ao trocar uma biblioteca ou camada usada em muitos pontos, ao mudar assinatura ou contrato interno com muitos chamadores, ao planejar uma reestruturação que não cabe em um dia, ou ao descobrir no meio do caminho que a mudança planejada quebra dezenas de pontos"
relacionados: [design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/10-padroes-de-projeto-gof, design-de-codigo/20-modularizacao-em-pacotes, design-de-codigo/21-design-de-interfaces-de-modulos-e-bibliotecas, design-de-codigo/23-refatoracao/01-definicao-e-passos-seguros, design-de-codigo/23-refatoracao/04-catalogo-condicionais-interfaces-e-heranca, design-de-codigo/23-refatoracao/07-refatorar-ou-reescrever-e-descontrole, design-de-codigo/24-codigo-legado-e-costuras, entrega-continua, integracao-e-legado, arquitetura-e-estilos, banco-de-dados]
---
# Mudanças de grande porte dentro da base de código

Este arquivo trata do **ponto de vista do código**: como manter o sistema compilando, testado e entregável durante uma mudança que alcança muitos pontos. Ficam fora e têm tópico próprio: migração de esquema de banco com versões coexistindo ([banco-de-dados: migrations](../../banco-de-dados/15-migrations-de-schema.md)); chaves de funcionalidade, desenvolvimento em tronco único e implantações graduais ([entrega-continua](../../entrega-continua/)); estrangulamento e migração de sistemas legados ([integracao-e-legado](../../integracao-e-legado/)); decomposição de um monolito em serviços ([arquitetura-e-estilos](../../arquitetura-e-estilos/)); negociação de débito técnico ([decisoes-e-documentacao](../../decisoes-e-documentacao/)).

## Conceitos

**O problema.** Uma refatoração grande (trocar a biblioteca de persistência, mudar a assinatura de uma função chamada em quinhentos lugares, dividir um módulo central) não cabe em um passo pequeno. Se feita numa ramificação longa, acumula conflitos de integração e entrega nada até o fim. A solução é a mesma da refatoração comum: passos pequenos que deixam o sistema verde, agora organizados em torno de um **ponto de coexistência** em que o antigo e o novo funcionam lado a lado até a migração terminar.

### Mudança paralela (expandir, migrar, contrair)

Também chamada *expand and contract*. Serve para mudanças incompatíveis em uma interface (função, método, tipo, contrato interno).

1. **Expandir:** acrescente a nova versão ao lado da antiga; clientes existentes continuam funcionando, código novo já pode usar a nova.
2. **Migrar:** mova os clientes da antiga para a nova, de forma incremental, com testes a cada passo. Para clientes externos à base, é a fase mais longa.
3. **Contrair:** quando ninguém mais usa a antiga, remova-a.

Usos: mudar assinatura ou semântica de função (mecânica com migração de [04](./04-catalogo-condicionais-interfaces-e-heranca.md)), evoluir interface publicada, refatorações longas em que partes diferentes da base migram em momentos diferentes. Cuidados: durante a migração o fornecedor sustenta duas versões; é preciso sinalizar qual é a antiga (marca de obsolescência, documentação, comentário com prazo); **a fase de contração é obrigatória**: sem ela a base fica pior do que antes, com duas formas de fazer a mesma coisa. Para um número muito grande de clientes, a abstração de ramificação costuma servir melhor.

### Abstração de ramificação

*Branch by abstraction*: uma técnica para trocar um fornecedor (módulo, biblioteca, estrutura) usado por muitos clientes, sem interromper as entregas e sem ramificação longa de controle de versão.

1. **Localizar a dependência** a substituir: o que muitas partes do sistema usam.
2. **Criar uma camada de abstração** que captura como esse conjunto de clientes interage com o fornecedor atual, e rotear uma parte dos clientes por ela.
3. **Migrar todos os clientes** para a abstração, acrescentando testes sobre o fornecedor por meio dela.
4. **Construir o novo fornecedor** atrás da mesma abstração, implementando o necessário para um grupo de clientes por vez, e então comutar esse grupo. Chaves de funcionalidade podem ativar o novo fornecedor em ambientes de teste para comparar com o antigo.
5. **Remover o fornecedor antigo** quando todos os clientes usarem o novo; apagar a abstração se não for mais necessária.

Cuidados: às vezes não dá para trocar só alguns clientes e é preciso trocar todos de uma vez (dividir o fornecedor em subcomponentes e migrar um a um reduz o risco); cada estado intermediário deve compilar, rodar e poder ser entregue; há custo temporário de manter duas implementações atrás da mesma abstração; e a abstração pode ser descartada ao fim, o que é parte do plano.

### Método Mikado

Para mudanças que não se consegue planejar de antemão (código mal compreendido, dependências ocultas, sem testes suficientes). Quatro ideias: **objetivo**, **experimento**, **visualização** e **desfazer**.

1. **Defina o objetivo** (o estado futuro desejado) e escreva-o: é o ponto de partida e a medida de sucesso.
2. **Experimente:** tente a mudança diretamente (mesmo sabendo que vai quebrar) e observe o que falha. Cada falha revela um pré-requisito.
3. **Visualize:** registre objetivo e pré-requisitos em um grafo (o objetivo na raiz, pré-requisitos como nós, setas de dependência). O grafo mostra o próximo passo.
4. **Desfaça:** reverta o experimento para o último estado funcional, de modo que o código fique sempre verde.
5. **Repita** para cada pré-requisito, começando pelas folhas (pré-requisitos sem pré-requisitos próprios): cada folha concluída é integrada e entregue; repita até o objetivo poder ser feito sem quebrar nada.

Princípios: parar a qualquer momento (cada passo integrado mantém a aplicação funcionando); passos curtos e integrados várias vezes ao dia, na mesma linha de integração das funcionalidades; progresso medido por erros reais, não por palpite; limpezas não relacionadas (formatação, nomes por gosto) ficam fora do grafo. O hábito mais difícil é desfazer um experimento "quase funcionando": ele é aprendizado, não desperdício. O método exige verificar que o código está funcionando antes de cada experimento.

### Refatoração de longo prazo

Mudança estrutural grande demais para uma entrega, mas cuja direção é compartilhada: cada pessoa, ao passar pela área, dá um passo na direção combinada, usando as técnicas acima como esqueleto. Funciona quando há objetivo escrito, ponto de coexistência definido e visibilidade do progresso (grafo, lista de módulos migrados).

### Evoluir uma arquitetura

Reestruturar a arquitetura por refatoração contínua (em vez de reescrever) funciona melhor com **uma só equipe** cuidando da aplicação e da estrutura comum, a estrutura comum conduzida pelas necessidades reais da aplicação, e refatoração contínua para manter as camadas separadas. Separar uma "equipe de infraestrutura comum" das equipes de aplicação cria o risco de construir código errado ou de ser contornada, o que devolve a arquitetura antiga.

### Refatoração em direção a padrões

Chegar a um padrão de projeto por refatoração (da solução simples ao padrão, quando a necessidade aparece) é o caso particular de refatoração com destino conhecido; padrões são "onde se quer chegar" e refatorações são "o caminho". O detalhamento está em [10/09](../10-padroes-de-projeto-gof/09-refatoracao-para-padroes-e-uso-excessivo.md). Regra de bolso: o motivo da refatoração para um padrão costuma ser reduzir duplicação, simplificar ou comunicar a intenção, e não a intenção documentada do padrão; se o padrão não paga o custo, refatora-se para longe dele.

## Regras

1. **DEVE** manter o sistema compilando, testado e entregável a cada etapa de uma mudança grande. Porque: é o que distingue refatoração de reescrita demorada e permite parar ou reverter a qualquer momento.
2. **DEVE** criar o ponto de coexistência (interface nova ao lado da antiga, ou abstração diante do fornecedor) antes de migrar os clientes. Porque: sem coexistência, a mudança é tudo-ou-nada.
3. **DEVE** concluir a fase de contração: remover a versão antiga, e a abstração quando for temporária. Porque: duas formas de fazer a mesma coisa são pior que a situação inicial.
4. **DEVE** integrar cada etapa concluída na linha principal em vez de acumular em ramificação longa. Porque: ramificação longa acumula conflitos e esconde o progresso.
5. **DEVERIA** escolher mudança paralela quando muda uma interface com clientes diversos, abstração de ramificação quando troca um fornecedor usado em muitos pontos, e Mikado quando as dependências são desconhecidas. Porque: cada técnica ataca um tipo de incerteza diferente.
6. **DEVERIA** descobrir pré-requisitos por experimento e desfazer, em vez de planejar tudo de antemão. Porque: em código mal compreendido o plano em papel está errado; o erro de compilação e de teste é a medida real.
7. **DEVERIA** marcar a versão antiga como obsoleta, com prazo e responsável pela remoção. Porque: sem isso, a contração não acontece.
8. **EVITAR** ramificações de controle de versão que duram semanas para uma refatoração. Porque: o custo de integração cresce com a distância da linha principal.
9. **EVITAR** misturar, durante a migração, limpezas não relacionadas e mudanças de comportamento. Porque: a mudança deixa de ser reversível por etapa e o diagnóstico se perde ([05](./05-ferramentas-e-separacao-no-historico.md)).
10. **EVITAR** separar quem constrói a estrutura comum de quem a usa. Porque: a estrutura deriva das necessidades reais ou é contornada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Muda uma interface (assinatura, contrato interno) com vários chamadores | Mudança paralela: expandir, migrar, contrair | Se poucos chamadores todos sob controle: mudar de uma vez |
| Troca um fornecedor (biblioteca, camada) usado em muitos pontos | Abstração de ramificação | Se é um ponto só: troque direto |
| Não se sabe o que a mudança quebra (código mal compreendido, poucos testes) | Mikado: experimentar, anotar, desfazer, folhas primeiro | Planejar a sequência e executar |
| Há centenas de clientes e é impraticável migrar um por vez | Abstração de ramificação com fornecedor subdividido, um grupo por vez | Mudança paralela com cronograma de migração |
| A mudança não cabe em uma entrega | Refatoração de longo prazo com objetivo e grafo de progresso | Faça numa entrega |
| A versão antiga ainda tem consumidor fora da base | Manter obsoleta até acordo de migração; considerar versionamento da interface ([21](../21-design-de-interfaces-de-modulos-e-bibliotecas.md)) | Contraia assim que o último cliente migrar |
| A mudança envolve esquema de dados persistido | Ver [banco-de-dados: migrations](../../banco-de-dados/15-migrations-de-schema.md) | Esta técnica basta |
| A mudança é troca de arquitetura do sistema inteiro | Ver [integracao-e-legado](../../integracao-e-legado/) e [arquitetura-e-estilos](../../arquitetura-e-estilos/) | Refatoração dentro da base |

> Nota (posição minoritária): a mudança paralela é descrita como adequada mesmo quando se controlam todos os usos, para evitar propagar quebra pela base; outros preferem mudar tudo de uma vez quando há poucos chamadores e a ferramenta faz a troca segura. Quanto ao Mikado, há quem o veja como pesado para mudanças pequenas; a posição dominante é usá-lo quando a incerteza sobre pré-requisitos é alta. Há ainda quem aceite uma ramificação de vida curta (poucos dias) para refatoração; a posição dominante é integrar várias vezes ao dia.

## Checklist

**Ao planejar**

- [ ] O objetivo da mudança está escrito em termos de estrutura final (o que não existirá mais).
- [ ] A técnica foi escolhida pelo tipo de incerteza (interface, fornecedor, dependências desconhecidas).
- [ ] O ponto de coexistência está definido, com dono e plano de remoção.
- [ ] Cada etapa termina com sistema compilando, testado e entregável.
- [ ] Há forma de acompanhar o progresso (lista de clientes migrados, grafo).

**Ao revisar**

- [ ] A etapa não mistura limpeza não relacionada nem mudança de comportamento.
- [ ] A versão antiga está marcada como obsoleta, com prazo.
- [ ] Os testes cobrem o fornecedor atrás da abstração.
- [ ] A etapa foi integrada na linha principal, não acumulada em ramificação.
- [ ] A contração (remoção da antiga e, se temporária, da abstração) está no plano ou concluída.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Duas implementações coexistindo há meses, sem prazo de remoção | Fechar a contração: migrar o resto e remover |
| Abstração criada diante do fornecedor que permanece sem uso depois da troca | Removê-la se a flexibilidade não for necessária |
| Ramificação de refatoração com semanas sem integrar | Fatiar em etapas integráveis, adotar mudança paralela ou abstração |
| Experimento de mudança "quase funcionando" mantido e consertado dia após dia | Desfazer, registrar pré-requisitos, atacar as folhas |
| Mudança de assinatura aplicada em todos os chamadores de uma vez, quebrando clientes externos | Mecânica com migração (nova convive com antiga) |
| Equipe de estrutura comum isolada que não atende às aplicações | Uma equipe; estrutura derivada da necessidade real |
| Refatoração grande que "corrige de passagem" defeitos e muda regras | Separar: estrutural primeiro, comportamental depois |

## Exemplo agnóstico

Troca de um componente de envio de notificações, usado em muitos módulos, por outro.

```
estado: módulos A, B, C... chamam diretamente o componente antigo

etapa 1  criar abstração `Notificador` que expõe só o que os clientes usam
         primeira implementação: delega ao componente antigo
         testes sobre o antigo através da abstração           -> verde, integrar

etapa 2  migrar clientes para `Notificador`, um módulo por mudança
         cada mudança: troca a chamada, roda testes            -> verde, integrar (repetir)

etapa 3  implementar o novo componente atrás de `Notificador`
         ativar por chave para um módulo; comparar resultados; ampliar
         cada ativação é entregável e reversível               -> verde, integrar

etapa 4  quando todos usam o novo: remover o componente antigo
         decidir se `Notificador` fica (fronteira útil) ou sai (sem outra implementação)

se no meio descobre-se um uso oculto do antigo (por nome, por configuração):
         registrar como pré-requisito, desfazer a tentativa, tratar a folha, retomar (Mikado)
```

## Referências

**Livros**

- Ola Ellnestam, Daniel Brolund, *The Mikado Method* (2014) — excerto de revista especializada https://www.methodsandtools.com/archive/mikado.php — embasa: quatro ideias (objetivo, experimento, visualização, desfazer), grafo, passos, princípios, quando funciona bem e cuidados. O excerto não contém a receita completa; o livro (editora) não foi aberto.
- Joshua Kerievsky, *Refactoring to Patterns*, cap. 2 "Refactoring" (capítulo de amostra), seção "Evolving a New Architecture" — https://ptgmedia.pearsoncmg.com/images/0321213351/samplechapter/kerievsky_ch02.pdf — embasa: evoluir arquitetura por refatoração com uma só equipe, estrutura comum conduzida pela necessidade da aplicação; refatorações grandes feitas em passos pequenos.
- Martin Fowler, *Refactoring* — https://martinfowler.com/books/refactoring.html — embasa: contexto das refatorações grandes que a 2ª edição publica fora do livro (artigos da web), conforme o artigo de mudanças da edição https://martinfowler.com/articles/refactoring-2nd-changes.html (aberto).

**Artigos/papers**

- Tom Mens, Tom Tourwé, "A Survey of Software Refactoring", IEEE Transactions on Software Engineering, 30(2), 2004 — https://www.eecs.yorku.ca/course_archive/2007-08/F/6431/Mens.pdf — embasa: refatorações compostas como sequência de primitivas (exemplo com mais de vinte passos primitivos para introduzir um padrão).

**Blogs**

- Martin Fowler, "Branch By Abstraction" — https://martinfowler.com/bliki/BranchByAbstraction.html — embasa: os cinco passos, quando usar, cuidados (substituir todos os clientes de uma vez, subdividir o fornecedor, cada estado intermediário entregável).
- Martin Fowler, "Parallel Change" — https://martinfowler.com/bliki/ParallelChange.html — embasa: expandir, migrar, contrair; quando usar; cuidados (duas versões, confusão sobre qual é a antiga, contração indispensável; abstração de ramificação para muitos clientes).
- Matthias Noback, "Successful refactoring projects: the Mikado Method" — https://matthiasnoback.nl/2021/02/refactoring-the-mikado-method/ — embasa: tentar o objetivo, falhar, anotar pré-requisitos, reverter, tratar as folhas e integrar; parar a qualquer hora; limpezas não relacionadas fora do plano.

**Sites/guias de referência**

- refactoring.com, catálogo — https://refactoring.com/catalog/ — embasa: Mudar Declaração de Função como refatoração base da mudança paralela de assinatura.
