---
assunto: mensageria-e-processamento-assincrono
topico: anatomia-da-mensagem-e-padroes-de-transporte
resumo: "Metadados que toda mensagem deve carregar (identificador, correlação, causalidade, contexto, expiração) e os padrões de transporte: requisição e resposta assíncronas, endereço de retorno, referência a conteúdo externo, notificação magra × estado completo, lote, compressão e dados sensíveis."
quando_ler: "ao definir o envelope de mensagens de um sistema novo, ao implementar requisição e resposta sobre fila, ao esbarrar no limite de tamanho do canal ou ao precisar reconstruir um fluxo assíncrono a partir de logs"
relacionados: [mensageria-e-processamento-assincrono/01-fundamentos-de-comunicacao-assincrona, mensageria-e-processamento-assincrono/02-modelos-de-troca-e-roteamento-de-mensagens, mensageria-e-processamento-assincrono/04-semanticas-de-entrega-e-confirmacao, mensageria-e-processamento-assincrono/05-publicacao-confiavel-e-durabilidade-de-mensagens, mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao, mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores, mensageria-e-processamento-assincrono/09-dead-letter-queue-e-reprocessamento, mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo, apis-e-contratos, observabilidade-e-operacao, tempo-dinheiro-e-identificadores, seguranca-por-design]
---
# Anatomia da mensagem e padrões de transporte

## Conceitos

**Mensagem = cabeçalho + corpo.** O corpo carrega o dado de negócio. O cabeçalho (envelope) carrega o que a infraestrutura e os consumidores precisam para rotear, deduplicar, correlacionar, expirar e auditar, sem abrir o corpo. Aplicações de ponta frequentemente ignoram o cabeçalho; por isso o envelope é responsabilidade da camada de mensageria, e o corpo é responsabilidade do domínio. Quando um componente legado não conhece o envelope, um adaptador embrulha o dado na saída e desembrulha na chegada (padrão Envelope Wrapper).

**Metadados mínimos de uma mensagem rastreável e deduplicável:**

| Campo | Papel | Quem preenche |
|---|---|---|
| identificador da mensagem | unicidade; chave de deduplicação e de causalidade | produtor, uma vez; reenvio da mesma mensagem reusa o valor |
| origem (produtor/contexto) | escopo de unicidade do identificador; auditoria | produtor |
| tipo | roteamento e escolha de tratador | produtor |
| instante de criação | ordenação aproximada, métricas de latência fim a fim, base de expiração | produtor |
| identificador de correlação | agrupa todas as mensagens de um mesmo fluxo/conversa | criado na borda; copiado adiante |
| identificador de causalidade | aponta para a mensagem que causou esta (pai direto) | cada emissor, a partir da mensagem em tratamento |
| contexto de rastreio | liga a mensagem a um traço distribuído (técnica em [observabilidade-e-operacao](../observabilidade-e-operacao/)) | propagado pela biblioteca de mensageria |
| endereço de retorno | canal para a resposta (apenas em requisições) | requisitante |
| expiração | limite de validade | produtor |
| indicador de formato/versão | como ler o corpo (detalhes em [apis-e-contratos](../apis-e-contratos/)) | produtor |

**Correlação × causalidade.** Correlação responde "a que fluxo pertence"; é um valor único herdado por todas as mensagens do fluxo. Causalidade responde "quem diretamente me gerou"; é o identificador da mensagem pai. Só correlação produz um conjunto sem estrutura (com vários assinantes de um mesmo evento, tudo se mistura). Correlação mais causalidade produz uma árvore: seguindo os ponteiros de causalidade para trás reconstrói-se a cadeia exata; filtrando por correlação obtém-se o fluxo inteiro.

Regra de propagação ao emitir uma mensagem B enquanto trata A:

- correlação(B) = correlação(A) se existir; senão id(A).
- causalidade(B) = id(A).

