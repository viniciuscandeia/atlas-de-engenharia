---
assunto: sociotecnico
topico: lei-de-conway
resumo: "A estrutura de um sistema tende a copiar a estrutura de comunicação de quem o projeta; este tópico fixa o enunciado, a evidência, os mecanismos, os limites e o diagnóstico do espelhamento."
quando_ler: "ao definir módulos e fronteiras de um sistema que será construído por mais de um time, ao diagnosticar acoplamento que não tem causa técnica, ou ao decidir se um desenho de arquitetura é viável com a organização existente"
relacionados: [sociotecnico/01-fundamentos-de-sistemas-sociotecnicos, sociotecnico/03-alinhamento-entre-times-e-arquitetura, sociotecnico/04-carga-cognitiva-de-times, sociotecnico/05-topologias-de-times, sociotecnico/06-ownership-de-codigo-e-servicos, sociotecnico/07-coordenacao-e-dependencias-entre-times, sociotecnico/22-antipadroes-e-criterios-de-escolha-sociotecnicos]
---
# Lei de Conway e a hipótese do espelhamento

## Conceitos

**Enunciado original.** Organizações que projetam sistemas ficam restritas a produzir projetos que são cópias das estruturas de comunicação dessas organizações. "Sistema" é usado em sentido amplo: vale para software, políticas, planos e qualquer artefato projetado. O nome "lei de Conway" foi dado por terceiros; o autor original formulou a ideia como observação, não como lei natural.

**Argumento original, em quatro passos.**

1. Um sistema é um grafo: nós (subsistemas) ligados por arestas (interfaces).
2. Cada subsistema é projetado por um grupo. Se dois subsistemas precisam se integrar, os grupos precisam negociar a especificação da interface. Se não há integração, não há o que negociar e não há canal.
3. Logo, existe um mapeamento que preserva estrutura (homomorfismo) entre o grafo do sistema e o grafo de comunicação da organização.
4. Organizar o time já é tomar decisões de projeto: alternativas que exigiriam canais inexistentes deixam de ser exploradas. Não existe grupo de projeto neutro.

**Hipótese do espelhamento (forma acadêmica).** Os vínculos organizacionais (comunicação, colocalização, relação de emprego) correspondem às dependências técnicas do trabalho. A hipótese prevê correspondência, não direção causal: a organização pode moldar o desenho, o desenho pode moldar a organização, ou ambos se influenciam. Mirroring é uma estratégia de resolução de problemas que conserva recursos cognitivos escassos: dividir o problema e dividir as pessoas na mesma linha reduz o que cada pessoa precisa saber.

**O que a lei afirma.**

- Existe uma tendência forte de correspondência entre fronteiras de comunicação e fronteiras de módulo.
- A tendência cresce com o tamanho da organização, porque a flexibilidade de comunicação cai e a "imagem" da organização fica mais marcada no desenho.
- A estrutura inicial da equipe condiciona o espaço de soluções explorado, e reorganizar depois é caro, então a primeira estrutura tende a permanecer.

**O que a lei não afirma.**

- Não afirma correspondência com o organograma formal; o que conta é o grafo de comunicação real (quem negocia interface com quem).
- Não afirma causalidade unidirecional nem que seja inevitável em qualquer contexto: a revisão da literatura mostra exceções (ver Decisões).
- Não prescreve nada. A conclusão original é normativa apenas num ponto: estruturar a equipe pela necessidade de comunicação e manter a organização flexível. Desenhar times para obter uma arquitetura-alvo (manobra inversa) é um uso posterior, tratado em [alinhamento entre times e arquitetura](./03-alinhamento-entre-times-e-arquitetura.md).
- Não é um teorema sobre qualidade de software: espelhar a organização não torna o desenho bom nem ruim por si; depende de a organização estar bem estruturada para o problema.

**Mecanismos que produzem o espelhamento.**

| Mecanismo | Como produz a cópia |
|---|---|
| Custo de comunicação | Acoplar com quem se conversa é barato; acoplar com quem está em outro time exige negociação, então o acoplamento vai para onde há canal. |
| Limite de coordenação | O número de canais entre pessoas cresce com aproximadamente metade do quadrado do número de pessoas; acima de um tamanho, a coordenação direta deixa de caber e as pessoas são particionadas em grupos com interfaces formais. |
| Suposições implícitas | Quem conversa compartilha suposições de domínio; elas vazam para o código como acoplamento não declarado. |
| Fronteira de responsabilidade | Cada grupo otimiza o que possui e empurra complexidade pela interface para o vizinho. |
| Custo de abandono | Descartar um projeto e a estrutura que o gerou é doloroso; a primeira estrutura de equipe vira o viés inicial permanente. |
| Distância e fuso | Colocalização e sobreposição de horário facilitam canais; times separados produzem interfaces mais bem definidas e mais estreitas entre si. |

