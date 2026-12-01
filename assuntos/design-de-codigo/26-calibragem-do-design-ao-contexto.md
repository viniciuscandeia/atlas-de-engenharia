---
assunto: "design-de-codigo"
topico: "calibragem-do-design-ao-contexto"
resumo: "Como escolher e dosar as técnicas de design de código conforme o problema: complexidade do domínio, volatilidade, custo de reverter, estilo existente e sintomas de excesso ou falta de engenharia."
quando_ler: "ao decidir quanto design aplicar a um módulo novo ou existente, ao escolher entre roteiro de transação e modelo de domínio, ou ao suspeitar de excesso ou falta de engenharia numa base de código."
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/11-organizacao-da-logica-de-negocio, design-de-codigo/12-entidades-e-objetos-de-valor, design-de-codigo/13-agregados, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao, design-de-codigo/24-codigo-legado-e-costuras, design-de-codigo/25-metricas-e-analise-estatica-de-codigo]
---
# Calibragem do design ao contexto: quanto design aplicar e quando

## Conceitos

**Calibrar** é ajustar a quantidade e a sofisticação das técnicas de design de código ao problema real de cada módulo. Nenhuma técnica do assunto é boa ou má em si: cada uma troca cerimônia (mais classes, mais indireção, mais convenções) por capacidade de absorver mudança ou complexidade. O erro simétrico é pagar a cerimônia onde não há o que absorver, ou recusá-la onde a complexidade já está cobrando juros.

**Modelo mental de custo.** Toda técnica tem quatro custos além de escrever o código:

- **Cerimônia**: arquivos, camadas, tipos e mapeamentos extras por mudança simples.
- **Curva de aprendizado**: quanto tempo uma pessoa nova leva para mudar o módulo com segurança.
- **Rastreabilidade**: quantos saltos entre a entrada (requisição, evento) e o efeito (gravação, saída). Indireção demais esconde o fluxo.
- **Custo de carregar**: o código extra complica toda modificação futura enquanto existir, usado ou não.

**Duas complexidades distintas.**

- *Complexidade essencial* vem do problema de negócio: regras, exceções, estados, invariantes. Não some, só se organiza.
- *Complexidade acidental* vem das escolhas de solução: camadas sem função, abstrações especulativas, configuração demais. Pode e deve ser removida.
O design adequado dimensiona a estrutura pela complexidade essencial e elimina a acidental. Excesso de engenharia é complexidade acidental adicionada por antecipação; falta de engenharia é complexidade essencial desorganizada.

**Eixos que guiam a dose de design.**

1. *Complexidade do domínio*: quantidade e interdependência de regras de negócio.
2. *Volatilidade*: frequência com que as regras mudam.
3. *Valor estratégico*: o módulo diferencia o produto (subdomínio central), apoia o negócio sem diferenciar (suporte) ou resolve problema comum já bem resolvido (genérico). A classificação em si é técnica de descoberta, tratada em `../planejamento-e-requisitos/`; aqui ela é consumida como entrada.
4. *Custo de reverter*: o quanto uma escolha de código é barata de desfazer.
5. *Horizonte de vida*: protótipo descartável, produto em evolução ou sistema de longa duração.
6. *Contexto humano*: tamanho e experiência da equipe, estilo vigente da base.

**Escala de padrões de organização da lógica.** Do mais simples ao mais elaborado: roteiro de transação, registro ativo, modelo de domínio, modelo de domínio com eventos como fonte de verdade. Cada degrau compra capacidade de lidar com regras complexas e cobra cerimônia e aprendizado. Detalhes de cada padrão em [11-organizacao-da-logica-de-negocio](./11-organizacao-da-logica-de-negocio.md); aqui só o critério de escolha.

**Design emergente e antecipado.** Design antecipado decide estrutura antes de conhecer os requisitos completos; design emergente deixa a estrutura crescer por mudanças pequenas, sob proteção de testes e refatoração. A posição dominante é que design emergente só funciona se o custo de mudar for baixo, e que o custo de mudar só é baixo com testes automatizados, integração frequente e refatoração disciplinada. Sem essas práticas, "emergente" vira acúmulo desordenado de remendos. Com um ponto de partida arquitetural amplo e simples, o restante evolui.

