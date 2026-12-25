---
assunto: tempo-dinheiro-e-identificadores
topico: modelo-de-tempo-e-tipos-temporais
resumo: "Os conceitos temporais distintos (instante, data civil, hora do dia, data e hora local, com deslocamento, com zona, duração, período, intervalo) e como escolher o tipo certo para cada fato do domínio."
quando_ler: "ao modelar qualquer campo, parâmetro ou contrato que carregue data ou hora, antes de escolher tipos de campo, formatos de API ou regras de prazo"
relacionados: [tempo-dinheiro-e-identificadores/02-fusos-horarios-e-horario-de-verao, tempo-dinheiro-e-identificadores/03-persistencia-e-transporte-de-tempo, tempo-dinheiro-e-identificadores/04-aritmetica-de-calendario-e-recorrencia, tempo-dinheiro-e-identificadores/05-relogio-como-dependencia, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, banco-de-dados/INDICE, sistemas-distribuidos-e-consistencia, apis-e-contratos]
---
# Modelo de tempo: instante, data e hora civil, duração, período e intervalo

## Conceitos

"Tempo" não é um conceito só. Existem dois mundos que precisam de tipos diferentes.

**Tempo de máquina (linha do tempo física).** Uma linha contínua e única, igual para todos os observadores. Seus tipos:

- **Instante**: um ponto na linha do tempo, sem calendário, sem fuso, sem "mês". Representado como contagem de unidades (segundos, nanossegundos) a partir de uma **época de referência** fixa. Perguntar "em que mês cai este instante?" não tem resposta sem informação extra (fuso e calendário).
- **Duração exata**: quantidade fixa de unidades físicas (segundos, nanossegundos). Tem o mesmo comprimento onde quer que seja aplicada. Instante + duração = instante.

**Tempo civil (tempo humano, de calendário e relógio de parede).** Campos de calendário e relógio, como as pessoas falam:

- **Data civil**: ano, mês e dia, sem hora e sem fuso ("1990-05-17"). Identifica um dia inteiro, não um ponto.
- **Hora do dia**: hora, minuto, segundo, sem data e sem fuso ("08:30"). Não é ancorada: pode cair em qualquer dia.
- **Data e hora local** (sem fuso, "flutuante"): data civil + hora do dia, sem nenhuma referência à linha do tempo. "2030-03-10T09:00" não identifica um instante; só vira instante quando se conhece a zona (ou o deslocamento) em que foi lida.
- **Data e hora com deslocamento**: data e hora local + deslocamento fixo em relação ao tempo universal ("2030-03-10T09:00-03:00"). Identifica exatamente um instante, mas só sabe o deslocamento daquele momento, não as regras que o gerariam em outros momentos.
- **Data e hora com zona**: instante interpretado numa zona nomeada (que carrega regras de deslocamento ao longo do tempo) e num calendário. Único tipo que permite aritmética civil correta atravessando mudanças de horário. As regras da zona são tratadas em [02-fusos-horarios-e-horario-de-verao](./02-fusos-horarios-e-horario-de-verao.md).
- **Período de calendário**: quantidade em unidades de calendário (anos, meses, semanas, dias, e às vezes horas). "1 mês" tem comprimento variável conforme onde é aplicado (janeiro de 31 dias, fevereiro de 28 ou 29). Só tem significado quando aplicado a uma data civil ou data e hora local; ver [04-aritmetica-de-calendario-e-recorrencia](./04-aritmetica-de-calendario-e-recorrencia.md).
- **Ano-mês e mês-dia**: precisões parciais da data civil. Ano-mês: validade de cartão, competência. Mês-dia: aniversário sem ano, feriado fixo.

**Intervalo.** Par de pontos (dois instantes, ou duas datas civis) delimitando um trecho contínuo. Duração e período descrevem *quanto*; intervalo descreve *onde* (início e fim).

**Escalas de tempo e época.**

