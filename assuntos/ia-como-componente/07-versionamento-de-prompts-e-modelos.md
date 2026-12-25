---
assunto: ia-como-componente
topico: versionamento-de-prompts-e-modelos
resumo: "Tratar prompt, modelo, parâmetros, ferramentas e índices como uma configuração versionada única: fixar versões, migrar com avaliação de regressão, liberar e reverter gradualmente e reproduzir respostas passadas."
quando_ler: "ao integrar um modelo de linguagem em produção, ao definir onde moram os prompts, ao receber aviso de depreciação do provedor ou ao trocar de versão de modelo"
relacionados: [ia-como-componente/03-integracao-com-modelos-de-linguagem, ia-como-componente/05-engenharia-de-prompts-e-de-contexto, ia-como-componente/06-escolha-e-adaptacao-de-modelos, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/20-fallback-roteamento-e-confiabilidade-de-inferencia, ia-como-componente/23-observabilidade-de-aplicacoes-de-ia, ia-como-componente/26-ciclo-de-vida-de-modelos-de-aprendizado-de-maquina, entrega-continua, apis-e-contratos, infraestrutura-e-runtime]
---
# Versionamento de prompts e modelos

## Conceitos

**Comportamento é função de uma configuração, não de um arquivo.** A resposta de um componente de IA depende de: versão exata do modelo, texto do prompt (sistema, usuário, exemplos), parâmetros de geração, definições de ferramentas e esquemas de saída, regras de montagem de contexto, índice e parâmetros de recuperação (modelo de embedding, particionamento, filtros), e pré/pós-processamento. Alterar qualquer um muda o comportamento ("mudar qualquer coisa muda tudo"). Versionar só o texto do prompt é versionar uma fração da causa.

**Release de comportamento (bundle).** Unidade versionada e imutável que agrupa todos os itens acima, com identificador único. Todo pedido em produção executa exatamente um bundle, e o identificador viaja no registro da chamada. É o análogo do artefato de build em entrega de software.

**Três fontes de mudança, com controle diferente:**

| Fonte | Quem controla | Aviso | Risco |
|---|---|---|---|
| Edição de prompt, parâmetros, ferramentas | Seu time | Nenhum necessário | Regressão introduzida por você |
| Troca deliberada de versão de modelo | Seu time | Nenhum necessário | Prompts não são portáveis entre modelos |
| Mudança do provedor sob o mesmo nome (alias móvel, infraestrutura, filtros) | Provedor | Nenhum ou tardio | Regressão sem causa no seu repositório |
| Depreciação e aposentadoria de versão | Provedor | Prazo anunciado | Interrupção forçada em data fixa |

**Alias móvel versus versão fixada.** Alias móvel aponta para "o modelo atual" e muda sem ação sua. Versão fixada (instantâneo datado) mantém os pesos estáveis até a aposentadoria. Fixar elimina a troca de pesos sob o mesmo nome. Não elimina mudança de infraestrutura, de filtros ou de plataforma de hospedagem, que já degradou por semanas respostas de versões fixas, nem a aposentadoria, que vira prazo conhecido.

**Ciclo de vida de versão no provedor.** Em geral: ativa, depreciada (aposentadoria anunciada, ainda utilizável) e desligada (requisições recusadas). Há prazos mínimos publicados que variam por classe de modelo, e modelos em pré-lançamento podem ser retirados com aviso curto. Modelos ajustados (fine-tuned) seguem o cronograma do modelo base: a aposentadoria da base invalida o seu ajuste e exige refazê-lo.

**Reprodutibilidade em sistemas não determinísticos.** O objetivo não é saída idêntica byte a byte (veja [não determinismo](./02-nao-determinismo-e-modos-de-falha-de-modelos.md)), e sim reconstruir exatamente a configuração e as entradas que produziram uma resposta, para investigar, repetir e comparar. Isso exige registrar o bundle, as entradas efetivas (contexto montado, trechos recuperados, resultados de ferramentas), a semente quando suportada e a saída.

**Registro (registry).** Repositório com metadados e histórico de versões, estágios (rascunho, candidato, produção, arquivado), vínculo com resultados de avaliação e ponteiro para a versão anterior (reversão). Aplica-se a prompts, a bundles e a modelos próprios.