**Hipótese do fôlego do design.** Entregar sem design vai mais rápido no início e desacelera conforme o código degrada; entregar com bom design começa um pouco mais devagar e mantém o ritmo. Existe um ponto de cruzamento a partir do qual abrir mão do design deixa de acelerar e passa a atrasar. Esse ponto não é mensurável com rigor, mas a posição de quem a formulou é que ele chega em semanas, não em meses. Consequência prática: "vamos limpar depois" costuma ser errado em qualquer base que viverá mais que algumas iterações.

**YAGNI e custos de antecipar.** Capacidade construída para uso futuro presumido ("funcionalidade presuntiva") paga quatro custos: construir (pode nunca ser usada), atraso (esforço tirado do que importa hoje), carregar (complexidade permanente) e reparar (implementada cedo, com menos informação, costuma sair errada). YAGNI não proíbe práticas que mantêm o código maleável (testes, refatoração, integração frequente): elas são o que torna seguro adiar decisões.

**Reversibilidade.** A complexidade de um sistema cresce com a irreversibilidade das decisões. Decisões baratas de reverter podem ser tomadas rápido, com o que se sabe; decisões caras merecem investigação e alternativas comparadas antes. Reversibilidade no nível de código, do mais barato ao mais caro:

- *Muito barata* (renomear, extrair função, mover dentro do módulo, introduzir objeto de valor interno): refatoração local assistida por ferramenta e testes.
- *Barata* (trocar algoritmo atrás de interface estável, trocar estrutura de dados interna): alterações confinadas a um módulo.
- *Média* (assinatura de interface pública entre módulos da mesma base, divisão de um módulo em dois): toca chamadores, mas todos estão no mesmo repositório e testáveis juntos.
- *Cara* (formato de dados persistidos, contratos publicados a consumidores externos, identificadores expostos, fronteiras de agregado que viraram esquema, nomes de campos em integrações): dados e consumidores fora do controle da equipe prendem a decisão.
- *Muito cara* (modelo de consistência assumido pelo código inteiro, paradigma de concorrência, escolha de fonte de verdade da lógica): atravessa a base toda.

**Arquitetura sacrificial.** Aceitar de antemão que um componente será substituído em alguns anos é uma decisão legítima: o que se aprende na primeira versão alimenta a seguinte. Para isso a modularidade importa mais que a perfeição interna: o limite bem desenhado é o que torna o módulo substituível. O que não se sacrifica é a qualidade interna do código que ainda vai evoluir; ignorá-la costuma cobrar a conta antes da substituição.

**Dívida prudente e imprudente.** A distinção útil não é entre ter e não ter dívida, e sim entre dívida deliberada e prudente (ganho de prazo maior que os juros previstos, ciente do custo) e dívida imprudente (bagunça sem noção do tamanho, ou atalho tomado por subestimar o ponto de retorno do design). Gestão formal de dívida técnica fica em `../decisoes-e-documentacao/`.

## Regras

