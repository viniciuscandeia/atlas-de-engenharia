---
assunto: entrega-continua
topico: fundamentos-de-entrega-continua
resumo: "Princípios, níveis (integração, entrega e implantação contínuas), separação entre implantar e liberar e pré-requisitos que servem de critério para toda decisão de pipeline e de estratégia de implantação."
quando_ler: "ao desenhar ou avaliar o processo de entrega de um sistema, antes de escolher pipeline, estratégia de implantação ou política de ramificação, ou ao decidir quanto automatizar a ida a produção"
relacionados: [entrega-continua/02-integracao-continua, entrega-continua/03-trunk-based-development-e-estrategias-de-ramificacao, entrega-continua/04-pipeline-de-implantacao, entrega-continua/07-feature-flags, entrega-continua/08-estrategias-de-implantacao, entrega-continua/12-rollback-e-roll-forward, entrega-continua/15-metricas-e-melhoria-do-fluxo-de-entrega, entrega-continua/17-antipadroes-e-criterios-de-escolha-em-entrega, testes-e-qualidade, observabilidade-e-operacao]
---
# Fundamentos de entrega contínua

## Conceitos

**Entrega contínua** é a disciplina de construir software de modo que ele possa ser levado a produção a qualquer momento, por decisão de negócio e não por esforço técnico. O estado "implantável" é a invariante central: o código integrado está sempre em condição de ir para produção, e manter essa condição tem prioridade sobre novas funcionalidades.

**Três níveis, cumulativos**

| Nível | O que garante | Quem decide ir a produção |
|---|---|---|
| Integração contínua | Todo membro integra no tronco único ao menos uma vez por dia; cada integração dispara build e testes automatizados | Ninguém ainda: garante apenas que o tronco funciona |
| Entrega contínua | Além da integração, todo build aprovado é um candidato a lançamento que passou por todos os estágios automáticos até a porta de produção | Pessoa ou regra de negócio, por escolha, com a ação reduzida a um acionamento |
| Implantação contínua | Todo candidato aprovado pelo pipeline vai a produção sem intervenção humana | O próprio pipeline |

Cada nível exige o anterior. Implantação contínua é entrega contínua sem a porta manual final, nunca um substituto dela. Entrega contínua não obriga a implantar a cada mudança; obriga que implantar seja possível, rotineiro e barato.

**Implantar × liberar**

- **Implantar** (deploy): colocar uma versão do software em um ambiente, inclusive produção. É uma decisão técnica.
- **Liberar** (release): expor um comportamento a usuários. É uma decisão de negócio.
- Acoplados, toda implantação é uma liberação e todo risco de negócio vira risco de operação. Desacoplados, código inacabado ou não anunciado chega a produção inativo e é ativado depois, de forma gradual e reversível.

**Lotes pequenos.** Lote é o conjunto de mudanças que viaja junto até produção. Lotes grandes existem para diluir o custo fixo de cada entrega (aprovações, testes manuais, janelas, passagem entre equipes). A entrega contínua ataca esse custo fixo para que o lote pequeno seja econômico. Por que reduz risco:

- Menos mudanças por implantação: menos pontos de falha possíveis e menos interações entre mudanças.
- Diagnóstico direto: com poucas mudanças, a causa de uma regressão é quase sempre óbvia.
- Remoção simples: reverter ou corrigir uma mudança pequena é barato.
- Feedback rápido: o custo de errar e a distância entre erro e descoberta caem.
- A frequência cria prática: um procedimento executado muitas vezes por dia é ensaiado, automatizado e confiável. Um procedimento raro acumula risco e é feito de forma manual e artesanal. Heurística: se algo dói, faça mais vezes e traga a dor para o começo do processo.

**Evento rotineiro e reversível.** Implantar deve ser indistinto de qualquer outro dia de trabalho: horário comercial, sem vigília, sem janela especial, sem congelamento de código, e com caminho de volta ou de avanço rápido definido antes de começar.

**Cinco princípios (critério de avaliação de qualquer decisão)**

