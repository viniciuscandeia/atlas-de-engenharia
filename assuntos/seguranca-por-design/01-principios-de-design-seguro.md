---
assunto: seguranca-por-design
topico: principios-de-design-seguro
resumo: "Princípios clássicos de design seguro (tríade CIA, defesa em profundidade, padrões seguros, falha segura, mediação completa, economia de mecanismo, design aberto, superfície de ataque, fronteiras de confiança) e como convertê-los em requisitos verificáveis."
quando_ler: "ao iniciar o desenho de qualquer sistema, ao definir requisitos não funcionais de segurança, ao revisar uma arquitetura ou ao decidir entre segurança, usabilidade e custo"
relacionados: [seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/03-owasp-top-ten-e-catalogos-de-riscos, seguranca-por-design/11-menor-privilegio-e-isolamento, seguranca-por-design/14-ciclo-de-desenvolvimento-seguro, seguranca-por-design/15-testes-de-seguranca, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, seguranca-por-design/19-privacidade-por-design, identidade-e-acesso, resiliencia-e-tolerancia-a-falhas, erros-e-validacao]
---
# Princípios de design seguro

## Conceitos

**Segurança é propriedade do design.** Controles adicionados depois (filtros, regras de borda, varreduras) reduzem risco, mas não corrigem um desenho em que a fronteira está no lugar errado, o dado sensível circula demais ou um componente confia em quem não deveria. Decisões estruturais (quem fala com quem, onde o dado vive, o que roda com qual autoridade) definem o teto de segurança do sistema; o código só pode chegar até esse teto.

**Tríade CIA.** Toda violação de segurança cai em uma de três categorias (Saltzer e Schroeder as formulam como liberação, modificação e negação de uso não autorizadas):

- **Confidencialidade**: só quem tem direito lê a informação (inclui inferência por padrão de uso, tamanho, tempo).
- **Integridade**: só quem tem direito altera, e alteração indevida é detectável. Não exige que o atacante veja o dado: basta poder escrevê-lo.
- **Disponibilidade**: usuários autorizados conseguem usar o sistema. Segurança e confiabilidade se sobrepõem: um ataque de negação de serviço é falha de segurança e de resiliência ao mesmo tempo.

Cada requisito de segurança deve dizer qual propriedade protege. Os três pesos variam por ativo (um registro de auditoria pesa integridade; um catálogo público pesa disponibilidade).

**Os princípios clássicos e o que cada um previne.**

| Princípio | Definição operacional | Previne |
|---|---|---|
| Economia de mecanismo | Mecanismo de proteção pequeno e simples, inspecionável | Falhas ocultas que não aparecem no uso normal e só em revisão |
| Padrões seguros por omissão (fail-safe defaults) | Acesso baseado em permissão explícita; default é negar; configuração inicial é a mais restritiva | Exposição por esquecimento; erro de configuração que abre em vez de fechar |
| Mediação completa | Toda tentativa de acesso a todo objeto é verificada, inclusive em inicialização, recuperação, rotinas administrativas e caminhos alternativos | Bypass por rota não protegida; autorização obsoleta em cache |
| Design aberto | Segurança não depende do sigilo do desenho, só de segredos pequenos e trocáveis (chaves, credenciais) | Colapso total quando o desenho vaza; impossibilidade de revisão externa |
| Separação de privilégio | Duas ou mais condições independentes para ação sensível | Ponto único de engano, erro ou abuso |
| Menor privilégio | Cada ator só com a autoridade necessária à tarefa (detalhe em [menor privilégio e isolamento](./11-menor-privilegio-e-isolamento.md)) | Dano amplo por erro ou comprometimento |
| Menor mecanismo comum | Minimizar o que é compartilhado entre usuários ou tenants, pois todo compartilhamento é canal potencial | Vazamento lateral por recurso compartilhado |
| Aceitabilidade psicológica | Interface torna o caminho seguro o mais fácil e coerente com o modelo mental do usuário | Contorno do controle por usuários e desenvolvedores |
| Fator de trabalho | Comparar o custo de quebrar o mecanismo com os recursos do atacante realista | Gastar esforço em controle que o atacante contorna barato |
| Registro de comprometimento | Detectar de forma confiável pode substituir prevenção total (ver [trilha de auditoria e detecção](./16-trilha-de-auditoria-e-deteccao.md)) | Violação silenciosa e prolongada |

