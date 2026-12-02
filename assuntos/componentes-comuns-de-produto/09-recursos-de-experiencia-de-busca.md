---
assunto: componentes-comuns-de-produto
topico: recursos-de-experiencia-de-busca
resumo: "Técnicas que compõem a experiência de busca: autocompletar, tolerância a erros, sinônimos, facetas, destaque, paginação profunda, filtro por permissão, filtro por tenant e registro de consultas."
quando_ler: "ao adicionar sugestões, facetas, correção de digitação, paginação profunda ou restrição de resultados por permissão sobre um índice de busca existente"
relacionados: [componentes-comuns-de-produto/06-fundamentos-de-busca-textual, componentes-comuns-de-produto/07-relevancia-e-avaliacao-de-busca, componentes-comuns-de-produto/08-sincronizacao-e-reindexacao-do-indice, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha]
---
# Recursos de busca: autocompletar, facetas, tolerância a erros e permissões

Este tópico assume o índice invertido e a análise de texto de [06-fundamentos-de-busca-textual](./06-fundamentos-de-busca-textual.md), a relevância de [07-relevancia-e-avaliacao-de-busca](./07-relevancia-e-avaliacao-de-busca.md) e a sincronização de [08-sincronizacao-e-reindexacao-do-indice](./08-sincronizacao-e-reindexacao-do-indice.md). Cobre o que se acrescenta ao índice básico para a busca ser usável e segura.

## Conceitos

**Autocompletar (typeahead).** Sugere, a cada tecla, continuações do que o usuário digitou. Existem dois tipos distintos. (a) Sugestão de *consultas*: completa a frase de busca a partir de uma lista curada de termos, títulos ou consultas populares. (b) Sugestão de *documentos*: antecipa resultados reais por correspondência de prefixo nos campos pesquisáveis. O requisito dominante é latência (a resposta precisa chegar antes da próxima tecla), por isso as estruturas são específicas e não reutilizam o caminho de busca completa.

**Estruturas de prefixo.** Quatro famílias:

1. *Autômato de prefixo em memória* (transdutor de estados finitos ou trie comprimida): mapeia entrada para peso, resolve prefixo percorrendo estados, custo proporcional ao tamanho do prefixo, mas reside inteiro em memória e custa para construir.
2. *N-gramas de borda no índice invertido*: cada termo é indexado também por seus prefixos (de 1 a N caracteres). Consulta de prefixo vira consulta de termo exato. Aumenta o índice, usa o mesmo mecanismo de filtros e permissões da busca normal.
3. *Faixa lexicográfica no dicionário ordenado de termos*: prefixo vira intervalo de termos; barato em índice, caro quando o prefixo é curto e expande a milhares de termos.
4. *Shingles* (janelas de 2 e 3 palavras) com n-gramas de borda sobre o último: permitem completar frases e prefixo de palavra no meio da consulta.

**Tolerância a erros de digitação.** Dois mecanismos diferentes, frequentemente confundidos:

- *Consulta difusa* (fuzzy): expande cada termo da consulta para termos do dicionário a uma distância de edição máxima (inserção, remoção, substituição e, na variante de Damerau, transposição de letras adjacentes). Acontece dentro da consulta, sem interação do usuário.
- *Correção ortográfica e "você quis dizer"*: gera uma consulta alternativa, apresentada ou aplicada, usando dicionário, k-gramas e modelos de linguagem (frequência de palavras e de pares de palavras) ou, melhor, o registro de consultas anteriores.

**Distância de edição e candidatos.** Calcular a distância contra todo o dicionário é inviável. Duas técnicas reduzem candidatos: (1) *índice de k-gramas* (cada termo indexado por seus pedaços de k letras; candidatos são termos que compartilham muitos k-gramas com a consulta, filtrados por sobreposição como o coeficiente de Jaccard, e só então por distância de edição); (2) *autômato de Levenshtein* intersectado com a estrutura ordenada do dicionário, que visita apenas termos dentro da distância. O custo cresce com a distância e com o número de termos únicos do campo.

