---
assunto: "design-de-codigo"
topico: "codigo-legado-e-costuras"
resumo: "Como alterar com segurança código sem testes e difícil de entender, no nível de classe e módulo: costuras e pontos de habilitação, quebra de dependências, testes de caracterização, métodos e classes broto e de embrulho, exploração por refatoração descartável, método Mikado e priorização por pontos quentes."
quando_ler: "ao receber a tarefa de alterar código sem testes, ao precisar testar uma classe que cria suas dependências por dentro, ao acrescentar comportamento a uma rotina grande e arriscada, ao ter de entender rapidamente um trecho desconhecido ou ao decidir em que partes de uma base antiga investir primeiro."
relacionados: [design-de-codigo/02-coesao-e-acoplamento, design-de-codigo/03-legibilidade-nomes-e-funcoes, design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/06-principios-solid, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/09-injecao-de-dependencia, design-de-codigo/10-padroes-de-projeto-gof, design-de-codigo/22-code-smells, design-de-codigo/23-refatoracao, design-de-codigo/25-metricas-e-analise-estatica-de-codigo, design-de-codigo/26-calibragem-do-design-ao-contexto, testes-e-qualidade, integracao-e-legado, sociotecnico]
---
# Trabalho com código legado: costuras e quebra de dependências

Escopo: técnicas de design para alterar código existente, sem testes, no nível de classe e módulo. Migração entre sistemas, camada anticorrupção e estrangulamento estão em [../integracao-e-legado/](../integracao-e-legado/). Decomposição de monolito está em [../arquitetura-e-estilos/](../arquitetura-e-estilos/). Estratégia de testes e dublês está em [../testes-e-qualidade/](../testes-e-qualidade/). O catálogo geral de refatorações está em [23-refatoracao.md](./23-refatoracao/INDICE.md). Priorização de débito como assunto próprio está em [../sociotecnico/](../sociotecnico/).

## Conceitos

**Código legado.** Três definições coexistem, e as três são úteis.

- Definição original: código sem testes. É operacional: sem testes você não sabe se a mudança preservou o comportamento.
- Definição por medo: código valioso que se tem receio de alterar.
- Definição por compreensão: código que precisa mudar e que quem vai mudá-lo não entende. Teste ruim não resolve isso: teste frágil e acoplado à implementação pode tornar o código mais difícil de alterar do que se não houvesse teste.

Consequência: o foco do trabalho é **reduzir o risco de uma mudança específica**, não limpar a base inteira.

**O dilema do legado.** Para mudar código com segurança é preciso testes; para colocar testes é preciso mudar o código (porque ele cria suas dependências por dentro, fala com infraestrutura, mistura lógica e interface). A saída é uma sequência de edições **mínimas, mecânicas e conservadoras** que tornam o código testável sem alterar seu comportamento, feitas antes de qualquer mudança de comportamento.

**Costura.** Lugar onde se altera o comportamento do programa sem editar o código naquele lugar. Toda costura tem um **ponto de habilitação**: o lugar onde se decide qual comportamento vai valer. Uma costura sem ponto de habilitação alcançável pelo teste é inútil.

Tipos, do mais ao menos desejável:

- **Costura de objeto.** Uma chamada polimórfica pode ser desviada para outra implementação (subtipo de teste, implementação alternativa de uma interface). O ponto de habilitação é onde o objeto é criado ou recebido (construtor, parâmetro, atributo substituível). É a mais limpa e a mais comum em linguagens orientadas a objetos. Chamar um método sobre um objeto criado na mesma função **não** é costura: nada ali pode ser trocado.
- **Costura de ligação.** A implementação é trocada na ligação ou no carregamento (caminho de bibliotecas, configuração de build, substituição de módulo carregado). O ponto de habilitação é a configuração de build ou de carga. Risco: a diferença fica enterrada em scripts; torne-a explícita.
- **Costura de pré-processamento.** Macros e compilação condicional reescrevem o código antes de compilar. É a mais bruta: use por último, em linguagens que não oferecem outra opção.
- Em linguagens dinâmicas e funcionais, as costuras equivalentes são: função recebida por parâmetro, módulo cujo ponto de exportação é substituível, atributo de instância ou de classe reatribuível, fábrica injetada. O mecanismo certo depende da linguagem, do arcabouço e do estilo do sistema legado, e pode diferir do que se escolheria num sistema novo.

