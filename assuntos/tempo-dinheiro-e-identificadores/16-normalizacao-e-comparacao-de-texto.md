---
assunto: tempo-dinheiro-e-identificadores
topico: normalizacao-e-comparacao-de-texto
resumo: "Quando dois textos são o mesmo: formas de normalização, dobra de caixa, chave canônica para unicidade de identificadores textuais, confundíveis, caracteres invisíveis e preparação de usernames e senhas."
quando_ler: "ao definir unicidade de username, e-mail, código ou rótulo; ao comparar texto sem distinção de caixa ou acento; ao derivar resumo de senha; ao decidir onde normalizar e o que persistir"
relacionados: [tempo-dinheiro-e-identificadores/15-unicode-e-codificacao-de-texto, tempo-dinheiro-e-identificadores/17-ordenacao-de-texto, tempo-dinheiro-e-identificadores/14-identificadores-expostos-e-legiveis, tempo-dinheiro-e-identificadores/10-propriedades-e-criterios-de-identificadores, tempo-dinheiro-e-identificadores/18-formatacao-e-interpretacao-por-locale, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, seguranca-por-design, erros-e-validacao, identidade-e-acesso, banco-de-dados]
---
# Texto: normalização, igualdade e comparação

## Conceitos

**Igualdade de texto tem níveis.** Duas strings podem ser iguais em (1) bytes, (2) pontos de código, (3) equivalência canônica, (4) equivalência de compatibilidade, (5) após dobra de caixa, (6) após remoção de acentos, (7) após mapeamento de confundíveis. Cada nível apaga mais distinções. Escolher o nível é decisão de produto, não detalhe de biblioteca: o nível certo depende do que o texto *significa* (identificador técnico, nome exibido, segredo, chave de busca).

**Equivalência canônica.** Sequências que representam o mesmo caractere abstrato e devem ter a mesma aparência e comportamento. Exemplos: "é" precomposto versus "e" + acento combinante; combinantes em ordem trocada; sílaba Hangul versus jamos conjuntos; singletos como o sinal de Ohm versus Ômega e o sinal de Ångström versus "Å". Tratar sequências canonicamente equivalentes como diferentes é bug.

**Equivalência de compatibilidade.** Relação mais fraca: as formas podem diferir em aparência ou significado. Exemplos: ligadura "ﬃ" versus "ffi", dígito circulado versus dígito, superescrito versus normal, largura total versus meia largura, numeral romano composto "Ⅳ" versus "IV", fração composta. Colapsar compatibilidade perde informação (x² vira x2).

**Quatro formas de normalização.**

- **NFD:** decomposição canônica completa + ordenação canônica dos combinantes.
- **NFC:** NFD + composição canônica. Forma recomendada para armazenamento e troca; ASCII e Latin-1 já estão em NFC.
- **NFKD / NFKC:** o mesmo com decomposição de compatibilidade. Destrutivas: não aplicar a texto arbitrário; servem a repertórios restritos (identificadores) e a chaves de busca.
- Propriedades: idempotentes; fechadas sob substring, **não** fechadas sob concatenação (normalizar A e B e concatenar pode produzir texto não normalizado); NFC não recria caracteres de compatibilidade ausentes da origem.
- Normalizar não une homógrafos: "A" latino, "Α" grego e "А" cirílico continuam distintos em todas as formas.

**Dobra de caixa (case folding) ≠ minúsculas.** Minúsculas é conversão de *apresentação*, sensível a contexto e idioma. Dobra é mapeamento projetado para *comparação*: determinístico e independente de idioma por padrão. Diferenças:

- "ß" dobra para "ss" (dobra completa), permitindo "Fuß" = "FUSS"; a dobra simples mantém um caractere por caractere e perde esse caso.
- Sigma final "ς" e "σ" dobram para o mesmo "σ"; minúsculas de "Σ" depende de posição na palavra (forma final condicional).
- O "I" maiúsculo com ponto (İ) dobra para "i" + ponto combinante na dobra completa; em turco/azeri "I" ↔ "ı" e "İ" ↔ "i" formam pares próprios. Aplicar a regra turca a texto não turco, ou o contrário, quebra igualdade (problema do "i turco").
- A dobra não preserva a forma de normalização; o resultado não é necessariamente minúsculo.
- Mapeamentos dependentes de idioma (turco, azeri, lituano) são *customização* e só entram quando o idioma é conhecido e fixo para aquele campo.

