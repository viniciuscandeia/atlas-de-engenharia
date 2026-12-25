---
assunto: sociotecnico
topico: evolucao-da-estrutura-de-times
resumo: "Como dividir, fundir, encerrar e reorganizar times acompanhando o sistema: sinais, tamanho, efeito de novas pessoas, times duradouros, rotação, custo de reorgs e deriva entre times e arquitetura."
quando_ler: "ao decidir dividir, fundir ou criar um time, ao dimensionar equipe para uma carga, ao planejar uma reorganização ou ao suspeitar que a estrutura de times não reflete mais a arquitetura"
relacionados: [sociotecnico/01-fundamentos-de-sistemas-sociotecnicos, sociotecnico/02-lei-de-conway, sociotecnico/03-alinhamento-entre-times-e-arquitetura, sociotecnico/04-carga-cognitiva-de-times, sociotecnico/05-topologias-de-times, sociotecnico/06-ownership-de-codigo-e-servicos, sociotecnico/07-coordenacao-e-dependencias-entre-times, sociotecnico/17-distribuicao-de-conhecimento-em-times, sociotecnico/16-onboarding-de-desenvolvedores]
---
# Evolução da estrutura de times: crescimento, divisão e reorganização

## Conceitos

**Estrutura de times não é estado, é trajetória.** O sistema cresce, ganha e perde domínios, muda de criticidade; a organização que o constrói precisa mudar na mesma cadência. Estrutura congelada com sistema em mudança produz deriva (ver [Lei de Conway](./02-lei-de-conway.md) e [alinhamento entre times e arquitetura](./03-alinhamento-entre-times-e-arquitetura.md)). Reteaming (reformação de times) é rotina inevitável, não exceção: deve ser feita com método, não por improviso.

**Padrões básicos de mudança de time** (vocabulário de reteaming):

| Padrão | O que é | Uso típico | Risco principal |
|---|---|---|---|
| Um por vez | Entra ou sai uma pessoa | Crescimento, redução, movimentação | Cada mudança altera o time como sistema; crescimento gradual passa despercebido até o time quase dobrar |
| Crescer e dividir | Time grande e lento se divide em dois ou mais menores | Time travado: trabalho divergente, decisões lentas, reuniões longas | Divisão imposta de fora; perda de ownership e conhecimento |
| Fusão | Dois ou mais times viram um | Menos especialização e mais flexibilidade; pós-aquisição; sobrepor responsabilidades | Papéis duplicados, incerteza, saída de pessoas |
| Isolamento | Time pequeno afastado dos processos padrão, com liberdade | Inovação grande, resposta a incidente grave | Conhecimento concentrado em poucos; reintegração difícil |
| Troca | Pessoas migram entre times | Combater estagnação, espalhar conhecimento crítico, reter motivados | Silos de conhecimento se a rotação for ad hoc |

**Lei de Brooks.** Adicionar pessoas a um projeto atrasado tende a atrasá-lo mais. Três mecanismos: (1) rampa de aprendizado: novatos precisam de tempo e consomem tempo de quem já sabe; (2) custo de comunicação: o número de canais entre n pessoas cresce na ordem de n(n−1)/2, e a coordenação passa a consumir capacidade; (3) divisibilidade limitada: tarefas com dependência sequencial não aceleram com mais gente. É uma regra de tendência, não lei exata: vale para projeto já atrasado, depende de quem entra (experiente, papéis de baixo custo de rampa), da modularidade do código e de a data original ser realista.

**Time duradouro versus time de projeto.** Time de projeto: formado para um escopo, desfeito ao entregar; financiado por business case; repassa o sistema a outro grupo de operação. Time duradouro (de produto): permanece enquanto o produto existe, financiado de forma contínua, constrói e opera. Conhecimento acumula em times estáveis e se perde em ciclos de montar e desmontar.

**Deriva organizacional.** Distância crescente entre o desenho de times e a arquitetura real: serviços sem dono claro, times com fronteiras que cortam módulos, dependências entre times que não correspondem às dependências do código. Nasce de crescimento, fusão de domínios e reorganizações feitas sem olhar a arquitetura, e ocorre também quando a arquitetura muda e os times não.

