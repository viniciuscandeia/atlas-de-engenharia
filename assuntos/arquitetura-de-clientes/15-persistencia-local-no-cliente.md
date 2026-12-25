---
assunto: arquitetura-de-clientes
topico: persistencia-local-no-cliente
resumo: "Como escolher, proteger, versionar e limpar o armazenamento no dispositivo (chave-valor, banco embutido, cache de recursos, arquivos, cofre do sistema), assumindo que o sistema pode despejar tudo."
quando_ler: "ao decidir onde guardar um dado no dispositivo, ao criar ou alterar o esquema local, ao desenhar cache de recursos para uso sem rede ou o encerramento de sessão"
relacionados: [arquitetura-de-clientes/06-gerencia-de-estado-no-cliente, arquitetura-de-clientes/07-estado-de-servidor-e-busca-de-dados-no-cliente, arquitetura-de-clientes/14-estados-de-interface-e-resiliencia-a-rede, arquitetura-de-clientes/23-convivencia-com-versoes-antigas-em-campo, arquitetura-de-clientes/21-arquiteturas-de-clientes-moveis, sistemas-distribuidos-e-consistencia, identidade-e-acesso, banco-de-dados, seguranca-por-design, ciclo-de-vida-dos-dados]
---
# Persistência local no cliente

Escopo: o que fica gravado no dispositivo, sem tratar de sincronização. Fila de escritas, local-first e resolução de conflitos estão em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/). Armazenamento de tokens e sessões está em [identidade-e-acesso](../identidade-e-acesso/). Migrações de banco do servidor estão em [banco-de-dados](../banco-de-dados/INDICE.md).

## Conceitos

**Armazenamento local é cópia, não fonte da verdade.** O dispositivo é um ambiente que o sistema operacional, o navegador e o próprio usuário podem esvaziar a qualquer momento. Todo dado local pertence a uma de três classes, e a classe decide o mecanismo:

| Classe | Definição | Perda aceitável? | Exemplo |
|---|---|---|---|
| Recriável | Pode ser baixado ou recalculado a partir do servidor | Sim | cache de respostas, miniaturas, recursos estáticos |
| Preferência | Pequeno, barato de refazer, afeta conforto | Sim, com degradação leve | tema, último filtro, abas abertas |
| Exclusivo do dispositivo | Existe só aqui até ser enviado (rascunhos, anexos pendentes) | Não sem aviso | rascunho de formulário longo, foto ainda não enviada |

Dados exclusivos do dispositivo são o único caso em que perda é falha de produto. O tratamento de envio e conflito deles fica no assunto de sistemas distribuídos; aqui só se decide onde e como guardá-los sem perdê-los por despejo, cota ou migração.

**Tipos de mecanismo (genéricos):**

- **Chave-valor simples.** Pequeno, normalmente só texto, em muitas plataformas síncrono e sem acesso fora da thread principal. Serve para preferências minúsculas.
- **Banco estruturado embutido.** Armazena registros com índices e transações. É o mecanismo padrão para dados estruturados que o app consulta. No navegador é assíncrono, baseado em transações e versionado; em plataformas móveis é um banco relacional embutido, com camada de migração.
- **Cache de requisições.** Armazém de pares requisição/resposta, usado para recursos de carregamento do app e para respostas HTTP. Não é banco: sem consulta, sem transação entre entradas.
- **Arquivos.** Conteúdo grande ou opaco (mídia, documentos). Em plataformas móveis há diretórios com semânticas distintas (backup, despejo, visibilidade ao usuário); no navegador há um sistema de arquivos privado da origem.
- **Armazenamento protegido pelo sistema.** Cofre de chaves e segredos apoiado em hardware ou no sistema, com uso condicionado à autenticação do usuário. Guarda chaves, não volume de dados.

**Durabilidade real.** "Gravei com sucesso" não significa "está em disco" nem "vai continuar lá". Há três camadas: a transação confirmou (pode estar apenas em memória do navegador), o dado chegou ao disco (queda de energia pode perdê-lo) e o dado sobrevive à política de despejo. Cada camada tem tratamento diferente.

