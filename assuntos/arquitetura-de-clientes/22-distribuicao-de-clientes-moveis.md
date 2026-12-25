---
assunto: arquitetura-de-clientes
topico: distribuicao-de-clientes-moveis
resumo: "Como um binário móvel chega ao dispositivo: assinatura, revisão pelas lojas, trilhas de teste, liberação gradual, ausência de reversão, trem de lançamentos, versionamento e atualização pelo ar."
quando_ler: "ao desenhar o processo de lançamento de um aplicativo móvel, definir cadência, critérios de interrupção, custódia de chaves ou o que pode ir pelo ar"
relacionados: [arquitetura-de-clientes/23-convivencia-com-versoes-antigas-em-campo, arquitetura-de-clientes/21-arquiteturas-de-clientes-moveis, arquitetura-de-clientes/18-performance-mobile, arquitetura-de-clientes/16-build-empacotamento-e-compatibilidade-de-plataformas, arquitetura-de-clientes/24-observabilidade-no-cliente, entrega-continua, seguranca-por-design]
---
# Distribuição de clientes móveis

Escopo: como o binário chega ao dispositivo. Pipeline de CI/CD, estratégias de implantação de servidor e feature flags como mecanismo estão em [../entrega-continua/](../entrega-continua/). Gestão geral de segredos e chaves está em [../seguranca-por-design/](../seguranca-por-design/). Suporte às versões antigas que já estão instaladas está em [./23-convivencia-com-versoes-antigas-em-campo.md](./23-convivencia-com-versoes-antigas-em-campo.md).

## Conceitos

**Por que não é implantação de servidor.** No servidor, a organização controla o ambiente: promove a versão, observa e reverte em minutos. No cliente móvel, o artefato é copiado para dispositivos que a organização não controla, passa por um intermediário com poder de veto (a loja) e só é substituído quando o usuário ou o sistema operacional decide atualizar. Quatro propriedades derivam disso:

1. **Irreversibilidade.** Um binário instalado não pode ser retirado nem revertido pelo emissor. A plataforma impede instalar versão com número de compilação menor que a instalada. "Reverter" é publicar uma versão nova (com número maior) que contém o código antigo ou a correção.
2. **Latência de correção.** Correção = nova compilação + revisão da loja + liberação + adoção pelo usuário. O ciclo é de horas a dias para publicar e de dias a semanas para a base ativa atualizar.
3. **Intermediário com veto.** A revisão pela loja tem prazo variável e pode rejeitar. O cronograma precisa de folga para isso.
4. **Coexistência permanente de versões.** Várias versões ficam ativas ao mesmo tempo contra o mesmo back-end. A curva de adoção de cada versão é um dado de projeto, não um detalhe.

**Assinatura de código.** Todo binário é assinado com uma chave privada. A plataforma só aceita atualização assinada pela mesma identidade da versão instalada. Perder a chave de assinatura, ou tê-la roubada, é um incidente de longa duração: no primeiro caso não há mais como publicar atualização do mesmo aplicativo; no segundo, um terceiro pode distribuir binário malicioso com a identidade do emissor. Por isso há dois modelos:

- **Chave única mantida pelo emissor:** o emissor guarda a chave de assinatura. Perda é, na prática, irrecuperável.
- **Duas chaves (upload e assinatura):** o emissor assina o pacote com uma chave de envio, e a loja reassina com a chave de assinatura que ela custodia. A chave de envio pode ser revogada e substituída por processo de recuperação; a chave de assinatura nunca sai da custódia da loja. É o modelo dominante e reduz o raio de dano do vazamento da chave que fica com o emissor. Em plataformas em que a assinatura é do emissor (certificados de distribuição com validade e perfis de provisionamento), certificados expiram e podem ser revogados e reemitidos, mas a identidade do aplicativo continua atrelada à conta de desenvolvedor.

**Trilhas.** A loja oferece canais com públicos crescentes: interno (equipe, sem revisão ou com revisão leve, disponível em minutos), beta fechado ou externo (convidados, normalmente com revisão da primeira compilação), beta aberto e produção. Uma compilação sobe pelas trilhas sem ser recompilada: o mesmo binário assinado que foi testado é o que chega à produção.

