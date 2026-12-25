---
assunto: apis-e-contratos
topico: comunicacao-em-tempo-real-com-o-cliente
resumo: "Como o servidor leva dados ao cliente sem nova requisição: escolha do transporte, ciclo de vida da conexão, retomada, entrega, canais, escala, clientes lentos, implantação e contrato do protocolo de mensagens."
quando_ler: "ao projetar notificação ao vivo, feed, chat, painel em tempo real ou qualquer canal em que o servidor inicia o envio ao cliente, e ao escalar ou implantar servidores com conexões longas"
relacionados: [apis-e-contratos/02-estilos-de-api-e-criterios-de-escolha, apis-e-contratos/06-descricao-formal-de-contratos, apis-e-contratos/13-operacoes-de-longa-duracao, apis-e-contratos/15-schema-de-eventos-como-contrato, apis-e-contratos/16-versionamento-de-api, apis-e-contratos/18-contrato-de-rate-limiting-e-quotas, apis-e-contratos/19-webhooks-de-saida]
---
# Comunicação em tempo real com o cliente

## Conceitos

**Problema.** No modelo requisição-resposta o servidor só fala quando o cliente pergunta. Quando o dado muda no servidor (nova mensagem, mudança de status, preço, progresso), o cliente precisa descobrir. Há quatro famílias de técnica, todas sobre HTTP ou sobre uma conexão estabelecida por ele:

| Técnica | Como funciona | Direção |
|---|---|---|
| Polling curto | O cliente repete a consulta a cada intervalo fixo. Cada resposta é imediata, vazia ou com dados. | Cliente pergunta |
| Polling longo | O servidor segura a requisição aberta até haver evento ou estourar um tempo limite; o cliente reenvia logo após cada resposta. | Cliente pergunta, servidor responde quando há dado |
| Fluxo de eventos do servidor (unidirecional) | Uma resposta HTTP que nunca termina; o servidor escreve eventos delimitados, o cliente lê. Cliente envia por requisições comuns à parte. | Servidor → cliente |
| Conexão persistente bidirecional | Após um handshake HTTP, a conexão vira um canal de mensagens enquadradas, nos dois sentidos, sobre o mesmo TCP. | Ambos |

**Latência.** Polling curto tem latência média de metade do intervalo e custo proporcional a `clientes / intervalo`, mesmo sem dado novo. Polling longo elimina a espera do intervalo, mas cada mensagem custa uma requisição completa e há uma janela entre resposta e nova requisição. Fluxo de eventos e conexão persistente eliminam a espera de enfileiramento; resta só a latência de propagação.

**Conexão com estado.** Conexão longa é estado no servidor: um descritor, buffers, a identidade do cliente, as assinaturas. Isso muda balanceamento, implantação, limites de recurso e modos de falha. O restante do tópico trata de gerenciar esse estado de forma que o contrato continue simples para o cliente.

**Três propriedades a separar.**

- *Transporte*: como os bytes chegam (as quatro técnicas acima).
- *Protocolo de mensagens*: o que cada mensagem significa (tipos, campos, ordem, confirmação). É o contrato propriamente dito.
- *Garantias*: o que o canal promete sobre entrega e ordem. O transporte, sozinho, só garante ordem dentro de uma conexão aberta; tudo além disso vem do protocolo.

**Ciclo de vida de uma conexão.** `conectar → autenticar → assinar canais → receber estado inicial/replay → fluxo normal (com batimentos) → queda ou fechamento → reconexão com backoff → retomada`. Cada seta é uma fonte de bug se não for especificada.

**Retomada.** O servidor numera os eventos de um canal em sequência crescente (cursor). O cliente guarda o último cursor processado e o apresenta ao reconectar; o servidor reenvia o que vem depois. Sem cursor, toda queda perde eventos ou obriga o cliente a recarregar tudo.

**Fan-out.** Um evento gerado em uma instância precisa chegar a todos os clientes inscritos, que estão conectados a instâncias diferentes. Exige uma camada de distribuição entre instâncias (barramento de publicação e assinatura ou roteamento por canal).

**Fora de escopo, com link.** Sincronização offline, local-first e CRDTs: assunto de sistemas distribuídos (`../sistemas-distribuidos-e-consistencia/`). Contrapressão e controle de fluxo em mensageria entre componentes: `../mensageria-e-processamento-assincrono/`. Notificações push de dispositivo e e-mail: `../componentes-comuns-de-produto/`. Estado no cliente: `../arquitetura-de-clientes/`. Balanceamento como técnica: `../escalabilidade-e-performance/`. Mecanismo de autenticação: `../identidade-e-acesso/`. Streaming entre serviços por RPC: [04](./04-apis-rpc-e-linguagens-de-definicao-de-interface.md). Eventos entre sistemas servidor-a-servidor por callback: [19](./19-webhooks-de-saida.md).

