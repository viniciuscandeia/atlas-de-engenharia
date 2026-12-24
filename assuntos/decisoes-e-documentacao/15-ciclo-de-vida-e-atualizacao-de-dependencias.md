---
assunto: decisoes-e-documentacao
topico: ciclo-de-vida-e-atualizacao-de-dependencias
resumo: "Como manter dependências, linguagens e plataformas atualizadas por anos: intervalos versus fixação, arquivo de trava, política e cadência de atualização, automação, defasagem, fim de suporte e dependências abandonadas."
quando_ler: "ao definir a política de atualização de um repositório ou organização, ao configurar automação de atualizações, ao planejar a saída de uma versão em fim de suporte ou ao decidir o que fazer com uma dependência abandonada"
relacionados: [decisoes-e-documentacao/14-criterios-de-escolha-de-dependencias, decisoes-e-documentacao/12-gestao-de-debito-tecnico, decisoes-e-documentacao/16-licencas-de-codigo-aberto, decisoes-e-documentacao/18-dependencia-de-fornecedor-e-estrategia-de-saida, decisoes-e-documentacao/08-arquitetura-evolutiva, decisoes-e-documentacao/09-fitness-functions, seguranca-por-design, entrega-continua, apis-e-contratos, testes-e-qualidade]
---
# Ciclo de vida e atualização de dependências

## Conceitos

**Dependência** é todo código que o sistema usa e que outra parte evolui: bibliotecas diretas, bibliotecas transitivas, a linguagem e seu ambiente de execução, frameworks, imagens-base, sistema operacional, bancos e serviços gerenciados. Escolher a dependência é decisão pontual ([14-criterios-de-escolha-de-dependencias](./14-criterios-de-escolha-de-dependencias.md)). Mantê-la é custo recorrente e sem data final: cada dependência é um compromisso de manutenção que dura enquanto o sistema durar.

**Por que atualizar.** A premissa "se funciona, não mexa" falha por três motivos. (1) Correções, inclusive de segurança, só chegam nas versões novas; versões antigas deixam de recebê-las. (2) O custo de uma atualização cresce de forma superlinear com a distância: um salto grande acumula mudanças incompatíveis que interagem entre si e impedem localizar a causa de uma falha. (3) A dependência vira bloqueio: quando surge uma urgência, não há como atualizar rápido porque o caminho nunca foi percorrido. Pesquisa empírica associa dependências defasadas a maior presença de vulnerabilidades conhecidas (ver Referências).

**Declaração versus resolução.**

- **Manifesto**: o que o projeto *declara* aceitar (versão exata, intervalo, ou piso mínimo).
- **Arquivo de trava (lockfile)**: o que foi *resolvido* de fato, incluindo transitivas, geralmente com somas de verificação. Torna a construção reproduzível.
- **Fixação (pinning)**: declarar versão exata no manifesto. Combina com arquivo de trava, não o substitui, porque a fixação cobre só dependências diretas.

**Aplicação versus biblioteca.** Uma *aplicação* é o ponto final da cadeia: ninguém depende dela, e ela deve construir exatamente o que foi testado. Uma *biblioteca* é consumida por outros: se fixar versão exata, força todos os consumidores a aceitar exatamente essa versão, o que gera conflitos e cópias duplicadas.

**Versionamento semântico (semver)** é um contrato de rotulagem: maior (incompatível), menor (compatível, com funcionalidade nova), correção (compatível). Na prática é uma *estimativa humana*, não garantia. Duas falhas conhecidas: *excesso de restrição* (um salto de versão maior por uma mudança que não afeta o seu uso bloqueia atualizações que funcionariam) e *excesso de promessa* (uma correção "compatível" quebra quem dependia de comportamento observável). A Lei de Hyrum explica a segunda: com usuários suficientes, todo comportamento observável passa a ser dependência de alguém, independente do contrato escrito. Pesquisa de campo mostra que quebras de compatibilidade são frequentemente intencionais (novas funcionalidades, simplificação da interface, manutenibilidade) e muitas vezes sem aviso de depreciação prévia. Versões `0.y.z` não prometem estabilidade alguma.

**Dependência em diamante.** A depende de B e C; B e C dependem de versões incompatíveis de D. O projeto não consegue satisfazer ambos. Também ocorre com requisitos de plataforma (versão da linguagem ou do compilador). Resolver versões em geral é problema computacionalmente difícil quando há intervalos arbitrários; por isso falhas de resolução aparecem como "inferno de dependências". Estratégias de resolução:

