---
assunto: tempo-dinheiro-e-identificadores
topico: ordenacao-de-texto
resumo: "Como ordenar e comparar texto para pessoas: níveis de comparação, regras por idioma, chaves de ordenação, desempate determinístico e o risco de mudança de versão das regras sobre índices e dados já ordenados."
quando_ler: "ao exibir listas de texto ordenadas para pessoas, ao escolher a regra de ordenação de uma coluna ou índice, ao paginar por campo textual, ou ao planejar atualização de biblioteca ou sistema operacional que contém regras de ordenação"
relacionados: [tempo-dinheiro-e-identificadores/15-unicode-e-codificacao-de-texto, tempo-dinheiro-e-identificadores/16-normalizacao-e-comparacao-de-texto, tempo-dinheiro-e-identificadores/18-formatacao-e-interpretacao-por-locale, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, banco-de-dados/09-indices, apis-e-contratos, escalabilidade-e-performance]
---
# Texto: ordenação por idioma (collation)

## Conceitos

**Ordenar texto não é ordenar números.** Ordem binária compara unidades de código (bytes ou pontos de código) e produz uma ordem total, rápida e estável no tempo, mas sem relação com a expectativa humana. Em ordem por ponto de código, toda maiúscula vem antes de toda minúscula ("Z" antes de "a"), letras acentuadas vão para depois de "z" e as regras de cada idioma são ignoradas. A mesma letra acentuada tem posição diferente conforme o idioma: em alguns, é variante da letra base; em outros, é letra própria depois do fim do alfabeto; em ordens de catálogo telefônico alemão, equivale a duas letras. Nenhum esquema de codificação resolve isso, porque a ordem esperada pertence ao idioma e ao contexto, não ao caractere.

**Collation** é o conjunto de regras que define a ordem e a igualdade de textos para humanos. O padrão dominante é o algoritmo de ordenação Unicode (UCA), com a tabela raiz de pesos (DUCET) e os dados de localidade (CLDR) que a ajustam por idioma. O comportamento é paramétrico: dados de idioma, ordem alternativa e opções por chamada.

**Modelo em níveis.** Cada caractere (ou sequência) mapeia para um elemento de ordenação: uma lista de pesos, um por nível. A comparação examina o nível 1 de toda a string; só se for idêntico examina o nível 2, e assim por diante:

| Nível | Nome | Distingue | Exemplo |
|---|---|---|---|
| 1 | primário | letra base | a ≠ b |
| 2 | secundário | acento (diacríticos) | e ≠ é |
| 3 | terciário | caixa e variantes | a ≠ A |
| 4 | quaternário | pontuação (quando tratada como nível próprio) e diferenças como silabário | – |
| id. | idêntico | desempate final bit a bit | strings canonicamente equivalentes ainda diferentes |

Consequência: "cab" < "Cab" < "cáb" < "dab". Diferença de letra base domina qualquer diferença de acento ou caixa. O padrão exige no mínimo três níveis e o padrão de uso é terciário.

**Força (strength).** É o número de níveis considerados. Força primária ignora acento e caixa; secundária ignora caixa mas distingue acento; terciária (padrão) distingue tudo isso; quaternária e idêntica distinguem mais. A força define a relação de igualdade da comparação, não só a ordem.

**Ordem e igualdade são a mesma decisão.** Dois textos que a regra considera iguais são "iguais" para ordenação, agrupamento, unicidade e busca. Com força secundária, "Maria" e "maria" são iguais; com força primária, "cafe" e "café" também. Isso não é o mesmo que igualdade binária nem que equivalência canônica de normalização (ver [16-normalizacao-e-comparacao-de-texto](./16-normalizacao-e-comparacao-de-texto.md)). Três noções coexistem: idêntico bit a bit, canonicamente equivalente, equivalente sob a regra de ordenação em uma força dada.

**Elementos especiais.**

