---
assunto: planejamento-e-requisitos
topico: cenarios-de-atributos-de-qualidade
resumo: Como transformar atributos vagos ("rápido", "disponível", "seguro") em cenários de seis partes, mensuráveis, priorizados em uma árvore de utilidade e ancorados em objetivos de negócio e em um dono.
quando_ler: ao receber um requisito não funcional vago, ao preparar um workshop de qualidade com stakeholders, ao definir métrica e limiar de um atributo, ou ao revisar uma lista de NFRs sem número, sem carga declarada ou sem dono.
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/02-atributos-de-qualidade, planejamento-e-requisitos/04-analise-de-trade-offs, planejamento-e-requisitos/05-riscos-premissas-e-incertezas, planejamento-e-requisitos/14-criterios-de-aceite-e-bdd, planejamento-e-requisitos/18-priorizacao-de-escopo, observabilidade-e-operacao, testes-e-qualidade, escalabilidade-e-performance, resiliencia-e-tolerancia-a-falhas, decisoes-e-documentacao]
---
# Cenários de atributos de qualidade e quantificação de requisitos não funcionais

## Conceitos

**Problema.** Um atributo de qualidade citado pelo nome ("o sistema deve ser modificável", "deve ser rápido") não orienta nenhuma decisão de projeto e não pode ser testado. Cada stakeholder entende uma coisa diferente, e o arquiteto acaba presumindo quais atributos importam. A causa comum é que os requisitos funcionais dominam a conversa e a qualidade fica como adjetivo. O custo aparece tarde: tradeoffs de qualidade que poderiam ser tratados no projeto inicial viram retrabalho estrutural depois que o sistema existe.

**Cenário de atributo de qualidade.** Uma descrição curta e concreta de um evento que atinge o sistema, de como o sistema deve reagir e de como a reação será medida. Ele faz para a qualidade o que o caso de uso faz para a função: troca o adjetivo por um exemplo verificável. O nome do atributo é secundário. Se duas pessoas discutem se algo é "desempenho" ou "escalabilidade", a discussão é irrelevante desde que exista um cenário que diga o que se espera.

**As seis partes (forma longa, refinada).**

| Parte | Pergunta que responde | Exemplo genérico |
|---|---|---|
| Fonte do estímulo | Quem ou o que origina o evento? | Cliente final autenticado; sistema parceiro; operador; falha de hardware |
| Estímulo | Qual evento ou condição atinge o sistema? | Solicitação de consulta; requisito de troca de componente; queda de nó |
| Ambiente | Em que estado e carga o sistema está? | Operação normal; pico; modo degradado; janela de manutenção |
| Artefato | Que parte do sistema recebe o estímulo? | Serviço de pedidos; camada de persistência; o sistema inteiro |
| Resposta | O que o sistema faz, de forma observável? | Devolve o resultado; redireciona para réplica; isola o componente |
| Medida da resposta | Como saber que a resposta foi aceitável? | percentil 99 abaixo de 800 ms em pico; troca concluída em até 2 pessoas-semana |

Requisito mínimo para um cenário ser útil: estímulo claro e resposta com medida. O ambiente existe porque a mesma resposta pode ser fácil em operação normal e inaceitável em pico. Fonte e artefato muitas vezes repetem o que o contexto já diz.

**Cenário geral e cenário concreto.** Um cenário geral é um modelo independente de sistema, com listas de valores possíveis para cada parte, por atributo. Serve como lista de verificação para provocar cenários. Um cenário concreto é específico do sistema em questão e é o que entra no requisito.

**Três tipos de cenário.**

- Uso: usos previstos do sistema (consulta, pagamento, relatório).
- Crescimento (mudança): modificações previstas (trocar um componente, acrescentar um tipo de documento, suportar 10 vezes mais volume).
- Exploratório: estresses não previstos, de uso ou de mudança (falha em cascata, surto de carga, ataque).

Uma lista só de cenários de uso deixa modificabilidade e resiliência sem requisito.

