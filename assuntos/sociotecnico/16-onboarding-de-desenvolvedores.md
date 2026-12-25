---
assunto: sociotecnico
topico: onboarding-de-desenvolvedores
resumo: "Como levar uma pessoa nova, ou um time que herda um sistema, a contribuir com segurança: marcos, pré-onboarding, primeira tarefa, mentoria, documentação mínima, legado e medição."
quando_ler: "ao desenhar ou revisar o processo de entrada de pessoas em um time, ao herdar um sistema pouco documentado, ou ao definir métricas de ramp-up"
relacionados: [sociotecnico/13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor, sociotecnico/14-ciclos-de-feedback-rapido, sociotecnico/15-ambiente-de-desenvolvimento-local, sociotecnico/17-distribuicao-de-conhecimento-em-times, sociotecnico/04-carga-cognitiva-de-times, sociotecnico/11-cultura-de-engenharia-e-seguranca-psicologica, decisoes-e-documentacao, identidade-e-acesso]
---
# Onboarding de desenvolvedores

## Conceitos
**Onboarding** é o processo, com dono definido, que leva uma pessoa (ou um time inteiro que herda um sistema) do primeiro contato até a contribuição autônoma e segura. É um processo de negócio de ponta a ponta, não uma tarefa administrativa: atravessa RH, TI, segurança, produto e o time técnico, e falha nas costuras entre eles.

**Experiência do desenvolvedor aplicada à entrada.** O recém-chegado é o teste mais honesto do sistema sociotécnico: ele expõe, de uma vez, ambiente local frágil, feedback lento, documentação velha, acesso burocrático e conhecimento que só existe na cabeça de alguém. Cada atrito que a pessoa nova sente é custo que os veteranos já pagam e deixaram de notar. Por isso o onboarding é ao mesmo tempo um processo de integração e um instrumento de diagnóstico (ver [medição da experiência](./13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor.md), [feedback rápido](./14-ciclos-de-feedback-rapido.md) e [ambiente local](./15-ambiente-de-desenvolvimento-local.md)).

**Marcos de ramp-up** (o que se mede):

- **Tempo até o primeiro commit/mudança em produção**: verificação de encanamento (acesso, ambiente, pipeline), não sinal de produtividade.
- **Tempo até o primeiro PR integrado**: referência de mercado em torno de 11 dias na mediana, 3 dias no melhor decil.
- **Tempo até o 10º PR integrado**: referência em torno de 50 dias na mediana, 28 no melhor decil. Mede constância, não uma tarefa inicial isolada.
- **Tempo até a primeira mudança independente e não trivial**: o sinal mais útil, acompanhado como distribuição.
- **Tempo até operar sozinho** (plantão, suporte), quando o papel exige.
- **Percepção de ramp-up** em pesquisa (por volta de 90 dias) e **retenção** em 3–6 meses e 1 ano, indicadores defasados.

**Dois tempos distintos.** Contribuir com segurança (semanas) difere de dominar o sistema (meses; uma grande empresa de software declara que o ramp-up pleno leva cerca de seis meses). O onboarding deve garantir o primeiro rapidamente e tornar o segundo um processo de aprendizado contínuo, com ajuda disponível sem custo social.

**Onboarding de legado.** Em um sistema herdado, documentação e testes podem descrever uma versão que não existe mais. A fonte confiável é o comportamento observado, o histórico de mudanças e as pessoas que ainda lembram. O objetivo muda de "entender tudo" para "ganhar uma rede de segurança e um mapa mínimo suficientes para mudar algo com risco controlado".

## Regras

