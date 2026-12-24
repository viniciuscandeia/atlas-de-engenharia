---
assunto: decisoes-e-documentacao
topico: dependencia-de-fornecedor-e-estrategia-de-saida
resumo: "Como classificar o aprisionamento a fornecedores, ponderar o custo de troca contra o benefício, avaliar fornecedores e documentar uma estratégia de saída proporcional ao risco."
quando_ler: "ao contratar ou adotar produto, plataforma ou serviço de terceiros que será difícil de trocar, ao decidir se vale pagar por portabilidade, ou ao escrever o plano de saída de uma dependência crítica"
relacionados: [decisoes-e-documentacao/13-avaliacao-e-selecao-de-tecnologia, decisoes-e-documentacao/14-criterios-de-escolha-de-dependencias, decisoes-e-documentacao/15-ciclo-de-vida-e-atualizacao-de-dependencias, decisoes-e-documentacao/16-licencas-de-codigo-aberto, decisoes-e-documentacao/17-construir-comprar-ou-adotar, decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, integracao-e-legado, resiliencia-e-tolerancia-a-falhas, custo-e-eficiencia, ciclo-de-vida-dos-dados]
---
# Dependência de fornecedor e estratégia de saída

## Conceitos

**Aprisionamento (lock-in)** é o custo de trocar de fornecedor depois de adotá-lo. Não é binário: é um espectro, e toda escolha relevante de tecnologia o carrega em algum grau. A pergunta de engenharia nunca é "há aprisionamento?", e sim "quanto custa sair, com que probabilidade vamos precisar sair e quanto custa reduzir esse custo agora?".

**Custo de troca** é a soma de tudo que seria gasto para obter o mesmo resultado de negócio com outro fornecedor: reescrita de código, migração de dados, retreinamento, renegociação, multas contratuais, período de operação em paralelo e risco de interrupção.

**Tipos de aprisionamento** (cada um tem custo de troca e remédio próprios):

| Tipo | Onde mora a dependência | Sinal de que é forte |
|---|---|---|
| Produto | Interfaces, configuração e extensões específicas do produto, inclusive de código aberto | Código de negócio chama recursos que só um produto oferece |
| Versão | Customizações que quebram a cada atualização major | Atualizar exige projeto, e o fornecedor controla o calendário |
| Dados | Formato proprietário, volume (gravidade dos dados), metadados e permissões presos ao sistema | Exportação completa e utilizável não existe ou é lenta e paga |
| Interface | Contratos de API, SDKs e protocolos do fornecedor espalhados pelo código | Chamadas diretas em dezenas de módulos |
| Arquitetura | Granularidade, modelo de estado, eventos e implantação moldados pelo serviço | Trocar exige redesenhar, não só reimplementar |
| Plataforma | Contas, identidade, políticas de segurança, rede e serviços adjacentes do mesmo provedor | Cada serviço novo puxa mais três do mesmo provedor |
| Competência | Equipe especializada em um ecossistema; mercado de contratação restrito | Só uma ou duas pessoas dominam a ferramenta |
| Contrato | Prazo longo, compromisso mínimo de consumo, multa de rescisão, descontos que somem ao sair | Sair antes do fim custa mais que ficar |
| Legal e regulatório | Residência de dados, certificações, licenças que restringem migração | Só alguns fornecedores atendem a exigência |
| Mental | Premissas herdadas que descartam alternativas sem análise | "Sempre fizemos assim" sem comparação recente |

Código aberto reduz o aprisionamento ao fornecedor comercial, mas não remove os de produto, versão, competência e arquitetura. Eliminar o aprisionamento em uma camada costuma deslocá-lo para outra (por exemplo, trocar dependência de provedor por dependência de uma ferramenta de abstração).

**Modelos de decisão úteis**

