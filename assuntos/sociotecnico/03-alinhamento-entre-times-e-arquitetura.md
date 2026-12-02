---
assunto: sociotecnico
topico: alinhamento-entre-times-e-arquitetura
resumo: "Como desenhar a organização de propósito para obter a arquitetura desejada: manobra inversa de Conway, planos de fratura, pré-condições, falhas típicas e sequenciamento entre mudança de times e de software."
quando_ler: "ao planejar uma reorganização de times para mudar a arquitetura, ao dividir um sistema ou time em partes, ou ao escolher onde traçar fronteiras de ownership"
relacionados: [sociotecnico/01-fundamentos-de-sistemas-sociotecnicos, sociotecnico/02-lei-de-conway, sociotecnico/04-carga-cognitiva-de-times, sociotecnico/05-topologias-de-times, sociotecnico/06-ownership-de-codigo-e-servicos, sociotecnico/07-coordenacao-e-dependencias-entre-times, sociotecnico/09-evolucao-da-estrutura-de-times, sociotecnico/22-antipadroes-e-criterios-de-escolha-sociotecnicos, arquitetura-e-estilos, decisoes-e-documentacao]
---
# Alinhamento entre times e arquitetura: manobra inversa de Conway e planos de fratura

## Conceitos

**Premissa.** A estrutura de um sistema tende a espelhar os caminhos de comunicação da organização que o constrói (ver [Lei de Conway](./02-lei-de-conway.md)). Este tópico trata do uso ativo dessa propriedade: em vez de aceitar o espelhamento, projeta-se a organização para que o espelho produza a arquitetura-alvo.

**Manobra inversa de Conway.** Mudança deliberada da estrutura de times e de seus caminhos de comunicação para estimular a arquitetura desejada. Exemplo típico: times pequenos, longevos e centrados em uma capacidade de negócio, cada um dono de unidades implantáveis de forma independente. Não é remédio universal: reorganizar times não conserta rapidamente uma arquitetura rígida já existente.

**Três respostas possíveis à lei de Conway.**

- Ignorar: erro. A lei age de qualquer forma, e a arquitetura sai de um acaso organizacional.
- Aceitar: manter a arquitetura alinhada à organização atual. Legítimo quando a arquitetura atual já serve ao negócio.
- Inverter: mudar a organização para obter a arquitetura. Exige pré-condições (seção Regras).

**Time alinhado a fluxo de valor (stream-aligned).** Time dono de ponta a ponta de uma fatia do domínio de negócio, que entrega valor direto ao cliente sem repasses a outros times para construir, implantar e operar. É a unidade-padrão de alinhamento. Os outros tipos de time existem para reduzir a carga desse (ver [Topologias de times](./05-topologias-de-times.md)).

**Alinhamento a contexto de negócio.** Cada contexto delimitado tem linguagem própria; times que falam uma só linguagem de domínio formam uma fronteira natural de ownership. A identificação dos contextos em si está fora deste tópico (ver [arquitetura-e-estilos](../arquitetura-e-estilos/)).

**Plano de fratura (fracture plane).** Costura natural em um sistema por onde ele pode ser dividido para que cada parte tenha um time dono, com mínima coordenação entre partes. Planos usuais:

| Plano | Princípio |
|---|---|
| Domínio de negócio / contexto delimitado | Padrão. Partes com vocabulário e regras próprias. |
| Regulação e conformidade | Isolar o escopo auditado (ex.: dados de pagamento, dados pessoais sensíveis) reduz o escopo de auditoria e o raio de impacto regulatório. |
| Cadência de mudança | Partes que mudam em ritmos diferentes não devem liberar no ritmo da mais lenta. |
| Risco | Partes de alto risco com liberação cautelosa separadas das de baixo risco que podem liberar rápido. |
| Localização / fuso | Equipes em locais ou fusos distintos reduzem comunicação; os componentes entre elas precisam de interfaces estreitas e bem definidas. |
| Isolamento de desempenho | Ponto quente com requisitos de carga próprios isolado para evoluir e escalar sozinho. |
| Tecnologia | Fronteira por pilha técnica diferente (ex.: móvel versus nuvem versus dispositivos embarcados), quando a carga cognitiva de dominar ambas é inviável. |
| Perfil de usuário | Partes do produto que servem personas com necessidades distintas. |

