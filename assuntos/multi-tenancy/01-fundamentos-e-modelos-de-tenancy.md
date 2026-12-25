---
assunto: multi-tenancy
topico: fundamentos-e-modelos-de-tenancy
resumo: "Define tenant, separa multi-tenancy de multi-instância e multiusuário e dá os modelos de implantação (silo, pool, ponte, híbrido por faixa), critérios de escolha por camada, hierarquia de tenants e separação entre plano de controle e plano de aplicação."
quando_ler: "ao iniciar o desenho de um produto usado por vários clientes, ao decidir o que compartilhar e o que dedicar por cliente, ou ao revisar uma arquitetura que já atende vários clientes"
relacionados: [multi-tenancy/02-modelos-de-isolamento-de-dados, multi-tenancy/03-resolucao-e-propagacao-do-contexto-de-tenant, multi-tenancy/04-garantia-de-isolamento-e-prevencao-de-vazamento, multi-tenancy/07-posicionamento-e-roteamento-de-tenants, multi-tenancy/08-ciclo-de-vida-do-tenant, multi-tenancy/13-antipadroes-e-evolucao-da-arquitetura-multi-tenant]
---
# Fundamentos de multi-tenancy e modelos de implantação (silo, pool, híbrido)

## Conceitos

**Tenant** é o cliente (ou grupo de usuários) que o sistema trata como unidade de isolamento, de configuração, de medição e de cobrança. Vários usuários de uma mesma organização formam um único tenant. Tenant não é usuário: o usuário é uma identidade; o tenant é o conjunto de dados, configurações, limites e contratos a que essa identidade tem acesso.

**Multi-tenancy** é a propriedade de um sistema atender vários tenants com uma única base de código e um único modelo operacional, compartilhando uma parte da infraestrutura. Três termos vizinhos não devem ser confundidos:

| Termo | O que é | Diferença para multi-tenancy |
|---|---|---|
| Multiusuário | Várias identidades usam o mesmo sistema, sem fronteira de isolamento entre grupos | Não há unidade de isolamento por cliente |
| Multi-instância | Uma cópia independente do produto por cliente, com implantação, versão e operação próprias | Cada cliente é operado separadamente; não existe experiência única de onboarding, identidade e operação |
| Multi-tenancy com silo | Recursos dedicados por tenant, mas gerenciados por um único plano de controle, uma única versão e um único processo de operação | Continua sendo multi-tenancy porque a gestão é unificada, mesmo com infraestrutura dedicada |

O critério que separa silo de multi-instância é a **gestão compartilhada**: onboarding, identidade, medição, atualização e observabilidade passam por um mesmo plano de controle. Sem isso, o que existe é um conjunto de produtos independentes.

### Tenant e implantação são conceitos distintos

Tenant é uma entidade lógica (o cliente). **Implantação** (também chamada de *stamp*, célula ou supertenant) é um conjunto de infraestrutura que hospeda um ou mais tenants. A relação entre os dois pode ser:

- um tenant por implantação (silo completo);
- muitos tenants por implantação (pool);
- tenants distribuídos em várias implantações, com uma tabela de mapeamento tenant → implantação (modelo de escala horizontal por células).

Quando vários tenants compartilham uma implantação, o isolamento depende de código de aplicação e de um identificador de tenant presente nos dados. Quando cada tenant tem implantação própria, o isolamento depende da infraestrutura e o código precisa se preocupar menos com isso. Manter o tenant como entidade lógica estável, independente de onde ele roda, é o que permite movê-lo entre implantações depois (ver [posicionamento e roteamento](./07-posicionamento-e-roteamento-de-tenants.md)).

### Isolamento é um espectro, e varia por camada

Isolamento não é binário. Em um extremo nada é compartilhado; no outro tudo é compartilhado; entre eles há muitas combinações. A escolha é feita **por camada**, e camadas diferentes do mesmo sistema podem ficar em pontos diferentes do espectro:

