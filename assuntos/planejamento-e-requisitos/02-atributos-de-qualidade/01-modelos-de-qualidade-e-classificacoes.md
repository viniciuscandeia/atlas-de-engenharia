---
assunto: planejamento-e-requisitos
topico: atributos-de-qualidade/modelos-de-qualidade-e-classificacoes
resumo: Modelos de qualidade (ISO/IEC 25010, FURPS+, características arquiteturais, modelo arc42) e as classificações que organizam atributos (execução x evolução, interna x externa, explícita x implícita).
quando_ler: ao escolher o vocabulário de qualidade de um projeto, ao mapear um modelo de qualidade para outro ou ao classificar um atributo novo.
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/04-analise-de-trade-offs, arquitetura-e-estilos, decisoes-e-documentacao]
---
# Modelos de qualidade e classificações de atributos

## Conceitos

**Atributo de qualidade** (também "característica arquitetural", "requisito não funcional", "-ilidade") é uma propriedade mensurável de um sistema, distinta da função que ele realiza, que o torna adequado ou inadequado ao uso pretendido. Qualidade, em sentido amplo, é a aptidão do produto para o uso pretendido. Uma definição normativa usada na literatura: qualidade de software é o grau em que o software possui uma combinação desejada de atributos. Veja a distinção entre função, atributo e restrição em [Fundamentos de requisitos](../01-fundamentos-de-requisitos.md).

**Por que existem vários modelos.** Cada comunidade (desempenho em tempo real, tolerância a falhas, interação humano-computador, engenharia de segurança, manutenção) desenvolveu seu vocabulário, seus parâmetros de avaliação e seus métodos. Não há métrica nem método de avaliação aplicável a todos os atributos. Os modelos abaixo são tentativas de reunir esses vocabulários numa lista única. Nenhum é o "certo": são ferramentas de checklist e de comunicação.

**Atributo só tem sentido relativo a um estímulo.** Um sistema não "é modificável" nem "é seguro" em abstrato: é modificável para certas mudanças e seguro contra certas ameaças. Valores de atributo não são absolutos. Por isso o modelo dá o nome e o cenário (ver [Cenários de atributos de qualidade](../03-cenarios-de-atributos-de-qualidade.md)) dá o significado operacional.

**Qualidade e função são em grande parte ortogonais.** Uma função pode ser entregue por muitas estruturas, inclusive um único módulo monolítico. É a exigência de outros atributos (modificar, escalar, implantar por partes, dividir entre equipes) que obriga a estruturar o sistema. Se o único critério de aceite fosse "resposta correta", arquitetura seria dispensável.

**A arquitetura permite, não garante.** A arquitetura estabelece o teto de cada atributo; a implementação pode ficar abaixo dele ou, por descuido, destruí-lo. Parte dos atributos tem aspectos não arquiteturais (por exemplo, escolha de controles e layout em usabilidade): só a parte estrutural é decisão arquitetural.

### Modelo 1: ISO/IEC 25010 (modelo de qualidade do produto)

Norma que organiza a qualidade do produto em **características** e **subcaracterísticas**. A edição de 2011 tinha 8 características e 31 subcaracterísticas; a de 2023 tem **9 características**. Lista da edição de 2023 (as subcaracterísticas marcadas com (*) foram abertas em fonte; as demais vêm de conhecimento consolidado e do mapeamento do modelo arc42):

| Característica | Subcaracterísticas | Pergunta que ela responde |
|---|---|---|
| Adequação funcional | completude, correção, adequação funcional (*) | As funções cobrem as tarefas, dão o resultado certo e ajudam o usuário? |
| Eficiência de desempenho | comportamento no tempo, utilização de recursos, capacidade (*) | Quão rápido, com quanto recurso e até que limite? |
| Compatibilidade | coexistência, interoperabilidade (*) | Convive e troca informação com outros sistemas? |
| Capacidade de interação (antes "usabilidade") | reconhecibilidade de adequação, capacidade de aprendizado, operabilidade, proteção contra erro do usuário, engajamento, inclusividade, assistência ao usuário, autodescrição (*) | O usuário entende, aprende, opera sem errar e inclui todos os perfis? |
| Confiabilidade | ausência de falhas, disponibilidade, tolerância a falhas, recuperabilidade (*) | Funciona como especificado, por quanto tempo, e volta após falha? |
| Segurança | confidencialidade, integridade, não repúdio, responsabilização, autenticidade, resistência (*) | Protege informação e resiste a atacante? |
| Manutenibilidade | modularidade, reusabilidade, analisabilidade, modificabilidade, testabilidade (*) | Dá para entender, mudar sem quebrar e testar? |
| Flexibilidade (antes "portabilidade") | adaptabilidade, escalabilidade, instalabilidade, substituibilidade | Adapta-se a novos requisitos, contextos e ambientes? |
| Proteção (safety) | restrição operacional, identificação de risco, falha segura, aviso de perigo, integração segura (*) | Evita estado que ponha em risco vida, saúde, bens ou ambiente? |

