---
assunto: identidade-e-acesso
topico: modelagem-de-contas-e-identidades
resumo: "Modelo de dados de identidade: pessoa, conta, identidade externa, credencial e identificadores de login separados do identificador interno imutável, com regras de normalização, vinculação e fusão seguras."
quando_ler: "ao modelar as tabelas de usuário/conta, ao adicionar login social ou segundo método de login, ao decidir como comparar e-mails e nomes de usuário, ou ao implementar vinculação e fusão de contas"
relacionados: [identidade-e-acesso/01-fundamentos-de-identidade-e-acesso, identidade-e-acesso/03-autenticacao-por-senha, identidade-e-acesso/05-recuperacao-de-conta-e-verificacao-de-contato, identidade-e-acesso/14-autenticacao-federada-e-logon-unico, identidade-e-acesso/21-organizacoes-grupos-e-administracao-delegada, identidade-e-acesso/22-identidade-de-cargas-de-trabalho, identidade-e-acesso/25-ciclo-de-vida-de-contas]
---
# Modelagem de contas, identidades e credenciais

## Conceitos

**Entidades separadas.** O erro de modelagem mais comum é uma única tabela `usuarios` com e-mail, senha e nome. Cada conceito abaixo muda em ritmo e por motivo diferentes e por isso vira entidade própria:

| Entidade | O que é | Muda quando | Chave |
|---|---|---|---|
| **Pessoa** (ou sujeito) | O ser humano ou a coisa no mundo real. O sistema raramente a conhece de fato; costuma conhecer só a conta. | Raramente. | Opcional: só existe se o domínio precisa agrupar várias contas da mesma pessoa. |
| **Conta** | O registro que o sistema mantém e ao qual direitos, dados e histórico se prendem. É o alvo das referências de todo o resto do sistema. | Ciclo de vida (ativa, suspensa, encerrada). | Identificador interno estável. |
| **Identificador de login** | Valor que o usuário digita para se indicar: e-mail, telefone, nome de usuário. É um atributo da conta, não a conta. | Pode ser trocado, reutilizado por outra pessoa, ou existir em vários por conta. | Valor normalizado, único dentro do seu tipo. |
| **Identidade externa** | Vínculo da conta com um sujeito num provedor de identidade de terceiros. Chave natural: par (emissor, sujeito do emissor). | Quando o usuário vincula ou desvincula. | (emissor, sujeito). |
| **Credencial** | Segredo ou prova que autentica: hash de senha, chave pública de passkey, segredo de OTP, códigos de recuperação. Pertence à conta, não ao identificador. | Rotação, revogação, adição. | Identificador próprio da credencial. |
| **Perfil/atributos** | Nome de exibição, idioma, foto, telefone de contato. Não autentica nada. | Livremente pelo usuário ou por sincronização. | Chave da conta + nome do atributo. |

**Modelo mental.** A conta é um nó estável. Em volta dela giram N identificadores de login, N identidades externas, N credenciais e N atributos, cada um com seu próprio ciclo de vida. Autenticar é: dado um identificador apresentado, localizar a conta, e provar posse de uma credencial vinculada a ela. A partir daí o resto do sistema só enxerga o identificador interno da conta.

**Por que o identificador de login não pode ser a chave da conta.** E-mails e telefones mudam, são reatribuídos (domínio expira, número é reciclado pela operadora), e nome de usuário é liberado e reutilizado. Se ele for a chave, trocar o e-mail exige reescrever todas as referências; pior, quem herdar um e-mail antigo herda o histórico e as permissões da conta anterior. A especificação de federação padrão proíbe tratar e-mail, telefone ou nome como identificador único e define como única chave garantida o par (emissor, sujeito). O sujeito é, nas palavras da especificação, localmente único e nunca reatribuído dentro do emissor, sensível a maiúsculas e de até 255 caracteres ASCII; o mesmo valor de sujeito em dois emissores pode ser pessoas diferentes.

