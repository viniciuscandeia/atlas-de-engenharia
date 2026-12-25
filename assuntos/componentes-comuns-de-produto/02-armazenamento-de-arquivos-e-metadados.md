---
assunto: componentes-comuns-de-produto
topico: armazenamento-de-arquivos-e-metadados
resumo: "Como modelar arquivos enviados por usuários: binário em armazenamento de objetos, metadados no banco, chaves de objeto, endereçamento por conteúdo, checksum, consistência entre os dois lados, versões e órfãos."
quando_ler: "ao projetar qualquer funcionalidade que receba, guarde ou sirva arquivos de usuários (anexos, avatares, documentos, mídia) ou ao decidir onde ficam os bytes e o registro do arquivo"
relacionados: [componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/03-upload-direto-e-retomavel, componentes-comuns-de-produto/04-processamento-pos-upload, componentes-comuns-de-produto/05-entrega-e-ciclo-de-vida-de-arquivos, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha]
---
# Armazenamento de arquivos: modelo de objeto e metadados

## Conceitos

**Dois mundos, duas responsabilidades.** Um arquivo de usuário é formado por (a) o **conteúdo**, uma sequência opaca de bytes, e (b) os **metadados**, tudo que o produto precisa saber sobre ele: dono, nome original, tipo, tamanho, checksum, estado, vínculo com entidades de negócio, versão. O conteúdo vive em **armazenamento de objetos** (chave → bytes, sem hierarquia real, sem atualização parcial, com escrita atômica por chave). Os metadados vivem no **banco** (consultas, filtros, junções, transações, integridade referencial). O armazenamento de objetos não consulta por atributo; o banco não é eficiente para guardar bytes grandes. Cada um faz o que sabe.

**Registro de arquivo × objeto.** O *registro de arquivo* é a entidade de negócio (linha no banco). O *objeto* é o blob no armazenamento, identificado por uma *chave*. A chave é um ponteiro opaco guardado no registro. O banco é a **fonte da verdade** sobre o que existe e a quem pertence; o armazenamento é um depósito de bytes referenciado.

**Por que não guardar binários grandes no banco.** O estudo clássico de Sears, van Ingen e Gray mediu que objetos abaixo de ~256 KB tendem a ser mais eficientes no banco, acima de ~1 MB no sistema de arquivos, e entre os dois depende da razão leitura/escrita e da taxa de substituição; a fragmentação cresce com a "idade de armazenamento" (número de sobrescritas). Além do desempenho: binários inflam backups e réplicas do banco, ocupam o cache de páginas com dados que não são consultados, alongam transações e restauração, e escalam o recurso mais caro (o banco) por um dado que não precisa dele. Fluxos de bytes passando pela conexão do banco competem com consultas transacionais.

**Metadados são o gargalo em escala.** O trabalho sobre armazenamento de fotos em larga escala mostra que, com muitos arquivos pequenos, o custo dominante não é ler o conteúdo, e sim as operações de disco para localizar o arquivo (metadados do sistema de arquivos). A lição de modelagem: o caminho de leitura deve exigir o mínimo de consultas de metadados, e metadados de posição devem ser pequenos e cacheáveis.

**Endereçamento por conteúdo.** A chave é derivada do hash criptográfico do conteúdo. Consequências: o objeto é **imutável** (mudar o conteúdo muda a chave), idênticos coincidem (**deduplicação**), e a integridade é verificável por recálculo. A mutabilidade de "arquivo" passa para uma camada de metadados que aponta para blocos/objetos imutáveis. Sistemas de sincronização de arquivos em larga escala usam esse desenho: blocos imutáveis endereçados por hash, com um índice hash → localização, e a semântica de arquivo mutável em outro sistema.

**Sem transação comum.** Banco e armazenamento de objetos são sistemas independentes. Não existe commit atômico entre eles. Toda a disciplina deste tópico decorre disso: qualquer sequência "escrever no banco e escrever no armazenamento" pode falhar no meio e deixar (i) **objeto órfão** (bytes sem registro) ou (ii) **referência pendente** (registro apontando para objeto inexistente). Modelo mental: o banco é o plano de controle, o armazenamento é o plano de dados, e a consistência entre eles é obtida por **estados explícitos no registro + reconciliação**, nunca por esperança de que ambas as escritas funcionem.

