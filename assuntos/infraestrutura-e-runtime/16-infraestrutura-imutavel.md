---
assunto: infraestrutura-e-runtime
topico: infraestrutura-imutavel
resumo: "Substituir instâncias por novas, construídas de uma imagem versionada, em vez de modificá-las em uso: elimina deriva e servidores únicos, com custos em estado, tempo de construção e diagnóstico."
quando_ler: "ao decidir como atualizar, corrigir ou configurar servidores e instâncias de computação, ou ao desenhar o ciclo de vida de uma instância descartável"
relacionados: [infraestrutura-e-runtime/05-imagens-de-conteiner, infraestrutura-e-runtime/12-armazenamento-no-runtime, infraestrutura-e-runtime/13-configuracao-em-runtime, infraestrutura-e-runtime/14-ambientes-e-paridade, infraestrutura-e-runtime/15-infraestrutura-como-codigo, infraestrutura-e-runtime/28-manutencao-e-atualizacao-da-plataforma-de-execucao, entrega-continua, seguranca-por-design, observabilidade-e-operacao]
---
# Infraestrutura imutável

## Conceitos

**Servidor imutável**: instância de computação que, depois de implantada, nunca é modificada. Qualquer mudança (correção de segurança, atualização do sistema, nova versão da aplicação, alteração de configuração) produz uma imagem nova, instâncias novas a partir dela, e as antigas são descartadas. "Instância" vale para máquina virtual, host físico provisionado por automação ou contêiner; o princípio é o mesmo.

**Servidor fênix**: instância reconstruída do zero, periodicamente ou a cada mudança, a partir de uma fonte conhecida (receita versionada ou imagem). É o degrau anterior ao imutável: a reconstrução é prática regular, mas a instância em execução ainda pode receber alterações entre reconstruções. A imutabilidade acrescenta a proibição de alterar a instância em uso.

**Servidor floco de neve**: servidor de produção configurado à mão, único e difícil de reproduzir. Resulta de correções manuais, ajustes de desempenho, edições de arquivos e atualizações acumuladas sem registro reproduzível. Consequências: não se sabe quais itens de configuração são essenciais e quais são resíduos; não se consegue subir um substituto igual quando o hardware falha; o ambiente de teste não espelha a produção; depurar e alterar é frágil e estressante; auditoria exige documentação manual.

**Deriva de configuração**: afastamento gradual da configuração real de cada instância em relação ao estado desejado ou documentado. Causas típicas: mudança manual ad hoc, dois agentes automáticos mexendo no mesmo host, aplicação de mudanças por scripts que não garantem ordem reproduzível, correções feitas em incidente e nunca registradas. A deriva transforma servidores em flocos de neve ao longo do tempo. Sintomas: comportamento imprevisível, falha ao aplicar patches ou pacotes, vulnerabilidades residuais, falhas só reproduzíveis em um host específico.

**Gerenciamento de configuração convergente**: agente ou ferramenta que compara periodicamente o estado da instância com uma descrição e corrige os desvios que souber detectar. Reduz a deriva e auto-repara, mas só enxerga o que foi declarado: arquivos, pacotes e serviços não descritos ficam fora, e não há como provar que a instância convergiu por completo ("congruência"). Também é suscetível à ordem das mudanças: a mesma lista aplicada em ordens diferentes, ou sobre bases diferentes, pode dar resultados diferentes, porque a própria ferramenta modifica o ambiente em que roda.

**Congruência**: estado em que cada instância corresponde exatamente a uma descrição completa e ordenada do seu estado em disco. A infraestrutura imutável obtém congruência por construção: a instância nasce de uma imagem que é o artefato e não muda depois.

**Modelo mental**: o estado completo de uma instância tem três componentes, mantidos separados:

1. **Imagem base**: sistema, dependências e a aplicação, tudo versionado, testado e imutável.
2. **Configuração de partida**: pequeno conjunto de valores que diferenciam instâncias do mesmo papel (ambiente, endereços, segredos, identidade), injetados no momento da criação. Ver [configuração em runtime](./13-configuracao-em-runtime.md).
3. **Dados**: tudo que precisa sobreviver à instância, fora dela. Ver [armazenamento no runtime](./12-armazenamento-no-runtime.md).

