---
assunto: "construcao-do-zero"
topico: "lancamento"
resumo: "Fase 11 da construção do zero: o foco é expor o sistema a usuários reais de forma gradual e reversível (ondas pequenas, critério de avanço e de recuo definido antes, carga inicial de dados conferida, suporte e comunicação prontos), tratando o lançamento como experimento que testa a hipótese do produto."
quando_ler: "com o escopo mínimo completo e a revisão de prontidão feita, ao planejar a primeira exposição a usuários reais e a cada abertura para um público maior"
relacionados: [construcao-do-zero/03-riscos-e-escopo-minimo, construcao-do-zero/10-prontidao-para-operar, construcao-do-zero/12-evolucao, entrega-continua/06-gestao-de-releases, entrega-continua/07-feature-flags, entrega-continua/08-estrategias-de-implantacao, entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao, entrega-continua/12-rollback-e-roll-forward, planejamento-e-requisitos/15-mvp-produto-minimo-viavel, produto-ux-e-processo/09-feedback-continuo-de-usuarios-em-producao, observabilidade-e-operacao/18-gestao-de-incidentes]
---
# Fase 11: lançamento

## Conceitos

**Foco desta fase.** Pôr usuários reais no sistema limitando o estrago de cada erro. Lançar não é um dia nem um botão: é uma sequência de ondas, cada uma maior que a anterior, com um critério escrito antes para avançar, parar ou recuar. O sistema já está em produção desde a fase 07; o que muda agora é quem o usa.

**Implantar não é liberar.** Implantação é o código chegar ao ambiente; liberação é o usuário enxergar a funcionalidade. A fase 07 automatizou a primeira; esta fase controla a segunda, por público (quem entra em cada onda) e, quando preciso, por chave de funcionalidade.

**Por que vem aqui.** Antes da fase 10 não haveria como saber se a onda vai bem nem como voltar atrás. Depois desta fase, a 12 passa a decidir com dados de uso em vez de suposição. O lançamento também é o primeiro teste real da hipótese de valor escrita na fase 03: o critério de sucesso do piloto vem de lá, não é inventado agora.

**O que sai pronto.**

| Artefato | Forma mínima |
|---|---|
| Plano de ondas | Quem entra em cada onda, quando, e o dono de cada passo |
| Critério de avanço e de recuo | Números decididos antes: o que permite a próxima onda, o que obriga a parar, o que obriga a reverter |
| Dados iniciais | Carga dos dados dos primeiros clientes, conferida com eles |
| Caminho de volta | Reversão ensaiada (fase 10) e o que acontece com os dados criados se a onda recuar |
| Suporte | Canal único para os primeiros usuários, com tempo de resposta combinado |
| Comunicação | O que cada cliente foi avisado que muda, quando, e a quem recorrer |
| Medição da hipótese | Os eventos que calculam o critério de sucesso do piloto, já coletados |
| Lista de conferência | Passada antes da primeira onda; lacunas aceitas registradas |

**Fios que continuam aqui.** Segurança: antes da primeira onda, reavaliar a linha de base da fase 08 contra a exposição real (ameaças aceitas "até o lançamento" vencem agora); contas e papéis reais criados com menor privilégio. Testes: a suíte inteira roda antes de cada onda e a sonda sintética roda durante. Operação: o plantão da fase 10 vale desde a primeira onda, com atenção redobrada nas primeiras horas de cada uma.

**Iteração.** Cada onda é um ciclo: liberar, observar, decidir. Problema encontrado volta à fase dona (regra de negócio na 09, alerta na 10, autorização na 08) e a onda só avança depois da correção. A fase se repete a cada abertura de público: novo segmento, cadastro público, novo país.

**Onde está o conhecimento.**

