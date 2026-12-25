---
assunto: produto-ux-e-processo
topico: antipadroes-e-criterios-de-escolha-em-produto-e-processo
resumo: "Catálogo de antipadrões de produto, UX e processo com sinais observáveis, mais guias de decisão: método de evidência por pergunta, experimentar ou só lançar, e rigor de processo por tamanho e estágio."
quando_ler: "ao diagnosticar por que um time entrega muito e aprende pouco, ao escolher método de pesquisa ou experimento para uma pergunta de produto, ou ao dimensionar processo para um time ou produto novo"
relacionados: [produto-ux-e-processo/01-fundamentos-de-produto-e-processo, produto-ux-e-processo/02-descoberta-continua-e-mapeamento-de-oportunidades, produto-ux-e-processo/04-pesquisa-qualitativa-com-usuarios, produto-ux-e-processo/05-pesquisa-quantitativa-e-questionarios, produto-ux-e-processo/06-testes-de-usabilidade-e-avaliacao-de-interface, produto-ux-e-processo/07-prototipacao-e-validacao-de-hipoteses, produto-ux-e-processo/10-metricas-de-produto-e-arvore-de-metricas, produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b, produto-ux-e-processo/15-analise-estatistica-de-experimentos, produto-ux-e-processo/17-validade-e-armadilhas-de-experimentos, produto-ux-e-processo/18-alternativas-ao-teste-a-b-classico, produto-ux-e-processo/19-programa-de-experimentacao-governanca-e-etica, produto-ux-e-processo/20-fundamentos-de-agilidade-e-pensamento-lean, produto-ux-e-processo/21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso, produto-ux-e-processo/23-cadencias-e-ritos-do-time, produto-ux-e-processo/26-retrospectivas-e-melhoria-continua, sociotecnico, entrega-continua, testes-e-qualidade]
---
# Antipadrões e critérios de escolha em produto, UX e processo

Este tópico é a síntese transversal do assunto. Não ensina cada técnica: aponta para os tópicos próprios. Antipadrões de estrutura de times e de comunicação ficam em [sociotecnico](../sociotecnico/); antipadrões de entrega e de testes ficam em [entrega-continua](../entrega-continua/) e [testes-e-qualidade](../testes-e-qualidade/).

## Conceitos

**Saída versus resultado.** Saída é o que o time produz (funcionalidades, páginas, itens fechados). Resultado é a mudança de comportamento do usuário ou do negócio que a saída causa. A "armadilha da construção" é medir sucesso por saída porque saída é fácil de contar, enquanto resultado exige entender o problema do cliente. Quase todos os antipadrões abaixo são variantes dessa troca de proxy.

**Descoberta e entrega.** Descoberta (construir para aprender) decide o que vale construir e testa quatro riscos: valor, usabilidade, viabilidade técnica e viabilidade de negócio. Entrega (construir para ganhar) produz algo de qualidade comercial. As duas atividades são contínuas e simultâneas, não fases em sequência. Ver [02](./02-descoberta-continua-e-mapeamento-de-oportunidades.md) e [07](./07-prototipacao-e-validacao-de-hipoteses.md).

**Antipadrão de produto e processo.** Prática recorrente que parece racional localmente (agrada o patrocinador, gera relatório, cria sensação de controle) mas destrói a capacidade de aprender ou de decidir bem. Reconhece-se por sinais observáveis, não por intenção. Quem pratica geralmente tem boa intenção: proteger um time sobrecarregado, reduzir risco percebido, dar previsibilidade.

**Teatro.** Forma de uma prática sem a função dela. Teatro de descoberta tem entrevistas, mas nenhuma decisão muda por causa delas. Teatro de experimentação tem testes controlados, mas sem hipótese, sem poder estatístico ou sem consequência para a decisão. Processo ritual tem cerimônias sem decisões.

**Evidência proporcional ao risco.** Princípio de escolha deste tópico: o esforço gasto para reduzir uma incerteza deve ser proporcional ao custo de errar e à reversibilidade da decisão. Decisão barata e reversível pede o método mais barato que informe algo; decisão cara e irreversível pede evidência mais forte.

