---
categoria: conceituais
slug: monolito-vs-microsservicos
titulo: "Monolito ou microsserviços: quais os trade-offs de cada um?"
dificuldade: pleno
frequencia: alta
atlas: [arquitetura-e-estilos/07-monolito-modular, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/10-granularidade-de-servicos-e-monolito-distribuido, arquitetura-e-estilos/13-decomposicao-de-monolito-em-servicos, sistemas-distribuidos-e-consistencia/15-saga, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/04-acoplamento-residual-e-consistencia-eventual, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker]
---

# Monolito ou microsserviços: quais os trade-offs de cada um?

## Pergunta

Você está começando (ou evoluindo) um produto. Monolito ou microsserviços? Quais os trade-offs e como decide?

## Resposta em 30 segundos

**Monolito** é uma unidade implantável única: simples de desenvolver, testar, implantar e depurar, com chamadas em processo e transações locais; seus riscos são acoplamento crescente, implantação e escala só "do todo" e equipes se atrapalhando. **Microsserviços** são vários serviços pequenos, implantáveis de forma independente e organizados por capacidade de negócio: dão fronteiras fortes, implantação e escala independentes, e liberdade tecnológica por equipe; cobram **complexidade distribuída**: chamadas de rede que falham, consistência eventual, observabilidade e operação pesadas, e fronteiras caras de corrigir. Minha resposta: **comece com um monolito modular, com fronteiras de módulo e de dados explícitas, e extraia serviços quando houver um motivo concreto** (equipes que precisam implantar de forma independente, partes com escala ou ciclo de mudança muito diferentes, isolamento de dado sensível). Microsserviço é uma ferramenta de **escala organizacional** e de isolamento, não um objetivo.

## Solução recomendada

**1. Defina sem caricatura.** Segundo Fowler e Lewis, microsserviços são um conjunto de pequenos serviços, cada um em seu processo, comunicando-se por mecanismos leves (frequentemente HTTP), **implantáveis de forma independente** e organizados em torno de capacidades de negócio, cada um com seus próprios dados. Eles mesmos dizem que não há definição precisa. Um monolito modular continua sendo uma única unidade de implantação, mas com módulos de fronteira clara.

**2. O que cada um dá e cobra** (a síntese de Fowler e Lewis, mais a experiência de equipes):

| Dimensão | Monolito (modular) | Microsserviços |
|---|---|---|
| Fronteiras de módulo | Mantidas por disciplina e ferramentas; fácil de violar | Impostas por interfaces remotas; mais difícil quebrar o encapsulamento |
| Implantação | Uma unidade; um passo; mudança pequena reimplanta tudo | Independente por serviço; exige automação e entrega contínua madura |
| Escala | Escala-se a aplicação inteira | Escala-se só o serviço que precisa |
| Tecnologia | Uma pilha, uniforme | Pode variar por serviço (com custo de operar muitas) |
| Chamadas | Em processo, rápidas, não falham pela rede | Remotas, mais lentas, **podem falhar**: exigem *timeout*, retentativa, disjuntor |
| Dados e transações | Uma base, transações ACID locais | Base por serviço; transações entre serviços viram **sagas** e consistência eventual |
| Refatorar fronteiras | Mudança de código local, com apoio do compilador | Mudança coordenada de interfaces, versões e dados entre serviços |
| Operação | Poucos componentes para monitorar | Monitoramento, logs e rastreio distribuídos obrigatórios; implantação mais complexa |
| Equipes | Bom para equipes pequenas; atrito quando muitas mexem no mesmo código | Equipes autônomas por serviço, quando a fronteira acompanha a organização |
| Falha | Falha em um módulo pode derrubar o processo | Falha pode ficar contida, mas cadeias síncronas multiplicam a indisponibilidade |

**3. O "imposto" dos microsserviços (*microservice premium*).** Fowler descreve um custo de operação de um conjunto de serviços que desacelera a equipe e só vale a pena para sistemas complexos. E há um risco específico: acertar as fronteiras de início é difícil, mesmo para arquitetos experientes, e refatorar entre serviços é muito mais duro do que dentro de um monolito. Daí a recomendação dele de **começar pelo monolito** (*MonolithFirst*): a demanda ainda não foi provada, a velocidade de feedback importa mais, e o monolito deixa descobrir onde as fronteiras devem ficar antes que se fixem em interfaces de serviço.