| Tema | Tópico dono |
|---|---|
| Separar implantação de liberação; planejar a release | [gestão de releases](../entrega-continua/06-gestao-de-releases.md) |
| Chaves de funcionalidade: tipos e ciclo de vida | [feature flags](../entrega-continua/07-feature-flags.md) |
| Substituição gradual, azul e verde, canário | [estratégias de implantação](../entrega-continua/08-estrategias-de-implantacao.md) |
| Expor aos poucos e verificar antes de ampliar | [entrega progressiva e verificação pós-implantação](../entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao.md) |
| Voltar atrás ou corrigir para a frente | [rollback e roll-forward](../entrega-continua/12-rollback-e-roll-forward.md) |
| Hipótese, critério de sucesso e decisão do MVP | [MVP: produto mínimo viável](../planejamento-e-requisitos/15-mvp-produto-minimo-viavel.md) |
| Critérios para um serviço receber tráfego | [revisão de prontidão para produção](../observabilidade-e-operacao/24-revisao-de-prontidao-para-producao.md) |
| Papéis e comunicação durante incidente | [gestão de incidentes](../observabilidade-e-operacao/18-gestao-de-incidentes.md) |
| Trazer dados de planilhas e sistemas anteriores | [importação em lote](../componentes-comuns-de-produto/14-importacao-em-lote.md) |
| Conviver com o sistema anterior e migrar dados | [coexistência e migração de dados do legado](../integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado.md) |
| Criar e configurar um cliente novo | [ciclo de vida do tenant](../multi-tenancy/08-ciclo-de-vida-do-tenant.md) |
| Ouvir os usuários depois de liberar | [feedback contínuo de usuários em produção](../produto-ux-e-processo/09-feedback-continuo-de-usuarios-em-producao.md) |
| Eventos que medem o uso do produto | [eventos de analytics de produto](../componentes-comuns-de-produto/17-eventos-de-analytics-de-produto.md) |
| Simular a carga esperada antes de abrir | [testes de carga](../testes-e-qualidade/21-testes-de-carga.md) |

## Regras

1. **DEVE** liberar em ondas, começando pelo menor público que ainda ensina algo, e ampliar só depois de observar. Porque: o raio de impacto de um erro é o tamanho da onda. Ver [entrega progressiva](../entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao.md).
2. **DEVE** escrever antes da primeira onda os critérios numéricos de avançar, parar e reverter, com janela de observação definida. Porque: critério decidido durante o problema é decidido sob pressão e viés.
3. **DEVE** dar um dono a cada passo do plano e a cada decisão de avançar ou recuar. Porque: passo sem dono não é executado ou é executado duas vezes.
4. **DEVE** confirmar que o caminho de volta funciona para esta onda, inclusive o destino dos dados reais criados nela. Porque: reverter código é fácil; dado gravado no formato novo não volta sozinho. Ver [rollback e roll-forward](../entrega-continua/12-rollback-e-roll-forward.md).
5. **DEVE** carregar os dados iniciais por procedimento repetível e conferi-los com o cliente antes do primeiro uso. Porque: o primeiro contato com dado errado destrói a confiança que o piloto precisa medir.
6. **DEVE** medir a hipótese de valor da fase 03 com os eventos já instrumentados e não mudar o critério de sucesso depois de ver os dados. Porque: o lançamento é o experimento; mudar a régua depois invalida o resultado. Ver [MVP](../planejamento-e-requisitos/15-mvp-produto-minimo-viavel.md).
7. **DEVE** reavaliar antes da primeira onda as ameaças aceitas e as lacunas de prontidão que tinham prazo "até o lançamento". Porque: a exposição muda no momento em que entra usuário real.
8. **DEVE** oferecer aos primeiros usuários um canal único de suporte, com resposta rápida, e registrar cada contato. Porque: os primeiros relatos são a fonte mais barata de defeitos e de requisitos. Ver [feedback contínuo de usuários em produção](../produto-ux-e-processo/09-feedback-continuo-de-usuarios-em-producao.md).
9. **DEVE** comunicar a cada cliente o que muda, quando e a quem recorrer, antes da onda dele. Porque: mudança de processo sem aviso vira chamado de suporte e rejeição.
10. **DEVERIA** evitar liberar em véspera de fim de semana, feriado ou pico do negócio do cliente. Porque: o período de observação precisa de gente disponível dos dois lados.
11. **DEVERIA** manter o processo antigo do cliente disponível durante a primeira onda. Porque: é o plano de contingência mais barato enquanto o sistema não provou confiança.
12. **DEVERIA** testar a carga antes de abrir quando o público da onda não puder ser limitado. Porque: sem limite de público, a onda não protege contra o pico. Ver [testes de carga](../testes-e-qualidade/21-testes-de-carga.md).
13. **EVITAR** lançamento único para todos no mesmo dia. Porque: transforma todo defeito em incidente total e não deixa margem para aprender.
14. **EVITAR** acrescentar funcionalidade na semana do lançamento. Porque: mudança de última hora entra sem o período de observação que as demais tiveram.
15. **EVITAR** declarar sucesso pela ausência de reclamação. Porque: usuário que desistiu não reclama; só a medição de uso distingue os dois casos.

## Decisões

