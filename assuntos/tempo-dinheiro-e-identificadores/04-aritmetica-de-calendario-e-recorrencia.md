---
assunto: tempo-dinheiro-e-identificadores
topico: aritmetica-de-calendario-e-recorrencia
resumo: "Como somar, subtrair e medir datas civis, numerar semanas, modelar dias úteis, prazos, horários de corte, recorrências e pró-rata sem ambiguidade e sem surpresas de fim de mês, bissexto ou fuso."
quando_ler: "ao implementar vencimentos, aniversários, idade, 'daqui a N meses', calendário de dias úteis, regras de repetição de eventos, ciclos de faturamento ou pró-rata por tempo"
relacionados: [tempo-dinheiro-e-identificadores/01-modelo-de-tempo-e-tipos-temporais, tempo-dinheiro-e-identificadores/02-fusos-horarios-e-horario-de-verao, tempo-dinheiro-e-identificadores/03-persistencia-e-transporte-de-tempo, tempo-dinheiro-e-identificadores/05-relogio-como-dependencia, tempo-dinheiro-e-identificadores/07-arredondamento, tempo-dinheiro-e-identificadores/18-formatacao-e-interpretacao-por-locale, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, mensageria-e-processamento-assincrono, componentes-comuns-de-produto, dominios-especializados]
---
# Aritmética de calendário, recorrência e prazos de negócio

Pré-requisito: os tipos de [01-modelo-de-tempo-e-tipos-temporais](./01-modelo-de-tempo-e-tipos-temporais.md) (instante, data civil, hora civil, duração, período) e as regras de fuso de [02-fusos-horarios-e-horario-de-verao](./02-fusos-horarios-e-horario-de-verao.md). Este tópico trata do que acontece ao operar sobre datas civis.

Fora de escopo, com ponteiro: o mecanismo que dispara jobs agendados fica em [../mensageria-e-processamento-assincrono/](../mensageria-e-processamento-assincrono/); cobrança, assinatura e razão contábil ficam em [../componentes-comuns-de-produto/](../componentes-comuns-de-produto/) e [../dominios-especializados/](../dominios-especializados/); janelas de processamento de streams ficam em [../engenharia-de-dados-e-analitica/](../engenharia-de-dados-e-analitica/). Arredondamento do valor pró-rata: [07-arredondamento](./07-arredondamento.md).

## Conceitos

**Duas aritméticas diferentes.**

- *Aritmética de linha do tempo*: soma de duração fixa (segundos, minutos, horas exatas) a um instante. Associativa, comutativa, reversível. Não depende de calendário.
- *Aritmética de calendário*: soma de unidades civis (dias, semanas, meses, anos) a uma data ou data-hora civil. Depende do calendário (comprimento do mês, bissexto) e, quando há hora, do fuso. Mês e ano não têm comprimento fixo, logo "3 meses" nunca é uma duração; é um **período** (par unidade/valor), e só ganha significado quando aplicado a uma data âncora.

**Período não é normalizado.** "1 dia" não é "24 horas" (em transição de horário de verão o dia civil tem 23 ou 25 horas); "30 dias" não é "1 mês"; "12 meses" e "1 ano" coincidem apenas no calendário gregoriano. Mantenha as unidades como foram pedidas.

**Fim de mês: a regra tem de ser escolhida.** Somar 1 mês a 31/jan tem mais de uma resposta defensável:

1. **Truncar** para o último dia válido do mês de destino (28 ou 29/fev). Dominante em bibliotecas modernas.
2. **Transbordar** para o mês seguinte (3/mar em ano comum, 2/mar em bissexto), como faziam APIs antigas de data mutável.
3. **Rejeitar** como erro, exigindo que o chamador decida.
4. **Âncora preservada** (dia desejado 31 mantido ao longo de uma série; cada mês usa `min(31, último dia)`), que é a forma correta de modelar "todo dia 31".
5. **Dia imediato**: quando o dia não existe no mês de destino, vale o primeiro dia do mês seguinte (1º/mar). É a contagem de prazos em meses e anos de algumas legislações, entre elas a brasileira.

**Não associatividade.** `(d + 1 mês) + 1 mês` difere de `d + 2 meses`: 31/jan + 1 mês = 28/fev, + 1 mês = 28/mar; já 31/jan + 2 meses = 31/mar. Com truncamento, cada passo perde informação (o 31 vira 28 e não volta).

**Não reversibilidade.** `(d + n meses) − n meses` nem sempre devolve `d`: 31/jan + 1 mês = 28/fev; 28/fev − 1 mês = 28/jan. Idem para anos a partir de 29/fev. A operação é uma função não injetiva (várias datas de origem caem na mesma de destino).