**4. A recomendação, em quatro passos.**
1. **Monolito modular desde o dia 1**: módulos por capacidade de negócio, com **interface pública** por módulo, dependências em uma direção e **dados por módulo** (esquemas ou tabelas que só o módulo acessa). Imponha as fronteiras com ferramenta, não só com convenção. A Shopify mantém um monólito Rails com 37 componentes, cada um com ponto de entrada público, e uma ferramenta (Packwerk) que rejeita, no pull request, mudanças que quebram o grafo de dependências ou o encapsulamento.
2. **Meça os sinais** de que é hora de extrair: dois times se bloqueiam em implantações; um módulo tem escala ou taxa de mudança muito diferente; há dado que precisa de isolamento; o tempo de build e teste do todo virou gargalo.
3. **Extraia pelas bordas, devagar**: um serviço por vez, o primeiro com fronteira clara e pouco acoplamento. Sam Newman, em *Monolith to Microservices*, dedica a migração incremental a padrões como a figueira estranguladora (*strangler fig*), composição de interface, ramificação por abstração e execução em paralelo, e dedica um capítulo à decomposição do banco (que é onde mais dói).
4. **Pague o custo conscientemente**: antes de extrair, tenha entrega contínua, observabilidade (métricas, logs e rastreio distribuído), padrões de resiliência (*timeouts*, retentativas com idempotência, disjuntor) e uma estratégia de consistência (saga, outbox).

A Shopify é um bom exemplo de decisão baseada em motivo: o monólito modular é o padrão, e serviços foram separados por razões específicas, como a renderização de loja (somente leitura, vazão altíssima, escala independente das ferramentas do lojista) e o cofre de cartões (manter dado sensível longe do resto).

```mermaid
flowchart LR
    M[Monolito modular<br/>módulos e dados por módulo] -->|sinal concreto| X{Extrair?}
    X -- "escala ou ciclo muito diferente,<br/>time bloqueado, dado sensível" --> S[Extrai um serviço pela borda]
    X -- "sem motivo medido" --> M
    S --> M2[Monolito menor + serviço]
    M2 -->|repete, um por vez| X
```

## Exemplo

Startup de logística com 12 engenheiros, um produto (cotação, coleta, rastreio, cobrança) e demanda ainda incerta.

- **Escolha**: um monolito modular com quatro módulos (cotação, coleta, rastreio, cobrança), um banco com esquemas separados por módulo, e comunicação entre módulos por interfaces públicas e eventos internos.
- **Por quê**: com 12 pessoas, uma implantação por dia e transação ACID entre coleta e cobrança dão mais velocidade que 4 serviços que exigiriam saga, rastreio distribuído e 4 pipelines.
- **Dois anos depois**, 45 engenheiros: o rastreio recebe 50 vezes mais leitura que o resto e muda toda semana, enquanto cobrança muda raramente e exige auditoria. Extrai-se **rastreio** (escala independente, leitura pesada, fronteira de dados já isolada) e mantém-se o resto. Cobrança continua no monólito até aparecer motivo.
- **Contraste**: se tivessem começado com 4 serviços e errassem a fronteira entre coleta e cobrança, cada mudança de regra tocaria 2 serviços, 2 contratos e uma saga.

## Quando usar e quando evitar

- **Monolito (modular)**: produto novo, equipe pequena ou média, domínio ainda mudando, necessidade de transações fortes, orçamento de operação limitado. Com disciplina, escala bem por muito tempo.
- **Microsserviços**: organizações grandes em que as equipes precisam implantar de forma independente, partes do sistema com escala e ciclo de mudança muito distintos, requisitos de isolamento (dado sensível, regulatório, falha), e cultura madura de entrega contínua e operação. Fowler e Lewis associam o ganho a equipes que já praticam entrega contínua e investem em automação e monitoramento.
- **Evite microsserviços** como ponto de partida sem experiência prévia, com equipe pequena, ou para "resolver" código bagunçado: bagunça em um monolito vira bagunça distribuída.
- **Evite o monolito sem módulos** (a "grande bola de lama"): é o monolito que tem má fama; o remédio é modularizar, não necessariamente distribuir.

## Pegadinhas

- **Monolito distribuído**: serviços que precisam ser implantados juntos, compartilham o mesmo banco ou se chamam em cadeia síncrona reúnem o pior dos dois mundos: o custo da rede sem a autonomia. Se mexer em um serviço exige mexer em outros, a fronteira está errada.
- **Compartilhar o banco entre serviços** quebra o encapsulamento e o acoplamento por dados; cada serviço deve ser dono dos seus dados.
- **"Pequeno" não é o critério.** O critério é a **capacidade de negócio** e a **independência de mudança**; tamanho em linhas de código é consequência.
- **Uma interface em processo boa não é automaticamente uma boa interface de serviço** (Fowler e Lewis): chamadas remotas pedem interfaces mais grossas e tolerância a falha.
- **Cadeia de chamadas síncronas multiplica a indisponibilidade**: se A chama B que chama C, e cada um tem 99,9%, a cadeia entrega cerca de 99,7%.
- **Consistência eventual e transações distribuídas** são custos reais: sagas e compensações no lugar de um `BEGIN`/`COMMIT`.
- **Modularidade não depende de rede.** É possível ter fronteiras fortes dentro de um processo, e muitas equipes ganham 80% do benefício assim.
- **Microsserviços não consertam problemas de organização**: sem equipes donas de ponta a ponta, o resultado é um monolito mais lento.
- **Contra-argumento honesto**: alguns preferem começar com serviços, por construir hábitos de equipes autônomas e facilitar escala; Fowler admite que a evidência é limitada e que isso só faz sentido para quem já tem experiência com microsserviços.

