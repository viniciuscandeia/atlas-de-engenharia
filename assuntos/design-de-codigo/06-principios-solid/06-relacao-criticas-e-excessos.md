---
assunto: design-de-codigo
topico: 06-principios-solid/06-relacao-criticas-e-excessos
resumo: Como os cinco princípios se encadeiam, como se aplicam fora de linguagens orientadas a objetos, quais as principais críticas (e em que contexto procedem) e quais os excessos comuns (interfaces para tudo, classes minúsculas).
quando_ler: ao aplicar mais de um princípio na mesma decisão, ao projetar em linguagem ou estilo não orientado a objetos, ao ouvir "SOLID é ultrapassado" ou "SOLID exige uma interface por classe", ou ao revisar um design com abstrações demais
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/10-padroes-de-projeto-gof, design-de-codigo/22-code-smells, design-de-codigo/26-calibragem-do-design-ao-contexto, arquitetura-e-estilos]
---
# SOLID: relação entre os princípios, aplicação fora de OO, críticas e excessos

## Conceitos

**Resumo de uma linha por princípio.**

| Princípio | Pergunta que o princípio faz | Arquivo |
|---|---|---|
| Responsabilidade única | Este módulo responde a um só ator? | [01](./01-responsabilidade-unica.md) |
| Aberto-fechado | A variação provável cabe sem editar o código testado? | [02](./02-aberto-fechado.md) |
| Substituição de Liskov | Todo subtipo cumpre o contrato que o cliente supõe? | [03](./03-substituicao-de-liskov.md) |
| Segregação de interfaces | Cada cliente depende só do que usa? | [04](./04-segregacao-de-interfaces.md) |
| Inversão de dependência | A política é dona da abstração e o detalhe depende dela? | [05](./05-inversao-de-dependencia.md) |

**Como os princípios se encadeiam.**

- *Aberto-fechado é o objetivo; abstração e polimorfismo são o mecanismo.* O módulo fechado depende de uma abstração fixa e é estendido por novas implementações.
- *Substituição de Liskov garante que o aberto-fechado se sustente.* Se um derivado não cumpre o contrato, o cliente precisa verificar o tipo concreto, e o módulo deixa de estar fechado.
- *Inversão de dependência é a consequência estrutural dos dois.* A estrutura que resulta do aberto-fechado e da substituição aplicados com rigor é a política dependendo de abstrações das quais o detalhe também depende.
- *Segregação de interfaces apura a abstração.* Interface gorda leva a implementações vazias (que violam a substituição) e acopla clientes entre si. A interface por papel é o formato que a inversão de dependência pede: a abstração moldada pelo cliente e pertencente a ele. No caso em que o princípio foi formulado, a solução aplicou a inversão de dependência para criar uma interface por cliente.
- *Responsabilidade única decide as fronteiras.* O ator indica onde os módulos se separam; os demais princípios dizem como as fronteiras se relacionam (abstrações, contratos, direção).

```
SRP    decide onde ficam as fronteiras (por ator)
 |
ISP    dimensiona a interface de cada fronteira (por papel do cliente)
 |
DIP    define de quem é a abstração e a direção da dependência
 |
LSP    garante que qualquer implementação da abstração é substituível
 |
OCP    resultado: extensão por nova implementação, sem editar o cliente
```

**Fora de linguagens orientadas a objetos.** Os princípios descrevem a estrutura do software, não classes. Aplicações:

- *Responsabilidade única*: coesão de módulo, de função e de serviço. Um conjunto de serviços pequenos pode ser tão emaranhado quanto um monólito se cada serviço mistura código que muda por motivos diferentes.
- *Aberto-fechado*: funções de ordem superior (comportamento passado como argumento), tabelas de dados, eventos e tratadores registrados, sistemas de extensão. Composição de funções satisfaz o princípio sem herança ([08-paradigma-funcional-e-imutabilidade](../08-paradigma-funcional-e-imutabilidade/INDICE.md)).
- *Substituição*: vale para todo subtipo, inclusive objetos de tipagem dinâmica com interface implícita, funções passadas no lugar de outras (mesma assinatura e mesmo contrato) e versões de contratos de serviço.
- *Segregação*: parâmetros de função que pedem só o necessário, tipos estruturais mínimos, contratos de serviço por consumidor. O custo de compilação é menor em ambientes dinâmicos, mas o acoplamento de entrega persiste.
- *Inversão*: a abstração pode ser uma função, um protocolo, um conjunto de operações padrão independentes de dispositivo. Em estilo funcional, a política recebe as funções de que precisa (dependência como argumento) e mantém o núcleo puro, com os efeitos na borda.