**Sinônimos.** Mapeamento entre termos equivalentes ou hierárquicos ("celular" = "telefone móvel"). Aplicado na análise de texto na indexação (índice maior, mudança exige reindexar) ou na consulta (índice estável, consulta mais cara, lista atualizável sem reindexar).

**Facetas.** Atributos categóricos de cada documento (marca, tipo, faixa de preço, data) usados para refinar resultados. Cada faceta é uma dimensão independente ("ortogonal"), plana ou hierárquica, de valor único ou múltiplo. O sistema devolve, junto com os resultados, os valores de cada faceta e a *contagem* de documentos que cada valor produziria ("prévia da consulta"), o que evita clicar para encontrar zero resultados. Tecnicamente é uma agregação por valor sobre o conjunto de documentos que casou a consulta.

**Filtros e ordenação.** Filtro restringe o conjunto sem influenciar a pontuação (relevância calculada como se o filtro não existisse; só decide quem entra e quem é contado). Ordenação por campo estruturado (data, preço) lê colunas armazenadas por documento, não o índice invertido.

**Destaque de trechos (highlight).** Mostra o fragmento do texto que casou, com os termos marcados. Exige posições e deslocamentos dos termos: guardados no índice (menor custo de leitura, índice maior), em vetores de termos por documento (rápido para campos grandes) ou recalculados reanalisando o texto (sem custo de índice, caro por documento e por campo).

**Paginação profunda.** Paginar por deslocamento (pule N, traga M) obriga cada fragmento (shard) do índice a calcular e enviar N+M candidatos para o coordenador, que os mescla e descarta N. Custo e memória crescem com a profundidade; motores impõem um teto. Alternativa: *cursor por valores de ordenação* (a próxima página começa depois dos valores de ordenação do último item, com um desempate único) sobre uma visão estável do índice (instantâneo ou "ponto no tempo").

**Busca restrita por permissão.** O usuário só pode receber, contar ou ter sugerido o que pode ver. Há duas estratégias:

- *Pré-filtragem por permissão armazenada no índice* (ligação antecipada): cada documento carrega a lista de principais autorizados (usuários, grupos, papéis, rótulos); a consulta recebe os principais do solicitante como filtro obrigatório. Rápida e correta na contagem de facetas; sujeita a defasagem (revogação só vale após reindexar a permissão).
- *Pós-filtragem consultando a fonte de verdade das permissões* (ligação tardia): a busca devolve candidatos e cada um é checado contra o serviço de autorização. Sempre atual, mas quebra paginação, totais e facetas (itens removidos depois da contagem) e custa uma verificação por candidato.
Modelos de autorização em si (RBAC, relacionamentos, ACL) ficam em [identidade-e-acesso](../identidade-e-acesso/).

**Busca por tenant.** Restringir ao inquilino é o caso mais simples de filtro obrigatório. Como isolar dados entre tenants (índice por tenant, filtro por coluna, roteamento) é decidido em [multi-tenancy](../multi-tenancy/); aqui só importa que o filtro é injetado pelo servidor, nunca vem do cliente.

**Registro de consultas.** Registro estruturado de cada busca (texto, filtros, quantidade de resultados, cliques, posição do clique, reformulação em seguida) é a matéria-prima para sugestões populares, correção ortográfica baseada em comportamento, sinônimos, detecção de buscas sem resultado e avaliação de relevância ([07-relevancia-e-avaliacao-de-busca](./07-relevancia-e-avaliacao-de-busca.md)). É dado pessoal em potencial: consultas contêm nomes, documentos e segredos digitados por engano.

## Regras