**Três dimensões de método de pesquisa.** (1) Atitudinal (o que as pessoas dizem) versus comportamental (o que fazem). (2) Qualitativo (por quê e como corrigir) versus quantitativo (quanto e quantos). (3) Contexto de uso: uso natural, uso roteirizado, uso limitado de protótipo, ou sem uso do produto. A fonte dominante recomenda inclinar-se ao comportamental quando possível.

**Quatro momentos de pesquisa.** Descobrir (entender necessidades antes de construir), explorar (definir o espaço do problema e opções de desenho), testar (verificar se o desenho funciona) e escutar (monitorar o uso real). Pesquisa feita mais cedo tem mais impacto.

## Regras

1. **DEVE** medir o efeito do que foi lançado em relação a uma hipótese declarada antes do lançamento. Porque: lançar sem medir é o sinal mais citado de fábrica de funcionalidades e impede qualquer aprendizado.
2. **DEVE** escrever, antes de pesquisar ou experimentar, a decisão que o resultado pode mudar e o que faria o time decidir diferente. Porque: pesquisa sem decisão associada vira confirmação de escolha já tomada.
3. **DEVE** escolher o método de evidência pela pergunta (por quê, quanto, funciona, o que as pessoas fazem) e pelo estágio, não pela familiaridade da equipe. Porque: times tendem a repetir um ou dois métodos conhecidos e responder perguntas que o método não alcança.
4. **DEVE** parear método qualitativo e quantitativo quando o número mostra um problema mas não a causa. Porque: dados dizem o que acontece; pesquisa direta explica por quê.
5. **DEVE** estimar tamanho de amostra e poder estatístico antes de lançar qualquer teste controlado, e abster-se do teste quando o tráfego não permite detectar o efeito mínimo relevante em prazo aceitável. Porque: teste subdimensionado produz resultado "significativo" não confiável e dá falsa autoridade a uma decisão.
6. **DEVE** definir métricas de sucesso, métricas de guarda e o critério de decisão antes de ver dados. Porque: escolher a métrica depois do resultado permite justificar qualquer decisão.
7. **DEVE** registrar o resultado de pesquisas e experimentos, inclusive os que contrariam a decisão em curso, e deixar a decisão rastreável até a evidência. Porque: aprendizado não registrado se perde, e resultados negativos são a parte mais valiosa. Ver [08](./08-operacao-de-pesquisa-e-gestao-de-achados.md).
8. **DEVE** deixar cada prática de processo ser escolhida e ajustada pelo time que a executa, com base em seus valores e resultados, e não imposta como pacote. Porque: método prescrito de fora contradiz o princípio de que quem faz o trabalho decide como trabalhar.
9. **DEVERIA** envolver design e engenharia na descoberta desde o início, em vez de recebê-los com a decisão pronta. Porque: design chamado tarde só embeleza uma decisão já tomada e engenharia excluída perde a chance de propor soluções.
10. **DEVERIA** limitar o número de ideias em construção e ordenar por risco e evidência, não por quem pediu. Porque: trabalho em progresso alto alimenta vários antipadrões (ocupação total, busca de solução mágica). Ver [21](./21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso.md).
11. **DEVERIA** tratar roteiro como conjunto de problemas ou resultados a atingir, com nível de confiança por item, e não como lista de funcionalidades com data. Porque: pelo menos metade das ideias não funciona; um roteiro de funcionalidades assume o contrário.
12. **DEVERIA** pagar o custo de rigor (hardening, escala, segurança) só depois que a evidência sustenta a solução. Porque: endurecer o que será descartado é desperdício.
13. **EVITAR** perguntar ao usuário se ele quer uma funcionalidade e tratar "sim" como validação. Porque: opinião declarada é atitudinal e superestima uso real; observe comportamento ou compromisso (tempo, dados, dinheiro, uso do protótipo).
14. **EVITAR** métricas que só sobem (cadastros acumulados, páginas vistas totais, itens entregues) como medida de sucesso. Porque: não distinguem valor entregue de atividade e não falham nunca.
15. **EVITAR** medir pessoas ou times por número de experimentos rodados, de funcionalidades entregues ou de pontos concluídos. Porque: o alvo vira o proxy (Lei de Goodhart) e a qualidade da decisão cai.
16. **EVITAR** reorganizações e adoções de processo "tudo ou nada". Porque: mudança incremental com compartilhamento de aprendizado tem resultado mais confiável.
17. **EVITAR** transformar decisão de produto em projeto com escopo, prazo e caso de negócio fixos antes de a solução existir. Porque: não se prevê receita e custo de uma ideia não validada.

