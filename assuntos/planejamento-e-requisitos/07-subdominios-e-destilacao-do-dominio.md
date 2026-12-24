---
assunto: planejamento-e-requisitos
topico: subdominios-e-destilacao-do-dominio
resumo: Decompor o negócio em subdomínios, classificar cada um como núcleo, suporte ou genérico, destilar o núcleo e usar a classificação para decidir onde investir modelagem e se constrói, compra ou terceiriza.
quando_ler: ao iniciar um sistema novo ou uma iniciativa grande, antes de definir bounded contexts, equipes, prioridades de escopo ou decisões de construir versus comprar
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/04-analise-de-trade-offs, planejamento-e-requisitos/06-linguagem-ubiqua, planejamento-e-requisitos/08-bounded-contexts, planejamento-e-requisitos/09-context-mapping, planejamento-e-requisitos/10-event-storming, planejamento-e-requisitos/15-mvp-produto-minimo-viavel, planejamento-e-requisitos/18-priorizacao-de-escopo, planejamento-e-requisitos/19-roadmap-incremental, decisoes-e-documentacao, sociotecnico, integracao-e-legado]
---
# Subdomínios e destilação: núcleo, suporte e genérico

## Conceitos

**Domínio** é a área de atividade do negócio que o software atende. **Subdomínio** é uma parte coesa desse domínio, identificada no **espaço do problema**: descreve o que o negócio faz e quais problemas resolve, sem prescrever software. **Bounded context** pertence ao **espaço da solução**: é a fronteira dentro da qual um modelo e sua linguagem têm um único significado (ver [Bounded contexts](./08-bounded-contexts.md)). Subdomínio responde "que parte do negócio é esta e quanto ela vale?". Bounded context responde "que modelo e que código implementam isto?".

Por que a técnica existe: em um sistema grande, todas as partes parecem necessárias e complicadas, e a essência do modelo, o ativo real do negócio, fica obscurecida. Desenvolvedores experientes tendem a gravitar para infraestrutura técnica ou para problemas bem definidos que dispensam conhecimento do negócio, deixando o diferencial mal refinado. Esforço de modelagem, talento e atenção são finitos: a classificação de subdomínios diz onde gastá-los. Todos os subdomínios são necessários ao funcionamento; eles diferem em **quanta sofisticação e polimento** justificam.

### Os três tipos

| Critério | Núcleo (core) | Suporte (supporting) | Genérico (generic) |
|---|---|---|---|
| O que é | O que torna o negócio diferente e justifica construir software próprio | Específico da organização, necessário para o núcleo operar, sem diferenciar | Problema comum a muitas organizações e já resolvido pela indústria |
| Vantagem competitiva | Sim | Não | Não |
| Complexidade da lógica | Alta (se fosse simples, a vantagem duraria pouco) | Baixa (tipicamente formulários sobre dados, transformações de carga) | Pode ser alta, mas é complexidade resolvida por terceiros |
| Volatilidade (ritmo de mudança) | Alta: o negócio refina o diferencial continuamente | Baixa | Baixa para o consumidor |
| Existe solução pronta? | Não, por definição | Não existe pronta que sirva sem adaptação | Sim, produto ou biblioteca madura |
| Abordagem de obtenção | Construir internamente, com os melhores profissionais | Construir de forma simples ou terceirizar | Comprar ou adotar |
| Natureza do problema | "Interessante": exige descoberta | "Óbvio": a solução é direta | "Resolvido" |

Termo canônico: **núcleo** ("subdomínio núcleo"). "Subdomínio central" e "subdomínio diferencial" são sinônimos rejeitados; "diferencial" nomeia a vantagem competitiva, não o tipo.

Leitura dos critérios: o **núcleo** combina vantagem competitiva, complexidade e mudança frequente. **Suporte** e **genérico** não dão vantagem; separa-os a complexidade e a existência de solução pronta. Exemplos neutros: em uma operadora de entregas por veículos autônomos, roteirização e gestão da frota são núcleo, faturamento é suporte, contas de usuário e central de atendimento são genéricos. Em uma joalheria que vende pela internet, a loja virtual é importante mas o núcleo é o design das joias.

**A classificação é relativa ao negócio, não ao tema.** Gestão de identidade é núcleo para uma empresa que vende identidade e genérica para uma empresa que vende CRM. Por isso a classificação nunca é copiada de outra organização nem de uma lista por setor.

