---
assunto: apis-e-contratos
topico: compatibilidade-e-evolucao-de-schema
resumo: "Como classificar mudanças de contrato como compatíveis ou incompatíveis, escrever consumidores tolerantes, evoluir formatos textuais e binários, detectar quebras por comparação de especificações e tratar mudanças de comportamento invisíveis ao schema."
quando_ler: "ao alterar requisição, resposta ou schema de mensagem já publicado; ao escrever um consumidor de API de terceiros; ao configurar a verificação automática de quebra no pipeline de publicação"
relacionados: [apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/04-apis-rpc-e-linguagens-de-definicao-de-interface, apis-e-contratos/06-descricao-formal-de-contratos, apis-e-contratos/07-convencoes-de-representacao-de-dados, apis-e-contratos/09-paginacao, apis-e-contratos/15-schema-de-eventos-como-contrato, apis-e-contratos/16-versionamento-de-api, apis-e-contratos/17-deprecacao-e-sunset, apis-e-contratos/24-governanca-e-ciclo-de-vida-de-apis, banco-de-dados/INDICE, testes-e-qualidade, entrega-continua]
---
# Compatibilidade retroativa e evolução de schema

## Conceitos

**Compatibilidade** é propriedade de um par (produtor, consumidor) em duas versões distintas. Não é propriedade de uma mudança isolada: a mesma mudança pode ser segura para um consumidor e quebrar outro. Toda classificação precisa nomear de que lado da conversa se fala.

**Direções** (definição por quem lê o quê):

| Termo | Significado | Quem o garante |
|---|---|---|
| Compatível para trás | Código novo lê dados escritos por código antigo | Quem escreve o código novo, que conhece o formato antigo |
| Compatível para frente | Código antigo lê dados escritos por código novo | O código antigo, que precisa ignorar o que não conhece, sem perdê-lo |
| Compatível total | As duas direções valem | Regras do formato e disciplina do produtor e do consumidor |

Para uma API de requisição e resposta, a direção relevante depende da posição do componente:

- **Requisição**: o cliente é o escritor e o servidor é o leitor. Um servidor novo recebendo cliente antigo exige compatibilidade para trás na requisição. Um cliente novo falando com servidor antigo (reversão de implantação, instâncias mistas) exige compatibilidade para frente.
- **Resposta**: o servidor é o escritor e o cliente é o leitor. Cliente antigo recebendo resposta nova exige compatibilidade para frente na resposta. Como clientes de terceiros não atualizam no ritmo do produtor, essa é a direção que mais quebra na prática.
- **Eventos e dados armazenados**: escritores e leitores de gerações diferentes coexistem por tempo longo e indefinido. Valem as duas direções.

**Três camadas de compatibilidade** (todas precisam valer):

1. **Compatibilidade de código-fonte**: o consumidor recompila com a nova biblioteca ou o novo código gerado, sem mudar nada.
2. **Compatibilidade de fio (wire)**: os bytes trocados continuam interpretáveis, incluindo serialização.
3. **Compatibilidade semântica**: o consumidor continua recebendo o que um desenvolvedor razoável esperaria. É a camada que nenhum schema captura.

**Quem é consumidor importa.** Classificar a mudança exige conhecer o conjunto de consumidores:

- Consumidores sob o mesmo controle de implantação (mesmo time, implantação coordenada) toleram mais, e a ordem de implantação resolve a diferença (ver [13](./13-operacoes-de-longa-duracao.md) para operações assíncronas e o tópico de entrega contínua em [../entrega-continua/](../entrega-continua/)).
- Consumidores externos, clientes móveis em campo, integrações de parceiros e dados já gravados não têm janela de atualização controlável. Para eles, tudo o que foi publicado é compromisso permanente até que a [deprecação](./17-deprecacao-e-sunset.md) termine.

**Lei de Hyrum.** Com usuários suficientes, todo comportamento observável será dependido por alguém, independentemente do que o contrato prometa. Consequência: o contrato real é maior que o contrato escrito. Ordem de itens, texto de mensagens de erro, latência, formato de identificadores e campos "extras" viram interface de fato. A classificação "compatível" baseada só no schema é, portanto, limite inferior de segurança, não garantia.

**Princípio da robustez (Postel).** "Seja conservador no que envia, liberal no que aceita." Aplicado a contratos, tem uma forma boa e uma forma perigosa:

- Forma boa: o **leitor tolerante**. Ler apenas o que se usa, ignorar o resto, não quebrar com extensões compatíveis.
- Forma perigosa: aceitar entrada malformada ou ambígua e "corrigi-la". Cada interpretação permissiva vira comportamento dependido (Lei de Hyrum) e torna-se impossível de apertar depois. Por isso há uma posição oposta, adotada por guias de API maduros: o **servidor** deve ser conservador também na entrada (rejeitar campos desconhecidos), enquanto o **cliente** deve ser tolerante na saída recebida. A tolerância é obrigação de quem lê dados que não controla, não licença para aceitar qualquer coisa.

**Leitor tolerante (tolerant reader).** Padrão de consumidor que reduz acoplamento ao formato do produtor:

- lê apenas os elementos de que precisa e ignora o restante;
- faz o mínimo de suposições estruturais (busca o campo, não o caminho inteiro e a ordem);
- centraliza a interpretação do payload em um ponto (camada anticorrupção ou objeto de transferência), de modo que o resto do sistema não depende da serialização;
- não valida o schema inteiro do produtor, valida apenas o que usa;
- ao reescrever o recurso para o produtor (atualização completa), não descarta campos desconhecidos recebidos.

**Escritor magnânimo** é o complemento: o produtor emite o formato mais simples e estável possível, sem depender de que o consumidor seja tolerante além do combinado.

**Formatos e o que cada um dá de graça:**

| Família | Identificação do campo | O que a ferramenta resolve | O que sobra para o humano |
|---|---|---|---|
| Binário com tags numeradas | Número do campo no fio; nome fora do fio | Pular campos desconhecidos (o tipo de fio permite saltar); renomear é seguro | Nunca reutilizar número; não mudar tipo; não mudar default |
| Binário com schema por nome | Nome do campo; ordem posicional no fio; schema do escritor necessário para decodificar | Resolução automática entre schema do escritor e do leitor, com promoções de tipo e aliases | Todo campo adicionado ou removido precisa de valor padrão; registrar versão do schema por registro |
| Textual autodescritivo (chave e valor) | Nome do campo no fio | Nada além de ignorar chaves desconhecidas, se o leitor for escrito para isso | Tudo: renomear, tipos, enums, presença, nulos, valores padrão |

Formatos textuais não carregam regra de evolução embutida. A disciplina vem do contrato escrito e do leitor tolerante. Formatos binários com schema transformam parte da disciplina em verificação mecânica, mas apenas no nível de fio: a camada semântica continua manual.

**Presença e valor padrão.** Em formato com presença implícita, "ausente" e "valor padrão" são indistinguíveis. Isso é problema de evolução: quando um campo novo é lido de dado antigo, o leitor recebe o padrão e não sabe que o produtor nunca o preencheu. Se a distinção importa, o campo precisa de presença explícita desde o início, porque mudar depois altera a semântica (ver [01](./01-fundamentos-de-design-de-api-e-contrato.md) e [07](./07-convencoes-de-representacao-de-dados.md)).

**Preservação de campos desconhecidos.** Um leitor antigo que desserializa, modifica e reserializa um registro pode apagar silenciosamente campos que não conhece. Em formatos binários com tags, o campo desconhecido costuma ser preservado se o caminho for binário e de cópia completa, e perdido ao passar por representação textual ou cópia campo a campo. Essa perda é o modo clássico de falha de compatibilidade para frente em leitura-modificação-escrita.

**Expandir e contrair aplicado a contratos.** Mudança incompatível vira sequência de mudanças compatíveis:

1. **Expandir**: adicionar o novo elemento (campo, operação, valor) sem retirar o antigo. Os dois coexistem; o produtor preenche os dois.
2. **Migrar**: consumidores passam a usar o novo elemento; medir uso do antigo.
3. **Contrair**: depois que o uso do antigo chegar a zero (ou ao fim do prazo de [deprecação](./17-deprecacao-e-sunset.md)), remover o antigo.

O mesmo vale para renomeação: renomear equivale a remover e adicionar. A técnica no nível de banco de dados está em [../banco-de-dados/INDICE.md](../banco-de-dados/INDICE.md) e a ordem de implantação entre schema e aplicação em [../entrega-continua/](../entrega-continua/); este tópico cobre apenas o contrato exposto.

## Regras

### Classificação