**Consistência do armazenamento em si.** Os principais armazenamentos de objetos oferecem leitura após escrita forte por chave (PUT/DELETE de uma chave é atômico e visível em seguida, inclusive listagem), mas **não** oferecem atomicidade entre chaves nem travamento para escritores concorrentes na mesma chave (vale o último). Isso torna chaves **únicas e nunca reutilizadas** uma técnica de segurança: sem sobrescrita, não há corrida.

## Regras

1. **DEVE** separar conteúdo (armazenamento de objetos) de metadados (banco relacional ou equivalente) para arquivos de usuário acima de algumas centenas de KB ou de tamanho ilimitado. Porque: banco com blobs grandes degrada cache, backup, replicação e custo.
2. **DEVE** tratar o registro no banco como fonte da verdade da existência e da propriedade do arquivo; o objeto só "existe" para o produto se houver registro apontando para ele. Porque: evita decidir existência por listagem do armazenamento, que é lenta e cara.
3. **DEVE** gerar a chave de objeto no servidor, com identificador único e imprevisível (ex.: identificador universal aleatório ou ordenável sem informação de negócio). Porque: chave controlada pelo cliente permite colisão, sobrescrita de arquivo alheio e travessia de caminho.
4. **DEVE** tornar objetos **imutáveis por chave**: nova versão ou novo conteúdo = nova chave. Porque: sobrescrita sem coordenação é "último vence", e caches e réplicas ficam inconsistentes.
5. **DEVE** guardar o nome original apenas como metadado, nunca como parte da chave nem como caminho de sistema de arquivos. Porque: nomes de usuário contêm caracteres problemáticos, segmentos `.`/`..`, Unicode ambíguo e colidem entre usuários.
6. **DEVE** restringir a chave a um alfabeto seguro e curto (letras, dígitos, hífen, sublinhado, ponto, barra como separador) e respeitar o limite de tamanho do armazenamento (ordem de 1 KB em bytes). Porque: caracteres especiais exigem escape inconsistente entre bibliotecas e protocolos.
7. **DEVE** modelar o ciclo de vida do registro com estados explícitos antes de o objeto existir (por exemplo: `pendente` → `disponivel` → `excluido`, mais `falhou`). Porque: é o que permite distinguir upload em andamento de órfão e reconciliar após falhas.
8. **DEVE** gravar o registro `pendente` (com a chave já definida) **antes** de gravar o objeto, e promovê-lo a `disponivel` somente após confirmar a existência, o tamanho e o checksum do objeto. Porque: nesta ordem a pior falha deixa um registro pendente limpável, e nunca um registro "disponível" sem bytes.
9. **DEVE** registrar tamanho, tipo declarado e checksum do conteúdo no registro, e verificar checksum no upload (cliente calcula, servidor de armazenamento valida, o sistema compara). Porque: detecta corrupção em trânsito e dá base para auditoria periódica em repouso.
10. **DEVE** usar um algoritmo de checksum adequado ao fim: hash criptográfico (família SHA-2) quando for endereçar por conteúdo, deduplicar ou provar integridade contra adulteração; soma de verificação rápida (CRC) quando o fim é só detectar corrupção acidental. Porque: CRC não resiste a colisão intencional e não serve de identidade.
11. **EVITAR** tratar o identificador de entidade (ETag, etc.) devolvido pelo armazenamento como hash do conteúdo. Porque: em envio em partes e com certos modos de criptografia ele não é o hash do conteúdo.
12. **DEVE** vincular o arquivo a entidades de negócio por tabela de associação própria (ou chave estrangeira do lado da entidade), com papel do vínculo, e não por convenção de caminho. Porque: o mesmo arquivo pode ser referenciado várias vezes, e o vínculo precisa de integridade referencial e de consulta reversa ("onde este arquivo é usado?").
13. **DEVE** definir o **dono** (usuário ou organização) como campo obrigatório do registro e derivar autorização a partir do registro, nunca da chave. Porque: a chave é só um ponteiro; tratá-la como credencial vaza ou nega acesso indevidamente.
14. **DEVE** incluir o identificador do inquilino no registro e, quando o isolamento exigir, como prefixo da chave (isolamento detalhado em [multi-tenancy](../multi-tenancy/)). Porque: permite política, cota, listagem e remoção por inquilino sem varrer tudo.
15. **DEVE** executar reconciliação periódica entre banco e armazenamento (ver Decisões e Exemplo). Porque: falhas parciais são inevitáveis; sem varredura, o custo e o risco crescem sem sinal.
16. **DEVE** aplicar **idade mínima** antes de apagar qualquer objeto sem referência. Porque: um objeto recém-gravado pode ter registro ainda não confirmado; apagar cedo destrói upload legítimo.
17. **DEVERIA** distribuir chaves em espaços de prefixo variados (ex.: caractere inicial derivado de hash ou de identificador aleatório) quando o volume de requisições por prefixo for alto. Porque: armazenamentos particionam por prefixo; tráfego concentrado em um prefixo gera limitação (erros de lentidão) até o particionamento escalar.
18. **DEVERIA** colocar na chave apenas o que é estável e útil operacionalmente: inquilino, tipo de recurso, identificador aleatório e, opcionalmente, uma extensão. Porque: dados mutáveis (nome, dono, pasta) em chave exigem copiar e apagar objeto a cada renomeação ou movimentação.
19. **DEVERIA** modelar "pastas" e renomeação como metadados (árvore no banco), nunca como mudança de chave. Porque: armazenamento de objetos é plano; "mover" é copiar e apagar, e não é atômico.
20. **DEVERIA** gravar o resultado de cada transição de estado de forma idempotente (mesma chave e mesmo checksum = mesmo resultado). Porque: retentativas de rede e de tarefas em segundo plano são regra.
21. **DEVERIA** deduplicar por conteúdo apenas onde há ganho real (ver Decisões) e com contagem de referências. Porque: dedup sem contagem apaga conteúdo ainda usado, ou nunca apaga nada.
22. **DEVERIA** manter versões como registros imutáveis ligados a um "arquivo lógico" que aponta para a versão corrente. Porque: preserva histórico e permite restauração sem reescrever objetos.
23. **EVITAR** guardar o caminho completo de leitura (URL pública) no registro. Porque: muda com domínio, CDN e política de acesso; guarde a chave e derive o endereço.
24. **EVITAR** listar o armazenamento de objetos no caminho de requisição do usuário. Porque: listagem é lenta, paginada e cobrada; use o banco.
25. **EVITAR** reutilizar chaves (apagar e regravar a mesma chave com outro conteúdo). Porque: caches e réplicas podem servir o conteúdo antigo.
26. **EVITAR** apagar o objeto antes de confirmar a remoção do registro, e apagar o objeto de forma síncrona no mesmo fluxo da transação do banco. Porque: se o apagamento do objeto falhar após o commit, vira órfão; use fila de remoção ou reconciliação.
27. **EVITAR** colocar dados pessoais ou de negócio na chave (CPF, e-mail, nome do cliente, número de pedido sequencial). Porque: chaves aparecem em logs, URLs e métricas, e sequenciais permitem enumeração.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Arquivo pequeno (algumas dezenas de KB), em quantidade limitada, sempre lido junto com a linha e com ciclo transacional (ex.: miniatura, ícone) | Aceitável guardar no banco (coluna binária em tabela separada da linha principal) | Armazenamento de objetos |
| Arquivo entre ~256 KB e ~1 MB | Decida por razão leitura/escrita e taxa de substituição; na dúvida, armazenamento de objetos | Acima de ~1 MB: sempre armazenamento de objetos |
| Banco é a única infraestrutura do produto e o volume é pequeno e estável | Binário no banco com limite de tamanho, cota e plano de migração | Armazenamento de objetos desde o início |
| Arquivos grandes, volume crescente, envio direto do cliente | Armazenamento de objetos com registro `pendente` e confirmação | N/A |
| Mesmo conteúdo enviado repetidamente por muitos usuários (ex.: bibliotecas de mídia, instaladores, anexos de e-mail reenviados) e política de privacidade permite compartilhar | Endereçamento por conteúdo com dedup e contagem de referências | Chave aleatória por envio (padrão) |
| Conteúdo é privado por usuário e a dedup entre usuários revelaria a existência de um arquivo (canal lateral por tempo de upload) | Dedup somente dentro do mesmo dono/inquilino, ou nenhuma dedup | Dedup global |
| Arquivos grandes editados incrementalmente (documentos, sincronização) | Quebrar em blocos imutáveis endereçados por hash, com lista ordenada de blocos no registro da versão | Objeto inteiro por versão |
| Usuário pode substituir um arquivo e o histórico importa | Nova versão = novo registro de versão + nova chave; o "arquivo lógico" aponta para a corrente | Substituir só se histórico for irrelevante: ainda assim, nova chave, trocar ponteiro, apagar a antiga depois |
| Armazenamento oferece versionamento nativo | Pode ser rede de segurança contra exclusão acidental; o modelo de versões do produto continua nos metadados | Versões só nos metadados |
| Requisições por segundo por prefixo se aproximam do limite do armazenamento | Espalhar por prefixos (caractere de hash no início) | Manter prefixo por inquilino/tipo se o volume é baixo |
| Precisa de relatório "onde este arquivo é usado" ou limpeza ao excluir entidade | Tabela de vínculo com papel, chave estrangeira e índice reverso | Coluna de chave direto na entidade, só se for 1:1 e exclusivo |
| Registro `pendente` mais antigo que o limite sem objeto | Marcar `falhou` e remover | Se o objeto existe e o checksum bate, concluir a promoção |
| Objeto sem registro, mais velho que a idade mínima | Apagar (ou mover para quarentena antes) após execução de teste sem apagar | Se mais novo: ignorar; pode ser upload em curso |
| Registro `disponivel` com objeto ausente | Alertar, marcar `corrompido`/`indisponivel`, restaurar de backup ou da réplica | Nunca apagar o registro silenciosamente |
| Precisa remover um arquivo | Transição `excluido` no banco na transação + fila de remoção de objeto com atraso | Remoção direta só quando o risco de órfão for aceitável |

