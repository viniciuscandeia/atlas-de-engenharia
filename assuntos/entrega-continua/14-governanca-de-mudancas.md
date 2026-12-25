---
assunto: entrega-continua
topico: governanca-de-mudancas
resumo: "Como controlar e registrar o que entra em produção sem sacrificar fluxo: aprovação por pares e automática por evidência, segregação de funções no pipeline, classificação por risco, congelamentos, caminho de emergência e trilha de implantação gerada pelo pipeline."
quando_ler: "ao desenhar ou revisar o processo de aprovação de mudanças, ao responder exigência de auditoria ou segregação de funções, ao propor congelamento de implantação ou ao definir o caminho de emergência"
relacionados: [entrega-continua/01-fundamentos-de-entrega-continua, entrega-continua/04-pipeline-de-implantacao, entrega-continua/05-versionamento-e-gestao-de-artefatos, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/12-rollback-e-roll-forward, entrega-continua/13-implantacao-declarativa-e-entrega-de-configuracao, entrega-continua/15-metricas-e-melhoria-do-fluxo-de-entrega, entrega-continua/17-antipadroes-e-criterios-de-escolha-em-entrega, seguranca-por-design, testes-e-qualidade, observabilidade-e-operacao, sociotecnico]
---
# Governança de mudanças em produção

## Conceitos

**Mudança** é qualquer alteração que pode afetar o comportamento de produção: código, configuração, esquema de dados, infraestrutura, dependências, flags, regras de roteamento e certificados. Governança de mudanças é o conjunto de controles que responde a duas perguntas: "esta mudança é segura o bastante para entrar?" (redução de risco) e "podemos provar quem autorizou, quem executou e o que foi executado?" (responsabilização e conformidade). Os dois objetivos são distintos e não exigem o mesmo mecanismo.

**Modelos de aprovação**, do mais lento ao mais rápido:

| Modelo | Quem decide | Quando decide | Evidência típica |
|---|---|---|---|
| Aprovação externa centralizada | Comitê ou gestor distante do trabalho | Antes da implantação, em lote periódico | Ata, formulário, ticket |
| Aprovação manual no pipeline | Pessoa designada (dono do serviço, gestor de risco) | No ponto de promoção de ambiente | Registro de aprovador, horário e comentário |
| Revisão por pares | Colega que conhece o código | Antes da integração no ramo principal | Registro da revisão na plataforma de desenvolvimento |
| Aprovação automática por evidência | Política executada pelo pipeline | A cada promoção | Resultado de testes, verificações, proveniência, política avaliada |

**Segregação de funções** (SoD): a mesma pessoa não pode, sozinha, escrever, aprovar e implantar uma mudança sensível. Em pipeline automatizado, ela é implementada por controles técnicos (revisão obrigatória por alguém diferente do autor, identidade do executor do pipeline separada de identidades humanas, política verificada na implantação), não por formulários.

**Trilha de implantação** é o registro imutável e consultável de cada implantação: artefato, versão, origem no controle de versão, quem solicitou, quem aprovou, quando, em que ambiente, resultado e política aplicada. Quando o pipeline é o único caminho para produção, a trilha é um subproduto dele.

**Classificação por risco** atribui a cada mudança uma categoria que define o controle aplicável. Categorias comuns em processos de gestão de serviços: padrão (pré-autorizada, repetível, baixo risco), normal (avaliada caso a caso) e emergencial (urgente, com revisão posterior). Em entrega contínua, a categoria padrão passa a ser o caminho comum e é automatizada.

**Congelamento** (freeze) é uma janela em que implantações são bloqueadas ou restritas. **Janela de implantação** é a restrição inversa: só é permitido implantar em certos horários ou dias. **Caminho de emergência** (break-glass) é o mecanismo que permite contornar parte dos controles para restaurar o serviço, com alarme e auditoria posterior.

