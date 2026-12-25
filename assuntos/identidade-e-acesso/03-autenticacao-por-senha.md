---
assunto: identidade-e-acesso
topico: autenticacao-por-senha
resumo: "Projeto completo da autenticação por segredo memorizado: política baseada em comprimento e lista de bloqueio, armazenamento com derivação lenta, sal e segredo de servidor, calibragem, migração de hashes, troca de senha e protocolos em que o servidor não vê a senha."
quando_ler: "ao projetar ou revisar cadastro, login e troca de senha, ao escolher como armazenar senhas, ao migrar hashes legados ou ao definir a política de senha"
relacionados: [identidade-e-acesso/01-fundamentos-de-identidade-e-acesso, identidade-e-acesso/02-modelagem-de-contas-e-identidades, identidade-e-acesso/04-protecao-dos-fluxos-de-autenticacao, identidade-e-acesso/05-recuperacao-de-conta-e-verificacao-de-contato, identidade-e-acesso/06-autenticacao-multifator, identidade-e-acesso/07-passkeys-e-autenticacao-sem-senha, identidade-e-acesso/09-sessoes, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais]
---
# Autenticação por senha

## Conceitos

**Segredo memorizado.** Senha é um segredo que o usuário guarda na memória (ou em um gerenciador de senhas) e apresenta ao verificador para provar que controla a conta. Ela é um fator de conhecimento: quem a conhece é tratado como o titular. Todo o desenho gira em torno de três fatos:

1. **Humanos reutilizam e escolhem mal.** Estudos de hábitos mostram usuários com dezenas de contas e poucas senhas distintas, cada uma compartilhada entre vários sites. Logo, a senha de um usuário no seu sistema provavelmente já existe em vazamentos de outros sistemas.
2. **O banco de credenciais vai vazar algum dia.** O armazenamento existe para que o vazamento do banco não equivalha ao vazamento das senhas. O atacante, de posse dos hashes, passa a atacar *offline*, sem limite de tentativas e na velocidade do seu hardware.
3. **O verificador nunca precisa conhecer a senha em claro depois de conferi-la.** Guarda-se uma derivação unidirecional, deliberadamente cara.

**Dois ataques, duas defesas.** Ataque *online* (adivinhar pela interface de login) é contido por limitação de tentativas e detecção, tratadas em [Proteção dos fluxos de autenticação](./04-protecao-dos-fluxos-de-autenticacao.md). Ataque *offline* (quebrar hashes roubados) é contido por política de senha (o que é aceito) e por armazenamento (quanto custa cada palpite). Este tópico trata do segundo.

**Função de derivação de chave para senhas (KDF de senhas).** Função com três entradas (senha, sal, parâmetros de custo) cuja computação é lenta de propósito. Funções de hash rápidas (de uso geral, projetadas para throughput) NÃO servem: um atacante com hardware paralelo testa bilhões de palpites por segundo. Famílias:

- **Memória-intensiva** (preferida): o custo depende de muita memória, o que encarece paralelismo em GPU e hardware dedicado. Representante principal: Argon2id. Alternativa: scrypt.
- **Somente custo de CPU, adaptativa**: bcrypt (legada; limite de entrada de 72 bytes).
- **Iteração de HMAC**: PBKDF2, aceita quando exigir-se conformidade com validação criptográfica oficial (FIPS-140). Não resiste bem a GPU; compensa-se com contagem de iterações alta.

**Sal.** Valor aleatório, único por credencial, guardado junto ao hash. Torna senhas iguais em hashes diferentes, derrota tabelas pré-computadas e obriga o atacante a quebrar uma credencial por vez. O sal não é segredo.

**Pimenta (*pepper*, segredo de servidor).** Valor secreto, comum a todas as credenciais, guardado *fora* do banco de credenciais (cofre de segredos ou módulo de hardware de segurança). Protege quando só o banco vaza (injeção de SQL, cópia de segurança). Não substitui sal nem derivação lenta; é defesa em profundidade. Dois modos de aplicação: antes da derivação (mistura à senha) ou depois (aplicar um MAC sobre o hash, ou cifrar o hash com chave simétrica). Só cifrar o hash com chave versionada permite trocar o segredo sem login. O MAC é unidirecional: a troca exige recalcular no próximo login, com a chave anterior ainda disponível, ou encadear um MAC novo sobre o valor guardado. A mistura antes da derivação não permite troca sem conhecer as senhas.

**Parâmetros de custo.** Memória, passes (iterações) e paralelismo (faixas) para a família memória-intensiva; fator de trabalho (logarítmico) para a adaptativa; contagem de iterações para a iterativa. Escolhem-se medindo no hardware real do verificador.

