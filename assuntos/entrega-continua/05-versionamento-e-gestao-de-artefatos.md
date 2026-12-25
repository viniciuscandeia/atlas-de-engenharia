---
assunto: entrega-continua
topico: versionamento-e-gestao-de-artefatos
resumo: "Como identificar, armazenar, rastrear e promover o artefato implantável: imutabilidade, esquemas de versão, builds reproduzíveis, retenção e versionamento conjunto com a configuração."
quando_ler: "ao definir como o pipeline nomeia, guarda e promove artefatos, ao escolher esquema de versão, ao projetar rastreabilidade de produção até o commit ou ao definir retenção e janela de rollback"
relacionados: [entrega-continua/01-fundamentos-de-entrega-continua, entrega-continua/04-pipeline-de-implantacao, entrega-continua/06-gestao-de-releases, entrega-continua/12-rollback-e-roll-forward, entrega-continua/13-implantacao-declarativa-e-entrega-de-configuracao, seguranca-por-design, apis-e-contratos, decisoes-e-documentacao]
---
# Versionamento e gestão de artefatos

## Conceitos

**Artefato implantável**: saída empacotada e versionada de um build (pacote, imagem de contêiner, binário, bundle) que o pipeline implanta sem recompilar. O princípio central da entrega contínua é **construir uma vez e promover o mesmo artefato** por todos os ambientes. Ambiente a ambiente muda apenas a configuração, nunca o binário. Reconstruir por ambiente invalida a evidência produzida pelos estágios anteriores, porque o que foi testado deixa de ser o que vai para produção.

**Identidade vs rótulo.** Há dois tipos de nome:

- **Identificador de conteúdo (resumo criptográfico, digest)**: derivado dos bytes do artefato. É imutável por construção e inforjável sem colisão de hash.
- **Rótulo (tag, alias, canal)**: nome legível que aponta para um artefato. Pode ser reapontado. Rótulos mutáveis (`latest`, `stable`, `prod`) são ponteiros, não identidades.

**Esquemas de versão** (cada um responde a uma pergunta diferente):

| Esquema | Exemplo | Responde | Não responde |
|---|---|---|---|
| Semântico (MAJOR.MINOR.PATCH) | `2.4.1` | "Quebra compatibilidade da interface pública?" | Quando, de qual commit |
| Por calendário | `2026.12.02`, `26.12.1` | "Quão recente é? Ainda tem suporte?" | Compatibilidade |
| Por revisão do código | `r48213`, `a1b2c3d` | "De qual código exato?" | Ordem legível, compatibilidade |
| Número de build monotônico | `build-9041` | "Qual execução do pipeline?" | Qual código (sem vínculo registrado) |
| Resumo de conteúdo | `sha256:9f2c…` | "Quais bytes exatos?" | Qualquer significado humano |

**Versionamento semântico** serve a **bibliotecas e componentes com interface pública consumida por terceiros**, onde o número comunica risco de atualização. Em serviço implantado por uma única equipe, sem consumidores que escolham versão, o número semântico não informa nada útil: ninguém decide "atualizar ou não". Ele continua sendo uma estimativa humana. Sistemas de grande escala observam que pode superrestringir (mudança em função não usada forçando major) e superprometer (patch que quebra quem dependia de comportamento não documentado).

**Metadados de build**: registro anexado ao artefato (e embutido nele) que liga artefato a origem: revisão do código, identificador da execução do build, data derivada da revisão, plataforma de build, entradas resolvidas (dependências com digest). Metadados em sufixo do número de versão não participam da ordenação de versões.

**Procedência (provenance)**: declaração assinada, produzida pela plataforma de build e não pelos passos do build, de que o artefato com digest X foi produzido a partir da fonte Y pelo processo Z. Níveis crescentes de garantia: procedência existe (útil contra erro e para inventário); procedência assinada por plataforma de build hospedada (protege contra adulteração posterior ao build); build endurecido com isolamento entre execuções e segredos de assinatura inacessíveis aos passos do usuário (protege contra adulteração durante o build). A ameaça e o modelo da cadeia de suprimentos pertencem a [segurança por design](../seguranca-por-design/). Aqui interessa o **lado da entrega**: o destino verifica integridade e procedência antes de implantar.

