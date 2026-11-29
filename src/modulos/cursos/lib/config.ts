// Link "Cursos" do cabeçalho. As inscrições, a presença e o painel ficam
// num app separado (repositório cursos-costa-da-mina); o site só pergunta à
// Neon Function "cursos" se há turma aberta e, se houver, mostra o link.
// - NEXT_PUBLIC_CURSOS_API: endereço da Neon Function "cursos" (público).
// - NEXT_PUBLIC_CURSOS_APP_URL: endereço do app de cursos.
export const cursosApi = (process.env.NEXT_PUBLIC_CURSOS_API ?? '').replace(/\/$/, '');
export const appCursosUrl = (process.env.NEXT_PUBLIC_CURSOS_APP_URL || 'https://lucashsouza1941-eng.github.io/cursos-costa-da-mina').replace(/\/$/, '') + '/';

/** O link "Cursos" pode aparecer (há onde perguntar se existe turma aberta). */
export const cursosConfigurado = Boolean(cursosApi);