**Design aberto tem dois nomes clássicos.** O princípio de Kerckhoffs (1883) diz que um sistema não deve exigir sigilo e pode cair nas mãos do inimigo sem prejuízo grave: a segurança repousa só na chave. Shannon o reformulou como "o inimigo conhece o sistema": projete supondo que o atacante terá pleno conhecimento do desenho. Não obriga a publicar o desenho, apenas a projetá-lo como se fosse público.

**Princípios modernos que complementam os clássicos.**

- **Defesa em profundidade**: camadas independentes, de modo que a falha de uma não entregue o ativo. "Independente" significa modo de falha diferente: duas camadas que dependem do mesmo segredo, do mesmo componente ou da mesma suposição são uma só.
- **Falha segura**: quando um controle falha, indisponibiliza-se ou recebe entrada inesperada, o sistema cai em estado que protege o ativo (negar, isolar, parar a operação sensível), não em estado aberto. Distinguir de disponibilidade: em controle de acesso, falha segura é negar; em controle que protege vidas ou continuidade crítica, pode ser permitir degradado. A escolha é decisão explícita por ativo.
- **Redução da superfície de ataque**: superfície é o conjunto de pontos por onde dados e comandos entram e saem, mais os dados valiosos e o código que os protege. Menos pontos, menos funcionalidades ligadas, menos dados guardados, menos papéis de usuário: menos coisas a defender.
- **Fronteira de confiança**: linha onde muda o nível de confiança ou de autoridade entre dois componentes, atores ou zonas. Tudo que cruza a fronteira é suspeito até ser validado e autorizado no lado receptor.
- **Base de computação confiável (TCB)**: conjunto de componentes cuja falha viola a política de segurança. Mantê-la pequena. A fronteira de segurança é a interface entre a TCB e o resto.
- **Compreensibilidade**: complexidade não gerenciada é a principal ameaça. Sistema que ninguém raciocina por inteiro não pode ser revisado nem protegido; invariantes devem ser verificáveis por composição de componentes.
- **Seguro por construção**: APIs e frameworks internos removem a escolha insegura (ex.: o contexto de saída é escapado automaticamente; a biblioteca criptográfica não aceita reuso de nonce). Segurança que depende de cada desenvolvedor lembrar de algo falha em escala.
- **Seguro por padrão e dono do resultado**: o fabricante assume a responsabilidade pelo resultado de segurança do cliente, entrega configuração segura sem custo extra de ativação e é transparente sobre falhas. Autenticação forte, registro e isolamento vêm ligados, não como opcional pago.

**O que fronteira de confiança significa na prática.** Fronteira existe sempre que muda ao menos um destes: identidade do ator, dono do componente, nível de privilégio de execução, rede, processo ou máquina, dono do dado, regime legal. Exemplos genéricos: navegador do usuário ↔ servidor de borda; servidor de borda ↔ serviço interno; serviço ↔ banco de dados; aplicação ↔ API de terceiro; código próprio ↔ biblioteca de terceiro; ambiente de produção ↔ ambiente de desenvolvimento; tenant A ↔ tenant B; processo de usuário comum ↔ processo administrativo. Encapsulamento dentro de uma linguagem (campo privado) **não** é fronteira de segurança contra código malicioso no mesmo processo.

**Requisito de segurança verificável.** Frase que um revisor ou teste responde com sim/não. Estrutura: **ator + ação + recurso + condição + propriedade protegida + forma de verificação**. Catálogos de requisitos de verificação agrupam requisitos por capítulo e por **nível de verificação** (rigor crescente: básico para qualquer sistema, padrão para sistemas com dados sensíveis, avançado para sistemas críticos). O nível é escolhido por classificação de risco do ativo, não por preferência.

**Segurança pesa contra usabilidade e custo.** Não existe segurança máxima gratuita: cada controle custa atrito, latência, operação e dinheiro. O trabalho é alocar custo onde o risco é maior (impacto × probabilidade × facilidade do ataque) e documentar o risco residual aceito.

## Regras

