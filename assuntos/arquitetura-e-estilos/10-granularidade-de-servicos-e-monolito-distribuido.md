---
assunto: arquitetura-e-estilos
topico: granularidade-de-servicos-e-monolito-distribuido
resumo: Como decidir o tamanho e a fronteira de um serviço (forças que separam e forças que juntam), por que decompor por entidade ou por camada técnica produz acoplamento, e como reconhecer, medir e desfazer um monolito distribuído, inclusive fundindo serviços.
quando_ler: ao desenhar ou rever os cortes de um sistema em serviços, ao decidir se divide ou funde serviços, ao ver implantações coordenadas, mudanças que atravessam vários serviços ou cadeias longas de chamadas síncronas
relacionados: [arquitetura-e-estilos/07-monolito-modular, arquitetura-e-estilos/08-arquitetura-baseada-em-servicos-e-soa, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/11-dados-em-arquiteturas-de-servicos, arquitetura-e-estilos/12-interacao-entre-servicos-orquestracao-e-coreografia, arquitetura-e-estilos/13-decomposicao-de-monolito-em-servicos, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, planejamento-e-requisitos, design-de-codigo, sistemas-distribuidos-e-consistencia, sociotecnico]
---
# Granularidade de serviços e o monolito distribuído

## Conceitos

**Modularidade e granularidade são coisas distintas.** Modularidade diz como o sistema é dividido em partes; granularidade diz o tamanho dessas partes. Um sistema pode ser muito modular e ter serviços grossos demais, ou ter serviços minúsculos e nenhuma modularidade real (as partes dependem tanto umas das outras que não se movem sozinhas).

**Serviço, para este tópico**, é uma unidade que reúne três coisas ao mesmo tempo: implantação independente, dados próprios e domínio de falha próprio. A fronteira de um serviço é boa quando uma mudança interna não exige mudança externa (implantação independente), quando só o serviço toca nos seus dados (dados independentes) e quando a falha dele não derruba quem o chama (falha independente). Granularidade é a escolha de onde passar essas fronteiras.

**Não existe tamanho ideal universal.** Contar linhas de código, funções ou entidades não responde à pergunta. A resposta vem de pesar forças opostas e de iterar. Referências recorrentes de tamanho (um serviço que um time de 6 a 10 pessoas consiga manter e testar) são restrições de contexto, não critério de corte.

**Duas famílias de forças** (vocabulário de granularity disintegrators e integrators):

| Forças que pedem separar (desintegradores) | Forças que pedem juntar (integradores) |
|---|---|
| Escopo e função: responsabilidades coesas e distintas | Transações atômicas entre as partes |
| Volatilidade de código: partes que mudam em ritmos diferentes | Fluxo de trabalho muito conversado entre as partes |
| Escala e vazão distintas | Dependências de dados (junções, integridade referencial, visões) |
| Tolerância a falha: isolar o componente instável | Código compartilhado que muda com frequência |
| Segurança e privacidade: isolar dados ou funções sensíveis | |
| Extensibilidade: facilitar acrescentar capacidades novas sem tocar nas existentes | |

O erro mais comum é pesar só a coluna da esquerda. Cada divisão tem custo (chamadas remotas, consistência eventual, operação, testes de integração), e as forças da direita são exatamente esse custo manifestado.

**Acoplamento é o eixo de análise, não um defeito a eliminar.** Três modelos complementares servem para raciocinar sobre ele:

1. **Ocultação de decisões que mudam (Parnas).** Dividir o sistema pelos passos do processamento (o "fluxograma") é quase sempre o critério errado. O critério recomendado é listar as decisões de projeto difíceis ou propensas a mudar e fazer cada módulo esconder uma delas. Um serviço bem cortado é um módulo que esconde uma decisão volátil atrás de um contrato estreito. O mesmo vale para a decisão de repartir por "passos do fluxo": serviços que espelham etapas sequenciais mudam todos juntos.
2. **Conascência: força, grau e localidade.** Dois elementos têm conascência quando uma mudança em um exige mudança no outro. A **força** mede a dificuldade de descobrir e refatorar o acoplamento (da conascência de nome, fraca, à de algoritmo, valor, temporização, execução e identidade, fortes); o **grau** mede com quantos elementos o acoplamento existe; a **localidade** mede quão perto estão os acoplados. Acoplamento forte é tolerável quando a localidade é alta (mesmo módulo); entre serviços, a localidade é baixa, então a força precisa ser baixa.
3. **Acoplamento balanceado (força de integração, distância, volatilidade).** A **força de integração** é o conhecimento compartilhado entre componentes, do mais forte ao mais fraco: intrusiva (usa interface privada, como ler o banco alheio), funcional (compartilha regra de negócio), de modelo (compartilha o mesmo modelo de domínio) e de contrato (compartilha só um contrato que encapsula o resto). A **distância** é quão longe os componentes estão (mesmo arquivo, mesmo repositório, outro serviço, outro time) e eleva o custo de mudar juntos. A **volatilidade** é a taxa de mudança, essencial (imposta pelo negócio) ou acidental (imposta pelo desenho). Regra de balanço: força alta exige distância baixa; distância alta exige força baixa; volatilidade baixa torna tolerável quase qualquer acoplamento, porque a mudança que o ativaria quase não acontece.

