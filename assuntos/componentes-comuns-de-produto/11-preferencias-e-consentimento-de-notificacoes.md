---
assunto: componentes-comuns-de-produto
topico: preferencias-e-consentimento-de-notificacoes
resumo: "Como modelar preferências por categoria e canal, provar consentimento, descadastrar com um clique e avaliar tudo isso no momento do envio, separando mensagens obrigatórias das opcionais."
quando_ler: "ao projetar o centro de preferências, o descadastro, o registro de consentimento ou a checagem de preferência antes de enviar qualquer notificação"
relacionados: [componentes-comuns-de-produto/10-arquitetura-de-notificacoes, componentes-comuns-de-produto/12-entregabilidade-de-email, componentes-comuns-de-produto/13-notificacoes-push-sms-e-in-app, seguranca-por-design, ciclo-de-vida-dos-dados, multi-tenancy]
---
# Preferências, consentimento e descadastro de notificações

## Conceitos

**Notificação** é uma mensagem gerada por um evento de produto e entregue por um canal (e-mail, push, SMS, caixa de entrada no aplicativo). O pipeline de geração e entrega está em [Arquitetura de notificações](./10-arquitetura-de-notificacoes.md). Este tópico trata do que decide **se e por onde** uma mensagem pode sair.

**Categoria** é o agrupamento de notificações que o usuário entende e controla ("Cobrança", "Menções", "Novidades do produto"). Categoria não é o tipo técnico do evento: vários tipos de evento mapeiam para uma categoria. Isso evita a explosão de combinações (tipos × canais × usuários) e mantém o centro de preferências legível.

**Canal** é o meio de entrega. **Preferência** é a decisão do usuário (ou o padrão herdado) para um par (categoria, canal). **Frequência** é um atributo opcional da preferência (imediata, resumo diário, resumo semanal, pausa temporária).

**Classes de mensagem**, que determinam as regras:

| Classe | Exemplos | Pode ser desligada? |
|---|---|---|
| Obrigatória (crítica) | alerta de segurança, código de verificação, aviso legal, mudança de termos | Não pelo usuário; apenas o canal pode ser escolhido entre os válidos |
| Transacional/relacional | recibo, confirmação de pedido, aviso de falha de cobrança | Normalmente não; o usuário só controla o canal quando houver alternativa |
| Opcional de produto | menções, comentários, convites, lembretes | Sim, por categoria e canal |
| Marketing/promocional | campanhas, newsletters, ofertas | Sim, e exige opt-in explícito em muitas jurisdições |

**Consentimento** é a manifestação livre, específica, informada e inequívoca do titular para receber uma finalidade por um canal. **Opt-out** é a retirada dessa permissão (ou a recusa de categorias que não dependem de consentimento). **Lista de supressão** é o conjunto de destinatários/endereços para os quais o sistema não pode enviar, independentemente de qualquer preferência (descadastro global, reclamação de spam, rejeição permanente, pedido legal). Preferência é decisão do usuário e é granular; supressão é trava do sistema e é absoluta para o escopo a que se aplica.

**Camadas de herança.** Valores efetivos resultam da composição: padrão da plataforma, padrão da organização, padrão da equipe/grupo, preferência do usuário. A mais específica vence, exceto onde uma camada superior marca a categoria como obrigatória ou como bloqueada.

Base legal e privacidade por design ficam em [segurança por design](../seguranca-por-design/); direitos do titular e retenção em [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/); configuração por tenant em [multi-tenancy](../multi-tenancy/). Aqui só se tratam os mecanismos de produto.

## Regras

### Modelo de preferências

