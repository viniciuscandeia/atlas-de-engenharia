---
assunto: "design-de-codigo"
topico: "entidades-e-objetos-de-valor"
resumo: "Os dois blocos básicos do modelo de domínio: entidade (identidade e ciclo de vida) e objeto de valor (igualdade por atributos, imutável, com comportamento sem efeitos colaterais), com critérios de escolha, persistência e erros comuns."
quando_ler: "ao modelar um conceito novo do domínio e decidir se ele tem identidade, ao ver primitivos soltos (texto, número) carregando regra de negócio, ao ver tabela ou entidade criada \"por reflexo\" para um conceito sem identidade, ao definir igualdade, hash e imutabilidade de uma classe de domínio, ou ao mapear o modelo para armazenamento."
relacionados: [design-de-codigo/05-fundamentos-de-orientacao-a-objetos, design-de-codigo/07-contratos-invariantes-e-modelagem-com-tipos, design-de-codigo/08-paradigma-funcional-e-imutabilidade, design-de-codigo/11-organizacao-da-logica-de-negocio, design-de-codigo/13-agregados, design-de-codigo/14-servicos-de-dominio-fabricas-e-especificacoes, design-de-codigo/17-padroes-de-mapeamento-objeto-relacional-no-codigo, design-de-codigo/18-repository, design-de-codigo/22-code-smells, planejamento-e-requisitos, tempo-dinheiro-e-identificadores, concorrencia-e-estado, banco-de-dados/03-logica-e-normalizacao, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/07-padroes-de-modelagem-recorrentes]
---
# DDD tático: entidades e objetos de valor

## Conceitos

**Por que a distinção existe.** Rastrear identidade custa: exige um meio de distinguir cada instância, cuidado com ciclo de vida, cuidado com cópias da mesma coisa em lugares diferentes e cuidado com concorrência. Se todo objeto do modelo carrega esse custo, o modelo fica pesado e todos os objetos parecem iguais. A distinção permite aplicar o tratamento caro só onde o domínio o exige e tratar o resto como valores simples, baratos e seguros. É também uma ferramenta de expressão: o tipo diz ao leitor se "este" objeto é "aquela coisa específica" ou "um dado descritivo qualquer com este conteúdo".

**Entidade.** Objeto definido por **identidade**, não por atributos. Representa um fio de continuidade no tempo, que atravessa mudanças de atributos e, muitas vezes, diferentes representações (linha de armazenamento, mensagem, objeto em memória). Duas entidades com os mesmos atributos continuam sendo coisas distintas; uma entidade com atributos diferentes em dois momentos continua sendo a mesma coisa. O modelo precisa definir o que significa "ser a mesma coisa": a identidade deve corresponder às distinções que o domínio faz, venha ela de fora (um número de documento, um código de negócio estável) ou seja um identificador arbitrário criado pelo sistema. A definição da classe deve ficar enxuta, centrada em identidade e ciclo de vida; o comportamento de cálculo e descrição tende a ir para valores.

**Objeto de valor.** Objeto que descreve ou calcula uma característica de algo e **não tem identidade conceitual**: importam seus atributos e a lógica associada. Duas instâncias com os mesmos atributos são **intercambiáveis**. Propriedades que definem o padrão:

- **Igualdade estrutural:** iguais quando o tipo e os atributos relevantes são iguais, nunca por posição em memória nem por identificador.
- **Imutabilidade:** para "mudar" um valor, cria-se outro e troca-se a referência. Isso elimina o erro de aliasing (duas referências para o mesmo objeto, uma altera e a outra "muda sozinha").
- **Funções sem efeitos colaterais:** toda operação devolve um resultado (muitas vezes outro valor do mesmo tipo) e não depende de estado mutável nem altera nada fora de si.
- **Todo conceitual (whole value):** os atributos só têm significado juntos. "50 milhões" sem unidade, ou um valor sem a faixa à qual pertence, não é uma informação completa. O valor agrupa o que só faz sentido junto e expressa o significado do conjunto.
- **Existência dependente:** um valor vive como parte de algo (uma entidade ou outro valor). Não tem ciclo de vida próprio, não é referenciado de fora por identificador, não é "encontrado" nem "apagado" isoladamente.

