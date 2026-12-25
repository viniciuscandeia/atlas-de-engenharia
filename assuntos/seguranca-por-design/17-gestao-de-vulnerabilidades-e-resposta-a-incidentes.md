---
assunto: seguranca-por-design
topico: gestao-de-vulnerabilidades-e-resposta-a-incidentes
resumo: "Como tratar falhas de segurança depois que existem: priorizar por explorabilidade e exposição, corrigir em prazos definidos, receber relatos externos, responder a incidentes, conter, erradicar, recuperar e notificar."
quando_ler: "ao projetar o processo de correção de vulnerabilidades, o canal de relatos externos, o plano de resposta a incidentes de segurança, a rotação em massa de credenciais ou as obrigações de notificação de violação"
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/10-gestao-de-segredos, seguranca-por-design/09-gestao-de-chaves-criptograficas, seguranca-por-design/11-menor-privilegio-e-isolamento, seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos, seguranca-por-design/14-ciclo-de-desenvolvimento-seguro, seguranca-por-design/15-testes-de-seguranca, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, seguranca-por-design/19-privacidade-por-design, seguranca-por-design/20-frameworks-de-conformidade, observabilidade-e-operacao, resiliencia-e-tolerancia-a-falhas]
---
# Gestão de vulnerabilidades e resposta a incidentes de segurança

## Conceitos

**Vulnerabilidade** é uma falha explorável em software, configuração ou processo. **Incidente de segurança** é um evento em que a confidencialidade, a integridade ou a disponibilidade foi comprometida, ou está sob ameaça concreta. Uma vulnerabilidade só vira incidente quando é explorada, mas uma vulnerabilidade extrema (exploração trivial, remota, sem autenticação, em componente exposto) pode ser tratada como incidente mesmo sem exploração confirmada.

Este tópico cobre o que acontece depois que a falha existe. A descoberta fica em [Testes de segurança](./15-testes-de-seguranca.md); a prevenção, em [Ciclo de desenvolvimento seguro](./14-ciclo-de-desenvolvimento-seguro.md); a detecção, em [Trilha de auditoria e detecção](./16-trilha-de-auditoria-e-deteccao.md). Dependências vulneráveis como problema de cadeia estão em [Segurança da cadeia de suprimentos](./13-seguranca-da-cadeia-de-suprimentos.md). Plantão, gestão de incidentes operacionais e postmortems em geral estão em [observabilidade e operação](../observabilidade-e-operacao/); recuperação de desastre, em [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/). Aqui entra apenas o que é específico de adversário: há alguém que reage às suas ações.

### Ciclo de gestão de vulnerabilidades

Processo contínuo, não projeto: **inventariar** ativos e componentes, **identificar** falhas (varredura, relatos, avisos de fornecedores, inteligência de ameaças), **avaliar e priorizar**, **corrigir ou mitigar**, **verificar** que a correção foi aplicada e funciona, **medir** e **melhorar**. Manutenção preventiva (aplicar correções) é custo normal de operar, não evento extraordinário. A tensão recorrente é entre donos de negócio, que temem a mudança, e segurança, que teme a exposição; o processo existe para decidir isso por regra, não caso a caso.

### Severidade, explorabilidade e risco

- **Severidade** mede o dano potencial intrínseco da falha (pontuação base de um sistema padronizado de pontuação). Não varia com o tempo nem com o ambiente.
- **Explorabilidade** mede a chance de ataque real: existência de exploração pública, uso observado em campanhas, probabilidade estatística de exploração nos próximos dias (modelo preditivo publicado diariamente por CVE) e presença em catálogo de vulnerabilidades sabidamente exploradas.
- **Exposição e contexto** medem o seu caso: o ativo é alcançável da internet, que dados toca, que relações de confiança tem, que controles compensatórios existem.
- **Risco** é a combinação dos três. A pontuação base sozinha "não deve ser usada isoladamente para avaliar risco": a versão atual do padrão separa grupos de métricas base, de ameaça (maturidade da exploração, muda no tempo), ambientais (importância do ativo, exposição) e suplementares (não alteram a nota), e exige rotular a nota com os grupos usados (somente base, base+ameaça, base+ambiente, todos).

A maioria das vulnerabilidades publicadas nunca é explorada. Corrigir tudo na ordem da nota base desperdiça capacidade e deixa de fora as poucas que realmente estão sendo atacadas.

### Divulgação coordenada

Processo de receber informação de quem encontrou a falha, coordenar o compartilhamento entre as partes afetadas e divulgar publicamente a falha e a mitigação. Fases: descoberta, relato, validação e priorização, remediação, conscientização pública, implantação da correção nos sistemas em uso. A coordenação atravessa todas (embargo, multi-partes, ritmo, vazamentos). Não é evento, é processo que dura enquanto houver sistemas sem correção. Quanto mais partes e mais longo o embargo, maior a chance de vazamento; evidência de exploração ativa acelera o cronograma.

### Resposta a incidentes

Capacidade organizacional de preparar, detectar, analisar, conter, erradicar, recuperar e aprender. A versão mais recente do guia de referência do setor integra a resposta a incidentes à gestão de risco contínua (em vez de ciclo isolado) e a alinha às funções de governar, identificar, proteger, detectar, responder e recuperar. As fases clássicas continuam úteis como vocabulário:

