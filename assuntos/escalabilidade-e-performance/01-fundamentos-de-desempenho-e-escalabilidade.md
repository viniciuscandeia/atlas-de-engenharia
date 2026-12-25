---
assunto: "escalabilidade-e-performance"
topico: "fundamentos-de-desempenho-e-escalabilidade"
resumo: "Vocabulário e modelo mental de desempenho e escalabilidade: latência, tempo de resposta, vazão, utilização, saturação, caracterização de carga, ordens de grandeza de custo e disciplina de medir antes de otimizar."
quando_ler: "ao começar qualquer decisão de arquitetura que mencione \"rápido\", \"escala\" ou \"aguenta N usuários\"; ao descrever a carga de um sistema; ao diagnosticar lentidão sem saber se é desempenho ou escalabilidade"
relacionados: [escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas, escalabilidade-e-performance/04-metodologias-de-analise-de-desempenho, escalabilidade-e-performance/05-profiling, escalabilidade-e-performance/06-benchmarking-e-medicao-de-desempenho, escalabilidade-e-performance/07-orcamento-de-latencia, escalabilidade-e-performance/11-escala-vertical-e-horizontal, escalabilidade-e-performance/24-capacity-planning, planejamento-e-requisitos, custo-e-eficiencia]
---
# Fundamentos de desempenho e escalabilidade

## Conceitos

### Desempenho e escalabilidade são propriedades distintas

- **Desempenho**: quanto tempo uma unidade de trabalho leva para ser concluída (e quanto trabalho por unidade de recurso). Mede-se com carga fixa, tipicamente baixa. Pergunta: "este pedido, sozinho, é rápido?".
- **Escalabilidade**: como o desempenho e o custo evoluem quando um **parâmetro de carga** cresce. Pergunta: "se a carga multiplicar por k, o que acontece com a latência e quantos recursos adicionais preciso?".
- Teste prático (heurística, não definição formal): sistema lento para **um** usuário isolado tem problema de desempenho; sistema rápido para um usuário e lento sob muita carga tem problema de escalabilidade. As soluções diferem: desempenho se ataca com algoritmo, estrutura de dados, redução de trabalho e eliminação de desperdício no caminho de um pedido; escalabilidade se ataca com arquitetura (particionar, replicar, remover ponto de serialização, tornar componentes independentes, desacoplar no tempo).
- Os dois se influenciam: pedidos mais lentos ficam mais tempo em andamento, se sobrepõem mais, aumentam a contenção por recursos compartilhados e reduzem a capacidade efetiva. Melhorar desempenho costuma **adiar** o limite de escalabilidade, mas não o remove.
- **Escalabilidade não é um adjetivo absoluto.** "O sistema escala" é uma frase incompleta. A forma completa é: "o sistema mantém o objetivo de latência X ao crescer o parâmetro de carga P de a para b, com custo que cresce no máximo proporcionalmente (ou como função f)". Sem P, sem faixa e sem objetivo, a afirmação é vazia. Um desenho adequado para uma carga dificilmente atende uma carga dez vezes maior.

### Vocabulário essencial

| Termo | Definição operacional |
|---|---|
| **Tempo de serviço (S)** | Tempo em que o recurso está efetivamente trabalhando no pedido, sem contar espera. |
| **Tempo de espera (W)** | Tempo que o pedido passa em fila aguardando o recurso (inclui espera por thread, conexão, lock, disco, rede). |
| **Tempo de resposta (R)** | O que o cliente observa: R = S + W + atrasos de rede e de qualquer etapa intermediária. É o que importa para o usuário. |
| **Latência** | Termo sobrecarregado. Em sentido estrito, a duração em que o pedido espera para ser atendido (latente); no uso corrente, quase sempre sinônimo de tempo de resposta ou do tempo de uma operação. **Defina o sentido em cada documento** e nunca misture. |
| **Vazão (throughput)** | Trabalho concluído por unidade de tempo (pedidos/s, bytes/s, transações/min). |
| **Taxa de chegada (λ)** | Trabalho oferecido por unidade de tempo. Vazão só iguala λ enquanto há capacidade; acima disso a vazão estabiliza (ou cai) e a fila cresce. |
| **Capacidade (μ)** | Taxa máxima sustentável de conclusão de um recurso com desempenho aceitável. |
| **Utilização (ρ)** | Fração do tempo em que o recurso está ocupado: ρ = λ/μ. 100% significa nenhum trabalho adicional aceito sem enfileirar. |
| **Saturação** | Grau em que o recurso tem trabalho extra que não consegue atender, em geral enfileirado (comprimento de fila). Qualquer saturação não nula já pode ser problema. |
| **Concorrência** | Número de pedidos em andamento simultaneamente no sistema (L). Consome recursos limitados: threads, memória, conexões, descritores. |
| **Carga** | Conjunto de parâmetros numéricos que descrevem o que o sistema recebe (taxa, mistura, tamanho, distribuição de acesso). |
| **Gargalo** | O recurso que primeiro atinge saturação e limita a vazão do conjunto. |

