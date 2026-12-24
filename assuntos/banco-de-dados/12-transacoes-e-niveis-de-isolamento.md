---
assunto: banco-de-dados
topico: transacoes-e-niveis-de-isolamento
resumo: Garantias transacionais de um único banco, o que cada nível de isolamento realmente protege, anomalias de concorrência, prevenção de lost update e write skew, nova tentativa após falha de serialização e delimitação correta de transações.
quando_ler: ao escrever lógica de leitura-modificação-escrita, ao escolher ou alterar o nível de isolamento, ao delimitar transações na aplicação ou ao investigar inconsistências que só aparecem sob concorrência
relacionados: [banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/08-armazenamento-interno-e-motores, banco-de-dados/11-acesso-a-dados-pela-aplicacao, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/17-replicacao-e-replicas-de-leitura, sistemas-distribuidos-e-consistencia, concorrencia-e-estado]
---
# Transações e níveis de isolamento

## Conceitos

**Transação** é uma sequência de operações que o banco trata como uma unidade lógica: ou todas têm efeito (commit), ou nenhuma tem (rollback/abort). Existe para que a aplicação não precise raciocinar sobre falhas parciais, quedas no meio de uma escrita e execuções simultâneas intercaladas.

**ACID** descreve quatro propriedades, de peso muito desigual:

- **Atomicidade**: tudo ou nada. É sobre abortar e descartar escritas parciais, não sobre concorrência.
- **Consistência**: a aplicação define invariantes (saldo não negativo, soma de itens igual ao total) e o banco só ajuda a mantê-las. É propriedade da aplicação; atomicidade, isolamento e constraints são os meios. Invariantes que o banco consegue declarar (unicidade, chave estrangeira, CHECK) devem ser declaradas; ver [chaves e integridade referencial](./04-chaves-e-integridade-referencial.md).
- **Isolamento**: transações concorrentes não enxergam estados intermediários umas das outras. O ideal teórico é a **serializabilidade**: o resultado equivale a alguma execução uma por vez. Na prática bancos oferecem níveis mais fracos por desempenho, e "mais fraco" significa que anomalias específicas são permitidas.
- **Durabilidade**: após o commit confirmado, o dado sobrevive a queda do processo (log de escrita antecipada em armazenamento durável). Não protege contra perda total do disco nem substitui [replicação](./17-replicacao-e-replicas-de-leitura.md) e backup; detalhes de log em [armazenamento interno](./08-armazenamento-interno-e-motores.md).

**Modelo mental.** Cada transação lê e escreve itens. Duas transações concorrentes podem se relacionar de três formas: uma lê o que a outra escreveu (wr), uma sobrescreve o que a outra escreveu (ww) ou uma lê um valor que a outra depois sobrescreve (rw, "antidependência"). A execução é serializável quando essas relações não formam ciclo. Cada anomalia abaixo é um padrão de ciclo ou de leitura indevida; cada nível de isolamento é uma lista do que o banco se compromete a proibir.

### Anomalias (vocabulário usado no resto do tópico)

| Anomalia | O que acontece | Exemplo curto |
|---|---|---|
| **Dirty write** (P0/G0) | T2 sobrescreve valor não commitado de T1 | T1 e T2 atualizam duas colunas ligadas e o resultado final mistura os dois |
| **Dirty read** (P1/G1a/G1b) | T2 lê valor não commitado de T1, que depois aborta ou reescreve | Leitura de saldo que nunca existiu |
| **Non-repeatable read** (P2) | T1 lê o item duas vezes e vê valores diferentes porque T2 commitou no meio | Releitura do preço muda |
| **Phantom** (P3) | T1 repete uma consulta por predicado e o conjunto de linhas muda porque T2 inseriu ou removeu | "Contar pedidos abertos" muda entre duas leituras |
| **Read skew** (A5A/G-single) | T1 lê x, T2 atualiza x e y e commita, T1 lê y: vê estado que nunca existiu como um todo | Soma de duas contas que não bate durante uma transferência |
| **Lost update** (P4) | T1 lê x, T2 lê x, ambos escrevem x calculado do valor lido; a escrita de um se perde | Dois incrementos concorrentes resultam em +1 |
| **Write skew** (A5B/G2-item/G2) | T1 e T2 leem conjunto sobreposto, cada uma escreve itens diferentes, e juntas violam a invariante | Duas pessoas de plantão saem ao mesmo tempo; sobra zero |
| **Observed transaction vanishes** (OTV) | T1 vê parte do efeito de T2 e depois deixa de vê-lo | Estado "volta no tempo" durante uma consulta |
| **Anomalia de serialização** | Resultado commitado não equivale a nenhuma ordem serial | Qualquer ciclo de dependências, incluindo ciclos de 3 transações |

