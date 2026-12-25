---
assunto: seguranca-por-design
topico: frameworks-de-conformidade
resumo: "Panorama dos regimes de conformidade (ISMS, relatório de controles, cartões, saúde, catálogos governamentais, leis de dados) e das decisões de design que reduzem escopo, automatizam evidências e barateiam auditorias."
quando_ler: "ao desenhar um sistema que precisará de certificação ou atestação (cliente corporativo, cartões, saúde, setor financeiro), ao responder questionário de segurança de cliente, ou ao escolher fornecedores e fronteiras de escopo"
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/10-gestao-de-segredos, seguranca-por-design/11-menor-privilegio-e-isolamento, seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos, seguranca-por-design/14-ciclo-de-desenvolvimento-seguro, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, seguranca-por-design/17-gestao-de-vulnerabilidades-e-resposta-a-incidentes, seguranca-por-design/19-privacidade-por-design, dominios-especializados, identidade-e-acesso]
---
# Frameworks de conformidade

## Conceitos

**Conformidade** é a demonstração, a um terceiro (auditor, cliente, regulador), de que controles definidos por um padrão existem e operam. **Segurança** é a redução real do risco contra adversários. As duas se sobrepõem, mas não coincidem: o padrão mede o que é verificável por amostragem de documentos e configurações, não a resistência a um atacante. Conformidade é subproduto de boa engenharia de segurança; o inverso (engenharia guiada só por checklist) produz papel, não proteção.

**Famílias de regime** (o que cada um é, em essência):

| Família | Natureza | Quem exige | Essência |
|---|---|---|---|
| Sistema de gestão de segurança da informação (ISMS) certificável | Certificação por organismo independente | Mercado, contratos, às vezes regulador | Processo de gestão: contexto, liderança, avaliação de risco, declaração de aplicabilidade dos controles, auditoria interna, melhoria contínua. Controles vêm de um anexo-catálogo usado como lista de verificação de omissões, não como lista obrigatória. Certificado vale só para o escopo declarado; ciclo típico de três anos com auditorias anuais de vigilância |
| Relatório de auditoria de controles de organização de serviço | Atestação emitida por contador público | Clientes corporativos (B2B) | Auditor opina se os controles descritos pela empresa atendem critérios de confiança (segurança obrigatória; disponibilidade, integridade de processamento, confidencialidade e privacidade opcionais). Tipo 1: desenho em um instante. Tipo 2: operação ao longo de um período |
| Padrão do setor de cartões | Obrigação contratual com bandeiras e adquirentes | Quem armazena, processa ou transmite dados de cartão | Requisitos prescritivos e testáveis sobre rede, criptografia, acesso, desenvolvimento, monitoramento, testes e política; o escopo é definido pelo ambiente que toca dados de portador de cartão |
| Regras de dados de saúde | Lei | Entidades cobertas e seus associados | Análise de risco obrigatória; salvaguardas administrativas, físicas e técnicas; especificações "exigidas" e "endereçáveis" (implementar, ou documentar alternativa equivalente) |
| Catálogos governamentais de controles | Referência, vira obrigação em contratos públicos | Governo, fornecedores do governo, usado como referência por todos | Catálogos extensos organizados em famílias, com linhas de base por nível de impacto e personalização por sobreposição; publicados também em formato legível por máquina |
| Frameworks de gestão de risco/postura | Voluntário | Qualquer organização | Funções (governar, identificar, proteger, detectar, responder, recuperar) e perfis alvo; vocabulário comum para conversar com diretoria e reguladores |
| Controles priorizados de higiene | Voluntário | Qualquer organização | Lista curta, priorizada, com grupos de implementação por maturidade; bom ponto de partida e mapeável aos demais |
| Matriz de controles para nuvem | Voluntário, usada em avaliação de provedores | Provedores e clientes de nuvem | Domínios de controle com mapeamento para outros padrões e questionário de avaliação padronizado; indica quem (provedor ou cliente) implementa cada controle |
| Leis de proteção de dados e normas setoriais (ex.: política de segurança cibernética de instituições financeiras) | Lei ou norma | Quem trata dados no território/setor | Obrigações de governança, aprovação da política pela alta administração, plano e comunicação de incidentes, regras para contratar nuvem e prestadores. Detalhes em [privacidade por design](./19-privacidade-por-design.md) e [domínios especializados](../dominios-especializados/) |

