---
assunto: seguranca-por-design
topico: criptografia-aplicada
resumo: "Como escolher e combinar primitivas criptográficas prontas (cifragem autenticada, resumo, MAC, assinatura, KDF, aleatoriedade, canal seguro) e reconhecer os usos errados clássicos."
quando_ler: "ao proteger dados em trânsito ou em campos específicos, assinar ou verificar mensagens, derivar chaves, gerar tokens aleatórios, configurar comunicação entre serviços ou planejar a troca de algoritmos"
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/05-seguranca-no-navegador, seguranca-por-design/09-gestao-de-chaves-criptograficas, seguranca-por-design/10-gestao-de-segredos, seguranca-por-design/12-seguranca-da-camada-de-dados, seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos, identidade-e-acesso]
---
# Criptografia aplicada

## Conceitos

**Princípio central.** Quem projeta sistemas não inventa algoritmos, modos de operação, protocolos de handshake nem formatos de mensagem. Escolhe construções de alto nível, já revisadas, expostas por bibliotecas mantidas, e usa-as pelo caminho padrão. Quase todas as falhas reais em código de aplicação vêm do uso (nonce repetido, comparação ingênua, aleatoriedade fraca, validação de certificado desligada), não da quebra matemática da primitiva. Lei de Schneier: qualquer pessoa, do amador ao melhor criptógrafo, cria um algoritmo que ela mesma não consegue quebrar; isso não é evidência de segurança. Evidência vem só de análise pública prolongada por quem tem experiência em quebrar cifras, e cifras não publicadas costumam ser muito fracas.

**Qual primitiva resolve qual problema.**

| Objetivo | Primitiva | Chave | Observação |
|---|---|---|---|
| Sigilo + integridade de dados | Cifragem autenticada com dados associados (AEAD) | Simétrica secreta | Padrão para qualquer cifragem. Cifra sem autenticação é erro. |
| Integridade e autenticidade entre partes que compartilham segredo | Código de autenticação de mensagem (MAC) | Simétrica secreta | Quem verifica também consegue forjar. Sem não repúdio. |
| Autenticidade verificável por terceiros, não repúdio | Assinatura digital | Par assimétrico (privada assina, pública verifica) | Verificador não consegue forjar. |
| Detectar alteração acidental ou identificar conteúdo | Função de resumo (hash) | Nenhuma | Sem chave: qualquer um recalcula. Não prova origem. |
| Acordo de chave entre duas partes sem segredo prévio | Troca de chaves efêmera (Diffie-Hellman em curva elíptica) ou mecanismo de encapsulamento de chave | Par efêmero | Produz segredo compartilhado, não cifra dados sozinha. |
| Cifrar para um destinatário que só tem chave pública | Cifragem híbrida (encapsulamento de chave + AEAD) | Par assimétrico do destinatário | Nunca cifrar dados grandes direto com assimétrico. |
| Derivar várias chaves de um segredo de alta entropia | KDF de extração e expansão | Segredo-fonte | Separa chaves por finalidade com rótulo de contexto. |
| Derivar chave de segredo de baixa entropia (senha) | KDF lenta e com uso intenso de memória | Senha | Fora deste tópico: ver abaixo. |
| Valores imprevisíveis (chaves, nonces, tokens) | Gerador de bits aleatórios criptograficamente seguro (CSPRNG) do sistema operacional | n/a | Nunca gerador estatístico comum. |
| Canal entre processos remotos | Protocolo de transporte seguro com autenticação (TLS 1.3) | Certificados | Não projetar transporte próprio. |

**Conceitos operacionais.**

- **Nonce / vetor de inicialização (IV).** Valor extra por operação de cifragem. Em AEAD, o requisito é **unicidade por chave**, não segredo. Repetir o par (chave, nonce) destrói sigilo e, em vários modos, também a autenticidade.
- **Dados associados (AD).** Cabeçalho autenticado mas não cifrado (identificador de versão, de tenant, de registro). Liga o texto cifrado ao seu contexto e impede troca de blocos entre registros.
- **Etiqueta de autenticação (tag).** Saída do AEAD/MAC usada na verificação. Falha na verificação = rejeitar sem devolver nenhum texto parcial.
- **Segredo antecipado (forward secrecy).** Chaves de sessão efêmeras garantem que o vazamento da chave de longo prazo não decifra tráfego passado.
- **Tempo constante.** Operação cujo tempo e acessos a memória não dependem de valores secretos. Comparar etiquetas, MACs e tokens com `==` vaza informação por tempo.
- **Cadeia de confiança.** Certificado de folha assinado por intermediária assinada por âncora de confiança presente no cliente. Validar é checar assinatura, validade temporal, nome, finalidade e revogação.
- **Agilidade criptográfica.** Capacidade de trocar algoritmo, tamanho de chave ou biblioteca sem reescrever o sistema, pela identificação versionada de algoritmo nos dados e protocolos. Não significa deixar o chamador negociar algoritmos fracos.
- **Ameaça quântica.** Computador quântico suficientemente grande quebra RSA, DH e curvas elípticas (afeta troca de chaves e assinaturas). Afeta pouco criptografia simétrica e resumos (dobrar o tamanho de chave simétrica cobre). Risco imediato: "coletar agora, decifrar depois" sobre tráfego de longa vida. Troca de chaves híbrida (clássica + pós-quântica) já é implantada em larga escala. Para assinaturas, os algoritmos têm padrão desde 2024 e o formato de certificado desde 2025; falta sobretudo suporte nos clientes. O prazo que importa é quanto tempo a chave pública escolhida hoje continuará sendo aceita: dias em um certificado de servidor, décadas em uma raiz de confiança gravada em dispositivo.

