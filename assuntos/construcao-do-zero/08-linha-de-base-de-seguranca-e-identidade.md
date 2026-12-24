---
assunto: "construcao-do-zero"
topico: "linha-de-base-de-seguranca-e-identidade"
resumo: "Fase 08 da construção do zero: o foco é fechar a linha de base de segurança antes de qualquer dado real entrar (modelo de ameaças completo do fluxo central, autorização por objeto e por papel, prova de isolamento, segredos, verificações no pipeline, trilha de auditoria e privacidade), aprofundando o que as fases 03 a 07 iniciaram."
quando_ler: "com o esqueleto no ar e autenticação real funcionando, antes de construir fatias que gravam dado de cliente e sempre que mudar uma fronteira, um dado ou um ator"
relacionados: [construcao-do-zero/03-riscos-e-escopo-minimo, construcao-do-zero/07-esqueleto-ambulante-com-pipeline, construcao-do-zero/09-primeira-fatia-vertical-com-testes, seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/10-gestao-de-segredos, seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, identidade-e-acesso/16-fundamentos-de-autorizacao, identidade-e-acesso/17-controle-de-acesso-baseado-em-papeis, multi-tenancy/04-garantia-de-isolamento-e-prevencao-de-vazamento]
---
# Fase 08: linha de base de segurança e identidade

## Conceitos

**Foco desta fase.** Transformar a segurança que já existe em pedaços (ameaças anotadas na fase 03, provedor de identidade decidido na 04, isolamento decidido na 05, identidade no contrato da 06, autenticação real e segredos fora do repositório na 07) em uma linha de base completa e verificada por máquina. A pergunta da fase: se dado real de cliente entrasse amanhã, o que um adversário, um usuário curioso ou um erro nosso conseguiria fazer?

**Esta fase não é o começo da segurança.** O que cada fase anterior já entregou:

| Fase | O que já foi feito |
|---|---|
| 01 | Dados sensíveis e obrigações legais anotados |
| 02 | Isolamento, privacidade e conformidade como cenários e restrições com medida |
| 03 | Primeira passada de ameaças; segurança fora da barganha de escopo |
| 04 | Autenticação adotada em vez de construída; fronteiras de confiança no diagrama |
| 05 | Modelo de isolamento entre clientes; classificação, finalidade e retenção de dados |
| 06 | Identidade vinda de fonte autenticada; autorização por objeto no contrato |
| 07 | Autenticação real, teste de acesso cruzado, tráfego cifrado, segredos fora do repositório |

**Por que o aprofundamento vem aqui.** Antes do esqueleto não há onde pendurar verificações automáticas nem superfície real para modelar. Depois da fase 09 já haveria regra de negócio escrita sobre um modelo de autorização improvisado. O ponto barato é entre o esqueleto e a primeira fatia.

**O que sai pronto.**

| Artefato | Forma mínima |
|---|---|
| Modelo de ameaças do fluxo central | Diagrama com fluxos de dados e fronteiras de confiança; lista de ameaças; cada uma com tratamento, dono e item rastreável |
| Modelo de autorização | Papéis, permissões e a regra por objeto, com negação por padrão, registrados como decisão |
| Prova de isolamento | Teste automatizado de acesso cruzado em toda operação do contrato, existente ou futura |
| Segredos | Inventário, armazenamento em cofre ou identidade de carga, rotação testada uma vez |
| Verificações no pipeline | Varredura de segredos, dependências com vulnerabilidade conhecida, análise estática básica |
| Trilha de auditoria mínima | Quem fez o quê em qual objeto, separada do log operacional |
| Privacidade | Inventário da fase 05 conferido contra o que o esqueleto realmente grava e registra em log |
| Requisitos de segurança das fatias | Critérios de aceite de segurança que toda fatia da fase 09 herda |

**Fios que continuam aqui.** Testes: todo controle desta fase tem teste automatizado; controle sem teste não entra na linha de base. Operação: a trilha de auditoria e os alertas de segurança são sinais operacionais que a fase 10 inclui no plantão; a capacidade de revogar acesso e rotacionar segredo é preparada agora, antes do incidente.

