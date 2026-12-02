---
assunto: infraestrutura-e-runtime
topico: ambientes-e-paridade
resumo: "Quais ambientes existir, para que serve cada um, quais dimensões de paridade importam, como isolá-los, populá-los com dados e detectar deriva, e o que fazer quando a paridade total é inviável."
quando_ler: "ao definir a cadeia de ambientes de um sistema novo, ao decidir entre homologação compartilhada e ambientes efêmeros por mudança, ao investigar defeito que 'só aparece em produção' ou ao separar contas e credenciais entre ambientes"
relacionados: [infraestrutura-e-runtime/02-aplicacao-de-doze-fatores, infraestrutura-e-runtime/13-configuracao-em-runtime, infraestrutura-e-runtime/15-infraestrutura-como-codigo, infraestrutura-e-runtime/16-infraestrutura-imutavel, infraestrutura-e-runtime/17-organizacao-de-recursos-na-nuvem, infraestrutura-e-runtime/26-segmentacao-de-rede]
---
# Ambientes e paridade

## Conceitos

**Ambiente** é um conjunto completo e nomeado de infraestrutura, configuração, dependências (serviços de apoio) e dados no qual uma versão do sistema executa. Um ambiente existe para responder uma pergunta específica sobre uma mudança (funciona? integra? aguenta? o cliente aceita?). Ambiente sem pergunta associada é custo sem retorno.

**Paridade** é o grau de semelhança entre um ambiente não produtivo e produção, medido por dimensão. O objetivo não é igualdade total (inviável e cara) e sim: *toda diferença é deliberada, conhecida, registrada e considerada ao interpretar resultados*. A fonte dominante (princípio de paridade dev/prod dos doze fatores) reduz o problema a três lacunas:

- **Tempo**: quanto o código espera entre escrita e produção. Lacuna longa acumula mudanças e torna cada liberação arriscada.
- **Pessoas**: quem escreve não implanta nem observa. Lacuna enfraquece o aprendizado sobre o comportamento real.
- **Ferramentas**: diferenças de software (servidor, banco, sistema operacional, versões) entre ambientes.

Este tópico estende as três lacunas para sete dimensões de paridade: **tempo, pessoas, ferramentas (software e versões), topologia, dados, escala e configuração**. Uma oitava, **observabilidade**, deve ser tratada como as demais: o ambiente que não é observado como produção esconde o que deveria revelar.

**Deriva** (drift) é a divergência não planejada acumulada entre ambientes, ou entre um ambiente e sua definição declarada: correções manuais aplicadas só em um lado, versões que avançam em um ambiente e não no outro, configuração editada por console. Ambientes construídos à mão divergem por padrão; definição declarativa reaplicada a cada ambiente é o contrapeso (ver [Infraestrutura como código](./15-infraestrutura-como-codigo.md)).

**Limite epistemológico.** Nenhum ambiente pré-produtivo reproduz produção: tráfego real, concorrência real, comportamento de usuários, falhas de rede, vizinhos ruidosos, horário, volume e variedade de dados. O ambiente pré-produtivo valida os *conhecidos-desconhecidos* (interações previsíveis mas não provadas); os *desconhecidos-desconhecidos* só se revelam em produção. Consequência: investir em paridade tem retorno decrescente, e a estratégia completa combina paridade onde é barata e de alto retorno com proteções em produção (liberação gradual, flags, observabilidade; ver [entrega contínua](../entrega-continua/) e [observabilidade e operação](../observabilidade-e-operacao/)).

### Finalidade típica de cada ambiente