**Anatomia de um controle.** Todo controle utilizável tem: (1) identificador e objetivo (o risco tratado); (2) declaração do requisito; (3) responsável (papel, não pessoa); (4) frequência ou gatilho de execução; (5) implementação (técnica, processual ou ambas); (6) evidência que prova a operação, com fonte, formato e retenção; (7) critério de falha e tratamento de exceção. Controle sem evidência não existe para o auditor; controle sem responsável degrada em silêncio.

**Controle técnico, processual e administrativo.** Técnico (aplicado por máquina, evidência gerada por sistema) escala e não depende de memória humana. Processual (revisão trimestral de acessos, treinamento) exige calendário e registro. Administrativo (política, papéis) define intenção. Prefira converter processual em técnico sempre que o custo permitir.

**Controles comuns e mapeamento.** Os frameworks pedem, com palavras diferentes, as mesmas 30 a 60 coisas (gestão de acesso, mudança, registro, criptografia, resposta a incidentes, fornecedores, continuidade, treinamento). Mantém-se um único conjunto interno de controles, cada um mapeado para cláusulas de vários frameworks; uma evidência atende vários requisitos. Mapeamento é aproximação: cobertura "parcial" deve ser registrada como parcial.

**Escopo.** Escopo é o conjunto de sistemas, pessoas, locais e processos sujeitos ao padrão. Tudo que está dentro herda todos os controles e toda a coleta de evidência; tudo que está fora precisa de prova de que não pode afetar o que está dentro. O custo de conformidade cresce com o tamanho do escopo, não com a riqueza do padrão. Por isso escopo é decisão de arquitetura.

**Responsabilidade compartilhada.** Ao usar provedor de nuvem ou SaaS, parte dos controles é do provedor (física, hipervisor, plataforma), parte é sua (identidade, configuração, dados, código). O relatório do provedor cobre apenas a parte dele; a sua permanece inteira e deve estar no seu escopo. Controles que o provedor espera que o cliente implemente (complementary user entity controls) são requisito seu, mesmo ausentes do seu catálogo.

**Gestão de risco de terceiros.** Cada fornecedor com acesso a dados ou capacidade crítica é extensão do seu escopo de risco: inventário, classificação por criticidade, due diligence na entrada, revisão periódica, cláusulas contratuais, plano de saída. Veja [cadeia de suprimentos](./13-seguranca-da-cadeia-de-suprimentos.md) para o lado técnico.

## Regras

