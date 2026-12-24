---
assunto: integracao-e-legado
topico: consumo-de-webhooks-de-terceiros
resumo: "Como receber notificações de sistemas externos com segurança e confiabilidade: autenticar, persistir e confirmar rápido, processar de forma assíncrona, tolerar duplicatas, desordem e perdas, e recuperar por consulta."
quando_ler: "ao projetar ou revisar um ponto de recepção de notificações enviadas por um terceiro, ou ao investigar eventos duplicados, perdidos, fora de ordem ou rejeitados"
relacionados: [integracao-e-legado/06-consumo-de-apis-de-terceiros, integracao-e-legado/08-indisponibilidade-de-terceiros, integracao-e-legado/10-polling-e-sincronizacao-incremental, integracao-e-legado/11-reconciliacao-com-sistemas-externos, integracao-e-legado/18-operacao-e-observabilidade-de-integracoes, integracao-e-legado/01-fundamentos-de-integracao-entre-sistemas, mensageria-e-processamento-assincrono, apis-e-contratos, seguranca-por-design, resiliencia-e-tolerancia-a-falhas]
---
# Consumo de webhooks de terceiros

## Conceitos

**Webhook** é uma chamada HTTP que o terceiro (emissor) faz ao seu sistema (receptor) quando algo acontece do lado dele. Inverte o sentido do consumo de API: em vez de você consultar ([consumo de APIs](./06-consumo-de-apis-de-terceiros.md)), o emissor empurra. Você não controla quando, quantas vezes, em que ordem nem com que ritmo as chamadas chegam. O emissor define o contrato, a política de reenvio e o prazo de resposta.

Propriedades que o receptor deve assumir como verdadeiras para qualquer emissor:

- **Entrega ao menos uma vez.** O emissor reenvia quando não recebe confirmação de sucesso a tempo. Logo há duplicatas. Entrega exatamente uma vez não existe na prática: existe processamento idempotente.
- **Sem garantia de ordem.** Reenvios, paralelismo no emissor e latências diferentes embaralham os eventos.
- **Janela finita de reenvio.** Passado o limite (horas a dias), o evento é descartado pelo emissor. Evento não confirmado nesse período está perdido, salvo recuperação por consulta ou reenvio manual.
- **Prazo curto de resposta.** Emissores cortam a conexão em poucos segundos (tipicamente 3 a 30 s) e contam como falha.
- **Qualquer um pode chamar a URL.** O endereço é público e a origem não é garantida pela rede. A autenticidade vem da verificação criptográfica, não do endereço.
- **Falha persistente leva à desativação.** Emissores desligam endpoints que falham por muito tempo, às vezes sem aviso útil.

**Modelo mental.** O ponto de recepção é uma porta de entrada com três deveres: (1) provar que a mensagem é autêntica e recente; (2) gravá-la de forma durável; (3) responder sucesso rápido. Todo o resto (regra de negócio, chamadas a outros sistemas, atualização de estado) ocorre depois, de forma assíncrona e idempotente, sobre o registro gravado.

**Autenticidade e frescor.** Esquemas comuns: segredo compartilhado com assinatura HMAC sobre os bytes do corpo; chave assimétrica (o emissor assina, você verifica com chave pública); segredo estático em cabeçalho (fraco: vaza em log e não protege integridade). O carimbo de tempo, quando entra no conteúdo assinado, permite recusar mensagens antigas capturadas e reenviadas por um atacante (**replay**). Assinatura prova origem e integridade, não sigilo: o transporte deve ser cifrado.

**Evento magro versus completo.** Evento completo carrega o estado do objeto. Evento magro carrega só identificadores e o tipo da mudança. O magro reduz exposição de dados, tamanho e problemas de ordem (você busca o estado atual), ao custo de uma chamada de volta. O completo evita a chamada, mas pode estar defasado quando você o processa.

**Duas identidades distintas.** Identificador do evento (estável entre reenvios; base da deduplicação) e carimbo da tentativa (muda a cada reenvio; base do frescor da assinatura). Confundir os dois quebra replay ou deduplicação.

**Registro bruto (inbox).** Tabela ou log append-only com a mensagem recebida como chegou (corpo em bytes, cabeçalhos relevantes, instante de recebimento, resultado da verificação, estado de processamento). Serve de fila durável, trilha de auditoria e fonte de reprocessamento.