1. **Preparação**: papéis, ferramentas, canais, planos, acessos, exercícios.
2. **Detecção e análise**: confirmar, classificar, delimitar escopo, montar linha do tempo.
3. **Contenção**: limitar o dano e a movimentação do atacante.
4. **Erradicação**: remover o acesso do atacante e as falhas que o permitiram.
5. **Recuperação**: voltar a um estado confiável e restabelecer o serviço.
6. **Pós-incidente**: revisão, ações corretivas, atualização de planos.

As fases se sobrepõem e se repetem: cada descoberta na investigação gera novos pontos de pivô. Investigação, comunicação e remediação correm em paralelo.

### Triagem: crise ou não

Nem todo evento é crise. Classifique como falso positivo, problema simples e corrigível, ou problema complexo e potencialmente danoso (ataque direcionado). Critérios: que dados o sistema acessa, que confianças mantém com outros sistemas, quais controles compensatórios continuam íntegros, se o ataque parece oportunista ou direcionado.

### Papéis em crise

- **Comandante do incidente**: declara, dá direção estratégica, não executa tarefa operacional.
- **Líder de operações**: coordena as equipes técnicas.
- **Líder de remediação**: planeja a limpeza enquanto a investigação continua.
- **Líder de comunicação**: controla o que sai e para quem.
- **Elo com a gestão**: decide ações de alto impacto (desligar serviço, revogar credenciais em massa).
- **Líder jurídico**: privacidade, provas, obrigações de notificação.

### Notificação de violação como obrigação de design

Legislações de proteção de dados exigem notificar violações, mas o gatilho, o prazo e quem deve ser avisado mudam por regime. Dois exemplos:

| | Brasil (LGPD e regulamento da ANPD) | União Europeia (RGPD) |
|---|---|---|
| Autoridade | Três dias úteis, se o incidente puder acarretar risco ou dano relevante aos titulares | 72 horas, salvo se for improvável haver risco aos titulares; atraso exige justificativa |
| Titulares | Mesmo gatilho e mesmo prazo da autoridade | Sem demora injustificada, só quando o risco for alto, com exceções previstas |
| Início da contagem | Conhecimento, pelo controlador, de que o incidente afetou dados pessoais | Ciência da violação pelo controlador |
| Informação incompleta | Complemento fundamentado em até vinte dias úteis após a comunicação | Envio em fases, sem demora adicional |
| Registro interno | Todo incidente, inclusive o não comunicado, por no mínimo cinco anos | Toda violação, com fatos, efeitos e medidas |

No Brasil, risco ou dano relevante exige que o incidente possa afetar significativamente direitos dos titulares e envolva ao menos uma categoria listada no regulamento (dados sensíveis, de crianças, adolescentes ou idosos, financeiros, de autenticação, sob sigilo ou em larga escala). Lei específica pode fixar outro prazo, e o prazo dobra para agentes de pequeno porte. Quais regimes se aplicam é decisão do jurídico, tomada antes do incidente.

O operador que trata dados em nome de outro deve avisar o controlador sem demora. O conteúdo mínimo comum: natureza da violação, categorias e número aproximado de titulares, contato responsável, consequências prováveis, medidas adotadas. Isso significa que o sistema precisa **conseguir responder, em horas, quais titulares e quais dados foram acessados**, o que é requisito de projeto (registros de acesso, inventário de dados, segmentação), não de redação jurídica. Detalhes em [Privacidade por design](./19-privacidade-por-design.md) e [Frameworks de conformidade](./20-frameworks-de-conformidade.md).

## Regras

### Gestão de vulnerabilidades

1. **DEVE** manter inventário atualizado de ativos, componentes e versões, com dono, exposição (interna, parceiros, internet) e classificação dos dados. Porque: sem inventário é impossível dizer se uma falha anunciada afeta o sistema, e a pergunta chega com urgência.
2. **DEVE** priorizar por risco (severidade + explorabilidade + exposição + criticidade do ativo), nunca pela nota base isolada. Porque: a nota base ignora se há ataque real e onde o ativo está.
3. **DEVE** tratar como prioridade máxima toda falha presente em catálogo de vulnerabilidades sabidamente exploradas e que afete ativo exposto. Porque: exploração ativa comprovada é o sinal mais forte de risco real.
4. **DEVE** definir prazos de correção por faixa de prioridade, escritos e com dono, e medir o cumprimento. Porque: prazo implícito vira "quando der", e a janela de exposição cresce sem que ninguém perceba.
5. **DEVE** prever mitigação alternativa (desabilitar função, regra de filtragem, isolamento de rede, remoção do ativo da rede) quando a correção não puder ser aplicada no prazo, com data de remoção da mitigação. Porque: mitigação temporária sem prazo vira dívida técnica permanente.
6. **DEVE** verificar a aplicação da correção (rescan, teste do vetor, versão implantada), não apenas registrar o ticket como fechado. Porque: correção "aplicada" que não foi implantada é a causa comum de reincidência.
7. **DEVE** ter caminho rápido de implantação (correção de emergência) testado antes de precisar, com a mesma verificação do caminho normal. Porque: o primeiro uso do caminho de emergência durante a crise é o pior momento para descobrir que ele quebra.
8. **DEVERIA** agrupar ativos por criticidade e definir janelas de manutenção por grupo, com início pelo grupo de menor risco operacional para ganhar confiança. Porque: reduz o medo da mudança sem atrasar o grupo crítico.
9. **DEVERIA** enriquecer a priorização com dados de ambiente (classe do ativo, exposição) e de ameaça, usando mais de uma fonte de inteligência. Porque: nenhuma fonte é perfeita.
10. **DEVERIA** registrar exceções (aceitação de risco) com justificativa, aprovador com autoridade, controles compensatórios e data de expiração. Porque: aceitação sem expiração é negligência disfarçada.
11. **EVITAR** descartar vulnerabilidade por "só é acessível internamente". Porque: o atacante que entra por outro ponto usa justamente a rede interna; trate como risco menor, não como risco zero.
12. **EVITAR** meta baseada em contagem de vulnerabilidades abertas. Porque: incentiva fechar as fáceis; meça tempo até correção por faixa de prioridade e percentual dentro do prazo.