1. **DEVE** tratar conformidade como requisito derivado de contrato, lei ou mercado, registrado cedo (qual cliente, qual regime, qual prazo), antes de definir arquitetura. Porque: o regime determina escopo, retenção de logs, localização de dados e fornecedores permitidos; mudar depois custa reescrita.
2. **DEVE** construir os controles pela engenharia (acesso centralizado, mudança via revisão, infraestrutura declarativa, logs imutáveis) e deixar a evidência sair como efeito colateral. Porque: controles técnicos geram evidência contínua sem esforço humano e valem por si mesmos.
3. **DEVE** definir o escopo explicitamente, por escrito, com diagrama de fluxo de dados e inventário de ativos, e revisá-lo ao menos uma vez por ano e a cada mudança relevante. Porque: escopo implícito cresce sozinho e o auditor assume o maior.
4. **DEVE** minimizar o escopo por arquitetura: manter dados regulados em poucos componentes, isolar esses componentes, e fazer o restante do sistema operar sobre substitutos (tokens, identificadores opacos, dados agregados). Porque: cada componente fora do escopo é um conjunto inteiro de controles e evidências a menos.
5. **DEVE** tratar como dentro do escopo tudo que se conecta ao ambiente regulado e tudo que presta serviço de segurança a ele (identidade, gestão de configuração, registro, segmentação, administração). Porque: comprometer esses componentes compromete o ambiente regulado.
6. **DEVE** manter um catálogo único de controles internos mapeado para os frameworks exigidos, com responsável, frequência e fonte de evidência por controle. Porque: evita auditorias paralelas que pedem a mesma prova de formas diferentes.
7. **DEVE** automatizar a coleta de evidência que seja gerada por sistema (configuração, histórico de mudanças, listas de acesso, resultados de varredura) e guardá-la com carimbo de tempo, fonte e integridade verificável. Porque: auditorias do tipo "operação ao longo do tempo" amostram o período inteiro; captura manual tardia falha.
8. **DEVE** definir, para controles manuais, calendário, responsável e registro (ticket, planilha versionada, assinatura). Porque: revisão feita e não registrada vale zero.
9. **DEVE** manter política e procedimento fiéis à prática real: escrever o que se faz e fazer o que se escreveu. Porque: divergência entre documento e realidade é a principal causa de achado de auditoria, e documento aspiracional vira passivo.
10. **DEVE** tratar exceções como evento formal: justificativa, aprovação, prazo, controle compensatório e revisão. Porque: auditor aceita exceção controlada, não exceção invisível.
11. **DEVE** manter inventário de fornecedores com criticidade, tipo de dado acessado, relatórios de garantia obtidos (atestação, certificação, teste de intrusão), data da última revisão e responsável. Porque: é o artefato que o auditor pede primeiro e a base da avaliação de risco.
12. **DEVE** mapear, para cada provedor crítico, a divisão de responsabilidades por controle e implementar do seu lado o que o provedor atribui ao cliente. Porque: o relatório do provedor não protege a parte que é sua.
13. **DEVE** garantir que dados regulados não vazem para fora do escopo (logs, métricas, rastreamentos, analítica, cópias de teste), com detecção automática. Porque: um único vazamento "traz de volta" sistemas ao escopo.
14. **DEVERIA** codificar políticas como regras executáveis (política como código) aplicadas no pipeline de entrega e na verificação contínua do ambiente, com resultado arquivado como evidência. Porque: bloqueia desvio antes de acontecer e produz prova sem coleta adicional.
15. **DEVERIA** monitorar continuamente o estado dos controles (acesso desatualizado, criptografia desligada, registro parado, correção vencida) e abrir tarefa automaticamente ao detectar desvio. Porque: descobrir a falha no dia da auditoria é tarde; descobrir em horas é rotina.
16. **DEVERIA** começar pelo conjunto mínimo de controles com valor próprio, sustentáveis indefinidamente e ricos em evidência (identidade única com segundo fator, mudança por revisão, registro central, infraestrutura como código, trilha de auditoria da nuvem, gestão de dispositivos, inventário de fornecedores) e só depois ampliar. Porque: o primeiro relatório vincula os seguintes; remover controle depois exige explicação.
17. **DEVERIA** declarar no primeiro relatório apenas o que a organização consegue manter por anos; escolher categorias opcionais só quando o cliente exigir. Porque: cada afirmação vira linha de teste permanente.
18. **DEVERIA** realizar avaliação de prontidão (auditoria interna ou simulada) antes da auditoria externa, com a mesma lista de pedidos de evidência. Porque: os achados saem barato e sem consequência formal.
19. **DEVERIA** nomear dono de conformidade (função, não necessariamente cargo dedicado) com autoridade para exigir evidência das equipes. Porque: sem dono, o calendário de controles manuais morre.
20. **EVITAR** medir segurança por número de certificados ou controles "verdes". Porque: conformidade é indicador fraco de segurança; mede aderência ao padrão, não resistência a ataque.
21. **EVITAR** controle adicionado só para agradar o auditor sem benefício técnico e sem dono. Porque: vira dívida permanente de evidência e de falhas reportáveis.
22. **EVITAR** captura manual de evidência em massa (capturas de tela, planilhas montadas na véspera). Porque: não escala, não é reproduzível e é fácil de falhar por esquecimento.
23. **EVITAR** declarar escopo estreito sem prova técnica de isolamento (testes de segmentação, revisão de fluxos). Porque: "fora do escopo" é uma alegação que o avaliador verifica, e um erro amplia o escopo retroativamente.
24. **EVITAR** copiar políticas-modelo sem adaptação. Porque: o auditor testa se a prática segue o texto; texto que descreve processo inexistente gera achado.
25. **EVITAR** aconselhamento jurídico implícito: este tópico descreve engenharia. Interpretação de lei e de obrigação contratual é decisão de jurídico e de conformidade.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Cliente corporativo B2B exige prova de segurança, sem regime legal | Relatório de controles de organização de serviço (Tipo 1 depois Tipo 2) ou certificação de ISMS, conforme o que o mercado-alvo pede | Questionário de segurança padronizado e documentação própria de práticas |
| Mercado exige certificação formal reconhecida internacionalmente ou contrato público o pede | Certificação de ISMS com escopo bem recortado | Atestação de controles, se o cliente aceitar |
| Sistema armazena, processa ou transmite dados de cartão | Descartar o escopo: delegar captura e custódia a provedor certificado e operar com tokens | Se for inevitável tocar dados de cartão, isolar em ambiente mínimo segmentado e certificar só ele |
| Sistema trata dados de saúde de entidade regulada | Análise de risco formal, contrato com cada fornecedor que acessa os dados, controles técnicos com registro | Desidentificar na entrada e manter dados identificáveis em um único componente |
| Cliente governamental ou setor altamente regulado | Adotar catálogo governamental como base e personalizar por linha de base | Mapear o catálogo interno ao exigido e apontar lacunas |
| Vários frameworks ao mesmo tempo | Catálogo único de controles comuns, evidências compartilhadas | Auditoria por framework, apenas se for um só e de curto prazo |
| Organização sem programa de segurança | Começar por controles priorizados de higiene e depois mapear ao framework alvo | Se já houver programa maduro, mapear diretamente |
| Controle depende de ação humana recorrente | Converter em verificação automática e alerta | Calendário, responsável e registro obrigatórios |
| Dado regulado é necessário só para uma função | Isolar função em componente próprio; resto opera com substituto | Reduzir via agregação ou criptografia com chaves fora do componente |
| Fornecedor crítico sem atestação independente | Exigir teste de intrusão e questionário, cláusulas de auditoria e plano de saída | Substituir por fornecedor com garantia, ou aceitar risco formalmente |
| Auditoria Tipo 2 (período) em preparação | Começar a coletar evidência de 6 a 12 meses antes; congelar escopo no início do período | Tipo 1 primeiro para validar desenho |
| Mudança grande de arquitetura durante período auditado | Avaliar impacto no escopo antes; manter controles equivalentes durante a transição | Adiar mudança para após o período |
| Regulador setorial exige comunicação de incidentes, aprovação de política pela diretoria, regras para contratar nuvem | Incorporar ao plano de incidentes e ao processo de compras, com prazo legal explícito | Consultar jurídico; ver [resposta a incidentes](./17-gestao-de-vulnerabilidades-e-resposta-a-incidentes.md) |

