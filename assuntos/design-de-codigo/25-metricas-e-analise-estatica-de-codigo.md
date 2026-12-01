---
assunto: design-de-codigo
topico: metricas-e-analise-estatica-de-codigo
resumo: Quais métricas de código valem o uso, o que cada uma capta, como cruzá-las com o histórico de mudanças e como automatizar padronização e portões de qualidade sem que a métrica vire meta.
quando_ler: ao escolher métricas, linters e formatadores para um repositório, ao definir limiares ou portão de qualidade, ao priorizar onde refatorar, ou ao interpretar um relatório de análise estática.
relacionados: [design-de-codigo/01-fundamentos-de-design-de-codigo, design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/04-abstracao-duplicacao-e-simplicidade, design-de-codigo/20-modularizacao-em-pacotes, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao, design-de-codigo/24-codigo-legado-e-costuras, design-de-codigo/26-calibragem-do-design-ao-contexto]
---
# Métricas de qualidade de código e análise estática

## Conceitos

**Métrica de código** é uma função que mapeia o código-fonte (ou seu histórico) a um número. Ela é um *indicador*, não a propriedade de interesse. A propriedade de interesse (compreensibilidade, facilidade de mudança, probabilidade de defeito) não é medida diretamente; a métrica é um proxy cuja validade precisa ser demonstrada e é sempre parcial.

**Famílias de métrica**

| Família | Exemplos | Pergunta que responde | Fonte do dado |
|---|---|---|---|
| Tamanho | linhas de código, número de métodos por classe, parâmetros por função | quão grande é a unidade? | código atual |
| Complexidade de fluxo | complexidade ciclomática, complexidade cognitiva, profundidade de aninhamento | quão difícil é testar (ciclomática) ou entender (cognitiva) o fluxo de controle? | código atual |
| Orientação a objetos | métodos ponderados por classe, acoplamento entre objetos, resposta por classe, falta de coesão, profundidade de herança, número de filhos | quão acoplada, coesa e profunda é a classe? | código atual |
| Pacotes | acoplamento aferente e eferente, instabilidade, abstração, distância da sequência principal | quão estável e abstrato é o módulo em relação ao que depende dele? | código atual |
| Duplicação | percentual de linhas ou blocos duplicados | quanto conhecimento está copiado? | código atual |
| Comportamental (processo) | frequência de mudança, *churn* relativo, número de autores, acoplamento de mudança | onde o time realmente trabalha e o que muda junto? | histórico de versionamento |

**Complexidade ciclomática (M)**: número de caminhos linearmente independentes do grafo de controle; M = E − N + 2P, ou, em código estruturado, número de pontos de decisão + 1. Condições compostas contam como decisões múltiplas. É um *limite superior* do número de casos de teste para cobertura de ramos e um *limite inferior* do número de caminhos. Mede **testabilidade** do fluxo, não compreensibilidade. Todo método tem M ≥ 1, então a soma por classe cresce com o tamanho e perde discriminação acima do nível de método.

**Complexidade cognitiva**: métrica desenhada para refletir o esforço de entender o fluxo de controle. Três regras: (1) ignorar estruturas que condensam várias instruções de forma legível (chamada de função nomeada, operador de coalescência de nulos); (2) incrementar em cada quebra do fluxo linear (laços, condicionais, ramos de captura de exceção, desvios para rótulo, recursão, sequências de operadores lógicos de tipos misturados); (3) incrementar a mais quando essas estruturas estão aninhadas (o incremento cresce com o nível). Um `switch` inteiro conta uma vez; uma cadeia de `else if` conta cada elo. Funções triviais (acessores) valem 0, o que torna a soma por classe significativa.

Diferença prática:

| Aspecto | Ciclomática | Cognitiva |
|---|---|---|
| Objetivo | contar caminhos de teste | estimar esforço de leitura |
| Aninhamento | não penaliza | penaliza progressivamente |
| Seleção por valor de caso (`switch`) | +1 por caso | +1 no total |
| Mínimo por função | 1 | 0 |
| Agregação por classe/sistema | correlaciona com tamanho | tem sentido como soma |
| Validação empírica | associada a tamanho; relação com defeitos inconclusiva ao controlar o tamanho | correlação positiva com tempo de compreensão (r ponderado ≈ 0,54 em meta-análise) e com avaliação subjetiva; resultados mistos para correção das respostas |

