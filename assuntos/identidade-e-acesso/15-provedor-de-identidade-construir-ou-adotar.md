---
assunto: identidade-e-acesso
topico: provedor-de-identidade-construir-ou-adotar
resumo: "Onde a autenticação vive (própria aplicação, biblioteca, servidor de identidade operado em casa ou serviço gerenciado), como tratar o provedor como dependência crítica, separar clientes de força de trabalho e migrar usuários sem forçar redefinição de senha."
quando_ler: "ao decidir onde fica o login de um produto novo, ao trocar de provedor de identidade, ao revisar o impacto de uma queda do provedor ou ao separar contas de clientes e de funcionários"
relacionados: [identidade-e-acesso/01-fundamentos-de-identidade-e-acesso, identidade-e-acesso/02-modelagem-de-contas-e-identidades, identidade-e-acesso/03-autenticacao-por-senha, identidade-e-acesso/09-sessoes, identidade-e-acesso/10-tokens-de-acesso, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais, identidade-e-acesso/14-autenticacao-federada-e-logon-unico, identidade-e-acesso/25-ciclo-de-vida-de-contas, identidade-e-acesso/26-provisionamento-e-desprovisionamento, identidade-e-acesso/28-antipadroes-e-criterios-de-escolha-em-identidade-e-acesso]
---
# Provedor de identidade: construir, adotar e migrar

## Conceitos

**Provedor de identidade (IdP).** Componente que verifica credenciais, mantém o cadastro de contas e emite afirmações verificáveis (tokens de identidade, asserções) que os demais componentes aceitam como prova de que "esta pessoa se autenticou". O consumidor da afirmação é a parte confiante (RP). Quando há IdP separado, a parte confiante não participa do evento de autenticação: seu acesso passa a depender da disponibilidade e da integridade do IdP. Detalhes de protocolos em [Autenticação federada e logon único](./14-autenticacao-federada-e-logon-unico.md); modelo de contas em [Modelagem de contas, identidades e credenciais](./02-modelagem-de-contas-e-identidades.md).

**Quatro posições possíveis para a autenticação**, da mais acoplada à mais externa:

| Posição | O que é | Quem opera credenciais e fluxos |
|---|---|---|
| A. Embutida | Código de login escrito dentro da aplicação, com tabela de usuários própria | A equipe do produto, tudo |
| B. Biblioteca/framework | Aplicação usa módulo mantido pela comunidade para sessões, hash, fluxos; dados no banco da aplicação | A equipe opera o armazenamento e a implantação; a biblioteca fornece a lógica |
| C. Servidor de identidade próprio | Serviço dedicado (autoimplantado, de código aberto ou comercial) falando protocolos padrão; a aplicação vira parte confiante | A equipe opera o serviço, banco, chaves, atualizações, alta disponibilidade |
| D. Serviço gerenciado | Provedor terceiro hospeda e opera; a aplicação integra por protocolo padrão e API | O fornecedor opera a plataforma; a equipe configura, integra e responde pelo contrato |

**Por que a decisão existe.** Autenticação é a superfície mais atacada de um produto (preenchimento de credenciais, phishing, vazamento de hashes, abuso de recuperação de conta) e, ao mesmo tempo, não diferencia o produto para o cliente. Escrever é caro, manter é mais caro (algoritmos de hash envelhecem, novos autenticadores surgem, regulação muda) e errar é catastrófico. Por outro lado, delegar cria dependência de disponibilidade, de custo variável e de um modelo de dados que pode não caber no domínio.

**Componentes de uma "autenticação completa".** Não é só verificar senha: armazenamento de credenciais, cadastro, verificação de contato, recuperação de conta, segundo fator, passkeys, login social, federação corporativa, sessões, emissão e rotação de chaves de assinatura, limitação de tentativas, detecção de abuso, trilha de auditoria, consentimento. Cada parte pode ser construída, adotada ou terceirizada de forma independente; a decisão é por componente, não só pelo todo.

**Identidade de clientes (CIAM) versus força de trabalho (workforce).** São populações com requisitos opostos:

