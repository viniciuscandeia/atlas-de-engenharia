---
assunto: infraestrutura-e-runtime
topico: configuracao-em-runtime
resumo: "Como a aplicação recebe configuração sem reconstrução: fontes e precedência, esquema tipado validado na partida com falha rápida, padrões seguros, recarga dinâmica, propagação entre instâncias e visibilidade da configuração efetiva."
quando_ler: "ao definir como uma aplicação lê parâmetros de ambiente, ao projetar validação de partida, ao decidir se um parâmetro pode mudar sem reiniciar ou ao investigar incidente causado por configuração."
relacionados: [infraestrutura-e-runtime/02-aplicacao-de-doze-fatores, infraestrutura-e-runtime/05-imagens-de-conteiner, infraestrutura-e-runtime/09-inicializacao-do-processo-e-sinais, infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao, infraestrutura-e-runtime/12-armazenamento-no-runtime, infraestrutura-e-runtime/14-ambientes-e-paridade, infraestrutura-e-runtime/15-infraestrutura-como-codigo, seguranca-por-design, entrega-continua, multi-tenancy, erros-e-validacao, observabilidade-e-operacao]
---
# Configuração em runtime

## Conceitos

**Configuração** é o conjunto de valores que variam entre implantações do mesmo código (endereços de dependências, limites, identidade do ambiente, tempos de espera) e que, por isso, não pertencem ao artefato construído. O artefato é construído uma vez e promovido entre ambientes; a configuração é injetada em cada ambiente. Princípio: **o mesmo artefato roda em qualquer ambiente, e só a configuração muda**. Ver o contrato geral em [Aplicação de doze fatores](./02-aplicacao-de-doze-fatores.md) e a construção do artefato em [Imagens de contêiner](./05-imagens-de-conteiner.md).

Teste prático de separação: se o repositório pudesse se tornar público agora, nenhum valor específico de ambiente nem credencial vazaria, e nenhuma mudança de ambiente exigiria novo build.

**Configuração interna** (composição de módulos, rotas, ligação de dependências no código) não varia por implantação e permanece no código. Misturar as duas é o erro mais comum: tornar tudo configurável aumenta a superfície de erro sem ganho.

**Quatro categorias, ciclos de vida diferentes.** Tratá-las como uma só mistura requisitos incompatíveis:

| Categoria | O que é | Muda quando | Quem muda | Cobertura neste corpus |
|---|---|---|---|---|
| Configuração de ambiente | Onde e como a instância se liga ao mundo (endereços, modo de execução, identidade do ambiente) | Na implantação | Plataforma/operação | Este tópico |
| Parâmetro operacional | Valor de ajuste de comportamento (tamanho de pool, tempo limite, taxa, tamanho de lote) | Em operação, às vezes durante incidente | Operação/desenvolvimento | Este tópico |
| Feature flag | Decisão de ligar ou desligar comportamento de produto, com segmentação e ciclo de vida curto | Durante rollout | Produto/desenvolvimento | [entrega-continua](../entrega-continua/) |
| Segredo | Credencial ou material criptográfico | Por rotação ou comprometimento | Segurança/plataforma | [seguranca-por-design](../seguranca-por-design/) |

Configuração por cliente ou inquilino é outro eixo (dado de negócio, não de implantação): ver [multi-tenancy](../multi-tenancy/).

**Fontes** típicas, da mais estática à mais dinâmica:

1. Padrões compilados no código (valores seguros embutidos).
2. Arquivo de configuração empacotado ou montado no sistema de arquivos da instância.
3. Variáveis de ambiente do processo.
4. Argumentos de linha de comando.
5. Serviço central de configuração (armazém externo consultado pela instância).

**Esquema tipado**: declaração única de cada parâmetro com nome, tipo, unidade, faixa válida, valor padrão, obrigatoriedade e dono. É o ponto onde a validação acontece e a documentação nasce.

**Configuração efetiva**: o resultado final, depois de mesclar todas as fontes pela ordem de precedência, aplicar padrões e converter tipos. É o que o processo de fato usa, e não o que alguém acredita ter configurado.