**Iteração.** O modelo de ameaças é refeito em sessão curta a cada fatia que muda fronteira, dado ou ator. A linha de base é reavaliada antes do lançamento (fase 11) e a cada mudança de exposição depois dele (fase 12).

**Onde está o conhecimento.**

| Tema | Tópico dono |
|---|---|
| Negação por padrão, falha segura, mediação completa | [princípios de design seguro](../seguranca-por-design/01-principios-de-design-seguro.md) |
| Processo leve e contínuo de ameaças, tratamento e dono | [modelagem de ameaças](../seguranca-por-design/02-modelagem-de-ameacas.md) |
| Catálogos de risco como lista de conferência | [OWASP Top 10 e catálogos de riscos](../seguranca-por-design/03-owasp-top-ten-e-catalogos-de-riscos.md) |
| Inventariar, guardar, entregar e rotacionar credenciais | [gestão de segredos](../seguranca-por-design/10-gestao-de-segredos.md) |
| Limitar o que cada componente e operador pode fazer | [menor privilégio e isolamento](../seguranca-por-design/11-menor-privilegio-e-isolamento.md) |
| Dependências, ferramentas e o caminho do commit ao artefato | [segurança da cadeia de suprimentos](../seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos.md) |
| Atividades de segurança por fase e critérios de aceite | [ciclo de desenvolvimento seguro](../seguranca-por-design/14-ciclo-de-desenvolvimento-seguro.md) |
| Análise estática e dinâmica, composição, segredos, pentest | [testes de segurança](../seguranca-por-design/15-testes-de-seguranca.md) |
| Eventos de segurança com integridade verificável | [trilha de auditoria e detecção](../seguranca-por-design/16-trilha-de-auditoria-e-deteccao.md) |
| Minimização, finalidade, base legal, avaliação de impacto | [privacidade por design](../seguranca-por-design/19-privacidade-por-design.md) |
| Identificar, autenticar, autorizar e registrar como etapas distintas | [fundamentos de identidade e acesso](../identidade-e-acesso/01-fundamentos-de-identidade-e-acesso.md) |
| Conta, identidade externa e identificador interno | [modelagem de contas e identidades](../identidade-e-acesso/02-modelagem-de-contas-e-identidades.md) |
| Expiração, revogação e encerramento de sessão | [sessões](../identidade-e-acesso/09-sessoes.md) |
| Sujeito, ação, recurso e contexto; autorização por objeto | [fundamentos de autorização](../identidade-e-acesso/16-fundamentos-de-autorizacao.md) |
| Papéis, permissões e escopo | [controle de acesso baseado em papéis](../identidade-e-acesso/17-controle-de-acesso-baseado-em-papeis.md) |
| Impedir por construção que um cliente acesse dados de outro | [garantia de isolamento e prevenção de vazamento](../multi-tenancy/04-garantia-de-isolamento-e-prevencao-de-vazamento.md) |

## Regras