1. **DEVE** dimensionar o padrão de organização da lógica pela complexidade essencial do módulo, não pelo padrão que a equipe prefere ou conhece melhor. Porque: padrão mais elaborado que o problema vira complexidade acidental, e padrão mais simples que o problema gera duplicação e inconsistência.
2. **DEVE** usar roteiro de transação (ou registro ativo) em módulos de suporte e genéricos com regras simples, tipicamente leitura/gravação com validação e poucos cálculos. Porque: o ganho de um modelo rico é proporcional à complexidade das regras, que ali é baixa.
3. **DEVERIA** reservar modelo de domínio rico (entidades, objetos de valor, agregados) para subdomínios centrais ou de regras realmente complexas e voláteis. Porque: é onde a diferença competitiva e a taxa de mudança pagam a cerimônia.
4. **DEVE** tratar a escolha do padrão como reversível por módulo e por degraus: promover quando os sintomas de pressão aparecerem, não antes. Porque: migrar de degrau em degrau é incremental e barato; antecipar o degrau mais alto paga o custo sem ter a necessidade.
5. **DEVE** exigir pelo menos um sintoma observável antes de introduzir uma abstração, um padrão de projeto ou uma camada nova (duplicação real de regra em três ou mais lugares, mudança que força editar vários arquivos, teste impossível sem a separação, segunda implementação já existente). Porque: abstração sem evidência é funcionalidade presuntiva e paga os quatro custos de antecipar.
6. **DEVE** distinguir funcionalidade presuntiva de prática habilitadora. Testes, refatoração e integração frequente não são antecipação e nunca se adiam em nome de YAGNI. Porque: sem elas, adiar decisões deixa de ser barato.
7. **DEVE** manter o investimento contínuo e pequeno em design a cada mudança (deixar a área tocada ao menos tão clara quanto estava, melhor se mais), em vez de acumular "dia de limpeza". Porque: complexidade se acumula devagar, por incrementos pequenos, e remover depois custa muito mais.
8. **DEVERIA** reservar parte estável do tempo de desenvolvimento a melhorias de design, na casa de 10% a 20% segundo a posição de um dos autores consultados (sem medição rigorosa). Porque: o investimento contínuo evita o ponto em que o ritmo cai.
9. **DEVE** comparar ao menos duas alternativas antes de fixar uma decisão cara de reverter (interface pública de módulo, formato persistido, fronteira de agregado). Porque: a primeira ideia raramente é a melhor, e o custo de esboçar é pequeno perto do de reverter.
10. **DEVE** decidir rápido e sem cerimônia as decisões baratas de reverter, registrando-as no próprio código (nome, teste, comentário curto do porquê). Porque: deliberar sobre o que se reverte em minutos desperdiça atenção que decisões caras exigem.
11. **DEVE** seguir o estilo existente da base quando o código tocado é local e a divergência é de preferência (nomes, formatação, estrutura de pastas, forma de tratar erro já uniforme), mesmo discordando. Porque: consistência permite aprender uma vez e aplicar em todo lugar; duas convenções para a mesma coisa são complexidade nova.
12. **DEVERIA** melhorar localmente apenas o que se está tocando, e só quando a melhoria for pequena, coberta por teste e separável da mudança funcional (commit ou passo próprio). Porque: melhoria misturada à mudança de comportamento dificulta revisão e reversão.
13. **DEVE** propor mudança de estilo da base como decisão explícita e coletiva, com plano de migração incremental, em vez de aplicá-la por conta própria em um canto. Porque: um canto diferente piora a consistência sem resolver o problema que motivou a discordância.
14. **DEVE** romper o estilo existente apenas quando ele próprio causa defeito, risco de segurança ou impede a mudança pedida; nesse caso, isolar o rompimento e explicar o porquê. Porque: consistência não justifica propagar um erro.
15. **DEVERIA** combinar estilos na mesma base por função: núcleo de regras como funções puras sobre dados imutáveis ou objetos de valor, orquestração e efeitos nas bordas em estilo de objetos com dependências injetadas. Porque: regras puras são fáceis de testar e raciocinar; efeitos precisam de pontos de substituição. Ver [08-paradigma-funcional-e-imutabilidade](./08-paradigma-funcional-e-imutabilidade/INDICE.md) e [09-injecao-de-dependencia](./09-injecao-de-dependencia.md).
16. **EVITAR** introduzir interface, fábrica, injeção de dependência ou camada para trocar algo que nunca será trocado e que não precisa de substituto em teste. Porque: indireção sem segunda implementação nem necessidade de teste só esconde o fluxo.
17. **EVITAR** padrões aplicados por currículo (lista de padrões usados para parecer sofisticado, nome de padrão no lugar de problema nomeado). Porque: padrão é resposta a um problema recorrente; sem o problema, é ruído.
18. **EVITAR** aplicar o conjunto tático de DDD completo (agregados, serviços de domínio, eventos, fábricas, especificações) em cadastros e módulos de transcrição de dados. Porque: sem regras ricas, as classes viram invólucros anêmicos com mais arquivos e o mesmo comportamento.
19. **EVITAR** o oposto: manter roteiro de transação quando a regra já está duplicada em vários scripts e invariantes são violadas por caminhos diferentes. Porque: duplicação de regra complexa é a causa mais comum de inconsistência de dados.
20. **EVITAR** generalizar com base em um único caso de uso. Porque: a generalização deduzida de uma amostra erra o eixo de variação; esperar o segundo e o terceiro caso revela o que realmente varia.
21. **DEVE** decidir, ao escrever código declaradamente descartável (protótipo, experimento, funcionalidade lançada a um subconjunto de usuários), o destino dele: jogar fora de fato ou endurecer antes de entrar no caminho principal. Porque: protótipo que sobrevive sem endurecimento vira o pior dos dois mundos.
22. **DEVE** deixar evidência de cada simplificação consciente (comentário do porquê, `shortcut` com o limite e o gatilho para evoluir, registro de decisão quando for estrutural). Porque: sem o gatilho registrado, a simplificação vira armadilha silenciosa.
23. **DEVERIA** adiar decisões estruturais para o último momento responsável, desde que o custo de adiar seja baixo e haja prática de mudança segura. Porque: informação chega com o tempo, e decisão tardia usa mais informação.
24. **DEVERIA** antecipar o que a experiência da equipe mostra ser sempre caro de adicionar depois (por exemplo, fronteiras de dados persistidos, contratos externos, identificadores, controle de acesso), e adiar o que se refatora barato. Porque: o custo de retroadaptar varia por tipo de decisão, e quem já fez algo várias vezes conhece o custo real.
25. **DEVE** ajustar a estratégia de testes ao padrão de lógica escolhido (ver Decisões), pois o padrão determina onde estão as unidades isoláveis. Porque: teste desalinhado ao padrão fica caro e frágil ou deixa a lógica sem proteção.