### Destilação do domínio

Destilar é separar os componentes de uma mistura para extrair a essência de forma mais valiosa e útil. Um modelo já é uma destilação de conhecimento; a destilação estratégica olha o modelo inteiro e distingue grandes faixas dele. O conjunto de padrões de destilação:

- **Domínio núcleo (core domain)**: reduzir o modelo ao essencial, definir o núcleo e permitir distingui-lo da massa de modelo e código de apoio. Fazer o núcleo pequeno. Aplicar o melhor talento nele. Justificar o investimento em qualquer outra parte pelo quanto ela sustenta o núcleo.
- **Subdomínios genéricos**: identificar subdomínios coesos que não são a motivação do projeto, extraí-los em módulos separados, sem deixar rastro das especialidades do negócio, e dar-lhes prioridade menor. Evitar alocar os desenvolvedores do núcleo neles, pois aprendem pouco do domínio. Considerar solução pronta ou modelo publicado.
- **Declaração de visão do domínio**: texto curto, cerca de uma página, com o núcleo e o valor que ele traz (a proposta de valor). Ignora o que não distingue este modelo de outros, mostra como o modelo equilibra interesses diversos, é escrito cedo e revisado. Útil porque o aspecto crítico pode atravessar vários bounded contexts, que por definição não mostram um foco comum.
- **Núcleo destacado (highlighted core)**: documento muito breve (três a sete páginas esparsas) que descreve o núcleo e as interações principais, e/ou marcação dos elementos do núcleo no repositório do modelo. Torna "o que está dentro e fora do núcleo" evidente. Mudança que afeta esse documento exige consulta ao time; mudança fora dele é autônoma.
- **Mecanismos coesos**: extrair um mecanismo conceitualmente coeso (algoritmos formalizados, categorias de cálculo bem documentadas) para um framework leve com interface que revela intenção, para que o domínio expresse o "quê" e delegue o "como".
- **Núcleo segregado (segregated core)**: refatorar para separar conceitos do núcleo dos de apoio, aumentando a coesão do núcleo e reduzindo seu acoplamento, mesmo que isso separe elementos fortemente acoplados.
- **Núcleo abstrato (abstract core)**: quando o núcleo ainda tem detalhe demais, fatorar os conceitos diferenciadores mais fundamentais em um modelo abstrato (interfaces ou tipos abstratos) em módulo próprio, deixando as implementações detalhadas nos módulos por subdomínio.

A visão e o núcleo destacado **orientam** mas não alteram código. Subdomínios genéricos, mecanismos coesos, núcleo segregado e núcleo abstrato **alteram a estrutura**.

### Gráfico de domínio núcleo (core domain chart)

Instrumento de conversa que posiciona cada subdomínio (ou capacidade, ou bounded context) em dois eixos: **complexidade** (julgada principalmente por engenharia) e **diferenciação de negócio** (julgada principalmente por produto e negócio). Ambos são estimativas subjetivas: estratégia é uma aposta sobre o futuro, e o valor do gráfico é tornar as crenças explícitas e discutíveis entre disciplinas.

Pistas de complexidade:

- **Essencial**: dificuldade de modelar o conceito e de construir e manter o software.
- **Acidental técnica**: a solução atual é mais complicada que a funcionalidade exige.
- **Operacional**: processos, cálculos ou decisões complexos acontecem fora do software.
- Subpistas: dificuldade de descobrir valor novo, de projetar regras e fluxos, escala exigida, necessidade de especialistas escassos, tempo para um recém-chegado ficar produtivo.

Pistas de diferenciação:

- Dificuldade de um entrante ou concorrente igualar ou superar a capacidade.
- Vantagem que o subdomínio dá hoje (receita, marca, engajamento) e a que poderia dar.
- Dano à marca se houver falhas graves ou recorrentes naquele subdomínio.
- Natureza do problema quanto à previsibilidade (óbvio, complicado, complexo).

Variantes de uso: portfólio de subdomínios ou contextos; mapa de contextos com o modo de interação entre equipes; ordem de migração de arquitetura (trocando o rótulo de um dos eixos). O gráfico não traz rótulos oficiais de quadrante nem regra de construir ou comprar. A leitura abaixo é uma heurística derivada das definições dos três tipos:

| Diferenciação | Complexidade | Leitura provável |
|---|---|---|
| Alta | Alta | Núcleo: construir, modelar com profundidade |
| Alta | Baixa | Suspeito: diferencial simples dura pouco; verificar se a diferenciação é real ou se o valor está em outra parte (ex.: dados, marca, processo humano) |
| Baixa | Alta | Genérico: comprar ou adotar; sem produto maduro que sirva, suporte de custo alto, a registrar como risco |
| Baixa | Baixa | Suporte: solução simples, construir enxuto ou terceirizar |

### Capacidades de negócio e subdomínios

**Capacidade de negócio** é o que a organização faz para criar valor (ex.: "gerenciar pedidos", "precificar"). Um **mapa de capacidades** é uma representação hierárquica (tipicamente dois a quatro níveis), estável e neutra em relação à estrutura organizacional, útil como ponto de partida porque raramente muda com reorganizações. Um mapa de calor sobre ele (importância estratégica, desempenho atual, lacuna) mostra onde concentrar investimento e quais capacidades não centrais podem ser terceirizadas. **Subdomínio** foca nos problemas, regras e modelos que o software precisa suportar. Capacidades dizem "o que o negócio faz"; subdomínios dizem "que problema de modelagem existe ali". Usar capacidades para enxergar o negócio todo e subdomínios para decidir profundidade de modelagem e estratégia de obtenção; os dois se cruzam, mas não são idênticos.

### Evolução de componentes e mudança de tipo

Todo componente de uma cadeia de valor passa por estágios previsíveis de maturidade de mercado: **gênese** (novo, incerto, raro), **construção sob medida** (mais compreendido, ainda escasso e valioso), **produto** (estável, vários fornecedores, competição por funcionalidades e preço) e **commodity** (ubíquo, padronizado, tipo utilidade). Componentes tendem a migrar para commodity. A heurística associada: diferenciar-se nos estágios iniciais e otimizar nos finais; construir ou investir em gênese e sob medida; adotar ou terceirizar produto e commodity.

Isto explica por que o **tipo do subdomínio muda**:

- Núcleo vira suporte ou genérico quando o diferencial é igualado, o mercado cria produtos equivalentes ou o negócio muda de estratégia. Então a implementação pode ser trocada por solução pronta ou terceirizada.
- Suporte vira núcleo quando otimizá-lo passa a reduzir custo ou gerar lucro relevante; o sintoma típico é a lógica de negócio ficar cada vez mais complexa.
- Genérico vira suporte quando um produto pronto deixa de servir; um genérico construído internamente pode, com o tempo, tornar-se núcleo (e isso pode ser tanto oportunidade quanto armadilha).
- Suporte vira genérico quando um produto pronto passa a cobrir a necessidade.

### Subdomínio não é bounded context nem serviço

Alinhar um bounded context a um subdomínio é um bom ponto de partida, e começar com um núcleo e um contexto é recomendado, deixando outros emergirem. Mas não é regra de um para um: um subdomínio pode conter vários contextos, o mesmo conceito aparece em vários contextos com modelos distintos, e subdomínios sempre podem ser decompostos mais. Não deduzir microsserviços diretamente de subdomínios. Estrutura de equipes e propriedade são tratadas em [Sociotecnico](../sociotecnico/).

## Regras

