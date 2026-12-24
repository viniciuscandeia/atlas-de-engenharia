---
assunto: sistemas-distribuidos-e-consistencia
topico: garantias-de-sessao
resumo: Garantias de consistência vistas por um cliente (ler as próprias escritas, leituras e escritas monotônicas, escritas seguem leituras, prefixo consistente) e como implementá-las com tokens de versão propagados pelo cliente.
quando_ler: ao projetar leituras em dados replicados com atraso, quando usuários reclamam de dados que "somem" ou "voltam no tempo", ou ao definir o contrato de consistência de uma API.
relacionados: [sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes, sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes]
---
# Garantias de sessão e consistência centrada no cliente

## Conceitos

**Consistência centrada no cliente** descreve o que um único cliente (uma sessão) observa ao longo do tempo, sem exigir que todos os clientes concordem sobre uma ordem global. O sistema subjacente pode ser eventualmente consistente, com réplicas atrasadas e que aceitam leitura de qualquer uma. A garantia é aplicada por sessão: cada cliente enxerga uma visão coerente com o que ele mesmo leu e escreveu, ainda que contate réplicas diferentes.

**Sessão** é a sequência de leituras e escritas de um cliente lógico sob um escopo que o projeto define (uma aba, um dispositivo, um usuário, um fluxo de trabalho). Garantias não valem fora do escopo escolhido.

As quatro garantias clássicas:

| Garantia | Promessa | Anomalia eliminada |
|---|---|---|
| Ler as próprias escritas (RYW) | Uma leitura reflete todas as escritas anteriores da mesma sessão. | Usuário salva, recarrega e não vê a alteração; senha trocada rejeitada por réplica atrasada. |
| Leituras monotônicas (MR) | Leituras sucessivas nunca retornam estado mais antigo que o já observado. | Item aparece na lista e some na recarga; contador que diminui; comentário que pisca. |
| Escritas monotônicas (MW) | As escritas de uma sessão são aplicadas em todas as réplicas na ordem em que foram emitidas. | Versão antiga sobrescreve a nova; atualização de dependência chega depois do que depende dela. |
| Escritas seguem leituras (WFR) | Uma escrita é ordenada depois das escritas cujos efeitos a sessão leu, e só se propaga após elas. | Resposta ou correção visível antes da pergunta ou do item corrigido. |

Existe ainda **prefixo consistente**: toda leitura retorna um estado correspondente a algum prefixo da sequência de escritas, nunca um estado com uma escrita posterior presente e uma anterior ausente. É a garantia contra "ver a resposta antes da pergunta". Difere das quatro acima: MR e RYW falam do passado do cliente; prefixo consistente fala da integridade da ordem das escritas em si, e vale mesmo para um cliente que nunca escreveu. Quando as escritas são particionadas, escritas independentes em partições diferentes replicam em velocidades distintas e o prefixo só é garantido dentro de cada partição (ou de um grupo que replica junto).

Relações úteis:

- As quatro garantias da sessão juntas formam o que a literatura chama de consistência causal (MR + MW + WFR + RYW). Cada uma isolada é mais fraca e mais barata. Ver [relógios lógicos e causalidade](./03-relogios-logicos-e-causalidade.md).
- Nenhuma delas dá atomicidade, serialização, isolamento entre sessões concorrentes nem atualidade global: duas sessões diferentes podem ver estados diferentes para sempre enquanto houver atraso. Ver [modelos de consistência](./06-modelos-de-consistencia.md).
- WFR e MW alteram ordenação e propagação de escritas, portanto afetam todos os clientes, não só a sessão que as pediu. RYW e MR afetam apenas a escolha de onde ler.
- Disponibilidade: RYW, MR, MW e WFR são alcançáveis com **disponibilidade aderente** (*sticky*): continuam disponíveis em partição desde que o cliente permaneça na mesma réplica. Com disponibilidade total (cliente pode trocar de réplica a qualquer momento sem esperar) só MR, MW e WFR são obteníveis em geral; RYW exige que a réplica alcançada contenha as escritas da sessão. Em partição, trocar de réplica pode obrigar a esperar ou a falhar.

