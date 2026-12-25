---
assunto: componentes-comuns-de-produto
topico: processamento-pos-upload
resumo: "Máquina de estados do arquivo recebido: quarentena até a varredura, extração de metadados, derivados (miniaturas, pré-visualizações, transcodificação, texto), idempotência, estado visível ao usuário, falha parcial e reprocessamento versionado."
quando_ler: "ao projetar o que acontece com um arquivo entre o fim do upload e o momento em que ele pode ser usado, ou ao mudar a lógica de geração de derivados"
relacionados: [componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados, componentes-comuns-de-produto/03-upload-direto-e-retomavel, componentes-comuns-de-produto/05-entrega-e-ciclo-de-vida-de-arquivos, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha, seguranca-por-design, mensageria-e-processamento-assincrono]
---
# Pipeline de processamento pós-upload

## Conceitos

**Pipeline pós-upload** é o conjunto de etapas assíncronas que transforma um blob recém-recebido em um arquivo utilizável pelo produto. O upload (ver [03-upload-direto-e-retomavel](./03-upload-direto-e-retomavel.md)) termina quando os bytes estão no armazenamento; o arquivo só passa a ser "disponível" depois que o pipeline conclui as etapas obrigatórias.

**Estado do arquivo** é um atributo do registro de metadados (ver [02-armazenamento-de-arquivos-e-metadados](./02-armazenamento-de-arquivos-e-metadados.md)), separado do estado de cada derivado. O arquivo tem um ciclo de vida curto e linear; cada derivado tem seu próprio ciclo. Misturar os dois num único campo é a origem da maioria dos bugs de "arquivo preso em processando".

**Quarentena** é a área lógica (prefixo, bucket, tag de estado ou registro com estado `em_varredura`) onde o objeto original fica inacessível a leitores comuns até que a varredura emita veredito. O objetivo é que nenhum consumidor (download, pré-visualização, indexação, compartilhamento, outros derivados) toque bytes não verificados.

**Derivado** é qualquer artefato calculado a partir do original: miniatura, pré-visualização de página, transcodificação para formatos de reprodução, texto extraído, metadados técnicos. Derivados são **descartáveis e reproduzíveis**: a fonte da verdade é sempre o original mais a versão da lógica que os produziu.

**Metadados extraídos** (dimensões, duração, codec, páginas, orientação, data de captura, tipo detectado) são dados derivados do conteúdo, distintos dos metadados declarados pelo cliente (nome, tipo informado). O que o cliente declara é dado não confiável.

**Geração eager vs. sob demanda.** *Eager*: derivados criados logo após o upload, em tamanhos canônicos. *Sob demanda* (lazy): criados na primeira requisição e armazenados. *Híbrido*: poucos tamanhos canônicos eager, o resto lazy com parâmetros restritos a uma lista permitida.

**Grafo de tarefas.** Processamento de mídia e documentos é modelado como grafo acíclico dirigido: cada nó é uma transformação com entrada e saída bem definidas (documento → PDF → imagens de página; vídeo → partes → codificação por parte → junção), o que permite paralelismo, reaproveitamento de passos intermediários e nova tentativa por nó.

Por que existe: o upload precisa responder rápido, mas inspeção, varredura e geração de derivados são lentas, falham de forma independente e consomem recursos de natureza diferente. A separação em etapas isoladas, com estado explícito, impede que uma etapa lenta bloqueie o usuário e permite recuperar apenas o que falhou.

Fronteiras: técnicas de detecção de malware e validação de tipo como defesa estão em [seguranca-por-design](../seguranca-por-design/); filas, retentativas, dead letter e workflows duráveis estão em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/). Este tópico trata do fluxo de estados do arquivo e da política de derivados, não do mecanismo de transporte.

### Máquina de estados do arquivo