Write skew é a generalização do lost update: nos dois casos a decisão de escrever vem de uma leitura que deixou de ser verdadeira, mas em write skew os itens escritos são **diferentes**, então nenhuma detecção de "mesma linha alterada" dispara.

### Níveis do padrão SQL e o problema da definição

O padrão define quatro níveis em termos de três fenômenos (dirty read, non-repeatable read, phantom):

| Nível | Dirty read | Non-repeatable read | Phantom |
|---|---|---|---|
| read uncommitted | possível | possível | possível |
| read committed | não | possível | possível |
| repeatable read | não | não | possível |
| serializable | não | não | não |

Limitações que a aplicação precisa conhecer:

- A tabela é **piso mínimo**, não implementação. Um banco pode oferecer mais do que o nível declara (por exemplo, repeatable read que também impede phantom).
- A definição por três fenômenos é incompleta: ignora dirty write, lost update, read skew e write skew. Um nível "serializable" que apenas impeça os três fenômenos ainda pode produzir resultados não serializáveis.
- O nome **repeatable read** é usado com significados diferentes: em um banco é snapshot isolation (que permite write skew); em outro, bloqueio que impede lost update mas pode ter comportamento diferente em leituras só de leitura; em outro, é leitura por instantâneo **sem** detecção de conflito de escrita: a segunda escrita espera o lock e sobrescreve, então lost update e write skew passam, e só leituras com bloqueio (`FOR UPDATE`/`FOR SHARE`) protegem; em outro ainda, equivale a serializable. Nunca presuma garantia pelo nome.
- Alguns bancos tratam o nível "serializable" como snapshot isolation, que **não** é serializável.

### Implementações

**Snapshot isolation (SI) e MVCC.** O banco mantém várias versões de cada linha. Cada transação lê de um instantâneo consistente tomado em um ponto fixo e suas escritas ficam privadas até o commit. Leitores nunca bloqueiam escritores e vice-versa. Se uma transação tenta escrever item que outra transação concorrente já commitou desde o seu instantâneo, a regra **first-committer-wins** (ou first-updater-wins, com bloqueio de escrita) aborta ou faz esperar. Com isso SI impede dirty read, non-repeatable read, read skew e lost update, e impede phantoms em leituras simples, mas **permite write skew** e a anomalia de transação só de leitura. SI e o repeatable read de bloqueio da literatura são **incomparáveis**: cada um proíbe anomalias que o outro permite.

**Read committed em MVCC.** Cada comando enxerga um instantâneo novo, tirado no início do comando. Em UPDATE/DELETE/leitura com bloqueio, se a linha-alvo foi alterada por transação concorrente já commitada, o comando espera e reavalia a condição sobre a versão nova; isso evita lost update em operações de linha única, mas produz resultados inconsistentes em comandos com condições complexas, porque o comando vê versões novas das linhas que atualiza e versões antigas das demais.

**Bloqueio em duas fases (2PL).** A forma clássica de obter serializabilidade: bloqueios compartilhados para leitura e exclusivos para escrita, todos mantidos até o fim da transação; leituras por predicado exigem bloqueios de predicado ou de intervalo (gap/next-key) para impedir phantoms. Leitores e escritores se bloqueiam, a vazão cai e deadlocks passam a ser rotina (ver [locks e contenção](./13-locks-e-contencao-no-banco.md)).

**Serializable snapshot isolation (SSI).** Mantém SI e adiciona monitoramento: registra o que cada transação leu (marcas de leitura, não bloqueantes) e detecta antidependências rw. Toda anomalia de SI contém uma "estrutura perigosa" de duas arestas rw consecutivas; o banco aborta uma transação do trio quando detecta essa estrutura. Detecção é conservadora: há **falsos positivos** (aborta execuções que seriam serializáveis). Não bloqueia leitores, não gera deadlock por essas marcas, e a primeira transação a commitar normalmente vence. Leituras só de leitura declaradas podem usar **snapshot seguro** e nunca abortar.

