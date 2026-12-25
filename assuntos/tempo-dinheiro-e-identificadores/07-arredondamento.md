---
assunto: tempo-dinheiro-e-identificadores
topico: arredondamento
resumo: "Modos de arredondamento e seu viés, onde arredondar na cadeia de cálculo, precisão intermediária, arredondamento para incrementos e reprodutibilidade entre componentes."
quando_ler: "ao implementar qualquer cálculo monetário ou fiscal com casas decimais limitadas, ao somar linhas de documento, ou quando dois componentes divergem em um centavo"
relacionados: [tempo-dinheiro-e-identificadores/06-representacao-numerica-e-precisao-decimal, tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro, tempo-dinheiro-e-identificadores/09-multiplas-moedas-e-cambio, tempo-dinheiro-e-identificadores/18-formatacao-e-interpretacao-por-locale, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha]
---
# Arredondamento: modos, momento e erro acumulado

## Conceitos

**Arredondar** é substituir um valor por outro de um conjunto discreto (múltiplos de um incremento, por exemplo 0,01) segundo uma regra. Todo arredondamento descarta informação e introduz um erro de no máximo um incremento (modos direcionados) ou meio incremento (modos para o mais próximo). O problema de engenharia não é o erro de uma operação, e sim três coisas: o **viés** do modo escolhido quando aplicado milhões de vezes, o **ponto da cadeia** em que se arredonda, e a **reprodutibilidade** do mesmo cálculo em componentes diferentes.

**Representação versus arredondamento.** Este tópico assume valores já representados em decimal exato (ver [06-representacao-numerica-e-precisao-decimal](./06-representacao-numerica-e-precisao-decimal.md)). Com binário de ponto flutuante, o valor 0,125 é exato, mas 0,1 e 2,675 não são, então "empate" e "abaixo da metade" são decididos por um erro de representação invisível. Nenhum modo de arredondamento corrige isso.

### Modos

Notação: x é o valor, o resultado é um múltiplo do incremento. "Empate" é o caso em que a parte descartada é exatamente metade do incremento.

| Modo | Regra | 23,5 | -23,5 | 24,5 | Viés |
|---|---|---|---|---|---|
| Truncamento (para zero) | descarta o resto | 23 | -23 | 24 | sempre para zero: simétrico em sinal, mas subestima módulo |
| Piso (para −∞) | menor múltiplo ≤ x | 23 | -24 | 24 | sempre para baixo |
| Teto (para +∞) | menor múltiplo ≥ x | 24 | -23 | 25 | sempre para cima |
| Para longe de zero | sobe o módulo se houver resto | 24 | -24 | 25 | sempre para longe de zero |
| Mais próximo, empate para longe de zero (comercial, "metade para cima" no uso comum) | ≥ metade sobe o módulo | 24 | -24 | 25 | leve, para longe de zero, só nos empates |
| Mais próximo, empate para cima (+∞) | empate vai para +∞ | 24 | -23 | 25 | leve, para cima, e assimétrico em sinal |
| Mais próximo, empate para baixo ou para zero | empate desce | 23 | -23 ou -24 | 24 | leve, para baixo |
| Mais próximo, empate para par (bancário) | empate vai ao vizinho par | 24 | -24 | 24 | sem viés se os últimos dígitos forem equiprováveis |
| Mais próximo, empate para ímpar | empate vai ao vizinho ímpar | 23 | -23 | 25 | idem, favorece ímpares |
| Estocástico | sobe com probabilidade igual à fração | varia | varia | varia | sem viés em média; não determinístico |
| Empate alternado ou aleatório | empates alternam ou sorteiam | varia | varia | varia | praticamente nenhum |

Observações operacionais:

- **"Metade para cima" é ambíguo.** Há duas leituras: empate em direção a +∞ e empate para longe de zero. Divergem em negativos. Especificar sempre pelo nome completo e com exemplo negativo.
- **Modos direcionados acumulam erro de forma sistemática.** Um índice recalculado a cada operação com truncamento deriva continuamente: um caso documentado viu um índice de bolsa cair de 1000 para cerca de 520 em quase dois anos, enquanto o arredondamento para o mais próximo teria dado cerca de 1098,9.
- **O viés do empate só importa quando empates são frequentes.** Com valores de duas casas arredondados a zero casa, empates são ~1% das entradas; com entradas de uma casa arredondadas a zero casa, são ~10%. Dados com poucas casas (preços redondos, quantidades inteiras multiplicadas por percentuais "redondos") têm muito mais empates do que dados contínuos.
- **Par/ímpar não é neutro com dados enviesados.** Empate para par elimina viés só se o dígito retido for par e ímpar com a mesma frequência. Valores sempre terminados em ímpar ou par (preços com final fixo) reintroduzem viés.
- **Decimal normativo.** O padrão de aritmética de ponto flutuante define cinco regras: duas para o mais próximo (empate para par, obrigatório e padrão em binário; empate para longe de zero, exigido só em decimal) e três direcionadas (para zero, +∞, −∞). A especificação de aritmética decimal geral define oito: teto, para zero (down), piso, metade para baixo, metade para par, metade para cima (empate para longe de zero), para longe de zero (up) e uma variante que só incrementa se o dígito arredondado for 0 ou 5.

### Onde arredondar na cadeia de cálculo

Arredondamento **não comuta** com soma nem com multiplicação:

- `round(a) + round(b) ≠ round(a + b)` em geral. Exemplo com incremento 0,01: a = 0,004 e b = 0,004; soma dos arredondados = 0,00, arredondado da soma = 0,01. Com três itens de 0,005 cada em metade para longe de zero: 0,03 contra 0,02 (round(0,015)).
- `round(preço × quantidade × taxa)` difere de `round(round(preço × taxa) × quantidade)`.
- Um documento com N linhas e T tributos calculados em separado pode diferir em até aproximadamente N × T × meio incremento entre "imposto por linha, somado" e "imposto sobre a soma das bases". Um provedor de conformidade fiscal cita diferença de até 3 centavos em fatura de três itens, com três tributos por item (estadual, local e distrital), e discrepâncias maiores por período com várias jurisdições. Ambos os métodos são tratados como corretos quando permitidos pela norma aplicável; o que é erro é misturá-los ou não registrar qual foi usado.

Estratégias reconhecidas:

| Estratégia | Como | Propriedade |
|---|---|---|
| Por linha | arredonda cada linha, soma as linhas arredondadas | total = soma do que está impresso; imposto agregado pode divergir do imposto sobre o total |
| Por total (por agrupamento) | soma valores exatos, arredonda uma vez por grupo (por exemplo por alíquota) | menos erro agregado; linhas impressas podem não somar ao total |
| Híbrido com ajuste | calcula exato, arredonda por linha e leva a diferença acumulada para a linha seguinte (difusão de erro: arredonda a soma acumulada e toma diferenças) | linhas somam ao total e o total é o arredondado da soma exata; uma linha pode divergir 1 incremento do seu valor isolado |
| Por unidade, depois multiplica | arredonda o preço unitário e multiplica pela quantidade | resultado previsível para o cliente; erro cresce linearmente com a quantidade |

A regra de ouro: **o que está impresso deve somar ao que está impresso** (invariante de reconciliação), e a escolha da estratégia vem de norma, contrato ou do documento do parceiro que é a referência. Quando se precisa reproduzir a fatura de um terceiro, usa-se o método dele.

### Precisão intermediária

