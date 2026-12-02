---
assunto: testes-e-qualidade
topico: testes-de-propriedade
resumo: "Testes que afirmam invariantes sobre entradas geradas aleatoriamente, com redução automática do contraexemplo, comparação com modelo simples e relações metamórficas quando falta oráculo."
quando_ler: "ao testar código com espaço de entradas grande (parsers, serialização, algoritmos, estruturas de dados, máquinas de estado, APIs com estado) ou quando testes por exemplo não conseguem cobrir combinações de operações"
relacionados: [testes-e-qualidade/04-tecnicas-de-projeto-de-casos-de-teste, testes-e-qualidade/05-anatomia-de-testes-e-test-smells, testes-e-qualidade/06-testabilidade, testes-e-qualidade/13-dados-de-teste, testes-e-qualidade/16-testes-de-mutacao, testes-e-qualidade/17-cobertura-e-metricas-de-eficacia-de-testes, testes-e-qualidade/18-testes-de-sistemas-concorrentes-e-distribuidos, testes-e-qualidade/19-testes-flaky, testes-e-qualidade/20-suite-de-testes-em-escala]
---
# Testes de propriedade

## Conceitos

**Teste de propriedade** (property-based testing) troca "para esta entrada, espero esta saída" por "para toda entrada válida, esta afirmação é verdadeira". Um motor gera muitas entradas, executa a afirmação em cada uma e, ao falhar, reduz a entrada até o menor exemplo que ainda falha. O desenvolvedor escreve três coisas: a **propriedade** (a afirmação), o **gerador** (a descrição do espaço de entradas válidas e da sua distribuição) e, quando o motor não deriva sozinho, o **redutor**. O motor cuida de volume, sementes, redução e persistência de falhas.

Peças do modelo mental:

- **Propriedade**: função booleana (ou conjunto de asserções) de entradas geradas. Não é prova: é verificação estatística sobre uma amostra. Passar 100 ou 1000 casos aumenta a confiança, não a garante.
- **Gerador**: programa que, dada uma fonte pseudoaleatória e um "tamanho", produz um valor. Geradores se compõem (listas de pares de inteiros, árvores de registros). A distribuição é decisão do autor: geração uniforme raramente é a que encontra bugs.
- **Redução (shrinking)**: busca gulosa por entradas "menores" que ainda falham. É o que torna a técnica utilizável: um contraexemplo aleatório de 80 elementos é ilegível; o reduzido costuma ter 2 ou 3, todos relevantes para a falha. Um mínimo local pode ainda não ser o mínimo global.
- **Oráculo**: o meio de decidir se uma saída está correta. Testes de propriedade existem em grande parte para contornar a falta de um oráculo completo: em vez de calcular o valor esperado, verifica-se uma característica dele.
- **Semente e banco de falhas**: a aleatoriedade é reprodutível. Cada execução registra a semente, e falhas já vistas são guardadas e reexecutadas primeiro nas rodadas seguintes.

Por que existe: o número de combinações de entradas e de operações cresce muito mais rápido do que a capacidade de escrever exemplos à mão. Se cada funcionalidade tem 3 ou 4 exemplos, o esforço é linear; cobrir pares de funcionalidades já é quadrático, trios cúbico, e bugs de interação ou de concorrência aparecem justamente nesses cruzamentos. A técnica gera esses cruzamentos em vez de enumerá-los.

### Famílias de propriedades

Seis famílias cobrem a maior parte do código que não é matemático. Para cada função, procure primeiro nesta ordem de custo-benefício.