**Árvore de utilidade.** Hierarquia que organiza os cenários: a raiz é "utilidade", o segundo nível são atributos de qualidade, o terceiro são facetas do atributo (por exemplo, para desempenho: latência de resposta, vazão, tempo de partida) e as folhas são cenários concretos. Cada folha recebe duas notas: **importância** para o negócio (alta, média, baixa) e **dificuldade** para a arquitetura atender (alta, média, baixa). A importância é julgamento de negócio; a dificuldade é julgamento técnico. Os cenários com importância alta e dificuldade alta são os que mais moldam a arquitetura.

**Quality Attribute Workshop (QAW).** Workshop facilitado, no início do ciclo de vida, para gerar, priorizar e refinar cenários antes de a arquitetura estar pronta. Participam de 5 a 30 stakeholders (usuários finais, administradores, instaladores, treinadores, arquitetos, adquirentes, engenheiros). Oito passos: apresentação do método e dos participantes; apresentação do contexto de negócio ou missão; apresentação do plano arquitetural; identificação dos direcionadores arquiteturais; brainstorming de cenários; consolidação; priorização por votos; refinamento dos mais votados. Saídas: lista de direcionadores arquiteturais, cenários brutos, cenários brutos priorizados e cenários refinados.

**Mini-QAW.** Versão curta para times ágeis e facilitadores novatos. Pula as apresentações de negócio e de arquitetura, acrescenta um mapa de empatia de stakeholders ausentes e usa uma "teia de atributos de qualidade" (gráfico radar em que os cenários brutos são colados por atributo e votados). Cabe em algumas horas. Os autores relatam cerca de 30 requisitos de qualidade a partir de mais de 50 cenários brutos em meio dia, e declaram que a eficácia não foi medida formalmente.

**Quantificação.** Quantificar é definir uma **escala** (o que se mede e em qual unidade), um **medidor** (como se mede na prática) e **níveis** sobre a escala. Os níveis se dividem em três famílias: referências (valor passado ou atual, recorde de concorrente, tendência), restrições (o nível que não pode ser violado, "falha") e alvos (a meta planejada, o desejável). Quantificar não é medir: é possível fixar um número-alvo antes de ter instrumento para medi-lo, mas o instrumento precisa existir antes de o requisito ser declarado cumprido. Uma notação de palavras-chave (Planguage) formaliza essas partes, mais etiqueta, ambição, fonte, dono e definições de termos.

**De objetivo de negócio a meta de NFR.** Objetivos de negócio geram requisitos de qualidade, e requisitos de qualidade geram a arquitetura. O número de um NFR só é defensável se rastreia para um objetivo com dono. Um objetivo de negócio também pode ser escrito como cenário: quem o deseja (sujeito da meta), a quem beneficia (objeto da meta), contexto, meta e medida da meta, com prazo, mais a "linhagem" (quem declarou, grau de confiança, volatilidade e valor).

## Regras