## Follow-ups do entrevistador

- **Quando você decidiria extrair o primeiro serviço?** → Quando houver um sinal medido: um módulo com escala ou ritmo de mudança muito diferentes, times que se bloqueiam nas implantações, ou dado que precisa de isolamento; e a fronteira de dados dele já estiver limpa.
- **Como evitar um monolito distribuído?** → Cada serviço é dono dos seus dados; contratos versionados; evitar cadeias síncronas longas (preferir eventos onde couber); implantação independente testada de verdade.
- **Como fazer transações entre serviços?** → Evitando-as pelo desenho de fronteira; quando inevitável, sagas com compensação, outbox para publicar eventos de forma atômica e consumidores idempotentes; aceitar consistência eventual.
- **Como migrar um monólito legado?** → Incrementalmente, pela figueira estranguladora: um roteador desvia gradualmente funcionalidades para o serviço novo, enquanto o monólito encolhe; comece pelas bordas e deixe o banco por último, com cuidado.
- **Como garantir que um monolito modular não vire bagunça?** → Interfaces públicas por módulo, regra de dependência verificada no CI (ferramenta de análise estática de dependências), dono por módulo e métricas de acoplamento.
- **E o desempenho?** → Chamada em processo é muito mais barata que chamada remota; microsserviços pagam latência, serialização e falhas parciais; compensam com interfaces mais grossas, cache e paralelismo.
- **Como equipes e arquitetura se relacionam?** → A fronteira de serviço funciona melhor quando acompanha a fronteira de equipe e de capacidade de negócio; separar serviços sem separar responsabilidade só cria acoplamento remoto.

## Ligações com o Atlas

- [Monolito modular](../../assuntos/arquitetura-e-estilos/07-monolito-modular.md): como obter fronteiras fortes dentro de uma única unidade de implantação.
- [Microsserviços](../../assuntos/arquitetura-e-estilos/09-microsservicos.md): características, benefícios e custos do estilo.
- [Granularidade de serviços e monolito distribuído](../../assuntos/arquitetura-e-estilos/10-granularidade-de-servicos-e-monolito-distribuido.md): como errar o tamanho e o acoplamento dos serviços.
- [Decomposição de monolito em serviços](../../assuntos/arquitetura-e-estilos/13-decomposicao-de-monolito-em-servicos.md): estratégias incrementais de extração.
- [Saga](../../assuntos/sistemas-distribuidos-e-consistencia/15-saga.md): consistência entre serviços sem transação distribuída.
- [Acoplamento residual e consistência eventual](../../assuntos/arquitetura-e-estilos/14-arquitetura-orientada-a-eventos/04-acoplamento-residual-e-consistencia-eventual.md): o que sobra de acoplamento mesmo com eventos.
- [Circuit breaker](../../assuntos/resiliencia-e-tolerancia-a-falhas/07-circuit-breaker.md): proteção contra falha em cadeia nas chamadas remotas.

## Referências

**Livros**
- Sam Newman, *Monolith to Microservices* (O'Reilly) — https://samnewman.io/books/monolith-to-microservices/ — embasa: migração incremental, padrões de decomposição (strangler fig, branch by abstraction, parallel run), decomposição do banco e quando microsserviços não são boa ideia (conforme a descrição da página do livro).

**Artigos/papers**
- James Lewis e Martin Fowler, "Microservices" — https://martinfowler.com/articles/microservices.html — embasa: definição, características, benefícios (fronteiras fortes, implantação independente), custos (distribuição, consistência eventual, operação) e a sugestão de começar com monolito modular.

**Blogs**
- Martin Fowler, "MonolithFirst" — https://martinfowler.com/bliki/MonolithFirst.html — embasa: começar por monolito, *microservice premium*, risco de fronteiras erradas e caminhos de evolução.
- Shopify Engineering, artigo sobre o monólito modular da Shopify — https://shopify.engineering/shopify-monolith — embasa: monólito modular com 37 componentes, Packwerk para impor fronteiras e as razões para extrair serviços específicos.
