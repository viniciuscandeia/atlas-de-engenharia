---
assunto: sistemas-distribuidos-e-consistencia
topico: sincronizacao-offline-e-local-first
resumo: Como construir clientes que leem e escrevem sem rede, sincronizam depois por protocolo incremental, detectam e resolvem conflitos e mantêm o servidor como autoridade de regras e autorização.
quando_ler: ao projetar app que precisa funcionar sem rede, ao introduzir fila de mutações pendentes ou protocolo de sincronização, ao decidir como resolver edições concorrentes entre dispositivos, ou ao tratar clientes desconectados por muito tempo ou com schema antigo.
relacionados: [sistemas-distribuidos-e-consistencia/19-crdts, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/08-garantias-de-sessao, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade, sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade, sistemas-distribuidos-e-consistencia/18-ilusao-do-exactly-once, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, arquitetura-de-clientes, seguranca-por-design, identidade-e-acesso, ciclo-de-vida-dos-dados, banco-de-dados/15-migrations-de-schema]
---
# Sincronização offline, local-first e resolução de conflitos no cliente

## Conceitos

**Problema.** Um cliente que só funciona com rede trata o servidor como única fonte de verdade e a tela como cache descartável. Isso gera latência em toda interação, indisponibilidade em túnel, avião e rede ruim, e falha total quando o servidor cai. A alternativa é inverter os papéis: o armazenamento local do dispositivo é a fonte primária de leitura e escrita, e a rede apenas move mudanças em segundo plano. Cada dispositivo vira uma réplica que aceita escritas sem coordenação, o caso extremo de replicação multi-líder em que a rede entre as réplicas é pouco confiável (ver [10-conflitos-em-replicacao-multi-lider-e-sem-lider](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md)).

**Dois posicionamentos.**

- *Offline-first com servidor autoritativo:* o cliente decide primeiro de forma otimista, o servidor reexecuta e decide de fato. É o modelo de apps corporativos e de produto: regras de negócio, autorização e invariantes ficam no servidor.
- *Local-first pleno:* o dispositivo é primário e o servidor é apenas um par auxiliar (relé, backup, descoberta). Costuma usar tipos de dados convergentes (teoria em [19-crdts](./19-crdts.md)) e dispensa o servidor para correção. Serve a documentos pessoais e colaborativos, não a regras que exigem arbitragem central, como estoque ou saldo.

Este tópico cobre sobretudo o primeiro, e trata o segundo onde a decisão difere.

**Peças de uma arquitetura de sincronização.**

1. *Armazenamento local* durável (consultável), com a visão que a interface lê.
2. *Fila de mutações pendentes* (caixa de saída durável): registro ordenado das intenções do usuário ainda não confirmadas.
3. *Protocolo de sincronização*: envio das mutações (push) e recebimento das mudanças do servidor (pull ou fluxo).
4. *Detecção e resolução de conflitos*: onde e como duas edições concorrentes viram um resultado único.
5. *Reaplicação (rebase) das pendentes* sobre o estado novo do servidor.
6. *Autoridade do servidor*: revalidação e autorização de cada mutação na chegada.
7. *Evolução de schema* com versões antigas em campo.
8. *Apresentação de estado ao usuário*: pendente, sincronizado, em conflito, rejeitado.

**Modelo de sincronização: estado, operações ou tipos convergentes.**

| Modelo | O que trafega | Conflito | Custo |
|---|---|---|---|
| Por estado | Valor novo do objeto inteiro (ou diferença por campo) | Detectado por versão; resolução típica "último escritor vence" por campo ou objeto | Simples; perde edições concorrentes no mesmo campo; objeto grande custa banda |
| Por operações (mutações) | Intenção nomeada com argumentos ("reservar sala X") | Cada operação tem pré-condição; servidor reexecuta e pode rejeitar ou ajustar | Exige log e ordem acordada; resolução semântica e fiel à regra de negócio |
| Por tipos convergentes | Operações ou estados de estruturas projetadas para fundir | Fusão automática por construção; conflito residual só no mesmo atributo | Metadados crescentes, histórico a podar, regras de negócio difíceis de expressar |