**Fora de escopo, com ponteiros.** Ciclo de vida, rotação, custódia e hierarquia de chaves: [09-gestao-de-chaves-criptograficas](./09-gestao-de-chaves-criptograficas.md). Armazenamento e injeção de segredos: [10-gestao-de-segredos](./10-gestao-de-segredos.md). Criptografia em repouso no banco: [12-seguranca-da-camada-de-dados](./12-seguranca-da-camada-de-dados.md). Armazenamento de senhas e formato de tokens de autenticação: ver [identidade-e-acesso](../identidade-e-acesso/).

## Regras

**Escolha e uso de primitivas**

1. **DEVE** usar bibliotecas criptográficas mantidas e de alto nível (interfaces "cifrar/decifrar", "assinar/verificar") em vez de montar primitivas de baixo nível. Porque: a maioria dos desastres está na composição, não no algoritmo.
2. **DEVE** tratar a criação de algoritmo, modo de operação, protocolo ou formato próprio como proibida. Porque: construções caseiras não passam pelo escrutínio público que dá confiança às demais. Também porque o autor não conseguir quebrar a própria construção prova pouco (lei de Schneier): só anos de criptoanálise pública dão base para confiar.
3. **DEVE** cifrar sempre com AEAD (AES-GCM, AES-CCM, ChaCha20-Poly1305 ou construção equivalente). Porque: cifra sem autenticação permite alterar o texto cifrado de forma controlada e abre ataques de oráculo.
4. **DEVE** rejeitar integralmente qualquer mensagem cuja etiqueta não confira, sem diferenciar a causa da falha para o chamador externo. Porque: mensagens de erro distintas viram oráculo.
5. **DEVE** usar chaves simétricas de 256 bits para dados de vida longa. Porque: custo marginal baixo e margem contra avanços (inclusive quânticos).
6. **DEVE** passar contexto como dados associados (versão, identificador do registro, destinatário, finalidade). Porque: sem isso, um texto cifrado válido pode ser colado em outro contexto.
7. **EVITAR** modos sem autenticação (CBC, CTR, OFB puros), cifras de bloco de 64 bits e ECB. Porque: cada um tem falhas conhecidas ou limites baixos de volume.
8. **EVITAR** cifrar com assimétrico direto. Usar cifragem híbrida. Porque: limites de tamanho, preenchimento frágil e desempenho.
9. **DEVE**, se não houver outra opção além de cifra sem autenticação embutida, compor "cifrar e depois autenticar" (encrypt-then-MAC) com chaves independentes e verificar o MAC antes de decifrar. Porque: a ordem inversa expõe oráculos de preenchimento.

**Nonces e IVs**

10. **DEVE** garantir unicidade do par (chave, nonce) por toda a vida da chave, inclusive entre instâncias, processos, reinícios e restaurações de snapshot. Porque: repetição em modos de contador/Galois revela o XOR dos textos claros e, no GCM, permite recuperar a chave de autenticação e forjar mensagens.
11. **DEVE** escolher uma de duas estratégias de nonce e documentá-la: (a) contador monotônico com campo fixo distinto por emissor, persistido de forma durável antes do uso; (b) nonce aleatório de tamanho suficiente com limite rígido de mensagens por chave. Porque: a escolha define o teto de operações por chave.
12. **DEVE**, ao usar nonce aleatório de 96 bits, trocar a chave bem antes de aproximar-se de 2^32 mensagens por chave. Porque: a probabilidade de colisão (paradoxo do aniversário) deixa de ser desprezível.
13. **DEVERIA** preferir construção com nonce estendido (192 bits) ou modo resistente a mau uso de nonce quando não houver como coordenar emissores. Porque: nonce aleatório grande elimina o risco prático de colisão, e o modo resistente degrada com elegância.
14. **DEVE** armazenar ou transmitir o nonce junto do texto cifrado (não é segredo). Porque: o decifrador precisa dele e a autenticidade dele já é verificada pela etiqueta.
15. **EVITAR** derivar nonce de relógio, de identificador sequencial reaproveitável ou de valor que reinicie. Porque: relógio regride, contadores zeram em restauração, VMs clonadas repetem estado.

