---
assunto: tempo-dinheiro-e-identificadores
topico: representacao-numerica-e-precisao-decimal
resumo: "Como números são representados (binário flutuante, decimal, inteiro escalado, precisão arbitrária), onde a precisão se perde e que tipo usar para contagem, medida, dinheiro e taxa."
quando_ler: "ao escolher o tipo de um campo numérico, ao somar, multiplicar ou dividir valores decimais, ao serializar números entre camadas ou ao comparar números em teste e regra de negócio"
relacionados: [tempo-dinheiro-e-identificadores/07-arredondamento, tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro, tempo-dinheiro-e-identificadores/09-multiplas-moedas-e-cambio, tempo-dinheiro-e-identificadores/18-formatacao-e-interpretacao-por-locale, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, banco-de-dados, apis-e-contratos]
---
# Representação numérica e precisão decimal

## Conceitos

**Todo número em máquina é uma aproximação finita escolhida por um formato.** O formato define quais valores existem. Um valor fora do conjunto é substituído pelo mais próximo, e esse erro nasce na conversão, antes de qualquer conta.

**Ponto flutuante binário.** Valor = ±significando × 2^expoente. No formato de 64 bits (binary64) o significando tem 53 bits de precisão, o que dá cerca de 15 a 16 dígitos decimais significativos. No formato de 32 bits (binary32) são 24 bits, cerca de 7 dígitos. É o tipo padrão de hardware, rápido e compacto, com faixa enorme (cerca de 10^±308 em 64 bits).

**Por que 0,1 não é exato.** Uma fração p/q na forma irredutível tem expansão finita na base b somente se todo fator primo de q divide b. Na base 2 só denominadores potência de 2 terminam (1/2, 1/4, 3/8). Na base 10 terminam denominadores com fatores 2 e 5. Logo 1/10, 1/5 e 0,01 têm expansão binária infinita e periódica, e são arredondados. Em 64 bits, 0,1 vale aproximadamente 0,1000000000000000055511151231257827. O erro existe já na leitura do literal. Somar 0,1 + 0,2 dá 0,30000000000000004. Alguns resultados "parecem certos" porque a impressão usa o menor decimal que identifica o valor, ou porque erros se cancelam: isso não é garantia.

**Erro relativo e ulp.** Com arredondamento ao mais próximo, cada operação básica (soma, subtração, multiplicação, divisão, raiz) tem erro relativo limitado por ε = 2^-53 (cerca de 1,1×10^-16) em 64 bits. Ulp é a distância entre dois valores representáveis adjacentes. O espaçamento cresce com a magnitude: o erro absoluto aumenta com o valor.

**Cancelamento catastrófico.** Subtrair dois valores próximos que já carregam erro de arredondamento aniquila os dígitos corretos e promove o erro antigo a erro dominante. A subtração de valores exatos é benigna. A correção costuma ser reformular a fórmula (por exemplo x² − y² como (x − y)(x + y)), não aumentar tolerância.

**Valores especiais do ponto flutuante binário.** Infinito positivo e negativo (1/0, estouro), NaN (0/0, ∞ − ∞, raiz de negativo), zero com sinal (+0 e −0 comparam iguais), subnormais (preenchem a lacuna perto de zero). NaN não é igual a nada, inclusive a si mesmo: toda comparação ordenada com NaN é falsa, só "diferente" é verdadeira. Um laço "até x ≥ limite" nunca termina se x virar NaN.

**Decimal de ponto fixo.** Número de dígitos decimais totais (precisão P) e dígitos após a vírgula (escala S) são fixados no tipo. Valor = inteiro × 10^-S. Exato para frações decimais até P dígitos. Representado em geral como coeficiente inteiro mais escala.

**Decimal de ponto flutuante.** Valor = coeficiente inteiro × 10^expoente, com expoente variável e precisão máxima de dígitos (formatos usuais: 7, 16 e 34 dígitos). Exato para frações decimais curtas, preserva zeros à direita (2,40 e 2,4 são representações distintas do mesmo valor) e tem faixa grande. Mais lento que o binário e pouco acelerado em hardware comum.

**Precisão arbitrária.** Coeficiente inteiro de tamanho ilimitado (inteiro grande) com escala. Sem estouro nem perda por precisão, ao custo de memória e tempo proporcionais ao tamanho. A divisão ainda exige definir quantos dígitos produzir, porque 1/3 não termina em base 10.

