---
assunto: tempo-dinheiro-e-identificadores
topico: modelagem-de-dinheiro
resumo: "Dinheiro como objeto de valor imutável (quantia + moeda), em unidade mínima inteira, com alocação por maior resto que conserva o total."
quando_ler: "ao modelar qualquer valor monetário (preço, saldo, imposto, desconto, rateio), ao definir colunas ou campos de quantia e moeda, ou ao dividir um total entre partes"
relacionados: [tempo-dinheiro-e-identificadores/06-representacao-numerica-e-precisao-decimal, tempo-dinheiro-e-identificadores/07-arredondamento, tempo-dinheiro-e-identificadores/09-multiplas-moedas-e-cambio, tempo-dinheiro-e-identificadores/18-formatacao-e-interpretacao-por-locale, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, banco-de-dados/05-modelagem-fisica-e-tipos-de-dados, apis-e-contratos, componentes-comuns-de-produto]
---
# Modelagem de dinheiro: valor, moeda e alocação

## Conceitos

**Dinheiro é um objeto de valor composto de quantia e moeda.** Uma quantia sem moeda não tem significado: "100" pode ser cem unidades inteiras de uma moeda ou cem unidades mínimas de outra. Linguagens e bancos de dados costumam não oferecer um tipo monetário de primeira classe; por isso o sistema deve criar um. Objeto de valor significa: igualdade por conteúdo (mesma quantia e mesma moeda), imutabilidade (toda operação devolve um novo valor) e ausência de identidade própria.

**Unidade mínima (minor unit).** Toda moeda tem uma menor fração prática de conta. Representa-se a quantia como um inteiro de unidades mínimas (centavos, por exemplo) mais o código da moeda. O número de casas decimais (o expoente, `exp`) pertence à moeda, não ao sistema:

| Expoente | Significado | Exemplos de moedas (códigos do padrão de moedas) |
|---|---|---|
| 0 | sem fração prática | JPY, KRW, CLP, ISK |
| 2 | centésimos (caso mais comum) | USD, EUR, GBP, BRL |
| 3 | milésimos | BHD, KWD, OMR, JOD |
| 4 | quatro casas (casos raros, em geral códigos de fundos ou de unidade de conta) | CLF |

Particularidades do padrão de códigos de moeda: algumas moedas têm subunidade não decimal (razão 5:1) mas são catalogadas com expoente 2 e a subunidade quase não é usada; algumas moedas têm expoente 0 porque a fração tem valor desprezível; moedas históricas mudaram de expoente ao longo do tempo (uma passou de 3 para 2, outra de 0 para 2); metais preciosos e unidades de conta não têm expoente definido. Os dados de formatação do repositório de localização reaproveitam o expoente do padrão, mas admitem desvio onde a prática difere, e acrescentam um número de casas e um incremento de arredondamento específicos para dinheiro em espécie (por exemplo, não existir moeda física menor que cinco unidades mínimas). Portanto há três perguntas distintas e que não se confundem: quantas casas a moeda tem contabilmente, quantas se exibem, e qual o incremento de arredondamento em espécie.

**Duas representações.**

- **Inteiro em unidade mínima**: `{ minor: 12345, currency: "USD" }` significa 123,45. Aritmética exata para soma, subtração e multiplicação por inteiro. Exige conhecer o expoente para exibir e para converter de/para decimal.
- **Decimal exato** (de precisão arbitrária ou de ponto fixo com escala suficiente): `{ amount: "123.45", currency: "USD" }`. Não impõe a unidade mínima da moeda, o que é útil para preços unitários e cálculos intermediários, mas permite valores que não existem na moeda (123,456 dólares como saldo).
- **Binário de ponto flutuante** não representa 0,1 exatamente e acumula erro. Nunca serve como representação de dinheiro. Detalhes de tipos numéricos em [06-representacao-numerica-e-precisao-decimal](./06-representacao-numerica-e-precisao-decimal.md).

**Alocação (rateio).** Dividir um total em partes proporcionais a pesos sem criar nem perder unidade mínima. O resto inevitável é distribuído em unidades mínimas inteiras. O contrato é: soma das partes == total, exatamente.

**Pontos de arredondamento.** Dinheiro em unidade mínima inteira só existe depois de um arredondamento; antes dele existem frações. Modos e momento de arredondar estão em [07-arredondamento](./07-arredondamento.md); aqui só se trata de como o tipo Dinheiro se relaciona com isso.

## Regras