1. **DEVE** atribuir um dono único ao onboarding de ponta a ponta (pode ser coordenação parcial de operações ou de engenharia). Porque: sem dono, RH, TI e o time técnico não se coordenam e o recém-chegado espera por tickets.
2. **DEVE** concluir o pré-onboarding antes do primeiro dia: acessos concedidos, equipamento pronto, instruções de setup verificadas em máquina limpa, primeira tarefa delimitada e mentor informado. Porque: o primeiro dia perdido em espera define o tom e consome semanas de ramp-up em atrasos evitáveis.
3. **DEVE** fazer a pessoa integrar uma mudança real, mesmo trivial, até o fim da primeira semana (idealmente nos primeiros dias), passando pelo caminho completo até produção, com par ao lado. Porque: valida acesso, ambiente e pipeline e revela atritos enquanto a confusão é recente.
4. **DEVE** designar um mentor (buddy) nomeado por recém-chegado, com tempo reservado na agenda, e um canal de ajuda aberto. Porque: perguntar a quem não é seu chefe reduz o custo social de pedir ajuda e acelera a resolução.
5. **DEVE** manter o caminho de entrada documentado e executável: guia de setup, mapa dos serviços e responsáveis, glossário do domínio, como rodar testes, como implantar, como pedir ajuda. Porque: é o mínimo que evita depender da memória dos veteranos.
6. **DEVE** tornar o acesso padrão e autoatendido para o papel (conjunto de permissões por função, mínimo privilégio, concessão no dia 1), sem corrente de tickets individuais. Porque: espera por acesso é a causa mais comum e mais barata de eliminar de atraso. O mecanismo de provisionamento está em [identidade-e-acesso](../identidade-e-acesso/).
7. **DEVE** pedir que o recém-chegado corrija a documentação onde ela falhou, e que seja a primeira tarefa não codificante. Porque: ele é o único capaz de enxergar o buraco, e a correção volta para o próximo.
8. **DEVE** medir o onboarding em agregado por coorte (mediana e percentis), nunca para ranquear indivíduos. Porque: uso individual faz as pessoas esconderem dificuldades e corrompe o sinal.
9. **DEVE** medir antes de mudar o processo e comparar coortes. Porque: sem linha de base não se sabe se uma mudança ajudou.
10. **DEVERIA** escolher a primeira tarefa com: escopo pequeno, valor real, critério de aceite claro, risco baixo (reversível, atrás de testes ou de chave de funcionalidade), toque em mais de um componente do caminho de entrega e revisor definido. Porque: ensina o sistema sem custo de erro alto.
11. **DEVERIA** progredir por degraus: mudança trivial até produção (semana 1), funcionalidade pequena em par (semana 2), âncora em uma história (semanas 3–5), referência do time para uma área, como responsável principal ou secundário (por volta de 60 dias; o dono continua sendo o time, ver [06](./06-ownership-de-codigo-e-servicos.md) e [17](./17-distribuicao-de-conhecimento-em-times.md)), alguém que já integrou o próximo (por volta de 90). Porque: autonomia crescente e explícita reduz ansiedade e superaquecimento.
12. **DEVERIA** parear em trabalho real nas duas primeiras semanas, com rodízio entre pessoas, e usar revisão de código sombra (o novato revisa antes do revisor e compara). Porque: transfere conhecimento tácito e convenções que não estão escritas.
13. **DEVERIA** dar revisão cuidadosa e didática ao primeiro PR relevante. Porque: ensina convenções e infraestrutura compartilhada, e o tom define como a pessoa pedirá ajuda.
14. **DEVERIA** aplicar plantão e suporte em degraus: observar, acompanhar como copiloto por semanas, só então assumir sozinho. Porque: exposição gradual a produção protege o sistema e a pessoa.
15. **DEVERIA** coletar feedback estruturado em pontos fixos (fim da semana 1, dia 30, dia 90) e transformar achados em itens de backlog com dono. Porque: o ciclo de melhoria do processo depende de ação sobre o que foi dito.
16. **DEVERIA** mapear propriedade e dependências (responsáveis por código, histórico de mudanças, registros de revisão) antes de diagramas de arquitetura. Porque: informa quem perguntar e o que é perigoso, sem depender de diagramas desatualizados.
17. **EVITAR** o onboarding por "tour pelo repositório" e longas apresentações antes de qualquer mudança. Porque: retenção é baixa sem prática, e não revela se a pessoa entendeu.
18. **EVITAR** deixar a pessoa descobrir sozinha ambiente, acessos e processos. Porque: custo individual vira custo de equipe e gera sensação de fracasso pessoal.
19. **EVITAR** primeiras tarefas fora do caminho principal (dívida sem dono, bug misterioso, refatoração ampla). Porque: o resultado ambíguo não ensina e pode ferir a confiança.
20. **EVITAR** tratar "tempo até o primeiro commit" como medida de produtividade ou meta. Porque: é um sinal de encanamento e vira alvo manipulável.