### Relação entre latência, vazão e utilização

Em um recurso compartilhado com chegadas aleatórias:

- Enquanto a utilização é baixa, o tempo de resposta fica próximo do tempo de serviço: R ≈ S.
- À medida que ρ se aproxima de 1, pedidos novos encontram o recurso ocupado com frequência crescente e esperam. Para o modelo mais simples (um servidor, chegadas aleatórias, um único tipo de serviço), o número médio de pedidos no sistema é ρ/(1−ρ) e R ≈ S/(1−ρ).
- Consequência numérica (modelo simples, ordem de grandeza): ρ=50% → R≈2×S; 80% → 5×; 90% → 10×; 95% → 20×; 99% → 100×. A curva é um **joelho**: quase plana e depois quase vertical. O ponto de operação deve ficar antes do joelho.
- Os percentis altos de latência sobem **antes** e **mais** que a média; por isso são um bom indicador antecipado de saturação, e por isso a média é ruim para detectar o problema (detalhe em [02-latencia-percentis-e-cauda](./02-latencia-percentis-e-cauda.md)).
- Um ganho de eficiência (aumentar μ sem mudar λ) reduz ρ e move o sistema para trás na curva: ganhos modestos de μ rendem grandes reduções de latência alta. Quando λ cresce depois, o ganho "desaparece" e a latência volta ao patamar anterior; isso não prova que a otimização foi inútil.
- Relação de contabilidade de concorrência: concorrência média = taxa de chegada × tempo médio no sistema (L = λ·W). Se W dobra com λ constante, a concorrência dobra e pode esgotar threads, conexões ou memória só por causa de lentidão. Derivações e limites em [03-leis-de-escalabilidade-e-teoria-de-filas](./03-leis-de-escalabilidade-e-teoria-de-filas.md).
- Vazão máxima útil não é 100% de utilização: muitos sistemas degradam antes de 100%. A meta de utilização é um parâmetro de projeto, não um acaso.

### Sistemas abertos e fechados

- **Aberto**: chegadas independentes do tempo de resposta (usuários da internet). Sob sobrecarga a fila cresce sem limite.
- **Fechado**: número fixo de clientes, cada um com um pedido em andamento; novo pedido só após a resposta. A vazão cai quando a latência sobe e **a própria carga se autorregula**, o que mascara a cauda.
- Teste de carga fechado subestima a latência alta de um serviço aberto. Escolha o modelo conforme quem gera a carga na produção.

### Caracterização da carga de trabalho

A carga é a entrada do raciocínio; sem ela, "escalar" não tem alvo. Descreva-a com estes parâmetros mínimos:

1. **Taxa de chegada**: média, pico, razão pico/média, ciclo diário e semanal, eventos sazonais e picos de lançamento. Não confunda carga do dia do lançamento com carga em regime.
2. **Mistura de operações**: fração de cada tipo de operação (consulta simples, listagem, escrita, relatório, operação em lote) e o custo relativo de cada uma. Uma operação rara e cara pode dominar o consumo.
3. **Proporção leitura/escrita**: define se replicação e cache ajudam (muita leitura) ou se o gargalo é a serialização de escritas.
4. **Tamanho dos dados**: tamanho de payload, volume total armazenado, taxa de crescimento, cardinalidade.
5. **Distribuição de acesso**: uniforme ou concentrada (poucos itens muito acessados, cauda longa). Distribuição concentrada favorece cache e prejudica particionamento (pontos quentes).
6. **Quem, por quê, o quê, como muda no tempo**: origem (cliente, região, perfil), caminho de código que gera a carga, tipo de operação e série temporal.
7. **Concorrência e sessões**: usuários simultâneos, pedidos em andamento, duração de sessão, tempo de reflexão entre pedidos.
8. **Padrão de chegada**: aleatório, em rajadas, sincronizado (tarefas agendadas no início da hora, reconexões em massa após falha). O tráfego real é mais agrupado que o modelo aleatório simples.

Mesmo sistema, mesma vazão em bytes, cargas diferentes: 100 mil escritas pequenas por segundo e 100 escritas de 100 MB por segundo exigem arquiteturas diferentes. Os parâmetros que importam dependem da arquitetura: taxa de requisições de um serviço, proporção leitura/escrita de uma base, razão acerto/erro de um cache, número de seguidores por usuário em um fan-out.

### Dimensões de crescimento

Cada dimensão pressiona recursos diferentes e pede estratégias diferentes. Registre explicitamente qual está sendo considerada:

| Dimensão | Pressiona | Sintoma típico |
|---|---|---|
| Usuários / clientes | concorrência, conexões, sessões, memória | filas de conexão, esgotamento de threads |
| Requisições por segundo | CPU, rede, serialização em recursos compartilhados | saturação de CPU, filas |
| Volume de dados | armazenamento, índices, tempo de varredura, backup | consultas que degradam com o tamanho; operações de manutenção que não cabem na janela |
| Complexidade (mais funcionalidades, mais integrações, mais dependências) | número de chamadas por pedido, fan-out, tamanho do grafo de dependências | latência de cauda crescente por amplificação |
| Tamanho dos itens | memória, banda, tempo de cópia | pedidos grandes monopolizam recursos |
| Geografia | latência entre regiões, replicação | latência mínima limitada pela velocidade da luz |

### Ordens de grandeza de custo de operações

Valores aproximados de uma lista pública popularizada por volta de 2012. Servem para **raciocínio de ordem de grandeza**, não como medida do hardware atual; as razões entre níveis mudaram menos que os valores absolutos. Verifique a ordem de grandeza no ambiente real antes de projetar.

| Operação | Ordem de grandeza |
|---|---|
| Referência a cache de CPU nível 1 | ~0,5 ns |
| Previsão de desvio errada | ~5 ns |
| Referência a cache nível 2 | ~7 ns |
| Travar/destravar exclusão mútua | ~25 ns |
| Referência à memória principal | ~100 ns |
| Comprimir 1 KB | ~3 µs |
| Enviar 1 KB em rede de 1 Gbps | ~10 µs |
| Leitura aleatória de 4 KB em armazenamento de estado sólido | ~150 µs |
| Ler 1 MB sequencialmente da memória | ~250 µs |
| Ida e volta dentro do mesmo datacenter | ~500 µs |
| Ler 1 MB sequencialmente de armazenamento de estado sólido | ~1 ms |
| Posicionamento (seek) em disco rotacional | ~10 ms |
| Ler 1 MB sequencialmente de disco rotacional | ~20 ms |
| Ida e volta entre continentes | ~150 ms |

Leituras que um projetista deve internalizar:

- Cada degrau (memória → rede local → disco → rede entre regiões) custa uma a três ordens de grandeza a mais que o anterior. Uma chamada remota custa milhares de vezes uma referência à memória.
- **Sequencial é muito mais barato que aleatório** em qualquer nível de armazenamento.
- **Latência entre regiões tem piso físico**: não se melhora com mais hardware, só com aproximar dados e computação do usuário.
- Compressão e serialização valem a pena quando o custo de transmitir supera o custo de comprimir.
- Chamadas sequenciais somam: 20 chamadas de 0,5 ms em série são 10 ms, antes de qualquer processamento. Veja [07-orcamento-de-latencia](./07-orcamento-de-latencia.md).