**Liberação gradual.** A loja entrega a atualização a uma fração dos usuários elegíveis, escolhidos aleatoriamente, que não são avisados. Há dois mecanismos distintos:

- **Por porcentagem definida pelo emissor** (a fração é ajustada manualmente: sobe, pausa, interrompe).
- **Por calendário fixo da loja** (por exemplo 1%, 2%, 5%, 10%, 20%, 50%, 100% ao longo de 7 dias), com pausa possível por tempo total limitado.

Em ambos, **pausar ou interromper não desinstala nada**: quem já recebeu continua com a versão. A liberação gradual limita a *exposição futura*, não corrige o passado. Além disso, quem busca a atualização manualmente na loja pode obtê-la mesmo durante a liberação gradual, e a fração que "já tem a versão" é maior que a nominal.

**Trem de lançamentos.** Modelo em que as versões saem em datas fixas, como horários de trem: em dia determinado cria-se o ramo de lançamento a partir do tronco; o que está pronto entra, o que não está espera o próximo trem. O trem não espera funcionalidade. Contrasta com lançamento por funcionalidade, em que a data da versão depende do término de um item.

**Versão de marketing × número de compilação.** A versão de marketing (ex.: `3.14.0`) é para pessoas e para a política de suporte. O número de compilação é um inteiro monotônico, exigido pela plataforma para ordenar compilações e impedir rebaixamento; é único por compilação enviada, mesmo que a versão de marketing se repita (por exemplo, várias compilações candidatas da mesma versão).

**Atualização pelo ar.** Parte do conteúdo do cliente pode ser substituída sem nova versão pela loja:

- **Pode:** conteúdo e dados (textos, traduções, configurações, parâmetros), recursos estáticos, e, em runtimes interpretados embutidos no binário, o pacote de código interpretado e seus recursos. Também interface dirigida pelo servidor ([./13-interface-dirigida-pelo-servidor.md](./13-interface-dirigida-pelo-servidor.md)) e ativação remota de funcionalidades já presentes no binário.
- **Não pode:** código nativo, dependências nativas, permissões declaradas, mudança de versão do runtime embarcado, e qualquer código executável que introduza ou altere funcionalidades de modo a contornar a revisão (as políticas das lojas proíbem baixar e executar código que altere funcionalidade do aplicativo, com exceção limitada). Atualização pelo ar só alcança binários cuja parte nativa seja compatível com o pacote enviado: por isso se amarra cada atualização a uma *versão de runtime*, e binários com runtime diferente não a recebem.

**Distribuição fora da loja pública.** Há três casos: (a) distribuição corporativa interna, para funcionários, por gestão de dispositivos ou loja privada, com programas de elegibilidade restrita; (b) distribuição privada de aplicativo sob medida para clientes específicos, ainda pela loja; (c) instalação direta do pacote (comum em ecossistemas que permitem fontes alternativas), em que a organização assume atualização, assinatura e confiança. Em todos, a irreversibilidade e a necessidade de assinatura continuam valendo.

## Regras