**Por que a técnica existe.** Evidência de pesquisa de larga escala sobre desempenho de entrega indica que aprovação externa formal não se correlaciona com menor taxa de falha de mudança e se correlaciona com maior tempo de espera, menor frequência de implantação e restauração mais lenta. A causa mecânica: aprovação pesada incentiva lotes grandes e raros, e lotes grandes carregam mais risco por implantação. Reguladores, por sua vez, pedem revisão efetiva e auditável, não um formato específico de reunião. A governança moderna move o controle para perto do trabalho (revisão por pares, testes, política no pipeline) e usa o comitê para estratégia, não para portaria.

## Regras

1. **DEVE** tornar o pipeline o único caminho para produção, com identidade de implantação própria e sem credenciais humanas de implantação no uso normal. Porque: sem isso a trilha é incompleta e qualquer controle pode ser contornado.
2. **DEVE** exigir revisão de pares obrigatória, aplicada tecnicamente no ramo principal, com autor diferente de aprovador. Porque: é o mecanismo de aprovação com melhor evidência de redução de risco sem perda de fluxo, e atende segregação de funções.
3. **DEVE** gerar a trilha de implantação automaticamente pelo pipeline, no momento da execução, e não por preenchimento manual posterior. Porque: registro manual diverge da realidade e custa tempo.
4. **DEVE** vincular cada implantação ao artefato imutável, ao commit de origem e à evidência de verificação (proveniência). Porque: permite responder "o que está rodando e de onde veio" e investigar incidentes.
5. **DEVE** tratar configuração, infraestrutura e políticas de pipeline como mudanças sujeitas à mesma revisão que o código. Porque: a maioria dos incidentes é disparada por publicação de binário ou configuração, e o pipeline é alvo de abuso se puder ser alterado sem revisão.
6. **DEVE** impedir que administradores alterem o pipeline, as políticas de aprovação ou os registros de auditoria sem revisão e sem rastro. Porque: o administrador sem controle anula a segregação de funções.
7. **DEVE** classificar mudanças por risco com critérios objetivos e automatizáveis, e aplicar controle proporcional. Porque: tratar tudo igual desperdiça atenção e dilui o escrutínio das mudanças de alto risco.
8. **DEVE** permitir que mudanças de baixo risco cheguem a produção sem aprovação manual, desde que passem pelas verificações automáticas. Porque: espera humana não agrega proteção nessa classe e aumenta o tamanho de lote.
9. **DEVE** projetar o caminho de emergência como variante do caminho normal, mais rápida mas com os mesmos registros, e com alarme automático a cada uso. Porque: um atalho sem registro vira regra e destrói a trilha.
10. **DEVE** exigir revisão posterior de todo uso do caminho de emergência em prazo definido, com justificativa estruturada (identificador de incidente) verificável por máquina. Porque: justificativa em texto livre não pode ser auditada em escala.
11. **DEVE** tornar o caminho normal rápido o suficiente para atender emergências na maioria dos casos. Porque: se corrigir em produção pelo caminho normal leva horas, a pressão empurra para o atalho.
12. **DEVE** proteger os registros de auditoria contra alteração (somente-anexação, armazenamento separado de quem implanta). Porque: trilha editável pelo auditado não é evidência.
13. **DEVE** definir por escrito o prazo de retenção da trilha com a área de conformidade e jurídico, e aplicá-lo por política automática. Porque: o prazo depende do regime regulatório e do contrato, e não é uma decisão técnica isolada.
14. **DEVERIA** verificar na implantação o que está sendo implantado, e não só quem implanta (política baseada em proveniência avaliada num ponto de passagem obrigatório). Porque: identidade correta com artefato errado ainda é falha de controle.
15. **DEVERIA** introduzir controles de pipeline gradualmente: primeiro modo observação (violações registradas, sem bloqueio), depois bloqueio. Porque: bloqueio imediato interrompe a entrega e gera contornos.
16. **DEVERIA** medir a fração de mudanças promovidas sem aprovação manual (por categoria de risco), o tempo de espera por aprovação e a taxa de mudanças que exigem aprovação externa. Porque: são os indicadores de que a aprovação está migrando para perto do trabalho. Ver [métricas](./15-metricas-e-melhoria-do-fluxo-de-entrega.md).
17. **DEVERIA** manter o comitê de mudanças, quando existir, em papel de coordenação entre times, difusão de informação e decisão sobre riscos de negócio. Porque: comitês são bons em divulgar mudanças e ruins em avaliar implicações técnicas à distância.
18. **DEVERIA** deixar claro, por tipo de mudança, quais passos são necessários e quanto tempo levam. Porque: clareza do processo de aprovação está associada a melhor desempenho.
19. **DEVERIA** preferir janelas de restrição graduais (dias restritos com aprovação extra, "esfriamento" de mudanças arriscadas) a congelamento total. Porque: congelamento total desloca risco para antes e depois da janela.
20. **EVITAR** responder a instabilidade com mais camadas de aprovação. Porque: aumenta lote e tempo de espera e piora a taxa de falha, num ciclo vicioso; o remédio é tornar a mudança menor e mais segura.
21. **EVITAR** aprovação manual por padrão em cada etapa do pipeline. Porque: cada portão aumenta tempo de ciclo e tamanho de lote; use apenas onde o risco ou a norma exigir.
22. **EVITAR** gravação de sessão interativa como principal controle de auditoria. Porque: um interno motivado a contorna facilmente; prefira ações granulares por API que produzem registros úteis.
23. **EVITAR** justificativas genéricas aceitas sem checagem (por exemplo, "manutenção"). Porque: indicam que o controle virou burocracia e devem disparar alerta de auditoria.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A norma exige "segregação de funções" | Revisão obrigatória por par diferente do autor, aplicada no ramo principal, mais executor de pipeline com identidade própria; documente o mapeamento controle → exigência | Não adicione aprovação extra por precaução; registre apenas o que a exigência pede |
| A mudança é pequena, reversível, passa em testes e verificações e está dentro do orçamento de erro | Promova automaticamente (categoria padrão) | Escale para aprovação humana de um responsável próximo ao serviço |
| A mudança toca dados sensíveis, fluxo financeiro, autenticação, ou é irreversível ou de grande raio de impacto | Exija segundo aprovador qualificado (dono do domínio ou segurança) e rollout progressivo | Se apenas parece arriscada mas é reversível, prefira entrega progressiva com reversão automática a mais aprovação |
| A mudança é de alto risco por natureza (migração de dados irreversível, troca de provedor) | Planeje com antecedência, comunique, escolha janela com equipe disponível e plano de reversão ensaiado | Trate como normal com o fluxo de revisão por pares |
| Existe comitê de mudanças | Reduza o escopo a mudanças de alto risco, coordenação entre times e decisões de negócio; auto-aprove baixo risco; acompanhe lead time e taxa de falha | Se não existe, não crie; use revisão por pares e política no pipeline |
| Há pico de negócio previsto (data de alto volume) ou ausência coletiva de pessoas | Prefira restrição graduada: bloquear implantação de risco, permitir correções com aprovação, continuar integrando e implantando em ambiente de teste | Congelamento total só se o pipeline for imaturo ou houver imposição externa contratual |
| O congelamento foi imposto por parceiro ou contrato | Publique datas de início e fim, critérios de exceção e aprove exceções por um responsável nomeado | Sem imposição externa, escolha a forma mais leve que atenda ao objetivo |
| Correção urgente em incidente ativo | Use o caminho de emergência (mesmo pipeline, aprovação reduzida a um responsável, alarme automático) | Se o incidente permite esperar o fluxo normal rápido, use o normal |
| O caminho de emergência foi usado com frequência crescente | Trate como defeito do caminho normal: encurte-o ou torne-o mais confiável | Se o uso é raro e revisado, mantenha |
| Controle novo de pipeline será introduzido | Modo observação, depois bloqueio, reavaliando implantações existentes quando a política muda | Se a disponibilidade for crítica, comece com falha aberta e registro |