**Ordem das unidades num período composto.** Aplicar `1 mês − 3 dias` a 30/jan: mês primeiro (28/fev, truncado) e depois −3 dias dá 25/fev; dias primeiro dá 27/jan e depois +1 mês dá 27/fev. O padrão adotado por bibliotecas de referência é: unidades da mais significativa para a menos, uma por vez, ajustando ao fim de cada passo. Variante minoritária: aplicar tudo em um passo e truncar só uma vez (resultado diferente em alguns casos). O essencial é fixar e documentar uma só ordem.

**Diferença entre datas em unidades de calendário.** Duas perguntas distintas:

- *Total em uma unidade* (dias entre A e B): exato, usa contagem contínua de dias (número de dia fixo desde uma época), imune a fim de mês.
- *Decomposição* (anos, meses, dias): procura, da maior unidade para a menor, o maior valor que **não ultrapassa** B ao ser somado a A. Resultado de A→B e de B→A pode ser assimétrico. Em ano comum: 28/fev → 31/mar = 1 mês e 3 dias, mas 31/mar → 28/fev = −1 mês e 0 dia (subtrair 1 mês de 31/mar trunca em 28/fev); 31/jan → 28/fev = 1 mês e 0 dia. Em ano bissexto, 31/mar → 28/fev = −1 mês e −1 dia.

**Dia de calendário contínuo.** Todo calendário civil pode ser convertido para um contador linear de dias (número de dia fixo desde uma época), e a aritmética de dias é feita nesse contador. A conversão entre calendários passa por ele. Isso torna "dias entre" e "dia da semana" cálculos de inteiros, sem tabelas.

**Semana.** Duas famílias:

- *Semana de data-ISO*: começa na segunda; a semana 1 é a que contém a primeira quinta-feira do ano (equivale a conter 4/jan, com ao menos 4 dias no ano). Ano de semana pode diferir do ano civil: 1-3/jan podem pertencer à semana 52 ou 53 do ano anterior; 29-31/dez podem ser semana 1 do ano seguinte. O ano tem 52 ou 53 semanas. De 4/jan a 28/dez o ano de semana coincide com o civil.
- *Semana por localidade*: dois parâmetros regionais, primeiro dia da semana (varia: segunda, sábado, domingo etc.) e número mínimo de dias do ano na semana 1 (`minDays`). Mudar qualquer um muda a numeração e a quantidade de semanas do ano. O fim de semana também é regional (sábado-domingo, sexta-sábado, quinta-sexta etc.).

**Idade e aniversário.** Idade = decomposição "maior unidade sem ultrapassar" entre nascimento e hoje, em anos (e opcionalmente meses e dias). Quem nasceu em 29/fev faz aniversário em dia convencionado nos anos não bissextos (28/fev ou 1/mar): é regra de negócio/jurídica, não de biblioteca. "Dia de nascimento" (mês e dia, recorrente) e "data de nascimento" (com ano) são valores diferentes.

**Dias úteis e feriados.** Dia útil = dia que não é fim de semana nem feriado **de um calendário específico** (país, estado, município, mercado financeiro, empresa). Feriado é dado de calendário de negócio: muda por decreto, é móvel (relativo a outra data), pode ser pontual, facultativo ou meio-expediente. Dois calendários (ex.: bancário e de entrega) na mesma operação são comuns. O dia útil é uma função `(data, calendário) → booleano`, nunca uma constante no código.

**Prazo, vencimento e horário de corte.** Três conceitos:

- *Prazo de calendário*: "N dias/meses a partir de", contado em data civil.
- *Vencimento*: data civil (com hora civil e zona, quando a norma fala em hora) após a qual há consequência. Precisa de convenção para o último dia: inclusivo ou exclusivo, até que hora, em que fuso.
- *Horário de corte*: hora local de um lugar definido (ex.: 17:00 do fuso da instituição) que separa "mesmo dia" de "próximo dia útil". Toda operação recebida após o corte desloca-se para o próximo dia útil.

**Recorrência.** Uma série é descrita por **regra** (frequência, intervalo, restrições por dia do mês, dia da semana, mês, posição no conjunto), **início** (primeira ocorrência, que ancora hora e fuso), **fim** (por contagem ou por data limite, mutuamente exclusivos), **exclusões** (datas removidas) e **adições** (datas extras). O conjunto de ocorrências é: (regra expandida ∪ adições) − exclusões. A alternativa é a abordagem de **expressão temporal** composta (dia do mês, intervalo do ano, união/interseção/diferença) que responde "esta data pertence à série?" sem enumerar; boa para consulta pontual, ruim para exibir lista.

**Período fiscal e de faturamento.** Ciclos ancorados no calendário (mês-calendário), em âncora do contratante (ex.: dia 15 a 14) ou em semanas (4-4-5, 52/53 semanas). Cada ciclo tem comprimento diferente; qualquer cálculo proporcional precisa declarar a base.