- **Contração:** sequência tratada como uma unidade (um dígrafo que é uma letra em certo idioma).
- **Expansão:** um caractere vale vários elementos (uma ligadura que ordena como duas letras).
- **Ignoráveis/variáveis:** espaço e pontuação podem ser tratados como "não ignoráveis" (têm peso primário e ordenam antes das letras) ou "deslocados" (ignorados nos níveis 1 a 3, só aparecem no quaternário). O padrão do UCA de referência e o padrão dos dados de localidade divergem em quais símbolos são variáveis; o padrão dos dados de localidade é não ignorar.
- **Secundário invertido:** certos idiomas comparam acentos do fim para o início da palavra (opção explícita, desligada por padrão).
- **Nível de caixa separado e primeiro-maiúscula/minúscula:** permitem "ignorar acento mas distinguir caixa" (força primária mais nível de caixa) e escolher qual caixa vem primeiro.

**Chave de ordenação (sort key).** Transformação da string em uma sequência de bytes tal que a comparação binária das chaves reproduz a comparação linguística. A chave concatena os pesos nível a nível, com separador menor que qualquer peso. Permite indexar e comparar com comparação binária de bytes sem reaplicar as regras. Tem custo: gerar chaves de duas strings é da ordem de 5 a 10 vezes mais lento que compará-las diretamente com a biblioteca, e a chave ocupa cerca de 2 bytes por ponto de código em escritas latinas e cirílicas, cerca de 3 em Thai e cerca de 5 em escritas do leste asiático (em força terciária; estimativa de ordem de grandeza, não limite). Chaves de bancos de dados estão atreladas a uma versão e a uma configuração.

**Estabilidade e determinismo.** São propriedades distintas:

- *Ordenação estável* é propriedade do algoritmo de ordenar (itens iguais mantêm a ordem de entrada); a função de comparação não a garante.
- *Ordenação determinística* devolve sempre o mesmo resultado para a mesma entrada.
- *Comparação determinística* (da função) só considera iguais strings idênticas, normalmente anexando o texto original (ou sua forma normalizada) após a chave. Dobra o tamanho da chave, custa desempenho e pode expor caracteres ignoráveis de forma surpreendente.
- *Comparação/chave estável no tempo* não muda entre versões de software. Regras linguísticas **não** têm essa propriedade.

**Versionamento.** As regras de ordenação mudam: novos caracteres e escritas, correções de dados, regulamentos de idioma. A ordem não é fixa entre versões do padrão; chaves de ordenação não são estáveis entre versões; implementações conformes declaram a versão. Mudança de versão altera a ordem relativa de dados já gravados em estruturas ordenadas.

**Ordem numérica natural.** O algoritmo base não ordena números dentro de texto: "A-10" fica antes de "A-2". Opção de ordenação numérica converte sequências de dígitos decimais em seu valor ("A-2" < "A-10"). Limites: não entende sinal, separador decimal nem zeros à esquerda com semântica própria, não trata dígitos além de decimais, e números muito longos têm custo e limite de tamanho dependentes da implementação.

**Busca versus ordenação.** Busca usa as mesmas regras de equivalência em força escolhida (ordem irrelevante). Busca "assimétrica" (consulta sem acento casa com alvo acentuado, não o contrário) e relevância pertencem a outro tópico (ver `../componentes-comuns-de-produto/`); aqui o ponto é que ordem para exibição e igualdade para busca podem usar configurações diferentes.

**Fora do escopo aqui.** Configuração de collation e índices no banco: [banco-de-dados/09-indices](../banco-de-dados/09-indices.md) e `../banco-de-dados/`. Contrato de ordenação e paginação na API: `../apis-e-contratos/`. Relevância e ranqueamento de busca: `../componentes-comuns-de-produto/`. Tradução e direção de texto: [18-formatacao-e-interpretacao-por-locale](./18-formatacao-e-interpretacao-por-locale.md).

## Regras