**Mecanismo-base.** Cada escrita aceita ganha um identificador único e ordenável por réplica (por exemplo, par réplica+contador, ou posição em um log). O cliente (ou um gerente de sessão) mantém dois resumos compactos:

- **conjunto/vetor de escritas** (`write_token`): escritas da própria sessão;
- **conjunto/vetor de leituras** (`read_token`): escritas relevantes para o que a sessão já leu.

Antes de cada operação, o gerente de sessão verifica se a réplica escolhida **domina** o token pertinente (contém todas as escritas nele). RYW e MW verificam o token de escritas. MR e WFR verificam o token de leituras. Depois da operação, o token é atualizado. Resumos podem ser conservadores (a posição atual inteira da réplica, em vez das escritas exatamente relevantes): custa precisão, mas simplifica.

## Regras

1. **DEVE** definir explicitamente o escopo de sessão (usuário, dispositivo, fluxo) e quais garantias valem nele. Porque: garantias sem escopo não são verificáveis nem testáveis.
2. **DEVE** implementar RYW servindo a leitura por um nó que já contém a escrita mais recente da sessão: réplica verificada por token de versão ou posição, ou, como opção simples, o primário por uma janela curta depois da escrita. **EVITAR** mandar todas as leituras ao primário. Porque: leitura sempre no primário anula a escala de leitura e cria ponto de contenção; e a janela só vale enquanto for maior que o atraso real de replicação, que precisa ser medido.
3. **DEVE** devolver ao cliente, em toda resposta de escrita, o token da escrita aceita (versão, posição de log ou vetor) e aceitar esse token em leituras subsequentes. Porque: sem o token o servidor não tem como saber qual atraso é inaceitável para aquele cliente.
4. **DEVE** retornar também, em toda resposta de leitura, o token do estado observado, e o cliente DEVE enviar o maior token visto em leituras seguintes (MR). Porque: sem isso um balanceador pode servir uma réplica mais atrasada que a anterior.
5. **DEVE** ter política definida para quando nenhuma réplica alcançável satisfaz o token: esperar até um limite, redirecionar a leitura a uma réplica mais atualizada (ou ao primário) ou falhar com erro explícito. Porque: omitir a política causa ou leitura silenciosamente violadora ou espera ilimitada.
6. **DEVE** tratar o token como opaco para o cliente e versionado no formato. Porque: o formato interno (vetor, posição, relógio híbrido) muda com topologia e migrações.
7. **DEVE** garantir, para WFR e MW, que a replicação transfira escritas dependentes em ordem (uma escrita nunca chega a uma réplica antes das que a precedem causalmente). Porque: as garantias do cliente se sustentam na ordem de propagação entre servidores; checagem no cliente sozinha não basta.
8. **DEVE** propagar o token em chamadas entre serviços (cabeçalho ou campo de contexto) sempre que um serviço leia dados que outro escreveu dentro do mesmo fluxo do usuário. Porque: uma cadeia de serviços quebra RYW se qualquer elo descarta o token.
9. **DEVERIA** preferir **espera por atualização** (a réplica aguarda até alcançar o token, com tempo limite curto) a redirecionar ao primário como primeira opção, mantendo o primário como recurso final. Porque: espera de milissegundos custa menos que concentrar leituras no primário.
10. **DEVERIA** usar afinidade de sessão (roteamento pela mesma réplica via identificador do usuário ou da sessão) como otimização, nunca como único mecanismo. Porque: a réplica cai, a topologia muda e a afinidade se perde; o token é o que mantém a garantia.
11. **DEVERIA** atualizar o token no cliente com o máximo (join) entre o valor armazenado e o recebido, nunca por sobrescrita. Porque: respostas fora de ordem podem regredir o token e reabrir a anomalia.
12. **DEVERIA** limitar o tamanho do token (um escalar por partição ou por região, ou uma posição de log) e descartar entradas de réplicas aposentadas. Porque: vetores crescem com o número de escritores e viram custo por requisição.
13. **DEVERIA** persistir o token da sessão fora da memória do dispositivo (conta do usuário, armazenamento do lado servidor ou cookie/armazenamento durável) quando a garantia deve sobreviver a reinício e a troca de dispositivo. Porque: token em memória some quando o processo reinicia.
14. **DEVERIA** documentar no contrato do serviço que garantia cada operação oferece e o que acontece em violação ou degradação. Porque: consumidores precisam saber se podem depender de RYW ou se devem tolerar leituras antigas.
15. **EVITAR** usar tempo de relógio de parede do cliente como token. Porque: desvio de relógio entre cliente e servidores gera tanto falsas violações quanto esperas inúteis; prefira contadores/posições atribuídos pelo servidor ou relógios lógicos.
16. **EVITAR** prometer garantias entre sessões diferentes (usuário A vê o que o usuário B acabou de escrever) usando mecanismos de sessão. Porque: isso é atualidade global, exige consistência mais forte, não tokens de sessão.
17. **EVITAR** cache compartilhado entre sessões sem considerar os tokens. Porque: uma leitura servida de cache pode violar RYW ou MR de sessões cujo token é mais novo que a entrada em cache. A gerência de cache no cliente está fora do escopo deste tópico ([arquitetura de clientes](../arquitetura-de-clientes/)).
18. **EVITAR** afirmar RYW após falha de réplica sem reavaliar. Porque: se a réplica nova estiver mais atrasada que a anterior, a garantia só se mantém se o token for verificado nela.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Usuário precisa ver a própria alteração logo após salvar | RYW: token de escrita devolvido e verificado na leitura; leia de réplica que o domina | Se tolerar atraso breve, mostre estado otimista local e reconcilie |
| Poucas leituras são sensíveis a RYW (perfil, configurações do próprio usuário) | Aplique RYW só a essas consultas; demais leem de qualquer réplica | Se todas dependem do próprio estado, token em toda leitura |
| Leituras do mesmo usuário passam por balanceador sem afinidade | Propague o maior token lido (MR) e exija réplica que o domina | Com afinidade estável e tolerância a falha rara, afinidade basta como otimização |
| Réplica alcançada está atrás do token | Espere com limite curto (dezenas de ms) | Excedido o limite: leia de réplica mais atual ou do primário; se não houver, falhe ou sirva com aviso explícito |
| Sistema particionado e leituras relacionam itens de partições distintas | Escreva itens relacionados na mesma partição, ou use token por partição com leitura coordenada | Se isso não for possível, aceite que prefixo consistente vale por partição e documente |
| Mesmo usuário em vários dispositivos | Mantenha token por usuário em armazenamento do lado servidor, ou associe o token ao identificador da conta | Se o token só existe no dispositivo, a garantia vale por dispositivo e deve ser dita no contrato |
| Fluxo atravessa vários serviços | Propague o token em cabeçalho de contexto, com regra de join em cada serviço | Se o serviço intermediário não puder propagar, ele deve ler do primário ou aguardar atualização |
| Cliente troca de região ou de réplica | Verifique o token na nova réplica: espere, redirecione ou falhe | Se a replicação entre regiões não oferece token comparável, use leitura no primário da região de origem. Ver [dados entre regiões](./21-consistencia-de-dados-entre-regioes.md) |
| Invariante exige que A veja B imediatamente, ou unicidade, ou saldo | Use consistência mais forte (linearizável ou transação coordenada) | Garantias de sessão não bastam: ver [escolha de garantias](./23-escolha-de-garantias-e-antipadroes.md) |
| Sessão que só lê relatório agregado, tolerando minutos de atraso | Consistência eventual com limite de obsolescência | Não pague pelo token |

