---
assunto: arquitetura-de-clientes
topico: internacionalizacao-de-texto
resumo: "Como preparar a interface para vários idiomas no que toca ao texto: mensagens externalizadas com chaves estáveis, plural e gênero por regra linguística, sem concatenação, texto bidirecional, espelhamento RTL, expansão de texto, idioma de reserva e verificação por pseudolocalização."
quando_ler: "ao introduzir ou revisar qualquer texto visível ao usuário, ao decidir como o cliente carrega e troca de idioma, ao projetar leiaute que deve suportar escrita da direita para a esquerda ou ao montar o fluxo com tradutores"
relacionados: [arquitetura-de-clientes/03-sistemas-de-design-e-bibliotecas-de-componentes, arquitetura-de-clientes/09-formularios-e-entrada-de-dados, arquitetura-de-clientes/16-build-empacotamento-e-compatibilidade-de-plataformas, arquitetura-de-clientes/17-performance-web, arquitetura-de-clientes/19-acessibilidade, arquitetura-de-clientes/24-observabilidade-no-cliente, tempo-dinheiro-e-identificadores, testes-e-qualidade]
---
# Internacionalização de texto: plural, gênero e direção

## Conceitos

**Internacionalização (i18n)** é a engenharia que torna o produto capaz de operar em vários idiomas sem alterar código. **Localização (l10n)** é a produção do conteúdo de um idioma específico. O cliente faz a primeira; tradutores e o processo fazem a segunda. O defeito típico nasce quando o código assume as regras do idioma de origem: ordem das palavras, duas formas de plural, uma só direção de leitura, tamanho de texto.

Modelo mental em cinco camadas:

1. **Mensagem externalizada.** Nenhum texto visível vive no código. O código referencia uma **chave estável** e fornece **argumentos**; o catálogo do idioma devolve a frase completa.
2. **Mensagem como unidade.** A frase inteira, com marcadores de posição, é a unidade de tradução. A ordem das partes, a concordância e a pontuação pertencem ao tradutor, não ao código.
3. **Regras linguísticas por categoria.** Plural e gênero não são `if` no código: a mensagem contém variantes e o motor escolhe a variante pelas regras do idioma. Os idiomas definem categorias de plural (zero, um, dois, poucos, muitos, outro). Essas categorias não são gramática escolar: são o conjunto de formas que a frase precisa quando o número muda. A categoria "outro" é obrigatória e é o plural geral; idiomas sem flexão usam só ela. A categoria "um" não significa apenas o número 1: em alguns idiomas inclui números terminados em 1 (exceto 11), e em francês inclui o 0. Em russo há formas distintas para 1, 2 a 4 e 5 em diante, e uma para frações; em galês há seis categorias.
4. **Direção.** O texto é armazenado em ordem lógica; a ordem visual é calculada pelo algoritmo bidirecional. Cada caractere tem uma classe (forte esquerda-direita, forte direita-esquerda, número, neutro). Neutros (espaço, pontuação) assumem a direção do entorno. A **direção base** do parágrafo vem do primeiro caractere forte, a menos que o protocolo de nível superior (marcação, API de interface) a defina. **Isolamento** de trecho impede que o conteúdo interno afete a ordem do externo e vice-versa; é o mecanismo correto para texto inserido dinamicamente. Sobreposições forçadas de direção são desencorajadas por risco de segurança.
5. **Leiaute flexível.** A interface usa propriedades **relativas ao fluxo** (início/fim em vez de esquerda/direita) e dimensões que absorvem expansão do texto. A direção de escrita define o que é "início" e "fim"; o espelhamento vem desse mapeamento, não de código por idioma.

Idioma declarado importa além da tradução: o marcador de idioma (etiqueta BCP 47, ex.: `pt-BR`, `zh-Hans`) permite escolher fonte, hifenização e pronúncia por trecho. Direção **não** é deduzida do idioma: é atributo separado.