### Divulgação coordenada e canal de relatos

13. **DEVE** publicar um canal de recebimento de relatos de segurança (endereço dedicado e/ou formulário, chave para envio cifrado, arquivo de contato em local padronizado e conhecido do site) e uma política de divulgação. Porque: quem encontra a falha precisa de um destino óbvio; sem ele, a falha vai a terceiros ou ao público.
14. **DEVE** definir na política: escopo (o que está dentro e fora), o que é permitido durante a pesquisa, prazos de confirmação de recebimento, de triagem e de correção, tratamento de relatos duplicados, política de crédito e, se houver, de recompensa. Porque: expectativas claras reduzem conflito e preservam a relação com pesquisadores.
15. **DEVE** oferecer abrigo legal explícito (compromisso de não acionar judicialmente pesquisa de boa-fé dentro da política), validado com o jurídico. Porque: sem isso, pesquisadores sérios evitam reportar.
16. **DEVE** confirmar o recebimento rapidamente (ordem de dias, não semanas), manter o relator informado e responder ao relato mesmo quando for rejeitado, com a razão. Porque: silêncio é a principal causa de divulgação pública unilateral.
17. **DEVE** tratar cada relato como entrada do ciclo de vulnerabilidades: reproduzir, classificar, priorizar, atribuir dono, acompanhar até a verificação. Porque: relato externo sem fluxo interno se perde.
18. **DEVERIA** adotar prazo padrão de divulgação pública a partir da notificação (a prática dominante de pesquisa independente é cerca de 90 dias, com prazo muito menor, da ordem de uma semana, quando há exploração ativa), e documentar quando e como o prazo pode ser estendido. Porque: prazo previsível pressiona a correção e protege os usuários da omissão.
19. **DEVERIA** publicar avisos de segurança com identificador padronizado da vulnerabilidade, versões afetadas, versões corrigidas, mitigação e crédito. Porque: clientes precisam decidir e automatizar a verificação com base nesses dados.
20. **DEVERIA** coordenar com outras partes (fornecedores de componentes, clientes que reimplantam o produto) quando a falha atravessa produtos, e limitar o círculo do embargo ao necessário. Porque: cada parte a mais aumenta o risco de vazamento.
21. **EVITAR** exigir sigilo permanente do relator como condição para tratar o relato. Porque: afasta pesquisadores e não impede a divulgação.

### Preparação para incidentes

22. **DEVE** definir antes do incidente o que é severo, quem pode declará-lo, quem é o comandante por turno, quem decide ações de alto impacto e quem fala com autoridades, clientes e imprensa. Porque: decisões de papel durante a crise são lentas e contestadas.
23. **DEVE** manter lista de contatos e árvore de acionamento acessíveis fora da infraestrutura que pode estar comprometida (cópia impressa ou em meio independente). Porque: o atacante pode controlar o correio e o chat internos.
24. **DEVE** ter canal de comunicação alternativo e limpo para o time de resposta, e regras de sigilo operacional: não acessar sistemas comprometidos com contas normais, não interagir com a infraestrutura do atacante, escrever indicadores em forma neutralizada (sem link clicável). Porque: ferramentas que expandem links e consultas de rede podem alertar o atacante.
25. **DEVE** preparar modelos de comunicação (interna, clientes, autoridades, imprensa) aprovados antecipadamente pelo jurídico. Porque: texto escrito sob pressão é impreciso e arriscado.
26. **DEVE** ter coleta forense remota pré-implantada nos sistemas relevantes, usável sem credenciais administrativas que o atacante possa ter roubado. Porque: instalar ferramenta forense durante o incidente é tarde e usa credenciais suspeitas.
27. **DEVE** realizar exercícios simulados periódicos (mesa, com cenário e injeções de eventos; e técnicos, com ataque simulado) incluindo liderança, jurídico e comunicação, e registrar achados com dono e prazo. Porque: o plano só se prova quando alguém tenta executá-lo.
28. **DEVERIA** ter retentor ou contrato prévio com especialistas externos de forense e resposta, e com assessoria jurídica de violação de dados. Porque: negociar durante o incidente consome horas.
29. **DEVERIA** definir regime de turnos (limite de cerca de 12 horas contínuas) com passagem estruturada (estado atual, tarefas das próximas horas, confirmação de quem assume). Porque: fadiga gera erro e decisões ruins em incidentes longos.
30. **EVITAR** plano de resposta que só existe em documento sem acesso, sem dono e sem teste. Porque: plano não ensaiado falha no primeiro contato com a realidade.

### Capacidades de contenção por design