**Inteiro escalado.** O sistema guarda um inteiro de largura fixa (por exemplo, centésimos) e aplica a escala por convenção. Exato, rápido e comparável por igualdade simples. A escala existe só na cabeça do programador e no contrato: precisa ser carregada explicitamente.

**Racional.** Par numerador/denominador inteiros. Exato para qualquer razão (1/3 incluído), mas o tamanho cresce a cada operação, exige normalização por máximo divisor comum e comparação com formato decimal ainda exige conversão.

**Faixa de inteiros.** Inteiro com sinal de N bits cobre −2^(N−1) a 2^(N−1)−1 (N = 32: cerca de ±2,1×10^9; N = 64: cerca de ±9,2×10^18). Estouro em aritmética com módulo dá valor errado sem aviso; em aritmética saturada ou com detecção, dá falha. É um erro silencioso por padrão em muitas linguagens.

**Inteiro exato em ponto flutuante de 64 bits.** Com 53 bits de significando, todo inteiro com |n| ≤ 2^53 − 1 = 9007199254740991 é exato. A partir de 2^53 = 9007199254740992 nem todo inteiro é representável (o espaçamento passa a 2, depois 4, e assim por diante). Em 32 bits o limite é 2^24 = 16777216. Formatos de intercâmbio textual que definem número em decimal sem limite próprio, mas cujos receptores leem tudo como ponto flutuante de 64 bits, tornam inteiros de 64 bits (identificadores, contadores, valores em menor unidade monetária) inseguros acima de 2^53 − 1: o remetente não pode esperar que o receptor os trate como exatos. A recomendação normativa para valores maiores ou de maior precisão é transportá-los como cadeia de caracteres.

**Precisão e escala em operações decimais.**

| Operação | Escala do resultado | Precisão necessária |
|---|---|---|
| soma / subtração | max(S1, S2) (expoente é o mínimo dos expoentes) | max(P1−S1, P2−S2) + max(S1, S2) + 1 |
| multiplicação | S1 + S2 (expoentes somam) | P1 + P2 |
| divisão | não determinada: o resultado pode não terminar; a escala é uma escolha explícita | escolher |

Exemplos em decimal com expoente: 12 + 7,00 = 19,00; 1,3 − 1,30 = 0,00; 1,20 × 3 = 3,60. Se o resultado exceder a precisão máxima do contexto, é arredondado e o expoente cresce pelo número de dígitos descartados: perda silenciosa se nenhum sinal for levantado. Modos de arredondamento estão em [07-arredondamento](./07-arredondamento.md).

**Zeros à direita e igualdade.** Valor numérico igual não implica representação igual: 2,1 e 2,10 comparam iguais por valor, mas têm formas distintas, e a conversão para texto diferencia. Em comparação, chave de mapa, hash e assinatura, "igual" precisa ser definido por valor (normalizado) ou por representação (com escala).

**Conversões implícitas.** Cada camada (banco, serviço, biblioteca de serialização, interpretador de cliente) tem seu tipo numérico. Uma atribuição ou chamada que cruza camadas pode converter decimal em ponto flutuante binário, inteiro de 64 bits em ponto flutuante de 64 bits, ou truncar escala, sem erro.

**Fora do escopo deste tópico.** Tipos de coluna e armazenamento físico estão em [banco-de-dados](../banco-de-dados/INDICE.md). Convenção de números no contrato de API está em [apis-e-contratos](../apis-e-contratos/). Modos e políticas de arredondamento estão em [07-arredondamento](./07-arredondamento.md). Dinheiro como tipo de domínio (valor, moeda, alocação) está em [08-modelagem-de-dinheiro](./08-modelagem-de-dinheiro.md). Análise numérica e computação científica não são cobertas.

## Regras

