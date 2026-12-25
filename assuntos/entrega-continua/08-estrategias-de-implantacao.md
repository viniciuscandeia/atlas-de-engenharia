---
assunto: entrega-continua
topico: estrategias-de-implantacao
resumo: "Formas de trocar a versão em execução (recriação, atualização gradual, blue/green, canário, tráfego espelhado, lançamento oculto, anéis) e seus compromissos de capacidade, reversão, exposição a erro e compatibilidade entre versões."
quando_ler: "ao escolher como colocar uma versão nova em produção, ao desenhar a etapa de implantação de um pipeline ou ao decidir como tratar banco compartilhado, filas e tarefas agendadas durante a troca"
relacionados: [entrega-continua/04-pipeline-de-implantacao, entrega-continua/07-feature-flags, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/10-compatibilidade-entre-versoes-durante-a-implantacao, entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao, entrega-continua/12-rollback-e-roll-forward, entrega-continua/17-antipadroes-e-criterios-de-escolha-em-entrega, infraestrutura-e-runtime, resiliencia-e-tolerancia-a-falhas, mensageria-e-processamento-assincrono]
---
# Estratégias de implantação

## Conceitos

**Implantação (deploy)** é colocar um artefato novo para executar em produção. **Liberação (release)** é expor o comportamento novo aos usuários. Parte das estratégias abaixo acopla as duas coisas (a troca de tráfego é a liberação); outras as separam (lançamento oculto: o código roda, mas o usuário não vê). Ver [feature flags](./07-feature-flags.md).

Toda estratégia é uma resposta a quatro perguntas:

1. **Como o tráfego (ou o trabalho) passa da versão antiga para a nova?** Mecanismo de troca: roteador, balanceador, DNS, ponderação, regra por coorte, substituição de instâncias.
2. **Quantos usuários ficam expostos a um defeito antes de ele ser detectado?** Raio de exposição.
3. **Em quanto tempo e a que custo se volta atrás?** Velocidade de reversão (aprofundada em [rollback e roll-forward](./12-rollback-e-roll-forward.md)).
4. **Duas versões executam ao mesmo tempo?** Se sim, tudo que elas compartilham (banco, cache, fila, contratos, arquivos) precisa tolerar ambas. Aprofundado em [compatibilidade entre versões](./10-compatibilidade-entre-versoes-durante-a-implantacao.md) e [migrations sem downtime](./11-migrations-sem-downtime-coordenadas-com-a-implantacao.md).

### Catálogo

**Recriação (substituição total).** Para todas as instâncias antigas, sobe todas as novas. Há janela de indisponibilidade. Nunca existem duas versões servindo ao mesmo tempo. Troca de tráfego: nenhuma (o serviço fica fora do ar entre as versões).

**Atualização gradual (rolling).** Substitui instâncias em lotes, no mesmo ambiente. Em cada passo, retira-se um lote antigo do balanceamento e entra um lote novo. Parâmetros típicos: quantas instâncias extras podem existir (excedente) e quantas podem faltar (indisponibilidade tolerada) durante a troca. Há **frota mista** durante todo o processo. Reversão: repetir o processo no sentido contrário, na mesma velocidade da subida. Capacidade extra: pequena (um lote). Exposição: cresce a cada lote, sem controle fino sobre quem é atendido pela versão nova.

**Blue/green.** Dois ambientes de produção equivalentes; só um recebe tráfego. A versão nova sobe e é verificada no ambiente ocioso; em seguida o roteamento passa **de uma vez** para ele. O ambiente antigo permanece intacto como alvo de reversão e depois vira o ambiente ocioso da próxima versão. Reversão: religar o roteamento ao ambiente anterior, em segundos ou minutos. Capacidade: dobra durante a janela de convivência. Exposição: 100% do tráfego logo após a troca (o teste prévio acontece sem tráfego real). Variação: compartilhar o mesmo banco e duplicar só as camadas de aplicação.

