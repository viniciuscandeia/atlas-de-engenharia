---
assunto: tempo-dinheiro-e-identificadores
topico: antipadroes-e-criterios-de-escolha
resumo: "Catálogo dos erros recorrentes com tempo, dinheiro, identificadores e texto, tabelas de decisão por tipo de fato, checklist de revisão, casos-limite obrigatórios em testes e estratégias para corrigir dados já gravados errados."
quando_ler: "ao revisar um projeto ou um diff que toca data/hora, valores monetários, chaves públicas ou texto; ao escolher tipo temporal, representação numérica, estratégia de ID ou forma de normalização; ao planejar a correção de dados históricos gravados com fuso, precisão ou codificação errados."
relacionados: [tempo-dinheiro-e-identificadores/01-modelo-de-tempo-e-tipos-temporais, tempo-dinheiro-e-identificadores/02-fusos-horarios-e-horario-de-verao, tempo-dinheiro-e-identificadores/03-persistencia-e-transporte-de-tempo, tempo-dinheiro-e-identificadores/04-aritmetica-de-calendario-e-recorrencia, tempo-dinheiro-e-identificadores/05-relogio-como-dependencia, tempo-dinheiro-e-identificadores/06-representacao-numerica-e-precisao-decimal, tempo-dinheiro-e-identificadores/07-arredondamento, tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro, tempo-dinheiro-e-identificadores/09-multiplas-moedas-e-cambio, tempo-dinheiro-e-identificadores/10-propriedades-e-criterios-de-identificadores, tempo-dinheiro-e-identificadores/11-identificadores-sequenciais, tempo-dinheiro-e-identificadores/12-identificadores-aleatorios, tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo, tempo-dinheiro-e-identificadores/14-identificadores-expostos-e-legiveis, tempo-dinheiro-e-identificadores/15-unicode-e-codificacao-de-texto, tempo-dinheiro-e-identificadores/16-normalizacao-e-comparacao-de-texto, tempo-dinheiro-e-identificadores/17-ordenacao-de-texto, tempo-dinheiro-e-identificadores/18-formatacao-e-interpretacao-por-locale, testes-e-qualidade, decisoes-e-documentacao, banco-de-dados]
---
# Antipadrões e critérios de escolha em tempo, dinheiro, identificadores e texto

Este tópico é uma síntese para decisão e revisão. Não ensina cada técnica: para o detalhe, siga os links por antipadrão e por decisão. Para técnicas de teste (propriedade, mutação, dados de teste), veja [../testes-e-qualidade/](../testes-e-qualidade/). Para registrar decisões difíceis de reverter, veja [../decisoes-e-documentacao/](../decisoes-e-documentacao/). Para backfill e migração no banco, veja [../banco-de-dados/INDICE.md](../banco-de-dados/INDICE.md).

## Conceitos

**Os quatro domínios têm a mesma estrutura de falha.** Em tempo, dinheiro, identificadores e texto, o sistema recebe uma coisa do mundo real (um momento, um valor, uma entidade, uma palavra) e a reduz a um tipo de máquina (inteiro, ponto flutuante, sequência de bytes). Os erros nascem quando a redução descarta informação que o mundo real exigia ou quando uma representação de apresentação é promovida a dado. Quase todo antipadrão abaixo é uma das cinco falhas:

1. **Informação descartada na gravação**: zona do fuso, moeda, escala, regra de arredondamento, forma de normalização. Depois de gravado sem ela, não se recupera.
2. **Representação confundida com fato**: deslocamento tratado como fuso, texto formatado tratado como valor, ID tratado como significado.
3. **Unidade errada para a operação**: bytes para medir texto visível, binário para decimal, ordem de inserção como ordem de acontecimento.
4. **Decisão implícita e divergente**: dois componentes arredondam, normalizam ou convertem de formas diferentes sem que ninguém tenha escolhido.
5. **Valor sem fronteira declarada**: zona, moeda, codificação ou escala assumidas por convenção local e não carregadas junto do valor.

**Fato original versus valor derivado.** A regra mais reutilizável do assunto: guarde o que a pessoa ou o sistema de origem efetivamente informou (fato-fonte) e trate conversões como valores derivados que podem ser recalculados. Um compromisso futuro em horário local é um fato-fonte (data civil, hora civil, identificador de zona); o instante em UTC é derivado e pode mudar quando as regras da zona mudam. Um valor monetário é fato-fonte como inteiro na menor unidade mais a moeda; o texto "R$ 1.234,56" é derivado. Um nome digitado é fato-fonte; a forma normalizada para busca é derivada.

**O que é difícil de reverter.** Dado gravado sem informação não volta. Chave pública exposta não pode ser retirada de clientes e integrações. Tipo numérico de coluna monetária, escala e regra de arredondamento afetam todo valor histórico. Forma de normalização e codificação afetam índices e unicidade. Essas são as decisões que merecem registro formal (seção Decisões, última tabela).

**Posição dominante.** As fontes consultadas convergem em: decidir conscientemente o que armazenar e o que derivar; usar UTF-8 como codificação única; não usar ponto flutuante binário para valores que exigem exatidão decimal; não atribuir significado nem função de segurança a identificadores. A divergência relevante (UTC como armazenamento padrão versus fato-fonte local) está resolvida na primeira nota minoritária.

## Regras

### Tempo

