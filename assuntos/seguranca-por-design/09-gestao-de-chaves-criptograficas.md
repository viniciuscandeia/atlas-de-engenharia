---
assunto: seguranca-por-design
topico: gestao-de-chaves-criptograficas
resumo: "Ciclo de vida, hierarquia e cifragem em envelope de chaves criptográficas, rotação, módulos de hardware, chaves por cliente, destruição criptográfica, recuperação e auditoria."
quando_ler: "ao projetar cifragem de dados em repouso, chaves por cliente, rotação de chaves, destruição criptográfica de dados ou ao decidir onde uma chave mestra vive"
relacionados: [seguranca-por-design/08-criptografia-aplicada, seguranca-por-design/10-gestao-de-segredos, seguranca-por-design/11-menor-privilegio-e-isolamento, seguranca-por-design/12-seguranca-da-camada-de-dados, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, seguranca-por-design/17-gestao-de-vulnerabilidades-e-resposta-a-incidentes, seguranca-por-design/19-privacidade-por-design, multi-tenancy, ciclo-de-vida-dos-dados]
---
# Gestão de chaves criptográficas

## Conceitos

**Chave criptográfica** é o único segredo de que depende a proteção dos dados: o algoritmo é público, a chave não. Gestão de chaves é tudo que acontece com a chave fora do cálculo criptográfico: gerar, distribuir, guardar, usar, rotacionar, revogar, recuperar e destruir. A maioria dos incidentes criptográficos reais vem daí, não da quebra do algoritmo. A escolha de algoritmo, modo e tamanho está em [Criptografia aplicada](./08-criptografia-aplicada.md). Credenciais de serviço, tokens e senhas de banco não são chaves criptográficas e seguem [Gestão de segredos](./10-gestao-de-segredos.md).

**Ciclo de vida.** Estados normativos de uma chave:

| Estado | Significado |
|---|---|
| Pré-ativação | Gerada, ainda não usada para proteger dados. |
| Ativa | Pode proteger dados novos (cifrar, assinar) e processar dados existentes (decifrar, verificar). |
| Suspensa ou desativada | Não protege dados novos; ainda decifra ou verifica o que já existe. |
| Comprometida | Material exposto ou suspeito de exposição. Não deve proteger nada novo. |
| Destruída | Material apagado de todos os lugares. Dados cifrados sob ela são irrecuperáveis. |

**Período criptográfico (cryptoperiod).** Intervalo em que uma chave pode ser usada para proteger dados (originador) e depois só para processá-los (destinatário). É definido por análise de risco: volume de dados sob a chave, sensibilidade, exposição, custo de troca. Chaves que cifram dados diretamente têm período curto ou limite por volume; chaves que apenas embrulham outras chaves são usadas raramente e toleram período longo.

**Hierarquia de chaves e cifragem em envelope.** Padrão dominante:

- **Chave de dados (DEK)**: cifra o dado. Gerada localmente, uma por objeto, registro, arquivo ou lote. Armazenada junto ao dado, sempre embrulhada.
- **Chave de cifragem de chaves (KEK)**: cifra (embrulha) DEKs. Fica em um serviço central de chaves e não sai dele; quem precisa de uma DEK pede ao serviço que a desembrulhe.
- **Chave raiz**: protege as KEKs. Fica dentro de um módulo de hardware ou em cerimônia offline com conhecimento dividido.

Leitura: obter dado cifrado e DEK embrulhada, pedir ao serviço que desembrulhe, decifrar localmente, descartar a DEK em claro. Escrita: gerar DEK, cifrar localmente, pedir ao serviço que embrulhe, gravar dado e DEK embrulhada, apagar a DEK em claro.

Por que é o padrão: (1) o dado em volume não trafega até o serviço de chaves, só a DEK (poucos bytes); (2) poucas KEKs governam muitas DEKs, então inventário, auditoria e controle de acesso se concentram em um ponto; (3) rotacionar a KEK custa reembrulhar chaves, não recifrar dados; (4) uma DEK por objeto limita o dano de uma DEK vazada a um objeto e evita esgotar a chave por volume; (5) permite chave por cliente e destruição seletiva.