**Canário.** A versão nova sobe em um subconjunto pequeno da infraestrutura e recebe uma fração do tráfego real; o restante continua na versão antiga (o grupo de controle). Se os sinais de saúde são bons, a fração cresce até 100% e a versão antiga é desativada. Seleção da coorte: amostragem aleatória, funcionários internos, perfil de usuário, região ou marca. Reversão: devolver a fração à versão antiga, que continua no ar. Exposição: proporcional à fração. A decisão de avançar é comparação entre canário e controle, não observação isolada. Detalhes de análise automatizada e critérios de promoção ficam em [entrega progressiva](./09-entrega-progressiva-e-verificacao-pos-implantacao.md).

**Tráfego espelhado (shadow).** O proxy duplica cada requisição real: uma cópia vai para a versão estável, que responde ao cliente; a outra vai para a versão nova, que processa de verdade e **tem a resposta descartada**. Compara-se resposta, erro e latência. Exposição do usuário: nula em relação à resposta. Custo: duplica processamento. Risco central: efeitos colaterais duplicados.

**Lançamento oculto (dark launch).** O código novo é chamado por usuários reais, mas o resultado não é mostrado, para medir carga e desempenho antes do anúncio. Variação: execução paralela do caminho antigo e do novo, com comparação dos resultados e devolução de uma única resposta. Controlado por chave de configuração em tempo de execução. Diferença para o espelhamento: acontece dentro da aplicação, não no proxy; diferença para o canário: o usuário não percebe a mudança.

**Implantação em anéis ou ondas.** Estágios de exposição sucessivos, cada um um conjunto maior e mais crítico de destinos (equipe interna, região pouco movimentada, região de grande volume, restante). Dentro de cada onda pode haver uma instância isolada ("uma caixa") seguida de atualização gradual. Entre ondas há tempo mínimo de observação e volume mínimo de requisições exercitadas. É a composição das estratégias anteriores em escala; a política de promoção entre ondas pertence a [entrega progressiva](./09-entrega-progressiva-e-verificacao-pos-implantacao.md).

### Comparativo

| Estratégia | Troca de tráfego | Capacidade extra | Reversão | Exposição a defeito | Duas versões convivem? |
|---|---|---|---|---|---|
| Recriação | nenhuma (para e sobe) | nenhuma | lenta (nova recriação) | 100%, mais a janela de indisponibilidade | não |
| Atualização gradual | lote a lote, por substituição | pequena (um lote) | lenta (repete a subida ao contrário) | cresce por lote, sem controle de coorte | sim, durante toda a troca |
| Blue/green | roteamento único para o outro ambiente | 100% durante a janela | muito rápida (religar) | 100% após o corte | breve no corte; ambientes isolados, mas dados compartilhados |
| Canário | ponderação ou regra por coorte | pequena a média | rápida (zerar a fração) | fração controlada | sim, por minutos a dias |
| Espelhado | duplicação da requisição | 100% da carga espelhada (ou fração) | não há troca a reverter | zero na resposta; risco nos efeitos laterais | sim, a nova é paralela |
| Lançamento oculto | chave em tempo de execução | carga adicional do caminho novo | imediata (desligar a chave) | desempenho, não funcionalidade | sim, no mesmo código |
| Anéis/ondas | por onda, combinando as anteriores | conforme a técnica interna | por onda ou global | crescente e limitada pelo anel | sim, por dias |

## Regras