**Resumo, MAC e comparação**

16. **DEVE** usar a família SHA-2 ou SHA-3 para resumos. **EVITAR** MD5 e SHA-1 para qualquer fim de segurança. Porque: colisões práticas existem.
17. **DEVE** usar MAC com chave (HMAC, MAC de AEAD) quando o objetivo é autenticar, nunca "resumo(chave + mensagem)" caseiro. Porque: construções ingênuas sofrem extensão de comprimento e ambiguidade.
18. **DEVE** serializar a entrada do MAC/assinatura em forma canônica e inequívoca (campos com tamanho ou delimitação não ambígua, ordem fixa, versão e finalidade). Porque: concatenações ambíguas ("ab"+"c" vs "a"+"bc") produzem a mesma etiqueta para entradas diferentes.
19. **DEVE** comparar etiquetas, MACs, tokens e resumos secretos com função de comparação em tempo constante da biblioteca. Porque: `==` interrompe no primeiro byte diferente e permite recuperar o valor por medição de tempo.
20. **EVITAR** resumo simples para armazenar senha ou valor de baixa entropia. Porque: resumos rápidos são atacados por força bruta em escala. Ver [identidade-e-acesso](../identidade-e-acesso/).
21. **DEVE** usar assinatura (não MAC) quando o verificador não deve poder forjar ou quando há múltiplos verificadores não confiáveis entre si. Porque: MAC com segredo compartilhado dá a cada verificador o poder de emitir.

**Assimétrico, assinaturas e acordo de chave**

22. **DEVE** preferir curvas elípticas modernas e com assinaturas determinísticas para novos sistemas. **DEVERIA** aceitar RSA somente por compatibilidade, com mínimo de 2048 bits, preenchimento OAEP para cifragem e PSS para assinatura. Porque: RSA com preenchimento antigo e ECDSA com nonce aleatório têm histórico de falhas de implementação.
23. **DEVE** validar pontos e chaves públicas recebidas (pertencimento à curva, ordem) por meio da biblioteca. Porque: ataques de curva inválida extraem a chave privada.
24. **DEVE** usar chaves de acordo efêmeras para segredo antecipado em canais e mensagens. Porque: vazamento posterior da chave de longo prazo não pode expor o passado.
25. **DEVE** usar chaves distintas por finalidade (assinar, cifrar, autenticar, canais diferentes) e derivá-las com KDF e rótulo de contexto, nunca reutilizar a mesma chave em dois algoritmos. Porque: o uso cruzado quebra as provas de segurança.
26. **DEVE** usar KDF de extração e expansão para derivar chaves de segredo com alta entropia. **EVITAR** usar o segredo-fonte diretamente como chave e **EVITAR** KDF de senha para segredos que já são aleatórios (custo inútil). Porque: separação de domínios e uniformização de entropia.

**Aleatoriedade**

27. **DEVE** gerar chaves, nonces, sais, identificadores de sessão e tokens imprevisíveis com o CSPRNG do sistema operacional exposto pela biblioteca padrão. Porque: geradores comuns (de simulação, de números pseudoaleatórios de linguagem) são previsíveis a partir de poucas saídas.
28. **DEVE** usar pelo menos 128 bits de entropia para tokens e 256 bits para chaves. Porque: abaixo disso, a adivinhação em escala é viável.
29. **EVITAR** gerar aleatoriedade em espaço de usuário com sementes de relógio ou PID, e **EVITAR** assumir que identificadores universais únicos são imprevisíveis. Porque: só algumas versões e implementações usam fonte segura.
30. **DEVERIA** tratar clonagem de VM, restauração de snapshot e `fork` como evento que invalida estado de gerador em memória. Porque: duas cópias passam a gerar a mesma sequência.

**Dados em trânsito**

