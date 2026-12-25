---
assunto: tempo-dinheiro-e-identificadores
topico: unicode-e-codificacao-de-texto
resumo: "Texto é uma pilha de camadas (byte, unidade de código, ponto de código, grafema): cada operação (tamanho, corte, índice, limite de campo) exige a camada certa, a codificação declarada e uma política explícita para bytes inválidos."
quando_ler: "ao definir limites de tamanho de campo, truncar ou fatiar texto, receber texto de fora do sistema (arquivo, rede, banco), ou ao investigar texto corrompido (caracteres trocados por símbolos estranhos)"
relacionados: [tempo-dinheiro-e-identificadores/16-normalizacao-e-comparacao-de-texto, tempo-dinheiro-e-identificadores/17-ordenacao-de-texto, tempo-dinheiro-e-identificadores/18-formatacao-e-interpretacao-por-locale, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, tempo-dinheiro-e-identificadores/14-identificadores-expostos-e-legiveis, seguranca-por-design, erros-e-validacao, banco-de-dados, apis-e-contratos]
---
# Texto: Unicode, codificação e unidades de texto

## Conceitos

**Não existe "texto simples" sem codificação.** Bytes só viram texto quando se conhece a codificação usada para produzi-los. A codificação precisa ser declarada ou combinada, nunca presumida.

**Camadas de texto.** Uma mesma string pode ser medida em quatro unidades distintas. A palavra "caractere" é ambígua porque pode designar qualquer uma delas (e ainda glifo, tecla ou fonema). Toda especificação, esquema e API deve dizer qual unidade usa.

| Camada | O que é | Valores | Quem define |
|---|---|---|---|
| Byte | Unidade de armazenamento e transporte | 0..255 | Fluxo, arquivo, coluna, protocolo |
| Unidade de código | Unidade mínima da forma de codificação (8 bits em UTF-8, 16 em UTF-16, 32 em UTF-32) | depende da forma | Forma de codificação |
| Ponto de código | Número inteiro que identifica uma entrada do repertório | U+0000..U+10FFFF (21 bits) | Repertório (Unicode) |
| Grafema (cluster de grafemas estendido) | O que o usuário percebe como "uma letra/símbolo" | 1 ou mais pontos de código | Algoritmo de segmentação, que depende da versão do padrão |

**Repertório, ponto de código e escalar.** O repertório é o conjunto de caracteres abstratos; o ponto de código é o número de cada um. O espaço de códigos vai de 0 a 10FFFF (1.114.112 posições), dividido em 17 planos de 65.536. O plano 0 é o plano básico (BMP); os demais são planos suplementares. **Valor escalar** é qualquer ponto de código exceto a faixa de substitutos (U+D800..U+DFFF). Texto bem formado em qualquer forma UTF é uma sequência de valores escalares.

**Formas de codificação.**

- **UTF-8:** 1 a 4 unidades de 8 bits por ponto de código (1 byte para U+0000..U+007F, 2 até U+07FF, 3 até U+FFFF, 4 acima). Compatível com ASCII no intervalo de 1 byte; os bytes de continuação (10xxxxxx) nunca se confundem com bytes iniciais, então busca por bytes de uma subsequência válida não produz falso positivo no meio de um caractere. Sem problema de ordem de bytes. Comprimento variável.
- **UTF-16:** 1 ou 2 unidades de 16 bits. Pontos fora do plano básico usam **par substituto** (substituto alto D800..DBFF + substituto baixo DC00..DFFF). Também é de comprimento variável: contar pontos de código em tempo constante é um mito. Tem dependência de ordem de bytes (BE ou LE).
- **UTF-32:** sempre 1 unidade de 32 bits por ponto de código. Largura fixa por ponto de código, mas **não** por grafema; custo de armazenamento alto. Também depende de ordem de bytes.
- As conversões entre as três formas são algorítmicas e sem perda, desde que o texto seja bem formado.

**Ordem de bytes e marca de ordem (BOM).** U+FEFF no início de um fluxo pode servir de assinatura: `FE FF` (UTF-16 BE), `FF FE` (UTF-16 LE), `00 00 FE FF` / `FF FE 00 00` (UTF-32), `EF BB BF` (UTF-8). Em UTF-16/32 sem marcação explícita, assume-se big-endian na ausência de BOM. Em UTF-8 o BOM não indica ordem (não existe), apenas assinatura, e nem exigido nem recomendado. No meio do texto, U+FEFF é um espaço de largura zero sem quebra (para junção de palavras prefere-se U+2060).

