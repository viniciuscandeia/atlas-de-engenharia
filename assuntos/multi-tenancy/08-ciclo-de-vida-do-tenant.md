---
assunto: multi-tenancy
topico: ciclo-de-vida-do-tenant
resumo: "Estados e transições de um tenant (cadastro, provisionamento, ativação, teste, mudança de plano, suspensão, encerramento, remoção) e operações por tenant sobre os dados: exportar, restaurar, clonar e apagar com verificação."
quando_ler: "ao projetar o onboarding automatizado, a suspensão por inadimplência, a mudança de plano, o encerramento de contrato, a restauração ou exportação de um único tenant, ou a criação de tenants de teste e demonstração"
relacionados: [multi-tenancy/01-fundamentos-e-modelos-de-tenancy, multi-tenancy/02-modelos-de-isolamento-de-dados, multi-tenancy/06-quotas-por-tenant, multi-tenancy/07-posicionamento-e-roteamento-de-tenants, multi-tenancy/09-evolucao-de-schema-e-versoes-entre-tenants, multi-tenancy/10-configuracao-e-personalizacao-por-tenant, multi-tenancy/11-observabilidade-e-medicao-por-tenant, multi-tenancy/12-criptografia-e-conformidade-por-tenant]
---
# Ciclo de vida do tenant: provisionamento, suspensão e encerramento

## Conceitos

**Tenant** é a unidade de cliente cujos dados, configuração e consumo o sistema isola (ver [fundamentos](./01-fundamentos-e-modelos-de-tenancy.md)). O **ciclo de vida** é o conjunto de estados pelos quais o tenant passa e das operações que o movem entre eles. Ele existe porque o tenant não é uma linha de cadastro: é um conjunto de recursos (registros, usuários administradores, infraestrutura dedicada ou fatias de infraestrutura compartilhada, domínios, cobrança, chaves, entradas em cache, índices de busca, arquivos) que precisa nascer completo, funcionar, ser restringido sem perda e, no fim, desaparecer por inteiro.

**Plano de controle e plano de dados.** O plano de dados atende as requisições de negócio dos tenants. O plano de controle executa tarefas administrativas entre tenants: provisionar, configurar, mudar de plano, suspender, mover, encerrar. Todo ciclo de vida automatizado vive no plano de controle, que deve ser isolado do plano de dados (recursos, rede, permissões) porque é um sistema altamente privilegiado e, se cair, impede onboarding, suspensão em incidente de segurança e cobrança. Com poucos tenants (ordem de dezenas) um processo manual documentado e roteirizado pode bastar; com onboarding self-service o plano de controle é necessário desde o início.

**Dois ciclos de vida distintos.** O estado **comercial** (assinatura, plano, pagamento, contrato) e o estado **técnico** (recursos existem, acesso liberado, dados retidos) são atualizados por sistemas diferentes, em momentos diferentes, e não coincidem em todo instante. Tratá-los como um só gera tenants ativos sem contrato ou contratos pagos sem tenant.

**Estados canônicos do tenant (modelo mental).**

| Estado técnico | Significado | Acesso de usuários | Dados |
|---|---|---|---|
| `pendente` | Cadastro recebido, ainda sem recursos | Nenhum | Apenas registro de controle |
| `provisionando` | Fluxo de criação em andamento (pode falhar parcialmente) | Nenhum | Parciais |
| `falhou` | Passo essencial da criação esgotou as tentativas; aguarda retomada ou compensação | Nenhum | Parciais |
| `ativo` | Operação normal conforme plano e quotas | Pleno | Íntegros |
| `restrito` | Carência/inadimplência: funcionalidades limitadas, aviso ao tenant | Parcial (ex.: leitura, exportação, administrador) | Íntegros |
| `suspenso` | Temporário, reversível: bloqueia atividade nova, preserva dados | Bloqueado, exceto administração, exportação e suporte | Íntegros, cobrança de custo mínimo |
| `migrando` | Em movimentação entre infraestruturas ou mudança de plano com troca de recursos | Como `ativo`, com pausa curta de escrita no corte | Em cópia |
| `encerrando` | Cancelamento efetivado; período de retenção corre; ainda tem volta | Somente exportação | Retidos até o fim do prazo |
| `removendo` | Prazo vencido e remoção iniciada; não tem volta | Nenhum | Em remoção |
| `removido` | Dados e recursos apagados e verificados | Nenhum | Só registros comerciais/auditoria exigidos |

Este é o conjunto único da pasta: a borda, o roteador, os consumidores e o plano de controle usam os mesmos nomes. Teste, demonstração e interno são **tipo** de tenant, não estado.

O que cada estado permite (ponto de partida; o contrato pode ajustar, e estado ausente da tabela nega tudo):

| Estado | Leitura | Escrita | Exportação | Administração | Jobs e consumidores | Integrações de saída |
|---|---|---|---|---|---|---|
| `pendente`, `provisionando`, `falhou` | não | não | não | não | não | não |
| `ativo`, `migrando` | sim | sim | sim | sim | sim | sim |
| `restrito` | sim | não | sim | sim | só manutenção | pausadas |
| `suspenso` | não | não | sim, pelo administrador | só cobrança e exportação | não | não |
| `encerrando` | não | não | sim, pelo administrador | só exportação e reativação | não | não |
| `removendo`, `removido` | não | não | não | não | não | não |

