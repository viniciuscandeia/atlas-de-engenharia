---
assunto: custo-e-eficiencia
topico: sustentabilidade-e-carbono
resumo: "Trata a pegada de carbono como requisito de arquitetura: fontes de emissão, medição por unidade funcional, técnicas de redução (eficiência, utilização, hardware, carbono-consciência, dados) e conflitos com custo."
quando_ler: "ao definir requisitos não funcionais de sustentabilidade, escolher regiões e horários de execução, projetar cargas adiáveis ou reportar a pegada de um sistema"
relacionados: [custo-e-eficiencia/01-fundamentos-de-custo-como-requisito-de-arquitetura, custo-e-eficiencia/04-economia-unitaria, custo-e-eficiencia/08-dimensionamento-orientado-a-custo, custo-e-eficiencia/09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo, custo-e-eficiencia/10-trade-off-custo-desempenho-e-confiabilidade, custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados, custo-e-eficiencia/13-custo-de-rede-e-transferencia-de-dados, custo-e-eficiencia/16-desperdicio-de-recursos, custo-e-eficiencia/18-antipadroes-e-criterios-de-decisao-em-custo-e-eficiencia]
---
# Sustentabilidade e carbono em software

## Conceitos

**Por que é requisito de arquitetura.** Quase toda a pegada de um sistema é decidida no desenho: quanto hardware fica reservado, em que região e horário roda, quanto dado se move e se guarda, quanto trabalho o dispositivo do usuário faz. Corrigir depois custa mais, como em custo e desempenho. A pegada entra como atributo de qualidade com métrica, meta e revisão, no mesmo nível de [custo](./01-fundamentos-de-custo-como-requisito-de-arquitetura.md).

**Energia e potência.** Potência (W) é a taxa instantânea; energia (kWh) é potência integrada no tempo. A emissão vem da energia, não da potência. Reduzir o tempo em que o hardware fica ligado reduz energia tanto quanto reduzir a potência.

**Proporcionalidade energética.** Um servidor ideal consumiria potência proporcional ao trabalho feito. Medições publicadas em 2007 mostravam servidores consumindo cerca de metade da potência máxima quase sem trabalho e operando entre 10% e 50% de utilização, faixa em que a eficiência energética (trabalho por joule) caía para menos da metade da eficiência de pico. Os números variam com a geração do equipamento: meça o seu. A direção se mantém. Consequência: **a energia por unidade de trabalho cai fortemente quando se aumenta a utilização**, e uma máquina ociosa e ligada é desperdício quase integral de energia e de carbono incorporado. Com potência ociosa de metade da máxima, duas máquinas a 30% gastam mais que uma a 60%.

**Eficiência da instalação.** O consumo do equipamento de TI é multiplicado por um fator de sobrecarga da instalação (refrigeração, distribuição elétrica), a eficiência no uso de energia (PUE: energia total da instalação dividida pela energia dos equipamentos de TI; 1,0 é o ideal). Valores típicos de grandes provedores ficam perto de 1,1 a 1,2; instalações próprias costumam ser piores. O PUE é propriedade do local, não do software, mas entra na conta.

**Carbono operacional.** Emissão da eletricidade consumida em operação: `O = E × I`, onde `E` é energia (kWh) e `I` é a intensidade de carbono da eletricidade (gCO2e/kWh).

**Intensidade de carbono da eletricidade.** Varia com a região (matriz energética), a hora (sol, vento, demanda) e a estação. Há duas leituras:

- **média**: emissão total da rede dividida pela energia consumida; usada em inventários e relatórios.
- **marginal**: emissão da usina que atende a demanda adicional (normalmente despachável e fóssil); mede o efeito de consumir um kWh a mais ou a menos.
A intensidade pode ser calculada por produção local ou por consumo (considerando importação entre redes), e com ou sem emissões do ciclo de vida das usinas. Dados horários, com previsão, existem para muitas regiões; dados anuais escondem a variação diária.

