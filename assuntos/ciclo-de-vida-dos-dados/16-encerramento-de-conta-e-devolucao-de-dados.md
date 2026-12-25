---
assunto: ciclo-de-vida-dos-dados
topico: encerramento-de-conta-e-devolucao-de-dados
resumo: "Encerramento de conta ou de cliente organizacional como evento de ciclo de vida: estados, carência, o que eliminar, anonimizar ou reter, conteúdo compartilhado, identificadores, devolução de dados e evidência do descarte."
quando_ler: "ao projetar o fluxo de exclusão de conta, o offboarding de um cliente organizacional, a exportação de dados no fim do contrato ou a política para contas inativas"
relacionados: [ciclo-de-vida-dos-dados/01-fundamentos-do-ciclo-de-vida-dos-dados, ciclo-de-vida-dos-dados/03-politica-de-retencao, ciclo-de-vida-dos-dados/04-retencao-legal-e-suspensao-de-descarte, ciclo-de-vida-dos-dados/05-soft-delete-e-hard-delete, ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva, ciclo-de-vida-dos-dados/10-estrategia-de-backup, ciclo-de-vida-dos-dados/12-anonimizacao, ciclo-de-vida-dos-dados/15-direitos-do-titular, identidade-e-acesso, multi-tenancy, componentes-comuns-de-produto]
---
# Encerramento de conta e devolução de dados

## Conceitos

**Encerramento** é o evento que termina o relacionamento entre a plataforma e um titular (pessoa) ou um cliente organizacional (tenant). Não é uma operação única de `DELETE`: é uma máquina de estados com prazos, que coordena eliminação, anonimização, retenção obrigatória e devolução dos dados. A decisão de apagar já foi tomada; o tópico trata de **como** e **quando** ela se materializa em todos os armazenamentos.

**Estados de conta** (modelo de referência):

| Estado | Significado | Reversível | Dados |
|---|---|---|---|
| `ativa` | Uso normal | n/a | Completos |
| `desativada` | Acesso suspenso por escolha do titular, sem pedido de eliminação | Sim, a qualquer tempo | Mantidos |
| `em_carencia` | Eliminação solicitada e agendada; janela de arrependimento | Sim, até o fim da janela | Mantidos, mas fora de uso: sem processamento novo, sem notificações, sem exibição pública |
| `em_eliminacao` | Janela encerrada; jobs de expurgo em execução | Não | Em remoção |
| `eliminada` | Dado pessoal removido ou anonimizado; resta só o mínimo retido por obrigação e a evidência | Não | Lápide + retidos |

**Atores e papéis.** Para dados do titular que usa a plataforma diretamente, a plataforma é controladora e decide o descarte. Para dados que um cliente organizacional carrega na plataforma, a plataforma é operadora: ao fim do serviço ela devolve ou elimina conforme a escolha do cliente, e elimina as cópias existentes, salvo exigência legal de guarda (GDPR art. 28(3)(g); a LGPD, arts. 15 e 16, trata o término do tratamento e a conservação autorizada de modo análogo). O operador também deve fornecer ao cliente informação para demonstrar o cumprimento (art. 28(3)(h)), o que na prática é a evidência do descarte.

**Lápide (tombstone).** Registro mínimo que sobrevive à eliminação: identificador interno que nunca será reutilizado, data e motivo do encerramento, referência à política aplicada, impressão com chave (HMAC) do identificador externo, quando houver finalidade para impedir reuso. Não contém dado pessoal em claro, mas a impressão continua sendo dado pessoal pseudonimizado: a chave fica em custódia separada ([13](./13-pseudonimizacao-tokenizacao-e-mascaramento.md)) e ela entra em `retidos`, com finalidade, base e prazo.

**Por que existe.** Sem desenho explícito, o encerramento falha de quatro modos: carência longa demais (retém dado sem finalidade), exclusão imediata sem volta (arrependimento vira perda irrecuperável), eliminação parcial (dado esquecido em réplicas, caches, índices, backups, logs) e quebra de integridade (referências órfãs, identificadores reaproveitados que dão acesso a dados alheios).

## Regras

