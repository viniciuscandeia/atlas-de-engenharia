---
assunto: tempo-dinheiro-e-identificadores
resumo: "Como modelar, guardar, calcular e exibir tempo, dinheiro, números, identificadores e texto sem perder informação nem corromper dados."
quando_ler: "Ao criar ou alterar campo de data e hora, valor monetário ou decimal, chave ou ID público, texto digitado por pessoas, formatação por locale, ou ao revisar diff e dados históricos que tocam esses tipos."
---

# Tempo, dinheiro, identificadores e texto: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Os tópicos trazem regras numeradas, tabela de decisões, checklist e antipadrões. O tópico 19 é o ponto de partida para revisão de diff.

## Regras-núcleo

1. DEVE escolher o tipo temporal pelo fato do domínio: instante para o que ocorreu, data civil para dias, hora do dia para horário recorrente; duração exata e período de calendário são tipos distintos, e período nunca vira número fixo de segundos. Porque o tipo errado perde informação que não volta. Ver [01](01-modelo-de-tempo-e-tipos-temporais.md).
2. DEVE gravar fato passado como instante normalizado em UTC com precisão declarada, e compromisso futuro em hora civil como data e hora local mais identificador de fuso, derivando o instante. Porque as regras de fuso mudam por decisão política e um instante já calculado fica errado. Ver [02](02-fusos-horarios-e-horario-de-verao.md), [03](03-persistencia-e-transporte-de-tempo.md).
3. NUNCA usar deslocamento fixo como substituto de fuso nem abreviação de fuso como dado; DEVE ter política explícita para lacuna e sobreposição de horário de verão e tratar a base de regras de fuso como dependência versionada em todos os componentes. Porque o mesmo deslocamento serve a regiões com regras distintas. Ver [02](02-fusos-horarios-e-horario-de-verao.md).
4. DEVE definir o dia de relatório, corte e cobrança por fuso de negócio explícito, como intervalo semiaberto [início, início do dia seguinte) de 23, 24 ou 25 horas; EVITAR somar 24 horas para obter o próximo dia. Porque o fuso do servidor muda a conta sem aviso. Ver [01](01-modelo-de-tempo-e-tipos-temporais.md), [02](02-fusos-horarios-e-horario-de-verao.md), [04](04-aritmetica-de-calendario-e-recorrencia.md).
5. DEVE trafegar RFC 3339 com deslocamento (zonado via RFC 9557), fixar fuso de sessão, runtime, driver e serializador em UTC, e guardar época como inteiro de 64 bits com unidade no nome. Porque conversões implícitas de driver e sessão alteram valores em silêncio. Ver [03](03-persistencia-e-transporte-de-tempo.md).
6. DEVE tornar explícita a regra de fim de mês ao somar meses ou anos e gerar cada ocorrência de uma série a partir da âncora, nunca encadeando somas; calendário de negócio (feriados) é dado versionado. Porque aritmética de calendário não é associativa nem reversível. Ver [04](04-aritmetica-de-calendario-e-recorrencia.md).
7. DEVE injetar o relógio, ler "agora" uma vez por operação, medir duração com relógio monotônico e tratar duração negativa como dado inválido. Porque a hora de parede salta e o código com hora global não é testável. Ver [05](05-relogio-como-dependencia.md).
8. NUNCA usar ponto flutuante binário para dinheiro ou soma exata: DEVE usar decimal exato ou inteiro na menor unidade, com precisão e escala declaradas por campo, e transportar inteiros acima de 2^53-1 e decimais exatos como cadeia de caracteres. Porque 0,1 não tem representação binária exata. Ver [06](06-representacao-numerica-e-precisao-decimal.md), [08](08-modelagem-de-dinheiro.md).
9. DEVE arredondar uma única vez, no ponto de efeito de negócio, com precisão ampliada nos passos intermediários, nomeando o modo completo; regra legal ou contratual é requisito versionado. Porque dupla arredondagem e modos ambíguos geram divergência de centavos entre componentes. Ver [07](07-arredondamento.md).
10. DEVE modelar dinheiro como objeto de valor imutável (quantia e moeda), com expoente vindo de tabela de moedas versionada, falhar ao operar moedas diferentes e dividir em partes por alocação de maior resto cuja soma é o total. Porque a escala não é sempre 2 e dividir com arredondamento perde ou cria centavos. Ver [08](08-modelagem-de-dinheiro.md).
11. DEVE tratar taxa de câmbio como entidade imutável e versionada e persistir valor original, taxa aplicada e valor convertido; NUNCA recalcular histórico com taxa atual nem usar ida e volta como teste. Porque a conversão não é reversível e a auditoria exige a taxa usada. Ver [09](09-multiplas-moedas-e-cambio.md).
12. DEVE declarar escopo de unicidade e tornar o ID imutável, opaco e nunca reaproveitado; identidade atribuída identifica a entidade e o identificador natural fica como atributo único; separar ID interno de público quando o interno vaza ordem, volume ou instante. Porque ID com significado embutido muda quando o mundo muda. Ver [10](10-propriedades-e-criterios-de-identificadores.md).
13. DEVE aceitar lacunas em contador sequencial; numeração sem lacunas exige contador transacional por escopo, separado do identificador técnico, ao custo de serialização. Porque a ordem do ID é a de alocação, não a de commit. Ver [11](11-identificadores-sequenciais.md).
14. DEVE dimensionar ID aleatório pela entropia real (UUID v4 tem 122 bits), usar gerador criptográfico, impor unicidade no repositório e armazenar 16 bytes; EVITAR chave aleatória como chave de agrupamento de tabela grande. Porque aleatoriedade fraca ou índice ordenado degradam em silêncio. Ver [12](12-identificadores-aleatorios.md), [13](13-identificadores-ordenaveis-por-tempo.md).
15. NUNCA decidir precedência ou último-escreve-vence pela ordem de ID ordenável por tempo entre nós, nem tratar ID como credencial; DEVE autorizar por recurso. Porque a ordem é aproximada e o ID vaza instante e taxa de criação. Ver [13](13-identificadores-ordenaveis-por-tempo.md), [14](14-identificadores-expostos-e-legiveis.md).
16. DEVE declarar UTF-8 em cada fronteira, escolher a unidade de texto pela operação (byte, ponto de código, grafema), decodificar em modo estrito e truncar só em fronteira de grafema. Porque contagens e cortes divergem entre camadas. Ver [15](15-unicode-e-codificacao-de-texto.md).
17. DEVE guardar o texto original e uma chave canônica versionada (normalização e dobra de caixa com idioma fixo) para unicidade e busca; senha usa perfil opaco próprio. Porque textos visualmente iguais têm bytes diferentes. Ver [16](16-normalizacao-e-comparacao-de-texto.md).
18. DEVE declarar a regra de ordenação (idioma, força, opções) onde a ordem importa, desempatar por campo único e registrar a versão das regras de estruturas que persistem ordem linguística. Porque atualização de biblioteca corrompe índices e partições. Ver [17](17-ordenacao-de-texto.md).
19. DEVE separar dado de formato: valor canônico no armazenamento e no transporte, formatação e interpretação por locale explícito só na borda, com locale, fuso, moeda e idioma como campos independentes. Porque formato de exibição que cruza fronteira quebra parsing e comparação. Ver [18](18-formatacao-e-interpretacao-por-locale.md).
20. DEVE corrigir dados gravados errados congelando a causa, preservando o original e aplicando correção idempotente; hora sem zona só se recupera com fonte independente. Porque correção sem fonte inventa dado. Ver [19](19-antipadroes-e-criterios-de-escolha.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Modelo de tempo e tipos temporais](01-modelo-de-tempo-e-tipos-temporais.md) | Instante, data civil, hora do dia, local, com deslocamento, com zona, duração, período, intervalo semiaberto | Modelar qualquer campo ou contrato com data ou hora |
| 02 | [Fusos e horário de verão](02-fusos-horarios-e-horario-de-verao.md) | Fuso como regras mutáveis, lacuna e sobreposição, base de regras versionada, dia por fuso | Evento futuro, agendamento, corte diário, cobrança por fuso |
| 03 | [Persistência e transporte de tempo](03-persistencia-e-transporte-de-tempo.md) | UTC versus hora civil mais zona, precisão, faixa e época, RFC 3339 e 9557, conversões implícitas | Colunas, payloads, drivers e sessão com datas |
| 04 | [Aritmética de calendário e recorrência](04-aritmetica-de-calendario-e-recorrencia.md) | Soma de meses, semanas ISO, idade, dias úteis, prazos, recorrência, pró-rata | Vencimento, aniversário, "daqui a N meses", ciclos de faturamento |
| 05 | [Relógio como dependência](05-relogio-como-dependencia.md) | Parede versus monotônico, saltos, segundo intercalar, relógio injetável, "agora" único | Código que lê a hora, expiração, teste de datas-limite |
| 06 | [Representação numérica e precisão decimal](06-representacao-numerica-e-precisao-decimal.md) | Binário flutuante, decimal, inteiro escalado, faixa, 2^53-1, comparação | Escolher tipo numérico, somar decimais, serializar números |
| 07 | [Arredondamento](07-arredondamento.md) | Modos e viés, onde arredondar, precisão intermediária, incrementos, reprodutibilidade | Cálculo monetário ou fiscal, divergência de um centavo |
| 08 | [Modelagem de dinheiro](08-modelagem-de-dinheiro.md) | Quantia mais moeda, unidade mínima, expoente por moeda, alocação por maior resto | Preço, saldo, imposto, desconto, rateio |
| 09 | [Múltiplas moedas e câmbio](09-multiplas-moedas-e-cambio.md) | Papéis de moeda, taxa auditável, inversa, original e convertido, agregação, moedas extintas | Fluxo com mais de uma moeda, tabela de taxas |
| 10 | [Propriedades e critérios de identificadores](10-propriedades-e-criterios-de-identificadores.md) | Eixos de decisão, interno versus público, estabilidade, migração de esquema de ID | Definir identidade de entidade nova ou trocar o ID em produção |
| 11 | [Identificadores sequenciais](11-identificadores-sequenciais.md) | Lacunas, ordem de alocação, blocos, vazamento, exaustão, numeração sem lacunas | Contador como ID, numeração fiscal contínua |
| 12 | [Identificadores aleatórios](12-identificadores-aleatorios.md) | Entropia, colisão, fonte, custo em índice, binário versus texto | Geração sem coordenação, duplicatas, inserção lenta |
| 13 | [Identificadores ordenáveis por tempo](13-identificadores-ordenaveis-por-tempo.md) | UUID v7, ULID, snowflake, monotonicidade, retrocesso, ponto quente | Chave primária ou ID público ordenável, gerador distribuído |
| 14 | [Identificadores expostos e legíveis](14-identificadores-expostos-e-legiveis.md) | Alfabeto, prefixos, dígito verificador, códigos curtos, ofuscação, slugs, IDs derivados | ID em URL, tela, documento, código de referência |
| 15 | [Unicode e codificação de texto](15-unicode-e-codificacao-de-texto.md) | Byte, ponto de código, grafema, UTF-8, BOM, bytes inválidos, truncamento | Limite de campo, corte de texto, texto corrompido |
| 16 | [Normalização e comparação de texto](16-normalizacao-e-comparacao-de-texto.md) | Formas de normalização, dobra de caixa, chave canônica, confundíveis, usernames e senhas | Unicidade de texto, comparação sem caixa, resumo de senha |
| 17 | [Ordenação de texto](17-ordenacao-de-texto.md) | Níveis, regras por idioma, chaves, desempate, versão sobre índices | Listas ordenadas para pessoas, índice textual, paginação |
| 18 | [Formatação e interpretação por locale](18-formatacao-e-interpretacao-por-locale.md) | Máquina versus exibição, entrada digitada, negociação, dados de locale mutáveis | Exibir ou aceitar número, data, moeda; e-mail e relatório |
| 19 | [Antipadrões e critérios de escolha](19-antipadroes-e-criterios-de-escolha.md) | Catálogo de erros, tabelas de decisão, casos-limite de teste, correção de dados gravados | Revisão de diff, escolha de tipo, correção de dados históricos |