1. **DEVE** representar dinheiro como tipo próprio (quantia + moeda), imutável e com igualdade por conteúdo, em todas as camadas de domínio. Porque: quantia solta perde a moeda, convida a somar moedas diferentes e espalha arredondamento pelo código.
2. **DEVE** guardar a moeda junto com a quantia em todo lugar onde a quantia existe: variável, coluna, mensagem, arquivo. Porque: separar os dois permite que a moeda se perca, seja assumida por padrão ou seja trocada sem a quantia.
3. **DEVE** representar quantias contábeis (saldo, valor de lançamento, total, valor cobrado) como inteiro de unidades mínimas ou decimal exato com escala igual ao expoente da moeda. Porque: aritmética exata e verificável; nunca ponto flutuante binário.
4. **DEVE** obter o expoente da moeda de uma tabela de moedas versionada (código, expoente, vigência), nunca de constante `2` espalhada pelo código. Porque: há moedas com 0, 3 e 4 casas, e o expoente de uma moeda pode mudar ao longo do tempo.
5. **DEVE** recusar somar, subtrair ou comparar (ordem) valores de moedas diferentes, falhando de forma explícita. Porque: a operação não tem sentido sem taxa; a conversão é uma operação distinta e declarada ([09-multiplas-moedas-e-cambio](./09-multiplas-moedas-e-cambio.md)).
6. **DEVE** tratar igualdade entre moedas diferentes como falsa (não como erro e não como "valores numéricos iguais"). Porque: 1 unidade de uma moeda não é igual a 1 de outra, e uma coleção com chave monetária não pode quebrar.
7. **DEVE** implementar alocação como operação do tipo Dinheiro (ou função de biblioteca testada) que recebe o total e uma lista de pesos inteiros ou razões, e devolve uma lista de partes cuja soma é igual ao total. Porque: dividir e arredondar parte a parte perde ou cria unidades.
8. **DEVE** definir regra determinística de distribuição do resto, incluindo desempate (por índice da parte, por ordem de pesos ou por regra de negócio documentada). Porque: ordenações instáveis geram resultados diferentes em execuções diferentes e rateios que não se reproduzem.
9. **DEVE** tornar a divisão "pura" (`dividir(total, n)`) um caso particular de alocação com pesos iguais, devolvendo n partes que somam o total, nunca um único valor arredondado. Porque: uma divisão que devolve um valor perde o resto; o resto precisa ter dono.
10. **DEVE** converter o valor para unidade mínima em um único ponto do cálculo, com modo de arredondamento explícito, e nomear esse ponto. Porque: arredondamentos intermediários espalhados geram divergência entre totais e somas de linhas.
11. **DEVE** calcular percentuais, descontos, juros e impostos em precisão estendida (decimal exato ou inteiros escalados) e arredondar uma vez no fim da conta definida pela regra de negócio, ou então por linha, mas nunca de forma mista sem regra. Porque: a política escolhida (por linha ou sobre o total) muda o resultado e precisa ser a mesma na tela, na nota e no razão.
12. **DEVE** garantir que, quando um imposto ou desconto é calculado por item e também apresentado como total, a soma dos itens seja o total apresentado; se a regra fiscal ou comercial exigir cálculo sobre o total, o resíduo é alocado de volta nos itens. Porque: documento cuja soma de linhas difere do total é rejeitado por clientes e auditorias.
13. **DEVE** representar preço unitário com mais casas que a unidade mínima da moeda (combustível, energia, ações, consumo de API) como tipo distinto de Dinheiro (Preço unitário: decimal exato com escala própria + moeda + unidade de medida). O valor monetário final é `unidade × quantidade` arredondado uma vez para a unidade mínima. Porque: forçar o preço a caber na unidade mínima introduz erro sistemático; permitir escala livre em Dinheiro quebra a invariante de unidade mínima.
14. **DEVE** definir explicitamente o sinal: valores negativos (estornos, créditos, saldos devedores) e zero são válidos no tipo, e a validade por campo (somente positivo, não negativo) é regra do domínio e não do tipo. Porque: o tipo base precisa servir a débito e crédito; a restrição é do campo.
15. **DEVE** definir em que direção cada operação arredonda valores negativos (para zero, para longe de zero, para baixo) e testar com sinais. Porque: "arredondar para baixo" tem dois sentidos em negativos e divergem em 1 unidade.
16. **DEVE** transportar e persistir dinheiro como par (quantia, código de moeda). Na quantia, usar inteiro em unidade mínima ou texto decimal; nunca número JSON ou coluna de ponto flutuante. O código de moeda é texto maiúsculo de três letras do padrão de códigos de moeda (ou código declarado em extensão). Porque: números de ponto flutuante em serializadores perdem precisão silenciosamente; o par precisa ser autoexplicativo.
17. **DEVE** validar na borda: código de moeda conhecido, forma sintática da quantia (sinal opcional, dígitos, parte fracionária opcional), número de casas fracionárias menor ou igual ao expoente da moeda, faixa máxima. Porque: dados externos não são confiáveis, e "1.234" em moeda de duas casas é erro, não valor.
18. **DEVE** escolher na API e no banco uma única convenção de representação da quantia e documentá-la (ver [APIs e contratos](../apis-e-contratos/) e [modelagem física e tipos](../banco-de-dados/05-modelagem-fisica-e-tipos-de-dados.md)). Porque: duas convenções convivendo geram erros de fator 100.
19. **DEVERIA** nomear campos com a unidade ao usar inteiro (`valor_em_unidade_minima`) ou usar o tipo Dinheiro até a borda. Porque: um campo `valor = 1000` é ambíguo entre 10,00 e 1000,00.
20. **DEVERIA** limitar a exibição (formatação por locale, símbolo, separadores) à camada de apresentação ([18-formatacao-e-interpretacao-por-locale](./18-formatacao-e-interpretacao-por-locale.md)); o tipo Dinheiro não formata para humanos em regra de negócio. Porque: formatação depende do usuário e do idioma; o valor, não.
21. **DEVERIA** oferecer as operações mínimas do tipo: soma, subtração, negação, multiplicação por inteiro e por decimal exato com arredondamento explícito, comparação, alocação, `ehZero`, `ehNegativo`, e fábrica a partir de unidade mínima e a partir de decimal com arredondamento nomeado. Porque: API pequena e fechada evita que chamadores reconstruam aritmética com erros.
22. **DEVERIA** acrescentar a moeda "inexistente" ou "sem moeda" apenas como caso explícito (por exemplo, pontos de fidelidade como moeda própria com expoente declarado), nunca como `null`. Porque: um tipo com moeda nula reintroduz o número solto.
23. **EVITAR** guardar apenas inteiros em unidade mínima sem guardar o expoente ou a versão da tabela quando valores históricos precisam ser reinterpretados. Porque: se o expoente da moeda mudar, os inteiros antigos mudam de significado sem que o dado mude.
24. **EVITAR** `dividir(total, n)` que arredonda cada parte igualmente e descarta a diferença. Porque: perde ou cria unidades mínimas.
25. **EVITAR** ordenar monetários de moedas diferentes ou agregá-los em uma soma única sem conversão declarada. Porque: o total não tem unidade; relatórios multimoeda somam por moeda ou convertem com taxa registrada.
26. **EVITAR** usar tipos "monetários" específicos de um motor de banco de dados cuja escala ou arredondamento dependem de configuração regional. Porque: o resultado muda com a configuração; prefira inteiro ou decimal exato com escala declarada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O sistema tem uma ou poucas moedas, quantias sempre na unidade mínima, aritmética de soma, subtração e rateio | Inteiro em unidade mínima + moeda | Decimal exato com escala da moeda |
| Há cálculo de preço unitário com muitas casas, taxas, juros compostos ou câmbio | Decimal exato nas contas, arredondar uma vez para unidade mínima ao produzir Dinheiro | Inteiro escalado com escala explícita no tipo de preço |
| Moedas de 0, 2 e 3 casas coexistem | Guardar expoente por moeda em tabela de referência; todo Dinheiro consulta a tabela | Nunca fixar 2 casas |
| Quantia precisa trafegar entre sistemas heterogêneos | Texto decimal (`"123.45"`) ou inteiro em unidade mínima, com código da moeda em campo irmão | Número de ponto flutuante: proibido |
| Inteiro em unidade mínima vai para um cliente cujo inteiro nativo tem 53 bits de precisão | Trafegar como texto ou limitar a faixa máxima | Aceitar inteiros de 64 bits no contrato |
| Total precisa ser repartido entre partes | Alocação por maior resto com desempate determinístico | Resto para a última parte só se a regra de negócio exigir e estiver documentada |
| Pesos são percentuais com casas (33,33 / 33,33 / 33,34) | Converter pesos para inteiros na mesma escala e alocar | Usar o decimal arredondado como peso pode perder o resto: validar que pesos somam o esperado |
| Imposto por linha e total de nota | Seguir a regra fiscal do domínio; se por linha, total = soma das linhas; se por total, alocar o imposto de volta nas linhas | Não calcular os dois caminhos e deixar divergir |
| Desconto percentual sobre pedido com várias linhas | Alocar o desconto total entre as linhas proporcionalmente ao valor de cada uma | Descontar cada linha e arredondar separado só se a regra de negócio assim definir |
| Parcelamento em N parcelas | Alocação com pesos iguais; a política de onde cai o resto (primeira ou última parcela) é regra de negócio | Dividir e arredondar: soma das parcelas difere do total |
| Moeda de dinheiro em espécie com incremento maior que a unidade mínima | Arredondar para o incremento de espécie apenas no ato do pagamento em espécie e registrar a diferença | Não aplicar incremento em contas e razão |
| Valor negativo permitido? | Tipo permite; o campo restringe | Não criar tipo "valor positivo" sem necessidade |