1. **DEVE** representar todo valor monetário, e toda quantidade cuja soma precisa bater exatamente com cálculo manual, em decimal exato (ponto fixo, decimal flutuante, precisão arbitrária) ou inteiro escalado, nunca em ponto flutuante binário. Porque: frações decimais como 0,10 não existem em binário e o erro se acumula e vira diferença de centavos.
2. **DEVE** declarar precisão e escala de cada campo decimal a partir do domínio (maior valor possível, menor unidade significativa) e documentá-las junto ao campo. Porque: sem escala explícita, a soma de sistemas com escalas diferentes produz resultados em unidades erradas.
3. **DEVE** definir explicitamente a escala do resultado e o ponto de arredondamento em toda divisão e em toda multiplicação por taxa. Porque: a divisão decimal pode não terminar e a multiplicação dobra a escala; sem decisão, a biblioteca escolhe por você.
4. **DEVE** transportar inteiros que podem exceder 2^53 − 1 (identificadores de 64 bits, contadores grandes, valores em menor unidade monetária) como cadeia de caracteres em formatos de intercâmbio cujos receptores usam ponto flutuante de 64 bits. Porque: a leitura arredonda silenciosamente, sem erro.
5. **DEVE** transportar valores decimais exatos (dinheiro, taxas contratuais) como cadeia decimal ou como inteiro mais escala explícita, não como número literal de formato que o receptor lerá como ponto flutuante binário. Porque: o receptor pode converter 0,1 para binário antes de seu código ver o valor.
6. **DEVE** usar aritmética de inteiro com detecção de estouro (ou largura grande o bastante com limite verificado) em contagem e inteiro escalado. Porque: o estouro de inteiro com módulo é silencioso e produz valor plausível e errado.
7. **DEVE** rejeitar na entrada NaN, infinito e valores fora da faixa do domínio antes de gravar ou calcular. Porque: NaN propaga por toda a cadeia e falha toda comparação sem sinalizar erro.
8. **DEVE** comparar decimais exatos e inteiros por igualdade exata de valor (após normalizar escala) e comparar ponto flutuante binário por tolerância justificada, nunca por igualdade exata do resultado de cálculos. Porque: igualdade exata após contas em binário depende da ordem das operações e da precisão intermediária.
9. **DEVE** escolher a tolerância conforme o caso: absoluta ao comparar com zero, relativa (proporcional à maior magnitude) ou em ulps ao comparar valores diferentes de zero, e combinação das duas quando ambos podem ser zero ou não. Porque: um épsilon fixo é grande demais para valores pequenos e menor que o espaçamento entre vizinhos para valores grandes.
10. **DEVERIA** manter a grandeza no mesmo tipo em todas as camadas (mesmo tipo lógico, mesma escala) e tornar toda conversão entre tipos numéricos uma função explícita e nomeada. Porque: conversões implícitas escondem perda de precisão nas fronteiras.
11. **DEVERIA** acumular somas longas de ponto flutuante binário com técnica compensada ou em ordem controlada, ou acumular em decimal/inteiro. Porque: somar valores de magnitudes muito diferentes descarta os pequenos.
12. **DEVERIA** reformular fórmulas com subtração de valores próximos em vez de aumentar a tolerância. Porque: o cancelamento é problema de formulação, e a tolerância mascara em vez de resolver.
13. **DEVERIA** persistir a escala em que o valor foi calculado separadamente do valor exibido, e formatar só na borda. Porque: arredondar para exibir e reaproveitar o valor exibido em cálculo propaga erro.
14. **EVITAR** conversão entre decimal e ponto flutuante binário no meio de um cálculo; se inevitável, converter uma vez, na entrada ou na saída, com a escala definida. Porque: cada ida e volta introduz erro de representação.
15. **EVITAR** tratar a igualdade por valor como igualdade por forma: não use representação textual com zeros à direita como chave de identidade, nem compare cadeias de valores decimais. Porque: 2,1 e 2,10 são o mesmo valor e formas diferentes.
16. **EVITAR** ponto flutuante de 32 bits para qualquer grandeza que deva ser exata acima de 16777216 ou que acumule soma. Porque: o espaçamento entre vizinhos nessa faixa já passa de 1.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Grandeza é contagem de itens discretos (unidades, quantidade, versões) | Inteiro de largura suficiente, com detecção de estouro | Se pode passar de 2^53 − 1 em formato de intercâmbio, cadeia de caracteres |
| Valor monetário com unidade menor fixa e sem frações dessa unidade | Inteiro escalado na menor unidade, com escala no contrato | Se precisa de frações da unidade (preço unitário de milésimos, impostos), decimal exato com escala definida |
| Valor monetário com frações, câmbio ou cálculo intermediário em escala maior | Decimal exato de precisão suficiente; arredonde só no ponto definido | Precisão arbitrária se a faixa for imprevisível |
| Taxa percentual ou fator contratual (juros, alíquota, desconto) | Decimal exato com a escala do contrato; fator como razão decimal | Racional se a razão tem periodicidade e precisa permanecer exata |
| Medida física (comprimento, massa, temperatura, tensão) com incerteza de medição | Ponto flutuante binário, com tolerância relativa ao comparar | Decimal se zeros à direita carregam significado (precisão da medida registrada) |
| Probabilidade, coeficiente de modelo, pontuação, estatística | Ponto flutuante binário | Decimal só se o valor é obrigação contratual |
| Valor passa por formato de intercâmbio lido como ponto flutuante de 64 bits | Cadeia de caracteres para inteiros maiores que 2^53 − 1 e para decimais exatos | Número literal apenas se faixa e precisão cabem em 53 bits e a perda é aceitável |
| Soma ou razão entre inteiros que precisa de resultado exato sem arredondamento | Racional | Decimal com escala escolhida e arredondamento explícito |
| Divisão decimal | Defina escala do resultado e modo de arredondamento antes de dividir | Nunca use a escala padrão da biblioteca sem checar |
| Comparação de ponto flutuante binário com zero | Tolerância absoluta com escala dos dados | Reformule o cálculo |
| Comparação de ponto flutuante binário entre valores não nulos | Tolerância relativa ou em ulps | Tolerância combinada se zero for possível |
| Dois valores decimais com escalas diferentes | Compare por valor (alinhar escala ou comparar numericamente) | Compare por forma só se a escala é parte do dado |
| Resultado inesperado de NaN ou infinito | Rejeite na fronteira e investigue a origem | Se o domínio aceita, modele como ausência explícita, não como número |