**Raio de impacto.** Para cada chave pergunte: se vazar, o que o atacante decifra? Se for perdida ou destruída, o que fica ilegível? A hierarquia existe para que as duas respostas sejam pequenas nas chaves de baixo e que as de cima sejam raras de usar e muito protegidas.

**Módulo de segurança em hardware (HSM).** Dispositivo (ou serviço sobre dispositivos) que gera, guarda e usa chaves sem nunca expô-las em claro fora do seu limite; o chamador envia dados e recebe o resultado da operação. O que garante: material de chave não extraível por software comum, geração com fonte de aleatoriedade validada, resistência a violação física, certificação formal do módulo. O que não garante: que o chamador seja legítimo. Quem consegue autorizar chamadas ao módulo usa a chave tanto quanto o dono; o módulo protege o material, não o uso.

**Serviço de gestão de chaves (KMS).** Camada de software sobre módulos de hardware que oferece: criar chaves, política de acesso por chave (quem administra, quem usa, para qual operação), embrulhar e desembrulhar, versionamento, rotação, agendamento de destruição e registro de cada chamada.

**Versionamento de chave.** A mesma chave lógica (identificador estável) pode ter várias versões de material. Cifra-se com a versão corrente; decifra-se com a versão registrada no próprio texto cifrado ou na DEK embrulhada. Assim a rotação não quebra dados antigos nem exige mudança nos chamadores.

**Chave por cliente e chave trazida pelo cliente (BYOK).** Chave por cliente: cada cliente (tenant) tem sua própria KEK; as DEKs dele são embrulhadas por ela. Chave trazida/controlada pelo cliente: a KEK do cliente vive no serviço de chaves do próprio cliente (ou é importada), e o sistema recebe apenas permissão de uso. Revogar a permissão torna o dado do cliente ilegível. O isolamento de dados entre tenants em geral está em [Menor privilégio, isolamento e contenção](./11-menor-privilegio-e-isolamento.md) e em [multi-tenancy](../multi-tenancy/).

**Destruição criptográfica (crypto-shredding).** Apagar dado destruindo todas as cópias das chaves que o protegem, em vez de localizar cada cópia do dado. Funciona sobre backups, réplicas e logs imutáveis sem tocá-los. Só vale se a granularidade da chave coincidir com a granularidade do apagamento desejado e se não houver cópias em claro.

## Regras