**Escolha de implementação por categoria:**

- Otimista (SI/SSI): conflito vira aborto; exige nova tentativa; melhor com muito mais leitura que escrita e baixa contenção.
- Pessimista (2PL): conflito vira espera; sem abortos de serialização, mas com deadlocks; melhor com alta contenção sobre poucos itens.

### Falha de serialização

Em SI e SSI o banco pode abortar uma transação válida porque ela conflita com outra. O padrão SQL reserva o estado de erro `40001` (falha de serialização) para isso. É um resultado esperado, não bug: a transação deve ser **reexecutada inteira**, e o novo ciclo enxergará o efeito da transação que venceu. Resultados lidos em transação que depois abortou por serialização devem ser descartados.

## Regras

1. **DEVE** conhecer, por escrito, o nível de isolamento padrão do banco usado e o que ele permite, e testar com cenários reais de concorrência em vez de confiar no nome do nível. Porque: nomes iguais escondem garantias diferentes entre bancos.
2. **DEVE** tratar toda leitura-modificação-escrita (ler valor, calcular na aplicação, escrever) como candidata a lost update e escolher explicitamente a defesa: atualização atômica no próprio comando, bloqueio de leitura para escrita, controle otimista por versão ou nível que detecte o conflito. Porque: em read committed o padrão perde atualizações silenciosamente.
3. **DEVE** preferir `UPDATE t SET x = x + 1 WHERE ...` (cálculo dentro do banco) a ler, somar na aplicação e escrever. Porque: o comando é atômico e dispensa isolamento forte para esse caso.
4. **DEVE** proteger invariantes que dependem de várias linhas (somas, "pelo menos um", contagens, reservas por faixa) com uma de: nível serializable, **atualização** de uma linha-guarda comum como primeiro comando da transação, constraint declarativa ou restrição de unicidade que torne o conflito físico. Porque: snapshot isolation e read committed deixam write skew passar, e sob instantâneo fixo só travar a linha-guarda não basta: quem esperou o lock continua lendo o instantâneo antigo (ver regra 16).
5. **DEVE** implementar nova tentativa para falhas de serialização e conflito de escrita (reexecutar a transação **inteira**, com limite de tentativas, atraso com backoff e jitter). Porque: nesses níveis o aborto é parte do contrato.
6. **DEVE** garantir que o corpo da transação seja seguro para reexecução: sem efeitos externos irreversíveis (e-mail, chamada HTTP, publicação de mensagem) dentro dela, ou com idempotência. Porque: a nova tentativa repete tudo o que está dentro.
7. **DEVE** manter transações curtas e restritas ao que a integridade exige; nenhuma chamada de rede, espera de usuário ou processamento pesado entre BEGIN e COMMIT. Porque: transação longa segura versões antigas e bloqueios, aumenta conflitos e abortos, e esgota conexões.
8. **DEVE** definir a fronteira da transação na camada que representa um caso de uso (uma operação de negócio = uma transação), não por consulta nem por requisição inteira. Ver [acesso a dados pela aplicação](./11-acesso-a-dados-pela-aplicacao.md). Porque: fronteira pequena demais quebra atomicidade; grande demais cria contenção.
9. **DEVE** configurar timeout para transações ociosas ("idle in transaction") e para espera por bloqueio. Porque: conexão esquecida com transação aberta bloqueia limpeza de versões e outras escritas.
10. **DEVERIA** declarar transações somente leitura como tais. Porque: bancos podem dispensar rastreamento de conflitos e, em SSI, usar snapshot seguro que nunca aborta.
11. **DEVERIA** usar o menor nível que satisfaça a invariante do caso de uso, e subir para serializable em vez de espalhar bloqueios manuais quando as invariantes são complexas. Porque: serializable com nova tentativa é mais fácil de provar correto do que um conjunto de bloqueios ad hoc.
12. **DEVERIA** usar savepoints para tentar uma operação parcial dentro de uma transação (por exemplo, inserção que pode violar unicidade) e reverter só até o savepoint. Porque: em muitos bancos qualquer erro invalida a transação inteira; o savepoint isola o erro.
13. **DEVERIA** verificar existência antes de inserir chaves potencialmente conflitantes em transações serializable e tratar violação de unicidade como possível resultado de concorrência. Porque: a violação de unicidade pode aparecer no lugar de uma falha de serialização.
14. **DEVERIA** ter testes de concorrência para cada invariante crítica (duas sessões intercaladas em ordem controlada, ou carga paralela com verificação final). Porque: anomalias são não determinísticas e não aparecem em teste sequencial.
15. **EVITAR** read uncommitted. Porque: permite dirty read e, em alguns bancos, é só um apelido de read committed; o ganho de desempenho é desprezível em motores com MVCC.
16. **EVITAR** misturar leituras com instantâneo e leituras com bloqueio na mesma transação sob SI/repeatable read. Porque: as primeiras veem o instantâneo antigo e as segundas o estado mais recente commitado, gerando raciocínio inconsistente.
17. **EVITAR** confiar em leituras de uma transação serializable que ainda não commitou (exceto em transação somente leitura com snapshot seguro). Porque: o resultado só é garantido se o commit tiver sucesso.
18. **EVITAR** verificar uma invariante com leitura e depois escrever sem proteção (padrão "checar e agir") em nível abaixo de serializable. Porque: é exatamente a forma de write skew e de race em inserção.
19. **EVITAR** reutilizar uma conexão em pool sem reiniciar nível de isolamento e estado de sessão. Porque: o nível alterado numa requisição vaza para a seguinte.
20. **EVITAR** deixar o ORM ou o driver abrir transações implícitas sem controle de escopo. Porque: transações implícitas longas e leituras que iniciam transação são fontes comuns de "idle in transaction".

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Operação é incremento, decremento ou ajuste simples de uma linha | Atualização atômica no comando (`x = x + d`) em read committed | Veja a linha seguinte |
| Leitura-modificação-escrita sobre linha única com lógica na aplicação | Leitura com bloqueio de escrita (`SELECT ... FOR UPDATE`) ou coluna de versão com `WHERE versao = :lida` e checagem de linhas afetadas | Subir para nível com detecção (SI com first-committer-wins), só se o teste de lost update (P4) confirmar que o banco aborta a segunda escrita nesse nível, e repetir em caso de aborto |
| Invariante envolve várias linhas lidas e escritas em itens diferentes (write skew) | Serializable com nova tentativa | Linha-guarda comum **atualizada** como primeiro comando da transação (só travá-la vale apenas em read committed), ou constraint declarativa/unicidade |
| Invariante é de unicidade ou de integridade referencial | Constraint declarativa | Bloqueio ou serializable, só se a regra não for declarável |
| Invariante é "inserção não pode coincidir com faixa" (reserva de horário, intervalo) | Constraint de exclusão/unicidade sobre o intervalo, se o banco suportar | Serializable, ou atualização da linha-guarda do recurso como primeiro comando da transação |
| Relatório ou exportação que precisa de visão consistente de várias tabelas | Transação somente leitura em instantâneo (repeatable read/SI) ou serializable somente leitura com snapshot seguro | Réplica com atraso conhecido, aceitando a defasagem |
| Consulta isolada que lê uma linha, sem decisão posterior | Read committed (autocommit) | n/a |
| Alta contenção sobre poucos itens ("hot row") e taxa de aborto alta | Reduzir a janela da transação, serializar acesso à linha quente (fila, bloqueio explícito curto) ou usar atualização atômica | Reavaliar a modelagem; ver [locks e contenção](./13-locks-e-contencao-no-banco.md) |
| Muitos aborts de serialização sob serializable | Verificar se há varredura sequencial gerando bloqueio de relação inteira; favorecer índices; reduzir tamanho de transação | Aumentar limites de memória das marcas de leitura; limitar conexões ativas |
| Operação toca mais de um banco ou serviço | Fora deste tópico: ver [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/) | n/a |
| Controle de concorrência na aplicação (mutex, fila, lock distribuído) | Fora deste tópico: ver [concorrência e estado](../concorrencia-e-estado/) | n/a |

