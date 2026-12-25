---
assunto: apis-e-contratos
topico: governanca-e-ciclo-de-vida-de-apis
resumo: "Como manter muitas APIs consistentes e evolutivas: guia de estilo executável, revisão de design enxuta, catálogo gerado, propriedade explícita, estágios de maturidade com promessas definidas, rigor por público e uso medido por consumidor e operação."
quando_ler: "ao definir padrões comuns para várias APIs, instituir revisão de design, escolher estágios de maturidade (experimental, beta, estável) ou decidir quanto rigor aplicar a uma API interna em comparação a uma pública"
relacionados: [apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/06-descricao-formal-de-contratos, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/16-versionamento-de-api, apis-e-contratos/17-deprecacao-e-sunset, apis-e-contratos/18-contrato-de-rate-limiting-e-quotas, apis-e-contratos/23-documentacao-e-experiencia-do-desenvolvedor, apis-e-contratos/25-antipadroes-e-criterios-de-escolha-em-apis]
---
# Governança e ciclo de vida de APIs

## Conceitos

**Governança de APIs** é o conjunto de decisões, padrões, papéis e mecanismos que mantém um conjunto grande de APIs, feitas por equipes diferentes, coerente, descobrível e evolutivo ao longo do tempo. Não é sinônimo de controle central: a pergunta de projeto é quais decisões precisam ser tomadas uma vez, para toda a organização, e quais ficam com cada equipe.

Modelo mental: o conjunto de APIs é uma **paisagem** (landscape) que nunca está "pronta". Cada API é um produto com dono, público, estágio de maturidade e promessas. A governança atua em cinco pontos:

| Peça | Função |
|---|---|
| Guia de estilo | Decide uma vez as convenções recorrentes (nomes, erros, paginação, versionamento) para que ninguém as rediscuta |
| Verificação automatizada | Aplica as regras mecânicas do guia sobre a descrição formal do contrato, no editor e na integração contínua |
| Revisão de design | Julga o que máquina não julga: modelo de recursos, adequação ao negócio, sobreposição com APIs existentes |
| Catálogo e propriedade | Responde "que APIs existem, quem responde por elas, em que estágio estão" |
| Estágios e política de mudança | Dizem ao consumidor quanto a API pode mudar e por quanto tempo será mantida |

**Estágios de maturidade.** Dois modelos convivem e são equivalentes em intenção:

- Por canal: **alfa**, **beta**, **estável**. Alfa tem poucos usuários conhecidos, aceita quebra a qualquer momento e não promete estabilidade. Beta está funcionalmente completo, aberto a público amplo, ainda pode mudar de forma incompatível após um período de aviso. Estável é mantido durante a vida da versão maior, sem quebra, exceto nas ressalvas de segurança ou obrigação legal.
- Por interface: **experimental** (sem garantia de compatibilidade nem de vida útil), **prévia** (com prazo anunciado na criação, sem garantia de compatibilidade entre atualizações, imprópria para produção) e **disponibilidade geral** (suporte de longo prazo, garantia de compatibilidade, sujeita à política de depreciação).

**Público** (audiência) é o segundo eixo. Uma API declara exatamente um alcance: interna ao componente, interna à unidade de negócio, interna à empresa, para parceiros, pública. Públicos mais largos exigem mais rigor porque o custo de mudar cresce com o número de consumidores fora do controle do dono.

**Governança automatizada versus comitê.** Linters de contrato cobrem as regras mecânicas e ensinam o projetista enquanto ele desenha. Não decidem se a API certa está sendo construída, se um campo serve à regra de negócio ou se uma operação nova pertence àquela API. Isso fica para a revisão humana, curta e focada. Comitê que revê tudo vira gargalo e é contornado.

