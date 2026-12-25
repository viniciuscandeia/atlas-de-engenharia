---
assunto: entrega-continua
topico: implantacao-declarativa-e-entrega-de-configuracao
resumo: "Implantação por reconciliação de um estado desejado versionado (em vez de empurrão imperativo) e tratamento de toda mudança de configuração, flag e dado de referência como mudança de produção, com revisão, validação, exposição gradual e reversão."
quando_ler: "ao desenhar como uma versão chega a cada ambiente, ao decidir onde vive o estado de implantação, ao detectar desvio entre o declarado e o real, ou ao criar qualquer caminho que propague configuração ou dado de referência para toda a frota de uma vez"
relacionados: [entrega-continua/04-pipeline-de-implantacao, entrega-continua/05-versionamento-e-gestao-de-artefatos, entrega-continua/07-feature-flags, entrega-continua/08-estrategias-de-implantacao, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/12-rollback-e-roll-forward, entrega-continua/14-governanca-de-mudancas, infraestrutura-e-runtime, seguranca-por-design]
---
# Implantação declarativa e entrega de configuração como mudança

## Conceitos

**Implantação imperativa por empurrão (push).** O pipeline executa uma sequência de passos ("copie o artefato, troque a versão, reinicie") com credenciais de escrita no ambiente-alvo. O estado do ambiente é o resultado acumulado dos passos já executados. O pipeline só sabe o que fez, não o que existe agora.

**Implantação declarativa por reconciliação (pull).** Um documento descreve o *resultado* desejado ("serviço S na versão V, com N réplicas e estas configurações"). Um agente que roda dentro ou ao lado do ambiente-alvo lê o documento, observa o estado real, calcula a diferença e age para eliminá-la, em laço contínuo. O pipeline deixa de implantar: ele apenas altera o documento.

Os quatro princípios reconhecidos para esse modelo:

1. **Declarativo**: o estado desejado é descrito como resultado, não como passos.
2. **Versionado e imutável**: o estado desejado fica em um armazém que preserva o histórico completo e não permite reescrevê-lo.
3. **Puxado automaticamente**: agentes buscam o estado desejado na fonte, a fonte não empurra.
4. **Continuamente reconciliado**: agentes observam o estado real o tempo todo e tentam aplicar o desejado.

**Estado desejado versus estado real.** Estado desejado é o que o armazém versionado declara. Estado real é o que está rodando. **Desvio (drift)** é qualquer divergência entre os dois: alteração manual, falha parcial de aplicação, recurso criado fora do processo, efeito colateral de outro automatismo. A reconciliação existe para tornar o desvio detectável e corrigível por padrão.

**Repositório de código versus repositório de estado.** Código-fonte muda por razões de produto e dispara build. O estado de implantação (qual versão, qual configuração, em qual ambiente) muda por razões operacionais e dispara reconciliação. Misturar os dois acopla o ritmo do desenvolvimento ao ritmo da operação e faz cada commit de código parecer uma implantação.

**Configuração é código que não passou pelo compilador.** Uma mudança de configuração altera o comportamento de produção com o mesmo poder de uma mudança de código, é mais difícil de testar e costuma ter menos rigor de revisão. A literatura de operação de grande escala é consistente: mudanças de configuração dominam as causas-raiz de interrupções. Vale para configuração de aplicação, flags, limites, regras, listas, tabelas de preços, dados de referência e arquivos gerados automaticamente por outros sistemas.

**Blast radius da propagação.** O dano de uma configuração ruim é proporcional ao número de instâncias que a recebem antes de alguém notar. Um canal que entrega a mudança a toda a frota em segundos transforma um erro local em interrupção global. O objetivo operacional dominante é impedir impacto simultâneo em múltiplas regiões ou células.

## Regras

### Modelo de implantação