1. **DEVE** servir autocompletar por estrutura própria de prefixo (autômato em memória ou n-gramas de borda), nunca por busca completa com curinga à esquerda. Porque: o orçamento de latência por tecla é de dezenas de milissegundos e expansão de prefixo curto varre milhares de termos.
2. **DEVE** exigir comprimento mínimo de entrada (2 a 3 caracteres) antes de sugerir e limitar o número de sugestões (cerca de 10 no desktop e de 4 a 8 no celular). Porque: prefixos de 1 caractere têm resultado inútil e custo máximo; listas longas causam paralisia de escolha.
3. **DEVE** aplicar às sugestões o mesmo filtro de permissão e de tenant da busca. Porque: sugestão é uma busca e vaza títulos e termos existentes de documentos que o usuário não pode ver.
4. **DEVERIA** filtrar a lista de sugestões de consultas para as que retornam resultado, e remover duplicatas e consultas ofensivas ou sensíveis. Porque: sugerir consulta que leva a "nenhum resultado" ou expõe consulta alheia degrada confiança e privacidade.
5. **DEVE** limitar a distância de edição a 1 ou 2 e escalá-la pelo tamanho do termo (0 para até 2 letras, 1 para 3 a 5, 2 acima). Porque: distâncias maiores crescem em custo e produzem ruído (muitos termos válidos distintos).
6. **DEVE** exigir prefixo exato de ao menos 1 caractere em consulta difusa e limitar o número de expansões por termo. Porque: reduz o espaço de candidatos (a medição na fonte mostrou queda de cerca de 320 ms para 104 ms) ao custo de não corrigir erros na primeira letra, que são raros.
7. **DEVERIA** ordenar resultados difusos abaixo dos exatos (penalizar por distância) e aplicar fuzzy só quando a consulta exata trouxe poucos ou nenhum resultado. Porque: evita que o ruído tolerante supere o resultado correto.
8. **DEVERIA** oferecer "você quis dizer" como escolha, uma única alternativa abaixo da caixa e acima dos resultados, e só aplicar automaticamente (e avisar) quando o erro é evidente e a consulta original traz zero resultado. Porque: a literatura de interface relata adoção variável e correção forçada frustra quem digitou termo raro legítimo (nomes próprios, códigos).
9. **EVITAR** fuzzy em campos de identificadores, códigos, e-mails, números e valores categóricos. Porque: uma edição transforma um identificador válido em outro identificador válido.
10. **DEVE** gerar facetas a partir de campos estruturados e armazenados em formato colunar (valor de atributo normalizado, não texto analisado). Porque: agregar sobre texto analisado devolve termos quebrados e consome memória.
11. **DEVE** calcular contagens de facetas sobre o conjunto já filtrado por permissão e tenant. Porque: contagem sobre o universo inteiro vaza a existência de documentos restritos.
12. **DEVE** tratar facetas multi-seleção como disjuntivas: ao selecionar valores de uma faceta, calcular as contagens dessa faceta ignorando seu próprio filtro e mantendo os das demais. Porque: se não, as outras opções da mesma faceta somem ou mostram zero e o usuário não consegue ampliar a seleção.
13. **DEVERIA** aceitar que contagens de facetas em alta cardinalidade e múltiplos fragmentos sejam aproximadas, expor um limite de erro quando disponível, e limitar o número de valores por faceta (dezenas a poucas centenas) com busca dentro da faceta para o restante. Porque: cada fragmento devolve só seus maiores valores; o total de um valor distribuído de forma desigual pode estar subestimado.
14. **DEVERIA** pré-selecionar poucas facetas e ordenar valores por contagem ou ordem natural (faixas, datas), ocultar facetas de um só valor e evitar zero-resultados oferecendo apenas valores com contagem positiva. Porque: facetas largas ou profundas replicam os problemas de navegação por diretórios.
15. **DEVE** paginar acima de um limite de profundidade (centenas a poucos milhares de itens) por cursor com chave de ordenação única mais desempate, sobre uma visão consistente do índice. Porque: deslocamento tem custo proporcional à profundidade, e sem desempate único a página pula ou duplica itens.
16. **DEVERIA** limitar a profundidade navegável na interface (exibir "refine sua busca" depois da página 10 a 50) e reservar exportação completa para o fluxo de [15-exportacao-em-lote](./15-exportacao-em-lote.md). Porque: ninguém lê a página 500, e rastreamento de tudo por paginação é exportação disfarçada que sobrecarrega o índice.
17. **DEVE** aplicar a restrição de permissão como filtro obrigatório gerado no servidor a partir da identidade autenticada, nunca de parâmetro do cliente. Porque: filtro vindo do cliente é contornável.
18. **DEVE** decidir explicitamente a estratégia de permissão (ver Decisões) e documentar a janela de defasagem de revogação. Porque: a pré-filtragem tem atraso entre a mudança no sistema de autorização e o reflexo no índice.
19. **DEVERIA** modelar a permissão no índice por grupos e papéis (conjunto pequeno de principais) e não por usuário individual quando possível. Porque: reduz o tamanho do índice e o número de documentos a reindexar quando uma pessoa muda de grupo.
20. **DEVE** garantir que facetas, sugestões, destaque, contagem total e "você quis dizer" não revelem conteúdo restrito (o corretor ortográfico não pode ser construído com o dicionário de documentos que o usuário não vê, a menos que o dicionário seja por permissão ou global e inócuo). Porque: cada recurso é um canal lateral; agregações podem revelar termos e contagens de documentos proibidos.
21. **DEVE** pesquisar sobre destaque com cuidado de custo: guardar posições no índice para campos que serão destacados, limitar tamanho analisado e número de fragmentos. Porque: reanalisar texto longo para cada resultado da página domina a latência.
22. **DEVE** escapar o texto destacado antes de inserir marcação de realce. Porque: o trecho vem de conteúdo de usuário e a marcação injetada é vetor de injeção em interface.
23. **DEVERIA** registrar para cada busca: texto bruto e normalizado, filtros, total de resultados, tempo, correção aplicada, itens clicados com posição e a próxima consulta da sessão. Porque: alimenta sugestões, correção, sinônimos e métricas de buscas sem resultado.
24. **DEVE** tratar o registro de consultas como dado pessoal: retenção limitada, remoção de padrões sensíveis (e-mail, documento de identidade, cartão) e acesso restrito, e nunca usar consulta de um usuário como sugestão para outro sem limiar mínimo de frequência e de usuários distintos. Porque: consultas exatas identificam pessoas e vazam informação.
25. **DEVERIA** gerenciar sinônimos como dado versionado, aplicados na consulta por padrão e na indexação só quando o ganho justificar reindexar. Porque: sinônimo na indexação exige reindexação completa a cada edição.
26. **EVITAR** sinônimos bidirecionais amplos. Porque: "carro" → "veículo" não implica "veículo" → "carro"; expansão excessiva derruba precisão.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Sugerir consultas populares ou títulos, lista de dezenas de milhares de entradas | Autômato de prefixo em memória com peso, particionado por contexto (tenant, categoria) | Conjunto grande ou com permissão por documento: n-gramas de borda no índice, que herdam filtros |
| Sugestões precisam respeitar permissão por documento | N-gramas de borda no índice principal com o mesmo filtro obrigatório | Sugestões só de consultas agregadas e seguras: lista global saneada |
| Sugestão deve tolerar erro de digitação | Consulta difusa de distância 1 no prefixo com prefixo exato de 1 caractere | Sem tolerância e com sugestões de "você quis dizer" depois do envio |
| Termo curto (até 2 letras) ou identificador | Correspondência exata | Termos de linguagem natural longos: difusa com distância escalada |
| Consulta exata devolveu poucos ou nenhum resultado | Reexecutar com fuzzy, registrar e mostrar "mostrando resultados para X" | Resultados suficientes: manter exata e oferecer "você quis dizer" opcional |
| Há histórico de consultas com cliques | Correção por registro (consulta errada seguida de consulta corrigida) e candidatos de k-gramas como base | Sem histórico: dicionário do índice, k-gramas e distância de edição |
| Erros em frases de várias palavras | Modelo de pares de palavras (n-gramas) sobre o corpus ou registro para escolher a combinação | Termo a termo, aceitando falsos positivos |
| Facetas sobre campo de baixa cardinalidade | Agregação exata por valor | Alta cardinalidade: contagem aproximada com limite de valores e busca na faceta |
| Faceta de seleção múltipla | Contagem disjuntiva (ignora o próprio filtro) | Faceta de escolha única: contagem conjuntiva normal |
| Permissões mudam raramente e o conjunto de principais é pequeno | Pré-filtragem com principais armazenados no documento | Muitas mudanças ou revogação imediata exigida: combinar pré-filtragem e verificação final dos itens da página |
| Revogação precisa valer em segundos | Pré-filtragem e verificação final dos itens exibidos na fonte de verdade; reindexação de permissão com prioridade | Tolerável em minutos: apenas pré-filtragem com reindexação incremental |
| O usuário pertence a milhares de grupos | Inverter: guardar no documento os principais e expandir os grupos do usuário em uma lista em cache e limitada, ou usar índice de pertinência (consulta ao sistema de autorização para o conjunto de itens) | Poucos grupos: lista de principais direto no filtro |
| Pós-filtragem inevitável (permissão calculada por regra impossível de indexar) | Sobre-buscar em lotes, filtrar, e desativar total exato e facetas (ou aceitá-los como aproximados) | Permissão representável como conjunto de principais: pré-filtragem |
| Paginar até alguns milhares de itens | Deslocamento com teto | Mais que isso: cursor por ordenação com desempate único e visão estável |
| Consistência entre páginas importa durante a navegação | Instantâneo ou ponto no tempo com validade curta | Aceitável variação entre páginas: cursor sem instantâneo |
| Processar o conjunto completo (exportar, reprocessar) | Fluxo em lote com instantâneo, fora do caminho interativo | Nunca paginar toda a base pela API interativa |
| Campo longo a destacar | Posições guardadas no índice ou vetores de termos | Campo curto e poucos resultados: reanálise em tempo de consulta |