> Nota (posição minoritária): parte da prática de gestão de serviços e algumas auditorias ainda tratam o comitê formal como controle esperado. A posição dominante em pesquisa de entrega é que ele não reduz falhas e atrasa o fluxo. Quando um regime ou auditor exigir comitê explicitamente, mantenha-o em formato leve (revisão rápida, auto-aprovação de baixo risco) e apresente a revisão por pares com evidência no pipeline como controle compensatório equivalente.

> Nota (posição minoritária): em defesa dos congelamentos, argumenta-se que dão descanso real às pessoas e estabilidade em picos de carga quando acompanhados de planejamento de capacidade e teste de carga. A maioria das fontes de prática ressalta que não eliminam incidentes, concentram risco na semana anterior e na posterior e escondem processo de implantação frágil. A evidência é de relatos, não de experimentos controlados.

## Checklist

**Ao planejar**

- [ ] Listar as exigências reais (regulatórias, contratuais, internas) e o controle técnico que atende cada uma.
- [ ] Confirmar que o pipeline é o único caminho para produção e que credenciais humanas de implantação não são usadas no fluxo normal.
- [ ] Definir categorias de risco com critérios objetivos (reversibilidade, raio de impacto, dados envolvidos, tipo de mudança) e o controle de cada categoria.
- [ ] Definir quais mudanças podem ser auto-aprovadas e quais evidências bastam (testes, revisão, verificações, proveniência).
- [ ] Definir o conteúdo mínimo da trilha de implantação e onde ela fica armazenada, com proteção contra alteração.
- [ ] Definir retenção com conformidade e jurídico e registrar a decisão.
- [ ] Desenhar o caminho de emergência: quem pode usar, qual controle é reduzido, qual alarme dispara, prazo de revisão posterior.
- [ ] Decidir política de restrição de implantação: datas, forma (total, graduada), exceções e critério de saída.
- [ ] Planejar introdução em modo observação antes do bloqueio.
- [ ] Definir indicadores: fração sem aprovação manual, tempo de espera, uso do caminho de emergência.