1. **Invariante** ("algumas coisas nunca mudam"): uma característica preservada pela operação (tamanho após mapear, mesmos elementos após ordenar, estrutura continua válida após inserir). Barata, mas fraca sozinha.
2. **Pós-condição**: algo que o resultado deve satisfazer em relação à entrada (após inserir a chave k, buscar k encontra o valor; a lista ordenada está em ordem não decrescente). Média força.
3. **Ida e volta** ("there and back again"): uma operação seguida da inversa devolve o original (serializar e desserializar, codificar e decodificar, escrever e ler, comprimir e descomprimir). Excelente para fronteiras de formato. Atenção: só vale se a inversa existe de verdade; a volta costuma ser parcial (desserializar e serializar de novo pode normalizar).
4. **Idempotência**: aplicar duas vezes equivale a aplicar uma (normalizar, remover duplicatas, formatar, aplicar a mesma mensagem duas vezes). Também é a propriedade natural de operações que serão reexecutadas por retentativa.
5. **Comparação com modelo ou oráculo simples** ("propriedade baseada em modelo"): o resultado do código real, mapeado por uma função de abstração, deve coincidir com o resultado de uma versão ingênua e obviamente correta (lista ordenada no lugar de árvore, mapa em memória no lugar de armazenamento persistente, versão sequencial no lugar da paralela, algoritmo de força bruta no lugar do otimizado). Em medições com defeitos injetados numa árvore de busca, é a família mais eficaz: propriedades baseadas em modelo pegaram todos os defeitos, em conjunto formam uma especificação completa e cada uma cobre uma operação.
6. **Relação metamórfica**: relaciona saídas de duas execuções cujas entradas se relacionam por uma transformação conhecida (inserir a e depois b gera a mesma estrutura que inserir b e depois a; ao adicionar uma aresta, o caminho mínimo não aumenta; embaralhar uma lista não altera se um elemento é encontrado). Não exige modelo nem valor esperado.

Outras formas úteis: **difícil de achar, fácil de verificar** (verificar que um caminho devolvido liga origem e destino e usa só arestas existentes; concatenar os tokens reproduz o texto original) e **indução estrutural** ("resolver um problema menor primeiro": a propriedade vale para o todo se vale para as partes e para o caso base; boa para estruturas recursivas e pode formar especificação completa).

Efetividade relativa medida em estudo com defeitos injetados numa árvore de busca (valores aproximados, de uma só amostra de código): invariantes de validade sozinhas detectaram cerca de 38% dos defeitos, pós-condições cerca de 79%, propriedades metamórficas cerca de 90% (com muito mais propriedades, 16 contra 5) e propriedades baseadas em modelo 100%. Em todas as medições, cada defeito foi pego por ao menos uma pós-condição, uma propriedade metamórfica e uma baseada em modelo. Leitura prática: validade é necessária mas insuficiente; o modelo é o melhor retorno por propriedade escrita; metamórfica é o recurso quando o modelo é caro ou ficaria parecido demais com a implementação.

### Metamorfismo e o problema do oráculo

O **problema do oráculo** é a dificuldade de saber se a saída observada é a correta. O teste metamórfico o atenua: em vez de validar uma saída isolada, valida uma **relação** entre saídas de um caso-fonte e de um caso derivado (follow-up). Exemplo clássico: não se sabe o valor exato de seno de 12, mas seno de x é igual a seno de (pi menos x). Uma relação metamórfica tem duas partes: a transformação de entrada e a relação de saída (igualdade, ordem, inclusão, "não aumenta"). Difere de invariante porque uma invariante vale em toda execução isolada, enquanto a relação liga execuções diferentes. Violada a relação, há defeito (em um dos dois casos); a técnica não diz em qual. Funciona bem com geração automática: o caso-fonte vem do gerador e o derivado vem da transformação. Aplica-se a buscadores, compiladores (programa equivalente produz mesma saída), sistemas de aprendizado de máquina (rotacionar a imagem não muda a classe), serviços (reordenar itens de um pedido não muda o total) e simulações.

### Testes com estado baseados em modelo

Para sistemas com estado (armazenamento, fila, carrinho, API com sessão), o espaço a explorar é de **sequências de operações**, não de valores. O motor gera uma sequência de comandos, executa em paralelo no sistema real e em um **modelo** abstrato simples, e checa **pós-condições** após cada comando (o resultado real corresponde ao previsto pelo modelo). Componentes:

- **Estado do modelo**: representação mínima do que deve ser observável (uma fila é uma lista, um armazenamento é um mapa).
- **Comandos**: cada operação da interface, com seus argumentos gerados.
- **Pré-condição**: quando o comando é aplicável no estado atual do modelo (não se desenfileira de fila vazia, a menos que o contrato defina o erro).
- **Transição**: como o estado do modelo muda após o comando.
- **Pós-condição**: relação entre o resultado real e o estado do modelo antes do comando.
- **Invariante global**: verificação executada após cada passo.
- **Valores dependentes de estado**: argumentos que só existem depois de comandos anteriores (identificadores devolvidos por criação) vêm de um conjunto nomeado de valores já produzidos, de modo que a sequência reutilize "o universo" de chaves e identificadores e crie colisões, o que gera os casos interessantes.

A redução nesse cenário remove comandos desnecessários e simplifica argumentos, e entrega um programa curto que reproduz o defeito. Um achado recorrente: muitas vezes o erro está no **modelo** ou na pré-condição, não no código; a discrepância força a decisão sobre qual dos dois está certo, o que é valor em si (revela contrato não especificado).

### Geração: o que decide se os testes valem algo

- **Distribuição**: o gerador define o que será testado. Geração uniforme sobre inteiros grandes quase nunca produz 0, vazio, fronteiras, colisões ou duplicatas. Bons geradores viesam para valores "interessantes" (fronteiras, zero, vazio, repetidos, máximos de tipo, caracteres especiais do formato testado) e misturam com valores aleatórios.
- **Construir em vez de filtrar**: descartar entradas que não satisfazem a pré-condição desperdiça execuções e, pior, **distorce a distribuição** (uma pré-condição "lista ordenada" é satisfeita por todas as listas de tamanho 0 ou 1 e por metade das de tamanho 2, e as longas quase nunca passam: o teste vira trivial). A solução padrão é um gerador que já produz dados válidos (gerar lista qualquer e ordená-la; gerar inteiro e dobrar para ter um par).
- **Tamanho**: geradores recebem um parâmetro de tamanho que cresce ao longo da execução; recursão precisa ser limitada por ele ou por uma probabilidade de parada, senão não termina ou gera estruturas gigantes.
- **Observar a distribuição**: rotule e conte os casos (vazio, um elemento, muitos; resultado nulo, resultado não nulo). Se uma classe importante tem 0% ou uma trivial tem 96%, o teste é teatro. Esse é o equivalente da verificação de cobertura para esta técnica.
- **Validade do gerador e do redutor**: o gerador deve respeitar o invariante do tipo, e o redutor também. Gerador que produz dados inválidos faz propriedades não relacionadas falharem (falsos positivos); redutor que quebra o invariante reporta contraexemplo inválido. Teste os dois diretamente com uma propriedade ("todo valor gerado é válido", "todo redutor de valor válido produz valores válidos").
- **Redução integrada à geração**: se o redutor é derivado do gerador, os valores reduzidos preservam as mesmas restrições do original (par dobrado continua par) e não é preciso escrever redutor à mão. Com redução definida por tipo, o redutor ignora restrições do gerador e pode reduzir a falha para **outra** falha (um valor ímpar que viola a validade em vez do limite que se queria testar). É a posição dominante nas ferramentas mais recentes.

### Reprodutibilidade, custo e posição na suíte