## Regras

### Escolha e desenho

1. **DEVE** escolher o transporte pelo padrão de comunicação e pelo ambiente de rede, não pela moda (ver tabela de Decisões). Porque: cada técnica tem custo e falhas próprios; o mais poderoso não é o mais simples de operar.
2. **DEVE** tratar o canal em tempo real como parte do contrato da API: tipos de mensagem, campos, ordem, garantias, códigos de fechamento, limites e regras de retomada documentados e versionados. Porque: cliente e servidor evoluem separados e não há OpenAPI implícito num canal; ver [06](./06-descricao-formal-de-contratos.md) e [15](./15-schema-de-eventos-como-contrato.md).
3. **DEVE** ter um caminho de consulta comum (requisição-resposta) que devolva o estado atual, e usar o canal para deltas. Porque: o cliente precisa de ponto de partida e de recuperação quando a lacuna é grande demais para replay.
4. **DEVERIA** manter o canal para dados que mudam e interessam agora; ações do cliente (comandos) por requisições idempotentes comuns, salvo quando a latência de ida for requisito (jogos, edição colaborativa, ack de mensagem). Porque: comando por requisição herda idempotência ([12](./12-idempotency-keys.md)), erro padronizado ([10](./10-formato-de-erro.md)), limite e autorização já existentes.
5. **DEVE** usar canal criptografado em trânsito sempre. Porque: intermediários que não entendem o protocolo quebram conexões em claro, e a criptografia fim a fim aumenta a taxa de sucesso e protege credenciais.
6. **EVITAR** polling curto com intervalo menor que alguns segundos em escala. Porque: o custo cresce com o número de clientes, não com o número de eventos.

### Ciclo de vida da conexão

7. **DEVE** definir, no contrato, o handshake de aplicação: primeira mensagem do servidor (identificador de sessão, intervalo de batimento, versão do protocolo, limites), autenticação, assinatura inicial. Porque: o cliente deve poder parar de adivinhar parâmetros.
8. **DEVE** implementar batimento cardíaco nos dois lados (ou ao menos detecção de silêncio) com resposta explícita. Se nenhuma mensagem ou resposta de batimento chegar dentro de 2 a 3 intervalos, a conexão é considerada morta, fechada com código "reconectável" e reaberta. Porque: uma conexão TCP pode ficar meio aberta por minutos após queda de rede, e o fechamento limpo não ocorre em redes móveis nem atrás de intermediários.
9. **DEVE** escolher o intervalo de batimento abaixo do menor tempo ocioso tolerado em toda a rota (balanceadores, proxies, firewalls com estado, NAT móvel), tipicamente entre 15 e 30 segundos, com margem. Porque: intermediários derrubam conexões silenciosas; a rota inteira precisa ser verificada antes de fixar o número.
10. **DEVE** adicionar jitter ao primeiro batimento e a toda reconexão. Porque: sem aleatoriedade, clientes sincronizam-se (após queda de um nó ou implantação) e geram picos periódicos.
11. **DEVE** reconectar com backoff exponencial truncado e jitter total (atraso aleatório uniforme entre 0 e o teto da tentativa), com teto na casa de 30 a 60 segundos e primeira tentativa com atraso aleatório curto. Porque: queda persistente com reconexão imediata se comporta como ataque de negação de serviço contra o próprio servidor.
12. **DEVE** permitir que o servidor oriente o atraso mínimo do cliente (dica de espera no fechamento ou no handshake) e uma instrução de "não reconectar" (erro fatal de autorização, versão incompatível). Porque: o servidor sabe quando está sobrecarregado e quando insistir é inútil.
13. **DEVE** distinguir no contrato fechamento normal, saída planejada do servidor ("vá para outra instância, pode retomar"), violação de política, mensagem grande demais, erro interno e credencial inválida, cada um com código e regra de reação do cliente. Porque: o cliente decide entre reconectar, renovar credencial ou desistir só pelo código.
14. **DEVERIA** limitar o número de tentativas simultâneas de conexão por cliente a uma. Porque: abas e componentes duplicam conexões e multiplicam carga; compartilhe a conexão entre abas quando o ambiente permitir.
15. **EVITAR** deduzir "conexão viva" pela ausência de erro de envio. Porque: o envio retorna antes de a rede confirmar; só resposta do par prova vida.

### Retomada, entrega e ordem