| Camada | Pool (compartilhado) | Silo (dedicado) |
|---|---|---|
| Computação | Mesmos processos atendem todos os tenants | Processos ou nós dedicados por tenant |
| Dados | Mesmas tabelas com identificador de tenant | Armazenamento próprio por tenant |
| Mensageria e cache | Mesmas filas e chaves prefixadas por tenant | Filas e cache próprios |
| Rede e domínio | Mesmo ponto de entrada e mesma rede | Rede, ponto de entrada e domínio próprios |
| Plano de controle | Sempre compartilhado e global | (não se duplica por tenant) |

Os modelos nomeados:

- **Silo**: o tenant recebe recursos dedicados (uma pilha inteira, ou apenas o banco, por exemplo). Isolamento máximo, custo máximo, operação mais trabalhosa.
- **Pool**: tenants compartilham recursos. É a multi-tenancy clássica, com economia de escala e operação simples, mas exige controles lógicos de isolamento e contenção de vizinho barulhento.
- **Ponte** (*bridge*): parte do sistema em silo e parte em pool. Exemplo: serviços de negócio compartilhados, armazenamento de dados regulados dedicado. A decisão por componente é guiada pelo perfil regulatório dos dados, pelo risco de contenção e pelo padrão de acesso.
- **Híbrido por faixa** (partição vertical): a mesma base de código roda em implantações compartilhadas para a maioria dos tenants e em implantações dedicadas para os que pagam por isolamento, exigem desempenho ou têm exigência regulatória. A faixa do plano (básico, padrão, premium) decide o destino.
- **Partição horizontal**: nome que outra fonte dá ao mesmo arranjo da ponte, visto por componente: uns compartilhados (por exemplo, a camada de aplicação), outros dedicados por tenant (por exemplo, o banco). Mitiga vizinho barulhento no componente que concentra a carga.

No vocabulário de particionamento de dados, "ponte" tem outro sentido (banco ou schema por tenant dentro de uma instância compartilhada); ver [modelos de isolamento de dados](./02-modelos-de-isolamento-de-dados.md).

### Hospedagem e operação são decisões separadas do isolamento

Quem hospeda e quem opera é outro eixo: implantação compartilhada operada pelo fornecedor, implantação dedicada operada pelo fornecedor, implantação na conta do próprio cliente operada em conjunto, implantação operada pelo cliente, e implantação híbrida ou de borda. Cada modelo adicional multiplica custo de engenharia, teste, release e suporte. Use um único código e os mesmos artefatos de implantação em todos; não crie ramificações permanentes do produto por modelo de hospedagem.

### Plano de controle e plano de aplicação

O sistema se divide em dois planos:

- **Plano de aplicação** (plano de dados): atende os usuários e processa o trabalho do negócio. É onde o código é multi-tenant e onde se aplicam os modelos de isolamento.
- **Plano de controle**: onboarding, catálogo de tenants e planos, configuração por tenant, medição de consumo, direitos de uso (*entitlements*), ciclo de vida, orquestração de implantações, colocação e rebalanceamento de tenants, telemetria agregada e interface administrativa.

Propriedades importantes:

1. Os serviços do plano de controle são **globais**: não são particionados por tenant e existem em qualquer modelo (silo, pool ou ponte). Isso não dispensa autorização: toda operação exposta a um tenant (autoatendimento, administração, exportação, fatura) DEVE autorizar pelo tenant do chamador, como qualquer rota do plano de aplicação; operações de operador exigem identidade de operador e auditoria.
2. Ele é altamente privilegiado: pode guardar segredos de todos os tenants e criar infraestrutura. Seu comprometimento é catastrófico, e sua queda impede onboarding, medição, reconfiguração e resposta a incidente.
3. Deve ser isolado do plano de aplicação (recursos, rede e permissões separados) para escalar de forma independente, conter falhas e reduzir o risco de escalada de privilégio.
4. Em escala, pode haver um plano de controle global (colocação, catálogo, ciclo de vida), planos de controle por célula (provisionamento e manutenção locais) e, quando o cliente administra seus próprios recursos, um plano de controle por tenant. Minimize o número de planos: a maioria dos sistemas precisa de um só.
5. Fluxos do plano de controle (ativação, mudança de plano, suspensão, cancelamento) são fluxos distribuídos de longa duração: toleram evento duplicado, atrasado e fora de ordem, e precisam de reconciliação periódica entre estado comercial, direitos e estado técnico.

