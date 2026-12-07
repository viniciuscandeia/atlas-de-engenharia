---
categoria: incidentes
slug: certificado-tls-expirado
titulo: "Um certificado TLS expirou e derrubou a API: como prevenir e responder?"
dificuldade: pleno
frequencia: media
atlas: [infraestrutura-e-runtime/20-tls-e-gestao-de-certificados, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais, seguranca-por-design/10-gestao-de-segredos, observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/15-monitoramento-sintetico-e-de-caixa-preta, observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes, infraestrutura-e-runtime/15-infraestrutura-como-codigo]
---

# Um certificado TLS expirou e derrubou a API: como prevenir e responder?

## Cenário

Às 06h02 de uma terça-feira, o monitoramento mostra 100% de erro nas chamadas à `api.exemplo.com.br`: navegadores exibem "sua conexão não é particular" e os aplicativos móveis registram `SSLHandshakeException: certificate expired`. Os servidores estão de pé, CPU e memória normais, nenhum deploy recente. O certificado do domínio venceu à meia-noite UTC. A pessoa que o instalou há um ano saiu da empresa; a renovação era um item manual de uma planilha.

É um incidente evitável e por isso "sem desculpa": a entrevista quer ver **resposta rápida e correta** (sem afrouxar segurança) e **prevenção estrutural** (automação, inventário, monitoramento), não "colocar um lembrete no calendário".

## Perguntas a fazer

- **Qual certificado expirou e onde?** Folha (do domínio) ou intermediário? No balanceador/CDN, no *origin*, em um proxy interno, em um serviço com mTLS, em um certificado de cliente? Um domínio pode ter vários pontos de terminação TLS com certificados diferentes.
- **Qual o escopo?** Só o endpoint público, ou também APIs internas, webhooks de parceiros, aplicativos que fixam certificado (*pinning*), integrações que validam a cadeia?
- **Foi o certificado ou o relógio?** Um relógio errado no cliente ou no servidor produz o mesmo erro. Confirme a data de validade do certificado servido.
- **Qual é a cadeia?** O intermediário também venceu? Ou o servidor deixou de enviar a cadeia completa?
- **Como o certificado é emitido e instalado?** Manual, script, ACME, serviço gerenciado da nuvem? Quem é o dono?
- **A renovação falhou antes? Quando?** Se uma renovação automática falhou há 30 dias sem alerta, o problema é o monitoramento da renovação.
- **Existe um novo certificado válido pronto?** Em um cofre, na CA, em um *secret*.

## Mitigação imediata

Objetivo: **voltar a servir um certificado válido**, sem enfraquecer a segurança de quem usa.

1. **Declarar o incidente** (impacto total e visível). Designar quem instala, quem comunica.
2. **Emitir um certificado novo e instalar.** Se existe automação, forçá-la: `cmctl renew <nome-do-certificado>` (cert-manager) ou o comando do cliente ACME (`certbot renew --force-renewal`, apenas se o desafio funcionar). Sem automação: pedir à CA (emissão de DV costuma levar minutos), gerar nova chave e CSR, instalar. Em nuvem, o serviço gerenciado de certificados pode emitir e anexar ao balanceador em poucos minutos.
3. **Instalar com a cadeia completa** (certificado + intermediários na ordem correta) e **recarregar** o processo: `nginx -t && nginx -s reload`, ou reiniciar o *ingress controller*/pods. Muitas aplicações só leem o certificado ao iniciar; um *secret* atualizado não basta. O cert-manager documenta que quem carrega o certificado só na inicialização precisa ser reiniciado (manualmente ou com ferramentas do tipo Reloader).
4. **Verificar de fora**, do ponto de vista do cliente:
   ```bash
   openssl s_client -connect api.exemplo.com.br:443 -servername api.exemplo.com.br -showcerts </dev/null 2>/dev/null \
     | openssl x509 -noout -subject -issuer -dates
   ```
   Confirme `notAfter` no futuro e que a resposta vem de **todas** as instâncias/zonas/regiões (CDN e *origin* são certificados diferentes), não de uma.
