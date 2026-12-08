---
categoria: incidentes
slug: mudanca-de-configuracao-derrubou-tudo
titulo: "Uma mudança de configuração publicada globalmente derrubou tudo: como responder e prevenir?"
dificuldade: staff
frequencia: alta
atlas: [entrega-continua/13-implantacao-declarativa-e-entrega-de-configuracao, entrega-continua/07-feature-flags, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/12-rollback-e-roll-forward, entrega-continua/14-governanca-de-mudancas, infraestrutura-e-runtime/13-configuracao-em-runtime, observabilidade-e-operacao/18-gestao-de-incidentes, observabilidade-e-operacao/23-intervencoes-manuais-seguras-em-producao]
---

# Uma mudança de configuração publicada globalmente derrubou tudo: como responder e prevenir?

## Cenário

Às 13h42 uma mudança de configuração (uma regra de firewall de aplicação, um parâmetro de roteamento, uma lista de bloqueio, um *feature flag*) é aprovada, passa na integração contínua e é distribuída **para toda a frota em segundos** por um sistema de configuração global. Às 13h45 disparam alertas: erros 5xx em todas as regiões, queda abrupta de tráfego, CPU a 100% nos nós de borda. Não houve *canary*, porque "é só configuração".

Dois casos públicos mostram o padrão. Em 2 de julho de 2019, a Cloudflare publicou globalmente uma regra de WAF com uma expressão regular de retrocesso explosivo, consumiu CPU em todos os núcleos que atendiam HTTP e causou cerca de 27 minutos de 502. Em 5 de dezembro de 2025, desativar uma ferramenta interna de teste do WAF pelo sistema global de configuração, sem *rollout* gradual, acionou um erro latente de código e causou cerca de 25 minutos de HTTP 500 em 28% do tráfego. O ponto em comum: **configuração é código que não passa pela disciplina de entrega do código.**

## Perguntas a fazer

- **O que mudou, quando e quem mudou?** Há um registro de mudanças? A queda começa logo após a distribuição de uma configuração?
- **O alcance é total ou parcial?** Todas as regiões ou só as que receberam a mudança?
- **Dá para reverter a mudança agora?** Há versão anterior conhecida como boa, e a reversão é instantânea ou também leva minutos?
- **As ferramentas para operar o incidente dependem do sistema caído?** (acesso interno, VPN, painel, autenticação, comunicação).
- **Existe uma chave de desligamento global** (*kill switch*) para o componente afetado? Ela já foi exercitada?
- **É ataque ou erro interno?** Descartar rapidamente (tráfego anormal? origem externa?) para não perder tempo.
- **Qual é o impacto para o cliente e o nosso SLO?** Define severidade e comunicação.

## Mitigação imediata

Regra: **reverter a última mudança conhecida antes de entender o mecanismo.** Isso é ordem, não palpite: em incidentes, a maioria é causada por mudança (binário ou configuração), e reverter é o caminho mais curto para a recuperação.

1. **Declarar o incidente** com comandante, canal único e escriba. Congelar todas as outras mudanças (*change freeze*).
2. **Correlacionar com a linha do tempo de mudanças** (registro de deploys, de configuração, de flags): a mais recente antes do início dos sintomas é a principal suspeita. No caso Cloudflare 2019, as equipes identificaram o WAF em cerca de 15 minutos e já tinham descartado ataque.
3. **Reverter ou desligar:** reverter a configuração para a versão anterior, ou acionar o *kill switch* do componente (o WAF foi desligado globalmente em 2019, e o tráfego e a CPU voltaram ao normal em 2 minutos). Em 2025, reverter a mudança restabeleceu o tráfego em cerca de 1 minuto após propagada.
4. **Se a reversão normal estiver bloqueada** (a ferramenta de deploy ou o acesso dependem do sistema caído): usar o procedimento de emergência (*break-glass*) e acessos fora de banda. O caso do Facebook em 2021 mostra o custo disso: a rede de backbone caiu, derrubou o DNS e as ferramentas internas e a recuperação exigiu presença física nos datacenters.
5. **Restaurar em degraus**, não tudo de uma vez: depois do *kill switch*, reabilitar primeiro numa região/cidade, validar e só então globalmente. A Cloudflare reativou o WAF depois de verificar a correção numa única cidade; o Facebook religou a infraestrutura em etapas para evitar surto de tráfego e problemas elétricos.
6. **Comunicar** (página de status, clientes enterprise), com horário e o que se sabe; não especular sobre a causa.
7. **Preservar evidências** (a configuração ruim, logs, perfis de CPU) para o postmortem.

## Diagnóstico

Hipóteses em ordem de probabilidade, com o sinal que confirma:

1. **A última mudança de configuração distribuída globalmente.** Sinais: início dos sintomas segundos ou minutos após o evento de propagação; todas as regiões afetadas quase simultaneamente (assinatura de uma distribuição global: quedas em degrau, não gradual); `diff` entre a versão atual e a anterior da configuração; a reversão resolve.
2. **A mudança aciona um caminho de código latente ou caro** (regex com retrocesso, laço, divisão por nulo, índice de objeto ausente). Sinais: CPU de todos os nós sobe junto (2019) ou *stack traces* de erro idênticos em todos os nós (2025: erro de indexação de objeto nulo em Lua); perfis de CPU (`perf top`, *flame graph*) apontam o mesmo ponto; erros reproduzíveis em um nó de teste com a configuração nova.
3. **Mudança de dependência de plano de controle** (DNS, rotas BGP, certificados, identidade). Sinais: falha de resolução de nomes, rotas retiradas; as ferramentas internas também falham (caso Facebook: comando de manutenção que derrubou as conexões do backbone).
4. **Mudança em dados ou em feature flag** (não só em arquivos de configuração). Sinais: o registro do sistema de flags mostra alteração recente; o comportamento muda sem deploy.
5. **Mudança de infraestrutura gerenciada pelo provedor** (manutenção, atualização de plataforma). Sinais: página de status do provedor, sem mudança nossa na janela.
6. **Ataque ou pico de tráfego legítimo.** Sinais: tráfego de entrada anormal, origem concentrada. Descartar cedo, mas não deixar que seja a primeira hipótese por reflexo.

Métricas e comandos:

```bash
# o que mudou nos últimos 30 min (exemplos genéricos; use o seu registro de mudanças)
git log --since='30 minutes ago' --stat -- config/
kubectl rollout history deployment/<nome> ; kubectl get configmap <nome> -o yaml | diff - config-anterior.yaml

# nós em CPU alta e o que consome
kubectl top pods --sort-by=cpu | head
perf top -p <pid>          # ou flame graph do processo afetado
```

Painéis: taxa de erro 5xx por região e por versão de configuração, CPU por nó, tráfego recebido vs. servido, marcadores de eventos de deploy/configuração sobrepostos aos gráficos, estado do *kill switch*.

## Causas raiz comuns

- **Configuração sem pipeline de entrega:** commit → produção global em segundos, sem testes de desempenho, *canary* ou verificação de saúde. A Cloudflare reconheceu que o procedimento operacional do WAF permitia implantar regras globalmente sem o *rollout* escalonado usado para software, para reagir rápido a ameaças.
- **Testes que não verificam o que importa:** os testes da regra de 2019 passaram, mas não mediam uso de CPU.
- **Salvaguardas removidas por engano** (uma proteção contra uso excessivo de CPU por regex havia sido removida em uma refatoração semanas antes).
- **Código que não tolera configuração inesperada:** tratamento de erro que derruba o plano de dados em vez de manter o último estado bom (*fail-open* ou usar o padrão seguro).
- **Defeito latente** que só aparece com um estado de configuração raro (2025: o erro existia há anos).
- **Reversão lenta ou dependente do que caiu;** ferramentas de emergência pouco praticadas.
- **Plano de controle e plano de dados acoplados:** a mesma rede/DNS/identidade que se quer consertar é necessária para consertar.
- **Mudanças simultâneas** (duas mudanças ao mesmo tempo, uma gradual e outra não) que confundem a análise.
- **Validação por quem aprova é só visual** (o `diff` parece inofensivo).

## Solução recomendada

A tese: **configuração é código de produção e deve percorrer o mesmo caminho: versionada, revisada, testada, implantada em estágios, com verificação de saúde automática e reversão em um passo.** Cinco camadas, com a ordem de implantação por prioridade:

```mermaid
flowchart LR
    C[Mudança de configuração] --> R[Revisão + validação estática e de esquema]
    R --> T[Testes: funcionais + desempenho/CPU + simulação com tráfego replicado]
    T --> S1[Estágio 1: nós internos / 1 cidade]
    S1 --> H1{Saúde OK? SLIs canário vs. controle}
    H1 -->|sim| S2[Estágio 2: 5% da frota]
    S2 --> H2{Saúde OK?}
    H2 -->|sim| S3[Estágios seguintes até 100%]
    H1 -->|não| RB[Reversão automática para a última versão boa]
    H2 -->|não| RB
    S3 -.-> KS[Kill switch por componente + fail-open]
```