Fronteiras: lei de Conway e topologia de times estão em [sociotecnico](../sociotecnico/); ADRs e fitness functions em [decisoes-e-documentacao](../decisoes-e-documentacao/); o gateway de API em [infraestrutura-e-runtime](../infraestrutura-e-runtime/); métricas, logs e SLOs como técnica em [observabilidade-e-operacao](../observabilidade-e-operacao/); o processo de depreciação e desligamento em [17-deprecacao-e-sunset](./17-deprecacao-e-sunset.md). Este tópico trata da política que orquestra esses mecanismos.

## Regras

1. **DEVE** definir a API pelo contrato antes de implementar e submeter o contrato a revisão de pares e de consumidores cedo. Porque: corrigir design depois de integração ou produção custa ordens de grandeza mais e frequentemente é impossível sem quebra. Ver [01](./01-fundamentos-de-design-de-api-e-contrato.md) e [06](./06-descricao-formal-de-contratos.md).
2. **DEVE** manter um guia de estilo único com regras classificadas por força (obrigatória, recomendada, opcional), cada uma ligada a um objetivo declarado. Porque: regra sem objetivo é opinião, e cada regra tem custo de aprendizado e de manutenção; só devem existir as que "pagam o aluguel".
3. **DEVE** automatizar tudo o que for verificável mecanicamente no contrato (nomes, formato de erro, presença de paginação em listagens, cabeçalhos obrigatórios) e bloquear a integração contínua em violação das regras obrigatórias. Porque: máquina aplica regra de modo uniforme no tempo e entre pessoas, e libera a revisão humana para julgamento.
4. **DEVE** rodar a verificação cedo, no editor ou na fase de design, e não só como portão final. Porque: o linter funciona como professor; descobrir a violação no fim vira retrabalho e incentiva contornar o processo.
5. **DEVE** fazer revisão de design humana para APIs com consumidores fora do componente do dono, focada em modelo de recursos, autenticação, formato de erro, vocabulário do cliente, sobreposição com APIs existentes e compatibilidade futura. Porque: são decisões que o linter não avalia e que são caras de reverter.
6. **DEVE** ter dono nomeado e contato para toda API, e um identificador imutável independente do nome e da URL. Porque: sem dono não há quem aprove mudança, responda incidente ou conduza retirada; sem identificador estável o catálogo perde a história quando o nome muda.
7. **DEVE** gerar o catálogo a partir dos contratos publicados no deploy, e não mantê-lo à mão. Porque: catálogo manual diverge da realidade; o número catalogado costuma ser uma fração do real.
8. **DEVE** registrar no catálogo, por API: dono, público, estágio de maturidade, política de mudança e data da última revisão. Porque: o consumidor decide adotar com base nesses atributos.
9. **DEVE** publicar a promessa de cada estágio (o que pode mudar, com que aviso, por quanto tempo) e cumpri-la. Porque: o estágio só tem valor se o consumidor puder confiar nele; promessa quebrada transforma todo rótulo em ruído.
10. **DEVE** impor prazo e critério de saída para beta e prévia (por exemplo, promoção ou retirada em cerca de 90 dias após marcar beta). Porque: beta eterno vira estável de fato sem as garantias, e consumidores o tratam como estável.
11. **DEVE** definir, no momento em que uma API se torna estável, o processo e o prazo mínimo de depreciação. Porque: a promessa de estabilidade só é crível se a saída também estiver prometida. Detalhes em [17](./17-deprecacao-e-sunset.md).
12. **DEVE** impedir que funcionalidade já depreciada seja promovida de estágio (alfa para beta, beta para estável). Porque: promover o que já se quer retirar cria compromisso de suporte sem futuro.
13. **DEVERIA** diferenciar o rigor por público: APIs internas ao componente com revisão mínima e verificação automática; internas à empresa com guia e catálogo; de parceiros e públicas com revisão de design obrigatória, nomes registrados centralmente, política de mudança escrita e prazos longos de depreciação. Porque: o custo de erro cresce com o número de consumidores fora do controle do dono, e o rigor uniforme ou sufoca as internas ou expõe as públicas.
14. **DEVERIA** exigir nova revisão contra o guia vigente quando uma API muda de público (por exemplo, de interna para externa). Porque: o design aceitável dentro do componente raramente atende parceiros ou o público.
15. **DEVERIA** aplicar mudanças do guia a APIs novas de imediato e a APIs existentes por recomendação, sem forçar migração retroativa. Porque: mudar API em produção só para cumprir estilo impõe quebra a consumidores sem benefício proporcional. Quebras só se justificam por motivo de segurança, obrigação legal ou ganho material.
16. **DEVERIA** medir uso por consumidor identificado e por operação, não só por API. Porque: a decisão de evoluir ou retirar depende de saber quem usa o quê; agregado por API esconde operações mortas e consumidores críticos.
17. **DEVERIA** fazer da equipe central de governança uma equipe de habilitação (guia, ferramentas, catálogo, processo de revisão), com revisores de domínio distribuídos, e medir o tempo de ciclo da revisão. Porque: a autoridade centralizada em poucos especialistas vira gargalo, e o tempo de ciclo mostra se a governança está virando atrito.
18. **DEVERIA** definir um caminho claro para propor mudanças no próprio guia, com decisão por consenso e argumentos baseados em problemas observados em APIs reais. Porque: padrão que não evolui é contornado; padrão mudado por preferência pessoal perde legitimidade.
19. **DEVERIA** prever exceções formais (renúncia) com justificativa registrada e prazo. Porque: exceções frequentes e legítimas sinalizam regra mal formulada, e exceções informais corroem a regra.
20. **DEVERIA** tratar eventos e outros contratos assíncronos como parte da interface da API, com dono, registro e versionamento sujeitos à mesma governança. Porque: consumidores de eventos sofrem as mesmas quebras. Ver [15](./15-schema-de-eventos-como-contrato.md).
21. **EVITAR** revisão por comitê para tudo, em reunião síncrona, sobre contrato já implementado. Porque: gera design por comitê, atrasa entregas e incentiva equipes a contornar o processo.
22. **EVITAR** debater de novo convenções já decididas. Porque: o ganho da convenção está em ter uma resposta, não em qual resposta.
23. **EVITAR** prorrogar repetidamente a data de retirada. Porque: cada prorrogação torna todas as próximas negociáveis; a política deve ser aplicada, com exceção rara e documentada.
24. **EVITAR** decidir retirada só por baixo volume de tráfego. Porque: um consumidor de pouco volume pode sustentar um processo crítico (folha, obrigação regulatória); a decisão exige identificar e avisar os consumidores.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| API usada só dentro do mesmo componente, mesmo repositório e mesma equipe | Verificação automática e dono declarado; revisão por par opcional | Revisão de design proporcional ao público (linhas abaixo) |
| API consumida por outras equipes da empresa | Guia obrigatório, revisão assíncrona leve por revisor de domínio, catálogo, estágio declarado, depreciação de 6 a 12 meses como ordem de grandeza | Subir para o nível seguinte se houver consumidor que você não controla |
| API consumida por parceiros ou pelo público | Revisão de design obrigatória antes da publicação, nomes registrados, política de mudança escrita, depreciação longa (12 a 24 meses como ordem de grandeza), acordo de prazo com parceiros | Não publicar; manter em estágio experimental com lista fechada de usuários |
| Funcionalidade nova com público pequeno e requisitos instáveis | Estágio alfa ou experimental, lista de consumidores conhecidos, contato direto | Se já há público amplo e design completo, vá direto a beta |
| Design completo, público amplo, ainda há dúvida sobre ergonomia | Beta ou prévia com prazo e critério de promoção | Se não há dúvida e há garantia a dar, estável |
| Beta ou prévia chegou ao prazo sem problemas abertos | Promover a estável | Retirar, ou prorrogar uma vez com justificativa e nova data |
| Quebra necessária em API estável | Nova versão maior, antiga entra em depreciação (ver [16](./16-versionamento-de-api.md) e [17](./17-deprecacao-e-sunset.md)) | Se a quebra for de segurança ou legal, aplicar com comunicação máxima, sem promessa de prazo |
| Regra do guia gera exceções frequentes | Reescrever a regra ou o objetivo dela | Manter e tratar exceções como raras |
| Regra é mecanicamente verificável | Automatizar e bloquear na integração contínua | Deixar para a revisão humana e listar no guia como regra social |
| Revisão leva mais que cerca de uma semana ou vira fila | Distribuir revisores por domínio, automatizar mais, revisar de forma assíncrona | Manter o modelo |
| Decidir retirar uma versão ou operação | Usar consumidores ativos por versão e operação como entrada; avisar quem ainda usa | Sem dados de uso por consumidor, instrumentar antes de decidir |