31. **DEVE** proteger todo tráfego, interno e externo, com canal autenticado e cifrado: TLS 1.3 por padrão, TLS 1.2 só por compatibilidade, nada abaixo. Porque: redes internas não são confiáveis (princípio de [01-principios-de-design-seguro](./01-principios-de-design-seguro.md)).
32. **DEVE** deixar o cliente validar o certificado do servidor: cadeia até âncora confiável, validade, nome pretendido (SAN, e não só CN) e finalidade, além da revogação onde o cliente a consulta de forma confiável. Onde não consulta, ou onde a consulta falha aberta, a defesa é certificado de vida curta mais a possibilidade de trocar a âncora. **NUNCA** desligar a verificação "para funcionar em teste ou desenvolvimento". Porque: sem validação o canal é cifrado para o atacante.
33. **DEVE** usar suítes AEAD com troca efêmera, desabilitar compressão, renegociação insegura, transporte por chave RSA estática, suítes nulas, anônimas, de exportação e CBC. Porque: cada item tem ataque documentado, e TLS 1.3 já os removeu.
34. **DEVE** manter a renovação de certificados automatizada e com validade curta, monitorar expiração e ensaiar a troca de autoridade emissora. Porque: certificado expirado derruba o serviço, e o teto de validade dos certificados públicos de servidor está em queda: 200 dias desde 15/03/2026, 100 dias a partir de 15/03/2027 e 47 dias a partir de 15/03/2029, prazos em que renovar à mão deixa de ser viável.
35. **DEVE** habilitar política de transporte estrito (HSTS) em origens web e recusar, em APIs, requisições em texto claro em vez de redirecioná-las. Porque: o redirecionamento deixa a primeira requisição exposta. Detalhes de navegador em [05-seguranca-no-navegador](./05-seguranca-no-navegador.md).
36. **DEVERIA** manter dados enviados antes do fim do handshake (0-RTT/early data) desabilitados, ou limitados a requisições idempotentes e sem efeito colateral. Porque: não há garantia de não repetição entre conexões.
37. **DEVE** restringir quais autoridades podem emitir certificados do domínio (registro de autorização de emissão) e usar certificado curinga somente onde necessário, nunca compartilhado entre níveis de confiança diferentes. Porque: chave de curinga vazada permite personificar todo o domínio.
38. **DEVE** usar autenticação mútua (mTLS) ou identidade equivalente de carga de trabalho entre serviços sensíveis, com autoridade certificadora interna, identidade por serviço (e não por host), certificados de vida curta e rotação automática. Porque: rede de origem não prova identidade do chamador. Autenticação mútua autentica o par, mas não autoriza: a autorização continua sendo aplicada pela aplicação ([11-menor-privilegio-e-isolamento](./11-menor-privilegio-e-isolamento.md)).
39. **DEVERIA** fixar (pinning) âncora ou chave pública apenas em clientes que você controla e consegue atualizar (aplicativo móvel, cliente pesado, serviço a serviço), sempre com chave reserva. Porque: fixação sem plano de substituição derruba o produto na primeira rotação.
40. **EVITAR** proxies que descriptografam e re-originam TLS sem tratar a perda de autenticação de cliente e de ponta a ponta. Porque: o canal autenticado passa a terminar no intermediário.

**Agilidade e depreciação**

41. **DEVE** versionar e identificar o algoritmo e a versão de formato em todo dado cifrado, assinado ou autenticado que persista (cabeçalho do envelope), com identificador da chave. Porque: sem identificação, migração exige adivinhar.
42. **DEVE** aceitar um conjunto fechado e curto de algoritmos, escolhido pelo emissor, e **EVITAR** deixar o remetente ou o dado escolherem livremente (negociação aberta ou campo "alg" confiável). Porque: negociação aberta abre ataques de rebaixamento e de confusão de algoritmo.
43. **DEVE** manter um inventário de onde cada primitiva é usada (serviço, versão, finalidade, vida útil do dado) e um plano de retirada para cada uma. Porque: não se troca o que não se localiza.
44. **DEVE** encapsular chamadas criptográficas atrás de uma interface própria e pequena (cifrar, decifrar, assinar, verificar, derivar), com testes de vetor conhecido e suporte a leitura de formatos antigos e escrita no formato novo. Porque: a troca fica local.
45. **DEVERIA** planejar a migração pós-quântica por caso: (i) tráfego com dados de longa confidencialidade: troca de chaves híbrida (clássica + pós-quântica) já; (ii) assinatura de vida curta e trocável, como certificado de servidor: esperar o suporte dos clientes, com a emissão automatizada e cadeias maiores já testadas; (iii) assinatura que precisa valer por décadas, ou raiz de confiança que não se troca em campo (firmware, inicialização verificada): adotar já assinatura dupla ou, quando o verificador não comportar duas, esquema pós-quântico padronizado. Porque: "coletar agora, decifrar depois" já é risco real; forjar assinatura depende de o computador existir, mas a chave do caso (iii) ainda estará em uso quando ele existir.
46. **EVITAR** substituir algoritmo clássico por pós-quântico isolado, sem híbrido ou assinatura dupla, em produção, salvo no caso (iii) da regra 45 quando o verificador não comportar os dois. Porque: os esquemas novos têm menos histórico de análise e de implementação.