**Dimensionamento.** Capacidade de um time é limitada por tamanho (estado estável de 6 a 8 pessoas; limites na [tabela de tamanho](./04-carga-cognitiva-de-times.md)), por carga cognitiva ([carga cognitiva de times](./04-carga-cognitiva-de-times.md)) e por obrigações operacionais (plantão sustentável). A pergunta de dimensionamento não é "quantas pessoas a carga exige", mas "quantos times, com que fronteiras, cabem na carga sem estourar nenhum limite".

Fora do escopo: evolução da arquitetura e fitness functions em [arquitetura-e-estilos](../arquitetura-e-estilos/); roadmap incremental em [planejamento-e-requisitos](../planejamento-e-requisitos/); carreira e avaliação de desempenho não são tratadas na base.

## Regras

1. **DEVE** tratar divisão e fusão de times como mudança de arquitetura organizacional, decidida junto com a fronteira de domínio e de ownership. Porque: dividir o time sem dividir a responsabilidade cria dois times com um só sistema e acoplamento entre eles.
2. **DEVE** manter times estáveis em faixa de 6 a 8 pessoas como estado normal. Porque: abaixo de 4 o time vira frágil (férias, saída e plantão quebram a capacidade); a partir de 10, decisões e reuniões tendem a desacelerar. Quando investigar e quando dividir: [tabela de tamanho](./04-carga-cognitiva-de-times.md).
3. **DEVE** criar um time novo dividindo um time existente que cresceu (8 a 10 pessoas em dois times de 4 a 5), nunca criando time vazio para depois contratar. Porque: time vazio não tem contexto, cultura nem ownership; time que nasce de divisão herda conhecimento.
4. **EVITAR** times de 1 a 2 pessoas. Porque: não sustentam plantão, revisão, férias nem continuidade; são indivíduos com nome de time.
5. **DEVE** deixar o time participar da decisão de divisão e do desenho da nova estrutura (retrospectiva de estrutura, proposta do próprio time, feedback antes de fechar). Porque: quem faz o trabalho conhece os planos de fratura reais; divisão imposta destrói engajamento e frequentemente erra a fronteira.
6. **DEVE** definir, antes de dividir, a fronteira de ownership: quais serviços, módulos, dados e pautas de plantão vão para cada novo time, com nomes. Porque: ownership ambíguo após divisão gera ninguém responsável por pedaços do sistema ([ownership](./06-ownership-de-codigo-e-servicos.md)).
7. **DEVE** garantir pelo menos duas pessoas com conhecimento profundo de cada componente migrado, com uma indo para o novo time e uma ficando, durante a transição. Porque: evita que o conhecimento caia inteiro de um lado ([distribuição de conhecimento](./17-distribuicao-de-conhecimento-em-times.md)).
8. **EVITAR** adicionar pessoas a um time para recuperar prazo de entrega já atrasado. Porque: rampa e comunicação aumentam o atraso no curto prazo; prefira reduzir escopo, remover interrupções, ou paralelizar por fronteira já modular.
9. **DEVERIA** adicionar pessoas de forma planejada e antecipada, uma por vez, com onboarding estruturado e tutor, antes do aperto de prazo. Porque: a rampa é custo fixo; pago cedo, não colide com o prazo ([onboarding](./16-onboarding-de-desenvolvedores.md)).
10. **DEVE** medir quanto o crescimento custa: tempo até primeira entrega de quem chega, tempo de revisão e de decisão do time, esforço de coordenação. Porque: crescimento gradual de um por vez passa despercebido até o time estar no dobro do tamanho.
11. **DEVERIA** preferir times duradouros, financiados de forma contínua e donos de construir e operar, a times de projeto. Porque: conhecimento, qualidade arquitetural e velocidade crescem na fase de desempenho estável; handoff de projeto para operação incentiva atalhos (por exemplo, integração direta pela base de dados do outro).
12. **DEVERIA** quando o trabalho for realmente temporário (migração grande, iniciativa de prazo certo), usar equipe temporária formada de membros de times existentes, com dono definido para o resultado e para o encerramento (incluindo transferência). Porque: preserva a estabilidade dos times permanentes e tem fim explícito.
13. **DEVE** encerrar ou fundir um time quando sua responsabilidade desaparecer, encolher abaixo do que justifica a equipe ou se sobrepuser a outro time, e então realocar pessoas e ownership explicitamente. Porque: time sem carga própria gera trabalho artificial, fronteiras redundantes e pessoas ociosas.
14. **DEVERIA** rodiziar pessoas entre times de forma planejada (por exemplo a cada 18 a 24 meses, voluntária ou com política clara), mantendo a regra de que ninguém sai sem transferir conhecimento. Porque: combate insularidade e silos; sem rotação planejada, a rotação acontece por saída de pessoas.
15. **EVITAR** reorganizações grandes e frequentes. Porque: cada reorg reinicia a fase de formação do time, rompe relações informais de coordenação e destrói contexto; a organização rende pouco durante e depois da mudança.
16. **DEVE** conduzir reorganização com passos: motivo explícito ligado a sistema ou entrega; desenho com envolvimento de quem faz o trabalho; mapa de ownership antes/depois; plano de transferência de conhecimento e de plantão; comunicação única e clara; retrospectiva depois. Porque: perda de contexto vem de ownership não transferido e de pessoas sem clareza sobre o novo papel.
17. **DEVERIA** fazer mudanças em passos pequenos e reversíveis (mover um serviço, uma pessoa, uma responsabilidade por vez) quando o sistema legado é rígido. Porque: reorganizar times não corrige uma arquitetura rígida de imediato e pode criar descompasso entre pessoas e código.
18. **DEVE** revisar periodicamente o alinhamento entre times e arquitetura (por exemplo a cada trimestre ou a cada mudança relevante de domínio) comparando mapa de ownership, dependências entre times e dependências reais do código. Porque: deriva é gradual e invisível sem comparação explícita.
19. **DEVE** acompanhar o moral de quem permanece e de quem é movido, com canal de feedback e suporte individual durante a transição. Porque: quem fica também perde colegas e contexto; ignorá-los gera saídas.
20. **EVITAR** isolar um time de forma permanente. Porque: conhecimento concentrado vira risco; isolamento deve ter prazo e plano de reintegração.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Time com 10 pessoas ou mais e decisões/reuniões lentas, trabalho dividido em frentes que não se tocam | Dividir na fronteira dessas frentes, com pelo menos 4 a 5 pessoas em cada time | Manter; tentar reduzir reuniões e ajustar papéis |
| Time com 10 pessoas ou mais, mas com fronteira indivisível (um só componente fortemente acoplado) | Manter temporariamente, planejar separação de componente antes da separação de pessoas | Dividir normalmente |
| Time com menos de 4 pessoas | Fundir com time vizinho de domínio próximo ou crescer para 6 a 8 | Manter se o time é transitório e tem prazo curto |
| Dois times com responsabilidades sobrepostas ou dependência de ida e volta em quase toda mudança | Fundir, ou mover a responsabilidade contestada para um deles | Manter separados e formalizar contrato e modo de interação |
| Time sem carga própria e sem previsão de nova | Encerrar; realocar pessoas e ownership | Manter se a carga é sazonal e há outro uso planejado |
| Entrega atrasada e time já saturado | Cortar escopo, remover interrupções, separar trabalho já modular | Adicionar gente só se a tarefa for realmente divisível e a rampa for curta (papel de baixa rampa, pessoa experiente) |
| Novo domínio pequeno e sem dono | Dar a um time existente próximo; criar time só se a carga justificar 6 a 8 pessoas | Dividir um time maior no ponto de crescimento |
| Iniciativa realmente temporária com prazo | Equipe temporária com donos e plano de encerramento | Atribuir a time permanente |
| Time estável por muito tempo com sinais de silo ou insularidade | Rotação planejada, comunidades de prática entre times | Manter estabilidade e continuar medindo |
| Arquitetura mudou e fronteiras de times não acompanham | Realinhar times (ou fronteiras de código) em passos pequenos | Aceitar a deriva e desenhar interfaces em torno dela, se o custo de mudar for maior |
| Reorg proposta sem problema concreto de entrega ou de arquitetura | Não fazer | Fazer só com hipótese testável e plano de transição |