1. **DEVE** modelar por escrito as ameaças do fluxo central com as quatro perguntas (o que estamos construindo, o que pode dar errado, o que faremos, fizemos um bom trabalho) e dar a cada ameaça tratamento, dono e item rastreável. Porque: risco sem dono não é tratado. Ver [modelagem de ameaças](../seguranca-por-design/02-modelagem-de-ameacas.md).
2. **DEVE** limitar a sessão de ameaças por tempo e por escopo e repeti-la a cada mudança, em vez de buscar um modelo completo de uma vez. Porque: exercício grande e único não vira hábito e envelhece na primeira fatia.
3. **DEVE** autorizar no servidor, por objeto e por ação, com negação por padrão, em um ponto único pelo qual toda operação passa. Porque: acessar o objeto de outro usuário é a falha mais comum de API. Ver [fundamentos de autorização](../identidade-e-acesso/16-fundamentos-de-autorizacao.md).
4. **DEVE** escolher o modelo de autorização mais simples que expresse as regras conhecidas e registrá-lo como decisão. Porque: modelo improvisado por operação vira inconsistência difícil de auditar. Ver [controle de acesso baseado em papéis](../identidade-e-acesso/17-controle-de-acesso-baseado-em-papeis.md).
5. **DEVE** provar o isolamento entre clientes com teste automatizado que tenta acesso cruzado em toda operação, e fazer o pipeline falhar quando uma operação nova não tiver esse teste. Porque: um filtro esquecido expõe todos os clientes. Ver [garantia de isolamento](../multi-tenancy/04-garantia-de-isolamento-e-prevencao-de-vazamento.md).
6. **DEVE** inventariar os segredos, tirá-los de arquivos e variáveis fixas para cofre ou identidade de carga, e ensaiar uma rotação. Porque: rotação nunca ensaiada falha no dia do vazamento. Ver [gestão de segredos](../seguranca-por-design/10-gestao-de-segredos.md).
7. **DEVE** dar a cada componente e a cada pessoa só a permissão necessária, com acesso humano a produção sob demanda. Porque: privilégio permanente amplia o dano de um comprometimento. Ver [menor privilégio e isolamento](../seguranca-por-design/11-menor-privilegio-e-isolamento.md).
8. **DEVE** colocar no pipeline varredura de segredos, verificação de dependências vulneráveis e versão fixada de toda dependência. Porque: a cadeia de entrega é superfície de ataque e a verificação custa pouco agora. Ver [segurança da cadeia de suprimentos](../seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos.md).
9. **DEVE** registrar em trilha de auditoria separada do log operacional as ações que criam, alteram ou concedem algo, sem gravar segredo nem dado sensível desnecessário. Porque: sem trilha não há como responder "quem fez isto" depois de um incidente. Ver [trilha de auditoria e detecção](../seguranca-por-design/16-trilha-de-auditoria-e-deteccao.md).
10. **DEVE** conferir o inventário de dados da fase 05 contra o que o sistema realmente grava, inclusive em logs e telemetria. Porque: dado pessoal vaza primeiro pelos sinais de diagnóstico. Ver [privacidade por design](../seguranca-por-design/19-privacidade-por-design.md).
11. **DEVE** escrever os requisitos de segurança das próximas fatias como critérios de aceite verificáveis. Porque: segurança que não entra no critério de pronto sai na primeira pressão de prazo. Ver [ciclo de desenvolvimento seguro](../seguranca-por-design/14-ciclo-de-desenvolvimento-seguro.md).
12. **DEVERIA** usar um catálogo de riscos reconhecido como lista de conferência do modelo de ameaças, não como substituto dele. Porque: lista de risco sozinha não é programa de segurança. Ver [OWASP Top 10 e catálogos de riscos](../seguranca-por-design/03-owasp-top-ten-e-catalogos-de-riscos.md).
13. **EVITAR** construir armazenamento de senha, recuperação de conta e segundo fator quando a fase 04 decidiu adotar um provedor. Porque: reabre por dentro a decisão mais arriscada de construir.
14. **EVITAR** autorização feita só na interface ou só pela posse do identificador. Porque: cliente não é fronteira de confiança e identificador não é credencial.
15. **EVITAR** adiar esta fase para depois das funcionalidades. Porque: retrofit de autorização e de isolamento em código e dados existentes custa mais e deixa janela de exposição.

## Decisões

**O que fazer agora e o que adiar**

| Se | Faça | Senão |
|---|---|---|
| as regras de acesso se expressam por função do usuário dentro do cliente | Papéis com escopo por cliente | Atributos ou relações, só quando papéis não expressarem a regra |
| a ameaça afeta dinheiro, dado pessoal ou isolamento | Tratar antes do lançamento | Aceitar com dono, prazo e registro, se impacto e probabilidade forem baixos |
| o controle pode ser verificado por máquina | Teste ou verificação no pipeline | Item de revisão manual com dono |
| o segredo pode ser substituído por identidade de carga | Eliminar o segredo | Cofre com rotação |
| o dado sensível não tem uso no fluxo central | Não coletar | Coletar com finalidade, proteção e prazo |
| há exigência formal de conformidade (fase 02) | Mapear cada exigência a controle, dono e evidência | Seguir a linha de base |