**Implementação**

47. **DEVE** falhar fechado: erro de verificação, certificado inválido ou chave ausente interrompe a operação. **NUNCA** aceitar o dado "porque a verificação falhou por erro interno". Porque: falhas silenciosas viram bypass.
48. **DEVE** tratar chaves como dados que nunca aparecem em log, mensagem de erro, URL, telemetria nem em repositório ([10-gestao-de-segredos](./10-gestao-de-segredos.md)). Porque: o vazamento anula a primitiva.
49. **DEVERIA** colocar testes de vetores conhecidos e de rejeição (etiqueta adulterada, nonce repetido simulado, certificado expirado ou de nome errado) na suíte automatizada ([15-testes-de-seguranca](./15-testes-de-seguranca.md)). Porque: o caminho de rejeição é o que mais regride.
50. **DEVE** manter bibliotecas criptográficas atualizadas e com monitoramento de vulnerabilidades ([13-seguranca-da-cadeia-de-suprimentos](./13-seguranca-da-cadeia-de-suprimentos.md)). Porque: correções de canal lateral e de protocolo chegam como atualização.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Precisa de sigilo para dados que você mesmo cifra e decifra | AEAD com chave simétrica de 256 bits, nonce conforme regra 11, contexto em dados associados | Nunca "cifra + resumo" caseiro |
| Muitos emissores com a mesma chave, sem coordenação de contador | Nonce estendido aleatório ou modo resistente a repetição, e chave por emissor quando possível | Contador com campo fixo por emissor persistido |
| Um único emissor, estado durável confiável | Contador monotônico persistido | Nonce aleatório com limite de mensagens por chave |
| Destinatário só tem chave pública | Cifragem híbrida (encapsulamento de chave + AEAD) com chave de remetente se precisar autenticar origem | Se há segredo compartilhado, AEAD direto |
| Autenticar mensagem entre duas partes que já compartilham segredo | MAC com comparação em tempo constante (ou AEAD) | Assinatura se houver mais verificadores |
| Terceiros precisam verificar sem poder forjar, ou é preciso não repúdio | Assinatura digital | MAC se o conjunto de verificadores é pequeno e confiável |
| Só precisa identificar ou detectar mudança de conteúdo público | Resumo (SHA-2/SHA-3) | Para autenticar origem, MAC ou assinatura |
| Precisa derivar chaves de um segredo aleatório | KDF de extração e expansão com rótulo | Se a fonte é senha, KDF de senha (ver identidade-e-acesso) |
| Precisa de valor imprevisível | CSPRNG do sistema, 128 bits (token) ou 256 bits (chave) | Nunca gerador estatístico |
| Canal entre cliente e servidor | TLS 1.3, validação completa | TLS 1.2 só com suítes AEAD efêmeras, por compatibilidade, em endpoint isolado se for legado |
| Serviço a serviço, sensível | mTLS ou identidade de carga de trabalho, certificados curtos com rotação automática | Token assinado de curta duração sobre TLS comum, se mTLS é inviável |
| Cliente legado só fala protocolo antigo | Endpoint isolado sem acesso a dados sensíveis e prazo de retirada | Nunca baixar o padrão do endpoint principal |
| Dado precisa permanecer confidencial por muitos anos | Troca de chaves híbrida pós-quântica no canal e AEAD de 256 bits | Planejar retirada por inventário |
| Precisa assinar com validade de décadas, ou gravar raiz de confiança que não se troca em campo | Assinatura dupla (clássica + pós-quântica padronizada), com identificação de algoritmo, carimbo de tempo e plano de reassinatura | Assinatura de vida curta e trocável: clássica, com agilidade pronta para migrar (regra 45) |
| Conformidade exige algoritmo específico | Usar o permitido por regulamento, atrás da interface própria | Manter configuração por política, não por código |

> Nota (posição minoritária): a preferência por AES-GCM versus ChaCha20-Poly1305 versus construções de nonce estendido varia. Um guia de práticas recomenda nonce estendido aleatório e considera AES-GCM "marginal" com nonces aleatórios. Um guia de armazenamento criptográfico e a especificação de AEAD listam GCM/CCM como primeira escolha, com condição de unicidade garantida. Adote o que a biblioteca da plataforma oferece como padrão seguro e aplique as regras 10 a 13.

> Nota (posição minoritária): um guia de práticas desaconselha RSA e ECDSA e recomenda assinaturas determinísticas de curva de Edwards. Guias de armazenamento e de transporte aceitam RSA 2048+ e ECDSA com ressalvas. Para sistemas novos, adote a posição mais restrita. Para interoperabilidade (certificados públicos, hardware), aceite as demais pelos mecanismos padrão da biblioteca.