> Nota (posição minoritária): parte dos profissionais defende começar pelo framework de certificação mais abrangente e usá-lo como estrutura de todo o programa. A posição dominante em empresas em crescimento é construir primeiro os controles de engenharia de maior retorno e só depois escolher o rótulo (atestação ou certificação) que o mercado exigir.

> Nota (posição minoritária): alguns autores defendem não buscar relatórios formais e publicar, no lugar, um documento próprio e verificável sobre práticas de segurança. Funciona onde os clientes aceitam o argumento; na prática B2B corporativo, a atestação costuma ser exigida de qualquer forma.

> Nota (divergência de método): padrões de ISMS dizem que o Anexo de controles não é obrigatório e que a organização escolhe controles por risco; padrões prescritivos (cartões) exigem os requisitos tal como escritos, com "abordagem personalizada" limitada. Siga o método do framework, não o do vizinho.

## Checklist

**Ao planejar**

- [ ] Listei quais regimes se aplicam (contrato, lei, mercado) e quem exige cada um.
- [ ] Defini escopo por escrito com diagrama de fluxo de dados e inventário de ativos.
- [ ] Identifiquei onde dados regulados entram, ficam e saem; reduzi esses pontos ao mínimo.
- [ ] Previ substitutos (tokens, identificadores opacos) para que o restante opere sem dado regulado.
- [ ] Projetei isolamento (rede, identidade, contas de nuvem, dados) do ambiente regulado, com conexões de entrada e saída explícitas e unidirecionais quando possível.
- [ ] Escolhi fornecedores com garantia independente quando tocam dados ou capacidade crítica; mapeei a divisão de responsabilidades.
- [ ] Defini catálogo único de controles com responsável, frequência e evidência por controle.
- [ ] Previ registro de auditoria imutável, retenção compatível com o regime e acesso restrito.
- [ ] Previ identidade única, segundo fator obrigatório e revisão periódica de acesso.
- [ ] Previ mudança por revisão obrigatória, pipeline automatizado e infraestrutura declarativa.
- [ ] Previ política como código no pipeline e verificação contínua do ambiente.
- [ ] Defini dono de conformidade e calendário de controles manuais.
- [ ] Decidi tipo de relatório (desenho vs operação) e período de observação.

