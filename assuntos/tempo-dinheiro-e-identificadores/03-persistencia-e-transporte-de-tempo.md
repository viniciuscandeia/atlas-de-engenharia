---
assunto: tempo-dinheiro-e-identificadores
topico: persistencia-e-transporte-de-tempo
resumo: "Regras para gravar e trafegar tempo sem perda: instante em tempo universal, hora civil mais zona para compromissos futuros, precisão e faixa explícitas, formato textual ordenável e eliminação de conversões implícitas."
quando_ler: "ao definir como um valor temporal é gravado, serializado, enviado entre serviços ou lido de volta; ao revisar colunas, payloads, drivers ou configuração de sessão que tocam datas e horas."
relacionados: [tempo-dinheiro-e-identificadores/01-modelo-de-tempo-e-tipos-temporais, tempo-dinheiro-e-identificadores/02-fusos-horarios-e-horario-de-verao, tempo-dinheiro-e-identificadores/04-aritmetica-de-calendario-e-recorrencia, tempo-dinheiro-e-identificadores/05-relogio-como-dependencia, tempo-dinheiro-e-identificadores/06-representacao-numerica-e-precisao-decimal, tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, apis-e-contratos, banco-de-dados]
---
# Persistência e transporte de valores temporais

Este tópico trata de **como gravar e trafegar** o valor, não de como ele é modelado. A taxonomia (instante, hora civil, duração) está em [01-modelo-de-tempo-e-tipos-temporais](./01-modelo-de-tempo-e-tipos-temporais.md); regras de fuso e horário de verão em [02-fusos-horarios-e-horario-de-verao](./02-fusos-horarios-e-horario-de-verao.md); aritmética e recorrência em [04-aritmetica-de-calendario-e-recorrencia](./04-aritmetica-de-calendario-e-recorrencia.md). Fora de escopo, com link: escolha de tipo de coluna e modelagem física em [banco-de-dados](../banco-de-dados/INDICE.md); convenção de datas no contrato de API em [apis-e-contratos](../apis-e-contratos/); marca de tempo de evento versus de processamento e watermarks em [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/); retenção e expiração em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/).

## Conceitos

**Instante (fato passado ou presente).** Ponto único na linha do tempo física. Não tem fuso; "UTC" é só uma forma conveniente de escrevê-lo. Exemplos: criação de um registro, recebimento de um pagamento, leitura de um sensor. Uma vez ocorrido, o instante é imutável e nenhuma mudança futura de regra de fuso o altera. Representações equivalentes: texto com offset, texto com `Z`, número de época.

**Hora civil mais zona (compromisso futuro).** Combinação "data e hora no relógio de parede" + "identificador de zona geográfica" (nome de região, não offset). É o dado de origem de reuniões, consultas, voos, vencimentos locais. O instante correspondente é **derivado** pela tabela de regras de fuso vigente. Governos alteram regras (abolição ou criação de horário de verão, mudança de offset padrão) com pouco aviso; o instante derivado muda, a intenção do usuário (nove da manhã em tal cidade) não.

**Offset não é zona.** Offset (`-03:00`) descreve a diferença para UTC **naquele instante**. Zona (`região/cidade`) é o conjunto de regras que produz offsets ao longo do tempo. Offset serve para reproduzir a hora local de um fato **passado**; não serve para prever hora local futura.

**Precisão e resolução.** Número de dígitos fracionários de segundo que o valor carrega: 0 (segundos), 3 (milissegundos), 6 (microssegundos), 9 (nanossegundos). Cada camada (linguagem, serializador, protocolo, armazenamento, cliente) tem a sua. Quando a camada de destino tem menos dígitos, o valor é **truncado ou arredondado em silêncio**; quando tem mais, os dígitos extras ficam zerados e parecem precisão que não existe.

**Número de época.** Contagem de unidades desde 1970-01-01T00:00:00Z. A unidade (segundo, milissegundo, micro, nano) não faz parte do valor: o mesmo inteiro é lido de formas incompatíveis. Faixa depende da largura do inteiro e da unidade.

