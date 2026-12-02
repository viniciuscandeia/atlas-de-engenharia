---
assunto: identidade-e-acesso
topico: renovacao-e-revogacao-de-credenciais
resumo: "Como manter acesso prolongado com credenciais de vida curta e como cortá-lo: token de renovação rotativo com detecção de reuso, tempos de vida ocioso e absoluto, revogação versus expiração, mecanismos de corte e propagação de eventos."
quando_ler: "ao projetar login persistente, logout, troca de senha, desativação de conta ou mudança de permissão, ao decidir se tokens autocontidos precisam de revogação imediata, ou ao tratar renovação concorrente e suspeita de roubo de token"
relacionados: [identidade-e-acesso/09-sessoes, identidade-e-acesso/10-tokens-de-acesso, identidade-e-acesso/12-autenticacao-por-tipo-de-cliente, identidade-e-acesso/14-autenticacao-federada-e-logon-unico, identidade-e-acesso/25-ciclo-de-vida-de-contas, identidade-e-acesso/08-autenticacao-adaptativa-e-reautenticacao, identidade-e-acesso/03-autenticacao-por-senha]
---
# Renovação e revogação de sessões e tokens

## Conceitos

**Problema.** Credencial longa é cômoda e perigosa: quem a roubar acessa por muito tempo. Credencial curta é segura e incômoda: o usuário reautentica o tempo todo. A solução padrão separa dois papéis: uma credencial de **acesso** de vida curta, apresentada em toda requisição, e uma credencial de **renovação** de vida longa, apresentada raramente a um único emissor para obter novas credenciais de acesso. A superfície exposta com frequência vive pouco; a que vive muito é exposta pouco.

**Sessão com estado no servidor.** O identificador é opaco e o servidor guarda o estado. Revogar é apagar ou marcar o registro e vale na próxima requisição. Renovar é estender prazos ou trocar o identificador. Detalhes de cookie e armazenamento estão em [Sessões](./09-sessoes.md).

**Token autocontido.** Carrega suas afirmações e é validado localmente por assinatura e prazo, sem consultar o emissor. É rápido e escala, e por construção **não pode ser desfeito** depois de emitido: vale até `exp`. Todo mecanismo de revogação sobre ele reintroduz consulta a estado (ou espera expirar). Formato e validação estão em [Tokens de acesso e de identidade](./10-tokens-de-acesso.md).

**Token de renovação.** Credencial longa, de uso restrito ao emissor, que troca por novo token de acesso sem interação do usuário. Fica sempre sujeito a estado no emissor (é o ponto onde a revogação é barata e imediata). Equivale, na prática, a uma sessão longa: tratá-lo com o mesmo rigor de uma sessão.

**Concessão (grant) e família.** A concessão é o consentimento/autenticação original que dá origem a tudo. Com rotação, cada troca gera um token de renovação novo e invalida o anterior. A **família** é a cadeia de todos os tokens de renovação descendentes da mesma concessão e é a unidade de revogação: revogar a concessão derruba a família inteira e os tokens de acesso associados que o sistema consiga alcançar.

**Rotação e detecção de reuso.** Se um token de renovação já trocado reaparece, há duas cópias em circulação (o cliente legítimo e um copiador). O emissor não sabe qual das partes apresentou o token antigo; sabe só que a cadeia foi bifurcada. A resposta segura é revogar a família e obrigar nova autenticação. Atacante que usa primeiro e vítima que usa depois, ou o inverso, caem no mesmo desfecho.

**Dois relógios de vida.**

- **Ocioso (deslizante):** expira se não houver uso por N tempo; cada uso reinicia a contagem.
- **Absoluto:** expira em T desde a autenticação original, independentemente de uso. Impede sessão eterna mantida por renovação contínua.
Valem os dois; o que vencer primeiro encerra. O prazo absoluto é a âncora que força reautenticação periódica e carrega o nível de garantia da autenticação original (ver [Autenticação adaptativa, elevação e reautenticação](./08-autenticacao-adaptativa-e-reautenticacao.md)).