1. **DEVE** reescrever todo atributo citado pelo nome como pelo menos um cenário com estímulo, resposta e medida da resposta. Porque: sem medida, qualquer implementação "atende" e nenhum teste pode falhar.
2. **DEVE** declarar o ambiente (carga, estado, modo de operação) em todo cenário cuja medida depende dele. Porque: o mesmo limiar é fácil em carga normal e irreal em pico, e o requisito sem carga é ambíguo.
3. **DEVE** dar a toda medida unidade explícita, janela de medição e população medida. Porque: "99%" sem janela e sem definição de falha não é verificável.
4. **DEVE** expressar tempos de resposta como percentil (ou fração de requisições abaixo de um limite), nunca só como média. Porque: a média esconde a cauda; uma média baixa convive com requisições muito lentas, e a cauda de um componente tende a virar a mediana de quem o chama em cadeia.
5. **DEVE** declarar no cenário de latência qual população entra na conta: requisições bem-sucedidas medidas à parte das falhas, com a latência de erro também acompanhada. Porque: erros rápidos distorcem o percentil, mas descartá-los esconde erros lentos, que são piores.
6. **DEVE** ancorar cada limiar em um objetivo de negócio e em um dono nomeado (quem declarou o número, com que confiança e quanto vale). Porque: número sem origem é palpite, e palpite vira requisito irreal que ninguém defende nem paga.
7. **DEVE** perguntar "por que este número e não um pouco pior?" para cada meta quantitativa. Porque: se ninguém sabe o custo de falhar por pouco, o limiar está inflado (custo sem retorno) ou sem fundamento.
8. **DEVE** cobrir os três tipos de cenário (uso, crescimento, exploratório) na lista final. Porque: cada tipo exercita partes diferentes do sistema, e a ausência de um deixa um atributo inteiro sem requisito.
9. **DEVE** conseguir associar a cada cenário prioritário um nível "de falha" (abaixo do qual o sistema não serve) distinto do nível "meta". Porque: um único número mistura o que é inegociável com o que é desejável e impede o tradeoff consciente.
10. **DEVE** priorizar por duas dimensões, importância para o negócio e dificuldade para a arquitetura, e tratar como direcionadores os cenários de importância e dificuldade altas. Porque: só esses mudam a estrutura; os demais são confirmações ou riscos.
11. **DEVERIA** limitar o conjunto de cenários arquiteturalmente significativos a cerca de dez por sistema (de cinco a doze é a faixa citada por heurística). Porque: se tudo é crítico, nada é; trinta cenários "altos" indicam notas não diferenciadas.
12. **DEVERIA** gerar os cenários em workshop com stakeholders de papéis diferentes (negócio, operação, desenvolvimento, usuários), usando os cenários gerais como lista de provocação. Porque: é a primeira vez em que essas pessoas se encontram e os conflitos de premissa só aparecem assim.
13. **DEVERIA** consolidar cenários muito semelhantes antes de votar, só com concordância de quem os propôs. Porque: votos divididos entre duplicatas fazem nenhum deles subir ao topo; mas fundir à força dilui a intenção original.
14. **DEVERIA** deixar o refinamento detalhado (seis partes, medidas, hipóteses) para depois da votação e, se faltar tempo, para fora do workshop. Porque: stakeholders têm dificuldade com detalhe na sala, e refinar tudo antes de priorizar desperdiça tempo.
15. **DEVERIA** usar forma curta (requisito mais critérios de aceite numéricos) quando houver um único ator e de um a três critérios, e forma longa só quando contexto regulatório, vários stakeholders ou quatro ou mais critérios justificarem. Porque: o modelo completo consome tempo e estimula preencher campos que repetem o contexto.
16. **DEVERIA** registrar a escala e o medidor junto do número quando o atributo for novo para a equipe, reaproveitando escalas já usadas. Porque: escala própria sem validação gera disputa sobre "se foi cumprido".
17. **DEVERIA** incluir em pelo menos um critério o comportamento quando o limiar é violado (degradar, rejeitar, enfileirar). Porque: sem caminho de falha, a equipe não sabe o que construir para o caso fora da meta.
18. **EVITAR** adjetivos sem número ("rápido", "robusto", "amigável", "seguro", "escalável") como critério de aceite. Porque: não são testáveis e geram disputa na entrega.
19. **EVITAR** fixar o número antes de conhecer a base atual (valor passado ou de concorrente). Porque: sem referência não se sabe se a meta é trivial, ambiciosa ou impossível.
20. **EVITAR** definir aqui operação de SLO, orçamento de erro, teste de carga, planejamento de capacidade, RTO e RPO ou funções de aptidão. Porque: são outros tópicos; este define o requisito, aqueles o operam e o verificam (links em "Decisões").

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O requisito aparece como nome de atributo ou adjetivo | Peça um exemplo concreto de evento e de reação e escreva como cenário | Se já é cenário com medida, só valide ambiente e dono |
| O cenário tem um ator, um gatilho e até três critérios numéricos | Use a forma curta: requisito e critérios de aceite com unidade, limiar e carga | Use a forma longa de seis partes, com contexto de negócio |
| Ainda não há stakeholders reunidos nem arquitetura | Rode um QAW (ou mini-QAW se o time for ágil, o risco baixo e o tempo curto) | Se a arquitetura já existe, use os mesmos cenários como entrada de uma avaliação arquitetural |
| O sistema é grande, de risco alto, com muitos grupos ou regulado | QAW completo, com apresentação de negócio e de arquitetura, e vários workshops por local, depois consolidados | Mini-QAW de meio dia mais revisão com stakeholders uma ou duas semanas depois |
| Stakeholders não conseguem dar número | Mostre um valor-isca (estimativa provisória) e peça que reajam ("isso é rápido demais, lento demais, certo?") | Se há dados do sistema atual, use o valor passado como âncora |
| Medida é tempo de resposta ou de processamento | Percentil mais janela mais carga mais população medida | Se a medida é disponibilidade, defina janela, o que conta como indisponível e quem mede |
| A medida é de mudança (modificabilidade) | Quantifique esforço ou prazo para uma modificação específica e nomeada | Se for evolução em aberto, escreva vários cenários de mudança prováveis, não um genérico |
| Importância alta e dificuldade alta | Direcionador: leva à decisão arquitetural e entra na análise de tradeoff ([04](./04-analise-de-trade-offs.md)) | Importância alta e dificuldade média ou baixa: confirmação, documente e teste |
| Importância média e dificuldade alta | Registre como risco com a condição que o promoveria a alta | Importância e dificuldade baixas: backlog sem análise |
| Stakeholders divergem nas notas | Cada parte diz a consequência de negócio; considere horizonte de tempo; escale a um decisor; vote com pontos | Se persiste, registre como premissa aberta ([05](./05-riscos-premissas-e-incertezas.md)) |
| O número não tem dono, objetivo de negócio ou custo de falhar | Trate como hipótese: nomeie dono, escreva o objetivo que o sustenta ou rebaixe a "desejo" | Se tem dono e objetivo, registre a linhagem (quem, confiança, volatilidade, valor) |
| Precisa definir o SLO e o orçamento de erro operacional | Aponte para [observabilidade e operação](../observabilidade-e-operacao/) | Este tópico só fixa a meta do requisito |
| Precisa provar o cenário com carga ou automação | Aponte para [testes e qualidade](../testes-e-qualidade/) | Aqui só se define o critério testável |
| Precisa dimensionar capacidade a partir da carga do cenário | Aponte para [escalabilidade e performance](../escalabilidade-e-performance/) | Aqui só se declara a carga |
| O cenário é de recuperação de desastre | Aponte para [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/) | Aqui só se declara a meta de negócio |
| Quer guardar a meta como verificação contínua da arquitetura | Aponte para [decisões e documentação](../decisoes-e-documentacao/) | Aqui só se escreve o cenário |