> Nota (posição minoritária): parte dos praticantes defende que times muito estáveis acomodam e perdem iniciativa, e que a reformação frequente, inclusive por autosseleção periódica, renova o engajamento. A posição dominante, adotada aqui, é preferir estabilidade longa e rotação planejada e voluntária; reformações em larga escala são exceção e exigem custo explícito.

> Nota (posição minoritária): alguns tratam times de 8 a 10 como estado normal em vez de transição. A posição adotada é 6 a 8 como estado estável; 8 a 10 é o ponto em que um time que cresce de propósito já tem gente para virar dois.

## Checklist

**Ao planejar**

- [ ] Há sinal concreto que justifique a mudança (decisões lentas, trabalho divergente, dependências cruzadas, sobrecarga de plantão, time pequeno demais)?
- [ ] A fronteira nova foi derivada de domínio e de plano de fratura do sistema, não de organograma?
- [ ] Mapa de ownership antes e depois está escrito: serviços, dados, módulos, plantão, painéis, pipelines?
- [ ] Todo componente tem pelo menos duas pessoas com conhecimento profundo, uma de cada lado quando migra?
- [ ] O time (ou quem faz o trabalho) participou do desenho e deu feedback?
- [ ] O tamanho resultante de cada time fica entre 4 e 9 e tende a 6 a 8?
- [ ] O plantão de cada time resultante é sustentável?
- [ ] Contratação ou entrada de pessoas foi planejada com onboarding e tutor, uma de cada vez?
- [ ] O plano de transição tem datas, responsáveis e critério de término?
- [ ] O custo da reorg foi estimado (queda de produtividade, tempo de reformação, risco de saídas)?
- [ ] A comunicação para todos os afetados é única, simultânea e diz o que muda e o que não muda?