1. **DEVE** tratar segurança como requisito de arquitetura desde a fase de desenho, com dono e critério de aceite. Porque: falhas estruturais não são corrigíveis por controle posterior sem reescrever.
2. **DEVE** classificar cada ativo (dado, função, credencial) em confidencialidade, integridade e disponibilidade antes de escolher controles. Porque: sem classificação não há como justificar nível de rigor nem custo.
3. **DEVE** desenhar o diagrama de fluxo de dados com as fronteiras de confiança marcadas e validar e autorizar tudo que as cruza no lado receptor. Porque: confiança implícita entre componentes é a causa mais comum de movimentação lateral.
4. **DEVE** adotar **negar por padrão**: nenhum acesso sem concessão explícita; recurso novo nasce inacessível. Porque: erro de omissão deve falhar fechado e ser notado rápido, não abrir silenciosamente.
5. **DEVE** entregar a configuração inicial mais restritiva que ainda deixa o sistema funcional (portas, contas, funcionalidades, permissões, registro ligado, credencial inicial única ou forçada a troca). Porque: a maioria dos operadores nunca altera o default.
6. **DEVE** definir, para cada controle de segurança, o comportamento quando ele próprio falha (indisponível, tempo esgotado, resposta malformada) e esse comportamento deve ser negar ou isolar para ações que alteram dado ou concedem autoridade. Porque: falha aberta transforma instabilidade em brecha.
7. **DEVE** aplicar mediação completa: toda rota para o recurso (API, tarefa em segundo plano, importação, console administrativo, ferramenta de suporte, restauração de backup, evento assíncrono) passa pelo mesmo ponto de decisão de autorização, no servidor ou no componente que detém o dado. Porque: o atacante usa a rota que ninguém protegeu.
8. **DEVE** centralizar decisões de segurança em um único mecanismo pequeno e reutilizável, em vez de repetir verificações em cada ponto. Porque: economia de mecanismo torna a revisão tratável e evita divergência.
9. **DEVE** invalidar ou expirar decisões de autorização em cache quando permissões mudam. Porque: mediação completa vale também para decisões antigas.
10. **DEVE** basear segurança em segredos pequenos e substituíveis (chaves, credenciais), nunca no sigilo do desenho, do algoritmo ou de URLs "escondidas". Porque: desenho vaza; segredo trocado restaura a proteção. Teste: se o desenho inteiro vazar, só a troca de chaves e credenciais deve restaurar a segurança (princípio de Kerckhoffs; máxima de Shannon).
11. **DEVE** usar mecanismos criptográficos e de segurança padronizados e revisados publicamente em vez de inventar os próprios. Porque: design aberto significa revisão por muitos olhos; ver [criptografia aplicada](./08-criptografia-aplicada.md).
12. **DEVE** exigir duas condições independentes (aprovação de segunda pessoa, segundo fator, duas chaves) para ações de alto impacto e irreversíveis. Porque: um único engano ou abuso de confiança não deve bastar.
13. **DEVE** inventariar a superfície de ataque (pontos de entrada e saída por tipo, papéis que acessam, dados valiosos) e revisá-la a cada mudança relevante. Porque: não se defende o que não se enumera.
14. **DEVE** desligar ou remover funcionalidades, interfaces, contas, versões antigas, código morto, dados e cópias que não são necessários. Porque: o que não existe não é explorado.
15. **DEVE** minimizar a coleta e a retenção de dados sensíveis. Porque: dado não guardado não vaza; ver [privacidade por design](./19-privacidade-por-design.md).
16. **DEVE** escrever cada requisito de segurança em forma verificável (ator, ação, recurso, condição, teste) e mapeá-lo a um nível de verificação adotado pelo projeto. Porque: requisito não verificável vira intenção.
17. **DEVE** registrar decisão e risco residual quando abrir mão de um princípio por usabilidade, prazo ou custo, com dono e data de revisão. Porque: exceção silenciosa vira padrão.
18. **DEVERIA** compor camadas de defesa com modos de falha independentes (validação na borda, autorização no serviço, restrição no armazenamento, isolamento de execução, detecção). Porque: uma camada vai falhar; o ativo não pode depender só dela.
19. **DEVERIA** manter a TCB pequena: isolar dados e funções sensíveis em componentes menores, com interface estreita e tipada, separados dos componentes de grande superfície. Porque: o comprometimento de um componente exposto não alcança o que ele não vê.
20. **DEVERIA** oferecer APIs internas seguras por construção (escape automático por contexto, consulta parametrizada, tipos que distinguem dado confiável de não confiável) e proibir o acesso cru às primitivas inseguras. Porque: o caminho fácil deve ser o seguro.
21. **DEVERIA** compartilhar o mínimo entre usuários e tenants (processos, caches, filas, credenciais, chaves). Porque: todo recurso compartilhado é canal potencial de vazamento.
22. **DEVERIA** estimar o fator de trabalho do atacante realista antes de investir em um controle e comparar com o custo do controle. Porque: evita controle caro contra ataque improvável e controle barato contra ataque trivial.
23. **DEVERIA** combinar prevenção com detecção e resposta para ativos em que prevenção total é inviável. Porque: registro de comprometimento reduz o dano de uma violação que ocorreu.
24. **DEVERIA** projetar controles que o usuário e o operador usam corretamente sem treinamento (mensagens claras, defaults corretos, o caminho seguro é o de menor esforço). Porque: controle contornado não protege.
25. **EVITAR** confiar em rede interna, origem do chamador ou "somos nós que chamamos" como substituto de autenticação e autorização. Porque: o perímetro cai e o interno também é fronteira.
26. **EVITAR** segurança por obscuridade como única camada (URL não listada, campo oculto, ofuscação, porta incomum). Porque: violação trivial por quem descobre.
27. **EVITAR** lógica de segurança só no cliente. Porque: o cliente está sob controle do atacante; ele é conveniência, não fronteira.
28. **EVITAR** exceção global de bypass (modo de depuração, usuário mestre, chave de manutenção, flag que desliga a verificação) em artefato de produção. Porque: o atalho de desenvolvedor é o ponto de entrada do atacante.
29. **EVITAR** mensagens de erro e telas de falha que revelam desenho interno, versão, estrutura de dados ou existência de recurso. Porque: reconhecimento facilita o ataque seguinte.
30. **EVITAR** adicionar controle novo para compensar defeito de desenho sem corrigir a causa estrutural. Porque: acumula complexidade e superfície.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Precisa decidir o que proteger primeiro | Classifique ativos por CIA e impacto; proteja primeiro o de maior impacto e maior exposição | Não escolha por familiaridade do time com a ferramenta |
| Dois componentes têm donos, privilégios ou redes diferentes | Trate como fronteira de confiança: autentique, autorize e valide no lado receptor | Se são o mesmo processo e mesma autoridade, dispense a verificação interna, mas não presuma que é fronteira de segurança |
| O controle de segurança está indisponível | Negue a ação que altera dado ou concede autoridade; registre | Para ação somente leitura de dado público ou de continuidade crítica, permitir degradado, decisão explícita e documentada |
| Configuração tem opção segura e opção conveniente | Default seguro; conveniência é opt-in explícito e auditado | Se o opt-in é inevitável, exija confirmação e registre quem optou |
| Mesma verificação aparece em vários lugares | Centralize em um ponto de decisão reutilizável | Se a latência impede, replique a decisão com o mesmo componente e invalidação sincronizada |
| Ação é irreversível ou de alto impacto | Separação de privilégio: duas condições independentes | Se o volume torna impraticável, use limite de valor, atraso e detecção |
| Funcionalidade nova aumenta superfície | Exija justificativa, dono e plano de revisão; desligada por padrão | Se é crítica, isole em componente separado e monitore |
| Controle forte degrada muito a usabilidade | Mantenha o controle e reduza o atrito (autenticação adaptativa, defaults inteligentes, fluxo guiado) | Se o atrito persiste, registre o risco residual aceito e adicione controle compensatório de detecção |
| Escolher nível de verificação | Nível básico para todo sistema; padrão para dados sensíveis ou de usuários; avançado para dano grave ou regulado | Se o sistema mistura ativos, aplique nível por componente em vez de um único nível |
| Desenho depende de algoritmo ou formato "secreto" | Substitua por mecanismo padronizado com segredo curto e rotacionável | Se for legado, trate como dívida com prazo e proteja por camada adicional |
| Dois controles parecem redundantes | Verifique se os modos de falha são independentes; se sim, é defesa em profundidade; se não, é duplicação | Elimine a duplicação e invista em camada realmente independente |