**Formato textual normativo.** Perfil de ISO 8601 definido em RFC 3339 (instante com offset obrigatório) e sua extensão RFC 9557 (acrescenta sufixo com zona entre colchetes e marcas críticas). `Z` significa "UTC conhecido, offset local desconhecido"; `-00:00` tem o mesmo sentido histórico; `+00:00` indica que UTC é a referência preferida.

**Conversão implícita.** Qualquer ponto em que um componente interpreta ou converte tempo sem que o código peça: coluna que converte entre sessão e UTC, driver que aplica o fuso da máquina, serializador que formata no fuso local, literal sem zona lido no fuso da sessão. É a principal fonte de erro de horas em produção.

## Regras

### Instante versus hora civil

1. **DEVE** gravar fatos já ocorridos (criação, auditoria, pagamento, leitura de sensor) como instante, normalizado para tempo universal, com precisão declarada. Porque: o instante é objetivo e comparável; offsets mistos impedem comparar, ordenar e agrupar sem converter.
2. **DEVE** gravar compromissos futuros ligados a um local (agenda, consulta, voo, abertura de loja, vencimento "às 18h em tal cidade") como hora civil local (data + hora, sem offset) **mais** identificador de zona geográfica. Porque: o instante só pode ser calculado com as regras de fuso vigentes na data do evento, e elas podem mudar entre o agendamento e o evento.
3. **DEVERIA** guardar, além do dado de origem, o instante derivado e a versão da tabela de regras usada para derivá-lo, como coluna calculada e reconstruível. Porque: permite ordenar, indexar e consultar "o que acontece nas próximas horas" sem converter linha a linha, e a versão identifica quais linhas recalcular após atualização de regras.
4. **DEVE** tratar o instante derivado como cache descartável: quando a tabela de regras de fuso for atualizada, recalcular a partir de hora civil + zona. Porque: sem recálculo, contagens regressivas, lembretes e gatilhos disparam em horário errado.
5. **DEVE** guardar a zona de origem (identificador geográfico) sempre que o requisito exigir "mostrar na hora local de quem criou", relatório "por dia local", regra de negócio de dia útil local ou conformidade por jurisdição. Porque: conversão para UTC descarta a zona, e offset sozinho não a reconstrói (vários lugares compartilham o mesmo offset e divergem nas regras).
6. **DEVERIA** guardar o offset vigente junto do instante quando se quer reproduzir a hora local de um fato passado sem depender da tabela de regras. Porque: offsets passados não mudam e dispensam consulta histórica; a zona é preferível quando a coluna de zona já existe.
7. **DEVE** tratar datas e horas "flutuantes" (aniversário, feriado, horário comercial padrão, data de nascimento) como valores civis sem offset nem zona e **nunca** convertê-los em instante. Porque: converter ancora o valor a um fuso e o desloca quando o consumidor está em outro.
8. **DEVE** decidir, no momento da entrada de hora civil futura, o que fazer com horas inexistentes (salto de horário de verão) e ambíguas (repetição): rejeitar, escolher a primeira ou a segunda ocorrência, ou deslocar. Registrar a política. Porque: a mesma hora local pode corresponder a zero, um ou dois instantes; a escolha implícita varia por biblioteca.
9. **EVITAR** guardar apenas offset para eventos futuros. Porque: o offset de hoje é uma previsão sobre regras que ainda podem mudar.
10. **EVITAR** converter para UTC "por padrão" tudo o que é temporal. Porque: conversão é perda de informação e deve ser decisão consciente; separar o dado informado pelo usuário do dado derivado evita irreversibilidade.

### Precisão, truncamento e comparação