**Três tipos de igualdade (não confundir).**

| Tipo | Pergunta | Usada para |
|---|---|---|
| Referência | São o mesmo objeto em memória? | Detalhe de implementação; nunca regra de negócio |
| Identificador | Têm o mesmo identificador de domínio? | Entidades |
| Estrutural | Têm o mesmo conteúdo relevante? | Objetos de valor |

**Teste de classificação.** O mesmo conceito pode ser entidade em um contexto e valor em outro. A moeda física é valor no comércio comum e é entidade para quem a controla individualmente por número de série. O endereço postal é valor num cadastro de clientes e entidade num sistema de mapas, com hierarquia e referências. Dinheiro é valor num controle financeiro pessoal, mas cada cédula é entidade num sistema que rastreia notas individualmente. A classificação não é propriedade do conceito: é decisão de modelagem que depende dos casos de uso do contexto. Os testes práticos:

1. Posso trocar uma instância por outra com os mesmos atributos sem que ninguém no domínio perceba? Se sim, é valor.
2. Alguém precisa rastrear **esta** instância ao longo do tempo (histórico, auditoria, quem fez o quê com ela)? Se sim, é entidade.
3. Quando algo nela muda, o domínio pensa "ela mudou" (entidade) ou "agora é outra coisa no lugar" (valor)?
4. Substituindo mentalmente o conceito por um número inteiro, o modelo continua fazendo sentido? Se sim, provavelmente é valor.
5. Algum outro objeto precisa referenciá-la de fora por identificador? Se não, é candidato a valor.

**Histórico.** A diferença que não se apaga entre os dois é a **preservação de histórico**. Entidade é criada, alterada e removida, e tem história. Valor é um instantâneo de um estado, sem história. Permitir que um valor mude é dar-lhe história, o que contradiz o conceito. Por isso vale a regra: se não é possível torná-lo imutável, não é um valor.

**Valores como vocabulário do domínio.** Um valor nomeado (um tipo para "número de telefone", "faixa de datas", "quantidade com unidade", "percentual") faz três coisas ao mesmo tempo: deixa o conceito explícito na linguagem do código, dá um lar único para a validação e as regras do conceito, e impede operações sem sentido (somar dois identificadores, passar a unidade errada). Quando um valor passa a existir, o comportamento relacionado é atraído para ele e forma um componente reutilizável. É o antídoto da **obsessão por primitivos**: texto, número e booleano carregando semântica de negócio.

**Fechamento de operações.** Quando cabe, defina operações cujo tipo de retorno é o mesmo do argumento e do receptor (somar duas quantidades devolve uma quantidade; intersecção de duas faixas devolve uma faixa). Operações fechadas dão uma interface de alto nível sem introduzir dependência de outros conceitos. Aplica-se sobretudo a valores: entidades têm ciclo de vida com significado, não se "conjura" uma nova para responder uma pergunta. Se uma entidade parece precisar de muita computação, procure o valor escondido nela.

**Valores e armazenamento.** O valor não tem identidade, então não tem tabela, coleção ou repositório próprio no modelo. É persistido **como parte do dono**. Detalhes na seção de decisões e no exemplo.

**Escopo deste tópico.** Formato e geração de identificadores, representação de dinheiro e de tempo: ver `../tempo-dinheiro-e-identificadores/`. Fronteira de consistência e agregados: [Agregados](./13-agregados.md). Linguagem ubíqua e contextos delimitados: `../planejamento-e-requisitos/`. Técnica geral de tipos que tornam estados inválidos irrepresentáveis: [Contratos, invariantes e modelagem com tipos](./07-contratos-invariantes-e-modelagem-com-tipos.md). Modelagem de tabelas e chaves: [Chaves e integridade referencial](../banco-de-dados/04-chaves-e-integridade-referencial.md).

## Regras

**Classificação**