**Por que quebrar dependências: sensoriamento e separação.**

- **Separação:** executar o trecho em um ambiente de teste sem seus colaboradores reais (banco, rede, relógio, interface, hardware).
- **Sensoriamento:** observar valores ou efeitos que o trecho produz e que o teste não consegue ler de fora (chamadas feitas a um colaborador, estado privado, saída gravada).

Quase toda técnica de quebra de dependência serve a um dos dois objetivos.

**Algoritmo de mudança em código legado** (cinco passos; os dois primeiros são os mais difíceis):

1. Identificar os pontos de mudança.
2. Encontrar os pontos de teste (onde os efeitos da mudança podem ser observados).
3. Quebrar dependências.
4. Escrever testes (de caracterização, quando o comportamento atual não está especificado).
5. Fazer a mudança e refatorar sob a proteção dos testes.

Escrever o código novo é o penúltimo passo. A maior parte do esforço está em entender e em escolher onde mexer para minimizar risco e custo de teste. O passo de refatorar é o mais fácil de pular e não deve ser pulado.

**Pontos de teste e análise de efeitos.**

- **Esboço de efeitos:** desenhe bolhas para o que pode mudar e setas para o que influencia o quê. Parta do código que vai mudar e avance para o que o consome. Efeitos propagam-se por valores de retorno, argumentos mutáveis e dados globais ou estáticos, e incluem superclasses e subclasses. Esboço que cresce demais é sinal de código ruim, não de ferramenta ruim.
- **Ponto de estrangulamento:** lugar estreito por onde os efeitos de muitas mudanças passam. Um teste ali cobre vários métodos, é o melhor investimento e frequentemente aparece depois de extrair código duplicado para uma função comum.
- **Ponto de interceptação:** qualquer lugar onde um teste pode detectar o efeito de uma mudança; o estrangulamento é o melhor deles.
- Testar só os métodos editados não basta: teste onde o efeito aparece.

**Testes de caracterização.** Registram o que o código **faz agora**, não o que deveria fazer. Servem de rede de segurança para refatorar. São o mesmo conceito que testes de aprovação, de instantâneo e de mestre dourado (a saída existente é capturada e comparada em execuções futuras). A diferença de ênfase: "aprovação" lembra que um humano aprova o comportamento e que ele pode ser mudado deliberadamente.
Procedimento clássico: coloque o trecho em um ambiente de teste, afirme algo que você sabe estar errado, leia a falha para descobrir o valor real, fixe o valor observado. Para saídas complexas, capture a saída inteira numa representação textual legível (um "impressor" que remove dados voláteis como datas e identificadores gerados) e compare com a versão aprovada.
O teste de caracterização não julga: se o comportamento atual parece um defeito, fixe-o com comentário e registro, e corrija em mudança separada, porque consumidores podem depender dele.

**Broto e embrulho.** Técnicas para acrescentar comportamento quando o trecho hospedeiro não pode ser colocado sob teste agora.

- **Método broto:** escreva a lógica nova em um método novo, testado de forma isolada (de preferência por teste primeiro), e chame-o de uma única linha no código antigo.
- **Classe broto:** o mesmo, em uma classe nova. Use quando a classe hospedeira não pode ser instanciada em teste. Favorece composição.
- **Método de embrulho:** renomeie o método existente, crie um novo método com o nome e a assinatura originais, que chama o renomeado e acrescenta o comportamento novo antes ou depois. O método renomeado vira uma costura.
- **Classe de embrulho:** classe nova que recebe o objeto original, delega a maior parte das chamadas e acrescenta comportamento (decorador, ver [10-padroes-de-projeto-gof](./10-padroes-de-projeto-gof/)).
- Quando usar: broto quando a lógica nova é um algoritmo claro e autocontido; embrulho de método quando o comportamento novo envolve o antigo e tem tanta importância quanto ele (registro, notificação, medição); embrulho de classe quando o novo trabalho é independente, a classe é grande ou muito usada.
- Custo: o hospedeiro continua sem teste, e os nomes do embrulho podem ficar ruins. Trate cada broto como dívida e cubra o hospedeiro na próxima vez em que ele mudar.

