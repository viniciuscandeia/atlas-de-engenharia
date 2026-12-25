---
assunto: engenharia-de-dados-e-analitica
topico: formatos-de-arquivo-e-de-tabela
resumo: "Camada física do repositório analítico aberto: formato de arquivo colunar, partições, tamanho de arquivo, e formato de tabela com log de metadados (atomicidade, snapshots, evolução, deletes, manutenção)."
quando_ler: "ao definir como dados são gravados em armazenamento de objetos, escolher chave de partição e tamanho de arquivo, adotar formato de tabela aberto ou agendar compactação e expiração de snapshots"
relacionados: [engenharia-de-dados-e-analitica/08-data-warehouse-lake-e-lakehouse, engenharia-de-dados-e-analitica/05-pipelines-em-lote, engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento, engenharia-de-dados-e-analitica/14-unificacao-de-lote-e-stream, engenharia-de-dados-e-analitica/15-operacao-de-jobs-de-streaming, engenharia-de-dados-e-analitica/04-camadas-de-refinamento-de-dados, banco-de-dados/INDICE, ciclo-de-vida-dos-dados, apis-e-contratos, custo-e-eficiencia]
---
# Formatos de arquivo e de tabela sobre armazenamento de objetos

Este tópico cobre a camada física. Para a arquitetura (warehouse, lake, lakehouse) veja [08](./08-data-warehouse-lake-e-lakehouse.md). Para teoria de armazenamento colunar e motores de consulta veja [banco de dados](../banco-de-dados/INDICE.md). Para serialização de mensagens e schema de evento veja [apis e contratos](../apis-e-contratos/). Para eliminação definitiva por direito do titular veja [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/).

## Conceitos

**Armazenamento de objetos.** Serviço de chave-valor com objetos imutáveis, escala praticamente ilimitada, custo baixo por byte, latência alta por requisição e cobrança por número de requisições. Não há append, não há rename atômico barato e não há transação multiobjeto. Um objeto é gravado inteiro ou não existe. Toda a engenharia desta camada nasce dessas restrições: como obter tabelas mutáveis e consistentes sobre objetos imutáveis.

**Formato de arquivo por linha.** Registros contíguos (linha a linha). Bom para escrita sequencial, leitura de registro inteiro e troca entre sistemas. Ruim para análise, pois ler uma coluna exige ler todas.

**Formato de arquivo colunar.** Valores da mesma coluna ficam contíguos. O arquivo é dividido em grupos de linhas; cada grupo tem um bloco por coluna, subdividido em páginas; um rodapé no fim do arquivo guarda o esquema, a localização dos blocos e estatísticas (mínimo, máximo, contagem de nulos) por bloco. Como o rodapé vem depois dos dados, o arquivo é gravado em uma única passagem. O leitor lê o rodapé, descarta colunas e grupos irrelevantes (poda por projeção e por estatística) e lê só os intervalos de bytes necessários. Colunas homogêneas comprimem melhor (codificação por dicionário, repetição, delta, depois compressão geral).

**Partição (layout em diretórios).** Convenção de prefixos de chave em que o valor de uma ou mais colunas compõe o caminho do objeto. O motor de consulta poda prefixos inteiros por predicado. É uma otimização de leitura, não uma estrutura de dados: a listagem de milhares de prefixos custa requisições.

**Problema de arquivos pequenos.** Muitos objetos de poucos KB ou MB. Efeitos: mais requisições por consulta (limite de taxa e latência por objeto), mais tarefas e memória de planejamento, compressão pior, mais metadados por byte útil e rodapés lidos repetidamente. Nasce de ingestão frequente, streaming, excesso de partições e paralelismo alto de escrita.

**Formato de tabela aberto com log de metadados.** Camada de metadados sobre os arquivos de dados que define o que é a tabela em cada instante. A tabela é a lista de arquivos de dados referenciados pelo estado vigente, não o conteúdo do diretório. Duas famílias de implementação:

