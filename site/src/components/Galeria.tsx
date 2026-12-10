// Galeria de peças do diagrama: cada elemento desenhado pelo próprio Diagram, com a regra de uso.
// Página interna (/galeria/), fora da navegação; serve de referência para escrever os módulos.
import { useEffect, useState } from 'react';
import Diagram, { NodeChips } from './Diagram';
import Block, { IsoDefs } from './IsoArt';
import { reducedMotion } from './motion';
import type { SceneState } from '../cases/scene';
import type { Entity, EntityKind, Hop, Link } from '../cases/types';

interface Demo {
  titulo: string;
  usar: string;
  naoUsar?: string;
  scene: SceneState;
  prev?: SceneState;
  trace?: Hop[];
}

const e = (id: string, kind: EntityKind, label: string, col: number, row: number, extra: Partial<Entity> = {}): Entity => ({
  id,
  kind,
  label,
  col,
  row,
  ...extra,
});
const l = (id: string, from: string, to: string, extra: Partial<Link> = {}): Link => ({ id, from, to, ...extra });
const so = (ent: Entity): SceneState => ({ entities: [ent], links: [] });

export interface Secao {
  id: string;
  titulo: string;
  intro: string;
  demos: Demo[];
}

export const secoes: Secao[] = [
  {
    id: 'pessoas',
    titulo: 'Pessoas',
    intro:
      'Quantas pessoas a peça mostra diz quantas há na história. Uma pessoa é um boneco; duas ou três pessoas com nome são bonecos separados, cada um com sua pílula; a multidão é só para grupo sem nome (clientes, equipe, alunos).',
    demos: [
      {
        titulo: 'Uma pessoa · ator',
        usar: 'Uma pessoa com papel na história: a dona, o atendente, o golpista, a psicóloga.',
        naoUsar: 'Grupo ou equipe (aí é a multidão), nem coisa: lista vazada é arquivo; o celular da pessoa é cliente ao lado dela.',
        scene: so(e('a', 'ator', 'Psicóloga', 0, 0)),
      },
      {
        titulo: 'Duas pessoas com nome · dois atores',
        usar: 'Psicóloga e paciente, Ana e Beto editando o mesmo documento: cada um é uma peça, ligada ao que usa.',
        naoUsar: 'Uma multidão para duas pessoas: lê-se como "muita gente".',
        scene: {
          entities: [e('a', 'ator', 'Psicóloga', 0, 0), e('b', 'ator', 'Paciente', 0, 2), e('s', 'servico', 'Chat', 2, 1)],
          links: [l('as', 'a', 's'), l('bs', 'b', 's')],
        },
      },
      {
        titulo: 'Pessoa e o aparelho dela · ator + cliente',
        usar: 'Quando importa o que acontece no aparelho (fila de envio, chave privada): a pessoa e o celular dela, ligados.',
        scene: {
          entities: [e('a', 'ator', 'Paciente', 0, 1), e('c', 'cliente', 'Celular da paciente', 2, 1)],
          links: [l('ac', 'a', 'c', { dashed: true })],
        },
      },
      {
        titulo: 'Grupo · pessoas',
        usar: 'Muita gente sem nome: 20 mil pacientes, a equipe de 12, os alunos da escola.',
        naoUsar: 'Menos de quatro pessoas, ou pessoas que a história chama pelo nome.',
        scene: so(e('p', 'pessoas', 'Pacientes', 0, 0)),
      },
    ],
  },
  {
    id: 'aparelhos',
    titulo: 'Aparelhos e quem fica fora',
    intro: 'O que roda do lado de quem usa, e os sistemas de terceiros.',
    demos: [
      {
        titulo: 'App ou navegador · cliente',
        usar: 'O app ou o site, visto como programa: "o app pergunta a cada 3 s".',
        naoUsar: 'A pessoa em si; aí é o ator.',
        scene: so(e('c', 'cliente', 'App', 0, 0)),
      },
      {
        titulo: 'Sistema de terceiros · externo',
        usar: 'O que não é nosso: parceiro, serviço de pagamento, DNS, provedor de e-mail. A placa tracejada diz "fora do nosso controle".',
        naoUsar: 'Peça nossa que só fica longe; peças nossas têm forma própria.',
        scene: so(e('x', 'externo', 'Serviço de pagamento', 0, 0)),
      },
    ],
  },
  {
    id: 'servidor',
    titulo: 'Do lado do servidor',
    intro: 'Peças do nosso sistema. A forma diz o tipo; a cor só ajuda a achar.',
    demos: [
      {
        titulo: 'Serviço · servico',
        usar: 'Código nosso que atende pedidos: API, servidor de conexões, serviço de mensagens.',
        scene: so(e('s', 'servico', 'API', 0, 0)),
      },
      {
        titulo: 'Banco · banco',
        usar: 'Onde o dado mora de verdade: banco relacional, não relacional, réplica.',
        scene: so(e('b', 'banco', 'Banco', 0, 0)),
      },
      {
        titulo: 'Cache · cache',
        usar: 'Cópia rápida e descartável: cache, memória com validade (presença com prazo).',
        naoUsar: 'Dado que não pode sumir.',
        scene: so(e('k', 'cache', 'Cache', 0, 0)),
      },
      {
        titulo: 'Fila · fila',
        usar: 'Trabalho que espera a vez: fila de tarefas, tópico, log de eventos.',
        scene: so(e('f', 'fila', 'Fila', 0, 0)),
      },
      {
        titulo: 'Balanceador · balanceador',
        usar: 'Quem reparte pedidos entre instâncias; a porta de entrada.',
        scene: so(e('lb', 'balanceador', 'Balanceador', 0, 0)),
      },
    ],
  },
  {
    id: 'dados',
    titulo: 'Arquivos e dados em volume',
    intro: 'Um arquivo é uma coisa; o armazém é onde mora muita coisa. O banco continua sendo o lugar do dado que o sistema consulta linha a linha.',
    demos: [
      {
        titulo: 'Arquivo · arquivo',
        usar: 'Um documento ou lote: lista vazada, fatura, arquivo do laboratório, log exportado, documentos da central de ajuda.',
        naoUsar: 'Onde os arquivos ficam guardados; aí é o armazém.',
        scene: so(e('a', 'arquivo', 'Fatura de março', 0, 0)),
      },
      {
        titulo: 'Vídeo · video',
        usar: 'Um vídeo ou trecho dele: original enviado, segmento de 4 s, aula gravada.',
        scene: so(e('v', 'video', 'Aula gravada', 0, 0, { meta: '1,2 GB' })),
      },
      {
        titulo: 'Armazém · armazem',
        usar: 'Muito volume guardado barato: armazenamento de objetos (fotos, vídeos), armazém de dados para análise, base de vetores.',
        naoUsar: 'O banco que o app consulta a cada pedido.',
        scene: so(e('w', 'armazem', 'Armazenamento de objetos', 0, 0)),
      },
    ],
  },
  {
    id: 'mundo',
    titulo: 'Mundo físico, empresas e sistemas antigos',
    intro: 'Peças para os módulos de mapas, muitos clientes, IA e arquitetura que evolui.',
    demos: [
      {
        titulo: 'Mapa · mapa',
        usar: 'Uma área, rota ou cerca geográfica: o bairro em células, o raio de 2 km, a rota do entregador.',
        scene: so(e('m', 'mapa', 'Bairro em células', 0, 0)),
      },
      {
        titulo: 'Veículo · veiculo',
        usar: 'O que se move e manda posição: moto do entregador, patinete, bicicleta, caminhão.',
        naoUsar: 'Para a pessoa que dirige; aí é ator.',
        scene: so(e('v', 'veiculo', 'Moto do entregador', 0, 0, { meta: 'posição a cada 4 s' })),
      },
      {
        titulo: 'Empresa cliente · empresa',
        usar: 'Um cliente que é empresa (inquilino): clínica, academia, loja que assina o serviço.',
        naoUsar: 'Para as pessoas da empresa; aí é pessoas ou ator.',
        scene: so(e('c', 'empresa', 'Clínica Sorriso', 0, 0)),
      },
      {
        titulo: 'Sistema antigo · legado',
        usar: 'O sistema de 20 anos que ainda roda e que se troca aos poucos.',
        naoUsar: 'Sistema de terceiros; aí é externo.',
        scene: so(e('l', 'legado', 'Sistema da sede', 0, 0, { meta: '20 anos' })),
      },
      {
        titulo: 'Modelo de linguagem · modelo',
        usar: 'O modelo de IA que o sistema chama, nosso ou de um provedor. O agente é um serviço que chama o modelo e as ferramentas.',
        scene: so(e('ia', 'modelo', 'Modelo de linguagem', 0, 0)),
      },
    ],
  },
  {
    id: 'zonas',
    titulo: 'Zonas',
    intro:
      'Contorno tracejado em volta das peças que estão no mesmo lugar: região, data center, célula, a cozinha com seus tablets, a faixa dedicada de um cliente. Cada peça diz em que zona está; o contorno sai sozinho.',
    demos: [
      {
        titulo: 'Duas regiões',
        usar: 'Mostrar o que fica em cada lugar e o que cruza a fronteira (a cópia entre regiões é tracejada).',
        naoUsar: 'Para agrupar peças só por assunto; zona é lugar ou isolamento de verdade.',
        scene: {
          entities: [
            e('lb', 'balanceador', 'Roteador', 0, 1),
            e('a1', 'servico', 'API', 1, 0, { zona: 'São Paulo' }),
            e('b1', 'banco', 'Primário', 2, 0, { zona: 'São Paulo' }),
            e('a2', 'servico', 'API', 3, 2, { zona: 'Virgínia' }),
            e('b2', 'banco', 'Réplica', 4, 2, { zona: 'Virgínia' }),
          ],
          links: [l('la1', 'lb', 'a1'), l('la2', 'lb', 'a2'), l('ab1', 'a1', 'b1'), l('ab2', 'a2', 'b2'), l('rep', 'b1', 'b2', { dashed: true, label: 'cópia' })],
        },
      },
    ],
  },
  {
    id: 'detalhes',
    titulo: 'Detalhes na peça',
    intro: 'O que uma peça pode carregar além do nome. Tudo vira texto; nada é só cor.',
    demos: [
      {
        titulo: 'Número curto · meta',
        usar: 'Um número que muda no passo: "28 servidores", "51/70%".',
        scene: so(e('s', 'servico', 'Servidor de conexões', 0, 0, { meta: '700 mil conexões' })),
      },
      {
        titulo: 'Partes de dentro · parts',
        usar: 'Módulos de um monolito, tabelas de um banco.',
        scene: so(e('s', 'servico', 'Monolito', 0, 0, { parts: ['pedidos', 'estoque', 'pagamento'] })),
      },
      {
        titulo: 'Nota',
        usar: 'Um fato que não é peça: "relógio do celular 3 min adiantado". Sem desenho, pílula tracejada.',
        naoUsar: 'Para algo que recebe ou manda pedido; aí é peça.',
        scene: so(e('n', 'nota', 'Hora do celular: 3 min adiantada', 0, 0)),
      },
    ],
  },
  {
    id: 'estados',
    titulo: 'Estados',
    intro: 'Estado é marca (glifo colorido + palavra) num chip acima da peça, no mesmo texto das outras linhas secundárias. Usar só quando o passo fala dele.',
    demos: [
      {
        titulo: 'Sobrecarga',
        usar: 'Peça no limite: CPU alta, fila crescendo. Marca ▲ com a palavra e brilho vermelho atrás do sólido (pulsa enquanto o traço toca).',
        scene: so(e('b', 'banco', 'Banco', 0, 0, { state: 'sobrecarga', meta: 'CPU 70%' })),
      },
      {
        titulo: 'Sobrecarga com medidor',
        usar: 'Quando o passo dá o uso, o campo carga (em %) mostra o medidor acima da peça. Falha que chega nela é recusada na borda (anel, estouro e ×).',
        naoUsar: 'Para chutar um número: se o passo não dá o uso, fica só a marca.',
        scene: {
          entities: [e('c', 'pessoas', 'Clientes', 0, 1), e('s', 'servico', 'Site', 2, 1, { state: 'sobrecarga', carga: 100, meta: 'aguenta 50 req/s' })],
          links: [l('cs', 'c', 's')],
        },
        trace: [
          { link: 'cs', kind: 'falha' },
          { link: 'cs', kind: 'falha' },
        ],
      },
      {
        titulo: 'Ameaça · falha',
        usar: 'Peça caída ou atacante: servidor fora, golpista.',
        scene: so(e('s', 'servico', 'Servidor 3', 0, 0, { state: 'falha' })),
      },
      {
        titulo: 'Decisões adiadas',
        usar: 'Peça que ainda não foi decidida (esqueleto ambulante).',
        scene: so(e('s', 'servico', 'Busca', 0, 0, { state: 'adiado' })),
      },
      {
        titulo: 'Novo, alterado e removido',
        usar: 'Marcas automáticas ao comparar com o passo anterior: + nova, ~ mudou, − saiu (fantasma tracejado).',
        prev: {
          entities: [e('c', 'cliente', 'App', 0, 1), e('s', 'servico', 'API', 2, 1), e('x', 'cache', 'Cache antigo', 4, 1)],
          links: [l('cs', 'c', 's'), l('sx', 's', 'x')],
        },
        scene: {
          entities: [e('c', 'cliente', 'App', 0, 1), e('s', 'servico', 'API', 2, 1, { meta: '2 instâncias' }), e('b', 'banco', 'Banco', 4, 1)],
          links: [l('cs', 'c', 's'), l('sb', 's', 'b')],
        },
      },
    ],
  },
  {
    id: 'ligacoes',
    titulo: 'Ligações e pacotes',
    intro:
      'Sólida com seta: pedido que acontece. Tracejada: relação sem pedido (cópia, assinatura, "depende de"). O pacote anda no traço do passo, um por vez.',
    demos: [
      {
        titulo: 'Requisição e resposta',
        usar: 'O caminho principal do passo. Lilás cheio vai, anel verde volta.',
        scene: {
          entities: [e('c', 'cliente', 'App', 0, 1), e('s', 'servico', 'API', 2, 1), e('b', 'banco', 'Banco', 4, 1)],
          links: [l('cs', 'c', 's', { label: 'pedido' }), l('sb', 's', 'b')],
        },
        trace: [
          { link: 'cs', kind: 'req' },
          { link: 'sb', kind: 'req' },
          { link: 'sb', kind: 'res', reverse: true },
          { link: 'cs', kind: 'res', reverse: true },
        ],
      },
      {
        titulo: 'Acerto de cache e mensagem na fila',
        usar: 'Verde com ✓ quando o cache responde; quadrado âmbar quando entra na fila.',
        scene: {
          entities: [e('s', 'servico', 'API', 0, 1), e('k', 'cache', 'Cache', 2, 0), e('f', 'fila', 'Fila', 2, 2), e('w', 'servico', 'Worker', 4, 2)],
          links: [l('sk', 's', 'k'), l('sf', 's', 'f'), l('fw', 'f', 'w', { dashed: true, label: 'consome' })],
        },
        trace: [
          { link: 'sk', kind: 'req' },
          { link: 'sk', kind: 'hit', reverse: true, note: 'hit' },
          { link: 'sf', kind: 'fila', note: '3 na fila' },
        ],
      },
      {
        titulo: 'Falha',
        usar: 'Quadrado vermelho com × que para na peça: timeout, recusa, perda.',
        scene: {
          entities: [e('c', 'cliente', 'App', 0, 1), e('s', 'servico', 'API', 2, 1, { state: 'falha' })],
          links: [l('cs', 'c', 's')],
        },
        trace: [{ link: 'cs', kind: 'falha', note: 'timeout' }],
      },
    ],
  },
];