**Teste de vazamento de fronteira.** Se a parte não puder ser descrita como serviço independente (oferecível a um consumidor sem acesso às entranhas), a fronteira vaza.

## Regras

1. **DEVE** definir a arquitetura-alvo e o fluxo de valor que ela serve antes de redesenhar times. Porque: sem alvo, a reorganização apenas redistribui acoplamento.
2. **DEVE** tratar a reorganização como mudança de arquitetura, com arquitetos co-projetando-a junto à gestão de pessoas. Porque: a estrutura de times é o mecanismo que determina a arquitetura que emergirá.
3. **DEVE** mapear a comunicação real (revisões de código, chat, reuniões, quem desbloqueia quem) antes de desenhar, e não só o organograma. Porque: o acoplamento real segue a comunicação real, e o organograma costuma divergir dela.
4. **DEVE** adotar o domínio de negócio como plano de fratura padrão e só usar outro plano com motivo concreto e nomeado (escopo regulatório, ponto quente de desempenho, cadências conflitantes, fuso). Porque: domínio mantém features dentro de um único time.
5. **DEVE** tornar cada artefato (código, serviço, dado, pipeline) propriedade de exatamente um time. Porque: ownership difuso recria dependências cruzadas (ver [Ownership](./06-ownership-de-codigo-e-servicos.md)).
6. **DEVE** conferir, antes de fixar uma fronteira, se uma feature típica do domínio cabe inteira no time. Porque: se a maioria das features exige dois ou mais times, a fronteira está no plano errado.
7. **DEVE** dimensionar o escopo de cada time à sua carga cognitiva (ver [Carga cognitiva](./04-carga-cognitiva-de-times.md)). Porque: fronteira correta com escopo grande demais produz time sobrecarregado que vaza responsabilidades.
8. **DEVE** tratar localização e fuso como restrição de projeto: componentes divididos entre locais exigem interfaces estreitas e estáveis. Porque: a comunicação cai com a distância e com a diferença de fuso, inclusive em comunicação online.
9. **DEVERIA** decompor sistema e organização juntos e em passos pequenos, com feedback entre passos. Porque: mudança grande de uma só vez cria descasamento entre pessoas e código.
10. **DEVERIA** manter times longevos e reapontar um time coeso para trabalho novo em vez de dissolvê-lo no fim de um projeto. Porque: conhecimento do código e confiança entre pessoas levam tempo para formar.
11. **DEVERIA** usar colaboração com prazo definido para descobrir uma interface ainda incerta entre dois times e migrar para consumo como serviço quando ela estabilizar. Porque: colaboração permanente é acoplamento organizacional permanente (ver [Coordenação](./07-coordenacao-e-dependencias-entre-times.md)).
12. **DEVERIA** revisar a topologia periodicamente, disparando a revisão por sinais de atrito (tempo de espera, repasses, plantão sobrecarregado) e não por calendário. Porque: fronteiras devem acompanhar a evolução de produto e tecnologia; o desenho nunca está terminado.
13. **EVITAR** organizar times por camada técnica (interface, lógica, banco) ou por atividade do ciclo (análise, desenvolvimento, teste). Porque: gera repasses e estrutura em camadas que se opõe à entrega de feature.
14. **EVITAR** reorganizar times como única intervenção sobre arquitetura rígida e acoplada. Porque: o time recém-formado fica descasado do código e a mudança seguinte fica mais lenta.
15. **EVITAR** subsistemas com nomes vagos e abstratos (“núcleo”, “comum”, “utilitários”). Porque: nomes pobres em informação atraem responsabilidades alheias e viram receptáculo de acoplamento.
16. **EVITAR** dividir uma parte do sistema que compartilha dados com outra sem plano para os dados. Porque: sistema unido pelo banco é difícil de mudar separadamente; a divisão sem tratar dados duplica dados e dissocia consistência.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Arquitetura atual serve ao negócio e a organização já a espelha | Aceitar e manter alinhamento; ajustar só nas bordas | Considerar a manobra inversa |
| Arquitetura-alvo definida e o código é modular o bastante para ser dividido por time | Reorganizar times na direção da arquitetura-alvo | Primeiro criar costuras no software (modularização interna) e só então mover times |
| Arquitetura rígida, acoplada, sem costuras | Mudar software e times em passos pequenos e intercalados | Não reorganizar sozinho: gera descasamento |
| Existe domínio de negócio claro com vocabulário próprio | Usar domínio como plano de fratura | Procurar plano alternativo com motivo nomeado |
| Escopo regulatório isolável (auditoria cara sobre o sistema inteiro) | Fraturar por regulação para reduzir o escopo auditado | Manter junto e arcar com o custo de auditoria total |
| Partes com cadências muito diferentes travadas num mesmo ciclo de liberação | Fraturar por cadência de mudança | Manter junto se a diferença for pequena |
| Parte de alto risco misturada a parte de baixo risco | Separar por risco para liberar a segunda rápido | Manter junto |
| Ponto quente de carga que exige escala e evolução próprias | Fraturar por isolamento de desempenho | Resolver dentro do módulo se o custo de fronteira superar o ganho |
| Times em locais ou fusos que quase não se sobrepõem | Fraturar por localização com interface estreita | Reduzir a dependência entre os locais antes de dividir |
| Pilhas técnicas tão distintas que um time não domina ambas | Fraturar por tecnologia, só se a carga cognitiva exigir | Evitar: divisão por tecnologia faz a maioria das features exigir vários times |
| Interface entre dois times ainda incerta | Colaboração com prazo e critério de saída | Se estável, consumo como serviço |
| Time dono de escopo maior que sua capacidade | Dividir o time e o escopo juntos pelo plano de fratura escolhido | Reduzir escopo ou adicionar time de plataforma/habilitação |
| Fronteira proposta falha no teste “serviço independente” | Redesenhar a fronteira | Aceitar vazamento só como estado transitório registrado |
| Mudança de times e de software precisam ocorrer | Sequenciar: mapear, criar costura no software, mover times por fatia, consolidar (ver exemplo) | Reorg total única, só em time pequeno com baixo acoplamento |

