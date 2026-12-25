---
assunto: sociotecnico
topico: cultura-de-engenharia-e-seguranca-psicologica
resumo: "Como cultura (fluxo de informação, segurança psicológica, confiança, incentivos, ritmo) determina desempenho e qualidade de times de software, e como projetar e diagnosticar essas condições."
quando_ler: "ao definir metas, métricas ou incentivos para times; ao desenhar rituais de revisão e feedback; ao diagnosticar times que escondem problemas, entregam mal ou estão exaustos"
relacionados: [sociotecnico/01-fundamentos-de-sistemas-sociotecnicos, sociotecnico/04-carga-cognitiva-de-times, sociotecnico/10-papeis-de-lideranca-tecnica, sociotecnico/13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor, sociotecnico/17-distribuicao-de-conhecimento-em-times, sociotecnico/22-antipadroes-e-criterios-de-escolha-sociotecnicos, observabilidade-e-operacao, entrega-continua, decisoes-e-documentacao]
---
# Cultura de engenharia, segurança psicológica e incentivos

## Conceitos

**Cultura como fluxo de informação.** A tipologia de Westrum classifica organizações pela forma como a informação circula. "Boa informação" responde às perguntas de quem a recebe, chega a tempo e vem em forma utilizável. Três tipos:

| Aspecto | Patológica | Burocrática | Generativa |
|---|---|---|---|
| Orientação | Poder | Regras | Desempenho (missão) |
| Cooperação | Baixa | Modesta | Alta |
| Portadores de más notícias | Punidos | Ignorados | Treinados e valorizados |
| Responsabilidade | Evitada | Estreita (limitada ao cargo) | Compartilhada |
| Ponte entre times | Desencorajada | Tolerada | Encorajada |
| Resposta a falha | Bode expiatório | Justiça (quem violou a regra) | Investigação (o que no sistema permitiu) |
| Resposta a novidade | Esmagada | Gera problema | Implementada |

A pesquisa longitudinal de entrega de software mede a cultura generativa com um questionário de seis afirmações em escala de 7 pontos (informação buscada ativamente, mensageiros não punidos, responsabilidades compartilhadas, colaboração entre funções incentivada, falhas tratadas como oportunidade de melhorar o sistema, ideias novas bem-vindas), com média como pontuação. Cultura generativa prediz desempenho de entrega e desempenho organizacional, além de satisfação no trabalho. Cultura é medida por percepção: pesquisa anônima, não dado de sistema.

**Segurança psicológica.** Crença compartilhada de um time de que é seguro correr risco interpessoal: perguntar, admitir erro, discordar, propor ideia imperfeita, pedir ajuda. Não é "ser simpático", nem baixar padrão de desempenho, nem conforto. Edmondson (estudo de campo com 51 times, 1999) mostrou que a segurança psicológica se associa a comportamento de aprendizagem e que este medeia o efeito sobre desempenho; a autoeficácia do time perde associação com aprendizagem quando a segurança é controlada. Achado contraintuitivo associado: times melhores podem *reportar mais* erros, porque é seguro reportar. Taxa de erros reportados sem controlar a segurança é um indicador ambíguo. O estudo é correlacional e transversal.

Um estudo interno amplo de times numa grande empresa de tecnologia concluiu que segurança psicológica é a dinâmica mais determinante da eficácia de time, base das outras quatro: confiabilidade mútua, estrutura e clareza, significado do trabalho e impacto do trabalho (fonte secundária; a página primária não foi acessível).

**Modelo mental.** Segurança psicológica e padrões altos são eixos independentes. Segurança alta + padrão alto = zona de aprendizagem e alto desempenho. Segurança baixa + padrão alto = zona de ansiedade: as pessoas escondem problemas. Segurança alta + padrão baixo = zona de conforto. Segurança baixa + padrão baixo = apatia.