**Ao revisar**

- [ ] Todo controle tem responsável, frequência, evidência e critério de falha.
- [ ] Toda evidência tem fonte, carimbo de tempo, retenção e é reproduzível.
- [ ] Política e prática coincidem (amostrei 3 controles e comparei).
- [ ] Nenhum dado regulado em logs, métricas, traces, ambientes de teste ou analítica fora do escopo.
- [ ] Teste de segmentação e revisão de fluxos comprovam o isolamento declarado.
- [ ] Inventário de fornecedores está atual, com criticidade e relatórios obtidos.
- [ ] Exceções têm justificativa, aprovação, prazo e controle compensatório.
- [ ] Mapeamento entre frameworks marca cobertura parcial como parcial.
- [ ] Desvios detectados automaticamente geram tarefa com dono e prazo.
- [ ] Escopo foi revisado após mudanças de arquitetura no último ciclo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Passamos na auditoria, então estamos seguros" | Complementar com modelagem de ameaças, testes de segurança e detecção; tratar conformidade como piso |
| Escopo igual a "toda a empresa" por falta de fronteira | Isolar o componente regulado; documentar fluxos; reduzir para o mínimo |
| Dado de cartão ou de saúde presente em logs, filas, caches ou ambientes de teste | Detecção automática, mascaramento na origem, política de retenção, dados sintéticos |
| Rede única, plana, com o ambiente regulado "no meio" | Segmentar, definir rotas mínimas, testar a segmentação |
| Sistema de identidade, configuração ou registro fora do escopo sem prova de que não afeta o regulado | Incluí-lo no escopo ou desacoplar |
| Evidência montada na véspera da auditoria | Coleta contínua automatizada; calendário de manuais |
| Política copiada que descreve processos inexistentes | Reescrever com o que a equipe faz de fato; corrigir prática onde o texto era melhor |
| Um catálogo de controles por framework, evidências duplicadas | Catálogo comum mapeado; evidência única reutilizada |
| Controle novo a cada pedido de cliente sem dono | Avaliar benefício técnico; adotar com dono ou recusar com justificativa |
| Relatório do provedor tratado como cobertura total | Mapear responsabilidades e implementar a parte do cliente |
| Revisão de acesso "feita" sem registro | Registrar em ticket ou ferramenta com data, revisor e decisão |
| Achados repetidos entre ciclos de auditoria | Tratar a causa-raiz e automatizar o controle |
| Fornecedor crítico adotado sem avaliação, sem contrato adequado | Inventário, avaliação por criticidade, cláusulas, plano de saída |
| Primeiro relatório declara controles que a organização não consegue manter | Revisar o desenho, reduzir afirmações ao sustentável antes do período de observação |
| Pessoas tratam auditoria como evento anual de uma equipe | Dono de conformidade, controles integrados ao fluxo normal, auditoria interna periódica |
| Interpretação de lei feita por engenharia | Consultar jurídico; engenharia implementa requisitos já interpretados |

## Exemplo agnóstico

Catálogo único de controles com mapeamento e evidência automatizável (esquema neutro):