**Adiado nesta fase, com o gatilho que tira do adiamento**

| Adiado | Gatilho |
|---|---|
| Teste de intrusão por terceiro | Antes de abrir o produto além do piloto controlado, ou exigência de cliente |
| Logon único e federação com o provedor do cliente | Primeiro cliente corporativo que exigir |
| Papéis personalizados e administração delegada | Pedido que os papéis fixos não atendam |
| Cifragem em nível de aplicação por campo | Classe de dado que exija proteção contra o operador do banco |
| Detecção de abuso e fraude | Primeiro abuso medido ou abertura de cadastro público |
| Certificação formal | Exigência comercial ou regulatória concreta |
| Segundo fator obrigatório para todos os usuários | Ativar já para papéis privilegiados; para os demais, na abertura além do piloto |

**Rigor conforme o porte**

| Contexto | Rigor |
|---|---|
| Protótipo descartável | Nenhum dado real, nenhum segredo real, acesso restrito a quem testa; nada mais |
| Produto pequeno (1 a 3 pessoas) | Uma sessão de ameaças de até 90 minutos, papéis simples, teste de isolamento por operação, três verificações no pipeline; cerca de 3 dias |
| Sistema crítico ou regulado | Modelo de ameaças revisado por especialista, requisitos mapeados a padrão de verificação, segregação de funções, trilha com integridade verificável, teste de intrusão antes do lançamento, avaliação de impacto de privacidade |

## Checklist

**Ao planejar**

- [ ] O esqueleto está no ar com autenticação real, para modelar a superfície de verdade?
- [ ] As ameaças anotadas na fase 03 e o inventário da fase 05 foram trazidos?
- [ ] A sessão de ameaças tem escopo (fluxo central) e tempo definidos?

**Ao revisar (critério para avançar)**

- [ ] Toda ameaça listada tem tratamento, dono e item rastreável, e as que tocam dinheiro, dado pessoal ou isolamento estão tratadas ou com data antes do lançamento?
- [ ] Existe um ponto único de autorização, com negação por padrão, e o modelo está registrado como decisão?
- [ ] O teste de acesso cruzado cobre todas as operações implementadas e o pipeline exige o mesmo das novas?
- [ ] Nenhum segredo está em repositório, imagem ou arquivo de configuração, e uma rotação foi ensaiada?
- [ ] O pipeline falha com segredo exposto ou dependência com vulnerabilidade conhecida acima do limite definido?
- [ ] Ações de criação, alteração e concessão geram registro de auditoria?
- [ ] Logs e telemetria foram inspecionados e não contêm dado sensível fora do inventário?
- [ ] Os critérios de aceite de segurança das fatias estão escritos?
- [ ] O acesso humano a produção está limitado e registrado?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Segurança a gente vê antes de lançar" | Fazer a linha de base agora; no lançamento só se reavalia |
| Modelo de ameaças de 40 páginas que ninguém releu | Sessão curta por mudança; ameaças viram itens do backlog |
| Autorização espalhada em cada operação, cada uma de um jeito | Ponto único com negação por padrão |
| Teste verifica que o usuário certo acessa, nunca que o errado é barrado | Acrescentar o caso negativo em toda operação |
| Isolamento confiado só ao filtro escrito em cada consulta | Política no armazenamento mais escopo obrigatório, com teste |
| Chave de terceiro em arquivo de configuração versionado | Revogar, mover para cofre, varrer o histórico |
| Todos do time com acesso administrativo permanente a produção | Acesso sob demanda, com prazo e registro |
| Documento do cliente aparecendo no log de requisição | Redigir na origem por lista de permissão |
| Tela de login e recuperação de senha escritas em casa "para ganhar tempo" | Usar o provedor adotado na fase 04 |
| Ameaça aceita sem dono nem prazo | Registrar quem aceitou, por quê e até quando |

## Exemplo agnóstico

Continuação do sistema de locação de equipamentos (ficha no [índice](./INDICE.md)).

