---
categoria: casos-reais
slug: dropbox-nucleus-motor-de-sincronizacao
titulo: "Como o Dropbox reescreveu o motor de sincronização (Nucleus) em Rust"
empresa: "Dropbox"
ano: 2020
dificuldade: staff
frequencia: alta
atlas: [integracao-e-legado/15-strangler-fig, design-de-codigo/24-codigo-legado-e-costuras, testes-e-qualidade/15-testes-de-propriedade, mensageria-e-processamento-assincrono/17-testes-de-sistemas-assincronos, sistemas-distribuidos-e-consistencia/20-sincronizacao-offline-e-local-first, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, concorrencia-e-estado/06-programacao-assincrona-e-concorrencia-estruturada]
---

# Como o Dropbox reescreveu o motor de sincronização (Nucleus) em Rust

## Contexto e escala

O Dropbox sincroniza arquivos entre servidor e dispositivos. O post de Sujay Jayakar (9 de março de 2020) conta a reescrita do motor de sincronização do desktop, codinome **Nucleus**, que levou cerca de quatro anos e foi liberada a todos os usuários. A sincronização entrou em beta em 2008. Escala citada: centenas de bilhões de arquivos, trilhões de revisões de arquivo, exabytes de dados de clientes, acessados de centenas de milhões de dispositivos. O motor antigo, o **Sync Engine Classic**, foi desenhado ao longo de 12 anos antes da reescrita (segundo o post de testes).

## O problema

O Classic foi desenhado para um mundo mais simples, sem compartilhamento. Problemas listados no post:

- **Modelo de dados:** arquivos sem identificador estável que sobrevivesse a movimentos.
- **Mover = apagar + adicionar:** uma falha de rede transitória entre os dois passos podia deixar o arquivo ausente no servidor e nos outros dispositivos.
- **Consistência fraca:** poucas garantias; estados "extremamente improváveis" apareciam em produção.
- **Testabilidade:** o modelo permissivo impedia que testes de estresse afirmassem contra muitos resultados indesejáveis porém legais.
- **Concorrência:** design baseado em threads deixa o agendamento ao sistema operacional, o que tornava os testes de integração não reproduzíveis; locks de granularidade grossa seguravam o paralelismo.
- **Rollout e onboarding:** mudar o comportamento da sincronização exigia rollouts lentos e trabalhosos, e engenheiros novos levavam anos para ficar produtivos.

Além disso, sincronizar arquivos é difícil por natureza: clientes ficam offline por muito tempo (partição de rede é operação normal), há variação de plataformas e sistemas de arquivos, o espaço de estados e de ações concorrentes é enorme, e até especificar o comportamento correto é difícil. Exemplo do post: Alberto move "Archives" para dentro de "January" enquanto Beatrice, offline, move "Drafts" para dentro de "Archives"; aplicar os dois cria ciclo.

## Por que a solução óbvia falhou

**Solução óbvia: refatorar o Classic incrementalmente.** O post diz que o time esgotou as opções incrementais: refatoração, anotações de tipo (MyPy) e trabalho de desempenho melhoraram as coisas, mas **o modelo de dados central não podia mudar aos poucos**, e a escala por número de arquivos continuou fora de alcance. Os problemas estavam na modelagem (sem IDs estáveis, consistência fraca), não em código local ruim.

O post também formula um checklist para decidir reescrever: esgotar o incremental; ter viabilidade (entender o sistema atual, garantir horas de engenharia e especialistas, aceitar desenvolvimento mais lento de funcionalidades; o Dropbox investiu em telemetria no Classic para limitar o custo de manutenção); e ter justificativa clara (requisitos mudaram, por exemplo trabalho colaborativo), com princípios definidos cedo. Para o Nucleus: testes, corretude e depurabilidade, codificados no modelo de dados.

## Solução recomendada

O que o Dropbox fez de fato:

1. **Protocolo com consistência forte.** Cliente e servidor compartilham a mesma visão do sistema de arquivos remoto antes de uma mutação ser considerada; arquivos e pastas compartilhadas têm identificadores globalmente únicos; o cliente nunca vê arquivo duplicado ou ausente de forma transitória; movimentos são atômicos, qualquer que seja o tamanho da subárvore. Qualquer discrepância entre a visão do cliente e a do servidor é tratada como bug.
2. **Rust.** Pela ergonomia e foco em corretude: o sistema de tipos codifica invariantes complexos que o compilador verifica.
3. **Quase tudo numa única thread de controle.** Quase todo o código roda numa "Control thread" com agendamento concorrente via futures do Rust. O resto é terceirizado: I/O de rede para um event loop, hash e trabalho caro de CPU para um pool de threads, I/O de sistema de arquivos para uma thread dedicada. Com entradas e decisões de agendamento fixas, a Control thread é **determinística**, então falhas se reproduzem a partir de uma semente.
4. **Teste por simulação pseudoaleatória reproduzível.** O post de testes descreve duas ferramentas. **Trinity** testa a concorrência do motor inteiro: inicializa backend e sistema de arquivos simulados, intercepta requisições assíncronas e reordena respostas, injeta erros de arquivo e rede, simula quedas e adianta temporizadores; ao final verifica consistência e reexecuta a mesma semente para checar que o estado final se repete. **CanopyCheck** testa o planejador (que gera operações de sync a partir de três árvores): gera uma árvore aleatória, perturba para obter as outras duas, embaralha o lote de operações, assume sucesso de cada uma e repete até acabar; verifica terminação, ausência de panics e invariantes, e encolhe a entrada que falha removendo nós, no estilo QuickCheck. Regra: todo framework de teste aleatório deve ser totalmente determinístico e reproduzível; cada execução gera uma semente, usa um PRNG com semente para toda decisão aleatória e imprime a semente na falha; usa-se hasher determinístico em vez do hasher aleatório padrão do `HashMap` e o hash do commit conta como entrada do teste.

```mermaid
flowchart TD
    S[Semente aleatória] --> G[Gera estado inicial do sistema de arquivos e do servidor simulados]
    G --> N[Nucleus: Control thread determinística]
    N <-->|respostas reordenadas, falhas de rede e disco injetadas, timers adiantados| SIM[Backend e filesystem simulados]
    N --> V{Estado final consistente?}
    V -->|não| R[CI abre tarefa com semente e commit; reexecutar a semente reproduz a falha]
    V -->|sim| RE[Reexecuta a mesma semente: o estado final deve ser idêntico]
```

## Resultados

Ganhos medidos citados nas fontes: milhões de cenários simulados por dia (post da reescrita) e, no post de testes, dezenas de milhões de execuções aleatórias por noite, em geral totalmente verdes no master; o sistema de arquivos em memória da Trinity permite cerca de 10 vezes mais execuções que o sistema nativo (o modo "Trinity Native" é cerca de 10 vezes mais lento; a suíte de protocolo Heirloom, cerca de 100 vezes mais lenta que a Trinity). Quando há regressão, o CI cria uma tarefa por semente que falha, e o engenheiro reexecuta localmente com a mesma semente e vê a falha de novo.

Os posts não trazem números de desempenho do Nucleus contra o Classic (latência, CPU, memória) nem taxa de incidentes antes e depois; o resultado relatado é qualitativo: sincronização com garantias de consistência e uma base testável.

## Lição reaproveitável

Padrão: **quando o problema está no modelo de dados e nas garantias, reescreva o núcleo com invariantes fortes e torne-o determinístico para poder testar por simulação**.

1. Identificadores estáveis e operações atômicas (mover como uma operação, não apagar+criar) eliminam classes inteiras de estados "quase impossíveis".
2. Concentre a lógica de decisão numa thread/loop determinístico e empurre o não determinismo (rede, disco, CPU) para as bordas; assim, semente + commit reproduzem qualquer bug.
3. Teste com simulação: gere estados e agendas aleatórios, injete falhas, cheque invariantes e a reprodutibilidade. A mesma ideia é usada pelo FoundationDB (simulação determinística de um cluster inteiro num processo de thread única).
4. Antes de reescrever, esgote o incremental e tenha critérios de justificativa.

