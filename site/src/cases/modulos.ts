// Módulos da trilha e itens ainda não escritos. Roteiro em docs/planejamento/trilha.md.

import type { Formato, Modulo, Nivel, Planejado } from './types';

/** Tinta de cada nível (tokens --tint-*). */
export const tintaNivel: Record<Nivel, string> = { iniciante: 'verde', intermediario: 'amarelo', avancado: 'rosa' };
/** Ordem das tintas para listas (métricas do HUD). */
export const tintas = ['amarelo', 'verde', 'lilas', 'pessego', 'rosa']; // sem azul: azul é só do clicável

export const modulos: Modulo[] = [
  { id: '01-fundamentos', numero: 1, nivel: 'iniciante', titulo: 'Fundamentos', resumo: 'O caminho de um pedido, o que medir e onde guardar.' },
  { id: '02-usuarios-e-dados', numero: 2, nivel: 'iniciante', titulo: 'Usuários e dados', resumo: 'Quem pode fazer o quê, e dados que não se corrompem.' },
  { id: '03-arquivos-e-segundo-plano', numero: 3, nivel: 'iniciante', titulo: 'Arquivos e segundo plano', resumo: 'Arquivos grandes, trabalho fora do pedido e cópias de segurança.' },
  { id: '04-dinheiro-e-parceiros', numero: 4, nivel: 'intermediario', titulo: 'Dinheiro e parceiros', resumo: 'Cobrar certo uma vez, mesmo quando o parceiro falha.' },
  { id: '05-eventos-e-mensagens', numero: 5, nivel: 'intermediario', titulo: 'Eventos e mensagens', resumo: 'Avisar muitos sistemas sem amarrar um ao outro.' },
  { id: '06-ler-muito-escrever-muito', numero: 6, nivel: 'intermediario', titulo: 'Ler muito, escrever muito', resumo: 'Copiar dados para aguentar volume, e o preço disso.' },
  { id: '07-tempo-real', numero: 7, nivel: 'avancado', titulo: 'Tempo real', resumo: 'Conexões abertas, ordem das mensagens e uso sem rede.' },
  { id: '08-muitos-clientes', numero: 8, nivel: 'avancado', titulo: 'Muitos clientes', resumo: 'Vários clientes no mesmo sistema, cada um isolado.' },
  { id: '09-dados-e-ia', numero: 9, nivel: 'avancado', titulo: 'Dados e IA', resumo: 'Analisar sem atrapalhar a operação, e IA como peça.' },
];

const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const item = (modulo: string, formato: Formato, title: string, summary: string, ensina?: string[]): Planejado => ({
  id: slug(title),
  title,
  summary,
  minutes: formato === 'caso' ? 30 : 10,
  formato,
  modulo,
  planejado: true,
  ...(ensina && { ensina }),
});

/** [título, resumo, conceitos que a lição vai ensinar a fundo e algum item escrito já ensina de passagem]. */
const licoes = (modulo: string, ls: [string, string, string[]?][]) => ls.map(([t, s, e]) => item(modulo, 'licao', t, s, e));

/**
 * Ordem da trilha dentro de cada módulo: lições, depois o caso. Itens escritos entram em index.ts.
 * Pré-requisitos vêm antes de quem os usa: transação antes de edição concorrente, retentativa junto
 * de idempotência, logs e métricas antes de rastreamento.
 */
