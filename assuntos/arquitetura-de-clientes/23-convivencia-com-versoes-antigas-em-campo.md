---
assunto: arquitetura-de-clientes
topico: convivencia-com-versoes-antigas-em-campo
resumo: "Como o servidor e o cliente sobrevivem a versões antigas instaladas por meses ou anos: versão mínima, atualização forçada e sugerida, interruptor remoto, configuração e capacidades como contrato, tolerância a dados desconhecidos e critérios para encerrar suporte."
quando_ler: "ao projetar a política de versões de um cliente instalado (móvel ou desktop), ao evoluir um contrato de servidor consumido por clientes que não atualizam, ou ao decidir encerrar o suporte a uma versão de aplicativo ou de sistema operacional"
relacionados: [arquitetura-de-clientes/22-distribuicao-de-clientes-moveis, arquitetura-de-clientes/15-persistencia-local-no-cliente, arquitetura-de-clientes/14-estados-de-interface-e-resiliencia-a-rede, arquitetura-de-clientes/08-roteamento-e-navegacao-no-cliente, arquitetura-de-clientes/24-observabilidade-no-cliente, arquitetura-de-clientes/13-interface-dirigida-pelo-servidor, apis-e-contratos, entrega-continua, produto-ux-e-processo]
---
# Convivência com versões antigas em campo

## Conceitos

**Cliente instalado não é implantado, é distribuído.** O servidor é atualizado por quem o opera, em minutos. Um binário instalado em dispositivos de terceiros só muda quando o usuário aceita a atualização (ou quando a plataforma a aplica). Logo, o conjunto de versões em uso é uma distribuição, não um ponto. Consequência de projeto: **toda mudança de contrato é uma mudança em um sistema com N versões de cliente vivas ao mesmo tempo**.

**Cauda longa.** A adoção de uma versão nova sobe rápido nas primeiras semanas e depois estabiliza num patamar. Parte dos usuários desativa atualização automática, pula versões, não abre o aplicativo, não tem espaço ou usa aparelho sem suporte à versão de sistema exigida. A cauda pode durar anos. Versões muito antigas raramente são testadas, porque o custo é alto e o retorno baixo. O mesmo ocorre com versões do sistema operacional: o piso de sistema suportado por uma versão do aplicativo determina quem fica preso nela (ver [distribuição de clientes móveis](./22-distribuicao-de-clientes-moveis.md) para lojas, assinatura e liberação gradual).

**Irreversibilidade.** Um defeito entregue no binário fica com o usuário até ele receber outra versão. Não existe reversão no cliente equivalente à do servidor. Por isso o cliente precisa nascer com mecanismos que o servidor controla remotamente. Esses mecanismos **só valem para versões que já os contêm**: o que foi publicado antes deles existirem não pode ser alcançado.

**Vocabulário.**

| Termo | Definição |
|---|---|
| Versão mínima suportada | Menor versão de cliente que o servidor aceita atender. Abaixo dela o cliente é bloqueado até atualizar. |
| Versão recomendada | Versão a partir da qual o cliente não recebe mais sugestões de atualização. Entre a mínima e a recomendada, o aviso é dispensável. |
| Atualização forçada (bloqueante) | Tela sem saída que leva à atualização. O uso do aplicativo fica suspenso. |
| Atualização sugerida (suave) | Aviso dispensável, com reapresentação controlada. O uso continua. |
| Interruptor remoto (kill switch) | Valor lido do servidor que desliga uma funcionalidade, uma rota de código ou o aplicativo inteiro naquela versão. |
| Configuração remota | Conjunto de parâmetros entregue pelo servidor que o cliente aplica em tempo de execução. É contrato versionado, não "arquivo de ajustes". |
| Negociação de capacidades | O cliente declara o que sabe fazer; o servidor responde só com o que o cliente consegue tratar. |
| Leitor tolerante | Cliente que ignora campos, valores de enumeração e tipos de item que não conhece, sem falhar. |
| Janela de suporte | Regra que define quais versões são suportadas (por quantidade, por idade ou por percentual de base). |

**Dois eixos independentes de obsolescência.** (1) Versão do cliente: controlável por atualização forçada. (2) Versão do sistema operacional: não controlável pelo produto; só se decide quando deixar de publicar para ela. Encerrar suporte a uma versão de sistema deixa os usuários dela presos na última versão compatível do cliente, que continuará em campo indefinidamente.