**Carbono incorporado (embodied).** Emissões de fabricação, transporte e descarte do hardware, emitidas antes do primeiro uso. Para equipamentos modernos de data center e móveis, a fabricação e a infraestrutura dominam a pegada de ciclo de vida, enquanto as emissões operacionais caem com a eficiência. Rateio ao software: `M = TE × (tempo reservado / vida útil esperada) × (recursos reservados / recursos totais)`. Dois efeitos práticos: hardware ocioso tem carbono incorporado sem benefício, e **estender a vida útil e aumentar a utilização amortiza o incorporado**. Em redes com muita energia limpa, o incorporado passa a pesar mais que o operacional.

**Escopos de emissão (padrão de contabilidade corporativa de gases de efeito estufa).**

- Escopo 1: emissões diretas (combustão própria, geradores).
- Escopo 2: eletricidade, vapor e refrigeração comprados.
- Escopo 3: toda a cadeia de valor, incluindo fabricação de hardware, serviços de terceiros e uso do produto pelos clientes (inclui o dispositivo do usuário).
Para um time que usa nuvem, a operação do provedor aparece como escopo 3 do cliente, e o provedor reporta escopo 1 e 2. Contabilidade **baseada em localização** usa a intensidade da rede onde a energia foi consumida; **baseada em mercado** reflete contratos de compra de energia renovável e certificados. A métrica de software abaixo usa só a baseada em localização.

**Métrica de intensidade de carbono de software.** Taxa, não total: `SCI = ((E × I) + M) por R`, onde `R` é a unidade funcional (usuário, requisição, transação, tarefa em lote). Regras da especificação: fronteira declarada (computação, armazenamento, rede, monitoramento, pipelines, máquinas ociosas e de redundância, dispositivos finais); mesma unidade `R` em todos os componentes; linha de base com mesma metodologia; apenas ações que eliminam emissão reduzem o escore, e compensações, créditos e certificados de energia renovável não entram; divulgar escore, fronteira e metodologia. Um escore igual a zero é inatingível.

**Eficiência de carbono, de energia e de hardware.** Três alavancas distintas:

1. **Eficiência energética**: menos energia por unidade de trabalho (código, algoritmos, formato de dados, hardware eficiente).
2. **Carbono-consciência**: mesma energia, executada quando e onde a rede é mais limpa.
3. **Eficiência de hardware**: menos hardware reservado por unidade de trabalho (utilização, vida útil, dimensionamento).
Nenhuma substitui as outras, e podem conflitar.

**Deslocamento e modelagem de demanda.** *Deslocamento no tempo* adia ou interrompe cargas flexíveis para janelas de baixa intensidade. *Deslocamento no espaço* roda a carga em regiões mais limpas. *Modelagem de demanda* (demand shaping) faz o próprio software entregar menos (ou menor qualidade) quando a rede está suja e mais quando está limpa, automaticamente ou por escolha do usuário.

**Divisão entre operação e hardware.** As fontes de emissão de um sistema são: (a) eletricidade dos servidores, rede e armazenamento do provedor; (b) carbono incorporado desse hardware e das instalações; (c) energia da rede entre data center e usuário; (d) dispositivo do usuário (energia e incorporado, em geral o maior componente de incorporado em sistemas de consumo); (e) pipelines de desenvolvimento, testes e ambientes não produtivos. Não há proporção universal: depende da matriz da região, da utilização e do tipo de carga. Em regiões limpas e com hardware pouco utilizado, o incorporado domina; em regiões sujas com hardware bem utilizado, o operacional domina.

## Regras

