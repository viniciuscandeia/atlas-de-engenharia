---
assunto: infraestrutura-e-runtime
topico: modelos-de-computacao-e-criterios-de-escolha
resumo: "Taxonomia dos modelos de execução (servidor físico, VM, contêiner orquestrado, contêiner gerenciado, PaaS, funções, borda), eixos de comparação e critérios para escolher e combinar."
quando_ler: "ao decidir onde e como uma carga vai rodar, ao justificar ou revisar a escolha de plataforma de execução, ou ao avaliar migração entre modelos"
relacionados: [infraestrutura-e-runtime/01-fundamentos-de-infraestrutura-e-runtime, infraestrutura-e-runtime/02-aplicacao-de-doze-fatores, infraestrutura-e-runtime/04-isolamento-e-virtualizacao, infraestrutura-e-runtime/06-orquestracao-de-conteineres, infraestrutura-e-runtime/08-mecanica-de-execucao-sem-servidor, infraestrutura-e-runtime/12-armazenamento-no-runtime, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, infraestrutura-e-runtime/29-antipadroes-e-criterios-de-escolha-em-infraestrutura, custo-e-eficiencia, escalabilidade-e-performance, arquitetura-e-estilos]
---
# Modelos de computação e critérios de escolha

## Conceitos

**Modelo de computação** é a combinação de três coisas: a unidade que o time entrega (binário, imagem de VM, imagem de contêiner, pacote de código, função), quem opera as camadas abaixo dela (hardware, hipervisor, sistema operacional, orquestrador, runtime da linguagem) e como a plataforma escala e cobra. Escolher o modelo é escolher **quanto do ambiente o time controla** e, em troca, **quanto ele precisa operar**. Essa troca entre controle e facilidade de gestão é o eixo central, em todas as fontes consultadas.

### Taxonomia

| Modelo | Unidade de implantação | O que a plataforma abstrai | O que o time ainda opera |
|---|---|---|---|
| Servidor físico (bare metal) | Pacote/binário instalado no sistema operacional | Nada, além do datacenter | Hardware, SO, rede, patch, capacidade |
| Máquina virtual (IaaS) | Imagem de VM ou pacote instalado na VM | Hardware e hipervisor | SO, patch, runtime, escala, rede da VM |
| Contêiner em orquestrador (autogerido ou plano de controle gerenciado) | Imagem de contêiner + manifesto declarativo | Agendamento, reinício, rollout | Nós (pools, atualização, segurança), configuração do orquestrador, rede do cluster |
| Contêiner gerenciado sem gestão de nós | Imagem de contêiner + parâmetros de escala | Nós, orquestração e, em geral, o ingresso | Imagem, parâmetros, limites da plataforma |
| Plataforma como serviço (PaaS) | Pacote de código ou imagem, em contrato de aplicação | SO, runtime, balanceamento, escala básica, TLS | Código, configuração, dimensionamento do plano |
| Função sem servidor (FaaS) | Função + gatilho de evento | Tudo abaixo do código, incluindo instância e escala | Código, permissões, limites de concorrência |
| Execução na borda | Função ou módulo leve distribuído em muitos pontos de presença | Distribuição geográfica, instâncias, roteamento | Código dentro de um runtime restrito |

Observações de fronteira:

- As categorias são um **espectro**, não caixas estanques. Uma VM pode escalar automaticamente por grupos de escala; um PaaS pode rodar contêineres; uma função pode ser empacotada como imagem. A capacidade varia por serviço concreto, não só pela categoria (guia de decisão de computação de um grande fornecedor de nuvem, ver Referências).
- "Sem servidor" (serverless) significa que o time **não gerencia servidores**, não que eles não existam. Na definição de Roberts, inclui dois sentidos que se sobrepõem: serviços de backend prontos (BaaS) e funções efêmeras acionadas por evento (FaaS). Este tópico trata de FaaS como modelo de execução. O estilo arquitetural sem servidor fica em [arquitetura-e-estilos](../arquitetura-e-estilos/).
- A mecânica interna de isolamento (hipervisor, namespaces, microVMs) está em [04-isolamento-e-virtualizacao](./04-isolamento-e-virtualizacao.md). O funcionamento do orquestrador está em [06-orquestracao-de-conteineres](./06-orquestracao-de-conteineres.md). O ciclo de vida de instâncias de função (partida fria, reúso, concorrência) está em [08-mecanica-de-execucao-sem-servidor](./08-mecanica-de-execucao-sem-servidor.md).