**Princípio da robustez** (seja liberal no que aceita, conservador no que envia): listas de valores de um protocolo devem ser tratadas como incompletas. Um valor novo pode ser registrado, mas não pode causar falha. A crítica a esse princípio (aceitar entrada malformada cristaliza erros) não se aplica ao caso aqui: a tolerância exigida é a **campos e valores bem formados, mas posteriores ao cliente**, não a dados corrompidos.

## Regras

1. **DEVE** incluir, desde a primeira versão publicada, a verificação de versão mínima e o interruptor remoto. Porque: versões lançadas sem esses mecanismos nunca poderão ser bloqueadas nem desligadas por eles; instalar o mecanismo depois só protege as versões futuras.
2. **DEVE** definir a versão mínima suportada no servidor, por plataforma, e fazê-la valer em **duas camadas**: no cliente (tela de atualização) e no servidor (resposta de erro padronizada para versão abaixo do piso). Porque: um cliente que não executa a verificação, ou que a executa com defeito, ainda precisa ser contido pelo servidor.
3. **DEVE** enviar a versão do cliente (e plataforma) em todo pedido ao servidor, em cabeçalho ou campo padronizado. Porque: é o dado que viabiliza o piso no servidor, as métricas de distribuição e as respostas por versão.
4. **DEVE** comparar versões por componentes numéricos (ou por número de build monotônico), nunca como texto. Porque: comparação lexicográfica trata `1.10.0` como menor que `1.2.0` e bloqueia ou libera a versão errada.
5. **DEVE** embutir valores padrão seguros para toda configuração remota e funcionar com eles quando a busca falhar ou estiver offline. Porque: o cliente precisa decidir sem rede; um padrão "bloquear tudo" transforma falha de rede em indisponibilidade total, e um padrão "liberar tudo" ignora um interruptor ligado.
6. **DEVE** tratar a resposta do servidor sobre versão mínima com falha aberta controlada: sem resposta, aplicar o último valor conhecido e, na ausência dele, o padrão embutido; não bloquear o usuário por não ter conseguido consultar. Porque: o bloqueio por indisponibilidade da própria consulta é uma queda causada pelo mecanismo de segurança.
7. **DEVE** que a tela de atualização forçada ofereça sempre uma saída acionável: botão que leva à página de distribuição, texto que explica o motivo e o que fazer se a atualização não estiver disponível (sistema não suportado, loja sem a versão, sem espaço). Porque: usuário preso numa tela sem saída abandona o produto e abre chamados.
8. **DEVE** que o cliente seja leitor tolerante: ignorar campos desconhecidos, mapear valor de enumeração desconhecido para um caso "desconhecido" com comportamento definido, e omitir ou degradar item de lista cujo tipo não conhece. Porque: é a única forma de o servidor evoluir sem coordenar com clientes que nunca serão atualizados.
9. **DEVE** que mudanças de contrato no servidor sejam **aditivas** enquanto existirem clientes suportados que não as conhecem. Remover, renomear, mudar tipo ou mudar semântica de campo exige novo ponto de contrato (rota, versão de esquema ou capacidade) e a aposentadoria do antigo só após a versão mínima o excluir. Porque: até mudança "inofensiva" no conteúdo de uma resposta quebra clientes antigos. Regras de versionamento e descontinuação da API em si estão em [apis-e-contratos](../apis-e-contratos/).
10. **DEVE** que o interruptor remoto seja avaliado a cada início e retorno ao primeiro plano, com atualização em execução apenas quando a mudança for urgente, e que o efeito do interruptor seja um **estado de interface definido** (funcionalidade oculta, mensagem de indisponibilidade, rota alternativa), nunca um erro genérico. Porque: desligar sem desenhar o estado resultante troca um defeito por outro.
11. **DEVE** que o interruptor e a configuração remota tenham chave estável, escopo explícito (por versão, plataforma, percentual, segmento) e dono. Porque: sem escopo por versão não é possível desligar só a versão defeituosa, e sem dono os interruptores viram dívida.
12. **DEVE** que o servidor possa responder diferente por versão de cliente (orientado pela versão ou pelas capacidades declaradas). Porque: é o que permite mudar o formato para clientes novos sem quebrar os antigos durante a coexistência.
13. **DEVE** que a migração de dados locais seja encadeada e idempotente, capaz de partir de **qualquer** versão anterior suportada até a atual, com teste de atualização a partir do piso. Porque: usuários pulam versões; migrar só de N-1 para N corrompe ou perde dados de quem vem de N-3. Detalhes de esquema local em [persistência local no cliente](./15-persistencia-local-no-cliente.md).
14. **DEVE** que links profundos e notificações com destino em tela inexistente na versão instalada caiam num destino degradado definido (tela inicial, tela de conteúdo genérico ou convite à atualização), nunca em falha silenciosa. Porque: o remetente (servidor, campanha, e-mail) não conhece a versão do destinatário. Roteamento em [roteamento e navegação no cliente](./08-roteamento-e-navegacao-no-cliente.md).
15. **DEVE** decidir o encerramento de suporte com dados: distribuição de versões ativas (por usuários ativos, não por instalações), receita ou volume de operações por versão, tráfego por rota e versão, taxa de falha por versão, e custo de manter a compatibilidade. Porque: sem esses números a decisão é por medo ou por conveniência.
16. **DEVE** comunicar o encerramento com antecedência pelo próprio cliente (aviso crescente em urgência) e por canais externos, com data fixa e razão. Porque: forçar sem aviso gera perda de usuário e chamados; o aviso transforma a atualização em ação planejada.
17. **DEVERIA** adotar uma **janela de suporte em duas etapas**: primeiro um aviso suave que o usuário pode dispensar por um período limitado, depois o bloqueio com data. Porque: equilibra experiência do usuário e custo de engenharia; o bloqueio imediato é reservado a defeito grave, segurança ou incompatibilidade irreparável.
18. **DEVERIA** definir a janela de suporte por regra (ex.: as últimas K versões, ou versões lançadas há menos de M meses) e não por decisão caso a caso. Porque: uma regra previsível permite planejar aposentadoria de rotas do servidor e comunicar ao usuário.
19. **DEVERIA** usar, quando a plataforma oferecer, o fluxo de atualização dentro do aplicativo, com prioridade da atualização definida na publicação e distinção entre fluxo flexível (baixa em segundo plano, usuário decide quando reiniciar) e imediato (tela cheia, uso suspenso). Porque: reduz o atrito frente a redirecionar à loja e permite escalonar por dias desde a disponibilidade.
20. **DEVERIA** declarar capacidades explicitamente em vez de inferi-las do número da versão quando houver recursos opcionais por plataforma, por módulo instalado ou por flag local. Porque: a versão diz o que o código pode, não o que o dispositivo ou o módulo está habilitado a fazer.
21. **DEVERIA** registrar em métrica cada exibição de tela de atualização, cada interruptor acionado e cada resposta de versão não suportada, por versão. Porque: mostram se a política está funcionando e quem ela está atingindo. Ver [observabilidade no cliente](./24-observabilidade-no-cliente.md).
22. **DEVERIA** testar periodicamente o piso de suporte (a versão mais antiga suportada) contra o servidor atual numa suíte de compatibilidade automatizada. Porque: a versão antiga é a que ninguém exercita e a que quebra primeiro.
23. **EVITAR** atualização forçada como resposta padrão a qualquer mudança. Porque: cada bloqueio custa usuários; o instrumento pertence a incompatibilidade, segurança e aposentadoria planejada.
24. **EVITAR** lógica de versão espalhada pelo cliente (`if versão < X` em muitos pontos). Porque: concentra-se a decisão num ponto de capacidade ou de configuração, ou o código antigo nunca poderá ser removido.
25. **EVITAR** reutilizar uma chave de configuração ou interruptor com significado novo. Porque: clientes antigos continuam lendo a chave com o significado antigo.
26. **EVITAR** que a resposta para versão abaixo do piso só se distinga pelo status HTTP. Use 400 com o corpo de erro padrão e um `code` próprio, e não o 426, que pede troca de protocolo e exige o cabeçalho correspondente. Porque: o cliente precisa distinguir "atualize" de "tente de novo" para mostrar a tela certa, e intermediários podem interpretar o 426 pelo significado do protocolo. Ver [formato de erro](../apis-e-contratos/10-formato-de-erro.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Versão antiga tem defeito grave, falha de segurança ou incompatibilidade irreparável com o servidor | Subir a versão mínima e bloquear com tela de atualização forçada | Use aviso suave e prazo |
| Funcionalidade defeituosa, mas o resto do aplicativo funciona | Interruptor remoto por versão que desliga só a funcionalidade, com estado de interface definido | Se a versão não tem o interruptor: tratamento no servidor (resposta degradada por versão) ou piso |
| Mudança é só melhoria, novidade ou desempenho | Atualização sugerida (dispensável, com reapresentação limitada) | Evitar bloquear |
| Versão com o defeito foi publicada antes do mecanismo de bloqueio existir | Não há bloqueio no cliente: conter no servidor, publicar versão corrigida e aguardar a cauda | Registrar a cauda como risco aceito |
| Cliente recebe campo, enumeração ou tipo de item que não conhece | Ignorar o campo; mapear enumeração a "desconhecido"; degradar ou ocultar o item | Nunca falhar nem exibir tela vazia |
| Recurso novo só funciona em clientes recentes | Servidor decide por capacidades declaradas ou versão e responde o formato antigo aos demais | Se não há como degradar: o recurso fica oculto para clientes antigos |
| Consulta de versão mínima falha (rede, erro) | Usar último valor conhecido, depois padrão embutido; deixar usar | Bloquear só se o último valor conhecido ainda exigia bloqueio |
| Plataforma oferece atualização dentro do aplicativo | Usar prioridade e dias desde a disponibilidade para escolher flexível ou imediato | Link para a página de distribuição |
| Link ou notificação aponta para tela que a versão instalada não tem | Rota degradada (tela inicial ou conteúdo genérico) com convite à atualização | Nunca ignorar silenciosamente |
| Usuário em sistema operacional que não suporta a versão mais recente | Manter o último cliente compatível numa trilha suportada pelo prazo declarado; mostrar mensagem específica | Não bloquear sem dizer o motivo |
| Vai remover rota ou campo do servidor | Medir tráfego por versão; só remover quando a versão mínima exclui todo cliente que a usa | Mantenha-a e registre o custo |
| Percentual relevante da base (por usuários ativos e valor) ainda na versão a encerrar | Aviso suave longo + comunicação direta + data; reavaliar | Se a fração é residual e o custo alto: bloquear com data |
| Dados locais precisam mudar de esquema | Migração encadeada de qualquer versão suportada, testada a partir do piso | Se o piso é alto demais: subir o piso antes da migração |

> Nota (posição minoritária): parte das equipes prefere atualização forçada ampla e frequente (janela curta, por exemplo de poucos meses), citando aplicativos que não abrem sem atualizar e o ganho em aposentar rotas. Outras mantêm o mecanismo pronto e quase nunca o acionam, porque a fração residual de usuários antigos pode representar receita relevante. A posição dominante: ter o mecanismo desde o início, acioná-lo por regra de janela com aviso suave antes, e reservar o bloqueio imediato a defeito grave e segurança.

> Nota (posição minoritária): atualização por código remoto (corrigir lógica sem passar pela loja) reduz a dependência da cauda, mas está limitada pelas regras de cada plataforma sobre o que pode mudar sem nova revisão. Trate-a como complemento do interruptor remoto, não como substituto da política de versão mínima.

## Checklist

**Ao planejar**

- [ ] A primeira versão publicada já inclui verificação de versão mínima, interruptor remoto e configuração remota com padrões embutidos.
- [ ] O cliente envia versão e plataforma em todo pedido; o servidor registra por versão.
- [ ] Existe resposta padronizada do servidor para "versão abaixo do piso", distinta de erro transitório.
- [ ] A janela de suporte está definida por regra (K versões ou M meses) e há dono da decisão.
- [ ] Os dois eixos estão tratados: versão do cliente e piso de sistema operacional.
- [ ] Contrato evolui só de forma aditiva enquanto houver cliente suportado que não o conhece.
- [ ] Todo valor de enumeração e todo tipo de item de lista tem caso "desconhecido" com comportamento definido.
- [ ] Cada interruptor tem escopo (versão, plataforma, percentual), dono, estado de interface resultante e data prevista de remoção.
- [ ] Migração local encadeada de qualquer versão suportada, com teste partindo do piso.
- [ ] Links profundos e notificações têm destino degradado para telas inexistentes.
- [ ] Painel de distribuição de versões por usuários ativos e por valor, atualizado, existe antes da primeira decisão de encerramento.

**Ao revisar**

- [ ] Nenhuma comparação de versão é textual.
- [ ] A tela de atualização forçada tem saída acionável e explica o motivo; não prende o usuário sem possibilidade de atualizar.
- [ ] Falha na consulta de configuração não bloqueia o uso nem derruba o aplicativo.
- [ ] O servidor não removeu ou mudou semântica de campo ainda usado por versões acima do piso.
- [ ] Nenhuma chave de configuração foi reaproveitada com sentido novo.
- [ ] Interruptores antigos sem dono ou sem tráfego foram removidos.
- [ ] O encerramento de suporte foi comunicado no cliente e fora dele, com data, e o impacto estimado foi lido do painel antes do bloqueio.
- [ ] A suíte de compatibilidade exercita a versão mínima suportada contra o servidor atual.
- [ ] Usuários em sistema não suportado receberam mensagem específica, não a de "atualize".

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Verificação de versão só foi adicionada depois de várias versões em campo | Aceitar que a cauda anterior fica fora de alcance; conter no servidor e esperar a atenuação; instalar o mecanismo já |
| Servidor retorna erro 500 ou corpo vazio para clientes antigos após uma mudança | Resposta de versão abaixo do piso padronizada; mudança aditiva; teste de compatibilidade do piso |
| Cliente falha ou mostra tela em branco ao receber enumeração nova | Caso "desconhecido" em toda enumeração; leitor tolerante |
| Tela de atualização forçada sem botão, ou que aparece mesmo quando a versão nova ainda não chegou à loja do usuário | Só bloquear se a versão nova já estiver disponível para aquele usuário; mostrar mensagem para o caso contrário |
| Versão mínima subida sem teste em grupo restrito | Teste com versão e dispositivos reais antes de ampliar; reduzir o impacto escalonando |
| Servidor cheio de ramificações `if versão` sem prazo | Decisão por capacidade; data de remoção por regra de janela |
| Interruptores acumulados, sem dono nem data | Inventário com dono e ciclo de vida; remover ao fim da janela (ciclo de vida como mecanismo em [entrega contínua](../entrega-continua/)) |
| Bloqueio por indisponibilidade da consulta de versão | Falha aberta controlada com último valor conhecido |
| Chave de configuração reaproveitada | Nova chave; manter a antiga com valor compatível até sair da janela |
| Migração local só de N-1 para N | Cadeia completa do piso até a atual com teste de atualização por salto |
| Decisão de encerrar versão baseada em contagem de instalações | Contar usuários ativos, valor transacionado e tráfego por versão |
| Notificação com destino numa tela que a versão instalada não conhece cai sem efeito | Destino degradado e convite à atualização |
| Atualização forçada usada a cada lançamento | Reservar a defeito, segurança, incompatibilidade e aposentadoria planejada |
| Cliente decide a versão mínima por constante compilada | Valor vindo do servidor, com padrão embutido |
| Nunca se encerra nenhuma versão por receio de perder usuários | Medir a fração real e o custo; encerrar por regra de janela e comunicação em etapas |

## Exemplo agnóstico

Contrato de política de versão e capacidades, entregue pelo servidor ao iniciar e ao voltar ao primeiro plano (esquema neutro):

```text
GET /politica-de-cliente
Cabeçalhos: cliente-versao: 4.12.0, cliente-plataforma: movel-a, cliente-capacidades: [pagamento-v2, links-v3]

200 OK
{
  "versao_minima":         "4.8.0",     // em vigor agora, a mesma que o servidor aplica: abaixo, bloqueio
  "proxima_versao_minima": "4.10.0",    // anunciada; ausente se não há encerramento marcado
  "vigora_em":             "2027-03-01T03:00:00Z",   // só define a urgência do aviso, nunca bloqueia
  "versao_recomendada":    "4.12.0",    // abaixo dela e fora do encerramento: aviso dispensável
  "hora_do_servidor":      "2027-01-10T14:00:00Z",
  "motivo": "encerramento-da-janela",
  "url_atualizacao": "<destino da distribuição da plataforma>",
  "interruptores": {
    "pagamento-v2": { "ligado": false, "escopo": { "versoes": ["4.11.0", "4.11.1"] } },
    "banner-promo": { "ligado": true }
  },
  "revisao": 87
}
```

Resposta do servidor a qualquer rota quando a versão está abaixo do piso:

```text
400
{ "type": "https://api.exemplo/erros/cliente-versao-nao-suportada", "code": "CLIENTE_VERSAO_NAO_SUPORTADA",
  "status": 400, "title": "Atualize o aplicativo para continuar", "instance": "/ocorrencias/8f2c",
  "retryable": false, "versao_minima": "4.8.0", "url_atualizacao": "..." }
```

Decisão no cliente (pseudocódigo):

```text
funcao avaliarPolitica(versaoInstalada, politica):
    politica = politica ?? ultimoValorConhecido ?? PADRAO_EMBUTIDO
    se compararVersao(versaoInstalada, politica.versao_minima) < 0:
        retornar TELA_BLOQUEIO(politica.motivo, politica.url_atualizacao, ajudaSeNaoHouverVersao)
    se politica.proxima_versao_minima existe e compararVersao(versaoInstalada, politica.proxima_versao_minima) < 0:
        falta = politica.vigora_em - politica.hora_do_servidor     // o relógio do aparelho não participa
        retornar AVISO_DE_ENCERRAMENTO(politica.vigora_em, urgencia(falta), politica.url_atualizacao)
    se compararVersao(versaoInstalada, politica.versao_recomendada) < 0:
        retornar AVISO_DISPENSAVEL(limiteDeReapresentacoes)
    retornar LIBERADO

// vale para toda resposta, mesmo com política em cache antiga: quem aplica o piso é o servidor
funcao aoReceberErro(erro):
    se erro.code == "CLIENTE_VERSAO_NAO_SUPORTADA":
        preservarTrabalhoNaoEnviado()
        mostrar(TELA_BLOQUEIO(erro.title, erro.url_atualizacao, ajudaSeNaoHouverVersao))
        // a tela consulta a política de novo ao voltar ao primeiro plano: piso baixado por engano desbloqueia

funcao funcionalidadeLigada(chave, politica):
    i = politica.interruptores[chave]
    se i == nulo: retornar PADRAO_DA_CHAVE[chave]   // padrão embutido seguro
    se i.escopo nao inclui versaoInstalada: retornar PADRAO_DA_CHAVE[chave]
    retornar i.ligado

funcao compararVersao(a, b):
    // por componentes numéricos, nunca como texto
    para (x, y) em zip(partes(a), partes(b), completar com 0):   // 4.8 e 4.8.0 são iguais
        se x != y: retornar x < y ? -1 : 1
    retornar 0
```

Leitor tolerante para lista heterogênea:

```text
para item em resposta.itens:
    tipo = item.tipo
    se tipo nao em TIPOS_CONHECIDOS:
        registrarMetrica("item-desconhecido", tipo)
        continuar                        // omitir; nunca falhar a tela inteira
    renderizar(item)
status = valorConhecido(resposta.status) ?? "desconhecido"   // caso padrão definido
```

Encerramento em etapas de uma versão, por regra de janela:

```text
T0   política publica proxima_versao_minima e vigora_em (>= 90 dias): aviso dispensável com a data
T0+  métrica por versão: usuários ativos, valor transacionado, tráfego por rota
T-30 aviso crescente no cliente + comunicação externa; revisar fração residual
T    versao_minima recebe o valor anunciado e proxima_versao_minima sai; servidor responde CLIENTE_VERSAO_NAO_SUPORTADA ao piso antigo
T+N  remover rotas e campos usados apenas pelas versões encerradas
```

## Referências

**Livros**

- Gergely Orosz, *Building Mobile Apps at Scale*, seção "Force Upgrading" e capítulos sobre a cauda longa de versões, versionamento de API e lançamentos (não aberto: citado por conhecimento consolidado). O material correspondente foi confirmado em fonte aberta: o texto da série que originou o livro e a sessão de perguntas e respostas com o autor — https://bitrise.io/blog/post/q-and-a-on-building-apps-at-scale-part-1 — embasa: force upgrade como forma de aposentar versões antigas de API, mecanismo existente mas pouco acionado por pressão de negócio sobre a fração residual de usuários, janela de atualização suave versus bloqueio, recomendação de janela definida em meses.
- Michael Nygard, *Release It!* (2ª ed.), capítulos de padrões e antipadrões de estabilidade (não aberto: citado por conhecimento consolidado). Pontos de integração e tolerância a falhas de consumidor; página de sumário do livro — https://www.oreilly.com/library/view/release-it-2nd/9781680504552/ — não abriu (acesso negado); sustenta a regra de projetar o cliente para falhar de modo contido, em linha com as regras 5, 6 e 10; confirmada pelo princípio de robustez da referência abaixo.

**Artigos/papers**

- IETF, *Requirements for Internet Hosts: Communication Layers* (RFC 1122), seção 1.2.2, Robustness Principle — https://www.rfc-editor.org/rfc/rfc1122#section-1.2.2 — embasa: tratar listas de valores como incompletas, registrar valor desconhecido sem falhar, tolerar hospedeiros com defeito (leitor tolerante).
- Android Developers, *Support in-app updates* — https://developer.android.com/guide/playcore/in-app-updates — embasa: fluxos de atualização flexível e imediato, quando usar cada um, requisitos da plataforma.
- Android Developers, *Support in-app updates (Kotlin or Java)* — https://developer.android.com/guide/playcore/in-app-updates/kotlin-java — embasa: prioridade de atualização (0 a 5) definida na publicação e imutável depois, dias desde a disponibilidade para escalonar de flexível a imediato, retomada de atualização imediata em andamento, tratamento de recusa ou cancelamento (deixar continuar e perguntar depois, ou explicar antes de reiniciar o fluxo quando o aplicativo não funciona sem a atualização), cautela com a frequência de pedidos.

**Blogs**

- Gergely Orosz, *10 Engineering Challenges Due to the Nature of Mobile Applications*, The Pragmatic Engineer — https://blog.pragmaticengineer.com/10-engineering-challenges-due-to-the-nature-of-mobile-applications/ — embasa: cauda longa de versões, ausência de reversão, force upgrade como solução robusta e seu custo, backend compatível com versões antigas, contratos tipados, endpoints novos em vez de remover antigos, medir percentual de usuários em versões atrasadas, interruptores por funcionalidade.
- Bitrise, *Q&A on Building Apps at Scale, Part 1* — https://bitrise.io/blog/post/q-and-a-on-building-apps-at-scale-part-1 — embasa: caso de mecanismo de force update existente e pouco acionado por fração residual de receita, requisito legal que forçou verificações de versão em API, janela suave de atualização como boa prática.

**Sites/guias de referência**

- Firebase, *Enforce a minimum app version with Remote Config* — https://firebase.google.com/docs/remote-config/use-cases/minimum-version — embasa: versão mínima (bloqueio) versus mais recente (sugestão), URL de atualização, valores padrão embutidos, comparação numérica e não textual de versões, teste em grupo restrito, atualização em tempo real para urgência.
- Code With Andrea, *Intro to Force Update* — https://pro.codewithandrea.com/flutter-in-production/06-force-update/01-intro — embasa: argumentos para atualização forçada (segurança, aposentar endpoints, reduzir testes), janela móvel de versões suportadas versus versão mínima única, necessidade de incluir o mecanismo na primeira versão.
- Apple Developer, *App Store support* (adoção de versões do sistema) — https://developer.apple.com/support/app-store/ — embasa: adoção da versão mais recente do sistema medida sobre dispositivos ativos na loja, com diferença entre aparelhos recentes e a base total, o que sustenta usar usuários ativos por versão de sistema como dado para decidir o piso de sistema.
- MDN, *426 Upgrade Required* — https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/426 — embasa: o 426 pede troca de protocolo e acompanha o cabeçalho que indica o protocolo exigido.

**Observação sobre fontes**: a página de sumário do livro de Nygard e a de distribuição de versões do Android responderam com erro de acesso, e o artigo de blog sobre interruptor remoto numa publicação aberta não pôde ser lido; os pontos correspondentes foram sustentados apenas pelas fontes acima.
