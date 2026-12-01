---
assunto: design-de-codigo
topico: 06-principios-solid/01-responsabilidade-unica
resumo: Princípio da responsabilidade única definido operacionalmente como "um módulo responde a um só ator", com sintomas de violação (duplicação acidental, conflitos de integração), técnica de levantamento de atores e limites contra a fragmentação excessiva.
quando_ler: ao decidir se uma classe ou módulo deve ser dividido, ao revisar uma classe que muda por motivos diferentes, ao ver conflitos de integração recorrentes no mesmo arquivo ou ao notar classes minúsculas com lógica espalhada
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid/06-relacao-criticas-e-excessos, design-de-codigo/20-modularizacao-em-pacotes, design-de-codigo/22-code-smells, design-de-codigo/26-calibragem-do-design-ao-contexto]
---
# Princípio da responsabilidade única (SRP)

## Conceitos

**Formulação histórica.** "Um módulo deve ter um, e somente um, motivo para mudar." A formulação consolidou-se nos anos 1990 sobre trabalhos anteriores de coesão e acoplamento e de decomposição por decisões prováveis de mudar (Parnas, 1972). A formulação em forma de instrução é: reúna o que muda pelo mesmo motivo e separe o que muda por motivos diferentes.

**Formulação operacional.** "Motivo para mudar" é vago por si só. A forma útil amarra o motivo a quem o gera: **um módulo deve responder a um, e somente um, ator**. Ator é o grupo de pessoas (papel de negócio, equipe, perfil de usuário) que pede mudanças naquele comportamento. O princípio trata de pessoas: mudanças vêm de pessoas, e o código deve proteger cada grupo de ser quebrado por mudança pedida por outro. Responsabilidade, nesta leitura, é um conjunto de comportamentos cujos requisitos vêm do mesmo ator e que mudam juntos.

**Relação com coesão.** O princípio é uma aplicação da coesão ([02-coesao-e-acoplamento](../02-coesao-e-acoplamento.md)): a coesão é a força que mantém junto o código que serve ao mesmo ator. Em escala maior ele reaparece como critério de agrupamento de módulos que mudam juntos ([20-modularizacao-em-pacotes](../20-modularizacao-em-pacotes.md)) e, em escala de arquitetura, como eixo de mudança que orienta onde traçar fronteiras. "Fazer uma coisa só" não é o princípio: uma classe com um único método pode violá-lo, e uma classe com dez métodos coesos pode obedecê-lo.

**Dois sintomas de violação.**

1. *Duplicação acidental.* Um comportamento de dois atores compartilha um trecho de código (por exemplo, o cálculo de horas excedentes usado tanto por um cálculo de pagamento quanto por um relatório de horas). Um ator pede ajuste no cálculo; a mudança altera silenciosamente o resultado do outro, que não sabia da dependência.
2. *Conflitos de integração.* Vários desenvolvedores ou equipes, atendendo atores diferentes, editam o mesmo arquivo e geram conflitos frequentes.

**Exemplo canônico.** Uma entidade de funcionário com três operações: calcular pagamento (ator: financeiro), reportar horas (ator: operações e auditoria) e persistir (ator: tecnologia e banco de dados). Três atores, uma classe: viola o princípio.

**Soluções estruturais.** (a) Separar dados e funções: uma estrutura de dados simples e uma classe por ator (calculadora de pagamento, relator de horas, persistidor), cada uma dependendo da estrutura de dados. Custo: o chamador precisa conhecer três classes. (b) Manter a regra de negócio principal junto dos dados e usar a entidade como fachada que delega a classes internas por ator, de modo que o chamador conhece um só ponto.

## Regras

