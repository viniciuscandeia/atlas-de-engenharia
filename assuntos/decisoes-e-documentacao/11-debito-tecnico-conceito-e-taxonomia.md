---
assunto: decisoes-e-documentacao
topico: debito-tecnico-conceito-e-taxonomia
resumo: "Define débito técnico (principal, juros, limites da metáfora), o quadrante deliberado/inadvertido × prudente/imprudente, a taxonomia de tipos (com destaque ao arquitetural e aos de ML) e quando contrair débito é racional."
quando_ler: "ao decidir tomar um atalho de design ou implementação, ao classificar um problema como débito, defeito ou funcionalidade faltante, ou ao justificar a stakeholders por que um sistema desacelera"
relacionados: [decisoes-e-documentacao/01-fundamentos-de-decisoes-arquiteturais, decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, decisoes-e-documentacao/08-arquitetura-evolutiva, decisoes-e-documentacao/10-conformidade-e-erosao-arquitetural, decisoes-e-documentacao/12-gestao-de-debito-tecnico, decisoes-e-documentacao/15-ciclo-de-vida-e-atualizacao-de-dependencias, design-de-codigo, testes-e-qualidade, ia-como-componente]
---
# Débito técnico: conceito e taxonomia

## Conceitos

**Definição de trabalho.** Débito técnico é o conjunto de escolhas de design ou implementação que trazem ganho no curto prazo e criam um contexto técnico em que mudanças futuras ficam mais caras ou inviáveis. É um passivo contingente: só importa na medida em que o sistema precisa evoluir naquela região. O impacto recai sobre qualidades internas (manutenibilidade, evolutividade, testabilidade), não sobre o comportamento externo correto.

**A metáfora financeira e seus termos.**

| Termo | Significado técnico |
|---|---|
| Empréstimo | Entregar antes de o código refletir o entendimento completo do domínio, ou aceitar um atalho para ganhar tempo. |
| Principal | Esforço estimado para eliminar a causa (reestruturar, reescrever, cobrir com testes). Ex.: 5 dias para limpar a estrutura. |
| Juros | Esforço ou risco extra cobrado a cada mudança ou operação sobre a região comprometida. Ex.: uma funcionalidade que custaria 4 dias custa 6; os 2 dias extras são os juros. |
| Amortização | Pagamento parcial do principal (refatorar só a área que será alterada agora). |
| Inadimplência | Os juros consomem a capacidade da equipe e o progresso tende a zero; segue-se reescrita ou paralisia. |
| Passivo contingente | Dívida que só gera custo se a região for tocada ou se a qualidade interna for exigida. |

**Juros incidem sobre uso, não sobre tempo.** Código ruim e estável, que ninguém altera, quase não cobra juros. Região de alta atividade cobra juros a cada mudança. Isso difere da dívida financeira, em que os juros correm com o calendário, e é a primeira limitação da metáfora.

**Origem do conceito (posição dominante).** A metáfora foi cunhada para justificar refatoração: entregar código na primeira versão é como contrair dívida, útil para ganhar experiência, e o programa precisa ser reorganizado para refletir o que a equipe aprendeu. Os juros são o atrito de continuar com um código desalinhado do entendimento atual. O autor da metáfora esclareceu depois que ela não autoriza escrever código ruim de propósito; o código deve expressar o entendimento atual, ainda que parcial, para que a refatoração futura seja viável. Leitura corrente: o débito "puro" nasce de aprendizado posterior, não de negligência.

**O que NÃO é débito técnico (fronteiras).**

| Item | Classificação correta | Teste |
|---|---|---|
| Defeito que afeta o comportamento externo | Defeito (dívida de qualidade, na terminologia de alguns autores) | O usuário observa resultado errado hoje? |
| Funcionalidade faltante, errada ou atrasada | Dívida de produto/funcionalidade, ou backlog | O sistema deixa de oferecer algo que o negócio quer? |
| Experiência de uso inconsistente | Dívida de experiência de uso | O problema está na interface percebida, não na estrutura interna? |
| Falta de habilidade na equipe, processo ausente | Dívida de habilidade ou de processo | A causa é pessoa ou método, e não artefato do sistema? |
| Código ruim sem custo mensurável de mudança | Qualidade interna baixa; débito só se houver juros prováveis | Alguém precisará mudar essa região? |
| Código ruim por desconhecimento de boas práticas | Débito imprudente-inadvertido (ver quadrante); muitos autores o tratam como "bagunça", não como dívida | A equipe sabe que o atalho existe? |