> Nota (posição minoritária): algumas organizações escolhem versionamento por data (consumidor fixa uma versão datada) com prévias datadas no lugar de alfa e beta, em vez de canais por versão maior. O modelo por canal é a recomendação dominante nas fontes consultadas para quem tem um único contrato vivo por estágio; o por data atende bem a quem precisa de muitas versões coexistentes e dá ao consumidor controle explícito do momento de migrar. Ver [16](./16-versionamento-de-api.md).

> Nota (posição minoritária): parte das fontes de governança aceita que equipes publiquem em um estágio inicial sem nenhuma revisão formal enquanto a lista de consumidores couber em uma conversa; outras exigem revisão leve mesmo para uso interno entre equipes. A posição adotada aqui (revisão proporcional ao público) cobre ambas.

> Nota (limite das fontes): os limiares numéricos de uso (por exemplo, retirada viável quando a versão nova tem cerca de 70% dos consumidores) e os prazos de depreciação por público vêm de práticas de mercado relatadas por fornecedores e de um relato de campo, não de padrões formais. Use-os como ponto de partida e calibre com os consumidores reais.

## Checklist

**Ao planejar**

- [ ] O guia de estilo existe, cada regra tem objetivo declarado e força (obrigatória, recomendada, opcional).
- [ ] As regras mecânicas viraram verificações automatizadas rodando no editor e na integração contínua.
- [ ] Está definido o público de cada API e o nível de rigor correspondente.
- [ ] Os estágios de maturidade usados pela organização estão publicados, com a promessa, o prazo e o critério de saída de cada um.
- [ ] Há dono nomeado, contato e identificador imutável por API.
- [ ] O catálogo é gerado a partir dos contratos publicados e mostra dono, público, estágio, política de mudança e última revisão.
- [ ] Existe processo de revisão de design com revisores de domínio e meta de tempo de ciclo.
- [ ] O uso é medido por consumidor identificado e por operação desde o primeiro dia.
- [ ] O caminho para propor mudança no guia e o processo de exceção estão escritos.

