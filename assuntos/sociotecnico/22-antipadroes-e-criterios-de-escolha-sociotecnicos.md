---
assunto: sociotecnico
topico: antipadroes-e-criterios-de-escolha-sociotecnicos
resumo: "Catálogo de antipadrões organizacionais com efeito técnico, perguntas de diagnóstico e critérios para escolher estrutura de times, ownership e investimento em experiência do desenvolvedor conforme tamanho e estágio."
quando_ler: "ao propor ou criticar uma estrutura de times, uma reorganização, uma plataforma interna, uma métrica de produtividade, ou ao copiar o modelo organizacional de outra empresa"
relacionados: [sociotecnico/02-lei-de-conway, sociotecnico/03-alinhamento-entre-times-e-arquitetura, sociotecnico/04-carga-cognitiva-de-times, sociotecnico/05-topologias-de-times, sociotecnico/06-ownership-de-codigo-e-servicos, sociotecnico/08-plataforma-interna-como-produto, sociotecnico/09-evolucao-da-estrutura-de-times, sociotecnico/13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor, sociotecnico/18-etica-e-responsabilidade-profissional]
---
# Antipadrões e critérios de escolha em decisões sociotécnicas

## Conceitos

Um antipadrão sociotécnico é uma estrutura ou prática organizacional que parece razoável localmente e produz, de forma repetível, um defeito técnico mensurável: entregas lentas, acoplamento, incidentes sem dono, retrabalho. O efeito aparece primeiro em fluxo (esperas, repasses, filas) e só depois em código.

Modelo mental de diagnóstico: o sistema técnico tende a espelhar os canais de comunicação e as fronteiras de responsabilidade da organização (ver [Lei de Conway](./02-lei-de-conway.md) e [alinhamento entre times e arquitetura](./03-alinhamento-entre-times-e-arquitetura.md)). Portanto, um sintoma técnico recorrente que sobrevive a refatorações é candidato a causa organizacional. Inversamente, uma reorganização não conserta uma arquitetura rígida de imediato e pode gerar atrito.

Três perguntas ordenam qualquer decisão neste tópico:

1. Qual fluxo de valor está sendo atrasado e onde ele espera?
2. Quem decide, quem responde por produção e quem arca com a carga cognitiva ([carga cognitiva](./04-carga-cognitiva-de-times.md))?
3. O contexto (tamanho, estágio, tipo de produto) da fonte do modelo é equivalente ao nosso?

Este tópico é uma síntese de decisão. Antipadrões de arquitetura estão em [arquitetura-e-estilos](../arquitetura-e-estilos/), de entrega em [entrega-continua](../entrega-continua/) e de decisões e documentação em [decisoes-e-documentacao](../decisoes-e-documentacao/); não são repetidos aqui.

## Regras

1. **DEVE** tratar sintoma técnico recorrente que resiste a correções técnicas como hipótese organizacional antes de aprovar nova rodada de refatoração. Porque: acoplamento que reaparece costuma refletir fronteiras de times e canais de comunicação, não falta de disciplina de código.
2. **DEVE** atribuir cada área de código, serviço, dado e rotina de plantão a exatamente um time identificável. Porque: área sem dono acumula dívida, incidentes sem resposta e decisões por quem fala mais alto (ver [ownership](./06-ownership-de-codigo-e-servicos.md)).
3. **DEVE** exigir que o time que opera o serviço em produção tenha poder de decisão sobre seu código e prioridade. Porque: responsabilidade sem autoridade gera repasses e a definição de "pronto" para antes da produção.
4. **DEVERIA** organizar times em torno de fluxos de valor de negócio (fatias verticais) e não de camadas técnicas ou fases do ciclo de vida. Porque: uma funcionalidade comum atravessa todas as camadas e cada fronteira vira fila de espera e repasse.
5. **DEVERIA** limitar a carga de cada time ao que ele consegue manter na cabeça (domínios, serviços, ferramentas) e retirar trabalho antes de acrescentar. Porque: times sobrecarregados decidem pior e desaceleram; acumular responsabilidades e cobrar desempenho é falha da estrutura, não do time.
6. **DEVERIA** tratar plataforma interna como produto com usuários internos, adoção por valor e uma superfície mínima. Porque: plataforma imposta ou inchada cria mais dependências do que remove.
7. **DEVERIA** definir, para cada par de times com dependência recorrente, um modo de interação explícito (colaboração temporária, consumo como serviço, facilitação) com prazo ou critério de saída. Porque: o mandato vago de "coordenar melhor" não muda o fluxo.
8. **DEVERIA** medir experiência e fluxo no nível de time e de sistema, com pesquisa qualitativa combinada a dados de sistema. Porque: medidas individuais de atividade medem esforço visível, não valor, e são facilmente manipuladas.
9. **EVITAR** reorganização como resposta a problema só previsto, a pressão transitória ou a conflito entre pessoas. Porque: o custo é alto, a reversão é difícil e o problema real permanece.
10. **EVITAR** copiar um modelo organizacional (nomes, papéis, rituais) sem confrontar o contexto de origem. Porque: o modelo descrito publicamente pode ter sido aspiracional, ou adequado a um tamanho e estágio que não são os seus.
11. **EVITAR** reduzir ética a conformidade legal ou a um checklist final. Porque: as decisões que causam dano são tomadas no desenho e na priorização, onde incentivos e estrutura decidem o que é visível (ver [ética e responsabilidade profissional](./18-etica-e-responsabilidade-profissional.md) e [avaliação de impacto](./19-avaliacao-de-impacto-e-danos.md)).
12. **EVITAR** estruturas com time menor que quatro pessoas como unidade permanente de entrega e de plantão. Porque: abaixo disso o time se comporta como indivíduos e não sustenta rotação de plantão.