## Regras

1. **DEVE** versionar prompt, modelo, parâmetros de geração, definições de ferramentas, esquemas de saída e configuração de recuperação como um único bundle imutável com identificador. Porque: o comportamento só é reproduzível e atribuível quando a causa inteira tem um nome.
2. **DEVE** fixar a versão datada do modelo em produção e proibir alias móvel fora de ambientes de experimentação; e **DEVE** reexecutar uma amostra fixa em cadência regular também com versão datada, registrando por chamada a plataforma ou região que atendeu. Porque: o provedor pode alterar o comportamento sob o mesmo nome sem aviso, por troca de pesos ou por defeito de infraestrutura.
3. **DEVE** registrar, em toda chamada, o identificador do bundle, a versão efetiva do modelo devolvida pelo provedor e os parâmetros usados. Porque: sem isso nenhuma resposta passada pode ser explicada ou reproduzida.
4. **DEVE** inventariar todos os modelos e versões em uso, com data de aposentadoria conhecida e responsável, e monitorar os avisos de depreciação do provedor (página pública, e-mail e, quando houver, campo de data de desligamento na API de listagem). Porque: aposentadoria tem data fixa e a migração leva mais tempo que trocar um nome.
5. **DEVE** tratar toda troca de versão de modelo como migração com avaliação de regressão antes do tráfego real, nunca como troca de configuração. Porque: prompts ajustados para um modelo podem piorar em outro (queda de 10% em classificação de intenção já foi relatada em migração).
6. **DEVE** executar o conjunto de avaliação (veja [avaliação](./08-avaliacao-de-sistemas-de-ia.md)) em toda mudança de qualquer item do bundle, inclusive edição de uma frase do prompt. Porque: a mudança de prompt é mudança de código com efeito não local.
7. **DEVE** ter reversão testada: o bundle anterior permanece implantável e a reversão é uma troca de ponteiro, sem rebuild. Porque: regressão de qualidade costuma ser percebida horas depois, quando já há tráfego.
8. **DEVERIA** manter prompts como artefatos de texto em arquivos versionados no repositório de código quando o ciclo de mudança é igual ao do código, e promover para um registro próprio quando precisar de edição por não engenheiros, liberação independente do deploy ou ligação com resultados de avaliação. Porque: cada local tem custo; a escolha segue quem muda o prompt e com que frequência.
9. **DEVERIA** liberar bundle novo de forma gradual (sombra, depois fração do tráfego, depois total) com métricas de qualidade, custo e latência comparadas ao bundle vigente. Porque: avaliação offline não cobre a distribuição real de entradas.
10. **DEVERIA** manter um pipeline sombra que reexecuta amostras de produção com a versão mais recente disponível do modelo e compara com a vigente. Porque: antecipa regressões e dá meses de margem antes de uma aposentadoria.
11. **DEVERIA** abstrair o modelo atrás de uma interface própria e manter o prompt específico de modelo como dado, não como código espalhado. Porque: reduz o custo de trocar de modelo ou de provedor (veja [integração](./03-integracao-com-modelos-de-linguagem.md)).
12. **DEVERIA** versionar o índice de recuperação junto ao modelo de embedding que o gerou e reindexar por completo ao trocar de embedding. Porque: vetores de modelos diferentes não são comparáveis (veja [embeddings](./11-embeddings-e-busca-vetorial.md)).
13. **DEVERIA** preservar o texto do prompt como modelo com variáveis nomeadas, separado dos dados do usuário, e versionar o modelo (template) e não a string final. Porque: permite diff legível e evita registrar dados pessoais no histórico de versões.
14. **EVITAR** editar prompt diretamente em produção por console ou banco sem passar por versão, avaliação e promoção. Porque: cria estado não rastreável e impede reversão.
15. **EVITAR** reutilizar o identificador de uma versão para conteúdo diferente. Porque: invalida a rastreabilidade dos registros passados.
16. **EVITAR** depender de modelos marcados como pré-lançamento ou experimentais em caminho crítico. Porque: podem ser retirados com aviso de poucas semanas.
17. **DEVE** armazenar o resultado de avaliação de cada bundle junto ao seu registro e usar limiares de aprovação definidos como decisão de produto. Porque: promoção sem evidência vira opinião; limiar em 100% raramente é viável.
18. **DEVE** definir retenção e proteção dos registros de reprodução (entradas efetivas e saídas) conforme as regras de dados pessoais (veja [privacidade](./25-privacidade-e-governanca-de-dados-em-ia.md)). Porque: reprodutibilidade exige guardar entradas, que podem conter dados sensíveis.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Produção chama modelo de provedor externo | Fixar versão datada, registrá-la por chamada e reexecutar amostra fixa em cadência regular, com alerta em desvio | Se o provedor só oferece alias móvel, a mesma avaliação com cadência maior |
| Prompt muda com o mesmo ritmo do código e só engenheiros editam | Arquivos no repositório, revisão por pull request, bundle gerado no build | Registro próprio com estágios, permissões e vínculo com avaliações |
| Time de produto ou domínio precisa editar prompt sem deploy | Registro de prompts com promoção por ambiente, avaliação obrigatória no portão e auditoria | Manter no repositório e aceitar o ciclo de deploy |
| Aviso de depreciação recebido | Abrir migração com prazo interno bem anterior ao desligamento; rodar o conjunto de avaliação no substituto | Se o substituto regride, reajustar prompt, avaliar outro candidato ou ajustar de novo o modelo (veja [escolha e adaptação](./06-escolha-e-adaptacao-de-modelos.md)) |
| Troca de versão dentro da mesma família | Mesmo rito de migração (avaliação, sombra, gradual) | Nunca promover direto por "ser a mesma família" |
| Mudança afeta só parâmetros de geração | Tratar como novo bundle e avaliar | Não editar parâmetro em tempo de execução fora do bundle |
| Regressão detectada após liberação | Reverter o ponteiro para o bundle anterior primeiro, investigar depois | Se o anterior foi aposentado, acionar o plano de contingência (modelo alternativo, veja [fallback](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md)) |
| Modelo próprio treinado ou ajustado | Registro de modelos com linhagem (dados, código, hiperparâmetros, métricas) e ponteiro para o anterior (veja [ciclo de vida](./26-ciclo-de-vida-de-modelos-de-aprendizado-de-maquina.md)) | Para modelo de terceiros, registrar apenas identificador do provedor e data de aposentadoria |
| Sistema sem avaliação automatizada | Construir primeiro um conjunto mínimo de casos antes de qualquer migração | Sem isso, migração é aposta; congelar e documentar o risco |
| Requisito regulatório ou de auditoria de decisões | Registro completo de reprodução (bundle, entradas efetivas, saída), retenção definida | Registro mínimo (identificadores e hash) quando as entradas não podem ser guardadas |