1. **DEVE** modelar preferência como (destinatário, categoria, canal) → estado, com poucas categorias (cerca de 3 a 6 por seção, no máximo dois níveis de agrupamento), nunca por tipo de evento. Porque: preferência por tipo de evento gera matriz ingovernável e telas que ninguém entende.
2. **DEVE** manter um catálogo de categorias versionado, com nome exibido, descrição, canais permitidos, classe (obrigatória, transacional, opcional, marketing) e padrão por classe. Porque: o catálogo é a fonte única que a tela, o motor de envio e a auditoria leem.
3. **DEVE** armazenar apenas exceções ao padrão (linha só quando o valor difere do herdado) ou armazenar o estado explícito com a origem (padrão ou escolha). Porque: sem distinguir "o usuário escolheu" de "valor herdado", uma mudança de padrão da organização ou do produto sobrescreve escolhas ou não alcança ninguém.
4. **DEVE** definir a ordem de resolução por escrito: trava de supressão, depois classe obrigatória, depois preferência do usuário, depois padrão da equipe, da organização e da plataforma. Porque: ordem implícita produz resultados diferentes entre serviços.
5. **DEVERIA** oferecer também controle global por canal ("não quero SMS") e uma pausa temporária (soneca), além do controle por categoria. Porque: o descadastro total é a saída de quem só quer menos volume; alternativas parciais retêm destinatários e reduzem reclamações.
6. **DEVERIA** oferecer frequência (imediata, resumo, desligada) por categoria quando houver volume alto. Porque: reclamação de volume é a primeira causa de descadastro.
7. **EVITAR** opções do tipo "tudo ou nada" para uma categoria que o usuário não consegue entender. Porque: força o desligamento total.

### Categorias obrigatórias

8. **DEVE** definir "obrigatória" como propriedade do catálogo, nunca como flag passada pelo chamador no momento do envio. Porque: um chamador que declara obrigatória uma campanha de marketing burla toda a política.
9. **DEVE** restringir a classe obrigatória aos casos de segurança, verificação de identidade, aviso legal e mudança de condições do serviço, e revisar essa lista com responsável jurídico. Porque: abuso da classe obrigatória é violação regulatória e causa de reclamação em massa.
10. **DEVE** mostrar categorias obrigatórias na tela de preferências com o controle desabilitado e a explicação, em vez de escondê-las. Porque: o usuário precisa saber por que continua recebendo.
11. **DEVE** exigir pelo menos um canal alcançável para categoria obrigatória e usar o canal mais seguro disponível quando o preferido falhar, respeitando bloqueios técnicos (endereço inválido, canal suprimido por reclamação contra o próprio fluxo obrigatório). Porque: obrigatória não significa "ignorar supressão técnica".
12. **EVITAR** misturar conteúdo promocional em mensagem transacional. Porque: a mensagem passa a ser tratada como comercial e deixa de ter a isenção de descadastro; além disso, remetentes e caixas postais recomendam separar os fluxos.

### Consentimento e sua prova

13. **DEVE** registrar o consentimento como evento imutável (apenas acrescentar), nunca como booleano sobrescrito. Porque: a prova exige histórico de concessões e retiradas com data.
14. **DEVE** registrar em cada evento: identificador do titular, canal e endereço/identificador exato, finalidade (categoria), ação (concedeu, retirou, confirmou), data e hora em UTC, origem (formulário, importação, API, suporte, link de descadastro), versão e texto exato (ou hash do texto) apresentado, versão da política, identificador do formulário ou da tela, endereço de rede e agente de usuário quando a coleta for web, e o responsável quando a ação foi tomada por um operador. Porque: o controlador tem o ônus de demonstrar que o consentimento foi obtido de forma válida.
15. **DEVE** tratar o consentimento como específico por finalidade e canal: aceitar "novidades por e-mail" não autoriza SMS nem outra categoria. Porque: autorização genérica é inválida nos principais regimes de proteção de dados.
16. **DEVE** apresentar o pedido de consentimento separado de outros termos, com ação afirmativa (nunca caixa pré-marcada) e sem condicionar o serviço ao consentimento de marketing. Porque: consentimento que não é livre ou inequívoco não vale como prova.
17. **DEVERIA** usar confirmação em duas etapas (opt-in confirmado: mensagem de confirmação com link, o consentimento só vale após o clique) para marketing e para canais de custo alto ou risco de abuso (SMS). Porque: prova o controle do endereço e evita cadastro de terceiros; também reduz armadilhas de spam.
18. **DEVE** tornar a retirada tão fácil quanto a concessão e aplicá-la sem exigir login, senha ou dados adicionais além do identificador do destinatário. Porque: é exigência regulatória e de provedores de caixa postal.
19. **DEVE** preservar o registro de consentimento e de retirada mesmo depois do descadastro, dentro da política de retenção. Porque: a prova do passado é necessária para defesa; a retenção segue [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/).