**Calendários não gregorianos.** Existem, e alguns são o calendário civil em uso (budista, islâmico, hebraico, japonês com eras, persa). Têm meses lunares ou lunissolares (mês bissexto), anos de comprimento variável, eras e regras próprias de "dia inexistente". Código que supõe 12 meses ou mês de 31 dias quebra neles.

## Regras

1. **DEVE** tornar explícita a regra de fim de mês em todo ponto que soma meses ou anos (truncar, transbordar, dia imediato ou rejeitar) e documentá-la como contrato. Porque: não há resposta universal e o padrão implícito muda com a biblioteca.
2. **DEVE** usar truncamento ao último dia válido como regra padrão para somar meses e anos a datas civis, salvo requisito legal em contrário (prazo legal ou contratual em meses tem regra própria, ver Decisões). Porque: é o comportamento predominante e o menos surpreendente (31/jan + 1 mês = último dia de fevereiro).
3. **DEVE** fixar a ordem de aplicação das unidades de um período composto (da maior para a menor, um passo por vez) e testá-la com casos de fim de mês. Porque: `1 mês − 3 dias` aplicado a 30/jan dá resultados diferentes conforme a ordem.
4. **DEVE** tratar aritmética de calendário como não associativa e não reversível: nunca "desfazer" uma soma de meses subtraindo e nunca encadear somas mensais para obter uma série. Porque: perde-se o dia original no primeiro truncamento.
5. **DEVE** gerar o N-ésimo vencimento de uma série a partir da **âncora original** (`âncora + n meses`, ou `min(dia_alvo, último dia)`), não a partir do anterior. Porque: encadear faz o dia "derivar" para baixo permanentemente (31 → 28 → 28 → 28...).
6. **DEVE** guardar o dia-alvo desejado (ex.: "dia 31", "último dia do mês") como dado da série, separado da data calculada. Porque: a data calculada já truncada não permite reconstruir a intenção.
7. **DEVE** usar aritmética de linha do tempo (duração fixa em instante) para "daqui a 90 minutos" e aritmética de calendário (período em data civil) para "amanhã às 9h", "daqui a 1 mês". Porque: somar 24 horas não é somar 1 dia em transição de horário de verão.
8. **DEVE** executar aritmética de calendário sobre valores civis (data, data-hora sem fuso) e só depois converter ao instante, resolvendo explicitamente lacuna e sobreposição de horário de verão (ver [02-fusos-horarios-e-horario-de-verao](./02-fusos-horarios-e-horario-de-verao.md)). Porque: somar período direto a valor zonado esconde ambiguidade.
9. **DEVE** calcular "dias entre" sobre contador linear de dias, nunca dividindo diferença de milissegundos por 86 400 000. Porque: dias civis têm 23 ou 25 horas em transições, e a divisão erra em ±1.
10. **DEVE** definir a decomposição ano/mês/dia entre duas datas como "maior valor que não ultrapassa o destino", documentar a direção e não assumir simetria A→B / B→A. Porque: o resultado é assimétrico em fim de mês.
11. **DEVE** modelar idade como decomposição entre nascimento e a data de referência passada como argumento, e fixar por regra de negócio o aniversário de quem nasceu em 29/fev. Porque: ler o relógio dentro da função torna o resultado intestável e a regra do bissexto é jurídica.
12. **DEVE** usar semana de data-ISO (segunda; semana 1 contém 4/jan) e **ano de semana** (não ano civil) para qualquer agrupamento por semana em relatório, chave de partição ou intercâmbio entre sistemas, e registrar a convenção quando o produto usar semana de localidade. Porque: misturar ano civil com número de semana produz "semana 53 de 2027" inexistente e janeiro contado no ano errado.
13. **DEVE** obter primeiro dia da semana, `minDays` e dias de fim de semana de dados de localidade versionados, não de constantes. Porque: variam por região e por preferência do usuário.
14. **DEVE** representar calendário de negócio (dias não úteis, feriados, meios-expedientes, pontes) como **dado versionado, com vigência**, identificado por calendário nomeado, com fonte e data de efeito, carregável sem implantar código. Porque: feriados mudam por decreto e o histórico precisa reproduzir cálculos passados.
15. **DEVE** parametrizar toda função de dia útil por calendário explícito (`proximo_dia_util(data, calendario)`) e, quando houver dois calendários, definir se vale a interseção de dias úteis ou a ordem de aplicação. Porque: uma operação internacional é útil em dois lugares ao mesmo tempo.
16. **DEVE** definir a convenção de ajuste para dia não útil como regra nomeada e testável: *seguinte*, *seguinte exceto se mudar de mês (então anterior)*, *anterior*, *sem ajuste*. Porque: contratos e normas escolhem uma dessas, e a escolha afeta juros e multas.
17. **DEVE** declarar em todo prazo: início contado ou não (dia zero), fim inclusivo ou exclusivo, unidade (dias corridos ou úteis), fuso de referência e hora-limite. Prazo em meses ou anos declara também o que vale quando o dia não existe no mês de destino. Porque: "dentro de 5 dias" tem pelo menos oito leituras.
18. **DEVE** guardar o vencimento como **data civil** quando a norma fala em dia ("vence em 10/05") e como **data e hora civil mais identificador de zona** quando a norma fala em hora ("até as 17h de Brasília"), com o instante derivado e recalculável ([03](./03-persistencia-e-transporte-de-tempo.md), regra 2). Porque: converter cedo para instante cria um vencimento que muda quando a regra de fuso muda.
19. **DEVE** definir o horário de corte como hora civil num fuso nomeado do negócio, comparar `hora_local(instante, fuso_do_negocio) < corte` e tratar corte em dia não útil e corte que cai em lacuna de horário de verão. Porque: o corte do negócio não acompanha o fuso do usuário.
20. **DEVE** descrever recorrência por regra + âncora (início com hora local e fuso nomeado) + fim + exclusões + adições, e expandir em **hora civil local do fuso da âncora** convertendo cada ocorrência a instante individualmente. Porque: preserva "toda terça às 9h" através de mudanças de horário de verão; somar 7×24 h desloca a hora.
21. **DEVE** definir, para ocorrência que cai em data inexistente (31 em abril) ou hora inexistente (lacuna de horário de verão), uma política: **pular** (padrão do formato de intercâmbio, a ocorrência não conta no limite de repetições), **truncar** (último dia válido) ou **deslocar** (próxima hora válida). Porque: a série "todo dia 31" pula meses curtos por padrão; truncar é decisão de produto e precisa ser pedida.
22. **DEVE** tratar fim de série por data-limite como inclusivo e comparável com o tipo do início (civil com civil; instante com instante), e nunca combinar contagem e data-limite na mesma série. Porque: tipos mistos erram na fronteira do último dia; combinação é inválida no padrão.
23. **DEVE** limitar toda expansão de recorrência por janela explícita (de, até) e por teto de ocorrências. Porque: série sem fim expande infinito e vira consumo de memória e CPU ilimitado.
24. **DEVE** persistir a regra de recorrência, não suas ocorrências materializadas, e materializar só a janela necessária; exceções de uma ocorrência (cancelar, mover, alterar duração) ficam como registro ligado à série e à ocorrência original. Porque: editar "esta e as seguintes" vira dividir a série em duas com novo fim e novo início.
25. **DEVE** definir pró-rata sobre uma **base de tempo declarada**: dias reais do período de faturamento (padrão preferido), meses comerciais de 30 dias, ou ano de 365/360 dias para juros; guardar a base como parâmetro do contrato. Porque: bases diferentes dão valores diferentes e o cliente reconcilia.
26. **DEVE** calcular pró-rata como `valor × dias_usados / dias_do_período` com contagem inteira de dias, arredondar uma só vez no fim (regra em [07-arredondamento](./07-arredondamento.md)) e, ao dividir um valor entre partes, garantir que a soma bate com o total. Porque: meses de 28 a 31 dias dão frações diferentes e arredondamentos parciais acumulam erro.
27. **DEVE** ancorar ciclo de faturamento em dia-alvo preservado (regra 5 e 6) e definir o que ocorre com assinante que contratou dia 31. Porque: o ciclo mensal é uma recorrência, não uma série de somas encadeadas.
28. **DEVERIA** usar tipos distintos para data civil, hora civil, período, duração e instante, de modo que somar período a instante ou duração a data seja erro de compilação ou de execução imediato. Porque: bibliotecas maduras recusam essas operações por exatamente este motivo.
29. **DEVERIA** receber a data de referência ("hoje") como parâmetro ou de relógio injetável em toda função de prazo, idade e dia útil (ver [05-relogio-como-dependencia](./05-relogio-como-dependencia.md)). Porque: testar vencimento sem controlar "agora" é testar contra o relógio real.
30. **DEVERIA** escrever código de calendário sem supor 12 meses, mês máximo de 31 dias, anos de 365/366 dias nem dias da semana como inteiros fixos; consultar quantidade de meses, dias do mês e ano bissexto ao calendário. Porque: um calendário não gregoriano quebra a suposição.
31. **DEVERIA** nomear o calendário de uma data quando o produto aceita mais de um, e guardar a data gregoriana (ou o contador linear) como forma canônica de armazenamento e ordenação. Porque: a forma canônica é comparável; a exibição na cultura do usuário é detalhe de apresentação (ver [18-formatacao-e-interpretacao-por-locale](./18-formatacao-e-interpretacao-por-locale.md)).
32. **DEVERIA** versionar o calendário de negócio por data de vigência e permitir recalcular com a versão vigente em uma data passada. Porque: auditoria precisa reproduzir o vencimento calculado há seis meses.
33. **DEVERIA** gerar previsões de datas futuras (feriados, ocorrências) como derivadas e recalculáveis, nunca como fato gravado. Porque: um feriado futuro pode ser criado ou revogado.
34. **EVITAR** somar meses por multiplicar por 30 ou anos por 365. Porque: não é a mesma data civil e acumula deriva.
35. **EVITAR** guardar dia da semana, número de semana ou "mês seguinte" como coluna calculada persistida sem registrar a convenção. Porque: muda de significado com a convenção e a localidade.
36. **EVITAR** representar "dia inteiro" como instante à meia-noite UTC ou local. Porque: ao mudar de fuso ou de horário de verão a data exibida muda de dia.
37. **EVITAR** fazer aritmética de calendário em uma camada e conversão de fuso em outra sem contrato entre elas. Porque: cada uma assume a decisão sobre lacuna e sobreposição de horário de verão e o resultado fica indeterminado.
38. **EVITAR** gerar recorrência por laço `próxima = anterior + período` com truncamento. Porque: deriva do dia para baixo (regra 5).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Intervalo fixo em tempo físico (timeout, TTL, janela de 90 min) | Duração somada ao instante | Se é "N dias/meses" civis, período somado à data civil |
| Somar meses/anos a data e o dia não existe no destino | Truncar ao último dia válido (padrão); documentar | Transbordar só por requisito legal explícito; rejeitar se a regra deve ser decidida pelo chamador |
| Prazo legal ou contratual em meses ou anos sob direito brasileiro | Dia de igual número ao do início ou, se não existir, o imediato (31/jan + 1 mês = 1º/mar); excluir o dia do começo, incluir o do vencimento; vencimento em feriado vai ao dia útil seguinte. Validar com o jurídico | Se o contrato ou lei especial fixar outra contagem, segui-la e registrá-la |
| Série mensal "todo dia D" (D ≥ 29) | Guardar D e calcular cada ocorrência da âncora com `min(D, último dia)` | Se o negócio quer pular meses curtos, regra "pular" explícita |
| Contrato diz "último dia do mês" | Guardar como "último dia" (posição −1), não como 30 ou 31 | Dia fixo se a norma diz "dia 30" |
| Dias entre duas datas | Diferença de contador linear de dias | Decomposição ano/mês/dia só para exibição, com regra "sem ultrapassar" |
| Idade | Decomposição nascimento → referência, com regra de 29/fev definida | Em contexto jurídico, seguir a norma do domínio |
| Agrupar por semana em dados e intercâmbio | Semana de data-ISO com ano de semana | Semana de localidade só para exibição ao usuário, com parâmetros regionais |
| Vencimento citado como dia | Data civil, regra de dia não útil nomeada | Se citado como hora e fuso, data e hora civil mais identificador de zona; instante só derivado |
| Operação sensível a cutoff | Hora civil no fuso do negócio, com calendário de dias úteis | Cutoff por usuário só se o produto o prometer |
| Calendário de negócio muda com frequência | Dado versionado com vigência, fora do código | Constante em código só para calendário fixo e imutável (ex.: fim de semana de um sistema interno) |
| Série de eventos com hora local (reunião, rotina) | Regra + âncora local com fuso nomeado, expandida em civil e convertida por ocorrência | Se o evento é físico ("a cada 8 h"), duração fixa sobre instantes |
| Alterar "esta e as seguintes" | Encerrar a série original antes da ocorrência e criar nova série | Alterar uma ocorrência: registro de exceção ligado à série |
| Pró-rata de assinatura mensal | Dias reais do período de faturamento, uma divisão e um arredondamento | Mês comercial de 30 dias se o contrato ou a norma exige |
| Pró-rata sobre juros | Base do contrato (360 ou 365; dias corridos ou úteis) | Nunca misturar bases no mesmo cálculo |
| Calendário do usuário não gregoriano | Armazenar forma canônica e converter na borda | Se a regra de negócio é do calendário local (festas, jejum), calcular nele com biblioteca que o suporte |