```
            upload concluído
  (enviando) ───────────────► recebido
                                 │ (evento "objeto criado")
                                 ▼
                           em_varredura ──(veredito: infectado)──► rejeitado ──► (purga após retenção)
                                 │  ▲
                (veredito: limpo)│  └─ (varredura não conclusiva: nova tentativa; esgotou ► falha_varredura)
                                 ▼
                         em_processamento ──(etapa obrigatória falha sem recuperação)──► falha
                                 │
                 (etapas obrigatórias ok)
                                 ▼
                             disponível ──(derivados opcionais pendentes ou falhos ficam em estado próprio)
```

Estados terminais: `disponível`, `rejeitado`, `falha`. `falha_varredura` é terminal até intervenção ou nova tentativa manual. Transições só andam para frente, exceto o reprocessamento explícito (`disponível → em_processamento`), que cria um novo ciclo sem apagar o original.

## Regras

1. **DEVE** colocar todo objeto recém-recebido em quarentena e negar leitura a qualquer consumidor, inclusive geradores de derivado, até o veredito da varredura ser "limpo". Porque: derivar de bytes não verificados executa parsers (imagem, documento, vídeo) sobre conteúdo potencialmente hostil e propaga o arquivo para fora da área isolada.
2. **DEVE** modelar o estado do arquivo como máquina de estados explícita, com transições permitidas validadas no momento da escrita (atualização condicional "de estado X para Y"). Porque: transições livres produzem estados impossíveis e corridas entre processadores.
3. **DEVE** tratar "varredura não concluída" como estado distinto de "limpo". Estados de erro, tipo não suportado, arquivo grande demais ou acesso negado na varredura **NÃO DEVEM** ser promovidos a limpo. Porque: falhar aberto transforma qualquer falha do scanner em bypass da proteção.
4. **DEVE** mudar para `disponível` somente quando todas as etapas obrigatórias terminaram. Definir por tipo de arquivo quais etapas são obrigatórias (ex.: varredura e extração de metadados básicos) e quais são opcionais (ex.: texto para busca, pré-visualização grande). Porque: bloquear a disponibilidade por derivado opcional piora a experiência; liberar sem varredura quebra a segurança.
5. **DEVE** tornar cada etapa idempotente: o mesmo evento processado duas vezes produz o mesmo resultado final, sem duplicar derivados nem metadados. Usar chave de idempotência determinística (id do arquivo + versão do original + nome do derivado + versão da lógica) e gravação condicional. Porque: o transporte de eventos entrega pelo menos uma vez, e o serviço de varredura também pode entregar o resultado mais de uma vez.
6. **DEVE** tornar a aplicação do veredito monotônica: um veredito "infectado" nunca é sobrescrito por "limpo" vindo de evento atrasado ou duplicado do mesmo objeto. Porque: eventos fora de ordem não podem reabrir um arquivo rejeitado.
7. **DEVE** gravar o original como imutável e derivados em caminhos próprios, nunca sobrescrevendo o original. Porque: o reprocessamento depende de um original intacto.
8. **DEVE** versionar cada derivado com a versão da lógica que o produziu (`versao_pipeline` ou `versao_gerador`) e a incluir na chave de armazenamento ou no registro do derivado. Porque: é o que permite saber quais derivados estão obsoletos e servir o antigo enquanto o novo é gerado.
9. **DEVE** isolar a execução dos geradores de derivado (processo com syscalls restritas, sem rede, sem credenciais amplas, limites de memória, CPU e tempo). Porque: parsers de formatos complexos são superfície de ataque recorrente, mesmo após a varredura.
10. **DEVE** impor limites de entrada e saída no pipeline: tamanho máximo do original, dimensão máxima, número máximo de páginas ou duração, tempo máximo por tarefa. Porque: arquivos pequenos que expandem muito ao decodificar (bombas de descompressão) esgotam o worker.
11. **DEVE** descartar metadados declarados pelo cliente quando houver versão detectada, e reconfirmar tipo pelo conteúdo antes de escolher o gerador. Porque: o gerador é escolhido pelo tipo, e um tipo falso leva o arquivo ao parser errado.
12. **DEVE** remover ou reescrever metadados sensíveis embutidos (localização, autor, dispositivo) nos derivados servidos publicamente, salvo exigência contrária do produto. Porque: miniaturas e imagens redimensionadas costumam ser expostas a mais pessoas do que o original.
13. **DEVE** expor ao usuário o estado do arquivo por um campo consultável e por notificação de mudança (ver Decisões). A interface **DEVE** distinguir "processando", "rejeitado" e "falhou", cada um com ação própria. Porque: um único spinner indefinido não permite ao usuário agir.
14. **DEVE** registrar por arquivo e por etapa: estado, número da tentativa, início, fim, código de erro e versão da lógica. Porque: é a base de diagnóstico, de métricas de fila e do reprocessamento seletivo.
15. **DEVE** usar, na sobreposição entre fases, o identificador de objeto (não o nome) como chave de todas as referências, incluindo caminhos dos derivados. Porque: nomes fornecidos pelo usuário colidem e vazam informação.
16. **DEVERIA** gerar eager apenas um conjunto pequeno e fixo de derivados cuja ausência degradaria a primeira visualização (ex.: uma miniatura canônica, metadados técnicos) e gerar o restante sob demanda. Porque: o custo de um derivado nunca pedido é puro desperdício, e a medição de variantes pedidas uma única vez mostra o ponto de equilíbrio.
17. **DEVERIA** restringir parâmetros de geração sob demanda a uma lista permitida (larguras, formatos, qualidade), normalizar os parâmetros antes de formar a chave e assinar as URLs de transformação. Porque: parâmetros livres fragmentam o cache e permitem a um atacante forçar geração ilimitada.
18. **DEVERIA** coalescer requisições simultâneas para o mesmo derivado ainda inexistente (bloqueio por chave em andamento ou tarefa única por chave). Porque: sem isso, uma rajada de leitores gera N tarefas idênticas na primeira falha de cache.
19. **DEVERIA** reaproveitar passos intermediários entre derivados (ex.: converter o documento para um formato intermediário uma vez e produzir páginas, miniatura e texto a partir dele) e entre consumidores do mesmo tamanho. Porque: a conversão costuma ser a parte cara.
20. **DEVERIA** dividir mídia longa em partes independentes processadas em paralelo, com cache temporário das partes. Porque: reduz a latência e permite repetir só a parte que falhou.
21. **DEVERIA** separar pools de trabalhadores por classe de custo (inspeção leve, imagem, documento, vídeo) e dar prioridade a arquivos novos sobre reprocessamento em massa. Porque: um reprocessamento do acervo inteiro não pode atrasar o upload do usuário atual.
22. **DEVERIA** reprocessar em segundo plano com limite de vazão e servir o derivado antigo até o novo estar pronto, trocando o ponteiro atomicamente. Porque: troca em massa sem controle causa picos de custo e janelas sem derivado.
23. **DEVERIA** priorizar o reprocessamento dos arquivos acessados recentemente e deixar a cauda longa ser regenerada sob demanda quando for possível. Porque: reprocessar todo o acervo costuma ser caro e desnecessário para arquivos que ninguém abre.
24. **EVITAR** gerar derivados dentro da requisição de upload. Porque: acopla a latência do usuário ao pior caso do gerador e perde o trabalho se a conexão cair.
25. **EVITAR** que o consumidor decida sozinho se um arquivo é seguro lendo o armazenamento diretamente. Porque: toda leitura deve passar por uma camada que verifica o estado; o acesso direto ao armazenamento ignora a quarentena.
26. **EVITAR** apagar o original após gerar derivados "para economizar espaço". Porque: impede reprocessamento quando a lógica mudar ou um bug for descoberto.
27. **EVITAR** deixar o estado do arquivo ser derivado de "existe o objeto no caminho X" (por exemplo, movimentação entre áreas como única fonte de verdade). Porque: movimentação em duas fases pode falhar no meio; o registro de metadados é quem manda, a movimentação é efeito.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O arquivo será exibido, compartilhado ou processado por outros usuários ou sistemas | Quarentena obrigatória até veredito limpo; nenhum derivado antes disso | Se for estritamente privado do remetente e for só armazenamento, ainda assim varrer antes de qualquer pré-visualização ou compartilhamento |
| Varredura é rápida (segundos) e arquivos pequenos | Varredura síncrona dentro do primeiro estágio assíncrono, sem estado visível separado | Se pode levar minutos ou o arquivo é grande, expor `em_varredura` e mostrar progresso |
| O scanner publica evento de resultado | Consumir o evento, atualizar o estado de forma monotônica e idempotente | Se só há consulta, fazer polling com limite e prazo; no esgotamento, `falha_varredura` |
| Mecanismo de quarentena: isolamento físico (área separada, promoção por cópia) vs. estado lógico (tag ou campo) | Isolamento físico quando o armazenamento permitir políticas de acesso por área: reduz risco de um consumidor esquecer de checar | Estado lógico quando a cópia for cara (arquivos muito grandes); então **toda** leitura passa por camada que impõe a checagem |
| Derivado necessário na primeira tela de listagem (miniatura canônica, ícone) | Gerar eager logo após o veredito limpo | Derivado raro ou grande (pré-visualização completa, transcodificação em várias qualidades): sob demanda ou em prioridade baixa |
| Tamanhos de derivado conhecidos e poucos, acervo majoritariamente consumido | Eager, com tamanhos fixos | Acervo grande, cauda longa de arquivos nunca abertos: híbrido (um tamanho eager, o resto lazy com lista permitida) |
| Mídia de vídeo | Pipeline em grafo: inspeção, partição, codificação por parte em paralelo, junção, miniaturas; publicar o formato mais barato primeiro se a experiência exigir | Mídia curta ou pouco acessada: codificar sob demanda ou em poucas variantes |
| Derivado sob demanda ainda não existe quando o cliente pede | Responder "em preparação" (estado do derivado) com substituto leve, e notificar quando pronto | Se o substituto não existe, mostrar ícone genérico por tipo; não bloquear a requisição por tempo ilimitado |
| Etapa obrigatória falha de forma recuperável (timeout, recurso indisponível) | Repetir com espera crescente até o limite, depois `falha` com código e ação de "tentar de novo" | Falha irrecuperável (formato corrompido): ir direto a `falha`, sem repetição, com mensagem ao usuário |
| Etapa opcional falha (texto, pré-visualização) | Manter o arquivo `disponível`, marcar o derivado como `falhou` e permitir nova tentativa | Se o produto depende do derivado para funcionar (ex.: busca por conteúdo), sinalizar degradação visível |
| Lógica de derivação mudou e a mudança é compatível (otimização) | Gerar a versão nova só para novos arquivos; antigos migram sob demanda | Mudança corrige defeito de conteúdo ou muda o formato servido: reprocessar em lote por prioridade, mantendo o antigo até a troca |
| Reprocessamento em massa necessário | Varrer o registro de derivados por `versao < atual`, enfileirar em lotes com limite de vazão, marcar o lote por cursor | Acervo pequeno: reprocessar tudo de uma vez fora do horário de pico |
| Usuário envia um arquivo e precisa saber o resultado | Campo de estado na API de metadados + notificação de mudança (evento para o cliente, ou polling com intervalo crescente) | Se não houver canal de tempo real, polling é suficiente; evitar polling agressivo |
| Arquivo rejeitado | Mostrar motivo genérico ao usuário, reter metadados e o original em área isolada por prazo de auditoria, depois purgar | Motivo detalhado do scanner só para operação, não para o usuário final |

