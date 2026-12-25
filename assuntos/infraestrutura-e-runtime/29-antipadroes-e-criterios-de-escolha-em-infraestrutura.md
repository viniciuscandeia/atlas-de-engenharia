---
assunto: infraestrutura-e-runtime
topico: antipadroes-e-criterios-de-escolha-em-infraestrutura
resumo: "Antipadrões recorrentes de infraestrutura e runtime, proporcionalidade da plataforma ao porte do sistema e do time, ordem de adoção das práticas e lista de prontidão de infraestrutura."
quando_ler: "ao escolher orquestrador, gateway ou malha, ao desenhar a infraestrutura de um sistema novo, ou ao revisar a infraestrutura antes de ir para produção"
relacionados: [infraestrutura-e-runtime/01-fundamentos-de-infraestrutura-e-runtime, infraestrutura-e-runtime/03-modelos-de-computacao-e-criterios-de-escolha, infraestrutura-e-runtime/06-orquestracao-de-conteineres, infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao, infraestrutura-e-runtime/13-configuracao-em-runtime, infraestrutura-e-runtime/14-ambientes-e-paridade, infraestrutura-e-runtime/15-infraestrutura-como-codigo, infraestrutura-e-runtime/16-infraestrutura-imutavel, infraestrutura-e-runtime/20-tls-e-gestao-de-certificados, infraestrutura-e-runtime/24-gateway-de-api, infraestrutura-e-runtime/25-malha-de-servicos, infraestrutura-e-runtime/26-segmentacao-de-rede, observabilidade-e-operacao, entrega-continua, resiliencia-e-tolerancia-a-falhas, escalabilidade-e-performance, custo-e-eficiencia, arquitetura-e-estilos, decisoes-e-documentacao]
---
# Antipadrões e critérios de escolha em infraestrutura e runtime

## Conceitos

**Síntese transversal.** Este tópico não ensina uma técnica nova: reúne os erros que se repetem nos demais tópicos do assunto, dá critérios para dimensionar a plataforma e fixa uma ordem de adoção. Cada antipadrão aponta para o tópico que ensina a prática correta.

**Complexidade essencial e acidental.** Complexidade essencial vem do problema (tráfego, requisitos de isolamento, regulação). Complexidade acidental vem de escolhas de engenharia. Toda peça de plataforma (orquestrador, gateway, malha) adiciona componentes que precisam ser operados, atualizados, observados e depurados. Adotar uma peça sem o problema que ela resolve é pagar complexidade acidental pura.

**Proporcionalidade.** A plataforma deve ser a menor que cumpre os requisitos de hoje, com caminho de crescimento conhecido. O custo de uma peça tem três parcelas: instalar, operar (atualizações, incidentes, plantão) e o conhecimento que o time precisa manter. As duas últimas dominam e não aparecem na demonstração.

**Antipadrão de infraestrutura.** Prática comum, atraente no curto prazo, que degrada reprodutibilidade, segurança, disponibilidade ou capacidade de mudança. A maioria nasce de atalhos legítimos que nunca foram revertidos.

**Dois eixos de falha.** (1) Falta de controle: servidor único, mudança manual, ambientes divergentes, rede plana, certificado esquecido. (2) Excesso de maquinário: orquestrador, malha e gateway sem necessidade. A correção de um eixo não deve provocar o outro.

**Ordem de adoção.** As práticas têm dependências: não se automatiza o que não se descreve, não se orquestra o que não se empacota, não se isola o tráfego que não se mapeou. A seção Decisões fixa a sequência.

## Regras