### Eixos de comparação

| Eixo | Pergunta que o eixo responde |
|---|---|
| Unidade de implantação | O que o time empacota, versiona e promove? |
| Densidade | Quantas cargas cabem por unidade de capacidade? Há ociosidade paga? |
| Tempo de partida | Quanto leva do evento/escala até a primeira requisição atendida? |
| Modelo de escala | Manual, por regra, por requisição? Chega a zero? Qual o teto? |
| Limite de duração | Há tempo máximo por execução ou por requisição? |
| Estado | Memória e disco persistem entre requisições? Há afinidade? |
| Controle do ambiente | Acesso a kernel, SO, hardware especial (GPU), rede, binários arbitrários? |
| Carga operacional | Quem aplica patch, atualiza nós, dimensiona, depura? |
| Portabilidade | O artefato roda em outra plataforma sem reescrita? |
| Acoplamento ao fornecedor | Quanto código, configuração e processo dependem de APIs proprietárias? |

### Perfil comparativo (ordem de grandeza, não valores garantidos)

| Modelo | Densidade | Partida | Escala | Duração | Estado local | Controle | Operação | Portabilidade |
|---|---|---|---|---|---|---|---|---|
| Físico | Baixa a média | Minutos | Compra de máquina | Ilimitada | Total | Máximo | Máxima | Alta (software), baixa (hardware) |
| VM | Média | Dezenas de segundos a minutos | Grupo de escala, em minutos | Ilimitada | Total | Alto | Alta | Alta (imagem), média (rede/ferramentas) |
| Contêiner orquestrado | Alta | Segundos | Por pod/nó, regras próprias | Ilimitada | Efêmero ou volume | Alto no contêiner, total no cluster | Alta | Alta (imagem e manifesto) |
| Contêiner gerenciado | Gerida pela plataforma | Segundos | Por regra, pode chegar a zero | Ilimitada ou com teto de requisição | Efêmero | Médio | Baixa | Média a alta (imagem), baixa nos parâmetros |
| PaaS | Alta (vários apps por plano) | Segundos a minutos | Plano com instâncias mínimas | Ilimitada | Efêmero | Baixo a médio | Baixa | Média, depende do contrato |
| FaaS | Máxima (por invocação) | Milissegundos a segundos (partida fria) | Automática, por evento, até zero | Teto curto (minutos) | Nenhum garantido | Baixo | Muito baixa | Baixa |
| Borda | Máxima | Poucos milissegundos | Automática | Teto muito curto de CPU | Nenhum | Muito baixo | Muito baixa | Muito baixa |

Fonte dos números de FaaS e borda: Roberts (partida fria de milissegundos a segundos; teto de minutos por invocação na época do artigo) e o relato de um fornecedor de borda (partida de cerca de 5 ms para isolados leves, contra 500 ms a 10 s para funções em contêiner, dados de vendor). Todos os limites mudam com o tempo e por plano: **sempre ler a documentação vigente do serviço candidato**.

## Regras