Expansão: textos traduzidos a partir do inglês crescem, e quanto menor a string, maior o crescimento. Referência da indústria: até 10 caracteres, o texto fica com 2 a 3 vezes o tamanho original (+100% a +200%); 11 a 20, +80% a +100%; 21 a 30, +60% a +80%; 31 a 50, +40% a +60%; 51 a 70, +51% a +70%; acima de 70, +30%. Palavras compostas (alemão, finlandês, holandês) viram uma "palavra" longa sem ponto de quebra. Chinês e coreano têm menos caracteres, mas cada um ocupa largura de dois latinos e pede mais altura de linha.

**Pseudolocalização** transforma o texto de origem automaticamente (acentos, alongamento de cerca de 40%, preenchimento com outros alfabetos, delimitadores nas pontas, identificador da chave) para revelar problemas sem traduzir de verdade. Texto que aparece sem transformação é texto não externalizado.

Fora do escopo: formatação de datas, números e moedas por localidade e fusos horários, e Unicode (normalização, comparação, ordenação). Ver [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/). Este tópico só exige que esses formatadores sejam chamados com a localidade ativa e que seu resultado entre na mensagem como argumento já formatado.

## Regras

1. **DEVE** externalizar todo texto visível ao usuário (rótulos, erros, ajuda, texto alternativo, títulos de janela, notificações) em catálogos por idioma, referenciados por chave. Porque: texto no código não é traduzível nem verificável.
2. **DEVE** tratar a mensagem completa como unidade de tradução, com argumentos nomeados ou posicionais, e **NUNCA** montar frase por concatenação de fragmentos ou de valores já traduzidos. Porque: outros idiomas reordenam, flexionam e concordam; fragmentos impedem isso.
3. **DEVE** expressar plural por variantes de categoria dentro da mensagem, sempre com a variante "outro", e deixar o tradutor acrescentar as categorias do idioma de destino. Porque: o número de formas varia de uma (sem flexão) a seis, e "um" não equivale a "1".
4. **DEVE** passar o número como valor ao motor de plural, não decidir a forma no código (`n == 1 ? ... : ...`). Porque: a regra pertence ao idioma e não ao autor do código.
5. **DEVE** usar seleção por palavra-chave (gênero, tipo de entidade, papel) como estrutura externa e plural aninhado por dentro, com cada sub-mensagem sendo uma frase completa, e sempre com a variante padrão. Porque: gênero e número concordam com o resto da frase, que só o tradutor sabe reescrever.
6. **DEVE** usar chaves estáveis e semânticas (por domínio e finalidade, não pelo texto em inglês), que não mudam quando o texto de origem muda. Porque: reescrever o texto de origem não deve invalidar traduções existentes de forma silenciosa; mudança de sentido exige nova chave.
7. **DEVE** fornecer contexto ao tradutor por mensagem: onde aparece, o que cada argumento representa, limite de espaço, exemplo de valores. Porque: palavra isolada ("Ordem", "Salvar") é ambígua sem contexto.
8. **DEVE** definir um idioma de reserva (completo e sempre carregável) e uma cadeia de reserva por localidade (`pt-BR` → `pt` → reserva). Porque: tradução ausente não pode produzir tela vazia ou chave visível.
9. **DEVE** verificar no build que toda chave usada no código existe no catálogo do idioma de origem, que argumentos e variantes obrigatórias coincidem entre idiomas e que a sintaxe das mensagens é válida. Porque: mensagem inválida só falharia em produção, no idioma que ninguém testou.
10. **DEVE** declarar o idioma do documento ou da tela e o de trechos em outro idioma, e declarar a direção separadamente. Porque: fonte, hifenização e leitores de tela dependem do idioma; direção não decorre dele.
11. **DEVE** isolar texto inserido dinamicamente (nomes, títulos de usuário, endereços) usando marcação de isolamento com direção automática, e só recorrer a marcas de controle invisíveis onde não há marcação (atributos, títulos de janela). Porque: a direção do dado é desconhecida em tempo de projeto e vizinhos neutros ou numéricos embaralham a ordem.
12. **DEVE** escrever leiaute com propriedades lógicas (início/fim, bloco/linha) e alinhamento "início/fim" em vez de esquerda/direita. Porque: o mesmo código serve a LTR e RTL.
13. **DEVE** espelhar em RTL tudo que carrega sentido de direção ou de ordem de leitura (setas de navegação, migalhas, ordem de abas e cards, barras de progresso, ícones de avançar e voltar, posição de ações) e **NÃO** espelhar o que não tem direção ou representa algo físico ou temporal absoluto (controles de reprodução de mídia, relógios, logotipos, imagens, ícones simétricos, objetos com lateralidade real, notação musical e matemática com sentido fixo). Porque: espelhar demais inverte significado; de menos quebra o fluxo.
14. **DEVE** manter números, e-mails, URLs, códigos e telefones em ordem esquerda-direita dentro do texto RTL, isolados do entorno. Porque: sua ordem interna não muda com a direção base.
15. **DEVE** projetar o leiaute para expansão: contêineres que crescem em altura, quebra de linha permitida, largura mínima em vez de largura fixa, e margem de teste de pelo menos 40% sobre o texto de origem (muito mais para rótulos curtos). Porque: truncamento e sobreposição são o defeito mais comum de localização.
16. **DEVERIA** carregar catálogos sob demanda por idioma (e por módulo ou rota quando o catálogo for grande), mantendo só o idioma ativo e o de reserva na memória. Porque: catálogos de todos os idiomas inflam o carregamento inicial.
17. **DEVERIA** resolver o idioma na ordem: escolha explícita do usuário persistida, preferência do perfil, preferência do ambiente (idiomas aceitos pelo navegador ou sistema, em ordem), padrão do produto; e permitir troca em tempo de execução sem perder estado da tela. Porque: a escolha explícita deve vencer qualquer inferência, e recarga perde trabalho do usuário.
18. **DEVERIA** rodar pseudolocalização (expansão, acentos, delimitadores, variante espelhada) em desenvolvimento e na integração contínua, com um idioma pseudo cujo identificador esteja no intervalo reservado a uso privado. Porque: revela texto não externalizado, concatenação, truncamento e RTL antes de haver tradução real.
19. **DEVERIA** formatar valores (número, data, moeda, lista) antes de entregá-los à mensagem, com a localidade ativa. Porque: o controle fica no formatador e a mensagem só os posiciona.
20. **DEVERIA** usar apóstrofo tipográfico no texto legível e reservar o apóstrofo simples às regras de escape da sintaxe de mensagem. Porque: o apóstrofo simples pode abrir trecho literal e engolir marcadores.
21. **EVITAR** abreviar texto para caber no espaço. Porque: outros idiomas podem não ter abreviação equivalente; se abreviar, entregue a lista de expansões ao tradutor.
22. **EVITAR** texto dentro de imagens, ícones com letras e sons com fala fixa. Porque: não entram no fluxo de tradução nem espelham.
23. **EVITAR** inferir idioma por país, IP ou moeda. Porque: país não determina idioma e a inferência frustra quem escolheu outro.
24. **EVITAR** espaçamento entre letras e quebra de palavra forçada em escritas cursivas (árabe). Porque: rompe a ligação entre letras e a legibilidade.
25. **EVITAR** reutilizar uma mensagem em contextos distintos só porque o texto em inglês coincide. Porque: a tradução pode divergir por contexto (verbo e substantivo, gênero).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A frase muda com o número | Mensagem com variantes de plural e variante "outro" | Mensagem simples sem plural; não crie variante inútil |
| A frase muda com gênero, tipo ou papel | Seleção por palavra-chave com variante padrão, mais externa; plural por dentro | Não adivinhe gênero: use fraseado neutro ou o padrão |
| Há "0 itens" que merece frase própria | Variante de valor exato 0 na mensagem de plural | Deixe o 0 cair na regra do idioma |
| Há contagem com ordinal ("1º, 2º") | Variante ordinal por categoria | Reescreva a frase sem ordinal |
| Há vários números ou entidades variáveis na mesma frase | Seleções aninhadas, no máximo um plural por mensagem; se explodir combinatorialmente, divida em frases completas independentes | Não monte a frase em partes no código |
| Parte da mensagem precisa de ênfase, link ou ícone | Marcadores de elemento dentro da mensagem (tags ou placeholders nomeados) tratados pelo renderizador | Nunca quebrar a frase em três chaves |
| Dado de usuário entra no meio do texto | Isolar com direção automática | Marcas de controle invisíveis só se não houver marcação |
| Conteúdo tem direção conhecida por idioma | Direção definida no nível da tela ou documento | Direção automática no trecho, só se desconhecida |
| Ícone indica avanço, voltar, lista ou progresso | Espelhar em RTL | Não espelhar se for mídia, relógio, logotipo, símbolo simétrico |
| Valor numérico em tela RTL | Manter dígitos conforme a convenção regional do idioma e consistência dentro da tela | Se a região usa mais de um sistema de dígitos, deixar a localidade decidir |
| Texto de origem muda só de redação | Manter a chave, atualizar o catálogo de origem e marcar traduções como revisáveis | Mudou o sentido: nova chave |
| Tradução faltante em tempo de execução | Cadeia de reserva até o idioma de origem e registrar o evento | Nunca mostrar chave crua ao usuário |
| Muitos idiomas ou catálogos grandes | Carga sob demanda por idioma e por módulo | Poucos idiomas e catálogo pequeno: empacotar junto |
| Aplicação renderizada no servidor | Resolver idioma no servidor, enviar o mesmo idioma ao cliente e carregar o catálogo antes da hidratação | Cliente puro: carregar catálogo antes da primeira tela de texto |
| Texto com espaço fixo (botão, coluna, rótulo curto) | Largura mínima, quebra de linha e teste com expansão alta | Ícone com rótulo acessível em vez de texto cortado |
| Idioma novo entra na grade | Verificar plural, gênero, direção, fonte e expansão antes de traduzir | Não assuma "é parecido com o vizinho" |