1. **DEVE** modelar o encerramento como máquina de estados persistida com transições, datas-limite e ator responsável, e não como flag booleana. Porque: prazos, reativação e auditoria dependem de saber em que estado e desde quando.
2. **DEVE** exigir reautenticação e confirmação explícita para solicitar eliminação, e notificar todos os canais de contato conhecidos sobre o pedido e a data final. Porque: protege contra sequestro de sessão e permite arrependimento informado.
3. **DEVE** definir carência com prazo fixo e curto, publicado ao titular (ordem de grandeza de 14 a 30 dias na prática de mercado), e aplicar o dado "fora de uso" durante ela: sem novo processamento, sem marketing, sem exibição a terceiros. Porque: a carência é conveniência para o titular, não nova finalidade para a plataforma.
4. **DEVE** permitir cancelar a eliminação durante a carência com uma ação simples, tipicamente um novo login autenticado, restaurando integralmente o estado anterior, que é guardado no pedido (conta que estava desativada volta desativada). Cancelar e expurgar disputam a mesma transição atômica: só um vence. Porque: carência sem reversão fácil não cumpre seu propósito.
5. **DEVE** classificar, por categoria de dado, uma destas saídas: eliminar, anonimizar de forma irreversível ou reter com base legal e prazo. A classificação vem do inventário e da política de retenção, não do código do fluxo ([02](./02-inventario-e-classificacao-de-dados.md), [03](./03-politica-de-retencao.md)). Porque: o fluxo de encerramento só executa decisões já tomadas.
6. **DEVE** reter apenas o mínimo exigido por obrigação (fiscal, contábil, antifraude, prova em litígio) em armazenamento segregado, com acesso restrito, finalidade única e prazo de expurgo próprio. Porque: retenção obrigatória não autoriza manter o perfil completo; ver [04](./04-retencao-legal-e-suspensao-de-descarte.md).
7. **DEVE** verificar suspensão de descarte (retenção legal ativa) antes de iniciar a eliminação e registrar a exceção na lápide. Porque: eliminar dado sob ordem de preservação gera responsabilidade.
8. **DEVE** propagar a eliminação a todas as cópias derivadas: réplicas, caches, índices de busca, armazenamento de objetos, filas, data warehouse, exportações, ambientes não produtivos e terceiros operadores ([07](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md)). Porque: eliminação parcial equivale a não eliminar.
9. **DEVE** tratar backups por ciclo de expiração declarado: o dado fica inacessível a uso e não pode ser restaurado para produção sem reaplicar a lista de eliminações pendentes; some quando o backup expira ([10](./10-estrategia-de-backup.md)). Porque: apagar seletivamente em backup imutável é inviável; o que se exige é colocar o dado fora de uso e comunicar o prazo.
10. **DEVE** gravar a ordem de encerramento no registro de eliminações ([11](./11-restore-testado.md), regras 30, 43 e 44) já no pedido, como agendada, e antes de o expurgo apagar qualquer coisa. Porque: sem isso um restore ressuscita contas eliminadas, e gravá-la só no fim deixa sem registro o expurgo interrompido.
11. **DEVE** nunca reutilizar identificadores internos de contas eliminadas (chaves, nomes de usuário internos, números de conta). Porque: reuso faz referências antigas (links, permissões, registros em sistemas terceiros) apontarem para outra pessoa.
12. **DEVE** decidir, para identificadores públicos reservados (nome de usuário, e-mail, domínio, URL), uma política explícita: quarentena com prazo e depois liberação, por padrão, ou reserva permanente só quando terceiros usam o identificador para autenticar ou assinar. A reserva guarda HMAC com chave em custódia separada, com finalidade, base e prazo declarados, nunca hash salgado. Porque: e-mail e nome de usuário são enumeráveis; e a liberação imediata permite personificação e captura de mensagens destinadas ao antigo titular.
13. **DEVE** resolver conteúdo compartilhado ou de coautoria por regra declarada na política, aplicada por tipo de conteúdo: transferir a propriedade, anonimizar a autoria, manter o conteúdo sem o vínculo pessoal ou eliminar. Porque: o dado pertence também a outras pessoas, cujo interesse não desaparece com a saída do autor.
14. **DEVE** exigir a transferência de titularidade antes do encerramento quando a conta é a única proprietária de um recurso que tem outros membros, ou bloquear o encerramento até haver decisão. Porque: evita eliminar recurso coletivo por decisão individual.
15. **DEVE** substituir referências à conta eliminada por um marcador estável (por exemplo "usuário removido" ligado à lápide) e nunca deixar chave estrangeira pendente ou nula inesperada. Porque: telas, relatórios e integrações devem continuar funcionando sem expor a identidade.
16. **DEVE** oferecer devolução de dados em formato estruturado, aberto e legível por máquina, antes do descarte, para o titular e, em contrato B2B, para o cliente organizacional. Porque: é pré-requisito de portabilidade e de término de contrato limpo ([15](./15-direitos-do-titular.md)).
17. **DEVE** entregar a exportação por canal autenticado, com expiração do link, cifragem em trânsito e em repouso, e verificação de integridade (manifesto com contagens e somas de verificação). Porque: o pacote de devolução concentra todos os dados do cliente e é alvo atraente.
18. **DEVE** emitir evidência do descarte ao fim: o que foi eliminado, quando, em quais sistemas, o que foi retido e por quê, e o prazo de expiração de backups. Porque: o cliente organizacional precisa demonstrar conformidade à sua própria auditoria.
19. **DEVERIA** definir, para cliente organizacional, a janela de devolução contratual (por exemplo 30 dias após o término), um estado intermediário somente leitura antes da eliminação e o ator que confirma a eliminação (proprietário verificado do tenant). Porque: evita eliminação por quem não tem autoridade e dá tempo de exportar.
20. **DEVERIA** tratar contas inativas por política de retenção própria: aviso prévio por múltiplos canais, prazo de resposta, depois encerramento automático pelo mesmo fluxo do encerramento voluntário. Porque: inatividade longa remove a finalidade que justificava o dado.
21. **DEVERIA** distinguir inatividade de dormência legítima (contas com saldo, contrato vigente, obrigação regulatória, recurso compartilhado ativo) e excluí-las do encerramento automático. Porque: eliminar conta com ativo ou obrigação pendente causa dano ao titular.
22. **DEVERIA** executar a eliminação em lotes idempotentes e retomáveis, com métrica de pendências e alarme para eliminações atrasadas além do prazo. Porque: jobs falham, e o prazo prometido é compromisso.
23. **EVITAR** apagar fisicamente no instante do pedido. Porque: elimina a janela de arrependimento e torna erros e invasões irreversíveis.
24. **EVITAR** carência indefinida ou renovada por qualquer login depois do prazo final. Porque: transforma o `soft delete` em retenção permanente; ver [05](./05-soft-delete-e-hard-delete.md).
25. **EVITAR** manter a conta usável durante a carência (cobrança nova, notificações, ofertas). Porque: contradiz o pedido do titular e gera reclamações.
26. **EVITAR** cascatas de exclusão automáticas que atravessam fronteiras de propriedade (apagar o conteúdo de terceiros porque o autor saiu). Porque: o conteúdo de coautoria é dado de outras pessoas.
27. **EVITAR** prometer "eliminação completa" ao titular quando existirem cópias em backup ou em registros retidos. Porque: a comunicação deve descrever o que fica, onde e até quando.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Titular pede encerramento | Entrar em `em_carencia` por prazo fixo, fora de uso, com cancelamento por login | Se há dívida, litígio ou retenção legal: informar o motivo e reter só o necessário |
| Fim da carência sem cancelamento | Executar expurgo em lotes e emitir lápide | Se há suspensão de descarte: adiar só o escopo afetado e registrar |
| Dado sustenta registro obrigatório (fiscal, antifraude) | Segregar o mínimo, restringir acesso, agendar expurgo no fim do prazo legal | Se não há obrigação: eliminar |
| Dado deve ser mantido para estatística ou produto | Anonimizar de forma irreversível e validar risco de reidentificação ([12](./12-anonimizacao.md)) | Se não passa no teste de reidentificação: eliminar |
| Conteúdo de coautoria | Anonimizar autoria e manter o conteúdo; ou transferir titularidade a coautor designado | Se o conteúdo é inteiramente pessoal (privado): eliminar |
| Conta é a única proprietária de recurso com outros membros | Exigir transferência de titularidade antes de concluir | Se ninguém aceita: notificar os membros, dar prazo, depois eliminar o recurso e avisar |
| Mensagens enviadas a outras pessoas | Manter na caixa do destinatário com remetente substituído por marcador | Se há obrigação de eliminar também do destinatário (ordem judicial, conteúdo ilícito): tratar como caso excepcional documentado |
| Identificador público (nome de usuário, e-mail) | Quarentena por prazo com HMAC do identificador, depois liberar e apagar o HMAC | Se o identificador é usado por terceiros para autenticar ou assinar: reserva permanente, declarada em `retidos` |
| Identificador interno | Nunca reutilizar | Sem exceção |
| Cliente organizacional encerra contrato | Janela de exportação, estado somente leitura, confirmação do proprietário, eliminação, certificado | Se o cliente não responde: aplicar a opção contratual padrão (devolver ou eliminar) após aviso formal |
| Cliente escolhe devolução | Exportar em formato aberto com manifesto, só eliminar após confirmação de recebimento ou prazo contratual | Se o volume é muito grande: entrega por meio físico ou transferência assistida |
| Conta inativa sem obrigação pendente | Aviso em múltiplos canais, prazo, encerramento pelo fluxo padrão | Se há saldo ou obrigação: manter com acesso restrito e revisão periódica |
| Restauração de backup | Reaplicar o registro de eliminações antes de a aplicação subir | Sem o registro: não restaurar para produção |
| Terceiros operadores receberam o dado | Propagar a ordem de eliminação, exigir confirmação e arquivá-la | Se o terceiro não confirma: escalar contratualmente e registrar a pendência |