**Estática versus dinâmica.** Estática é lida na partida e só muda com reinício da instância. Dinâmica pode mudar com a instância viva (recarga a quente). A estática é simples, previsível e coerente com instâncias descartáveis; a dinâmica troca simplicidade por rapidez de reação e cria problemas de consistência e de validação.

**Por que configuração é fonte de incidente.** Erro de configuração se propaga para milhares de instâncias de uma vez, persiste em arquivo (reiniciar não resolve) e muitas vezes não passa por teste como o código passa. Estudos de falhas em sistemas de grande escala apontam configuração entre as principais causas de interrupção, e uma parcela expressiva dos erros de alto impacto é "óbvia" (erro de digitação, valor fora de faixa) e portanto detectável por validação mecânica. O corolário é tratar configuração como código de produção: tipada, validada, revisada, versionada, implantada de forma gradual e reversível.

**Erro latente.** Parâmetros que só são usados em situações raras (failover, rotação de log, backup, tratamento de erro) costumam não ser verificados na partida. O erro fica latente até o pior momento: justamente quando o mecanismo de tolerância a falhas é acionado. Por isso a validação de partida deve cobrir **todos** os parâmetros, inclusive os que a partida não usa.

## Regras

1. **DEVE** manter estrita separação entre código e configuração: nenhum valor que varie por ambiente, nenhum endereço de dependência e nenhuma credencial no código ou no artefato. Porque: o mesmo artefato validado precisa ser promovido sem reconstrução e sem vazar valores.
2. **DEVE** construir o artefato uma vez e injetar a configuração na implantação. Porque: reconstruir por ambiente invalida o que foi testado e abre divergência entre ambientes. Ver [Ambientes e paridade](./14-ambientes-e-paridade.md).
3. **DEVE** definir um esquema tipado e central para a configuração, com tipo, unidade, faixa, padrão, obrigatoriedade e dono de cada parâmetro. Porque: sem esquema, a validação é espalhada, incompleta e a documentação diverge do comportamento.
4. **DEVE** validar toda a configuração efetiva na partida, antes de aceitar tráfego, e **falhar rápido** (encerrar com código de erro e mensagem clara) quando houver erro. Porque: falha na partida é barata e visível; falha tardia ocorre em produção sob carga, muitas vezes em caminho de recuperação.
5. **DEVE** validar também parâmetros que a partida não consome (failover, backup, limites de recuperação): verificar existência e permissão de caminhos, alcançabilidade de endereços quando cabível, consistência entre parâmetros relacionados. Porque: erros latentes em caminhos de tolerância a falhas causam as falhas de maior gravidade e de diagnóstico mais longo.
6. **DEVE** relatar todos os erros de configuração de uma vez, indicando parâmetro, valor recebido (mascarando sensíveis), regra violada e fonte de origem. Porque: corrigir um erro por tentativa de partida é lento e induz correções às cegas.
7. **DEVE** definir uma ordem de precedência explícita, documentada e única entre as fontes. Ordem recomendada, da menor para a maior prioridade: padrões no código, arquivo, variáveis de ambiente, argumentos de linha de comando, e por último, se existir, serviço central. Porque: sem ordem fixa, a mesma chave resolve de forma diferente conforme o ambiente e o conflito é indiagnosticável.
8. **DEVE** escolher padrões seguros: o valor padrão deve ser o mais conservador, nunca o que desliga proteção, amplia exposição ou aponta para recurso de produção. Parâmetro cujo padrão seguro não existe (endereço de banco, por exemplo) **DEVE** ser obrigatório e sem padrão. Porque: a maioria das instâncias aceita o padrão; um padrão perigoso vira configuração de produção.
9. **DEVE** tratar valor ausente de parâmetro obrigatório como erro de partida, e não como vazio ou zero implícito. Porque: ausência silenciosa vira comportamento indefinido.
10. **DEVE** rejeitar chave desconhecida ou obsoleta na validação do pipeline, contra o esquema da versão que vai recebê-la; no processo em execução, alertar de forma proeminente e ignorar a chave. Porque: erro de digitação no nome da chave faz o padrão ser usado sem ninguém perceber; mas, na implantação gradual ou na reversão, a versão antiga recebe chave que só a nova conhece, e rejeitá-la impediria a partida.
11. **DEVE** converter e tipar na borda: o resto do código recebe um objeto de configuração imutável e tipado, nunca texto cru lido de variáveis em qualquer ponto. Porque: leituras espalhadas impedem validação central e dificultam teste.
12. **DEVE** manter segredos fora da configuração comum e fora de logs, injetados por canal próprio, e tratá-los como categoria distinta. Porque: sigilo, rotação e auditoria têm requisitos diferentes. Ver [seguranca-por-design](../seguranca-por-design/).
13. **DEVE** expor a configuração efetiva de cada instância para inspeção (com sensíveis mascarados): no registro da partida, em um ponto de diagnóstico protegido e como identificador de versão em métricas. Porque: "qual configuração está valendo nesta instância" é a primeira pergunta de todo incidente.
14. **DEVE** registrar, em log estruturado na partida, a versão da configuração (somatório de verificação ou revisão) e a origem de cada valor. Porque: permite correlacionar mudança de comportamento com mudança de configuração.
15. **DEVE** versionar a configuração e implantá-la com o mesmo rigor do código: revisão por pares, histórico, implantação gradual e reversão rápida. O processo de entrega está em [entrega-continua](../entrega-continua/). Porque: mudança pequena de configuração pode ter impacto global, e reverter costuma encerrar incidente mais rápido do que corrigir adiante.
16. **DEVE** garantir que o rollback de configuração seja possível: manter a versão anterior imutável e a configuração hermética (não depender de recurso externo mutável cujo valor muda fora do controle). Porque: configuração que referencia estado externo não pode ser revertida de forma determinística.
17. **DEVERIA** granularizar: cada parâmetro é independente das demais, em vez de agrupar valores em "perfis de ambiente" nomeados (desenvolvimento, teste, produção, e depois staging, qa, pessoais). Porque: perfis nomeados explodem combinatoriamente a cada novo ambiente e escondem o que difere. A diferença entre ambientes deve ser lista curta de parâmetros explícitos.
18. **DEVERIA** minimizar a quantidade de parâmetros obrigatórios e expor perguntas próximas do objetivo do usuário, com padrões calculados a partir do ambiente quando possível (por exemplo, dimensionar pool a partir do limite de memória). Porque: cada pergunta obrigatória é uma oportunidade de erro e custo cognitivo; a configuração ideal é a que não precisa existir.
19. **DEVERIA** preferir configuração estática (leitura na partida, mudança por reinício controlado) como padrão do sistema e admitir recarga a quente só para parâmetros explicitamente marcados como dinâmicos. Porque: reiniciar instâncias descartáveis é barato e elimina classes inteiras de inconsistência.
20. **DEVERIA** limitar a configuração dinâmica a parâmetros operacionais de baixo risco e reversíveis (limites de taxa, níveis de log, tempos limite, interruptores de contenção), nunca a identidade, topologia ou esquema de dados. Porque: esses últimos exigem reinicialização coordenada e não toleram mudança parcial.
21. **DEVERIA** reservar capacidade de reversão de contenção: um interruptor operacional que desliga um recurso caro durante incidente deve ser dinâmico, testado e documentado. Porque: é o caso em que a rapidez de reação justifica o custo da recarga.
22. **DEVERIA** versionar o esquema da configuração junto com a aplicação e prever compatibilidade entre a versão da configuração e a versão do código durante a implantação gradual. Porque: durante a transição coexistem instâncias novas e antigas lendo a mesma configuração.
23. **DEVERIA** gerar a configuração final a partir de uma fonte de verdade declarativa e de lógica mínima, e validar a semântica no momento do registro da mudança (caminho existe, unidade correta, faixa plausível, invariantes entre parâmetros), não só na partida. Porque: erro detectado antes de implantar não chega às instâncias.
24. **DEVERIA** manter cópia local da última configuração válida para partir quando o serviço central estiver indisponível. Porque: cache em memória resolve falha durante a execução, mas não falha de partida.
25. **EVITAR** reler variáveis de ambiente ou arquivos espalhados pelo código durante a execução normal. Porque: perde-se o ponto único de validação e a imutabilidade.
26. **EVITAR** condicionar comportamento ao nome do ambiente ("se produção, então..."). Porque: o código passa a ter caminhos que só executam em um ambiente e nunca são testados nos demais.
27. **EVITAR** recarga a quente sem validação prévia e sem rollback automático: a nova configuração só substitui a anterior depois de validada por completo. Porque: aplicar configuração parcial ou inválida a uma instância viva é pior que uma falha de partida.
28. **EVITAR** que toda a frota receba a mudança no mesmo instante. Porque: um erro global derruba tudo de uma vez; implantação em etapas limita o raio de impacto.
29. **EVITAR** colocar dados de negócio, regras que mudam por cliente ou listas grandes em configuração. Porque: são dado, com ciclo de vida, auditoria e escala próprios. Ver [multi-tenancy](../multi-tenancy/) e [armazenamento no runtime](./12-armazenamento-no-runtime.md).
30. **DEVE** cobrir a validação de configuração com testes automatizados e executá-la como etapa da esteira para cada ambiente alvo (verificação da configuração candidata antes de implantar). Porque: é o análogo de teste de código para o artefato que mais causa incidentes. Validação de entrada de usuário é outro tema: ver [erros-e-validacao](../erros-e-validacao/).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Valor varia entre ambientes ou implantações | Externalize como configuração injetada | Mantenha no código como constante nomeada |
| Valor é credencial ou material criptográfico | Trate como segredo por canal próprio ([seguranca-por-design](../seguranca-por-design/)) | Configuração comum |
| Valor liga/desliga comportamento de produto com segmentação | Use feature flag ([entrega-continua](../entrega-continua/)) | Parâmetro operacional |
| Poucas instâncias, pouca variação, mudança só em release | Variáveis de ambiente e/ou arquivo montado, estático | Considere serviço central |
| Muitas aplicações compartilham valores, ou é preciso auditar leitura e versionar centralmente | Serviço central de configuração com cache local e cópia da última versão válida | Evite a complexidade operacional adicional |
| Valores simples e poucos (escalares) | Variáveis de ambiente, uma por parâmetro | Arquivo estruturado montado |
| Valores hierárquicos, listas, blocos extensos | Arquivo estruturado montado, validado por esquema | Variáveis de ambiente achatadas (nomes convencionados) |
| Parâmetro só pode mudar com reinício (identidade, topologia, esquema) | Estático, mudança por implantação gradual | — |
| Parâmetro precisa reagir a incidente em segundos e é reversível | Dinâmico com validação prévia, rollback automático e implantação por etapas | Estático com reinício gradual |
| Mudança dinâmica chega a todas as instâncias | Versione cada configuração e exponha a versão ativa por instância | Aceite convergência eventual e monitore a divergência |
| Requisitos de ordem entre instâncias (todas na mesma versão ao mesmo tempo) | Troque por mudança de versão coordenada (reinício gradual) | Torne o código tolerante a duas versões simultâneas |
| Fonte central indisponível durante a partida | Usar a última configuração válida embarcada ou em cache local, com alerta | Falhar a partida se a configuração for obrigatória e sem cópia |
| Fonte central indisponível durante a execução | Manter a última versão em memória e continuar | Degradar de forma explícita conforme criticidade |
| Duas fontes definem a mesma chave | Aplicar a ordem de precedência definida; registrar a origem vencedora | Nunca deixar a ordem implícita |
| Arquivo montado muda com a instância viva | Recarregar só se o parâmetro estiver marcado como dinâmico, com validação | Ignorar até o próximo reinício e registrar a diferença |
| Arquivo montado por caminho que a plataforma não atualiza (ligação de arquivo único) | Montar o diretório inteiro quando precisar de atualização | Tratar como estático |
| Mudança de configuração precisa de revisão, reversão e rollout | Tratar como implantação ([entrega-continua](../entrega-continua/)) | Edição direta em produção só em emergência, registrada |
| Configuração diferente por inquilino | [multi-tenancy](../multi-tenancy/) | — |