**Build reprodutível**: dado o mesmo código-fonte, ambiente de build e instruções, qualquer parte recria cópias idênticas bit a bit dos artefatos. **Build hermético**: o build depende só de entradas declaradas e versionadas, com ferramentas fixadas, sem acesso não declarado à rede nem ao que estiver instalado na máquina. Hermeticidade é a causa; reprodutibilidade é o efeito verificável.

**Repositório de artefatos**: armazém de artefatos imutáveis com índice por identidade, metadados consultáveis, controle de acesso, replicação e política de retenção. Substitui o armazenamento em árvore de arquivos compartilhada e o "binário na máquina do desenvolvedor".

**Promoção**: mover o mesmo artefato entre níveis de maturidade (candidato, aprovado em integração, aprovado em pré-produção, liberado para produção) **registrando o estado em metadados ou em repositórios lógicos separados, sem copiar e sem reconstruir bytes diferentes**. A promoção é um fato registrado (quem, quando, qual evidência), não uma recompilação.

**Versão da configuração**: a configuração que acompanha o artefato tem ciclo e versão próprios. A **unidade implantada** é a tupla (artefato, configuração, [esquema de dados esperado]). Detalhes de entrega da configuração em [implantação declarativa e entrega de configuração](./13-implantacao-declarativa-e-entrega-de-configuracao.md).

## Regras

