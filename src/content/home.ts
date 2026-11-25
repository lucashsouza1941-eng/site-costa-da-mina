// Textos da página inicial. Origem: design aprovado pela equipe e site
// anterior. Nada de números ou estatísticas sem fonte (ver indicadores.ts).
import type { ItemMenu, Pilar } from './tipos.ts';

export const menuPrincipal: ItemMenu[] = [
  { rotulo: 'Início', href: '/' },
  { rotulo: 'Instituto', href: '/instituto/' },
  { rotulo: 'Projetos', href: '/projetos/' },
  { rotulo: 'Impacto', href: '/#impacto' },
  { rotulo: 'Agenda', href: '/agenda/' },
  { rotulo: 'Notícias', href: '/noticias/' },
  { rotulo: 'Galeria', href: '/galeria/' },
  { rotulo: 'Apoie', href: '/apoie/' },
  { rotulo: 'Contato', href: '/contato/' },
];

export const hero = {
  frase: ['Raízes que educam,', 'cultura que transforma.'],
  titulo: ['Cultura, educação', 'e oportunidades para', 'um futuro mais justo.'],
  texto:
    'O Instituto Costa da Mina atua na Cidade Ademar – SP, promovendo cultura, educação, arte e oportunidades para fortalecer pessoas e transformar territórios.',
  nota: 'Da nossa comunidade para o mundo.',
};

export const pilares: Pilar[] = [
  // Pilares enviados pelo Instituto (substituem os do design aprovado).
  { titulo: 'Ponte de conexão cultural', texto: 'Elos históricos e identitários entre o Brasil e o Oeste Africano.', icone: 'territorio' },
  { titulo: 'Resgate da memória', texto: 'Preservação da herança, das tradições e das raízes da Costa da Mina.', icone: 'cultura' },
  { titulo: 'Valorização da ancestralidade', texto: 'Promoção do conhecimento sobre a história e o legado afro-brasileiro.', icone: 'comunidade' },
  { titulo: 'Educação e pesquisa', texto: 'Difusão científica e cultural sobre as trocas transatlânticas.', icone: 'educacao' },
];

export const impactoQualitativo = [
  { titulo: 'Educação', texto: 'Formação e aprendizado para novas gerações.', icone: 'educacao' },
  { titulo: 'Comunidade', texto: 'Fortalecimento de vínculos e pertencimento.', icone: 'comunidade' },
  { titulo: 'Cultura', texto: 'Arte que transforma territórios.', icone: 'arte' },
  { titulo: 'Oportunidades', texto: 'Desenvolvimento e geração de renda.', icone: 'renda' },
] as const satisfies readonly Pilar[];
