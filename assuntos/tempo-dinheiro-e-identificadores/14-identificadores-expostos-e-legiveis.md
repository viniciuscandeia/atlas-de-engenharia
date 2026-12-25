---
assunto: tempo-dinheiro-e-identificadores
topico: identificadores-expostos-e-legiveis
resumo: "Forma textual de IDs que saem do sistema: alfabeto, prefixos, dígito verificador, códigos curtos para humanos, ofuscação, slugs e IDs derivados de nome ou conteúdo."
quando_ler: "ao definir como um ID aparece em URL, tela, e-mail, documento impresso, suporte por telefone, log ou nome de arquivo, ou ao criar código de referência, slug ou ID determinístico"
relacionados: [tempo-dinheiro-e-identificadores/10-propriedades-e-criterios-de-identificadores, tempo-dinheiro-e-identificadores/11-identificadores-sequenciais, tempo-dinheiro-e-identificadores/12-identificadores-aleatorios, tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo, tempo-dinheiro-e-identificadores/15-unicode-e-codificacao-de-texto, tempo-dinheiro-e-identificadores/16-normalizacao-e-comparacao-de-texto, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, apis-e-contratos, seguranca-por-design, erros-e-validacao]
---
# Identificadores expostos, legíveis e derivados

## Conceitos

**Identificador interno × representação externa.** O valor que o armazenamento usa como chave e o texto que aparece em URL, tela, e-mail, boleto, nota impressa, log ou ligação de suporte são preocupações distintas. Este tópico trata da segunda: a *forma textual* de um ID depois que ele sai do sistema. A escolha do tipo do ID (sequencial, aleatório, ordenável) está em [10](./10-propriedades-e-criterios-de-identificadores.md), [11](./11-identificadores-sequenciais.md), [12](./12-identificadores-aleatorios.md) e [13](./13-identificadores-ordenaveis-por-tempo.md). A convenção de ID opaco no contrato de API está em [apis-e-contratos](../apis-e-contratos/). O controle de acesso por objeto está em [seguranca-por-design](../seguranca-por-design/) e [identidade-e-acesso](../identidade-e-acesso/).

**Quem lê o ID define o formato.** Há quatro leitores com requisitos diferentes:

| Leitor | Requisito dominante |
|---|---|
| Máquina (URL, JSON, nome de arquivo) | Alfabeto seguro, sem escape, comprimento previsível |
| Desenvolvedor e suporte (log, ticket) | Tipo reconhecível à primeira vista, copiável com duplo clique |
| Humano que dita, digita ou lê impresso | Sem caracteres ambíguos, curto, com detecção de erro |
| Atacante que enumera | Não adivinhável e sem vazamento de volume |

Um mesmo objeto pode ter mais de uma representação: ID canônico longo para máquinas e código curto de referência para humanos. Misturar os dois papéis em um único valor costuma falhar nos dois.

**Codificação textual de bytes ou números.** Base 16, base 32 e base 64 mapeiam grupos de bits para símbolos. Cada símbolo carrega 4, 5 e 6 bits, respectivamente. O que muda para o leitor é: tamanho do alfabeto (densidade), sensibilidade a caixa, presença de símbolos ambíguos e presença de símbolos que têm significado em URL ou sistema de arquivos. Codificar não é cifrar e não acrescenta entropia.

**Dígito verificador.** Símbolo redundante calculado a partir do restante do ID. Detecta erro de digitação ou de transcrição *acidental*. Não autentica, não impede forjar e não prova que o ID existe. Serve para rejeitar entrada malformada antes de consultar o armazenamento.

**Ofuscação reversível.** Transformar um inteiro interno em string com aparência aleatória por uma função inversível e determinística, sem segredo ou com segredo fraco. Reduz enumeração casual e esconde o formato interno. Não é cifra autenticada e não substitui verificação de autorização.

**Slug.** Identificador derivado de texto (título, nome), legível em URL. Texto muda, então slug derivado de texto é um identificador instável por natureza.

**ID derivado (determinístico).** ID calculado por função de um nome ou do conteúdo: mesma entrada, mesmo ID. Permite gerar o ID sem consultar o armazenamento e deduplicar. Endereçamento por conteúdo em armazenamento de blobs está fora do escopo deste tópico (tópico 23 do plano da base); o contrato de ID opaco está em [apis-e-contratos](../apis-e-contratos/).

## Regras

### Alfabeto e codificação

