---
assunto: infraestrutura-e-runtime
topico: armazenamento-no-runtime
resumo: "Como o processo enxerga o disco: o que é efêmero e se perde, quando usar volume persistente, como escolher bloco/arquivo/objeto e quando operar cargas com estado no orquestrador."
quando_ler: "ao decidir onde a aplicação grava dados em runtime, ao dimensionar disco local, ao pensar em volume persistente ou ao colocar uma carga com estado em orquestrador"
relacionados: [infraestrutura-e-runtime/02-aplicacao-de-doze-fatores, infraestrutura-e-runtime/06-orquestracao-de-conteineres, infraestrutura-e-runtime/07-gestao-de-recursos-do-processo, infraestrutura-e-runtime/11-desligamento-gracioso, infraestrutura-e-runtime/16-infraestrutura-imutavel, banco-de-dados, ciclo-de-vida-dos-dados, escalabilidade-e-performance, custo-e-eficiencia, resiliencia-e-tolerancia-a-falhas]
---
# Armazenamento no runtime: efêmero, persistente e cargas com estado

## Conceitos

**Disco efêmero.** O sistema de arquivos visível ao processo dentro de um contêiner ou instância é descartável: sua vida acaba com o contêiner (reinício após falha, nova versão, realocação) ou com a instância (substituição, escala para dentro, falha do nó). Tudo que o processo gravou ali e não foi copiado para fora se perde. O reinício do contêiner devolve um sistema de arquivos limpo, derivado da imagem. Detalhes de como a imagem forma essa camada gravável estão em [05-imagens-de-conteiner](./05-imagens-de-conteiner.md).

**Camadas de armazenamento que o processo vê** (da mais curta à mais longa):

| Camada | Vida | Sobrevive a reinício do processo | Sobrevive à substituição da instância |
|---|---|---|---|
| Memória do processo | processo | não | não |
| Camada gravável do contêiner | contêiner | não | não |
| Diretório temporário compartilhado do grupo de contêineres (de disco ou de memória) | grupo de contêineres | sim | não |
| Disco local do nó | nó | depende | não (se a instância é descartada) |
| Volume persistente | independente da instância | sim | sim (reanexado a outra instância) |
| Armazenamento remoto de objeto, arquivo ou banco | serviço | sim | sim |

**Sistema de arquivos raiz somente leitura.** Configuração de execução em que o processo não pode gravar no sistema de arquivos da imagem; só grava em pontos de montagem explícitos. Transforma "onde eu escrevo?" em contrato declarado e reduz a superfície de ataque (binários não podem ser trocados em runtime).

**Volume.** Diretório montado no contêiner cuja origem é definida fora da imagem. Há dois ciclos de vida distintos:

- **Volume efêmero**: criado com a instância da carga e removido com ela (diretório temporário, configuração e segredos projetados como arquivos, volume efêmero genérico provisionado sob demanda com a vida do grupo de contêineres).
- **Volume persistente**: recurso próprio, com ciclo de vida independente da carga que o usa. Existe antes e depois dela. É solicitado por uma **requisição de volume** (declaração de tamanho, modo de acesso e classe) e atendido por provisionamento estático (administrador pré-cria) ou dinâmico (a plataforma cria a partir de uma **classe de armazenamento**). A relação requisição-volume é 1:1 e exclusiva.

**Modos de acesso.** Declaram quantos consumidores podem usar o volume e com que permissão:

- escrita por um único nó (um ou vários processos nesse nó);
- escrita por um único processo/grupo de contêineres;
- somente leitura por vários nós;
- leitura e escrita por vários nós (exige sistema de arquivos distribuído/compartilhado).

O modo é capacidade do tipo de armazenamento subjacente, não preferência da aplicação: disco em bloco costuma ser de escrita única em um nó; armazenamento de arquivo em rede costuma suportar múltiplos escritores.

**Vínculo a zona.** Disco em bloco de nuvem normalmente existe em uma única zona de disponibilidade e só pode ser anexado a nós dessa zona. O volume carrega **afinidade de topologia**: a carga que o usa só pode ser agendada onde ele é acessível. Isso limita posicionamento e recuperação (uma zona caída deixa o volume e a carga indisponíveis até que a zona volte ou que se restaure de cópia).