**Correlação (padrão) × reply-matching.** Em requisição e resposta, o "identificador de correlação" tem sentido mais estreito: a resposta copia o identificador da requisição para o requisitante casar resposta com pedido. É o mesmo mecanismo, escopo menor. Bibliotecas divergem nos nomes (já houve troca de significado entre "traço", "correlação" e "causalidade" em frameworks); defina o vocabulário do sistema por escrito e não dependa do nome do campo de uma biblioteca.

**Requisição e resposta assíncronas.** A mensageria é unidirecional; para obter resposta usa-se um par de mensagens em dois canais: requisição (ponto a ponto, ou difusão se vários interessados) e resposta (quase sempre ponto a ponto, só para o requisitante). A requisição leva endereço de retorno (o replicador não precisa conhecer o destino da resposta) e identificador de requisição; a resposta copia esse identificador como correlação. O requisitante pode bloquear à espera (simples, mas uma queda perde o contexto e limita a uma requisição pendente por canal de resposta) ou usar um ouvinte assíncrono com callback (muitas requisições pendentes por canal; recuperável após reinício, ao custo de manter o estado das pendentes).

**Variante para clientes sem canal de retorno (borda de API).** O servidor valida, responde de imediato "aceito" com uma referência de consulta e uma dica de intervalo, enfileira o trabalho, e o cliente consulta um recurso de status até um estado terminal; ao concluir, o status aponta para o recurso de resultado. É requisição e resposta sobre fila, com a consulta no lugar do canal de resposta.

**Expiração (tempo de vida).** Marca o limite após o qual a mensagem perde valor. Passado o limite, o sistema para de entregá-la; o consumidor que a recebe e não consegue processar a tempo a descarta. Implementações costumam enviar expiradas a um canal de mensagens mortas (ver [09](./09-dead-letter-queue-e-reprocessamento.md)) ou descartá-las, conforme configuração. Expiração é decisão de negócio ("esta informação ainda serve?"), não de infraestrutura.

**Referência a conteúdo externo (Claim Check).** O produtor grava o conteúdo volumoso num armazenamento externo e envia na mensagem só uma referência. O consumidor usa a referência para buscar o conteúdo quando precisar. Resolve: limite de tamanho do canal, pressão de memória e disco no intermediário, queda de vazão por serialização de mensagens grandes, custo por tamanho, e exposição de conteúdo sensível a quem só roteia.

**Notificação magra × mensagem com estado completo.**

- Notificação magra: carrega identificadores e, no máximo, uma referência de volta. Receptor consulta a origem para obter detalhes. Baixo acoplamento de dados, mensagens pequenas; porém dependência de disponibilidade da origem na hora da leitura, carga de consulta sobre a origem e risco de o fluxo lógico ficar implícito.
- Mensagem com estado completo (transferência de estado por evento): carrega os dados alterados; consumidores mantêm cópia local e operam sem consultar a origem. Mais resiliência e menor latência de leitura; porém mensagens maiores, acoplamento ao formato dos dados, cópias que podem atrasar e lógica de manutenção de cópia nos consumidores.

A escolha de estilo de evento (o que o evento significa) pertence a [arquitetura-e-estilos](../arquitetura-e-estilos/); aqui trata-se só do custo de transporte.

**Lote.** Agrupar várias mensagens (ou itens) numa só unidade de envio/recebimento amortiza custo de rede e de confirmação e aumenta vazão, ao preço de latência adicional, falha parcial (alguns itens do lote falham) e unidade de reentrega maior.

**Compressão.** Reduz bytes em trânsito e armazenados para conteúdo repetitivo (texto estruturado). Exige que produtor e consumidor concordem no algoritmo (declarado no envelope), custa CPU, e não resolve conteúdo já comprimido (imagem, áudio, vídeo).

## Regras