> Nota (posição minoritária): parte dos serviços adota carência zero para contas sem conteúdo relevante (cadastro vazio) ou eliminação imediata a pedido de titulares em risco (violência, perseguição). É legítimo oferecer um caminho de eliminação imediata, desde que com reautenticação forte e aviso claro de irreversibilidade. A posição dominante é manter a carência como padrão.

> Nota (posição minoritária): alguns serviços retêm conteúdo criado pelo usuário em espaços colaborativos mesmo após a eliminação da conta, mantendo só o nome substituído por marcador. É aceito quando o conteúdo é do espaço coletivo e não identifica o titular em seu corpo; exige que dados pessoais digitados dentro do conteúdo sejam informados como retidos.

## Checklist

**Ao planejar**

- [ ] Máquina de estados definida (ativa, desativada, em carência, em eliminação, eliminada) com prazos e transições.
- [ ] Prazo de carência decidido, publicado ao titular e coerente com a política de retenção.
- [ ] Para cada categoria de dado do inventário, saída decidida: eliminar, anonimizar ou reter com base e prazo.
- [ ] Lista de armazenamentos derivados e terceiros que recebem a ordem de eliminação.
- [ ] Regra de conteúdo compartilhado e de coautoria por tipo de conteúdo.
- [ ] Política de identificadores: internos nunca reutilizados; públicos com quarentena ou reserva.
- [ ] Marcador de referência para conta eliminada definido e usado em toda a UI, API e relatórios.
- [ ] Fluxo de transferência de titularidade para recursos com múltiplos membros.
- [ ] Formato de exportação, manifesto e canal de entrega definidos; capacidade para grandes volumes.
- [ ] Papéis do cliente organizacional: quem pode pedir, confirmar e receber a devolução; cláusulas de devolução ou eliminação no contrato.
- [ ] Estado intermediário somente leitura e janela de exportação para encerramento de tenant.
- [ ] Política de contas inativas: gatilhos, avisos, prazos, exceções de dormência legítima.
- [ ] Registro de eliminações integrado ao processo de restauração de backup.
- [ ] Conteúdo da evidência de descarte e quem a recebe.

