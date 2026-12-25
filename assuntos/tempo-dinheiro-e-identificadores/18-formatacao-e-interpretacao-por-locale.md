---
assunto: tempo-dinheiro-e-identificadores
topico: formatacao-e-interpretacao-por-locale
resumo: "Como apresentar e ler números, datas, horas, moedas, percentuais e listas por locale, mantendo formato de máquina invariante separado do formato de exibição e tratando locale, fuso, moeda e idioma como dimensões independentes."
quando_ler: "ao exibir ou aceitar número, data, hora ou moeda digitados por pessoas, ao gerar e-mail, relatório ou exportação em nome de um usuário, ao escolher o locale de uma requisição ou ao testar saídas formatadas"
relacionados: [tempo-dinheiro-e-identificadores/01-modelo-de-tempo-e-tipos-temporais, tempo-dinheiro-e-identificadores/02-fusos-horarios-e-horario-de-verao, tempo-dinheiro-e-identificadores/03-persistencia-e-transporte-de-tempo, tempo-dinheiro-e-identificadores/06-representacao-numerica-e-precisao-decimal, tempo-dinheiro-e-identificadores/07-arredondamento, tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro, tempo-dinheiro-e-identificadores/09-multiplas-moedas-e-cambio, tempo-dinheiro-e-identificadores/16-normalizacao-e-comparacao-de-texto, tempo-dinheiro-e-identificadores/17-ordenacao-de-texto, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, apis-e-contratos, erros-e-validacao, arquitetura-de-clientes]
---
# Formatação e interpretação de valores por locale

## Conceitos

**Locale** é o pacote de convenções culturais usado para apresentar e ler valores: separadores, ordem dos campos de data, relógio de 12 ou 24 horas, posição do símbolo de moeda, primeiro dia da semana, calendário, sistema de numeração. Um identificador de locale é uma tag de idioma (idioma, opcionalmente escrita e região) mais extensões opcionais que fixam calendário, numeração, ciclo de horas, moeda e primeiro dia da semana. Os dados que dizem "o que significa cada convenção em cada locale" vêm de uma base de dados de locale compartilhada, mantida por um consórcio e embutida em bibliotecas de formatação, sistemas operacionais e navegadores.

**Formatar** converte valor tipado em texto para pessoas. **Interpretar** (parse) converte texto digitado em valor tipado. Formatar é uma função total e determinística dado (valor, locale, opções, versão dos dados). Interpretar é uma função parcial e potencialmente ambígua. Essa assimetria orienta o resto do tópico: formate à vontade, interprete com desconfiança.

**Formato de máquina** (invariante) é a representação estável usada para armazenar, trocar, comparar, registrar em log e usar como chave: números com ponto decimal e sem agrupamento, datas e instantes em notação internacional ordenável, moeda como código de três letras mais valor decimal. **Formato de exibição** é a saída do formatador de locale. Só o primeiro pode cruzar fronteiras de sistema.

**Dimensões independentes.** Quatro propriedades de um contexto de usuário variam livremente e não se derivam umas das outras:

| Dimensão | Responde | Exemplo de independência |
|---|---|---|
| Idioma/locale | Como escrever e ordenar texto, separadores, ordem de campos | Pessoa lê português do Brasil morando em Portugal |
| Fuso horário | Qual relógio de parede usar para um instante | Mesma pessoa viajando; locale não muda |
| Moeda | Em que unidade monetária o valor é denominado | Preço em dólar exibido com convenções do locale português |
| Região/país | Regras regulatórias, primeiro dia da semana, calendário preferido | Locale "inglês" em países com semana iniciando em dias diferentes |

Região dentro do locale influencia convenções (separador, semana), mas não implica moeda nem fuso. Um país pode ter vários fusos e uma moeda pode circular em vários países. A moeda pertence ao dado (ver [08](./08-modelagem-de-dinheiro.md) e [09](./09-multiplas-moedas-e-cambio.md)); o fuso pertence ao evento ou ao usuário (ver [02](./02-fusos-horarios-e-horario-de-verao.md)); o locale pertence à apresentação.