> Nota (posição minoritária): uma fonte de referência coloca o provisionamento de recursos de tenant dentro do plano de aplicação, porque os recursos provisionados estão acoplados aos serviços da aplicação; outras fontes o colocam no plano de controle. Adote o plano de controle como responsável pela orquestração e trate o código de provisionamento específico de cada serviço como parte do contrato daquele serviço.

### Hierarquia de tenants e relação usuário-tenant

**O que é um tenant** depende do negócio:

- Em B2B, o tenant normalmente é a organização cliente. Mas a organização pode ter divisões, países ou ambientes (produção, homologação) com requisitos distintos, o que pode exigir mapear um cliente para **vários tenants**.
- Em B2C, a relação é menos óbvia: cada consumidor pode ser um tenant, ou o tenant pode ser uma família, clube ou grupo que gerencia dados em conjunto.
- A definição muda o que importa: tenants pessoas exigem atenção a dado pessoal e a soberania de dados por jurisdição; tenants empresas exigem atenção a conformidade, isolamento e metas de nível de serviço.

**Hierarquia**: organização (conta raiz) → subcontas ou unidades → espaços de trabalho. Decida em qual nível ficam os cinco atributos que definem o tenant: fronteira de isolamento de dados, configuração, quota, cobrança e administração. Regra prática: a **unidade de isolamento é um único nível da hierarquia**; os níveis abaixo dele são agrupamentos lógicos dentro do tenant (permissões e visões), e os acima dele são agregações de cobrança ou de administração. Não deixe o isolamento de dados variar entre níveis sem que isso seja uma decisão explícita.

**Relação usuário-tenant**:

| Cardinalidade | Quando ocorre | Consequência |
|---|---|---|
| Um usuário em um tenant | Produto corporativo fechado, contas criadas pelo cliente | Identificador de tenant pode vir direto do vínculo do usuário |
| Um usuário em vários tenants | Consultores, contadores, suporte, produtos de comunidade | Exige seleção explícita do tenant ativo por requisição, troca de tenant sem risco de acesso cruzado e permissões diferentes por tenant |

Para usuário em vários tenants: prefira uma identidade por pessoa, com vínculos (pertencimentos) a cada tenant, em vez de uma identidade por par usuário-tenant; use identidades separadas só quando regulamento ou separação trabalho/pessoal exigir. Registre o vínculo por identificadores imutáveis de usuário e de tenant, nunca por e-mail ou nome. Dados de perfil enriquecidos por um tenant não devem vazar para outro. Detalhes de autenticação e autorização ficam em [identidade e acesso](../identidade-e-acesso/).

Fusão e divisão de tenants (aquisições, desmembramentos, usuários que entram e saem de grupos) ocorrem na prática; defina desde o início de quem são os dados (do contribuinte individual ou do grupo) e se o modelo permite mover dados ou usuários entre tenants alterando identificadores, sem migração de infraestrutura.

## Regras