## Decisões

### Escolha de estrutura conforme tamanho e estágio

Limites de tamanho de um time: [tabela de tamanho](./04-carga-cognitiva-de-times.md). As faixas de número de engenheiros abaixo são heurísticas, não leis.

| Se | Faça | Senão |
|---|---|---|
| Até ~15 a 20 engenheiros, um produto, domínio ainda instável | Um ou dois times de produto com ownership coletivo e total do sistema; evitar especialistas isolados e qualquer camada de plataforma | Se já há mais de um time disputando o mesmo código, defina fronteiras por fluxo de valor |
| 20 a ~80 engenheiros, um produto principal | Times alinhados a fluxos de valor, ownership por serviço ou módulo, um time pequeno de plataforma ou facilitação só após o terceiro ou quarto time repetir o mesmo trabalho | Sem fluxos claros, mantenha poucos times maiores e adie a divisão |
| Vários produtos em estágios diferentes | Times por produto + plataforma como serviço com tese de investimento explícita; especialistas em subsistema complicado só se o conhecimento for realmente raro | Sem usuários internos suficientes, não crie plataforma dedicada |
| Subsistema que exige especialização profunda e rara | Time dedicado que expõe interface estável | Se a especialização é só preferência, mantenha no time de fluxo |
| Time sem capacidade para absorver prática nova | Time de facilitação temporário, com saída definida | Sem prazo de saída, vira silo |

### Escolha de modelo de ownership

| Se | Faça | Senão |
|---|---|---|
| O serviço tem um fluxo de valor claro | Propriedade de um único time, que também opera em produção | Dois times editando: defina quem aprova mudanças e consolide |
| Componente compartilhado usado por muitos times | Dono único com contrato, versão e política de contribuição; ou duplicação consciente | Compartilhado sem dono: atribuir ou aposentar |
| Time muito pequeno e código modesto | Ownership coletivo do repositório inteiro | Se o conhecimento se concentra em uma pessoa, distribua ([conhecimento](./17-distribuicao-de-conhecimento-em-times.md)) |
| Domínio muda pouco e é estável | Mantenedor com baixa carga | Domínio em mudança: ownership por time de fluxo |

### Ordem de investimento

| Se | Faça | Senão |
|---|---|---|
| Esperas e repasses entre times dominam o lead time | 1º: ajustar fronteiras e ownership | Se os times já são verticais, passe ao próximo |
| Times verticais, mas gastam tempo repetindo infraestrutura e trabalho de base | 2º: experiência do desenvolvedor básica (feedback rápido, ambiente local, onboarding) | Se o atrito é pequeno, adie |
| Vários times repetem a mesma capacidade e a repetição é custosa | 3º: plataforma interna mínima, só do que muitos usam, com adoção voluntária | Plataforma antes de haver usuários numerosos é sobrecusto |
| Incerteza sobre onde está o atrito | Pesquisa de experiência por time + dados de fluxo antes de investir | Não invista por analogia com outra empresa |

### Problema de arquitetura ou de organização?

