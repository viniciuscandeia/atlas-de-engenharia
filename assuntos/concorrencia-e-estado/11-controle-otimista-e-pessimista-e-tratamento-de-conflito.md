---
assunto: concorrencia-e-estado
topico: controle-otimista-e-pessimista-e-tratamento-de-conflito
resumo: "Como escolher entre impedir o conflito (pessimista) ou detectá-lo na escrita (otimista), detectar por versão com escrita condicional atômica, limitar novas tentativas e escolher a política de resolução, inclusive para edição de longa duração por usuários."
quando_ler: "ao projetar qualquer operação de ler, modificar e gravar que possa ocorrer em paralelo (edição de registro por usuários, atualização de saldo ou estoque, workers concorrentes) ou ao decidir como tratar conflito de escrita"
relacionados: [concorrencia-e-estado/02-condicoes-de-corrida, concorrencia-e-estado/08-deadlock-livelock-e-starvation, concorrencia-e-estado/09-operacoes-atomicas-e-algoritmos-sem-bloqueio, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, concorrencia-e-estado/14-maquinas-de-estado-explicitas, concorrencia-e-estado/16-antipadroes-e-criterios-de-escolha-em-concorrencia, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/13-locks-e-contencao-no-banco]
---
# Controle otimista × pessimista e tratamento de conflito

## Conceitos

**Atualização perdida (lost update).** Dois agentes leem o mesmo estado, cada um calcula um novo valor a partir do que leu e grava. A segunda gravação sobrescreve a primeira sem nunca tê-la visto. Nenhum erro é emitido: o dano é silencioso. Isolamento de transação, por si só, não resolve o caso quando leitura e escrita ocorrem em transações ou requisições diferentes (ver [Transações e níveis de isolamento](../banco-de-dados/12-transacoes-e-niveis-de-isolamento.md)).

**Transação de negócio.** Unidade lógica de trabalho do usuário (abrir formulário, pensar, editar, salvar) que atravessa várias requisições e várias transações de sistema. Uma transação de banco não a cobre. Por isso o controle de concorrência precisa existir também na aplicação ("concorrência offline").

**Controle pessimista.** Impede o conflito: quem vai modificar adquire um bloqueio antes de ler, e os demais esperam ou são recusados. Se o bloqueio foi obtido, a operação em regra termina sem ser rejeitada por concorrência. Custo: concorrência menor, espera, risco de deadlock, risco de bloqueio órfão e retenção de recurso durante o tempo de reflexão.

**Controle otimista.** Permite o conflito e o detecta ao gravar. Leitura e cálculo ocorrem sem bloqueio; a gravação só é aceita se o estado ainda for aquele que foi lido. Se não for, a operação falha e alguém decide o que fazer. Custo: trabalho refeito ou descartado quando há conflito. Em baixa contenção, é o modelo de maior vazão. A formulação clássica divide a operação em fase de leitura (trabalho em cópia privada), validação e escrita, e reinicia a operação que falha na validação.

**Detecção de conflito.** Três mecanismos:

- *Número de versão* por registro, incrementado a cada escrita. Mecanismo padrão.
- *Carimbo de data e hora da última modificação*. Frágil: relógios divergem e a resolução pode ser insuficiente para duas escritas próximas. Prefira contador.
- *Comparação de estado* (valores lidos × valores atuais), para o conjunto de campos relevantes ou um hash (ETag de conteúdo). Pesado em registros largos; útil quando não se pode alterar o esquema.

**Escrita condicional.** Operação única e atômica "grave X se a versão ainda for V". O armazenamento verifica e grava como um passo indivisível e informa se aplicou (compare-and-set). Verificar em uma consulta e gravar em outra reabre a corrida que se queria fechar.

**Políticas de resolução.** Quando a escrita condicional falha: (a) rejeitar e informar; (b) tentar de novo automaticamente, relendo e recalculando; (c) mesclar mudanças em campos distintos; (d) última escrita vence. A (d) é um não-controle: equivale a não detectar.

**Bloqueio lógico com dono e expiração.** Registro (linha) de bloqueio na aplicação, com dono, instante de aquisição e prazo, que sinaliza "fulano está editando". Não segura transação nem conexão de banco durante a reflexão do usuário. Complementa, e não substitui, a detecção por versão.

## Regras