1. **DEVE** dar a toda mensagem um identificador único no escopo do produtor, atribuído uma única vez na criação e preservado em reenvios. Porque: é a chave de deduplicação ([06](./06-consumidores-idempotentes-e-deduplicacao.md)) e o elo da causalidade; reenvio com identificador novo derrota a deduplicação.
2. **DEVE** tornar única a combinação origem + identificador. Porque: dois produtores com o mesmo identificador fazem consumidores descartarem mensagens distintas como duplicata.
3. **DEVE** atribuir o identificador de correlação na borda do fluxo (primeira mensagem ou requisição externa) e copiá-lo, sem alterar, a toda mensagem derivada. Porque: quem cria correlação no meio do fluxo parte o fluxo em dois e perde a visão ponta a ponta.
4. **DEVE** preencher o identificador de causalidade de toda mensagem derivada com o identificador da mensagem em tratamento. Porque: sem ele só se obtém um conjunto de mensagens, não a árvore que explica o que causou o quê.
5. **DEVE** propagar correlação, causalidade e contexto de rastreio de forma automática, na camada de envio/recebimento, não manualmente em cada tratador. Porque: propagação manual é esquecida exatamente nos caminhos raros que mais precisam de diagnóstico.
6. **DEVE** incluir correlação e identificador da mensagem em todo registro de log produzido ao tratá-la. Porque: é o que permite reconstruir o fluxo pelas mensagens de log.
7. **DEVE** incluir endereço de retorno e identificador de requisição em toda requisição que espera resposta, e fazer a resposta copiar o identificador como correlação. Porque: o replicador não deve conhecer o destino; o requisitante precisa casar respostas com pedidos.
8. **DEVE** tratar cada requisição com expiração e o requisitante com tempo-limite próprio, com ação definida ao estourar (falhar, tentar de novo com mesmo identificador, compensar). Porque: sem isso o requisitante espera para sempre ou age sobre resposta que chega tarde.
9. **DEVE** tornar o processamento da requisição idempotente (chave de idempotência fornecida pelo requisitante ou identificador da requisição). Porque: o requisitante não distingue resposta perdida de requisição não recebida e reenviará.
10. **DEVE** definir expiração por tipo de mensagem quando o valor do conteúdo decai com o tempo (comandos com prazo, notificações de estado transitório, requisições com requisitante aguardando) e **NÃO DEVE** expirar mensagens cuja perda é irreparável sem trilha (eventos que são registro de fato). Porque: processar tarde pode ser pior que não processar; descartar fato perde informação.
11. **DEVE** definir o destino de mensagens expiradas (descartar, ou enviar a canal de mensagens mortas monitorado) e medir a taxa de expiração. Porque: expiração silenciosa vira perda de dados sem sinal; taxa alta indica consumidor lento ou prazo mal calibrado.
12. **DEVE** basear a expiração em duração relativa ao instante de envio, ou em instante absoluto com tolerância para dessincronia de relógios, e decidir a expiração no intermediário quando possível. Porque: relógios de produtor e consumidor divergem; expiração absoluta sem tolerância descarta mensagens válidas.
13. **DEVE** usar referência a conteúdo externo quando o conteúdo ultrapassa o limite do canal, quando degrada a vazão de todos os produtores e consumidores, ou quando é sensível e não deve atravessar o intermediário. Porque: limite de tamanho rejeita a mensagem e mensagens grandes consomem recursos que outros fluxos precisam.
14. **DEVE** gravar o conteúdo externo com sucesso confirmado antes de publicar a referência. Porque: referência publicada antes do conteúdo é irresolúvel para o consumidor; o inverso deixa apenas conteúdo órfão, que a limpeza recolhe.
15. **DEVE** atribuir a um componente a posse do ciclo de vida do conteúdo externo (quem apaga e com que critério) e manter a retenção do conteúdo maior que a maior entre: retenção do canal, retenção da fila morta e janela de reprocessamento, com folga. Porque: o armazenamento externo não expira junto com a mensagem, e ela pode ser reinjetada ou relida muito depois do primeiro consumo; sem dono, acumula lixo, ou apaga o que uma referência válida ainda aponta.
16. **DEVE** deixar o envelope declarar se o conteúdo vem embutido ou por referência. Porque: quando a decisão é por mensagem (só acima de um limiar), o consumidor precisa saber qual caminho seguir.
17. **DEVE** manter autorização do conteúdo externo independente da mensagem: a referência não carrega credencial; consumidor e produtor obtêm acesso por sua própria identidade (ou por acesso temporário emitido sob demanda). Porque: credencial dentro da mensagem vaza para todo quem lê, replica e registra mensagens.
18. **DEVERIA** incluir resumo criptográfico (hash) ou assinatura do conteúdo externo na mensagem quando o consumidor precisa verificar integridade, com protocolo para divergência (rejeitar, repetir a busca, encaminhar para investigação). Porque: o conteúdo mora fora do canal e pode ser alterado ou corrompido.
19. **DEVERIA** preferir mensagem magra (identificadores + referência) quando o estado é grande, muda com frequência ou o consumidor precisa do valor mais recente; e mensagem com estado completo quando o consumidor deve operar sem a origem ou a origem não suporta carga de consulta. Porque: cada estilo troca acoplamento de runtime por acoplamento de dados.
20. **DEVERIA** tornar o consumidor de notificação magra tolerante à indisponibilidade da origem (retentativa com recuo) e ao item já ter mudado ou desaparecido. Porque: a consulta de volta acontece depois do envio; o estado pode ser outro.
21. **DEVERIA** carregar na mensagem de estado completo uma versão ou instante monotônico do estado. Porque: com reentrega e reordenação ([07](./07-particionamento-ordem-e-grupos-de-consumidores.md)), consumidor precisa descartar estado mais antigo que a cópia local.
22. **DEVERIA** usar lote quando o custo por mensagem (rede, confirmação) domina e a latência extra é tolerável, com limite de itens, de bytes e de tempo de espera; e definir tratamento de falha parcial por item. Porque: lote sem limite de espera vira latência imprevisível; sem política de falha parcial, um item ruim bloqueia ou repete o lote inteiro.
23. **DEVERIA** declarar no envelope a compressão e o formato de conteúdo, e comprimir só acima de um tamanho mínimo e para conteúdo compressível. Porque: comprimir mensagens pequenas ou já comprimidas gasta CPU sem ganho; o consumidor precisa saber como descomprimir.
24. **DEVERIA** respeitar o limite de tamanho do canal com margem (cabeçalhos e codificação contam), e medir o tamanho real das mensagens por tipo. Porque: o limite se aplica ao tamanho codificado, e crescimento gradual do conteúdo estoura o limite em produção.
25. **DEVERIA** dividir conteúdo grande e naturalmente fatiável em mensagens menores com identificador de sequência, total e identificador de grupo, só quando consumidores processam fatias de forma independente. Porque: é a alternativa ao conteúdo externo, mas exige reordenação, deduplicação e remontagem.
26. **EVITAR** colocar dados pessoais ou sensíveis em cabeçalhos, em identificadores, em contexto de rastreio ou em chaves de roteamento. Porque: cabeçalhos são lidos por intermediários, ferramentas de monitoramento, logs e canais de mensagens mortas, e frequentemente não são cifrados nem mascarados.
27. **DEVE** cifrar (ou retirar para armazenamento protegido) o conteúdo sensível que atravessa intermediário que não precisa lê-lo, e restringir quem lê o canal de mensagens mortas e as ferramentas de inspeção. Porque: a mensagem é copiada, retida e reprocessada; qualquer cópia carrega o dado.
28. **DEVERIA** gerar identificadores de correlação e de rastreio de forma aleatória, sem derivar de dado identificável do usuário, e reiniciar o traço ao cruzar fronteira de confiança. Porque: identificadores previsíveis ou derivados vazam identidade e permitem ligar atividades de terceiros.
29. **EVITAR** tratar identificador de correlação vindo de cliente externo como confiável. Porque: pode ser forjado, colidir ou poluir logs; valide formato e tamanho, ou gere um interno e guarde o externo como atributo.
30. **EVITAR** requisição e resposta como padrão por omissão. Porque: recria acoplamento temporal (o requisitante depende da disponibilidade e da latência do replicador); use quando a resposta é de fato necessária para continuar e prefira eventos quando não for.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| o requisitante é um serviço com canal de resposta próprio e precisa do resultado | requisição e resposta com endereço de retorno e correlação | evento de conclusão publicado, sem canal de resposta |
| o requisitante é um cliente de borda sem canal de retorno (navegador, terceiro) | resposta de aceite imediata com referência de status; consulta do status | retorno por callback/notificação se o cliente expõe destino confiável |
| há muitas requisições pendentes por requisitante | um canal de resposta compartilhado + correlação para casar | um canal de resposta privado por requisição só se pendentes forem poucas e curtas |
| a resposta pode chegar depois que o requisitante desistiu | expiração na requisição + descarte de resposta sem pendente correspondente | aceitar resposta tardia e reconciliar explicitamente |
| mensagem dentro do limite do canal e sem dado que deva ficar fora do intermediário | embutir o conteúdo | referência a conteúdo externo |
| conteúdo acima do limite, ou degrada a vazão, ou é sensível | referência a conteúdo externo com posse de ciclo de vida definida | dividir em fatias se forem independentes; ou escolher canal com limite maior se o custo for aceitável |
| só alguns conteúdos passam do limiar | decisão por mensagem com marcador no envelope | sempre referência, para uniformidade, se o custo do salto extra for aceitável |
| consumidor deve funcionar com a origem fora do ar, ou a origem não suporta consultas | mensagem com estado completo (+ versão) | notificação magra com consulta à origem |
| estado muda rápido e o valor atual importa mais que o histórico | notificação magra | estado completo, se cada versão for um fato a registrar |
| fluxo precisa ser reconstruído a partir de logs/mensagens | correlação + causalidade + contexto de rastreio em toda mensagem | correlação sozinha só se o fluxo é linear e sem ramificação |
| valor da mensagem decai com o tempo | definir expiração com destino explícito | sem expiração; retenção do canal como único limite |
| a mensagem registra um fato que não pode ser perdido | não expirar; tratar atraso por alerta | expiração permitida se há trilha alternativa do fato |
| custo por mensagem domina e latência extra é tolerável | lote com limites de itens, bytes e espera | mensagens individuais |
| conteúdo textual repetitivo e grande, abaixo do limite após compressão | comprimir e declarar no envelope | referência externa se mesmo comprimido não cabe |
| dado sensível precisa atravessar o canal | referência para armazenamento protegido, ou cifrar o campo | nunca em claro em cabeçalho ou chave de roteamento |