1. **DEVE** definir responsabilidade pelo ator que pede a mudança, não pela contagem de métodos nem por "uma coisa só". Porque: a contagem produz classes de um método; o ator produz fronteiras que correspondem a quem de fato força mudanças.
2. **DEVE** listar, para um módulo em revisão, os atores que dependem dele e as mudanças que cada um já pediu ou provavelmente pedirá. Dois ou mais atores sem relação entre si é o sinal para separar. Porque: é o critério verificável que o princípio exige.
3. **DEVE** separar código que serve a atores diferentes mesmo quando hoje ele compartilha um algoritmo, duplicando conscientemente ou extraindo o algoritmo para um terceiro módulo com dono explícito. Porque: o compartilhamento entre atores é a origem da duplicação acidental; DRY entre atores diferentes troca duplicação por acoplamento ([04-abstracao-duplicacao-e-simplicidade](../04-abstracao-duplicacao-e-simplicidade.md)).
4. **DEVERIA** usar o histórico de mudanças como evidência: arquivos que mudam juntos devem estar juntos; arquivos tocados por pedidos de origens diferentes e que geram conflito são candidatos a divisão. Porque: o histórico mede o motivo para mudar em vez de supô-lo.
5. **DEVE** manter junto o que muda junto: não separar conteúdo e formato quando os dois sempre mudam no mesmo pedido, nem lógica e apresentação quando a separação só acrescenta código de ligação sem proteger ninguém. Porque: fronteira sem divergência de motivo é junção artificial que custa navegação e ligação.
6. **DEVERIA** aplicar o princípio nos três níveis: função e classe (um ator), componente (o que muda junto é empacotado junto) e arquitetura (fronteira onde atores divergem). Porque: o mesmo critério explica as três escalas.
7. **EVITAR** dividir preventivamente por motivos de mudança imaginados. Porque: a divisão antecipada pode impedir que uma estrutura mais natural emerja; confirme a divergência antes ou torne a divisão barata de fazer depois.
8. **EVITAR** organizar o código só por categoria técnica (todos os modelos juntos, todas as visões juntas, todos os controladores juntos) quando uma mudança de funcionalidade atravessa todas. Porque: espalha o que muda junto e aumenta a carga cognitiva (ver nota minoritária).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A classe atende a atores distintos (financeiro, operações, tecnologia) e há trecho compartilhado | Separar por ator; o trecho compartilhado vira módulo próprio com dono nomeado ou é duplicado de propósito | Manter junta |
| Métodos mudam sempre no mesmo pedido de mudança e para o mesmo ator | Manter na mesma classe, mesmo que sejam muitos | Avaliar o histórico antes de dividir |
| Conflitos de integração recorrentes no mesmo arquivo vindos de equipes diferentes | Dividir pelo critério de ator e atribuir cada parte a uma equipe | Tratar como problema de processo, não de design |
| O chamador precisa de uma única porta de entrada | Fachada que delega a classes por ator | Expor as classes separadas diretamente |
| A divisão exige código de ligação maior que o ganho e ninguém pediu mudança divergente | Adiar; registrar o ponto de divisão provável | Dividir quando surgir o primeiro pedido divergente |
| Sistema distribuído em serviços pequenos | Aplicar o mesmo critério por serviço: um serviço também pode misturar atores | Aceitar serviços grandes por ator |

> Nota (posição minoritária): crítica ao princípio (North, em CUPID e em "o princípio da vagueza") sustenta que "um motivo para mudar" é arbitrário porque quase todo código muda por vários motivos, que separar cedo cria costuras artificiais e que a meta real é código simples que cabe na cabeça, agrupando ou dividindo conforme o que facilita o raciocínio. A resposta dominante, adotada aqui, é que a versão por ator elimina a vagueza e que o princípio não exige prever mudanças, apenas separar o que já se sabe vir de atores diferentes. A crítica procede contra a leitura "uma coisa só" e contra a divisão especulativa.

## Checklist

**Ao planejar**

- [ ] Os atores do módulo estão identificados (quem pede mudança nele)?
- [ ] Cada comportamento tem um ator dono?
- [ ] Algoritmos compartilhados entre atores diferentes têm dono explícito ou foram duplicados de propósito?
- [ ] A divisão proposta protege um ator real, e não apenas "uma coisa por classe"?

**Ao revisar**

- [ ] Há classe com métodos que servem a áreas de negócio diferentes (pagamento, relatório, persistência na mesma classe)?
- [ ] O histórico mostra o mesmo arquivo alterado por pedidos de origens diferentes ou com conflitos recorrentes?
- [ ] Uma mudança pedida por um ator já alterou, sem querer, o resultado de outro?
- [ ] Existem classes minúsculas cuja lógica só faz sentido lida junto, forçando navegar entre muitos arquivos?
- [ ] A estrutura de diretórios obriga a tocar todas as pastas técnicas para uma funcionalidade?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Classe de entidade com cálculo de negócio, geração de relatório e persistência | Separar por ator; entidade como fachada ou estrutura de dados simples |
| Ajuste no cálculo de um relatório altera o valor de outro processo | Cortar o compartilhamento entre atores; módulo compartilhado com dono ou duplicação deliberada |
| Classe de um método para cada "responsabilidade" imaginada, com lógica indecifrável sem abrir sete arquivos | Reunir o que muda junto; avaliar pelo histórico |
| Divisão entre conteúdo e formato que sempre muda em conjunto | Reunir de novo |
| Pasta por categoria técnica, funcionalidade espalhada em cinco pastas | Agrupar por funcionalidade ou por quem muda junto |
| Método de apoio virtual só para permitir teste | Separar a responsabilidade (por exemplo, a chamada externa) em colaborador próprio |
| "Gerenciador" ou "serviço" genérico com dezenas de operações sem ator comum | Dividir pelos atores; nomear pelo papel de negócio |