### Descadastro

20. **DEVE** incluir em toda mensagem de e-mail opcional ou de marketing um link de descadastro visível no corpo e os cabeçalhos padronizados de lista: um cabeçalho de descadastro com URI HTTPS e o cabeçalho de sinalização de um clique (valor fixo "List-Unsubscribe=One-Click"). Porque: a especificação de um clique é o que permite à caixa postal exibir o botão nativo de cancelar inscrição.
21. **DEVE** assinar digitalmente a mensagem (DKIM) cobrindo os dois cabeçalhos de lista. Porque: sem assinatura válida que cubra esses cabeçalhos, o receptor não deve oferecer o um clique.
22. **DEVE** implementar o endpoint de um clique como POST sem autenticação, sem cookie e sem redirecionamento, que identifica destinatário e lista exclusivamente pelo token na URI e conclui o descadastro sem confirmação adicional. Porque: o cliente de e-mail faz o POST em segundo plano; redirecionamento pode converter o POST em GET e falhar.
23. **DEVE** gerar o token como valor opaco, não adivinhável, assinado ou armazenado em servidor, vinculado a (destinatário, escopo, mensagem) e verificado no servidor. Porque: sem isso qualquer pessoa forja descadastros contra terceiros.
24. **DEVE** separar GET (clique do usuário) e POST (um clique) na mesma URI: o GET só mostra a página, com o botão que confirma o descadastro padrão por POST e as alternativas (frequência, categoria, soneca), e **NÃO DEVE** alterar estado; o POST de um clique aplica sem interação. Porque: prefetch e verificadores de segurança de e-mail executam GET sem intenção do usuário e causariam descadastros fantasma.
25. **DEVE** tornar o descadastro idempotente e responder sucesso mesmo se já descadastrado ou se o token estiver expirado para um destinatário já suprimido. Porque: repetições são normais; um erro leva o cliente a insistir ou o usuário a reclamar como spam.
26. **DEVE** aplicar o descadastro imediatamente no estado de preferência e supressão (o prazo legal máximo é teto, não meta) e manter o link válido por pelo menos 30 dias após o envio (mínimo da norma norte-americana; algumas jurisdições exigem mais), preferindo indefinidamente. Porque: a norma citada exige processar em até 10 dias úteis e manter o mecanismo funcional por essa janela; usuários clicam em mensagens antigas.
27. **DEVERIA** limitar o descadastro a uma página de no máximo um clique adicional, sem login e sem pedir informação além do endereço, e oferecer alternativas (menor frequência, outras categorias, soneca) como opções, nunca como obstáculo. Porque: cada clique extra empurra o usuário para o botão de spam, que é pior para a reputação do remetente.
28. **DEVE** definir qual é o escopo do descadastro do link: por padrão, a categoria da mensagem; oferecer na página o descadastro de todas as categorias opcionais. Porque: descadastro amplo demais surpreende; estreito demais gera reclamação.
29. **DEVE** tratar o canal de resposta (SMS "PARAR", resposta de e-mail ao endereço de descadastro, desativação nas configurações do sistema operacional) como evento de descadastro e processá-lo na mesma lista de supressão. Porque: o usuário escolhe o caminho; o sistema precisa respeitar todos.

### Supressão