**Revogação versus expiração curta.** Dois pontos de um mesmo eixo:

- **Expiração curta:** a "revogação" é recusar a próxima renovação. Janela de exposição máxima = vida do token de acesso. Custo: mais renovações e dependência do emissor.
- **Revogação imediata:** o recurso consulta estado a cada uso (ou recebe evento). Janela ≈ latência de propagação. Custo: estado, consulta, disponibilidade do componente consultado.
A escolha é função do dano de uma janela de N minutos, não de preferência técnica.

**Mecanismos de corte para tokens autocontidos.**

1. **Lista de negação** de identificadores de token: revoga token individual. Cresce com revogações, por isso cada entrada só precisa viver até o `exp` do token.
2. **Versão de credencial por conta** (ou carimbo "nada emitido antes de"): o token carrega a versão; o recurso compara com a versão corrente da conta. Uma comparação revoga todos os tokens da conta; tamanho de estado constante por conta.
3. **Consulta ao emissor (introspecção):** o recurso pergunta se o token está ativo. Resposta é a mais fresca e a mais cara; pode ser guardada em cache por segundos.
4. **Eventos de revogação:** o emissor publica um fato ("sessão revogada", "credencial alterada", "conta desativada") e cada recurso mantém seu estado local de corte.
5. **Troca de chave de assinatura:** invalida tudo de uma vez; é medida de incidente, não revogação individual (ver [Segurança por design](../seguranca-por-design/)).

**Eventos como fatos, não comandos.** Um evento de segurança afirma o que aconteceu do ponto de vista do emissor; cada receptor decide o que fazer. Não tem prazo de validade próprio (já aconteceu), pode chegar duplicado e fora de ordem, e identifica o sujeito (conta, sessão, dispositivo).

**Fora de escopo.** Invalidação de cache em geral está em [Escalabilidade e performance](../escalabilidade-e-performance/). Rotação de chaves criptográficas e segredos de infraestrutura está em [Segurança por design](../seguranca-por-design/). Onde o cliente guarda o token está em [Autenticação por tipo de cliente](./12-autenticacao-por-tipo-de-cliente.md).

## Regras