Bloqueio por comprometimento é uma marca à parte, consultada antes da tabela: nega tudo em qualquer estado, inclusive durante uma migração, e um pagamento não o desfaz.

Transições legais formam um grafo pequeno e explícito: `pendente → provisionando → ativo`; `ativo ↔ restrito ↔ suspenso`; `ativo ↔ suspenso`; `ativo ↔ migrando`; `ativo|restrito|suspenso → encerrando → removendo → removido`; `encerrando → ativo` (reativação dentro da retenção, se o produto a permitir); `provisionando → falhou → provisionando|removendo`. `encerrando → ativo` e `encerrando → removendo` disputam a mesma decisão atômica: só uma vence, e de `removendo` não se volta. Técnica de implementar máquinas de estado é tratada em [concorrência e estado](../concorrencia-e-estado/); aqui vale o conteúdo do grafo, não o mecanismo.

**Suspensão difere de encerramento.** Suspensão é temporária e reversível, preserva tudo; encerramento é o caminho que termina em remoção. Um tenant suspenso por muito tempo pode ser encerrado, mas isso é uma transição nova, não um efeito colateral.

**Provisionamento como fluxo de várias etapas.** Criar um tenant envolve passos que cruzam sistemas: registrar o tenant, criar o administrador no provedor de identidade, criar recursos de dados (linha de controle, esquema, banco ou conta dedicada), configurar roteamento e domínio, aplicar políticas de isolamento, carregar dados e configuração iniciais, criar conta de cobrança, notificar. Os passos são de longa duração, chamam sistemas externos, e qualquer um pode falhar depois de outros terem sucesso. Execução durável e sagas como técnica estão em [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/) e [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/); aqui está o que é específico do tenant.

**Operações por tenant sobre os dados.** Exportação completa, portabilidade, restauração isolada, clonagem para teste e remoção verificável são operações cuja dificuldade depende do [modelo de isolamento](./02-modelos-de-isolamento-de-dados.md): são triviais quando a fronteira do tenant coincide com uma unidade física (banco ou conta dedicados) e caras quando o tenant é apenas uma coluna em tabelas compartilhadas.

**Tenants especiais.** Tenants de **teste/trial** (clientes avaliando), de **demonstração** (vendas, treinamento) e **internos** (a própria operação, canários de qualidade) usam o mesmo ciclo de vida com limites, expiração e marcação própria, e não devem poluir métricas de negócio nem receber dados reais.

## Regras