- **Log de transações** (sequência ordenada de arquivos de ações, com checkpoints periódicos que resumem o estado): cada versão adiciona ou remove arquivos.
- **Árvore de metadados com troca atômica de ponteiro** (arquivo de metadados raiz → lista de manifestos → manifestos → arquivos de dados): cada commit grava uma nova raiz e troca atomicamente o ponteiro do catálogo.

Em ambas: arquivos de dados são imutáveis; uma escrita grava arquivos novos e depois publica um commit que os torna visíveis de uma vez. Um snapshot é o conjunto completo de arquivos de uma versão. Leitores fixam um snapshot e não veem escritas concorrentes (isolamento por snapshot). Snapshots antigos permitem viagem no tempo e reversão enquanto seus arquivos existirem.

**Atomicidade sobre objetos.** O arquivo de dados só existe para leitores depois do commit; arquivos gravados e não commitados são órfãos invisíveis. O commit é uma operação de "criar se não existir" (versão N do log) ou de "trocar ponteiro se a base ainda for a atual" (comparar e trocar no catálogo). Dois escritores concorrentes disputam a mesma versão e apenas um vence; o outro revalida e tenta de novo (controle de concorrência otimista).

**Evolução de schema.** As colunas são rastreadas por identificador interno estável, não por nome nem posição. Adicionar, remover, renomear, reordenar e ampliar tipo são mudanças de metadados, sem reescrever dados. Rastreio por nome ressuscita coluna removida cujo nome é reutilizado; rastreio por posição impede remoção sem renomear as demais.

**Evolução de particionamento.** A especificação de partição é versionada nos metadados. Dados antigos mantêm o layout antigo; dados novos usam o novo; o planejador de consulta avalia cada especificação separadamente. Com partição oculta (a tabela deriva o valor de partição de uma coluna por transformação, como dia ou bucket), o consumidor filtra pela coluna original e não precisa conhecer o layout.

**Exclusão e atualização por linha.** Como arquivos são imutáveis, mudar uma linha exige uma das estratégias:

- **Copiar na escrita:** reescreve os arquivos afetados sem as linhas removidas ou com as linhas alteradas. Escrita cara, leitura simples.
- **Mesclar na leitura:** grava a mudança em arquivo auxiliar (arquivo de log delta, arquivo de exclusão por posição, arquivo de exclusão por igualdade, vetor de exclusão em bitmap). O leitor aplica as mudanças à leitura. Escrita barata, leitura mais cara até a compactação.

**Manutenção.** Compactação (reunir arquivos pequenos e aplicar exclusões pendentes), reescrita de manifestos, expiração de snapshots, remoção de órfãos e limpeza de metadados antigos. Sem elas a tabela degrada em desempenho e custo.

## Regras

### Formato de arquivo

1. **DEVE** usar formato colunar com rodapé de estatísticas para tabelas analíticas lidas por projeção e filtro. Porque: poda de colunas e blocos reduz bytes lidos e custo de requisição.
2. **DEVE** usar formato por linha apenas para troca, estágio de ingestão ou leitura de registro inteiro. Porque: formato por linha força leitura de todas as colunas em consultas analíticas.
3. **DEVE** gravar o esquema com tipos explícitos (inclusive decimal com precisão e escala e timestamp com semântica de fuso definida). Porque: inferência de tipo por amostra produz schema instável entre cargas.
4. **DEVERIA** dimensionar o grupo de linhas na ordem de dezenas a centenas de MB não comprimidos e a página na ordem de MB, e ajustar com medição. Porque: grupos pequenos multiplicam metadados e requisições; grupos enormes pressionam memória do escritor e reduzem paralelismo de leitura (heurística de mercado; confirme no seu motor).
5. **DEVERIA** escolher a compressão pelo perfil de uso: compressão rápida (baixo custo de CPU) para dados quentes, compressão de maior razão para dados frios e dominados por transferência. Porque: o gargalo alterna entre CPU e I/O.
6. **DEVERIA** ordenar ou agrupar os dados dentro dos arquivos pelas colunas mais filtradas (ordenação lexicográfica ou curva de preenchimento de espaço para várias colunas). Porque: faixas mín/máx estreitas por arquivo e bloco tornam a poda por estatística efetiva; sem ordenação os intervalos se sobrepõem e nada é podado.
7. **EVITAR** colunas de alta cardinalidade como única estratégia de dicionário e colunas de texto grande dentro de tabelas analíticas estreitas. Porque: o dicionário estoura e o tamanho do bloco perde previsibilidade.