**Numeração e agrupamento.** O separador decimal pode ser ponto, vírgula ou outros símbolos; o separador de milhar pode ser vírgula, ponto, espaço (de largura fixa e sem quebra de linha) ou apóstrofo. O agrupamento pode ser irregular: um grupo primário (último) e um secundário (demais), como em grupos de 3 seguidos de grupos de 2. Alguns locales suprimem agrupamento em números pequenos (por exemplo, quatro dígitos sem separador). Alguns locales usam outros conjuntos de dígitos (algarismos arábico-índicos, devanágari) e sistemas algorítmicos (romano, numeração tradicional ou financeira). Padrões de formatação são escritos de forma neutra, com ponto e vírgula ASCII, e os símbolos do locale são substituídos na saída.

**Datas e horas.** Cada locale define padrões em quatro comprimentos (completo, longo, médio, curto), a ordem dos campos (dia-mês-ano, mês-dia-ano, ano-mês-dia), nomes de mês e dia, nomes de era, marcadores de período do dia, relógio de 12 ou 24 horas, primeiro dia da semana, número mínimo de dias para a semana 1 e dias de fim de semana. Em vez de montar padrões à mão, o formatador recebe um **esqueleto** (conjunto de campos desejados, por exemplo "ano, mês abreviado, dia") e escolhe o padrão do locale que melhor cobre esses campos. Calendários não gregorianos (budista, japonês, islâmico, hebraico, chinês) têm eras e meses próprios e herdam parte dos dados do gregoriano.

**Moeda.** O formatador combina símbolo, posição (antes, depois, até no lugar da vírgula decimal), espaçamento, casas decimais da moeda e formato contábil para negativos (parênteses). A quantidade de casas decimais vem de dados da moeda (zero, duas, três; incrementos de arredondamento para dinheiro vivo), não do locale. O símbolo local pode ser ambíguo (o mesmo símbolo para várias moedas): o código de três letras é a forma desambiguada. O formatador de moeda não converte câmbio.

**Percentual, unidades e listas.** Percentual multiplica por 100 e usa símbolo, posição e espaçamento próprios do locale. Unidades de medida têm nome, abreviação, plural e ordem por locale. Listas ("a, b e c") têm conjunção e vírgula serial por locale. Cada categoria tem seu formatador próprio; não concatene você mesmo.

**Negociação de locale.** O usuário declara preferências (lista ordenada de faixas de idioma, por exemplo no cabeçalho da requisição, na conta ou no dispositivo); o sistema declara os locales que suporta; a negociação escolhe um. Dois algoritmos clássicos: **filtragem** (devolve todos os suportados que casam) e **lookup** (devolve exatamente um, truncando a faixa do fim para o início até casar, e usando um padrão explícito se nada casar). Há também correspondência "melhor ajuste", dependente de implementação, que usa dados de proximidade entre idiomas.

**Dados de locale são versionados e mudam.** A base de dados de locale recebe duas versões por ano; traduções são corrigidas e convenções mudam. Uma atualização da biblioteca, do runtime ou do navegador pode mudar a saída de formatação (por exemplo, trocar um espaço comum por um espaço estreito sem quebra entre hora e marcador AM/PM) sem mudar uma linha do seu código. A especificação de internacionalização das linguagens declara que formatos exatos são definidos pela implementação e que os dados "mudam com o tempo e variam entre implementações". Portanto saída formatada é artefato volátil, nunca contrato.

## Regras