1. **DEVE** usar ordenação linguística (collation) para qualquer lista de texto exibida a pessoas. Porque: ordem binária coloca maiúsculas antes de minúsculas e acentuadas depois de "z", e o usuário vê a lista como errada.
2. **DEVE** usar ordem binária (por ponto de código ou por byte) quando só importa uma ordem total, rápida e estável: chaves técnicas, identificadores em texto, prefixos de intervalo, ordem de índice usada apenas por igualdade/prefixo, serialização canônica. Porque: não depende de idioma nem de versão e é reproduzível entre sistemas.
3. **DEVE** escolher a localidade (idioma e variante) de ordenação a partir do leitor da lista, não do autor do dado nem do servidor. Porque: a expectativa de ordem pertence a quem lê.
4. **DEVE** declarar explicitamente a regra de ordenação (idioma, força e opções) em cada ponto onde a ordem importa, em vez de herdar o padrão do ambiente. Porque: o padrão do ambiente varia entre aplicação, armazenamento e cliente.
5. **DEVE** usar a mesma biblioteca, versão de dados e opções para toda ordenação que precisa coincidir (ex.: ordem retornada por consulta e ordem reaplicada no cliente). Porque: implementações diferentes divergem em contrações, símbolos e versões de dados.
6. **DEVE** escolher a força de acordo com o que o domínio considera igual. Porque: a força é também a definição de igualdade; força baixa funde textos distintos.
7. **DEVE** adicionar um desempate determinístico (campo único, como a chave primária) a toda ordenação que alimenta paginação, exportação ou comparação de resultados. Porque: a regra linguística trata textos distintos como iguais e a ordem entre iguais não é definida.
8. **DEVE** tratar a ordenação como estável apenas quando o algoritmo garante; não assumir estabilidade da comparação. Porque: estabilidade é propriedade do algoritmo.
9. **DEVE** tratar qualquer estrutura que persiste ordem linguística (índice, partição por intervalo, chave de ordenação armazenada, constraint de unicidade baseada em collation) como dependente da versão das regras. Porque: com regras novas, a estrutura fica fora de ordem e a busca deixa de achar linhas existentes ou permite duplicatas que deveriam ser bloqueadas.
10. **DEVE** registrar a versão da regra de ordenação usada para cada estrutura persistida e alertar quando a versão disponível divergir da registrada. Porque: o sistema não detecta sozinho a divergência se a plataforma não registra versão.
11. **DEVE** reconstruir estruturas dependentes antes de aceitar a nova versão como registrada. Porque: marcar a versão como atualizada não verifica nem reordena nada.
12. **DEVE** normalizar o texto de entrada antes de armazenar quando a regra de ordenação ou de unicidade assume forma normalizada (ver [16-normalizacao-e-comparacao-de-texto](./16-normalizacao-e-comparacao-de-texto.md)). Porque: formas canonicamente equivalentes devem ordenar igual, mas implementações podem pular a normalização por desempenho.
13. **DEVERIA** instanciar o comparador uma vez e reutilizá-lo para ordenar coleções grandes. Porque: criar o comparador carrega tabelas e custa mais que cada comparação.
14. **DEVERIA** pré-computar chaves de ordenação somente quando o mesmo conjunto for comparado muitas vezes (milhares ou milhões de comparações por string) ou quando a chave servir de índice. Porque: para ordenar uma vez, comparar diretamente é mais barato que gerar chaves.
15. **DEVERIA** armazenar junto à chave a versão e a configuração que a geraram e regenerar a chave quando divergirem. Porque: chaves mudam com versão de dados, formato e configuração, e até com atualização sem mudança de número de versão.
16. **DEVERIA** habilitar ordenação numérica natural apenas em campos cujo texto tem números inteiros como parte significativa (nomes de arquivo, códigos com sequência) e limitar o comprimento aceito. Porque: ordenação numérica muda também a igualdade e tem comportamento específico de implementação para números enormes, zeros à esquerda e sinais.
17. **DEVERIA** oferecer ordem alternativa por idioma quando o idioma tem mais de uma convenção (ex.: ordem de dicionário versus ordem de catálogo telefônico, traços versus pinyin). Porque: a escolha correta depende do uso.
18. **DEVERIA** escolher para listas multilíngues uma estratégia explícita: ordem raiz (neutra) ou ordem do leitor, com agrupamento por escrita quando necessário. Porque: não existe ordem "certa" única para itens de idiomas diferentes (ver Decisões).
19. **EVITAR** ordenar por texto maiúsculo/minúsculo "dobrado" manualmente (converter tudo para maiúscula e comparar binário). Porque: não resolve acentos, contrações nem idiomas e quebra casos como o "ß".
20. **EVITAR** persistir ordem linguística como único mecanismo de unicidade ou de paginação estável. Porque: a regra muda com a versão e funde textos distintos. Use identificador técnico para unicidade e paginação.
21. **EVITAR** comparação com desempate binário embutido (modo determinístico) por padrão. Porque: dobra o tamanho de chave, custa desempenho e não torna a ordenação estável; prefira desempate explícito por campo único onde a ordem estável importa.
22. **EVITAR** usar a ordem linguística para intervalos de partição ou chaves de roteamento. Porque: uma mudança de versão pode mover linhas para a partição errada.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A ordem é exibida a pessoas | Ordem linguística do idioma do leitor, força terciária | Ordem binária |
| A ordem só alimenta igualdade, prefixo ou intervalo técnico | Ordem binária por ponto de código | Ordem linguística com versão registrada |
| Quer ignorar caixa mas manter acento | Força secundária | Força terciária (padrão) |
| Quer ignorar acento e caixa (busca tolerante, filtro) | Força primária | Força secundária; para ignorar acento mas manter caixa, força primária com nível de caixa |
| Quer ignorar espaços e pontuação ("ordem de lista telefônica sem símbolos") | Variáveis deslocadas e força terciária ou menor | Pontuação não ignorada (padrão) |
| Campo mistura letras e números significativos (versões, nomes de arquivo, códigos) | Ordenação numérica natural | Ordem sem opção numérica; ou separar o número em campo próprio |
| Número tem sinal, decimal ou zeros com significado | Campo numérico separado | Ordenação numérica de dígitos só como aproximação |
| A lista cruza idiomas, sem leitor único | Ordem raiz neutra com agrupamento por escrita; ou ordem do idioma do leitor | Ordem binária só se o usuário não vê a ordem |
| Itens de escritas diferentes devem aparecer em ordem escolhida (ex.: escrita local primeiro) | Reordenar escritas/grupos por configuração | Ordem raiz |
| Ordenar um conjunto uma vez | Comparador reutilizado, sem chaves | – |
| Comparar o mesmo conjunto muitas vezes ou indexar | Chaves de ordenação com versão e configuração | Comparador reutilizado |
| Paginação ou exportação por campo textual | Ordem linguística mais desempate por identificador único | Paginar por identificador técnico e ordenar só dentro da página |
| A plataforma vai mudar de versão de regras (sistema, biblioteca, banco) | Inventariar estruturas dependentes, reconstruir, validar, então registrar a versão | Fixar a versão das regras como parte do artefato implantado |
| Comparação com regra do banco e do cliente divergem | Mover a ordenação para um só lado ou compartilhar biblioteca e versão de dados | Documentar divergência e proibir comparação cruzada |
| Quer unicidade sem distinguir caixa/acento | Normalizar para forma canônica de unicidade em coluna própria e impor unicidade nela | Collation que considera textos distintos iguais (custo e restrições de índice) |