## Decisões

### Qual método de evidência para qual pergunta

| Se a pergunta é | Faça | Senão |
|---|---|---|
| "Quais problemas e necessidades existem?" (sem produto ainda ou área nova) | Entrevistas e observação em campo, depois pesquisa quantitativa para dimensionar o que apareceu ([04](./04-pesquisa-qualitativa-com-usuarios.md), [05](./05-pesquisa-quantitativa-e-questionarios.md)) | Se já há uso em produção, comece por análise de comportamento e feedback ([11](./11-analise-de-comportamento-de-uso.md), [09](./09-feedback-continuo-de-usuarios-em-producao.md)) |
| "Esta ideia resolve o problema?" (antes de construir) | Protótipo de baixa fidelidade ou com dados reais para poucos usuários, observando o que fazem ([07](./07-prototipacao-e-validacao-de-hipoteses.md)) | Se o risco é só técnico, faça uma prova de viabilidade técnica sem usuário |
| "As pessoas conseguem usar isto?" | Teste de usabilidade moderado com poucos participantes, em ciclos curtos ([06](./06-testes-de-usabilidade-e-avaliacao-de-interface.md)) | Avaliação por especialista como complemento barato, nunca como substituto quando há acesso a usuários |
| "Como organizar navegação e categorias?" | Classificação de cartões e teste de árvore | Se a estrutura já existe, teste de tarefas |
| "Quantas pessoas fazem X? Onde saem do fluxo?" | Análise de funil, coorte e retenção ([11](./11-analise-de-comportamento-de-uso.md)) | Pesquisa com amostra quantitativa se não há instrumentação |
| "Por que fazem X?" | Entrevista, observação, repetição de sessões gravadas | Nunca responder "por quê" só com número |
| "Qual das duas versões move a métrica?" | Experimento controlado, se as condições da seção seguinte valem ([14](./14-fundamentos-de-experimentacao-e-testes-a-b.md)) | Alternativas de [18](./18-alternativas-ao-teste-a-b-classico.md) |
| "O produto está melhorando ao longo do tempo?" | Avaliação comparativa recorrente (tarefa, tempo, erro, satisfação) e métricas de produto ([10](./10-metricas-de-produto-e-arvore-de-metricas.md)) | Pesquisa recorrente de satisfação, ciente de que é atitudinal |
| "O que os usuários pedem e reclamam hoje?" | Canais de feedback, buscas internas, tickets de suporte categorizados | Entrevistas com equipe de vendas e suporte para o vocabulário e as lacunas |

Regra prática de combinação: use um método qualitativo comportamental para descobrir ou explicar, um quantitativo para dimensionar ou confirmar. Se só puder fazer uma atividade para melhorar um sistema existente, o teste de usabilidade qualitativo com pensamento em voz alta tem a melhor razão custo-benefício.

### Experimentar ou só lançar