1. **DEVE** gravar todo instante (algo que já aconteceu ou que uma máquina registrou) como ponto absoluto na linha do tempo, sem depender de zona local. Porque: hora local sem zona é ambígua e não ordena entre regiões. Ver [01](./01-modelo-de-tempo-e-tipos-temporais.md) e [03](./03-persistencia-e-transporte-de-tempo.md).
2. **DEVE** gravar compromisso futuro em horário civil (ex.: reunião, vencimento local, abertura de loja) como data civil + hora civil + identificador de zona nomeada, e derivar o instante quando preciso. Porque: as regras de uma zona podem mudar entre a gravação e o evento, e o instante calculado hoje fica errado. Ver [02](./02-fusos-horarios-e-horario-de-verao.md).
3. **DEVE** guardar identificador de zona nomeada (região), nunca apenas deslocamento fixo, quando a zona importa para o futuro. Porque: deslocamento descreve um momento, não as regras de transição daquela região.
4. **DEVE** definir política explícita e testada para hora local inexistente (salto de início de horário de verão) e ambígua (repetição no fim). Porque: o comportamento padrão de cada biblioteca difere e o resultado silencioso é erro de uma hora.
5. **DEVE** obter "agora" por uma dependência injetável, e usar relógio monotônico para medir duração. Porque: relógio de parede salta e recua; teste com relógio real não é reproduzível. Ver [05](./05-relogio-como-dependencia.md).
6. **DEVE** tratar "um dia" e "24 horas" como conceitos distintos e somar meses e anos em calendário civil, com regra declarada para dia inexistente (31 de um mês curto). Porque: dia civil pode ter 23 ou 25 horas; mês tem tamanho variável. Ver [04](./04-aritmetica-de-calendario-e-recorrencia.md).
7. **DEVE** transportar tempo entre sistemas em formato textual padronizado e inequívoco (data e hora com designador de zona ou deslocamento), nunca em formato regional. Porque: "03/04" é abril ou março conforme o leitor.
8. **EVITAR** guardar apenas texto formatado de data. Porque: formato de exibição é dado derivado e perde precisão, zona e ordenação.

### Dinheiro

9. **DEVE** representar valor monetário como quantidade decimal exata ou inteiro na menor unidade, acompanhado da moeda, nunca como ponto flutuante binário. Porque: frações decimais simples não têm representação binária exata e o erro se acumula. Ver [06](./06-representacao-numerica-e-precisao-decimal.md) e [08](./08-modelagem-de-dinheiro.md).
10. **DEVE** obter o número de casas decimais da tabela de moedas, não de constante global (zero, duas, três ou quatro casas existem). Porque: assumir duas casas quebra moedas sem subunidade e moedas com três casas.
11. **DEVE** declarar uma única regra de arredondamento (modo, escala, momento) por tipo de cálculo e aplicá-la em um único lugar. Porque: componentes que arredondam de formas diferentes produzem centavos de divergência entre telas, extratos e conciliação. Ver [07](./07-arredondamento.md).
12. **DEVE** distribuir (ratear) valores com algoritmo de alocação que preserva a soma exata (o resto vai para parcelas definidas), em vez de dividir e arredondar cada parte. Porque: 100,00 em três partes arredondadas ao mais próximo soma 99,99, e 200,00 soma 200,01.
13. **DEVE** impedir soma, subtração e comparação entre moedas diferentes sem conversão explícita, com taxa, data e fonte da taxa registradas. Porque: o tipo precisa tornar o erro impossível, não improvável. Ver [09](./09-multiplas-moedas-e-cambio.md).
14. **DEVE** manter precisão maior em cálculos intermediários (taxas, juros, impostos unitários) e arredondar só no momento que a regra de negócio determina. Porque: arredondar cedo acumula erro; arredondar tarde demais diverge do documento emitido.
15. **EVITAR** usar valor formatado, com símbolo e separadores, como representação de armazenamento ou de transporte entre serviços. Porque: separadores decimais variam por região e a leitura inverte milhar e fração.

### Identificadores

16. **DEVE** separar identidade técnica interna de chave exposta externamente quando a enumeração, a contagem de registros ou a ordem de criação forem sensíveis. Porque: ID sequencial exposto revela volume de negócio e permite varredura. Ver [11](./11-identificadores-sequenciais.md) e [14](./14-identificadores-expostos-e-legiveis.md).
17. **DEVE** tratar identificador como opaco: sem significado embutido (região, tipo, ano, cliente) que o sistema ou terceiros decodifiquem. Porque: o atributo muda, o ID não pode mudar, e o significado vira contrato implícito.
18. **DEVE** garantir autorização por verificação de acesso ao recurso, nunca pelo sigilo ou imprevisibilidade do ID. Porque: IDs vazam em logs, URLs, e-mails e histórico de navegador.
19. **DEVE** escolher estratégia de ID pelas propriedades exigidas (unicidade global, geração descentralizada, ordenação, localidade de índice, legibilidade, imprevisibilidade) e registrar a escolha. Porque: trocar a estratégia depois exige migrar chaves e todas as referências. Ver [10](./10-propriedades-e-criterios-de-identificadores.md).
20. **DEVERIA** usar identificador ordenável por tempo para chave primária de alto volume em índice ordenado, e identificador aleatório quando o tempo de criação não pode vazar. Porque: aleatórios inserem em posições arbitrárias do índice; ordenáveis vazam o instante de criação. Ver [12](./12-identificadores-aleatorios.md) e [13](./13-identificadores-ordenaveis-por-tempo.md).
21. **DEVE** exigir lacuna zero apenas onde a lei ou o negócio exige (numeração fiscal) e gerar essa numeração em etapa própria, separada do ID técnico. Porque: sequências de banco têm lacunas por transações revertidas; numeração sem lacuna serializa a escrita.
22. **EVITAR** chave derivada de nome ou outro atributo mutável (inclusive identificadores determinísticos baseados em nome) como chave primária. Porque: se o nome muda, o identificador muda e as referências quebram.