1. **DEVE** descrever toda a infraestrutura em código versionado e aplicá-la só por esse caminho (ver [Infraestrutura como código](./15-infraestrutura-como-codigo.md)). Porque: servidor configurado à mão vira único e irreproduzível; o código é o registro auditável.
2. **DEVE** tratar servidor como descartável: reconstruir a partir da definição em vez de remendar (ver [Infraestrutura imutável](./16-infraestrutura-imutavel.md)). Porque: patches acumulados geram deriva e medo de mudar.
3. **DEVE** proibir mudança manual persistente em produção; acesso interativo é exceção, registrado, e a correção volta ao código. Porque: mudança fora do código é perdida na próxima reconstrução e invisível na revisão.
4. **DEVE** separar configuração do artefato: o mesmo artefato percorre todos os ambientes e recebe configuração e segredos em runtime (ver [Configuração em runtime](./13-configuracao-em-runtime.md) e [Aplicação de doze fatores](./02-aplicacao-de-doze-fatores.md)). Porque: artefato por ambiente significa que o testado não é o implantado.
5. **DEVE** manter ambientes com a mesma forma, definidos pelo mesmo código e diferindo só em escala e parâmetros (ver [Ambientes e paridade](./14-ambientes-e-paridade.md)). Porque: defeito que só aparece em produção custa horas de investigação.
6. **DEVE** ter inventário e prazo de todo certificado, renovação automática e alerta antes do vencimento (ver [TLS e gestão de certificados](./20-tls-e-gestao-de-certificados.md)). Porque: vencimento é falha totalmente previsível que derruba tráfego inteiro.
7. **DEVE** definir reservas e limites de recursos para toda carga em orquestrador compartilhado (ver [Gestão de recursos do processo](./07-gestao-de-recursos-do-processo.md)). Porque: carga sem reserva é causa recorrente de despejos em cascata e estrangulamento de CPU.
8. **DEVE** escrever verificações de saúde que avaliem só o estado do próprio processo para decidir reinício e, para decidir se recebe tráfego, só o que é próprio da instância (inicialização concluída, dependências exclusivas dela, capacidade local). Dependência compartilhada pela frota fica fora da decisão automática e vai para alarme (ver [Verificações de saúde e prontidão](./10-verificacoes-de-saude-e-prontidao.md)). Porque: verificação que falha quando o banco falha reinicia ou remove toda a frota ao mesmo tempo.
9. **DEVE** segmentar a rede por função, com política de negação por padrão entre segmentos (ver [Segmentação de rede](./26-segmentacao-de-rede.md)). Porque: rede plana transforma uma carga comprometida em acesso a todas.
10. **DEVE** manter gateway restrito a preocupações transversais de borda (autenticação, limites, roteamento, tradução de protocolo) (ver [Gateway de API](./24-gateway-de-api.md)). Porque: regra de negócio no gateway cria um ponto único de mudança e acoplamento entre todos os serviços.
11. **DEVE** responder às perguntas de adoção (seção Decisões) por escrito antes de introduzir orquestrador, gateway ou malha, e registrar a decisão (ver [decisões e documentação](../decisoes-e-documentacao/)). Porque: a decisão sem critério é revertida tarde e a custo alto.
12. **DEVERIA** preferir a opção gerenciada mais simples que cumpra os requisitos, e subir de nível só quando um requisito medido a excluir. Porque: cada degrau transfere operação para o time.
13. **DEVERIA** fixar versões de imagens, dependências de plataforma e definições; nunca referenciar "última versão" mutável. Porque: o que roda deixa de ser reproduzível e a reversão deixa de ser possível.
14. **DEVERIA** planejar atualização da plataforma de execução como rotina (ver [Manutenção e atualização da plataforma](./28-manutencao-e-atualizacao-da-plataforma-de-execucao.md)). Porque: plataforma fora de suporte acumula risco, e o salto grande é o que quebra.
15. **DEVERIA** limitar tentativas de repetição, com recuo exponencial e jitter, em toda chamada entre componentes da plataforma. Porque: repetição sem limite transforma falha parcial em tempestade de requisições (ver [resiliência](../resiliencia-e-tolerancia-a-falhas/)).
16. **EVITAR** adotar peça de plataforma "para o futuro". Porque: o custo operacional é pago desde o primeiro dia, o benefício só quando o problema existir.
17. **EVITAR** copiar a arquitetura de plataforma de empresa muito maior. Porque: aquelas peças resolvem problemas de escala e de organização que o seu sistema não tem.
18. **EVITAR** nomear um "responsável pela infraestrutura" como único detentor do conhecimento. Porque: ponto único humano é antipadrão equivalente ao servidor único.