**Evidência empírica (resumo).**

- **Duas organizações, mesmo tipo de produto.** Em pares de produtos de mesma função, o produto feito por organização fracamente acoplada (comunidade aberta e distribuída) foi significativamente mais modular que o feito por organização fortemente acoplada (firma comercial), em todos os cinco pares. Medida: custo de propagação, a fração de componentes potencialmente afetados por uma mudança em um componente, obtida de uma matriz de estrutura de dependências. Valores citados num par: cerca de 47% no produto da firma contra cerca de 8% no equivalente aberto; em outro, acima de 41% contra valor muito menor. A magnitude da diferença chegou a várias vezes (a versão aberta consultada fala em até 8 vezes). Limite: amostra de cinco pares, o próprio estudo avisa que o teste é de direção, não de magnitude universal.
- **Qualidade.** Em um sistema operacional comercial de grande porte (dezenas de milhões de linhas, milhares de engenheiros), oito métricas de estrutura organizacional previram propensão a falhas melhor que métricas de código. Precisão e revocação na identificação de binários propensos a falha: estrutura organizacional 86,2% e 84,0%; churn de código 78,6% e 79,9%; complexidade 79,3% e 66,0%; dependências 74,4% e 69,9%; cobertura 83,8% e 54,4%; bugs pré-lançamento 73,8% e 62,9%. As métricas cobrem: número de engenheiros que editaram o componente, número de ex-engenheiros, frequência de edição, profundidade do dono mestre na hierarquia, percentual da organização que contribui, nível de propriedade do código pela organização, propriedade organizacional geral e fator de interseção organizacional (quão difusas são as organizações que editam o mesmo componente). Limite: estudo de caso único, correlacional.
- **Congruência sociotécnica.** Congruência é o grau em que a coordenação realizada (quem se comunica) corresponde à coordenação exigida pelas dependências técnicas entre as tarefas. Estudos seminais associaram maior congruência a resolução mais rápida de modificações e menos falhas. Um estudo longitudinal grande posterior (25 projetos abertos) não achou relação estatística entre congruência (medida por motivos de grafo) e bugs ou churn, e concluiu que o efeito mensurável, se existe, está em outro nível de granularidade ou outro desfecho.
- **Revisão ampla.** De 142 estudos: nos estudos descritivos de indústrias e firmas, 70% apoiam fortemente o espelhamento, 22% parcialmente e 8% não apoiam; nos estudos de projetos colaborativos abertos, 56% dos descritivos não apoiam.

> Nota (posição minoritária): a evidência de qualidade e produtividade não é unânime. Estudos de congruência sociotécnica em código aberto não replicaram o efeito; a revisão ampla atribui isso a mecanismos digitais de coordenação (histórico público, revisão assíncrona, propriedade fraca) que permitem desviar do espelhamento clássico. A posição dominante na literatura é: o espelhamento é prevalente, não universal, e mais forte em firmas com hierarquia e fronteiras estáveis.

**Como a lei se relaciona com os tópicos vizinhos.** Fronteiras de contexto como técnica de modelagem estão em [arquitetura e estilos](../arquitetura-e-estilos/) e [decisões e documentação](../decisoes-e-documentacao/); granularidade de serviços está em [arquitetura e estilos](../arquitetura-e-estilos/). Aqui só interessa o efeito da estrutura de comunicação sobre elas. Quem lê para projetar times de propósito vai a [alinhamento entre times e arquitetura](./03-alinhamento-entre-times-e-arquitetura.md); quem lê sobre o limite humano de carga vai a [carga cognitiva de times](./04-carga-cognitiva-de-times.md).

## Regras