> Nota (posição minoritária): a definição de "correlação" varia. Uma escola usa o identificador do comando raiz como correlação; outra reinicia a correlação por saga ou conversa. Há ainda quem use um só identificador para os dois papéis. A posição adotada aqui (correlação herdada do início do fluxo + causalidade ao pai direto) é a mais comum em frameworks de mensageria; mantenha-a consistente em todo o sistema e documente o que "fluxo" significa quando houver sagas encadeadas.

> Nota (posição minoritária): parte das fontes trata a notificação magra como o estilo padrão e a transferência de estado por evento como exceção a justificar (a consulta de volta é mais simples). Outras apontam a notificação magra como origem de fluxos ocultos e de carga sobre a origem. Adote a regra da tabela por necessidade de autonomia do consumidor, não por preferência de estilo.

## Checklist

**Ao planejar**

- [ ] Envelope definido por escrito: campos obrigatórios, quem preenche, formato de cada um, vocabulário de correlação/causalidade.
- [ ] Identificador único por origem, preservado em reenvios; escopo de unicidade documentado.
- [ ] Correlação criada na borda; regra de herança e de causalidade implementada na camada de mensageria, não nos tratadores.
- [ ] Contexto de rastreio propagado pela mesma camada.
- [ ] Para cada requisição com resposta: endereço de retorno, tempo-limite do requisitante, expiração da requisição, idempotência do replicador, destino de respostas tardias.
- [ ] Para cada tipo de mensagem: tamanho típico e máximo medido; limite do canal com margem; decisão embutir × referência × fatiar.
- [ ] Para referência externa: dono do ciclo de vida, retenção maior que a do canal, a da fila morta e a janela de reprocessamento, autorização independente, integridade (hash) se necessário.
- [ ] Para cada tipo: expiração sim/não, valor, destino das expiradas, alerta de taxa.
- [ ] Classificação de dado sensível por campo; o que fica fora de cabeçalhos, logs e canais de mensagens mortas.
- [ ] Estilo de transporte por evento: magro ou estado completo, com justificativa de autonomia/carga.