> Nota (posição minoritária): parte da prática de produto prefere resolver tolerância a erro só com correção ortográfica baseada em registro de consultas e dispensar consulta difusa, por esta aumentar ruído em corpora com muitos nomes próprios e códigos. A posição dominante nos motores é oferecer ambos, com a difusa restrita por distância, comprimento de prefixo e escalada pelo tamanho do termo.

> Nota (posição minoritária): alguns autores de interface recomendam aplicar a correção automaticamente e sempre avisar; a literatura de usabilidade consultada recomenda oferecer como escolha, exceto em erros evidentes. Este tópico adota a escolha como padrão.

## Checklist

**Ao planejar**

- [ ] Definir se o autocompletar sugere consultas, documentos ou ambos, e qual escopo (global, por tenant, por categoria).
- [ ] Definir a estrutura de prefixo, seu consumo de memória e como ela é reconstruída ao mudar a fonte.
- [ ] Definir tolerância: distância máxima por tamanho de termo, prefixo exato, campos excluídos (identificadores).
- [ ] Escolher dicionário e fonte de correção ortográfica (índice, registro de consultas) e como não vazar termos restritos.
- [ ] Listar as facetas, campos de origem, cardinalidade, se são hierárquicas, e a política de contagem (exata ou aproximada).
- [ ] Escolher a estratégia de permissão, o modelo de principais gravados no índice e a janela aceitável de defasagem de revogação.
- [ ] Definir o filtro obrigatório de tenant e de permissão aplicado em um único ponto do servidor.
- [ ] Definir paginação: profundidade máxima na interface, cursor, visão estável e o fluxo de exportação.
- [ ] Definir o esquema do registro de consultas, retenção e saneamento de dados pessoais.
- [ ] Definir sinônimos: dono, versionamento, onde se aplicam (consulta ou indexação).