**Política de senha moderna.** As diretrizes atuais de identidade digital (NIST SP 800-63B, NCSC, OWASP) convergem: exigir comprimento mínimo, permitir comprimento máximo generoso, aceitar qualquer caractere, rejeitar senhas em listas de bloqueio (vazadas, comuns, contextuais) e NÃO impor regras de composição nem expiração periódica. O fundamento é empírico: regras de composição produzem substituições previsíveis e expiração produz variações incrementais da senha anterior (estudos mostram que parte grande das senhas novas é adivinhável a partir das antigas).

**Protocolos em que o servidor não vê a senha.** PAKE aumentado (aPAKE), como OPAQUE: o cliente prova conhecimento da senha sem enviá-la, nem no cadastro, e o servidor guarda um registro que exige ataque offline com derivação lenta para ser quebrado. Resolvem o risco de o servidor (ou um proxy que termina TLS) registrar a senha em claro. Ainda são raros; a regra geral é TLS + armazenamento correto.

**Relação com outros mecanismos.** Senha continua sendo o fator mais implantável, e nenhum substituto supera a senha em todas as dimensões (usabilidade, implantabilidade, segurança); por isso ela persiste, geralmente combinada com outro fator ([Autenticação multifator](./06-autenticacao-multifator.md)) ou substituída onde possível ([Passkeys e autenticação sem senha](./07-passkeys-e-autenticacao-sem-senha.md)). Onde a senha existe, a conta é identificada por um identificador e a credencial é um registro separado ([Modelagem de contas, identidades e credenciais](./02-modelagem-de-contas-e-identidades.md)). Redefinição de senha esquecida é outro fluxo, com outro risco ([Recuperação de conta e verificação de contato](./05-recuperacao-de-conta-e-verificacao-de-contato.md)). Escolha de algoritmos criptográficos em geral e teoria das primitivas estão em [seguranca-por-design](../seguranca-por-design/).

## Regras

### Política de senha

1. **DEVE** impor comprimento mínimo de 15 caracteres quando a senha é o único fator, e de no mínimo 8 quando ela é apenas parte de autenticação multifator. Porque: comprimento é o que mais encarece a adivinhação; a diretriz de referência fixa esses pisos.
2. **DEVE** aceitar senhas de pelo menos 64 caracteres e NÃO truncar silenciosamente. Porque: frases longas e senhas geradas por gerenciador precisam caber; truncar reduz entropia sem o usuário saber e o verificador deve conferir a senha inteira.
3. **DEVE** contar cada ponto de código Unicode como um caractere e aceitar Unicode, espaço e qualquer caractere imprimível, aplicando normalização NFC (ou NFKC, conforme a política escolhida) antes da derivação. Porque: sem normalização, a mesma senha digitada em dispositivos diferentes produz bytes distintos e o login falha.
4. **DEVE** comparar toda senha nova ou alterada com uma lista de bloqueio (senhas vazadas, mais comuns, dicionário, termos do contexto como nome do serviço, do usuário e derivações), comparando a senha inteira, não pedaços. Porque: é o controle de maior retorno contra preenchimento de credenciais e palpites óbvios.
5. **DEVE**, ao rejeitar uma senha por lista de bloqueio, informar o motivo e orientar a escolha de outra, sem sugerir variações triviais da recusada. Porque: sem orientação, usuários acrescentam um dígito e repetem o erro.
6. **NÃO DEVE** impor regras de composição (classes de caracteres obrigatórias). Porque: geram padrões previsíveis e piores usabilidade e erros de digitação, especialmente em celular.
7. **NÃO DEVE** forçar troca periódica. **DEVE** forçar troca somente com evidência ou suspeita de comprometimento. Porque: expiração leva a variações incrementais, e a diretriz atual a proíbe.
8. **NÃO DEVE** oferecer dica de senha nem perguntas de conhecimento (nome do primeiro animal etc.) visíveis a quem não está autenticado. Porque: são respostas públicas ou adivináveis e viram caminho de ataque.
9. **DEVE** permitir colar na caixa de senha, preenchimento automático e uso de gerenciador de senhas; **DEVERIA** oferecer opção de exibir a senha durante a digitação. Porque: bloquear colagem empurra usuários a senhas mais fracas e quebra o gerenciador, que também protege contra *phishing* por vincular a senha ao domínio.
10. **DEVERIA** oferecer medidor de força baseado em estimativa de adivinhação (não em classes de caracteres), como orientação e não como requisito. Porque: estimativas guiam, mas não substituem a lista de bloqueio.
11. **DEVERIA** gerar a verificação da lista de bloqueio por consulta que não revele a senha: enviar apenas um prefixo curto do hash da senha a um serviço de senhas vazadas e comparar o sufixo localmente (k-anonimato), com preenchimento de resposta para ocultar o tamanho, ou manter a lista localmente. Porque: não entregar a senha a terceiros. Consultar só ao concluir a digitação, nunca a cada tecla.
12. **DEVERIA** permitir ao usuário que tenha uma senha atual ainda aceita, mas que passou a constar em lista de vazamento, trocá-la no próximo login e nunca a rejeitar de modo que impeça o acesso. Porque: aumenta a proteção sem criar bloqueio.