### Texto

23. **DEVE** usar uma única codificação (UTF-8) em armazenamento, transporte e memória, declarada em cada fronteira, e rejeitar ou sinalizar bytes inválidos em vez de deixá-los passar. Porque: texto sem codificação declarada não tem significado definido. Ver [15](./15-unicode-e-codificacao-de-texto.md).
24. **DEVE** distinguir três unidades: unidade de codificação (byte), ponto de código e grafema (o que o usuário percebe como um caractere). Usar byte para limite de armazenamento, grafema para cursor, seleção e truncamento visível. Porque: um emoji ou letra com acento composta pode ocupar de 1 a mais de 10 bytes e ainda ser um único caractere percebido.
25. **DEVE** truncar texto sem cortar no meio de ponto de código ou de grafema. Porque: cortar por contagem de bytes produz sequência inválida ou sinal combinante órfão.
26. **DEVE** normalizar (forma canônica única) antes de comparar, indexar por igualdade ou aplicar unicidade, e comparar texto de identificador de login ou chave de busca com política explícita (normalização + dobra de caixa + regras de confusáveis quando há risco de falsificação). Porque: o mesmo texto visível tem múltiplas sequências de pontos de código e a igualdade por bytes é falso negativo. Ver [16](./16-normalizacao-e-comparacao-de-texto.md).
27. **DEVE** ordenar texto para exibição com regra de ordenação (collation) do idioma do leitor, e usar comparação binária apenas para chaves técnicas. Porque: ordem de pontos de código não é ordem alfabética em nenhum idioma natural. Ver [17](./17-ordenacao-de-texto.md).
28. **DEVE** separar dado de formato: valor numérico, data e moeda trafegam em formato canônico e são formatados por locale só na apresentação, e a entrada do usuário é interpretada por locale explícito. Porque: o mesmo texto lê-se diferente em locales diferentes. Ver [18](./18-formatacao-e-interpretacao-por-locale.md).
29. **EVITAR** impor estrutura a nome de pessoa (primeiro nome e sobrenome obrigatórios, limite curto, apenas ASCII, unicidade). Porque: nomes variam em número de partes, escrita e mudança ao longo da vida; use identificador próprio para distinguir pessoas.

## Decisões

**Qual tipo temporal.**

| Se o fato é... | Faça | Senão |
|---|---|---|
| Algo que aconteceu ou foi registrado por máquina (log, pagamento, criação) | Instante absoluto (ponto na linha do tempo), gravado sem zona local; exiba convertendo para a zona do leitor | Se a zona do local do acontecimento importa à auditoria, grave também o identificador da zona como atributo separado |
| Compromisso futuro em hora de parede de um lugar (reunião, abertura, vencimento local) | Data civil + hora civil + identificador de zona nomeada; derive o instante, recalculando quando as regras mudarem | Se o compromisso é "a partir de agora + duração fixa", use instante + duração |
| Data sem hora (aniversário, vigência, competência) | Data civil pura, sem zona | Nunca converter para instante à meia-noite: some um dia ao mudar de zona |
| Hora sem data (horário de funcionamento recorrente) | Hora civil + regra de recorrência + zona do local | Se for relativo ao usuário, zona do usuário gravada no perfil |
| Quantidade de tempo (prazo, garantia) | Duração exata (segundos) ou período de calendário (meses/dias) conforme a regra de negócio; nunca misturar | Defina o que acontece em dia inexistente |
| Intervalo (vigência, reserva) | Início inclusivo e fim exclusivo, mesma convenção em todo o sistema | Se o negócio exige fim inclusivo por data, converta apenas na fronteira de apresentação |
| Medir tempo decorrido | Relógio monotônico | Relógio de parede só se o valor precisa corresponder a hora do mundo |

**Qual representação numérica.**

| Se o valor é... | Faça | Senão |
|---|---|---|
| Dinheiro, tributo, saldo, tarifa | Inteiro na menor unidade da moeda (escala da tabela de moedas) ou decimal exato com escala fixa; sempre com a moeda | Se a precisão exigida passa da faixa do inteiro, decimal de precisão arbitrária |
| Taxa, percentual, cotação, preço unitário com muitas casas | Decimal exato com escala própria maior que a da moeda; arredonde só no ponto definido | Se o cálculo é estatístico e sem obrigação contábil, ponto flutuante binário é aceitável |
| Medida física, coordenadas, métricas, aprendizado de máquina | Ponto flutuante binário; compare com tolerância | Se há acumulação longa, avalie soma compensada ou decimal |
| Contagem, quantidade discreta | Inteiro | Se a quantidade fracionária é legítima (peso, volume), decimal com unidade explícita |
| Quantia em cripto, ativos com muitas casas | Inteiro na unidade mínima com largura suficiente (verifique estouro) | Decimal de precisão arbitrária |

**Qual estratégia de ID.**