Mecanismo genérico de deduplicação, filas e DLQ: [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/). Guarda de segredos e defesa em geral: [segurança por design](../seguranca-por-design/). Webhooks que o seu sistema emite: [APIs e contratos](../apis-e-contratos/).

## Regras

1. **DEVE** verificar a assinatura antes de qualquer outro processamento do corpo. Porque: sem isso qualquer um forja eventos e dispara efeitos de negócio.
2. **DEVE** calcular a assinatura sobre os bytes brutos recebidos, nunca sobre o JSON reserializado. Porque: reserialização muda espaços, ordem de chaves e escapes, e a verificação falha ou, pior, passa por coincidência indevida.
3. **DEVE** comparar assinaturas em tempo constante. Porque: comparação comum vaza informação por tempo de resposta.
4. **DEVE** validar o carimbo de tempo contra o relógio local com tolerância curta (ordem de 1 a 5 minutos, nos dois sentidos) quando o emissor o assina, e manter o relógio sincronizado. Porque: bloqueia replay de mensagens capturadas. Tolerância zero normalmente desliga a checagem: nunca use.
5. **DEVE** usar o identificador de evento (estável entre reenvios) como chave de deduplicação, além do carimbo de tempo, para barrar replay dentro da janela. Porque: o carimbo sozinho deixa aberta a repetição dentro da tolerância, e os emissores geram carimbo novo a cada tentativa.
6. **DEVE** gravar o evento de forma durável e responder 2xx antes de executar lógica de negócio. Porque: processar dentro da requisição estoura o prazo do emissor, gera reenvios e duplicatas e pode levar à desativação do endpoint.
7. **DEVE** responder não-2xx apenas quando quiser mesmo o reenvio: falha de assinatura (401/403), corpo malformado (400) e indisponibilidade real de gravação (5xx). Porque: o código de resposta é o único canal de controle sobre a política de reenvio do emissor.
8. **DEVE** tornar o processamento idempotente, com chave única na deduplicação aplicada de forma atômica com o efeito. Porque: a entrega é ao menos uma vez e processadores concorrentes podem pegar o mesmo evento.
9. **DEVE** tratar a ordem como não garantida: aplicar mudança só se for mais nova que o estado já aplicado (versão, número de sequência ou carimbo do objeto) ou buscar o estado atual na origem. Porque: o evento "atualizado" pode chegar antes do "criado" ou depois do "removido".
10. **DEVE** prever recuperação de eventos perdidos por consulta à origem (reenvio manual do emissor, listagem de eventos por intervalo, polling de reconciliação). Porque: passada a janela de reenvio, o webhook sozinho não recupera nada. Ver [polling e sincronização incremental](./10-polling-e-sincronizacao-incremental.md) e [reconciliação](./11-reconciliacao-com-sistemas-externos.md).
11. **DEVE** buscar o estado atual na origem antes de decisões de alto impacto (dinheiro, acesso, exclusão) quando o evento for magro ou quando a defasagem importar. Porque: o conteúdo do evento é uma dica sobre o passado, não a verdade presente, e a chamada de volta também confirma que o evento ocorreu.
12. **DEVE** isolar o segredo por emissor e, se possível, por endpoint, guardá-lo em cofre de segredos e nunca em log, código ou URL. Porque: o vazamento de um segredo compartilhado compromete todos os que o usam.
13. **DEVE** suportar rotação de segredo sem perda: aceitar mais de um segredo ou assinatura válidos durante a transição. Porque: trocar o segredo em um único instante derruba eventos entre a troca no emissor e a troca no receptor.
14. **DEVE** exigir transporte cifrado com validação de certificado, aceitar apenas o método e o tipo de conteúdo esperados e limitar o tamanho do corpo. Porque: assinatura não dá sigilo, e corpo ilimitado é vetor de abuso.
15. **DEVE** limitar taxa e tamanho no ponto de recepção, mas a limitação deve vir depois da verificação barata e nunca descartar silenciosamente eventos autênticos. Porque: rajadas legítimas existem; descartar sem sinalizar 429/5xx impede o reenvio.
16. **DEVERIA** persistir o evento bruto e o resultado do processamento (recebido, verificado, processado, falho, ignorado) e permitir reprocessar por filtro (tipo, período, estado). Porque: bugs de processamento e mudanças de regra exigem reaplicar eventos sem depender do emissor.
17. **DEVERIA** rejeitar assinatura inválida antes de gravar o corpo inteiro no registro principal, ou gravá-lo em área de quarentena com retenção curta. Porque: evita encher o armazenamento com lixo de atacantes e ainda deixa diagnosticar configuração errada de segredo.
18. **DEVERIA** usar listas de IPs de origem publicadas pelo emissor como defesa adicional, jamais como única. Porque: as faixas mudam e a lista não substitui a assinatura.
19. **DEVERIA** usar uma URL por emissor (e por ambiente), com identificador difícil de adivinhar, separada da API interna e fora de proteções pensadas para navegador (token anti-CSRF, sessão). Porque: isola o abuso, permite rotacionar endereço e evita rejeitar chamadas legítimas de servidor.
20. **DEVERIA** alertar quando o volume de eventos de um emissor cair a zero fora do esperado, quando a taxa de falha de verificação subir ou quando o atraso da fila crescer. Porque: a falha típica é silenciosa: o emissor desativa o endpoint e ninguém percebe. Ver [operação e observabilidade](./18-operacao-e-observabilidade-de-integracoes.md).
21. **DEVERIA** registrar, para cada emissor, a política de reenvio (janela, intervalo, prazo de resposta, regra de desativação, códigos tratados de modo especial) como parte da documentação da integração. Porque: dimensiona fila, tolerância de indisponibilidade e alertas.
22. **EVITAR** processar o evento dentro da requisição HTTP, mesmo que "seja rápido hoje". Porque: a latência de dependências cresce e o prazo do emissor é fixo.
23. **EVITAR** confiar no carimbo ou no tipo do evento para ordenar globalmente. Porque: carimbos têm resolução de segundos e dois eventos distintos podem ter o mesmo valor.
24. **EVITAR** responder 200 a eventos que você não conseguiu gravar. Porque: o emissor considera entregue e a perda é definitiva.
25. **EVITAR** retornar redirecionamento (3xx) no ponto de recepção. Porque: emissores costumam tratar 3xx como falha e não seguem o redirecionamento.
26. **EVITAR** logar o corpo completo, o segredo ou a assinatura em texto aberto. Porque: o corpo costuma ter dados pessoais e a assinatura vazada ajuda replay dentro da janela.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Emissor assina com carimbo no conteúdo assinado | Validar assinatura e tolerância de tempo (1 a 5 min) e deduplicar por identificador do evento | Tratar como risco de replay: deduplicar por identificador por janela longa e buscar estado na origem antes de agir |
| Emissor só oferece segredo estático em cabeçalho | Aceitar com transporte cifrado, lista de IPs do emissor e confirmação por chamada de volta antes de efeitos críticos | Se não há nem lista de IPs nem API de consulta, classificar como integração de baixa confiança e restringir os efeitos permitidos |
| Emissor usa assinatura assimétrica | Manter lista local de chaves públicas confiáveis, nunca aceitar chave enviada na requisição | Com segredo compartilhado, usar um segredo distinto por emissor/endpoint |
| Evento é magro | Buscar o estado atual na origem no processamento assíncrono | Evento completo: usar o conteúdo só se o objeto trouxer versão e ela for maior que a aplicada |
| Evento completo e a decisão é de baixo risco e idempotente por versão | Aplicar direto com guarda de versão | Se não há versão, buscar o estado atual |
| Evento afeta dinheiro, acesso ou exclusão | Confirmar por consulta à origem antes do efeito | Para efeitos reversíveis e de baixo impacto, confiar no evento verificado |
| Chegou evento de objeto desconhecido (ex.: "atualizado" antes de "criado") | Buscar o objeto na origem e criar, ou parquear o evento e reprocessar quando o pai existir | Descartar apenas se a regra de negócio disser que o objeto não interessa; registrar mesmo assim |
| Dois eventos do mesmo objeto chegam concorrentes | Serializar por chave do objeto (partição por identificador) ou usar bloqueio otimista por versão | Se o emissor oferece só carimbo de segundos, tratar empate como "buscar estado atual" |
| Fila interna atrasa além da janela de reenvio do emissor | Não é problema para a entrega (o evento já está gravado): aumentar consumidores, alertar e priorizar | Se a gravação falha, devolver 5xx para forçar reenvio e acionar alerta |
| Rajada acima da capacidade do processamento | Absorver no registro durável (gravação é barata) e drenar em ritmo controlado | Se até a gravação satura, limitar taxa com 429 (o emissor reenvia) e dimensionar a recepção separada do restante do sistema |
| Emissor expõe reenvio manual ou consulta de eventos por período | Usar após indisponibilidade; combinar com reconciliação periódica | Sem isso, polling de reconciliação é a única rede de segurança |
| Segredo precisa girar | Emissor assina com os dois segredos na transição (ou receptor aceita ambos); remover o antigo após o período | Se o emissor só suporta um segredo, agendar a troca em janela de baixo tráfego e reprocessar por consulta o intervalo da troca |
| Endereço do ponto de recepção precisa mudar | Manter o antigo respondendo (ou redirecionando internamente) até zerar tráfego e registrar o novo no emissor | Se o emissor desativa por 410/falhas, reativar e recuperar por consulta o período |
| Emissor desativou o endpoint por falhas | Corrigir a causa, reativar e recuperar o intervalo por consulta ou reenvio | Se não há como recuperar, reconciliar o estado completo |
| Evento inválido de forma permanente (esquema inesperado, tipo desconhecido) | Gravar, responder 2xx e marcar como ignorado ou em quarentena para análise | Responder 4xx apenas se o emissor não reenvia 4xx indefinidamente; verificar a política dele |