- O **tempo universal coordenado (UTC)** é a escala civil de referência: anda no ritmo do tempo atômico e difere dele por um número inteiro de segundos. Entre 1972 e 2016 recebeu 27 **segundos intercalares**, todos positivos, para ficar próximo da rotação da Terra; cada um é escrito como 23:59:60 e deu 86.401 segundos ao seu dia. Isso acaba: a CGPM decidiu em 2026 que o UTC passa a ser contínuo em 20 de maio de 2027, com tolerância |UT1−UTC| de até 3 600 s, e a base pública de fusos já trata a tabela como encerrada. O cuidado que resta é com o passado: carimbos `23:59:60` em dados antigos e contagens que incluem ou ignoram os 27.
- O **tempo atômico internacional (TAI)** é contínuo, sem intercalares: está 37 s à frente do UTC desde 2017.
- Muitos sistemas de computação usam uma contagem que ignora segundos intercalares (cada dia = 86.400 s). Consequência prática: ao tratar a contagem como "segundos físicos", há erro de até 27 segundos entre instantes de 1972 a 2016; para o domínio de negócio isso quase sempre é irrelevante, mas deve ser uma escolha consciente. A sincronização de relógios físicos e sua incerteza ficam em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/) e [05-relogio-como-dependencia](./05-relogio-como-dependencia.md).
- A **época de referência** é a origem arbitrária da contagem. Instantes antes dela são negativos. Contagens numéricas só são interoperáveis se a época e a unidade forem documentadas no contrato.
- Calendários: a maior parte dos sistemas usa o calendário gregoriano proléptico (regras atuais estendidas ao passado). Para datas históricas ou outros calendários, a conversão passa por uma contagem fixa de dias (número de dia sequencial) comum a todos os calendários.

**Precisão e ancoragem.** Cada valor temporal tem uma **precisão** (dia, minuto, nanossegundo) que é parte do fato: "17/05" e "17/05 às 14:03:07" afirmam coisas diferentes. Um valor é **ancorado** quando aponta um único lugar da linha do tempo; hora do dia solta não é ancorada. Usar um tipo mais preciso que o fato inventa informação (a hora "00:00:00" fabricada).

**Intervalo semiaberto.** Convenção `[início, fim)`: inclui o início, exclui o fim. Para pontos contínuos (instantes) é a única forma que permite encadear intervalos sem lacuna nem sobreposição: o fim de um é exatamente o início do próximo. A forma fechada `[a, b]` obriga a inventar "o último instante do dia" (23:59:59.999...), que depende da precisão e quebra quando a precisão muda.

## Regras

