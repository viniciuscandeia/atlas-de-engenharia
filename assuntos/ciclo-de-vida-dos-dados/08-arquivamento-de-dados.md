---
assunto: ciclo-de-vida-dos-dados
topico: arquivamento-de-dados
resumo: "Mover dado pouco acessado para fora do caminho operacional preservando valor, legibilidade futura, integridade e prazo de descarte; arquivo não é backup."
quando_ler: "ao decidir o que sai do banco operacional, ao desenhar camadas quente/morna/fria, ao definir formato e metadados de longo prazo ou ao projetar consulta e reidratação de dado arquivado"
relacionados: [ciclo-de-vida-dos-dados/01-fundamentos-do-ciclo-de-vida-dos-dados, ciclo-de-vida-dos-dados/03-politica-de-retencao, ciclo-de-vida-dos-dados/04-retencao-legal-e-suspensao-de-descarte, ciclo-de-vida-dos-dados/06-expurgo-e-expiracao-em-escala, ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva, ciclo-de-vida-dos-dados/10-estrategia-de-backup, ciclo-de-vida-dos-dados/09-auditoria-de-dados, banco-de-dados/16-particionamento, engenharia-de-dados-e-analitica, custo-e-eficiencia]
---
# Arquivamento de dados

## Conceitos

**Arquivamento** é mover dado que deixou de ser usado no dia a dia, mas ainda tem valor ou obrigação de guarda, para um armazenamento separado do caminho operacional, mantendo-o íntegro, localizável e legível pelo prazo definido, e eliminando-o quando o prazo acaba. O ciclo completo é: elegibilidade, extração, empacotamento com contexto, gravação imutável, verificação, acesso eventual, descarte.

**Arquivo × backup.** São artefatos diferentes com perguntas diferentes.

| Aspecto | Backup | Arquivo |
|---|---|---|
| Pergunta | "Como volto ao estado de ontem se perder o sistema?" | "Como leio e comprovo este dado daqui a 10 anos?" |
| Conteúdo | Cópia de dado **ativo**, ponto no tempo | O **único** exemplar autoritativo de dado inativo (a origem é removida) |
| Mutabilidade | Sobrescrito e rotacionado | Imutável após gravado |
| Retenção | Curta, em ciclos (dias a meses) | Prazo de negócio ou legal (anos) |
| Formato | O do sistema de origem, restaurável só no mesmo software | Durável, autodescritivo, independente do sistema de origem |
| Restauração | Volta tudo ao sistema de origem | Consulta ou reidratação seletiva, sem recompor o sistema |
| Descarte | Rotação automática | Ação deliberada ao fim do prazo, com registro |

Um não substitui o outro. Arquivo sem backup é um exemplar único: corrupção ou perda do arquivo é perda definitiva (o arquivo também precisa de cópias redundantes, tratadas aqui como replicação do arquivo, não como backup do sistema). Backup sem arquivo mantém dado antigo no sistema operacional, ou preso em ciclos de rotação que o apagam, ou em formato que só o sistema original lê. Ver [Estratégia de backup](./10-estrategia-de-backup.md).

**Camadas de armazenamento (tiers).**

- **Quente**: dado de acesso frequente, latência de milissegundos, custo por GB mais alto, é o próprio banco operacional.
- **Morna**: acesso ocasional, ainda consultável online com latência maior e custo menor; por exemplo, tabelas históricas em armazenamento mais barato.
- **Fria**: acesso raro, custo mínimo por GB, custo e latência altos na leitura. Existem duas famílias: fria **online** (legível direto, cobra por leitura) e fria **offline** (precisa de reidratação antes da leitura, de minutos a muitas horas).

Camadas frias costumam ter **retenção mínima de cobrança**: apagar ou mover antes do mínimo gera taxa proporcional ao tempo restante. É regra comercial, não técnica, mas entra no cálculo de quando mover.

**Reidratação** é trazer o dado de uma camada fria offline de volta a uma camada legível, temporária ou permanente. É um fluxo com latência, custo e fila, não uma leitura comum.

