---
assunto: planejamento-e-requisitos
topico: fundamentos-de-requisitos
resumo: Como classificar requisitos (funcionais, de qualidade, restrições), identificar os arquiteturalmente significativos, escrevê-los de forma verificável e mantê-los rastreáveis até as decisões de projeto.
quando_ler: ao receber um pedido, especificação ou backlog e antes de propor qualquer arquitetura, estimar prazo ou escolher tecnologia
relacionados: [planejamento-e-requisitos/02-atributos-de-qualidade, planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/04-analise-de-trade-offs, planejamento-e-requisitos/05-riscos-premissas-e-incertezas, planejamento-e-requisitos/12-casos-de-uso-e-especificacao-funcional, planejamento-e-requisitos/14-criterios-de-aceite-e-bdd, planejamento-e-requisitos/18-priorizacao-de-escopo, decisoes-e-documentacao, produto-ux-e-processo]
---
# Fundamentos de requisitos: funcionais, não funcionais, restrições e drivers arquiteturais

## Conceitos

### O que é um requisito

Um requisito tem três sentidos que se misturam na prática: (1) uma necessidade percebida por um stakeholder; (2) uma capacidade ou propriedade que o sistema deve ter; (3) a representação documentada de (1) ou (2). Trate-os como estágios da mesma coisa: a necessidade nasce no negócio, vira propriedade do sistema e só então vira texto. Erros de requisito quase sempre são perdas entre os estágios, não erros de redação.

O custo de errar aqui é alto e assimétrico: a literatura de prática reporta que retrabalho consome algo entre 30% e 50% do custo de um projeto e que a maior parte desse retrabalho (70% a 85%) tem origem em defeitos de requisitos. Os números variam por contexto; o que importa é a ordem de grandeza: corrigir um requisito errado depois de construído custa muito mais que corrigi-lo no texto.

### Três níveis de requisito

| Nível | Pergunta que responde | Quem escreve/valida | Exemplo |
|---|---|---|---|
| **Negócio** | Por que o sistema existe e como saberemos que valeu a pena? | Patrocinador, direção | "Reduzir em 30% o custo de atendimento de cobrança em 12 meses" |
| **Usuário / stakeholder** | O que cada grupo de usuários precisa conseguir fazer e com que expectativas? | Usuários, donos de processo | "O analista de cobrança renegocia uma dívida sem sair da tela do cliente" |
| **Sistema** (funcional, qualidade, restrição) | O que o sistema deve fazer, quão bem e dentro de que limites? | Analista, arquiteto, time técnico | "O sistema deve registrar a renegociação com autor, data e valores anteriores" |

Regra de leitura: cada nível justifica o de baixo. Requisito de sistema sem requisito de usuário ou de negócio acima dele é candidato a ser desnecessário; requisito de negócio sem requisitos de sistema abaixo é um desejo sem plano.

Existem ainda **requisitos de projeto e de processo** (prazo, orçamento, equipe, método de trabalho, contrato). Não são requisitos do sistema, mas limitam o que se pode construir. Registre-os separadamente e trate-os como restrições de negócio ao decidir a arquitetura (ver "Restrições" abaixo).

### Classificação por tipo de preocupação

A divisão tradicional "funcional = o que o sistema faz; não funcional = como faz" é grosseira e produz classificações inconsistentes: o mesmo requisito de segurança é "não funcional" quando escrito como "impedir acesso não autorizado" e "funcional" quando refinado como "conceder acesso apenas a usuários autenticados por credencial". O tipo de um requisito deve depender da **preocupação** (o assunto de interesse) que o motivou, não de como foi redigido.

Taxonomia adotada aqui (baseada em preocupações):

| Tipo | Preocupação | Pergunta de classificação |
|---|---|---|
| **Funcional** | Comportamento, dados, entradas e reações a estímulos | "Estamos especificando algum comportamento, dado, entrada ou reação, independente de como será feito?" |
| **Desempenho** | Tempo, velocidade, volume, vazão | "Estamos limitando tempo, velocidade de processamento ou reação, volume de dados ou vazão?" |
| **Qualidade específica** | Uma qualidade (confiabilidade, usabilidade, segurança, manutenibilidade, portabilidade etc.) | "Estamos exigindo uma qualidade que o sistema ou componente deve ter?" |
| **Restrição** | Redução do espaço de solução além do necessário para atender aos demais | "É qualquer outra limitação sobre o que o sistema faz, como faz ou sobre uma solução prescrita?" |

Aplique as perguntas nessa ordem à preocupação que motivou o requisito, não à redação; a primeira resposta afirmativa define o tipo. Desempenho e qualidade específica juntos formam os **atributos de qualidade**. O termo "requisito não funcional" é um guarda-chuva informal para "atributo de qualidade ou restrição" e deve ser evitado como categoria de trabalho: ele esconde justamente a diferença que importa (ver "Por que a diferença muda o projeto").

Uma terminologia alternativa, comum em glossários de engenharia de requisitos, trata desempenho como subcategoria de qualidade. As duas formas são compatíveis; mantenha desempenho destacado quando a equipe medir latência, vazão e volume separadamente das demais qualidades, porque esses atributos têm métricas amplamente aceitas e os outros exigem acordo sobre como medir.