| Se | Faça | Senão |
|---|---|---|
| Decisão reversível em horas, efeito esperado grande e óbvio, risco baixo | Lance com monitoramento de métricas de guarda e reversão rápida | Se o efeito é pequeno e incerto, considere experimento |
| Tráfego insuficiente para detectar o efeito mínimo relevante em prazo útil | Não faça teste controlado; use método qualitativo, ou lance gradual com observação de efeitos grandes | Aumente o efeito testado (mudança maior), reduza variância ou estenda o prazo se o custo de espera for aceitável |
| Há dúvida real sobre direção do efeito, mudança toca receita, retenção ou confiança, e há tráfego | Experimento controlado com métrica principal, guardas e duração definidas | Lançamento gradual por faixas de exposição |
| Mudança é correção de defeito, requisito legal, de segurança ou de acessibilidade | Lance; mede-se depois só para detectar regressão | Experimente apenas o desenho se houver mais de uma forma legítima de cumprir |
| O número de usuários é pequeno, mas o valor por usuário é alto (produto empresarial) | Estudos qualitativos repetidos, protótipos com contas reais, métricas de uso por conta | Quase-experimentos e análises antes-depois com cautela ([18](./18-alternativas-ao-teste-a-b-classico.md)) |
| Efeito de rede ou interferência entre usuários inviabiliza randomizar por usuário | Randomize por grupo, região ou período, ou use estudo observacional causal | Lançamento escalonado com comparação |
| A resposta depende de efeito de longo prazo (hábito, retenção em meses) | Experimento longo com grupo de retenção ou proxy validado | Entrevista e pesquisa de coorte; aceite menor certeza |

**Custo versus valor da informação.** Estime valor esperado de informação = (probabilidade de o resultado mudar a decisão) × (ganho de decidir certo em vez de errado, em escala e tempo). Se o experimento custa mais que isso, ou se o prazo de espera custa mais que o erro provável, lance. O custo de um experimento inclui engenharia de duas variantes, instrumentação, tempo de exposição, atraso do aprendizado seguinte, manutenção de código morto e atenção de análise. Quando a plataforma de experimentação já existe e cada teste é barato, o ponto de equilíbrio cai e testar quase tudo que é incerto compensa; quando cada teste exige montagem manual, reserve para decisões de maior aposta.

**Pré-requisitos mínimos de um experimento confiável:** unidade de randomização definida, instrumentação que registra exposição e resultado, métrica principal acordada, tamanho de amostra calculado, critério de parada fixado, e disposição de agir sobre o resultado, inclusive o nulo. Sem um deles, não faça. Ver [14](./14-fundamentos-de-experimentacao-e-testes-a-b.md), [15](./15-analise-estatistica-de-experimentos.md), [16](./16-infraestrutura-de-experimentacao.md), [17](./17-validade-e-armadilhas-de-experimentos.md).

> Nota (posição minoritária): parte dos praticantes de otimização de conversão defende testar quase toda mudança, mesmo pequena, pelo valor acumulado em grande escala e pelo hábito de medir. A posição dominante nas fontes consultadas é mais condicional: testar quando há tráfego, incerteza e consequência; usar métodos qualitativos em produto novo e lançamento gradual no restante. Também há quem avalie que, para produtos com componentes de IA, avaliações offline cobrem a qualidade e o teste controlado deve ficar para estabelecer valor, por ser mais caro e lento.

### Que rigor de processo para que tamanho e estágio

| Se | Faça | Senão |
|---|---|---|
| Produto novo, poucos usuários, time de 1 a 5 pessoas, ideia ainda não validada | Mínimo: objetivo de resultado escrito, conversas semanais com usuários, ciclo curto de entrega, lista única de trabalho priorizada, revisão periódica do que aprendeu | Se já há clientes pagantes, adicione definição de pronto e política explícita de incidentes |
| Produto com uso real, time de 5 a 15, uma ou poucas equipes | Cadência fixa de planejamento curto e retrospectiva, limite de trabalho em progresso, métricas de fluxo, árvore de métricas, definição de pronto ([21](./21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso.md), [22](./22-metricas-de-fluxo-de-trabalho.md), [25](./25-definicao-de-pronto-e-politicas-explicitas.md)) | Se o trabalho é muito imprevisível (manutenção, suporte), prefira fluxo contínuo a iterações com compromisso |
| Várias equipes, dependências entre elas, risco regulatório ou de segurança | Acrescente coordenação explícita (objetivos compartilhados, revisão de decisões, rastreabilidade de requisitos de risco), mantendo autonomia nas práticas de cada time ([13](./13-metas-e-alinhamento-por-resultados.md)) | Não padronize práticas internas; padronize interfaces, métricas e políticas de risco |
| Alto custo de erro (financeiro, saúde, segurança de pessoas) | Mais evidência antes de lançar, validação formal de requisitos, lançamento gradual com guardas | Para áreas de baixo risco no mesmo produto, mantenha o processo leve |
| Processo pesado existente sem relação visível com resultados | Remova uma prática por vez, observe efeito em fluxo e qualidade, mantenha as que mostrarem função | Se não souber a função da prática, pergunte quem a pede e que risco ela mitiga antes de remover |