| Sinal | Provável natureza | Primeira ação |
|---|---|---|
| Mudança pequena exige coordenar vários times, e o código está bem separado | Organização (fronteiras de time) | Revisar fronteiras e modos de interação |
| Mudança pequena toca muitos módulos do mesmo time | Arquitetura | Refatorar fronteiras de módulo |
| Mesmo defeito volta após correções, e o código é de dono ambíguo | Organização (ownership) | Atribuir dono |
| Serviço lento só porque um time depende de fila de outro | Organização (dependência) | Reduzir a dependência ou mudar o modo de interação |
| Conflito entre dois líderes técnicos trava decisões | Pessoas/governança, não estrutura | Tratar o conflito; não reorganizar |

### Antes de copiar o modelo de outra empresa

| Se | Faça | Senão |
|---|---|---|
| Respostas: tamanho, estágio, tipo de produto e motivo da estrutura de origem são equivalentes | Adote o princípio, adapte os nomes | Não adote |
| Ninguém sabe se o modelo funcionou na origem | Trate como hipótese; faça experimento com um time e critério de saída | Não generalize |
| O modelo vem de material público antigo | Verifique se a empresa de origem ainda o usa | Assuma que mudou |

> Nota (posição minoritária): parte da prática defende ownership coletivo irrestrito mesmo em organizações médias, argumentando que fronteiras rígidas aumentam a espera. A posição dominante nas fontes consultadas é ownership claro por time com interfaces explícitas a partir de poucos times; o coletivo funciona bem enquanto a base de código e o número de pessoas são pequenos.

> Nota (posição minoritária): alguns autores sustentam que "plataforma" só se justifica com mais de uma centena de engenheiros. Outros aceitam capacidades compartilhadas bem menores, se tiverem usuários e escopo mínimo. A regra aqui é pela repetição observada, não por um número.

## Checklist

**Ao planejar**

- [ ] O problema é descrito como fluxo atrasado (onde espera, quanto), e não como "precisamos de nova estrutura"?
- [ ] Cada área de código, serviço, dado e plantão tem exatamente um time dono?
- [ ] O desenho parte das "caixas" (fluxos, times) e não de pessoas específicas?
- [ ] Cada time tem missão clara, interface com os demais e carga cognitiva estimada?
- [ ] Cada dependência entre times tem modo de interação e critério de saída?
- [ ] Se há plataforma: quem são os usuários, qual a superfície mínima, qual a tese de investimento e a razão de pessoas por usuário?
- [ ] Se for copiar um modelo: tamanho, estágio e objetivo da origem foram comparados aos nossos?
- [ ] A mudança é um ganho líquido que durará pelo menos seis meses?
- [ ] Métricas escolhidas são de time e de sistema, e não de pessoa?
- [ ] Há um mecanismo para registrar impactos éticos e de dano na fase de desenho, e não só na revisão final?

**Ao revisar**