1. **DEVE** escolher o alfabeto pelo pior canal por onde o ID passará, não pelo canal típico. Porque: um ID que sobrevive a URL, nome de arquivo, ditado por telefone e planilha sobrevive a qualquer canal; o inverso quebra em produção.
2. **DEVE**, para ID em URL ou nome de arquivo, usar apenas letras, dígitos e, no máximo, um separador seguro (hífen ou sublinhado). Se usar base 64, usar a variante segura para URL e nome de arquivo (símbolos 62 e 63 trocados por hífen e sublinhado) e evitar padding ou removê-lo conhecendo o tamanho. Porque: `+`, `/` e `=` têm significado em URL e `/` é separador de caminho.
3. **DEVE** tratar a variante de alfabeto como parte do formato e nomeá-la (por exemplo "base 64 segura para URL", "base 32 com alfabeto estendido"). Porque: variantes com alfabetos diferentes não interoperam; chamar todas de "base64" gera bugs silenciosos.
4. **DEVE**, para ID que humano lê, ditou ou digita, usar alfabeto sem caracteres visualmente confundíveis (zero e letra O, um e letras I e L) e, se possível, sem vogais. Porque: elimina erros de leitura e impede formar palavras ofensivas por acaso.
5. **DEVE**, para ID que humano digita, aceitar na entrada o que é inequívoco e normalizar: ignorar caixa, mapear os caracteres ambíguos ao seu equivalente óbvio (a letra O vira zero; I e L viram um) e ignorar separadores de agrupamento. A *saída* é sempre canônica (uma caixa, um alfabeto). Porque: tolerância na entrada e canonicidade na saída evitam IDs "diferentes" que são o mesmo.
6. **DEVE** decidir a sensibilidade a maiúsculas e minúsculas uma vez, por tipo de ID, e documentar. Preferir ID **insensível** a caixa quando um humano o toca; preferir **sensível** (alfabeto maior, mais compacto) quando só máquinas o tocam. Porque: sistemas de arquivos, planilhas, bancos com collation insensível e e-mail alteram caixa; um ID sensível a caixa colide ou se corrompe nesses meios (ver [16](./16-normalizacao-e-comparacao-de-texto.md)).
7. **DEVE** rejeitar, ao decodificar, caracteres fora do alfabeto, padding não canônico e bits de preenchimento diferentes de zero, em vez de ignorá-los silenciosamente. Porque: ignorar entrada inválida cria vários textos para o mesmo valor, abre canal encoberto e permite burlar comparação por string.
8. **EVITAR** hífens, dois-pontos e pontos *dentro* do corpo de um ID que as pessoas copiam com duplo clique. Porque: esses símbolos quebram a seleção de palavra; o sublinhado mantém o ID inteiro selecionado.
9. **EVITAR** ID com letras acentuadas ou qualquer caractere fora do ASCII visível. Porque: normalização e codificação de texto variam entre meios (ver [15](./15-unicode-e-codificacao-de-texto.md)).

### Prefixo de tipo e de ambiente

10. **DEVERIA** prefixar ID exposto com um marcador curto e estável do tipo de objeto, separado do corpo por um separador que não quebre a seleção por duplo clique. Porque: o erro "ID de cliente passado onde se esperava ID de conta" fica visível sem consulta, a busca polimórfica roteia sem parâmetro extra de tipo e suporte identifica o objeto em log.
11. **DEVE**, quando houver prefixo, trafegar e guardar o ID completo (prefixo incluso) como uma única string opaca em tudo que está fora da tabela do sistema dono: API, evento, log, sistema cliente e coluna que referencia vários tipos. Na tabela do sistema dono, um ID de 128 bits fica em binário: a tabela já diz o tipo, e a função única de formatação e análise (regra 59) acrescenta e valida o prefixo na borda. Código curto textual fica na sua forma canônica. Porque: o corpo que circula sem prefixo reintroduz a ambiguidade que o prefixo resolvia, e o texto prefixado como chave dobra o espaço em cada índice ([12](./12-identificadores-aleatorios.md), regra 7).
12. **DEVE** manter um registro único (guia de estilo interno) de prefixos: único por tipo, imutável após publicação, com tamanho e regra de nomeação consistentes. Porque: prefixos curtos e inconsistentes escolhidos ad hoc viram dívida e não podem ser renomeados.
13. **DEVE** validar o prefixo no ponto de entrada antes de qualquer consulta e rejeitar ID de tipo errado com erro de validação (não "não encontrado"). Porque: falha rápida com mensagem clara; também evita consultar a tabela errada.
14. **DEVERIA** usar marcador de **ambiente** (produção × teste) em credenciais e em IDs que não devem cruzar ambientes. Porque: permite bloquear por padrão textual o vazamento de segredo de produção em chat ou repositório e abortar na inicialização quando o ambiente não bate com a credencial.
15. **EVITAR** tornar o prefixo parte da *semântica* de autorização ou de roteamento sem validar o restante. Porque: prefixo é rótulo legível, não prova; qualquer um pode escrever o prefixo.
16. **DEVERIA**, ao introduzir prefixo em sistema que já tem IDs sem prefixo, prefixar só os objetos novos e manter os antigos válidos na leitura. Porque: migrar IDs publicados quebra integrações.

### Dígito verificador