**Métricas de orientação a objetos (suíte de seis métricas por classe)**

- **Métodos ponderados por classe**: soma da complexidade dos métodos (na prática muitas ferramentas atribuem 1 por método, e a métrica vira contagem de métodos).
- **Profundidade de herança**: nível da classe na hierarquia.
- **Número de filhos**: subclasses imediatas.
- **Acoplamento entre objetos**: número de outras classes a que a classe está acoplada (chamadas, campos, tipos de parâmetro/retorno, exceções).
- **Resposta por classe**: número de métodos que podem executar quando a classe recebe uma mensagem (métodos próprios mais os chamados).
- **Falta de coesão de métodos**: pares de métodos que não compartilham atributos menos pares que compartilham. A definição varia entre ferramentas (há ao menos três variantes); valores não são comparáveis entre ferramentas.

**Instabilidade e abstração de pacotes**: instabilidade I = acoplamento eferente / (aferente + eferente); abstração A = proporção de tipos abstratos no pacote; a "distância da sequência principal" D = |A + I − 1| sinaliza pacotes simultaneamente estáveis e concretos (difíceis de mudar e de estender) ou instáveis e abstratos (abstração sem uso). Detalhe de dependências entre pacotes em [Modularização em pacotes](./20-modularizacao-em-pacotes.md).

**Análise comportamental**: combina a estrutura (complexidade) com o histórico de versionamento. **Ponto quente** (*hotspot*) = código complexo que o time altera com frequência. O raciocínio: o custo de complexidade só é pago onde se trabalha; código complexo e estável (ponto frio) tem custo baixo. A distribuição de mudanças é muito assimétrica: uma fração pequena dos arquivos concentra a maior parte das mudanças, com uma longa cauda raramente tocada, e o mesmo vale no nível de função. **Acoplamento de mudança** (acoplamento lógico/temporal) = módulos que mudam repetidamente nos mesmos commits, mesmo sem dependência estática. Pode indicar dependência física, cópia-e-cola, fronteira de módulo errada ou equipes alterando componentes distintos em conjunto.

**Duplicação**: mede cópia sintática (blocos idênticos ou quase idênticos). Capta só um tipo de duplicação de conhecimento; não detecta lógica equivalente escrita de forma diferente, e nem toda duplicação sintática é duplicação de conhecimento (ver [Abstração, duplicação e simplicidade](./04-abstracao-duplicacao-e-simplicidade.md)).

**Análise estática**: exame automático do código sem executá-lo. Subtipos relevantes aqui:

- **Formatador**: reescreve o código para um estilo único, sem debate; zero decisão humana.
- **Linter**: aponta padrões suspeitos, violações de convenção e armadilhas de linguagem por regras.
- **Analisador de qualidade**: calcula métricas, detecta duplicação e *code smells*, rastreia tendência e aplica portões.
- **Verificador de arquitetura**: regras de dependência entre módulos (ver [Fitness functions](../arquitetura-e-estilos/)).

**Portão de qualidade** (*quality gate*): conjunto de condições sobre métricas que bloqueia a integração quando violadas. O desenho que funciona em base antiga aplica as condições **ao código novo ou alterado** (diferença em relação a uma linha de base), não ao total.

**Lei de Goodhart / lei de Campbell**: quando uma medida vira meta, deixa de ser uma boa medida. A pressão de controle destrói a relação estatística que tornava a métrica informativa.

**Evidência sobre métricas e defeitos (síntese)**

- Tamanho é o confundidor dominante: muitas métricas de complexidade correlacionam com defeitos principalmente porque correlacionam com linhas de código; ao controlar o tamanho, o resultado é inconclusivo para a complexidade ciclomática.
- Em estudo controlado de oito sistemas com requisitos idênticos, cinco das seis métricas de orientação a objetos previram a propensão a falhas da classe; a falta de coesão não foi significativa; o número de filhos teve efeito contrário ao esperado (classes com mais filhos eram mais reutilizadas e tinham menos falhas). Os resultados são de um contexto específico e não se generalizam automaticamente.
- Medidas de processo (histórico de mudança) costumam prever defeitos melhor que medidas do produto. Em estudo industrial de grande escala, o *churn* **absoluto** previu mal a densidade de defeitos, mas medidas de *churn* **relativo** (linhas alteradas ÷ tamanho total, linhas removidas ÷ tamanho total, arquivos alterados ÷ arquivos totais, e razões entre elas) discriminaram binários propensos a defeito com 89% de acurácia.
- Pontos quentes são probabilísticos: acertam onde há mais problemas na maioria dos casos, mas geram falsos positivos e não apontam o defeito exato.
- Poucas das centenas de métricas oferecidas por ferramentas têm validação científica; use as validadas e trate as demais como heurística.