/** Uma peça sozinha, grande e parada, com a mesma marcação do nó do diagrama (sem câmera nem grade estreita). */
function Peca({ e }: { e: Entity }) {
  return (
    <div className="galeria-peca">
      <div className={`node kind-${e.kind} state-${e.state ?? 'ok'}`}>
        {e.state === 'sobrecarga' && <span className="node-glow" aria-hidden="true" />}
        {e.kind !== 'nota' && <Block kind={e.kind} />}
        <span className="node-pill">
          <span className="node-label">{e.label}</span>
          {e.parts && (
            <ul className="node-parts">
              {e.parts.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
        </span>
        <span className="node-chips">
          <NodeChips e={e} />
        </span>
      </div>
    </div>
  );
}

export default function Galeria() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => setReduce(reducedMotion()), []);
  return (
    <>
      <IsoDefs />
      {secoes.map((s) => (
        <section key={s.id} className="galeria-secao" aria-labelledby={`g-${s.id}`}>
          <h2 id={`g-${s.id}`}>{s.titulo}</h2>
          <p className="galeria-intro">{s.intro}</p>
          <div className="galeria-grade">
            {s.demos.map((d) => (
              <figure key={d.titulo} className={`galeria-demo${d.scene.entities.length > 1 ? ' is-larga' : ''}`}>
                {d.scene.entities.length > 1 ? (
                  <div className="stage-col galeria-palco">
                    <Diagram scene={d.scene} prev={d.prev ?? null} trace={d.trace ?? []} playKey={d.titulo} reduce={reduce} />
                  </div>
                ) : (
                  <Peca e={d.scene.entities[0]} />
                )}
                <figcaption>
                  <strong>{d.titulo}</strong>
                  <span>
                    <b>Use:</b> {d.usar}
                  </span>
                  {d.naoUsar && (
                    <span>
                      <b>Não use:</b> {d.naoUsar}
                    </span>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
