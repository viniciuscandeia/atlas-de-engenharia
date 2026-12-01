---
assunto: "design-de-codigo"
topico: "06-principios-solid/04-segregacao-de-interfaces"
resumo: "Segregação de interfaces: dimensionar cada interface pelo papel do cliente que a consome, evitando interfaces gordas, poluídas e implementações vazias, e saber quando não segregar."
quando_ler: "ao definir uma interface nova, ao ver implementações com métodos vazios ou \"não suportado\", ao notar que uma mudança num cliente força recompilação ou nova versão de clientes não relacionados, ao projetar contrato de módulo ou de serviço"
relacionados: [design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid/03-substituicao-de-liskov, design-de-codigo/06-principios-solid/05-inversao-de-dependencia, design-de-codigo/06-principios-solid/06-relacao-criticas-e-excessos, design-de-codigo/10-padroes-de-projeto-gof, design-de-codigo/21-design-de-interfaces-de-modulos-e-bibliotecas, design-de-codigo/24-codigo-legado-e-costuras, apis-e-contratos]
---
# Princípio da segregação de interfaces (ISP)

## Conceitos

**Enunciado.** Clientes não devem ser forçados a depender de interfaces que não usam. Quando um cliente depende de uma classe que contém operações que ele não usa, mas que outros clientes usam, ele sofre as mudanças que esses outros clientes impõem à classe. O resultado é um **acoplamento inadvertido** entre clientes que deveriam ser independentes.

**Interface gorda e poluída.** Uma interface é gorda quando não é coesa: suas operações se agrupam em conjuntos, e cada conjunto serve a um conjunto diferente de clientes. Ela fica poluída quando recebe operações que só uma de suas implementações precisa. Exemplo ilustrativo: uma interface de porta (trancar, destrancar, está aberta) é forçada a estender a interface de cliente de temporizador só porque uma porta com alarme precisa de temporização. Toda porta sem temporização passa a ter de implementar o método de aviso de tempo esgotado como operação vazia, e todo cliente de porta passa a depender do módulo do temporizador.

**A força inversa dos clientes.** Costuma-se pensar que a mudança de uma interface afeta seus usuários. Também ocorre o contrário: o cliente força mudança na interface (por exemplo, um cliente precisa de um identificador de pedido de temporização para distinguir avisos). A mudança corrige o cliente legítimo, mas, numa interface compartilhada, afeta todos os outros (ao menos reconstrução e nova entrega). O custo da mudança torna-se imprevisível, e os desenvolvedores passam a escolher o lugar "errado" para evitar uma reconstrução grande.

**Interface por papel (role interface) contra interface-cabeçalho (header interface).** Interface por papel é definida por uma interação específica entre um fornecedor e seus consumidores e contém só as operações que aquele consumidor usa; um fornecedor implementa várias, uma por padrão de interação. Interface-cabeçalho espelha todas as operações públicas do fornecedor em uma única interface, sem olhar para quem as usa. A primeira segue o princípio; a segunda não. A interface por papel exige mais esforço de projeto (é preciso analisar cada colaboração) e deixa à mostra a dependência do fornecedor em relação aos consumidores.

**Dois modos de segregar quando o objeto precisa das duas interfaces.** Os clientes não precisam acessar o objeto pela sua própria interface: (a) *por delegação*: um objeto adaptador implementa a interface do cliente e delega ao objeto (custa uma alocação por uso e uma indireção); (b) *por herança múltipla ou por implementação de várias interfaces*: o mesmo objeto implementa as duas interfaces, e cada cliente o enxerga só pelo papel que usa. A segunda é a preferência quando não há tradução a fazer; a primeira, quando a tradução entre interfaces é necessária ou varia.

**Interface coesa.** A coesão vale para interfaces como para classes: as partes pertencem juntas e seria artificial separá-las. A dependência deve ser da interface inteira e só dela. O princípio é uma ideia de coesão aplicada à fronteira entre fornecedor e cliente ([02-coesao-e-acoplamento](../02-coesao-e-acoplamento.md)).

**Quem dimensiona a interface.** O cliente. Cada interface nasce das necessidades de quem a usa, e deve ser nomeada na linguagem do papel dele. A abstração pertence ao cliente, como em [05-inversao-de-dependencia](./05-inversao-de-dependencia.md).

**Alcance.** O custo concreto varia: em módulos que dependem uns dos outros em tempo de compilação, mudança numa operação não usada força recompilação e nova implantação; em ambientes dinâmicos o efeito é menor, mas não desaparece (versões de pacote, dependências de entrega). O princípio vale também para parâmetros de função (receber só os campos de que a função precisa, em vez de um objeto inteiro), para contratos de serviço entre equipes ([apis-e-contratos](../../apis-e-contratos/)) e para módulos ([21-design-de-interfaces-de-modulos-e-bibliotecas](../21-design-de-interfaces-de-modulos-e-bibliotecas.md)).