1. **DEVE** emitir credencial de acesso curta (minutos) e usar token de renovação ou sessão no servidor para a continuidade. Porque: o tamanho da janela de exposição de um token autocontido é o seu tempo de vida.
2. **DEVE** manter o token de renovação sob estado no emissor, armazenado como hash (nunca em claro) com família, estado, criação, último uso e expiração. Porque: revogação imediata e detecção de reuso exigem estado consultável; vazamento da base não deve entregar credenciais utilizáveis.
3. **DEVE** exigir rotação a cada uso para token de renovação de cliente público (sem como guardar segredo), ou prender o token ao cliente por prova de posse. Porque: sem uma das duas defesas, token roubado é indistinguível do original até expirar.
4. **DEVE** tratar apresentação de token de renovação já consumido como incidente: revogar a família inteira, registrar o evento com conta, cliente, origem e horário, e exigir nova autenticação. Porque: não há como saber qual das duas partes é o atacante.
5. **DEVE** aplicar prazo absoluto e prazo ocioso em sessões e em famílias de tokens de renovação. Porque: só o deslizante permite sessão perpétua; só o absoluto penaliza usuário ativo — o par cobre ambos.
6. **DEVE** vincular o token de renovação ao cliente e à concessão original (escopo e destinatário consentidos) e jamais permitir que a renovação amplie escopo. Porque: o token longo representa tudo o que foi concedido.
7. **DEVE** recalcular as afirmações do novo token de acesso a partir do estado atual da conta e das permissões no momento da renovação, e não copiá-las do token anterior. Porque: é o ponto natural de convergência após mudança de permissão ou desativação.
8. **DEVE** recusar a renovação quando a conta estiver desativada, bloqueada ou a credencial tiver sido trocada depois da emissão da família. Porque: sem essa checagem, a conta desativada continua ativa indefinidamente.
9. **DEVE** invalidar no servidor, no logout, todas as credenciais da mesma sessão lógica (identificador atual, anteriores em período de tolerância, família de renovação), inclusive as que estejam em renovação em curso. Porque: logout que só apaga o cookie local não revoga nada.
10. **DEVE** revogar, na troca ou redefinição de senha, as sessões e famílias de renovação existentes, preservando no máximo a sessão que originou a troca (com identificador novo). Porque: a troca de senha costuma ser reação a suspeita de comprometimento; sessões do invasor precisam cair.
11. **DEVE** revogar tudo da conta e publicar evento na desativação, suspensão ou exclusão. Porque: a desativação precisa valer em minutos, não ao fim do ciclo de vida do token mais longo.
12. **DEVE** regenerar o identificador de sessão após login, elevação de privilégio e troca de papel. Porque: impede fixação de sessão e reaproveitamento de identificador anterior.
13. **DEVE** tornar a revogação idempotente e sempre responder sucesso quando o token já estiver inválido ou for desconhecido, sem revelar existência ou dono. Porque: evita enumeração e permite repetição segura em falha de rede.
14. **DEVE** autenticar o chamador da revogação e restringir quem pode revogar o quê (cliente só os seus; operação global só por credencial dedicada de escopo mínimo). Porque: revogação em massa é vetor de negação de serviço.
15. **DEVE** definir, para cada tipo de operação, a janela máxima aceitável entre decisão de revogar e efeito, e escolher o mecanismo por essa janela. Porque: "revogação imediata" sem número é desejo, não requisito.
16. **DEVE** tratar a expiração curta como garantia final e eventos/listas como aceleradores: se o evento se perder, o corte ocorre no máximo no `exp`. Porque: entrega de evento não é garantida.
17. **DEVE** descartar da lista de negação entradas cujo token já expirou. Porque: tamanho do estado fica limitado por (taxa de revogação × vida do token).
18. **DEVE** exigir identificador único (`jti` ou equivalente) em todo token que possa ser revogado individualmente. Porque: token sem identificador não pode ser listado.
19. **DEVE** tornar o tratamento de renovação concorrente explícito: operação atômica de "consumir se ainda ativo" no armazenamento, mais uma política de tolerância ou serialização no cliente (ver Decisões). Porque: sem isso, duas abas ou duas requisições paralelas disparam falso positivo de reuso e deslogam o usuário.
20. **DEVERIA** limitar a tolerância de reuso a uma janela de segundos e a uma única repetição do mesmo token pelo mesmo cliente, devolvendo o mesmo sucessor já emitido, sem criar um segundo ramo. Porque: janela larga ou repetições ilimitadas anulam a detecção de roubo.
21. **DEVERIA** serializar a renovação no cliente (uma renovação em voo por vez, as demais aguardam o resultado). Porque: elimina a causa da corrida na origem, e funciona com a rotação estrita.
22. **DEVERIA** permitir ao usuário listar suas sessões e dispositivos (origem, agente, início, último uso) e encerrá-las remotamente, e alertá-lo de novos logins. Porque: é a revogação que o próprio usuário consegue acionar ao suspeitar.
23. **DEVERIA** usar uma consulta de estado (introspecção ou verificação de versão) só nas operações sensíveis e deixar o resto em validação local. Porque: concentra o custo onde a janela de exposição é inaceitável.
24. **DEVERIA** publicar eventos de revogação em canal padronizado e assinado, com tipos de evento e identificação de sujeito definidos, e verificar periodicamente o canal. Porque: receptores independentes precisam saber o que cortar e como detectar canal quebrado.
25. **DEVERIA** compartilhar o corte de forma monotônica: o receptor guarda, por sujeito, o maior instante de corte recebido e rejeita credenciais emitidas antes dele. Porque: eventos chegam duplicados e fora de ordem e a operação "max" é idempotente e comutativa.
26. **DEVERIA** reemitir o token de renovação com os mesmos prazos absolutos da família (sem estendê-los) e fazer o prazo ocioso variar por risco do cliente ou da concessão. Porque: renovação não é reautenticação.
27. **EVITAR** colocar permissões detalhadas em tokens de longa duração. Porque: cada mudança de permissão fica invisível até o `exp`.
28. **EVITAR** lista de negação consultada de forma síncrona e centralizada em todo caminho quente sem cache nem plano de falha. Porque: vira ponto único de falha e latência; defina fail-open ou fail-closed por classe de operação.
29. **EVITAR** guardar o token de renovação em claro na base ou nos logs. Porque: o log vira repositório de credenciais.
30. **EVITAR** reativar token ou sessão revogados ao reativar a conta. Porque: a reativação deve exigir nova autenticação.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Aplicação web com cookie de sessão sob seu controle e sem terceiros validando | Sessão com estado no servidor: revogação é apagar o registro, janela ≈ 0 | Token autocontido com renovação |
| Muitos recursos independentes validam o token localmente | Acesso curto (5–15 min) + renovação com rotação; corte por versão de conta e eventos | Introspecção direta se poucos recursos e baixa taxa |
| Dano de 10 min de acesso residual é aceitável (leitura de baixo risco) | Só expiração curta, sem lista de negação | Lista de negação ou versão por conta nas operações sensíveis |
| Dano de minutos é inaceitável (financeiro, administração, dado pessoal sensível) | Introspecção ou verificação de versão na operação sensível, sem cache longo | Eventos de revogação + cache de poucos segundos |
| Precisa revogar um token individual | Lista de negação por identificador com TTL = tempo até o `exp` | Versão de conta se for aceitável derrubar todos |
| Precisa derrubar tudo da conta (senha trocada, desativação, incidente) | Incremento da versão da conta + revogação das famílias + evento | Lista de negação em massa (não escala) |
| Cliente público (aplicação de página única, móvel, desktop) usa renovação | Rotação com detecção de reuso, ou prova de posse por cliente | Cliente confidencial autenticado: renovação restrita ao cliente autenticado, rotação opcional |
| Duas abas ou requisições paralelas renovam o mesmo token | Renovação serializada no cliente + tolerância curta no servidor | Rotação estrita sem tolerância e aceitar logout ocasional (só se o cliente é sempre único) |
| Reuso detectado dentro da janela de tolerância, mesmo cliente | Devolver o mesmo sucessor já emitido | Reuso fora da janela, ou de outro cliente/origem: revogar a família |
| Reuso detectado | Revogar família, registrar, notificar o usuário, exigir autenticação | Nunca apenas ignorar |
| Permissões de um usuário mudaram | Efeito na próxima renovação (≤ vida do acesso); para urgência, evento + versão de conta | Reduzir a vida do acesso para operações críticas |
| Conta desativada | Revogar famílias, incrementar versão, publicar evento, bloquear renovação | Nada é opcional aqui |
| Sistemas externos mantêm sessão própria derivada da sua | Publicar eventos assinados de sessão revogada/credencial alterada; receptores encerram suas sessões | Federação com logout por canal próprio, ver [Autenticação federada e logon único](./14-autenticacao-federada-e-logon-unico.md) |
| Receptor de evento não consegue garantir recebimento | Manter expiração curta como teto + verificação periódica do canal | Consulta ativa (polling) do emissor |
| Sessão longa ("manter conectado") | Família de renovação com ocioso longo e absoluto limitado; reautenticar para operações sensíveis | Sessão curta sem persistência |