A literatura de replicação otimista distingue *transferência de estado* (simples, só envia o conteúdo mais novo) de *transferência de operações* (mantém histórico, mais eficiente com objetos grandes e operações de alto nível, permite resolução mais flexível porque duas atualizações a partes diferentes do mesmo objeto não conflitam semanticamente). Também distingue escalonamento sintático (ordem por tempo e origem) de semântico (explora comutatividade e pré-condições para reduzir conflitos).

**Conflito.** Duas operações concorrentes (nenhuma observou a outra; ver [03-relogios-logicos-e-causalidade](./03-relogios-logicos-e-causalidade.md)) violam uma pré-condição quando executadas em conjunto. Detecção *sintática* declara conflito entre quaisquer escritas concorrentes ao mesmo objeto (versão, vetor de versões). Detecção *semântica* verifica uma pré-condição da aplicação (ex.: "a sala ainda está livre nesse horário") e conflita só quando a regra seria violada. Semântica gera menos conflitos falsos e depende do domínio.

**Mutação otimista e reposicionamento.** O cliente executa a mutação localmente já, e a registra como pendente. Quando o servidor entrega um estado novo, o cliente desfaz as pendentes, aplica o estado do servidor e reaplica as pendentes sobre ele. É o mesmo raciocínio de ramificação e reposicionamento de um sistema de controle de versão: o estado confirmado do servidor é o ramo principal, as pendentes são um ramo local. Ao reaplicar, a mutação pode produzir efeito diferente do original (a sala já foi tomada), e isso é aceitável porque o código da mutação define a política.

**Escritas tentativas e confirmadas.** Todo estado local derivado de pendentes é *tentativo*: pode mudar de forma. O estado cuja ordem o servidor já fixou é *confirmado* e nunca será desfeito. A interface deve distinguir os dois (ver Decisões e Exemplo).

**Remoções.** Em protocolos por estado, o objeto removido precisa deixar uma lápide (identificador mais carimbo de versão, sem conteúdo), senão um cliente atrasado o ressuscita ao reenviar a cópia antiga. Lápides crescem sem limite e precisam de política de descarte, o que cria o problema do cliente longamente desconectado.

**Cliente longamente desconectado.** A garantia "ninguém me reenvia dado antigo" vale apenas dentro da janela de retenção de lápides, de log de mudanças ou de histórico. Passada a janela, o servidor não consegue mais calcular a diferença incremental nem reconhecer remoções. Solução: detectar o cliente fora da janela e forçar ressincronização completa, preservando as mutações pendentes dele para reaplicação.

**Evolução de schema com versões antigas em campo.** Sem coordenador único de versão, dispositivos com versões diferentes escrevem e leem o mesmo dado. É preciso compatibilidade nos dois sentidos: o código novo lê dado antigo (retrocompatível) e o código antigo lê dado novo (compatível para frente). Um cliente velho pode reintroduzir um campo que uma migração acabou de remover. Isso é tratado por camada de tradução entre versões, não por condicionais espalhadas (ver Regras 18 a 20 e [../banco-de-dados/15-migrations-de-schema.md](../banco-de-dados/15-migrations-de-schema.md)).

**Fora de escopo, com ponteiro.** Teoria e catálogo de tipos convergentes: [19-crdts](./19-crdts.md). Gerência de estado, cache e interface otimista como arquitetura de cliente, e distribuição de clientes móveis com convivência de versões: [../arquitetura-de-clientes/](../arquitetura-de-clientes/). Criptografia e proteção dos dados no dispositivo: [../seguranca-por-design/](../seguranca-por-design/). Replicação entre réplicas de servidor: [10-conflitos-em-replicacao-multi-lider-e-sem-lider](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md).

## Regras

**Arquitetura e armazenamento**