1. **DEVE** tratar a convivência de versões como premissa de projeto em qualquer estratégia que não seja recriação. Porque: durante a troca, a versão nova lê dados gravados pela antiga e vice-versa; sem compatibilidade nos dois sentidos, reversão e atualização gradual falham.
2. **DEVE** definir antes da implantação o mecanismo de reversão e quanto tempo ele leva, e exercitá-lo em ambiente de teste com frota mista. Porque: reversão não testada é suposição, e mudanças incompatíveis são difíceis de enxergar só lendo código.
3. **DEVE** separar mudança incompatível em duas implantações: primeiro a versão que **lê** os dois formatos mas continua **escrevendo** o antigo; depois, após um período de observação, a que passa a **escrever** o novo. Porque: após a escrita no formato novo não há volta para a versão que não o lê.
4. **DEVE** implantar leitores antes de escritores no avanço e escritores antes de leitores na reversão, quando houver dependência entre serviços. Porque: quem produz um formato novo não pode ser ativado antes de quem o consome.
5. **DEVE** garantir que todas as instâncias estejam na versão que lê os dois formatos antes de ativar a escrita do formato novo. Porque: critérios do tipo "mínimo de instâncias saudáveis" aceitam sucesso parcial e deixam instâncias antigas na frota.
6. **DEVE** desacoplar mudança de esquema de implantação de aplicação: aplicar a mudança de esquema compatível com as duas versões antes, e remover o suporte à versão antiga só depois. Porque: banco compartilhado é o principal obstáculo de blue/green e canário; sem isso, a reversão perde dados ou quebra a versão antiga.
7. **DEVE** garantir que a mesma unidade de trabalho de uma tarefa não interativa (mensagem, lote, execução agendada) seja processada por uma única versão do início ao fim. Porque: processamento dividido entre versões produz estado híbrido difícil de diagnosticar e de reverter.
8. **DEVE** impedir efeitos colaterais externos duplicados em tráfego espelhado (cobrança, e-mail, notificação, escrita no banco real, publicação em fila real). Porque: a cópia é processada de verdade.
9. **DEVE** manter um único canário por vez por serviço. Porque: canários sobrepostos contaminam o sinal e tornam a atribuição de causa ambígua.
10. **DEVE** comparar canário com controle simultâneo, não com o período anterior, e complementar com limites absolutos de nível de serviço. Porque: comparação "antes/depois" mistura a mudança com sazonalidade (dia útil, fim de semana, horário), e canário e controle compartilham dependências, de modo que um pode afetar o outro.
11. **DEVERIA** escolher métricas do canário que sejam percebidas pelo usuário, atribuíveis à mudança e de granularidade menor ou igual à duração do canário (taxa de sucesso e latência antes de uso de CPU). Porque: métricas ruidosas geram falsos positivos e levam equipes a ignorar o processo.
12. **DEVERIA** usar uma instância isolada de alta visibilidade (uma caixa) antes de qualquer atualização gradual na frota, com alarmes restritos às requisições que ela atende. Porque: um defeito diluído em todo o tráfego não dispara alarme agregado.
13. **DEVERIA** limitar o lote da atualização gradual de modo que a capacidade restante suporte a carga (por exemplo, perda de uma zona de falha mais o lote). Porque: troca sob capacidade insuficiente transforma implantação em incidente.
14. **DEVERIA** manter o ambiente anterior do blue/green ligado por um período definido e só então reciclá-lo. Porque: a reversão rápida depende de ele existir intacto.
15. **DEVERIA** impor tempo mínimo de observação e volume mínimo de requisições entre estágios, e restringir início de implantação a janelas em que há pessoas de plantão. Porque: defeitos lentos só aparecem depois, e código raro só é exercitado com volume.
16. **DEVERIA** bloquear novas implantações enquanto o alarme agregado do serviço não estiver em estado normal (ativo ou sem dados), com exceção explícita para correções de incidente. Porque: empilhar mudanças sobre um sistema já degradado esconde a causa.
17. **EVITAR** combinar mudança de esquema destrutiva com blue/green de "corte único" sobre o mesmo banco. Porque: o corte devolve o ambiente antigo contra um esquema que ele não entende.
18. **EVITAR** manter mais versões simultâneas do que o mínimo necessário. Porque: cada versão extra multiplica as combinações de compatibilidade a testar.
19. **EVITAR** usar canário como teste de hipótese de produto (A/B). Porque: canário detecta regressão em minutos ou horas; A/B precisa de dias para significância estatística, e misturar os dois contamina ambos.
20. **EVITAR** tratar o lançamento oculto como segurança de funcionalidade. Porque: ele mede carga e desempenho; a funcionalidade que depende de escolha do usuário exige canário.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O serviço tolera indisponibilidade curta e não admite duas versões (mudança de esquema incompatível, recurso exclusivo, janela de manutenção aceita) | Recriação, em janela de baixo uso | Estratégia com convivência de versões |
| Ambiente com poucas réplicas, custo de capacidade extra proibitivo, defeito de baixo impacto, versões compatíveis | Atualização gradual com lote pequeno e instância isolada na frente | Blue/green ou canário |
| Reversão em segundos é requisito e há orçamento para capacidade dobrada | Blue/green | Canário ou gradual |
| O risco está no comportamento sob tráfego real e a fração exposta deve ser controlada | Canário com coorte definida e comparação com controle | Blue/green com testes prévios |
| Há grande volume de tráfego e métricas de saúde confiáveis | Canário e, em escala, anéis/ondas | Atualização gradual com observação manual por lote |
| Mudança de comportamento interno (novo algoritmo, novo armazenamento, nova fila) sem alterar a resposta esperada, e as escritas são isoláveis | Tráfego espelhado, depois canário | Execução paralela dentro da aplicação com comparação |
| Funcionalidade com custo de carga desconhecido, sem efeito visível | Lançamento oculto com chave de desativação rápida | Canário com carga artificial |
| Funcionalidade que o usuário escolhe usar | Canário (ou chave por coorte) | Anúncio só após medição por lançamento oculto |
| Escritas externas não isoláveis (pagamento, e-mail, integração com terceiros) | Não espelhar; usar canário ou execução paralela com substitutos nas pontas | Espelhar apenas leituras |
| Muitas regiões ou ambientes e custo alto de erro | Anéis/ondas com one-box, observação mínima e rollback automático | Canário único em uma região |
| Consumidores de fila | Ver "Estado, filas e tarefas" abaixo | n/a |
| Cliente instalado fora do controle (aplicativo móvel, agente local) | Manter backend compatível com várias versões do cliente, medir uso e só remover suporte quando cair a nível aceitável | n/a |