**Vinculação imediata vs. adiada.** Se o volume é criado assim que a requisição existe, ele pode cair em zona onde o agendador não consegue colocar a carga (por falta de recurso, restrições de afinidade). Se a criação é **adiada até o primeiro consumidor ser agendado**, o volume nasce na topologia do nó escolhido.

**Bloco, arquivo e objeto, pela ótica do runtime.**

- **Bloco**: dispositivo cru que o nó formata e monta; baixa latência, uso exclusivo (um nó por vez), preso a zona. Base de bancos e filas que gerenciam o próprio formato.
- **Arquivo**: sistema de arquivos em rede com semântica de diretórios, permissões e (em geral) múltiplos escritores simultâneos. Latência maior, semântica de bloqueio e consistência variável conforme a implementação. Serve a conteúdo compartilhado entre réplicas.
- **Objeto**: acesso por API (chave → conteúdo imutável), não é montado como disco POSIX; escala quase ilimitada, latência por requisição maior, sem escrita parcial nem renomeação atômica. Serve a artefatos, mídia, exportações, cópias de segurança. Não é "disco": a aplicação usa cliente, não `open/write`.

**Interface padronizada de armazenamento.** Os orquestradores falam com os fornecedores de armazenamento por uma interface comum: um componente de controle cria/exclui/anexa volumes e outro, em cada nó, prepara e monta. A interface também carrega capacidades (expansão, instantâneos, topologia acessível) e os modos de acesso. Consequência prática: o que o volume suporta (expansão, instantâneo, topologia) depende do driver, não do orquestrador.

**Carga com estado em orquestrador.** Uma carga cujas réplicas não são intercambiáveis: cada uma precisa de **identidade estável** (nome e ordinal que sobrevivem a reagendamento), **endereço de rede estável** (nome de rede por réplica, não um balanceamento anônimo), **armazenamento próprio** (um volume por réplica, que acompanha a identidade) e, frequentemente, **ordem** de partida, atualização e parada. Compare com a carga sem estado, em que qualquer réplica substitui qualquer outra (ver [06-orquestracao-de-conteineres](./06-orquestracao-de-conteineres.md)).

**Operador.** Controlador específico de uma aplicação que codifica o conhecimento operacional humano: provisionar, configurar réplicas, eleger líder, atualizar versão com migração, fazer cópia e restauração, reagir a falhas. Um orquestrador sozinho garante identidade e armazenamento estáveis, mas não sabe que dado é "primário" ou "réplica"; o operador sabe.

**Pressão de disco efêmero.** O disco local do nó é compartilhado entre camadas graváveis, logs dos contêineres, diretórios temporários em disco, imagens e dados do próprio agente do nó. Um consumidor sem limite pode encher o disco do nó; o agente então despeja cargas ou o nó fica inutilizável. Reservas e limites de disco efêmero funcionam como CPU e memória (ver [07-gestao-de-recursos-do-processo](./07-gestao-de-recursos-do-processo.md)): a reserva orienta o agendamento; o limite gera despejo da carga infratora.

## Regras