1. **DEVE** modelar o estado do tenant como dado explícito e versionado no plano de controle, com conjunto fechado de estados e transições permitidas validadas no servidor. Porque: estado implícito (ex.: "existe o banco, então está ativo") não permite suspender, auditar nem recuperar de falha parcial.
2. **DEVE** separar o estado comercial do estado técnico e reconciliar os dois periodicamente. Porque: assinatura e tenant são atualizados por sistemas distintos, que enviam eventos duplicados, atrasados ou fora de ordem.
3. **DEVE** tornar cada passo do provisionamento idempotente, chaveado por um identificador de tenant e um identificador de operação gerados antes do início. Porque: o fluxo será reexecutado após falhas e não pode duplicar recursos nem falhar por "já existe".
4. **DEVE** registrar o progresso por passo (`pendente`, `feito`, `falhou`, tentativas, erro) numa tabela de execução do onboarding, de modo que a retomada continue do primeiro passo incompleto. Porque: sem registro não há como distinguir falha parcial de sucesso nem acompanhar o processo.
5. **DEVE** definir, para cada passo, a política de falha: repetir (erros transitórios), seguir adiante (passo não essencial, ex.: CRM, conta de cobrança, boas-vindas, com repetição em segundo plano), compensar (desfazer) ou abandonar para recuperação manual. Porque: nem toda falha deve derrubar o onboarding e nem toda falha pode ser ignorada.
6. **DEVE** manter o tenant em `provisionando` (sem acesso) até os passos essenciais terminarem e um teste de saúde do tenant (smoke test) passar. Porque: ativar tenant incompleto expõe erros ao cliente e pode violar isolamento.
7. **DEVE** automatizar o provisionamento por completo, inclusive quando o onboarding é interno e não self-service. Porque: processo manual gera inconsistência entre tenants e não escala.
8. **DEVE** tolerar eventos duplicados, atrasados e fora de ordem em toda transição disparada por sistema externo (cobrança, contrato), gravando o estado comercial só quando a versão do evento for maior que a última aplicada e deixando um reconciliador calcular o estado técnico a partir dele. Porque: processadores de cobrança e filas entregam "pelo menos uma vez".
9. **DEVE** definir, por estado, exatamente o que é permitido: leitura, escrita, administração, exportação, processamento em segundo plano, integrações, jobs agendados, envio de notificações, acesso de suporte. Porque: "suspenso" sem definição vira bloqueio total ou bloqueio nenhum.
10. **DEVE** aplicar o estado do tenant na borda e nos serviços (verificação de estado ao resolver o contexto, ver [resolução do tenant](./03-resolucao-e-propagacao-do-contexto-de-tenant.md)), e não só na interface. Porque: tokens, integrações e jobs já emitidos continuam funcionando se o bloqueio estiver só na tela.
11. **DEVE** preservar os dados do tenant ao suspender por inadimplência ou a pedido; apagar só por política de retenção ou obrigação legal. Porque: suspensão é reversível e a exclusão precipitada é irrecuperável.
12. **DEVE** manter trilha de auditoria de cada transição de estado (quem, quando, motivo, evento de origem), retida mesmo depois da remoção dos dados do tenant. Porque: disputas comerciais e investigações dependem dela.
13. **DEVE** reter, após a remoção, apenas o que contrato ou lei exigem (registros de cobrança, medição, direitos e auditoria), separados dos dados de carga de trabalho. Porque: apagar tudo prejudica obrigações fiscais, e reter tudo viola o pedido de apagamento. A política em si (prazos, soft delete, direitos do titular) está em [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/).
14. **DEVE** executar a remoção como fluxo inventariado: uma lista de todos os repositórios e integrações que guardam dados ou acessos do tenant (banco, cache, índice de busca, armazenamento de arquivos, filas e tópicos, logs e traces, métricas, data warehouse, cópias para análise, chaves de criptografia, domínios, identidade, cobrança, suporte, backups), cada um em uma classe: **remover e verificar**, **expira sozinho** (backup, log imutável: registrar a data) ou **reter** (cobrança, auditoria, medição: registrar base e prazo). Porque: dado esquecido em um repositório lateral é a causa típica de descumprimento de encerramento.
15. **DEVE** remover ou liberar o que referencia o tenant fora dos dados, como domínios personalizados e entradas de DNS, para evitar sequestro de subdomínio por registro pendente. Porque: registro apontando para recurso liberado pode ser tomado por terceiros.
16. **DEVE** verificar a remoção por job distinto do que apagou, com credencial só de leitura (contagem zero por identificador do tenant em cada repositório da classe remover, inexistência de recurso dedicado), e registrar a evidência. Porque: "o job terminou sem erro" não prova que não restou nada.
17. **DEVE** destruir a chave dedicada do tenant na remoção, quando ela existir, pelo procedimento de [chaves e criptografia por tenant](./12-criptografia-e-conformidade-por-tenant.md): só a obrigação de reter adia, e o que está retido é segregado antes. Porque: é o que torna ilegíveis backups e réplicas que não podem ser reescritos.
18. **DEVE** garantir que backups contendo dados de tenant encerrado expirem dentro de um prazo conhecido e comunicado, e que toda restauração reaplique o registro de eliminações antes de a aplicação subir. O registro fica fora do que se restaura e recebe a ordem de remoção antes de ela ser executada; ver [restore testado](../ciclo-de-vida-dos-dados/11-restore-testado.md). Porque: restaurar backup antigo ressuscita tenants apagados.
19. **DEVE** exigir que qualquer operação de exportação, restauração, clonagem ou remoção por tenant seja executada com o contexto do tenant correto e com autorização separada da de usuário comum. Porque: são as operações de maior risco de vazamento entre tenants.
20. **DEVERIA** distinguir mudança de plano que só altera direitos (quotas, funcionalidades) de mudança que altera infraestrutura (mover do pool para dedicado, trocar região), tratando só a segunda como operação de migração. Porque: a primeira é troca de configuração e deve ser imediata e reversível.
21. **DEVERIA** aplicar mudança de plano com efeito definido: elevação (upgrade) tem efeito imediato; redução (downgrade) verifica se o uso atual cabe nos limites do novo plano e define o que fazer com o excesso (bloquear nova criação, exigir ação do cliente, período de adequação) em vez de apagar dados. Porque: limites menores que o uso atual existem e apagar excedente é destrutivo. Ver [quotas por tenant](./06-quotas-por-tenant.md).
22. **DEVERIA** permitir que o tenant exporte seus dados em formato aberto e documentado a qualquer momento enquanto `ativo`, `restrito`, `suspenso` ou `encerrando`. Porque: portabilidade reduz disputa e é frequentemente exigida contratualmente.
23. **DEVERIA** carregar dados iniciais e configuração padrão a partir de um modelo versionado (plano → conjunto de configuração), aplicado de forma idempotente, e não por cópia manual de outro tenant. Porque: modelos versionados deixam todo tenant novo igual e auditável; ver [configuração por tenant](./10-configuracao-e-personalizacao-por-tenant.md).
24. **DEVERIA** limitar trials (tempo, volume, funcionalidades, desempenho), definir quem pode pedir um, como evitar abuso e como converter o trial em tenant pago sem recriar dados. Porque: sem limites o trial vira produção gratuita e sem caminho de conversão exige migração.
25. **DEVERIA** marcar tenants de teste, demonstração e internos com um tipo explícito, excluí-los de métricas de negócio e cobrança e expirá-los automaticamente. Porque: acumulam custo e distorcem indicadores.
26. **DEVERIA** gerar dados sintéticos ou anonimizados ao clonar um tenant para ambiente de teste, nunca copiar dados reais sem mascaramento e autorização. Porque: ambientes de teste têm controles mais frouxos.
27. **DEVERIA** emitir eventos de ciclo de vida (`tenant.provisionado`, `tenant.suspenso`, `tenant.reativado`, `tenant.encerrado`, `tenant.removido`) para que serviços donos de dados do tenant executem suas próprias etapas, com confirmação de cada assinante. Porque: o plano de controle não deve conhecer o interior de todos os serviços, mas precisa saber quando todos terminaram.
28. **DEVERIA** realizar o provisionamento fora do caminho da requisição do usuário, devolvendo imediatamente um identificador de operação e um estado consultável. Porque: o fluxo leva de segundos a minutos.
29. **DEVERIA** reconciliar periodicamente (job de varredura) tenants, recursos existentes e assinaturas, detectando recursos órfãos, tenants sem recursos e divergências comerciais/técnicas. Porque: falhas parciais não detectadas acumulam custo e risco.
30. **EVITAR** apagar dados no instante da suspensão ou do cancelamento sem decisão contratual ou legal. Porque: perde o direito de reativação, exportação e resolução de disputas.
31. **EVITAR** que o plano de controle e o plano de dados compartilhem a mesma infraestrutura e as mesmas credenciais. Porque: queda ou comprometimento de um derruba o outro, e o plano de controle costuma ter acesso a segredos de todos os tenants.
32. **EVITAR** usar a suspensão como mecanismo de contenção de recursos (noisy neighbor). Porque: contenção se resolve com limites e isolamento (ver [noisy neighbor](./05-noisy-neighbor.md)), não com mudança de estado comercial.
33. **EVITAR** provisionar tenants por script manual ou chamadas ad hoc. Porque: gera divergência de configuração entre tenants que só aparece na evolução de versões (ver [evolução de schema e versões](./09-evolucao-de-schema-e-versoes-entre-tenants.md)).
34. **EVITAR** reutilizar identificador de tenant removido. Porque: logs, filas, caches, backups e referências externas ainda podem apontar para o antigo e associar dados ao novo.
35. **DEVE** tratar a restauração de um tenant como operação sobre todo o inventário dele, com o tenant em `restrito`: (a) escolher entre substituir (apagar as linhas atuais do tenant na mesma transação da importação) e restaurar para um tenant novo e trocar; (b) reaplicar o registro de eliminações sobre o que voltou; (c) reconstruir ou invalidar índice de busca, cache e cópias analíticas; (d) reconciliar contadores de quota; (e) registrar o que não volta, como arquivos e eventos já entregues. Porque: banco em um instante e derivados em outro produzem referências a registros inexistentes, e o backup traz de volta o que já tinha sido eliminado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Menos de dezenas de tenants e sem self-service | Processo documentado e roteirizado, com registro central dos tenants | Construa plano de controle com provisionamento automatizado |
| Onboarding é self-service ou há centenas de tenants | Plano de controle com serviço de onboarding orquestrado e fluxo registrado por passo | Mantenha os scripts versionados como base futura |
| Passo de provisionamento falha por erro transitório | Repetir com recuo exponencial, mantendo o mesmo identificador de operação | Se persistir, marcar `falhou` e abrir recuperação manual |
| Passo falha e não é essencial (cobrança, CRM, e-mail) | Continuar o fluxo e repetir o passo em segundo plano com alerta | Se o passo é essencial ao isolamento ou ao acesso, não ativar |
| Falha parcial deixou recursos criados | Retomar do primeiro passo incompleto (idempotência) | Se o tenant não será mais criado, executar o inventário de remoção (compensação) |
| Compensar ou retomar? | Retomar quando o pedido continua válido e os passos são idempotentes | Compensar quando o pedido foi cancelado ou o estado ficou irrecuperável |
| Pagamento em atraso | `restrito` com aviso, depois `suspenso` após carência contratual | Se há obrigação de acesso (exportação, administrador, segurança), mantê-la mesmo suspenso |
| Suspensão por segurança (comprometimento) | Bloquear acesso imediatamente e preservar dados e evidências | Reativar só após revisão |
| Cancelamento pedido pelo cliente | `encerrando` com período de retenção e exportação disponível | Remoção imediata somente se contrato ou lei exigir |
| Plano muda apenas direitos | Atualizar configuração e quotas imediatamente | Se muda isolamento ou região, tratar como migração (ver [posicionamento e movimentação](./07-posicionamento-e-roteamento-de-tenants.md)) |
| Downgrade com uso acima do novo limite | Aplicar limite só a novos usos, avisar e dar prazo | Nunca apagar excedente automaticamente |
| Restaurar um tenant em banco/conta dedicados | Restaurar o ponto no tempo para um novo recurso e trocá-lo ou ler dele | Se só alguns registros se perderam, restaurar em paralelo e copiar apenas eles |
| Restaurar um tenant em esquema próprio | Restaurar o backup em instância lateral e copiar o esquema do tenant de volta | Se a ferramenta suporta restauração por esquema, use-a |
| Restaurar um tenant em tabelas compartilhadas (por coluna) | Restaurar backup completo em instância lateral, extrair as linhas do tenant e substituir as atuais em uma transação, com o tenant em `restrito`, seguindo a regra 35 | Manter exportações lógicas por tenant periódicas se a restauração individual for requisito (fechar contrato antes) |
| Exportar dados de um tenant | Usar caminho de exportação por tenant pelo plano de controle (consultas filtradas pelo tenant, arquivos e metadados) | Em modelo dedicado, copiar o recurso inteiro |
| Clonar tenant para teste | Clonar estrutura e configuração, popular com dados sintéticos ou mascarados | Cópia real só com autorização, isolamento e prazo de descarte |
| Tenant de demonstração | Provisionar a partir de modelo com dados sintéticos e redefinir periodicamente | Nunca reaproveitar tenant de cliente |
| Tenant de trial converte em pago | Promover o mesmo tenant (muda plano, limites, direitos) | Se o trial era em infraestrutura diferente, tratar como migração |
| Há backups que contêm dados do tenant removido | Destruir a chave do tenant na remoção, quando houver, e reaplicar o registro de eliminações em todo restore | Sem chave por tenant: declarar o prazo de expiração e reaplicar o registro em todo restore |