1. **DEVE** decidir pelo **perfil da carga** antes de decidir pela tecnologia: duração, forma do tráfego (constante, em picos, esporádico), estado, latência de partida tolerada, dependências de SO ou hardware. Porque: o modelo é bom ou ruim para uma carga, não em abstrato.
2. **DEVE** tratar a **carga operacional e a competência do time** como requisito de primeira classe. Porque: um modelo que o time não consegue sustentar (atualizar nós, aplicar patch, depurar) falha em produção mesmo sendo tecnicamente adequado.
3. **DEVE** partir do modelo **mais abstrato que atenda** aos requisitos e descer em controle só quando um requisito concreto exigir. Porque: cada camada operada pelo time é custo permanente de operação, não apenas de implantação.
4. **DEVE** listar os requisitos não funcionais que **eliminam** opções (hardware especial, binário nativo, execução longa, latência de partida, residência de dados, conectividade privada) antes de comparar custo. Porque: custo só compara opções viáveis.
5. **DEVE** avaliar cada componente do sistema separadamente. Porque: uma solução completa pode e costuma usar dois ou mais modelos (mesmo guia, ver Referências).
6. **DEVE** manter o artefato e o contrato com a plataforma portáveis (processo sem estado local, configuração por ambiente, logs em fluxo, ver [02-aplicacao-de-doze-fatores](./02-aplicacao-de-doze-fatores.md)). Porque: isso reduz o custo de migrar entre modelos quando a carga mudar.
7. **DEVE** isolar a lógica de negócio da cola de plataforma (adaptador de evento, leitura de configuração, formato de requisição). Porque: em FaaS e borda o acoplamento ao fornecedor se concentra na cola, e a lógica separada migra sem reescrita.
8. **DEVERIA** validar a escolha com **teste de carga representativo** antes de fixá-la, sobretudo para FaaS e para limites de concorrência. Porque: cold start, teto de duração e teto de concorrência só aparecem sob carga realista.
9. **DEVERIA** preferir **contêiner gerenciado sem gestão de nós** ou **PaaS** como padrão para serviços de requisição/resposta sem exigência especial, quando o time não tem competência de orquestrador. Porque: entregam portabilidade de imagem e escala automática com operação baixa.
10. **DEVERIA** reservar o orquestrador completo para cenários com **justificativa explícita**: muitas cargas heterogêneas no mesmo plano de controle, controle fino de rede e agendamento, tipos de carga especiais, ou competência já instalada. Porque: é o modelo de maior carga operacional entre os que usam contêiner.
11. **DEVERIA** registrar a decisão com requisitos, alternativas descartadas, limites conhecidos e **sinais de reavaliação** (ver [decisões e documentação](../decisoes-e-documentacao/)). Porque: o modelo certo hoje deixa de servir quando o perfil da carga muda.
12. **EVITAR** FaaS para cargas de **execução longa**, **tráfego constante e alto** (a conta tende a superar servidores bem ocupados), **estado em memória**, **latência de partida crítica** sem mitigação, ou dependência de **hardware especializado**. Porque: são exatamente os limites estruturais do modelo.
13. **EVITAR** orquestrador completo "por padrão" ou "porque todo mundo usa". Porque: o custo de operar o plano de controle e os nós recai sobre o time, independentemente do tamanho da carga.
14. **EVITAR** VM como padrão para aplicações novas sem exigência de controle de SO. Porque: transfere ao time patch, capacidade e escala que outros modelos absorvem.
15. **EVITAR** fragmentar em muitos modelos sem ganho mensurável. Porque: cada modelo adicional soma ferramentas de implantação, observabilidade, segurança e competências distintas.
16. **DEVE** tratar a execução na borda como **extensão** de um modelo central (filtro, roteamento, personalização, cache, validação), não como substituto, salvo quando a lógica inteira cabe nos limites do runtime. Porque: o runtime de borda restringe linguagem, CPU, memória e acesso a dados centralizados.

## Decisões

### Árvore de decisão (primeiro filtro)

```
1. A carga é legada, não recompilável, ou exige SO/kernel/hardware específico?
   sim -> VM (ou físico, se exigir hardware dedicado). Fim.
   não -> 2
2. É uma migração para a nuvem sem poder alterar o código?
   sim -> rehospedar (VM ou PaaS que aceite o formato atual). Otimizar depois.
   não -> 3
3. A carga é orientada a evento, curta (abaixo do teto da plataforma), sem estado local,
   com tráfego irregular?
   sim -> FaaS. Se o código cabe nos limites de um runtime leve e a latência
          geográfica importa -> borda.
   não -> 4
4. É serviço de requisição/resposta, trabalho contínuo, ou tarefa em lote?
   -> 5
5. O time precisa de recursos do orquestrador (agendamento fino, afinidade, controle de
   rede por política, muitos componentes distintos no mesmo plano) E tem competência?
   sim -> contêiner em orquestrador.
   não -> 6
6. O artefato é imagem de contêiner ou precisa ser portável por imagem?
   sim -> contêiner gerenciado sem gestão de nós.
   não -> PaaS.
```

O resultado da árvore é **ponto de partida**: o candidato inicial pode não servir e então a análise se amplia para outros modelos (guia citado em Referências).

### Por perfil de carga