> Nota (posição minoritária): parte da literatura trata a garantia "prefixo consistente" e a "obsolescência limitada" como categorias à parte das quatro garantias de sessão, enquanto algumas modelagens formais (consistência causal com visibilidade e ordem de sessão) tratam RYW, MR, MW e WFR como casos de um único modelo. Este tópico adota a organização dominante: as quatro garantias de sessão mais prefixo consistente, e a obsolescência limitada como complemento no [tópico de consistência eventual](./07-consistencia-eventual-na-pratica.md). Detalhes de qual modelo as inclui ficam em [modelos de consistência](./06-modelos-de-consistencia.md).

> Nota (posição minoritária): alguns autores veem afinidade de sessão como solução suficiente para MR ("sempre a mesma réplica"). A posição dominante, adotada aqui, é que ela é boa otimização mas não garantia, pois falha de réplica e rebalanceamento quebram a premissa.

## Checklist

**Ao planejar**

- [ ] Escopo de sessão definido (usuário, dispositivo, fluxo) e anotado no contrato.
- [ ] Lista das leituras que precisam de RYW, MR ou prefixo consistente; as demais declaradas sem garantia.
- [ ] Formato do token escolhido (escalar, posição de log, vetor) e regra de join definida.
- [ ] Token devolvido em respostas de escrita e de leitura; formato opaco e versionado.
- [ ] Política para réplica atrasada definida: espera com limite, redirecionamento, erro.
- [ ] Propagação do token entre serviços (cabeçalho de contexto) especificada.
- [ ] Decisão sobre persistência do token (memória, dispositivo, servidor) e sobre multi-dispositivo.
- [ ] Comportamento em troca de réplica, falha e troca de região descrito.
- [ ] Replicação entre servidores preserva ordem causal se WFR ou MW forem prometidos.
- [ ] Invariantes que exigem consistência mais forte identificadas e tratadas à parte.