**Preservação digital: o que o arquivo precisa garantir.** O modelo de referência de arquivos abertos de longo prazo (OAIS) organiza o problema em ideias úteis mesmo para sistemas corporativos:

- **Pacote de arquivo** (AIP): unidade armazenada = o dado + **informação de representação** (como interpretar os bits: formato, schema, dicionário de dados, unidades, códigos) + **informação de preservação** (identificador estável, procedência, regras de acesso, soma de verificação) + metadados descritivos para busca.
- **Comunidade designada**: quem deve conseguir entender o dado no futuro (auditor, jurídico, analista). O arquivo é bom se essa comunidade lê sem ajuda do autor original.
- **Ingestão, armazenamento, gestão de dados, administração, planejamento de preservação e acesso** como funções separadas: o arquivo não é só "um bucket", é um pequeno sistema com planejamento contra obsolescência.
- **Fixidade**: garantia de que o objeto não mudou, normalmente por soma de verificação (hash) conferida periodicamente.

**Por que existe.** Dado histórico no banco operacional aumenta custo, tempo de backup/restore, tamanho de índice e superfície de risco e vazamento; apagá-lo viola obrigações de guarda. O arquivamento resolve a tensão: sai do caminho crítico, permanece disponível a custo baixo, e some quando deve.

**Fronteiras.** Particionamento e armazenamento colunar: [banco-de-dados](../banco-de-dados/16-particionamento.md). Warehouse e lakehouse: [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/). Otimização de custo de armazenamento: [custo-e-eficiencia](../custo-e-eficiencia/). Quanto tempo guardar: [Política de retenção](./03-politica-de-retencao.md).

## Regras