**Embutir na imagem (bake) versus configurar na partida (fry)**: bake instala o máximo possível na construção da imagem; fry parte de uma imagem genérica e instala/configura a cada partida. Bake dá partida rápida, resultado idêntico e menos dependências externas na hora de escalar ou se recuperar; fry dá imagens genéricas e menos imagens para manter, mas partida lenta, falha se uma fonte externa estiver fora do ar e resultado que pode variar com o tempo. Na prática combinam-se: a imagem leva tudo que muda devagar, a partida leva só o que varia por instância ou ambiente.

**Por que existe**: tratar instâncias como valores (criados, usados, descartados) em vez de variáveis mutáveis torna o sistema mais fácil de raciocinar, como estruturas de dados imutáveis em programação funcional. O estado "conhecido" é restaurado por substituição em vez de ser reconstituído por remendos, e o artefato testado é exatamente o artefato executado, na mesma lógica da entrega contínua (construir uma vez, promover o mesmo artefato).

**Escopo**: este tópico trata do princípio e das decisões de operar instâncias descartáveis. Construção de imagens de contêiner: [imagens de contêiner](./05-imagens-de-conteiner.md). Ferramental e estado de infraestrutura declarativa: [infraestrutura como código](./15-infraestrutura-como-codigo.md). Troca gradual de versões (azul/verde, canário) e rollback: [entrega contínua](../entrega-continua/). Acesso humano controlado a produção: [segurança por design](../seguranca-por-design/) e [observabilidade e operação](../observabilidade-e-operacao/).

## Regras

