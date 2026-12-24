---
assunto: arquitetura-e-estilos
topico: selecao-combinacao-e-evolucao-de-estilos
resumo: Como escolher o estilo de um sistema real a partir de atributos prioritários e fatores de contexto, começar pela opção mais simples, combinar estilos por eixo e por parte do sistema, preservar o caminho de evolução e reconhecer quando o estilo atual deixou de servir.
quando_ler: ao escolher o estilo de um sistema novo, ao propor ou rejeitar uma mudança de estilo (monolito para serviços, serviços para monolito, adoção de eventos, CQRS, sem servidor), ao revisar uma proposta arquitetural que parece copiada de outro contexto ou ao decidir se o estilo atual virou obstáculo.
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/02-arquitetura-em-camadas, arquitetura-e-estilos/03-arquitetura-hexagonal, arquitetura-e-estilos/04-arquiteturas-clean-e-onion, arquitetura-e-estilos/05-fatias-verticais, arquitetura-e-estilos/06-padroes-de-apresentacao, arquitetura-e-estilos/07-monolito-modular, arquitetura-e-estilos/08-arquitetura-baseada-em-servicos-e-soa, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/10-granularidade-de-servicos-e-monolito-distribuido, arquitetura-e-estilos/11-dados-em-arquiteturas-de-servicos, arquitetura-e-estilos/12-interacao-entre-servicos-orquestracao-e-coreografia, arquitetura-e-estilos/13-decomposicao-de-monolito-em-servicos, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos, arquitetura-e-estilos/15-cqrs, arquitetura-e-estilos/16-event-sourcing, arquitetura-e-estilos/17-estilo-pipeline, arquitetura-e-estilos/18-microkernel-e-plug-ins, arquitetura-e-estilos/19-arquitetura-sem-servidor, arquitetura-e-estilos/20-arquitetura-baseada-em-espaco, planejamento-e-requisitos, decisoes-e-documentacao, sociotecnico, custo-e-eficiencia, observabilidade-e-operacao, entrega-continua, sistemas-distribuidos-e-consistencia]
---
# Seleção, combinação e evolução de estilos

## Conceitos

### O que é selecionar um estilo
Um estilo arquitetural é uma família de arquiteturas que compartilham restrições: quais elementos existem e quais relações entre eles são permitidas. As propriedades desejáveis (implantação independente, isolamento de falhas, simplicidade) emergem da obediência às restrições; quem adota o nome do estilo sem aceitar as restrições paga o custo e não recebe o benefício. Selecionar é escolher o conjunto de restrições cujos benefícios superam os custos **para este sistema, esta equipe e este momento**. Não existe estilo melhor em abstrato: todo estilo favorece algumas características e sacrifica outras ([fundamentos](./01-fundamentos-de-estilos-arquiteturais.md)).

Este tópico trata da aplicação do catálogo. O método de análise de trade-offs, a priorização de atributos de qualidade e a reversibilidade de decisões estão em [planejamento-e-requisitos](../planejamento-e-requisitos/); o registro da decisão e as verificações automáticas de aderência estão em [decisoes-e-documentacao](../decisoes-e-documentacao/).

### Três eixos independentes
Os estilos do catálogo não competem todos entre si; pertencem a eixos diferentes e se combinam:

| Eixo | Pergunta que responde | Estilos que ocupam o eixo |
|---|---|---|
| **Topologia de implantação** | Em quantas unidades implantáveis o sistema se divide e como elas se relacionam? | [monolito modular](./07-monolito-modular.md), [baseada em serviços](./08-arquitetura-baseada-em-servicos-e-soa.md), [microsserviços](./09-microsservicos.md), [sem servidor](./19-arquitetura-sem-servidor.md), [baseada em espaço](./20-arquitetura-baseada-em-espaco.md) |
| **Estrutura interna** de cada unidade | Como o código de uma unidade é organizado e onde ficam as dependências? | [camadas](./02-arquitetura-em-camadas.md), [hexagonal](./03-arquitetura-hexagonal.md), [clean/onion](./04-arquiteturas-clean-e-onion.md), [fatias verticais](./05-fatias-verticais.md), [pipeline](./17-estilo-pipeline.md), [microkernel](./18-microkernel-e-plug-ins.md), [apresentação](./06-padroes-de-apresentacao/INDICE.md) |
| **Interação e dados** | Como as partes se comunicam e como o estado é lido e gravado? | [orientada a eventos](./14-arquitetura-orientada-a-eventos/INDICE.md), [CQRS](./15-cqrs.md), [event sourcing](./16-event-sourcing/INDICE.md), [orquestração e coreografia](./12-interacao-entre-servicos-orquestracao-e-coreografia.md), [propriedade de dados](./11-dados-em-arquiteturas-de-servicos.md) |