1. **DEVE** classificar cada mudança contra o contrato publicado, e não contra a implementação, para cada papel do schema: somente entrada, somente saída ou ambos. Porque: a mesma mudança é segura em um papel e quebra em outro (ampliar um enum é seguro em entrada e perigoso em saída).
2. **DEVE** tratar como incompatível toda mudança que remova ou renomeie elemento publicado, altere o tipo de um campo, ou mude sua semântica, mesmo que o novo tipo seja compatível no fio. Porque: ferramentas e código gerado dos consumidores dependem do nome e do tipo, e o consumidor não controla o momento da atualização.
3. **DEVE** considerar incompatível adicionar campo obrigatório a uma requisição existente. Porque: clientes antigos não o enviam e passam a falhar.
4. **DEVE** considerar incompatível tornar obrigatório um campo opcional de entrada, reduzir o conjunto de valores aceitos na entrada ou apertar uma validação (tamanho, formato, faixa). Porque: requisições que funcionavam passam a ser rejeitadas.
5. **DEVE** considerar incompatível remover ou tornar opcional um campo que a resposta sempre preenchia, e deixar de preencher campo antes preenchido. Porque: o consumidor tem direito de contar com o que o contrato diz que existe.
6. **DEVE** considerar incompatível ampliar o conjunto de valores de um enum **de saída** quando o contrato o declarou fechado. Porque: o cliente pode ter `switch` exaustivo sem caso padrão.
7. **DEVE** considerar incompatível mudar o formato ou o algoritmo de construção de um valor, inclusive em campo somente de saída (identificadores, tokens opacos, tamanho, codificação, família de endereços). Porque: consumidores armazenam, ordenam, comparam e fazem análise sintática desses valores (Lei de Hyrum).
8. **DEVE** considerar incompatível mudar um valor padrão estático, ou a regra de serialização de valores iguais ao padrão (omitir versus emitir). Porque: leitores com presença implícita não distinguem as duas situações, e o comportamento muda sem mudar o schema.
9. **DEVE** considerar incompatível adicionar paginação a uma operação que retornava tudo, a menos que o tamanho de página padrão seja pelo menos o maior retorno anterior. Porque: clientes antigos assumirão que a primeira página é o conjunto completo (ver [09](./09-paginacao.md)).
10. **DEVE** tratar como compatíveis, em geral: adicionar campo opcional à requisição com comportamento idêntico ao anterior quando ausente; adicionar campo à resposta; adicionar operação, recurso ou tipo novo; adicionar valor a enum de entrada; relaxar validação de entrada; tornar opcional um campo obrigatório **apenas de entrada**. Porque: nenhum consumidor correto, escrito como leitor tolerante, depende do contrário.
11. **DEVE** tratar mudança de comportamento observável (ver seção de mudanças semânticas abaixo) com o mesmo rigor de mudança de schema. Porque: quebra o consumidor igualmente, e nenhuma ferramenta de comparação de schema a vê.
12. **DEVERIA** considerar "compatível" apenas uma mudança que o conjunto real de consumidores tolera; para API pública ou de parceiros, adotar a classificação conservadora. Porque: o produtor não enxerga o código dos consumidores.

### Estrutura do contrato para permitir evolução

13. **DEVE** retornar objeto (estrutura com campos nomeados) como raiz da resposta, nunca lista ou mapa nus. Porque: só objetos aceitam campos novos (metadados, paginação, links) sem quebrar (ver [07](./07-convencoes-de-representacao-de-dados.md)).
14. **DEVE** declarar enums de saída como abertos quando o produtor não controla todos os valores futuros (lista de exemplos mais regra de comportamento padrão), e fechados apenas quando a lista é completa por natureza. Porque: enum fechado em saída transforma qualquer valor novo em quebra.
15. **DEVERIA** incluir valor "não especificado" com número ou literal zero como primeiro valor de todo enum. Porque: valores novos lidos por consumidor antigo caem em um padrão seguro, e não em um valor semanticamente válido por acidente.
16. **DEVERIA** modelar com enum, e não booleano, qualquer escolha que possa ganhar um terceiro estado. Porque: trocar booleano por enum é mudança de tipo, portanto incompatível.
17. **DEVE** documentar a regra de comportamento do consumidor para valores desconhecidos de enum, códigos de status não especificados e campos desconhecidos no contrato. Porque: é a metade do contrato que torna as extensões compatíveis.
18. **DEVERIA** declarar objetos como extensíveis por padrão no contrato (nunca "sem propriedades adicionais"). Porque: o fechamento do schema impede o produtor de acrescentar campos compatíveis.
19. **DEVERIA** manter a entrada estrita no servidor: rejeitar campos desconhecidos com erro de validação claro, a menos que o contrato defina extensões explícitas. Porque: ignorar silenciosamente um campo mal digitado ou futuro faz o cliente achar que a operação aplicou algo que não aplicou, e fixa o comportamento tolerante como dependência.
20. **DEVE** documentar a decisão de rejeitar ou ignorar campos desconhecidos na entrada. Porque: as duas escolhas são legítimas, mas misturá-las entre endpoints é inconsistência dependida pelos consumidores.

### Regras para formatos binários com tags numeradas