### Transporte e tratamento da senha

13. **DEVE** receber a senha apenas por canal autenticado e cifrado e enviá-la no corpo da requisição, nunca na URL. Porque: URL vai para logs, histórico e cabeçalhos de referência.
14. **DEVE** tratar a senha como dado sensível em todo o código: nunca registrar em log, nunca incluir em mensagem de erro, rastreamento, relatório de falhas ou telemetria, e descartá-la da memória após o uso quando a linguagem permitir. Porque: o vazamento por log é causa recorrente e anula todo o armazenamento.
15. **DEVE** devolver a mesma resposta genérica, com o mesmo código de status e tempo semelhante, para usuário inexistente, senha errada e conta bloqueada, executando a derivação mesmo quando o usuário não existe (contra um registro falso). Porque: respostas ou tempos diferentes permitem enumerar contas. Detalhes em [Proteção dos fluxos de autenticação](./04-protecao-dos-fluxos-de-autenticacao.md).

### Armazenamento

16. **DEVE** armazenar apenas o resultado de uma função de derivação de senhas, com sal único e aleatório por credencial (no mínimo 128 bits em novas implementações; 32 bits é o piso normativo), nunca a senha, nunca cifrada de forma reversível, nunca hash rápido (de propósito geral), nunca hash sem sal. Porque: é o que torna o vazamento do banco custoso.
17. **DEVE** preferir a função memória-intensiva da família Argon2 na variante híbrida (Argon2id). Alternativas em ordem: scrypt; PBKDF2 se a conformidade com módulo validado for exigência; bcrypt apenas em sistema legado que não possa trocar. Porque: a memória exigida limita a vantagem de GPU e hardware dedicado.
18. **DEVE** gerar o sal com gerador de números aleatórios criptograficamente seguro e deixar a biblioteca gerenciá-lo. Porque: sal feito à mão costuma ser previsível ou reutilizado.
19. **DEVE** armazenar o hash em formato autodescritivo que inclua algoritmo, versão, parâmetros de custo e sal (por exemplo, a cadeia de formato PHC), em coluna dedicada separada dos dados do perfil. Porque: permite coexistência de esquemas e migração sem ambiguidade; separa a tabela de maior risco.
20. **DEVERIA** aplicar um segredo de servidor (pimenta) por HMAC ou cifra do hash, com chave aleatória guardada em cofre de segredos ou módulo de hardware, versionada, fora do banco de credenciais. Guardar a versão da chave em cada registro e verificar com a chave daquela versão. Rotação sem login só com cifra reversível do hash; com HMAC, manter a chave anterior até a regravação no login ou encadear o HMAC novo sobre o valor guardado e marcar a versão do pipeline. Porque: protege contra vazamento só do banco, e verificar registro antigo com a chave nova bloquearia todos os logins no dia da rotação. Aceitar que a primeira implantação da pimenta é uma migração.
21. **DEVE** tratar a pimenta como não rotacionável quando for misturada à senha antes da derivação, e planejar o que fazer se ela vazar (redefinição para todos os afetados). Porque: sem a senha original, não há como recalcular.
22. **DEVE** definir limite máximo de tamanho de entrada que o algoritmo suporta e aplicá-lo de forma explícita. Quando o algoritmo tem limite de 72 bytes (bcrypt), ou **DEVE** rejeitar senhas maiores com mensagem clara, ou **DEVE** pré-processar (por exemplo, HMAC com a pimenta como chave, depois codificação sem bytes nulos) antes do hash. Porque: truncamento silencioso e entradas ilimitadas (negação de serviço) são falhas reais; pré-hash com função rápida sem chave expõe a "debulha de senhas" (*password shucking*) quando o hash interno é conhecido por outros sistemas.
23. **DEVE** aceitar bytes nulos e qualquer sequência Unicode como senha, codificada em UTF-8. Porque: filtros de entrada que removem caracteres reduzem entropia.

### Calibragem e custo