Consequência prática: "monolito ou microsserviços?" responde só ao primeiro eixo. A escolha completa de um sistema real é uma tupla (topologia, estrutura interna por parte, modelo de interação por fronteira), e cada parte do sistema pode ter uma tupla diferente.

### Comparação lado a lado (qualitativa)
Leitura: "favorece" são características que o estilo entrega quando aplicado com disciplina; "sacrifica" são as que ele piora ou torna caras. O custo operacional é relativo ao monolito modular. A tabela é ponto de partida; os fatores de contexto abaixo podem inverter a conclusão.

| Estilo | Favorece | Sacrifica | Custo operacional e de equipe | Encaixe típico |
|---|---|---|---|---|
| Camadas | simplicidade, custo baixo, familiaridade, separação técnica | agilidade de mudança por funcionalidade, escalabilidade seletiva | baixo | domínio simples, equipe pequena, prazo curto |
| Monolito modular | simplicidade operacional, mudança coordenada, desempenho de chamada local, base evolutiva | escala e implantação independentes por módulo, isolamento de falhas | baixo | ponto de partida para a maioria dos sistemas |
| Baseada em serviços (poucos serviços de domínio) | implantação independente de grandes blocos, isolamento parcial, custo moderado | autonomia fina, escala muito seletiva | médio | domínio com áreas distintas e dados ainda acoplados |
| Microsserviços | implantação, escala e evolução independentes por capacidade; autonomia de equipes; isolamento de falhas | simplicidade, consistência forte, latência, depuração, custo operacional | alto | domínio complexo e volátil, muitas equipes, plataforma madura |
| Orientada a eventos | desacoplamento temporal, reatividade, escala de processamento, extensibilidade | previsibilidade do fluxo, consistência imediata, rastreabilidade | médio a alto | integração assíncrona, fluxos reativos, alto volume |
| CQRS | desempenho e modelo distintos para leitura e escrita | simplicidade, consistência imediata entre modelos | médio | cargas de leitura e escrita muito assimétricas |
| Event sourcing | histórico completo, auditoria, reconstrução de estado | simplicidade de consulta e de evolução de esquema de eventos | alto | domínios em que o histórico é o próprio requisito |
| Pipeline | clareza de fluxo, composição, testabilidade de etapas | interatividade, baixa latência por requisição | baixo a médio | transformação sequencial de dados |
| Microkernel | extensibilidade, personalização por cliente ou regra | desempenho, simplicidade de contrato do núcleo | médio | produto configurável com variações estáveis de comportamento |
| Sem servidor | escala sob demanda, custo proporcional ao uso, menos operação de infraestrutura | controle de latência fria, portabilidade, depuração local, execução longa | médio (operação diferente) | carga irregular, tarefas curtas, periferia do sistema |
| Baseada em espaço | elasticidade extrema, remoção do banco como gargalo de escala | consistência forte, simplicidade, custo de memória | alto | picos imprevisíveis e muito altos com dados em memória |

> Nota: as fontes avaliam estilos por características (por exemplo, em escalas de fraco a forte). Este tópico não reproduz notas numéricas porque dependem de edição, hipóteses e contexto; use a tabela como hipótese a validar contra o seu conjunto de atributos prioritários.

### Fatores de contexto que pesam mais que a teoria do estilo
As características teóricas de um estilo supõem que o contexto o sustenta. Em decisões reais os seguintes fatores costumam dominar:

| Fator | Pergunta | Empurra para |
|---|---|---|
| Complexidade do domínio | Um monolito bem modularizado consegue conter a complexidade? | sim: monolito modular; não: dividir em unidades independentes |
| Atributos prioritários | Quais 3 a 5 características decidem o sucesso e quais são só desejáveis? | escolher pelo que é crítico, não pelo que é "bom ter" |
| Incerteza e conhecimento do domínio | As fronteiras de negócio já se mostraram estáveis? | fronteiras incertas: manter juntas e reversíveis |
| Acoplamento de dados e transações | Operações precisam ser atômicas entre as áreas? | sim: manter na mesma unidade; não: separar é viável |
| Isolamento exigido | Há requisito regulatório, de segurança ou de falha que exige separar dados ou execução? | separar apenas o que o requisito cobra |
| Tamanho e distribuição da equipe | Quantas equipes mudam o sistema em paralelo e com que frequência de contenção? | equipe única: unidade única; muitas equipes em conflito: separar |
| Maturidade e habilidades | A equipe domina sistemas distribuídos, mensageria, automação de implantação? | falta de domínio: opção mais simples |
| Capacidade operacional | Existem implantação automatizada, observabilidade distribuída e plantão? | sem isso, evitar topologias com muitas unidades |
| Prazo e orçamento | Qual o custo de tempo até a primeira entrega útil? | time to market apertado: menos peças móveis |
| Perfil de carga | A carga é uniforme ou há componentes com escala muito diferente? | escala heterogênea: isolar o componente quente |