> Nota (posição minoritária): algumas fontes tratam o estado de assinatura e o do tenant como um único estado com mais valores. A posição dominante, adotada aqui, é separar os dois e reconciliar, porque as atualizações ocorrem em sistemas e momentos distintos. A fonte sobre onboarding de um guia de arquitetura SaaS de provedor de nuvem descreve ainda o serviço de tenant como dono do estado e do plano do tenant, separado dos usuários; isso é compatível com esta separação.

> Nota (posição minoritária): a recomendação de orquestração central (um serviço de onboarding que coordena todos os passos) tem como alternativa a coreografia por eventos de ciclo de vida, em que cada serviço reage por conta própria. A orquestração é dominante para provisionamento porque dá um lugar único para progresso, tentativas e compensação; a coreografia convém ao encerramento e à reação de serviços donos de dados.

## Checklist

**Ao planejar**

- [ ] Estados do tenant e transições permitidas escritos e fechados, com o que é permitido em cada estado.
- [ ] Estado comercial e estado técnico separados, com regra de reconciliação e de eventos duplicados/fora de ordem.
- [ ] Plano de controle isolado do plano de dados, com SLO próprio e acesso mínimo.
- [ ] Fluxo de provisionamento listado passo a passo, com política de falha (repetir, seguir, compensar, abandonar) por passo.
- [ ] Idempotência definida para cada passo (chave natural ou identificador de operação).
- [ ] Modelo de dados iniciais e configuração padrão por plano, versionado.
- [ ] Política de suspensão (gatilhos, carência, o que permanece disponível, avisos) e de reativação.
- [ ] Política de mudança de plano (upgrade, downgrade, excedente de uso, efeito imediato ou agendado).
- [ ] Inventário de todos os repositórios e integrações do tenant para exportação e remoção.
- [ ] Mecanismo de exportação e de restauração por tenant para cada modelo de isolamento usado, com RTO/RPO por tenant.
- [ ] Política de tenants de teste, demonstração e internos (tipo, expiração, exclusão de métricas).
- [ ] Prazo de retenção, prazo de expiração de backups e lista do que é mantido após a remoção.