> Nota (posição minoritária) — fim de mês: algumas bibliotecas e normas contábeis preferem "transbordar" (31/jan + 1 mês = 3/mar ou 2/mar), e a regra de juros em alguns mercados trabalha com "mês comercial de 30 dias" (31 vira 30). A posição dominante em bibliotecas de data modernas é truncar. Use a minoritária apenas por requisito explícito e escreva-a no contrato. O "dia imediato" de prazos legais (1º/mar) não é nenhuma das duas: ver a linha de prazo legal em Decisões.

> Nota (posição minoritária) — período composto: há implementações que aplicam cada unidade em passo separado, mas com ordem ou ajuste distintos (uma delas resolve `1 mês − 3 dias` a partir de 30/jan para 27/fev, outra para 25/fev; `1 mês − 1 dia` a partir de 31/jan dá 27/fev num modelo passo a passo com ajuste intermediário e 28/fev num modelo de passo único). A posição adotada aqui é mês primeiro, depois dias. Escolha uma e teste com esses casos.

> Nota (posição minoritária) — recorrência em data inexistente: o formato de intercâmbio padrão pula a ocorrência (e ela não conta no limite); muitas interfaces de calendário de usuário final truncam ao último dia. Se o sistema exporta/importa o formato padrão, siga "pular" para não divergir de outros clientes.