**Algoritmos padrão de comparação sem distinção de caixa (todos com normalização ao redor da dobra):**

- *Canônico:* `NFD(dobra(NFD(x))) == NFD(dobra(NFD(y)))`. A NFD prévia só é estritamente necessária para o iota subscrito grego e derivados; a posterior reconstitui a equivalência.
- *Compatibilidade:* repete dobra+NFKD duas vezes, porque a decomposição de compatibilidade pode gerar letras que precisam de nova dobra.
- *Identificador:* mapeia cada lado por NFKC + dobra + remoção de ignoráveis (função `NFKC_Casefold`), precedido de NFD. Resultado em NFC, desenhado para ser estável em identificadores.

**Caractere invisível e ignorável.** Junções de largura zero, seletores de variação, hífen discreto, junção de palavra, marcas de direção e outros "default ignorable" não aparecem mas diferenciam strings. Alguns têm função linguística (não-junção em persa, junção em escritas indianas), então remover indiscriminadamente é errado em texto livre e certo em identificadores restritos.

**Confundíveis.** Pares visualmente iguais de escritas ou códigos diferentes (a/а, o/ο/0, l/I/1). Detectados por *esqueleto*: aplicar NFD, remover ignoráveis, mapear cada caractere ao seu protótipo via tabela de confundíveis, reaplicar NFD; dois textos são confundíveis se os esqueletos coincidem. Tipos: confundível de escrita única, de escrita mista, de escrita inteira (ex.: "scope" latino versus equivalente todo cirílico). Confundibilidade é grau, depende de fonte e leitor, e a relação é transitiva (superinclusiva). Esqueletos **não** são forma de exibição, **não** são forma de armazenamento canônica e **não** são estáveis entre versões da tabela.

**Perfis padronizados de preparação.** Um framework de strings internacionalizadas define classes e perfis:

- *Classe de identificador:* só letras, dígitos e ASCII imprimível; exclui espaços, símbolos, pontuação, caracteres com decomposição de compatibilidade, ignoráveis, controles. Prioriza segurança.
- *Classe de texto livre:* quase qualquer ponto de código, inclusive espaços e símbolos; exclui controles e ignoráveis. Prioriza expressividade.
- Perfil de username com caixa mapeada: mapeamento de largura → minúsculas → NFC → regra bidi, depois validação contra a classe de identificador. Variante com caixa preservada pula o mapeamento de caixa.
- Perfil de segredo opaco (senhas): sem mapeamento de largura nem de caixa; espaços não ASCII viram espaço comum; NFC; sem regra bidi; vazio e controles proibidos.
- Ordem fixa: largura → mapeamento adicional → caixa → normalização → direcionalidade → validade. As regras não são sempre idempotentes: reaplicar até estabilizar; se não estabilizar em três passes extras, rejeitar.
- Verbos: *preparação* (restringe pontos de código, útil em clientes limitados), *imposição* (aplica todas as regras a uma string, normalmente no servidor), *comparação* (aplica a duas strings e compara byte a byte).
- Lacuna conhecida: o framework não mapeia nem proíbe homógrafos; recomenda política de serviço (limitar escritas, proibir mistura).

**Estabilidade entre versões.** A composição está congelada: desde a versão 4.1 do padrão, uma string normalizada contendo apenas caracteres já atribuídos permanece normalizada em todas as versões futuras. Caracteres *não atribuídos* numa versão podem ter normalização diferente quando forem atribuídos. Já os mapeamentos de dobra, o esqueleto de confundíveis e o status de identificador (permitido/restrito) **podem mudar** entre versões.

## Regras

