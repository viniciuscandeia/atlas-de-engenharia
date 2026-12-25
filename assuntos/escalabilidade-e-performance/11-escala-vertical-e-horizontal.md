---
assunto: "escalabilidade-e-performance"
topico: "escala-vertical-e-horizontal"
resumo: "Como aumentar capacidade: escala vertical (máquina maior) × horizontal (mais unidades), os três eixos do cubo de escala (clonar, dividir por função, dividir por dados), arquitetura sem compartilhamento, leitura × escrita, computação × estado, unidade de escala e a ordem de adoção."
quando_ler: "ao decidir como o sistema vai crescer além de uma máquina, ao escolher o eixo de divisão depois que a primeira instância saturou, ao definir a unidade replicável de capacidade, ao descobrir que escalar a computação deslocou o gargalo para um recurso compartilhado"
relacionados: [escalabilidade-e-performance/01-fundamentos-de-desempenho-e-escalabilidade, escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas, escalabilidade-e-performance/04-metodologias-de-analise-de-desempenho, escalabilidade-e-performance/12-servicos-stateless-e-externalizacao-de-estado, escalabilidade-e-performance/13-balanceamento-de-carga, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/23-elasticidade-e-autoscaling, escalabilidade-e-performance/24-capacity-planning, escalabilidade-e-performance/26-antipadroes-e-limites-de-escalabilidade, banco-de-dados/16-particionamento, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/18-sharding, arquitetura-e-estilos, resiliencia-e-tolerancia-a-falhas, concorrencia-e-estado, custo-e-eficiencia]
---
# Escala vertical e horizontal e dimensões de escalabilidade

## Conceitos

**Capacidade** é a carga máxima que um sistema atende dentro do objetivo de latência e de erros. **Escalar** é aumentar essa capacidade. Há duas famílias de estratégia, e todo o resto do tópico é variação delas.

**Escala vertical (scale up)**: dar mais recursos à mesma unidade (mais núcleos, memória, disco, banda). O sistema continua sendo "uma coisa". Propriedades:

- Nenhuma mudança de arquitetura costuma ser necessária: o software enxerga memória compartilhada e uma única fonte de verdade local.
- Há teto físico (a maior máquina disponível) e retornos decrescentes: o custo cresce mais que linearmente e, por gargalos internos (contenção de travas, banda de memória, escalonamento), dobrar o hardware não dobra a vazão.
- A unidade continua sendo um ponto único de falha, e trocar o tamanho pode exigir janela de indisponibilidade (reinício ou migração para a máquina maior).

**Escala horizontal (scale out)**: acrescentar mais unidades do mesmo tipo e repartir o trabalho entre elas. Propriedades:

- Não tem teto prático no número de unidades, e permite hardware de porte médio e remover capacidade quando a carga cai.
- Cada unidade adicional custa **coordenação**: balancear carga, descobrir instâncias, sincronizar ou evitar estado compartilhado, operar mais peças.
- Só entrega ganho se o trabalho for divisível. Acrescentar réplicas na infraestrutura não garante que a aplicação consiga usá-las.

**Speedup e scaleup** (vocabulário de medição). *Speedup*: mesmo problema, sistema N vezes maior, tempo dividido por N. *Scaleup*: problema N vezes maior, sistema N vezes maior, mesmo tempo. Ambos ideais são lineares. Três barreiras impedem a linearidade: **inicialização** (custo de iniciar a operação paralela), **interferência** (cada unidade nova atrapalha as demais ao disputar recurso compartilhado) e **assimetria/skew** (quando o trabalho é dividido finamente demais, a variação entre fatias faz a mais lenta ditar o tempo total). Uma interferência de apenas 1% por unidade adicional limita o ganho máximo a algo em torno de 37 vezes, por maior que seja o número de unidades. A formalização matemática disso está em [Leis de escalabilidade e teoria de filas aplicada](./03-leis-de-escalabilidade-e-teoria-de-filas.md).

**Arquitetura de compartilhamento** (taxonomia clássica de sistemas multiprocessados e bancos paralelos):