**Ao revisar**

- [ ] Sugestões, facetas, contagens, destaque, total e "você quis dizer" passam pelo mesmo filtro de permissão e de tenant da busca.
- [ ] Teste com dois usuários de permissões distintas confirma que nenhum vê título, termo ou contagem do outro.
- [ ] A latência p95 do autocompletar cabe no orçamento por tecla com o tamanho real do índice.
- [ ] A consulta difusa tem teto de distância, prefixo exato e limite de expansões; identificadores ficam fora.
- [ ] A seleção múltipla em facetas usa contagem disjuntiva e nenhuma opção desaparece.
- [ ] Não existe paginação por deslocamento ilimitado; o cursor usa desempate único.
- [ ] Revogar permissão de um usuário de teste é refletido dentro da janela documentada.
- [ ] O destaque escapa conteúdo antes de inserir marcação.
- [ ] O registro de consultas não guarda dados sensíveis sem saneamento e tem retenção definida.
- [ ] Buscas sem resultado são medidas e revisadas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Autocompletar executa a busca completa a cada tecla, sem comprimento mínimo | Estrutura de prefixo dedicada, comprimento mínimo e cancelamento da chamada anterior (ver [arquitetura-de-clientes](../arquitetura-de-clientes/)) |
| Resultado traz coisas sem relação com a consulta depois de ativar fuzzy | Reduzir distância, exigir prefixo exato, penalizar por distância, excluir campos de identificadores |
| "Você quis dizer" sugere termo que não existe no corpus visível ao usuário | Dicionário limitado ao conteúdo permitido ou a consultas de sucesso; validar que a sugestão retorna resultado |
| Facetas mostram contagem maior que os resultados que o usuário consegue abrir | Contar após filtro de permissão |
| Usuário selecionou uma marca e as outras marcas sumiram da faceta | Contagem disjuntiva |
| Total de resultados exato mostrado em pós-filtragem por permissão | Remover total exato ou usar contagem aproximada rotulada |
| Página 3 repete itens da página 2 | Cursor com desempate único e visão estável; não ordenar apenas por pontuação ou campo repetido |
| Lentidão e falta de memória em páginas profundas | Teto de profundidade, cursor, exportação em lote |
| Filtro de permissão enviado pelo cliente (campo do formulário) | Derivar do token no servidor |
| Revogação de acesso ainda mostra documento por horas | Reindexação incremental de permissão com prioridade e verificação final dos itens exibidos |
| Filtro de permissão com centenas de identificadores concatenados em disjunções | Estrutura de conjunto (lista de valores em um operador de pertinência), limite de grupos, ou índice de pertinência dedicado |
| Sinônimos na indexação editados toda semana | Aplicar na consulta ou agendar reindexação |
| Consulta sensível aparece como sugestão para outros | Limiar de frequência e de usuários distintos, lista de bloqueio, saneamento |
| Destaque insere HTML sem escapar | Escapar o texto antes, depois marcar |
| Logs de busca guardados sem retenção, com e-mails e documentos digitados | Saneamento, retenção, acesso restrito |