30. **DEVE** manter uma lista de supressão por canal e endereço (normalizado), separada das preferências, com motivo, origem, data e escopo (global, por remetente, por categoria). Porque: a trava de sistema não pode depender da correção de uma linha de preferência.
31. **DEVE** inserir na supressão: descadastro global, reclamação de spam (feedback loop), rejeição permanente (endereço inexistente), número ou token de push invalidado, pedido de apagamento, e ordem judicial ou regulatória. Porque: enviar de novo para essas origens destrói reputação.
32. **DEVE** dar escopo a cada supressão. `tudo`: endereço inexistente, apagamento e ordem legal. Reclamação de spam: o fluxo em que ocorreu mais todo o opcional e de marketing; mensagem obrigatória de segurança continua, por remetente transacional separado, salvo se a reclamação foi contra esse próprio fluxo, caso em que o canal fica suprimido e a mensagem sai por outro canal ou vira pendência visível na conta. Descadastro: só o escopo escolhido. Porque: confundir os escopos ou bloqueia redefinição de senha e alerta de acesso, ou viola o descadastro.
33. **DEVE** remover da supressão só por ação explícita e comprovada do titular (novo opt-in), nunca por importação em lote ou por reativação automática. Porque: reimportações de planilhas antigas reabilitam endereços descadastrados.
34. **DEVE** guardar a supressão como hash **com chave** (HMAC, chave fora do banco) do endereço quando precisar manter o bloqueio após apagar dados pessoais. Porque: permite respeitar o apagamento sem perder a trava; hash simples de e-mail ou telefone é revertido por dicionário.

### Avaliação no momento do envio

35. **DEVE** avaliar a preferência no momento da **entrega** (imediatamente antes de entregar ao provedor do canal) e não apenas na geração. Porque: entre a geração e a entrega pode haver fila, atraso, retentativa e agendamento; descadastro nesse intervalo precisa valer.
36. **DEVERIA** também avaliar na geração e descartar cedo o que já é inelegível. Porque: evita gastar renderização, fila e custo com mensagens que serão descartadas; é otimização, não substituto da checagem de entrega.
37. **DEVE** registrar o resultado de cada avaliação (enviada, descartada por preferência, suprimida, adiada por horário silencioso) com o motivo e a versão do estado lido. Porque: sem isso não há como responder "por que não recebi" nem provar conformidade.
38. **DEVE** ler o estado de preferência e supressão de uma fonte com leitura fortemente atualizada para a decisão de envio, ou aceitar e documentar uma janela máxima de defasagem. Porque: cache longo faz o sistema enviar para quem acabou de descadastrar.
39. **DEVE** fazer a degradação por canal respeitar as preferências: o canal alternativo (fallback) só é usado se a categoria o permitir para aquele usuário. Porque: o fallback é o caminho típico para enviar por um canal que o usuário desligou.
40. **DEVERIA** aplicar horário silencioso e limite de frequência na mesma etapa de avaliação, com o fuso do usuário, adiando e não descartando as mensagens elegíveis. Porque: uma única decisão evita lógicas divergentes.

### Efeito em mensagens já enfileiradas

41. **DEVE** tratar mensagens em fila, agendadas e em retentativa como sujeitas à avaliação de entrega: o descadastro cancela as pendentes da categoria e do canal afetados (marcando-as como "descartada por preferência"), não apenas as futuras. Porque: o prazo legal conta do pedido, não da próxima geração.
42. **DEVE** distinguir o que não se pode recolher: mensagem já entregue ao provedor do canal não é revogável; documente isso como limite e mantenha o intervalo entre avaliação final e entrega o mais curto possível. Porque: promete-se o que se pode cumprir.
43. **DEVE** tratar resumos (digests) como montagem no momento do envio: filtrar os itens por preferência atual no instante da montagem. Porque: um resumo montado de itens antigos vazaria categorias já desligadas.
44. **DEVERIA** propagar mudanças de preferência por evento (publicado após a gravação confirmada) para serviços que mantêm cópia, com a gravação como fonte da verdade. Porque: um serviço único consultado no envio é mais simples; cópias exigem invalidação confiável.

### Centro de preferências