> Nota (posição minoritária): estudos empíricos em especificações industriais mostram que cerca de três quartos dos requisitos rotulados "não funcionais" descrevem comportamento observável do sistema (por exemplo, "reagir a cada entrada em até 10 ms") e podem ser tratados com as mesmas técnicas de requisitos funcionais (modelagem, rastreio, teste). Só o restante descreve representação (linguagem, plataforma, formato). Conclusão prática: não separe "funcional" e "não funcional" em silos de documento e de processo; separe por tipo de preocupação e anexe qualidades aos elementos funcionais a que se aplicam.

### Por que a diferença muda o projeto

| Tipo | Como afeta o projeto | Como se verifica |
|---|---|---|
| Funcional | Define os elementos do sistema (módulos, dados, operações). Muda pouco a estrutura de alto nível; muda muito o detalhe. | Teste de comportamento, revisão |
| Atributo de qualidade | Define a **forma** do sistema: como os elementos se dividem, replicam, protegem e se comunicam. Quase sempre conflita com outro atributo, então exige escolha e priorização. A equipe e o negócio podem escolher o nível. | Medição contra limite quantificado, cenário, teste de carga/falha |
| Restrição | Corta alternativas antes da análise. Não é negociada por mérito técnico, mas por quem a impôs. Tem origem, dono e, muitas vezes, prazo de validade. | Revisão de conformidade, auditoria |

Consequências práticas:

- Um sistema pode cumprir todos os requisitos funcionais e ainda assim falhar por desempenho, escala ou segurança. Requisitos funcionais não bastam para escolher uma arquitetura; os atributos de qualidade priorizados são o principal motor das decisões estruturais.
- Restrição não deve ser "otimizada" como atributo: se há uma plataforma obrigatória, o trabalho é projetar dentro dela e registrar o custo da limitação, não debater se ela é boa. Se a restrição é discutível, ela está mal classificada ou sem dono e deve voltar ao stakeholder que a impôs.
- Qualidade vira requisito verificável somente quando quantificada (ver [03-cenarios-de-atributos-de-qualidade](./03-cenarios-de-atributos-de-qualidade.md)). A taxonomia de cada atributo está em [02-atributos-de-qualidade](./02-atributos-de-qualidade/INDICE.md).

### Famílias de restrições

| Família | Exemplos genéricos | Quem pode alterar |
|---|---|---|
| Negócio | Prazo fixo de lançamento, orçamento, tamanho e senioridade da equipe, contrato com fornecedor | Patrocinador |
| Técnica | Plataforma de execução mandatória, integração com sistema legado, formato de dados imposto, padrão corporativo | Dono da plataforma ou do padrão |
| Regulatória e legal | Retenção de dados, residência de dados, proteção de dados pessoais, acessibilidade exigida por lei, auditoria | Ninguém na equipe; só reinterpretação jurídica |
| Organizacional e cultural | Idioma, convenções de operação, janela de mudanças, política de suporte | Gestão da área |
| Física e ambiental | Largura de banda, hardware embarcado, energia, temperatura | Ambiente; requer negociação de projeto |

### Requisitos arquiteturalmente significativos (ASRs) e drivers

Um **requisito arquiteturalmente significativo** é aquele que tem efeito mensurável sobre a arquitetura: se for atendido de um jeito ou de outro, a estrutura do sistema muda. Podem ser funcionais, de qualidade ou restrições; nem todo atributo de qualidade é significativo, e alguns requisitos funcionais são.

Os **drivers arquiteturais** são as respostas, estabelecidas antes de projetar, a "o que estamos projetando e por quê". Formam o conjunto reduzido de insumos que realmente conduzem as decisões e devem ser mantidos em linha de base durante o ciclo de vida:

| Componente do driver | Conteúdo |
|---|---|
| Propósito do projeto | Por que se projeta agora (proposta, protótipo exploratório, sistema novo ou evolução) e que metas organizacionais pesam (reuso, escala, relação com fornecedor) |
| Atributos de qualidade | Propriedades mensuráveis ou testáveis, expressas como cenários; são o componente de maior influência sobre a estrutura |
| Funcionalidade primária | Funções críticas para o objetivo de negócio, tecnicamente difíceis ou que envolvem muitos elementos (da ordem de 10% dos casos de uso); o que pesa na estrutura é a alocação das funções aos elementos |
| Preocupações arquiteturais | Aspectos que não aparecem como requisito tradicional: gerais (estrutura, implantação, divisão entre equipes) e específicos (registro de eventos, autenticação, cache), requisitos internos ou derivados e problemas achados em análise |
| Restrições | Decisões fora do controle do arquiteto: tecnologia mandatória, integrações obrigatórias, conformidade legal, prazo, habilidades da equipe; o trabalho é encontrar solução satisfatória dentro delas |

Acima dos drivers estão os **objetivos de negócio**: toda qualidade deve rastrear até um objetivo priorizado. Riscos e premissas não fazem parte do conjunto, mas condicionam sua prioridade (ver [05-riscos-premissas-e-incertezas](./05-riscos-premissas-e-incertezas.md)). Não comece o projeto sem uma lista priorizada e mensurável de atributos de qualidade. Uma priorização usual classifica cada cenário em duas dimensões, importância para o negócio (definida pelos clientes) e risco técnico (definido pelos arquitetos), cada uma em alta/média/baixa, e começa pelos cenários (alta, alta). Em geral, algo em torno de uma dezena de cenários de qualidade cobre a maioria dos sistemas; mais que isso dilui o foco e normalmente indica que ninguém priorizou.

