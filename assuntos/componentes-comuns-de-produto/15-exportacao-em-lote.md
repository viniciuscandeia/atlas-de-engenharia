---
assunto: componentes-comuns-de-produto
topico: exportacao-em-lote
resumo: "Desenho de exportação de grandes volumes iniciada pelo usuário: job assíncrono, leitura em fluxo com paginação por chave, recorte consistente, formato seguro, entrega por link expirável, controle de colunas sensíveis e auditoria."
quando_ler: "ao projetar um botão 'exportar' que pode gerar milhares ou milhões de linhas, ao revisar uma exportação que derruba o banco ou estoura memória, ou ao decidir como entregar e auditar arquivos com dados sensíveis"
relacionados: [componentes-comuns-de-produto/05-entrega-e-ciclo-de-vida-de-arquivos, componentes-comuns-de-produto/14-importacao-em-lote, componentes-comuns-de-produto/16-relatorios, componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados, componentes-comuns-de-produto/10-arquitetura-de-notificacoes, componentes-comuns-de-produto/25-arquitetura-de-backoffice]
---
# Exportação em lote feita pelo usuário

## Conceitos

**Exportação em lote** é a função em que um usuário autenticado pede ao produto um arquivo com um conjunto grande de registros (uma listagem filtrada, uma tabela inteira de seu escopo) para guardar, abrir em planilha ou levar a outro sistema. Difere de três coisas vizinhas, tratadas em outros tópicos:

- **Relatório** (ver [Relatórios no produto](./16-relatorios.md)): apresentação agregada, com cálculo e layout. A exportação entrega registros crus, linha a linha.
- **Importação** ([Importação em lote](./14-importacao-em-lote.md)): sentido inverso; compartilha os problemas de formato e de job assíncrono.
- **Extração para warehouse**: carga de sistema para sistema, sem usuário no meio. Ver [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/). Portabilidade como direito do titular e devolução de dados no encerramento ficam em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/); mascaramento também.

**Por que é um problema de engenharia e não "um SELECT com download":**

1. O volume não cabe em uma requisição síncrona (limites de tempo de proxies, de memória do processo, de paciência do usuário).
2. Uma leitura longa compete com o tráfego transacional por recursos do banco (conexões, I/O, versões antigas de linhas que não podem ser descartadas enquanto a leitura vive).
3. Dados mudam durante a leitura: sem cuidado, o arquivo mistura estados de momentos diferentes, com linhas duplicadas ou ausentes.
4. O arquivo é um artefato que sai do perímetro do sistema: precisa de controle de acesso, expiração, auditoria e proteção contra conteúdo malicioso interpretado por programas de terceiros (planilhas).
5. O formato de texto perde tipos: identificadores com zeros à esquerda, números longos, datas e nulos se corrompem na abertura.

**Modelo mental.** A exportação é um *job* com ciclo de vida próprio, desacoplado da requisição que o criou:

```
pedido -> validação e autorização -> job PENDENTE
       -> worker lê em páginas por chave, escreve em fluxo no armazenamento de objetos
       -> job PRONTO (arquivo + manifesto) -> aviso ao usuário
       -> usuário pede download -> reautorização -> link curto assinado
       -> expiração e remoção do arquivo; registro de auditoria permanece
```

**Recorte consistente.** O arquivo representa um conjunto de linhas "como era em um instante". Há três níveis possíveis:

| Nível | Garantia | Custo |
|---|---|---|
| Visão instantânea do banco (snapshot) | Todas as linhas refletem o mesmo instante lógico | Transação de leitura longa aberta; versões antigas retidas |
| Marca d'água (timestamp ou versão de corte) | Linhas criadas ou alteradas após o corte são excluídas ou sinalizadas; tolera reinício | Exige coluna de versão/atualização confiável e índice |
| Melhor esforço (paginação por chave, sem corte) | Cada linha aparece no máximo uma vez, mas estados de instantes diferentes se misturam | Barato; adequado quando o usuário aceita "foto aproximada" |

**Paginação por chave (keyset).** Lê-se em ordem de uma chave única e indexada, e cada página pede "linhas com chave maior que a última vista". O custo de cada página é constante, ao contrário da paginação por deslocamento (offset), que reexamina todas as linhas puladas e, sob escrita concorrente, repete ou perde linhas. Este tópico usa a técnica; o contrato de paginação exposto em API pública pertence a [apis-e-contratos](../apis-e-contratos/).