## Checklist

**Ao planejar**

- [ ] Listar todo uso de "daqui a N unidades" e classificar cada um em duração fixa ou período civil.
- [ ] Escolher e documentar: regra de fim de mês, ordem das unidades, convenção de ajuste para dia não útil, aniversário de 29/fev, base de pró-rata.
- [ ] Definir quais calendários de negócio existem (país, mercado, empresa), quem os mantém, com que vigência e como são carregados sem implantar.
- [ ] Para cada prazo e vencimento: tipo (data civil, ou data e hora civil com zona), fuso de referência, inclusivo ou exclusivo, dias corridos ou úteis, hora-limite.
- [ ] Para cada recorrência: âncora com fuso nomeado, fim por contagem ou data, exclusões, política de data/hora inexistente, janela máxima de expansão.
- [ ] Decidir convenção de semana (ISO ou localidade) por contexto: armazenamento e intercâmbio, exibição.
- [ ] Identificar se algum cliente usa calendário não gregoriano e onde a conversão acontece.
- [ ] Definir como o relógio é injetado nas funções de prazo (ver [05-relogio-como-dependencia](./05-relogio-como-dependencia.md)).

**Ao revisar**

- [ ] Nenhuma soma de meses ou anos por multiplicação de dias; nenhuma diferença de datas por divisão de milissegundos.
- [ ] Séries calculadas da âncora e do dia-alvo, não encadeadas.
- [ ] Testes cobrem: 31/jan, 30/jan, 29/fev (ano bissexto e não bissexto), 28/fev, 31/mar + 1 mês, 31/out + 1 mês, 1/mar − 1 mês, virada de ano, semana 53, 1-3/jan e 29-31/dez.
- [ ] Testes cobrem: lacuna e sobreposição de horário de verão em recorrência e em corte, série que atravessa a transição, pró-rata em fevereiro (28 e 29), 30 e 31 dias.
- [ ] Calendário de negócio sem dados hard-coded; vigência e fonte registradas; função de dia útil recebe o calendário.
- [ ] Vencimento e corte comparam hora civil no fuso do negócio, não o fuso do servidor nem do usuário.
- [ ] Nenhum "dia inteiro" guardado como instante em meia-noite.
- [ ] Ano de semana e não ano civil nos agrupamentos por semana.
- [ ] Toda expansão de recorrência limitada por janela e teto.
- [ ] Rótulo e documentação da regra de fim de mês presentes em contrato, API e testes.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| `data + 30 dias` usado como "1 mês" | Somar período de 1 mês com regra de fim de mês explícita |
| Cobrança mensal que "vira" dia 28 para sempre depois de um fevereiro | Calcular cada ciclo da âncora com dia-alvo preservado |
| Duas somas encadeadas dão data diferente de uma soma de total equivalente | Documentar não associatividade; somar tudo de uma vez a partir da âncora |
| Desfazer "mais 1 mês" com "menos 1 mês" e esperar a data original | Guardar a data original; nunca confiar na reversão |
| Diferença de dias por `(fim − início) / 86 400 000` | Contador linear de dias ou aritmética de datas civis |
| "Semana 53 de 2027" em relatório; janeiro caindo no ano errado | Usar ano de semana com a semana, ou ano civil com mês e dia |
| Dashboard semanal diferente entre dois sistemas | Fixar convenção (data-ISO) e documentar; registrar `primeiroDia` e `minDays` quando por localidade |
| Lista de feriados em constante no código ou em condicional | Calendário versionado com vigência e fonte |
| `proximo_dia_util(data)` sem parâmetro de calendário | Exigir calendário nomeado |
| Feriado novo exige deploy | Mover para dado carregável com revisão e auditoria |
| Vencimento calculado e gravado como instante; muda de dia quando a regra de fuso é atualizada | Gravar data civil (e hora civil, se houver) e identificador de zona; converter na leitura |
| "Prazo de 5 dias" sem dizer se inclui o dia do evento, se são úteis, ou o fuso | Parâmetros explícitos no contrato do prazo |
| Cutoff comparado em UTC do servidor | Converter ao fuso do negócio e comparar hora civil |
| Reunião semanal "toda terça 9h" que passa a 8h ou 10h após a mudança de horário de verão | Expandir em hora civil do fuso da âncora e converter cada ocorrência |
| Série materializada com 10 anos de linhas, difícil de editar | Persistir regra, materializar janela, exceção por ocorrência |
| Expansão sem janela trava o processo | Janela de/até e teto de ocorrências |
| Mudança de "esta e as seguintes" altera o passado | Dividir a série: fim da antiga antes da ocorrência, nova série a partir dela |
| Pró-rata de fevereiro maior por dia que o de março sem explicação | Declarar base (dias reais do período); documentar ao cliente |
| Soma das parcelas pró-rata difere do total por centavos | Arredondar uma vez; alocar o resto (ver [07-arredondamento](./07-arredondamento.md)) |
| Idade "calculada" com `ano_atual − ano_nascimento` | Decomposição com data de referência e regra de aniversário |
| Código com constantes 12 e 31 quebra com outro calendário | Consultar meses e dias do mês ao calendário; validar entrada |
| Exibir e armazenar data no calendário local do usuário | Armazenar forma canônica; converter na apresentação |