Características dos ASRs que explicam por que são difíceis:

- Costumam ser vagos, subjetivos e escritos tarde ("o sistema deve ser rápido").
- Ficam escondidos dentro de outros requisitos (uma exigência de prazo de resposta embutida numa história de usuário).
- Dependem de situação: o mesmo requisito é trivial num contexto e estruturante em outro.
- São negligenciados no início e custam caro para corrigir depois, porque a estrutura a que se ligam é difícil de mudar.

Origem típica: os atributos de qualidade que importam derivam de **objetivos de negócio** (entrar em novo mercado, reduzir custo, cumprir norma, sobreviver a pico sazonal). Especificações costumam focar em funcionalidade e deixar qualidades mal capturadas; por isso o arquiteto precisa sair a buscá-las ligando cada qualidade a um objetivo de negócio.

#### Indicadores de que um requisito é significativo

Um requisito é provável ASR quando **uma ou mais** destas condições valem:

| Indicador | Pergunta |
|---|---|
| Efeito amplo | Atravessa muitos componentes ou fluxos (segurança, auditoria, tempo de resposta ponta a ponta)? |
| Ponto de trade-off | Atendê-lo piora outro requisito importante (consistência x disponibilidade, custo x latência)? |
| Rigoroso ou inegociável | O limite é estrito, regulatório ou contratual? |
| Quebra premissas | Contradiz o que a arquitetura atual ou o time assume (carga 100 vezes maior, novo tipo de cliente, operação 24x7 onde antes não havia)? |
| Difícil de atingir | Exige técnica fora do repertório da equipe ou do estado corrente da tecnologia? |
| Alto valor ou alto risco | Tem grande valor de negócio, grande risco técnico, ou um stakeholder influente se importa muito com ele? |
| Ineditismo | É a primeira vez que a organização faz algo assim? |
| Histórico ruim | Projetos semelhantes estouraram orçamento ou decepcionaram o cliente por causa dele? |
| Qualidade, função central, restrição ou ambiente | Especifica atributo de qualidade, funcionalidade central, restrição de projeto ou o ambiente de execução? |

Os componentes dos drivers acima (qualidades, funcionalidade primária, restrições) coincidem com a lista de "tipos" de ASR usada por métodos de projeto orientados por atributos: ASRs incluem requisitos funcionais, de qualidade e restrições.

Heurística de decisão rápida: "se eu errar a decisão sobre este requisito, quanto custa desfazer?" Custo alto de reversão torna o requisito significativo, mesmo que pareça simples.

### Qualidades de um bom requisito

**Cada requisito individualmente** deve ser:

| Qualidade | Teste |
|---|---|
| Necessário | Algum stakeholder precisa dele; removê-lo mudaria o sistema |
| Inequívoco | Admite uma única interpretação razoável |
| Verificável / testável | Existe procedimento que prove, de forma objetiva, que foi atendido (exige critério de aceitação mensurável) |
| Singular (atômico) | Expressa uma única exigência; "e", "ou" e "mas" no meio da frase são sinais de composição |
| Completo | É uma frase completa e está inteiro em um lugar, sem obrigar o leitor a consultar outras informações |
| Viável | Cabe no prazo, orçamento e tecnologia disponíveis e é fisicamente possível |
| Correto | Especifica uma necessidade real; a causa raiz que o motiva foi identificada |
| Independente de solução | Todo requisito que limita o projeto está justificado; pode ser atendido de mais de uma forma |
| Rastreável | Tem identificador único e pode ser referenciado sem ambiguidade por projeto, código e teste |

**O conjunto de requisitos** deve ser: **consistente** (sem conflito direto ou indireto, vocabulário uniforme), **não redundante** (cada exigência dita uma vez) e **completo** (cobre as condições e características relevantes).

Atômico + identificador único tende a produzir requisito rastreável; atômico + não redundante tende a produzir requisito modificável.

Palavras e padrões que tornam um requisito não testável: "robusto", "amigável", "rápido", "flexível", "adequado", "etc.", "a definir", "vários", "muitos", "quando possível". Troque-as por limite, população e condição medíveis.

### Requisito ou solução disfarçada

Stakeholders descrevem soluções porque é assim que pensam ("preciso de um botão que exporte para planilha"). Uma solução prematura trava o espaço de projeto e muitas vezes não resolve o problema real. O remédio é registrar, junto de cada requisito, três campos:

- **Descrição**: o que o stakeholder disse que precisa (pode parecer solução).
- **Justificativa (rationale)**: o problema de negócio que a exigência resolve. Descobre-se perguntando "por quê?" repetidamente até chegar ao motivo de negócio.
- **Critério de aceitação (fit criterion)**: medida que permite ao teste decidir se a entrega atende.

Se a justificativa é fraca ou inexistente, o item é solução disfarçada ou requisito desnecessário. Se a solução é realmente obrigatória (sistema legado a preservar, norma que impõe tecnologia), ela é uma **restrição legítima**: classifique como tal, registre a origem e a justificativa.

> Nota (posição minoritária): parte dos praticantes argumenta que a fronteira "o quê x como" é relativa (o "como" de um nível é o "o quê" do nível abaixo) e que impor separação rígida é contraproducente. Adote a regra operacional acima (justificativa obrigatória; solução obrigatória vira restrição com dono) em vez de tentar definir a fronteira em abstrato.

### Requisitos implícitos e esquecidos