| Eixo | Clientes (externos) | Força de trabalho (internos) |
|---|---|---|
| Escala | Milhões a centenas de milhões de contas | Dezenas a centenas de milhares |
| Experiência | Fricção baixa; abandono custa receita | Segurança pode prevalecer sobre conveniência |
| Cadastro | Autosserviço, login social, perfil progressivo | Criado por RH/TI a partir de fonte de verdade |
| Dados | Consentimento e privacidade do titular | A organização é dona dos dados do vínculo |
| Ameaça dominante | Fraude, tomada de conta, bots | Credencial comprometida, acesso excessivo, ameaça interna |
| Ciclo de vida | Conta pode ficar dormente anos | Entra, muda de cargo, sai (ver [Provisionamento e desprovisionamento](./26-provisionamento-e-desprovisionamento.md)) |
| Governança | Marketing, produto, jurídico | TI, segurança, RH |

**Centralização.** Quando há vários serviços, concentrar a autenticação em um único serviço (ou na borda da arquitetura) tira de cada serviço a responsabilidade por credenciais e permite trocar mecanismo de autenticação sem tocar nos serviços internos: a borda valida a credencial externa e entrega aos serviços internos uma representação interna de identidade. Ver [Tokens de acesso e de identidade](./10-tokens-de-acesso.md).

## Regras

1. **DEVE** tratar como não negociável a decisão de nunca implementar do zero as primitivas criptográficas e protocolares: hash de senha, comparação em tempo constante, geração e validação de tokens assinados, fluxos de protocolo padrão (autorização delegada e federação), verificação de assinatura. Porque: erro sutil nessas peças é invisível em teste funcional e explorável em produção; bibliotecas revisadas e protocolos padrão existem exatamente para isso.
2. **DEVE** usar protocolos padrão de federação e autorização (não formatos proprietários) entre aplicação e provedor de identidade, mesmo quando o provedor é interno. Porque: o protocolo padrão é o que permite trocar o provedor sem reescrever as aplicações.
3. **DEVE** validar toda afirmação de identidade recebida: assinatura, emissor, público-alvo (audiência), validade e, quando aplicável, valor de correlação do fluxo. Porque: sem isso a confiança no provedor é nominal.
4. **DEVE** identificar a conta por um identificador interno estável, imutável e opaco, associado ao par (emissor, sujeito) do provedor, e nunca por e-mail ou nome de usuário. Porque: é o que torna a migração entre provedores uma operação de mapeamento e não de reescrita de chaves; e-mail muda e é reciclado.
5. **DEVE** definir, antes de escolher o provedor, a política de falha: o que o produto faz quando o provedor está indisponível para novos logins e para sessões existentes. Porque: sem decisão prévia, a política é a queda total, escolhida por acidente.
6. **DEVE** manter sessões já estabelecidas válidas independentemente de chamadas síncronas ao provedor a cada requisição. Porque: validar a sessão local (assinatura de token, tabela local) mantém usuários já autenticados funcionando durante a queda do provedor. Ver [Sessões](./09-sessoes.md) e [Renovação e revogação](./11-renovacao-e-revogacao-de-credenciais.md).
7. **DEVE** garantir que o provedor de identidade não dependa, direta ou indiretamente, de serviços que só funcionam com autenticação concluída por ele mesmo. Porque: dependência circular impede a recuperação justamente quando mais se precisa dela.
8. **DEVE** exigir, antes de contratar ou adotar, capacidade de exportar contas, incluindo hashes de senha com algoritmo e parâmetros, e documentação de saída do fornecedor. Porque: sem exportação a dependência vira cativeiro e a migração futura força redefinição em massa.
9. **DEVE** separar o armazenamento e o tenant de identidade de clientes do de funcionários (ou, no mínimo, modelar a separação de modo que possam ser divididos). Porque: requisitos de escala, política de segurança, fluxo de cadastro e governança divergem, e misturar impõe a pior política às duas populações.
10. **DEVE** autenticar a força de trabalho preferencialmente por federação com o provedor corporativo da organização (login único, segundo fator forte, desprovisionamento automático) em vez de criar senhas locais para funcionários no produto. Porque: o desligamento da pessoa na fonte de verdade passa a cortar o acesso automaticamente.
11. **DEVE** testar a migração em conta real do sistema de origem e comparar contagens antes e depois. Porque: incompatibilidade de formato de hash, posição de sal ou codificação falha em silêncio.
12. **DEVE** tratar hashes exportados como segredo de máxima sensibilidade: canal cifrado, acesso mínimo, janela curta, remoção após importação, nunca em ambiente de teste sem proteção equivalente. Porque: o arquivo de hashes é o alvo mais valioso do processo.
13. **DEVERIA** preferir importação em lote dos hashes existentes quando o destino aceita o formato, com recálculo pelo algoritmo preferido no primeiro login bem-sucedido. Porque: preserva a senha do usuário, tem um único ponto de virada e não exige operar dois sistemas.
14. **DEVERIA** usar migração gradual no login (verificar na origem na primeira vez e gravar o hash novo no destino) quando os hashes não podem ser exportados ou o destino não suporta o algoritmo. Porque: é o único caminho para preservar senhas sem o hash portátil.
15. **DEVERIA** combinar as estratégias: gradual por período definido e, ao fim, importação em lote ou política explícita para os dormentes. Porque: a migração gradual só move quem entra; sem prazo ela nunca termina.
16. **DEVERIA** colocar o roteamento entre caminho antigo e novo atrás de uma chave de configuração por coorte (de preferência por organização ou por percentual de usuários), de forma que o retorno não exija nova implantação. Porque: reverter é a operação de emergência mais provável e precisa ser instantânea.
17. **DEVERIA** isolar a integração com o provedor atrás de uma interface própria da aplicação (porta/adaptador) com vocabulário do domínio, não do fornecedor. Porque: reduz o custo de troca ao tamanho de um adaptador.
18. **DEVERIA** autenticar na borda (gateway) e propagar aos serviços internos uma representação interna de identidade, em vez de cada serviço falar com o provedor. Porque: centraliza validação, permite trocar o provedor e o formato de credencial externa sem alterar serviços internos.
19. **EVITAR** copiar dados de identidade para tabelas de todos os serviços como cópia autoritativa. Porque: cria várias fontes de verdade e inviabiliza desprovisionamento e correção. Cada serviço deve guardar só o identificador interno e os atributos de que precisa, com a conta mestre em um dono.
20. **EVITAR** capturar, registrar ou proxiar senhas em texto claro fora do caminho mínimo necessário à migração gradual. Porque: cada ponto que vê a senha amplia a superfície de vazamento; registros de log e ferramentas de observabilidade são fontes frequentes.
21. **EVITAR** reaproveitar o provedor de identidade da força de trabalho para o público externo sem avaliação. Porque: ferramentas de funcionários costumam não escalar em volume, experiência de cadastro e controle de fraude.
22. **EVITAR** escolher o provedor só pelo preço de entrada. Porque: o custo por usuário muda com volume, segundo fator, SSO empresarial e saída; ver [Custo e eficiência](../custo-e-eficiencia/).

