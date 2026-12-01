---
assunto: "arquitetura-e-estilos"
topico: "14-arquitetura-orientada-a-eventos"
resumo: "Estilo orientado a eventos: evento versus comando, consulta e mensagem; eventos de domínio e de integração; padrões de uso e conteúdo do evento; topologias com intermediário simples e com mediador; acoplamento que permanece, consistência eventual, erro e visibilidade do fluxo; antipadrões e critérios de adoção."
quando_ler: "ao decidir se um sistema ou fluxo deve usar eventos, ao projetar ou revisar o contrato de um evento, ao escolher a topologia de um processo de várias etapas ou quando um sistema orientado a eventos ficou difícil de entender e depurar"
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/07-monolito-modular, arquitetura-e-estilos/08-arquitetura-baseada-em-servicos-e-soa, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/10-granularidade-de-servicos-e-monolito-distribuido, arquitetura-e-estilos/11-dados-em-arquiteturas-de-servicos, arquitetura-e-estilos/12-interacao-entre-servicos-orquestracao-e-coreografia, arquitetura-e-estilos/15-cqrs, arquitetura-e-estilos/16-event-sourcing, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, mensageria-e-processamento-assincrono, apis-e-contratos, sistemas-distribuidos-e-consistencia, observabilidade-e-operacao]
---
# Arquitetura orientada a eventos

## Resumo

Na arquitetura orientada a eventos, produtores publicam registros imutáveis de fatos passados, consumidores reagem a eles e canais os transportam. O produtor não sabe quem consome, não espera reação e não bloqueia; o preço é que o fluxo de negócio deixa de estar escrito em um lugar, o estado passa a ser eventualmente consistente e o erro deixa de voltar ao chamador. O estilo compensa quando há vários interessados no mesmo fato, necessidade de absorver picos ou autonomia entre equipes; é complexidade desnecessária quando uma chamada direta atende.

## Regras-núcleo

1. DEVE distinguir antes de projetar: **comando** pede comportamento a um destinatário; **evento** declara um fato passado a destinatários desconhecidos; **consulta** pede um dado. Evento que só funciona se um consumidor específico agir é comando disfarçado. Ver [01](./01-eventos-comandos-consultas-e-mensagens.md), [05](./05-antipadroes-e-quando-adotar.md).
2. DEVE separar evento interno (granular, livre para mudar) de evento externo (contrato público: dono, esquema, versão, canal próprio), emitido só depois de a mudança ser persistida. Ver [01](./01-eventos-comandos-consultas-e-mensagens.md).
3. DEVE escolher o padrão de uso de cada evento: notificação enxuta, transferência de estado (cópia local) ou evento resumo (fato de negócio completo); evento com identificador sozinho exige que o consumidor aceite consultar o dono. Ver [02](./02-padroes-de-uso-e-conteudo-do-evento.md).
4. DEVE usar mediador ou orquestrador por processo quando há sequência, estado, tempo limite e compensação; intermediário simples para reações independentes. Ver [03](./03-topologias-fluxo-erros-e-requisicao-resposta.md).
5. DEVE dar visibilidade ao fluxo: identificador de correlação em todo evento, catálogo com donos, mapa do fluxo e detecção de processos sem desfecho. Ver [03](./03-topologias-fluxo-erros-e-requisicao-resposta.md).
6. DEVE tratar o desfecho negativo como evento, ter fluxo de erro explícito e persistir o evento em trânsito até a confirmação. Ver [03](./03-topologias-fluxo-erros-e-requisicao-resposta.md).
7. DEVE reconhecer o acoplamento que permanece (semântico, de formato, de ordem, de ritmo) e manter invariantes fortes dentro de uma fronteira transacional; entre fronteiras, definir a janela de inconsistência em número e refleti-la na interface com estado pendente. Ver [04](./04-acoplamento-residual-e-consistencia-eventual.md).
8. EVITAR eventos genéricos de alteração, cadeias invisíveis de reações, consumidor que consulta o produtor a cada evento e adoção por modismo; preferir chamada direta quando há um interessado e o produtor precisa do resultado. Ver [05](./05-antipadroes-e-quando-adotar.md).

## Subtópicos

| Subtópico | Arquivo | Quando ler |
|---|---|---|
| Eventos, comandos, consultas e mensagens | [01-eventos-comandos-consultas-e-mensagens.md](./01-eventos-comandos-consultas-e-mensagens.md) | Para classificar interações, nomear e desenhar eventos, e separar evento de domínio (interno) de evento de integração (contrato) |
| Padrões de uso e conteúdo do evento | [02-padroes-de-uso-e-conteudo-do-evento.md](./02-padroes-de-uso-e-conteudo-do-evento.md) | Para escolher entre notificação, transferência de estado e evento resumo, e decidir se o evento é enxuto ou completo |
| Topologias, fluxo, erros e requisição e resposta | [03-topologias-fluxo-erros-e-requisicao-resposta.md](./03-topologias-fluxo-erros-e-requisicao-resposta.md) | Para escolher intermediário simples ou mediador, manter o fluxo visível, tratar falhas e quando o produtor precisa de resposta |
| Acoplamento residual e consistência eventual | [04-acoplamento-residual-e-consistencia-eventual.md](./04-acoplamento-residual-e-consistencia-eventual.md) | Para avaliar o que muda quando um evento muda, definir invariantes entre fronteiras e desenhar a interface com dados ainda não propagados |
| Antipadrões e quando adotar | [05-antipadroes-e-quando-adotar.md](./05-antipadroes-e-quando-adotar.md) | Para decidir se o estilo vale a pena, revisar um sistema já orientado a eventos e reconhecer sinais de que uma chamada direta bastaria |

## Fora de escopo (ver outros tópicos)

- Intermediários de mensagens, fila versus fluxo, semânticas de entrega, fila de mensagens mortas, contrapressão, ordenação por chave e consumidores idempotentes com deduplicação: [mensageria-e-processamento-assincrono](../../mensageria-e-processamento-assincrono/).
- Esquema do evento, versionamento e compatibilidade: [apis-e-contratos](../../apis-e-contratos/).
- Ordenação, caixa de saída transacional, saga e a ilusão da entrega exatamente uma vez: [sistemas-distribuidos-e-consistencia](../../sistemas-distribuidos-e-consistencia/).
- Captura de mudanças de dados: [banco-de-dados/23-cdc-captura-de-mudancas.md](../../banco-de-dados/23-cdc-captura-de-mudancas.md).
- Processamento de fluxos de eventos (janelas, agregações, eventos complexos): [engenharia-de-dados-e-analitica](../../engenharia-de-dados-e-analitica/).
- Oficina de descoberta de eventos do domínio: [planejamento-e-requisitos](../../planejamento-e-requisitos/).
- Eventos como fonte de verdade em profundidade: [16-event-sourcing](../16-event-sourcing/INDICE.md); separação de modelos de leitura e escrita: [15-cqrs](../15-cqrs.md).
- Orquestração e coreografia entre serviços: [12-interacao-entre-servicos-orquestracao-e-coreografia](../12-interacao-entre-servicos-orquestracao-e-coreografia.md).
- Seleção e combinação de estilos: [21-selecao-combinacao-e-evolucao-de-estilos](../21-selecao-combinacao-e-evolucao-de-estilos.md).