**Requisitos implícitos** são expectativas que os stakeholders consideram óbvias e portanto não dizem: estabilidade, segurança e privacidade, recursos comuns a produtos semelhantes. Só aparecem como defeito. A ausência é detectada tarde e pelo usuário, em produção.

Fontes sistemáticas de requisitos esquecidos, para varrer em toda iniciativa:

| Categoria | Perguntas para forçar o requisito a aparecer |
|---|---|
| Operação | Quem é acionado quando falha? Como se faz backup e restauração, e quem testa a restauração? Qual a janela de manutenção? |
| Observabilidade | Que registros, métricas e alertas permitem diagnosticar um problema sem acesso ao ambiente? |
| Dados | Por quanto tempo reter? Quando e como excluir? Quem pode ver dados pessoais? Como migrar dados existentes? |
| Auditoria e conformidade | Quais ações precisam de trilha (quem, quando, o que mudou)? Que norma se aplica? |
| Segurança | Quem autentica, quem autoriza o quê, que dados exigem proteção em repouso e em trânsito? |
| Acessibilidade e idioma | Há exigência legal ou de público? Haverá mais de um idioma, fuso, moeda, formato de data? |
| Ciclo de vida | Como implantar sem indisponibilidade? Como reverter? Como descontinuar uma versão? |
| Capacidade e crescimento | Qual o volume inicial, o pico e o crescimento esperado em 12 a 24 meses? |
| Integração | Que sistemas existentes precisam continuar funcionando? Que contratos de dados e prazos eles impõem? |
| Falha e degradação | O que o usuário vê quando uma dependência cai? O que não pode ser perdido? |
| Custo | Qual o teto de custo operacional por unidade (usuário, transação)? |
| Suporte e treinamento | Quem dá suporte, com que ferramentas, em que horário? |

Tática: **antes de projetar**, percorra essa tabela com cada stakeholder, registre cada resposta como requisito, premissa ou "fora de escopo, aceito por X". Silêncio não é resposta.

### Premissas

Premissa é uma afirmação sobre o contexto que se assume verdadeira sem verificação e sobre a qual requisitos ou decisões se apoiam ("o sistema legado expõe os dados em lote diário"; "o pico não passará de 500 requisições por segundo"). Premissas são requisitos implícitos explicitados: se falsas, invalidam decisões. Registre cada uma com dono, forma de validação e data limite. Tratamento de risco e incerteza está em [05-riscos-premissas-e-incertezas](./05-riscos-premissas-e-incertezas.md).

### Rastreabilidade e gestão de mudança

**Rastreabilidade** é a capacidade de seguir um requisito (a) para trás, até a origem (stakeholder, objetivo de negócio, norma); (b) para frente, até projeto, código e testes; e (c) lateralmente, até os requisitos de que depende. Serve a quatro usos: análise de impacto de mudança, prova de cobertura (nenhum requisito sem teste, nenhum teste sem requisito), justificativa de decisão e remoção segura de funcionalidade.

Cadeia mínima a manter:

```
objetivo de negócio → requisito de usuário → requisito de sistema → decisão de projeto → teste
```

**Gestão de mudança**: requisitos mudam; o problema é mudança sem controle. Após aprovação, o requisito passa a fazer parte de uma **linha de base** (conjunto estável e sob controle de mudança). Alterá-la exige um **pedido de mudança** fundamentado, com análise de impacto (requisitos dependentes, decisões afetadas, testes, custo, prazo) e decisão de quem tem autoridade. Mudança de atributo de qualidade ou de restrição costuma ter impacto estrutural muito maior que mudança funcional equivalente e deve ser tratada como tal.

O registro das decisões e de sua justificativa pertence a [../decisoes-e-documentacao/](../decisoes-e-documentacao/); descoberta de produto, entrevistas e pesquisa com usuários pertencem a [../produto-ux-e-processo/](../produto-ux-e-processo/).

## Regras