**Ao revisar**

- [ ] O pedido exige reautenticação e notifica todos os canais?
- [ ] Durante a carência o dado está de fato fora de uso (cobrança, e-mails, indexação pública, jobs)?
- [ ] Queda no meio do expurgo é retomada sem conta presa em `em_eliminacao`, e a reserva do identificador é gravada antes de o e-mail ser apagado?
- [ ] Cancelar a eliminação restaura o estado integralmente, incluindo tokens e integrações que exigem reconexão?
- [ ] Após o prazo, a busca por identificador da conta retorna zero resultados em todos os armazenamentos, inclusive índices, caches e warehouse?
- [ ] Os dados retidos estão segregados, com finalidade, base e data de expurgo?
- [ ] Nenhum identificador interno é reutilizável; testes de unicidade cobrem contas eliminadas.
- [ ] Nenhuma chave estrangeira aponta para conta eliminada sem tratamento definido; relatórios e telas renderizam o marcador.
- [ ] Restauração de backup em ambiente de teste reaplica as eliminações e não ressuscita contas.
- [ ] A exportação abre em ferramenta comum, traz manifesto verificável e expira.
- [ ] O certificado de descarte lista escopo, data, sistemas, exceções retidas e prazo de expiração de backups.
- [ ] Contas inativas passaram pelo aviso antes do encerramento automático e as exceções foram respeitadas.
- [ ] Há métrica e alerta de eliminações vencidas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Linha marcada `deleted=true` há anos | Prazo de carência com job de expurgo; ver [05](./05-soft-delete-e-hard-delete.md) |
| Chave primária de usuário reaproveitada ou derivada do e-mail | Chave interna sintética e monotônica, nunca reciclada |
| Nome de usuário liberado no mesmo dia da eliminação | Quarentena com HMAC do identificador e prazo |
| Lápide com hash salgado do e-mail, tratada como "não pessoal" | HMAC com chave em custódia separada, declarado em `retidos` com base e prazo |
| Cancelamento e expurgo no mesmo minuto, e a conta volta sem parte dos dados | Transição única com comparação do estado esperado |
| Registros com `owner_id` apontando para conta inexistente | Marcador de conta removida e verificação de integridade no expurgo |
| Restore de backup traz de volta contas eliminadas | Registro de eliminações reaplicado em todo restore, antes de a aplicação subir |
| Eliminação só no banco principal; dado persiste em busca, cache, warehouse e logs | Inventário de derivados e ordem de eliminação propagada com confirmação |
| Retenção "por segurança" de perfil inteiro sem base ou prazo | Reter apenas a categoria exigida, segregada e com expurgo próprio |
| Login após a carência reativa a conta sem prazo | Carência encerra por data; depois não há reativação |
| Cliente organizacional perde dados porque a conta foi cancelada por falta de pagamento sem janela de exportação | Estado somente leitura e janela contratual de devolução antes da eliminação |
| Exportação em formato proprietário ou parcial | Formato aberto, manifesto e verificação de completude |
| Link da exportação sem expiração, enviado por e-mail aberto | Entrega autenticada, link com validade curta, cifragem |
| Autor sai e todo o conteúdo coletivo desaparece | Regra de coautoria: anonimizar a autoria ou transferir titularidade |
| Contas inativas apagadas sem aviso | Notificação prévia em múltiplos canais, prazo de resposta, registro |
| Contas com saldo ou contrato ativo tratadas como inativas | Exceções de dormência legítima na política |
| Prometer "eliminação total" na interface | Texto que descreve retenção, backups e prazos |
| Eliminação sem evidência | Certificado por ordem de eliminação, guardado com prazo próprio |

