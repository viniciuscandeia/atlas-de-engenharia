---
assunto: entrega-continua
topico: gestao-de-releases
resumo: "Como tratar a release como unidade comunicada e suportada: cadência, prontidão, changelog automatizado, hotfix pelo pipeline, backport, múltiplas versões e política de fim de vida."
quando_ler: "ao definir cadência e processo de release, ao automatizar notas de versão, ao desenhar o caminho de uma correção emergencial ou ao decidir suportar mais de uma versão em paralelo"
relacionados: [entrega-continua/01-fundamentos-de-entrega-continua, entrega-continua/02-integracao-continua, entrega-continua/03-trunk-based-development-e-estrategias-de-ramificacao, entrega-continua/04-pipeline-de-implantacao, entrega-continua/05-versionamento-e-gestao-de-artefatos, entrega-continua/07-feature-flags, entrega-continua/12-rollback-e-roll-forward, entrega-continua/14-governanca-de-mudancas, entrega-continua/17-antipadroes-e-criterios-de-escolha-em-entrega, apis-e-contratos, arquitetura-de-clientes]
---
# Gestão de releases e suporte a múltiplas versões

## Conceitos

**Release** é uma versão identificada de um artefato que o time comunica, suporta e pode reproduzir. Implantar (colocar código em um ambiente) e liberar (tornar a mudança visível a usuários) são atos distintos; este tópico trata da release como unidade de comunicação e de suporte. Em serviço operado pelo próprio time, a unidade operacional é a implantação e a "release" pode ser só um marco de registro. Em software entregue a terceiros ou instalado no cliente, a release é o produto: o consumidor escolhe quando atualizar, e versões antigas continuam em campo.

**Cadência** é o ritmo de liberação. Três modelos:

- **Contínua (a cada mudança aprovada):** todo build que passa no pipeline é candidato à produção. Lotes pequenos, menos mudanças por versão, diagnóstico simples.
- **Trem de releases:** calendário fixo; o que não está pronto espera o próximo trem. Dá previsibilidade e coordena componentes com dependência em tempo de execução, ao custo de acoplamento temporal e pressão para "pegar o trem".
- **Por marco:** liberação quando um conjunto de capacidades está completo. Típico de produto instalado ou com contrato de entrega; exige ramo de estabilização.

**Release candidate:** o artefato único, construído uma vez, que percorre o pipeline. O que é liberado é exatamente o que foi verificado; reconstruir "para a release" invalida a verificação.

**Ramo de release:** ramo criado a partir de uma revisão específica da linha principal, que só aceita correções e nunca é mesclado de volta. Correções entram primeiro na linha principal e são aplicadas ao ramo por **retroporte** (cherry-pick, backport). Assim o conteúdo exato de cada release é conhecido.

**Correção emergencial (hotfix):** mudança mínima para um defeito crítico em produção, com urgência maior que a cadência normal. Não é uma exceção ao pipeline; é a mesma mudança percorrendo o mesmo pipeline, com prioridade.

**Registro de mudanças (changelog):** documento para humanos que descreve diferenças relevantes entre versões. **Notas de versão** são a mesma informação orientada a quem vai atualizar (impacto, ações necessárias, avisos). Um diff de log de commits não é changelog: carrega ruído de merges e títulos obscuros.

**Política de suporte:** contrato público sobre quais versões recebem que tipo de correção e por quanto tempo. Fases típicas: suporte pleno, manutenção (só segurança e defeitos críticos) e fim de vida (nada).

Esquema de numeração e armazenamento de artefatos: [05-versionamento-e-gestao-de-artefatos](./05-versionamento-e-gestao-de-artefatos.md). Estratégias de ramificação: [03-trunk-based-development-e-estrategias-de-ramificacao](./03-trunk-based-development-e-estrategias-de-ramificacao.md).

## Regras