**Ao revisar**

- [ ] O contrato passa no conjunto de regras obrigatórias sem renúncias não registradas.
- [ ] Vocabulário, modelo de recursos e formato de erro foram avaliados por humanos, com a participação de quem representa o negócio e os consumidores.
- [ ] A API não duplica funcionalidade de outra já catalogada; modelos e parâmetros comuns são reutilizados, não copiados.
- [ ] O estágio declarado corresponde à realidade (nada "beta" há anos; nada "estável" sem política de depreciação definida).
- [ ] Funcionalidade depreciada não foi promovida de estágio.
- [ ] A mudança de público (se houve) disparou nova revisão.
- [ ] Antes de retirar algo, há lista dos consumidores ativos da versão ou operação e comunicação a cada um.
- [ ] A revisão foi concluída no prazo-meta e firme só no que afeta cliente e segurança, leve em estilo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Revisão de design só depois que o serviço já está em produção | Exigir contrato revisado antes da implementação; revisão contínua por revisores de domínio |
| Fila de revisão em um comitê central, equipes esperando semanas | Distribuir autoridade a revisores de domínio, automatizar o mecânico, revisar de modo assíncrono, medir o tempo de ciclo |
| Guia de estilo com centenas de regras ninguém lê | Podar: manter regras ligadas a objetivos; automatizar o verificável; mover o resto a guias de orientação |
| Mesmas discussões de convenção em toda revisão | Registrar a decisão no guia e na verificação automática |
| Linter só roda manualmente ou só no fim | Executar no editor e na integração contínua; bloquear apenas regras obrigatórias |
| Linter tratado como substituto da revisão humana | Manter revisão para modelo, negócio e adequação; usar o linter para sinalizar padrões que merecem conversa |
| Catálogo mantido em planilha ou wiki, defasado | Gerar o catálogo no deploy a partir do contrato |
| API sem dono ou com dono que saiu da empresa | Dono por equipe (não por pessoa), verificação periódica de contato, retirada de APIs órfãs |
| Beta que dura anos e ninguém consegue retirar | Prazo e critério de saída na criação; promover ou retirar na data |
| Rótulo "estável" sem processo de depreciação | Definir o processo e o prazo mínimo ao marcar estável |
| Mesmo rigor para toda API, pesado demais para internas ou frouxo para públicas | Escalonar por público |
| Datas de retirada prorrogadas em sequência | Aplicar a data; exceção única, justificada e registrada |
| Retirada decidida por baixo tráfego, sem saber quem usa | Instrumentar por consumidor e operação; avisar os usuários identificados antes |
| Métrica de uso só agregada por API | Quebrar por consumidor, versão e operação |
| Guia imposto retroativamente a todas as APIs vivas | Aplicar a APIs novas; recomendar às existentes; reservar quebra a motivos fortes |
| Regra mudada por vontade de um especialista | Mudança por proposta, evidência de problema real e decisão por consenso entre árbitros |