## Ordem de leitura sugerida

- Sistema novo: 19, 01, 03, 08, 10, 15, 18; depois 02, 06, 07 conforme o domínio.
- Revisão de diff ou PR: 19, depois o tópico do tipo tocado.
- Evento futuro, agenda, cobrança por dia: 01, 02, 03, 04, 05.
- Dado de data errado em produção: 03, 02, 19.
- Divergência de centavo ou total: 07, 06, 08, 09.
- Sistema com várias moedas: 08, 09, 07, 18.
- Escolher chave ou ID: 10, depois 11, 12, 13 e 14; antes de expor, 14.
- Crescimento de volume ou inserção lenta por chave: 12, 13, 11, 10.
- Geração distribuída de IDs: 13, 12, 11, 05.
- Duplicata de username ou e-mail: 16, 15, 14.
- Texto corrompido ou truncado: 15, 16.
- Lista ordenada errada ou índice quebrado após atualização: 17, 16.
- E-mail, relatório ou exportação para usuário: 18, 02, 08.
- Testes de data, dinheiro e texto: 05, 19.

## Bibliografia essencial

Livros:

- Kleppmann, Designing Data-Intensive Applications. https://dataintensive.net/ (tópicos 03, 05, 11, 13)
- Fowler, Patterns of Enterprise Application Architecture, padrão Money. https://martinfowler.com/eaaCatalog/money.html (07, 08, 09, 19)
- Fowler, Analysis Patterns, tempo e eventos recorrentes. https://martinfowler.com/apsupp/recurring.pdf (01, 04)
- Dershowitz e Reingold, Calendrical Calculations. https://en.wikipedia.org/wiki/Calendrical_Calculations (01, 02, 04)
- Evans, Domain-Driven Design, padrão Entities. https://domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf (10)
- The Unicode Standard, caps. 3 e 5. https://www.unicode.org/versions/Unicode16.0.0/core-spec/chapter-3/ (15, 16, 17)
- Karwin, SQL Antipatterns. https://pragprog.com/titles/bksqla/sql-antipatterns/ (19)