**Identificador interno.** Opaco, estável, imutável, sem significado de negócio, não sequencial nem adivinhável. O formato e a geração estão em [tempo-dinheiro-e-identificadores](../tempo-dinheiro-e-identificadores/); aqui importa a propriedade: nunca muda e nunca é reutilizado, nem após exclusão da conta.

**Fonte de verdade por atributo.** Cada atributo tem um dono: o usuário (nome de exibição), o provedor externo (e-mail verificado pelo provedor), o sistema de RH (cargo), o próprio sistema (data de criação). Registrar a origem do atributo evita que uma sincronização sobrescreva edição do usuário e vice-versa.

**Pessoa em várias organizações.** A pessoa/conta é global; o pertencimento a uma organização é uma entidade de associação (conta, organização, papel, estado). Não duplique a conta por organização, a não ser que a organização exija identidade própria e isolada (ver Decisões). O modelo de tenant está em [multi-tenancy](../multi-tenancy/) e a administração delegada em [21-organizacoes-grupos-e-administracao-delegada](./21-organizacoes-grupos-e-administracao-delegada.md).

## Regras

1. **DEVE** usar um identificador interno opaco, imutável e nunca reutilizado como chave primária da conta e em todas as chaves estrangeiras do sistema. Porque: e-mail, telefone e nome de usuário mudam e são reatribuídos; quem herda o identificador herda a conta.
2. **DEVE** modelar identificadores de login como linhas de uma tabela filha da conta (tipo, valor normalizado, valor original, estado de verificação), não como colunas da conta. Porque: permite vários por conta, troca sem reescrita e histórico.
3. **DEVE** impor unicidade sobre a forma normalizada do identificador, por tipo, com restrição de unicidade no armazenamento, não só em código de aplicação. A unicidade vale para identificadores **verificados**; o não verificado não reserva o valor e não serve para entrar. Porque: reservar valor não verificado deixa um terceiro ocupar o endereço da vítima; e verificar-e-inserir sem restrição perde corrida e cria duas contas para o mesmo identificador.
4. **DEVE** armazenar também o valor original digitado, usando-o só para exibição e nunca para comparação. Porque: o usuário espera ver sua grafia; a comparação precisa ser determinística.
5. **DEVE** normalizar nomes de usuário com uma sequência fixa e versionada: mapeamento de largura, mapeamento de caixa para minúsculas, normalização Unicode forma C, regra bidirecional, e rejeição de pontos de código fora de uma classe de identificadores (símbolos, espaços, invisíveis, formas de compatibilidade). Porque: sem isso, grafias visualmente iguais ou canonicamente equivalentes viram contas distintas, e viabilizam falsificação (homógrafos) e colisão.
6. **DEVE** executar a mesma função de normalização em cadastro, login, recuperação, troca de identificador e busca administrativa. Porque: uma divergência entre caminhos é um defeito de segurança (falso aceite ou falso rejeite).
7. **DEVE** tratar e-mail como identificador de contato verificável, não como identificador de identidade: marcar `verificado` só após prova de posse e exigir verificação antes de usá-lo para login, recuperação ou vinculação. Porque: um e-mail não verificado é só uma afirmação de quem cadastrou.
8. **DEVE** identificar identidade externa pelo par (emissor, sujeito), nunca pelo sujeito sozinho nem pelo e-mail, e compará-los exatamente (sensível a maiúsculas). Porque: o sujeito só é único dentro do emissor, e o e-mail do provedor pode mudar ou ser reatribuído.
9. **DEVE** exigir sessão autenticada na conta existente, mais nova autenticação (reautenticação) da conta de destino ou da identidade a vincular, antes de qualquer vinculação ou desvinculação. Porque: vinculação sem prova de posse das duas pontas é o vetor principal de tomada de conta.
10. **DEVE** vincular automaticamente por e-mail apenas se o provedor for confiável para afirmar e-mail E tiver declarado o e-mail como verificado E a conta local tiver o mesmo e-mail também verificado; em qualquer outro caso, exigir vinculação explícita. Porque: provedores que não verificam e-mail permitem criar uma identidade com o e-mail da vítima e invadir sua conta local.
11. **DEVE** invalidar, ao verificar um e-mail ou ao vincular uma identidade, as sessões e credenciais criadas antes da verificação para aquela conta, e descartar cadastros nunca verificados após prazo curto. Porque: um atacante pode pré-cadastrar o e-mail da vítima, deixar uma sessão aberta ou uma credencial plantada, e esperar a vítima concluir o cadastro (pré-sequestro de conta).
12. **DEVE** ao trocar o e-mail principal: registrar o novo como pendente, exigir confirmação no novo endereço com código de prazo curto e uso único, notificar o endereço antigo, e só então promover. Exigir reautenticação forte antes. Porque: a troca de e-mail é o desvio clássico da verificação de cadastro.
13. **DEVE** garantir que a conta mantenha ao menos um método de autenticação utilizável ao remover credencial ou desvincular identidade. Porque: caso contrário o usuário se tranca para fora, ou a conta fica acessível só por recuperação.
14. **DEVE** notificar o usuário, por canal já verificado, quando identidade, credencial ou identificador for adicionado ou removido. Porque: é o único sinal que o dono legítimo tem de uma intrusão.
15. **DEVE** usar respostas e tempos equivalentes em cadastro, login e recuperação, quer o identificador exista ou não. Porque: caso contrário o sistema revela quais identificadores existem (enumeração), alimentando pré-sequestro e força bruta.
16. **DEVE** separar a conta de serviço da conta humana (tipo explícito, sem senha interativa, com responsável humano ou equipe registrado e credenciais próprias rotacionáveis). Porque: contas de serviço têm ciclo de vida, auditoria e risco diferentes. Ver [22-identidade-de-cargas-de-trabalho](./22-identidade-de-cargas-de-trabalho.md) e [24-chaves-de-api-e-credenciais-de-maquina](./24-chaves-de-api-e-credenciais-de-maquina.md).
17. **DEVERIA** versionar a regra de normalização e guardar a versão usada em cada linha, para migrar quando o padrão Unicode ou a política mudar. Porque: mudar a regra sem versão invalida unicidade já gravada.
18. **DEVERIA** impedir o uso de identificador de login reservado ou pertencente a conta encerrada por período de quarentena antes de reatribuir. Porque: reutilização imediata permite herdar mensagens, convites e vínculos pendentes.
19. **DEVERIA** registrar a origem (fonte de verdade) e a data de cada atributo de perfil que pode ser alterado por mais de uma fonte. Porque: evita sobrescritas silenciosas.
20. **DEVERIA** separar telefone usado como identificador de login do telefone usado como segundo fator ou como contato. Porque: finalidades e riscos diferentes (reciclagem de número, troca de chip).
21. **EVITAR** usar e-mail ou nome de usuário como chave primária, como chave estrangeira em outras tabelas, ou como componente do identificador de sessão/token. Porque: acopla toda a base ao valor mais mutável.
22. **EVITAR** fusão de duas contas existentes com dados próprios por casamento automático de atributos. Porque: uma fusão errada mistura dados de pessoas diferentes e é quase irreversível; ver Decisões.
23. **EVITAR** campos de nome completo obrigatórios e formato único de nome. Porque: nomes não têm estrutura universal; use um campo de nome de exibição e, se a lei exigir, campos legais separados.
24. **EVITAR** comparar identificadores com colação do banco de dados por padrão, funções de caixa dependentes de localidade, ou normalização feita só no cliente. Porque: a colação varia por configuração e idioma, e o cliente é controlado pelo atacante.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Produto novo | Conta com identificador interno + tabelas filhas de identificadores, credenciais e identidades externas desde o início, mesmo que hoje haja um só login | Migrar depois custa reescrever chaves estrangeiras; se já existe tabela única, extrair identificadores e credenciais para tabelas filhas por migração expand/contract |
| Usuário se cadastra com e-mail que já pertence a uma conta | Resposta neutra ("verifique seu e-mail") e e-mail enviado ao dono existente | Mensagem "e-mail já cadastrado" só se a política de produto aceitar o custo de enumeração |
| Login federado chega com e-mail igual ao de conta local | Não vincular. Pedir login na conta local (reautenticação) e só então oferecer vincular | Vínculo automático só se provedor é confiável, e-mail verificado nos dois lados (regra 10) |
| Provedor externo não verifica e-mails | Tratar e-mail dele como não verificado; nunca vincular nem criar conta já "verificada" a partir dele | Se for provedor corporativo controlado pela organização, pode-se confiar via configuração explícita por provedor |
| Duas contas do mesmo usuário precisam virar uma | Fluxo explícito: usuário autentica nas duas, escolhe a conta principal, sistema move identificadores, credenciais, identidades e vínculos; dados de negócio só migram com regra por entidade; auditar; a secundária é encerrada, e seu identificador interno nunca é reutilizado | Se não há prova de posse das duas, não funda: mantenha separadas ou trate por suporte com verificação de identidade forte |
| Vincular identidade que já está vinculada a outra conta | Recusar e orientar a desvincular da outra ou usar o fluxo de fusão | Nunca "roubar" a identidade automaticamente |
| Usuário em várias organizações | Uma conta, N associações (conta, organização, papel, estado) | Contas separadas por organização apenas se a organização é dona da identidade (provisionada e desprovisionada por ela) e exige isolamento; nesse caso, vincule contas por uma pessoa opcional se precisar de visão unificada |
| Organização gerencia a identidade do funcionário (conta gerenciada) | A organização controla credenciais, desprovisionamento e domínio; a conta não pode ser vinculada a identidade pessoal | Conta pessoal convidada para a organização: o usuário mantém o controle da conta |
| Precisa de login por nome de usuário | Aplicar perfil de caixa mapeada (regra 5), classe restrita de caracteres, lista de reservados | Se precisa preservar caixa visível, guarde o original e compare pelo normalizado |
| Telefone como identificador | Verificar posse por código; tratar como reciclável; permitir troca com reautenticação; preferir como contato/segundo fator | Se é o único identificador, planejar recuperação para número reciclado |
| Serviço ou integração precisa de identidade | Conta de serviço de tipo próprio, com credenciais rotacionáveis e responsável | Nunca emprestar conta humana ou compartilhada |
| Várias pessoas precisam do mesmo acesso | Papéis ou grupos aplicados a contas individuais | Conta compartilhada só como exceção temporária e auditada (sem atribuição individual não há rastreabilidade) |

