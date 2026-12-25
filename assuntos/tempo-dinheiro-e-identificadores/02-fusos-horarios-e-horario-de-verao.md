---
assunto: tempo-dinheiro-e-identificadores
topico: fusos-horarios-e-horario-de-verao
resumo: "Fuso é um conjunto de regras políticas e mutáveis, não um deslocamento fixo: como guardar, converter, resolver lacunas e sobreposições, atualizar a base de regras e definir o dia por fuso."
quando_ler: "ao modelar eventos futuros ou agendados, ao converter hora civil em instante, ao definir cortes diários, relatórios ou cobranças por fuso, ou ao decidir qual fuso (usuário, local, organização, servidor) vale para um dado"
relacionados: [tempo-dinheiro-e-identificadores/01-modelo-de-tempo-e-tipos-temporais, tempo-dinheiro-e-identificadores/03-persistencia-e-transporte-de-tempo, tempo-dinheiro-e-identificadores/04-aritmetica-de-calendario-e-recorrencia, tempo-dinheiro-e-identificadores/05-relogio-como-dependencia, tempo-dinheiro-e-identificadores/18-formatacao-e-interpretacao-por-locale, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, ../sistemas-distribuidos-e-consistencia/, ../ciclo-de-vida-dos-dados/]
---
# Fusos horários, deslocamentos e horário de verão

## Conceitos

**Deslocamento (offset).** Número fixo de horas e minutos somado ao UTC para obter a hora civil, válido em um único instante. Dois valores com o mesmo deslocamento hoje podem divergir em qualquer outra data. Um deslocamento identifica um instante, mas não diz nada sobre como a hora local evoluirá.

**Fuso (zona) com regras.** Identificador estável de uma região cujos relógios concordam em todos os instantes de um período relevante, mais o conjunto de regras que mapeia instante em deslocamento: deslocamento-padrão, transições de horário de verão, mudanças históricas. Duas regiões no mesmo deslocamento-padrão podem ser zonas distintas porque uma adota horário de verão e a outra não. A zona não tem "deslocamento base" único: o conjunto de deslocamentos muda ao longo do tempo e pode ter mais de dois valores num ano.

**Base pública de regras de fuso.** Dataset mantido por voluntários, publicado sem calendário fixo (de duas a sete versões por ano entre 2020 e 2026), que serve de referência para sistemas operacionais, bibliotecas de data e protocolos. Seus identificadores têm a forma `Área/Localidade` (continente ou oceano, mais cidade), evitando nomes de países para sobreviver a renomeações e mudanças de fronteira. Ela registra com fidelidade o relógio desde 1970; antes disso, os dados são incompletos e frequentemente incertos. A própria base declara que suas previsões futuras estarão erradas sempre que um governo mudar a regra.

**Natureza política.** Quem define a hora civil é um governo, não a física. As mudanças podem ter aviso de meses ou de poucos dias, podem ser revertidas, podem pular um dia do calendário, podem dividir ou fundir regiões. Exemplos reais: um país abolir o horário de verão com semanas de antecedência; outro reinstituí-lo no ano seguinte; outro reverter, antes de entrar em vigor, uma abolição já publicada; um país parar de mudar o relógio e ficar permanentemente em um deslocamento. Regras futuras na base são previsão baseada na lei vigente, não fato.

**Transições.** Cada mudança de deslocamento é modelada como instantânea, produzindo dois casos na hora civil:

- **Lacuna (hora inexistente).** Ao avançar o relógio, um intervalo de hora civil nunca ocorre (ex.: 02:30 num dia de avanço de 02:00 para 03:00). Uma hora civil nessa faixa não corresponde a nenhum instante.
- **Sobreposição (hora ambígua).** Ao atrasar o relógio, um intervalo de hora civil ocorre duas vezes (ex.: 01:30 num dia de recuo de 02:00 para 01:00). Uma hora civil nessa faixa corresponde a dois instantes, e o deslocamento é o que distingue um do outro.

Transições não se limitam a uma hora nem à meia-noite: existem saltos de trinta minutos, de um dia inteiro, e transições às 24:00 ou perto dela, que fazem o próprio dia civil ter 23, 24, 25 ou outra quantidade de horas.

**Direção da conversão.**

- Instante → hora civil: sempre definida e única para um fuso e uma versão das regras. É função total.
- Hora civil → instante: pode ser inexistente (lacuna), única ou duas opções (sobreposição). Exige política de resolução.