Equipe, comunicação com especialistas do domínio e maturidade operacional costumam pesar mais no resultado do que a escolha de estilo em si. O alinhamento entre estrutura de times e estrutura do software, e o custo de infraestrutura por estilo, estão em [sociotecnico](../sociotecnico/) e [custo-e-eficiencia](../custo-e-eficiencia/).

### Começar simples
Dois argumentos sustentam preferir a opção mais simples até haver evidência contrária:

1. **Custo da distribuição (prêmio).** Cada unidade implantável adicional traz chamadas remotas que falham e demoram, consistência eventual, implantação automatizada obrigatória, observabilidade distribuída e versionamento de contratos. Esse custo só se paga quando a complexidade do sistema o supera.
2. **Fronteiras desconhecidas.** Fronteiras de serviço são difíceis de mudar; mover funcionalidade entre serviços custa muito mais que refatorar dentro de um monolito. Quem decide fronteiras antes de conhecer o domínio as decide errado e as congela.

O mesmo raciocínio vale fora da topologia: cada tecnologia, paradigma ou estilo novo gasta uma quantidade limitada de "capacidade de inovação" da equipe, que deveria ser reservada ao que diferencia o produto. A opção "entediante" tem modos de falha conhecidos e documentados.

### Estilo híbrido
Um sistema híbrido combina estilos de eixos diferentes ou usa estilos diferentes em partes diferentes. É o caso normal, não a exceção: um núcleo de domínio em monolito modular com estrutura hexagonal, uma extração de alto volume como serviço independente, um fluxo de ingestão em pipeline sobre eventos, um módulo configurável em microkernel. A regra de projeto é que cada parte use o estilo que **ela** justifica, e que as fronteiras entre estilos sejam contratos explícitos.

## Regras

### Processo de seleção

1. **DEVE** partir de um conjunto curto (3 a 5) de atributos prioritários já definidos e ordenados, e de restrições de contexto declaradas (equipe, operação, prazo, orçamento, regulação). Porque: sem critério explícito a escolha vira preferência, moda ou hábito.
2. **DEVE** tratar a escolha como trade-off e registrar o que se sacrifica, não só o que se ganha. Porque: todo estilo sacrifica algo; um benefício listado sem custo indica análise incompleta.
3. **DEVE** escolher por eixo (topologia, estrutura interna, interação e dados) e por parte do sistema, não "um estilo para tudo". Porque: partes diferentes têm atributos e incertezas diferentes.
4. **DEVE** eliminar primeiro as opções que violam uma restrição inegociável (por exemplo, atomicidade entre áreas, isolamento regulatório, capacidade operacional inexistente) e só depois comparar as restantes. Porque: pontuação ponderada esconde falhas eliminatórias.
5. **DEVERIA** orientar o esforço de arquitetura pelo risco: identificar os riscos mais prováveis de fazer o projeto falhar e adotar apenas as técnicas e os estilos que os mitigam. Porque: arquitetura além do necessário é custo; abaixo do necessário é dívida.
6. **DEVERIA** escolher a opção mais simples que atenda aos atributos prioritários atuais e documentar o que faria mudar a escolha. Porque: complexidade adotada cedo é paga todos os dias; a evidência de que ela é necessária aparece depois.
7. **DEVERIA** validar a hipótese do estilo com um recorte fino e real (um fluxo ponta a ponta) antes de comprometer o sistema inteiro. Porque: o custo oculto de um estilo (operação, consistência, depuração) só aparece em execução.
8. **DEVE** reavaliar a escolha quando uma variável de contexto mudar de forma material (tamanho da equipe, carga, requisito, domínio conhecido). Porque: a análise de trade-offs vale para o contexto em que foi feita.

### Começar simples