45. **DEVE** oferecer o centro de preferências em duas portas: autenticada (configurações da conta) e por link com token (sem login) vindo de cada mensagem. Porque: o usuário que quer parar de receber não deve precisar lembrar a senha.
46. **DEVE** limitar o que a página por token permite: alterar preferências de **notificação** do destinatário do token, nunca dados da conta, e expirar ou reemitir o token conforme risco. Porque: o token vive em e-mails encaminhados e arquivados.
47. **DEVE** ser acessível, funcionar em dispositivo móvel e mostrar o estado atual por canal, categoria, frequência e origem do valor (padrão ou escolhido). Porque: preferência que o usuário não vê não é controlável.
48. **DEVERIA** mostrar confirmação do que mudou e oferecer desfazer (reinscrição por um clique) logo após o descadastro. Porque: reduz reclamação de clique acidental. A reinscrição conta como novo consentimento registrado, com origem própria.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Categoria muda o dado de segurança, identidade ou obrigação legal | Classe obrigatória no catálogo; sem controle de liga/desliga; escolha de canal apenas | Classe opcional com padrão ligado |
| É marketing ou promoção | Opt-in explícito (confirmado quando possível); padrão desligado | Transacional/relacional: padrão ligado |
| Muitas categorias técnicas | Mapear tipos de evento para poucas categorias de usuário | Uma categoria por tipo de evento só se cada uma tiver sentido para o usuário |
| Preferência de organização/equipe deve restringir o usuário | Camada com valor travado (bloqueado) acima do usuário | Camada com valor padrão sobrescrevível |
| Descadastro por e-mail de marketing | Cabeçalhos de lista + um clique + link no corpo + página com alternativas | Somente link no corpo se o canal não suportar cabeçalhos |
| Descadastro por SMS | Palavra-chave de saída processada como supressão no canal | Pedido manual via suporte, com mesmo efeito registrado |
| Pedido de consentimento de canal com custo/abuso alto | Opt-in confirmado | Opt-in simples com registro completo |
| Preferência mudada com mensagens na fila | Reavaliar na entrega e descartar as inelegíveis | Nunca confiar só no estado lido na geração |
| Serviço de preferências separado | Consulta síncrona no envio ou cópia local com invalidação por evento | Módulo interno com a mesma interface se o sistema for único |
| Usuário aciona descadastro de categoria obrigatória | Explicar que é obrigatória; oferecer trocar de canal | Nunca ignorar silenciosamente |
| Endereço em supressão global e mensagem obrigatória de segurança | Aplicar a regra do escopo: apagamento, endereço inexistente e ordem legal bloqueiam; descadastro e reclamação contra outro fluxo não bloqueiam | Reclamação contra o próprio fluxo obrigatório: não enviar por esse canal, registrar o motivo e usar outro canal ou pendência visível na conta |
| Importação em lote de contatos | Importar sem consentimento: sem marketing, até haver prova; respeitar a supressão | Importar com registro de origem e prova do consentimento |

> Nota (posição minoritária): parte dos guias de produto sugere que mensagens transacionais "geralmente não podem ser desligadas". A posição dominante em guias de entregabilidade e de regulação é mais fina: transacional isenta de descadastro de marketing, mas o usuário deve poder escolher canal e a mensagem não pode carregar publicidade. Adote a versão fina.

> Nota (posição minoritária): alguns autores defendem um único clique sem nenhuma página intermediária; outros defendem a regra de "dois cliques" (um no e-mail e um na página) com alternativas para reter o usuário. Para o cabeçalho de um clique (iniciado pelo cliente de e-mail), a posição dominante é nenhum passo extra; para o link do corpo, a página intermediária curta é aceita, desde que não exija login nem dados.

## Checklist

**Ao planejar**

- [ ] Catálogo de categorias definido, com classe, canais permitidos, padrão e descrição; mapa de tipos de evento para categoria.
- [ ] Lista de categorias obrigatórias revisada e justificada; marcação é do catálogo, não do chamador.
- [ ] Camadas de herança e ordem de resolução documentadas (supressão, obrigatória, usuário, equipe, organização, plataforma).
- [ ] Esquema de eventos de consentimento imutável com todos os campos de prova.
- [ ] Origem de cada consentimento coberta: formulário, importação, API, suporte, resposta de canal.
- [ ] Desenho do endpoint de descadastro (token, POST sem autenticação, GET separado, idempotência).
- [ ] Cabeçalhos de lista e assinatura incluídos no pipeline de e-mail de marketing.
- [ ] Lista de supressão separada das preferências, com escopos e motivos.
- [ ] Ponto de avaliação na entrega definido, com política de frescor do estado.
- [ ] Regra para mensagens enfileiradas, agendadas, em retentativa e resumos.
- [ ] Prazo máximo de processamento do descadastro e validade mínima do link definidos.
- [ ] Observabilidade: contadores de descartes por motivo, de reclamação e de descadastro por categoria.