Princípio de dimensionamento: cada prática deve ter uma função declarada (que decisão apoia, que risco reduz, que informação produz) e um custo recorrente conhecido (horas por semana multiplicadas por participantes). Prática cujo custo supera o risco que mitiga é candidata a corte; prática sem função declarada é candidata a corte imediata. Ver [20](./20-fundamentos-de-agilidade-e-pensamento-lean.md), [23](./23-cadencias-e-ritos-do-time.md), [26](./26-retrospectivas-e-melhoria-continua.md).

### Práticas mínimas em produto novo com poucos usuários

| Necessidade | Prática mínima | Evitar neste estágio |
|---|---|---|
| Saber se o problema existe | 5 a 10 conversas com pessoas que sentem o problema, observando o que fazem hoje; se for difícil encontrá-las, o problema pode ser menor do que se supõe | Pesquisa quantitativa em amostra grande, grupos de foco |
| Saber se a solução serve | Protótipo (inclusive manual ou com dados reais) usado por poucas pessoas, em sessões observadas | Construir versão completa antes de qualquer uso |
| Medir progresso | 1 métrica de valor percebido (uso repetido ou conclusão da tarefa principal) e 1 de guarda; acompanhamento semanal | Painel com dezenas de métricas, métricas de vaidade |
| Decidir ordem de trabalho | Lista única ordenada por risco e evidência, revisada toda semana | Roteiro de funcionalidades com datas |
| Aprender | Registro de cada conversa e decisão com a evidência que a sustentou; retrospectiva curta a cada ciclo | Teste controlado sem tráfego, cerimônias longas |
| Controlar risco de entrega | Integração e implantação frequentes, testes automatizados do caminho principal, reversão simples | Processo formal de aprovação de várias etapas |

## Checklist

**Ao planejar**

- [ ] A decisão que a pesquisa ou o experimento vai informar está escrita, com o resultado que a mudaria.
- [ ] O método foi escolhido pela pergunta e pelo estágio, e a dimensão atitudinal ou comportamental, qualitativa ou quantitativa, está explícita.
- [ ] Existe hipótese com métrica principal, métricas de guarda e critério de decisão fixados antes de coletar dados.
- [ ] Para experimento controlado: tamanho de amostra, duração, unidade de randomização e instrumentação estão definidos e o tráfego comporta.
- [ ] O custo do método foi comparado ao custo do erro e à reversibilidade da decisão.
- [ ] Design e engenharia participam desde a definição do problema.
- [ ] O roteiro está expresso em problemas ou resultados, com grau de confiança por item.
- [ ] Cada prática de processo adotada tem função declarada, dono e custo recorrente estimado.
- [ ] Há dono e prazo para registrar o aprendizado, incluindo resultado negativo.

**Ao revisar**

