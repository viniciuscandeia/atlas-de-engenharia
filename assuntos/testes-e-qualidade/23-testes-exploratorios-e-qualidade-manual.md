---
assunto: testes-e-qualidade
topico: testes-exploratorios-e-qualidade-manual
resumo: "Teste exploratório como atividade investigativa com missão e tempo delimitados, heurísticas, relato revisável, sessões coletivas, papel do especialista em qualidade e critério para automatizar ou manter manual."
quando_ler: "ao definir o que a automação não cobre, ao planejar sessões exploratórias ou caça a defeitos antes de um lançamento, ao decidir se um cenário vira teste automatizado ou verificação manual"
relacionados: [testes-e-qualidade/01-fundamentos-de-testes-e-qualidade, testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu, testes-e-qualidade/04-tecnicas-de-projeto-de-casos-de-teste, testes-e-qualidade/11-testes-ponta-a-ponta-e-de-aceitacao, testes-e-qualidade/22-testes-em-producao, testes-e-qualidade/25-gestao-de-defeitos-e-testes-de-regressao, testes-e-qualidade/26-antipadroes-e-criterios-de-escolha-em-testes]
---
# Testes exploratórios e verificação manual

## Conceitos

**Teste exploratório** é a atividade de aprender sobre o software enquanto se projetam e se executam testes, usando o resultado de cada experimento para decidir o próximo. Projeto e execução deixam de ser fases e viram uma única atividade. Não é "clicar ao acaso": usa as mesmas análises e heurísticas do projeto de casos de teste ([04](./04-tecnicas-de-projeto-de-casos-de-teste.md)), mas executa a ideia na hora e adapta o rumo ao que observa.

**Teste versus verificação automatizada (checking).** Distinção de motivação, não de ferramenta:

- *Verificação*: confirma o que já se acredita. Pergunta "esta afirmação ainda vale?", tem resultado binário e uma máquina pode decidir. Detecta mudança que quebra comportamento conhecido.
- *Teste*: busca informação nova por investigação e aprendizado. Pergunta "há um problema aqui?" e exige observação e julgamento humanos.
- Uma verificação que passa só mostra que a expectativa codificada continua verdadeira; não vê o que ninguém previu. A fronteira é porosa: um teste vira verificação quando perde o propósito exploratório; uma verificação pode revelar algo e disparar investigação.

**Roteirizado versus exploratório** é um espectro. Todo teste tem algum aprendizado; o que varia é quanto dos passos é decidido antes e por outra pessoa. Roteiro dá repetibilidade e facilita descrever o que foi feito, ao custo de profundidade menor e de menos chance de achar defeitos obscuros. Formalizar casos cedo demais fixa decisões antes de se entender o produto.

**Teste como experimento.** Cada ação carrega uma hipótese (por exemplo, "esta tela falha com entrada rápida demais") baseada em uma **teoria de erro**. O que parece aleatório a quem observa costuma ser uma ferramenta guiada por teoria de erro.

**Estrutura.** Exploratório não é sem estrutura. Estruturam a exploração: missão, ferramentas, habilidades, janelas de tempo, teorias de erro, heurísticas e o próprio produto.

**Missão (charter).** Enunciado curto do que se quer descobrir, no lugar de passos. Modelo comum: *Explorar <área> com <recursos, restrições, ferramentas> para descobrir <informação>*. Pode ser ampla ("explorar o sistema com cenários de uso típicos para entender como funciona") ou estreita ("explorar a importação de arquivos com formatos inválidos para descobrir se algum caso produz tratamento de erro incoerente"). Serve de foco: ao divagar, volta-se à missão e anota-se uma missão futura.

**Gestão baseada em sessões (SBTM).** A unidade de trabalho é a *sessão*, não o caso de teste nem o relato de defeito. Sessão é um bloco **ininterrupto** (sem reunião, mensagem, chamada), **com missão** e **revisável** (gera um relato que um terceiro examina). Duração típica de 60 a 120 minutos (referência de campo: cerca de 90, com "curta" perto de 45 e "longa" perto de 120). Cada sessão termina em um **debriefing** curto entre testador e responsável. O relato (folha de sessão) contém: missão e áreas, testador, início, divisão de tempo, arquivos de dados, notas de teste, **defeitos** (preocupações com a qualidade do produto) e **questões** (problemas do processo ou do projeto).