1. **DEVE** classificar cada requisito de sistema em funcional, desempenho, qualidade específica ou restrição aplicando as perguntas na ordem. Porque: a classificação decide como projetar e como verificar, e a ordem fixa elimina ambiguidade.
2. **DEVE** tratar "restrição" como categoria própria, com origem e dono registrados. Porque: restrição corta o espaço de solução sem passar por análise técnica; sem dono, não há quem a possa rever.
3. **DEVE** ligar cada atributo de qualidade a um objetivo de negócio. Porque: qualidade sem objetivo não tem critério de prioridade nem de "bom o bastante", e vira superengenharia ou omissão.
4. **DEVE** tornar cada requisito verificável: com critério de aceitação mensurável, população e condição. Porque: requisito que não se pode testar não se pode entregar nem recusar.
5. **DEVE** escrever uma exigência por requisito, com identificador único estável. Porque: composição esconde conflitos e quebra rastreabilidade e cobertura de teste.
6. **DEVE** registrar justificativa para todo requisito e questionar os que parecem solução. Porque: a solução disfarçada trava o projeto e resolve o problema errado.
7. **DEVE** identificar os ASRs antes de escolher estrutura, tecnologia ou estimar prazo. Porque: são os requisitos cuja correção posterior é cara, por afetarem a estrutura.
8. **DEVE** priorizar os ASRs e limitar os atributos de qualidade prioritários a três a cinco (teto informal sete), detalhados em cerca de uma dezena de cenários (ver [02/05](./02-atributos-de-qualidade/05-selecao-dos-atributos-prioritarios.md)). Porque: tudo prioritário equivale a nada prioritário, e atributos competem entre si.
9. **DEVE** percorrer uma lista de requisitos implícitos (operação, dados, auditoria, segurança, idioma, ciclo de vida, falha, custo) com os stakeholders antes de projetar. Porque: esses requisitos não são ditos e só aparecem como defeito em produção.
10. **DEVE** registrar premissas com dono, método de validação e data limite. Porque: premissa não validada é risco não gerenciado e invalida decisões quando cai.
11. **DEVE** manter rastreabilidade bidirecional entre objetivo de negócio, requisito, decisão de projeto e teste. Porque: sem ela, análise de impacto e prova de cobertura viram arqueologia.
12. **DEVE** colocar requisitos aprovados sob linha de base e alterá-los somente por pedido de mudança com análise de impacto. Porque: mudança informal produz divergência entre o que foi pedido, projetado e testado.
13. **DEVE** separar requisitos de projeto e processo (prazo, orçamento, equipe) dos requisitos do sistema e usá-los como restrições de negócio nas decisões. Porque: misturá-los falseia a verificação do sistema e esconde limites que condicionam a arquitetura.
14. **DEVERIA** quantificar atributos de qualidade com cenário (estímulo, contexto, resposta, medida). Porque: nomes de qualidade ("disponível", "seguro") são ambíguos e não se testam; ver [03-cenarios-de-atributos-de-qualidade](./03-cenarios-de-atributos-de-qualidade.md).
15. **DEVERIA** anexar atributos de qualidade e restrições aos elementos funcionais a que se aplicam (quando não globais). Porque: qualidade que vale só para parte do sistema, documentada como global, gera custo desnecessário ou lacuna.
16. **DEVERIA** declarar o tipo e a representação de cada requisito separadamente, e verificar conforme a representação (operacional por teste, quantitativa por medição, qualitativa por julgamento ou prototipação). Porque: a forma de escrita determina como se verifica, e requisito qualitativo não tem verificação direta.
17. **DEVERIA** registrar a origem (stakeholder, documento, norma) e a data de cada requisito. Porque: sem origem não se sabe a quem perguntar quando o requisito conflita ou envelhece.
18. **DEVERIA** revisar conflitos entre requisitos como conjunto (consistência, redundância, completude), não só um a um. Porque: defeitos de conjunto não aparecem na leitura individual.
19. **EVITAR** o rótulo "requisito não funcional" como categoria de trabalho ou como seção única do documento. Porque: mistura atributos negociáveis com restrições impostas e leva a tratamento tardio e separado do comportamento.
20. **EVITAR** adjetivos e quantificadores vagos ("rápido", "amigável", "vários", "etc.", "a definir"). Porque: tornam o requisito não verificável e abrem disputa na entrega.
21. **EVITAR** especificar tecnologia, estrutura interna ou algoritmo quando o que importa é comportamento ou qualidade. Porque: reduz o espaço de projeto sem justificativa; só admita quando for restrição declarada.
22. **EVITAR** requisitos adicionados pela equipe por suposição, sem stakeholder que os queira. Porque: gastam esforço, ampliam superfície de defeitos e não têm critério de aceitação.
23. **EVITAR** esperar a "fase de requisitos" para descobrir os ASRs; revisite-os sempre que o contexto mudar. Porque: premissas de volume, regulação e público mudam durante o projeto e podem promover um requisito comum a significativo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A preocupação que motivou a exigência é comportamento, dado ou reação a estímulo | Classifique como funcional e detalhe com técnica de especificação funcional ([12-casos-de-uso-e-especificacao-funcional](./12-casos-de-uso-e-especificacao-funcional.md)) | Teste as perguntas seguintes da taxonomia |
| A exigência limita tempo, volume ou vazão | Classifique como desempenho; defina medida, carga e condição | Siga para qualidade específica |
| A exigência pede uma qualidade (confiabilidade, segurança, usabilidade, manutenibilidade) | Classifique como qualidade específica; transforme em cenário mensurável e ligue a objetivo de negócio | Classifique como restrição |
| A exigência impõe tecnologia, formato, norma, prazo ou orçamento | Classifique como restrição; registre origem, dono, justificativa e validade | Se ninguém a impõe, trate como preferência negociável ou descarte |
| Parece restrição mas não tem dono nem justificativa | Volte ao stakeholder; se nada surgir, reclassifique como preferência de projeto | Mantenha como restrição com dono |
| Um requisito afeta muitos componentes, é ponto de trade-off, é rigoroso ou quebra premissas | Marque como ASR e inclua entre os drivers ([04-analise-de-trade-offs](./04-analise-de-trade-offs.md)) | Trate como requisito comum, sem destaque arquitetural |
| Há mais de cinco atributos de qualidade prioritários ou mais de ~10 cenários "críticos" | Priorize com os stakeholders e rebaixe os demais a requisito comum ou a "desejável" ([18-priorizacao-de-escopo](./18-priorizacao-de-escopo.md)) | Prossiga com os drivers atuais |
| O requisito pede uma solução específica | Pergunte "por quê?" até o problema; reescreva como necessidade e critério de aceitação | Se a solução é obrigatória, registre como restrição com origem |
| O requisito não pode ser testado como está | Reescreva com limite mensurável, população e condição | Se não for quantificável, defina verificação alternativa (prototipação, julgamento de stakeholder, critério indireto) e registre a limitação |
| Uma premissa sustenta decisão estrutural cara | Valide cedo (protótipo, medição, conversa) e marque data limite ([05-riscos-premissas-e-incertezas](./05-riscos-premissas-e-incertezas.md)) | Registre a premissa e siga, com revisão periódica |
| Chega pedido de mudança em requisito da linha de base | Faça análise de impacto (dependentes, decisões, testes, custo, prazo) e decida com autoridade | Mudança trivial e local: registre e aplique pelo fluxo leve |
| O pedido de mudança altera atributo de qualidade ou restrição | Trate como mudança potencialmente estrutural e reabra as decisões que dependem dele | Mudança funcional local segue o fluxo normal |
| Uma qualidade exigida conflita com outra | Escolha com base nos objetivos de negócio e registre a decisão de projeto correspondente | Atenda ambas se houver folga comprovada por medição |