> Nota (posição minoritária): parte das fontes recomenda confiar em eventos completos para reduzir chamadas e latência, e a posição dominante em integrações que movem dinheiro ou acesso é tratar o evento como notificação e confirmar o estado na origem. Adote a dominante para efeitos críticos. Outra divergência: o valor da tolerância de carimbo varia de segundos (poucos emissores) a 5 minutos (mais comum); prefira o menor valor que seu relógio e a rede suportem. Também há discussão sobre devolver 4xx para eventos desconhecidos: a prática dominante é aceitar (2xx) e ignorar, para não provocar reenvio inútil nem desativação.

## Checklist

**Ao planejar**

- [ ] Levantei com o emissor: esquema de autenticação, o que é assinado, algoritmo, formato do carimbo, cabeçalhos de identificador e de assinatura.
- [ ] Documentei a política de reenvio: janela total, intervalos, prazo de resposta, códigos tratados de modo especial, regra de desativação e forma de reativação.
- [ ] Decidi o que é a chave de deduplicação (identificador do evento) e onde ela vive, com restrição de unicidade.
- [ ] Defini como ordenar ou neutralizar a desordem (versão do objeto, sequência, busca do estado atual).
- [ ] Defini quais eventos exigem confirmação na origem antes do efeito.
- [ ] Planejei recuperação de eventos perdidos (reenvio do emissor, listagem por período, polling de reconciliação) e a frequência.
- [ ] Desenhei o registro bruto: campos, retenção, índices, estados de processamento, como reprocessar.
- [ ] Separei o ponto de recepção (leve, só verifica e grava) do processamento (assíncrono, escalável à parte).
- [ ] Planejei rotação de segredo e mudança de endereço sem perda, com período de sobreposição.
- [ ] Dimensionei para rajada: capacidade de gravação, limites de taxa, tamanho máximo de corpo, fila e consumidores.
- [ ] Defini onde ficam os segredos, quem rotaciona e com que periodicidade.
- [ ] Defini alertas: silêncio do emissor, falhas de verificação, atraso da fila, crescimento de eventos em quarentena.
- [ ] Combinei ambiente de teste do emissor para gerar eventos de exemplo e reenvios ([sandbox e testes](./07-sandbox-e-testes-de-integracoes-com-terceiros.md)).