**Ao revisar**

- [ ] Existe forma de colocar código ou configuração em produção fora do pipeline? Quem pode e como é detectado?
- [ ] O autor de uma mudança consegue aprová-la sozinho em algum ponto?
- [ ] Administradores conseguem alterar políticas, pipeline ou registros sem revisão?
- [ ] Cada implantação em produção liga a um artefato, um commit, uma revisão e um resultado de verificação?
- [ ] A taxa de aprovação do comitê, se houver, está perto de 100%? (indício de rubber-stamp)
- [ ] O tempo de espera por aprovação é medido e está caindo?
- [ ] Os usos do caminho de emergência dos últimos períodos foram revisados e viraram melhorias no caminho normal?
- [ ] As justificativas de uso emergencial são verificáveis (identificador de incidente) ou texto livre?
- [ ] Os congelamentos tiveram efeito medido (incidentes, tamanho de lote antes e depois)?
- [ ] O caminho emergencial é testado periodicamente para funcionar quando necessário?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Comitê aprova mais de 90% das mudanças e raramente rejeita | Reduzir escopo a alto risco; mover o resto para revisão por pares e política no pipeline |
| Mudanças esperam dias por reunião semanal | Aprovação contínua próxima ao trabalho; auto-aprovar baixo risco |
| Lotes de implantação crescem após cada incidente | Interromper o ciclo "incidente → mais aprovação"; reduzir tamanho e investir em verificação e reversão |
| Todas as mudanças passam pelo mesmo formulário | Classificar por risco; formulário apenas para a classe que justifica |
| Aprovação por quem não entende a mudança | Aprovador com conhecimento do domínio, preferencialmente do mesmo time ou de time adjacente |
| Revisão por pares aprova em minutos sem comentários em mudanças grandes | Limitar tamanho do diff; medir profundidade da revisão; ver [revisão de código como técnica](../testes-e-qualidade/) |
| Caminho de emergência usado toda semana | Tratar como falha do caminho normal; corrigir a causa da lentidão |
| Atalho de emergência sem registro ou sem revisão posterior | Mesmo pipeline com registro automático e alarme; revisão obrigatória em prazo |
| Pessoas com credencial direta de produção "para casos especiais" | Remover; acesso temporário com aprovação e registro quando inevitável |
| Trilha de auditoria preenchida à mão depois da implantação | Gerar no pipeline; impedir edição pelo auditado |
| Registros guardados no mesmo sistema que o implantador administra | Armazenamento separado, somente-anexação |
| Congelamento total de semanas com corrida de mudanças antes e depois | Restrição graduada, blocos curtos, exigir lotes pequenos continuamente |
| Congelamento "temporário" que nunca termina ou é renovado a cada incidente | Data e critério de saída publicados; revisão dos efeitos |
| Janela de implantação limitada a horário de madrugada | Preferir horário com equipe disponível; avaliar se a janela existe por imaturidade do pipeline |
| Aprovação manual em cada ambiente "por segurança" | Manter apenas no ponto de risco real (promoção a produção, quando exigida) |
| Justificativa de emergência genérica | Exigir identificador de incidente e checar programaticamente |
| Controle de pipeline ativado direto em modo bloqueio | Modo observação primeiro; reavaliar implantações existentes |

