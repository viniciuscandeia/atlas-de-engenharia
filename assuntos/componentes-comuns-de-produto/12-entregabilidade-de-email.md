---
assunto: componentes-comuns-de-produto
topico: entregabilidade-de-email
resumo: "Como fazer o e-mail do produto chegar à caixa de entrada: autenticação do domínio, reputação, aquecimento, separação de fluxos, devoluções, reclamações, higiene de lista, monitoramento e retentativas."
quando_ler: "ao configurar o envio de e-mail de um produto novo, ao integrar um provedor de envio, ao projetar a supressão de endereços ou ao investigar e-mails indo para spam ou sendo rejeitados"
relacionados: [componentes-comuns-de-produto/10-arquitetura-de-notificacoes, componentes-comuns-de-produto/11-preferencias-e-consentimento-de-notificacoes, componentes-comuns-de-produto/13-notificacoes-push-sms-e-in-app, integracao-e-legado, seguranca-por-design, identidade-e-acesso]
---
# Entregabilidade de e-mail

## Conceitos

**Entregabilidade** é a fração das mensagens enviadas que chega à caixa de entrada do destinatário, e não apenas a fração aceita pelo servidor receptor. Uma mensagem pode ser aceita (resposta SMTP 2xx) e ainda assim ser colocada na pasta de spam ou descartada em silêncio. Entrega ≠ aceitação ≠ caixa de entrada.

O receptor decide com base em três grupos de sinais:

1. **Identidade comprovada**: o remetente é quem diz ser (autenticação).
2. **Reputação**: o histórico do domínio e do endereço de envio (taxas de reclamação, devolução, armadilhas de spam, engajamento).
3. **Mensagem**: conteúdo, estrutura, cabeçalhos e comportamento esperado (descadastro funcional).

### Autenticação do remetente (três mecanismos complementares)

- **Autorização de servidores (SPF)**: o dono de um domínio publica no DNS a lista de hosts autorizados a enviar por ele. O receptor verifica o domínio do envelope (`MAIL FROM`, também chamado de *return-path*) e, opcionalmente, o nome apresentado no `HELO`. Resultados: `pass`, `fail`, `softfail`, `neutral`, `none`, `temperror`, `permerror`. Limite duro: no máximo 10 termos que provocam consulta DNS (`include`, `a`, `mx`, `exists`, `redirect`); ao excedê-lo o resultado é `permerror` e a autenticação por SPF deixa de existir. Só pode haver um registro SPF por nome.
- **Assinatura da mensagem (DKIM)**: o servidor de envio assina cabeçalhos selecionados e o corpo com chave privada; a chave pública fica no DNS sob um *seletor*. O domínio assinante vai na tag `d=`. A assinatura sobrevive a encaminhamento simples (desde que a mensagem não seja alterada), ao contrário do SPF. Seletores permitem várias chaves simultâneas e rotação.
- **Política e alinhamento (DMARC)**: o dono do domínio do cabeçalho `From` (o que o usuário vê) publica uma política e pede relatórios. A mensagem passa quando SPF **ou** DKIM é aprovado **e** o domínio autenticado está *alinhado* ao domínio do `From`. Alinhamento *relaxed* compara o domínio organizacional (`mail.exemplo.com` alinha com `exemplo.com`), que o receptor encontra subindo no DNS a partir do domínio em busca de registros DMARC; *strict* exige igualdade exata. Políticas: `none` (monitorar), `quarantine` (tratar como suspeita), `reject` (rejeitar). Existe modo de teste (`t=y`), que pede ao receptor para aplicar um nível abaixo da política declarada, política separada para subdomínios sem registro próprio (`sp`) e relatórios agregados (`rua`) e de falha (`ruf`).

Relação entre eles: SPF e DKIM provam *algum* domínio; DMARC exige que esse domínio seja o do `From`. Um provedor de envio de terceiros que assina com o domínio dele e usa o return-path dele passa em SPF e DKIM, mas **falha o DMARC** até que você configure assinatura e return-path com o seu domínio (ou subdomínio).

### Reputação

Reputação é um julgamento contínuo do receptor sobre quem envia, atribuído a:

- **Domínio** (o do `From` e o assinante DKIM): hoje o componente dominante, porque trocar de domínio custa mais ao spammer do que trocar de IP.
- **Endereço IP** de envio e a faixa de rede em que ele está.
- **Infraestrutura compartilhada**: em IP compartilhado, o comportamento dos vizinhos afeta você.

Os insumos principais são: taxa de reclamação (usuário marcou como spam), taxa de endereços inexistentes, acertos em armadilhas de spam, engajamento (abertura, resposta, exclusão sem leitura), picos de volume e consistência do padrão de envio.

### Devoluções (bounces)

