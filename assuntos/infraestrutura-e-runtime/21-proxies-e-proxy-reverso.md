---
assunto: infraestrutura-e-runtime
topico: proxies-e-proxy-reverso
resumo: "Proxy como bloco de construção: direto, reverso e acoplado à instância; funções assumidas, identidade do cliente através de saltos, alinhamento de tempos de espera, conexões longas e custo de cada salto."
quando_ler: "ao posicionar um intermediário de rede na frente de uma aplicação, ao depurar erros intermitentes 502/504 ou perda do IP do cliente, ou ao decidir o que o proxy faz e o que a aplicação faz"
relacionados: [infraestrutura-e-runtime/18-fundamentos-de-rede-para-aplicacoes, infraestrutura-e-runtime/20-tls-e-gestao-de-certificados, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, infraestrutura-e-runtime/11-desligamento-gracioso, infraestrutura-e-runtime/24-gateway-de-api, infraestrutura-e-runtime/25-malha-de-servicos, seguranca-por-design, escalabilidade-e-performance, resiliencia-e-tolerancia-a-falhas]
---
# Proxies: direto, reverso e auxiliar acoplado

## Conceitos

**Proxy** é um intermediário que recebe uma conexão de um lado e abre (ou reutiliza) outra do outro lado, repassando dados entre elas. Cada salto por proxy produz **duas conexões independentes**: a de entrada (frontal) e a de saída (traseira), cada uma com seu próprio ciclo de vida, tempo de ociosidade, janela de congestionamento e limites. Quase todos os problemas deste tópico nascem dessa dupla de conexões desalinhadas.

**Direto (forward) versus reverso.**

- Proxy **direto** age em nome do cliente: o cliente sabe que ele existe e o configura. Serve a controle de saída, auditoria, filtragem e anonimização. O destino é escolhido pelo cliente.
- Proxy **reverso** age em nome do servidor: o cliente acredita falar com a origem. O destino é escolhido pelo proxy a partir de nome, caminho ou conteúdo. É o foco deste tópico.
- Proxy **transparente** intercepta o tráfego sem configuração do cliente; usa-se em borda de rede e em malhas.
- Controle de saída contra requisições forjadas e filtragem de ataques de aplicação são temas de [segurança por design](../seguranca-por-design/); aqui só se trata do posicionamento.

**Camada de operação.**

- **Camada de transporte (L4):** encaminha bytes de uma conexão a outra sem interpretar o protocolo. Barato, agnóstico a protocolo, vê apenas endereços, portas e eventualmente o nome indicado no início do handshake criptográfico. Não consegue rotear por caminho, reescrever cabeçalhos nem retentar requisições.
- **Camada de aplicação (L7):** termina o protocolo (por exemplo HTTP), enxerga requisições individuais e por isso consegue roteamento por nome e caminho, reescrita, compressão, armazenamento temporário, retentativa, multiplexação de várias requisições em poucas conexões traseiras e métricas por requisição. Custa CPU e memória por conexão e por requisição, e passa a ser parte da semântica do protocolo (e de seus defeitos).

**Funções típicas de um proxy reverso L7.**

1. Terminação de criptografia de transporte (certificados e handshake saem da aplicação). Detalhes em [TLS e certificados](./20-tls-e-gestao-de-certificados.md).
2. Roteamento por nome de host, caminho, método ou cabeçalho.
3. Reuso de conexões traseiras e multiplexação: muitas conexões de clientes viram poucas conexões persistentes à aplicação.
4. Armazenamento temporário (buffering) de requisição e de resposta: isola a aplicação de clientes lentos.
5. Compressão e reescrita de cabeçalhos, caminhos e redirecionamentos.
6. Registro de acesso e métricas uniformes na borda.
7. Preservação e normalização da identidade do cliente (endereço, protocolo e host originais).

Algoritmos de balanceamento e cache de HTTP/CDN ficam em [escalabilidade e performance](../escalabilidade-e-performance/). Gateway de API e malha de serviços têm tópicos próprios: [gateway de API](./24-gateway-de-api.md) e [malha de serviços](./25-malha-de-servicos.md). Limite de taxa fica em [resiliência](../resiliencia-e-tolerancia-a-falhas/) e [APIs e contratos](../apis-e-contratos/).