> Nota (posição minoritária): Esse mesmo guia recomenda, para transporte customizado, lista fixa de certificados autoassinados em vez de autoridades públicas. Entre serviços internos, vale quando a lista é pequena e controlada. Em escala, prefira autoridade interna com emissão automática e rotação.

## Checklist

**Ao planejar**

- [ ] Cada necessidade (sigilo, integridade, origem, não repúdio, acordo de chave) está mapeada para a primitiva da tabela de Conceitos.
- [ ] Nenhum algoritmo, modo ou protocolo é desenhado pela equipe.
- [ ] Estratégia de nonce escolhida e escrita (contador persistido ou aleatório com limite), com teto de mensagens por chave.
- [ ] Todo dado cifrado ou assinado carrega versão do formato, identificador de algoritmo e de chave.
- [ ] Contexto (finalidade, tenant, registro) definido como dados associados.
- [ ] Todo tráfego, inclusive interno, passa por canal autenticado e cifrado. Serviços sensíveis têm identidade mútua.
- [ ] Emissão, renovação e monitoramento de expiração de certificados são automatizados.
- [ ] Inventário de primitivas e plano de retirada existem. Dados de longa confidencialidade foram identificados para troca de chaves híbrida.
- [ ] Ciclo de vida das chaves delegado a [09-gestao-de-chaves-criptograficas](./09-gestao-de-chaves-criptograficas.md), senhas e tokens de autenticação a [identidade-e-acesso](../identidade-e-acesso/).
- [ ] Ameaças de adulteração, repetição e personificação cobertas na modelagem ([02-modelagem-de-ameacas](./02-modelagem-de-ameacas.md)).

**Ao revisar**

- [ ] Nenhuma cifra sem autenticação. Nenhum ECB, nenhum CBC/CTR sem MAC.
- [ ] Nenhum nonce fixo, derivado de relógio ou reiniciável. Nenhum risco de repetição por clone ou restauração.
- [ ] Comparações de MAC, etiqueta, token e resumo secreto usam função de tempo constante.
- [ ] Aleatoriedade de segurança vem do CSPRNG do sistema. Nenhum gerador estatístico, nenhum identificador "aleatório" assumido imprevisível.
- [ ] Nenhum MD5/SHA-1 em fins de segurança. Nenhum resumo simples para senha.
- [ ] Validação de certificado e de nome ativa em todo cliente (busca por flags de "ignorar verificação", validação de nome desligada, aceitar qualquer âncora).
- [ ] Versões de transporte e suítes seguem o perfil moderno. Sem compressão, sem renegociação insegura, sem 0-RTT para requisições com efeito.
- [ ] Entradas de MAC e assinatura são serializadas de forma canônica e inequívoca.
- [ ] Mesma chave não é usada para duas finalidades ou algoritmos.
- [ ] Erros de verificação falham fechado e não vazam a causa. Chaves ausentes de logs, erros e URLs.
- [ ] Há testes de rejeição (etiqueta alterada, certificado expirado, nome errado).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cifragem em modo sem autenticação (bloco encadeado, contador) sem MAC | Trocar por AEAD. Se legado, aplicar encrypt-then-MAC e migrar. |
| Mesmo IV/nonce constante, ou derivado de data/contador que reinicia | Nonce único por regra 11, chave nova se houve repetição. |
| Chave de cifragem igual à chave de MAC, ou chave usada em dois algoritmos | Derivar chaves independentes por finalidade com KDF e rótulo. |
| `if (etiqueta_recebida == etiqueta_calculada)` | Função de comparação em tempo constante. |
| Token de sessão ou reset gerado por gerador estatístico, hora ou contador | CSPRNG do sistema com 128 bits ou mais. |
| Cliente com "aceitar qualquer certificado" ou verificação de nome desligada | Remover. Instalar a autoridade interna no repositório de confiança do cliente. |
| Certificado autoassinado em produção sem lista fixa nem autoridade interna | Autoridade interna com emissão automática e rotação. |
| `hash(segredo + mensagem)` como "assinatura" | MAC padrão ou assinatura digital. |
| Cadeia de bytes concatenada sem delimitação antes de assinar ou autenticar | Serialização canônica com tamanhos ou campos nomeados. |
| Cabeçalho do token ou envelope controla qual algoritmo verificar (incluindo "nenhum") | Fixar algoritmo no servidor, lista fechada e curta. |
| Proteger parâmetros de URL "cifrando" sem autenticar | AEAD com contexto, ou melhor, não expor o dado. |
| Mensagem de erro distingue "preenchimento inválido" de "MAC inválido" | Resposta única e atraso/forma uniforme. |
| Criptografia própria "ofuscando" (XOR com chave fixa, Base64 como proteção) | Substituir por AEAD. Ofuscação não é cifragem. |
| Resumo simples ou cifragem reversível para senha | Ver [identidade-e-acesso](../identidade-e-acesso/). |
| RSA sem preenchimento seguro, ou ECDSA com nonce aleatório fraco | Preenchimento OAEP/PSS ou assinatura determinística. |
| Troca de chaves estática, sem efemeridade, em canal que carrega dado de longa vida | Chaves efêmeras, preferencialmente híbridas pós-quânticas. |
| Dado persistido sem identificador de algoritmo ou de chave | Envelope versionado, com migração gradual na leitura. |
| Algoritmos configurados em dezenas de pontos no código | Interface única, política central. |
| Certificado expirado derruba serviço periodicamente | Emissão automática, alerta de expiração, vida curta. |
| Proxy terminando TLS de serviço a serviço sem repassar identidade do cliente | Terminar no mesmo limite de confiança ou propagar identidade verificável. |
| Chave de assinatura e de cifragem em repositório, imagem ou variável de ambiente exposta | [10-gestao-de-segredos](./10-gestao-de-segredos.md) e [09-gestao-de-chaves-criptograficas](./09-gestao-de-chaves-criptograficas.md). |