1. **DEVE** distinguir arquivo de backup no desenho e nos nomes (processos, buckets, runbooks, SLAs separados). Porque: confundir os dois faz o arquivo ser tratado como rotativo ou o backup ser tratado como guarda legal.
2. **DEVE** definir critérios de elegibilidade explícitos e automatizáveis por tipo de dado: estado terminal da entidade (encerrada, paga, cancelada), idade desde o evento que fecha o ciclo, ausência de acesso recente, ausência de retenção legal ativa ([Retenção legal](./04-retencao-legal-e-suspensao-de-descarte.md)). Porque: "arquivar o que for velho" mistura dado ainda vivo e arquiva errado.
3. **DEVE** derivar o prazo de guarda e a data de descarte da política de retenção, e gravar essa data no metadado do pacote no momento do arquivamento. Porque: sem a data junto ao dado, ninguém sabe quando descartar e o arquivo cresce para sempre.
4. **DEVE** arquivar só dado de ciclo encerrado e imutável na origem; dado ainda alterável é congelado antes de sair. Porque: dado que muda depois de arquivado cria duas verdades.
5. **DEVE** verificar o arquivo (contagem, soma de verificação, leitura de amostra) **antes** de remover da origem, e remover da origem em passo separado e registrado. Porque: remover antes de confirmar é perda de dado.
6. **DEVE** empacotar o dado com sua informação de representação: versão do schema, dicionário de dados com significado e unidade de cada campo, tabelas de domínio e códigos resolvidos, versão da regra de negócio, fuso, codificação de caracteres, moeda. Porque: o dado sem esse contexto vira bytes ininteligíveis após a primeira mudança de sistema.
7. **DEVE** gravar em formato aberto, documentado publicamente, sem dependência de software proprietário, de preferência autodescritivo (esquema embutido ou ao lado) e sem perda. Porque: a legibilidade futura depende de qualquer pessoa poder escrever um leitor a partir da especificação.
8. **DEVE** manter cada pacote com identificador estável, soma de verificação registrada e metadado de procedência (sistema de origem, data de extração, versão do extrator, critério usado). Porque: sem isso não há como provar autenticidade nem localizar o dado.
9. **DEVE** gravar o arquivo em armazenamento imutável (escrita única, leitura múltipla, ou bloqueio lógico de alteração e exclusão até a data de descarte) com acesso de escrita restrito a poucas identidades; para dado pessoal, ver a regra 28. Porque: arquivo alterável perde valor probatório e fica exposto a erro e ransomware.
10. **DEVE** manter pelo menos duas cópias independentes do arquivo, em locais ou domínios de falha distintos, e conferir a soma de verificação de cada cópia periodicamente, reparando a partir de cópia boa. Porque: uma única cópia de dado sem origem é um ponto único de perda definitiva; falhas de mídia são correlacionadas.
11. **DEVE** garantir um caminho de acesso definido para todo dado arquivado: índice de busca fora do arquivo (metadados pesquisáveis) e procedimento documentado de reidratação com latência e custo conhecidos. Porque: dado que não se acha ou não se lê não é arquivo, é lixo caro.
12. **DEVE** testar periodicamente a leitura de ponta a ponta (reidratar uma amostra, abrir com o leitor atual, comparar com o esperado). Porque: o formato e o schema envelhecem e o teste é a única prova de que o arquivo é legível.
13. **DEVE** descartar ao fim do prazo, salvo retenção legal ativa, apagando todas as cópias e o índice e registrando o descarte (o quê, quando, por quê, quem aprovou), conforme [Propagação da exclusão](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md) e [Expurgo em escala](./06-expurgo-e-expiracao-em-escala.md). Porque: arquivo sem descarte é retenção indevida, risco regulatório e custo.
14. **DEVE** tratar dado pessoal arquivado como dado pessoal: classificação herdada ([Inventário e classificação](./02-inventario-e-classificacao-de-dados.md)), criptografia em repouso, acesso mínimo e auditado, e capacidade de atender pedido do titular quando a lei exigir. Porque: mover para armazenamento frio não suspende obrigações de proteção.
15. **DEVERIA** definir elegibilidade e camada por **política declarativa por classe de dado** (não por script avulso), executada por job agendado, idempotente, com limite de vazão. Porque: regras escondidas em código se perdem e o job precisa ser reexecutável.
16. **DEVERIA** escolher a camada pelo padrão de acesso esperado (frequência, latência tolerável, tamanho de leitura) e não só pelo custo por GB. Porque: camada fria cobra por leitura e retenção mínima; acesso frequente a ela pode custar mais que ficar na morna.
17. **DEVERIA** versionar o schema do arquivo e **não reescrever** pacotes antigos a cada mudança do sistema; migrar o formato só quando o leitor atual deixa de ler, mantendo o original até validar a conversão. Porque: reescrever em massa é caro, arriscado e destrói a fixidade.
18. **DEVERIA** limitar o número de formatos e versões em uso no arquivo (normalizar). Porque: proliferação de formatos é um risco de obsolescência tão grande quanto o formato antigo.
19. **DEVERIA** manter a integridade referencial entre ativo e arquivado por **referência estável com marca de arquivado**, não por chave estrangeira física: o registro ativo guarda o identificador do pacote ou um marcador "arquivado" e o resumo mínimo necessário. Porque: a chave física entre bancos separados não é verificável e bloqueia o arquivamento.
20. **DEVERIA** arquivar por **agregado completo** (a entidade raiz com todos os seus dependentes) numa unidade só. Porque: arquivar parte do agregado deixa órfãos e impede reconstituir o registro.
21. **DEVERIA** registrar em trilha de auditoria toda movimentação, leitura, reidratação e descarte ([Auditoria de dados](./09-auditoria-de-dados.md)). Porque: é a prova de que o ciclo foi cumprido.
22. **DEVERIA** planejar a migração de mídia/armazenamento antes do fim da vida útil esperada (ciclo de poucos anos para mídia, mais longo para armazenamento gerenciado), com verificação de soma antes e depois. Porque: obsolescência de mídia é causa comum de perda silenciosa.
23. **EVITAR** usar backup antigo como arquivo ("guardamos os backups de 7 anos"). Porque: exige o software e o schema originais para ler, não tem índice, não permite consulta seletiva e rotaciona por padrão.
24. **EVITAR** formato proprietário ou dump específico do motor de banco como único formato de arquivo. Porque: só o mesmo motor, em versão compatível, lê o dado.
25. **EVITAR** arquivar com compactação ou criptografia sem guardar o método, a versão e a chave de forma recuperável (gestão de chaves com o mesmo prazo do arquivo, salvo destruição deliberada pela regra 28). Porque: chave perdida equivale a dado destruído.
26. **EVITAR** esquema "stub" opaco na origem que esconde o dado arquivado e dispara reidratação implícita em leitura comum. Porque: gera latência imprevisível e custo de leitura sem controle; reidratação deve ser explícita.
27. **EVITAR** arquivar dado sob retenção legal sem preservar a suspensão de descarte, ou descartar por expiração dado que entrou em retenção legal depois de arquivado. Porque: destruir prova é infração.
28. **DEVE** decidir antes de arquivar como o dado pessoal sairá antes da data de descarte: chave por titular, destruída para eliminar ([Propagação da exclusão](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md), regras 26 a 29), ou bloqueio que admita remoção antecipada por papel separado e com registro. Sem nenhum dos dois, arquivar só o que tem obrigação de guarda pelo prazo inteiro do bloqueio e registrar essa base. Porque: bloqueio que ninguém pode levantar torna impossível atender a eliminação devida.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Entidade em estado terminal, sem acesso há mais que o limite, sem retenção legal | Arquivar o agregado completo | Manter no operacional |
| Dado ainda consultado em telas ou APIs de uso normal | Manter quente (ou particionar a tabela; ver [particionamento](../banco-de-dados/16-particionamento.md)) | Candidato a morna |
| Acesso raro, mas com latência de segundos aceitável e ocorrência previsível | Camada morna ou fria online | Candidato a fria offline |
| Acesso muito raro, tolerância de horas, finalidade guarda legal ou probatória | Fria offline com índice de metadados separado | Fria online |
| Leituras no arquivo ocorrem em lote e analíticas (volume grande) | Formato colunar aberto, particionado por data, consultável no lugar | Registro por pacote com reidratação pontual |
| Leitura pontual por identificador (atendimento, auditoria de um caso) | Pacote por entidade ou lote pequeno + índice por identificador | Lote grande com índice por faixa |
| Schema da origem mudou depois do arquivamento | Preservar versão do schema no pacote e manter o leitor por versão | Conversão em lote só se o leitor deixou de funcionar |
| Aplicação precisa exibir resumo do dado arquivado | Manter resumo mínimo (campos de listagem) no operacional + ponteiro | Tela consulta o arquivo sob demanda, com aviso de latência |
| Aplicação precisa **editar** o dado | Reidratar para o operacional, reabrir o ciclo e rearquivar depois | Não permitir edição: o arquivo é imutável |
| Reidratação de tabela inteira em escala | Reidratar por lote em área isolada (nunca sobre a tabela viva) e validar | Reidratar o agregado individual |
| Prazo vencido e sem retenção legal | Descartar todas as cópias, índice e chaves associadas; registrar | Prorrogar só com decisão registrada |
| Prazo vencido com retenção legal ativa | Suspender descarte e reavaliar no fim da suspensão ([Retenção legal](./04-retencao-legal-e-suspensao-de-descarte.md)) | Descartar |
| Pedido de eliminação de titular sobre dado arquivado | Localizar pelo índice e destruir a chave do titular, ou remover o pacote pelo papel separado; o pacote não é alterado no lugar ([Direitos do titular](./15-direitos-do-titular.md)) | Registrar a base legal que impede a eliminação |
| Precisa de restauração de desastre do sistema | Usar o backup ([Estratégia de backup](./10-estrategia-de-backup.md)) | Não usar o arquivo para isso |