1. **DEVE** armazenar, trocar, comparar, logar e usar como chave apenas formato de máquina invariante (número decimal com ponto, sem agrupamento e sem símbolo; instante ou data em notação internacional; moeda como código de três letras ao lado do valor). Porque: formato de exibição varia por locale, por versão dos dados e por plataforma, e não é reversível com segurança.
2. **DEVE** tratar locale, fuso horário, moeda e idioma de conteúdo como quatro campos independentes, cada um com fonte e dono próprios. Porque: derivar um do outro (moeda do país, fuso do idioma, locale do fuso) produz erros em viajantes, expatriados, multinacionais e países com vários fusos.
3. **DEVE** passar o locale explicitamente a cada chamada de formatação e interpretação; nunca depender do locale padrão do processo, do sistema ou da thread. Porque: o padrão implícito muda com ambiente do servidor, variável de ambiente e configuração de contêiner, e produz saídas diferentes em máquinas diferentes.
4. **DEVE** usar formatadores da biblioteca para número, data, hora, moeda, percentual, unidade e lista, em vez de concatenar símbolos e separadores manualmente. Porque: posição de símbolo, espaçamento, agrupamento, dígitos e conjunções variam por locale e mudam com atualização de dados.
5. **DEVE** aceitar do usuário entrada digitada somente por um caminho que fixe o formato: seletor estruturado de data, campo numérico tipado, ou texto interpretado com o locale declarado do usuário e rejeitado em caso de ambiguidade. Porque: "03/04/2025", "1.234" e "1,234" têm leituras opostas em locales diferentes.
6. **DEVE** converter a entrada do usuário para formato de máquina na fronteira (cliente ou camada de entrada) e validar o resultado antes de qualquer lógica de negócio. Porque: a lógica interna não deve conhecer locales, e erro de interpretação precisa ser detectado onde o usuário ainda pode corrigi-lo.
7. **DEVE** interpretar números e datas de entradas de máquina (API, arquivo de integração, linha de configuração) com parser invariante, estrito, que rejeita agrupamento, símbolos de moeda e separadores de locale. Porque: parser sensível a locale numa interface de máquina transforma "1,234" em 1,234 ou 1234 conforme o servidor.
8. **DEVE** reter a quantidade de casas e o arredondamento da moeda como dado do domínio, e usar o formatador apenas para exibir. Porque: formatar arredonda a saída, não o valor armazenado; regras de arredondamento pertencem a [07](./07-arredondamento.md) e [08](./08-modelagem-de-dinheiro.md).
9. **DEVE** negociar locale por algoritmo definido (lookup com truncamento da faixa e padrão explícito, ou correspondência equivalente), sobre tags de idioma bem formadas e canonicalizadas. Porque: concatenação ad hoc ("pt_br".lower().split) falha com script, região numérica, extensões e separador diferente de hífen.
10. **DEVE** definir um locale de fallback explícito e documentado, usado quando nenhuma preferência casa, e usar a mesma cadeia de fallback para formatação e para conteúdo traduzido. Porque: fallback implícito difere entre bibliotecas, e mistura de idioma de texto com convenção de número em outro idioma confunde o usuário.
11. **DEVE** gravar, em conteúdo gerado fora da sessão do usuário (e-mail, notificação, documento, exportação), o locale, o fuso e a moeda com que foi gerado, ou os valores de máquina que permitem regerá-lo. Porque: sem esses campos não há como reproduzir nem corrigir o conteúdo, e o destinatário pode divergir do usuário que disparou a ação.
12. **DEVERIA** guardar a preferência de locale do usuário como campo explícito do perfil (e opcionalmente do dispositivo), separado de preferência de fuso e de moeda, com a origem (escolhida pelo usuário, detectada, padrão do tenant). Porque: detecção por cabeçalho ou por IP é palpite e não deve sobrescrever escolha explícita.
13. **DEVERIA** formatar no ponto mais próximo de quem lê e mais distante do armazenamento: cliente para telas interativas, servidor para conteúdo entregue sem cliente (e-mail, PDF, exportação legível). Porque: o cliente conhece locale e fuso atuais; o servidor só conhece o que foi gravado.
14. **DEVERIA** fixar a versão dos dados de locale ou da biblioteca em testes e em artefatos que precisam de saída reprodutível, e registrar a versão em artefatos de longa vida. Porque: atualização silenciosa de dados altera texto sem alterar código.
15. **DEVERIA** escrever testes de formatação que comparem partes estruturais (campos, tipos de segmento, valor interpretado de volta) ou normalizem espaços especiais, e manter testes de conjunto pequeno de locales críticos com resultado esperado revisado a cada atualização. Porque: comparar string completa quebra com troca de espaço, símbolo ou ordem em atualização legítima.
16. **DEVERIA** pedir à biblioteca a saída segmentada por tipo de parte (inteiro, grupo, decimal, símbolo de moeda, literal) quando precisar estilizar ou alinhar partes. Porque: dividir texto formatado por caractere quebra em locales com outra ordem ou outros dígitos.
17. **DEVERIA** tolerar, ao interpretar entrada de usuário, variantes de espaço (comum, sem quebra, estreito sem quebra) e marcas de direção invisíveis, normalizando antes de interpretar. Porque: o usuário não consegue digitar o espaço estreito e cola texto formatado de outras fontes.
18. **DEVERIA** exibir o código da moeda (ou o símbolo desambiguado) sempre que mais de uma moeda puder aparecer na mesma tela, relatório ou documento. Porque: símbolo curto é ambíguo entre moedas diferentes.
19. **DEVERIA** respeitar as preferências de ciclo de horas, calendário, numeração e primeiro dia da semana do usuário como sobrescritas do locale, quando o produto as oferece. Porque: essas convenções variam dentro de um mesmo idioma e o usuário costuma saber melhor.
20. **EVITAR** interpretar texto digitado livremente (data ou número) sem confirmar o formato lido na tela. Porque: leitura silenciosamente errada é pior que erro de validação; mostre a data por extenso ou o valor reformatado para confirmação em fluxos de consequência.
21. **EVITAR** fazer round trip formatar → interpretar como forma de serialização, mesmo no mesmo locale. Porque: o texto muda com a versão dos dados e o formatador pode perder precisão ao arredondar.
22. **EVITAR** inferir locale pelo fuso, pelo país da moeda ou pela região do IP como única fonte. Porque: são dimensões independentes; use-os apenas como sugestão inicial editável.
23. **EVITAR** padrões de formatação escritos à mão por locale (strings de padrão com letras de campo fixas em código de negócio). Porque: replica a base de dados de locale, envelhece e erra em locales não testados; prefira esqueletos ou estilos nomeados (curto, médio, longo, completo).
24. **EVITAR** tags de idioma com subtags que não distinguem nada (escrita padrão do idioma, região irrelevante) e subtags de uso privado em troca entre sistemas. Porque: tags longas estreitam o casamento e quebram lookup; bastam idioma e, se necessário, região ou escrita.
25. **EVITAR** montar tags de locale por concatenação de campos soltos sem canonicalizar. Porque: caixa, separador (sublinhado ou hífen), alias obsoleto e ordem de extensões precisam ser normalizados para comparação e uso como chave de cache.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Valor cruza fronteira de sistema, vai para banco, log, chave ou comparação | Use formato de máquina invariante | Formate para exibição apenas na camada de apresentação |
| Interface é entre máquinas (API, arquivo de integração) | Parser invariante estrito; rejeite agrupamento e símbolos | Se há pessoa digitando, use parser com locale declarado e validação |
| Usuário digita número | Campo numérico tipado ou parser com locale do usuário; rejeite caracteres sobrando; mostre o valor lido | Se ambíguo (um único separador com três dígitos depois), peça confirmação ou restrinja o formato aceito |
| Usuário digita data | Seletor estruturado ou formato fixo exibido como máscara | Se texto livre, interprete com ordem do locale e confirme em forma por extenso; nunca adivinhe entre dia-mês e mês-dia |
| Data digitada é só calendário (aniversário, vencimento) | Interprete como data civil sem hora nem fuso | Se é momento exato, peça fuso ou use o do usuário e grave instante |
| Conteúdo gerado dentro da sessão (tela) | Formate no cliente com locale e fuso atuais | Se não há cliente rico, formate no servidor com locale explícito da requisição |
| Conteúdo gerado fora da sessão (e-mail, relatório, exportação) | Use locale gravado do destinatário (ou do disparador, por regra explícita) e fuso gravado; registre ambos no artefato | Se não há preferência gravada, use o fallback do produto, nunca o padrão do servidor |
| Arquivo exportado será lido por máquina (importação em planilha ou ferramenta) | Ofereça colunas em formato de máquina; documente | Se for lido por pessoa, formate por locale e informe locale e fuso no cabeçalho |
| Vários locales suportados | Lookup com cadeia: preferência do usuário, preferência do dispositivo, cabeçalho de idioma, padrão do tenant, padrão do produto | Se só um locale, ainda passe-o explicitamente para facilitar expansão |
| Locale pedido não existe, mas o idioma sim | Trunque a tag (remova subtags do fim) até casar | Se o idioma não existe, use o fallback; avise a pessoa quando a diferença for visível |
| Mesma tela mostra várias moedas | Mostre código ou símbolo desambiguado, alinhe pelo decimal | Moeda única: símbolo local do locale basta |
| Teste compara saída formatada | Compare partes estruturais, ou normalize espaços especiais e fixe versão dos dados | Aceite que a string completa muda; revise o esperado a cada atualização controlada |
| Saída formatada precisa ser estável por contrato (documento legal, fatura) | Gere com padrão fixo e versionado do próprio produto, grave o texto final | Para tela e e-mail comum, siga os dados atuais de locale |
| Atualização de biblioteca, runtime ou navegador | Rode a suíte de formatação contra os locales críticos antes de liberar | Em produção sem suíte, trate como mudança de risco e faça rollout gradual |