> Nota (posição minoritária): parte da prática de bancos recomenda regras linguísticas do banco como padrão de colunas de texto para evitar divergência com a aplicação. A posição dominante nas fontes de plataforma é a oposta para estruturas persistidas: o padrão do ambiente varia e não é estável no tempo, então a regra deve ser explícita, e a ordem binária (estável entre versões) deve ser preferida onde não há leitor humano.

> Nota (posição minoritária): a documentação de plataformas mistas diz que a versão da biblioteca do sistema é só uma aproximação da versão das regras, porque distribuições podem portar mudanças de ordenação sem mudar o número. Regra prática: tratar qualquer atualização de sistema ou biblioteca como suspeita, não apenas as que mudam o número.

## Checklist

**Ao planejar**

- [ ] Para cada campo de texto, decidir: ordem humana (linguística) ou técnica (binária)?
- [ ] Definir quem é o leitor da lista e de onde vem sua localidade.
- [ ] Definir a força de comparação por caso de uso e o que "igual" significa para o domínio.
- [ ] Decidir tratamento de espaço e pontuação (não ignorar ou deslocar) e de números dentro de texto.
- [ ] Decidir estratégia para listas multilíngues (ordem raiz, ordem do leitor, agrupamento por escrita).
- [ ] Definir desempate determinístico para toda ordenação paginada ou exportada.
- [ ] Listar estruturas persistidas que dependem da regra (índices, partições, chaves armazenadas, unicidade) e onde a versão é registrada.
- [ ] Definir onde ocorre a ordenação (banco, aplicação, cliente) e como garantir a mesma regra, biblioteca e versão de dados nos três.
- [ ] Planejar procedimento de atualização de sistema/biblioteca: detectar divergência de versão, reconstruir, validar, registrar.
- [ ] Decidir se há necessidade de chaves pré-computadas (volume, repetição, indexação) e como regenerá-las.