### Partições e tamanho de arquivo

8. **DEVE** escolher a chave de partição pela coluna que a maioria das consultas filtra com igualdade ou faixa e que tenha cardinalidade baixa a moderada (tempo em granularidade de dia é o caso típico). Porque: a partição serve à poda; coluna sem predicado frequente só multiplica diretórios.
9. **DEVE** garantir que cada partição contenha arquivos suficientes para atingir o tamanho-alvo. Se o volume por partição for menor que o alvo, reduza a granularidade ou remova a partição. Porque: partição fina com pouco dado gera exatamente o problema de arquivos pequenos.
10. **EVITAR** partição por coluna de alta cardinalidade (identificador de usuário, endereço). Porque: explode o número de prefixos e de arquivos; use agrupamento por hash (buckets) ou ordenação dentro do arquivo.
11. **DEVE** definir tamanho-alvo de arquivo, tipicamente de 128 MB a 1 GB, e medir contra o padrão de consulta: menor para consultas pontuais de baixa latência, maior para varreduras. Porque: o tamanho equilibra paralelismo, número de requisições e custo de reescrita. Referências de mercado variam entre cerca de 120 MB e 512 MB como padrão.
12. **DEVE** tratar o tamanho-alvo como melhor esforço: uma tarefa de escrita não produz arquivo maior que os dados que recebeu. Porque: sem repartição prévia por partição, cada tarefa gera um arquivo pequeno por partição tocada.
13. **DEVERIA** repartir/ordenar os dados por chave de partição antes de gravar (distribuição por partição). Porque: reduz o número de arquivos por tarefa e por partição.
14. **DEVE** alinhar o tamanho de grupo de linhas ao tamanho-alvo de arquivo (um ou poucos grupos por arquivo). Porque: arquivo com muitos grupos minúsculos anula a vantagem do formato.
15. **DEVE** limitar o número de partições e de arquivos por consulta usando metadados de tabela (manifestos e estatísticas) em vez de listar diretórios. Porque: listagem de objetos é lenta, limitada e cobrada.

### Formato de tabela

16. **DEVE** usar formato de tabela com log de metadados quando houver mais de um escritor, necessidade de atualização/exclusão, leitura consistente durante escrita ou viagem no tempo. Porque: diretório de arquivos soltos não tem atomicidade nem isolamento.
17. **DEVE** tratar arquivos de dados como imutáveis e publicar mudanças só por commit de metadados. Porque: é o que dá atomicidade e permite leitores em snapshots antigos.
18. **DEVE** gravar os arquivos de dados antes do commit e nunca tornar visível arquivo parcial. Porque: falha entre gravação e commit deixa apenas órfãos, que a manutenção remove.
19. **DEVE** garantir que o armazenamento ou o catálogo ofereça a primitiva de "criar se não existir" ou "trocar ponteiro condicionalmente". Porque: sem ela, dois escritores sobrescrevem versões um do outro; quando o armazenamento não a oferece, use catálogo externo coordenador.
20. **DEVE** tornar escritores idempotentes e prever nova tentativa após conflito de commit (revalidar contra a versão nova). Gravar o identificador do lote nos metadados do snapshot e procurá-lo no histórico antes de cada tentativa e após resultado incerto (tempo esgotado, conexão caída); manter o histórico por mais tempo que a maior retentativa. Resultado desconhecido nunca autoriza apagar os arquivos gravados. Porque: controle otimista implica conflitos legítimos, e a nova tentativa reaplica a operação; sem o identificador, o commit que deu certo e perdeu a resposta é repetido e duplica o lote.
21. **DEVERIA** particionar escritas concorrentes de modo que operações em partições distintas não conflitem (por exemplo, cada pipeline grava em uma partição própria). Porque: a detecção de conflito é por arquivo ou partição tocados; sobreposição eleva falhas e reprocessamento.
22. **DEVE** fixar um snapshot por consulta ou por job (e, para jobs multi-passos, fixar o mesmo identificador de snapshot em todos). Porque: garante leitura consistente e reprodutível.
23. **DEVE** tratar viagem no tempo como recurso limitado pela retenção de snapshots, não como backup. Porque: expiração e limpeza removem arquivos antigos; backup exige cópia independente.