1. **DEVE** tratar toda instância de produção como descartável e proibir modificação no lugar (correção, configuração, implantação manual). Porque: cada alteração manual cria deriva e instâncias únicas, e o ponto da técnica é que o que roda é exatamente o que foi testado.
2. **DEVE** produzir a imagem por um processo automatizado e versionado, a partir de uma descrição em controle de versão, e identificá-la com versão imutável (nunca reutilizar um rótulo para conteúdo diferente). Porque: sem construção reproduzível a imagem vira o novo floco de neve.
3. **DEVE** testar a imagem antes de promover, no mesmo conjunto de verificações usado para qualquer artefato, e promover a mesma imagem entre ambientes. Porque: uma imagem defeituosa se propaga para todas as instâncias criadas dela; reconstruir por ambiente anula a garantia.
4. **DEVE** aplicar correções de segurança e atualizações de sistema reconstruindo a imagem e substituindo as instâncias, e DEVE ter um processo para reconstruir periodicamente mesmo sem mudança de aplicação. Porque: imagens envelhecem; sem reconstrução regular as correções de dependências não chegam e a vulnerabilidade permanece embutida.
5. **DEVE** manter fora da instância todo dado que precise sobreviver a ela: dados de negócio, logs, métricas, traços, arquivos enviados, sessões. Porque: a instância será destruída a qualquer momento e o que estiver só nela se perde.
6. **DEVE** manter a configuração por instância mínima, externa à imagem, injetada na criação e testável. Porque: configuração em excesso reintroduz variação entre instâncias; configuração demais embutida obriga a reconstruir a imagem a cada ambiente.
7. **DEVE** manter segredos fora da imagem. Porque: a imagem é distribuída, copiada e retida; um segredo embutido vaza com ela e não pode ser rotacionado sem nova imagem.
8. **DEVE** tornar rápida e automática a criação de instância a partir da imagem, e medir o tempo de partida. Porque: a substituição só é viável como rotina se for barata; partida lenta empurra a equipe a remendar no lugar.
9. **DEVE** desabilitar ou restringir o acesso interativo (shell remoto) a instâncias de produção por padrão; quando necessário para diagnóstico, DEVE ser temporário, concedido, auditado, e a instância tocada DEVE ser tratada como contaminada e substituída depois. Porque: o acesso interativo é o canal por onde a deriva entra, e a instância alterada à mão deixa de ser a imagem testada.
10. **DEVE** detectar deriva em recursos de infraestrutura (alterações fora do processo) e tratá-la como incidente de processo: corrigir a causa e substituir, não só remendar. Porque: uma única alteração não registrada derruba a premissa de que a instância é igual à imagem.
11. **DEVERIA** evoluir a imagem sempre para a frente (nova versão com a correção), em vez de editar versões já implantadas. Porque: editar o passado é causa comum de divergência entre hosts e quebra a rastreabilidade.
12. **DEVERIA** forçar a substituição por tempo de vida máximo da instância e exercitar a reconstrução regularmente. Porque: reconstrução rara apodrece (receitas que ninguém roda falham quando se precisa delas) e o tempo de vida máximo limita a janela de comprometimento.
13. **DEVERIA** combinar bake e fry: embutir o que muda devagar (sistema, dependências, aplicação) e deixar para a partida só o que varia por instância. Porque: é o ponto de equilíbrio entre partida rápida e número de imagens.
14. **DEVERIA** usar a imagem mais enxuta que atenda à carga (poucos pacotes, sem ferramentas de construção, sem serviços desnecessários). Porque: menos componentes significam menos correções a aplicar e menos superfície de ataque.
15. **DEVERIA** definir como o sistema se comporta durante a substituição (drenagem, ordem, limite de instâncias trocadas por vez), reutilizando [desligamento gracioso](./11-desligamento-gracioso.md) e [verificações de saúde e prontidão](./10-verificacoes-de-saude-e-prontidao.md). Porque: substituir é a operação mais frequente do sistema e não pode causar indisponibilidade.
16. **EVITAR** corrigir instâncias de produção "só dessa vez". Porque: a exceção silenciosa é exatamente como se cria o floco de neve.
17. **EVITAR** que a instância baixe e instale código ou dependências sem versão fixa na partida. Porque: duas instâncias iniciadas em momentos diferentes ficam diferentes, e a partida passa a depender da disponibilidade de fontes externas.
18. **EVITAR** impor imutabilidade estrita a cargas com estado local pesado ou a ambientes em que construir e substituir é lento ou impossível (ver Decisões). Porque: o custo supera o ganho; nesses casos use configuração convergente e reconstrução periódica.
19. **EVITAR** tratar a imutabilidade como substituta de teste da imagem e de monitoração. Porque: imutável garante "igual à imagem", não "correta".

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Carga sem estado local, instâncias numerosas e intercambiáveis | Imutabilidade estrita: imagem pronta, substituição em toda mudança | Avalie fênix ou convergente conforme as linhas abaixo |
| Carga com estado local grande (banco, fila, sistema de arquivos distribuído) | Separar o volume de dados do ciclo de vida da instância, ou usar serviço gerenciado; trocar instâncias de forma controlada (uma por vez, com ressincronização) | Se não for possível separar, tratar como fênix/convergente e aceitar menos substituição |
| Partida a partir da imagem leva minutos e a escala precisa reagir em segundos | Embutir mais na imagem (bake), manter instâncias pré-aquecidas | Se o tempo continuar alto, reduzir dependências da imagem ou usar modelo de computação de partida mais rápida ([modelos de computação](./03-modelos-de-computacao-e-criterios-de-escolha.md)) |
| Parte do software exige ativação, licença ou configuração interativa por host | Isolar essa parte na configuração de partida; se impossível, convergente nesses hosts | Aceitar exceção documentada e tratar o host como fênix com reconstrução periódica |
| Ambiente legado, hosts físicos, sem automação de construção | Adotar gerenciamento de configuração convergente para reduzir deriva e caminhar para imagens | Congelar o legado e planejar migração ([integração e legado](../integracao-e-legado/)) |
| Imagem precisa variar por ambiente | Mesma imagem, configuração de partida diferente | Se a diferença for de conteúdo, tratar como papéis distintos, não como flag escondida |
| Alteração urgente em produção durante incidente | Substituir por nova imagem pelo caminho rápido do pipeline (a rota de emergência também é automática) | Se ajuste manual for inevitável, registrar, substituir a instância depois e rever por que o caminho rápido não bastou |
| Diagnóstico exige olhar dentro da instância | Isolar a instância (retirar do tráfego), acesso temporário e auditado, coletar evidência, descartar | Se o acesso for rotineiro, melhorar telemetria ([observabilidade e operação](../observabilidade-e-operacao/)) |
| Cargas efêmeras e curtas (processamento em lote, funções) | Imutabilidade vem de graça: a unidade de execução já nasce da imagem | Verificar se a imagem é reconstruída com a frequência que a política de correções exige |
| Frota pequena e estável, equipe sem automação de imagem | Convergente com reconstrução periódica pode custar menos que construir o pipeline de imagens | Reavalie ao crescer ou ao exigir auditoria forte |