1. **DEVE** usar cifragem em envelope para dados em repouso: DEK local por objeto ou unidade pequena, embrulhada por KEK em serviço central. Porque: limita o raio de impacto, evita trafegar dado até o serviço de chaves e permite rotação barata.
2. **DEVE** gerar chaves dentro de módulo criptográfico validado, com gerador de bits aleatórios validado, e nunca derivar chaves de valores previsíveis. Porque: chave fraca invalida qualquer algoritmo forte. DEKs podem ser geradas localmente com fonte de aleatoriedade criptográfica do sistema.
3. **DEVE** armazenar apenas chaves embrulhadas fora do limite do módulo ou do serviço de chaves; nunca em texto plano em disco, banco, repositório de código, imagem de build, log ou variável de ambiente persistente. Porque: o armazenamento comum vaza por cópia, backup e depuração.
4. **DEVE** manter KEK e chave raiz fora do alcance do código da aplicação: a aplicação envia a DEK para embrulhar/desembrulhar e nunca lê a KEK. Porque: se a aplicação é comprometida, o atacante usa a chave enquanto durar o acesso, mas não a leva embora.
5. **DEVE** dar a cada chave uma única finalidade (cifrar dados, embrulhar chaves, autenticar mensagens, assinar) e um identificador único com versão. Porque: reuso entre finalidades cria ataques cruzados e impede política de acesso precisa.
6. **DEVE** gravar, junto a cada texto cifrado ou DEK embrulhada, o identificador e a versão da chave que a produziu. Porque: sem isso rotação, migração e destruição seletiva são impossíveis.
7. **DEVE** definir período criptográfico e limite de uso por volume para cada classe de chave, com base em análise de risco, e documentar. Porque: uso excessivo sob a mesma chave enfraquece a cifra e aumenta o dano de um vazamento.
8. **DEVE** rotacionar KEKs em cronograma e imediatamente após incidente suspeito; a rotação gera nova versão e passa a cifrar/embrulhar com ela, mantendo as versões antigas disponíveis para decifrar até que nada dependa delas, nem cópia de segurança (regra 10). Porque: rotação sem retenção das versões antigas destrói dado.
9. **DEVE** entender que rotacionar a KEK não troca as DEKs nem renova o limite de uso delas; trocar a DEK exige recifrar o dado. Porque: comprometimento de DEK não é mitigado por rotação de KEK.
10. **DEVE**, na rotação, reembrulhar todas as DEKs sob a nova versão da KEK e manter a versão anterior sem embrulhar, mas ainda capaz de desembrulhar, até expirar a última cópia de segurança, réplica atrasada ou arquivo que contenha DEK embrulhada por ela; na dúvida, não destruir a versão. Porque: a tabela viva sem DEKs antigas não prova que os backups não as tenham, e restaurar um deles sem a versão devolve dado que ninguém decifra. A destruição deliberada de chave para eliminar dados é outra operação: atinge as cópias de propósito, todas as versões de uma vez, e segue a regra 18 e [Propagação da exclusão e eliminação definitiva](../ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva.md).
11. **DEVE** separar funções: quem administra chaves (criar, rotacionar, agendar destruição) não é quem as usa (embrulhar, decifrar), e nenhum humano vê chave em claro. Porque: reduz abuso interno e limita o impacto de uma credencial roubada.
12. **DEVE** restringir a destruição de chaves a poucas identidades dedicadas, exigir janela de espera recuperável e alertar em todo agendamento, cancelamento e efetivação. Porque: destruição de chave é irreversível e equivale a apagar todos os dados sob ela.
13. **DEVE** registrar toda operação sobre chaves (criação, uso, rotação, mudança de política, destruição) com identidade, momento, chave e contexto, e guardar o registro fora do alcance de quem opera as chaves. Porque: sem trilha não há investigação de comprometimento nem prova de destruição. Ver [Trilha de auditoria e detecção](./16-trilha-de-auditoria-e-deteccao.md).
14. **DEVE** ter plano documentado de comprometimento e de perda de chave, testado: inventário de chaves e dados dependentes, método de re-chaveamento, contatos, revogação e verificação. Porque: improvisar durante o incidente leva a perda de dados ou a exposição prolongada.
15. **DEVE** proteger a recuperação: cópias de segurança de chaves (ou de seus fragmentos) cifradas, em local e sob controle distintos do original, com acesso por conhecimento dividido para raízes. Porque: perder a chave raiz sem cópia é perder tudo; cópia fraca é um segundo ponto de ataque.
16. **DEVE** vincular o contexto ao embrulhar e cifrar (contexto de cifragem autenticado, como identificador do tenant e do objeto) e verificá-lo ao desembrulhar. Porque: impede que uma DEK ou texto cifrado válido seja reaproveitado em outro tenant ou objeto.
17. **DEVE**, ao oferecer chave por cliente, resolver a KEK a partir do contexto do tenant em toda operação e tratar de forma explícita o erro de chave indisponível ou revogada (falha controlada, comunicação ao cliente, caminho de restauração). Porque: o cliente controla a disponibilidade da própria chave.
18. **DEVE**, para destruição criptográfica, decidir a granularidade da chave antes de gravar o primeiro dado (por tenant, por titular, por período de retenção), e destruir todas as cópias da chave: réplicas, cópias de segurança, material importado ou em custódia. Porque: não é possível retrofitar granularidade sobre dado já cifrado sob chave compartilhada.
19. **DEVERIA** usar módulo de hardware (ou serviço sobre módulos validados) para chaves raiz e KEKs de alto valor. Porque: impede extração do material por comprometimento de software.
20. **DEVERIA** gerar uma DEK nova a cada escrita, ou a cada objeto, em vez de reaproveitar uma DEK por muito tempo. Porque: elimina a necessidade de rotacionar DEKs e limita o dano.
21. **DEVERIA** rotacionar de forma automática, com a rotação transparente aos chamadores (identificador lógico estável, versão resolvida no decifrar). Porque: rotação manual falha por esquecimento.
22. **DEVERIA** recifrar de forma incremental (sob demanda na leitura, ou em lote de baixa prioridade) quando for preciso trocar DEKs ou aposentar uma versão. Porque: recifrar tudo de uma vez causa pico de carga e janela de risco.
23. **DEVERIA** limitar o cache de DEK em claro a memória do processo, com tempo de vida curto e tamanho máximo, e zerar na expiração. Porque: cache reduz latência e custo de chamadas, mas aumenta a janela de exposição e atrapalha a revogação rápida.
24. **DEVERIA** tratar a destruição como processo em dois passos: desabilitar (reversível), observar uso residual durante a janela, e só então destruir; na rotação, o primeiro passo só começa depois de cumprida a regra 10. Porque: descobre dependências esquecidas antes da perda irreversível.
25. **EVITAR** chave única para todo o sistema ou para todos os tenants. Porque: o raio de impacto é total e a destruição seletiva é impossível.
26. **EVITAR** guardar a chave (ou a KEK que a protege) no mesmo local, backup ou domínio de falha dos dados que ela cifra. Porque: quem obtém o dado obtém a chave.
27. **EVITAR** escrow (custódia) de chaves de assinatura; fazer escrow apenas de chaves de cifragem quando a recuperação for requisito. Porque: cópia de chave de assinatura destrói o não repúdio.
28. **EVITAR** inventar protocolo próprio de embrulho de chave ou de hierarquia; usar o modo de embrulho padronizado da biblioteca ou serviço validado. Porque: erros sutis em embrulho de chave são clássicos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dado em repouso de qualquer sensibilidade relevante | Envelope: DEK por objeto, KEK em serviço de chaves | Cifrar direto com chave de serviço apenas para blocos minúsculos e pouco frequentes |
| Volume de dados alto e chamadas ao serviço de chaves caras ou lentas | Cache curto de DEK desembrulhada e DEK por lote | DEK por objeto sem cache |
| Exigência regulatória de módulo validado, chave raiz de PKI ou assinatura de alto valor | Módulo de hardware dedicado, com cerimônia e conhecimento dividido | Serviço de chaves gerenciado sobre módulos validados |
| Ameaça dominante é comprometimento de software ou operador de nuvem | Módulo de hardware com chave não exportável; avaliar chave sob controle do cliente | Serviço de chaves em software com isolamento forte |
| Cliente exige controle sobre a própria chave | Chave controlada pelo cliente (KEK externa) com validação, tratamento de revogação e SLA explícito | Chave por cliente gerenciada por você, com política e auditoria visíveis ao cliente |
| Requisito de apagar dados de um titular ou tenant, inclusive em cópias de segurança | Destruição criptográfica com KEK na granularidade do apagamento | Apagamento físico convencional com expurgo de backups |
| Rotação da KEK por política | Nova versão de material; reembrulhar DEKs de forma incremental; manter as versões antigas enquanto houver cópia de segurança sob elas (regra 10) | Nova chave lógica e migração de chamadores (quando o serviço não versiona material) |
| Rotação da DEK exigida (suspeita de vazamento, limite de uso) | Recifrar o dado sob nova DEK, incremental e priorizando os dados mais sensíveis | Aceitar e documentar se a DEK é por objeto e o objeto é imutável e de baixo risco |
| Chave de assinatura | Período curto, publicação do identificador da chave, sem escrow | Rotação com período de sobreposição para verificadores |
| Chave comprometida | Revogar, parar de proteger dado novo, gerar nova, recifrar o que ela protegia, investigar via trilha | Se só a KEK vazou mas DEKs não, reembrulhar; se DEKs vazaram, recifrar dados |
| Perda de chave sem cópia | Tratar como destruição: dados irrecuperáveis; acionar restauração a partir de fonte em claro legítima | Evitar chegar aqui: cópia de segurança com conhecimento dividido |
| Dados imutáveis e arquivados por muitos anos | Manter versões antigas de KEK acessíveis e testar decifrar periodicamente; planejar migração de algoritmo | Recifrar em lote quando o algoritmo ou o tamanho se tornar obsoleto |

