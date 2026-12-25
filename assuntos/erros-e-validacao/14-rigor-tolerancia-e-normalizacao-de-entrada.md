---
assunto: erros-e-validacao
topico: rigor-tolerancia-e-normalizacao-de-entrada
resumo: "Política de quão estrita é a aceitação de entrada: rejeitar versus corrigir, campos desconhecidos, coerção, padrões, normalização antes de validar e comparar, leitor tolerante e o custo de longo prazo da tolerância."
quando_ler: "ao definir como uma fronteira trata entrada malformada, campos extras, tipos quase corretos, espaços e caixa, ou ao decidir se um consumidor deve ser tolerante"
relacionados: [erros-e-validacao/13-validacao-de-forma-e-parsing-na-fronteira, erros-e-validacao/12-fundamentos-de-validacao-e-camadas, erros-e-validacao/15-validacao-semantica-e-regras-de-negocio, erros-e-validacao/16-acumulacao-e-relato-de-erros-de-validacao, erros-e-validacao/17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento, erros-e-validacao/18-validacao-de-entradas-que-nao-sao-requisicoes, apis-e-contratos, seguranca-por-design]
---
# Rigor, tolerância e normalização de entrada

## Conceitos
**Princípio da robustez (lei de Postel):** "seja conservador no que envia e liberal no que aceita". Foi formulado para protocolos de rede em que especificações imperfeitas e implementações heterogêneas coexistem. Tem três leituras distintas, e confundi-las gera discussões inúteis:

- **Resiliência a defeitos de software:** o sistema não pode cair por causa de entrada ruim. Continua válido e necessário.
- **Resistência a ataques:** entrada hostil não pode causar acesso ou ação indevida. Continua válido e é a razão principal para rigor.
- **Tolerância a entrada inesperada:** descartar em silêncio o que a especificação não previu ou adivinhar a intenção do remetente. É a leitura criticada: acumula custo no longo prazo.

**Rigor** é a política de rejeitar tudo que não casa com o contrato. **Tolerância** é a política de aceitar, ignorar ou corrigir. Existem três tolerâncias de natureza diferente, e cada uma tem regra própria:

1. **Normalização determinística e documentada** (aparar espaços, unificar caixa de um identificador): transforma entradas equivalentes em uma forma canônica. É segura quando a equivalência é parte do contrato.
2. **Ignorar campos desconhecidos** (leitor tolerante): permite que o produtor evolua sem quebrar consumidores.
3. **Adivinhar intenção** (coerção implícita de tipos, correção de formatos quebrados, valores padrão para campos obrigatórios ausentes): é a forma perigosa.

**Forma canônica:** representação única escolhida para valores equivalentes. Validação e comparação só são confiáveis se ocorrerem sobre a forma canônica e se o valor validado for exatamente o valor usado depois.

**Contrato implícito:** tudo que o sistema aceita em produção vira, na prática, o contrato. Se o receptor aceita uma variação durante anos, remetentes passam a depender dela e removê-la passa a ser mudança incompatível. A interoperabilidade real é definida pelo comportamento das implantações existentes, não pela especificação escrita.

**Decaimento do contrato:** ciclo de realimentação em que implementações toleram desvios, os desvios se tornam permanentes, novas implementações precisam reproduzir a tolerância ("compatível bug a bug") e a especificação perde autoridade.

Fora de escopo, com link:

- Detalhe da normalização Unicode e da comparação de texto: ver [16](../tempo-dinheiro-e-identificadores/16-normalizacao-e-comparacao-de-texto.md). Aqui só entra a posição dela na ordem da forma canônica (regra 4).
- Regras de compatibilidade e evolução de schema: ver `../apis-e-contratos/`.
- Canonicalização como defesa contra evasão de filtros: ver `../seguranca-por-design/`.
- Parsing e validação de forma na fronteira: [13](./13-validacao-de-forma-e-parsing-na-fronteira.md).

## Regras