1. **DEVE** definir, por campo, o nível de igualdade (byte, canônica, caixa, confundível) e documentá-lo no contrato. Porque: "texto igual" sem nível produz unicidade furada ou usuário legítimo bloqueado.
2. **DEVE** armazenar texto em uma codificação Unicode única (ver [15](./15-unicode-e-codificacao-de-texto.md)) e deveria normalizar a NFC na fronteira de entrada para texto livre. Porque: equivalentes canônicos distintos quebram comparação, índice e hash sem que ninguém veja a diferença.
3. **DEVE** preservar o texto original digitado (ou a forma de exibição escolhida) em coluna separada da chave de comparação, sempre que o texto for mostrado ao humano. Porque: normalização agressiva destrói maiúsculas de nome próprio, ligaduras desejadas e fidelidade, e não é reversível.
4. **DEVE** derivar uma *chave canônica* determinística (função pura, versionada) para unicidade e busca exata, gravá-la e impor a restrição de unicidade sobre ela, não sobre o original. Porque: a unicidade precisa ser garantida pelo armazenamento, não por checagem em código aplicacional sujeita a corrida.
5. **DEVE** comparar sem distinção de caixa por *dobra* (com normalização ao redor), nunca por conversão para minúsculas ou maiúsculas, exceto ao implementar um perfil padronizado que especifica minúsculas. Porque: minúsculas é dependente de contexto/idioma e não unifica "ß", sigma final e outros casos.
6. **DEVE** aplicar a mesma função de chave em escrita, consulta, importação e migração (um único módulo). Porque: duas implementações divergem em borda e a chave deixa de casar.
7. **DEVE** escolher idioma fixo (ou nenhum) para dobra; não usar a localidade do usuário ou do processo. Porque: a regra turca aplicada por locale do servidor torna "I" e "i" distintos para alguns e iguais para outros, quebrando unicidade e login.
8. **DEVE** rejeitar na entrada de identificadores: caracteres de controle, não atribuídos, substitutos soltos, não caracteres, ignoráveis e espaços exóticos. Porque: invisíveis geram identificadores visualmente idênticos mas distintos.
9. **DEVE** aparar bordas (remover espaços e invisíveis nas extremidades) e colapsar espaços internos *antes* de derivar a chave de identificadores e rótulos; para texto livre, só aparar bordas. Porque: espaço de borda é a causa mais comum de duplicatas "idênticas".
10. **DEVE** tratar senhas e segredos com perfil de segredo opaco: NFC, espaços não ASCII para espaço comum, sem dobra de caixa, sem remoção de categorias de caracteres, rejeitar vazio e controles; aplicar *antes* do resumo criptográfico. Porque: o mesmo segredo digitado em dispositivos diferentes pode gerar bytes diferentes e travar o usuário; dobra de caixa reduz entropia.
11. **DEVE** registrar a versão da função de chave (e da tabela de dados do padrão) ao lado da chave gravada. Porque: dobra, esqueleto e status de identificador mudam entre versões; sem versão não há como migrar com segurança.
12. **DEVERIA** usar NFKC (via mapeamento de identificador) apenas na chave de busca ou de identificadores restritos, nunca no texto armazenado. Porque: compatibilidade é destrutiva (x², ﬁ, largura) e não reversível.
13. **DEVERIA** restringir identificadores humanos a um repertório pequeno (classe de identificador) e a uma escrita por rótulo ou a combinações reconhecidas (nível "altamente restritivo"). Porque: reduz superfície de homógrafos e de normalização estranha.
14. **DEVERIA** detectar confundíveis no *cadastro* comparando o esqueleto do candidato com os esqueletos existentes, como "não suave" com caminho de apelo, e não como bloqueio cego. Porque: o esqueleto é superinclusivo e rejeita legítimos; a decisão precisa de contexto.
15. **DEVERIA** reaplicar o perfil de preparação até estabilizar (limite de passes) e rejeitar se não estabilizar. Porque: as regras de mapeamento não são sempre idempotentes.
16. **DEVERIA** normalizar na gravação o que será consumido por várias partes e comparar normalizando de novo quando a origem for não confiável. Porque: confiar que "já veio normalizado" é a falha típica entre componentes.
17. **EVITAR** forma de compatibilidade (NFKC/NFKD) como forma de armazenamento. Porque: perda irreversível de significado.
18. **EVITAR** remover acentos como estratégia de unicidade. Porque: em muitos idiomas o acento distingue palavras e pessoas; remoção de acento serve a busca tolerante, não a identidade.
19. **EVITAR** limites de tamanho em *bytes* sem considerar que a normalização muda o comprimento. Porque: NFC/NFKC e dobra completa alteram o número de pontos de código e bytes; limite deve valer sobre a forma que será gravada.
20. **EVITAR** validar nomes de pessoa por lista de caracteres "razoáveis". Porque: nomes reais contêm apóstrofos, hífens, espaços, números, marcas combinantes e escritas variadas; bloquear gera falso negativo e exclui usuários legítimos (a modelagem de nomes fica fora deste tópico).
21. **EVITAR** comparar strings por bytes crus depois de ter admitido entrada de origem diversa (teclados, colagem, sistemas legados). Porque: o mesmo texto aparece em sequências canônicas diferentes.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O texto é exibido ao humano e também comparado | Guardar original + chave canônica derivada | Se só é comparado (token técnico), guardar só a forma canônica |
| Identificador técnico interno, vocabulário fechado | Restringir a ASCII imprimível, comparação sensível a caixa ou dobra ASCII | Se aberto a não ASCII, usar classe de identificador + perfil de caixa mapeada |
| Username: preservar capitalização visível | Chave = perfil de caixa mapeada (largura, minúsculas conforme o perfil, NFC), ou dobra no lugar de minúsculas se a chave é própria e não precisa interoperar; exibir o original | Se capitalização não importa ao produto, perfil caixa preservada só quando houver legado que exija |
| Unicidade de e-mail | Parte local sensível a decisão de produto: chave = domínio em minúsculas/IDNA + parte local normalizada NFC e dobrada, sem regras de provedor (pontos, sufixos "+") | Se quiser unir variantes de provedor, fazer opt-in explícito e só após confirmação de posse |
| Código/rótulo digitado por humano (cupom, SKU) | Aparar bordas, colapsar espaços, dobrar caixa, normalizar NFC; considerar mapa de confusão 0/O/1/l no *gerador* de códigos, não na comparação | Se o código é gerado por você, usar alfabeto sem ambíguos (ver [14](./14-identificadores-expostos-e-legiveis.md)) |
| Comparação sem caixa e sem acento para *busca/filtro* | Chave de busca: NFD, remover marcas combinantes, dobrar; é chave auxiliar, nunca de unicidade | Para busca com relevância, radicalização, fuzzy: fora de escopo, ver [banco-de-dados](../banco-de-dados/INDICE.md) |
| Senha ou segredo textual | Perfil de segredo opaco (NFC + espaços), depois resumo lento com sal | Se plataforma antiga já gravou resumos sem normalização, versionar o esquema e migrar no login (aceitar ambos, regravar no novo) |
| Entrada com mistura de escritas num identificador | Rejeitar ou sinalizar conforme nível de restrição; comparar esqueleto com existentes | Se o produto é multilíngue legítimo (ex.: latino + japonês), permitir combinações reconhecidas e só alertar |
| Idioma do campo é conhecido e é turco/azeri/lituano | Dobra customizada para aquele idioma, fixada no esquema do campo | Idioma desconhecido ou misto: dobra padrão, sem customização |
| Atualização da versão do padrão altera chaves | Calcular a chave nova em coluna paralela com unicidade própria, gravar as duas em toda escrita, preencher o legado em lote, resolver colisões e só então trocar a leitura ([migrations](../banco-de-dados/15-migrations-de-schema.md)) | Se não há como recalcular, congelar a função na versão anterior e carregar a tabela fixa |
| Texto de origem não confiável chega a componente que "respeita" normalização | Normalizar na fronteira (NFC) ou rejeitar não normalizado | Se o componente comprovadamente respeita equivalência canônica, comparar sem renormalizar |