| Ambiente | Pergunta que responde | Vida útil | Dados |
|---|---|---|---|
| Desenvolvimento local | "Meu código roda e passa nos testes rápidos?" (fora de escopo: [sociotécnico](../sociotecnico/)) | por desenvolvedor | sintéticos mínimos |
| Efêmero por mudança | "Esta mudança isolada funciona de ponta a ponta e é revisável?" | horas a dias, destruído ao fechar a mudança | sintéticos semeados por mudança |
| Integração (compartilhado) | "As mudanças de várias equipes convivem?" | permanente, instável aceitável | sintéticos |
| Homologação / pré-produção | "A versão candidata, com configuração e topologia de produção, está pronta para liberar? O cliente aceita?" | permanente, estável | sintéticos realistas ou derivados e tratados |
| Produção | "O sistema atende usuários reais?" | permanente | reais |
| (opcional) Desempenho / carga | "Aguenta o volume e o padrão de acesso esperado?" | sob demanda | volume realista, tratado |

O número de ambientes é consequência das perguntas que precisam de respostas *diferentes em forma* (isolamento, estabilidade, dados, escala), não de tradição. Cada ambiente permanente adicional tem custo fixo de manutenção, deriva e fila.

## Regras

1. **DEVE** definir, por ambiente, a pergunta que ele responde, quem o usa, quem o mantém, sua estabilidade esperada e a política de dados. Porque: ambiente sem finalidade vira depósito de estado ambíguo e ninguém sabe interpretar seus resultados.
2. **DEVE** criar todos os ambientes a partir da mesma definição declarativa e do mesmo artefato de aplicação, variando só parâmetros explícitos de ambiente. Porque: definições distintas por ambiente são a origem principal de deriva e de "funciona em homologação".
3. **DEVE** promover o *mesmo artefato* imutável entre ambientes, com a configuração injetada de fora (ver [Configuração em runtime](./13-configuracao-em-runtime.md), [Infraestrutura imutável](./16-infraestrutura-imutavel.md)). Porque: recompilar por ambiente invalida o que foi testado.
4. **DEVE** usar, em todos os ambientes, o mesmo *tipo e versão* de cada serviço de apoio (banco, fila, cache, armazenamento de objetos, motor de busca). Porque: substitutos leves "equivalentes" têm incompatibilidades sutis que só se manifestam em produção; adaptadores de abstração escondem a diferença de interface, não de comportamento.
5. **DEVE** isolar produção de todos os demais ambientes por fronteira forte: contas/projetos/assinaturas distintos, redes sem rota para produção, credenciais distintas e não reutilizáveis, chaves de criptografia distintas, identidades de máquina distintas (ver [Organização de recursos na nuvem](./17-organizacao-de-recursos-na-nuvem.md), [Segmentação de rede](./26-segmentacao-de-rede.md)). Porque: erro, teste destrutivo ou credencial vazada fora de produção não pode alcançar produção.
6. **DEVE** garantir que ambiente não produtivo não acione efeitos externos reais (e-mail, SMS, cobrança, notificação a terceiros, integração produtiva). Porque: o incidente clássico é o ambiente de teste disparando mensagens a clientes reais.
7. **DEVE** garantir que nenhum dado real de pessoa chegue a ambiente não produtivo sem tratamento aprovado e controle de acesso equivalente ao de produção. Porque: ambientes não produtivos têm controles mais frouxos e ampliam a superfície de vazamento (técnicas de tratamento em [Ciclo de vida dos dados](../ciclo-de-vida-dos-dados/) e [Segurança por design](../seguranca-por-design/)).
8. **DEVE** manter o caminho de produção (pipeline, implantação, rollback) exercitado em todos os ambientes anteriores com o mesmo mecanismo. Porque: o mecanismo de implantação é a parte mais repetida e menos testada quando difere.
9. **DEVE** tratar a deriva como defeito mensurável: definir o estado esperado, comparar periodicamente com o real e alertar ou reconciliar. Porque: deriva não detectada invalida a premissa de paridade.
10. **DEVERIA** preferir ambientes efêmeros por mudança a um ambiente de integração/homologação compartilhado como único caminho, quando houver várias equipes ou mudanças paralelas e a definição do ambiente for totalmente automatizada. Porque: ambiente compartilhado serializa o trabalho, mistura mudanças não relacionadas e atribui falhas ambiguamente.
11. **DEVERIA** manter um ambiente de pré-produção permanente, estável e de topologia e configuração iguais às de produção, para validação final da candidata e aceitação. Porque: efêmeros isolam mudança, mas não substituem a verificação do conjunto integrado como será liberado.
12. **DEVERIA** dimensionar ambientes não produtivos de forma proporcional e *declarada* em relação a produção (mesma topologia, escala reduzida por fator conhecido). Porque: topologia igual com escala menor preserva a forma das falhas (partições, réplicas, balanceamento) a custo controlado.
13. **DEVERIA** aplicar a mesma observabilidade (métricas, logs, rastros, alertas) em ambientes não produtivos. Porque: o que não se enxerga em pré-produção não será entendido em produção.
14. **DEVERIA** encurtar as lacunas de tempo e de pessoas: liberar em lotes pequenos e frequentes, e manter quem escreve envolvido na implantação e na operação. Porque: reduzem o risco por liberação e o custo de diferenças residuais.
15. **DEVERIA** permitir que qualquer integrante reverta a última implantação em ambiente compartilhado, com notificação ao responsável. Porque: ambiente compartilhado "é feito para quebrar"; o conserto precisa ser barato e não depender da equipe autora.
16. **EVITAR** hospedar produção ou monitorar produção a partir de um ambiente não produtivo. Porque: o ambiente que valida a plataforma não pode ser dependência da plataforma.
17. **EVITAR** diferenças de ambiente codificadas em condicionais no código (`se ambiente == X`). Porque: ramos exclusivos de ambiente nunca são testados onde importam; use configuração, não lógica.
18. **EVITAR** copiar produção inteira para pré-produção "para ter paridade de dados". Porque: viola a regra 7 e raramente é necessário; paridade de dados significa paridade de *forma, volume e distribuição*, não de conteúdo.
19. **EVITAR** ambientes permanentes sem dono nem prazo (ambientes "de projeto" esquecidos). Porque: acumulam deriva, custo e credenciais válidas sem revisão.