**Ao revisar**

- [ ] Reexecutar o provisionamento do mesmo tenant não duplica nem falha.
- [ ] Interromper o provisionamento em cada passo deixa o tenant em estado consistente e recuperável.
- [ ] Tenant `provisionando` ou `falhou` não recebe tráfego de usuários.
- [ ] Estado `suspenso` é aplicado no servidor, inclusive para tokens emitidos, jobs e integrações.
- [ ] Dados permanecem íntegros após suspensão e reativação.
- [ ] Mudança de plano não apaga dados e respeita limites existentes.
- [ ] Exportação de um tenant não contém registros de outro (teste com dois tenants).
- [ ] Restauração de um tenant não altera outros tenants (teste com dois tenants), reaplica eliminações e refaz busca, cache, analítico e quotas.
- [ ] Encerramento percorre todo o inventário por classe (remover, expira, reter) e produz evidência por repositório, gerada por job distinto.
- [ ] Reativar no instante em que o prazo vence resulta em tenant ativo com dados ou em erro claro, nunca em tenant ativo sem dados.
- [ ] Domínios, registros DNS, chaves, identidades e contas externas do tenant foram liberados.
- [ ] Identificador do tenant removido não é reutilizável.
- [ ] Há reconciliação periódica e alerta para recursos órfãos.
- [ ] Todas as transições deixam registro de auditoria.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tenant "existe" quando há um banco ou schema, sem campo de estado | Introduzir estado explícito e máquina de transições no plano de controle |
| Provisionamento é um script linear sem registro de progresso | Tabela de execução por passo, idempotência e retomada |
| Falha no passo 4 deixa tenant meio criado e a nova tentativa falha com "já existe" | Passos idempotentes com chave de operação; criação como "garantir que existe" |
| Falha na criação da conta de cobrança cancela o onboarding inteiro | Repetir o passo em segundo plano; não bloquear a ativação, com alerta |
| Webhook de cobrança aplicado duas vezes reativa ou suspende o tenant errado | Gravar o estado comercial por versão do evento; reconciliador calcula o estado técnico |
| Suspensão só esconde o botão na interface | Verificação de estado na borda e nos serviços, revogação de tokens e bloqueio de jobs |
| Suspensão por inadimplência apaga dados após poucos dias | Estado `suspenso` com dados preservados; apagar só após o prazo contratual em `encerrando` |
| Tenant suspenso não consegue exportar seus dados | Manter exportação e acesso administrativo mínimo conforme contrato |
| Downgrade apaga o que excede o novo plano | Bloquear novos usos acima do limite e dar prazo |
| Encerramento remove só o banco e deixa cache, índice de busca, arquivos e logs | Inventário de repositórios e remoção verificada em cada um |
| Backups com dados do tenant removido ficam sem prazo | Expiração definida, destruição da chave do tenant e reaplicação do registro de eliminações em todo restore |
| Remoção declarada sem prova | Consultas de verificação independentes e evidência registrada |
| Identificador de tenant reaproveitado depois da remoção | Identificadores únicos e nunca reutilizáveis |
| DNS do tenant removido continua apontando para recurso liberado | Remover registros e domínios do tenant no encerramento |
| Restauração de um tenant em tabelas compartilhadas feita com `DELETE` e reimportação em passos soltos, com o tenant ativo | Restaurar em instância lateral, pôr o tenant em `restrito`, substituir as linhas em uma só transação e refazer os derivados (regra 35) |
| Tenant reativado perde os dados porque o job de remoção já estava agendado | Reativação e remoção disputam a mesma transição atômica; `removendo` não tem volta |
| Para restaurar um tenant, restaura-se o banco inteiro e todos perdem dados recentes | Restauração lateral e cópia seletiva; ou isolamento maior para tenants com esse requisito |
| Clone de produção para teste contém dados pessoais reais | Dados sintéticos ou mascarados; cópia real só com autorização e descarte |
| Tenants de demonstração e teste acumulados sem dono, em produção, contando nas métricas | Tipo de tenant, expiração automática, exclusão de métricas |
| Plano de controle roda na mesma infraestrutura e com as mesmas credenciais que os tenants | Isolar o plano de controle; credenciais mínimas e separadas |
| Processo manual de onboarding por ticket | Automação completa, com formulário/API e orquestração |