- Cada arredondamento intermediário injeta erro de até meio incremento; N encadeados podem somar até N/2 incrementos no pior caso (erro cresce linearmente nos direcionados e como raiz de N em média nos de empate neutro).
- **Manter mais casas internamente que as exibidas.** Prática estável: carregar valores intermediários com precisão exata ou com casas suficientes (por exemplo 4 a 8 casas além da menor unidade, ou aritmética de precisão arbitrária) e arredondar **uma vez**, no ponto de efeito de negócio.
- **Dígitos de guarda.** Para arredondar corretamente o resultado de uma operação, a aritmética precisa de dígitos além da precisão alvo e de informação sobre o resto (zero, exatamente metade, acima ou abaixo da metade). A especificação decimal citada observa que resultados intermediários de até o dobro da precisão atual bastam para os modos exigidos. Consequência prática: multiplicar e dividir em precisão maior do que a final, arredondar depois.
- **Dupla arredondagem é um defeito.** Arredondar para p1 casas e depois para p2 < p1 não equivale a arredondar direto para p2 (exceto nos modos direcionados). Exemplo, empate para par: 9,46 → 9,5 → 10, mas direto dá 9. Tribunais já condenaram seguradoras por arredondar prêmios duas vezes. Variante de contenção quando é inevitável: arredondar para "ímpar sticky" no passo intermediário (marcar inexato) para não fabricar empates.
- **Divisão.** O resto relevante para arredondar tem três estados (zero, exatamente metade, acima ou abaixo). Dividir com quociente truncado e perder o resto é a origem de empates falsos.

### Arredondamento é regra de negócio ou legal

O modo, o incremento e o ponto de aplicação são **decisões de domínio**, não detalhes de biblioteca. Impostos, tarifas reguladas, juros, rateios contratuais e prêmios costumam ter regra escrita em norma ou contrato (por exemplo "truncar na terceira casa", "arredondar para cima ao centavo", "arredondamento por nota fiscal"). Essa regra deve ser identificada, referenciada pelo nome da fonte e versionada, porque muda com vigência.

### Incrementos

- **Casas por moeda.** Cada moeda tem um número padrão de casas decimais (0, 2, 3 ou mais). É dado de configuração por moeda, não constante global.
- **Arredondamento de caixa (cash rounding).** Algumas moedas não têm a menor moeda circulante igual à menor unidade contábil; pagamento em espécie arredonda para múltiplo (por exemplo 0,05 ou 50). Isso vale **só para o valor a pagar em espécie**; o valor contábil permanece na unidade mínima e a diferença vira lançamento explícito de arredondamento. Pagamento eletrônico não usa o incremento de caixa.
- **Múltiplo genérico.** `round_to_multiple(x, m) = round(x / m) × m`, com a divisão exata em decimal. Vale para múltiplo de caixa de embarque, de lote, de unidade mínima de venda. Usar a mesma função para casas decimais (m = 10^-n) e para múltiplos arbitrários.
- **Modo por finalidade.** Preço de venda pode usar para cima ou o mais próximo; quantidade a comprar por múltiplo de embalagem costuma usar teto; tributos usam o que a norma manda.

### Exibição versus armazenamento

- O valor **armazenado** e usado em cálculo é a fonte da verdade; o **exibido** é uma projeção com menos casas. Exibir arredondado e calcular com o valor completo produz totais que "não batem" visualmente. Ou se exibe a precisão suficiente, ou se arredonda **de fato** o valor no ponto definido pela regra de negócio e armazena o arredondado, tornando o impresso igual ao calculado.
- A formatação (separadores, símbolo) é outro assunto: ver [18-formatacao-e-interpretacao-por-locale](./18-formatacao-e-interpretacao-por-locale.md). A camada de formatação **não** deve decidir o modo de arredondamento do negócio; ela só mostra o que recebeu, e quando precisa reduzir casas deve usar o mesmo modo definido no domínio.

### Reprodutibilidade

Dois componentes calculam o mesmo valor ao centavo se concordarem em: tipo numérico (decimal exato, mesmas casas), modo de arredondamento (nome completo, tratamento de negativos), **momento** (por linha, por total), ordem das operações, precisão intermediária e incremento. Divergência típica: o servidor usa empate para par por padrão da biblioteca, o cliente usa empate para longe de zero; um usa binário, outro decimal; um arredonda antes de aplicar desconto, outro depois.

## Regras