**Incentivos e lei de Goodhart/Campbell.** Quanto mais um indicador quantitativo pesa em decisões (promoção, bônus, ranking), mais ele sofre pressão de corrupção e deixa de refletir o objetivo que representava ("quando uma medida vira meta, deixa de ser boa medida"). Duas versões: fraca (as pessoas manipulam a métrica) e forte (mesmo a busca honesta da métrica prejudica o objetivo, porque toda métrica é aproximação). Em engenharia: cobertura de testes como meta gera testes sem asserção útil; contagem de bugs fechados gera correções que escondem o defeito; velocidade de pontos gera inflação de estimativa; linhas ou commits por pessoa geram volume em vez de valor.

**Normalização do desvio.** Processo gradual pelo qual prática inaceitável passa a ser aceita: o atalho que não causou dano vira rotina (institucionalização, socialização, racionalização). Cada passo é pequeno; a ausência de acidente é lida como prova de segurança. Equivalente a "deriva para a falha": resultado de comportamento adaptativo local sob pressão de metas e recursos, não de plano ou má-fé. Em software: desligar teste instável, pular revisão "só desta vez", alerta ignorado, rollback manual sem registro, "sempre foi assim".

**Informação filtrada subindo a hierarquia.** Achados sobre fraquezas do sistema são suavizados a cada nível; confrontar colegas é percebido como difícil ou impossível por medo de retaliação e descrença de que adiantará. É o mecanismo comum entre cultura patológica e normalização do desvio.

**Esgotamento e ritmo sustentável.** Hora extra crônica, prazo imposto e ausência de folga degradam qualidade, aumentam rotatividade e reduzem a capacidade de reagir. Folga (slack) é investimento: tempo para melhoria, aprendizado e absorver o imprevisto. Satisfação no trabalho prediz desempenho organizacional; trabalho significativo, ferramentas adequadas e tempo para melhoria sustentam o ciclo de melhor entrega. Satisfação não se infere de dados de sistema: pergunta-se. Relutância em responder com honestidade é, em si, sinal.

**Prática e cultura se reforçam.** Mudança de comportamento precede mudança de crença: práticas que tornam feedback rápido e falha barata (entrega pequena e frequente, automação de testes, revisão como colaboração, responsabilidade pelo código em produção) criam as condições observáveis de confiança, e a cultura mais aberta sustenta essas práticas. Cultura não é problema só de processo ou tecnologia, nem só do time local: exige patrocínio da liderança.

## Regras