| Se a carga é | Faça | Senão |
|---|---|---|
| API de requisição/resposta, tráfego moderado a alto e estável | Contêiner gerenciado ou PaaS; orquestrador se houver exigência | VM bem ocupada se houver exigência de SO |
| Evento esporádico (arquivo chegou, mensagem na fila, webhook) | FaaS | Contêiner gerenciado com escala a zero, se a duração passar do teto |
| Processamento em lote longo ou paralelo | Tarefa em contêiner (gerenciada ou no orquestrador), ou serviço de lote | VM temporária se exigir hardware especial |
| Tráfego imprevisível com picos fortes e baixa média | FaaS ou contêiner gerenciado com escala a zero | Capacidade ociosa paga em VM/orquestrador é o custo da alternativa |
| Latência de partida crítica (milissegundos, sem tolerar partida fria) | Instâncias quentes (mínimo de instâncias, concorrência provisionada) ou modelo com instância permanente | Borda com runtime leve, se couber |
| Conexões longas (websocket, streaming) | Contêiner (gerenciado ou orquestrado), PaaS com suporte, VM | FaaS só se a plataforma oferecer conexão persistente e dentro dos limites |
| Carga com estado em memória grande ou afinidade de sessão | Contêiner ou VM com estado externalizado quando possível | Reprojetar para estado externo antes de migrar para FaaS |
| Requer GPU ou hardware especializado | VM ou orquestrador com nós especializados | Serviço gerenciado que ofereça o hardware, verificado caso a caso |
| Latência geográfica e lógica pequena (roteamento, autenticação leve, personalização) | Borda | Modelo central com cache na borda |
| Pesquisa e desenvolvimento sem equipe de operação | PaaS ou FaaS | Contêiner gerenciado |

### Por maturidade do time

| Se o time | Faça | Senão |
|---|---|---|
| Tem pouca experiência em operação | PaaS, FaaS ou contêiner gerenciado | Contratar/formar competência antes de adotar orquestrador |
| Tem operação de infraestrutura forte (SO, rede) | VM ou orquestrador conforme a carga | Qualquer modelo; a operação deixa de ser o gargalo |
| Já opera um orquestrador e tem várias equipes dependentes | Reaproveitar o orquestrador para novas cargas | Evitar abrir um segundo modelo sem ganho |
| Tem competência de plataforma centralizada | Plataforma interna que oferece um contrato único sobre o modelo escolhido | Cada equipe escolhe dentro de uma lista curta aprovada |
| É pequeno e a carga é pequena | Modelo mais abstrato que atenda | Orquestrador só com justificativa documentada |

### Por requisito não funcional

| Se o requisito é | Faça | Senão |
|---|---|---|
| Isolamento forte entre locatários ou cargas não confiáveis | Isolamento por VM ou microVM (ver [04-isolamento-e-virtualizacao](./04-isolamento-e-virtualizacao.md)) | Contêiner com políticas adicionais, sabendo que compartilha kernel |
| Deny-by-default de rede entre componentes colocalizados | Orquestrador com política de rede | Contêiner gerenciado só se houver fronteira de segurança única por ambiente |
| Portabilidade entre fornecedores | Imagem de contêiner + configuração externa; lógica separada da cola | FaaS e PaaS proprietário aceitam custo de reescrita da cola |
| Multi-região | Duplicar a plataforma por região e rotear por camada externa | Nenhum dos modelos avaliados na fonte oferece região múltipla nativa |
| Conectividade privada e híbrida | Verificar suporte do serviço concreto (ver [27-conectividade-privada-e-trafego-de-saida](./27-conectividade-privada-e-trafego-de-saida.md)) | Escolher VM ou orquestrador, onde o controle de rede é maior |
| Conformidade que exige controle de patch e auditoria do host | VM ou orquestrador | Modelos gerenciados, se o fornecedor atender o requisito |

### Combinar modelos

| Se | Faça | Senão |
|---|---|---|
| O sistema tem componentes com perfis muito diferentes (API estável, tarefas de evento, borda) | Um modelo por perfil, com **uma plataforma de operação comum** (mesma esteira de entrega, mesmo padrão de log, métrica e tracing, mesma identidade) | Um único modelo, aceitando ineficiência pontual |
| Há processamento por evento ao lado de serviços estáveis | FaaS para o evento, contêiner/PaaS para o serviço, comunicação por fila ou API | Tudo em contêiner com escala por regra |
| A borda precisa de decisão rápida e o núcleo é central | Borda para filtro/roteamento/cache, núcleo no modelo central | Tudo central com CDN estático |
| Existe legado em VM | Estrangular aos poucos: novos componentes em modelo mais abstrato, legado atrás de interface estável (ver [integracao-e-legado](../integracao-e-legado/)) | Manter em VM e isolar |

