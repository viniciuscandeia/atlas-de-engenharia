---
categoria: casos-reais
slug: linkedin-reactions-modelo-ator-objeto-verbo-cache
titulo: "LinkedIn: reações (likes) com modelo ator-objeto-verbo e cache para posts virais"
empresa: "LinkedIn"
ano: 2019
dificuldade: pleno
frequencia: media
atlas: [banco-de-dados/07-padroes-de-modelagem-recorrentes, banco-de-dados/20-modelagem-nao-relacional, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao]
---

# LinkedIn: reações (likes) com modelo ator-objeto-verbo e cache para posts virais

## Contexto e escala

O LinkedIn é uma rede social profissional. Em abril de 2019, Allison Yamamoto publicou no blog de engenharia da empresa como a equipe construiu as Reactions: a evolução do botão "curtir" para um conjunto de reações.

Números do post: 27 equipes de desenvolvimento tinham algum interesse nos "likes"; o fluxo de likes passava por vários serviços, dezenas de repositórios de código e múltiplos aplicativos; as reações foram lançadas em 11 páginas (feed, busca, artigos e outras). O post não traz volume de requisições, latência nem capacidade de armazenamento, e não nomeia o banco nem o cache usados: fala apenas em "um novo banco de dados", "um novo serviço" e em um cache em memória.

## O problema

Havia dois problemas entrelaçados, um de modelo e outro de carga.

1. **Cada equipe tinha o seu "like".** O botão de curtir existia em várias implementações inconsistentes, com contagens que podiam divergir entre feed, notificações e a própria publicação. Trocar o like por um conjunto de reações obrigava a mexer em todas elas ao mesmo tempo.
2. **A carga é muito desigual.** O post afirma que o tráfego de likes é muito concentrado: um pequeno conjunto de posts virais responde por grande parte das leituras e escritas. Os novos formatos de dados mudaram os padrões de leitura e escrita, e só colocar mais hardware não absorvia os picos sem piorar a experiência.

## Por que a solução óbvia falhou

A solução óbvia para "mais tipos de reação" seria deixar cada equipe adicionar o seu próprio tipo na sua própria implementação, ou criar tipos de reação sob demanda (inclusive temporários, para campanhas). O post rejeita explicitamente os tipos pontuais e temporários: cada novo tipo exigiria suporte contínuo em modelos de relevância, analytics e sistemas de design. Ou seja, o custo de um tipo novo se espalha por muitas equipes, então o conjunto precisa ser pequeno, fixo e decidido de forma central.

Para a carga, a solução óbvia seria apenas ler tudo do armazenamento e escalar o hardware. O post diz que isso não bastava para os picos de posts populares, o que leva à segunda peça da solução: servir os posts populares da memória.

## Solução recomendada

O que o LinkedIn fez, em quatro decisões.

**1. Modelo ator-objeto-verbo.** Uma reação é um fato com três componentes:

- **Ator**: quem reagiu (um membro, mas também uma empresa, escola ou outro tipo de ator).
- **Objeto**: aquilo a que se reagiu (hoje posts e artigos; o post cita comentários, mensagens e vagas como candidatos futuros).
- **Verbo**: qual reação, dentro de um conjunto fixo de 10 tipos predefinidos. A interface mostra 5 deles, o que permite testar subconjuntos diferentes sem mudar o modelo.

**2. Experimentar antes de lançar.** O conjunto foi definido com estudos com usuários antes do lançamento do produto.

**3. Migração gradual dos likes antigos.** Os likes existentes foram copiados do serviço antigo para o novo banco de reações, como um tipo de reação; os objetos antigos de like continuaram suportados enquanto os clientes migravam. Migrar o tráfego de likes era pré-requisito do lançamento.

**4. Cache em memória para posts populares.** Uma camada de cache mantém os posts populares em memória, de modo que as requisições são atendidas sem ir ao disco, o que melhora a vazão de leitura justamente onde o tráfego se concentra.

No cliente web, o post também descreve a padronização da interface num componente único, dividido em dois pacotes: um para criar reações (botão e menu) e outro para contagens e lista de quem reagiu, para que equipes parceiras reutilizem a criação e montem sua própria visualização.

```mermaid
flowchart LR
    subgraph Cliente
      B[Botão e menu de reações\npacote de criação]
      L[Contagens e lista de reações\npacote de consumo]
    end
    B -->|ator, objeto, verbo| S[Serviço de reações]
    S --> D[(Novo banco de reações)]
    L -->|leitura| C{Post popular\nem cache?}
    C -->|sim| M[Cache em memória]
    C -->|não| D
    O[(Serviço antigo de likes)] -. cópia dos likes\ncomo um tipo de reação .-> D
```

O desenho acima é uma síntese do que o post descreve; o post não mostra a topologia exata nem como o cache é invalidado. A política de invalidação é uma lacuna da fonte: qualquer afirmação sobre ela seria **inferência**.

## Resultados