1. **DEVE** proteger toda sequência ler, decidir e gravar que possa ocorrer em paralelo com um controle explícito (versão, escrita condicional ou bloqueio). Porque: o padrão de isolamento do banco não evita atualização perdida entre requisições.
2. **DEVE** fazer a verificação de versão e a escrita no mesmo comando atômico (`UPDATE ... SET v = v + 1 WHERE id = ? AND v = ?`) ou em uma única transação com isolamento adequado, e verificar o número de linhas afetadas. Porque: verificar e gravar separadamente deixa janela para outra escrita entre os dois passos.
3. **DEVE** tratar "zero linhas afetadas" como conflito (ou registro removido), nunca como sucesso. Porque: ignorar o resultado transforma o controle otimista em última escrita vence.
4. **DEVE** incrementar a versão em toda escrita que altere o registro, inclusive as feitas por rotinas internas, scripts e migrações. Porque: um caminho que não incrementa reabre o conflito para todos os outros.
5. **DEVE** devolver a versão ao cliente na leitura e exigi-la na escrita (em interface, campo oculto ou cabeçalho; entre serviços, campo do comando). Porque: sem a versão lida originalmente, o servidor não sabe contra o que comparar e acaba comparando com a versão atual, o que sempre passa.
6. **DEVE** limitar nova tentativa automática por número de tentativas e por prazo total, com recuo exponencial e jitter. Porque: sob contenção alta, laço sem limite vira livelock e amplifica a carga.
7. **DEVE** reler o estado e recalcular a decisão inteira a cada tentativa, não reaplicar o resultado antigo com a versão nova. Porque: reaplicar com versão nova é, de fato, última escrita vence.
8. **DEVE** devolver ao usuário que causou o conflito uma resposta acionável: o que mudou, quem e quando (se permitido), o estado atual e as opções (reaplicar minha edição, descartar, mesclar). Porque: conflito é evento normal do modelo, não erro interno.
9. **DEVE** usar tentativa automática apenas quando a operação for uma função do estado atual (incremento, adição a conjunto, transição de estado condicionada) e sem efeito externo irreversível antes da escrita. Porque: quando a decisão dependia do que o usuário viu, repetir com dados novos muda o significado da ação.
10. **DEVERIA** preferir operação atômica no armazenamento (incremento, adição, atualização com expressão) a ler, modificar e gravar quando a mudança é comutativa. Porque: elimina a janela e dispensa versão e nova tentativa (ver [Operações atômicas](./09-operacoes-atomicas-e-algoritmos-sem-bloqueio.md)).
11. **DEVERIA** usar um único contador de versão por agregado (unidade de consistência), não por campo, salvo necessidade medida de mesclagem fina. Porque: granularidade fina multiplica estado a transportar e casos de mesclagem.
12. **DEVERIA** escolher controle otimista por padrão para edição por usuários e pessimista (ou fila serializada) onde o custo de refazer é alto e a contenção é conhecidamente alta. Porque: a maior parte dos registros tem baixa contenção, e bloqueio custa vazão o tempo todo, não só em conflito.
13. **DEVERIA** expor métrica de taxa de conflito por recurso e de tentativas por operação. Porque: é o sinal que diz quando o modelo otimista deixou de ser adequado.
14. **DEVE**, se usar bloqueio lógico, registrar dono, instante e prazo; renovar por atividade do dono; liberar por expiração e permitir liberação forçada por papel autorizado, com auditoria. Porque: sem expiração, um navegador fechado ou processo morto trava o registro indefinidamente.
15. **DEVE**, se usar bloqueio lógico, manter também a detecção por versão na gravação. Porque: o bloqueio pode expirar ou ser forçado, e o antigo dono pode gravar depois; só a versão (ou um token crescente, ver [Locks distribuídos, leases e fencing tokens](./12-locks-distribuidos-leases-e-fencing-tokens.md)) impede isso.
16. **EVITAR** segurar bloqueio ou transação de banco aberta enquanto o usuário pensa. Porque: consome conexões e bloqueios por tempo imprevisível e controlado por humano.
17. **EVITAR** última escrita vence como política implícita ou por omissão. Porque: perde dados sem aviso. Se for escolha consciente, declare, documente e restrinja a campos cujo valor final sozinho importa.
18. **EVITAR** carimbo de data e hora do relógio da aplicação como versão. Porque: relógios divergem entre nós e dois eventos próximos podem receber o mesmo valor.
19. **EVITAR** mesclagem automática sem regra de domínio para o campo. Porque: mesclar campos distintos é seguro só quando não há invariante cruzando-os (ex.: "início < fim").

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Contenção baixa (poucos escritores simultâneos no mesmo registro) e refazer é barato | Controle otimista com versão | Considere pessimista ou serialização por chave |
| Contenção alta e refazer é caro (cálculo longo, efeito externo) | Pessimista de curta duração, ou fila/execução serializada por chave | Otimista com recuo e limite |
| Operação curta, dentro de uma única transação | Escrita condicional ou bloqueio de linha do banco (ver [Locks e contenção no banco](../banco-de-dados/13-locks-e-contencao-no-banco.md)) | Controle na aplicação |
| Mudança comutativa (contador, conjunto, saldo por delta) | Operação atômica no armazenamento, sem laço de nova tentativa | Ler-modificar-gravar com versão |
| Tempo de reflexão do usuário (minutos a horas) | Otimista com versão carregada pelo formulário; opcionalmente bloqueio lógico como aviso | Nunca bloqueio de banco durante a reflexão |
| Usuários raramente editam o mesmo registro e perder edição é inaceitável | Otimista com rejeição e exibição do estado atual | Última escrita vence só se perder for aceitável e declarado |
| Conflito e a decisão foi baseada no que o usuário viu | Voltar ao usuário (rejeitar e informar, com comparação) | Se função pura do estado: nova tentativa automática |
| Conflito em campos disjuntos e sem invariante entre eles | Mesclar por campo (comparar com versão-base) | Rejeitar |
| Muitos usuários editam o mesmo registro por longos períodos | Bloqueio lógico visível com dono e expiração + versão na gravação | Otimista puro, com aviso de "outra pessoa abriu este registro" |
| Alta taxa de conflito observada em operação otimista | Reduzir o escopo do registro, mudar para operação atômica, serializar por chave ou migrar para pessimista | Aceitar e medir |
| Bloqueio lógico expirou e outro usuário assumiu | Rejeitar a gravação do dono antigo por versão, oferecer mesclagem ou recuperação do rascunho | Nunca aceitar por "ainda ter o bloqueio na tela" |