> Nota (posição minoritária): alguns guias de bibliotecas tratam a interpretação de texto localizado como prática geralmente desaconselhada e recomendam evitá-la sempre. A posição dominante em produto é diferente: aceitar entrada digitada é inevitável, então interprete com locale declarado, validação estrita e confirmação, e restrinja ao mínimo os fluxos de texto livre.

> Nota (posição minoritária): parte dos autores defende formatar sempre no servidor para ter saída idêntica entre clientes. A posição dominante é formatar no cliente em telas interativas, onde estão o locale e o fuso correntes, e no servidor só para conteúdo entregue sem cliente.

## Checklist

**Ao planejar**

- [ ] Definir onde ficam locale, fuso, moeda e idioma de conteúdo, cada um como campo próprio, com origem registrada.
- [ ] Definir o formato de máquina de cada tipo (número, data civil, instante, moeda, percentual) e o contrato de troca; ver [03](./03-persistencia-e-transporte-de-tempo.md) e [06](./06-representacao-numerica-e-precisao-decimal.md).
- [ ] Listar todos os pontos de saída formatada (tela, e-mail, documento, exportação, log, notificação) e dizer quem fornece locale e fuso em cada um.
- [ ] Listar todos os pontos de entrada digitada e escolher o controle de entrada (seletor, campo tipado, texto com máscara).
- [ ] Definir o conjunto de locales suportados, a cadeia de negociação e o fallback.
- [ ] Decidir política de versão dos dados de locale: fixada, atualizada com regressão ou acompanhando o runtime.
- [ ] Definir se alguma saída tem estabilidade contratual (fatura, documento legal) e, nesse caso, o padrão fixo e o armazenamento do texto final.
- [ ] Definir preferências de ciclo de horas, calendário, numeração e primeiro dia da semana oferecidas ao usuário.