**Critérios de decomposição de serviços, do mais ao menos recomendado:**

| Critério | Resultado típico |
|---|---|
| Capacidade de negócio (o que a organização faz para gerar valor) | Serviços coesos e estáveis, porque capacidades mudam pouco; bom ponto de partida |
| Subdomínio / contexto delimitado de domínio | Fronteira com modelo e linguagem próprios; descoberta fica em [planejamento-e-requisitos](../planejamento-e-requisitos/) |
| Ciclo de vida do processo (cada estágio vira serviço, com documentos bem definidos entre eles) | Evita um objeto largo com campo de estado e máquina de estados única; estágios anteriores ficam somente leitura |
| Volatilidade ou perfil operacional isolado (escala, falha, segurança) | Corte justificado por uma força mensurável |
| **Entidade de dados** (um serviço CRUD por entidade) | Antipadrão: acoplamento semântico e operacional alto |
| **Camada técnica** (serviço de apresentação, de regra, de dados) | Antipadrão: toda mudança de negócio atravessa todas as camadas |

**Por que decompor por entidade acopla.** Um serviço de entidade expõe operações de criar, ler, atualizar e remover sobre um dado (conta, produto, pedido). Uma funcionalidade de negócio quase nunca cabe em uma entidade, então precisa de várias: o conjunto de serviços ativados por uma requisição (o "activation set") aparece no caminho de quase toda requisição. Consequências: (a) **acoplamento operacional**: disponibilidade, desempenho e capacidade dos serviços de entidade determinam os de todos os chamadores, que formam um grande domínio de falha comum; (b) **acoplamento semântico**: mudar o formato de uma entidade propaga para todos os consumidores, que passam a traduzir versões; (c) por serem chamados quase sempre, os serviços de entidade precisam ser os mais estáveis, o que trava a velocidade de mudança justamente onde o negócio mais muda. A alternativa é cortar por **comportamento e responsabilidade** (o que o serviço decide, calcula, aplica ou coordena) e deduzir daí os dados de que precisa, ou por ciclo de vida do processo.

**Por que decompor por camada técnica acopla.** Os times e os serviços ficam alinhados a tecnologia, não a mudança de negócio. Uma alteração de regra de negócio cruza interface, lógica e dados, cada um em um serviço e talvez em um time. A separação por capacidade de negócio coloca interface, persistência e integrações de uma área no mesmo serviço (e no mesmo time).

**Nanosserviços e serviços conversadores.** O antipadrão "grãos de areia" transforma cada função em serviço. Sintomas: serviços que não fazem sentido sozinhos, requisições de negócio que atravessam dezenas de serviços, mais código de comunicação, resiliência e serialização do que de domínio, e o ciclo de "elástico" (separar demais, sofrer, juntar de novo). Chamadas remotas custam mais que chamadas locais e podem falhar, por isso interfaces remotas precisam ser mais grossas que as locais: trocar chamadas de método por chamadas remotas de grão fino produz comunicação excessiva.

**Monolito distribuído** é um sistema estruturado como serviços separados que se comporta como um monolito fortemente acoplado: tem o custo de operação e de rede de um sistema distribuído sem o benefício de implantação, escala ou falha independentes. A complexidade que era local (dentro de um processo, controlável por compilador) vira global (entre serviços, só descoberta executando). Cresce quando se aumenta a **distância** sem reduzir o **conhecimento compartilhado**.

**Quatro formas de acoplamento que o definem:**