1. **DEVE** definir explicitamente o que é um tenant e qual é a unidade de isolamento antes de desenhar dados, rede ou cobrança. Porque: toda decisão posterior (esquema, roteamento, quota, faturamento) depende dessa definição, e mudá-la depois é a reversão mais cara.
2. **DEVE** tratar isolamento como espectro decidido por camada (computação, dados, mensageria, rede), registrando o ponto escolhido para cada uma. Porque: camadas diferentes têm custo, risco e perfil de carga diferentes, e forçar o mesmo modelo em todas desperdiça dinheiro ou isolamento.
3. **DEVE** manter o tenant como entidade lógica distinta da implantação, com um catálogo de mapeamento tenant → implantação. Porque: permite mover tenants, escalar por células e oferecer implantação dedicada sem mudar a identidade do cliente.
4. **DEVE** ter um plano de controle com catálogo de tenants, mesmo que mínimo (uma tabela e um processo documentado) quando houver poucos tenants. Porque: sem registro central de tenants, planos, configuração e localização, a operação depende de memória das pessoas.
5. **DEVE** separar plano de controle e plano de aplicação em recursos, rede e permissões. Porque: o plano de controle é privilegiado, tem ritmo de escala próprio e sua falha não pode derrubar o tráfego de produção nem o contrário.
6. **DEVE** validar a autorização de cada requisição contra o tenant resolvido, mesmo quando o tenant vem do domínio ou de outro identificador de requisição. Porque: o identificador na requisição indica o tenant pretendido, não prova que o usuário tem acesso a ele.
7. **DEVE** usar o mesmo código e os mesmos artefatos para implantações compartilhadas e dedicadas. Porque: ramificações por cliente tornam a manutenção insustentável.
8. **DEVE** modelar a relação usuário-tenant como pertencimento (vínculo com papel), mesmo que hoje cada usuário tenha um só tenant. Porque: passar de um para muitos tenants depois exige reescrever identidade, sessão e autorização.
9. **DEVERIA** oferecer implantação dedicada como faixa de plano (híbrido) quando houver clientes que exijam isolamento ou desempenho, em vez de criar exceções caso a caso. Porque: transforma uma exigência em produto com preço e processo, e recupera custo.
10. **DEVERIA** projetar o código para rodar em modo compartilhado e dedicado desde o início se houver chance razoável de o negócio precisar dos dois. Porque: adaptar depois um código que assume banco único (ou assume um tenant por processo) é reescrita.
11. **DEVERIA** definir o estado comercial (assinatura) e o estado técnico (tenant) como máquinas de estado separadas, reconciliadas periodicamente. Porque: pagamento, provisionamento e suspensão são sistemas distintos que falham em momentos diferentes.
12. **DEVERIA** automatizar onboarding e implantação quando o número esperado de tenants passar de poucas dezenas, ou desde o início se o produto tiver autoatendimento. Porque: o custo operacional por tenant em silo cresce linearmente e sem automação é o limite de escala.
13. **EVITAR** decidir o modelo só por custo de infraestrutura. Porque: a decisão também é comercial (conformidade, contratos, nível de serviço, tamanho da equipe de operação, capacidade de automação).
14. **EVITAR** compartilhar a mesma infraestrutura privilegiada entre plano de controle e dados de tenants. Porque: um vazamento no plano de dados pode escalar para controle de todos os tenants.
15. **EVITAR** usar o papel do usuário para inferir direitos de uso do tenant, ou usar sinalizadores de funcionalidade como sistema permanente de licenciamento. Porque: direito de uso tem escopo próprio (usuário, tenant, recurso, consumo, nível de serviço) e muda por eventos comerciais.
16. **EVITAR** criar uma implantação artesanal para um cliente grande sem passar pelo plano de controle. Porque: vira um segundo produto não gerenciado.

## Decisões

Decisões caras de reverter (decida cedo e registre): (a) definição de tenant e nível da unidade de isolamento; (b) modelo de armazenamento de dados por camada (mudar de compartilhado para dedicado ou o inverso exige migração de dados e reescrita de consultas); (c) existência de identificador de tenant em **todo** dado e em todo evento desde o primeiro dia; (d) cardinalidade usuário-tenant; (e) chave de roteamento e estratégia de endereço (domínio por tenant ou não); (f) presença do plano de controle e do catálogo de tenants.