| Se a necessidade é... | Faça | Senão |
|---|---|---|
| Chave interna, banco único, sem exposição externa | Sequência do banco ou inteiro surrogate | Se o sistema vai particionar ou fundir bases, escolha globalmente único desde o início |
| Geração em vários nós sem coordenação, criar antes de gravar, mesclar bases | Identificador globalmente único gerado no cliente ou serviço (aleatório ou ordenável por tempo) | Se um coordenador central é aceitável, faixas de sequência por nó |
| Chave primária de alto volume em índice ordenado | Identificador ordenável por tempo, com monotonicidade dentro do mesmo instante | Se vazar o instante de criação é inaceitável, aleatório com separação entre PK interna e chave externa |
| Chave exposta em URL, API, e-mail | Identificador opaco e não enumerável, com autorização verificada no acesso | Se o volume é baixo e o risco é nulo, sequência com autorização forte (ainda não recomendado) |
| Código que humano digita ou lê por telefone | Identificador curto, legível, sem caracteres confundíveis e com dígito verificador | Se a segurança importa, não use como único segredo |
| Credencial de acesso, token de convite, link secreto | Valor aleatório de fonte criptográfica, com entropia suficiente, com expiração; nunca ID de registro | Nada: não reutilize ID público como segredo |
| Numeração fiscal ou legal sem lacunas | Gerador dedicado, transacional, separado do ID técnico | Se a regra permite lacunas, use sequência comum |
| Entidade identificada por identificador externo (documento, código de produto) | Chave própria + o externo como atributo único com histórico | Se o externo é imutável por contrato, ainda assim prefira chave própria |

**Qual forma de normalização e comparação de texto.**

| Se o texto é... | Faça | Senão |
|---|---|---|
| Chave técnica (código, enum, nome de campo) | Restrinja ao alfabeto ASCII e compare por bytes | Se aceita Unicode, normalize antes |
| Texto livre exibido (descrição, comentário) | Normalize na entrada para a forma canônica de composição única (NFC) e preserve o resto como digitado ([16](./16-normalizacao-e-comparacao-de-texto.md), regras 2 e 3) | Se há risco de ataque visual, aplique validação de confusáveis |
| Identificador digitado pelo usuário (login, e-mail, apelido) | Normalize + dobra de caixa + política de confusáveis; unicidade sobre a forma normalizada; guarde também a forma original | Se o sistema é só-ASCII por contrato, valide e rejeite o resto |
| Busca textual | Índice sobre forma normalizada, sem acento e sem caixa conforme o idioma; mantenha o original | Para busca semântica ou por relevância, motor de busca dedicado |
| Ordenação para exibição | Regra de ordenação do idioma do leitor | Ordem binária só para chaves técnicas |
| Limite de tamanho | Bytes para armazenamento e protocolo; grafemas para o que o usuário vê (campo "máx. 50 caracteres") | Defina a unidade na especificação do campo |

**Decisões que merecem registro formal** (difíceis de reverter; ver [../decisoes-e-documentacao/](../decisoes-e-documentacao/)):

| Decisão | Por que é difícil de reverter | O que registrar |
|---|---|---|
| Estratégia de ID da chave primária e da chave exposta | Toda referência, URL, integração e índice dependem dela | Propriedades exigidas, alternativas descartadas, política de exposição |
| Representação, escala e modo de arredondamento do dinheiro | Todo valor histórico e documento emitido carrega a regra | Escala por tipo de valor, ponto único de arredondamento, tratamento de rateio |
| Tipo temporal por entidade e zona de compromissos | Dado gravado sem zona não volta | Fato-fonte versus derivado, política para hora inexistente e ambígua |
| Codificação e forma de normalização de texto | Muda índices, unicidade e valores de hash | Codificação única, forma canônica, política de dobra de caixa |
| Moeda de relato, fonte e política de taxa de câmbio | Afeta relatórios, contratos e conciliação | Fonte da taxa, hora de corte, quem converte |

> Nota (posição minoritária 1): a recomendação popular "converta tudo para UTC e grave UTC" é correta para instantes passados e registros de máquina, mas é insuficiente para compromissos futuros em hora local. Skeet defende gravar a hora local + zona como fonte da verdade e derivar o UTC, opcionalmente gravando a versão das regras. Outra variante grava hora local + deslocamento, mas ela mistura fato-fonte e derivado, e ainda exige a zona. Este tópico adota a distinção instante versus compromisso civil.

> Nota (posição minoritária 2): parte dos praticantes defende usar ponto flutuante para dinheiro em cálculo analítico e relatórios, desde que a contabilidade oficial use decimal exato. É viável apenas quando o valor nunca é conciliado com o livro-razão. Goldberg não proíbe o ponto flutuante; mostra que fórmulas ingênuas acumulam erro (exemplo de juros diários com erro de cerca de 1,40 em 37 mil) e que a reformulação cuidadosa o reduz. Mesmo assim, o padrão seguro para valores contábeis é decimal exato.

> Nota (posição minoritária 3): defensores de chaves naturais argumentam que um identificador de negócio estável (por exemplo, código regulatório) pode ser a chave primária. A posição dominante em sistemas que evoluem é chave própria opaca + identificador natural como atributo único, porque regras externas mudam.

## Checklist

**Ao planejar**