**Ao revisar**

- [ ] Nenhum caminho de leitura ignora o token quando a operação promete RYW/MR.
- [ ] Nenhum serviço intermediário descarta ou sobrescreve o token.
- [ ] O token do cliente só avança (join), nunca retrocede.
- [ ] Espera por atualização tem limite e há métrica de quantas esperas e redirecionamentos ocorrem.
- [ ] Leituras no primário por RYW são exceção medida, não padrão.
- [ ] Há teste que escreve e lê imediatamente por réplica atrasada, e outro que alterna réplicas entre leituras.
- [ ] Cache não serve entrada mais velha que o token da sessão.
- [ ] Contrato diz o que é prometido por operação e o que acontece em degradação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Todas as leituras vão ao primário "para garantir" RYW | Token de escrita + réplica que domina o token; primário só como último recurso. |
| Usuário salva e a tela mostra o valor antigo após recarregar | Devolver token na escrita e exigir réplica que o contenha na leitura seguinte. |
| Item aparece e some entre duas recargas | MR: manter o maior token lido e rejeitar réplica mais atrasada. |
| Resposta de comentário visível antes do comentário original | Prefixo consistente / WFR: escrever itens relacionados na mesma partição ou propagar dependência. |
| Garantia funciona no navegador e falha no aplicativo móvel do mesmo usuário | Token por usuário em armazenamento comum; ou declarar garantia por dispositivo. |
| Token calculado com relógio do cliente | Usar contador ou posição atribuídos pelo servidor ou relógio lógico. |
| Balanceador troca de réplica entre requisições e nada propaga estado | Propagar token; afinidade só como otimização. |
| Token sobrescrito pelo valor da última resposta | Aplicar join (máximo) no cliente e nos serviços. |
| Espera por atualização sem limite trava a requisição | Definir tempo limite e plano de contingência. |
| Serviço A escreve, serviço B lê na mesma jornada sem token | Passar token em cabeçalho de contexto ou fazer B ler do primário. |
| Cache serve leitura anterior à própria escrita | Chavear cache por versão ou invalidar na escrita; checar token. |
| Contrato diz "consistente" sem especificar | Declarar garantia por operação, escopo e comportamento em degradação. |
| Usar garantias de sessão para unicidade, saldo ou lock | Mover a invariante para consistência mais forte ou coordenação. |
| Vetor de versão cresce sem limite | Agrupar por partição/região; podar réplicas aposentadas. |

## Exemplo agnóstico

Esquema neutro. Cada partição tem um primário que aceita escritas e atribui uma posição monotônica de log (`pos`). Réplicas aplicam o log em ordem e expõem `applied_pos`.