- Toda execução usa uma semente; a falha imprime a semente e o contraexemplo reduzido. Reexecutar com a semente reproduz.
- Um **banco de falhas** persistido guarda contraexemplos já encontrados e os reexecuta antes de gerar novos casos: o defeito continua reprovando até ser corrigido, mesmo que a geração aleatória daquela rodada não o alcançasse. Promova o contraexemplo reduzido a **teste por exemplo** permanente de regressão: documenta o caso e não depende do banco local.
- Custo: N execuções por propriedade (padrão na casa de 100) mais a fase de redução, que pode multiplicar o tempo por dezenas. Propriedades com estado e propriedades que tocam I/O custam muito mais. Por isso, as propriedades puras ficam na camada de unidade e as com estado são menos numerosas e mais curtas.
- Fixtures de escopo "por teste" rodam uma vez por função de teste, não por entrada gerada, e vazam estado entre casos. Crie o estado dentro do corpo da propriedade ou use escopo mais amplo apenas se o recurso for seguro para compartilhar.
- Relação com fuzzing: ambos geram entradas e procuram falhas. Teste de propriedade verifica **afirmações semânticas** com geradores estruturados e redução; fuzzing (em especial o de segurança, guiado por cobertura) procura travamentos e violações de memória em formatos de entrada, normalmente com oráculo implícito ("não deve travar"). Para fuzzing de segurança, ver [../seguranca-por-design/](../seguranca-por-design/). Uma propriedade pode ser executada por um motor de fuzzing, e um gerador estruturado pode alimentar ambos.

## Regras