Artigos e normas:

- RFC 3339, Date and Time on the Internet. https://www.rfc-editor.org/rfc/rfc3339 (01, 03)
- RFC 9557, extensões de zona em RFC 3339. https://www.rfc-editor.org/rfc/rfc9557 (02, 03)
- RFC 9562, UUID. https://www.rfc-editor.org/rfc/rfc9562 (10, 12, 13, 14, 19)
- IANA, Time Zone Database theory. https://data.iana.org/time-zones/theory.html (02)
- RFC 5545, recorrência de calendário. https://datatracker.ietf.org/doc/html/rfc5545 (04)
- Goldberg, What Every Computer Scientist Should Know About Floating-Point Arithmetic. https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html (06, 19)
- Cowlishaw, General Decimal Arithmetic. https://speleotrove.com/decimal/damodel.html (06, 07)
- Betterment, Penny-precise allocation functions. https://www.betterment.com/engineering/penny-precise-allocation-functions (08)
- Unicode, UTS 35 (dados de locale, datas, números, collation). https://www.unicode.org/reports/tr35/tr35-numbers.html (04, 07, 08, 17, 18)
- Unicode, UAX 15, UAX 29, UTS 10 e UTS 39. https://unicode.org/reports/tr15/ (15, 16, 17)
- RFC 8265, perfis de username e senha. https://www.rfc-editor.org/rfc/rfc8265 (16)
- ISO 4217, códigos e expoentes de moeda. https://en.wikipedia.org/wiki/ISO_4217 (08, 09)