**UTF-8 bem formado.** Só existe uma forma válida de codificar cada valor escalar. São inválidos: sequências **sobrelongas** (por exemplo, `C0 80` para U+0000), substitutos codificados (`ED A0..BF xx`), pontos acima de U+10FFFF, bytes `C0`, `C1`, `F5..FF`, bytes de continuação soltos e sequências truncadas. Variantes que codificam substitutos em separado (para pares) ou U+0000 como `C0 80` não são UTF-8 conforme.

**Não caracteres e não atribuídos.** Os 66 não caracteres (U+FFFE, U+FFFF, U+FDD0..FDEF e os dois últimos de cada plano) são válidos em UTF e devem ser convertidos sem alteração; só não devem ser trocados entre sistemas como texto de interesse. Pontos **não atribuídos** são válidos para codificação, mas sem significado até uma versão futura do padrão atribuí-los. Software com tabelas antigas os trata como "desconhecido".

**Grafemas.** O cluster de grafemas estendido é definido por regras de segmentação (GB1..GB999). Exemplos do que forma um único cluster: letra base + marcas combinantes; CR+LF; sílabas Hangul compostas de partes; sequências de emoji unidas por ZWJ; um modificador de tom de pele ou seletor de variação anexado ao emoji; dois indicadores regionais formando uma bandeira. O mesmo texto tem os mesmos limites de cluster em formas canonicamente equivalentes (composta ou decomposta). Os limites podem mudar entre versões do padrão (novas sequências de emoji, novas regras).

**Exemplo de divergência.** Um único emoji de "mão no rosto" com tom de pele e gênero tem 5 pontos de código: 17 bytes em UTF-8, 7 unidades em UTF-16, 5 em UTF-32 e 1 grafema (se o segmentador conhece a sequência; segmentadores desatualizados dão 2 ou 3). Uma frase de três escritas diferentes tem 22 pontos de código e 16 grafemas. Nenhum desses números está "errado": são medidas diferentes.

**Largura de exibição** é outra coisa: não é função de bytes, pontos ou grafemas (letras largas, emojis, marcas de largura zero). Não use nenhuma das quatro contagens para alinhar colunas ou prever quebra de linha; isso é papel do motor de renderização, fora do escopo aqui.

**Texto corrompido (mojibake).** Surge quando uma sequência de bytes é decodificada com a codificação errada, ou quando bytes de codificações diferentes são concatenados. O caso clássico é UTF-8 lido como uma codificação de 8 bits legada: "Noël" vira "NoÃ«l" porque os dois bytes de "ë" são lidos como dois caracteres. A **dupla decodificação** (texto já convertido de volta a bytes e decodificado de novo) multiplica a corrupção ("Ã«" vira "Ã\u0083Â«"), e a corrupção pode se tornar irreversível quando algum byte inválido foi trocado pelo caractere de substituição U+FFFD.

**Caracteres de controle, invisíveis e de largura zero.** Incluem controles C0 (U+0000..U+001F) e C1 (U+0080..U+009F), DEL, ZWSP (U+200B), ZWNJ/ZWJ (U+200C/U+200D), U+FEFF, U+2060, marcas de direção (LRM, RLM, isolamentos e substituições bidirecionais U+202A..U+202E, U+2066..U+2069), seletores de variação, caracteres de tag (U+E0000..), separadores de linha e parágrafo (U+2028, U+2029) e espaços não padrão (NBSP e família de espaços tipográficos). Alguns são legítimos e parte de grafemas (ZWJ em emoji, ZWNJ em escritas que o exigem); outros são ruído de cópia e cola ou vetor de ataque visual. O tratamento depende do campo.

## Regras

### Codificação e fronteiras