**Topologias.**

- **Borda (edge):** primeiro salto a partir da internet; termina criptografia pública, vê o endereço real do cliente. Ver [entrada de tráfego e borda](./22-entrada-de-trafego-e-borda.md).
- **Intermediário (middle):** entre camadas internas (balanceador interno, agregador por domínio).
- **Por nó:** um proxy por máquina, compartilhado pelas instâncias do nó.
- **Acoplado à instância (sidecar):** um proxy por instância da aplicação, no mesmo ambiente de rede; assume tráfego de entrada e de saída da instância. Base das malhas.
- **Embutido na biblioteca do cliente:** a lógica do proxy roda dentro do processo cliente; sem salto de rede, mas acoplada à linguagem e à versão da biblioteca.

**Custo de cada salto.** Cada salto adiciona: latência de (pelo menos) uma travessia de rede e de processamento; um novo conjunto de tempos de espera; um novo ponto de falha; um novo lugar onde cabeçalhos são alterados; uma nova fonte de erros 5xx que a aplicação não gera. Um salto L7 com terminação de criptografia e nova criptografia no trecho traseiro dobra o custo de handshake, mitigado por reuso de conexão.

## Regras

1. **DEVE** decidir explicitamente, por função, se ela vive no proxy ou na aplicação. Porque: função duplicada diverge (limites de tamanho, compressão, redirecionamentos) e função esquecida deixa lacuna silenciosa.
2. **DEVERIA** deixar no proxy: terminação de criptografia, roteamento por nome/caminho, buffering de clientes lentos, compressão de bordas, registro de acesso e limites grosseiros de tamanho e de tempo. Porque: são transversais, independem de domínio e se atualizam sem redeploy da aplicação.
3. **DEVE** manter na aplicação: autorização, validação de entrada, regras de negócio, idempotência e semântica de retentativa. Porque: o proxy não conhece o domínio e uma regra de autorização só no proxy desaparece quando o proxy é contornado (acesso direto, rede interna comprometida).
4. **DEVE** tornar a aplicação inacessível por caminho que contorne o proxy confiável (rede privada, regra de origem). Porque: toda proteção e toda confiança em cabeçalhos pressupõem que o tráfego passou pelo proxy.
5. **DEVE** tratar cabeçalhos de identidade do cliente (`X-Forwarded-For`, `Forwarded`, host e protocolo originais) como **entrada não confiável por padrão**, e confiar neles apenas quando vindos de um número ou conjunto conhecido de saltos confiáveis. Porque: qualquer cliente pode enviá-los forjados.
6. **DEVE** configurar o proxy de borda para **descartar ou sobrescrever** cabeçalhos de encaminhamento recebidos da internet, e os proxies internos para **acrescentar** o endereço do salto anterior. Porque: sem isso, o primeiro valor da cadeia é controlado pelo atacante.
7. **DEVE** ler o endereço do cliente **da direita para a esquerda**, descartando tantas entradas quantos forem os saltos confiáveis conhecidos, e não pelo primeiro valor. Porque: o primeiro valor é o mais fácil de forjar; o último confiável é o que um salto sob seu controle realmente observou.
8. **DEVE** definir a quantidade de saltos confiáveis como parte da topologia versionada (infraestrutura como código), não como constante da aplicação. Porque: inserir um salto novo (CDN, balanceador, sidecar) desloca a posição correta e passa a registrar o endereço errado, ou pior, aceitar um forjado.
9. **DEVERIA** preferir o cabeçalho padronizado (`Forwarded`, com `for`, `by`, `host`, `proto`) em sistemas novos e converter o legado na borda; na prática dominante ainda se usa `X-Forwarded-*`, então a aplicação deve ler um só deles, escolhido por configuração. Porque: ler dois dá resultados divergentes quando um salto atualiza apenas um.
10. **DEVE** usar o protocolo de proxy (cabeçalho binário ou textual enviado no início da conexão de transporte) quando o salto é L4 ou quando o protocolo transportado não é HTTP. Porque: preserva endereço e porta originais sem interpretar a aplicação e vale para todas as requisições da conexão.
11. **DEVE** habilitar o protocolo de proxy **só em portas dedicadas a esse fim**, aceitando-o exclusivamente de origens confiáveis e **nunca** com detecção automática. Porque: um cliente comum poderia enviar o cabeçalho e forjar o próprio endereço; a especificação exige configuração explícita.
12. **EVITAR** o protocolo de proxy em conexões traseiras que misturam clientes diferentes (reuso/multiplexação). Porque: o cabeçalho descreve uma única origem por conexão; reutilizar a conexão atribuiria o endereço do primeiro cliente aos demais.
13. **DEVE** propagar o **protocolo original** (http ou https) e o **host original** para a aplicação (cabeçalho de encaminhamento ou configuração), e a aplicação DEVE usá-los para gerar URLs absolutas, redirecionamentos e a marca de cookie seguro. Porque: atrás de terminação de criptografia a aplicação vê http e gera links inseguros ou laços de redirecionamento.
14. **DEVE** alinhar tempos de espera em cascata: **ociosidade da camada mais externa < ... < ociosidade da aplicação**, ou seja, quem **abre** a conexão traseira (o proxy) deve fechá-la **antes** de quem a recebe (a aplicação). Porque: se a aplicação fecha uma conexão ociosa no mesmo instante em que o proxy a reutiliza, o proxy escreve em conexão morta e devolve 502 intermitente.
15. **DEVE** fazer o tempo de ociosidade da conexão traseira do proxy ser **menor** que o tempo de keep-alive da aplicação, e o tempo de ociosidade do proxy frontal ser **maior** que o intervalo entre requisições de um cliente bem comportado. Porque: o lado que fecha por último nunca é pego usando conexão já fechada pelo par.
16. **DEVE** ordenar os tempos de espera de requisição de fora para dentro: o limite total do cliente ≥ limite do proxy externo ≥ limite do proxy interno ≥ limite da chamada da aplicação ao seu dependente. Porque: se o intermediário desiste primeiro, o trabalho continua na ponta sem ninguém esperando; se o cliente desiste primeiro, é ele que vê o erro sem diagnóstico.
17. **DEVE** distinguir, na configuração, três tempos: de **conexão** (curto, segundos), de **ociosidade/leitura entre dois pacotes** (não o total da resposta) e de **total da requisição**. Porque: confundi-los faz uma resposta longa mas contínua cair, ou uma conexão silenciosa ficar pendurada.
18. **DEVE** definir limites de tamanho coerentes em todos os saltos (corpo de requisição, cabeçalhos individuais e total, URL, tamanho de resposta bufferizada) e fazer o menor deles ser conhecido e documentado. Porque: o limite mais restritivo vence e devolve erro 4xx/5xx de origem confusa.
19. **DEVE** definir se o proxy **bufferiza** ou **repassa em fluxo** a requisição e a resposta, por rota. Porque: com buffering a aplicação é liberada rápido e retentativa entre origens é possível, mas o proxy consome memória/disco e atrasa o primeiro byte; sem buffering o fluxo é imediato, mas um cliente lento segura a aplicação e a retentativa deixa de ser segura.
20. **DEVE** desligar buffering de resposta nas rotas de fluxo contínuo (eventos enviados pelo servidor, respostas em pedaços, consulta longa) e garantir envio periódico de dados (batimento) em intervalo menor que o menor tempo de ociosidade da cadeia. Porque: buffering retém eventos até encher o buffer e a ociosidade derruba a conexão silenciosa.
21. **DEVE** permitir explicitamente a promoção de protocolo (upgrade para canal bidirecional) nas rotas que dele precisam, repassando os cabeçalhos de promoção e usando HTTP/1.1 no trecho traseiro. Porque: por padrão proxies tratam esses cabeçalhos como específicos do salto e os descartam, e a promoção falha.
22. **DEVE** usar tempo de ociosidade longo e batimentos (ping/pong) para canais de longa duração, e planejar reconexão com recuo. Porque: o proxy fecha o canal silencioso, e a cada implantação do proxy ou da aplicação todos os canais caem de uma vez.
23. **DEVERIA** limitar a vida máxima de conexões do cliente ao proxy (fechamento gracioso após N minutos/requisições). Porque: distribui a carga após mudanças de topologia e acelera a recuperação quando uma zona é retirada.
24. **DEVE** drenar conexões ao retirar um proxy ou instância: parar de aceitar novas, sinalizar fechamento nas respostas e esperar as em curso. Ver [desligamento gracioso](./11-desligamento-gracioso.md). Porque: derrubar conexões em curso gera erros visíveis ao cliente.
25. **DEVE** gerar e propagar um identificador de requisição único na borda e registrá-lo em todos os saltos; ver [observabilidade e operação](../observabilidade-e-operacao/). Porque: sem ele não se correlaciona o erro do cliente com o salto que o gerou.
26. **DEVE** registrar, em cada salto, o **status devolvido pelo salto** e o **status recebido da origem**, além das durações (total, conexão, primeira resposta). Porque: distingue "a aplicação respondeu 500" de "o proxy não conseguiu falar com a aplicação".
27. **DEVERIA** normalizar a requisição na borda (rejeitar cabeçalhos duplicados de comprimento e codificação, nomes de cabeçalho inválidos, ambiguidades de enquadramento). Porque: dois saltos que interpretam diferente o mesmo corpo permitem contrabando de requisições.
28. **EVITAR** empilhar proxies L7 sem necessidade. Porque: cada salto soma latência, tempos de espera e superfície de falha; dois saltos que fazem a mesma coisa são o primeiro candidato à remoção.
29. **EVITAR** usar o proxy como lugar para lógica de negócio, mesmo "pequena" (scripts de reescrita complexos). Porque: a lógica fica fora do ciclo de teste, versionamento e observabilidade da aplicação.
30. **EVITAR** repassar cabeçalhos de salto-a-salto (conexão, manutenção de conexão, codificação de transferência, promoção) como se fossem de ponta a ponta. Porque: são válidos apenas para uma conexão; repassá-los quebra o reuso ou causa ambiguidade.
31. **DEVE** configurar o número máximo de conexões traseiras por origem e por proxy, e o tamanho de fila de espera. Porque: sem teto, uma lentidão da aplicação esgota descritores do proxy e derruba também as rotas saudáveis.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O tráfego é HTTP e há necessidade de rotear por host/caminho, reescrever, bufferizar ou ler cabeçalhos | Proxy L7 | Proxy L4 |
| O protocolo não é HTTP, ou latência mínima e throughput bruto importam, ou a criptografia deve ir até a aplicação | Proxy L4 (repasse de bytes, sem terminar a criptografia) | L7 |
| Salto L4 precisa entregar o endereço do cliente à aplicação ou ao próximo salto | Protocolo de proxy em porta dedicada, origem confiável | Cabeçalho de encaminhamento (só se o salto for L7) |
| Salto L7 seguinte precisa do endereço do cliente | Cabeçalho de encaminhamento, acrescentado por cada salto; leitura da direita para a esquerda com contagem de saltos confiáveis | Protocolo de proxy, se o próximo salto for L4 |
| Proxy é a borda e recebe tráfego direto da internet | Sobrescrever o cabeçalho de encaminhamento com o endereço observado na conexão | Proxy interno: acrescentar o endereço do salto anterior, sem sobrescrever |
| Há CDN ou balanceador gerenciado antes do seu proxy | Contar esse salto na lista de confiáveis (ou usar lista de faixas de endereço publicada) | Sem CDN: confiar apenas na observação da conexão |
| Rota entrega respostas em fluxo (eventos, pedaços, consulta longa) | Desligar buffering de resposta, enviar batimentos, subir ociosidade | Manter buffering (padrão) |
| Rota recebe uploads grandes | Permitir corpo grande **só** nessa rota; avaliar repasse em fluxo da requisição; buffer em disco se bufferizar | Limite de corpo pequeno e uniforme |
| Aplicação precisa de retentativa transparente entre origens | Manter buffering da requisição e limitar retentativas a métodos idempotentes | Repasse em fluxo, sem retentativa no proxy |
| Canal bidirecional de longa duração (promoção de protocolo) | Rota separada com ociosidade longa, batimentos e reconexão com recuo no cliente | Requisição-resposta curta |
| Erros 502/504 esporádicos sem relação com carga | Verificar alinhamento de ociosidade (regras 14 e 15) e reuso de conexão | Se coincidem com picos: capacidade e filas |
| Uma instância precisa de política própria de entrada e saída (criptografia mútua, telemetria, retentativa) sem alterar a aplicação | Proxy acoplado à instância; ver [malha de serviços](./25-malha-de-servicos.md) | Proxy por nó ou biblioteca no cliente |
| Poucos serviços, política uniforme | Proxy reverso na borda e, se preciso, um intermediário | Não introduzir acoplado: custo operacional por instância |
| Cliente-servidor sob seu controle total e latência é crítica | Biblioteca embutida ou conexão direta | Proxy externo |
| Precisa de autenticação, cotas, versionamento, transformação de contrato | [Gateway de API](./24-gateway-de-api.md) | Proxy reverso simples |
| Precisa controlar o destino de saída das chamadas da aplicação | Proxy direto de saída; ver [tráfego de saída](./27-conectividade-privada-e-trafego-de-saida.md) | Saída livre (sem controle) |