**Modelo de despejo por origem (navegador).** A unidade de armazenamento é a origem, e o despejo remove **todos** os dados da origem de uma vez, para evitar estado parcial inconsistente. Há dois modos: *melhor esforço* (padrão; o navegador pode despejar sob pressão de disco, em ordem de uso menos recente) e *persistente* (só o usuário remove; a concessão depende do navegador, que pode pedir permissão, negar ou conceder automaticamente por histórico de uso). Alguns navegadores aplicam ainda despejo proativo por política de privacidade: dados criados por script em site sem interação do usuário por cerca de sete dias podem ser apagados. O aplicativo instalado na tela inicial tem contador próprio de dias de uso, por isso não se espera que perca os dados por essa regra; isso não o protege da falta de espaço. Em plataformas móveis nativas o dado em diretório de dados do app persiste até a desinstalação, exceto diretórios de cache e temporários, que o sistema limpa.

**Cotas.** Variam por navegador, por modo e por dispositivo, e são calculadas sobre o tamanho total do disco, não sobre o espaço livre. A estimativa de uso e cota retornada pela plataforma é aproximada e pode ser deliberadamente imprecisa. Estourar a cota faz a gravação falhar com erro específico; a maioria dos navegadores não pergunta ao usuário.

**Cache de recursos versionado.** Um intermediário de requisições registrado no navegador pode servir recursos do cache sem rede. Seu ciclo de vida tem três fases: *instalação* (executada uma vez por versão do script; a falha descarta a versão), *espera* (a versão nova só assume quando a antiga não controla mais nenhuma aba) e *ativação* (momento de migrar bancos e apagar caches antigos). Duas versões do app nunca deveriam rodar sobre dados compartilhados ao mesmo tempo; a fase de espera existe para garantir isso. Pular a espera troca essa garantia por velocidade e permite misturar respostas de versões diferentes na mesma página.

## Regras