9. **DEVE** adotar por padrão um monolito modular (unidade única de implantação com módulos de fronteira nítida) para sistema novo ou de domínio ainda em descoberta. Porque: entrega mais rápido, custa menos para operar e deixa as fronteiras amadurecerem antes de virarem contratos de rede.
10. **DEVE** justificar por evidência a passagem a uma topologia com mais unidades implantáveis: necessidade de escala heterogênea, contenção real entre equipes, requisitos de implantação ou isolamento independentes, tecnologias distintas por parte. Porque: o prêmio de distribuição é certo; o benefício só existe se houver o problema que ele resolve.
11. **DEVE** medir antes de distribuir por desempenho: comparar com uma implementação simples e eficiente em uma única máquina e distribuir apenas se a carga ou os requisitos de disponibilidade de fato não couberem. Porque: sistemas distribuídos escalam bem em curva e mal em tempo absoluto quando a linha de base é fraca.
12. **EVITAR** modularidade só por convenção em monolito sem verificação automática das dependências. Porque: sem imposição, atalhos corroem as fronteiras e o monolito vira massa de código acoplada que não se divide nem se evolui.
13. **DEVERIA** aceitar que o estilo inicial pode ser sacrificial (planejado para ser substituído em partes) desde que a modularidade interna seja mantida. Porque: substituir módulos é barato quando as fronteiras existem; qualidade interna sacrificada cobra juros mais rápido que a substituição.

### Combinação e estilos distintos por parte

14. **DEVE** definir para cada parte quatro coisas: o estilo da topologia, o estilo interno, o modelo de interação nas fronteiras e o modelo de dados. Porque: isso evita que um estilo escolhido para uma parte se espalhe por inércia às outras.
15. **DEVE** expor entre partes de estilos diferentes apenas contratos explícitos (interface, evento, mensagem), nunca a estrutura interna. Porque: o estilo interno é detalhe da parte e precisa poder mudar sem arrastar os vizinhos.
16. **DEVERIA** usar estrutura interna pesada (hexagonal, clean) apenas onde há lógica de domínio rica e variação de infraestrutura a isolar; em partes de cadastro simples usar camadas finas ou fatias verticais. Porque: cerimônia sem problema a resolver é custo de manutenção.
17. **DEVERIA** limitar o número de estilos distintos em uso e tratar cada estilo adicional como gasto de capacidade da equipe. Porque: cada estilo exige competência, ferramenta, padrão de teste e prática de operação próprios.
18. **DEVERIA** aplicar CQRS, event sourcing, baseada em espaço, sem servidor e microkernel apenas na parte que tem o problema específico que esses estilos resolvem (assimetria de leitura e escrita, histórico como requisito, pico extremo, carga irregular, variação por cliente). Porque: são estilos de parte, raramente de sistema inteiro.
19. **EVITAR** combinar estilos cujas restrições se contradizem sem um mecanismo explícito de reconciliação (ver "Combinações" em Decisões). Porque: a soma costuma gerar complexidade sem o benefício de nenhum dos dois.

### Preservar a evolução

20. **DEVE** manter fronteiras de módulo com interface pública explícita, dependências sem ciclos e verificação automática dessas regras desde o primeiro dia. Porque: são o único ativo que torna a divisão futura uma extração, não uma reescrita.
21. **DEVE** manter a propriedade de dados por módulo (cada módulo é o único que escreve em suas estruturas; sem junções nem chaves estrangeiras entre módulos; acesso a dados alheios pela interface do dono). Porque: dados compartilhados são o principal obstáculo à separação posterior.
22. **DEVERIA** manter uma transação local por operação enquanto os módulos compartilham o banco e não há extração planejada ([monolito modular](./07-monolito-modular.md), regra 21, exceção registrada de [agregados](../design-de-codigo/13-agregados.md), regra 16); quando um módulo vira candidato concreto a serviço, redesenhar antes da extração os fluxos que o cruzam, para transações por módulo com passos repetíveis. Porque: a transação que cruza módulos é barata enquanto há um banco só e vira o principal obstáculo na hora de extrair.
23. **DEVERIA** usar identificadores independentes de localização e de tabela, e contratos versionáveis entre módulos. Porque: permitem trocar chamada local por remota sem reescrever consumidores.
24. **DEVERIA** construir cedo o que é barato e útil em qualquer topologia: implantação automatizada, correlação de requisições e métricas por módulo. Porque: são pré-requisitos de qualquer divisão e de qualquer diagnóstico.
25. **EVITAR** montar antecipadamente a infraestrutura de distribuição (malha de comunicação, orquestração, mensageria completa) "para quando precisar". Porque: o custo é imediato e a necessidade é hipotética; o que se preserva é a fronteira, não a infraestrutura.
26. **DEVE** tratar a evolução entre estilos como migração incremental com o sistema entregando valor, não como reescrita total. A mecânica está em [decomposição de monolito em serviços](./13-decomposicao-de-monolito-em-servicos.md). Porque: reescritas totais acumulam risco e atrasam a validação.

### Sinais de que o estilo deixou de servir

27. **DEVE** definir, junto com a escolha, os sinais mensuráveis que indicariam o esgotamento do estilo ("gatilhos"), e observá-los. Porque: sem gatilho a mudança acontece tarde (por crise) ou cedo (por moda).
28. **DEVE** tratar a decisão de sair de um estilo com o mesmo rigor da de entrar, inclusive no sentido inverso (consolidar serviços finos demais em unidades maiores). Porque: a granularidade excessiva é tão real quanto o monolito grande demais ([granularidade](./10-granularidade-de-servicos-e-monolito-distribuido.md)).