1. **DEVE** ler e escrever sempre no armazenamento local, nunca esperar a rede para atualizar a tela. Porque: é isso que dá resposta imediata e funcionamento offline; interface otimista sobre requisição direta só esconde a latência e falha quando a rede falha.
2. **DEVE** persistir a fila de mutações pendentes de forma durável, na mesma transação que grava o efeito local. Porque: fechar o app ou perder a bateria entre "aplicou localmente" e "enviou" não pode perder a intenção do usuário nem deixar o estado local sem pendente correspondente.
3. **DEVE** manter separados o estado confirmado (último estado entregue pelo servidor) e o estado tentativo (confirmado mais pendentes reaplicadas). Porque: o reposicionamento exige poder descartar e recalcular o tentativo sem perder o confirmado.
4. **DEVERIA** modelar escritas como mutações nomeadas com argumentos de negócio ("mover cartão para coluna"), não como sobrescrita de linhas. Porque: o servidor reexecuta a regra e a conflita semanticamente; sobrescrita de estado perde a intenção e produz mais conflitos falsos.
5. **EVITAR** tratar o armazenamento local como cache descartável que o servidor sobrescreve incondicionalmente. Porque: apaga edições pendentes e destrói a confiança de quem trabalhou offline.

**Protocolo**

6. **DEVE** dar a cada mutação um identificador único por cliente, sequencial e monotônico, e fazer o servidor registrar o maior identificador aplicado por cliente. Porque: torna o envio idempotente (reenvio após timeout não duplica), define ordem causal por cliente e permite ao cliente descartar com precisão as pendentes confirmadas (ver [18-ilusao-do-exactly-once](./18-ilusao-do-exactly-once.md)).
7. **DEVE** sincronizar de forma incremental por cursor opaco de versão do servidor, nunca reenviar o conjunto inteiro a cada ciclo. Porque: banda e bateria; o servidor devolve apenas o que mudou desde o cursor e um novo cursor.
8. **DEVE** tornar o cursor opaco ao cliente e versionável no servidor. Porque: permite trocar a granularidade (global, por espaço, por linha) sem mudar o cliente.
9. **DEVE** aplicar a resposta do pull (diferença do servidor, remoção das pendentes confirmadas, reaplicação das restantes) de forma atômica para a interface. Porque: estados intermediários mostram valores que oscilam e somem.
10. **DEVERIA** usar notificação sem conteúdo ("há novidade, faça pull") para latência baixa, e manter pull periódico como rede de segurança. Porque: o canal de notificação perde mensagens, o pull é a fonte da verdade.
11. **DEVERIA** agrupar mutações pendentes em lote no envio, preservando a ordem por cliente. Porque: reduz viagens; a ordem preserva dependências entre mutações do mesmo cliente.
12. **DEVE** suportar sincronização parcial quando o conjunto de dados do usuário não cabe no dispositivo ou nem tudo é autorizado: o servidor decide o subconjunto por consulta ou por escopo, e informa remoções do que saiu do escopo. Porque: baixar tudo é inviável e vaza dados que o usuário não deveria ter.

**Autoridade e conflitos**

13. **DEVE** revalidar regras de negócio e autorização de cada mutação na chegada ao servidor, como se fosse uma requisição nova, com a identidade da sessão atual e não a do momento da edição. Porque: o cliente é inconfiável; permissão pode ter sido revogada enquanto estava offline (ver [../identidade-e-acesso/](../identidade-e-acesso/)).
14. **DEVE** escrever a mutação uma vez para o cliente (especulativa) e uma vez para o servidor (autoritativa) com a mesma assinatura, aceitando que as duas podem divergir, e o servidor vence. Porque: o resultado do servidor é o canônico; o cliente só prevê.
15. **DEVE** escolher a estratégia de resolução por tipo de dado e regra de domínio, e registrá-la por campo ou por operação: campo independente por último escritor; contador por soma de deltas; conjunto por união com remoções explícitas; texto compartilhado por tipo convergente ou por transformação; recurso escasso por reserva arbitrada no servidor. Porque: não existe política universal; o último escritor vence perde incrementos de contador e dados de texto.
16. **DEVE** deixar o servidor rejeitar uma mutação com motivo estruturado, e o cliente reagir (reverter o efeito local, registrar o erro para o usuário, ou propor alternativa). Porque: rejeição silenciosa deixa o usuário acreditando que a ação valeu.
17. **EVITAR** usar relógio de parede do dispositivo para decidir quem vence. Porque: relógios de dispositivo são ajustáveis e errados; se for inevitável o desempate por tempo, use relógio lógico híbrido e ordem total por identificador (ver [02-relogios-fisicos-e-incerteza-de-tempo](./02-relogios-fisicos-e-incerteza-de-tempo.md) e [03-relogios-logicos-e-causalidade](./03-relogios-logicos-e-causalidade.md)).