**Janelas típicas de partida** (heurísticas, calibre pelo risco): acesso 5–15 min; sessão web ociosa 15–30 min em risco baixo e 2–5 min em alto valor; absoluta de sessão web 4–8 h; renovação persistente: ociosa de dias a poucas semanas e absoluta de semanas a poucos meses.

> Nota (posição minoritária): parte da literatura prefere acesso curto e renovação sem lista de negação alguma, argumentando que qualquer consulta a estado anula a vantagem do token autocontido, e que então se deveria usar sessão opaca. A posição dominante em produção é híbrida: validação local como regra e consulta de estado só onde a janela importa.

> Nota (posição minoritária): há quem trate a tolerância de reuso como falha de segurança por enfraquecer a detecção. A posição dominante a aceita com janela de segundos e restrita ao mesmo cliente, porque a alternativa (falso positivo em renovação paralela) degrada a experiência em escala e leva equipes a desligar a rotação.

## Checklist

**Ao planejar**

- [ ] Defini, por classe de operação, a janela máxima aceitável entre revogar e efeito.
- [ ] Escolhi entre sessão com estado, token autocontido com renovação ou híbrido, e justifiquei pela janela.
- [ ] Defini vida do acesso, prazo ocioso e prazo absoluto de sessão e de família de renovação.
- [ ] Defini o modelo de armazenamento do token de renovação (hash, família, estado, último uso).
- [ ] Defini a política de rotação, de reuso e a tolerância à concorrência (janela, quem pode repetir).
- [ ] Listei os gatilhos de revogação: logout, troca de senha, redefinição, desativação, exclusão, mudança de permissão, suspeita de roubo, ação do usuário em "encerrar sessões".
- [ ] Defini o mecanismo de corte por gatilho (família, conta inteira, token individual).
- [ ] Defini canal e formato de eventos de revogação, consumidores e comportamento se o canal falhar.
- [ ] Defini fail-open ou fail-closed da consulta de estado por classe de operação.
- [ ] Defini a autorização de quem pode revogar (usuário, cliente, administrador, sistema externo).
- [ ] Defini alertas e métricas: reuso detectado, renovações negadas, taxa de revogação, tamanho da lista de negação.