> Nota (posição minoritária): parte da literatura de serviços de nuvem trata a rotação de KEK como controle de conformidade com risco criptográfico muito baixo, porque a KEK quase não é usada diretamente. A posição dominante em guias normativos é rotacionar por cronograma e por incidente, e tratar o limite de uso das DEKs como o controle que de fato limita o esgotamento da chave. Ambas concordam que a rotação de KEK não protege contra DEK comprometida.

> Nota (posição minoritária): chave controlada pelo cliente costuma ser vendida como proteção contra o provedor. Na prática, enquanto o sistema precisa decifrar para servir o usuário, a permissão de uso existe e pode ser abusada por um atacante que controle a aplicação. O valor real é a capacidade de cortar o acesso (revogação, saída do cliente) e a responsabilização, não imunidade a falhas da aplicação.

## Checklist

**Ao planejar**

- [ ] Inventário de classes de chave: raiz, KEK, DEK, assinatura, autenticação de mensagem, cada uma com finalidade única.
- [ ] Hierarquia desenhada com raio de impacto por nível (o que vaza, o que se perde) e onde cada nível mora.
- [ ] Granularidade das KEKs definida (global, por tenant, por titular, por retenção) com base em requisitos de isolamento, apagamento e chave por cliente.
- [ ] Período criptográfico e limite de uso por classe, com justificativa de risco.
- [ ] Estratégia de rotação por classe: automática ou manual, transparente ou não, incremental ou em lote, quem executa.
- [ ] Formato de metadados do texto cifrado: identificador e versão da chave, contexto autenticado, versão do algoritmo.
- [ ] Papéis separados: administrador de chave, usuário de chave (por serviço), auditor; ninguém com os três.
- [ ] Política de acesso ao uso da chave amarrada a identidade de carga de trabalho, operação permitida e contexto.
- [ ] Plano de recuperação: cópias de segurança de chaves, conhecimento dividido para raízes, teste periódico de restauração.
- [ ] Plano de comprometimento e de perda por classe, com responsável e passos.
- [ ] Processo de destruição: desabilitar, janela de espera, alerta, aprovação, registro, destruição de todas as cópias.
- [ ] Dependência do serviço de chaves tratada como dependência crítica: disponibilidade, limites de taxa, falha controlada, região.
- [ ] Se houver chave controlada pelo cliente: fluxo de ativação, validação, comportamento em revogação, SLA e comunicação.
- [ ] Se houver destruição criptográfica: lista de derivados em claro (índices, caches, exportações, logs) com caminho de apagamento próprio.