> Nota (posição minoritária): parte da literatura considera a defesa em profundidade excessiva um risco de complexidade e falsa sensação de segurança (cada camada aumenta a superfície e a carga operacional), e prefere poucos controles fortes, bem compreendidos. A posição dominante mantém camadas, mas exige que cada uma seja independente e compreensível; adote o meio-termo da regra 18 junto com a economia de mecanismo da regra 8.

> Nota (terminologia): alguns textos distinguem "fail-safe" (preserva segurança física) e "fail-secure" (preserva a trava). Aqui "falha segura" significa: o estado de falha protege o ativo que a política declara prioritário, o que pode ser negar (confidencialidade) ou manter operando de forma degradada (disponibilidade crítica). Decida por ativo.

## Checklist

**Ao planejar**

- [ ] Ativos listados e classificados em confidencialidade, integridade e disponibilidade.
- [ ] Diagrama de fluxo de dados com fronteiras de confiança marcadas e donos de cada zona.
- [ ] Atores realistas e papéis extremos identificados (anônimo e administrador privilegiado).
- [ ] Pontos de entrada e saída inventariados por tipo; dados valiosos localizados.
- [ ] Comportamento de falha definido para cada controle (negar, isolar ou degradar, com justificativa).
- [ ] Política de default: negar por padrão; configuração inicial restritiva; sem credencial padrão compartilhada.
- [ ] Ponto único de decisão de autorização e rotas alternativas mapeadas (tarefas, importações, suporte, restauração).
- [ ] Requisitos de segurança escritos em forma verificável e ligados a um nível de verificação.
- [ ] Funcionalidades e dados desnecessários cortados do escopo.
- [ ] Decisões de troca entre segurança, usabilidade e custo registradas com risco residual e dono.
- [ ] Ações de alto impacto com separação de privilégio ou equivalente.