## Exemplo agnóstico

Esquema neutro e fluxo (pseudocódigo) para encerramento de conta com carência.

```sql
-- Estado e lápide
CREATE TABLE conta (
  id                BIGINT PRIMARY KEY,         -- interno, nunca reutilizado
  estado            TEXT NOT NULL,              -- ativa|desativada|em_carencia|em_eliminacao|eliminada
  estado_anterior   TEXT,                       -- para onde o cancelamento volta
  ordem_id          TEXT,                       -- ordem no registro de eliminações (tópico 11)
  pedido_em         TIMESTAMP,
  elimina_apos      TIMESTAMP                   -- pedido_em + carencia; suspensao fica no ponto central (04)
);

CREATE TABLE lapide (
  conta_id          BIGINT PRIMARY KEY,         -- id interno preservado
  impressao_id      BYTEA,                      -- HMAC do e-mail; nulo quando a reserva acaba
  eliminada_em      TIMESTAMP NOT NULL,
  politica_versao   TEXT NOT NULL,
  retidos           JSON NOT NULL,              -- [{categoria, finalidade, base, expurgo_em}]; inclui a impressão
  evidencia_ref     TEXT NOT NULL
);

CREATE TABLE reserva_identificador (
  impressao_id      BYTEA PRIMARY KEY,          -- HMAC com chave em custódia separada (tópico 13)
  conta_id          BIGINT NOT NULL,
  liberar_em        TIMESTAMP                   -- NULL = permanente: só se terceiros autenticam por ele
);

CREATE TABLE expurgo_categoria (                -- progresso: queda retoma do que falta
  conta_id          BIGINT,
  categoria         TEXT,
  destino           TEXT NOT NULL,              -- eliminar|anonimizar|reter
  estado            TEXT NOT NULL,              -- pendente|confirmada|bloqueada
  PRIMARY KEY (conta_id, categoria)
);
```