**Exploração para entender.**

- **Refatoração de rascunho (exploratória):** em janela de tempo curta, renomeie, extraia e simplifique à vontade, ignorando se continua correto, e **descarte tudo** ao final. O produto é o entendimento, não o código. Depois recomece com testes.
- **Esboço de características:** setas dos métodos para os atributos que usam; agrupamentos indicam responsabilidades escondidas, e clusters de métodos privados indicam uma classe que quer nascer.
- **Lentes e projeções:** descrever o trecho em N responsabilidades (5, depois 3), ou em outra forma (diagrama de estados, outro paradigma), expõe estrutura. Ferramentas generativas podem produzir essas visões, mas a resposta é hipótese a verificar, não fato.
- Entrar por uma borda (ponto de entrada, saída, fronteira com infraestrutura) e subir é mais produtivo que ler do início ao fim.

**Método Mikado.** Processo para mudanças maiores que cabem mal em um passo, mantendo o código sempre integrável:

1. Escreva o objetivo.
2. Tente a mudança ingenuamente, com limite de tempo curto.
3. Se quebrou: **reverta tudo**, anote o que faltava como subobjetivo ligado ao objetivo e repita no subobjetivo.
4. Se funcionou: confirme a alteração, marque o objetivo e passe às folhas do grafo.
5. Com todas as folhas feitas, a mudança original fica fácil.
Reverter é o que dá segurança; o grafo é a memória do que descobriu. Cada folha concluída é uma confirmação pequena que pode ir à produção.

**Pontos quentes (priorização).** Ponto quente é código que é ao mesmo tempo complexo e alterado com frequência. Complexidade vem de medidas estruturais comuns; frequência de mudança vem do histórico de versões. A cauda de mudança é longa: poucos arquivos concentram a maior parte das alterações, e é neles que o juro do débito é maior, porque o juro depende do tempo gasto no código. O mesmo histórico revela acoplamento temporal (arquivos que mudam juntos) e concentração de conhecimento. É heurística de priorização, não prova de causa: confirme com leitura do código e com o time.

## Regras