**Ao revisar**

- [ ] Nenhum envio ignora a avaliação de entrega (incluindo fallback, resumos e reenvios manuais).
- [ ] Nenhum chamador consegue marcar mensagem como obrigatória.
- [ ] Token de descadastro é opaco, verificado e não permite descadastrar terceiros.
- [ ] GET não altera estado; POST de um clique funciona sem cookie e sem redirecionamento.
- [ ] Descadastro repetido retorna sucesso.
- [ ] Eventos de consentimento nunca são sobrescritos nem apagados fora da política de retenção.
- [ ] Reativação de endereço suprimido só ocorre por novo opt-in do titular.
- [ ] Importações respeitam a supressão e registram origem do consentimento.
- [ ] Tela de preferências mostra obrigatórias desabilitadas com explicação e mostra a origem do valor.
- [ ] Teste: descadastrar com mensagem na fila; descadastrar durante retentativa; mudança de padrão da organização com usuário que já escolheu.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tabela com uma coluna por tipo de evento e canal | Categorias de usuário + linha por (destinatário, categoria, canal) |
| Preferência é um booleano único "receber e-mails" | Granularidade por categoria e canal, com controle global adicional |
| Consentimento guardado como flag sobrescrita | Log imutável de eventos; flag derivada |
| Caixa de consentimento pré-marcada ou atrelada ao aceite dos termos | Ação afirmativa separada, por finalidade |
| Checagem de preferência só na geração | Reavaliar na entrega |
| Parâmetro `force=true` ou `obrigatoria=true` na chamada de envio | Classe vem do catálogo; exceção só por revisão |
| Link de descadastro que exige login ou senha | Token por mensagem, sem autenticação |
| Descadastro por GET que age ao simples carregamento | GET com página de ação; POST de um clique para o cliente de e-mail |
| Endpoint de um clique que responde com redirecionamento | Responder 2xx direto no POST |
| Token sequencial ou derivado do e-mail sem segredo | Token opaco, não adivinhável, verificado |
| Descadastro leva dias para valer ou só atinge mensagens futuras | Efeito imediato, inclusive nas pendentes |
| Reimportação de contatos reativa descadastrados | Supressão consultada em toda importação |
| Mensagem de marketing disfarçada de transacional | Separar fluxos, remetentes e categorias |
| Todas as categorias marcadas obrigatórias "por segurança" | Revisão da lista; marketing nunca é obrigatório |
| Cache de preferência com TTL de horas na decisão de envio | Leitura atual ou defasagem máxima documentada e curta |
| Fallback para SMS ignora que o usuário desligou SMS | Fallback passa pela mesma avaliação |
| Descadastro de uma categoria cancela todas sem avisar | Escopo explícito na página e na confirmação |
| Quem reclamou de uma newsletter deixa de receber redefinição de senha | Reclamação suprime o fluxo em que ocorreu e todo o opcional e marketing; escopo `tudo` só para endereço inexistente, apagamento e ordem legal, ou reclamação contra o próprio fluxo obrigatório |

## Exemplo agnóstico

Esquema neutro (SQL padrão simplificado):

