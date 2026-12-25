---
assunto: entrega-continua
topico: migrations-sem-downtime-coordenadas-com-a-implantacao
resumo: "Ordem de implantação entre mudanças de schema e versões da aplicação: expandir, migrar e contrair distribuídos em várias implantações, o que cada versão pode supor sobre o schema, escrita dupla e troca de leitura controladas por flags, onde a migration roda no pipeline e como adiar o ponto sem volta."
quando_ler: "ao planejar uma mudança de schema incompatível (renomear, dividir, trocar tipo, remover), ao decidir onde a migration roda no pipeline, ou quando vários serviços ou times leem o mesmo banco"
relacionados: [entrega-continua/04-pipeline-de-implantacao, entrega-continua/07-feature-flags, entrega-continua/08-estrategias-de-implantacao, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/10-compatibilidade-entre-versoes-durante-a-implantacao, entrega-continua/12-rollback-e-roll-forward, banco-de-dados/15-migrations-de-schema, banco-de-dados/23-cdc-captura-de-mudancas, apis-e-contratos]
---
# Migrations sem downtime coordenadas com a implantação

## Conceitos

**Problema.** Schema e aplicação não mudam de forma atômica. Durante qualquer implantação existe uma janela em que versões diferentes da aplicação (ou de vários serviços) falam com o mesmo banco, e o banco está em um único estado de schema. Toda mudança de schema precisa, portanto, ser **compatível nos dois sentidos com as versões da aplicação que podem estar rodando naquele instante**. Quando a mudança desejada não é compatível, ela é decomposta em várias mudanças compatíveis, cada uma implantada e validada separadamente.

**Este tópico trata da ordem e da coordenação** entre schema e aplicação. A mecânica de cada passo (DDL online, backfill em lotes, travas, tabela sombra) está em [banco-de-dados/15](../banco-de-dados/15-migrations-de-schema.md); captura de mudanças e replicação em [banco-de-dados/23](../banco-de-dados/23-cdc-captura-de-mudancas.md); compatibilidade de eventos e APIs em [apis-e-contratos](../apis-e-contratos/); a compatibilidade entre versões da aplicação em geral em [10](./10-compatibilidade-entre-versoes-durante-a-implantacao.md); rollback em geral em [12](./12-rollback-e-roll-forward.md).

**Mudança paralela (expandir, migrar, contrair).** Padrão para mudar uma interface de modo incompatível sem quebrar clientes:

1. **Expandir**: acrescentar a estrutura nova ao lado da antiga, sem alterar o que existe.
2. **Migrar**: mover os clientes (e os dados) da estrutura antiga para a nova, de forma incremental.
3. **Contrair**: remover a estrutura antiga quando ninguém mais a usa.

Aplicado a banco, "clientes" são todas as versões de todos os programas que leem ou escrevem a estrutura, incluindo jobs, relatórios e ferramentas de análise. A maior parte das refatorações de banco segue esse padrão; o período entre o schema original e o final é a **fase de transição**.

**Fases de uma mudança incompatível, vistas como implantações.** Cada linha é uma implantação independente, com verificação própria antes da seguinte:

| # | Implantação | O que contém | Versão da aplicação que roda depois | Reversível? |
|---|---|---|---|---|
| 1 | Expandir schema | Apenas adições: coluna/tabela nova anulável ou com valor padrão, índice novo | Versão atual, que ignora o que não conhece | Sim (remover a adição) |
| 2 | Aplicação com escrita dupla | Passa a gravar na estrutura antiga **e** na nova; leitura continua na antiga | V2 | Sim: voltar para a versão atual, que ainda funciona; ao refazer, a fase 3 recomeça do início |
| 3 | Migrar dados | Com a escrita dupla em 100%: preencher a estrutura nova com o histórico, reparar divergências e verificar equivalência | V2 | Sim: dado antigo intacto |
| 4 | Troca de leitura | Aplicação lê da estrutura nova; escrita dupla continua | V3 | Sim, enquanto a escrita dupla mantém a antiga atualizada; a leitura volta antes de a escrita dupla ser desligada |
| 5 | Parar de escrever na antiga | Aplicação grava só na nova | V4 | **Parcial**: voltar para V3 deixa a antiga defasada |
| 6 | Contrair schema | Remover estrutura antiga | V4 | **Não**: ponto sem volta |