## Regras

1. **DEVE** tratar toda métrica como indicador que dispara uma *pergunta* ("por que isto está alto?"), nunca como veredito nem como objetivo. Porque: a medida é um proxy parcial; tratá-la como alvo dispara a lei de Goodhart.
2. **DEVE** declarar, para cada métrica adotada, a decisão que ela informa (onde refatorar, o que bloquear, quando dividir). Métrica sem decisão associada é ruído e deve ser removida. Porque: coletar sem agir gera painéis que ninguém lê e incentiva a manipulação sem benefício.
3. **DEVE** usar complexidade cognitiva (ou aninhamento + tamanho) para julgar **legibilidade** e complexidade ciclomática para estimar **esforço de teste**; não substituir uma pela outra. Porque: medem propriedades diferentes e divergem em estruturas de seleção múltipla e de aninhamento.
4. **DEVE** medir complexidade por **função/método** e acompanhar o **máximo e o percentil alto**, não a média nem a soma por sistema. Porque: a média esconde o problema concentrado em poucas funções e a soma só reflete tamanho.
5. **DEVE** aplicar portões de qualidade ao **código novo ou alterado** quando a base for antiga, e deixar o legado existente fora do bloqueio, com tendência acompanhada separadamente. Porque: exigir o total trava o time, gera supressão em massa e desvia esforço do que está mudando.
6. **DEVE** automatizar formatação por formatador com configuração única versionada no repositório e verificação na integração, e proibir discussão de estilo em revisão. Porque: estilo é decisão sem valor de debate; automatizar libera a revisão para design e lógica.
7. **DEVE** exigir justificativa escrita e escopo mínimo em toda supressão de regra (na linha ou no bloco, com motivo e, se transitória, prazo ou referência de remoção), e contar supressões como métrica visível. Porque: supressão sem rastro é o caminho mais barato para burlar o portão.
8. **DEVE** versionar a configuração das ferramentas (regras, limiares, exclusões) junto ao código e revisá-la como código. Porque: regra que muda fora de revisão torna o portão não reprodutível.
9. **DEVE** excluir de métricas e portões código gerado, dados de teste volumosos e dependências de terceiros copiadas. Porque: distorcem tamanho, duplicação e densidade.
10. **DEVERIA** combinar métrica estrutural com histórico de mudança (frequência, *churn* relativo, acoplamento de mudança) para priorizar refatoração: ordenar por complexidade × frequência de mudança em janela recente. Porque: o custo da complexidade é proporcional ao quanto se trabalha no código.
11. **DEVERIA** preferir métricas **relativas** (por tamanho, por janela de tempo) a absolutas ao usar histórico. Porque: o *churn* absoluto previu mal defeitos; o relativo previu bem.
12. **DEVERIA** definir limiares a partir da distribuição da própria base (percentis, ex.: o pior 5% das funções) mais um teto absoluto de referência, e revisá-los periodicamente. Porque: limiares universais são convenção, não lei; a distribuição local mostra o que é anômalo ali.
13. **DEVERIA** adotar tetos de referência simples e conhecidos como ponto de partida: complexidade ciclomática por função em torno de 10 (limite clássico), com exceções justificadas até cerca de 15; complexidade cognitiva por função em torno de 15 (convenção de ferramenta, sem base normativa). Porque: dão um ponto de partida defensável; o ajuste vem dos dados locais.
14. **DEVERIA** usar o portão com condições poucas e estáveis sobre código novo: sem novos problemas de gravidade alta, duplicação do código novo abaixo de um teto baixo, sem violação de regra de dependência, sem regressão de cobertura definida em [testes e qualidade](../testes-e-qualidade/). Porque: muitas condições geram fadiga e cada condição extra convida à supressão.
15. **DEVERIA** tratar acoplamento de mudança como pista a investigar (causa: cópia, fronteira errada, dependência oculta), com limiar mínimo de coocorrência e de número de revisões e janela temporal ajustada ao tamanho da organização. Porque: o dado é ambíguo e sensível à janela; sem ajuste produz falsos positivos.
16. **DEVERIA** confirmar o **tipo de variante** de cada métrica (qual definição de falta de coesão, como o método é ponderado, o que conta como acoplamento) antes de comparar valores entre ferramentas ou projetos. Porque: a mesma sigla designa cálculos diferentes.
17. **DEVERIA** acompanhar **tendência** das métricas por módulo (série temporal), e não apenas o valor pontual. Porque: a deterioração gradual é o sinal mais útil e o menos visível numa foto.
18. **DEVERIA** rodar regras personalizadas apenas para invariantes de design específicas do projeto e recorrentes (ex.: "camada de domínio não importa infraestrutura", "proibido acesso direto à tabela fora do repositório"), cada uma com mensagem que explica o porquê e a correção. Porque: regras genéricas não cobrem convenções do projeto; mensagem sem explicação vira ruído.
19. **EVITAR** vincular métrica a avaliação de desempenho individual, bonificação ou comparação entre pessoas e times. Porque: é o gatilho direto da manipulação e as métricas de código não medem produtividade nem valor entregue.
20. **EVITAR** meta global do tipo "reduzir a complexidade média em X%" ou "cobrir todo o legado". Porque: incentiva trocar a métrica em vez de melhorar o design (extrair funções artificiais, dividir arquivos sem coesão).
21. **EVITAR** interpretar a falta de coesão ou a profundidade de herança isoladas como defeito. Porque: a evidência é fraca ou contraditória para essas métricas; use-as como pista junto de acoplamento e tamanho.
22. **EVITAR** usar duplicação sintática como único critério para abstrair. Porque: remover duplicação acidental cria acoplamento entre conceitos que mudam por razões distintas.
23. **EVITAR** relatórios com dezenas de métricas sem prioridade. Porque: diluem atenção; escolha poucas ligadas a decisões.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Precisa saber quantos testes uma função exige | Use complexidade ciclomática | — |
| Precisa saber se a função é difícil de ler | Use complexidade cognitiva e profundidade de aninhamento | Se só houver ciclomática, olhe também aninhamento e tamanho |
| Função com seleção por valor (`switch`) alta em ciclomática e baixa em cognitiva | Aceite se os casos são simples e não há aninhamento | Se cada caso tem lógica longa, extraia funções por caso |
| Função com cognitiva alta por aninhamento | Use cláusulas de guarda, retorno antecipado e extração de funções nomeadas ([Legibilidade](./03-legibilidade-nomes-e-funcoes.md), [Refatoração](./23-refatoracao/INDICE.md)) | — |
| Classe com acoplamento e resposta altos, falta de coesão alta e muitos acessos a dados de outras classes | Trate como suspeita de classe-deus e avalie divisão por responsabilidade ([Coesão e acoplamento](./02-coesao-e-acoplamento.md), [Code smells](./22-code-smells.md)) | Se só uma métrica está alta, investigue antes de agir |
| Precisa decidir onde refatorar primeiro | Ordene por complexidade × frequência de mudança na janela recente | Sem histórico utilizável: use apenas complexidade e tamanho e marque como menos confiável |
| Arquivos mudam juntos sem dependência estática | Investigue: cópia-e-cola, fronteira errada, contrato implícito; extraia o conceito comum ou una os módulos ([Modularização](./20-modularizacao-em-pacotes.md)) | Se a coocorrência é esperada (código e seu teste), exclua do relatório |
| Pacote instável e muito usado, ou estável e concreto demais | Reveja direção das dependências e introduza abstração na fronteira | Se o pacote é folha ou raramente muda, deixe |
| Base antiga com muitos achados | Portão só no código novo/alterado; linha de base congelada; tendência do total acompanhada à parte | Base nova: portão sobre o total desde o início |
| Regra de linter com muitos falsos positivos | Ajuste ou desligue a regra por decisão registrada | Não deixe a regra ligada e ignorada |
| Convenção de estilo em discussão | Adote formatador padrão, configuração única, sem opções por pessoa | — |
| Invariante de design do projeto violada com frequência | Regra personalizada com mensagem didática | Se ocorre raramente, registre na revisão ou em decisão arquitetural |
| Achado de segurança | Fora deste tópico ([segurança por design](../seguranca-por-design/)) | — |
| Dívida técnica a quantificar e priorizar | Fora deste tópico ([decisões e documentação](../decisoes-e-documentacao/)) | — |
| Métrica sob pressão de meta | Troque por tendência qualitativa e revisão por pares, e reduza o uso a diagnóstico | Rotacione ou combine métricas com contramedidas (complexidade e tamanho, duplicação e acoplamento) |