## Decisões

### Dimensões de paridade: onde exigir e onde tolerar

| Dimensão | Exigir igual a produção | Diferença tolerável |
|---|---|---|
| Ferramentas (software, versões) | Tipo e versão de banco, fila, cache, motor de busca, sistema operacional da imagem base, versão de runtime da linguagem, proxies e balanceadores | Ferramentas de depuração e de análise adicionais, desde que isoladas |
| Topologia | Número de papéis e nós por papel que mude comportamento (réplica primária + secundárias, zonas, balanceador à frente, malha, segmentos de rede, regras de saída) | Menos instâncias por papel; menos zonas se a falha por zona não for o que se testa |
| Escala | Proporção entre componentes quando o gargalo depende dela | Valor absoluto de CPU, memória e instâncias, desde que declarado e extrapolável |
| Dados | Esquema, restrições, índices, distribuição estatística, cardinalidade, casos de borda, volume quando se testa desempenho | Conteúdo: sintético ou tratado em vez de real |
| Configuração | Mesmo conjunto de chaves e mesmos mecanismos de injeção; mesmos *valores* para o que afeta comportamento (limites, tempos-limite, políticas de repetição, flags de recurso) | Endereços, credenciais, identificadores de recurso, chaves externas (sempre distintos) |
| Tempo | Mesmo mecanismo e cadência de implantação | Frequência de liberação em ambientes anteriores pode ser maior |
| Pessoas | Mesma equipe responsável pela mudança até produção | Operadores de plataforma podem diferir por ambiente se o contrato for explícito |
| Efeitos externos | Contratos de integração iguais (formato, autenticação, limites) | Destinos: simulados, de teste do terceiro ou desligados (ver [Integração e legado](../integracao-e-legado/)) |
| Observabilidade | Mesmos sinais e mesmos alertas de saúde | Retenção menor; limiares de alerta mais frouxos |