**O que fazer agora e o que adiar**

| Se | Faça | Senão |
|---|---|---|
| os clientes são poucos e conhecidos | Ondas por cliente, com acompanhamento próximo | Ondas por percentual de usuários ou de tráfego, com comparação automática de indicadores |
| a funcionalidade pode ser ligada por cliente | Chave de liberação por cliente; implantar para todos, liberar por onda | Controlar a onda pelo cadastro: só entra quem foi convidado |
| a onda violou o critério de parar | Congelar a ampliação, corrigir, repetir a janela de observação | Avançar para a próxima onda |
| a onda violou o critério de reverter (dado errado, vazamento, perda de dinheiro) | Reverter a liberação, voltar o cliente ao processo anterior, tratar como incidente | Corrigir para a frente |
| há dados em planilha ou sistema anterior | Carga assistida por roteiro revisado, com conferência de totais | Cadastro manual pelo próprio cliente, se o volume for pequeno |
| o público da onda não pode ser limitado | Teste de carga e limite de taxa antes de abrir | Seguir com a onda limitada |
| a ameaça aceita vencia no lançamento | Tratar ou renovar a aceitação com novo prazo e dono | Seguir |

**Adiado nesta fase, com o gatilho que tira do adiamento**

| Adiado | Gatilho |
|---|---|
| Autoatendimento de cadastro de cliente | Número de clientes em que a carga assistida passa a consumir mais de um dia por semana do time |
| Análise automática de canário | Público grande o bastante para comparação estatística entre grupos |
| Plataforma de experimentos | Primeira decisão de produto que precise de comparação controlada |
| Página pública de situação | Primeiro cliente fora do piloto assistido |
| Divulgação ampla e precificação definitiva | Hipótese de valor confirmada na avaliação da fase 12 |
| Migração automatizada do sistema anterior | Mais clientes do que a carga assistida comporta |

**Rigor conforme o porte**

| Contexto | Rigor |
|---|---|
| Protótipo descartável | Não se lança; mostra-se a quem responde à pergunta, com aviso de que é descartável |
| Produto pequeno (1 a 3 pessoas) | Duas ou três ondas por cliente, critérios de uma página, carga assistida, canal de mensagens direto; cerca de 1 semana |
| Sistema crítico ou regulado | Plano de lançamento aprovado, operação em paralelo com o processo anterior e conciliação diária, janela de mudança formal, comunicação a regulador ou auditoria quando exigida, critério de reversão com responsável designado |

## Checklist

**Ao planejar**

- [ ] O escopo mínimo está completo em produção e a revisão de prontidão foi feita?
- [ ] O critério de sucesso do piloto é o que foi escrito na fase 03?
- [ ] As ondas têm público, data e dono?
- [ ] Os clientes da primeira onda foram avisados e aceitaram participar?

**Ao revisar (critério para avançar)**

- [ ] Os critérios de avançar, parar e reverter estavam escritos antes da primeira onda?
- [ ] Cada onda cumpriu o critério de avanço durante a janela de observação inteira?
- [ ] Os dados iniciais de cada cliente foram conferidos com ele?
- [ ] O caminho de volta foi confirmado para os dados reais?
- [ ] Todo contato de suporte foi registrado e classificado (defeito, dúvida, pedido)?
- [ ] As ameaças e lacunas com prazo no lançamento foram tratadas ou renovadas?
- [ ] Os eventos que medem a hipótese estão sendo coletados para todos os clientes da onda?
- [ ] Todo o público planejado para o piloto está no sistema?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Data de lançamento para todos os clientes no mesmo dia | Dividir em ondas com janela de observação |
| "Se der problema a gente vê" | Escrever critérios de parar e de reverter antes |
| Primeira implantação em produção feita no dia do lançamento | Produção existe desde a fase 07; lançar é liberar, não implantar |
| Dados do cliente digitados às pressas na véspera | Carga por roteiro, conferida com o cliente |
| Funcionalidade nova entrando dois dias antes | Congelar o escopo da onda; o resto entra depois |
| Suporte por vários canais, sem registro | Canal único e registro de cada contato |
| Sucesso declarado porque ninguém reclamou | Medir uso contra o critério da hipótese |
| Critério de sucesso ajustado depois de ver os números | Manter a régua; registrar a decisão com o resultado real |
| Onda ampliada com alerta disparando | Parar, corrigir, repetir a janela |
| Ameaça "aceita até o lançamento" esquecida | Revisar a lista da fase 08 antes da primeira onda |