> Nota (posição minoritária): a forma longa de seis partes é o padrão do método de origem, mas uma corrente prática a considera lenta e pouco adequada a trabalho ágil, porque fonte, artefato e ambiente costumam repetir o contexto. Ela propõe duas camadas: forma curta (requisito e critérios numéricos) e forma longa só quando o contexto agrega. Adote a posição dominante (seis partes para direcionadores) e use a forma curta para o restante, desde que unidade, limiar, carga e caminho de falha estejam presentes.

> Nota (posição minoritária): os nomes dos níveis de alvo variam entre as apresentações da notação de Gilb. Há quem chame de "meta" o mínimo aceitável e reserve "alvo ampliado" e "desejo" para os níveis acima dele; outros tratam "meta" como o nível planejado e o mínimo como "falha". Fixe o glossário no começo do documento de requisitos. O essencial é separar três coisas: o que não pode ser violado, o que se planeja entregar e o que seria apenas bom.

> Nota (heurística, não regra): as contagens da árvore de utilidade (quatro a oito atributos, duas a quatro facetas, um a três cenários por faceta, cinco a doze com importância e dificuldade altas) vêm de material didático, não do método de origem. Use-as como orientação de tamanho.

## Checklist

**Ao planejar**

- [ ] Há uma lista de direcionadores arquiteturais (objetivos de negócio, restrições, atributos) antes de gerar cenários.
- [ ] Os stakeholders cobrem negócio, operação, desenvolvimento e usuário; para quem está ausente, usou-se mapa de empatia ou entrevista.
- [ ] Há uma taxonomia ou lista de cenários gerais como provocação, adaptada ao domínio.
- [ ] Cada atributo foi desdobrado em facetas (por exemplo, desempenho em latência, vazão, partida) antes de escrever cenário.
- [ ] Existem cenários de uso, de crescimento e exploratórios.
- [ ] Cada cenário prioritário tem estímulo, resposta, medida, ambiente e, se relevante, fonte e artefato.
- [ ] Cada medida tem unidade, janela, população e carga declaradas.
- [ ] Tempos de resposta usam percentil, não média.
- [ ] Há valor de referência (passado, atual ou de concorrente) para cada meta numérica.
- [ ] Cada meta tem dono, objetivo de negócio rastreável e a justificativa do número escolhido.
- [ ] Existe nível de falha separado do nível de meta nos cenários críticos.
- [ ] Cada cenário recebeu nota de importância (por negócio) e de dificuldade (por engenharia).
- [ ] Cada cenário crítico declara o que acontece quando o limiar é violado.