**Ao revisar**

- [ ] A verificação usa o corpo bruto, tempo constante e o segredo do emissor correto (ambiente certo).
- [ ] A tolerância de tempo existe e não é zero. O relógio do servidor é sincronizado.
- [ ] A resposta 2xx só sai depois de gravação durável confirmada.
- [ ] Não há chamada a terceiros, cálculo pesado nem transação longa dentro da requisição.
- [ ] A deduplicação é atômica (restrição única), não "consulta e depois grava".
- [ ] O processamento aceita o mesmo evento duas vezes sem efeito duplicado, inclusive em concorrência.
- [ ] Existe guarda contra evento velho sobrescrevendo estado novo.
- [ ] Evento de objeto ainda desconhecido tem caminho definido (buscar, parquear ou ignorar com registro).
- [ ] Eventos que falham no processamento têm novas tentativas com limite e destino final inspecionável.
- [ ] Há como reprocessar um intervalo ou um tipo de evento a partir do registro bruto, de forma idempotente.
- [ ] Rotação de segredo foi ensaiada. Chaves antigas expiram.
- [ ] Corpo, segredo e assinatura não aparecem em logs. Dados pessoais no registro bruto têm retenção definida.
- [ ] O ponto de recepção está fora de CSRF/sessão, sem redirecionamentos, com limite de corpo.
- [ ] Há alerta para queda de volume e para desativação do endpoint pelo emissor.
- [ ] Testes cobrem assinatura inválida, carimbo antigo, duplicata, fora de ordem, corpo malformado, processamento lento e rajada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Handler faz regra de negócio e chamadas externas antes de responder | Gravar no registro bruto, responder 2xx, processar em consumidor assíncrono |
| Emissor reclama de timeouts, reenvia em massa e depois desativa o endpoint | Reduzir o trabalho síncrono ao mínimo (verificar + gravar) e medir p99 do handler |
| Assinatura "verificada" sobre JSON parseado e reserializado; falhas intermitentes | Capturar bytes brutos antes de qualquer parser e verificar sobre eles |
| Comparação de assinatura por igualdade comum de strings | Usar função de comparação em tempo constante da biblioteca criptográfica |
| Nenhuma checagem de carimbo; mesma requisição capturada funciona semanas depois | Validar tolerância de tempo e deduplicar por identificador do evento |
| Tolerância de carimbo zerada ou enorme "para parar de falhar" | Corrigir sincronização de relógio; manter tolerância curta |
| Deduplicação por "select antes de insert" sem restrição única | Restrição única no identificador e inserção que trata conflito como "já visto" |
| Dedup que descarta o evento inteiro quando o efeito original falhou no meio | Marcar estado (recebido, processando, concluído), dar prazo à reserva e retomar os não concluídos, inclusive `processando` com prazo vencido |
| Confundir carimbo da tentativa com carimbo do evento para ordenar | Ordenar por versão do objeto ou carimbo do próprio objeto; na dúvida, buscar o estado |
| Estado local sobrescrito por evento antigo ("cancelado" volta a "ativo") | Guarda de versão: aplicar só se mais novo; ou sempre ler o estado atual |
| Evento "atualizado" chega antes do "criado" e é descartado com erro | Buscar o objeto na origem ou parquear e reprocessar |
| Responde 200 mesmo quando a gravação falhou | Responder 5xx e deixar o emissor reenviar |
| Descarte silencioso de rajada por limitador antes de autenticar ou sem sinal | Absorver em gravação barata; se limitar, devolver 429/5xx para provocar reenvio |
| Um único segredo global, em código, igual em todos os ambientes | Segredo por emissor, endpoint e ambiente, em cofre, com rotação |
| Rotação de segredo com corte seco; pico de rejeições e eventos perdidos | Período de sobreposição com dois segredos válidos; reconsulta do intervalo |
| Nunca ninguém percebeu que o emissor desativou o endpoint | Alerta de silêncio e verificação periódica do estado do endpoint no emissor |
| Webhook como única fonte de verdade; divergência acumulada | Reconciliação periódica por consulta e eventos tratados como aceleradores |
| Eventos sem registro bruto; bug de processamento exige "pedir ao emissor para reenviar" | Registro bruto com reprocessamento local |
| Rota de recepção atrás de login, CSRF ou redirecionamento | Rota dedicada, fora de sessão e de proteção de navegador, sem 3xx |
| Confiança cega no conteúdo do evento para liberar acesso ou pagar | Confirmar na origem antes do efeito |
| Corpo completo com dados pessoais em log de aplicação | Registrar identificador, tipo e resultado; corpo apenas no registro bruto com acesso controlado |