> Nota (posição minoritária): parte dos produtos de consumo usa o e-mail como único identificador e chave de vinculação com provedores sociais, aceitando vinculação automática por e-mail verificado para reduzir atrito. É aceitável apenas sob a regra 10 e com a mitigação de invalidar sessões pré-verificação (regra 11). A posição dominante em guias de segurança é não vincular automaticamente por e-mail e exigir autenticação de ambas as pontas.

> Nota (posição minoritária): alguns guias aceitam nome de usuário como identificador único da conta (chave natural). Só é seguro se for imutável e nunca reatribuído; na prática, usuários querem renomear, então o identificador interno separado segue dominante.

## Checklist

**Ao planejar**

- [ ] Entidades separadas: conta, identificador de login, identidade externa, credencial, perfil.
- [ ] Identificador interno opaco, imutável, nunca reutilizado (inclusive após exclusão).
- [ ] Função única de normalização por tipo de identificador, versionada, com classe de caracteres permitidos.
- [ ] Restrições de unicidade no armazenamento sobre o valor normalizado.
- [ ] Política de vinculação definida: manual com reautenticação; automática só com condições da regra 10.
- [ ] Política de fusão definida (quem autoriza, o que migra, o que se descarta, auditoria).
- [ ] Fonte de verdade por atributo e regra de conflito de sincronização.
- [ ] Modelo de pertencimento a organizações (conta global + associação) decidido.
- [ ] Tipos de conta: humana, serviço, gerenciada por organização, compartilhada (exceção).
- [ ] Quarentena de identificadores liberados e prazo de descarte de cadastros não verificados.
- [ ] Piso de métodos de autenticação por conta (nunca zero).

