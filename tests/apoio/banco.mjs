// Banco de testes: Postgres real (PGlite) com o mínimo do Neon simulado
// (papéis anonymous/authenticated da Data API, neon_auth."user" do Managed
// Better Auth e auth.uid() lendo o usuário do JWT).
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';

const pastaMigracoes = new URL('../../neon/migracoes/', import.meta.url);

const NEON_SIMULADO = `
  create role anonymous nologin;
  create role authenticated nologin;
  create schema neon_auth;
  create table neon_auth."user" (id uuid primary key default gen_random_uuid(), email text);
  create schema auth;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema auth to anonymous, authenticated;
  grant usage on schema public to anonymous, authenticated;
`;

export async function criarBanco() {
  const db = new PGlite();
  await db.exec(NEON_SIMULADO);
  for (const arquivo of readdirSync(pastaMigracoes).filter((n) => n.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(new URL(arquivo, pastaMigracoes), 'utf8'));
  }
  return db;
}

/** Executa SQL como um papel da Data API (e, opcionalmente, um usuário logado). Papel null = dono do banco. */
export async function como(db, papel, usuario, sql, parametros = []) {
  return db.transaction(async (tx) => {
    if (papel) await tx.exec(`set local role ${papel}`);
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [usuario ?? '']);
    const resultado = await tx.query(sql, parametros);
    return resultado.rows;
  });
}

/** Papel `anonymous` da Data API: não deve conseguir nada. */
export const comoPublico = (db, sql, p) => como(db, 'anonymous', null, sql, p);
/** Dono do banco, como a Neon Function conecta (DATABASE_URL). */
export const comoDono = (db, sql, p) => como(db, null, null, sql, p);
export const comoEquipe = (db, usuario, sql, p) => como(db, 'authenticated', usuario, sql, p);

export async function criarMembro(db, funcao, nome = `Pessoa ${funcao}`) {
  const { rows } = await db.query('insert into neon_auth."user" (email) values ($1) returning id', [`${funcao}-${Math.random()}@teste`]);
  const id = rows[0].id;
  if (funcao) await db.query('insert into public.equipe (user_id, nome, funcao) values ($1, $2, $3)', [id, nome, funcao]);
  return id;
}

export async function criarTurma(db, campos = {}) {
  const curso = (
    await db.query("insert into public.cursos (nome) values ('Trançando o Futuro') returning id")
  ).rows[0].id;
  const t = {
    nome: 'Turma de teste',
    vagas: 2,
    status: 'inscricoes_abertas',
    inscricoes_inicio: null,
    inscricoes_fim: null,
    idade_minima: null,
    ...campos,
  };
  const { rows } = await db.query(
    `insert into public.turmas (curso_id, nome, vagas, status, inscricoes_inicio, inscricoes_fim, idade_minima)
     values ($1, $2, $3, $4, $5, $6, $7) returning id`,
    [curso, t.nome, t.vagas, t.status, t.inscricoes_inicio, t.inscricoes_fim, t.idade_minima],
  );
  return rows[0].id;
}

export async function criarAula(db, turma, numero = 1) {
  const { rows } = await db.query(
    'insert into public.aulas (turma_id, numero, data) values ($1, $2, current_date) returning id',
    [turma, numero],
  );
  return rows[0].id;
}

let sequencia = 0;
/** Inscreve pelo caminho público (como a Neon Function faz). */
export async function inscrever(db, turma, dados = {}) {
  sequencia += 1;
  const d = {
    nome: 'Maria da Silva',
    nascimento: '1995-05-10',
    whatsapp: `(11) 9${String(10000000 + sequencia).slice(-8)}`,
    email: null,
    bairro: 'Vila Inglesa',
    disponibilidade: 'Domingos de manhã',
    consentimento: true,
    versao: '2026-11-28',
    ...dados,
  };
  const rows = await comoDono(
    db,
    'select public.inscrever_publico($1, $2, $3, $4, $5, $6, $7, $8, $9) as r',
    [turma, d.nome, d.nascimento, d.whatsapp, d.email, d.bairro, d.disponibilidade, d.consentimento, d.versao],
  );
  return { ...rows[0].r, whatsapp: d.whatsapp };
}

/** Espera que a promessa falhe com o código de negócio informado. */
export async function falhaCom(promessa, codigo) {
  try {
    await promessa;
  } catch (erro) {
    if (erro.message === codigo) return erro;
    throw new Error(`esperava ${codigo}, veio: ${erro.message}`);
  }
  throw new Error(`esperava falha ${codigo}, mas deu certo`);
}