1. **DEVE** classificar cada conceito do modelo explicitamente como entidade ou valor (ou serviço), registrando o critério usado. Porque: classificação implícita produz "tudo é entidade" por reflexo e perde a simplicidade dos valores.
2. **DEVERIA** começar pela hipótese de valor e promover a entidade só quando houver necessidade comprovada de rastrear identidade, histórico ou referência externa. Porque: valores são menores, mais seguros e mais fáceis de testar; a maior parte da lógica pode ficar neles, com as entidades como envoltório de mais alto nível.
3. **DEVE** reavaliar a classificação quando surgir um caso de uso novo. Porque: o conceito pode mudar de lado conforme o contexto; entidade sem identidade real deve virar valor e o inverso também ocorre.
4. **DEVERIA** validar candidatos a valor com especialistas do domínio ("duas instâncias iguais são a mesma coisa para vocês?"). Porque: a decisão é de linguagem do domínio, não de técnica.

**Entidades**

5. **DEVE** dar a toda entidade uma identidade definida pelo modelo, estável durante toda a vida e imutável após atribuída. Porque: mudar o identificador cria, de fato, outra entidade e corrompe referências.
6. **DEVE** atribuir a identidade no momento da criação da entidade (por quem a cria, não pelo armazenamento ao gravar), sempre que o modelo permitir. Porque: uma entidade sem identidade durante parte da vida quebra igualdade, uso em coleções de conjunto e referências entre objetos antes da gravação. Formato e estratégia: `../tempo-dinheiro-e-identificadores/`.
7. **DEVE** definir a igualdade da entidade somente pelo identificador de domínio (e tipo). Porque: atributos mudam, identidade não; comparar por atributos faz duas entidades distintas parecerem uma e a mesma, em momentos diferentes, parecer duas.
8. **DEVE** manter fora da igualdade os campos técnicos (versão de concorrência otimista, carimbos de auditoria, chave substituta de armazenamento). Porque: não fazem parte do conceito de ser "a mesma coisa" no domínio.
9. **DEVERIA** representar o identificador como um tipo próprio de valor (identificador de pedido, identificador de cliente) em vez de texto ou número soltos. Porque: impede passar o identificador errado e centraliza a validação do formato.
10. **DEVERIA** expor mudanças de estado como operações com nome do domínio ("confirmar", "cancelar") que preservam invariantes, não como atribuição campo a campo. Porque: a entidade é responsável pelo seu ciclo de vida e pelas regras que o governam.
11. **DEVE** manter a identidade técnica de armazenamento (chave substituta, número de linha) fora da API e das regras de domínio quando ela for diferente da identidade de domínio. Porque: vazamento acopla o modelo ao esquema e permite lógica que depende de detalhe de armazenamento.
12. **DEVE** referenciar outra entidade de outra fronteira por identificador, não por referência direta ao objeto. Porque: respeita a fronteira de consistência (ver [Agregados](./13-agregados.md)).

**Objetos de valor**