Mudanças relevantes de 2011 para 2023: "usabilidade" virou "capacidade de interação" e ganhou engajamento, inclusividade e assistência; "portabilidade" foi absorvida por "flexibilidade", que passou a incluir escalabilidade; "proteção" (safety) surgiu como característica própria; "maturidade" deu lugar a "ausência de falhas". Qualquer documento citando "8 características" usa a edição de 2011.

**Modelo de qualidade em uso**: mede o efeito do produto em contexto real. Desde a revisão de 2023 está em norma própria, a ISO/IEC 25019:2023, e não na 25010. Tem **três características**: benefício (*beneficialness*: usabilidade, acessibilidade, adequação), ausência de risco (*freedom from risk*: econômico, ambiental e social, à saúde, à vida) e aceitabilidade (*acceptability*: experiência, confiança, conformidade). Os nomes em português são tradução deste documento. Lista com cinco características (eficácia, eficiência, satisfação, ausência de risco, cobertura de contexto) é a da 25010:2011 (norma não aberta: citada por conhecimento consolidado). Só se mede com o produto em uso real. A cadeia usual é: qualidade interna determina qualidade externa, que determina qualidade em uso.

### Modelo 2: FURPS+

Criado numa grande fabricante de computadores nos anos 1980 e elaborado por Grady e Caswell. Cinco categorias, mais o "+":

| Letra | Categoria | Conteúdo |
|---|---|---|
| F | Funcionalidade | conjunto de funções, reusabilidade, segurança |
| U | Usabilidade | fatores humanos, estética, consistência, documentação, responsividade |
| R | Confiabilidade | disponibilidade (frequência e duração de falhas), recuperabilidade, previsibilidade, exatidão |
| P | Desempenho | velocidade, eficiência, consumo de recursos, vazão, capacidade, escalabilidade |
| S | Suportabilidade | manutenibilidade, testabilidade, flexibilidade (configurabilidade, adaptabilidade, extensibilidade, modularidade), instalabilidade, localizabilidade |
| + | Restrições | projeto, implementação, interface, requisitos físicos |

FURPS+ é mais um **checklist de levantamento** do que um modelo teórico: o "+" lembra restrições que não são atributos mas limitam a solução.

### Modelo 3: características arquiteturais (operacionais, estruturais, transversais)

Usado na literatura de prática arquitetural. Uma qualidade vira **característica arquitetural** quando cumpre três critérios: (1) especifica uma preocupação de projeto não ligada ao domínio de negócio, (2) influencia algum aspecto estrutural do projeto, (3) é crítica ou importante para o sucesso. Agrupamento:

| Grupo | Exemplos |
|---|---|
| Operacionais | disponibilidade, continuidade (recuperação de desastre), desempenho, recuperabilidade, confiabilidade, robustez, escalabilidade, elasticidade |
| Estruturais | configurabilidade, extensibilidade, instalabilidade, localização, manutenibilidade, portabilidade, suportabilidade, atualizabilidade; também agilidade, implantabilidade, testabilidade, modularidade |
| Transversais | acessibilidade, arquivabilidade, autenticação, autorização, requisitos legais, privacidade, segurança, suportabilidade, usabilidade |

As listas são declaradamente incompletas e o próprio sistema pode introduzir características próprias. A distinção "característica arquitetural" x "requisito de domínio" é útil: o que muda a estrutura entra na lista de drivers; o resto vira decisão de projeto dentro do domínio.

### Modelo 4: classes de qualidade do SEI

Quatro classes: **qualidades de execução** (medidas com o sistema rodando: desempenho, segurança, disponibilidade, usabilidade, interoperabilidade, adequação funcional), **qualidades de evolução** ou "não de execução" (modificabilidade, portabilidade, reusabilidade, integrabilidade, testabilidade), **qualidades de negócio** (custo e cronograma, tempo de chegada ao mercado, vida útil projetada, uso de legado, adequação à organização e à força de trabalho) e **qualidades da arquitetura em si** (integridade conceitual, correção e completude, construtibilidade).