5. **Não aceitar atalhos inseguros:** nunca instruir clientes a ignorar erro de certificado, desabilitar a verificação (`curl -k`, `verify=False`) ou voltar para HTTP. Para usuários, a orientação é aguardar; para parceiros, notificar a janela.
6. **Comunicar** a resolução, e limpar efeitos secundários: filas de reprocessamento, *webhooks* que falharam, caches de erro DNS/CDN, aplicativos com *pinning* (podem exigir que o novo certificado use a mesma chave ou que haja pin de reserva).

## Diagnóstico

O sintoma é inequívoco; o trabalho é saber **qual** certificado e **por quê** a renovação falhou. Hipóteses por probabilidade:

| # | Hipótese | Sinal |
|---|---|---|
| 1 | **Certificado folha expirou** sem renovação (processo manual, dono ausente, certificado fora do inventário) | `openssl s_client ... | openssl x509 -noout -dates` mostra `notAfter` no passado |
| 2 | **Renovação automática falhou em silêncio** (desafio ACME quebrado, credencial de API do DNS vencida, limite de emissão da CA, *firewall* bloqueando o desafio) | Logs do cliente ACME ou eventos do `Certificate`/`Order`/`Challenge` no cluster; `status.renewalTime` no passado |
| 3 | **Certificado renovado mas o processo não recarregou** | O *secret*/arquivo no disco está novo; o `s_client` ainda mostra o antigo; o processo não foi reiniciado |
| 4 | **Intermediário expirado ou cadeia incompleta** | `-showcerts` mostra cadeia faltando ou com um certificado vencido; falha em alguns clientes e não em outros |
| 5 | **Outro ponto de terminação com certificado diferente** (CDN, *origin*, serviço interno, mTLS) | `s_client` contra cada hostname/IP/região devolve certificados diferentes |
| 6 | **Relógio errado** (cliente ou servidor) | Certificado válido pelo `s_client`, mas erro local; `date -u` e NTP desalinhados |
| 7 | **Certificado de cliente (mTLS) ou de serviço a serviço expirou** | Erros apenas entre serviços internos; handshake rejeitado pelo servidor |

Duas observações de método: (a) separar **"o que quebrou"** de **"por que o processo deixou quebrar"**; a segunda pergunta é a que vira ação de prevenção; (b) a causa de organização aparece com frequência: no postmortem da Mozilla sobre o incidente de extensões de 2019, a equipe sabia da expiração, mas acreditava erroneamente que o navegador ignorava datas de validade, e o plano de QA não tinha testes de expiração de certificado.

## Causas raiz comuns

- **Renovação manual**, dependente de memória, planilha ou de uma pessoa (férias, rotatividade, saída da empresa).
- **Certificado fora do inventário**: instalado por outro time, em um ponto esquecido (CDN, ambiente legado, appliance).
- **Automação sem monitoramento da própria automação**: o job de renovação falha e ninguém é avisado.
- **Alerta só por e-mail** para um endereço de pessoa ou de lista sem dono; fica ignorado ou vai para spam.
- **Renovação feita, mas sem *reload*** do processo.
- **Expiração de intermediário ou de raiz** e clientes antigos sem a cadeia nova.
- **Falta de dono** e de processo para certificados de uso interno e de mTLS.
- **Desconhecimento do comportamento de falha** em clientes, que não conseguem se recuperar sem atualização (aplicativos com certificado fixado).
- Validade de certificados públicos cada vez menor: a automação deixa de ser opcional. O texto da Sectigo menciona a validade máxima de 200 dias hoje e previsão de 47 dias até março de 2029.

## Solução recomendada

**Decisão**: **automatizar ponta a ponta com ACME** (ou o serviço gerenciado de certificados do provedor): emissão, renovação com folga grande, instalação e *reload* sem humanos, **somada a um monitoramento externo do certificado realmente servido** que alerta com tempo de sobra. Em Kubernetes, o cert-manager faz a renovação; fora, um cliente ACME com *hook* de reload; na borda (CDN/balanceador), certificados gerenciados pelo provedor. O alerta é independente da automação (se a automação morrer, o alerta continua).

```mermaid
flowchart LR
    CA[CA com ACME] <-- desafio e emissão --> AUTO[Automação ACME<br/>cert-manager / cliente ACME]
    AUTO -- renova com 1/3 da validade restante --> SEC[(Secret / cofre)]
    SEC --> RL[Reload sem downtime<br/>Reloader / hook / rolling restart]
    RL --> EDGE[Balanceador / CDN / pods]
    PROBE[Sonda externa<br/>TLS handshake a cada 5 min] --> EDGE
    PROBE -- dias até expirar < limite --> ALERTA[Ticket em 30 e 14 dias<br/>Page em 7 e 3 dias]
    INV[(Inventário: dono, local,<br/>emissor, validade)] <-- descoberta por varredura --> PROBE
    AUTO -- falha de renovação --> ALERTA
```