| Forma | Manifestação |
|---|---|
| **Temporal** | Chamadas síncronas encadeadas: o chamador só termina se o chamado responder agora. A disponibilidade do fluxo é o produto das disponibilidades dos serviços na cadeia |
| **De implantação** | Versões presas entre si, implantações em ordem obrigatória, janela conjunta de liberação, bibliotecas compartilhadas que forçam reimplantar todos os dependentes |
| **De dados** | Banco compartilhado, leitura direta de tabelas alheias, chaves estrangeiras entre fronteiras, réplica de dados de outro serviço lida diretamente |
| **Semântico / de modelo** | Vários serviços conhecem a mesma regra de negócio ou o mesmo modelo, então mudam juntos (mudanças em cascata, "shotgun surgery" entre serviços) |

**Sintomas observáveis** (do mais ao menos específico): implantações coordenadas; uma funcionalidade pede mudanças em vários serviços e vários times; serviços alterados repetidamente em conjunto; cadeias longas ou cíclicas de chamadas síncronas; banco compartilhado; ambiente local impraticável (subir quase tudo para testar uma parte); testes de integração que quebram em outros serviços; falhas em cascata; cadência de entrega que não melhora depois da divisão; incidentes que exigem rastrear requisições por vários times.

**Causas recorrentes:** decomposição apenas pelas fronteiras de código existentes; corte por entidade ou camada; banco compartilhado mantido por conveniência; bibliotecas e modelos compartilhados; estrutura de times que não coincide com as fronteiras; foco em ferramentas de infraestrutura (isolar processos não isola domínio); pressão de prazo que torna provisório o permanente; fronteiras definidas por suposição, sem dados de dependência em execução.

**Medição do acoplamento entre serviços.** Dois grupos de medidas:

1. **Estrutural (grafo de chamadas):** importância absoluta do serviço (número de consumidores), dependência absoluta (número de serviços de que ele depende), fator de acoplamento do sistema (densidade do grafo: pares ordenados de serviços em que um chama o outro, cada par contado uma vez, divididos por N² − N, com N serviços), média de serviços diretamente conectados, profundidade e ciclos das cadeias, número de serviços por fluxo de negócio.
2. **Lógico (histórico de mudanças):** dois serviços são logicamente acoplados quando mudam juntos repetidamente, sem depender de dependência de código. Uma heurística usada na literatura conta pares alterados na mesma unidade de trabalho mais de 5 vezes no histórico; a própria literatura reconhece que o limiar deve ser calibrado por projeto e que a medida simples não captura quando o acoplamento deixou de existir (daí olhar a evolução no tempo e agrupar commits próximos numa janela). Mudanças que cruzam serviços de forma recorrente ("shotgun surgery") são o sinal mais barato de fronteira errada.
3. **Teste prático:** o serviço pode ser implantado e testado sem os outros? Qualquer time pode implantá-lo agora, sem falar com ninguém?

## Regras