1. **DEVE** tratar cada versão publicada como irreversível e projetar a correção como "nova versão à frente", nunca como retorno. Porque: a plataforma impede instalar número de compilação menor que o instalado.
2. **DEVE** liberar toda versão de produção de forma gradual, começando por fração pequena (1% a 5%), e só ampliar após janela de observação com critérios medidos. Porque: a exposição é o único eixo que a organização ainda controla depois do envio.
3. **DEVE** definir, antes da liberação, critérios objetivos de pausa e de interrupção com limites numéricos e responsável com autonomia para acionar (ex.: taxa de sessões sem falha abaixo de limiar absoluto, aumento relativo de falhas contra a versão anterior, queda em métrica de negócio de controle, avaliações negativas acima de limiar). Porque: decidir o limite durante o incidente atrasa a pausa e gera discussão; o dano é proporcional ao tempo de exposição.
4. **DEVE** instrumentar a versão e a compilação em toda telemetria de falha e de negócio ([./24-observabilidade-no-cliente.md](./24-observabilidade-no-cliente.md)). Porque: sem comparar coorte da versão nova com a antiga, a liberação gradual não detecta nada.
5. **DEVE** usar a mesma compilação assinada em todas as trilhas, promovendo-a e não recompilando. Porque: recompilar invalida o que foi testado.
6. **DEVE** gerar o número de compilação por processo automático monotônico (contador da CI), nunca manualmente. Porque: número repetido ou menor é rejeitado, e erro humano consome compilação e tempo de revisão.
7. **DEVE** separar chave de envio e chave de assinatura quando a plataforma permitir, com a chave de assinatura sob custódia da loja ou de cofre com controle dual. Porque: permite revogar e substituir a chave que fica com o emissor sem perder a identidade do aplicativo.
8. **DEVE** guardar a chave de envio (ou de assinatura, quando mantida pelo emissor) em cofre com cópia cifrada em local independente, acesso por papel, registro de uso e política de recuperação testada. Porque: perda da chave de assinatura própria é irrecuperável e vazamento permite impersonar o emissor.
9. **DEVE** manter a chave fora do repositório e fora de arquivos de configuração da compilação; a CI recebe-a como segredo temporário e a assinatura ocorre em etapa isolada. Porque: configurações de assinatura em texto plano vazam por cópia do repositório.
10. **DEVE** escolher validade de chave maior que a vida esperada do aplicativo, respeitando o mínimo exigido pela loja. Porque: chave expirada impede atualização sem migração.
11. **DEVE** submeter para revisão com folga em relação à data de lançamento desejada e com metadados completos: conta de demonstração funcional, back-end ativo durante a revisão, política de privacidade, textos de justificativa de permissões, sem conteúdo provisório. Porque: a maior parte das rejeições vem de incompletude e de falhas evitáveis, e cada rejeição reinicia o prazo.
12. **DEVE** considerar o prazo de revisão imprevisível: ele costuma ser curto (a maior parte das submissões em até 1 a 2 dias), mas sem garantia, e pode ser mais longo em períodos de pico, para primeira submissão ou para categorias reguladas. Porque: o plano não pode depender da cauda rápida.
13. **DEVE** usar a trilha interna a cada compilação candidata e trilha de beta externa antes de cada versão maior, com ciclo de feedback e telemetria. Porque: pegam falhas antes de a revisão e de a exposição pública.
14. **DEVE** pedir revisão acelerada apenas para correção crítica de falha em produção e documentar passos de reprodução. Porque: o canal existe para circunstâncias extraordinárias e uso rotineiro o desvaloriza.
15. **DEVERIA** adotar trem de lançamentos com cadência fixa (semanal, quinzenal ou mensal conforme o tamanho da organização), com data de corte conhecida de todos, em vez de lançar por funcionalidade. Porque: o trem remove a negociação "espera-se esta funcionalidade?", torna previsível o que a revisão e a QA consomem, e mantém a quantidade de mudanças por versão pequena e rastreável.
16. **DEVERIA** desacoplar *lançar o binário* de *ligar a funcionalidade*: toda funcionalidade incompleta entra desligada por controle remoto e é ativada depois por fração. Porque: permite cortar o trem na data sem esperar o item e, se a funcionalidade falhar, desliga sem nova versão. O mecanismo de flags em si está em [../entrega-continua/](../entrega-continua/).
17. **DEVERIA** definir o ramo de lançamento com corte a partir do tronco, aceitar nele apenas correções, e integrar de volta ao tronco toda correção feita no ramo. Porque: a versão em estabilização deve convergir, e o tronco não pode perder a correção.
18. **DEVERIA** tratar correção urgente (hotfix) como um trem extra de escopo mínimo, com o mesmo caminho de trilhas e liberação gradual acelerada, não como atalho que pula teste. Porque: o hotfix apressado é a principal causa da segunda versão ruim.
19. **DEVERIA** manter, para cada versão, dono do lançamento (rodízio entre engenheiros) com lista de verificação gerada pela CI e poder de pausar a liberação. Porque: sem dono nomeado, ninguém olha os painéis ou ninguém tem autoridade para pausar.
20. **DEVERIA** usar atualização pelo ar apenas para o que as políticas das lojas permitem (conteúdo, configuração e pacote interpretado dentro do mesmo propósito aprovado), amarrada à versão de runtime, com liberação gradual e capacidade de republicar a versão estável anterior. Porque: encurta a correção de falhas em parte interpretada sem violar política e sem entregar código a binário incompatível.
21. **DEVERIA** tratar o pacote enviado pelo ar como compilação: versão própria, telemetria própria, mesmos critérios de interrupção. Porque: falha nele atinge toda a base elegível de uma vez.
22. **EVITAR** usar atualização pelo ar para mudar finalidade ou funcionalidade principal do aplicativo depois da aprovação. Porque: viola política das lojas e arrisca remoção do aplicativo, que é pior que qualquer atraso.
23. **EVITAR** planejar lançamento de data cravada (campanha, evento regulatório) com submissão na véspera. Porque: um dia de rejeição inviabiliza a data.
24. **EVITAR** acoplar a versão mínima aceita pelo back-end ao dia do lançamento do aplicativo. Porque: a adoção é lenta e parcial; o contrato é discutido em [./23-convivencia-com-versoes-antigas-em-campo.md](./23-convivencia-com-versoes-antigas-em-campo.md).
25. **EVITAR** compartilhar a mesma chave de assinatura entre ambientes de teste e produção, ou entre equipes sem necessidade. Porque: amplia a superfície de vazamento e impede revogação isolada.
26. **DEVE** manter um calendário das exigências de base técnica de cada loja (versão alvo do sistema, versão das ferramentas de compilação, versão mínima de sistema, declarações obrigatórias) e subir a base com meses de folga. Porque: fora do prazo a loja recusa qualquer envio, inclusive a correção urgente de uma linha, e pode deixar de oferecer o aplicativo parado a usuários novos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A versão de produção é nova e a plataforma oferece liberação por porcentagem manual | Comece em 1% a 5%; avance após janela de observação com critérios medidos; pause ao violar qualquer critério | Se a plataforma só tem calendário fixo, use-o e acione pausa; complemente com funcionalidade desligada por controle remoto |
| Critério de interrupção violado durante a liberação | Pause/interrompa; avalie se desligar funcionalidade remotamente basta | Se a falha é no código sempre ativo, prepare nova versão corrigida e libere com revisão acelerada |
| Falha grave já chegou a parte da base | Interrompa a liberação, corrija à frente, libere nova versão (número maior) e, se necessário, exija atualização na tela de entrada | Se a falha é só de conteúdo ou interpretada, republique o pacote anterior pelo ar |
| Time grande ou muitas funcionalidades concorrentes | Trem de lançamentos de cadência fixa (quinzenal ou semanal), funcionalidades atrás de controle remoto | Time pequeno com poucas mudanças: cadência mensal ou sob demanda, mas ainda com data de corte |
| Funcionalidade não terminou no corte | Fica desligada e segue no trem; ativa-se depois | Não segure o trem; só cancele a versão se o motivo for falha bloqueante |
| Correção urgente em produção | Ramo do trem anterior, escopo mínimo, trilha interna, liberação acelerada | Se é só conteúdo/configuração, via atualização pelo ar ou controle remoto |
| A mudança é de texto, tradução, configuração ou pacote interpretado dentro do propósito aprovado | Atualização pelo ar, amarrada à versão de runtime, liberação gradual | Mudança nativa, permissão ou runtime: nova versão pela loja |
| Quer perder a menor chance de perder a identidade do aplicativo | Modelo de duas chaves; chave de assinatura sob custódia da loja | Se a loja não oferece, mantenha chave própria com cópia cifrada independente e papel de guardião |
| Chave de envio vazou ou foi perdida | Revogar via processo de recuperação da loja, emitir nova chave e auditar compilações recentes | Chave de assinatura própria vazada: abra incidente, planeje migração de chave suportada ou novo identificador de aplicativo, assumindo perda da base |
| Distribuição para funcionários ou clientes específicos | Canal privado da loja ou gestão de dispositivos, conforme elegibilidade | Fora da loja só quando o ecossistema permitir e a organização assumir assinatura, atualização e confiança |
| Primeira submissão, categoria regulada ou data comprometida | Submeta com semanas de folga; revisão da beta externa antes | Versões rotineiras: 2 a 3 dias de folga no mínimo no calendário do trem |
| A loja anunciou nova versão alvo ou de ferramentas de compilação | Migração como item do trem, concluída meses antes do prazo | Perto do prazo: pedir extensão onde a loja oferece e suspender outras entregas até migrar |