1. **DEVE** declarar a pegada como requisito não funcional com métrica por unidade funcional (ex.: gCO2e por transação) e fronteira explícita, não como total absoluto isolado. Porque: o total cresce com o negócio e esconde ganhos de eficiência; a taxa permite comparar versões e detectar regressões. Ver [economia unitária](./04-economia-unitaria.md).
2. **DEVE** escolher uma única unidade funcional para toda a fronteira e converter os componentes que usam outra, divulgando os fatores de conversão. Porque: escores só se somam com a mesma unidade.
3. **DEVE** incluir na fronteira capacidade ociosa, redundância, ambientes não produtivos, monitoramento, pipelines e dispositivo do usuário quando relevantes. Porque: a energia e o incorporado dessas parcelas são reais e frequentemente maiores que a parcela "útil".
4. **DEVE** medir a linha de base antes de otimizar e comparar com a mesma metodologia depois. Porque: sem linha de base não há como provar redução nem detectar regressão.
5. **DEVE** priorizar, nesta ordem, eliminar trabalho e recursos desnecessários, aumentar a utilização, e só então deslocar carga no tempo e no espaço. Porque: eliminar reduz energia e incorporado; deslocar reduz só a intensidade e depende da variação da rede.
6. **DEVE** tratar utilização como alavanca de carbono: dimensionar para alta utilização média, escalar para baixo na baixa demanda e desligar o que não é usado. Porque: a energia por trabalho é muito pior em baixa utilização e o hardware ocioso carrega incorporado sem uso. Ver [dimensionamento](./08-dimensionamento-orientado-a-custo.md) e [elasticidade](./09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo.md).
7. **DEVE** projetar cargas flexíveis (lotes, treinamentos, reindexações, geração de relatórios, backups, atualizações, transcodificação) com janela de execução em vez de horário fixo, e parametrizar a janela. Porque: é o caso de maior retorno do deslocamento no tempo e custa pouco quando previsto desde o início.
8. **DEVE** documentar a política de região: escolher a região de execução considerando intensidade média anual, latência, residência de dados e disponibilidade. Porque: a região é a decisão única de maior efeito espacial e a mais cara de reverter.
9. **DEVE** descrever resultados com fronteira, método, fonte dos dados de intensidade e incertezas, e usar apenas reduções reais (sem contar compensações) na comunicação técnica. Porque: alegações sem método são não verificáveis e configuram alegação enganosa.
10. **DEVERIA** usar intensidade horária previsível para decidir deslocamentos, com fallback seguro (executar no prazo se a previsão falhar). Porque: erro de previsão reduz o ganho e a falha de dado não pode quebrar o prazo da carga.
11. **DEVERIA** reduzir dados armazenados, replicados e trafegados: retenção com expiração, compressão, camadas de armazenamento por temperatura de acesso, paginação, cache próximo ao usuário e formatos compactos. Porque: cada byte guardado ocupa hardware e energia continuamente, e cada byte trafegado gasta energia na rede e no dispositivo. Ver [armazenamento](./12-custo-de-armazenamento-e-de-dados.md) e [rede](./13-custo-de-rede-e-transferencia-de-dados.md).
12. **DEVERIA** alinhar níveis de serviço à necessidade real (disponibilidade, latência, redundância): não manter cópias ativas, regiões ou capacidade de pico além do que o requisito justifica. Porque: redundância ociosa e metas excessivas multiplicam hardware e energia. Ver [custo, desempenho e confiabilidade](./10-trade-off-custo-desempenho-e-confiabilidade.md).
13. **DEVERIA** suavizar a demanda com filas, limitação de taxa e buffers para que a capacidade provisionada acompanhe a média e não o pico. Porque: picos finos forçam hardware que passa a maior parte do tempo ocioso.
14. **DEVERIA** estender a vida útil do hardware próprio e preferir reutilização ou geração anterior quando a eficiência energética incremental não compensa o incorporado da troca. Porque: o incorporado é pago na fabricação; trocar cedo só compensa se a economia operacional superar esse custo.
15. **DEVERIA** considerar o dispositivo do usuário: evitar exigir atualização de aparelho, reduzir processamento em segundo plano, tamanho de páginas e telas, e testar em dispositivos antigos. Porque: em produtos de consumo, o dispositivo costuma concentrar a maior fração de incorporado e energia. Detalhes de desempenho de cliente em [arquitetura de clientes](../arquitetura-de-clientes/).
16. **DEVERIA** definir metas relativas (reduzir X% por unidade funcional em Y meses) revisadas como as de custo e desempenho, e incluir sustentabilidade em revisões de arquitetura e de mudança. Porque: sem meta e revisão, a otimização é pontual e regride.
17. **EVITAR** usar compensações, créditos ou certificados de energia renovável para "zerar" a pegada técnica ou para justificar ineficiência. Porque: não reduzem a emissão do sistema e as métricas técnicas os excluem.
18. **EVITAR** deslocar carga para região mais limpa sem checar latência, residência de dados, capacidade e custo de transferência. Porque: o ganho some se a transferência de dados, a replicação ou a ociosidade criada na região de origem superarem a economia.
19. **EVITAR** otimizar para o que é fácil de medir (energia de CPU) ignorando fronteira maior (armazenamento, rede, ociosidade, dispositivo). Porque: otimização local pode piorar o total.
20. **EVITAR** deslocamento temporal de cargas de duração longa e prazo curto como estratégia principal. Porque: cargas longas e contínuas, que dominam o consumo de recursos, aproveitam pouco a variação horária.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há recurso ocioso ou subutilizado de forma persistente | Eliminar ou reduzir (desligar, consolidar, dimensionar menor) antes de qualquer outra técnica | Seguir para a próxima linha |
| Utilização média da frota é baixa (ex.: abaixo de ~40%) e a carga é divisível | Consolidar em menos nós, escalar dinamicamente e usar capacidade compartilhada | Se já é alta, priorizar eficiência do código e dos dados |
| Carga é flexível quanto ao horário (lote, treino, backup, reprocessamento) e a rede local tem variação diária relevante | Deslocar no tempo para janelas de menor intensidade, com prazo máximo e fallback | Se a rede é estável e de baixa intensidade, não vale a complexidade; ganhar por eficiência |
| Carga é flexível quanto ao local, sem restrição de latência ou residência, e há região com intensidade muito menor | Executar na região mais limpa, uma única vez (evitar migrações contínuas) | Manter a região; reduzir energia e utilização |
| Carga é interativa e sensível a latência | Não deslocar; aplicar modelagem de demanda (degradar qualidade ou funcionalidades opcionais) quando a intensidade está alta | Deslocar normalmente se tolerante a atraso |
| A região é limpa e a utilização é baixa | Priorizar utilização e vida útil (reduz incorporado); o operacional já é pequeno | Em região suja, priorizar energia, utilização e escolha de região |
| Reduzir custo e reduzir carbono coincidem (menos recurso, menos dado, desligar ocioso) | Fazer primeiro; é o caso de ganho duplo | Ver linha seguinte |
| Menor custo exige região mais suja, capacidade excedente barata, ou compromisso de capacidade que sobra ociosa | Registrar o conflito; decidir com preço interno de carbono ou meta explícita e documentar a decisão | Se não há política, adotar custo como regra e carbono como desempate |
| Trocar hardware por modelo mais eficiente | Calcular o ponto de equilíbrio (incorporado da troca contra economia operacional ao longo da vida restante) | Se a rede é limpa ou a utilização é baixa, manter e reutilizar |
| Usuário pode escolher quando executar (download, atualização, treinamento local) | Oferecer janela de baixa intensidade como padrão, com opção de execução imediata | Executar na hora quando houver urgência |
| Precisa comunicar o resultado | Reportar taxa por unidade funcional, fronteira, método e incerteza, com linha de base | Não publicar alegação de neutralidade ou percentuais sem método |