Blogs e documentação de referência:

- Skeet, Storing UTC is not a silver bullet. https://codeblog.jonskeet.uk/2019/03/27/storing-utc-is-not-a-silver-bullet/ (01, 02, 03, 19)
- W3C, Working with Time Zones. https://www.w3.org/TR/timezone/ (01, 02, 03)
- Noda Time, guia de conceitos e aritmética. https://nodatime.org/3.1.x/userguide/concepts (01, 02, 04, 05)
- Brandur, Nanoglyphs 026 (IDs). https://brandur.org/nanoglyphs/026-ids (10, 11, 12)
- Flickr, Ticket servers. https://code.flickr.net/2010/02/08/ticket-servers-distributed-unique-primary-keys-on-the-cheap/ (10, 11)
- Spolsky, The Absolute Minimum About Unicode. https://www.joelonsoftware.com/2003/10/08/the-absolute-minimum-every-software-developer-absolutely-positively-must-know-about-unicode-and-character-sets-no-excuses/ (15, 19)
- UTF-8 Everywhere. https://utf8everywhere.org/ (15, 19)
- Kalzumeus, Falsehoods programmers believe about names. https://www.kalzumeus.com/2010/06/17/falsehoods-programmers-believe-about-names/ (16, 19)
- ICU User Guide, collation e formatação. https://unicode-org.github.io/icu/userguide/collation/ (17, 18)

Fontes completas por tópico: `_pesquisa/fontes/tempo-dinheiro-e-identificadores.md`.