13. **DEVE** tornar todo valor imutável: sem setters, campos somente de leitura, estado definido no construtor. Porque: valores intercambiáveis que mudam produzem aliasing e quebram o uso como chave em estruturas baseadas em hash.
14. **DEVE** implementar igualdade e hash a partir do mesmo conjunto de atributos, escolhido de propósito para cada tipo. Porque: um atributo apenas informativo (um comentário de usuário) não deve participar da igualdade; um atributo omitido por esquecimento produz falsos "iguais".
15. **DEVE** garantir que o valor nasce sempre válido: o construtor ou a função de criação verifica as regras e falha no ponto de origem. Porque: o erro aparece perto da causa, e o resto do código dispensa revalidar. Ver [Contratos, invariantes e modelagem com tipos](./07-contratos-invariantes-e-modelagem-com-tipos.md).
16. **DEVE** fazer toda operação do valor devolver um novo valor (ou resultado simples) sem alterar o próprio estado nem depender de relógio, de gerador aleatório, de serviço ou de estado global. Porque: funções sem efeitos colaterais são previsíveis e testáveis sem preparação.
17. **DEVE** copiar (ou receber já imutáveis) as coleções e outros objetos mutáveis recebidos no construtor, e nunca devolver referência mutável ao interior. Porque: a imutabilidade do valor é apenas aparente se o chamador ainda controla uma referência ao estado interno.
18. **DEVERIA** impedir que a classe do valor seja estendida de forma que altere igualdade ou mutabilidade. Porque: uma subclasse pode reintroduzir estado mutável ou redefinir igualdade.
19. **DEVERIA** concentrar no valor a validação de formato, as comparações, as conversões, a formatação e os cálculos que só dependem dos seus atributos. Porque: são regras do conceito, e o valor é o seu lar natural; em serviço, ficam duplicadas e esquecidas.
20. **DEVERIA** compor valores a partir de outros valores e de tipos simples, e não de entidades. Porque: valores não são nós da teia de objetos; referências a entidades prendem o valor a um ciclo de vida.
21. **DEVERIA** oferecer constantes nomeadas para valores especiais (zero, vazio, "nenhum"), por serem imutáveis e portanto seguras de compartilhar. Porque: elimina valores nulos e números mágicos.
22. **DEVERIA** passar variabilidade de comportamento (um formatador, uma estratégia) como parâmetro de método e não como campo do valor. Porque: preserva a igualdade por valor.
23. **EVITAR** valor com identificador, tabela própria com chave visível ao modelo, repositório próprio ou ciclo de vida independente. Porque: se precisa disso, é entidade.
24. **EVITAR** valor mutável. Porque: perde intercambiabilidade; se a mutação é inevitável por exigência do domínio, reclassifique como entidade.

**Coleções e persistência**

25. **DEVERIA** encapsular uma coleção de valores em um tipo próprio, imutável, com operações do domínio (adicionar devolve nova coleção, total, busca, regras de unicidade). Porque: dá nome ao conceito, impede mutação externa e concentra regras sobre o conjunto.
26. **DEVE** persistir valores sempre pela gravação do dono, embutidos no seu registro ou serializados com ele; quando uma coleção exigir estrutura própria, a chave técnica dessa estrutura **NÃO DEVE** aparecer no modelo. Porque: manter o valor sem identidade no modelo e tratar a chave como detalhe do mapeamento.
27. **DEVE** reconstruir valores no mapeamento por meio do mesmo caminho que garante as invariantes, ou por um caminho de reidratação restrito ao mapeamento e não público. Porque: o modelo não pode ganhar construtor vazio e setters públicos só para agradar o armazenamento.
28. **DEVE** tratar a evolução de regras de um valor como problema de dados: invariante nova exige verificar e migrar os valores já armazenados. Porque: reidratar valor antigo por construtor validador pode falhar em produção.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Duas instâncias com os mesmos atributos são intercambiáveis para o domínio | Modele como valor | Modele como entidade |
| O conceito precisa ser rastreado no tempo, auditado ou ter histórico de mudanças | Entidade com identidade explícita | Valor |
| Quando algo muda, a instância pode ser inteiramente substituída por outra | Valor, trocado por inteiro pelo dono | Entidade mutável com operações nomeadas |
| Outros objetos precisam apontar para ele por identificador, de fora do dono | Entidade (e provavelmente raiz de seu próprio agregado: [Agregados](./13-agregados.md)) | Valor embutido no dono |
| O conceito parecia entidade mas tem tabela com chave artificial sem significado de negócio | Converta em valor e embuta as colunas no dono | Mantenha como entidade e documente por quê |
| O conceito é um texto ou número com formato, faixa ou unidade | Valor nomeado com validação no construtor | Primitivo só se não houver regra alguma |
| Atributos viajam sempre juntos por vários métodos e serviços (aglomerado de dados) | Extraia um valor "todo conceitual" | Deixe como parâmetros separados se não houver regra comum |
| Regra de negócio depende só dos atributos de um valor | Mova para dentro do valor | Mantenha em serviço de domínio se envolve várias entidades ([Serviços de domínio](./14-servicos-de-dominio-fabricas-e-especificacoes.md)) |
| Valor tem coleção interna grande, consultada ou alterada isoladamente | Reclassifique os elementos como entidades em outra fronteira | Mantenha coleção de valores pequena dentro do dono |
| Quer igualdade de entidade | Compare tipo e identificador de domínio | Se a identidade ainda não existe, atribua-a na criação em vez de comparar por atributos |
| O armazenamento gera a chave só na gravação | Mantenha identidade de domínio atribuída na criação e a chave gerada como detalhe técnico | Se não for possível, impeça o uso da entidade em conjuntos e comparações antes da gravação |
| Armazenamento relacional, valor de um único atributo | Uma coluna no dono, com conversão no mapeamento | Se o valor é multiatributo, uma coluna por atributo no dono |
| Armazenamento relacional, coleção de valores | Estrutura filha com chave do dono e substituição da coleção inteira; ou serialização no registro do dono | Se a coleção é grande ou consultada de forma independente, reconsidere como entidades |
| Linguagem tem tipo valor por cópia nativo | Use se garantir igualdade e imutabilidade | Classe imutável se herança, mapeamento ou igualdade seletiva forem necessários |