### Modelo 5: modelo de qualidade arc42

Catálogo com 191 características e 37 apelidos, organizado em **nove dimensões**: eficiente, flexível, manutenível, operável, confiável, seguro (safe), protegido (secure), adequado (suitable) e utilizável. O próprio modelo registra que as dimensões **se sobrepõem por desenho e não são ortogonais**: uma característica pode ter várias etiquetas. Cada entrada traz definição, apelidos, qualidades relacionadas, normas vinculadas, exemplos de requisitos e abordagens (táticas e padrões).

### Classificações transversais

| Eixo | Lados | Uso |
|---|---|---|
| Quando se manifesta | **execução** (observável com o sistema rodando) x **evolução** (observável só ao mudar, construir, testar, implantar) | Define como medir: execução por instrumentação e teste de carga/falha; evolução por esforço de mudança, tempo de ciclo, métricas estruturais |
| Onde se mede | **externa** (percebida pelo usuário ou operador) x **interna** (estrutura do código e do projeto) | A qualidade interna alta aumenta a velocidade de entrega de novas funções; é a causa das qualidades de evolução |
| Quem declara | **explícita** (declarada pelos interessados) x **implícita** (não escrita, mas exigida) | Implícitas costumam ser segurança, disponibilidade, privacidade, operabilidade; precisam ser extraídas por conhecimento de domínio |
| Alcance | do sistema inteiro x de uma parte (serviço, módulo, fluxo) | Em sistemas distribuídos, o atributo pode valer para uma parte e não para o todo |
| Natureza | atributo (grau) x restrição (sim/não) | Restrição não é otimizada; atributo é negociado |

Classificação de atributos comuns:

| Atributo | Execução | Evolução | Externo | Interno |
|---|---|---|---|---|
| desempenho, disponibilidade, confiabilidade, segurança, proteção, usabilidade | X | | X | |
| escalabilidade | X | (X) | X | |
| interoperabilidade | X | (X) | X | |
| modificabilidade, manutenibilidade | | X | | X |
| testabilidade, analisabilidade, modularidade | | X | | X |
| implantabilidade | | X | X (operador) | |
| portabilidade, instalabilidade | | X | X | |
| observabilidade, operabilidade | X | X | X (operador) | |
| eficiência de custo | X | X | X (negócio) | |

## Regras

