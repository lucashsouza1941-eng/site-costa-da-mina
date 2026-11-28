// Ponto de entrada da Neon Function "cursos" (Node 24).
// O Neon injeta DATABASE_URL (conexão com o banco do próprio branch).
// Segredos definidos no deploy: ORIGENS_PERMITIDAS, SAL_TENTATIVAS,
// TURNSTILE_SECRET_KEY. Nunca ficam no repositório nem no site.
import { attachDatabasePool } from '@neon/functions';
import { Pool } from 'pg';
import { criarApp, type Banco } from './app.ts';

// Pool criado uma vez e reaproveitado entre as requisições.
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
attachDatabasePool(pool);

const banco: Banco = {
  async consultar(sql, parametros = []) {
    const { rows } = await pool.query(sql, parametros);
    return rows;
  },
};

const atender = criarApp(banco, {
  origens: (process.env.ORIGENS_PERMITIDAS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  sal: process.env.SAL_TENTATIVAS ?? '',
  turnstileSegredo: process.env.TURNSTILE_SECRET_KEY,
});

const handler = { fetch: atender };

export default handler;