**Ao revisar**

- [ ] Nenhuma chave estrangeira aponta para e-mail, telefone ou nome de usuário.
- [ ] Cadastro, login, recuperação e troca usam a mesma normalização (procurar comparações com `lower()` ou colação ad hoc).
- [ ] Identidade externa buscada por (emissor, sujeito) com comparação exata; nunca por e-mail.
- [ ] Existe teste para o pré-sequestro: cadastro com e-mail da vítima antes dela, depois login federado com o mesmo e-mail; resultado: contas não se fundem sem prova.
- [ ] Verificação de e-mail invalida sessões e credenciais anteriores da conta ainda não verificada.
- [ ] Troca de e-mail passa por pendente + confirmação + notificação ao endereço antigo.
- [ ] Desvincular/remover credencial não deixa conta sem método de acesso.
- [ ] Respostas e tempos iguais para identificador existente ou inexistente.
- [ ] Eventos de adição/remoção de identidade, credencial e identificador geram notificação e registro de auditoria.
- [ ] Contas de serviço têm tipo, responsável e rotação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tabela de usuários com e-mail como chave primária ou unique + FK de outras tabelas | Introduzir identificador interno, mover e-mail para tabela de identificadores, migrar FKs |
| Busca de conta por `lower(email) = lower(?)` em um lugar e comparação exata em outro | Uma função de normalização compartilhada, aplicada na escrita, com coluna normalizada única |
| Login social cria conta ou vincula ao ver "mesmo e-mail", sem checar verificação | Aplicar regra 10; senão exigir login prévio e vinculação explícita |
| Conta marcada como verificada porque o provedor externo mandou e-mail, sem confiança configurada no provedor | Confiança por provedor; só e-mail declarado verificado por provedor confiável |
| Dois usuários "Ana@x.com" e "ana@x.com" | Unicidade sobre forma normalizada |
| Usuários distintos com nomes que diferem só por caracteres invisíveis, largura ou composição Unicode | Classe de caracteres restrita, NFC, mapeamento de largura |
| Vínculo por sujeito sem emissor, ou emissor ignorado | Chave (emissor, sujeito) |
| Troca de e-mail aplica na hora e envia confirmação depois | Pendente até confirmação; notificar o antigo |
| Cadastro não verificado já cria sessão persistente e permite uso | Conta restrita até verificar; ao verificar, invalidar sessões anteriores |
| Fusão automática de contas que "parecem" a mesma pessoa | Fluxo explícito com autenticação das duas contas |
| Conta humana usada por script/integração | Conta de serviço própria |
| Conta compartilhada (`admin@`) com senha entre pessoas | Contas individuais com papéis; se inevitável, cofre com checkout e auditoria |
| Mensagem "e-mail não cadastrado" no login e "já existe" no cadastro | Respostas neutras e tempos equivalentes |
| Identificador liberado e reatribuído no mesmo dia | Quarentena; nunca reutilizar o identificador interno |
| Atributo de perfil sobrescrito por sincronização a cada login | Marcar fonte de verdade por atributo |
| Pessoa em duas organizações = duas contas com o mesmo e-mail e senhas distintas | Conta única com associações |