### Quantos ambientes e quais

| Se | Faça | Senão |
|---|---|---|
| Uma equipe, um serviço, liberação frequente, testes automatizados fortes | Local + um ambiente de pré-produção + produção; efêmero se a automação permitir | Acrescente integração só quando surgir conflito real entre mudanças |
| Várias equipes alteram o mesmo conjunto de serviços em paralelo | Efêmeros por mudança + pré-produção compartilhada estável + produção | Um ambiente de integração compartilhado com fila de implantação e reversão fácil |
| Definição de ambiente ainda manual ou levando horas/dias | Automatizar antes de multiplicar ambientes; manter poucos ambientes permanentes | Efêmeros viabilizam-se só com criação em minutos |
| Há aceitação formal por cliente ou auditoria sobre versão candidata | Ambiente de pré-produção/aceitação dedicado e estável, com janela de congelamento | Aceitar a partir do efêmero revisável da própria mudança |
| Requisito de desempenho ou capacidade crítico | Ambiente de carga sob demanda com topologia e volume de dados proporcionais (criado e destruído por execução) | Medir em produção com carga sombra ou liberação gradual |
| Componente caro ou impossível de replicar (mainframe, hardware especializado, serviço licenciado único) | Ver tabela "Quando a paridade total é inviável" | Replicar o componente se o custo for menor que o dano esperado da diferença |

### Efêmero por mudança × homologação compartilhada

| Se | Faça | Senão |
|---|---|---|
| Fila para usar homologação, mudanças se sobrepondo, falha sem causa atribuível | Ambiente efêmero por mudança | Mantenha compartilhado enquanto o custo de automatizar exceder o da fila |
| Mudança toca poucos componentes; o resto pode ser estável | Efêmero parcial: sobe só o que mudou e aponta o restante para a versão estável compartilhada (ou roteia tráfego por cabeçalho de requisição para a versão da mudança) | Pilha completa efêmera se acoplamento for alto |
| Dados necessários são pequenos e semeáveis | Banco novo semeado por ambiente | Banco ramificado a partir de base sintética de referência, ou base somente leitura compartilhada |
| Domínio pouco acoplado, serviços novos com fronteiras limpas | Efêmero pode ser desnecessário; testes de contrato e pré-produção bastam | Efêmero se o acoplamento for legado e denso |
| Validação final do conjunto | Pré-produção estável mantém seu papel | Dispensar só se a liberação gradual em produção for confiável e reversível |

> Nota (posição minoritária): uma corrente defende investir pouco em homologação e mais em produção (observabilidade, liberação gradual, propriedade do código em produção), com o argumento de que cada implantação é uma combinação única de artefato, ambiente, infraestrutura e momento, e que o retorno de esforço pré-produtivo cai rápido após os primeiros defeitos. A posição dominante em engenharia de entrega mantém ambos: homologação para os conhecidos-desconhecidos e proteções em produção para o resto. Adote o conjunto; não use a corrente minoritária para justificar ausência de ambiente pré-produtivo sem proteções reais em produção.

### Quando a paridade total é inviável

| Situação | Alternativa |
|---|---|
| Custo proibitivo de replicar a escala | Topologia igual, escala reduzida por fator declarado; testes de carga pontuais sob demanda; liberação gradual em produção |
| Dependência de terceiro sem ambiente de teste | Simulador de contrato validado contra o real periodicamente; testes de contrato; liberação gradual |
| Dados reais imprescindíveis para reproduzir um defeito | Reproduzir em ambiente isolado de dados *tratados*; ou depurar em produção por observabilidade, nunca copiando dados crus |
| Hardware ou plataforma especial só em produção | Isolar o componente atrás de interface e testá-lo à parte; registrar a diferença como risco aceito com dono |
| Tráfego real impossível de sintetizar | Réplica de tráfego (sombra) para um ambiente isolado, com descarte de efeitos e tratamento de dados; ou canário |
| Pouco orçamento para muitos ambientes | Menos ambientes permanentes, mais efêmeros automatizados; desligar fora do horário (custo: [Custo e eficiência](../custo-e-eficiencia/)) |