1. **DEVE** escolher o tipo temporal pelo fato do domínio, não pela conveniência da linguagem ou do banco. Porque: usar um único tipo para tudo é a origem da maioria dos erros de data (dia que "anda" com o fuso, datas com hora fantasma).
2. **DEVE** modelar como **instante** aquilo que aconteceu (ou acontecerá) num momento físico único, independente de quem olha: registro de ocorrência, log, evento de auditoria, criação de entidade, leitura de sensor. Porque: o instante é ancorado e comparável globalmente.
3. **DEVE** modelar como **data civil** aquilo que é um dia do calendário: aniversário, data de vencimento, data de competência, data de nascimento, data de emissão de documento fiscal. Porque: o fato é o dia, não um instante; qualquer conversão de fuso mudaria o dia e corromperia o valor.
4. **DEVE** modelar como **hora do dia** (sem data) horários recorrentes de funcionamento ("abre às 08:00"). Porque: o fato se repete em todos os dias e não tem data.
5. **DEVE** armazenar eventos futuros agendados em hora civil (data e hora local) **mais o identificador de zona**, tratando o instante como derivado. Porque: as regras de zona podem mudar antes do evento; converter cedo para instante perde a intenção original ("9h em Amsterdã").
6. **DEVE** tratar **duração** e **período** como tipos distintos e escolher pelo fato: "expira em 24 h" é duração; "vence em 1 mês" é período. Porque: 1 dia de calendário pode medir 23, 24 ou 25 horas, e 1 mês mede de 28 a 31 dias.
7. **DEVE** usar intervalos semiabertos `[início, fim)` para todo trecho de tempo contínuo (vigência, reserva, janela de manutenção, faixa de tarifa). Porque: encadeamento sem lacuna, sem sobreposição, e duração = fim − início sem ajuste de ±1.
8. **DEVE** definir e documentar a precisão de cada campo (dia, segundo, milissegundo). Porque: comparação de igualdade só faz sentido na mesma precisão; resíduos de sub-segundo fazem "mesmo dia" comparar como diferente.
9. **DEVE** exigir deslocamento ou zona em toda entrada que represente um instante. Valor sem referência é data e hora local e deve ser rotulado como tal. Porque: ausência silenciosa vira "o fuso do servidor" e o dado muda de significado entre máquinas.
10. **DEVERIA** preferir o tipo mais simples que preserve a informação do fato. Data e hora local ou data civil em vez de tipo com zona quando o fuso não faz parte do fato. Porque: tipos com zona adicionam complexidade (lacunas, repetições, mudança de regras) que o domínio muitas vezes não precisa.
11. **DEVERIA** usar tipos distintos na linguagem e nos contratos (data, hora, instante, duração) em vez de texto ou número genérico. Porque: o sistema de tipos impede passar data civil onde se espera instante.
12. **DEVERIA** representar "sem limite" em intervalos com ausência explícita ou extremo nomeado, nunca com data mágica espalhada pelo código. Porque: datas mágicas ("9999-12-31") vazam para relatórios e para comparações.
13. **DEVERIA** carregar, em dados de ocorrência, o deslocamento ou a zona do local de origem apenas quando o local importa para o domínio (ex.: "em horário comercial local"). Porque: o instante sozinho não responde "que horas eram lá".
14. **EVITAR** guardar instantes futuros de eventos humanos como única verdade. Porque: ver regra 5.
15. **EVITAR** construir datas civis a partir de instantes com "zerar a hora" sem informar a zona. Porque: o dia resultante depende da zona usada; o mesmo instante é dias diferentes em lugares diferentes.
16. **EVITAR** representar período como número fixo de segundos ("1 mês = 30 dias = 2.592.000 s"). Porque: erro a cada mês real que não tem 30 dias, e a cada mudança de horário.
17. **EVITAR** intervalos fechados nas duas pontas para valores contínuos. Porque: exigem "último instante" inexistente e causam sobreposição ou lacuna nas fronteiras.
18. **EVITAR** formatos de texto ambíguos em contratos (dia/mês invertidos, ano com dois dígitos, nomes de mês localizados). Porque: a ambiguidade só aparece em produção. Transporte e formatos canônicos em [03-persistencia-e-transporte-de-tempo](./03-persistencia-e-transporte-de-tempo.md).

## Decisões

Escolha do tipo por fato do domínio:

| Fato do domínio | Tipo | Observação |
|---|---|---|
| Quando um pagamento foi confirmado, quando um log foi escrito | Instante | Fato observado, único no mundo. Exibir convertendo para a zona do leitor. |
| Data de nascimento, aniversário de contrato | Data civil | Nunca converter por fuso. |
| Aniversário recorrente sem ano (parabéns anual) | Mês-dia | Tratar 29/02 como regra explícita em anos não bissextos. |
| Data de vencimento de fatura, data de competência contábil | Data civil | Regra de dia útil e prazo em [04-aritmetica-de-calendario-e-recorrencia](./04-aritmetica-de-calendario-e-recorrencia.md). |
| Validade de cartão, mês de referência | Ano-mês | Fim da validade é o fim do último dia do mês (ou início do mês seguinte, semiaberto). |
| Horário de funcionamento "08:00–18:00" | Hora do dia (par) + zona do local + dias da semana | O fuso do estabelecimento, não o do cliente. Janelas que cruzam meia-noite precisam de tratamento explícito. |
| Reunião marcada para daqui a 6 meses numa cidade | Data e hora local + zona (instante derivado) | Ver regra 5. |
| Hora de decolagem/chegada num voo | Data e hora local + zona de cada aeroporto | Duração do voo = diferença de instantes, não de horas locais. |
| Prazo "em 48 horas" (token, oferta relâmpago) | Instante de expiração calculado com duração exata | Mesmo comprimento físico em qualquer zona. |
| Prazo "em 30 dias corridos" / "no mesmo dia do mês que vem" | Data civil + período | Aritmética de calendário com regra para fim de mês. |
| Vigência de preço, contrato, reserva | Intervalo semiaberto de instantes (ou de datas civis) | Fim de uma vigência = início da próxima. |
| Tempo de execução, latência, tempo decorrido | Duração (medida com relógio monotônico, ver [05-relogio-como-dependencia](./05-relogio-como-dependencia.md)) | Não derivar de instantes do relógio de parede. |
| Entrada de usuário "15/03 às 14:00" sem zona | Data e hora local; completar com a zona do usuário no ponto de entrada | Nunca assumir a zona do servidor. |
| Instante vindo de sistema externo com deslocamento | Instante (normalizar) e, se importar, guardar o deslocamento original | O deslocamento sozinho não reconstrói regras. |
| Relatório "vendas por dia" | Data civil derivada do instante na zona de negócio | A zona de negócio é uma decisão de domínio e deve ser única e explícita. |