17. **DEVE** adicionar dígito verificador a ID que humano digita, dita ou copia à mão e cujo erro tem custo (pagamento, documento fiscal, código de resgate, número de cartão, identificação de paciente). Porque: o erro de digitação mais comum é substituição de um símbolo ou troca de dois adjacentes; o verificador os detecta sem consulta.
18. **NÃO DEVE** adicionar dígito verificador a ID só de máquina (chave interna, ID aleatório longo) nem a ID que já passa por checksum de transporte. Porque: custo sem benefício; erros de máquina são tratados por integridade de transporte.
19. **DEVE** escolher o algoritmo pelo erro que importa. Regra de bolso:
    - Dígito único módulo 10 simples (algoritmo de Luhn): detecta todo erro de um dígito e quase toda troca de adjacentes, mas **não** a troca 09 ↔ 90 nem os erros gêmeos 22 ↔ 55, 33 ↔ 66 e 44 ↔ 77. Aceitável por compatibilidade com padrão existente (cartões).
    - Algoritmo baseado em grupo diedral (Verhoeff) e algoritmo de quasigrupo (Damm): detectam todo erro de um dígito e **toda** troca de adjacentes. Preferir em formato novo apenas numérico.
    - Alfabeto alfanumérico: família de caracteres de verificação de padrão internacional (sistemas módulo primo, por exemplo módulo 37 ou 97) ou extensão do módulo N do algoritmo simples. Escolher módulo primo maior que o alfabeto quando o dígito pode ser um símbolo extra.
    Porque: o ganho de cobertura é de graça em formato novo; o custo é uma tabela pequena.
20. **DEVE** calcular o verificador sobre o ID *canonicalizado* (sem separadores, caixa normalizada) e rejeitar IDs de tamanho variável com a mesma regra se o algoritmo ignora zeros à esquerda. Porque: alguns algoritmos não distinguem prefixos de zeros; o tamanho precisa ser fixo ou validado à parte.
21. **DEVE** posicionar o verificador no final e validar *antes* de acessar o armazenamento. Porque: rejeita lixo barato e não gera carga nem vazamento por consulta.
22. **NÃO DEVE** tratar dígito verificador como segurança. Porque: foi projetado contra erro acidental, não contra adversário; qualquer um calcula o verificador de um ID forjado.
23. **EVITAR** inventar o próprio algoritmo de verificador. Porque: algoritmos publicados já têm cobertura de erro demonstrada.

### Códigos curtos e de referência para humanos

24. **DEVE** dimensionar o espaço do código pela aproximação do paradoxo do aniversário: para `n` códigos emitidos em um espaço de `d` valores, a probabilidade de alguma colisão é cerca de `1 − exp(−n² / (2d))`, e `n ≈ √(2·d·p)` para um alvo `p` pequeno. Porque: colisão aparece muito antes de o espaço "encher".
25. **DEVE**, para código gerado por sorteio, tratar a colisão como evento normal: gerar, tentar inserir com restrição de unicidade e re-sortear em caso de violação, com limite de tentativas. Porque: dimensionar para "improvável" não elimina; só a restrição de unicidade garante.
26. **DEVE** separar *unicidade* de *adivinhação*. Código curto de 6 a 8 símbolos tem poucos bits e **é adivinhável por força bruta** se o endpoint não limita tentativas. Porque: unicidade garante que dois objetos não compartilham código; não impede que alguém teste todos os valores.
27. **DEVE**, para código que dá acesso a algo (resgate, convite, link de redefinição), exigir entropia suficiente para o orçamento de tentativas do atacante *e* aplicar limite de taxa e expiração. Porque: o código curto é senha de fato; segurança vem de entropia mais limitação de tentativas.
28. **DEVERIA**, quando o código é só referência (protocolo de atendimento, número de pedido), aceitar menos bits e proteger o objeto por autorização, não pelo sigilo do código. Porque: referência não é credencial.
29. **DEVERIA** agrupar visualmente em blocos de 3 a 5 símbolos com separador na exibição, sem fazer o separador parte do valor. Porque: melhora leitura e ditado; o valor canônico permanece sem separadores.
30. **DEVERIA** evitar código que comece com zeros ou seja só dígitos se for passar por planilha ou campo numérico. Porque: zeros à esquerda somem e códigos só de dígitos viram notação científica.
31. **DEVE** filtrar palavras ofensivas em código gerado para exibição pública ou ditado: excluir vogais do alfabeto (impede a maioria das palavras) ou aplicar lista de bloqueio e regerar em caso de acerto, mantendo a lista versionada. Porque: código ofensivo é incidente de marca; a lista mudar depois altera a regeneração, então códigos já emitidos nunca são revalidados contra a lista nova.

### Ofuscação reversível de ID interno