1. **DEVE** descrever o estado desejado de cada ambiente em um documento declarativo versionado, com histórico completo e autoria rastreável. Porque: o documento é a fonte única de verdade, a trilha de auditoria e o ponto de reversão.
2. **DEVE** tornar o estado desejado a única interface de mudança do ambiente: toda alteração é um commit no armazém, nunca um comando manual no ambiente. Isso inclui a reversão automática: ela deixa no armazém um commit de reversão ou a marca durável de que aquele commit foi reprovado. Porque: alteração por fora cria desvio invisível e invalida a reversão, e o laço reaplicaria o commit ruim na volta seguinte.
3. **DEVERIA** preferir agente de reconciliação por pull a pipeline com credencial de escrita no ambiente. Porque: o ambiente não expõe interface de escrita à rede do pipeline, a superfície de ataque cai e o agente continua corrigindo desvio entre execuções do pipeline.
4. **DEVE** separar o armazém de estado de implantação do repositório de código da aplicação quando houver mais de um ambiente ou mais de um time operando. Porque: permite política de acesso, revisão e ritmo próprios, e evita que build dispare implantação por efeito colateral.
5. **DEVE** fazer o pipeline de integração terminar publicando um artefato imutável e propondo (por mudança revisável) a nova referência de versão no armazém de estado. Porque: build e implantação passam a ter fronteira nítida e cada promoção fica registrada.
6. **DEVE** referenciar artefatos por identificador imutável (resumo criptográfico ou versão fixa), nunca por rótulo mutável. Porque: rótulo mutável quebra a garantia de que o declarado é o que roda.
7. **EVITAR** deixar o agente aplicar mudança sem observação de saúde. Porque: reconciliação cega converte um commit ruim em propagação automática ruim. Falta de dado de saúde não é saúde: o commit só vira "aprovado" depois de observação positiva, contada a partir do momento em que o ambiente chegou a ele.
8. **EVITAR** estado desejado que dependa de valores externos mutáveis no momento da avaliação (consulta de rede, relógio, reserva de recurso). Porque: avaliação não hermética produz resultados diferentes a cada execução e torna a reversão não confiável.

### Promoção entre ambientes

9. **DEVE** promover o mesmo artefato pelos ambientes e variar somente a configuração declarada de cada um. Porque: o que foi testado é o que vai para produção.
10. **DEVE** expressar a promoção como mudança no armazém de estado (alterar a referência de versão do ambiente seguinte), com a evidência de verificação do ambiente anterior anexada. Porque: promoção vira ato auditável e reversível.
11. **DEVERIA** manter a diferença entre ambientes em camadas explícitas: base comum mais sobreposição pequena por ambiente. Porque: sobreposições grandes escondem divergência e quebram a paridade.
12. **DEVERIA** automatizar a promoção para ambientes não produtivos e exigir aprovação ou janela para produção, conforme o risco. Porque: velocidade onde o risco é baixo, controle onde o dano é alto.
13. **EVITAR** ramos de longa duração por ambiente como mecanismo de promoção quando diretórios ou camadas de sobreposição resolvem. Porque: ramos divergem, exigem fusões repetidas e dificultam ver o que difere entre ambientes. (Ver nota minoritária.)

### Desvio

14. **DEVE** detectar desvio continuamente comparando estado real e estado desejado, e tratar a divergência como evento operacional com dono. Porque: desvio não detectado invalida toda suposição sobre o que está em produção.
15. **DEVE** decidir, por classe de recurso, entre correção automática do desvio e apenas alerta. Porque: correção automática de recurso com estado ou de ajuste emergencial feito por humano pode desfazer uma mitigação em andamento.
16. **DEVE** prever um mecanismo de suspensão temporária e auditada da reconciliação por recurso (modo de emergência). Porque: durante incidente o operador precisa alterar o real sem que o agente desfaça, e a suspensão precisa expirar e deixar rastro.
17. **DEVERIA** ao concluir o incidente transformar toda alteração emergencial em commit no armazém ou revertê-la. Porque: caso contrário o desvio fica permanente ou é apagado na próxima reconciliação.
18. **DEVERIA** declarar também o que o agente deve ignorar (campos preenchidos por outros automatismos, como número de réplicas controlado por escalonamento automático). Porque: sem isso o agente briga com outros controladores e gera falso desvio permanente.

### Configuração como mudança