- [ ] Há times por camada ou por fase que repassam trabalho entre si?
- [ ] Há serviço ou módulo compartilhado sem dono nomeado?
- [ ] A plataforma é de adoção obrigatória sem ganho comprovado para quem a usa?
- [ ] Os times de produtos novos herdam controles dimensionados para produtos maduros?
- [ ] A reorganização é recorrente (mais de uma por ano) sem causa estrutural nova?
- [ ] Alguém é avaliado por contagem de commits, linhas, tickets ou revisões?
- [ ] Os nomes e rituais vieram de outra empresa sem adaptação?
- [ ] A verificação ética é feita só antes do lançamento ou por conformidade?
- [ ] Gerência intermediária barra o contato dos times com clientes e dados reais?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| **Times por camada**: toda funcionalidade exige filas entre time de interface, de serviços e de dados; lead time dominado por espera | Reagrupar em times por fluxo de valor com todas as habilidades; deixar especialistas como consultores ou como time de plataforma/subsistema com interface estável |
| **Times por fase do ciclo (análise, desenvolvimento, teste, operação)**: "pronto" significa entregue ao próximo | Time que constrói também opera; qualidade e operação dentro do time |
| **Serviço ou biblioteca compartilhada sem dono**: todos editam, ninguém atende incidente, dívida cresce | Atribuir dono e política de contribuição; se ninguém assume, aposentar ou duplicar de forma consciente |
| **Plataforma imposta**: migração obrigatória consome o roteiro dos times de produto; produtos novos herdam controles de produtos maduros | Adoção por valor; caminho recomendado ("golden path") com superfície mínima; tese de investimento com percentuais por produto |
| **Plataforma inchada**: mais dependências do que as que remove; fila para o time de plataforma | Reduzir ao menor conjunto realmente comum; medir adoção voluntária; transformar serviços em autoatendimento |
| **Time de ferramentas/pipeline isolado, "time DevOps" permanente**: o silo apenas muda de nome; a falta de colaboração inicial persiste | Time temporário com data de saída e mandato de tornar-se dispensável, ou time de facilitação que ensina |
| **Renomear funções sem mudar o trabalho** (administrador vira "engenheiro de confiabilidade"): o repasse continua | Mudar responsabilidade, autoridade e incentivos, não títulos |
| **Operação embutida e subfinanciada no time de produto**: operação desvalorizada e sem prioridade | Dar tempo, capacidade e autoridade claros; formar para operação |
| **Cópia de modelo organizacional alheio** (nomes, papéis, rituais importados): vocabulário próprio dificulta avaliar a falha; modelo era aspiracional na origem | Usar termos comuns; testar o princípio em um time; comparar contexto antes |
| **Gestão matricial que dilui a responsabilidade**: gerente funcional sem responsabilidade por entrega; disputas escalam por vários níveis | Um gerente por time, com par de produto responsável pelo mesmo resultado |
| **Autonomia sem alinhamento**: cada time inventa seu processo e a colaboração entre times piora | Liderança fixa prioridades, processos entre times e medidas de sucesso; autonomia dentro disso |
| **Reorganização como solução de problema técnico ou de pessoas**: reorg frequente, sem causa estrutural nova; membros mudam sem parar | Só reorganizar para problema estrutural real e duradouro; tratar conflito diretamente; proteger estabilidade de pelo menos alguns times |
| **Desenhar a organização em torno de pessoas** (preferências individuais): política percebida, dívida organizacional | Desenhar caixas e missões; depois preencher |
| **Mais gente como remédio para lentidão**: fila nos mesmos pontos de repasse | Reduzir dependências e carga antes de contratar |
| **Métricas individuais de produtividade** (commits, linhas, PRs por pessoa, tickets): manipulação, revisões apressadas, menos ajuda a colegas | Métricas de time e de sistema, pesquisa de experiência, fluxo de entrega; tratar produtividade como ausência de atrito |
| **Medir só o que os sistemas capturam**: ignora desenho, orientação, dívida técnica | Combinar pesquisa qualitativa com dados de sistema; segmentar por time e perfil |
| **Ética como conformidade**: revisão final por checklist, responsabilidade só do jurídico; danos descobertos após o lançamento | Incorporar avaliação de impacto no desenho, dar autoridade a quem aponta risco, registrar decisões |
| **Time muito pequeno como unidade de entrega e plantão**: depende de poucas pessoas | Fundir em times de 6 a 8 ou compartilhar rotação de plantão provisoriamente |
| **Pilhas de responsabilidades e depois cobrança**: queda de qualidade e esgotamento | Medir a carga; remover antes de adicionar |
| **Mandato vago de "coordenar melhor"**: reuniões sem mudança de fluxo | Escolher modo de interação, resultado esperado e prazo |

## Exemplo agnóstico

Diagnóstico por pergunta, em pseudocódigo. Entrada: dados de fluxo; saída: natureza provável e primeira ação. A avaliação de uma proposta (reorganizar, copiar modelo) é um passo separado, porque vale qualquer que seja o diagnóstico.

```
function diagnosticar(dados):
    se dados.mudancas_total == 0 ou esperas não medidas:
        return acao("medir o fluxo antes de decidir", natureza="indefinida")

    # a espera é entre times ou dentro de um time?
    se dados.espera_media_entre_times > dados.espera_media_dentro_do_time:
        se dados.areas_sem_dono > 0:
            return acao("atribuir dono unico a cada area", natureza="organizacao", prioridade=1)
        se dados.mudancas_que_cruzam_camadas / dados.mudancas_total > LIMITE_CRUZAMENTO:   # ex.: 0.6, calibrar
            return acao("reagrupar por fluxo de valor", natureza="organizacao", prioridade=2)
        se dados.dependencias_sem_modo_de_interacao > 0:
            return acao("definir modo e prazo de saida por dependencia", natureza="organizacao", prioridade=3)
        return acao("investigar: espera entre times sem causa mapeada", natureza="organizacao")
    senao:
        se dados.modulos_tocados_por_mudanca > limite_de_acoplamento:
            return acao("refatorar fronteira de modulo", natureza="arquitetura")
        return acao("investigar dentro do time: carga, ambiente, revisao", natureza="indefinida")

function avaliar_proposta(proposta):          # condição não respondida conta como não cumprida
    se proposta.eh_reorganizacao e nao (proposta.problema_ja_existe
            e proposta.duracao_prevista_do_problema >= 6 meses
            e proposta.conflito_interpessoal_descartado):
        return rejeitar("tratar a causa real")
    se proposta.origem == "outra_empresa" e nao (proposta.contexto_comparavel   # tamanho, estagio, produto
            e proposta.modelo_ainda_usado_na_origem):
        return tratar_como_hipotese(experimento_em_um_time, criterio_de_saida)
    return seguir("com hipotese, medida de sucesso e data de revisao")
```