1. **DEVE** partir do monolito modular ou de poucos serviços grossos e dividir quando uma força mensurável justificar. Porque: o custo de dividir (rede, consistência, operação) é fixo e imediato, enquanto o ganho só existe se houver necessidade real de implantação, escala ou falha independentes; a maioria dos sistemas deve permanecer um monolito bem modularizado.
2. **DEVE** justificar cada divisão com ao menos um desintegrador nomeado e, de preferência, medido (volatilidade no histórico de mudanças, perfil de carga, taxa de falha, requisito de isolamento de dados). Porque: divisão sem força nomeada é opinião e costuma ser revertida.
3. **DEVE** examinar os integradores antes de dividir: transação atômica, conversa intensa, dependência de dados e código compartilhado volátil. Porque: o erro mais comum é pesar só os desintegradores.
4. **DEVE** cortar por capacidade de negócio, subdomínio ou ciclo de vida do processo, de modo que uma mudança de negócio típica toque um serviço. Porque: fronteiras que acompanham o negócio mudam menos e mantêm coisas que mudam juntas no mesmo lugar.
5. **DEVE** manter no mesmo serviço o que muda junto. Porque: dois serviços alterados repetidamente em conjunto pagam o custo da distância sem receber a independência.
6. **DEVE** dar a cada serviço a propriedade exclusiva dos seus dados, acessíveis só por contrato. Porque: banco compartilhado é acoplamento intrusivo (a forma mais forte) e anula implantação independente. Detalhes em [11-dados-em-arquiteturas-de-servicos](./11-dados-em-arquiteturas-de-servicos.md).
7. **DEVE** tratar a necessidade de transação atômica entre duas partes como forte indício para mantê-las no mesmo serviço. Porque: transação distribuída traz acoplamento temporal e problemas de consistência; quando a divisão é inevitável, os padrões de consistência ficam em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/).
8. **DEVE** projetar contratos de integração como o único conhecimento compartilhado entre serviços (acoplamento por contrato), com versionamento compatível para trás. Porque: reduzir a força de integração é a forma de compensar a distância.
9. **DEVERIA** limitar as chamadas síncronas encadeadas em uma requisição de usuário a até 2 saltos (um salto é uma chamada de um serviço a outro), como ponto de partida a calibrar; acima disso, calcular a disponibilidade composta e justificar. Porque: a disponibilidade composta é o produto das disponibilidades; cinco serviços de 99,9% em cadeia entregam cerca de 99,5%.
10. **DEVERIA** preferir interfaces remotas de grão grosso (uma chamada que traz o que o caso de uso precisa) a várias chamadas finas. Porque: cada chamada remota custa latência e pode falhar.
11. **DEVERIA** compartilhar código entre serviços somente se for estável e fino (utilitários técnicos, contratos); aceitar duplicação controlada de código de domínio. Porque: código de domínio compartilhado é volátil e força reimplantação conjunta.
12. **DEVERIA** monitorar de forma contínua os indicadores de acoplamento (pares que mudam juntos, profundidade de cadeia, fator de acoplamento, implantações conjuntas) e tratá-los como regras de governança com limite. Porque: o acoplamento volta sozinho se ninguém o mede.
13. **DEVERIA** rever a granularidade em cada ciclo de evolução do domínio e da carga, aceitando fundir e dividir. Porque: volatilidade e perfil de carga mudam, e a fronteira ótima de ontem pode ser o gargalo de hoje.
14. **DEVERIA** levar a decisão de granularidade como trade-off explícito a quem responde por prioridades de negócio. Porque: dividir troca velocidade futura por custo presente, e essa é uma decisão de produto também.
15. **EVITAR** um serviço por entidade de dados (CRUD por tabela). Porque: gera acoplamento operacional e semântico e um grande domínio de falha comum.
16. **EVITAR** serviços por camada técnica ou por etapa de um fluxo sequencial rígido. Porque: toda mudança de negócio atravessa todos eles.
17. **EVITAR** nanosserviços (um serviço por função). Porque: o custo de comunicação e operação supera o ganho de isolamento.
18. **EVITAR** dividir só para "ter microsserviços" ou para validar a técnica extraindo partes pouco voláteis. Porque: extrair o que quase não muda gera falsa confiança; o benefício aparece nas áreas voláteis.
19. **EVITAR** corrigir acoplamento de domínio com mais infraestrutura (mais filas, mais gateways, mais automação). Porque: isolar processos não isola conhecimento compartilhado.

## Decisões

**Dividir ou juntar**

| Se | Faça | Senão |
|---|---|---|
| Duas partes mudam em ritmos muito diferentes, comprovado pelo histórico de mudanças | Separe a parte volátil atrás de contrato estreito | Mantenha juntas e módulos separados dentro do mesmo serviço |
| Escala ou vazão diferem em ordens de grandeza (ex.: canal de alta vazão × canal esporádico) | Separe para escalar e dimensionar cada uma | Mantenha juntas; escale o conjunto |
| Uma parte é instável ou perigosa para o resto (falha, vazamento de memória, dependência externa lenta) e a queda dela não pode derrubar o fluxo principal | Isole em serviço próprio com tempo-limite e degradação | Mantenha junta com isolamento por módulo |
| Dados ou funções sensíveis têm requisito de segurança, privacidade ou conformidade distinto | Isole em serviço com dados próprios | Mantenha junta com controle de acesso por módulo |
| Há necessidade de acrescentar capacidades novas sem tocar nas existentes | Separe a extensão em serviço novo | Mantenha dentro do módulo extensível |
| O fluxo exige transação atômica entre as partes | Una no mesmo serviço (ou fatie de outro modo, para que a atomicidade fique dentro de um serviço) | Se a divisão é inevitável, aceite consistência eventual e use padrão de consistência |
| Uma requisição de negócio passa de 2 saltos síncronos entre serviços | Funda ou redesenhe a fronteira; reveja se o corte espelha etapas de fluxo | Troque por interação assíncrona somente se o resultado não precisar ser imediato |
| Dois serviços compartilham modelo de domínio ou regra de negócio e mudam juntos | Funda (mesma regra, mesma fronteira) | Extraia a regra para um dono único e deixe o outro consumi-la por contrato |
| Há dependência forte de dados (junções, integridade referencial) entre as partes | Mantenha o mesmo serviço, ou o mesmo banco em arquitetura baseada em serviços (ver nota) | Reduza a dependência (duplicação controlada de dados de leitura por evento) e aceite a latência da consistência |
| Código compartilhado é de domínio e muda com frequência | Una os serviços ou duplique | Biblioteca fina e estável de utilitários, com versão |
| Mais de um time precisa coordenar para entregar a mesma funcionalidade | Reveja a fronteira para alinhar ao time; sociotecnico em [sociotecnico](../sociotecnico/) | Mantenha, se a coordenação for rara |
| Sem nenhuma força mensurável | Mantenha o corte grosso | Divida quando a força aparecer |