**Ao revisar**

- [ ] Cada travessia de fronteira valida entrada e autoriza no lado receptor.
- [ ] Nenhuma rota alcança o recurso sem passar pelo ponto de decisão (testar com requisição direta, outro papel, outro tenant, tarefa em segundo plano).
- [ ] Falha, tempo esgotado e resposta malformada do controle resultam em negar ou isolar (teste de injeção de falha).
- [ ] Defaults de produção verificados: nada aberto, nada de conta ou modo de depuração, registro ligado.
- [ ] Nenhuma segurança depende de sigilo de desenho, URL escondida ou verificação só no cliente.
- [ ] Camadas de defesa têm modos de falha independentes.
- [ ] Superfície de ataque comparada com a versão anterior; novos pontos justificados.
- [ ] Dados guardados e retidos são os mínimos necessários; cópias e versões antigas removidas.
- [ ] Cada requisito verificável tem teste, revisão ou evidência associada.
- [ ] Mensagens de erro não revelam estrutura interna.
- [ ] Exceções aos princípios estão registradas, com prazo de revisão.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Segurança entra na última sprint" ou em uma revisão pré-lançamento | Requisitos e fronteiras no desenho; verificação contínua (ver [ciclo de desenvolvimento seguro](./14-ciclo-de-desenvolvimento-seguro.md)) |
| Serviços internos aceitam qualquer chamada vinda da rede interna | Autenticar e autorizar cada chamada; tratar a rede interna como não confiável |
| Autorização verificada na interface e não na API ou no dado | Verificar no componente que detém o dado; a interface só reflete |
| Cada endpoint implementa a própria checagem de permissão, com variações | Ponto único de decisão; framework que recusa endpoint sem política |
| Lista de permissão vazia significa "liberado" | Vazio significa negar; liberação sempre explícita |
| Erro no serviço de autorização resulta em acesso permitido | Falha fechada para ações sensíveis; alerta ao operador |
| Modo de depuração, usuário mestre ou flag de bypass presente em produção | Remover do artefato; separar por build, não por configuração |
| Segredo embutido no código, imagem ou cliente | Segredos fora do artefato, rotacionáveis (ver [gestão de segredos](./10-gestao-de-segredos.md)) |
| Identificadores sequenciais ou URLs "difíceis de adivinhar" como único controle | Autorizar o acesso ao objeto; o identificador não é credencial |
| Algoritmo ou protocolo proprietário "para ninguém conseguir quebrar" | Primitivas padronizadas e revisadas; segredo só na chave |
| Uma única conta administrativa compartilhada, sem segundo fator nem registro | Contas nominais, separação de privilégio, trilha de auditoria |
| Componente exposto à internet tem acesso direto a todos os dados | Isolar dados sensíveis atrás de interface estreita; reduzir a TCB |
| Várias camadas dependem do mesmo segredo ou do mesmo componente | Camadas independentes; tratar como uma só até separar |
| Todo recurso compartilhado entre tenants sem isolamento lógico testado | Reduzir mecanismo comum; testes de isolamento entre tenants |
| Funcionalidades ativadas "por precaução", contas de teste e versões antigas no ar | Desligar e remover; inventário de superfície a cada release |
| Mensagem de erro com pilha, versão ou consulta | Mensagem genérica ao usuário, detalhe no registro interno |
| Requisito "o sistema deve ser seguro" | Reescrever em forma verificável (ator, ação, recurso, condição, teste) |
| Controle forte tão incômodo que usuários e desenvolvedores o contornam | Reduzir atrito sem remover a garantia; defaults e fluxos guiados |
| Tentativa de corrigir falha de desenho adicionando um filtro de borda | Corrigir a causa estrutural; o filtro fica como camada adicional |
| Aceite de risco sem dono, sem data, sem registro | Registrar decisão, dono, risco residual e revisão |