| Modelo | O que é compartilhado | Efeito na escala |
|---|---|---|
| Memória compartilhada | Memória global e todos os discos, sob um único sistema operacional | Programação simples e balanceamento fácil; teto de dezenas de processadores; é a escala vertical |
| Disco compartilhado | Todos os discos; memória privada por nó | Administração simples, alta disponibilidade; travamento distribuído e contenção limitam a poucos nós |
| Sem compartilhamento (shared nothing) | Nada: cada nó tem memória e disco próprios e só se comunica pela rede | Interferência mínima, crescimento incremental com hardware comum; custo: particionar dados explicitamente e tratar falha de nó com réplica |

Sem compartilhamento trafega pela rede só pedidos e respostas filtradas, não dados brutos, o que reduz a pressão na interconexão. É o modelo-alvo da escala horizontal.

**Cubo de escala**: modelo de três eixos para nomear as formas de dividir um sistema. O ponto de partida é uma arquitetura única e monolítica de dados (nenhuma divisão). Os eixos são combináveis.

- **Eixo X, clonar**: várias cópias idênticas de serviço (ou de dados) atrás de um distribuidor. Aumenta capacidade de transações e disponibilidade. Não reduz o tamanho do conjunto de dados que cada cópia carrega, não escala a organização.
- **Eixo Y, dividir coisas diferentes**: separar por função (verbo) ou recurso (substantivo). Escala transações, conjuntos grandes de dados e equipes, e melhora a taxa de acerto de cache porque cada parte trabalha com dados mais homogêneos.
- **Eixo Z, dividir coisas parecidas**: várias cópias do mesmo software, cada uma dona de uma fatia dos dados, escolhida por atributo do requisitante (cliente, geografia, módulo ou hash de um identificador). Escala conjuntos de dados muito grandes e permite isolar grupos de clientes.

**Leitura × escrita**. Ler é replicável: várias cópias respondem a leituras e só divergem por atraso de propagação. Escrever exige um dono por dado: duas cópias aceitando escritas para o mesmo item geram conflito. Logo, replicar escala leitura sem escalar escrita; escalar escrita exige dividir dados (eixo Z ou Y) para que cada dado tenha um único escritor.

**Computação × estado**. Computação sem estado local é clonável a qualquer momento; qualquer instância serve qualquer pedido. Estado (dados duráveis, sessões, filas, locks, contadores) tem dono, ordem e consistência, e por isso concentra a dificuldade: o resto do sistema só escala até onde a camada com estado escala. Ver [Serviços stateless e externalização de estado](./12-servicos-stateless-e-externalizacao-de-estado.md).

**Unidade de escala (célula)**: pacote fechado de recursos que cresce de forma proporcional e é replicado inteiro (por exemplo, N instâncias de computação mais as filas e os repositórios que elas exigem). Cresce-se **acrescentando unidades idênticas**, não esticando uma. Uma célula tem capacidade conhecida (pedidos por segundo, clientes atendidos, volume de dados), tamanho máximo limitado e é testável em escala plena. Uma camada fina de roteamento escolhe a unidade pela chave de partição, e um plano de controle cria, remove e migra clientes entre unidades. Aqui a célula é tratada só como **unidade de crescimento**; o isolamento de falhas que ela também dá está em [Resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/).

**Escalar não é ser eficiente**. Um sistema com sobrecarga paralelizável escala "bem" na curva e continua mais lento que uma implementação simples de um único fio. A métrica que mede isso é o **COST**: a configuração mínima de hardware a partir da qual a plataforma supera uma implementação competente de um único fio. Muitos sistemas distribuídos publicados exigem centenas de núcleos para empatar, ou nunca empatam. Lição: otimizar e medir a linha de base de uma unidade antes de multiplicar unidades.

## Regras