> Nota (posição minoritária): parte da prática atual defende que, em ambientes de microsserviços, o proxy acoplado à instância deve ser o padrão para todo tráfego interno (mesma pilha de telemetria, criptografia mútua e retentativa em todos os serviços). A posição dominante, adotada aqui, é introduzi-lo quando a necessidade de política uniforme por instância justificar o custo de recursos, de latência e de operação por instância. A comparação de custos aparece em [malha de serviços](./25-malha-de-servicos.md).

> Nota (posição minoritária): o cabeçalho de encaminhamento padronizado traz privacidade como preocupação (ofuscar `for`/`by` por padrão, identificadores aleatórios por requisição). Na prática operacional, o endereço real precisa chegar aos logs de acesso e à limitação de taxa; adote o endereço real **dentro** do domínio de confiança e ofusque ou remova ao sair dele.

## Checklist

**Ao planejar**

- [ ] Desenhar o caminho completo cliente → saltos → aplicação, com camada (L4/L7), quem termina criptografia e quem reutiliza conexões em cada salto.
- [ ] Listar, por salto, tempos de conexão, ociosidade, leitura e total, e verificar a ordem das regras 14 a 16.
- [ ] Definir os saltos confiáveis e o cabeçalho único de identidade do cliente; registrar o número de saltos na infraestrutura como código.
- [ ] Decidir onde o cabeçalho de encaminhamento é sobrescrito (borda) e onde é acrescentado (internos).
- [ ] Decidir, por rota, buffering de requisição e de resposta, limite de corpo e tipo de conexão (curta, fluxo, canal longo).
- [ ] Garantir que a aplicação só aceita tráfego vindo do proxy confiável.
- [ ] Definir protocolo e host originais propagados e como a aplicação os usa em URLs, redirecionamentos e cookies.
- [ ] Prever drenagem e fechamento gracioso de conexões no proxy e na aplicação.
- [ ] Estimar o custo do salto (latência, CPU, memória, conexões) e o limite de conexões traseiras por origem.