## Exemplo agnóstico

Pseudocódigo. Tipos: `DataCivil`, `Instante`, `Periodo` (meses, dias, sem normalização), `Zona`.

```
// 1. Soma de meses com truncamento e âncora preservada
func somar_meses(data: DataCivil, n: int, dia_alvo: int = data.dia): DataCivil
    mes_total = data.ano * 12 + (data.mes - 1) + n
    ano, mes  = divmod(mes_total, 12); mes += 1
    return DataCivil(ano, mes, min(dia_alvo, dias_no_mes(ano, mes)))

func ciclo(âncora: DataCivil, k: int): DataCivil
    return somar_meses(âncora, k, dia_alvo = âncora.dia)   // sempre da âncora

// âncora = 31/jan/2027
// ciclo(âncora,1)=28/fev  ciclo(âncora,2)=31/mar  ciclo(âncora,3)=30/abr
// encadeado: 31/jan→28/fev→28/mar→28/abr  (ERRADO para "todo dia 31")
// não reversível: somar_meses(31/jan,1)=28/fev; somar_meses(28/fev,-1)=28/jan

// 2. Período composto: ordem fixa, da maior para a menor unidade
func somar_periodo(data, p: Periodo): DataCivil
    d = somar_meses(data, p.meses)          // trunca aqui
    return d + p.dias                       // dias por contador linear
// 30/jan + (1 mês, -3 dias) = 28/fev - 3 = 25/fev

// 3. Diferença: maior valor sem ultrapassar
func entre(a, b): Periodo
    meses = maior m tal que somar_meses(a, m) <= b    // para a <= b
    dias  = contador_dias(b) - contador_dias(somar_meses(a, meses))
    return Periodo(meses, dias)
// entre(28/fev, 31/mar) = (1 mês, 3 dias)

// 4. Dia útil com calendário versionado
func eh_util(d, cal): bool
    return d.dia_da_semana not in cal.fim_de_semana(em = d)
       and d not in cal.feriados(vigência = d)

func ajustar(d, cal, convencao):          // convencao ∈ {seguinte, anterior,
    se eh_util(d, cal): return d          //   seguinte_sem_trocar_mes, nenhuma}
    ...

// 5. Corte
func data_efetiva(instante, cal, zona_negocio, corte: HoraCivil): DataCivil
    local = para_civil(instante, zona_negocio)
    base  = local.data
    se local.hora >= corte ou não eh_util(base, cal): base = proximo_util_apos(base, cal)   // estritamente depois de base
    return base

// 6. Recorrência semanal preservando a hora local
serie = { âncora: DataHoraCivil(2027-03-02 09:00), zona: Z, regra: SEMANAL(intervalo=1, dias={terça}),
          fim: ATÉ(2027-12-31 23:59:59) /* inclusivo, mesmo tipo da âncora; ou CONTAGEM(n), nunca ambos */, exclusões: {...}, adições: {...} }

func expandir(serie, de, ate, teto): lista<Instante>
    // tudo em hora civil; janela [de, ate) vale também para as adições
    civis = regra_expandida(serie.regra, serie.âncora, serie.fim, de, ate) ∪ adições_em(serie, de, ate)
    out = conjunto_ordenado()                            // sem duplicatas
    para civil em ordenar(civis − serie.exclusões):
        se civil inexistente na zona:
            se política == pular: continue
            civil = próxima_hora_válida(civil, serie.zona)          // deslocar
        out.add(para_instante(civil, serie.zona, desambiguar = primeira_ocorrência))
        se len(out) >= teto: break                       // depois da união, então conta as adições
    return out

// 7. Pró-rata com base declarada
func pro_rata(valor, inicio_uso, fim_ciclo_exclusivo, inicio_ciclo):
    dias_periodo = contador_dias(fim_ciclo_exclusivo) - contador_dias(inicio_ciclo)  // 28..31
    dias_usados  = contador_dias(fim_ciclo_exclusivo) - contador_dias(inicio_uso)
    return arredonda(valor * dias_usados / dias_periodo)     // uma vez só
```