16. **DEVE** atribuir a cada evento durável de um canal um cursor crescente e **contíguo** por canal (sem buracos para nenhum assinante autorizado), permitir que o cliente o apresente na reconexão para receber o que perdeu e documentar que salto de cursor significa lacuna. Evento efêmero não leva cursor; evento que só parte dos assinantes pode ver vai em canal próprio. Porque: é a única forma de recuperar lacunas sem recarregar o estado inteiro; com cursor apenas crescente, o cliente não distingue evento perdido de número que nunca existiu.
17. **DEVE** declarar a garantia do canal: *no máximo uma vez* (sem retomada), *pelo menos uma vez* (retomada com possível repetição) ou *efeito exatamente uma vez* (pelo menos uma vez com deduplicação pelo identificador no cliente). O padrão recomendado é pelo-menos-uma-vez mais cliente idempotente. Porque: exatamente uma vez no fio não existe; o cliente descarta eventos com cursor menor ou igual ao último aplicado.
18. **DEVE** manter, no servidor, uma janela de retenção de eventos recentes por canal (por tempo ou contagem) e definir o que acontece quando o cursor do cliente está fora dela: resposta explícita "cursor expirado, recarregue o estado" e o cliente faz a consulta comum e recomeça do cursor atual. Porque: retenção é finita; replay ilimitado vira custo e vetor de abuso.
19. **DEVE** garantir ordem apenas dentro de um canal (ou chave de ordenação) e documentá-la; entre canais não há ordem. Porque: o transporte só ordena dentro de uma conexão e a distribuição entre instâncias não preserva ordem global.
20. **DEVE** fazer o servidor numerar eventos *antes* da distribuição (na origem, ou em quem é dono do canal), não em cada instância de borda. Porque: se cada borda numera, os cursores divergem e a retomada em outra instância falha.
21. **DEVE** passar do replay ao vivo sem perda e sem intercalar: registrar o assinante com a entrega ao vivo retida, enviar o replay, enviar o marcador de fim de replay e só então liberar o retido, descartando cursor já enviado. Porque: ler primeiro e registrar depois perde o evento publicado no intervalo; registrar sem reter mistura a ordem; e o cliente precisa saber quando voltou a ficar atualizado.
22. **DEVERIA** oferecer confirmação de aplicação (ack) só para fluxos em que a perda é inaceitável e o cliente pode responder, e manter o cursor como mecanismo principal. Porque: ack por mensagem custa vazão; cursor cumulativo cobre a maioria dos casos.
23. **EVITAR** prometer ordem ou entrega global "garantida" no contrato do canal. Porque: queda, particionamento e replay parcial invalidam a promessa.

### Canais, assinaturas, presença e autorização

24. **DEVE** modelar o endereçamento como canais (ou tópicos) nomeados e hierárquicos, com assinatura e cancelamento explícitos e limite de assinaturas por conexão. Porque: sem canais, o servidor envia tudo a todos ou cada cliente reinventa a filtragem.
25. **DEVE** autorizar cada assinatura no momento em que é pedida e reautorizar quando a permissão do usuário muda ou o token expira (encerrando a assinatura com código específico). Porque: a autorização no handshake vale para o que o cliente era naquele momento, e conexões duram horas; a regra de quem pode assinar o quê faz parte do contrato.
26. **DEVE** validar a origem do cliente de navegador e não confiar nela para clientes que não são navegadores. Porque: o cabeçalho de origem é a única barreira contra uso do canal por página de terceiros usando credenciais do usuário, mas qualquer cliente que não é navegador pode forjá-lo.
27. **DEVE** passar credenciais fora da URL quando possível (primeira mensagem após conexão, ou credencial de curta duração emitida por requisição comum e de uso único). Porque: URLs são registradas em logs e intermediários; o cliente de navegador não consegue enviar cabeçalhos arbitrários no handshake. Mecanismo de autenticação em si: `../identidade-e-acesso/`.
28. **DEVERIA** modelar presença (quem está online) como estado com expiração (lease renovado por batimento), não como evento de conexão/desconexão cru, e entregar só a presença dos usuários relevantes ao que está na tela. Porque: eventos de queda se perdem; leases expiram sozinhos, e transmitir presença de todos a todos é quadrático.
29. **DEVERIA** diferenciar eventos duráveis (persistidos, com cursor e replay) de efêmeros (indicador de digitação, posição do cursor), que dispensam replay e podem ser descartados sob carga. Porque: misturar encarece o replay e desperdício de retenção.

### Limites, clientes lentos e contrapressão