| Se | Faça | Senão |
|---|---|---|
| Espera-se centenas a milhões de tenants, cada um pequeno | Pool na maioria das camadas, com contenção de vizinho e quotas | Considere ponte ou silo nas camadas críticas |
| Poucos tenants (dezenas), grandes, com isolamento contratual ou regulatório | Silo (ao menos em dados) com implantação automatizada | Pool em computação e silo apenas nos dados regulados |
| Mistura de clientes pequenos e poucos grandes ou regulados | Híbrido por faixa: pool para a maioria, silo para a faixa premium, mesmo código | Se a diferença é só de volume, uma só faixa com quotas por plano |
| Um componente concentra a carga (por exemplo, consultas pesadas ao armazenamento) | Partição horizontal: dedicar apenas esse componente por tenant | Mantenha tudo compartilhado e aplique quotas |
| Dados com exigência de residência geográfica ou de regulação setorial | Colocar o tenant em implantação na região exigida e dados dedicados | Pool global com controles lógicos, se o regulamento permitir |
| Cliente exige ambientes separados (produção e homologação) ou divisões com requisitos distintos | Um tenant por ambiente ou divisão, agrupados sob uma organização | Um tenant com espaços de trabalho internos |
| Clientes avaliam o produto em teste gratuito | Tenant de teste em pool, com limites de tempo, recursos e desempenho, e caminho de migração para pago | Se teste exigir dados reais regulados, tratar como tenant pago |
| Um usuário pertence a vários tenants | Identidade única com pertencimentos, tenant ativo explícito em cada requisição | Um vínculo por usuário, mas ainda modelado como pertencimento |
| Equipe de operação pequena e sem automação madura | Mais compartilhamento (pool), menos implantações a operar | Silo só depois de automatizar provisionamento, atualização e observabilidade |
| Cliente quer rodar na própria conta ou rede | Implantação gerenciada em conta do cliente com acesso delegado, mesmo artefato | Implantação operada pelo cliente só se proibir acesso do fornecedor; exigir diagnóstico e verificação de configuração |
| Menos de ~10 tenants e sem autoatendimento | Plano de controle mínimo: catálogo central, scripts e documentação reutilizáveis | Plano de controle completo e automatizado |
| Autoatendimento de tenants | Plano de controle desde cedo, mesmo básico | — |

Critérios objetivos para pontuar cada camada (anote um valor por camada, não um valor único para o produto):

| Critério | Pende para silo | Pende para pool |
|---|---|---|
| Isolamento exigido (contrato, regulamento) | Alto | Baixo ou satisfeito por controles lógicos |
| Número esperado de tenants | Baixo | Alto |
| Tamanho e carga de cada tenant | Grande, previsível ou pesado | Pequeno e variável |
| Variação de carga entre tenants | Alta (risco de vizinho barulhento) | Baixa |
| Custo por tenant aceito | Alto (o cliente paga) | Baixo |
| Customização por tenant (versão, esquema, região) | Alta | Baixa |
| Esforço operacional e maturidade de automação | Equipe grande e automação madura | Equipe pequena |
| Raio de impacto aceito numa falha ou atualização | Pequeno | Grande aceito |
| Velocidade de chegada ao mercado | Mais lenta para pool otimizado; silo é mais rápido de construir | Pool exige mais engenharia inicial |

> Nota (posição minoritária): uma corrente do material clássico trata "isolamento físico" como única forma de dar segurança forte a dados sensíveis. A posição dominante, e a adotada aqui, é que dados compartilhados também podem ter garantia forte, mas com padrões de projeto mais sofisticados e custo de engenharia inicial maior; a escolha depende do que o contrato e o regulamento aceitam, não apenas da técnica.

> Nota (posição minoritária): há quem defenda manter a manutenção de um sistema multi-tenant (uma instância para todos) como ganho decisivo, e há quem aponte o risco de acoplar clientes com necessidades diferentes numa só versão. A posição dominante e adotada: compartilhar sim, mas com mecanismos de configuração e liberação gradual que permitam diferenças de tenant sem ramificar o código.

## Checklist

**Ao planejar**

- [ ] A definição de tenant está escrita (quem é, de qual nível da hierarquia, como se relaciona com usuário e com cobrança).
- [ ] A unidade de isolamento está definida em um único nível da hierarquia.
- [ ] Cada camada (computação, dados, mensageria, rede) tem modelo escolhido (silo, pool ou ponte) com justificativa pelos critérios.
- [ ] Os requisitos regulatórios e de residência de dados por faixa de cliente foram levantados.
- [ ] A faixa de plano que ganha implantação dedicada está definida, com preço que cobre o custo.
- [ ] Todo dado persistido e todo evento carrega identificador de tenant.
- [ ] Existe catálogo tenant → implantação e uma fonte única da verdade para tenants.
- [ ] A cardinalidade usuário-tenant está definida e o modelo suporta vários pertencimentos.
- [ ] O plano de controle tem escopo definido (mínimo ou completo) e responsável.
- [ ] Cada decisão cara de reverter está registrada em um registro de decisão.
- [ ] A estimativa de número de tenants (ordem de grandeza) e de carga por tenant está escrita.
- [ ] O processo de mover tenant entre implantações foi pensado (ao menos em linhas gerais).