Em todos os casos: **registrar a diferença** (dimensão, motivo, risco, dono, mitigação) em lista de diferenças conhecidas entre ambientes.

### Diferenças que costumam esconder defeitos × toleráveis

| Costuma esconder defeito (não tolerar) | Tolerável (se declarado) |
|---|---|
| Banco ou fila de tipo/versão distintos; substituto "em memória" | Menos capacidade absoluta |
| Esquema ou migrações aplicados diferentemente | Dados sintéticos com mesma forma |
| Volume e distribuição de dados triviais (poucas linhas, sem assimetria) em teste de consulta/índice | Retenção reduzida de logs |
| Topologia colapsada (um nó onde produção tem réplicas e balanceador): oculta falha de consistência, sessão, ordenação, tempo-limite | Menos zonas ou regiões, se não se testa essa falha |
| Configuração de limites/tempos-limite/repetições diferente | Credenciais, endereços e nomes diferentes |
| Rede aberta onde produção é segmentada (regras de saída, resolução de nomes, certificados) | Certificados de autoridade de teste, com a mesma cadeia de validação |
| Fuso, relógio, localidade, codificação de caracteres distintos | Ferramentas de diagnóstico extras |
| Flags de recurso em estados diferentes dos de produção sem registro | Flags novas ligadas só no ambiente que as testa |
| Implantação por caminho manual diferente do de produção | Frequência maior de implantação |
| Ausência de TLS, autenticação ou autorização "para facilitar" | Alertas menos sensíveis |

## Isolamento entre ambientes

Camadas, da mais forte à mais fraca; use a mais forte que o custo permitir para produção e combine camadas:

1. **Fronteira administrativa (conta/projeto/assinatura)**: produção em fronteira própria, separada de todos os não produtivos. Acesso entre fronteiras negado por padrão e concedido explicitamente. Políticas organizacionais (proibições, limites de região, de serviços) diferentes para produção e não produção. Custo: mais complexidade de implantação e de rede; é o preço aceito para reduzir exposição de dados e alcance de erros.
2. **Rede**: sem rota entre rede de produção e redes não produtivas; resolução de nomes separada; regras de saída explícitas; endpoints privados por fronteira.
3. **Identidade e credenciais**: credenciais, papéis e chaves de criptografia distintos por ambiente; segredos nunca compartilhados; credencial de um ambiente deve ser *inútil* em outro. Identidades de pessoas com acesso mínimo e temporário em produção.
4. **Pipeline**: a automação de implantação roda em fronteira própria (central, fora de produção), com permissão de implantar *em* cada ambiente, para que produção não precise alcançar não produção nem o contrário por meio do pipeline.
5. **Dados**: sem fluxo de dados reais para fora de produção sem tratamento; sem fluxo de não produção para produção.
6. **Efeitos externos**: destinos de integração (e-mail, pagamento, mensageria de terceiros) configurados por ambiente com valores inertes ou de teste.
7. **Cotas e custo**: cotas e orçamentos por ambiente, para que a falha de custo ou de limite de um não esgote o outro.

Teste de aceitação do isolamento: com as credenciais e rede de qualquer ambiente não produtivo, é impossível ler, escrever ou enumerar recursos de produção. Verifique periodicamente, não só no desenho.

## Dados para ambientes não produtivos

