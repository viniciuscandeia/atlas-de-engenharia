---
categoria: incidentes
slug: deploy-quebrou-parte-dos-usuarios
titulo: "O deploy quebrou só parte dos usuários: rollback, feature flag ou correção para frente?"
dificuldade: senior
frequencia: alta
atlas: [entrega-continua/12-rollback-e-roll-forward, entrega-continua/07-feature-flags, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao, observabilidade-e-operacao/18-gestao-de-incidentes, observabilidade-e-operacao/14-alertas-baseados-em-slo-e-taxa-de-queima, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes]
---

# O deploy quebrou só parte dos usuários: rollback, feature flag ou correção para frente?

## Cenário

Terça-feira, 11h. Foi ao ar a versão 2.41 do serviço de pedidos (rollout gradual em 12 réplicas, com uma migração de schema aplicada antes). Vinte minutos depois, o suporte reporta que "alguns clientes não conseguem finalizar compra". O painel mostra a taxa de erro global em 3%, mas a taxa por segmento é muito desigual: clientes com cupom de desconto falham 40% das vezes, os demais quase nada. O time de produto quer que a funcionalidade nova de "frete combinado", que também foi no release, continue no ar. A pergunta é como decidir entre reverter o deploy, desligar a funcionalidade por feature flag, ou corrigir para frente com um novo deploy, e em que ordem agir.

## Perguntas a fazer

- **Qual o impacto, medido?** Quantos usuários, qual fluxo (compra? login?), qual a taxa de erro, qual a receita ou o SLO afetado. Define a urgência e se vale declarar incidente grave.
- **O que foi no release?** Lista de commits, flags, migrações de schema, mudanças de configuração, atualização de dependências, mudança de contrato com clientes (app móvel, parceiros).
- **O que distingue os afetados dos não afetados?** Versão do código (versão antiga x nova coexistindo no rolling), região, tenant, tipo de dado (cupom), navegador ou versão do app, flag ligada ou desligada. É a pergunta que explica o "só parte".
- **A mudança é reversível?** Houve migração de schema ou de dados? A versão anterior consegue ler o que a nova já escreveu?
- **Existe flag para a parte suspeita?** E o interruptor funciona sem novo deploy?
- **Já há dado corrompido ou efeito externo?** Pedidos gravados incorretamente, e-mails enviados, cobranças feitas. Muda o plano: parar o sangramento não repara o que já foi gravado.
- **Qual a velocidade do pipeline?** Se um deploy de correção leva 5 minutos ou 90, o cálculo de rollback x roll-forward muda.

## Mitigação imediata

Princípio: **reduzir a exposição pelo meio mais rápido e seguro, antes de entender a causa.** O capítulo de troubleshooting do SRE book diz o mesmo: restaurar o serviço primeiro, preservar evidências, buscar a causa depois. Um guia de entrevista popular resume como "reverter primeiro, depurar depois", o que é um bom padrão, com a ressalva do passo 3.

1. **Congelar a propagação.** Pausar o rollout (`kubectl rollout pause deployment/pedidos`) e travar novos merges e deploys na rota. Não adianta analisar enquanto o deploy continua trocando réplicas.
2. **Escolher o interruptor mais rápido que cobre o dano.**
   - Se a falha está atrás de uma flag e a flag funciona como kill switch: **desligar a flag** (segundos, sem deploy, sem mexer em versão).
   - Se a falha está no código que roda para todos, ou não há flag: **reverter a versão** (`kubectl rollout undo deployment/pedidos`, ou re-apontar o tráfego para o ambiente azul).
   - Se o rollback não é seguro (passo 3): **correção para frente** com o menor patch possível, ou desligar o caminho quebrado por configuração.
3. **Checar a segurança do rollback antes de executá-lo.** Reverter código não reverte banco. Se a versão nova já gravou dados em formato que a antiga não entende (coluna nova com `NOT NULL`, enum com valor novo, evento com schema novo), reverter pode piorar. Decisão com o dono do incidente, não reflexo.
4. **Verificar o efeito.** Depois da ação, olhar a taxa de erro do segmento afetado por 5 a 10 minutos, não uma requisição bem-sucedida. Uma execução que passa não prova correção.
5. **Comunicar.** Atualização a cada 15–30 minutos: impacto, ação tomada, próximo passo, previsão. Papéis separados: quem comanda, quem opera, quem comunica (modelo de comando de incidentes do SRE book: só a operação altera o sistema).

