---
assunto: "design-de-codigo"
topico: "06-principios-solid/05-inversao-de-dependencia"
resumo: "Inversão de dependência como princípio de código: políticas não dependem de detalhes, ambos dependem de abstrações pertencentes à política; por que a propriedade da abstração muda a direção do acoplamento e quando não inverter."
quando_ler: "ao decidir a direção de dependência entre regra de negócio e mecanismo (banco, rede, formato, relógio), ao criar uma interface para um colaborador, ao ver regra de negócio importando código de acesso a detalhe ou ao ver interfaces de implementação única criadas só para ligação"
relacionados: [design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid/02-aberto-fechado, design-de-codigo/06-principios-solid/04-segregacao-de-interfaces, design-de-codigo/06-principios-solid/06-relacao-criticas-e-excessos, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/20-modularizacao-em-pacotes, design-de-codigo/26-calibragem-do-design-ao-contexto, arquitetura-e-estilos]
---
# Princípio da inversão de dependência (DIP)

## Conceitos

**Enunciado em duas partes.**

- A. Módulos de alto nível não devem depender de módulos de baixo nível. Ambos devem depender de abstrações.
- B. Abstrações não devem depender de detalhes. Detalhes devem depender de abstrações.

**Alto e baixo nível.** Alto nível é a política: regras de negócio e modelos que dão identidade à aplicação. Baixo nível é o mecanismo e o detalhe: acesso a dispositivo, banco, rede, formato, interface com o usuário. É a política que deveria forçar o mecanismo a mudar, e não o contrário.

**Por que "inversão".** Os métodos procedurais clássicos criam a hierarquia de sub-rotinas em que o módulo de alto nível chama os de baixo nível e, por consequência, depende deles. Num design orientado a objetos bem-feito, a estrutura de dependências de código-fonte fica invertida em relação à estrutura de chamadas em tempo de execução: a política chama o mecanismo, mas o código-fonte do mecanismo é que depende da abstração da política.

**Problema que resolve.** Se a política depende do detalhe, mudanças no detalhe a forçam a mudar, a política não pode ser reutilizada em outro contexto, e a dependência é transitiva (a camada de política depende de tudo o que está embaixo). Exemplo: um módulo de cópia que lê de um teclado e escreve em uma impressora não pode copiar para um arquivo sem ser editado; acrescentar dispositivos o enche de condicionais. Se ele depender de uma abstração de leitor e de uma abstração de escritor, funciona com qualquer dispositivo, e cada dispositivo implementa a abstração. A política fica reutilizável; reutilizar mecanismos de baixo nível, em bibliotecas, já era fácil.

**A propriedade da abstração.** Este é o ponto central. A abstração **pertence ao cliente de alto nível**: é moldada pelas necessidades da política, nomeada na linguagem dela e versionada e empacotada junto dela. O módulo de baixo nível implementa a interface da política e, por isso, depende do pacote da política. A seta de dependência de código-fonte aponta do detalhe para a política. Se a interface for definida e publicada ao lado do mecanismo (a interface "cabeçalho" do fornecedor), a política continua dependendo do pacote do mecanismo: a inversão é só nominal e o acoplamento permanece. Em arquitetura, o domínio no centro é dono das abstrações; interface com o usuário, banco, sistema de arquivos e serviços externos são detalhes que se adaptam a ele ([arquitetura-e-estilos](../../arquitetura-e-estilos/) trata disso como regra de camadas e de portas e adaptadores).

**Direção do acoplamento.** Sem inversão: política → mecanismo (a política importa o mecanismo; trocar o mecanismo muda a política). Com inversão: política → abstração (da política) ← mecanismo (implementa). O mecanismo conhece a política; a política não conhece o mecanismo. O acoplamento não desaparece, mas passa a apontar na direção da parte mais estável e mais valiosa.

**Camadas.** Dependências são transitivas. Uma pilha "política usa mecanismo, que usa utilitário" faz a política sensível a mudanças até a base. Cada camada superior deve usar a inferior por meio de uma abstração; assim a política não é afetada por mudanças nas camadas de baixo e pode ser reutilizada em qualquer contexto que forneça implementações da abstração.