> Nota (posição minoritária): parte dos praticantes defende manter prompts sempre no repositório de código, tratando um registro separado como complexidade desnecessária. A posição dominante é híbrida: o repositório é o padrão e o registro próprio entra quando há editores não engenheiros, liberação independente ou necessidade de ligar versões a avaliações. Outra divergência: algumas fontes não tratam o versionamento de prompt como tema próprio e o resolvem apenas com testes disparados por mudança e métricas guardadas junto às versões; o ponto comum é que toda alteração de prompt deve disparar avaliação e deixar rastro.

## Checklist

**Ao planejar**

- [ ] Definido o conteúdo do bundle (modelo, prompt, parâmetros, ferramentas, esquemas, recuperação, pré e pós-processamento).
- [ ] Escolhido o local dos prompts (repositório, configuração ou registro) com justificativa de quem edita e com que frequência.
- [ ] Versão do modelo fixada e inventário de modelos com data de aposentadoria e responsável.
- [ ] Conjunto de avaliação mínimo existente antes da primeira liberação (veja [avaliação](./08-avaliacao-de-sistemas-de-ia.md)).
- [ ] Estratégia de liberação definida (sombra, fração de tráfego, critérios de promoção e de reversão).
- [ ] Plano de reversão e de contingência caso a versão anterior seja aposentada.
- [ ] Política de registro de reprodução e retenção alinhada à privacidade.
- [ ] Rotina de monitoramento de avisos de depreciação do provedor.

**Ao revisar**