1. **DEVE** decompor o negócio em subdomínios no espaço do problema, com especialistas de domínio e engenharia juntos, antes de decidir contextos, serviços ou tecnologia. Porque: decidir solução antes de entender o problema cristaliza a estrutura da organização ou da tecnologia no lugar da do negócio.
2. **DEVE** classificar cada subdomínio em núcleo, suporte ou genérico usando critérios explícitos (vantagem competitiva, complexidade, volatilidade, existência de solução pronta) e registrar a justificativa. Porque: classificação sem critério vira opinião e não pode ser revisada.
3. **DEVE** classificar em relação ao negócio específico e à estratégia atual, nunca por analogia com outra empresa ou por rótulo do tema. Porque: o mesmo tema é núcleo para uma empresa e genérico para outra.
4. **DEVE** manter o núcleo pequeno: poucos subdomínios, tipicamente um a poucos por domínio. Porque: foco é o objetivo; se tudo é núcleo, nada é.
5. **DEVE** concentrar modelagem profunda, melhores profissionais e maior rigor de qualidade no núcleo, e justificar o investimento nas demais partes pelo quanto sustentam o núcleo. Porque: é onde o retorno esperado é maior.
6. **DEVE** escrever e manter uma declaração de visão do domínio (uma página) e tornar visível no repositório e na documentação o que está dentro e fora do núcleo. Porque: sem isso cada pessoa enxerga um núcleo diferente e o filtro mental consome atenção de projeto.
7. **DEVE** decidir construir, comprar ou terceirizar por tipo de subdomínio: núcleo, construir; genérico, comprar ou adotar; suporte, construir simples ou terceirizar. Porque: o tipo resume vantagem, complexidade e disponibilidade de solução.
8. **DEVE** isolar subdomínios genéricos e de suporte do núcleo por módulo e interface, sem vazar vocabulário ou esquema de terceiros para dentro do modelo do núcleo. Porque: acoplamento ao genérico obscurece o núcleo e dificulta trocar a solução.
9. **DEVE** tratar a classificação como hipótese e reavaliá-la em marcos definidos (revisão de estratégia, entrada de concorrente ou produto equivalente, mudança de modelo de negócio). Porque: o tipo evolui e o investimento deve acompanhá-lo.
10. **DEVERIA** usar um gráfico de domínio núcleo em oficina com negócio e engenharia, e discordâncias entre as estimativas como ponto de pauta. Porque: o ganho está na conversa entre disciplinas, não no desenho.
11. **DEVERIA** complementar com um mapa de capacidades quando o negócio é amplo ou os subdomínios ainda não estão claros. Porque: capacidades são estáveis e dão uma visão completa do que o negócio faz.
12. **DEVERIA** alocar os desenvolvedores mais experientes ao núcleo e evitar usá-los em subdomínios genéricos. Porque: eles aprendem pouco do domínio ali e o núcleo perde capacidade.
13. **DEVERIA** aplicar profundidade proporcional ao tipo também no desenho do código: modelo de domínio rico no núcleo; lógica direta (scripts de transação, registros ativos, adaptadores) em suporte e genérico. Porque: sofisticação em subdomínio simples é custo sem retorno, e simplicidade em núcleo complexo vira dívida.
14. **DEVERIA** usar mecanismos coesos, núcleo segregado e núcleo abstrato quando o núcleo estiver enterrado em código de apoio. Porque: separação estrutural torna a essência visível e protegida.
15. **EVITAR** derivar bounded contexts ou serviços mecanicamente um para um de subdomínios ou de capacidades. Porque: as fronteiras do modelo seguem a linguagem e a autonomia, não só o problema.
16. **EVITAR** construir internamente o que é genérico por preferência técnica ou orgulho de engenharia. Porque: consome o recurso mais escasso sem gerar vantagem.
17. **EVITAR** declarar núcleo um subdomínio apenas por ser grande, antigo, caro, de maior receita ou tecnicamente interessante. Porque: núcleo é diferenciação, não tamanho nem interesse técnico.
18. **EVITAR** terceirizar ou comprar o núcleo. Porque: a vantagem competitiva fica fora do controle da organização e é replicável pelos concorrentes.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Subdomínio dá vantagem competitiva, tem regras complexas e muda com frequência | Classificar como núcleo; construir internamente; modelo de domínio rico; melhores profissionais | Verificar suporte ou genérico |
| Problema comum a muitas organizações e existe produto maduro que serve sem adaptar a regra | Classificar como genérico; comprar ou adotar; isolar atrás de interface | Se não há produto maduro, tratar como suporte |
| Específico da organização, lógica simples, sem diferencial | Classificar como suporte; construir de forma simples ou terceirizar; custo mínimo de manutenção | Se a lógica cresce em complexidade e passa a gerar ganho, reclassificar como núcleo |
| Produto pronto cobre quase tudo em um subdomínio de suporte | Adotar e adaptar; manter pontos de extensão | Construir enxuto |
| Subdomínio de suporte começa a acumular regras e gerar valor | Reclassificar como núcleo; migrar do desenho simples para modelo rico; reservar talento | Manter simples |
| Subdomínio núcleo teve diferencial igualado por produto de mercado | Reclassificar como suporte ou genérico; planejar troca da implementação própria por produto | Manter investimento |
| Genérico construído internamente é o que se vende ou virou fonte de receita | Reavaliar como núcleo, com plano explícito de investimento | Substituir por produto |
| Diferenciação alta e complexidade baixa no gráfico | Questionar se o diferencial é real; checar se o valor está em dado, marca ou processo humano | Aceitar a classificação com justificativa |
| Núcleo misturado com código de apoio no mesmo módulo | Aplicar núcleo segregado; marcar o núcleo no repositório | Manter só a documentação do núcleo |
| Negócio amplo, subdomínios incertos | Começar por mapa de capacidades e mapa de eventos; refinar | Ir direto ao gráfico de domínio núcleo |
| Dúvida entre dois tipos | Registrar as duas hipóteses e o critério que decidiria; tratar como o tipo de maior risco até medir | Escolher o mais barato |
| Só há capacidade para um subdomínio | Priorizar o núcleo (ver [Priorização de escopo](./18-priorizacao-de-escopo.md)) | Distribuir por criticidade operacional |