```
# Estado de sessão no cliente (um escalar por partição)
session = { write_pos: {}, read_pos: {} }    # mapa partição -> posição

# Escrita
function write(session, partition, key, value):
    resp = send_to_primary(partition, WRITE(key, value))   # resp.pos atribuído pelo primário
    session.write_pos[partition] = max(session.write_pos.get(partition, 0), resp.pos)
    return resp

# Leitura com RYW + MR (e propaga para WFR em escritas futuras)
function read(session, partition, key, wait_limit_ms, mode):
    need = max(session.write_pos.get(partition, 0),
               session.read_pos.get(partition, 0))
    replica = pick_replica(partition)               # afinidade é só uma dica
    resp = replica.READ(key, min_pos = need, wait_ms = wait_limit_ms)
    if resp.status == TOO_STALE:                    # a réplica não alcançou 'need' dentro do limite
        resp = pick_most_current_replica_or_primary(partition).READ(key, min_pos = need)
        if resp.status == UNAVAILABLE and mode == STRICT_SESSION:
            raise SessionGuaranteeUnavailable
    session.read_pos[partition] = max(session.read_pos.get(partition, 0), resp.applied_pos)
    return resp

# Lado da réplica
function replica.READ(key, min_pos, wait_ms):
    if applied_pos >= min_pos: return OK(value(key), applied_pos)
    wait until applied_pos >= min_pos or timeout(wait_ms)
    if applied_pos >= min_pos: return OK(value(key), applied_pos)
    return TOO_STALE

# Propagação entre serviços: o token da sessão segue no contexto da chamada
header "session-token" = encode(session)           # opaco e versionado
```

Observações: (1) `read_pos` garante MR porque a próxima leitura exige réplica com `applied_pos` pelo menos igual ao último observado. (2) `write_pos` garante RYW. (3) Para MW e WFR, o primário deve aplicar escritas da mesma sessão na ordem de chegada e a replicação deve preservar dependências; ao escrever após ler, o cliente envia `read_pos` junto, para o primário rejeitar ou atrasar a escrita até conter as dependências. (4) Prefixo consistente já decorre do log por partição; entre partições exige agrupar itens relacionados na mesma partição.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 5 (Replication), seção "Problems with Replication Lag" — https://dataintensive.net/ — embasa: ler as próprias escritas, leituras monotônicas, prefixo consistente, remédios por afinidade e por leitura no líder, problema multi-dispositivo. (não aberto: citado por conhecimento consolidado; a página aberta confirma só os dados do livro, e o conteúdo é confirmado pelo artigo de Terry et al. abaixo.)

**Artigos/papers**

- Douglas Terry et al., *Session Guarantees for Weakly Consistent Replicated Data* — https://www.cs.cornell.edu/courses/cs734/2000fa/cached%20papers/SessionGuaranteesPDIS_1.html — embasa: definição das quatro garantias, identificadores de escrita, conjuntos de leitura e escrita, vetores de versão, verificação de domínio na réplica, custos e trade-offs de disponibilidade.

**Blogs**

- Michael Whittaker, notas *Consistency in Distributed Systems*, página "Replicated Data Consistency Explained Through Baseball" (resumo do artigo de Doug Terry) — https://mwhittaker.github.io/consistency_in_distributed_systems/1_baseball.html — embasa: seis garantias de leitura (forte, eventual, prefixo consistente, obsolescência limitada, leituras monotônicas, ler as próprias escritas) e que papéis de cliente diferentes precisam de garantias diferentes.
- Peter Bailis, *Linearizability versus Serializability* — http://www.bailis.org/blog/linearizability-versus-serializability/ — embasa: linearizabilidade exige coordenação e não é alcançável com disponibilidade total (limite de quando garantias de sessão deixam de bastar).

**Sites/guias de referência**

- Jepsen, *Consistency Models* — https://jepsen.io/consistency — embasa: modelo como conjunto de históricos permitidos.
- Jepsen, *Read Your Writes* — https://jepsen.io/consistency/models/read-your-writes — embasa: definição formal por ordem de sessão e visibilidade; disponibilidade aderente (sticky).
- Jepsen, *Causal Consistency* — https://jepsen.io/consistency/models/causal — embasa: disponibilidade aderente da consistência causal e as quatro garantias; disponibilidade total exclui RYW e causal.