```sql
-- Catálogo: fonte única de categorias e regras
CREATE TABLE categoria (
  id              TEXT PRIMARY KEY,
  classe          TEXT NOT NULL CHECK (classe IN ('obrigatoria','transacional','opcional','marketing')),
  canais_validos  TEXT NOT NULL,          -- lista: 'email,push,sms,inapp'
  padrao_ligado   BOOLEAN NOT NULL,       -- derivado da classe, mas explícito
  versao          INTEGER NOT NULL
);

-- Padrões por camada (organização, equipe); o usuário é a camada final
CREATE TABLE padrao_camada (
  camada          TEXT NOT NULL,          -- 'organizacao' | 'equipe'
  camada_id       TEXT NOT NULL,
  categoria_id    TEXT NOT NULL REFERENCES categoria(id),
  canal           TEXT NOT NULL,
  estado          TEXT NOT NULL CHECK (estado IN ('ligado','desligado')),
  travado         BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (camada, camada_id, categoria_id, canal)
);

-- Escolha do usuário: só exceções ao padrão herdado
CREATE TABLE preferencia_usuario (
  usuario_id      TEXT NOT NULL,
  categoria_id    TEXT NOT NULL REFERENCES categoria(id),
  canal           TEXT NOT NULL,
  estado          TEXT NOT NULL CHECK (estado IN ('ligado','desligado')),
  frequencia      TEXT NOT NULL DEFAULT 'imediata',  -- 'imediata'|'diaria'|'semanal'
  pausado_ate     TIMESTAMP NULL,
  atualizado_em   TIMESTAMP NOT NULL,
  PRIMARY KEY (usuario_id, categoria_id, canal)
);

-- Prova de consentimento: somente acrescenta
CREATE TABLE evento_consentimento (
  id              TEXT PRIMARY KEY,
  usuario_id      TEXT NOT NULL,
  canal           TEXT NOT NULL,
  endereco_hash   TEXT NOT NULL,          -- HMAC do endereço normalizado; chave fora do banco
  categoria_id    TEXT NOT NULL,
  acao            TEXT NOT NULL CHECK (acao IN ('concedeu','confirmou','retirou')),
  ocorrido_em     TIMESTAMP NOT NULL,     -- UTC
  origem          TEXT NOT NULL,          -- 'formulario'|'importacao'|'api'|'suporte'|'link_descadastro'|'resposta_canal'
  texto_versao    TEXT NOT NULL,          -- versão/hash do texto exibido
  politica_versao TEXT NOT NULL,
  contexto        TEXT NULL,              -- rede, agente de usuário, operador, id do formulário
  ator            TEXT NOT NULL           -- 'titular' | 'operador:<id>' | 'sistema'
);

-- Supressão: trava do sistema, separada das preferências
CREATE TABLE supressao (
  canal           TEXT NOT NULL,
  endereco_hash   TEXT NOT NULL,
  escopo          TEXT NOT NULL,          -- 'tudo' | 'marketing' (inclui opcional) | 'categoria:<id>'
  motivo          TEXT NOT NULL,          -- 'descadastro'|'reclamacao'|'rejeicao_permanente'|'apagamento'|'ordem_legal'
  criado_em       TIMESTAMP NOT NULL,
  PRIMARY KEY (canal, endereco_hash, escopo)
);
```

Avaliação no momento da entrega (pseudocódigo):

```text
função avaliar(mensagem, agora):
    cat   = catalogo.obter(mensagem.categoria_id)
    canal = mensagem.canal
    sups  = supressao.buscar(canal, hmac(chave, mensagem.endereco))   # pode haver mais de um escopo

    se algum de sups tem escopo 'tudo':
        retornar DESCARTA(motivo = motivo dele)
    se cat.classe in ('opcional','marketing','transacional') e algum de sups cobre cat:
        retornar DESCARTA(motivo = 'suprimido')

    se canal não está em cat.canais_validos:
        retornar DESCARTA(motivo = 'canal_invalido')

    se cat.classe == 'obrigatoria':
        retornar ENVIA(prova = 'obrigatoria')   # só a supressão 'tudo' bloqueou acima

    estado = resolver(
        usuario  = preferencia_usuario[mensagem.usuario, cat, canal],
        equipe   = padrao_camada['equipe', ...],
        org      = padrao_camada['organizacao', ...],
        plataforma = cat.padrao_ligado,
        # camada com travado=true vence as abaixo dela
    )
    se cat.classe == 'marketing' e o último evento de consentimento não é o exigido
         ('confirmou', se a categoria ou o canal usa opt-in confirmado; senão 'concedeu' ou 'confirmou'):
        retornar DESCARTA(motivo = 'sem_consentimento')

    se estado == 'desligado' ou pausado_ate > agora:
        retornar DESCARTA(motivo = 'preferencia')
    se dentro de horario_silencioso(usuario, agora):
        retornar ADIA(ate = fim_do_silencio)
    se frequencia != 'imediata':
        retornar AGREGA_EM_RESUMO(usuario, categoria)

    retornar ENVIA(versao_estado = estado.versao)
```

Descadastro de um clique (pseudocódigo):