## Exemplo agnóstico

Requisitos verificáveis derivados dos princípios (formato ator, ação, recurso, condição, verificação):

```
REQ-ACC-01  (mediação completa, negar por padrão, CIA: confidencialidade e integridade)
  Ator: qualquer chamador de API, tarefa em segundo plano ou ferramenta de suporte
  Ação: ler ou alterar um pedido
  Condição: só se existir concessão explícita para (ator, ação, pedido) no ponto único de decisão
  Padrão: sem concessão => NEGAR
  Verificação: teste automatizado percorre todas as rotas que alcançam "pedido"
               com ator sem concessão e espera NEGAR; revisão confirma que
               não há rota fora do ponto de decisão. Nível: padrão.

REQ-FAL-01  (falha segura)
  Se o serviço de decisão não responde em 200 ms ou responde malformado:
    ação que altera dado ou concede autoridade => NEGAR e registrar evento
    leitura de dado classificado "público"     => PERMITIR (degradado) e alertar
  Verificação: teste de injeção de falha no serviço de decisão para cada classe de ação.

REQ-SUP-01  (superfície de ataque)
  Toda interface nova nasce desligada em produção, com dono e justificativa;
  inventário de pontos de entrada é comparado na revisão de cada release.
  Verificação: diferença do inventário anexada ao registro de mudança.
```

Pseudocódigo de ponto único de decisão com falha fechada:

```
function decidir(ator, acao, recurso):
    try:
        concessoes = obterConcessoes(ator, tempoMax = 200ms)
    except (Tempo esgotado, ErroDeComunicacao, RespostaInvalida):
        registrarEventoSeguranca("decisao_indisponivel", ator, acao, recurso)
        // classeLocal não depende do serviço que caiu; erro ou recurso sem classe devolve DESCONHECIDA
        return classeLocal(recurso) == PUBLICO and acao == LER ? PERMITIR_DEGRADADO : NEGAR
    if (acao, recurso) in concessoes:
        return PERMITIR
    return NEGAR                      // padrão: sem concessão explícita

function tratarRequisicao(req):
    ator = autenticar(req)            // fronteira: nada vem confiável
    entrada = validar(req)            // validação no lado receptor
    d = decidir(ator, entrada.acao, entrada.recurso)   // decide sobre o mesmo valor que será executado
    if d not in (PERMITIR, PERMITIR_DEGRADADO):
        registrarEventoSeguranca("negado", ator, entrada.acao, entrada.recurso)
        return erroGenerico(403)      // sem revelar estrutura interna
    if d == PERMITIR_DEGRADADO:
        alertarOperador("leitura pública sem serviço de decisão", entrada.recurso)
    return executar(entrada)
```