**Saída de um monolito distribuído: escolher pelo tipo de acoplamento dominante**

| Acoplamento dominante | Faça | Observação |
|---|---|---|
| **Co-mudança** (serviços alterados juntos), modelo ou regra compartilhada, necessidade de atomicidade | **Fundir** os serviços ou **redesenhar a fronteira** por capacidade de negócio | Trocar a forma de comunicação não resolve: o conhecimento compartilhado continua |
| **Temporal** (cadeia síncrona longa; o resultado imediato não é necessário) | Trocar por interação assíncrona ou reduzir a profundidade da cadeia | Remove só o acoplamento temporal; co-mudança e modelo compartilhado permanecem. Ver [12-interacao-entre-servicos-orquestracao-e-coreografia](./12-interacao-entre-servicos-orquestracao-e-coreografia.md) |
| **De dados** (banco compartilhado, leitura de tabelas alheias) | Definir dono por dado e expor só por contrato; migrar para dados por serviço | Ver [11-dados-em-arquiteturas-de-servicos](./11-dados-em-arquiteturas-de-servicos.md). Se a independência de dados não for necessária, fundir é mais barato |
| **De implantação** por biblioteca compartilhada de domínio | Reduzir a biblioteca a contratos e utilitários estáveis, ou duplicar | Aceitar duplicação controlada |
| **Contrato frágil** (versões presas) | Versionamento compatível para trás, testes de contrato guiados pelo consumidor | Útil mesmo quando a fronteira é correta |
| Independência **não é necessária** (equipe pequena, sem escala diferenciada) | Voltar a um monolito modular ou a poucos serviços grossos | Elimina latência e falhas de rede e devolve a verificação em tempo de compilação; ver [07-monolito-modular](./07-monolito-modular.md) |

**Ordem sugerida de correção:** (1) medir (grafo de chamadas em execução, co-mudanças, implantações conjuntas); (2) atacar primeiro os pares com maior co-mudança ou maior atrito de implantação; (3) decidir por par: fundir, redesenhar ou trocar a comunicação, segundo a tabela acima; (4) fixar regras de governança com limites e monitorar. Estratégia de migração a partir de um monolito vive em [13-decomposicao-de-monolito-em-servicos](./13-decomposicao-de-monolito-em-servicos.md).

**Como rever a granularidade com o tempo**

| Gatilho | Ação |
|---|---|
| Indicador de co-mudança de um par sobe e permanece acima do limite | Candidato a fundir ou redesenhar |
| Um serviço concentra mudanças de motivos distintos (várias equipes mexem nele por razões diferentes) | Candidato a dividir pela decisão que muda em ritmo próprio |
| Perfil de carga de um trecho se afasta do resto | Separar para escalar |
| Incidentes recorrentes tendo um serviço como origem em cascata | Isolar com degradação ou fundir com seus dependentes principais |
| Time ou domínio mudou (nova capacidade, fusão de produtos) | Reabrir a fronteira com o novo alinhamento |