## Exemplo agnóstico

Esquema neutro (SQL padrão simplificado):

```sql
-- Conta: só chave estável, tipo e estado. Nada que o usuário escolha.
CREATE TABLE conta (
  id            OPACO PRIMARY KEY,          -- imutável, nunca reutilizado
  tipo          TEXT NOT NULL,              -- 'humana' | 'servico' | 'gerenciada'
  estado        TEXT NOT NULL,              -- ver ciclo de vida de contas
  criada_em     TIMESTAMP NOT NULL
);

-- Identificadores de login: N por conta, único por (tipo, valor normalizado)
CREATE TABLE identificador_login (
  id              OPACO PRIMARY KEY,
  conta_id        OPACO NOT NULL REFERENCES conta(id),
  tipo            TEXT NOT NULL,            -- 'email' | 'telefone' | 'usuario'
  valor_original  TEXT NOT NULL,            -- só exibição
  valor_normal    TEXT NOT NULL,
  versao_norma    INT  NOT NULL,
  verificado_em   TIMESTAMP NULL,           -- NULL = não verificado
  principal       BOOLEAN NOT NULL,
  estado          TEXT NOT NULL,            -- 'ativo' | 'pendente' | 'liberado'
  UNIQUE (conta_id, tipo, valor_normal)
);
-- unicidade no armazenamento, só entre verificados: o não verificado não bloqueia o dono
CREATE UNIQUE INDEX identificador_verificado
  ON identificador_login (tipo, valor_normal) WHERE verificado_em IS NOT NULL;

-- Identidade externa: chave natural (emissor, sujeito), comparação exata
CREATE TABLE identidade_externa (
  id            OPACO PRIMARY KEY,
  conta_id      OPACO NOT NULL REFERENCES conta(id),
  emissor       TEXT NOT NULL,
  sujeito       TEXT NOT NULL,
  email_declarado TEXT NULL,                -- dado do provedor, nunca chave
  email_verificado_pelo_provedor BOOLEAN NULL,
  vinculada_em  TIMESTAMP NOT NULL,
  UNIQUE (emissor, sujeito)                 -- provedores da plataforma; em conexão de organização,
);                                          -- acrescente conexao_id e use UNIQUE (conexao_id, sujeito), ver tópico 14

-- Credencial: pertence à conta, tem ciclo próprio
CREATE TABLE credencial (
  id          OPACO PRIMARY KEY,
  conta_id    OPACO NOT NULL REFERENCES conta(id),
  tipo        TEXT NOT NULL,                -- 'senha' | 'passkey' | 'otp' | 'codigo_recuperacao'
  segredo     BYTES NOT NULL,               -- hash/chave pública, nunca o segredo em claro
  criada_em   TIMESTAMP NOT NULL,
  revogada_em TIMESTAMP NULL
);

-- Pertencimento a organizações: a conta é global
CREATE TABLE associacao (
  conta_id OPACO, organizacao_id OPACO, papel TEXT, estado TEXT,
  PRIMARY KEY (conta_id, organizacao_id)
);
```