- **Versão mais nova que satisfaz** (a comum): produz combinações que ninguém testou.
- **Seleção de versão mínima**: escolhe a mais antiga que satisfaz todos os pisos declarados. O piso reflete o que o autor testou; a construção é determinística só com o manifesto, e lançar versão nova não altera construções existentes. Atualização é ato explícito. Funciona como catraca: o maior piso exigido por qualquer módulo prevalece.
- **Isolamento de versões** (cada consumidor com sua cópia): só funciona se os tipos da dependência não cruzam as fronteiras entre componentes.

**Estratégias globais de manutenção** (classificação usada na literatura de engenharia em larga escala):

1. *Nada muda*: congelar tudo. Serve a projeto de vida curta; ao longo de anos é ilusão e não dá aviso prévio de correções críticas.
2. *Versionamento semântico com intervalos*: razoável em pequena escala; degrada conforme a rede de dependências cresce.
3. *Distribuição empacotada*: um distribuidor seleciona, corrige e testa um conjunto compatível e o entrega como unidade. O consumidor depende de um pacote, não de dezenas de bibliotecas.
4. *Viver na ponta (live at head)*: depender sempre da versão corrente; exige testes automatizados, integração contínua e provedores que testem suas mudanças contra os consumidores e ofereçam migração automatizada. A responsabilidade desloca-se para quem publica.

**Defasagem (freshness).** Distância entre a versão em uso e a versão ideal (em geral a mais recente). Medidas usuais por dependência: diferença de tempo entre as datas de lançamento (*ano-biblioteca*, soma por sistema), diferença em componentes de versão (maior/menor/correção) e número de lançamentos intermediários. Medem acúmulo de manutenção, não risco: não capturam gravidade das quebras, exposição a vulnerabilidades nem esforço real.

**Ciclo de vida de suporte.** Todo produto tem fases: desenvolvimento ativo, manutenção (só correções), suporte estendido ou de longo prazo (LTS, correções críticas por janela maior, às vezes paga) e **fim de vida (EOL)**, sem correções, inclusive de segurança. As datas são públicas e previsíveis, e a janela costuma ser mais curta que a vida do sistema que a usa.

**Dependência abandonada.** Sem lançamentos nem resposta a defeitos por período relevante, ou com mantenedor ausente. Atenção: código "pronto" e estável não é o mesmo que abandonado; o sinal é o conjunto (defeitos de segurança sem resposta, incompatibilidade com plataformas novas, mantenedores sem sucessão).

**Escopo.** Este tópico não trata de critérios de adoção ([14](./14-criterios-de-escolha-de-dependencias.md)), de resposta a vulnerabilidades e integridade/proveniência de artefatos (ver `../seguranca-por-design/`), de versionar os artefatos que o próprio sistema publica nem de descomissionar sistemas (ver `../entrega-continua/`), nem da compatibilidade das próprias APIs (ver `../apis-e-contratos/`). Licenças: [16](./16-licencas-de-codigo-aberto.md). Débito: [11](./11-debito-tecnico-conceito-e-taxonomia.md) e [12](./12-gestao-de-debito-tecnico.md).

## Regras