1. **DEVE** tratar a cultura como propriedade de sistema que se projeta e mede, não como valor declarado. Porque: cultura se manifesta no que acontece com quem traz má notícia, não em slides.
2. **DEVE** responder a falha com investigação do sistema (o que tornou o erro possível e plausível), não com busca de culpado individual. Porque: punição ensina a esconder, e a informação que protege o sistema deixa de fluir. Detalhe de aprendizado pós-incidente: ver [observabilidade e operação](../observabilidade-e-operacao/).
3. **DEVE** recompensar quem traz má notícia cedo, discorda tecnicamente ou admite erro. Porque: mensageiro punido corta o canal de informação do qual todas as outras decisões dependem.
4. **DEVE** que líderes modelem vulnerabilidade: admitir falibilidade, perguntar, pedir crítica ao próprio trabalho, agradecer discordância. Porque: segurança psicológica nasce do comportamento observável de quem tem poder.
5. **DEVE** (líder) agir em três frentes: enquadrar o trabalho como problema de aprendizagem com incerteza e interdependência; convidar participação ativa e específica; responder produtivamente (agradecer, reconhecer o aporte, tratar o erro como dado, sancionar só violação deliberada ou negligência reincidente). Porque: a primeira reação a uma fala arriscada calibra a segurança de todos os que viram.
6. **DEVE** combinar segurança psicológica com padrões exigentes e metas claras. Porque: segurança sem exigência gera zona de conforto; exigência sem segurança gera ansiedade e ocultação.
7. **DEVE** tratar toda métrica como indicador de diagnóstico, não como meta individual ou instrumento de ranking/bônus. Porque: indicador usado para premiar ou punir é manipulado ou otimizado em detrimento do objetivo (Goodhart/Campbell).
8. **DEVERIA** usar conjunto de métricas contrabalançadas (ex.: velocidade com estabilidade, volume com qualidade, resultado com satisfação), acrescido de avaliação qualitativa e julgamento de engenharia. Porque: manipular várias dimensões ao mesmo tempo é mais difícil e o ponto cego de uma é coberto por outra.
9. **DEVERIA** revisar periodicamente métricas e metas e aposentar as que perderam relação com o objetivo. Porque: métrica fixa por muito tempo vira alvo e o contexto muda.
10. **DEVE** definir metas em resultado e contexto (problema do cliente, risco a reduzir), deixando ao time a escolha do como. Porque: autonomia sobre meios aumenta desempenho e aprendizado; meta que dita meios cria conformidade sem compreensão.
11. **DEVERIA** dar ao time autonomia sobre ferramentas e práticas locais, com recursos técnicos, orçamento de aprendizado e acesso necessários. Porque: times que escolhem as próprias ferramentas tendem a entregar melhor, e privá-las de recursos é padrão de fracasso comum.
12. **DEVE** reservar capacidade explícita para melhoria, redução de dívida e aprendizado (folga planejada, não "se sobrar tempo"). Porque: sem folga, toda surpresa vira hora extra e a melhoria nunca ocorre.
13. **EVITAR** hora extra recorrente e prazo imposto como mecanismo de gestão. Porque: aumenta defeitos, rotatividade e erosão de confiança; ganho de curto prazo é pago depois.
14. **EVITAR** competição interna entre membros ou times (ranking individual, bônus relativo) em trabalho que exige colaboração. Porque: inibe a transferência de conhecimento e a ajuda mútua que sustentam times saudáveis.
15. **DEVE** tratar exceções de processo como dívida visível: toda exceção (pular revisão, desabilitar teste, ignorar alerta) tem dono, motivo registrado e prazo para reverter. Porque: desvio sem registro vira norma por inércia.
16. **DEVERIA** manter "inquietação crônica": reconhecer que sistemas operam degradados, que ausência de acidente não prova segurança, e perguntar periodicamente "o que estamos tolerando que antes não toleraríamos?". Porque: é a defesa contra a deriva gradual.
17. **DEVE** medir cultura e satisfação por pesquisa periódica anônima, publicada só para recortes com pelo menos 5 respostas (time menor é agregado ao grupo acima; ver [medição, regra 7](./13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor.md)), e agir sobre os resultados de forma visível. Porque: percepção não se obtém de telemetria; pesquisa sem consequência destrói a confiança no próprio instrumento.
18. **DEVE** garantir patrocínio da liderança sênior e tratar cultura além do time local. Porque: o time não consegue ser mais seguro que o ambiente que pune seus líderes por transparência.
19. **DEVERIA** mudar cultura começando por comportamentos e práticas concretas (feedback rápido, responsabilidade compartilhada por produção, experimentação com tempo dedicado, reconhecimento de trabalho de melhoria). Porque: crença segue comportamento, não o contrário.
20. **EVITAR** tratar segurança psicológica como "ausência de conflito". Porque: times seguros discordam mais e melhor; o objetivo é conflito de ideias sem custo interpessoal.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Time esconde problemas, surpresas aparecem tarde | Diagnosticar fluxo de informação (pesquisa de 6 itens + conversas individuais); verificar o que ocorreu com o último portador de má notícia | Manter pesquisa periódica e monitorar tendência |
| Líder quer meta numérica por pessoa | Substituir por meta de time em resultado, com métricas de contrapeso e uso apenas diagnóstico | Se for inevitável, limitar a metas de equipe, revisar trimestralmente e auditar manipulação |
| Métrica melhorou mas o resultado real não | Suspeitar de Goodhart: investigar como o número foi obtido; trocar ou combinar a métrica | Manter, com revisão agendada |
| Incidente ocorreu | Investigar condições do sistema, tornar a conversa segura e registrar ações | Se houve violação deliberada ou negligência reincidente, tratar à parte, com critérios conhecidos antecipadamente |
| Alerta, teste ou etapa de revisão foi desligado "temporariamente" | Registrar exceção com dono e prazo; reverter ou formalizar como decisão | Sem registro, tratar como normalização do desvio e abrir ação |
| Time tem hora extra recorrente | Reduzir escopo, aumentar capacidade ou renegociar prazo; investigar causa-raiz da demanda | Se for pico pontual, limitar a duração, registrar as horas e pagar ou compensar conforme a lei e o acordo coletivo locais; ser voluntário não dispensa isso. No Brasil, em regra: até 2 horas extras por dia, adicional de pelo menos 50% ou compensação acordada, e 11 horas de descanso entre jornadas (CLT, arts. 59 e 66) |
| Discordância técnica sendo suprimida em reuniões | Pedir crítica por escrito antes da reunião, convidar a pessoa mais júnior a falar primeiro, líder fala por último | Manter formato, com retrospectiva sobre quem falou |
| Time tem alta segurança mas baixo desempenho | Elevar clareza de metas e padrões, tornar o desempenho visível, desafiar | Manter e proteger o que funciona |
| Time tem baixa segurança e padrões altos | Priorizar reparo de segurança (resposta ao erro, reconhecimento) antes de elevar mais a pressão | Se ambos baixos, reconstruir significado e clareza de propósito |
| Promoção/reconhecimento só premia herói que apaga incêndio | Reconhecer prevenção, melhoria de processo e trabalho de manutenção | Ajustar critérios de carreira em ciclo seguinte |