> Nota (posição minoritária): parte da literatura de arquitetura de software trata estrutura de times e de código como acopladas de forma bidirecional e propõe começar pelo software (modularizar primeiro, organizar depois). A posição dominante em Team Topologies é começar pelo desenho de times como alavanca, com a arquitetura seguindo; quando os dois conflitam, a estrutura de times tende a vencer. Esta base adota: definir alvo primeiro, depois intercalar passos pequenos de ambos os lados, nunca um lado sozinho se o software for rígido.

> Nota (posição minoritária): em equipes pequenas (uma ou duas dúzias de pessoas) a comunicação informal costuma produzir um monólito sem prejuízo; a manobra inversa tem retorno baixo abaixo desse tamanho.

## Checklist

**Ao planejar**

- [ ] Arquitetura-alvo e fluxo de valor que ela serve estão escritos, com o problema atual (atrito, espera, repasses) que a mudança resolve.
- [ ] Mapa da comunicação real existe (quem revisa, quem desbloqueia, quem é consultado), distinto do organograma.
- [ ] Contextos de negócio já identificados ([arquitetura-e-estilos](../arquitetura-e-estilos/)) e plano de fratura escolhido por parte, com motivo.
- [ ] Teste de feature típica: as principais features cabem em um só time na nova fronteira.
- [ ] Teste do serviço independente aplicado a cada fronteira.
- [ ] Cada artefato (código, dado, pipeline, plantão) tem um único time dono.
- [ ] Carga cognitiva por time estimada; escopo cabe.
- [ ] Locais e fusos considerados; interfaces entre eles definidas como estreitas.
- [ ] Tratamento dos dados compartilhados definido antes da divisão.
- [ ] Sequência em passos pequenos com critério de feedback entre passos e rota de reversão.
- [ ] Interfaces incertas marcadas como colaboração com prazo e critério de saída.

