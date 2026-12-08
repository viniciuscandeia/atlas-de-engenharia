---
categoria: casos-reais
slug: facebook-contador-eleicao-memcache-replicado
titulo: "Facebook: contador 'I Voted' ao vivo com chave replicada e suavização no cliente"
empresa: "Facebook"
ano: 2008
dificuldade: pleno
frequencia: media
atlas: [escalabilidade-e-performance/20-cache-distribuido, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, integracao-e-legado/10-polling-e-sincronizacao-incremental, banco-de-dados/06-desnormalizacao-consciente]
---

# Facebook: contador "I Voted" ao vivo com chave replicada e suavização no cliente

## Contexto e escala

Na eleição americana de 2008, o Facebook lançou um botão "I voted!" com um contador global e por estado. Joel Seligstein, que construiu o contador, contou no blog de engenharia da empresa (novembro de 2008) que o pedido chegou cerca de 12 horas antes de ser necessário. Números do post: mais de 5,4 milhões de cliques e mais de 3,6 bilhões de requests de atualização do contador em menos de 24 horas.

## O problema

Mostrar um número que muda sem parar para milhões de navegadores ao mesmo tempo, com pouco tempo de desenvolvimento. Dois problemas apareceram, segundo o post:

1. Milhões de navegadores pedindo a **mesma chave** sem parar sobrecarregariam o servidor que a guarda.
2. O pipeline de contagem tinha **atraso**: o contador só atualizava a cada 30 a 40 segundos, porque o Scribe (sistema de log do Facebook) descarregava seus logs para os pontos de montagem a cada 30 segundos.

## Por que a solução óbvia falhou

O post não descreve designs rejeitados; mostra onde a abordagem simples falhava:

- **Uma chave em um servidor de cache.** Qualquer servidor tem limite de requests por segundo, e uma chave só vive em um deles. Com bilhões de requests (3,6 bilhões em menos de um dia) pedindo o mesmo valor, o servidor da chave seria o gargalo, ainda que o cache fosse "grande".
- **Mostrar o número bruto a cada atualização.** Com dados chegando em lotes a cada 30 a 40 segundos, o número ficaria parado e depois daria um salto, o que passa a impressão de contador quebrado, não de contador ao vivo.

## Solução recomendada

O que o Facebook fez:

1. **Registro:** cada clique era gravado no Scribe, com horário, ID do usuário e estado.
2. **Agregação:** um script lia o log do Scribe e agregava cliques por estado e no total, gravando os totais em uma chave do **memcached** acessível pelas camadas web. O script rodava na máquina do desenvolvedor, com heartbeats para monitoramento que mandavam e-mail se ele morresse.
3. **Chave replicada:** como milhões de navegadores pediriam a mesma chave repetidamente, ela foi copiada em **20 servidores memcached**, para que nenhum fosse sobrecarregado.
4. **Suavização no cliente:** a cada 7 segundos, o contador na página fecha **um terço** da diferença entre o valor exibido e o valor real. Isso mantém o número perto do ao vivo e dá ao contador um valor novo para animar quase a cada atualização. A página também usava uma animação de esmaecer para atualizar o contador a cada 10 segundos.

```mermaid
flowchart LR
    K["Clique em 'I voted!'"] --> SC["Scribe: horário, usuário, estado"]
    SC -->|"flush a cada 30 s"| AG["Script de agregação por estado e total"]
    AG -->|grava totais| M1[("memcached 1")]
    AG --> M2[("memcached 2")]
    AG --> M20[("... memcached 20")]
    B["Navegadores"] -->|"leem uma das 20 cópias"| M1
    B --> M2
    B --> M20
    B -->|"a cada 7 s: exibido += 1/3 × (real − exibido)"| B
```

Como o post não diz como o cliente escolhe a cópia, o desenho acima não detalha isso. **Inferência:** o desenho usual é o cliente sortear uma das cópias ao ler; as gravações do script vão a todas.

**Mesmo princípio, descrito pelo Facebook em 2013.** No paper do memcache (NSDI 2013, seção 3.2.3), a empresa formaliza a replicação de chaves dentro de um pool: replicar em vez de dividir o espaço de chaves quando o conjunto de dados cabe em um ou dois servidores e a taxa de requests é muito maior que um servidor aguenta. Um servidor que segura 100 itens e responde 500 mil requests por segundo, por exemplo, não escala dividindo as chaves, porque cada request de 100 chaves viraria dois requests de cerca de 50 chaves e os dois servidores continuariam a processar o mesmo volume de requests. Esse é o mesmo argumento do contador: uma chave quente não se resolve com hash consistente, porque a chave continua em um servidor só.