1. *Valor único × custo de troca.* Recurso exclusivo que gera valor real para o negócio justifica aprisionamento aceito. Alto custo de troca sem valor exclusivo é a zona de cautela: só vale se a chance de migrar for muito baixa. Recurso exclusivo de que o sistema não precisa (escala para bilhões de usuários num sistema de milhares) não é valor.
2. *Custo de troca × probabilidade de troca.* Custo baixo e probabilidade baixa: ignorar. Custo alto e probabilidade alta: tratar com prioridade. Custo alto e probabilidade baixa: aceitar ou "segurar" (limitar o escopo exposto, reservar orçamento). Custo baixo e probabilidade alta: otimizar para agilidade de troca; é o quadrante mais negligenciado.
3. *Opção financeira.* Reduzir o custo de troca é pagar o preço de exercício de uma opção. Se a troca custa 50 e a probabilidade é 5%, a perda esperada é 2,5; gastar 20 em portabilidade para eliminá-la é superinvestimento. Pequenos investimentos de baixo esforço costumam bastar.

**Custo de evitar aprisionamento.** Esforço de construção e manutenção; subutilização dos recursos do fornecedor (pagar por um serviço e usar só o mínimo comum); complexidade de camadas extras (o maior custo, normalmente); novos aprisionamentos à própria camada de abstração; abstrações que vazam, porque cada alvo expõe diferenças que a camada não esconde. Portabilidade prematura paga o custo hoje por um benefício incerto.

**Plano de saída** é o documento que descreve, antes de precisar, como o sistema deixaria de depender de um fornecedor: o que migra, para onde, com que dados, em quanto tempo, a que custo e disparado por quais condições. Não é promessa de sair; é seguro proporcional ao risco.

## Regras