**Ao revisar**

- [ ] Nenhuma chave ou KEK em claro no código, repositório, imagem, configuração, log ou backup.
- [ ] A aplicação nunca lê KEK nem chave raiz; chama operações do serviço de chaves.
- [ ] Cada objeto cifrado carrega identificador e versão da chave; decifrar com versão antiga funciona em teste.
- [ ] Contexto de cifragem é verificado ao desembrulhar (tentar usar DEK de outro tenant falha).
- [ ] Rotação já foi exercitada em ambiente real ou equivalente, inclusive com dados antigos e sem indisponibilidade.
- [ ] Versão antiga de KEK só é destruída com zero DEKs sob ela na base viva, em consulta repetida, e com todas as cópias de segurança, réplicas e arquivos que a usam já expirados.
- [ ] Cópias de segurança de chaves existem, estão cifradas, separadas do dado, e a restauração foi testada.
- [ ] Permissões de destruição estão restritas e alertadas; permissões de uso e de administração estão separadas.
- [ ] Trilha de auditoria registra uso, mudança de política e destruição, e é imutável para os operadores de chave.
- [ ] Para destruição criptográfica: teste de que registros destruídos não decifram nem em restauração de backup antigo; tabela de chaves não volta de ponto anterior.
- [ ] Comportamento com chave indisponível ou revogada é falha explícita e observável, não corrupção silenciosa nem retentativa infinita.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma única chave cifra toda a base ou todos os tenants | Introduzir hierarquia e KEK por tenant ou por classe; migrar por recifragem incremental |
| Chave de cifragem em arquivo de configuração, variável de ambiente ou repositório | Mover para serviço de chaves; rotacionar a chave exposta e tratá-la como comprometida |
| Chave guardada no mesmo banco, volume ou backup do dado cifrado | Separar domínios de falha; embrulhar por KEK externa |
| Texto cifrado sem identificador de chave nem versão | Adicionar cabeçalho com versão e identificador; migrar dados legados em lote |
| Rotação "feita" apagando a chave antiga | Manter versões antigas para decifrar até que nada dependa delas |
| Rotação de KEK vendida como resposta a vazamento de DEK | Recifrar os dados sob nova DEK; rotação de KEK não resolve |
| KEK destruída sem verificar DEKs dependentes | Inventariar e reembrulhar antes; usar desabilitar e janela de espera |
| Versão antiga de KEK destruída com backups ainda retidos sob ela | Manter a versão para desembrulhar até a última cópia expirar; testar a restauração do backup mais antigo |
| Todos os engenheiros ou serviços podem agendar destruição de chaves | Uma identidade estreita, alerta em cada evento, dupla aprovação para chaves de produção |
| Aplicação lê a chave bruta e cifra por conta própria com a chave em memória longa | Operar via serviço de chaves ou DEK curta; zerar a memória; limitar o cache |
| Apagamento por chave proposto para dado já cifrado sob chave compartilhada | Recifrar sob chaves na granularidade correta antes de prometer apagamento |
| "Destruímos a chave" mas há cópias em claro em índices, caches, exportações, logs | Mapear derivados em claro e apagá-los por caminho convencional |
| Restauração de backup traz de volta a tabela de chaves antiga | Versionar a tabela de chaves, bloquear restauração de estado anterior, testar |
| Chave controlada pelo cliente revogada derruba o sistema inteiro com erro opaco | Falha isolada ao tenant, mensagem clara, processo de restauração e monitoramento |
| Chave raiz sem cópia, ou com cópia em um só lugar e uma só pessoa | Conhecimento dividido entre custodiantes, cópias em locais distintos, ensaio de recuperação |
| Mesma chave para cifrar e para autenticar ou assinar | Uma finalidade por chave; derivar ou gerar chaves distintas |
| Nenhum registro de uso de chave, ou registro editável pelos administradores | Trilha externa e imutável, com alerta de uso anômalo |
| Módulo de hardware tratado como garantia total | Lembrar que protege o material, não o uso; controlar quem pode chamar e auditar |