1. **DEVE** limitar o escopo da preparação: identifique primeiro o ponto de mudança e só prepare para teste o que cerca esse ponto. Porque: legado de verdade é grande demais para ser coberto de uma vez, e o objetivo é reduzir risco da mudança de hoje.
2. **DEVE** separar commits ou etapas de preparação para teste (quebra de dependência), de caracterização, de mudança de comportamento e de refatoração, cada uma verificada. Porque: misturar impede saber qual edição quebrou o quê.
3. **DEVE** escolher a quebra de dependência **menos invasiva** que destrava o teste, preservando assinaturas públicas e usando o compilador ou o verificador de tipos para achar os pontos de chamada afetados. Porque: sem testes, a segurança vem de edições pequenas, mecânicas e verificáveis.
4. **DEVE** manter o comportamento de produção idêntico em toda quebra de dependência (a implementação real continua sendo o padrão). Porque: a quebra é feita antes de haver rede de segurança.
5. **DEVE** usar, quando disponível, refatorações automatizadas da ferramenta de edição para as primeiras edições sem teste. Porque: transformações mecânicas e comprovadas dispensam teste prévio mais que edição manual.
6. **DEVE** escrever testes de caracterização para o comportamento que a mudança pode afetar, antes de mudar, e tratar o resultado atual como a especificação provisória. Porque: sem especificação, a única referência é o que o sistema faz hoje.
7. **DEVE** afirmar o desconhecido de propósito (valor errado conhecido) e ler a falha para descobrir o comportamento real, em vez de adivinhar o valor esperado. Porque: o teste de caracterização documenta fato, não opinião.
8. **DEVE** verificar que o teste de caracterização consegue falhar (introduza um defeito deliberado ou use cobertura para achar lacunas). Porque: teste que nunca falha dá falsa segurança.
9. **DEVE** normalizar dados voláteis (datas, identificadores gerados, ordem de coleções) antes de comparar saídas capturadas. Porque: ruído fixado produz testes instáveis que o time passa a ignorar.
10. **DEVE** registrar como defeito, sem corrigir no mesmo passo, o comportamento estranho descoberto durante a caracterização, fixando-o com comentário e registro. Porque: consumidores podem depender dele, e corrigir é decisão separada.
11. **DEVERIA** preferir costura de objeto (parâmetro de construtor, parâmetro de método, fábrica sobrescrevível) a costura de ligação, e esta a de pré-processamento. Porque: costura de objeto é explícita, local e visível no código; as outras ficam escondidas na configuração de build.
12. **DEVERIA** parametrizar o construtor ou o método com a dependência, mantendo a criação padrão de produção, quando o ponto de habilitação puder ser o chamador. Porque: é a técnica de uso mais amplo e a que menos altera quem já usa a classe.
13. **DEVERIA** usar "extrair e sobrescrever" (mover a criação ou a chamada problemática para um método sobrescrevível e substituí-lo em um subtipo de teste) quando alterar a assinatura é caro ou arriscado. Porque: não muda nenhum chamador, ao custo de herança só para teste.
14. **DEVERIA** envolver referências globais e estáticas em um ponto único (método de instância que delega, ou objeto que concentra o acesso) com substituição controlada para teste. Porque: estado global é a causa mais comum de ausência de costura.
15. **DEVERIA** quebrar um método monstruoso em um objeto-método (locais viram atributos) quando ele tem muitas variáveis locais e nenhuma extração simples é segura. Porque: o objeto passa a ter costuras e permite extrações seguras depois.
16. **DEVERIA** adaptar parâmetros difíceis de simular (tipos de arcabouço, conexões, soquetes) por uma interface estreita que você controla. Porque: a interface fina é fácil de substituir e isola o código do arcabouço.
17. **DEVERIA** não espalhar chamadas diretas a bibliotecas e serviços de terceiros pelo código; concentre-as atrás de uma abstração própria, com uma implementação real e uma de teste. Porque: cada chamada direta é costura perdida e cada atualização atinge todos os pontos.
18. **DEVERIA** usar broto ou embrulho quando o hospedeiro não puder ser colocado sob teste no custo da tarefa, e cobrir o hospedeiro na próxima mudança. Porque: garante que o código novo nasça testado sem bloquear a entrega.
19. **DEVERIA** preferir nome claro para o código novo do embrulho e do broto, nomeando pelo que faz e não pelo "antigo/novo". Porque: o ponto fraco do embrulho é gerar nomes ruins.
20. **DEVERIA** usar refatoração de rascunho com janela de tempo curta e descarte obrigatório antes de planejar uma mudança em trecho grande desconhecido. Porque: transforma incerteza em mapa sem arriscar entrega.
21. **DEVERIA** usar o método Mikado, com reversão a cada falha, em mudança estrutural que atravessa muitos arquivos. Porque: mantém a base integrável e evita a mudança longa que nunca converge.
22. **DEVERIA** priorizar investimento por ponto quente (complexidade × frequência de mudança) combinado com o conhecimento do time, e acompanhar a tendência de complexidade no tempo. Porque: o retorno de melhorar código que quase ninguém toca é baixo.
23. **DEVERIA** aceitar "cicatrizes" de testabilidade (membro exposto, herança só para teste) como custo temporário, anotando-as para saneamento posterior. Porque: o objetivo é ter teste; a limpeza vem sob a rede de segurança.
24. **EVITAR** reescrever "do zero" como resposta ao medo de mexer. Porque: a reescrita perde o comportamento implícito que o legado acumulou e adia o valor.
25. **EVITAR** refatorar amplamente antes da rede de segurança existir. Porque: sem teste, "melhoria" é edição às cegas.
26. **EVITAR** testes de caracterização que travem detalhes de implementação irrelevantes (ordem interna, formatação incidental). Porque: viram obstáculo à refatoração que deveriam permitir.
27. **EVITAR** atualizar instantâneos às cegas quando falharem. Porque: transforma a rede de segurança em carimbo e deixa passar defeitos reais.
28. **EVITAR** tornar costuras de teste permanentes e invisíveis em produção (por exemplo, interruptor de teste lido do ambiente). Porque: configuração de teste vazando para produção é risco de segurança e de comportamento.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A classe cria um colaborador pesado dentro do construtor | Parametrizar o construtor com padrão de produção; ou extrair interface do colaborador e injetá-lo | Se mudar a assinatura é inviável, extrair e sobrescrever a criação |
| Uma única chamada de método problemática (rede, disco, relógio) no meio da lógica | Extrair e sobrescrever essa chamada, ou parametrizar o método | Se há várias, extrair interface do colaborador |
| O código chama método estático ou função global | Introduzir delegador de instância (ou ponto único de acesso) e substituí-lo no teste | Se for estado global, encapsular as referências e permitir substituição controlada |
| Método enorme, muitas locais, sem extração segura | Quebrar em objeto-método e depois extrair | Caracterizar por saída completa (mestre dourado) e extrair só o que o teste cobre |
| Parâmetro é tipo de arcabouço impossível de fabricar | Adaptar o parâmetro por interface estreita sua | Subclasse de teste que sobrescreve o ponto de uso |
| Precisa acrescentar lógica nova e o hospedeiro não é testável agora | Broto (método ou classe) testado de forma isolada | Se o comportamento envolve o antigo (antes/depois), embrulho |
| Comportamento novo é transversal e atinge muitos chamadores | Classe de embrulho (decorador) | Método de embrulho se há um único ponto |
| Saída do trecho é grande e composta | Teste de aprovação com impressor que filtra ruído | Se a saída é um valor simples, caracterização por afirmação direta |
| Não é possível chamar o trecho nem para observar saída | Quebrar a dependência mínima (separação) antes de caracterizar | Sensoriar por costura que registre as chamadas feitas |
| Trecho grande desconhecido e a mudança é pequena | Seguir o algoritmo de mudança só no ponto de mudança; esboço de efeitos | Não entender o resto: o limite é a mudança |
| Trecho grande desconhecido e a mudança é estrutural | Refatoração de rascunho para mapear, descartar, depois Mikado | Se o tempo for curto, broto no local e registrar o hospedeiro |
| Vários candidatos a investimento | Cruzar complexidade com frequência de mudança e acoplamento temporal | Se o histórico de versões for curto ou migrado, usar conhecimento do time e incidentes |
| Mudança resolveria só um caso e o código é estável e raro | Não investir; fazer o mínimo seguro | Se cresce a frequência, reavaliar |