24. **DEVE** calibrar o custo medindo no hardware de produção, escolhendo a maior combinação de parâmetros cujo tempo por verificação caiba no orçamento de latência (referência comum: abaixo de ~1 segundo, normalmente algumas centenas de milissegundos) sob a carga de pico de logins. Porque: sem medir, os números copiados de um guia podem ser fracos demais ou inviabilizar o serviço.
25. **DEVE** usar como piso de partida, para a família Argon2id, uma configuração que a literatura trata como equivalente em defesa: aproximadamente 19 MiB de memória com 2 passes e 1 faixa, ou 46 MiB com 1 passe; o padrão de RFC é mais exigente (1 passe com 2 GiB e 4 faixas; segunda opção com 64 MiB, 3 passes e 4 faixas). Para scrypt: 128 MiB (custo 2^17, bloco 8, paralelismo 1) ou equivalente com menos memória e mais paralelismo. Para PBKDF2 com HMAC-SHA-256: no mínimo 600.000 iterações. Para bcrypt: fator de trabalho mínimo 10. Porque: são os pisos publicados atuais; aumentam com o tempo.
26. **DEVE** tratar a memória por verificação como recurso de dimensionamento: a memória total necessária é logins concorrentes vezes a memória por derivação. **DEVE** limitar a concorrência de derivações (fila ou semáforo) e protegê-las por limitação de taxa. Porque: derivação cara vira vetor de negação de serviço (exaustão de CPU e memória).
27. **DEVERIA** reavaliar o custo periodicamente (por exemplo, a cada ano ou a cada troca de geração de hardware) e elevar os parâmetros. Porque: o hardware do atacante melhora; as diretrizes pedem aumentar o custo ao longo do tempo.
28. **DEVERIA** executar a derivação fora da *thread* de atendimento principal ou em pool dedicado. Porque: operação intensiva em CPU e memória bloqueia o resto das requisições.

### Comparação

29. **DEVE** conferir o hash com função de comparação em tempo constante (o tempo não depende da posição do primeiro byte diferente) e com tamanhos e tipos de entrada fixados; **DEVERIA** usar a rotina de verificação da própria biblioteca de hash, que já faz isso. Porque: comparação byte a byte curta (como em igualdade de string comum) vaza informação por tempo. Na prática, a diferença só importa na comparação de segredos derivados (hash, MAC), pois o atacante controla a entrada.

### Atualização de hashes e migração

30. **DEVE**, a cada login bem-sucedido, verificar se o hash armazenado usa algoritmo ou parâmetros inferiores ao atual e, se sim, recalcular com a configuração atual a partir da senha já validada e gravar de forma atômica. Porque: é a única hora em que a senha em claro está disponível; atualiza usuários ativos sem fricção.
31. **DEVE**, para base com hashes fracos (hash rápido sem sal, legado), aplicar migração em duas frentes: (a) envolver o hash legado como entrada do algoritmo forte para proteger toda a base imediatamente, sem conhecer as senhas (hash_novo = forte(legado(senha))), marcando a versão; (b) no próximo login de cada usuário, substituir pelo hash direto forte da senha. Porque: protege os inativos agora e converge para o formato correto sem forçar redefinição geral.
32. **DEVE**, nessa migração, aplicar o sal ao envoltório novo (o legado sem sal passa a ter sal), conservar o rótulo de versão e remover o hash legado ao final. Porque: sem versão, o verificador não sabe qual pipeline executar.
33. **DEVERIA**, para contas que não entram dentro de uma janela definida (por exemplo, 12 a 24 meses), expirar o hash legado e exigir redefinição por recuperação de conta, com aviso prévio e capacidade de suporte dimensionada. Porque: contas dormentes carregam o risco do hash fraco indefinidamente.
34. **DEVE** preservar a capacidade de verificar todos os formatos ainda vivos e medir quantos registros restam em cada versão. Porque: o fim da migração é um número observável, não uma data.

### Troca de senha e efeitos sobre sessões

35. **DEVE**, na troca de senha por usuário autenticado, exigir a senha atual, aplicar a mesma política de senha nova e impedir que a nova seja igual à atual. Porque: uma sessão aberta e abandonada não pode bastar para tomar a conta.
36. **DEVE**, após troca ou redefinição de senha, invalidar as demais sessões e revogar tokens de longa duração (de renovação, "lembrar de mim") do usuário, mantendo (ou rotacionando) a sessão atual, que prova a posse da nova senha. Porque: a troca costuma ocorrer por suspeita de comprometimento, e sessões do atacante sobreviveriam a ela. Mecanismos em [Sessões](./09-sessoes.md) e [Renovação e revogação de sessões e tokens](./11-renovacao-e-revogacao-de-credenciais.md).
37. **DEVE** invalidar também credenciais derivadas da senha que o usuário não possa distinguir (códigos de redefinição pendentes, tokens de convite de login) e **DEVERIA** manter, para cada credencial, um contador de versão de credencial que os tokens de acesso carregam, para a revogação ser imediata onde o token é verificado sem consulta a estado. Porque: tokens autocontidos só param de valer pelo vencimento, a menos que haja versão a conferir.
38. **DEVE** notificar o usuário por canal já verificado (endereço anterior de contato) a cada troca de senha, com instrução de resposta a quem não reconhecer a ação. Porque: é o único sinal de que um atacante trocou a senha.
39. **DEVERIA** registrar em trilha de auditoria cada troca e cada falha (sem senha), com origem e hora. Porque: permite investigar tomada de conta.
40. **DEVE** considerar que a troca de senha em uma conta com autenticação multifator cadastrada não substitui o segundo fator, e que a redefinição de senha esquecida NÃO deve contornar o segundo fator. Porque: caso contrário o fluxo de recuperação é o elo mais fraco ([Recuperação de conta e verificação de contato](./05-recuperacao-de-conta-e-verificacao-de-contato.md)).