## Decisões

### Onde a autenticação vive

| Se | Faça | Senão |
|---|---|---|
| Autenticação não é diferencial do produto, equipe pequena ou sem especialista em segurança de identidade | Serviço gerenciado (D) por protocolo padrão, com adaptador isolado e plano de saída | Considere C se houver restrição abaixo |
| Requisito regulatório ou contratual exige residência de dados, controle de chaves ou operação em ambiente isolado | Servidor de identidade próprio (C), ou serviço gerenciado em região/instância dedicada se contratualmente suficiente | D padrão |
| Modelo de identidade muito particular (hierarquias, múltiplos vínculos por pessoa, fluxos de cadastro incomuns) que o serviço gerenciado não acomoda sem contorcionismo | Servidor próprio (C) com extensão, ou D mais camada de perfil própria ligada pelo identificador interno | D puro |
| Aplicação única, pequena, sem federação, sem segundo fator exigido, prazo curto | Biblioteca/framework (B), com hash moderno, limitação de tentativas e plano para migrar | Evite A |
| Qualquer cenário com federação corporativa, segundo fator ou passkeys obrigatórios e volume relevante | Não implemente (A/B) sozinho: use C ou D | B só se já cobre tudo e é mantida ativamente |
| Várias aplicações compartilham o mesmo cadastro | Centralize em um IdP (C ou D) e faça as aplicações partes confiantes | Duplicar cadastros por aplicação |
| Custo por usuário ativo cresce de modo que a conta do fornecedor passa a dominar o custo de infraestrutura | Reavalie C, ou renegociação; tenha mantido portabilidade desde o início | D |

A decisão geral de comprar ou construir, com registro de decisão, está em [Decisões e documentação](../decisoes-e-documentacao/); o comparativo detalhado de custo de fornecedores está em [Custo e eficiência](../custo-e-eficiencia/). Aqui entram apenas os critérios específicos de identidade.

### Critérios de avaliação (pontuar cada alternativa)