1. **Rollout progressivo para configuração**, com o mesmo rigor de um binário: estágios (interno → uma cidade/região → 1–5% → 25% → 100%), cada um com tempo mínimo de observação e verificação automática de saúde. O livro de SRE do Google trata o *canary* como aplicável a **qualquer mudança**, incluindo configuração, *flags* e dados, e observa que a maioria dos incidentes é desencadeada por *pushes* de binário ou de configuração. A comparação é canário contra controle, com SLIs (sucesso e latência de requisições) e, quando possível, um conjunto pequeno de métricas (até cerca de uma dúzia); um canário de 5% com 20% de erros mostra 1% de erro no total, ou seja, limita o raio de dano. **Exceção documentada para ameaças ativas:** o caminho rápido de emergência existe, mas é restrito, auditado e também tem um nível mínimo de estágio (ex.: uma região antes do global) e um alvo de reversão em um passo.
2. **Reversão em um passo e automática:** toda configuração é versionada e imutável; o agente de cada nó guarda a **última versão boa conhecida**; se a verificação de saúde falhar após a aplicação, a reversão é automática. Reverter é a ação padrão, sem exigir diagnóstico.
3. **Falhar aberto / manter o último estado bom:** o plano de dados não pode cair por causa de configuração inválida. Configuração corrompida ou fora de faixa é registrada e o componente usa o padrão seguro ou a versão anterior, e não lança exceção no caminho quente. A Cloudflare assumiu esse compromisso após o evento de 2025. Para segurança, a escolha *fail-open* vs. *fail-closed* é uma decisão explícita por serviço.
4. **Validação antes do rollout:** esquema e validação semântica, testes de desempenho obrigatórios (CPU, memória, latência por regra/mudança), simulação em modo sombra com tráfego real replicado. Em 2019, a lição foi incluir *profiling* de todas as regras no conjunto de testes e trocar o motor de regex por um com garantias de tempo de execução (re2 ou Rust). **Limite de recurso por avaliação** (tempo máximo de CPU por regra/requisição) como barreira final independente.
5. **Kill switch por componente e ensaiado:** poder desligar um recurso (WAF, regra, flag) globalmente em um comando, com acesso que não dependa do sistema afetado (*break-glass*, acesso fora de banda), e **praticado regularmente** (a Cloudflare notou em 2019 que o procedimento de contorno dos sistemas internos de acesso não era bem praticado). Plano de controle e plano de dados separados, para que a recuperação não dependa do que caiu (lição do Facebook em 2021).

Por que não só "mais revisão de código"? Porque a revisão humana não vê CPU nem interação com milhões de entradas; o que protege é limitar o raio de dano (estágios), detectar sozinho (SLIs do canário) e reverter sozinho. Revisão é necessária, mas insuficiente.

## Prevenção

- **Alertas:** taxa de erro 5xx e latência por **versão de configuração** e por região; salto de CPU na frota; queda de tráfego servido; falha de verificação pós-aplicação; mudança de configuração fora da janela ou sem estágio (alerta no próprio pipeline).
- **Marcadores de mudança** em todos os painéis para correlação instantânea.
- **Política de mudanças:** nenhum sistema de configuração com distribuição global instantânea; limite de alcance por janela (ex.: no máximo X% da frota por intervalo), congelamento em horários de pico e *freeze* durante incidentes (a Cloudflare bloqueou todas as mudanças de rede após o incidente de 2025 até haver melhores mecanismos de reversão).
- **Testes de caos / de falha da configuração:** injetar configuração inválida, fora de faixa, vazia, e verificar que o componente mantém o último estado bom.
- **Exercícios de *game day*:** desligar um componente via *kill switch* e acessar sistemas sem a rede principal.
- **Revisão de prontidão** para novos tipos de configuração: quem as consome, qual o comportamento com valor inválido, como reverter, qual o limite de recurso.
- **Auditoria de comandos de risco** (comandos que removem capacidade); testes da própria ferramenta de auditoria (no Facebook, um defeito no auditor deixou passar o comando que derrubou o backbone).
- **Postmortem sem culpados**, com itens de ação rastreados, e revisão de mudanças parecidas em outros sistemas.

## Erros comuns

- Tratar "é só configuração" como mudança de baixo risco.
- Começar a investigar a causa raiz profunda antes de reverter a última mudança.
- Tentar "consertar para frente" com uma nova mudança global, sem *canary*, em pleno incidente.
- Reverter tudo de uma vez e na mesma velocidade da falha (uma segunda queda).
- Não ter caminho de acesso de emergência que independa do sistema afetado.
- Defender como solução "mais revisores no PR" ou "testar melhor" sem falar em estágios, verificação automática e reversão.
- Não distinguir **gatilho** (a configuração) de **causa latente** (o defeito de código que ela expôs) e **fatores agravantes** (sem *canary*, ferramentas dependentes).
- Reativar o recurso globalmente de uma vez após a correção, sem validar em um subconjunto.
- Culpar o autor da mudança em vez do processo que permitiu a distribuição global instantânea.

## Follow-ups do entrevistador