## Decisões

**Qual padrão de organização da lógica**

| Se | Faça | Senão |
|---|---|---|
| Módulo de suporte ou genérico, regras simples, fluxo por caso de uso, poucas invariantes entre dados | Roteiro de transação com validações explícitas e subrotinas para tarefas repetidas | Se as regras crescem, siga a próxima linha |
| Estrutura de dados complexa ou muitas tabelas relacionadas, regras ainda simples | Registro ativo (objeto envolve linha de tabela) com camada de serviço orquestrando | Se o objeto cresce sem controle ou a regra se duplica, vá para modelo de domínio |
| Subdomínio central, regras complexas e voláteis, invariantes entre vários dados, duplicação de regra já visível | Modelo de domínio com objetos de valor, entidades e agregados pequenos | Evite o conjunto tático inteiro se só algumas peças têm regra real (use as peças que pagam) |
| Requisito real de histórico completo, auditoria detalhada, múltiplas projeções ou reconstrução temporal | Modelo de domínio com eventos como fonte de verdade | Não adote só por modismo: o custo de aprendizado e de operação é alto |
| Dúvida entre dois degraus | Escolha o mais simples e registre os sintomas que disparam a promoção | Se promover for caro (dados persistidos acoplados ao modelo), compare duas alternativas antes |

**Classificação do módulo ao escolher dose**

| Se o módulo é | Dose de design | Observações |
|---|---|---|
| Central (diferencia o produto, muda muito) | Alta: modelo rico, testes unitários densos, linguagem do negócio no código | Investir mais cedo; é onde a volatilidade cobra mais |
| De suporte (necessário, não diferencia) | Baixa a média: roteiro de transação ou registro ativo, testes de integração | Resistir a enriquecer; simples e legível basta |
| Genérico (problema comum resolvido) | Mínima: adotar o existente e isolar por uma interface fina de adaptação | A decisão construir × comprar está em `../decisoes-e-documentacao/` |
| Descartável (protótipo, experimento) | Mínima, com rota de saída decidida | Endurecer ou jogar fora, nunca deixar crescer |
| Subdomínio que muda de tipo (suporte vira central) | Subir de degrau de forma incremental, com proteção por testes | Reavaliar a classificação periodicamente |