## Decisões

### Perguntas obrigatórias antes de cada peça

**Orquestrador de contêineres** (ver [Orquestração](./06-orquestracao-de-conteineres.md)).

| Se | Faça | Senão |
|---|---|---|
| Há poucas cargas (aproximadamente até uma dezena), pouca variação de carga e time sem experiência operacional com orquestrador | Use serviço gerenciado de contêineres ou plataforma de aplicação (PaaS); ver [Modelos de computação](./03-modelos-de-computacao-e-criterios-de-escolha.md) | Avalie o orquestrador gerenciado |
| Há muitas cargas heterogêneas, necessidade de agendamento denso, auto-recuperação, rollout controlado e time dedicado de plataforma | Adote orquestrador, preferencialmente gerenciado | Mantenha a opção simples |
| A carga é eventual, curta e dirigida a eventos | Considere execução sem servidor ([mecânica](./08-mecanica-de-execucao-sem-servidor.md)) | Contêiner em serviço gerenciado |
| O requisito é só "ter alta disponibilidade" | Duas ou mais instâncias atrás de balanceador, em zonas distintas | Não use o requisito para justificar orquestrador |
| Nenhum membro do time sabe depurar o orquestrador em incidente | Não adote em produção, ou contrate operação gerenciada | Prossiga e treine antes |

**Gateway de API** (ver [Gateway](./24-gateway-de-api.md)).

| Se | Faça | Senão |
|---|---|---|
| Há um único serviço ou um único tipo de cliente | Proxy reverso ou balanceador resolve ([Proxies](./21-proxies-e-proxy-reverso.md), [Entrada de tráfego](./22-entrada-de-trafego-e-borda.md)) | Avalie gateway |
| Há vários serviços expostos, políticas comuns (autenticação, limites de uso, cotas, versionamento) e consumidores externos | Introduza gateway com escopo transversal | Mantenha as políticas na entrada existente |
| Surge pedido de "só uma regra" de negócio no gateway | Rejeite; leve a regra a um serviço (agregação por cliente, ver [apis-e-contratos](../apis-e-contratos/)) | Gateway só roteia e protege |

**Malha de serviços** (ver [Malha](./25-malha-de-servicos.md)).

| Se | Faça | Senão |
|---|---|---|
| Menos de cerca de dez serviços, uma ou duas linguagens, sem exigência de cifra entre serviços | Não adote; use biblioteca padrão de resiliência e cifra no transporte da plataforma | Avalie malha |
| Exigência regulatória ou de confiança zero de cifra e identidade entre serviços, em dezenas de serviços e várias linguagens | Avalie malha ou cifra de rede na camada de plataforma | Alternativa mais simples: cifra na camada de rede sem proxies por carga |
| O objetivo principal é só observabilidade | Instrumente na aplicação e na plataforma; não adote malha só por isso | Avalie malha se o conjunto de requisitos crescer |
| O time não tem capacidade de operar um plano de controle adicional e depurar o proxy acoplado | Não adote | Adote com adoção gradual por namespace/serviço |

> Nota (posição minoritária): parte dos autores argumenta que sem malha cada equipe reimplementa timeouts, repetições e autenticação no código, de modo inconsistente, e que a malha troca um problema de pessoas por um técnico. O limiar numérico de serviços varia entre fontes (de menos de 10 a mais de 20). Trate os números como ordem de grandeza e decida pelo problema concreto, não pela contagem.

**Ambientes e rede.**