O post não traz ganhos medidos: não há números de latência, vazão ou taxa de acerto do cache. O que a fonte registra são resultados de entrega: reações em 11 páginas, um conjunto fixo de 10 tipos, componente padronizado no desktop e contagens consistentes entre feed, notificações e posts como alinhamento entre equipes. Para um ganho de cache medido de outra empresa, veja o caso do Instagram com memcache lease (rotulado como outra empresa, não como resultado do LinkedIn).

## Lição reaproveitável

Padrão: **modelo genérico de interação (ator, objeto, verbo) com vocabulário fechado, migração por coexistência e cache para a cauda quente**.

1. Quando vários times implementam "a mesma coisa" com pequenas variações, modele a relação genérica (quem fez, sobre o quê, qual ação) em vez de uma tabela por funcionalidade. Novos objetos (comentários, mensagens) e novos atores entram sem esquema novo.
2. Feche o vocabulário (verbos) e centralize a decisão sobre tipos novos: o custo de cada tipo se espalha por modelos, analytics e design.
3. Migre copiando o legado para o novo armazenamento e mantendo o antigo suportado até os clientes migrarem, em vez de trocar tudo de uma vez.
4. Se a carga é muito concentrada em poucos itens, cache em memória para esses itens vale mais que mais hardware uniforme. O problema da chave quente tem outras defesas, como a replicação de chaves muito requisitadas em vários servidores de cache (descrita no paper do Facebook para um caso de taxa de requisição muito acima da capacidade de um servidor).

**Quando aplicar:** várias equipes ou telas expõem a mesma interação; o vocabulário de ações é pequeno e estável; leituras concentradas em poucos itens.

**Quando não aplicar:** um modelo genérico perde o esquema forte (restrições específicas por tipo de objeto), e consultas muito particulares ficam mais difíceis; se só há um objeto e uma tela, a tabela dedicada é mais simples. Vocabulário aberto (qualquer emoji, como em apps de chat) exige outro desenho.

## Como usar numa entrevista

Cite em: "projete curtidas/reações" (como o modelo de dados muda quando há vários tipos), "como migrar uma funcionalidade usada por dezenas de times sem parar tudo", "como lidar com posts virais" e "o que pôr em cache".

Frase pronta: "Eu modelaria a reação como ator, objeto e verbo, com um conjunto fixo de tipos, como o LinkedIn fez nas Reactions: assim posts, artigos e depois comentários usam o mesmo serviço. A migração dos likes antigos é por cópia e coexistência, e para posts virais, que concentram o tráfego, uso cache em memória e não só mais hardware."

Aprofundamentos prováveis: chave única (ator, objeto) para que cada ator tenha uma reação por objeto, trocando o verbo em vez de duplicar; como contar por tipo sem varrer tudo (contador denormalizado, como no caso do Instagram); invalidação do cache do post popular.

## Ligações com o Atlas

- [Padrões de modelagem recorrentes](../../assuntos/banco-de-dados/07-padroes-de-modelagem-recorrentes.md): relações genéricas entre entidades e seus custos.
- [Modelagem não relacional](../../assuntos/banco-de-dados/20-modelagem-nao-relacional.md): quando um modelo flexível de chave e valor compensa o esquema rígido.
- [Compatibilidade e evolução de schema](../../assuntos/apis-e-contratos/14-compatibilidade-e-evolucao-de-schema.md): manter o formato antigo de like suportado enquanto os clientes migram.
- [Coexistência e migração de dados do legado](../../assuntos/integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado.md): copiar likes antigos para o novo banco sem parar o legado.
- [Migrations sem downtime coordenadas com a implantação](../../assuntos/entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao.md): a mesma disciplina de migração gradual.
- [Fundamentos e camadas de cache](../../assuntos/escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache.md): cache em memória na frente do armazenamento.
- [Stampede e modos de falha de cache](../../assuntos/escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache.md): o risco de chave quente quando o cache expira ou é invalidado.
- Perguntas relacionadas: [Comentários e curtidas ao vivo](../system-design/28-comentarios-e-curtidas-ao-vivo.md), [Cache distribuído](../system-design/13-cache-distribuido.md).

## Referências

**Artigos/papers**
- Rajesh Nishtala et al., *Scaling Memcache at Facebook*, NSDI 2013, seção 4 — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf — embasa: replicação de uma categoria de chaves dentro de um pool quando a taxa de requisição excede um servidor (exemplo de outra empresa, citado só como alternativa para chave quente)
- Lisa Guo (Instagram), *Scaling Instagram Infrastructure*, QCon SF 2016, slides — https://qconsf.com/sf2016/system/files/presentation-slides/scaling_instagram_infrastructure_-_qcon_sf_2016.pdf — embasa: o exemplo de outra empresa citado nos resultados (contagem de likes denormalizada e invalidação de chave quente com thundering herd)

**Blogs**
- Allison Yamamoto (LinkedIn Engineering), *Engineering LinkedIn Reactions*, abril de 2019 — https://www.linkedin.com/blog/engineering/member-customer-experience/engineering-linkedin-reactions — embasa: 27 equipes, modelo ator-objeto-verbo, 10 tipos fixos (5 exibidos), migração dos likes, tráfego concentrado em posts virais, cache em memória, 11 páginas, componente padronizado (fonte primária da empresa)