1. **DEVE** classificar cada dado local (recriável, preferência, exclusivo do dispositivo) antes de escolher o mecanismo. Porque: a classe define quanta perda é aceitável e, portanto, durabilidade, local e cuidado exigidos.
2. **DEVE** tratar o armazenamento local como descartável: o app inicia, funciona e se recupera com armazenamento vazio, e reconstrói dados recriáveis a partir do servidor. Porque: despejo, limpeza pelo usuário e reinstalação acontecem sem aviso.
3. **DEVE** capturar a falha de cota em toda gravação e ter plano: liberar espaço (itens antigos ou grandes), repetir uma vez e, se ainda falhar, degradar com aviso em vez de quebrar. Porque: a gravação rejeitada silenciosamente perde dado do usuário.
4. **DEVE** usar banco estruturado com transações para dados estruturados e consultáveis; reservar chave-valor síncrono para preferências minúsculas, nunca para listas, objetos grandes ou dados sensíveis. Porque: o chave-valor síncrono bloqueia a thread principal, não tem transação e é limitado a texto.
5. **DEVE** gravar dados que precisam permanecer consistentes em **uma única transação** (por exemplo, apagar e regravar uma lista). Porque: o encerramento do app aborta transações pendentes, e o estado deve ser válido ao fim de cada uma.
6. **DEVE** versionar o esquema local com número inteiro monotônico guardado junto ao dado, e ter caminho de migração de **qualquer** versão anterior suportada até a atual, aplicado em ordem e dentro de transação. Porque: usuários pulam versões; migração que só cobre "n-1 para n" corrompe ou trava quem está duas versões atrás.
7. **DEVE** testar migração criando o banco na versão antiga com dados, migrando e validando dados e esquema, para cada versão suportada até a atual. Porque: migração incorreta derruba o app na abertura, sem possibilidade de correção remota para quem já atualizou.
8. **DEVE** tratar o caso de banco local com versão **maior** que a do código (rebaixamento de versão do app, aba antiga aberta). Porque: abrir com versão menor falha; o app precisa decidir entre recusar, recriar ou operar em modo seguro.
9. **DEVE** fechar conexões abertas quando outra aba ou processo solicitar upgrade do esquema, e tratar o evento de bloqueio de upgrade. Porque: sem isso o upgrade fica pendente até o usuário fechar abas.
10. **DEVE** definir o destino de falha de migração: reconstruir a partir do servidor para dados recriáveis; para dados exclusivos do dispositivo, exportar ou preservar a cópia antiga antes de descartar. Porque: recriação destrutiva apaga dados que não existem em outro lugar.
11. **DEVE** pedir armazenamento persistente quando houver dados exclusivos do dispositivo relevantes, e tratar a negação como normal. Porque: sem a concessão, o navegador pode despejar sob pressão; com ela, só o usuário remove.
12. **DEVE** versionar o cache de recursos pelo nome do cache e apagar caches de versões antigas na ativação, usando prefixo próprio da aplicação. Porque: o armazém é compartilhado por origem, e o prefixo evita apagar o que outra parte do mesmo domínio usa.
13. **DEVE** precachear na instalação só o necessário para iniciar o app sem rede, tratando a falha de qualquer item como falha da versão inteira. Porque: instalação parcial gera app que quebra offline de forma imprevisível.
14. **DEVE** garantir que o script do intermediário de requisições e o documento de entrada nunca sejam servidos por cache eterno, e que a atualização do script seja detectada por mudança de conteúdo. Porque: o cache do próprio mecanismo de atualização prende o usuário em versão antiga.
15. **DEVE** limitar crescimento de caches preenchidos por resposta da rede (imagens, avatares) com política própria de limpeza (idade, tamanho ou quantidade). Porque: a ativação só remove caches de versões antigas, não entradas que cresceram dentro da versão atual.
16. **DEVE** guardar segredos e chaves criptográficas no armazenamento protegido pelo sistema, e chaves de cifragem de dados locais sensíveis nele, nunca junto aos dados cifrados. Porque: chaves do cofre do sistema não saem do processo ou do hardware; arquivos comuns podem ser lidos em dispositivo comprometido ou cópia de backup.
17. **DEVE** tratar o fim da sessão conforme a causa, seguindo a tabela "O que fazer quando a sessão termina": saída pedida apaga tudo, sessão expirada bloqueia e preserva o que só existe no dispositivo, revogação ou conta desativada apaga tudo sem exceção. Porque: o dispositivo pode ser compartilhado e o próximo usuário não pode ver nem herdar dados, mas apagar tudo numa simples expiração destrói trabalho que ninguém mais tem.
18. **DEVE** separar dados por usuário (chave de partição ou banco por usuário) quando o app permitir trocar de conta. Porque: a limpeza fica completa e verificável, e a mistura entre contas deixa de ser possível.
19. **DEVERIA** cifrar dados locais sensíveis que precisem existir no dispositivo, com chave guardada no cofre do sistema e, quando fizer sentido, exigência de autenticação do usuário para uso. Porque: reduz o dano de extração de arquivos e de backup.
20. **DEVERIA** consultar estimativa de uso e cota antes de baixar volumes grandes para uso sem rede, e deixar o usuário escolher o que remover. Porque: a cota é imprevisível por dispositivo.
21. **DEVERIA** excluir do backup do sistema os arquivos grandes e recriáveis, e colocar dados descartáveis em diretório de cache ou temporário do sistema. Porque: backup incha, restauração fica lenta e o sistema só limpa o que está no local certo.
22. **DEVERIA** gravar o cache de recursos de pré-carga por versão, mantendo a versão anterior até a nova assumir. Porque: a versão antiga continua servindo páginas abertas sem interrupção.
23. **EVITAR** pular a fase de espera do intermediário de requisições automaticamente. Porque: mistura respostas de versões diferentes na mesma página; prefira oferecer "atualizar agora" e só então pular a espera.
24. **EVITAR** usar cookies como armazenamento: eles trafegam em toda requisição. Porque: aumentam tráfego e expõem o dado ao servidor sem necessidade.
25. **EVITAR** colocar dado do usuário em diretório de cache, temporário ou de recursos do app. Porque: o sistema pode limpar cache e temporários, e o pacote do app é somente leitura.
26. **EVITAR** guardar segredo (senha, chave de API de servidor, material de assinatura) no pacote do app ou em armazenamento comum. Porque: o pacote é extraível e o armazenamento comum é legível em dispositivo comprometido.
27. **EVITAR** esquema local em formato opaco sem versão (objeto serializado inteiro). Porque: qualquer alteração de campo vira migração manual sem rastreio e sem teste.