1. **Incorporar qualidade ao processo.** Detectar defeitos o mais cedo possível, de preferência antes do commit; inspeção tardia (teste manual no fim) custa mais e chega tarde.
2. **Trabalhar em lotes pequenos.** Mover mudanças pequenas e frequentes pelo controle de versão até a liberação.
3. **Máquinas fazem o repetitivo, pessoas resolvem problemas.** Automatizar tudo que é repetível e deixar o julgamento humano para o que exige julgamento.
4. **Melhoria contínua e incansável.** O estado atual do processo nunca é o final.
5. **Todos são responsáveis.** Quem desenvolve responde pela qualidade e pela estabilidade em produção; operação participa da qualidade desde o início; incentivos não podem premiar métrica local (volume de código, contagem de defeitos) em detrimento do objetivo global.

**Evidência de que velocidade e estabilidade não competem.** Pesquisa quantitativa de longo prazo associa a prática bem feita a frequência de implantação maior, menor tempo de entrega, menor taxa de falha e recuperação mais rápida, simultaneamente. A mesma pesquisa alerta: aumentar a frequência sem melhorar processo e arquitetura aumenta a taxa de falha, e automação sem mudança de processo pode piorar a eficiência no início (curva em J).

**Definição mínima operacional** (critério verificável de que uma equipe pratica entrega contínua):

- Caminho único para produção: o pipeline de aplicação é a única forma de implantar em qualquer ambiente.
- Veredito definitivo do pipeline: só ele decide se uma mudança é liberável, e sua decisão é final.
- Artefatos imutáveis, criados pelo pipeline, atendem sempre à definição de implantável e nunca são alterados à mão depois do commit.
- Regra de parada: com o pipeline principal vermelho, todo trabalho de funcionalidade para.
- Ambiente de teste fiel à produção.
- Reversão disponível sob demanda.
- Configuração implantada junto com o artefato.
- Integração contínua com desenvolvimento baseado em tronco como base.

## Regras