**Métricas de sessão.** O testador estima a proporção do tempo em: projeto e execução de testes; investigação e relato de defeitos; preparação da sessão. Informa também quanto foi *na missão* e quanto foi *oportunidade* (desvio legítimo para um problema fora da missão). Contar sessões ao longo do tempo permite estimar capacidade e prever quantas sessões cabem até o lançamento, sem planejar casos em detalhe. Cuidado: métricas podem ser distorcidas por gestor enviesado, testador persuasivo ou protocolo mal entendido.

**Heurística** é uma regra prática falível que sugere variações a tentar; não garante achado nem cobertura. Famílias úteis (lista de apoio, não completa):

- *Contagem*: zero, um, muitos; transações simultâneas.
- *Tamanho*: pequeno demais, grande demais, adequado (Cachinhos Dourados).
- *Ciclo de dados*: criar, ler, atualizar, apagar, verificando integridade a cada passo de uma sequência longa (entrar, buscar, relatar, exportar, importar, atualizar, ver).
- *Posição*: início, meio, fim.
- *Tempo*: antes, durante, depois; velocidade de entrada.
- *Interrupções*, *estados e transições*, *variações de rede e de sistema de arquivos*, *seguir os dados*, *personas*, *combinar substantivos e verbos aleatoriamente*.
- *Modelo por elementos do produto*: estrutura, função, dados, interfaces, plataforma, operações, tempo; combinado com critérios de qualidade (desempenho, confiabilidade, compatibilidade, usabilidade etc.).

**Aprender o sistema de fora para dentro.** Começar pelo cenário simples que deve funcionar (testa-se o seu entendimento), listar **substantivos** (o que o sistema manipula) e **verbos** (ações possíveis), notar caminhos alternativos para o mesmo resultado, desenhar um **diagrama de contexto** com dependências externas e catalogar **variáveis**: tudo que se pode mudar por interface externa e afeta o comportamento. As variáveis sutis são as que mais se perdem: velocidade de entrada, ordem das ações, número de execuções de uma rotina, quantidade de usuários conectados, número de resultados de uma busca.

**Sessões coletivas e uso interno.**

- *Caça a defeitos coletiva (bug bash)*: evento com tempo delimitado, em que pessoas de várias funções exploram o produto antes de um marco. Traz perspectivas diversas (fluxos reais, integração, usabilidade) que o time de teste habitual não tem.
- *Uso interno antes do lançamento (dogfooding)*: a própria organização usa a versão pré-lançamento no trabalho real. Revela problemas de uso contínuo e de adequação ao fluxo real. Complementa, não substitui, teste dedicado, automação e beta externo.

## Regras