1. **DEVE** usar UTF-8 como codificação única para texto em repouso e em trânsito (arquivos, mensagens, APIs, colunas de texto), salvo exigência de formato legado. Porque: é a posição dominante de normas e especificações de protocolo, elimina o problema de ordem de bytes e é compacto para texto em ASCII.
2. **DEVE** declarar a codificação em cada fronteira que carrega bytes (cabeçalho de protocolo, metadado do formato, esquema do arquivo, configuração da conexão com o armazenamento) e **DEVE** decodificar/codificar explicitamente nela. Porque: confiar na codificação padrão do ambiente é a origem do texto corrompido ao mudar de máquina.
3. **DEVE** converter para outra forma (por exemplo UTF-16 exigido por uma API de plataforma) somente na fronteira e de volta logo em seguida. Porque: espalhar duas formas pelo código multiplica erros de índice e de conversão.
4. **NÃO DEVE** adivinhar a codificação de entrada por heurística quando a fonte pode declará-la. Quando não puder (arquivo legado de origem desconhecida), isolar a heurística num único ponto, registrar a codificação inferida e tratar o resultado como "provável". Porque: heurística muda de resultado entre versões e entre textos curtos.
5. **DEVE** tratar a marca de ordem como metadado de fluxo, não como conteúdo: ao ler, detectá-la e removê-la (a assinatura prevalece sobre o rótulo declarado); ao escrever UTF-8, **EVITAR** emiti-la, salvo quando o consumidor a exigir. Porque: BOM em UTF-8 quebra concatenação, cabeçalhos de script e comparações de primeiro campo.
6. **DEVE** escolher UTF-16 ou UTF-32 com ordem de bytes explícita (BE/LE) quando for obrigatório usá-los, e **NÃO DEVE** usar a variante sem marcação em armazenamento. Porque: o padrão presume big-endian sem BOM, mas a prática varia.

### Unidade certa por operação

7. **DEVE** escolher a unidade pela operação, conforme a tabela de decisões abaixo, e **DEVE** nomear a unidade em contratos, esquemas e mensagens de erro ("máx. 255 bytes UTF-8", "máx. 50 caracteres percebidos"). Porque: "caracteres" sem qualificação gera limites incoerentes entre camadas.
8. **DEVE** usar posições internas de string (índices) apenas como valores efêmeros na mesma representação em que foram calculados. **NÃO DEVE** persistir nem transmitir índice de grafema, nem expor índice em unidade de código a clientes de outra tecnologia sem declarar a unidade. Porque: grafemas mudam com a versão do padrão e unidades de código mudam com a forma de codificação.
9. **DEVE** fatiar, cortar e iterar texto apenas em fronteiras de unidade completa: de ponto de código (nunca no meio de uma sequência UTF-8 ou de um par substituto) para dados; de grafema para texto mostrado ao usuário. Porque: cortar no meio de uma sequência produz texto inválido; cortar no meio de um cluster produz um símbolo diferente do original (acento solto, emoji degradado).
10. **DEVE** ter um único ponto no sistema que implementa "contar", "truncar" e "iterar por grafemas" usando biblioteca de segmentação mantida e atualizada, e **NÃO DEVE** reimplementar as regras de grafema à mão. Porque: as regras são extensas e mudam a cada versão do padrão.
11. **EVITAR** o conceito de "tamanho do texto" como número único. Porque: a mesma frase tem contagens diferentes em cada camada e entre escritas (a razão de bytes por grafema varia várias vezes entre idiomas).

### Limites de tamanho

12. **DEVE** definir o limite de armazenamento e de protocolo em **bytes** (ou unidades de código) da codificação do armazenamento, e o limite de experiência do usuário em **grafemas**, e **DEVE** garantir que a relação entre eles seja coerente: o limite em grafemas nunca pode, sozinho, garantir caber no limite em bytes. Porque: a segmentação de grafemas não limita dados; um único cluster pode ter dezenas de bytes e sequências ZWJ podem ser arbitrariamente longas.
13. **DEVE** aplicar, nesta ordem, na entrada: (a) limite de bytes brutos antes de decodificar (proteção contra abuso); (b) decodificação com política de erro; (c) validações de conteúdo; (d) limite em unidade percebida, se houver; (e) limite final em bytes da coluna ou do campo de destino. Porque: validar na ordem errada admite ou rejeita valores de forma diferente entre camadas.
14. **DEVE** dimensionar o campo de armazenamento para o pior caso do limite de interface: bytes máximos = máximo de pontos de código × 4 em UTF-8, ou, se o limite for em grafemas, impor também teto de pontos de código por grafema (por exemplo, rejeitar clusters absurdamente longos). Porque: sem teto de pontos por grafema o limite de interface não implica o limite de armazenamento.
15. **DEVERIA** aplicar o mesmo limite, com a mesma unidade, em interface, validação do serviço e esquema de armazenamento, expresso uma só vez (constante ou esquema compartilhado) e testado com texto multibyte, emojis compostos e marcas combinantes. Porque: o limite por camada diferente produz erro só em produção e só para certos idiomas.
16. **DEVERIA** repensar limites em número de caracteres que não sejam necessários e substituir por limite em bytes (protocolo, indexação) ou em valores escalares quando for preciso um limite independente da versão do padrão. Porque: a contagem de valores escalares não depende da base de dados do padrão, a de grafemas depende.
17. **DEVE** definir, para o armazenamento, se o limite do campo é em bytes ou em pontos de código antes de escolher o tipo da coluna, e verificar que o armazenamento realmente aceita todos os pontos de código (inclusive os de 4 bytes). Porque: armazenamentos configurados com variantes parciais de UTF-8 rejeitam ou truncam silenciosamente emojis e escritas raras (ver [banco-de-dados](../banco-de-dados/INDICE.md)).