1. **DEVE** construir o artefato uma única vez e promover o mesmo artefato por todos os estágios. Porque: o que foi testado precisa ser exatamente o que é liberado.
2. **DEVE** tornar a release automatizada e acionável pela própria equipe (self-service), com humano só nas exceções. Porque: processo manual centralizado limita a cadência e introduz variação.
3. **DEVE** tornar o build hermético e reproduzível: mesma revisão, mesmo resultado, com data, revisão e identificador de build embutidos no artefato. Porque: permite reconstruir uma versão antiga para corrigi-la anos depois e associar cada binário ao seu processo.
4. **DEVE** versionar as próprias ferramentas de build junto com o código. Porque: um build antigo reconstruído com ferramenta nova pode mudar comportamento sem mudança de código.
5. **DEVE** tratar versão publicada como imutável. Correção sai como nova versão; versão com defeito grave é marcada como retirada (yanked), não reescrita. Porque: consumidores já fixaram aquela identidade.
6. **DEVE** passar toda correção emergencial pelo mesmo pipeline (build, testes, verificações, promoção), em caminho acelerado por prioridade e escopo mínimo, nunca por atalho manual. Porque: o incidente é o pior momento para introduzir uma segunda falha sem verificação.
7. **DEVE** integrar a correção primeiro na linha principal e retroportá-la aos ramos de release suportados (corrigir na origem e propagar). Porque: evita regressão na próxima versão. Exceção: quando o defeito não existe mais na linha principal, a correção nasce no ramo e o motivo é registrado.
8. **DEVE** reexecutar os testes sobre o ramo de release após cada retroporte, com trilha de auditoria. Porque: a combinação resultante pode não existir na linha principal e quebrar de forma própria.
9. **DEVE** gerar o changelog a partir de fonte estruturada (mensagens de commit convencionadas ou fragmentos de nota por mudança), e revisar o texto final antes de publicar. Porque: automação elimina esquecimento, revisão elimina ruído.
10. **DEVE** listar no changelog, de forma explícita, depreciações, remoções, mudanças incompatíveis e correções de segurança. Porque: é o que o consumidor precisa para decidir atualizar.
11. **DEVE** usar datas em formato não ambíguo (ISO 8601) e ordem cronológica inversa, com a seção "não lançado" no topo. Porque: formatos regionais confundem e a seção acumuladora reduz o trabalho no corte.
12. **DEVE** publicar a política de suporte antes de lançar a primeira versão que a exige: versões ativas, duração de cada fase, o que cada fase cobre, como o fim de vida é anunciado. Porque: sem política, suporte vira compromisso implícito e ilimitado.
13. **DEVE** limitar o número de versões suportadas em paralelo a um valor pequeno e fixo. Porque: custo de backport, teste e atendimento cresce com cada linha mantida.
14. **DEVERIA** preferir cadência contínua para serviço operado pelo próprio time com uma única versão em produção. Porque: lotes menores reduzem risco e a necessidade de hotfix; a liberação de funcionalidade é desacoplada por [feature flags](./07-feature-flags.md).
15. **DEVERIA** usar trem de releases ou release por marco só quando houver restrição real: componentes acoplados em tempo de execução, consumidores que escolhem quando atualizar, janela de certificação ou instalação no cliente. Porque: o trem é ferramenta de coordenação, não objetivo.
16. **DEVERIA** definir o que bloqueia uma release por critérios objetivos e automatizáveis (testes verdes na revisão exata, sem vulnerabilidade conhecida acima do limite, migrações verificadas, nota de versão gerada) e usar a mesma lista para o bloqueio do CI. Porque: critério subjetivo vira negociação sob pressão.
17. **DEVERIA** cortar a release a partir da última revisão que passou em todos os testes, não da ponta da linha principal. Porque: a ponta pode estar vermelha.
18. **DEVE** mitigar antes de corrigir um defeito em serviço operado pelo próprio time: desligar a flag ou reverter o artefato, na ordem de [12](./12-rollback-e-roll-forward.md) (regras 13 e 14). Corrija avançando como primeira resposta só quando reverter é inseguro (dado já gravado em formato que a versão anterior não lê, correção de segurança que voltaria a ficar aberta). Porque: a mitigação encerra o impacto em minutos, e a correção definitiva pode então seguir o pipeline sem pressa.
19. **DEVERIA** manter, por release suportada, um ramo de suporte de vida limitada, aberto apenas para correções aceitas por critério de severidade. Porque: ramos permanentes sem critério viram segunda linha de desenvolvimento.
20. **DEVERIA** anunciar fim de vida com antecedência fixa e documentada, indicando versão de destino e caminho de atualização. Porque: dá tempo ao consumidor e reduz pressão por exceções.
21. **EVITAR** gerar changelog diretamente do log bruto de commits sem convenção ou revisão. Porque: reproduz ruído e mensagens sem significado para o usuário.
22. **EVITAR** congelar a linha principal para "estabilizar". Porque: congelamento esconde falta de disciplina de integração; prefira ramo de release curto ou linha principal sempre liberável. Janelas e aprovações formais ficam em [14-governanca-de-mudancas](./14-governanca-de-mudancas.md).
23. **EVITAR** mesclar o ramo de release de volta à linha principal como fluxo normal. Porque: arrasta mudanças específicas da release (número de versão, ajustes) e gera conflito; propague correções individualmente.
24. **EVITAR** hotfix aplicado direto no ambiente ou fora do controle de versão. Porque: o ambiente diverge do código e a correção se perde na próxima liberação.
25. **EVITAR** prometer suporte "indefinido" ou por versão maior inteira sem prazo. Porque: o compromisso cresce sem limite e ninguém o financia.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Serviço operado pelo time, uma versão em produção, pipeline confiável | Liberação contínua; release é registro de marco | Considere ramo de release curto enquanto o pipeline não é confiável |
| Vários times com componentes acoplados em tempo de execução e sem implantação independente | Trem de releases como solução transitória, enquanto investe em independência | Releases independentes por componente |
| Consumidores escolhem quando atualizar (biblioteca, produto instalado, API contratada) | Ramos de suporte e política de suporte explícita | Uma única linha, sem backport |
| Linha principal nem sempre liberável | Ramo de release criado da última revisão verde; só correções | Linha principal liberável + feature flags |
| Defeito crítico em produção, serviço de versão única | Mitigar primeiro (desligar a flag ou reverter o artefato, ver [12](./12-rollback-e-roll-forward.md)); depois corrigir na linha principal e liberar pelo mesmo pipeline com prioridade | Ramo de hotfix a partir da versão em produção quando a ponta tem mudanças não liberáveis |
| Defeito crítico em versão antiga suportada | Corrigir na linha principal, retroportar para cada ramo suportado afetado, liberar versão de correção por ramo | Se a versão saiu de suporte, orientar atualização; não retroportar |
| Defeito presente só em versão antiga | Corrigir no ramo; registrar por que não existe na linha principal | Corrigir na linha principal e retroportar |
| Correção de segurança | Retroportar a todas as versões ativas e de manutenção; publicar aviso | Se fim de vida, publicar aviso orientando migração |
| Equipe pequena, uma versão ativa | Política mínima: só a última versão recebe correção | Duas a três linhas ativas com fases |
| Changelog manual hoje, commits sem padrão | Adotar convenção de mensagem verificada no CI ou fragmentos de nota por mudança | Revisão manual das notas no corte, com checklist |
| Mudança incompatível necessária | Nova versão maior, nota destacada, depreciação anterior publicada | Manter compatibilidade e depreciar antes |