### Evolução

24. **DEVE** exigir que o formato de tabela rastreie colunas por identificador estável. Porque: renomear e reordenar passam a ser seguros e coluna reutilizada não traz dados antigos.
25. **DEVE** limitar mudanças de tipo às ampliações seguras (inteiro menor para maior, precisão de decimal maior com mesma escala, ponto flutuante simples para duplo). Porque: reduzir ou trocar categoria exige reescrita e pode perder dados.
26. **DEVE** adicionar coluna nova como opcional (aceita nulo) e com valor default explícito para leitores. Porque: arquivos antigos não têm a coluna e a leitura devolve nulo.
27. **DEVERIA** evoluir o particionamento (por exemplo, de mês para dia quando o volume cresce) alterando a especificação nos metadados e deixando o histórico como está. Porque: reescrever anos de dados para mudar layout é caro e desnecessário.
28. **DEVERIA** reescrever dados antigos para o novo layout apenas se consultas sobre o histórico forem frequentes e lentas. Porque: o ganho precisa pagar o custo de reescrita.
29. **DEVE** coordenar mudança de schema com produtores e consumidores por [contrato de dados](./19-contratos-de-dados.md). Porque: evolução de metadados é segura para a tabela, não para quem lê colunas por nome em outro sistema.

### Exclusão e atualização

30. **DEVE** escolher a estratégia por padrão de escrita: copiar na escrita para tabelas lidas muito e alteradas raramente; mesclar na leitura para tabelas com muitas atualizações pequenas e baixa latência de ingestão (captura de mudanças, streaming). Porque: o custo muda de lado entre escrita e leitura.
30a. **DEVE** agendar compactação para tabelas que usam mesclagem na leitura. Porque: sem ela a leitura aplica pilhas crescentes de arquivos de exclusão ou log, e a latência de consulta cresce com o número de mudanças não compactadas.

31. **DEVERIA** preferir vetor de exclusão (bitmap de posições por arquivo) a exclusão por igualdade quando o formato oferecer. Porque: exclusão por igualdade obriga o leitor a comparar chaves contra todos os arquivos da partição mais antigos que o arquivo de exclusão; vetor de exclusão é aplicado por arquivo.
32. **EVITAR** atualizações linha a linha em lote pequeno sobre copiar na escrita. Porque: cada commit reescreve arquivos inteiros (amplificação de escrita) por poucas linhas alteradas.
33. **DEVE** tratar exclusão lógica como não definitiva: dados excluídos continuam nos arquivos antigos e em snapshots retidos. Eliminação definitiva exige, nesta ordem: (1) excluir as linhas; (2) reescrever todo arquivo de dados que as contém, em partições de qualquer idade, porque na mesclagem na leitura o arquivo original continua vigente; (3) expirar todo snapshot anterior à reescrita, inclusive os retidos por ramo, etiqueta ou número mínimo; (4) remover os arquivos sem referência. O prazo do pedido limita a retenção de snapshots, e não o contrário. O processo é detalhado em [eliminação definitiva](../ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva.md). Porque: expirar snapshot não apaga arquivo que o snapshot atual ainda usa.

### Manutenção