> Nota (posição minoritária): parte dos autores defende decimal exato como única representação, por ser mais natural para taxas e para preços unitários, e porque inteiro em unidade mínima obriga a conhecer o expoente em toda borda. A posição dominante em sistemas de pagamento e de contabilidade é inteiro em unidade mínima com moeda, porque soma e rateio ficam sem arredondamento e a comparação é trivial. Ambas são corretas desde que a escala esteja explícita e o arredondamento tenha ponto único.

> Nota (posição minoritária): a alocação por maior resto é a mais difundida, mas outros critérios de distribuição do resto existem (dar o resto à primeira parte, à última parte, ou parte por parte em ordem rotativa). Todos conservam o total; o que muda é quem recebe a unidade extra. A escolha é de negócio e deve ser documentada.

## Checklist

**Ao planejar**

- [ ] Existe um tipo Dinheiro (quantia + moeda) imutável usado desde a borda até a persistência.
- [ ] A convenção de representação (inteiro em unidade mínima ou texto decimal) está escolhida e documentada para API, mensagens e banco.
- [ ] A tabela de moedas com expoente e vigência existe; não há constante `2` espalhada.
- [ ] Está definido onde cada cálculo é arredondado e com qual modo ([07-arredondamento](./07-arredondamento.md)).
- [ ] Está definida a política de rateio: critério de distribuição do resto e desempate.
- [ ] Está definida a política de impostos e descontos: por linha ou sobre o total, e como a soma das linhas fecha com o total.
- [ ] Preços unitários com mais casas que a moeda têm tipo próprio e unidade de medida.
- [ ] Faixas máximas e mínimas, e valores negativos permitidos por campo, estão definidos.
- [ ] Relatórios multimoeda têm regra: somar por moeda ou converter com taxa registrada ([09-multiplas-moedas-e-cambio](./09-multiplas-moedas-e-cambio.md)).