> Nota (posição minoritária): parte da literatura considera o trem de releases uma técnica a evitar, preferindo investir em arquitetura e organização que permitam releases independentes. A posição aqui é mais branda: o trem é válido como coordenação transitória ou onde o consumidor dita a cadência, mas não deve ser o destino para serviços operados pelo próprio time.

> Nota (posição minoritária): o modelo de ramos longos com ramo de desenvolvimento, ramos de release e de hotfix foi concebido para software com várias versões em campo; seu próprio autor recomenda um fluxo mais simples para entrega contínua de serviço de versão única. A posição dominante em entrega contínua é linha principal curta e liberável, com ramos de release só quando há múltiplas versões ou fricção no processo.

> Nota (posição minoritária): equipes com pipeline muito rápido tratam a correção para frente como primeira resposta e a reversão como exceção. A posição dominante, e a desta base, é mitigar primeiro e corrigir avançando quando reverter é inseguro; o critério completo está em [12](./12-rollback-e-roll-forward.md).

## Checklist

**Ao planejar**

- [ ] Definido o modelo de cadência e o motivo (contínua, trem, marco) com a restrição que o justifica.
- [ ] Definido o que é "release" no contexto: implantação, versão publicada a terceiros ou ambos.
- [ ] Critérios de prontidão objetivos e automatizados, iguais aos do bloqueio do CI.
- [ ] Build hermético, reproduzível, com identificador embutido; ferramentas versionadas.
- [ ] Convenção de mensagem de commit (ou fragmentos de nota) escolhida e verificada automaticamente.
- [ ] Mapeamento da convenção para incremento de versão definido (correção, funcionalidade, incompatibilidade).
- [ ] Caminho do hotfix desenhado: mesmo pipeline, escopo mínimo, quem autoriza, tempo-alvo.
- [ ] Política de suporte escrita: versões ativas, fases, o que cada fase recebe, aviso de fim de vida.
- [ ] Critério de severidade para aceitar retroporte definido.
- [ ] Dono e dia de corte definidos quando houver trem ou marco.
- [ ] Canal de comunicação das notas de versão e dos avisos escolhido.

**Ao revisar**

