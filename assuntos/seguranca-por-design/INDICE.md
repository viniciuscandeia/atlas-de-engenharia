---
assunto: "seguranca-por-design"
resumo: "Segurança como propriedade do design: princípios, ameaças, defesas por classe de ataque, criptografia e segredos, privilégio e dados, cadeia de suprimentos, processo, detecção, resposta, abuso, privacidade e conformidade."
quando_ler: "Ao desenhar ou revisar a segurança de qualquer sistema, definir requisitos de segurança, modelar ameaças, tratar entrada externa, uploads, saída de rede, chaves, segredos, dados sensíveis, esteira de entrega, trilha de auditoria, incidentes, fraude, privacidade ou conformidade."
---

# Segurança por design: índice para agentes

Leia primeiro as regras-núcleo. Abra o tópico indicado só quando a tarefa tocar o tema. Os tópicos trazem regras numeradas, tabela de decisões, checklist e antipadrões. Conteúdo é engenharia, não parecer jurídico.

## Regras-núcleo

1. DEVE negar por padrão, com configuração inicial restritiva, e definir o comportamento de falha de cada controle (negar ou isolar em ações que alteram dado ou concedem autoridade), porque falha aberta transforma erro em acesso. Ver [01](01-principios-de-design-seguro.md), [11](11-menor-privilegio-e-isolamento.md).
2. DEVE aplicar mediação completa: toda rota até o dado passa por um ponto único de decisão no componente que o detém, com validação e autorização no lado receptor de cada fronteira de confiança, porque o cliente e o chamador interno são forjáveis. Ver [01](01-principios-de-design-seguro.md), [02](02-modelagem-de-ameacas.md).
3. DEVE modelar ameaças por escrito (o que construímos, o que pode dar errado, o que faremos, fizemos bem) e repetir a cada mudança de fronteira, dado ou ator; toda ameaça recebe tratamento, dono e item rastreável, porque risco sem dono não é tratado. Ver [02](02-modelagem-de-ameacas.md).
4. DEVE escrever requisitos de segurança verificáveis (ator, ação, recurso, condição, teste) e mapear categorias de catálogos de risco a controle, dono e teste, porque lista de risco sozinha não é programa de segurança. Ver [01](01-principios-de-design-seguro.md), [03](03-owasp-top-ten-e-catalogos-de-riscos.md).
5. DEVE separar dado de código no canal: parametrizar consultas, usar API nativa em vez de shell, aceitar só lista de permissão, canonicalizar uma vez antes de validar e codificar a saída por contexto, porque injeção nasce de dado e código no mesmo canal. Ver [04](04-validacao-como-defesa-e-injecao.md), [05](05-seguranca-no-navegador.md).
6. DEVE autorizar no servidor por objeto, propriedade e função, de forma central e com negação por padrão; no navegador, tratar CORS e SOP como não substitutos de autorização e proteger toda mutação contra CSRF, porque o controle de acesso quebrado lidera as listas de risco. Ver [03](03-owasp-top-ten-e-catalogos-de-riscos.md), [05](05-seguranca-no-navegador.md).
7. DEVE restringir saída de rede: não aceitar URL completa, usar lista de permissão de destinos, validar o IP resolvido no conector, tratar redirecionamentos e negar saída por padrão em componente isolado, porque SSRF alcança metadados e serviços internos. Ver [06](06-ssrf-e-controle-de-saida.md).
8. DEVE tratar upload como entrada hostil: decidir o tipo pelo conteúdo, gerar o nome no servidor, gravar em quarentena fora da raiz servida, varrer e reprocessar em ambiente isolado e servir de origem separada com nosniff, porque nenhuma checagem isolada basta. Ver [07](07-seguranca-de-uploads.md).
9. DEVE cifrar com AEAD de biblioteca mantida, garantir unicidade de (chave, nonce), usar CSPRNG do sistema, comparar MAC em tempo constante e exigir TLS 1.3 com validação completa; EVITAR inventar algoritmo ou desligar verificação, porque cifra caseira ou sem autenticação quebra em silêncio. Ver [08](08-criptografia-aplicada.md).
10. DEVE usar cifragem em envelope com versão e identificador de chave em cada dado, rotação sem parada, versão antiga retida enquanto houver cópia de segurança sob ela e destruição com janela de espera, porque a chave é o ponto único que protege tudo. Ver [09](09-gestao-de-chaves-criptograficas.md).
11. DEVE manter código-fonte publicável sem expor credencial e preferir nenhum segredo (identidade de carga de trabalho), depois credencial efêmera, depois segredo estático em cofre; segredo exposto é segredo comprometido, revogue antes de limpar. Ver [10](10-gestao-de-segredos.md), [17](17-gestao-de-vulnerabilidades-e-resposta-a-incidentes.md).
12. DEVE dar a cada carga de trabalho identidade própria, credencial temporária e permissão convergente ao uso medido; acesso humano a produção sob demanda, com prazo e aprovação, porque privilégio permanente amplia o raio de impacto. Ver [11](11-menor-privilegio-e-isolamento.md).
13. DEVE escolher o nível de cifra em repouso pelo atacante (só cifra em nível de aplicação separa o dado do operador do banco), classificar dados antes de protegê-los e dar a cópias, réplicas, logs e ambientes de teste a sensibilidade da origem. Ver [12](12-seguranca-da-camada-de-dados.md), [19](19-privacidade-por-design.md).
14. DEVE fixar versão e hash de toda dependência, verificar proveniência assinada pela plataforma de construção antes de implantar e proteger repositório e esteira com revisão obrigatória e menor privilégio, porque a cadeia de entrega é superfície de ataque. Ver [13](13-seguranca-da-cadeia-de-suprimentos.md), [14](14-ciclo-de-desenvolvimento-seguro.md).
15. DEVERIA eliminar a classe de falha por construção (tipos seguros, API sem concatenação, linguagem com segurança de memória) antes de depender de detecção, e testar com técnicas de pontos cegos distintos, com teste de regressão para toda correção. Ver [14](14-ciclo-de-desenvolvimento-seguro.md), [15](15-testes-de-seguranca.md).
16. DEVE manter trilha de auditoria separada do registro operacional, enviada a destino somente de acréscimo, com integridade verificável e sem segredos; preparar contenção (revogação em massa, isolamento, rotação) antes do incidente, porque não se constrói capacidade durante a crise. Ver [16](16-trilha-de-auditoria-e-deteccao.md), [17](17-gestao-de-vulnerabilidades-e-resposta-a-incidentes.md).
17. DEVE tratar abuso como atacante econômico: valores do cliente são não confiáveis, limites por entidade, sinais em camadas, fricção adaptativa e respostas uniformes, porque abuso usa funcionalidade legítima. Ver [18](18-abuso-e-fraude.md).
18. DEVE tratar privacidade como análise própria (finalidade e base legal por dado, minimização, consentimento versionado) e conformidade como piso, com evidência saindo da engenharia, porque certificado não mede segurança. Ver [19](19-privacidade-por-design.md), [20](20-frameworks-de-conformidade.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|----|--------|--------|------------|
| 01 | [Princípios de design seguro](01-principios-de-design-seguro.md) | CIA, princípios de Saltzer e Schroeder, defesa em profundidade, falha segura, fronteira de confiança, TCB, superfície de ataque | Ao iniciar desenho, definir requisitos de segurança ou decidir entre segurança, usabilidade e custo |
| 02 | [Modelagem de ameaças](02-modelagem-de-ameacas.md) | Quatro perguntas, DFD, taxonomias, árvores de ataque, casos de abuso, tratamento e priorização | Ao desenhar ou mudar fronteira, dado ou ator; ao priorizar riscos |
| 03 | [OWASP Top 10 e catálogos de riscos](03-owasp-top-ten-e-catalogos-de-riscos.md) | Top 10:2025, API e Mobile Top 10, CWE Top 25, ASVS, limites das listas | Ao escolher catálogo pela superfície ou montar matriz de rastreabilidade |
| 04 | [Validação e injeção](04-validacao-como-defesa-e-injecao.md) | Parametrização, codificação, canonicalização, caminhos, desserialização, XXE, atribuição em massa, ReDoS, falhas de memória | Ao tratar qualquer entrada externa ou consultar, executar ou interpretar dado |
| 05 | [Segurança no navegador](05-seguranca-no-navegador.md) | SOP, CORS, XSS, CSP estrita, CSRF, cookies, cabeçalhos, clickjacking, terceiros, redirecionamento | Ao construir ou revisar aplicação web e APIs consumidas por navegador |
| 06 | [SSRF e controle de saída](06-ssrf-e-controle-de-saida.md) | Cliente seguro, lista de destinos, fixação de IP, metadados, proxy de saída | Ao buscar URL, integrar webhook ou controlar tráfego de saída |
| 07 | [Segurança de uploads](07-seguranca-de-uploads.md) | Tipo por conteúdo, quarentena, arquivos compactados, reprocessamento, entrega segura, envio direto assinado | Ao receber ou servir arquivo de usuário |
| 08 | [Criptografia aplicada](08-criptografia-aplicada.md) | Primitivas por problema, AEAD e nonce, KDF, aleatoriedade, TLS, mTLS, agilidade, pós-quântico | Ao proteger dado em trânsito ou repouso, ou escolher primitiva |
| 09 | [Gestão de chaves](09-gestao-de-chaves-criptograficas.md) | Ciclo de vida, envelope, rotação, HSM e KMS, BYOK, destruição criptográfica, backup | Ao desenhar hierarquia de chaves, rotação ou chave por cliente |
| 10 | [Gestão de segredos](10-gestao-de-segredos.md) | Cofre, segredos dinâmicos, identidade de carga, segredo inicial, rotação, vazamento, esteira | Ao entregar credenciais a serviços ou responder a vazamento |
| 11 | [Menor privilégio e isolamento](11-menor-privilegio-e-isolamento.md) | Identidades de máquina, acesso humano, confiança zero, representante confuso, sandbox, compartimentos | Ao definir permissões, acesso a produção ou isolamento de código não confiável |
| 12 | [Segurança da camada de dados](12-seguranca-da-camada-de-dados.md) | Classificação, níveis de cifra, contas, segurança por linha, mascaramento, busca cifrada, auditoria de acesso | Ao proteger banco, réplicas, ambientes inferiores ou dado restrito |
| 13 | [Cadeia de suprimentos](13-seguranca-da-cadeia-de-suprimentos.md) | Fixação e hash, confusão de nomes, SBOM, proveniência, construção hermética, esteira, política de implantação | Ao escolher dependências, montar esteira ou verificar artefatos |
| 14 | [Ciclo de desenvolvimento seguro](14-ciclo-de-desenvolvimento-seguro.md) | Atividades por fase, revisão, caminho pavimentado, campeões, portões, exceções, maturidade e métricas | Ao instituir ou revisar o processo de segurança do time |
| 15 | [Testes de segurança](15-testes-de-seguranca.md) | Análise estática, composição, segredos, DAST, fuzzing, regressão, pentest, red team, recompensa, triagem | Ao planejar cobertura de teste ou contratar teste ofensivo |
| 16 | [Trilha de auditoria e detecção](16-trilha-de-auditoria-e-deteccao.md) | Eventos, integridade, separação, tempo, auditoria administrativa, detecções mínimas, iscas, uso forense | Ao definir o que registrar, proteger registros ou criar detecções |
| 17 | [Vulnerabilidades e resposta a incidentes](17-gestao-de-vulnerabilidades-e-resposta-a-incidentes.md) | Priorização por risco, prazos, divulgação coordenada, preparação, contenção, evidência, recuperação, notificação | Ao tratar vulnerabilidade, preparar capacidade de contenção ou conduzir incidente |
| 18 | [Abuso e fraude](18-abuso-e-fraude.md) | Categorias de abuso, sinais em camadas, fricção adaptativa, regras e pontuação, lógica de negócio, teste de cartões | Ao proteger fluxos contra automação, fraude e uso indevido |
| 19 | [Privacidade por design](19-privacidade-por-design.md) | Estratégias de privacidade, minimização, finalidade, consentimento, avaliação de impacto, LINDDUN, terceiros | Ao coletar, armazenar ou compartilhar dado pessoal |
| 20 | [Frameworks de conformidade](20-frameworks-de-conformidade.md) | Famílias de frameworks, mapeamento por controles comuns, redução de escopo, evidência contínua, auditoria | Ao atender exigência regulatória ou contratual |

## Ordem de leitura sugerida

- Sistema novo: 01, 02, 03, depois 11, 12 e 08. Em seguida o tema da superfície (04 e 05 para web, 06 e 07 se houver busca de URL ou upload) e, por fim, 16.
- Revisão de arquitetura existente: 01, 02, 11, 12, 16, 17.
- Aplicação web ou API pública: 03, 04, 05, 18, 15.
- Entrada de dados externa (formulário, arquivo, integração): 04, 07, 06, 12.
- Chaves, segredos e cifra: 08, 09, 10, 12.
- Esteira de entrega e dependências: 13, 14, 10, 15.
- Incidente ou vazamento em curso: 17, 10, 09, 16.
- Dado pessoal ou exigência de certificação: 19, 12, 20, 16.
- Fraude, bots, abuso de funcionalidade: 18, 04, 16.
- Instituir programa de segurança no time: 14, 02, 15, 20.

## Bibliografia essencial

- Saltzer e Schroeder, The Protection of Information in Computer Systems: https://web.mit.edu/Saltzer/www/publications/protection/Basic.html (tópicos 01, 11)
- Adkins et al., Building Secure and Reliable Systems, leitura online gratuita: https://sre.google/books/building-secure-reliable-systems/ (tópicos 01, 10, 11, 13, 14, 16, 17, 20)
- Shostack, Threat Modeling: Designing for Security: https://adam.shostack.org/books/threat-modeling-book/supplemental (tópico 02)
- Anderson, Security Engineering: https://www.cl.cam.ac.uk/~rja14/book.html (tópicos 02, 12, 18, 20)
- Zalewski, The Tangled Web: https://nostarch.com/tangledweb (tópicos 05, 07)
- OWASP Cheat Sheet Series: https://cheatsheetseries.owasp.org/ (tópicos 01 a 18)
- OWASP Top 10:2025: https://top10.owasp.org/2025/0x00_2025-Introduction (tópico 03)
- OWASP ASVS: https://asvs.owasp.org/ (tópicos 01, 03, 07, 14, 15)
- CWE Top 25 e metodologia: https://cwe.mitre.org/top25/ (tópicos 03, 04)
- PortSwigger Web Security Academy: https://portswigger.net/web-security/all-topics (tópicos 03 a 07)
- Schneier, Attack Trees: https://www.schneier.com/academic/archives/1999/12/attack_trees.html (tópico 02)
- Crosby e Wallach, Efficient Data Structures for Tamper-Evident Logging: https://www.usenix.org/legacy/event/sec09/tech/full_papers/crosby.pdf (tópico 16)
- NIST SP 800-207, Zero Trust Architecture: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-207.pdf (tópico 11)
- NIST SP 800-53 r5: https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final (tópico 20)
- NIST SP 800-57 e SP 800-218: https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final e https://csrc.nist.gov/pubs/sp/800/218/final (tópicos 09, 13, 14)
- SLSA v1.2, trilhas de construção e de fonte e proveniência: https://slsa.dev/spec/v1.2/ (tópico 13)
- RFC 5116 (AEAD) e RFC 8446 (TLS 1.3): https://www.rfc-editor.org/rfc/rfc5116 e https://www.rfc-editor.org/rfc/rfc8446 (tópico 08)
- Latacora, Cryptographic Right Answers: https://www.latacora.com/blog/cryptographic-right-answers/ (tópico 08)
- Hoepman, Privacy Design Strategies: https://ar5iv.arxiv.org/html/1210.6621 (tópico 19)
- CERT Guide to Coordinated Vulnerability Disclosure: https://certcc.github.io/CERT-Guide-to-CVD/ (tópico 17)
- OWASP SAMM: https://owaspsamm.org/model/ (tópico 14)
- Fuzzing Book: https://www.fuzzingbook.org/ (tópico 15)
- Registro completo de fontes: [_pesquisa/fontes/seguranca-por-design.md](../../_pesquisa/fontes/seguranca-por-design.md)