> Nota (posição minoritária): parte das referências de projeto de plataformas de vídeo trata a transcodificação sempre eager (todas as variantes na entrada). A posição dominante em cenários com cauda longa de acesso é gerar eager só o que a primeira exibição exige e deixar variantes pouco pedidas para sob demanda; uma fonte de projeto de entrevista recomenda explicitamente codificar sob demanda vídeos curtos ou pouco populares.

> Nota (posição minoritária): documentação de provedores de nuvem descreve dois estilos de quarentena: promoção entre áreas separadas (não varrida, limpa, em quarentena) e um único espaço com tag de estado do veredito. Ambos são válidos; o segundo exige que todo consumidor e toda política de acesso respeitem a tag.

## Checklist

**Ao planejar**

- [ ] Estados do arquivo e transições permitidas desenhados, com estados terminais identificados.
- [ ] Definido o que é etapa obrigatória e o que é opcional por tipo de arquivo.
- [ ] Definido onde fica a quarentena e quem pode ler o quê em cada estado.
- [ ] Veredito da varredura mapeado: limpo, infectado, não suportado, falha, arquivo grande demais, acesso negado (nenhum deles equivale a limpo exceto "limpo").
- [ ] Política de geração por derivado: eager, lazy ou híbrida, com justificativa de custo e latência.
- [ ] Lista permitida de parâmetros de derivação e formato da chave de cache.
- [ ] Chave de idempotência por etapa e por derivado, incluindo a versão da lógica.
- [ ] Limites de tamanho, dimensão, páginas, duração e tempo por tarefa.
- [ ] Modelo de isolamento dos geradores (sem rede, credenciais mínimas, limite de recursos).
- [ ] Como o usuário vê "processando", "rejeitado" e "falhou", e que ação cada um oferece.
- [ ] Plano de reprocessamento: como achar derivados obsoletos, ritmo de lote, prioridade, troca atômica.
- [ ] Política de retenção de arquivos rejeitados e dos derivados descartados.
- [ ] Métricas: idade do arquivo mais antigo por estado, taxa de falha por etapa, tempo até `disponível`.