> Nota (posição minoritária): parte da literatura sustenta que métricas sintéticas de código têm sucesso limitado e que só o histórico de mudanças dá contexto confiável; outra parte (e as ferramentas de mercado) defende que métricas estáticas por função são suficientes como guarda de qualidade. A posição adotada: as duas se complementam; use a estática como guarda barata e contínua e o histórico para priorizar. Outra divergência: a complexidade cognitiva tem validação empírica favorável, mas incompleta; não a trate como medida definitiva de compreensibilidade. Há também discordância sobre o teto ciclomático (10 clássico versus 15 com justificativa); adote 10 como padrão e 15 como exceção documentada.

## Checklist

**Ao planejar**

- [ ] Para cada métrica proposta, está escrito qual decisão ela informa e quem age sobre ela.
- [ ] Há uma métrica de complexidade de fluxo por função (cognitiva preferida) e uma de tamanho; não mais que umas poucas outras.
- [ ] Formatador com configuração única versionada e verificação na integração.
- [ ] Linter com conjunto mínimo de regras de bugs e armadilhas ligadas como bloqueantes; regras de estilo cobertas pelo formatador.
- [ ] Portão definido sobre código novo/alterado, com linha de base para o legado.
- [ ] Limiares derivados da distribuição local mais teto de referência; data de revisão marcada.
- [ ] Política de supressão: justificativa obrigatória, escopo mínimo, contagem visível.
- [ ] Exclusões declaradas (código gerado, terceiros, dados).
- [ ] Análise comportamental prevista: janela de tempo, limiar mínimo de revisões, exclusão de commits de formatação em massa e de renomeações.
- [ ] Decidido explicitamente que métricas não entram em avaliação individual.