> Nota (posição minoritária): parte da literatura e de produtos de menor porte defende guardar tudo no banco até algumas dezenas de MB para ganhar atomicidade, backup único e simplicidade operacional. Isso é válido em escala pequena, com limites rígidos; a posição dominante, adotada aqui, é separar, porque o custo operacional do banco com blobs cresce de forma não linear.

> Nota (posição minoritária): alguns autores recomendam chaves legíveis, com nome e hierarquia (`cliente/pedido/arquivo.pdf`), para depuração e migração. Adota-se a chave opaca; a legibilidade vem do registro no banco. Um compromisso aceito é um prefixo de inquilino e tipo seguido de identificador aleatório.

> Nota (posição minoritária): sistemas legados dependiam de prefixos aleatórios para escalar. Armazenamentos modernos particionam automaticamente, e a recomendação é só espalhar o tráfego quando houver carga alta e concentrada em poucos prefixos.

## Checklist

**Ao planejar**

- [ ] Defini o tamanho máximo de arquivo e a política: abaixo de que tamanho (se houver) pode ficar no banco.
- [ ] Defini a tabela de arquivos: id, dono, inquilino, chave de objeto, nome original, tipo declarado, tamanho, algoritmo e valor de checksum, estado, versão, datas.
- [ ] Defini os estados do registro e as transições permitidas, quem faz cada uma e se cada transição é idempotente.
- [ ] Defini o esquema de chave: alfabeto seguro, prefixo (inquilino, tipo), identificador aleatório, sem dados pessoais, sem nome do usuário.
- [ ] Defini o vínculo com entidades de negócio (tabela de associação, papel, cardinalidade) e a consulta reversa.
- [ ] Defini a ordem de escrita (registro `pendente` → objeto → promoção) e o que acontece em cada falha intermediária.
- [ ] Defini a política de dedup (nenhuma, por inquilino ou global) e de contagem de referências, se houver.
- [ ] Defini o modelo de versões (novo registro de versão, ponteiro corrente, limite de versões).
- [ ] Defini a reconciliação: frequência, idade mínima, modo de teste sem apagar, quarentena, métricas e alerta.
- [ ] Defini o algoritmo de checksum e onde ele é verificado (cliente, armazenamento, servidor).
- [ ] Defini a distribuição de prefixos esperada e o volume por prefixo.