**Ao revisar**

- [ ] Nenhum caminho de leitura entrega bytes de arquivo em `recebido`, `em_varredura`, `rejeitado` ou `falha_varredura`.
- [ ] Reprocessar o mesmo evento duas vezes não duplica nem corrompe nada.
- [ ] Evento atrasado de veredito não reverte um arquivo rejeitado.
- [ ] Atualizações de estado são condicionais ("de X para Y") e atômicas com o registro.
- [ ] Arquivos presos em estado intermediário por mais que um limite geram alerta e têm rotina de recuperação.
- [ ] Original nunca é sobrescrito; derivados trazem a versão da lógica.
- [ ] Falha de derivado opcional não derruba a disponibilidade do arquivo.
- [ ] Parâmetros de geração sob demanda são validados contra lista permitida.
- [ ] Rajada de requisições para um derivado inexistente gera uma única tarefa.
- [ ] Reprocessamento em massa tem limite de vazão e não compete com uploads novos.
- [ ] A interface mostra estados distintos e a API expõe o estado de forma consultável.
- [ ] Metadados sensíveis são removidos dos derivados expostos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Arquivo fica legível por URL logo após o upload, enquanto a varredura ainda roda | Quarentena com leitura negada em estados anteriores a `disponível`; leitura passa por camada que checa o estado |
| Scanner retorna erro e o arquivo vira `disponível` mesmo assim | Falhar fechado: `falha_varredura` com nova tentativa limitada e intervenção manual |
| Status do arquivo é um booleano `processado` | Máquina de estados com `rejeitado`, `falha`, `em_varredura`, `em_processamento`, `disponível` |
| Um único campo de estado mistura arquivo e derivados | Estado do arquivo separado do estado de cada derivado |
| Arquivos em "processando" há dias, sem alerta | Prazo máximo por estado, varredura periódica de itens parados e reenfileiramento |
| Derivado duplicado depois de reentrega de evento | Chave de idempotência determinística e gravação condicional |
| Evento duplicado de veredito reabre arquivo rejeitado | Transição monotônica: `rejeitado` só sai por ação administrativa explícita |
| Miniatura gerada dentro da requisição de upload | Processar fora da requisição e responder com estado; usar substituto até ficar pronto |
| Toda variante possível gerada eager "por precaução" | Medir quais variantes são pedidas; manter eager só as canônicas |
| URL de miniatura aceita largura e formato livres | Lista permitida, normalização e assinatura da URL |
| Mil leitores simultâneos disparam mil gerações do mesmo derivado | Coalescer por chave: uma tarefa, os demais esperam ou recebem "em preparação" |
| Mudança na lógica gera derivados novos sob o mesmo caminho dos antigos | Versionar o derivado; trocar o ponteiro atomicamente; manter o antigo até a troca |
| Reprocessamento em massa derruba a fila de uploads novos | Filas separadas, prioridade para novos, limite de vazão no lote |
| Original apagado após gerar derivados | Manter o original; só apagar por política de ciclo de vida (ver [05-entrega-e-ciclo-de-vida-de-arquivos](./05-entrega-e-ciclo-de-vida-de-arquivos.md)) |
| Gerador roda no mesmo processo e com as mesmas credenciais da API | Executor isolado, sem rede, com credencial mínima e limites de recurso |
| Interface mostra spinner infinito para arquivo rejeitado | Estados distintos na interface com ação própria (substituir arquivo, tentar de novo, contatar suporte) |
| Estado inferido de onde o objeto está armazenado | Registro de metadados como fonte de verdade; movimentação é consequência |