Pontos de projeto:

1. **Renovar cedo.** A recomendação do Let's Encrypt é renovar quando resta um terço da validade (com certificados de 90 dias, renovar cerca de 60 dias após a emissão), e o cert-manager, por padrão, renova a 2/3 da duração. Assim, uma falha de renovação tem semanas para ser notada e corrigida, e uma falha não é tratada como erro fatal: retentativas com *backoff* e erro encaminhado a um responsável.
2. **Inventário com dono**: toda terminação TLS (borda, internos, mTLS, certificados de cliente) tem entrada com local, emissor, dono (time, não pessoa) e validade. A descoberta por varredura da rede e dos *secrets* encontra certificados esquecidos.
3. **Monitoramento externo e independente** da validade do certificado servido (`openssl s_client`, um *exporter* de probe ou monitoramento sintético), por hostname, porta e região. O alerta mede o que o cliente vê, não o que o *secret* contém.
4. **Escalonamento do alerta**: 30 e 14 dias abrem ticket para o time dono; 7 e 3 dias viram página. Um alerta que acorda alguém deve ser acionável; o alerta de 30 dias é de rotina porque a automação já deveria ter renovado: se chegou a 30 dias restantes, a **renovação falhou** e isso é o incidente real.
5. **Reload automático** quando o certificado muda (Reloader, *hook*, *rolling restart*), validado por teste.
6. **Teste de renovação**: um ambiente com certificados de vida curta (por exemplo, 1 hora) onde a renovação ocorre continuamente, provando que a cadeia inteira funciona antes de produção.

**Por que esta escolha e não "alertas melhores sobre o processo manual":** alertas melhoram a detecção, mas mantêm o humano no caminho, e com a validade encolhendo (e o número de certificados crescendo) o processo manual deixa de escalar. A automação elimina a classe de falha; o alerta cobre o que a automação não vê.

## Prevenção

- Automação ACME ou certificados gerenciados em **todas** as terminações; zero certificado manual sem exceção documentada, dono e data de revisão.
- **Sonda externa** do handshake e da validade, com alertas escalonados e painel de "dias até expirar" por ativo.
- **Alerta sobre a renovação** (falha de `Order`/`Challenge`, `renewalTime` vencido, erro do cliente ACME) em vez de apenas sobre a validade.
- **Inventário** com dono e revisão trimestral; varredura de descoberta periódica.
- **Teste de expiração em QA** (avançar o relógio, usar certificado de vida curta) para clientes e serviços, para descobrir comportamento de falha e fixação de certificado.
- **Cadeia completa** servida e validada; *pinning* apenas com pin de reserva e processo de rotação.
- **Runbook** com os comandos de emissão, instalação e *reload*, e simulação periódica da perda do certificado.
- **Postmortem sem culpa** do incidente, com ações de prevenção que tenham dono e prazo.
- Padronizar **cargos, não pessoas**, como donos (lista de e-mail monitorada, escala de plantão).

## Erros comuns

- Resolver instalando o certificado novo **sem recarregar** o processo e declarar vitória.
- Desabilitar a verificação de certificado nos clientes como "solução temporária".
- Confiar em lembrete de calendário ou e-mail da CA como controle.
- Monitorar a validade do certificado **no disco** e não o servido ao cliente.
- Esquecer os pontos de terminação secundários (CDN, *origin*, serviço interno, mTLS).
- Automatizar a emissão e não o *deploy* e o *reload*.
- Instalar apenas o certificado folha, sem os intermediários.
- Renovar no último dia, deixando zero margem para corrigir a falha.
- Atribuir a culpa a uma pessoa em vez de corrigir o processo.
- Ter a automação como único mecanismo, sem alerta independente.

## Follow-ups do entrevistador