> Nota (posição minoritária): parte da literatura defende guardar dinheiro sempre em inteiro na menor unidade, por simplicidade e velocidade, e recusa o decimal flutuante por ser pouco acelerado e pouco suportado. A posição dominante adotada aqui é: inteiro escalado quando a menor unidade é fixa e não há frações; decimal exato quando há frações ou câmbio. Outra posição minoritária recomenda comparação de ponto flutuante só por ulps; a dominante combina tolerância absoluta e relativa porque ulps falham perto de zero.

> Nota (posição minoritária): fontes divergem sobre o nome do épsilon de máquina: 2^-53 (erro relativo máximo com arredondamento ao mais próximo) ou 2^-52 (distância entre 1 e o próximo valor). Use o sentido definido no seu contexto e declare qual.

## Checklist

**Ao planejar**

- [ ] Cada grandeza do domínio foi classificada: contagem, medida física, valor monetário, taxa, identificador numérico, estatística.
- [ ] Cada campo decimal tem precisão, escala e faixa máxima definidas com base no maior valor real e na menor unidade significativa.
- [ ] Foi listado todo ponto em que a grandeza muda de camada ou de formato, e o tipo em cada ponto.
- [ ] Todo inteiro que pode ultrapassar 2^53 − 1 tem formato de transporte em cadeia de caracteres.
- [ ] Foi decidido onde o arredondamento acontece e com qual escala de trabalho (ver [07-arredondamento](./07-arredondamento.md)).
- [ ] Foi decidida a política para NaN, infinito e valor ausente.
- [ ] Foi definida a regra de igualdade para cada tipo (por valor, por forma, com tolerância).

**Ao revisar**