## Diagnóstico

Hipóteses ordenadas por probabilidade, com o sinal que decide cada uma. Ferramenta de base: **métricas segmentadas por versão** (rótulo `version` e `flag_x`), e não médias globais.

**1. Regressão de código na funcionalidade tocada (o mais provável).** O erro se concentra no fluxo que o release mexeu.
- Confirma: taxa de erro por `version` (2.40 x 2.41) e por rota; a versão antiga está saudável no mesmo instante; `git diff v2.40..v2.41 -- <módulo>`; stack trace agrupado no agregador de erros com a mesma assinatura.

**2. Incompatibilidade de dados ou de contrato (ligada ao "só parte").** O erro depende do formato do dado: pedidos com cupom, usuários antigos, clientes na versão X do aplicativo, parceiros com contrato antigo.
- Confirma: a falha depende de um atributo do dado (`WHERE cupom IS NOT NULL`); app antigo recebendo campo removido ou renomeado; logs com erro de desserialização; contagem de requisições por versão do app.

**3. Migração de schema incompatível com a versão antiga ou com a nova durante o rolling (versão mista).** Durante o rollout as duas versões coexistem, e uma delas não funciona com o schema atual (coluna removida cedo demais, restrição adicionada antes de o código parar de gravar nulos).
- Confirma: erro de SQL (`column does not exist`, `violates not-null constraint`) vindo de uma versão específica; histórico das migrações (`SELECT * FROM schema_migrations ORDER BY applied_at DESC`); erros começam na hora da migração, não do rollout.

**4. Configuração ou segredo divergente.** Variável de ambiente ausente em parte das réplicas, ConfigMap não aplicado, segredo rotacionado, endpoint de dependência errado em uma região.
- Confirma: `kubectl exec <pod> -- env | sort` comparando réplicas boas e ruins; `kubectl describe pod`; erro concentrado em uma região ou em um conjunto de réplicas.

**5. Flag segmentada.** A flag foi ligada para um percentual ou grupo de usuários, e o grupo é o que falha.
- Confirma: o painel da ferramenta de flags com o histórico de alterações, correlacionando a hora do erro com a hora da ligação; erro por `flag_x=true`.

**6. Efeito de cache e de ativos.** Clientes com arquivos JavaScript antigos em cache falando com um backend novo, ou CDN servindo HTML novo com bundle antigo.
- Confirma: erro concentrado em navegadores com versão de bundle antiga; hash do bundle nas requisições; invalidação da CDN pendente.

**7. Dependência ou carga.** A versão nova faz mais chamadas (N+1, nova consulta) e satura uma dependência, o que atinge só quem usa o caminho caro.
- Confirma: latência e erros da dependência subindo após o deploy; contagem de consultas por requisição; tempo por rota.

**Método.** Comparar canário x controle (grupos com versão nova e antiga ao mesmo tempo), em vez de "antes x depois", que o SRE workbook desaconselha porque variações de horário e dia da semana confundem o resultado. Pergunta de bisseção: qual mudança do release explica *esse* padrão de afetados?

## Causas raiz comuns

- Migração de schema do tipo "quebra-tudo" no mesmo release do código que depende dela (sem expandir/migrar/contrair).
- Contrato de API ou evento mudado de forma incompatível, com clientes que não atualizam junto (app móvel, parceiros).
- Caminho de código raro (cupom, país, perfil) sem teste ou sem tráfego em homologação.
- Flag ligada para 100% cedo demais, ou flag cuja lógica "desligada" também foi alterada (e portanto já não é um interruptor seguro).
- Divergência de configuração entre ambientes e réplicas.
- Rollout sem análise automática do canário: ninguém olhou a métrica certa por tempo suficiente.

## Solução recomendada

**Decisão**: política única de resposta, em ordem de preferência, com critérios claros.

1. **Primeiro, a flag (kill switch), se a mudança está atrás de uma.** Segundos, sem deploy, preserva todo o resto do release (os usuários não afetados continuam recebendo as outras melhorias). Na classificação do artigo de Pete Hodgson no site de Martin Fowler, é um *ops toggle*: mudado rápido, sem novo release.
2. **Segundo, o rollback da versão, se a mudança não tem flag e é reversível.** Rollback de tráfego ou de implantação, para uma versão que ainda é compatível com os dados atuais. É o padrão de maior retorno e menor risco quando a versão anterior comprovadamente funcionava e o schema é compatível.
3. **Correção para frente (roll-forward) apenas quando o rollback não é seguro**: migração de dados irreversível, contrato já consumido por clientes na versão nova, ou quando o patch é minúsculo, já está testado e o pipeline é rápido. Mesmo assim, a correção sai como *hotfix* pequeno e passa pelo mesmo canário.