1. **DEVE** medir antes de escalar: levantar parâmetros de carga (requisições por segundo, leitura/escrita, tamanho do conjunto de dados, pico de usuários simultâneos, itens por usuário) e identificar o recurso saturado. Porque: escalar o recurso errado gasta dinheiro e desloca o gargalo sem ganho ([Metodologias de análise de desempenho](./04-metodologias-de-analise-de-desempenho.md)).
2. **DEVE** esgotar a eficiência de uma unidade antes de multiplicá-la (perfilar, remover trabalho desnecessário, usar cache, medir uma linha de base simples de único fio). Porque: multiplicar uma implementação ineficiente multiplica o custo e a coordenação, e a curva de escala pode parecer boa justamente por causa da ineficiência. Ver [Fundamentos de desempenho e escalabilidade](./01-fundamentos-de-desempenho-e-escalabilidade.md) e [Redução de trabalho no caminho da requisição](./10-reducao-de-trabalho-no-caminho-da-requisicao.md).
3. **DEVERIA** começar pela escala vertical quando a carga cabe em uma máquina de porte comercial com folga, o sistema não exige disponibilidade acima da de um nó, e a janela de troca é aceitável. Porque: é a opção de menor custo de projeto e de operação, sem custo de coordenação.
4. **DEVE** planejar a migração para escala horizontal antes do teto vertical, definindo gatilho mensurável (por exemplo, utilização sustentada do recurso dominante acima de um limiar, ou custo marginal por unidade de capacidade acima do da opção horizontal). Porque: a divisão de dados feita com sistema em produção é a mudança mais cara e arriscada; planejá-la cedo evita refatoração sob pressão.
5. **DEVE** tornar a camada de computação sem estado local antes de clonar: sessão, cache de usuário, arquivos enviados e filas em repositório externo, e qualquer instância apta a atender qualquer pedido. Porque: afinidade de sessão e estado em instância impedem distribuição uniforme e substituição segura.
6. **DEVE** esperar que o gargalo se desloque para a camada com estado e para dependências compartilhadas (banco, fila, serviço externo, rede) ao escalar a computação, e testar essa dependência sob a carga multiplicada. Porque: a dependência comum a todas as instâncias é a que satura primeiro.
7. **DEVE** calcular o orçamento de conexões e de concorrência da dependência compartilhada: (instâncias **no máximo da escala** × conexões por instância) ≤ min(pool útil da dependência, limite de conexões com folga). O pool útil vem do hardware dela, não do limite configurado: ver [acesso a dados](../banco-de-dados/11-acesso-a-dados-pela-aplicacao.md), regra 16. Porque: o limite é teto, não alvo; acima do pool útil, mais conexões pioram a vazão; e escalar a computação multiplica as conexões abertas; o limite do repositório é atingido antes do limite de CPU. Ao escalar para N instâncias, o limite por instância deve cair, não permanecer fixo.
8. **DEVE** escolher o eixo de divisão pelo gargalo observado: eixo X se o limite é vazão de transações com leitura dominante; eixo Y se o limite é tamanho de dados ou de código por função, ou escala de equipes; eixo Z se o conjunto de dados de um mesmo tipo já não cabe em um nó ou se há exigência de isolar clientes ou regiões. Porque: cada eixo resolve um limite diferente e tem custo diferente.
9. **DEVERIA** aplicar primeiro o eixo de menor custo de projeto (X), depois Y e Z, só avançando quando o eixo anterior não resolve mais. Porque: X é rápido e barato de implementar (mas caro em dados duplicados); Y e Z exigem mais projeto e mais operação. Para muitos sistemas um único eixo basta por muitos anos.
10. **DEVE** escolher a chave de partição (eixo Z) alinhada ao grão natural das requisições: um atributo presente na maioria das chamadas, que mantém uma requisição dentro de uma única partição e distribui carga uniformemente. Porque: chave inadequada gera partição quente (skew), consultas entre partições e coordenação cara. Ver [Hash consistente e distribuição de chaves entre nós](./14-hash-consistente-e-distribuicao-de-chaves.md) e [Sharding](../banco-de-dados/18-sharding.md).
11. **DEVE** tratar escrita e leitura separadamente: replicar para escalar leitura (aceitando atraso de propagação onde o negócio tolera) e dividir dados para escalar escrita. Preferir um único escritor por dado a múltiplos escritores concorrentes. Porque: múltiplos escritores geram conflito lógico e confusão de consistência. Ver [Replicação e réplicas de leitura](../banco-de-dados/17-replicacao-e-replicas-de-leitura.md).
12. **DEVE** definir a unidade de escala com capacidade conhecida e limite máximo: quantos pedidos por segundo, quantos clientes e quantos bytes ela comporta, testados em tamanho pleno. Cresce-se por unidades idênticas. Porque: previsibilidade de capacidade e custo, e ausência de "precipícios de escala" desconhecidos em tamanhos que nunca foram testados.
13. **DEVERIA** manter o tamanho máximo da unidade consistente entre instalações e dimensioná-lo entre três forças opostas: grande o bastante para o maior cliente, pequeno o bastante para testar em escala plena e ficar abaixo de limites de cotas e conexões, grande o bastante para ganhar economia de escala. Porque: unidades pequenas dão mais peças a operar; unidades grandes concentram mais risco e mais limites ocultos.
14. **DEVE** manter a camada de roteamento da unidade mínima (resolver chave → unidade, e só isso) e o plano de controle (criar, remover, migrar) separado do caminho da requisição. Porque: a camada de roteamento compartilhada vira o novo ponto único; quanto menos faz, menos falha.
15. **DEVERIA** evitar pontos únicos no caminho: uma fila única, um coordenador único, um processamento sequencial sem fan-out. Porque: o singleton limita a capacidade total independentemente de quantas unidades existam.
16. **EVITAR** escalar para fora por reflexo quando uma máquina maior resolve com folga e o sistema não exige mais disponibilidade. Porque: a coordenação distribuída custa projeto, operação e latência, e o ganho de capacidade pode ser nulo ou negativo.
17. **EVITAR** compartilhamento de recurso entre unidades de uma mesma escala (disco, travas globais, tabela única de metadados, contador global). Porque: interferência cresce com o número de unidades e limita o ganho máximo, independentemente do hardware acrescentado.
18. **EVITAR** divisão prematura (Y ou Z) sem necessidade medida. Porque: divisão fora de hora multiplica a complexidade de dados e de operação sem resolver o gargalo atual.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Uma máquina de porte comercial atende a carga projetada com folga e o requisito de disponibilidade é compatível com um nó (ou com nó mais reserva) | Escala vertical; otimizar a unidade e medir | Planejar escala horizontal |
| A utilização do recurso dominante está perto do teto da maior máquina viável, ou o custo marginal vertical supera o horizontal | Iniciar escala horizontal | Continuar vertical e acompanhar o gatilho |
| Computação é o gargalo e o serviço mantém estado local | Externalizar estado primeiro ([stateless](./12-servicos-stateless-e-externalizacao-de-estado.md)), depois clonar (eixo X) | Se já é sem estado, clonar atrás de distribuidor ([balanceamento](./13-balanceamento-de-carga.md)) |
| Leitura domina (relação leitura:escrita alta, crescimento de transações maior que de dados) | Eixo X: cache e réplicas de leitura, aceitando atraso de propagação | Se escrita é o limite, dividir dados (Z ou Y) |
| Escrita ou volume de dados excede um nó | Eixo Z (partição por chave) ou eixo Y (separar por função/recurso) | Réplicas de leitura não resolvem escrita |
| Funções com cargas, taxas de mudança ou equipes diferentes disputam os mesmos recursos | Eixo Y: separar por função ou recurso, cada parte dona dos seus dados ([estilos arquiteturais](../arquitetura-e-estilos/)) | Se é a mesma função em volume maior, preferir X ou Z |
| Conjunto de dados de mesmo tipo (clientes) cresce além de um nó, ou há exigência de residência de dados ou de isolar clientes | Eixo Z por cliente ou região, com camada de roteamento | Se a divisão é só por tamanho sem relação com acesso, usar hash de identificador |
| Há cliente muito maior que os demais | Dar a ele unidade dedicada; agrupar clientes pequenos em unidades compartilhadas | Tamanho de unidade único gera partição quente |
| A unidade é gargalo apenas por recursos compartilhados (conexões, travas, metadados) | Reduzir o compartilhamento ou o tamanho da unidade; limitar conexões por instância | Aumentar o limite da dependência só adia |
| A dependência compartilhada satura depois de escalar a computação | Escalar a dependência (réplicas, partição, cache) e medir o próximo limite | Voltar a testar o conjunto completo, não componentes isolados |
| Cargas em lote paralelo, resultado esperado em tempo total | Medir primeiro uma linha de base de único fio; só escalar se superá-la com margem (COST) | Escala vertical ou ajuste do algoritmo |
| Crescimento previsível e contínuo (clientes novos) | Unidade de escala replicável, crescendo por unidades idênticas | Ajuste incremental de uma única instalação |
| Precisa ajustar capacidade conforme a carga varia | Ver [Elasticidade e autoscaling](./23-elasticidade-e-autoscaling.md) | Dimensionar para o pico com [capacity planning](./24-capacity-planning.md) |