> Nota (posição minoritária): parte da prática recomenda um serviço central de configuração como padrão para tudo. A posição dominante nas fontes é a contrária: variáveis de ambiente e arquivos montados, imutáveis por implantação, são suficientes para a maioria das aplicações, e o serviço central só se justifica quando há compartilhamento entre aplicações, necessidade de auditoria de leitura ou rapidez de mudança, porque adiciona dependência, falha de partida e complexidade operacional.

> Nota (posição minoritária): a abordagem de doze fatores prefere variáveis de ambiente para tudo. A experiência com sistemas maiores mostra que variáveis de ambiente não expressam estruturas hierárquicas, têm limite de tamanho, vazam em listagens de processo e em despejos de diagnóstico, e por isso arquivos estruturados montados e serviços centrais são complementos legítimos. A regra que permanece é a separação entre código e configuração, não o meio.

> Nota (posição minoritária): consistência estrita entre todas as instâncias em mudança dinâmica é desejável em teoria. Na prática, as fontes que distribuem configuração em larga escala adotam entrega ordenada com atraso curto de propagação (da ordem de segundos) e aceitam janela de divergência breve, em vez de coordenar todos ao mesmo tempo.

## Checklist

**Ao planejar**

- [ ] Cada valor foi classificado em: configuração de ambiente, parâmetro operacional, feature flag ou segredo.
- [ ] Existe esquema único com tipo, unidade, faixa, padrão, obrigatoriedade, dono e marcação estático/dinâmico.
- [ ] A ordem de precedência entre fontes está escrita e é a mesma em todos os ambientes.
- [ ] Padrões seguros foram escolhidos; parâmetros sem padrão seguro são obrigatórios.
- [ ] A validação de partida cobre todos os parâmetros, inclusive os usados só em failover, backup e recuperação.
- [ ] A partida falha com mensagem que lista todos os erros e a fonte de cada valor.
- [ ] Os parâmetros dinâmicos foram escolhidos por necessidade real, são reversíveis e de baixo risco.
- [ ] Há plano de propagação: ordem, atraso esperado, etapas, janela de divergência aceita e comportamento quando a fonte central cai.
- [ ] A configuração é versionada, revisada e implantável de forma gradual com reversão.
- [ ] Há cópia local da última configuração válida para a partida com fonte central indisponível.
- [ ] A versão da configuração ativa é exposta por instância (log, métrica e ponto de diagnóstico).
- [ ] Segredos têm canal próprio e nunca aparecem em log, ponto de diagnóstico ou mensagem de erro.
- [ ] A diferença entre ambientes é uma lista curta e explícita de parâmetros.