31. **DEVE** permitir revogar credenciais individualmente, por serviço e em massa (sessões, tokens, chaves de API, certificados, chaves de acesso remoto), com efeito imediato e sem implantação de código. Porque: a velocidade de revogação define quanto o atacante consegue fazer depois de detectado.
32. **DEVE** permitir isolar um componente, conta, tenant ou segmento de rede (quarentena) sem derrubar o sistema inteiro. Porque: contenção granular preserva o serviço; contenção só por desligamento total é cara e raramente é usada a tempo. Ver [Menor privilégio e isolamento](./11-menor-privilegio-e-isolamento.md).
33. **DEVE** ter chaves de assinatura, de cifragem e segredos rotacionáveis sem janela de indisponibilidade, com suporte a duas versões válidas em transição. Porque: rotação que exige parada não será executada durante a crise. Ver [Gestão de chaves](./09-gestao-de-chaves-criptograficas.md) e [Gestão de segredos](./10-gestao-de-segredos.md).
34. **DEVE** permitir desligar funcionalidades por interruptor (kill switch) por recurso, endpoint ou integração. Porque: reduz a superfície enquanto a correção não existe.
35. **DEVE** gerar registros de acesso e de ação administrativa imutáveis pelo próprio componente auditado, retidos por prazo compatível com o tempo de permanência típico de um atacante e com as obrigações legais. Porque: sem registros não há escopo, linha do tempo nem base para notificação. Ver [Trilha de auditoria e detecção](./16-trilha-de-auditoria-e-deteccao.md).
36. **DEVE** conseguir responder "quais registros e quais titulares foram acessados por esta identidade neste período". Porque: é a pergunta central da notificação e da priorização da recuperação.
37. **DEVERIA** ter backups imutáveis e assinados, e procedência de artefatos implantados (quem construiu, de qual fonte, quando). Porque: permitem restaurar para estado conhecido e identificar o que foi afetado pelo período de risco.
38. **DEVERIA** manter infraestrutura de recuperação (configuração, implantação, restauração) separada e protegida do ambiente que ela recupera. Porque: se a infraestrutura de recuperação estiver comprometida, a recuperação reintroduz o atacante.
39. **DEVERIA** ter contas de emergência com uso auditado e alerta imediato a cada uso. Porque: acesso de emergência é útil à resposta e valioso ao atacante.

### Condução do incidente

40. **DEVE** declarar o incidente explicitamente, nomear o comandante com aceite formal e abrir registro cronológico com autor e horário de cada decisão e achado. Porque: sem declaração ninguém assume; sem registro não há postmortem nem prova.
41. **DEVE** delimitar escopo antes de contenção drástica quando não houver risco iminente: entender acessos, persistência e movimentação lateral. Porque: bloquear uma conta ou trocar senhas cedo demais alerta o atacante, que muda de método, se esconde ou destrói evidência.
42. **DEVE** agir imediatamente, mesmo ao custo de perder visibilidade, quando houver dano em curso ou risco claro e iminente a usuários (exfiltração em andamento, destruição, abuso de usuários finais). Porque: o interesse dos usuários prevalece sobre o ganho investigativo. A decisão é de executivo, com o comandante como consultor.
43. **DEVE** preservar evidências antes de alterar o sistema afetado, na ordem de volatilidade: memória e conexões ativas, depois discos (imagem somente leitura com soma de verificação), depois registros de rede e de sistema. Porque: reiniciar ou limpar destrói o que é irrecuperável.
44. **DEVE** manter cadeia de custódia (quem coletou, quando, como, onde está, soma de verificação) e armazenar cópias em local isolado. Porque: evidência sem custódia perde valor probatório.
45. **DEVE** separar as equipes de investigação e de recuperação, em paralelo, com troca contínua de informação. Porque: a recuperação precisa saber o que a investigação descobre, e a investigação não pode parar por causa da recuperação.
46. **DEVERIA** compatibilizar contenção e evidência por snapshot: capturar memória e disco rapidamente e depois isolar a máquina na rede (em vez de desligar), mantendo-a viva para análise. Porque: isolamento de rede interrompe o atacante sem destruir a memória.
47. **DEVERIA** definir critério de "pronto para remediar": novas descobertas desaceleram e há informação suficiente para remover o atacante e proteger os dados visados. Porque: remediar cedo demais deixa persistência; tarde demais amplia o dano.
48. **DEVERIA** comunicar em excesso e com precisão: dizer o que está confirmado e o que não está, sem qualificadores vagos; adaptar o nível de detalhe ao público (executivos, técnicos, não envolvidos, clientes, autoridades). Porque: boatos e mal-entendidos custam mais que a franqueza.
49. **EVITAR** conduzir a investigação por canais, contas ou servidores possivelmente sob controle do atacante. Porque: ele lê a resposta e se antecipa.
50. **EVITAR** acesso ao sistema comprometido por login interativo para "dar uma olhada". Porque: altera evidência e expõe credenciais ao atacante.

### Erradicação e recuperação