21. **DEVE** adicionar campos apenas com número novo e nunca alterar o número de campo existente. Porque: mudar o número equivale a remover o campo e criar outro.
22. **DEVE** reservar números e nomes de campos e valores de enum removidos, com verificação automática do compilador do schema. Porque: reutilizar número reinterpreta dados antigos, em logs, filas e armazenamento, como o novo campo.
23. **DEVE** tratar como incompatível a mudança de tipo de campo, ainda que pares de tipos sejam compatíveis no fio (inteiros de larguras diferentes, texto e bytes, escalar e lista). Porque: truncamento, perda de dados e diferença entre codificação compactada e não compactada aparecem só em dados reais; consumidores externos não coordenam a implantação.
24. **EVITAR** mudar valor padrão de campo. Porque: gera dessincronia entre versões que coexistem.
25. **EVITAR** campo obrigatório no schema binário. Porque: remover um campo obrigatório quebra todo leitor antigo, e obrigatoriedade é regra de aplicação que pode ser documentada e validada fora do formato.
26. **DEVE** passar registros por caminho binário de cópia completa quando o processo apenas repassa ou atualiza parte do registro. Porque: representações textuais e cópia campo a campo descartam campos desconhecidos.
27. **EVITAR** formato textual derivado do schema binário como formato de intercâmbio. Porque: renomear campo ou valor de enum, seguro no binário, quebra o leitor do texto.
28. **EVITAR** depender da estabilidade byte a byte da serialização (chaves de cache, assinaturas, comparação de bytes). Porque: a serialização canônica não é garantida entre versões e linguagens.

### Regras para formatos binários com schema por nome

29. **DEVE** dar valor padrão a todo campo adicionado e só remover campos que tinham valor padrão. Porque: o leitor novo precisa preencher o campo ausente nos dados antigos, e o leitor antigo precisa preencher o campo removido nos dados novos.
30. **DEVE** conhecer o schema exato do escritor em todo dado lido: schema no cabeçalho do arquivo, negociado na conexão, ou identificador de versão por registro apontando para um registro central de schemas. Porque: sem o schema do escritor a decodificação é impossível.
31. **DEVE** renomear em duas etapas: primeiro leitores passam a conhecer o nome novo com o antigo como alias, depois escritores trocam o nome. Porque: o nome é a identidade do campo.
32. **DEVE** modelar opcionalidade como união com o tipo nulo e colocar o novo ramo de união em leitores antes de qualquer escritor poder emiti-lo. Porque: leitor antigo sem o ramo falha ao ler.
33. **DEVE** restringir promoções de tipo às que o formato define (larguras numéricas crescentes, texto e bytes), e testar a resolução entre todos os pares (escritor, leitor) em uso. Porque: promoção segura no schema pode perder precisão em ponto flutuante.

### Regras para formatos textuais

34. **DEVE** impor o leitor tolerante em todo consumidor de formato textual: ignorar campos desconhecidos, não depender de ordem de campos ou de itens de objeto, não depender de espaços ou de formatação. Porque: o formato não entrega esses invariantes.
35. **DEVE** tratar nulo, ausente e vazio como estados distintos no contrato e documentá-los. Porque: leitores diferentes colapsam esses estados de formas diferentes, e a mudança de um para outro é incompatível.
36. **DEVE** representar números de precisão ou magnitude grande (identificadores, valores monetários) como texto ou como inteiro de escala fixa no contrato. Porque: leitores com ponto flutuante perdem dígitos, e trocar a representação depois é mudança de tipo.
37. **DEVE** considerar incompatível renomear campo ou valor de enum, pois o nome é a identidade no fio. Porque: não há número de campo para sustentar a identidade.

### Consumidor

38. **DEVE** ler somente o que usa, ignorar campos desconhecidos, tratar valor desconhecido de enum com comportamento padrão seguro e tratar códigos de status não especificados pela classe correspondente. Porque: é o conjunto mínimo que torna compatíveis todas as extensões aditivas.
39. **DEVE** preservar campos desconhecidos ao reenviar um recurso lido, ou usar atualização parcial (ver [11](./11-contrato-de-escrita-e-concorrencia.md)). Porque: a reescrita completa com campos faltantes apaga dados que o consumidor sequer conhecia.
40. **DEVE** isolar o modelo do produtor atrás de uma única camada de tradução. Porque: uma mudança de formato afeta um arquivo, e não o sistema.
41. **DEVE** fixar a versão do contrato que o consumidor foi construído para falar, quando o produtor oferecer essa opção, em vez de depender do padrão da conta ou do servidor. Porque: o padrão pode mudar sob o consumidor (ver [16](./16-versionamento-de-api.md)).
42. **EVITAR** código gerado a partir do schema que falhe com campos desconhecidos (desserializador estrito) em consumidor de API que o time não controla. Porque: transforma qualquer adição compatível em quebra.
43. **EVITAR** validar a resposta inteira contra o schema do produtor em produção. Porque: a validação completa cria acoplamento a campos que o consumidor não usa e dá falsa sensação de segurança; validar apenas os campos usados.
44. **DEVERIA** expressar as expectativas do consumidor como testes executáveis que o produtor possa rodar no seu pipeline (ver [testes-e-qualidade](../testes-e-qualidade/) para a técnica de testes de contrato). Porque: dá ao produtor visibilidade de quem usa o quê antes de mudar.