> Nota (posição minoritária): parte da literatura aplicada considera snapshot isolation "suficiente" porque write skew é raro e prefere tratá-lo com bloqueios pontuais em vez de pagar por serializable. A posição dominante em engenharia moderna é: se a invariante abrange mais de uma linha, escolha serializable com nova tentativa ou um mecanismo explícito, e demonstre por teste; "raro" não é garantia. Outra posição minoritária prefere 2PL a SSI sob alta contenção, porque o aborto repetido desperdiça trabalho já feito.

> Nota (posição minoritária): alguns autores sustentam que "read committed" é o padrão correto de produção por desempenho e simplicidade, desde que os pontos críticos usem atualizações atômicas ou bloqueios. Isso funciona quando o conjunto de pontos críticos é pequeno e coberto por testes; não escala com a complexidade das invariantes.

## Checklist

**Ao planejar**

- [ ] Listar as invariantes de negócio que envolvem mais de uma linha ou mais de uma tabela.
- [ ] Para cada invariante, marcar o mecanismo de proteção: constraint declarativa, atualização atômica, bloqueio, versão otimista ou serializable.
- [ ] Registrar nível de isolamento padrão do banco e o que ele de fato garante (testado, não presumido).
- [ ] Definir uma transação por caso de uso e o ponto exato de BEGIN/COMMIT na camada de aplicação.
- [ ] Decidir política de nova tentativa: quais erros reexecutam, limite, backoff com jitter e o que acontece ao esgotar.
- [ ] Mapear efeitos externos que hoje ocorrem dentro da transação e movê-los para depois do commit ou torná-los idempotentes.
- [ ] Declarar quais consultas são somente leitura.
- [ ] Definir timeouts de transação ociosa, de espera por bloqueio e de duração máxima.