### Truncamento

18. **DEVE** truncar texto exibido por limite de grafemas, e texto armazenado por limite de bytes recuando até a fronteira de ponto de código anterior e, se o resultado for exibido, recuando mais até a fronteira de grafema. Porque: recuar só até ponto de código preserva validade mas pode deixar uma marca combinante ou um emoji degradado.
19. **DEVE** indicar visualmente o truncamento (reticências, que contam no limite) e manter o texto original em outro lugar quando o valor completo for relevante. Porque: truncamento silencioso em dados de negócio é perda de dados.
20. **EVITAR** truncar identificadores, chaves e valores que serão comparados depois; rejeitar com erro claro. Porque: o corte altera a identidade do valor (ver [identificadores expostos e legíveis](./14-identificadores-expostos-e-legiveis.md)).

### Bytes inválidos

21. **DEVE** decodificar UTF-8 em modo estrito (rejeitando sobrelongos, substitutos, pontos acima de U+10FFFF, truncamentos e continuações soltas) e **DEVE** definir a política de erro por fronteira entre rejeitar, substituir e preservar (tabela abaixo). Porque: decodificador permissivo permite contornar filtros: o mesmo byte pode ser lido de modos diferentes por dois componentes.
22. **DEVE**, ao substituir, trocar cada subparte máxima inválida por um único U+FFFD, preservando os bytes válidos adjacentes; **NÃO DEVE** descartar silenciosamente bytes inválidos. Porque: o padrão proíbe tratar sequências mal formadas como caracteres e desencoraja ignorá-las, já que a junção dos trechos vizinhos pode mudar o sentido (por exemplo, `C2 41 42` vira U+FFFD, A, B).
23. **DEVE** decodificar antes de validar conteúdo: validar texto, não bytes crus. Porque: filtros sobre bytes são contornados por formas alternativas (sobrelongas) e por codificações multibyte legadas cujo byte final coincide com um metacaractere.
24. **DEVE** marcar na saída de qualquer substituição que houve perda (métrica, log, campo de qualidade) e **NÃO DEVE** reaplicar a decodificação sobre texto já decodificado. Porque: a substituição é irreversível e a dupla decodificação multiplica a corrupção.
25. **DEVERIA** preservar bytes originais (guardar o bruto ao lado do decodificado) quando o dado é uma prova ou será reenviado a um terceiro (nomes de arquivo de sistemas legados, e-mail recebido). Porque: dados de origem não conformes não podem ser reconstruídos a partir da versão com substituições.
26. **DEVE** rejeitar valores escalares inválidos na saída: nunca emitir substituto isolado nem sequência mal formada para outro sistema. Porque: quem gera texto não pode emitir sequências mal formadas e o receptor conforme as rejeita.

### Caracteres invisíveis e de controle

27. **DEVE** definir, por campo, uma lista explícita de categorias permitidas (por exemplo, "texto livre de uma linha", "texto livre multilinha", "nome de pessoa", "identificador de máquina") e rejeitar ou remover controles C0/C1 (exceto tabulação e quebra de linha onde o campo permitir), U+0000 e separadores de linha/parágrafo fora do uso previsto. Porque: controles quebram formatos de linha, logs e protocolos.
28. **DEVE** tratar marcas de direção bidirecionais, caracteres de tag, ZWSP, U+FEFF e U+2060 em campos de identificação, nomes de usuário, nomes de arquivo, código e rótulos de interface como não permitidos, ou normalizá-los de forma documentada. Porque: são invisíveis e permitem valores diferentes que parecem iguais ou texto que se exibe em ordem diferente da lógica (a defesa contra o ataque em si está em [segurança por design](../seguranca-por-design/)).
29. **NÃO DEVE** remover ZWJ, ZWNJ e seletores de variação de texto livre sem critério. Porque: fazem parte de grafemas legítimos (emoji compostos, escritas que dependem deles) e removê-los muda o texto.
30. **DEVERIA** normalizar espaços (NBSP, espaços tipográficos, espaço ideográfico) e nova linha (CRLF, LF, CR, U+2028/2029) somente em campos em que a distinção não tem significado, e aplicar a política de comparação do tópico [normalização e comparação](./16-normalizacao-e-comparacao-de-texto.md). Porque: o mesmo "espaço" visual pode ter vários pontos de código.