### Produtor e processo

45. **DEVE** automatizar a detecção de quebra comparando a especificação nova com a última publicada, e bloquear a publicação em caso de achado de severidade de erro sem aprovação explícita registrada. Porque: revisão humana não vê todas as combinações (ver [06](./06-descricao-formal-de-contratos.md)).
46. **DEVE** executar a comparação separadamente para cada papel (entrada, saída) e contra todas as versões em suporte, não só a anterior. Porque: duas mudanças compatíveis consecutivas podem compor uma incompatível com a versão mais velha em campo.
47. **DEVE** comparar também o contrato gerado do código (e não só o arquivo escrito à mão), ou garantir que ambos sejam a mesma fonte. Porque: contrato que diverge da implementação detecta quebra que não existe e deixa passar a que existe.
48. **DEVE** manter o registro de mudanças com a classificação de cada alteração (compatível, incompatível, comportamental). Porque: é o insumo do consumidor para decidir quando atualizar.
49. **DEVERIA** publicar versões frequentes sem quebras e agrupar quebras necessárias em marcos raros e anunciados. Porque: o consumidor aprende a atualizar sem medo e a janela de risco fica concentrada (ver [16](./16-versionamento-de-api.md)).
50. **DEVE** aplicar a sequência expandir, migrar, contrair, com medição de uso do elemento antigo, para qualquer mudança incompatível necessária, e só então iniciar a [deprecação](./17-deprecacao-e-sunset.md). Porque: remover sem medir quebra consumidores que o produtor não conhece.
51. **DEVERIA** marcar elementos experimentais com nível de estabilidade explícito no contrato, e excluí-los do bloqueio de quebra. Porque: deixa claro o que o produtor se compromete a manter.

### Mudanças que não aparecem no schema

52. **DEVE** tratar como incompatível mudar a semântica de um campo (unidade, fuso, moeda, base de contagem, significado de nulo), ainda que tipo e nome sejam iguais. Porque: o consumidor continua funcionando e produzindo resultado errado, sem erro.
53. **DEVE** tratar como incompatível mudar as garantias de ordenação, de unicidade, de consistência ou de efeito colateral que o contrato declarou. Porque: consumidores constroem lógica sobre elas.
54. **DEVERIA** documentar explicitamente como "não garantido" o que o produtor quer ter liberdade de mudar (ordem sem ordenação declarada, texto de mensagens, formato de identificadores opacos, latência). Porque: reduz a superfície da Lei de Hyrum, embora não a elimine.
55. **DEVERIA** randomizar ou variar deliberadamente o que não é garantido, quando houver risco de dependência (ordem de itens, identificadores). Porque: impede que um comportamento acidental se torne contrato de fato.
56. **DEVE** introduzir mudança de comportamento observável atrás de seletor explícito (versão, opção por requisição, marcador de recurso) com padrão igual ao comportamento antigo, quando a mudança for desejável mas incompatível. Porque: o consumidor opta no seu ritmo.
57. **DEVERIA** tratar mudanças de desempenho que ultrapassem o que consumidores conhecidos toleram (tempo-limite, taxa) como mudança de contrato, anunciada e medida. Porque: tempos-limite do consumidor fazem parte do acoplamento real.
58. **DEVERIA** medir o uso real (campos lidos, valores de enum recebidos, parâmetros enviados) por consumidor. Porque: converte o julgamento sobre "quem depende disto" em dado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Precisa de campo novo na resposta | Adicione como opcional, documente o padrão do consumidor | Se o campo for obrigatório para uma operação nova, crie operação nova |
| Precisa de campo novo na requisição | Adicione como opcional, com comportamento sem o campo idêntico ao anterior | Se for obrigatório para a lógica, crie operação ou recurso novo |
| Precisa renomear | Expanda (novo nome, mantém o antigo preenchido), migre, contraia | Se o formato tem número de campo, só o nome muda, mantendo número e reservando o nome antigo |
| Precisa mudar tipo | Adicione campo novo com o tipo novo; contraia o antigo depois | Em formato binário nominal, use promoção definida pelo formato e teste todas as combinações |
| Precisa ampliar enum de saída | Só se o enum foi declarado aberto e o contrato define o comportamento padrão | Se foi declarado fechado, trate como quebra: novo campo ou nova versão |
| Precisa tornar campo de entrada obrigatório | Não faça no recurso existente | Operação nova, ou aceite o padrão do servidor na ausência |
| Precisa adicionar paginação a lista que retornava tudo | Padrão de tamanho de página maior ou igual ao maior retorno anterior | Operação nova paginada, com a antiga marcada para deprecação |
| Consumidores todos sob seu controle e implantação coordenada | Pode aceitar mudança incompatível em duas etapas de implantação | Consumidor externo: tudo exige expandir e contrair |
| A mudança altera comportamento, não schema | Seletor explícito com padrão antigo, mais registro de mudanças | Se o seletor for inviável, marco anunciado com versão nova do contrato |
| Elemento desconhecido chega no consumidor | Ignorar campo; valor padrão para enum; classe de status | Se o consumidor é o único dono do dado, falhar alto é aceitável e documentado |
| Servidor recebe campo desconhecido | Rejeitar com erro de validação, se a política for estrita | Ignorar apenas por decisão documentada e uniforme na API |
| Mudança é incompatível e inevitável | [Versionamento](./16-versionamento-de-api.md) e [deprecação](./17-deprecacao-e-sunset.md) | — |