**Ao revisar**

- [ ] A troca de token de renovação é atômica (consumir e emitir sucessor na mesma transação ou comparação-e-troca).
- [ ] Token de renovação não aparece em log, URL, mensagem de erro ou resposta de depuração.
- [ ] Renovação recarrega estado da conta e permissões, e recusa conta desativada ou credencial trocada.
- [ ] Renovação nunca amplia escopo nem estende o prazo absoluto.
- [ ] Logout revoga no servidor todas as credenciais da sessão, inclusive as em tolerância.
- [ ] Troca de senha e desativação derrubam sessões e famílias, e são testadas.
- [ ] Revogação é idempotente, sem vazar existência do token, e autenticada.
- [ ] Lista de negação descarta entradas vencidas; versão de conta é verificada onde exigido.
- [ ] Receptor de evento é idempotente, tolera duplicata e fora de ordem e usa corte monotônico.
- [ ] Teste de concorrência: N renovações paralelas do mesmo token não deslogam o usuário nem criam dois ramos.
- [ ] Teste de roubo: reuso de token antigo derruba a família.
- [ ] Teste de relógio: expiração por ocioso e por absoluto funcionam com desvio de relógio entre nós.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Logout apaga só o cookie ou o token local; o token copiado continua válido | Revogar no servidor a sessão e a família; chamar revogação do emissor |
| Token de acesso vive horas ou dias "para não incomodar" | Acesso curto + renovação; tratar a vida como janela de exposição |
| Token de renovação sem rotação em cliente público, com validade de meses | Rotação com detecção de reuso ou prova de posse, mais prazo ocioso |
| Rotação ativa, mas reuso só devolve erro sem revogar a família | Revogar a família, registrar e notificar |
| Usuários deslogados "aleatoriamente" após abrir várias abas ou em rede lenta | Serializar renovação no cliente e adotar tolerância curta no servidor; retry reenvia o mesmo token |
| Tolerância de reuso de minutos ou ilimitada | Segundos, uma repetição, mesmo cliente; devolver o mesmo sucessor |
| Renovação copia afirmações do token anterior | Recalcular a partir do estado atual |
| Conta desativada continua acessando por horas ou dias | Bloquear renovação, incrementar versão, publicar evento, consulta de estado em operações sensíveis |
| Troca de senha não derruba nenhuma sessão | Revogar as demais sessões e famílias |
| Prazo deslizante sem prazo absoluto | Acrescentar absoluto; reautenticar ao vencê-lo |
| Prazo absoluto sem ocioso | Acrescentar ocioso para encerrar sessão abandonada |
| Lista de negação cresce sem limite | Remover entradas após o `exp`; reduzir a vida do token |
| Revogar toda a conta por lista de identificadores | Versão de credencial por conta |
| Todo recurso consulta o emissor a cada requisição | Validação local + consulta só em operações sensíveis + eventos |
| Evento de revogação tratado como comando ou como única garantia | Fato que o receptor interpreta; expiração curta como teto |
| Receptor processa evento duplicado e reaplica estado antigo | Corte monotônico por sujeito (máximo dos instantes) |
| Revogação devolve 404 para token desconhecido | Sempre sucesso, sem revelar nada |
| Endpoint de revogação em massa acessível a qualquer integração | Credencial dedicada, escopo mínimo, uma por integrador, auditada |
| Token de renovação guardado em claro na base | Guardar hash; comparar por hash |
| Reativação da conta restaura sessões antigas | Revogar tudo na desativação e exigir novo login |