19. **DEVE** versionar toda configuração de produção, inclusive a alterada por interface ou API, com autor, motivo e estado resultante registrados. Porque: sem histórico não há reversão confiável nem análise de incidente.
20. **DEVE** submeter toda mudança de configuração, flag, limite, regra e dado de referência ao mesmo rigor de revisão por par que o código. Porque: o poder de causar interrupção é equivalente.
21. **DEVE** validar a configuração antes da propagação: sintaxe, esquema, rejeição de campos fora do esquema versionado junto da configuração, limites de tamanho e faixa, regras semânticas do domínio (unidades, referências existentes), e executar as mesmas verificações no pré-commit e no pipeline. A rejeição de campo desconhecido vale **antes** da publicação, não no consumidor em execução. Porque: a maioria dos erros de configuração é detectável estaticamente a custo quase nulo.
22. **DEVE** tratar arquivos de configuração e dados gerados por outro sistema como entrada não confiável, com validação igual à de entrada de usuário. Porque: um gerador que muda de comportamento (por permissão, esquema ou volume) propaga o defeito a toda a frota sem barreira.
23. **DEVE** propagar mudança de configuração em etapas (uma instância, uma célula, uma região, o restante) com tempo de observação entre etapas e avaliação automática de saúde. Porque: é o único meio de descobrir o erro com blast radius pequeno.
24. **DEVE** associar reversão automática a sinal de saúde (taxa de falha, latência, erros em log, falha de leitura da própria configuração). A reversão volta ao último commit **aprovado**, registra o reprovado antes de agir e não o tenta de novo sem commit novo (mesmo limite de [12](./12-rollback-e-roll-forward.md), regra 26). Porque: reversão manual depende de detecção humana, que é lenta durante propagação em segundos.
25. **DEVE** garantir que o consumidor rejeite configuração inválida mantendo a última válida conhecida, em vez de falhar ou parar de processar, e que **ignore, com alerta visível,** campos que desconhece, rejeitando só o que viola o que ele conhece (é a alternativa admitida em [configuração em runtime](../infraestrutura-e-runtime/13-configuracao-em-runtime.md), regra 10). Porque: durante a troca, a versão antiga recebe chaves criadas para a nova e, se as rejeitasse, congelaria na configuração anterior; limite rígido sem tratamento transforma entrada ruim em queda; configuração corrompida deve cair para um padrão seguro conhecido.
26. **DEVE** manter canal de propagação único e uniforme para configuração e código, ou proibir canais "rápidos" sem etapas. Porque: o atalho global é o que o incidente recorrente usa; a mudança "pequena" ou "só de desativação" é a que mais evita o rigor.
27. **DEVERIA** tornar a configuração hermética: a avaliação produz o mesmo resultado em qualquer lugar e momento, sem consultar recursos mutáveis. Porque: reverter configuração que depende de estado externo não restaura o comportamento anterior.
28. **DEVERIA** manter interface de autoria de alto nível separada dos dados estáticos que o sistema consome, gerando os dados por compilação determinística revisável. Porque: permite análise, validação e múltiplas interfaces sem acoplar o formato ao interno do sistema.
29. **DEVERIA** dar a cada trecho de configuração um dono explícito. Porque: sem dono não há quem revise, quem responda e quem remova o que ficou sem uso.
30. **DEVERIA** permitir que mudanças que podem retirar o controle do operador (regra de acesso, rede, autenticação) tenham confirmação ou reversão automática por tempo. Porque: erro nesse tipo de mudança impede a própria correção.
31. **DEVE** prever procedimento de emergência (break-glass) que não dependa do sistema que está falhando. Porque: dependência circular entre a correção e o componente quebrado prolonga o incidente.
32. **DEVE** respeitar janelas e bloqueios de implantação também para configuração: bloquear propagação enquanto alarme agregado do serviço estiver ativo. Porque: configuração nova sobre sistema já degradado confunde a causa.
33. **EVITAR** o parâmetro novo sem necessidade comprovada e sem padrão seguro. Porque: cada opção aumenta a superfície de erro, e a maioria dos usuários nunca altera o padrão, então o padrão ruim causa dano amplo.

### Dados de referência