## Exemplo agnóstico

Esquema neutro do registro bruto e da deduplicação:

```sql
CREATE TABLE inbox_evento (
  id                BIGINT PRIMARY KEY,
  emissor           TEXT        NOT NULL,
  evento_id_externo TEXT        NOT NULL,   -- estável entre reenvios
  tipo              TEXT        NOT NULL,
  recebido_em       TIMESTAMP   NOT NULL,
  corpo_bruto       BYTEA       NOT NULL,   -- bytes exatamente como chegaram
  estado            TEXT        NOT NULL,   -- recebido | processando | concluido | falho | ignorado
  tentativas        INT         NOT NULL DEFAULT 0,
  reservado_ate     TIMESTAMP,              -- posse do consumidor; vencida, outro retoma
  proxima_tentativa_em TIMESTAMP,
  ultimo_erro       TEXT,
  UNIQUE (emissor, evento_id_externo)
);
```

Ponto de recepção (leve; só verifica e grava):

```
funcao receber(req, emissor):
    corpo = req.bytes_brutos()                         // antes de qualquer parser
    se tamanho(corpo) > LIMITE_CORPO: retornar 413

    segredos = cofre.segredos_vigentes(emissor)        // 1 ou 2 durante rotação
    id_evento = req.cabecalho("id-do-evento")
    carimbo   = req.cabecalho("carimbo")               // instante da tentativa
    assinaturas = req.cabecalho("assinatura").lista()

    se abs(agora() - carimbo) > TOLERANCIA:            // ex.: 5 min
        retornar 401
    conteudo = id_evento + "." + carimbo + "." + corpo
    ok = qualquer(
        comparar_tempo_constante(hmac(s, conteudo), a)
        para s em segredos, a em assinaturas)
    se nao ok: retornar 401

    tentar:
        inserir inbox_evento(emissor, id_evento, tipo=extrair_tipo(corpo),
                             corpo_bruto=corpo, estado="recebido")
    em conflito de (emissor, evento_id_externo):
        retornar 200                                   // duplicata: já gravado
    em falha de armazenamento:
        retornar 503                                   // pede reenvio ao emissor

    publicar_na_fila_interna(id_inserido)              // se falhar, o varredor pega
    retornar 200
```