### Medir antes de otimizar

- Otimizar sem medição tem baixa taxa de acerto: a intuição sobre onde o tempo é gasto falha com frequência, inclusive em programadores experientes. Medições devem identificar o código crítico **antes** de qualquer transformação voltada a eficiência.
- A formulação clássica não condena eficiência, condena otimização **prematura**: ignorar pequenas eficiências na maior parte do código, mas não perder a oportunidade nos poucos pontos realmente críticos, depois de identificados.
- **Negligência** é diferente: decisões estruturais de baixo custo hoje e muito caras depois (modelo de dados, fronteiras de serviço, protocolo, formato de dados, ponto de serialização, estado em memória do processo) devem considerar desempenho e escalabilidade desde o projeto, com estimativas de ordem de grandeza. Desempenho é atributo de qualidade; os objetivos são especificados no assunto [planejamento-e-requisitos](../planejamento-e-requisitos/).
- Medir um nível mais fundo: não basta medir o resultado agregado; meça também os mecanismos internos que explicam por que o resultado é aquele (onde o tempo vai, o que limita). Um número isolado sem explicação não sustenta decisão.
- Antimétodos a reconhecer e recusar: procurar só onde a luz é boa (usar a ferramenta de medição que se conhece, não a que responde à pergunta), mudar parâmetros ao acaso e manter o que parecer melhor, culpar um componente de outra equipe sem evidência.

## Regras

