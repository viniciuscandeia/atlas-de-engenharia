---
assunto: componentes-comuns-de-produto
topico: upload-direto-e-retomavel
resumo: "Receber arquivos sem trafegar o conteúdo pelo servidor de aplicação: autorização delegada de escrita, upload em partes, retomada, integridade, confirmação confiável de conclusão e limpeza de uploads abandonados."
quando_ler: "ao projetar o recebimento de arquivos de usuários (fotos, anexos, vídeos, importações), ao decidir entre upload via aplicação e direto ao armazenamento, ou ao tratar arquivos grandes e conexões instáveis"
relacionados: [componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados, componentes-comuns-de-produto/04-processamento-pos-upload, componentes-comuns-de-produto/05-entrega-e-ciclo-de-vida-de-arquivos, componentes-comuns-de-produto/14-importacao-em-lote, seguranca-por-design, arquitetura-de-clientes, apis-e-contratos, mensageria-e-processamento-assincrono]
---
# Upload direto, em partes e retomável

## Conceitos

**Upload via aplicação** (proxy): o cliente envia o arquivo ao servidor de aplicação, que o repassa ao armazenamento. Simples, mas cada byte ocupa conexão, memória, CPU e banda da aplicação, e o tempo de requisição cresce com o tamanho do arquivo.

**Upload direto**: o cliente envia os bytes diretamente ao armazenamento de objetos. A aplicação só **autoriza** e **registra**. O plano de controle (decidir quem pode enviar o quê, registrar metadados, saber o resultado) fica na aplicação; o plano de dados (os bytes) fica no armazenamento. Ver o modelo de objeto e metadados em [02-armazenamento-de-arquivos-e-metadados](./02-armazenamento-de-arquivos-e-metadados.md).

**Autorização delegada de escrita**: a aplicação gera uma credencial de curta duração, que o armazenamento valida sem consultar a aplicação. Duas formas dominantes:

- **URL assinada**: a URL carrega a assinatura de uma operação específica (método, caminho, expiração, cabeçalhos assinados). Qualquer alteração invalida a assinatura. Autoriza **uma operação** sobre **um recurso**.
- **Política assinada de formulário**: um documento assinado com condições (prefixo da chave, faixa de tamanho, tipo de conteúdo exato, expiração) que o armazenamento avalia contra o envio. É a forma que permite restringir **tamanho** diretamente; a URL assinada simples normalmente não limita o tamanho do corpo.

Ambas são **credenciais ao portador (bearer)**: quem possui a URL pode usá-la até expirar. Tratar como segredo.

**Upload em múltiplas partes (multipart/chunked)**: o objeto é enviado como conjunto de partes contíguas, cada uma com número de ordem, em paralelo e em qualquer ordem, e depois "montado" por uma chamada de conclusão que lista as partes. Falha em uma parte exige reenviar só aquela parte. O estado do upload (identificador de sessão, partes recebidas) vive no armazenamento.

**Upload retomável**: protocolo em que o cliente consulta quantos bytes o servidor já persistiu (o **offset**) e continua dali. Existem dois modelos:

- **Baseado em partes**: o cliente mantém a lista de partes concluídas e reenvia as que faltam (modelo típico de armazenamento de objetos).
- **Baseado em offset contíguo**: uma sessão de upload expõe um offset monotônico; o cliente pergunta o offset e envia o restante em uma única requisição (modelo dos protocolos abertos de upload retomável, inclusive o rascunho em padronização no IETF).

**Fluxo canônico iniciar–enviar–confirmar**:

1. **Iniciar**: o cliente pede à aplicação autorização para enviar (nome, tamanho declarado, tipo declarado, finalidade). A aplicação autentica, autoriza, valida cotas, cria o registro do arquivo em estado `pendente` e devolve a credencial de envio e o identificador do arquivo.
2. **Enviar**: o cliente envia os bytes ao armazenamento (inteiros ou em partes).
3. **Confirmar**: a aplicação descobre que o objeto existe e está íntegro (por notificação do armazenamento, por chamada do cliente, ou ambas), verifica-o e marca o arquivo como `enviado`/`disponível`. Só então o resto do produto passa a enxergar o arquivo.