## Exemplo agnóstico

Esquema neutro (registro de arquivo, registro de derivado) e fluxo em pseudocódigo.

```sql
-- arquivo
CREATE TABLE arquivo (
  id              UUID PRIMARY KEY,
  dono_id         UUID NOT NULL,
  estado          TEXT NOT NULL,        -- recebido | em_varredura | em_processamento | disponivel | rejeitado | falha | falha_varredura
  chave_original  TEXT NOT NULL,        -- caminho imutável na área de quarentena
  tipo_detectado  TEXT,
  tamanho_bytes   BIGINT NOT NULL,
  tentativas_varredura INT NOT NULL DEFAULT 0,
  motivo_estado   TEXT,                 -- código interno, não exibir ao usuário final
  atualizado_em   TIMESTAMP NOT NULL
);

-- derivado: um registro por (arquivo, tipo, parametros, versao)
CREATE TABLE derivado (
  arquivo_id      UUID NOT NULL,
  tipo            TEXT NOT NULL,        -- miniatura | previa_pagina | texto | video_720 ...
  parametros_hash TEXT NOT NULL,        -- hash dos parâmetros normalizados
  versao_logica   INT  NOT NULL,        -- versão da lógica que produziu
  estado          TEXT NOT NULL,        -- pendente | pronto | falhou
  chave_saida     TEXT,
  tentativas      INT  NOT NULL DEFAULT 0,
  erro_codigo     TEXT,
  PRIMARY KEY (arquivo_id, tipo, parametros_hash, versao_logica)
);
```