> Nota (posição minoritária): parte da indústria, ao operar com muitas equipes e infraestrutura de flags madura, lança a partir do tronco a cada commit aprovado (cadência contínua) e usa apenas controle remoto e liberação gradual para conter risco. A posição dominante em clientes móveis é o trem de cadência fixa, porque revisão, QA manual e curva de adoção impõem custo por versão que a cadência contínua multiplica. Outra divergência: parte dos autores prefere liberação gradual com calendário da loja (simples, sem decisão), outra prefere porcentagem manual (controle). Adote a manual quando o time tiver telemetria por versão e responsável de plantão; senão o calendário fixo é melhor que nada.

> Nota (posição minoritária): a política da revisão varia por loja e muda com frequência; trate toda regra de política como dado a reconfirmar em cada ciclo, não como constante.

## Checklist

**Ao planejar**

- [ ] Prazos de base técnica de cada loja no calendário, com dono e data relida na fonte neste ciclo.
- [ ] A estratégia de correção assume que não há reversão do binário instalado.
- [ ] Cadência do trem definida, com data de corte, data de submissão e data de liberação publicadas em calendário compartilhado.
- [ ] Folga para revisão incluída, inclusive para rejeição e reenvio.
- [ ] Modelo de chaves decidido (duas chaves, custódia, cópia cifrada, papéis, processo de recuperação documentado e ensaiado).
- [ ] Critérios numéricos de pausa e interrupção definidos e acessíveis ao dono do lançamento.
- [ ] Telemetria por versão e por compilação funcionando em falhas, sessões e métrica de negócio de controle.
- [ ] Controle remoto para desligar cada funcionalidade nova sem nova versão.
- [ ] Mapa do que pode ir pelo ar e do que exige nova versão, conforme política das lojas.
- [ ] Política de versão mínima aceita pelo back-end alinhada com [./23-convivencia-com-versoes-antigas-em-campo.md](./23-convivencia-com-versoes-antigas-em-campo.md).
- [ ] Caminho de distribuição privada (se houver) com elegibilidade verificada.