32. **DEVE** tratar ofuscação de inteiro sequencial como **cosmética**: oculta contagem e formato, não impede enumeração por quem conhece ou deduz o esquema, e é decodificável. Porque: o alfabeto embaralhado é um segredo fraco e o algoritmo é público.
33. **NÃO DEVE** usar ofuscação como controle de acesso. Porque: autorização por objeto é obrigatória e independente do formato do ID (ver [seguranca-por-design](../seguranca-por-design/)).
34. **NÃO DEVE** ofuscar identificador de usuário ou de tenant com esquema decodificável quando a contagem total for sensível. Porque: quem descobrir o esquema decodifica um ID e deduz o tamanho da base.
35. **DEVE**, para ofuscar com garantia real, usar cifra de bloco com chave secreta sobre o inteiro (cifra que preserva formato ou permutação de domínio fixo) ou, melhor, ID aleatório separado do interno com uma tabela de mapeamento. Porque: só cifra com chave ou aleatoriedade impedem o atacante de derivar IDs vizinhos.
36. **DEVE**, se usar ofuscação, validar na decodificação: recodificar os números decodificados e comparar com a string recebida, rejeitando formas não canônicas. Porque: strings arbitrárias podem decodificar para números válidos e causar aliasing.
37. **DEVE** fixar alfabeto, lista de bloqueio e versão do algoritmo como parte do contrato e nunca alterá-los em produção. Porque: mudar qualquer um muda o ID gerado para o mesmo número e quebra links já emitidos.
38. **DEVERIA** preferir ID aleatório ou ordenável por tempo desde o início quando o ID vai sair do sistema ([12](./12-identificadores-aleatorios.md), [13](./13-identificadores-ordenaveis-por-tempo.md)). Porque: retrofit de ofuscação sobre sequencial deixa o problema de enumeração e acesso intacto.

### Slugs e identificadores derivados de texto

39. **DEVE** incluir na URL um identificador estável (ID ou código) *além* do slug, ou usar o slug como rótulo cosmético que o servidor ignora na resolução. Porque: a resolução precisa funcionar quando o texto muda.
40. **DEVE** decidir a política de estabilidade do slug no momento da criação: **congelado** (nunca muda após a publicação) ou **mutável com redirecionamento permanente** do antigo para o novo. Porque: ambas funcionam; a pior é mutável sem redirecionamento (links quebrados e perda de reputação em busca).
41. **DEVERIA** preferir slug **congelado** em recurso publicado e compartilhado externamente; preferir mutável com redirecionamento quando o nome faz parte do valor do produto (nome de organização, nome de usuário). Porque: congelado é o mais simples e robusto; mutável exige histórico e cuidado.
42. **DEVE**, se o slug é mutável, guardar **todos os slugs anteriores** (tabela de histórico) e responder redirecionamento permanente do antigo para o atual; slug antigo nunca é reatribuído a outro recurso enquanto houver link potencial. Porque: reutilizar slug faz um link antigo apontar para conteúdo errado.
43. **DEVE** garantir unicidade de slug dentro do escopo (por tenant, por categoria) com restrição de unicidade e sufixo desambiguador determinístico (contador ou código curto) em caso de colisão. Porque: dois títulos iguais geram o mesmo slug.
44. **DEVE** gerar slug por regra explícita e determinística: normalizar o texto (ver [15](./15-unicode-e-codificacao-de-texto.md) e [16](./16-normalizacao-e-comparacao-de-texto.md)), remover marcas diacríticas ou transliterar, minúsculas, substituir sequências de não alfanuméricos por um único separador, aparar bordas, limitar comprimento. Porque: slug vazio, enorme ou com caracteres perigosos é bug recorrente.
45. **DEVE** tratar slug vazio (texto só com símbolos ou em alfabeto não transliterável) com fallback para o ID. Porque: caso real em texto de usuário.
46. **DEVE** reservar uma lista de slugs proibidos (rotas do sistema, termos administrativos, palavras ofensivas). Porque: slug livre de usuário pode colidir com rota ou se passar por página oficial.
47. **EVITAR** incluir na URL: datas voláteis, autor, status ("rascunho", "novo"), nível de acesso, extensão de arquivo, nome da tecnologia. Porque: esses atributos mudam; a URL deve sobreviver à reorganização. Metadados ficam no registro, não na URL.

### Identificadores derivados de nome ou conteúdo