**Ao revisar**

- [ ] Nenhuma lista humana depende de ordem binária e nenhuma ordem técnica depende de regra linguística.
- [ ] A regra de ordenação é explícita em cada ponto, não herdada do padrão do ambiente.
- [ ] Banco, aplicação e cliente ordenam igual para o mesmo conjunto de teste (acentos, maiúsculas, pontuação, números, multilíngue).
- [ ] Toda consulta paginada tem desempate por campo único e a ordem é total.
- [ ] Unicidade e roteamento não dependem de regra linguística.
- [ ] Há teste de regressão com um conjunto fixo de strings e a ordem esperada, executado a cada atualização de dependência.
- [ ] Chaves persistidas carregam versão e configuração.
- [ ] Alerta de divergência de versão de regras está ativo e há procedimento de reconstrução.
- [ ] Comparador é criado uma vez e reutilizado em ordenações grandes.
- [ ] Ordenação numérica natural só em campos que precisam e com limite de tamanho.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Lista de nomes com "Zélia" depois de "Zuleica" ou "ana" depois de "Zé" | Ordem linguística do idioma do leitor |
| Lista misturando maiúsculas antes de todas as minúsculas | Ordem linguística; não usar binário para exibição |
| Ordenação por "converter para maiúscula e comparar" | Comparação linguística ou dobra de caixa adequada |
| "A-10" antes de "A-2" em lista de códigos ou arquivos | Ordenação numérica natural ou campo numérico separado |
| Servidor ordena com uma regra e cliente reordena com outra; itens "pulam" | Uma só regra, biblioteca e versão de dados; ou ordenar só em um lado |
| Paginação por cursor repete ou perde itens entre páginas | Desempate por identificador único e cursor com a chave completa |
| Consulta por igualdade não acha linha que existe, após atualização do sistema | Reconstruir índices dependentes da regra; validar; registrar versão |
| Violação de unicidade ausente, duplicatas aparecem após atualização | Reconstruir índices, auditar duplicatas, mover unicidade para coluna normalizada |
| Linhas na partição errada após atualização de plataforma | Não particionar por texto sob regra linguística; auditar e reparticionar |
| Atualização de biblioteca aceita "só atualizando a versão registrada" sem reconstruir | Reconstruir antes de registrar a nova versão |
| Chaves de ordenação guardadas em disco sem versão | Guardar versão e configuração; regenerar após atualização |
| Chave de ordenação gerada para ordenar uma única vez | Comparador direto reutilizado |
| Comparador criado a cada comparação dentro do laço de ordenação | Criar uma vez e reutilizar |
| Todos os usuários veem a mesma ordem, a do locale do servidor | Localidade do leitor, explícita |
| Ordem de "Ä" é igual para todos os idiomas | Regra por idioma (o mesmo caractere ordena diferente) |
| Força primária usada em campo de unicidade; "Ana" e "ana" e "Aná" colidem | Escolher força pelo que "igual" significa; unicidade em coluna normalizada |
| Teste de ordenação só com letras ASCII | Conjunto com acentos, caixa, pontuação, dígitos, contrações e escritas mistas |
| Mesma função de comparação usada em UI e para chave de partição | Separar ordem humana de ordem técnica |

## Exemplo agnóstico

Cenário: lista de clientes ordenada para o leitor, paginada, com índice no armazenamento e reordenação no cliente.