30. **DEVE** impor limites no protocolo: tamanho máximo de mensagem, taxa de mensagens por conexão, número de assinaturas, número de conexões por usuário. Exceder resulta em fechamento com código documentado, não em degradação silenciosa. Porque: sem limite, um cliente derruba a instância; ver [18](./18-contrato-de-rate-limiting-e-quotas.md).
31. **DEVE** manter uma fila de saída limitada por conexão e definir a política quando ela enche: descartar eventos efêmeros, *coalescer* (manter só o último valor por chave), ou fechar a conexão com código "cliente lento, retome do cursor". Porque: fila ilimitada de um cliente lento consome memória do processo inteiro, e bloquear o produtor para esperar um cliente trava todos os outros.
32. **DEVE** fazer o envio a cada cliente independente dos demais (sem laço síncrono que espera o mais lento). Porque: a latência de um cliente não pode virar latência de todo o canal.
33. **DEVERIA** medir por conexão o atraso entre geração do evento e escrita no soquete, e o volume enfileirado, e expulsar clientes que excedem limiar por tempo determinado. Porque: é o único sinal precoce de cliente lento antes de pressão de memória.
34. **DEVERIA** coalescer e agrupar (batch) atualizações de alta frequência em janelas curtas (dezenas a poucas centenas de milissegundos). Porque: reduz custo por mensagem e carga de renderização do cliente.
35. **DEVERIA** comprimir mensagens na aplicação quando o canal não oferecer compressão confiável e o volume justificar. Porque: texto estruturado comprime bem, e o custo de banda móvel é do usuário.
36. **EVITAR** mensagens grandes numa conexão compartilhada com mensagens de baixa latência. Porque: no canal, uma mensagem grande atrasa todas as seguintes (bloqueio de cabeça de fila); fragmente em partes menores ou entregue o dado grande por requisição comum com ponteiro no evento.

### Escala, distribuição e implantação

37. **DEVE** separar a camada de borda (mantém conexões, assinaturas e fila de saída) da camada que gera e distribui eventos (barramento ou donos de canal). Porque: a borda escala por número de conexões; a distribuição, por vazão de eventos; escalar juntos desperdiça um dos dois.
38. **DEVE** fazer cada instância de borda assinar apenas os canais que têm ao menos um cliente local e cancelar quando o último sai. Porque: assinar tudo transforma o barramento em difusão total e a borda em gargalo de CPU.
39. **DEVE** tratar o barramento entre instâncias como não confiável (mensagem pode atrasar, duplicar ou se perder) e recuperar com o cursor e o replay de uma fonte durável. Porque: publicação e assinatura efêmeras entregam "no máximo uma vez"; a durabilidade vem do armazenamento de eventos recentes, não do barramento.
40. **DEVERIA** roteamento por canal (hash consistente do canal para um dono) quando o estado por canal (histórico recente, numeração) precisa de dono único; usar difusão simples quando os eventos são sem estado e curtos. Porque: dono único dá numeração e ordem sem coordenação extra; difusão é mais simples e basta para efêmeros.
41. **DEVE** dimensionar cada instância pelo menor entre: descritores de arquivo, memória por conexão (buffers + fila de saída + assinaturas), CPU de criptografia e serialização. Porque: conexões ociosas custam memória, não CPU; o limite aparece sem aviso.
42. **DEVE** tolerar que o balanceador distribua conexões novas sem afinidade: nenhuma informação de sessão do cliente pode viver só na memória da instância; o estado de retomada (cursor, assinaturas) fica no cliente e em armazenamento compartilhado. Porque: após queda, o cliente cai em outra instância.
43. **DEVE** balancear por *menor número de conexões* (e não rodízio) quando o balanceador escolhe o destino, e reequilibrar após implantação. Porque: conexões longas acumulam em instâncias antigas e deixam as novas vazias.
44. **DEVE** implantar com drenagem: a instância sai do balanceador, envia ao cliente uma instrução de saída planejada com atraso aleatório distribuído em uma janela (minutos, conforme o total de conexões), e só então encerra o que sobrou. Porque: derrubar todas as conexões juntas gera tempestade de reconexão exatamente quando a capacidade já diminuiu.
45. **DEVERIA** limitar a taxa de aceitação de novas conexões por instância e de retomadas simultâneas (fila de admissão ou erro com dica de espera). Porque: retomada com replay é mais cara que conexão nova; proteger a instância do próprio sucesso da recuperação.
46. **DEVERIA** distribuir implantação em ondas (poucas instâncias por vez), com compatibilidade de protocolo entre versões adjacentes. Porque: versões novas e antigas do servidor coexistem; o cliente conectado a uma retoma em outra.
47. **DEVERIA** disponibilizar um fallback de transporte (do bidirecional para fluxo de eventos, e deste para polling longo) quando a rede bloqueia o protocolo. Porque: proxies corporativos e algumas redes móveis cortam conexões que não reconhecem.

### Protocolo e documentação