**Ao revisar**

- [ ] Nenhuma leitura-modificação-escrita sem defesa explícita contra lost update.
- [ ] Nenhum padrão "checar e agir" sobre conjunto de linhas abaixo de serializable sem linha-guarda atualizada ou constraint.
- [ ] Nenhuma chamada de rede, espera de usuário ou tarefa pesada dentro da transação.
- [ ] A tentativa de reexecução refaz a transação inteira, incluindo as leituras.
- [ ] Erros de serialização, de deadlock e de unicidade concorrente são distinguidos de erros de validação e de bugs.
- [ ] Existe teste de concorrência para cada invariante crítica, com execução intercalada controlada.
- [ ] Conexões em pool não vazam nível de isolamento nem transação aberta.
- [ ] Transações com nível elevado são curtas e o volume de aborts é monitorado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Saldo, estoque ou contador "perde" incrementos sob carga | Atualização atômica no comando, bloqueio de leitura para escrita ou versão otimista |
| Duas operações concorrentes violam uma regra que cada uma checou antes de escrever (plantão vazio, estoque negativo, reserva dupla) | Serializable com nova tentativa, linha-guarda atualizada antes da checagem ou constraint declarativa |
| Soma de duas contas ou relatório não bate durante uma transferência | Ler em instantâneo único (transação de leitura em repeatable read/SI ou serializable somente leitura) |
| Transação aberta enquanto chama serviço externo ou espera resposta do usuário | Fazer o trabalho externo antes do BEGIN ou depois do COMMIT, usar reserva/estado intermediário curto |
| Conexões em "idle in transaction" e tabelas inchando por versões antigas | Fechar transações ao fim do caso de uso, timeout de ociosidade, revisar escopo implícito de ORM |
| Erro de serialização exibido ao usuário ou tratado como falha fatal | Capturar `40001`, reexecutar a transação inteira com limite e backoff |
| Nova tentativa só repete o último comando | Reexecutar desde o BEGIN, relendo os dados |
| Tentativa repete um envio de e-mail ou cobrança | Mover efeito para depois do commit ou torná-lo idempotente |
| Transação pega e solta bloqueio de linha mas outro processo insere linha nova que invalida a checagem | Bloqueio de linha não cobre linhas inexistentes; usar linha-guarda atualizada, constraint ou serializable |
| Toda a aplicação em serializable e vazão desaba por aborts | Restringir serializable às transações com invariantes multilinha; usar atualização atômica no resto |
| Toda a aplicação em read committed "porque funciona em teste" | Teste intercalado dirigido; elevar nível ou usar mecanismo explícito nos pontos críticos |
| Rollback do ORM não desfaz efeito esperado (contador de sequência, cache) | Sequências e efeitos fora do banco não são transacionais; não depender deles para ausência de lacunas |
| Mesmo nível, comportamento diferente após migrar de banco | Reexecutar a suíte de anomalias no novo banco; não migrar por nome do nível |
| Leitura em réplica "não vê" escrita recém-commitada | Questão de réplica; ver [replicação e réplicas de leitura](./17-replicacao-e-replicas-de-leitura.md) |