### Sistema legado ou herdado

21. **DEVE** tratar documentação e testes herdados como hipóteses a confirmar, e o comportamento observado em produção como fonte primária. Porque: ambos podem descrever versões antigas ou codificar suposições sem dono.
22. **DEVE** ganhar uma rede de segurança antes de mudar: escrever testes de caracterização (registram o comportamento atual, não o desejado) em torno do ponto a modificar. Porque: sem eles não há como saber se a mudança preservou o que o sistema fazia.
23. **DEVERIA** localizar costuras (seams): pontos em que o comportamento pode ser substituído sem editar o código naquele ponto, para isolar dependências lentas ou perigosas e permitir teste. Porque: resolve o dilema de precisar de testes para mudar e de mudar para criar testes.
24. **DEVERIA** ler o histórico de mudanças e a discussão de revisão da mudança que introduziu uma condição confusa. Porque: é o registro mais durável da intenção.
25. **DEVERIA**, quando um time inteiro herda o sistema, começar por: inventário de operação (alertas, plantão, implantação), mapa de dependências e dados, lista do que ninguém sabe explicar, e uma primeira mudança pequena entregue ponta a ponta antes de qualquer reescrita. Porque: ganha confiança operacional e expõe o risco real antes de comprometer o planejamento.
26. **DEVERIA** registrar cada descoberta no formato mais próximo do código (comentário do porquê, teste, registro de decisão) e não em documento isolado. Porque: o que mora ao lado do código envelhece junto com ele (formatos em [decisoes-e-documentacao](../decisoes-e-documentacao/)).
27. **EVITAR** reescrever para "entender". Porque: reescrita é aposta de alto custo e a compreensão vem mais barata de testes de caracterização e mudanças pequenas.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Time contrata poucas pessoas por ano | Mentor + guia vivo + primeira tarefa preparada; coordenação informal bastando | Com ondas de contratação, coorte com programa estruturado e coordenador dedicado |
| Contratações em lote (3+ pessoas) | Coorte: sessão comum de contexto, canal compartilhado, pareamento cruzado | Individual com mentor |
| Primeira semana sem produção acessível | Entregar ao ambiente mais próximo de produção que exista e registrar o gap como achado | Entregar mudança trivial em produção com par |
| Ambiente local leva mais de um dia para ficar de pé | Tratar como defeito de plataforma com dono; ambiente pronto e verificado como pré-requisito | Aceitar apenas se houver ambiente remoto equivalente |
| Papel exige plantão | Observador, depois copiloto por semanas, depois sozinho | Sem plantão: omitir a etapa |
| Sistema herdado sem testes | Testes de caracterização no ponto de mudança + costura | Com boa cobertura: tarefas normais com revisão sombra |
| Documentação existe mas desconfiada | Validar em máquina limpa e corrigir como tarefa inicial | Inexistente: criar do zero o mínimo de entrada (item 5) |
| Pessoa sênior vinda de fora | Mesmo caminho, mais rápido: foco em domínio e convenções locais, não em habilidade | Júnior: mais pareamento, escopo menor, degraus mais curtos |
| Tempo até 10º PR alto, mas primeiro PR rápido | Investigar clareza das tarefas, revisão lenta, falta de ajuda | Ambos altos: atacar acesso, ambiente e pipeline primeiro |
| Métricas boas, retenção ruim | Investigar cultura, gestão e segurança psicológica ([11](./11-cultura-de-engenharia-e-seguranca-psicologica.md)) | Retenção boa e métricas ruins: foco em processo |
| Onboarding depende de poucos veteranos | Distribuir o ensino e registrar conhecimento ([17](./17-distribuicao-de-conhecimento-em-times.md)) | Se há muitos mentores treinados: manter rodízio |

> Nota (posição minoritária): algumas organizações argumentam que o plano de 30/60/90 dias padronizado engessa pessoas de perfis distintos e preferem metas negociadas individualmente. A posição dominante, adotada aqui, é manter marcos padrão como referência de diagnóstico e permitir ajuste por papel e senioridade.