- **O que muda com certificados de 47 dias?** → Renovação a cada ~30 dias em média, centenas de eventos por ano por domínio; manual deixa de ser viável. Automação e observabilidade da renovação viram requisito, e o desenho deve tolerar falhas de renovação com folga.
- **Como renovar sem downtime?** → Emitir novo certificado, publicar no *secret*/cofre e fazer *reload* gracioso ou *rolling restart*; terminadores modernos (proxy/balanceador) recarregam a configuração sem derrubar conexões. Teste com sonda externa durante a troca.
- **E certificados internos e mTLS?** → Uma CA interna com emissão automatizada de vida curta (por exemplo, malha de serviços ou PKI interna) com rotação transparente; mesmo monitoramento e inventário.
- **O que fazer com aplicativo móvel com certificado fixado (*pinning*)?** → Ter pin de reserva e processo de rotação planejado; sem isso, a expiração exige nova versão do aplicativo. Preferir fixar a chave pública de uma CA/reserva em vez do certificado folha.
- **Como saber se um cliente confia no novo intermediário?** → Testar com os clientes mais antigos suportados antes de mudar de cadeia; observar taxa de falha de handshake por versão de cliente após a troca.
- **Por que um alerta a 30 dias já é grave?** → Porque a automação deveria ter renovado a 2/3 da vida; chegar a 30 dias restantes significa que a renovação está falhando agora, com margem para corrigir antes do impacto.

## Ligações com o Atlas

- [TLS e gestão de certificados](../../assuntos/infraestrutura-e-runtime/20-tls-e-gestao-de-certificados.md): terminação TLS, cadeia, ciclo de vida e automação.
- [Entrada de tráfego e borda](../../assuntos/infraestrutura-e-runtime/22-entrada-de-trafego-e-borda.md): onde o TLS termina (CDN, balanceador, *ingress*).
- [Renovação e revogação de credenciais](../../assuntos/identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais.md): rotação como processo contínuo, não evento.
- [Gestão de segredos](../../assuntos/seguranca-por-design/10-gestao-de-segredos.md): chaves privadas e distribuição do material do certificado.
- [Princípios de alertas](../../assuntos/observabilidade-e-operacao/13-principios-de-alertas.md): alerta acionável e escalonado.
- [Monitoramento sintético e de caixa-preta](../../assuntos/observabilidade-e-operacao/15-monitoramento-sintetico-e-de-caixa-preta.md): sonda externa do que o cliente enxerga.
- [Postmortem e aprendizado com incidentes](../../assuntos/observabilidade-e-operacao/21-postmortem-e-aprendizado-com-incidentes.md): transformar a falha em ação de prevenção.
- [Infraestrutura como código](../../assuntos/infraestrutura-e-runtime/15-infraestrutura-como-codigo.md): declarar certificados e renovação de forma reproduzível.

## Referências

**Blogs**
- Sectigo, "How to avoid SSL certificate outages" — https://www.sectigo.com/blog/how-to-avoid-ssl-certificate-outages — embasa: causas comuns de outage (expiração, gestão manual, cadeia incompleta, nome não coberto), inventário, automação com ACME, monitoramento, redução da validade máxima (200 dias, previsão de 47 dias até março de 2029).
- Mozilla, "Add-ons outage post-mortem result" — https://hacks.mozilla.org/2019/07/add-ons-outage-post-mortem-result/ — embasa: expiração conhecida mas mal compreendida, ausência de testes de expiração no QA, lentidão do canal de atualização na recuperação.

**Sites/guias de referência**
- Let's Encrypt, "Integration Guide" — https://letsencrypt.org/docs/integration-guide/ — embasa: renovar com um terço da validade restante, falha de renovação não fatal com retentativas e erro enviado ao administrador, ARI.
- cert-manager, "Certificate resources" — https://cert-manager.io/docs/usage/certificate/ — embasa: duração padrão de 90 dias, renovação a 2/3 da vida, `renewBefore`, `status.renewalTime`, `cmctl renew`, aplicações que só leem o certificado ao iniciar exigem reinício.
- OpenSSL, `openssl s_client` — https://docs.openssl.org/master/man1/openssl-s_client/ — embasa: `-connect`, `-servername` (SNI), `-showcerts` (cadeia enviada pelo servidor, não verificada), `-verify_return_error`.
- Dan Luu, "post-mortems" (coletânea) — https://github.com/danluu/post-mortems — embasa: localização do postmortem da Mozilla sobre expiração de certificado e de um incidente da Azure com datas de validade de certificado inválidas.