**Ao revisar**

- [ ] Nenhuma camada herdou o modelo de outra por inércia, sem justificativa.
- [ ] Plano de controle e plano de aplicação têm recursos, rede e permissões separados.
- [ ] Autorização valida o tenant em cada requisição, inclusive nas operações do plano de controle expostas ao tenant, e não confia no identificador de domínio ou cabeçalho.
- [ ] Mesmo código e artefatos servem às implantações compartilhadas e dedicadas.
- [ ] Estado comercial e estado técnico do tenant são distintos e reconciliados.
- [ ] Implantações dedicadas existentes estão todas registradas no catálogo e passam pelo plano de controle.
- [ ] Há teste de que dados de um tenant não aparecem para outro, e de que cargas de um tenant não degradam outro além do aceitável.
- [ ] Segredos e acesso do plano de controle têm menor privilégio e auditoria.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cada cliente grande tem uma cópia modificada do código | Unificar em um código com configuração por tenant e faixas de implantação |
| Não existe lista central de tenants; a informação está em planilhas ou na cabeça da equipe | Criar catálogo de tenants no plano de controle |
| Implantações dedicadas criadas à mão, sem registro | Automatizar via plano de controle e registrar no catálogo |
| Plano de controle e dados dos tenants no mesmo banco ou com as mesmas credenciais | Separar recursos, rede e permissões |
| Todo o sistema em pool por custo, apesar de contratos que exigem isolamento | Oferecer faixa dedicada, ou mover as camadas reguladas para silo |
| Todo o sistema em silo, com custo de operação linear e equipe sobrecarregada | Pool nas camadas que toleram; automatizar o restante |
| O tenant é identificado só pelo subdomínio, sem validar acesso do usuário | Validar autorização do usuário contra o tenant resolvido em cada requisição |
| Usuário com uma conta separada por tenant, com credenciais duplicadas | Identidade única com pertencimentos |
| Identificador de tenant ausente em algumas tabelas ou eventos | Adicionar de forma obrigatória e impor por restrição de esquema |
| "Tenant" usado para significar usuário, organização e ambiente ao mesmo tempo | Escrever a definição e renomear os conceitos |
| Fluxo de ativação comercial e provisionamento técnico num único passo sem reconciliação | Máquinas de estado separadas, idempotência e reconciliação periódica |
| Troca de tenant na interface sem trocar o contexto das requisições subsequentes | Tenant ativo explícito em cada requisição, nunca só na sessão da interface |

## Exemplo agnóstico

Catálogo de tenants mantido pelo plano de controle (esquema neutro):

```sql
-- Plano de controle (serviço global; o que é exposto a tenant autoriza pelo tenant do chamador)
CREATE TABLE implantacao (
  implantacao_id   UUID PRIMARY KEY,
  modo             TEXT NOT NULL,             -- 'compartilhada' | 'dedicada'
  regiao           TEXT NOT NULL,
  ocupacao         INT  NOT NULL DEFAULT 0,   -- vagas reservadas
  capacidade_max   INT  NOT NULL,             -- 1 na dedicada
  CHECK (ocupacao BETWEEN 0 AND capacidade_max)
);

CREATE TABLE tenant (
  tenant_id          UUID PRIMARY KEY,        -- imutável
  chave_idempotencia TEXT NOT NULL UNIQUE,    -- uma por pedido de onboarding
  organizacao_id     UUID NOT NULL,           -- nível acima na hierarquia (cobrança/administração)
  nome               TEXT NOT NULL,
  faixa              TEXT NOT NULL,           -- 'basico' | 'padrao' | 'premium'
  estado_tecnico     TEXT NOT NULL,           -- conjunto fechado: ver o tópico de ciclo de vida
  estado_comercial   TEXT NOT NULL,           -- conjunto fechado: ver o tópico de ciclo de vida
  implantacao_id     UUID REFERENCES implantacao(implantacao_id),
  epoca              INT  NOT NULL DEFAULT 0, -- versão do posicionamento; sobe a cada movimentação
  regiao_dados       TEXT NOT NULL,
  CHECK (implantacao_id IS NOT NULL
         OR estado_tecnico IN ('pendente', 'provisionando', 'falhou', 'removido'))
);

CREATE TABLE pertencimento (                  -- usuário pode ter vários
  usuario_id       UUID NOT NULL,             -- identidade única da pessoa
  tenant_id        UUID NOT NULL REFERENCES tenant(tenant_id),
  papel            TEXT NOT NULL,
  PRIMARY KEY (usuario_id, tenant_id)
);
-- Direitos de uso ficam em tabela própria, separada do papel: ver o tópico de configuração por tenant (entitlement).
```

