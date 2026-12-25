---
assunto: erros-e-validacao
topico: consistencia-de-regras-entre-cliente-servidor-e-armazenamento
resumo: "Como manter a mesma regra de validação coerente no cliente (conveniência), no servidor (autoridade) e no armazenamento (última linha), com fonte única de verdade, tolerância a versões divergentes e endurecimento seguro de regras sobre dados existentes."
quando_ler: "ao definir onde cada regra de validação vive, ao compartilhar ou gerar schemas entre cliente e servidor, ao adicionar restrição a campo já em produção ou ao endurecer uma regra existente"
relacionados: [erros-e-validacao/12-fundamentos-de-validacao-e-camadas, erros-e-validacao/13-validacao-de-forma-e-parsing-na-fronteira, erros-e-validacao/15-validacao-semantica-e-regras-de-negocio, erros-e-validacao/16-acumulacao-e-relato-de-erros-de-validacao, erros-e-validacao/18-validacao-de-entradas-que-nao-sao-requisicoes, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/15-migrations-de-schema, apis-e-contratos, arquitetura-de-clientes]
---
# Consistência das regras de validação entre cliente, servidor e armazenamento

## Conceitos

**Uma regra, várias execuções.** Uma regra de negócio ou de integridade ("quantidade entre 1 e 200", "e-mail único", "data final depois da inicial") raramente existe em um só lugar. Ela é executada em até três camadas: no cliente, no servidor e no armazenamento. Cada camada tem um papel diferente, e a confusão entre esses papéis é a origem da maior parte dos defeitos de consistência.

| Camada | Papel | Pode ser contornada? | Consequência de falhar |
|---|---|---|---|
| Cliente | **Conveniência**: feedback imediato, evita ida e volta de rede | Sim, sempre (requisição forjada, cliente alternativo, versão antiga) | Pior experiência de uso |
| Servidor | **Autoridade**: decide o que entra no sistema | Só por defeito de código ou por outro caminho de escrita que não passe por ele | Dado inválido aceito, falha de segurança |
| Armazenamento | **Última linha**: garante invariantes que nenhum caminho de código consegue violar, inclusive concorrência e escritores que não passam pelo servidor | Só por quem tem acesso direto e privilegiado | Corrupção silenciosa, difícil de reverter |

**Regra única, expressão múltipla.** O erro conceitual comum é tratar "validação do cliente" e "validação do servidor" como regras distintas. São a mesma regra (invariante do domínio) vista de perspectivas diferentes: o domínio a enxerga como invariante, a camada de aplicação como validação de entrada, o cliente como dica de uso, o banco como restrição. O que difere é o **tratamento da violação**: no cliente, orientar o usuário; no servidor, rejeitar a entrada com erro estruturado (entrada inválida é esperada); dentro do domínio e do armazenamento, violação indica **defeito** ou acesso fora do caminho previsto, e deve falhar de forma explícita (ver [fail fast](./03-fail-fast-assercoes-e-programacao-defensiva.md)).

**Fronteira de confiança.** O cliente está fora da fronteira de confiança; o servidor, o domínio e o armazenamento estão dentro. Dados que atravessam a fronteira devem ser validados na entrada; dados já dentro costumam ser tratados como válidos. Essa suposição só vale enquanto **todos** os escritores passam pela validação. Um armazenamento compartilhado com outro sistema, cargas manuais, scripts de correção e importações em massa são fronteiras adicionais: o que vem delas é entrada externa.

**Fonte única de verdade (SSOT) para regras.** Técnica de definir a regra uma vez, em forma declarativa ou executável, e derivar dela (por geração de código, por compartilhamento de biblioteca ou por interpretação de um schema em tempo de execução) as execuções em cada camada. Objetivo: eliminar divergência por cópia manual. Limite: formatos declarativos descrevem bem a **estrutura superficial** (tipo, formato, tamanho, faixa, obrigatoriedade, enumeração), mas não expressam bem relações entre campos, dependência de estado ou consulta a outros dados. A validação costuma ter duas fases: verificação estrutural a partir da definição declarativa, depois verificação semântica em código de uso geral (ver [validação semântica](./15-validacao-semantica-e-regras-de-negocio.md)).