**Ao revisar**

- [ ] Nenhuma coluna binária grande na tabela principal de entidades.
- [ ] A chave é gerada no servidor e não contém nome de arquivo, dado pessoal nem sequência previsível.
- [ ] Nenhum fluxo grava o registro como disponível antes de confirmar o objeto.
- [ ] Nenhum fluxo apaga objeto de forma síncrona dentro do mesmo caminho que apaga o registro, sem fila ou reconciliação.
- [ ] Existe um job de reconciliação com idade mínima e teste sem apagar, e ele está monitorado.
- [ ] O checksum é gravado e comparado; o ETag não é usado como hash do conteúdo.
- [ ] Autorização é feita pelo registro (dono/inquilino), não pelo conhecimento da chave.
- [ ] Renomear e mover arquivo altera só metadados.
- [ ] Reenvio e retentativa não geram duplicatas nem sobrescrevem chave existente.
- [ ] Há teste de falha: queda entre gravar o objeto e promover o registro; queda entre excluir registro e objeto.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Coluna binária de megabytes em tabela consultada em listagens; backups do banco crescem ao ritmo dos uploads | Mover conteúdo para armazenamento de objetos; manter só a chave |
| Chave = `nomeDoUsuario/nomeOriginal.pdf` ou caminho enviado pelo cliente; erros com acentos, espaços e colisões | Chave opaca gerada no servidor; nome original só em metadado |
| Registro criado como "disponível" antes do upload terminar; usuários veem arquivos que dão erro ao baixar | Estado `pendente` e promoção após verificação do objeto |
| Exclusão de entidade apaga registros mas o armazenamento só cresce | Fila de remoção de objetos + reconciliação com idade mínima |
| Apagar o objeto e depois o registro (ou o inverso) sem estratégia, com falhas ignoradas | Registro primeiro (estado `excluido`), objeto depois, com retentativa e reconciliação |
| Job de limpeza apaga objetos "sem registro" imediatamente e derruba uploads em curso | Idade mínima maior que o tempo máximo de upload, mais o prazo de expiração do `pendente` |
| Renomear pasta com milhares de arquivos copia e apaga objetos | Hierarquia como metadados |
| Sobrescrever o mesmo objeto na substituição; CDN serve versão antiga, duas escritas concorrentes dão resultado imprevisível | Nova chave por versão; trocar ponteiro no registro |
| Usar o ETag como checksum de integridade e comparar com MD5 local; falhas inexplicáveis em arquivos enviados em partes | Calcular e guardar checksum próprio (ou usar o checksum nativo declarado) |
| Dedup global sem contagem de referências; um usuário apaga e o arquivo de outro some | Contagem de referências ou coleta de lixo por alcançabilidade |
| Dedup global em dado privado; o tempo de resposta do upload revela que o arquivo já existe | Dedup por inquilino ou sem dedup |
| Todos os arquivos sob um único prefixo com tráfego alto; picos de erros de lentidão | Distribuir por prefixos |
| Listar o armazenamento para saber "se o arquivo existe" ou "quantos arquivos o usuário tem" | Consultar o banco |
| URL pública gravada no registro; migração de domínio quebra links | Gravar chave e derivar URL |
| Autorização baseada em "quem sabe a chave pode ler" | Autorizar por registro; entrega por URL assinada de curta duração (ver [entrega](./05-entrega-e-ciclo-de-vida-de-arquivos.md)) |