## Exemplo agnóstico

Esquema neutro (SQL padrão) e pseudocódigo. Estados do token de renovação: `ATIVO`, `CONSUMIDO`, `REVOGADO`.

```sql
-- Concessão (raiz da família)
CREATE TABLE concessao (
  id                 UUID PRIMARY KEY,
  conta_id           UUID NOT NULL,
  cliente_id         UUID NOT NULL,
  escopo             TEXT NOT NULL,
  autenticado_em     TIMESTAMP NOT NULL,   -- âncora do prazo absoluto
  expira_absoluto_em TIMESTAMP NOT NULL,
  revogada_em        TIMESTAMP NULL,
  motivo_revogacao   TEXT NULL
);

-- Cadeia de tokens de renovação (um registro por emissão)
CREATE TABLE token_renovacao (
  hash_token        BYTEA PRIMARY KEY,     -- hash do valor entregue; o valor nunca é guardado
  concessao_id      UUID NOT NULL REFERENCES concessao(id),
  estado            TEXT NOT NULL,         -- ATIVO | CONSUMIDO | REVOGADO
  emitido_em        TIMESTAMP NOT NULL,
  expira_ocioso_em  TIMESTAMP NOT NULL,
  consumido_em      TIMESTAMP NULL,
  sucessor_hash     BYTEA NULL             -- para repetição tolerada
);

-- Estado da conta consultado na renovação
-- conta.versao_credencial  INTEGER   (sobe em troca de senha, desativação, incidente)
-- conta.situacao           TEXT      (ATIVA | BLOQUEADA | DESATIVADA)
```