1. **DEVE** aplicar rigor a toda entrada que cruza uma fronteira de confiança e cuja semântica afeta segurança, dinheiro ou estado persistente. Porque: ambiguidade nesses pontos vira vulnerabilidade ou corrupção silenciosa.
2. **DEVE** definir, por fronteira, uma política escrita: o que é rejeitado, o que é normalizado e o que é ignorado. Porque: política implícita vira o comportamento acidental do código e depois contrato implícito.
3. **DEVE** preferir rejeição com erro claro a continuar com dado parcialmente validado. Porque: corrigir em silêncio esconde o defeito do remetente e impede que ele seja consertado na origem.
4. **DEVE** aplicar a mesma normalização determinística antes de validar, de comparar, de armazenar e de calcular chaves únicas. Para texto, a forma canônica inclui normalização Unicode e, onde a caixa não distingue, comparação por dobra de caixa, não por conversão para minúsculas. Ordem: decodificar, rejeitar caracteres de controle, normalizar (NFC), aparar, validar, medir na unidade declarada (ver [15](../tempo-dinheiro-e-identificadores/15-unicode-e-codificacao-de-texto.md) e [16](../tempo-dinheiro-e-identificadores/16-normalizacao-e-comparacao-de-texto.md)). Porque: validar uma forma e usar outra reabre a brecha que a validação deveria fechar.
5. **DEVE** validar o valor já decodificado exatamente uma vez e usar esse mesmo valor adiante, sem nova decodificação. Porque: decodificar de novo após a checagem pode reintroduzir caracteres que a checagem removeu.
6. **DEVE** tratar valores com caracteres de controle ou de quebra de linha em campos que viram cabeçalhos, chaves ou linhas de registro como inválidos, e não limpá-los por remoção. Porque: remoção altera o sentido e deixa brecha para variantes.
7. **DEVE** impor limites de tamanho, de profundidade e de contagem antes de interpretar a entrada. Porque: tolerância sem limite é vetor de esgotamento de recursos.
8. **DEVE** documentar toda tolerância temporária com a forma desejada, o motivo e um plano de remoção. Porque: mitigação sem data de saída se torna padrão permanente.
9. **DEVERIA** rejeitar tipos "quase corretos" em contratos novos (texto onde se espera número, número onde se espera booleano, texto vazio onde se espera ausência). Porque: coerção implícita faz dois remetentes que enviam coisas diferentes parecerem equivalentes e esconde erro de integração.
10. **DEVERIA** admitir coerção apenas onde o contrato a declara, é injetiva e não perde informação (por exemplo, número decimal em texto em um formato textual que não tem número exato). Porque: coerção declarada é parte do contrato, não adivinhação.
11. **DEVERIA** rejeitar campo desconhecido em entrada de **comando** e ignorá-lo só em **leitura** de dados de terceiros. Porque: no comando, o campo extra é erro de digitação ou de versão, e ignorá-lo devolve sucesso descartando o que o remetente enviou; na leitura, é evolução legítima do produtor.
12. **DEVERIA** não atribuir valor padrão a campo obrigatório ausente quando o padrão muda o significado do pedido (valor monetário, permissão, destino, escopo). Porque: o padrão faz um erro de omissão virar ação legítima. Padrões são adequados para opções cuja ausência tem um significado neutro e documentado.
13. **DEVERIA** distinguir "campo ausente", "campo nulo" e "campo vazio" no contrato e tratar cada um de forma explícita. Porque: colapsar os três em um padrão é fonte clássica de atualização que apaga dado.
14. **DEVERIA** devolver ao remetente erros específicos e acionáveis quando rejeitar, e tornar a rejeição observável por métrica. Porque: intolerância só ensina se o erro chegar a quem pode corrigir; sem métrica não se sabe quem depende de tolerância.
15. **DEVERIA** manter consumidores de dados de terceiros tolerantes a evolução (ignorar campos extras, aceitar novos valores de enumeração com tratamento definido, extrair só o necessário), mesmo que o produtor seja rigoroso. Porque: o consumidor não controla o cronograma do produtor; a tolerância do consumidor é de evolução, não de adivinhação.
16. **DEVERIA** manter a tolerância do consumidor restrita ao que ele **não usa**. Campos que ele usa, e cujo valor afeta decisão, continuam sendo validados com rigor. Porque: tolerar o irrelevante protege contra quebra; tolerar o relevante propaga dado inválido.
17. **EVITAR** inferir a intenção do remetente a partir de entrada malformada (consertar delimitadores, completar dados truncados, aceitar dois formatos de data sem declarar). Porque: cada heurística vira regra que outros remetentes aprendem a explorar e que ninguém consegue remover.
18. **EVITAR** corrigir entrada por lista de caracteres proibidos. Porque: lista de bloqueio nunca é completa, altera nomes legítimos e não substitui consulta parametrizada nem codificação na saída. Definir o que é aceito (lista de permissão) e rejeitar o restante.
19. **EVITAR** normalizar de forma diferente em camadas diferentes (cliente aparando espaços, servidor não, armazenamento comparando sem caixa). Porque: a divergência cria registros "iguais" para um e "diferentes" para outro; ver [17](./17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento.md).
20. **EVITAR** que a tolerância dependa de quem envia (aceitar de um cliente o que se rejeita de outro) sem registro explícito. Porque: exceções por remetente não documentadas são dívida invisível.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A entrada afeta segurança, dinheiro, permissão ou estado persistente | Rigor: rejeitar o que fugir do contrato | Considerar normalização documentada |
| Valores diferentes são equivalentes pelo contrato (espaços nas pontas, caixa de um identificador de login, formato de documento com e sem máscara) | Normalizar para a forma canônica antes de validar, comparar e armazenar; guardar também o original se for necessário para exibição | Rejeitar |
| Entrada tem campo que o contrato não conhece, em comando | Rejeitar com código estável e o nome do campo | Ignorar só em leitura de dado de terceiro (próxima linha) |
| Entrada tem campo desconhecido, em dado de terceiro que você lê | Ignorar o que não usa; registrar métrica por campo novo | Rejeitar apenas se o campo alterar o significado de algo que você usa |
| Tipo "quase correto" (texto numérico, booleano como texto) | Rejeitar em contrato novo | Se houver base instalada, aceitar sob coerção declarada, registrar uso e agendar remoção |
| Campo obrigatório ausente | Rejeitar | Aplicar padrão só se a ausência tem significado neutro documentado |
| Valor de enumeração novo em dado de terceiro | Mapear para um caso "desconhecido" com tratamento seguro (preservar, não agir) | Rejeitar se o desconhecido puder levar a ação irreversível |
| Remetente com defeito isolado e conhecido | Pedir correção na origem; tolerância temporária, documentada e com prazo | Se o remetente não pode ser atualizado, isolar a tolerância numa camada de adaptação na borda |
| Sistema que não pode ser atualizado (dispositivos legados em campo) | Tolerância pode ser a única opção; confinar e documentar | Manutenção ativa do contrato |
| Rejeitar por erro causaria negação de serviço (endpoint sem estado, remetente não autenticado) | Descartar sem resposta detalhada e contar na métrica | Responder com erro útil |
| Comparação de identificadores ou chaves | Comparar sempre as formas canônicas; definir a canônica uma vez, em um ponto | Não comparar texto livre por igualdade |
| Necessidade de extensão futura | Projetar extensão explícita (regras para campos novos, versionamento, mecanismo de extensão) | Não depender de tolerância acidental para evoluir |