1. **DEVE** representar valores monetários e fiscais em decimal exato ou em inteiros de menor unidade, nunca em ponto flutuante binário, antes de falar em arredondamento. Porque: em binário o empate e o "abaixo da metade" são decididos por erro de representação, e nenhum modo conserta isso.
2. **DEVE** definir o modo de arredondamento por nome completo e com exemplos negativos (por exemplo "metade para longe de zero: -2,5 → -3"), nunca por "arredondar normalmente" ou "metade para cima". Porque: o termo é ambíguo para negativos e cada linguagem e biblioteca tem um padrão diferente.
3. **DEVE** definir, por tipo de cálculo, três atributos explícitos: modo, incremento (casas ou múltiplo) e ponto de aplicação (por item, por linha, por grupo, por total). Porque: sem os três o resultado não é reproduzível.
4. **DEVE** arredondar **uma única vez**, no ponto em que o valor produz efeito de negócio (impresso, cobrado, lançado, enviado), e manter precisão maior (ou exata) nos passos intermediários. Porque: cada arredondamento intermediário injeta erro e arredondar duas vezes pode divergir do arredondamento direto.
5. **DEVE** manter a invariante de reconciliação do documento: o total impresso é igual à soma das linhas impressas, e o imposto impresso por grupo é consistente com as bases impressas, mediante a estratégia escolhida (por linha, por grupo ou difusão do resto). Porque: usuários, auditoria e sistemas externos somam o que veem.
6. **DEVE** tratar a regra de arredondamento imposta por norma, contrato ou parceiro como requisito versionado, com fonte e vigência registradas. Porque: a regra muda por vigência e é o que se prova em disputa ou auditoria.
7. **DEVE** isolar o arredondamento em **uma** função (ou serviço) de domínio, parametrizada por política (modo, incremento), usada por todos os componentes que calculam o mesmo valor. Porque: duas implementações divergem em empates e negativos.
8. **DEVE** tratar dinheiro em espécie com incremento de caixa como conversão apenas do valor a pagar, registrando a diferença como lançamento de arredondamento separado. Porque: o valor contábil deve permanecer na menor unidade e a diferença precisa ser rastreável.
9. **DEVE** usar o número de casas e o incremento por moeda vindos de dados de configuração por moeda. Porque: moedas têm 0, 2, 3 ou mais casas e alguns incrementos de caixa diferentes.
10. **DEVERIA** usar empate para par (bancário) quando não houver regra externa e se agregarem muitos valores arredondados (relatórios, médias, rateios internos). Porque: elimina o viés sistemático dos empates sem favorecer sinal.
11. **DEVERIA** usar empate para longe de zero quando a regra de negócio for a expectativa comum do usuário (preço de varejo, nota fiscal) ou quando a norma pedir. Porque: é o comportamento que humanos esperam e que muitos reguladores definem.
12. **DEVERIA** testar a política com vetores fixos de entrada e saída (empates positivos e negativos, valores logo abaixo e acima do empate, zero, grandes magnitudes) e compartilhar esses vetores entre os componentes. Porque: o teste de contrato entre componentes é o único jeito de provar igualdade ao centavo.
13. **DEVERIA** armazenar o valor já arredondado quando a regra de negócio define um ponto de arredondamento, e guardar a precisão completa só onde houver cálculo posterior que dependa dela. Porque: evita total divergente entre exibição e persistência.
14. **EVITAR** arredondar para exibir e reutilizar o valor arredondado em cálculos posteriores sem que isso seja a regra. Porque: introduz erro acumulado silencioso e desacopla tela de backend.
15. **EVITAR** modos direcionados (truncamento, piso, teto) em cálculos repetidos ou cumulativos (saldos, índices, juros compostos) salvo exigência explícita. Porque: acumulam erro sempre no mesmo sentido.
16. **EVITAR** arredondar o resultado de uma divisão por um denominador que será multiplicado de volta (taxa unitária arredondada × quantidade). Porque: multiplica o erro pela quantidade.
17. **EVITAR** deixar a camada de apresentação ou o formatador de locale escolher o modo de arredondamento. Porque: o padrão de cada formatador difere, e o valor mostrado diverge do valor de negócio.
18. **EVITAR** corrigir divergência de um centavo com "ajuste manual" ou uma constante somada ao total. Porque: esconde a causa (estratégia, modo ou precisão diferentes) e quebra no próximo caso.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Norma, contrato ou parceiro define a regra | Implemente exatamente essa regra e registre fonte e vigência | Escolha empate para par (agregações) ou longe de zero (cobrança ao consumidor) e registre como decisão |
| Documento com várias linhas e imposto proporcional | Use a estratégia exigida; sem exigência, use por linha se a linha é impressa individualmente, por grupo se só os subtotais são impressos | Difusão do resto se for preciso que linhas e total coincidam com o exato |
| Linhas devem somar ao total e ao exato | Difusão de erro (arredonda soma acumulada, toma diferenças) | Aceite a divergência e lance a diferença em uma conta de arredondamento explícita |
| Cálculo em cadeia (desconto, taxa, imposto, frete) | Calcule em precisão exata ou ampliada, arredonde no fim | Se cada etapa tem efeito de negócio separado (impressa), arredonde em cada uma, conforme documento |
| Divisão que gera dízima | Mantenha precisão ampliada; arredonde no ponto de efeito | Se precisar distribuir o resto entre partes, é tópico de modelagem: ver [08-modelagem-de-dinheiro](./08-modelagem-de-dinheiro.md) |
| Milhões de valores arredondados somados | Empate para par ou, se exigido, longe de zero com consciência do viés | Estocástico só se determinismo não for requisito (simulação, aprendizado) |
| Pagamento em espécie em moeda sem menor moeda | Arredonde ao múltiplo de caixa só o valor a pagar; lance diferença | Sem cash rounding, use a menor unidade da moeda |
| Valor entre moedas | Ver [09-multiplas-moedas-e-cambio](./09-multiplas-moedas-e-cambio.md) | |
| Quantidade a comprar ou embalar por múltiplo | `round_to_multiple` com teto (ou o modo do contrato) | Modo mais próximo se o múltiplo for apenas tolerância |
| Exibição com menos casas que o cálculo | Mostre o valor arredondado com o mesmo modo do domínio e deixe claro que é aproximação | Se o usuário audita a soma, exiba precisão suficiente ou arredonde de fato |
| Dois componentes divergem em um centavo | Compare modo, momento, ordem, precisão e tipo numérico; unifique em uma função com testes de contrato | Nunca "empurre" o centavo |
| Recálculo de documento já emitido | Reutilize os valores armazenados do emitido | Recalcule apenas com a política vigente na data de emissão |