**Ao revisar**

- [ ] Nenhum campo monetário usa ponto flutuante binário em código, esquema, serialização ou planilha.
- [ ] Nenhuma coluna ou campo de quantia existe sem coluna ou campo de moeda.
- [ ] Soma, subtração e comparação entre moedas diferentes falham explicitamente.
- [ ] Toda divisão em partes usa alocação; testes de propriedade confirmam soma das partes == total para totais positivos, zero e negativos e para listas de pesos de tamanhos variados.
- [ ] O desempate do resto é determinístico (não depende de ordenação instável).
- [ ] Nenhum arredondamento intermediário escondido (multiplicar por 0,1 e arredondar em cada passo).
- [ ] O número de casas fracionárias aceito na entrada é validado contra o expoente da moeda.
- [ ] A quantia em texto ou inteiro foi testada com moedas de 0, 2 e 3 casas.
- [ ] O contrato não deixa inteiro de 64 bits chegar a cliente que o corrompe.
- [ ] Formatação por locale está só na apresentação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| `valor: float` ou `double` em modelo, coluna ou JSON | Inteiro em unidade mínima ou decimal exato; corrigir serialização |
| Coluna `valor` sem coluna `moeda`; moeda "implícita" por tenant ou país | Par obrigatório, com restrição de nulidade e de domínio |
| Constante `* 100` e `/ 100` espalhada | Tipo Dinheiro com expoente da tabela de moedas |
| Total ≠ soma das parcelas em centavos; "sobrou 0,01" | Alocação por maior resto com desempate determinístico |
| `valor / n` arredondado e multiplicado por n | Alocação com pesos iguais |
| Soma de linhas arredondadas difere do total arredondado | Definir política (por linha ou sobre o total) e alocar o resíduo |
| Imposto calculado em dois lugares com arredondamentos diferentes | Um único ponto de cálculo e arredondamento |
| `preço * quantidade` com preço já arredondado para duas casas em item de preço unitário fracionado | Preço unitário em decimal exato; arredondar uma vez ao final |
| Soma de valores de moedas diferentes em um relatório | Agregar por moeda ou converter com taxa registrada |
| Igualdade de Dinheiro compara só a quantia | Igualdade por quantia e moeda |
| Valor negativo rejeitado no tipo, impedindo estorno | Restringir no campo, não no tipo |
| Inteiro em unidade mínima serializado como número em cliente com 53 bits | Texto ou faixa máxima declarada |
| Moeda de 0 casas exibida com `.00` ou entrada "1.000" lida como mil | Expoente por moeda e validação de entrada por locale ([18-formatacao-e-interpretacao-por-locale](./18-formatacao-e-interpretacao-por-locale.md)) |
| Moeda nula ou string vazia aceita como "sem moeda" | Moeda explícita e obrigatória; casos sem moeda modelados como unidade própria |
| Tabela de moedas apagada ou expoente editado para uma moeda com dados históricos | Versionar o expoente por vigência; migrar valores com plano explícito |