- **Rejeição síncrona**: o receptor recusa durante a sessão SMTP; o remetente recebe o código na hora.
- **Devolução assíncrona**: o receptor aceita e depois gera uma notificação de status de entrega (DSN) enviada ao return-path, com remetente nulo (`MAIL FROM:<>`) para evitar laços. O DSN traz `Action` (`failed`, `delayed`, `delivered`, ...), `Status` no formato classe.assunto.detalhe e `Diagnostic-Code` com a resposta original.
- Classe do status: `2.x.x` sucesso, `4.x.x` falha temporária persistente, `5.x.x` falha permanente.
- **Devolução definitiva (hard)**: tipicamente 5xx, endereço inexistente ou domínio inexistente. **Temporária (soft)**: tipicamente 4xx, caixa cheia, servidor indisponível, limitação de taxa, greylisting.
- A dicotomia é uma simplificação: algumas "temporárias" são efetivamente permanentes (caixa cheia de conta abandonada) e algumas "definitivas" são problemas técnicos corrigíveis (falha de autenticação, bloqueio por reputação).

### Reclamações e ciclos de retorno (feedback loops)

Quando o usuário marca a mensagem como spam, alguns provedores devolvem uma cópia (formato de relatório de abuso padronizado) ao remetente cadastrado. Outros expõem apenas taxas agregadas em um painel para postmasters. Reclamação é o sinal negativo mais forte de reputação, e o limite aceito pelos grandes provedores é da ordem de décimos de ponto percentual das mensagens entregues.

### Descadastro de um clique

O padrão define dois cabeçalhos: um com URI HTTPS de descadastro e outro declarando o método de um clique via `POST`. Existe porque filtros antispam abrem links automaticamente, e um `GET` descadastraria pessoas sem intenção. A mensagem precisa ter assinatura DKIM válida cobrindo ambos os cabeçalhos. É exigido de remetentes em massa pelos grandes provedores. O fluxo de preferências em si é de [../componentes-comuns-de-produto/11-preferencias-e-consentimento-de-notificacoes.md](./11-preferencias-e-consentimento-de-notificacoes.md).

### Fora do escopo (apontamentos)

- Consumo dos eventos que o provedor de envio dispara (entregue, devolvido, reclamação): [../integracao-e-legado/](../integracao-e-legado/).
- Prevenção de abuso e fraude de contas (cadastros falsos que causam devoluções e reclamações): [../seguranca-por-design/](../seguranca-por-design/).
- Fluxos de verificação de e-mail e recuperação de conta: [../identidade-e-acesso/](../identidade-e-acesso/).
- HTML de e-mail e acessibilidade não são cobertos aqui.
- Arquitetura geral de notificações e canais: [./10-arquitetura-de-notificacoes.md](./10-arquitetura-de-notificacoes.md).

## Regras

### Autenticação

1. **DEVE** publicar SPF, DKIM e DMARC para todo domínio usado no `From`, antes do primeiro envio em produção. Porque: sem os três, grandes provedores rejeitam ou enviam a mensagem para spam, e remetentes em massa são obrigados a tê-los.
2. **DEVE** garantir alinhamento DMARC: o domínio assinante (DKIM `d=`) e/ou o domínio do return-path (SPF) deve ser o mesmo domínio organizacional do `From`. Porque: passar em SPF/DKIM com domínio de terceiro não satisfaz o DMARC.
3. **DEVERIA** preferir alinhamento por DKIM e tratá-lo como mecanismo primário. Porque: DKIM sobrevive a encaminhamento; SPF quebra quando a mensagem é reenviada por outro servidor.
4. **DEVE** começar o DMARC em `p=none` com relatórios agregados, analisar todas as fontes de envio legítimas, corrigi-las e só então avançar por etapas: `p=quarantine; t=y`, `p=quarantine`, `p=reject; t=y`, `p=reject`. **NÃO DEVE** graduar por `pct`: a norma vigente o removeu. Receptor que ainda segue a norma anterior ignora `t` e aplica a política inteira, portanto o inventário de fontes vem antes de qualquer etapa. Porque: endurecer antes de inventariar fontes bloqueia e-mail legítimo (sistemas de cobrança, suporte, RH, marketing de terceiros).
5. **DEVERIA** chegar a `p=reject` (ou `quarantine`) nos domínios usados em transações e em domínios que não enviam e-mail (política `reject` e SPF vazio negando tudo). Porque: impede falsificação do domínio (phishing em nome da marca), que também destrói reputação.
6. **DEVE** manter o SPF abaixo de 10 consultas DNS e com um único registro por nome; terminar com qualificador de negação ou softfail deliberado; evitar o mecanismo `ptr`. Porque: `permerror` anula o SPF, e cadeias de `include` crescem sem aviso quando o provedor muda.
7. **DEVE** usar chaves DKIM de pelo menos 1024 bits e preferir 2048; algoritmo baseado em SHA-256; canonicalização *relaxed* para cabeçalho e corpo; assinar `From`, `To`, `Subject`, `Date`, `Message-ID` e os cabeçalhos de descadastro. Porque: chaves curtas são rejeitadas por provedores; *simple* quebra com reformatação inócua em trânsito.
8. **DEVERIA** rotacionar chaves DKIM em calendário (por exemplo, semestral): publicar o novo seletor, passar a assinar com ele, manter o antigo por período de transição e só então removê-lo. **EVITAR** reutilizar nome de seletor com chave nova. Porque: reutilizar impede distinguir chave expirada de falsificação e quebra mensagens em trânsito.
9. **DEVE** evitar o parâmetro de limite de corpo (`l=`) na assinatura DKIM. Porque: permite anexar conteúdo não assinado depois da assinatura.
10. **DEVE** configurar DNS reverso (PTR) coerente com o nome do host de envio, TLS no envio e mensagens conformes ao formato de mensagem padrão (RFC 5322). Porque: são requisitos mínimos dos grandes provedores.
11. **DEVE** receber os relatórios agregados DMARC em um endereço dedicado e processá-los (ferramenta própria ou serviço). Porque: sem leitura, o relatório não serve para inventariar fontes nem detectar abuso.