**Ao revisar**

- [ ] Nenhum valor formatado é armazenado, usado como chave, comparado, ordenado ou enviado a outro sistema.
- [ ] Nenhuma chamada de formatação ou interpretação usa o locale padrão implícito.
- [ ] Nenhum parser sensível a locale lê entrada de máquina.
- [ ] Entradas digitadas são validadas, rejeitam sobras e mostram ao usuário o valor lido.
- [ ] Moeda, fuso e locale não são derivados uns dos outros; nenhum mapeamento país → moeda ou idioma → fuso no código.
- [ ] Concatenação de símbolo, separador, nome de mês ou conjunção não aparece em código de negócio.
- [ ] Artefatos gerados fora da sessão registram locale, fuso e moeda (ou os valores de máquina).
- [ ] Testes de formatação não dependem de espaço comum fixo e não quebram com atualização legítima de dados; há execução controlada a cada atualização.
- [ ] Tags de locale são canonicalizadas antes de comparar ou usar como chave de cache.
- [ ] Casos de borda cobertos: separador decimal vírgula, agrupamento irregular, dígitos não latinos, relógio de 12 e 24 horas, semana iniciando em domingo e segunda, moeda de zero e três casas, valor negativo contábil.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Coluna de banco ou campo de API com texto como "1.234,56" ou "03/04/2025" | Guardar decimal e data civil tipados; formatar na saída |
| Bug que só aparece em servidor com outra configuração regional ("funciona na minha máquina") | Passar locale explícito; proibir uso do padrão implícito |
| Preço 1,234 lido como 1234 em um ambiente e 1,234 em outro | Parser invariante em interfaces de máquina; campo numérico tipado no formulário |
| "03/04" interpretado como 3 de abril num cliente e 4 de março em outro | Seletor estruturado, ou ordem do locale com confirmação por extenso |
| Teste de formatação quebra após atualização de biblioteca sem mudança de código | Comparar partes estruturais, normalizar espaços especiais, atualizar dados de forma controlada |
| Texto formatado reinterpretado por outro serviço, falha em produção após atualização | Trocar formato de máquina; remover round trip de texto localizado |
| Moeda escolhida pelo país do usuário | Moeda vem do dado (conta, preço, fatura); locale só controla a apresentação |
| Fuso escolhido pelo idioma ou pelo país com vários fusos | Fuso explícito do usuário ou do evento; ver [02](./02-fusos-horarios-e-horario-de-verao.md) |
| E-mail ou relatório gerado por job em horário e formato do servidor | Gravar locale, fuso e moeda no momento do disparo e usá-los na geração |
| Locale do e-mail vem do cabeçalho do último acesso de quem aprovou, não do destinatário | Regra explícita de dono do locale por tipo de conteúdo |
| "pt_BR" vs "pt-BR" vs "PT-br" como chaves diferentes de cache ou de tradução | Canonicalizar tag antes de comparar e de indexar |
| Cadeia de fallback que cai silenciosamente em outro idioma no meio da tela | Fallback único e coerente; indicar quando o idioma pedido não existe |
| Símbolo de moeda concatenado antes do número em todos os locales | Usar formatador de moeda; símbolo e espaçamento variam |
| Código decide casas decimais pelo locale (2 casas para todos) | Casas decimais da moeda vêm de dados da moeda; ver [08](./08-modelagem-de-dinheiro.md) |
| Aplicar "separador de milhar" fixo no código de exibição | Formatador do locale com agrupamento próprio (inclusive irregular) |
| Fatura ou documento legal re-renderizado depois com dados de locale novos | Guardar o texto emitido ou usar padrão fixo e versionado |
| Tela de desenvolvimento só em um locale e uma moeda | Testar com locales de separador vírgula, agrupamento irregular, 12 e 24 horas, dígitos não latinos |