- [ ] Toda chamada registra identificador do bundle e versão efetiva do modelo.
- [ ] Nenhum alias móvel em produção.
- [ ] Mudança de prompt, parâmetro ou ferramenta passou pelo mesmo caminho: revisão, avaliação, promoção.
- [ ] Resultado de avaliação ligado ao bundle e comparado ao vigente.
- [ ] Bundle anterior ainda implantável; reversão exercitada em ambiente de teste.
- [ ] Índice de recuperação corresponde ao modelo de embedding registrado.
- [ ] Prazo de aposentadoria de cada modelo está a mais de um ciclo de migração de distância, ou há migração aberta.
- [ ] Registros de reprodução não expõem dados pessoais além do necessário.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Prompt editado em console ou tabela de produção sem histórico | Mover para versão imutável com promoção; bloquear escrita direta |
| Qualidade cai "do nada" sem commit correspondente | Fixar versão datada; reexecutar amostra fixa periodicamente para detectar mudança do provedor |
| Aposentadoria descoberta pelo erro em produção | Inventário com datas, alerta de depreciação, migração antecipada |
| Prompt versionado, mas modelo e parâmetros fora do versionamento | Promover o bundle como unidade |
| Troca de modelo feita alterando só o nome em configuração | Rito de migração com avaliação e liberação gradual |
| Prompt idêntico copiado para vários modelos sem teste | Prompt específico por modelo, avaliado separadamente |
| Reversão exige rebuild ou reescrita manual do prompt | Ponteiro para bundle anterior imutável |
| Impossível explicar uma resposta de três meses atrás | Registrar bundle, entradas efetivas e saída com retenção definida |
| Versões nomeadas "v2-final-novo" sem ordem ou significado | Identificador monotônico ou hash de conteúdo, com changelog |
| Índice vetorial reaproveitado após trocar o modelo de embedding | Reindexar e versionar índice junto ao embedding |
| Migração sem conjunto de avaliação, validada "olhando alguns exemplos" | Construir conjunto mínimo e usar como portão |
| Dependência de modelo de pré-lançamento em fluxo crítico | Usar versão estável; manter pré-lançamento só em experimentos |
| Avaliação só offline, sem métricas em produção após liberar | Liberação gradual com métricas online (veja [avaliação online](./10-avaliacao-online-e-feedback-em-producao.md)) |

## Exemplo agnóstico

Esquema neutro do bundle e do ciclo de promoção.

```text
bundle {
  id:            "assistente-suporte@2026-11-14.3"     # imutável
  modelo:        { provedor: P, versao_datada: "M-2026-08-07" }
  parametros:    { max_saida: 2000, esforco_raciocinio: "baixo" }   # temperatura e semente só onde o modelo aceita
  prompt:        { template_id: "suporte-triagem", versao: 17, hash: "ab12..." }
  ferramentas:   [ { nome: "buscar_pedido", esquema_hash: "c3d4..." } ]
  saida:         { esquema_hash: "e5f6..." }
  recuperacao:   { indice: "kb@2026-11-10", embedding: "E-2026-03", top_k: 5 }
  avaliacao:     { conjunto: "suporte-v9", aprovado_em: "2026-11-14", metricas: {...} }
  anterior:      "assistente-suporte@2026-10-30.1"
}

# Em tempo de execução
funcao atender(pedido):
    b = resolver_bundle(ambiente, pedido.usuario)       # ponteiro do ambiente + fração do tráfego
    contexto = montar_contexto(b.recuperacao, pedido)
    resposta = chamar_modelo(b.modelo, render(b.prompt, contexto), b.parametros)
    registrar(pedido.id, b.id, resposta.versao_efetiva_modelo, contexto.ids, resposta,
              plataforma, regiao)                           # onde a chamada foi atendida
    se resposta.versao_efetiva_modelo != b.modelo.versao_datada: alertar("deriva de versão")
    retornar validar(resposta, b.saida)

# Promoção
promover(candidato):
    r = rodar_avaliacao(candidato, conjunto_atual)
    exigir r.metricas >= limiar_definido e r.nao_inferioridade_demonstrada e r.sem_regressao_em_casos_criticos
    liberar_sombra(candidato)                           # sem efeito ao usuário
    liberar_fracao(candidato, 5%), depois 25%, depois 100%
    se metrica_online_pior_que(vigente, tolerancia): reverter(ponteiro = candidato.anterior)

# Reprodução de resposta passada
reproduzir(pedido_id):
    reg = ler_registro(pedido_id)                       # bundle, entradas efetivas, semente
    exigir existe(reg.bundle) e disponivel(reg.bundle.modelo)
    retornar chamar_modelo(reg.bundle.modelo, reg.prompt_renderizado, reg.parametros)
    # equivalência estatística, não identidade de bytes
```