> Nota (posição minoritária): parte da literatura trata a "bagunça" por ignorância como algo distinto de débito, porque débito pressupõe uma decisão. A posição dominante na bibliografia de engenharia é classificá-la como débito imprudente, pois o custo de mudança é idêntico e o rótulo "não é dívida" tende a esconder o problema. Esta base adota a posição dominante.

**Débito potencial × débito real.** Potencial é qualquer coisa "não totalmente certa" no sistema. Real é o subconjunto que impede o progresso agora. Só o real cobra juros hoje; o potencial deve ser observado, não necessariamente pago.

### Quadrante: deliberado/inadvertido × prudente/imprudente

| | Deliberado | Inadvertido |
|---|---|---|
| **Prudente** | "Entregamos agora e arcamos com as consequências": atalho consciente, com custo estimado e plano de pagamento. | "Agora sabemos como deveria ter sido": aprendizado posterior. Inevitável mesmo em boas equipes. |
| **Imprudente** | "Não temos tempo para design": conhece-se a boa prática e ignora-se, subestimando onde começa a compensar o bom design. | "O que é camada?": desconhecimento de práticas, dívida acumulada sem noção da dimensão. |

Dimensões úteis, em ordem de importância: (1) prudente × imprudente, que mede a qualidade da decisão; (2) deliberado × inadvertido, que mede a consciência. A pergunta útil não é "isto é débito?", e sim "que tipo de débito é, e o ganho compensa os juros?".

**Linha de retorno do design.** Há um ponto a partir do qual design cuidadoso passa a acelerar a entrega. Segundo a hipótese da resistência do design (ver [08](./08-arquitetura-evolutiva.md)), ele chega em geral em semanas; é juízo de experiência, não medição. Se a estimativa valer, o atalho "para ganhar tempo" atrasa o próprio projeto que o contraiu.

### Taxonomia por tipo

Classificação por **onde o custo mora**. Um mesmo item pode ter mais de um tipo; registre o dominante.

| Tipo | O que é | Sintoma observável | Visibilidade | Custo ao longo do tempo |
|---|---|---|---|---|
| Código | Duplicação, complexidade excessiva, nomes ruins, funções gigantes | Mudança local exige entender muito; revisões lentas | Alta (análise estática detecta) | Baixo a médio, localizado |
| Design | Violação de coesão e acoplamento entre módulos; abstrações erradas | Mudança em um módulo quebra vizinhos | Média | Médio, cresce com o acoplamento |
| Arquitetura | Decisões estruturais (decomposição, fronteiras, estilo, plataforma, comunicação entre componentes) que não atendem mais aos requisitos de qualidade | Atributos como escalabilidade, segurança e implantação independente não são alcançáveis sem reestruturar | Baixa (invisível a ferramentas locais) | Alto, compõe-se e pode forçar reescrita |
| Testes | Cobertura insuficiente, testes lentos ou frágeis, falta de testes de regressão | Medo de alterar; verificação manual cara; defeitos escapam | Média | Médio a alto: encarece toda mudança futura |
| Documentação | Documentação ausente, desatualizada ou que não registra decisões | Conhecimento tácito, dependência de pessoas específicas | Média | Médio; alto quando a equipe gira |
| Infraestrutura e implantação | Etapas manuais, scripts frágeis, ambientes divergentes, pipeline lento | Entregas arriscadas e raras | Média | Médio a alto, sobe com a frequência de entrega |
| Dependências | Bibliotecas e plataformas defasadas ou sem suporte | Vulnerabilidades, incompatibilidades, migração forçada em bloco | Alta (versões são observáveis) | Cresce com o atraso; ver [ciclo de vida de dependências](./15-ciclo-de-vida-e-atualizacao-de-dependencias.md) |
| Dados | Esquemas mal modelados, dados duplicados ou sem dono, migrações adiadas | Inconsistências, consultas e migrações caras | Baixa | Alto: dados sobrevivem ao código |
| Autoadmitido | Marcadores deixados por quem escreveu ("corrigir depois", atalhos comentados) | Marcadores no código e no gerenciador de tarefas | Alta | Variável; é o ponto de partida do inventário |
| Específicos de aprendizado de máquina | Ver subseção abaixo | Modelo difícil de alterar sem efeitos colaterais | Muito baixa | Alto |