**Não exige classes.** O mesmo efeito vem de qualquer abstração: um conjunto de funções padrão de leitura e escrita independentes de dispositivo, uma função passada como argumento, um protocolo. O que importa é que a política dependa de uma abstração e que o detalhe também dependa dela.

**O que o princípio não é.** Não é injeção de dependência (técnica de fornecer o colaborador de fora) nem inversão de controle (quem controla o fluxo). A injeção é um dos modos de entregar em execução a implementação escolhida; os outros incluem composição por plug-in e localizador de serviços. Mecanismos, raiz de composição e contêineres estão em [09-injecao-de-dependencia](../09-injecao-de-dependencia.md). O princípio trata de **para onde apontam as dependências de código-fonte**.

## Regras

1. **DEVE** fazer a regra de negócio depender de abstrações que ela mesma define, nunca de classes de detalhe (banco, rede, formato, interface com o usuário, fornecedor externo). Porque: mudança no detalhe não pode forçar mudança na política, e a política precisa poder ser reutilizada e testada sem o detalhe.
2. **DEVE** colocar a abstração no pacote e no ciclo de versão do **cliente** (a política), e fazer o detalhe depender desse pacote. Porque: abstração publicada junto do detalhe mantém a dependência apontada ao detalhe.
3. **DEVE** modelar a abstração com as necessidades do cliente de alto nível (operações na linguagem do negócio), não com a forma da tecnologia de baixo nível. Porque: uma abstração que vaza o detalhe (conceito de tabela, de conexão, de código de resposta de protocolo) continua acoplando a política a ele; ver [04-segregacao-de-interfaces](./04-segregacao-de-interfaces.md).
4. **DEVE** conter a escolha da implementação concreta num único ponto de composição (fábrica ou raiz de composição), fora da política. Porque: alguém precisa instanciar o detalhe; esse lugar deve ser o único que conhece tudo ([09-injecao-de-dependencia](../09-injecao-de-dependencia.md)).
5. **DEVERIA** inverter em fronteiras de volatilidade, de propriedade ou de teste: detalhes que mudam por motivos independentes da regra (fornecedor, formato, canal), código de outra equipe ou de outro ciclo de entrega, e dependências lentas, não determinísticas ou com efeito externo que atrapalham o teste da regra. Porque: é onde o custo de acoplar é maior e o ganho de inverter é medido.
6. **DEVERIA** inverter só quando houver, ou for realmente possível haver, mais de uma implementação, ou quando a fronteira justificar; "inversão de opção": paga-se uma abstração para ter opção real. Porque: inverter toda dependência gera interfaces com uma só implementação existentes apenas para ligação ou dublê, e configuração complexa.
7. **EVITAR** inverter dependências de coisas estáveis e amplamente compartilhadas (a biblioteca padrão da linguagem, tipos de valor, utilitários puros). Porque: o ganho é nulo e o custo de indireção, certo.
8. **EVITAR** que uma abstração dependa de detalhes (tipos de biblioteca de banco ou de protocolo em suas assinaturas). Porque: a segunda parte do princípio: abstrações não dependem de detalhes.
9. **EVITAR** tratar a adoção de um contêiner de injeção ou de uma estrutura declarativa como cumprimento do princípio. Porque: a inversão é uma propriedade das dependências de código-fonte; pode ser satisfeita só com construtores e uma função de entrada, e um contêiner pode coexistir com dependências apontando para o lado errado.
10. **DEVERIA** verificar a direção das dependências automaticamente (regras de importação por pacote, análise estática do grafo) em vez de depender de revisão manual. Porque: a violação é gradual e silenciosa; ver [20-modularizacao-em-pacotes](../20-modularizacao-em-pacotes.md).
11. **EVITAR** que a política "descubra" seus colaboradores por busca global ou estado ambiente. Porque: reintroduz a dependência de um detalhe (o localizador) e esconde o grafo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Regra de negócio importa código de banco, rede, formato ou fornecedor | Definir uma abstração na política; o detalhe a implementa | Se o detalhe é estável e único, aceitar a dependência direta |
| A interface já existe, mas está no pacote do fornecedor | Mover para o pacote do cliente e remodelá-la às necessidades da política | Manter se o fornecedor é um padrão estável do qual todos dependem |
| Só existe uma implementação e nenhuma outra é esperada, e não há fronteira de volatilidade nem de teste | Não criar interface; usar a classe; inverter quando surgir o motivo | Interface com a política como dona |
| Dependência lenta, não determinística ou com efeito externo (relógio, rede, banco) | Abstração da política e dublê nos testes | Dependência direta se o teste é rápido e determinístico sem dublê |
| Política precisa de uma ação simples e única | Função passada como argumento | Interface se houver várias operações coesas |
| Várias políticas (módulos de alto nível) compartilham a mesma abstração | Extrair a abstração para um pacote independente do qual políticas e detalhes dependem | Manter a abstração no pacote da política que a usa |
| Duas camadas de detalhe precisam conversar | Cada uma depende de abstração controlada pela camada que as usa | Adaptador entre elas |
| Time cogita contêiner de injeção para "cumprir DIP" | Verificar primeiro a direção das dependências; construtores e raiz de composição bastam | Contêiner se o grafo for grande e o custo de configuração compensar ([09](../09-injecao-de-dependencia.md)) |
| Biblioteca ou framework ocupa o centro do código | Isolá-lo na borda e adaptá-lo à abstração da política | Aceitar o acoplamento em sistema descartável ou trivial ([26-calibragem-do-design-ao-contexto](../26-calibragem-do-design-ao-contexto.md)) |