### Versões do padrão

31. **DEVE** registrar a versão do padrão Unicode da biblioteca de segmentação e de propriedades usada, e atualizá-la em cadência regular (uma nova versão por ano). Porque: o resultado de contagem de grafemas e de classificação de caracteres depende da versão.
32. **DEVE** aceitar e armazenar pontos de código não atribuídos e não caracteres sem alteração (round-trip) em campos de texto livre. Porque: um sistema que rejeita pontos novos fica incompatível com texto produzido por clientes mais atuais.
33. **DEVERIA** restringir pontos não atribuídos apenas em campos de identificação (lista de permissão por categoria). Porque: estes valores podem adquirir significado depois da validação.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Medir espaço de armazenamento, tamanho de campo, de mensagem ou de índice | Contar **bytes** na codificação do armazenamento | — |
| Alocar buffer ou copiar texto | Bytes da forma nativa (unidades de código) | — |
| Limitar texto para exibição, contador na interface, corte de pré-visualização, mover cursor, apagar "uma letra" | **Grafemas** (segmentador atualizado) e limite de bytes como teto | Se não houver biblioteca de segmentação, usar pontos de código com folga e aceitar aproximação (documentar) |
| Limite independente de versão do padrão e de forma de codificação (regra de negócio que deve ser reproduzível) | **Valores escalares** (pontos de código) | Se o limite for realmente por tamanho de dados, bytes |
| Fatiar ou indexar um dado (parser, protocolo, formato) | Bytes ou pontos de código, nunca grafemas | — |
| Persistir ou transmitir uma posição no texto | Deslocamento em bytes (ou pontos de código) com unidade declarada | Evitar posição: localizar por conteúdo ou estrutura |
| Alinhar colunas, prever largura ou quebra de linha | Delegar à renderização/medida da camada de apresentação | Nunca derivar de contagem de texto |
| A fonte declara codificação | Usar a declarada, decodificar em modo estrito | Se não declara e é legado, heurística isolada + registro + revisão |
| Entrada com bytes inválidos em dado do sistema (API, comando, identificador, dado financeiro) | **Rejeitar** com erro identificando a posição | — |
| Entrada com bytes inválidos em conteúdo não crítico de terceiros (log, texto importado em massa, exibição) | **Substituir** (U+FFFD por subparte máxima) e marcar perda | — |
| Entrada com bytes inválidos em dado que será reenviado, auditado ou usado como prova | **Preservar** o bruto (bytes) e decodificar uma cópia para uso | — |
| Campo de nome de pessoa/texto livre | Permitir ZWJ/ZWNJ/variações, rejeitar controles e direcionais soltos | — |
| Campo de identificador de máquina ou login | Lista de permissão restrita (conjunto ASCII ou categorias definidas) | Se precisar de Unicode, ver [normalização e comparação](./16-normalizacao-e-comparacao-de-texto.md) |
| Interface limita em N grafemas | Definir também teto em bytes e em pontos por grafema no serviço | — |
| BOM presente em UTF-8 recebido | Detectar, remover e registrar | Preservar apenas se o formato o exigir |
| Escrever arquivo UTF-8 | Sem BOM | Com BOM só se o consumidor exigir |

> Nota (posição minoritária): parte da comunidade, e a documentação de algumas linguagens, trata o **ponto de código** como a unidade "natural" de string e prefere indexação por ponto de código em tempo constante; o manifesto UTF-8 Everywhere e o autor do texto sobre o comprimento de um emoji defendem que a operação central deve ser em unidades de código da forma nativa (UTF-8), com ponto de código e grafema calculados sob demanda. Adota-se aqui a segunda posição por ser a dominante em normas de plataforma web e porque ela evita custo de memória e índices enganosos. Outra divergência: o padrão e o consórcio dizem que BOM em UTF-8 é permitido como assinatura; a prática dominante em novos formatos é não emiti-lo.