**Por que existe**: tirar o tráfego pesado do servidor de aplicação (escala e custo), tolerar redes ruins e arquivos grandes (partes e retomada) e manter segurança (credencial mínima, curta e restrita).

## Regras

1. **DEVE** usar upload direto ao armazenamento quando arquivos passam de poucos MB, ou quando o volume de uploads ameaça a capacidade da aplicação. Porque: proxy de bytes consome conexões de longa duração do servidor de aplicação, que escala por requisições curtas.
2. **DEVE** gerar o identificador e a chave final do objeto **no servidor**, nunca a partir do nome enviado pelo cliente. Porque: nome do cliente permite colisão, sobrescrita e caracteres perigosos; guarde o nome original apenas como metadado.
3. **DEVE** restringir a credencial de envio a: uma única chave exata (ou prefixo reservado ao usuário/tenant), um único método, expiração curta, tipo de conteúdo exato e, quando o mecanismo permitir, faixa de tamanho máxima. Porque: a credencial é bearer; o dano de um vazamento deve ser um único arquivo de tamanho limitado.
4. **DEVE** escolher a expiração da credencial pelo tempo necessário para **iniciar** o envio, não para concluí-lo, e renovar credenciais durante uploads longos. Porque: expiração curta limita vazamento; em upload em partes, cada parte pode ter credencial própria emitida sob demanda.
5. **DEVE** criar o registro do arquivo em estado `pendente` **antes** de entregar a credencial e só promovê-lo após verificação. Porque: evita arquivos órfãos sem dono e evita expor conteúdo não verificado.
6. **DEVE** verificar o resultado no armazenamento (existência, tamanho real, tipo registrado e, quando disponível, checksum) antes de marcar como concluído, e **não** confiar apenas no que o cliente declarou. Porque: o cliente é não confiável; a restrição na credencial é a primeira barreira, a verificação é a segunda.
7. **DEVE** tornar a conclusão **idempotente**: confirmar duas vezes, ou receber notificação e confirmação do cliente para o mesmo arquivo, produz o mesmo estado final. Porque: notificações do armazenamento têm entrega "ao menos uma vez" e clientes repetem chamadas após timeout.
8. **DEVE** configurar limpeza automática de uploads em partes incompletos (regra de ciclo de vida do armazenamento) e de registros `pendente` expirados. Porque: partes de uploads abandonados ocupam armazenamento cobrado e invisível nas listagens normais de objetos.
9. **DEVE** em upload em partes: usar partes de tamanho uniforme (exceto a última), respeitando os limites do armazenamento (tamanho mínimo e máximo de parte, número máximo de partes), e calcular o tamanho de parte a partir do tamanho total para não estourar o número máximo de partes. Porque: violar os limites causa falha só na conclusão, depois de todo o tráfego gasto.
10. **DEVE** guardar do lado do cliente (ou recuperar do armazenamento) o identificador da sessão de upload e a lista de partes concluídas com seus códigos de integridade, e usar essa lista na conclusão. Porque: listagens de partes são paginadas e servem para verificação, não como fonte para montar o objeto final.
11. **DEVERIA** usar upload em partes a partir de um limiar (ordem de dezenas a centenas de MB) e upload simples (requisição única) abaixo dele. Porque: partes adicionam chamadas de iniciar/concluir e estado; abaixo do limiar o ganho de retomada não compensa.
12. **DEVERIA** calcular checksum do conteúdo no cliente e enviá-lo para o armazenamento validar no recebimento (por parte e/ou do objeto inteiro), com algoritmo escolhido na iniciação. Porque: TLS protege o trânsito, não detecta corrupção na origem, em proxies ou na montagem das partes.
13. **DEVERIA** limitar uploads concorrentes por usuário/tenant e por tamanho agregado pendente (cota de "em voo"). Porque: o iniciar é barato e permite a um cliente reservar armazenamento sem concluir.
14. **DEVERIA** definir timeout de inatividade por requisição de envio e tamanhos de parte que caibam no timeout na banda mínima esperada. Porque: parte grande demais em rede lenta nunca completa e reinicia indefinidamente.
15. **DEVERIA** habilitar, nos clientes web, regras de compartilhamento entre origens (CORS) restritas às origens da própria aplicação e expor os cabeçalhos necessários (códigos de integridade das partes). Porque: sem isso o navegador bloqueia a resposta e o cliente não obtém o código da parte, quebrando a conclusão.
16. **EVITAR** receber arquivo grande pelo servidor de aplicação "só por enquanto". Porque: o proxy vira dependência de arquitetura (limites de corpo, timeouts de balanceador, memória) difícil de remover depois.
17. **EVITAR** usar a mesma credencial/URL para múltiplos usos ou compartilhá-la fora do cliente que iniciou. Porque: sem escopo de uso único, qualquer detentor sobrescreve o objeto até a expiração.
18. **EVITAR** que o cliente escolha o destino (bucket, prefixo, chave). Porque: permite escrita em área de outro usuário ou em área de serviço.
19. **EVITAR** tornar visível o objeto (leitura pública, indexação, processamento automático) antes da verificação. Porque: o conteúdo ainda não passou por validação; ver [seguranca-por-design](../seguranca-por-design/) e [04-processamento-pos-upload](./04-processamento-pos-upload.md).
20. **EVITAR** múltiplas sessões de upload simultâneas para a mesma chave final sem regra de precedência. Porque: o resultado depende da ordem de início/conclusão; use chave única por tentativa ou escrita condicional "só se não existir".

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Arquivo pequeno (poucos MB), sem processamento de bytes na aplicação, e a rede do usuário é boa | Upload simples direto com credencial assinada de método único | Se a aplicação precisa inspecionar/transformar o fluxo em linha, upload via aplicação com limite de corpo estrito e streaming (sem buffer em memória) |
| Arquivo acima do limiar de partes, ou rede instável, ou tamanho desconhecido de início (gravação em andamento) | Upload em partes, credencial por parte, retomada por lista de partes | Upload retomável por offset se o armazenamento expõe sessão com offset contíguo |
| Precisa limitar **tamanho** estritamente na origem | Política assinada com faixa de tamanho, ou credencial que obrigue o cabeçalho de tamanho e verificação posterior | Se o mecanismo não limita tamanho, verificar o tamanho real após o envio e descartar excedente; aplicar limite no ponto de entrada |
| Cliente heterogêneo (web, móvel, terceiros) e precisa de retomada padronizada | Adotar protocolo aberto de upload retomável sobre o armazenamento ou camada de borda | Se só há cliente próprio, usar o modelo de partes nativo e uma biblioteca de cliente |
| Precisa saber a conclusão sem depender do cliente | Notificação do armazenamento para fila → worker de confirmação idempotente | Confirmação explícita do cliente + verificação ativa (consulta de metadados do objeto) |
| Cliente pode ficar offline/fechar a aba após enviar | Notificação do armazenamento (fonte primária) + reconciliação periódica | Confirmação do cliente, aceitando que arquivos órfãos precisam de varredura |
| Uploads de alto risco (documentos de identidade, conteúdo de terceiros) | Área de quarentena (prefixo/armazenamento separado) até verificação; promoção por cópia/renomeação | Marcar `pendente` e bloquear leitura via autorização da aplicação |
| Upload é por tenant/usuário e há cota | Reservar cota no iniciar e liberar/consumir na conclusão ou expiração | Verificar cota somente na conclusão, aceitando excedente temporário |

