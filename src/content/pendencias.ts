/**
 * Informações ainda NÃO confirmadas pelo Instituto.
 *
 * Regras:
 * - Nada daqui é exibido ao público. O componente <Pendente> só aparece em
 *   `npm run dev`; no build de produção ele não gera nenhum HTML.
 * - Quando uma pendência for resolvida, mova a informação para
 *   src/data/instituto.ts (ou para o projeto) e apague o item daqui.
 * - `npm run pendencias` lista tudo e atualiza docs/PENDENCIAS.md.
 */

export type Pendencia = {
  id: string;
  assunto: string;
  /** O que se sabe hoje e o que falta confirmar. */
  situacao: string;
  /** Onde a informação entraria no site. */
  onde: string;
};

export const pendencias = [
  {
    id: 'fotos-alta-resolucao',
    assunto: 'Fotos em alta resolução',
    situacao:
      'O design aprovado pede fotos grandes (hero de 1920 px ou mais, Sobre, Beco, Impacto, Apoie, galeria). O site atual só tem recortes pequenos (lista completa em docs/IMAGENS.md). Resposta de nov/2026: "talvez"; as fotos foram enviadas por WhatsApp para a Bê na época, e vão procurar se ainda existem.',
    onde: 'Home inteira, projetos e galeria',
  },
  {
    id: 'trancando-agenda',
    assunto: 'Dia da semana do polo Subprefeitura (Trançando o Futuro)',
    situacao:
      'Confirmado em nov/2026: aulas móveis em dois polos. Casa de Cultura Cidade Ademar às terças, das 9h às 13h; Subprefeitura Cidade Ademar das 8h às 12h. Falta o dia da semana do polo Subprefeitura.',
    onde: 'Projeto Trançando o Futuro',
  },
  {
    id: 'identificacao-pessoas',
    assunto: 'Nomes das pessoas nas fotos',
    situacao:
      'O Instituto autorizou o uso das fotos e permitiu colocar o nome das pessoas, mas ainda não disse quem aparece em cada foto (ex.: o retrato ao lado da citação de Helaine Cristina, artistas do Beco, participantes das oficinas).',
    onde: 'Sobre o Instituto, Beco da Mina, galeria',
  },
  {
    id: 'logo-branco',
    assunto: 'Versão branca do logotipo',
    situacao:
      'Existe arquivo oficial, no grupo de WhatsApp "Realização"; o Instituto vai enviar. Até lá, o site usa a versão branca derivada do logotipo oficial.',
    onde: 'Header e rodapé',
  },
  {
    id: 'outras-redes',
    assunto: 'Outras redes sociais',
    situacao: 'Resposta: "acho que só estas" (Instagram @instituto.costadamina e @sarau.trancado). Quem confirma com certeza é a Bê.',
    onde: 'Rodapé e Contato',
  },
  {
    id: 'contas-cursos',
    assunto: 'Contas do módulo de cursos (Neon e Cloudflare Turnstile)',
    situacao:
      'O Instituto quer as inscrições online; a secretária Juliana acompanha a criação das contas. O módulo foi migrado para o Neon (plano gratuito; o Supabase gratuito já está no limite de 2 projetos da conta). Neon (EUA) e Turnstile prontos em 28/11/2026: banco, login, função "cursos" e anti-robô no ar. Falta definir e criar o primeiro usuário administrador do painel (passo a passo em docs/CURSOS.md). Enquanto não houver turma aberta, as páginas mostram "nenhuma inscrição aberta".',
    onde: '/cursos/, /presenca/ e /painel/',
  },
  {
    id: 'menores-cursos',
    assunto: 'Autorização de responsável para 16 e 17 anos',
    situacao:
      'Idade mínima definida: 16 anos (já é o padrão de toda turma nova no painel). Falta decidir se quem tem 16 ou 17 anos precisa de autorização de um responsável para se inscrever.',
    onde: 'Formulário de inscrição',
  },
  {
    id: 'privacidade-data',
    assunto: 'Data de atualização da Política de Privacidade',
    situacao: 'A definir com a secretária Juliana, na aprovação do texto.',
    onde: 'Política de Privacidade',
  },
  {
    id: 'termos-revisao',
    assunto: 'Termos de Uso',
    situacao:
      'A página /termos/ traz regras básicas escritas para o novo site. A secretária Juliana vai revisar e aprovar.',
    onde: '/termos/',
  },
] as const satisfies readonly Pendencia[];

export type IdPendencia = (typeof pendencias)[number]['id'];

export const buscarPendencia = (id: IdPendencia) => pendencias.find((p) => p.id === id)!;