Para evitar a **fragmentação operacional**: limitar a uma lista curta aprovada de modelos, padronizar o contrato de implantação (artefato, configuração, saúde, logs), padronizar observabilidade e segurança em todos eles, e exigir justificativa para introduzir um modelo novo.

### Sinais de que o modelo deixou de servir e como migrar

| Sinal observável | Indica | Migração típica |
|---|---|---|
| Conta de FaaS ou de contêiner gerenciado subindo com tráfego estável e alto | Carga constante favorece capacidade reservada | FaaS para contêiner gerenciado ou orquestrado; ver [custo-e-eficiencia](../custo-e-eficiencia/) |
| Execuções batendo no teto de duração; reprocessamentos; fragmentação artificial do trabalho | Duração incompatível com FaaS | Tarefa em contêiner ou orquestrador |
| Partida fria causando violações de latência mesmo com mitigação | Modelo sem instância quente inadequado | Instâncias mínimas, contêiner permanente ou VM |
| Time gasta tempo relevante atualizando nós, resolvendo incidente de cluster | Carga operacional acima da capacidade | Contêiner gerenciado sem gestão de nós ou PaaS |
| Limites da plataforma (rede, hardware, conexões, política de segurança) bloqueando requisitos | Controle insuficiente | Subir em controle: PaaS para contêiner gerenciado para orquestrador para VM |
| Parte da frota em VMs mal ocupadas com picos curtos | Capacidade ociosa | Contêiner, PaaS ou FaaS por componente |
| Vários times com cargas heterogêneas sofrendo vizinhança ruidosa em plano compartilhado | Falta de isolamento | Planos separados ou orquestrador com isolamento por política |
| Dependência de APIs proprietárias dificultando mudança de fornecedor | Acoplamento excessivo | Isolar a cola e mover a lógica para artefato portável |

Passos de uma migração segura:

1. Confirmar o artefato como **portável** (sem estado local, configuração externa).
2. Mover primeiro o componente de **menor risco e maior ganho**.
3. Rodar **em paralelo** com roteamento gradual e métrica de comparação.
4. Manter o caminho de volta até a nova plataforma provar o perfil de carga.
5. Atualizar o registro da decisão.

> Nota (posição minoritária): parte da literatura de pesquisa em nuvem (Jonas et al.) prevê que o modelo sem servidor tende a **dominar** a computação em nuvem, tratando as limitações atuais como obstáculos solucionáveis. Hellerstein et al. criticam a primeira geração por conflitos com computação orientada a dados, código aberto e hardware customizado. A posição dominante na prática de arquitetura, adotada aqui, é **escolher por carga e competência** e tratar FaaS como uma opção forte para cargas de evento e picos, não como padrão universal.

> Nota (posição minoritária): alguns defendem o orquestrador completo como plataforma única para todos os serviços, por padronização. A posição dominante nas fontes é que isso só compensa com cargas heterogêneas e competência instalada. Newman observa que muitos adotaram orquestradores esperando resolver problemas de arquitetura que eles não resolvem.

> Nota (posição minoritária): o ponto de equilíbrio entre FaaS e capacidade reservada é frequentemente citado como "ocupação média" aproximada. Não há limiar universal: calcule com o preço vigente e o perfil real (ver [custo-e-eficiencia](../custo-e-eficiencia/)).

## Checklist

**Ao planejar**

- [ ] Perfil da carga descrito: duração, forma do tráfego, picos, latência de partida tolerada, estado, conexões longas.
- [ ] Requisitos eliminatórios listados (hardware, binário nativo, kernel, residência de dados, rede privada).
- [ ] Competência e capacidade operacional do time avaliadas por modelo candidato.
- [ ] Cada componente avaliado separadamente; combinação de modelos justificada, se houver.
- [ ] Limites vigentes do serviço concreto lidos (duração, memória, concorrência, tamanho de pacote, conexões) e comparados à carga.
- [ ] Teste de carga representativo planejado para validar partida fria, concorrência e escala.
- [ ] Plano de portabilidade definido: o que está acoplado ao fornecedor e onde fica a cola.
- [ ] Padrão comum de entrega, observabilidade e segurança definido para todos os modelos usados.
- [ ] Decisão registrada com alternativas descartadas e sinais de reavaliação.