> Nota (posição minoritária 1): a posição dominante (Evans, Khorikov, Vernon) é que valores são imutáveis. Vernon admite que um valor pode ser mutável em casos raros. Adote imutável: o custo de abrir exceção (aliasing, hash instável, concorrência) supera o ganho, e um valor que precisa mudar costuma ser uma entidade.

> Nota (posição minoritária 2): Khorikov recomenda nunca dar tabela própria ao valor, porque a chave artificial sugere entidade e permite que o valor sobreviva ao dono. Na prática, coleções de valores muitas vezes precisam de uma estrutura filha. Aceite-a **desde que** a chave seja técnica, invisível ao modelo, e o ciclo de vida seja o do dono (substituição integral, remoção em cascata). O critério é o modelo não ver identidade, não a ausência de tabela.

> Nota (posição minoritária 3): Fowler observa que entidades geralmente não sobrescrevem igualdade, apoiando-se em uma única representação em memória por contexto de processamento. A prática dominante em modelos de domínio é definir a igualdade da entidade pelo identificador, o que é mais robusto quando a mesma entidade aparece em duas representações. Adote a segunda.

> Nota (posição minoritária 4): um argumento teórico afirma que entidade e valor poderiam ser tratados como a mesma coisa quanto à identidade e à imutabilidade dos campos que formam a identidade; a diferença que persiste é o histórico. Use essa visão para entender a fronteira, mas continue separando os dois tipos no código.

## Checklist

**Ao planejar**

- [ ] Cada conceito candidato foi classificado como entidade, valor ou serviço, com a razão registrada.
- [ ] Os candidatos a entidade passaram pelo teste: precisa de rastreio ao longo do tempo, de histórico ou de referência externa?
- [ ] Os candidatos a valor foram listados a partir de primitivos com formato, faixa ou unidade, e de dados que viajam juntos.
- [ ] A identidade de cada entidade está definida: quem a atribui, quando, e que tipo ela tem.
- [ ] Ficou claro qual é a identidade de domínio e qual (se houver) é a chave técnica de armazenamento.
- [ ] Foi decidido onde cada valor será persistido: embutido no dono, coluna única ou estrutura filha.
- [ ] Coleções de valores têm limite de tamanho esperado; coleção grande foi reavaliada.

**Ao revisar**