```
control {
  id: "ACC-02"
  objetivo: "Contas de pessoas são individuais, com segundo fator, e removidas ao desligamento"
  responsavel: papel("lider-de-plataforma")
  frequencia: continuo + revisao_trimestral
  implementacao: [ "provedor_de_identidade_central", "login_local_desabilitado" ]
  evidencia: [
    { fonte: "provedor_de_identidade.configuracao", formato: "json", coleta: "diaria",     retencao: "13m" },
    { fonte: "rh.desligamentos x provedor.contas",  formato: "csv",  coleta: "diaria",     retencao: "13m" },
    { fonte: "ticket.revisao_de_acesso",            formato: "link", coleta: "trimestral", retencao: "36m" }
  ]
  falha_se: [ "conta ativa sem segundo fator", "conta ativa de desligado ha > 1 dia" ]
  mapeamento: {
    isms:            ["controle-de-acesso", "gestao-de-identidade"],
    atestacao:       ["acesso-logico"],
    cartoes:         ["identificacao-individual", "autenticacao-multifator"],
    catalogo_gov:    ["controle-de-acesso", "identificacao-e-autenticacao"],
    cobertura:       "total"
  }
}

// política como código no pipeline de entrega
regra bloquear_deploy_se:                       // erro ao avaliar também bloqueia
  (recurso.tipo == "armazenamento" AND recurso.classificacao NOT IN CLASSES_CONHECIDAS)   // ausente ou digitada errada
  OR (recurso.tipo == "armazenamento" AND recurso.classificacao == "regulado" AND NOT recurso.criptografado)
  OR (recurso.tipo == "regra_de_rede" AND destino == "ambiente_regulado" AND origem NOT IN lista_aprovada)
  OR mudanca.sem_revisao_aprovada

// coleta contínua: cada evidência na frequência que declara
a cada hora, para cada controle, para cada e em controle.evidencia:
  se agora < ultima_coleta_concluida(controle.id, e.fonte) + periodo(e.coleta): continuar
  tentar:
    dado = coletar(e)
    armazenar(dado, hash=sha256, carimbo=agora, controle=controle.id, retencao=e.retencao)
    para cada condicao de controle.falha_se que dependa de e.fonte:
      se violou(condicao, dado): abrir_ou_atualizar_tarefa(controle.id, condicao, controle.responsavel, prazo)
    marcar_coleta_concluida(controle.id, e.fonte)    // por último: queda no meio repete a coleta
  em erro:
    abrir_ou_atualizar_tarefa(controle.id, "evidência não coletada: " + e.fonte, controle.responsavel, prazo)

// redução de escopo por substituição
borda_de_captura (ambiente regulado, mínimo):
  recebe dado_regulado -> chama cofre_de_substitutos.tokenizar -> devolve token_opaco
restante_do_sistema (fora do escopo):
  opera apenas com token_opaco
  nunca recebe dado_regulado; detector_de_dados_regulados varre logs, filas, analítica e dispara alerta
fluxo permitido: restante -> borda (consulta de resultado); borda -> restante (escrita de resultado); nenhuma outra rota
```

Preparação de auditoria (sequência):

```
T-12m: congelar escopo; publicar diagrama de fluxo e inventário
T-9m : catálogo de controles aprovado; coleta automatizada ligada; calendário de controles manuais
T-6m : auditoria interna com a lista de pedidos do auditor; fechar achados
T-3m : teste de segmentação e de recuperação; revisão de fornecedores
T0   : período de observação (operação) ou data de desenho (instantâneo)
após : retrospectiva; remover controles sem valor; ajustar evidências frágeis
```

## Referências

**Livros**

- Ross Anderson, *Security Engineering* (3ª ed.), cap. 28 (Assurance and Sustainability) e cap. 29 (Beyond "Computer Says No") — https://www.cl.cam.ac.uk/~rja14/book.html (página de índice dos capítulos gratuitos aberta; texto dos capítulos não aberto: citado por conhecimento consolidado) — embasa: conformidade e certificação como incentivo e garantia parcial; avaliação não equivale a segurança (regras 20 e 21; confirmado por outras fontes abaixo)
- Adkins et al., *Building Secure and Reliable Systems*, cap. 5 (Design for Least Privilege, seção Auditing), cap. 1 (The Intersection of Security and Reliability, seção Investigating Systems and Logging) e cap. 15 (Investigating Systems, seção Collect Appropriate and Useful Logs) — https://google.github.io/building-secure-and-reliable-systems/raw/ch05.html e https://google.github.io/building-secure-and-reliable-systems/raw/ch01.html (sumário em https://google.github.io/building-secure-and-reliable-systems/raw/toc.html) — embasa: auditoria depende do desenho dos sistemas (APIs granulares, justificativa estruturada), auditoria sem cultura vira formalidade, exigências legais ou contratuais condicionam a política de autorização e a comunicação de incidentes