### O que fazer quando a sessão termina

| Causa | Como o cliente sabe | Apaga | Mantém |
|---|---|---|---|
| Saída pedida pela pessoa | Ação na interface | Tudo da conta: bancos, caches de resposta autenticada, arquivos, preferências, chaves do cofre, memória. Se há dado exclusivo não enviado, avisar antes e oferecer enviar, descartar ou cancelar a saída | Nada |
| Sessão expirada | 401 com `code` de expiração, ou 401 sem causa reconhecida | Caches de resposta autenticada, credencial de sessão, memória | Dados exclusivos do dispositivo (rascunho, fila de envio) ligados ao id da conta e a chave que os cifra no cofre, sem acesso até a mesma conta entrar de novo |
| Revogação, conta desativada ou sinal de comprometimento | 401 com `code` próprio, ou aviso do servidor | Tudo da conta, inclusive rascunhos e fila, sem perguntar | Nada |

O estado bloqueado da sessão expirada tem quatro saídas: a mesma conta entra e os dados voltam; outra conta entra, e tudo da anterior é apagado antes; o prazo máximo definido pelo produto vence, e tudo é apagado; o servidor informa, na nova entrada, que a conta foi desativada, e vale a terceira linha. No navegador não há cofre do sistema: o rascunho preservado continua legível para quem controla o dispositivo, então dado sensível não entra nele.

### O que nunca guardar no dispositivo

| Dado | Motivo | Alternativa |
|---|---|---|
| Senha em claro ou reversível | Exposição direta em qualquer extração | Não guardar; usar credencial de sessão de curta duração no cofre do sistema |
| Chave privada de assinatura ou segredo do servidor | O app é distribuído e inspecionável | Operação de assinatura no servidor |
| Número completo de cartão e código de segurança | Obrigação de conformidade e risco de fraude | Token do processador de pagamento |
| Documento de identidade, dado sensível ou regulado além do necessário para a tela atual | Minimização e sigilo | Buscar sob demanda, manter só em memória |
| Resposta autenticada em cache compartilhado entre usuários | Vaza entre contas | Cache particular, partição por usuário, ou não cachear |
| Token de sessão em armazenamento legível por script ou texto simples | Roubo por injeção de script ou extração | Ver [identidade-e-acesso](../identidade-e-acesso/) |
| Dado cuja guarda local não tenha base legal ou justificativa de produto | Retenção sem finalidade | Não persistir |

