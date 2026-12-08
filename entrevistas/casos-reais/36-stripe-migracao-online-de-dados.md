---
categoria: casos-reais
slug: stripe-migracao-online-de-dados
titulo: "Migrações online no Stripe com dual-write"
empresa: "Stripe"
ano: 2017
dificuldade: senior
frequencia: alta
atlas: [entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/07-feature-flags, integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado, integracao-e-legado/15-strangler-fig, banco-de-dados/15-migrations-de-schema]
---

# Migrações online no Stripe com dual-write

## Contexto e escala

O Stripe, plataforma de pagamentos, publicou em 2 de fevereiro de 2017 (Jacqueline Xu) como migrou, sem parada, a tabela de assinaturas (Subscriptions, do produto Billing). A fonte fala em "centenas de milhões" de objetos Subscription. A empresa faz toda atualização de infraestrutura online, sem janelas de manutenção, porque empresas transacionam o tempo todo. O Stripe Billing atende recorrência com múltiplas assinaturas, trials, cupons e faturas.

## O problema

No início cada Customer tinha no máximo uma assinatura, guardada dentro do registro do cliente (`Customer.subscription`). Depois, clientes passaram a querer várias assinaturas, e o campo virou um array (`Customer.subscriptions`). Com novas funcionalidades isso ficou problemático: qualquer mudança numa assinatura exigia atualizar o registro inteiro do Customer e consultas por assinaturas varriam objetos de cliente. A decisão foi mover as assinaturas ativas para uma tabela própria.

A mudança é perigosa por três razões citadas: **escala** (a fonte ilustra: a 1 segundo por objeto, 100 milhões de objetos levariam mais de 3 anos em sequência; conta conferida: 10^8 s ÷ 31,5 milhões de s/ano ≈ 3,2 anos), **disponibilidade** (não dá para pausar o serviço) e **exatidão** (o campo é usado em milhares de linhas de código de vários serviços, e mudar tudo de uma vez deixaria casos de borda escapar).

## Por que a solução óbvia falhou

A solução óbvia é a migração "big bang": criar a tabela, copiar tudo, trocar o código de uma vez e desligar o antigo. Falha porque:

- copiar em sequência ou com consultas pesadas ao banco de produção custa tempo e carga que a base não aguenta;
- trocar milhares de linhas de uma vez quase garante esquecer um caminho de código, e um dado inconsistente em dinheiro é incidente grave;
- não há como parar o tráfego durante a cópia nem voltar atrás com segurança.

O texto também diz que mesmo achar os objetos a migrar por consulta é a parte mais cara do backfill em banco vivo, então varrer a produção a cada passo foi descartado.

## Solução recomendada

O Stripe aplicou o padrão de **dual writing em quatro fases**, sempre em passos pequenos (nunca mais que algumas centenas de linhas de código por mudança) e com observabilidade:

1. **Escrita dupla.** Novas assinaturas são gravadas na tabela de Customers e na nova tabela de Subscriptions. O percentual de objetos duplicados sobe aos poucos, olhando métricas de produção. Objetos antigos são copiados de forma preguiçosa, a cada atualização, e o restante por **backfill**. Para achar o que falta sem sobrecarregar a produção, os snapshots do banco ficam disponíveis num cluster Hadoop e um job Scalding (MapReduce) lista os IDs a copiar; uma frota de processos em paralelo faz a cópia; o job roda de novo no fim para confirmar que não falta nada.
2. **Troca dos caminhos de leitura.** Usa-se o Scientist (biblioteca Ruby do GitHub) para ler das duas tabelas, devolver sempre o resultado antigo e alertar quando divergem; erros no caminho experimental não afetam a aplicação. Só depois de tudo conferir, as leituras passam à tabela nova.
3. **Troca dos caminhos de escrita.** Inverte-se a ordem: grava-se primeiro na tabela nova e arquiva-se na antiga, mantendo as duas consistentes a cada passo, com mais experimentos Scientist. Para garantir que ninguém use mais o array antigo, o acesso a `customer.subscriptions` passa a lançar erro.
4. **Remoção do antigo.** Para de escrever na tabela antiga (a nova vira fonte da verdade); o array some dos Customers de modo preguiçoso (esvaziado ao carregar) e um último job Scalding e uma migração limpam o que sobrou.