**Débito arquitetural: o mais caro e o menos visível.** Tem o maior custo de posse porque as escolhas estruturais (decomposição em camadas e componentes, plataforma e linguagem, estilo de comunicação, organização das equipes, comprar versus construir) condicionam todas as demais. Três propriedades o distinguem:

1. **Invisível a métricas locais.** Código de boa qualidade pode compor um sistema com débito arquitetural grave; análise estática por arquivo não o enxerga.
2. **Juros sistêmicos.** Cobra em todas as mudanças que cruzam a fronteira mal traçada e em atributos de qualidade (desempenho, segurança, escalabilidade), não só em esforço de desenvolvimento.
3. **Pagamento caro e arriscado.** A amortização exige reestruturação ou rearquitetura, não refatoração localizada; em casos extremos termina em reescrita com grande risco de negócio.

Pode nascer de decisão deliberada (atalho estrutural para validar mercado), de aprendizado posterior (o contexto mudou e a estrutura deixou de servir) ou de ausência de decisão (a arquitetura "emergiu" sem que ninguém a escolhesse). O terceiro caso é o mais comum e o mais danoso. A degradação gradual por violações acumuladas é tratada em [conformidade e erosão arquitetural](./10-conformidade-e-erosao-arquitetural.md).

**Débito específico de sistemas com aprendizado de máquina.** Soma-se ao débito tradicional e é pior, pois erode fronteiras de abstração que o código tradicional preserva com encapsulamento:

| Débito | Definição | Efeito |
|---|---|---|
| Emaranhamento | Sinais de entrada se misturam; "mudar qualquer coisa muda tudo" | Impossível melhorar um componente isoladamente |
| Cascata de correções | Modelo B pequeno corrige a saída do modelo A | Cria dependência; melhorar A pode piorar o conjunto |
| Consumidores não declarados | Outros sistemas usam silenciosamente a saída do modelo, sem contrato | Mudança no modelo quebra o que ninguém sabe que existe |
| Dependências de dados instáveis | Entradas produzidas por outro sistema que muda sem aviso | Comportamento do modelo muda sem alteração no seu código |
| Dependências de dados subutilizadas | Variáveis legadas, empacotadas ou marginais mantidas sem ganho | Vulnerabilidade a mudanças sem benefício |
| Laços de realimentação | O modelo influencia os dados de treino futuros, direta ou indiretamente | Comportamento difícil de analisar antes do lançamento |
| Código de cola | Grande massa de código para encaixar pacotes genéricos | Prende a soluções específicas; o código de aprendizado vira parcela mínima do total |
| Selvas de pipeline | Preparação de dados que cresce por acréscimos | Difícil de testar, depurar e evoluir |
| Caminhos experimentais mortos | Ramos de experimento mantidos no código de produção | Complexidade de teste que cresce combinatoriamente |
| Débito de abstração | Falta de abstrações firmes para o domínio | Fronteiras borradas |
| Débito de configuração | Configuração extensa, sem revisão nem testes | Erros caros; linhas de configuração podem superar as de código |
| Mudanças no mundo externo | Distribuições e limiares deixam de valer | Degradação silenciosa; exige monitoramento contínuo |

Aprofundamento de operação e testes desses sistemas: [ia-como-componente](../ia-como-componente/).

**Dinâmica de acúmulo e composição.**