## Exemplo agnóstico

Esquema neutro:

```sql
-- arquivo lógico (o que o usuário enxerga)
CREATE TABLE arquivo (
  id               UUID PRIMARY KEY,
  inquilino_id     UUID NOT NULL,
  dono_id          UUID NOT NULL,
  nome_original    TEXT NOT NULL,        -- só exibição
  versao_corrente  UUID,                 -- FK para arquivo_versao
  criado_em        TIMESTAMP NOT NULL,
  excluido_em      TIMESTAMP
);

-- cada versão referencia um objeto imutável
CREATE TABLE arquivo_versao (
  id               UUID PRIMARY KEY,
  arquivo_id       UUID NOT NULL REFERENCES arquivo(id),
  chave_objeto     TEXT NOT NULL UNIQUE, -- ex.: 'i/<inquilino>/<hash_curto>/<uuid>'
  tamanho_bytes    BIGINT,
  tipo_declarado   TEXT,
  checksum_algo    TEXT,
  checksum_valor   TEXT,
  estado           TEXT NOT NULL,        -- pendente | disponivel | falhou | excluido | corrompido
  expira_pendente  TIMESTAMP,            -- só para estado 'pendente'
  criado_em        TIMESTAMP NOT NULL
);

-- vínculo com negócio
CREATE TABLE arquivo_vinculo (
  arquivo_id   UUID NOT NULL REFERENCES arquivo(id),
  entidade_tipo TEXT NOT NULL,
  entidade_id  UUID NOT NULL,
  papel        TEXT NOT NULL,            -- 'anexo', 'avatar', 'comprovante'
  PRIMARY KEY (arquivo_id, entidade_tipo, entidade_id, papel)
);
CREATE INDEX ON arquivo_vinculo (entidade_tipo, entidade_id);
```