> Nota (posição minoritária): parte da literatura de engenharia prefere arredondar sempre apenas no fim do cálculo ("nunca arredonde no meio"), enquanto práticas de documento fiscal exigem arredondar por linha porque a linha é um fato impresso e auditável. Adote a posição dominante em computação (precisão ampliada e arredondar no ponto de efeito de negócio) e trate cada linha impressa como ponto de efeito. Outra divergência: o empate para par é recomendado como "sem viés", mas muitos domínios (varejo, tributação) exigem longe de zero; nesses casos a norma prevalece sobre a otimização estatística.

## Checklist

**Ao planejar**

- [ ] Listar todos os cálculos que produzem valor com casas limitadas (preço, imposto, juros, desconto, rateio, comissão, frete).
- [ ] Para cada um, identificar a regra externa (norma, contrato, parceiro) ou registrar a decisão de modo, incremento e ponto de aplicação.
- [ ] Decidir a estratégia de documentos multi-linha (por linha, por grupo, difusão) e a invariante de reconciliação.
- [ ] Definir o tipo numérico decimal exato e a precisão intermediária.
- [ ] Definir casas e incrementos de caixa por moeda como configuração.
- [ ] Escolher onde fica a função única de arredondamento e quem a consome (back, front, relatórios, integrações).
- [ ] Definir como o valor exibido se relaciona com o armazenado.
- [ ] Planejar vetores de teste compartilhados e dados de empate.