**Críticas principais, por tema.**

| Crítica | Quem | Em que contexto procede | Resposta dominante |
|---|---|---|---|
| "Responsabilidade" é vaga; quase todo código tem vários motivos para mudar | North | Contra a leitura "uma coisa só" e contra divisão especulativa | A versão por ator é verificável; o princípio não exige prever mudança |
| Princípios criam regras com fronteiras rígidas; melhor propriedades que se aproximam do centro (composável, filosofia Unix: faz uma coisa bem, previsível, idiomático, baseado no domínio: CUPID) | North | Quando aplicados por fiscalização, sem contexto | Os princípios são heurísticas a ponderar; as propriedades não os substituem, complementam |
| Aberto-fechado vem de um tempo em que mudar era caro; hoje o código é maleável | North | Em sistema pequeno, interno, com bom conjunto de testes e dono único | Continua válido em bibliotecas, fronteiras de entrega e núcleo isolado |
| O nome e a redação do aberto-fechado confundem; "variação protegida" é mais claro | Skeet | Quando a discussão fica na palavra | A ideia útil é a mesma; usar a formulação clara |
| Substituição confunde subtipo com subclasse e reforça o "é-um" | North | Equipes que modelam por herança | O princípio sempre tratou de subtipos e contratos; vale para toda implementação |
| Segregação é um padrão, não um princípio | North | Como regra absoluta | Útil como técnica para desatar código legado e para dimensionar interfaces |
| Inversão de dependência leva a interfaces de implementação única, contêineres e configuração enrolada | North | Quando aplicada a toda dependência | A inversão é pela fronteira e pela opção real, não por toda dependência |
| Cinco princípios sobrepõem-se; bastam separação de preocupações e programar para uma interface | Outro artigo crítico (ver Referências) | Para uso diário, em alto nível | Os cinco dão detalhe útil em revisão; nenhum substitui o julgamento |
| "Escreva código simples" resolve | North | Como meta | Sem princípios que guiem, o conselho é incompleto (Martin); os princípios servem à simplicidade |

**Excessos comuns.**

1. *Interface para tudo.* Uma interface por classe, com um único implementador e criada por padrão, só para ligação ou dublê. Não reduz acoplamento a operações não usadas e duplica a manutenção.
2. *Classes minúsculas.* Uma classe por "responsabilidade" imaginada, com a lógica espalhada em dezenas de arquivos que só fazem sentido lidos juntos. Aumenta a carga cognitiva sem proteger nenhum ator.
3. *Extensão especulativa.* Ganchos, parâmetros e estratégias para variações que ninguém tem.
4. *Camadas e fachadas sem fronteira* que só repassam chamadas.
5. *Contêiner e configuração como substituto de design*: a ferramenta é adotada, mas as dependências seguem na direção errada.
6. *Organização só por categoria técnica*: pastas de modelos, visões e controladores, de modo que uma funcionalidade atravessa todas.
7. *Dogma*: aplicar os princípios como lei, com fiscalização, no lugar de heurística a serviço de manter o código simples de mudar.

## Regras