## Exemplo agnóstico

Entrada digitada, fronteira de interpretação, armazenamento invariante e exibição:

```
// Contexto do usuário: campos independentes, cada um com origem
contexto = {
  locale:    "pt-BR",          // origem: escolha explícita no perfil
  fuso:      "America/Sao_Paulo", // origem: perfil ou dispositivo
  moeda_ui:  null,             // moeda não vem do contexto: vem do dado
  idioma_conteudo: "pt"
}

// 1. Negociação de locale (lookup com truncamento e padrão explícito)
funcao negociar(preferencias, suportados, padrao):
  para cada faixa em preferencias:                // ordem de prioridade
    faixa = canonicalizar(faixa)
    enquanto faixa não vazia:
      se faixa em suportados: devolver faixa
      faixa = remover_ultima_subtag(faixa)        // "pt-BR-x-foo" -> "pt-BR" -> "pt"
  devolver padrao                                 // aplicado só depois de todas as faixas

// 2. Interpretação de número digitado (fronteira de entrada)
funcao ler_decimal_digitado(texto, locale):
  t = normalizar_espacos_e_marcas_invisiveis(texto)
  sim = simbolos(locale)                          // decimal, grupo, sinal
  se t contém caractere fora de {dígitos, sim.decimal, sim.grupo, sim.sinal}: erro
  se sim.decimal aparece mais de uma vez: erro
  se sim.grupo existe depois de sim.decimal: erro
  se grupos não casam com o padrão de agrupamento do locale: erro
  se t tem um único separador e três dígitos depois e decimal e grupo são ambíguos
     no contexto: pedir confirmação                // "1.234": mil duzentos e trinta e quatro ou 1,234?
  devolver decimal_exato(t sem grupo, com ponto)   // formato de máquina

// 3. Interpretação de data digitada
funcao ler_data_digitada(texto, locale):
  ordem = ordem_dos_campos(locale)                 // dia-mês-ano, etc.
  d = interpretar_estrito(texto, ordem)            // 2 dígitos de ano: política explícita
  se d inválida: erro
  devolver data_civil(d)                           // sem hora, sem fuso; gravar "2025-04-03"

// 4. Armazenamento e transporte: só formato de máquina
registro = { valor: "1234.56", moeda: "BRL", vencimento: "2025-04-03", criado_em: instante_utc }

// 5. Exibição: locale explícito, nunca o padrão do processo
texto_valor = formatar_moeda(registro.valor, registro.moeda, locale)
texto_data  = formatar_data(registro.vencimento, estilo = "medio", locale)
texto_hora  = formatar_hora(registro.criado_em, fuso, locale)   // fuso do usuário

// 6. Conteúdo fora da sessão: gravar o contexto usado
email = gerar(template, destinatario.locale, destinatario.fuso, registro)
email.metadados = { locale, fuso, moeda: registro.moeda, versao_dados_locale }

// 7. Teste resistente a atualização de dados
teste "formata moeda em pt-BR":
  partes = formatar_em_partes_moeda("1234.56", "BRL", "pt-BR")
  afirmar partes.tipos == [moeda, literal, inteiro, grupo, inteiro, decimal, fracao]
  numero = juntar(partes de tipo inteiro, grupo, decimal ou fracao)     // sem símbolo da moeda nem espaço
  afirmar ler_decimal_digitado(numero, "pt-BR") == decimal_exato("1234.56")
  // ida e volta só como verificação de teste, nunca como serialização (regra 21)
```