1. **DEVE** tratar a estrutura de comunicação real (quem negocia interface com quem) como entrada de projeto de arquitetura, no mesmo nível de requisitos não funcionais. Porque: a organização restringe o espaço de soluções antes de qualquer decisão técnica ser tomada.
2. **DEVE** declarar, ao propor uma arquitetura, qual estrutura de times ela pressupõe e se essa estrutura existe hoje. Porque: arquitetura sem organização correspondente tende a ser deformada de volta para o espelho.
3. **DEVE** distinguir organograma formal de grafo de comunicação real ao diagnosticar. Porque: a lei fala de canais, não de caixas hierárquicas; times no mesmo diretório de pessoas podem não conversar e times de diretórios distintos podem conversar demais.
4. **DEVE** dar a cada interface entre módulos um par de donos identificados e um canal de negociação. Porque: interface sem canal vira acoplamento implícito ou interface que ninguém evolui.
5. **DEVERIA** alinhar fronteiras de módulo com fronteiras de time quando o objetivo é autonomia de entrega. Porque: quando uma mudança de funcionalidade cruza várias fronteiras de time, cada cruzamento custa negociação e espera.
6. **DEVERIA** manter a organização flexível em fases em que o conceito do sistema ainda muda. Porque: o primeiro desenho raramente é o melhor e a estrutura inicial vira viés permanente.
7. **DEVERIA** medir sinais de espelhamento (coedição entre times, mudanças que cruzam fronteiras, concentração de autores por componente) em vez de inferi-lo por impressão. Porque: o diagnóstico por intuição confunde correlação com causa.
8. **DEVERIA** reservar desvios deliberados do espelhamento (fronteira de conhecimento mais ampla que a de operação, contratos relacionais entre grupos) a casos com justificativa escrita. Porque: desvio exige coordenação extra que alguém precisa pagar.
9. **EVITAR** reorganizar times sem olhar o código, ou refatorar módulos sem olhar os times. Porque: mudar só um lado cria descompasso e atrito; as duas decomposições evoluem juntas, em passos pequenos e com feedback.
10. **EVITAR** dividir o trabalho por camada técnica (apresentação, domínio, dados) quando a entrega típica atravessa todas as camadas. Porque: a lei reproduz a divisão e cada funcionalidade passa a exigir transferências entre times.
11. **EVITAR** dividir por etapa do ciclo de vida (análise, projeto, codificação, teste) quando o objetivo é fluxo. Porque: o resultado é uma cadeia de entregas intermediárias sem dono da funcionalidade.
12. **EVITAR** usar a lei como desculpa ou como lei natural. Porque: ela descreve uma tendência com exceções documentadas; invocá-la sem medir não explica nada.
13. **EVITAR** concluir causalidade a partir de uma única observação de correspondência. Porque: a correspondência pode vir do desenho (a organização se adaptou à arquitetura) ou dos dois lados.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Organização grande e estável, produto com fronteiras estáveis | Espelhar de propósito: um dono por módulo, interfaces formais entre times | Se a organização é pequena (uma ou duas dezenas de pessoas), aceitar comunicação informal e um único módulo bem organizado |
| Arquitetura-alvo difere do espelho atual | Planejar mudança conjunta de código e times em passos pequenos; ver [alinhamento entre times e arquitetura](./03-alinhamento-entre-times-e-arquitetura.md) | Se o legado é rígido, não reorganizar só os times: o descompasso aumenta o atrito |
| Domínio tecnologicamente dinâmico, com inovações de arquitetura vindas de fora | Espelhamento parcial: conhecimento mais amplo que as fronteiras operacionais | Espelhamento estrito corre o risco de armadilha de ficar preso à arquitetura atual |
| Precisa de acoplamento técnico alto através de fronteira organizacional | Contrato relacional entre grupos (confiança, canal permanente, objetivos compartilhados) | Sem contrato relacional, mover o acoplamento para dentro de um único grupo |
| Fronteira organizacional impossível de mudar | Aceitar: desenhar a arquitetura de modo que não conflite com os canais existentes | Ignorar a lei só funciona se a equipe for pequena demais para o efeito aparecer |
| Time distribuído em fusos distantes | Colocar a fronteira de módulo na fronteira de fuso e especificar interfaces estreitas | Se o módulo exige negociação contínua, reduzir a distância (ver [coordenação e dependências entre times](./07-coordenacao-e-dependencias-entre-times.md)) |
| Sistema de colaboração aberta, com histórico público e revisão assíncrona | Não presumir espelhamento; medir | Em firma tradicional, presumir e medir também |
| Quer prever falhas ou riscos de qualidade | Incluir métricas de estrutura organizacional (donos, dispersão de autores) junto a métricas de código | Se só há métricas de código, registrar a lacuna |

## Checklist

**Ao planejar**

