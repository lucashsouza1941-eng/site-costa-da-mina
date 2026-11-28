// Painel: login, controle de acesso e navegação entre telas.
import { painelConfigurado } from '../lib/config';
import { el } from '../lib/dom';
import { NOMES_FUNCAO, avisar, definirAlvoAviso, ehAdmin, podeGerir, sb, sessao, textoDoErro, type Membro } from './comum';
import { telaTurmas, telaTurma, telaFormTurma } from './turmas';
import { telaAula } from './chamada';
import { telaCursos } from './cursos';
import { telaEquipe } from './equipe';
import { telaHistorico } from './historico';

/** Liga o painel (chamado a cada montagem da página). */
export function montar() {
  const raiz = document.querySelector<HTMLElement>('[data-painel]');
  if (!raiz || !painelConfigurado || raiz.dataset.montado) return;
  raiz.dataset.montado = 'sim';
  iniciar(raiz);
}

function iniciar(raiz: HTMLElement) {
  const formLogin = raiz.querySelector<HTMLFormElement>('[data-login]')!;
  const formSenha = raiz.querySelector<HTMLFormElement>('[data-nova-senha]')!;
  const app = raiz.querySelector<HTMLElement>('[data-app]')!;
  const tela = raiz.querySelector<HTMLElement>('[data-tela]')!;
  const erroLogin = raiz.querySelector<HTMLElement>('[data-erro-login]')!;
  definirAlvoAviso(raiz.querySelector<HTMLElement>('[data-aviso]')!);

  const mostrar = (qual: 'login' | 'senha' | 'app' | 'nada') => {
    formLogin.hidden = qual !== 'login';
    formSenha.hidden = qual !== 'senha';
    app.hidden = qual !== 'app';
  };

  formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    erroLogin.textContent = '';
    const fd = new FormData(formLogin);
    const { error } = await sb.auth.signInWithPassword({ email: String(fd.get('email')), password: String(fd.get('senha')) });
    if (error) {
      erroLogin.textContent = 'E-mail ou senha incorretos.';
      formLogin.querySelector<HTMLInputElement>('#login-senha')?.focus();
      return;
    }
    await entrar();
  });

  raiz.querySelector('[data-esqueci]')!.addEventListener('click', async () => {
    const email = formLogin.querySelector<HTMLInputElement>('#login-email')!.value.trim();
    if (!email) {
      erroLogin.textContent = 'Digite seu e-mail acima e toque de novo em "Esqueci a senha".';
      return;
    }
    // O link do e-mail volta para esta página com ?token=… (ver tokenDeSenha).
    await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split(/[?#]/)[0] });
    // mesma resposta exista ou não a conta (não revela quem é da equipe)
    avisar('Se o e-mail estiver cadastrado, você vai receber um link para criar uma nova senha.', 'sucesso');
  });

  formSenha.addEventListener('submit', async (e) => {
    e.preventDefault();
    const senha = formSenha.querySelector<HTMLInputElement>('#nova-senha')!.value;
    const erro = formSenha.querySelector<HTMLElement>('[data-erro-senha]')!;
    if (senha.length < 10) {
      erro.textContent = 'A senha precisa ter pelo menos 10 caracteres.';
      return;
    }
    if (!tokenDeSenha) {
      erro.textContent = 'O link para criar a senha expirou. Peça um novo em "Esqueci a senha".';
      return;
    }
    const { error } = await sb.auth.getBetterAuthInstance().resetPassword({ newPassword: senha, token: tokenDeSenha });
    if (error) {
      erro.textContent = 'O link para criar a senha expirou ou já foi usado. Peça um novo em "Esqueci a senha".';
      return;
    }
    tokenDeSenha = null;
    formSenha.reset();
    mostrar('login');
    avisar('Senha criada. Entre com o seu e-mail e a nova senha.', 'sucesso');
  });

  raiz.querySelector('[data-sair]')!.addEventListener('click', async () => {
    await sb.auth.signOut();
    sessao.membro = null;
    tela.replaceChildren();
    mostrar('login');
  });

  // Link de "Esqueci a senha": o login do Neon devolve a pessoa para cá com
  // ?token=…. O token sai do endereço na hora (não fica no histórico).
  const parametros = new URLSearchParams(location.search);
  let tokenDeSenha = parametros.get('token');
  if (tokenDeSenha) {
    parametros.delete('token');
    const resto = parametros.toString();
    history.replaceState(null, '', location.pathname + (resto ? `?${resto}` : '') + location.hash);
  }

  sb.auth.onAuthStateChange((evento) => {
    if (evento === 'SIGNED_OUT') {
      sessao.membro = null;
      tela.replaceChildren();
      mostrar('login');
    }
  });

  let entrando = false;
  async function entrar() {
    if (entrando || sessao.membro) return;
    entrando = true;
    try {
      await carregarMembro();
    } finally {
      entrando = false;
    }
  }

  async function carregarMembro() {
    const { data: usuario } = await sb.auth.getUser();
    if (!usuario.user) return mostrar('login');
    const { data, error } = await sb.from('equipe').select('user_id, nome, funcao, ativo').eq('user_id', usuario.user.id).maybeSingle();
    if (error || !data || !data.ativo) {
      mostrar('nada');
      avisar('Sua conta não tem acesso ao painel. Fale com a administração do Instituto.', 'erro');
      await sb.auth.signOut();
      return;
    }
    sessao.membro = data as Membro;
    raiz!.querySelector('[data-nome]')!.textContent = data.nome;
    raiz!.querySelector('[data-funcao]')!.textContent = NOMES_FUNCAO[data.funcao as Membro['funcao']];
    raiz!.querySelectorAll<HTMLElement>('[data-gerir]').forEach((a) => (a.hidden = !podeGerir()));
    raiz!.querySelectorAll<HTMLElement>('[data-admin]').forEach((a) => (a.hidden = !ehAdmin()));
    mostrar('app');
    rotear();
  }

  async function rotear() {
    if (!sessao.membro) return;
    const [secao, id] = (location.hash.slice(1) || 'turmas').split('/');
    raiz!.querySelectorAll<HTMLAnchorElement>('[data-aba]').forEach((a) => {
      const ativa = a.dataset.aba === secao || (a.dataset.aba === 'turmas' && ['turma', 'aula', 'turma-form'].includes(secao));
      if (ativa) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    tela.replaceChildren(el('p', { class: 'carregando' }, 'Carregando…'));
    try {
      switch (secao) {
        case 'turma':
          await telaTurma(tela, id);
          break;
        case 'turma-form':
          await telaFormTurma(tela, id);
          break;
        case 'aula':
          await telaAula(tela, id);
          break;
        case 'cursos':
          await telaCursos(tela);
          break;
        case 'equipe':
          await telaEquipe(tela);
          break;
        case 'historico':
          await telaHistorico(tela);
          break;
        case 'qr': {
          const modelo = raiz!.querySelector<HTMLElement>('[data-qr]')!;
          const conteudo = modelo instanceof HTMLTemplateElement ? modelo.content.cloneNode(true) : modelo.firstElementChild!.cloneNode(true);
          tela.replaceChildren(conteudo);
          tela.querySelector('[data-imprimir]')?.addEventListener('click', () => print());
          break;
        }
        default:
          await telaTurmas(tela);
      }
    } catch (erro) {
      tela.replaceChildren(el('div', { class: 'aviso aviso--erro', role: 'alert' }, textoDoErro(erro as Error)));
    }
    tela.querySelector<HTMLElement>('h2')?.setAttribute('tabindex', '-1');
    tela.querySelector<HTMLElement>('h2')?.focus();
  }

  window.addEventListener('hashchange', rotear);

  if (tokenDeSenha) {
    mostrar('senha');
    return;
  }
  sb.auth
    .getSession()
    .then(({ data }) => (data.session ? entrar() : mostrar('login')))
    .catch(() => mostrar('login'));
}