> Nota (posição minoritária): alguns autores recomendam limitar tudo em pontos de código (por ser mais simples de explicar ao usuário). O custo é que o armazenamento ainda precisa de teto em bytes, e o ponto de código continua não correspondendo à percepção do usuário.

## Checklist

**Ao planejar**

- [ ] Toda fronteira que carrega bytes tem codificação declarada (UTF-8 por padrão) e conversão explícita.
- [ ] Cada campo de texto tem unidade de limite escrita no contrato (bytes, pontos de código ou grafemas) e o valor do limite em cada camada (interface, serviço, armazenamento).
- [ ] O limite de armazenamento cobre o pior caso do limite da interface (inclui teto de pontos por grafema quando o limite é em grafemas).
- [ ] O armazenamento aceita todo o espaço Unicode (4 bytes por ponto) e rejeita, não corta, o que não cabe.
- [ ] Política de bytes inválidos definida por fronteira (rejeitar, substituir, preservar) e por tipo de campo.
- [ ] Lista de categorias permitidas e proibidas (controles, direcionais, invisíveis) definida por tipo de campo.
- [ ] Biblioteca de segmentação escolhida, versão do padrão registrada e cadência de atualização definida.
- [ ] Decidido se o bruto original deve ser preservado (dados de origem de terceiros, evidência).
- [ ] Nenhuma posição de grafema será persistida ou transmitida.

**Ao revisar**

- [ ] Nenhum corte de string por índice fixo em texto que o usuário vê; corte só em fronteiras de grafema ou, para dados, de ponto de código.
- [ ] Nenhum "tamanho" de texto sem unidade nomeada (nome de variável, constante, mensagem).
- [ ] Nenhum uso de contagem de texto para largura de exibição.
- [ ] Decodificação sempre estrita ou com substituição explícita; nenhum descarte silencioso de bytes.
- [ ] Validação de conteúdo ocorre depois da decodificação.
- [ ] Nenhuma codificação "padrão do sistema" implícita em leitura, escrita, conexão ou serialização.
- [ ] Arquivos novos em UTF-8 sem BOM; BOM lido e removido na entrada.
- [ ] Testes cobrem: acento composto e decomposto, emoji com ZWJ, bandeira, caractere de plano suplementar, byte inválido, sobrelongo, substituto isolado, BOM, controle C0/C1, U+FEFF no meio, texto exatamente no limite e um grafema acima.
- [ ] Textos recebidos de outros sistemas passam pelo mesmo ponto de entrada (decodificação + política + limites).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Limite de "255 caracteres" na interface e coluna de 255 bytes no armazenamento; falha ou corte só para quem escreve em certos idiomas | Declarar unidade; dimensionar coluna pelo pior caso ou limitar em bytes nos dois lados |
| Pré-visualização cortada por contagem de unidades fixa e termina com acento solto, emoji partido ou símbolo "�" | Truncar por grafema com teto de bytes; recuar até fronteira |
| Texto exibe "Ã©", "Ã£", "â€™", "Ã\u0083Â©" no lugar de acentos e aspas | Mojibake: achar a fronteira sem codificação declarada; corrigir na origem; não "consertar" no ponto de exibição |
| Inversão (codificar bytes legados como se fossem UTF-8 e vice-versa) em pipeline de importação | Declarar e verificar codificação por fonte; teste com amostra com acentos |
| Mensagem de erro "valor inválido" ao importar arquivo e cadeia de caracteres "�" gravada no armazenamento | Falha explícita (rejeitar) em dado de sistema; marcar perda ao substituir; guardar bruto |
| Biblioteca "tolerante" que ignora bytes inválidos e valida depois | Decodificar em modo estrito; validar texto, não bytes |
| Marca de ordem em primeiro campo de arquivo ou chave "idêntica" que não casa | Detectar e remover BOM na entrada; emitir UTF-8 sem BOM |
| Dois usuários com nome "idêntico" na tela mas distintos no armazenamento (caracteres invisíveis ou composição diferente) | Política de invisíveis por campo e [normalização e comparação](./16-normalizacao-e-comparacao-de-texto.md) |
| Índice de grafema salvo em banco ou enviado ao cliente (anotações, destaques) | Persistir em bytes ou pontos de código com a unidade declarada |
| Contagem de caracteres no cliente difere da do servidor | Mesmo segmentador e mesma versão do padrão; ou usar unidade independente da versão para a regra de negócio |
| Uso de contagem de texto para alinhar colunas ou prever quebra de linha | Delegar à camada de apresentação |
| Campo "nome" aceita U+202E, ZWSP e controles | Lista de categorias permitidas; ver [segurança por design](../seguranca-por-design/) para o ataque |
| Suposição de que UTF-16 tem largura fixa, ou "caractere" = unidade de 16 bits | Tratar como comprimento variável com pares substitutos |
| Truncar UTF-16 por índice e deixar substituto alto sozinho | Recuar uma unidade se o último é substituto alto, ou truncar por ponto de código |
| Serialização para formato de texto que escapa pontos fora do plano básico como dois escapes de 16 bits e o consumidor os trata como dois caracteres | Aceitar e emitir par substituto conforme o formato; testar com ponto suplementar |
| Biblioteca de segmentação nunca atualizada; emojis novos viram 2 ou 3 "caracteres" | Atualizar com a cadência anual; testes de regressão com sequências novas |