## Exemplo agnóstico

Antes: uma classe com três atores.

```
class Funcionario
    calcularPagamento()   // ator: financeiro
        horas = horasExcedentes(this)   // algoritmo compartilhado
        ...
    reportarHoras()       // ator: operações e auditoria
        horas = horasExcedentes(this)   // mesmo algoritmo
        ...
    salvar()              // ator: tecnologia
        ...
    horasExcedentes(f)    // se o financeiro pedir novo critério,
                          // o relatório do outro ator muda sem aviso
```

Depois: dados simples e uma classe por ator, com fachada opcional. Cada classe tem o seu próprio algoritmo de horas (duplicação deliberada) ou delega a um módulo `CriterioDeHoras` com dono nomeado.

```
estrutura DadosFuncionario { id, nome, registros }

class CalculadoraDePagamento(dados)   // só o financeiro pede mudança
    calcular() ...

class RelatorioDeHoras(dados)         // só operações e auditoria
    gerar() ...

class RepositorioDeFuncionarios       // só tecnologia
    salvar(dados) ...

class Funcionario                      // fachada: um ponto de entrada
    calcularPagamento() -> CalculadoraDePagamento(dados).calcular()
    reportarHoras()      -> RelatorioDeHoras(dados).gerar()
    salvar()             -> RepositorioDeFuncionarios.salvar(dados)
```

## Referências

**Livros**

- Robert C. Martin, *Clean Architecture*, cap. 7 "SRP: The Single Responsibility Principle" — https://rob-richardson.gitbook.io/software-engineering/clean-architecture/part-3-design-principles/7-single-responsibility-principle (resumo por capítulo de terceiros) — embasa: formulação por ator, sintomas de duplicação acidental e conflitos de integração, soluções por separação e fachada, extensão aos níveis de componente e arquitetura.
- Robert C. Martin, *Agile Software Development: Principles, Patterns, and Practices*, cap. 8 — (não aberto: citado por conhecimento consolidado; a formulação histórica confirmada pelo blog abaixo) — embasa: origem da formulação "um motivo para mudar".

**Artigos/papers**

- Kevlin Henney, "SOLID Deconstruction" (slides, ACCU 2012) — http://accu.org/conf-docs/PDFs_2012/Kevlin_SOLID_Deconstruction.pdf — embasa: leitura do princípio como coesão ("reúna o que muda pelo mesmo motivo") e a relação com a ideia de ferramentas pequenas combináveis.

**Blogs**

- Robert C. Martin, "The Single Responsibility Principle" (The Clean Code Blog, 2014) — https://blog.cleancoder.com/uncle-bob/2014/05/08/SingleReponsibilityPrinciple.html — embasa: "o princípio trata de pessoas", ator, exemplo do funcionário com três executivos, ligação com Parnas, Dijkstra, coesão e acoplamento.
- Dan North, "CUPID — for joyful coding" — https://dannorth.net/blog/cupid-for-joyful-coding/ — embasa: crítica de que o motivo único é arbitrário, de costuras artificiais e de pastas por categoria técnica.
- Dan North, "CUPID — the back story" — https://dannorth.net/blog/cupid-the-back-story/ — embasa: crítica de vagueza do princípio e a alternativa "código que cabe na cabeça".
- Entropy Wins, "Why every single argument of Dan North is wrong" — https://www.entropywins.wtf/blog/2017/02/17/why-every-single-argument-of-dan-north-is-wrong/ — embasa: réplica de que o princípio separa o que muda por motivos diferentes sem exigir prever o futuro.

**Sites/guias de referência**

- Wikipédia, "Object-Oriented Software Construction" — https://en.wikipedia.org/wiki/Object-Oriented_Software_Construction — embasa: apenas a estrutura de capítulos do livro de Meyer (modularidade; princípios de projeto de classes), citado como possível origem do nome do princípio pelo blog de Martin.