**Ao revisar**

- [ ] O modelo é o mais abstrato que atende aos requisitos?
- [ ] Há requisito que elimine o modelo escolhido e foi ignorado?
- [ ] A lógica de negócio está separada da cola de plataforma?
- [ ] Estado está fora da instância e a execução tolera reinício e escala?
- [ ] Os custos de operação (patch, atualização de nós, plantão) estão atribuídos a alguém?
- [ ] Os sinais de reavaliação estão monitorados (custo por requisição, taxa de timeout, latência de partida)?
- [ ] O número de modelos distintos em produção é o mínimo necessário?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Orquestrador completo para um único serviço pequeno, com um engenheiro parcial cuidando dele | Contêiner gerenciado sem gestão de nós ou PaaS |
| FaaS rodando tráfego constante e alto, com conta crescendo linearmente | Reavaliar custo; mover para capacidade reservada em contêiner |
| Função dividida artificialmente em passos encadeados só para caber no teto de duração | Tarefa em contêiner com duração livre |
| Função que mantém cache grande ou sessão em memória, com acertos erráticos | Externalizar estado (cache distribuído, armazenamento) ou trocar de modelo |
| Gateway de entrada com lógica de aplicação configurada nele, difícil de testar e versionar | Mover lógica para código versionado e testável; gateway só roteia |
| VM por aplicação, sem automação, com patch manual | Imagem imutável e automação, ou migrar para modelo mais abstrato |
| Escolha por moda ("todos usam") sem registro de requisitos | Reescrever a decisão por perfil de carga e competência |
| Cada equipe escolhendo seu modelo e ferramenta sem lista aprovada | Lista curta de modelos e contrato comum de implantação |
| Lógica de negócio espalhada em configuração proprietária e gatilhos do fornecedor | Extrair para artefato portável; reduzir a cola a adaptadores |
| Assumir "sem servidor" como "sem operação" e ignorar monitoramento, segurança e rede | Planejar observabilidade, permissões mínimas, limites de concorrência e rede desde o início |
| Teste de integração só em simulador local, sem validar na plataforma real | Ambiente real de teste com carga representativa |
| Uma conta de FaaS com concorrência ilimitada consumindo a cota de outras aplicações | Reservar ou limitar concorrência por função |
| Migração em corte único sem caminho de volta | Roteamento gradual em paralelo e rollback preservado |
| Borda tentando rodar lógica que exige acesso síncrono a dados centrais | Manter lógica no núcleo; borda só com dados locais ou em cache |

## Exemplo agnóstico

Registro de decisão por componente, em esquema neutro, para um sistema de pedidos:

```
componente: api-de-pedidos
perfil:
  trafego: estavel, 200 req/s medio, picos 3x
  duracao_requisicao: < 300 ms
  estado_local: nenhum (estado em banco e cache externos)
  conexoes_longas: nao
  latencia_partida_tolerada: nao tolera partida fria
requisitos_eliminatorios: [rede privada com o banco]
time: 4 devs, sem especialista em orquestrador
candidatos:
  - contêiner gerenciado sem gestao de nos   (operacao baixa, imagem portavel)
  - orquestrador completo                    (descartado: competencia ausente, sem exigencia de agendamento fino)
  - funcao sem servidor                      (descartado: trafego constante, partida fria inaceitavel)
decisao: contêiner gerenciado, minimo de 2 instancias quentes, escala por requisicoes concorrentes
sinais_de_reavaliacao:
  - custo mensal > custo de capacidade reservada equivalente por 3 meses
  - necessidade de politica de rede deny-by-default entre componentes
  - necessidade de hardware especializado
caminho_de_migracao: mesma imagem -> orquestrador, sem reescrita

componente: gerador-de-miniaturas
perfil:
  gatilho: arquivo novo no armazenamento de objetos
  duracao: 1 a 5 s, tamanho de arquivo limitado
  trafego: esporadico, rajadas de 500 eventos
decisao: funcao sem servidor, concorrencia maxima limitada a 50
           (para proteger o limite de contas e o armazenamento de destino)

componente: personalizacao-de-cabecalho
perfil: logica de 20 linhas, depende apenas do cookie e da geografia
decisao: execucao na borda, sobre a api central
```