> Nota (posição minoritária 1): existem duas escolas sobre a ordem. A literatura de prática em web e a de bancos paralelos defendem "escalar para fora, não para cima": hardware comum em quantidade, sem teto prático e sem ponto único de falha. A literatura de desempenho de sistemas e a de dados modernos recomendam o oposto como padrão: uma única máquina bem aproveitada costuma ser mais simples, mais rápida e mais barata do que um sistema distribuído, e a arquitetura deve ser repensada a cada ordem de grandeza de carga. Este tópico adota a segunda ordem como ponto de partida (vertical e eficiência primeiro) e a primeira como destino quando há teto vertical, necessidade de disponibilidade acima de um nó ou crescimento contínuo previsto.

> Nota (posição minoritária 2): a literatura de bancos paralelos dos anos 1990 descarta disco compartilhado como não escalável por causa de travamento distribuído. Bancos recentes em nuvem separam armazenamento e computação, com vários nós de computação sobre um serviço de armazenamento próprio do banco, e evitam os problemas antigos porque o serviço de armazenamento fala uma interface do banco, não um sistema de arquivos genérico. Trate "sem compartilhamento" como regra geral de projeto, não como dogma: o que importa é que o recurso compartilhado tenha capacidade conhecida e não seja ponto de contenção.

> Nota (limite da fonte de COST): o estudo que define COST analisou processamento paralelo de dados em lote (grafos), não servidores de requisições. Para serviços interativos, escalar para fora também é motivado por disponibilidade, por limites de uma máquina e por isolamento; a lição que se transfere é medir a linha de base de uma unidade e não confundir boa curva de escala com bom desempenho.