> Nota (posição minoritária): parte dos autores trata a distinção entre fênix e imutável como gradual e defende que reaplicar configuração é mais rápido e menos disruptivo que reconstruir, devendo coexistir com a reconstrução. Registre isso como uso de convergente para correção rápida de desvios menores e de substituição para mudanças relevantes e reconstruções periódicas. Há também a ressalva de que a vantagem da imutabilidade é sustentada em boa parte por evidência empírica informal, não por medições controladas; adote por causa dos mecanismos descritos (reprodutibilidade, estado conhecido), não por dogma.

> Nota (terminologia): o termo "servidor imutável" é atribuído a um colega de Martin Fowler (Ben Butler-Cole) e apresentado por Kief Morris; Chad Fowler popularizou "infraestrutura imutável" e "componentes descartáveis". Uso corrente: servidor imutável = a instância não é alterada depois de implantada; infraestrutura imutável = a regra aplicada a toda a camada de execução.

### Aplicando correções de segurança sem modificar

1. Alterar a descrição da imagem (ou a base) com a correção; construir nova versão.
2. Executar testes automatizados e verificações de segurança na imagem.
3. Promover a mesma imagem por ambientes.
4. Substituir as instâncias de produção gradualmente (estratégia de troca em [entrega contínua](../entrega-continua/)).
5. Retirar a versão antiga do uso, mantendo-a apenas pelo período de retorno definido em [entrega contínua](../entrega-continua/).
6. Rastrear quais versões de imagem estão em execução; qualquer instância de versão antiga fora da janela é alerta.

Se uma correção crítica não puder esperar o ciclo normal, a rota de emergência usa o mesmo pipeline com menos etapas de aprovação, não o acesso interativo.

### O que fica na imagem e o que fica na partida

| Item | Onde | Motivo |
|---|---|---|
| Sistema, bibliotecas, runtime da aplicação, aplicação | Imagem | Mudam devagar; precisam ser testados juntos |
| Agentes de monitoração e de coleta de logs | Imagem | São parte da versão testada; apontam para destino configurado na partida |
| Identidade e papel da instância, ambiente, endereços de dependências | Partida | Variam por instância ou por ambiente |
| Segredos e credenciais | Partida (de um cofre, com identidade da instância), com releitura ao vencer o cache ou, uma vez, após falha de autenticação | Não devem ser copiados com a imagem nem exigir rebuild para rotação; instância de vida longa não pode ficar presa ao valor revogado ([gestão de segredos](../seguranca-por-design/10-gestao-de-segredos.md), regra 15) |
| Parâmetros operacionais que mudam sem nova versão | Partida ou serviço de configuração externo | Evitam reconstruir por ajuste |
| Dados de negócio | Fora da instância | Sobrevivem à substituição |
| Código e dependências baixados da rede na partida | Evitar | Variação e dependência externa na partida |

### Estado e dados em instâncias descartáveis

- **Dados duráveis**: armazenamento externo e gerenciado, ou volume de dados que se desanexa da instância antiga e se anexa à nova. Ver [armazenamento no runtime](./12-armazenamento-no-runtime.md).
- **Logs, métricas, traços**: enviados para fora continuamente; a instância não é fonte de verdade.
- **Sessão e cache**: em armazenamento compartilhado ou reconstruíveis; perder o cache local na substituição deve ser tolerado.
- **Cargas com estado local replicado**: a substituição precisa respeitar o protocolo de replicação (uma instância por vez, esperar ressincronização antes de trocar a próxima).
- **Estado transitório de trabalho**: tarefas em andamento devem ser reentregues ou concluídas na drenagem ([desligamento gracioso](./11-desligamento-gracioso.md)).

## Checklist

**Ao planejar**

- [ ] Cada tipo de instância tem uma imagem com descrição em controle de versão e construção automatizada.
- [ ] Está decidido o que entra na imagem e o que entra na partida, por tabela de itens.
- [ ] Todo dado durável tem lar fora da instância (inclusive logs e arquivos enviados).
- [ ] A configuração por instância é mínima, externa e testável.
- [ ] Segredos são obtidos na partida por identidade da instância, não embutidos.
- [ ] O tempo de construção e o de partida estão medidos e dentro do orçamento exigido por escala e recuperação.
- [ ] Existe política de reconstrução periódica e de tempo de vida máximo da instância.
- [ ] O caminho de correção urgente é o mesmo pipeline.
- [ ] Está definido quem pode obter acesso interativo, por quanto tempo, com qual auditoria, e o que acontece com a instância depois.
- [ ] Cargas com estado têm plano próprio (volume desanexável, serviço gerenciado ou convergente).
- [ ] Há decisão explícita de onde a imutabilidade estrita não compensa e o que a substitui.