Regra prática: se o dado não for necessário para operar sem rede e puder ser pedido de novo ao servidor, não o grave.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Preferência pequena, texto curto, sem sensibilidade | Chave-valor simples da plataforma | Banco estruturado embutido |
| Dado estruturado, consultável, com relações ou volume | Banco estruturado embutido com versão de esquema | Arquivo se for opaco e grande |
| Recursos de carregamento do app (HTML, JS, CSS, imagens, fontes) | Cache de requisições com nome versionado | Cache HTTP padrão se não houver necessidade de uso sem rede |
| Respostas de API que a interface reutiliza | Cache do cliente de dados remotos (ver [07](./07-estado-de-servidor-e-busca-de-dados-no-cliente.md)) com persistência opcional em banco | Memória apenas |
| Arquivos grandes, mídia, documentos | Diretório de arquivos do app (privado) ou sistema de arquivos da origem | Banco só para metadados |
| Segredo ou chave | Cofre do sistema | Não guardar |
| Dado exclusivo do dispositivo | Banco + pedido de persistência + aviso ao usuário se falhar | Reduzir janela: enviar logo que possível (ver [14](./14-estados-de-interface-e-resiliencia-a-rede.md)) |
| Dado recriável e grande | Cache/temporário do sistema, fora do backup | Banco com política de expiração |
| Navegador despejou os dados | Detectar ausência no início, reconstruir a partir do servidor, avisar sobre o que não pôde ser recuperado | Falhar com tela de recuperação explícita |
| Usuário vem de versão do app muito antiga | Migração encadeada, ou, se não houver caminho, recriar após exportar o que for exclusivo | Recusar abrir e orientar atualização |
| Dados locais não migram com segurança | Recriar a partir do servidor se recriáveis | Preservar cópia antiga com aviso |
| Nova versão do app precisa ativar já | Oferecer "atualizar agora" e recarregar após pular a espera | Aguardar fechamento natural das abas |
| Atualização do script do cache não chega | Garantir revalidação do script e do documento de entrada; nome do script estável | Forçar verificação periódica de atualização |
| Há troca de conta no mesmo dispositivo | Partição por usuário e tratamento de fim de sessão pela causa (regra 17) | Um banco por usuário |

> Nota (posição minoritária): parte dos autores recomenda pular a espera e assumir os clientes imediatamente em toda atualização, para eliminar versões antigas em campo. A posição dominante nas fontes é cautelosa: esse atalho mistura versões na mesma página e só é seguro quando os recursos são compatíveis entre versões ou quando o usuário aprova a troca.

> Nota (posição minoritária): alguns defendem usar o chave-valor síncrono do navegador para dados pequenos de estrutura simples pelo ganho de simplicidade. A posição dominante o evita por bloquear a thread principal, ser limitado a texto e não ter transações; aceite-o apenas para preferências minúsculas.

## Checklist

**Ao planejar**

- [ ] Cada dado local tem classe (recriável, preferência, exclusivo do dispositivo) e mecanismo definidos.
- [ ] Existe lista do que nunca será guardado e revisão contra requisitos regulatórios.
- [ ] O app inicia e funciona com armazenamento vazio (primeira execução e pós-despejo).
- [ ] Há plano de cota: o que remover, quando avisar o usuário, que degradação aplicar.
- [ ] Para dados exclusivos do dispositivo, há pedido de persistência e aviso quando ela for negada.
- [ ] O esquema local tem versão, e a política de versões suportadas (quantas atrás) está definida.
- [ ] A convivência de abas ou processos durante upgrade está definida (fechar conexões, aviso de recarga).
- [ ] O cache de recursos tem nome versionado, prefixo próprio, lista de itens de pré-carga e política de atualização.
- [ ] A rotina de fim de sessão lista todos os locais a limpar e distingue saída pedida, expiração e revogação; o prazo dos dados bloqueados está definido.
- [ ] Segredos e chaves de cifragem ficam no cofre do sistema.

**Ao revisar**