## Referências

**Livros**

- Richard Gillam, *Unicode Demystified: A Practical Programmer's Guide to the Encoding Standard*, partes sobre ordenação e busca, caracteres de números e pontuação e integração — https://books.google.com.br/books?id=wn5sXG8bEAcC&redir_esc=y — embasa: separação entre representação de caractere e convenção por idioma, comparação sensível a idioma. A página aberta (descrição da editora e sumário parcial) não lista capítulo de formatação de números e datas por locale; as regras de formatação e interpretação deste tópico vêm das fontes abertas abaixo (não aberto: citado por conhecimento consolidado para o princípio de manter dados de texto independentes de convenções locais; Cap. de ordenação e busca).

**Artigos/papers**

- Unicode Consortium, *Unicode Technical Standard #35 (LDML), Part 3: Numbers* — https://www.unicode.org/reports/tr35/tr35-numbers.html — embasa: sistemas de numeração, símbolos, agrupamento primário e secundário, padrões neutros com substituição de símbolos, moeda (casas decimais e arredondamento por moeda, formato contábil, posição do símbolo), percentual, leitura tolerante e separadores distintos, arredondamento só na saída.
- Unicode Consortium, *Unicode Technical Standard #35 (LDML), Part 4: Dates* — https://www.unicode.org/reports/tr35/tr35-dates.html — embasa: padrões e comprimentos, esqueletos e casamento por distância, períodos do dia, preferência de ciclo de horas por região, primeiro dia da semana e ordem de resolução, calendários e eras.
- Unicode Consortium, *Unicode Technical Standard #35 (LDML), Part 1: Core* — https://www.unicode.org/reports/tr35/tr35.html — embasa: sintaxe de identificador de locale, extensões de calendário, numeração, ciclo de horas, moeda, fuso e primeiro dia da semana, subtags prováveis, canonicalização.
- IETF, *RFC 4647 Matching of Language Tags* — https://datatracker.ietf.org/doc/html/rfc4647 — embasa: filtragem básica e estendida, lookup por truncamento, padrão explícito aplicado ao fim da lista inteira, faixas de idioma.
- IETF, *RFC 5646 Tags for Identifying Languages (BCP 47)* — https://www.rfc-editor.org/rfc/rfc5646.html — embasa: estrutura da tag, convenção de caixa, omitir escrita e região sem valor distintivo, subtags de uso privado desaconselhadas na troca.
- Ecma International, *ECMA-402 ECMAScript Internationalization API Specification* — https://tc39.es/ecma402/ — embasa: formatos exatos e locales suportados definidos pela implementação, dados que mudam com o tempo e variam entre implementações, código de moeda de três letras, identificador de fuso da base de fusos.