1. **DEVE** construir cada artefato uma única vez, no pipeline, e promover o mesmo artefato (mesmo digest) até produção. Porque: o que foi testado só vale como evidência se for o mesmo objeto implantado.
2. **DEVE** tratar artefato publicado como imutável: nenhum overwrite de versão existente, sequer para "corrigir" um erro. Correção gera nova versão. Porque: versão reutilizada para bytes diferentes torna auditoria, rollback e depuração indecidíveis.
3. **DEVE** implantar por identificador de conteúdo (digest) ou por versão imutável resolvida para digest, e registrar o digest implantado. Porque: rótulo mutável pode apontar para outro artefato entre decidir e implantar.
4. **DEVE** impedir no repositório a regravação de versões (política de repositório que rejeita escrita sobre nome existente). Porque: imutabilidade garantida só por convenção falha na primeira urgência.
5. **EVITAR** usar rótulos mutáveis (`latest`, `stable`, `current`) como referência de implantação, de dependência ou de rollback. Porque: dois nós que resolvem o rótulo em momentos diferentes rodam versões diferentes, e o rollback "para o anterior" não tem alvo definido.
6. **DEVE** estabelecer a cadeia de rastreabilidade completa e consultável nos dois sentidos: revisão do código → execução do build → artefato (digest) → implantação (ambiente, horário, quem/o quê disparou) → e o inverso a partir de um processo em execução. Porque: durante incidente a pergunta "que código está em produção?" precisa de resposta em segundos, sem arqueologia.
7. **DEVE** embutir no artefato, e expor em runtime, a revisão do código, o identificador do build e a data de build derivada da revisão (não do relógio). Porque: o processo em execução tem de se autoidentificar sem consultar sistemas externos.
8. **DEVE** produzir o conjunto de metadados do build (entradas resolvidas com digest, plataforma de build, parâmetros) como declaração associada ao digest do artefato, não só como texto livre em log. Porque: log é efêmero e não verificável; declaração estruturada é auditável.
9. **DEVE** fixar toda dependência (direta e transitiva) em versão exata e, preferencialmente, em digest, registrada no controle de versão (arquivo de travamento ou manifesto). Porque: build sem travamento resolve dependências de hoje, não de ontem, e deixa de ser repetível.
10. **DEVE** fixar ferramentas de build (compilador, empacotador, imagem base) como dependências versionadas do projeto. Porque: ferramenta flutuante muda a saída sem mudança no código.
11. **DEVE** atualizar dependências por mudança explícita, revisada e testada pelo pipeline (manual ou por automação que abre alteração). **EVITAR** faixas abertas ("qualquer 2.x") e "mais recente" na resolução do build de release. Porque: atualização silenciosa quebra builds sem alteração no código e impede reverter por revisão.
12. **DEVERIA** espelhar ou reter dependências em repositório interno confiável. Porque: protege o build contra indisponibilidade ou remoção de origem externa e contra substituição de conteúdo.
13. **DEVERIA** buscar builds herméticos: sem rede além de entradas declaradas e verificadas por hash, ferramentas versionadas, entradas ordenadas deterministicamente. Porque: é o único caminho prático para reprodutibilidade.
14. **DEVERIA** eliminar fontes de não determinismo: relógio (usar instante derivado da revisão), fuso e locale fixos, caminho absoluto de build, ordem de arquivos e de iteração de mapas, metadados de arquivo (dono, permissões, mtime), valores aleatórios sem semente fixa. Porque: são as causas mais comuns de diferença bit a bit entre builds do mesmo código.
15. **DEVERIA** verificar reprodutibilidade por reconstrução independente periódica (segunda plataforma, comparando digests) nos artefatos críticos. Porque: reprodutibilidade não verificada degrada sem aviso. Se o build não for bit a bit reproduzível, **DEVE** ao menos ser repetível funcionalmente (mesma revisão, mesmos testes, mesma resolução de dependências) e a promoção continua usando o artefato original, nunca a reconstrução.
16. **DEVE** escolher o esquema de versão pela decisão que o número precisa apoiar (ver Decisões) e **DEVE** manter, em qualquer esquema, o vínculo versão → revisão do código → digest. Porque: nenhum esquema humano substitui o vínculo auditável.
17. **DEVE**, se adotar versionamento semântico, tratar uma versão publicada como imutável, definir explicitamente o que é a "interface pública" e subir MAJOR em quebra de compatibilidade. **EVITAR** versão `0.y.z` como estado permanente. Porque: o número só tem valor se os consumidores puderem confiar na promessa.
18. **DEVE** marcar pré-lançamento e candidato a release com identificador distinto (sufixo de pré-lançamento) e nunca reaproveitar o número final para um build diferente. Porque: candidato aprovado e versão final precisam ser o mesmo artefato.
19. **DEVE** registrar a promoção como evento append-only (artefato, de/para nível, evidência, responsável, horário) e **DEVE** bloquear promoção de artefato sem evidência do estágio anterior. Porque: promoção sem trilha anula o valor do pipeline como controle.
20. **DEVE** verificar, no momento da implantação, a integridade (digest confere) e a procedência (assinada pelo construtor esperado, a partir da fonte esperada, por processo esperado) do artefato, e **DEVE** recusar implantar o que falhar. Porque: sem verificação no destino, a assinatura é decoração. O verificador aceita só pares assinante-construtor conhecidos e rejeita parâmetros externos inesperados.
21. **DEVE** versionar a configuração em conjunto identificável com o artefato: a implantação referencia (versão do artefato, versão da configuração) e o registro de implantação guarda ambos, com duas marcas: iniciada (antes de aplicar) e concluída (depois). "Anterior" é a última **concluída**. Porque: o mesmo artefato com configuração diferente é outro estado do sistema, o rollback precisa restaurar os dois, e uma implantação que caiu no meio não é destino de reversão.
22. **DEVERIA** manter configuração com ciclo próprio (mudança sem rebuild) e **DEVERIA** nunca embutir no artefato valores específicos de ambiente nem segredos. Porque: embutir força um build por ambiente e quebra a regra 1.
23. **DEVE** definir retenção por classe de artefato com piso explícito: manter **todo artefato atualmente implantado em qualquer ambiente**, os últimos N artefatos **que estiveram em produção** e todos os que saíram dela há menos que a **janela de rollback**, mais o que a obrigação regulatória ou de auditoria exigir. Porque: contar os N últimos construídos, e não os implantados, ou a idade do build, e não a data de saída, deixa apagar o alvo do rollback e transforma rollback em recompilação sob pressão.
24. **DEVE** proteger contra limpeza automática os artefatos referenciados por implantação ativa, por release suportada ou por retenção legal. **DEVERIA** limpar candidatos nunca promovidos em prazo curto. Porque: candidatos descartados são a maior parte do volume e do custo.
25. **DEVERIA** reter junto com o artefato seus metadados, procedência e relatórios de teste, com o mesmo prazo do artefato (ou maior). Porque: artefato sem proveniência perde valor de auditoria.
26. **EVITAR** gerar o identificador de versão por trabalho manual (editar arquivo de versão à mão em cada release). Porque: erro humano e conflito entre ramos. Derive do pipeline (revisão, contador, data) ou de tag aprovada.
27. **EVITAR** que o artefato dependa de download em tempo de inicialização (dependências ou código buscados no start). Porque: o que roda deixa de ser o que foi testado e o start falha com a origem externa.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Artefato é biblioteca ou componente com interface consumida por terceiros que escolhem versão | Versionamento semântico, com política de depreciação e testes de compatibilidade da interface | Veja as linhas seguintes |
| Artefato é serviço implantado por uma só organização, sem consumidores que escolham versão | Identificador do build ou da revisão (opcionalmente com data) como versão operacional. Compatibilidade entre versões tratada por [compatibilidade durante a implantação](./10-compatibilidade-entre-versoes-durante-a-implantacao.md) | Semântico só se houver consumidores externos |
| O escopo é amplo e o marco útil é "quão recente" ou "ainda suportado" (produto com calendário de suporte) | Versão por calendário, com changelog e política explícita de depreciação | Semântico |
| Preciso de ordenação legível e vínculo trivial com o código | Prefixo de data ou contador + revisão curta: `2026.12.02-48213-a1b2c3d` | Só digest, com tabela de mapeamento |
| Vou implantar, promover ou reverter | Referenciar sempre o digest (a versão é só nome para humanos) | Versão imutável garantida pelo repositório, resolvida para digest no momento do deploy |
| Preciso de rótulo de conveniência (`estavel`, `candidato`) | Rótulo permitido só como alias de leitura, jamais como entrada de deploy automático | Estado de promoção em metadados do artefato |
| Dois ambientes precisam de comportamento diferente | Mesma imagem, configuração diferente | Nunca rebuild por ambiente |
| Mudança só de configuração | Nova versão da configuração, sem novo artefato, sob o mesmo pipeline de verificação e rollback | Mudança que exige código → novo artefato |
| Build não é bit a bit reprodutível e reproduzir é caro | Registrar entradas e procedência, garantir repetibilidade funcional, promover o original | Investir em hermeticidade onde o artefato é crítico ou regulado |
| Artefato candidato nunca promovido | Reter por poucos dias ou semanas | Reter por prazo de release se foi promovido |
| Retenção muito curta vs janela de rollback | Estender retenção até cobrir a janela | Reduzir a janela (e aceitar rebuild como rollback) |
| Auditoria exige reconstruir uma versão antiga | Reter artefato e entradas (fonte, dependências espelhadas, ferramentas) | Reter só artefato, aceitando que não reproduz |
| Dependência transitiva muda sem mudança no código | Travar com arquivo de resolução versionado e digest | Aceitar só em pré-lançamento, com teste de regressão |