> Nota (posição minoritária): a especificação de casamento de strings da web recomenda, para vocabulários novos, comparação *sensível a caixa e sem normalização*, e ver normalização/dobra como exceção. Para identificadores que o próprio sistema emite, isso é correto e simples (preferir). A posição dominante para campos digitados por humanos continua sendo normalizar e dobrar.

> Nota (posição minoritária): o perfil de username do framework de strings internacionalizadas prefere caixa mapeada; o de caixa preservada existe por legado. Produtos que exibem capitalização escolhida pelo usuário combinam ambos: original preservado + chave mapeada, o que cobre as duas posições.

> Nota (divergência de perfil): o framework atual usa NFC (não NFKC) para usernames, ao contrário do predecessor. Consequência: "ſ", "Ⅳ" e "ﬁ" não são mais mapeados para "s", "IV" e "fi"; a classe de identificador rejeita todo caractere com equivalente de compatibilidade. Quem migra do predecessor procura nomes com esses caracteres e os troca pelo equivalente onde não houver conflito. Em perfil próprio que os aceite, cobrir compatibilidade é política adicional (chave com NFKC ou esqueleto).

## Checklist

**Ao planejar**

- [ ] Para cada campo textual: qual nível de igualdade (byte, canônica, caixa, acento, confundível)?
- [ ] O campo é mostrado ao humano? Então guardar original e chave derivada.
- [ ] Onde normaliza (entrada, gravação, comparação)? Está escrito e é único em todos os serviços?
- [ ] Idioma para dobra é fixo e nunca vem do locale do runtime?
- [ ] A restrição de unicidade está sobre a chave canônica, no armazenamento?
- [ ] Repertório permitido para identificadores, política de escritas mistas e política de confundíveis definidos?
- [ ] Plano de versão: onde fica registrada a versão da função de chave, e como recalcular?
- [ ] Senhas: perfil de segredo opaco decidido antes de escolher o resumo?
- [ ] Limites de tamanho valem sobre a forma gravada (pontos de código ou unidades, definido)?