## Exemplo agnóstico

Envelope de cifragem de campo, com agilidade e contexto (pseudocódigo).

```text
const ALGS = { 1: AEAD_256_NONCE_ESTENDIDO }   # conjunto fechado, escolhido por nós
const ALG_ATUAL = 1

function cifrar(chave_info, contexto, texto_claro):
    nonce = csprng_bytes(NONCE_BYTES[ALG_ATUAL])         # ou contador persistido
    ad = serializar_canonico(versao=1, alg=ALG_ATUAL,
                             chave_id=chave_info.id,
                             tenant=contexto.tenant,
                             registro=contexto.registro,
                             finalidade=contexto.finalidade)
    texto_cifrado_com_tag = AEAD.cifrar(chave_info.material, nonce, ad, texto_claro)
    return { versao: 1, alg: ALG_ATUAL, chave_id: chave_info.id,
             nonce: nonce, ct: texto_cifrado_com_tag }

function decifrar(provedor_chaves, contexto, envelope):
    se envelope.alg nao em ALGS: falhar_fechado("formato")
    chave = provedor_chaves.obter(envelope.chave_id)       # custódia: topico 09
    ad = serializar_canonico(versao=envelope.versao, alg=envelope.alg,
                             chave_id=envelope.chave_id,
                             tenant=contexto.tenant,        # vem do chamador, nao do envelope
                             registro=contexto.registro,
                             finalidade=contexto.finalidade)
    resultado = AEAD.decifrar(chave, envelope.nonce, ad, envelope.ct)
    se resultado == FALHA: falhar_fechado("invalido")        # mesma resposta para toda falha
    return resultado
```

Verificação de MAC de webhook com tempo constante.

```text
function verificar_webhook(segredo, corpo_bruto, tag_recebida, timestamp):
    esperado = MAC(segredo, serializar_canonico(timestamp, corpo_bruto))
    se nao comparar_tempo_constante(esperado, tag_recebida): rejeitar("invalido")
    se abs(agora() - timestamp) > JANELA: rejeitar("fora_da_janela")   # so limita por quanto tempo da para repetir
    evento = interpretar(corpo_bruto)                    # o id vem do corpo que o MAC cobre, nunca de cabecalho solto
    se evento.id ausente: rejeitar("invalido")

    em uma transacao:                                    # erro em qualquer passo desfaz tudo e rejeita; o emissor reenvia
        expira = maximo(timestamp + JANELA, agora() + PRAZO_DE_REENVIO_DO_EMISSOR) + folga
        se nao inserir_unico(emissor, evento.id, expira): retornar sucesso   # repeticao: sem novo efeito
        aplicar_efeito(evento)                           # ou gravar na fila de saida da mesma base
    retornar sucesso
```

A unicidade vem do identificador do evento, não da janela. O desenho completo está em [consumidores idempotentes e deduplicação](../mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md).

Cliente de serviço com validação completa e identidade mútua.

```text
canal = abrir_canal_seguro(
    destino        = "servico-b.interno",
    versao_minima  = TLS_1_3,
    ancoras        = [AUTORIDADE_INTERNA],       # nunca "aceitar qualquer"
    verificar_nome = verdadeiro,                  # nome do destino na SAN
    credencial     = certificado_de_curta_duracao(identidade="servico-a")
)
# autorizacao do chamador continua sendo checada por servico-b
```