- [ ] O artefato liberado é o mesmo que passou nos testes (mesmo identificador).
- [ ] Toda correção em ramo de release existe também na linha principal, ou a exceção está registrada.
- [ ] Testes foram reexecutados no ramo após cada retroporte.
- [ ] Changelog tem entrada para a versão, data ISO, depreciações, remoções, incompatibilidades e segurança destacadas.
- [ ] Nenhuma versão publicada foi alterada; versões ruins estão marcadas como retiradas.
- [ ] Nenhum hotfix contornou etapa do pipeline; qualquer exceção está registrada com justificativa.
- [ ] Número de linhas suportadas não excede o limite da política.
- [ ] Fim de vida anunciado com a antecedência prometida e caminho de atualização indicado.
- [ ] Revisão pós-incidente de cada hotfix: por que o defeito escapou, que teste faltou.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Release exige reunião, planilha e execução manual de passos | Automatizar, tornar self-service; humano só em exceção |
| Hotfix feito direto no servidor ou em ramo sem pipeline | Mesma trilha de verificação, acelerada por escopo mínimo |
| Hotfix existe em produção mas não na linha principal | Retroportar para a linha principal na mesma entrega; verificar por checklist |
| Build refeito "para a release" a partir do mesmo código | Promover o artefato já verificado |
| Changelog é o log bruto de commits | Convenção de mensagem + revisão, ou fragmentos de nota por mudança |
| Mensagens como "ajustes", "wip", "fix" | Verificação de formato no CI; ajustar mensagem no merge com squash |
| Notas de versão omitem mudança incompatível | Tipo explícito de incompatibilidade que força versão maior e destaque |
| Trem perdido leva a corrida e baixa qualidade | Reduzir acoplamento; permitir trem extra; cortar escopo, não verificação |
| Muitos hotfixes por mês | Lotes menores, mais testes automatizados, feature flags; analisar causas |
| Dezenas de versões antigas "suportadas" sem política | Política com número fixo de linhas ativas e fim de vida público |
| Ramo de release vira linha de desenvolvimento paralela | Aceitar só correções por critério de severidade; ramo com vida limitada |
| Fim de vida adiado repetidamente por pressão de clientes | Prazo público, caminho de atualização, exceção só contratual e paga |
| Versão publicada com defeito foi sobrescrita | Publicar nova versão; marcar a anterior como retirada |
| Congelamento da linha principal por dias antes da release | Integrar com mais frequência; ramo de release curto |
| Mesclar ramo de release de volta e resolver conflito de versão toda vez | Propagar correções individualmente para a linha principal |

## Exemplo agnóstico

Política de suporte e fluxo de correção para um produto com versões em campo (pseudocódigo):

```
politica_de_suporte:
  versoes_ativas: 3 maiores-menores mais recentes
  fases:
    pleno:       12 meses  -> funcionalidades de patch, defeitos, segurança
    manutencao:   2 meses  -> apenas segurança com identificador público,
                              dependências, defeitos críticos
    fim_de_vida:  ao final da manutenção -> nada; ramo fechado
  aviso_de_fim_de_vida: >= 60 dias antes, com versão de destino
  cadencia_de_correcoes: mensal; fora de ciclo para severidade crítica

convencao_de_commit:
  formato: "<tipo>[escopo]: <descrição>" + corpo opcional + rodapés
  tipos_que_alteram_versao:
    fix            -> incrementa correção (z)
    feat           -> incrementa funcionalidade (y)
    qualquer tipo com marca de incompatibilidade -> incrementa maior (x)
    perf, refactor, atualização de dependência  -> incrementa correção (z)   # muda o artefato entregue
  demais_tipos (docs, test, ci): sem incremento
  # só fix, feat e a marca de incompatibilidade vêm da especificação; o resto é política deste projeto

funcao gerar_notas(versao_anterior, versao_nova):
  commits = log(versao_anterior..versao_nova)
  grupos  = agrupar(commits, por=[incompatibilidades, depreciações,
                                  segurança, funcionalidades, correções])
  descartar commits de tipos internos sem impacto ao usuário
  retornar documento(versao_nova, data_iso, grupos)   # revisão humana antes de publicar

fluxo_de_correção_emergencial(defeito):
  se defeito.em_producao_no_servico_proprio:
      mitigar(defeito)                       # flag ou artefato anterior; tópico 12, regras 13 e 14
  c = corrigir_na_linha_principal(defeito, escopo_minimo=verdadeiro)
  teste_de_regressao(defeito)                # falha antes, passa depois
  pipeline_completo(c)                       # mesmo pipeline; prioridade alta
  para cada ramo em ramos_suportados onde defeito_presente(ramo):
      r = retroportar(c, ramo)
      reexecutar_testes(ramo, r)             # trilha de auditoria
      se r.conflito: resolver_com_autor_da_correção
      candidato = construir_uma_vez(ramo, r)
      promover(candidato)                    # estágios iguais aos da release normal
      publicar(nova_versao_de_correção(ramo), notas=gerar_notas(...))
  registrar_revisao_pos_incidente(defeito)

função corte_de_release(politica):
  base = ultima_revisao_com_todos_os_testes_verdes(linha_principal)
  se politica.modelo == "trem" e hoje == dia_de_corte:
      criar_ramo_de_release(base)            # só correções; nunca mesclado de volta
  se politica.modelo == "continua":
      promover(candidato_da(base))           # sem ramo
```