1. **DEVE** declarar escalabilidade sempre como tripla: parâmetro de carga, faixa de crescimento e objetivo de latência/custo mantido. Porque: "escala" sem referência não é verificável nem comparável.
2. **DEVE** descrever a carga com os parâmetros da seção de caracterização (taxa e pico, mistura, leitura/escrita, tamanho, distribuição de acesso, concorrência) antes de escolher arquitetura. Porque: arquiteturas escaláveis são construídas sobre suposições de quais operações serão comuns e quais serão raras; essas suposições vêm da carga.
3. **DEVE** classificar cada queixa de lentidão como problema de desempenho (lento com um usuário) ou de escalabilidade (rápido com um, lento sob carga) antes de propor solução. Porque: as soluções são diferentes e a errada gasta esforço sem efeito (adicionar servidores não conserta algoritmo ruim de um pedido; otimizar um laço não remove ponto de serialização).
4. **DEVE** medir a latência como o usuário a percebe (de ponta a ponta, no cliente quando possível) e acompanhar também latência de pedidos com erro separadamente dos bem-sucedidos. Porque: métricas só de servidor escondem indisponibilidade percebida, e erros rápidos mascaram lentidão real.
5. **DEVE** tratar tempo de resposta como **distribuição**, não como um número; reportar ao menos mediana e percentis altos. Porque: a média é puxada por poucos pedidos lentos e não descreve a experiência típica nem a pior (ver [02-latencia-percentis-e-cauda](./02-latencia-percentis-e-cauda.md)).
6. **DEVE** definir uma meta de utilização por recurso, abaixo do joelho da curva, e dimensionar para ela. Porque: o tempo de espera cresce de forma não linear perto de 100% e muitos sistemas degradam antes de saturar.
7. **DEVE** monitorar saturação (filas, esperas), não só utilização. Porque: utilização média esconde rajadas; fila não nula é o sinal direto de trabalho que o recurso não consegue atender.
8. **DEVE** identificar o gargalo por medição antes de otimizar, e re-medir depois. Porque: intuição sobre o ponto crítico erra com frequência e otimizar fora do gargalo não muda a vazão do conjunto.
9. **DEVE** usar ordens de grandeza de custo (memória, rede local, disco, rede entre regiões) para estimar o caminho crítico no projeto, antes de escrever código. Porque: elimina arquiteturas inviáveis (por exemplo, dezenas de chamadas entre regiões em série) a custo quase zero.
10. **DEVE** registrar a unidade e a janela de cada métrica de carga (por segundo, por minuto; média, pico) e a data da medição. Porque: números sem janela são ambíguos e carga muda com o tempo.
11. **DEVERIA** modelar o crescimento esperado de cada dimensão (usuários, requisições, dados, complexidade) com um horizonte, e revisá-lo periodicamente. Porque: o desenho que atende hoje raramente atende dez vezes mais; saber qual dimensão cresce diz qual estratégia preparar.
12. **DEVERIA** diferenciar carga de lançamento de carga em regime e carga de pico recorrente de pico excepcional. Porque: dimensionar para o dia de lançamento superdimensiona; ignorá-lo derruba o lançamento.
13. **DEVERIA** distinguir sistema aberto de fechado ao projetar testes e capacidade. Porque: carga fechada autorregula e subestima a cauda de um serviço aberto.
14. **DEVERIA** considerar desempenho e escalabilidade nas decisões estruturais difíceis de reverter (modelo de dados, fronteiras de serviço, protocolo, estado), com estimativa de ordem de grandeza. Porque: otimização prematura de detalhe é desperdício; ignorar a estrutura é negligência cara de corrigir.
15. **DEVERIA** acompanhar a relação entre desempenho, escalabilidade e estabilidade: lentidão aumenta sobreposição e contenção; falta de capacidade força enfileirar (mais lentidão) ou rejeitar (erros); erros geram retentativas que aumentam a carga. Porque: o ciclo de realimentação explica colapsos que nenhuma das três propriedades explica isoladamente.
16. **EVITAR** afirmar "o sistema escala" ou "é de alta performance" sem números, faixa e condições. Porque: não é refutável e esconde o ponto de ruptura.
17. **EVITAR** usar a média de latência como indicador de saúde ou de experiência do usuário. Porque: a média pouco reage à cauda; percentis altos são o indicador antecipado de sobrecarga. A média serve para acompanhar eficiência (custo por pedido), e os percentis altos não servem para isso.
18. **EVITAR** otimizar código por intuição, sem perfil que o aponte como crítico. Porque: o custo é manutenção pior e ganho nulo no gargalo real.
19. **EVITAR** tratar escalabilidade como "adicionar máquinas". Porque: se existe ponto de serialização (recurso único, lock global, linha quente) ou o custo por pedido é alto, mais máquinas não resolvem e podem piorar a contenção.
20. **EVITAR** extrapolar números de uma tabela pública de latências como se fossem do hardware atual. Porque: valores absolutos mudam com o hardware; só as razões entre níveis são estáveis.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Um único pedido, sem concorrência, já é lento | Tratar como **desempenho**: perfilar, reduzir trabalho, corrigir algoritmo/estrutura de dados/consulta | — |
| Rápido isolado, lento sob carga | Tratar como **escalabilidade**: achar o recurso saturado ou ponto de serialização, e então escalar, particionar, replicar ou reduzir contenção | Se não há saturação visível, suspeitar de contenção em recurso compartilhado, filas internas ou limites de concorrência |
| Sistema com carga mal conhecida | Caracterizar a carga (instrumentar, amostrar produção) antes de projetar capacidade | Se ainda não há produção, estimar com premissas explícitas, registrá-las e planejar para revisá-las |
| Utilização perto ou acima da meta de utilização | Reduzir carga por instância, adicionar capacidade ou reduzir custo por pedido | Se a latência já subiu, tratar como saturação ativa: aplicar proteção de sobrecarga ([resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/)) |
| Latência alta com utilização baixa | Procurar espera em outro recurso (bloqueio, pool de conexões, dependência lenta, GC/pausas) | Se há fila em algum recurso, ele é o gargalo; medir esperas, não só CPU |
| Leitura dominante e acesso concentrado | Considerar cache e réplicas de leitura ([15-fundamentos-e-camadas-de-cache](./15-fundamentos-e-camadas-de-cache.md)) | Se escrita domina, olhar particionamento, lote e redução de serialização |
| Dado ou carga que cabe com folga em uma máquina por vários anos | Escala vertical e simplicidade | Se a projeção ultrapassa a máquina viável ou o custo vertical cresce de forma desproporcional, ver [11-escala-vertical-e-horizontal](./11-escala-vertical-e-horizontal.md) |
| Decisão é estrutural e cara de reverter | Estimar desempenho por ordem de grandeza no projeto | Se é detalhe local reversível, adiar otimização até haver medição |
| Código não está no caminho crítico medido | Priorizar legibilidade e manutenção | Se está nos poucos pontos críticos medidos, otimizar com medição antes e depois |
| Teste de carga | Usar modelo aberto se a carga real é aberta (chegadas independentes) | Usar modelo fechado só quando há população fixa de clientes que esperam resposta |
| Precisa de especificar o objetivo | Registrar como atributo de qualidade com cenário (assunto [planejamento-e-requisitos](../planejamento-e-requisitos/)) | — |
| Questão é de custo financeiro da capacidade | Ver [custo-e-eficiencia](../custo-e-eficiencia/) | — |