**Ao revisar**

- [ ] Features recentes ainda atravessam mais de um time? Quantas e por quê.
- [ ] Tempo de espera entre times caiu desde a reorganização.
- [ ] Há times sem dono claro de algum artefato, ou artefatos com dois donos.
- [ ] Alguma colaboração com prazo virou permanente.
- [ ] Algum time ficou descasado do código que opera (pessoas novas em código antigo sem transição).
- [ ] Subsistemas com nomes vagos acumulando responsabilidades.
- [ ] A arquitetura real convergiu para o alvo, ou o espelhamento levou a outra forma.
- [ ] Gatilhos de revisão (atrito, plantão, espera) estão sendo observados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Times por camada (interface, servidor, banco); toda feature abre tarefa em três times | Reorganizar por domínio/fluxo de valor; cada time com todas as habilidades da fatia |
| Reorg anunciada sem arquitetura-alvo | Parar, escrever o alvo e o problema a resolver, só então redesenhar |
| Reorg total sobre monólito rígido; velocidade cai depois | Modularizar internamente e mover times por fatia, com feedback |
| Fronteira de time sem fronteira de código/dado: dois times mexem no mesmo módulo | Ownership único; dividir o módulo ou atribuir a um time |
| Serviços divididos mas todos compartilham o mesmo banco | Dados acompanham a fronteira; se impossível agora, registrar como dívida e manter coordenação explícita |
| Colaboração “temporária” entre dois times que dura anos | Fixar prazo e critério de saída; migrar para consumo como serviço ou fundir fronteiras |
| Fronteira por tecnologia como padrão | Voltar ao plano de domínio; manter plano tecnológico só com justificativa de carga cognitiva |
| Times dissolvidos ao fim de projeto e remontados no próximo | Times longevos; reapontar para trabalho novo |
| Subsistema “comum” ou “compartilhado” que todos alteram | Dar dono único e nome por capacidade; tratar demais times como consumidores |
| Organograma mudado, comunicação real intacta (mesmos canais, mesmos aprovadores) | Mudar também caminhos de decisão e canais; medir comunicação real |
| Divisão por localização sem interface estreita; times se bloqueiam por fuso | Reduzir dependência e formalizar contrato assíncrono entre locais |
| Muitos planos de fratura misturados sem critério por parte | Escolher plano por parte, com motivo registrado |
| Reorganização sem revisão posterior | Definir gatilhos de revisão por sinais de atrito |

## Exemplo agnóstico

Cenário: sistema único de pedidos, cobrança e catálogo, mantido por times por camada. Meta: times independentes por capacidade.