> Nota (posição minoritária): parte dos autores defende que, em sistemas de escala muito grande, nem se deveria tentar impedir conflito: aceitar escritas concorrentes e reconciliar depois por regra de negócio, compensação ou pedido de desculpas ("memórias, palpites e desculpas"). É válido em domínios que toleram correção posterior (reserva com sobrevenda, por exemplo) e é um caso do tópico de [Sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/). Para dado que não tolera inconsistência, vale a posição dominante deste tópico.

> Nota (posição minoritária): a literatura clássica de controle otimista mostra que, em contenção alta, a validação repetida pode causar inanição (starvation). A solução proposta é elevar para bloqueio pessimista da operação que reiniciou repetidas vezes. Na prática de aplicações, o mesmo efeito se obtém com limite de tentativas e fallback para serialização por chave.

### Critérios para escolher

- **Taxa de contenção**: probabilidade de duas operações tocarem o mesmo registro na janela de leitura até gravação. Baixa favorece otimista; alta favorece pessimista.
- **Custo de refazer**: tempo, I/O e efeitos externos desperdiçados em um conflito. Se alto, o pessimista paga melhor.
- **Duração da operação**: janela de conflito cresce com ela. Operação de segundos é boa para otimista; de horas só funciona com versão e/ou bloqueio lógico, nunca com bloqueio de banco.
- **Tempo de reflexão do usuário**: não se segura recurso transacional durante ele.
- **Consequência de erro**: atualização perdida em dado financeiro ou regulatório exige detecção obrigatória; em campo de baixo valor pode ser tolerada, com decisão registrada.
- **Número de réplicas e processos escritores**: com vários escritores independentes, a versão deve ser verificada no ponto único que ordena as escritas daquele registro.

### Sinais de que o otimista é adequado e de quando degrada

Adequado: conflitos medidos ficam abaixo de poucos por cento das gravações; registros são majoritariamente editados por um dono; operações são curtas; refazer é barato ou delegado ao usuário.

Degrada: a taxa de conflito sobe com o número de escritores; o mesmo registro vira ponto quente (contador global, linha de totais, "último número usado"); surgem laços de nova tentativa com várias iterações; a latência p99 cresce por tentativas; usuários reclamam de "salvar falha" com frequência. Resposta: mudar a modelagem (partir o ponto quente, usar delta atômico), serializar por chave ou adotar pessimista de curta duração.