34. **DEVE** agendar compactação de arquivos (reunir pequenos em alvo, aplicar exclusões, opcionalmente reordenar). Porque: ingestão contínua sempre cria arquivos pequenos novamente.
35. **DEVE** agendar expiração de snapshots com retenção definida pelo requisito de viagem no tempo e de recuperação. Porque: sem expiração, metadados e arquivos obsoletos crescem sem limite e o custo de planejamento aumenta.
36. **DEVE** agendar remoção de arquivos órfãos com margem de idade maior que a duração da maior escrita em andamento. Porque: um arquivo recém-gravado ainda não commitado parece órfão, e removê-lo corrompe a escrita.
37. **DEVE** garantir que a retenção de limpeza física seja maior que a duração do job de leitura mais longo e que o intervalo de atraso aceito de leitores. Porque: remover arquivos de um snapshot que um leitor ainda usa causa falha de leitura.
38. **DEVERIA** compactar primeiro as partições recentes e mais lidas, e as antigas com menor frequência. Porque: concentra o custo onde há ganho e dá frescor previsível.
39. **DEVERIA** reescrever manifestos (ou criar checkpoints do log) quando o planejamento de consulta ficar lento. Porque: manifestos fragmentados e logs longos elevam o tempo de abertura da tabela.
40. **DEVERIA** limpar arquivos antigos de metadados em tabelas com commits frequentes. Porque: cada commit gera um novo arquivo de metadados e a lista cresce.
41. **DEVE** executar compactação como escritor normal, sujeito a conflito: uma compactação que reescreve arquivos tocados por escrita concorrente falha e deve ser repetida ou escalonada fora das janelas de escrita pesada. Porque: ela segue o mesmo controle otimista.
42. **DEVE** monitorar: número e tamanho médio de arquivos por partição, número de snapshots, tamanho dos metadados, fração de linhas com exclusão pendente e tempo de planejamento. Porque: esses são os sinais de que a manutenção falhou.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Tabela analítica lida por projeção e filtro | Formato colunar com estatísticas | Formato por linha só para troca ou estágio |
| Um único escritor, dados só anexados, sem exclusão, sem leitor concorrente | Diretório de arquivos colunares com partição pode bastar | Formato de tabela com log de metadados |
| Múltiplos escritores, atualização, exclusão, viagem no tempo | Formato de tabela aberto com catálogo coordenador | Não use diretório solto |
| Coluna filtrada com cardinalidade baixa/moderada | Particionar por ela (ou por transformação dela) | Ordenar/agrupar dentro do arquivo |
| Coluna filtrada de alta cardinalidade | Buckets por hash ou ordenação e estatísticas | Não particionar por valor bruto |
| Volume por partição menor que o tamanho-alvo | Reduzir granularidade da partição | Manter partição atual |
| Leitura intensa, atualização rara, pipeline em lote | Copiar na escrita | Mesclar na leitura |
| Atualização frequente de poucas linhas, ingestão de captura de mudanças ou streaming | Mesclar na leitura mais compactação programada | Copiar na escrita se a latência de escrita permitir |
| Consulta de baixa latência pontual | Alvo de arquivo menor, ordenação por chave de busca | Alvo maior para varreduras |
| Muitos arquivos pequenos recorrentes | Repartir antes de gravar mais compactar | Compactação sozinha apenas mascara |
| Padrão de consulta mudou, partição ruim | Evoluir especificação de partição | Reescrita completa só se o histórico for muito consultado |
| Várias colunas filtradas em combinação | Ordenação multi-coluna por curva de preenchimento | Ordenação lexicográfica por uma coluna |
| Requisito de eliminação definitiva de dados | Excluir, reescrever os arquivos afetados, expirar snapshots, ramos e etiquetas anteriores e remover arquivos (regra 33) | Exclusão lógica não basta |
| Escritor concorrente em mesma partição conflita com frequência | Separar partições por escritor ou serializar o commit | Aceitar nova tentativa se raro |