## Decisões

### Escolha da topologia

| Se | Faça | Senão |
|---|---|---|
| Domínio em descoberta, equipe única ou pequena, prazo curto | Monolito modular com verificação de fronteiras | Avance na linha abaixo se houver evidência de limite real |
| Um ou poucos blocos de domínio têm ciclo de implantação, escala ou isolamento distintos; dados ainda acoplados | Baseada em serviços: poucas unidades grandes, bancos compartilhados ou por esquema separado | Mantenha o monolito modular |
| Domínio complexo e volátil, muitas equipes com contenção real, escala heterogênea, plataforma de entrega e observabilidade maduras | Microsserviços por capacidade, fronteiras já estabilizadas | Baseada em serviços; reavalie quando a maturidade crescer |
| Maioria das mudanças atravessa várias unidades | Consolide as unidades acopladas (a granularidade está errada) | Mantenha |
| Carga irregular, tarefas curtas e sem estado, pouca operação desejada | Sem servidor para essa parte (periferia, tarefas assíncronas) | Container ou processo tradicional |
| Pico extremamente alto e imprevisível em dados que cabem em memória, banco vira o gargalo | Baseada em espaço na parte quente | Cache e réplicas de leitura em estilo mais simples primeiro |
| Fluxo é transformação sequencial de dados | Pipeline dentro da unidade responsável | Camadas |
| Produto com variações estáveis por cliente ou por regra | Microkernel no módulo configurável | Parâmetros e regras em dados |

### Escolha do modelo de interação e de dados

| Se | Faça | Senão |
|---|---|---|
| Interações exigem resposta imediata e consistência forte, poucas partes | Chamada síncrona local ou remota, transação local | Avalie assíncrono para o que tolera atraso |
| Trabalho pesado ou lento não deve bloquear a requisição | Fila e processo de trabalho (assíncrono) | Síncrono |
| Várias partes reagem a fatos do negócio e a lista de reações cresce | Eventos publicados pelo dono do fato | Chamada direta, enquanto houver um ou dois consumidores |
| Leitura e escrita têm formas e cargas muito diferentes | CQRS na parte afetada, com modelo de leitura derivado | Um único modelo |
| O histórico completo de mudanças é requisito do domínio (auditoria, reconstrução) | Event sourcing só nos agregados que precisam | Tabela de estado com trilha de auditoria |
| Fluxo entre serviços é complexo, com compensação e regras de erro | Orquestração explícita | Coreografia para fluxos curtos e estáveis |

### Combinações

| Combinação | Avaliação | Condição ou correção |
|---|---|---|
| Monolito modular + hexagonal ou fatias verticais por módulo | Funciona bem | Estrutura interna proporcional à complexidade do módulo |
| Baseada em serviços + um ou dois microsserviços extraídos nos pontos quentes | Funciona bem (caminho comum) | Extração guiada por gatilho mensurável |
| Microsserviços + eventos para integração | Funciona bem | Contratos de evento versionados e idempotência dos consumidores |
| Orientada a eventos + CQRS na parte de leitura pesada | Funciona bem | Aceitar defasagem entre modelos e comunicá-la |
| Núcleo estável + microkernel para variações | Funciona bem | Contrato de extensão pequeno e versionado |
| Sistema principal + sem servidor na periferia (tarefas, integrações) | Funciona bem | Evitar cadeias síncronas longas entre funções |
| Microsserviços com banco compartilhado | Se sabotam | É um monolito distribuído: custo de rede sem autonomia. Separar dados ou consolidar |
| Microsserviços por camada técnica (um serviço de interface, um de regras, um de dados) | Se sabotam | Toda funcionalidade atravessa todos os serviços. Reparticionar por capacidade de negócio |
| Event sourcing e CQRS em todo o sistema | Se sabotam | Custo de esquema de eventos e consistência eventual em domínios que não precisam de histórico. Restringir às partes com o requisito |
| Orientada a eventos usada como chamada remota disfarçada (evento que exige resposta imediata) | Se sabotam | Acoplamento temporal oculto. Usar chamada síncrona explícita ou redesenhar o fluxo |
| Baseada em espaço com exigência de consistência forte entre as partes | Se sabotam | O estilo troca consistência imediata por elasticidade. Isolar a parte que aceita isso |
| Sem servidor com chamadas síncronas encadeadas e latência crítica | Se sabotam | Latência fria soma em cadeia. Consolidar em uma unidade ou tornar assíncrono |
| Hexagonal completa em módulos de cadastro simples | Cerimônia sem benefício | Camadas finas ou fatias verticais |