```text
ao_receber_evento_objeto_criado(arquivo_id):
    # transição condicional: só avança se ainda estiver em "recebido"
    # nos blocos abaixo, "enfileirar" grava na caixa de saída da mesma transação
    transação:
        se atualizar arquivo set estado='em_varredura' onde id=arquivo_id e estado='recebido' afeta 0 linhas:
            retornar                              # evento duplicado
        enfileirar varrer(arquivo_id)

ao_receber_veredito(arquivo_id, resultado):
    # idempotente e monotônico: cada ramo só age se a atualização condicional afetar a linha
    transação, escolha resultado:
      "limpo":
          atualizar arquivo set estado='em_processamento' onde id=arquivo_id e estado='em_varredura'
          se afetou 0 linhas: retornar            # repetido, ou atrasado depois de "infectado"
          enfileirar extrair_metadados(arquivo_id)
      "infectado":
          atualizar arquivo set estado='rejeitado', motivo_estado='ameaca' onde id=arquivo_id e estado != 'rejeitado'
          enfileirar bloquear_leituras(arquivo_id)   # vale também para 'disponivel': nova varredura; remove derivados
      "nao_suportado" | "erro" | "grande_demais" | "acesso_negado":
          # nunca tratar como limpo
          atualizar arquivo set tentativas_varredura += 1 onde id=arquivo_id e estado='em_varredura'
          se afetou 0 linhas: retornar
          se tentativas_varredura < LIMITE: enfileirar varrer(arquivo_id) com espera crescente
          senão: atualizar arquivo set estado='falha_varredura' onde id=arquivo_id e estado='em_varredura'

extrair_metadados(arquivo_id):
    se arquivo.estado nao em ('em_processamento','disponivel'): retornar
    tipo = detectar_tipo_pelo_conteudo(abrir_original(arquivo_id))
    validar_limites(tipo, tamanho, dimensoes, paginas, duracao)   # falha irrecuperável => estado 'falha'
    gravar_metadados(arquivo_id, tipo, ...)
    para cada d em derivados_eager(tipo):                         # lista curta e fixa
        enfileirar gerar_derivado(arquivo_id, d.tipo, d.parametros, VERSAO_LOGICA_ATUAL)
    marcar metadados prontos; promover_se_pronto(arquivo_id)

promover_se_pronto(arquivo_id):                                   # chamada ao fim de cada etapa obrigatória
    transação, com trava da linha do arquivo:                     # duas etapas que terminam juntas não se perdem
        se todas_as_etapas_obrigatorias_prontas(arquivo_id):      # metadados e derivados obrigatórios
            atualizar arquivo set estado='disponivel' onde id=arquivo_id e estado='em_processamento'

gerar_derivado(arquivo_id, tipo, parametros, versao):
    se arquivo.estado nao em ('em_processamento','disponivel'): retornar   # nunca abrir bytes rejeitados
    chave = (arquivo_id, tipo, hash(normalizar(parametros)), versao)
    # grava o registro só se não existir; se já "pronto", encerra
    se inserir_se_ausente(derivado, chave, estado='pendente') for falso e derivado.estado=='pronto':
        retornar
    saida = executar_isolado(gerador(tipo), original(arquivo_id), parametros, limites)
    gravar_saida_em_caminho_imutavel(saida, chave)                # caminho inclui a versão
    atualizar derivado set estado='pronto', chave_saida=... onde chave
    se tipo é obrigatório: promover_se_pronto(arquivo_id)
    # se falhar: tentativas++, erro_codigo, estado='falhou' depois do limite; arquivo continua disponível se opcional

pedir_derivado_sob_demanda(arquivo_id, tipo, parametros):
    validar_contra_lista_permitida(tipo, parametros)              # senão 400
    chave = (arquivo_id, tipo, hash(normalizar(parametros)), VERSAO_LOGICA_ATUAL)
    se existe_pronto(chave): retornar URL
    se arquivo.estado != 'disponivel': retornar 409 com estado atual
    garantir_uma_tarefa_por_chave(chave)                          # coalescência
    retornar 202 "em_preparacao" + substituto

reprocessar_lote(versao_alvo, cursor, limite_vazao):
    para cada arquivo com estado='disponivel' e sem derivado pronto na versao_alvo, a partir do cursor, em ordem de acessos recentes:
        enfileirar gerar_derivado(... versao_alvo) com prioridade baixa
    # ponteiro "versão corrente" por derivado só troca quando a versão nova está pronta
```