## Checklist

**Ao planejar**

- [ ] Parâmetros de carga levantados (requisições por segundo, relação leitura:escrita, tamanho e crescimento do conjunto de dados, pico, itens por usuário) e meta de latência e disponibilidade definidas.
- [ ] Recurso saturado identificado por medição, não por suposição.
- [ ] Linha de base de uma unidade otimizada e medida (incluindo uma versão simples) antes de decidir multiplicar.
- [ ] Gatilho mensurável definido para sair da escala vertical (e para cada mudança de eixo seguinte).
- [ ] Camada de computação classificada: sem estado, com estado local a externalizar, ou com estado inerente.
- [ ] Camada com estado analisada: quem é o único escritor de cada dado, e como leitura e escrita escalam separadamente.
- [ ] Eixo de divisão escolhido e justificado pelo gargalo (X, Y ou Z) e chave de partição validada contra o padrão de acesso e a distribuição de carga.
- [ ] Dependências compartilhadas listadas com seus limites (conexões, vazão, cotas) e orçamento de conexões calculado para o número máximo de instâncias.
- [ ] Unidade de escala definida: composição, capacidade medida, tamanho máximo, mecanismo de roteamento e de criação de novas unidades.
- [ ] Pontos únicos no caminho (fila, coordenador, metadados, contador global) listados e removidos ou justificados.
- [ ] Teste de carga planejado para o sistema inteiro, com o número de instâncias-alvo, em ambiente semelhante ao de produção.