> Nota (posição minoritária): parte da prática de grande escala descarta a promessa do número semântico e prefere "viver no head": o provedor testa a mudança contra todos os consumidores antes de publicar, e dependências são resolvidas na versão mais recente. Isso só funciona em monorepo ou organização com visibilidade e testes sobre todos os dependentes. Para componentes distribuídos a terceiros, a posição dominante continua sendo número semântico com travamento no consumidor.

> Nota (posição minoritária): alguns autores defendem que a mera reprodutibilidade bit a bit deve ser meta universal. A prática dominante em entrega é tratá-la como meta gradual: obrigatória para artefatos críticos ou regulados, desejável nos demais, com o artefato original sempre sendo o implantado.

## Checklist

**Ao planejar**

- [ ] O artefato é construído uma só vez e identificado por digest, com versão legível como alias.
- [ ] Esquema de versão escolhido por tipo de consumidor, e vínculo versão → revisão → digest definido.
- [ ] Repositório de artefatos com imutabilidade imposta pela plataforma (não por convenção).
- [ ] Metadados mínimos definidos: revisão, build, data derivada da revisão, entradas resolvidas, plataforma de build.
- [ ] Procedência assinada pela plataforma de build, e verificação obrigatória no passo de implantação.
- [ ] Dependências e ferramentas travadas por versão exata (idealmente digest), com atualização por mudança revisada.
- [ ] Níveis de promoção definidos, com a evidência exigida em cada transição.
- [ ] Configuração versionada com identificador próprio e referência explícita no registro de implantação.
- [ ] Retenção definida: piso = artefatos implantados + janela de rollback + obrigação de auditoria.
- [ ] Fontes de não determinismo mapeadas (relógio, ordem, caminho, locale, metadados de arquivo).