## Exemplo agnóstico

Cifragem em envelope com versionamento, contexto e chave por tenant. Pseudocódigo neutro.

```
-- Esquema (neutro)
tabela chave_logica(
  id, finalidade, tenant_id NULL, estado,          -- ativa | desabilitada | agendada_destruicao | destruida
  versao_corrente, criada_em, destruicao_agendada_para NULL
)
tabela versao_chave(chave_id, versao, estado, criada_em, sem_uso_desde NULL, desabilitada_em NULL)
  -- estado: corrente | so_desembrulha | desabilitada | destruicao_agendada
  -- o material vive no servico de chaves, nunca aqui
tabela objeto(
  id, tenant_id, dado_cifrado, nonce,
  dek_embrulhada, kek_id, kek_versao, alg_versao
)

-- Escrita
funcao gravar(tenant_id, objeto_id, dado):
  kek = resolver_kek(tenant_id)                     -- por tenant; pode ser chave controlada pelo cliente
  contexto = {tenant: tenant_id, objeto: objeto_id}
  dek = gerar_chave_aleatoria()                     -- local, fonte criptografica, uma por objeto
  nonce = gerar_nonce_unico()
  cifrado = cifrar_autenticado(dek, nonce, dado, dados_associados=contexto)
  embrulhada, versao = servico_chaves.embrulhar(kek.id, dek, contexto)   -- usa versao corrente
  zerar(dek)
  inserir objeto(objeto_id, tenant_id, cifrado, nonce, embrulhada, kek.id, versao, ALG_ATUAL)

-- Leitura
funcao ler(tenant_id, objeto_id):
  o = buscar objeto(objeto_id) onde tenant_id = tenant_id
  contexto = {tenant: o.tenant_id, objeto: o.id}
  dek = servico_chaves.desembrulhar(o.kek_id, o.kek_versao, o.dek_embrulhada, contexto)
       -- falha se contexto diferir, se chave desabilitada, revogada ou destruida
  dado = decifrar_autenticado(dek, o.nonce, o.dado_cifrado, dados_associados=contexto)
  zerar(dek)
  retornar dado

-- Rotacao de KEK (sem indisponibilidade, sem recifrar dados)
funcao rotacionar_kek(kek_id, id_rotacao):
  servico_chaves.criar_versao(kek_id, idempotencia=id_rotacao)   -- retomar apos queda nao cria outra versao
  -- a nova vira corrente; as anteriores passam a so_desembrulha
  reembrulhar(kek_id)

funcao reembrulhar(kek_id):                          -- em lotes de baixa prioridade; pode ser repetida
  para cada objeto o com o.kek_id = kek_id e o.kek_versao <> versao corrente:
    contexto = {tenant: o.tenant_id, objeto: o.id}
    dek = servico_chaves.desembrulhar(kek_id, o.kek_versao, o.dek_embrulhada, contexto)
    nova_emb, v = servico_chaves.embrulhar(kek_id, dek, contexto)
    zerar(dek)
    atualizar objeto (dek_embrulhada = nova_emb, kek_versao = v)
      onde id = o.id e dek_embrulhada = o.dek_embrulhada   -- zero linhas: outro ja trocou; seguir

-- Aposentar versao antiga: tarefa periodica, com exclusao mutua com restauracoes de backup.
-- Toda restauracao chama voltar_a_desembrulhar nas versoes antigas e reembrulhar, antes de liberar a base.
-- Cada execucao avanca no maximo um passo; erro ou duvida encerra sem destruir. Roda ate a destruicao se efetivar.
funcao aposentar_versao(kek_id, v):
  se existe objeto com kek_id e kek_versao = v.versao:     -- escrita em voo na rotacao ou backup restaurado
    voltar_a_desembrulhar(kek_id, v)
    reembrulhar(kek_id); retornar
  se v.estado = so_desembrulha:
    se v.sem_uso_desde = NULL:
      se passou a duracao maxima de uma escrita desde a rotacao: v.sem_uso_desde = agora
      retornar
    se inventario_de_copias.existe_copia_anterior_a(v.sem_uso_desde): retornar
       -- backups (inclusive sob bloqueio legal), replicas atrasadas e arquivos; inventario ilegivel conta como "existe"
    servico_chaves.desabilitar_versao(kek_id, v.versao)                                -- reversivel
    v.estado = desabilitada; v.desabilitada_em = agora
  senao se v.estado = desabilitada e passou a janela desde v.desabilitada_em:
    se houve tentativa de uso na janela: voltar_a_desembrulhar(kek_id, v); alertar; retornar
    v.estado = destruicao_agendada                         -- antes da chamada: queda no meio ainda e reversivel
    servico_chaves.agendar_destruicao_versao(kek_id, v.versao, janela)      -- repetivel; alerta; dupla aprovacao
  senao se v.estado = destruicao_agendada:
    se houve tentativa de uso: voltar_a_desembrulhar(kek_id, v); alertar; retornar
    se nao agendada no servico_chaves: servico_chaves.agendar_destruicao_versao(kek_id, v.versao, janela)

funcao voltar_a_desembrulhar(kek_id, v):                   -- repetivel; sem efeito se ja desembrulha
  servico_chaves.cancelar_destruicao_versao(kek_id, v.versao)
  servico_chaves.reabilitar_so_desembrulhar(kek_id, v.versao)
  v.estado = so_desembrulha; v.sem_uso_desde = NULL; v.desabilitada_em = NULL

-- Destruicao criptografica de um tenant: aqui perder o dado dos backups e o objetivo
funcao apagar_tenant(tenant_id):
  verificar bloqueio legal e retencao
  kek = resolver_kek(tenant_id)
  servico_chaves.desabilitar(kek.id)                -- tenant ja ilegivel; reversivel
  registrar_evento(tenant_id, kek.id, quem, quando)
  esperar janela de seguranca
  servico_chaves.agendar_destruicao(kek.id, janela)  -- todas as versoes; alerta; dupla aprovacao
  destruir copias de material importado, custodia e backups de chaves
  apagar derivados em claro: indices, caches, exportacoes, logs pre-cifragem
  registrar prova: ids de chave, data de agendamento, data de irrecuperabilidade, identidade
  teste: restaurar backup antigo e confirmar que o tenant nao decifra
```

