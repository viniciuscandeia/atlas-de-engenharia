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

**Lápide (tombstone).** Registro mínimo que sobrevive à eliminação: identificador interno que nunca será reutilizado, data e motivo do encerramento, referência à política aplicada, hash do identificador externo para impedir reuso e para responder a consultas posteriores. Não contém dado pessoal em claro.

**Por que existe.** Sem desenho explícito, o encerramento falha de quatro modos: carência longa demais (retém dado sem finalidade), exclusão imediata sem volta (arrependimento vira perda irrecuperável), eliminação parcial (dado esquecido em réplicas, caches, índices, backups, logs) e quebra de integridade (referências órfãs, identificadores reaproveitados que dão acesso a dados alheios).

## Regras

1. **DEVE** modelar o encerramento como máquina de estados persistida com transições, datas-limite e ator responsável, e não como flag booleana. Porque: prazos, reativação e auditoria dependem de saber em que estado e desde quando.
2. **DEVE** exigir reautenticação e confirmação explícita para solicitar eliminação, e notificar todos os canais de contato conhecidos sobre o pedido e a data final. Porque: protege contra sequestro de sessão e permite arrependimento informado.
3. **DEVE** definir carência com prazo fixo e curto, publicado ao titular (ordem de grandeza de 14 a 30 dias na prática de mercado), e aplicar o dado "fora de uso" durante ela: sem novo processamento, sem marketing, sem exibição a terceiros. Porque: a carência é conveniência para o titular, não nova finalidade para a plataforma.
4. **DEVE** permitir cancelar a eliminação durante a carência com uma ação simples, tipicamente um novo login autenticado, restaurando o estado anterior integralmente. Porque: carência sem reversão fácil não cumpre seu propósito.
5. **DEVE** classificar, por categoria de dado, uma destas saídas: eliminar, anonimizar de forma irreversível ou reter com base legal e prazo. A classificação vem do inventário e da política de retenção, não do código do fluxo ([02](./02-inventario-e-classificacao-de-dados.md), [03](./03-politica-de-retencao.md)). Porque: o fluxo de encerramento só executa decisões já tomadas.
6. **DEVE** reter apenas o mínimo exigido por obrigação (fiscal, contábil, antifraude, prova em litígio) em armazenamento segregado, com acesso restrito, finalidade única e prazo de expurgo próprio. Porque: retenção obrigatória não autoriza manter o perfil completo; ver [04](./04-retencao-legal-e-suspensao-de-descarte.md).
7. **DEVE** verificar suspensão de descarte (retenção legal ativa) antes de iniciar a eliminação e registrar a exceção na lápide. Porque: eliminar dado sob ordem de preservação gera responsabilidade.
8. **DEVE** propagar a eliminação a todas as cópias derivadas: réplicas, caches, índices de busca, armazenamento de objetos, filas, data warehouse, exportações, ambientes não produtivos e terceiros operadores ([07](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md)). Porque: eliminação parcial equivale a não eliminar.
9. **DEVE** tratar backups por ciclo de expiração declarado: o dado fica inacessível a uso e não pode ser restaurado para produção sem reaplicar a lista de eliminações pendentes; some quando o backup expira ([10](./10-estrategia-de-backup.md)). Porque: apagar seletivamente em backup imutável é inviável; o que se exige é colocar o dado fora de uso e comunicar o prazo.
10. **DEVE** manter um registro de eliminações (ledger) consultável pelo processo de restauração, e reaplicá-lo após qualquer restore. Porque: sem isso um restore ressuscita contas eliminadas.
11. **DEVE** nunca reutilizar identificadores internos de contas eliminadas (chaves, nomes de usuário internos, números de conta). Porque: reuso faz referências antigas (links, permissões, registros em sistemas terceiros) apontarem para outra pessoa.
12. **DEVE** decidir, para identificadores públicos reservados (nome de usuário, e-mail, domínio, URL), uma política explícita: reserva por período de quarentena e depois liberação, ou reserva permanente do hash. Porque: liberação imediata permite personificação e captura de mensagens destinadas ao antigo titular.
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
| Identificador público (nome de usuário, e-mail) | Quarentena por prazo, depois liberar, ou reservar o hash em definitivo | Se o identificador é usado por terceiros para autenticar ou assinar: reserva permanente |
| Identificador interno | Nunca reutilizar | Sem exceção |
| Cliente organizacional encerra contrato | Janela de exportação, estado somente leitura, confirmação do proprietário, eliminação, certificado | Se o cliente não responde: aplicar a opção contratual padrão (devolver ou eliminar) após aviso formal |
| Cliente escolhe devolução | Exportar em formato aberto com manifesto, só eliminar após confirmação de recebimento ou prazo contratual | Se o volume é muito grande: entrega por meio físico ou transferência assistida |
| Conta inativa sem obrigação pendente | Aviso em múltiplos canais, prazo, encerramento pelo fluxo padrão | Se há saldo ou obrigação: manter com acesso restrito e revisão periódica |
| Restauração de backup | Reaplicar o ledger de eliminações antes de expor os dados | Sem ledger: não restaurar para produção |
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
- [ ] Ledger de eliminações integrado ao processo de restauração de backup.
- [ ] Conteúdo da evidência de descarte e quem a recebe.