48. **DEVE** versionar o protocolo de mensagens: versão negociada no handshake (parâmetro de conexão ou subprotocolo nomeado), com regras de compatibilidade iguais às de [14](./14-compatibilidade-e-evolucao-de-schema.md) e [16](./16-versionamento-de-api.md): campos novos opcionais, tipos de mensagem desconhecidos ignorados pelo cliente, nunca reutilizar um tipo com outro significado. Porque: clientes antigos ficam conectados por dias e não há como forçar atualização no meio da sessão.
49. **DEVE** envelopar toda mensagem com tipo, identificador/cursor (quando aplicável), versão do schema e carga; correlacionar comando e resposta por identificador de correlação. Porque: sem envelope uniforme, cada tipo reinventa roteamento, idempotência e depuração.
50. **DEVE** descrever o canal em especificação legível por máquina (canais, operações de enviar/receber, mensagens com schema, servidores, segurança), gerando documentação, validação e testes de contrato a partir dela. Porque: a especificação de APIs requisição-resposta não cobre mensagens assíncronas; ver [06](./06-descricao-formal-de-contratos.md).
51. **DEVE** documentar fora do schema o que ele não expressa: máquina de estados da conexão, regras de retomada, janela de retenção, limites, códigos de fechamento, política de reconexão. Porque: formatos de descrição formal cobrem estrutura de mensagem, não comportamento temporal.
52. **DEVERIA** usar codificação textual estruturada por padrão e binária só com medição que a justifique. Porque: depuração e compatibilidade importam mais que bytes na maioria dos casos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dados mudam raramente, atraso de dezenas de segundos é aceitável, poucos clientes | Polling curto com intervalo fixo e validador de cache (resposta "sem mudança" barata) | Passe à linha seguinte |
| Servidor→cliente apenas, ambiente pode bloquear protocolos novos, ou o ambiente é legado/somente HTTP | Polling longo (tempo limite perto de 30 s, nova requisição imediata, cursor no pedido) | Passe à linha seguinte |
| Servidor→cliente apenas (feed, painel, progresso, notificações), cliente comanda por requisições comuns | Fluxo de eventos do servidor: reconexão e cursor de retomada já previstos no padrão | Passe à linha seguinte |
| Tráfego bidirecional de baixa latência (chat, colaboração, jogo), ou binário, ou alta frequência do cliente | Conexão persistente bidirecional, com retomada e reconexão implementadas na aplicação | Mantenha o fluxo de eventos + requisições |
| Fluxo de eventos com HTTP/1.1 e várias abas do mesmo navegador | Compartilhe uma conexão entre abas, ou use versão de HTTP com multiplexação | Aceite o limite de ~6 conexões por origem |
| Cliente é dispositivo restrito ou rede instável de baixa banda | Protocolo leve de publicação e assinatura com níveis de entrega, por trás de gateway | Use o canal padrão do tópico |
| Evento deve alcançar o usuário com o app fechado | Notificação push de dispositivo: `../componentes-comuns-de-produto/` | Mantenha o canal aberto só enquanto o app está em primeiro plano |
| Evento destina-se a outro sistema servidor | Webhook de saída: [19](./19-webhooks-de-saida.md) | Canal ao cliente |
| Lacuna de eventos desde a queda cabe na janela de retenção | Replay a partir do cursor | Cliente recarrega estado por consulta comum e recomeça |
| Cliente lento enche a fila | Coalescer (estado) ou fechar com "retome do cursor" (eventos) | Nunca esperar o cliente |
| Operação demorada com resultado único | Operação de longa duração: [13](./13-operacoes-de-longa-duracao.md) (consulta ou callback) | Canal só se houver progresso contínuo |
| Instâncias precisam trocar mensagens | Barramento de publicação e assinatura com assinatura sob demanda por canal | Dono único por canal se há numeração e histórico por canal |
| Conexão precisa ficar no mobile em segundo plano | Reduza batimentos, agrupe envios, prefira push de dispositivo | Batimento padrão |

> Nota (posição minoritária): parte da literatura de mercado trata a conexão bidirecional como padrão e o fluxo de eventos como atalho para casos simples. A posição adotada aqui, dominante nas fontes de projeto e especificação, é escolher o transporte mais simples que cobre o padrão de comunicação: o fluxo de eventos cobre a maioria dos casos servidor→cliente com reconexão e cursor embutidos, e o canal bidirecional só se justifica com tráfego real do cliente para o servidor em baixa latência.

> Nota (posição minoritária): a especificação de polling longo e streaming sobre HTTP aponta 30 s como tempo limite seguro, mas relata sucesso com até 120 s em ambientes controlados. Adote 30 s e revise só com medição na rota real.

> Nota: o protocolo de conexão bidirecional não prevê canais virtuais por conexão; "canal" nesta seção é conceito do protocolo de mensagens da aplicação, que viaja sobre uma conexão única.

## Checklist

**Ao planejar**