**Evolução, remoção e retenção**

18. **DEVE** rotular cada mutação e cada registro com a versão de schema do escritor, e traduzir na leitura entre versões por camada isolada, não por condicionais espalhadas. Porque: dispositivos antigos e novos coexistem; tradução na leitura também cobre versões futuras de que o escritor não sabia.
19. **DEVE** definir faixa de versões mínima suportada e forçar atualização ou ressincronização quando o cliente está fora dela. Porque: compatibilidade infinita é custo infinito.
20. **DEVE** desenhar mudanças de schema em duas fases (aditiva e tolerante a campo desconhecido, depois remoção) e tratar campos desconhecidos preservando-os, não descartando-os. Porque: um cliente antigo que descarta campo novo corrompe o dado para os demais.
21. **DEVE** representar remoção como marca explícita (lápide ou estado "removido") com política de retenção, e detectar o cliente que ficou fora da retenção. Porque: sem lápide a remoção não se propaga; sem política o armazenamento cresce sem limite.
22. **DEVE** gerar identificadores de objetos criados offline no cliente, sem colisão (aleatórios globalmente únicos ou prefixados pelo identificador do cliente), e tratar colisão residual no servidor. Porque: o cliente precisa referenciar o objeto antes de o servidor existir; identificador sequencial do banco só existe depois.
23. **DEVERIA** limitar o histórico retido de operações ou de metadados convergentes e prever compactação com ponto de corte conhecido. Porque: histórico de edições finas cresce sem limite, e o corte só é seguro se nenhum cliente vivo precisar do trecho cortado.

**Experiência do usuário**