| Estratégia | Vantagem | Risco/limite | Quando usar |
|---|---|---|---|
| Sintéticos gerados por regras do esquema | Sem exposição; reprodutíveis; semeáveis por ambiente efêmero | Podem ter forma irreal (poucas contas, chaves repetidas, distribuição uniforme) e esconder defeitos | Padrão para efêmeros e integração |
| Sintéticos calibrados por estatísticas agregadas de produção (cardinalidade, assimetria, tamanhos, proporção entre tabelas) | Forma realista sem conteúdo real | Exige processo de extração só de estatísticas | Pré-produção, desempenho |
| Amostra de produção com tratamento (anonimização/mascaramento) | Casos de borda reais | Reidentificação, vazamento por colunas esquecidas, custo do processo, obrigações contratuais e legais | Só com processo aprovado ([Ciclo de vida dos dados](../ciclo-de-vida-dos-dados/)) |
| Ramificação (cópia barata) de base de referência | Criação rápida e isolada por mudança | Depende da base de referência ser sintética ou tratada | Efêmeros com esquema grande |
| Réplica de tráfego com descarte de efeitos | Padrões reais de acesso | Dados reais em trânsito; exige exclusão de segredos, identificadores e endereços | Caso excepcional, ambiente isolado, controles de produção |

Regras específicas:

- Gere dados com **várias contas e chaves distintas** para não escrever sempre nas mesmas linhas; teste com padrão de inserção realista.
- Versione o conjunto semeado junto do esquema; migrações devem rodar sobre ele em todo ambiente.
- Rotule dados tratados e proíba, por controle técnico, o caminho inverso (restaurar não produção em produção).
- Para desempenho, a *distribuição* dos dados importa mais do que o conteúdo: volume, cardinalidade e assimetria determinam planos de consulta e contenção.

## Deriva: detecção e correção

| Tipo | Sinal | Detecção | Correção |
|---|---|---|---|
| Deriva de infraestrutura (real × declarado) | Plano de reaplicação mostra diferenças sem mudança de código | Comparação periódica entre estado declarado e real; alerta sobre mudanças fora do pipeline | Reaplicar a definição; remover acesso de escrita manual; trilha de auditoria |
| Deriva de versão (ambiente A ≠ B) | Componente em versões distintas | Inventário de versões por ambiente, comparado automaticamente | Atualizar em lote; política de versão alvo única; ver [Manutenção da plataforma](./28-manutencao-e-atualizacao-da-plataforma-de-execucao.md) |
| Deriva de configuração | Chaves ou valores presentes em um ambiente e ausentes em outro | Diferença estrutural das configurações (chaves e valores não secretos), com exceções declaradas | Fonte única de configuração com sobrescritas explícitas por ambiente |
| Deriva de esquema/dados | Migrações aplicadas em ordem ou estado distintos | Verificação de versão e de somas de verificação do esquema | Migrações automatizadas como parte da implantação |
| Deriva de comportamento | Mesma versão, resultados diferentes | Teste de fumaça idêntico executado em cada ambiente e comparado | Investigar dimensão de paridade violada; registrar ou corrigir |

Regras de prática: proibir alteração manual em ambientes compartilhados (ou torná-la excepcional, registrada e reconciliada); reconstruir ambientes periodicamente do zero a partir da definição (prova de que a definição basta); vida curta como forma de eliminar deriva; manter a lista de diferenças conhecidas sob revisão.

## Checklist

**Ao planejar**

- [ ] Cada ambiente tem pergunta, dono, estabilidade, política de dados e prazo de vida declarados.
- [ ] Definição única e declarativa; parâmetros por ambiente listados e revisados.
- [ ] Mesmo artefato promovido entre ambientes; nada recompilado por ambiente.
- [ ] Serviços de apoio com mesmo tipo e versão em todos os ambientes.
- [ ] Topologia de pré-produção igual à de produção; escala reduzida por fator declarado.
- [ ] Lista de diferenças conhecidas (dimensão, motivo, risco, dono, mitigação).
- [ ] Fronteira administrativa, rede, credenciais, chaves e pipeline separados para produção.
- [ ] Efeitos externos desativados ou apontados a destinos inertes fora de produção.
- [ ] Estratégia de dados escolhida; nenhum dado real sem tratamento aprovado.
- [ ] Decisão entre efêmeros e compartilhado justificada (paralelismo, tempo de criação, acoplamento).
- [ ] Criação de ambiente automatizada, com meta de tempo (minutos para efêmeros) e destruição automática.
- [ ] Mecanismo de detecção de deriva e periodicidade definidos.
- [ ] Observabilidade equivalente em pré-produção.