Fluxo de gravação (pseudocódigo):

```
funcao iniciar_envio(usuario, nome, tamanho):
    chave = "i/" + usuario.inquilino + "/" + curto(aleatorio()) + "/" + uuid()
    transacao:
        a = inserir arquivo(...) ou, em nova versão, o arquivo existente
        v = inserir arquivo_versao(a.id, chave, estado='pendente',
                                   expira_pendente = agora + 24h)
    devolver credencial_de_envio_para(chave), v.id      # ver 03-upload

funcao concluir_envio(versao_id):
    v = ler arquivo_versao(versao_id)
    meta = cabecalho_do_objeto(v.chave)                 # existe? tamanho? checksum?
    se meta nao existe ou meta.checksum != esperado:
        devolver erro_retentavel
    transacao:
        travar arquivo(v.arquivo_id)
        atualizar v: estado='disponivel', tamanho, checksum, onde estado='pendente'
        se afetou 0 linhas: devolver o estado atual     # repetição, falhou ou excluido: não promove
        se v é mais nova que a versao_corrente: atualizar arquivo.versao_corrente = v.id
```

Exclusão (sem transação comum):

```
funcao excluir(arquivo_id):
    transacao:
        marcar arquivo.excluido_em = agora
        marcar versoes.estado = 'excluido'
        inserir fila_remocao(chave, executar_apos = agora + 7d) para cada versao
# worker: para cada item vencido da fila
#   apagar_objeto(chave) (idempotente: ausência é sucesso); remover item
```

Reconciliação (mark and sweep, periódica):

```
funcao reconciliar(idade_minima, dry_run):
    # 1. pendentes vencidos
    para v em versoes onde estado='pendente' e expira_pendente < agora:
        se objeto existe e checksum confere: concluir_envio(v.id)
        senao: estado='falhou' onde estado='pendente'   # objeto, se houver ou se chegar depois, vira órfão
    # 2. órfãos: objeto sem registro
    para cada pagina de listar_objetos(prefixo):
        candidatos = [o para o em pagina se agora - o.modificado_em > idade_minima]
        referenciadas = chaves no banco em estado pendente, disponivel ou corrompido,
                        ou na fila_remocao               # 'falhou' não protege o objeto
        para o em candidatos se o.chave nao em referenciadas:
            registrar(o); se nao dry_run: apagar_objeto(o.chave)
    # 3. referências pendentes: registro disponível sem objeto
    para v em amostra(versoes disponiveis):
        se objeto nao existe: alertar, estado='corrompido'
```