### Quando mudar de estilo (gatilhos)

| Sinal em produção ou no desenvolvimento | Leitura | Ação |
|---|---|---|
| Uma unidade de trabalho típica altera muitos módulos ou serviços, e as mesmas unidades mudam sempre juntas | Fronteiras erradas (acoplamento de mudança) | Redesenhar fronteiras ou consolidar; não dividir mais |
| Fila de implantação, conflitos de integração e janelas de release coordenadas crescem com o tamanho da equipe | Contenção entre equipes na unidade única | Separar por capacidade de negócio, começando pela parte de maior contenção |
| Um componente determina o custo de escala de todo o sistema | Escala heterogênea | Isolar esse componente (extração ou estilo próprio) |
| Requisitos de disponibilidade ou segurança diferentes entre áreas exigem isolamento que a unidade única não dá | Necessidade de isolamento | Separar a parte, com dados próprios |
| Muitas chamadas síncronas entre serviços, latência em cadeia, incidentes que atravessam serviços | Granularidade fina demais ou acoplamento | Consolidar serviços ou tornar interações assíncronas |
| A maior parte do tempo da equipe vai para plataforma, depuração distribuída e consistência, não para o produto | Prêmio de distribuição acima do benefício | Consolidar; reavaliar o estilo |
| Verificações de fronteira falham com frequência crescente e desvios são "temporários" permanentes | Disciplina de modularidade falhou | Reforçar imposição ou aceitar fronteira física |
| Estilo adotado para um atributo que nunca foi medido como problema | Adoção sem evidência | Medir; reverter se o ganho não existir |

> Nota (posição minoritária): uma corrente defende começar já com partes separadas e independentes (não necessariamente muito pequenas), com o argumento de que dividir um monolito depois é muito difícil porque o acoplamento por bibliotecas compartilhadas, modelo de domínio e transações se acumula, e que a disciplina de modularidade em monolito raramente se sustenta. Ela se aplica melhor quando o domínio já é conhecido (por exemplo, a segunda versão de um sistema existente), quando o sistema é grande e quando a equipe já tem experiência com sistemas distribuídos. A posição dominante, adotada aqui, é começar por monolito modular e separar com evidência; a corrente minoritária é útil como critério de exceção: se as três condições acima valem, partes separadas desde o início podem ser a opção mais barata. Mesmo os defensores das duas correntes admitem que a evidência empírica é escassa e que a decisão depende do contexto.

## Checklist

**Ao planejar**

- [ ] Os 3 a 5 atributos prioritários estão ordenados e há pelo menos uma restrição eliminatória declarada?
- [ ] Os fatores de contexto (domínio, incerteza, equipe, maturidade, capacidade operacional, dados, prazo) foram avaliados e registrados?
- [ ] A opção mais simples que atende aos atributos atuais foi identificada e, se foi rejeitada, há evidência registrada?
- [ ] O estilo foi escolhido por eixo (topologia, estrutura interna, interação e dados) e por parte?
- [ ] Cada estilo adotado resolve um problema nomeado do sistema, e não só "boa prática"?
- [ ] O custo de cada estilo (operação, competência, consistência, depuração) foi estimado e há capacidade para pagá-lo?
- [ ] Foram definidos os gatilhos mensuráveis que indicam a necessidade de mudar de estilo?
- [ ] As fronteiras entre partes de estilos distintos são contratos explícitos?
- [ ] Os dados por módulo têm dono único e as transações entre módulos estão registradas como exceção, sem envolver módulo candidato a serviço?
- [ ] A decisão e os trade-offs foram registrados conforme [decisoes-e-documentacao](../decisoes-e-documentacao/)?

**Ao revisar**