> Nota (posição minoritária): a definição "legado = código sem testes" é contestada: há quem defina legado por dificuldade de compreensão e por medo, e mostre que teste ruim pode aumentar o custo de mudar. A prática operacional deste tópico vale nas duas visões: reduza o risco da mudança por testes **e** por entendimento.

> Nota (posição minoritária): parte da comunidade prefere reservar "teste unitário" para testes rápidos e isolados (sem rede, disco ou variáveis de ambiente, na ordem de poucas dezenas de milissegundos) e chamar os demais de testes de integração. A discussão de nomes importa menos que a qualidade: rápidos, isolados e confiáveis. Detalhes em [../testes-e-qualidade/](../testes-e-qualidade/).

> Nota (posição minoritária): para o nome, "mestre dourado" e "instantâneo" sugerem saída imutável ou aceita sem leitura; "aprovação" enfatiza revisão humana. Use o termo que o time usa, mas preserve o ritual de revisão.

## Checklist

**Ao planejar**

- [ ] O ponto de mudança está identificado (onde editar) e separado do ponto de teste (onde o efeito aparece).
- [ ] Há esboço de efeitos ou, ao menos, lista de consumidores do trecho alterado, incluindo herança e dados globais.
- [ ] Os obstáculos ao teste estão listados (construtor pesado, estático, global, interface, relógio, rede) e cada um tem a técnica menos invasiva escolhida.
- [ ] O ponto de habilitação de cada costura é alcançável pelo teste.
- [ ] Está decidido se o trecho será caracterizado, ou se a mudança será por broto ou embrulho.
- [ ] A mudança é separada em etapas: preparação, caracterização, comportamento, refatoração.
- [ ] Se a mudança é estrutural e larga, há grafo Mikado ou plano equivalente com reversão.
- [ ] Os candidatos a investimento foram cruzados com frequência de mudança, não só com incômodo estético.