**Ao revisar**

- [ ] Nenhum critério de aceite contém adjetivo sem número.
- [ ] Nenhuma meta aparece sem carga ou ambiente.
- [ ] Nenhum percentil aparece sem janela e população.
- [ ] A lista de cenários significativos é pequena o bastante para ser lembrada (cerca de dez); se há dezenas "altas", reveja as notas.
- [ ] Cenários duplicados foram consolidados com concordância de quem os propôs.
- [ ] Cada número foi submetido à pergunta "por que este e não um pouco pior?" e tem resposta.
- [ ] Cada cenário pode ser transformado em um teste ou em uma medição de produção sem reinterpretação.
- [ ] Conflitos entre cenários (um atributo prejudica outro) foram levados à análise de tradeoff.
- [ ] Cenários de importância média e dificuldade alta têm a condição de promoção registrada.
- [ ] Cada limiar herdado de outro sistema foi reavaliado para este contexto.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Requisito diz "rápido", "escalável", "seguro", "disponível 24x7" | Reescreva como cenário: quem faz o quê, em qual condição, com qual medida (exemplo na seção seguinte) |
| Meta de latência é uma média ("resposta média de 1 s") | Troque por percentil sobre janela definida e declare a carga; mantenha a média só como indicador auxiliar |
| "Disponibilidade de 99,9%" sem janela, sem definição de indisponível, sem quem mede | Defina janela, o que conta como falha (erro, lentidão acima de X), ponto de medida e responsável pela medição |
| Número sem carga ("1 s") | Acrescente volume, concorrência, tamanho de dados e estado (pico, normal) |
| Todo atributo marcado como "alta prioridade" | Reaplique importância e dificuldade; limite os direcionadores a cerca de dez; use votos em workshop |
| Número copiado de um sistema ou RFP anterior, sem origem | Pergunte quem declarou, qual objetivo o sustenta e qual o custo de errar por pouco; ajuste ou rebaixe a desejo |
| Meta irreal: custo ou prazo para atingi-la ultrapassa o valor do objetivo | Mostre o custo (o que o limiar exige) ao dono do objetivo e renegocie ou estratifique por nível de serviço |
| NFR sem dono ou com dono "o time" | Nomeie a pessoa ou função que declarou o número e decide mudá-lo |
| Cenários só de uso, nenhum de mudança nem de estresse | Provoque cenários de crescimento e exploratórios com o cenário geral de cada atributo |
| Mapa de cenários virou lista de funcionalidades | Em cada item pergunte "como isto será medido?"; o que não tem medida volta ao backlog funcional |
| Atributos "empatados" pelo nome (debate sobre se é desempenho ou escalabilidade) | Encerre a discussão com um cenário concreto; o rótulo é irrelevante |
| Refino detalhado de 40 cenários antes de votar | Vote primeiro, refine os mais votados (quatro a cinco no workshop, o restante depois) |
| Um único valor para o que é inegociável e o que é desejável | Separe nível de falha, meta e desejo, e registre quem os definiu |
| Critério só de caminho feliz | Acrescente o comportamento ao violar o limiar e o cenário de degradação |
| A medida só pode ser conferida após a entrega, sem instrumento | Defina o medidor junto do requisito; sem medidor, o requisito é desejo |