- [ ] Mapeei o grafo de comunicação real entre os grupos que vão construir o sistema (não só o organograma).
- [ ] Escrevi qual estrutura de times a arquitetura proposta pressupõe e se ela existe.
- [ ] Cada interface entre módulos tem dois donos nomeados e um canal de negociação definido.
- [ ] Verifiquei se alguma funcionalidade típica atravessa mais de uma fronteira de time e quanto isso custa.
- [ ] Decidi se o espelhamento será aceito, usado de propósito ou quebrado, e registrei o motivo (ver [decisões e documentação](../decisoes-e-documentacao/)).
- [ ] Considerei fusos e colocalização na posição das fronteiras.
- [ ] Planejei mudar código e times em conjunto quando a arquitetura-alvo difere da atual.

**Ao revisar**

- [ ] Os módulos do sistema correspondem a grupos com dono? Há módulos sem dono ou com muitos autores de times distintos?
- [ ] Há acoplamentos sem justificativa técnica entre componentes de times que conversam muito?
- [ ] Há ausência de acoplamento onde o domínio pede integração, por falta de canal entre os times?
- [ ] Mudanças de uma funcionalidade tocam quantos times em média?
- [ ] Os desvios do espelhamento têm contrato relacional ou fronteira modular que os sustente?
- [ ] A estrutura continua adequada à fase do produto, ou a primeira estrutura foi congelada?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Módulo único de grande porte com a linha de divisão idêntica à do time de duas dezenas de pessoas | Aceitar enquanto for pequeno; dividir módulo e time juntos quando a coordenação direta deixar de caber |
| Arquitetura em camadas técnicas com times por camada e filas de tarefas entre camadas | Reagrupar por fluxo de entrega ou capacidade de negócio (ver [alinhamento entre times e arquitetura](./03-alinhamento-entre-times-e-arquitetura.md)) |
| Interface entre módulos de times diferentes que ninguém evolui há meses e acumula adaptadores | Dar donos e canal à interface; se o canal é caro, rever se a fronteira está no lugar certo |
| Um mesmo conceito de domínio modelado de modo divergente em módulos de times distintos | Criar vocabulário compartilhado e dono do conceito; tema de modelagem fora deste tópico |
| Componente editado por muitos times com alta dispersão de autores e falhas recorrentes | Concentrar propriedade (ver [ownership de código e serviços](./06-ownership-de-codigo-e-servicos.md)) |
| Reorganização de times sem mudança de código, seguida de aumento de atrito | Reorganizar código e times juntos, em passos com feedback |
| Número de serviços igual ao número de times, mesmo com serviços triviais | Verificar se a divisão é técnica ou apenas cópia do organograma |
| Serviços compartilhados por vários times sem dono, com equipe de "plataforma" que virou fila | Rever o tipo de time e o modo de interação (ver [topologias de times](./05-topologias-de-times.md)) |
| Citar "lei de Conway" para justificar desenho ruim sem medir | Medir coedição, fronteiras cruzadas e autores por componente |
| Interface com fusos distantes exigindo conversa síncrona constante | Reduzir a interface ou mover a fronteira |

## Exemplo agnóstico

Diagnóstico do espelhamento em um sistema existente, em pseudocódigo. Entrada: histórico de alterações (autor, arquivos, data), mapa autor → time, grafo de dependências de código, registro de canais de comunicação entre times.

```
# 1. grafo de comunicação (organização)
G_org = grafo(nós = times)
para cada par de times (A, B):
    peso(A,B) = coedições(A,B) + threads_compartilhadas(A,B) + reuniões_conjuntas(A,B)
    se peso(A,B) > limiar_com: adicionar_aresta(A,B)

# 2. grafo de dependência técnica agregado por time dono do módulo
G_tec = grafo(nós = times)
para cada dependência (módulo_x -> módulo_y) no código:
    A = time_dono(módulo_x); B = time_dono(módulo_y)
    se A != B: adicionar_aresta(A,B, peso += 1)

# 3. correspondência
aresta_só_tec   = G_tec \ G_org   # dependência sem canal  -> risco: acoplamento implícito, interface órfã
aresta_só_org   = G_org \ G_tec   # canal sem dependência  -> sinal: fronteira mal posta ou conhecimento vazando
congruência     = |G_tec ∩ G_org| / |G_tec|

# 4. sinais por módulo
para cada módulo m:
    dispersão(m)      = nº de times distintos que editaram m nos últimos 12 meses
    fronteiras(f)     = nº de times tocados por mudança da funcionalidade f
    acoplamento_sem_causa(m) = dependências de m cuja origem coincide com thread/reunião
                               mas não com requisito de domínio

# 5. decisão
se congruência baixa e aresta_só_tec alta -> criar canal e dono de interface, ou mover fronteira
se dispersão(m) alta e falhas(m) altas   -> concentrar propriedade de m
se fronteiras(f) média > 2              -> rever a divisão por funcionalidade
registrar decisão e motivo
```