> Nota (posição minoritária): parte da literatura de arquitetura chama de "drivers" só os atributos de qualidade e, às vezes, só os ASRs. Aqui "drivers" inclui propósito, funcionalidade primária, preocupações e restrições; se a fonte da equipe usar o sentido estreito, mapeie os termos antes de comparar listas. Há também quem recuse separar funcional e "não funcional" (ver nota em Conceitos): a regra operacional é classificar por preocupação sem silos de documento.

## Checklist

**Ao planejar**

- [ ] Objetivos de negócio listados e mensuráveis (qual resultado e até quando).
- [ ] Stakeholders identificados, incluindo operação, suporte, jurídico e segurança, não só usuários finais.
- [ ] Requisitos classificados por tipo (funcional, desempenho, qualidade específica, restrição) com a classificação justificada.
- [ ] Cada restrição com origem, dono, justificativa e validade.
- [ ] Requisitos de projeto e processo (prazo, orçamento, equipe) separados e tratados como restrições de negócio.
- [ ] Atributos de qualidade ligados a objetivos de negócio e convertidos em cenários mensuráveis.
- [ ] ASRs identificados com os indicadores e priorizados; conjunto de drivers pequeno e acordado.
- [ ] Lista de requisitos implícitos percorrida com os stakeholders; cada resposta virou requisito, premissa ou exclusão explícita.
- [ ] Premissas registradas com dono, forma de validação e data limite.
- [ ] Cada requisito com identificador, justificativa, critério de aceitação e origem.
- [ ] Rastreabilidade definida (onde ficam os vínculos e quem os mantém) e linha de base marcada.
- [ ] Processo de pedido de mudança definido, com critérios de análise de impacto.
- [ ] Fora de escopo registrado de forma explícita.

**Ao revisar**

- [ ] Nenhum requisito usa adjetivo ou quantificador vago, nem "etc." ou "a definir".
- [ ] Nenhum requisito contém duas exigências (procurar "e", "ou", "mas").
- [ ] Nenhum requisito prescreve solução sem estar marcado como restrição com origem.
- [ ] Todo requisito tem pelo menos um teste ou método de verificação previsto.
- [ ] Todo requisito tem origem rastreável até um objetivo de negócio ou norma.
- [ ] Nenhum requisito do conjunto conflita com outro (revisão de conjunto feita).
- [ ] Todo ASR aparece em pelo menos uma decisão de projeto, e toda decisão estrutural cita os requisitos que a motivam.
- [ ] Premissas vencidas ou invalidadas foram tratadas.
- [ ] Qualidades "globais" realmente se aplicam ao sistema inteiro; as locais estão anexadas aos elementos corretos.
- [ ] Não há requisito sem stakeholder que o queira.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Documento com duas seções: "funcionais" e "não funcionais", essa última com 5 linhas genéricas | Reclassifique por tipo; transforme cada qualidade em cenário mensurável e anexe-a aos elementos afetados |
| Requisito "o sistema deve ser escalável/seguro/rápido" | Quantifique: quanta carga, em que condição, com que resposta, que ameaça, que custo |
| Requisito que cita tecnologia ou componente interno sem justificativa | Reescreva como necessidade; se for obrigatório, marque como restrição e registre quem a impõe |
| Arquitetura escolhida antes de existir lista de ASRs | Pare, levante os drivers e verifique se a arquitetura os atende; registre a decisão e as alternativas |
| Todos os requisitos "críticos" ou "prioridade alta" | Aplique priorização forçada com os stakeholders e limite os ASRs |
| Requisito de qualidade que só aparece no teste de carga ou na primeira falha em produção | Percorra a lista de implícitos antes do projeto e inclua requisitos de operação, dados, falha e capacidade |
| Restrição tratada como preferência discutível, ou preferência tratada como restrição | Classifique pela origem: quem impõe? o que acontece se violar? Quem pode rever? |
| Premissas escritas em e-mail ou na cabeça de alguém | Registre em local único, com dono, validação e data |
| Requisitos sem identificador, ou com identificador reaproveitado | Atribua identificador único e estável; nunca reutilize identificador de requisito removido |
| Teste passa, mas o stakeholder rejeita a entrega | Requisito sem critério de aceitação ou implícito não capturado; adicione critério e revise a lista de implícitos |
| Requisitos de projeto (prazo, equipe) misturados aos do sistema | Separe; use os de projeto como restrições de negócio nas decisões |
| Requisito mudou "na conversa", sem registro | Aplique pedido de mudança e atualize a linha de base e os vínculos |
| Equipe acrescenta recursos "óbvios" sem demanda | Peça o stakeholder e a justificativa; sem eles, remova ou registre como hipótese a validar |
| Qualidade especificada globalmente quando vale só para parte do sistema | Anexe a qualidade ao subconjunto de funções afetado e evite custo estrutural desnecessário |
| Requisito de usuário descrito apenas como "tela" ou "botão" | Reescreva como tarefa e objetivo do usuário, com critério de sucesso |
| Mesmo termo com dois significados nos requisitos | Defina glossário e uso único; veja [06-linguagem-ubiqua](./06-linguagem-ubiqua.md) |