Regra prática para `idade_minima`: maior que o tempo máximo de um upload mais o prazo de expiração do `pendente`, mais margem para relógio e atraso de fila.

Endereçamento por conteúdo (variante com dedup):

```
chave = "c/" + sha256(conteudo)          # imutável
ao usar: em transação, com trava da linha do blob: inserir se ausente; refs += 1
         se marcado para remoção: desmarcar. Se 'removendo' ou ausente: enviar o conteúdo de novo, após a remoção
ao soltar: em transação, com a mesma trava: refs -= 1; se refs = 0: marcar para remoção em agora + idade mínima
worker: em transação, com a mesma trava: se marcado, vencido e refs = 0: estado = 'removendo'
        apagar o objeto; só então apagar a linha
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, caps. 3 (armazenamento), 5 (replicação), 7 (transações), 11-12 (fluxos e dados derivados; escritas duplas entre sistemas) — https://dataintensive.net/ — embasa: ausência de transação entre sistemas distintos, banco como fonte da verdade e dados derivados reconstruíveis (página oficial aberta, mas sem o texto dos capítulos: não aberto: citado por conhecimento consolidado, confirmado pelo guia de reconciliação de objetos abaixo).

**Artigos/papers**

- Russell Sears, Catharine van Ingen, Jim Gray, *To BLOB or Not To BLOB: Large Object Storage in a Database or a Filesystem*, Microsoft Research — https://www.microsoft.com/en-us/research/publication/to-blob-or-not-to-blob-large-object-storage-in-a-database-or-a-filesystem/ — embasa: limiares de ~256 KB e ~1 MB, fragmentação e "idade de armazenamento".
- Doug Beaver et al., *Finding a Needle in Haystack: Facebook's Photo Storage*, OSDI 2010 — https://www.usenix.org/legacy/event/osdi10/tech/full_papers/Beaver.pdf — embasa: metadados como gargalo de leitura, redução de metadados por arquivo, separação entre metadados de aplicação e de sistema de arquivos, exclusão por marca.

**Blogs**

- WarpStream, *Taking Out the Trash: Garbage Collection of Object Storage at Massive Scale* — https://www.warpstream.com/blog/taking-out-the-trash-garbage-collection-of-object-storage-at-massive-scale — embasa: órfãos por exclusão em dois passos, fila de remoção atômica com o banco, varredura de reconciliação com idade mínima, abordagem híbrida.
- Dropbox Tech, *Inside the Magic Pocket* — https://dropbox.tech/infrastructure/inside-the-magic-pocket — embasa: blocos imutáveis endereçados por hash, índice hash → localização, separação entre conteúdo e metadados de arquivo.

**Sites/guias de referência**

- Amazon S3, *Naming Amazon S3 objects* — https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-keys.html — embasa: estrutura plana, limite de 1.024 bytes, caracteres seguros e a evitar, segmentos `.`/`..`, ordenação lexicográfica.
- Amazon S3, *What is Amazon S3 (modelo de consistência)* — https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html — embasa: leitura após escrita forte por chave, ausência de atomicidade entre chaves, último escritor vence.
- Amazon S3, *Optimizing Amazon S3 performance* — https://docs.aws.amazon.com/AmazonS3/latest/userguide/optimizing-performance.html — embasa: partição por prefixo, distribuição de requisições, erros de lentidão durante o escalonamento.
- Amazon S3, *Checking object integrity* — https://docs.aws.amazon.com/AmazonS3/latest/userguide/checking-object-integrity.html — embasa: algoritmos de checksum, validação no servidor no upload, verificação em repouso.