## Exemplo agnóstico

Documento indexado (esquema neutro):

```
Documento {
  id: string (chave)
  tenant_id: string           -- filtro obrigatório
  titulo: texto analisado
  corpo: texto analisado, com posições para destaque
  titulo_prefixos: n-gramas de borda de titulo (1..15)
  categoria: valor exato, colunar
  marca: valor exato, colunar
  preco: número, colunar
  criado_em: instante, colunar
  principais_com_acesso: conjunto de string   -- usuários, grupos, papéis
}
```

Montagem da consulta no servidor (o cliente só informa texto, filtros de faceta e cursor):

```
funcao buscar(requisicao, sessao):
    principais = principaisDe(sessao)            -- do token, com cache e limite
    obrigatorio = E(
        tenant_id == sessao.tenant,
        principais_com_acesso INTERSECTA principais
    )
    filtros_usuario = traduzir(requisicao.filtros)   -- validados contra a lista de facetas

    consulta = casar(requisicao.texto, campos=[titulo^3, corpo])
    resp = indice.buscar(
        consulta, filtro = E(obrigatorio, filtros_usuario),
        agregacoes = [
          faceta(categoria, ignorar_filtro_proprio=true, max_valores=20),
          faceta(marca,     ignorar_filtro_proprio=true, max_valores=20),
          faixas(preco, [0,50,100,500])
        ],
        destaque = {campo: corpo, fragmentos: 2, tamanho: 150, escapar: true},
        ordenar = [pontuacao desc, id asc],      -- desempate unico
        apos = requisicao.cursor,                -- valores de ordenacao do ultimo item
        visao = requisicao.visao_id,             -- instantaneo com validade curta
        tamanho = 20
    )
    se resp.total_exato == 0 e comprimento(requisicao.texto) >= 4:
        alt = sugerirCorrecao(requisicao.texto, obrigatorio)   -- so termos visiveis
        resp = reexecutar(com difusa(distancia=escalada(termo), prefixo_exato=1)) se alt claro
    registrar(texto=requisicao.texto, filtros, total=resp.total, tempo, correcao=alt)
    retornar resp
```