1. **DEVE** versionar o arquivo de trava de toda aplicação e construir a partir dele em integração contínua e em produção. Porque: sem ele, dois builds do mesmo commit podem trazer transitivas diferentes e a falha deixa de ser reproduzível.
2. **DEVE** ter política de atualização explícita e escrita para cada repositório (cadência, quem decide, o que é automático). Porque: sem política, a atualização só ocorre sob urgência, que é o pior momento para descobrir quebras.
3. **DEVE** atualizar continuamente em passos pequenos em vez de esperar saltos grandes. Porque: o custo cresce com a distância e passos pequenos isolam a causa de cada falha.
4. **DEVE** tratar testes automatizados como a rede de segurança da atualização; atualização sem teste que exercite o uso real da dependência é aposta. Porque: o rótulo de versão é estimativa, evidência de compatibilidade vem da execução. Ver `../testes-e-qualidade/`.
5. **DEVE** declarar ou ler o ciclo de vida de suporte de cada linguagem, framework, banco e plataforma em uso e registrar a data de EOL no inventário. Porque: o fim do suporte é a única data de atualização inegociável e conhecida com antecedência.
6. **DEVE** manter inventário de dependências com dono nomeado por sistema (e por componente compartilhado). Porque: sem dono, ninguém decide, e dependência vira órfã sem que ninguém perceba.
7. **DEVE** iniciar a migração de uma versão de plataforma antes do EOL com folga igual ou maior que o tempo medido da última migração equivalente. Porque: a migração é limitada por testes, aprovações e janelas de implantação, não por digitação.
8. **DEVERIA** fixar versões exatas de dependências diretas em aplicações, usando automação para propor as atualizações. Porque: cada mudança fica revisável, o retorno é simples, e o ruído é controlável por agrupamento e agendamento.
9. **DEVERIA** declarar intervalos para dependências de bibliotecas publicadas, com piso sempre, e testar contra os extremos do intervalo. Pôr teto na próxima versão maior só quando o ecossistema admite várias cópias da mesma dependência ou quando a incompatibilidade já é conhecida; em ecossistema de versão única por ambiente, testar contra a versão mais nova na integração contínua em vez de pôr teto preventivo. Porque: versão exata impõe a escolha a todos os consumidores, e teto preventivo bloqueia versões que funcionariam, criando o diamante.
10. **DEVERIA** automatizar a *proposta* de atualização (mudança pronta com testes executados), mas só automatizar a *aceitação* quando todas estas condições valerem; faltando uma, a revisão é humana. Porque: teste verde não detecta código malicioso, e a versão recém-publicada é a mais exposta (ver [segurança da cadeia de suprimentos](../seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos.md), regras 9 e 11).
    - a mudança é correção ou menor, de dependência em `1.0.0` ou acima;
    - a versão cumpriu a quarentena de idade mínima definida na política, dispensada só para correção de segurança com aviso publicado;
    - o diff do arquivo de trava foi verificado e contém apenas a versão proposta, sem transitiva nova ou alterada nem troca de origem;
    - os testes cobrem o uso da dependência e passaram.
11. **DEVERIA** ler notas de versão e o diff de dependência de maior risco antes de aceitar, e observar *novas dependências transitivas* introduzidas. Porque: toda transitiva nova amplia a superfície de confiança.
12. **DEVERIA** medir defasagem por sistema com a mesma métrica ao longo do tempo e definir limite de alerta (por exemplo, orçamento de defasagem). Porque: sem número, a degradação é invisível até a crise.
13. **DEVERIA** remover dependências não usadas. Porque: cada uma é custo de atualização e risco sem benefício.
14. **DEVERIA** manter as dependências de maior risco atrás da fronteira do fornecedor (ver [14](./14-criterios-de-escolha-de-dependencias.md), regra 5). Porque: trocar ou bifurcar torna-se mudança local.
15. **EVITAR** intervalos abertos sem teto ("qualquer versão a partir de") em aplicações. Porque: uma versão maior nova entra sem revisão e quebra a construção do dia seguinte.
16. **EVITAR** automerge fora das condições da regra 10: versões maiores, série `0.y.z`, versão em quarentena, transitiva nova ou uso sem testes. Porque: transfere o risco sem verificação.
17. **EVITAR** atualizar tudo num único salto ou numa única mudança gigante. Porque: impede bissecção da causa.
18. **EVITAR** corrigir o arquivo de trava à mão ou ignorar divergência entre manifesto e trava. Porque: o estado verdadeiro passa a ser desconhecido.
19. **EVITAR** substituir a dependência por cópia interna sem dono. Porque: a internalização transfere a manutenção ao time, que precisa assumi-la de fato (ver Decisões).
20. **EVITAR** aceitar versão de manutenção "para sempre" por haver suporte estendido pago; tratar como ponte com data final. Porque: o suporte estendido compra tempo, não elimina a migração.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Artefato é aplicação (ninguém depende dele) | Fixar versões diretas, versionar o arquivo de trava, automação propõe atualizações | — |
| Artefato é biblioteca publicada | Intervalo com piso; teto na próxima maior só se o ecossistema admite cópias múltiplas ou a incompatibilidade é conhecida; testar no piso e na versão mais nova; arquivo de trava só para desenvolvimento | — |
| Dependência tem boa cobertura de testes no seu uso e histórico estável | Cadência contínua, automerge de correções e menores que cumprem as condições da regra 10 | Revisão humana de cada atualização |
| Atualização é de versão maior | Mudança isolada, uma dependência (ou grupo estritamente acoplado) por vez, aprovação explícita, ler notas de versão | Tratar como correção ou menor, com as condições da regra 10 |
| Muitas propostas inundam o time | Agrupar atualizações de baixo risco por tipo (ex.: só correções), limitar propostas simultâneas, agendar janelas, automerge do que cumpre as condições da regra 10 | Priorizar por gravidade e por defasagem; descartar o grupo que ninguém lê |
| Dependências de um mesmo ecossistema precisam andar juntas (ex.: família de pacotes acoplados) | Agrupar em uma mudança | Separar; agrupar o que tem versões diferentes gera títulos e histórico confusos |
| Conflito em diamante entre transitivas | 1) Atualizar o elo mais antigo para versão compatível; 2) forçar versão comum só se testes cobrirem ambos; 3) isolar versões se tipos não cruzam fronteiras; 4) corrigir upstream ou bifurcar | Congelar a combinação, registrar o motivo e a data de revisão |
| Linguagem/plataforma chega ao EOL em menos de uma janela de migração | Declarar iniciativa com dono, escopo e data; subir a versão intermediária suportada | Se impossível, contratar suporte estendido com data final de saída e registrar o risco aceito |
| Linguagem/plataforma tem LTS e versão corrente | Aplicações de longa vida: seguir o LTS e migrar a cada novo LTS | Aplicações de vida curta ou com boa automação de testes: acompanhar a corrente |
| Dependência sem lançamentos, com defeitos sem resposta | Verificar sinais (segurança, compatibilidade com plataformas novas, sucessão); estável e "pronta" pode seguir | Declarar como abandonada e escolher caminho abaixo |
| Dependência abandonada e substituta madura existe | Substituir, com fronteira do fornecedor e testes de caracterização | Bifurcar |
| Abandonada, sem substituta, e uso é amplo/crítico | Bifurcar com dono e financiamento; tentar passar a manutenção ao projeto original ou a uma comunidade | — |
| Abandonada, pequena e uso restrito | Internalizar o trecho necessário (cópia com licença e atribuição preservadas) | Remover a necessidade |
| Organização com muitos repositórios | Inventário central, dono por repositório, métrica de defasagem agregada, política única com exceções registradas | — |