## Exemplo agnóstico

Esquema neutro do plano de controle e do fluxo de onboarding idempotente.

```text
Tabela tenant
  tenant_id          (id opaco, nunca reutilizado)
  chave_idempotencia (única: um pedido de onboarding, um tenant)
  tipo               (cliente | trial | demo | interno)
  plano              (id do plano)
  estado_tecnico     (pendente|provisionando|falhou|ativo|restrito|suspenso|migrando|encerrando|removendo|removido)
  bloqueio_seguranca (booleano; nega tudo e só a operação remove)
  versao_estado      (inteiro, incrementa a cada transição)
  estado_comercial   (pendente|ativo|carencia|suspenso|cancelado|expirado)
  versao_comercial   (versão do último evento comercial aplicado)
  expira_em          (para trial/demo; nulo se não expira)
  retencao_ate       (preenchido ao encerrar)
  ordem_id           (ordem de remoção no registro de eliminações)

Tabela execucao_passo
  tenant_id, operacao_id, passo, estado(pendente|feito|falhou), tentativas, erro, atualizado_em
  chave única (tenant_id, operacao_id, passo)

Tabela transicao_auditoria
  tenant_id, de, para, motivo, origem (evento/usuario), em

Tabela item_remocao
  tenant_id, repositorio, classe(remover|expira|reter), estado(pendente|removido|confirmado|bloqueado), evidencia, data_limite
```