24. **DEVE** mostrar por item ou documento pelo menos quatro estados distintos: sincronizado, pendente (salvo no dispositivo, ainda não confirmado), em conflito (exige decisão ou foi resolvido de forma que o usuário deve saber) e rejeitado (o servidor recusou, com motivo). Porque: sem isso o usuário não sabe se o trabalho existe em outro dispositivo, e perde confiança.
25. **DEVE** mostrar um indicador global de conectividade e de fila pendente, e permitir ao usuário forçar sincronização. Porque: transparência reduz o medo de perda.
26. **DEVERIA** expor histórico de mudanças e de quem alterou (quando o produto for colaborativo) e permitir desfazer sem sobrescrever edições alheias. Porque: sem servidor mediando, o usuário precisa entender como o documento chegou ao estado atual.
27. **EVITAR** pedir decisão ao usuário para conflito que uma regra automática resolve sem perda relevante. Porque: pergunta demais cansa; reserve o diálogo para perda real de dados e mostre as duas versões lado a lado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Regras de negócio exigem arbitragem central (estoque, saldo, vaga, unicidade) | Offline-first com servidor autoritativo e mutações nomeadas reexecutadas no servidor; reserva ou confirmação para recurso escasso ([16-reserva-reconciliacao-e-invariantes-entre-servicos](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md)) | Se o dado é pessoal ou colaborativo sem invariante global, considerar tipos convergentes |
| Edição colaborativa concorrente de texto ou estrutura aninhada no mesmo documento | Tipo convergente ou transformação operacional ([19-crdts](./19-crdts.md)) | Para objetos de campos independentes (cartões, formulários), basta último escritor por campo com servidor ordenando |
| Objetos pequenos, poucos campos, sobrescrita aceitável | Sincronização por estado com versão por objeto e último escritor por campo | Se perder edição concorrente no mesmo campo é inaceitável, operações ou tipos convergentes |
| Valor é contador, saldo ou acumulador | Enviar deltas (operações comutativas) e somar no servidor | Nunca enviar o valor final calculado no cliente |
| Conjunto de itens (tags, participantes) | Operações de adicionar e remover por elemento; remoção vence ou adição vence, conforme o domínio | Reenviar o conjunto inteiro apaga adições concorrentes |
| Conflito semântico possível e impacto alto (reserva, agenda) | Pré-condição explícita na mutação; servidor rejeita ou aplica alternativa declarada; usuário é avisado | Se baixo impacto, aceitar o resultado do servidor e informar |
| Perder a edição do usuário é inaceitável e sem regra automática segura | Resolução assistida: guardar as duas versões, mostrar lado a lado, o usuário decide | Resolver automaticamente e registrar em histórico |
| Dados grandes ou autorização por linha | Cursor por versão de linha, sincronização parcial por escopo | Para dados pequenos e acesso total, versão global ou por espaço basta; recomputar tudo é aceitável se muito raro |
| Alta taxa de escrita no mesmo espaço | Versão por espaço ou por linha (versão global serializa todos os envios) | Versão global é a mais simples e basta em baixa concorrência |
| Cliente voltou depois da janela de retenção | Ressincronização completa e reaplicação das pendentes sobre o novo estado, com revisão de conflito | Dentro da janela, diferença incremental pelo cursor |
| Cliente com schema fora da faixa suportada | Bloquear escrita, exigir atualização, preservar pendentes | Dentro da faixa, traduzir na leitura |
| Mutação pendente referencia objeto que o servidor removeu | Rejeitar com motivo e manter cópia para o usuário recuperar | Recriar só se o domínio permitir e o usuário confirmar |
| Mutação não é idempotente por natureza (transferência, envio de mensagem) | Chave de idempotência por (cliente, mutação) e registro no servidor antes do efeito externo | Se a operação é naturalmente idempotente (definir valor), reexecução basta |
| Usuário editou offline com permissão que foi revogada | Servidor rejeita com motivo de autorização, cliente preserva o conteúdo para exportar ou descartar | Aplicar apenas se a permissão da época for exigida por auditoria, e então por regra explícita |

> Nota (posição minoritária): a visão local-first pura defende que o servidor nunca deve ser autoridade, que a fusão automática por tipos convergentes basta e que a política padrão de fusão foi suficiente nos protótipos observados, sem fusão personalizada. A posição dominante em sistemas de produto com regras de negócio é a oposta: servidor autoritativo, mutações reexecutadas, política por domínio. A própria literatura de replicação otimista observa que escrever procedimentos de fusão por aplicação é difícil, salvo nos casos mais simples; isso favorece reduzir conflitos por modelagem (campos independentes, comutatividade) antes de depender de resolução sofisticada.

> Nota (posição minoritária): alguns sistemas de edição colaborativa em tempo real descartam intencionalmente a fusão fina de texto e usam último escritor por propriedade com servidor como autoridade, por simplicidade de implementação e verificação, e porque o objeto editado não é um texto corrido. É escolha válida quando o dado é composto de propriedades independentes.

## Checklist

**Ao planejar**

- [ ] Definido o posicionamento: servidor autoritativo ou pares sem autoridade, e justificado pelo tipo de invariante.
- [ ] Listados os tipos de dado e, para cada um, a estratégia de conflito (campo, contador, conjunto, texto, recurso escasso).
- [ ] Escritas modeladas como mutações com nome, argumentos, pré-condição e política de rejeição.
- [ ] Identificador por cliente e sequência de mutação definidos; envio idempotente.
- [ ] Protocolo incremental com cursor opaco; granularidade do cursor escolhida (global, espaço, linha) conforme concorrência e autorização.
- [ ] Sincronização parcial definida: quem decide o subconjunto, como as saídas de escopo viram remoções.
- [ ] Janela de retenção (lápides, log, histórico) fixada, com comportamento de cliente fora dela.
- [ ] Faixa de versões de schema suportada, estratégia de tradução na leitura e tolerância a campo desconhecido.
- [ ] Identificadores gerados no cliente sem colisão.
- [ ] Estados de interface definidos: sincronizado, pendente, conflito, rejeitado; indicadores globais.
- [ ] Orçamento de armazenamento local e política de despejo de dados já confirmados.
- [ ] Plano de teste com rede simulada: offline longo, reconexão intermitente, relógio errado, duas versões de cliente.