48. **DEVERIA** usar ID determinístico derivado de nome quando o mesmo "fato" pode ser descoberto por vários produtores independentes e todos precisam chegar ao mesmo ID sem coordenação (importação idempotente, deduplicação de evento, ID de entidade externa). Porque: o ID é recalculável, então reprocessar não duplica.
49. **DEVE** definir o ID derivado por um espaço de nomes fixo (identificador de espaço de nomes dedicado, gerado uma vez e documentado) mais o nome canônico, e usar função de hash criptográfica publicada, com a versão preferida de UUID baseada em nome com hash mais forte. Porque: espaços de nomes distintos impedem colisão entre domínios e o hash fixa a derivação.
50. **DEVE** canonicalizar o nome antes de derivar (normalização Unicode, caixa, espaços, ordem de campos compostos, serialização inequívoca com separador não ambíguo). Porque: um byte diferente gera um ID diferente.
51. **NÃO DEVE** usar ID derivado de nome como chave primária quando o nome pode mudar; usar como **chave natural alternativa** ou chave de deduplicação, mantendo o ID interno estável. Porque: mudar o nome muda o ID derivado e o ID referenciado por outros registros não pode mudar.
52. **NÃO DEVE** derivar ID de dado sensível ou de baixa entropia (CPF, e-mail, telefone) sem segredo. Porque: o espaço de entradas é pequeno e o ID é recuperado por força bruta de dicionário; se precisar, usar hash com chave secreta.
53. **DEVE** versionar o algoritmo de derivação (formato do nome canônico, espaço de nomes, hash). Porque: mudar a regra gera IDs diferentes para as mesmas entidades.
54. **DEVE** tratar colisão de hash como impossível para efeito de projeto *apenas* se o hash tiver tamanho suficiente; com truncamento, aplicar a regra 24 sobre o espaço truncado. Porque: truncar reduz o espaço e traz de volta o paradoxo do aniversário.

### Validação e análise de IDs recebidos

55. **DEVE** validar ID recebido na borda, nesta ordem: tamanho, alfabeto, prefixo, dígito verificador, canonicalização, e só então consultar o armazenamento. Porque: filtra lixo barato e evita carga e vazamento por tempo de resposta.
56. **DEVE** canonicalizar antes de comparar e de armazenar (caixa, separadores, mapeamento de ambíguos) e comparar a forma canônica. Porque: evita duplicatas lógicas.
57. **DEVE** responder IDs malformados com erro de validação e IDs bem formados mas inexistentes com "não encontrado", sem diferença de tempo ou texto que revele o que existe, **e** idêntico ao "sem permissão" para recursos privados. Porque: diferenças permitem sondar a existência de objetos.
58. **DEVE** limitar o comprimento máximo e tratar entrada como dado não confiável (sem NUL, sem caracteres de controle, sem log sem escape). Porque: ID é entrada de usuário.
59. **DEVERIA** fornecer função única de análise (parse) que devolve tipo, valor canônico e validade, usada em todo o sistema. Porque: validar de forma diferente em cada ponto causa inconsistência.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O ID só circula entre máquinas (URL, JSON, chave) | Alfabeto grande e seguro para URL, sensível a caixa, sem verificador | Ver linhas seguintes |
| Humano lê, dita ou digita o ID | Alfabeto de 32 símbolos sem ambíguos e sem vogais, insensível a caixa, agrupado na exibição, com verificador | Alfabeto maior só se ninguém digitar |
| O erro de digitação tem custo alto | Verificador de grupo diedral ou quasigrupo (numérico) ou de módulo primo (alfanumérico) | Verificador simples só por compatibilidade |
| O ID identifica tipos diferentes em um mesmo campo, log ou suporte | Prefixo de tipo, separador não quebrável, ID completo como string única fora da tabela do sistema dono | ID sem prefixo é aceitável se o tipo é sempre conhecido pelo contexto |
| Credenciais ou IDs cruzam ambientes | Marcador de ambiente no prefixo e validação na inicialização | Ambientes isolados por rede e sem compartilhamento |
| Código curto serve de referência (sem dar acesso) | Entropia mínima, unicidade por restrição, re-sorteio em colisão | — |
| Código curto dá acesso a algo | Entropia pelo orçamento de tentativas, limite de taxa, expiração, uso único | Trocar por token longo aleatório |
| Querer esconder contagem de ID sequencial | ID aleatório separado, ou cifra com chave secreta | Ofuscação decodificável apenas como cosmético, sem tratar como segurança |
| A URL precisa carregar texto legível | Slug congelado + ID estável | Slug mutável com histórico e redirecionamento permanente |
| Vários produtores devem chegar ao mesmo ID sem coordenar | ID derivado de nome em espaço de nomes dedicado, hash forte, nome canônico | ID aleatório com tabela de mapeamento de chave natural |
| A entrada do derivado é sensível ou de baixa entropia | Hash com chave secreta | Não derivar; usar ID aleatório |
| O nome de origem pode mudar | Derivado como chave alternativa, nunca como chave primária | Congelar o nome como parte da identidade |
| O código será exibido publicamente ou ditado | Alfabeto sem vogais ou lista de bloqueio versionada | — |

> Nota (posição minoritária): parte da prática (bibliotecas de ofuscação de inteiros) recomenda embaralhar o alfabeto como "segredo" e usar a saída como ID público de recurso de usuário. A posição dominante dos autores dessas bibliotecas é que isso é cosmético e não protege dado sensível, e que revela a contagem se o esquema for descoberto. Adote a posição dominante.