- [ ] Para cada campo temporal: está classificado como instante, compromisso civil, data pura, hora pura, duração ou intervalo? Há um fato-fonte definido?
- [ ] Compromissos futuros guardam zona nomeada, e há política para hora inexistente e ambígua?
- [ ] O "agora" é uma dependência substituível em testes?
- [ ] Todo valor monetário tem tipo exato, moeda associada e escala vinda da tabela de moedas?
- [ ] Há um único ponto de arredondamento por cálculo, com modo e escala registrados, e um algoritmo de rateio que preserva a soma?
- [ ] A conversão cambial registra taxa, data e fonte?
- [ ] A estratégia de ID está escolhida por propriedades exigidas, com chave interna separada da exposta quando necessário?
- [ ] Nenhum ID carrega significado; nenhum controle de acesso depende do sigilo do ID?
- [ ] Numeração sem lacuna, se exigida, tem gerador próprio?
- [ ] Codificação única definida em armazenamento, transporte e fronteiras; limite de tamanho tem unidade declarada (byte ou grafema)?
- [ ] Política de normalização e comparação de texto definida para identificadores digitados e busca?
- [ ] Decisões difíceis de reverter registradas formalmente?

**Ao revisar**

- [ ] Coluna ou campo de data/hora sem zona e sem convenção documentada (ver 1 em Antipadrões)?
- [ ] Deslocamento fixo usado onde se precisa de zona nomeada?
- [ ] Conta com horas (24, 3600) onde o negócio fala em dias, ou soma de meses por dias?
- [ ] Ponto flutuante binário ou conversão para ele em qualquer ponto do caminho de um valor monetário (inclusive no transporte serializado e no banco)?
- [ ] Constante de duas casas decimais, ou formato regional, no código de dinheiro?
- [ ] Dois componentes arredondando o mesmo valor, ou arredondamento dentro de laço?
- [ ] Divisão de valor seguida de arredondamento de cada parte sem tratar o resto?
- [ ] ID sequencial em URL ou resposta de API pública? ID com partes decodificadas pelo código?
- [ ] Tamanho ou índice de texto medido em unidade que não corresponde ao requisito (contagem de bytes cortando grafema, contagem de "caracteres" que são unidades de codificação)?
- [ ] Comparação de texto por bytes, ou unicidade sem normalização, em dado digitado por pessoa?
- [ ] Texto formatado (data, número, moeda) sendo gravado, comparado, ou parseado como dado?
- [ ] Os testes cobrem os casos-limite da seção abaixo?

## Casos-limite obrigatórios em testes

Os casos abaixo definem o mínimo que um conjunto de testes deve conter. Como produzir dados e usar teste de propriedade ou mutação está em [../testes-e-qualidade/](../testes-e-qualidade/).

**Tempo**

| Caso | O que verifica |
|---|---|
| Hora local que não existe (salto de início de horário de verão) | Política explícita aplicada (avançar, rejeitar ou ajustar), sem exceção ou valor silencioso |
| Hora local que ocorre duas vezes (fim do horário de verão) | Escolha determinística da primeira ou segunda ocorrência |
| Dia com 23 e dia com 25 horas | "Mais 1 dia" mantém a hora civil; "mais 24 horas" muda a hora civil |
| 29 de fevereiro, 31 de mês curto, fim de mês | Soma de meses e anos com regra declarada; ano bissexto e séculos não bissextos |
| Virada de ano, de século e semana do ano em torno de 1º de janeiro | Ano de calendário não é ano de semana |
| Zona com deslocamento fracionário (meia hora ou 45 minutos) | Nenhum código supõe deslocamento em horas inteiras |
| Mudança de regra de zona entre gravação e evento | Compromisso futuro recalculado com a regra nova |
| Instante histórico com segundo 60 e instantes muito antigos ou muito futuros | Faixa do tipo e tratamento do segundo 60 na entrada |
| Duas zonas distintas, mesmo deslocamento no mesmo instante | Identidade da zona não é deduzida do deslocamento |
| Relógio de parede que recua durante medição | Duração medida nunca é negativa |
| Intervalo que toca outro (fim de um = início de outro) | Fim exclusivo evita sobreposição falsa |

**Dinheiro**

| Caso | O que verifica |
|---|---|
| Moeda sem casas decimais, com duas, três e quatro casas | Escala vem da moeda |
| 0,1 + 0,2 e somas de muitas parcelas pequenas | Resultado exato, sem resíduo |
| Rateio de valor indivisível (1,00 em 3; 0,01 em 2) | Soma das partes igual ao total, resto alocado conforme regra |
| Meio exato (x,5 na menor unidade) em valor positivo e negativo | Modo de arredondamento aplicado igualmente nos dois sinais |
| Valor máximo e mínimo do tipo, e multiplicação que estoura | Falha explícita, nunca valor truncado em silêncio |
| Valor zero, negativo (estorno), e menor unidade (um centavo) | Sinal e escala preservados |
| Conversão de ida e volta entre duas moedas | Diferença residual definida e contabilizada |
| Taxa percentual aplicada sobre base grande | Precisão intermediária suficiente |
| Soma de valores em moedas diferentes | Erro de tipo, não resultado numérico |

**Identificadores**

| Caso | O que verifica |
|---|---|
| Duas gerações no mesmo instante, em nós diferentes | Unicidade e monotonicidade dentro do nó |
| Relógio que recua durante geração de ID ordenável | Valores não decrescem ou há falha explícita |
| ID mal formado, vazio, maiúsculo/minúsculo diferente | Rejeição na borda; formato canônico único |
| Enumeração: acesso ao ID de outro dono | Nega por autorização, não por obscuridade |
| Lacuna em sequência após transação revertida | Nenhum fluxo assume ausência de lacuna, exceto numeração fiscal dedicada |
| Estouro do tipo inteiro da chave | Alarme antes do limite e plano de migração |
| ID decodificado por cliente | Cliente trata como opaco |