1. **DEVE** tratar teste exploratório e verificação automatizada como atividades complementares com propósitos diferentes, e prever as duas na estratégia ([03](./03-estrategia-de-testes-piramide-e-trofeu.md)). Porque: verificação não encontra o que ninguém previu; exploração não protege contra regressão repetida.
2. **DEVE** iniciar toda exploração com uma missão escrita (área, recursos, informação buscada). Porque: sem missão a atividade degenera em passeio sem foco e sem critério de término.
3. **DEVE** delimitar o tempo (sessão de 60 a 120 minutos, sem interrupção) e produzir um relato revisável ao final. Porque: o relato é o que torna a exploração prestável de contas e utilizável por quem não estava presente.
4. **DEVE** registrar no relato: missão, o que foi coberto, defeitos, questões, ideias de teste futuras e o que não foi coberto. Porque: o que não foi visto é informação de risco tão importante quanto o que foi.
5. **DEVE** fazer debriefing curto de cada sessão, logo após, no início da prática do testador. Porque: alinha entendimento, treina e é o controle contra relato enviesado.
6. **DEVE** transformar cada achado em ao menos uma destas saídas: correção, teste automatizado de regressão no nível mais baixo viável, ou mudança de estratégia (ver Decisões). Porque: defeito achado só uma vez à mão volta.
7. **DEVE** explorar uma funcionalidade nova depois que ela está minimamente estável e com verificações automatizadas passando, e com tempo para corrigir antes do lançamento. Porque: explorar produto instável gera ruído e achados que a automação já pegaria; achar tarde demais não deixa tempo de agir.
8. **DEVE** deixar a missão mudar para refletir o que foi de fato feito quando a sessão virou oportunidade, e reduzir o escopo da missão quando for grande demais. Porque: a missão descreve o trabalho real; o relato precisa ser fiel.
9. **DEVERIA** variar as heurísticas e as variáveis a cada sessão e registrar quais foram usadas. Porque: reaplicar sempre o mesmo repertório esgota o poder de achado e esconde lacunas.
10. **DEVERIA** envolver pessoas que conhecem o domínio, o uso real ou o código, em duplas ou grupos, em ao menos algumas sessões. Porque: perspectivas diferentes geram teorias de erro diferentes.
11. **DEVERIA** compartilhar a habilidade de exploração com quem desenvolve, incluindo exploração de interfaces sem tela (programáticas). Porque: qualidade é responsabilidade do time e a exploração não depende de interface gráfica.
12. **DEVERIA** usar o número de sessões e a proporção de tempo "em teste" para estimar capacidade, nunca para avaliar pessoas. Porque: métrica de sessão é grosseira e vira incentivo distorcido.
13. **DEVERIA** limitar caça a defeitos coletiva a uma missão clara, ambiente preparado, roteiro de áreas para repartir esforço, canal único de registro e triagem imediata. Porque: sem isso o evento gera relatos duplicados e sem utilidade.
14. **EVITAR** escrever roteiros passo a passo para verificação manual repetível de cenário estável. Porque: o que merece ser repetido merece ser automatizado; roteiro manual é caro e frágil.
15. **EVITAR** chamar de "teste" o que é verificação automatizada e tratar cobertura de verificações como cobertura de risco. Porque: o rótulo cria a expectativa falsa de que a suíte descobre problemas desconhecidos.
16. **EVITAR** usar uso interno ou caça a defeitos como substituto de teste dedicado ou de beta externo. Porque: viés de quem conhece o produto e ausência de método deixam lacunas sistemáticas.
17. **EVITAR** medir produtividade exploratória por número de defeitos achados. Porque: incentiva relatos triviais e desestimula explorar áreas que se mostram limpas.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Funcionalidade nova, entendimento do time ainda baixo | Sessão de levantamento (aprender o sistema, listar substantivos, verbos, variáveis, dependências) antes de sessões de profundidade | Sessões por missão estreita sobre os riscos conhecidos |
| Cenário será executado muitas vezes, é estável e tem resultado decidível por máquina | Automatizar no nível mais baixo viável ([02](./02-niveis-e-escopos-de-teste.md), [11](./11-testes-ponta-a-ponta-e-de-aceitacao.md)) | Manter exploração ou verificação manual pontual |
| Achado exploratório reproduzível e de regra de negócio | Teste automatizado de regressão no nível mais baixo que o reproduz ([25](./25-gestao-de-defeitos-e-testes-de-regressao.md)) | Registrar como caso a revisitar em nova sessão |
| Achado revela uma classe de falha (ex.: entradas rápidas, sequência atípica, volume) | Criar teste de propriedade, teste parametrizado ou ferramenta de injeção ([15](./15-testes-de-propriedade.md), [04](./04-tecnicas-de-projeto-de-casos-de-teste.md)) e ajustar estratégia e testabilidade ([06](./06-testabilidade.md)) | Corrigir o caso isolado e anotar a teoria de erro |
| Muitos defeitos em uma área na mesma sessão | Repetir sessão na área com outro testador e outras heurísticas; investigar causa comum | Seguir o plano de missões |
| Julgamento humano, percepção ou ambiente físico não se codifica como asserção (ex.: legibilidade visual, fluidez, adequação ao fluxo real) | Verificação manual ou sessão exploratória dedicada, com critérios escritos | Automatizar |
| Marco de lançamento próximo e produto estável | Caça a defeitos coletiva com missão, áreas repartidas e tempo de correção reservado | Apenas sessões do time de qualidade |
| Produto usado por quem o constrói no dia a dia | Uso interno antes do lançamento, com canal simples de relato e triagem | Caça a defeitos pontual |
| Verificação manual roteirizada continua necessária (ambiente físico indisponível a simulador, procedimento regulado que exige evidência humana, exploração de passagem única) | Roteiro mínimo versionado, com dono, motivo registrado e data de revisão | Reavaliar automação do cenário |
| Time com alta automação e especialista em qualidade | Especialista foca em risco, exploração, estratégia e testabilidade, e ensina o time | Nunca deixar o especialista como executor de roteiro repetitivo |