- [ ] Após cada lançamento, o resultado foi comparado à hipótese e alguém foi responsável por ler o resultado.
- [ ] Houve alguma decisão que mudou por causa de pesquisa ou experimento no último trimestre.
- [ ] Os participantes de pesquisa representam o público-alvo e foram recrutados sem viés de conveniência.
- [ ] Perguntas feitas aos usuários não induzem a resposta nem pedem opinião sobre funcionalidade pronta.
- [ ] Experimentos terminaram no critério previsto, sem espiar e parar ao primeiro resultado favorável.
- [ ] Métricas apresentadas incluem ao menos uma que pode piorar e uma que mede resultado, não só atividade.
- [ ] Nenhum time é avaliado por número de funcionalidades, de experimentos ou de pontos.
- [ ] Cada cerimônia recorrente produziu decisão ou informação útil no último mês; se não, foi cortada ou alterada.
- [ ] Equipes escolheram suas práticas; padrões comuns existem apenas onde há dependência real entre equipes.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| **Fábrica de funcionalidades.** O sucesso é declarado ao lançar. Ninguém mede o efeito, ou a medição é feita só pela gestão de produto e compartilhada seletivamente. Roteiro é lista de funcionalidades com data. Time não fala com usuários. Prioridades vêm de executivos, vendas ou o maior cliente. | Passar a declarar hipótese e resultado esperado por item; medir após o lançamento e compartilhar com quem construiu; reescrever o roteiro como problemas; abrir conversas diretas do time com usuários. Mudar gradualmente, uma conversa de cada vez; a raiz costuma ser falta de confiança e de segurança psicológica, e dados sozinhos não resolvem. |
| **Teatro de descoberta.** Entrevistas e protótipos existem, mas a lista de funcionalidades já estava fechada antes; nenhum resultado de pesquisa levou a corte, mudança ou adiamento; pesquisa é encomendada depois da decisão "para validar"; somente perguntas que admitem "sim". | Exigir o registro da decisão que cada estudo pode mudar; incluir critério de reprovação da ideia no plano; apresentar achados que contrariam a decisão; medir quantas decisões mudaram. |
| **Pesquisa para confirmar decisão tomada.** Recrutamento de usuários simpáticos ou internos; roteiros que descrevem a solução em vez do problema; resumo seleciona só trechos favoráveis; amostra de uma pessoa tratada como prova. | Recrutar pelo perfil do problema, incluindo quem usa alternativas; roteiro neutro e revisado por quem não conhece a solução; registrar toda evidência; ter segunda pessoa na análise. |
| **Teatro de experimentação.** Quantidade de testes é a meta; testes sem hipótese; pouco poder estatístico; métrica escolhida após o resultado; parada ao primeiro valor significativo; resultado nulo ignorado; vários variantes sobre pouco tráfego; testes sobre mudanças triviais enquanto riscos grandes ficam sem teste. | Medir o time por impacto e aprendizado, não por volume; calcular amostra antes; fixar métrica e duração; registrar todos os resultados; abster-se de testar quando não há tráfego; reservar teste a decisões de consequência. Ver [17](./17-validade-e-armadilhas-de-experimentos.md) e [19](./19-programa-de-experimentacao-governanca-e-etica.md). |
| **Métricas de vaidade.** Números acumulados que só sobem; métrica sem decisão associada; métrica que o time não consegue mover; ausência de métrica de guarda; um único número cobrado sem contrapeso. | Substituir por métricas de valor percebido e retenção; ligar cada métrica a uma decisão; criar métricas pareadas que impeçam o ganho artificial de uma delas. Ver [10](./10-metricas-de-produto-e-arvore-de-metricas.md). |
| **Processo ritual.** Cerimônias sem decisão; o time não sabe responder para que servem; método imposto por consultoria ou pelo escritório de processos; vocabulário de método sem práticas técnicas (sem testes automatizados, integração contínua, refatoração); a palavra "ágil" usada como rótulo. | Auditar cada prática contra os valores e resultados, não contra o rótulo; deixar o time ajustar; investir nas práticas técnicas que tornam a mudança barata; cortar cerimônia sem função. Ver [20](./20-fundamentos-de-agilidade-e-pensamento-lean.md) e [23](./23-cadencias-e-ritos-do-time.md). |
| **Cascata disfarçada em iterações.** Iterações curtas dentro de uma estrutura de projeto: requisitos fechados antes, entrega só ao fim, validação com o cliente após a construção completa, projeto financiado e encerrado sem dono do resultado, produto com dono rotativo que repassa mensagens. | Financiar e organizar por produto de vida longa e por resultado; trazer a validação para antes da construção completa; manter descoberta contínua junto à entrega; dar ao time contato direto com os usuários. |
| **Ocupação total e trabalho em progresso alto.** Todos 100% alocados; muitas frentes abertas; incêndios constantes impedem foco em resultado. | Limitar trabalho em progresso; reservar capacidade; resolver causas dos incêndios antes de pedir foco em resultado. Ver [21](./21-gestao-de-fluxo-e-limite-de-trabalho-em-progresso.md). |
| **Roteiro ou metas que travam o time.** OKR ou roteiro prescritivo mantido mesmo quando a evidência manda mudar. | Roteiro por missão e resultado, ciclos curtos de feedback, revisão de decisão quando a evidência muda. Ver [13](./13-metas-e-alinhamento-por-resultados.md). |
| **Revisão de decisão adversarial.** Reuniões de revisão viram ranking de times ou defesa de ponto de vista. | Revisão sobre qualidade da decisão e do aprendizado, não sobre quem acertou; dedicar tempo e facilitação. |
| **Design polindo decisão pronta.** Design e engenharia entram só para executar. | Envolver design e engenharia na descoberta, desde a escolha do problema. |
| **Construir por vezes demais.** Prototipação barata gera vários protótipos sem teste adequado de nenhum. | Limitar protótipos ao que se consegue testar com usuários na semana; cada protótipo com risco e hipótese associados. |
| **Opinião como evidência.** "Os usuários pediram" sem observar o uso; pesquisa de satisfação como único método. | Combinar opinião com comportamento; observar tarefas reais; tratar pedido como sintoma do problema. |