Mudanças puramente aditivas (tabela nova, coluna anulável) dispensam o padrão completo: schema antes, aplicação depois. Remoções puras seguem o caminho inverso: aplicação deixa de usar, depois o schema remove.

**Duas ordens básicas.**

- **Schema primeiro** (aditivo): o schema novo precisa ser compatível com a versão da aplicação em produção. A aplicação nova já nasce usando o schema novo.
- **Schema por último** (destrutivo): a aplicação nova precisa funcionar com o schema antigo e com o novo; só depois que nenhuma versão antiga existe o schema perde a estrutura antiga.

Mudanças que misturam as duas ordens (renomear, dividir) intercalam schema e aplicação na sequência da tabela acima.

**Duas fases em protocolos de dados (preparar e ativar).** O mesmo raciocínio vale para qualquer formato que a aplicação grava: (a) a versão **prepara**: lê os dois formatos, mas continua escrevendo o antigo; (b) a versão **ativa**: passa a escrever o novo. Voltar da ativação para a preparação é seguro; voltar para antes da preparação não é, porque a versão antiga não lê o novo formato. Entre preparar e ativar vem um período de observação longo (tipicamente dias), até haver confiança de que não será preciso voltar para antes da preparação. Só depois de reescrever todos os dados antigos é seguro remover a leitura do formato antigo.

**Onde a migration roda.** Há dois acoplamentos possíveis:

- **Acoplada**: a migration roda no início da própria aplicação, ou como passo do mesmo job que troca a versão. Simples, mas liga o risco do schema ao da versão, executa de forma concorrente em várias instâncias, prende a inicialização a operações demoradas e impede reverter uma sem a outra.
- **Desacoplada**: a migration é uma etapa própria do pipeline, com artefato, aprovação e execução próprios, disparada antes ou depois da troca de versão conforme a fase. Mais componentes, mas cada mudança tem risco, janela e rollback independentes.

A posição dominante nas fontes é desacoplar. O acoplamento só é aceitável para mudanças aditivas e rápidas, em sistemas com uma única instância ou um único consumidor do banco.

**Migration como artefato.** Cada mudança de schema é um script numerado, pequeno, imutável depois de publicado, versionado junto do código que depende dela. Cada banco guarda um histórico do que foi aplicado. O pipeline aplica as migrations pendentes na ordem; nenhum ambiente recebe DDL manual. O mesmo artefato de migration percorre todos os ambientes, como qualquer artefato promovido (ver [05](./05-versionamento-e-gestao-de-artefatos.md)).

## Regras