### Separação de fluxos e domínios

12. **DEVE** separar o tráfego **transacional** (redefinição de senha, recibo, alerta de segurança) do **promocional/em massa** (campanhas, newsletters) em subdomínios de envio distintos, com chaves DKIM e return-path distintos e, quando o volume justificar, pools de IP distintos. Porque: queda de reputação causada por campanha não pode atrasar ou jogar em spam a mensagem que o usuário está esperando agora.
13. **DEVERIA** separar também por natureza dentro do promocional quando as audiências diferem muito (ex.: clientes ativos vs. prospecção fria). Porque: engajamento e reclamação divergem e contaminam a reputação do conjunto.
14. **DEVE** tratar o `From` de cada fluxo como um endereço estável e reconhecível (nome apresentado só identifica o remetente, sem emoji, sem assunto, sem imitar resposta). Porque: provedores penalizam mudanças e imitação.
15. **EVITAR** enviar mensagem promocional por trás de uma transacional ("aproveite nossa oferta" dentro do recibo). Porque: muda a classificação percebida, aumenta reclamações no fluxo protegido e pode violar o consentimento do usuário.

### Reputação e aquecimento

16. **DEVE** aquecer gradualmente todo novo domínio de envio e todo novo IP dedicado: começar com volumes pequenos para os destinatários mais engajados, dobrar ou crescer por faixas percentuais a cada dia ou semana enquanto as taxas ficam saudáveis, e recuar em caso de adiamentos (4xx de limitação) ou aumento de reclamações. Porque: receptores não têm histórico e tratam picos de remetente novo como indício de spam.
17. **DEVE** respeitar sinais de limitação do receptor: ao receber resposta de cota excedida, pausar o envio para aquele receptor por tempo mínimo e retomar com uma única conexão. Porque: insistir é lido como abuso.
18. **DEVE** manter volume previsível; planejar picos sazonais com aquecimento prévio. **EVITAR** enviar ocasionalmente para a base inteira depois de longo silêncio. Porque: picos súbitos são o padrão clássico de spam.
19. **DEVERIA** enviar primeiro para o segmento mais engajado em lançamentos de novo domínio ou novo conteúdo. Porque: engajamento positivo inicial constrói reputação.
20. **EVITAR** comprar, alugar ou raspar listas. **DEVE** enviar somente a quem consentiu. Porque: gera armadilhas de spam, reclamações e bloqueio.

### Devoluções

21. **DEVE** processar toda devolução automaticamente e alimentar uma **lista de supressão** consultada antes de cada envio, em todos os fluxos que compartilham o domínio. Porque: reenviar a endereços inexistentes é o sinal mais barato de remetente irresponsável.
22. **DEVE** classificar pelo código de status estendido (`5.1.1` usuário inexistente, `5.1.2` domínio inexistente, `5.2.2` caixa cheia, `5.7.x` política/autenticação/reputação, `4.x.x` temporário) e não só pela classe. Porque: `5.7.x` indica problema seu (reputação, autenticação), não do endereço; suprimir o destinatário aí é erro e a causa continua.
23. **DEVE** suprimir imediatamente endereço com devolução definitiva do tipo "usuário/domínio inexistente". Porque: não há ganho em tentar de novo.
24. **DEVE** suprimir endereço após devoluções temporárias repetidas (padrão histórico: três consecutivas em mais de 15 dias, ou sequência equivalente configurável), e tratar caixa cheia persistente como endereço abandonado. Porque: tolera falha momentânea do receptor sem acumular envio a endereços mortos.
25. **EVITAR** suprimir um endereço por **uma única** devolução ambígua ou por devolução cuja causa é bloqueio do remetente. Porque: provedores têm falhas técnicas e respondem "usuário desconhecido" por engano; suprimir demais perde clientes reais.
26. **DEVE** tratar a notificação de status de entrega como não confiável para remoção isolada: só `Action: failed` conta; `delayed` não suprime. Porque: a própria especificação recomenda não remover com base em um único relatório.
27. **DEVE** registrar o motivo e o momento da supressão e oferecer caminho de reversão controlado (por ação do usuário com reconfirmação). Porque: suporte precisa explicar por que o usuário não recebe nada.
28. **DEVE** usar remetente nulo/endereço de retorno dedicado e processável para receber devoluções, e **NUNCA** responder a mensagens automáticas de ausência ou de devolução. Porque: evita laços de e-mail.