**Divergência entre versões implantadas.** Em qualquer sistema com implantação gradual, clientes móveis ou de cache longo, ou integrações externas, versões diferentes de regra coexistem. Cliente antigo pode aceitar o que o servidor novo rejeita; cliente novo pode enviar o que o servidor antigo (durante rollout) rejeita. Consistência, aqui, significa **comportamento definido e seguro** para toda combinação de versões em coexistência, não igualdade instantânea.

**Endurecer uma regra.** Tornar uma regra mais restritiva (campo passa a obrigatório, faixa estreita, formato mais rígido) afeta três populações: dados já armazenados, clientes em campo e requisições em voo. Afrouxar uma regra é, em geral, seguro para dados existentes mas pode quebrar consumidores que assumiam a restrição antiga.

## Regras

1. **DEVE** validar no servidor toda entrada vinda de fora da fronteira de confiança, mesmo que o cliente valide a mesma regra. Porque: a validação do cliente é trivialmente contornável (a requisição pode ser alterada ou forjada) e não oferece garantia de segurança nem de integridade.
2. **DEVE** tratar a validação do cliente exclusivamente como conveniência de uso, nunca como controle de segurança, autorização ou integridade. Porque: o servidor não pode assumir que o cliente executou qualquer verificação.
3. **DEVE** revalidar o dado em cada fronteira de confiança que ele atravessa (APIs internas, filas, arquivos de parceiros, registros lidos de armazenamento compartilhado), com a profundidade proporcional à confiança na origem. Porque: a suposição de "já validado" falha quando um novo escritor ou uma nova origem é adicionada.
4. **DEVE** replicar no armazenamento as invariantes cuja violação causa corrupção ou não pode ser prevenida só por código de aplicação: unicidade, integridade referencial, obrigatoriedade (não nulo), faixas e domínios simples de valores, e estados mutuamente exclusivos. Porque: validação em código verifica e depois grava, com janela de corrida entre as duas etapas; só o armazenamento serializa a garantia. Mecanismos em [chaves e integridade referencial](../banco-de-dados/04-chaves-e-integridade-referencial.md).
5. **DEVE** garantir no servidor, e não apenas no cliente, a regra de formato e faixa que também existe como restrição no armazenamento, de modo que a violação chegue ao chamador como **erro de validação estruturado**, não como falha interna do banco. Porque: a restrição do armazenamento é a rede de segurança; se ela dispara em operação normal, a camada de cima falhou, e o chamador receberia um erro opaco.
6. **DEVE** mapear a violação de restrição que escapa (por corrida legítima, como duas inserções simultâneas do mesmo valor único) para um erro de domínio traduzido, e não vazar a mensagem do armazenamento. Porque: unicidade e outras regras dependentes de estado só podem ser decididas de forma definitiva pelo armazenamento; a verificação prévia é apenas otimização de experiência. Ver [tradução entre camadas](./07-propagacao-traducao-e-contexto-entre-camadas.md).
7. **DEVE** ter uma fonte única de verdade identificável para cada regra estrutural compartilhada (schema, definição de contrato ou tipo de domínio), com as demais camadas derivadas dela por geração ou por compartilhamento, e com uma verificação automatizada que acuse divergência. Porque: cópias manuais divergem com o tempo, e a divergência só aparece em produção.
8. **DEVE** declarar explicitamente, para cada regra, em quais camadas ela é executada e qual camada é a autoritativa (inventário de regras). Porque: sem esse registro ninguém sabe qual cópia mudar ao alterar a regra.
9. **DEVE** preservar o servidor como autoridade quando regra e dados mudam: o cliente nunca deve decidir sozinho a aceitação de uma entrada. Porque: mesmo com schema gerado, o artefato de cliente é uma cópia potencialmente defasada.
10. **DEVE** endurecer regras de forma **compatível**: aplicar a nova regra primeiro a escritas novas (ou em modo de observação), tratar os dados existentes e só então tornar a regra universal. Porque: endurecer de uma vez invalida registros existentes, quebra clientes antigos e impede a atualização de registros que já violam a regra.
11. **DEVE** medir antes de endurecer: contar quantos registros e quantas requisições recentes violariam a nova regra. Porque: a decisão (limpar, migrar, conviver, abandonar a mudança) depende da escala do impacto.
12. **DEVE** tratar a correção de dados já armazenados como etapa explícita e separada (migração e preenchimento de dados), não como efeito colateral da nova validação. Mecânica em [migrations de schema](../banco-de-dados/15-migrations-de-schema.md).
13. **DEVERIA** modelar valores com invariantes como tipos próprios de domínio, que validam na construção, de modo que um valor existente é válido por definição e o código interno não revalida. Porque: concentra a regra em um único ponto de código e elimina validações repetidas e inconsistentes no interior do sistema.
14. **DEVERIA** separar o objeto de transporte da fronteira (dados crus, validação estrutural) do modelo de domínio (invariantes, sempre válido), com a conversão entre eles sendo o ponto único de validação de entrada. Porque: impede que dados não validados circulem como se fossem do domínio.
15. **DEVERIA** expor o conhecimento da regra como consulta reutilizável (por exemplo, "esta operação é permitida?") usada tanto pela validação de entrada quanto pela proteção interna. Porque: evita reescrever a regra em dois formatos.
16. **DEVERIA** versionar o schema compartilhado e o contrato de erros, e deixar o servidor aceitar por uma janela definida versões anteriores de cliente. Porque: o cliente em campo não atualiza no mesmo instante do servidor. Detalhes de evolução em [compatibilidade e evolução de contrato](../apis-e-contratos/).
17. **DEVERIA** rejeitar campo desconhecido em comando com código estável, e resolver a coexistência de versões implantando o servidor antes do cliente ou negociando versão. A tolerância a campo desconhecido fica restrita à leitura de dados de terceiros e de respostas consumidas. Porque: ignorar o campo de um cliente mais novo devolve sucesso e descarta em silêncio o que ele enviou. Ver [rigor e tolerância](./14-rigor-tolerancia-e-normalizacao-de-entrada.md).
18. **DEVERIA** incluir no retorno de erro de validação um identificador estável da regra violada (código), de modo que o cliente possa associar o erro ao campo e à mensagem local sem depender do texto do servidor. Porque: mantém o cliente coerente com o servidor mesmo quando a regra muda. Ver [códigos de erro](./06-design-de-tipos-e-codigos-de-erro.md).
19. **DEVERIA** executar a verificação de consistência entre camadas no pipeline de integração: testes que alimentam o mesmo conjunto de casos (valores válidos e inválidos, limites) às implementações de cada camada e comparam o veredito. Porque: é a única defesa confiável contra divergência silenciosa quando não há geração completa.
20. **EVITAR** duplicar manualmente a mesma regra em cada camada sem teste de equivalência nem inventário. Porque: a divergência é só questão de tempo.
21. **EVITAR** colocar regras que dependem de dados voláteis ou de outros registros como restrição declarativa fixa no cliente ou em schema estático (por exemplo, "cupom ainda válido", "estoque disponível"). Porque: o cliente não tem a visão atual do estado; a decisão pertence ao servidor.
22. **EVITAR** reimplementar no armazenamento regras de negócio voláteis, com muitas exceções e mudanças frequentes. Porque: a restrição do armazenamento é rígida e cara de alterar; ela deve conter apenas invariantes estáveis. Ver [lógica no banco](../banco-de-dados/14-logica-no-banco.md).
23. **EVITAR** que o servidor "conserte" silenciosamente entradas que violam a regra e as aceite. Porque: oculta a divergência de cliente e faz o cliente e o servidor discordarem sobre o que foi gravado (ver [normalização](./14-rigor-tolerancia-e-normalizacao-de-entrada.md) para a normalização legítima e declarada).
24. **EVITAR** gerar mensagens de erro de usuário a partir da definição da regra e usá-las como único texto de interface. Porque: mensagem útil depende de contexto e idioma; o schema deve fornecer o código, a interface escolhe o texto ([mensagens por audiência](./19-mensagens-de-erro-por-audiencia.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A regra é estrutural e estável (tipo, formato, tamanho, faixa, obrigatoriedade, enumeração) e há mais de um consumidor | Defina em schema declarativo único e derive cliente, servidor e (quando viável) restrição do armazenamento | Mantenha regra em código do servidor e uma cópia mínima no cliente, com teste de equivalência |
| A regra é só conveniência de interface (dica, máscara, contador) | Implemente apenas no cliente; sem cópia obrigatória no servidor se não afetar integridade | Se afeta integridade ou segurança, o servidor DEVE validar também |
| A regra afeta segurança, integridade ou dinheiro | Servidor autoritativo, mais armazenamento se for invariante estável | Nunca confiar só no cliente |
| A regra envolve estado de outros registros (unicidade, saldo, limite) | Pré-verificação opcional no servidor para boa mensagem; garantia final no armazenamento (restrição) ou em transação/versão otimista | Se o armazenamento não suporta, serializar por outro mecanismo e aceitar a corrida tratada |
| A regra envolve vários campos ou é regra de negócio com exceções | Código do servidor (e consulta reutilizável); no cliente, apenas verificação simples ou nenhuma | Duplicar no cliente só o que for estável, com teste |
| Geração de código a partir do schema é viável e o ecossistema é homogêneo | Gerar tipos e validadores nas duas pontas | Se as pontas usam tecnologias muito distintas, gere só a validação estrutural e escreva o resto à mão |
| Quer compartilhar biblioteca de validação entre cliente e servidor | Compartilhe apenas regras puras (sem E/S, sem estado) e versione a biblioteca | Evitar compartilhar regras que dependem de dados ou de ambiente |
| Invariante estável cuja violação corrompe dados | Restrição no armazenamento, além da validação no servidor | Se for regra volátil, deixe no servidor e monitore violações no armazenamento por consulta |
| Armazenamento é acessado por outros sistemas ou por cargas manuais | Restrições no armazenamento são obrigatórias e o dado lido é entrada externa | Se o único escritor é o servidor, restrições ainda são recomendadas para as invariantes estáveis |
| Regra nova mais restritiva e há dados existentes que violam | Aplicar a escritas novas primeiro, medir violadores, corrigir, depois validar universalmente (ver "Endurecendo uma regra") | Se violadores são poucos e corrigíveis, corrija antes e aplique a regra de uma vez |
| Registros antigos precisam continuar legíveis mas não devem receber novos violadores | Regra no servidor para criações e para alteração do campo; restrição no armazenamento só depois da limpeza. Se toda edição puder corrigir o campo (políticas (a) ou (c) abaixo), a restrição sem varredura pode entrar antes | Se a regra é só para exibição, adapte a leitura e não o dado |
| Cliente antigo ainda envia o formato antigo | Servidor aceita o formato antigo por janela definida e devolve erro com código estável quando deixar de aceitar | Forçar atualização do cliente, se existir mecanismo e custo aceitável |
| O cliente é totalmente controlado e atualizado junto com o servidor (implantação atômica) | Compartilhar regra por biblioteca é simples | Caso contrário, trate como versões coexistentes |

> Nota (posição minoritária): parte da literatura de domínio defende que a validação de entrada fica só na camada de aplicação e que, dentro do domínio, a violação deve ser tratada como defeito (exceção), enquanto outra parte recomenda que as entidades de domínio também se protejam por contrato e que haja validação em dois passos (campos no objeto de transporte, regras no domínio). Ambas concordam que o servidor valida na fronteira e que o domínio nunca existe em estado inválido; difere a quantidade de verificação repetida dentro. Adote dois passos quando o domínio for acessado por mais de um ponto de entrada.

> Nota (posição minoritária): há quem trate o armazenamento como parte da fronteira de confiança e dispense restrições redundantes, validando só na entrada. A posição dominante em engenharia de dados e de segurança é manter restrições para invariantes estáveis, porque os escritores de um armazenamento tendem a se multiplicar com o tempo. A posição minoritária só é segura enquanto o servidor é o único escritor e as alterações manuais são auditadas.

### Endurecendo uma regra sobre dados existentes

Sequência recomendada, em fases (padrão expandir, migrar, contrair):

1. **Medir**: consulta que conta registros existentes que violam a nova regra e levantamento das requisições recentes que a violariam.
2. **Expandir**: introduzir a nova regra em modo de **observação** (registra violação, não rejeita) no servidor; publicar o schema novo com a regra marcada como "em transição".
3. **Aplicar a escritas novas no servidor**: rejeitar violações em criações e em atualizações, conforme a política de registro legado abaixo.
4. **Corrigir os dados antigos**: migração ou preenchimento em lotes, com o plano de rollback. Registros que não podem ser corrigidos automaticamente seguem para revisão manual ou ganham marcação explícita de legado.
5. **Restringir no armazenamento**: depois de zerar os violadores, criar a restrição sem varredura, quando o mecanismo permitir, e validá-la em seguida para todos os registros. Se a validação achar violador novo, gravado por outro caminho, voltar à fase 4.
6. **Contrair**: remover o modo de observação, os caminhos de compatibilidade e a aceitação do formato antigo, depois de confirmar que não há mais clientes que dependam dele.

Atualização de registro legado: a atualização de um registro que já viola a regra deve ter política explícita. Opções: (a) exigir correção do campo violador na atualização (rígido; pode bloquear edições não relacionadas); (b) permitir atualizar sem tocar no campo violador (a regra vale só para o que mudou); (c) corrigir automaticamente quando houver transformação determinística e segura. Registrar a opção escolhida.

Restrição "não retroativa" significa apenas que a criação não varre as linhas existentes. Restrição de verificação ou de não nulo é avaliada sobre a nova versão inteira da linha: assim que existe, toda atualização de linha violadora falha, mesmo que altere só outro campo. Por isso, com a política (b), a restrição só entra depois da correção (fase 5). Com (a) ou (c), que corrigem o campo em toda edição, ela pode ser criada já na fase 3 e validada na 5.

## Checklist

**Ao planejar**

- [ ] Cada regra de validação tem inventário: quais camadas a executam, qual é autoritativa e onde está a fonte de verdade.
- [ ] Cada regra que protege integridade ou segurança existe no servidor, independente do cliente.
- [ ] As invariantes estáveis (unicidade, referência, não nulo, faixa/domínio simples) estão previstas como restrições no armazenamento.
- [ ] Está decidido quais regras são geradas ou compartilhadas do schema e quais são escritas à mão; os limites do schema (relações entre campos, estado) estão reconhecidos.
- [ ] Há plano para o erro que escapa para o armazenamento (corrida): tradução para erro de domínio com código estável.
- [ ] Existe estratégia de versões coexistentes: janela de suporte a clientes antigos e servidor implantado antes do cliente que envia campo novo.
- [ ] Todos os escritores do armazenamento estão listados; os que não passam pelo servidor são tratados como fronteira.
- [ ] Mudanças de regra têm procedimento padrão para endurecimento (medir, observar, aplicar a novas escritas, corrigir, validar).

**Ao revisar**

- [ ] Nenhuma decisão de segurança ou integridade depende apenas de verificação do cliente.
- [ ] A mesma suíte de casos (válidos, inválidos, limites) roda contra cada implementação da regra e o resultado é idêntico.
- [ ] O schema compartilhado e os artefatos derivados estão sincronizados (verificação automática na integração contínua).
- [ ] Não há regra volátil codificada como restrição rígida no armazenamento nem regra dependente de estado no cliente.
- [ ] Violação de restrição do armazenamento nunca vaza ao chamador como mensagem interna.
- [ ] Rejeições do servidor retornam código estável da regra e campo afetado.
- [ ] Endurecimento: há contagem de violadores, plano para dados legados e política de atualização de registro legado.
- [ ] Dados lidos de armazenamento compartilhado ou de importações são validados como entrada externa.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Servidor aceita qualquer coisa porque "o formulário já valida" | Validar no servidor toda entrada; tratar cliente como conveniência |
| Regra de 3 a 5 linhas copiada em cliente, servidor e script de importação, cada uma ligeiramente diferente | Fonte única (schema ou biblioteca pura) e teste de equivalência |
| Usuário vê aprovação no cliente e rejeição genérica do servidor ("erro inesperado") | Servidor devolve erro de validação estruturado com código e campo; cliente mapeia |
| Erro 500 por violação de unicidade em duas requisições simultâneas | Capturar a violação de restrição e traduzir para conflito de domínio com código estável |
| Campo obrigatório no banco mas opcional no servidor e no cliente, sem validação entre eles | Alinhar: o servidor valida a obrigatoriedade antes de chegar ao banco |
| Ausência de restrições no armazenamento porque "só a aplicação escreve" | Adicionar restrições para invariantes estáveis; outros escritores aparecem com o tempo |
| Restrição única adicionada com dados duplicados já existentes, causando falha de migração ou bloqueio prolongado | Medir violadores, corrigir e só então criar a restrição, com construção do índice que não bloqueie escritas; unicidade, em geral, não aceita criação sem varredura ([migrations](../banco-de-dados/15-migrations-de-schema.md)) |
| Regra endurecida ativada de uma vez: clientes antigos recebem erro, registros antigos não podem ser editados | Fases: observação, escritas novas, correção de legado, universalização |
| Regra de negócio volátil como restrição de banco, alterada por migration a cada trimestre | Manter no servidor; restrição só para invariantes estáveis |
| Schema compartilhado tenta expressar regra entre campos e estado e vira linguagem de programação improvisada | Limitar o schema à estrutura; semântica em código com consulta reutilizável |
| Cliente gerado a partir de schema antigo rejeita localmente entradas que o servidor já aceita (ou o inverso) | Versionar schema, publicar junto com o servidor, tolerância por janela, teste de contrato |
| Servidor "limpa" o valor (corta espaços, altera caixa, descarta caracteres) sem informar e o cliente exibe o valor original | Normalizar de modo declarado e determinístico, devolver o valor normalizado e documentar a regra |
| Mensagens de erro de interface escritas em duplicidade no cliente e no servidor e divergentes | Servidor devolve código de regra; texto fica na camada de interface |
| Dado lido de tabela compartilhada tratado como já válido e quebra a lógica interna | Validar como entrada externa na leitura ou usar visão controlada |
| Modelo de domínio com setters livres, validação espalhada nos serviços | Tipos com invariantes validadas na construção; conversão única do transporte para o domínio |

## Exemplo agnóstico

Regra: **"quantidade do item: inteiro de 1 a 200"** e **"código do produto: único por catálogo"**.

Definição única (schema declarativo neutro, fonte de verdade para a estrutura):

```
schema ItemPedido (versão 3)
  quantidade: inteiro, mínimo 1, máximo 200, obrigatório      # código de regra: QTD_FAIXA
  codigoProduto: texto, tamanho 3..20, padrão [A-Z0-9-]+, obrigatório   # código: PROD_FORMATO
  observacao: texto, tamanho máximo 500, opcional              # código: OBS_TAMANHO
campos desconhecidos: rejeitar com código CAMPO_DESCONHECIDO (é entrada de comando)
```

Derivações a partir da definição:

```
cliente  := gerar_validador(ItemPedido)        # dica imediata, nunca autoritativo
servidor := gerar_validador(ItemPedido)        # autoridade estrutural
armazenamento := gerar_restricoes(ItemPedido)  # NOT NULL, CHECK (quantidade BETWEEN 1 AND 200),
                                               # CHECK (tamanho(codigoProduto) BETWEEN 3 AND 20)
```

Verificação de consistência (integração contínua):

```
casos := [
  {quantidade: 0,   esperado: rejeita, regra: QTD_FAIXA},
  {quantidade: 1,   esperado: aceita},
  {quantidade: 200, esperado: aceita},
  {quantidade: 201, esperado: rejeita, regra: QTD_FAIXA},
  {codigoProduto: "ab", esperado: rejeita, regra: PROD_FORMATO},
]
para cada caso: veredito(cliente) == veredito(servidor) == veredito(armazenamento)
```

Fluxo do servidor, com a regra semântica fora do schema:

```
função criarItem(dto):
    erros := validar_estrutura(dto, ItemPedido)           # fase 1: estrutural
    se erros não vazio: devolver 422 {erros com código e campo}

    item := ItemPedido.de(dto)                            # tipos de domínio, válidos por construção
    se não catalogo.permite(item.codigoProduto, contexto):# fase 2: regra dependente de estado
        devolver 422 {código: PROD_INDISPONIVEL, campo: codigoProduto}

    tentar:
        repositorio.inserir(item)                         # última linha: restrição de unicidade
    capturar ViolacaoDeUnicidade:                         # corrida entre duas requisições
        devolver 409 {código: PROD_DUPLICADO, campo: codigoProduto}
```

Endurecimento: regra nova "`observacao` máximo 200 (antes 500)".

```
1. SELECT contar(*) FROM item WHERE tamanho(observacao) > 200        -- medir violadores
2. servidor: se tamanho > 200 → registrar métrica "OBS_TAMANHO_v2_violada", ainda aceita   -- observação
3. servidor: passa a rejeitar > 200 em criação e em atualização que altere observacao      -- política (b)
4. migração em lotes: truncar ou revisar observacoes > 200 (decisão de negócio), registrar rollback
5. banco: criar a restrição de tamanho 200 sem varredura e validá-la em seguida para todas as linhas
6. remover modo de observação e a aceitação antiga; publicar schema versão 4
```

Atualizar um item legado (observação com 350 caracteres) sem tocar na observação é permitido nas fases 3 e 4 (política (b)), porque o banco ainda não tem a restrição; ao tocar nela, o valor deve respeitar 200. Criar a restrição já na fase 3 faria o banco recusar a edição de qualquer campo desse item.

## Referências

**Livros**

- Dan Bergh Johnsson, Daniel Deogun e Daniel Sawano, *Secure by Design*, cap. 5 (Domain primitives) — https://www.manning.com/preview/secure-by-design/chapter-5 — embasa: invariantes verificadas na construção, tipo válido por definição, validação nas bordas do modelo e tradução de objetos de transporte para tipos de domínio na API pública.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 4 (Encoding and Evolution) — (não aberto: citado por conhecimento consolidado; a página da editora https://www.oreilly.com/library/view/designing-data-intensive-applications/9781491903063/ch04.html retornou acesso negado) — embasa: compatibilidade para frente e para trás e coexistência de versões de código e de dados durante atualizações graduais (regras 16, 17). Confirmado independentemente pelo padrão expandir-migrar-contrair descrito por Fowler (abaixo).

**Artigos/papers**

- Martin Fowler (Danilo Sato), *Parallel Change* — https://martinfowler.com/bliki/ParallelChange.html — embasa: fases expandir, migrar e contrair; suporte simultâneo de versões antiga e nova; retirada da versão antiga só depois de todos os clientes migrarem.
- Microsoft, *Designing validations in the domain model layer* (guia de arquitetura de microsserviços) — https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/domain-model-layer-validations — embasa: invariantes como responsabilidade das entidades de domínio, validação em dois passos (campos no objeto de transporte, regras no domínio), padrão de notificação.

**Blogs**

- Vladimir Khorikov, *Always-Valid Domain Model*, Enterprise Craftsmanship — https://enterprisecraftsmanship.com/posts/always-valid-domain-model/ — embasa: validação de entrada e invariantes como a mesma regra vista de perspectivas diferentes; entrada inválida devolve resultado, violação de invariante é defeito; custo de regras mais restritivas sobre dados históricos.
- Vladimir Khorikov, *Database and Always-Valid Domain Model*, Enterprise Craftsmanship — https://enterprisecraftsmanship.com/posts/database-always-valid-domain-model/ — embasa: armazenamento dentro da fronteira de confiança só enquanto nenhum outro sistema o acessa e alterações manuais são auditadas; armazenamento compartilhado vira entrada externa (posição minoritária registrada em Decisões).

**Sites/guias de referência**

- OWASP, *Input Validation Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html — embasa: validação obrigatória no servidor, validação sintática e semântica, lista de permissão, revalidação em cada fronteira de confiança, rejeitar em vez de reparar.
- MDN Web Docs, *Client-side form validation* — https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation — embasa: validação do cliente como conveniência de uso, não medida de segurança; necessidade de repetir toda a validação no servidor.
- JSON Schema, *Understanding JSON Schema — About* — https://json-schema.org/understanding-json-schema/about — embasa: schema declarativo descreve a estrutura superficial; relações mais profundas exigem uma segunda fase semântica em código.
- PostgreSQL Global Development Group, *ALTER TABLE* (restrições NOT VALID e VALIDATE CONSTRAINT) — https://www.postgresql.org/docs/current/sql-altertable.html — embasa: criação de restrição sem varredura e validação posterior, só para chave estrangeira, verificação e não nulo; inserções e atualizações seguintes falham se a nova linha não satisfaz a condição (conferido também por execução na versão 16).