1. **DEVE** manter o tronco integrado sempre implantável e tratar pipeline vermelho como parada de linha: corrigir ou reverter antes de qualquer trabalho novo. Porque: a invariante "implantável a qualquer momento" só vale se a quebra for resolvida na hora.
2. **DEVE** existir um único caminho automatizado para produção, sem implantação manual fora do pipeline. Porque: caminhos paralelos tornam o que foi testado diferente do que foi implantado.
3. **DEVE** construir o artefato uma única vez e promovê-lo, imutável, pelos ambientes; a configuração específica de ambiente entra por fora, versionada. Porque: reconstruir por ambiente invalida o teste feito nos anteriores.
4. **DEVE** versionar tudo o que define o sistema em produção: código, testes, esquemas de dados, configuração, scripts de build e de implantação. Porque: sem isso nenhuma versão é reproduzível nem reversível.
5. **DEVE** automatizar build, teste, implantação e verificação antes de aumentar a frequência de implantação. Porque: frequência sem automação multiplica trabalho manual e erro.
6. **DEVE** ter testes automatizados confiáveis e rápidos que detectem regressões reais, com feedback do estágio inicial em poucos minutos (referência: cerca de dez minutos). Porque: sem rede de testes, "implantável" é uma crença e não um fato.
7. **DEVE** definir, antes de implantar, o caminho de recuperação (reversão ou correção para frente) e a verificação que prova que a versão está saudável. Porque: reversibilidade é o que torna a implantação rotineira.
8. **DEVE** separar implantar de liberar quando uma mudança não puder ser exposta de imediato ao usuário (trabalho incompleto, coordenação com o negócio, exposição gradual). Porque: sem a separação, a única forma de proteger usuários é segurar o código fora do tronco, o que cria lotes grandes.
9. **DEVE** manter o lote de trabalho pequeno: integrar ao menos uma vez por dia; mudança que leva mais de cerca de uma semana para ser concluída e verificada é grande demais e deve ser decomposta. Porque: o risco e o custo de diagnóstico crescem com o tamanho do lote.
10. **DEVE** tratar mudanças de dados, de configuração e de infraestrutura pelo mesmo pipeline e com os mesmos critérios das mudanças de código. Porque: a maioria dos incidentes vem de mudanças fora do pipeline.
11. **DEVERIA** tornar a implantação possível por qualquer pessoa autorizada, com um acionamento, para qualquer versão em qualquer ambiente. Porque: dependência de especialista cria fila e lote grande.
12. **DEVERIA** medir o fluxo (tempo de espera de mudança, frequência de implantação, tempo de recuperação, taxa de falha, taxa de retrabalho) e usar as medidas para localizar gargalos, não para comparar pessoas. Veja [Métricas e melhoria do fluxo de entrega](./15-metricas-e-melhoria-do-fluxo-de-entrega.md). Porque: sem medida a melhoria vira opinião.
13. **DEVERIA** ter arquitetura e equipes fracamente acopladas, de modo que cada serviço possa ser testado e implantado de forma independente. Porque: acoplamento forte força implantações coordenadas e lotes grandes.
14. **DEVERIA** contar trabalho como pronto apenas quando está implantado em produção ou em ambiente equivalente. Porque: progresso verificável é o único progresso crível.
15. **EVITAR** congelamento de código, janelas de implantação raras e fases de "estabilização" depois do "desenvolvimento concluído". Porque: são sintomas de integração tardia e de lote grande.
16. **EVITAR** ramificações de longa duração e integração adiada; o que não está no tronco não está integrado. Veja [Trunk-based development](./03-trunk-based-development-e-estrategias-de-ramificacao.md).
17. **EVITAR** adotar implantação contínua antes de a entrega contínua estar estável, ou tratar implantação contínua como meta obrigatória. Porque: é um nível opcional, adequado a certos contextos, não um grau de maturidade devido.
18. **EVITAR** deixar sinalizadores de liberação indefinidamente no código. Porque: cada um é inventário com custo de carregamento e multiplica combinações de teste. Veja [Feature flags](./07-feature-flags.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A equipe ainda integra em ramos longos ou sem build automático | Comece por integração contínua e tronco único antes de qualquer outra automação | Avance para pipeline até produção |
| O pipeline é confiável e o negócio quer controlar o momento da liberação | Pratique entrega contínua: candidato sempre pronto, porta final manual ou agendada | Considere implantação contínua |
| Os testes automáticos cobrem regressões reais, há verificação pós-implantação e reversão rápida, e não há exigência de aprovação humana por regulação | Pratique implantação contínua: todo aprovado vai a produção | Mantenha a porta manual e trate-a como decisão, não como inspeção |
| Há exigência regulatória de aprovação ou segregação de funções | Mantenha entrega contínua com aprovação registrada fora do caminho crítico (automática e auditável quando possível). Veja [Governança de mudanças](./14-governanca-de-mudancas.md) | Automatize a aprovação por política |
| Uma funcionalidade leva mais de um ciclo para ficar completa | Integre no tronco em passos pequenos e esconda atrás de sinalizador, ou construa a camada de serviço primeiro | Libere direto, sem sinalizador |
| Uma mudança precisa ser exposta só a parte dos usuários ou em data do negócio | Separe implantar de liberar com sinalizador ou entrega progressiva. Veja [Entrega progressiva](./09-entrega-progressiva-e-verificacao-pos-implantacao.md) | Libere junto com a implantação |
| A mudança é de esquema de dados ou contrato | Use compatibilidade entre versões e migrações em passos. Veja [Compatibilidade entre versões](./10-compatibilidade-entre-versoes-durante-a-implantacao.md) e [Migrations sem downtime](./11-migrations-sem-downtime-coordenadas-com-a-implantacao.md) | Implante normalmente |
| A implantação é cara, lenta ou arriscada | Aumente a frequência e ataque a causa do custo (automatize, reduza o lote, adicione teste) | Mantenha a cadência atual |
| Falta rede de testes para sustentar o ritmo | Invista em testes e observabilidade antes de acelerar. Veja [testes-e-qualidade](../testes-e-qualidade/) | Acelere de forma incremental |
| Algo falhou em produção | Escolha entre reversão e correção para frente pelo caminho mais rápido e seguro. Veja [Rollback e roll-forward](./12-rollback-e-roll-forward.md) | Mantenha o estado |

> Nota (posição minoritária): alguns autores tratam "entrega contínua" como abrangendo a integração contínua; outros usam os termos como sinônimos ou separam rigidamente as duas práticas. Este tópico adota a posição dominante: níveis cumulativos, cada um com critério próprio. Há também quem use "entrega" e "implantação" de forma intercambiável; aqui "implantar" é sempre ação técnica e "liberar" é exposição ao usuário.

> Nota (posição minoritária): a opinião de que sinalizadores de liberação são o caminho padrão para esconder trabalho em andamento é contestada por quem prefere ramificação por abstração, interface chave (keystone) ou construir de trás para frente (primeiro serviço, por último interface). Os métodos são complementares; o princípio é que o trabalho incompleto fique no tronco, inativo e testado, e não em ramo longo.

> Nota (posição minoritária): alguns guias afirmam que a frequência por si só reduz risco; a pesquisa de referência ressalva que isso só vale com arquitetura, testes e processo adequados. Aqui a frequência é tratada como consequência e como pressão benéfica, não como remédio isolado.

## Checklist

**Ao planejar**

- [ ] Definido o nível alvo (integração, entrega ou implantação contínua) e a justificativa.
- [ ] Definido o que significa "implantável" para este sistema, de forma verificável pelo pipeline.
- [ ] Mapeado o fluxo de valor atual, do commit à produção, com os gargalos e as esperas manuais.
- [ ] Todo o necessário para construir e executar está em controle de versão.
- [ ] Previsto o caminho único automatizado até produção, incluindo dados e configuração.
- [ ] Previsto como separar implantar de liberar nas mudanças que precisam disso.
- [ ] Previsto o caminho de recuperação e a verificação pós-implantação de cada mudança.
- [ ] Verificados os pré-requisitos técnicos: tronco único, testes automatizados, build rápido, ambiente fiel à produção, versionamento de artefatos.
- [ ] Verificados os pré-requisitos organizacionais: responsabilidade compartilhada entre desenvolvimento e operação, regra de parada de linha aceita, incentivos alinhados.
- [ ] Previstas as aprovações regulatórias de forma automática ou assíncrona.

**Ao revisar**

- [ ] Existe um só caminho para produção e ele passa pelo pipeline?
- [ ] O artefato implantado é exatamente o que foi testado?
- [ ] O pipeline vermelho para o trabalho de funcionalidade?
- [ ] O tamanho típico do lote cabe em um dia de integração?
- [ ] Mudanças incompletas estão inativas e testadas nos dois estados?
- [ ] Sinalizadores de liberação têm dono e data de remoção?
- [ ] Reversão ou correção para frente já foi exercitada?
- [ ] Implantar exige vigília, janela ou especialista? Se sim, registrar como dívida de entrega.
- [ ] As medidas de fluxo são usadas para melhorar o processo, não para ranquear pessoas?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Fase de estabilização ou "hardening" após o desenvolvimento concluído | Integrar continuamente e manter o tronco implantável; mover a verificação para o pipeline |
| Código congelado antes de cada lançamento | Esconder trabalho inacabado e liberar por decisão de negócio |
| Ramos de funcionalidade vivendo semanas | Fatiar a mudança e integrar no tronco diariamente |
| Implantação feita à mão, por script pessoal ou por especialista | Automatizar e tornar acionável por qualquer pessoa autorizada |
| Implantações trimestrais ou mensais com centenas de mudanças | Reduzir o lote e aumentar a frequência progressivamente, atacando as causas do custo fixo |
| Artefato reconstruído a cada ambiente | Construir uma vez e promover o mesmo artefato |
| Configuração editada diretamente no ambiente | Versionar a configuração e entregá-la pelo pipeline |
| Pipeline vermelho há dias, sem ninguém tratar | Aplicar parada de linha: reverter o commit ou corrigir imediatamente |
| Automação reduzida a copiar arquivos, com teste manual no fim | Construir a rede de testes automatizados antes de acelerar |
| Confundir implantação contínua com meta e forçá-la sem rede de segurança | Estabilizar entrega contínua e só então remover a porta manual |
| Sinalizadores que nunca são removidos | Dono, data de expiração e tarefa de remoção; limite de sinalizadores ativos |
| Processo de aprovação serial por comitê para toda mudança | Aprovação por política automatizada e revisão por pares no commit; comitê só para exceções |
| Equipe de operação separada que "recebe" releases | Responsabilidade compartilhada; quem constrói participa da implantação e do suporte |
| Métrica de entrega usada como meta individual | Usar métricas de equipe para encontrar gargalos de fluxo |
| Frequência de implantação aumentada sem testes, com falhas crescentes | Reduzir o ritmo até a rede de testes e a recuperação sustentarem a cadência |
| Mudanças de banco de dados feitas manualmente, fora do pipeline | Tratar esquema e dados como mudança versionada e compatível entre versões |

## Exemplo agnóstico

Fluxo mínimo de uma mudança, em pseudocódigo, com implantar separado de liberar:

```
# 1. Desenvolvedor: lote pequeno, integrado ao tronco no mesmo dia
mudanca = fatiar(funcionalidade, tamanho_max = "algumas horas")
rodar_testes_locais(mudanca)
integrar_no_tronco(mudanca)          # incompleta? entra desativada

# 2. Pipeline: caminho único, veredito definitivo
aoIntegrar(commit):
    artefato = construir_uma_vez(commit)              # imutável, versionado
    se falhar(testes_rapidos(artefato)): parar_linha(); reverter(commit)
    se falhar(testes_de_aceitacao(artefato, ambiente_fiel)): parar_linha()
    publicar(artefato, status = "candidato implantável")

# 3. Implantar (decisão técnica, rotineira)
implantar(artefato, ambiente = producao, configuracao = versao_da_configuracao)
verificar_saude(producao, criterios)   # falhou? voltar a versão anterior ou corrigir para frente

# 4. Liberar (decisão de negócio, separada da implantação)
sinalizador("nova_funcionalidade"):
    estado_inicial = DESLIGADO
    liberar_gradualmente(1% -> 10% -> 50% -> 100%)  # reversível sem nova implantação
    ao_atingir_100%: remover_sinalizador_e_codigo_antigo()

# Nível de automação do passo 3:
#   entrega contínua      -> acionamento humano ou agenda de negócio
#   implantação contínua  -> executar após o veredito do pipeline, sem intervenção
```

## Referências

**Livros**

- Jez Humble e David Farley, *Continuous Delivery: Reliable Software Releases through Build, Test, and Deployment Automation*, cap. 1 (o problema de entregar software) e cap. 5 (o pipeline de implantação) — https://continuousdelivery.com/ (página do autor aberta; texto do livro não aberto: citado por conhecimento consolidado) — embasa: definição, premissa de implantação rotineira e de baixo risco, heurística "se dói, faça mais vezes" e confirmação cruzada por Fowler e DORA das regras 1 a 9.
- Nicole Forsgren, Jez Humble e Gene Kim, *Accelerate* (não aberto: citado por conhecimento consolidado, caps. 2 e 4) — https://dora.dev/capabilities/continuous-delivery/ (fonte aberta correspondente) — embasa: evidência de que velocidade e estabilidade andam juntas e capacidades técnicas associadas.
- David Farley, *Modern Software Engineering* (não aberto: citado por conhecimento consolidado, caps. sobre otimizar para aprender e gerenciar a complexidade) — https://www.davefarley.net/ (blog do autor aberto) — embasa: entrega contínua como disciplina de engenharia e feedback.

**Artigos/papers**

- Martin Fowler, *Continuous Delivery* — https://martinfowler.com/bliki/ContinuousDelivery.html — embasa: definição, diferença entre entrega e implantação contínuas, indicadores e pré-requisitos.
- Martin Fowler, *Continuous Integration* — https://martinfowler.com/articles/continuousIntegration.html — embasa: práticas de integração contínua, tronco único, build rápido, esconder trabalho em andamento.
- Pete Hodgson (publicado em martinfowler.com), *Feature Toggles* — https://martinfowler.com/articles/feature-toggles.html — embasa: sinalizadores de liberação, separação entre implantar e liberar, custo de carregamento.

**Blogs**

- Dave Farley, *Are we Deploying, Releasing or Delivering?* e *The Impact of Continuous Delivery* (listados em https://www.davefarley.net/) — https://www.davefarley.net/ — embasa: distinção entre implantar e liberar, lotes pequenos e menor risco.

**Sites/guias de referência**

- Jez Humble, *continuousdelivery.com: Principles* — https://continuousdelivery.com/principles/ — embasa: os cinco princípios.
- Jez Humble, *continuousdelivery.com* — https://continuousdelivery.com/ — embasa: premissa e benefícios.
- MinimumCD, *Minimum CD Definition* — https://minimumcd.org/ — embasa: definição mínima verificável de entrega contínua, integração contínua e tronco único.
- DORA, *Continuous delivery* — https://dora.dev/capabilities/continuous-delivery/ — embasa: capacidades técnicas, curva em J e alertas sobre frequência sem processo.
- DORA, *Working in small batches* — https://dora.dev/capabilities/working-in-small-batches/ — embasa: lotes pequenos e limite de tamanho.