**Design antecipado × emergente**

| Se | Faça | Senão |
|---|---|---|
| Há testes automatizados, integração frequente e prática de refatoração | Deixar o design emergir, com ponto de partida simples e amplo (camadas, forma de acesso a dados) | Construa primeiro essas práticas; sem elas, emergência vira degradação |
| Decisão cara de reverter (dados persistidos, contrato externo, fronteira de agregado) | Pensar antes, comparar alternativas, registrar a decisão | Se é barata, decida rápido |
| Requisito incerto ou ainda não validado com usuário | Fazer a versão mais simples e validar | Não construir flexibilidade presuntiva |
| Equipe já construiu o mesmo tipo de módulo várias vezes e conhece o custo real | Antecipar o que sempre foi caro de retroadaptar | Equipe inexperiente no tema adia e aprende |
| Dois casos de uso semelhantes aparecem | Tolerar a duplicação e observar | Com o terceiro, extrair com base no que realmente variou |

**Estilo existente × melhoria local**

| Se | Faça | Senão |
|---|---|---|
| A divergência é de gosto (nome, formatação, organização equivalente) | Seguir o estilo existente | Propor padronização coletiva se o incômodo for recorrente |
| O estilo existente causa defeito, risco ou bloqueia a mudança | Corrigir o mínimo necessário, isolado, com teste, e explicar | Não propagar o erro para código novo |
| Melhoria é pequena, localizada e coberta por teste | Fazer em passo separado da mudança funcional | Se é grande, abrir tarefa própria |
| Código tocado é legado sem testes | Cobrir com teste de caracterização e usar costuras antes de reestruturar (ver [24-codigo-legado-e-costuras](./24-codigo-legado-e-costuras.md)) | Não reestruturar às cegas |
| Equipe quer mudar a convenção da base | Decisão explícita com plano incremental e ferramenta que a verifique | Um canto diferente é pior que dois estilos consistentes por área |

**Estilo orientado a objetos × funcional**

| Se | Faça | Senão |
|---|---|---|
| Regra de negócio calculável a partir de dados de entrada (preço, elegibilidade, validação) | Funções puras sobre dados imutáveis ou objetos de valor | Se depende de estado com ciclo de vida e identidade, use entidade |
| Operação com efeito (gravar, enviar, ler relógio) | Concentrar na borda, com dependência injetada | Efeitos misturados à regra tornam o teste caro |
| A base já é fortemente de um estilo | Seguir o estilo dominante da área e introduzir o outro apenas no núcleo onde pague | Não importar o outro estilo inteiro |

**Reversibilidade e esforço de análise**

| Se a decisão é | Faça | Senão |
|---|---|---|
| Interna a um módulo (nome, algoritmo, estrutura auxiliar) | Decidir já, cobrir com teste | Refatorar depois, sem registro formal |
| Interface pública entre módulos da mesma base | Comparar duas formas de interface, preferir a mais simples e geral | Se há um só consumidor, manter específica |
| Formato persistido, contrato com consumidor externo ou identificador exposto | Análise prévia, alternativas, registro de decisão, plano de evolução compatível | Não improvisar |
| Fronteira de agregado que virou esquema de dados | Tratar como decisão cara e validar com casos reais de transação | Evitar agregados grandes por precaução |

**Excesso × falta de engenharia (diagnóstico)**

| Se o sintoma dominante é | O diagnóstico provável | Faça |
|---|---|---|
| Mudança simples exige editar muitos arquivos e camadas que só repassam chamadas | Excesso de engenharia | Colapsar camadas sem função; aprofundar módulos |
| Interface com uma só implementação, sem necessidade de teste | Excesso de engenharia | Remover a interface, reintroduzir quando surgir a segunda |
| Classes sem comportamento, lógica toda em serviços | Modelo anêmico: ou falta de modelo onde há regra, ou excesso onde não há | Verificar se há regra complexa; se não, assumir roteiro de transação |
| A mesma regra complexa copiada em vários caminhos, divergindo | Falta de engenharia | Centralizar a regra; promover o degrau |
| Funções com muitas responsabilidades e condicionais encadeadas por tipo | Falta de engenharia | Extrair, nomear, isolar |
| Medo de mexer, ausência de testes, correção que quebra outra área | Falta de engenharia (e de segurança de mudança) | Testes de caracterização e refatoração em pequenos passos |
| Novo integrante demora semanas para a primeira mudança em módulo simples | Excesso ou obscuridade | Simplificar o fluxo; documentar o porquê |