- [ ] Nenhum valor tem setter, campo mutável público, referência mutável devolvida ou construtor que guarda coleção do chamador sem copiar.
- [ ] Igualdade e hash de cada valor usam os mesmos atributos, e os atributos escolhidos fazem sentido.
- [ ] Igualdade da entidade usa só o identificador de domínio e o tipo; campos técnicos ficaram de fora.
- [ ] O identificador da entidade não muda depois de atribuído.
- [ ] Valores nascem válidos; não há como construir um valor inválido.
- [ ] Operações de valores são funções sem efeitos colaterais e sem dependência de relógio, serviços ou estado global.
- [ ] Regras que só dependem dos atributos de um valor não estão em serviços.
- [ ] Nenhum valor tem identificador, repositório ou ciclo de vida independente.
- [ ] O modelo não ganhou construtores vazios públicos, setters ou campos de chave técnica por causa do mapeamento.
- [ ] Testes cobrem igualdade, imutabilidade (a entrada alterada depois não afeta o valor) e as invariantes de cada valor.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cada tabela do esquema virou uma entidade, e há entidades sem comportamento de ciclo de vida | Reclassificar o que é intercambiável como valor e embuti-lo no dono |
| Classe de domínio com identificador, mas sem rastreio, histórico ou referência externa | Converter em valor; remover identificador e tabela própria |
| Valor com setters ou métodos que alteram o próprio estado | Tornar imutável; métodos devolvem novo valor |
| Dois "iguais" que deixam de ser iguais depois de uma alteração, ou chave de estrutura hash que "some" | Imutabilidade e hash derivado dos mesmos atributos do equals |
| Getter devolve a coleção interna, ou construtor guarda a lista do chamador | Copiar na entrada e devolver cópia imutável |
| Entidade comparada por todos os campos, incluindo os mutáveis | Comparar só pelo identificador de domínio |
| Valor comparado por identificador ou referência | Comparar por atributos relevantes |
| Campo de versão, chave substituta ou carimbo participa do equals | Remover da igualdade |
| Identidade ausente até a gravação e entidade já usada em conjuntos ou comparações | Atribuir identidade na criação; ver `../tempo-dinheiro-e-identificadores/` |
| Chave técnica ou número de linha aparecendo em regras de domínio e na API | Esconder no mapeamento; usar identificador de domínio tipado |
| Texto ou número solto carrega regra (telefone como texto validado em vários lugares, quantidade sem unidade) | Valor nomeado com validação única |
| Serviço com métodos que recebem os mesmos primitivos e repetem a mesma validação ou cálculo | Extrair um valor "todo conceitual" e mover as regras |
| Valor só com getters e toda a lógica em serviços | Mover cálculo, comparação e formatação para o valor |
| Valor contém referência a entidade ou a coleção mutável compartilhada | Referenciar por identificador, ou reclassificar |
| Construtor vazio público, setters e campos "para o mapeador" no modelo de domínio | Restringir ao mapeamento; ver [Mapeamento objeto-relacional no código](./17-padroes-de-mapeamento-objeto-relacional-no-codigo.md) |
| Repositório ou tabela própria para valor, com consulta e exclusão independentes | Gravar e ler pelo dono; se precisa disso, é entidade |
| Coleção de milhares de valores dentro do dono, alterada item a item | Reclassificar itens como entidades de outra fronteira |
| Valor com invariante nova e dados antigos violando-a, causando falha na leitura | Migrar dados e planejar caminho de reidratação tolerante e monitorado |
| Valor reutilizado como DTO ou bean de dados, com campos públicos | Valor tem comportamento e invariantes; transferência é outro papel ([Serviços de aplicação e objetos de transferência](./16-servicos-de-aplicacao-e-objetos-de-transferencia.md)) |

## Exemplo agnóstico

Cenário: pedido com endereço de entrega, quantidades e itens. Pseudocódigo.