```
fase: 08 (dias 15 a 17 de 30)
sessao_de_ameacas: 90 minutos, 3 pessoas, sobre o fluxo central e o diagrama da fase 04
ameacas (7): 6 tratadas antes do lançamento (1 delas por procedimento manual), 1 aceita com dono e prazo
  A1 atendente da locadora A age sobre equipamento ou reserva da B trocando o identificador
                                                                        -> tratada: política por linha + teste por operação (Q2)
  A2 atendente altera o valor da diária no corpo da requisição          -> tratada: valor calculado no servidor a partir do catálogo
  A3 repetição da requisição duplica a pré-autorização da caução        -> tratada: chave de idempotência (ADR-007)
  A4 token vazado continua válido por muito tempo                       -> tratada: sessão curta e revogação no provedor
  A5 chave do provedor de pagamento exposta                             -> tratada: cofre, rotação ensaiada, varredura no pipeline
  A6 pessoa desligada da locadora mantém acesso                         -> tratada por procedimento: desativação manual no provedor em até 1 dia útil,
                                                                           com runbook; automação adiada; dono: produto; conferir no lançamento
  A7 enumeração de equipamentos por força bruta                         -> aceita no piloto fechado; rever na abertura; dono: engenharia

ADR-008  Autorização por papéis com escopo de locadora
  papéis (2): dono (as 6 operações e a concessão de papéis na própria locadora)
              atendente (as 6 operações; não concede papéis)
  regra: toda operação passa por um ponto único: (usuário, papel, locadora, ação, objeto) -> permite ou nega; padrão: nega
  alternativas: permissão por usuário; atributos e políticas
  gatilho de revisão: pedido de papel que os dois não expressem

verificacoes_no_pipeline (3 novas):
  varredura de segredos; dependências com vulnerabilidade conhecida; toda operação do contrato tem teste de acesso cruzado
trilha_de_auditoria: reserva criada/cancelada, contrato aberto/encerrado, cobrança registrada, papel concedido
privacidade: log do esqueleto inspecionado; documento do locatário removido do log de requisição
criterios_de_aceite_herdados_pelas_fatias:
  operação nova nega por padrão; tem teste de acesso cruzado; não registra dado pessoal em log; gera evento de auditoria se altera estado
```

Conta: 6 tratadas + 1 aceita = 7 ameaças. Depois desta fase o projeto tem 8 registros de decisão (ADR-001 a ADR-008).

## Referências

**Livros**

- Heather Adkins e outros, *Building Secure and Reliable Systems* (texto online) — https://google.github.io/building-secure-and-reliable-systems/raw/toc.html — embasa: segurança e confiabilidade tratadas desde o projeto, com capítulos de trade-offs de design, menor privilégio, design para recuperação e implantação de código (aberto só o sumário, que lista os capítulos; texto dos capítulos não aberto; os nomes dos autores não constam da página aberta e são citados por conhecimento consolidado).

**Artigos/papers**

- Gayathri Mohan e Jim Gumbley, "Threat Modeling Guide for Software Teams" (martinfowler.com, 2025) — https://martinfowler.com/articles/agile-threat-modelling.html — embasa: modelagem de ameaças em sessões curtas e frequentes ligadas ao trabalho corrente, em três passos, com resultado entrando no backlog como critérios de aceite, histórias e definição de pronto.

**Sites/guias de referência**

- Threat Modeling Manifesto — https://www.threatmodelingmanifesto.org/ — embasa: as quatro perguntas; análise cedo e frequente; refinamento contínuo em vez de entrega única.
- OWASP, Application Security Verification Standard (ASVS) 5.0.0 — https://asvs.owasp.org/ — embasa: lista de requisitos verificáveis de segurança para projetar, desenvolver e testar aplicações, utilizável como métrica e como orientação (aberta a página do projeto; os níveis de verificação não aparecem nela).
- NIST, SP 800-218, *Secure Software Development Framework (SSDF)* versão 1.1 (2022) — https://csrc.nist.gov/pubs/sp/800/218/final — embasa: práticas de desenvolvimento seguro integráveis a qualquer ciclo de desenvolvimento, para reduzir vulnerabilidades, limitar impacto e tratar causas raiz (aberto o resumo da publicação).