> Nota (posição minoritária): parte dos guias recomenda marcas de controle de direção invisíveis para resolver vizinhança bidirecional em texto puro; a posição dominante em documentos estruturados (W3C) é preferir marcação com direção, que é visível e manutenível, e reservar as marcas invisíveis a contextos sem marcação.

> Nota (posição minoritária): alguns autores espelham até o botão de enviar em aplicativos de mensagem e outros não; as diretrizes de design tratam esse caso como julgamento por contexto, e controles de mídia ficam sem espelho como regra geral.

> Nota (divergência de números): tabelas de expansão por idioma divergem entre fontes (o intervalo de +10% a +35% para alemão convive com +30% a +40% para alemão e finlandês). Adote 40% como piso de teste, mais para strings curtas.

## Checklist

**Ao planejar**

- [ ] Lista de idiomas e localidades de lançamento, com direção, escrita e regras de plural identificadas.
- [ ] Idioma de origem e cadeia de reserva definidos.
- [ ] Convenção de chaves (domínio e finalidade) e de contexto para tradutores definidas.
- [ ] Sintaxe de mensagem escolhida, com plural, seleção e aninhamento.
- [ ] Decisão de carga: empacotado, por idioma ou por módulo.
- [ ] Fluxo com tradutores (extração, envio, retorno, revisão, publicação) e responsável por cada passo.
- [ ] Verificações automáticas no build (chave ausente, argumentos divergentes, sintaxe) e pseudolocalização na integração contínua.
- [ ] Política de espelhamento: lista de ícones e componentes que espelham e dos que não espelham.
- [ ] Idioma do usuário: onde é persistido, quem tem precedência, como trocar sem recarregar.
- [ ] Fonte com cobertura para as escritas suportadas.