**Ao revisar**

- [ ] A compilação enviada à produção é a mesma que passou pelas trilhas interna e beta.
- [ ] Número de compilação gerado por contador automático e maior que o anterior.
- [ ] Metadados completos: conta de demonstração, back-end disponível, privacidade, justificativas de permissão, sem conteúdo provisório.
- [ ] Liberação começa em fração pequena e há janela de observação antes de cada aumento.
- [ ] Alguém nomeado observa os painéis e pode pausar sem pedir autorização.
- [ ] Chave não está no repositório nem em arquivo de configuração da compilação.
- [ ] Segredos de assinatura chegam à CI de forma temporária; uso da chave é registrado.
- [ ] Toda correção do ramo de lançamento foi integrada de volta ao tronco.
- [ ] Pacote enviado pelo ar não altera finalidade nem funcionalidade principal e está amarrado à versão de runtime.
- [ ] Curva de adoção da versão anterior consultada antes de remover suporte a algo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Plano de incidente diz "reverter a versão" | Reescrever como: pausar liberação, desligar funcionalidade por controle remoto, publicar correção à frente |
| Versão sai 100% no primeiro dia | Liberação gradual obrigatória com critérios |
| Critérios de interrupção discutidos só durante o incidente | Definir limites numéricos e responsável antes da liberação |
| Data de lançamento depende de funcionalidade ainda em desenvolvimento | Trem de cadência fixa e funcionalidade desligada |
| Submissão na véspera de campanha ou evento | Submeter com folga ou usar controle remoto para ativar na data |
| Recompilação para "produção" depois do beta | Promover a mesma compilação assinada |
| Números de compilação digitados à mão; rejeição por número repetido | Contador automático na CI |
| Única cópia da chave no notebook de uma pessoa | Cofre com cópia cifrada independente e processo de recuperação ensaiado |
| Chave e senha no repositório ou em arquivo de configuração do build | Mover para segredo da CI, remover do histórico, rotacionar |
| Chave de assinatura própria sem plano de perda | Adotar modelo de duas chaves ou plano formal de migração |
| Hotfix pulando trilhas de teste "porque é urgente" | Hotfix de escopo mínimo pelo mesmo caminho, com liberação acelerada |
| Pacote pelo ar altera funcionalidade principal depois da aprovação | Voltar a passar por nova versão e revisão; restringir o pacote ao permitido |
| Pacote pelo ar sem versão de runtime, entregue a binários incompatíveis | Amarrar cada pacote a uma versão de runtime |
| Telemetria sem versão ou compilação | Incluir ambos em todos os eventos |
| Pausa dependente de aprovação de gerência | Dono do lançamento com autonomia para pausar |
| Back-end rejeita versões antigas no dia do lançamento da nova | Política de versão mínima baseada em curva de adoção |
| Interromper a liberação e achar que quem já instalou foi corrigido | Registrar que interromper limita exposição; corrigir à frente |