```
-- Esquema neutro
tabela cliente(
  id            identificador único,
  nome          texto,
  nome_chave    bytes,        -- chave de ordenação linguística de UMA localidade (opcional)
  chave_versao  texto,        -- versão das regras + configuração que geraram nome_chave
)
índice por (nome_chave, id)       -- ordem humana com desempate

-- Chave gravada fixa uma localidade, e chaves de localidades diferentes não são comparáveis.
-- Para atender leitores de outros idiomas (regra 3): uma coluna de chave por localidade suportada,
-- ou ordenação em memória para conjuntos pequenos.
-- Configuração explícita e única, compartilhada por todos os componentes
CONFIG_ORDENACAO = {
  idioma: localidade_da_coluna,  -- fixa: a do tenant ou a raiz; nunca a de quem grava
  força: terciária,
  alternativo: não_ignorar_pontuacao,
  numérico: falso,               -- ligar só em campos de código com números
  caixa_primeiro: desligado,
}

-- Escrita
função gravar_cliente(nome):
  nome_norm = normalizar(nome)                  -- forma normalizada de armazenamento
  versao    = versão_registrada(cliente.nome_chave)    -- a da coluna em uso, não a mais nova carregada
  chave     = gerar_chave(nome_norm, CONFIG_ORDENACAO, versao)
  salvar(nome=nome_norm, nome_chave=chave, chave_versao=versao)

-- Leitura paginada por cursor: ordem total = (nome_chave, id)
função pagina(cursor, tamanho):
  se cursor.chave_versao != versão_registrada(cliente.nome_chave):
     erro "cursor inválido: regras de ordenação mudaram"   -- cursor não atravessa mudança de regra
  SELECT * FROM cliente
   WHERE (nome_chave, id) > (cursor.nome_chave, cursor.id)
   ORDER BY nome_chave, id
   LIMIT tamanho

-- Ordenar uma lista em memória uma vez (sem chaves)
comparador = criar_comparador(CONFIG_ORDENACAO com idioma = leitor.localidade)    -- criar UMA vez
ordenado   = ordenar_estável(itens, (a,b) => comparador(a.nome, b.nome), desempate: a.id < b.id)

-- Mudança de versão das regras (atualização de dependência ou plataforma)
no_boot:
  se a versão registrada da coluna em uso não está carregada neste processo:
     alertar e não ler nem gravar por essa coluna      -- a implantação segue; só esse caminho para
procedimento_de_atualização (coluna nova; nunca regenerar no lugar, porque o índice misturaria versões):
  1. listar estruturas dependentes (índices por nome_chave, partições, unicidades)
  2. implantar com as DUAS versões das regras carregadas (dados de regra são artefato versionado)
  3. criar nome_chave_v2 e seu índice; toda escrita grava as duas chaves
  4. preencher nome_chave_v2 em lotes repetíveis, atualizando só se o nome ainda é o lido
  5. validar com o conjunto-ouro (ver abaixo) e conferir que não resta nome_chave_v2 nula
  6. registrar a versão nova e trocar a leitura; cursores antigos são recusados pela checagem de versão
  7. depois que nenhuma instância usar a antiga, remover coluna, índice e regras antigas
  -- se a chave é calculada pelo armazenamento: criar índice novo com a versão nova e trocar, se ele permitir;
  -- senão, reconstruir antes de voltar a servir. Mecânica: ../banco-de-dados/15-migrations-de-schema.md

-- Conjunto-ouro (teste de regressão executado a cada atualização)
entradas = ["Zuleica", "Zélia", "zé", "ana", "Ana", "Ánã", "a-10", "a-2", "ä", "z"]
esperado = <lista fixa para o idioma e configuração acima>
afirmar ordenar(entradas, CONFIG_ORDENACAO) == esperado
afirmar ordenar_no_armazenamento(entradas) == ordenar_no_cliente(entradas)
```

Ordem técnica (sem leitor humano): usar comparação binária por ponto de código, sem versão, sem chave, e o mesmo desempate por `id` quando necessário.

## Referências

**Livros**