1. **DEVE** adotar um modelo de qualidade como vocabulário do projeto e registrar qual (ISO/IEC 25010, FURPS+, características arquiteturais ou outro), na documentação de decisões. Porque: sem vocabulário único, o mesmo atributo recebe nomes diferentes por equipe e os requisitos ficam ambíguos.
2. **DEVE** tratar o modelo como checklist de levantamento, não como lista obrigatória. Porque: os modelos listam dezenas de itens; o objetivo é descobrir os poucos que dirigem o projeto (ver [Seleção dos atributos prioritários](./05-selecao-dos-atributos-prioritarios.md)).
3. **DEVE** definir cada atributo adotado em termos operacionais (estímulo, resposta, medida) antes de aceitá-lo como requisito. Porque: "o sistema deve ser escalável" não é verificável.
4. **DEVE** classificar cada atributo prioritário em execução ou evolução. Porque: define quando e como será medido e quem o verifica (teste de carga, revisão estrutural, métrica de entrega).
5. **DEVE** procurar ativamente atributos implícitos (segurança, privacidade, disponibilidade, operabilidade, implantabilidade, custo). Porque: ninguém os escreve, e a falta deles só aparece em produção.
6. **DEVERIA** registrar a correspondência entre o modelo adotado e o de normas ou clientes (tabela de mapeamento). Porque: auditorias, contratos e certificações usam vocabulário próprio.
7. **DEVERIA** declarar o alcance do atributo (sistema inteiro ou parte). Porque: disponibilidade de 99,99% do sistema não implica o mesmo valor para um relatório interno.
8. **EVITAR** inventar atributo novo quando um existente cobre o caso. Porque: cada atributo novo exige definição, cenário e dono; quando necessário, defina-o com estímulo, resposta e medida, como os existentes.
9. **EVITAR** tratar adequação funcional como atributo arquitetural. Porque: ela é quase ortogonal à estrutura; pertence à especificação funcional (ver [Fundamentos de requisitos](../01-fundamentos-de-requisitos.md)).
10. **EVITAR** assumir que a arquitetura entrega o atributo por si. Porque: a implementação pode destruí-lo; é preciso verificação contínua (ver [Cenários de atributos de qualidade](../03-cenarios-de-atributos-de-qualidade.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há norma, contrato ou auditoria que exige vocabulário normativo | Use ISO/IEC 25010 como modelo de referência e mapeie os atributos locais | Use o modelo mais leve que a equipe domine (características arquiteturais ou FURPS+) |
| O foco é levantar requisitos com negócio | Use FURPS+ ou domínios de negócio traduzidos em atributos | Use o modelo de características para decidir estrutura |
| O foco é decidir estilo e estrutura | Use características arquiteturais (operacional, estrutural, transversal) | Use o modelo normativo apenas para rastreabilidade |
| O sistema tem componentes com atributos diferentes | Declare o alcance por componente | Declare uma lista única para o sistema |
| Surge atributo que o modelo não cobre | Registre-o como atributo próprio com estímulo, resposta e medida | Mapeie-o para o mais próximo e anote a diferença |
| Dois modelos usam nomes distintos para o mesmo atributo | Fixe um nome canônico e liste os apelidos | Deixe o apelido apenas em tabela de mapeamento |

> Nota (posição minoritária): parte da literatura prefere "característica arquitetural" a "requisito não funcional" e a "atributo de qualidade", argumentando que "não funcional" é negativo e impreciso e que nem todo requisito desse tipo é qualidade. Outra parte nota que ISO 25010 inclui a adequação funcional entre as características, o que contradiz a ideia de qualidade como o que não é função. Este documento usa os termos como sinônimos práticos e restringe "característica arquitetural" ao subconjunto que influencia a estrutura.

## Checklist

**Ao planejar**

- [ ] O modelo de qualidade do projeto está escolhido e registrado.
- [ ] Há tabela de mapeamento entre o modelo local e o exigido por contrato ou norma.
- [ ] Cada atributo candidato está classificado (execução ou evolução; explícito ou implícito; alcance).
- [ ] Atributos de negócio (custo, prazo, vida útil, equipe) foram considerados junto aos técnicos.
- [ ] Os implícitos mais comuns (segurança, privacidade, disponibilidade, operabilidade, implantabilidade, custo) foram perguntados.

**Ao revisar**

- [ ] Nenhum atributo aparece sem definição operacional ou sem cenário associado.
- [ ] Atributos com o mesmo significado têm um nome canônico único.
- [ ] Atributos de adequação funcional não foram misturados aos drivers arquiteturais.
- [ ] O alcance (sistema ou parte) de cada atributo prioritário está explícito.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Requisito diz "rápido", "seguro", "escalável" sem medida | Reescreva como cenário com estímulo e medida (ver [Cenários](../03-cenarios-de-atributos-de-qualidade.md)) |
| Lista de 20 atributos, todos "alta prioridade" | Selecione os três a cinco dominantes ([Seleção](./05-selecao-dos-atributos-prioritarios.md)) |
| Cada equipe usa nome diferente para o mesmo atributo (resiliência, robustez, tolerância) | Fixe vocabulário e liste sinônimos |
| Modelo normativo copiado inteiro como lista de requisitos | Use como checklist de levantamento; mantenha só o que dirige decisões |
| Só atributos de execução são levantados | Inclua evolução (modificar, testar, implantar) e negócio (custo, prazo) |
| Atributo declarado do sistema inteiro quando só vale para um fluxo | Declare o alcance por componente |
| Qualidade tratada como fase final ("depois a gente otimiza") | Defina atributos no início; eles determinam estrutura que é cara de mudar depois |

## Exemplo agnóstico

Registro de vocabulário de qualidade do projeto (pseudo-esquema):

```
modelo_adotado: "ISO/IEC 25010:2023, usado como checklist"
mapeamento_local:
  "resiliência"        -> confiabilidade.tolerancia_a_falhas + confiabilidade.recuperabilidade
  "velocidade"         -> eficiencia_de_desempenho.comportamento_no_tempo
  "facilidade de mudar"-> manutenibilidade.modificabilidade
  "deploy sem susto"   -> (fora do modelo) implantabilidade  # atributo próprio
atributos_proprios:
  implantabilidade:
    definição: "alocar o sistema a um ambiente em tempo e esforço previsíveis, com reversão em esforço limitado"
    classe: evolução
    medida: "lead time de mudança; tempo de reversão"
classificação:
  disponibilidade:   {classe: execução, origem: explícita, alcance: "fluxo de pagamento"}
  privacidade:       {classe: execução, origem: implícita, alcance: "sistema"}
  modificabilidade:  {classe: evolução,  origem: explícita, alcance: "módulo de regras"}
```

## Referências

**Livros**

- Len Bass, Paul Clements, Rick Kazman, *Software Architecture in Practice*, 4ª ed., sumário (parte II, capítulos 3 a 14, incluindo "Working with Other Quality Attributes") — https://www.pearson.com/en-us/subject-catalog/p/software-architecture-in-practice/P200000000111/9780137468218 — embasa: lista de atributos tratados como capítulo (disponibilidade, implantabilidade, eficiência energética, integrabilidade, modificabilidade, desempenho, proteção, segurança, testabilidade, usabilidade) e a existência de método para atributos adicionais.
- Mark Richards, Neal Ford, *Fundamentals of Software Architecture*, prévia da editora com sumário (capítulos 4 e 5) — https://api.pageplace.de/preview/DT0400.9781492043423_A49444423/preview-9781492043423_A49444423.pdf — embasa: características arquiteturais como "-ilidades", critério de sucesso ortogonal à funcionalidade, organização operacional/estrutural/transversal. As listas completas de cada grupo vêm das notas de leitura abaixo.
- Bass, Clements, Kazman, *Software Architecture in Practice*, capítulo 4 (material de aula oficial do SEI) — https://people.computing.clemson.edu/~johnmc/courses/cpsc881/Chap04.pdf — embasa: quatro classes de qualidades, funcionalidade quase ortogonal à estrutura, "a arquitetura permite, não garante".

**Artigos/papers**

- Mario Barbacci, *Software Quality Attributes and Architecture Tradeoffs*, material do SEI (2003) — https://ewh.ieee.org/r2/southern_nj/BarbacciOct03.pdf — embasa: listas equivalentes de atributos (IEEE 1061, ISO 9126), comunidades com vocabulários próprios, valores de atributo não absolutos, definição de qualidade.

**Blogs**

- Notas de leitura sobre Richards e Ford, capítulos 4 e 5 — https://github.com/pkardas/notes/blob/master/books/fundamentals-of-architecture.md — embasa: listas de características operacionais, estruturais e transversais da 1ª edição.
- Wiki de arquitetura de software, "Architecture Characteristics" — https://synchronium.github.io/software-architecture-wiki/concepts/architecture-characteristics.html — embasa: três critérios para uma qualidade virar característica arquitetural.

**Sites/guias de referência**

- ISO/IEC 25010, iso25000.com — https://iso25000.com/index.php/en/iso-25000-standards/iso-25010 (e `?start=1`, `?start=2`, `?start=3`) — embasa: características e subcaracterísticas de adequação funcional, desempenho, compatibilidade, capacidade de interação, confiabilidade, segurança, manutenibilidade.
- Modelo de qualidade arc42, dimensões — https://quality.arc42.org/dimensions e https://quality.arc42.org/tag-flexible e https://quality.arc42.org/tag-safe — embasa: nove dimensões não ortogonais, definição de flexibilidade e de proteção (safety) da edição 2023 e a lista de subqualidades de proteção.
- Wikipedia, FURPS — https://en.wikipedia.org/wiki/FURPS — embasa: categorias do FURPS+ e origem.
- Wikipedia, ISO/IEC 25010 — https://en.wikipedia.org/wiki/ISO/IEC_25010 — embasa: mudanças da edição de 2011 em relação à ISO 9126 e a cadeia qualidade interna, externa e em uso.
- Wikipedia, List of system quality attributes — https://en.wikipedia.org/wiki/List_of_system_quality_attributes — embasa: sinônimos ("-ilidades"), subconjuntos usuais e a divisão atributos internos e externos.
- IEC Webstore, ISO/IEC 25019:2023 — https://webstore.iec.ch/en/publication/90105 — embasa: resumo oficial da norma, publicada em 24/11/2023, com modelo de qualidade em uso de três características (o resumo não traz os nomes).
- Modelo de qualidade arc42, ISO/IEC 25019 — https://quality.arc42.org/standards/iso-25019 — embasa: nomes e subcaracterísticas das três características de qualidade em uso e a saída do modelo da 25010:2011 (fonte secundária; o texto da norma não foi aberto).
- Edição 2023 de flexibilidade (adaptabilidade, escalabilidade, instalabilidade, substituibilidade): citada por conhecimento consolidado (não aberto), confirmada em parte pelas páginas do arc42 acima.