## Referências

**Livros**

- Jean-Philippe Aumasson, *Serious Cryptography, 2nd Edition*, caps. 1 a 8 (cifragem, aleatoriedade, hash, MAC, AEAD), 11 e 12 (DH, curvas), 13 (TLS), 14 (quântico e pós-quântico) — https://nostarch.com/seriouscrypto — embasa: mapa de primitivas e erros de implementação por capítulo, ameaça quântica (aberto: sumário e descrição da editora; texto integral não aberto, regras confirmadas por RFC e guias abaixo).
- David Wong, *Real-World Cryptography*, partes sobre hash, assinaturas, HTTPS e pós-quântico, e capítulo "como escolher a ferramenta certa" — https://www.manning.com/books/real-world-cryptography — embasa: escolha da primitiva por problema, práticas ruins comuns, pós-quântico (aberto: página da editora com descrição de tópicos; texto integral não aberto, regras confirmadas por fontes abaixo).

**Artigos/papers**

- Bruce Schneier, "Memo to the Amateur Cipher Designer", Crypto-Gram, 15 out. 1998 — https://www.schneier.com/crypto-gram/archives/1998/1015.html — embasa: resistência de cifra provada por análise pública, não pela falha do autor em quebrá-la; cifras não publicadas costumam ser muito fracas.
- IETF, *RFC 5116: An Interface and Algorithms for Authenticated Encryption* — https://www.rfc-editor.org/rfc/rfc5116 — embasa: interface AEAD, unicidade de nonce, nonce de 12 octetos com campo fixo e contador, persistência do contador, risco de repetição em VM, consequências da reutilização em GCM e CCM.
- IETF, *RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3* — https://www.rfc-editor.org/rfc/rfc8446 — embasa: segredo antecipado obrigatório, remoção de suítes estáticas, compressão e renegociação, proteção contra rebaixamento, ausência de garantia de não repetição em 0-RTT, CertificateVerify na autenticação mútua (aberto: primeiros ~100 mil caracteres; esquema de chaves e limites de atualização não lidos).

**Blogs**

- Bruce Schneier, "Schneier's Law", blog, abr. 2011 — https://www.schneier.com/blog/archives/2011/04/schneiers_law.html — embasa: enunciado e origem da lei (observação de 1998, nome dado por Cory Doctorow em 2004; ideia anterior em Babbage e Kahn).
- Latacora, *Cryptographic Right Answers* — https://www.latacora.com/blog/cryptographic-right-answers/ — embasa: lista de escolhas por problema, nonce estendido, tamanho de chave, hash, MAC com comparação segura, aleatoriedade do sistema operacional, o que evitar, posições minoritárias das notas.
- Cloudflare, *The state of the post-quantum Internet (2025)* — https://blog.cloudflare.com/pq-2025/ — embasa: troca de chaves híbrida já implantada em larga escala, estado de assinaturas e certificados pós-quânticos, tamanho de certificados como obstáculo, conselho de inventário e automação de emissão.

**Sites/guias de referência**

- OWASP, *Cryptographic Storage Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html — embasa: AEAD, unicidade de IV, CSPRNG, cifragem híbrida, tamanhos mínimos, agilidade, pós-quântico e inventário.
- OWASP, *Transport Layer Security Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html — embasa: versões e suítes, certificados e curingas, autorização de emissão, HSTS, 0-RTT, autenticação mútua, fixação.
- NIST, *What Is Post-Quantum Cryptography?* — https://www.nist.gov/cybersecurity-and-privacy/what-post-quantum-cryptography — embasa: padrões publicados em 2024, "coletar agora, decifrar depois", prazos longos de migração, inventário.
- NIST, *IR 8547: Transition to Post-Quantum Cryptography Standards* (final, outubro de 2026) — https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf — embasa: assinaturas e trocas de chave clássicas depreciadas após 2030 e proibidas nos padrões do órgão após 2035, assinatura dupla e troca híbrida como medidas de transição (regras 45 e 46).
- IETF, *RFC 9881: Algorithm Identifiers for ML-DSA in X.509* — https://www.rfc-editor.org/info/rfc9881 — embasa: padrão de certificado com assinatura pós-quântica, de outubro de 2025.
- CA/Browser Forum, *Baseline Requirements for TLS Server Certificates*, seção 6.3.2 — https://github.com/cabforum/servercert/blob/main/docs/BR.md — embasa: teto de validade de 200, 100 e 47 dias e as datas de cada etapa (regra 34).
- BearSSL, *Constant-Time Crypto* — https://www.bearssl.org/constanttime.html — embasa: por que tempo constante importa, operações inseguras sobre segredos, comparação sem saída antecipada.