1. Todo sistema acumula débito, mesmo sem erro de processo, pelo simples aprendizado e pela mudança de contexto.
2. Pressão constante de prazo aumenta o principal e a taxa de contração.
3. **Juros compostos por acoplamento:** um débito em região central aumenta o custo de pagar os débitos que dependem dela; atalhos sobre atalhos encarecem a própria remediação.
4. **Juros compostos por perda de capacidade:** quanto menor a capacidade livre da equipe, menos se paga, mais juros se cobram.
5. **Ciclo de inadimplência:** testes insuficientes, depois medo de mudar, depois mudanças maiores e menos frequentes, depois mais defeitos, depois mais pressão, depois menos testes.
6. Sistemas antigos acumulam perda de conhecimento (documentação ausente, pessoas que saíram) como forma adicional de juros.

**Quando os juros inviabilizam o sistema.** Sinais: velocidade de entrega cai de forma contínua sem mudança de escopo; esforço de regressão manual cresce; funcionalidades simples exigem alterações em muitas regiões; a equipe só consegue mudar o que conhece; o custo de uma reescrita passa a parecer menor que o de continuar.

## Regras

1. **DEVE** classificar todo problema estrutural antes de chamá-lo de débito, usando as fronteiras da seção Conceitos (defeito, funcionalidade faltante, experiência de uso, processo). Porque: rotular tudo como débito esvazia o conceito e mistura backlog de produto com custo de mudança.
2. **DEVE** descrever cada débito por tripla: causa, principal (esforço para eliminar) e juros (custo recorrente e onde incide). Porque: sem juros explícitos não há como comparar pagar versus conviver.
3. **DEVE** registrar o atalho deliberado no momento em que é decidido, com contexto, alternativa rejeitada, juros esperados, gatilho de pagamento e responsável, em um registro de decisão (ver [registros de decisão de arquitetura](./03-registros-de-decisao-de-arquitetura.md)). Porque: débito sem registro vira inadvertido e some da conversa.
4. **DEVE** tratar débito arquitetural como categoria própria, com revisão periódica contra os requisitos de qualidade vigentes. Porque: ferramentas locais não o detectam e ele tem o maior custo de posse.
5. **DEVE** estimar juros pela frequência de mudança da região, pelo esforço extra por mudança e pelo risco de incidente, e não pelo "tamanho da sujeira". Porque: código feio e estável cobra pouco.
6. **DEVE** separar débito prudente de imprudente ao decidir; só o prudente-deliberado e o prudente-inadvertido são aceitáveis como política. Porque: o imprudente cobra juros sem que ninguém os tenha avaliado, e a perda de velocidade pode chegar já em semanas (estimativa de experiência, ver [08](./08-arquitetura-evolutiva.md)).
7. **DEVERIA** contrair débito deliberado apenas com horizonte de pagamento definido (evento, data ou condição) ou com decisão explícita de nunca pagar (produto descartável). Porque: débito sem horizonte é premissa de que os juros nunca importarão.
8. **DEVERIA** pagar por amortização na região que será alterada (princípio do escoteiro) em vez de projetos grandes de limpeza isolados. Porque: concentra o pagamento onde há juros.
9. **DEVERIA** acrescentar a categoria de débitos de aprendizado de máquina (entradas não versionadas, consumidores sem contrato, laços de realimentação, configuração) à revisão de qualquer sistema que contenha modelos. Porque: eles não aparecem em análise de código.
10. **EVITAR** usar a metáfora para justificar baixa qualidade ("depois a gente paga"). Porque: o autor da metáfora a rejeitou para esse uso e, na prática, a dívida cobra antes do prazo previsto.
11. **EVITAR** atribuir valor monetário exato ao débito total. Porque: produtividade não é mensurável com precisão; estimativas de principal e juros têm baixa confiança e devem ser expressas como faixas.
12. **EVITAR** decidir pagar débito apenas pela facilidade. Porque: o que importa é o que impede o progresso, não o que é mais barato de corrigir.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Atalho permite validar mercado ou cumprir prazo fixo de alto valor, e a região tem alta chance de descarte | Contraia o débito como prudente-deliberado, registre, defina gatilho de pagamento | Faça a versão limpa mínima: o ganho de prazo é pequeno |
| A região é estável, raramente alterada, e a substituição está prevista | Conviva e registre como débito de baixo juro; não pague | Se houver alteração frequente, amortize junto com a mudança |
| O problema é comportamento externo errado | Trate como defeito, com prioridade de defeito | Se não houver efeito externo, avalie como débito |
| O problema é algo que o negócio quer e o sistema não oferece | Trate como funcionalidade faltante no backlog de produto | Se faltar também estrutura que a viabilize, abra débito separado |
| Atalho tocaria fronteira estrutural, plataforma, modelo de dados compartilhado ou contrato público | Exija decisão arquitetural formal (nível de registro de decisão), pois é de pagamento caro | Se for local e reversível, decisão de equipe basta |
| Juros crescem a cada ciclo e a região é central | Priorize amortização; considere rearquitetura | Se juros estáveis e baixos, mantenha monitorados |
| Sistema com modelos de aprendizado de máquina | Versione entradas, declare consumidores, monitore distribuição, revise configuração | Sem esses controles, trate o sistema como de alto risco de débito |
| Equipe desconhece boas práticas relevantes | Classifique como imprudente-inadvertido e ataque a causa (capacitação, revisão) | Se a causa for aprendizado do domínio, é prudente-inadvertido: refatore |