## Exemplo agnóstico

Registro curto de decisão de evidência, usado antes de gastar esforço em pesquisa ou experimento (pseudocódigo):

```
decisao: "reduzir o formulário de cadastro de 8 para 4 campos"
pergunta: "a redução aumenta a conclusão sem piorar a qualidade das contas?"
reversivel_em: 1 dia
tamanho_do_erro_se_errado: perda de conversão por semana (estimativa)
trafego_semanal_no_fluxo: 3.000 visitas
efeito_minimo_relevante: +2 pontos percentuais sobre linha de base de 30%

# amostra aproximada por grupo, poder 80%, nível 5%:
#   n ≈ 16 * p*(1-p) / delta^2
#   n ≈ 16 * 0,30*0,70 / 0,02^2 = 8.400 por grupo → 16.800 no total
#   a 3.000 visitas/semana: ~5,6 semanas de coleta

# duração em semanas inteiras, pelo efeito que o teste precisa enxergar:
#   2pp → 6 semanas | 3pp → 3 | 4pp → 2 | 6pp → 1 (~930 por grupo)

escolha:
  efeito_do_teste = menor efeito cuja duração cabe no prazo aceitável
  se existe e o efeito esperado é >= efeito_do_teste:
       teste controlado com essa duração; declarar que efeitos menores
       que efeito_do_teste não serão vistos
       critério (escrito antes): regra de decisão do tópico 14
  senão (nenhuma duração cabe, ou o efeito esperado é menor):
       NAO fazer teste controlado
       fazer: 5 sessões de usabilidade com o formulário novo
              + lançamento gradual para 20% com métrica de guarda
              (qualidade das contas)
       critério (escrito antes):
         lançar se as sessões não mostram bloqueio e a guarda não cai mais que
         2 erros-padrão da variação semanal histórica; senão, reverter
         o ganho de conversão fica declarado como NAO medido
  registrar: hipótese, método, resultado, decisão tomada e data
```

Sem o teste, não decida por "a conclusão subiu": com 20% do tráfego (600 visitas por semana) contra a semana anterior, o erro-padrão da diferença é de cerca de 2 pontos, e subir ou cair é ruído na maioria das vezes. A comparação antes e depois só mostra efeitos grandes.

O cálculo mostra por que "testar tudo" não funciona com pouco tráfego: efeitos pequenos exigem semanas de coleta, enquanto efeitos grandes e a avaliação qualitativa respondem mais rápido.

## Referências

**Livros**