```
TOLERANCIA_SEG = 10
OCIOSO         = 14 dias
ACESSO_TTL     = 10 min

funcao renovar(valor_apresentado, cliente_id):
    h = hash(valor_apresentado)
    iniciar transacao
        t = SELECT * FROM token_renovacao WHERE hash_token = h FOR UPDATE
        se t nulo: rejeitar("invalido")                       // desconhecido: nenhuma informação extra
        c = SELECT * FROM concessao WHERE id = t.concessao_id

        se c.revogada_em != nulo ou agora >= c.expira_absoluto_em: rejeitar("invalido")
        se c.cliente_id != cliente_id: revogar_familia(c, "cliente_diferente"); rejeitar("invalido")

        conta = carregar_conta(c.conta_id)
        se conta.situacao != ATIVA: revogar_familia(c, "conta_inativa"); rejeitar("invalido")
        se c.autenticado_em < conta.credencial_trocada_em: revogar_familia(c, "senha_trocada"); rejeitar("invalido")

        se t.estado == CONSUMIDO:
            se agora - t.consumido_em <= TOLERANCIA_SEG e t.sucessor_hash existe:
                // repetição legítima (corrida ou resposta perdida): mesmo sucessor, nenhum ramo novo
                retornar reemitir_sucessor(t)                 // ver nota abaixo
            senão:
                revogar_familia(c, "reuso_detectado")
                registrar_evento_seguranca(c.conta_id, c.id, "reuso_detectado")
                notificar_usuario(c.conta_id)
                rejeitar("invalido")

        se t.estado != ATIVO ou agora >= t.expira_ocioso_em: rejeitar("invalido")

        novo_valor = gerar_aleatorio_seguro()
        INSERT token_renovacao(hash(novo_valor), c.id, ATIVO, agora, agora + OCIOSO, NULL, NULL)
        UPDATE token_renovacao SET estado=CONSUMIDO, consumido_em=agora,
               sucessor_hash=hash(novo_valor) WHERE hash_token = h
        acesso = emitir_acesso(
            sub        = c.conta_id,
            escopo     = c.escopo ∩ permissoes_atuais(conta),   // recalculado, nunca ampliado
            versao     = conta.versao_credencial,
            id_token   = novo_id(),
            expira_em  = agora + ACESSO_TTL
        )
    confirmar transacao
    retornar (acesso, novo_valor)
```

Nota sobre repetição tolerada: reemitir o sucessor exige ter o valor dele disponível. Duas formas: guardar o valor do sucessor cifrado por poucos segundos, ou, mais simples, tratar a repetição como "emite um irmão" ligado ao mesmo sucessor e marcar ambos para que o primeiro uso de qualquer um consuma o outro. Com cliente que serializa renovações (regra 21), a tolerância é só rede de segurança para resposta perdida.

```
funcao revogar_familia(concessao, motivo):
    UPDATE concessao SET revogada_em = agora, motivo_revogacao = motivo WHERE id = concessao.id
    UPDATE token_renovacao SET estado = REVOGADO WHERE concessao_id = concessao.id AND estado = ATIVO
    publicar_evento("sessao_revogada", sujeito = {conta, concessao}, causa = motivo)

funcao ao_trocar_senha(conta, concessao_atual):
    conta.versao_credencial += 1
    conta.credencial_trocada_em = agora
    para cada c em concessoes_ativas(conta) onde c != concessao_atual:
        revogar_familia(c, "senha_trocada")
    publicar_evento("credencial_alterada", sujeito = conta)

funcao ao_desativar(conta):
    conta.situacao = DESATIVADA
    conta.versao_credencial += 1
    para cada c em concessoes_ativas(conta): revogar_familia(c, "conta_desativada")
    publicar_evento("conta_desativada", sujeito = conta)
```

Lado do recurso (token autocontido de 10 min):

```
funcao autorizar(token, operacao):
    verificar assinatura, emissor, destinatário e expiração localmente
    corte = estado_local.corte_por_sujeito[token.sub]          // alimentado por eventos
    se corte existe e token.emitido_em < corte:  negar
    se token.versao < cache_versao(token.sub, ttl = 30 s):      negar
    se operacao é sensivel:
        se nao introspectar(token.id).ativo:                    negar    // fail-closed
    permitir

funcao ao_receber_evento(ev):
    se ev invalido (assinatura, emissor, tipo): descartar
    corte = max(estado_local.corte_por_sujeito[ev.sujeito], ev.instante)   // idempotente e comutativo
    estado_local.corte_por_sujeito[ev.sujeito] = corte
    para sessoes locais derivadas do sujeito com inicio < corte: encerrar
```

Janela de efeito resultante: logout ou desativação cortam a renovação na hora; acesso já emitido cai em ≤ 10 min no pior caso (evento perdido), em segundos com evento entregue, e na hora em operações sensíveis.

## Referências

**Livros**