**Ao revisar**

- [ ] Todo deploy usa digest (ou versão imutável resolvida), nenhum usa rótulo mutável.
- [ ] Do processo em produção chega-se ao commit em uma consulta, e do commit chega-se aos ambientes onde roda.
- [ ] Nenhum overwrite de versão é possível no repositório (testar tentando).
- [ ] O artefato implantado em produção é o mesmo digest que passou nos estágios anteriores.
- [ ] Nenhum rebuild por ambiente nem dependência baixada em tempo de start.
- [ ] A verificação de integridade e procedência recusa de fato (teste negativo com artefato adulterado ou sem procedência).
- [ ] A limpeza automática não remove o alvo do rollback nem artefato em uso.
- [ ] O registro de implantação guarda artefato e versão de configuração.
- [ ] Reconstrução independente de uma amostra produz o mesmo digest (ou divergência explicada).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Manifestos de implantação apontam para `latest` ou rótulo equivalente | Referenciar digest ou versão imutável resolvida |
| Mesma versão publicada duas vezes com conteúdo diferente | Bloquear overwrite no repositório e emitir nova versão |
| Rebuild do mesmo commit para homologação e depois para produção | Construir uma vez e promover |
| "Que versão está em produção?" exige perguntar a uma pessoa ou abrir o log de deploy | Auto-identificação em runtime e registro de implantação consultável |
| Número de versão editado à mão em arquivo a cada release | Derivar do pipeline ou de tag aprovada |
| Versão semântica em serviço interno sem consumidor, com MAJOR nunca mudando | Passar a identificar por revisão/build, ou assumir a política semântica de verdade |
| Dependências resolvidas no momento do build sem arquivo de travamento | Travar e versionar a resolução, atualizar por mudança explícita |
| Imagem base referenciada por rótulo flutuante | Fixar por digest e atualizar por mudança revisada |
| Build usa data/hora atual, caminho absoluto ou ordem de arquivo do sistema | Fixar instante da revisão, normalizar ordem e caminhos |
| Procedência gerada pelo próprio script do projeto, dentro do build | Gerar e assinar na plataforma de build, fora do alcance dos passos do usuário |
| Assinatura existe, mas o deploy nunca a verifica | Verificação obrigatória e recusa no passo de implantação |
| Aceitar qualquer assinante válido | Aceitar apenas pares assinante-construtor esperados |
| Limpeza por idade apagou a versão para a qual o rollback apontava | Piso de retenção por implantação ativa e janela de rollback |
| Rollback reconstrói o código antigo porque o artefato antigo sumiu | Reter artefatos pelo período da janela de rollback |
| Configuração embutida no artefato com valores de ambiente | Externalizar e versionar a configuração separadamente |
| Rollback do artefato sem rollback da configuração (ou o inverso) | Registrar e restaurar a tupla (artefato, configuração) |
| Promoção feita copiando arquivos manualmente entre diretórios | Promover como evento registrado sobre o mesmo digest |
| Pré-lançamento aprovado e depois "refeito" com o número final | O candidato aprovado é o artefato final, só muda o estado de promoção |