Modelo de fronteiras (texto):

```
[Cliente não confiável] --F1--> [Borda] --F2--> [Serviço de aplicação] --F3--> [Armazenamento]
                                                     |
                                                     F4--> [API de terceiro]
F1: autenticar, validar, limitar taxa      F2: reautenticar a chamada, autorizar
F3: credencial própria do serviço, mínimo de acesso, dado sensível cifrado
F4: tratar resposta como entrada não confiável; falha do terceiro não abre acesso
```

## Referências

**Livros**

- Ross Anderson, *Security Engineering*, 3ª ed., caps. 1 e 8 (conceitos de política, ameaça e design de proteção) (não aberto: citado por conhecimento consolidado; a regra de que segurança é custo versus risco e de que a política precede o mecanismo é confirmada por Saltzer e Schroeder e pelo livro do Google abaixo) — https://www.cl.cam.ac.uk/~rja14/book.html (URL não aberta) — embasa: pesar segurança contra custo, decisão por risco.
- Heather Adkins, Betsy Beyer, Paul Blankinship, Piotr Lewandowski, Ana Oprea e Adam Stubblefield, *Building Secure and Reliable Systems*, caps. 4 a 9 (trade-offs, menor privilégio, compreensibilidade, resiliência, recuperação) — https://google.github.io/building-secure-and-reliable-systems/raw/toc.html e https://google.github.io/building-secure-and-reliable-systems/raw/ch06.html — embasa: compreensibilidade, TCB e fronteira de segurança, fronteira de confiança, APIs seguras por construção, usabilidade versus segurança. Livro de leitura online gratuita pelo editor; página de apresentação em https://sre.google/books/building-secure-reliable-systems/.
- Dan Bergh Johnsson, Daniel Deogun e Daniel Sawano, *Secure by Design* (não aberto: citado por conhecimento consolidado; cap. 1 e 2, segurança por modelagem de domínio e tipos) — embasa: ideia de design que torna o estado inseguro irrepresentável (regra 20), confirmada pelo exemplo de API segura por construção do livro do Google.

**Artigos/papers**

- Auguste Kerckhoffs, *La cryptographie militaire*, Journal des sciences militaires, jan. e fev. de 1883, conforme apresentado por Fabien Petitcolas — https://www.petitcolas.net/kerckhoffs/ — embasa: o inimigo pode conhecer o método, a segurança deve repousar na chave; a exigência é projetar como se o método fosse público, não publicá-lo.
- Jerome H. Saltzer e Michael D. Schroeder, *The Protection of Information in Computer Systems*, Proceedings of the IEEE, 1975 — https://web.mit.edu/Saltzer/www/publications/protection/ e https://web.mit.edu/Saltzer/www/publications/protection/Basic.html — embasa: categorias de violação (liberação, modificação, negação de uso), oito princípios, fator de trabalho, registro de comprometimento.

**Blogs**

- (nenhum aberto)

**Sites/guias de referência**

- Verbete "Kerckhoffs's principle" — https://en.wikipedia.org/wiki/Kerckhoffs%27s_principle — embasa: enunciado do princípio (1883, segunda de seis regras) e a máxima de Shannon ("o inimigo conhece o sistema", artigo de 1949 citado pelo verbete).
- OWASP, *Attack Surface Analysis Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Attack_Surface_Analysis_Cheat_Sheet.html — embasa: definição de superfície de ataque, identificação por tipo e papel, técnicas de redução.
- OWASP, *Top 10 Proactive Controls* — https://top10proactive.owasp.org/ — embasa: controles C4 (segurança desde o início) e C5 (configuração segura por padrão), lista de controles proativos.
- OWASP, *Application Security Verification Standard (ASVS)* 5.0.0 — https://asvs.owasp.org/ — embasa: uso como métrica, guia e base de contratação; formato de identificador de requisito; requisitos verificáveis. Os níveis de verificação (básico, padrão, avançado) descritos nesta nota vêm de conhecimento consolidado do padrão: a página aberta não os detalha.
- CISA, *Secure by Design* — https://www.cisa.gov/resources-tools/resources/secure-by-design — embasa: três princípios (assumir a responsabilidade pelo resultado de segurança do cliente, transparência e responsabilização radicais, liderança pelo topo).