> Nota (posição minoritária): parte da literatura de arquitetura baseada em serviços aceita um banco compartilhado entre poucos serviços de grão grosso quando há forte dependência de dados e não há necessidade de escalar os serviços de forma independente; algumas fontes de prática aceitam o mesmo em sistemas pequenos com times pequenos. A posição dominante em microsserviços é dados por serviço. Escolha o banco compartilhado como decisão explícita de estilo (ver [08-arquitetura-baseada-em-servicos-e-soa](./08-arquitetura-baseada-em-servicos-e-soa.md)), não como acidente.

> Nota (posição minoritária): serviços de entidade são defendidos, em contexto de aplicação única, como forma de desacoplar o acesso a dado. A posição dominante os trata como antipadrão em escala corporativa, e vale a regra de preferir responsabilidade e ciclo de vida.

## Checklist

**Ao planejar**

- [ ] Cada serviço proposto tem ao menos um desintegrador nomeado e, se possível, medido.
- [ ] Os integradores foram examinados (transação, conversa, dados, código compartilhado) e a lista de pares com acoplamento forte está registrada.
- [ ] O corte segue capacidade de negócio, subdomínio ou ciclo de vida, não entidade nem camada.
- [ ] A funcionalidade típica de negócio toca um serviço; as exceções estão listadas e justificadas.
- [ ] Cada dado tem um único dono; ninguém lê tabelas de outro serviço.
- [ ] A cadeia síncrona mais longa por requisição de usuário está desenhada e o orçamento de disponibilidade calculado.
- [ ] O contrato entre serviços é o único conhecimento compartilhado e há plano de versionamento compatível.
- [ ] Alternativa mais grossa (módulo no mesmo serviço) foi considerada e o motivo de não usá-la está escrito.
- [ ] Indicadores e limites de acoplamento foram definidos antes de operar.
- [ ] Os times estão alinhados às fronteiras (ver [sociotecnico](../sociotecnico/)).

**Ao revisar**

- [ ] Nenhum par de serviços é alterado junto de forma recorrente acima do limite calibrado.
- [ ] Cada serviço pode ser implantado e testado sozinho; nenhuma ordem de implantação é obrigatória.
- [ ] Não há banco compartilhado, chave estrangeira entre fronteiras nem leitura direta de dado alheio.
- [ ] O grafo de chamadas é uma hierarquia (sem ciclos) e a profundidade está dentro do limite.
- [ ] Nenhum serviço faz só CRUD de uma entidade usada por quase todos os outros.
- [ ] Bibliotecas compartilhadas contêm só contratos e utilitários estáveis.
- [ ] Nenhum serviço é tão pequeno que existe apenas para ser chamado por outro.
- [ ] Houve revisão de granularidade no último ciclo; pares candidatos a fundir foram avaliados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma liberação exige implantar vários serviços na mesma janela ou em ordem fixa | Medir co-mudança; fundir os pares ou desacoplar o contrato (compatibilidade para trás) |
| Uma funcionalidade comum precisa de mudanças em três ou mais serviços de times diferentes | Fronteira errada: redesenhar por capacidade de negócio ou fundir |
| Todos os serviços leem e escrevem as mesmas tabelas | Definir dono de dado e expor por contrato, ou fundir os serviços |
| Serviço por entidade (conta, produto, pedido) com CRUD, chamado por quase todos | Substituir por serviços de comportamento ou de ciclo de vida; fundir os de entidade com quem os usa |
| Serviços por camada (interface, regra, dados) | Recortar verticalmente por capacidade de negócio |
| Cadeia de 5 ou mais saltos síncronos por requisição | Fundir elos, trazer dado local por replicação de leitura ou tornar assíncrono o que não precisa de resposta imediata |
| Ciclo de chamadas entre serviços (A chama B, B chama A) | Fundir A e B ou extrair o conhecimento comum para um terceiro com dono único |
| Dezenas de serviços minúsculos para um sistema pequeno, com mais código de comunicação que de domínio | Fundir em serviços coesos (granularidade por capacidade de negócio) |
| Biblioteca compartilhada de modelo de domínio que obriga reimplantar todos | Reduzir a contratos estáveis; duplicar o resto |
| Ambiente de desenvolvimento só roda subindo quase tudo | Sinal de acoplamento temporal e de implantação; medir e fundir ou isolar com dublês de contrato |
| Orquestrador central conhece o interior de cada serviço | Mover decisão para o dono do conhecimento; reduzir a conversa |
| Divisão justificada por "temos que migrar para microsserviços" | Exigir desintegrador nomeado; manter monolito modular |
| Fundir parece "retrocesso" e é evitado por orgulho | Fundir é correção de granularidade; tratar como decisão normal de evolução |