## Exemplo agnóstico

### 1. Lost update e a correção

```
-- Código com defeito (ler, calcular na aplicação, escrever)
BEGIN
  saldo = SELECT saldo FROM conta WHERE id = :c
  novo  = saldo - :valor
  UPDATE conta SET saldo = novo WHERE id = :c
COMMIT
-- Duas execuções em paralelo: ambas leem 100, ambas gravam 100 - 30 = 70. Resultado: 70, não 40.

-- Correção A: cálculo no comando, com a invariante no WHERE
BEGIN
  n = UPDATE conta SET saldo = saldo - :valor WHERE id = :c AND saldo >= :valor
  SE n == 0 ENTÃO ROLLBACK; erro("saldo insuficiente")
COMMIT

-- Correção B: bloqueio de leitura para escrita
BEGIN
  saldo = SELECT saldo FROM conta WHERE id = :c FOR UPDATE   -- a outra transação espera
  SE saldo < :valor ENTÃO ROLLBACK; erro(...)
  UPDATE conta SET saldo = saldo - :valor WHERE id = :c
COMMIT

-- Correção C: versão otimista
BEGIN
  (saldo, v) = SELECT saldo, versao FROM conta WHERE id = :c
  n = UPDATE conta SET saldo = saldo - :valor, versao = v + 1 WHERE id = :c AND versao = v
  SE n == 0 ENTÃO ROLLBACK; repetir
COMMIT
```

### 2. Write skew e a correção

Invariante: pelo menos uma pessoa de plantão.

```
-- Cada transação, concorrentemente, sob snapshot isolation
BEGIN
  qtd = SELECT COUNT(*) FROM plantao WHERE ativo = true
  SE qtd >= 2 ENTÃO UPDATE plantao SET ativo = false WHERE pessoa = :eu
COMMIT
-- Ambas leem qtd = 2 (instantâneo), cada uma desativa uma linha diferente. Resultado: zero ativos.
```

Correções, da mais robusta à mais pontual:

```
-- (a) Serializable com nova tentativa
FUNÇÃO sair_do_plantao(eu):
  PARA tentativa DE 1 ATÉ 5:
    TENTAR
      BEGIN ISOLATION SERIALIZABLE
        (mesmo corpo acima)
      COMMIT
      RETORNAR
    CAPTURAR erro COM estado == "40001":
      ROLLBACK; esperar(backoff_com_jitter(tentativa))
  FALHAR("conflito persistente")

-- (b) Linha-guarda: toda decisão sobre o grupo ATUALIZA a mesma linha, como primeiro comando
--     (dentro do mesmo laço de nova tentativa de (a), por causa do 40001)
BEGIN
  UPDATE grupo_plantao SET versao = versao + 1 WHERE id = :g   -- serializa os decisores
  qtd = SELECT COUNT(*) FROM plantao WHERE grupo = :g AND ativo = true
  SE qtd >= 2 ENTÃO UPDATE plantao SET ativo = false WHERE pessoa = :eu AND grupo = :g
COMMIT
-- Read committed: a segunda transação espera a primeira e o COUNT roda com instantâneo novo: lê 1 e não desativa.
-- Snapshot isolation: a segunda espera e aborta com 40001, porque a linha-guarda mudou; a repetição lê 1.
-- Trocar o UPDATE por SELECT ... FOR UPDATE só funciona em read committed: sob instantâneo fixo no primeiro
-- comando, a segunda obtém o lock sem erro, conta no instantâneo antigo (lê 2) e o write skew acontece.
```

### 3. Anomalia de leitura inconsistente (read skew)

```
-- T1 (relatório, read committed): SELECT a ... ; (T2 transfere de a para b e commita) ; SELECT b ...
-- Soma vista por T1 não equivale a nenhum estado real.
-- Correção: executar T1 numa única transação com instantâneo fixo (nível com leitura repetível por instantâneo).
```