- [ ] O padrão de comunicação está explícito (somente servidor→cliente, bidirecional, resultado único) e justifica o transporte escolhido.
- [ ] Existe caminho de consulta comum para o estado atual e para recuperação.
- [ ] Os tipos de mensagem, o envelope, os canais e a máquina de estados da conexão estão descritos em especificação formal e em texto.
- [ ] A garantia de entrega (no máximo uma vez, pelo menos uma vez com deduplicação) e o escopo da ordem estão declarados.
- [ ] Cursor por canal definido, quem o numera, e janela de retenção e comportamento fora dela.
- [ ] Intervalo de batimento verificado contra os tempos ociosos de toda a rota (balanceador, proxy, NAT móvel).
- [ ] Política de reconexão (backoff, teto, jitter, dica do servidor, "não reconectar") e tabela de códigos de fechamento.
- [ ] Autorização por canal e reautorização em expiração/mudança de permissão definidas.
- [ ] Limites: tamanho de mensagem, taxa, assinaturas, conexões por usuário, fila de saída e política de overflow.
- [ ] Modelo de escala: separação borda/distribuição, assinatura sob demanda, fonte durável para replay.
- [ ] Plano de implantação com drenagem e espalhamento de reconexões; limite de admissão por instância.
- [ ] Fallback de transporte e estratégia de versionamento do protocolo.
- [ ] Impacto em mobile (bateria, rádio, rede instável) avaliado.

**Ao revisar**

- [ ] Cada reconexão tem atraso aleatório; nenhum laço de retry sem backoff.
- [ ] A passagem do replay ao vivo tem teste com evento publicado durante o replay.
- [ ] O cliente deduplica por cursor e não assume ordem entre canais.
- [ ] A fila de saída por conexão é limitada e tem política de overflow; um cliente lento não bloqueia os demais.
- [ ] Credencial não vai em URL de longa duração; origem validada; assinatura autorizada a cada pedido.
- [ ] Não há estado de sessão só em memória de uma instância.
- [ ] Mensagens desconhecidas são ignoradas, não derrubam a conexão do cliente antigo.
- [ ] Implantação testada: drenagem não gera pico de reconexão acima do limite de admissão.
- [ ] Teste de caos: matar conexão sem fechamento limpo, cortar rede, estourar cursor expirado.
- [ ] Métricas: conexões, taxa de reconexão, latência evento→soquete, profundidade de fila, expulsões por lentidão, retomadas com/sem sucesso.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Polling curto a cada 1 s por cliente "para parecer em tempo real" | Polling longo ou fluxo de eventos; ou aumente o intervalo com validador de cache |
| Todos os clientes reconectam no mesmo segundo após deploy ou queda | Jitter, backoff exponencial, drenagem escalonada, limite de admissão |
| Cliente reconecta e perde eventos sem saber | Cursor por canal, replay, sinal de "cursor expirado" |
| Cliente reconecta e recebe tudo de novo, duplicado | Identificador por evento e deduplicação por cursor no cliente |
| Conexão "viva" que não recebe nada há minutos | Batimento com resposta e prazo; fechar como morta e reconectar |
| Intervalo de batimento maior que o tempo ocioso do balanceador | Medir a rota, reduzir o intervalo |
| Cada instância numera os eventos | Numerar na origem ou no dono do canal |
| Uma instância assina todos os canais do barramento | Assinatura sob demanda por canal com clientes locais |
| Fila de saída ilimitada por conexão | Limite, coalescência, fechamento de cliente lento |
| Laço que envia ao cliente A e só depois ao B, bloqueando no mais lento | Envio independente por conexão |
| Autorização só no handshake | Autorizar cada assinatura; reautorizar na expiração |
| Credencial longa na URL de conexão | Credencial curta e de uso único, ou envio na primeira mensagem |
| Sem validação de origem para clientes de navegador | Lista de origens permitidas; tratar como forjável para os demais |
| Presença baseada em evento de desconexão | Lease com expiração renovado por batimento |
| Eventos de digitação passam pelo mesmo caminho durável do chat | Classe efêmera sem cursor nem replay |
| Servidor desliga e fecha todas as conexões ao mesmo tempo | Drenagem com aviso de saída planejada e atraso aleatório |
| Rodízio puro sem reequilíbrio: instâncias novas vazias | Menor número de conexões; reequilíbrio após implantação |
| Protocolo sem versão; tipo reaproveitado com outro significado | Versão no handshake e regras de evolução compatível |
| Documentação só de exemplos, sem máquina de estados | Especificação formal + texto sobre ciclo de vida, retenção e códigos |
| Mensagens grandes numa conexão de baixa latência | Fragmentar ou entregar por requisição comum com referência |
| Contar com ordem global ou "exatamente uma vez" no fio | Ordem por canal, pelo-menos-uma-vez e cliente idempotente |

## Exemplo agnóstico