> Nota (posição minoritária): parte das fontes distingue "rolling" como técnica de implantação e "canário" como técnica de decisão (avaliar e decidir sobre uma fração), enquanto outras tratam o canário como uma variação do blue/green para clusters. Este tópico usa a visão dominante: o canário é caracterizado pela avaliação limitada no tempo, com comparação com um controle, e pode ser implementado sobre qualquer mecanismo de troca.

> Nota (posição minoritária): alguns autores consideram que o lançamento oculto abrange também canários e outras liberações parciais. A fonte original o restringe ao que o usuário não percebe; adote essa definição para evitar ambiguidade.

## Estado, filas e tarefas agendadas

### Banco de dados compartilhado

- Blue/green e canário normalmente **compartilham o banco**. A versão antiga e a nova têm de funcionar com o mesmo esquema e os mesmos dados ao mesmo tempo.
- Sequência segura para mudança de esquema (expandir e contrair): (1) aplicar mudança aditiva e compatível com as duas versões; (2) implantar a versão nova; (3) após estabilização e fim da janela de reversão, remover o suporte ao formato antigo, em implantação posterior.
- Preferir mudanças aditivas e não destrutivas: arquivar em vez de apagar, introduzir coluna nova em vez de renomear no mesmo passo; a limpeza vem várias versões depois.
- Banco duplicado por ambiente (ambientes totalmente isolados) cria o problema inverso: transações gravadas no ambiente novo se perdem na reversão. Mitigações: alimentar os dois ambientes, ou colocar a aplicação em modo somente leitura antes do corte e habilitar escritas só após verificação.
- Rollback de dados quase nunca é seguro; projete para que os dados nunca precisem voltar atrás. Faça cópia de segurança antes da implantação.

### Filas e consumidores

- Uma mensagem publicada pela versão nova pode ser consumida pela antiga (e vice-versa): o formato da mensagem é um contrato com convivência de versões. Regra: consumidores aceitam o formato novo antes de produtores passarem a emiti-lo; consumidores ignoram campos desconhecidos.
- Com blue/green, **dois grupos de consumidores no mesmo canal** significam que ambos competem pelas mensagens. Decida explicitamente: manter o grupo antigo ativo até esvaziar e pausar o novo (corte por pausa e retomada), ou usar a fila com consumo exclusivo por versão. Nunca deixe o ambiente ocioso consumir por engano.
- Em canário de consumidor, a fração de mensagens atendida pela versão nova é proporcional ao número de consumidores; para controle fino, particione por chave (mesma chave sempre na mesma versão) ou use uma fila paralela alimentada por regra.
- A reversão de consumidor precisa lidar com mensagens já processadas pela versão nova (idempotência no consumidor) e com mensagens enfileiradas em formato que a versão antiga não lê.
- Tráfego espelhado em fila: o consumidor sombra deve ler de uma cópia do fluxo, não da fila real, e não publicar em filas de produção.

### Tarefas agendadas