34. **DEVE** versionar dados de referência (tabelas de preços, listas, taxonomias, regras de negócio parametrizadas) e entregá-los pelo mesmo pipeline de configuração, com validação de esquema e de consistência. Porque: carregam o mesmo risco e costumam ser editados com menos controle.
35. **DEVERIA** publicar dado de referência com versão e permitir que consumidores migrem em ritmo próprio quando houver mudança incompatível. Porque: troca simultânea de todos os consumidores é propagação de uma vez disfarçada. Ver [compatibilidade entre versões](./10-compatibilidade-entre-versoes-durante-a-implantacao.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há mais de um ambiente e se exige auditoria e reversão simples | Estado desejado versionado com agente de reconciliação por pull | Pipeline imperativo, mas com o mesmo documento versionado como entrada e verificação periódica de desvio |
| O ambiente-alvo não aceita agente próprio (legado, rede isolada) | Push controlado, executado por um único ator, idempotente, lendo o estado desejado versionado | Agente leve que apenas reporta desvio |
| Time único, um ambiente, baixa frequência | Repositório único com diretório de estado separado do código | Separar em dois repositórios quando surgirem políticas de acesso ou ritmos distintos |
| Mudança de código precisa levar junto mudança de estado (nova configuração obrigatória) | Duas mudanças ordenadas: primeiro esquema e configuração com a chave nova, que o código antigo ignora; depois o código. Chave que o código novo exige segue as três fases de [10](./10-compatibilidade-entre-versoes-durante-a-implantacao.md) | Mudança única apenas se a configuração for embutida no artefato |
| Desvio detectado em recurso sem estado | Corrigir automaticamente | Em recurso com estado ou sob mitigação humana: alertar e exigir decisão |
| Configuração muda com frequência alta e baixo risco isolado (flags, limites) | Mesmo pipeline escalonado, com etapas mais curtas e tempo de observação proporcional | Nunca um canal sem etapas |
| Configuração é avaliada em tempo de build | Reavaliar e reimplantar para mudar; ganho em reversão e reprodutibilidade | Avaliação em tempo de execução só com validação, versionamento e propagação escalonada equivalentes |
| Configuração gerada automaticamente por outro sistema | Validar como entrada externa e propagar em etapas com limite de variação (tamanho, contagem, delta) | Se o gerador for crítico, adicionar chave de desligamento por funcionalidade |
| Mudança urgente de correção | Reduzir (não eliminar) tempo de observação com revisão sênior, conjunto mínimo e monitoramento ativo | Seguir a cadência padrão |
| Incidente com possível causa em mudança recente | Reverter a mudança antes de tentar corrigir à frente | Corrigir à frente apenas se reverter for impossível ou mais arriscado. Ver [rollback e roll-forward](./12-rollback-e-roll-forward.md) |

> Nota (posição minoritária): parte da prática de reconciliação usa um ramo por ambiente para promover (mesclar o ramo de homologação no de produção). Outra parte defende diretórios ou sobreposições em um único ramo, por evitar divergência entre ramos. A posição adotada aqui é a segunda, por tornar a diferença entre ambientes visível em um único lugar.

> Nota (posição minoritária): a reconciliação pura por pull é a posição dominante nas diretrizes do modelo. Parte dos times mantém um pipeline que empurra e usa o agente só para detectar desvio. Funciona, mas perde a propriedade de que o ambiente não expõe interface de escrita ao pipeline.

> Nota (posição minoritária): "o mínimo possível de configuração" é a diretriz dominante de projeto de configuração, mas sistemas muito heterogêneos precisam de sobreposição por usuário avançado. O compromisso é padrão dinâmico seguro mais sobreposição opcional.

## Checklist

**Ao planejar**

- [ ] Existe um documento declarativo versionado por ambiente que descreve versão e configuração desejadas?
- [ ] O armazém de estado é separado do código, com política de acesso e revisão próprias?
- [ ] O agente de reconciliação tem escopo de leitura e escrita limitado ao seu ambiente?
- [ ] A promoção entre ambientes é uma mudança revisável no armazém, com evidência do ambiente anterior?
- [ ] Os artefatos são referenciados por identificador imutável?
- [ ] Está definido, por classe de recurso, se o desvio é corrigido ou só alertado?
- [ ] Existe modo de emergência com expiração e rastro?
- [ ] Todo canal que propaga configuração, flag ou dado de referência passa por etapas, com observação e reversão automática? Há algum canal global instantâneo? Se houver, está desativado ou sob o mesmo controle?
- [ ] Toda configuração tem dono, esquema, validação no pré-commit e no pipeline, e limites de tamanho e faixa?
- [ ] O consumidor mantém a última configuração válida quando recebe uma inválida?
- [ ] Dados gerados por outro sistema são validados como entrada externa?
- [ ] Há procedimento de emergência independente do componente que pode estar falhando?

**Ao revisar**

- [ ] A mudança de configuração foi revisada por par com o mesmo critério que código (testes, monitoramento já cobrindo, reversão segura)?
- [ ] A mudança é hermética e reversível por restauração da versão anterior?
- [ ] A propagação prevista tem primeira etapa pequena e tempo de observação proporcional à frequência dos sinais?
- [ ] Os alarmes de saúde estão ligados à reversão automática e escopados à etapa pequena?
- [ ] Mudança "só de desativação" ou "só de limite" passou pelo mesmo caminho?
- [ ] Houve alteração manual no ambiente? Foi convertida em commit ou revertida?
- [ ] O dado de referência alterado tem versão e consumidores que toleram a versão antiga e a nova?
- [ ] O estado real foi comparado ao desejado depois da mudança, sem desvio residual?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Ambiente alterna entre a versão ruim e a anterior a cada volta do reconciliador | Marcar o commit como reprovado no armazém antes de reverter; uma tentativa por commit; aplicar o último aprovado |
| Pipeline com credencial de escrita de produção e comandos em sequência fixa | Mover o estado para documento declarativo e aplicar por agente de reconciliação |
| Operador altera o ambiente manualmente e ninguém sabe o que difere do declarado | Reconciliação contínua com alerta de desvio e política de correção por classe |
| Agente desfaz, em minutos, a mitigação feita à mão durante incidente | Modo de emergência auditado, com expiração, e conversão posterior em commit |
| Cada ambiente tem um ramo e a promoção é uma fusão com conflitos | Camadas base mais sobreposição pequena em um único ramo, promoção por alteração de referência |
| Commit de código dispara implantação direta em produção sem mudança no estado | Pipeline publica artefato e propõe mudança no armazém de estado |
| Referência de versão por rótulo mutável | Identificador imutável |
| Configuração editada em interface administrativa sem histórico | Toda alteração gera commit versionado, ou a interface grava no armazém |
| Canal de configuração que atinge toda a frota em segundos, "porque é só configuração" | Mesmo pipeline escalonado de código, com observação e reversão automática |
| Arquivo gerado por job cresce e derruba os consumidores em toda a frota | Validar tamanho, contagem e delta no produtor e no consumidor, manter última válida, propagar em etapas |
| Consumidor falha ao ler configuração inválida e para de atender | Rejeitar a nova, manter a última válida, emitir alerta, cair para padrão seguro quando não houver anterior |
| Mudança de desativação de ferramenta ou regra tratada como segura e enviada global | Aplicar o mesmo escalonamento, pois o caminho de código que ela exercita pode nunca ter sido testado |
| Flag ou limite alterado em produção sem revisão e sem dono | Revisão por par, dono explícito, expiração de flag. Ver [feature flags](./07-feature-flags.md) |
| Configuração avaliada consultando recursos externos no momento da aplicação | Avaliação hermética, valores resolvidos antes e versionados |
| Muitas opções sem uso e padrões ruins | Reduzir parâmetros, padrões dinâmicos seguros, remover o que ninguém usa |
| Correção durante o incidente é feita à frente, em vez de reverter a mudança | Reverter primeiro, corrigir à frente depois |
| Dependência circular entre o acesso de emergência e o sistema quebrado | Break-glass independente e exercitado periodicamente |
| Dado de referência substituído para todos os consumidores ao mesmo tempo | Publicar versionado e migrar consumidores por etapas |

## Exemplo agnóstico

Estrutura do armazém de estado (separado do repositório de código):

```
estado/
  base/
    servico-pedidos.yaml        # forma comum
  ambientes/
    dev/       sobreposicao.yaml
    homolog/   sobreposicao.yaml
    prod/      sobreposicao.yaml
```

Estado desejado de produção (declarativo):

```
servico: pedidos
artefato: registro/pedidos@sha256:9f3a...    # imutável
replicas: 12
configuracao:
  limite_requisicoes_por_segundo: 800
  tempo_maximo_chamada_ms: 1500
  versao_tabela_precos: 2026-12-01.3
dono: time-pedidos
```

Fluxo de promoção:

```
CI(codigo) -> publica artefato imutável A
CI -> abre mudança no estado/ambientes/dev: artefato = A
reconciliador(dev) aplica; verificação pós-implantação passa
automação -> abre mudança em homolog: artefato = A (evidência anexada)
reconciliador(homolog) aplica; verificação passa
humano ou política aprova -> mudança em prod: artefato = A
reconciliador(prod) aplica em etapas
```

Laço do reconciliador:

```
a cada intervalo, e a cada novo commit:
  se ambiente.em_emergencia(recurso): continuar
  desejado = ler(armazem, ambiente)              # commit mais recente
  situacao = armazem.situacao(desejado, ambiente)   # nova, em_teste, aprovado ou reprovado; durável
  se situacao == reprovado:
     alertar_dono_uma_vez(desejado)
     desejado = armazem.ultimo_aprovado(ambiente)
     se desejado == nulo: suspender(recurso); acionar_plantao(); continuar   # não há para onde voltar
     situacao = aprovado
  real = observar(ambiente)
  se recurso.politica == "alertar":
     se desejado != real: emitir(desvio)
     continuar
  se situacao == nova:
     armazem.marcar(desejado, ambiente, em_teste, inicio = agora())   # antes de aplicar
  se desejado != real:
     armazem.limpar_convergencia(desejado, ambiente)                  # a observação recomeça
     aplicar(diferenca(desejado, real))                               # também corrige desvio
  se situacao == aprovado: continuar
  # a observação conta de quando o ambiente chegou ao desejado, não de antes de aplicar:
  # senão uma queda ou aplicação lenta aprovaria o commit com a saúde da versão anterior
  se armazem.convergiu_em(desejado, ambiente) == nulo e observar(ambiente) == desejado:
     armazem.marcar_convergencia(desejado, ambiente, agora())         # durável
  t0 = armazem.convergiu_em(desejado, ambiente)

  s = SEM_DADOS se t0 == nulo senao saude(ambiente, desde = t0)       # OK, PIOR ou SEM_DADOS
  se s == OK e observacao_minima_cumprida(desde = t0):
     armazem.marcar(desejado, ambiente, aprovado)
  senao se s == PIOR ou agora() - armazem.inicio(desejado) > LIMITE_TOTAL:   # aplicar + observar
     armazem.marcar(desejado, ambiente, reprovado)                    # antes de reverter
     # a reversão acontece pelo ramo "reprovado", nesta volta ou depois de uma queda
     reconciliar_de_novo_agora()
```

Propagação de mudança de configuração (mesmo caminho do código):

```
mudanca = commit(configuracao)
validar(mudanca):                          # pré-commit e pipeline
  esquema, campos_fora_do_esquema_versionado, faixas, tamanho_maximo, regras_do_dominio
revisar(mudanca): par aprova
etapas = [uma_instancia, uma_celula, uma_regiao_baixa_carga, demais_regioes_em_ondas]
para cada etapa em etapas:
  aplicar(mudanca, etapa)
  r = observar(etapa, minimo_trafego, tempo_de_observacao, tempo_maximo)
  se r != LIMPA ou consumidor_rejeitou(mudanca):   # alarme, ou sem dados até o tempo máximo
     marcar(mudanca, reprovada)            # durável, antes de reverter; retomada após queda não reaplica
     reverter(todas_as_etapas_aplicadas)   # automático, para a última configuração aprovada
     pausar_e_chamar_dono
     parar
consumidor.ao_receber(config):
  alertar_se_houver(campos_desconhecidos(config))   # ignora com alerta, não rejeita
  se viola(config, o_que_este_codigo_conhece): manter(ultima_valida); alertar
```

Regra de limite de variação para dado gerado:

```
produtor: se tamanho(novo) > 1.5 * tamanho(anterior) ou contagem(novo) > limite: bloquear publicação
consumidor: se tamanho(novo) > teto: rejeitar e manter anterior
```

## Referências

**Livros**

- Betsy Beyer, Niall Richard Murphy, David Rensin, Kent Kawahara, Stephen Thorne (org.), *The Site Reliability Workbook*, cap. 14 "Configuration Design and Best Practices" — https://sre.google/workbook/configuration-design/ — embasa: configuração como interface humano-computador, mínimo de parâmetros, validação semântica, versionamento com dono, rollout gradual, reversão rápida, configuração hermética, proteção contra perda de controle.
- Idem, cap. 15 "Configuration Specifics" — https://sre.google/workbook/configuration-specifics/ — embasa: mudanças de configuração dominam causas-raiz de interrupção, validação logo após a avaliação e no pré-commit, rejeição de campos desconhecidos, avaliação hermética, distribuição de configuração, versionamento de bibliotecas.
- Idem, cap. 16 "Canarying Releases" — https://sre.google/workbook/canarying-releases/ — embasa: canário aplica-se a qualquer tipo de mudança (configuração, flags), tamanho, duração, escolha de métricas, comparação canário versus controle, reversão.
- Jez Humble, David Farley, *Continuous Delivery* (resumo oficial dos padrões pelo site do livro) — https://continuousdelivery.com/implementing/patterns/ — embasa: ambientes configurados exclusivamente a partir de configuração versionada, construir o artefato uma vez e promover o mesmo pelos ambientes, implantar do mesmo modo em todo ambiente, desacoplar implantação e liberação.
- Billy Yuen, Alexander Matyushentsev, Todd Ekenstam, Jesse Suen, *GitOps and Kubernetes* — https://www.manning.com/books/gitops-and-kubernetes — embasa: pipelines que rastreiam mudanças, revertem erros e auditam implantações, ramificação e configuração por ambiente (apenas a página oficial foi aberta; capítulos de amostra retornaram acesso negado) (não aberto: citado por conhecimento consolidado, capítulos sobre drift, repositórios de estado e promoção por ambiente; as regras correspondentes estão confirmadas pelos princípios do OpenGitOps).

**Artigos/papers**

- OpenGitOps, "GitOps Principles" — https://opengitops.dev/ — embasa: os quatro princípios (declarativo, versionado e imutável, puxado automaticamente, continuamente reconciliado), a noção de reconciliação e de desvio.
- Amazon Builders' Library, "Automating safe, hands-off deployments" — https://builder.aws.com/content/3ErTKQOTKc5NIw031UePBPxTQ6I/automating-safe-hands-off-deployments (endereço original: https://aws.amazon.com/builders-library/automating-safe-hands-off-deployments/, redireciona para o anterior) — embasa: estágios de teste e produção, ondas por região e célula, estágio de uma caixa, tempo de observação após cada onda, reversão automática por alarme, bloqueio por alarme agregado, configuração em pipeline próprio com o mesmo escalonamento do código, janelas de implantação, objetivo de evitar impacto simultâneo em múltiplas regiões.

**Blogs**

- Cloudflare Blog, "Cloudflare outage on December 5, 2025" — https://blog.cloudflare.com/5-december-2025-outage/ — embasa: mudança de configuração por sistema global sem rollout gradual propagada em segundos, compromisso de aplicar rollout gradual, validação de saúde e reversão rápida a dados de configuração, falha aberta para configuração inválida, break-glass.
- Cloudflare Blog, "Cloudflare outage on November 18, 2025" — https://blog.cloudflare.com/18-november-2025-outage/ — embasa: arquivo gerado automaticamente que dobrou de tamanho e foi propagado à rede toda, limite rígido sem tratamento, tratar configuração gerada como entrada externa, chaves de desligamento globais.
- Cloudflare Blog, "Code Orange: Fail Small" — https://blog.cloudflare.com/fail-small-resilience-plan/ — embasa: controles de mudança para configuração, implantação mediada por saúde com métricas definidas pelo dono do serviço, reversão automática, queda para padrões validados, revisão de break-glass e dependências circulares.
- Engineering at Meta, "Trust But Canary: Configuration Safety at Scale" — https://engineering.fb.com/2026/04/08/security/trust-but-canary-configuration-safety-at-scale-meta-tech-podcast/ — embasa (apenas descrição do episódio): rollout progressivo e canário para configuração, sinais de saúde para detectar regressão cedo.

**Sites/guias de referência**

- OpenGitOps — https://opengitops.dev/ — embasa: definição do modelo e sua separação conceitual entre estado desejado e agentes de reconciliação.
- Google SRE — https://sre.google/ — embasa: capítulos do Workbook citados acima.
- Continuous Delivery (site do livro) — https://continuousdelivery.com/implementing/patterns/ — embasa: padrões de configuração versionada e promoção do mesmo artefato.