### Reclamações e descadastro

29. **DEVE** cadastrar o domínio e os IPs em todos os ciclos de retorno oferecidos pelos provedores e consumir as reclamações automaticamente, suprimindo no ato o fluxo em que a reclamação ocorreu e todo o opcional e promocional. Porque: ignorar reclamação gera mais reclamação e bloqueio.
30. **DEVE** incluir nas mensagens promocionais e de assinatura: cabeçalho de descadastro com URI HTTPS, cabeçalho de um clique com `POST`, assinatura DKIM cobrindo ambos, e também link visível no corpo. Porque: é exigido por grandes provedores e é a alternativa legítima ao botão de spam.
31. **DEVE** executar o descadastro por `POST` sem login, sem cookies e sem redirecionamento, em poucos segundos, e efetivá-lo em até 2 dias (idealmente imediato). A URI deve conter identificador opaco que não possa ser adivinhado para outras pessoas. Porque: a especificação proíbe depender de contexto de sessão e redirecionamentos de `POST` falham.
32. **DEVE** distinguir, na supressão, categorias de mensagem: descadastro promocional não bloqueia transacional essencial; reclamação num fluxo não silencia mensagens obrigatórias de segurança, que saem por subdomínio transacional separado. Se a reclamação foi contra o próprio fluxo obrigatório, suprimir o e-mail e usar outro canal ou pendência visível na conta ([11](./11-preferencias-e-consentimento-de-notificacoes.md)). Porque: bloquear redefinição de senha por causa de uma reclamação de newsletter deixa a conta inacessível.
33. **DEVERIA** usar confirmação dupla de assinatura (*double opt-in*) para listas promocionais e reconfirmação periódica de inativos. Porque: elimina digitação errada, cadastros de terceiros e armadilhas.

### Higiene de lista

34. **DEVE** validar sintaxe e domínio (DNS com MX ou registro de endereço) no cadastro e usar confirmação por link ou código quando o endereço for crítico. Porque: evita devolução na origem.
35. **DEVERIA** definir política de inatividade: sem abertura/clique/atividade por N dias, reduzir frequência, reconfirmar e, sem resposta, parar de enviar promoções. Porque: destinatários inativos ensinam ao provedor que sua mensagem é irrelevante e podem ser armadilhas recicladas.
36. **EVITAR** tratar abertura como sinal confiável. Porque: proteção de privacidade de clientes de e-mail pré-carrega imagens e infla a métrica; use clique, resposta e atividade no produto.
37. **DEVE** normalizar endereços na comparação (domínio em minúsculas; parte local tratada como sensível a maiúsculas apenas se necessário) e manter a supressão por endereço normalizado. Porque: variações reabrem endereços suprimidos.

### Monitoramento

38. **DEVE** medir por fluxo, por domínio de envio e por provedor receptor, em janelas curtas: taxa de rejeição (hard), taxa de adiamento/4xx, taxa de reclamação, taxa de armadilha, volume enviado, latência de entrega e resultado de autenticação. Porque: agregado global esconde um problema em um único receptor.
39. **DEVE** alertar antes do limite do provedor. Referências de ordem de grandeza: reclamações bem abaixo de 0,1% como meta, nunca acima de 0,3%; devolução definitiva em poucos pontos percentuais; adiamentos recorrentes de um receptor como alerta precoce. Porque: o bloqueio costuma chegar depois de dias de degradação.
40. **DEVE** consumir os painéis para postmasters dos grandes provedores e verificar periodicamente a presença de IPs e domínios em listas de bloqueio públicas, com alerta e procedimento de retirada. Porque: é a única visão que o receptor oferece da reputação.
41. **DEVE** analisar os relatórios DMARC para detectar fontes não autorizadas e falhas de alinhamento. Porque: revela serviços esquecidos e falsificação.
42. **DEVERIA** enviar sementes de teste (caixas controladas em provedores relevantes) em mudanças de conteúdo ou de infraestrutura. Porque: mede colocação em caixa de entrada vs. spam, que nenhum evento do provedor de envio informa.