## Exemplo agnóstico

Planilha de decisão para um par de candidatos a serviços (A, B). Cada resposta tem evidência medida ou declarada; o resultado é uma recomendação, não uma sentença.

```
função avaliarCorte(A, B):
    separar = []
    juntar  = []

    # desintegradores
    se volatilidade(A) / volatilidade(B) >= 3 ou <= 1/3:    separar += "ritmos de mudança distintos"
    se razaoDeVazao(A, B) >= 10 ou <= 0.1:                    separar += "escala distinta"
    se B é instável e sua queda não pode parar A:             separar += "isolamento de falha"
    se B tem dado com requisito de segurança próprio:         separar += "segurança/privacidade"
    se A e B têm responsabilidades coesas e distintas:        separar += "escopo/função"
    se B é ponto de extensão previsto:                        separar += "extensibilidade"

    # integradores
    se existe operação que exige atomicidade entre A e B:     juntar += "transação atômica"
    se chamadasPorCasoDeUso(A, B) >= 3:                       juntar += "fluxo conversado"
    se existem junções/integridade referencial entre A e B:   juntar += "dependência de dados"
    se código de domínio comum muda mais que 1 vez por ciclo: juntar += "código compartilhado volátil"
    se coMudancas(A, B, janela=12 meses) > limiteCalibrado:   juntar += "co-mudança"

    se juntar contém "transação atômica": retornar "MANTER JUNTOS (ou refatorar para que a atomicidade caiba num só)"
    se separar vazio:                       retornar "MANTER JUNTOS; módulos separados internos"
    se |juntar| >= |separar|:               retornar "MANTER JUNTOS; revisar quando surgir nova força"
    retornar "SEPARAR atrás de contrato estreito, com dono de dados próprio"
```

Indicadores de saúde calculados periodicamente sobre o grafo de chamadas e o histórico de mudanças:

```
# entrada: arestas (origem -> destino, chamadas por período), historico de unidades de trabalho,
#          cada uma com o conjunto de serviços alterados

N   = número de serviços
SC  = número de pares (a, b), a != b, em que a chama b    # o par conta uma vez, qualquer que seja o volume
SCF = SC / (N*N - N)                      # fator de acoplamento do sistema: densidade do grafo, de 0 a 1
AIS(s) = número de consumidores distintos de s
ADS(s) = número de serviços dos quais s depende
ciclos = componentes fortemente conexos com mais de 1 serviço
profundidade(fluxo) = comprimento da maior cadeia síncrona do fluxo

para cada par (a, b):
    coMud[a,b] = número de unidades de trabalho que alteram a e b juntos (janela deslizante)
    se coMud[a,b] > limiteCalibrado: sinalizar "candidato a fundir/redesenhar"

disponibilidadeFluxo = produto das disponibilidades dos serviços na cadeia síncrona
# exemplo: 5 serviços a 99,9% em cadeia => 0,999^5 ≈ 99,5%

alertas:
    ciclos não vazios
    profundidade > limiteDeProfundidade
    AIS(s) altíssimo em serviço de dado puro (suspeita de serviço de entidade)
    pares com coMud acima do limite
    implantações conjuntas por mês > limite
```

Esquema neutro de cortes para um comércio (contraste entre o corte ruim e o recomendado):

```
RUIM (por entidade)                 RECOMENDADO (por capacidade de negócio)
  serviço Cliente  (CRUD)             serviço Catálogo     (publicação, busca, regras de exibição)
  serviço Produto  (CRUD)             serviço Preço        (política de preço, impostos, promoções)
  serviço Carrinho (CRUD)             serviço Pedido       (ciclo: proposta -> confirmado -> faturado)
  serviço Pedido   (CRUD)             serviço Fulfillment  (estoque, separação, entrega)
  -> precificar o carrinho ativa      -> precificar um pedido ativa Preço,
     4 dos 5 serviços;                   que traz os dados de que precisa
     mudar Produto afeta todos           na própria requisição
```

## Referências

**Livros**

- Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani, *Software Architecture: The Hard Parts*, cap. 7 (Service Granularity) — https://www.thoughtworks.com/en-us/insights/podcasts/technology-podcasts/software-service-granularity-getting-it-right — embasa: distinção entre modularidade e granularidade, desintegradores e integradores, o antipadrão de grãos de areia, o ciclo de "elástico", a medição de volatilidade e o design iterativo. A página aberta é o episódio de podcast do próprio editor sobre o capítulo; o PDF de amostra do capítulo não abriu (erro 503), então a lista completa de extensibilidade e de código compartilhado vem do livro (não aberto: citado por conhecimento consolidado, cap. 7), confirmada em parte pelo episódio.
- Vlad Khononov, *Balancing Coupling in Software Design*, caps. 7 a 11 (força de integração, distância, volatilidade, equilíbrio, rebalanceamento) — https://www.infoq.com/podcasts/balancing-coupling-software-design — embasa: níveis de força de integração (intrusiva, funcional, de modelo, de contrato), distância, volatilidade essencial e acidental, regra de balanço e a leitura do monolito distribuído como distância aumentada sem reduzir conhecimento compartilhado. A página aberta é entrevista do autor sobre o livro; o texto do livro não foi aberto.
- Sam Newman, *Building Microservices*, 2ª ed., caps. 2 e 3 — (não aberto: citado por conhecimento consolidado, caps. 2 e 3) — embasa: começar com serviços mais grossos e dividir à medida que se aprende; confirmado por Fowler e pelo episódio de podcast acima.

**Artigos/papers**

- D. L. Parnas, *On the Criteria To Be Used in Decomposing Systems into Modules*, Communications of the ACM, dez. 1972 — https://cse.sc.edu/~mgv/csce330f24/ParnasCriteria.pdf — embasa: decompor por decisões de projeto difíceis ou propensas a mudar, cada módulo escondendo uma decisão, e a crítica à decomposição por fluxograma.
- Amoroso d'Aragona et al., *On the Empirical Evidence of Microservice Logical Coupling: A Registered Report* — https://arxiv.org/pdf/2306.02036 — embasa: acoplamento lógico por co-mudança, heurística de mais de 5 co-mudanças, limitação da medida simples, necessidade de calibrar o limiar por projeto, e métricas estruturais (importância, dependência, fator de acoplamento, média de conexões). É um relatório registrado: descreve o desenho do estudo, não resultados finais.

**Blogs**

- Michael Nygard, *The Entity Service Antipattern* — https://michaelnygard.com/blog/2017/12/the-entity-service-antipattern/ — embasa: definição de serviço de entidade, acoplamento operacional (conjunto de serviços ativados, domínio de falha comum) e semântico.
- Michael Nygard, *Services by Lifecycle* — https://www.michaelnygard.com/blog/2018/01/services-by-lifecycle/ — embasa: decomposição por responsabilidade e por ciclo de vida do processo, em vez de dados.
- Martin Fowler, *MicroservicePremium* — https://martinfowler.com/bliki/MicroservicePremium.html — embasa: custo e risco adicionais, a maioria dos sistemas como monólito modularizado, adoção prematura.
- Martin Fowler e James Lewis, *Microservices* — https://martinfowler.com/articles/microservices.html — embasa: interfaces remotas mais grossas, organização por capacidade de negócio, o que muda junto fica junto, produto das disponibilidades em cadeia síncrona, acoplamento temporal.
- *Three signs your microservices are actually a distributed monolith* (DEV Community) — https://dev.to/saeedhbi/three-signs-your-microservices-are-actually-a-distributed-monolith-177j — embasa: testes de detecção (implantação sem coordenação, banco compartilhado, grafo de chamadas denso e cíclico), três propriedades de uma boa fronteira, fusão como correção radical, banco compartilhado tolerado em sistemas pequenos.
- vFunction, *Distributed monolith architecture: what it is, why it happens, and how to fix it* — https://vfunction.com/blog/distributed-monolith-architecture/ — embasa: lista de sintomas e causas (corte pelo código, banco compartilhado, bibliotecas compartilhadas, estrutura de times), indicadores observáveis e caminhos de correção.

**Sites/guias de referência**

- microservices.io, *Decompose by business capability* — https://microservices.io/patterns/decomposition/decompose-by-business-capability.html — embasa: decomposição por capacidade de negócio, forças (estabilidade, coesão, times autônomos de 6 a 10 pessoas) e alternativa por subdomínio.
- connascence.io — https://connascence.io/ — embasa: tipos de conascência (estática e dinâmica) e as propriedades de força, grau e localidade.