```mermaid
flowchart TD
    F1["Fase 1: escrever nas duas tabelas<br/>+ backfill offline (snapshot -> Hadoop/Scalding -> cópia paralela)"] --> F2
    F2["Fase 2: ler das duas com Scientist<br/>resultado antigo prevalece; divergência vira alerta"] -->|sem divergência| F2b["Leituras passam à tabela nova"]
    F2b --> F3["Fase 3: escrever primeiro na nova, arquivar na antiga<br/>acesso ao campo antigo lança erro"]
    F3 --> F4["Fase 4: parar de escrever na antiga<br/>limpar o array e os restos com job final"]
    F2 -.divergência.-> FIX[Corrige o caminho de código e repete]
    F3 -.divergência.-> FIX
```

## Resultados

- A fonte relata a conclusão da migração **sem downtime** e sem perda de consistência de dados, mas **não traz números** (duração total, taxa de divergências achadas, carga adicional na base). Ela cita que a abordagem foi reaproveitada em "muitas migrações online" no Stripe.
- Princípios que a fonte aponta como o que tornou a migração segura: quatro fases, processamento offline com Hadoop, mudanças incrementais e totalmente observáveis.

## Lição reaproveitável

Padrão: **expandir, migrar e contrair** com um período de coexistência verificada: duas fontes sincronizadas, comparação em produção antes de cada virada e remoção só quando nada mais usa o dado antigo. Cada fase é reversível porque a outra tabela continua correta.

**Quando aplicar:** mudar modelo de dados de tabela central, com muitos leitores e escritores, sem janela de parada; qualquer troca de fonte da verdade (de tabela, de banco, de serviço).

**Quando não aplicar:** tabelas pequenas ou internas, em que um `ALTER` curto com janela é aceitável, e mudanças puramente aditivas (nova coluna opcional), em que as quatro fases são excesso. A escrita dupla tem seus próprios riscos (**inferência**: sem transação entre as duas tabelas, uma falha entre as duas gravações deixa divergência; o post resolve isso com comparação e backfill de reconciliação, e não detalha o tratamento de falha parcial).

## Como usar numa entrevista

Cite em: "migre um schema ou serviço sem downtime", "troque de banco em produção", "como validar que a migração está correta", "strangler/expand-contract" e "como lidar com backfill de bilhões de linhas".

Frase pronta: "Eu faria como o Stripe fez com as assinaturas: escrita dupla, backfill offline a partir de snapshots para não sobrecarregar a produção, leitura comparada nas duas fontes com um experimento tipo Scientist até zerar divergências, depois inverter a escrita e só então apagar o dado antigo. Cada passo pequeno e reversível."

Aprofundamentos: como o backfill lida com escritas concorrentes; o que fazer quando o experimento mostra divergência; custo de leitura dupla; ordem entre deploy de código e mudança de schema.

## Ligações com o Atlas

- [Migrations sem downtime coordenadas com a implantação](../../assuntos/entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao.md): a sequência expandir, migrar e contrair.
- [Entrega progressiva e verificação pós-implantação](../../assuntos/entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao.md): ramp-up gradual e comparação em produção.
- [Feature flags](../../assuntos/entrega-continua/07-feature-flags.md): percentuais de duplicação e leitura controlados por chave.
- [Coexistência e migração de dados do legado](../../assuntos/integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado.md): duas fontes convivendo e reconciliação.
- [Strangler Fig](../../assuntos/integracao-e-legado/15-strangler-fig.md): troca incremental de um modelo antigo por um novo.
- [Migrations e evolução de schema](../../assuntos/banco-de-dados/15-migrations-de-schema.md): backfill em lotes e tabela sombra.
- Pergunta relacionada: [Migração de banco travou a tabela](../incidentes/17-migracao-de-banco-travou-tabela.md).

## Referências

**Blogs**
- Jacqueline Xu (Stripe), *Online migrations at scale*, 2017 — https://stripe.com/blog/online-migrations — embasa: escala, as quatro fases, backfill com Hadoop e Scalding, uso do Scientist e remoção do dado antigo (fonte primária da empresa)
- GitHub, *Scientist: Measure Twice, Cut Once* — https://github.blog/engineering/infrastructure/scientist/ — embasa: origem da biblioteca Scientist usada nas fases de leitura e escrita (fonte primária de outra empresa, citada pelo Stripe)

**Sites/guias de referência**
- GitHub, *Scientist* (README) — https://raw.githubusercontent.com/github/scientist/main/README.md — embasa: o que o Scientist faz (executa controle e candidato, devolve sempre o controle, compara resultados, registra exceções do candidato)