**Texto**

| Caso | O que verifica |
|---|---|
| Letra acentuada em forma composta e em forma decomposta | Igualdade, busca e unicidade consideram as duas como iguais |
| Emoji, sequência com modificador, bandeira e sequência de junção | Truncamento e contagem por grafema não quebram o símbolo |
| Texto que passa do limite por bytes mas não por grafemas | Mensagem de erro e limite coerentes com a unidade declarada |
| Texto com bytes inválidos, sinal de ordem de bytes e caractere nulo | Rejeição ou higienização definida |
| Letras de formato especial (i turco, "ß", ligaduras) | Dobra de caixa por política, sem suposição de mapeamento 1 para 1 |
| Escritas da direita para a esquerda misturadas com números | Armazenamento em ordem lógica, apresentação correta |
| Caracteres visualmente idênticos de alfabetos diferentes | Política de confusáveis em identificadores |
| Nomes longos, de uma só palavra, com apóstrofo, hífen, espaços e sem sobrenome | Nenhuma validação rejeita nomes legítimos |
| Número e data digitados em locales diferentes | Interpretação com locale explícito, nunca do ambiente |

## Estratégias de correção de dados já gravados incorretamente

O mecanismo de execução (lotes, janelas, bloqueios, expandir-migrar-contrair) está em [../banco-de-dados/INDICE.md](../banco-de-dados/INDICE.md). Aqui está o que decidir antes, por tipo de erro.