**Ao revisar**

- [ ] Nenhuma comparação usa minúsculas/maiúsculas com `==` para decidir unicidade.
- [ ] Nenhuma lógica compara strings de origem externa sem normalizar nem garantir forma.
- [ ] Toda derivação de chave passa pelo mesmo módulo (grep por segunda implementação).
- [ ] Espaços e invisíveis de borda tratados; teste com espaço de largura zero, espaço não separável e hífen discreto.
- [ ] Teste de unicidade com: "É" precomposto × decomposto, "ß" × "ss", "İ"/"ı", ligadura, largura total, sigma final.
- [ ] Teste de colisão cross-script: "a" latino × "а" cirílico no cadastro.
- [ ] Senha gerada com teclado alternativo (acento decomposto) autentica igual.
- [ ] Original preservado não é sobrescrito pela chave.
- [ ] Mensagem de conflito de unicidade não vaza qual conta existe, quando enumeração for ameaça (ver [seguranca-por-design](../seguranca-por-design/)).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Unicidade por `lower(x)` em índice | Chave canônica (dobra + NFC) em coluna própria com restrição única |
| Dois usuários "José" visualmente iguais (precomposto × decomposto) | Normalizar NFC antes de derivar a chave |
| Login falha só para usuários com locale turco | Dobra independente de locale; customização só por campo e idioma fixo |
| Usuário não entra após trocar de teclado/dispositivo | Normalizar a senha (NFC, espaços) antes do resumo |
| Perfil "admin" com "а" cirílico | Detectar esqueleto confundível no cadastro; restringir escritas |
| Duplicata com espaço de largura zero ou espaço não separável no fim | Aparar bordas e rejeitar invisíveis em identificadores |
| NFKC aplicado ao texto armazenado; "x²" vira "x2" | Armazenar NFC, usar NFKC só na chave |
| Nome real rejeitado por "caracteres inválidos" | Aceitar texto livre amplo; restringir só identificadores técnicos |
| Remoção de acentos como chave de unicidade ("Jose" bloqueia "José") | Acento é distinção de identidade; usar remoção só em busca tolerante |
| Chave gravada, tabela do padrão atualizada, colisões novas em produção | Versionar a função, calcular em coluna paralela, detectar colisão antes de trocar |
| Limite de 20 bytes cortando caractere no meio | Limitar por pontos de código/grafemas na forma gravada; nunca cortar meio de sequência |
| Concatenar duas strings normalizadas e supor resultado normalizado | Renormalizar após concatenação (normalização não é fechada sob concatenação) |
| Comparar e-mail após aplicar regras de um provedor a todos | Não assumir semântica de provedor; normalização de domínio e NFC apenas |

## Exemplo agnóstico

Esquema neutro: original preservado, chave canônica versionada, unicidade na chave.