- [ ] Toda gravação trata erro de cota e de transação abortada.
- [ ] Nenhum dado do usuário está em diretório de cache, temporário ou pacote.
- [ ] Toda migração tem teste partindo de cada versão suportada até a atual, com dados.
- [ ] Existe tratamento para versão local maior que a do código.
- [ ] Conexões abertas fecham quando outro contexto pede upgrade.
- [ ] O script do intermediário de requisições e o documento de entrada não ficam presos em cache de longa duração.
- [ ] A ativação apaga caches antigos e só os do próprio prefixo.
- [ ] Caches preenchidos por resposta da rede têm limite.
- [ ] Saída pedida e revogação apagam bancos, caches autenticados, arquivos e chaves; expiração apaga caches e credencial e mantém os dados exclusivos, com sua chave, inacessíveis até a mesma conta entrar (regra 17).
- [ ] Nenhum segredo ou dado sensível em chave-valor comum, em cookie ou em log.
- [ ] Arquivos grandes e recriáveis estão fora do backup.
- [ ] Houve teste de despejo simulado (apagar o armazenamento com o app instalado) e de cota reduzida.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Migração só de n-1 para n; relatos de falha de abertura após atualização longa | Encadear todas as migrações desde a mais antiga suportada; teste de toda a cadeia |
| App recria o banco em silêncio quando a migração falha e o usuário perde rascunhos | Preservar ou exportar dado exclusivo antes de recriar; alertar |
| Chave-valor síncrono com JSON grande, interface travando na abertura | Mover para banco estruturado assíncrono |
| Erro de cota ignorado; dado "salvo" que não existe | Tratar a rejeição, liberar espaço, avisar |
| Atualização do app trava: usuário vê versão antiga por semanas | Revisar cache do script e do documento de entrada; oferecer "atualizar agora" |
| Pulo de espera automático e páginas com JS novo falando com cache antigo | Compatibilidade entre versões ou atualização controlada pelo usuário |
| Troca de nome do script do intermediário a cada versão | Manter URL estável; versionar o conteúdo e os nomes dos caches |
| Cache cresce sem fim com imagens de resposta | Política de expiração e limite por cache |
| Caches de versões antigas acumulados | Apagar na ativação todos que não pertencem à lista esperada |
| Apagar "todos os caches" na ativação, derrubando outra aplicação do mesmo domínio | Filtrar por prefixo próprio |
| Dado de usuário em diretório de cache do sistema, sumindo após limpeza | Diretório de dados do app, com backup se for do usuário |
| Token ou dado pessoal visível em armazenamento comum | Cofre do sistema ou não persistir |
| Logout só remove o token; dados da conta anterior aparecem para a próxima pessoa | Rotina completa de limpeza na saída, na revogação e quando outra conta entra (regra 17) |
| Sessão expira durante a noite e o rascunho não enviado some | Bloquear os dados exclusivos até a mesma conta entrar, sem apagá-los (regra 17) |
| Chave de cifragem guardada ao lado do banco cifrado | Chave no cofre do sistema |
| Suposição de que o armazenamento persiste porque "sempre persistiu" | Tratar como descartável; testar início com vazio |
| Aba antiga bloqueia upgrade indefinidamente | Fechar conexão no evento de mudança de versão e avisar |
| Teste de migração só com banco vazio | Semear dados representativos na versão antiga |

## Exemplo agnóstico

Pseudocódigo de abertura de banco local com migração encadeada, falha de cota e despejo.