## Referências

**Livros**

- Nachum Dershowitz e Edward M. Reingold, *Calendrical Calculations* (a edição "Ultimate", Cambridge University Press, 2018), capítulos sobre números de dia fixo e calendário gregoriano — https://en.wikipedia.org/wiki/Calendrical_Calculations (descrição do livro e da abordagem de contador linear de dias; texto do livro **não aberto**: citado por conhecimento consolidado, as demais regras sobre dia fixo, semana e calendários não gregorianos estão também confirmadas pelas fontes abertas abaixo) — embasa: conversão por contador linear de dias, distinção entre calendários aritméticos e astronômicos, existência de calendários não gregorianos.
- Martin Fowler, *Analysis Patterns*, capítulo sobre eventos recorrentes (apêndice "Recurring Events for Calendars") — https://martinfowler.com/apsupp/recurring.pdf (aberto, mas o conteúdo estava comprimido e apenas a estrutura foi legível: schedule, dia do mês, intervalo do ano, expressão de conjunto; o resto da descrição de expressões temporais vem de conhecimento consolidado) — embasa: modelo de recorrência por expressões temporais compostas e união/diferença de conjuntos.

**Artigos/papers**

- Brasil, Lei nº 10.406/2002 (Código Civil), art. 132, caput e §§ 1º, 3º e 4º — https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm — embasa: exclusão do dia do começo e inclusão do vencimento, prorrogação em feriado, prazo em meses e anos no dia de igual número ou no imediato, prazo em horas contado de minuto a minuto. Regra supletiva ("salvo disposição legal ou convencional em contrário"); a aplicação a um caso concreto precisa de validação jurídica.
- IETF, RFC 5545, *Internet Calendaring and Scheduling Core Object Specification (iCalendar)*, seções 3.3.5, 3.3.10, 3.8.5 — https://datatracker.ietf.org/doc/html/rfc5545 — embasa: regra de recorrência (frequência, intervalo, contagem ou limite mutuamente exclusivos), início como primeira ocorrência, data inexistente ignorada e fora da contagem, exclusões com precedência, adições, regra de limite do tipo coerente com o início, ordem de processamento dos filtros, hora local com fuso nomeado e duração nominal.
- ISO 8601 (datas de semana), conforme descrito em https://en.wikipedia.org/wiki/ISO_week_date — embasa: segunda como início, semana 1 contém a primeira quinta (4/jan), 52 ou 53 semanas, ano de semana distinto do civil, fórmula da semana.