## Exemplo agnóstico

Calendário de um trem quinzenal e política de liberação, em pseudocódigo.

```
# Trem de lançamentos (cadência: 14 dias)
dia 0  (corte)      criar ramo_release a partir do tronco
                    versao_marketing = "N.M.0"
                    numero_compilacao = contador_ci.proximo()
                    compilar e assinar com chave_de_envio -> candidata
dia 0-1             trilha_interna(candidata) + regressão automatizada
dia 1-3             beta_externa(candidata)  # primeira compilação passa por revisão
dia 3  (submissão)  enviar candidata à loja; folga mínima de 3 dias até a data de liberação
dia 6  (aprovada)   liberação gradual por porcentagem manual:
                       etapas = [2%, 5%, 10%, 25%, 50%, 100%]
                       janela_observacao = 24 h por etapa
dia 14              novo corte; a versão anterior deve estar em 100% ou interrompida

# Critérios (avaliados por coorte_nova contra coorte_anterior, com mínimo de sessões)
se sessoes_sem_falha(coorte_nova) < limite_absoluto
   ou falhas_por_sessao(coorte_nova) > 1.3 * falhas_por_sessao(coorte_anterior)
   ou metrica_negocio_controle(coorte_nova) < 0.95 * metrica_negocio_controle(coorte_anterior):
        pausar_liberacao()
        avisar(dono_do_lancamento, canal_incidente)
        se funcionalidade_nova_e_causa: desligar_remotamente(flag)
        senao: iniciar_correcao_a_frente(ramo_release)   # nunca "reverter"

# Correção urgente
hotfix: ramo a partir da versão em produção, escopo mínimo,
        numero_compilacao = contador_ci.proximo(),
        trilha_interna -> submissão acelerada (com passos de reprodução) -> liberação em 10% -> 100%
        integrar correção no tronco

# Atualização pelo ar (somente conteúdo e pacote interpretado)
pacote.versao_runtime = versao_runtime_do_binario
publicar(pacote, fracao = 5%) ; observar ; ampliar ou republicar(pacote_anterior_estavel)

# Chaves
chave_de_assinatura : custódia da loja (nunca exportada)
chave_de_envio      : cofre com acesso por papel + cópia cifrada independente + registro de uso
perda_da_chave_de_envio -> solicitar redefinição à loja com prova de titularidade
```

## Referências

**Livros**