## Regras

1. **DEVE** dimensionar cada interface pelo conjunto de operações que um mesmo grupo de clientes usa, e nomeá-la pelo papel desse grupo. Porque: a interface passa a ser o que o cliente precisa, e não tudo o que o fornecedor oferece.
2. **DEVE** levantar, antes de criar ou dividir uma interface, os clientes reais e as operações que cada um usa. Operações usadas por exatamente os mesmos clientes ficam juntas. Porque: é o método que evita dividir por palpite.
3. **DEVE** remover da interface toda operação que alguma implementação só possa cumprir com corpo vazio ou erro "não suportado". Porque: é violação de substituição ([03-substituicao-de-liskov](./03-substituicao-de-liskov.md)) e sintoma de interface poluída.
4. **DEVE** manter a interface de um cliente independente das interfaces de clientes diferentes; não fazer uma interface estender a outra só para uma implementação específica. Porque: o cliente de uma passa a depender, indiretamente, da outra.
5. **DEVERIA** permitir que um mesmo objeto implemente várias interfaces por papel, e usar adaptador por delegação quando for preciso traduzir ou quando as interfaces tiverem formas incompatíveis. Porque: a unidade de implementação (o objeto) e a unidade de dependência (a interface) podem ter fronteiras diferentes.
6. **DEVERIA** aplicar o princípio a parâmetros: passar à função só o que ela usa (campos ou uma interface mínima), não um objeto inteiro com dezenas de operações. Porque: reduz o que muda a função e simplifica o teste.
7. **EVITAR** interface-cabeçalho (cópia de todas as operações públicas de uma classe, uma interface por classe) como forma de "programar para interface". Porque: não reduz o acoplamento a operações não usadas e cria duas estruturas paralelas para manter.
8. **EVITAR** segregar quando todos os clientes usam todas as operações e mudam juntos, ou quando só há um cliente. Porque: interfaces menores sem diferença de papel multiplicam artefatos sem desacoplar nada.
9. **DEVERIA** usar a segregação como técnica de desatar código existente: extrair interfaces por papel como costura para testes e para desmembramento gradual ([24-codigo-legado-e-costuras](../24-codigo-legado-e-costuras.md)). Porque: é onde a classe gorda existe e o custo da mudança é medido.
10. **DEVERIA** tratar interface pública de biblioteca e de serviço com o mesmo cuidado, pois a operação desnecessária exposta vira dependência de terceiros que não se consegue remover ([21-design-de-interfaces-de-modulos-e-bibliotecas](../21-design-de-interfaces-de-modulos-e-bibliotecas.md)). Porque: remover operação exposta exige mudança incompatível.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Uma interface tem grupos de operações usados por clientes distintos | Separar em interfaces por papel; o fornecedor implementa as várias | Manter única |
| Uma implementação precisa deixar operação vazia ou lançar "não suportado" | Tirar a operação do contrato comum e criar interface própria para ela | Implementar a operação de verdade |
| O mesmo objeto atende dois clientes com formas incompatíveis ou precisa tradução | Adaptador por delegação | Implementar as duas interfaces no mesmo objeto |
| Só existe um cliente e ele usa tudo | Não segregar; uma interface (ou nenhuma, usar a classe) | Segregar quando surgir o segundo cliente com uso diferente |
| Classe gorda legada com muitos clientes | Extrair uma interface por papel e migrar cliente a cliente | Congelar a classe e proteger com testes de caracterização |
| Função recebe um objeto grande e usa dois campos | Passar os campos (ou uma interface de dois métodos) | Passar o objeto se a função é núcleo daquele tipo |
| Contrato de serviço entre equipes com operações que só um consumidor usa | Operação específica do consumidor em contrato separado | Manter única se todos consomem tudo |

> Nota (posição minoritária): North considera o princípio mais um padrão do que um princípio (nasceu do desmembramento de um objeto de tarefa em interfaces por papel em um caso específico, com benefícios e custos em seu contexto) e propõe começar já com classes pequenas orientadas a papéis; mantém o desmembramento como estratégia razoável para desatar código legado, junto com testes de caracterização. Henney e outros o leem como coesão de interfaces. A réplica dominante reafirma que "interface" é o conceito, não a palavra-chave, e que o princípio vale em qualquer linguagem.

## Checklist

**Ao planejar**

- [ ] Os clientes da interface estão nomeados e as operações de cada um listadas?
- [ ] A interface é nomeada pelo papel do cliente?
- [ ] O objeto que a implementa precisa realmente de todas as operações?
- [ ] Existe um segundo cliente, ou a segregação é só por simetria?

**Ao revisar**