### Protocolos em que o servidor não vê a senha

41. **DEVERIA** adotar PAKE aumentado (como OPAQUE) só quando o modelo de ameaça incluir servidor, proxy ou camada de terminação de TLS que não deva ver a senha, e quando houver bibliotecas maduras para todos os clientes. Porque: o benefício é real, mas a complexidade de implementação e a pouca experiência operacional são grandes.
42. **DEVE**, ao usar aPAKE, manter derivação lenta no cliente (a mesma exigência de custo), proteger contra enumeração (registro falso para usuário inexistente, mesma semente de função pseudoaleatória oblívia) e tratar troca de senha ou de parâmetros como novo registro. Porque: o servidor não pode impor política de lista de bloqueio sobre o que não vê, então a verificação deve acontecer no cliente ou por consulta anônima.
43. **EVITAR** inventar protocolo próprio de "hash no cliente". Porque: enviar um hash simples pelo fio apenas transforma o hash na nova senha, e o servidor passa a armazená-lo em claro de fato.
44. **EVITAR** tratar o aPAKE como substituto de TLS: ele **DEVE** correr sobre canal autenticado. Porque: limita a adivinhação online e protege metadados.

### O que abandonar

45. **EVITAR** hash rápido (de uso geral) com ou sem sal, cifra reversível de senha, hash sem versão, hash caseiro, "criptografia" da senha com chave única como armazenamento primário. Porque: todos são quebráveis em larga escala ou recuperam a senha em claro.
46. **EVITAR** limite máximo de comprimento baixo (por exemplo, 16 ou 20), lista de caracteres proibidos, desativação de colagem e de preenchimento automático. Porque: sinaliza armazenamento inadequado e empurra senhas fracas.
47. **EVITAR** pergunta de segurança como fator de recuperação ou de login. Porque: respostas públicas e adivinháveis.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Sistema novo sem restrição de conformidade | Argon2id com parâmetros calibrados no hardware real | Use scrypt se Argon2id não estiver disponível |
| Exigência de módulo criptográfico validado oficialmente | PBKDF2 com HMAC-SHA-256 e iterações acima do piso publicado | Use a família memória-intensiva |
| Sistema legado com bcrypt | Mantenha, eleve o fator de trabalho acima de 10, trate o limite de 72 bytes (rejeitar ou HMAC com pimenta e codificação) e planeje migrar para Argon2id | Troque de algoritmo no login com atualização transparente |
| Senha é o único fator | Mínimo de 15 caracteres, lista de bloqueio, limitação de tentativas | Se há segundo fator, mínimo de 8 |
| Quer proteger contra vazamento apenas do banco | Pimenta via HMAC/cifra do hash em cofre de segredos ou módulo de hardware | Aceite o risco e documente que a defesa em profundidade está ausente |
| Precisa rotacionar o segredo de servidor | Cifrar o hash com chave versionada (rotação re-cifra os hashes sem conhecer senhas) | Com HMAC, manter a chave anterior até o próximo login de cada usuário ou encadear o HMAC novo; com mistura antes da derivação, nova senha de cada usuário |
| Base com hash rápido ou sem sal | Envolver o hash legado no algoritmo forte agora e trocar pelo hash direto no próximo login | Se a base é pequena e a recuperação é barata, expire tudo e force redefinição |
| Contas dormentes mantêm hash legado | Expirar após janela definida e exigir recuperação | Mantenha o envoltório e monitore o contador |
| Verificar lista de vazamentos sem expor a senha | Consulta por prefixo do hash (k-anonimato) com preenchimento, ou lista local | Se não pode haver chamada externa, baixe a lista e consulte localmente |
| Uso intenso de memória na derivação ameaça disponibilidade | Limitar concorrência, enfileirar, aplicar limitação de taxa | Reduza memória e aumente passes, mantendo o orçamento de custo equivalente |
| Servidor não pode ver a senha (ameaça real) | PAKE aumentado com derivação lenta no cliente | Envie por TLS e armazene corretamente |
| Troca de senha por suspeita de comprometimento | Invalidar outras sessões e tokens, notificar contato anterior | Se não houve suspeita, ainda invalide as demais sessões por padrão |
| Existe alternativa sem senha viável para o público | Ofereça passkeys como caminho principal e mantenha senha como reserva ([Passkeys e autenticação sem senha](./07-passkeys-e-autenticacao-sem-senha.md)) | Mantenha senha com segundo fator |