| Critério | Pergunta que decide |
|---|---|
| Superfície de risco | Quem responde por um vazamento de credenciais e qual é a competência real da equipe? |
| Regulação | Há exigência de localização, certificação ou auditoria que o fornecedor comprova? |
| Personalização | Fluxos de cadastro, recuperação e telas cabem em extensão suportada ou exigem hacks? |
| Custo | Preço por usuário ativo mensal, por autenticação, por segundo fator, por conexão corporativa; quanto muda com 10x de volume? |
| Dependência | Quanto da aplicação conhece o vocabulário do fornecedor? Há exportação completa, inclusive hashes? |
| Disponibilidade | Qual o objetivo de disponibilidade contratado, qual a história de incidentes, existe operação multirregião? |
| Operação | Quem aplica atualizações de segurança, gira chaves, monitora e atende incidente às 3h? |

### Resiliência à queda do provedor

| Se | Faça | Senão |
|---|---|---|
| Sessão já emitida e validável localmente | Continuar aceitando até a expiração; validar assinatura com chaves públicas em cache | — |
| Chaves públicas de verificação dependem de busca remota | Manter cache com validade longa e tolerância a falha de busca; falhar só se a chave estiver desconhecida e o cache esgotado | Busca síncrona a cada requisição |
| Renovação de sessão exige o provedor e ele está fora | Estender a validade das sessões com risco baixo por janela limitada e definida; manter negação para operações sensíveis | Derrubar todos ao expirar |
| Novos logins impossíveis durante a queda | Mensagem clara, página de estado, fila de tentativa; negar, não permitir sem autenticação | Aceitar acesso sem verificar |
| Operação de alto risco (dinheiro, dados sensíveis) | Falhar fechado: exigir autenticação íntegra | — |
| Leitura de baixo risco com sessão válida | Pode degradar graciosamente (modo somente leitura, dados em cache) | — |
| Precisa garantir recuperação operacional | Manter caminho de acesso de emergência sem dependência do provedor principal, com credenciais guardadas em cofre e testadas periodicamente | Depender do mesmo IdP para entrar nas ferramentas que o consertam |
| Requisito de disponibilidade do produto maior que o do provedor | Segundo provedor ou segunda instância em outra falha de domínio com replicação de contas; reconhecer o custo e a complexidade | Aceitar o teto de disponibilidade do provedor e comunicá-lo |

Padrões gerais de resiliência (tempo limite, disjuntor, degradação) estão em [Resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/); aqui só se registra o que é específico de identidade: sessão local, cache de chaves e política de falha fechada.

### Estratégia de migração

| Se | Faça | Senão |
|---|---|---|
| Hashes exportáveis com algoritmo e parâmetros e o destino os aceita | Importação em lote; recálculo no primeiro login | Gradual no login |
| Hash fraco ou sem sal (resumo simples, sem custo de computação) | Não importar como está: forçar redefinição para essas contas (ou embrulhar em hash forte e substituir no primeiro login, ciente da fragilidade) | Importar normal |
| Hash não exportável (fornecedor fechado) ou não suportado | Gradual no login | Importação em lote |
| Aplicação tolera janela de indisponibilidade curta | Importação em lote com virada única | Gradual ou dupla escrita |
| Cadastros novos não podem parar | Dupla escrita de novos cadastros para os dois sistemas até a virada | Pausar cadastro na janela |
| Muitos dormentes | Definir prazo: depois dele, redefinição obrigatória no próximo acesso, ou exclusão conforme política de retenção | Manter sistema legado indefinidamente |
| Poucas conexões corporativas (dezenas) | Pedir aos clientes que repontem seu IdP corporativo para o novo endereço | Redirecionar o retorno antigo para o novo (encaminhamento por organização) |
| Segundo fator cadastrado | Planejar reinscrição guiada e comunicada; tratar o primeiro desafio inesperado como risco de parecer ataque | Esperar que o segredo migre (raramente migra) |

> Nota (posição minoritária): parte da literatura de fornecedores ainda trata a migração gradual como padrão e a importação de hashes como exceção. A posição dominante em guias recentes é o oposto: importar hashes quando possível e reservar a migração gradual para o que não pode ser exportado, porque a migração gradual mantém o legado vivo, deixa dormentes para trás e obriga a manusear senhas em texto claro.

## Checklist

**Ao planejar**