**Ao revisar**

- [ ] Toda mensagem emitida dentro de um tratador herda correlação e define causalidade (teste: gerar fluxo de 3 saltos e reconstruir a árvore).
- [ ] Reenvio mantém o identificador original.
- [ ] Logs de cada tratamento trazem identificador da mensagem e correlação.
- [ ] Nenhum dado pessoal em cabeçalho, identificador, chave de roteamento ou contexto de rastreio.
- [ ] Referência externa só é publicada após gravação confirmada; nenhuma credencial na mensagem.
- [ ] Existe rotina que remove conteúdo externo órfão e respeita a retenção do canal, a da fila morta e a janela de reprocessamento.
- [ ] Expiração tem destino monitorado; consumidor descarta mensagem vencida antes de processar.
- [ ] Requisitante não bloqueia sem tempo-limite; replicador idempotente.
- [ ] Lote tem limites e tratamento de falha parcial por item.
- [ ] Tamanho codificado real (com cabeçalhos) medido contra o limite do canal.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Reenvio gera mensagem com identificador novo; duplicatas passam pela deduplicação | Identificador atribuído uma vez na criação; reenvio reusa |
| Cada serviço cria seu próprio identificador de correlação; logs de um fluxo não se juntam | Criar na borda e herdar; gerar novo só ao iniciar fluxo de fato novo |
| Correlação sem causalidade: ao investigar, só se obtém lista de mensagens sem ordem de causa | Adicionar causalidade = id da mensagem em tratamento |
| Propagação manual de contexto em cada tratador; faltam campos em caminhos de erro e de retentativa | Propagar na camada de envio/recebimento; teste de contrato sobre o envelope |
| Requisitante bloqueia em espera sem limite pela resposta | Tempo-limite, expiração da requisição e ação definida ao estourar |
| Resposta chega após o requisitante desistir e é processada | Descartar resposta sem pendente; ou reconciliar explicitamente |
| Replicador com endereço de resposta fixo no código | Ler o endereço de retorno de cada requisição |
| Requisição e resposta usada para tudo, equivalente a chamada síncrona sobre fila | Reservar para resposta realmente necessária; trocar o resto por eventos |
| Mensagem de 5 MB trafega em canal desenhado para KB; vazão cai para todos | Referência a conteúdo externo ou fatiamento |
| Referência publicada antes de o conteúdo estar legível; consumidores falham ao resolver | Gravar, confirmar, só então publicar |
| Conteúdo externo acumula sem dono; ou é apagado enquanto referências válidas existem | Dono do ciclo de vida; retenção do conteúdo > maior entre retenção do canal, da fila morta e janela de reprocessamento |
| Credencial de acesso ao conteúdo dentro da referência | Autorização independente por identidade, ou acesso temporário emitido sob demanda |
| Mensagem sem expiração acumula e é processada horas depois, com efeito indevido | Expiração por tipo + descarte pelo consumidor |
| Expiradas somem sem registro; ninguém nota a perda | Destino monitorado e métrica de taxa de expiração |
| Expiração em instante absoluto e relógios dessincronizados descartam mensagens válidas | Duração relativa, ou tolerância de dessincronia |
| Notificação magra gera tempestade de consultas à origem | Estado completo, ou cache na consulta, ou consulta em lote |
| Estado completo sem versão; cópia local volta no tempo com mensagem reordenada | Versão ou instante monotônico; descartar mais antigo |
| Lote com um item inválido faz o lote inteiro falhar e repetir | Falha parcial por item; reenfileirar só o que falhou |
| Compressão em mensagens minúsculas ou já comprimidas | Limiar de tamanho; só conteúdo compressível |
| Dado pessoal em cabeçalho, chave de roteamento ou identificador de rastreio | Mover para o corpo cifrado ou armazenamento protegido; identificadores aleatórios |
| Identificador de correlação do cliente aceito sem validar | Validar formato e tamanho; gerar interno e guardar o externo à parte |