1. **DEVE** tratar aprisionamento como custo de troca ponderado pela probabilidade de troca, não como defeito a eliminar. Porque: custo zero de troca é inatingível e persegui-lo gera complexidade que costuma custar mais que o risco evitado.
2. **DEVE** classificar, para cada dependência significativa, quais tipos de aprisionamento existem e estimar o custo de troca de cada um em ordem de grandeza (pessoa-meses, prazo, custo recorrente). Porque: o remédio de um tipo (abstrair interface) não resolve outro (dados, contrato).
3. **DEVE** registrar a decisão de aceitar um aprisionamento relevante em um registro de decisão ([ADR](./03-registros-de-decisao-de-arquitetura.md)), com o benefício esperado, o custo de troca estimado, a alternativa considerada e os gatilhos de reavaliação. Porque: o aprisionamento aceito sem registro vira surpresa três anos depois.
4. **DEVE** garantir exportação completa dos dados em formato aberto e documentado, por mecanismo automatizável (API ou exportação em lote), antes de adotar qualquer serviço que guarde dados do negócio; testar a exportação de fato, não só ler a promessa. Porque: dados são o aprisionamento mais difícil de reverter e o que mais pesa na saída.
5. **DEVE** manter propriedade e acesso aos próprios dados, ao código customizado e à propriedade intelectual própria no contrato. Porque: sem isso o fornecedor tem poder unilateral na saída.
6. **DEVE** escrever plano de saída para toda dependência classificada como crítica (indisponibilidade ou perda para o negócio, difícil substituição, dados sensíveis ou regulatórios). Porque: o momento de planejar é antes da dependência, quando ainda há poder de negociação.
7. **DEVE** definir gatilhos de saída observáveis e donos para monitorá-los (ver Decisões). Porque: sem gatilho, a decisão de sair é tomada sob crise, e por pessoas diferentes das que conhecem o custo.
8. **DEVE** manter a **fronteira do fornecedor** (porta estreita no vocabulário do sistema e um adaptador) para todo serviço remoto de terceiro, e só criar **interface substituível** entre provedores com segundo provedor concreto, ou em dependência crítica cuja probabilidade de troca, estimada e registrada, pague o custo dela. Porque: a fronteira localiza o custo de troca de interface sem prometer portabilidade; a promessa só se paga quando a troca é provável. Aqui ficam a decisão e o plano de saída; o desenho do adaptador e o roteamento ficam em [integração e legado, 17](../integracao-e-legado/17-dependencia-de-fornecedores-e-multiplos-provedores.md), regras 5 e 8.
9. **DEVERIA** usar formatos, protocolos e padrões abertos quando o valor exclusivo do fornecedor for pequeno. Porque: reduz o custo de troca sem camada extra.
10. **DEVERIA** limitar o escopo exposto: um serviço de uso restrito a um módulo ou a um sistema pequeno aceita aprisionamento que um serviço transversal não aceita. Porque: custo de troca cresce com a superfície de uso.
11. **DEVERIA** evitar compromissos contratuais longos e mínimos de consumo altos quando o valor ainda não foi demonstrado, e incluir nos casos de negócio o custo após o fim de descontos promocionais e o tempo de saída. Porque: contrato prolonga o aprisionamento e alimenta a falácia do custo irrecuperável.
12. **DEVERIA** reavaliar o custo de troca de dependências críticas em ciclo fixo (ao menos anual) e a cada mudança de preço, termos ou roteiro do fornecedor. Porque: o custo de troca cresce silenciosamente a cada funcionalidade construída sobre ele.
13. **DEVERIA** avaliar os níveis de serviço contratados contra os objetivos do próprio sistema antes de assinar (ver seção própria em Decisões). Porque: o sistema não pode prometer mais disponibilidade, durabilidade ou latência que o fornecedor contratualmente garante.
14. **EVITAR** camada genérica de portabilidade "para o caso de trocarmos" sem probabilidade e custo estimados. Porque: é o investimento especulativo mais comum e frequentemente o de pior retorno; a camada vaza, subutiliza o fornecedor e envelhece sem uso.
15. **EVITAR** depender de benefício que o fornecedor pode retirar unilateralmente (cota gratuita, tráfego de saída sem custo, descontos de lançamento) como parte do cálculo do plano de saída. Porque: são justamente as condições que mudam.
16. **EVITAR** concentração de várias funções críticas no mesmo fornecedor sem decisão explícita. Porque: uma única falha comercial, técnica ou contratual atinge tudo ao mesmo tempo.
17. **EVITAR** estratégia multi-fornecedor "ativa" (operar o mesmo componente em dois fornecedores) como defesa padrão contra aprisionamento. Porque: tende a reduzir tudo ao mínimo comum, dobrar a complexidade operacional e negar o motivo de usar serviços gerenciados; reservar para casos com requisito regulatório ou de continuidade comprovado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Valor exclusivo do fornecedor é alto e o sistema realmente o usa | Aceite o aprisionamento; registre ADR; use plenamente o recurso | Prefira alternativa padronizada com custo de troca menor |
| Custo de troca alto e probabilidade de troca baixa | Aceite ou "segure": limite escopo, reserve orçamento, mantenha exportação de dados testada | Se probabilidade é alta, reduza o custo agora (interface substituível, formatos abertos) |
| Custo de troca baixo e probabilidade alta | Mantenha agilidade; não invista além da fronteira do fornecedor; troque quando convier | Reavalie a probabilidade em ciclo |
| Gasto com portabilidade excede o custo de troca × probabilidade | Não gaste; aceite o risco residual | Gaste até o ponto em que o retorno esperado se esgota |
| Dependência é crítica e dados são sensíveis ou regulados | Plano de saída escrito, exportação testada, gatilhos definidos | Registro curto de aceitação do risco no ADR |
| Dependência é periférica, descartável ou de uso restrito a um módulo | Sem plano formal; apenas nota de como remover | — |
| O fornecedor é SaaS que guarda dados do negócio | Exija formato aberto, exportação automatizável e cláusula contratual de devolução; teste a exportação antes de depender | Não guarde dado crítico ali, ou mantenha cópia própria em formato aberto |
| O fornecedor é plataforma ou infraestrutura | Prefira componentes de código aberto e infraestrutura como código; use serviços proprietários onde o valor é alto; monitore o portfólio | Aceite serviços totalmente gerenciados quando o foco é velocidade e o custo de operar é maior |
| Estratégia é de fornecedor único | Escreva plano de contingência por componente; reavalie ciclicamente | Em multi-fornecedor, mova componentes individualmente, nunca "tudo de uma vez" como plano, e teste a movimentação |
| Sistema tem requisito regulatório de plano de saída ou continuidade | Plano de saída documentado, testado e ligado à política de continuidade de negócio | Siga a regra geral proporcional ao risco |
| O fornecedor é serviço remoto | Mantenha a fronteira do fornecedor, com uma implementação real e sem promessa de troca | Para biblioteca em processo, a fronteira vale quando o uso passar de um ponto (ver [14](./14-criterios-de-escolha-de-dependencias.md)) |
| Há segundo provedor concreto, ou a dependência é crítica e o custo de troca × probabilidade registrada supera o custo da interface | Crie interface substituível, validada com dois provedores e com suíte de contrato | Fique na fronteira do fornecedor |