> Nota (posição minoritária): há quem trate o tempo até o primeiro commit como o indicador-chave. Fontes mais cuidadosas o rebaixam a verificação de encanamento e preferem tempo até o 10º PR ou até a primeira mudança independente não trivial.

> Limite de aplicação: os valores de referência de mercado (mediana de 11 dias para o primeiro PR e de 50 dias para o 10º) vêm de dados de um fornecedor de medição e variam por tipo de papel e empresa. Use-os como ordem de grandeza e compare principalmente com a própria linha de base.

## Checklist
**Ao planejar**

- [ ] Dono do onboarding de ponta a ponta nomeado.
- [ ] Acessos do papel concedidos antes do dia 1 (conjunto padrão, autoatendido).
- [ ] Equipamento e credenciais (incluindo segundo fator) funcionando no dia 1.
- [ ] Guia de setup testado em máquina limpa antes da chegada.
- [ ] Primeira tarefa delimitada, com critério de aceite, revisor e par definidos.
- [ ] Mentor nomeado, avisado e com tempo reservado.
- [ ] Canal de ajuda e ponto de contato único criados.
- [ ] Mapa do sistema: serviços, responsáveis, dependências, glossário.
- [ ] Marcos de ramp-up definidos por papel (dia 1, 3, semana 2, 30, 60, 90).
- [ ] Linha de base medida e métricas por coorte configuradas (primeiro PR, 10º PR, percepção de ramp-up).
- [ ] Pesquisas de feedback agendadas (semana 1, dia 30, dia 90).
- [ ] Para sistema herdado: inventário de operação, lista de incógnitas e plano da primeira mudança.

**Ao revisar**

- [ ] Alguém ficou parado esperando acesso? Quanto tempo?
- [ ] A primeira mudança chegou a produção (ou equivalente) dentro da meta?
- [ ] O guia de setup funcionou sem ajuda? Quais passos falharam?
- [ ] A pessoa corrigiu pelo menos um trecho de documentação?
- [ ] Os achados da coorte viraram itens de backlog com dono e prazo?
- [ ] As métricas foram lidas em agregado e comparadas com a linha de base?
- [ ] Perguntas do tipo "onde fica X" diminuíram até o dia 30?
- [ ] Quem se onboardou já ajudou a integrar o próximo?
- [ ] Mentores têm carga razoável e rodízio?
- [ ] Revisão do primeiro PR foi didática e rápida?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Dias de espera por acesso; vários tickets abertos pelo novato | Conjunto de acesso por papel concedido antes do dia 1; métrica de tickets de acesso |
| Ninguém sabe quem cuida do onboarding | Nomear dono e registrar o processo |
| Tarefas distribuídas em trilhas individuais isoladas, sem pareamento | Pareamento em trabalho real, rodízio, tarefas com revisão compartilhada |
| Guia de setup obsoleto; cada pessoa tem um truque próprio | Verificar o guia em máquina limpa a cada coorte; ambiente automatizado e versionado |
| Primeira semana inteira de apresentações, sem mudança alguma | Primeira mudança real até o fim da semana 1 |
| Primeira tarefa é a dívida técnica mais antiga e obscura | Tarefa pequena, valiosa, com critério de aceite e rede de segurança |
| Veteranos respondem "já tentamos isso" a toda sugestão | Combinar espaço explícito para observações do novato; registrar tentativas anteriores como decisões |
| Métricas individuais usadas para comparar novatos | Reportar só agregados por coorte; restringir acesso a dados individuais |
| Time ao herdar legado começa por reescrita ou por diagrama novo | Testes de caracterização, costuras, mudança pequena ponta a ponta |
| Conhecimento em chat privado e na cabeça de uma pessoa | Registrar no repositório e em decisões; rodízio de mentores |
| Pessoa nova fica em silêncio por semanas | Ponto de contato regular, mentor fora da cadeia de gestão, canal aberto |
| Onboarding "papeando as rachaduras": remendos sem corrigir a causa | Registrar achados com dono e corrigir a causa (documentação, ambiente, arquitetura) |
| Plantão sozinho logo nas primeiras semanas | Observador, copiloto por semanas, depois solo |