1. **DEVE** tratar o disco local da instância como descartável. Nada que precise sobreviver a reinício, substituição ou escala para dentro pode existir só ali. Porque: a plataforma substitui instâncias a qualquer momento e o disco vai junto.
2. **DEVE** manter o estado durável em serviço de apoio (banco, armazenamento de objeto, fila) ou em volume persistente explicitamente dimensionado, nunca na camada gravável. Porque: é a leitura dominante do contrato de processos sem estado ([02-aplicacao-de-doze-fatores](./02-aplicacao-de-doze-fatores.md)).
3. **DEVE** usar o disco local apenas como área de trabalho de uma transação ou job curto (arquivo temporário, buffer, cache descartável reconstruível). Porque: o processo seguinte, mesmo na mesma réplica, pode não encontrar o que foi gravado.
4. **DEVE** montar um diretório temporário explícito e com limite de tamanho para qualquer escrita legítima, em vez de gravar na camada gravável. Porque: o limite vira controle e o despejo previsível, e o diretório sobrevive a reinício do contêiner dentro do mesmo grupo.
5. **DEVERIA** executar com sistema de arquivos raiz somente leitura e declarar todos os pontos de escrita. Porque: documenta o contrato de gravação, impede adulteração de binários e acusa cedo código que escreve onde não deveria.
6. **DEVE** declarar reserva e limite de disco efêmero para toda carga que grava localmente (camada gravável, diretórios temporários em disco, logs). Porque: sem isso o agendador não enxerga o consumo e uma carga pode esgotar o disco do nó.
7. **DEVE** limitar logs no próprio nó (rotação por tamanho e quantidade) ou enviar para fora e não gravar em arquivo dentro do contêiner. Porque: log sem rotação é a causa mais comum de disco cheio; ver [observabilidade-e-operacao](../observabilidade-e-operacao/).
8. **DEVE** tratar a capacidade do volume do tipo de acesso como requisito de design: escolher o modo de acesso pelo número de escritores reais, não pelo mais permissivo. Porque: pedir escrita compartilhada num tipo que só suporta escrita única falha em runtime, e pedir compartilhada onde basta única encarece e piora a latência.
9. **DEVE** adiar a criação do volume até o primeiro consumidor ser agendado quando o armazenamento é preso a zona. Em carga replicada, **DEVE** definir o espalhamento por zona antes da primeira criação. Porque: criar antes pode produzir um volume em zona onde a carga não cabe, deixando-a pendente indefinidamente; e, sem espalhamento, todas as réplicas e volumes podem nascer na mesma zona, que não muda depois.
10. **DEVE** aceitar que carga com volume preso a zona só reinicia na mesma zona e dimensionar a recuperação de acordo (réplica em outra zona, restauração de cópia). Porque: o volume não migra sozinho entre zonas; ver [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/).
11. **DEVE** definir a política de retenção do volume ao liberar a requisição (reter ou excluir) conforme o valor do dado. Porque: a política padrão de algumas classes exclui o volume junto com a requisição, e dado valioso some por engano; a política de reter acumula volumes órfãos que custam dinheiro.
12. **DEVE** habilitar expansão de volume na classe de armazenamento quando o crescimento é previsível e conferir se o driver suporta. Porque: sem expansão, crescer exige migrar dados para um volume novo.
13. **DEVE** usar armazenamento de objeto (via cliente/API) para artefatos grandes, mídia enviada e exportações, em vez de montá-lo como disco ou usar volume compartilhado. Porque: objeto escala sem limite de volume, sem vínculo de zona e sem modo de acesso.
14. **EVITAR** volume de caminho do próprio nó (montar diretório do host). Porque: prende a carga a um nó, expõe o host e as políticas de segurança padrão de orquestradores o proíbem; use volume persistente ou efêmero gerenciado.
15. **EVITAR** compartilhar um volume de escrita entre réplicas para "sincronizar" estado. Porque: transfere a coordenação de escrita concorrente para o sistema de arquivos, com bloqueios frágeis e latência imprevisível; prefira um serviço dono do dado.
16. **EVITAR** sessões ou caches em arquivo local que a próxima requisição precise encontrar. Porque: viola o fator de processos e força afinidade de sessão (ver [escalabilidade-e-performance](../escalabilidade-e-performance/)).
17. **DEVE** operar carga com estado em orquestrador só quando houver necessidade real de controlar o armazenamento (latência, soberania, serviço gerenciado inexistente) e capacidade operacional para sustentá-la. Porque: o orquestrador entrega identidade e volume estáveis, não cópia, restauração, eleição de líder ou atualização segura do dado.
18. **DEVE** usar operador maduro (ou escrever um) quando a carga com estado tem papéis (primário/réplica), atualizações com migração ou necessidade de cópia e restauração. Porque: a lógica operacional que o orquestrador não tem precisa estar em software, não em runbook manual.
19. **DEVE** em carga com estado: dar a cada réplica um volume próprio vinculado à identidade, um nome de rede estável por réplica e política explícita sobre o que acontece com os volumes na redução ou exclusão da carga. Porque: a réplica reagendada precisa reencontrar seu dado; a política padrão costuma reter volumes ao reduzir, o que é seguro mas deixa lixo.
20. **DEVERIA** partir réplicas em ordem e uma de cada vez quando o protocolo da aplicação exige (por exemplo, a primeira inicializa o cluster); usar partida paralela quando as réplicas são independentes entre si. Porque: ordem estrita atrasa escala e uma réplica travada bloqueia as seguintes.
21. **DEVE** dar ao desligamento da carga com estado tempo suficiente para fechar arquivos, descarregar buffers e entregar liderança (ver [11-desligamento-gracioso](./11-desligamento-gracioso.md)). Porque: corte abrupto sobre volume persistente corrompe ou exige recuperação demorada.
22. **DEVE** delegar a serviço gerenciado quando o estado é um banco ou broker comum e a equipe não precisa de controle de baixo nível. Porque: o custo operacional de cópia, atualização, failover e capacidade é recorrente e o serviço o absorve.
23. **EVITAR** volume persistente para "ganhar" durabilidade de uma carga que deveria ser sem estado. Porque: transforma uma carga trivial de escalar e substituir em uma com restrições de zona, de ordem e de acesso.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O dado pode ser recalculado ou rebaixado de outra fonte (cache, arquivo temporário, buffer) | Diretório temporário com limite de tamanho, em disco ou em memória conforme latência | Persistir fora da instância |
| O dado precisa sobreviver a reinício e substituição | Serviço de apoio (banco, objeto) | Volume persistente se for caso de carga com estado |
| Escrita por uma única réplica, latência baixa, tamanho moderado | Volume em bloco com acesso de escrita única | Arquivo ou objeto, se acesso é compartilhado |
| Várias réplicas precisam ler/escrever os mesmos arquivos com semântica de diretório | Armazenamento de arquivo em rede com acesso múltiplo | Reavaliar: talvez um serviço dono do dado |
| Muitos leitores, conteúdo grande e imutável, acesso por chave | Objeto via API | Arquivo somente leitura montado |
| O armazenamento é preso a zona e a carga é agendada dinamicamente | Criação do volume adiada até o agendamento | Fixar a zona explicitamente na classe |
| A aplicação só grava em caminhos conhecidos e finitos | Raiz somente leitura + diretórios temporários explícitos | Mapear escritas e corrigi-las antes de impor |
| Carga precisa de identidade estável, volume por réplica e nome de rede por réplica | Carga com estado do orquestrador | Carga sem estado com serviço de apoio |
| Carga com estado tem papéis, migração ou cópia | Operador sobre a carga com estado | Procedimento manual documentado só se baixo risco |
| Serviço gerenciado equivalente existe e atende aos requisitos | Delegar | Operar no orquestrador, assumindo o custo operacional |
| Disco do nó está sob pressão com frequência | Reservas e limites de disco efêmero, rotação de logs, limpeza de imagens | Aumentar disco do nó (trata o sintoma) |
| Volume vai crescer | Classe com expansão habilitada e driver compatível | Planejar migração para volume maior |