**Máquina de estados do cliente**

```
estado = DESCONECTADO
cursor[canal] = 0 para cada canal assinado      // persistido no cliente
tentativa = 0

função conectar():
    estado = CONECTANDO
    abrir_conexao(endpoint, versao_protocolo = 3)
    ao abrir:   enviar(AUTENTICAR, credencial_curta)

ao receber OLA(sessao, intervalo_batimento, limites):
    agendar_batimento(intervalo_batimento * aleatorio(0,1))   // jitter no primeiro
    para cada canal assinado:
        enviar(ASSINAR, canal, a_partir_de = cursor[canal])
    estado = RETOMANDO                                // tentativa só zera com a conexão estável

ao receber EVENTO(canal, cursor_evento, tipo, carga):
    se cursor_evento <= cursor[canal]: ignorar          // duplicado
    senão se cursor_evento > cursor[canal] + 1:         // lacuna: vale no replay e ao vivo
        se não há reassinatura pendente do canal:       // pendente até FIM_DE_REPLAY ou CURSOR_EXPIRADO
            enviar(ASSINAR, canal, a_partir_de = cursor[canal])
    senão:
        aplicar(tipo, carga); cursor[canal] = cursor_evento

ao receber ULTIMO_CURSOR(canal, c):    se c > cursor[canal]: reassinar como na lacuna
ao receber EVENTO sem cursor (efêmero): aplicar(tipo, carga)
ao receber FIM_DE_REPLAY(canal):       estado = AO_VIVO
após um intervalo_batimento em AO_VIVO sem queda:  tentativa = 0
ao receber CURSOR_EXPIRADO(canal):
    estado_local = consultar_estado_atual(canal)       // estado e cursor lidos juntos
    cursor[canal] = estado_local.cursor
    enviar(ASSINAR, canal, a_partir_de = cursor[canal])
ao receber SAIDA_PLANEJADA(espera_ms):                 // a conexão atual continua entregando
    após espera_ms: abrir a conexão nova e assinar a partir do cursor
                    com a nova em AO_VIVO: fechar_limpo(a antiga)   // o cursor descarta repetidos
ao receber FECHAMENTO(codigo):
    se codigo em {CREDENCIAL_INVALIDA, VERSAO_INCOMPATIVEL}: parar e avisar usuario
    se codigo == CREDENCIAL_EXPIRADA: renovar credencial, conectar()
    senão: reconectar_com_backoff()

ao silencio > 3 * intervalo_batimento: fechar(codigo_morta); reconectar_com_backoff()

função reconectar_com_backoff():
    tentativa += 1
    teto = min(60s, 1s * 2^tentativa)
    espera = aleatorio(0, teto)           // jitter total
    agendar(conectar, (dica_do_servidor ou 0) + espera)   // somar mantém o espalhamento
```

**Envelope de mensagem (esquema neutro)**

```
{
  "v": 3,                         // versão do protocolo
  "tipo": "pedido.status_alterado",
  "canal": "pedido/9f2c",
  "cursor": 18274,                // contíguo por canal; ausente em efêmeros
  "correlacao": null,             // preenchido em respostas a comandos
  "carga": { "pedido_id": "9f2c", "status": "enviado" }
}
```

**Servidor: borda e distribuição**

```
na borda, ao ASSINAR(canal, a_partir_de):
    autorizar(usuario, canal) ou fechar(CODIGO_PROIBIDO)
    se canal não tem assinante local: assinar_no_barramento(canal) e aguardar a confirmação
    assinantes_locais[canal].substituir(conexao, modo = RETIDO)   // recebe, mas guarda em buffer limitado
    se a_partir_de + 1 < armazenamento.menor_cursor_retido(canal):
        assinantes_locais[canal].remover(conexao); enviar(CURSOR_EXPIRADO, canal); encerrar
    ultimo = enviar_em_ordem(armazenamento.ler(canal, depois_de = a_partir_de)) ou a_partir_de
    enviar(FIM_DE_REPLAY, canal)
    enviar em ordem os retidos com cursor > ultimo; modo = AO_VIVO     // troca atômica com o buffer
    // buffer estourou: fechar(CODIGO_CLIENTE_LENTO); o cliente retoma do cursor

ao evento do barramento(canal, evento):
    para cada conexao em assinantes_locais[canal]:
        se conexao.fila.tamanho > LIMITE:
            se evento.efemero: descartar
            senão: conexao.fechar(CODIGO_CLIENTE_LENTO)      // retoma do cursor
        senão: conexao.fila.empilhar(evento)

na origem (dono do canal), ao publicar:
    transação: evento.cursor = proximo_cursor(canal)      // contador do canal, travado até o commit:
               armazenamento.anexar(canal, evento)       // sem buracos e em ordem de commit
    barramento.publicar(canal, evento)       // efêmero, pode perder: o próximo evento revela a lacuna
periodicamente: barramento.publicar(canal, ULTIMO_CURSOR)   // revela a perda do último evento;
                                                            // cliente atrás dele assina de novo

ao implantar (instância saindo):
    retirar do balanceador
    para cada conexao: enviar(SAIDA_PLANEJADA, espera_ms = janela_total * aleatorio(0,1))
    aguardar até janela_total + folga para a troca, ou 0 conexões; fechar o resto
```