Cada decisão de construir ou comprar tem custo, risco e acoplamento além do tipo; analisar com [Análise de trade-offs](./04-analise-de-trade-offs.md). Gestão de fornecedores e integração com sistemas de terceiros ficam fora deste tópico: ver [Decisões e documentação](../decisoes-e-documentacao/) e [Integração e legado](../integracao-e-legado/).

> Nota (posição minoritária): o texto original de destilação trata de núcleo e de subdomínios genéricos; o rótulo "suporte" como categoria própria vem de autores posteriores. Há divergência sobre suporte: uma linha o trata como candidato a terceirização por ser simples; outra diz que suporte significativo ainda merece investimento de segunda prioridade e pode partir de solução pronta adaptada. Adote-se construir enxuto ou terceirizar quando a lógica for trivial, e investir mais quando o suporte tocar dados ou regras de que o núcleo depende.

## Checklist

**Ao planejar**

- [ ] Os subdomínios foram identificados no espaço do problema, com especialistas de domínio, antes de definir contextos ou serviços.
- [ ] Cada subdomínio tem tipo (núcleo, suporte, genérico) e justificativa baseada em vantagem, complexidade, volatilidade e solução pronta.
- [ ] O núcleo é pequeno e todos concordam sobre quais subdomínios o compõem; discordâncias entre negócio e engenharia estão registradas.
- [ ] Existe a declaração de visão do domínio (uma página) com a proposta de valor.
- [ ] A estratégia de obtenção por subdomínio está definida (construir, comprar, terceirizar) e registrada com o motivo.
- [ ] Núcleo tem orçamento de modelagem e profissionais mais experientes reservados.
- [ ] Genéricos têm candidato de produto avaliado e interface de isolamento prevista.
- [ ] Há gatilhos de reclassificação (concorrente, produto equivalente, mudança de estratégia) e data ou marco de revisão.
- [ ] O mapa de capacidades foi usado quando o negócio é amplo.
- [ ] A relação entre subdomínios e bounded contexts foi tratada como decisão posterior e explícita.

**Ao revisar**

- [ ] Algum subdomínio classificado como núcleo é apenas grande, caro ou tecnicamente interessante, sem diferenciação demonstrável?
- [ ] Existe construção própria de genérico sem justificativa registrada?
- [ ] O núcleo está identificável no repositório (marcação, módulo, documento)?
- [ ] O modelo do núcleo está livre de vocabulário, esquema ou tipos de produtos de terceiros?
- [ ] Os desenvolvedores mais experientes trabalham no núcleo?
- [ ] Subdomínios de suporte e genéricos receberam apenas o rigor proporcional ao seu tipo?
- [ ] A classificação foi revista desde a última mudança de estratégia ou de mercado?
- [ ] Os contextos e serviços não foram derivados mecanicamente dos subdomínios?
- [ ] A visão do domínio ainda descreve o que a organização realmente faz de diferente?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Quase todos os subdomínios estão marcados como núcleo | Reaplicar os critérios; exigir justificativa de diferenciação para cada um; reduzir a poucos |
| Núcleo definido por tamanho, receita ou tecnologia atraente | Reclassificar por diferenciação e complexidade de negócio |
| Equipe principal ocupada com autenticação, notificações, relatórios padrão ou cadastros | Trocar por produto ou biblioteca, ou delegar a equipe secundária; reservar o núcleo |
| Domínio rico e camadas elaboradas em cadastro simples | Reduzir a lógica direta; economizar o esforço para o núcleo |
| Núcleo implementado por lógica direta de formulário e script, com regras duplicadas | Aplicar modelo rico; separar o núcleo em módulo próprio |
| Código do núcleo enterrado em módulos de apoio e ninguém sabe onde ele está | Núcleo segregado e núcleo destacado; marcar no repositório |
| Esquema do produto genérico espalhado pelo domínio | Camada de isolamento (tradução) na borda; modelo próprio para o núcleo |
| Classificação feita uma vez em oficina e nunca revista | Marcos de revisão e gatilhos de reclassificação |
| Classificação feita só pela engenharia ou só pelo negócio | Incluir os dois lados; usar discordância como pauta |
| Subdomínio, contexto, serviço e equipe tratados como a mesma coisa | Separar problema e solução; decidir contextos depois, com linguagem e autonomia |
| Núcleo comprado ou terceirizado integralmente | Internalizar o diferencial; comprar só o que não diferencia |
| Subdomínio de suporte vira de fato núcleo mas continua com desenho simples e sem talento | Reclassificar e reinvestir; planejar a migração do desenho |
| Diferencial declarado simples de implementar | Verificar se o diferencial é real ou se está em dados, marca ou operação |
| Lista de núcleo copiada de concorrente ou de modelo de referência do setor | Refazer com a estratégia da própria organização |