> Nota (posição minoritária): parte da literatura de mercado descreve a compactação em tempo de escrita (preencher arquivos pequenos existentes com novos registros) como alternativa a compactar depois. A posição dominante é separar: escrever rápido e compactar de forma assíncrona. A escrita que expande arquivos existentes reduz o problema na origem, mas aumenta latência e acopla a escrita ao tamanho de arquivos prévios.

> Nota (posição minoritária): alguns sistemas rastreiam colunas por nome ou por posição e mantêm esquema de forma mais simples. A posição dominante em formatos de tabela modernos é o identificador estável de coluna, por causa das garantias de correção na evolução.

## Checklist

**Ao planejar**

- [ ] A carga justifica formato de tabela com log (vários escritores, exclusão, viagem no tempo, consistência de leitura)?
- [ ] Chave de partição derivada do predicado mais frequente, com cardinalidade controlada e volume por partição acima do tamanho-alvo.
- [ ] Tamanho-alvo de arquivo e de grupo de linhas definidos e justificados pelo padrão de consulta.
- [ ] Ordenação ou agrupamento definido para as colunas mais filtradas.
- [ ] Estratégia de exclusão e atualização (copiar na escrita ou mesclar na leitura) escolhida pelo padrão de escrita.
- [ ] Primitiva de commit atômico disponível no armazenamento ou no catálogo.
- [ ] Política de retenção de snapshots, de órfãos e de metadados definida com o requisito de viagem no tempo e de eliminação.
- [ ] Agenda de compactação por camada e partição (recentes mais frequente).
- [ ] Estratégia de concorrência: quem escreve em quê, e o que acontece em conflito.
- [ ] Política de evolução de schema ligada ao contrato de dados.

**Ao revisar**

- [ ] Média e distribuição de tamanho de arquivo por partição dentro do alvo; sem cauda de arquivos de KB.
- [ ] Nenhuma partição por coluna de alta cardinalidade.
- [ ] Compactação, expiração e remoção de órfãos rodando e com alertas de falha.
- [ ] Margem de idade de órfãos maior que a escrita mais longa; retenção de limpeza maior que o job de leitura mais longo.
- [ ] Escritores com nova tentativa após conflito e idempotentes.
- [ ] Tabelas com mesclagem na leitura têm compactação agendada e monitoramento de exclusões pendentes.
- [ ] Jobs multi-passo fixam o snapshot lido.
- [ ] Mudanças de schema usam só operações seguras; tipos ampliados e colunas novas opcionais.
- [ ] Viagem no tempo não é usada como backup.
- [ ] Consultas de dados históricos não dependem de snapshots já expirados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Milhares de arquivos de poucos KB por partição | Repartir antes da escrita, aumentar o intervalo de micro-lotes, compactar e agendar compactação |
| Partição por identificador de usuário ou por minuto | Partição por dia; buckets por hash ou ordenação para o identificador |
| Consulta lenta no planejamento, não na leitura | Reescrever manifestos, criar checkpoint, expirar snapshots, reduzir número de arquivos |
| Armazenamento cresce apesar de exclusões | Reescrever arquivos com exclusões pendentes, expirar snapshots e remover órfãos; sem isso o dado excluído fica em arquivos retidos |
| Remoção de órfãos apaga arquivo de escrita em curso | Margem de idade maior que a maior escrita |
| Leitores falham com arquivo não encontrado | Retenção de limpeza menor que a duração do leitor; ampliar retenção |
| Leitura de tabela com mesclagem na leitura piora a cada dia | Compactar aplicando exclusões; reduzir intervalo |
| Atualização de poucas linhas reescreve gigabytes | Trocar para mesclagem na leitura, ou agrupar as mudanças em lotes |
| Escritores falham todos os dias por conflito de commit | Particionar a escrita por escritor, reduzir sobreposição, reordenar janelas |
| Dados lidos por dois jobs em momentos diferentes divergem | Fixar o mesmo snapshot nos dois |
| Colunas renomeadas retornam dados antigos ou nulos | Usar formato que rastreia coluna por identificador |
| Esquema inferido muda entre cargas | Declarar esquema explícito e validar na entrada |
| Viagem no tempo tratada como backup | Cópia independente e política de recuperação própria |
| Eliminação por direito do titular só via exclusão lógica | Reescrever os arquivos afetados e só então expirar snapshots e remover arquivos (regra 33) |
| Pasta de arquivos soltos com leitores durante escrita | Migrar para formato de tabela com commit atômico |
| Compactação nunca termina por conflito com escrita | Escalonar fora do pico ou compactar partições fechadas |