- Gergely Orosz, *Building Mobile Apps at Scale: 39 Engineering Challenges* — https://bitrise.io/blog/post/building-mobile-apps-at-scale-download-e-book — embasa: parte sobre release management, equipe de plataforma, feature flags e longo histórico de versões antigas (página de apresentação do livro aberta; o texto dos capítulos de lançamento não foi aberto, por isso as regras sobre cadência, liberação gradual e dono do lançamento vêm confirmadas pelas outras fontes desta lista).
- Jez Humble e David Farley, *Continuous Delivery*, cap. 10 (Implantação e lançamento de aplicações) e cap. 5 (Anatomia do pipeline) — (não aberto: citado por conhecimento consolidado) — embasa: promover a mesma compilação por todos os estágios, não recompilar, e plano de recuperação por avanço; confirmado nesta base pela documentação das trilhas de teste e pelo artigo sobre a SoundCloud.

**Artigos/papers**

- SoundCloud Developers, "Release Quality and Mobile Trains" — https://developers.soundcloud.com/blog/quality-mobile-trains — embasa: trem quinzenal, corte do ramo, capitães de lançamento em rodízio, hotfix como exceção, beta e depois percentuais crescentes.
- Gergely Orosz, "Shipping to Production", The Pragmatic Engineer — https://blog.pragmaticengineer.com/shipping-to-production/ — embasa: rollout por etapas com critérios de avanço, métricas de controle, 4 estágios com interrupção automática, plano de reversão fácil e revisões sem culpa (o artigo não trata de trem móvel especificamente).

**Blogs**

- The Pragmatic Engineer (fonte do artigo acima, ponto de partida para cadência e plataforma de lançamento).

**Sites/guias de referência**

- Android Developers, "Sign your app" — https://developer.android.com/studio/publish/app-signing — embasa: duas chaves (envio e assinatura), custódia pela loja, reset da chave de envio, impossibilidade de recuperar chave própria perdida, validade mínima de 25 anos e fim após 22/10/2033, remoção de credenciais dos arquivos de build.
- Android Developers, "Version your app" — https://developer.android.com/studio/publish/versioning — embasa: número de compilação como inteiro crescente, proteção contra rebaixamento, versão exibida separada, número já usado não pode ser reenviado.
- Google Play Console Help, "Release app updates with staged rollouts" — https://support.google.com/googleplay/android-developer/answer/6346149 — embasa: seleção aleatória, aumento manual, interrupção que não reverte instalações, correção por novo lançamento.
- Apple Developer, "Release a version update in phases" — https://developer.apple.com/help/app-store-connect/update-your-app/release-a-version-update-in-phases/ — embasa: calendário de 7 dias (1/2/5/10/20/50/100%), pausa até 30 dias no total, atualização manual fora do controle.
- Apple Developer, "App Store Review Guidelines" — https://developer.apple.com/app-store/review/guidelines/ — embasa: completude (2.1), conta de demonstração, proibição de baixar código que altere funcionalidade (2.5.2).
- Apple Developer, "App Review" — https://developer.apple.com/distribute/app-review/ — embasa: prazos típicos (50% em 24 h, 90% em 48 h), revisão acelerada, causas comuns de rejeição, apelação.
- Apple Developer, "TestFlight overview" — https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/ — embasa: testadores internos (até 100) e externos (até 10.000), revisão da primeira compilação externa, expiração em 90 dias.
- Apple Developer, "Apple Developer Enterprise Program" — https://developer.apple.com/programs/enterprise/ — embasa: distribuição corporativa só para funcionários, requisitos e alternativas.
- Expo Docs, "EAS Update" — https://docs.expo.dev/eas-update/introduction/ — embasa: o que pode ir pelo ar (JS e recursos) e o que exige novo binário, versão de runtime, liberação gradual e republicação da versão anterior.
- Google Play Console Help, *Target API level requirements* — https://support.google.com/googleplay/android-developer/answer/11926878 — embasa: exigência recorrente de versão alvo; desde 31/08/2026, envio novo ou atualização com alvo no nível 36, e aplicativo abaixo do nível 35 indisponível a usuários novos em sistemas mais recentes; extensão até 01/11/2026.
- Apple Developer, *Upcoming requirements* — https://developer.apple.com/news/upcoming-requirements/ — embasa: desde 28/04/2026, envio só com as ferramentas e o SDK da versão 26; desde 09/09/2026, alvo mínimo de sistema 13 para aplicativos móveis.
