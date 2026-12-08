---
categoria: casos-reais
slug: facebook-haystack-fotos
titulo: "Haystack: armazenamento de fotos do Facebook"
empresa: "Facebook"
ano: 2010
dificuldade: senior
frequencia: alta
atlas: [componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados, componentes-comuns-de-produto/05-entrega-e-ciclo-de-vida-de-arquivos, banco-de-dados/08-armazenamento-interno-e-motores, escalabilidade-e-performance/22-cdn, custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves]
---

# Haystack: armazenamento de fotos do Facebook

## Contexto e escala

O Facebook descreveu o Haystack no OSDI 2010 (Doug Beaver, Sanjeev Kumar, Harry Li, Jason Sobel e Peter Vajgel), com o sistema em produção havia 24 meses. Números do paper: mais de 65 bilhões de fotos enviadas; para cada foto, quatro imagens de tamanhos diferentes, o que dá mais de 260 bilhões de imagens e mais de 20 petabytes; um bilhão de novas fotos (cerca de 60 terabytes) por semana; mais de um milhão de imagens servidas por segundo no pico.

A carga é "escrita uma vez, lida muitas vezes, nunca modificada, raramente apagada". Fotos recentes são as mais acessadas (o feed gera muito tráfego nos primeiros dias), mas há uma cauda longa de fotos antigas e pouco populares que passam pela CDN e chegam ao armazenamento. Segundo o paper, feed de notícias e álbuns respondem por 98% dos pedidos de foto; cerca de 25% das fotos são apagadas ao longo de um ano.

## O problema

O desenho anterior guardava cada foto como um arquivo em appliances NAS montados por NFS. O gargalo não era a leitura do arquivo em si, e sim os **metadados do sistema de arquivos**: traduzir o nome em número de inode, ler o inode e só então ler o arquivo. A maior parte dos metadados de um filesystem POSIX (permissões etc.) é inútil para fotos, mas o metadado precisa estar na memória para achar o arquivo; multiplicado por bilhões de fotos, o acesso a metadados virou o limite de vazão. Efeito colateral: dependência cara de CDNs externas para absorver a leitura.

## Por que a solução óbvia falhou

**Cachear mais e melhor.** O paper conta o caminho: diretórios com milhares de arquivos exigiam mais de 10 operações de disco por imagem, porque o mapa de blocos do diretório era grande demais para o cache do appliance. Reduzindo para centenas de arquivos por diretório, ainda eram 3 operações por foto (metadados do diretório, inode, arquivo). Depois, os servidores passaram a guardar em memcache o mapeamento nome para file handle e abrir por handle (com uma chamada de sistema `open_by_filehandle` adicionada ao kernel), mas o ganho foi pequeno: as fotos menos populares, exatamente as que não estão em nenhum cache, são as que mais precisam do handle.

**CDN para tudo.** CDNs servem bem o topo da popularidade (fotos de perfil e recém-enviadas), mas cobrir a cauda longa exigiria caches enormes, sem custo-benefício. O paper também mostra que cache depois da CDN é ineficaz: quem errou na CDN dificilmente acerta em outro cache interno.

**Cache de handles em memória com mais RAM.** Mesmo com todos os handles no memcache, o NAS ainda precisaria de todos os inodes em memória, requisito caro: um arquivo por foto significa pelo menos um inode de centenas de bytes por foto. A lição escrita no paper: focar só em cache tem impacto limitado para reduzir operações de disco.

Sobre construir um sistema próprio, o paper é cauteloso e diz não conseguir dar regra precisa de quando vale a pena; o argumento deles é que nenhum de MySQL, NAS ou Hadoop servia para a cauda de fotos.

## Solução recomendada

A ideia central: **muitas fotos num arquivo grande, com índice em memória de poucos bytes por foto**, de modo que achar a foto no disco não custe nenhuma operação de disco de metadado e a leitura custe no máximo uma operação.

Três componentes:

- **Store:** guarda as fotos. A capacidade é organizada em volumes físicos (o paper exemplifica 100 volumes de 100 GB num servidor de 10 TB) e volumes lógicos agrupam volumes físicos de máquinas diferentes; escrever num volume lógico grava em todos os físicos correspondentes (replicação).
- **Directory:** guarda o mapeamento de volume lógico para físico, balanceia escritas entre volumes lógicos e leituras entre físicos, decide se o pedido vai à CDN ou ao Cache interno e marca volumes como somente leitura (por máquina). Fica num banco replicado, acessado com memcache.
- **Cache:** uma tabela hash distribuída, indexada pelo id da foto, que funciona como CDN interna. Guarda a foto só se (a) o pedido veio direto do usuário, não da CDN, e (b) a foto vem de uma máquina Store que aceita escrita. Motivo: fotos novas são as mais lidas, e filesystems vão melhor com leitura ou escrita, não os dois ao mesmo tempo; assim o Cache protege as máquinas que recebem escrita.