## Exemplo agnóstico

**1. Do adjetivo ao cenário.**

Requisito original: "a busca de produtos deve ser rápida".

Perguntas para o stakeholder: rápida para quem? Em que momento? O que acontece se não for? Qual é o valor passado?

```
cenario QA-PERF-03 "Busca de catálogo em horário de pico"
  tipo:            uso
  atributo:        desempenho / faceta: latência de resposta
  fonte:           cliente final anônimo
  estimulo:        envia consulta de busca por texto livre
  ambiente:        pico de carga (até 1.200 consultas/s), índice completo carregado,
                   operação normal (sem componente degradado)
  artefato:        serviço de busca e seu índice
  resposta:        devolve a primeira página de 20 resultados ordenados por relevância
  medida:          percentil 95 <= 400 ms e percentil 99 <= 900 ms,
                   medidos no ponto de entrada do serviço, em janelas de 5 min,
                   só sobre respostas bem-sucedidas; taxa de erro <= 0,5%;
                   latência de respostas com erro acompanhada separadamente
  se violado:      acima de 1.200 consultas/s o serviço rejeita o excesso
                   com resposta explícita de "tente depois", sem degradar quem já está dentro
  objetivo:        conversão de pedidos no pico (meta do negócio: +3% sobre o ano anterior)
  dono:            gerente de produto de e-commerce (declarou o número; confiança média; revisar em 6 meses)
  referencia:      hoje p95 = 650 ms, p99 = 2,1 s em pico (medido na semana de pico passada)
  nivel de falha:  p99 > 2 s em pico = fora de operação aceitável
  importancia:     alta       dificuldade: alta  -> direcionador
```

Observe: unidade, percentil, janela, população, carga, caminho de falha, dono, referência e nota de priorização. Nada depende de interpretação.

**2. Mesmo cenário em forma curta (único ator, poucos critérios).**

```
requisito: busca devolve a primeira página de resultados com latência baixa em pico
criterios de aceite:
  - p95 <= 400 ms e p99 <= 900 ms em pico de 1.200 consultas/s, janela de 5 min
  - taxa de erro <= 0,5% no mesmo cenário
  - acima de 1.200 consultas/s, excesso rejeitado com resposta explícita
```

**3. Cenário de mudança (crescimento).**

```
cenario QA-MOD-01 "Troca do provedor de pagamento"
  tipo:      crescimento
  fonte:     gestão de produto
  estimulo:  provedor de pagamento atual será descontinuado; novo provedor exige outro contrato de interface
  ambiente:  sistema em produção, sem janela de parada longa
  artefato:  módulo de integração de pagamentos
  resposta:  o módulo é substituído sem alterar regras de pedido nem de faturamento
  medida:    <= 15 pessoas-dia de desenvolvimento e teste; 0 alterações nos módulos de pedido e faturamento;
             liberação com troca gradual e retorno ao provedor antigo em <= 1 hora
  dono:      diretoria de produto; objetivo: negociar preço sem refém tecnológico
```

**4. Árvore de utilidade (trecho).**

```
Utilidade
├─ Desempenho
│   ├─ Latência de resposta
│   │    └─ QA-PERF-03 busca em pico: p99 <= 900 ms         (importância A, dificuldade A)
│   └─ Vazão de lote
│        └─ QA-PERF-07 fechamento noturno em <= 4 h         (importância M, dificuldade M)
├─ Disponibilidade
│   └─ Tolerância a falha de componente
│        └─ QA-DISP-02 queda de um nó: sem perda de pedidos aceitos,
│                      retorno ao serviço normal em <= 30 s  (importância A, dificuldade M)
├─ Modificabilidade
│   └─ Troca de integração externa
│        └─ QA-MOD-01 troca de provedor em <= 15 pessoas-dia (importância M, dificuldade A)
└─ Segurança
    └─ Detecção de abuso
         └─ QA-SEG-04 conta comprometida detectada e bloqueada em <= 60 s (importância A, dificuldade A)

Direcionadores (A,A): QA-PERF-03, QA-SEG-04
Confirmações (A,M/B): QA-DISP-02
Riscos (M,A): QA-MOD-01 (condição de promoção: novo provedor obrigatório por lei ou contrato)
```