## Referências

**Livros**

- Beyer, B.; Jones, C.; Petoff, J.; Murphy, N. R. (orgs.), *Site Reliability Engineering*, cap. 8 "Release Engineering" — https://sre.google/sre-book/release-engineering/ — embasa: self-service, builds herméticos e reproduzíveis, ramo de release com cherry-pick sem mesclar de volta, testes reexecutados no ramo, ferramentas versionadas com o código, cadência e implantação proporcional ao risco.
- Humble, J.; Farley, D., *Continuous Delivery*, sumário (caps. 5, 10, 14, 15) e página do livro — https://www.pearson.com/en-us/subject-catalog/p/continuous-delivery/P200000003788/9780321601919 — embasa: pipeline de implantação como caminho único de mudança, deploy e liberação, controle de versão avançado, gestão de entrega contínua. Abertos apenas o sumário e a descrição; o texto dos capítulos não foi aberto (citado por conhecimento consolidado: a ideia de que toda mudança, inclusive a emergencial, percorre o pipeline, e a de release candidate construído uma vez). Confirmado por outra fonte aberta (cap. 8 do livro de SRE).
- Humble, J., site do livro *Continuous Delivery* — https://continuousdelivery.com/ — embasa: releases rotineiras sob demanda, ausência de congelamentos, lotes pequenos ("if it hurts, do it more often").
- Nygard, M. T., *Release It!* (não aberto: citado por conhecimento consolidado), caps. sobre implantação e estabilidade — embasa apenas a premissa geral de que mudanças pequenas e reversíveis reduzem risco; nenhuma regra depende exclusivamente dele.

**Artigos/papers**

- Facebook Engineering, "Rapid release at massive scale" — https://engineering.fb.com/2017/08/31/web/rapid-release-at-massive-scale/ — embasa: migração de ramo semanal com cherry-picks para liberação contínua da linha principal, canary em etapas, desacoplar liberação de código de ativação de funcionalidade, menos hotfixes com lotes pequenos, equipe central de engenharia de release.
- Fowler, M., "Patterns for Managing Source Code Branches" — https://martinfowler.com/articles/branching-patterns.html — embasa: ramo de release (só correções, quando usar), ramo de hotfix, linha principal liberável, ramo de maturidade e tags, críticas ao fluxo de ramos longos para serviço de versão única. A seção sobre ramo de suporte não foi lida (texto truncado).
- Driessen, V., "A successful Git branching model" (com nota de 2020) — https://nvie.com/posts/a-successful-git-branching-model/ — embasa: fluxo de release e hotfix com merge de volta, e a ressalva de que fluxos mais simples servem a entrega contínua.

**Blogs**

- Thoughtworks Technology Radar, "Release train" — https://www.thoughtworks.com/radar/techniques/release-train — embasa: trem de releases como coordenação com acoplamento temporal e riscos de qualidade; alternativa de investir em releases independentes (posição minoritária registrada em nota).
- Kubernetes, "Patch Releases" — https://kubernetes.io/releases/patch-releases/ — embasa: exemplo real de cadência mensal de correções, fases de suporte pleno e manutenção, fim de vida, critérios de cherry-pick e prazo.
- Kubernetes, "Version Skew Policy" — https://kubernetes.io/releases/version-skew-policy/ — embasa: número fixo de linhas mantidas, decisão por responsáveis de release, compatibilidade entre versões em paralelo.

**Sites/guias de referência**

- Keep a Changelog 1.1.0 — https://keepachangelog.com/en/1.1.0/ — embasa: changelog para humanos, tipos de mudança, seção não lançada, data ISO, versões retiradas, evitar log bruto.
- Conventional Commits 1.0.0 — https://www.conventionalcommits.org/en/v1.0.0/ — embasa: formato de mensagem, mapeamento para incremento de versão, marca de incompatibilidade, tratamento de reverts e squash.
- Semantic Versioning 2.0.0 — https://semver.org/ — embasa: imutabilidade de versão publicada, pré-releases, depreciação em versão menor antes da remoção, correção de quebra acidental; a especificação não define política de suporte nem de retroporte.