1. **DEVE** decompor toda mudança de schema incompatível em implantações separadas, cada uma compatível nos dois sentidos com as versões da aplicação que podem coexistir. Porque: o schema não muda atomicamente com a aplicação, e sempre existe uma janela com versões misturadas.
2. **DEVE** separar o ciclo de vida da migration do ciclo de vida da versão da aplicação (artefato, execução e aprovação próprios). Porque: acoplar liga o risco, trava a inicialização e impede reverter uma sem a outra.
3. **DEVE** aplicar mudanças aditivas antes da aplicação que as usa e mudanças destrutivas somente depois que nenhuma versão em execução ou reversível as usa. Porque: essa é a única ordem em que a versão antiga e a nova funcionam em todos os instantes.
4. **DEVE** garantir que a versão de aplicação em produção ignora colunas, tabelas e valores que desconhece (leitura tolerante: nomear colunas, nunca depender de posição ou de `select *` com mapeamento posicional). Porque: sem isso, uma adição inofensiva derruba a versão antiga.
5. **DEVE** tornar a aplicação compatível com o schema novo **antes** de aplicar o schema novo, quando a mudança exigir compatibilidade prévia (por exemplo, a versão atual precisa tolerar a coluna anulável nova ou parar de depender de uma restrição). Porque: a versão corrente é quem enfrenta o schema novo primeiro.
6. **DEVE** manter cada migration pequena, imutável após publicação e versionada no mesmo repositório do código que depende dela. Porque: migration editada depois de aplicada diverge entre ambientes e destrói a rastreabilidade.
7. **DEVE** exigir que o histórico de aplicação seja registrado em cada banco e que o pipeline recuse implantar uma versão cuja migration exigida não esteja aplicada. Porque: aplicação sem o schema que espera falha em produção.
8. **DEVE** verificar a equivalência entre estrutura antiga e nova (reconciliação dos dados migrados e comparação das leituras) antes de trocar a leitura. O critério é zero **divergências**, não zero nulos: linha preenchida e depois alterada por escritor sem escrita dupla não é nula e está vencida. Porque: a troca de leitura é o último ponto com validação sem impacto para o usuário.
9. **DEVE** concluir 100% de cada fase de implantação (todas as instâncias na nova versão, verificado) antes de iniciar a seguinte. Porque: ferramenta que declara sucesso com parte da frota atrasada deixa uma instância na versão antiga quando a fase seguinte quebra o que ela supõe.
10. **DEVE** ter um responsável nomeado pela fase de contração, com prazo, ticket e marcação no código das estruturas deprecadas. Porque: contração esquecida deixa o sistema em estado pior que o inicial, com duas estruturas e dupla manutenção indefinidamente.
11. **DEVE** adiar o ponto sem volta (remoção física de dados e estruturas) pelo período em que ainda se espera reverter a aplicação, e antes dele tornar a estrutura antiga inacessível, mas não apagada. Porque: o passo de remoção é a única etapa que impede voltar sem perda de dados.
12. **DEVERIA** controlar escrita dupla, troca de leitura e troca de escrita por flags de configuração em runtime, independentes da implantação (ver [07](./07-feature-flags.md)). O percentual gradual serve à troca de **leitura**. A **escrita dupla** é ligada por inteiro, com 100% da frota na versão que a conhece; o caminho sem ela **DEVE** anular as colunas novas ao gravar a antiga. Se a escrita dupla for desligada ou a versão revertida, a leitura volta antes à estrutura antiga, e backfill e reparo recomeçam do zero quando ela for religada. Porque: ligar e desligar a fase é imediato e não exige nova versão nem reverter; mas, em percentual, a mesma linha alterna entre escritas com e sem a cópia nova, e a cópia fica vencida sem ser nula.
13. **DEVERIA** disparar a migration por pipeline com permissão própria, por pessoa ou automação identificada, nunca a partir de cada instância da aplicação. Porque: execução por instância concorre consigo mesma e sem rastro de quem aplicou.
14. **DEVERIA** executar backfill como processo separado, retomável e limitado em taxa, fora do caminho de implantação, iniciado só com a escrita dupla em 100% das instâncias e das escritas, (mecânica do backfill em [banco-de-dados/15](../banco-de-dados/15-migrations-de-schema.md), regras 26 e 38) e seguido de reparo das divergências (etapa 3 do exemplo). Porque: migração de dados longa não pode bloquear nem atrasar a troca de versão.
15. **DEVERIA** testar a sequência completa avançar-e-voltar em ambiente com mais de uma instância, mesma ordem de implantação e mesma configuração de produção, com tráfego contínuo (metade da frota na nova versão, frota inteira, depois reversão total). Porque: ambiente de instância única torna toda implantação atômica e esconde a coexistência de versões.
16. **DEVERIA** usar, durante a transição, uma camada de compatibilidade no banco (visão com o nome antigo, gatilho que sincroniza as duas estruturas) quando há consumidores que não controlamos. Porque: permite que cada consumidor migre no próprio ritmo.
17. **DEVERIA** fazer o acesso ao campo antigo falhar de forma explícita (erro, coluna invisível ou renomeada) antes de apagá-lo. Porque: acha código esquecido sem perder dado.
18. **EVITAR** migration que reescreve a tabela inteira dentro da janela de implantação. Porque: trava, estende a janela e acopla o tempo da implantação ao tamanho dos dados.
19. **EVITAR** reverter o schema como mecanismo normal de rollback da aplicação. Porque: desfazer DDL destrutivo perde dado escrito depois; o caminho seguro é manter o schema compatível com a versão anterior da aplicação.
20. **EVITAR** que um serviço escreva em estrutura que outro serviço possui sem acordo explícito sobre fases. Porque: a fase de contração de um quebra o outro.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A mudança é só adição (tabela, coluna anulável ou com padrão) | Schema antes da aplicação, sem padrão completo | Siga a sequência expandir-migrar-contrair |
| Renomear, dividir, mesclar, trocar tipo ou semântica | Sequência completa de 6 implantações, escrita dupla e troca de leitura | Se o dado é pequeno e pode haver janela curta de manutenção, avaliar mudança atômica com aviso |
| Remover coluna ou tabela | Primeiro a aplicação deixa de usar; depois tornar inacessível; só depois apagar | Nunca apagar junto com a versão que para de usar |
| Migration curta, aditiva, um único consumidor | Pode ir no mesmo pipeline, como passo anterior à troca de versão | Etapa separada com aprovação própria |
| Migration longa, destrutiva ou com vários consumidores | Etapa desacoplada e disparada separadamente | Nunca acoplar à inicialização da aplicação |
| Migration roda antes da troca de versão | A versão atual precisa tolerar o schema novo (regras 3 e 5) | Rodar depois, se a versão nova for compatível com o schema antigo (schema por último) |
| Migration roda depois da troca de versão | Só estruturas que a versão em produção não usa mais | Rodar antes, se for aditiva |
| Dados precisam ser copiados | Backfill separado, retomável; verificar por reconciliação | Cópia preguiçosa ao atualizar + varredura final |
| Há flag disponível para controlar a fase | Flag por fase; percentual só na leitura nova. Escrita dupla e fim da escrita antiga mudam por inteiro | Implantação por fase (uma versão por fase), com observação entre elas |
| Vários serviços leem o mesmo banco | Um dono por estrutura; cada consumidor migra por versão; contração só após todos confirmarem | Introduzir camada de compatibilidade (visão) enquanto migram |
| A fase seguinte impede voltar para versão anterior | Período de observação (dias) e confirmação de 100% da frota na fase atual | Não avançar |
| Quer reversibilidade máxima | Adiar a contração; manter escrita dupla até a confiança ser total | Aceitar roll-forward como única via (ver [12](./12-rollback-e-roll-forward.md)) |