**Ao revisar**

- [ ] O endereço registrado nos logs da aplicação é o do cliente real, também quando o cliente envia cabeçalho de encaminhamento forjado?
- [ ] O proxy de borda descarta/sobrescreve o cabeçalho recebido da internet?
- [ ] A ociosidade traseira do proxy é menor que o keep-alive da aplicação?
- [ ] Existe rota com buffering ligado servindo fluxo contínuo, ou rota sem batimento com ociosidade menor que o intervalo de eventos?
- [ ] Os limites de tamanho de corpo e de cabeçalho coincidem em todos os saltos, ou o menor está documentado?
- [ ] Os erros 5xx são rastreáveis ao salto de origem pelo identificador de requisição e pelo status do salto?
- [ ] A porta que aceita protocolo de proxy é inacessível a origens não confiáveis?
- [ ] Os cabeçalhos de salto-a-salto são tratados corretamente ao atravessar cada proxy?
- [ ] Qualquer lógica de negócio escondida no proxy?
- [ ] Implantação de proxy ou aplicação deriva conexões longas sem reconexão com recuo?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Erros 502 esporádicos, sem correlação com carga, mais frequentes com tráfego baixo | Ociosidade da aplicação ≤ ociosidade traseira do proxy: reduzir a do proxy abaixo da da aplicação (regras 14 e 15) |
| 504 em requisições longas, mas não em curtas | Tempo total ou de leitura menor que a duração real; alinhar de fora para dentro e/ou tornar a operação assíncrona |
| Todos os clientes aparecem com o mesmo endereço (o do proxy) | Propagar identidade por cabeçalho de encaminhamento ou protocolo de proxy e configurar saltos confiáveis |
| Endereço do cliente é um valor arbitrário ou interno (`10.x`, `127.0.0.1`) vindo do cabeçalho | Leitura da direita para a esquerda com contagem de saltos confiáveis; sobrescrever na borda |
| Limite de taxa ou lista de bloqueio por IP ineficaz porque o atacante muda o cabeçalho | Usar o endereço de um salto confiável, nunca o primeiro valor do cabeçalho |
| Aplicação gera links `http://` atrás de terminação de criptografia ou cai em laço de redirecionamento | Propagar protocolo e host originais e usá-los na geração de URLs |
| Aplicação confia em cabeçalho de identidade do cliente para autorização (por exemplo "é interno") | Autorização com credencial verificada; cabeçalho de rede só para registro e limites |
| Eventos de fluxo chegam em blocos atrasados | Desligar buffering da rota de fluxo |
| Conexão de canal longo morre a cada N segundos de silêncio | Batimentos em intervalo menor que o menor tempo de ociosidade; elevar ociosidade na rota |
| Upload falha com 413 ou reinicia | Alinhar limite de corpo em todos os saltos; ajustar tempo de leitura entre pacotes |
| Dois saltos comprimem ou reescrevem o mesmo conteúdo | Atribuir a função a um único salto |
| Proxy com scripts de negócio e ninguém sabe versionar | Mover para a aplicação ou para gateway com ciclo de vida de código |
| Todas as conexões longas caem simultaneamente a cada implantação | Drenagem, fechamento gracioso por vida máxima, reconexão com recuo e jitter |
| Porta de protocolo de proxy aberta para a internet | Restringir a origens confiáveis; separar porta pública e privada |
| Reuso de conexão traseira atribuindo endereço errado | Nunca anexar protocolo de proxy a conexões compartilhadas; usar cabeçalho de encaminhamento por requisição |
| Dois saltos divergem na interpretação de comprimento/codificação do corpo | Normalizar e rejeitar ambiguidades na borda |
| Mais de dois saltos L7 sem justificativa | Remover o redundante |
| Esgotamento de descritores no proxy durante lentidão da aplicação | Tetos de conexões traseiras por origem, filas limitadas e falha rápida |