Migração por aposentadoria: abrir ticket quando o aviso chega; rodar o conjunto de avaliação no substituto; ajustar o prompt por modelo; liberar em sombra e depois gradual; remover o modelo antigo do inventário somente após a data de corte e com o bundle anterior arquivado.

## Referências

**Livros**

- Chip Huyen, *AI Engineering* (O'Reilly, 2025), página oficial do livro — https://huyenchip.com/books/ — embasa: o escopo do livro (construir aplicações sobre modelos de fundação, avaliação, padrões de aplicação). Sumário e capítulos de engenharia de prompt, avaliação e arquitetura de aplicação não abertos: citado por conhecimento consolidado (não aberto: citado por conhecimento consolidado), capítulos sobre engenharia de prompt (incluindo organizar e versionar prompts) e sobre arquitetura e feedback de usuário; as regras 1, 6 e 8 também estão confirmadas nas fontes abertas abaixo.

**Artigos/papers**

- Chen, Zaharia, Zou, *How Is ChatGPT's Behavior Changing over Time?* — https://arxiv.org/abs/2307.09009 — embasa: mudança substancial de comportamento do "mesmo" serviço em poucos meses; necessidade de monitoramento contínuo (regras 2, 10).
- Sculley et al., *Hidden Technical Debt in Machine Learning Systems* (NeurIPS 2015), resumo — https://papers.nips.cc/paper_files/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html — embasa: entrelaçamento, dependências de dados e problemas de configuração como fatores de dívida (regra 1; apenas o resumo foi aberto).
- Mitchell et al., *Model Cards for Model Reporting* — https://arxiv.org/abs/1810.03993 — embasa: documentação curta que acompanha o modelo, com uso pretendido e condições de avaliação (registro de modelos, regra 17; a página aberta não detalha campos de versão).

**Blogs**

- Yan, Bischof, Frye, Husain, Liu, Shankar, *What We Learned from a Year of Building with LLMs* — https://applied-llms.org/ — embasa: fixar versões de modelo, pipeline sombra com versões recentes, prompts não portáveis, regressão de 10% em migração, evals antes e depois da migração, testes disparados por qualquer mudança de pipeline (regras 2, 5, 6, 10).
- Anthropic, *A postmortem of three recent issues* — https://www.anthropic.com/engineering/a-postmortem-of-three-recent-issues — embasa: três defeitos de infraestrutura degradaram respostas entre agosto e setembro de 2025 sem troca de versão (consulta em 25 de dezembro de 2026).
- Hamel Husain, *Your AI Product Needs Evals* — https://hamel.dev/blog/posts/evals/ — embasa: guardar métricas junto às versões de testes e prompts, evals a cada mudança de código, limiar de aprovação como decisão de produto (regras 6, 17).
- Martin Fowler (Sato, Wider, Windheuser), *Continuous Delivery for Machine Learning* — https://martinfowler.com/articles/cd4ml.html — embasa: código, modelo e dados como três eixos de mudança; artefato versionado e reproduzível; lacunas de proveniência (regras 1, 3).

**Sites/guias de referência**

- Google Cloud, *MLOps: Continuous delivery and automation pipelines in machine learning* — https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning — embasa: registro de modelos, armazenamento de metadados com versões, ponteiro para o modelo anterior para reversão, níveis de maturidade, rastreabilidade de linhagem (regras 7, 17; linhagem de modelos próprios).
- OpenAI, *Deprecations* — https://developers.openai.com/api/docs/deprecations — embasa: estados ativo, depreciado e desligado; prazos mínimos por classe de modelo; aviso curto para pré-lançamentos; instantâneos datados versus alias; ajustes seguem o cronograma do modelo base; campo de data de desligamento na listagem; recomendação de comparar saídas, latência e custo no substituto (regras 2, 4, 5, 16).