Autocompletar:

```
funcao sugerir(prefixo, sessao):
    se comprimento(prefixo) < 2: retornar []
    obrigatorio = E(tenant_id == sessao.tenant, principais_com_acesso INTERSECTA principaisDe(sessao))
    -- consulta de termo exato sobre titulo_prefixos (prefixo ja esta no indice)
    itens = indice.buscar(termo(titulo_prefixos, minusculas(prefixo)), filtro=obrigatorio,
                          ordenar=[popularidade desc], tamanho=8, deduplicar=titulo)
    se vazio e comprimento(prefixo) >= 4:
        itens = difusa(titulo_prefixos, prefixo, distancia=1, prefixo_exato=1, filtro=obrigatorio, tamanho=8)
    retornar itens
```

Correção candidata por k-gramas:

```
funcao candidatos(termo_errado, k=2, minimo_jaccard=0.4):
    gramas = kgramas(termo_errado, k)
    candidatos = uniao(indice_kgramas[g] para g em gramas)
    para t em candidatos:
        j = jaccard(gramas, kgramas(t, k))
        se j >= minimo_jaccard e distanciaEdicao(termo_errado, t) <= escalada(termo_errado):
            emitir(t, frequencia(t))
    ordenar por (distancia asc, frequencia desc)
```

Facetas disjuntivas (uma consulta por faceta multi-selecionada):

```
principal   = buscar(texto, filtros = todos)
para cada faceta F com valores selecionados:
    contagens_F = agregar(F, texto, filtros = todos EXCETO F)
```

## Referências

**Livros**

- Marti Hearst, *Search User Interfaces*, cap. 6 (Query Reformulation) e cap. 8 (Integrating Navigation with Search) — http://searchuserinterfaces.com/book/sui_ch6_reformulation.html e http://searchuserinterfaces.com/book/sui_ch8_navigation_and_search.html — embasa: correção ortográfica oferecida como escolha, 10 a 15% de consultas com erro, sugestões de termos, facetas ortogonais, contagens como prévia de consulta, evitar resultados vazios.
- Manning, Raghavan, Schütze, *Introduction to Information Retrieval*, cap. 3 (Dictionaries and tolerant retrieval) (não aberto: citado por conhecimento consolidado; capítulo 3, seções de correção ortográfica, índice de k-gramas e distância de edição) — o resumo de busca consultado confirma a estrutura: candidatos por k-gramas filtrados por Jaccard, depois distância de edição; regra confirmada por https://www.elastic.co/blog/found-fuzzy-search (fuzziness limitada a 1 e 2, prefixo exato).
- Turnbull, Berryman, *Relevant Search* e Morville, Callender, *Search Patterns* (não abertos; não sustentam regra isolada neste tópico).