Pseudocódigo da normalização e da decisão de vinculação:

```text
funcao normalizar_usuario(s):
    s = mapear_largura(s)
    se contem_fora_da_classe_permitida(s): rejeitar
    s = minusculas(s)            // mapeamento de caixa
    s = NFC(s)
    se viola_regra_bidirecional(s) ou vazio(s): rejeitar
    retornar s

funcao entrar_com_identidade_externa(token_validado):
    chave = (token_validado.emissor, token_validado.sujeito)
    ie = buscar_identidade_externa(chave)          // comparação exata
    se ie existe: retornar abrir_sessao_se_ativa(ie.conta_id)

    // identidade nova: NUNCA vincular só porque o e-mail "bate"
    email_ok = provedor_confiavel(emissor) E token.email_verificado
    conta_local = buscar_conta_por_email_verificado(normalizar_email(token.email)) se email_ok
    se conta_local existe:
        // política conservadora (padrão): exigir prova na conta local
        retornar exigir_login_na_conta_local_e_depois_vincular(conta_local, chave)
    senão:
        em transacao:                              // login simultâneo da mesma identidade: a unicidade barra o segundo,
            conta = criar_conta()                  // que desfaz e recomeça pela busca
            criar_identidade_externa(conta, chave, email_declarado = token.email)
            se email_ok: registrar_email_verificado(conta, token.email)
            // sem email_ok, o e-mail fica só em email_declarado e não vira identificador
        retornar abrir_sessao_se_ativa(conta)

funcao abrir_sessao_se_ativa(conta_id):
    se conta(conta_id).estado != 'ativa': auditar(...); retornar falha_generica()   // vale para todo método de login
    retornar abrir_sessao(conta_id)

funcao vincular(conta_autenticada, token_validado):
    exigir reautenticacao_recente(conta_autenticada)
    chave = (token_validado.emissor, token_validado.sujeito)
    se identidade_externa_existe(chave): recusar
    criar_identidade_externa(conta_autenticada, chave)
    notificar(conta_autenticada, "identidade vinculada")
    auditar(...)

funcao desvincular(conta_autenticada, ie):
    exigir reautenticacao_recente(conta_autenticada)
    em transacao, com a linha da conta travada:    // duas remoções paralelas não deixam a conta sem método
        exigir ie.conta_id == conta_autenticada.id
        se contagem_metodos_de_acesso(conta_autenticada) <= 1: recusar
        remover(ie); auditar(...); inserir_saida("identidade_desvinculada", conta_autenticada)   // aviso ao titular
```