- [ ] Listei os componentes de autenticação (credenciais, cadastro, recuperação, segundo fator, passkeys, sessões, federação, auditoria) e decidi construir, adotar ou terceirizar por componente.
- [ ] Defini a população atendida: clientes, força de trabalho, parceiros, e separei os requisitos de cada uma.
- [ ] Anotei requisitos regulatórios, de localização de dados e de auditoria.
- [ ] Estimei o custo por usuário ativo em volume atual e em 10x, incluindo segundo fator e conexões corporativas.
- [ ] Confirmei exportação completa de contas, com hashes, algoritmo e parâmetros, e o procedimento de saída.
- [ ] Defini objetivo de disponibilidade da autenticação e a política de falha (aberto/fechado) por tipo de operação.
- [ ] Defini o identificador interno estável e o mapeamento (emissor, sujeito) para ele.
- [ ] Isolei o provedor atrás de interface própria e decidi onde ocorre a validação (borda).
- [ ] Previ acesso de emergência independente do provedor principal.

**Ao revisar**

- [ ] Nenhuma primitiva criptográfica ou parser de protocolo escrito à mão.
- [ ] Toda afirmação recebida é validada por assinatura, emissor, audiência e validade.
- [ ] A aplicação continua atendendo sessões existentes com o provedor fora do ar (testado, não suposto).
- [ ] Chaves públicas do provedor em cache com política de renovação e falha definida.
- [ ] Nenhum serviço usa e-mail como chave de conta.
- [ ] Contas de funcionários não têm senha local no produto quando há federação corporativa.
- [ ] Migração: teste com conta real, contagens conferidas, hashes tratados como segredo, plano de reversão sem implantação, plano para dormentes, plano para segundo fator e sessões.
- [ ] Contas duplicadas e regras de vinculação (login social, e-mail) revisadas antes da virada.
- [ ] Caminho legado desligado só após semanas sem tráfego e com federações corporativas verificadas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tabela de usuários com resumo simples ou sem sal; algoritmo de hash escolhido "por ser rápido" | Algoritmo de hash de senha próprio para isso, com custo configurável; migrar no login. Ver [Autenticação por senha](./03-autenticacao-por-senha.md) |
| Cada serviço valida credencial externa de seu jeito | Autenticar na borda e propagar identidade interna padronizada |
| Provedor de identidade chamado de forma síncrona em toda requisição de negócio | Validar token ou sessão localmente; chamar o provedor só para login, renovação e revogação |
| Queda do provedor derruba o produto inteiro, inclusive leitura | Sessão local, cache de chaves, degradação por tipo de operação |
| Ferramenta de resposta a incidentes exige login no mesmo provedor que está fora | Acesso de emergência independente, testado |
| Login aceito "temporariamente" sem verificação durante a queda | Falhar fechado em operações de risco; comunicar degradação |
| Identificador de conta é e-mail; troca de provedor exige reescrever chaves | Identificador interno opaco com mapeamento por emissor |
| Dados do fornecedor (formatos, campos) espalhados no domínio | Adaptador com vocabulário próprio |
| Contrato sem exportação de hashes | Exigir ou negociar antes de assinar; senão, planejar migração gradual desde o início |
| Contas de funcionários e de clientes no mesmo diretório com a mesma política | Separar tenants/diretórios; federar funcionários ao provedor corporativo |
| Migração gradual sem prazo; legado "temporário" há anos | Data final, depois redefinição ou exclusão dos dormentes |
| Senhas em texto claro em logs, proxies ou ferramentas de depuração durante a migração | Mascaramento, caminho mínimo, auditoria, remoção do instrumental ao fim |
| Redefinição de senha em massa como plano de migração por padrão | Verificar exportação de hash antes; reserva só para hashes inviáveis; comunicar para não parecer vazamento |
| Importação sem teste de conta real e sem conferência de contagem | Testar uma conta de ponta a ponta; falha de parâmetro é silenciosa |
| Dependência do provedor para chaves de assinatura sem plano de rotação ou cache | Cache, rotação ensaiada, tolerância a janela de indisponibilidade |

## Exemplo agnóstico

Porta de identidade da aplicação (pseudocódigo) e migração gradual no login com recálculo de hash.

```text
// Interface própria da aplicação; o adaptador do fornecedor implementa isto.
interface ProvedorIdentidade {
  iniciarLogin(contexto) -> redirecionamento
  concluirLogin(resposta, estadoEsperado) -> Afirmacao   // valida assinatura, emissor, audiência, validade
  chavesPublicas() -> conjunto de chaves                 // com cache local
  revogarSessao(idSessao)
}

// Mapeamento estável entre o provedor e a conta interna
tabela vinculo_identidade(
  id_conta        id interno opaco,
  emissor         texto,
  sujeito         texto,
  criado_em       instante,
  UNIQUE(emissor, sujeito)
)

funcao resolverConta(afirmacao):
  v = buscar vinculo_identidade onde (emissor, sujeito) = (afirmacao.emissor, afirmacao.sujeito)
  se v existe: retornar v.id_conta
  // primeira vez que este par aparece: aplicar regra explícita de vinculação,
  // nunca vincular automaticamente só por e-mail sem e-mail verificado pelo emissor
  retornar criarOuVincularConta(afirmacao)

// Política de falha explícita
funcao autorizarRequisicao(req):
  token = extrair(req)
  chaves = cache.chavesPublicas() ou ultimaConhecida()
  se !validarLocalmente(token, chaves): negar
  se req.operacao.risco == ALTO e idadeAutenticacao(token) > limite: exigir reautenticação
  permitir
```