## Exemplo agnóstico

Registro de subdomínios de um negócio hipotético de entregas por veículos autônomos. Esquema neutro, para versionar junto com a documentação do domínio.

```
visao_do_dominio:
  proposta_de_valor: "entregar em janelas curtas com menor custo por entrega
                      do que a logística tradicional, por roteirização e
                      gestão de frota otimizadas"
  diferencial: [roteirizacao_dinamica, utilizacao_da_frota]
  ignorado_de_proposito: [contas_de_usuario, cobranca, atendimento]

subdominios:
  - nome: roteirizacao_dinamica
    tipo: nucleo
    diferenciacao: alta      # concorrente levaria anos para igualar
    complexidade: alta       # otimizacao com restricoes, dados em tempo real
    volatilidade: alta
    produto_maduro: nao
    obtencao: construir
    modelagem: rica
    talento: [senior_a, senior_b]
    gatilho_de_revisao: "produto de mercado atinge o mesmo custo por entrega"

  - nome: gestao_da_frota
    tipo: nucleo
    diferenciacao: alta
    complexidade: alta
    volatilidade: alta
    produto_maduro: nao
    obtencao: construir
    modelagem: rica
    gatilho_de_revisao: "utilização da frota deixa de reduzir o custo por entrega"

  - nome: faturamento
    tipo: suporte
    diferenciacao: baixa
    complexidade: baixa      # regras de cobranca simples e estaveis
    volatilidade: baixa
    produto_maduro: nao      # os existentes exigiriam adaptar a regra
    obtencao: construir_simples   # ou terceirizar
    modelagem: logica_direta
    gatilho_de_revisao: "precificacao dinamica passa a ser fonte de margem"

  - nome: contas_de_usuario
    tipo: generico
    diferenciacao: baixa
    complexidade: media
    volatilidade: baixa
    produto_maduro: sim      # complexidade ja resolvida pelo mercado
    obtencao: adotar_produto
    isolamento: interface_propria + camada_de_traducao

  - nome: atendimento
    tipo: generico
    diferenciacao: baixa
    complexidade: baixa
    volatilidade: baixa
    produto_maduro: sim
    obtencao: adotar_produto
```

Regra de classificação como pseudocódigo, para uso em oficina ou em verificação automática de consistência do registro:

```
# diferenciacao: alta | baixa     complexidade: alta | media | baixa     produto_maduro: sim | nao
funcao classificar(s):
    se s.diferenciacao == alta e s.complexidade == alta:
        retornar NUCLEO
    se s.diferenciacao == alta:
        retornar INVESTIGAR      # diferencial sem complexidade alta dura pouco
    se s.produto_maduro == sim:
        retornar GENERICO
    retornar SUPORTE             # com complexidade alta: suporte caro, registrar como risco

funcao estrategia(tipo):
    NUCLEO   -> {obtencao: construir, modelagem: rica, talento: melhores}
    SUPORTE  -> {obtencao: construir_simples ou terceirizar, modelagem: direta}
    GENERICO -> {obtencao: comprar ou adotar, modelagem: adaptador isolado}

verificar_registro(registro):
    nucleos = [s em registro.subdominios onde s.tipo == NUCLEO]
    alerta se tamanho(nucleos) > 3                 # núcleo grande demais
    alerta se algum s tem tipo GENERICO e obtencao == construir
    alerta se algum s tem tipo NUCLEO e obtencao != construir
    alerta se algum s nao tem gatilho_de_revisao e tipo != GENERICO
```