**Blogs**

- Inside Java, *Quality Heads-up: JDK 20 e dados de locale versão 42* — https://inside.java/2024/03/29/quality-heads-up/ — embasa: atualização de dados de locale trocando espaços comuns por espaços sem quebra (inclusive estreitos) em formatos de hora, unidade e datas, quebrando código que compõe ou interpreta texto localizado; recomendação de revisar testes e produção a cada versão e usar interpretação tolerante a espaços.
- Unicode mailing list, *Group separator migration from U+00A0 to U+202F* — https://www.unicode.org/mail-arch/unicode-ml/y2018-m09/0069.html — embasa: separador de grupo como espaço de largura fixa e sem quebra, e que a escolha do caractere de espaço pode ser alterada em dados sem mudar o locale (mudança de saída por versão de dados).

**Sites/guias de referência**

- Unicode CLDR — https://cldr.unicode.org/ — embasa: o que a base de dados cobre (datas, números, moedas, unidades, ordenação, plural), ciclo de duas versões por ano, correção de dados já publicados.
- ICU Documentation, *Formatting and Parsing* — https://unicode-org.github.io/icu/userguide/format_parse/ — embasa: guardar números e datas de forma independente de locale e converter só para exibição, um formatador por locale, formatador de moeda sem câmbio, calendário escolhido pelo locale, código independente de locale, aviso de que interpretar texto localizado é prática geralmente desaconselhada.
- ICU Documentation, *Number Skeletons* — https://unicode-org.github.io/icu/userguide/format_parse/numbers/skeletons.html — embasa: configuração de formatação neutra em locale (notação, unidade, moeda, precisão, arredondamento), em que o locale vem do formatador.
- W3C Internationalization, *Choosing language tags* — https://www.w3.org/International/questions/qa-choosing-language-tags — embasa: tags curtas, região só quando distingue algo, caixa recomendada, evitar subtags obsoletas, locale como conceito distinto da tag de idioma.