**Quando aceitar o aprisionamento é correto**

- O fornecedor entrega valor de negócio claro e diferenciado que a alternativa não entrega.
- A tecnologia é fundacional e muda pouco, logo o risco de obsolescência é baixo.
- O fornecedor continua inovando e o ecossistema agrega valor.
- Há investimento grande de competência já feito e a equipe é pequena.
- O foco do momento é velocidade de entrega e a probabilidade de troca é baixa.
- Concentrar compras em um parceiro traz vantagem estratégica (preço, suporte, simplicidade).

**Quando pagar o custo de troca (sair ou preparar saída)**

- Dependência de poucas pessoas especialistas em um nicho.
- Inovação do fornecedor mais lenta que o mercado, a ponto de prejudicar o negócio.
- Modelo de preço que não escala com o crescimento do sistema (por núcleo, por usuário, por volume) e vai superar o benefício.
- Descontinuação anunciada, aquisição do fornecedor, mudança unilateral de termos ou de licença.
- Incidente de segurança grave, mudança regulatória ou de residência de dados.
- Violação repetida dos níveis de serviço contratados.

**Avaliação do fornecedor: critérios não técnicos**

| Critério | O que perguntar | Evidência |
|---|---|---|
| Viabilidade e continuidade | O fornecedor tem saúde financeira, base de clientes e histórico? Qual o risco de aquisição ou encerramento? Produtos do portfólio já foram descontinuados e com que aviso? | Histórico público de descontinuações, relatórios financeiros, tempo de mercado |
| Roteiro | O roteiro público é compatível com a nossa direção por 3 a 5 anos? O recurso de que dependemos é estratégico para ele? | Roteiro publicado, política de fim de vida |
| Modelo de preço e evolução | Como o custo cresce com volume, usuários, dados e tráfego de saída? Que descontos expiram? Que histórico de reajustes? | Simulação com 1×, 10× e 100× da carga atual; cláusulas de reajuste |
| Níveis de serviço | Disponibilidade, durabilidade, latência e prazo de resposta suportam nossos objetivos? Qual a compensação real em caso de violação? | Texto contratual, histórico de incidentes |
| Suporte | Prazos de resposta, canais, escalonamento, idioma, fuso | Contrato de suporte |
| Portabilidade e exportação | Formato aberto? Exportação completa e automatizável? Tempo e custo de exportar o volume atual? | Teste prático de exportação |
| Segurança e conformidade declarada | Relatórios de auditoria independentes, política de incidentes, subcontratados (quarta parte), localização dos dados | Relatórios de auditoria, lista de subprocessadores |
| Termos | Fornecedor pode alterar termos unilateralmente? Prazo de aviso? Direito de rescisão sem multa em mudança material? | Contrato |
| Concentração | Quanto do nosso sistema já depende dele? Falha dele derruba quais capacidades? | Mapa de dependências |

**Como ler níveis de serviço contratados à luz dos objetivos do próprio sistema**