Declaração de visão do domínio (modelo de uma página): a quem serve; que valor único traz; que interesses equilibra; o que ficou de fora de propósito; que subdomínios sustentam o valor. Revisar a cada marco estratégico; mudança que altere o núcleo exige consulta ao time.

## Referências

**Livros**

- Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software*, parte IV (Strategic Design) e capítulo 15 (Distillation) — https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf — embasa: padrões de destilação (domínio núcleo, subdomínios genéricos, declaração de visão, núcleo destacado, mecanismos coesos, núcleo segregado, núcleo abstrato). Observação: a página aberta é o resumo oficial de padrões publicado pelo próprio autor, não o texto integral do livro.
- Vlad Khononov, *Learning Domain-Driven Design*, capítulo 1 (Analyzing Business Domains) e capítulo 11 (Evolving Design Decisions) (não aberto: citado por conhecimento consolidado) — embasa: tabela de comparação dos três tipos (vantagem competitiva, complexidade, volatilidade, abordagem de implementação, natureza do problema) e mudança de tipo ao longo do tempo. Confirmado por fontes abertas: Vaadin, Microsoft Learn e dev.to (abaixo).
- Simon Wardley, *Wardley Maps* (livro aberto do autor), capítulo "Exploring the Map" — https://www.wardleymaps.com/book-passages/wardley-on-evolution — embasa: estágios de evolução (gênese, sob medida, produto, commodity), diferenciar nos iniciais e otimizar nos finais, migração para commodity.

**Artigos/papers**

- Eric Evans, *Domain-Driven Design Reference: Definitions and Pattern Summaries* — https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf — embasa: definição textual de cada padrão de destilação, tamanhos sugeridos para visão (cerca de uma página) e núcleo destacado (três a sete páginas), política de alocação de talento.
- Microsoft Learn, *Use domain analysis to model microservices* — https://learn.microsoft.com/en-us/azure/architecture/microservices/model/domain-analysis — embasa: como identificar subdomínios mapeando funções de negócio e dependências, classificação em núcleo, suporte e genérico para priorizar esforço de projeto, exemplo de classificação.

**Blogs**

- Łukasz Reszke, *Subdomains and bounded contexts* — https://dev.to/lukaszreszke/subdomains-and-bounded-contexts-16b1 — embasa: subdomínio no espaço do problema e contexto no da solução; mudança do núcleo ao longo do tempo; genérico interno que pode virar núcleo.
- Vladik Khononov, *Bounded Contexts are NOT Microservices* — https://vladikk.com/2018/01/21/bounded-contexts-vs-microservices/ — embasa: subdomínios também podem ser decompostos mais, logo não se deduz serviços diretamente deles.
- Vaadin, *Domain-Driven Design* (guia) — https://vaadin.com/learn/tutorials/ddd — embasa: a mesma área é núcleo ou genérica conforme o negócio; núcleo recebe prioridade e melhores desenvolvedores; suporte pode partir de solução pronta adaptada; começar com um núcleo e um contexto.

**Sites/guias de referência**

- DDD Crew, *Core Domain Charts* — https://github.com/ddd-crew/core-domain-charts — embasa: eixos de complexidade e diferenciação, pistas de complexidade e de diferenciação, variantes de uso, natureza subjetiva das estimativas.
- DDD Crew, *DDD Starter Modelling Process* — https://github.com/ddd-crew/ddd-starter-modelling-process — embasa: posição da decomposição e da estratégia no processo (entender, descobrir, decompor, estratégia, conectar, organizar, definir contextos, codificar) e uso da classificação para decidir rigor e construir, comprar ou terceirizar.
- Wardley Maps, *Evolution Stages* — https://www.wardleymaps.com/evolution e https://www.wardleymaps.com/glossary/evolution-stages — embasa: características e foco estratégico de cada estágio de evolução, construir ou terceirizar por estágio.
- Wikipedia, *Business capability model* — https://en.wikipedia.org/wiki/Business_capability_model — embasa: mapa de capacidades como modelo hierárquico estável, mapa de calor para priorizar investimento e separar o que manter ou terceirizar.
- Educative, *What is a subdomain* — https://www.educative.io/courses/domain-driven-design/my4wB71NWNE — embasa: exemplo cotidiano dos três tipos (clínica veterinária).
