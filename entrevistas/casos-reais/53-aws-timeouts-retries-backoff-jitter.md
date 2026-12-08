---
categoria: casos-reais
slug: aws-timeouts-retries-backoff-jitter
titulo: "AWS: timeouts, retries e backoff com jitter sem amplificar a sobrecarga"
empresa: "Amazon (AWS)"
ano: 2019
dificuldade: pleno
frequencia: alta
atlas: [resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter, resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/12-load-shedding]
---

# AWS: timeouts, retries e backoff com jitter sem amplificar a sobrecarga

## Contexto e escala

O texto "Timeouts, retries, and backoff with jitter" (Amazon Builders' Library, dezembro de 2019) é de um engenheiro da Amazon e resume o que a empresa aprendeu operando serviços como EBS e Lambda. A fonte não traz números de escala da frota; o que ela traz são regras operacionais e dois números pontuais: **243x** de carga em retries empilhados e o ano **2016**, quando a AWS pôs a limitação local de retries no SDK. A premissa do texto: falhas sempre acontecem (servidores, rede, balanceadores, software, erro de operador), então o objetivo é "evitar ampliar uma pequena porcentagem de falhas até uma queda total".

## O problema

Chamadas remotas falham de duas formas: **parcial** (uma fração das requisições falha) e **transitória** (falha por um curto período). Tentar de novo costuma funcionar, mas três riscos aparecem:

1. Sem **timeout**, um cliente espera indefinidamente e segura memória, threads, conexões e portas efêmeras, até o servidor ficar sem recursos.
2. **Retry** gasta mais capacidade do servidor para aumentar a chance de sucesso do cliente. Quando a falha é por sobrecarga, retries aumentam a carga e podem prolongar a recuperação mesmo depois do problema original resolvido.
3. Chamadas com efeito colateral: timeout ou falha não significa que o efeito não ocorreu; repetir pode duplicar.

Há ainda a correlação: quando todos os clientes falhos esperam o mesmo tempo, voltam juntos e geram nova sobrecarga.

## Por que a solução óbvia falhou

**Solução óbvia: "se falhou, tente de novo em cada camada, algumas vezes".** O texto mostra a conta: um sistema em que a chamada do cliente gera uma pilha de 5 chamadas em profundidade, terminando numa consulta ao banco, com 3 retries em cada camada. Se o banco começa a falhar sob carga e cada camada retenta independentemente, a carga no banco **aumenta 243 vezes**, o que torna improvável que ele se recupere. Os retries se multiplicam por camada: "primeiro três tentativas, depois nove, e assim por diante" (3^5 = 243; **inferência**: o número só fecha se "3" for o total de tentativas por camada. Com 3 retries adicionais, ou 4 tentativas por camada, seriam 4^5 = 1.024 vezes. O ponto não muda, a amplificação é exponencial na profundidade).

Outras falhas da abordagem ingênua, todas da fonte:

- **Backoff exponencial sem teto e sem limite de tentativas** gera esperas enormes; com teto, todos os clientes passam a retentar continuamente na taxa do teto. A saída é limitar o número de retries e tratar a falha mais cedo na arquitetura (o cliente quase sempre desiste por causa do próprio timeout).
- **Backoff sem jitter** não ajuda tanto quanto deveria, por correlação: quem falhou junto volta junto.
- **Timeout baixo demais**: mais tráfego e latência por retries; uma pequena alta de latência do backend vira queda total porque todas as requisições passam a ser retentadas.
- **Circuit breaker** (parar de chamar o downstream acima de um limiar de erros) é muito difundido, mas a Amazon diz que ele introduz comportamento modal, difícil de testar, e pode alongar bastante a recuperação.

## Solução recomendada

O que a Amazon faz, em seis regras:

1. **Timeout em toda chamada remota** (mesmo entre processos na mesma máquina), de conexão e de requisição. Como escolher: aceitar uma taxa de falsos timeouts (exemplo do texto: 0,1%) e usar a latência do downstream no percentil correspondente (p99,9). Não funciona sem ajuste quando há latência de rede grande (internet) ou quando p99,9 é perto de p50 (adicione folga). Atenção ao que o timer cobre: num sistema do autor, um timeout de cerca de 20 ms estourava logo após deploys porque o timer incluía abrir a conexão segura; a correção final foi abrir as conexões na subida do processo, antes de receber tráfego.
2. **Retry em um único ponto da pilha** (para operações baratas de plano de controle e de dados). Retentar só na camada mais alta pode desperdiçar trabalho já feito, mas é o menor mal.
3. **Backoff exponencial com teto e número máximo de retries.**
4. **Token bucket local** para limitar retries: todas as chamadas podem retentar enquanto houver fichas e, com as fichas esgotadas, retentam a uma taxa fixa. A AWS pôs isso no SDK em 2016.
5. **Jitter**: aleatoriedade no tempo de espera para espalhar as retentativas. Vale também para timers, jobs periódicos e trabalho adiado: nos jobs agendados, a Amazon usa um deslocamento **consistente por host** (mesmo número sempre naquele host), não aleatório por execução, para que uma sobrecarga ou condição de corrida apareça em padrão e seja diagnosticável.
6. **Só retentar o que é seguro e vale a pena**: APIs com efeito colateral só com idempotência (a API RunInstances do EC2 oferece token de idempotência); erros 4xx do cliente não devem ser retentados com o mesmo pedido, 5xx podem (a consistência eventual borra essa fronteira). E "só retentamos quando observamos que a dependência está saudável".

```mermaid
flowchart TD
    A["Chamada falhou ou estourou o timeout"] --> B{"Operação idempotente ou protegida por token?"}
    B -->|"não"| X["Falha sobe ao chamador"]
    B -->|"sim"| C{"Erro retentável? 5xx, timeout"}
    C -->|"não, 4xx"| X
    C -->|"sim"| D{"Esta camada é o ponto único de retry?"}
    D -->|"não"| X
    D -->|"sim"| E{"Ainda há ficha no token bucket e tentativas restantes?"}
    E -->|"não"| X
    E -->|"sim"| F["Espera: backoff exponencial com teto + jitter"]
    F --> G["Nova tentativa, dentro do prazo total da requisição"]
    G -->|"falhou de novo"| A
    G -->|"sucesso"| H["Resposta ao chamador"]
```

**Sobre os tipos de jitter** (post Exponential Backoff and Jitter, do AWS Architecture Blog): "Full Jitter" aplica aleatoriedade a todo o intervalo do backoff; "Equal Jitter" mantém parte do backoff e aleatoriza o resto, evitando esperas muito curtas; "Decorrelated Jitter" aumenta o máximo conforme o último valor sorteado. No simulador do post, Full e Equal geram aproximadamente o mesmo número de chamadas e o Decorrelated mais; Equal demora mais; o backoff sem jitter perde nos dois eixos.

## Resultados

- Não há ganho de produção medido no texto principal; os números são argumentos de modelagem (a conta de 243x é ilustrativa).
- Medido em **simulação** (post de backoff e jitter, com controle de concorrência otimista em rede com atraso médio de 10 ms): com **100 clientes** disputando, o jitter **reduziu o número de chamadas em mais da metade** e melhorou o tempo de conclusão comparado ao backoff exponencial sem jitter. O próprio post nota que isso não muda a natureza N² do trabalho, só reduz muito em contenção razoável. É simulador, não produção.
- Relato operacional (EBS e Lambda): ao jitterizar chamadas periódicas, como uma por minuto que se alinham no início do minuto, a AWS fez "a mesma quantidade de trabalho com menos capacidade do servidor". Sem número na fonte.
- Número de outra empresa (Google SRE book, exemplo de orçamento de retries): "60 retries por minuto por processo" aparece como exemplo ilustrativo, não como medição.

## Lição reaproveitável

Padrão: **retry é um empréstimo de capacidade do servidor, então ele precisa de orçamento, prazo e dispersão.**

1. Um timeout em tudo, derivado de percentil medido, não de um número arbitrário.
2. Retry em uma camada só; orçamento local (token bucket, ou "retry budget" do livro de SRE do Google) para limitar a amplificação.
3. Backoff exponencial com teto + jitter + limite de tentativas.
4. Idempotência antes de qualquer retry com efeito colateral.
5. Jitter também em timers e jobs periódicos (de forma determinística por host se precisar depurar).

**Quando aplicar:** qualquer cliente de rede (SDK, gateway, job, app móvel). **Quando não aplicar ou ajustar:** operação sem idempotência e sem token, chamada interativa em que o usuário já desistiu (o retry vira trabalho jogado fora), erros de cliente (4xx). Em sistemas com backends já sobrecarregados, a defesa mais forte é rejeitar cedo (load shedding), não retentar. Circuit breaker é opção em disputa: a Amazon prefere o token bucket local pelos motivos citados; outras empresas o usam. A decisão é de trade-off, e vale dizê-la na entrevista.

## Como usar numa entrevista

Cite em: "como tornar um cliente resiliente", "por que meu serviço não se recupera depois que o banco volta", "tempestade de retries", "como escolher um timeout", "projete um gateway ou SDK", "idempotência em APIs de pagamento ou criação de recursos".

Frase pronta: "Retry é egoísta: gasta capacidade do servidor para melhorar a chance do cliente. A Amazon mostra que 3 tentativas em cada uma de 5 camadas multiplicam a carga do banco por 243. Então eu faço retry numa camada só, com backoff exponencial com teto, jitter, limite de tentativas e um token bucket local, como o SDK faz desde 2016, e só em operações idempotentes. O timeout eu derivo do percentil do downstream, por exemplo p99,9 para aceitar 0,1% de falsos timeouts."

Aprofundamentos que o entrevistador pode puxar: por que o jitter reduz a contenção (a conta do OCC); como propagar o prazo total entre camadas; circuit breaker versus token bucket; como desenhar a chave de idempotência.

## Ligações com o Atlas

- [Falhas em cascata, sobrecarga e metaestabilidade](../../assuntos/resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade.md): por que retries mantêm o sistema em sobrecarga mesmo depois da causa original.
- [Timeouts e propagação de prazos](../../assuntos/resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos.md): escolha de timeout e prazo total.
- [Retentativas, backoff e jitter](../../assuntos/resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter.md): o mecanismo em profundidade.
- [Idempotência (conceito)](../../assuntos/resiliencia-e-tolerancia-a-falhas/06-idempotencia-conceito.md): condição para retentar com efeito colateral.
- [Circuit breaker](../../assuntos/resiliencia-e-tolerancia-a-falhas/07-circuit-breaker.md): a alternativa que a Amazon critica e quando faz sentido.
- [Load shedding](../../assuntos/resiliencia-e-tolerancia-a-falhas/12-load-shedding.md): o lado do servidor, rejeitar cedo para não depender do comportamento do cliente.
- Perguntas relacionadas: [Tempestade de retries](../incidentes/12-tempestade-de-retries.md), [Dependência externa lenta ou fora](../incidentes/11-dependencia-externa-lenta-ou-fora.md), [Idempotência](../conceituais/03-idempotencia.md), [Circuit breaker](../conceituais/19-circuit-breaker.md).

## Referências

**Blogs**
- AWS, *Timeouts, retries, and backoff with jitter*, Amazon Builders' Library — https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ (cópia aberta também em https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter) — embasa: timeouts por percentil, retries egoístas, 243x, retry em um ponto, token bucket no SDK desde 2016, jitter em jobs periódicos, idempotência (fonte primária da empresa)
- AWS, *Exponential Backoff And Jitter*, AWS Architecture Blog — https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/ — embasa: tipos de jitter (Full, Equal, Decorrelated) e a simulação com 100 clientes (fonte primária da empresa)

**Livros**
- Mike Ulrich, *Addressing Cascading Failures*, em *Site Reliability Engineering* (Google) — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: retries amplificam sobrecarga, backoff exponencial randomizado, limite por requisição e orçamento de retries por processo (exemplo de 60 por minuto)