> Nota (posição minoritária): há quem use a string com prefixo como a própria chave primária, para que análise direta no banco e exportação já tragam o tipo. O custo é a chave textual repetida em cada índice e chave estrangeira. É aceitável em tabela pequena; em tabela grande, siga a regra 11.

> Nota (posição minoritária): alguns defendem slugs sempre mutáveis para manter a URL "bonita" após renomear. A posição dominante de estabilidade de URL é que o identificador não deve depender do texto; se mudar, redirecione permanentemente.

> Nota (posição minoritária): o padrão de UUID baseado em nome registra que não se deve usar UUID de nome como chave primária, pois o nome pode mudar; na prática alguns sistemas o usam mesmo assim para entidades de nome imutável. Só é seguro se a imutabilidade do nome é garantida.

## Checklist

**Ao planejar**

- [ ] Listei quem lê o ID (máquina, suporte, humano que digita, atacante) e o pior canal de cada um.
- [ ] Defini alfabeto, caixa, separadores e comprimento como contrato versionado.
- [ ] Defini o registro de prefixos de tipo e de ambiente, com regra de nomeação.
- [ ] Decidi se há dígito verificador e qual algoritmo, com base no erro que importa.
- [ ] Dimensionei o código curto por `n`, `d` e probabilidade alvo de colisão; defini re-sorteio e limite de tentativas.
- [ ] Separei código de referência de código de acesso (entropia, taxa, expiração).
- [ ] Decidi a política de slug (congelado × mutável com histórico) e a lista de slugs reservados.
- [ ] Defini espaço de nomes, nome canônico e hash de qualquer ID derivado.
- [ ] Defini a lista de bloqueio de palavras ofensivas (ou excluí vogais) e a versionei.
- [ ] Confirmei que nenhuma decisão de acesso depende de o ID ser "difícil de adivinhar".

**Ao revisar**

- [ ] A entrada é canonicalizada antes de comparar e armazenar.
- [ ] A decodificação rejeita caracteres fora do alfabeto, padding não canônico e comprimento fora do limite.
- [ ] O verificador é validado antes de consultar o armazenamento.
- [ ] Prefixo errado gera erro de validação; inexistente e sem permissão são indistinguíveis.
- [ ] Slug antigo redireciona de forma permanente e nunca é reatribuído.
- [ ] Slug vazio, longo ou reservado tem tratamento.
- [ ] ID derivado não usa dado sensível sem segredo e não é chave primária de entidade renomeável.
- [ ] Ofuscação decodificável não é tratada como controle de segurança.
- [ ] Alfabeto, lista de bloqueio e versão do algoritmo estão fixos em produção.
- [ ] Código curto de acesso tem limite de taxa, expiração e uso único.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| ID curto com zero, O, I, L em ditado por telefone, e atendimento pergunta "é zero ou letra O?" | Alfabeto sem ambíguos; mapear ambíguos na entrada |
| Código de referência gerado por sorteio sem restrição de unicidade | Restrição de unicidade e re-sorteio; dimensionar pelo paradoxo do aniversário |
| Código curto de 6 dígitos que concede acesso, sem limite de tentativas | Mais entropia, limite de taxa, expiração, uso único |
| URL `/pedido/1042` trocada por `/pedido/x7Qk` e declarada "segura" | Autorização por objeto; ID aleatório separado se precisar esconder contagem |
| Alfabeto embaralhado tratado como segredo | Cifra com chave ou ID aleatório; decodificável é cosmético |
| Mesmo texto gera IDs diferentes conforme caixa ou separadores | Canonicalizar na entrada e na saída |
| ID com `+`, `/` ou `=` em URL ou nome de arquivo | Variante segura de base 64 ou base 32 sem símbolos especiais |
| Decodificador que ignora caracteres inválidos | Rejeitar; recodificar e comparar |
| Verificador usado como "assinatura" do ID | Verificador só detecta erro acidental; usar MAC ou autorização |
| Corpo do ID circula sem prefixo, ou prefixo e corpo em colunas separadas num sistema cliente | Guardar e trafegar o ID completo como string opaca; só a tabela do sistema dono guarda o valor binário ([10](./10-propriedades-e-criterios-de-identificadores.md), regra 13) |
| Prefixos curtos e inconsistentes (`a_`, `bb_`, `txn_` misturados) | Registro de prefixos com regra de nomeação |
| Slug muda com o título e a URL antiga dá 404 | Congelar ou guardar histórico com redirecionamento permanente |
| Slug antigo reaproveitado por outro recurso | Nunca reatribuir; reservar o histórico |
| Slug vazio ou `-` para título só com símbolos | Fallback para o ID |
| ID derivado de CPF ou e-mail por hash simples | Hash com chave secreta ou ID aleatório |
| ID derivado de nome usado como chave primária e o nome é editável | Derivado como chave alternativa; ID interno estável |
| ID derivado muda após "pequena correção" na normalização | Versionar o algoritmo; nunca alterar silenciosamente |
| Código ofensivo exibido a cliente | Alfabeto sem vogais ou lista de bloqueio versionada |
| Dois endpoints validam o ID de formas diferentes | Função única de parse e validação |