Tese de investimento em plataforma, esquema neutro:

```
tese_plataforma:
    produtos:
        - nome: produto_maduro    ; alocacao: 50%
        - nome: produto_novo      ; alocacao: 30%
        - nome: qualidade_plataforma ; alocacao: 20%
    razao_pessoas: 1 engenheiro de plataforma por N engenheiros de produto
    adocao: voluntaria, por valor
    superficie: interfaces composiveis, a menor possivel
    revisao: trimestral com usuarios internos
```

## Referências

**Livros**

- Matthew Skelton e Manuel Pais, *Team Topologies*, descrição da obra (equipes como meio de entrega, carga cognitiva, quatro tipos de time, três modos de interação) — https://itrevolution.com/product/team-topologies/ — embasa: carga cognitiva como restrição, tipos de time e modos de interação. Capítulo de anti-padrões e de plataforma citado por conhecimento consolidado (não aberto: citado por conhecimento consolidado), confirmado nas fontes abertas do site do livro e de DevOps Topologies.
- Nicole Forsgren, Jez Humble e Gene Kim, *Accelerate* — resumo aberto de Will Larson — https://lethain.com/accelerate-developer-productivity/ — embasa: medidas de entrega como métricas de sistema. O livro traz quatro; o modelo atual tem cinco, em vazão (tempo de espera de mudança, frequência de implantação, tempo de recuperação de implantação com falha) e instabilidade (taxa de falha de mudança, taxa de retrabalho de implantação): https://dora.dev/guides/dora-metrics/ e [métricas do fluxo de entrega](../entrega-continua/15-metricas-e-melhoria-do-fluxo-de-entrega.md).

**Artigos/papers**

- Jeremiah Lee, "Failed #SquadGoals" (2020) — https://jeremiahlee.com/posts/failed-squad-goals/ — embasa: modelo aspiracional, gestão matricial, autonomia sem alinhamento, cópia de vocabulário. Relacionado ao artigo original de Kniberg e Ivarsson (2012), que não foi aberto aqui.
- Abi Noda e Tim Cochran, "Measuring Developer Productivity via Humans" — https://martinfowler.com/articles/measuring-developer-productivity-humans.html — embasa: limites de métricas de sistema e individuais, pesquisa qualitativa, segmentação por time e perfil.

**Blogs**

- Martin Fowler, "Conway's Law" — https://martinfowler.com/bliki/ConwaysLaw.html — embasa: times por camada ou por fase geram repasses, manobra inversa, reorganização isolada não conserta arquitetura rígida.
- Will Larson, "Running an engineering reorg" — https://lethain.com/running-an-engineering-reorg/ — embasa: quando reorganizar e quando não, custos e heurísticas.
- Will Larson, "Sizing engineering teams" — https://lethain.com/sizing-engineering-teams/ — embasa: faixas de tamanho de time e de gerência, divisão de times.
- Will Larson, "Rules of thumb for org design" — https://lethain.com/special-topics-org-design/ — embasa: desenhar para necessidade da empresa, estabilidade de times, cautela com headcount e alavancagem.
- Will Larson, "Maintaining platform-product fit" — https://lethain.com/platform-product-fit/ — embasa: falhas de plataforma, adoção forçada, tese de investimento.

**Sites/guias de referência**

- DevOps Topologies — https://web.devopstopologies.com/ — embasa: catálogo de anti-tipos (silos, time DevOps permanente, ferramentas, renomeação, operação embutida, gargalo de DBA).
- Team Topologies, conceitos-chave — https://teamtopologies.com/key-concepts — embasa: tipos de time, modos de interação, carga cognitiva e modos de falha (plataformas inchadas, reorganizações frequentes, repasses).
