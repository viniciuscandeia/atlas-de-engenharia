---
assunto: "arquitetura-e-estilos"
topico: "16-event-sourcing"
resumo: "Event sourcing: persistir o estado como sequência imutável de eventos de domínio, com concorrência por versão esperada, projeções, evolução de eventos, exclusão de dados pessoais e critérios para saber quando o padrão compensa."
quando_ler: "ao decidir se um componente deve guardar eventos como fonte de verdade, ao modelar eventos e fluxos, ou ao operar um sistema que já usa o padrão (concorrência, snapshots, projeções, versionamento, privacidade)"
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos, arquitetura-e-estilos/15-cqrs, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, design-de-codigo, banco-de-dados/23-cdc-captura-de-mudancas, sistemas-distribuidos-e-consistencia, mensageria-e-processamento-assincrono, apis-e-contratos, ciclo-de-vida-dos-dados, engenharia-de-dados-e-analitica, decisoes-e-documentacao]
---
# Event sourcing

## Resumo

Em event sourcing a fonte de verdade deixa de ser o estado atual e passa a ser a sequência ordenada e imutável de eventos de domínio de cada agregado. O estado é derivado dobrando os eventos; leituras são projeções descartáveis e reconstruíveis; erros se corrigem com novos eventos, não editando os antigos. O padrão paga o custo de modelagem, evolução e consistência eventual em troca de histórico com intenção, auditoria, reprodução e consulta temporal. Ele se decide por componente, não pelo sistema inteiro.

| Pergunta | Resposta curta | Onde |
|---|---|---|
| O que muda quando o histórico é a fonte de verdade? | Estado vira derivação; mudança nasce de evento; fluxo por agregado; decide e evolve separados | [01](./01-eventos-fluxos-e-reidratacao.md) |
| Como modelar eventos que capturem intenção? | Fatos no passado, na linguagem do negócio, com dados do fato e metadados de causa | [01](./01-eventos-fluxos-e-reidratacao.md) |
| Como garantir consistência na escrita? | Anexar condicional à versão esperada do fluxo; em conflito, recarregar, redecidir, repetir | [02](./02-concorrencia-snapshots-e-fluxos-longos.md) |
| Quando snapshots são necessários e quais as alternativas? | Só com medição; antes, fluxos curtos por ciclo de vida e fechamento de período | [02](./02-concorrencia-snapshots-e-fluxos-longos.md) |
| Como construir e reconstruir projeções sem parar? | Checkpoint, dono único, reconstrução azul e verde, idempotência, reações separadas de projeções | [03](./03-projecoes-e-modelos-de-leitura.md) |
| Como evoluir eventos já gravados? | Compatível, tipo novo, conversão na leitura, cópia e transformação; reescrita só por último | [04](./04-evolucao-correcao-e-dados-pessoais.md) |
| Como atender exclusão de dados pessoais? | Dado fora do evento ou cifrado por titular (fragmentação criptográfica); apagar a chave | [04](./04-evolucao-correcao-e-dados-pessoais.md) |
| Em que domínios compensa, e quando evitar? | Histórico, intenção, auditoria, contenção; evitar CRUD, protótipo, domínio instável, sistema inteiro | [05](./05-quando-usar-limites-e-armadilhas.md) |
| Por que não publicar os eventos internos? | São estrutura privada, acoplam consumidores e travam a evolução; publicar eventos externos mapeados | [05](./05-quando-usar-limites-e-armadilhas.md) |

Regra de bolso: se o negócio só precisa do estado atual, não use. Se precisa saber o que aconteceu e por quê (livro-razão, reservas, processos com reversão, conformidade), use no componente que precisa, mantenha os eventos privados e publique eventos externos separados.

## Subtópicos

| Subtópico | Arquivo | Quando ler |
|---|---|---|
| Eventos, fluxos e reidratação | [01-eventos-fluxos-e-reidratacao.md](./01-eventos-fluxos-e-reidratacao.md) | Para modelar eventos e fluxos, definir o envelope e o ciclo carregar, decidir, anexar, e separar `decide` de `evolve` |
| Concorrência, snapshots e fluxos de vida longa | [02-concorrencia-snapshots-e-fluxos-longos.md](./02-concorrencia-snapshots-e-fluxos-longos.md) | Para implementar versão esperada, tratar conflito, decidir snapshots e modelar ciclos de vida com fechamento de período |
| Projeções e modelos de leitura | [03-projecoes-e-modelos-de-leitura.md](./03-projecoes-e-modelos-de-leitura.md) | Para criar, reconstruir e operar projeções, separar reações com efeito externo, e atender consultas temporais e auditoria |
| Evolução de eventos, correção e dados pessoais | [04-evolucao-correcao-e-dados-pessoais.md](./04-evolucao-correcao-e-dados-pessoais.md) | Para mudar o formato ou o significado de eventos gravados, corrigir por compensação e excluir dados pessoais de um registro imutável |
| Quando usar, limites e armadilhas | [05-quando-usar-limites-e-armadilhas.md](./05-quando-usar-limites-e-armadilhas.md) | Para decidir se adota, diferenciar de orientação a eventos, auditoria e CDC, separar eventos internos de externos e revisar custos |

## Fora de escopo (ver outros tópicos)

- Schema e compatibilidade de eventos como contrato entre sistemas: [apis-e-contratos](../../apis-e-contratos/).
- Transporte e entrega de eventos: [mensageria-e-processamento-assincrono](../../mensageria-e-processamento-assincrono/).
- Outbox, ordenação e garantias de entrega entre armazenamento e publicação: [sistemas-distribuidos-e-consistencia](../../sistemas-distribuidos-e-consistencia/).
- Captura de mudanças de dados e histórico de linhas como mecanismo de banco: [banco-de-dados/23-cdc-captura-de-mudancas](../../banco-de-dados/23-cdc-captura-de-mudancas.md).
- Política de auditoria, retenção e direitos do titular: [ciclo-de-vida-dos-dados](../../ciclo-de-vida-dos-dados/).
- Agregados como padrão tático de modelagem: [design-de-codigo](../../design-de-codigo/).
- Separação de modelos de leitura e escrita em geral: [15-cqrs](../15-cqrs.md). O estilo orientado a eventos: [14-arquitetura-orientada-a-eventos](../14-arquitetura-orientada-a-eventos/INDICE.md).
- Processamento de streams: [engenharia-de-dados-e-analitica](../../engenharia-de-dados-e-analitica/).