## Exemplo agnóstico

Pseudocódigo. Estrutura de contrato, truncamento seguro e política de erro. Os nomes de funções são ilustrativos.

```text
# Contrato do campo (uma definição, compartilhada por interface, serviço e armazenamento)
campo "titulo":
  codificacao            = UTF-8
  limite_grafemas        = 60       # experiência do usuário
  limite_pontos_por_grafema = 16    # impede cluster patológico; emoji padronizado chega a 10 pontos
  limite_bytes           = 3840     # armazenamento e protocolo: 60 × 16 × 4 (regra 14)
  categorias_proibidas   = [controle_C0_C1 (exceto tab/LF onde permitido), direcionais, tag, ZWSP, U+FEFF no meio]

# Decodificação na fronteira
funcao decodificar(bytes, politica):
  bytes = remover_bom_se_presente(bytes)          # assinatura é metadado
  se tamanho(bytes) > TETO_BRUTO: erro("grande demais")
  resultado = decodificar_utf8_estrito(bytes)     # erro identifica a posição do byte inválido
  se resultado.ok: retorna resultado.texto
  caso politica:
    REJEITAR:   erro("UTF-8 inválido em byte N")
    SUBSTITUIR: retorna decodificar_utf8_substituindo(bytes)   # 1 U+FFFD por subparte máxima
                + registrar(perda=true)
    PRESERVAR:  retorna (texto=decodificar_substituindo(bytes), bruto=bytes)

# Validação (sobre texto, nunca sobre bytes)
funcao validar(titulo, contrato):
  para cada g em segmentar_grafemas(titulo):       # biblioteca de segmentação, versão registrada
    se pontos(g) > contrato.limite_pontos_por_grafema: erro
  se contar_grafemas(titulo) > contrato.limite_grafemas: erro
  se tamanho_em_bytes_utf8(titulo) > contrato.limite_bytes: erro
  se contem_categoria_proibida(titulo): erro

# Truncamento seguro (exibição), nunca no armazenamento de dado de negócio
funcao truncar_para_exibir(texto, max_grafemas, max_bytes):
  se contar_grafemas(texto) <= max_grafemas e bytes_utf8(texto) <= max_bytes: retorna texto   # cabe inteiro
  saida = ""
  para cada g em segmentar_grafemas(texto):
    se contar_grafemas(saida) + 1 > max_grafemas - 1: break      # reserva a reticência
    se bytes_utf8(saida) + bytes_utf8(g) > max_bytes - bytes_utf8("…"): break
    saida = saida + g
  retorna saida + "…"

# Corte em bytes sem partir ponto de código (dado, protocolo)
funcao cortar_bytes_utf8(bytes, max):
  se tamanho(bytes) <= max: retorna bytes
  i = max
  enquanto i > 0 e eh_byte_de_continuacao(bytes[i]):  # 10xxxxxx
    i = i - 1
  retorna bytes[0 .. i)
  # Se o resultado for exibido, ainda recuar até a fronteira de grafema.

# Testes mínimos
afirmar tamanho_em_bytes_utf8("é") == 2 e contar_grafemas("é") == 1
afirmar contar_grafemas("é") == 1 e pontos("é") == 2
afirmar contar_grafemas(emoji_composto_zwj) == 1 e pontos(emoji_composto_zwj) > 1
afirmar validar(repetir(emoji_composto_zwj, 60), titulo) passa           # 60 × 17 bytes = 1020
afirmar truncar_para_exibir(repetir("a", 60), 60, 3840) == repetir("a", 60)   # exatamente no limite
afirmar decodificar([C2, 41, 42], SUBSTITUIR) == "�" + "A" + "B"
afirmar decodificar([C0, 80], REJEITAR) falha          # sobrelongo
afirmar decodificar([ED, A0, 80], REJEITAR) falha      # substituto codificado
```