> Nota (posição minoritária): parte da prática sugere confirmar **somente** pela chamada do cliente por ser mais simples, e tratar a notificação do armazenamento como otimização. A posição dominante em sistemas de produção é a oposta: a notificação (ou verificação ativa) é a fonte da verdade e a confirmação do cliente é apenas uma dica para acelerar a UI, pois o cliente pode falhar entre "terminei" e "avisei".

> Nota (posição minoritária): alguns protocolos de upload retomável por offset único consideram desnecessário o modelo de partes numeradas em paralelo, por simplicidade. Em contrapartida, partes paralelas aumentam vazão em enlaces de alta latência-banda. Escolha por perfil de cliente: poucos arquivos enormes em boa rede favorecem partes paralelas; muitos clientes em rede móvel favorecem sessão com offset contíguo.

## Checklist

**Ao planejar**

- [ ] Definido o limiar entre upload simples, em partes e via aplicação (e justificado).
- [ ] Definidos tamanho máximo por arquivo, tipos aceitos, e limites do armazenamento (tamanho de parte, número de partes) com cálculo do tamanho de parte.
- [ ] Modelada a máquina de estados do arquivo: `pendente → enviado → verificado/disponível`, mais `expirado`/`abortado`/`rejeitado`.
- [ ] Definido quem confirma a conclusão (notificação, cliente, reconciliação) e como cada caminho converge de forma idempotente.
- [ ] Credencial de envio especificada: método, chave exata, tipo, faixa de tamanho, expiração, uso por parte.
- [ ] Política de expiração de registros `pendente` e de abortar partes incompletas definida (prazo de dias, escopo por prefixo).
- [ ] Algoritmo de checksum escolhido e momento de cálculo (cliente, por parte, objeto inteiro).
- [ ] Cotas e limites de concorrência por usuário/tenant definidos.
- [ ] CORS, timeouts e comportamento sob rede lenta considerados.
- [ ] Definida a fronteira com a validação de conteúdo e com o processamento posterior (links para os tópicos próprios).