## Resultados

- Suportou mais de 5,4 milhões de cliques e mais de 3,6 bilhões de requests de atualização do contador em menos de 24 horas, segundo o post.
- O post não traz latências, taxas de acerto ou carga por servidor memcached; só os totais acima. A suavização de um terço a cada 7 s é uma escolha de design, não um ganho medido.

## Lição reaproveitável

Padrão: **chave quente replicada + valor aproximado no cliente**.

1. **Replicar a chave quente** em N servidores divide a carga de leitura por N sem exigir sharding: o valor é pequeno e a leitura domina. Custo: a escrita vai a N servidores e as cópias podem divergir por instantes.
2. **Esconder o atraso da fonte no cliente.** Se o dado chega em lotes, interpolar (aqui, fechar 1/3 da diferença a cada 7 s) produz um contador que sobe suavemente e dispensa atualização frequente e exata.
3. Não busque precisão onde a percepção não a exige: o contador é uma estimativa de exibição.

**Quando aplicar:** contador ou placar global lido por muita gente, tolerante a segundos de atraso; sem tempo para um pipeline sofisticado.

**Quando não aplicar:** o número é contratual ou auditável (saldo, estoque, resultado oficial): suavizar esconde a diferença que importa. Também não serve se a chave é grande demais para replicar, ou se escrever é frequente (replicar multiplica o custo de escrita por N).

## Como usar numa entrevista

Cite em: "contador de visualizações ou likes ao vivo", "hot key / chave quente em cache distribuído", "placar em tempo real" e "como lidar com dado com atraso na tela".

Frase pronta: "Para um contador global lido por milhões, replico a chave em vários servidores de cache: o Facebook copiou o contador da eleição de 2008 em 20 memcached. Como a agregação atrasava 30 a 40 segundos, o cliente fecha um terço da diferença a cada 7 segundos, e o número parece ao vivo sem exigir precisão."

Aprofundamentos prováveis: por que não dividir a chave por hash; como o cliente escolhe a réplica; o que acontece quando as cópias divergem; como contar de forma exata se for exigido.

## Ligações com o Atlas

- [Cache distribuído](../../assuntos/escalabilidade-e-performance/20-cache-distribuido.md): replicação de chaves em pools e o limite de um servidor por chave.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): chaves quentes como modo de falha.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): por que distribuir chaves não resolve uma chave única quente.
- [Consistência eventual na prática](../../assuntos/sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica.md): por que o número exibido pode estar defasado.
- [Polling e sincronização incremental](../../assuntos/integracao-e-legado/10-polling-e-sincronizacao-incremental.md): o cliente que consulta periodicamente o valor.
- [Desnormalização consciente](../../assuntos/banco-de-dados/06-desnormalizacao-consciente.md): totais pré-agregados em vez de contar cada clique na leitura.
- Perguntas relacionadas: [Comentários e curtidas ao vivo](../system-design/28-comentarios-e-curtidas-ao-vivo.md), [Cache distribuído](../system-design/13-cache-distribuido.md).

## Referências

**Blogs**
- Joel Seligstein (Facebook), *How to hack out an election counter*, 2008 — https://engineering.fb.com/2008/11/19/web/how-to-hack-out-an-election-counter/ — embasa: Scribe, script de agregação, chave replicada em 20 servidores memcached, atraso de 30 a 40 s, suavização de 1/3 a cada 7 s, 5,4 milhões de cliques e 3,6 bilhões de requests (fonte primária da empresa)

**Artigos/papers**
- Rajesh Nishtala et al., *Scaling Memcache at Facebook*, NSDI 2013, seção 3.2.3 — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf — embasa: replicação de chaves em um pool (condições e exemplo de 100 itens a 500 mil requests por segundo) em vez de dividir o espaço de chaves

**Sites/guias de referência**
- Facebook (arquivado), repositório *scribe* no GitHub — https://github.com/facebookarchive/scribe — embasa: Scribe é um servidor de coleta de logs que os clientes enviam em tempo real; o projeto está arquivado (o README não detalha buffering nem encaminhamento, então o atraso de 30 s vem só do post)