- **O mecanismo de emergência precisa ignorar os estágios para reagir a um ataque. Como conciliar?** → Mantenha o caminho rápido, mas com guarda: um estágio mínimo (uma região/cidade por poucos minutos), aprovação por duas pessoas, limite de recurso por avaliação e reversão automática. A Cloudflare manteve a implantação global de emergência para ataques ativos, mas passou a usar estágios para as demais mudanças.
- **Como validar uma mudança de configuração sem tráfego de produção?** → Modo sombra/simulação com tráfego replicado, testes de desempenho por regra, e *canary* real em poucos nós com comparação contra o controle. Nenhum teste pré-produção substitui o canário em produção para configuração.
- **Quanto deve durar cada estágio?** → O suficiente para ver tráfego representativo, incluindo pico, e mais que a janela das métricas usadas; o livro de SRE do Google lista esses critérios. Estágios curtos para sinais claros (queda, erros) e mais longos para métricas ruidosas.
- **E se a configuração só falha dias depois (por exemplo, certificado expirando)?** → Verificação de saúde não pega; use validação de expiração, alertas antecipados e testes sintéticos com datas simuladas.
- **O que é *fail-open* e quando *fail-closed*?** → *Fail-open* mantém o tráfego fluindo quando o componente de proteção falha (disponibilidade); *fail-closed* bloqueia (segurança). A escolha é por serviço e por risco, explícita e documentada.
- **Como medir se melhoramos?** → Tempo até detectar, tempo até reverter, fração de mudanças com estágios, raio de dano médio (% da frota afetada antes da reversão) e número de incidentes causados por mudança.
- **Como a empresa deve tratar o sistema de configuração em si?** → Como sistema crítico: versionamento, SLO, testes, observabilidade própria, plano de controle separado e revisão dos modos de falha (a Cloudflare colocou o seu sistema global de configuração em revisão).

## Ligações com o Atlas

- [Implantação declarativa e entrega de configuração](../../assuntos/entrega-continua/13-implantacao-declarativa-e-entrega-de-configuracao.md): configuração versionada e entregue pelo mesmo pipeline.
- [Feature flags](../../assuntos/entrega-continua/07-feature-flags.md): chaves de desligamento e ciclo de vida de flags.
- [Entrega progressiva e verificação pós-implantação](../../assuntos/entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao.md): canário, estágios e verificação automática.
- [Rollback e roll-forward](../../assuntos/entrega-continua/12-rollback-e-roll-forward.md): quando reverter e quando corrigir para frente.
- [Governança de mudanças](../../assuntos/entrega-continua/14-governanca-de-mudancas.md): janelas, aprovações e congelamentos.
- [Configuração em runtime](../../assuntos/infraestrutura-e-runtime/13-configuracao-em-runtime.md): recarga dinâmica e valores inválidos.
- [Gestão de incidentes](../../assuntos/observabilidade-e-operacao/18-gestao-de-incidentes.md): comandante, comunicação e ordem de ação.
- [Intervenções manuais seguras em produção](../../assuntos/observabilidade-e-operacao/23-intervencoes-manuais-seguras-em-producao.md): comandos de risco, auditoria e acessos de emergência.

## Referências

**Livros**
- Betsy Beyer et al. (org.), *The Site Reliability Workbook*, cap. 16 "Canarying Releases" — https://sre.google/workbook/canarying-releases/ — embasa: canário para qualquer mudança (inclui configuração, flags e dados), tamanho e duração do canário, seleção de métricas a partir de SLIs, comparação canário × controle, reversão; a maioria dos incidentes vem de *pushes* de binário ou configuração.
- Betsy Beyer et al. (org.), *Site Reliability Engineering*, cap. 22 "Addressing Cascading Failures" — https://sre.google/sre-book/addressing-cascading-failures/ — embasa: *pushes* de binário/configuração como gatilho de falha em cascata e recomendação de reverter implantações novas quando uma cascata começa.

**Blogs**
- Cloudflare, "Details of the Cloudflare outage on July 2, 2019" — https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/ — embasa: linha do tempo, regex com retrocesso, distribuição global em segundos, *kill switch* global, itens de remediação (re2/Rust, profiling nos testes, *rollout* escalonado).
- Cloudflare, "Cloudflare outage on December 5, 2025" — https://blog.cloudflare.com/5-december-2025-outage/ — embasa: configuração global sem *rollout* gradual, defeito latente, reversão, compromissos de *rollouts* com versionamento, *break-glass* e *fail-open*.
- Meta Engineering, "More details about the October 4 outage" — https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/ — embasa: comando de manutenção que desconectou o backbone, defeito na ferramenta de auditoria, ferramentas de recuperação dependentes da rede caída, restauração em etapas.

**Sites/guias de referência**
- Dan Luu, *post-mortems* (coletânea) — https://github.com/danluu/post-mortems — embasa: catálogo de incidentes públicos causados por mudanças de configuração (Cloudflare, Facebook, Google); só a lista foi lida.