## Exemplo agnóstico

Caminho: cliente → proxy de borda (L7) → proxy interno por domínio (L7) → aplicação.

```
# Proxy de borda (confia só na conexão observada)
aceitar conexão do cliente (criptografia terminada aqui)
requisição.encaminhamento := {
  for:   endereço_remoto_da_conexão,      # sobrescreve qualquer valor recebido
  proto: "https",
  host:  host_original
}
remover cabeçalhos "x-forwarded-*" e "forwarded" recebidos do cliente
id_requisição := receber("x-request-id") ?? gerar_unico()

# Proxy interno (confia no salto anterior = borda)
cadeia := requisição.encaminhamento              # já escrito pela borda
cadeia.for := cadeia.for + ", " + endereço_remoto_da_conexão   # acrescenta
repassar com o mesmo id_requisição

# Aplicação: resolve o IP do cliente
SALTOS_CONFIAVEIS = 2          # borda + interno; vem de configuração versionada
lista := dividir(cabecalho.for, ",")
# a conexão do último salto não aparece na lista; o endereço remoto da conexão
# é o do salto interno. Descartar os SALTOS_CONFIAVEIS - 1 últimos itens da lista
indice := tamanho(lista) - (SALTOS_CONFIAVEIS - 1) - 1
ip_cliente := lista[indice] se indice >= 0 senão endereço_remoto_da_conexão

# Alinhamento de tempos (de fora para dentro, tudo em segundos)
cliente.total        = 60
cliente.ociosidade_pool = 60                                   # < borda.ociosidade_frontal
borda.total          = 55    ; borda.ociosidade_frontal = 120  ; borda.ociosidade_traseira = 30
interno.total        = 50    ; interno.ociosidade_frontal = 65 ; interno.ociosidade_traseira = 30
aplicação.keepalive  = 65    # em cada salto: ociosidade de quem recebe > de quem abre
aplicação.chamada_dependente = 45

# Rota de fluxo contínuo
rota /eventos:
  buffering_resposta = desligado
  batimento_a_cada = 15      # < menor ociosidade da cadeia (30)
  ociosidade = 300

# Rota de upload
rota /arquivos:
  limite_corpo = 200MB
  requisição_em_fluxo = ligado   # perde retentativa entre origens
```