**Ao revisar**

- [ ] Com credenciais e rede de qualquer ambiente não produtivo, produção é inalcançável (testado).
- [ ] Nenhuma condicional por nome de ambiente no código.
- [ ] Ambiente sem dono ou além do prazo é removido.
- [ ] Reaplicar a definição não produz diferenças inesperadas.
- [ ] Defeitos "só em produção" recentes foram classificados por dimensão de paridade violada e a causa tratada.
- [ ] Ambiente compartilhado tem reversão fácil por qualquer integrante e política de uso/fila.
- [ ] Dados não produtivos sem conteúdo real ou com tratamento comprovado; caminho inverso bloqueado.
- [ ] Efêmeros são destruídos ao fechar a mudança; custo por ambiente é visível.
- [ ] Hospedagem e monitoramento de produção não dependem de ambiente não produtivo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Funciona em homologação, quebra em produção" recorrente | Classificar a causa por dimensão; fechar a diferença ou registrar o risco; revisar versões, topologia, configuração e dados |
| Substituto leve local (banco embutido, cache em processo) onde produção usa serviço distinto | Mesmo tipo e versão de serviço em todo ambiente, provisionado por automação |
| Homologação única compartilhada com fila de implantação e "quem está usando?" em canal de conversa | Efêmeros por mudança; se não for possível, agendamento e reversão simples |
| Ambiente de homologação permanentemente quebrado ou instável | Torná-lo reconstruível em minutos; separar integração instável de pré-produção estável |
| Definição de ambiente diferente por ambiente (arquivos copiados e editados) | Uma definição, parâmetros por ambiente |
| Edição manual em console para "resolver rápido" | Proibir; reconciliar; auditar |
| Credenciais, segredos ou chaves reutilizados entre ambientes | Credenciais distintas por ambiente; revogar a reutilizada |
| Produção acessível a partir da rede de desenvolvimento ou testes | Segmentar; remover rota; testar a negação |
| Cópia crua de banco de produção para teste | Dados sintéticos ou tratados; remover cópia; avaliar incidente |
| Ambiente de teste enviando e-mails ou cobranças reais | Destinos inertes por padrão; lista de permissão em vez de lista de bloqueio |
| Código com `se ambiente == produção` | Parametrizar; mover para configuração; testar ambos os ramos |
| Ambientes por equipe/projeto esquecidos, com credenciais ativas e custo | Dono, prazo e destruição automática |
| Pré-produção com 1/10 da topologia (sem réplicas, sem balanceador) | Mesma topologia, escala menor |
| Liberações mensais com lote grande | Encurtar a lacuna de tempo: lotes pequenos, frequência alta |
| Equipe que escreve não opera nem observa | Propriedade fim a fim, incluindo plantão e leitura da instrumentação após a implantação |
| Investir só em pré-produção, nada em proteção de produção | Complementar com liberação gradual, flags, observabilidade, reversão rápida |

## Exemplo agnóstico

Definição única de ambiente com parâmetros explícitos (pseudocódigo declarativo neutro):