Quando guardar o quê:

| Se | Faça | Senão |
|---|---|---|
| O fato já ocorreu | Guarde o instante (e a zona de origem se importar) | — |
| O fato é futuro e depende de hora de parede de um local | Guarde data e hora local + zona; derive o instante | Se o fato é um momento físico (lançamento, expiração fixa), guarde o instante |
| O fato é um dia | Data civil | Nunca instante à meia-noite |
| O fato é recorrente | Guarde início local, regra de recorrência e zona; gere as ocorrências | Não pré-materialize ocorrências infinitas |
| O domínio não depende de fuso (ex.: aniversários) | Tipos locais | Evite complicar com zona |
| Precisa de ordem global de eventos | Instante (a ordenação causal exige relógios lógicos, ver [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/)) | Relógio físico só ordena dentro da incerteza |

> Nota (posição minoritária): a recomendação popular "guarde sempre em UTC" é adequada para instantes observados, mas incompleta para eventos futuros de hora civil, para os quais a posição dominante entre os especialistas em modelagem de tempo é guardar a hora local e a zona como fonte e tratar o instante como derivado. Alguns guias aceitam armazenar também o instante derivado (cache) desde que a fonte permaneça preservada.

> Nota (posição minoritária): alguns autores preferem representar o fim de vigência como data fechada ("até 31/12") por clareza para o usuário. A posição dominante é manter o modelo interno semiaberto e converter apenas na exibição ("até 31/12" = `[início, 01/01)`).

> Nota (nomenclatura): "duração" e "período" são chamados de nomes diferentes conforme a biblioteca. O que importa é a distinção semântica, exata versus de calendário, não o nome.

## Checklist

**Ao planejar**

- [ ] Para cada campo temporal, escrevi o fato do domínio em uma frase e escolhi o tipo a partir dele (instante, data civil, hora do dia, data e hora local, com zona, duração, período, intervalo).
- [ ] Defini a precisão de cada campo (dia, segundo, milissegundo).
- [ ] Identifiquei os campos que representam eventos futuros de hora civil e decidi guardar hora local + zona.
- [ ] Defini a zona de negócio única para agregações por dia (relatórios, fechamento).
- [ ] Decidi o que é "dia" em fronteiras de fuso para cada regra de negócio.
- [ ] Defini a convenção de intervalos como semiaberta e documentei como exibir o fim ao usuário.
- [ ] Distingui prazos em duração exata (horas) de prazos em período de calendário (dias, meses).
- [ ] Documentei época e unidade de qualquer contagem numérica trocada em contratos.

**Ao revisar**