## Exemplo agnóstico

Política de classificação e aprovação executada pelo pipeline (pseudocódigo):

```
função classificar(mudança):
    se mudança.toca(dados_sensíveis) ou mudança.irreversível ou mudança.tipo em {troca_de_identidade, esquema_destrutivo}:
        retorne ALTO
    se mudança.tipo == configuração e mudança.escopo > limite_de_escopo:
        retorne MEDIO
    se mudança.reversível e mudança.diff_linhas <= limite_de_tamanho:
        retorne BAIXO
    retorne MEDIO

função decidir_promoção(mudança, ambiente, evidências):
    risco = classificar(mudança)

    # controles comuns a todas as classes
    exigir evidências.revisão.aprovada_por_outro_que(mudança.autor)
    exigir evidências.testes.aprovados e evidências.verificações.aprovadas
    exigir evidências.proveniência.válida_para(mudança.artefato)

    se ambiente == produção:
        se risco == BAIXO:        aprovação = AUTOMÁTICA
        se risco == MEDIO:        aprovação = AUTOMÁTICA + rollout_progressivo_obrigatório
        se risco == ALTO:         aprovação = SEGUNDO_APROVADOR(dono_do_domínio) + rollout_progressivo + janela_com_equipe

    se restrição_vigente(data) e não mudança.é_correção_aprovada:
        registrar_trilha(..., resultado = RECUSADA, motivo = restrição(data, critério_de_saída))
        retorne RECUSADA

    registrar_trilha(
        artefato, commit, autor, revisor, aprovador, risco, política_versão,
        ambiente, horário, resultado, evidências_ref
    )
    retorne aprovação

função implantar_emergência(mudança, incidente_id, solicitante, evidências):
    exigir incidente_id existe e está aberto
    exigir solicitante em grupo_de_plantão
    # mesmo pipeline, mesmos registros; reduz a aprovação e o conjunto de testes, nunca a procedência
    exigir evidências.testes.aprovados(conjunto_mínimo_de_emergência)
    exigir evidências.proveniência.válida_para(mudança.artefato)
    aprovação = UM_RESPONSÁVEL(plantão, diferente_de = [mudança.autor, solicitante])
    se aprovação == NINGUÉM_DISPONÍVEL:
        aprovação = EXCEÇÃO_REGISTRADA(solicitante)   # a revisão posterior passa a ser obrigatória por outra pessoa
    emitir_alarme(canal_de_auditoria, mudança, incidente_id, solicitante)
    registrar_trilha(..., caminho = EMERGÊNCIA, incidente_id)
    criar_tarefa_de_revisão_posterior(prazo = prazo_de_revisão)
    retorne executar(mudança)
```