51. **DEVE** definir o escopo de recuperação por inventário completo de sistemas, redes e dados afetados e pelas táticas do atacante, incluindo sistemas que distribuem configuração ou software para outros, e outras instâncias do mesmo componente vulnerável. Porque: comprometer o distribuidor compromete tudo o que ele alimenta.
52. **DEVE** rotacionar, após o escopo estar entendido, todas as credenciais potencialmente expostas: contas de usuários, de serviço e administrativas, chaves de acesso remoto, chaves de API, certificados e chaves privadas, chaves de cifragem em repouso e segredos de integração, inclusive os guardados em código ou arquivos locais. Porque: o atacante costuma operar com credenciais legítimas, e qualquer uma que ele tenha visto serve como porta de volta.
53. **DEVE** ordenar a rotação: primeiro contas administrativas, contas comprovadamente comprometidas e as que acessam recursos sensíveis; depois o restante, em lotes. Porque: a rotação em massa causa grande disrupção e a ordem limita o risco enquanto ela avança.
54. **DEVE** invalidar sessões e tokens emitidos antes do corte (revogação por época ou lista de revogação), além de trocar a credencial de origem. Porque: o token roubado continua válido depois da troca de senha.
55. **DEVE** executar a rotação em etapas coordenadas quando houver dependências: isolar o que está comprometido, emitir a nova, implantá-la só em consumidores íntegros, revogar a antiga e verificar que ela deixou de funcionar. Porque: entregar a nova a uma máquina comprometida a entrega ao atacante; revogar antes de implantar derruba o serviço; esquecer de revogar mantém a porta aberta.
56. **DEVE** reconstruir sistemas comprometidos a partir de fontes conhecidamente íntegras (imagem limpa, código de fonte verificada, configuração versionada), não "limpar" no lugar. Porque: não há como provar a ausência de persistência em sistema comprometido.
57. **DEVE** verificar a integridade de tudo que é restaurado: somas de verificação de binários contra cópias boas, assinatura de backups, consistência dos dados da aplicação, procedência dos artefatos. Porque: backup, imagem ou repositório podem conter alterações do atacante.
58. **DEVE** determinar o ponto de início do comprometimento por logs e métricas e descartar backups posteriores a ele. Porque: restaurar backup já contaminado reintroduz o atacante.
59. **DEVE** corrigir a causa raiz (a falha explorada e suas variantes) antes ou junto com a recolocação em produção, e criar teste que impeça a reintrodução. Porque: sistema restaurado sem a correção é reinfectado.
60. **DEVE** retirar do ar ativos isolados por quarentena com prazo definido e registrar toda mitigação temporária como dívida técnica com data de remoção. Porque: ativo em quarentena prolongada é risco esquecido.
61. **DEVERIA** usar checklists de recuperação detalhados, com dono, ordem e plano de reversão, mantidos acessíveis à equipe e inacessíveis ao atacante. Porque: recuperação sob estresse é propensa a erro e a omissão.
62. **DEVERIA** monitorar de forma reforçada, por período definido, os indicadores do atacante e as contas e sistemas envolvidos após a recuperação. Porque: reentrada é comum quando a erradicação foi incompleta.
63. **EVITAR** reutilizar histórico de senhas ou padrões previsíveis na nova credencial. Porque: histórico exposto permite ao atacante prever a nova senha.
64. **EVITAR** remover o atacante antes de entender o acesso e as ações dele. Porque: ele reage e reaparece por vias não mapeadas.

### Notificação, encerramento e aprendizado

65. **DEVE** acionar o jurídico no início e registrar o momento em que a organização soube que o incidente afetou dados pessoais, com a base da decisão, e aplicar o prazo e o gatilho de cada regime cabível, para a autoridade e para os titulares. Porque: o prazo conta a partir daí, precisa ser demonstrável, e avisar só a autoridade descumpre o regime que exige as duas comunicações juntas.
66. **DEVE** manter registro de todas as violações, notificadas ou não, com fatos, efeitos, medidas e motivo de não comunicar, pelo maior prazo entre os regimes aplicáveis (no Brasil, no mínimo cinco anos a partir do registro). Porque: a legislação exige e a autoridade pode verificar.
67. **DEVE** ter fluxo contratual e técnico para que fornecedores e operadores que tratam dados da organização avisem rapidamente sobre violações, e para que a organização avise seus clientes quando for operadora. Porque: o relógio do controlador corre mesmo quando a falha está no terceiro.
68. **DEVERIA** enviar notificação em etapas (primeira comunicação com o que se sabe, complementos depois), em vez de esperar a investigação completa; a etapa não adia o prazo da primeira comunicação, e o complemento pode ter prazo próprio. Porque: a legislação admite o complemento, e quem espera saber tudo perde o prazo.
69. **DEVE** encerrar o incidente por decisão formal do comandante, com aprovação de liderança e jurídico, quando as pistas se esgotarem e a remediação estiver concluída, com comunicação a todos os envolvidos. Porque: incidente sem fim declarado consome atenção e deixa ações abertas.
70. **DEVE** conduzir revisão pós-incidente sem atribuição de culpa, com linha do tempo, causa raiz, o que funcionou, o que faltou, e ações de curto prazo (correções rápidas, autenticação mais forte) e de longo prazo (programa estrutural), cada ação com dono e prazo. Porque: sem ações rastreadas, o mesmo incidente se repete.
71. **DEVERIA** alimentar o ciclo de projeto com o aprendizado: novos casos em [modelagem de ameaças](./02-modelagem-de-ameacas.md), novos testes de regressão, novas regras de detecção e novos requisitos de contenção. Porque: o incidente é o dado mais caro e mais fiel sobre o sistema real.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Falha em catálogo de exploração conhecida e ativo exposto à internet | Prazo de emergência (horas a poucos dias), mitigação imediata se a correção demorar | Priorize por probabilidade de exploração e criticidade do ativo |
| Nota base alta, sem exploração pública, ativo interno sem dados sensíveis | Prazo regular da faixa, sem escalonar | Reavalie quando surgir exploração ou mudar a exposição |
| Nota base média, mas exploração ativa e ativo central | Trate como alta; a explorabilidade manda | Não rebaixe por causa da nota |
| Correção não pode ser aplicada no prazo | Mitigação alternativa registrada, aprovada, com expiração | Remova o ativo da rede |
| Relato externo recebido | Confirmar, reproduzir, classificar, atribuir dono, informar relator | Rejeição também é resposta, com razão |
| Fornecedor não corrige no prazo da política de divulgação | Divulgue conforme a política, com mitigação disponível | Estenda apenas com justificativa e aval documentado |
| Exploração ativa comprovada de falha relatada | Prazo mínimo de divulgação e correção acelerada | Siga o prazo padrão |
| Evento suspeito, escopo desconhecido, sem dano em curso | Investigar em silêncio, preservar evidências, delimitar escopo, preparar remediação | Se houver dano em curso, contenha já |
| Dano em curso (exfiltração, destruição, abuso de usuários) | Contenha imediatamente, aceite perder visibilidade | Mantenha observação até a remediação coordenada |
| Máquina suspeita ainda necessária para análise | Capturar memória e disco, depois isolar na rede | Desligar só se não houver como capturar |
| Credencial exposta, mas atacante não detectado ativo | Rotacione no momento coordenado com a remediação | Se uso ativo é confirmado, rotacione de imediato as de maior privilégio |
| Sistema distribuidor de configuração ou de software comprometido | Inclua todos os destinatários no escopo e reconstrua | Verifique integridade por soma de verificação contra fonte limpa |
| Dados pessoais possivelmente acessados | Acione o jurídico, registre a ciência, avalie o gatilho de cada regime e comunique autoridade e titulares conforme ele, com complemento depois | Registre internamente a avaliação que concluiu por não comunicar |
| Equipe de investigação e recuperação são as mesmas pessoas | Separar em subequipes, com sincronização frequente | Aceite apenas em incidente pequeno e curto |
| Incidente longo (mais de um turno) | Turnos limitados, passagem estruturada, revezamento do comandante | Em incidente curto, mantenha o comandante |