Plano de aplicação, fluxo de cada requisição (pseudocódigo):

```
funcao tratar(requisicao):
    usuario           = autenticar(requisicao)
    tenant_pretendido = extrair_tenant(requisicao)          # domínio, caminho ou credencial
    # cópias locais do plano de controle, com atraso máximo declarado: o tráfego não depende dele no ar;
    # cópia ausente ou mais velha que o máximo nega (falha fechada)
    tenant            = copia_local.tenant(tenant_pretendido)
    vinculo           = copia_local.pertencimento(usuario.id, tenant_pretendido)
    se tenant é nulo ou vinculo é nulo: negar()             # mesma resposta nos dois casos
    se não permitido(tenant.estado_tecnico, requisicao.operacao): negar()   # matriz do ciclo de vida
    se tenant.implantacao_id != implantacao_local:
        retornar encaminhar(tenant.implantacao_id, requisicao)
    # quem decide a posse é a própria unidade, com registro local gravado no corte da movimentação
    se não unidade_e_dona(tenant.tenant_id, tenant.epoca):
        retornar recusar_e_atualizar_rota()
    contexto = { tenant_id: tenant.tenant_id, usuario_id: usuario.id,
                 papel: vinculo.papel, faixa: tenant.faixa, epoca: tenant.epoca }
    executar_com_contexto(contexto, negocio)                # todo acesso a dados filtra por tenant_id

funcao onboarding(pedido):                                  # plano de controle, idempotente
    tenant = inserir_ou_obter(pedido.chave_idempotencia)    # a restrição UNIQUE decide a corrida
    transicionar(tenant.tenant_id, {'pendente', 'falhou'} -> 'provisionando')
    se estado atual != 'provisionando': retornar            # já ativo, ou em encerramento: nada a criar
    reservar_destino(tenant.tenant_id, pedido.regiao)
    tenant = reler(tenant.tenant_id)                        # o destino gravado vale para toda repetição
    provisionar(tenant.implantacao_id, tenant.tenant_id)    # "garantir que existe": repetir é seguro
    ativar_direitos(tenant.tenant_id, pedido.plano)
    transicionar(tenant.tenant_id, 'provisionando' -> 'ativo')   # só agora recebe tráfego
    confirmar_ao_sistema_comercial(pedido)                  # tolera duplicidade

funcao reservar_destino(tenant_id, regiao):                 # uma única transação
    t = SELECT * FROM tenant WHERE tenant_id = :tenant_id FOR UPDATE
    se t.implantacao_id não é nulo: retornar                # outra execução já reservou
    se t.faixa exige dedicada:
        # registrada antes de existir: uma queda não deixa infraestrutura sem dono
        destino = INSERT INTO implantacao (modo, ocupacao, capacidade_max) VALUES ('dedicada', 1, 1)
    senão:
        destino = candidata compartilhada da região, reservada com
            UPDATE implantacao SET ocupacao = ocupacao + 1
            WHERE implantacao_id = :candidata AND ocupacao < capacidade_max
        se 0 linhas: tentar a próxima candidata; sem candidata: abortar com SEM_CAPACIDADE
    UPDATE tenant SET implantacao_id = :destino WHERE tenant_id = :tenant_id
```

O fluxo completo de onboarding, com progresso por passo e política de falha, está em [ciclo de vida do tenant](./08-ciclo-de-vida-do-tenant.md).

Exemplo de decisão por camada para um produto B2B com três faixas:

| Camada | Básico | Padrão | Premium |
|---|---|---|---|
| Computação | Pool | Pool | Dedicada |
| Dados | Pool (linhas) | Dados separados por tenant, instância compartilhada | Dados dedicados |
| Mensageria | Pool | Pool | Filas dedicadas |
| Rede e domínio | Pool | Domínio por tenant | Domínio e rede dedicados |
| Plano de controle | Compartilhado e global | Compartilhado e global | Compartilhado e global |