> Nota (posição minoritária): parte da literatura de nuvem afirma que cargas com estado "não devem" rodar em orquestradores. A posição dominante na documentação atual é que é viável e comum, com identidade estável, volumes e operadores, desde que a equipe assuma o custo operacional; a decisão pesa mais a competência da equipe e a existência de serviço gerenciado do que a capacidade técnica da plataforma.

> Nota (posição minoritária): alguns autores aceitam disco local rápido como armazenamento primário de cargas replicadas pelo próprio software (a aplicação replica o dado entre nós e tolera perda de um disco). Faz sentido quando a replicação é da aplicação e a reconstrução é barata; trate o disco como cache durável, não como fonte de verdade única.

## Checklist

**Ao planejar**

- [ ] Listei cada ponto onde o processo grava em disco e classifiquei: descartável, recalculável, durável.
- [ ] Todo dado durável tem destino fora da instância (serviço de apoio ou volume persistente justificado).
- [ ] Escolhi bloco, arquivo ou objeto pela necessidade (acesso, latência, compartilhamento), não por familiaridade.
- [ ] O modo de acesso do volume corresponde ao número real de escritores e leitores.
- [ ] Sei se o volume é preso a zona e como a carga se recupera se a zona cair.
- [ ] Defini reservas e limites de disco efêmero e limite de tamanho dos diretórios temporários.
- [ ] Defini rotação de logs ou envio para fora do nó.
- [ ] Para carga com estado: decidi entre operar no orquestrador e delegar a serviço gerenciado, com justificativa por escrito.
- [ ] Defini retenção do volume ao excluir/reduzir a carga e política de expansão.
- [ ] Planejei cópia e restauração (ver [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/)) e recuperação de desastre (ver [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/)).