**Ao revisar**

- [ ] Alguma instância guarda estado que outra precisaria (sessão, arquivo, cache de usuário)? Existe afinidade de sessão?
- [ ] Instâncias × conexões por instância cabe no limite da dependência no tamanho máximo planejado?
- [ ] Algum recurso é compartilhado por todas as unidades (travas, tabela única, serviço global)? Qual a capacidade dele?
- [ ] A chave de partição tem cardinalidade alta, distribuição uniforme e aparece na maioria das requisições? Existe cliente ou chave quente?
- [ ] Consultas ou transações que atravessam partições foram contadas e aceitas explicitamente?
- [ ] Réplicas de leitura têm atraso aceitável pelo negócio, e a leitura que exige frescor vai ao escritor?
- [ ] A unidade de escala foi testada em tamanho máximo, e o crescimento ocorre por unidades idênticas, sem ajuste manual de uma?
- [ ] A camada de roteamento é mínima e não consulta estado pesado no caminho da requisição?
- [ ] Redistribuir dados ao acrescentar unidades foi planejado (migração sem parar o sistema)?
- [ ] O ganho medido por unidade adicional é próximo do linear? Se não, qual das três barreiras (inicialização, interferência, skew) domina?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Duplicar o hardware não dobra a vazão e o custo por unidade de capacidade cresce | Teto vertical atingido: planejar escala horizontal; confirmar o recurso saturado |
| Instâncias novas não aliviam a carga; um repositório compartilhado mostra saturação | Escalar a camada com estado e a dependência; medir o próximo gargalo |
| Erros de "máximo de conexões atingido" ao subir instâncias | Orçamento de conexões por instância, pool compartilhado ou intermediário de conexões; reduzir conexões por instância |
| Usuários perdem sessão quando uma instância cai ou é substituída | Externalizar estado de sessão; remover afinidade de sessão ([stateless](./12-servicos-stateless-e-externalizacao-de-estado.md)) |
| Todas as instâncias usam um único contador, trava global ou tabela de metadados | Partir o recurso por chave, usar contadores locais com consolidação posterior, ou aceitar consistência relaxada |
| Um serviço "escalável" só é mais rápido que a versão simples com muitos núcleos | Medir a linha de base de único fio e o COST; remover a sobrecarga paralelizável |
| Partição quente: uma partição consome muito mais que as outras | Mudar a chave, usar hash do identificador, dar unidade dedicada ao cliente grande, subdividir a partição |
| Maioria das consultas toca várias partições | Rever chave de partição ou o eixo; co-localizar dados que são lidos juntos |
| Divisão por função (Y) sem dono de dados: serviços diferentes leem as mesmas tabelas | Cada parte dona dos seus dados; acesso pela interface da parte ([estilos arquiteturais](../arquitetura-e-estilos/)) |
| Réplica de leitura exibe dado desatualizado em fluxo que exige frescor | Direcionar essa leitura ao escritor ou verificar de novo na hora da gravação; documentar o atraso aceito |
| Múltiplos escritores para o mesmo dado causam conflito ou divergência | Um único escritor por dado; dividir por chave |
| Unidade cresce sem teto e comportamento muda em tamanhos nunca testados (precipício de escala) | Limitar o tamanho máximo da unidade e testar nele; crescer por novas unidades |
| Só existe uma unidade enorme e uma única camada de roteamento complexa | Roteamento mínimo; unidades de tamanho uniforme; plano de controle separado |
| Escala vertical repetida a cada incidente, sem plano alternativo | Definir gatilho e plano horizontal antes do próximo teto |
| Divisão em muitas partes e unidades sem necessidade medida | Voltar ao menor eixo suficiente; juntar o que não tem gargalo próprio |
| Redistribuição de dados exige parada ou reescrita completa | Planejar a partição desde o início, com roteamento por chave e migração incremental |

## Exemplo agnóstico

Dimensionamento de unidade de escala e escolha de eixo, em pseudocódigo.