- [ ] Nenhum valor monetário, quantidade contábil ou taxa contratual passa por ponto flutuante binário em nenhuma camada.
- [ ] Toda multiplicação decimal tem escala de resultado planejada; toda divisão decimal define escala e arredondamento.
- [ ] Não há conversão implícita entre decimal, inteiro de 64 bits e ponto flutuante nas fronteiras (banco, serviço, serializador, cliente).
- [ ] Não há comparação de igualdade exata entre resultados de ponto flutuante binário; tolerâncias têm justificativa e tipo (absoluta, relativa, ulps).
- [ ] Aritmética de inteiros em contagem e inteiro escalado detecta estouro ou tem faixa verificada.
- [ ] Entradas externas rejeitam NaN, infinito e valores fora da faixa.
- [ ] Testes cobrem 0,1 + 0,2, o inteiro 2^53 + 1, estouro de inteiro, escala diferente na soma, divisão não terminante e zero com sinal.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Total de fatura difere em um centavo do cálculo manual ou do sistema vizinho | Trocar ponto flutuante binário por decimal exato ou inteiro escalado; definir ponto de arredondamento |
| Identificador de 64 bits chega ao cliente com os últimos dígitos trocados por zeros ou valor vizinho | Transportar como cadeia de caracteres; validar no contrato |
| Teste afirma igualdade exata entre resultados de ponto flutuante binário e falha de forma intermitente | Comparar com tolerância relativa/absoluta, ou usar decimal exato |
| Épsilon fixo universal (por exemplo 1e-9) usado em toda comparação | Escolher tolerância por escala dos dados; combinar absoluta e relativa |
| Valor convertido de decimal para ponto flutuante e de volta numa mesma operação | Manter o tipo decimal de ponta a ponta; converter apenas na borda |
| Somas de milhares de itens divergem conforme a ordem de processamento | Acumular em decimal ou inteiro, ou usar soma compensada com ordem definida |
| Taxa multiplicada por valor monetário perde precisão sem erro | Calcular em escala maior (soma de escalas), arredondar uma vez no ponto definido |
| Divisão decimal produz exceção ou resultado truncado em casos "estranhos" | Definir escala e arredondamento explícitos; testar 1/3 |
| Contador de 32 bits "vira" negativo ou zero | Largura maior, detecção de estouro, alerta |
| Comparação com valor ausente representado por NaN ou zero | Modelar ausência explicitamente (tipo opcional), não por valor sentinela numérico |
| Chaves de mapa ou assinaturas com "2.10" e "2.1" tratadas como distintas | Normalizar escala antes de gerar chave, ou definir que a escala faz parte do dado |
| Campo decimal sem precisão/escala documentadas | Declarar precisão, escala e faixa no esquema e no contrato |
| Soma de valores com escalas diferentes entrega resultado "pequeno demais" | Alinhar escala explicitamente antes de somar; registrar a unidade |
| Subtração de valores quase iguais produz resíduo ou zero falso | Reformular a fórmula; avaliar estabilidade; usar precisão maior no intermediário |

## Exemplo agnóstico

```text
// 1) Representação exata com escala explícita (inteiro escalado)
tipo Valor = { unidades: inteiro64, escala: inteiro }      // valor = unidades × 10^-escala

somar(a, b):
    exigir a.escala == b.escala                           // nunca somar escalas diferentes por acaso
    r = a.unidades + b.unidades
    se estourou(r): falhar("estouro")                     // detecção explícita
    retornar Valor(r, a.escala)

multiplicar(a, b):                                        // escalas somam
    r = a.unidades * b.unidades                           // exigir largura suficiente ou inteiro grande
    retornar Valor(r, a.escala + b.escala)

dividir(a, b, escalaResultado, modo):                     // escala e modo são parâmetros obrigatórios
    // valor = a/b, com o expoente alvo explícito
    exigir b.unidades != 0
    deslocamento = escalaResultado + b.escala - a.escala
    se deslocamento >= 0: n = a.unidades * 10^deslocamento;  d = b.unidades
    senão:                n = a.unidades;                    d = b.unidades * 10^(-deslocamento)
    sinal = sinal(n) * sinal(d)
    (q, r) = quocienteEResto(|n|, |d|)                    // inteiros: o resto não se perde
    retornar Valor(sinal * aplicarModo(q, r, |d|, sinal, modo), escalaResultado)   // compara 2r com |d|

igual(a, b):                                              // igualdade por valor: normaliza a escala
    e = max(a.escala, b.escala)
    retornar a.unidades * 10^(e - a.escala) == b.unidades * 10^(e - b.escala)

// 2) Taxa sobre valor: calcular em escala maior e arredondar uma vez
preco   = Valor(70,  2)          // 0,70
aliquota = Valor(105, 2)         // 1,05
bruto   = multiplicar(preco, aliquota)      // 7350 com escala 4 = 0,7350
final   = dividir(bruto, Valor(1,0), 2, modo_definido)   // reduz para escala 2 em um único ponto

// 3) Comparação de ponto flutuante binário
quase_igual(a, b, tolAbs, tolRel):
    se a == b: retornar verdadeiro                        // inclui infinitos iguais
    se ehNaN(a) ou ehNaN(b): retornar falso
    d = abs(a - b)
    se d <= tolAbs: retornar verdadeiro                   // perto de zero
    retornar d <= tolRel * max(abs(a), abs(b))            // proporcional à magnitude

// 4) Inteiro grande em intercâmbio
serializar(id64): retornar textoDecimal(id64)             // cadeia, não número
ler(campo):       exigir ehCadeiaDecimal(campo); id = converterParaInteiro64(campo)

// 5) Testes mínimos
afirmar(0.1 + 0.2 != 0.3)                                 // em binário
afirmar(igual(somar(Valor(1,1), Valor(2,1)), Valor(3,1))) // 0,1 + 0,2 == 0,3 em escalado
afirmar(lerComoPonto64("9007199254740993") != 9007199254740993)  // 2^53 + 1 se perde
afirmar(igual(Valor(21,1), Valor(210,2)))                 // 2,1 e 2,10 são o mesmo valor
afirmar(dividir(Valor(7350,4), Valor(1,0), 2, METADE_PARA_PAR) == Valor(74,2))   // reduzir escala não trunca
```