> Nota (posição minoritária): parte da literatura sustenta que segurança psicológica é construto de nível organizacional ou de relação com o líder, não "traço do time", e que seus efeitos variam por contexto e tarefa. Adota-se aqui a posição dominante (nível de time, fortemente moldada pelo comportamento do líder), mas medir em vários níveis e não presumir que um time seguro implica organização segura. Outra ressalva: a ligação entre cultura e desempenho vem de pesquisas por questionário (percepção), com limites de causalidade.

> Nota (posição minoritária): uma corrente defende que, diante de Goodhart, a única saída é abandonar métricas e confiar no julgamento de engenharia. A posição dominante é manter poucas métricas contrabalançadas, usadas como diagnóstico e com revisão, mais avaliação qualitativa.

## Checklist

**Ao planejar**

- [ ] Definir como o time recebe más notícias e como a liderança reage (ritual, canal, tempo de resposta).
- [ ] Escolher métricas como diagnóstico, em conjunto contrabalançado; declarar explicitamente que não entram em avaliação individual.
- [ ] Reservar capacidade fixa para melhoria e imprevistos no planejamento de ciclo.
- [ ] Definir metas em resultado/contexto, com autonomia de meios.
- [ ] Definir o processo de registro de exceções (dono, motivo, prazo).
- [ ] Planejar pesquisa periódica anônima de cultura e satisfação e quem age sobre ela.
- [ ] Garantir patrocínio da liderança sênior para mudanças culturais.

**Ao revisar**