```text
solicitar_encerramento(conta, ator):
    exigir reautenticacao(ator)
    para cada recurso onde conta eh unica proprietaria e ha outros membros:
        exigir transferir_ou_decidir(recurso)       # bloqueia ate resolver
    transacao:
        atualizar conta: estado_anterior = estado, estado = em_carencia, ordem_id = novo_id(),
                         pedido_em = agora, elimina_apos = agora + CARENCIA     # prazo fixo e publicado
            onde estado em {ativa, desativada}      # 0 linhas: erro
        gravar em saida("encerramento.pedido")      # revogar sessoes, pausar cobranca e indexacao
    registro.garantir_ordem(conta.ordem_id, escopo = conta.id, AGENDADA, efetiva_em = elimina_apos)
                                                    # o escopo permite achar a conta se o banco voltar a antes do pedido
    notificar todos os canais(conta, elimina_apos)  # so depois de o registro aceitar; job repete se cair aqui

cancelar_encerramento(conta):                       # login autenticado ate elimina_apos
    se agora >= conta.elimina_apos: erro
    se nao registro.transitar(conta.ordem_id, AGENDADA -> ANULADA): erro "eliminacao ja iniciada"
    alinhar_cancelada(conta); notificar(conta)

alinhar_cancelada(conta):                           # repetivel; usada tambem pelo job e pela reaplicacao
    atualizar conta: estado = estado_anterior, limpar elimina_apos e ordem_id
        onde estado = em_carencia e ordem_id = ordem anulada
    retomar cobranca, indexacao e notificacoes que estavam ativas; tokens exigem novo login

job_expurgo():                                      # idempotente, em lotes
    reconciliar: conta em_carencia sem ordem no registro -> garantir_ordem e notificar
    para cada conta em_carencia com elimina_apos <= agora, ou em_eliminacao:   # a segunda e a retomada
        o = registro.ordem(conta.ordem_id)
        se o.estado = ANULADA:
            se conta em_carencia: alinhar_cancelada(conta)
            senao: parar e acionar a restauracao parcial (topico 11)
            continuar
        se o.estado = AGENDADA e nao registro.transitar(o, AGENDADA -> INICIADA): continuar   # cancelada agora
        se conta em_carencia:
            transacao:
                conta.estado = em_eliminacao
                gravar expurgo_categoria(pendente) conforme resolver_destino_por_categoria(conta)
                gravar reserva_identificador(hmac(conta.email), liberar_em = agora + QUARENTENA)
                                                    # antes de qualquer categoria: depois o e-mail nao existe mais
        para cada categoria pendente ou bloqueada:
            encerrar licenca que uma execucao anterior deixou aberta (topico 04)
            lic = autorizar_descarte("encerramento", (conta.id, categoria), itens(categoria), "encerramento")
            executar(categoria, lic.permitidos)     # propaga a derivados e terceiros (topico 07); idempotente
            exigir confirmacao(categoria); encerrar_licenca(lic, executada)
            categoria.estado = (lic tem bloqueados ? bloqueada : confirmada)   # so o escopo suspenso espera
        se toda categoria confirmada:
            transacao: gravar lapide(conta, retidos); conta.estado = eliminada
            registro.concluir(conta.ordem_id, este_sistema, agora)
            emitir_evidencia(conta)

# Depois de um restore, reaplicar_eliminacoes (topico 11) devolve a carencia, refaz a eliminacao com reserva e
# lapide, ou alinha a cancelada, antes de a aplicacao subir. Eliminacao indevida: anular a ordem e reinserir.

# Referencias a conta fora de uso: sempre via marcador
exibir_autor(conteudo):
    estado = conta(conteudo.autor).estado
    se estado = eliminada ou em_eliminacao: retornar "usuario removido"
    se estado = em_carencia: retornar "usuario indisponivel"
    senao: retornar perfil_publico(conteudo.autor)
```