1. **Sempre**: congele a causa antes de corrigir (corrija o código que grava, ou o dado errado volta); preserve o valor original em coluna ou tabela de auditoria; calcule o escopo por consulta e meça quantos registros divergem; corrija de forma idempotente e reexecutável; valide por amostra e por invariante (somas, contagens, ordenação); mantenha o plano de reversão enquanto houver leitores do valor antigo.
2. **Hora local gravada sem zona.** O erro é irrecuperável por cálculo se a zona original não for conhecida. Procure a zona em fonte independente (zona do usuário, do estabelecimento, do servidor que gravou, o endereço, o cabeçalho de requisição, o log). Corrija por grupo cuja zona seja determinável. Para o restante, marque como "zona desconhecida" (coluna de qualidade da conversão) em vez de inventar. Para intervalos de horário de verão, registros na hora ambígua exigem regra de desempate documentada. Não use deslocamento atual para converter datas passadas.
3. **Instante gravado como hora local de servidor.** Se a zona do servidor era constante e conhecida, converta com as regras da zona na data de cada registro (não com o deslocamento de hoje). A hora ambígua do fim do horário de verão perde informação: use outra coluna (ordem de inserção, sequência) para desempatar.
4. **Deslocamento gravado no lugar do fuso.** Reconstrua o identificador de zona a partir da localização; onde não for possível, mantenha o deslocamento como fato do passado (válido) e proíba seu uso para cálculo futuro.
5. **Dinheiro em ponto flutuante binário.** Converta para decimal exato com a escala da moeda, arredondando pela regra oficial; reconcilie o total antes e depois contra uma fonte externa (extrato, livro-razão) e registre a diferença como ajuste explícito, não a esconda. Valores já arredondados pelo erro binário podem estar um centavo diferentes do documento emitido: o documento emitido prevalece.
6. **Escala ou arredondamento divergentes entre componentes.** Escolha a regra oficial; recalcule apenas valores ainda não faturados ou liquidados; para os fechados, gere lançamento de ajuste, nunca reescreva o histórico.
7. **Moeda ausente ou assumida.** Infira da origem (conta, país, contrato) com validação por amostra; sem inferência segura, quarentena e tratamento manual. Nunca aplique moeda padrão em massa sem evidência.
8. **ID sequencial exposto.** Não se retira de integrações existentes. Introduza chave externa opaca, passe a emitir a nova, mantenha a antiga aceita por prazo definido com autorização reforçada e limite de taxa, depois descontinue com aviso ao cliente. Se IDs foram usados como credencial, rotacione e invalide.
9. **ID com significado embutido.** Congele o significado nos IDs existentes (não crie novos que o codifiquem), mova o atributo para coluna própria, e passe a ler o atributo da coluna. A troca do identificador em si só vale a pena se houver ganho de segurança ou de escalabilidade que pague as referências.
10. **Texto em codificação errada ("mojibake").** Identifique a cadeia de conversões incorretas (bytes de uma codificação lidos como outra, possivelmente mais de uma vez). A reversão só é exata quando a conversão errada foi injetiva; caracteres substituídos por marcador de substituição ou por ponto de interrogação foram perdidos de fato. Reverta por amostragem, mantenha o original, e corrija a fronteira (declaração de codificação, conexão, arquivo) antes.
11. **Texto não normalizado, com unicidade violada na prática.** Normalize em coluna derivada, detecte colisões antes de criar a restrição de unicidade, resolva colisões com a regra de negócio (mesclar, sufixar, contato), e só depois torne a restrição obrigatória.
12. **Texto truncado em meio a grafema.** O trecho perdido não volta; restaure da fonte original se existir, senão remova o resíduo inválido e aumente o limite com a unidade correta.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| **1. Hora local sem zona gravada**: coluna de data e hora sem convenção, "funciona" na máquina do desenvolvedor, números mudam após mudar a configuração do servidor | Instante absoluto para fatos passados; zona nomeada para compromissos; convenção de armazenamento declarada e testada |
| **2. Deslocamento tratado como fuso**: grava "-03:00" e depois calcula datas futuras ou soma dias a partir dele | Gravar identificador de zona nomeada; deslocamento descreve apenas aquele momento |
| **3. "Tudo em UTC" aplicado a compromisso futuro**: contagem regressiva termina uma hora antes ou depois do evento após mudança de regra de zona | Gravar hora civil + zona; derivar instante |
| **4. Dia = 24 horas, mês = 30 dias**: prazos que mudam de hora civil após transição, vencimento em dia inexistente | Aritmética de calendário civil com regra de dia inexistente |
| **5. "Agora" lido de relógio global no meio do domínio**: testes dependem da data, ou duração negativa em produção | Relógio como dependência; monotônico para duração |
| **6. Ponto flutuante binário para dinheiro**: 0,1 + 0,2 diferente de 0,3, totais divergentes em um ou dois centavos, comparação com tolerância em valor monetário | Decimal exato ou inteiro na menor unidade, com moeda |
| **7. Duas casas decimais por constante**: erro com moedas sem subunidade ou com três casas | Escala vinda da tabela de moedas |
| **8. Arredondamento implícito**: conversão de tipo trunca, a biblioteca arredonda por padrão, o banco e a aplicação usam modos diferentes | Regra única declarada; arredondar em um só ponto; teste do meio exato |
| **9. Arredondamento divergente entre componentes**: tela, nota, extrato e conciliação diferem em centavos | Centralizar o cálculo; documentos emitidos guardam os valores finais, não os recalculam |
| **10. Rateio por divisão e arredondamento**: parcelas somam diferente do total | Algoritmo de alocação com resto distribuído |
| **11. Soma de moedas diferentes**: totais sem sentido em relatórios | Tipo que carrega a moeda e proíbe a operação |
| **12. ID sequencial exposto**: URLs com números crescentes, volume de negócio inferível, varredura por incremento, acesso a recursos de terceiros | ID externo opaco + autorização por recurso |
| **13. ID com significado embutido**: código que fatia o ID para saber região, tipo ou ano; ID que muda quando o atributo muda | ID opaco; atributo em coluna própria |
| **14. ID como segredo**: link "secreto" é só o ID do registro, sem expiração | Token aleatório criptográfico com expiração, separado do ID |
| **15. Chave aleatória de alta entropia em índice ordenado sob alto volume**: gravações lentas, páginas de índice divididas | Identificador ordenável por tempo, ou separar PK interna de chave externa |
| **16. Numeração sem lacuna sobre sequência comum**: lacunas após rollback quebram regra fiscal ou serializa a escrita | Gerador dedicado para a numeração legal |
| **17. Comparação de texto por bytes**: "José" cadastrado duas vezes (composto e decomposto), busca que não acha o que está na tela | Normalizar antes de comparar; política de dobra de caixa; guardar original |
| **18. Truncamento por bytes**: texto cortado com caractere inválido, símbolo partido, marcador "?" no fim | Truncar por limite de grafema; limite de armazenamento em bytes tratado separado |
| **19. "Tamanho" ambíguo**: o limite de "50 caracteres" permite 25 ou 50 conforme a língua da entrada | Declarar unidade (byte, ponto de código ou grafema) por campo |
| **20. Codificação não declarada ou mista**: acentos viram sequências estranhas ao ler arquivo ou conexão | UTF-8 declarado em toda fronteira; rejeitar bytes inválidos |
| **21. Formato de exibição como dado**: grava "1.234,56" ou "03/04/2026", compara texto formatado, interpreta com o locale do servidor | Valor canônico no armazenamento e no transporte; formatar e interpretar com locale explícito na borda |
| **22. Ordenação binária para exibição**: "Álvaro" depois de "Zélia" | Regra de ordenação do idioma do leitor |
| **23. Estrutura rígida de nome**: validação rejeita nomes reais, campos "primeiro nome" e "sobrenome" obrigatórios | Nome livre, Unicode, sem limite curto; ID próprio para distinguir pessoas |
| **24. Correção de dados sem congelar a causa**: dado errado reaparece após o backfill | Corrigir o gravador antes; auditoria do valor original |

## Exemplo agnóstico

Esquema neutro que aplica as regras de fato-fonte versus derivado, dinheiro exato, ID opaco e texto normalizado:

```
tabela compromisso
  id_interno        inteiro gerado pelo banco         -- chave primária técnica
  id_externo        identificador opaco aleatório     -- único; é o único exposto na API
  data_civil        data                              -- fato-fonte
  hora_civil        hora                              -- fato-fonte
  zona              texto (identificador de zona nomeada)  -- fato-fonte
  instante_derivado instante absoluto                 -- derivado; recalculável
  versao_regras     texto opcional                    -- diagnóstico/recálculo
  criado_em         instante absoluto                 -- fato de máquina

tabela lancamento
  id_externo        identificador opaco
  valor_menor_unid  inteiro de 64 bits                -- na menor unidade da moeda
  moeda             código de moeda (tabela de moedas) -- obrigatório, com escala
  taxa_cambio_ref   referência a (taxa, data, fonte) quando houve conversão

tabela usuario
  login_original    texto (UTF-8)                     -- como digitou
  login_chave       texto = nfc(dobra_caixa(nfc(login_original)))    -- único; função única de chave do tópico 16

função derivar_instante(data_civil, hora_civil, zona, politica):
  candidatos = instantes_possiveis(data_civil, hora_civil, zona)   -- 0, 1 ou 2
  se candidatos vazio:  retornar politica.inexistente(...)          -- ex.: avançar para o primeiro instante válido
  se candidatos == 2:   retornar politica.ambigua(candidatos)       -- ex.: primeira ocorrência
  retornar candidatos[0]

função ratear(total_menor_unid, n):
  exigir n > 0
  se total_menor_unid < 0:                                          -- estorno: ratear o módulo e devolver o sinal
    retornar -ratear(-total_menor_unid, n)                          -- nega cada parte
  base  = total_menor_unid div n
  resto = total_menor_unid mod n
  partes = lista de n elementos, todos = base
  para i de 0 até resto - 1: partes[i] += 1                         -- resto distribuído, soma preservada
  retornar partes

função truncar_por_grafemas(texto, limite_grafemas, limite_bytes):
  resultado = ""
  para g em grafemas(normalizar(texto)):
    se tamanho_grafemas(resultado + g) > limite_grafemas  ou  bytes(resultado + g) > limite_bytes:
      parar
    resultado += g
  retornar resultado

-- Rotina diária (job): para cada compromisso com versao_regras antiga,
-- recalcular instante_derivado com derivar_instante e atualizar versao_regras,
-- com atualização condicionada e aviso por tabela de saída (exemplo do tópico 02).
```

Roteiro de teste mínimo: `ratear(100, 3)` soma 100; `ratear(-100, 3)` soma -100; `ratear(1, 2)` soma 1; moeda sem subunidade com escala 0; compromisso na hora inexistente e na ambígua; login com acento composto e decomposto colidindo na mesma chave; truncar emoji composto sem cortá-lo.

## Referências

**Livros**

- Karwin, Bill, *SQL Antipatterns: Avoiding the Pitfalls of Database Programming*, capítulos "Rounding Errors", "ID Required", "Pseudokey Neat-Freak", "Phantom Files" — https://pragprog.com/titles/bksqla/sql-antipatterns/ — embasa: formato catálogo (antipadrão, sinal, correção) e o recorte de erros de tipo numérico e de chave. Apenas o sumário da página oficial foi aberto; o conteúdo dos capítulos é citado por conhecimento consolidado (não aberto: citado por conhecimento consolidado); a regra sobre ponto flutuante para dinheiro está confirmada por Goldberg e Fowler abaixo.
- Fowler, Martin, *Patterns of Enterprise Application Architecture*, padrão "Money" (catálogo online do autor) — https://martinfowler.com/eaaCatalog/money.html — embasa: dinheiro como tipo próprio (valor + moeda), proibição de operar moedas distintas sem conversão e arredondamento para a menor unidade. A página não trata de alocação; a regra de rateio (no livro, método de alocação do Money) é citada por conhecimento consolidado (não aberto: citado por conhecimento consolidado).
- Kleppmann, Martin, *Designing Data-Intensive Applications*, capítulos sobre relógios, ordenação e identificadores em sistemas distribuídos — (não aberto: citado por conhecimento consolidado) — embasa: relógio de parede não é confiável para ordenação; confirmado por Skeet e pela RFC abaixo no que toca a tempo e IDs.

**Artigos/papers**

- Goldberg, David, "What Every Computer Scientist Should Know About Floating-Point Arithmetic", 1991 — https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html — embasa: 0,1 não é exatamente representável em binário; erro de arredondamento e cancelamento; exemplo de juros diários com erro de cerca de 1,40. Foram lidos os primeiros 100 mil caracteres da página.

**Blogs**

- Skeet, Jon, "Storing UTC is not a silver bullet" — https://codeblog.jonskeet.uk/2019/03/27/storing-utc-is-not-a-silver-bullet/ — embasa: compromissos futuros em hora local devem guardar hora local + zona; UTC é derivado; política para hora ambígua e inexistente.
- Spolsky, Joel, "The Absolute Minimum Every Software Developer Absolutely, Positively Must Know About Unicode and Character Sets (No Excuses!)" — https://www.joelonsoftware.com/2003/10/08/the-absolute-minimum-every-software-developer-absolutely-positively-must-know-about-unicode-and-character-sets-no-excuses/ — embasa: não existe "texto simples" sem codificação declarada; Unicode (pontos de código) é distinto de codificação.
- McKenzie, Patrick, "Falsehoods Programmers Believe About Names" — https://www.kalzumeus.com/2010/06/17/falsehoods-programmers-believe-about-names/ — embasa: não impor estrutura, tamanho, alfabeto ou unicidade a nomes; usar identificador próprio.

**Sites/guias de referência**

- UTF-8 Everywhere (manifesto) — https://utf8everywhere.org/ — embasa: UTF-8 como codificação única; distinção entre unidade de codificação, ponto de código e grafema; limites em unidades de codificação; truncamento que quebra pares.
- IETF, RFC 9562 "Universally Unique IDentifiers (UUIDs)" — https://www.rfc-editor.org/rfc/rfc9562.html — embasa: identificadores opacos, não usar como capacidade de segurança, escolha entre versão aleatória e versão ordenável por tempo, localidade em índice, monotonicidade, evitar IDs derivados de nome como chave primária. Foram lidos os primeiros 100 mil caracteres.
- W3C Internationalization, "Quick tips" — https://www.w3.org/International/quicktips/ — embasa: UTF-8 declarado, formatos regionais, não concatenar fragmentos de frase.