**Camada de armazenamento, referência rápida.**

| Camada | Acesso | Latência típica de leitura | Custo por GB | Custo de leitura | Uso |
|---|---|---|---|---|---|
| Quente | Contínuo | ms | Alto | Baixo ou nulo | Operação |
| Morna | Ocasional | ms a segundos | Médio | Moderado | Histórico consultável |
| Fria online | Raro | ms a segundos | Baixo | Alto por GB lido | Guarda com consulta eventual |
| Fria offline (arquivo profundo) | Muito raro | Minutos a horas (varia por prioridade) | Mínimo | Alto + operação de reidratação | Guarda legal e probatória |

> Nota (posição minoritária): alguns fornecedores e autores argumentam que o arquivo clássico "morreu": tiering automático e transparente move dado frio para armazenamento barato e o mantém acessível sem processo separado. A posição dominante em preservação (padrões de arquivo e guias de preservação digital) é que, para guarda de longo prazo com valor legal, o arquivo precisa de pacote autocontido, índice, imutabilidade e planejamento contra obsolescência, que tiering transparente por si só não oferece. Tiering transparente serve bem para dado ainda de uso eventual (camada morna).

> Nota (posição minoritária): migração de formato é a estratégia dominante contra obsolescência. Para dados cujo formato não admite conversão validável (por exemplo, modelos de engenharia complexos), a alternativa é emulação, isto é, manter o software original executável. Dado de negócio tabular raramente precisa de emulação.

