// Empacota a Neon Function "cursos" num único arquivo JS (Node 24, ESM),
// com todas as dependências, em .cache/funcao-cursos/index.js. É o mesmo
// formato que o `neon functions deploy` gera. Uso: npm run funcao:empacotar
import { build } from 'esbuild';
import { mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const saida = `${raiz}.cache/funcao-cursos`;
rmSync(saida, { recursive: true, force: true });
mkdirSync(saida, { recursive: true });

await build({
  entryPoints: [`${raiz}neon/funcoes/cursos/index.ts`],
  outfile: `${saida}/index.js`,
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  // o pg usa require() de módulos do Node; isto o deixa funcionar em ESM
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  legalComments: 'none',
  logLevel: 'info',
});

console.log(`Função empacotada em ${saida}/index.js`);