Esquema neutro do registro de implantação:

```
implantação(
  id, ambiente, horário_início, horário_fim, resultado,
  artefato_id, artefato_hash, commit_origem,
  autor, revisores[], aprovador, risco, caminho in {normal, emergência},
  política_versão, evidências_ref[], incidente_id nullable,
  retenção_até
)
```

Chaves: registro somente-anexação, gravado pelo pipeline, armazenado fora do controle de quem implanta.

## Referências

**Livros**

- Nicole Forsgren, Jez Humble e Gene Kim, *Accelerate*, capítulo sobre mudança e aprovação (não aberto: citado por conhecimento consolidado; a conclusão de que aprovação externa se correlaciona com menor frequência e maior prazo e sem correlação com taxa de falha foi confirmada pelas páginas abertas abaixo) — embasa: fundamento empírico das regras 2, 7, 8 e 20.
- Heather Adkins et al. (Google), *Building Secure and Reliable Systems*, cap. 14 "Deploying Code" — https://google.github.io/building-secure-and-reliable-systems/raw/ch14.html — embasa: revisão obrigatória como autorização multipartidária, proveniência binária, política na implantação, caminho de emergência com alarme, registros e introdução gradual.
- Heather Adkins et al. (Google), *Building Secure and Reliable Systems*, cap. 5 "Design for Least Privilege" — https://google.github.io/building-secure-and-reliable-systems/raw/ch05.html — embasa: autorização multipartidária, desenho de break-glass, auditoria, justificativas estruturadas e acesso temporário.

**Artigos/papers**

- DORA, capability "Streamlining change approval" — https://dora.dev/capabilities/streamlining-change-approval/ — embasa: revisão por pares com automação, segregação de funções, papel do comitê, classificação por risco, indicadores e armadilhas.
- Kosli, "What the FCA found when analysing 1 million production changes" (resumo do relatório do regulador do Reino Unido) — https://www.kosli.com/blog/what-the-fca-found-when-analysing-1-million-production-changes/ — embasa: comitês aprovam mais de 90% das mudanças, lotes menores têm maior taxa de sucesso, automação de controles no pipeline. Fonte secundária de um relatório regulatório.

**Blogs**

- Octopus Deploy, "Change Advisory Boards Don't Work" — https://octopus.com/blog/change-advisory-boards-dont-work — embasa: triagem por risco, critérios de baixo risco, aprovação manual no pipeline com uso moderado, transição gradual do comitê.
- The Pragmatic Engineer, "Code freezes" — https://newsletter.pragmaticengineer.com/p/code-freezes — embasa: motivos e variantes de congelamento (dias restritos e bloqueados, congelamento parcial, mesclar sem implantar), exceções por aprovação sênior e datas fixas de término. Parte do texto estava atrás de acesso pago e não foi lida.

**Sites/guias de referência**

- Google, *Site Reliability Engineering*, "Release Engineering" — https://sre.google/sre-book/release-engineering/ — embasa: operações com portão de acesso, relatório de mudanças por release arquivado com artefatos, registro de cada passo, configuração sob revisão, rollout proporcional ao risco.
- Google, *The Site Reliability Workbook*, "Canarying Releases" — https://sre.google/workbook/canarying-releases/ — embasa: maioria dos incidentes disparada por publicações de binário ou configuração; canário limitado e releases pequenos como alternativa a aprovação adicional.