> Nota (posição minoritária): a defesa da lei de Postel sustenta que ela é um princípio, não uma lei, e que a crítica atribui ao princípio os defeitos de implementações descuidadas. Essa posição é razoável quando a tolerância é projetada e especificada (flexibilidade com tratamento de erro definido, como entrada humana ou roteamento). A posição dominante registrada aqui é a da crítica: tolerância passiva e não especificada a entrada inesperada deve ser evitada, exceto como mitigação temporária.

> Nota (posição minoritária): o padrão do leitor tolerante é por vezes apresentado como compatível com a lei de Postel em sentido amplo. Aqui ele é tratado como prática distinta: ignorar o que não se usa não é adivinhar a intenção.

## Checklist
**Ao planejar**

- [ ] Existe política escrita por fronteira: rejeitar, normalizar, ignorar.
- [ ] A forma canônica de cada campo comparável está definida em um único ponto de código.
- [ ] Campos obrigatórios, opcionais, nulos e vazios têm significado documentado.
- [ ] Há mecanismo de extensão explícito, para não depender de tolerância acidental.
- [ ] Consumidores de dados de terceiros leem apenas o que usam e ignoram o resto.
- [ ] Toda tolerância temporária tem forma desejada, métrica de uso e data de remoção.
- [ ] Limites de tamanho, profundidade e contagem estão definidos antes do parsing.

**Ao revisar**

