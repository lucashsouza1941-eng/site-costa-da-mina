// Rotas públicas do módulo de cursos (Neon Function "cursos").
//
//   GET  /turmas    turmas com inscrições abertas (sem dados pessoais)
//   GET  /chamada   existe chamada aberta agora? (true/false)
//   POST /inscricao inscrição pública em uma turma
//   POST /presenca  a participante confirma presença na aula com chamada aberta
//
// Este arquivo não conhece o Postgres nem o Node: recebe um `Banco` pronto.
// Em produção ele vem de index.ts (pg + DATABASE_URL); nos testes, de um
// Postgres em memória (tests/apoio/banco.mjs). Assim os testes rodam este
// mesmo código.
//
// Ordem da inscrição: origem → robô (armadilha/tempo) → limite por IP →
// captcha → validação → banco (que valida tudo de novo e decide vaga ou espera).
import {
  VERSAO_POLITICA,
  mensagemDe,
  normalizarCodigo,
  normalizarWhatsapp,
  pareceRobo,
  statusHttp,
  validarInscricao,
} from '../../../src/modulos/cursos/lib/regras.ts';

export type Banco = {
  /** Executa SQL com o papel dono do banco (as funções SQL conferem tudo). */
  consultar<T = Record<string, unknown>>(sql: string, parametros?: unknown[]): Promise<T[]>;
};

export type Ambiente = {
  /** Origens do site autorizadas (CORS e conferência de origem). Vazio = qualquer uma. */
  origens: string[];
  /** Sal do hash do IP usado no limite de tentativas. */
  sal: string;
  /** Segredo do Cloudflare Turnstile. Sem ele, toda inscrição é recusada (CAPTCHA). */
  turnstileSegredo?: string;
  /** Só para desenvolvimento e testes. */
  captchaDesativado?: boolean;
  /** Troca a verificação do Turnstile (testes). */
  verificarCaptcha?: (token: string, ip: string) => Promise<boolean>;
};

export function cabecalhosCors(req: Request, amb: Ambiente): Record<string, string> {
  const origem = req.headers.get('origin') ?? '';
  const permitida = amb.origens.length === 0 ? origem || '*' : amb.origens.includes(origem) ? origem : amb.origens[0];
  return {
    'Access-Control-Allow-Origin': permitida,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(req: Request, amb: Ambiente, status: number, corpo: unknown): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...cabecalhosCors(req, amb), 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

const erro = (req: Request, amb: Ambiente, codigo: string, extra: Record<string, unknown> = {}) =>
  json(req, amb, statusHttp(codigo), { ok: false, codigo, mensagem: mensagemDe(codigo), ...extra });

/** IP de quem chamou, como informado pelo proxy da plataforma. */
export function ipDe(req: Request): string {
  const encaminhado = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim();
  return encaminhado || req.headers.get('x-real-ip')?.trim() || 'desconhecido';
}

/** Hash do IP com sal: permite limitar tentativas sem guardar o IP. */
export async function chaveDoCliente(req: Request, sal: string, extra = ''): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${sal}|${ipDe(req)}|${extra}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Extrai o código de negócio de um erro do Postgres (ex.: 'JA_INSCRITA'). */
export function codigoDoErro(e: unknown, seDuplicado: string): string {
  const { code, message } = (e ?? {}) as { code?: string; message?: string };
  if (message && /^[A-Z_]+$/.test(message)) return message;
  // violação de unicidade em envios simultâneos
  if (code === '23505') return seDuplicado;
  return 'INDISPONIVEL';
}

async function verificarTurnstile(segredo: string, token: string, ip: string): Promise<boolean> {
  const corpo = new FormData();
  corpo.append('secret', segredo);
  corpo.append('response', token);
  if (ip !== 'desconhecido') corpo.append('remoteip', ip);
  const resposta = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: corpo });
  const resultado = (await resposta.json()) as { success?: boolean };
  return resultado.success === true;
}