```text
POST /descadastro/{token}        # sem cookie, sem autenticação, sem redirecionamento
    ler o formulário (multipart/form-data ou application/x-www-form-urlencoded)
    exigir campo List-Unsubscribe com valor One-Click
    dados = verificar_token(token)         # opaco, assinado; devolve (destinatário, escopo, mensagem)
    se dados inválido: responder 400
    em transação:
        acrescentar evento_consentimento(acao='retirou', origem='link_descadastro', ...)
        gravar supressao ou preferencia 'desligado' conforme dados.escopo   # idempotente
        cancelar mensagens pendentes do destinatário no escopo (marcar 'descartada_por_preferencia')
    responder 200

GET /descadastro/{token}         # clique humano
    mostrar página com: botão que confirma o descadastro padrão (envia POST), alternativas
    (menor frequência, outras categorias, soneca, descadastrar de tudo opcional)
    carregar a página nunca muda estado: verificadores de link também a abrem
```

## Referências

**Livros**

- Chad S. White, *Email Marketing Rules* (regra dos dois cliques e centro de preferências) — https://www.cmswire.com/digital-marketing/7-burning-questions-about-email-unsubscribes/ (o livro em si não foi aberto: citado por conhecimento consolidado, capítulo sobre descadastro; o artigo do próprio autor, aberto, confirma a regra) — embasa: página de descadastro com alternativas (frequência, tópico, soneca), regra dos dois cliques, efeito do botão de spam.

**Artigos/papers**

- IETF, RFC 8058, *Signaling One-Click Functionality for List Email Headers* — https://www.rfc-editor.org/rfc/rfc8058 — embasa: cabeçalho de sinalização de um clique, POST sem contexto, assinatura DKIM cobrindo os cabeçalhos, proibição de redirecionamento, token opaco verificado.
- IETF, RFC 2369, *The Use of URLs as Meta-Syntax for Core Mail List Commands* — https://www.rfc-editor.org/rfc/rfc2369 — embasa: cabeçalho de descadastro de lista, formas de URL e ordem de preferência, considerações de segurança.

**Blogs**

- SuprSend, *Notification preference center* — https://www.suprsend.com/post/notification-preference-center — embasa: hierarquia seção/categoria/canal, categorias obrigatórias desabilitadas, padrões por classe, checagem antes de cada envio, fallback respeitando preferência.
- Courier, *The product manager's guide to preference management* — https://www.courier.com/blog/pm-guide-to-preference-management — embasa: separação entre lógica de notificação e canal, frequência, registro de consentimento, horário silencioso por fuso.
- Word to the Wise, *Updated M3AAWG Best Practices for Senders* — https://www.wordtothewise.com/2015/03/updated-m3aawg-best-practices-senders — embasa: cabeçalho de lista e botão nativo de cancelar inscrição, descadastro fácil como proteção de reputação, remoção de rejeições permanentes.

**Sites/guias de referência**

- FTC, *CAN-SPAM Act: A Compliance Guide for Business* — https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business — embasa: 10 dias úteis, validade de 30 dias, nenhuma taxa nem dado além do endereço, mensagens transacionais versus comerciais, responsabilidade de terceiros.
- Documentação de requisitos para remetentes em massa de um grande provedor de caixa postal — https://support.google.com/a/answer/81126 — embasa: um clique obrigatório para marketing, cabeçalhos de lista, taxa de spam, separação de remetentes por tipo de mensagem.
- GDPR, art. 7 — https://gdpr-info.eu/art-7-gdpr/ — embasa: demonstrar consentimento, pedido distinguível, retirada tão fácil quanto a concessão (exemplo regulatório).
- LGPD (Lei 13.709/2018), arts. 8 e 9 — https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm — embasa: ônus da prova do consentimento, finalidade específica, revogação por procedimento facilitado (exemplo regulatório).
- M3AAWG, *Sender Best Common Practices* — https://www.m3aawg.org/sites/default/files/doc_files/m3aawg-sender-best-common-practices-aug-27-2026.pdf — aberto, mas o texto do PDF não foi extraído; usado só como indicação da existência do documento, sem regra atribuída a ele. A pesquisa indicou os níveis de consentimento (simples, simples com notificação, confirmado) como posição do documento; verificar o texto antes de citar.
