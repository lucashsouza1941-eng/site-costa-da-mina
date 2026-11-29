# Pendências de conteúdo

Gerado por `npm run pendencias` a partir de `src/content/pendencias.ts`. Não edite à mão.

Nada desta lista aparece no site publicado. Em `npm run dev`, cada item aparece como um aviso tracejado em vermelho (componente `<Pendente>`) no ponto da página onde a informação entraria.

Total: **9**

## Fotos em alta resolução

- **id:** `fotos-alta-resolucao`
- **Onde:** Home inteira, projetos e galeria
- **Situação:** O design aprovado pede fotos grandes (hero de 1920 px ou mais, Sobre, Beco, Impacto, Apoie, galeria). O site atual só tem recortes pequenos (lista completa em docs/IMAGENS.md). Resposta de nov/2026: "talvez"; as fotos foram enviadas por WhatsApp para a Bê na época, e vão procurar se ainda existem.

## Dia da semana do polo Subprefeitura (Trançando o Futuro)

- **id:** `trancando-agenda`
- **Onde:** Projeto Trançando o Futuro
- **Situação:** Confirmado em nov/2026: aulas móveis em dois polos. Casa de Cultura Cidade Ademar às terças, das 9h às 13h; Subprefeitura Cidade Ademar das 8h às 12h. Falta o dia da semana do polo Subprefeitura.

## Nomes das pessoas nas fotos

- **id:** `identificacao-pessoas`
- **Onde:** Sobre o Instituto, Beco da Mina, galeria
- **Situação:** O Instituto autorizou o uso das fotos e permitiu colocar o nome das pessoas, mas ainda não disse quem aparece em cada foto (ex.: o retrato ao lado da citação de Helaine Cristina, artistas do Beco, participantes das oficinas).

## Versão branca do logotipo

- **id:** `logo-branco`
- **Onde:** Header e rodapé
- **Situação:** Existe arquivo oficial, no grupo de WhatsApp "Realização"; o Instituto vai enviar. Até lá, o site usa a versão branca derivada do logotipo oficial.

## Outras redes sociais

- **id:** `outras-redes`
- **Onde:** Rodapé e Contato
- **Situação:** Resposta: "acho que só estas" (Instagram @instituto.costadamina e @sarau.trancado). Quem confirma com certeza é a Bê.

## Contas do módulo de cursos (Neon e Cloudflare Turnstile)

- **id:** `contas-cursos`
- **Onde:** /cursos/, /presenca/ e /painel/
- **Situação:** O Instituto quer as inscrições online; a secretária Juliana acompanha a criação das contas. O módulo foi migrado para o Neon (plano gratuito; o Supabase gratuito já está no limite de 2 projetos da conta). Neon (EUA) e Turnstile prontos em 28/11/2026: banco, login, função "cursos" e anti-robô no ar. Falta definir e criar o primeiro usuário administrador do painel (passo a passo em docs/CURSOS.md). Enquanto não houver turma aberta, as páginas mostram "nenhuma inscrição aberta".

## Autorização de responsável para 16 e 17 anos

- **id:** `menores-cursos`
- **Onde:** Formulário de inscrição
- **Situação:** Idade mínima definida: 16 anos (já é o padrão de toda turma nova no painel). Falta decidir se quem tem 16 ou 17 anos precisa de autorização de um responsável para se inscrever.

## Data de atualização da Política de Privacidade

- **id:** `privacidade-data`
- **Onde:** Política de Privacidade
- **Situação:** A definir com a secretária Juliana, na aprovação do texto.

## Termos de Uso

- **id:** `termos-revisao`
- **Onde:** /termos/
- **Situação:** A página /termos/ traz regras básicas escritas para o novo site. A secretária Juliana vai revisar e aprovar.