```text
Passo 0  Alvo e problema
  alvo      = 3 capacidades: Catalogo, Pedidos, Cobranca
  problema  = toda feature abre tarefa em 3 times de camada (espera média alta)

Passo 1  Mapear comunicação real
  coletar: pares de pessoas que revisam código uns dos outros,
           quem desbloqueia quem, em que canais se decide
  achado : Cobranca depende de 1 pessoa do time de banco para toda mudança

Passo 2  Escolher plano de fratura por parte
  Catalogo, Pedidos -> plano dominio
  Cobranca          -> plano regulacao (escopo auditado de dados de pagamento)
                       + dominio

Passo 3  Teste de fronteira
  para cada capacidade: "poderia ser oferecida como serviço independente?"
  para 5 features recentes: "caberiam inteiras em um time?"
  se falha -> redesenhar a fronteira antes de mover pessoas

Passo 4  Costura no software ANTES de mover times (se codigo rigido)
  extrair modulo Cobranca com interface explicita dentro do sistema atual
  separar tabelas de Cobranca (dados acompanham a fronteira)

Passo 5  Mover por fatia
  formar time Cobranca (todas as habilidades) e atribuir o modulo
  periodo com prazo fixo: colaboracao com Pedidos para fechar a interface
  critério de saida: contrato estavel e testado -> consumo como servico

Passo 6  Repetir para Pedidos e Catalogo; manter times longevos

Passo 7  Revisar por sinais
  gatilhos: features cruzando times, espera, carga de plantao, 
            colaboracao que ultrapassou o prazo
```

## Referências

**Livros**

- Matthew Skelton e Manuel Pais, *Team Topologies*, capítulos sobre fronteiras de time-primeiro e planos de fratura — https://teamtopologies.com/key-concepts — embasa: times alinhados a fluxo de valor sem repasses, fronteiras que se adaptam, modos de interação, desenho organizacional contínuo em ajustes pequenos (a lista de planos de fratura e o capítulo não foram abertos nessa página; foram confirmados nos slides do autor abaixo; capítulo do livro: não aberto, citado por conhecimento consolidado)
- Sam Newman, *Building Microservices*, capítulos sobre Conway e estrutura organizacional (não aberto: citado por conhecimento consolidado; confirmado por Fowler/Lewis abaixo) — embasa: times alinhados a serviços, propriedade ponta a ponta e uso deliberado da lei de Conway
- Eric Evans, *Domain-Driven Design* (não aberto: citado por conhecimento consolidado; confirmado em Fowler abaixo) — embasa: contextos delimitados como base de fronteira de time

**Artigos/papers**

- Melvin Conway, “How Do Committees Invent?” (1968) — https://www.melconway.com/Home/Committees_Paper.html — embasa: homomorfismo entre estrutura de grupos e de sistema; decisões iniciais embutidas na formação da equipe; custo de reorganizar depois de achar conceito melhor; flexibilidade organizacional

**Blogs**

- Martin Fowler, “Conway's Law” — https://martinfowler.com/bliki/ConwaysLaw.html — embasa: três respostas à lei, manobra inversa, limite da manobra sobre arquitetura rígida, localização, evitar times por camada, contextos delimitados para definir times
- James Lewis e Martin Fowler, “Microservices” — https://martinfowler.com/articles/microservices.html — embasa: organização por capacidade de negócio versus camada técnica, times multifuncionais, “você constrói, você opera”

**Sites/guias de referência**

- Team Topologies, “Key Concepts” — https://teamtopologies.com/key-concepts — embasa: time alinhado a fluxo, interação por colaboração, X-as-a-Service e facilitação, fronteiras adaptáveis, plataforma mínima viável
- Matthew Skelton, “How to break apart a monolithic system safely without destroying your team” (slides, Londres CD 2016) — https://www.slideshare.net/slideshow/teams-and-monoliths-matthew-skelton-londoncd-2016/67032982 — embasa: lista de planos de fratura (domínio, regulação, cadência, risco, desempenho, perfil de usuário, localização), uso de análise de histórico de código, nomes vagos como ímãs de responsabilidade, perigos da divisão (duplicação de dados, complexidade operacional)
- Resumo secundário de Team Topologies (wondelai/skills) — https://raw.githubusercontent.com/wondelai/skills/main/team-topologies/SKILL.md — embasa: plano tecnológico e domínio como padrão, teste do serviço independente, sequência implícita de mudança (fonte secundária, de menor autoridade; usada só como apoio)