> Nota (posição minoritária): alguns autores defendem abandonar o termo "débito" e falar em "custo de mudança" ou "dívida de entendimento", argumentando que a metáfora financeira induz a medir em dinheiro e a tratar atalhos como crédito legítimo. A posição dominante mantém o termo como ferramenta de comunicação com não técnicos, desde que principal e juros sejam descritos como estimativas de esforço e risco.

## Checklist

**Ao planejar**

- [ ] O item é mesmo débito, e não defeito, funcionalidade faltante, experiência de uso ou lacuna de processo?
- [ ] O débito é deliberado? Se sim, há registro com contexto, alternativa, juros esperados, gatilho de pagamento e dono?
- [ ] Os juros foram estimados pela frequência de mudança da região, e não pela feiura?
- [ ] O atalho toca fronteira estrutural, dado compartilhado ou contrato público? Se sim, passou por decisão arquitetural?
- [ ] Existe horizonte de pagamento ou decisão explícita de descartar?
- [ ] A equipe sabe qual é o custo do atalho em semanas, não só no dia da entrega?
- [ ] Em sistema com modelos, entradas, consumidores e configuração estão versionados e declarados?

**Ao revisar**

- [ ] Cada débito listado tem tipo dominante, causa, principal e juros?
- [ ] Débitos deliberados registrados continuam com o gatilho válido ou venceram?
- [ ] Há débito arquitetural que nenhuma ferramenta local aponta (cruzar requisitos de qualidade atuais com a estrutura)?
- [ ] A velocidade de entrega nas regiões mais alteradas está caindo?
- [ ] Existem marcadores autoadmitidos sem item correspondente em registro?
- [ ] Há consumidores não declarados ou dependências de dados sem dono?
- [ ] O rótulo "débito" está sendo usado para justificar descuido?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Todo problema do sistema é chamado de "débito técnico" | Reclassificar em defeito, funcionalidade, experiência de uso ou processo |
| "Vamos fazer rápido e depois a gente arruma", sem registro nem gatilho | Registrar como decisão com horizonte; sem horizonte, não contrair |
| Atalho em fronteira estrutural tomado por uma pessoa em um ticket | Elevar a decisão arquitetural com registro e revisão |
| Débito listado só por métricas de análise estática | Complementar com revisão de design por cenários de qualidade e relato das equipes |
| Reescrita total proposta como pagamento de débito local | Comparar com amortização incremental; reescrita só com ganho demonstrado |
| Estimativa de "R$ de débito" apresentada como número exato | Expressar faixas de esforço e frequência de incidência, com nível de confiança |
| Código estável e feio ocupa a fila de pagamento | Adiar: juros só incidem quando se muda |
| Modelo de aprendizado de máquina consome saída de outro modelo sem contrato | Declarar dependência, versionar o sinal e monitorar mudança |
| Experimentos antigos acumulados no caminho de produção | Remover ramos mortos; exigir data de expiração de experimento |
| "A equipe é nova, por isso o código é assim" | Tratar como imprudente-inadvertido e investir em revisão e capacitação |
| Débito tratado só como assunto do time técnico | Levar juros e riscos ao negócio em termos de prazo, risco e capacidade |