> Nota (posição minoritária 1): a especificação de métrica de software adota intensidade média ou marginal sem fixar uma; parte da literatura de carbono-consciência defende intensidade marginal para decidir deslocamentos (mede o efeito do consumo adicional), enquanto inventários e relatórios usam a média. Regra adotada: média para relatar e comparar, marginal (quando disponível e confiável) como apoio a decisões de deslocamento.

> Nota (posição minoritária 2): estudos iniciais de deslocamento temporal apontam economias de dezenas de pontos percentuais em cargas muito flexíveis e em certas regiões, e de poucos pontos em outras; análises posteriores com restrições reais de capacidade, latência e duração das cargas mostram limites práticos muito menores e benefício decrescente conforme as redes ficam mais limpas. Regra adotada: tratar o deslocamento como complemento, não como estratégia principal, e validar o ganho na região e carga concretas.

> Nota (posição minoritária 3): há quem defenda trocar hardware cedo por modelos mais eficientes; a posição dominante, baseada no peso do carbono incorporado, é estender a vida útil e aumentar a utilização, trocando apenas quando o ponto de equilíbrio justifica.

## Checklist

**Ao planejar**

- [ ] Unidade funcional `R` definida e consistente com a unidade de [economia unitária](./04-economia-unitaria.md).
- [ ] Fronteira do sistema listada (computação, armazenamento, rede, ociosidade, redundância, ambientes, pipelines, dispositivo do usuário).
- [ ] Linha de base planejada, com fonte de energia (medida ou estimada) e fonte de intensidade (região, resolução temporal, média ou marginal).
- [ ] Meta de redução relativa por unidade funcional e dono definido.
- [ ] Política de região: intensidade, latência, residência de dados, capacidade e custo de transferência avaliados.
- [ ] Cargas classificadas por flexibilidade de horário e de local; janelas e prazos máximos declarados.
- [ ] Níveis de serviço e redundância justificados pelo requisito, não por padrão.
- [ ] Política de retenção, compressão e camadas de dados definida; dados com expiração.
- [ ] Meta de utilização média e política de escala para baixo.
- [ ] Impacto no dispositivo do usuário avaliado (aparelhos antigos, bateria, tamanho de transferência).
- [ ] Conflitos entre custo e carbono identificados e critério de decisão registrado.