**Ao revisar**

- [ ] Nenhum valor de ambiente, endereço de dependência ou credencial no código ou no artefato.
- [ ] Nenhuma leitura de variável de ambiente ou arquivo fora da camada de configuração.
- [ ] Nenhum condicional por nome de ambiente.
- [ ] Chaves desconhecidas e obsoletas são rejeitadas no pipeline e alertadas no processo.
- [ ] Valor ausente de parâmetro obrigatório derruba a partida; nenhum zero ou vazio implícito.
- [ ] Teste automatizado cobre configuração válida, inválida, ausente e conflito entre fontes.
- [ ] A validação roda na esteira contra a configuração candidata de cada ambiente.
- [ ] Recarga a quente valida a configuração nova por completo antes de trocar e mantém a anterior se falhar.
- [ ] Mudança de configuração passa por revisão e entrega gradual, com plano de reversão.
- [ ] Os logs da partida registram versão, origem e valores efetivos (sensíveis mascarados).
- [ ] O objeto de configuração é imutável depois da validação.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Artefato diferente por ambiente (build de produção, build de homologação) | Construir uma vez; injetar configuração na implantação |
| Constantes de endereço, credencial ou chave no código | Externalizar; credenciais por canal de segredo |
| Perfis nomeados de ambiente com blocos grandes de configuração duplicada | Parâmetros independentes; só a diferença explícita por ambiente |
| Aplicação inicia com configuração inválida e falha horas depois em caminho de recuperação | Validação completa na partida, inclusive parâmetros latentes; falha rápida |
| Chave digitada errada e a aplicação usa o padrão sem avisar | Rejeitar chave desconhecida no pipeline e alertar no processo; registrar origem de cada valor |
| Mesmo parâmetro com valores diferentes conforme o ambiente, sem ordem de precedência clara | Documentar e fixar a ordem; registrar a fonte vencedora |
| Padrão perigoso (proteção desligada, apontando para produção) | Padrão conservador, ou parâmetro obrigatório sem padrão |
| Leitura de variável de ambiente em dezenas de pontos do código | Camada única de configuração tipada e imutável |
| Condicional "se for produção" espalhado no código | Parametrizar o comportamento; a diferença vira configuração |
| Edição manual de configuração em produção sem revisão nem histórico | Fonte de verdade versionada, revisão e implantação gradual |
| Mudança de configuração aplicada a toda a frota de uma vez | Implantação por etapas com verificação de saúde e reversão |
| Reiniciar a instância "resolve" o problema sem explicar | Registrar a configuração efetiva; investigar divergência entre instância e fonte |
| Instâncias com comportamento diferente sem que ninguém saiba qual configuração cada uma usa | Expor versão da configuração por instância e alertar divergência |
| Recarga a quente aplica configuração parcial ou inválida | Validar tudo antes; troca atômica; manter a anterior em caso de falha |
| Variáveis de ambiente esperadas como dinâmicas (mudam, mas o processo não percebe) | Declarar o parâmetro como estático e reiniciar; ou usar fonte dinâmica |
| Dependência dura de serviço central na partida sem cópia local | Cache local da última versão válida; política explícita de falha |
| Serviço central compartilhado alterado por um time e quebra outro | Escopo e herança de configuração, revisão e implantação testada para todos os consumidores |
| Segredo no mesmo arquivo e no mesmo ponto de diagnóstico que os demais parâmetros | Separar segredo; mascarar sensíveis na exposição da configuração efetiva |
| Configuração lida como texto e convertida tarde, com valor inválido só falhando no uso | Tipar e converter na borda, antes de aceitar tráfego |
| Feature flag, parâmetro e configuração de ambiente tratados como a mesma coisa | Separar por categoria, ciclo de vida e dono |
| Lista grande de dados de negócio na configuração | Mover para armazenamento de dados com ciclo de vida próprio |
| Configuração do código e da infraestrutura divergem por edição manual | Declarativa e versionada; ver [Infraestrutura como código](./15-infraestrutura-como-codigo.md) |