## Exemplo agnóstico

### 1. Registro de requisito (esquema neutro)

```
Requisito
  id:            REQ-0042               # único e estável
  nivel:         sistema                # negócio | usuário | sistema
  tipo:          desempenho             # funcional | desempenho | qualidade | restrição
  asr:           sim                    # indicadores: efeito amplo, ponto de trade-off
  descricao:     "Consulta de saldo responde ao usuário final em até 800 ms
                  em 95% das requisições, com 2.000 consultas/s de pico,
                  em operação normal."
  justificativa: "Atendimento por canal móvel perde sessão acima de 1 s;
                  meta de reduzir abandono de 12% para 5%."
  criterio:      "Teste de carga a 2.000 consultas/s por 30 min; p95 <= 800 ms."
  origem:        {stakeholder: "Produto - canal móvel", objetivo: OBJ-03, data: "2026-03-10"}
  depende_de:    [REQ-0017, REQ-0031]
  premissas:     [PRE-0008]             # "pico não passa de 2.000/s nos próximos 12 meses"
  restricoes:    [RES-0002]             # "dados de saldo ficam em região legal definida"
  decisoes:      [DEC-0019, DEC-0023]   # preenchido quando o projeto decide
  testes:        [TST-0210]
  estado:        aprovado               # na linha de base v1.2
```

### 2. Refinando um pedido vago

| Etapa | Texto |
|---|---|
| Pedido original | "O sistema tem que ser rápido e seguro e permitir exportar relatórios para planilha." |
| Separação | (a) "rápido" = desempenho; (b) "seguro" = qualidade (precisa de ameaça e ativo); (c) "exportar para planilha" = possível solução disfarçada |
| Perguntas | Rápido para quem e em que operação? Seguro contra quê? Por que a planilha? Quem usa o relatório, com que frequência, com que decisão? |
| Resultado | **Desempenho**: "relatório mensal de até 100.000 linhas é gerado em até 30 s." **Qualidade específica (segurança), representação operacional**, em dois requisitos: "somente usuários com perfil de auditoria acessam relatórios de movimentação." e "todo acesso a relatório de movimentação gera trilha com usuário, data e relatório." A redação descreve comportamento, mas a preocupação que os motivou é segurança. **Funcional**: "o analista obtém os dados do relatório em formato tabular processável por ferramenta de análise externa." **Restrição** (se a planilha é obrigatória): "formato de entrega imposto pelo departamento de controle; origem: política interna X." |

### 3. Cadeia de rastreabilidade

```
OBJ-03 reduzir abandono de 12% para 5% em 6 meses
  └── REQ-0010 (usuário) consultar saldo no canal móvel sem sair da sessão
        └── REQ-0042 (sistema, desempenho, ASR) p95 <= 800 ms a 2.000/s
              ├── DEC-0019 manter cópia de leitura próxima ao canal   → TST-0210 (carga)
              └── DEC-0023 invalidar a cópia em até 5 s após mudança   → TST-0211 (consistência)
```

Análise de impacto: se OBJ-03 mudar, a consulta aponta REQ-0010, REQ-0042, as decisões e os testes que dependem dele; se uma premissa cair (PRE-0008), a consulta aponta REQ-0042 e as decisões DEC-0019 e DEC-0023.

## Referências

**Livros**

- Karl Wiegers e Joy Beatty, *Software Requirements*, 3ª ed., sumário (cap. 1, 5, 8, 11, 14, 16, 27 a 29) — https://www.pearson.com/en-au/subject-catalog/p/software-requirements/P200000000686/9780735679627 — embasa: estrutura da disciplina (negócio, usuário, funcional, "além da funcionalidade", priorização, gestão de mudança e vínculos de rastreabilidade); a definição de níveis de requisito vem de (não aberto: citado por conhecimento consolidado) cap. 1 e 5, confirmada pelo glossário do IREB.
- Robert L. Glass, resenha de *Software Requirements*, 3ª ed. (Wiegers e Beatty) — https://learn.microsoft.com/en-us/archive/blogs/microsoft_press/review-software-requirements-third-edition — embasa: ordem de grandeza do custo de retrabalho (30% a 50% do custo do projeto; 70% a 85% do retrabalho ligado a requisitos) e escopo do livro.
- Peter Zielczynski, *Requirements Management Using IBM Rational RequisitePro* (2008), trecho "qualidades de bons requisitos" — https://www.informit.com/articles/article.aspx?p=1152528&seqNum=4 — embasa: critérios individuais (inequívoco, testável, atômico, necessário, independente de implementação) e de conjunto (consistente, não redundante, completo); palavras vagas; relação atômico/rastreável.
- Murat Erder, Pierre Pureur e Eoin Woods, *Continuous Architecture in Practice*, cap. 2, trecho — https://www.informit.com/articles/article.aspx?p=3128836&seqNum=3 — embasa: funcionais x atributos de qualidade, ASRs como atributos de maior impacto, ordem de dezena de cenários, estrutura estímulo/resposta/medida de cenário, trade-offs entre atributos.
- Humberto Cervantes e Rick Kazman, *Designing Software Architectures: A Practical Approach*, cap. 2, seção 2.4 "Architectural Drivers", trecho — https://www.informit.com/articles/article.aspx?p=2738304&seqNum=4 — embasa: definição e componentes dos drivers arquiteturais (propósito, atributos de qualidade, funcionalidade primária, preocupações, restrições), objetivos de negócio acima dos drivers, cenários de seis partes, priorização por importância de negócio x risco técnico.
- Len Bass, Paul Clements e Rick Kazman, *Software Architecture in Practice*, capítulos sobre qualidades e requisitos arquiteturalmente significativos — (não aberto: citado por conhecimento consolidado) cap. "Understanding Quality Attributes" e "Architecturally Significant Requirements"; a regra de que qualidades derivam de objetivos de negócio e se expressam em cenários é confirmada por Clements e Bass (SEI) e por Erder et al. abaixo.