> Nota (posição minoritária): parte da literatura e de produtos prefere pré-hash por função rápida seguida de bcrypt (e cifra do resultado com a chave de servidor) para uniformizar o tamanho da entrada. A posição dominante (OWASP) aceita, mas alerta para a debulha de senhas; prefira HMAC com a pimenta como chave ou rejeitar o excesso de tamanho. Além disso, guias de usuário populares promovem "três palavras aleatórias" como método de criação; a pesquisa mostra que usuários que escolhem as palavras o fazem com menos entropia que o sorteio real, então a recomendação vale como orientação, e o sistema não deve exigi-la como regra de composição.

> Nota (posição minoritária): alguns padrões setoriais (como o de cartões de pagamento) ainda exigem troca periódica. Onde a obrigação de conformidade existir, cumpra-a por escrito, mas registre a exceção e não a estenda ao resto do produto.

## Checklist

**Ao planejar**

- [ ] Definir o modelo de ameaça: vazamento do banco, de cópia de segurança, injeção, insider, servidor que não deve ver a senha.
- [ ] Escolher a função de derivação (família memória-intensiva por padrão) e a restrição de conformidade, se houver.
- [ ] Medir o custo em hardware de produção e fixar o orçamento de latência e de memória por derivação, com o pico de logins concorrentes.
- [ ] Definir política: mínimo de comprimento (15 ou 8 com MFA), máximo de pelo menos 64, Unicode com normalização, lista de bloqueio, sem composição, sem expiração.
- [ ] Escolher a fonte da lista de bloqueio (consulta por prefixo anônima ou lista local) e o plano de atualização.
- [ ] Decidir sobre pimenta: onde guardar, como versionar, o que fazer se vazar.
- [ ] Definir o formato autodescritivo do hash e a coluna separada.
- [ ] Planejar a migração de qualquer hash legado e o contador de registros por versão.
- [ ] Definir o efeito da troca de senha sobre sessões, tokens de renovação e credenciais derivadas.
- [ ] Definir limitação de taxa e de concorrência da derivação ([Proteção dos fluxos de autenticação](./04-protecao-dos-fluxos-de-autenticacao.md)).

**Ao revisar**

- [ ] Nenhuma senha em claro em log, erro, telemetria, banco ou fila.
- [ ] Hash com sal único por credencial, parâmetros e versão armazenados no próprio registro.
- [ ] Nenhuma função rápida (de uso geral) usada diretamente sobre a senha.
- [ ] Limite de tamanho de entrada explícito, sem truncamento silencioso.
- [ ] Comparação em tempo constante do hash.
- [ ] Resposta e tempo idênticos para usuário inexistente e senha errada.
- [ ] Atualização transparente do hash no login bem-sucedido, atômica.
- [ ] Colagem, preenchimento automático e gerenciador de senhas funcionam; campos com tipos corretos.
- [ ] Troca de senha exige senha atual, invalida outras sessões e tokens, notifica o contato anterior.
- [ ] Lista de bloqueio consultada em cadastro e troca, comparando a senha inteira e informando o motivo.
- [ ] Segredo de servidor fora do banco, versionado, com procedimento de rotação testado.
- [ ] Teste automatizado com vetores conhecidos da função de derivação e com hashes de todas as versões vivas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Coluna de senha com 32 ou 40 caracteres hexadecimais, sem sal | Hash rápido legado: aplicar migração em duas frentes (envolver e substituir no login) |
| Regra "uma maiúscula, um número e um símbolo" no formulário | Remover; adotar comprimento mais lista de bloqueio |
| Troca obrigatória a cada 60 ou 90 dias | Remover; trocar só sob suspeita de comprometimento |
| Campo de senha com `maxlength` de 16 ou 20, ou que bloqueia colar | Aceitar 64 ou mais e permitir colar e preencher automaticamente |
| Senha ou hash em linha de log, rastreamento de erro ou corpo de URL | Redigir campos sensíveis em todos os registros e mover para o corpo da requisição |
| Login responde "usuário não encontrado" ou é mais rápido para usuário inexistente | Mensagem única e derivação contra registro falso |
| Derivação com parâmetros copiados de um tutorial antigo e nunca medidos | Calibrar no hardware real e reavaliar periodicamente |
| Parâmetro de custo fixo no código, sem gravar no hash | Gravar parâmetros no registro e comparar no login para atualizar |
| Todas as derivações executam na *thread* de atendimento sem limite | Pool dedicado, fila e limite de concorrência |
| Pimenta no mesmo banco, no mesmo repositório ou no mesmo arquivo de configuração das credenciais | Cofre de segredos ou módulo de hardware, separado |
| Pimenta misturada à senha sem plano de rotação | Aplicar por HMAC/cifra do hash com chave versionada |
| Bcrypt com senha acima de 72 bytes aceita e cortada | Rejeitar com mensagem ou pré-processar com HMAC e codificação sem bytes nulos |
| Hash enviado do cliente ao servidor e guardado como está | Enviar a senha por TLS e derivar no servidor, ou usar aPAKE |
| Troca de senha não derruba as outras sessões | Invalidar sessões e tokens e manter só a atual |
| Troca de senha silenciosa, sem notificação | Notificar o contato verificado anterior |
| Dica de senha ou pergunta secreta no login | Remover; recuperação por canal verificado |
| Consulta de lista de vazamentos enviando a senha ou o hash inteiro a terceiros | Consulta por prefixo curto (k-anonimato) com preenchimento, ou lista local |
| Verificação de vazamento a cada tecla digitada | Consultar ao concluir a entrada |
| Rejeição de login para quem tem senha vazada, sem caminho de troca | Permitir entrada e exigir troca imediata |