## Checklist

**Ao planejar**

- [ ] A classe de dado está inventariada e classificada; prazo e base legal vêm da política de retenção.
- [ ] Critério de elegibilidade definido por classe (estado terminal, idade, ausência de acesso, ausência de retenção legal).
- [ ] Camadas escolhidas pelo padrão de acesso e pela latência tolerada, com custo de leitura e retenção mínima considerados.
- [ ] Unidade de arquivamento definida como agregado completo, com identificador estável.
- [ ] Formato aberto, documentado, sem perda, autodescritivo; versão do schema e dicionário de dados no pacote.
- [ ] Metadados de busca e de preservação definidos (identificador, procedência, data de descarte, soma de verificação, regras de acesso).
- [ ] Índice de metadados fora do arquivo, com política própria de retenção e de proteção.
- [ ] Imutabilidade garantida por mecanismo de armazenamento, com poucas identidades de escrita e exclusão.
- [ ] Redundância: pelo menos duas cópias independentes; frequência de verificação de integridade definida.
- [ ] Gestão de chaves de criptografia com prazo igual ao do arquivo, e caminho de eliminação antecipada do dado pessoal definido (regra 28).
- [ ] Caminho de acesso e de reidratação documentado, com latência, custo e responsável.
- [ ] Integridade referencial entre ativo e arquivado definida (ponteiro e marcador, resumo mínimo).
- [ ] Fluxo de descarte definido, incluindo cópias, índice, chaves e retenção legal.
- [ ] Plano de renovação de mídia e de formato.

**Ao revisar**