**Ao revisar**

- [ ] Algum serviço, dado ou pipeline ficou sem dono após a mudança?
- [ ] Houve retrospectiva da mudança com os times envolvidos?
- [ ] Tempo de entrega, tempo de revisão e incidentes foram comparados antes e depois?
- [ ] O conhecimento crítico foi realmente transferido (alguém do novo time resolve um incidente sozinho)?
- [ ] O mapa de times ainda corresponde ao grafo real de dependências do sistema?
- [ ] Existem times de 1 a 2 pessoas, times sem carga ou times com carga acima do limite cognitivo?
- [ ] Há times estáveis demais com sinais de silo, ou rotação sem transferência de conhecimento?
- [ ] Moral e retenção de quem ficou e de quem foi movido foram acompanhados?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Time recém-criado vazio, aguardando contratações | Formar o time por divisão de um existente; contratar depois |
| Divisão decidida pela gerência sem ouvir o time; fronteira cortando um módulo coeso | Reabrir com o time, redesenhar pela fronteira de domínio |
| Divisão de pessoas sem divisão de ownership: dois times mexendo nos mesmos serviços | Atribuir cada componente a um único time, com contrato entre eles |
| "Reforçar o projeto atrasado" com mais gente na reta final | Cortar escopo; investir em onboarding antes, não durante o atraso |
| Reorg a cada 6 meses; ninguém atinge a fase de rendimento estável | Reduzir frequência; exigir hipótese e custo para cada reorg |
| Reorg fazendo ownership "ficar para depois"; serviços órfãos | Mapa de ownership como pré-requisito da reorg |
| Times de projeto que entregam e passam o sistema a um grupo de operação | Time de produto dono de construir e operar |
| Equipe temporária que nunca termina, vira time permanente sem desenho | Dar prazo e plano de encerramento ou convertê-la em time permanente com fronteira |
| Time de 1 a 2 pessoas "especialista" | Fundir em time de 6 a 8 ou ancorar em time vizinho |
| Time de 12+ pessoas com sub-times informais e reuniões longas | Dividir ao longo dos sub-times que já existem na prática |
| Isolamento permanente de um time "rápido", conhecimento só nele | Prazo e reintegração; documentação e rotação |
| Rotação ad hoc que espalha dono de componente | Rotação planejada com transferência |
| Organograma não muda após a arquitetura mudar | Revisão periódica de alinhamento; mover fronteiras em passos pequenos |
| Pessoas movidas sem papel claro; quem fica sem retorno | Comunicação única, suporte individual, retrospectiva |

## Exemplo agnóstico

Pseudocódigo de uma revisão trimestral de estrutura de times, que gera propostas, não decisões.