```text
funcao provisionar(pedido):                          # repetível: reentrega e retomada passam por aqui
    # a unicidade da chave decide a corrida entre entregas simultâneas
    tenant_id   = obter_ou_criar_tenant(chave_idempotencia = pedido.chave_idempotencia)   # nasce 'pendente'
    operacao_id = pedido.chave_idempotencia
    concessao = adquirir_concessao(tenant_id, validade)       # renovada durante o fluxo; perdida, o fluxo para
    se nao obteve: retornar 'em andamento'
    transicionar(tenant_id, {pendente, falhou} -> provisionando)
    se estado(tenant_id) != provisionando: retornar estado(tenant_id)   # já ativo, encerrando...: nada a criar
    passos = [
      ('registro_identidade',   essencial,     garantir_admin),
      ('recursos_de_dados',     essencial,     garantir_recursos_conforme_isolamento),
      ('roteamento_e_dominio',  essencial,     garantir_rotas),
      ('politicas_isolamento',  essencial,     garantir_politicas),
      ('dados_iniciais',        essencial,     aplicar_modelo(plano, versao_modelo)),
      ('conta_cobranca',        nao_essencial, garantir_conta),
      ('crm_e_boas_vindas',     nao_essencial, notificar),
    ]
    para cada (nome, criticidade, acao) em passos:
        se execucao_passo(tenant_id, operacao_id, nome).estado == 'feito': continue
        tentar com recuo exponencial:
            # 'garantir' = criar se ausente, em uma operação atômica no destino, com nome derivado do tenant_id
            acao(tenant_id, chave = (operacao_id, nome))
            marcar_feito(tenant_id, operacao_id, nome)
        se esgotou tentativas:
            se criticidade == essencial:
                transicionar(tenant_id, {provisionando} -> falhou)
                alertar_operacao(tenant_id, nome); retornar
            senão:
                agendar_repeticao_em_segundo_plano(tenant_id, nome); continuar
    se smoke_test(tenant_id) falha:
        transicionar(tenant_id, {provisionando} -> falhou); retornar
    transicionar(tenant_id, {provisionando} -> ativo)

funcao transicionar(tenant_id, de, para, motivo, campos):    # devolve se esta chamada fez a transição
    exigir (d, para) em TRANSICOES_PERMITIDAS para cada d em de
    transacao:
        atualizar tenant set estado_tecnico=para, versao_estado=versao_estado+1, campos
            onde tenant_id=... e estado_tecnico em de
        se 0 linhas afetadas: retornar falso
        gravar transicao_auditoria
        gravar em tabela_de_saida 'tenant.<para>' com versao_estado    # publicado depois, ao menos uma vez
    retornar verdadeiro

funcao aplicar_evento_comercial(evento):             # duplicado, atrasado ou fora de ordem: 0 linhas
    atualizar tenant set estado_comercial=evento.estado, versao_comercial=evento.versao
        onde tenant_id=... e versao_comercial < evento.versao
    reconciliar(evento.tenant_id)

funcao reconciliar(tenant_id):                       # também roda em varredura periódica
    t = ler tenant
    se t.estado_tecnico nao em {ativo, restrito, suspenso}: retornar     # migração e encerramento terminam antes
    se t.estado_comercial == cancelado: solicitar_encerramento(tenant_id, 'cancelamento'); retornar
    desejado = t.bloqueio_seguranca ? suspenso : estado_tecnico_para(t.estado_comercial)
    se desejado != t.estado_tecnico: transicionar(tenant_id, {t.estado_tecnico} -> desejado, 'reconciliação')
```

Encerramento. `registro` é o registro de eliminações de [restore testado](../ciclo-de-vida-dos-dados/11-restore-testado.md) e `autorizar_descarte` é a licença de [retenção legal](../ciclo-de-vida-dos-dados/04-retencao-legal-e-suspensao-de-descarte.md); os dois ficam fora do banco do plano de controle. O fluxo de devolução dos dados ao cliente está em [encerramento de conta](../ciclo-de-vida-dos-dados/16-encerramento-de-conta-e-devolucao-de-dados.md).

```text
funcao solicitar_encerramento(tenant_id, motivo):
    ok = transicionar(tenant_id, {ativo, restrito, suspenso} -> encerrando, motivo,
                      retencao_ate = agora + RETENCAO, ordem_id = novo_id())
    se ok: registro.garantir_ordem(ordem_id, escopo = tenant_id, AGENDADA, efetiva_em = retencao_ate)
           # queda entre os dois: o job abaixo garante a ordem que faltar

funcao reativar(tenant_id):                          # só dentro da retenção; chamada pelo evento comercial de volta
    se t.estado_comercial == cancelado: erro          # senão o reconciliador encerraria de novo
    registro.garantir_ordem(t.ordem_id, tenant_id, AGENDADA, t.retencao_ate)      # caso o pedido tenha caído antes
    se nao registro.transitar(t.ordem_id, AGENDADA -> ANULADA): erro 'remoção já iniciada'
    alinhar_anulada(tenant_id)

funcao alinhar_anulada(tenant_id):                   # repetível; o job a chama se reativar caiu no meio
    transicionar(tenant_id, {encerrando} -> ativo, 'reativação', retencao_ate = nulo, ordem_id = nulo)
    reconciliar(tenant_id)

job remover():                                       # retoma o que faltou; nunca volta atrás
    para cada t em encerrando: registro.garantir_ordem(t.ordem_id, t.tenant_id, AGENDADA, t.retencao_ate)
    para cada t em encerrando com retencao_ate <= agora, ou em removendo:
        o = registro.ordem(t.ordem_id)
        se o.estado == ANULADA:
            se t em encerrando: alinhar_anulada(t.tenant_id)
            senao: parar e alertar a operação               # anulada depois de iniciada: restauração parcial
            continuar
        # a única decisão: quem perde esta transição não apaga nada
        se o.estado == AGENDADA e nao registro.transitar(o, AGENDADA -> INICIADA): continuar
        transicionar(t.tenant_id, {encerrando} -> removendo, 'retenção vencida')     # no-op na retomada
        garantir item_remocao para todo o INVENTARIO, com a classe de cada repositório
        para cada item da classe remover ainda pendente ou bloqueado:
            encerrar a licença que uma execução anterior deixou aberta
            lic = autorizar_descarte(item.repositorio, t.ordem_id, itens do tenant)
            repositorio.remover(t.tenant_id, lic.permitidos); encerrar_licenca(lic)
            item.estado = (lic tem bloqueados ? bloqueado : removido)       # suspensão segura só o que ela cobre
        para cada item da classe expira: gravar data_limite                 # backup, log imutável
        para cada item da classe reter: gravar base e data_limite           # cobrança, auditoria, medição
        encerrar_chaves(o, t.tenant_id)              # tópico 12: segrega o retido, desabilita, destrói
        liberar_dominios_e_dns(t.tenant_id)

job verificar_remocao():                             # outro processo, credencial só de leitura
    para cada t em removendo com todos os itens da classe remover em removido ou confirmado:
        para cada item da classe remover:
            n = contar(item.repositorio, t.tenant_id); gravar evidencia(n)
            item.estado = (n == 0 ? confirmado : pendente)                  # sobrou: o job remover refaz
        se todos confirmados e chave destruída ou inexistente:
            registro.concluir(t.ordem_id, 'tenant', agora)                  # base da reaplicação após restore
            transicionar(t.tenant_id, {removendo} -> removido)              # tenant_id fica reservado
```