## Exemplo agnóstico

Tipo (pseudocódigo), com quantia inteira em unidade mínima:

```
tipo Dinheiro (imutável):
    minor: inteiro           // unidade mínima
    moeda: CodigoMoeda       // texto de 3 letras validado

    igual(a, b):   a.minor == b.minor E a.moeda == b.moeda

    somar(a, b):
        exigir a.moeda == b.moeda   senão erro MoedasDiferentes
        retornar Dinheiro(a.minor + b.minor, a.moeda)

    // multiplicar por inteiro: exato
    vezes_inteiro(a, k): Dinheiro(a.minor * k, a.moeda)

    // multiplicar por fração: converte e arredonda uma vez, com modo nomeado
    vezes_razao(a, num, den, modo):
        retornar Dinheiro(arredondar_razao(a.minor * num, den, modo), a.moeda)
```

Alocação por maior resto (pesos inteiros, total em unidade mínima, `total >= 0`):

```
alocar(total: Dinheiro, pesos: lista de inteiros >= 0) -> lista de Dinheiro:
    exigir pesos não vazia E soma(pesos) > 0
    S    = soma(pesos)
    base = []          // parte inteira de cada cota
    resto = []         // resto da divisão de cada cota
    para i, p em pesos:
        (q, r) = divmod(total.minor * p, S)    // inteiros, sem arredondar
        base[i]  = q
        resto[i] = r
    sobra = total.minor - soma(base)           // 0 <= sobra < tamanho(pesos)
    // ordena índices por resto decrescente; empate pelo menor índice
    ordem = ordenar_indices(por resto decrescente, depois índice crescente)
    para k de 0 até sobra - 1:
        base[ordem[k]] += 1
    retornar [Dinheiro(b, total.moeda) para b em base]

invariante: soma(alocar(t, w)) == t     // por construção
```

Exemplo numérico (unidade mínima): total 100, pesos [1, 1, 1] → quocientes [33, 33, 33], restos [1, 1, 1], sobra 1 → resultado [34, 33, 33]. Total 5, pesos [70, 30] → cotas 3,5 e 1,5 → quocientes [3, 1], restos [50, 50], sobra 1; com desempate pelo índice menor → [4, 1]; com desempate inverso → [3, 2]. Ambos somam 5, e a ordem dos pesos altera quem recebe a unidade: por isso o desempate é regra, não detalhe.

Total negativo: alocar o valor absoluto e reaplicar o sinal às partes (ou usar divisão por piso e distribuir a sobra de forma equivalente), e testar a propriedade com totais negativos. Pesos zero devem receber parte zero; um peso zero nunca recebe sobra (testar com resto igual a zero).

Preço unitário (tipo distinto):

```
tipo PrecoUnitario (imutável):
    valor:  decimal_exato    // ex.: 1.2345 por litro
    moeda:  CodigoMoeda
    unidade: UnidadeMedida

total(preco, quantidade_decimal, modo) -> Dinheiro:
    bruto = preco.valor * quantidade_decimal      // decimal exato
    retornar Dinheiro(arredondar_para_unidade_minima(bruto, preco.moeda, modo), preco.moeda)
```

Imposto sobre nota com linhas (política "sobre o total"):