## Exemplo agnóstico

Esquema declarativo (formato neutro), carregamento em camadas e validação de partida.

```
# Esquema (fonte única de verdade)
parametro "banco.endereco"      tipo=texto_url  obrigatorio  sem_padrao      dinamico=nao
parametro "banco.pool_max"      tipo=inteiro    faixa=[1,200] padrao=10       dinamico=nao
parametro "http.timeout_ms"     tipo=inteiro    faixa=[100,60000] padrao=3000 dinamico=sim
parametro "backup.destino"      tipo=caminho    obrigatorio  verifica_escrita=sim  # latente: não é usado na partida
parametro "log.nivel"           tipo=enum[erro,aviso,info,debug] padrao=info  dinamico=sim
regra: pool_max <= limite_de_conexoes_do_banco ; timeout_ms < timeout_do_balanceador

# Carga (precedência crescente)
funcao carregar():
    efetiva = {}; erros = []
    para fonte em [padroes_do_esquema, arquivo_montado, variaveis_de_ambiente, argumentos]:
        para (chave, valor) em fonte.ler():
            se chave nao em esquema: alertar("chave desconhecida", chave, fonte); continuar   # versão antiga convivendo com a nova
            convertido = tentar converter(valor, esquema[chave].tipo)
            se falhou: erros.adicionar(chave, "tipo inválido", fonte); continuar
            efetiva[chave] = (convertido, origem=fonte.nome)
    retornar (efetiva, erros)

funcao validar(efetiva):
    erros = []
    para p em esquema:
        v = efetiva.obter(p.nome)
        se v ausente e p.obrigatorio:                  erros.adicionar(p.nome, "ausente")
        senao se v fora de p.faixa:                     erros.adicionar(p.nome, v, "fora da faixa")
        se p.verifica_escrita e nao pode_escrever(v):   erros.adicionar(p.nome, v, "sem permissao")  # erro latente
    para regra em esquema.regras: se nao regra(efetiva): erros.adicionar(regra.nome)
    retornar erros

# Partida: falha rápida, todos os erros de uma vez
(efetiva, erros_de_carga) = carregar()
erros = erros_de_carga + validar(efetiva)
se erros nao vazio:
    log.erro(erros mascarando segredos); sair(codigo=2)         # não abre porta, não aceita tráfego
config = congelar(efetiva)                                       # imutável, tipada
log.info("config_ativa", versao=hash(config), origem_por_chave=config.origens)
expor_diagnostico("/config_efetiva", config.mascarada())         # protegido, sem segredos
iniciar_servidor(config)

# Recarga a quente (somente parâmetros dinamico=sim)
ao_mudar(fonte_dinamica, nova):                                  # uma recarga por vez
    (candidata, erros_de_carga) = mesclar(config, nova)          # chave desconhecida só alerta; tipo inválido ou parâmetro não dinâmico vira erro
    erros = erros_de_carga + validar(candidata)
    se erros nao vazio:
        log.aviso("recarga rejeitada", erros); metrica.incrementar("config_recarga_falha"); retornar   # mantém a anterior
    config = congelar(candidata)                                 # troca atômica
    metrica.registrar("config_versao", hash(config))
```