**Dentro do Store.** Um volume físico é um arquivo grande (cerca de 100 GB, `/hay/haystack_<id do volume lógico>`) com um superbloco e uma sequência de **needles** (agulhas, uma por foto). Cada needle tem cabeçalho com número mágico, cookie (número aleatório que evita adivinhar URLs), chave (id de 64 bits), chave alternativa (32 bits; tamanho: miniatura, pequena, média, grande), flags, tamanho, dados, rodapé e checksum, alinhado a 8 bytes. A máquina mantém em memória, para cada volume, um mapa de (chave, chave alternativa) para flags, tamanho e posição (offset). Ler é: consultar o mapa em memória, posicionar no offset, ler o needle inteiro (tamanho conhecido), conferir cookie e checksum. Escrever é **append** síncrono no fim do arquivo mais atualização do mapa; a "alteração" de uma foto (rotação) é um novo needle com a mesma chave, e vale o de maior offset. Apagar é ligar a flag de deletado, na memória e no arquivo.

```mermaid
flowchart LR
    B[Browser] --> W[Web server]
    W -->|monta URL| D[(Directory: volume lógico para físicos)]
    B -->|URL: CDN / Cache / máquina / volume,foto| CDN[CDN]
    CDN -->|miss| C[Haystack Cache: DHT por id]
    C -->|miss| S[Store: máquina com volume]
    S --> M{{Mapa em memória: chave+alt para offset, tamanho}}
    M --> F[(Volume: arquivo grande com needles)]
    F -->|1 leitura de disco| S
    U[Upload] --> W2[Web server]
    W2 -->|pede volume lógico com escrita| D
    W2 -->|append em cada volume físico| S
```

**Outras decisões do paper.**

- **Arquivo de índice** por volume: checkpoint do mapa em memória, atualizado de forma assíncrona (needle é gravado de forma síncrona, o registro de índice depois), para reiniciar rápido sem varrer terabytes. Needles sem registro de índice (órfãos) são reexaminados no boot; um delete não reflete no índice, então a flag é conferida ao ler o needle.
- **Sistema de arquivos:** XFS, por ter mapas de blocos pequenos para poucos arquivos grandes e pré-alocação eficiente (extensões de 1 GB, faixas RAID de 256 KB para evitar leituras que cruzem extensões).
- **Compactação online:** copia needles para um novo arquivo, ignorando duplicados e deletados, e troca atomicamente no fim.
- **Memória:** o mapa gasta em média 10 bytes por foto (40 bytes para as quatro versões da mesma imagem: chave de 64 bits, chaves alternativas de 32 bits, tamanhos de 16 bits, mais cerca de 2 bytes de overhead de tabela hash por imagem), contra 536 bytes de um `xfs_inode_t` no Linux. Zerar o offset para marcar deletado e não guardar o cookie em memória reduziram a memória em 20%.
- **Falhas:** tarefa em segundo plano (pitchfork) testa conexão, disponibilidade dos volumes e leitura de cada máquina Store; máquinas que falham repetidamente têm seus volumes marcados como somente leitura. Casos graves usam bulk sync a partir de réplica (algumas vezes por mês, horas de recuperação, limitadas pela placa de rede).
- **Escrita em lote:** discos preferem escritas sequenciais grandes; usuários enviam álbuns inteiros, então fotos do álbum são agrupadas.

## Resultados

Do paper:

- Cada terabyte utilizável custa cerca de 28% menos e processa cerca de 4 vezes mais leituras por segundo que um terabyte equivalente em NAS.
- Meta de projeto cumprida em geral: no máximo uma operação de disco por leitura (o paper ressalva que casos de borda, como foto cruzando extensão ou faixa RAID, podem exigir mais, e que preparou o sistema para torná-los raros).
- Tráfego diário (tabela do paper): cerca de 120 milhões de fotos enviadas; cerca de 1,44 bilhão de fotos gravadas no Haystack (12 vezes, por 4 tamanhos em 3 locais); 80 a 100 bilhões de fotos vistas por dia; cerca de 10 bilhões de leituras no Haystack, isto é, o Haystack responde por cerca de 10% dos pedidos que chegam da CDN.
- Hit rate do Cache interno de cerca de 80% (fotos recentes de máquinas com escrita).
- Eles dizem que a simplicidade permitiu pôr o sistema em produção em alguns meses, em vez de anos.

O post de blog de 2009 do mesmo grupo, com números anteriores: mais de 15 bilhões de fotos enviadas, 60 bilhões de imagens, 1,5 PB, 220 milhões de fotos novas por semana (25 TB) e 550 mil imagens por segundo no pico.

## Lição reaproveitável