**Blogs**

- Jon Skeet, "The joys of date/time arithmetic", https://codeblog.jonskeet.uk/2010/12/01/the-joys-of-date-time-arithmetic/ — embasa: truncamento ao fim de mês, não reversibilidade (31/jan + 1 mês = 28/fev, 28/fev − 1 mês = 28/jan), ordem das unidades, diferença como "maior valor sem ultrapassar", assimetria, e a necessidade de documentar a regra.
- Ted Neward, "The Working Programmer: Noda Time", MSDN Magazine, março de 2013, https://learn.microsoft.com/en-us/archive/msdn-magazine/2013/march/the-working-programmer-noda-time — embasa: separação de tipos (instante, local, zonado, período), "data de nascimento" versus "dia de nascimento", relógio injetável para teste.

**Sites/guias de referência**

- Noda Time, *Date and time arithmetic*, https://nodatime.org/3.1.x/userguide/arithmetic — embasa: duração versus período, período não normalizado, truncamento, ordem da unidade mais significativa para a menos, assimetria de `Between`, aritmética de calendário sobre valores locais e conversão única ao fim.
- Unicode CLDR, UTS #35 Part 4 (Dates), dados de semana (`firstDay`, `minDays`, fim de semana, preferência de calendário) — https://www.unicode.org/reports/tr35/tr35-dates.html — embasa: semana por localidade, ordem de resolução do primeiro dia da semana, calendários em uso por território.
- TC39 Temporal, *Calendar Review*, https://tc39.es/proposal-temporal/docs/calendar-review.html — embasa: aritmética interpretada no calendário do valor, código seguro para múltiplos calendários (consultar meses por ano e dias do mês), código de mês estável entre anos em calendários lunissolares.
- TC39 Temporal, *Duration*, https://tc39.es/proposal-temporal/docs/duration.html — embasa: unidades de calendário (anos, meses, semanas) exigem data de referência para comparar, arredondar ou totalizar; somar durações com unidades de calendário entre si não é permitido.