11. **DEVE** declarar a precisão de cada campo temporal no contrato de armazenamento e de transporte (número de dígitos fracionários) e usar a menor precisão que o negócio exige. Porque: a menor precisão comum da cadeia é a que sobrevive; declarar impede suposição.
12. **DEVE** definir uma única política de redução de precisão (truncar ou arredondar) e aplicá-la **na fronteira de entrada**, antes de gravar, não deixá-la a cargo do armazenamento. Porque: camadas diferentes truncam ou arredondam de modos diferentes; arredondar pode ainda empurrar o valor para o segundo ou o dia seguinte e até para fora da faixa.
13. **DEVE** comparar valores temporais após normalizá-los para a mesma precisão (ou comparar instantes em representação numérica de mesma unidade). Porque: um valor lido com precisão de segundos jamais é igual ao original com microssegundos, e igualdade falha sem erro visível.
14. **DEVE** testar ida e volta (gravar, ler, comparar) com um valor que use todos os dígitos de precisão da camada mais fina, em cada caminho de persistência e transporte. Porque: é o único meio confiável de detectar perda silenciosa.
15. **EVITAR** usar marca de tempo de alta resolução como chave de unicidade ou de ordenação total. Porque: colisões aparecem quando alguma camada reduz a precisão; use sequência ou identificador ordenável ([13-identificadores-ordenaveis-por-tempo](./13-identificadores-ordenaveis-por-tempo.md)).
16. **EVITAR** representar tempo como ponto flutuante binário (segundos fracionários). Porque: o número de dígitos significativos é fixo (cerca de 15 a 16 decimais); com época atual em segundos restam resoluções da ordem de décimos de microssegundo, que variam com a magnitude. Ver [06-representacao-numerica-e-precisao-decimal](./06-representacao-numerica-e-precisao-decimal.md).

### Faixa e época

17. **DEVE** usar inteiros de 64 bits (ou tipo temporal de faixa ampla) para qualquer número de época. Porque: inteiro com sinal de 32 bits em segundos termina em 2038-01-19T03:14:07Z e vira 1901-12-13T20:45:52Z; sem sinal vai até 2106-02-07T06:28:15Z, mas perde datas anteriores a 1970.
18. **DEVE** verificar a faixa do tipo de destino antes de gravar datas muito distantes (vencimentos de 30 anos, certificados, contratos longos, "sem data fim"). Porque: tipos com faixa limitada a 2038 ou 2106 rejeitam ou corrompem o valor em silêncio.
19. **DEVE** usar valor sentinela para "sem fim" apenas se ele couber em **todas** as camadas; preferir ausência explícita (nulo ou campo opcional) a uma data máxima. Porque: sentinelas como 9999-12-31 estouram em tipos mais estreitos e em conversões para época em nanossegundos.
20. **DEVERIA** calcular a faixa efetiva de cada camada pela fórmula `2^(bits-1) / unidades_por_segundo` (e `2^bits` para sem sinal) e registrá-la na documentação do contrato. Porque: inteiro de 64 bits em nanossegundos cobre só cerca de ±292 anos em torno de 1970 (até abril de 2262), enquanto em milissegundos cobre centenas de milhões de anos.
21. **DEVE** tratar tipos que representam números muito grandes em representação de ponto flutuante de dupla precisão como seguros apenas até 2^53 em inteiros exatos; milissegundos de época cabem, nanossegundos não. Porque: acima disso, inteiros consecutivos deixam de ser representáveis e o valor muda sem aviso.

### Números de época e unidades

22. **DEVE** nomear a unidade no identificador do campo (`criado_em_ms`, `expira_em_s`) ou, melhor, usar formato textual padronizado em vez de número nas interfaces entre sistemas. Porque: o inteiro de 10 dígitos pode ser segundos, o de 13 milissegundos, o de 16 microssegundos, o de 19 nanossegundos, e a heurística por número de dígitos falha para datas próximas de 1970 e para negativos.
23. **DEVE** documentar, para número de época, a unidade, a faixa, a época (1970 não é universal) e se o valor conta segundos intercalares. Porque: a maioria das contagens de época **ignora** segundos intercalares; duas contagens com tratamentos diferentes divergem em dezenas de segundos.
24. **EVITAR** detectar a unidade por magnitude em código de produção. Porque: transforma erro de contrato em dado errado silencioso (ano 1970 ou ano 50000).
25. **DEVERIA** converter número de época para o tipo temporal da linguagem **uma única vez**, na borda, com a unidade explícita. Porque: espalhar conversões multiplica os pontos de erro de fator mil.

### Formato textual