- [ ] A proposta se apoia em requisitos e restrições do sistema, não em casos de organizações de escala ou contexto muito diferentes?
- [ ] Existe verificação automática das dependências entre módulos ou serviços?
- [ ] Há estilos adotados cujo problema correspondente nunca foi observado?
- [ ] As unidades implantáveis mudam de forma independente na prática, ou mudam sempre juntas?
- [ ] Algum estilo foi adotado integralmente quando só uma parte do sistema precisava dele?
- [ ] Os sinais de esgotamento foram medidos neste ciclo (acoplamento de mudança, contenção, latência em cadeia, tempo em plataforma)?
- [ ] A migração proposta é incremental, com o sistema entregando valor e plano de retorno?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Arquitetura guiada por currículo: estilos e tecnologias escolhidos por interesse de quem decide, sem problema nomeado | Exigir o atributo ou risco que cada escolha atende; trocar por opção mais simples se não houver |
| Cópia de organizações de escala muito diferente: mesma topologia de empresas com centenas de equipes em um sistema de uma equipe | Reconstruir a decisão a partir do contexto próprio (equipe, carga, operação) |
| Adoção integral de um estilo por dogma: toda funcionalidade em CQRS, todo serviço em hexagonal, tudo por eventos | Aplicar o estilo só onde resolve um problema; usar camadas finas no restante |
| Microsserviços desde o primeiro dia em domínio desconhecido | Começar por monolito modular; separar quando as fronteiras estabilizarem |
| Monolito sem modularidade imposta ("depois a gente separa") | Introduzir fronteiras e verificação automática agora; sem isso a divisão futura não é viável |
| Monolito distribuído: serviços que implantam e mudam juntos, com banco compartilhado | Consolidar ou separar dados de fato ([granularidade](./10-granularidade-de-servicos-e-monolito-distribuido.md)) |
| Escala "por precaução": distribuir por desempenho sem linha de base simples em máquina única | Medir primeiro; distribuir só quando a carga exigir |
| Cada equipe escolhe estilo e tecnologia livremente, sem custo de organização considerado | Limitar o conjunto de estilos e tecnologias; exceção com justificativa |
| Estilo mantido por inércia depois que os gatilhos dispararam | Reavaliar a cada ciclo contra os sinais definidos |
| Reescrita total para "trocar de estilo" | Migração incremental por parte, com coexistência |
| Decisão tomada uma vez e nunca revisada | Revisar quando uma variável de contexto mudar; registrar a revisão |
| Comparar estilos só pelas características teóricas, ignorando equipe e capacidade operacional | Avaliar os fatores de contexto como critérios de primeira classe |

## Exemplo agnóstico

Procedimento de decisão (pseudocódigo) e registro resultante para um sistema fictício de gestão de pedidos.

```
# entrada
atributos_prioritarios = [tempo_de_entrega_de_mudanca, consistencia_de_pedidos, custo_operacional]
contexto = {
  equipes: 1 (6 pessoas),
  maturidade_operacional: "implantação manual parcial, sem observabilidade distribuída",
  dominio: "pedidos bem conhecido; catálogo e promoções ainda em descoberta",
  carga: "uniforme, com pico sazonal 5x só em consulta de catálogo"
}

# 1. eliminar
para cada estilo_topologia em [monolito_modular, baseada_em_servicos, microsservicos, sem_servidor, espaco]:
  se viola(estilo_topologia, restricoes_eliminatorias):   # ex.: consistência forte em pedidos, sem capacidade operacional
    eliminar(estilo_topologia)
# resultado: microsservicos eliminado (operação e atomicidade); espaco eliminado (consistência)

# 2. escolher a mais simples que atende
topologia = o mais simples dentre os restantes que atende atributos_prioritarios   # monolito_modular

# 3. escolher por parte
partes = {
  pedidos:   { interno: hexagonal,        dados: "esquema próprio, transação local" },
  catalogo:  { interno: camadas_finas,    dados: "esquema próprio",
               leitura: "modelo de leitura derivado + cache"  },    # pico sazonal só na leitura
  promocoes: { interno: microkernel,      dados: "regras como dados" },   # variação estável por campanha
  notificacoes: { interno: pipeline,      interacao: eventos_do_dominio }
}

# 4. fronteiras e verificações
regra_automatica: "módulo só depende da interface pública de outro; sem ciclos; sem leitura de esquema alheio"
interacao_entre_modulos: "chamada local via interface; eventos de domínio para notificações"

# 5. gatilhos (registrados com a decisão)
gatilhos = [
  "tempo de fila de implantação > meta por 3 ciclos seguidos com 3+ equipes em contenção",   # limiares a calibrar
  "consulta de catálogo responde por parcela dominante do custo de escala",                  # candidato à extração
  "unidades de trabalho alteram, em média, mais de 1 módulo em parcela crescente das mudanças"  # fronteira errada
]

# 6. caminho de evolução previsto (sem construir agora)
se gatilho_catalogo dispara: extrair catalogo como unidade própria; dados já têm dono único, interface já existe
se gatilho_contencao dispara: separar por capacidade de negócio, começando pelo módulo de maior contenção
se serviços extraídos mudam sempre juntos: reconsolidar
```

Registro da decisão (resumo):
```
Decisão: topologia = monolito modular; estilos internos por parte conforme acima.
Sacrificado: escala e implantação independentes por módulo; isolamento de falha entre módulos.
Motivo: equipe única, operação pouco madura, domínio de catálogo ainda incerto, consistência forte em pedidos.
Revisar quando: algum gatilho disparar ou a equipe, a carga ou os requisitos mudarem materialmente.
```