1. Parta do objetivo do seu sistema (disponibilidade, latência, durabilidade, tempo de recuperação) e some os componentes em série: a disponibilidade composta é o produto das disponibilidades dos componentes necessários para o fluxo. Dois fornecedores de 99,9% em série entregam cerca de 99,8%.
2. O nível contratado é teto do que você pode prometer sem redundância sua. Se o objetivo for superior ao teto, ou o fornecedor não serve, ou você precisa de redundância própria ([resiliência](../resiliencia-e-tolerancia-a-falhas/)), ou o objetivo deve ser revisto. A definição dos seus objetivos fica em [observabilidade e operação](../observabilidade-e-operacao/).
3. Leia as exclusões: manutenção programada, degradação parcial, limites de taxa, regiões, definição de "indisponível" e janela de medição.
4. Compensação costuma ser crédito de serviço limitado, não indenização por prejuízo; trate-a como sinal de seriedade, não como seguro.
5. Verifique quem mede e como se reivindica: se a reivindicação é manual e com prazo curto, na prática poucos a exercem.
6. Registre o nível contratado e a distância até o seu objetivo no ADR; violação repetida é gatilho de saída.

**Gatilhos de saída típicos** (defina limiares numéricos quando possível)

- Reajuste acima de X% ao ano ou custo unitário acima de Y% do valor gerado.
- N violações de nível de serviço em 12 meses.
- Aviso de descontinuação, aquisição ou mudança de licença.
- Incidente de segurança com perda de confiança.
- Mudança regulatória que o fornecedor não atende.
- Perda do especialista interno sem reposição possível.
- Custo estimado de troca dobrou desde a última revisão.

> Nota (posição minoritária): parte da literatura de fornecedores de nuvem e de portabilidade defende multicloud e abstrações amplas como postura padrão contra aprisionamento. A posição dominante entre arquitetos experientes é a oposta: pagar o custo de portabilidade só onde probabilidade e impacto o justificam, e aceitar aprisionamento onde o valor é alto. Multi-fornecedor ativo se justifica por requisito regulatório, de continuidade ou de negociação comprovado, não como padrão.

> Nota (posição minoritária): alguns autores veem o aprisionamento também como ferramenta de negociação: a alternativa crível de sair (a melhor alternativa à negociação) melhora o poder de barganha. O argumento é válido, mas a alternativa precisa ser real; blefe sem plano é descoberto.

## Checklist

**Ao planejar**

- [ ] Listei as dependências de terceiros significativas e marquei as críticas.
- [ ] Para cada uma, classifiquei os tipos de aprisionamento presentes (produto, versão, dados, interface, arquitetura, plataforma, competência, contrato, legal).
- [ ] Estimei custo de troca em ordem de grandeza e a probabilidade de troca em 3 a 5 anos.
- [ ] Comparei o gasto com portabilidade ao custo de troca × probabilidade.
- [ ] Decidi explicitamente aceitar, segurar ou reduzir, e registrei em ADR.
- [ ] Avaliei o fornecedor nos critérios não técnicos (viabilidade, roteiro, preço em escala, níveis de serviço, suporte, portabilidade, segurança, termos).
- [ ] Simulei o custo a 10× e 100× da carga atual e após o fim de descontos.
- [ ] Testei a exportação completa dos dados antes de adotar.
- [ ] Comparei os níveis de serviço contratados com os objetivos do sistema, considerando componentes em série.
- [ ] Para dependências críticas: escrevi o plano de saída e os gatilhos, com dono.
- [ ] Revisei o contrato: prazo, mínimo de consumo, multa, direito sobre dados, aviso de mudança de termos, rescisão por mudança material.

**Ao revisar**