26. **DEVE** trafegar instantes como texto RFC 3339 com offset obrigatório (`Z` ou `±hh:mm`), separador `T` em maiúscula e relógio de 24 horas. Porque: é um perfil restrito e interoperável de ISO 8601, sem as ambiguidades de formas parciais ou sem zona.
27. **DEVE** rejeitar na entrada qualquer data e hora sem offset quando o campo for instante, em vez de assumir fuso da máquina. Porque: o valor sem zona não é um instante; assumir fuso do servidor produz resultados diferentes por ambiente.
28. **DEVE** emitir, para ordenação lexicográfica, valores no **mesmo** offset (preferencialmente `Z`), com o **mesmo** número de dígitos fracionários e sem pontuação opcional. Porque: RFC 3339 só garante ordem alfabética igual à cronológica sob essas três condições.
29. **DEVE** emitir offsets em minutos inteiros e anos de quatro dígitos. Porque: o formato não representa offsets históricos fracionários de minuto nem anos fora de 0000-9999.
30. **DEVE** usar o sufixo de zona de RFC 9557 (`2030-03-10T09:00:00-03:00[região/cidade]`) quando o valor trafegado for compromisso zonado, mantendo o offset e o nome da zona juntos. Porque: o offset dá o instante conhecido hoje e o nome dá a intenção; sem os dois o receptor perde um deles.
31. **DEVE** tratar offset e zona divergentes como erro (ou resolver por política explícita, preferindo a hora civil e a zona) quando a marca for crítica. Porque: regras mudam e uma string antes coerente pode tornar-se incoerente.
32. **DEVE** transportar hora civil futura **sem** offset (`2030-03-10T09:00:00`) acompanhada de campo de zona, ou com o sufixo de zona, e nunca como instante pré-convertido. Porque: converter antes de trafegar fixa a previsão de hoje no meio do caminho.
33. **EVITAR** formatos regionais, nomes de mês, abreviações de fuso (`CST`, `IST`) e meses antes de dias. Porque: abreviações são ambíguas (a mesma sigla designa fusos distintos) e formatos locais não ordenam nem se interpretam de forma única.
34. **EVITAR** gerar o segundo `60` de segundo intercalar; aceitá-lo na entrada só como dado histórico, até 2016-12-31. Porque: a maioria das bibliotecas o rejeita e não há novos previstos (ver [01](./01-modelo-de-tempo-e-tipos-temporais.md)).

### Conversões implícitas