**Ao revisar**

- [ ] O pedido exige reautenticação e notifica todos os canais?
- [ ] Durante a carência o dado está de fato fora de uso (cobrança, e-mails, indexação pública, jobs)?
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
| Nome de usuário liberado no mesmo dia da eliminação | Quarentena ou reserva do hash |
| Registros com `owner_id` apontando para conta inexistente | Marcador de conta removida e verificação de integridade no expurgo |
| Restore de backup traz de volta contas eliminadas | Ledger de eliminações aplicado após todo restore |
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
  pedido_em         TIMESTAMP,
  elimina_apos      TIMESTAMP,                  -- pedido_em + carencia
  motivo_bloqueio   TEXT                        -- retencao_legal|transferencia_pendente|NULL
);

CREATE TABLE lapide (
  conta_id          BIGINT PRIMARY KEY,         -- id interno preservado
  hash_id_externo   BYTEA NOT NULL,             -- hash salgado de e-mail/usuário
  eliminada_em      TIMESTAMP NOT NULL,
  politica_versao   TEXT NOT NULL,
  retidos           JSON NOT NULL,              -- [{categoria, base, expurgo_em}]
  evidencia_ref     TEXT NOT NULL
);

CREATE TABLE reserva_identificador (
  hash_id_externo   BYTEA PRIMARY KEY,
  liberar_em        TIMESTAMP                   -- NULL = reserva permanente
);
```

```text
solicitar_encerramento(conta, ator):
    exigir reautenticacao(ator)
    se conta.estado != ativa e != desativada: erro
    para cada recurso onde conta eh unica proprietaria e ha outros membros:
        exigir transferir_ou_decidir(recurso)       # bloqueia ate resolver
    conta.estado = em_carencia
    conta.elimina_apos = agora + CARENCIA           # prazo fixo e publicado
    revogar sessoes e tokens; pausar cobranca nova, notificacoes, indexacao
    notificar todos os canais(conta, elimina_apos)

cancelar_encerramento(conta):                       # login autenticado ate elimina_apos
    se agora < conta.elimina_apos:
        conta.estado = ativa; limpar elimina_apos
        notificar(conta)

job_expurgo():                                      # idempotente, em lotes
    para cada conta com estado = em_carencia e elimina_apos <= agora:
        se existe suspensao_ativa(conta): registrar(motivo_bloqueio); continuar
        conta.estado = em_eliminacao
        plano = resolver_destino_por_categoria(conta)   # eliminar|anonimizar|reter
        para cada categoria em plano:
            executar(categoria)                         # propaga a derivados e terceiros
            exigir confirmacao(categoria)
        reservar_identificador(hash(conta.email), liberar_em = agora + QUARENTENA)
        gravar lapide(conta, retidos = plano.retidos)
        registrar_no_ledger_de_eliminacoes(conta.id)    # usado por todo restore
        conta.estado = eliminada
        emitir_evidencia(conta)

# Referencias a conta eliminada: sempre via marcador
exibir_autor(conteudo):
    se conta(conteudo.autor).estado == eliminada: retornar "usuario removido"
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
    executar expurgo do tenant (mesmo job, escopo = tenant)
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