### Conteúdo e estrutura

43. **DEVE** incluir versão em texto simples junto da HTML (multipart/alternative), assunto fiel ao conteúdo, identificação do remetente e endereço físico quando exigido por lei do mercado. Porque: filtros penalizam mensagem só-imagem e assunto enganoso.
44. **DEVE** usar links com domínio consistente com o remetente; evitar encurtadores públicos e domínios de rastreamento sem relação com a marca; servir o domínio de rastreamento sob subdomínio próprio com HTTPS. Porque: domínios de rastreamento compartilhados herdam má reputação.
45. **EVITAR** palavras de spam como único critério de otimização e anexos executáveis; **EVITAR** anexos grandes (prefira link). Porque: o filtro moderno pesa reputação e engajamento muito mais que palavras isoladas.
46. **DEVE** incluir `Message-ID` único, `Date` válido, `Reply-To` quando divergir do `From` e endereço de resposta monitorado. Porque: mensagens sem resposta possível reduzem engajamento e prejudicam a confiança.

### Retentativas e envio

47. **DEVE** tratar respostas 4xx como temporárias e reenfileirar com recuo exponencial, com intervalo mínimo de ~30 minutos entre tentativas ao mesmo destino e tempo total de desistência de 4 a 5 dias (menor para o que são mensagens sensíveis ao tempo). Porque: é o que o protocolo especifica e o que receptores com greylisting esperam.
48. **DEVE** tratar respostas 5xx como permanentes para a mensagem e **NUNCA** repetir. Porque: repetição é abuso.
49. **DEVE** definir, por tipo de mensagem, uma **validade** (por exemplo, código de acesso de 10 minutos não vale reenviar depois de 1 hora) e descartar da fila o que expirou, avisando o produto. Porque: entrega atrasada de mensagem sensível ao tempo é falha de produto, mesmo se "entregue".
50. **DEVE** limitar a taxa por provedor receptor e por conexão, e ajustar dinamicamente a partir das respostas de limitação. Porque: respeitar o limite do receptor é parte da reputação.
51. **DEVE** garantir idempotência na camada de envio do produto (chave por notificação lógica) para que retentativa do **sistema** não duplique o e-mail. Porque: duplicata gera reclamação. Detalhes em [./10-arquitetura-de-notificacoes.md](./10-arquitetura-de-notificacoes.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Novo domínio de envio | SPF + DKIM + DMARC `none` + relatórios; aquecer antes de volume | Domínio existente: auditar fontes via relatórios antes de endurecer |
| Relatórios DMARC mostram só fontes legítimas e alinhadas por ≥ 2-4 semanas | Subir para `quarantine` em teste (`t=y`), depois `quarantine`, depois `reject` pelo mesmo caminho | Permanecer em `none` e corrigir fontes não alinhadas |
| Provedor de envio de terceiros | Configurar domínio de envio próprio (DKIM e return-path no seu domínio) | Se o provedor não permitir, trocar de provedor; alinhamento é requisito |
| Muitos serviços no SPF (> 8 consultas) | Delegar por subdomínio por serviço ou achatar com revisão automatizada | Manter e monitorar o contador |
| Volume baixo (poucos milhares por mês) | Pool compartilhado do provedor, reputação do domínio, atenção à higiene | IP dedicado só com volume alto e constante (suficiente para sustentar reputação própria) |
| Volume alto e sensível (transacional crítico) | IP dedicado ou pool separado para transacional | Subdomínio separado já é o mínimo |
| Mesmo produto, fluxos de natureza diferente | Subdomínios e identidades distintas por fluxo | Um único subdomínio só se todo o tráfego tiver o mesmo perfil de engajamento |
| Devolução `5.1.x` (endereço/domínio inexistente) | Suprimir na hora | Se for `5.7.x`, investigar reputação/autenticação e **não** suprimir o destinatário |
| Devolução `4.x.x` | Retentar com recuo até o prazo; contar falhas consecutivas | Prazo vencido: falha definitiva da mensagem, que soma uma falha ao endereço; aceite zera a contagem |
| Reclamação recebida | Suprimir do promocional imediatamente; revisar a origem do cadastro | Se o fluxo é transacional, investigar mensagem (expectativa do usuário) |
| Provedor não oferece ciclo de retorno com cópia | Usar painel de postmaster + taxa de descadastro como proxy | — |
| Reputação caiu / bloqueio | Parar o fluxo afetado, reduzir a segmento engajado, corrigir causa, reaquecer; pedir retirada em lista de bloqueio com evidência | Não trocar de IP/domínio como primeira resposta: sem corrigir a causa, repete |
| Mensagem é crítica (código, segurança) | Fluxo transacional com validade curta e canal alternativo | Se a entrega não é confirmável, oferecer reenvio controlado e outro canal (ver [./13-notificacoes-push-sms-e-in-app.md](./13-notificacoes-push-sms-e-in-app.md)) |
| Encaminhamento/listas de discussão quebram SPF/DKIM | Contar com DKIM e, se o domínio é muito exposto, considerar assinatura de cadeia de confiança (ARC) pelo receptor | Aceitar perda pontual: DMARC tem limitação conhecida |

> Nota (posição minoritária): parte dos praticantes defende que o aquecimento de IP perdeu importância porque a reputação passou a ser predominantemente do domínio. A posição dominante, adotada aqui, é aquecer **ambos**: domínio e IP novos precisam de escalada gradual. Outra divergência é sobre o `~all` do SPF: a especificação trata `fail` (`-all`) como a única negação definitiva, mas muitos operadores usam `~all` por segurança com DMARC; adote `-all` quando o inventário de remetentes é completo e `~all` durante a fase de descoberta.

> Nota (posição minoritária): alguns defendem tratar "devolução temporária" como nunca suprimível. A prática dominante, e a de especialistas em entregabilidade, é suprimir após repetição, porque "caixa cheia" persistente indica conta abandonada.

## Checklist

**Ao planejar**

- [ ] Inventário de todas as fontes que enviam e-mail em nome do domínio (aplicação, suporte, cobrança, marketing, ferramentas internas).
- [ ] Domínios/subdomínios de envio definidos por fluxo (transacional, promocional, outros) e identidade de `From` estável por fluxo.
- [ ] SPF, DKIM (≥ 1024, preferir 2048 bits) e DMARC planejados com alinhamento; endereço para receber relatórios agregados.
- [ ] Plano de aquecimento (curva de volume, segmento inicial, critérios para recuar).
- [ ] Modelo de dados da lista de supressão: endereço normalizado, motivo, origem, data, categoria afetada, reversão.
- [ ] Pipeline automático de devoluções e reclamações (consumo dos eventos do provedor), regras de classificação por código estendido.
- [ ] Descadastro de um clique por `POST` com identificador opaco e efetivação rápida.
- [ ] Política de retentativa, validade por tipo de mensagem e limites de taxa por receptor.
- [ ] Painel e alertas: reclamação, rejeição, adiamento, volume, autenticação, listas de bloqueio, por receptor.
- [ ] Rotina de rotação de chaves DKIM e de revisão do SPF.

**Ao revisar**

- [ ] DMARC passa para cada fluxo com domínio **alinhado** (verificar cabeçalho de resultado de autenticação em mensagens reais recebidas).
- [ ] SPF dentro de 10 consultas; um único registro; sem `ptr`.
- [ ] Chave DKIM atual, seletor único, sem `l=`, cabeçalhos de descadastro assinados.
- [ ] Transacional e promocional não compartilham subdomínio de envio, return-path nem chave.
- [ ] Nenhuma mensagem promocional sai sem descadastro funcional testado de ponta a ponta com `POST` sem sessão.
- [ ] Supressão é consultada antes do envio por **todos** os caminhos (incluindo scripts, filas de reprocessamento e ferramentas de suporte).
- [ ] Devolução `5.7.x` não suprime destinatário; devolução `5.1.1` suprime.
- [ ] Reclamações geram supressão automática.
- [ ] Reenvio do sistema é idempotente; mensagens expiradas são descartadas.
- [ ] Alertas disparam antes dos limites dos provedores.
- [ ] Texto simples presente; links e domínio de rastreamento coerentes com a marca.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Mensagens do produto passam em SPF/DKIM mas falham no DMARC | Configurar assinatura e return-path com o domínio próprio no provedor de envio |
| Redefinição de senha cai em spam depois de uma campanha | Separar transacional e promocional (subdomínio, chave, pool de IP) |
| Primeiro envio de domínio/IP novo para toda a base de uma vez | Aquecimento gradual, segmento engajado primeiro |
| Registro SPF com `include` aninhado em dezenas de serviços, `permerror` esporádico | Auditar, remover serviços mortos, delegar por subdomínio |
| Mesmo endereço recebe e-mail dias depois de devolver `user unknown` | Supressão automática central e consultada em todos os caminhos |
| Todo 5xx suprime o destinatário | Classificar por status estendido; `5.7.x` é problema do remetente |
| Toda 4xx é tratada como definitiva (ou nunca como definitiva) | Recuo com limite de tempo e contagem de falhas consecutivas |
| DMARC em `p=none` há anos sem ninguém ler relatórios | Processar relatórios e avançar de política |
| `p=reject` ligado sem inventário de fontes | Voltar para `none`, inventariar, avançar por etapas com `t=y` |
| Registro DMARC com `pct` entre 1 e 99 como plano de graduação | `pct` é histórico: receptor conforme à norma vigente o ignora e aplica a política inteira; usar `t=y` e graduar por subdomínio |
| Link de descadastro só abre página com login ou captcha | Um clique por `POST`, sem sessão; página de confirmação opcional apenas após o efeito |
| Descadastro por `GET` que efetiva sozinho | Exigir `POST` (scanners de link disparam `GET`); `GET` mostra confirmação |
| Lista comprada ou raspada | Interromper; só consentimento verificável |
| Medir sucesso só por "aceito pelo provedor" | Medir caixa de entrada vs. spam com sementes, painéis de postmaster e engajamento |
| Reputação ruim resolvida trocando de IP/domínio | Corrigir causa (lista, conteúdo, autenticação), depois reaquecer |
| Seletor DKIM reutilizado com chave nova | Novo nome de seletor por rotação |
| Contagem de aberturas como principal métrica | Usar cliques, respostas, atividade e reclamação |
| Reenvio automático duplica e-mails | Chave de idempotência por notificação lógica |
| Todo tráfego, inclusive alertas de segurança, bloqueado por um descadastro | Supressão por categoria; essenciais mantidos |

## Exemplo agnóstico

DNS (formas genéricas, ilustrativas):

```
# Subdomínios de envio por fluxo
notify.exemplo.com   -> transacional
news.exemplo.com     -> promocional

# SPF do return-path de cada fluxo (<=10 consultas)
bounce.notify.exemplo.com TXT "v=spf1 ip4:203.0.113.0/28 include:relay-transacional.provedor.example -all"

# DKIM: seletor por fluxo e por rotação
s2026a._domainkey.notify.exemplo.com TXT "v=DKIM1; k=rsa; p=<chave-publica-2048>"

# DMARC: um registro por subdomínio que envia, cada um na sua fase; relatórios a caixa dedicada
_dmarc.notify.exemplo.com TXT "v=DMARC1; p=quarantine; rua=mailto:dmarc-agg@exemplo.com; adkim=r; aspf=r"
_dmarc.news.exemplo.com   TXT "v=DMARC1; p=quarantine; t=y; rua=mailto:dmarc-agg@exemplo.com; adkim=r; aspf=r"
# domínio organizacional; sp vale para subdomínios sem registro próprio (aqui, nenhum envia)
_dmarc.exemplo.com        TXT "v=DMARC1; p=quarantine; t=y; sp=reject; rua=mailto:dmarc-agg@exemplo.com; adkim=r; aspf=r"
```

Cabeçalhos mínimos de uma mensagem promocional:

```
From: Exemplo <ofertas@news.exemplo.com>
Message-ID: <uuid@news.exemplo.com>
List-Unsubscribe: <https://news.exemplo.com/u/OPAQUE_TOKEN>
List-Unsubscribe-Post: List-Unsubscribe=One-Click
DKIM-Signature: d=news.exemplo.com; s=s2026a; c=relaxed/relaxed; h=from:to:subject:date:message-id:list-unsubscribe:list-unsubscribe-post; ...
```

Pipeline de eventos (pseudocódigo):

```
ao_enviar(msg):
    se suprimido(msg.endereco_normalizado, msg.categoria): descartar(motivo="suprimido"); return
    se agora > msg.validade: descartar(motivo="expirada"); return
    se limite_taxa(receptor(msg.endereco)).excedido: reagendar(msg); return
    resposta = smtp_enviar(msg)
    registrar(msg.id, resposta)

ao_resposta_smtp(msg, resp):
    se resp.classe == 2: marcar_aceita(msg); zerar_falhas(msg.endereco)      # "consecutivas"
    senão se resp.classe == 4:
        se agora - msg.criada > PRAZO_DESISTENCIA (4 a 5 dias): marcar_falha_temporaria_persistente(msg); contar_falha(msg.endereco)
        senão: reenfileirar(msg, atraso=max(30min, recuo_exponencial(msg.tentativas)))
    senão se resp.classe == 5:
        classificar_devolucao_definitiva(msg, resp.status_estendido)

classificar_devolucao_definitiva(msg, status):
    se status em {"5.1.1", "5.1.2"}: suprimir(msg.endereco, motivo=status, categoria=TODAS)
    senão se status começa com "5.7": alerta("reputacao/autenticacao", receptor(msg.endereco)); sem supressão
    senão se status == "5.2.2": contar_falha(msg.endereco)
    senão: contar_falha(msg.endereco)

contar_falha(endereco):
    falhas = incrementar(endereco)
    se falhas >= 3 e tempo_entre_primeira_e_ultima >= 15 dias: suprimir(endereco, motivo="falhas_repetidas")

ao_reclamacao(endereco, mensagem):
    suprimir(endereco, motivo="reclamacao", categoria=PROMOCIONAL)          # opcional e marketing
    suprimir(endereco, motivo="reclamacao", categoria=mensagem.categoria)   # o fluxo em que ocorreu
    se mensagem.categoria é obrigatória: enviar as próximas por outro canal ou deixar pendência na conta

ao_descadastro_post(token):   # sem sessão, sem redirecionamento
    (endereco, lista) = validar_token_opaco(token)
    suprimir(endereco, motivo="descadastro", categoria=lista)
    responder(200)

monitor(janela = 1h, por = [fluxo, dominio, receptor]):
    se taxa_reclamacao > 0.1%: alerta(aviso)
    se taxa_reclamacao > 0.3%: alerta(critico) e pausar_promocional
    se taxa_devolucao_definitiva acima do limite: alerta; revisar origem da lista
    se adiamentos_4xx subindo: reduzir taxa para o receptor
```

## Referências

**Livros**

- Leandro Salerno, *B2B Email Marketing That Reaches the Inbox: Deliverability, bounces and warmup* (PDF curto, 14 páginas; apenas a página oficial de venda foi aberta, sem o texto) — https://leanpub.com/b2b-email-deliverability — embasa: lista de temas (autenticação não garante entrega, diferença entre devolução e reclamação, cronograma de aquecimento, descadastro de um clique) usada apenas como confirmação de escopo; as regras vêm das fontes abaixo. (não aberto o conteúdo integral: citado pela descrição oficial)

**Artigos/papers (RFCs)**

- RFC 9989, DMARC (substitui a RFC 7489) — https://www.rfc-editor.org/rfc/rfc9989 — embasa: alinhamento relaxed/strict, políticas `none/quarantine/reject`, `sp`, `rua/ruf`, modo de teste `t`, remoção de `pct` (Apêndice A.6) e descoberta do domínio organizacional por consultas ao DNS (seção 4.10). A RFC 7489 — https://www.rfc-editor.org/rfc/rfc7489 — manda ignorar tags desconhecidas, caso de `t` em receptor antigo.
- RFC 7208, SPF — https://www.rfc-editor.org/rfc/rfc7208 — embasa: mecanismos, qualificadores, limite de 10 consultas DNS, resultados, `permerror`, uso do `-all`, problema com encaminhamento.
- RFC 6376, DKIM — https://www.rfc-editor.org/rfc/rfc6376 — embasa: assinatura, seletores, canonicalização, `h=`, `l=`, tamanho de chave, rotação, expiração.
- RFC 8058, One-Click Unsubscribe — https://www.rfc-editor.org/rfc/rfc8058 — embasa: cabeçalhos, `POST` por HTTPS, DKIM obrigatório, sem sessão nem redirecionamento.
- RFC 3464, Delivery Status Notifications — https://www.rfc-editor.org/rfc/rfc3464 — embasa: formato do DSN, `Action`, `Status`, `Diagnostic-Code`, não remover por um único DSN.
- RFC 5321, SMTP — https://www.rfc-editor.org/rfc/rfc5321 — embasa: remetente nulo em devoluções, estratégia de retentativa (mínimo ~30 min, desistência 4 a 5 dias), 4yz vs 5yz.

**Blogs**

- Laura Atkins, Word to the Wise, "What's a bounce?" — https://www.wordtothewise.com/2019/01/whats-a-bounce/ — embasa: definição de devolução, limites da dicotomia hard/soft, regra de três falhas em mais de 15 dias, suprimir "user unknown" cedo.
- Postmark, "Transactional vs. marketing email (and why it's important to separate the two)" — https://postmarkapp.com/blog/bulk-vs-transactional — embasa: separação de reputação, subdomínios, IPs e fluxos transacional/promocional (fonte de fornecedor; a reputação dominante é do domínio).

**Sites/guias de referência**

- Google, requisitos de remetentes (ajuda do Workspace) — https://support.google.com/a/answer/81126 — embasa: SPF/DKIM/DMARC, alinhamento, taxa de spam abaixo de 0,3% (meta 0,1%), descadastro de um clique, PTR, TLS, formato RFC 5322, aumento gradual de volume, cota excedida.
- Yahoo, melhores práticas para remetentes — https://senders.yahooinc.com/best-practices/ — embasa: DMARC mínimo `none`, reclamações < 0,3%, descadastro em até 2 dias, ciclo de retorno, separação de marketing e transacional, bounces e inativos, ARC para encaminhamento.
- M3AAWG, Sender Best Common Practices — https://www.m3aawg.org/sites/default/files/doc_files/m3aawg-sender-best-common-practices-aug-27-2026.pdf — embasa: lista de temas (opt-in, confirmação, devoluções, reclamações, higiene, inativos, aquecimento); o PDF foi aberto, mas o texto estava ilegível, apenas os tópicos foram confirmados.