## Exemplo agnóstico

Esquema neutro: tabela de credenciais separada do perfil, uma linha por credencial de senha.

```sql
CREATE TABLE credencial_senha (
  id_conta            UUID PRIMARY KEY,         -- liga à conta, não ao perfil
  hash_codificado     TEXT NOT NULL,            -- "$algoritmo$v=..$m=..,t=..,p=..$sal$hash" ou envoltório versionado
  versao_pipeline     SMALLINT NOT NULL,        -- 1 = legado envolvido, 2 = direto atual
  versao_chave_servidor SMALLINT NOT NULL,      -- versão do segredo de servidor aplicado
  versao_credencial   INTEGER NOT NULL DEFAULT 1, -- sobe a cada troca; tokens carregam este valor
  alterada_em         TIMESTAMP NOT NULL
);
```

Pseudocódigo do cadastro/troca e do login (parâmetros e chaves vêm de configuração e de cofre de segredos, não de constantes):

```text
PARAMS_ATUAIS = { algoritmo: memoria_intensiva_hibrida, memoria: calibrada, passes: calibrados, faixas: calibradas }
V_ATUAL       = versão corrente do segredo de servidor; as anteriores seguem no cofre enquanto houver registro que as use

funcao validar_senha_nova(senha, contexto):
    s = normalizar_unicode(senha)
    se tamanho_em_pontos_de_codigo(s) < MINIMO:            rejeitar("curta demais")
    se tamanho_em_bytes(s) > MAXIMO_ENTRADA:                rejeitar("longa demais")
    se na_lista_de_bloqueio(s, contexto):                   rejeitar("comum ou vazada; escolha outra")
    retornar s

funcao derivar(s, params, sal, versao_chave):
    bruto = kdf_memoria_intensiva(s, sal, params)
    retornar hmac(cofre.chave_servidor(versao_chave), bruto)                      # segredo de servidor aplicado depois da derivação

funcao definir_senha(id_conta, senha, contexto, sessao_atual):
    s    = validar_senha_nova(senha, contexto)
    sal  = aleatorio_seguro(16)
    h    = codificar(PARAMS_ATUAIS, sal, derivar(s, PARAMS_ATUAIS, sal, V_ATUAL))
    transacao:
        gravar(credencial_senha, id_conta, h, versao_pipeline = 2, versao_chave_servidor = V_ATUAL,
               versao_credencial = versao_credencial + 1)
        invalidar_sessoes_exceto(id_conta, sessao_atual)     # nula na redefinição por recuperação
        revogar_tokens_de_renovacao(id_conta)                # a sessão atual recebe credenciais novas, ver tópico 11
    notificar(contato_verificado_anterior(id_conta), "senha alterada")

funcao login(identificador, senha):
    reg = buscar_credencial(identificador) ou REGISTRO_FALSO     # mesmo caminho e mesmo custo
    s   = normalizar_unicode(senha)
    se tamanho_em_bytes(s) > MAXIMO_ENTRADA:  falha_generica()   # limite fixo, sem truncar
    com limite_de_concorrencia(derivacao):
        esperado, params, sal = decodificar(reg)
        calculado = (reg.versao_pipeline == 1)
            ? derivar(hash_legado(s), params, sal, reg.versao_chave_servidor)          # envoltório de migração
            : derivar(s, params, sal, reg.versao_chave_servidor)   # a versão do registro, não a atual
    ok = comparar_tempo_constante(calculado, esperado) E reg nao e REGISTRO_FALSO
         E conta(reg.id_conta).situacao == ATIVA             # depois da derivação, para não mudar o tempo
    se nao ok: registrar_falha(identificador) ; falha_generica()  # mensagem e tempo idênticos
    se reg.versao_pipeline == 1 OU params != PARAMS_ATUAIS OU reg.versao_chave_servidor != V_ATUAL:
        atualizar_hash(reg.id_conta, s, se_hash == reg.hash_codificado)   # condicional: não desfaz troca de senha paralela
    retornar iniciar_sessao(reg.id_conta)
```