**Ao revisar**

- [ ] Nenhum texto visível fora dos catálogos (rótulos, erros, alternativos, títulos de janela).
- [ ] Nenhuma frase montada por concatenação ou por operador ternário sobre número.
- [ ] Todo plural tem variante "outro"; seleção tem variante padrão.
- [ ] Argumentos têm nome significativo e contexto documentado.
- [ ] Leiaute usa propriedades relativas ao fluxo, nenhum valor físico esquerda/direita sem justificativa.
- [ ] Imagens e ícones direcionais tratados conforme a política de espelhamento.
- [ ] Texto de usuário isolado em cada ponto de inserção.
- [ ] Idioma e direção declarados na tela e nos trechos em outro idioma.
- [ ] Teste com pseudolocalização expandida e com a variante espelhada sem truncamento, sobreposição ou rolagem horizontal.
- [ ] Idioma de reserva funciona com catálogo de destino vazio.
- [ ] Teste com pelo menos um idioma com mais de duas categorias de plural e um RTL.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| `"Você tem " + n + " mensagens"` ou `n == 1 ? "item" : "itens"` | Mensagem única com variantes de plural e o número como argumento |
| Fragmentos em chaves separadas (`"deleted_prefix"`, `"deleted_suffix"`) | Uma chave com a frase completa e marcadores |
| Chave igual ao texto em inglês; mudar a redação quebra traduções | Chave semântica estável |
| Tela mostra a chave crua ou fica em branco em um idioma | Cadeia de reserva e verificação de chaves no build |
| Mesmo texto de origem reaproveitado em dois contextos | Chaves distintas com contexto |
| Só duas variantes (um e outro) no catálogo de um idioma com mais categorias | Revisão por idioma: acrescentar categorias exigidas |
| Texto de botão truncado ou sobreposto em alemão, finlandês ou russo | Leiaute flexível, largura mínima, pseudolocalização expandida |
| Margem esquerda fixa que não muda em RTL | Propriedade lógica de início |
| Setas, abas e progresso na ordem errada em RTL | Espelhar o que tem direção; testar variante espelhada |
| Controles de mídia espelhados em RTL | Não espelhar |
| Nome de usuário em outro alfabeto embaralha a frase ao redor | Isolar o dado com direção automática |
| Número de telefone ou URL escrito de trás para frente em RTL | Isolar com direção esquerda-direita |
| Texto com maiúsculas, abreviações ou espaçamento entre letras em árabe | Remover efeitos de caixa e espaçamento nas escritas cursivas |
| Catálogos de todos os idiomas no pacote inicial | Carga sob demanda por idioma |
| Troca de idioma exige recarregar e perde formulário | Troca em execução com estado preservado |
| Idioma escolhido pelo país do IP | Preferência explícita, perfil e ambiente, nessa ordem |
| Apóstrofo simples no texto quebra a mensagem | Apóstrofo tipográfico ou escape correto |
| Tradutor recebe só uma palavra sem contexto | Contexto por mensagem, imagens da tela e limites de espaço |
| Tradução publicada sem checagem de sintaxe | Validação de mensagens e de argumentos no pipeline |