**Ao revisar**

- [ ] O achado alto foi investigado por causa (essencial ou acidental), não corrigido só para baixar o número.
- [ ] A correção reduziu complexidade sem criar fragmentação artificial (funções sem coesão, parâmetros de passagem em cadeia).
- [ ] Nenhuma supressão nova sem justificativa; supressões antigas ainda se aplicam.
- [ ] Nenhuma regra desligada ou limiar elevado no mesmo PR que introduz o código que violaria.
- [ ] Hotspots recorrentes têm plano (refatorar, dividir, testar) ou decisão registrada de aceitar.
- [ ] Revisão humana focou design, nomes, contratos e lógica de negócio, e não estilo ou o que a ferramenta já cobre.
- [ ] Mudanças de configuração das ferramentas foram revisadas como código.
- [ ] Tendência por módulo foi olhada, não só o valor atual.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Meta de média de complexidade ou de "nota" do analisador vinculada a bônus ou avaliação | Remover o vínculo; usar como diagnóstico e tendência |
| Funções divididas em pedaços sem sentido (`parte1`, `parte2`) só para cair abaixo do teto | Dividir por intenção nomeada; se o fluxo é essencial, aceitar exceção documentada |
| Aumento de supressões e de exclusões de diretório após introduzir o portão | Tornar supressão rara e visível; revisar exclusões; avaliar se o limiar é realista |
| Portão aplicado ao total em base antiga e time ignorando o vermelho | Aplicar ao código novo/alterado com linha de base |
| Média de complexidade "boa" com poucas funções gigantes | Acompanhar máximo e percentis |
| Painel com dezenas de métricas que ninguém consulta | Reduzir às que informam decisões; remover o resto |
| Comparação de valores de falta de coesão entre ferramentas ou projetos | Padronizar a variante e comparar só dentro do mesmo cálculo |
| Linter configurado para ser executado só na máquina de cada pessoa | Verificar também na integração com a mesma configuração |
| Debate de estilo recorrente em revisão | Formatador padrão; regra de revisão: não comentar o que a ferramenta formata |
| Regras desligadas em massa "para o portão passar" | Reverter, ajustar a regra com falso positivo, tratar os achados reais por prioridade |
| Hotspot tratado como defeito certo | Confirmar por leitura, testes e causa; hotspot é probabilidade |
| Análise de histórico com janela de anos e commits de formatação em massa | Janela recente, excluir commits mecânicos, normalizar por tamanho |
| Código gerado ou copiado de terceiros distorcendo duplicação e tamanho | Excluir do cálculo |
| Interpretar cobertura de ramos completa como ausência de bugs por ter ciclomática baixa | Lembrar que M é limite do número de testes, não garantia; ver [testes e qualidade](../testes-e-qualidade/) |
| Redução de duplicação abstraindo trechos que só parecem iguais | Esperar a regra ser entendida (regra dos três) e abstrair o conceito, não o texto |
| Regra personalizada sem mensagem ou com mensagem vaga | Escrever o porquê, a alternativa correta e um exemplo |

