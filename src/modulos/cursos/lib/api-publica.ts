// Pergunta à Neon Function "cursos" quais turmas têm inscrições abertas
// (sem dados pessoais). O público nunca fala com o banco diretamente.
import { cursosApi } from './config';

export async function turmasAbertas(): Promise<unknown[]> {
  const r = await fetch(`${cursosApi}/turmas`, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`turmas: ${r.status}`);
  return r.json();
}