### 4. Savepoint

```
BEGIN
  INSERT pedido ...
  SAVEPOINT s1
  TENTAR INSERT cupom_usado (cupom, pedido)    -- pode violar unicidade
  CAPTURAR violação_unicidade:
    ROLLBACK TO SAVEPOINT s1                    -- transação segue válida
    marcar pedido sem desconto
COMMIT
```

### 5. Esqueleto de teste de concorrência

```
-- Duas sessões, ordem controlada
S1: BEGIN; leitura da invariante
S2: BEGIN; leitura da invariante
S1: escrita; COMMIT
S2: escrita; COMMIT
ESPERADO sob garantia X: S2 falha com 40001 ou fica bloqueada, e o estado final satisfaz a invariante.
-- Repetir o cenário para cada nível usado e cada banco suportado; incluir "dirty write", "lost update",
-- "read skew", "write skew sobre item" e "write skew sobre predicado".
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 7 (Transactions) — https://dataintensive.net/ — embasa: tratamento de ACID, anomalias, snapshot isolation, lost update, write skew, serializabilidade (a página oficial apresenta o livro; o sumário detalhado fica no editor, não aberto por bloqueio de acesso) e a lista de anomalias e vocabulário adotados.

**Artigos/papers**

- Hal Berenson, Phil Bernstein, Jim Gray, Jim Melton, Elizabeth O'Neil, Patrick O'Neil, *A Critique of ANSI SQL Isolation Levels*, SIGMOD 1995 — https://arxiv.org/pdf/cs/0701157 — embasa: crítica das definições do padrão, dirty write (P0), lost update (P4), read skew (A5A), write skew (A5B), definição de snapshot isolation e sua incomparabilidade com repeatable read.
- Dan R. K. Ports, Kevin Grittner, *Serializable Snapshot Isolation in PostgreSQL*, VLDB 2012 — https://www.vldb.org/pvldb/vol5/p1850_danrkports_vldb2012.pdf — embasa: estrutura perigosa de duas antidependências rw, marcas de leitura (SIREAD) não bloqueantes, falsos positivos, snapshot seguro e regra de nova tentativa.

**Blogs**

- Martin Kleppmann, *Hermitage: Testing the "I" in ACID* — https://martin.kleppmann.com/2014/11/25/hermitage-testing-the-i-in-acid.html — embasa: nomes de nível enganosos entre bancos, níveis padrão que não previnem todas as corridas, necessidade de testar o comportamento.

**Sites/guias de referência**

- Documentação do PostgreSQL, *Transaction Isolation* — https://www.postgresql.org/docs/current/transaction-iso.html — embasa: fenômenos do padrão, read committed com reavaliação de linhas, repeatable read como snapshot isolation com instantâneo fixado no primeiro comando e erro de serialização só quando a outra transação alterou a linha (não quando só a travou), serializable com SSI e conselhos de nova tentativa e transações curtas.
- Documentação do PostgreSQL, *Explicit Locking* — https://www.postgresql.org/docs/current/explicit-locking.html — embasa: bloqueio de leitura para escrita (FOR UPDATE) contra lost update e seus limites sob repeatable read e serializable.
- PostgreSQL Wiki, *SSI* — https://wiki.postgresql.org/wiki/SSI — embasa: exemplos de write skew, relatório em lote, nova tentativa e não determinismo de qual transação falha.
- Documentação do MySQL, *InnoDB Transaction Isolation Levels* — https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html — embasa: padrão repeatable read com bloqueios de intervalo, read committed sem bloqueio de intervalo, serializable que converte leituras em leituras com bloqueio, diferenças de implementação.
- Hermitage (repositório de testes), Martin Kleppmann — https://github.com/ept/hermitage — embasa: catálogo de anomalias (G0, G1a, G1b, G1c, OTV, PMP, P4, G-single, G2-item, G2) e tabela de comparação entre bancos, incluindo o repeatable read por instantâneo que não impede lost update.
- Jepsen, *Snapshot Isolation* — https://jepsen.io/consistency/models/snapshot-isolation — embasa: definição de SI, first-committer-wins, anomalias proibidas e permitidas, relação com serializabilidade.