## Referências

**Livros**

- Donald E. Knuth, *The Art of Computer Programming, Volume 2: Seminumerical Algorithms*, 3ª ed., cap. 4 "Arithmetic" (aritmética de ponto flutuante, precisão múltipla, aritmética racional) — https://cs.stanford.edu/~knuth/taocp.html (página oficial do autor; abri apenas a lista de edições e traduções, não o texto do capítulo) — (não aberto: citado por conhecimento consolidado) — embasa: existência de aritmética racional e de precisão múltipla como alternativas exatas ao ponto flutuante; todas as regras de comparação e escala vêm confirmadas pelas fontes abertas abaixo.

**Artigos/papers e padrões**

- David Goldberg, "What Every Computer Scientist Should Know About Floating-Point Arithmetic" (1991) — https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html — embasa: binary32/binary64 (p = 24 e 53), erro de representação, épsilon, ulp, cancelamento catastrófico, guard digit, NaN/infinito/zero com sinal/subnormais, comparação por tolerância não ser relação de equivalência, ida e volta decimal–binário.
- RFC 7493, "The I-JSON Message Format", seção 2.2 — https://www.rfc-editor.org/rfc/rfc7493 — embasa: faixa interoperável ±(2^53 − 1) = ±9007199254740991, recomendação de cadeia de caracteres para inteiros de 64 bits e valores de maior magnitude ou precisão.
- RFC 8259, "The JavaScript Object Notation (JSON) Data Interchange Format", seção 6 — https://www.rfc-editor.org/rfc/rfc8259 — embasa: números em base 10 sem limite próprio, interoperabilidade assumindo binary64, NaN e infinito não permitidos.

**Blogs**

- Bruce Dawson, "Comparing Floating Point Numbers, 2012 Edition" (Random ASCII) — https://randomascii.wordpress.com/2012/02/25/comparing-floating-point-numbers-2012-edition/ — embasa: igualdade exata raramente é o que se quer, épsilon absoluto vs relativo vs ulps, falha perto de zero, combinação de tolerâncias, reformular em vez de aumentar épsilon.

**Sites/guias de referência**

- Mike Cowlishaw, "General Decimal Arithmetic Specification" — modelo — https://speleotrove.com/decimal/damodel.html — embasa: coeficiente, expoente, precisão, representações numericamente iguais mas distintas.
- Mike Cowlishaw, "General Decimal Arithmetic Specification" — operações — https://speleotrove.com/decimal/daops.html — embasa: expoente do resultado na soma (mínimo), multiplicação (soma), divisão (expoente ideal), arredondamento à precisão, comparação por valor.
- Mike Cowlishaw, "Decimal Arithmetic FAQ" — https://speleotrove.com/decimal/decifaq1.html — embasa: por que decimal para dinheiro, erro sistemático de imposto em binário, zeros à direita significativos.
- The Floating-Point Guide, "Basic Answers" — https://floating-point-gui.de/basic/ — embasa: por que 0,1 não é representável em binário, erro presente na leitura do literal, inteiros em menor unidade como alternativa.
- The Floating-Point Guide, "Exact Types" — https://floating-point-gui.de/formats/exact/ — embasa: decimal de precisão limitada e arbitrária, racionais, custos de memória e desempenho.