**Ao revisar**

- [ ] Nenhuma tela espera a rede para refletir uma escrita.
- [ ] Toda mutação passa por revalidação e autorização no servidor, com identidade atual.
- [ ] Reenvio de mutação não duplica efeito (testado com resposta perdida).
- [ ] A fila pendente sobrevive a fechamento do app e a reinício.
- [ ] Reaplicação de pendentes sobre estado novo é atômica para a interface e foi testada com estado que invalida a mutação.
- [ ] Remoções propagam e não ressuscitam com cliente atrasado.
- [ ] Cliente fora da retenção cai em ressincronização, não em corrupção silenciosa.
- [ ] Campo desconhecido é preservado ao escrever.
- [ ] Rejeições chegam ao usuário com motivo, nunca são engolidas.
- [ ] Nenhuma decisão de vencedor depende do relógio de parede do dispositivo.
- [ ] Conflito de alto impacto não é resolvido por último escritor.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Spinner a cada ação, tela vazia sem rede | Ler e escrever no armazenamento local; sincronizar em segundo plano |
| Interface otimista que não persiste a intenção; fechar o app perde a edição | Fila de mutações durável gravada junto do efeito local |
| Mutação reenviada após timeout cria item duplicado | Identificador de mutação por cliente, registro do maior identificador aplicado no servidor |
| Pull devolve o conjunto completo toda vez | Cursor opaco e diferença incremental |
| Tela pisca entre valores ao chegar atualização do servidor | Aplicar diferença e reaplicar pendentes de forma atômica |
| "Último escritor vence" para tudo, inclusive contador, estoque e texto | Estratégia por tipo de dado; deltas para acumuladores; arbitragem no servidor para escasso |
| Decisão de vencedor por horário do dispositivo | Ordem do servidor ou relógio lógico híbrido com desempate determinístico |
| Servidor aceita o que o cliente mandou porque "já validou na tela" | Revalidar regra e autorização na chegada, com identidade atual |
| Rejeição do servidor some sem aviso, o item parece salvo | Rejeição estruturada, estado "rejeitado" visível, conteúdo preservado |
| Cópia conflitada gerada com nome estranho que o usuário precisa fundir à mão | Resolução por campo ou operação; assistida só quando necessária, com comparação visual |
| Item removido reaparece depois de sincronizar um dispositivo antigo | Lápide com retenção; detectar cliente fora da janela |
| Cliente que ficou meses offline envia estado velho e sobrescreve o atual | Detectar cursor fora da retenção, ressincronizar e rever pendentes antes de aplicar |
| Migração remove campo; cliente antigo o reintroduz | Duas fases, tolerância a campo desconhecido, tradução entre versões na leitura |
| Cliente antigo descarta campo novo ao salvar e corrompe o dado para os demais | Preservar campos desconhecidos; faixa mínima de versão |
| Identificador sequencial do banco usado como chave de objeto criado offline | Identificador gerado no cliente, globalmente único |
| Histórico de operações cresce sem limite | Retenção, compactação com ponto de corte e reconciliação de clientes atrasados |
| Todos os usuários baixam todos os dados | Sincronização parcial por escopo autorizado |
| Usuário não sabe se o trabalho foi salvo no servidor | Estados visíveis e indicador global de fila |
| Mutação reexecutada no servidor depende de estado só do cliente | Mutação carrega todos os argumentos necessários; servidor não confia em dados derivados do cliente |

## Exemplo agnóstico