> Nota (posição minoritária): parte da prática de gestão de vulnerabilidades trabalha com prazos fixos por nota base (por exemplo, crítica em 7 dias, alta em 30). É simples de auditar e comum em exigências de conformidade, mas ignora explorabilidade e exposição. Posição dominante: usar a nota apenas como insumo e atribuir prazos por faixa de prioridade de risco; se a conformidade exigir prazo por nota, cumpra-o como piso e antecipe por risco.

> Nota (posição minoritária): a política de divulgação com prazo fixo e publicação ao final é criticada por parte dos fornecedores, que preferem divulgação apenas quando houver correção. A prática dominante em pesquisa independente é prazo fixo (cerca de 90 dias, com tendência a reduzir), com exceção para exploração ativa. Para quem recebe relatos, o importante é publicar a sua política e cumpri-la.

> Nota (posição minoritária): a ordem "conter primeiro e investigar depois" é defendida em ambientes onde o custo de ficar exposto é muito alto. A orientação dominante em ataque direcionado é entender o escopo antes de expulsar, exceto quando houver risco claro e iminente.

## Checklist

**Ao planejar**

- [ ] Há inventário de ativos, componentes e versões, com dono, exposição e classificação de dados.
- [ ] Faixas de prioridade e prazos de correção definidos por risco, não só por nota base.
- [ ] Fontes de inteligência (probabilidade de exploração, catálogo de exploradas, avisos de fornecedores) assinadas e ligadas ao inventário.
- [ ] Caminho de correção de emergência implantável em horas e testado.
- [ ] Processo de exceção com aprovador, controles compensatórios e expiração.
- [ ] Canal público de relatos de segurança, política de divulgação e abrigo legal publicados.
- [ ] Prazos de confirmação, triagem e correção de relatos externos definidos e com dono.
- [ ] Papéis de resposta nomeados (comandante, operações, remediação, comunicação, jurídico, gestão) com substitutos.
- [ ] Contatos e plano acessíveis fora da infraestrutura principal; canal alternativo limpo.
- [ ] Coleta forense remota pré-implantada e registros de acesso retidos pelo prazo exigido.
- [ ] Revogação em massa e granular de credenciais e sessões testada.
- [ ] Rotação de chaves e segredos sem parada, com dupla validade em transição.
- [ ] Capacidade de isolar componente, conta, tenant ou segmento sem derrubar o todo.
- [ ] Interruptores de funcionalidade por recurso e integração.
- [ ] Capacidade de listar titulares e dados acessados por identidade e período.
- [ ] Modelos de comunicação aprovados pelo jurídico; fluxo de notificação a autoridades, afetados e clientes definido, com gatilho e prazo de cada regime aplicável.
- [ ] Contratos com fornecedores exigem aviso rápido de violação.
- [ ] Backups imutáveis e assinados; infraestrutura de recuperação separada.
- [ ] Exercício de mesa ao menos uma vez por ano e após mudanças relevantes; achados com dono e prazo.

**Ao revisar**