**Hora flutuante.** Data ou hora civil sem fuso nem instante associado (aniversário, feriado, expediente). Vale o mesmo valor civil para todo observador. Converter uma hora flutuante em instante amarra-a a um fuso e pode deslocar a data exibida. Veja o modelo geral em [01-modelo-de-tempo-e-tipos-temporais](./01-modelo-de-tempo-e-tipos-temporais.md).

**Fusos relevantes num dado.** Um mesmo dado pode envolver vários fusos distintos, cada um com papel próprio:

- **Do evento ou local:** onde o fato ocorre ou ocorrerá (reunião numa cidade, voo, loja, consulta).
- **Do usuário (observador):** em que fuso a pessoa quer ver e digitar valores.
- **Da organização ou do contrato:** fuso que define o "dia" de negócio, cortes, vencimentos e cobranças.
- **Do servidor:** deve ser irrelevante para a lógica; só entra se um componente herdar o fuso do ambiente por acidente.

## Regras

1. **DEVE** distinguir, em modelo e API, três coisas: instante (ponto na linha do tempo), hora civil local (campos de calendário e relógio) e identificador de fuso. Porque: confundi-las é a causa de quase todo defeito temporal.
2. **DEVE** guardar o identificador de fuso (nome de região) e nunca um deslocamento como substituto de fuso, sempre que o valor se refira a uma regra futura ou recorrente. Porque: o deslocamento só vale para o instante em que foi medido.
3. **DEVE** tratar eventos futuros ancorados em hora local (reuniões, consultas, voos, agendamentos feitos pelo usuário) como hora civil local mais identificador de fuso. O instante é derivado e recalculável. Porque: a intenção do usuário é "9h na cidade X", e uma mudança de regra deve manter 9h, deslocando o instante.
4. **DEVE** tratar eventos já ocorridos e medições de máquina (logs, criação de registro, pagamentos recebidos) como instante, normalmente normalizado em UTC. Porque: são fatos imutáveis e sem intenção civil.
5. **DEVE** tratar explicitamente a conversão hora civil → instante com política declarada para lacuna e para sobreposição, escolhida por caso de uso. Porque: bibliotecas diferentes escolhem políticas diferentes por padrão, e o padrão pode ser inadequado.
6. **DEVE** rejeitar ou pedir confirmação ao usuário quando a hora civil digitada cair em lacuna ou sobreposição e a entrada for interativa. Porque: só o usuário sabe qual instante pretendia.
7. **DEVE** carregar o deslocamento junto da hora civil quando for necessário desambiguar uma sobreposição já resolvida (data-hora com deslocamento e, idealmente, o identificador de fuso). Porque: sem o deslocamento, "01:30" duas vezes é irrecuperável.
8. **DEVE** tratar a base de regras de fuso como dependência versionada, atualizável sem recompilar a aplicação, e registrar a versão em uso em cada componente (aplicação, banco, cliente, contêiner, runtime). Porque: regras mudam sem calendário fixo e componentes com versões diferentes produzem instantes diferentes para a mesma hora civil.
9. **DEVE** definir quem recalcula instantes derivados de eventos futuros quando a base for atualizada (rotina de reconciliação idempotente que parte da hora civil e do fuso gravados). Porque: instantes pré-calculados ficam errados silenciosamente após a mudança.
10. **DEVE** definir o fuso de negócio de cada relatório diário, corte, fechamento e cobrança como dado explícito (por organização, loja, contrato), nunca implícito no fuso do servidor ou do processo. Porque: "o dia de 10/03" tem limites diferentes em cada fuso.
11. **DEVE** calcular fronteiras de dia como início do dia civil no fuso de negócio convertido para instante, usando intervalo semiaberto [início do dia, início do dia seguinte). Porque: dias têm 23, 24 ou 25 horas e somar 24 horas erra nas transições.
12. **DEVE** usar identificadores de região da base (nomes canônicos) em dados e protocolos, aceitando aliases legados na entrada e normalizando-os. Porque: abreviações como CST ou IST são ambíguas, e nomes são renomeados com aliases mantidos.
13. **DEVERIA** deixar o usuário escolher e alterar o próprio fuso, guardá-lo no perfil, usar detecção (navegador, país, localização aproximada) apenas como sugestão inicial e mostrar o fuso aplicado junto de horários sensíveis. Porque: detecção automática erra (VPN, viagem, dispositivo mal configurado) e o fuso do usuário muda.
14. **DEVERIA** guardar, junto do evento futuro, a versão da base de regras usada ao derivar o instante (opcional, para diagnóstico e reprocessamento incremental). Porque: permite recalcular só o que mudou e investigar divergências.
15. **DEVERIA** manter o servidor e os processos em UTC e impedir lógica que dependa do fuso do ambiente, injetando o fuso explicitamente em toda conversão. Porque: fuso ambiente é estado global implícito e quebra em ambientes com configuração diferente.
16. **DEVERIA** limitar a base de zonas oferecida em interfaces às zonas atuais, com cidades de exemplo e nome localizado, omitindo zonas históricas, a menos que o domínio exija dados antigos. Porque: reduz escolha errada; zonas históricas são necessárias só para cálculo do passado.
17. **EVITAR** guardar apenas UTC para eventos futuros ancorados em hora local. Porque: perde a intenção original e fica errado após mudança de regra.
18. **EVITAR** guardar apenas hora civil sem fuso nem deslocamento. Porque: o valor fica sem referência e a ordenação entre registros de origens diferentes se torna impossível.
19. **EVITAR** abreviações de fuso (três a seis letras) como identificador, entrada ou chave. Porque: são ambíguas, não únicas e variam por idioma.
20. **EVITAR** identificadores sintéticos de deslocamento fixo ("UTC+3", "GMT-5") como substitutos de fuso real. Porque: não modelam horário de verão nem mudanças políticas. Use-os só quando a fonte do dado for de fato um deslocamento fixo.
21. **EVITAR** somar ou subtrair 24 horas (ou 86.400 segundos) para "o dia seguinte" em hora local; use aritmética de calendário sobre a hora civil e reconverta. Porque: o dia civil pode ter outra duração. Detalhes em [04-aritmetica-de-calendario-e-recorrencia](./04-aritmetica-de-calendario-e-recorrencia.md).
22. **EVITAR** copiar o deslocamento de um carimbo para um fuso de "deslocamento fixo" para satisfazer um formato que exige zona. Porque: congela o deslocamento para todas as datas futuras.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O valor é um fato ocorrido ou medido por máquina | Guarde instante (UTC), opcionalmente com o fuso de origem para exibição | Siga a linha seguinte |
| O valor é futuro e ancorado em hora local de um lugar (agenda, consulta, voo) | Guarde hora civil local + identificador de fuso; derive o instante e recalcule após atualização da base | Se o instante é o que importa (prazo absoluto, vencimento de certificado, embargo), guarde instante |
| O valor não tem fuso por natureza (aniversário, feriado, horário de funcionamento) | Guarde data ou hora flutuante, sem fuso | Se precisa virar instante, aplique o fuso de negócio explicitamente no momento do uso |
| O evento é recorrente em hora local | Guarde regra de recorrência + hora civil + fuso; materialize ocorrências por janela | Para intervalos fixos de máquina (a cada 6 h reais), recorra sobre instantes |
| Hora civil digitada cai em lacuna | Interativo: rejeite e peça nova hora. Automático: avance pela duração da lacuna (mantém a ordem relativa à hora esperada) e registre | Para fechamentos no fim do dia, use o início do intervalo após a lacuna |
| Hora civil digitada cai em sobreposição | Interativo: peça a escolha entre a primeira e a segunda ocorrência. Automático: escolha a primeira (mais cedo), de forma documentada, ou a que a regra de negócio exigir | Se o domínio é cobrança por consumo ou jornada de trabalho, defina a regra por contrato e teste os dois dias de transição |
| Dado ficou gravado e a regra de fuso mudou | Ancorado em hora civil: recalcule o instante com a nova base. Instante-fato: não toque, só a exibição muda | Se a mudança afeta o passado recente, revise os instantes derivados de dados de origem corrigidos |
| Fuso do usuário, do local ou da organização? | Exibir ao usuário: fuso do usuário. Agendar algo num lugar: fuso do local do evento (mostre também no fuso do usuário). Corte, fechamento, cobrança, relatório: fuso da organização ou do contrato | Nunca o fuso do servidor |
| Componentes têm versões diferentes da base de fusos | Alinhe a versão, ou concentre a conversão em um componente e transporte instante + hora civil + fuso | Se não for possível alinhar, trate a divergência como incidente com reconciliação, não como erro aceitável |
| Relatório diário em vários fusos | Um relatório por fuso de negócio, ou um fuso de referência por tenant declarado e exibido no relatório | Para visão global, agregue por instante em UTC e declare o dia como "dia UTC" |
| Entrada de fuso vem de abreviação | Peça região ou cidade; mapeie por país e hint; nunca inferir só da abreviação | Se só há deslocamento, guarde-o como tal, marcado como "sem regras futuras" |