## Referências

**Livros**

- Tod Golding, *Building Multi-Tenant SaaS Architectures* (O'Reilly, 2024), cap. 2 (Multi-Tenant Architecture Fundamentals) — https://books.google.com.br/books?id=HZcm0AEACAAJ&redir_esc=y — (não aberto: citado por conhecimento consolidado; só a página de descrição foi aberta, sem o texto do capítulo; as regras sobre silo, pool, ponte e planos foram confirmadas pelas fontes abertas abaixo) — embasa: vocabulário silo/pool/ponte, plano de controle e plano de aplicação, isolamento como espectro.

**Artigos/papers**

- Frederick Chong, Gianpaolo Carraro, Roger Wolter, *Multi-Tenant Data Architecture* (Microsoft, 2006) — https://docs.citusdata.com/en/v8.0/_static/mt-data-arch.pdf — embasa: isolamento como continuum, critérios de escolha (economia, segurança, número e tamanho de tenants, regulamento, habilidades da equipe), segurança em dados compartilhados exigir padrões mais sofisticados.
- C. Bezemer, A. Zaidman, *Multi-Tenant SaaS Applications: Maintenance Dream or Nightmare?* (IWPSE-EVOL 2010) — https://research.tudelft.nl/en/publications/multi-tenant-saas-applications-maintenance-dream-or-nightmare — (só metadados abertos; o resumo não estava na página) — embasa: apenas a existência do debate sobre manutenção multi-tenant versus instância única citado nas notas; não sustenta nenhuma regra isoladamente.

**Blogs**

- AWS Architecture Blog, *Let's Architect! Designing architectures for multi-tenancy* — https://aws.amazon.com/blogs/architecture/lets-architect-multi-tenant-saas-architectures/ — (a página abriu, mas o corpo do texto veio truncado; usado apenas para confirmar a existência da série) — embasa: referência de leitura complementar, sem regra extraída.

**Sites/guias de referência**

- Azure Architecture Center, *Architect multitenant solutions on Azure* (visão geral) — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/overview — embasa: definição de tenant distinta de usuário, B2B, B2C e plataforma interna.
- Azure Architecture Center, *Tenancy models for a multitenant solution* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/tenancy-models — embasa: definição de tenant, tenant versus implantação, espectro de isolamento, modelos (single-tenant automatizado, totalmente multitenant, partição vertical e horizontal), modelos de hospedagem e operação, critérios de decisão.
- Azure Architecture Center, *Considerations for multitenant control planes* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/control-planes — embasa: responsabilidades e escopo do plano de controle, isolamento do plano de controle, planos global, por célula e por tenant, orquestração e ciclo comercial.
- Azure Architecture Center, *Tenant life cycle considerations in multitenant solutions* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/tenant-life-cycle — embasa: estado comercial versus estado técnico, mover, fundir e dividir tenants, tenants de teste.
- Azure Architecture Center, *Architectural considerations for identity in a multitenant solution* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/identity — embasa: usuário em vários tenants, identidade única por pessoa, tenant ativo, direitos de uso por escopo.
- Azure Architecture Center, *Map requests to tenants in a multitenant solution* — https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/map-requests — embasa: identificar o tenant da requisição e validar autorização mesmo com identificador presente.
- AWS Well-Architected Framework, SaaS Lens, *Silo, pool, and bridge models* — https://docs.aws.amazon.com/wellarchitected/latest/saas-lens/silo-pool-and-bridge-models.html — embasa: definições de silo, pool e ponte, e que silo ainda usa identidade, onboarding e operação compartilhados.
- AWS Whitepaper, *SaaS Architecture Fundamentals*, *Control plane vs. application plane* — https://docs.aws.amazon.com/whitepapers/latest/saas-architecture-fundamentals/control-plane-vs.-application-plane.html — embasa: divisão em dois planos, serviços do plano de controle globais e presentes em qualquer modelo, posição do provisionamento. Material marcado pelo editor como referência histórica.