> Nota (posição minoritária): parte dos autores sustenta que, em sistemas pequenos com um único consumidor, vale a migration acoplada na inicialização pela simplicidade operacional e porque a janela de incompatibilidade é curta. A posição dominante, adotada aqui, desacopla assim que há mais de uma instância concorrente, mais de um consumidor ou migration não trivial.

> Nota (posição minoritária): há quem reverta DDL por script "down" como parte normal do fluxo. As fontes dominantes tratam o "down" como esforço de melhor tentativa; a garantia de reversibilidade vem de manter o schema compatível com a versão anterior da aplicação, não de desfazer o schema.

## Checklist

**Ao planejar**

- [ ] A mudança é aditiva, destrutiva ou mista? Qual a sequência de implantações?
- [ ] Cada implantação da sequência é compatível nos dois sentidos com todas as versões que podem rodar naquele instante?
- [ ] Quais são **todos** os consumidores da estrutura (serviços, jobs, relatórios, ferramentas)? Quem é o dono de cada um?
- [ ] Onde a migration roda (antes, depois ou separada da troca) e quem a dispara?
- [ ] Qual é o primeiro passo sem volta e quando ele ocorre? Existe período de observação definido?
- [ ] Qual flag controla cada fase, quem a muda e qual é o valor padrão seguro?
- [ ] O backfill é retomável, com taxa limitada, e como se verifica a equivalência?
- [ ] Existe ticket e responsável pela contração, com data?
- [ ] Como se testa avanço e volta com mais de uma instância?

**Ao revisar**