1. **DEVE** tratar os cinco princípios como heurísticas a ponderar contra custo e contexto, não como leis a cumprir em 100%. Porque: o fechamento é estratégico, a divisão é por ator e a inversão é por fronteira; nenhum deles se aplica uniformemente.
2. **DEVE** justificar cada abstração por um motivo concreto: variação real ou provável, fronteira de volatilidade, de propriedade ou de entrega, ou necessidade de teste. Porque: abstração sem motivo é custo de indireção sem benefício ([04-abstracao-duplicacao-e-simplicidade](../04-abstracao-duplicacao-e-simplicidade.md)).
3. **DEVE** aplicar a mesma intenção (coesão por ator, variação protegida, contrato respeitado, dependência mínima, direção para a política) em estilos não orientados a objetos, usando as abstrações disponíveis (funções, módulos, contratos de serviço). Porque: os princípios descrevem estrutura, não classes.
4. **DEVERIA** começar do código mais simples que atende aos requisitos atuais e aplicar os princípios quando houver evidência de mudança divergente (histórico, segundo cliente, segunda variante, fronteira) ou quando a fronteira for cara de mudar depois. Porque: reduz a especulação e mantém o custo de mudar pequeno ([23-refatoracao](../23-refatoracao/INDICE.md), [26-calibragem-do-design-ao-contexto](../26-calibragem-do-design-ao-contexto.md)).
5. **DEVERIA** usar as propriedades de CUPID como segunda checagem (composável, filosofia Unix: faz uma coisa bem, previsível, idiomático, baseado no domínio), em complemento aos princípios. Porque: medem o resultado (quão fácil é mudar) e não só a conformidade.
6. **EVITAR** interface por classe por padrão. Porque: é interface-cabeçalho, sem ganho de desacoplamento ([04-segregacao-de-interfaces](./04-segregacao-de-interfaces.md)).
7. **EVITAR** classes por "uma responsabilidade" medida em métodos. Porque: a unidade é o ator e o motivo de mudança, não o tamanho da classe ([01-responsabilidade-unica](./01-responsabilidade-unica.md)).
8. **EVITAR** usar os princípios como argumento de autoridade em revisão. Porque: a pergunta útil é "que mudança isto torna mais barata e qual custo adiciona?".
9. **DEVERIA** priorizar a substituição e a direção das dependências (itens que causam defeito e acoplamento duradouro) sobre a divisão fina de classes (que é reversível). Porque: custo de errar é desigual.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há dúvida se aplicar um princípio | Perguntar que mudança concreta ele torna mais barata e qual o custo | Adiar até haver evidência; manter simples |
| Duas regras parecem conflitar (dividir por ator × manter junto o que muda junto) | Decidir pela evidência de mudança: atores diferentes dividem; mudança sempre conjunta fica junta | Preferir a forma mais simples de ler |
| Linguagem ou estilo sem classes | Mesma intenção por funções, módulos e contratos | Não forçar hierarquias |
| Time propõe "interface para toda classe" | Interface só por papel de cliente e por fronteira | Depender da classe |
| Design com muitas camadas e poucos casos de uso | Cortar camadas sem fronteira; reavaliar ([26-calibragem-do-design-ao-contexto](../26-calibragem-do-design-ao-contexto.md)) | Manter se cada camada protege uma fronteira real |
| Código legado sem testes e com classe gorda | Primeiro testes de caracterização e costuras ([24-codigo-legado-e-costuras](../24-codigo-legado-e-costuras.md)), depois segregar | Não refatorar sem rede de segurança |
| Revisão de design com "violação de SOLID" apontada | Exigir o custo concreto (mudança difícil, defeito, acoplamento), não o nome do princípio | Aceitar se não há custo observável |

> Nota (posição minoritária): North e outro artigo crítico (ver Referências) propõem substituir ou reduzir os cinco princípios (por propriedades CUPID, ou por separação de preocupações e programar para uma interface). A posição dominante nas fontes de referência é que os princípios continuam úteis como linguagem comum e como detalhe de revisão, desde que ponderados. Martin sustenta que "escreva código simples" é incompleto sem princípios; os críticos sustentam que a fiscalização dos princípios produz mais código do que o problema exige. Os dois lados concordam na meta: código simples de mudar.

## Checklist

**Ao planejar**

- [ ] A decisão de design cita a mudança concreta que facilita, e não o nome do princípio?
- [ ] Cada abstração tem motivo (variação, fronteira, propriedade, teste)?
- [ ] A direção das dependências e o dono de cada abstração estão decididos?
- [ ] Em estilo sem classes, a intenção foi traduzida para funções, módulos e contratos?

**Ao revisar**

- [ ] Há interface por classe sem fronteira que a justifique?
- [ ] Há classes minúsculas cuja lógica só faz sentido lida junto?
- [ ] Há extensão especulativa (parâmetros, ganchos) nunca usada?
- [ ] Os subtipos cumprem os contratos (verificar antes de qualquer outra coisa)?
- [ ] A estrutura de pastas espalha funcionalidades por categoria técnica?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Para cada classe `Foo` existe `IFoo` com um só implementador | Remover; interface por papel e por fronteira |
| Dezenas de classes de dez linhas, uma por "responsabilidade" | Reunir o que muda junto |
| Estratégia, fábrica e registro para uma variação que não existe | Remover; recriar quando a variante aparecer |
| Revisão que reprova código citando a letra do princípio sem custo concreto | Pedir a mudança que fica cara |
| Estilo funcional com classes e interfaces forçadas para "cumprir SOLID" | Funções e módulos; mesma intenção |
| Contêiner e declarações enormes, dependências ainda apontando para detalhes | Corrigir a direção; reduzir a configuração |
| Funcionalidade distribuída em cinco pastas técnicas | Agrupar por funcionalidade |
| Princípios usados como justificativa para reescrever código que funciona e não muda | Deixar quieto; aplicar quando o código mudar |

## Exemplo agnóstico

Mesmo problema (aplicar desconto por tipo de cliente), três níveis de aplicação.

Excesso: abstração e classes para tudo.