- Unicode Consortium, *The Unicode Standard*, capítulo 5 (Implementation Guidelines), seções 5.16 (Sorting and Searching) e 5.17 (Binary Order) — https://www.unicode.org/versions/Unicode18.0.0/core-spec/chapter-5/ — embasa: por que ordem binária não é linguística, necessidade de comparação em vários níveis, quando a ordem binária é a escolha certa, e a ressalva de que UTF-16 com pares substitutos não preserva ordem de ponto de código.

**Artigos/papers**

- Unicode Consortium, *Unicode Technical Standard #10: Unicode Collation Algorithm* — https://www.unicode.org/reports/tr10/ — embasa: níveis e força, construção da chave de ordenação (separadores de nível, comparação binária), contrações, expansões, variáveis (não ignorável e deslocado), secundário invertido, normalização, versionamento e instabilidade das chaves entre versões, ordenação numérica como não objetivo, apêndice A (estável versus determinístico, comparação determinística e seu custo), seção 9 (tamanho de chave, comparação incremental e risco de intransitividade, chaves de collations diferentes não comparáveis), seção 11 (busca e equivalência por força).
- Unicode Consortium, *Unicode Technical Standard #35: Unicode Locale Data Markup Language (LDML), Part 5: Collation* — https://unicode.org/reports/tr35/tr35-collation.html — embasa: opções de força, alternativo, caixa primeiro, nível de caixa, ordem numérica, normalização, secundário invertido, reordenação de escritas e grupos, tipos de collation por idioma (dicionário, catálogo telefônico, pinyin, traços), cadeia de fallback de tipo, ordem raiz, regras de personalização e atributo de versão.

**Blogs**

- (nenhum blog aberto para este tópico)

**Sites/guias de referência**

- ICU Documentation, *Collation* (visão geral) — https://unicode-org.github.io/icu/userguide/collation/ — embasa: variação de expectativa de ordenação por idioma (exemplos de letras próprias, dígrafos, ordem de catálogo), comparação direta versus chaves e quando usar chaves, ordens que mudam por regulamento e novos caracteres.
- ICU Documentation, *Collation Customization* — https://unicode-org.github.io/icu/userguide/collation/customization/ — embasa: força padrão terciária, "ignorar acento mantendo caixa" com nível de caixa, alternativo deslocado, variável máxima, ordem numérica desligada por padrão, reordenação de escritas, custos de desempenho de personalizações.
- ICU Documentation, *Collation Architecture* — https://unicode-org.github.io/icu/userguide/collation/architecture.html — embasa: custo de gerar chaves (5 a 10 vezes mais lento que comparar), tamanho típico de chave por escrita, chaves instáveis entre versões e dados, recomendação de armazenar versão com a chave e regenerar após atualização.
- PostgreSQL Documentation, *Collation Support* — https://www.postgresql.org/docs/current/collation.html — embasa: coleções determinísticas e não determinísticas e seus custos, ordem por ponto de código e por byte como estáveis, diferença entre provedores de regras, comportamento dependente da versão da biblioteca.
- PostgreSQL Documentation, *ALTER COLLATION* — https://www.postgresql.org/docs/current/sql-altercollation.html — embasa: aviso de divergência de versão, reconstruir objetos antes de atualizar a versão registrada, "atualizar a versão" não verifica nada, versão de biblioteca do sistema como aproximação.
- PostgreSQL Wiki, *Locale data changes* — https://wiki.postgresql.org/wiki/Locale_data_changes — embasa: consequências reais de mudança de dados de ordenação do sistema (busca que perde linhas, duplicatas em unicidade, partições erradas), estruturas afetadas e não afetadas, impossibilidade de detecção automática, remédio por reconstrução e validação de partições.
- MDN Web Docs, *Intl.Collator* — https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Collator — embasa: o mesmo conjunto ordena diferente por idioma, opções de caixa primeiro e sensibilidade, e que o valor de retorno exato do comparador não é especificado.
- ECMA International, *ECMA-402 ECMAScript Internationalization API Specification* — https://tc39.es/ecma402/#collator-objects — embasa: locais suportados e dados de collation dependem da implementação e mudam com o tempo (seção 4.4); o texto das opções do comparador não foi lido na página aberta (a leitura foi truncada), logo só esse ponto é citado.