| Se | Faça | Senão |
|---|---|---|
| Há mais de um ambiente | Mesmo código, parâmetros distintos; mesmos tipos de componente em todos | Corrija a divergência antes de adicionar ambientes |
| Há carga com dados sensíveis | Segmente já na primeira versão; custa pouco no início e muito depois | Mínimo: separar entrada, aplicação e dados |
| Segredos hoje vêm junto com o artefato | Mova para injeção em runtime antes de qualquer outra coisa | Prossiga |

### Proporcionalidade por porte

| Porte do sistema e do time | Plataforma proporcional | Evite |
|---|---|---|
| Protótipo, um time pequeno, poucos usuários | Plataforma de aplicação gerenciada ou uma máquina com definição em código; um ambiente de produção e um de teste | Orquestrador, malha, múltiplas contas |
| Produto em crescimento, até alguns times, algumas dezenas de serviços ou menos | Serviço gerenciado de contêineres ou orquestrador gerenciado; proxy reverso na entrada; IaC; pipeline; segmentação de rede básica; contas separadas por ambiente | Malha por padrão; plataforma interna própria |
| Muitos times, muitos serviços, requisitos de isolamento e regulação | Orquestrador gerenciado com plataforma interna (caminho pavimentado), gateway, hierarquia de contas, política como código; malha quando houver requisito | Cada time montando a própria plataforma sem padrões |
| Qualquer porte | Preferir o que o time consegue depurar às 3 horas da manhã | Escolher pelo que está em moda |

### Ordem recomendada de adoção (partindo do zero)

1. Definir o contrato da aplicação com a plataforma: configuração externa, logs em fluxo de saída, processo descartável, porta e verificações de saúde ([doze fatores](./02-aplicacao-de-doze-fatores.md), [inicialização e sinais](./09-inicializacao-do-processo-e-sinais.md), [desligamento gracioso](./11-desligamento-gracioso.md)).
2. Controle de versão e IaC para tudo, mais separação de contas ou projetos por ambiente ([organização de recursos](./17-organizacao-de-recursos-na-nuvem.md)).
3. Artefato imutável construído uma vez e promovido entre ambientes ([imagens](./05-imagens-de-conteiner.md), [entrega contínua](../entrega-continua/)).
4. Pipeline com implantação automática e reversão ensaiada.
5. Observabilidade mínima antes do primeiro usuário: logs, métricas de saturação e erro, alertas de vencimento ([observabilidade e operação](../observabilidade-e-operacao/)).
6. Rede: segmentos, negação por padrão, entrada controlada com TLS e certificados automatizados ([rede](./18-fundamentos-de-rede-para-aplicacoes.md), [DNS](./19-dns.md), [TLS](./20-tls-e-gestao-de-certificados.md), [segmentação](./26-segmentacao-de-rede.md)).
7. Verificações de saúde, reservas e limites, desligamento gracioso, mais de uma instância em mais de uma zona.
8. Armazenamento e dados com backup e restauração ensaiados ([armazenamento](./12-armazenamento-no-runtime.md)).
9. Rotina de atualização da plataforma ([manutenção](./28-manutencao-e-atualizacao-da-plataforma-de-execucao.md)).
10. Só então, e por requisito medido: orquestrador, gateway, malha, conectividade privada ([conectividade](./27-conectividade-privada-e-trafego-de-saida.md)), descoberta de serviços ([descoberta](./23-descoberta-de-servicos.md)).

> Nota: os passos 1 a 9 são independentes de orquestrador. Quase todos os incidentes por falta de controle acontecem em sistemas que pularam os passos 2 a 8 e foram direto ao 10.

## Checklist

**Ao planejar**

- [ ] Os requisitos que justificam cada peça de plataforma (orquestrador, gateway, malha) estão escritos, com número ou fato medido.
- [ ] Existe alternativa mais simples avaliada e registrada na decisão, com o gatilho para reavaliar.
- [ ] O time consegue operar e depurar cada peça (plantão, atualização, incidente).
- [ ] A ordem de adoção acima foi seguida; nenhum passo foi pulado sem registro.
- [ ] O custo operacional (pessoas, atualizações, componentes extras) foi estimado, não só o custo de instalação.
- [ ] A opção gerenciada foi considerada antes da operada pelo time.

