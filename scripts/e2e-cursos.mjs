// Testa o módulo de cursos no navegador, ponta a ponta:
// 1. sobe o Neon falso (a Neon Function real + SQL da migração em PGlite);
// 2. gera o site apontando para ele;
// 3. roda tests/e2e-cursos;
// 4. refaz o build normal (sem configuração do Neon).
// Uso: npm run e2e:cursos
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
// shell só para o npm (no Windows, npm.cmd precisa dele); o Node é chamado
// direto, porque o caminho dele pode ter espaços ("C:\Program Files\…")
const rodar = (cmd, args, env = {}) => {
  const r = spawnSync(cmd, args, { cwd: raiz, stdio: 'inherit', env: { ...process.env, ...env }, shell: cmd === npm && process.platform === 'win32' });
  return r.status ?? 1;
};

const neon = spawn(process.execPath, ['tests/apoio/neon-falso.mjs'], { cwd: raiz, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((resolver, rejeitar) => {
  neon.stdout.on('data', (d) => String(d).includes('Neon falso em') && resolver());
  neon.on('exit', (c) => rejeitar(new Error(`Neon falso saiu (${c})`)));
});

let status = 1;
try {
  status = rodar(npm, ['run', 'build'], {
    NEXT_PUBLIC_CURSOS_API: 'http://localhost:54321',
    // endereço que não existe: o painel só precisa abrir a tela de login
    NEXT_PUBLIC_NEON_URL: 'https://ep-teste.local.invalid/neondb',
  });
  if (status === 0) status = rodar(process.execPath, ['--test', '--test-concurrency=1', 'tests/e2e-cursos/cursos.test.mjs']);
} finally {
  neon.kill();
  console.log('\nRefazendo o build normal (sem Neon)…');
  rodar(npm, ['run', 'build']);
}
process.exit(status);