> Nota (posição minoritária): uma corrente prefere investir pesado em design desde o início e rejeita a dicotomia "entregar rápido e consertar depois" mesmo para a primeira versão, reconhecendo exceção apenas em produtos muito iniciais onde a velocidade até o primeiro lançamento domina. Outra corrente, mais próxima do design evolutivo, afirma que é mais fácil refatorar um excesso de design do que um design inexistente, e portanto na dúvida erra-se para o lado simples. Este tópico adota a posição dominante: começar simples, com práticas de mudança segura, e investir em estrutura onde há evidência de pressão.

> Nota (posição minoritária): a recomendação de seguir primeiro o estilo existente é a norma; há quem defenda corrigir proativamente a base inteira ("regra do escoteiro" ampliada). A forma segura é a melhoria incremental, local e coberta por teste, nunca a reescrita de convenção por um indivíduo.

## Checklist

**Ao planejar**

- [ ] Classifiquei o módulo (central, suporte, genérico, descartável) e registrei a hipótese de volatilidade?
- [ ] Escolhi o degrau mais simples que dá conta das regras conhecidas e anotei os sintomas que disparam a promoção?
- [ ] Listei as decisões do módulo por custo de reverter e separei as caras das baratas?
- [ ] Para as caras (formato persistido, contrato externo, fronteira de agregado, identificador), comparei ao menos duas alternativas?
- [ ] Verifiquei se há testes automatizados, integração frequente e refatoração suficientes para adiar decisões baratas?
- [ ] Cada abstração, camada ou padrão previsto resolve um problema que já existe, e não um futuro presumido?
- [ ] Li a área vizinha para conhecer o estilo, as convenções e os módulos reutilizáveis antes de decidir a forma?
- [ ] Defini o destino de qualquer parte descartável (jogar fora ou endurecer) e quem decide?
- [ ] Conferi o custo em cerimônia, aprendizado e rastreabilidade da técnica que vou usar para a equipe real?

**Ao revisar**