> Nota (posição minoritária): parte da comunidade de teste exploratório argumenta que todo teste é exploratório e que "roteirizado" e "exploratório" não são categorias distintas, apenas pontos de um espectro de formalidade; e que o termo "verificação" para o automatizado é uma questão de precisão, não de desvalorizá-lo. A posição dominante em times ágeis, adotada aqui, é operacional: roteiro manual repetível deve ser automatizado, e o trabalho humano concentra-se em exploração.

> Nota (posição minoritária): para algumas escolas, medir sessões e tempo em categorias é burocracia que atrapalha a exploração. A prática adotada aqui mantém o relato leve (poucas categorias, estimativas grosseiras) porque o ganho é prestação de contas e capacidade estimável.

## Checklist

**Ao planejar**

- [ ] Os riscos da funcionalidade estão listados e cada risco relevante tem missão exploratória, verificação automatizada ou ambas.
- [ ] As missões seguem o modelo explorar-com-para-descobrir, nem amplas a ponto de não terem fim nem estreitas a ponto de virar roteiro.
- [ ] Há tempo reservado (sessões de 60 a 120 minutos sem interrupção) e quem fará cada sessão.
- [ ] Existe formato de relato (missão, áreas, divisão de tempo, notas, defeitos, questões) e momento de debriefing.
- [ ] A funcionalidade está estável e as verificações automatizadas passam antes de explorar.
- [ ] Há tempo no cronograma para corrigir e reexplorar o que for achado.
- [ ] Para caça coletiva: missão, ambiente, dados, áreas repartidas, canal de registro e responsável pela triagem definidos.
- [ ] Para uso interno: critério de entrada (QA prévio), canal de feedback e plano de beta externo posterior.
- [ ] Cada verificação manual roteirizada mantida tem motivo registrado e dono.

**Ao revisar**

- [ ] Cada sessão tem relato com missão, cobertura, defeitos, questões e o que ficou sem explorar.
- [ ] O debriefing aconteceu e o relato foi aceito ou devolvido com orientação.
- [ ] Cada achado tem destino: correção, teste automatizado, ajuste de estratégia ou descarte justificado.
- [ ] Os defeitos reproduzíveis viraram teste de regressão no nível mais baixo viável.
- [ ] Heurísticas e variáveis usadas foram registradas e variam entre sessões.
- [ ] Sessões que viraram oportunidade tiveram a missão ajustada; missões grandes foram divididas.
- [ ] Nenhuma métrica de sessão foi usada para avaliar pessoas.
- [ ] Verificações manuais repetíveis foram reavaliadas para automação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Teste exploratório" feito sem missão nem relato, só "dei uma olhada" | Exigir missão e folha de sessão curta; debriefing |
| Equipe achando que exploratório é aleatório e que não deve ter registro | Explicar teoria de erro, estrutura e missão; mostrar relatos de sessões como exemplo |
| Plano de teste manual com centenas de casos passo a passo executados a cada versão | Automatizar o estável; trocar o resto por missões exploratórias |
| Especialista em qualidade só executa roteiro de regressão manual | Redirecionar para exploração, análise de risco, testabilidade e treinamento do time |
| Equipe confia que "a suíte está verde, logo o produto está bom" | Separar verificação de teste; planejar exploração por risco |
| Defeito achado à mão, corrigido, sem teste de regressão | Regra 6: criar teste no nível mais baixo viável |
| Caça a defeitos feita dois dias antes do lançamento | Antecipar para ter tempo de triagem e correção |
| Caça coletiva gera dezenas de relatos duplicados e vagos | Repartir áreas, padronizar modelo de relato, triagem imediata |
| Uso interno vira "UAT com outro nome" e é o único teste antes de lançar | Exigir QA prévio e beta externo; tratar uso interno como complemento |
| Sessão passa de horas sem pausa e o relato é vago | Limitar a 60 a 120 minutos; dividir missão |
| Mesmo testador, mesmas heurísticas, mesmos fluxos há meses | Rodar pares, trocar heurísticas e personas, explorar variáveis sutis |
| Gestor mede número de defeitos por testador | Medir cobertura de risco e capacidade, nunca ranking individual |
| Verificação manual mantida por hábito, ninguém sabe por quê | Registrar motivo, dono e revisão; automatizar ou aposentar |