## Exemplo agnóstico

Código de referência para humanos (ditar, copiar, imprimir), com alfabeto sem ambíguos, agrupamento e verificador. Pseudocódigo neutro.

```
ALFABETO_CODIGO = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"   # 32 símbolos; sem I, L, O, U
EXTRA_VERIFICADOR = "*~$=U"                              # 5 símbolos só para o verificador
MODULO = 37                                              # primo > 32
COMPRIMENTO_CORPO = 8                                    # fixo: zeros à esquerda não mudam o verificador

func normalizar(texto):
    t = maiusculas(remover(texto, ["-", " "]))
    t = trocar(t, "O", "0"); t = trocar(t, "I", "1"); t = trocar(t, "L", "1")
    return t

func valor(char): return posicao(char, ALFABETO_CODIGO + EXTRA_VERIFICADOR)

func verificador(corpo):
    n = 0
    para c em corpo: n = (n * 32 + valor(c)) mod MODULO
    return (ALFABETO_CODIGO + EXTRA_VERIFICADOR)[n]

func novo_codigo(prefixo, tentativas_max):
    repetir ate tentativas_max:
        corpo = sortear(COMPRIMENTO_CORPO, ALFABETO_CODIGO)   # fonte aleatória criptográfica
        id    = prefixo + "_" + corpo + verificador(corpo)
        se inserir_com_unicidade(id): return id
    erro "espaço esgotado ou mal dimensionado"

func formatar(id):                                            # só exibição
    corpo, vf = separar(id)
    return prefixo(id) + "_" + agrupar(corpo, 4, "-") + "-" + vf

func analisar(entrada, prefixos_validos):
    se tamanho(entrada) > LIMITE: erro "tamanho"
    pref, resto = dividir(entrada, "_")
    se pref nao em prefixos_validos: erro "tipo"
    r = normalizar(resto)
    se tamanho(r) != COMPRIMENTO_CORPO + 1: erro "tamanho"
    corpo, vf = r[0:-1], r[-1]
    se existe c em corpo fora de ALFABETO_CODIGO: erro "alfabeto"
    se vf fora de ALFABETO_CODIGO + EXTRA_VERIFICADOR: erro "alfabeto"
    se verificador(corpo) != vf: erro "digito verificador"
    return {tipo: pref, canonico: pref + "_" + r}
```

Dimensionamento (regra 24): corpo de 8 símbolos de 32 valores = 2^40 ≈ 1,1×10^12 códigos. Para `p = 10^-6` de colisão, `n ≈ √(2 · 2^40 · 10^-6) ≈ 1,5×10^3` códigos emitidos antes de esperar uma colisão em um milhão de rodadas; para um sistema com milhões de objetos, aumentar o corpo ou aceitar a colisão como evento tratado por re-sorteio com unicidade garantida.

Slug estável com histórico:

```
tabela slug(escopo, slug, recurso_id, atual)     # atual: booleano
    # unique(escopo, slug): atuais e antigos juntos, então slug antigo nunca é reatribuído
    # unique(recurso_id) onde atual = verdadeiro

func resolver(escopo, slug):
    s = buscar(slug, escopo, slug)
    se nao s: return 404
    se s.atual: return 200(recurso(s.recurso_id))
    return redirecionamento_permanente(url(slug_atual_de(s.recurso_id)))

func definir_slug(escopo, recurso, titulo, tentativas_max):   # criar e renomear (política mutável)
    base = gerar_slug(titulo)
    em uma transação:
        travar(recurso.id)                       # serializa renomeações do mesmo recurso
        para candidato em [base, base + "-2", base + "-3", ...] ate tentativas_max:
            inserir_se_ausente(slug, escopo, candidato, recurso.id, atual = falso)
            se dono(escopo, candidato) == recurso.id: sair do laço   # recém-inserido ou já dele
        se nenhum candidato ficou com o recurso: erro "slug indisponível"
        marcar atual = falso no slug atual do recurso
        marcar atual = verdadeiro em candidato
```

Voltar a um título antigo (A → B → A) reaproveita a linha do próprio recurso, e repetir a chamada não muda nada. Dois recursos que pedem o mesmo slug ao mesmo tempo são decididos pela restrição única: o segundo recebe o sufixo.

ID derivado de nome (rotina idempotente):