**Artigos/papers**

- Pang et al., *Zanzibar: Google's Consistent, Global Authorization System*, USENIX ATC 2019 — https://research.google/pubs/zanzibar-googles-consistent-global-authorization-system/ e https://www.usenix.org/conference/atc19/presentation/pang — embasa: apenas o resumo aberto (decisões de autorização com ordenação causal, latência p95 abaixo de 10 ms); o detalhe de índice de pertinência para busca não foi lido (o PDF não foi acessível) e vem de conhecimento consolidado, marcado como tal na regra de pertinência em Decisões.

**Blogs**

- Baymard Institute, *Autocomplete design* — https://baymard.com/blog/autocomplete-design — embasa: limite de sugestões (cerca de 10 desktop, 4 a 8 celular), destaque do trecho previsto, navegação por teclado, evitar rolagem e ruído.
- Elastic, artigo sobre busca difusa (Found) — https://www.elastic.co/blog/found-fuzzy-search — embasa: distância de 1 a 2, transposição como uma edição, prefixo exato e limite de expansões, custo do autômato.

**Sites/guias de referência**

- Documentação de paginação de resultados de um motor de busca aberto — https://www.elastic.co/docs/reference/elasticsearch/rest-apis/paginate-search-results — embasa: custo da paginação por deslocamento (cada fragmento carrega itens das páginas anteriores), teto de 10.000, cursor com desempate único e ponto no tempo, rolagem para lote.
- Documentação de sugestores do mesmo motor — https://www.elastic.co/docs/reference/elasticsearch/rest-apis/search-suggesters — embasa: sugestor de termo (distância de edição), de frase (modelo de n-gramas, validação de colisão), de completar (estrutura em memória, ponderação, fuzzy com prefixo), contexto para filtrar por categoria.
- Documentação de campo de busca enquanto digita do mesmo motor — https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/search-as-you-type — embasa: shingles de 2 e 3 palavras e n-gramas de borda no subcampo de prefixo.
- Documentação de agregação por termos — https://www.elastic.co/docs/reference/aggregations/search-aggregations-bucket-terms-aggregation — embasa: contagens aproximadas, limite de erro, alta cardinalidade.
- Documentação de destaque — https://www.elastic.co/docs/reference/elasticsearch/rest-apis/highlighting — embasa: posições no índice versus vetores de termos versus reanálise, custo.
- Documentação de faceta de um serviço de busca hospedado — https://www.algolia.com/doc/guides/managing-results/refine-results/faceting/ — embasa: contagens por valor, facetas disjuntivas, limites de valores, busca dentro da faceta, contagem possivelmente aproximada.
- Documentação de segurança em nível de documento do motor aberto — https://www.elastic.co/docs/deploy-manage/users-roles/cluster-or-deployment-auth/controlling-access-at-document-field-level — embasa: filtro de papel combinado à consulta, pontuação não afetada, vazamento via agregações, múltiplos papéis combinados por OU.
- Documentação de controle de acesso por documento de um serviço de busca — https://learn.microsoft.com/en-us/azure/search/search-document-level-access-overview e https://learn.microsoft.com/en-us/azure/search/search-security-trimming-for-azure-search — embasa: filtro por principais gravados no índice, grupos como conjunto, defasagem de permissão (sem revogação imediata), contagem limitada pelo filtro, limite de valores por operador de pertinência, filtro construído e aplicado pela aplicação em toda consulta.