- Melissa Perri, *Escaping the Build Trap*, caps. sobre armadilha da construção, processo, experimentação e políticas organizacionais — https://lethain.com/notes-escaping-the-build-trap/ (resenha técnica detalhada; livro em si não aberto) — embasa: saída versus resultado, recompensa por resultado e aprendizado, métricas pareadas, estruturação por fluxo de valor, financiamento em estágios. (não aberto: citado por conhecimento consolidado: capítulos 1 a 4 e a parte sobre processo; a resenha confirma os pontos.)
- Ron Kohavi, Diane Tang e Ya Xu, *Trustworthy Online Controlled Experiments*, Parte I (caps. 1 a 4), cap. 7 (métrica de avaliação global), Parte III (caps. 10 e 11, técnicas complementares e estudos observacionais causais) e cap. 17 (estatística) — https://www.cambridge.org/core/books/trustworthy-online-controlled-experiments/D97B26382EB0EB2DC2019A7A7B518F59 (página oficial da editora, sumário e resumo; texto não aberto) — embasa: estrutura do livro, pré-requisitos de experimento confiável, existência de técnicas complementares. (não aberto: citado por conhecimento consolidado: cap. 17, a regra de amostra n ≈ 16σ²/δ², e a observação de que a maioria das ideias não melhora a métrica; a regra de amostra deve ser conferida em [15](./15-analise-estatistica-de-experimentos.md).)
- Erika Hall, *Just Enough Research* (2ª ed.) — https://abookapart.com/products/just-enough-research (página oficial da editora; texto não aberto) — embasa: pesquisa para reduzir incertezas antes de construir, testes rápidos e acessíveis para times de qualquer porte.

**Artigos/papers**

- Christian Rohrer e Nielsen Norman Group, "When to Use Which User-Experience Research Methods" — https://www.nngroup.com/articles/which-ux-research-methods/ — embasa: três dimensões de método e métodos por estágio (estratégia, desenho, lançamento e avaliação).
- Nielsen Norman Group, "UX Research Cheat Sheet" — https://www.nngroup.com/articles/ux-research-cheat-sheet/ — embasa: descobrir, explorar, testar, escutar; pesquisa mais cedo tem mais impacto; teste de usabilidade qualitativo como atividade única de maior retorno.
- Marty Cagan, "Product Fail" — https://www.svpg.com/product-fail/ — embasa: modelo de projeto como causa de falhas, ideias vindas do topo, roteiro de funcionalidades, design e engenharia tardios, agilidade só na entrega, risco adiado, custo de oportunidade.
- Martin Fowler, "The State of Agile Software in 2018" — https://martinfowler.com/articles/agile-aus-2018.html — embasa: complexo industrial ágil, falso ágil, excelência técnica, times de produto de vida longa e contato direto com usuários.

**Blogs**

- John Cutler, "12 Signs You're Working in a Feature Factory" (cópia em linux.com, aberta apenas no primeiro sinal) — https://www.linux.com/news/12-signs-youre-working-feature-factory/ — embasa: sinal "ausência de medição do impacto".
- John Cutler, "12 Signs You're Working in a Feature Factory, 3 Years Later" — https://amplitude.com/blog/12-signs-youre-working-in-a-feature-factory-3-years-later.md — embasa: trabalho em progresso alto, planejamento privado, decisões prescritivas, metas que travam o time, revisão de decisão, mudança incremental.
- Mind the Product, "Break Free from the Feature Factory" (entrevista com John Cutler) — https://mindtheproduct.com/break-free-feature-factory-john-cutler — embasa: confiança e segurança psicológica como raiz, mudança de baixo para cima, financiamento alternativo.
- SVPG, "Experimentation, AI and the Product Model" — https://www.svpg.com/experimentation-ai-and-the-product-model/ — embasa: experimentação por tipo de trabalho, combinação qualitativa e quantitativa, equipe de experimentação restrita à otimização como anti-padrão, avaliações para IA.
- SVPG, "Build to Learn vs Build to Earn" — https://www.svpg.com/build-to-learn-vs-build-to-earn/ — embasa: descoberta e entrega contínuas, protótipos que testam quatro riscos, endurecimento só após evidência.

**Sites/guias de referência**

- Silicon Valley Product Group, índice de artigos — https://www.svpg.com/articles/ — embasa: localização dos artigos sobre descoberta, experimentação, roteiros e resultados.
- Nielsen Norman Group — https://www.nngroup.com/articles/which-ux-research-methods/ (ver acima) — embasa: guia de escolha de método.