- [ ] O último portador de má notícia foi reconhecido ou penalizado? O que o time aprendeu com isso?
- [ ] Houve falha tratada com "quem errou" em vez de "o que permitiu"?
- [ ] Alguma métrica melhorou sem melhora no resultado real (sinal de Goodhart)?
- [ ] Há exceções de processo sem dono ou vencidas? Alertas, testes ou revisões desativados?
- [ ] Há hora extra recorrente, rotatividade crescente ou sinais de esgotamento (cinismo, ausências, queda de qualidade, silêncio em reuniões)?
- [ ] Discordâncias técnicas aparecem em reunião ou só em corredores?
- [ ] Quem fala primeiro e quem fala menos nas decisões? Líder fala por último?
- [ ] Trabalho de prevenção e melhoria é reconhecido em avaliação e promoção?
- [ ] Os resultados da última pesquisa geraram ação visível?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Ninguém reporta erros; taxa de incidentes "excelente" e surpresas frequentes | Tratar o silêncio como dado: baixar o custo de relatar, reconhecer relatos, medir segurança por pesquisa |
| Culpa individual em retrospectivas ("a pessoa X esqueceu") | Reformular para condições: o que tornou o erro fácil e não detectado |
| Ranking de pessoas por commits, linhas, tickets ou pontos | Remover; usar métricas de time como diagnóstico e avaliação qualitativa de contribuição |
| Meta de cobertura ou de bugs fechados imposta | Medir qualidade por vários sinais (defeitos escapados, tempo de restauração) e revisar testes por julgamento |
| "Herói" que salva o projeto é promovido; quem preveniu o incêndio é invisível | Reconhecer prevenção; ajustar critérios de carreira |
| Atalho "temporário" que dura meses | Registro de exceção com prazo; revisão periódica de exceções |
| Mensagens ruins suavizadas a cada nível hierárquico | Canais diretos (painéis compartilhados, relatórios sem filtro), liderança visitando o trabalho real |
| Hora extra como regra de fim de ciclo | Reduzir escopo, replanejar, tratar como falha de planejamento e não de esforço |
| Pesquisa de clima sem devolutiva | Publicar resultados, escolher 1 a 3 ações e reportar progresso |
| Reunião em que a pessoa sênior fala primeiro e todos concordam | Fala invertida, crítica escrita prévia, advogado do diabo rotativo |
| Segurança psicológica confundida com ausência de crítica | Esclarecer que se busca crítica de ideias sem punição de pessoas; manter padrões altos |
| Reorganizações e mudanças culturais anunciadas sem tempo para adaptação | Reservar tempo e recursos; mudar práticas concretas primeiro |
| Autonomia declarada, mas ferramentas e acessos negados | Dar recursos e orçamento junto com a autonomia |
| Competição interna entre times por orçamento ou ranking | Metas compartilhadas; incentivos para ponte e colaboração |

## Exemplo agnóstico

Registro de exceção de processo (impede normalização do desvio) e regra de leitura de métrica de contrapeso, em pseudocódigo:

```
excecao {
  id, processo_violado, motivo, dono, criada_em, prazo_reversao, status
}

ao_desativar(controle, motivo, dono, prazo):
    se prazo > LIMITE_MAXIMO (ex.: 30 dias):
        recusar("exceção longa vira decisão: abrir registro de decisão")
    registrar(excecao)
    notificar(time)

rotina_semanal():
    para cada excecao com status = aberta:
        se hoje > prazo_reversao:
            escalar(dono, lideranca_do_time)
            marcar_como_desvio_vencido

diagnostico_de_metrica(time):
    # nunca olhar uma métrica isolada
    par = [(velocidade, estabilidade), (volume_entregue, defeitos_escapados),
           (resultado_de_negocio, satisfacao_do_time)]
    para cada (a, b) em par:
        se a melhora e b piora:
            alertar("possível otimização do número em detrimento do objetivo")
    # uso: conversa de diagnóstico; proibido: bônus ou ranking individual
```

Pesquisa de cultura (seis afirmações, escala de 1 a 7, anônima, média por time só com 5 respostas ou mais, senão agregada ao grupo acima; tendência trimestral):

```
1. Informação é buscada ativamente.
2. Mensageiros não são punidos quando trazem más notícias.
3. Responsabilidades são compartilhadas.
4. Colaboração entre funções é incentivada e recompensada.
5. Falhas levam a perguntas sobre o sistema, não à busca de culpados.
6. Ideias novas são bem-vindas.
```

## Referências

**Livros**