## Exemplo agnóstico

Esquema neutro de uma tabela de eventos, particionada por dia, com ordenação por chave de busca, tamanho-alvo definido e rotina de manutenção.

```
TABELA eventos
  colunas:   id_coluna=1 evento_id STRING NOT NULL
             id_coluna=2 conta_id  STRING NOT NULL
             id_coluna=3 ocorrido_em TIMESTAMP NOT NULL
             id_coluna=4 valor DECIMAL(18,2)
  partição:  dia(ocorrido_em)              -- oculta: consulta filtra por ocorrido_em
  ordenação: (conta_id ASC, ocorrido_em ASC)
  propriedades:
     tamanho_alvo_arquivo      = 256 MB
     tamanho_grupo_linhas      = 128 MB (não comprimido)
     compressão                = rápida
     estratégia_exclusão       = mesclar_na_leitura   -- captura de mudanças frequente

ESCRITA (idempotente, otimista; lote_id estável entre tentativas)
  base  = snapshot_atual()
  dados = repartir_por(dia(ocorrido_em)) -> ordenar(conta_id, ocorrido_em)
  novos = gravar_arquivos_colunares(dados, alvo=256MB)      -- ainda invisíveis
  repetir até N vezes:
     se historico_contem(lote_id): retornar OK               -- tentativa anterior confirmou
     r = commit_condicional(base -> base + adiciona(novos), metadados = {lote_id})
     se r == OK: retornar OK
     base = snapshot_atual()                                 -- conflito ou resultado desconhecido
     validar_conflito(novos, base)  -- falha se outro commit tocou os mesmos arquivos/partições
  se historico_contem(lote_id): retornar OK
  falhar                            -- os arquivos só são órfãos se o commit comprovadamente não ocorreu

MANUTENÇÃO (agendada)
  diária, partições dos últimos 3 dias:
     compactar(arquivos < 0.75*alvo -> alvo, aplicar_exclusões=sim)
  semanal:
     reescrever_manifestos()
     expirar_snapshots(mais_antigos_que = 7 dias, manter_mínimo = 5)
     remover_órfãos(mais_antigos_que = 3 dias)   -- > escrita mais longa
     limpar_metadados_antigos()
  a cada pedido de eliminação, dentro do prazo do pedido:
     excluir(linhas do titular)
     reescrever(arquivos que as contêm, partições de qualquer idade, aplicar_exclusões=sim)
     expirar_snapshots(anteriores à reescrita, incluindo ramos e etiquetas, sem manter_mínimo)
     remover arquivos que nenhum snapshot referencia

EVOLUÇÃO
  adicionar_coluna(id_coluna=5, canal STRING NULL DEFAULT null)   -- sem reescrita
  renomear(id_coluna=2, conta_id -> cliente_id)                    -- id estável
  alterar_partição(dia(ocorrido_em) -> hora(ocorrido_em))          -- nova especificação só para dados novos

LEITURA
  s = snapshot_em(t)          -- viagem no tempo, dentro da retenção
  ler(s, filtro=conta_id='x' E ocorrido_em em [d1,d2])
     -> poda por partição, depois por estatística de arquivo/grupo, depois colunas necessárias
```

## Referências

**Livros**