**Defesa da ordem**: cada degrau consome menos tempo e menos risco que o seguinte. A correção para frente tem a pior combinação: código novo, escrito sob pressão, em produção, durante o incidente. O vídeo do roadmap.sh também recomenda reverter primeiro e planejar mudanças de banco para que reverter continue seguro.

**Aplicado ao cenário**: há uma migração no release e o defeito está concentrado em quem usa cupom. Primeiro confirmo se a falha vem do caminho de cupom ou do "frete combinado" (erro por `version` e por `flag_frete_combinado`). Se o frete combinado está atrás de flag e é o culpado, desligo a flag e mantenho o resto do release. Se o defeito está no código de cupom da 2.41 e a migração foi só aditiva (coluna nova nullable), reverto para a 2.40, porque a versão antiga continua compatível com o schema; o produto perde o frete combinado por algumas horas, o que é menos grave que 40% de falha na compra. Se a migração já removeu ou alterou algo de que a 2.40 depende, não reverto: faço o patch mínimo para o cupom, com teste, e sigo por canário.

**Depois de estancar**, a correção definitiva:

- Reproduzir com o dado que falha (o pedido com cupom) em um teste automatizado antes do novo deploy: sem teste de regressão, o defeito volta.
- Reparar dados gravados incorretamente (script idempotente, revisado e executado com dry-run).
- Reentregar a funcionalidade **em fatias menores e por canário**: 1%, 5%, 25%, 100%, comparando canário e controle por SLI (erro, latência) antes de cada passo. O SRE workbook recomenda canário pequeno, métricas ligadas ao SLI e comparação separada, não só agregada; se as métricas divergem, pausar e reverter automaticamente.

**Migrações**: seguir expandir, migrar, contrair (*parallel change*, artigo de Danilo Sato no site de Martin Fowler). Expandir: adicionar coluna nova, nullable, mantendo a antiga. Migrar: código passa a escrever nos dois e a ler da nova, com preenchimento retroativo em lotes. Contrair: remover a antiga em um release posterior, quando nenhuma versão em execução a usa. Cada passo é implantável e reversível isoladamente.

## Prevenção

- **Entrega progressiva com análise automática** (canário com *gates* por SLI, reversão automática por burn rate).
- **Métricas e logs com rótulo de versão e de flag**, para que "só parte dos usuários" seja uma consulta, não uma investigação.
- **Compatibilidade para frente e para trás** em schema, API e eventos; teste de contrato com os consumidores; versão mínima suportada do app.
- **Flags com dono, data de expiração e teste dos dois estados**; remover flag de release depois de estabilizar (o artigo de Hodgson trata flags como estoque com custo de carregamento e cita o caso Knight Capital como alerta de flag mal gerida).
- **Cenários de teste com dados "estranhos"**: cupom, valores nulos, usuários antigos, moedas, fusos.
- **Ensaio de rollback** como etapa de release: o rollback só é uma opção se já foi exercitado.
- **Postmortem sem culpados**, com ações acompanháveis (teste que faltou, métrica que não existia, flag que não havia).

## Erros comuns

- Gastar 40 minutos depurando em produção enquanto o dano continua, quando um rollback de 3 minutos estava disponível.
- Reverter o código sem olhar a migração: a versão antiga quebra com o schema novo e o incidente piora.
- Correr para corrigir para frente por orgulho ou para "não perder o release", com um patch sem teste.
- Desligar a flag errada ou toda a plataforma de flags e perder funcionalidades que estavam saudáveis.
- Declarar sucesso com uma requisição bem-sucedida em vez de observar a métrica do segmento por um período combinado.
- Ninguém no comando: várias pessoas mexendo ao mesmo tempo (no exemplo do SRE book, um engenheiro implantou uma alteração não coordenada e derrubou os servidores).
- Mudar ao mesmo tempo schema, contrato e lógica no mesmo release, sem poder separar a causa.

## Follow-ups do entrevistador