**Ao revisar**

- [ ] A aplicação nunca recebe os bytes do arquivo no caminho nominal.
- [ ] A chave do objeto é gerada no servidor e vinculada a um registro criado antes do envio.
- [ ] A credencial expira em minutos, não em dias, e não é reutilizável para outra chave ou método.
- [ ] Existe regra de limpeza de partes incompletas e job de expiração de `pendente`.
- [ ] A conclusão é idempotente e tolera notificação duplicada, atrasada ou fora de ordem.
- [ ] O tamanho e o tipo reais são verificados após o envio; checksum comparado quando disponível.
- [ ] Na conclusão em partes, usa-se a lista própria de partes com códigos de integridade, não a listagem do armazenamento.
- [ ] Objeto não verificado não é legível por outros usuários nem processado.
- [ ] Logs de iniciar/confirmar/abortar com identificador de arquivo, usuário e tenant (sem a URL assinada).
- [ ] Credenciais assinadas não aparecem em logs, rastros de erro nem analytics.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Servidor de aplicação com picos de memória/conexões abertas durante uploads | Migrar para upload direto; o servidor só autoriza e confirma |
| URL assinada válida por horas ou dias "para facilitar" | Expiração de minutos; reemitir credencial para retomar |
| Credencial permite qualquer chave sob um prefixo amplo | Chave exata gerada no servidor ou prefixo por usuário/tenant |
| Tamanho máximo checado só no front-end | Limite imposto na credencial/política e reverificado após o envio |
| Registro do arquivo só criado após o cliente avisar que terminou | Criar `pendente` no iniciar; reconciliar com varredura |
| Contas de armazenamento crescendo sem arquivos visíveis | Regra de limpeza para uploads em partes incompletos |
| Conclusão monta o objeto com a listagem de partes do armazenamento | Montar com a lista mantida pelo cliente/aplicação e conferir contagem e códigos |
| Parte de 5 MB fixa para arquivo de 100 GB e falha na conclusão por excesso de partes | Calcular tamanho de parte = máx(mínimo do armazenamento, tamanho total / número máximo de partes), arredondado |
| Upload reinicia do zero após queda | Persistir estado (sessão, partes) e consultar progresso antes de reenviar |
| Retomada envia bytes diferentes em offsets já gravados | O reenvio deve ser determinístico; verificar checksum da parte antes de reenviar |
| Marcar `disponível` ao receber a notificação sem verificar | Notificação é gatilho; verificar metadados reais do objeto |
| Notificação duplicada dispara dois processamentos | Chave de idempotência por arquivo e versão do objeto |
| Mesma chave final reutilizada em tentativas concorrentes | Chave por tentativa e promoção atômica, ou escrita condicional |
| URL assinada gravada em log ou enviada em e-mail | Tratar como segredo; registrar apenas o identificador do arquivo |
| Tipo de conteúdo aceito só pela extensão do nome | Fixar o tipo na credencial e validar conteúdo no tópico próprio de segurança |

## Exemplo agnóstico

Esquema neutro do registro de upload:

```
arquivo(
  id, dono_id, tenant_id,
  chave_objeto,            -- gerada no servidor
  nome_original,           -- só metadado
  tipo_declarado, tamanho_declarado,
  modo,                    -- simples | partes
  id_sessao_upload,        -- nulo no modo simples
  estado,                  -- pendente | enviado | disponivel | rejeitado | expirado | abortado
  expira_em,               -- limite para sair de pendente
  checksum_esperado, tamanho_real, criado_em, concluido_em
)
```