Processamento assíncrono (idempotente, tolerante a desordem):

```
funcao processar(id):
    ev = reservar(id)
    // UPDATE ... SET estado='processando', tentativas=tentativas+1, reservado_ate=agora()+PRAZO
    // WHERE id=? AND tentativas < MAX AND (estado='recebido'
    //        OR (estado='falho' AND proxima_tentativa_em <= agora())
    //        OR (estado='processando' AND reservado_ate < agora()))     -- consumidor anterior caiu
    se ev nulo: retornar // outro consumidor pegou, já concluiu ou esgotou as tentativas

    obj_id = extrair_id_objeto(ev.corpo_bruto)
    antes  = repositorio.obter(obj_id)                 // versão local antes da consulta (nulo se não existe)
    r = origem.consultar(obj_id)                       // evento é dica, não verdade
    // tempo esgotado e erro da origem são falha transitória; AUSENTE é só o "não encontrado" explícito

    se ev é de exclusão:
        se r != AUSENTE e não (r.versao > ev.versao_do_objeto):
            adiar(ev, "origem ainda mostra o objeto excluído"); retornar
        se r == AUSENTE:
            em transacao:
                // lápide com versão, não exclusão física: barra o evento velho que chegar depois
                // (versão: a maior entre a do evento e a local; sem nenhuma das duas, não há cópia a remover)
                marcar_removido(obj_id, versao = maior(ev.versao_do_objeto, antes.versao))
                    se a versão local ainda é antes.versao; senão desfazer e adiar(ev)
                marcar(ev, "concluido")
            retornar
        // r mais novo que a exclusão: o objeto foi recriado; segue como atualização
    senao se r == AUSENTE:                             // leitura atrasada na origem, ou excluído depois do evento
        se ev.tentativas < MAX: adiar(ev, "objeto ausente na origem")
        senao se antes existe:  falhar_e_alertar(ev, "cópia local sem objeto na origem")   // não apaga por suposição
        senao:                  marcar(ev, "ignorado", "objeto ausente na origem")
        retornar

    em transacao:
        // upsert condicional: grava só se não há linha local (nem lápide) com versão >= r.versao
        repositorio.gravar_se_mais_novo(obj_id, r)
        marcar(ev, "concluido")                        // evento velho também conclui, sem nada a aplicar

    em erro transitorio: adiar(ev, erro)
    em erro permanente:  falhar_e_alertar(ev, erro)

// adiar: estado='falho', proxima_tentativa_em com recuo exponencial e jitter; em tentativas = MAX, falhar_e_alertar
// falhar_e_alertar: estado='falho', tentativas=MAX (fila de análise; reprocessar zera o contador)
// marcar, adiar e falhar_e_alertar só alteram a linha se ela ainda está 'processando' com o meu reservado_ate
```