Padrão: **agrupar objetos pequenos em arquivos grandes append-only e manter o índice mínimo em memória** (log-structured object store).

1. Meça onde vão as operações de disco. Aqui eram metadados, não dados. Cache sobre o desenho errado não resolve a cauda longa.
2. Reduza o metadado por objeto até caber na RAM (10 bytes contra centenas), e o custo de leitura vira uma operação de disco.
3. Separe camadas por temperatura: CDN e cache para o topo da popularidade, armazenamento otimizado para a cauda.
4. Escrita append-only simplifica: sem sobrescrita, a consistência é de ordem (maior offset vence), a compactação roda online e a recuperação lê o próprio log.

**Quando aplicar:** milhões ou bilhões de objetos pequenos imutáveis, leitura muito maior que escrita, deleção rara, acesso por id conhecido.

**Quando não aplicar:** poucos objetos grandes (um object store gerenciado resolve), necessidade de listar, buscar ou editar metadados ricos, ou equipe sem capacidade de operar armazenamento próprio. O paper deixa claro que o desenho serve à carga de fotos. Com o crescimento, o próprio Facebook isolou os dados "mornos" em outro sistema, o f4, segundo o resumo do paper OSDI 2014; o Haystack seguia como armazenamento do que é quente.

## Como usar numa entrevista

Cite em: "projete armazenamento de fotos/arquivos", "projete um Instagram ou Dropbox simplificado", "por que não guardar milhões de arquivos pequenos direto no filesystem", e qualquer pergunta sobre gargalo de metadados.

Frase pronta: "Um arquivo por foto parece natural, mas o Facebook mediu que o custo estava nos metadados: com NFS eram 3 operações de disco por foto, até mais de 10 com diretórios grandes. Então eu empacoto milhões de fotos em volumes de cerca de 100 GB em modo append, e guardo em memória só um índice de uns 10 bytes por foto com offset e tamanho; a leitura vira no máximo uma operação de disco. A CDN e um cache interno tratam as fotos quentes."

Aprofundamentos que o entrevistador pode puxar: como apagar e reaproveitar espaço (flag e compactação); como reiniciar rápido (índice em disco e needles órfãos); como replicar (escrita em todos os volumes físicos do volume lógico); como dividir tráfego entre CDN, cache e armazenamento (**inferência**: o roteamento é feito pelo Directory, conforme o paper).

## Ligações com o Atlas

- [Armazenamento de arquivos e metadados](../../assuntos/componentes-comuns-de-produto/02-armazenamento-de-arquivos-e-metadados.md): separar o blob do metadado de aplicação.
- [Entrega e ciclo de vida de arquivos](../../assuntos/componentes-comuns-de-produto/05-entrega-e-ciclo-de-vida-de-arquivos.md): CDN, cache e expiração de arquivos.
- [Armazenamento interno e motores](../../assuntos/banco-de-dados/08-armazenamento-interno-e-motores.md): estruturas append-only, índices em memória e compactação.
- [CDN](../../assuntos/escalabilidade-e-performance/22-cdn.md): o papel da CDN e seu limite diante da cauda longa.
- [Custo de armazenamento e de dados](../../assuntos/custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados.md): custo por terabyte útil e fator de replicação.
- [Hash consistente e distribuição de chaves](../../assuntos/escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves.md): distribuição de chaves por servidor (o Cache do Haystack é uma tabela hash distribuída).
- Perguntas relacionadas: [Armazenamento de arquivos](../system-design/09-armazenamento-de-arquivos.md), [CDN](../system-design/24-cdn.md).

## Referências

**Artigos/papers**
- Doug Beaver et al., *Finding a Needle in Haystack: Facebook's Photo Storage*, OSDI 2010 — https://www.usenix.org/legacy/event/osdi10/tech/full_papers/Beaver.pdf — embasa: escala, NFS (10 e 3 operações de disco), arquitetura Store/Directory/Cache, needles, índice, 10 bytes por foto, 28% e 4x, tráfego diário (fonte primária da empresa)
- Subramanian Muralidhar et al., *f4: Facebook's Warm BLOB Storage System*, OSDI 2014, página da sessão — https://www.usenix.org/conference/osdi14/technical-sessions/presentation/muralidhar — embasa: o Haystack permaneceu como armazenamento tradicional e os BLOBs mornos foram movidos ao f4 (só o resumo foi lido)

**Blogs**
- Peter Vajgel, *Needle in a haystack: efficient storage of billions of photos*, Engineering at Meta, 30/04/2009 — https://engineering.fb.com/2009/04/30/core-infra/needle-in-a-haystack-efficient-storage-of-billions-of-photos/ — embasa: números de 2009 (15 bilhões de fotos, 1,5 PB, 220 milhões por semana, 550 mil imagens/s) e a descrição de store log-structured (fonte primária da empresa)