**Ao revisar (prontidão de infraestrutura para produção)**

- [ ] Toda a infraestrutura está em código versionado; nenhuma mudança manual pendente; o ambiente pode ser recriado do zero e esse procedimento foi executado.
- [ ] Um único artefato é promovido entre ambientes; configuração e segredos entram em runtime; nenhum segredo em imagem ou repositório.
- [ ] Ambientes de teste e produção têm a mesma forma; divergências listadas e justificadas.
- [ ] Servidores e instâncias são substituíveis; ninguém precisa de acesso interativo para operar.
- [ ] Há pelo menos duas instâncias em mais de uma zona de falha para o caminho crítico; ponto único de falha restante está listado.
- [ ] Reservas e limites de CPU e memória definidos e medidos sob carga; comportamento ao exceder o limite é conhecido.
- [ ] Verificação de vivacidade não depende de componentes externos; prontidão não testa dependência compartilhada e remove só a instância afetada; existe proteção contra remover a frota inteira.
- [ ] Processo trata sinal de término, drena conexões e respeita o prazo de desligamento.
- [ ] Rede segmentada; negação por padrão; saída de tráfego controlada; nenhuma carga de dados com endereço público.
- [ ] Certificados inventariados, renovação automática testada, alerta com antecedência.
- [ ] DNS com TTL e registros documentados; mudança de endereço de dependência não exige reinício manual.
- [ ] Gateway sem lógica de negócio; malha adotada apenas com requisito explícito.
- [ ] Backups feitos e restauração ensaiada; armazenamento persistente separado do efêmero.
- [ ] Reversão de implantação e de mudança de infraestrutura ensaiada; plano de atualização da plataforma com datas.
- [ ] Observabilidade: logs, métricas e alertas de saturação, erro e vencimento ativos antes do tráfego real (processo completo em [observabilidade e operação](../observabilidade-e-operacao/)).
- [ ] Dono, escalonamento e documentação mínima existem para cada componente de plataforma.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| **Servidor floco de neve**: ninguém sabe reconstruir um servidor; "não mexa nele"; imagem de disco usada como backup de configuração | Descrever em código, reconstruir a partir da definição, fechar acesso interativo, descartar o servidor original ([15](./15-infraestrutura-como-codigo.md), [16](./16-infraestrutura-imutavel.md)) |
| **Mudança manual em produção**: diferenças entre o que o código diz e o que roda; correção "temporária" que vira permanente | Detectar deriva com comparação periódica, aplicar só por pipeline, reverter ao código; mudança de emergência exige registro e retorno ao código no mesmo dia |
| **Orquestrador sem necessidade**: três serviços e dois desenvolvedores gastando semanas em manifestos, redes e atualizações do agrupamento | Migrar para serviço gerenciado de contêineres ou PaaS; reavaliar quando o gatilho registrado ocorrer |
| **Malha adotada cedo demais**: latência e consumo extra por proxy acoplado, depuração opaca, time sem requisito de cifra entre serviços | Remover; usar biblioteca de resiliência e cifra de plataforma; reavaliar com requisito formal |
| **Verificação de saúde que derruba a frota**: banco lento e todas as instâncias saem de rotação ou reiniciam juntas | Vivacidade só do processo; prontidão com tolerância e sem checagem profunda de dependência compartilhada; limite de instâncias removidas por vez ([10](./10-verificacoes-de-saude-e-prontidao.md)) |
| **Configuração embutida no artefato**: uma imagem por ambiente; segredo no repositório; mudança de parâmetro exige nova construção | Um artefato, configuração injetada em runtime, segredos em cofre ([13](./13-configuracao-em-runtime.md)); rotacionar segredo já exposto |
| **Ambientes divergentes**: "funciona em teste"; versões, tipos de componente ou topologia diferentes | Mesmo código, parâmetros diferentes; eliminar componentes só de produção ou simulá-los fielmente ([14](./14-ambientes-e-paridade.md)) |
| **Rede plana**: toda carga alcança todas; banco acessível da internet ou de qualquer sub-rede | Segmentos por função, negação por padrão, entrada e saída controladas ([26](./26-segmentacao-de-rede.md), [27](./27-conectividade-privada-e-trafego-de-saida.md)) |
| **Certificado que expira**: incidente repentino com erro de confiança; certificado emitido à mão por quem saiu da equipe | Emissão e renovação automáticas, inventário, alerta proporcional à validade e posterior ao início da renovação (um sexto e um doze avos restantes), teste de renovação ([20](./20-tls-e-gestao-de-certificados.md)) |
| **Gateway com lógica de negócio**: regras de domínio em plugins ou transformações; todo deploy de negócio passa pelo time do gateway | Mover regras para serviços; gateway só autentica, limita, roteia e traduz protocolo ([24](./24-gateway-de-api.md)) |
| **Carga sem reservas e limites**: despejos aleatórios, latência alta por estrangulamento de CPU, nó inteiro saturado por uma carga | Definir reservas conforme medição; limites de memória coerentes; evitar limite de CPU que estrangule cargas sensíveis a latência sem medir ([07](./07-gestao-de-recursos-do-processo.md)) |
| **Tag mutável ou "última versão"**: o mesmo manifesto implanta coisas diferentes em dias diferentes; reversão impossível | Referenciar versão imutável ou resumo criptográfico da imagem |
| **Tempestade de repetições**: uma falha parcial vira indisponibilidade total porque clientes repetem sem limite | Limite de tentativas, recuo exponencial com jitter, disjuntor, respeito ao tempo de espera indicado pelo servidor |
| **DNS ignorado**: resolução lenta, cache sem expiração, falha total quando o resolvedor cai | Dimensionar e observar o resolvedor, reduzir consultas desnecessárias, TTL coerente ([19](./19-dns.md)) |
| **Atualização da plataforma adiada por anos**: salto de várias versões, janela estourada, incompatibilidade de APIs | Atualizar em cadência curta, ensaiar em ambiente equivalente ([28](./28-manutencao-e-atualizacao-da-plataforma-de-execucao.md)) |
| **Plataforma própria prematura**: time monta camada interna sobre o orquestrador antes de ter clientes para ela | Adotar padrões da indústria e serviço gerenciado; construir só o que três times pedirem |
| **Estado no disco local de instância descartável**: perda de dados ao reciclar | Separar efêmero de persistente, dados em armazenamento durável com backup ([12](./12-armazenamento-no-runtime.md)) |
| **Medo de aplicar o código de infraestrutura**: ninguém roda o código porque pode destruir recursos | Dividir em componentes pequenos, rodar em pipeline com plano revisado, testar em ambiente descartável |