**Ao revisar**

- [ ] Nenhum caminho da camada gravável guarda dado que precise sobreviver a reinício.
- [ ] A aplicação sobe com raiz somente leitura (ou a exceção está justificada).
- [ ] Os diretórios temporários têm limite de tamanho e a aplicação lida com disco cheio sem travar.
- [ ] Nenhum volume do caminho do host nem volume compartilhado de escrita é usado como atalho.
- [ ] Volumes persistentes têm criação adiada para o agendamento quando presos a zona, e as réplicas têm espalhamento por zona.
- [ ] Cada réplica de carga com estado tem volume e nome de rede próprios.
- [ ] O tempo de desligamento da carga com estado cobre o fechamento limpo do dado.
- [ ] Há alerta de uso de disco do nó e dos volumes antes de atingirem o limite.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uploads de usuários gravados em disco local da réplica; somem após deploy | Enviar direto para armazenamento de objeto e guardar só a referência |
| Réplicas retornam arquivos diferentes conforme o balanceamento | Remover estado local; fonte única de verdade externa |
| Nó fica sem espaço, despeja cargas aleatórias | Reservas e limites de disco efêmero, rotação de logs, limite nos diretórios temporários |
| Carga pendente indefinidamente após reagendamento | Volume preso a outra zona: adiar criação, ou réplica por zona |
| Banco em contêiner sem volume persistente | Volume persistente com retenção adequada, ou serviço gerenciado |
| Volume excluído junto com a carga, dado perdido | Política de reter ao liberar para dado valioso e cópia independente |
| Muitos volumes órfãos acumulados | Rotina de auditoria e exclusão dos liberados após período de retenção |
| Escrita compartilhada entre réplicas em volume de arquivo para coordenação | Serviço dono do dado ou fila; não usar disco como canal de coordenação |
| Contêiner falha em raiz somente leitura por tentar gravar em caminhos aleatórios | Mapear escritas, montar diretório temporário nesses caminhos |
| Cache em disco que a réplica nova não tem e quebra o aquecimento | Cache reconstruível, aquecimento explícito ou cache compartilhado externo |
| Carga com estado atualizada em paralelo e perde quórum | Atualização ordenada e uma por vez; operador conhece o protocolo |
| Decisão por "tudo no orquestrador" sem equipe para operar dado | Delegar a serviço gerenciado e manter o orquestrador sem estado |
| Volume cheio sem aviso, aplicação em modo somente leitura | Alerta de capacidade e expansão habilitada |

## Exemplo agnóstico

Esquema neutro de um serviço sem estado com escrita temporária controlada, e de uma carga com estado com volume por réplica.

```text
# Serviço sem estado
carga "api":
  imagem: api:1.4
  raiz_somente_leitura: sim
  montagens:
    - caminho: /tmp          # área de trabalho
      origem: temporario_em_disco
      limite_tamanho: 500MiB
  recursos:
    disco_efemero: { reserva: 1GiB, limite: 2GiB }   # inclui camada gravável + logs + /tmp
  dados_duraveis: servico_de_objeto + banco_gerenciado   # nada durável em disco local

# Carga com estado (3 réplicas)
classe_de_armazenamento "bloco-rapido":
  tipo: bloco
  criacao_do_volume: adiada_ate_agendar_consumidor   # evita zona errada
  expansao: permitida
  ao_liberar: reter                                  # dado valioso

carga_com_estado "repositorio":
  replicas: 3
  espalhar_por: { zona: 1, modo: estrito }           # uma zona por réplica; concentrar é pior que ficar pendente
  nome_de_rede_estavel: por_replica                  # repositorio-0, -1, -2
  ordem_de_partida: ordenada                         # 0 antes de 1 antes de 2
  tempo_de_desligamento: 120s
  volume_por_replica:
    classe: bloco-rapido
    acesso: escrita_unica
    tamanho: 100GiB
  ao_reduzir_ou_excluir: reter_volumes

# Decisão registrada
operar_no_orquestrador: sim
justificativa: "latência de disco local e ausência de serviço gerenciado compatível"
operador: obrigatorio   # primário/réplica, atualização com migração, cópia
```