- [ ] Pontuação de cada vulnerabilidade rotulada com os grupos de métricas usados; prioridade vem de risco.
- [ ] Toda falha em catálogo de exploradas com ativo exposto tem prazo de emergência cumprido ou mitigação ativa.
- [ ] Correções verificadas após implantação, não só fechadas em ticket.
- [ ] Exceções vencidas e mitigações temporárias sem data foram eliminadas.
- [ ] Relatos externos respondidos dentro dos prazos da política; nenhum sem dono.
- [ ] Incidente teve declaração, comandante, registro cronológico e cadeia de custódia.
- [ ] Evidências foram preservadas antes de alterar sistemas.
- [ ] Rotação cobriu usuários, serviços, administradores, chaves, certificados, segredos e sessões, e a antiga foi comprovadamente revogada.
- [ ] Sistemas foram reconstruídos de fonte íntegra; backups posteriores ao início do comprometimento descartados.
- [ ] Prazo de notificação contado a partir da ciência registrada, para autoridade e titulares; todas as violações registradas e retidas pelo prazo legal.
- [ ] Revisão pós-incidente gerou ações com dono, prazo e acompanhamento, e alimentou modelagem de ameaças e testes.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Fila ordenada pela nota base; milhares de itens "críticos" abertos | Priorizar por risco: explorabilidade, exposição, criticidade; medir tempo até correção por faixa |
| Ninguém sabe se um componente anunciado como vulnerável está em uso | Inventário vivo de componentes e versões ligado ao pipeline de entrega |
| Ticket fechado, versão corrigida nunca implantada | Verificação independente (rescan, versão em execução) como condição de fechamento |
| Mitigação temporária de anos atrás ainda ativa | Registro de dívida com data; revisão periódica |
| Relatos de pesquisadores sem resposta ou com ameaça legal | Canal, política, abrigo legal, prazos de resposta |
| Plano de resposta existe só em documento que ninguém leu | Exercícios, dono do plano, revisão após cada incidente |
| Time de resposta coordena no mesmo chat/e-mail que o atacante pode ler | Canal alternativo limpo e árvore de acionamento fora da infraestrutura principal |
| Primeira reação é desligar e reiniciar o servidor | Capturar memória e disco, isolar na rede, depois decidir |
| Troca de senhas anunciada por e-mail antes de entender o escopo | Remediar em momento coordenado, com tudo pronto, e só então rotacionar |
| Rotação só de senhas de usuário; chaves, tokens e segredos de integração ficam | Inventariar todos os tipos de credencial; rotacionar e revogar sessões |
| Credencial rotacionada, mas a antiga continua aceita | Verificar a revogação com tentativa de uso |
| Servidor "limpo" no lugar e recolocado em produção | Reconstruir de fonte íntegra; verificar integridade |
| Restauração do backup mais recente sem checar quando o ataque começou | Determinar o início por logs; usar backup anterior; verificar assinatura |
| Comandante também executa tarefas técnicas | Separar comando de operação; delegar |
| Equipe exausta em turnos de 20 horas | Turnos limitados, passagem estruturada |
| Decisão de notificar espera a investigação completa | Primeira comunicação em etapas; registrar a ciência |
| Não se consegue dizer quais titulares foram afetados | Registros de acesso por identidade, inventário de dados, segmentação |
| Revisão pós-incidente aponta pessoa culpada e termina em relatório | Revisão sem culpa; ações com dono e prazo; verificação posterior |
| Ativo em quarentena há meses | Prazo de quarentena; reconstrução ou descarte |

## Exemplo agnóstico

Cálculo de prioridade e prazo (pseudocódigo):

```
função prioridade(vuln, ativo):
    se vuln.em_catalogo_de_exploradas e ativo.exposto:
        retorna "emergencia"
    risco = 0
    risco += peso_severidade(vuln.nota_base)            // 0..3
    risco += peso_explorabilidade(vuln.prob_exploracao,  // 0..4
                                  vuln.exploracao_publica)
    risco += peso_exposicao(ativo.exposicao)            // 0..3 (interno < parceiro < internet)
    risco += peso_dados(ativo.classificacao_de_dados)   // 0..3
    se ativo.controle_compensatorio_verificado: risco -= 2
    retorna faixa(risco)  // emergencia | alta | media | baixa

prazos = { emergencia: 3 dias, alta: 14 dias, media: 60 dias, baixa: 180 dias }
// nota: mitigação imediata se a correção levar mais que o prazo
```

Fluxo de recebimento de relato externo:

```
ao receber relato:
    registrar(id, data, canal, relator)
    confirmar_recebimento(prazo = 3 dias)
    triar: reproduzir, classificar, deduplicar
    se válido: criar_item_no_ciclo(prioridade(...), dono, prazo_de_divulgacao)
    informar_relator(em cada marco)
    ao corrigir: verificar_correcao; publicar_aviso(id_padronizado, versões, mitigação, crédito)
    se prazo_de_divulgacao vence sem correção: aplicar a política publicada
```

Plano mínimo de contenção e recuperação de comprometimento de credencial de serviço:

```
1. declarar incidente; nomear comandante; abrir registro cronológico
2. canal limpo; preservar: capturar memória e disco do host, exportar registros
3. delimitar escopo: consultar registros por identidade comprometida,
   listar recursos e titulares acessados no período
4. preparar (sem executar): emissão da nova credencial, implantação nos consumidores íntegros,
   correção da falha explorada, imagem limpa já corrigida, revogação de sessões,
   regras de detecção do atacante
5. janela coordenada, nesta ordem (com dano em curso, vá direto a ela: regra 42):
   a. isolar o host na rede; ele não recebe credencial nova
   b. emitir a nova credencial e implantá-la só em consumidores verificados como íntegros
   c. revogar a antiga e as sessões emitidas antes do corte; se (b) falhar ou passar do limite,
      revogar assim mesmo e aceitar a indisponibilidade de quem não migrou
   d. reconstruir o host da imagem limpa e corrigida, com teste de regressão da falha;
      só então entregar-lhe uma credencial
6. verificar: a credencial antiga e uma sessão antiga falham; a nova só aparece nos registros
   a partir de origens esperadas (origem inesperada: voltar ao passo 3); integridade restaurada
7. monitoramento reforçado por N dias
8. em paralelo, desde o passo 3: dados pessoais afetados? registrar o momento da ciência e a decisão;
   se o gatilho do regime aplicável for atingido, comunicar autoridade e titulares no prazo dele,
   com complemento depois; se não for, registrar o motivo
9. encerrar formalmente; revisão sem culpa; ações com dono e prazo
```