## Exemplo agnóstico

Registro de build e implantação, em esquema neutro.

```text
# Cadeia de rastreabilidade (um registro por elo)

fonte:        { repositorio: R, revisao: "a1b2c3d", instante_rev: "2026-12-02T14:03:11Z" }

build:        {
  id: "build-9041",
  plataforma: "plataforma-de-build-hospedada-01",   # identidade confiável
  entradas: [ {nome: "toolchain", versao: "5.2.1", digest: "sha256:aa.."},
              {nome: "libX",      versao: "3.1.4", digest: "sha256:bb.."},
              {nome: "imagem-base",                 digest: "sha256:cc.."} ],
  ambiente: { TZ: "UTC", locale: "C", data_fixa: fonte.instante_rev }
}

artefato:     {
  nome: "servico-pedidos",
  versao_legivel: "2026.12.02-9041-a1b2c3d",         # calendário + build + revisão
  digest: "sha256:9f2c..",
  procedencia: assinada_por(build.plataforma) {
      subject: digest, fonte: fonte, entradas: build.entradas, processo: "receita-v7"
  }
}

promocoes (append-only):
  { artefato: digest, de: "candidato", para: "integracao-ok", evidencia: "testes#771", quando: ..., quem: "pipeline" }
  { artefato: digest, de: "integracao-ok", para: "producao-ok", evidencia: "preprod#112", ... }

implantacao:  {
  ambiente: "producao", quando: ..., disparo: "pipeline#5522",
  artefato_digest: "sha256:9f2c..",
  configuracao_versao: "cfg-2026-12-02.3",           # versionada à parte
  anterior: { artefato_digest: "sha256:71ea..", configuracao_versao: "cfg-2026-11-28.1" }
}
```

Passo de implantação (pseudocódigo):