export const planejados: Planejado[] = [
  ...licoes('01-fundamentos', [
    ['O que acontece ao abrir um link', 'Requisição, resposta e por que medir a latência p99.'],
    ['O que precisa ser bom', 'Atributos de qualidade e o que é disponibilidade.'],
    ['Conta de guardanapo', 'Estimar pico e volume antes de escolher peças.'],
    ['Onde guardar', 'Banco relacional e índice.'],
    ['Guardar a resposta', 'Cache: ler rápido o que não muda.'],
  ]),
  ...licoes('02-usuarios-e-dados', [
    ['Autenticação', 'Saber quem está pedindo.'],
    ['Autorização', 'Saber o que essa pessoa pode fazer.'],
    ['Segurança do básico', 'HTTPS, senha guardada como hash e consulta que não aceita injeção.'],
    ['Validação de entrada', 'Recusar dado ruim na porta.'],
    ['Transação', 'Tudo ou nada no banco.'],
    ['Edição concorrente', 'Duas pessoas editando a mesma coisa.', ['bloqueio-de-linha']],
    ['Datas e horas', 'Guardar o instante certo e mostrar a hora certa.'],
    ['Testes automatizados', 'Mudar sem medo de quebrar.'],
  ]),
  item('02-usuarios-e-dados', 'caso', 'Lista de tarefas da equipe', 'Contas, permissões e edição ao mesmo tempo.'),
  ...licoes('03-arquivos-e-segundo-plano', [
    ['Configuração e segredos', 'Senhas fora do código, desde o primeiro deploy.'],
    ['Armazenamento de objetos', 'Onde guardar arquivos grandes.'],
    ['CDN', 'Entregar arquivos perto de quem pede.'],
    ['Trabalho em segundo plano', 'Fazer depois o que não precisa ser agora.'],
    ['Timeout e retentativa', 'Quanto esperar e quando tentar de novo.'],
    ['Idempotência', 'Repetir sem duplicar.'],
    ['Dados pessoais', 'Guardar só o necessário e saber apagar.'],
    ['Backup e restauração', 'Cópia que de fato volta.'],
  ]),
  item('03-arquivos-e-segundo-plano', 'caso', 'Álbum de fotos da família', 'Envio, miniaturas e cópias de segurança.'),
  ...licoes('04-dinheiro-e-parceiros', [
    ['Dinheiro sem arredondar errado', 'Centavos inteiros e moeda.'],
    ['Máquina de estados', 'Um pedido só anda por caminhos válidos.'],
    ['Desenho de API', 'O contrato que outro sistema vai usar.'],
    ['Webhook', 'O parceiro avisa quando terminar.'],
    ['Gravar e avisar sem perder', 'Salvar no banco e avisar o parceiro, sem um sem o outro.'],
    ['Conciliação', 'Conferir com o parceiro o que de fato aconteceu.'],
  ]),
  item('04-dinheiro-e-parceiros', 'caso', 'Checkout de loja pequena', 'Cobrar uma vez, mesmo com o parceiro instável.'),
  ...licoes('05-eventos-e-mensagens', [
    ['Logs, métricas e alertas', 'Saber que algo quebrou antes do cliente.'],
    ['Publicar e assinar', 'Um evento, vários interessados.'],
    ['Entrega repetida e deduplicação', 'A mesma mensagem chega duas vezes.'],
    ['Fila de mensagens mortas', 'Onde vai o que não deu para processar.'],
    ['Disjuntor', 'Parar de chamar quem está caído.'],
    ['Rastreamento', 'Seguir um pedido por vários serviços.'],
  ]),
  item('05-eventos-e-mensagens', 'caso', 'Central de notificações', 'E-mail, push e SMS a partir de um evento.'),
  ...licoes('06-ler-muito-escrever-muito', [
    ['Réplica de leitura', 'Cópias do banco só para ler.'],
    ['Consistência eventual', 'A cópia chega atrasada.'],
    ['Paginação por cursor', 'Listas longas sem pular itens.'],
    ['Montar o feed na escrita', 'Pagar o custo ao publicar, não ao ler.'],
    ['Chave quente', 'Um item que todo mundo quer.'],
    ['Dividir os dados', 'Quando um banco não cabe numa máquina.', ['shard']],
    ['Réplica para não cair', 'Outro banco pronto para assumir.'],
  ]),
  item('06-ler-muito-escrever-muito', 'caso', 'Feed de notícias', 'Muita leitura, publicações de quem você segue.'),
  ...licoes('07-tempo-real', [
    ['Conexão persistente', 'O servidor fala primeiro.'],
    ['Presença', 'Quem está on-line agora.'],
    ['Ordem das mensagens', 'Chegar na ordem em que foi enviado.'],
    ['Funcionar sem rede', 'Guardar no aparelho e sincronizar depois.'],
    ['Criptografia ponta a ponta', 'Nem o servidor lê.'],
  ]),
  item('07-tempo-real', 'caso', 'Chat em grupo', 'Mensagens em ordem, presença e uso sem rede.'),
  ...licoes('08-muitos-clientes', [
    ['Inquilino e isolamento', 'Dados de um cliente nunca vazam para outro.'],
    ['Vizinho barulhento', 'Um cliente não derruba os outros.'],
    ['Reserva sem conflito', 'Dois pacientes não ficam com o mesmo horário.'],
    ['Fuso horário', 'Horas certas em qualquer lugar.'],
    ['Log de auditoria', 'Quem mudou o quê, e quando.'],
    ['Migração de esquema', 'Mudar a tabela com o sistema no ar.'],
    ['Liberação gradual', 'Ligar uma mudança aos poucos.'],
  ]),
  item('08-muitos-clientes', 'caso', 'Agenda online para clínicas', 'Várias clínicas, fusos, reservas e auditoria.'),
  ...licoes('09-dados-e-ia', [
    ['Operar × analisar', 'Relatório pesado fora do banco de operação.'],
    ['Pipeline de dados', 'Levar dados de um lugar a outro com confiança.'],
    ['Busca por palavra', 'Achar o texto que contém o que se digitou.'],
    ['Busca por significado', 'Achar pelo sentido, não pela palavra.'],
    ['Modelo de linguagem como peça', 'Usar um modelo de IA dentro do sistema.'],
    ['Injeção de instrução', 'Texto do usuário que tenta mandar no modelo.'],
    ['Avaliar respostas da IA', 'Medir se a resposta está boa.'],
  ]),
  item('09-dados-e-ia', 'caso', 'Assistente de atendimento', 'IA que responde com base nos documentos da empresa.'),
];