## Referências

**Livros**

- Heather Adkins, Betsy Beyer, Paul Blankinship, Piotr Lewandowski, Ana Oprea, Adam Stubblefield, *Building Secure and Reliable Systems*, cap. 17 (Crisis Management) — https://google.github.io/building-secure-and-reliable-systems/raw/ch17.html — embasa: triagem, papéis (comandante, operações, remediação, comunicação, jurídico), preparação, sigilo operacional, preservação de evidências, contenção cautelosa, comunicação, turnos e encerramento.
- Adkins et al., *Building Secure and Reliable Systems*, cap. 18 (Recovery and Aftermath) — https://google.github.io/building-secure-and-reliable-systems/raw/ch18.html — embasa: escopo de recuperação, rotação de credenciais, verificação de integridade, não reintroduzir o vetor, quarentena e dívida técnica, ações pós-incidente.
- Página do livro na editorial do Google SRE — https://sre.google/books/building-secure-reliable-systems/ — embasa: existência da leitura online do livro e organização da obra.
- Luttgens, Pepe, Mandia, *Incident Response & Computer Forensics* (não aberto: citado por conhecimento consolidado, caps. sobre preparação, coleta de dados ao vivo e remediação) — embasa: ordem de volatilidade e cadeia de custódia, confirmados pelo cap. 17 do livro acima.
- Roberts, Brown, *Intelligence-Driven Incident Response* (não aberto: citado por conhecimento consolidado, caps. sobre ciclo de inteligência e pivôs) — embasa: pivôs de investigação e uso de indicadores, confirmados pelo cap. 17 do livro acima.

**Artigos/papers**

- NIST SP 800-61 Rev. 3, *Incident Response Recommendations and Considerations for Cybersecurity Risk Management* (resumo oficial) — https://csrc.nist.gov/pubs/sp/800/61/r3/final — embasa: integração da resposta a incidentes à gestão de risco e alinhamento às funções do framework de segurança cibernética. O PDF completo foi baixado, mas não pôde ser lido por extração.
- NIST SP 800-40 Rev. 4, *Guide to Enterprise Patch Management Planning* (resumo oficial) — https://csrc.nist.gov/pubs/sp/800/40/r4/final — embasa: gestão de correções como processo de manutenção preventiva e a tensão entre negócio e segurança.

**Blogs**

- Google Project Zero, Vulnerability Disclosure Policy — https://projectzero.google/vulnerability-disclosure-policy.html — embasa: prazo padrão de 90 dias, prazo reduzido para exploração ativa, mudanças planejadas de prazo, transparência no relato.

**Sites/guias de referência**

- FIRST, CVSS v4.0 User Guide — https://www.first.org/cvss/v4.0/user-guide — embasa: grupos de métricas, nomenclatura B/BT/BE/BTE, a nota base não deve ser usada isoladamente.
- FIRST, Exploit Prediction Scoring System — https://www.first.org/epss/ — embasa: probabilidade de exploração em 30 dias por CVE, publicação diária, uso em priorização.
- CISA, Known Exploited Vulnerabilities Catalog — https://www.cisa.gov/known-exploited-vulnerabilities-catalog — embasa: catálogo como fonte de exploração comprovada, prazos por entrada, exposição à internet como fator.
- CISA, BOD 22-01 (revogada e substituída pela BOD 26-04) — https://www.cisa.gov/news-events/directives/bod-22-01-reducing-significant-risk-known-exploited-vulnerabilities — embasa: exemplo de prazos (2 semanas, 6 meses para CVEs antigos), remoção ou isolamento do ativo quando não há correção, ausência de isenções.
- CERT/CC, CERT Guide to Coordinated Vulnerability Disclosure — https://certcc.github.io/CERT-Guide-to-CVD/ e https://certcc.github.io/CERT-Guide-to-CVD/tutorials/cvd_in_a_nutshell/ — embasa: definição, seis fases, coordenação, embargo, vazamento, política de divulgação.
- Regulamento Geral de Proteção de Dados da UE, art. 33 — https://gdpr-info.eu/art-33-gdpr/ — embasa: 72 horas, conteúdo mínimo, envio em etapas, registro de todas as violações, aviso do operador ao controlador.
- Regulamento Geral de Proteção de Dados da UE, art. 34 — https://gdpr-info.eu/art-34-gdpr/ — embasa: comunicação ao titular sem demora injustificada quando o risco for alto, e as exceções.
- Brasil, Lei nº 13.709/2018 (LGPD), art. 48 — https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm — embasa: o controlador comunica à autoridade e ao titular o incidente que possa acarretar risco ou dano relevante, no prazo definido pela autoridade.
- ANPD, Resolução CD/ANPD nº 15/2024, Regulamento de Comunicação de Incidente de Segurança — https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024 — embasa: critério de risco ou dano relevante (art. 5º), três dias úteis para autoridade e titular contados do conhecimento de que o incidente afetou dados pessoais (arts. 6º e 9º), complemento em vinte dias úteis, prazo em dobro para pequeno porte, registro por no mínimo cinco anos (art. 10).
- ANPD, Comunicado de Incidente de Segurança — https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis — embasa: quem comunica, prazos e aviso do operador ao controlador sem demora injustificada.