## Exemplo agnóstico

Priorização de ponto quente e portão sobre código novo, em pseudocódigo.

```
# 1) Pontos quentes: complexidade x frequência de mudança em janela recente
janela = últimos 6 meses
para cada arquivo f no repositório (exceto gerados e de terceiros):
    revisões[f]   = número de commits que tocam f na janela (ignorar commits mecânicos)
    churn_rel[f]  = (linhas adicionadas + alteradas + removidas em f na janela) / tamanho_atual[f]
    complexidade[f] = máximo da complexidade cognitiva entre as funções de f
    pontuação[f]  = percentil(revisões[f]) * percentil(complexidade[f])

lista = ordenar(arquivos, por pontuação, decrescente)[:20]
# Saída é uma lista de PERGUNTAS ("por que este arquivo é complexo e muda tanto?"),
# não de defeitos. Cada item exige um desfecho: refatorar, dividir, testar ou aceitar.

# 2) Acoplamento de mudança
para cada par (a, b) com revisões[a] >= 20 e revisões[b] >= 20:
    juntos = commits que tocam a e b
    grau   = juntos / média(revisões[a], revisões[b])
    se grau >= 0.30 e não existe dependência estática entre a e b:
        sinalizar para investigação (cópia? fronteira errada? contrato implícito?)

# 3) Portão sobre código novo ou alterado (comparação com a linha de base)
função avaliar_portão(diff, linha_de_base):
    novas = achados(diff) - linha_de_base.achados
    falhas = []
    se há achado novo de gravidade alta em novas:        falhas += "bug ou armadilha novo"
    se há função nova/alterada com cognitiva > 15:        falhas += "complexidade acima do teto"
    se duplicação das linhas novas > 3%:                  falhas += "duplicação no código novo"
    se há violação nova de regra de dependência:          falhas += "dependência proibida"
    se supressões_novas sem justificativa:                falhas += "supressão sem motivo"
    retornar falhas        # vazio = aprovado; legado fora do bloqueio

# 4) Tendência (não bloqueia): registrar por módulo, a cada integração
registrar(módulo, data, complexidade_máx, duplicação, acoplamento_eferente, supressões)
```

Esquema mínimo de política de supressão (neutro):

```
supressão = { regra, local, motivo (obrigatório), responsável, remover_até (opcional) }
# Contagem de supressões por módulo é exibida no relatório de tendência.
```

## Referências

**Livros**

- Michele Lanza, Radu Marinescu, *Object-Oriented Metrics in Practice*, caps. de estratégias de detecção (métricas combinadas com limiares derivados de sistemas de referência) (não aberto: citado por conhecimento consolidado). A estrutura de "estratégia de detecção" por conjunção de métricas (acessos a dados alheios, complexidade ponderada, coesão) foi confirmada por resultado de busca e por material de curso, mas os valores numéricos dos limiares não foram verificados e por isso não constam do texto — embasa: combinar métricas em vez de limiar isolado; limiares estatísticos de sistemas de referência.
- Adam Tornhill, *Your Code as a Crime Scene*, caps. sobre pontos quentes, complexidade, acoplamento temporal (não aberto o texto integral: citado por conhecimento consolidado; a página do capítulo na editora retornou 403) — confirmado pelo artigo do próprio autor e pela cobertura da palestra abaixo — embasa: definição de ponto quente, acoplamento de mudança, priorização por frequência × complexidade.
- Norman Fenton, James Bieman, *Software Metrics: A Rigorous and Practical Approach* (não aberto: citado por conhecimento consolidado, cap. sobre validação de métricas) — embasa: métrica como indicador que exige validação (consistente com as fontes abertas sobre validação empírica).

**Artigos/papers**