Encerramento de cliente organizacional:

```text
encerrar_tenant(tenant, motivo):
    t0: contrato termina -> tenant.estado = devolucao   # leitura e exportacao liberadas
        janela = 30 dias (contratual)
    exportar(tenant) -> pacote + manifesto{tabelas, contagens, checksums}
        entrega autenticada, link com validade, cifrado
    fim da janela ou confirmacao de recebimento -> estado = somente_leitura(5 dias)
    proprietario_verificado confirma eliminacao
    executar expurgo do tenant (mesmo job e mesma ordem no registro, escopo = tenant)
        chave do tenant: segregar o que tem obrigacao de guarda e destruir (topico 07, regras 26 a 29)
    emitir certificado{escopo, datas, sistemas, retidos, expiracao_backups}
```

## Referências

**Livros**

- Nishant Bhajaria, *Data Privacy: A Runbook for Engineers*, cap. 7 (Data deletion: exclusão em nível de conta, tooling, escala, propriedade) — https://livebook.manning.com/book/data-privacy/chapter-7 — embasa: tratamento da exclusão de conta como sistema distribuído a automatizar e dar dono. Aberta apenas a prévia com a estrutura do capítulo (não aberto: citado por conhecimento consolidado no detalhe do texto); as regras correspondentes estão confirmadas pelas fontes abertas abaixo.

**Artigos/papers**

- GDPR, art. 28 (texto do regulamento, versão consolidada) — https://gdpr-text.com/pt/read/article-28 — embasa: devolução ou eliminação ao fim do serviço, à escolha do controlador, eliminação das cópias salvo obrigação legal de guarda, e dever de fornecer informação e permitir auditoria (28(3)(g) e (h)).

**Blogs**

- Nenhum.

**Sites/guias de referência**

- Documentação pública de plataforma de colaboração sobre exclusão de conta (Atlassian) — https://support.atlassian.com/atlassian-account/docs/delete-your-atlassian-account/ — embasa: carência de 14 dias com estado desativado visível, reversão por login, marcador de "usuário removido", conteúdo criado que permanece, eliminação de dados pessoais em até 30 dias e exceções de retenção (compra, registro da exclusão, litígio).
- Documentação pública de plataforma de criação de aplicações (Lovable) — https://docs.lovable.dev/introduction/delete-account — embasa: carência de 30 dias com cancelamento por novo login, transferência de propriedade de espaços e projetos antes da eliminação, cobrança que continua até cancelamento e liberação do nome de usuário só ao fim da janela.
- Documentação pública de plataforma de gestão de acesso privilegiado (Delinea), offboarding de tenant — https://docs.delinea.com/online-help/delinea-platform/offboarding/offboarding.htm — embasa: janela de 30 dias para exportar ao fim do contrato, estado "agendado para eliminação", eliminação solicitada pelo proprietário verificado do tenant, prazo operacional de 14 a 21 dias úteis e irreversibilidade; a página não descreve devolução assistida nem certificado, o que justifica tratá-los como cláusulas contratuais a definir.