```text
SCHEMA_ATUAL = 5
MIGRACOES = {                       // chave: versão de origem
  0: (db) -> criarEsquemaInicial(db),                // banco inexistente começa na versão 0
  1: (db) -> adicionarColuna(db, "pedido", "criado_em"),
  2: (db) -> criarTabela(db, "rascunho", [id, corpo, atualizado_em]),
  3: (db) -> dividirTabela(db, "contato", em: ["pessoa", "telefone"]),
  4: (db) -> criarIndice(db, "pedido", "criado_em")
}

funcao abrir():
  db = bancoLocal.abrir(nome, versaoDesejada = SCHEMA_ATUAL,
          aoPrecisarMigrar = migrar,
          aoSerBloqueado = () -> avisar("feche outras abas"),   // continua sozinho quando fecharem
          aoOutroContextoPedirUpgrade = () -> { db.fechar(); avisar("recarregue esta aba") })
  retornar db                        // versão no disco maior que a pedida: a abertura falha com versaoMaior

funcao migrar(db, versaoOrigem, versaoDestino):
  transacao(db) {
    para v em versaoOrigem ate versaoDestino - 1:
      se v nao em MIGRACOES: lancar "sem caminho de v"   // cai no plano de falha
      MIGRACOES[v](db)
    db.versao = versaoDestino
  }

funcao iniciar():
  retomarFimDeSessao()
  tentar:
    db = abrir()
  falhar com semCaminho:
    antigo = bancoLocal.abrirSemMigrar(nome)
    se nao exportarExclusivosParaArquivo(antigo): retornar modoSeguro()   // não apagar o que não foi salvo
    recriarBanco(); db = abrir()                // cria o esquema inicial e migra até o atual
    avisarUsuario("alguns dados locais foram refeitos")
  falhar com qualquer outro erro:               // versaoMaior (app mais antigo que o dado), disco, transação
    retornar modoSeguro()                       // não toca no banco; usa a rede e memória e pede atualização
  se banco vazio e usuario autenticado:
    reconstruirDoServidor()                     // primeira execução, recriação ou pós-despejo
  se existem dadosExclusivos e nao persistenciaConcedida:
    pedirPersistencia()                         // negação: segue, avisando se relevante

funcao gravar(db, registro):
  tentar:
    transacao(db) { db.inserir(registro) }
  falhar com cotaExcedida:
    liberarEspaco(db, classes = [recriavel], politica = "mais antigos primeiro", ate = 20%)   // nunca exclusivos
    tentar de novo uma vez
    se falhar de novo: marcarModoDegradado(); avisar("sem espaço local")

// causa: "saida" | "expirada" | "revogada"
funcao encerrarSessao(causa, usuario):
  se causa == "saida" e existem dadosExclusivosNaoEnviados(usuario):
    escolha = perguntar("enviar agora", "descartar", "cancelar")
    se escolha == "cancelar" ou (escolha == "enviar agora" e nao enviarTudo()): retornar   // continua na conta
  gravarMarca({ usuario, causa, desde: agora() })   // antes de apagar: se o app fechar, retoma ao abrir
  difundirParaOutrasAbas("sessao_encerrada")
  aplicarMarca()

funcao aplicarMarca():                          // repetível: apagar o que já foi apagado não é erro
  m = lerMarca()
  pararFilaEGravacoes(); fecharBancos(); limparMemoria()
  apagar(cachesAutenticados(m.usuario)); apagar(credencialDeSessao)
  se m.causa == "expirada" e agora() - m.desde <= PRAZO_BLOQUEADO:
    retornar                                    // exclusivos e sua chave ficam; a marca impede o acesso
  apagar(bancosDoUsuario(m.usuario)); apagarDiretorio(m.usuario); cofre.removerChaves(m.usuario)
  removerMarca()                                // por último

retomarFimDeSessao():             se lerMarca() existe: aplicarMarca()
aoReceber("sessao_encerrada"):    pararFilaEGravacoes(); fecharBancos(); limparMemoria(); mostrarEntrada()

aoReceber401(resposta, requisicao):
  se requisicao.iniciadaEm < ultimaEntradaEm: repetir(requisicao); retornar   // outra aba já entrou de novo
  revogada = resposta.code em CODIGOS_DE_REVOGACAO
  se lerMarca() existe e nao revogada: retornar                               // já em tratamento
  encerrarSessao(revogada ? "revogada" : "expirada", usuarioDaRequisicao(requisicao))

aoEntrar(conta):                                // antes de abrir qualquer banco da conta
  m = lerMarca()
  se m existe e m.causa == "expirada" e m.usuario == conta.id e agora() - m.desde <= PRAZO_BLOQUEADO:
    removerMarca()                              // rascunhos e fila voltam
  senao se m existe:
    gravarMarca({ ...m, causa: "saida" }); aplicarMarca()   // outra conta ou prazo vencido: apaga a anterior
```

Ciclo do cache de recursos versionado:

```text
NOME_CACHE = "app-estatico-v" + VERSAO_BUILD
PREFIXO    = "app-"

aoInstalar:
  abrir(NOME_CACHE).adicionarTodos(RECURSOS_ESSENCIAIS)   // um falha, versão inteira falha
  // não pular a espera automaticamente

aoAtivar:
  para cada nome em listarCaches():
    se nome começa com PREFIXO e nome != NOME_CACHE: apagar(nome)
  migrarBancoSeNecessario()                       // só o que não pôde ocorrer com a versão antiga ativa

aoRequisitar(req):
  se req é navegação: rede com limite curto (ex.: 3 s), depois cache, depois página offline
  se req é recurso estático: cache primeiro
  se req é dado de API autenticado: rede; não cachear em cache compartilhado
  se req é imagem de resposta: cache e revalida em segundo plano; limitar tamanho

aoReceberMensagem("atualizar agora"):
  pularEspera()                                   // acionada pelo usuário
```