## Exemplo agnóstico

Questionário de decisão como dado versionado ao lado do código, avaliado na revisão de arquitetura.

```
decisao_plataforma:
  sistema: <nome>
  porte: { servicos: 4, times: 1, pico_requisicoes_por_segundo: 80 }

  orquestrador:
    requisitos_que_exigem: []            # lista vazia -> nao adotar
    alternativa_escolhida: servico_gerenciado_de_conteineres
    gatilho_de_reavaliacao: "servicos > 15 OU agendamento denso OU 2 times de plataforma"

  gateway:
    requisitos_que_exigem: ["consumidores externos", "cotas por cliente"]
    escopo_permitido: [autenticacao, limite_de_uso, roteamento]
    escopo_proibido: [regra_de_negocio, agregacao_de_dominio]

  malha:
    requisitos_que_exigem: []
    alternativa_escolhida: "biblioteca de resiliencia + cifra no transporte da plataforma"
    gatilho_de_reavaliacao: "exigencia formal de identidade e cifra entre servicos em > 10 servicos"

verificacao_de_prontidao(sistema):
  para cada item em lista_de_prontidao:
    se item.evidencia == vazio: bloquear_producao(item)
  evidencias_minimas:
    - recriacao_do_ambiente_a_partir_do_codigo: data_do_ultimo_ensaio
    - restauracao_de_backup: data_do_ultimo_ensaio
    - renovacao_de_certificado: data_do_ultimo_ensaio
    - reversao_de_implantacao: data_do_ultimo_ensaio
    - falha_de_dependencia_nao_derruba_frota: resultado_do_teste
```