Iniciar (aplicação):

```
função iniciar_upload(usuario, pedido):
  exigir autenticado(usuario) e permissao(usuario, "enviar", pedido.finalidade)
  validar pedido.tamanho <= LIMITE_FINALIDADE e pedido.tipo em TIPOS_PERMITIDOS
  chave = gerar_chave(usuario.tenant, uuid())               -- nunca do nome do cliente
  em transação:
      reservar_cota(usuario.tenant, pedido.tamanho)         -- falha: 413/429
      arquivo = gravar(estado="pendente", chave, sessao=nulo, expira_em=agora+7dias, ...)
  se pedido.tamanho < LIMIAR_PARTES:
      cred = assinar_escrita(chave, metodo="PUT", tipo=pedido.tipo,
                             tamanho_max=pedido.tamanho, expira_em=agora+10min)
      sessao = nulo
  senão:
      sessao = armazenamento.iniciar_partes(chave, tipo=pedido.tipo,
                                            algoritmo_checksum=ALG)
      gravar sessao em arquivo                              -- queda antes disto: a limpeza lista sessões pela chave
      tam_parte = max(MIN_PARTE, teto(pedido.tamanho / MAX_PARTES))
      cred = nulo                                           -- credenciais por parte, sob demanda
  retornar {arquivo.id, cred, sessao, tam_parte}
```

Cliente (partes, retomável):

```
função enviar(arquivo_id, bytes):
  estado = carregar_estado_local(arquivo_id) ou {partes_ok: {}}
  se estado.partes_ok vazio e já houve tentativa:
      estado.partes_ok = api.listar_partes(arquivo_id)      -- reconciliação após perder estado local
  para n em 1..N em paralelo (limite 3-5), n não em estado.partes_ok:
      url = api.credencial_da_parte(arquivo_id, n)          -- expira em minutos
      codigo = enviar_parte(url, fatia(bytes, n), checksum(fatia))
      se falha transitória: repetir com recuo exponencial e jitter
      se 401/403 por expiração: renovar credencial e repetir
      estado.partes_ok[n] = codigo; salvar_estado_local(estado)
  api.concluir(arquivo_id, estado.partes_ok)                -- idempotente
```

Confirmação (dois caminhos, uma função):

```
função confirmar(arquivo_id):            -- chamada pelo worker (notificação) E pelo endpoint do cliente
  arq = ler(arquivo_id)
  se arq.estado != "pendente": retornar arq                   -- já decidido, inclusive "enviado" e "expirado"
  meta = armazenamento.ler_metadados(arq.chave)               -- fonte da verdade; fora da transação
  se meta ausente: retornar arq                               -- ainda não terminou
  em transação:
      arq = ler_para_atualizar(arquivo_id)
      se arq.estado != "pendente": retornar arq               -- outra chamada decidiu antes
      se meta.tamanho > limite ou meta.checksum != arq.checksum_esperado:
          arq.estado = "rejeitado"; liberar_cota(arq); caixa_de_saida("remover_objeto", arq.chave)
      senão:
          arq.estado = "enviado"; arq.tamanho_real = meta.tamanho
          caixa_de_saida("arquivo.enviado", arq.id)           -- dispara verificação/processamento
      gravar(arq)
  retornar arq

worker_notificacao(evento_armazenamento):   -- entrega ao menos uma vez
  arq = achar_por_chave(evento.chave)       -- chave desconhecida: ignorar e registrar
  confirmar(arq.id)
```

Limpeza:

```
job_a_cada_hora():
  para cada arq com estado="pendente" e expira_em < agora:
      se confirmar(arq.id).estado != "pendente": continuar    -- o envio terminou e o aviso se perdeu
      em transação:
          arq = ler_para_atualizar(arq.id); se arq.estado != "pendente": continuar
          arq.estado = "expirado"; liberar_cota(arq)
          caixa_de_saida("abortar_partes_e_remover_objeto", arq.chave)   -- idempotente
-- complementar: regra de ciclo de vida no armazenamento abortando partes incompletas
-- após N dias (rede de segurança para sessões que a aplicação perdeu).
```

Retomada por offset contíguo (alternativa):