**Ao revisar**

- [ ] As edições de preparação para teste não mudam comportamento em produção e usam padrão de produção.
- [ ] Assinaturas públicas foram preservadas ou todos os chamadores foram verificados.
- [ ] Os testes de caracterização podem falhar e estão sem dados voláteis.
- [ ] Nenhum teste trava detalhe incidental de implementação.
- [ ] Defeitos descobertos estão registrados e não foram corrigidos às escondidas.
- [ ] O código novo (broto ou embrulho) tem testes e nome que diz o que faz.
- [ ] Cicatrizes de testabilidade estão anotadas para saneamento posterior.
- [ ] Nenhum interruptor de teste foi deixado ativável em produção.
- [ ] A refatoração final foi feita, não adiada indefinidamente.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Editar e rezar": mudança sem teste e verificação só manual | Aplicar o algoritmo de mudança; no mínimo, caracterizar o ponto de efeito antes de editar |
| Reescrita total proposta porque ninguém entende o módulo | Entender por refatoração de rascunho, caracterizar, e mudar por partes |
| Preparar toda a base para teste antes de qualquer entrega | Limitar ao entorno do ponto de mudança |
| Teste de caracterização que afirma o valor "correto" desejado, não o observado | Reescrever fixando o observado e registrar a divergência como defeito |
| Instantâneos atualizados sem leitura toda vez que falham | Exigir revisão da diferença; reduzir o instantâneo ao que importa |
| Testes com tempo, rede ou banco reais, lentos e instáveis | Quebrar a dependência (separação) e usar substitutos nas costuras |
| Construtor que abre conexões, lê configuração e inicia threads | Parametrizar construtor ou extrair e sobrescrever a criação |
| Chamadas diretas a biblioteca de terceiros espalhadas | Abstração própria única, com implementação real e de teste |
| Subclasse de teste com lógica própria que replica produção | Reduzir o que é sobrescrito ao mínimo; preferir injeção de objeto |
| Broto sem cobrir nunca o hospedeiro | Registrar e cobrir o hospedeiro na próxima mudança nele |
| Embrulho com nomes como "metodoNovo" e "metodoAntigo" | Renomear pela responsabilidade de cada um |
| Refatoração grande sem reversão, mesclada com mudança de comportamento | Mikado: tentar, reverter, subobjetivos, confirmações pequenas |
| Priorização por gosto ou pelo código "mais feio" | Pontos quentes: complexidade × frequência de mudança, mais acoplamento temporal |
| Interruptor "modo teste" lido do ambiente em produção | Substituição na raiz de composição ou na configuração de teste, nunca no código de produção |
| Corrigir defeito antigo "de passagem" durante a caracterização | Registrar; corrigir em mudança separada, avisando os consumidores |

## Exemplo agnóstico

Cenário: `Fatura.fechar()` consulta a taxa de câmbio num serviço remoto e grava em um repositório global. É preciso acrescentar um desconto, sem testes disponíveis.