## Referências

**Livros**

- Tal Ater, *Building Progressive Web Apps*, cap. 5 (offline-first) e capítulos sobre IndexedDB e cache — https://www.oreilly.com/library/view/building-progressive-web/9781491961643/ (página da editora retornou 403; o índice foi visto apenas em resultados de busca) — (não aberto: citado por conhecimento consolidado) — embasa: filosofia offline-first, uso de banco do navegador e de cache de requisições; confirmado pelas fontes abertas abaixo.
- Gergely Orosz, *Building Mobile Apps at Scale* — (não aberto: citado por conhecimento consolidado) — embasa: a necessidade de lidar com versões antigas em campo e com migração local entre versões; confirmado em Room (migração) e nas práticas de ciclo de vida de cache.

**Artigos/papers**

- Mathias Bynens / equipe web.dev, "Storage for the web" — https://web.dev/articles/storage-for-the-web — embasa: escolha de mecanismo (cache de requisições, sistema de arquivos privado, banco), cotas por navegador, persistência e despejo, tratamento de estouro de cota.
- Jake Archibald, "The Service Worker Lifecycle" — https://web.dev/articles/service-worker-lifecycle — embasa: instalação, espera, ativação, pular espera, assumir clientes, versionamento e limpeza de caches, armadilhas de nome de script.
- Jake Archibald, "The Offline Cookbook" — https://web.dev/articles/offline-cookbook — embasa: momentos de armazenamento, estratégias de resposta, versionamento, limpeza e persistência.

**Blogs**

- web.dev e jakearchibald.com, citados pelos artigos acima como autoria dos textos (domínios de origem dos artigos; nenhum post adicional aberto).
- WebKit, *Full Third-Party Cookie Blocking and More* — https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/ — embasa: despejo após sete dias de uso do navegador sem interação; contador próprio do aplicativo na tela inicial, sem expectativa de perda dos dados.

**Sites/guias de referência**

- MDN Web Docs, "Storage quotas and eviction criteria" — https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria — embasa: melhor esforço × persistente, critérios de despejo, cotas por navegador, despejo proativo de sete dias, falha de gravação por cota.
- MDN Web Docs, "Using IndexedDB" — https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB — embasa: versionamento e upgrade do banco do navegador, bloqueio e mudança de versão entre abas, durabilidade e aborto de transações, tratamento de erros.
- Android Developers, "Data and file storage overview" — https://developer.android.com/training/data-storage — embasa: tipos de armazenamento móvel (arquivos do app, preferências, banco), critérios de escolha, remoção na desinstalação.
- Android Developers, "Migrate your Room database" — https://developer.android.com/training/data-storage/room/migrating-db-versions — embasa: migração automática e manual, encadeamento por versão, esquemas exportados, teste de migração, recriação destrutiva como último recurso.
- Android Developers, "Android Keystore system" — https://developer.android.com/privacy-and-security/keystore — embasa: cofre de chaves não exportáveis, vínculo a hardware, uso condicionado à autenticação do usuário.
- Apple Developer, "File System Basics" (File System Programming Guide) — https://developer.apple.com/library/archive/documentation/FileManagement/Conceptual/FileSystemProgrammingGuide/FileSystemOverview/FileSystemOverview.html — embasa: diretórios do app, o que entra em backup, o que o sistema pode apagar (cache e temporário), exclusão de backup de arquivos recriáveis.
- MDN, *IDBVersionChangeEvent: oldVersion* — https://developer.mozilla.org/en-US/docs/Web/API/IDBVersionChangeEvent/oldVersion — embasa: versão de origem 0 quando o banco ainda não existe.