## Exemplo agnóstico

Catálogo de origem (pseudoformato de mensagem, idioma de reserva):

```
# chave: carrinho.resumo   | contexto: título do carrinho; {contagem}=inteiro >= 0; {dono}=nome do usuário (texto livre)
carrinho.resumo =
  selecionar {papel_dono}:
    proprio -> plural {contagem}:
                 =0   -> "Seu carrinho está vazio"
                 um   -> "Seu carrinho tem # item"
                 outro-> "Seu carrinho tem # itens"
    outro   -> plural {contagem}:
                 =0   -> "O carrinho de {dono} está vazio"
                 um   -> "O carrinho de {dono} tem # item"
                 outro-> "O carrinho de {dono} tem # itens"
```

Catálogo de um idioma com mais categorias (o tradutor acrescenta as formas que a regra do idioma exige; o código não muda):

```
carrinho.resumo (idioma com formas um / poucos / muitos / outro):
  proprio -> plural {contagem}:
       um     -> "... # <forma 1> ..."
       poucos -> "... # <forma 2 a 4> ..."
       muitos -> "... # <forma 5 em diante> ..."
       outro  -> "... # <forma fracionária> ..."
```

Uso no código (nenhuma lógica linguística):

```
texto = mensagem("carrinho.resumo", { contagem: carrinho.itens.tamanho,
                                      papel_dono: ehProprio ? "proprio" : "outro",
                                      dono: isolar(nomeDoUsuario) })
renderizar(texto)
```

Resolução de idioma e reserva:

```
funcao resolverIdioma(ctx):
  candidatos = [ctx.escolhaPersistida, ctx.perfil.idioma] + ctx.idiomasDoAmbiente + [PADRAO]
  para c em candidatos:
    se suportado(c): retorna c
    se suportado(base(c)): retorna base(c)       // pt-BR -> pt
  retorna PADRAO

funcao mensagem(chave, args):
  para loc em cadeia(idiomaAtivo):               // [pt-BR, pt, RESERVA], sem repetição
    se catalogo(loc).tem(chave):
      se loc == RESERVA e base(loc) != base(idiomaAtivo):
        registrar("traducao_ausente", chave, idiomaAtivo)   // pt-BR achar em pt é herança normal, não falta
      retorna formatar(catalogo(loc)[chave], args, loc)
  registrar("chave_inexistente", chave, idiomaAtivo)        // erro de código ou de publicação
  retorna TEXTO_NEUTRO[idiomaAtivo] ou ""                   // nunca a chave crua nem exceção
```

Verificação no build:

```
para cada idioma L:
  para cada chave K em catalogo(origem):
    erro se K ausente em L (aviso, se houver reserva)
    erro se args(L[K]) != args(origem[K])
    erro se plural em L[K] sem variante "outro"
    erro se sintaxe invalida
para cada uso de chave no código: erro se K ausente em catalogo(origem)
```

Pseudolocalização do texto de origem (idioma pseudo, identificador em faixa reservada a uso privado):

```
"Seu carrinho tem # itens"  ->  "[Šéú çàŕŕíñhô têm # ítêñš ЖжЗ ΩΨΦ ·a91f]"
  [ ]   delimitadores: se faltar o "]" a tela trunca
  acentos e outros alfabetos: revelam fonte e recorte
  alongamento ~40%: revela leiaute rígido
  ·a91f: identifica a chave de origem
Variante espelhada: mesma saída com direção RTL, para testar leiaute e ícones
```

## Referências

**Livros**

- Unicode Consortium, *The Unicode Standard*, cap. 9 (Middle East-I: scripts de escrita RTL, bidi, espelhamento de glifos, dígitos em contexto RTL) — http://www.unicode.org/versions/Unicode18.0.0/core-spec/chapter-9/ — embasa: classes e ordem bidi, espelhamento de pareados, dígitos RTL, advertência de segurança em identificadores bidirecionais.

**Artigos/papers**

- Unicode Consortium, *Unicode Standard Annex #9: Unicode Bidirectional Algorithm* — https://unicode.org/reports/tr9/ — embasa: classes de caractere, nível de embedding, direção base, isolamento versus sobreposição, texto dinâmico.
- Unicode CLDR, *Language Plural Rules* (especificação) — https://cldr.unicode.org/index/cldr-spec/plural-rules — embasa: categorias de plural, obrigatoriedade de "outro", alcance de "um", paralelismo de mensagens.
- W3C Internationalization, *Inline markup and bidirectional text in HTML* — https://www.w3.org/International/articles/inline-bidi-markup/ — embasa: isolamento de texto dinâmico, direção automática, marcação em vez de caracteres de controle.
- W3C Internationalization, *Declaring language in HTML* — https://www.w3.org/International/questions/qa-html-language-declarations — embasa: declaração de idioma por documento e por trecho, BCP 47, direção separada do idioma.
- W3C Internationalization, *Text size in translation* — https://www.w3.org/International/articles/article-text-size — embasa: tabela de expansão por comprimento, compostos, largura CJK, abreviações.

**Blogs**

- Ahmad Shadeed, *RTL Styling 101* (rtlstyling.com) — https://rtlstyling.com/posts/rtl-styling — embasa: lista do que espelhar ou não, propriedades lógicas, armadilhas de escritas cursivas (espaçamento entre letras, quebra de palavra, altura de linha).

**Sites/guias de referência**

- ICU User Guide, *Formatting Messages* — https://unicode-org.github.io/icu/userguide/format_parse/messages/ — embasa: formato de mensagem com plural, seleção, aninhamento, escape por apóstrofo, advertência contra concatenação, formatar valores antes.
- MDN Web Docs, *CSS logical properties and values* — https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values — embasa: dimensões inline e block, início e fim, modo de escrita e direção.
- Microsoft Learn, *Pseudolocalization* — https://learn.microsoft.com/globalization/methodology/pseudolocalization — embasa: técnicas de pseudotradução, expansão de 40%, delimitadores, idioma pseudo em faixa de uso privado, variante espelhada.