> Nota (posição minoritária): North não vê erro no princípio, mas critica o desperdício de obsessão por ele: inverter toda dependência leva a estruturas declarativas com configuração enrolada e a interfaces de implementação única criadas só para ligação ou dublê. Propõe a "inversão de opção": inverta uma dependência só quando várias implementações forem realmente possíveis e a ligação importar; em geral a função de entrada basta. A crítica à adoção de contêiner como estrutura central (o acoplamento ao próprio contêiner) é admitida pelos defensores; a réplica é que o princípio é sobre dependência e acoplamento, não sobre adotar estruturas de apoio.

## Checklist

**Ao planejar**

- [ ] Quais são as políticas e quais os detalhes (voláteis ou externos)?
- [ ] Para cada fronteira entre política e detalhe: quem é o dono da abstração? É o cliente?
- [ ] A abstração fala a linguagem da política e não vaza o detalhe?
- [ ] Onde a implementação concreta é escolhida (um ponto)?
- [ ] Há motivo real de variação, de propriedade ou de teste para cada inversão?

**Ao revisar**

- [ ] O pacote da política importa algum pacote de detalhe?
- [ ] Alguma interface mora ao lado da sua única implementação e é usada pelo detalhe, não pela política?
- [ ] Alguma abstração expõe tipos de tecnologia nas assinaturas?
- [ ] Há interfaces de implementação única sem fronteira que as justifique?
- [ ] A direção das dependências é checada automaticamente no build?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Módulo de regra de negócio importa classe de acesso a banco, cliente de rede ou formato de arquivo | Abstração na política; o detalhe implementa |
| Camada de domínio depende da camada de acesso a dados | Inverter: a camada de dados depende do domínio |
| Interface publicada no pacote do fornecedor e usada pela política | Mover para o pacote da política e remodelar |
| Abstração com operações de tabela, conexão ou código de protocolo | Reescrever na linguagem do negócio |
| Interface de implementação única para cada classe, só para ligação ou dublê | Remover; depender da classe; inverter só com fronteira ou motivo de teste |
| Contêiner de injeção e configuração extensa, e a política ainda importa o detalhe | Corrigir a direção das dependências primeiro; o contêiner não substitui |
| Política obtém colaboradores por localizador ou estado global | Receber os colaboradores de fora ([09-injecao-de-dependencia](../09-injecao-de-dependencia.md)) |
| Política não reutilizável em outro contexto porque nomeia um dispositivo ou fornecedor | Extrair a abstração que a política realmente precisa |