### Quando tentar de novo automaticamente

Seguro quando todas as condições valem:

1. A operação é função do estado atual relido (ex.: "incrementar", "se estado é A, ir para B").
2. A decisão não depende do que um humano viu na tela.
3. Não houve efeito externo irreversível antes da gravação (e-mail, cobrança, chamada a terceiro); do contrário, mova o efeito para depois do commit ou torne-o idempotente.
4. A invariante é revalidada contra o estado novo (ex.: saldo continua suficiente).
5. O limite de tentativas e o prazo total não foram excedidos.

Se qualquer condição falha, devolva a decisão ao usuário (ou ao fluxo chamador) com o estado atual.

### Riscos de última escrita vence e como evitá-la por acidente

- Perde alterações sem aviso, inclusive de campos que o segundo escritor nem tocou, quando a gravação envia o registro inteiro (formulário completo sobrescreve campos que o outro usuário mudou).
- Surge sem ninguém decidi-la: quando o servidor não exige a versão lida, quando a camada de acesso a dados "atualiza por chave" sem condição, quando a aplicação relê a versão atual antes de gravar ("para evitar erro"), quando a mesclagem por campo é substituída por reescrita do objeto inteiro.
- Também surge em replicação com resolução por carimbo de data e hora: a escrita "mais recente" por relógio pode ser a mais antiga causalmente (assunto de [Sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/)).
- Como evitar: tornar a versão obrigatória no contrato de escrita (escrita sem versão é rejeitada); gravar só campos alterados quando houver invariante por campo; testar o conflito com duas sessões; auditar caminhos de escrita que não passam pela camada com verificação.

## Checklist

**Ao planejar**

- [ ] Listei as operações ler, modificar e gravar que podem ocorrer em paralelo sobre o mesmo registro.
- [ ] Para cada uma, registrei: contenção esperada, custo de refazer, duração, existência de tempo de reflexão do usuário.
- [ ] Escolhi o mecanismo (versão, escrita condicional, operação atômica, bloqueio de curta duração, bloqueio lógico, serialização por chave) e a política de resolução.
- [ ] Defini o que é "o registro" que a versão protege (unidade de consistência).
- [ ] Defini onde a versão nasce, onde trafega até o cliente e onde é exigida na gravação.
- [ ] Defini o limite de tentativas, o prazo total, o recuo e o que acontece ao esgotar.
- [ ] Decidi que informação o usuário recebe no conflito e que ações pode escolher.
- [ ] Se há bloqueio lógico: dono, duração, renovação, liberação forçada, quem pode forçar, auditoria, exibição na interface.
- [ ] Defini as métricas: taxa de conflito, tentativas por operação, bloqueios expirados e forçados.
- [ ] Documentei onde última escrita vence é aceita de propósito e por quê.

**Ao revisar**