```
imposto_total  = arredondar(base_total * aliquota, modo)             // um arredondamento
imposto_linhas = alocar(imposto_total, [valor_linha_1, ..., valor_linha_n])
exigir soma(imposto_linhas) == imposto_total
```

Esquema de persistência neutro:

```
tabela lancamento
    id
    valor_em_unidade_minima  inteiro de 64 bits, pode ser negativo
    moeda                    texto(3), restrição: pertence à tabela de moedas
tabela moeda
    codigo, expoente, vigente_de, vigente_ate
```

Transporte neutro:

```
{ "valor": "12345", "moeda": "USD" }        // unidade mínima como texto
{ "valor": "123.45", "moeda": "USD" }       // decimal como texto, casas <= expoente
```

## Referências

**Livros**

- Martin Fowler (com Rice, Foemmel, Hieatt, Mee, Stafford), *Patterns of Enterprise Application Architecture*, cap. 18 (Base Patterns), padrão Money (representação de valor monetário como quantia e moeda, operação de alocação sem perda de arredondamento) — https://martinfowler.com/eaaCatalog/money.html (abri a página do padrão no catálogo; ela descreve o problema e aponta ao capítulo 18) e https://martinfowler.com/books/eaa.html (página oficial do livro; sem trecho do capítulo) (não aberto: citado por conhecimento consolidado) — embasa: tipo Dinheiro como classe própria, alocação na própria classe, risco de mistura de moedas e perda por arredondamento; confirmado por Fowler (catálogo), pelo texto da especificação de moeda de W3C e pelas fontes abertas abaixo.
- Eric Evans, *Domain-Driven Design*, cap. 5 (Value Objects) e Martin Fowler, *Analysis Patterns*, padrão Quantity (quantia + unidade) — (não aberto: citado por conhecimento consolidado) — embasa: conceito de objeto de valor e da quantidade como par (quantia, unidade); confirmado pelo artigo de Fowler sobre Value Object, aberto abaixo.

**Artigos/papers**

- Betterment Engineering, "A Functional Approach to Penny-Precise Allocation" — https://www.betterment.com/engineering/penny-precise-allocation-functions — embasa: método do maior resto em aritmética inteira, conservação do total, observação de que empates na ordenação precisam de desempate determinístico.

**Blogs**

- Martin Fowler, bliki "Value Object" — https://martinfowler.com/bliki/ValueObject.html — embasa: igualdade por valor, imutabilidade como defesa contra aliasing, dinheiro como exemplo canônico de objeto de valor.
- Jobsity, "What Financial Software, Martin Fowler, Uncle Bob, & Alexander Hamilton Have in Common" — https://www.jobsity.com/blog/what-financial-software-martin-fowler-uncle-bob-alexander-hamilton-have-in-common — embasa: resumo secundário da alocação com maior resto de Hamilton sobre cotas em unidade mínima (o autor declara não ter lido o livro; usada só como confirmação).

**Sites/guias de referência**

- W3C, Payment Request API, tipo PaymentCurrencyAmount — https://www.w3.org/TR/payment-request/#dom-paymentcurrencyamount — embasa: par (moeda, valor) com valor em texto decimal, código de moeda de três letras maiúsculas, expressão regular do valor (`^-?[0-9]+(\.[0-9]+)?$`), exemplo de moeda de três casas, e que a validação não normaliza casas.
- Unicode CLDR, UTS #35 Part 3 (Numbers), seção de dados suplementares de moeda — https://www.unicode.org/reports/tr35/tr35-numbers.html — embasa: número de casas e incremento de arredondamento por moeda, valores específicos para espécie, derivação a partir do expoente do padrão de moedas com desvios admitidos, vigência por datas.
- Wikipedia, "ISO 4217" — https://en.wikipedia.org/wiki/ISO_4217 — embasa: coluna de expoente (0, 2, 3, 4 casas), moedas com subunidade não decimal catalogadas como 2, mudanças históricas de expoente, códigos de fundos e de metais sem expoente.
- SIX Group, páginas de dados do padrão ISO 4217 — https://www.six-group.com/en/products-services/financial-information/market-reference-data/data-standards.html — embasa: o padrão é mantido por uma agência de manutenção que publica as listas de moedas e de fundos com o expoente.
- JCP, JSR 354 "Money and Currency API" — https://jcp.org/en/jsr/detail?id=354 — embasa: justificativa de um tipo próprio para moeda e valor monetário, núcleo imutável, aritmética e conversão como operações distintas.
