// Neon falso para desenvolvimento e testes das páginas públicas (/cursos/ e
// /presenca/) sem conta no Neon. Roda o MESMO código da Neon Function
// (neon/funcoes/cursos/app.ts) contra o SQL real da migração em PGlite.
// Não cobre o painel (login). Uso:
//   node tests/apoio/neon-falso.mjs
//   NEXT_PUBLIC_CURSOS_API=http://localhost:54321 npm run dev
// Atalhos: GET /dev/abrir-chamada · GET /dev/fechar-chamada · GET /dev/lotar
import { createServer } from 'node:http';
import { criarBanco, criarMembro, como, comoDono } from './banco.mjs';
import { criarApp } from '../../neon/funcoes/cursos/app.ts';

const PORTA = Number(process.env.PORTA ?? 54321);
const db = await criarBanco();
const professora = await criarMembro(db, 'professora');

const curso = (
  await db.query(
    "insert into public.cursos (nome, descricao) values ('Curso de tranças (exemplo)', 'Turma fictícia, só para desenvolvimento.') returning id",
  )
).rows[0].id;
const turma = (
  await db.query(
    `insert into public.turmas (curso_id, nome, vagas, status, dias_horarios, local, inscricoes_fim)
     values ($1, 'Turma de exemplo', 3, 'inscricoes_abertas', 'Terças, 9h às 13h', 'Local de exemplo', now() + interval '7 days') returning id`,
    [curso],
  )
).rows[0].id;
const aula = (await db.query("insert into public.aulas (turma_id, numero, data) values ($1, 1, current_date) returning id", [turma])).rows[0].id;

// Sem captcha e sem limite de origem: só existe na máquina de quem testa.
const atender = criarApp({ consultar: (sql, parametros) => comoDono(db, sql, parametros) }, { origens: [], sal: 'teste', captchaDesativado: true });

const atalhos = {
  '/dev/abrir-chamada': async () => {
    await como(db, 'authenticated', professora, 'select public.abrir_chamada($1, 15)', [aula]);
    return { ok: true, aberta: true };
  },
  '/dev/fechar-chamada': async () => {
    await como(db, 'authenticated', professora, 'select public.encerrar_chamada($1)', [aula]);
    return { ok: true, aberta: false };
  },
  '/dev/lotar': async () => {
    await db.query('update public.turmas set vagas = 1 where id = $1', [turma]);
    return { ok: true };
  },
};

createServer(async (req, res) => {
  const rota = req.url.split('?')[0];
  if (atalhos[rota]) {
    const corpo = await atalhos[rota]();
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    return res.end(JSON.stringify(corpo));
  }

  // Converte a requisição do Node em Request (Fetch API), como no Neon.
  const partes = [];
  for await (const parte of req) partes.push(parte);
  const pedido = new Request(`http://localhost:${PORTA}${req.url}`, {
    method: req.method,
    headers: Object.entries(req.headers).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, x]) : v ? [[k, v]] : [])),
    body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(partes),
  });
  const resposta = await atender(pedido);
  res.writeHead(resposta.status, Object.fromEntries(resposta.headers));
  res.end(Buffer.from(await resposta.arrayBuffer()));
}).listen(PORTA, () => console.log(`Neon falso em http://localhost:${PORTA}`));