**Ao revisar**

- [ ] O escore por unidade funcional foi calculado com a mesma metodologia da linha de base?
- [ ] Houve ganho real (menos energia, menos hardware, menos dado), ou só compensação ou mudança de fronteira?
- [ ] Deslocamentos respeitam prazo, latência, residência de dados e têm fallback sem dado de intensidade?
- [ ] A região escolhida ainda é a melhor e a capacidade na região de origem foi reduzida, não só ociosa?
- [ ] Ambientes não produtivos desligam fora do uso; recursos sem dono foram eliminados ([desperdício](./16-desperdicio-de-recursos.md)).
- [ ] Alegações públicas trazem escore, fronteira, método, fontes e incertezas, sem "neutro em carbono" não sustentado.
- [ ] Regressões de energia ou tamanho de transferência são detectadas no pipeline de mudança.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Alegação de "neutro em carbono" baseada só em compensações ou certificados | Reportar a taxa técnica e separar reduções reais de compensações; não usar o rótulo sem método |
| Meta apenas absoluta (toneladas) que piora quando o negócio cresce | Meta por unidade funcional, acompanhada do total |
| Frota com utilização baixa e constante, "sobra para o pico" | Consolidar, escalar dinamicamente, suavizar demanda, desligar |
| Ambientes de teste, homologação e protótipos ligados 24 horas | Agendar desligamento e expiração automática |
| Lote noturno em horário fixo, sem janela flexível | Parametrizar janela e prazo máximo; executar na menor intensidade prevista |
| Migração de carga entre regiões a cada variação horária | Escolher região estável uma vez; deslocar só o que é barato de mover |
| Replicação multirregional ativa para dados que não exigem a disponibilidade | Ajustar redundância ao requisito; réplica fria ou menos regiões |
| Dados guardados sem prazo e sem camada de acesso | Retenção com expiração, compressão e camadas por temperatura |
| Páginas e respostas inflam com recursos que o usuário não usa | Reduzir payload, carregar sob demanda, limitar atualização em segundo plano |
| Troca de hardware "por eficiência" sem calcular o incorporado | Calcular ponto de equilíbrio e priorizar reutilização |
| Otimização que reduz a energia do serviço, mas aumenta tráfego ou carga no dispositivo | Medir com fronteira ampla; recusar mudanças que só deslocam o custo |
| Usar média anual de intensidade para decidir o horário de execução | Usar dados horários com previsão para deslocamento; média anual só para relatório |
| Sustentabilidade tratada como relatório anual sem ligação ao design | Metas, métrica e revisão no ciclo de arquitetura e entrega |
| Preço de custo derruba carbono sempre, sem registro | Registrar conflito, critério e responsável pela decisão |