## Exemplo agnóstico

Envelope neutro (representação lógica; a codificação concreta é decisão de [apis-e-contratos](../apis-e-contratos/)):

```
Mensagem {
  cabecalho {
    id:            "m-0007"           // único dentro de `origem`, preservado em reenvios
    origem:        "servico-pedidos"
    tipo:          "pedido.pago"
    criadaEm:      2026-12-01T10:00:00Z
    correlacao:    "m-0001"           // herdada da mensagem que iniciou o fluxo
    causalidade:   "m-0004"           // pai direto
    contextoTraco: "<contexto de rastreio padronizado>"
    enderecoRetorno: null             // só em requisições
    expiraEm:      PT15M              // duração relativa ao envio
    conteudo: { modo: "embutido" | "referencia", formato: "...", compressao: "nenhuma" | "<algoritmo>" }
  }
  corpo: <embutido: dados> | <referencia: { local, chave, hash, tamanho }>
}
```

Emissão derivada (propagação na camada de mensageria):

```
funcao emitir(nova, emTratamento):
    nova.cabecalho.id          = novoId()
    nova.cabecalho.correlacao  = emTratamento.cabecalho.correlacao ?? emTratamento.cabecalho.id
    nova.cabecalho.causalidade = emTratamento.cabecalho.id
    nova.cabecalho.contextoTraco = continuar(emTratamento.cabecalho.contextoTraco)
    publicar(nova)
```