## Referências

**Livros**

- Windley, P. J., *Learning Digital Identity* (O'Reilly, 2023), cap. 1 e 5 (natureza da identidade, relacionamentos e identidade) — http://www.windley.com/archives/2023/01/defining_digital_identity.shtml (artigo do próprio autor, aberto; a página da editora devolveu acesso negado) — embasa: identidade como identificador + atributos + relacionamentos (livro: não aberto: citado por conhecimento consolidado)
- Wilson, Y.; Hingnikar, A., *Solving Identity Management in Modern Applications* (Apress), caps. sobre modelagem de identidade e federação — embasa: separação entre conta, identificador e identidade federada (não aberto: citado por conhecimento consolidado; regras confirmadas pelas demais fontes abertas)

**Artigos/papers**

- OpenID Foundation, *OpenID Connect Core 1.0*, seções 2 (ID Token, `sub`, `iss`), 5.1 (declarações padrão: `email`, `email_verified`) e 5.7 (estabilidade e unicidade de declarações) — https://openid.net/specs/openid-connect-core-1_0.html — embasa: chave (emissor, sujeito), sujeito nunca reatribuído e sensível a maiúsculas, e-mail não é identificador único
- Saint-Andre, P.; Hansen, T., RFC 8265, *Preparation, Enforcement, and Comparison of Internationalized Strings Representing Usernames and Passwords*, seções 3.3 e 3.4 — https://www.rfc-editor.org/rfc/rfc8265.html — embasa: perfis de nome de usuário com caixa mapeada ou preservada, NFC, mapeamento de largura, regra bidirecional, rejeição de pontos de código, comparação octeto a octeto
- Sudhodanan, A.; Paverd, A., *Pre-hijacked accounts: An empirical study of security failures in user account creation on the web* (USENIX Security 2022) — https://www.microsoft.com/en-us/research/publication/pre-hijacked-accounts-an-empirical-study-of-security-failures-in-user-account-creation-on-the-web/ e texto completo https://arxiv.org/pdf/2205.10174 — embasa: cinco classes de pré-sequestro (fusão clássico-federado, sessão não expirada, identificador-cavalo-de-troia, troca de e-mail não expirada, provedor que não verifica), truque da troca de e-mail, 35 de 75 serviços vulneráveis

**Blogs**

- Auth0, *User Account Linking* (documentação) — https://auth0.com/docs/manage-users/user-accounts/user-account-linking — embasa: risco de vinculação insegura, autenticação das duas contas antes de vincular, conta primária × secundária, perfis não mesclados automaticamente

**Sites/guias de referência**

- OWASP, *Authentication Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — embasa: identificadores aleatórios, e-mail como usuário só se verificado, troca de e-mail, enumeração, não vincular automaticamente por e-mail, notificação de vínculo/desvínculo