> Nota (posição minoritária): o princípio de Postel, entendido literalmente ("seja liberal no que aceita"), é questionado por parte da literatura de protocolos e por guias de API que mandam o servidor rejeitar campos desconhecidos na entrada. A posição dominante deste tópico: tolerância no **consumidor de saída**, rigor no **servidor de entrada**.

> Nota (posição minoritária): alguns guias de API toleram mudar o tipo de campo quando o formato binário é compatível no fio. A posição dominante em guias de contrato público é tratar como incompatível, porque a compatibilidade de fio não cobre código gerado, truncamento nem leitura em representação textual.

> Nota (posição minoritária): parte da literatura dá a compatibilidade para frente como mais difícil e a para trás como "geralmente fácil". Para API pública com cliente em campo, a prática inverte: o risco real está em ampliar saídas e em mudar semântica, e ambas exigem disciplina de produtor.

## Checklist

**Ao planejar**

- [ ] Identifiquei os consumidores (internos coordenados, externos, parceiros, dados gravados, clientes móveis) e quem controla a implantação de cada um.
- [ ] Para cada elemento novo, defini papel (entrada, saída, ambos) e direção de compatibilidade exigida.
- [ ] Enums de saída estão declarados abertos, com regra de comportamento padrão documentada.
- [ ] Respostas têm objeto na raiz; listas e mapas nus não são raiz.
- [ ] A política de campo desconhecido na entrada está decidida e documentada.
- [ ] Defini quais comportamentos são garantidos e quais são explicitamente não garantidos.
- [ ] Defini o formato de intercâmbio e as regras de evolução dele (tags numeradas, nominal ou textual).
- [ ] Tenho dados de uso por campo e por consumidor, ou plano para obtê-los.

**Ao revisar**