Depois de restaurar o banco do plano de controle ou o de dados, a aplicação só sobe quando o registro de eliminações foi reaplicado: ordem iniciada ou concluída refaz a remoção, ordem agendada devolve o tenant a `encerrando`, ordem anulada não apaga nada.

Restauração isolada por modelo de isolamento (resumo):

```text
banco/conta dedicados:   restaurar ponto no tempo -> NOVO recurso
                         paralelo:  tenant le o antigo, somente leitura, descarte em prazo definido
                         no lugar:  tenant offline -> restaurar novo -> trocar -> online
esquema por tenant:      restaurar backup em instancia lateral -> copiar o esquema do tenant de volta
tabelas compartilhadas:  restaurar backup completo em instancia lateral
                         -> extrair linhas WHERE tenant_id = X (ordem por dependencias)
                         -> tenant em 'restrito' -> em uma transacao: apagar as linhas atuais do tenant e importar
                         -> validar contagens
                         (alternativas: restaurar para um tenant novo e trocar; exportacoes logicas agendadas)
todos os modelos:        reaplicar o registro de eliminacoes -> refazer busca, cache e analitico
                         -> reconciliar quotas -> registrar o que nao volta -> tenant 'ativo'
```

## Referências

**Livros**

- Tod Golding, *Building Multi-Tenant SaaS Architectures* (O'Reilly, 2024), cap. 4 "Onboarding and Identity" e cap. 5 "Tenant Management" (não aberto: citado por conhecimento consolidado) — embasa: onboarding como processo automatizado e do plano de controle, estado e atributos do tenant geridos por serviço próprio, separação entre onboarding, identidade e plano de controle. Confirmado em fonte aberta: https://docs.aws.amazon.com/wellarchitected/latest/saas-lens/operate.html (OPS 3).

**Artigos/papers**

- (nenhum aberto: o mínimo de três tipos é atendido por livro, blog e sites/guias)

**Blogs**

- Bytebase, "Multi-Tenant Database Architecture Patterns Explained" — https://www.bytebase.com/blog/multi-tenant-database-architecture-patterns-explained/ — embasa: criação de esquema ou banco por tenant, registro central de tenants e aumento de complexidade de backup/restauração com esquemas separados.

**Sites/guias de referência**

- Microsoft Learn, Azure Architecture Center, "Tenant life cycle considerations in a multitenant solution" — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/tenant-life-cycle — embasa: trial, onboarding, separação entre estado comercial e técnico, suspensão/reativação, encerramento, retenção, registros comerciais, mover/mesclar/dividir tenants, tolerância a eventos duplicados e fora de ordem.
- Microsoft Learn, Azure Architecture Center, "Considerations for multitenant control planes" — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/control-planes — embasa: plano de controle, orquestração de operações de longa duração com política de falha por passo, componentes compartilhados, remoção de domínio no offboarding, condições de corrida entre onboarding e offboarding, isolamento do plano de controle.
- AWS Well-Architected Framework, SaaS Lens, "Operate" (SaaS OPS 3: How are new tenants onboarded to your system?) — https://docs.aws.amazon.com/wellarchitected/latest/saas-lens/operate.html — embasa: onboarding automatizado mesmo quando interno, serviço de registro orquestrando criação de administrador, tenant, conta de cobrança e infraestrutura, estado e plano do tenant num serviço próprio.
- AWS Well-Architected Framework, SaaS Lens, SaaS OPS 3 (página de questão) — https://wa.aws.amazon.com/saas.question.OPS_3.en.html — embasa: processo único de onboarding, registro de progresso por passo, logs e métricas por tenant, smoke test ao final, falha de cobrança não derruba o onboarding.
- Microsoft Learn, "Restore a database in a multitenant SaaS app" (arquivado) — https://learn.microsoft.com/en-us/azure/azure-sql/database/saas-dbpertenant-restore-single-tenant?view=azuresql — embasa: restauração de tenant em recurso paralelo ou no lugar no modelo banco por tenant, e a limitação de restaurar de banco compartilhado para um único tenant.