```
interface IRegraDeDesconto { calcular(c) }
interface IFabricaDeRegras { criar(tipo) }
class RegraClienteComum implements IRegraDeDesconto ...
class RegraClienteVip implements IRegraDeDesconto ...
class FabricaDeRegras implements IFabricaDeRegras ...
class ServicoDeDescontoImpl implements IServicoDeDesconto ...
// dois tipos de cliente, que não mudam; sete artefatos
```

Simples, adequado a dois tipos estáveis:

```
funcao desconto(cliente, total)
    se cliente.ehVip: retornar total * 0.10
    retornar 0
```

Aplicação quando a variação real aparece (os tipos crescem e pertencem a outra equipe): a regra vira um parâmetro de função, sem hierarquia.

```
funcao fecharPedido(pedido, regraDeDesconto)   // regra: Pedido -> Valor
    total = soma(pedido.itens)
    retornar total - regraDeDesconto(pedido)

regras = { "comum": pedido -> 0, "vip": pedido -> total(pedido) * 0.10 }
fecharPedido(pedido, regras[pedido.cliente.tipo])   // escolha no ponto de composição
```

## Referências

**Livros**

- Robert C. Martin, *Agile Software Development: Principles, Patterns, and Practices*, caps. 8 a 12 — (não aberto: citado por conhecimento consolidado; a exposição dos cinco princípios e de suas relações está nos artigos de 1996 abertos, listados nos arquivos anteriores) — embasa: ordem e relação entre os princípios.
- Robert C. Martin, *Clean Architecture*, caps. 7 a 11 — (não aberto: citado por conhecimento consolidado; resumo do cap. 7 em https://rob-richardson.gitbook.io/software-engineering/clean-architecture/part-3-design-principles/7-single-responsibility-principle, aberto, resumo por capítulo de terceiros) — embasa: extensão do princípio da responsabilidade única aos níveis de componente e de arquitetura.

**Artigos/papers**

- Robert C. Martin, "The Dependency Inversion Principle" (C++ Report, 1996) — https://courses.cs.duke.edu/compsci307d/current/readings/dip.pdf — embasa: o princípio como consequência estrutural do aberto-fechado e da substituição; inversão sem classes.
- Robert C. Martin, "The Interface Segregation Principle" (C++ Report, 1996) — https://courses.cs.duke.edu/compsci307d/current/readings/isp.pdf — embasa: ligação entre segregação, inversão e substituição.
- Robert C. Martin, "The Liskov Substitution Principle" (C++ Report, 1996) — https://www.labri.fr/perso/clement/enseignements/ao/LSP.pdf — embasa: a violação da substituição como violação do aberto-fechado.
- Kevlin Henney, "SOLID Deconstruction" (slides, ACCU 2012) — http://accu.org/conf-docs/PDFs_2012/Kevlin_SOLID_Deconstruction.pdf — embasa: leitura crítica de cada princípio (coesão, contrato, interface coesa).
- Overload (ACCU), "KISSing SOLID Goodbye" — https://www.accu.org/journals/overload/22/122/oldwood_1957 — embasa: redução a separação de preocupações e programar para uma interface, mau uso literal da responsabilidade única e do aberto-fechado.

**Blogs**

- Dan North, "CUPID — for joyful coding" — https://dannorth.net/blog/cupid-for-joyful-coding/ — embasa: propriedades CUPID (composável, filosofia Unix: faz uma coisa bem, previsível, idiomático, baseado no domínio), "princípios criam regras; propriedades definem um centro", críticas ao princípio da responsabilidade única.
- Dan North, "CUPID — the back story" — https://dannorth.net/blog/cupid-the-back-story/ — embasa: crítica a cada princípio (vagueza, código caro de mudar, subtipo confundido com subclasse, padrão e não princípio, desperdício na inversão).
- Entropy Wins, "Why every single argument of Dan North is wrong" — https://www.entropywins.wtf/blog/2017/02/17/why-every-single-argument-of-dan-north-is-wrong/ — embasa: réplicas por princípio e a objeção a "escreva código simples" como resposta única.
- Robert C. Martin, "SOLID Relevance" (The Clean Code Blog, 2020) — https://blog.cleancoder.com/uncle-bob/2020/10/18/Solid-Relevance.html — embasa: relevância atual, microsserviços, tipagem dinâmica, "simples" exige disciplina.
- Mark Seemann, "Layers, Onions, Ports, Adapters: it's all the same" — https://blog.ploeh.dk/2013/12/03/layers-onions-ports-adapters-its-all-the-same/ — embasa: inversão de dependência como estrutura de arquitetura.

**Sites/guias de referência**

- Martin Fowler, "Role Interface" — https://martinfowler.com/bliki/RoleInterface.html — embasa: interface por papel contra interface-cabeçalho como excesso.