export function criarApp(db: Banco, amb: Ambiente) {
  async function dentroDoLimite(acao: string, chave: string, limite: number, janelaSegundos: number) {
    const [linha] = await db.consultar<{ ok: boolean }>('select public.registrar_tentativa($1, $2, $3, $4) as ok', [
      acao,
      chave,
      limite,
      janelaSegundos,
    ]);
    return linha?.ok === true;
  }

  async function captchaValido(req: Request, token: unknown) {
    if (amb.captchaDesativado) return true;
    if (typeof token !== 'string' || !token) return false;
    if (amb.verificarCaptcha) return amb.verificarCaptcha(token, ipDe(req));
    if (!amb.turnstileSegredo) return false;
    try {
      return await verificarTurnstile(amb.turnstileSegredo, token, ipDe(req));
    } catch {
      return false;
    }
  }

  async function lerCorpo(req: Request): Promise<Record<string, unknown> | null> {
    try {
      const corpo = await req.json();
      return corpo && typeof corpo === 'object' && !Array.isArray(corpo) ? (corpo as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  }

  async function inscricao(req: Request) {
    const corpo = await lerCorpo(req);
    if (!corpo || pareceRobo(corpo)) return erro(req, amb, 'ROBO');

    try {
      if (!(await dentroDoLimite('inscricao', await chaveDoCliente(req, amb.sal), 8, 600))) {
        return erro(req, amb, 'MUITAS_TENTATIVAS');
      }
    } catch {
      return erro(req, amb, 'INDISPONIVEL');
    }

    if (!(await captchaValido(req, corpo.captcha))) return erro(req, amb, 'CAPTCHA');

    const validacao = validarInscricao(corpo);
    if (!validacao.ok) {
      return json(req, amb, 400, { ok: false, codigo: 'DADOS_INVALIDOS', mensagem: 'Confira os campos indicados.', campos: validacao.erros });
    }
    const d = validacao.dados;
    try {
      const [linha] = await db.consultar<{ r: { status: string; codigo: string; posicao_espera: number | null } }>(
        'select public.inscrever_publico($1, $2, $3, $4, $5, $6, $7, $8, $9) as r',
        [d.turma, d.nome, d.nascimento, d.whatsapp, d.email, d.bairro, d.disponibilidade, d.consentimento, VERSAO_POLITICA],
      );
      // Devolve só o necessário para a tela de confirmação.
      return json(req, amb, 200, { ok: true, status: linha.r.status, codigo: linha.r.codigo, posicao_espera: linha.r.posicao_espera });
    } catch (e) {
      return erro(req, amb, codigoDoErro(e, 'JA_INSCRITA'));
    }
  }

  // A segurança não depende do endereço do QR: só funciona com a chamada
  // aberta pela equipe e com uma inscrição confirmada na turma.
  async function presenca(req: Request) {
    const corpo = await lerCorpo(req);
    if (!corpo) return erro(req, amb, 'ROBO');
    if (typeof corpo.site === 'string' && corpo.site !== '') return erro(req, amb, 'ROBO');

    const bruto = typeof corpo.identificador === 'string' ? corpo.identificador.slice(0, 40) : '';
    const identificador = normalizarCodigo(bruto) ?? normalizarWhatsapp(bruto);
    if (!identificador) return erro(req, amb, 'IDENTIFICADOR_INVALIDO');

    try {
      // A turma inteira pode usar o mesmo Wi-Fi: limite generoso por IP e
      // limite apertado por identificador (dificulta tentativa e erro).
      const porIp = await dentroDoLimite('presenca-ip', await chaveDoCliente(req, amb.sal), 120, 600);
      const porId = await dentroDoLimite('presenca-id', await chaveDoCliente(req, amb.sal, identificador), 6, 600);
      if (!porIp || !porId) return erro(req, amb, 'MUITAS_TENTATIVAS');
    } catch {
      return erro(req, amb, 'INDISPONIVEL');
    }

    try {
      const [linha] = await db.consultar<{ r: { confirmadas: number } }>('select public.confirmar_presenca_publica($1) as r', [identificador]);
      return json(req, amb, 200, { ok: true, confirmadas: linha.r.confirmadas });
    } catch (e) {
      return erro(req, amb, codigoDoErro(e, 'JA_REGISTRADA'));
    }
  }

  return async function atender(req: Request): Promise<Response> {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cabecalhosCors(req, amb) });

    // Envios (POST) só do próprio site; consultas (GET) também sem origem.
    const origem = req.headers.get('origin') ?? '';
    const origemRuim = amb.origens.length > 0 && !amb.origens.includes(origem);
    if (origemRuim && (req.method !== 'GET' || origem !== '')) return erro(req, amb, 'ROBO');

    const rota = new URL(req.url).pathname.replace(/\/+$/, '') || '/';
    try {
      if (req.method === 'GET' && rota === '/turmas') {
        return json(req, amb, 200, await db.consultar('select * from public.turmas_publicas()'));
      }
      if (req.method === 'GET' && rota === '/chamada') {
        const [linha] = await db.consultar<{ d: boolean }>('select public.chamada_disponivel() as d');
        return json(req, amb, 200, linha?.d === true);
      }
      if (req.method === 'POST' && rota === '/inscricao') return await inscricao(req);
      if (req.method === 'POST' && rota === '/presenca') return await presenca(req);
    } catch {
      return erro(req, amb, 'INDISPONIVEL');
    }
    return json(req, amb, 404, { ok: false, codigo: 'ROTA' });
  };
}