Pseudocódigo de um cliente e de um servidor com mutações nomeadas, fila durável, cursor e reaplicação. O esquema é neutro.

```text
// ---------- Cliente ----------
estado local (durável):
  confirmado:   mapa chave -> valor        // último estado entregue pelo servidor
  pendentes:    lista ordenada de {idMut, nome, args, criadoEm}
  cursor:       texto opaco                // devolvido pelo servidor
  idCliente:    id único e estável
  proximoIdMut: inteiro crescente

visao() = reaplicar(confirmado, pendentes)  // o que a interface lê (tentativo)

funcao executarMutacao(nome, args):
  transacao local:
    idMut = proximoIdMut++
    pendentes.anexar({idMut, nome, args})
    // o efeito local é derivado de visao(), não gravado em confirmado
  disparar sincronizar()

funcao reaplicar(base, pendentes):
  v = copia(base)
  para cada p em pendentes:
    resultado = mutadoresCliente[p.nome](v, p.args)   // pode falhar ou escolher outra saída
    se resultado.rejeitado: marcar p como "conflito-local" (visível ao usuário)
  retornar v

funcao sincronizar():
  // 1) envio idempotente, em ordem
  se pendentes não vazio:
    resp = enviarAoServidor({idCliente, mutacoes: pendentes, versaoSchema})
    se resp.erro de autenticação ou schema fora da faixa: parar e avisar usuário
  // 2) recebimento incremental
  resp = buscarDoServidor({idCliente, cursor, versaoSchema})
  se resp.cursorForaDaRetencao:
    // reiniciar a base preservando as pendentes
    confirmado = resp.estadoCompleto
  senao:
    aplicar(confirmado, resp.diferenca)             // inclui lápides
  cursor = resp.novoCursor
  transacao local:
    pendentes = pendentes.filtrar(p => p.idMut > resp.ultimoIdMutAplicado[idCliente])
    // a interface troca de visão de uma só vez, após esta transação

// ---------- Servidor ----------
funcao receberMutacoes(idCliente, mutacoes, versaoSchema):
  ultimo = tabelaCliente[idCliente].ultimoIdMutAplicado
  para cada m em mutacoes ordenadas por idMut:
    se m.idMut <= ultimo: continuar                 // duplicata: ignora, já aplicada
    transacao:
      identidade = sessaoAtual()                    // identidade de agora, não da edição
      se não autorizado(identidade, m): resultado = rejeitada("sem permissão")
      senao se não valida(m):           resultado = rejeitada("regra violada")
      senao:                            resultado = mutadoresServidor[m.nome](bd, m.args, identidade)
                                        // pré-condição semântica, ex.: sala ainda livre?
      se resultado.aplicada: registrar mudança com versao = proximaVersaoGlobal()
      registrar resultado por (idCliente, idMut) // permite informar a rejeição ao cliente
      tabelaCliente[idCliente].ultimoIdMutAplicado = m.idMut
      ultimo = m.idMut

funcao entregarDiferenca(idCliente, cursor):
  se cursor mais antigo que a retenção de lápides e do log: retornar {cursorForaDaRetencao}
  mudancas = linhas e lápides com versao > cursor, filtradas pelo escopo autorizado
  retornar {diferenca: mudancas, novoCursor: maiorVersao, ultimoIdMutAplicado, rejeicoes}
```