- [ ] O diff segue o estilo do entorno, ou a divergência está justificada por defeito, risco ou bloqueio?
- [ ] Alguma interface, fábrica, camada ou injeção existe sem segunda implementação e sem necessidade de teste?
- [ ] Há abstração criada a partir de um único caso de uso?
- [ ] Há regra complexa duplicada que pede centralização, ou classes sem comportamento que sugerem excesso de modelo?
- [ ] Melhorias oportunistas estão separadas da mudança funcional e cobertas por teste?
- [ ] Decisões caras de reverter foram registradas com o motivo e o gatilho de revisão?
- [ ] Simplificações conscientes têm comentário do porquê e do limite?
- [ ] A estratégia de testes combina com o padrão de lógica usado (unitário no modelo rico, integração no registro ativo, ponta a ponta no roteiro)?
- [ ] A complexidade acrescentada é proporcional à complexidade essencial do módulo?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cadastro simples com entidade, objeto de valor para cada campo, agregado, serviço de domínio, evento e repositório | Reduzir a roteiro de transação ou registro ativo; manter só as peças com regra real |
| Padrões escolhidos por lista ("temos fábrica, estratégia e observador") e não por problema | Remover os que não resolvem sintoma observável; nomear o problema antes do padrão |
| Interface com uma implementação e só um chamador, criada "para poder trocar" | Remover a interface; reintroduzir na segunda implementação |
| Configuração e parâmetros para cenários que ninguém pediu | Remover; pedir o requisito real |
| Hierarquia de herança profunda para variações ainda hipotéticas | Composição, ou código direto até surgirem as variações |
| Muitas classes pequenas e rasas, cada uma com interface quase do tamanho da implementação | Fundir; buscar módulos mais profundos, com interface simples |
| Camadas que só repassam chamadas e dados sem acrescentar abstração | Colapsar camadas |
| Lógica complexa inteira em scripts longos e duplicados entre casos de uso | Promover o degrau: extrair regra para objetos de valor e entidades |
| "Depois a gente limpa": ritmo cai a cada iteração e a limpeza nunca acontece | Investimento contínuo e pequeno; tratar a degradação como dívida imprudente |
| Design especulativo ("vai precisar de multilocação/plugins/microserviços") sem requisito | Aplicar YAGNI à capacidade; manter prática habilitadora |
| Protótipo que virou produção sem endurecimento | Decidir: reescrever atrás de uma fronteira ou endurecer com testes |
| Arquitetura sacrificial sem fronteiras modulares | Investir primeiro nas fronteiras; a substituição depende delas |
| Reescrita total por uma equipe nova que desgosta do código herdado | Substituir módulo a módulo, com quem conhece o contexto; reescrever só o inviável |
| Uma pessoa troca a convenção num canto da base | Reverter ou levar à decisão coletiva com plano incremental |
| Obedecer ao estilo existente mesmo quando ele causa defeito | Corrigir o mínimo, isolado e justificado |
| Tomar o "emergente" como ausência de design: ninguém vigia a qualidade e ninguém remove o código ruim | Atribuir responsabilidade de guarda de qualidade; medir sinais como dificuldade de mudar e volume de código removido |
| Modelo rico adotado e logo contornado (lógica reaparece em serviços, regras em consultas) | Revisar se o módulo precisava do modelo; se sim, reforçar o encapsulamento, se não, simplificar |
| Event sourcing sem requisito de histórico, auditoria ou projeções | Voltar ao degrau anterior; reavaliar quando o requisito surgir |

## Exemplo agnóstico

Cenário: sistema de cobrança com dois módulos. O módulo A (cadastro de formas de pagamento) apenas valida e grava. O módulo B (cálculo de tarifa) combina plano, uso, descontos acumulativos, exceções por contrato e arredondamentos, e muda a cada trimestre.

```text
decisão do módulo A (suporte, regras simples, baixa volatilidade)
  padrão: roteiro de transação
  forma:
    func cadastrarFormaPagamento(entrada):
        validar(entrada)                 // regras explícitas e curtas
        se existeDuplicada(entrada): erro
        gravar(entrada)
  testes: poucos, de ponta a ponta no caso de uso
  gatilho de promoção: regra de negócio nova que apareça duplicada em 3 lugares

decisão do módulo B (central, regras complexas e voláteis)
  padrão: modelo de domínio, com núcleo puro
  forma:
    objeto de valor Dinheiro(valor, moeda)                 // imutável, com arredondamento único
    objeto de valor PeriodoDeCobranca(inicio, fim)
    func calcularTarifa(plano, uso, descontos, contrato) -> DetalheDeTarifa
        // função pura: sem acesso a dados, relógio ou rede
    serviço de aplicação:
        carregar(plano, uso, contrato)   // borda com dependências injetadas
        detalhe = calcularTarifa(...)
        gravar(detalhe)
  testes: muitos unitários sobre o núcleo puro; um de integração na borda
  gatilho de promoção a eventos: requisito de reconstruir cobrança de qualquer data passada

decisões por reversibilidade
  nome interno, estrutura auxiliar         -> decidir já
  assinatura de calcularTarifa             -> comparar duas formas antes de fixar
  formato do detalhe gravado/exposto       -> decisão cara: registrar, versionar, plano de evolução

sintomas observados depois de seis meses
  módulo A permaneceu simples; nenhuma promoção
  módulo B: regra de desconto duplicada no módulo de relatório -> centralizar no núcleo puro
```

Tentação a recusar: criar para o módulo A interface de repositório, fábrica e agregado "por padronização". Tentação oposta: calcular a tarifa em um roteiro longo com condicionais por contrato dentro do caso de uso.