```
offset = consultar_offset(sessao)                 -- idempotente, sem corpo
enviar_restante(sessao, bytes[offset:], offset)   -- uma requisição; offset divergente => 409
se sessao expirada/inexistente: iniciar nova sessão e recomeçar
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 8 (falhas parciais, timeouts) e cap. 12 ("The End-to-End Argument for Databases": supressão de duplicatas com identificador de operação de ponta a ponta) — https://dataintensive.net/ — embasa: idempotência da conclusão e da confirmação, tolerância a retentativas e entrega ao menos uma vez (não aberto: citado por conhecimento consolidado; a página oficial foi aberta e só confirma o escopo do livro, o texto dos capítulos não foi acessível; a regra de idempotência é confirmada pelas fontes abertas de notificações com entrega ao menos uma vez e pelo rascunho de upload retomável do IETF)

**Artigos/papers**

- IETF HTTP Working Group, *Resumable Uploads for HTTP* (draft-ietf-httpbis-resumable-upload) — https://datatracker.ietf.org/doc/draft-ietf-httpbis-resumable-upload/ — embasa: recurso de upload com offset monotônico, consulta de offset, cancelamento, limites do servidor, proibição de transferências paralelas no mesmo recurso, URI de upload como credencial, heurísticas de retentativa (leitura parcial: os primeiros ~100 mil caracteres)

**Blogs**

- Cloudflare Docs, *Multipart upload* (R2) — https://developers.cloudflare.com/r2/objects/multipart-objects/ — embasa: partes de mesmo tamanho exceto a última, mínimo/máximo de parte, 10 mil partes, aborto automático de incompletos em 7 dias por padrão
- Cloudflare Docs, *Presigned URLs* (R2) — https://developers.cloudflare.com/r2/api/s3/presigned-urls/ — embasa: URL assinada como credencial ao portador, uma operação por URL, expiração curta, restrição de tipo de conteúdo por cabeçalho assinado, CORS no navegador, ausência de POST de formulário nessa implementação

**Sites/guias de referência**

- tus.io, *Resumable upload protocol 1.0.0* — https://tus.io/protocols/resumable-upload — embasa: protocolo aberto por offset (consulta do offset, envio a partir dele, conflito de offset, criação, expiração, checksum, término, concatenação)
- Amazon Web Services, *Uploading and copying objects using multipart upload* — https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html — embasa: fluxo iniciar–partes–concluir, partes em paralelo e em qualquer ordem, uso de lista própria de partes na conclusão, cobrança de partes até concluir/abortar, checksums, uploads concorrentes na mesma chave
- Amazon Web Services, *Multipart upload limits* — https://docs.aws.amazon.com/AmazonS3/latest/userguide/qfacts.html — embasa: limites típicos (partes de 5 MiB a 5 GiB, até 10 mil partes) e cálculo do tamanho de parte
- Amazon Web Services, *Delete incomplete multipart uploads (lifecycle)* — https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpu-abort-incomplete-mpu-lifecycle-config.html — embasa: regra de ciclo de vida para abortar uploads incompletos por prefixo após N dias
- Amazon Web Services, *Uploading objects with presigned URLs* — https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html — embasa: URL assinada limitada pelas permissões de quem a gera, sobrescrita de chave existente, expiração, tipo de conteúdo que deve coincidir
- Amazon Web Services, *POST policy conditions* — https://docs.aws.amazon.com/AmazonS3/latest/API/sigv4-HTTPPOSTConstructPolicy.html — embasa: política assinada com expiração, faixa de tamanho, prefixo de chave e tipo exato
- Amazon Web Services, *Event notifications* — https://docs.aws.amazon.com/AmazonS3/latest/userguide/EventNotifications.html — embasa: notificações com entrega ao menos uma vez, possível atraso, alerta de laço quando o consumidor grava no mesmo local
- Google Cloud, *Resumable uploads* — https://docs.cloud.google.com/storage/docs/resumable-uploads — embasa: sessão de upload retomável, URI de sessão como credencial, expiração de sessão (uma semana), chunks múltiplos de 256 KiB, retomada consultando o offset persistido, checksum só do objeto final
- OWASP, *File Upload Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html — embasa: limite de tamanho, nome gerado no servidor, armazenamento fora do alcance de execução, upload só por usuários autenticados