Consumidores do mesmo objeto rodam em série (partição por `obj_id`). Sem isso, uma consulta feita antes da exclusão e gravada depois pode recriar a cópia quando o emissor não informa versão; a reconciliação é a rede.

Varredor e recuperação:

```
a cada minuto:
    reenfileirar com tentativas < MAX:
        'recebido' parado há > X minutos                 // a publicação na fila falhou
        'falho' com proxima_tentativa_em vencida
        'processando' com reservado_ate vencido          // o consumidor caiu depois de reservar
    'processando' vencido com tentativas = MAX: marcar 'falho' e alertar

a cada hora (e após qualquer incidente ou rotação de segredo):
    para cada emissor:
        itens = origem.listar_eventos_ou_objetos(desde = ultimo_ponto_confirmado - folga)
        para cada item cujo evento_id_externo ainda nao existe no inbox:
            inserir como se tivesse chegado por webhook (origem = "recuperacao")
```

Ordem de rotação de segredo: (1) gerar novo segredo no emissor mantendo o antigo ativo; (2) receptor passa a aceitar os dois; (3) emissor passa a assinar com o novo; (4) após a janela de reenvio do emissor, remover o antigo no receptor.

## Referências

**Livros**

- Brenda Jin, Saurabh Sahni, Amir Shevat, *Designing Web APIs* (O'Reilly, 2018), cap. 2 "API Paradigms" (cobre webhooks entre os paradigmas de API) — https://www.google.com/books/feeds/volumes?q=isbn:9781492026914 (só descrição do livro; texto do capítulo não aberto: página da editora retornou 403) (não aberto: citado por conhecimento consolidado) — embasa: webhooks como inversão do sentido da chamada (o emissor empurra) e a necessidade de tratar reentrega e segurança; as regras de verificação, replay, duplicata e ordem estão confirmadas pelas fontes abertas abaixo.

**Artigos/papers**

- Standard Webhooks, *Specification* (texto da especificação, ramo principal do repositório) — https://raw.githubusercontent.com/standard-webhooks/standard-webhooks/main/spec/standard-webhooks.md — embasa: identificador de evento estável e carimbo por tentativa, conteúdo assinado, assinaturas múltiplas para rotação sem parada, validação de tolerância, reenvio com recuo exponencial por dias, tratamento de 410/429/3xx, desativação de endpoint, eventos magros versus completos, uso do identificador como chave de idempotência, ausência de garantia de ordem.

**Blogs**

- Svix, *Webhook Best Practices* — https://www.svix.com/resources/webhook-best-practices/ — embasa: receptor idempotente, responder rápido com processamento assíncrono, HMAC sobre corpo bruto com comparação em tempo constante, tolerância de carimbo, política de reenvio com recuo e jitter e fila de mensagens mortas no emissor.

**Sites/guias de referência**

- webhooks.fyi, *Best practices for webhook consumers* — https://webhooks.fyi/best-practices/webhook-consumers — embasa: lista de práticas de segurança e operação do consumidor (corpo bruto, tempo constante, carimbo, lista de IPs, segredo por listener, rotação, chamada de volta à API, 2xx rápido, duplicatas, ordem, reconciliação após indisponibilidade).
- webhooks.fyi, *Replay prevention* — https://webhooks.fyi/security/replay-prevention — embasa: assinatura cobrindo o carimbo, janela típica de 3 a 5 minutos, sincronização de relógio, carimbo de assinatura versus instante do evento, deduplicação por identificador para fechar a janela.
- Standard Webhooks, página inicial — https://www.standardwebhooks.com/ — embasa: ameaças a mitigar (falsificação, replay) e existência de bibliotecas de verificação de referência.
- Documentação de webhooks de um provedor de pagamentos (receber eventos) — https://docs.stripe.com/webhooks — embasa: eventos magros com busca do objeto atual, 2xx antes da lógica, ordem não garantida, duplicatas por identificador de evento, reenvio automático por até três dias e manual por até 15 dias, tolerância de carimbo e aviso contra tolerância zero, rota isenta de CSRF.
- Documentação de boas práticas de webhooks de uma plataforma de código — https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks — embasa: segredo de alta entropia, HTTPS com verificação, lista de IPs do emissor, resposta em até 10 segundos, fila assíncrona, redelivery e identificador de entrega único por evento.