Interface: `em_varredura` ou `em_processamento` mostram "Verificando arquivo" com o arquivo visível apenas para o dono e sem ações de abrir ou compartilhar; `rejeitado` mostra "Arquivo não aceito" com ação de enviar outro; `falha` e `falha_varredura` mostram "Não foi possível processar" com ação "Tentar novamente"; `disponivel` com derivado `pendente` mostra ícone por tipo até a miniatura ficar pronta.

## Referências

**Livros**

- Alex Xu, *System Design Interview – An Insider's Guide, Volume 1*, capítulo "Design YouTube" (página do curso do autor com o texto do capítulo) — https://bytebytego.com/courses/system-design-interview/design-youtube — embasa: separação entre upload e processamento assíncrono, pipeline de transcodificação como grafo de tarefas (pré-processador, escalonador, gerenciador de recursos, trabalhadores, armazenamento temporário, tratador de conclusão), classificação de erros recuperáveis e irrecuperáveis, codificação sob demanda para conteúdo pouco popular.

**Artigos/papers**

- "Thumbnail Service Low-Level Design: On-Demand Generation, URL-Based Params, and Cache Hierarchy" — https://www.techinterview.org/post/3233469498/lld-thumbnail-service/ — embasa: geração híbrida, lista permitida de dimensões, chave de cache normalizada e assinada, saída imutável por origem e parâmetros, limites de concorrência; a coalescência de requisições não é coberta e foi acrescentada por inferência de projeto.