Antes (sem costura: a dependência é criada dentro e o estado é global):

```
classe Fatura:
    itens, moeda

    fechar():
        taxa = new ClienteCambio("https://...").obter(moeda)     # rede, sem costura
        total = soma(item.valor * taxa para item em itens)
        RepositorioGlobal.gravar(this.id, total)                 # estado global
        retornar total
```

Passo 1: quebrar dependências sem mudar o comportamento (preparar).

```
classe Fatura:
    construtor(itens, moeda, cambio = new ClienteCambio("https://..."), repo = RepositorioGlobal.instancia())
        # ponto de habilitação: parâmetros com padrão de produção
        this.cambio = cambio
        this.repo = repo

    fechar():
        taxa = this.cambio.obter(moeda)
        total = soma(item.valor * taxa para item em itens)
        this.repo.gravar(this.id, total)
        retornar total

interface Cambio: obter(moeda) -> decimal
interface Repo:   gravar(id, total)
```

Passo 2: caracterizar (fixar o que o código faz hoje).

```
teste "fechar com dois itens e taxa 5":
    cambio = FalsoCambio(retorna 5)
    repo = FalsoRepo()                     # sensoriamento: registra as gravações
    fatura = new Fatura([item(10), item(20)], "USD", cambio, repo)

    resultado = fatura.fechar()
    afirmar resultado == -1                # valor errado de propósito
    # falha mostra: resultado == 150 -> fixar 150
    afirmar resultado == 150
    afirmar repo.gravacoes == [(fatura.id, 150)]
```

Passo 3: acrescentar o desconto por broto, testado de forma isolada.

```
funcao aplicarDesconto(total, regra) -> decimal    # nova, pura, testada com tabela de casos
    se total >= regra.limite: retornar total * (1 - regra.percentual)
    senão: retornar total

# no legado: a regra entra pelo construtor, com padrão de produção, e há uma única linha nova em fechar()
    construtor(itens, moeda, cambio = ..., repo = ..., regra = REGRA_DE_DESCONTO_VIGENTE)
        this.regra = regra
    ...
        total = aplicarDesconto(soma(...), this.regra)
```

Passo 4: refatorar sob os testes de caracterização (extrair o cálculo do total para método próprio, remover o acesso global restante). A cicatriz ("interface só para teste") é anotada. Os testes de caracterização que travaram o valor de `150` passam a ser atualizados apenas por decisão deliberada, como `aplicarDesconto` entrando em vigor.

Alternativa quando alterar o construtor for inviável (muitos chamadores): extrair e sobrescrever.

```
classe Fatura:
    taxaDe(moeda): retornar new ClienteCambio("https://...").obter(moeda)   # método extraído
    fechar(): taxa = this.taxaDe(moeda) ...

classe FaturaDeTeste estende Fatura:
    taxaDe(moeda): retornar 5          # subtipo de teste sobrescreve só o ponto problemático
```

## Referências

**Livros**

- Michael C. Feathers, *Working Effectively with Legacy Code*, caps. 1-4 (dilema, sensoriamento e separação, modelo de costuras), 6 (broto e embrulho), 11 (esboço de efeitos e pontos de teste), 13 (caracterização), 20 (responsabilidades) e 25 (técnicas de quebra de dependência) — https://archive.org/details/working-effectively-with-legacy-code — embasa: ficha do livro (autor, 2005, catálogo de vinte e quatro técnicas de quebra de dependência); o conteúdo foi confirmado pelas fontes abertas abaixo, que resumem os capítulos (texto integral não aberto: citado por conhecimento consolidado, quanto ao catálogo completo do cap. 25 e aos pontos de estrangulamento e de interceptação do cap. 11).
- Adam Tornhill, *Software Design X-Rays*, partes e capítulos sobre pontos quentes, acoplamento temporal e tendências de complexidade — https://pragprog.com/titles/atevol/software-design-x-rays/ — embasa: priorização de débito por pontos quentes, acoplamento temporal, o padrão de decomposição de código congestionado (descrição e sumário da editora abertos; texto dos capítulos não aberto).
- Ola Ellnestam e Daniel Brolund, *The Mikado Method*, cap. 3 (metas, grafos e diretrizes) — https://livebook.manning.com/book/the-mikado-method/chapter-3 — embasa: diretrizes (começar pela meta, experimentar, reverter, focar nas folhas); página de amostra aberta com os títulos, o detalhamento do processo vem da fonte de blog abaixo.