Requisição e resposta com expiração:

```
// requisitante
funcao pedir(dados):
    id = novoId()
    pendentes[id] = { prazo: agora() + TEMPO_LIMITE, aoEstourar: acaoDefinida }
    publicar(canalDeRequisicoes, Mensagem{
        id: id, correlacao: id, enderecoRetorno: meuCanalDeRespostas,
        expiraEm: TEMPO_LIMITE, corpo: dados })

aoReceber(meuCanalDeRespostas, resp):
    p = pendentes.remover(resp.cabecalho.correlacao)
    se p == nulo: descartar(resp); registrar("resposta sem pendente"); retornar
    continuar(p, resp)

// replicador
aoReceber(canalDeRequisicoes, req):
    se expirada(req): descartar(req); contar("expiradas"); retornar
    transacao:
        se inserirMarcaUnica(req.cabecalho.id):          // violação = duplicata: nada a processar
            guardarResposta(req.cabecalho.id, processar(req.corpo))
    publicar(req.cabecalho.enderecoRetorno, Mensagem{
        id: req.cabecalho.id + ":resposta",              // estável: o reenvio é reconhecível
        correlacao: req.cabecalho.id, causalidade: req.cabecalho.id,
        corpo: respostaGuardada(req.cabecalho.id) })
    confirmar(req)
```

Referência a conteúdo externo (gravar, confirmar, publicar):