1. **DEVE** escrever a propriedade como afirmação sobre toda entrada válida, não como cópia da implementação. Porque: replicar a lógica no teste dobra o custo e repete o mesmo bug; o teste passa quando o código e a "cópia" erram juntos.
2. **DEVE** declarar explicitamente o domínio de entradas válidas num gerador, não numa pré-condição filtrante, sempre que a validade for restritiva. Porque: filtros descartam muitos casos e viesam a distribuição para entradas triviais.
3. **DEVE** tornar a geração reprodutível: imprimir a semente em toda falha e permitir fixá-la. Porque: falha aleatória sem semente vira teste flaky que ninguém consegue investigar (ver [./19-testes-flaky.md](./19-testes-flaky.md)).
4. **DEVE** garantir que a falha reportada é o contraexemplo **reduzido**, nunca o aleatório bruto. Porque: o valor do teste é a legibilidade do contraexemplo; sem redução o custo de diagnóstico anula o benefício.
5. **DEVE** converter todo contraexemplo reduzido encontrado em um teste por exemplo fixo, além de manter o banco de falhas. Porque: o banco é local e pode ser perdido; o exemplo explícito documenta a regressão e roda de forma barata e determinística.
6. **DEVE** medir a distribuição dos casos gerados (rótulos ou contagem por classe) ao escrever ou alterar um gerador. Porque: o teste que passa em 100% com 90% de casos triviais é falsamente confiável.
7. **DEVE** testar o próprio gerador e o redutor de tipos de domínio com invariante ("todo valor gerado é válido", "todo valor reduzido é válido"). Porque: gerador inválido derruba propriedades não relacionadas, e redutor que quebra o invariante produz contraexemplos que não indicam o defeito real.
8. **DEVE** garantir que a propriedade comprova algo de fato: verifique que ela **falha** quando se introduz um defeito conhecido (teste de mutação, ver [./16-testes-de-mutacao.md](./16-testes-de-mutacao.md)). Porque: propriedade muito fraca (por exemplo, só "não lança exceção" ou só a invariante) passa sobre implementação errada.
9. **DEVERIA** começar pela propriedade mais barata disponível na ordem: validade e ida e volta, depois pós-condição, depois modelo. Porque: a invariante pega erros grosseiros a baixo custo, mas só o modelo ou um conjunto grande de metamórficas fecha a especificação.
10. **DEVERIA** preferir comparação com modelo quando existe uma versão ingênua obviamente correta e barata. Porque: foi a família mais eficaz em medição com defeitos injetados e cada propriedade cobre uma operação inteira.
11. **DEVERIA** usar relação metamórfica quando não há oráculo nem modelo confiável, ou quando o modelo teria quase a mesma complexidade da implementação. Porque: ela dispensa saber a saída esperada, mas exige várias relações complementares para chegar perto da cobertura de um modelo.
12. **DEVERIA** usar teste com estado e modelo para qualquer componente cuja correção dependa da ordem das operações (armazenamento, fila, cache, máquina de estados, sessão). Porque: exemplos fixos cobrem poucas sequências e os defeitos aparecem em interações entre operações.
13. **DEVERIA** modelar o estado de forma mínima, com somente o observável pela interface. Porque: modelo detalhado reproduz a implementação e herda seus erros.
14. **DEVERIA** limitar custo por camada: poucas execuções por padrão local, mais execuções em rodada noturna ou de integração periódica, sempre com semente registrada. Porque: o custo de redução e o tempo do teste com estado pesam na integração contínua (ver [./20-suite-de-testes-em-escala.md](./20-suite-de-testes-em-escala.md)).
15. **DEVERIA** expressar comandos com estado como dados (chamadas simbólicas) que são executadas depois. Porque: permite reduzir a sequência, imprimi-la legível e reexecutá-la.
16. **EVITAR** propriedades que dependem de relógio, rede, ordenação não especificada ou estado global compartilhado, sem isolamento. Porque: a execução repetida milhares de vezes amplifica qualquer não determinismo (ver [./14-isolamento-hermeticidade-e-dependencias-externas.md](./14-isolamento-hermeticidade-e-dependencias-externas.md)).
17. **EVITAR** gerar valores com tipos que o domínio não usa (número real arbitrário para valores monetários, texto aleatório para identificadores com formato). Porque: a falha passa a ser sobre dados impossíveis, e os possíveis, perigosos, continuam sem teste.
18. **EVITAR** uma única propriedade enorme que valida tudo. Porque: a falha deixa de indicar qual contrato quebrou e a redução fica mais lenta; prefira várias propriedades pequenas com nome que descreve a regra.
19. **EVITAR** substituir todos os testes por exemplo. Porque: exemplos documentam casos concretos conhecidos e dão regressão determinística; as duas técnicas se complementam (ver [./04-tecnicas-de-projeto-de-casos-de-teste.md](./04-tecnicas-de-projeto-de-casos-de-teste.md) para escolha manual de casos).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Função pura com inversa (codificar/decodificar, serializar, formatar/analisar) | Propriedade de ida e volta sobre todo o domínio válido, mais geração com valores de fronteira | Ir para pós-condição ou modelo |
| Existe versão simples e obviamente correta (ingênua, lenta, sequencial) | Propriedade baseada em modelo: comparar pelo mapeamento de abstração | Usar pós-condições e relações metamórficas |
| Não há valor esperado calculável e o modelo seria tão complexo quanto o código | Relações metamórficas (várias, complementares) | Reduzir o escopo da função ou aceitar propriedades fracas (invariantes) e complementar com exemplos |
| Operação precisa ser repetível com segurança (retentativa, evento duplicado) | Propriedade de idempotência: aplicar duas vezes equivale a uma | Se não deve ser idempotente, afirmar a falha ou a detecção da repetição |
| Estrutura de dados com invariante (ordenada, balanceada, sem ciclos) | Propriedade de validade + gerador de dados válidos testado + modelo | Gerar via operações do próprio tipo e testar também a validade do gerador |
| Componente com estado e interface de operações | Teste com estado e modelo: sequência de comandos, pós-condição por comando | Se há poucas operações e sem interação, propriedades por operação bastam |
| Pré-condição é raramente satisfeita (menos de ~50% dos casos gerados) | Substituir por gerador que constrói entradas válidas | Se for impossível, mensurar a taxa de descarte e aumentar o limite de tentativas conscientemente |
| Código com I/O externo caro (banco, rede) | Isolar o núcleo puro e aplicar propriedades nele; no limite, poucas execuções com modelo de memória | Manter apenas exemplos de integração (ver [./09-testes-de-integracao.md](./09-testes-de-integracao.md)) |
| Propriedade falhou e o contraexemplo reduzido é claro | Corrigir o código, converter o contraexemplo em teste por exemplo e manter a propriedade | Se o contraexemplo é inválido, corrigir o gerador ou o redutor primeiro |
| Propriedade falhou só em CI e não localmente | Reexecutar com a semente impressa e verificar fontes de não determinismo | Se não há semente registrada, corrigir o pipeline antes de investigar o código |
| A suíte está lenta pelas propriedades | Reduzir execuções no ciclo local e mover o volume para rodada periódica com semente registrada | Se a propriedade ainda é lenta, quebrá-la em propriedades menores ou isolar o núcleo puro |
| Sistema concorrente ou distribuído | Gerar sequências de operações e verificar contra modelo sequencial; detalhes em [./18-testes-de-sistemas-concorrentes-e-distribuidos.md](./18-testes-de-sistemas-concorrentes-e-distribuidos.md) | Teste determinístico de cenários específicos |
| Entrada não confiável, binária ou de segurança | Fuzzing orientado a cobertura (ver [../seguranca-por-design/](../seguranca-por-design/)) | Propriedades semânticas sobre o formato válido |