## Referências

**Livros**

- Google, *Site Reliability Engineering*, cap. 9 "Simplicity" — https://sre.google/sre-book/simplicity/ — embasa: complexidade essencial versus acidental; simplicidade como pré-requisito de confiabilidade; remover código e funcionalidade sem propósito; releases pequenos.
- Sam Newman, *Building Microservices* (2ª ed.), página oficial com sumário — https://samnewman.io/books/building_microservices_2nd_edition/ — embasa: tratar o orquestrador como solução para tudo é expectativa criticada; deployment (cap. 8) como decisão entre contêineres, orquestrador e execução sem servidor.
- Kief Morris, *Infrastructure as Code* (3ª ed.), página oficial — https://infrastructure-as-code.com/book/ — embasa: ambientes floco de neve como resultado de infraestrutura feita à mão; organização do livro por design, componentes e entrega, que fundamenta a ordem de adoção.
- Michael T. Nygard, *Release It!* (2ª ed.), caps. sobre padrões e antipadrões de estabilidade — (não aberto: citado por conhecimento consolidado) — embasa: cascata de falhas, verificações e repetições que amplificam falhas; confirmado também por Azure Architecture Center sobre tempestade de repetições.

**Artigos/papers**

- (nenhum aberto; o artigo "Borg, Omega, and Kubernetes" na ACM Queue retornou HTTP 403 e não foi usado.)

**Blogs**

- Martin Fowler, "SnowflakeServer" — https://martinfowler.com/bliki/SnowflakeServer.html — embasa: definição de servidor floco de neve, riscos (irreprodutível, ambientes de teste não fiéis, mudanças arriscadas) e remédio (receitas versionadas, acesso direto desativado, servidores reconstruídos).
- Coletânea de falhas em orquestração, k8s.af — https://k8s.af/ — embasa: padrões recorrentes de falha (DNS, limites de CPU e memória, sondas mal configuradas, atualizações fora de janela, tags mutáveis, erro de configuração e de template, esgotamento de endereços).
- Cloud Security Alliance, "Do You Really Need a Service Mesh?" — https://cloudsecurityalliance.org/blog/2022/09/22/do-you-really-need-a-service-mesh — embasa: critérios para adotar ou não malha (requisito de cifra, controle entre serviços, observabilidade, capacidade do time, latência, recursos não usados) e alternativa na camada de plataforma.

**Sites/guias de referência**

- Microsoft Azure Architecture Center, "Retry Storm Antipattern" — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/retry-storm/ — embasa: limitar tentativas, recuo exponencial, disjuntor, respeitar tempo de espera do servidor.
- Microsoft Azure Architecture Center, "Performance testing and antipatterns" — https://learn.microsoft.com/en-us/azure/architecture/antipatterns/ — embasa: antipadrões surgem por herança de desenho local e por acúmulo de funcionalidades; observação em produção é indispensável.
- Microsoft Azure Well-Architected Framework, excelência operacional — https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/ — embasa: princípios de automação, infraestrutura como código e práticas seguras de implantação.
- Resultados de busca consultados sobre adoção prematura de malha (limiares de quantidade de serviços variando entre fontes) — usados só para a nota minoritária; sem URL individual aberta além da Cloud Security Alliance acima.