## Exemplo agnóstico

Metadados mínimos de uma API, publicados com o contrato e indexados pelo catálogo:

```
api:
  id: "7f3c9e1a-...-b2"            # imutável; não muda se o nome mudar
  nome: "pedidos"
  dono: { equipe: "equipe-pedidos", contato: "pedidos@exemplo" }
  publico: "interno-empresa"        # componente | unidade | empresa | parceiro | publico
  estagio: "beta"                   # alfa | beta | estavel | depreciada
  estagio_desde: "2026-09-01"
  estagio_prazo: "2026-12-01"       # beta tem data de promoção ou retirada
  politica_de_mudanca:
    quebra_permitida: "com aviso de 90 dias"
    depreciacao_minima_meses: 6
  ultima_revisao_de_design: "2026-08-15"
  versao_do_guia: "2026.2"
```

Pipeline de governança por mudança de contrato:

```
ao_abrir_mudanca(contrato):
    resultado = verificar_regras(contrato, guia.regras_obrigatorias)
    se resultado.violacoes: bloquear(resultado)               # regras mecânicas

    se contrato.publico em {empresa, parceiro, publico} ou contrato.novo:
        pedir_revisao_assincrona(revisores_do_dominio(contrato),
                                 foco = [modelo_de_recursos, erro, autenticacao,
                                         vocabulario, sobreposicao, compatibilidade],
                                 prazo = 5 dias_uteis)

    se contrato.muda_publico_para_mais_amplo:
        exigir_revisao_completa()

    se contrato.estagio == "beta" e hoje > contrato.estagio_prazo:
        abrir_decisao(promover_ou_retirar)

ao_publicar(contrato): catalogo.indexar(contrato.metadados)    # catálogo gerado
```

Insumos de uso para decidir evolução e retirada (por consumidor e operação):