## Exemplo agnóstico

Sem inversão: a política conhece o detalhe.

```
pacote negocio.copia
    importa dispositivos.teclado, dispositivos.impressora

funcao copiar()
    enquanto (c = teclado.ler()) != FIM
        impressora.escrever(c)
    // copiar para arquivo exige editar a função e acrescentar condicional
```

Com inversão: a política define a abstração, e o detalhe a implementa.

```
pacote negocio.copia                 // dono das abstrações
    interface Leitor    { ler() }
    interface Escritor  { escrever(c) }

    funcao copiar(leitor: Leitor, escritor: Escritor)
        enquanto (c = leitor.ler()) != FIM
            escritor.escrever(c)

pacote dispositivos.teclado
    importa negocio.copia            // o detalhe depende da política
    class LeitorDeTeclado implements Leitor ...

pacote dispositivos.arquivo
    importa negocio.copia
    class EscritorDeArquivo implements Escritor ...

pacote principal                     // único ponto de composição
    copiar(new LeitorDeTeclado, new EscritorDeArquivo)
```

Versão sem classes: a abstração é uma função.

```
funcao copiar(proximo: () -> caractere, gravar: caractere -> nada)
    enquanto (c = proximo()) != FIM
        gravar(c)
```

Direção das dependências de código-fonte:

```
antes:   negocio  ---->  detalhe
depois:  negocio  <----  detalhe        (as abstrações ficam em negocio)
```

## Referências

**Livros**

- Robert C. Martin, *Agile Software Development: Principles, Patterns, and Practices*, cap. 11 — (não aberto: citado por conhecimento consolidado; a mesma exposição está no artigo de 1996 abaixo, aberto, e o enunciado é citado pelo blog de Seemann e pela página enciclopédica abertos) — embasa: enunciado em duas partes e o exemplo do botão e da lâmpada.
- Robert C. Martin, *Clean Architecture*, caps. 11 e 22 — (não aberto: citado por conhecimento consolidado; confirmado pelo blog de 2014 aberto e pelo blog de Seemann) — embasa: política no centro e detalhes na borda.

**Artigos/papers**

- Robert C. Martin, "The Dependency Inversion Principle" (C++ Report, 1996) — https://courses.cs.duke.edu/compsci307d/current/readings/dip.pdf — embasa: enunciado, rigidez, fragilidade e imobilidade, exemplo da cópia de caracteres, versão sem classes por abstração de entrada e saída independente de dispositivo, camadas e dependência transitiva, exemplo do botão e da lâmpada.

**Blogs**

- Mark Seemann, "Layers, Onions, Ports, Adapters: it's all the same" — https://blog.ploeh.dk/2013/12/03/layers-onions-ports-adapters-its-all-the-same/ — embasa: inversão da dependência entre domínio e acesso a dados; domínio como dono da abstração e detalhes como adaptadores nas bordas.
- Dan North, "CUPID — the back story" — https://dannorth.net/blog/cupid-the-back-story/ — embasa: crítica de desperdício, interfaces de implementação única e "inversão de opção".
- Robert C. Martin, "SOLID Relevance" (The Clean Code Blog, 2020) — https://blog.cleancoder.com/uncle-bob/2020/10/18/Solid-Relevance.html — embasa: dependências de código-fonte apontam para abstrações de alto nível para isolar regras de negócio de detalhes.
- Entropy Wins, "Why every single argument of Dan North is wrong" — https://www.entropywins.wtf/blog/2017/02/17/why-every-single-argument-of-dan-north-is-wrong/ — embasa: réplica (o princípio trata de dependências e acoplamento; aplicação sem contêiner).

**Sites/guias de referência**

- Wikipédia, "Dependency inversion principle" — https://en.wikipedia.org/wiki/Dependency_inversion_principle — embasa: formulação em duas partes, política dona das abstrações, relação com injeção de dependência e outros modos de fornecer a implementação.