## Referências

**Livros**

- Ilya Grigorik, *High Performance Browser Networking*, cap. 16 (Server-Sent Events) e 17 (WebSocket), publicado abertamente pelo autor — https://hpbn.co/websocket/ — embasa: comparação entre polling, fluxo de eventos e conexão bidirecional, uso de TLS contra intermediários, timeouts em proxies e balanceadores, batimento, custo em redes móveis e bloqueio de cabeça de fila. O capítulo de SSE em si não foi lido; as afirmações sobre ele vêm da página de WebSocket que o referencia.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 11 (Stream Processing: entrega, redelivery e ordem em brokers, offsets de consumidor) — (não aberto: citado por conhecimento consolidado) — embasa: cursor cumulativo em vez de ack por mensagem, reordenação em redelivery com balanceamento de carga, entrega pelo-menos-uma-vez mais idempotência. Confirmado em fontes abertas: a recomendação de entrega pelo-menos-uma-vez e a necessidade de tratar ordem fora do transporte aparecem também em https://ably.com/topic/websocket-alternatives.

**Artigos/papers**

- IETF, RFC 6202, *Known Issues and Best Practices for the Use of Long Polling and Streaming in Bidirectional HTTP* — https://www.rfc-editor.org/rfc/rfc6202 — embasa: custos e latência do polling longo, streaming e intermediários, limite de conexões, tempo limite de 30 s, cabeçalhos de cache, enquadramento na aplicação.
- IETF, RFC 6455, *The WebSocket Protocol* — https://www.rfc-editor.org/rfc/rfc6455 — embasa: handshake, frames de controle (ping, pong, close), códigos de fechamento, backoff aleatório após fechamento anormal (7.2.3), verificação de origem, limites de tamanho de mensagem e quadro, TLS.
- WHATWG, *HTML Living Standard — Server-sent events* — https://html.spec.whatwg.org/multipage/server-sent-events.html — embasa: formato do fluxo de eventos, identificador de evento e cabeçalho de retomada, intervalo de reconexão ditado pelo servidor, comentários como keepalive, parada da reconexão, limite de conexões por origem.
- AsyncAPI Initiative, *AsyncAPI Specification 3.1.0* — https://www.asyncapi.com/docs/reference/specification/v3.1.0 — embasa: descrição formal de servidores, canais, operações de enviar/receber, mensagens, segurança e bindings por protocolo.
- AsyncAPI Initiative, *WebSockets Channel Binding* — https://www.asyncapi.com/docs/reference/bindings/websockets — embasa: o canal do binding equivale à conexão e não há canais virtuais; a modelagem de canais lógicos e do ciclo de vida precisa ser documentada à parte.

**Blogs**

- Slack Engineering, *Real-time Messaging* — https://slack.engineering/real-time-messaging/ — embasa: camada de borda com estado separada de donos de canal por hash consistente, presença como serviço próprio, fan-out por assinatura entre instâncias, eventos transitórios no mesmo caminho, implantação regional da borda.
- Ably, *WebSocket alternatives: Exploring realtime protocols* — https://ably.com/topic/websocket-alternatives — embasa: critérios de escolha entre transportes, ordem apenas dentro da conexão, reconexão manual no canal bidirecional, replay de mensagens perdidas na camada de aplicação, fallback de transporte. Fonte de fornecedor; usada só para critérios cruzados com as fontes normativas.
- Discord, *Gateway* (documentação do desenvolvedor) — https://docs.discord.com/developers/events/gateway — embasa: handshake de aplicação com intervalo de batimento, jitter no primeiro batimento, confirmação de batimento e conexão zumbi, retomada por identificador de sessão e último número de sequência, sessão inválida, instrução de reconexão, limite de mensagens por conexão com desconexão, sharding de assinaturas.

**Sites/guias de referência**

- MDN Web Docs, *Writing WebSocket servers* — https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API/Writing_WebSocket_servers — embasa: handshake, enquadramento, fragmentação, ping/pong, fechamento, subprotocolos como mecanismo de negociação do formato de mensagem. A ausência de contrapressão na API de navegador não consta na página aberta e foi mantida como regra de projeto de aplicação (limite de fila, medição de buffer), não como afirmação da fonte.