**Quando aplicar:** sistemas com estado distribuído difícil de testar (sincronização, replicação, motores de workflow), em que bugs raros aparecem só em produção.

**Quando não aplicar:** quando o problema é local e refatorável; quando não há equipe, horas e especialistas para sustentar anos de reescrita com o sistema antigo ainda sendo mantido; ou quando o domínio não permite isolar o não determinismo nas bordas.

## Como usar numa entrevista

Cite em: "quando vale reescrever um sistema legado", "como testar sistemas distribuídos/concorrentes", "projete um serviço de sincronização de arquivos" (Dropbox, Drive), "como lidar com movimento concorrente de pastas" e "como reproduzir bugs de concorrência".

Frase pronta: "Eu reescreveria o núcleo só depois de esgotar o incremental, como o Dropbox: o problema deles era o modelo de dados, sem ID estável e com mover como apagar+adicionar. No Nucleus, o protocolo é fortemente consistente, a lógica roda numa thread determinística e o teste é por simulação com sementes, injetando falhas e reordenando respostas, de forma que qualquer falha se reproduz com a semente e o commit."

Aprofundamentos que o entrevistador pode puxar: como resolver o ciclo de movimentos concorrentes (no exemplo do post, o Nucleus mantém os diretórios originais e a ordem final depende de qual motor sobe seu movimento primeiro; o Classic duplicava); como evitar que a reescrita nunca termine (**inferência**: migração gradual por usuário e telemetria, não descrita em detalhe no post); por que thread única e não locks.

## Ligações com o Atlas

- [Strangler fig](../../assuntos/integracao-e-legado/15-strangler-fig.md): alternativa incremental que o Dropbox avaliou e descartou para o núcleo, e quando ainda vale.
- [Código legado e costuras](../../assuntos/design-de-codigo/24-codigo-legado-e-costuras.md): refatorar sem trocar o modelo de dados.
- [Testes de propriedade](../../assuntos/testes-e-qualidade/15-testes-de-propriedade.md): geração aleatória, invariantes e encolhimento de entrada (CanopyCheck).
- [Testes de sistemas assíncronos](../../assuntos/mensageria-e-processamento-assincrono/17-testes-de-sistemas-assincronos.md): reordenação e falhas injetadas.
- [Sincronização offline e local-first](../../assuntos/sistemas-distribuidos-e-consistencia/20-sincronizacao-offline-e-local-first.md): clientes offline por longos períodos.
- [Conflitos em replicação multi-líder e sem líder](../../assuntos/sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider.md): edições divergentes e resolução.
- [Programação assíncrona e concorrência estruturada](../../assuntos/concorrencia-e-estado/06-programacao-assincrona-e-concorrencia-estruturada.md): futures agendadas por um único loop.
- Pergunta relacionada: [Armazenamento de arquivos](../system-design/09-armazenamento-de-arquivos.md).

## Referências

**Blogs**
- Sujay Jayakar (Dropbox), *Rewriting the heart of our sync engine*, 2020 — https://dropbox.tech/infrastructure/rewriting-the-heart-of-our-sync-engine — embasa: escala, problemas do Classic, checklist de reescrita, Rust, Control thread e protocolo (fonte primária da empresa)
- Dropbox, post sobre os testes do novo motor — https://dropbox.tech/infrastructure/-testing-our-new-sync-engine — embasa: Trinity, CanopyCheck, determinismo, sementes, números de execuções (fonte primária da empresa)

**Sites/guias de referência**
- FoundationDB, *Simulation and Testing* — https://apple.github.io/foundationdb/testing.html — embasa: simulação determinística de um cluster inteiro em processo de thread única, sementes e injeção de falhas (outra empresa; usado só como paralelo da técnica)