**Artigos/papers**

- NIST, *SP 800-53 Rev. 5: Security and Privacy Controls for Information Systems and Organizations* — https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final — embasa: catálogo de controles em 20 famílias, integração entre segurança e privacidade, uso em processo de gestão de risco, avaliação de funcionalidade e garantia
- NIST, *OSCAL (Open Security Controls Assessment Language)* — https://pages.nist.gov/OSCAL/ — embasa: formatos legíveis por máquina para catálogos, linhas de base e implementação de controles; automação de conformidade e política como código
- PCI Security Standards Council, *Information Supplement: Guidance for PCI DSS Scoping and Network Segmentation* (resumo do CTO do Council) — https://blog.pcisecuritystandards.org/Council-CTO-Discusses-Scoping-and-Segmentation-Guidance — embasa: responsabilidade pela definição de escopo, segmentação como estratégia (não requisito) para minimizar sistemas com acesso aos dados, teste de segmentação, riscos de segmentação inadequada
- Google Cloud, *Limiting scope of compliance for PCI environments* — https://docs.cloud.google.com/architecture/limiting-compliance-scope-pci-environments-google-cloud — embasa: categorias de sistemas (ambiente de dados, conectados, que impactam a segurança, fora do escopo), tokenização, conexões unidirecionais, isolamento de rede e controle de acesso para reduzir escopo

**Blogs**

- Latacora, *The SOC2 Starting Seven* — https://www.latacora.com/blog/2020/03/12/soc2-starting-seven/ — embasa: conformidade como subproduto de engenharia, auditoria avalia documentação, Tipo 1 vincula o Tipo 2, critério de seleção de controles (valor próprio, sustentável, rico em evidência), as sete práticas iniciais, política de modelo, planilha de fornecedores
- Fly.io, *SOC2: the screenshots will continue until security improves* — https://fly.io/blog/soc2-the-screenshots-will-continue-until-security-improves/ — embasa: evidência por captura de tela, auditoria não testa adversário, relatório como indicador fraco de maturidade, preparar cedo e modestamente no Tipo 1, certificar apenas quando clientes exigirem

**Sites/guias de referência**

- Wikipedia, *ISO/IEC 27001* — https://en.wikipedia.org/wiki/ISO/IEC_27001 — embasa: estrutura em cláusulas, anexo de controles como referência escolhida por risco, declaração de aplicabilidade, certificação por organismo independente, escopo declarado, ciclo de três anos, relação com o guia de implementação
- Cloud Security Alliance, *Cloud Controls Matrix* — https://cloudsecurityalliance.org/research/cloud-controls-matrix — embasa: domínios de controle para nuvem, mapeamento a outros padrões, papéis entre provedor e cliente, questionário padronizado de avaliação
- AICPA & CIMA, *System and Organization Controls (SOC) suite of services* — https://www.aicpa-cima.com/resources/landing/system-and-organization-controls-soc-suite-of-services — embasa: relatórios de atestação por contadores sobre organizações de serviço e as cinco áreas de critérios de confiança
- NIST, *Cybersecurity Framework* — https://www.nist.gov/cyberframework — embasa: framework voluntário de gestão de risco com perfis e referências informativas de mapeamento
- CIS, *CIS Critical Security Controls* — https://www.cisecurity.org/controls — embasa: controles priorizados de higiene como ponto de partida e alinhamento a outros regimes
- PCI Security Standards Council, *Document Library* — https://www.pcisecuritystandards.org/document_library/ — embasa: existência e versão atual (4.0.1) do padrão de segurança de dados de cartão e de seus documentos de apoio

Não abertos (citados apenas como contexto): regra de segurança de dados de saúde (HHS), requisitos de política de segurança cibernética do banco central brasileiro e o texto completo do padrão de cartões não foram acessíveis; as menções genéricas nas seções acima não dependem de detalhe desses textos e devem ser verificadas na fonte oficial antes de uso normativo.