**Ao revisar**

- [ ] Nada em produção é alterado no lugar (permissões de modificação removidas, não só desencorajadas).
- [ ] A imagem em produção é a mesma promovida pelos ambientes anteriores (mesmo identificador).
- [ ] Rótulos de versão de imagem não são reutilizados para conteúdo diferente.
- [ ] A imagem contém só o necessário e passou por verificação de vulnerabilidades.
- [ ] Não há segredo na imagem nem no histórico de construção.
- [ ] Há detecção de deriva e alerta para instâncias fora do estado esperado ou com imagem antiga.
- [ ] A idade máxima de imagens em execução é monitorada.
- [ ] A substituição de uma instância não causa perda de dados nem indisponibilidade (testada).
- [ ] O acesso interativo, se existir, é excepcional, registrado e seguido de substituição.
- [ ] A reconstrução completa de um ambiente a partir da descrição foi exercitada recentemente.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Alguém "entra" na instância de produção para ajustar um arquivo | Mudar a descrição da imagem ou a configuração de partida, substituir; remover o acesso de escrita |
| Instâncias do mesmo papel com versões ou pacotes diferentes | Substituir todas pela mesma imagem versionada; alertar sobre desvio de versão |
| Imagem construída à mão ou na máquina de alguém | Construção automatizada em pipeline, descrição versionada |
| Rótulo "mais recente" ou rótulo reutilizado em produção | Identificador imutável por versão; implantar por identificador |
| Partida baixa pacotes sem versão fixa | Embutir na imagem ou fixar versão e origem verificada |
| Segredo ou credencial dentro da imagem | Remover, rotacionar, obter na partida por identidade |
| Logs ou uploads gravados só em disco local | Enviar para fora continuamente; armazenamento durável fora da instância |
| Imagem nunca reconstruída ("está estável") | Reconstrução periódica e tempo de vida máximo; alerta de idade |
| Receita de construção que ninguém executa há meses | Exercitar reconstrução em rotina; tratar falha como defeito |
| Configuração por instância extensa e manual | Reduzir, nomear, validar; mover para o que é realmente variável |
| Uma imagem por ambiente com conteúdo diferente | Mesma imagem; só a configuração de partida difere |
| Ferramenta convergente "no lugar" aplicada sobre instâncias que ninguém reconstrói | Reconstruir de uma base conhecida e aplicar a ferramenta só na construção da imagem |
| Substituição manual, lenta e com medo | Automatizar, medir, reduzir tempo de partida; substituição vira rotina |
| Estrito sobre banco de dados sem separar o dado | Volume de dados desanexável ou serviço gerenciado; trocar com ressincronização |
| Acesso interativo permanente "por segurança" | Acesso temporário e auditado; telemetria suficiente para dispensar |
| Imagem enorme com ferramentas de construção e depuração | Imagem enxuta; ferramentas de depuração fora do caminho de produção |
| Correção urgente aplicada à mão e nunca refletida na imagem | Refletir na descrição, nova versão, substituir; tratar como incidente de processo |
| Deriva só descoberta quando algo quebra | Detecção de deriva automática e alerta |

## Exemplo agnóstico

Descrição de imagem (pseudocódigo) e fluxo de substituição.

```
# imagem "servico-pedidos" — descrição versionada
base:        imagem-base-sistema@versao_fixa
instalar:    pacotes@versoes_fixas
copiar:      artefato-da-aplicacao@versao_da_build
instalar:    agente-de-logs@versao_fixa           # destino lido na partida
remover:     ferramentas-de-construcao, shell-interativo-remoto
testes:      [verificacao_de_vulnerabilidades, teste_de_fumaça, teste_de_partida]
saida:       imagem identificada por conteudo-hash (imutável)

# configuração de partida (injetada na criação, fora da imagem)
ambiente      = "producao"
endereco_db   = <de configuração externa>
segredo_db    = obter_de_cofre(identidade_da_instancia)
destino_logs  = "coletor-central"
```