> Nota (posição minoritária): a abordagem "viver na ponta" (depender sempre da versão corrente de tudo, com provedores testando contra consumidores) é defendida em ambientes de repositório único de grande escala. Fora desses ambientes, a posição dominante é atualização contínua *controlada* (versões fixadas ou resolvidas, propostas automáticas, testes). A seleção de versão mínima é alternativa minoritária ao par manifesto+trava: dispensa o arquivo de trava para reprodutibilidade, mas só existe em ecossistemas que a adotam.

> Nota (posição minoritária): parte dos praticantes defende não fixar versões, para que correções de transitivas cheguem sem proposta. A posição dominante é fixar em aplicações e automatizar propostas, porque fixação vulnerável é visível e corrigível por mudança revisada. Há também a crítica de que fixar dá falsa sensação de segurança, já que a maioria dos pacotes são transitivos; por isso a fixação direta deve vir com arquivo de trava e inspeção das transitivas.

> Nota (posição minoritária): "congelar" (nada muda) é legítimo para sistemas de vida curta e isolados, se a data de desligamento estiver registrada.

## Checklist

**Ao planejar**

- [ ] O artefato é aplicação ou biblioteca? A regra de declaração (fixa ou intervalo) corresponde?
- [ ] Existe arquivo de trava versionado e usado em CI e produção?
- [ ] Há política escrita: cadência, grupos, quem aprova versões maiores, o que pode ser automerge, qual a quarentena de versões novas?
- [ ] Cada dependência relevante (e cada plataforma) tem dono e data de EOL no inventário?
- [ ] Os testes exercitam o uso real das dependências críticas, incluindo integração com o ambiente?
- [ ] Há métrica de defasagem e limite de alerta definidos?
- [ ] Há janela de capacidade reservada para atualização (porcentagem fixa do tempo do time)?
- [ ] Dependências de maior risco estão atrás da fronteira do fornecedor?
- [ ] Existe plano de saída para plataformas com EOL em até 24 meses?

**Ao revisar**