35. **DEVE** fixar explicitamente, em toda conexão ao armazenamento e em todo processo, o fuso de sessão e de runtime em UTC (ou eliminar a dependência dele). Porque: colunas que convertem entre fuso da sessão e UTC devolvem valores diferentes quando a sessão muda entre gravação e leitura.
36. **DEVE** ligar o valor ao tipo temporal do driver com tipo de instante (ou texto com offset), nunca com texto sem zona nem com tipo "data e hora local" do runtime. Porque: o driver pode converter local→UTC usando o fuso da máquina do cliente.
37. **DEVE** saber, para cada tipo de coluna temporal, se ele (a) converte para UTC na gravação e reconverte na leitura segundo a sessão, (b) guarda a hora literal sem converter, ou (c) guarda o instante e o offset original. Porque: o nome do tipo ("com fuso") engana: na maioria dos motores significa "normalizado para UTC, zona original descartada", não "guarda a zona".
38. **DEVE** conferir que literais com offset recebem tipo de instante explícito; em alguns motores um literal tipado de forma genérica ignora o offset e o trata como hora local. Porque: o offset é descartado sem erro.
39. **DEVE** configurar o serializador de cada linguagem para emitir instante em UTC com precisão explícita e rejeitar entrada sem offset. Porque: padrões de serializadores formatam no fuso local da máquina ou como número de época em unidade variável.
40. **DEVERIA** impedir, por teste de integração em CI, que o fuso do ambiente (máquina, contêiner, sessão do banco) afete algum valor: rodar a suíte com fusos de offsets e horários de verão diferentes, incluindo um com meia hora de offset. Porque: o defeito só aparece quando o ambiente muda.
41. **EVITAR** funções de "agora" que devolvem hora local. Porque: a hora local entra na camada de persistência com o fuso do servidor; origem do relógio em [05-relogio-como-dependencia](./05-relogio-como-dependencia.md).
42. **EVITAR** converter instante para hora civil (e voltar) dentro do pipeline; converter só na apresentação, com a zona do usuário. Porque: cada ida e volta é uma chance de ambiguidade e de erro de salto de horário de verão.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O fato já aconteceu (log, pagamento, criação, evento de sensor) | Gravar instante normalizado em UTC, precisão declarada | — |
| O fato é futuro e depende de relógio local (agenda, consulta, voo, abertura) | Gravar hora civil + zona geográfica; derivar e cachear o instante com versão das regras | Se for futuro mas definido em UTC por natureza (expiração de token, TTL de cache), gravar instante |
| A hora local de quem criou importa no passado | Gravar instante + zona (ou offset vigente) | Só instante |
| O valor não é um ponto no tempo (aniversário, feriado, validade "até o fim do dia") | Tipo civil sem offset (data, hora ou data-hora) | — |
| Precisão exigida ≤ segundos | Gravar e trafegar com 0 dígitos fracionários | Subir para 3 ou 6 dígitos, conforme o menor comum da cadeia |
| Precisão exigida de nanossegundos | Manter inteiro de 64 bits em nanossegundos só se a faixa (até ~2262) bastar; senão separar segundos e nanos em dois campos | Reduzir para microssegundos |
| Interface externa ou arquivo legível | Texto RFC 3339 em UTC com `Z` e fração fixa | Número de época só se unidade e faixa estiverem no contrato |
| Interface interna de alto volume, com contrato versionado | Inteiro 64 bits com unidade no nome do campo | Texto padronizado |
| Valor zonado trafega entre sistemas | RFC 9557: offset + `[zona]` | Hora civil sem offset + campo de zona |
| Dado pode ser anterior a 1970 ou posterior a 2038 | Tipo com faixa ampla ou inteiro de 64 bits com sinal | Rejeitar na entrada com erro explícito |
| Precisa ordenar por texto | UTC, mesma fração, mesma forma, sem pontuação opcional | Ordenar por valor numérico derivado |
| Dado histórico com segundo `60`, ou data distante | Tratar na borda: normalizar ou rejeitar | — |

> Nota (posição minoritária): a recomendação dominante, de tratar UTC como padrão quando em dúvida, aparece em guias de padronização; o contraponto de que "gravar só UTC não é bala de prata" vale especificamente para o futuro. Há quem prefira a variante "instante + zona + versão de regras" (mantém o instante já calculado e a versão para recomputar) à variante "hora civil + zona como fonte, instante derivado". A segunda é adotada aqui porque mantém a intenção original e evita precisar de várias versões de tabela de regras.

> Nota (posição minoritária): alguns guias aceitam manter offsets originais em valores de instante para auditoria. Aqui, o offset é guardado em coluna separada quando importa; o valor principal permanece normalizado para comparabilidade.

## Checklist

**Ao planejar**

- [ ] Cada campo temporal está classificado: instante passado, compromisso futuro, valor civil flutuante ou duração.
- [ ] Para compromisso futuro: hora civil + zona geográfica como fonte; instante derivado marcado como recalculável.
- [ ] Precisão decidida e registrada por campo; política de redução (truncar ou arredondar) escolhida e aplicada na entrada.
- [ ] Faixa mínima e máxima de cada camada calculada; datas extremas (sem fim, longo prazo) verificadas contra a menor faixa.
- [ ] Números de época só onde necessário; unidade, época e tratamento de segundos intercalares documentados.
- [ ] Formato textual de interface definido (RFC 3339 em UTC; RFC 9557 quando zonado) e ordenável.
- [ ] Fuso de sessão do armazenamento, do runtime e do serializador fixados em UTC, ou independência demonstrada.
- [ ] Política para hora inexistente e ambígua registrada.
- [ ] Processo de atualização da tabela de regras de fuso e de recálculo dos instantes derivados definido.

**Ao revisar**