Pontos que o exemplo fixa: DEK por objeto e nunca persistida em claro; versão e identificador da KEK no registro; contexto autenticado ligando DEK e dado ao tenant; rotação incremental e idempotente; versão antiga retida enquanto houver cópia de segurança sob ela; desabilitar antes de destruir; prova e teste da destruição.

## Referências

**Livros**

- Ferguson, Schneier, Kohno, *Cryptography Engineering: Design Principles and Practical Applications*, Parte sobre gestão de chaves (relógio, servidores de chaves, PKI) e capítulo "Storing Secrets" — https://www.schneier.com/books/cryptography_engineering/ — embasa: tratamento de chave como o elo fraco do sistema, vida útil e armazenamento de segredos (não aberto: citado por conhecimento consolidado; a página oficial aberta traz só a descrição, sem o texto do capítulo; as regras de ciclo de vida, armazenamento e uso único de chave foram confirmadas pelo guia OWASP e pelas diretrizes NIST abaixo)
- Wong, *Real-World Cryptography*, Manning, capítulos sobre aleatoriedade, segredos e hardware criptográfico — https://www.manning.com/books/real-world-cryptography — embasa: papel de hardware especializado em ambientes adversariais (página oficial aberta, sem sumário detalhado dos capítulos de chaves; não aberto o texto: citado por conhecimento consolidado; confirmado pelo guia OWASP)