> Nota (posição minoritária): parte da literatura de campo defende manter o servidor falando apenas UTC e empurrar toda a lógica de fuso e recorrência para os clientes, por simplicidade. A posição dominante em fontes normativas e de especialistas é guardar hora civil + fuso para eventos futuros locais, mantendo UTC para fatos. Para eventos cujo significado é um instante absoluto (certificados, embargos, expiração), guardar só o instante é correto.

> Nota (posição minoritária): alguns autores preferem guardar instante UTC + fuso + versão de regras e recalcular a partir daí; a posição dominante é guardar a hora civil original como fonte e o instante como derivado, porque é a hora civil que expressa a intenção e porque recalcular com várias versões de regras exige manter e carregar versões antigas.

## Checklist

**Ao planejar**

- [ ] Cada campo temporal está classificado: instante-fato, evento futuro local, hora flutuante ou duração.
- [ ] Cada evento futuro local tem hora civil e identificador de fuso como fonte da verdade.
- [ ] Existe política documentada para lacuna e para sobreposição por caso de uso.
- [ ] O fuso relevante (usuário, local, organização) está definido por dado, com origem (cadastro, evento, contrato).
- [ ] O fuso de negócio dos relatórios diários e das cobranças é dado explícito e versionado quando puder mudar.
- [ ] Há processo para atualizar a base de regras em todos os componentes: aplicação, banco, clientes móveis e web, contêineres, jobs.
- [ ] Há processo de reconciliação de instantes derivados após atualização da base.
- [ ] Entrada de fuso pelo usuário usa região/cidade, não abreviação nem deslocamento.
- [ ] Servidores e processos operam em UTC; nenhuma lógica depende do fuso do ambiente.
- [ ] Testes de calendário cobrem os dois dias de transição, zonas com deslocamento de 30 ou 45 minutos, zonas sem horário de verão e uma zona com mudança recente de regra.