```
para cada time T:
  tamanho      = contar(pessoas ativas em T)
  carga        = soma(peso cognitivo dos sistemas e domínios de T)   # ver carga cognitiva
  plantao_ok   = pessoas_elegiveis(T) >= minimo_para_plantao
  dependencias = pedidos_pendentes_para_outros_times(T) + pedidos_recebidos(T)
  sinais = []

  se tamanho > 15:                          sinais += "dividir"
  senao se tamanho >= 10:                   sinais += "investigar sintomas de tamanho"
  se tamanho < 4:                           sinais += "fundir ou crescer"
  se carga > limite_cognitivo(T):           sinais += "dividir dominio ou mover sistema"
  se nao plantao_ok:                        sinais += "pool de plantao ou fundir"
  se dependencias / mudancas_totais > 0.3:  sinais += "fronteira errada: mover responsabilidade ou fundir"
  se carga == 0 por 2 trimestres:           sinais += "encerrar time"
  se tempo_no_time(T).mediana > 24 meses e silo(T): sinais += "rotacao planejada"

para cada servico S:
  dono_real   = time com maior parte dos commits e do plantao em S (12 meses)
  dono_oficial = tabela_de_ownership[S]
  se dono_real != dono_oficial:  deriva += (S, dono_oficial, dono_real)

proposta de divisao de T em T1, T2:
  1. listar componentes de T com fronteira de dados e de codigo
  2. agrupar por menor acoplamento (plano de fratura)
  3. para cada componente: dono_novo, 2 pessoas com conhecimento profundo (1 de cada lado)
  4. checar tamanho de T1 e T2 entre 4 e 6, plantao de cada um
  5. publicar para o time; coletar objeções; ajustar
  6. executar em passos; retrospectiva em 30 e 90 dias
```

## Referências

**Livros**

- Heidi Helfand, *Dynamic Reteaming*, 2ª ed., partes sobre padrões de reteaming — https://www.oreilly.com/library/view/dynamic-reteaming-2nd/9781492061281/ (página oficial; trechos sobre os padrões obtidos pelo resumo do autor abaixo, texto do livro não aberto: citado por conhecimento consolidado) — embasa: padrões um por vez, crescer e dividir, fusão, isolamento, troca; reteaming inevitável.
- Frederick Brooks, *The Mythical Man-Month*, cap. 2 "The Mythical Man-Month" (Lei de Brooks) e cap. 3 (equipes cirúrgicas) — https://en.wikipedia.org/wiki/Brooks%27s_law (aberto; resumo da lei, mecanismos e ressalvas; livro não aberto: citado por conhecimento consolidado, confirmado por esta fonte) — embasa: adicionar pessoas a projeto atrasado, rampa, custo de comunicação, divisibilidade.
- Matthew Skelton e Manuel Pais, *Team Topologies*, 2ª ed. — https://teamtopologies.com/book (página oficial aberta; sem texto do livro; livro não aberto: citado por conhecimento consolidado) — embasa: estrutura de times como processo evolutivo, carga cognitiva como princípio de desenho, limite de confiança em torno de 15 pessoas.

**Artigos/papers**

- Sriram Narayan, "Products Over Projects", 2018 — https://martinfowler.com/articles/products-over-projects.html — embasa: time duradouro versus time de projeto, financiamento contínuo, construir e operar, risco de insularidade, rotação a cada 18 a 24 meses.

**Blogs**

- Will Larson, "Sizing engineering teams" — https://lethain.com/sizing-engineering-teams/ — embasa: tamanho estável de 6 a 8, mínimo de 4, criação de time por divisão (8 a 10 em dois de 4 a 5), "nunca criar times vazios", evitar times de 1 a 2.
- Martin Fowler, "Conway's Law" — https://martinfowler.com/bliki/ConwaysLaw.html — embasa: deriva entre arquitetura e organização, manobra inversa e seus limites, decomposição conjunta de sistema e organização.

**Sites/guias de referência**

- Pluralsight, "Heidi Helfand's five patterns for responsible reteaming" — https://www.pluralsight.com/resources/blog/business-and-leadership/heidi-helfand-s-five-patterns-for-responsible-reteaming — embasa: cinco padrões, riscos de cada um, decisão de divisão pelo time, retrospectiva e suporte às pessoas.
- Brooks's law (verbete), Wikipedia — https://en.wikipedia.org/wiki/Brooks%27s_law — embasa: enunciado, mecanismos e ressalvas da lei; a fórmula n(n−1)/2 não consta nessa página e vem do conhecimento consolidado do capítulo do livro.