Migração gradual no login com importação em lote como complemento:

```text
funcao login(usuario, senha):
  conta = destino.buscar(usuario)
  se conta tem hash no destino:
    ok = destino.verificar(senha, conta.hash)       // hash com algoritmo+parâmetros gravados junto
    se ok e conta.hash.precisaAtualizar(): conta.hash = hashForte(senha)
    retornar resultado(ok)

  // conta importada só com hash legado, marcada como "legado"
  se conta.marca == "legado":
    ok = verificarHashLegado(senha, conta.hashLegado, conta.parametrosLegado)
    se ok:
      conta.hash = hashForte(senha)                 // grava hash novo
      apagar conta.hashLegado
      conta.marca = "migrado"
    retornar resultado(ok)

  // conta ainda inexistente no destino: perguntar à origem (apenas durante o período de migração)
  se periodoMigracaoAtivo e origem.verificar(usuario, senha):
    criar conta com hashForte(senha), marca = "migrado"
    retornar sucesso
  retornar falha                                    // mesma mensagem e mesmo tempo para todos os casos

// Fim do período: para quem não entrou até a data limite
para cada conta com marca == "legado" ou ausente do destino:
  apagar hashes legados
  exigir redefinição de senha no próximo acesso (por recuperação verificada)

// Reversão: chave de configuração por coorte decide o caminho (novo/antigo) sem implantação
```

## Referências

**Livros**

- Heather Adkins et al., *Building Secure and Reliable Systems*, cap. 8 (Design for Resilience) — https://google.github.io/building-secure-and-reliable-systems/raw/ch08.html — embasa: dependência crítica de autenticação, falhar aberto versus fechado, degradação planejada, alternativas de baixa dependência para acesso de emergência.
- Yvonne Wilson e Abhishek Hingnikar, *Solving Identity Management in Modern Applications* (não aberto: citado por conhecimento consolidado), caps. sobre federação e escolha de arquitetura de identidade — embasa: separação entre aplicação e provedor, uso de protocolos padrão; confirmado em OWASP e NIST abaixo.

**Artigos/papers**

- NIST, SP 800-63C Federation and Assertions — https://pages.nist.gov/800-63-4/sp800-63c.html — embasa: papéis IdP/RP, asserções, identificador federado (sujeito + emissor), acordos de confiança, dependência do RP em relação à disponibilidade do IdP e privacidade (identificadores pareados).

**Blogs**

- Auth0 Blog, "How to migrate users to Auth0: a technical guide" — https://auth0.com/blog/how-to-migrate-users-to-auth0-a-technical-guide/ — embasa: migração em lote versus gradual, formatos de hash, dormentes, riscos de operar o legado durante a migração.
- WorkOS Blog, "Migrate custom auth to a third-party provider" — https://workos.com/blog/migrate-custom-auth-to-third-party-provider — embasa: importação de hashes como padrão, sal e formato silenciosos, dupla escrita, sessões, segundo fator, conexões corporativas, reversão por chave de configuração.
- Okta Developer Blog, Randall Degges, "User Migration: The Definitive Guide" — https://developer.okta.com/blog/2019/02/15/user-migration-the-definitive-guide — embasa: migração em lote versus no login, decisão sobre dormentes, armadilhas operacionais.

**Sites/guias de referência**

- OWASP Authentication Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — embasa: preferir protocolos padrão e bibliotecas mantidas, validação de token de identidade, não expor IdP interno ao público.
- OWASP Password Storage Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — embasa: algoritmos e parâmetros, recálculo no login, embrulhar hash legado, gravar algoritmo e parâmetros com o hash.
- IBM, "What is customer identity and access management (CIAM)?" — https://www.ibm.com/think/topics/ciam — embasa: diferenças entre identidade de clientes e da força de trabalho (escala, experiência, consentimento, privacidade, login social).