```
# 1. Medir: parâmetros de carga e recurso dominante
carga = medir(pedidos_por_s, razao_leitura_escrita, tamanho_dados, pico_usuarios)
saturado = recurso_dominante(carga)            # CPU, memória, E/S, banda, conexões, trava

# 2. Linha de base de uma unidade (antes de multiplicar)
base = otimizar_e_medir(unidade_unica)         # inclui versão simples de único fio
capacidade_unidade = base.pedidos_por_s_no_limite_de_latencia

# 3. Escolha do primeiro passo
se carga.pedidos_por_s <= 0.6 * capacidade_maior_maquina_viavel
   e disponibilidade_exigida <= disponibilidade_de_um_no:
    decisao = "vertical"                       # sem coordenação
senao se carga.razao_leitura_escrita >= 5 e estado_local == nenhum:
    decisao = "eixo X: clonar + replicas de leitura"
senao se tamanho_dados > capacidade_um_no ou escrita > capacidade_escritor:
    decisao = "eixo Z: particionar por chave"  # ou Y se funcoes distintas
senao se funcoes_com_cargas_distintas:
    decisao = "eixo Y: separar por funcao, cada parte dona dos dados"

# 4. Orçamento de conexões da dependência compartilhada
n_instancias_max = ceil(carga.pedidos_por_s / capacidade_unidade) + folga    # inclui as extras de implantação
pool_util  = dimensionado_pelo_hardware(dependencia)     # banco relacional: banco-de-dados/11, regra 16
pool_total = min(pool_util, 0.8 * limite_conexoes_dependencia)
conexoes_por_instancia = floor(pool_total / n_instancias_max)
se conexoes_por_instancia < minimo_util:
    exigir(intermediario_de_conexoes ou particionar_dependencia)

# 5. Unidade de escala (célula): composição fechada, tamanho máximo, roteador mínimo
unidade = {
  instancias: 20,
  filas: 2,
  repositorios: 3,
  capacidade_testada: { pedidos_por_s: 5000, clientes: 2000, dados_GB: 800 }
}

roteador(requisicao):
    chave = requisicao.id_cliente              # grão natural: presente em quase toda chamada
    return tabela_particao_para_unidade[hash(chave) % numero_de_particoes_logicas]
    # número de partições fixo e bem maior que o de unidades; tabela versionada, mantida pelo plano de controle

crescer():
    # crescer = acrescentar unidade idêntica, nunca esticar uma existente
    se carga(unidade_mais_cheia) > 0.7 * capacidade_testada:
        nova = plano_de_controle.criar_unidade(igual_a=unidade)
        # sem migrar, a unidade nova fica vazia: o hash leva clientes novos às partições que já têm dona
        para cada p em escolher_particoes(de=unidade_mais_cheia, ate_equilibrar_com=nova):
            copiar_dados(p, para=nova); acompanhar_alteracoes(p) ate atraso ~ 0
            bloquear_escritas(p); aplicar_restante(p)              # pausa curta, só nesta partição
            trocar_na_tabela(p, para=nova, nova_versao)            # atômico
            unidade antiga passa a recusar p (roteador com tabela velha recarrega e repete)
        # se um único cliente enche a unidade, mover partição não resolve: dividir a chave dele ou dar unidade própria
```

## Referências

**Livros**