## Exemplo agnóstico

Cálculo da intensidade de carbono por unidade funcional e política de execução adiável. Pseudocódigo neutro.

```text
# --- Métrica por unidade funcional ---
funcao intensidade_por_unidade(periodo, fronteira, R_total):
    se R_total == 0 ou cobertura_de_medicao(fronteira, periodo) < LIMIAR:
        retornar INCOMPLETO                                      # componente sem medição não vale zero
    O = soma(energia_kWh(c, h)                                   # inclui ocioso e redundância
             * fator_sobrecarga[c.local]                         # eficiência da instalação (PUE)
             * intensidade(c.regiao, h)                          # horária, localização
             para c em fronteira, h em horas(periodo))
    M = soma(TE[c] * (horas_reservadas[c] / vida_util_horas[c])
                    * (recursos_reservados[c] / recursos_totais[c])
             para c em fronteira)
    retornar (O + M) / R_total                                   # gCO2e por unidade funcional

registrar(linha_de_base, intensidade_por_unidade(...), fronteira, metodo, fontes, incerteza)

# --- Execução adiável com carbono-consciência ---
tarefa lote_relatorios:
    janela        = [agora, agora + prazo_maximo]                # ex.: 12 horas
    duracao       = estimativa_duracao()                         # DESCONHECIDA sem histórico
    ocupacao      = duracao * (1 + margem_de_retomada)           # refazer trecho perdido em interrupção
    previsao      = obter_previsao_intensidade(regiao, janela)   # pode falhar

    se duracao DESCONHECIDA ou previsao indisponivel ou ocupacao > 0.5 * tamanho(janela):
        inicio = agora                                           # fallback: cumpre o prazo
    senao:
        candidatos = { t em janela : t + ocupacao <= fim(janela) }
        melhores   = os k de menor media(previsao, t, t + duracao)
        inicio     = sortear entre os melhores com reserva_de_capacidade(t, duracao) aceita
                     # todos escolhendo o mesmo mínimo criariam um pico na hora mais limpa
        se nenhum aceito: inicio = agora

    agendar(tarefa, inicio, interrupcao_permitida = verdadeiro)

# --- Modelagem de demanda ---
funcao nivel_de_qualidade(intensidade_atual):
    se intensidade_atual > limiar_alto: retornar "reduzido"      # menos qualidade/recursos opcionais
    retornar "normal"
```

Leitura: a unidade funcional e a fronteira fazem parte do dado registrado; o deslocamento tem fallback para o prazo; a modelagem de demanda só atua em funcionalidades opcionais.

## Referências

**Livros**