- [ ] A migration só adiciona (ou só remove o que ninguém mais usa)?
- [ ] A versão atual em produção tolera o schema que a migration deixará?
- [ ] A versão nova funciona com o schema antes e depois da migration?
- [ ] Leitura é por nome de coluna e ignora o que não conhece?
- [ ] A migration é pequena, numerada, imutável e está no mesmo repositório do código que depende dela?
- [ ] Nenhuma migration longa roda na inicialização de instâncias?
- [ ] Escrita dupla grava as duas estruturas na mesma transação, ou há reconciliação para divergência?
- [ ] A escrita dupla foi ligada por inteiro, e o reparo terminou com zero divergências depois disso (e de novo após qualquer reversão)?
- [ ] A coluna antiga aceita nulo, e comparação e reparo estão desligados, antes de a aplicação parar de gravá-la?
- [ ] A remoção física foi precedida de bloqueio de acesso e de período sem uso?
- [ ] A fase seguinte só inicia após 100% da frota na fase anterior, verificado?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| A aplicação executa migrations ao iniciar, em cada instância | Etapa de pipeline própria, uma execução, com identidade e registro |
| Uma implantação renomeia coluna e troca o código ao mesmo tempo | Sequência expandir-migrar-contrair em várias implantações |
| Versão antiga quebra com erro de coluna desconhecida após migration aditiva | Leitura tolerante; antes da migration, implantar versão que ignora campos extras |
| Contração nunca acontece; duas estruturas convivem por meses | Responsável, ticket, data e marcação de deprecação no código |
| Rollback da aplicação exige restaurar backup | Adiar a contração e manter escrita dupla; reversão de aplicação sem reversão de banco |
| Flag de troca de leitura ligada em 100% sem comparação prévia | Comparar leituras antiga e nova, alertar divergências, ligar gradualmente |
| Escrita dupla sem verificação; as estruturas divergem em silêncio | Reconciliação periódica e alerta por divergência |
| Escrita dupla ligada em percentual, ou religada após reversão, com backfill só de `IS NULL` | Ligar por inteiro; caminho sem escrita dupla anula as colunas novas; refazer backfill e reparo do início |
| Backfill roda dentro da janela da implantação e atrasa a troca | Backfill separado, em lotes, retomável, fora do caminho crítico |
| Implantação "bem-sucedida" com parte da frota na versão anterior | Exigir 100% antes de passar para a fase seguinte |
| Ambiente de teste com uma instância valida a migration | Teste com várias instâncias, com tráfego e a ordem de produção |
| Outro serviço quebra quando um time contrai a estrutura | Mapa de consumidores, aviso antecipado, confirmação de cada consumidor, camada de compatibilidade |
| Migration editada depois de aplicada; ambientes divergem | Migration imutável; correção entra como nova migration |
| DDL manual em produção sem registro | Todo DDL passa pelo pipeline; histórico por banco |
| Schema de produção revertido às pressas apaga dados novos | Avançar com correção (roll-forward) ou reverter só a aplicação |

## Exemplo agnóstico

Objetivo: substituir a coluna `endereco` (texto único) em `cliente` por `logradouro` e `cidade`.

```
-- Implantação 1: schema (expandir). Só adições, compatível com a aplicação atual.
migration 0101: ALTER TABLE cliente ADD COLUMN logradouro TEXT NULL;
                ALTER TABLE cliente ADD COLUMN cidade TEXT NULL;
-- aplicação atual: lê endereco por nome, ignora colunas novas. OK.

-- Implantação 2: aplicação V2 (expandir, lado da aplicação)
gravar(cliente):
    escrever endereco
    se flag("endereco.escrita_dupla"):          -- padrão: desligada
        escrever (logradouro, cidade) = dividir(endereco)   -- mesma transação
    senão:
        escrever (logradouro, cidade) = (NULL, NULL)        -- nunca deixar cópia vencida
ler(cliente): ler endereco                       -- leitura ainda na estrutura antiga
-- com 100% da frota em V2, ligar a flag por inteiro (sem percentual), observando carga e erros.
-- dividir é determinística e nunca devolve logradouro nulo para endereco preenchido.

-- Etapa 3: migrar dados (processo separado, retomável, em lotes por faixa de id)
-- Início: métrica confirma que toda escrita de toda instância grava as duas formas.
backfill: UPDATE cliente SET (logradouro, cidade) = dividir(endereco)
          WHERE id na faixa E endereco IS NOT NULL E logradouro IS NULL
reparo:   UPDATE cliente SET (logradouro, cidade) = dividir(endereco)
          WHERE id na faixa E endereco IS NOT NULL
            E (logradouro, cidade) IS DISTINCT FROM dividir(endereco)
          -- alcança linhas que uma instância V1 alterou preservando a cópia nova
-- Condição e valor saem da linha atual, no comando que grava: escrita concorrente mais nova não é desfeita.
verificar: contagem de linhas divergentes (mesma condição do reparo) deve ser 0
-- Compara com dividir(endereco), não com juntar(logradouro, cidade): a divisão pode perder detalhe do texto.
-- Flag desligada ou V2 revertida: ao religar, backfill e reparo recomeçam da primeira faixa.

-- Implantação 4: aplicação V3 (troca de leitura)
ler(cliente):
    se flag("endereco.leitura_nova"):            -- padrão: desligada
        novo = ler logradouro, cidade
        se flag("endereco.comparar"): comparar com dividir(endereco) e registrar divergência
        devolver novo
    senão: devolver endereco
-- ligar comparar; sem divergência, ligar leitura_nova gradualmente.
-- Reversão: desligar leitura_nova. A escrita dupla manteve a estrutura antiga atual.
-- Ordem de volta: primeiro leitura_nova, e só depois escrita_dupla ou a versão.

-- Implantação 5: aplicação V4 (para a escrita antiga)
-- Antes deste passo: período de observação de alguns dias com leitura nova em 100%;
--   comparação e reparo desligados (o reparo copiaria endereco vencido sobre o valor novo);
--   migration 0102: ALTER TABLE cliente ALTER COLUMN endereco DROP NOT NULL;  -- senão todo INSERT falha
-- Ponto de atenção: reverter para V3 é possível com leitura_nova em 100%. endereco está defasado,
--   então desligar leitura_nova ou voltar a V2 exige antes recompor endereco a partir das colunas novas.
gravar(cliente): escrever logradouro, cidade  -- endereco deixa de ser gravado

-- Implantação 6: schema (contrair).
-- Pré-condições: nenhuma versão em execução ou reversível lê endereco;
--                todos os consumidores confirmaram; período sem acesso cumprido.
migration 0103: ALTER TABLE cliente RENAME COLUMN endereco TO endereco_obsoleta;  -- falha explícita, reversível
-- após novo período: migration 0104: ALTER TABLE cliente DROP COLUMN endereco_obsoleta;  -- PONTO SEM VOLTA
```