- [ ] A origem só é limpa depois de verificação positiva do arquivo (contagem, soma, amostra).
- [ ] Cada pacote traz schema, dicionário, procedência, soma e data de descarte.
- [ ] Leitura de amostra do arquivo antigo foi testada com o leitor atual.
- [ ] Verificação periódica de soma roda, registra resultado e repara a partir de outra cópia.
- [ ] Nenhuma escrita ou exclusão é possível em pacote vigente fora do fluxo de descarte.
- [ ] Reidratação é explícita, com limite de vazão e sem escrita sobre a tabela viva.
- [ ] O descarte consulta o ponto central de suspensões, não uma marca gravada no pacote.
- [ ] Entidade alterada depois do arquivamento não é removida da origem.
- [ ] Acesso e reidratação aparecem na trilha de auditoria.
- [ ] Descartes passados deixaram registro e não restam cópias ou entradas de índice.
- [ ] Backup e arquivo têm processos, donos e métricas separados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Nosso arquivo é o backup de 7 anos" | Criar arquivo real: pacote autodescritivo, formato aberto, índice, imutabilidade |
| Dump do motor de banco como único formato de arquivo | Exportar em formato aberto e autodescritivo; dump pode existir como complemento |
| Dado arquivado sem dicionário de dados nem versão de schema | Reempacotar com a informação de representação enquanto alguém ainda conhece o significado |
| Remoção da origem na mesma transação ou job da cópia, sem verificação | Separar em etapas: copiar, verificar, registrar, remover |
| Tabelas arquivadas com chave estrangeira física para o ativo | Substituir por identificador estável e marcador de arquivado |
| Arquivo com uma só cópia | Replicar em domínio de falha distinto e verificar soma em cada cópia |
| Ninguém lê o arquivo há anos e não há teste | Agendar teste de leitura e reidratação de amostra |
| Soma de verificação guardada só ao lado do dado, no mesmo armazenamento | Guardar também em sistema separado |
| Arquivo cresce para sempre, sem data de descarte | Gravar data de descarte no pacote e rodar rotina de expiração |
| Descarte apaga o pacote mas deixa índice, cópias e chaves | Descartar todos os artefatos associados e registrar |
| Leitura comum da aplicação dispara reidratação escondida | Tornar reidratação explícita, assíncrona e com status |
| Reidratação restaura dado sobre registro vivo | Reidratar em área isolada e reconciliar por identificador |
| Arquivar linhas soltas de uma entidade | Arquivar o agregado inteiro |
| Mudança de schema na origem quebra a leitura do arquivo antigo | Manter leitor por versão de schema ou converter com validação |
| Camada fria usada para dado consultado toda semana | Subir para a morna; medir custo de leitura |
| Chave de criptografia rotacionada e a antiga apagada | Manter chaves antigas pelo prazo do arquivo ou recriptografar com verificação |
| Pacote de dado pessoal sob bloqueio que ninguém levanta, em claro ou com chave única | Chave por titular ou remoção por papel separado, decidida antes de gravar |
| Dado sob legal hold expira e é descartado | Integrar a suspensão ao job de descarte |

## Exemplo agnóstico

Pacote de arquivo para uma entidade encerrada (pedido) e fluxo de arquivamento.