**Artigos/papers**

- Martin Glinz, "On Non-Functional Requirements", RE 2007 — https://files.ifi.uzh.ch/rerg/amadeus/publications/papers/RE07_Glinz.pdf — embasa: problemas do termo "não funcional", taxonomia por preocupação (funcional, desempenho, qualidade específica, restrição), ordem das perguntas de classificação, tipo x representação x satisfação x papel, anexação aspectual de qualidades.
- Jonas Eckhardt, Andreas Vogelsang e Daniel Méndez Fernández, "Are 'Non-functional' Requirements really Non-functional?", ICSE 2016 — https://arxiv.org/pdf/1611.08868 — embasa: nota minoritária (75% dos NFRs de 530 analisados descrevem comportamento; implicações para tratá-los como funcionais).
- Paul Clements e Len Bass, "Relating Business Goals to Architecturally Significant Requirements for Software Systems", SEI CMU/SEI-2010-TN-018 — https://www.sei.cmu.edu/library/relating-business-goals-to-architecturally-significant-requirements-for-software-systems/ — embasa: qualidades derivam de objetivos de negócio; especificações focam em funcionalidade e capturam mal qualidades; ligação objetivo → requisito de qualidade.
- Lianping Chen, Muhammad Ali Babar e Bashar Nuseibeh, "Characterizing Architecturally Significant Requirements", IEEE Software 30(2), 2013 — https://researcher.itu.dk/en/publications/characterizing-architecturally-significant-requirements/ — embasa: existência do framework empírico (90 profissionais, teoria fundamentada); só o resumo foi aberto, e os indicadores de ASR citados no texto vêm do resumo do artigo em https://en.wikipedia.org/wiki/Architecturally_significant_requirements.

**Blogs**

- Martin Fowler, guia de arquitetura de software — https://martinfowler.com/architecture/ — embasa: arquitetura como "o que é importante" cuja negligência causa problemas graves; boa arquitetura sustenta a evolução (justifica priorizar ASRs).
- ProductPlan, glossário "Implicit requirements" — https://www.productplan.com/glossary/implicit-requirements — embasa: definição e exemplos de requisitos implícitos e dificuldade de testá-los.

**Sites/guias de referência**

- IREB, *CPRE Glossary* 2.2 — https://hub.ireb.org/legacy/hub-download/media/pages/downloads/cpre-glossary/510f672cfd-1760005471/ireb_cpre_glossary_en_2.2.pdf — embasa: definições de requisito (três sentidos), requisito funcional, de qualidade, restrição, "não funcional" como guarda-chuva, requisitos de negócio, stakeholder, usuário e sistema, rastreabilidade (origem, projeto/código/teste, dependências), linha de base e pedido de mudança.
- Volere, *Requirements Specification Template* — https://www.volere.org/templates/volere-requirements-specification-template/ — embasa: tipos de requisito (propósito, restrições mandatórias, funcionais, não funcionais por categoria, questões em aberto e riscos) e critério de aceitação (fit criterion) como medida de teste.
- InformIT, "Write a Requirement, not a Solution" (técnica Volere de descrição, justificativa e critério de aceitação) — https://www.informit.com/articles/article.aspx?p=3199770 — embasa: solução disfarçada, justificativa por "por quê?" repetido, critério de aceitação.
- Wikipedia, "Architecturally significant requirements" — https://en.wikipedia.org/wiki/Architecturally_significant_requirements — embasa: definição de ASR, características, indicadores de identificação e fontes (Chen et al., 2013; Bass e Clements; Eckhardt et al., 2016).
- OpenUP, "Checklist: Qualities of Good Requirements" — https://people.computing.clemson.edu/~johnmc/courses/Publish/openup/guidances/checklists/good_requirements_594ACCBD.html — embasa: correto, completo, claro, consistente, verificável, rastreável, viável, independente de projeto e atômico, com as perguntas de teste.
- SEI, "Attribute-Driven Design: Create Software Architectures Using Architecturally Significant Requirements" — https://www.sei.cmu.edu/library/attribute-driven-design-create-software-architectures-using-architecturally-significant-requirements — embasa: ASRs incluem requisitos funcionais, de qualidade e restrições.