- G. Ann Campbell, *Cognitive Complexity: A New Way of Measuring Understandability* (v1.7, 2023) — https://www.sonarsource.com/docs/CognitiveComplexity.pdf — embasa: três regras, tipos de incremento, tratamento de `switch`, operadores lógicos, recursão, aninhamento, limitações da ciclomática, ausência de sentido da soma de ciclomática por classe.
- Marvin Muñoz Barón, Marvin Wyrich, Stefan Wagner, *An Empirical Validation of Cognitive Complexity as a Measure of Source Code Understandability* (ESEM 2020) — https://arxiv.org/pdf/2007.12520 — embasa: meta-análise de 10 estudos, 427 trechos, ~24.000 avaliações; correlação positiva com tempo de compreensão (r ponderado ≈ 0,54) e avaliação subjetiva; resultados mistos para correção; poucas métricas de ferramentas são validadas.
- Nachiappan Nagappan, Thomas Ball, *Use of Relative Code Churn Measures to Predict System Defect Density* (ICSE 2005) — https://www.st.cs.uni-saarland.de/edu/recommendation-systems/papers/ICSE05Churn.pdf — embasa: churn absoluto prevê mal, churn relativo prevê bem; 89,0% de acurácia na discriminação de binários propensos a defeito; medidas de processo vs produto.
- Victor Basili, Lionel Briand, Walcélio Melo, *A Validation of Object-Oriented Design Metrics as Quality Indicators* (relatório técnico, Univ. de Maryland, 1995) — https://www.cs.umd.edu/~basili/publications/technical/T102.pdf — embasa: cinco das seis métricas da suíte de orientação a objetos previram propensão a falhas; falta de coesão não significativa; número de filhos com efeito contrário ao esperado; melhores que métricas tradicionais no conjunto estudado.
- Thomas J. McCabe, *A Complexity Measure* (1976) (não aberto: citado por conhecimento consolidado) — confirmado pelo resumo aberto abaixo — embasa: definição da ciclomática e teto 10.
- Shyam Chidamber, Chris Kemerer, *A Metrics Suite for Object Oriented Design* (1994) (não aberto: página da editora retornou 403) — definições confirmadas pela documentação aberta da ferramenta abaixo e pelo relatório de Basili et al. — embasa: definições das seis métricas.

**Blogs**

- Adam Tornhill, *Code as a Crime Scene* (ACCU Overload nº 117, 2013) — https://accu.org/journals/overload/21/117/tornhill_1835 — embasa: frequência de mudança, complexidade, acoplamento de mudança (limiar de 30%, janela de dois a três meses), priorização por atividade, limites (juízo humano, janela, ajuste de limiares).
- Cobertura da palestra de Adam Tornhill (QCon Londres 2017), InfoQ — https://www.infoq.com/news/2017/04/tornhill-prioritise-tech-debt — embasa: concentração de mudança em pequena parte do código, tendência de complexidade, acoplamento temporal em serviços como sinal de fronteira errada, limite das métricas estáticas.
- Martin Fowler, *CannotMeasureProductivity* — https://martinfowler.com/bliki/CannotMeasureProductivity.html — embasa: medidas falsas pioram a gestão; linhas de código e pontos de função como medidas de produção enganosas; incentivo ao copiar-e-colar.
- SonarSource, *Cognitive Complexity, because testability != understandability* — https://www.sonarsource.com/blog/cognitive-complexity-because-testability-understandability/ — embasa: ciclomática para esforço de teste, cognitiva para compreensão; exemplo de `switch` (4 vs 1) e de laços aninhados (4 vs 7).

**Sites/guias de referência**

- Wikipedia, *Cyclomatic complexity* — https://en.wikipedia.org/wiki/Cyclomatic_complexity — embasa: fórmula, teto 10 (McCabe) e 15 (NIST com justificativa), relação com casos de teste, correlação com tamanho, evidência inconclusiva sobre defeitos ao controlar o tamanho.
- Wikipedia, *Goodhart's law* — https://en.wikipedia.org/wiki/Goodhart%27s_law — embasa: formulações de Goodhart, Strathern e Campbell; exemplos de manipulação sob meta.
- Diomidis Spinellis, documentação de métricas da ferramenta de métricas CK — https://www.spinellis.gr/sw/ckjm/doc/metric.html — embasa: definições de WMC, DIT, NOC, CBO, RFC, LCOM, Ca, Ce, NPM e a observação de que WMC vira contagem de métodos quando cada método pesa 1.