- Duas versões do agendador executam a mesma tarefa duas vezes. Uma trava com validade ou a eleição de líder, válida para as duas versões, reduz a duplicidade, mas não garante execução única: quem pausa além do prazo volta e executa junto com o novo dono. A tarefa precisa ser segura com dois executores: chave de idempotência (tarefa, janela), escrita condicional ou token (ver [execução exclusiva e líder](../concorrencia-e-estado/13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md)).
- Durante a troca, evite que uma tarefa longa seja interrompida e retomada por outra versão; ou a tarefa é retomável e idempotente, ou a troca espera seu término.
- Em blue/green, roteador e agendador não trocam de forma atômica. No corte e na volta, siga a ordem: desabilitar o agendador que sai, confirmar que parou, habilitar o que entra, e disparar as janelas perdidas no intervalo. A lacuna é preferível à duplicidade, salvo se a tarefa for idempotente.
- Em canário, mantenha o agendamento apenas no controle (ou apenas no canário, para validação deliberada).

### Sessões e caches

- Sessões presas à instância se perdem em gradual e blue/green. Prefira sessão externalizada ou sem estado no servidor.
- Cache compartilhado recebe entradas de duas versões: versione a chave ou o formato serializado.
- Tráfego espelhado e canário podem inflar ou poluir caches e métricas de produção; marque as requisições da cópia.

## Tráfego espelhado e efeitos colaterais duplicados

1. **Classifique cada operação** do caminho espelhado: leitura pura, escrita interna, escrita externa (com terceiros).
2. **Leituras**: espelhar livremente (observando custo e latência).
3. **Escritas internas**: apontar a versão sombra para um banco ou esquema separado, ou para credenciais somente leitura; excluir escritas do espelhamento.
4. **Escritas externas**: substituir por simulação (dublê) na versão sombra; nunca enviar de verdade.
5. **Idempotência** só é salvaguarda quando comprovada: a chave tem de ser a mesma nas duas cópias, e o destino tem de a respeitar. Trate como condição a verificar, não como garantia.
6. **Marcar** a requisição como sombra desde a borda e propagar a marca; o código e as dependências recusam efeitos quando a marca está presente.
7. **Duplicar de forma assíncrona** no proxy, para que lentidão da sombra não adicione latência ao usuário.
8. **Comparar** com filtro de ruído (identificadores gerados, horários, ordem de coleções, arredondamento) e definir limite de divergência aceitável antes de começar.
9. **Limites:** só testa o que chegou durante a observação; caminhos raros ou sazonais podem não aparecer; não substitui o corte, que ainda exige canário ou monitoramento; estado de sessão e cache faz a sombra divergir mesmo com código idêntico.
10. **Custo:** espelhar 100% duplica a carga; comece com uma fração.

## Checklist

**Ao planejar**

- [ ] Estratégia escolhida com justificativa pela tabela de decisões (capacidade, reversão, exposição, convivência de versões).
- [ ] Mecanismo de troca de tráfego definido (roteador, ponderação, regra por coorte, lote de instâncias) e quem o controla.
- [ ] Mudanças de esquema e de formato de mensagem classificadas como compatíveis ou não; as incompatíveis estão divididas em duas ou mais implantações.
- [ ] Ordem de implantação entre serviços definida (leitores antes de escritores no avanço; invertida na reversão).
- [ ] Reversão descrita passo a passo, com tempo esperado, e testada com frota mista (avanço parcial, avanço completo, reversão completa).
- [ ] Capacidade necessária calculada (ambiente duplicado, lote, carga espelhada) e aprovada.
- [ ] Tratamento de filas, consumidores, tarefas agendadas, sessões e caches definido para a janela de convivência.
- [ ] Para canário: coorte, tamanho, duração, métricas hierarquizadas, limite de decisão e controle simultâneo.
- [ ] Para tráfego espelhado: classificação das operações, destino das escritas, dublês para efeitos externos, limite de divergência.
- [ ] Janelas de implantação e plantão definidos; bloqueio configurado para alarme ativo ou sem dados.

**Ao revisar**