**5. Notação de palavras-chave para um nível de medição (escala, medidor, níveis).**

```
Tag:       Desempenho.Relatorio.Resposta
Ambicao:   Gerar relatórios contábeis depressa na plataforma-base do usuário
Escala:    segundos decorridos entre o comando de gerar e o início da exibição
Medidor:   cronômetro em 30 relatórios representativos do uso de um contador de filial
Passado:   14 s para 95% dos relatórios            [sistema atual, medido neste trimestre]
Falha:     > 20 s para qualquer relatório padrão    [fonte: gerente de filial]
Meta:      <= 8 s para 95% dos relatórios            [fonte: gerente de filial; objetivo: fechamento mensal em 1 dia]
Desejo:    <= 1,5 s para todos os relatórios
Plataforma-base (definição): 4 núcleos, 8 GB de memória, um usuário, rede de pelo menos 30 Mbps
```

**6. Votação em workshop (aritmética).**

```
cenarios brutos consolidados: n = 30

QAW tradicional:   votos por participante = 30% de n = 9, arredondado a gosto do facilitador
                   para número par = 10; duas rodadas de 5 votos
mini-QAW:          pontos por participante = n/3 + 1 = 11; 2 votos extras para "atributo principal"

contagem: soma de votos por cenário; os 4-5 mais votados vão ao refino na sala;
          os demais de prioridade média e alta viram trabalho de casa
```

**7. Derivação de meta a partir de objetivo de negócio.**

```
objetivo (cenário de objetivo):
  Para o sistema de pedidos, a diretoria comercial deseja que clientes sejam beneficiados
  por checkout sem abandono no contexto de pico de campanha,
  e ficará satisfeita se a taxa de abandono por lentidão ficar abaixo de 2% até o fim do trimestre.
  linhagem: declarado pela diretoria comercial; confiança alta; volatilidade baixa; valor alto.

atributos que sustentam o objetivo:  latência no pico, disponibilidade no pico
requisito derivado: QA-PERF-03 (p99 <= 900 ms em pico)
pergunta de validação: por que 900 ms e não 1.200 ms?
  resposta registrada: dados de comportamento do cliente indicam que acima de ~1 s a taxa de abandono dobra;
                       dono do dado = análise de produto.
  se não houver resposta: o número é hipótese; marque como premissa aberta.
```

## Referências

**Livros**

- Len Bass, Paul Clements, Rick Kazman, *Software Architecture in Practice*, 4ª ed., cap. 3 (Understanding Quality Attributes, cenários de atributo de qualidade e cenários gerais) e cap. 19 (Architecturally Significant Requirements, utility tree) — https://www.informit.com/store/software-architecture-in-practice-9780136886099 — embasa: seis partes do cenário, cenário geral, árvore de utilidade com importância e dificuldade; só a página da editora com sumário foi aberta (não aberto: citado por conhecimento consolidado), e as regras foram confirmadas pelas fontes abertas abaixo (relatório do QAW, artigo de ADD e notas do método de avaliação).
- Murat Erder, Pierre Pureur, Eoin Woods, *Continuous Architecture in Practice*, trecho publicado pela editora "Why Software Architecture is Important and Essential Activities" — https://www.informit.com/articles/article.aspx?p=3128836&seqNum=3 — embasa: partes estímulo, resposta, medida e ambiente; medida pode ser faixa; cerca de dez cenários significativos; escopo "arquiteturalmente significativo".
- Betsy Beyer et al. (org.), *Site Reliability Engineering*, cap. 6 "Monitoring Distributed Systems", publicado abertamente pelo Google — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: média esconde a cauda, percentis, baldes de histograma, separar latência de sucesso e de erro, composição de cauda entre serviços.
- Michael Keeling, *Design It!*, atividades de mini-QAW, teia de atributos e "response measure straw man" (não aberto: citado por conhecimento consolidado; a página da editora respondeu 403) — sem URL aberta — embasa: mini-QAW e valor-isca para a medida da resposta; confirmado pelo artigo dos mesmos autores abaixo.
- Tom Gilb, *Competitive Engineering* (não aberto: citado por conhecimento consolidado) — sem URL aberta — embasa: Planguage, escala, medidor, níveis; confirmado pelo artigo do próprio autor abaixo.