## Referências

**Livros**

- Victor Stinner, *Programming with Unicode* (publicado abertamente online), capítulos 3 (definições, mojibake), 7 (BOM, pares substitutos), 14 (problemas de decodificadores não estritos e segurança) — https://unicodebook.readthedocs.io/definitions.html e https://unicodebook.readthedocs.io/issues.html (índice: https://unicodebook.readthedocs.io/) — embasa: definição de mojibake (bytes decodificados com a codificação errada ou concatenação de codificações), rejeição de sobrelongos e substitutos, validar depois de decodificar.
- The Unicode Standard (Unicode Consortium), capítulo 3 (Conformance), definições D76 (valor escalar), C9/C10 (tratamento de sequências mal formadas), Tabela 3-7 (UTF-8 bem formado), substituição por subparte máxima — https://www.unicode.org/versions/Unicode18.0.0/core-spec/chapter-3/ — embasa: UTF-8 bem formado, política de substituição por U+FFFD, proibição de tratar sequências mal formadas como caracteres.

**Artigos/papers**

- RFC 3629, *UTF-8, a transformation format of ISO 10646* — https://www.rfc-editor.org/rfc/rfc3629 — embasa: estrutura de 1 a 4 bytes, sobrelongos, substitutos e limite U+10FFFF inválidos, BOM como assinatura e como U+FEFF, considerações de segurança.
- Unicode Standard Annex #29, *Unicode Text Segmentation* — https://www.unicode.org/reports/tr29/ — embasa: cluster de grafemas estendido, regras GB, emoji ZWJ e indicadores regionais, "não é um limite de tamanho de dados".
- W3C, *Character Model for the World Wide Web: Fundamentals* — https://www.w3.org/TR/charmod/ — embasa: ambiguidade de "caractere", ponto de código vs unidade de código vs byte, UTF-8 como padrão, declaração de codificação sem heurística, evitar índices por unidade de código.

**Blogs**

- Joel Spolsky, *The Absolute Minimum Every Software Developer Absolutely, Positively Must Know About Unicode and Character Sets* — https://www.joelonsoftware.com/2003/10/08/the-absolute-minimum-every-software-developer-absolutely-positively-must-know-about-unicode-and-character-sets-no-excuses/ — embasa: "não existe texto simples", declaração da codificação, ponto de código vs bytes, BOM.
- Nikita Prokopov, *The Absolute Minimum Every Software Developer Must Know About Unicode in 2023 (Still No Excuses!)* — https://tonsky.me/blog/unicode/ — embasa: contagens divergentes do mesmo emoji, grafemas, truncamento e caractere de substituição, dependência da versão do padrão, uso de biblioteca atualizada.
- Henri Sivonen, *It's Not Wrong that "🤦🏼‍♂️".length == 7* — https://hsivonen.fi/string-length/ — embasa: comprimento em unidades de código da forma nativa, nunca persistir índice de grafema, valores escalares como limite independente da versão do padrão, ausência de medida justa entre idiomas.

**Sites/guias de referência**

- Unicode, *Emoji ZWJ Sequences for UTS #51*, versão 18.0 — https://www.unicode.org/Public/emoji/latest/emoji-zwj-sequences.txt — embasa: a maior sequência recomendada tem 10 pontos de código (35 bytes em UTF-8).
- UTF-8 Everywhere — https://utf8everywhere.org/ — embasa: UTF-8 como padrão, limites de campo em unidades de código, grafemas para cursor/seleção, UTF-16 não é largura fixa, conversão apenas na fronteira, BOM não recomendado em UTF-8.
- Unicode FAQ: UTF-8, UTF-16, UTF-32 & BOM — https://www.unicode.org/faq/utf_bom.html — embasa: tamanhos das formas, ordem de bytes e bytes de BOM, substitutos isolados inválidos, não caracteres válidos, uso de U+2060.
- WHATWG Encoding Standard — https://encoding.spec.whatwg.org/ — embasa: exigir UTF-8, prioridade do BOM sobre o rótulo, decodificação com substituição ou falha, rótulos legados mapeados para uma codificação única.