- [ ] A validação ocorre sobre o valor final, após a normalização, e o mesmo valor é usado depois.
- [ ] Nenhuma decodificação ocorre entre a validação e o uso.
- [ ] Não há coerção de tipo implícita sem declaração no contrato.
- [ ] Nenhum valor padrão altera o significado de dinheiro, permissão ou escopo.
- [ ] Campos desconhecidos são tratados conforme a política (rejeitados em comando, ignorados em leitura de terceiro).
- [ ] A rejeição devolve erro específico e gera métrica.
- [ ] A mesma normalização vale em todas as camadas e na restrição de unicidade do armazenamento.
- [ ] Não há lista de caracteres proibidos como única defesa.
- [ ] Há testes para: espaços nas pontas, caixa, campo extra, campo ausente, nulo, tipo trocado, valor de enumeração novo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Código com `try` de vários formatos de data ou número até um funcionar | Declarar um formato; aceitar mais de um só sob lista explícita e com métrica de uso |
| Campo obrigatório ausente vira valor padrão silencioso | Rejeitar; padrão só para opção neutra documentada |
| Validação passa, mas a persistência guarda forma diferente (com espaços, com outra caixa) | Normalizar antes de validar e antes de gravar; restrição única sobre a forma canônica |
| Chave duplicada criada por "A@x" e "a@x " | Canonicalizar no ponto de entrada; comparar só formas canônicas |
| Decodifica-se de novo o valor depois da checagem | Decodificar uma vez; validar o resultado; usar o resultado |
| Campo desconhecido em comando é ignorado e o erro de digitação passa despercebido | Rejeitar campo desconhecido em comandos; ignorar só em leitura de terceiros |
| Texto vazio, campo ausente e nulo tratados como a mesma coisa | Distinguir os três no contrato; teste para cada |
| Remetentes dependem de comportamento nunca documentado do receptor | Documentar ou remover com aviso, métrica e prazo; tratar remoção como mudança incompatível |
| Lista de bloqueio de caracteres "sanitiza" a entrada | Lista de permissão por campo; rejeitar o resto; consulta parametrizada e codificação na saída |
| Consumidor quebra quando o produtor adiciona um campo | Leitor tolerante: extrair apenas o necessário, em um único ponto |
| Consumidor aceita qualquer valor de enumeração e age sobre ele | Caso "desconhecido" com tratamento seguro (preservar, sinalizar, não agir) |
| Cada serviço normaliza de um jeito | Biblioteca ou tipo único de forma canônica; teste de contrato entre camadas |
| Tolerância "temporária" existe há anos | Contar uso; avisar remetentes; remover com data |
| Cliente corrige a entrada do usuário e o servidor não | Servidor é a autoridade; cliente só ajuda a digitar; ver [17](./17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento.md) |
| Entrada inválida gera erro genérico "inválido" | Erro por campo com razão; ver [16](./16-acumulacao-e-relato-de-erros-de-validacao.md) |

## Exemplo agnóstico
Fronteira de um comando de cadastro com política explícita. A normalização é pequena, determinística e documentada. Tudo mais é rejeitado.