**Ao revisar**

- [ ] O modo está nomeado por completo, com comportamento em negativos?
- [ ] Há exatamente um ponto de arredondamento por valor de efeito de negócio, sem arredondamento duplo?
- [ ] Passos intermediários mantêm precisão maior que a final?
- [ ] O total impresso é igual à soma das linhas impressas?
- [ ] Cada componente chama a função comum, sem reimplementar nem usar o padrão da biblioteca?
- [ ] Exibição não alimenta cálculo posterior?
- [ ] A diferença de cash rounding é lançada separadamente?
- [ ] Testes cobrem empates positivos e negativos, zero e valores logo abaixo e acima do empate?
- [ ] A regra legal tem fonte e vigência registradas?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tela mostra total que não é a soma das linhas | Definir estratégia (por linha ou difusão) e manter a invariante de reconciliação |
| Divergência de 1 centavo entre dois serviços ou entre sistema e documento do parceiro | Unificar função, modo, momento e precisão; testar com vetores compartilhados |
| Código com "arredondar" sem modo, ou usa o padrão da biblioteca | Passar o modo explicitamente via política nomeada |
| Valores arredondados em cada etapa de uma cadeia de cálculo | Precisão ampliada e um único arredondamento final |
| Preço unitário arredondado e depois multiplicado por grandes quantidades | Calcular o total exato e arredondar o total, ou documentar que a regra é por unidade |
| Cálculo reutiliza valor lido de campo de exibição | Usar o valor armazenado de precisão completa |
| Saldo ou índice recalculado com truncamento a cada passo | Manter precisão completa; arredondar na exibição ou usar modo para o mais próximo |
| Mesmo cálculo em linguagens diferentes com resultados diferentes em empates ou negativos | Especificar o modo e testar empates e negativos nos dois lados |
| Constante de "ajuste de centavo" no código | Remover; encontrar a causa e lançar diferença como arredondamento explícito |
| Cash rounding aplicado ao valor contábil | Aplicar só ao valor pago em espécie, com lançamento da diferença |
| Número de casas fixo (2) para todas as moedas | Casas por moeda em configuração |
| Documento emitido recalculado com a política nova | Guardar o valor emitido; versionar a política por data |
| Arredondar primeiro para 1 casa e depois para 0 | Arredondar direto para a precisão final |

## Exemplo agnóstico

Política declarativa, função única e difusão de erro para documento multi-linha.

```
// Política: dados, não código espalhado
policy IMPOSTO_NF = {
  mode: HALF_AWAY_FROM_ZERO,   // empate vai para longe de zero
  increment: 0.01,             // menor unidade da moeda
  point: PER_LINE,             // onde aplicar
  source: "norma X, vigência 2026-01-01"
}

function round(x: Decimal, policy) -> Decimal:
  q = x / policy.increment               // divisão exata em decimal
  n = apply_mode(q, policy.mode)         // devolve inteiro
  return n * policy.increment

// Dois métodos para o mesmo documento: bases = [0.55, 0.55, 0.55], taxa 10%
bases = [0.55, 0.55, 0.55]
exato_por_linha = [0.055, 0.055, 0.055]     // soma exata 0.165

// 1) Por linha
imposto_linha = [round(0.055), ...] = [0.06, 0.06, 0.06]  // soma 0.18
// 2) Por total
imposto_total = round(0.165) = 0.17
// 3) Difusão do resto: linhas somam ao arredondado do total exato
acum_exato = 0; acum_arred = 0; saida = []
for e in exato_por_linha:
  acum_exato += e                        // 0.055, 0.110, 0.165
  alvo = round(acum_exato)               // 0.06, 0.11, 0.17
  saida.append(alvo - acum_arred)        // 0.06, 0.05, 0.06
  acum_arred = alvo
// saida = [0.06, 0.05, 0.06], soma 0.17 == round(0.165)

// Cadeia: preço, desconto, imposto, sem arredondamentos intermediários
valor = preco * qtd                      // exato
valor = valor * (1 - desconto)           // exato
imposto = valor * taxa                   // exato
total_linha = round(valor + imposto, politica_linha)  // um único arredondamento

// Cash rounding só na liquidação em espécie
function liquidar_em_especie(valor_contabil, moeda):
  pago = round_to_multiple(valor_contabil, moeda.incremento_caixa, modo_caixa)
  registrar_lancamento("arredondamento_caixa", pago - valor_contabil)
  return pago

// Teste de contrato compartilhado
assert round(2.5, HALF_EVEN) == 2.0
assert round(3.5, HALF_EVEN) == 4.0
assert round(-2.5, HALF_AWAY_FROM_ZERO) == -3.0
assert round(0.015, HALF_AWAY_FROM_ZERO, 0.01) == 0.02
assert round(9.46, direto_para_inteiro, HALF_EVEN) == 9   // nunca 10
```