```
uso(janela = 30 dias):
    por (api, versao, operacao, consumidor_id):
        chamadas, erros, ultima_chamada
    derivados:
        consumidores_ativos_por_versao
        operacoes_sem_chamada_na_janela              # candidatas a retirada
        participacao_da_versao_nova                  # aviso sai no anúncio; perto de ~70%, contato direto com o restante
        consumidores_que_ainda_usam_versao_antiga    # lista para contato direto
        tempo_ate_primeira_chamada_bem_sucedida      # qualidade da adoção
```

## Referências

**Livros**

- Winters, Manshreck, Wright, *Software Engineering at Google*, cap. 8 "Style Guides and Rules" — https://abseil.io/resources/swe-book/html/ch08.html — embasa: regras ligadas a objetivos, "rules must pull their weight", consistência, enforcement automatizado, árbitros de estilo, exceções formais e processo de mudança das regras (aplicado aqui a guias de API; o capítulo trata de código, a transposição é nossa).
- Medjaoui, Wilde, Mitra, Amundsen, *Continuous API Management*, 2ª ed. — https://www.oreilly.com/library/view/continuous-api-management/9781492043546/ (não aberto: citado por conhecimento consolidado e pelos resultados de busca da editora; a página e os capítulos retornaram 403) — embasa: ciclo de vida de API como produto e paisagem de APIs em evolução contínua, capítulos de governança e ciclo de vida; regras apoiadas nas demais fontes abertas.

**Artigos/papers**

- InfoQ, "API Design Review Process" — https://www.infoq.com/articles/api-design-review — embasa: quando revisar (cedo, contínuo), quem participa (especialistas de domínio, equipe central de habilitação, produto, negócio), o que revisar, armadilhas e como evitar gargalo.

**Blogs**

- apihandyman.io, "The contributions and limitations of API contract linting in API governance" — https://apihandyman.io/the-contributions-and-limitations-of-api-contract-linting-in-api-governance/ — embasa: o que o linter faz e não faz, linting cedo como professor, bloqueio na integração contínua como último recurso.
- DEV Community, "API Governance at Scale" — https://dev.to/wolyra/api-governance-at-scale-2h08 — embasa: catálogo gerado a partir dos contratos, equipe central de habilitação, revisão firme em decisões de cliente e segurança e leve em estilo, prazos de depreciação por público, não prorrogar datas (relato de campo; números são ordens de grandeza).
- Zuplo, "Monitoring API usage across versions" — https://zuplo.com/learning-center/monitoring-api-usage-across-versions — embasa: métricas por versão, consumidor e endpoint como insumo de depreciação; limiares de adoção citados (fornecedor de produto; tratar como ponto de partida).

**Sites/guias de referência**

- Google AIP-181, Stability levels — https://google.aip.dev/181 — embasa: alfa, beta e estável com suas promessas, prazo de beta (cerca de 90 dias), níveis por interface (experimental, prévia, disponibilidade geral), processo de retirada definido ao marcar estável.
- Google AIP-185, API versioning — https://google.aip.dev/185 — embasa: canais de estabilidade por versão maior, versionamento por interface com prévias datadas, funcionalidade depreciada não é promovida, 180 dias recomendados para remover beta.
- Google AIP-1, AIP purpose and guidelines — https://google.aip.dev/1 — embasa: processo de governança por proposta (estados rascunho, em revisão, aprovado, substituído), editores como aprovadores, escalonamento e regra de mudança fundamental por novo documento.
- Zalando RESTful API Guidelines — https://opensource.zalando.com/restful-api-guidelines/ — embasa: níveis MUST/SHOULD/MAY, contrato primeiro, revisão leve para APIs externas ao componente, classificação de público em cinco níveis, identificador imutável e contato do dono, verificação automática, nova revisão ao se tornar externa, guia não retroativo.
- Thoughtworks Technology Radar, "Lightweight approach to RFCs" — https://www.thoughtworks.com/radar/techniques/lightweight-approach-to-rfcs — embasa: processo leve de proposta e decisão transparente, com escopo estreito e modelo simples.