- **E se a migração já rodou e não dá para reverter?** → Roll-forward com patch mínimo, ou criar uma versão intermediária compatível com o schema novo; congelar novos deploys; reparo de dados em paralelo. Aprendizado: a migração deveria ter sido expandir/contrair.
- **Como a flag pode piorar as coisas?** → Se o estado "desligado" nunca foi testado, ou se a flag altera dados em ambos os estados, ligar e desligar gera dado inconsistente. Flags precisam de teste dos dois estados e de dono.
- **Quando reverter é pior que corrigir?** → Quando a versão anterior não funciona mais com os dados atuais, quando clientes externos já usam o contrato novo, ou quando a causa foi uma mudança de dependência externa que a versão antiga também não aguenta.
- **Como saber que o canário é representativo?** → Tamanho suficiente para exercitar os caminhos e a carga, compatibilidade de horário e perfil, e comparação paralela com o controle. Se o segmento afetado (cupom) é raro, o canário de 1% pode não o exercitar: precisa de teste direcionado.
- **Como conduzir a comunicação?** → Papéis separados, atualizações com horário fixo, um documento vivo do incidente, e a promessa apenas do que se sabe.
- **O que muda em aplicativo móvel?** → Não dá para reverter a versão instalada no aparelho: o backend precisa suportar versões antigas, e a mitigação passa por flag remota e compatibilidade de API.

## Ligações com o Atlas

- [Rollback e roll-forward](../../assuntos/entrega-continua/12-rollback-e-roll-forward.md): critérios para escolher entre voltar e corrigir adiante.
- [Feature flags](../../assuntos/entrega-continua/07-feature-flags.md): kill switches, tipos de flag e débito de flags.
- [Entrega progressiva e verificação pós-implantação](../../assuntos/entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao.md): canário, análise automática e reversão.
- [Migrations sem downtime coordenadas com a implantação](../../assuntos/entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao.md): expandir, migrar e contrair com versões coexistindo.
- [Gestão de incidentes](../../assuntos/observabilidade-e-operacao/18-gestao-de-incidentes.md): papéis, comunicação e comando.
- [Alertas baseados em SLO e taxa de queima](../../assuntos/observabilidade-e-operacao/14-alertas-baseados-em-slo-e-taxa-de-queima.md): detectar a regressão pelo orçamento de erro.
- [Postmortem e aprendizado com incidentes](../../assuntos/observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes.md): fechar o ciclo com ações verificáveis.

## Referências

**Livros**
- Betsy Beyer et al. (org.), *The Site Reliability Workbook*, cap. "Canarying Releases" — https://sre.google/workbook/canarying-releases/ — embasa: canário pequeno e escalonado, métricas atreladas ao SLI, comparação canário x controle (não antes x depois), pausa e reversão quando diverge.
- Betsy Beyer et al. (org.), *Site Reliability Engineering*, cap. 14 "Managing Incidents" — https://sre.google/sre-book/managing-incidents/ — embasa: papéis de comando, operações, comunicação e planejamento; "stop the bleeding"; o exemplo do incidente sem comando em que uma mudança não coordenada piorou tudo.
- Betsy Beyer et al. (org.), *Site Reliability Engineering*, cap. 12 "Effective Troubleshooting" — https://sre.google/sre-book/effective-troubleshooting/ — embasa: triagem (restaurar primeiro, preservar evidências) e perguntar "o que mudou".

**Blogs**
- Danilo Sato (site de Martin Fowler), "Parallel Change" — https://martinfowler.com/bliki/ParallelChange.html — embasa: expandir, migrar e contrair; canário e blue-green como aplicações; flag para decidir a versão usada durante a migração.
- Pete Hodgson (site de Martin Fowler), "Feature Toggles (aka Feature Flags)" — https://martinfowler.com/articles/feature-toggles.html — embasa: categorias de flag (release, experimento, ops/kill switch, permissão), vida útil, e a remoção de flags como dívida.
- Webasha, "DevOps interview: production troubleshooting" — https://www.webasha.com/blog/devops-interview-production-troubleshooting — embasa: decidir o rollback com o dono do incidente, a versão anterior pode continuar incompatível com dados, migração não é desfeita ao reverter código, verificar o efeito por período combinado.

**Sites/guias de referência**
- roadmap.sh, "What to do when a deployment breaks production" — https://roadmap.sh/videos/what-to-do-when-a-deployment-breaks-production — embasa: reverter primeiro e depurar depois, mudanças de banco que preservem a reversibilidade, flags, canário e rollback automatizado.