**Ao revisar**

- [ ] Nenhum código soma 24 h ou 86.400 s para obter o próximo dia civil.
- [ ] Nenhuma conversão hora civil → instante usa o comportamento padrão da biblioteca sem decisão registrada.
- [ ] Nenhum campo guarda só deslocamento para evento futuro nem só UTC para agenda local.
- [ ] Nenhum identificador de fuso é abreviação ou deslocamento sintético.
- [ ] Relatórios diários e cortes recebem o fuso por parâmetro e usam intervalo semiaberto.
- [ ] A versão da base de fusos de cada componente é observável (métrica, endpoint ou log).
- [ ] Hora civil e instante de um mesmo evento não são guardados sem indicar qual é a fonte e qual é o derivado.
- [ ] Dados importados de terceiros: o significado do valor sem fuso foi confirmado, não presumido.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Agenda guarda só UTC e o evento "pula uma hora" depois de uma atualização de regra | Guardar hora civil + fuso como fonte; recalcular o instante |
| Coluna de deslocamento fixo (ex.: "-03:00") usada para eventos futuros | Substituir por identificador de região; deslocamento só como valor derivado |
| Abreviação de fuso em campo de configuração ou API | Migrar para identificadores de região, tabela de mapeamento revisada por humano para casos ambíguos |
| Relatório diário usa a data do servidor | Fuso de negócio explícito por tenant, intervalo semiaberto por dia civil |
| Total diário muda se o relatório for gerado em outro ambiente | Eliminar dependência do fuso do ambiente; injetar o fuso |
| "Dia seguinte" calculado como +24 h; agenda diária deriva uma hora após o recuo | Aritmética civil: somar um dia ao calendário e resolver a conversão |
| Biblioteca resolve silenciosamente hora inexistente e ninguém sabe qual política usa | Documentar e testar a política; tornar a escolha explícita no código |
| Mesma hora civil gera instantes diferentes no servidor, no banco e no cliente | Alinhar versão da base ou centralizar a conversão; monitorar a versão |
| Sistema nunca atualiza a base de fusos desde o lançamento | Pipeline de atualização com cadência e alerta de versão defasada |
| Dispositivos móveis mostram horário errado após mudança de regra em um país | Atualização de base independente do ciclo de publicação do aplicativo, ou conversão no servidor |
| Hora de verão faz entrada de cobrança duplicar ou desaparecer na transição | Regra de contrato para hora ambígua e inexistente; medição em instantes |
| Usuário que viaja vê reuniões do local de origem em horário errado | Distinguir fuso do evento e fuso de exibição; mostrar o fuso do evento junto do horário |
| Fuso do usuário detectado por IP e nunca confirmado | Detecção como sugestão; usuário confirma e edita; exibir o fuso aplicado |
| Aniversário ou feriado armazenado como instante UTC e "muda de dia" | Data flutuante sem fuso |
| Valor com deslocamento é copiado para um "fuso" de deslocamento fixo para passar numa validação | Não aceitar: manter a zona real ou declarar dado sem zona |