- [ ] Nenhum campo de data civil (nascimento, vencimento) é guardado ou transportado como instante.
- [ ] Nenhum instante é criado a partir de data e hora sem zona sem decisão explícita sobre a zona.
- [ ] Nenhum intervalo usa fim fechado com "23:59:59" ou "último milissegundo".
- [ ] Nenhum período foi convertido para número fixo de segundos.
- [ ] Nenhuma data mágica (muito antiga, muito futura) representa "sem limite".
- [ ] Duração de tempo decorrido não é calculada por diferença de relógio de parede.
- [ ] Testes cobrem virada de dia, fim de mês, 29 de fevereiro, mudança de horário e meia-noite.
- [ ] Contratos de entrada e saída especificam se o valor é instante, local ou com zona.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Aniversário ou vencimento guardado como instante "à meia-noite" e que aparece com um dia de diferença para usuários em outro fuso | Usar data civil, que não tem fuso |
| Todos os campos temporais do sistema têm o mesmo tipo genérico "timestamp" | Escolher o tipo por fato (data civil, hora do dia, instante etc.) |
| Evento marcado para daqui a meses sai uma hora errado depois que as regras do fuso mudam | Guardar hora local + zona; recalcular o instante |
| "Vence em 1 mês" calculado como `agora + 30*86400 s` | Aplicar período de calendário à data civil com regra de fim de mês |
| "Expira em 1 dia" calculado como "mesma hora de amanhã" em sistema que deve expirar em 24 h físicas (ou o oposto) | Decidir se o fato é duração exata ou período e usar o tipo certo |
| Fim de vigência `23:59:59` e uma transação de `23:59:59.500` fica fora de qualquer vigência | Intervalo semiaberto `[início, fim)` com fim = início da próxima vigência |
| Duas vigências consecutivas com fim e início iguais, ambas incluindo a fronteira (sobreposição) | Fim exclusivo |
| Hora do dia usada como se fosse instante ("às 14:00" comparado com carimbo de tempo) | Ancorar com data e zona antes de comparar |
| Data e hora lidas do usuário e interpretadas no fuso do servidor | Capturar a zona do usuário na entrada; rotular valores sem zona como locais |
| Data "9999-12-31" para "sem fim" aparecendo em telas e somas | Ausência explícita ou extremo nomeado no tipo de intervalo |
| Hora fantasma: data civil convertida em instante e depois de volta cai no dia anterior | Nunca atravessar data civil → instante → data civil sem zona fixa; manter data civil como data |
| Contagem numérica de tempo sem unidade ou época documentada (segundos ou milissegundos?) | Documentar unidade e época no contrato, ou usar formato textual canônico |
| Diferença entre dois horários locais usada como duração de voo ou de turno | Converter ambos para instantes e subtrair |
| Duração de tarefa medida como diferença de relógio de parede e resulta negativa depois de ajuste do relógio | Medir com relógio monotônico (ver [05-relogio-como-dependencia](./05-relogio-como-dependencia.md)) |
| Comparação de igualdade de "mesmo dia" falha por resíduo de milissegundos | Truncar para data civil com zona explícita ou usar o tipo de data |

## Exemplo agnóstico

Esquema neutro com tipos distintos e intervalo semiaberto:

```
// Tipos conceituais
Instant         = contagem de ns desde a época E, sem zona
CivilDate       = (ano, mes, dia)
TimeOfDay       = (hora, minuto, segundo)
LocalDateTime   = (CivilDate, TimeOfDay)          // não ancorado
ZonedDateTime   = (LocalDateTime, zonaId)         // ancorado via regras da zona
Duration        = quantidade fixa de ns
Period          = (anos, meses, dias)             // calendário
Interval<T>     = [inicio: T, fim: T)             // semiaberto

// Fatos do domínio -> tipo
Fatura {
  vencimento:       CivilDate                     // dia, não momento
  confirmadoEm:     Instant                       // ocorrência
}
Assinatura {
  vigencia:         Interval<CivilDate>           // [inicio, inicio_proxima)
  renovaCada:       Period(0, 1, 0)               // 1 mês de calendário
}
Reuniao {
  quando:           ZonedDateTime                 // fonte: hora local + zona
  instanteDerivado: Instant                       // cache, recalculável
}
Estabelecimento {
  abre:             TimeOfDay                     // 08:00
  fecha:            TimeOfDay                     // 18:00
  zona:             zonaId                        // fuso do local
}
OfertaRelampago {
  expiraEm:         Instant = agora + Duration(24h)
}

// Operações
contem(iv, t)    = iv.inicio <= t AND t < iv.fim
sobrepoe(a, b)   = a.inicio < b.fim AND b.inicio < a.fim
adjacentes(a, b) = a.fim == b.inicio            // sem lacuna, sem sobreposição
duracao(iv)      = iv.fim - iv.inicio           // sem +1

// Dia de um instante: exige zona
dataCivilDe(i: Instant, zona) -> CivilDate

// Proibido: dataCivilDe sem zona; Period convertido em Duration
```