- [ ] O custo de troca foi reestimado no ciclo (ao menos anual) e após mudança de preço, termos ou roteiro.
- [ ] Os gatilhos foram monitorados; algum disparou?
- [ ] O plano de saída está atualizado e a exportação de dados foi testada de novo.
- [ ] Chamadas ao fornecedor continuam localizadas na fronteira do fornecedor, que continua fina.
- [ ] Nenhuma camada de portabilidade existe sem justificativa registrada.
- [ ] A concentração em um único fornecedor é conhecida e aceita explicitamente.
- [ ] Novas funcionalidades não aumentaram o custo de troca sem decisão registrada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Camada genérica "para trocar de fornecedor um dia", usada com um único fornecedor há anos | Medir custo de troca × probabilidade; reduzir a camada à fronteira do fornecedor |
| Meta de "custo de troca zero" ou "zero lock-in" | Substituir por meta de custo de troca aceitável por dependência |
| Meta declarada de portabilidade total, mas código usa recursos exclusivos em todo lugar | Escolher: aceitar o aprisionamento (e registrar) ou criar interface substituível, se a probabilidade de troca justificar |
| Ferramenta de abstração que traduz para vários fornecedores e vaza as diferenças | Reduzir à fronteira do fornecedor e usar o recurso exclusivo por trás dela |
| Supor que código aberto elimina aprisionamento | Classificar os tipos restantes (versão, competência, arquitetura, suporte) |
| Plano de saída que nunca foi lido ou testado | Testar exportação e migração de um componente em ciclo |
| Plano de saída "migrar tudo para outro fornecedor" sem destino, prazo ou custo | Detalhar por componente: destino, dados, esforço, ordem, dono |
| Dados guardados só no fornecedor, sem exportação automatizada | Exportação periódica para formato aberto sob controle próprio |
| Contrato longo com mínimo de consumo assinado antes de demonstrar valor | Começar curto ou com piloto; negociar saída por mudança material |
| Decisão por desconto de lançamento sem projetar o preço após o fim | Simular custo no preço cheio e em escala |
| Confiar em tráfego de saída gratuito como prova de portabilidade | Estimar custo real de saída com o volume atual de dados |
| Dependência crítica de um recurso beta ou experimental do fornecedor | Evitar ou isolar; recurso experimental tem alta chance de mudar ou ser retirado |
| Todos os componentes críticos no mesmo fornecedor sem decisão registrada | Mapear concentração e decidir aceitar ou diversificar o que for mais crítico |
| Multi-fornecedor ativo para "ter opção", com tudo reduzido ao mínimo comum | Usar um fornecedor principal com plano de saída por componente |
| Conhecimento do ecossistema concentrado em uma pessoa | Distribuir conhecimento, documentar operação, avaliar mercado de contratação |
| Termos alteráveis unilateralmente sem monitoramento | Designar dono para ler avisos de mudança; incluir revisão no calendário |
| Avaliação do fornecedor só técnica (benchmarks e recursos) | Incluir viabilidade, preço em escala, suporte, termos e segurança declarada |
| Promessa do sistema acima do nível de serviço do fornecedor, sem redundância | Rever o objetivo ou adicionar redundância própria |

## Exemplo agnóstico

Registro de dependência e plano de saída (esquema neutro). Usar um registro por dependência crítica, versionado junto ao ADR.

```
dependencia: servico-de-armazenamento-gerenciado-de-documentos
criticidade: alta            # perda ou indisponibilidade para o negócio
dono: equipe-plataforma
adr: ADR-0042 (aceitar aprisionamento de produto; fronteira do fornecedor)

aprisionamento:
  produto:      medio   # usa 3 recursos exclusivos de versionamento
  dados:        alto    # 40 TB, exportação em formato aberto existe, 6 dias estimados
  interface:    baixo   # todas as chamadas em um módulo "RepositorioDeDocumentos"
  contrato:     medio   # 24 meses, mínimo de consumo 70%, desconto expira no mês 13
  competencia:  baixo
custo_de_troca_estimado: 9 pessoa-meses + 6 semanas de operação paralela
probabilidade_de_troca_36m: 15%
perda_esperada: 1,35 pessoa-mês   -> basta a fronteira do fornecedor; não paga interface substituível

niveis_de_servico:
  contratado:   disponibilidade 99,9% mensal; durabilidade declarada alta
  objetivo_do_sistema: disponibilidade do fluxo de upload 99,5%
  em_serie_com: servico-de-identidade (99,9%) -> teto composto ~99,8%  OK
  exclusoes_lidas: manutenção programada, limite de taxa; compensação = crédito

plano_de_saida:
  destino:   armazenamento de objetos de outro fornecedor ou próprio
  dados:     exportação semanal automatizada para formato aberto em bucket próprio
  teste:     restaurar 1% dos dados no destino a cada semestre (último: 2026-09)
  etapas:    1) dupla escrita 2) migração histórica 3) leitura no destino 4) desligar origem
  prazo:     14 semanas
  custo:     ver estimativa; reservar 20% do orçamento anual da equipe

gatilhos_de_saida:
  - reajuste anual > 15%
  - >= 3 violações de nível de serviço em 12 meses
  - aviso de descontinuação, aquisição ou mudança de licença
  - custo estimado de troca > 2x a estimativa atual
  - exigência regulatória não atendida

revisao: anual, e a cada aviso de mudança de preço ou termos
```