- [ ] Toda gravação sobre registro compartilhado carrega a versão lida e a verifica na própria escrita.
- [ ] O número de linhas afetadas (ou o resultado condicional) é testado e tratado.
- [ ] Todos os caminhos de escrita (API, jobs, scripts, migrações) incrementam a versão.
- [ ] Nova tentativa relê o estado e reavalia a regra; não reaproveita valores calculados antes.
- [ ] Há limite, recuo com aleatoriedade e saída definida ao esgotar tentativas.
- [ ] Nenhum efeito externo irreversível ocorre antes da gravação que pode falhar por conflito.
- [ ] Nenhuma transação ou bloqueio de banco fica aberto durante interação do usuário.
- [ ] O bloqueio lógico expira, é renovável, pode ser liberado à força e não substitui a verificação de versão.
- [ ] Existe teste com duas sessões simultâneas cobrindo: conflito, registro apagado por outro, nova tentativa bem-sucedida e esgotamento.
- [ ] A mensagem de conflito diz o que aconteceu e o que fazer.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Código lê a versão atual imediatamente antes de gravar e a usa na condição | Usar a versão que o cliente leu originalmente; sem ela, rejeitar |
| Leitura em uma consulta, comparação em código, gravação em outra | Comparação dentro da escrita (condição na própria instrução) |
| Resultado da escrita ignorado; "sucesso" mesmo com zero linhas afetadas | Tratar zero como conflito ou ausência |
| Laço `while (!ok) tentar()` sem limite nem espera | Limite de tentativas, recuo exponencial com jitter, erro final claro |
| Nova tentativa idêntica em vários clientes ao mesmo tempo (tempestade) | Jitter e prazo total; reduzir contenção na modelagem |
| Formulário reenvia o registro inteiro e sobrescreve campos de outros | Enviar só campos alterados ou comparar com versão-base e mesclar por campo |
| Mensagem genérica "erro ao salvar" no conflito | Informar conflito, mostrar valor atual e oferecer opções |
| Usuário perde o texto digitado ao receber o conflito | Reapresentar a edição do usuário junto ao estado atual |
| Transação de banco aberta entre abrir e salvar o formulário | Versão otimista; bloqueio lógico se necessário |
| Bloqueio lógico sem prazo ou sem liberação forçada | Prazo, renovação por atividade, liberação forçada auditada |
| Bloqueio lógico tratado como garantia: sem verificar versão ao gravar | Manter verificação de versão; bloqueio é só coordenação social e prevenção |
| Versão por carimbo do relógio da aplicação | Contador de versão incrementado na escrita pelo armazenamento |
| Uma rotina em lote atualiza sem incrementar a versão | Todas as escritas passam pelo mesmo caminho, ou incrementam explicitamente |
| Ponto quente (contador global, linha de totais) com conflito constante | Delta atômico, particionamento do contador, agregação posterior |
| Nova tentativa automática de operação que enviou e-mail ou cobrou antes de gravar | Efeito externo depois do commit, ou idempotente com chave |
| Mesclagem automática que quebra invariante entre campos | Mesclar só campos sem invariante cruzada; senão rejeitar |
| Pessimista em todo lugar "por segurança" | Medir contenção; usar otimista onde o conflito é raro |

## Exemplo agnóstico

### Esquema e escrita condicional

```
tabela documento(
  id           identificador,
  conteudo     texto,
  versao       inteiro  não nulo  padrão 1,
  atualizado_em instante
)

-- leitura devolve (conteudo, versao) ao cliente

-- gravação
UPDATE documento
   SET conteudo = :novo,
       versao = versao + 1,
       atualizado_em = agora()
 WHERE id = :id
   AND versao = :versao_lida

linhas = linhas_afetadas()
se linhas == 1 -> sucesso, devolver nova versao
se linhas == 0 -> reler registro:
      se não existe -> conflito tipo "removido"
      senão         -> conflito tipo "modificado" com estado atual
```

### Laço de nova tentativa para operação que é função do estado

```
função incrementar_saldo(id, delta):
  tentativas = 0
  prazo = agora() + 2s
  enquanto verdadeiro:
    (saldo, versao) = ler(id)
    novo = saldo + delta
    se novo < 0: retornar erro_regra("saldo insuficiente")   -- revalida a regra a cada leitura
    ok = gravar_condicional(id, novo, versao)
    se ok: retornar sucesso
    tentativas += 1
    se tentativas >= 5 ou agora() >= prazo:
       retornar erro_conflito("tente novamente")           -- esgotou: sinalizar, não insistir
    dormir(aleatorio(0, min(teto, base * 2^tentativas)))    -- recuo com jitter
```

Se `delta` for comutativo e o armazenamento suportar, substitua tudo por `UPDATE conta SET saldo = saldo + :delta WHERE id = :id AND saldo + :delta >= 0` e verifique as linhas afetadas.

### Conflito exibido ao usuário (edição por pessoas)

```
resposta de conflito:
  codigo: "conflito_de_versao"
  versao_atual: 12
  sua_versao_base: 10
  estado_atual: { ... }
  campos_alterados_por_outro: ["titulo"]
  alterado_por: "usuário B", alterado_em: "10:42"   -- se a política de privacidade permitir
  acoes_oferecidas: ["aplicar minha edição sobre a versão atual",
                     "descartar minha edição",
                     "comparar campo a campo"]

mesclagem por campo (quando permitida):
  base   = estado da versao 10
  minha  = edição do usuário
  atual  = estado da versao 12
  para cada campo:
     se minha[c] == base[c]:  usar atual[c]            -- só o outro mudou
     senão se atual[c] == base[c]: usar minha[c]       -- só eu mudei
     senão se minha[c] == atual[c]: usar atual[c]      -- mudamos igual
     senão: conflito real no campo c -> perguntar ao usuário
  se há invariante entre campos: validar o resultado inteiro antes de gravar
  gravar com versao_lida = 12
```

### Bloqueio lógico com dono e expiração (para edição longa)