- [ ] Nenhum elemento publicado foi removido, renomeado ou teve o tipo alterado sem o ciclo expandir, migrar, contrair.
- [ ] Nenhum campo obrigatório novo em requisição existente; nenhuma validação de entrada mais estrita.
- [ ] Nenhum valor novo de enum de saída fechado; nenhum campo antes preenchido deixou de ser.
- [ ] Formato, algoritmo de construção, padrão e serialização de valores existentes não mudaram.
- [ ] Mudanças de ordenação, unicidade, consistência, efeito colateral e desempenho foram avaliadas como mudanças de contrato.
- [ ] Números e nomes removidos (campos, valores de enum) estão reservados.
- [ ] A comparação automática de especificações rodou para entrada e saída, contra todas as versões em suporte, e o resultado foi arquivado.
- [ ] O registro de mudanças classifica cada alteração e nomeia a ação exigida do consumidor.
- [ ] Consumidores novos leem apenas o que usam e preservam campos desconhecidos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Campo existente renomeado "porque o nome estava feio" | Expandir e contrair; em formato com número de campo, só o rótulo muda |
| Número de campo reutilizado para outro dado | Reservar números removidos; falha de build se reutilizado |
| Tipo alterado de inteiro para texto (ou o inverso) em campo publicado | Campo novo com o tipo novo; contrair o antigo depois |
| Valor novo de enum de saída quebra consumidor com `switch` exaustivo | Declarar enums abertos; valor "não especificado"; comportamento padrão documentado |
| Resposta com lista nua na raiz que precisa de metadado de paginação | Objeto na raiz desde o início; hoje, operação nova com objeto na raiz |
| Desserializador estrito (rejeita campo desconhecido) em consumidor de API de terceiros | Leitor tolerante com camada de tradução única |
| Cliente lê, modifica e reenvia o recurso inteiro e apaga campos novos | Atualização parcial, ou preservar campos desconhecidos |
| Servidor ignora silenciosamente campo digitado errado e responde sucesso | Rejeitar campo desconhecido na entrada, com erro claro |
| Mudança de padrão de campo (por exemplo, de zero para um) "sem mudar schema" | Tratar como incompatível; seletor explícito ou campo novo |
| Lista passou a vir paginada com tamanho padrão pequeno | Padrão maior ou igual ao retorno anterior, ou operação nova |
| Ordem dos itens mudou após otimização e consumidores quebram | Documentar ordem como não garantida e variar deliberadamente; ou declarar a ordenação |
| Texto de mensagem de erro mudou e integração que o analisa falhou | Código de erro estável e legível por máquina; mensagem declarada como não garantida (ver [10](./10-formato-de-erro.md)) |
| Contrato escrito à mão diverge do código | Gerar o contrato do código, ou o código do contrato, e comparar no pipeline |
| Comparação automática só contra a versão anterior | Comparar contra todas as versões em suporte |
| Validação completa do schema do produtor no consumidor | Validar somente campos usados |
| "Compatível porque o schema aceita" para mudança semântica (unidade, fuso) | Tratar como incompatível; campo novo ou versão |
| Remoção de campo "ninguém usa" sem medir | Medir uso por consumidor antes; contrair com [deprecação](./17-deprecacao-e-sunset.md) |
| Booleano que virou texto para suportar terceiro estado | Enum desde o começo, mesmo com dois valores |

## Exemplo agnóstico

**1. Classificação por papel** (pseudocódigo da regra aplicada pelo verificador de quebra):

```
function classificar(mudanca, papel):        // papel: ENTRADA | SAIDA | AMBOS
  se mudanca.tipo == REMOVER_ELEMENTO:                  retornar INCOMPATIVEL
  se mudanca.tipo == RENOMEAR_ELEMENTO:                 retornar INCOMPATIVEL   // = remover + adicionar
  se mudanca.tipo == ALTERAR_TIPO:                      retornar INCOMPATIVEL
  se mudanca.tipo == ADICIONAR_CAMPO:
      se papel inclui ENTRADA e mudanca.obrigatorio:    retornar INCOMPATIVEL
      retornar COMPATIVEL
  se mudanca.tipo == AMPLIAR_ENUM:
      se papel == ENTRADA:                              retornar COMPATIVEL
      se enum.declarado_aberto:                         retornar COMPATIVEL_COM_CUIDADO
      retornar INCOMPATIVEL
  se mudanca.tipo == REDUZIR_ENUM:
      se papel inclui ENTRADA:                          retornar INCOMPATIVEL
      retornar COMPATIVEL
  se mudanca.tipo == TORNAR_OBRIGATORIO:
      se papel inclui ENTRADA:                          retornar INCOMPATIVEL   // vale para AMBOS
      retornar COMPATIVEL                               // só saída: a resposta passa a garantir mais
  se mudanca.tipo == TORNAR_OPCIONAL:
      se papel inclui SAIDA:                            retornar INCOMPATIVEL   // vale para AMBOS
      retornar COMPATIVEL
  retornar REVISAO_HUMANA                               // comportamento, semântica, desempenho

testes com papel AMBOS (schema usado na requisição e na resposta):
  TORNAR_OBRIGATORIO -> INCOMPATIVEL
  TORNAR_OPCIONAL    -> INCOMPATIVEL
  REDUZIR_ENUM       -> INCOMPATIVEL
```

**2. Esquema neutro: expandir e contrair para renomear** o campo `valor_total` para `total_liquido`:

```
Etapa 1 (expandir)   resposta: { valor_total: "10.00", total_liquido: "10.00" }
                     requisição aceita ambos; se vierem os dois e divergirem, erro
Etapa 2 (migrar)     medir leitura e escrita de valor_total por consumidor
                     comunicar: valor_total em deprecação, data de remoção
Etapa 3 (contrair)   uso de valor_total == 0 ou prazo vencido -> remover
                     reservar o nome valor_total: nunca reutilizar com outro significado
```

**3. Consumidor tolerante** (camada única de tradução):