## Referências

**Livros**

- Martin Fowler, *Patterns of Enterprise Application Architecture*, capítulo "Base Patterns", padrão Money (catálogo oficial do autor) — https://martinfowler.com/eaaCatalog/money.html — embasa: cálculos monetários são arredondados à menor unidade da moeda e é fácil perder centavos por erro de arredondamento. O texto integral do capítulo não foi aberto; a leitura limitou-se à página do catálogo.
- Jean-Michel Muller et al., *Handbook of Floating-Point Arithmetic*, capítulos sobre arredondamento e dupla arredondagem (não aberto: citado por conhecimento consolidado) — embasa: modos de arredondamento corretos e perigo de arredondar duas vezes; confirmado em fonte aberta (Wikipedia: Rounding, seção Double rounding).
- Nicholas J. Higham, *Accuracy and Stability of Numerical Algorithms*, capítulo 4 "Summation" (não aberto: citado por conhecimento consolidado) — embasa: a ordem e o método de soma alteram o erro acumulado; confirmado em fonte aberta (Wikipedia: Rounding, seção Sum of rounded values vs rounded sum).

**Artigos/papers**

- Wikipedia, *IEEE 754* (seção de regras de arredondamento) — https://en.wikipedia.org/wiki/IEEE_754 — embasa: cinco regras de arredondamento (empate para par por padrão em binário, empate para longe de zero exigido em decimal, três direcionadas) e o conceito de operação corretamente arredondada. O texto do padrão e o artigo de Cowlishaw não foram abertos.

**Blogs**

- TaxJar, *Rounding issues in sales tax returns* — https://www.taxjar.com/blog/file/rounding-issues-sales-tax-returns — embasa: arredondar por linha versus por total produz diferenças de centavos que crescem com itens e jurisdições; ambos os métodos são aceitos quando permitidos pela norma; aplicar um método de forma consistente e reconciliar.

**Sites/guias de referência**

- Wikipedia, *Rounding* — https://en.wikipedia.org/wiki/Rounding — embasa: catálogo de modos e seus vieses, arredondamento estocástico e alternado, soma dos arredondados versus arredondado da soma, difusão de erro, arredondamento para múltiplos, dupla arredondagem (9,46 → 9,5 → 10), deriva de índice por truncamento, casos judiciais de arredondamento duplo.
- Mike Cowlishaw, *General Decimal Arithmetic Specification: Arithmetic Concepts, Model and Operations* — https://speleotrove.com/decimal/damodel.html e https://speleotrove.com/decimal/daops.html — embasa: definições dos oito algoritmos de arredondamento decimal, contexto com precisão e modo de arredondamento, resultados intermediários de até o dobro da precisão, estados do resto (zero, metade, acima ou abaixo).
- Unicode CLDR, *UTS #35, Numbers: currency fractions data* — https://www.unicode.org/reports/tr35/tr35-numbers.html — embasa: casas decimais por moeda, incremento de arredondamento e casas e incremento próprios para pagamento em espécie.