> Nota (posição minoritária): parte da literatura e dos praticantes trata "desempenho", "escalabilidade" e "estabilidade" como um único triângulo inseparável e define escalabilidade apenas como o número de tarefas simultâneas suportadas. A posição dominante, adotada aqui, define escalabilidade como o comportamento do desempenho e do custo diante do crescimento de um parâmetro de carga. As duas concordam que as três propriedades se influenciam.

> Nota (posição minoritária): "latência" tem duas acepções (tempo de espera antes do atendimento; tempo total da operação). A segunda domina o uso corrente. Documente a acepção escolhida.

> Nota (posição minoritária): alguns autores veem na máxima de evitar otimização prematura um excesso e defendem rigor de eficiência desde cedo em qualquer código de qualidade. A posição dominante, adotada aqui, é: não otimizar detalhes sem medição, mas considerar desempenho nas decisões estruturais.

## Checklist

**Ao planejar**

- [ ] O parâmetro de carga que cresce está nomeado, com faixa e horizonte?
- [ ] A carga está caracterizada: taxa média e de pico, mistura de operações, leitura/escrita, tamanhos, distribuição de acesso, concorrência?
- [ ] As dimensões de crescimento relevantes (usuários, requisições, dados, complexidade, geografia) estão listadas e priorizadas?
- [ ] O objetivo de latência é de ponta a ponta e está definido por percentil, não só por média?
- [ ] O caminho crítico foi estimado por ordem de grandeza (chamadas em série, quantidade de saltos, entre regiões)?
- [ ] Há meta de utilização por recurso e plano para saturação?
- [ ] Os pontos de serialização conhecidos (recurso único, lock global, linha quente) estão identificados?
- [ ] Está definido como medir (instrumentação) antes de o sistema existir em produção?
- [ ] Decisões estruturais difíceis de reverter foram avaliadas quanto a desempenho?

**Ao revisar**