```
# Layout de um pacote (diretório ou contêiner único)
pacote/
  manifesto.json        # identificador, versão do pacote, origem, data de extração,
                        # versão do extrator, critério de elegibilidade, soma por arquivo,
                        # data_descarte, classe_de_dado, regras_acesso; suspensão não vai aqui:
                        # o pacote é imutável, e o estado dela vive no ponto central (tópico 04)
  dados/
    pedido.<formato_aberto>       # agregado completo: cabeçalho + itens + pagamentos;
                                  # campos pessoais cifrados com a chave do titular (regra 28)
  contexto/
    schema_v7.<formato_aberto>    # estrutura e tipos usados nesta extração
    dicionario.md                 # significado, unidade, domínio e origem de cada campo
    dominios.<formato_aberto>     # códigos resolvidos (status, moeda, motivos)
    leia-me.md                    # como ler, regras de negócio da versão, fuso, codificação

# Índice de busca (separado do arquivo, no operacional ou em serviço próprio)
indice_arquivo(
  id_pacote, id_entidade, versao_arquivada, tipo, periodo, cliente_ref, camada,
  local_primario, local_copia, soma_pacote, extraido_em, data_descarte,
  status                    # gravando | arquivado | origem_removida | descartado
)

# Job de arquivamento (idempotente, em lotes pequenos)
para cada classe em politicas_de_arquivo:
  retomar primeiro as linhas de indice_arquivo com status = gravando
  candidatos = selecionar entidades
      onde estado = terminal
       e data_evento_final < hoje - classe.carencia
       e sem_acesso_desde < hoje - classe.limite_acesso
       e nao existe indice_arquivo para a entidade
      limitar classe.tamanho_lote          # hold não impede copiar; impede remover e descartar

  para cada entidade em candidatos:
    transacao:
      congelar(entidade)                                     # recusa alteração; reabrir exige desfazer o arquivamento
      inserir indice_arquivo(id_pacote = derivar(entidade.id, entidade.versao),
                             versao_arquivada = entidade.versao, extraido_em = agora,
                             data_descarte = entidade.data_evento_final + classe.prazo_guarda,
                             status = gravando)

    # retomável: o mesmo id e o mesmo extraido_em produzem os mesmos bytes
    agregado = carregar_agregado_completo(entidade)          # raiz + dependentes
    pacote = montar_pacote(agregado, linha_do_indice, schema_atual, dicionario, dominios)
    gravar_se_nao_existe(pacote, local_primario, bloqueio_ate = data_descarte)   # bloqueio do tipo da regra 28
    gravar_se_nao_existe(pacote, local_copia, bloqueio_ate = data_descarte)

    # verificação ANTES de qualquer remoção
    se soma(ler(local_primario)) != pacote.soma
       ou soma(ler(local_copia)) != pacote.soma
       ou contar_registros(pacote) != contar_registros(agregado)
       ou leitor_atual(pacote) falha:
          registrar_falha(entidade); alertar; continuar       # origem intacta; segue em gravando

    transacao:
      atualizar indice_arquivo(status = arquivado, soma_pacote = pacote.soma)
      marcar entidade.id_pacote = pacote.id                   # ponteiro
      manter resumo_minimo(entidade)                          # campos de listagem
    auditoria.registrar("arquivado", entidade, pacote.id)

# passo separado, após classe.janela_de_seguranca: remoção da origem
para cada linha com status = arquivado e janela vencida:
  lic = autorizar_descarte("arquivo", linha.id_pacote, entidade, "prazo")   # tópico 04
  se lic tem bloqueados: encerrar_licenca(lic, desfeita); continuar
  transacao:
    apagar entidade e dependentes onde versao = linha.versao_arquivada
    se nada foi apagado e a entidade ainda existe: desfazer; alertar("mudou depois de arquivada")
    atualizar status = origem_removida
  encerrar_licenca(lic, executada ou desfeita)

# Acesso e reidratação
buscar(criterio):                       # consulta apenas o índice, sem tocar o arquivo
  retornar indice_arquivo onde criterio

reidratar(id_pacote, solicitante, motivo):
  checar permissao(solicitante) e registrar auditoria("reidratacao_solicitada")
  pedir_leitura(local_primario(id_pacote))          # assíncrono; pode levar horas na camada fria
  quando disponível:
    validar soma contra manifesto
    carregar em area_de_staging (não na tabela viva)
    reconciliar por id_entidade; expor leitura ao solicitante por prazo limitado
    auditoria.registrar("reidratado", id_pacote)

# Verificação periódica de integridade
para cada pacote em amostra_ou_todos conforme frequência:
  para cada copia em [local_primario, local_copia]:
    se soma(copia) != manifesto.soma:
       reparar_a_partir_da_outra_copia(); alertar()
  registrar resultado_verificacao(pacote, data)

# Descarte
para cada pacote onde data_descarte <= hoje:
  lic = autorizar_descarte("arquivo", pacote.id, pacote, "prazo")          # tópico 04
  se lic tem bloqueados: encerrar_licenca(lic, desfeita); continuar
  registro_de_eliminacoes.garantir_ordem(pacote.id, tipo = EXPURGO)        # tópico 11
  apagar_todas_as_copias(pacote); descartar_chaves_exclusivas(pacote); remover_indice(pacote)
  registro_de_eliminacoes.concluir(pacote.id, "arquivo", agora); encerrar_licenca(lic, executada)
  auditoria.registrar("descartado", pacote.id, aprovador)

# Ao aplicar um hold: estender o bloqueio de armazenamento dos pacotes no escopo, sem data final;
# ao liberar, voltar à data de descarte
```

Integridade referencial entre ativo e arquivado: o pedido ativo some do operacional, mas o cliente ativo continua com uma lista de pedidos construída a partir de `resumo_minimo` e do ponteiro `id_pacote`. Detalhe completo só sob demanda, via reidratação ou leitura direta do pacote. Nenhuma chave estrangeira física aponta para o arquivo.

