// Configuração pública do módulo de cursos. Só valores feitos para o
// navegador; nenhum segredo entra no build (há teste que verifica).
// - NEXT_PUBLIC_NEON_URL: endereço do banco no Neon (https://ep-….neon.tech/neondb),
//   usado pelo painel para o login (Managed Better Auth) e a Data API.
// - NEXT_PUBLIC_CURSOS_API: endereço da Neon Function "cursos", usada pelas
//   páginas públicas (turmas abertas, inscrição e presença).
export const neonUrl = (process.env.NEXT_PUBLIC_NEON_URL ?? '').replace(/\/$/, '');
export const cursosApi = (process.env.NEXT_PUBLIC_CURSOS_API ?? '').replace(/\/$/, '');
export const turnstileChave = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

/** Páginas públicas (inscrição e presença) funcionam. */
export const cursosConfigurado = Boolean(cursosApi);
/** O painel da equipe funciona. */
export const painelConfigurado = Boolean(neonUrl);