- [ ] A proposta de atualização é pequena e isolada, com testes verdes e notas de versão lidas?
- [ ] O diff do arquivo de trava foi revisado? Trouxe transitiva nova? Foi avaliada?
- [ ] A versão cumpriu a quarentena, ou é correção de segurança com aviso publicado?
- [ ] A trava e o manifesto estão coerentes; ninguém editou a trava à mão?
- [ ] Alguma dependência está sem lançamentos há mais de 12 meses com defeitos abertos?
- [ ] Alguma versão de plataforma tem EOL dentro do horizonte de migração?
- [ ] Há dependência sem dono ou com dono que saiu da organização?
- [ ] Há exceções a atualizações (versão congelada) sem motivo e data de revisão?
- [ ] A defasagem agregada subiu desde a última revisão? Qual a causa?
- [ ] Dependências não usadas foram removidas?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Atualização só ocorre quando uma vulnerabilidade ou o EOL força | Cadência contínua, automação de propostas e capacidade reservada |
| Defasagem de vários anos em dependências centrais; salto único planejado como "projeto" | Dividir o salto em versões intermediárias suportadas, uma por vez, com testes de caracterização |
| Construção diferente entre máquina local, CI e produção | Versionar a trava, instalar estritamente a partir dela |
| Intervalos abertos em aplicação; build quebra "sozinho" | Fixar versões diretas, propor atualizações por automação |
| Biblioteca com versões exatas gera conflitos nos consumidores | Intervalo com piso; teto só nos casos da regra 9 |
| Fila de dezenas de propostas automáticas fechadas ou ignoradas | Agrupar, limitar simultâneas, agendar, automerge do que cumpre as condições da regra 10; reduzir ruído antes de ampliar cobertura |
| Automerge sem testes relevantes | Exigir cobertura do uso da dependência antes de habilitar automerge |
| Versão mesclada sozinha logo após ser publicada | Quarentena de idade mínima e verificação do diff da trava antes de mesclar |
| Propostas "grupo de tudo" fechadas pelo time e depois nunca recriadas | Grupos pequenos, por risco e acoplamento; revisar configuração quando propostas viram lixo |
| Atualização de versão maior misturada com mudança funcional | Mudança isolada, só atualização |
| Dependência congelada "temporariamente" há anos | Exceção com motivo, dono e data de revisão; revisão obrigatória |
| Cópia interna de biblioteca sem dono nem sincronização | Dono nomeado e processo de absorver correções, ou voltar à dependência original |
| Versão de plataforma em EOL descoberta por incidente | Inventário com data de EOL e alerta com antecedência calculada pelo tempo de migração |
| Ninguém sabe quais repositórios usam a versão X | Inventário consultável (lista de materiais de software por repositório) |
| Dependência transitiva crítica abandonada sem que nenhum time a conheça | Inventário inclui transitivas; sinais de abandono monitorados |
| "Se funciona não mexa" aplicado a plataforma | Calendário de EOL e política de saída |
| Métrica de defasagem usada como meta de desempenho individual | Usar como indicador agregado e tendência; metas por sistema, não por pessoa |
| Resolução de conflito com "forçar" versão sem teste | Forçar só com testes que cubram ambos os consumidores; registrar a decisão |

## Exemplo agnóstico

Política por repositório (declarativa, ilustrativa):

```
politica_dependencias:
  tipo_artefato: aplicacao          # ou biblioteca
  declaracao: fixa                  # aplicacao -> fixa; biblioteca -> intervalo(piso; teto conforme regra 9)
  arquivo_trava: obrigatorio
  automacao_propostas:
    agenda: "dias_uteis, fora_de_horario_de_pico"
    max_propostas_abertas: 5
    quarentena_minima: <dias, definido com segurança>
    grupos:
      - nome: correcoes-e-menores-de-baixo-risco
        inclui: [correcao, menor]
        automerge: se_todas           # senão, revisão do dono
        condicoes:
          - versao >= 1.0.0
          - idade_da_versao >= quarentena_minima OU correcao_de_seguranca_com_aviso
          - diff_da_trava == so_a_versao_proposta   # sem transitiva nova ou alterada
          - testes_verdes_cobrindo_o_uso
      - nome: familia_acoplada_X
        inclui: [pacote_a, pacote_b, pacote_c]   # sempre juntos
    versoes_maiores:
      automerge: nunca
      aprovacao: dono_da_dependencia
      forma: mudanca_isolada
  defasagem:
    metrica: ano_biblioteca_por_sistema
    alerta: > 8
    revisao: mensal
  excecoes:
    - dependencia: lib_legada_Y
      motivo: "migração em curso"
      dono: time_pagamentos
      revisar_em: 2027-03-01
```

Inventário (esquema neutro):