## Referências

**Livros**

- Betsy Beyer et al., *The Site Reliability Workbook*, capítulo "Configuration Design and Best Practices" — https://sre.google/workbook/configuration-design/ — embasa: configuração como interface; reduzir perguntas obrigatórias; padrões seguros; separação entre dados e lógica; validação semântica; propriedade e versionamento; implantação gradual, rollback e configuração hermética.

**Artigos/papers**

- Tianyin Xu et al., "Early Detection of Configuration Errors to Reduce Failure Damage", OSDI 2016 — https://files.usenix.org/s3fs-public/cdn/osdi16-xu.pdf — embasa: erros de configuração latentes, validação de partida de todos os parâmetros críticos, proporção de configurações sem verificação inicial e peso desses erros nos incidentes de maior gravidade; erro de configuração replicado em muitos nós; parcela de erros "óbvios" em incidentes de alto impacto.
- Chunqiang Tang et al., "Holistic Configuration Management at Facebook", SOSP 2015 — https://sigops.org/s/conferences/sosp/2015/current/2015-Monterey/printable/008-tang.pdf — embasa: configuração como código com validadores de invariantes, revisão, teste de canário por fases, distribuição em modelo de empurrar com cache local em disco para disponibilidade, propagação em segundos, e a distinção entre configuração e controle de lançamento de funcionalidades.

**Blogs**

- The Twelve-Factor App, fator III "Config" — https://12factor.net/config — embasa: estrita separação entre código e configuração, teste de repositório aberto, variáveis de ambiente granulares e independentes, e a crítica a perfis de ambiente nomeados.

**Sites/guias de referência**

- Azure Architecture Center, "External Configuration Store pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/external-configuration-store — embasa: armazém central de configuração, cache e expiração, versionamento, escopo e herança, comportamento em erro ou ausência, separação entre configuração e segredo, auditoria de leitura, cópia da última configuração válida para partida com armazém indisponível, e quando não usar.
- Documentação do Kubernetes, "ConfigMaps" — https://kubernetes.io/docs/concepts/configuration/configmap/ — embasa: configuração injetada como variável de ambiente (não atualizada após o início) ou como arquivo montado (atualizado com atraso), montagem de arquivo único sem atualização, limite de tamanho, configuração imutável como proteção contra mudança acidental, e a separação entre configuração não confidencial e segredo.