```
// Política da fronteira "criar_cliente" (documentada e versionada)
//   normaliza : nome -> NFC, aparar pontas, colapsar espaços internos repetidos
//               email -> aparar pontas, caixa baixa no domínio (parte local preservada)
//               documento -> remover máscara (pontos, traço, barra)
//   rejeita   : campo desconhecido, tipo trocado, campo obrigatório ausente,
//               caractere de controle, tamanho acima do limite
//   padrões   : "idioma" ausente -> "pt-BR" (opção neutra documentada)
//               "limite_credito" ausente -> ERRO (nunca padrão)

funcao criar_cliente(requisicao):
    entrada_bruta = ler_corpo(requisicao, max = LIMITE_BYTES)   // para de ler ao passar do limite
    se estourou o limite: rejeitar("corpo acima do limite")

    obj = interpretar_estrutura(entrada_bruta)       // uma única decodificação
    erros = []

    // 1. estrutura: campos conhecidos e tipos exatos, sem coerção
    para campo em chaves(obj):
        se campo não em CAMPOS_CONHECIDOS:
            erros.adicionar(campo, "campo desconhecido")

    para (campo, tipo) em TIPOS_OBRIGATORIOS:
        se campo ausente em obj:
            erros.adicionar(campo, "obrigatório")
        senão se tipo_de(obj[campo]) != tipo:
            erros.adicionar(campo, "tipo esperado " + tipo)   // "12" não vira 12

    se erros não vazio: rejeitar(erros)

    // 2. caracteres de controle: rejeitados antes de aparar, que os removeria das pontas em silêncio
    para campo em ["nome", "email", "documento"]:
        se tem_controle(obj[campo]): erros.adicionar(campo, "caractere de controle")
    se erros não vazio: rejeitar(erros)

    // 3. normalização (forma canônica), ANTES de validar e de medir
    nome      = colapsar_espacos(aparar(normalizar_nfc(obj.nome)))
    email     = canonizar_email(aparar(obj.email))
    documento = remover_mascara(obj.documento)
    idioma    = obj.idioma ?? "pt-BR"

    // 4. validação sobre a forma canônica
    se pontos_de_codigo(nome) não em [1, 120]:    erros.adicionar("nome", "tamanho")   // mesma unidade da coluna
    se não formato_email_valido(email):           erros.adicionar("email", "formato")
    se não documento_valido(documento):           erros.adicionar("documento", "inválido")
    se erros não vazio: rejeitar(erros)

    // 5. o valor usado e persistido é o canônico; unicidade também sobre ele
    retornar Cliente(nome, email, documento, idioma)   // imutável, válido por construção


// Leitor tolerante (consumidor de dados de terceiro)
funcao ler_pedido_externo(payload):
    obj = interpretar_estrutura(payload)
    id     = exigir(obj, "id",     tipo_texto)        // o que usamos: validado com rigor
    status = mapear_status(obj["status"])             // enum desconhecido -> DESCONHECIDO
    total  = exigir(obj, "total",  tipo_decimal)
    // campos extras: ignorados, mas contados
    contar_campos_novos(obj, CAMPOS_USADOS)
    retornar PedidoLido(id, status, total)
```

Teste mínimo: `"  Ana   Souza "` vira `"Ana Souza"`; `"Ana\n"` é rejeitado, não aparado; `"José"` com acento composto ou decomposto gera o mesmo nome gravado; `{"limite_credito": "1000"}` é rejeitado por tipo; ausência de `limite_credito` é rejeitada; `{"nmae": "x"}` é rejeitado como campo desconhecido no comando; o mesmo campo extra em um pedido externo é ignorado e contado.

## Referências
**Livros**

- Dan Bergh Johnsson, Daniel Deogun e Daniel Sawano, *Secure by Design*, capítulo 5 (Domain primitives), prévia oficial da editora — https://www.manning.com/preview/secure-by-design/chapter-5 — embasa: tipo validado na construção, imutável, "se existe é válido", rejeição da entrada inválida cedo, eliminação de revalidação. A ordem das checagens (tamanho, léxico, sintaxe, semântica) está no capítulo 4 do livro, que não foi aberto: citado por conhecimento consolidado, e a regra de validar em camadas na ordem do mais barato ao mais caro está confirmada pelo guia da OWASP abaixo.

**Artigos/papers**

- M. Thomson e D. Schinazi, RFC 9413 — *Maintaining Robust Protocols* (IAB, 2023) — https://www.rfc-editor.org/rfc/rfc9413.html — embasa: três leituras do princípio da robustez, decaimento do protocolo, tolerância como contrato de fato, manutenção ativa, "intolerância virtuosa", exclusão deliberada, ressalva para endpoints sem estado, tolerância temporária documentada com plano de remoção.
- Eric Allman, *The Robustness Principle Reconsidered* (ACM Queue/CACM, 2011) — não aberto: citado por conhecimento consolidado (o acesso ao texto retornou HTTP 403), seções sobre segurança e "liberalidade em excesso"; a posição está confirmada pela RFC 9413, aberta acima.

**Blogs**

- Martin Fowler, *Tolerant Reader* — https://martinfowler.com/bliki/TolerantReader.html — embasa: ler só o necessário, poucas suposições sobre estrutura, leitura centralizada em um ponto, riscos de geração de código e validação de schema estrita, o acoplamento não some.

**Sites/guias de referência**

- OWASP, *Input Validation Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html — embasa: lista de permissão contra lista de bloqueio, rejeitar em vez de sanitizar, sintaxe contra semântica, limites de tamanho e profundidade antes de parsear, decodificar uma vez e usar o valor validado, caracteres de controle rejeitados em vez de removidos, converter para número só estabelece tipo.