Esquema de registro de interface com donos e canal:

```
interface: <módulo_x> <-> <módulo_y>
dono_a:   <time A>, contato <papel>
dono_b:   <time B>, contato <papel>
canal:    <como negociar mudança, prazo de resposta, onde decidir>
fusos:    <sobreposição de horário>
justificativa_do_desvio: <se a fronteira não coincide com o espelho>
```

## Referências

**Livros**

- Frederick P. Brooks Jr., *The Mythical Man-Month*, cap. 7 ("Why Did the Tower of Babel Fail?") — https://herbertograca.com/2018/09/19/7-why-did-the-tower-of-babel-fail/ (resenha técnica por capítulo aberta; o texto do livro não foi aberto: citado por conhecimento consolidado, e a regra de que Brooks nomeou a lei e de que a qualidade é afetada pela estrutura organizacional foi confirmada nas fontes abertas de Fowler e de Nagappan et al.) — embasa: comunicação e estrutura organizacional como causa de qualidade, papel do arquiteto e definição de interfaces
- Matthew Skelton e Manuel Pais, *Team Topologies* — https://teamtopologies.com/book — embasa: a relação entre desenho de times e arquitetura de software (a página oficial não menciona a lei de Conway por nome; o conteúdo do livro não foi aberto, citado por conhecimento consolidado)

**Artigos/papers**

- Melvin E. Conway, "How Do Committees Invent?", 1968 — https://www.melconway.com/Home/Committees_Paper.html — embasa: enunciado original, argumento do homomorfismo, viés inevitável, escala e flexibilidade organizacional
- Alan MacCormack, John Rusnak e Carliss Baldwin, "Exploring the Duality between Product and Organizational Architectures: A Test of the 'Mirroring' Hypothesis", *Research Policy* 41(8), 2012 — https://dash.harvard.edu/bitstream/handle/1/34403525/maccormack,baldwin,rusnak_exploring-the-duality.pdf — embasa: estudo de pares, custo de propagação, produtos de organização fracamente acoplada mais modulares
- Lyra J. Colfer e Carliss Y. Baldwin, "The Mirroring Hypothesis: Theory, Evidence, and Exceptions", *Industrial and Corporate Change* 25(5), 2016 — https://dash.harvard.edu/bitstream/1/33785675/1/colfer,baldwin_mirroring-hypothesis.pdf — embasa: definição formal, revisão de 142 estudos, espelhamento parcial, armadilha do espelhamento, quebra deliberada, exceções em projetos abertos
- Nachiappan Nagappan, Brendan Murphy e Victor Basili, "The Influence of Organizational Structure on Software Quality: An Empirical Case Study", ICSE 2008 — https://www.cs.umd.edu/users/basili/publications/proceedings/P125.pdf — embasa: oito métricas organizacionais e comparação de precisão e revocação com métricas de código
- Wolfgang Mauerer et al., "In Search of Socio-Technical Congruence: A Large-Scale Longitudinal Study", 2021 — https://arxiv.org/pdf/2105.08198 — embasa: ausência de relação entre congruência e bugs ou churn em 25 projetos abertos, definição de congruência sociotécnica

**Blogs**

- Martin Fowler, "Conway's Law" (bliki) — https://martinfowler.com/bliki/ConwaysLaw.html — embasa: enunciado, origem do nome, mecanismo (acoplamento facilitado por comunicação), três respostas (ignorar, aceitar, manobra inversa), limites da manobra inversa, exemplos de divisão por camada e por etapa

**Sites/guias de referência**

- Melvin Conway, página pessoal (artigo de 1968) — https://www.melconway.com/Home/Committees_Paper.html — embasa: texto do artigo original
- Microsoft Research, página do estudo de Nagappan, Murphy e Basili — https://www.microsoft.com/en-us/research/?p=153188 — embasa: resumo do resultado sobre estrutura organizacional e falhas
- Team Topologies, conceitos-chave — https://teamtopologies.com/key-concepts — embasa: quatro tipos de time e três modos de interação (apenas ponteiro; o assunto é tratado em [topologias de times](./05-topologias-de-times.md))