## Referências

**Livros**

- Mark Richards, Neal Ford, *Fundamentals of Software Architecture* (2ª ed.), capítulo "Choosing the Appropriate Architecture Style" (não aberto: citado por conhecimento consolidado) — embasa: escolha de estilo a partir de características, domínio, dados e contexto organizacional; estrutura comum dos capítulos de estilo na 2ª edição confirmada pela conversa dos autores listada em Sites/guias.
- Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani, *Software Architecture: The Hard Parts* — resumo por capítulo — https://danlebrero.com/2022/03/30/software-architecture-the-hard-parts-book-summary/ — embasa: razões para dividir (time to market, escala, disponibilidade, tolerância a falhas) e razões para manter junto (transações, fluxo, dados e código compartilhado), "desintegradores" e "integradores", acoplamento como fator decisivo, método de trade-offs em três passos.
- George Fairbanks, *Just Enough Software Architecture: A Risk-Driven Approach* — trecho oficial e entrevista — https://www.infoq.com/articles/fairbanks-jesa — embasa: modelo guiado por risco, estilos como técnicas candidatas que mitigam riscos específicos, pouca arquitetura quando não há riscos relevantes.

**Artigos/papers**

- Frank McSherry, Michael Isard, Derek G. Murray, "Scalability! But at what COST?" (HotOS 2015) — resumo do artigo — https://usenix.org/conference/hotos15/workshop-program/presentation/mcsherry — embasa: a métrica COST (configuração necessária para superar uma implementação eficiente de uma única linha de execução).
- Discussão do artigo em grupo de leitura — https://dsrg.pdos.csail.mit.edu/2016/06/26/scalability-cost — embasa: escalabilidade isolada engana, comparar com linha de base simples em máquina única, e a exceção de cargas com muitos leitores concorrentes e metas de latência estritas.

**Blogs**

- Martin Fowler, "MonolithFirst" — https://martinfowler.com/bliki/MonolithFirst.html — embasa: começar por monolito, fronteiras difíceis de acertar cedo, contra-argumento da equipe experiente, monolito possivelmente sacrificial.
- Martin Fowler, "MicroservicePremium" — https://martinfowler.com/bliki/MicroservicePremium.html — embasa: prêmio de produtividade só se paga com complexidade suficiente; fatores que justificam microsserviços.
- Martin Fowler, "Microservice Trade-Offs" — https://martinfowler.com/articles/microservice-trade-offs.html — embasa: custos de distribuição, consistência eventual e operação; benefícios de fronteiras fortes; fatores humanos pesam mais que a escolha de estilo; monolito e microsserviços como regiões de um espaço de projeto.
- Martin Fowler, "Sacrificial Architecture" — https://martinfowler.com/bliki/SacrificialArchitecture.html — embasa: planejar substituição por partes, manter modularidade, risco de microsserviços como escolha descartável.
- Stefan Tilkov, "Don't start with a monolith" — https://martinfowler.com/articles/dont-start-monolith.html — embasa: nota minoritária (dividir depois é muito difícil; partes independentes desde o início quando o domínio é conhecido).
- Dan McKinley, "Choose Boring Technology" — https://boringtechnology.club/ — embasa: capacidade limitada de inovação, desconhecidos desconhecidos, custo contínuo de operar tecnologia nova, conjunto mínimo de tecnologias.
- Gregor Hohpe, "Gregor's Law" — https://architectelevator.com/gregors-law — embasa: complexidade como punição da incapacidade de decidir; manter opções abertas tem custo e deve ser equilibrado.
- Thoughtworks, "Modular monolith: a better way to build software" — https://www.thoughtworks.com/insights/blog/microservices/modular-monolith-better-way-build-software — embasa: quando escolher o monolito modular e sinais para evoluir a microsserviços.

**Sites/guias de referência**

- Microsoft Azure Architecture Center, "Architecture styles" — https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/ — embasa: estilo como conjunto de restrições, tabela de estilos por tipo de domínio, escolha guiada por atributos priorizados, revisão contínua e relaxar restrições em vez de buscar pureza.
- Microsoft Azure Architecture Center, "Microservices architecture style" — https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/microservices — embasa: benefícios, desafios (complexidade, consistência, gestão, habilidades) e antipadrões como domínio mal compreendido e dados compartilhados.
- Thoughtworks, conversa com Neal Ford e Mark Richards sobre a 2ª edição de *Fundamentals of Software Architecture* — https://www.thoughtworks.com/insights/podcasts/technology-podcasts/three-new-fallacies-distributed-computing — embasa: escolher estilos a partir de características, monolito modular como etapa ou destino, e reavaliar decisões porque a análise de trade-offs não se faz uma única vez.