**Fluxo (streaming).** O worker nunca materializa o conjunto inteiro: lê uma página, serializa, escreve no destino e descarta. A memória fica proporcional ao tamanho da página, não ao do arquivo.

## Regras

1. **DEVE** executar exportação grande como job assíncrono (resposta imediata com identificador, estado consultável, aviso na conclusão). Porque: requisição síncrona esbarra em limites de tempo e prende recursos do servidor web.
2. **DEVE** ler em páginas por chave única indexada (keyset), nunca por deslocamento. A chave de leitura **DEVE** ser imutável. Porque: o custo por página fica constante e inserções e remoções concorrentes não repetem nem pulam linhas; se a chave muda durante a leitura, a linha some ou aparece duas vezes.
3. **DEVE** definir ordenação total e determinística: se a ordem de exibição não for única, acrescente a chave primária como desempate. Porque: sem desempate, linhas empatadas podem ser puladas entre páginas.
4. **DEVE** escrever o resultado em fluxo, com memória limitada por página e envio em partes ao armazenamento de objetos. Porque: um arquivo de centenas de megabytes em memória derruba o worker e o vizinho no mesmo host.
5. **DEVE** decidir e documentar o nível de consistência do recorte (snapshot, marca d'água ou melhor esforço) e registrar no manifesto o instante de corte. Porque: sem isso o consumidor do arquivo não sabe o que ele representa e o suporte não consegue explicar diferenças.
6. **DEVE** aplicar no worker as mesmas regras de autorização por linha e por coluna da tela de origem, calculadas no momento do job, com o usuário ou papel que pediu. Porque: o job roda sem sessão e é o caminho clássico para contornar permissões da interface.
7. **DEVE** excluir ou mascarar por padrão colunas sensíveis e exigir permissão explícita (e, quando cabível, justificativa) para incluí-las. Porque: o arquivo escapa de todos os controles posteriores; o princípio do menor privilégio vale na saída.
8. **DEVE** neutralizar injeção de fórmulas em todo campo textual originado de entrada de usuário quando o formato for aberto em planilha (ver Decisões e Exemplo). Porque: um valor como `=...` digitado por um usuário vira comando na máquina de quem abre o arquivo.
9. **DEVE** entregar por link de download de vida curta, emitido sob demanda após reautorização (permissão de exportar e colunas, conferidas de novo a cada link), apontando para armazenamento privado. Porque: o link é uma credencial ao portador; quanto mais longo o prazo, maior a janela de vazamento.
10. **DEVE** registrar auditoria de cada exportação: quem, quando, de que escopo e filtros, quais colunas, quantas linhas, formato, identificador do arquivo e cada download. Porque: é a única forma de investigar vazamento e de provar conformidade.
11. **DEVE** limitar exportações por usuário e por organização: jobs simultâneos, volume por janela de tempo, teto de linhas por arquivo, tamanho máximo. Porque: sem limite, um único usuário ou um script monopoliza o banco.
12. **DEVE** executar a leitura com prioridade baixa, em réplica de leitura quando a defasagem for aceitável, ou com taxa controlada (pausa entre páginas, páginas pequenas, tempo máximo por consulta). Porque: a exportação não pode degradar a carga transacional. Ver [banco-de-dados](../banco-de-dados/INDICE.md) para réplicas e contenção.
13. **DEVE** tornar o job retomável a partir do último cursor confirmado e idempotente em relação ao arquivo final (a nova tentativa sobrescreve o mesmo objeto ou continua o mesmo envio em partes). O cursor só avança depois que o armazenamento confirma a parte que contém aquelas linhas. Porque: jobs longos falham no meio; reiniciar do zero repete o custo e a carga.
14. **DEVE** escrever o arquivo em destino temporário e só marcar o job como pronto após o fechamento completo, gravando um manifesto (contagem de linhas, soma de verificação, instante de corte, versão do esquema do arquivo). Porque: arquivo truncado parece válido; sem manifesto o consumidor não detecta a falha.
15. **DEVE** preservar fidelidade de tipos: codificação UTF-8 declarada, datas em formato internacional com fuso explícito, números sem separador de milhar e com ponto decimal fixo, identificadores como texto, nulo distinto de vazio quando o formato permitir. Porque: a leitura posterior corrompe valores ambíguos.
16. **DEVERIA** oferecer, além de CSV, um formato com tipos e fluxo nativo (JSON delimitado por linhas, ou colunar) para consumo por máquina, deixando CSV para quem abre em planilha. Porque: CSV não transporta tipos e tem dialetos incompatíveis.
17. **DEVERIA** acompanhar o CSV de metadados descrevendo colunas, tipos, codificação e separadores (um arquivo de descrição ao lado ou dentro do pacote). Porque: torna a interpretação reproduzível sem adivinhação.
18. **DEVERIA** particionar exportações acima de um teto de linhas em várias partes (por faixa de chave) e empacotá-las com um manifesto único. Porque: arquivos gigantes são difíceis de baixar, abrir e retomar.
19. **DEVERIA** notificar a conclusão por canal assíncrono (e-mail ou caixa de entrada) e manter também a consulta de estado por polling. Porque: avisos podem não chegar; a tela de estado é a fonte da verdade. Ver [Arquitetura de notificações](./10-arquitetura-de-notificacoes.md).
20. **DEVERIA** impedir exportações duplicadas idênticas em andamento (mesmo usuário, mesmo escopo e filtros): devolver o job existente. Porque: o usuário impaciente clica várias vezes e multiplica a carga.
21. **DEVERIA** gravar no job o recorte pedido (filtros normalizados, colunas, formato) e reexecutá-lo a partir dele. Porque: reprodutibilidade e auditoria dependem do pedido original, não da tela atual.
22. **DEVERIA** remover arquivo e dados temporários por política de retenção curta e automática, mantendo o registro de auditoria por mais tempo. Porque: o arquivo é cópia de dado sensível; a prova de que existiu não precisa do conteúdo. Ver [Entrega e ciclo de vida de arquivos](./05-entrega-e-ciclo-de-vida-de-arquivos.md).
23. **EVITAR** carregar o conjunto inteiro em memória para depois serializar. Porque: é o modo de falha mais comum; funciona em teste e quebra em produção.
24. **EVITAR** paginação por deslocamento para ler o conjunto. Porque: custo quadrático no total e instabilidade sob escrita concorrente.
25. **EVITAR** manter uma transação ou cursor de servidor aberto por horas sem necessidade. Porque: retém versões antigas de linhas, segura recursos e pode inchar o armazenamento do banco; prefira páginas curtas por chave com marca d'água, e use snapshot apenas quando a consistência exata for requisito.
26. **EVITAR** gerar o arquivo na requisição de download. Porque: o download vira o ponto de falha e o canal de abuso; gere uma vez, entregue muitas.
27. **EVITAR** links permanentes ou previsíveis e arquivos em armazenamento público. Porque: a posse da URL equivale a acesso.
28. **EVITAR** escapar fórmulas só por lista de caracteres iniciais em campo cru, sem tratar separadores e aspas embutidos. Porque: o atacante inicia nova célula com separador e coloca o gatilho no começo dela.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Resultado cabe em poucas centenas de linhas e a consulta é rápida | Download síncrono em fluxo | Job assíncrono com aviso |
| Usuário precisa de consistência exata entre tabelas ou de totais conferíveis | Snapshot de leitura única em réplica; curta duração; aceitar retenção de versões | Marca d'água por coluna de atualização, ou melhor esforço declarado |
| A tabela tem coluna de última atualização confiável e indexada | Marca d'água: exporta linhas com atualização anterior ao corte, ignora as posteriores | Snapshot ou melhor esforço |
| Dados mudam muito e o usuário aceita defasagem | Ler da réplica; registrar defasagem no manifesto | Ler do primário com taxa controlada e janela fora do pico |
| Ordenação pedida pelo usuário não é única | Coluna imutável: ordenar por ela e pela chave primária como desempate, cursor com os dois valores. Coluna mutável: ler por chave primária e ordenar na saída, ou ler de um snapshot | Ordenar apenas por chave primária |
| Cursor composto com ordenação mista ou nulos | Normalizar nulos na ordenação e comparar tupla | Ler por faixa de chave primária e reordenar no consumidor |
| Consumo humano em planilha | CSV com UTF-8 declarado e neutralização de fórmulas; ou formato de planilha nativo gerado em fluxo | Consumo por máquina: formato com tipos (linhas JSON, colunar) |
| Consumo por máquina ou integração | Formato com tipos e esquema versionado; sem neutralização textual (o escape quebraria o dado) | CSV com arquivo de metadados |
| Arquivo acima do teto (linhas ou bytes) | Dividir em partes por faixa de chave, com manifesto | Um arquivo único |
| Colunas sensíveis no escopo pedido | Excluir por padrão; incluir só com permissão, justificativa e trilha | Mascarar (ver ciclo-de-vida-dos-dados) |
| Link vai a outro destinatário que não o pedinte | Proibir, ou exigir novo pedido autenticado pelo destinatário | Link só para o pedinte, reemitido sob demanda |
| Arquivo muito sensível | Link com validade em minutos, uso único, criptografia em repouso e entrega apenas autenticada | Validade de horas, link emitido a cada clique em "baixar" |
| Muitos pedidos concorrentes | Fila com prioridade e limite por organização | Execução imediata |
| Falha no meio do job | Retomar do último cursor com o mesmo recorte e marca d'água | Recomeçar, descartando o parcial |
| Disparo do aviso falhou | Manter a tela de estado como fonte da verdade | Reenviar o aviso por tentativa idempotente |

> Nota (posição minoritária): parte da literatura de engenharia defende o fluxo direto na resposta HTTP (a resposta da API vai gravando linhas à medida que são lidas) como o modelo mais simples e o preferido do consumidor. A posição dominante, adotada aqui, é o job que grava em armazenamento de objetos e entrega por link, porque dá tamanho conhecido, download retomável por faixa de bytes, independência de reinícios de servidor e um único ponto de controle de acesso e expiração. O fluxo direto continua válido para volumes moderados e clientes programáticos, desde que as falhas no meio do fluxo sejam sinalizáveis (um CSV truncado é indistinguível de um completo).

> Nota (posição minoritária): a recomendação de prefixar com tabulação para neutralizar fórmulas altera o dado e não é universal; algumas equipes preferem apóstrofo ou deixam o campo literal em formato de planilha nativo com tipo de célula "texto". Nenhuma técnica é universal entre todos os programas de planilha; combine neutralização com formato que declare o tipo.

## Checklist

**Ao planejar**

- [ ] O volume máximo esperado foi estimado (linhas, bytes, colunas) e o teto por arquivo definido?
- [ ] O nível de consistência do recorte foi escolhido e escrito (snapshot, marca d'água ou melhor esforço)?
- [ ] Existe chave única indexada para a ordenação, e o desempate está definido?
- [ ] O worker lê de onde (primário, réplica) e com que taxa, tempo máximo por consulta e prioridade?
- [ ] O que acontece com a leitura se o job falhar na página N (cursor persistido, retomada)?
- [ ] Qual o formato para humano e qual para máquina, e como cada um preserva tipos?
- [ ] Quais colunas são sensíveis, quem pode incluí-las e com que justificativa?
- [ ] Como a autorização por linha e por coluna é reproduzida no worker, sem sessão?
- [ ] Onde o arquivo mora (armazenamento privado), por quanto tempo, e como é removido?
- [ ] Qual a validade do link e como o link é emitido (sob demanda, após reautorização)?
- [ ] Que limites existem por usuário e por organização (simultâneos, por janela, tamanho)?
- [ ] Qual o conteúdo do registro de auditoria e por quanto tempo é guardado?
- [ ] Como o usuário é avisado e como vê o estado e o motivo de falha?

**Ao revisar**

- [ ] Nenhum caminho carrega o conjunto inteiro em memória; o pico de memória é proporcional à página?
- [ ] Não há paginação por deslocamento na leitura do job?
- [ ] A consulta de página usa índice (verificado no plano de execução) e termina rápido em qualquer posição?
- [ ] Há teste de escrita concorrente durante a exportação (inserção, remoção, atualização) comprovando ausência de duplicata e de omissão?
- [ ] Campos textuais de entrada de usuário passam pela neutralização de fórmulas, inclusive após separadores e aspas?
- [ ] Zeros à esquerda, números longos, datas e nulos sobrevivem à abertura em planilha ou o formato declara o tipo?
- [ ] O arquivo só é marcado pronto depois do fechamento; existe manifesto com contagem e soma de verificação?
- [ ] O link expira, é emitido a cada pedido e exige usuário autorizado; o armazenamento é privado?
- [ ] Cada exportação e cada download geram registro de auditoria com escopo, colunas e contagem?
- [ ] Limites devolvem erro claro de excesso de pedidos, e há teste do job duplicado?
- [ ] Os dados temporários e os arquivos expiram automaticamente e a remoção foi testada?
- [ ] Uma exportação grande em horário de pico não degrada a latência transacional (medido)?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Endpoint de exportação devolve 504 ou o processo é encerrado por falta de memória | Job assíncrono, leitura em páginas, escrita em fluxo |
| Páginas ficam cada vez mais lentas ao longo do job | Trocar deslocamento por paginação por chave com índice |
| Arquivo tem linhas repetidas e outras faltando | Ordenação total com desempate, paginação por chave, marca d'água ou snapshot |
| Totais do arquivo não batem com a tela | Registrar instante de corte; usar o mesmo recorte e a mesma defasagem em ambos |
| Transação de leitura aberta por horas, tabelas incham, replicação atrasa | Páginas curtas por chave com marca d'água; snapshot só quando exigido e em réplica dedicada |
| Banco lento durante exportações | Réplica de leitura, taxa controlada, limites por organização, janela fora do pico |
| Células com `=`, `+`, `-`, `@` ou caracteres de controle iniciais executam comandos ao abrir | Neutralizar todo campo textual de origem não confiável; tratar separador e aspas embutidos |
| CPF, CEP ou códigos perdem zeros; números longos viram notação científica | Declarar tipo texto (metadados ou formato nativo), ou prefixar conforme a política do formato; documentar |
| Caracteres acentuados corrompidos | Declarar e usar UTF-8 consistentemente; testar abertura nos programas-alvo |
| Datas ambíguas entre dia/mês | Formato internacional com fuso; documentar |
| Link de download que não expira ou é público | Armazenamento privado e link curto emitido sob demanda |
| Link reaproveitado por outras pessoas | Reautorização a cada emissão; vincular ao usuário; curto |
| Arquivo gerado no clique de download | Gerar uma vez no job; baixar o resultado pronto |
| Exportação inclui colunas que a tela não mostra | Lista de colunas permitidas por papel, aplicada no worker |
| Ninguém sabe quem exportou a base de clientes | Auditoria obrigatória de pedido e de download |
| Cliente dispara 50 exportações por script | Limite de simultaneidade, de janela e de volume; devolver o job existente para pedidos idênticos |
| Job que falha recomeça do zero a cada tentativa | Persistir cursor e marca d'água; escrita em partes retomável |
| Arquivo "pronto" truncado | Escrever em destino temporário, fechar, validar contagem e soma de verificação, só então publicar |
| Arquivos de exportação antigos acumulados indefinidamente | Retenção automática curta com remoção verificada |

## Exemplo agnóstico

Esquema neutro do job e da leitura, em pseudocódigo.

```
tabela export_job:
  id, tenant_id, solicitante_id, criado_em
  escopo_normalizado   -- filtros, colunas, ordenação, formato
  estado               -- PENDENTE | EM_EXECUCAO | PRONTO | FALHOU | EXPIRADO | CANCELADO
  corte                -- instante ou versão de corte (marca d'água)
  cursor               -- última chave contida em parte já confirmada
  envio_id, ultima_parte   -- envio em partes a continuar
  dono, posse_ate      -- um executor por vez, com validade renovada
  linhas_exportadas, tamanho_bytes
  objeto_destino       -- chave privada no armazenamento de objetos
  soma_verificacao, expira_em, motivo_falha

tabela export_auditoria:   -- append-only
  evento (PEDIDO | INICIO | FIM | DOWNLOAD | EXPIRACAO | NEGADO),
  job_id, usuario_id, ip, em, colunas, linhas, escopo_hash
```

```
funcao pedir_exportacao(usuario, escopo):
  exigir permissao(usuario, "exportar", escopo.recurso)
  colunas = escopo.colunas INTERSECAO colunas_permitidas(usuario.papel)
  se escopo.inclui_sensiveis: exigir permissao_extra(usuario) E justificativa
  se jobs_ativos(usuario, tenant) >= LIMITE_SIMULTANEOS: devolver erro 429
  se existe job ativo com mesmo escopo_normalizado: devolver esse job
  job = criar export_job(estado=PENDENTE, corte=agora(), ...)
  auditar(PEDIDO, job, colunas, escopo)
  enfileirar(job.id)
  devolver job.id            -- resposta imediata

funcao executar(job):       -- worker; idempotente e retomável
  tomar posse do job (livre ou vencida) ou sair; job.estado = EM_EXECUCAO
  se job.envio_id nulo: job.envio_id = abrir_envio_em_partes(job.objeto_destino + ".parcial"); persistir
  escritor = escritor_de_formato(job.formato)          -- formato sequencial, constante em memória
  se job.cursor nulo: escritor.cabecalho(colunas)      -- retomada não repete o cabeçalho

  cursor = job.cursor              -- nulo na primeira execução
  repetir:
    pagina = consulta(
      "SELECT colunas FROM recurso
        WHERE <filtros autorizados do solicitante>
          AND atualizado_em <= :corte
          AND chave > :cursor
        ORDER BY chave
        LIMIT :tamanho_pagina")      -- tamanho típico: milhares de linhas
    para cada linha em pagina:
      escritor.linha(neutralizar(linha, colunas_de_texto))
    se pagina nao vazia: cursor = ultima(pagina).chave
    se escritor.tamanho_pendente >= TAMANHO_PARTE ou pagina vazia:
      n = job.ultima_parte + 1
      enviar_parte(job.envio_id, n, escritor.esvaziar())       -- repetir a parte n a substitui
      persistir(job, cursor, ultima_parte = n, linhas_exportadas) se dono == eu   -- só depois de confirmada
    se pagina vazia: parar
    pausar(taxa_controlada)                      -- protege o banco transacional
    se tempo_total > MAXIMO_JOB: falhar(job, "tempo excedido")

  publicar(job.envio_id, job.objeto_destino)     -- só aqui o arquivo existe de verdade
  gravar_manifesto(job, linhas, soma_verificacao calculada do objeto publicado, corte, versao_esquema,
                   alteradas_apos_corte = contar(criado_em <= corte E atualizado_em > corte))
  job.estado = PRONTO; job.expira_em = agora() + RETENCAO
  auditar(FIM, job, linhas); notificar(job.solicitante, job.id)

funcao link_de_download(usuario, job_id):
  job = obter(job_id)
  exigir job.solicitante_id == usuario.id OU permissao_admin(usuario, job.tenant)
  exigir job.estado == PRONTO E agora() < job.expira_em
  exigir permissao(usuario, "exportar", job.recurso)
  exigir colunas do job CONTIDAS EM colunas_permitidas(usuario.papel)   -- papel pode ter mudado
  auditar(DOWNLOAD, job, usuario)
  devolver url_assinada(job.objeto_destino, validade = MINUTOS,
                        disposicao = "attachment", tipo = "application/octet-stream")
```

Neutralização de fórmula em campo textual de origem não confiável (formato destinado a planilha):

```
funcao neutralizar(valor):
  se valor nao eh texto: devolver valor            -- números e datas tipados não são afetados
  se valor comeca com um de ["=", "+", "-", "@", TAB, CR, LF]
     ou com equivalentes de largura total:
       valor = "'" + valor                          -- ou TAB, conforme a política escolhida
  devolver valor                                    -- o escritor aplica aspas e dobra as aspas internas
```

Regra de escape do escritor de CSV: todo campo é envolvido em aspas se contiver separador, aspa, CR ou LF; aspa interna é escrita duas vezes; fim de linha CRLF; codificação UTF-8 declarada.

Teste mínimo de consistência: com um gerador inserindo e removendo linhas, exportar e verificar (a) nenhuma chave aparece duas vezes, (b) toda linha existente antes do corte, não alterada nem removida até o fim, aparece, (c) nenhuma linha criada após o corte aparece, (d) o número de linhas alteradas após o corte está no manifesto, (e) matar o executor em qualquer ponto e retomar gera o mesmo arquivo.

Efeito da marca d'água: linha alterada depois do corte fica fora do arquivo, porque a versão que valia no corte já não existe. Se ela precisa aparecer, leia de um snapshot ou de uma tabela com versões.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 7 (Transactions; seção Snapshot Isolation and Repeatable Read) — https://stevesuave.github.io/ddia-wiki-quartz/snapshot-isolation (resumo por capítulo; a página do livro na editora retornou acesso negado e o texto integral não foi aberto) — embasa: visão instantânea fixa como proveito para consultas longas somente de leitura (cópias e análises) e implementação por versões múltiplas de cada linha. (não aberto: citado por conhecimento consolidado, cap. 7 e cap. 3 sobre armazenamento; regra confirmada pela documentação aberta do SGBD listada abaixo.)

**Artigos/papers**

- IETF, RFC 4180, *Common Format and MIME Type for CSV Files* — https://www.rfc-editor.org/rfc/rfc4180 — embasa: fim de linha CRLF, aspas para campos com separador, quebra de linha ou aspa, escape de aspa por dobra, tipo `text/csv` com parâmetros de codificação e cabeçalho, caráter informativo e variação de dialetos.
- W3C, *Model for Tabular Data and Metadata on the Web* e *CSV on the Web: A Primer* — https://www.w3.org/TR/tabular-data-primer/ — embasa: metadados que descrevem colunas, tipos, formatos de data e número, nulos e codificação, para preservar fidelidade além do CSV cru.

**Blogs**

- Simon Willison, *Streaming large API responses* — https://simonwillison.net/2021/Jun/25/streaming-large-api-responses/ — embasa: fluxo de CSV e linhas JSON, paginação por chave, risco de buffer em memória, limitação de erros no meio do fluxo, retomada por último identificador, alternativa de job que grava em armazenamento de objetos e entrega por URL assinada.
- Material técnico de projeto de serviço de exportação (low-level design), *Data Export Service* — https://www.techinterview.org/post/3233469726/lld-data-export-service/?format=md — embasa: ciclo de vida do job (pendente, processando, pronto, falhou), leitura por chave em lotes, envio em partes, verificação do solicitante antes do link, limites de jobs concorrentes e retenção curta. Fonte de qualidade de blog; usada só para o padrão estrutural.

**Sites/guias de referência**

- OWASP Community, *CSV Injection* — https://community.owasp.org/attacks/CSV_Injection — embasa: caracteres gatilho (igual, mais, menos, arroba, tabulação, retorno de carro, equivalentes de largura total), impacto, neutralização com aspas e prefixo, necessidade de tratar separadores e aspas embutidos, e a limitação de que nenhuma solução vale para todos os programas.
- PostgreSQL Documentation, *Transaction Isolation* — https://www.postgresql.org/docs/current/transaction-iso.html — embasa: snapshot fixo no início da transação em leitura repetível, leitor somente leitura sem conflito de serialização, anomalia possível entre registros de controle e de detalhe, e variante adiável de leitura somente leitura.
- PostgreSQL Documentation, *COPY* — https://www.postgresql.org/docs/current/sql-copy.html — embasa: saída CSV em fluxo de resultado de consulta, regras de aspas, representação de nulo versus vazio, codificação de saída.
- CockroachDB Docs, *Pagination* — https://docs.cockroachlabs.com/docs/v24.1/pagination — embasa: paginação por chave versus deslocamento, custo constante, requisito de chave única e indexada.
- Shopify, *Bulk operations (GraphQL Admin API)* — https://shopify.dev/docs/api/usage/bulk-operations/queries — embasa: exportação assíncrona com saída em linhas JSON, URL assinada com validade de uma semana, aviso por webhook com polling de reserva, concorrência limitada, tempo máximo, dados parciais em caso de falha e contagem de objetos para acompanhar progresso.
- Amazon S3 User Guide, *Sharing objects with presigned URLs* — https://docs.aws.amazon.com/AmazonS3/latest/userguide/ShareObjectPreSignedURL.html — embasa: objetos privados por padrão, URL assinada com permissão de tempo limitado usando as credenciais de quem a gerou, limites de expiração.
- Microsoft Support, *Keep leading zeros and large numbers* — https://support.microsoft.com/en-us/office/keep-leading-zeros-and-large-numbers-1bf7b935-36e1-4985-842f-5dfa51f85fe7 — embasa: remoção de zeros à esquerda, conversão para notação científica e limite de 15 dígitos significativos em planilhas de desktop; contorno por importar a coluna como texto.