- Justin Richer e Antonio Sanso, *OAuth 2 in Action*, cap. 11 (tokens: introspecção e ciclo de vida com revogação) — https://www.manning.com/preview/oauth-2-in-action/chapter-11 — embasa: revogação iniciada pelo cliente, revogação de token de renovação derruba tokens de acesso associados, resposta de sucesso mesmo para token desconhecido, introspecção com cache curto e combinação com validação local.
- Neil Madden, *API Security in Action*, caps. sobre tokens e sessões e sobre autorização por tokens (não aberto: citado por conhecimento consolidado; capítulos sobre tokens autocontidos e sessões) — embasa: estado do servidor para revogação de token autocontido, lista de negação com validade limitada e acesso curto; confirmado também por https://waiting-for-dev.github.io/blog/2017/01/24/jwt_revocation_strategies e pela RFC 7009 abaixo.

**Artigos/papers**

- IETF, RFC 9700, *Best Current Practice for OAuth 2.0 Security*, seção 4.14 (proteção de token de renovação) — https://www.rfc-editor.org/rfc/rfc9700.html — embasa: rotação ou vínculo ao cliente obrigatórios para cliente público, revogação do token ativo quando há reuso, expiração por inatividade, revogação em eventos de segurança como troca de senha e logout.
- IETF, RFC 7009, *OAuth 2.0 Token Revocation* — https://www.rfc-editor.org/rfc/rfc7009.html — embasa: revogação de token de renovação deve alcançar tokens de acesso da mesma concessão, limitação com tokens autocontidos, idempotência (200 para token já inválido), atraso de propagação.
- IETF, RFC 8417, *Security Event Token (SET)* — https://www.rfc-editor.org/rfc/rfc8417.html — embasa: eventos como fatos do emissor, ausência de `exp`, sem ordenação garantida, validação e confidencialidade.
- OpenID Foundation, *Shared Signals Framework 1.0* — https://openid.net/specs/openid-sharedsignals-framework-1_0.html — embasa: papéis transmissor e receptor, fluxos de eventos por push ou poll, tipos de evento de sessão revogada e conta desativada, sujeitos simples e complexos, verificação de fluxo, `txn`.
- IETF (rascunho individual, expirado), *Global Token Revocation* (draft-parecki-oauth-global-token-revocation) — https://datatracker.ietf.org/doc/html/draft-parecki-oauth-global-token-revocation — embasa: revogação global por sujeito, credencial de escopo mínimo para o chamador, exigência de nova autenticação, 204 como "iniciada, não concluída". Rascunho sem endosso do IETF: usar como referência de desenho.

**Blogs**

- Auth0, *Refresh Token Rotation* (documentação) — https://auth0.com/docs/secure/tokens/refresh-tokens/refresh-token-rotation — embasa: definição de família, invalidação de toda a cadeia em reuso e os dois cenários (atacante antes ou depois do cliente legítimo). A página não descreve tolerância à concorrência; a política de tolerância aqui vem de conhecimento consolidado e do raciocínio sobre falso positivo.
- Auth0 Blog, *Denylist JSON Web Token API Keys* — https://auth0.com/blog/denylist-json-web-token-api-keys/ — embasa: identificador único por token, lista de negação com poda por `exp`, cache da verificação com atraso resultante, custo de consulta por requisição.
- *JWT revocation strategies* — https://waiting-for-dev.github.io/blog/2017/01/24/jwt_revocation_strategies — embasa: comparação entre expiração curta, lista de negação e controle por usuário, e seus custos de memória e consulta.

**Sites/guias de referência**

- OWASP, *Session Management Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — embasa: prazos ocioso e absoluto, valores de partida, invalidação de todos os identificadores da sessão lógica no logout, regeneração após mudança de privilégio e de senha, sessões concorrentes e visibilidade ao usuário.
- oauth.net, *Refresh Tokens* — https://oauth.net/2/refresh-tokens/ — embasa: papel do token de renovação, risco maior em cliente público, vínculo por prova de posse, limite de escopo da renovação.