Exemplo de estratégia por tipo, em uma lista de tarefas:
```text
titulo, descricao       -> campo independente; último a chegar ao servidor vence, por campo
concluida               -> campo independente; idem
etiquetas               -> conjunto; mutação adicionar(x) e remover(x), nunca regravar o conjunto
contador de votos       -> mutação incrementar(delta); servidor soma
posicao na lista        -> índice fracionário, atualizado junto com o pai em uma só gravação
atribuir a usuario      -> mutação com pré-condição "usuário pertence ao projeto"; rejeição visível
excluir tarefa          -> lápide com retenção; mutações posteriores sobre ela são rejeitadas com motivo
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 5 (Replication: "Clients with offline operation", "Handling write conflicts") (não aberto: citado por conhecimento consolidado) — https://dataintensive.net/ — embasa: cada dispositivo como réplica multi-líder com rede pouco confiável; conflito detectado de forma assíncrona; regra confirmada pelas fontes abertas Bayou e Optimistic Replication abaixo. A página oficial do livro foi aberta, mas só descreve o livro em geral; a prévia do Google Books foi bloqueada por verificação anti-robô e o texto do capítulo não foi lido.

**Artigos/papers**

- D. B. Terry et al., *Managing Update Conflicts in Bayou, a Weakly Connected Replicated Storage System* (1995) — https://www.cs.princeton.edu/courses/archive/fall15/cos518/papers/bayou.pdf — embasa: verificação de dependência por escrita, procedimento de fusão, escritas tentativas e confirmadas, ordem global fixada por servidor primário, desfazer e refazer com log, determinismo da fusão.
- Y. Saito, M. Shapiro, *Optimistic Replication* (ACM Computing Surveys, 2005) — https://pages.cs.wisc.edu/~remzi/Classes/739/Papers/saito-optimistic-05.pdf — embasa: transferência de estado versus de operações, escalonamento e detecção sintáticos versus semânticos, resolução manual versus automática, compromisso (commit), lápides e seu descarte.
- M. Kleppmann, A. Wiggins, P. van Hardenberg, M. McGranaghan, *Local-First Software: You Own Your Data, in spite of the Cloud* (Onward!, 2019) — https://www.inkandswitch.com/essay/local-first/ — embasa: inversão de papéis (dispositivo primário, servidor secundário), sete ideais, papel do servidor como par auxiliar, poucos conflitos reais em protótipos, apresentação de histórico, problemas abertos de schema e crescimento de histórico.
- M. Kleppmann et al., resumo do artigo — https://martin.kleppmann.com/2019/10/23/local-first-at-onward.html — embasa: enquadramento do artigo e dos objetivos (somente resumo aberto).

**Blogs**

- Figma, *How Figma's multiplayer technology works* — https://www.figma.com/blog/how-figmas-multiplayer-technology-works/ — embasa: servidor como autoridade, último escritor por propriedade, descarte de atualização do servidor que conflita com edição local não confirmada, reaplicação de edições offline sobre cópia nova, identificadores de objeto com prefixo do cliente, índice fracionário para ordem de filhos, remoção como marca de existência.
- Ink & Switch, *Cambria: Schema evolution with lenses* — https://www.inkandswitch.com/cambria/ — embasa: compatibilidade retroativa e para frente, tradução entre versões na leitura, escritas rotuladas com a versão do escritor, cliente antigo reintroduzindo campo removido.

**Sites/guias de referência**

- Documentação de protocolo de sincronização de motor de sincronização de cliente (Replicache), *How it works* — https://doc.replicache.dev/concepts/how-it-works — embasa: servidor autoritativo, mutações especulativas e autoritativas, identificador de mutação por cliente, push em ordem, pull com cursor opaco e diferença, rebase atômico, notificação sem conteúdo.
- Mesma documentação, *Backend strategies* — https://doc.replicache.dev/strategies/overview — embasa: estratégias de cursor (reiniciar tudo, versão global, por espaço, por linha), limites de vazão, autorização e sincronização parcial.
- Estudo de engenharia reversa do motor de sincronização da Linear — https://github.com/wzhudev/reverse-linear-sync-engine — embasa: contador de sincronização global monotônico, pacotes delta, fila de transações durável, transação concluída apenas quando o delta correspondente chega, carregamento parcial, reexecução não idempotente após reinício, hash de schema para migração do armazenamento local. Fonte secundária de terceiros, não da empresa.
- crdt.tech — https://crdt.tech/ — embasa: contraste entre replicação fortemente consistente e otimista, e papel de tipos convergentes (aprofundado em [19-crdts](./19-crdts.md)).
- localfirstweb.dev (redireciona para https://lofi.so/) — https://lofi.so/ — embasa: panorama da comunidade e do ecossistema de ferramentas local-first (sem orientação técnica própria).