```
tabela dependencia_inventario(
  repositorio, nome, tipo(direta|transitiva|plataforma),
  versao_em_uso, ultima_versao, data_lancamento_em_uso, data_ultima,
  defasagem_anos, fim_de_suporte_data, suporte_estendido_ate,
  dono, ultima_revisao, status(ativa|abandonada|substituindo|bifurcada)
)

consulta alertas:
  dependencia com fim_de_suporte_data < hoje + prazo_migracao_medido + folga
  OU status = abandonada
  OU defasagem_anos acima do orçamento do sistema
```

Fluxo de atualização por proposta automática:

```
para cada nova versao disponivel:
  classificar(correcao|menor|maior)
  gerar mudança com manifesto e trava atualizados
  executar testes do repositório + testes de caracterização da dependência
  verificar diff da trava (pacotes, versões, origem)
  se versao ainda em quarentena e não é correção de segurança com aviso: aguardar e reavaliar
  se classe em {correcao, menor} e versao >= 1.0.0 e diff só traz a versão proposta
     e testes verdes cobrindo o uso e grupo permite: mesclar
  senão: abrir revisão para o dono, anexando notas de versão, diff da trava e novas transitivas
  atualizar inventário
```

Saída de plataforma em EOL:

```
t0 - T_migracao_medida - folga: iniciar migração
passos: subir para versão suportada seguinte (sem pular), rodar testes,
        implantar em ambiente de teste, depois produção em fatias
se t > EOL e migração incompleta:
  contratar suporte estendido com data final, registrar risco, escalar
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 21 "Dependency Management" — https://abseil.io/resources/swe-book/html/ch21.html — embasa: diamante, limites do semver (excesso de restrição por teto de versão maior), fixação versus intervalos, seleção de versão mínima, quatro estratégias (nada muda, semver, distribuição empacotada, live at head), custo de importar dependências.
- Marianne Bellotti, *Kill It with Fire* (No Starch Press, 2021), cap. 3 "Evaluating Your Architecture" — (não aberto: citado por conhecimento consolidado; indicado como leitura complementar de modernização de sistemas envelhecidos, sem regra deste tópico dependendo dele).

**Artigos/papers**

- Joel Cox, Eric Bouwers, Marko van Eekelen, Joost Visser, "Measuring Dependency Freshness in Software Systems", ICSE 2015 — https://ericbouwers.github.io/papers/icse15.pdf — embasa: definição e métricas de defasagem, agregação por sistema em classificação por risco, associação entre defasagem e vulnerabilidades (sistemas com classificação baixa tinham cerca de quatro vezes mais chance de ter dependências vulneráveis).
- Aline Brito, Laerte Xavier, André Hora, Marco Tulio Valente, "Why and How Java Developers Break APIs", SANER 2018 — https://arxiv.org/pdf/1801.05198 — embasa: quebras de compatibilidade são motivadas por novas funcionalidades, simplificação e manutenibilidade; a maioria não é precedida de depreciação; documentação em notas de versão.

**Blogs**

- Russ Cox, "Our Software Dependency Problem" — https://research.swtch.com/deps — embasa: refutação de "se funciona não mexa", rotina de atualização (ler diff, rodar testes próprios, rastrear versões implantadas, observar novas transitivas), encapsulamento por interface própria, remoção de dependências não usadas, revisão de dependências estagnadas.
- Russ Cox, "Minimal Version Selection" — https://research.swtch.com/vgo-mvs — embasa: seleção de versão mínima, construções reproduzíveis sem arquivo de trava, atualização explícita, propriedade de catraca.

**Sites/guias de referência**

- Especificação de Versionamento Semântico 2.0.0 — https://semver.org — embasa: significado de maior/menor/correção, versões 0.y.z, pré-lançamento, regra de depreciação em versão menor antes da remoção.
- libyear — https://libyear.com — embasa: ano-biblioteca como medida de defasagem, métricas complementares (diferença de versões e número de lançamentos), limites da métrica.
- endoflife.date — https://endoflife.date — embasa: acompanhamento de datas de fim de vida e ciclos de suporte por produto, acesso por API e calendário.
- Documentação do Renovate, "Dependency pinning" — https://docs.renovatebot.com/dependency-pinning/ — embasa: fixar em aplicações, intervalos em bibliotecas, arquivo de trava, redução de ruído por automerge, agendamento e agrupamento.
- Documentação do Renovate, "Pull requests" — https://docs.renovatebot.com/key-concepts/pull-requests/ — embasa: cuidados no agrupamento (versões divergentes, aprovação para maiores).
- Lei de Hyrum — https://www.hyrumslaw.com — embasa: dependência de comportamento observável não prometido.