Pipeline por mudança: `[construir artefato da aplicação] -> [aplicar migration pendente (etapa própria, 1 execução)] -> [implantar versão] -> [verificar 100% da frota]`. Em fases aditivas a migration vem antes da implantação; em fases destrutivas, depois.

## Referências

**Livros**

- Jez Humble, David Farley, *Continuous Delivery*, cap. 12 "Managing Data" — (não aberto: citado por conhecimento consolidado; a página oficial do capítulo respondeu 403; confirmado pelas fontes abertas DORA e AWS abaixo) — embasa: migrations versionadas e automatizadas, desacoplar mudança de banco da implantação, manter o schema compatível para permitir reverter a aplicação.
- Scott Ambler, Pramod Sadalage, *Refactoring Databases: Evolutionary Database Design* — https://databaserefactoring.com/ (página oficial, lida; não detalha a fase de transição, que vem do artigo de Sadalage e Fowler abaixo) — embasa: catálogo de refatorações de banco e a ideia de refatoração evolutiva.

**Artigos/papers**

- Pramod Sadalage, Martin Fowler, *Evolutionary Database Design* — https://martinfowler.com/articles/evodb.html — embasa: migrations numeradas e versionadas, mudanças pequenas, fase de transição com camada de compatibilidade, coordenação entre times.
- Danilo Sato, *ParallelChange* — https://martinfowler.com/bliki/ParallelChange.html — embasa: fases expandir, migrar, contrair; risco da contração esquecida; flags como controle das fases.
- Stripe Engineering, *Online migrations at scale* — https://stripe.com/blog/online-migrations — embasa: escrita dupla gradual, backfill e reconciliação, comparação das leituras antes da troca, troca de escrita, remoção dos dados antigos, mudanças pequenas.
- AWS Builders' Library, *Ensuring rollback safety during deployments* — https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments (a URL antiga em aws.amazon.com/builders-library redirecionou para esta) — embasa: implantação em duas fases (preparar e ativar), período de observação de alguns dias, 100% da fase antes da seguinte, ponto sem volta, ordem leitores antes de escritores, teste avançar e voltar.

**Blogs**

- PlanetScale, *Backward compatible database changes* — https://planetscale.com/blog/backward-compatible-databases-changes — embasa: desacoplar schema e código; seis passos de expandir-migrar-contrair; schema antes para adições; reversibilidade da aplicação até a troca de escrita; invisibilizar ou renomear antes de apagar.

**Sites/guias de referência**

- DORA, *Database change management* — https://dora.dev/capabilities/database-change-management/ — embasa: mudança paralela como forma de desacoplar schema e implantação, migrations versionadas, coordenação com responsáveis pelo banco, banco compartilhado exige solução única controlada, métricas.
- AWS Whitepapers, *Blue/Green Deployments on AWS, Managing Data Synchronization and Schema Changes* — https://docs.aws.amazon.com/whitepapers/latest/blue-green-deployments/best-practices-for-managing-data-synchronization-and-schema-changes.html — embasa: duas ordens (schema antes, aditivo; schema depois, destrutivo), leitura tolerante a campos extras, risco maior da abordagem destrutiva.