```
function lerPedido(payload):
  id      = obrigatorio(payload, "id")                       // falha alto se faltar o que é usado
  status  = traduzirStatus(payload.status)                   // valor desconhecido -> DESCONHECIDO
  total   = opcional(payload, "total_liquido")
              ?? opcional(payload, "valor_total")            // aceita as duas gerações
  retornar Pedido(id, status, total)                         // campos extras são ignorados

function traduzirStatus(valor):
  mapa = { "ABERTO": ABERTO, "PAGO": PAGO, "CANCELADO": CANCELADO }
  retornar mapa.obter(valor, DESCONHECIDO)                   // nunca lança exceção por valor novo

function atualizarPedido(pedido_lido, mudancas):
  enviar_parcial(pedido_lido.id, mudancas)                   // não reenvia o recurso inteiro
```

**4. Formato com tags numeradas** (esquema neutro de mensagem):

```
mensagem Pedido:
  1: texto   id
  2: numero  total          // removido na v3
  3: enum    status         // 0 = NAO_ESPECIFICADO
  4: texto   moeda          // adicionado na v2, opcional

reservado números: 2         // removido na v3, nunca reutilizar
reservado nomes:   "total"
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 4 (Encoding and Evolution; na 2ª edição o material de codificação fica no cap. 5) — https://www.oreilly.com/library/view/designing-data-intensive-applications/9781491903063/ch04.html (a página da editora retornou acesso negado ao WebFetch; o conteúdo foi lido por resumo de capítulo em https://vonng.gitbook.io/vonng/content/en/ch4 e confirmado por resenhas listadas em busca) — embasa: compatibilidade para trás e para frente, atualização gradual (rolling upgrade), classes de formatos de codificação e regras de evolução (campos novos opcionais ou com padrão; nunca reutilizar tags) (livro não aberto no texto integral: citado por conhecimento consolidado, confirmado por fontes abertas abaixo)

**Artigos/papers**

- Ian Robinson, *Consumer-Driven Contracts: A Service Evolution Pattern* — https://martinfowler.com/articles/consumerDrivenContracts.html — embasa: schema compatível para trás e para frente, "must ignore", validação mínima pelo consumidor, contratos dirigidos pelo consumidor como insumo de evolução
- Apache Avro, *Specification: Schema Resolution* (1.12.0) — https://avro.apache.org/docs/1.12.0/specification/ — embasa: resolução entre schema do escritor e do leitor, promoções de tipo, padrão obrigatório para campo só do leitor, aliases, regras de união e enum

**Blogs**

- Martin Fowler, *TolerantReader* — https://martinfowler.com/bliki/TolerantReader.html — embasa: leitor tolerante, ler só o necessário, centralização da leitura, princípio de Postel
- Martin Kleppmann, *Schema evolution in Avro, Protocol Buffers and Thrift* — https://martin.kleppmann.com/2012/12/05/schema-evolution-in-avro-protocol-buffers-thrift.html — embasa: evolução por tags numeradas versus por nome, padrões, renomeação em duas etapas, adicionar ramo de união
- Hyrum Wright, *Hyrum's Law* — https://www.hyrumslaw.com/ — embasa: o contrato real inclui todo comportamento observável

**Sites/guias de referência**

- Protocol Buffers, *Updating A Message Type* (guia da linguagem proto3) — https://protobuf.dev/programming-guides/proto3/ — embasa: mudanças seguras e inseguras no fio, campos reservados, campos desconhecidos preservados, valores padrão
- Protocol Buffers, *Proto Best Practices* — https://protobuf.dev/best-practices/dos-donts/ — embasa: reservar números e nomes, não mudar tipo nem padrão, valor não especificado em enum, não usar booleano para estados futuros, evitar formato textual para intercâmbio
- Google API Improvement Proposals, *AIP-180: Backwards compatibility* — https://google.aip.dev/180 — embasa: três camadas de compatibilidade, lista de mudanças compatíveis e incompatíveis, paginação adicionada a lista existente
- Zalando, *RESTful API Guidelines*, seção Compatibility (regras 106 a 115) — https://opensource.zalando.com/restful-api-guidelines/ — embasa: extensões compatíveis por papel (entrada, saída), clientes que aceitam extensões, objeto na raiz, enums abertos, rejeição de campo desconhecido na entrada
- Stripe, *Versioning* — https://docs.stripe.com/api/versioning — embasa: publicação mensal sem quebras e marcos de quebra raros e anunciados; fixar a versão pedida pelo consumidor
- oasdiff, *Breaking changes* — https://github.com/oasdiff/oasdiff/blob/main/docs/BREAKING-CHANGES.md — embasa: detecção automática de quebra por comparação de especificações, severidades de erro e alerta, nível de estabilidade excluído do bloqueio