Pseudocódigo da separação entre lógica e cola, que preserva portabilidade:

```
// logica pura, independente de plataforma
funcao gerar_miniatura(bytes_imagem, tamanho) -> bytes_miniatura

// cola: adaptadores por plataforma, finos e substituiveis
manipulador_funcao(evento):
    bytes = ler_objeto(evento.local)
    saida = gerar_miniatura(bytes, config.tamanho)
    escrever_objeto(config.destino, saida)

manipulador_conteiner(mensagem_da_fila):
    bytes = ler_objeto(mensagem.local)
    saida = gerar_miniatura(bytes, config.tamanho)
    escrever_objeto(config.destino, saida)
```

## Referências

**Livros**

- Sam Newman, *Building Microservices*, 2ª ed., capítulo 8 (Deployment: contêineres, orquestrador e FaaS) — https://samnewman.io/books/building_microservices_2nd_edition/ — embasa: existência do capítulo de deployment cobrindo contêineres, orquestrador e FaaS e a observação de que o orquestrador não resolve por si os problemas de microsserviços. (não aberto: citado por conhecimento consolidado; só a página oficial do livro foi aberta, sem o texto do capítulo; as regras sobre portabilidade e fragmentação operacional também têm confirmação nas outras fontes abertas)
- Justin Garrison e Kris Nova, *Cloud Native Infrastructure*, capítulos sobre infraestrutura como software e aplicações nativas de nuvem — (não aberto: citado por conhecimento consolidado) — embasa: a prática de tratar a infraestrutura como configurável e descartável (reforça a regra de artefato portável e processo descartável).
- Mark Richards e Neal Ford, *Fundamentals of Software Architecture*, capítulos sobre características de arquitetura e decisões — (não aberto: citado por conhecimento consolidado) — embasa: escolher por trade-offs de características arquiteturais e registrar a decisão.

**Artigos/papers**

- Eric Jonas et al., *Cloud Programming Simplified: A Berkeley View on Serverless Computing* (2019) — https://arxiv.org/abs/1902.03383 — embasa: definição de serverless pela transferência da administração de sistemas à plataforma e a posição de que o modelo tende a dominar a nuvem (aberto o resumo; o PDF completo não foi legível).
- Joseph M. Hellerstein et al., *Serverless Computing: One Step Forward, Two Steps Back* (CIDR 2019) — https://arxiv.org/abs/1812.03651 — embasa: a crítica de que a primeira geração do modelo conflita com computação orientada a dados, código aberto e hardware customizado (aberto o resumo; o PDF completo não foi legível).

**Blogs**

- Mike Roberts, *Serverless Architectures* (martinfowler.com) — https://martinfowler.com/articles/serverless.html — embasa: definição de BaaS e FaaS, partida fria, teto de duração, estado externalizado, limites de concorrência, acoplamento ao fornecedor, testes e depuração, e quando usar ou evitar.
- Kenton Varda, *Cloud Computing without Containers* (Cloudflare) — https://blog.cloudflare.com/cloud-computing-without-containers/ — embasa: runtimes leves de borda (isolados) com partida de poucos milissegundos, alta densidade e restrições de linguagem; dados de fornecedor, tratar com cautela.

**Sites/guias de referência**

- Azure Architecture Center, *Choose an Azure compute service* — https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/compute-decision-tree — embasa: árvore de decisão (migrar vs construir), IaaS/PaaS/FaaS e a troca controle versus facilidade, tabelas de densidade, estado, escala, habilidades e carga operacional, regionalidade da plataforma e combinação de serviços por componente.
- Azure Architecture Center, *Choose an Azure container service* — https://learn.microsoft.com/en-us/azure/architecture/guide/choose-azure-container-service — embasa: contraste entre orquestrador completo, contêiner gerenciado sem nós e PaaS, fronteira de segurança, vizinhança ruidosa em plano compartilhado, e o ajuste da escolha à competência do time.
- AWS Well-Architected Framework, seleção de solução de computação (pilar de eficiência de desempenho) — https://docs.aws.amazon.com/wellarchitected/latest/framework/perf_compute_architecture_select_compute_solution.html — embasa: instâncias, contêineres e funções como opções escolhidas por critérios e revisadas com métricas (a página aberta trazia apenas um resumo curto; detalhes de critérios confirmados nas demais fontes).