- [ ] Nenhum campo de instante aceita texto sem offset.
- [ ] Nenhum campo de compromisso futuro guarda só instante ou só offset.
- [ ] Nenhum inteiro de época tem 32 bits nem unidade implícita.
- [ ] Nenhuma comparação de igualdade entre valores de precisões diferentes.
- [ ] Existe teste de ida e volta com precisão máxima em cada camada (armazenamento, serialização, cliente).
- [ ] A suíte roda com fusos diferentes do UTC, incluindo um com offset fracionário e um com horário de verão.
- [ ] Nenhum literal temporal depende do fuso da máquina ou da sessão.
- [ ] Nenhuma sentinela de "sem fim" que estoura algum tipo; ausência modelada como nulo.
- [ ] Valores ordenados por texto compartilham offset, fração e forma.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Agendamentos futuros gravados só em UTC; após mudança de regra de fuso, eventos disparam uma hora cedo ou tarde | Gravar hora civil + zona como fonte e recalcular o instante derivado |
| Coluna "com fuso" assumida como guardando a zona; relatórios por dia local divergem | Gravar a zona em coluna própria; o tipo só normaliza para UTC |
| Horas "deslocadas" por 3, 5 ou 8 horas em apenas um ambiente | Eliminar fuso de ambiente: sessão, runtime e driver em UTC; teste em CI com fusos variados |
| Aniversário ou feriado exibido no dia anterior para alguns usuários | Tipo civil sem offset; não converter para instante |
| Registro lido não é igual ao gravado (igualdade falha, deduplicação perde) | Normalizar precisão na entrada; comparar após normalização; teste de ida e volta |
| Chave de ordenação por timestamp com colisões ou ordem trocada em lotes | Sequência ou identificador ordenável; precisão nunca é desempate |
| Datas de "validade eterna" 9999-12-31 rejeitadas ou viram 1901 | Nulo para "sem fim"; tipos de 64 bits; checagem de faixa |
| Valor de época com ano 1970 ou ano 50000 | Unidade no nome do campo; conversão única na borda; sem heurística por dígitos |
| Sistema falha em 2038 ou 2106 | Inteiro de 64 bits; auditar bibliotecas, drivers, tipos de coluna e sistemas de arquivo |
| Ordenação alfabética de datas em texto fora de ordem | Mesmo offset, mesma fração, sem pontuação opcional; preferir `Z` fixo |
| Texto com abreviação de fuso (`CST`) interpretado com fuso errado | Nome de zona geográfica ou offset numérico |
| String zonada com offset e zona incoerentes aceita e usada | Marca crítica ou política: rejeitar ou preferir hora civil + zona |
| Tempo em ponto flutuante com erro de microssegundos | Inteiro em unidade fixa, ou segundos + nanos |
| Prazo "às 18h de sexta" convertido para UTC na entrada, perde a intenção | Guardar a origem; derivar o instante |

## Exemplo agnóstico

Esquema neutro para um agendamento futuro e para um fato passado.

```
-- Fato passado: instante, UTC, precisão de microssegundos
TABELA pagamento
  id                 identificador
  recebido_em        INSTANTE(precisão=6)         -- normalizado para UTC na entrada
  recebido_zona      TEXTO OPCIONAL               -- só se relatório local exigir

-- Compromisso futuro: fonte = hora civil + zona; derivados = cache
TABELA consulta
  id                 identificador
  inicio_local       DATA_HORA_CIVIL(precisão=0)  -- "2030-03-10T09:00:00", sem offset
  zona               TEXTO NÃO NULO               -- "região/cidade", nunca offset
  politica_ambigua   ENUM(primeira, segunda, rejeitar)
  inicio_instante    INSTANTE(precisão=0)         -- derivado, recalculável
  regras_versao      TEXTO                        -- versão da tabela de regras usada
  ÍNDICE (inicio_instante)

FUNÇÃO agendar(entrada_local, zona, politica)
  SE zona NÃO ESTÁ em tabela_de_zonas: REJEITAR
  instante = resolver(entrada_local, zona, politica)   -- falha em hora inexistente
  GRAVAR (entrada_local, zona, politica, instante, versao_atual())

FUNÇÃO ao_atualizar_regras()
  -- margem de 1 dia: a regra nova pode levar ao futuro o que a antiga punha no passado
  PARA CADA consulta COM regras_versao != versao_atual() E inicio_instante >= agora - 1 dia
    novo = resolver(inicio_local, zona, politica_ambigua)   -- em erro, marcar para decisão do usuário
    EM UMA TRANSAÇÃO:
      ATUALIZAR inicio_instante = novo, regras_versao = versao_atual()     -- versão avança mesmo sem mudar o instante
        SE inicio_local, zona E regras_versao AINDA SÃO os lidos           -- 0 linhas: foi remarcada, pular
      SE atualizou E novo != instante lido: GRAVAR aviso na tabela de saída
  -- percurso completo sob queda e concorrência: tópico 02, rotina de reconciliação
```