## Exemplo agnóstico

Registro de débito deliberado (pseudocódigo de esquema neutro):

```
debito:
  id: DT-0042
  tipo_dominante: arquitetura
  quadrante: deliberado-prudente
  contexto: "lançar em um novo mercado em 6 semanas; regras de localização espalhadas por condicionais"
  atalho: "flags de região nas regras de negócio em vez de módulo de localização"
  alternativa_rejeitada: "módulo de localização com configuração por região (+5 semanas)"
  principal_estimado: "15 a 25 dias-pessoa para extrair o módulo"
  juros:
    esforco_extra_por_mudanca: "1 a 2 dias-pessoa (25% a 50% de uma mudança típica de 4 dias)"
    frequencia_de_mudanca: "~6 mudanças por trimestre (2 por mês)"
    risco: "regressão entre regiões"
  gatilho_de_pagamento: "ao entrar o terceiro mercado OU juros acima de 2 dias-pessoa por mudança"
  dono: "equipe de pedidos"
  revisar_em: "2027-03-01"
  registro_de_decisao: "ADR-0117"
```

Cálculo de decisão (pagar × conviver):

```
juros_por_mes = mudancas_por_mes * esforco_extra_por_mudanca    # 2 * (1 a 2) = 2 a 4 dias por mês
meses_para_quitar_pelo_juros = principal / juros_por_mes        # 15/4 a 25/2 = cerca de 4 a 12 meses
se meses_para_quitar_pelo_juros < horizonte_de_vida_da_regiao: pagar
senão: conviver e revisar no gatilho
```

## Referências

**Livros**

- Philippe Kruchten, Robert Nord, Ipek Ozkaya, *Managing Technical Debt: Reducing Friction in Software Development*, cap. 1 e visão geral — https://www.infoq.com/articles/book-review-managing-technical-debt — embasa: definição como passivo contingente, juros acumulados e recorrentes, débito potencial × real, débito arquitetural como o de maior custo, medição por registro de débitos (texto do livro não aberto: a amostra oficial da editora, em https://ptgmedia.pearsoncmg.com/images/9780135645932/samplepages/9780135645932_Sample.pdf, é só imagem e não pôde ser lida; usada a entrevista com os autores e o relato do SEI)

**Artigos/papers**

- D. Sculley et al., *Hidden Technical Debt in Machine Learning Systems*, NeurIPS 2015 — https://papers.nips.cc/paper_files/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf — embasa: débitos específicos de aprendizado de máquina (emaranhamento, cascatas de correção, consumidores não declarados, dependências de dados, laços de realimentação, código de cola, selvas de pipeline, caminhos mortos, configuração)
- R. Nord, I. Ozkaya, P. Kruchten, *Managing the Consequences of Technical Debt: 5 Stories from the Field* (SEI, 2019) — https://www.sei.cmu.edu/blog/managing-the-consequences-of-technical-debt-5-stories-from-the-field — embasa: definição, passivo contingente, dívida "boa" e "ruim", débito de design sobre código limpo, consequências observadas

**Blogs**

- Martin Fowler, *Technical Debt* — https://martinfowler.com/bliki/TechnicalDebt.html — embasa: principal, juros, exemplo 4 × 6 dias, juros só incidem sobre o que muda, limites da metáfora, linha de sustentabilidade do design
- Martin Fowler, *Technical Debt Quadrant* — https://martinfowler.com/bliki/TechnicalDebtQuadrant.html — embasa: quadrante deliberado/inadvertido × prudente/imprudente; "bagunça é débito imprudente"
- Ward Cunningham, *The Debt Metaphor* (vídeo de 2009, transcrição resumida) — https://speakerdeck.com/player/f2e690bf34804ae49d136a52623a5a85 — embasa: origem da metáfora como justificativa de refatoração, juros como atrito, metáfora não autoriza código ruim

**Sites/guias de referência**

- Agile Alliance, *Introduction to the Technical Debt Concept* — https://agilealliance.org/introduction-to-the-technical-debt-concept — embasa: definição de principal e juros, o que não é débito (qualidade, processo, funcionalidade, experiência de uso, habilidade), tipos de origem, débito aceitável quando consciente e transparente