Calibragem: fixar o orçamento (por exemplo, 250 ms e 64 MiB por derivação com 50 derivações concorrentes no pico); medir no hardware real; subir passes até o limite de tempo com a memória que couber; registrar os valores e a data da medição; repetir a cada ciclo de hardware.

## Referências

**Livros**

- Ross Anderson, *Security Engineering*, 3ª ed., cap. 3 (Psychology and Usability), seções sobre senhas, expiração, armazenamento, preenchimento de credenciais e gerenciadores de senha — https://www.cl.cam.ac.uk/archive/rja14/Papers/SEv3-ch03.pdf (capítulo hospedado pelo autor) — embasa: evidência contra troca periódica, sal e derivação lenta, reutilização, gerenciadores de senha e bloqueio de preenchimento.
- Jean-Philippe Aumasson, *Serious Cryptography*, cap. sobre funções de hash e hashing de senhas (não aberto: citado por conhecimento consolidado) — embasa: por que funções rápidas não servem e a motivação das funções memória-intensivas; a regra está confirmada pelo OWASP e pela RFC 9106.
- Neil Madden, *API Security in Action*, cap. de autenticação (não aberto: citado por conhecimento consolidado) — embasa: tratamento de senha e armazenamento em APIs; confirmado pelo OWASP.

**Artigos/papers**

- NIST SP 800-63B, Digital Identity Guidelines: Authentication and Lifecycle Management — https://pages.nist.gov/800-63-4/sp800-63b.html — embasa: comprimento, ausência de composição e expiração, lista de bloqueio, Unicode e NFC, colar e gerenciadores, sal de 32 bits, hash com custo crescente e segredo de servidor em área protegida.
- RFC 9106, Argon2 Memory-Hard Function for Password Hashing and Proof-of-Work Applications — https://www.rfc-editor.org/rfc/rfc9106.html — embasa: variantes, parâmetros recomendados, escolha de parâmetros, tamanho de sal e de saída.
- RFC 9807, The OPAQUE Augmented PAKE Protocol — https://www.rfc-editor.org/rfc/rfc9807.html — embasa: servidor que não vê a senha, propriedades, enumeração, necessidade de derivação lenta e de canal autenticado.
- Dinei Florêncio e Cormac Herley, A Large-Scale Study of Web Password Habits (WWW 2007), página da publicação — https://www.microsoft.com/en-us/research/publication/a-large-scale-study-of-web-password-habits/ — embasa: amostra de meio milhão de usuários e medição de reutilização e do número de contas (valores numéricos citados a partir do capítulo de Anderson).

**Blogs**

- Dropbox, How Dropbox securely stores your passwords — https://dropbox.tech/security/how-dropbox-securely-stores-your-passwords — embasa: pré-hash para uniformizar tamanho, derivação adaptativa com sal por usuário e cifra do resultado com segredo de servidor rotacionável.
- NCSC (Reino Unido), Updating your approach (coleção de senhas) — https://www.ncsc.gov.uk/collection/passwords/updating-your-approach — embasa: sem composição nem expiração, lista de bloqueio, limitação progressiva, gerenciadores e colagem permitida.
- Troy Hunt, Passwords Evolved: Authentication Guidance for the Modern Era — https://www.troyhunt.com/passwords-evolved-authentication-guidance-for-the-modern-era/ — embasa: síntese das diretrizes (colar, sem rotação, verificação de vazamentos, comprimento).

**Sites/guias de referência**

- OWASP Password Storage Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — embasa: algoritmos e parâmetros mínimos, sal, pimenta, calibragem, atualização de hashes legados, limite de 72 bytes, pré-hash e debulha.
- OWASP Authentication Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — embasa: política de comprimento, troca de senha com senha atual, respostas e tempos consistentes, comparação em tempo constante, gerenciadores e Unicode.
- Have I Been Pwned, API de Pwned Passwords (consulta por faixa, k-anonimato) — https://haveibeenpwned.com/API/v3#PwnedPasswords — embasa: consulta por prefixo de 5 caracteres, preenchimento de resposta, recomendação de não consultar a cada tecla e opção de lista baixada.