Transporte entre serviços:

```
-- Instante (passado):          "2026-12-02T14:30:05.123456Z"
-- Compromisso zonado (futuro): "2030-03-10T09:00:00-03:00[região/cidade]"
-- Civil flutuante (aniversário): "1990-07-21"
-- Época numérica (só se o contrato declarar): { "criado_em_ms": 1796221805123 }
```

Teste de ida e volta (qualquer camada):

```
v = instante("2026-12-02T14:30:05.123456Z")
gravar(v); w = ler()
AFIRMAR w == v                       -- falha se alguma camada truncou
AFIRMAR texto(w) == "2026-12-02T14:30:05.123456Z"
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 8 (The Trouble with Distributed Systems: relógios de parede e monotônicos, carimbos de tempo, precisão) — https://dataintensive.net/ — embasa: contexto do livro e do capítulo (a página oficial foi aberta, mas o texto do capítulo não foi acessível; a regra sobre relógios e precisão de carimbos de tempo é citada por conhecimento consolidado: não aberto) e confirmada pelas demais fontes abertas.

**Artigos/papers**

- IETF, RFC 3339, *Date and Time on the Internet: Timestamps* — https://www.rfc-editor.org/rfc/rfc3339 — embasa: offset como "local menos UTC", `Z` e `-00:00`, segundo intercalar, ordenação lexicográfica sob mesma zona e mesma fração, aviso contra hora local sem zona, offsets em minutos inteiros.
- IETF, RFC 9557, *Date and Time on the Internet: Timestamps with Additional Information* — https://www.rfc-editor.org/rfc/rfc9557 — embasa: sufixo `[região/cidade]`, marca crítica `!`, tratamento de inconsistência entre offset e zona, nova semântica de `Z`, desaconselhamento de zona só com offset.

**Blogs**

- Jon Skeet, *Storing UTC is not a silver bullet* — https://codeblog.jonskeet.uk/2019/03/27/storing-utc-is-not-a-silver-bullet — embasa: dado de origem (hora civil + zona) separado do derivado (UTC), falha de UTC para eventos futuros, hora ambígua e inexistente, instante de máquina em UTC.

**Sites/guias de referência**

- W3C, *Working with Time and Time Zones* — https://www.w3.org/TR/timezone/ — embasa: UTC como padrão para armazenar e trocar, zona (não offset) para eventos futuros, tipos flutuantes para valores não instantâneos, offsets mistos dificultam comparação, ausência de guia sobre precisão.
- Wikipedia, *Year 2038 problem* — https://en.wikipedia.org/wiki/Year_2038_problem — embasa: limite de 32 bits com sinal em 2038-01-19T03:14:07Z, retorno a 1901, limite sem sinal em 2106, mitigação com 64 bits.
- TC39, *Temporal documentation* — https://tc39.es/proposal-temporal/docs/ — embasa: separação instante / data-hora civil / data-hora zonada, serialização com RFC 3339 e RFC 9557, exemplo de fração de 7 dígitos.
- PostgreSQL, *Date/Time Types* — https://www.postgresql.org/docs/current/datatype-datetime.html — embasa: tipo "com fuso" normaliza para UTC e descarta a zona original, resolução de 1 microssegundo, entrada sem zona lida no fuso da sessão, saída convertida para o fuso da sessão, literal genérico que ignora o offset.
- MySQL, *Date and Time Data Types* — https://dev.mysql.com/doc/refman/8.4/en/datetime.html — embasa: tipo de instante convertido entre fuso da sessão e UTC (e tipo de hora literal que não converte), limite de 2038 no tipo de instante, faixa de nove mil anos no tipo de hora literal, até 6 dígitos de fração.