```
função atualizar_servico(nova_imagem, alvo = instâncias com outra imagem):
    obter posse exclusiva do serviço, renovada enquanto roda, ou desistir   # uma por vez; perdeu a posse: parar
    garantir(testes_passaram(nova_imagem))
    para cada lote de alvo (tamanho limitado):
        criar instâncias_novas a partir de nova_imagem com config_de_partida
        se não esperar(instâncias_novas.prontas, até PRAZO_DE_PARTIDA):
            descartar instâncias_novas; alertar; parar          # as antigas não saíram do tráfego
        mover o tráfego do lote para as novas                   # as antigas continuam prontas, sem tráfego
        observar taxa_de_erro(instâncias_novas) por JANELA
        se taxa_de_erro > limite ou não há métrica:
            devolver o tráfego às antigas; drenar e descartar as novas; alertar; parar
        drenar instâncias_antigas (até PRAZO_DE_DRENAGEM) e descartar
    registrar(versão_em_producao = nova_imagem.id)

# lote já concluído: voltar = atualizar_servico(imagem_anterior)
# queda no meio: reexecutar; as novas já prontas contam no lote e o alvo encolhe

# correção de segurança = mesma função, com a imagem reconstruída da base corrigida
# acesso interativo = exceção: desviar instância do tráfego, abrir sessão temporária auditada,
#                     coletar evidência, descartar a instância ao final
```

```
# rotina de higiene
a cada dia:
    vencidas = instâncias com imagem_id != imagem_vigente ou idade > vida_maxima(instância)
    se vencidas não vazio e nenhuma atualização em curso:
        atualizar_servico(imagem_vigente, alvo = vencidas)      # em lotes, com as mesmas checagens
    # vida_maxima(instância) = TEMPO_MAXIMO menos um sorteio fixo por instância (0 a 20%),
    # para as criadas juntas não vencerem juntas
    para cada recurso: se estado_real != estado_declarado: alertar(deriva)
a cada semana (ou ao sair correção da base): reconstruir imagem
```

## Referências

**Livros**

- Kief Morris, *Infrastructure as Code* (2ª ed.), capítulo sobre gerenciamento de mudanças em servidores (padrões de servidor imutável, bake e fry, reconstrução) — https://www.thoughtworks.com/en-br/insights/books/infrastructure-as-code-2nd-edition — embasa: contexto do livro e a abordagem de mudar infraestrutura por expansão e contração (página oficial aberta; texto do capítulo não aberto: citado por conhecimento consolidado; a distinção entre servidor imutável, fênix e bake/fry foi confirmada nas fontes abaixo).

**Artigos/papers**

- Steve Traugott e Lance Brown, *Why Order Matters: Turing Equivalence in Automated Systems Administration* (LISA 2002) — https://www.usenix.org/legacy/events/lisa02/tech/full_papers/traugott/traugott_html/index.html — embasa: divergência, convergência e congruência; limites do gerenciamento convergente; importância da ordem das mudanças; avançar sempre para a frente; reconstruir em vez de remendar.

**Blogs**

- Kief Morris, *ImmutableServer*, martinfowler.com/bliki — https://martinfowler.com/bliki/ImmutableServer.html — embasa: definição de servidor imutável, imagem como artefato, tratamento de dados e configuração por instância.
- Martin Fowler, *PhoenixServer* — https://martinfowler.com/bliki/PhoenixServer.html — embasa: reconstrução periódica, relação com deriva, convivência com reaplicação de configuração.
- Martin Fowler, *SnowflakeServer* — https://martinfowler.com/bliki/SnowflakeServer.html — embasa: causas e problemas do servidor único, restrição de acesso interativo, receitas versionadas.
- Chad Fowler, *Trash Your Servers and Burn Your Code: Immutable Infrastructure and Disposable Components* — https://chadfowler.com/articles/trash-your-servers-and-burn-your-code.html — embasa: raciocínio por imutabilidade, correção por substituição, riscos e limites reconhecidos.

**Sites/guias de referência**

- AWS Well-Architected Framework, pilar de confiabilidade, REL08-BP04 *Deploy using immutable infrastructure* — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_tracking_change_management_immutable_infrastructure.html — embasa: proibição de mudança no lugar, benefícios, detecção de deriva, desligar acesso remoto.
- AWS, *Prebaking vs. bootstrapping AMIs* (Overview of Deployment Options) — https://docs.aws.amazon.com/whitepapers/latest/overview-deployment-options/prebaking-vs.-bootstrapping-amis.html — embasa: embutir na imagem versus configurar na partida e a combinação dos dois.