> Nota (posição minoritária): parte da comunidade defende gerar valores e redutores por tipo (derivados automaticamente), porque dá menos trabalho e funciona para tipos simples. A posição dominante entre ferramentas recentes é a redução integrada ao gerador, que preserva restrições e evita reduzir para uma falha diferente; use a por tipo apenas se o tipo não tem invariantes além do que o gerador padrão já respeita.

> Nota (posição minoritária): alguns autores sustentam que o texto "propriedade" deveria ser reservado a leis universalmente quantificadas de funções puras e que, para sistemas com estado, o termo adequado é teste baseado em modelo. Na prática as ferramentas tratam ambos pela mesma técnica; este tópico usa os dois sentidos.

## Checklist

**Ao planejar**

- [ ] Listei, para a unidade, as propriedades candidatas por família (ida e volta, invariante, idempotência, modelo, metamórfica, pós-condição).
- [ ] Defini o domínio válido de entrada e a distribuição desejada (fronteiras, vazio, repetidos, colisões).
- [ ] Identifiquei se há oráculo simples ou modelo; se não, listei relações metamórficas.
- [ ] Para componentes com estado, listei comandos, pré-condições, transições e pós-condições.
- [ ] Decidi quantos casos rodar em cada ambiente (local, integração, rodada periódica) e onde registrar semente e banco de falhas.
- [ ] Isolei o núcleo puro do I/O para permitir muitas execuções baratas.
- [ ] Defini onde o contraexemplo reduzido vira teste por exemplo permanente.

**Ao revisar**

- [ ] A propriedade afirma algo independente da implementação (não reproduz a lógica).
- [ ] O gerador constrói dados válidos em vez de filtrar a maior parte do que gera.
- [ ] Há medição da distribuição (rótulos ou contagens) e nenhuma classe importante tem 0% ou classe trivial domina.
- [ ] O gerador e o redutor de tipos com invariante têm propriedade própria.
- [ ] A falha imprime semente e contraexemplo reduzido, e a reexecução com a semente reproduz.
- [ ] A propriedade falha quando se injeta defeito conhecido (mutação manual ou automática).
- [ ] Não há dependência de relógio, rede, ordem não especificada ou estado global compartilhado.
- [ ] Recursão do gerador é limitada por tamanho.
- [ ] O tempo total da propriedade, incluindo a redução, é aceitável para a camada em que roda.
- [ ] Contraexemplos antigos estão promovidos a testes por exemplo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| A propriedade recalcula o resultado esperado com o mesmo algoritmo do código | Usar uma característica (invariante, relação, modelo ingênuo e independente) em vez de repetir a lógica |
| Mensagem "argumentos esgotados" ou muitos descartes por pré-condição | Trocar o filtro por gerador que constrói entradas válidas |
| 90% ou mais dos casos são triviais (vazio, zero, um elemento) | Reponderar o gerador (frequência), aumentar tamanho, adicionar valores de fronteira e medir de novo |
| Contraexemplo de dezenas de elementos nas mensagens de falha | Habilitar ou corrigir a redução; o relatório deve conter o mínimo local |
| Redução leva a um erro diferente do original | Usar redução integrada ao gerador ou reforçar o redutor para respeitar o invariante |
| Propriedades falham juntas em lugares não relacionados | Testar o gerador de validade primeiro; o gerador produz dados inválidos |
| Falha só em CI e ninguém consegue reproduzir | Imprimir e fixar a semente, persistir o banco de falhas como artefato, procurar não determinismo |
| Propriedade passa sempre, inclusive com defeito injetado | Fortalecer: acrescentar pós-condição ou modelo; ela era apenas "não lança exceção" ou invariante fraca |
| Modelo é uma cópia da implementação (mesma estrutura, mesmos bugs) | Simplificar o modelo para o observável mínimo ou trocar por relações metamórficas |
| Propriedade sobre I/O real leva minutos e torna a suíte lenta | Isolar o núcleo puro, reduzir execuções locais, mover o volume para rodada periódica |
| Pares de operações que "nunca vão acontecer" geram falsos positivos | Colocar a restrição na pré-condição do comando do modelo ou documentar o contrato |
| Propriedade única que cobre todo o módulo e é difícil de ler | Dividir em propriedades pequenas, uma por regra, com nomes descritivos |
| Bug encontrado e corrigido, mas nenhum teste fixo ficou | Promover o contraexemplo reduzido a teste por exemplo |
| Estado preparado por fixture "por teste" vaza entre casos gerados | Criar o estado dentro da propriedade ou usar escopo mais amplo seguro |

