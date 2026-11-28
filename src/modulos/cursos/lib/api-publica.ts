// Chamadas públicas à Neon Function "cursos", sem biblioteca (página leve).
// O público nunca fala com o banco diretamente.
import { cursosApi } from './config';

export type TurmaPublica = {
  id: string;
  curso: string;
  curso_descricao: string | null;
  publico_alvo: string | null;
  carga_horaria: string | null;
  turma: string;
  local: string | null;
  endereco: string | null;
  dias_horarios: string | null;
  data_inicio: string | null;
  data_fim: string | null;
  inscricoes_fim: string | null;
  idade_minima: number | null;
  observacoes: string | null;
  vagas_restantes: number;
};

async function consultar<T>(rota: string): Promise<T> {
  const r = await fetch(`${cursosApi}/${rota}`, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`${rota}: ${r.status}`);
  return r.json();
}

export const turmasAbertas = () => consultar<TurmaPublica[]>('turmas');
export const chamadaDisponivel = () => consultar<boolean>('chamada');

export type RespostaFuncao = { ok: boolean; codigo?: string; mensagem?: string; campos?: Record<string, string> } & Record<
  string,
  unknown
>;

export async function chamarFuncao(nome: 'inscricao' | 'presenca', corpo: unknown): Promise<RespostaFuncao> {
  try {
    const r = await fetch(`${cursosApi}/${nome}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    });
    return await r.json();
  } catch {
    return { ok: false, codigo: 'INDISPONIVEL' };
  }
}