## Exemplo agnóstico

Relato de uma sessão sobre uma funcionalidade de importação de arquivos (pseudocódigo de formato, texto tagueado):

```
MISSÃO
  Explorar a importação de arquivos de pedidos
  com arquivos inválidos, vazios, muito grandes e interrompidos no meio
  para descobrir se algum caso deixa dados parciais ou erro incompreensível.

ÁREAS
  funcao: importacao
  estrategia: analise de variaveis, contagem (0, 1, muitos), interrupcao

INICIO   2025-03-10 14:00
TESTADOR pessoa-A
DURACAO  media (~90 min)

DIVISAO DE TEMPO
  teste e projeto:      60%
  defeitos:             30%
  preparacao:           10%
  na missao: 85%   oportunidade: 15%

NOTAS
  variaveis tentadas: tamanho (0, 1 linha, 1 milhao), codificacao, ordem das colunas,
  cancelamento no meio, duas importações simultâneas da mesma entrada.
  nao coberto: arquivos compactados, locale diferente.

DEFEITOS
  D-1  importação cancelada deixa metade dos pedidos gravados (sem transação)
  D-2  arquivo vazio mostra "erro desconhecido"
QUESTOES
  Q-1  qual o limite oficial de tamanho de arquivo?

DESTINO DOS ACHADOS
  D-1 -> corrigir + teste de integração "importação atômica"
         (cancela no meio, verifica nenhuma linha gravada)
  D-2 -> corrigir + teste unitário da mensagem para entrada vazia
  Classe de falha "interrupção no meio de lote" -> teste parametrizado para
         outros fluxos em lote; item de estratégia: testar atomicidade em todo lote.
  Missão derivada: explorar importação com locale e compactação.
```

Debriefing (10 a 15 minutos): o responsável pergunta o que foi feito, o que foi achado, o que atrapalhou, o que não foi coberto, o que vem a seguir, e aceita ou devolve o relato.

## Referências

**Livros**

- Elisabeth Hendrickson, *Explore It! Reduce Risk and Increase Confidence with Exploratory Testing*, visão geral, Partes 1 a 3 e Apêndice 2 (folha de heurísticas) — https://www.infoq.com/articles/book-explore-it/ — embasa: estrutura do livro, uso das heurísticas, exploração não substitui verificação automatizada, exploração sem interface gráfica (resenha técnica e entrevista; o texto integral do livro não foi aberto, citado por conhecimento consolidado quanto aos capítulos sobre missões e heurísticas, confirmados pelo guia do próprio autor abaixo).
- Elisabeth Hendrickson, *Exploratory Testing in an Agile Context* (rascunho de guia do próprio autor, 2009), capítulos Aprender, Projetar com heurísticas, Missões e Sessões — https://Less.works/papers/et.pdf — embasa: definição de exploratório, testes como experimentos, teoria de erro, modelo de missão (explorar, com, para descobrir), substantivos e verbos, variáveis sutis, lista de heurísticas, "se vale a pena roteirizar, vale automatizar".

**Artigos/papers**

- Jonathan Bach, *Session-Based Test Management* (STQE, nov/dez 2000) — https://www.ida.liu.se/~TDDD04/labs/2019/exploratory_testing/stqe-sbtm.pdf — embasa: sessão ininterrupta, com missão e revisável, duração de cerca de 90 minutos, debriefing, folha de sessão, métricas de divisão de tempo, "na missão" versus "oportunidade", estimativa de capacidade, riscos de distorção.
- James Bach e Jonathan Bach, *Session-Based Test Management* (página de download do artigo) — https://www.satisfice.com/download/session-based-test-management — embasa: gestão baseada em atividades como alternativa à gestão baseada em artefatos.

**Blogs**

- Michael Bolton, *Testing vs. Checking* (DevelopSense) — https://www.developsense.com/blog/2009/08/testing-vs-checking — embasa: distinção entre teste e verificação, limite do que checks encontram, fronteira porosa.

**Sites/guias de referência**

- James Bach, *Exploratory Testing* (Satisfice) — https://www.satisfice.com/exploratory-testing — embasa: definição, estrutura, habilidades, responsabilidade humana, formalização prematura, roteirizado versus exploratório como espectro e a posição minoritária.