## Referências

**Livros**

- Ilya Grigorik, *High Performance Browser Networking*, cap. "HTTP/1.x" (keepalive, reuso de conexão, pipelining, bloqueio de cabeça de fila, intermediários) — https://hpbn.co/http1x/ — embasa: reuso de conexões persistentes, fila FIFO sem multiplexação em HTTP/1.x, conexões longas ocupando as conexões por host, e a fragilidade de intermediários frente a pipelining.
- Michael T. Nygard, *Release It!* (2ª ed.), capítulos sobre padrões de estabilidade (tempos de espera, falhas em integrações) (não aberto: citado por conhecimento consolidado) — embasa: ordenação de tempos de espera em cascata, e o proxy como ponto de integração; confirmado em parte pelas fontes abertas de ociosidade e 502 listadas abaixo.

**Artigos/papers**

- IETF, RFC 7239 — *Forwarded HTTP Extension* — https://www.rfc-editor.org/rfc/rfc7239 — embasa: parâmetros `for`/`by`/`host`/`proto`, ordem da lista, conversão do `X-Forwarded-For`, riscos de forjamento, vazamento de topologia e privacidade.

**Sites/guias de referência**

- HAProxy, *The PROXY protocol* (versões 1 e 2) — https://www.haproxy.org/download/2.9/doc/proxy-protocol.txt — embasa: cabeçalho enviado no início da conexão, formatos texto e binário, aceitar apenas de origens confiáveis e sem detecção automática, não usar em conexões multiplexadas, tempo limite para o cabeçalho.
- Envoy, *IP transparency* — https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/other_features/ip_transparency — embasa: mecanismos de preservação do endereço (cabeçalho de encaminhamento, protocolo de proxy, origem original), limitações de cada um e perda de reuso de conexões traseiras com o protocolo de proxy.
- NGINX, *ngx_http_proxy_module* — https://nginx.org/en/docs/http/ngx_http_proxy_module.html — embasa: buffering de resposta e de requisição, timeouts de conexão/leitura/escrita como intervalos entre operações, HTTP/1.1 e cabeçalho de conexão para reuso, promoção de protocolo, retentativa e buffering.
- AWS, *Edit attributes for your Application Load Balancer* — https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-load-balancer-attributes.html — embasa: ociosidade do balanceador menor que a da aplicação para evitar 502, envio periódico de dados em operações longas, duração máxima de keepalive do cliente com fechamento gracioso, normalização de requisições ambíguas.
- AWS, *Application Load Balancers* — https://docs.aws.amazon.com/elasticloadbalancing/latest/application/application-load-balancers.html — embasa: duas conexões por requisição (frontal e traseira), modos de tratamento do `X-Forwarded-For` (acrescentar, preservar, remover) e preservação do host.