- [ ] A queixa foi classificada como desempenho ou escalabilidade antes da solução?
- [ ] Há medição (perfil, métrica por recurso) apontando o gargalo, e re-medição após a mudança?
- [ ] Os números citam unidade, janela, data e ambiente?
- [ ] Utilização e saturação (filas) foram observadas, não só a média de CPU?
- [ ] Latência de pedidos com erro está separada da de sucesso?
- [ ] Os testes de carga usam modelo aberto/fechado coerente com a produção?
- [ ] A otimização proposta está no caminho crítico medido, ou é intuição?
- [ ] O ganho obtido foi comparado com a linha de base e o efeito de crescimento posterior foi considerado?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Afirmação "escala horizontalmente" sem parâmetro, faixa ou número | Reescrever como tripla (carga, faixa, objetivo) e validar com teste |
| Adicionar instâncias e a latência não melhora | Procurar ponto de serialização, recurso compartilhado saturado ou dependência única |
| Otimização de código sem perfil, com ganho nulo na latência ponta a ponta | Perfilar, achar o gargalo, otimizar ali, re-medir |
| Dashboard só com média de latência e CPU média | Acrescentar percentis, filas/saturação, taxa de erro e latência de erros |
| Teste de carga com número fixo de clientes aguardando resposta e latência "ótima" | Repetir com chegadas independentes (modelo aberto) na taxa esperada |
| Capacidade dimensionada para 100% de utilização | Definir meta de utilização abaixo do joelho e recalcular |
| Capacidade dimensionada para o pico do dia de lançamento como regime | Separar pico excepcional de regime; usar absorção, fila ou degradação para o excepcional |
| Latência medida só no servidor | Medir de ponta a ponta, no ponto do usuário |
| Erros rápidos melhoram a média de latência | Separar latência de sucesso e de falha; contar falhas |
| Retentativas sem limite ou sem recuo amplificam a carga durante lentidão | Recuo exponencial com variação aleatória, limite de retentativas e rejeição na origem |
| Pedido fazendo dezenas de chamadas remotas em série | Reduzir saltos, paralelizar, agregar ou mover dado para perto; ver [07-orcamento-de-latencia](./07-orcamento-de-latencia.md) |
| Projeto "otimizado" sem requisito de desempenho, com código ilegível | Reverter ao claro; otimizar só o que a medição apontar |
| Decisão estrutural ignora desempenho ("depois a gente otimiza") e a correção exige reescrita | Estimativa de ordem de grandeza e prova de conceito no projeto |
| Procurar o problema só com a ferramenta de medição disponível ou conhecida | Escolher a medição pela pergunta, não pela ferramenta |
| Culpar dependência de outra equipe sem evidência | Medir o tempo gasto na fronteira e dividir a latência por etapa |
| Mudar parâmetros ao acaso e manter o que "parece" melhor | Hipótese, mudança única, medição controlada, decisão por evidência |
| Usar números de latência de uma tabela pública antiga como especificação | Medir no ambiente real; usar a tabela só para razões entre níveis |

## Exemplo agnóstico

Caracterizar a carga e estimar concorrência e capacidade por instância, em pseudocódigo.