- Martin L. Abbott e Michael T. Fisher, *Scalability Rules: Principles for Scaling Web Sites*, 2ª ed., sumário e capítulo 2 "Distribute Your Work" (regras 7, 8 e 9, cubo de escala), amostra oficial da editora — https://ptgmedia.pearsoncmg.com/images/9780134431604/samplepages/9780134431604.pdf — embasa: eixos X, Y e Z (quando usar, como usar, custos), ponto de partida monolítico, réplicas de leitura com relação leitura:escrita alta, preferência por um único escritor, um eixo bastar por anos. A regra "Design Your Solution to Scale Out, Not Just Up" (capítulo 3) consta só do sumário; seu texto não foi aberto: citado por conhecimento consolidado, confirmado pela fonte aberta da Microsoft listada abaixo e pelo artigo de DeWitt e Gray.
- Martin Kleppmann (com Chris Riccomini), *Designing Data-Intensive Applications*, 2ª ed., trecho sobre escalabilidade (reproduzido em blog do ScyllaDB) — https://www.scylladb.com/2026/08/04/ddia-2nd-edition-excerpt-on-scalability/ — embasa: escala vertical e custo superlinear, memória compartilhada × disco compartilhado × sem compartilhamento, separação entre armazenamento e computação, parâmetros de carga, não exagerar na engenharia e repensar a arquitetura a cada ordem de grandeza.
- Resenha técnica de *Scalability Rules* (InfoQ) — https://www.infoq.com/articles/scalability-rules-review — embasa: estrutura do livro, cubo como método de comparar abordagens (clonar, dividir coisas diferentes, dividir coisas parecidas), modelo de risco-benefício das regras.

**Artigos/papers**

- Frank McSherry, Michael Isard, Derek G. Murray, "Scalability! But at what COST?", HotOS 2015 — https://files.usenix.org/s3fs-public/cdn/hotos15-paper-mcsherry.pdf — embasa: definição de COST, escala sem eficiência, sobrecarga paralelizável, lições sobre modelos de programação e hardware de cluster.
- David J. DeWitt e Jim Gray, "Parallel Database Systems: The Future of High Performance Database Processing", Communications of the ACM, 1992 — https://courses.cs.washington.edu/courses/cse444/25wi/papers/dewitt-cacm92.pdf — embasa: speedup e scaleup, barreiras (inicialização, interferência, skew), taxonomia memória compartilhada × disco compartilhado × sem compartilhamento e o argumento de interferência. O artigo original de Michael Stonebraker, "The Case for Shared Nothing" (1986), não foi aberto (o servidor recusou o acesso); a taxonomia foi lida na apresentação de DeWitt e Gray e na página de blog listada abaixo.

**Blogs**

- AKF Partners, "The AKF Scale Cube" — https://akfpartners.com/growth-blog/scale-cube — embasa: eixos X, Y e Z, quando aplicar, riscos de cada um e combinação dos eixos.
- LeanXcale, "The Case for Shared Nothing" — https://blog.leanxcale.com/distributed-database-concepts/the-case-for-shared-nothing/ — embasa: definições dos três modelos de compartilhamento, argumentos de Stonebraker, limites (particionar dados, redistribuir ao crescer, tolerância a falhas por réplica, escrita transacional difícil).

**Sites/guias de referência**

- Microsoft, Azure Well-Architected Framework, "Architecture strategies for optimizing scaling and partitioning" (aberto em https://learn.microsoft.com/en-us/azure/architecture/framework/scalability/design-scale, que apresenta o conteúdo canônico da página de escala e particionamento) — https://learn.microsoft.com/en-us/azure/architecture/framework/scalability/design-scale — embasa: quando escalar para cima × para fora, unidade de escala, evitar pontos únicos, projetar a aplicação para escalar (sem estado, sem afinidade), limites e incrementos de escala, dependências com estado como causa comum de gargalo, particionamento horizontal, vertical e funcional e seus riscos (skew, consultas entre partições).
- Amazon Web Services, Well-Architected, "Reducing the Scope of Impact with Cell-Based Architecture": "What is a cell-based architecture?" — https://docs.aws.amazon.com/wellarchitected/latest/reducing-scope-of-impact-with-cell-based-architecture/what-is-a-cell-based-architecture.html — embasa: célula, chave de partição alinhada ao grão do serviço, roteador mínimo, plano de controle.
- Amazon Web Services, mesma série, "Cell sizing" — https://docs.aws.amazon.com/wellarchitected/latest/reducing-scope-of-impact-with-cell-based-architecture/cell-sizing.html — embasa: tamanho máximo e uniforme da célula, forças opostas de dimensionamento, capacidade conhecida da célula (pedidos por segundo, clientes, dados). Essas páginas tratam principalmente de isolamento de falhas; aqui só foram usadas para a célula como unidade de crescimento.