Casos de teste mínimos: `adjacentes([01/01,01/02),[01/02,01/03))` verdadeiro; mesmo instante em duas zonas produz duas datas civis diferentes; `31/01 + Period(0,1,0)` resolve por regra explícita de fim de mês; `Duration(24h)` atravessando mudança de horário mantém 24 h físicas, enquanto `Period(0,0,1)` sobre `ZonedDateTime` mantém a hora local.

## Referências

**Livros**

- Nachum Dershowitz, Edward M. Reingold, *Calendrical Calculations* (visão geral da obra: número de dia fixo comum aos calendários, calendários aritméticos e astronômicos; resumo na enciclopédia) — https://en.wikipedia.org/wiki/Calendrical_Calculations — embasa: conversão entre calendários via contagem fixa de dias, calendário gregoriano proléptico e distinção entre calendários aritméticos e astronômicos. (o texto do livro não foi aberto; conteúdo do capítulo sobre número de dia fixo citado por conhecimento consolidado, confirmado pela página de resumo)
- Martin Fowler, padrões *TimePoint* e *Range* (material de rascunho sobre modelagem; versão online do autor) — https://martinfowler.com/eaaDev/TimePoint.html e https://martinfowler.com/eaaDev/Range.html — embasa: precisão e ancoragem de pontos no tempo, evitar precisão maior que a necessária, indireção para o relógio, representação de extremos e comparação de intervalos.

**Artigos/papers**

- Klyne, Newman, *RFC 3339: Date and Time on the Internet: Timestamps* — https://www.rfc-editor.org/rfc/rfc3339 — embasa: deslocamento como local menos UTC, convenção do deslocamento desconhecido, tratamento de segundos intercalares, rejeição de hora sem deslocamento em interoperabilidade, ordenação léxica de carimbos.

**Blogs**

- Jon Skeet, "Storing UTC is not a silver bullet" — https://codeblog.jonskeet.uk/2019/03/27/storing-utc-is-not-a-silver-bullet/ — embasa: fonte versus derivado, evento futuro como hora local e zona, lacunas e repetições, recomendações por tipo de dado.
- Falsehoods programmers believe about time (lista de equívocos, cópia hospedada) — https://www.creativedeletion.com/2015/01/28/falsehoods-programmers-date-time-zones.html — embasa: dias de comprimento variável, segundos intercalares, hora inexistente e ambígua, futuro dependente de regras mutáveis.

**Sites/guias de referência**

- BIPM, Resolução 5 da 28ª CGPM (2026) — https://www.bipm.org/en/cgpm-2026/resolution-5 — embasa: UTC contínuo a partir de 20 de maio de 2027, |UT1−UTC| de até 3 600 s, continuidade por vários séculos.
- IANA, tabela de segundos intercalares da base de fusos — https://data.iana.org/time-zones/data/leapseconds — embasa: 27 segundos intercalares, todos positivos, o último em 31/12/2016; tabela encerrada, sem novos previstos. A lista derivada em https://data.iana.org/time-zones/data/leap-seconds.list embasa TAI−UTC de 37 s desde 1º/1/2017.
- Noda Time, *Core concepts* — https://nodatime.org/3.1.x/userguide/concepts — embasa: instante, duração, período, tipos locais, com deslocamento e com zona e o uso de cada um.
- Documentação da API de data e hora do JDK 8 (pacote java.time), *package summary* — https://docs.oracle.com/javase/8/docs/api/java/time/package-summary.html — embasa: escolha entre tipos locais, instante e com zona, preferir o tipo mais simples, ano-mês e mês-dia, datas como objetos ISO no modelo de dados.
- TC39, documentação da proposta Temporal — https://tc39.es/proposal-temporal/docs/ — embasa: separação entre tipos exatos e tipos "planos", duração sem balanceamento automático, ambiguidade ao converter tipo plano em exato.
- W3C, *Working with Time and Time Zones* — https://www.w3.org/TR/timezone/ — embasa: guardar timestamp por padrão, eventos futuros com zona, eventos recorrentes, tempo flutuante para aniversários e horários de funcionamento.