```
tabela conta
  id                    identificador
  nome_exibicao         texto        -- original, apenas NFC e bordas aparadas
  chave_nome            texto        -- derivada, NÃO exibida
  chave_versao          inteiro      -- versão da função + tabelas do padrão
  UNIQUE (chave_nome)

função chave_nome_v1(entrada):
  s = nfc(entrada)
  s = aparar_bordas_e_colapsar_espacos(s)      -- espaços e invisíveis de borda saem; espaços exóticos viram espaço comum
  se s contém controle, ignorável, invisível ou marca de direção: rejeitar   -- regra 8: recusar, não remover em silêncio
  s = mapear_largura(s)                        -- largura total/meia largura
  s = dobra_completa(s)                        -- idioma fixo, sem locale
  s = nfc(s)                                   -- dobra não preserva normalização
  repetir até estabilizar (máx. 3 passes extras): s' = mesmos passos(s)
  se não estabilizou: rejeitar
  se s vazio ou contém ponto de código fora do repertório_identificador: rejeitar
  retornar s

função cadastrar(nome):
  k = chave_nome_v1(nome)
  se mistura_de_escritas(k) acima do nível permitido: rejeitar ou revisão
  esq = esqueleto(k)                           -- NFD, protótipos, NFD
  se existe conta com esqueleto igual a esq:   -- coluna/índice auxiliar versionado
       sinalizar "parecido com existente" (não suave: permitir apelo)
  inserir conta(nome_exibicao = nfc(aparar(nome)), chave_nome = k, chave_versao = 1)
  em violação de UNIQUE: "nome indisponível"   -- mensagem neutra

função senha_para_resumo(senha):               -- perfil de segredo opaco
  s = espacos_nao_ascii_para_espaco_comum(senha)
  s = nfc(s)
  se s vazio ou contém controle: rejeitar
  retornar resumo_lento(s, sal)                -- NÃO dobrar caixa, NÃO mapear largura

migração da versão do padrão (nunca regravar chave_nome no lugar: v1 e v2 misturadas quebram login e unicidade):
  1. criar chave_nome_v2, anulável, com UNIQUE própria
  2. toda escrita passa a gravar as duas chaves; esperar sair do ar a última instância que só grava v1
  3. para cada conta com chave_nome_v2 nula, em lote repetível:
       k2 = chave_nome_v2(nome_exibicao)
       atualizar chave_nome_v2 = k2 SE nome_exibicao ainda é o lido
       em violação de UNIQUE ou rejeição: fila de revisão humana, e seguir   -- a conta continua entrando pela v1
  4. sem nulas e com a fila vazia: trocar leitura e unicidade para a v2
  5. depois que nenhuma instância ler a v1: parar de gravá-la e remover a coluna
```

## Referências

**Livros**

- The Unicode Consortium, *The Unicode Standard*, capítulo 3 (Conformance), seção 3.13 Default Case Algorithms (dobra de caixa, casamento canônico, de compatibilidade e de identificador) — https://www.unicode.org/versions/Unicode18.0.0/core-spec/chapter-3/ — embasa: definições de toCasefold, D145–D147 e por que a NFD cerca a dobra.
- Korpela, *Unicode Explained*, e Gillam, *Unicode Demystified* — (não aberto: citado por conhecimento consolidado; capítulos de normalização e comparação) — confirmados pelas fontes abertas acima (anexo de formas de normalização e capítulo 3 do padrão).

**Artigos/papers**

- Unicode Standard Annex #15, *Unicode Normalization Forms* — https://unicode.org/reports/tr15/ — embasa: formas NFC/NFD/NFKC/NFKD, não fechamento sob concatenação, estabilidade (a partir da 4.1), exclusões de composição, exemplos (Ångström, Ohm, ligaduras).
- Unicode Technical Standard #39, *Unicode Security Mechanisms* — https://www.unicode.org/reports/tr39/ — embasa: algoritmo de esqueleto, confundíveis de escrita única/mista/inteira, níveis de restrição, perfil de identificador, caveats de estabilidade.
- IETF RFC 8265, *PRECIS: Usernames and Passwords* — https://www.rfc-editor.org/rfc/rfc8265 — embasa: perfis de username (caixa mapeada/preservada) e de senha opaca, ordem das regras, migração do perfil anterior (NFKC→NFC).
- IETF RFC 8264, *PRECIS Framework* — https://www.rfc-editor.org/rfc/rfc8264 — embasa: classes de identificador e texto livre, preparação/imposição/comparação, idempotência com três passes, aviso sobre homógrafos, variação de versões.
- W3C, *Character Model for the World Wide Web: String Matching* — https://www.w3.org/TR/charmod-norm/ — embasa: casamento por equivalência canônica, posição "sensível a caixa e sem normalização" para vocabulários novos, invisíveis, produtores e consumidores.

**Blogs**

- Patrick McKenzie, *Falsehoods Programmers Believe About Names* — https://www.kalzumeus.com/2010/06/17/falsehoods-programmers-believe-about-names/ — embasa: não validar nomes por repertório estreito, nomes não são ASCII nem case-fixos, entradas "idênticas" de operadores distintos não são bit a bit iguais.

**Sites/guias de referência**

- Unicode Character Database, `CaseFolding.txt` — https://www.unicode.org/Public/UCD/latest/ucd/CaseFolding.txt — embasa: status C/F/S/T, ß→ss, sigma final, İ, "dobra não preserva normalização".
- Unicode Character Database, `SpecialCasing.txt` — https://www.unicode.org/Public/UCD/latest/ucd/SpecialCasing.txt — embasa: mapeamentos condicionais (sigma final), dependentes de idioma (turco, azeri, lituano), ß→SS, CLDR como mecanismo de customização.