## Referências

**Livros**

- W. Curtis Preston, *Modern Data Protection*, O'Reilly, 2021, capítulos sobre arquivamento e distinção entre backup e arquivo — https://www.google.com/books/feeds/volumes?q=intitle:%22Modern+Data+Protection%22+archive+backup+difference (apenas a ficha bibliográfica foi aberta; texto não aberto: citado por conhecimento consolidado, capítulo sobre backup e arquivamento) — embasa: arquivo e backup têm objetivos, retenção e formatos distintos (regra 1, 23); confirmado pelas fontes abertas de AWS e do Digital Preservation Handbook abaixo.
- Laine Campbell, Charity Majors, *Database Reliability Engineering*, O'Reilly, 2017 (não aberto: citado por conhecimento consolidado; capítulos sobre armazenamento e gestão de dados) — embasa: separar dado quente de dado histórico e tratar recuperação e retenção como requisitos operacionais.

**Artigos/papers**

- ISO 14721 / CCSDS 650.0-M (OAIS), via resumos abertos: Wikipedia, "Open Archival Information System" — https://en.wikipedia.org/wiki/Open_Archival_Information_System — embasa: entidades funcionais (ingestão, armazenamento, planejamento de preservação, acesso), pacotes SIP/AIP/DIP, comunidade designada, informação de representação e de preservação (regras 6, 8, 12).
- Dublin Core Metadata Initiative, página "OAIS" — https://msi.dublincore.org/standards/oais — embasa: conteúdo de um pacote (conteúdo, descrição de preservação com procedência, identificadores e somas, empacotamento, descritivo).
- (ISO 15489-1, gestão de documentos: não aberto.)

**Blogs**

- Microsoft Tech Community, "Azure Blob Tiering Clarity" — https://techcommunity.microsoft.com/t5/azure-infrastructure-blog/azure-blob-tiering-clarity-truths-and-practical-guidance-for/ba-p/4493156 — embasa: camadas online × offline, reidratação com prioridade e latência de horas, retenção mínima como regra de cobrança, regras de ciclo de vida por data, monitoramento de padrões de acesso (regras 15, 16; tabela de camadas).

**Sites/guias de referência**

- AWS, "What is Data Archiving?" — https://aws.amazon.com/what-is/data-archiving/ — embasa: arquivo é imutável e backup é mutável; camadas quente/morna/fria; políticas de ciclo de vida automatizadas; índice de metadados; formatos abertos; testes de restauração; legal hold e armazenamento de escrita única.
- Digital Preservation Coalition, *Digital Preservation Handbook*, "Storage" — https://www.dpconline.org/handbook/organisational-activities/storage — embasa: backup não é preservação; múltiplas cópias independentes e separadas geograficamente; verificação de integridade; migração de mídia a cada poucos anos; falhas correlacionadas (regras 10, 22).
- Digital Preservation Coalition, *Digital Preservation Handbook*, "File formats and standards" — https://www.dpconline.org/handbook/technical-solutions-and-tools/file-formats-and-standards — embasa: formato aberto documentado, lossless para originais, normalização para poucos formatos, migração × emulação, metadados técnicos extraídos cedo (regras 7, 17, 18; nota minoritária).
- Digital Preservation Coalition, *Digital Preservation Handbook*, "Fixity and checksums" — https://www.dpconline.org/handbook/technical-solutions-and-tools/fixity-and-checksums — embasa: fixidade por soma de verificação, verificação periódica, reparo a partir de outra cópia, soma guardada em manifesto e em sistema separado (regra 10; antipadrão da soma).
- Digital Preservation Coalition, *Digital Preservation Handbook*, página inicial — https://www.dpconline.org/handbook — embasa: escopo geral da referência.
- (Library of Congress, fatores de sustentabilidade de formatos: acesso retornou 403, não aberto.)