## Exemplo agnóstico

Esquema e funções neutros. `resolver_local(civil, fuso, politica)` devolve um instante conforme a política.

```text
-- Evento futuro ancorado em hora local
tabela evento:
  id                  identificador
  hora_civil_local    data_hora_sem_fuso      -- fonte da verdade: "2027-07-10 09:00"
  fuso_id             texto                   -- ex.: "Europe/Amsterdam" (identificador da base, nunca traduzido)
  politica_lacuna     enum(AVANCAR, REJEITAR)
  politica_sobrep     enum(PRIMEIRA, SEGUNDA, REJEITAR)
  instante_derivado   instante_utc            -- cache recalculável
  versao_regras       texto                   -- versão da base usada na derivação

-- Resolução hora civil -> instante
funcao resolver_local(civil, fuso, politica_lacuna, politica_sobrep):
  candidatos = fuso.instantes_para(civil)      -- lista de 0, 1 ou 2 instantes
  se candidatos.tamanho == 1: retorne candidatos[0]
  se candidatos.tamanho == 0:                  -- lacuna
     se politica_lacuna == REJEITAR: erro HORA_INEXISTENTE
     retorne fuso.deslocar_pela_duracao_da_lacuna(civil)
  se candidatos.tamanho == 2:                  -- sobreposição
     se politica_sobrep == REJEITAR: erro HORA_AMBIGUA
     retorne politica_sobrep == PRIMEIRA ? min(candidatos) : max(candidatos)

-- Reconciliação após atualizar a base de regras
rotina reconciliar(versao_nova):
  -- MARGEM (ex.: 1 dia) alcança o evento que as regras antigas punham no passado e as novas, no futuro
  para cada evento com versao_regras != versao_nova E instante_derivado >= agora - MARGEM:
     novo = resolver_local(evento.hora_civil_local, evento.fuso_id, ...)
     se novo é erro (a hora deixou de existir): marcar para decisão do usuário; continuar
     em uma transação:
        linhas = UPDATE evento
                    SET instante_derivado = novo, versao_regras = versao_nova
                  WHERE id = evento.id
                    AND hora_civil_local = evento.hora_civil_local AND fuso_id = evento.fuso_id
                    AND versao_regras = evento.versao_regras       -- valores lidos no início
        se linhas == 0: continuar             -- remarcado ou já reconciliado; se preciso, a próxima passada pega
        se novo != evento.instante_derivado:
           inserir na tabela de saída ("instante mudou", evento.id, novo)
  repetir até a seleção não trazer nada além dos marcados

-- Dia civil de negócio como intervalo semiaberto
funcao intervalo_do_dia(data_civil, fuso_negocio):
  inicio = resolver_local(data_civil + 00:00, fuso_negocio, AVANCAR, PRIMEIRA)
  fim    = resolver_local((data_civil + 1 dia) + 00:00, fuso_negocio, AVANCAR, PRIMEIRA)
  retorne [inicio, fim)          -- duração real: 23, 24 ou 25 horas (ou outra)

-- Relatório diário
SELECT SUM(valor) FROM pagamento
 WHERE recebido_em >= :inicio AND recebido_em < :fim   -- recebido_em é instante
```

Observações sobre o exemplo:

- `AVANCAR` na meia-noite lida com zonas em que a transição ocorre à meia-noite (o dia começa às 01:00).
- O dia do evento `2027-07-10 09:00` em `Europe/Amsterdam` permanece 09:00 mesmo que a regra de verão mude; só `instante_derivado` muda.
- Instante, versão e linha de saída são gravados juntos: se o processo cair entre dois eventos, a nova execução retoma os que faltam, e nenhum aviso se perde ([outbox](../sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md)). Lembretes, jobs e convites consomem essa linha de forma idempotente.
- Registros de pagamento guardam instantes e não são tocados pela reconciliação.

## Referências

**Livros**