- [ ] A versão nova lê tudo que a antiga escreve, e a antiga lê tudo que a nova escreve (ou a escrita nova só é ativada em segunda implantação).
- [ ] Cada tarefa agendada e cada consumidor tem um só executor pretendido durante a convivência e continua correto se dois rodarem juntos.
- [ ] A reversão não depende de reverter dados.
- [ ] O ambiente antigo (blue/green) ou a versão antiga (canário) permanece disponível enquanto a reversão for possível.
- [ ] Efeitos colaterais externos não são duplicados em cópia espelhada ou execução paralela.
- [ ] Há uma única mudança em avaliação por vez no mesmo serviço.
- [ ] Critério de sucesso do estágio usa comparação simultânea e limite absoluto, com volume mínimo atendido.
- [ ] Configuração de implantação usada em teste é a mesma da produção.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Reversão "não funciona" porque a versão antiga falha ao ler dados gravados pela nova | Dividir em duas implantações: ler os dois formatos, observar, só então escrever o novo |
| Blue/green com corte único e mudança destrutiva de esquema no mesmo banco | Expandir antes, trocar a aplicação, contrair depois |
| Ambiente ocioso consumindo mensagens ou executando agendamentos | Desabilitar consumidores e agendadores do ocioso; no corte, parar o antigo, confirmar e só então ativar o novo |
| Canário comparado com o dia anterior | Comparar com controle simultâneo e adicionar limites absolutos |
| Vários canários simultâneos no mesmo serviço | Serializar: um por vez |
| Canário sem volume suficiente (poucas requisições, horário de baixa carga) | Exigir volume mínimo e duração mínima; escolher horário representativo |
| Métricas de canário ruidosas, equipe desativa a análise | Reduzir a poucas métricas atribuíveis; ajustar limites; revisar periodicamente |
| Tráfego espelhado enviando e-mail, cobrança ou webhook de verdade | Dublês para efeitos externos, banco separado, marca de sombra, ou espelhar só leituras |
| Espelhamento a 100% sem estimar custo | Começar com fração; dimensionar capacidade |
| Atualização gradual com lote grande demais e capacidade insuficiente | Limitar o lote à folga de capacidade; começar por uma instância isolada |
| Dois lotes de mudanças empilhados sobre alarme ativo | Bloquear implantação com alarme ativo ou sem dados; permitir exceção só para correção do incidente |
| Sessões presas à instância perdidas na troca | Externalizar sessão ou torná-la sem estado no servidor |
| Dark launch usado para decidir adoção de funcionalidade | Canário ou chave por coorte |
| Mais de duas versões em produção por semanas | Fixar prazo de convivência e remover a mais antiga |
| Ambiente de teste implantado "de uma vez" e produção em lotes | Usar a mesma configuração e testar a coexistência |
| "Sucesso" declarado com mínimo de instâncias saudáveis, deixando antigas na frota | Exigir que todas estejam na versão intermediária antes de ativar a escrita nova |

## Exemplo agnóstico

Pseudocódigo de uma implantação em estágios: instância isolada, canário comparado com controle, lote gradual e retorno automático. Parâmetros fictícios.

```
funcao implantar(servico, versao_nova, versao_atual):
    exigir janela_de_implantacao_aberta()
    exigir estado(alarme_agregado(servico)) == OK       # ativo ou sem dados bloqueia
    exigir compativel(versao_nova, versao_atual, nos_dois_sentidos=verdadeiro)

    # Estágio 1: uma instância isolada, alarmes restritos ao que ela atende
    caixa = subir_instancia(versao_nova)
    rotear(servico, fracao=0.05, para=caixa)            # no máximo ~10% da região
    # observar devolve LIMPA só com volume mínimo e alarme em OK; alarme ou tempo_maximo vencido devolvem FALHA
    r = observar(minutos=60, volume_minimo=N_REQUISICOES, tempo_maximo=T_MAX,
                 alarme=alarme_restrito(caixa))
    se r != LIMPA:
        rotear(servico, fracao=0, para=caixa); descartar(caixa)
        retornar FALHA

    # Estágio 2: canário com controle simultâneo
    para fracao em [0.05, 0.25, 0.50]:
        rotear(servico, fracao=fracao, para=versao_nova)
        janela = observar(duracao=DURACAO_DO_ESTAGIO, volume_minimo=N_REQUISICOES, tempo_maximo=T_MAX,
                          alarme=alarme_agregado(servico))
        se janela != LIMPA ou pior(janela.metricas(versao_nova), janela.metricas(controle),
                tolerancia=TOLERANCIA) ou viola_limite_absoluto(janela):
            rotear(servico, fracao=0, para=versao_nova)   # reversão
            retornar FALHA

    # Estágio 3: restante da frota em lotes limitados pela capacidade
    enquanto restam instancias_antigas:
        lote = proximo_lote(max = capacidade_restante_segura())
        substituir(lote, versao_nova)
        r = observar(minutos=10, tempo_maximo=T_MAX, alarme=alarme_agregado(servico))
        se r != LIMPA: reverter_para(versao_atual); acionar_plantao(); retornar FALHA

    # Estágio 4: ativar escrita em formato novo só após todos prontos
    se mudanca_de_formato:
        exigir todas_instancias_em(versao_nova)
        agendar_apos_observacao(dias=N, ativar_escrita_nova)
```