- DeMarco, T.; Lister, T., *Peopleware: Productive Projects and Teams*, visão geral e tópicos (problemas sociológicos antes de tecnológicos, coesão de time, fluxo, rotatividade, "teamicide") — https://en.wikipedia.org/wiki/Peopleware:_Productive_Projects_and_Teams — embasa: tese de que os problemas dominantes são sociais; trechos sobre hora extra, competição interna e folga são citados por conhecimento consolidado, capítulos "Teamicide" e "Teamicide Revisited" (não aberto: citado por conhecimento consolidado; confirmação parcial por resenhas secundárias).
- Forsgren, N.; Humble, J.; Kim, G., *Accelerate*, cap. 3 "Measuring and Changing Culture" — texto do livro não aberto (página da editora retornou acesso negado) — embasa: escolha da tipologia de Westrum por ser mensurável e preditiva (não aberto: citado por conhecimento consolidado; confirmado pelo site de pesquisa listado abaixo).
- Edmondson, A. C., *The Fearless Organization*, caps. sobre liderança e zona de aprendizagem — texto não aberto; página oficial do livro/escala sem detalhe (não aberto: citado por conhecimento consolidado; ideias de segurança psicológica confirmadas pelo artigo de Edmondson 1999 e pela fonte de pesquisa abaixo).
- Dekker, S., *The Field Guide to Understanding 'Human Error'*, capítulos sobre "olhar para dentro da organização" e deriva para a falha — texto não aberto (acesso negado) (não aberto: citado por conhecimento consolidado; confirmado pelo artigo de Banja abaixo quanto à normalização do desvio).

**Artigos/papers**

- Banja, J., "The normalization of deviance in healthcare delivery", *Business Horizons*, 2010 — https://pmc.ncbi.nlm.nih.gov/articles/2821100 — embasa: normalização do desvio (institucionalização, socialização, racionalização), filtragem de informação na hierarquia, medo de falar, resposta não punitiva e vigilância.
- Westrum, R., "A typology of organisational cultures", *Quality & Safety in Health Care*, 2004 — página do periódico retornou acesso negado (não aberto: citado por conhecimento consolidado; tabela da tipologia confirmada pelo site de pesquisa listado abaixo).
- Edmondson, A. C., "Psychological Safety and Learning Behavior in Work Teams", *Administrative Science Quarterly* 44(2), 1999 — PDF obtido mas ilegível para extração; resumo conferido por resultados de busca (não aberto: citado por conhecimento consolidado; conclusões: construto de segurança psicológica, aprendizagem como mediadora).

**Blogs**

- Wayne, H., "Goodhart's Law in Software Engineering" — https://buttondown.com/hillelwayne/archive/goodharts-law-in-software-engineering — embasa: versões fraca e forte da lei, exemplos (cobertura, complexidade, benchmarks), limites das métricas e uso de julgamento de engenharia.

**Sites/guias de referência**

- DORA, "Generative organizational culture" — https://dora.dev/capabilities/generative-organizational-culture/ — embasa: tabela de Westrum, questionário de seis itens, relação com desempenho, melhoria por mudança de comportamento e armadilhas.
- Brasil, Consolidação das Leis do Trabalho (Decreto-Lei 5.452/1943, texto compilado) — https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm — embasa: limite e pagamento de horas extras, compensação (art. 59) e descanso entre jornadas (art. 66). Há categorias e acordos com regra própria: confirme com o jurídico.
- DORA, "Job satisfaction" — https://dora.dev/capabilities/job-satisfaction/ — embasa: satisfação prediz desempenho organizacional, escolha de ferramentas pelo time, tempo para melhoria e adaptação, medição por pergunta direta.
- Nielsen Norman Group, "Campbell's Law" — https://www.nngroup.com/articles/campbells-law/ — embasa: métrica ponderada em decisões é manipulada, exemplos de distorção e mitigação por métricas combinadas e dados qualitativos.