## Exemplo agnóstico

Pseudocódigo de uma propriedade de ida e volta, de uma baseada em modelo e de uma metamórfica. Nada aqui é específico de ferramenta.

```text
# Gerador que constrói entradas válidas (sem filtro)
gen_lista_ordenada  = gen_lista(gen_inteiro_com_fronteiras) |> ordenar
gen_inteiro_com_fronteiras =
    frequencia([ (1, constante(0)), (1, constante(MAX)), (1, constante(MIN)),
                 (7, inteiro_aleatorio(-1000, 1000)) ])

# 1) Ida e volta: decodificar(codificar(x)) == x
propriedade ida_e_volta(registro em gen_registro):
    assert decodificar(codificar(registro)) == registro

# 2) Idempotência: normalizar duas vezes == uma
propriedade normalizar_idempotente(texto em gen_texto):
    assert normalizar(normalizar(texto)) == normalizar(texto)

# 3) Pós-condição + invariante de uma inserção em lista ordenada
propriedade inserir_em_ordenada(x em gen_inteiro, xs em gen_lista_ordenada):
    ys = inserir(x, xs)
    assert esta_ordenada(ys)
    assert multiconjunto(ys) == multiconjunto(xs) + {x}

# 4) Metamórfica: pedido com itens reordenados tem o mesmo total
propriedade total_independe_da_ordem(itens em gen_lista(gen_item), p em gen_permutacao):
    assert total(itens) == total(permutar(itens, p))

# 5) Estado + modelo: armazenamento chave-valor versus mapa em memória
modelo: estado = mapa vazio
comando poe(k, v):        # k vem do universo comum de chaves
    transicao:  estado' = estado com k->v
    pos:        resultado == ok
comando le(k):
    pos:        resultado == estado.get(k)      # nulo se ausente
comando remove(k):
    transicao:  estado' = estado sem k
    pos:        resultado == (k em estado)

propriedade armazenamento_segue_modelo(prog em gen_sequencia(comandos, max_passos=50)):
    real   = novo_armazenamento()
    modelo = {}
    para cada cmd em prog:
        esperado = aplicar_no_modelo(modelo, cmd)
        obtido   = aplicar_no_real(real, cmd)
        assert obtido == esperado
        assert invariantes(real)

# Execução: N casos por semente S.
# Na falha: imprime S, o programa reduzido (ex.: poe("a",1); remove("a"); le("a")) e
# grava o caso no banco de falhas; o mesmo caso é copiado para um teste por exemplo.
```

## Referências

**Livros**