- [ ] Alguma implementação deixa operação vazia ou lança "não suportado"?
- [ ] Uma mudança pedida por um cliente obriga a recompilar, reimplantar ou revalidar clientes que não usam a operação?
- [ ] Cada classe tem uma interface espelho de todas as operações públicas e uma só implementação?
- [ ] As funções recebem objetos inteiros apenas para ler um ou dois campos?
- [ ] Os testes precisam criar dublês com dezenas de operações vazias?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Interface "Serviço" com 30 operações usadas por 5 clientes diferentes | Uma interface por papel de cliente |
| Implementações com métodos vazios ou "não suportado" | Retirar do contrato comum; interface específica |
| Uma interface estendida só para atender uma implementação | Interfaces independentes; a implementação específica implementa as duas |
| Interface espelho de toda classe, com um único implementador | Remover; depender da classe ou criar interface por papel quando houver segundo cliente |
| Mudança numa operação usada por um cliente força nova versão de todos | Segregar; cada cliente depende só da sua interface |
| Dublê de teste com dezenas de operações vazias | Interface por papel do cliente sob teste |
| Interface minúscula por método, sem papel nomeado | Reagrupar pelas operações usadas em conjunto |
| Parâmetro de função é objeto-deus usado em dois campos | Receber só os campos usados |

## Exemplo agnóstico

Interface poluída:

```
interface Porta
    trancar()
    destrancar()
    estaAberta()
    aoEsgotarTempo(idPedido)       // só PortaComAlarme precisa disto

class PortaSimples implements Porta
    aoEsgotarTempo(id)  { }        // vazio: poluição; todo cliente de Porta depende de tempo
```

Segregada por papel:

```
interface Porta                    // clientes: quem manipula portas
    trancar(); destrancar(); estaAberta()

interface ClienteDeTemporizador    // cliente: o temporizador
    aoEsgotarTempo(idPedido)

class PortaSimples implements Porta
class PortaComAlarme implements Porta, ClienteDeTemporizador
    aoEsgotarTempo(id) { ... }
```

Quando a tradução é necessária ou varia, adaptador por delegação:

```
class AdaptadorDePortaParaTemporizador implements ClienteDeTemporizador
    construtor(porta: PortaComAlarme)
    aoEsgotarTempo(id) { porta.alarmarPorTempo(id) }
```

Dimensionamento a partir dos consumidores:

```
consumidor        operações que usa
Painel            estaAberta
Segurança         trancar, destrancar, estaAberta
Temporizador      aoEsgotarTempo
=> interfaces: LeitorDeEstado {estaAberta}; Controle {trancar, destrancar, estaAberta}; ClienteDeTemporizador
```

## Referências

**Livros**

- Robert C. Martin, *Agile Software Development: Principles, Patterns, and Practices*, cap. 12 — (não aberto: citado por conhecimento consolidado; a mesma exposição está no artigo de 1996 abaixo, aberto, e o enunciado é citado na página enciclopédica aberta) — embasa: enunciado, interface poluída, interface por papel.
- Robert C. Martin, *Clean Architecture*, cap. 10 — (não aberto: citado por conhecimento consolidado; confirmado pelo blog de 2020 abaixo) — embasa: motivo concreto de dependência em tempo de compilação.

**Artigos/papers**

- Robert C. Martin, "The Interface Segregation Principle" (C++ Report, 1996) — https://courses.cs.duke.edu/compsci307d/current/readings/isp.pdf — embasa: enunciado, interfaces gordas e não coesas, poluição, força inversa dos clientes, separação por delegação e por herança múltipla, ligação com a substituição.
- Kevlin Henney, "SOLID Deconstruction" (slides, ACCU 2012) — http://accu.org/conf-docs/PDFs_2012/Kevlin_SOLID_Deconstruction.pdf — embasa: "a dependência deve ser da interface inteira e só dela" e a coesão de interfaces.

**Blogs**

- Martin Fowler, "Role Interface" — https://martinfowler.com/bliki/RoleInterface.html — embasa: interface por papel contra interface-cabeçalho e a relação com o princípio.
- Robert C. Martin, "SOLID Relevance" (The Clean Code Blog, 2020) — https://blog.cleancoder.com/uncle-bob/2020/10/18/Solid-Relevance.html — embasa: custo de dependência em tempo de compilação, efeito menor, mas não nulo, em ambientes dinâmicos.
- Dan North, "CUPID — the back story" — https://dannorth.net/blog/cupid-the-back-story/ — embasa: crítica de que o princípio é um padrão e a alternativa de classes pequenas por papel.
- Entropy Wins, "Why every single argument of Dan North is wrong" — https://www.entropywins.wtf/blog/2017/02/17/why-every-single-argument-of-dan-north-is-wrong/ — embasa: "interface" como conceito e não palavra-chave; aplicação a linguagens dinâmicas.

**Sites/guias de referência**

- Wikipédia, "Interface segregation principle" — https://en.wikipedia.org/wiki/Interface_segregation_principle — embasa: enunciado, origem (classe de tarefas grande e a solução por interfaces por cliente com inversão de dependência), relação com coesão e com interfaces por papel.