- Joe Reis e Matt Housley, *Fundamentals of Data Engineering*, cap. 6 (Storage) e apêndice A (serialização e compressão) — https://www.oreilly.com/library/view/fundamentals-of-data/9781098108298/ch06.html — (não aberto: citado por conhecimento consolidado; a página da editora retornou 403) — embasa: formatos por linha versus colunar, imutabilidade do armazenamento de objetos, motivação para formatos de tabela. As regras vêm confirmadas pelas fontes abertas abaixo.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 3 (armazenamento e recuperação, orientação a colunas) e cap. 4 (codificação) — (não aberto: citado por conhecimento consolidado) — embasa: armazenamento colunar, compressão e dicionário. As regras vêm confirmadas pela documentação do formato colunar abaixo.

**Artigos/papers**

- Armbrust et al., *Delta Lake: High-Performance ACID Table Storage over Cloud Object Stores*, VLDB 2020 — https://www.vldb.org/pvldb/vol13/p3411-armbrust.pdf — abertura parcial (somente o índice do PDF foi legível: características e limitações de armazenamentos de objetos, dados, log, checkpoints, transações de escrita, níveis de isolamento, viagem no tempo, upsert/delete/merge, layout, evolução de schema) — embasa: a estrutura do problema (tabelas ACID sobre objetos imutáveis, log, checkpoints). Detalhes de mecanismo vêm do protocolo abaixo.

**Blogs**

- (nenhum blog aberto de fato; resultados de busca sobre arquivos pequenos e compactação não foram abertos e por isso não são citados)

**Sites/guias de referência**

- Apache Iceberg, *Table Spec* — https://iceberg.apache.org/spec/ — embasa: snapshot, manifestos, troca atômica de metadados, concorrência otimista e isolamento serializável, números de sequência, evolução de especificação de partição, identificadores de campo e promoções de tipo, arquivos de exclusão (posição, igualdade) e vetores de exclusão, ordem de classificação. Lido apenas até o caractere 200000 de cerca de 357000; a seção de resolução de conflito de commit não foi lida.
- Apache Iceberg, *Evolution* — https://iceberg.apache.org/docs/latest/evolution/ — embasa: evolução de schema só de metadados, correção por identificador de coluna, evolução de partição sem reescrever dados, partição oculta.
- Apache Iceberg, *Maintenance* — https://iceberg.apache.org/docs/latest/maintenance/ — embasa: expiração de snapshots, remoção de arquivos antigos de metadados, lista de rotinas (órfãos, compactação, reescrita de manifestos, arquivos de exclusão). Apenas a seção de expiração e o início da de metadados foram lidos em texto.
- Apache Parquet, *File Format* — https://parquet.apache.org/docs/file-format/ — embasa: grupos de linhas, blocos por coluna, rodapé após os dados, escrita em uma passagem, leitura por rodapé.
- Apache Iceberg, *Branching and Tagging* — https://iceberg.apache.org/docs/latest/branching/ — embasa: ramos e etiquetas retêm snapshots por prazo próprio, e o ramo por número mínimo de snapshots.
- Delta Lake, *Deletion vectors* — https://docs.delta.io/latest/delta-deletion-vectors.html — embasa: a linha marcada como excluída permanece no arquivo de dados até a reescrita, e só depois dela a limpeza dos arquivos antigos a remove fisicamente.
- Delta Lake, *Delta Transaction Log Protocol* — https://raw.githubusercontent.com/delta-io/delta/master/PROTOCOL.md — embasa: log como unidade de atomicidade, ações de adicionar e remover, checkpoints, vetores de exclusão, retenção de limpeza (padrão de 7 dias), ratificação sequencial de versões por catálogo. Leitura apenas dos primeiros 100000 caracteres de cerca de 215000.
- Apache Hudi, *Table & Query Types* — https://hudi.apache.org/docs/table_types — embasa: trade-off copiar na escrita versus mesclar na leitura, compactação necessária só para mesclagem, usos recomendados.
- Apache Hudi, *File Sizing* — https://hudi.apache.org/docs/file_sizing — embasa: custos de arquivos pequenos (consultas, pipelines, armazenamento), tamanho-alvo e limite de arquivo pequeno (padrões de cerca de 120 MB e 100 MB), dimensionamento na escrita, clustering.