```
ESPACO_PEDIDOS_EXTERNOS = <identificador de espaço de nomes gerado uma vez e documentado>

func id_derivado(origem, chave_externa):
    nome = canonico(origem) + "\u0000" + canonico(chave_externa)   # separador não ambíguo
    return uuid_baseado_em_nome(ESPACO_PEDIDOS_EXTERNOS, nome)     # hash forte, versão documentada
```

## Referências

**Livros**

- J. Verhoeff, *Error Detecting Decimal Codes*, Mathematical Centre Tracts 29, 1969 (série do instituto nacional de matemática e informática dos Países Baixos), introdução e capítulos sobre detecção de erros de transcrição — https://ir.cwi.nl/pub/13045 — embasa: origem do algoritmo de grupo diedral, detecta todo erro de um dígito e toda troca adjacente (não aberto: citado por conhecimento consolidado; a página do repositório foi aberta, mas o PDF de 10 MB excedeu o limite de leitura. A cobertura de erros do algoritmo está confirmada pelas páginas da Wikipedia sobre Verhoeff e Damm listadas abaixo).

**Artigos/papers**

- IETF, *RFC 4648: The Base16, Base32, and Base64 Data Encodings* — https://www.rfc-editor.org/rfc/rfc4648 — embasa: alfabeto seguro para URL e nome de arquivo (seção 5), alfabeto base 32 (seção 6), variante com ordem preservada (seção 7), padding canônico, rejeição de caracteres fora do alfabeto, considerações de segurança (seção 12: codificação não é cifra, ignorar entrada vira canal encoberto).
- IETF, *RFC 9562: Universally Unique IDentifiers (UUIDs)* — https://www.rfc-editor.org/rfc/rfc9562 — embasa: UUID baseado em nome (versões 3 e 5), preferir a versão com hash mais forte, espaços de nomes, advertência contra usar UUID de nome como chave primária (seção 6.13), formato textual com caixa livre. Aberto até o caractere 100000 de 124175; as seções finais não foram lidas.
- W3C, *Cool URIs for the Semantic Web* — https://www.w3.org/TR/CoolURIs/ — embasa: estabilidade de identificador, não colocar detalhes de implementação na URL.

**Blogs**

- Paul Asjes (Stripe), *Designing APIs for humans: Object IDs*, blog de desenvolvedores — https://dev.to/stripe/designing-apis-for-humans-object-ids-3o5a — embasa: prefixo de tipo, separador de sublinhado e duplo clique, busca polimórfica sem parâmetro de tipo, marcador de ambiente em credenciais, guardar o ID com prefixo como chave primária (resposta do autor nos comentários; base da nota minoritária), arrependimento com prefixos curtos e inconsistentes, introduzir prefixos só em objetos novos.

**Sites/guias de referência**

- Douglas Crockford, *Base 32 Encoding* — https://www.crockford.com/base32.html — embasa: alfabeto de 32 símbolos sem I, L, O, U; decodificação com mapeamento de ambíguos; saída em maiúsculas; hífens ignorados; símbolo de verificação módulo 37 com cinco símbolos extras.
- Sqids — https://sqids.org/ e https://sqids.org/faq — embasa: ofuscação reversível não é cifra nem hash, IDs decodificáveis por quem tem o alfabeto, não usar para IDs de usuário, comportamento da lista de bloqueio, recodificar para validar IDs canônicos, mudar alfabeto ou lista de bloqueio quebra consistência.
- Wikipedia, *Luhn algorithm* — https://en.wikipedia.org/wiki/Luhn_algorithm — embasa: passos do algoritmo, detecta erro de um dígito e quase toda troca adjacente, falha em 09 ↔ 90 e nos gêmeos 22 ↔ 55, 33 ↔ 66 e 44 ↔ 77, extensão módulo N, proteção contra erro acidental e não malicioso.
- Wikipedia, *Verhoeff algorithm* — https://en.wikipedia.org/wiki/Verhoeff_algorithm — embasa: grupo diedral, todo erro de um dígito e toda troca adjacente, tabelas necessárias.
- Wikipedia, *Damm algorithm* — https://en.wikipedia.org/wiki/Damm_algorithm — embasa: quasigrupo, mesma cobertura básica que Verhoeff, só dígitos, zeros à esquerda não alteram o verificador.
- Wikipedia, *ISO/IEC 7064* — https://en.wikipedia.org/wiki/ISO/IEC_7064 — embasa: sistemas de caractere de verificação para strings alfanuméricas e as classes de erro visadas; variantes específicas por conhecimento consolidado, não confirmadas na página.
- Wikipedia, *Birthday problem* — https://en.wikipedia.org/wiki/Birthday_problem — embasa: `p ≈ 1 − e^(−n²/(2d))`, `n ≈ √(2dp)` e tabela de colisão por tamanho de espaço.
- W3C, *Cool URIs don't change* — https://www.w3.org/Provider/Style/URI — embasa: o que deixar fora da URL (autor, assunto, status, extensão), tratar a URL como espaço de nomes abstrato.