- Anne Currie, Sarah Hsu, Sara Bergman, *Building Green Software* (O'Reilly), capítulo 5 (Carbon Awareness) — https://sites.google.com/view/strategicallygreen/chapter-5-carbon-awareness — embasa: carbono-consciência, deslocamento no tempo e no espaço, modelagem de demanda, intensidade marginal, limites de latência e residência (aberto como resumo por capítulo; o texto do livro em si não foi aberto). Os demais capítulos (eficiência operacional, de hardware, medição) foram citados por conhecimento consolidado: **(não aberto: citado por conhecimento consolidado)**, e as regras correspondentes foram confirmadas pelas fontes abertas abaixo.

**Artigos/papers**

- Luiz André Barroso, Urs Hölzle, *The Case for Energy-Proportional Computing*, IEEE Computer, 2007 — https://www.barroso.org/publications/ieee_computer07.pdf — embasa: utilização típica de 10% a 50%, potência alta em ociosidade, queda de eficiência em baixa utilização.
- Udit Gupta et al., *Chasing Carbon: The Elusive Environmental Footprint of Computing*, HPCA 2021 — https://arxiv.org/abs/2011.02839 — embasa: carbono incorporado domina a pegada de equipamentos modernos; o total continua crescendo.
- Philipp Wiesner et al., *Let's Wait Awhile: How Temporal Workload Shifting Can Reduce Carbon Emissions in the Cloud*, Middleware 2021 — https://arxiv.org/abs/2110.13234 — embasa: deslocamento temporal de cargas tolerantes a atraso, dependência da região, efeito da previsão.
- Thanathorn Sukprasert et al., *On the Limitations of Carbon-Aware Temporal and Spatial Workload Shifting in the Cloud*, EuroSys 2024 — https://arxiv.org/html/2306.06502v2 — embasa: limites práticos do deslocamento (capacidade, latência, duração das cargas, benefício decrescente em redes mais limpas, sensibilidade a erro de previsão).
- Eric Masanet et al., *Recalibrating global data center energy-use estimates*, Science, 2020 — https://www.mccormick.northwestern.edu/news/articles/2020/02/data-centers-use-less-energy-than-you-think.html (nota de divulgação do estudo) — embasa: consumo global de data centers praticamente estável na década anterior a 2020 apesar do aumento de demanda, graças à eficiência. Não descreve o período atual: ver a projeção abaixo.

**Blogs**

- Nenhum blog aberto nesta pesquisa.

**Sites/guias de referência**

- Green Software Foundation, *Software Carbon Intensity Specification* — https://sci.greensoftware.foundation/ — embasa: fórmula `((E × I) + M) por R`, fronteira, unidade funcional, linha de base, exclusão de compensações, itens de relatório.
- ISO/IEC 21031:2024, *Software Carbon Intensity (SCI) specification* — https://webstore.iec.ch/en/publication/93436 — embasa: a especificação acima foi publicada como norma internacional em março de 2024 (aberta só a página de catálogo).
- Scientific American, *AI Will Drive Doubling of Data Center Energy Demand by 2030* (2025) — https://www.scientificamerican.com/article/ai-will-drive-doubling-of-data-center-energy-demand-by-2030 — embasa: projeção da Agência Internacional de Energia de 415 TWh em 2024 para 945 TWh em 2030 em data centers (o relatório original recusou acesso).
- AWS Well-Architected Framework, *Sustainability Pillar*, princípios de projeto — https://docs.aws.amazon.com/wellarchitected/latest/sustainability-pillar/design-principles-for-sustainability-in-the-cloud.html — embasa: entender impacto, metas, maximizar utilização, serviços gerenciados e impacto a jusante.
- AWS Well-Architected Framework, *Sustainability Pillar*, alinhamento à demanda — https://docs.aws.amazon.com/wellarchitected/latest/sustainability-pillar/alignment-to-demand.html — embasa: escalar dinamicamente, alinhar SLAs, remover ativos não usados, posicionar recursos, achatar a curva de demanda.
- Cloud Carbon Footprint, *Methodology* — https://www.cloudcarbonfootprint.org/docs/methodology/ — embasa: estimativa por utilização e potência, PUE, coeficientes de armazenamento e rede, fatores de emissão, incorporado só para computação e limitações (estimativa pontual, utilização média assumida, sem intervalo de confiança).
- Electricity Maps, *Methodology* — https://www.electricitymaps.com/methodology — embasa: intensidade por consumo versus produção, com e sem ciclo de vida, previsão e granularidade temporal.
- Green Software Foundation, *Green Software Patterns* — https://patterns.greensoftware.foundation/ — embasa: catálogo de padrões por etapa do ciclo e por perfil (nuvem, web, IA).
- Greenhouse Gas Protocol, *Corporate Accounting and Reporting Standard* — https://ghgprotocol.org/corporate-standard — embasa: escopos 2 e 3 e objetivos do inventário (definições de escopo 1 e de baseada em localização/mercado: conhecimento consolidado, não detalhado nesta página).