```
funcao enviarGrande(conteudo, tipo):
    se tamanho(conteudo) <= LIMIAR:
        publicar(Mensagem{ conteudo.modo = "embutido", corpo = conteudo })
        retornar
    chave = armazenamento.gravar(conteudo)             // retorna só após durável
    publicar(Mensagem{ conteudo.modo = "referencia",
                       corpo = { local, chave, hash(conteudo), tamanho(conteudo) } })

funcao receber(msg):
    se msg.conteudo.modo == "referencia":
        dados = armazenamento.ler(msg.corpo.chave)      // com a identidade do consumidor
        se hash(dados) != msg.corpo.hash: rejeitar(msg)
    processar(dados ou msg.corpo)

// limpeza: armazenamento.removerOnde(idade > max(retencaoDoCanal, retencaoDaFilaMorta, janelaDeReprocessamento) + folga)
```

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, capítulo Message Construction (Envelope Wrapper, Request-Reply, Return Address, Correlation Identifier, Message Expiration, Claim Check) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/MessageConstructionIntro.html — embasa: catálogo de padrões de construção de mensagem (texto integral do livro não aberto; lidos os trechos oficiais publicados pelos autores no site do livro)
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, Correlation Identifier — https://www.enterpriseintegrationpatterns.com/patterns/messaging/CorrelationIdentifier.html — embasa: cópia do identificador da requisição para a resposta, várias requisições pendentes
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, Return Address — https://www.enterpriseintegrationpatterns.com/patterns/messaging/ReturnAddress.html — embasa: endereço de resposta no cabeçalho, decisão do canal pelo requisitante
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, Request-Reply — https://www.enterpriseintegrationpatterns.com/patterns/messaging/RequestReply.html — embasa: dois canais, espera bloqueante × callback assíncrono
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, Message Expiration — https://www.enterpriseintegrationpatterns.com/patterns/messaging/MessageExpiration.html — embasa: comportamento ao expirar, canal de mensagens mortas, relógios
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, Claim Check — https://www.enterpriseintegrationpatterns.com/patterns/messaging/StoreInLibrary.html — embasa: gravar conteúdo e passar apenas a chave
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, Envelope Wrapper — https://www.enterpriseintegrationpatterns.com/patterns/messaging/EnvelopeWrapper.html — embasa: cabeçalho × corpo, embrulho para sistemas que não conhecem o envelope
- Adam Bellemare, *Building Event-Driven Microservices*, capítulo 2 (estrutura e conteúdo de eventos) — (não aberto: citado por conhecimento consolidado; página da editora devolveu acesso negado) — embasa apenas o contraste entre evento magro e com estado completo, confirmado pela fonte aberta de Martin Fowler listada abaixo

**Artigos/papers**

- Azure Architecture Center, Claim Check pattern — https://learn.microsoft.com/en-us/azure/architecture/patterns/claim-check — embasa: motivos (limite, pressão no intermediário, custo, sensibilidade), ordem gravar-antes-de-publicar, posse do ciclo de vida, integridade por hash, autorização independente, alternativas (compressão, fatiamento)
- Azure Architecture Center, Asynchronous Request-Reply pattern — https://learn.microsoft.com/en-us/azure/architecture/patterns/asynchronous-request-reply — embasa: resposta de aceite + status consultável, dica de intervalo, retenção do status, cancelamento, chave de idempotência
- Confluent Developer, Claim Check (event processing patterns) — https://developer.confluent.io/patterns/event-processing/claim-check/ — embasa: conteúdo externo não expira com o evento, compactação não remove o objeto, consistência na gravação

**Blogs**

- Martin Fowler, "What do you mean by Event-Driven?" — https://martinfowler.com/articles/201701-event-driven.html — embasa: notificação magra × transferência de estado por evento e seus trade-offs
- Rapid7, "The Value of Correlation IDs" — https://www.rapid7.com/blog/post/2016/12/23/the-value-of-correlation-ids/ — embasa: atribuir correlação cedo, reaproveitar a recebida, registrar em todo log

**Sites/guias de referência**

- Documentação do Axon Framework, Message Correlation — https://docs.axoniq.io/axon-framework-reference/5.0/messaging-concepts/message-correlation/ — embasa: regra de propagação de correlação e causalidade, reconstrução da cadeia, mudança de terminologia entre versões
- W3C, Trace Context — https://www.w3.org/TR/trace-context/ — embasa: contexto de rastreio padronizado, regras de propagação, não usar dado sensível nem derivado de usuário, reiniciar traço em fronteira de confiança
- CloudEvents, especificação — https://github.com/cloudevents/spec/blob/main/cloudevents/spec.md — embasa: atributos de contexto (id, origem, tipo, instante, tipo de conteúdo), unicidade de origem + id, 64 KiB como tamanho a aceitar, preferir link a embutir dado grande