## Exemplo agnóstico

Continuação do sistema de locação de equipamentos (ficha no [índice](./INDICE.md)).

```
fase: 11 (dias 26 a 30 de 30)
pre_condicao: 6 de 6 operações em produção; revisão de prontidão feita (2 lacunas aceitas)
plano_de_ondas:
  onda 1  dia 26        1 locadora (a mais próxima do time), 40 contratos por dia
  observação dias 27-28 janela de 2 dias úteis
  onda 2  dia 29        as outras 4 locadoras -> 5 no total, 200 contratos por dia
  dia 30                observação da onda 2 e início do piloto de 4 semanas

criterios (escritos no dia 25):
  avançar para a onda 2 se, na janela de 2 dias:
    falhas <= 0,5% das requisições  -> 40 contratos x 10 requisições x 2 dias = 800 requisições -> no máximo 4 falhas
    0 reserva dupla; 0 ocorrência de acesso entre locadoras; nenhum alerta de plantão sem causa resolvida
  parar (não ampliar) se: falhas entre 5 e 16 na janela, ou defeito que obrigue o atendente a voltar à planilha
  reverter se: qualquer reserva dupla, qualquer vazamento entre locadoras, qualquer cobrança com valor errado,
               ou mais de 16 falhas (2%) na janela
  dono da decisão: quem está de plantão, junto com produto

dados_iniciais: carga assistida por roteiro revisado (catálogo de equipamentos e reservas em aberto da planilha)
  conferência com o dono da locadora: total de equipamentos e de reservas em aberto bate com a planilha
caminho_de_volta: planilha antiga mantida em modo leitura por 2 semanas; exportação diária das reservas e contratos do sistema
seguranca: A6 (pessoa desligada mantém acesso): procedimento manual conferido com as contas reais; automação segue adiada;
           A7 (enumeração de equipamentos) segue aceita enquanto o piloto for fechado; rever na abertura;
           contas reais criadas: 1 dono e os atendentes de cada locadora, cada um com o papel mínimo
suporte: um grupo de mensagens por locadora; resposta em até 30 minutos no horário comercial; todo contato registrado

resultado_da_onda_1 (janela dos dias 27 e 28): 812 requisições, 2 falhas (0,25%), 0 reserva dupla, 0 acesso cruzado
  11 contatos de suporte desde o dia 26: 7 dúvidas, 3 pedidos, 1 defeito (rótulo de data confuso, corrigido no dia 27)
  -> critério de avanço cumprido; onda 2 liberada no dia 29
medicao_da_hipotese (em coleta desde o dia 26): tempo de fechamento por contrato; proporção de contratos feitos no sistema por locadora
```

O critério de sucesso do piloto (ao menos 3 das 5 locadoras com 80% ou mais dos contratos no sistema na semana 4) foi fixado na fase 03 e é avaliado na fase 12.

## Referências

**Livros**

- Google, *Site Reliability Engineering*, cap. 27 ("Reliable Product Launches at Scale") — https://sre.google/sre-book/reliable-product-launches/ — embasa: lista de conferência de lançamento; liberação gradual e em estágios; canário; chaves de funcionalidade; plano de liberação com responsável por passo.
- Google, *Site Reliability Engineering*, apêndice E ("Launch Coordination Checklist") — https://sre.google/sre-book/launch-checklist/ — embasa: itens a conferir antes de lançar, agrupados em arquitetura, capacidade, confiabilidade e failover, monitoramento, segurança, automação, crescimento, dependências externas e planejamento da liberação.

**Artigos/papers**

- Pete Hodgson, "Feature Toggles (aka Feature Flags)" (martinfowler.com) — https://martinfowler.com/articles/feature-toggles.html — embasa: separar implantação de liberação por chaves; categorias de chave com tempo de vida e dinamismo diferentes; custo de manter chaves e necessidade de removê-las.

**Blogs**

- Danilo Sato, "CanaryRelease" (martinfowler.com) — https://martinfowler.com/bliki/CanaryRelease.html — embasa: reduzir o risco de uma versão nova expondo-a primeiro a um subconjunto pequeno de usuários, ampliando aos poucos e mantendo a reversão rápida.

**Sites/guias de referência**

- GOV.UK Service Manual, "How the beta phase works" — https://www.gov.uk/service-manual/agile-delivery/how-the-beta-phase-works — embasa: fase de exposição controlada a usuários reais antes da abertura ampla (beta privado e depois público), com o serviço já em ambiente real e melhorado a partir do uso.