```
tabela bloqueio_logico(
  recurso_id  identificador  único,
  dono        identificador,
  adquirido_em instante,
  expira_em    instante,
  token        inteiro crescente
)

adquirir(recurso, usuario, duracao):
  -- atômico: insere se não existe ou se expirou
  inserir/atualizar bloqueio_logico
     onde recurso_id = recurso e (não existe ou expira_em <= agora() ou dono = usuario)
     definir dono = usuario, expira_em = agora() + duracao, token = token + 1
  se não alterou nenhuma linha:
     retornar ocupado(dono_atual, expira_em)          -- mostrado na interface
  retornar token

-- a linha nunca é removida: apagá-la reiniciaria o token
renovar(recurso, usuario, token): estende expira_em só se dono = usuario, token igual e não expirou
liberar(recurso, usuario, token): se dono = usuario e token igual,
                                  define dono = nulo, expira_em = agora()
liberar_forcado(recurso, admin):  define dono = nulo, expira_em = agora(), token = token + 1
                                  (invalida já o token do dono) e registra auditoria (quem, quando, de quem)

gravação do documento:
  exige (versao_lida) sempre; opcionalmente exige token igual ao vigente do bloqueio,
  na mesma transação da escrita, com a linha do bloqueio travada
  se o bloqueio expirou e outro assumiu: versão (ou token) diverge -> conflito
```

Na interface: mostrar quem edita e até quando; renovar enquanto houver atividade; avisar antes de expirar; ao expirar, preservar o rascunho do usuário e oferecer reaplicá-lo sobre a versão atual.

## Referências

**Livros**

- Martin Fowler, *Patterns of Enterprise Application Architecture*, capítulo 16 (Offline Concurrency Patterns: Optimistic Offline Lock, Pessimistic Offline Lock, Coarse-Grained Lock, Implicit Lock) — https://martinfowler.com/eaaCatalog/optimisticOfflineLock.html e https://martinfowler.com/eaaCatalog/pessimisticOfflineLock.html (páginas do catálogo abertas; o texto do capítulo não foi aberto: detalhes de implementação citados por conhecimento consolidado) — embasa: definição de transação de negócio, quando usar cada padrão, validação e escrita na mesma transação de sistema.
- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 7 (Transactions: atualização perdida, compare-and-set, operações atômicas, última escrita vence) — (não aberto: citado por conhecimento consolidado; a página da editora respondeu 403) — embasa: atualização perdida, escrita condicional e operações atômicas como alternativas; as regras foram confirmadas pelas fontes abertas de blog e documentação abaixo.

**Artigos/papers**

- H. T. Kung e J. T. Robinson, *On Optimistic Methods for Concurrency Control*, ACM TODS, 1981 — https://www.eecs.harvard.edu/~htk/publication/1981-tods-kung-robinson.pdf (não aberto: o PDF veio ilegível; fases de leitura, validação e escrita, reinício e risco de inanição citados por conhecimento consolidado e por resumos de busca) — embasa: modelo de leitura, validação e escrita, e a nota sobre inanição.
- Pat Helland, *Life beyond Distributed Transactions: an Apostate's Opinion*, CIDR 2007 — https://www.cidrdb.org/cidr2007/papers/cidr07p15.pdf (não aberto: PDF ilegível; citado por conhecimento consolidado) — embasa: a nota minoritária sobre reconciliação em vez de impedir conflito. Ver também *Memories, Guesses, and Apologies*.

**Blogs**

- Vlad Mihalcea, *Optimistic vs. Pessimistic Locking* — https://vladmihalcea.com/optimistic-vs-pessimistic-locking/ — embasa: atualização perdida sob isolamento comum, coluna de versão com condição na escrita, "zero linhas" como conflito, conversas longas, custo de nova tentativa como critério.
- Martin Kleppmann, *How to do distributed locking* — https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html — embasa: bloqueio com prazo (lease) e por que expiração sem token crescente verificado na escrita é insegura (regra 15).

**Sites/guias de referência**

- Documentação de tratamento de concorrência em um mapeador objeto-relacional (tutorial de concorrência otimista) — https://learn.microsoft.com/en-us/aspnet/core/data/ef-mvc/concurrency — embasa: opções de resolução (mesclar por campo, cliente vence, armazenamento vence), coluna de versão na condição, conflito de edição e de remoção, reexibição do estado atual com a nova versão, custo de rastrear valores originais.