**Artigos/papers**

- Barker, Smid, Branstad, Chokhani, NIST SP 800-130, *A Framework for Designing Cryptographic Key Management Systems* — https://csrc.nist.gov/pubs/sp/800/130/final — embasa: checklist de tópicos de projeto de um sistema de gestão de chaves (metadados de chave, políticas, controle de acesso, integridade e confidencialidade); aberto apenas o resumo
- Barker, NIST SP 800-57 Parte 1 Rev. 5, *Recommendation for Key Management: General* — https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final — embasa: ciclo de vida, período criptográfico (originador e destinatário), backup, arquivamento, recuperação; aberto apenas o resumo da publicação, os valores de período vieram do guia OWASP que a cita

**Blogs**

- Guia de escopo de chave por cliente (BYOK) para clientes corporativos — https://workos.com/blog/how-to-offer-byok-enterprise-customers — embasa: resolução da KEK por contexto de organização, revogação como corte de acesso, limites de BYOK (não protege contra falha na camada de aplicação), necessidade de falha controlada
- Guia de destruição criptográfica — https://nhimg.org/crypto-shredding-guide — embasa: granularidade decidida antes de gravar, backups e logs imutáveis ficam ilegíveis, restauração de tabela de chaves anterior desfaz a destruição, riscos de cópias em claro, registro de prova de destruição, janelas de destruição recuperáveis em serviços de nuvem

**Sites/guias de referência**

- OWASP, *Key Management Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Key_Management_Cheat_Sheet.html — embasa: geração em módulo validado, armazenamento, período criptográfico por classe, rotação, KEK igual ou mais forte que a chave protegida, reembrulho antes de destruir, escrow só de chaves de cifragem, comprometimento e revogação, zeroização, auditoria
- Google Cloud, *Envelope encryption* — https://docs.cloud.google.com/kms/docs/envelope-encryption — embasa: definição de DEK e KEK, DEK gerada localmente e guardada embrulhada, KEK nunca sai do serviço, DEK nova a cada escrita, passos de decifrar
- AWS, *Rotate AWS KMS keys* — https://docs.aws.amazon.com/kms/latest/developerguide/rotate-keys.html — embasa: rotação troca só o material corrente, decifrar usa a versão que cifrou, rotação não recifra dados nem mitiga DEK comprometida, rotação sem interrupção, serviço que retém todo o material antigo enquanto a chave existir (regra 10)
- AWS, *Delete an AWS KMS key* — https://docs.aws.amazon.com/kms/latest/developerguide/deleting-keys.html — embasa: janela de espera recuperável (7 a 30 dias), estado pendente de exclusão, desabilitar como alternativa reversível, irreversibilidade, cópias de segurança de módulos podem conter material
- AWS, *Cryptographic details of AWS KMS* (introdução) — https://docs.aws.amazon.com/kms/latest/cryptographic-details/intro.html — embasa: serviço de chaves em camadas sobre módulos de hardware validados, política de acesso por chave, material em memória só pelo tempo da operação