## Referências

**Livros**

- John Ousterhout, *A Philosophy of Software Design*, caps. 1, 3, 9, 11, 16, 17, 19 (complexidade, programação estratégica e tática, investimento de 10% a 20%, projetar duas vezes, consistência, tendências) — https://dev.to/carstenbehrens/summary-of-a-philosophy-of-software-design-by-john-ousterhout-c52 (resumo por capítulo, não é o livro) e https://lethain.com/notes-philosophy-software-design/ (notas) — embasa: investimento contínuo em design, "projetar duas vezes", consistência com limite, ressalva para produtos muito iniciais. (livro não aberto: citado por conhecimento consolidado; regras confirmadas por duas resenhas abertas)
- Vlad Khononov, *Learning Domain-Driven Design*, caps. 5, 6 e 10 (padrões de lógica de negócio e heurísticas de design) — https://books.google.com/books?id=jSVhzgEACAAJ (registro do livro, sem texto) e resumo do capítulo em https://www.endpointdev.com/blog/2026/04/implementing-business-logic-ddd-part-2/ e https://www.endpointdev.com/blog/2026/05/applying-it-in-practice-ddd-part-4/ — embasa: escala roteiro de transação, registro ativo, modelo de domínio e eventos conforme complexidade; migração entre degraus; teste alinhado ao padrão. (livro não aberto: o texto do editor retornou acesso negado; citado por conhecimento consolidado, capítulo 10, e confirmado por fontes abertas acima. A associação explícita padrão × tipo de subdomínio é inferência dessas fontes, não citação.)
- Martin Fowler, *Patterns of Enterprise Application Architecture*, cap. 9 (organização da lógica de domínio) — https://martinfowler.com/eaaCatalog/transactionScript.html e https://martinfowler.com/eaaCatalog/domainModel.html (verbetes do catálogo; o critério de escolha detalhado está no capítulo, não aberto) — embasa: definição dos padrões roteiro de transação e modelo de domínio, e a associação do modelo de domínio a lógica complexa.
- Kent Beck, *Extreme Programming Explained*, e *Tidy First?* — (não aberto: citado por conhecimento consolidado; cap. de projeto incremental, e a ideia de separar arrumação da mudança funcional) — embasa: a regra de separar melhoria oportunista da mudança de comportamento; o princípio de projeto incremental é confirmado pelos artigos abertos abaixo.

**Artigos/papers**

- Martin Fowler, "Is Design Dead?" — https://martinfowler.com/articles/designDead.html — embasa: design planejado × evolutivo, custo de mudança, práticas habilitadoras, YAGNI, ponto de partida arquitetural amplo, reversibilidade, vontade de projetar, quais temas são difíceis de refatorar.
- Frederick P. Brooks, "No Silver Bullet: Essence and Accidents of Software Engineering" — (não aberto: o PDF foi baixado mas o texto não foi extraível; citado por conhecimento consolidado) — embasa: distinção entre complexidade essencial e acidental usada em Conceitos.

**Blogs**

- Martin Fowler, bliki, "Design Stamina Hypothesis" — https://martinfowler.com/bliki/DesignStaminaHypothesis.html — embasa: curva com e sem design, ponto de cruzamento, "semanas, não meses".
- Martin Fowler, bliki, "Yagni" — https://martinfowler.com/bliki/Yagni.html — embasa: quatro custos de funcionalidade presuntiva, distinção para arquitetura habilitadora, ressalvas.
- Martin Fowler, bliki, "Sacrificial Architecture" — https://martinfowler.com/bliki/SacrificialArchitecture.html — embasa: aceitar substituição, modularidade como condição, qualidade interna não sacrificada, quem decide descartar.
- Martin Fowler, bliki, "Technical Debt Quadrant" — https://martinfowler.com/bliki/TechnicalDebtQuadrant.html — embasa: dívida prudente × imprudente, deliberada × inadvertida.

**Sites/guias de referência**

- (nenhum além dos acima)