```
module ambiente(nome, perfil, escala, origem_dados, prazo_vida):
    conta_alvo        = mapa_contas[perfil]            # produção != demais
    rede              = criar_rede(isolada=true, rota_para_producao=false)
    servico_banco     = criar(tipo=BANCO_X, versao=VERSAO_ALVO, replicas=topologia[perfil].replicas)
    servico_fila      = criar(tipo=FILA_Y,  versao=VERSAO_ALVO)
    aplicacao         = implantar(artefato=ARTEFATO_IMUTAVEL_DA_MUDANCA,
                                  instancias=escala[perfil],
                                  config=config_base + sobrescritas[perfil])
    credenciais       = emitir(escopo=nome, valido_em=[nome])    # inúteis em outro ambiente
    efeitos_externos  = destinos_inertes   se perfil != PRODUCAO
    dados             = semear(origem_dados)  se perfil != PRODUCAO   # sintético ou tratado
    observabilidade   = mesmas_metricas_e_alertas(limiar=perfil.limiar)
    se prazo_vida: agendar_destruicao(em=prazo_vida)

topologia  = { PRE_PROD: replicas=2 + balanceador + zonas=2,  PRODUCAO: replicas=2 + balanceador + zonas=2,
               EFEMERO:  replicas=1 + balanceador }          # diferença declarada na lista de diferenças
escala     = { PRODUCAO: N, PRE_PROD: N/4, EFEMERO: minima }
```

Por mudança (efêmero):

```
ao abrir(mudanca):
    ambiente("mud-" + id(mudanca), perfil=EFEMERO, escala=minima, origem_dados=SEMENTE_VERSIONADA, prazo_vida=7d)
    publicar(url_revisavel, mudanca)
ao fechar_ou_mesclar(mudanca):
    destruir("mud-" + id(mudanca))
```

Detecção de deriva (periódica):

```
para cada ambiente em [PRE_PROD, PRODUCAO]:
    real     = inventariar(ambiente)             # versões, topologia, chaves de configuração
    esperado = renderizar(modulo ambiente, parametros(ambiente))
    diferencas = comparar(real, esperado) - diferencas_conhecidas
    se diferencas: alertar(dono(ambiente), diferencas)
comparar_chaves(config[PRE_PROD], config[PRODUCAO]) # mesmas chaves; valores distintos só nas permitidas
```

Lista de diferenças conhecidas (registro mínimo):

```
| dimensão | diferença | motivo | risco | dono | mitigação |
| escala   | 1/4 das instâncias | custo | gargalo só em carga plena | equipe X | teste de carga sob demanda trimestral |
```

## Referências

**Livros**

- Kief Morris, *Infrastructure as Code* (2ª ed.), capítulos sobre ambientes e consistência — https://www.thoughtworks.com/insights/books/infrastructure-as-code-2nd-edition — embasa: ambientes consistentes mas não idênticos, configuração por ambiente separada da definição, o mesmo código provisionando todos os ambientes, deriva de ambientes construídos à mão. (Página oficial aberta; o texto integral do livro não foi aberto: capítulo citado por conhecimento consolidado, e as regras vêm confirmadas pelas demais fontes abertas.)

**Artigos/papers**

- Alice Goldfuss, "Center stage: Best practices for staging environments", *Increment* nº 3 — https://increment.com/development/center-stage-best-practices-for-staging-environments/ — embasa: finalidade da homologação (conhecidos-desconhecidos), dimensões de paridade (código, dados, infraestrutura, hardware, plataforma, monitoramento), dados sintéticos × amostra de produção, reversão por qualquer pessoa, alternativas (liberação parcial).

**Blogs**

- Charity Majors, "I test in prod", *Increment* nº 10 (Testing) — https://increment.com/testing/i-test-in-production/ — embasa: limites de homologação, retorno decrescente do esforço pré-produtivo, investimento em observabilidade e propriedade em produção (posição minoritária registrada).
- Thoughtworks, "Ephemeral testing environments: kill your darlings" — https://www.thoughtworks.com/en-sg/insights/blog/testing/ephemeral-testing-environments-kill-darlings — embasa: limites de ambientes de teste compartilhados e de longa vida (gargalo, deriva), ambientes efêmeros por tarefa, automação e autosserviço, adequação ao contexto.

**Sites/guias de referência**

- *The Twelve-Factor App*, "Dev/prod parity" — https://12factor.net/dev-prod-parity — embasa: lacunas de tempo, pessoas e ferramentas; mesmo tipo e versão de serviços de apoio em todos os ambientes; limites de adaptadores e substitutos leves.