## Exemplo agnóstico
Plano de entrada para um desenvolvedor de serviço de backend (valores de referência, ajustáveis).

```text
PRE-ONBOARDING
  D-5: guia_setup verificado em maquina_limpa   -> responsavel: dono_onboarding
  D-3: acessos(papel=dev_backend) concedidos    -> automatico, sem ticket individual
  D-1: primeira_tarefa escopada; mentor informado; revisor definido

D1   equipamento + credenciais + 2o fator ok
D2   ambiente_local rodando; testes verdes; contexto de negocio
D3-5 mudanca trivial real, em par, ate producao   (marco: encanamento ok)
S2   funcionalidade pequena, em par; revisao sombra de PR
S3-5 ancora em uma historia; primeira revisao feita em PR de outra pessoa
D30  conversa de feedback; "onde fica X?" cai; primeira mudanca independente nao trivial
D60  referencia do time para uma area, com um segundo responsavel; 10o PR integrado (referencia)
D90  pesquisa de percepcao; ja ajudou a integrar o proximo

MEDICAO (por coorte, agregada)
  tempo_ate_primeiro_PR       = data(PR_1_integrado)  - data_inicio
  tempo_ate_decimo_PR         = data(PR_10_integrado) - data_inicio
  tempo_ate_mudanca_independente
  percepcao_rampup(1..10)     = pesquisa aos 90 dias
  tickets_de_acesso, tempo_de_resolucao
  excluir papeis sem contribuicao via PR (gestao, operacao)

LOOP DE MELHORIA
  a cada coorte:
    para cada atrito reportado: criar item_backlog(dono, prazo)
    corrigir guia_setup / acessos / ambiente
    comparar mediana e percentis com a coorte anterior
```

Onboarding em legado (primeira mudança):

```text
1. localizar ponto_de_mudanca
2. identificar costura (onde substituir dependencia sem editar o ponto)
3. escrever teste_de_caracterizacao: chamar, observar saida real, afirmar a saida observada
4. fazer a mudanca pequena sob essa rede
5. registrar o que foi descoberto ao lado do codigo (comentario de porque, teste, decisao)
```

## Referências
**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 3 (Knowledge Sharing) — https://abseil.io/resources/swe-book/html/ch03.html — embasa: mentor que não é o gestor nem o tech lead, ramp-up de cerca de seis meses, revisão cuidadosa do primeiro commit, novatos corrigem a documentação de entrada.
- Michael Feathers, *Working Effectively with Legacy Code*, caps. 4 (seam model) e 13 (testes de caracterização) — https://martinfowler.com/bliki/LegacySeam.html (definição de seam, aberta) e https://www.google.com/books/feeds/volumes?q=isbn:9780131177055 (ficha do livro, aberta) — embasa: costuras, testes de caracterização e o dilema do legado (texto integral do livro não aberto: capítulos citados por conhecimento consolidado, confirmados pelas fontes abertas acima e pelas demais seções).

**Artigos/papers**

- Sem artigo acadêmico aberto para este tópico.

**Blogs**

- Martin Fowler (org.), *Bottlenecks of Scaleups #06: Onboarding* — https://www.martinfowler.com/articles/bottlenecks-of-scaleups/06-onboarding.html — embasa: métricas (primeiro commit em produção, 10º commit valioso, tempo até operar sozinho), marcos por semana, causas de lentidão, buddy, acesso autoatendido, plantão gradual, antipadrões, dono único.
- Martin Fowler, *Legacy Seam* — https://martinfowler.com/bliki/LegacySeam.html — embasa: definição e uso de costuras.

**Sites/guias de referência**

- DX, *Onboarding metrics* — https://docs.getdx.com/onboarding/ — embasa: definição de tempo até o 1º e 10º PR, referências de mercado, percepção de ramp-up, boas práticas de medição por coorte, exclusão de papéis fora de PR.
- Sourcegraph, *Developer Onboarding* — https://sourcegraph.com/blog/developer-onboarding — embasa: checklist com pré-onboarding, escolha da primeira tarefa, mapa de propriedade antes de diagramas, histórico como fonte em legado, métricas por distribuição.