- Fred Hebert, *Property-Based Testing with PropEr, Erlang, and Elixir*, caps. 3 a 5 (propriedades, propriedades sem estado, geradores personalizados), 8 (redução) e 9 a 11 (propriedades com estado e máquinas de estado) — https://propertesting.com/toc.html — embasa: estrutura do livro; versão gratuita (rascunho antigo) publicada pelo autor.
- Fred Hebert, *Property-Based Testing with PropEr, Erlang, and Elixir*, cap. 5 (geradores personalizados) — https://propertesting.com/book_custom_generators.html — embasa: construir em vez de filtrar, frequência, geração limitada por tamanho, coleta de estatísticas da distribuição, chamadas simbólicas.
- Fred Hebert, *Property-Based Testing with PropEr, Erlang, and Elixir*, página de apresentação do livro — https://propertesting.com/ — embasa: escopo do livro e a observação de que a versão online não contém propriedades direcionadas.

**Artigos/papers**

- Koen Claessen e John Hughes, *QuickCheck: A Lightweight Tool for Random Testing of Haskell Programs*, ICFP 2000 — https://www.cs.tufts.edu/~nr/cs257/archive/john-hughes/quick.pdf — embasa: propriedades, geradores com `frequency`, pré-condições e distribuição enviesada para casos triviais, `classify` e `collect`, substituir pré-condição por gerador.
- John Hughes, *Experiences with QuickCheck: Testing the Hard Stuff and Staying Sane* — https://www.cs.tufts.edu/~nr/cs257/archive/john-hughes/quviq-testing.pdf — embasa: teste com estado e modelo, pré-condições, transições e pós-condições, redução de sequências, erros no modelo e não no código, argumento do custo linear, quadrático e cúbico.
- John Hughes, *How to Specify It! A Guide to Writing Properties of Pure Functions*, TFP 2019 — https://research.chalmers.se/publication/517894/file/517894_Fulltext.pdf — embasa: cinco abordagens de propriedades (invariantes, pós-condições, metamórficas, indutivas, baseadas em modelo), armadilha de replicar a implementação, validade de gerador e redutor, observações sobre eficácia.
- Sergio Segura, Gordon Fraser, Ana B. Sánchez, Antonio Ruiz-Cortés, *A Survey on Metamorphic Testing*, IEEE TSE 42(9), 2016 — https://eprints.whiterose.ac.uk/110335/1/segura16-tse.pdf — embasa: definição de relação metamórfica, caso-fonte e derivado, diferença para invariante, problema do oráculo.

**Blogs**

- Scott Wlaschin, *Choosing properties for property-based testing* — https://fsharpforfunandprofit.com/posts/property-based-testing-2/ — embasa: famílias de propriedades (caminhos diferentes, ida e volta, o que não muda, idempotência, indução, difícil de achar e fácil de verificar, oráculo).
- David R. MacIver, *Integrated vs type based shrinking* — https://hypothesis.works/articles/integrated-shrinking/ — embasa: redução integrada ao gerador versus por tipo, preservação de invariantes, risco de reduzir para outro erro.
- David R. MacIver, *What is Hypothesis?* — https://hypothesis.works/articles/what-is-hypothesis/ — embasa: estratégias compostas, redução, banco de exemplos de falhas e reexecução, reprodutibilidade.
- David R. MacIver, *Hypothesis and pytest fixtures* — https://hypothesis.works/articles/hypothesis-pytest-fixtures/ — embasa: fixtures de escopo por função rodam uma vez por teste e não por entrada gerada.
- John Hughes (resumo do InfoQ), *Property-based testing guide* — https://www.infoq.com/news/2020/02/property-based-testing-guide — embasa: percentuais de eficácia por família de propriedade em estudo com defeitos injetados e recomendação de modelo com validade.

**Sites/guias de referência**

- Documentação de testes com estado, ferramenta Hypothesis — https://hypothesis.readthedocs.io/en/latest/stateful.html — embasa: máquinas de estado baseadas em regras, conjuntos nomeados de valores, pré-condições, invariantes após cada passo, comparação com modelo em memória, controle do número de passos e execuções.