Regra de formato (duas fases):

```
versao_2: le(formato_A ou formato_B); escreve(formato_A)    # reversão segura
          observar_por_alguns_dias()
versao_3: le(formato_A ou formato_B); escreve(formato_B)    # sem volta para a versão 1
```

## Referências

**Livros**

- Jez Humble e David Farley, *Continuous Delivery*, capítulo "Deploying and Releasing Applications" (blue-green, canary releasing, rollback, migrações) — https://darkcoding.net/software/continuous-delivery-my-notes/ — embasa: blue-green e canário como troca de configuração de roteador, reversão pela retirada de usuários do subconjunto, expandir e contrair, recursos compartilhados que devem suportar duas versões. Fonte aberta: notas de leitura do livro, não o texto original; consistente com os artigos de Fowler abaixo.
- Betsy Beyer, Niall Richard Murphy, David K. Rensin, Kent Kawahara e Stephen Thorne (orgs.), *The Site Reliability Workbook*, capítulo "Canarying Releases" — https://sre.google/workbook/canarying-releases/ — embasa: definição de canário (implantação parcial e limitada no tempo com avaliação), controle, tamanho e duração, escolha de métricas, comparação simultânea, custo de blue/green, tráfego duplicado em sistemas com estado, canário único por vez.

**Artigos/papers**

- Martin Fowler, "BlueGreenDeployment" — https://martinfowler.com/bliki/BlueGreenDeployment.html — embasa: dois ambientes, troca de roteamento, reversão rápida, banco como desafio principal, perda de transações, modo somente leitura no corte.
- Danilo Sato, "CanaryRelease" — https://martinfowler.com/bliki/CanaryRelease.html — embasa: seleção de coorte, expansão gradual, convivência de versões, mudança paralela (parallel change), distinção entre canário e teste A/B, clientes instalados.
- Martin Fowler, "DarkLaunching" — https://martinfowler.com/bliki/DarkLaunching.html — embasa: lançamento oculto, execução paralela com comparação, chave de desativação, diferença para canário.
- Amazon Builders' Library, "Automating safe, hands-off deployments" — https://builder.aws.com/content/3ErTKQOTKc5NIw031UePBPxTQ6I/automating-safe-hands-off-deployments — embasa: ondas de tamanho crescente, instância isolada, lotes de até ~33% da frota, tempo de observação, rollback automático por alarme agregado, janelas de implantação, bloqueio por alarme.
- Amazon Builders' Library, "Ensuring rollback safety during deployments" — https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments — embasa: implantação em duas fases (ler antes de escrever), ordem de implantação invertida na reversão, teste de frota mista, serialização versionada.

**Blogs**

- HelpMeTest, "Shadow Testing: Mirroring Production Traffic for Safe Testing" — https://helpmetest.com/blog/shadow-testing-production-traffic-mirroring/ — embasa: funcionamento do espelhamento assíncrono, riscos de efeitos duplicados, mitigações (banco separado, só leituras, dublês), filtro de ruído na comparação, limites e custo. Fonte de blog de fornecedor: tratar como prática de campo, não como norma.

**Sites/guias de referência**

- Site de engenharia de confiabilidade (sre.google), usado acima pelo capítulo do Workbook — https://sre.google/workbook/canarying-releases/ — embasa: critérios de canário e orçamento de erros.