```text
# 1. Descrição da carga (um registro por tipo de operação)
carga = {
  periodo_medicao: "7 dias, janela de 1 min",
  operacoes: [
    { nome: "consultar_item",  fracao: 0.80, lambda_pico_por_s: 800, S_ms: 8,   tamanho_resp_kb: 4  },
    { nome: "listar_itens",    fracao: 0.15, lambda_pico_por_s: 150, S_ms: 40,  tamanho_resp_kb: 60 },
    { nome: "gravar_pedido",   fracao: 0.05, lambda_pico_por_s: 50,  S_ms: 25,  tamanho_resp_kb: 1  }
  ],
  razao_leitura_escrita: 95:5,
  distribuicao_acesso: "concentrada: 5% dos itens recebem 70% das leituras",
  razao_pico_media: 4,
  crescimento_esperado: "usuarios x3 em 12 meses; dados x5"
}

# 2. Trabalho total por segundo, em segundos de servico por segundo (carga em "servidores ocupados")
trabalho = soma(op.lambda_pico_por_s * op.S_ms / 1000 para op em carga.operacoes)
#          = 800*0.008 + 150*0.040 + 50*0.025 = 6.4 + 6.0 + 1.25 = 13.65

# 3. Instancias necessarias para utilizacao alvo (abaixo do joelho)
rho_alvo = 0.6
nucleos_por_instancia = 4
instancias = teto(trabalho / (rho_alvo * nucleos_por_instancia))     # = teto(13.65 / 2.4) = 6

# 4. Concorrencia esperada (Lei de Little, L = lambda * W), com W estimado por S/(1 - rho)
W_consultar = (0.008 / (1 - rho_alvo))                  # = 0.020 s
L_consultar = 800 * W_consultar                         # = 16 pedidos em andamento (total do servico)
# Dimensionar pools de threads/conexoes com folga sobre L, nao sobre a media de S.

# 5. Verificacoes de ordem de grandeza
# - gravar_pedido faz 1 escrita local + 1 chamada na mesma regiao: ~0.5 ms de rede, ok.
# - se exigir confirmacao entre regioes: +150 ms por pedido no minimo; incompativel com S=25 ms.
# - leitura concentrada e 95% leitura: candidato a cache; escrita 5%: nao e o gargalo.

# 6. O que medir para validar (antes de otimizar):
#    lambda por operacao, S e W por operacao, utilizacao e fila por recurso,
#    percentis de resposta, latencia de erros, quem gera o pico.
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 1 (Reliable, Scalable, and Maintainable Applications) — https://dataintensive.net/ — embasa: escopo do livro e sua tese sobre sistemas confiáveis, escaláveis e sustentáveis (página oficial aberta). O texto do capítulo não foi aberto (não aberto: citado por conhecimento consolidado: cap. 1, seções "Describing Load", "Describing Performance", "Approaches for Coping with Load"); as regras sobre parâmetros de carga, resposta como distribuição e escala vertical × horizontal foram confirmadas pelas notas de leitura listadas em Blogs.
- Brendan Gregg, *Systems Performance: Enterprise and the Cloud*, 2ª ed., caps. 1 e 2 — https://www.brendangregg.com/systems-performance-2nd-edition-book.html — embasa: definição de desempenho de sistemas, objetivos (preço/desempenho e redução de outliers de latência) e ênfase em metodologia; o texto dos capítulos não foi aberto (não aberto: citado por conhecimento consolidado: caps. 1 e 2), e o conteúdo metodológico foi confirmado nas páginas de metodologia do autor listadas abaixo.

**Artigos/papers**

- Donald Knuth, "Structured Programming with go to Statements", ACM Computing Surveys, vol. 6, nº 4, 1974 — https://Www.Gwern.net/doc/cs/algorithm/1974-knuth.pdf — embasa: otimização prematura, medir antes de otimizar, 97%/3% de código crítico, intuição falha sem ferramentas de medição.
- John Ousterhout, "Always Measure One Level Deeper", Communications of the ACM, vol. 61, nº 7, jul. 2018 — https://rcs.uwaterloo.ca/~ali/cs854-f23/papers/onelevel.pdf — embasa: medir também os mecanismos internos para explicar o resultado; medições superficiais enganam (apenas a primeira página do texto foi lida).

**Blogs**

- Marc Brooker, "Utilization" — https://brooker.co.za/blog/2021/08/05/utilization.html — embasa: ρ = λ/μ, número médio no sistema ρ/(1−ρ), joelho da curva, eficiência reduz ρ, percentis altos como indicador antecipado, média para medir eficiência.
- Marc Brooker, "Little's Law" — https://brooker.co.za/blog/2018/06/20/littles-law.html — embasa: L = λW, dimensionamento por concorrência, premissas e limites (média, estacionariedade, realimentação).
- Brendan Gregg, "The USE Method" — https://www.brendangregg.com/usemethod.html — embasa: definições de utilização, saturação e erros; média esconde rajadas.
- Brendan Gregg, "Performance Methodologies" — https://www.brendangregg.com/methodology.html — embasa: caracterização de carga (quem, por quê, o quê, como muda), análise por divisão de tempo, antimétodos.
- Simon Ince, "Performance, Scalability, and Stability" (MSDN Blogs, 2009) — https://learn.microsoft.com/en-us/archive/blogs/simonince/performance-scalability-and-stability — embasa: definições informais e interações entre desempenho, escalabilidade e estabilidade (posição minoritária registrada na seção Decisões).
- Notas de leitura do capítulo 1 de Kleppmann — https://schatzopoulos.github.io/docs/reliable-scalable-maintainable — embasa: parâmetros de carga, escalabilidade relativa a um tipo de crescimento, resposta como distribuição, escala vertical × horizontal, arquitetura específica da carga (fonte secundária).

**Sites/guias de referência**

- "Latency Numbers Every Programmer Should Know" (versão pública mantida pela comunidade) — https://gist.github.com/jboner/2841832 — embasa: ordens de grandeza de custo de operações (valores de cerca de 2012).
- Google, *Site Reliability Engineering*, "Monitoring Distributed Systems" — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: quatro sinais (latência, tráfego, erros, saturação), separar latência de erros e sucessos, média escondendo cauda, latência alta como sinal antecipado de saturação.
- Google, *Site Reliability Engineering*, "Service Best Practices" — https://sre.google/sre-book/service-best-practices/ — embasa: não confundir carga do dia do lançamento com carga em regime, retentativas amplificando carga, medir latência onde o usuário a percebe, teste de carga para fixar razão recurso/capacidade.