- Nachum Dershowitz e Edward M. Reingold, *Calendrical Calculations: The Ultimate Edition*, Cambridge University Press, 2018, cap. 14 "Time and Astronomy" (hora universal e hora local/padrão como base do cálculo de calendários) — https://www.cambridge.org/core/books/abs/calendrical-calculations/time-and-astronomy/95615ED27B30317A9342558075292479 — embasa: a distinção entre hora definida astronomicamente por localização e hora civil convencional (só a página de resumo do capítulo foi aberta; o texto não foi lido) (não aberto: citado por conhecimento consolidado). Todas as regras operacionais deste tópico estão confirmadas por fontes abertas abaixo.

**Artigos/papers**

- IANA, "Theory and pragmatics of the tz code and data" — https://data.iana.org/time-zones/theory.html — embasa: definição de zona como região de relógios concordantes desde 1970; nomes Área/Localidade; abreviações ambíguas; natureza política e imprevisível das mudanças; recomendação de guardar identificador de zona para eventos futuros; limitações pré-1970.
- IETF, RFC 6557, "Procedures for Maintaining the Time Zone Database" (BCP 175) — https://www.rfc-editor.org/rfc/rfc6557.html — embasa: a base reflete o consenso local e não define política; distribuição assinada; papel normativo para protocolos.
- IETF, RFC 9557, "Date and Time on the Internet: Timestamps with Additional Information" — https://www.rfc-editor.org/rfc/rfc9557.html — embasa: sufixo de zona entre colchetes após o carimbo; marcador crítico; consistência entre deslocamento e zona; tratamento de inconsistência; limite para horas locais futuras; proibição de copiar deslocamento para zona de deslocamento fixo; `Z` como "deslocamento local desconhecido".

**Blogs**

- Jon Skeet, "Storing UTC is not a silver bullet" — https://codeblog.jonskeet.uk/2019/03/27/storing-utc-is-not-a-silver-bullet/ — embasa: guardar hora local + zona para eventos futuros e derivar UTC; preservar o dado fornecido; recalcular após mudança de regra; ambiguidade que surge após mudança de regra; versão de regras opcional; zona derivada de endereço.
- Zach Holman, "UTC is enough for everyone, right?" — https://zachholman.com/talk/utc-is-enough-for-everyone-right — embasa: irregularidade e mutabilidade dos fusos (deslocamentos de 30 e 45 minutos, dia pulado); guardar nome de zona e não deslocamento; floating dates como data; servidor em UTC. (Posição minoritária registrada: manter o servidor só em UTC e deixar fuso e recorrência para clientes.)

**Sites/guias de referência**

- W3C, "Working with Time and Time Zones" — https://www.w3.org/TR/timezone/ — embasa: usar carimbo por padrão; hora flutuante para datas sem fuso; eventos futuros com hora local + ID de zona; deslocamento vs. zona; seleção de fuso pelo usuário com cidades de exemplo; recorrência por hora civil; "ghost times" em dias de avanço.
- Noda Time, referência da API de resolvedores — https://nodatime.org/3.2.x/api/NodaTime.TimeZones.Resolvers.html — embasa: políticas de resolução de hora ambígua (primeira, segunda, rejeitar) e inexistente (deslocar pela lacuna, fim do intervalo anterior, início do intervalo seguinte, rejeitar); resolvedor estrito vs. leniente.
- Noda Time, guia "Core types" — https://nodatime.org/3.2.x/userguide/core-types — embasa: "um deslocamento não é um fuso"; data-hora com fuso = instante + zona; deslocamento distingue sobreposição.
- Noda Time, guia de atualização da base de fusos — https://nodatime.org/3.2.x/userguide/tzdb — embasa: base de fusos como dependência versionada e atualizável sem trocar a biblioteca; verificação condicional por versão.
- IANA, notas de versão da base de fusos — https://data.iana.org/time-zones/tzdb/NEWS — embasa: exemplos reais de mudanças de regra (fim do horário de verão no México em 2022, reinstituição no Egito em 2023, reversão de decisão na Groenlândia, Paraguai em horário permanente desde outubro de 2024, Colúmbia Britânica, Alberta e Manitoba em deslocamento permanente em 2026, recuo de Cuba de 1º/11/2026 cancelado na versão publicada cinco dias antes) e ritmo de publicação (6 versões em 2020, 5 em 2021, 7 em 2022, 4 em 2023, 2 em 2024, 3 em 2025, 6 em 2026).
- Unicode CLDR, "Time zones and city names" — https://cldr.unicode.org/translation/time-zones-and-city-names — embasa: nomes de exibição (metazonas e cidades de exemplo) separados dos identificadores; cidade de exemplo como rótulo na interface.