```text
funcao implantar(ambiente, alvo, cfg_versao):
    artefato = repositorio.resolver_para_digest(alvo)           # rótulo -> digest, nunca ao contrário
    se nao repositorio.imutavel(artefato): recusar("versão mutável")
    se hash(artefato.bytes) != artefato.digest: recusar("integridade")
    prov = repositorio.procedencia(artefato.digest)
    se prov == nulo:                                      recusar("sem procedência")
    se (prov.assinante, prov.plataforma) nao em PARES_CONFIAVEIS: recusar("assinante")
    se prov.fonte.repositorio != ESPERADO(artefato.nome):  recusar("fonte inesperada")
    se prov.parametros_externos tem campo desconhecido:    recusar("parâmetro inesperado")
    se promocoes(artefato).sem(nivel_exigido(ambiente)):   recusar("sem evidência")
    cfg = config_repo.obter(cfg_versao)                    # versão exata, validada contra o esquema
    # reabre o registro iniciado por esta mesma execução, se houver; anterior = última CONCLUÍDA
    id = registrar_inicio(execucao, ambiente, artefato.digest, cfg.versao,
                          anterior = ultima_concluida(ambiente))
    aplicar(ambiente, artefato.digest, cfg)                # erro ou queda: o registro fica "iniciada"
    verificar(ambiente)
    registrar_conclusao(id)

funcao limpar_artefatos():
    # implantações iniciadas e não concluídas também contam como implantadas
    manter = { implantados(todos_ambientes) }
          U { anteriores_das_implantacoes_vigentes(todos_ambientes) }
          U { ultimos_que_estiveram_em_producao(N, por_servico) }
          U { sairam_de_producao_ha_menos_de(JANELA_ROLLBACK) }
          U { releases_suportadas } U { sob_retencao_legal }
    para a em candidatos_nunca_promovidos
         onde a nao em manter e idade(a) > PRAZO_CANDIDATO:                  remover(a)
    para a em demais onde a nao em manter e idade(a) > PRAZO_GERAL:          remover(a)
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright (orgs.), *Software Engineering at Google*, cap. 18 "Build Systems and Build Philosophy" — https://abseil.io/resources/swe-book/html/ch18.html — embasa: build como função das entradas declaradas, ferramentas como dependências, dependências externas fixadas por hash, versões explícitas sem "latest", determinismo como pré-requisito de cache confiável.
- Titus Winters, Tom Manshreck, Hyrum Wright (orgs.), *Software Engineering at Google*, cap. 21 "Dependency Management" — https://abseil.io/resources/swe-book/html/ch21.html — embasa: SemVer como estimativa (superrestringe e superpromete), Lei de Hyrum, travamento e custo de pinning, posição "live at head".
- Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Richard Murphy (orgs.), *Site Reliability Engineering*, cap. 8 "Release Engineering" — https://sre.google/sre-book/release-engineering/ — embasa: builds herméticos e reproduzíveis, artefatos nomeados com versão por hash e assinados, promoção por rótulos de maturidade, metadados de build embutidos nos binários, rastreabilidade por revisão.
- Jez Humble, David Farley, *Continuous Delivery*, caps. 5 (Anatomia do pipeline de implantação) e 13 (Gerenciando componentes e dependências) — (não aberto: citado por conhecimento consolidado) — embasa: construir uma vez e promover o mesmo binário, configuração como entrada separada do artefato, rastreabilidade de ponta a ponta. Regra confirmada pelas fontes abertas acima (SRE, Fowler).

**Artigos/papers**

- Tom Preston-Werner, *Semantic Versioning 2.0.0* — https://semver.org/ — embasa: imutabilidade de versão publicada, regras de incremento, pré-lançamento, metadados de build ignorados na precedência, `0.y.z` como estado instável.
- SLSA, *Build levels (v1.2)* — https://slsa.dev/spec/v1.2/build-track-basics — embasa: níveis de garantia de build, procedência assinada por plataforma hospedada, verificação pelo consumidor.
- SLSA, *Build provenance (v1.2)* — https://slsa.dev/spec/v1.2/build-provenance — embasa: campos de procedência (entradas resolvidas com digest, identidade do construtor, subject), aceitar apenas pares assinante-construtor conhecidos, rejeitar parâmetros externos inesperados.

**Blogs**

- Martin Fowler, *Deployment Pipeline* — https://martinfowler.com/bliki/DeploymentPipeline.html — embasa: estágios com confiança crescente a partir de binários produzidos no primeiro estágio, trilha de auditoria. (A formulação "construir uma vez e promover" vem do livro Continuous Delivery e é implícita no artigo.)

**Sites/guias de referência**

- CalVer — https://calver.org/ — embasa: versionamento por calendário, quando usar, limite de não comunicar quebra de compatibilidade, segmento incremental para múltiplos releases no mesmo dia, cuidado com zeros à esquerda em tags ordenadas lexicalmente.
- Reproducible Builds, *Definition* — https://reproducible-builds.org/docs/definition/ — embasa: definição de build reprodutível, verificação independente por comparação de hash.
- Reproducible Builds, *SOURCE_DATE_EPOCH* — https://reproducible-builds.org/docs/source-date-epoch/ — embasa: instante derivado da revisão no lugar do relógio, fuso fixo, convenção para ferramentas de build.