**Artigos/papers**

- InfoQ, cobertura da palestra de Adam Tornhill sobre priorização de débito técnico — https://www.infoq.com/news/2017/04/tornhill-prioritise-tech-debt — embasa: pontos quentes como sobreposição de complexidade e frequência de mudança, juro do débito dependente do tempo gasto no código, cauda longa de mudanças, uso de histórico de versões para churn.

**Blogs**

- Nicolas Carlo, "The key points of Working Effectively with Legacy Code" — https://understandlegacycode.com/blog/key-points-of-working-effectively-with-legacy-code/ — embasa: dilema, receita de cinco passos, costura de objeto, broto e embrulho, refatoração de rascunho, testes rápidos e isolados, encapsular bibliotecas de terceiros.
- Martin Fowler, "Legacy Seam" — https://martinfowler.com/bliki/LegacySeam.html — embasa: definição de costura e de ponto de habilitação, exemplos por parâmetro, localizador e módulo substituível, costuras para sondas de observação e para deslocamento gradual de funcionalidade, dependência da linguagem.
- Nicolas Carlo, "Characterization tests or approval tests" — https://understandlegacycode.com/blog/characterization-tests-or-approval-tests/ — embasa: passos de caracterização, impressor que filtra ruído, mestre dourado e instantâneo, cuidados ao atualizar instantâneos.
- Nicolas Carlo, "A process to do safe changes in a complex codebase" — https://understandlegacycode.com/blog/a-process-to-do-safe-changes-in-a-complex-codebase/ — embasa: passos do método Mikado, tentativa com limite de tempo, reversão, folhas, confirmação por meta.
- Nicolas Carlo, "Demine a codebase with exploratory refactoring" — https://understandlegacycode.com/blog/demine-codebase-with-exploratory-refactoring — embasa: refatoração exploratória com janela de tempo, descarte e recomeço com testes.
- Nicolas Carlo, "AI prompts to understand legacy code" — https://understandlegacycode.com/blog/ai-prompts-to-understand-legacy-code — embasa: lentes, projeções, perguntar duas vezes, tratar respostas como hipóteses, definição de legado por compreensão.
- Nicolas Carlo, "What is legacy code? Is it code without tests?" — https://understandlegacycode.com/blog/what-is-legacy-code-is-it-code-without-tests/ — embasa: três definições de legado e a ressalva sobre testes ruins.

**Sites/guias de referência**

- Notas de leitura de *Working Effectively with Legacy Code* (capítulos 11, 15, 17 e 20) — https://gist.github.com/jeremy-w/6986692 — embasa: esboços de efeitos, pele e embrulho, extração por responsabilidade, broto, refatoração de rascunho, esboço de características.
- Notas de leitura (capítulos 1-8, 14, 16 e 17) — https://gist.github.com/jkone27/2587bdd8d0816b4bf74263f3c1a1287a — embasa: costuras de pré-processamento, de ligação e de objeto, pontos de habilitação, sensoriamento e separação, variantes de broto e embrulho e quando usar cada uma.
- Resumo de práticas de legado — https://raw.githubusercontent.com/wondelai/skills/main/working-with-legacy-code/SKILL.md — embasa: catálogo resumido de técnicas de quebra de dependência e quando usar cada uma, passos de caracterização, registro de defeitos descobertos.
- Notas de leitura (confluência da Drew University) — https://uknow.drew.edu/confluence/x/Io_S — embasa: "não é costura" quando o objeto é criado na própria função, obstáculos comuns (parâmetro irritante, construtor pesado), objetos falsos.