## Referências

**Livros**

- Bilgin Ibryam e Roland Huß, *Kubernetes Patterns* (2ª ed.), cap. 12 "Stateful Service" — https://www.google.com/books/feeds/volumes?q=isbn:9781098131684 (apenas metadados abertos; texto do capítulo não aberto: citado por conhecimento consolidado; a página do capítulo na editora retornou acesso negado) — embasa: identidade, rede, armazenamento e ordem como os quatro requisitos de carga com estado, confirmados pela documentação de StatefulSets abaixo.
- Martin Kleppmann, *Designing Data-Intensive Applications*, caps. 1–3 (não aberto: citado por conhecimento consolidado) — embasa: distinção entre estado durável gerenciado por um sistema de dados e disco como detalhe de implementação; confirmado pelo fator Processes abaixo.

**Artigos/papers**

- (nenhum aberto neste tópico)

**Blogs**

- Kubernetes Blog, "Topology-Aware Volume Provisioning in Kubernetes" (2018) — https://kubernetes.io/blog/2018/10/11/topology-aware-volume-provisioning-in-kubernetes/ — embasa: criação adiada do volume até o agendamento e restrição de topologias permitidas; a leitura da página foi parcial (a ferramenta devolveu o conteúdo truncado), e os detalhes vêm de resumo complementado por conhecimento prévio.

**Sites/guias de referência**

- Documentação do Kubernetes, "Volumes" — https://kubernetes.io/docs/concepts/storage/volumes/ — embasa: sistema de arquivos do contêiner efêmero, diretório temporário e volumes efêmeros vs. persistentes, preservação de dados entre reinícios de contêiner.
- Documentação do Kubernetes, "Persistent Volumes" — https://kubernetes.io/docs/concepts/storage/persistent-volumes/ — embasa: requisição/volume 1:1, provisionamento estático e dinâmico, classe de armazenamento, modos de acesso, retenção e expansão.
- Documentação do Kubernetes, "StatefulSets" — https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/ — embasa: identidade estável, serviço sem balanceamento, volume por réplica via modelo, volumes não removidos ao reduzir/excluir, ordem de atualização.
- Documentação do Kubernetes, "Resource Management for Pods and Containers" — https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/ — embasa: disco efêmero como recurso com reserva e limite.
- Documentação do Kubernetes, "Ephemeral Storage" (Local ephemeral storage) — https://kubernetes.io/docs/concepts/storage/ephemeral-storage/ — embasa: o que consome disco efêmero (camada gravável, logs, diretório temporário em disco), memória não contada como disco, despejo por limite do contêiner e do grupo.
- Documentação do Kubernetes, "Operator pattern" — https://kubernetes.io/docs/concepts/extend-kubernetes/operator/ — embasa: operador como controlador que automatiza cópia, atualização, eleição de líder em cargas com estado.
- Documentação do Kubernetes, "Pod Security Standards" — https://kubernetes.io/docs/concepts/security/pod-security-standards/ — embasa: proibição de volume do caminho do host nos perfis padrão; a página não impõe raiz somente leitura (a lista de tipos de volume do perfil restrito vem de conhecimento prévio, pois o trecho foi truncado).
- Container Storage Interface, especificação — https://raw.githubusercontent.com/container-storage-interface/spec/master/spec.md — embasa: serviços de controlador e de nó, capacidades, topologia acessível, ciclo de vida do volume e modos de acesso.
- The Twelve-Factor App, "VI. Processes" — https://12factor.net/processes — embasa: processos sem estado e share-nothing, disco usado só em transação curta, sessões fora do processo.