**Blogs**

- Dropbox Tech Blog, "How our universal content processing platform Riviera evolved for AI and beyond" — https://dropbox.tech/infrastructure/how-our-universal-content-processing-platform-riviera-evolved-for-ai-and-beyond — embasa: transformações compostas em passos reutilizáveis (documento → PDF → imagens), trabalhadores por tipo de transformação, camada central que deduplica trabalho e armazena em cache resultados compartilhados.
- Dropbox Tech Blog, "Improving Document Preview Performance" — https://dropbox.tech/infrastructure/improving-document-preview-performance — embasa: conversão de documentos para formato intermediário, renderização no servidor em ambiente isolado, página inicial como substituto enquanto o restante carrega, sobre-renderização de páginas além das visíveis.
- Dropbox Tech Blog, "Request queuing" (miniaturas) — https://dropbox.tech/infrastructure/retrieving-thumbnails — embasa: miniaturas pré-geradas em várias resoluções no upload e agrupamento de requisições de miniatura pelo cliente.
- BlazingCDN, "Thumbnail generation pipelines: on-demand vs pre-generated" — https://blog.blazingcdn.com/en-us/thumbnail-generation-pipelines-on-demand-vs-pre-generated — embasa: tradeoffs eager, lazy e híbrido, normalização de chaves, caminhos versionados e imutáveis, medição de variantes pedidas uma única vez.

**Sites/guias de referência**

- OWASP, *File Upload Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html — embasa: armazenar fora do alcance direto, renomear com identificador gerado, validar conteúdo além do tipo declarado, redecodificar imagens e remover metadados, varredura e desarme de conteúdo; observação: o guia não descreve quarentena explícita, apenas revisão antes da liberação.
- Google Cloud, *Automate malware scanning for files uploaded to Cloud Storage* — https://docs.cloud.google.com/architecture/automate-malware-scanning-for-documents-uploaded-to-cloud-storage — embasa: arquitetura com três áreas (não varrida, limpa, em quarentena), varredura disparada por evento de criação de objeto, promoção por movimentação conforme veredito; o documento não trata de retentativas nem de metadados de estado.
- AWS, *How does Malware Protection for S3 work?* — https://docs.aws.amazon.com/guardduty/latest/ug/how-malware-protection-for-s3-gdu-works.html — embasa: resultado de varredura por evento e por tag de estado, valores de resultado incluindo não suportado, acesso negado e falha, entrega pelo menos uma vez com resultados duplicados, controle de acesso baseado em tag.