```
// Identificador tipado (valor): impede trocar identificador de pedido por outro texto
valor IdPedido
    texto: Texto
    construtor(texto): exige formato válido; falha se inválido
    igual(outro): mesmo tipo E texto igual

// Valor: sem identidade, imutável, sempre válido
valor CodigoPostal
    digitos: Texto
    construtor(entrada):
        limpo = removerSeparadores(entrada)
        exige tamanho(limpo) == 8 E apenasDigitos(limpo)   // validação em um só lugar
        digitos = limpo
    formatado(): inserirSeparador(digitos)
    igual(outro): mesmo tipo E digitos igual
    hash(): hash(digitos)

valor Endereco
    logradouro, numero, complemento, cidade, codigoPostal: CodigoPostal
    // 'observacaoDoUsuario' fica de fora de igual() e hash() de propósito
    igual(outro): compara logradouro, numero, complemento, cidade, codigoPostal
    comCodigoPostal(novo): devolve NOVO Endereco com o campo trocado   // substituição, não alteração
    estaNaMesmaCidade(outro): cidade == outro.cidade                   // regra que depende só do valor

valor Quantidade
    unidades: Inteiro; tipoUnidade: TipoUnidade
    construtor(u, t): exige u >= 0
    somar(outra): exige mesmo tipoUnidade; devolve NOVA Quantidade   // operação fechada
    ZERO(t): constante segura de compartilhar (imutável)

// Coleção de valores encapsulada
valor Itens
    lista: ListaImutavel<Item>                  // Item é valor: (codigoProduto, quantidade, precoUnitario)
    construtor(itens): copia para lista imutável; exige sem duplicidade de codigoProduto
    adicionar(item): devolve NOVOS Itens com o item
    totalDeUnidades(): soma das quantidades

// Entidade: identidade + ciclo de vida
entidade Pedido
    id: IdPedido                               // atribuído na criação, imutável
    estado: EstadoPedido                       // mudanças só por operações nomeadas
    enderecoEntrega: Endereco                  // valor, trocado por inteiro
    itens: Itens                               // valor (coleção encapsulada)
    versao: Inteiro                            // técnico: versão lida, só leitura; a gravação incrementa (ver 13); fora da igualdade

    criar(id, endereco, itens): estado = RASCUNHO
    confirmar(): exige estado == RASCUNHO E itens nao vazio; estado = CONFIRMADO
    trocarEndereco(novo): exige estado != ENVIADO; enderecoEntrega = novo   // substitui o valor
    adicionarItem(item): exige estado == RASCUNHO; itens = itens.adicionar(item)

    igual(outro): mesmo tipo E id == outro.id  // versao e estado não participam
    hash(): hash(id)
```

Regra migrando de serviço para valor:

```
// Antes: validação de formato espalhada em vários serviços
servico CadastroCliente.adicionar(nome, telefone):
    se !soDigitos(telefone): erro

// Depois: o valor concentra a regra; o serviço recebe algo que já é válido
valor Telefone:
    construtor(entrada): exige soDigitos(limpar(entrada)) E tamanho em [10, 11]
servico CadastroCliente.adicionar(nome, telefone: Telefone):
    // nenhuma revalidação necessária
```

Mapeamento para armazenamento relacional (esquema neutro; chaves e tipos em `../banco-de-dados/`):

```
-- Valores multiatributo embutidos na linha do dono; sem tabela, sem chave própria
pedido(
  id_pedido            TEXTO  CHAVE PRIMARIA,   -- identidade de domínio
  estado               TEXTO  NAO NULO,
  versao               INTEIRO NAO NULO,        -- técnico
  entrega_logradouro   TEXTO  NAO NULO,
  entrega_numero       TEXTO  NAO NULO,
  entrega_complemento  TEXTO,
  entrega_cidade       TEXTO  NAO NULO,
  entrega_codigo_postal TEXTO NAO NULO          -- valor de um atributo: uma coluna
)

-- Coleção de valores: estrutura filha, ciclo de vida do dono
pedido_item(
  id_pedido      TEXTO  NAO NULO REFERENCIA pedido(id_pedido) REMOCAO EM CASCATA,
  codigo_produto TEXTO  NAO NULO,
  unidades       INTEIRO NAO NULO,
  tipo_unidade   TEXTO  NAO NULO,
  preco_unitario ...,
  CHAVE PRIMARIA (id_pedido, codigo_produto)    -- chave composta formada por atributos do próprio item; sem identificador artificial visível ao modelo
)
-- Gravação: ao salvar Pedido, substituir todos os itens do dono (apagar e reinserir)
-- ou serializar Itens em uma coluna do próprio pedido, se não houver consulta por item.
```

## Referências

**Livros**

- Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software*, cap. 5 (Entities, Value Objects, Designing Value Objects) — https://ptgmedia.pearsoncmg.com/images/9780321125217/samplepages/0321125215.pdf — embasa: sumário e localização das seções ENTITIES e VALUE OBJECTS na edição; o texto integral dos capítulos não foi aberto (citado por conhecimento consolidado, e as regras são confirmadas pela Evans Reference, por Fowler e por Vernon abaixo).
- Vaughn Vernon, *Implementing Domain-Driven Design*, cap. 5 (Entities) e cap. 6 (Value Objects) — não aberto: citado por conhecimento consolidado (ênfase em preferir valores, valor como todo conceitual, substituição por inteiro, igualdade por tipo e atributos); confirmado pelo ensaio do mesmo autor listado em Artigos.
- E-book de TDD publicado online na Leanpub, capítulo "Aspects of value objects design" (autoria não exibida no trecho aberto) — https://leanpub.com/read/tdd-ebook/leanpub-auto-aspects-of-value-objects-design — embasa: hash instável de chave mutável, aliasing por getter de objeto mutável, cópia defensiva de coleções no construtor, classe não extensível, variabilidade por parâmetro, constantes de valor, valores compostos de valores, coleções imutáveis dentro de valores.

**Artigos/papers**

- Eric Evans, *Domain-Driven Design Reference: Definitions and Pattern Summaries* (2015) — https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf — embasa: definições de Entity e Value Object, identidade definida pelo modelo, valor imutável com funções sem efeitos colaterais, fechamento de operações aplicada a valores, serviço quando a operação não pertence a entidade ou valor.
- Vaughn Vernon, *Effective Aggregate Design, Part I* — https://dddcommunity.org/wp-content/uploads/files/pdf_articles/Vernon_2011_1.pdf — embasa: critério "pode ser inteiramente substituída?", preferir valores como partes de agregado, valores serializados com a raiz e menos junções, valores menores e mais fáceis de testar, mudar valor muda a raiz.
- Dan Bergh Johnsson, *The Power of Value: Power Use of Value Objects in Domain Driven Design* (slides, QCon London 2009) — https://qconlondon.com/london-2009/qconlondon.com/dl/qcon-london-2009/slides/DanBerghJohnsson_ThePowerOfValuePowerUseOfValueObjectsInDomainDrivenDesign.pdf — embasa: complexidade de cálculo migrando de serviços e entidades para valores, valores compostos, ganho em testabilidade e concorrência.

**Blogs**

- Martin Fowler, *ValueObject* — https://martinfowler.com/bliki/ValueObject.html — embasa: igualdade por valor versus por identidade, imutabilidade e aliasing, primitivos substituídos por valores, dependência de contexto.
- Martin Fowler, *EvansClassification* — https://martinfowler.com/bliki/EvansClassification.html — embasa: classificação entidade, valor, serviço; valores sobrescrevem igualdade; substituição em vez de alteração; sobrecarga do termo "entidade".
- Vladimir Khorikov, *Entity vs Value Object: the ultimate list of differences* — https://enterprisecraftsmanship.com/posts/entity-vs-value-object-the-ultimate-list-of-differences/ — embasa: três tipos de igualdade, imutabilidade como consequência da ausência de identidade, valor sem tabela própria, dependência de contexto, refatorar entidade em valor, lógica em valores.
- Vladimir Khorikov, *Value Objects explained* — https://enterprisecraftsmanship.com/posts/value-objects-explained/ — embasa: igualdade por conjunto escolhido de atributos (comentário fora da igualdade), tempo de vida dependente do dono, persistência no dono.
- Vladimir Khorikov, *Is Entity the same as Value Object?* — https://enterprisecraftsmanship.com/posts/is-entity-same-as-value-object/ — embasa: preservação de histórico como diferença irredutível; identidade fixa nos dois tipos.
- Mark Needham, resumo da palestra de Dan Bergh Johnsson (QCon London 2009) — https://markhneedham.com/blog/2009/03/15/qcon-london-2009-the-power-of-value-power-use-of-value-objects-in-domain-driven-design-dan-bergh-johnsson — embasa: onde procurar valores (texto com formato, inteiros com limites, argumentos e retornos de serviços), validação com especialistas, valor não é DTO.

**Sites/guias de referência**

- domainlanguage.com, página de hospedagem da *DDD Reference* de Evans (mesmo PDF listado em Artigos) — https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf — embasa: guia de referência da comunidade para as definições dos padrões.