Fronteira do fornecedor (pseudocódigo):

```
interface RepositorioDeDocumentos
  guardar(documento) -> idDocumento
  obter(idDocumento) -> documento
  listarPorCliente(idCliente, pagina) -> lista
# vocabulário do domínio; nada de conceitos específicos do fornecedor na assinatura
# adaptador isolado: AdaptadorFornecedorA implementa RepositorioDeDocumentos
```

## Referências

**Livros**

- Gregor Hohpe, *Cloud Strategy: A Decision-Based Approach to Successful Cloud Migration*, cap. 18 (Multicloud: You've Got Options) e cap. 21 (Don't Get Locked Up Into Avoiding Lock-In) — https://architectelevator.com/assets/doc/cloudstrategy-toc-and-intro.pdf (sumário e introdução oficiais do autor; texto dos capítulos não aberto: citado por conhecimento consolidado, confirmado pelo artigo do mesmo autor listado abaixo) — embasa: custo de reduzir aprisionamento, aprisionamento aceito, complexidade e subutilização como custos, multicloud como opção e não padrão.
- Carl Shapiro e Hal Varian, *Information Rules*, cap. 5 e 6 (Recognizing Lock-In; Managing Lock-In) — (não aberto: citado por conhecimento consolidado) — embasa: custos de troca e aprisionamento como investimentos em ativos complementares duráveis específicos; estratégias do comprador. Confirmado pelos artigos abertos abaixo.

**Artigos/papers**

- Gregor Hohpe, "Don't get locked up into avoiding lock-in", martinfowler.com — https://martinfowler.com/articles/oss-lockin.html — embasa: tipos de aprisionamento (vendor, produto, versão, arquitetura, plataforma, competência, legal, mental), modelos 2×2, custo de troca × probabilidade, opção e preço de exercício, custo de evitar aprisionamento, cautela com multicloud.
- Richard Seroter, "Avoiding lock-in: switching costs", InfoQ — https://www.infoq.com/articles/avoiding-lockin-switching-costs — embasa: camadas de aprisionamento (infraestrutura, plataforma, aplicação), tipos financeiro, de dados, de ecossistema, quando aceitar e quando pagar a troca, evitar contratos longos, preferir APIs.

**Blogs**

- ISC2, "Cloud exit strategies: avoiding vendor lock-in" — https://www.isc2.org/insights/2024/04/cloud-exit-strategies-avoiding-vendor-lock-in — embasa: conteúdo do plano de saída, gatilhos típicos, gravidade dos dados, não confiar em tráfego de saída gratuito, manter o plano atualizado, expectativa regulatória de plano documentado para funções críticas.

**Sites/guias de referência**

- UK Government, "Managing technical lock-in in the cloud" — https://www.gov.uk/guidance/managing-technical-lock-in-in-the-cloud — embasa: aprisionamento comercial e técnico, comparação valor × portabilidade, plano de saída por estratégia, reavaliação periódica, propriedade de dados e de propriedade intelectual, custo após fim de descontos.
- Killed by Google — https://killedbygoogle.com — embasa: evidência de descontinuação de produtos e serviços mesmo de fornecedores grandes, com vida útil frequente de poucos anos, que justifica avaliar histórico e prazo de aviso do fornecedor.