**Artigos/papers**

- Mario Barbacci, Robert Ellison, Anthony Lattanze, Judith Stafford, Charles Weinstock, William Wood, *Quality Attribute Workshops (QAWs), Third Edition*, CMU/SEI-2003-TR-016 — https://people.computing.clemson.edu/~johnmc/courses/cpsc875/resources/qaw.pdf — embasa: oito passos do QAW, 5 a 30 participantes, três tipos de cenário, votos de 30%, consolidação, refinamento em seis partes, saídas. (Cópia do relatório do SEI hospedada em site de curso; lida via extração de texto do PDF.)
- Paul Clements, Len Bass, *Relating Business Goals to Architecturally Significant Requirements for Software Systems*, CMU/SEI-2010-TN-018 — https://www.sei.cmu.edu/documents/2191/2010_004_001_15179.pdf — embasa: cenário de objetivo de negócio, sujeito e objeto da meta, linhagem e valor, derivação de requisitos de qualidade, pergunta "por que 40 ms e não 60 ms". (Lido por download direto e extração de texto.)
- Tom Gilb, "How to Quantify Quality: Finding Scales of Measure", *Overload* 70 — https://accu.org/journals/overload/13/70/gilb_299 — embasa: escala, medidor, passado, falha, meta, desejo, decomposição de atributo, "quantificar não é medir", reuso de escalas.
- Artigo sobre Attribute-Driven Design e requisitos não funcionais — https://www.infoq.com/articles/add-nfrs — embasa: decomposição de atributo em facetas, cenários, árvore de utilidade com importância e complexidade, rastreabilidade, validação por protótipo.

**Blogs**

- Thijmen de Gooijer, Michael Keeling, Will Chaparro, "Discover Quality Requirements with the Mini-QAW", *RE Magazine* (IREB) — https://re-magazine.ireb.org/articles/discover-quality-requirements-with-the-mini-qaw — embasa: agenda e tempos do mini-QAW, teia de atributos, mapa de empatia, votação n/3+1, refinamento, revisão posterior, ressalvas.
- Resumo comunitário sobre atributos de qualidade e mini-QAW — https://dev.to/frosnerd/quality-attributes-in-software-1ha9 — embasa: cenário bruto de uma frase, refinamento em seis partes, a importância do ambiente para a futura meta de serviço.
- Artigo introdutório sobre Planguage — https://modernanalyst.com/Resources/Articles/tabid/115/ID/2926/Specifying-Quality-Requirements-With-Planguage.aspx — embasa: exemplo com etiqueta, ambição, escala, medidor, meta, alvo ampliado e desejo, plataforma-base definida; variante em que "meta" é o mínimo.

**Sites/guias de referência**

- arc42, seção 10 "Quality Requirements" — https://docs.arc42.org/section-10/ — embasa: árvore de qualidade, cenários de uso, mudança e falha, forma curta e forma longa, cenários como critério de aceite.
- arc42 Quality Model, artigo "Specify quality requirements" — https://quality.arc42.org/articles/specify-quality-requirements — embasa: duas camadas (curta e longa), propriedades de um critério mensurável, armadilhas (adjetivos, sem unidade, sem carga, sem caminho de falha).
- arc42 Quality Model (visão geral do catálogo de qualidades e requisitos de exemplo) — https://quality.arc42.org/ — embasa: catálogo de requisitos de qualidade escritos como cenários.
- Material de curso sobre árvores de utilidade e priorização (método de avaliação arquitetural) — https://dmccreary.github.io/atam/chapters/07-utility-trees-prioritization/ — embasa: estrutura da árvore, notas A/M/B, matriz de priorização, heurísticas de tamanho (marcadas como heurística no texto).
