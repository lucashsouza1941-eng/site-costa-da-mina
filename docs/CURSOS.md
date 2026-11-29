# Módulo de cursos: inscrições e lista de chamada

Módulo para inscrições nos cursos de tranças e controle de presença. O código está pronto e testado, mas **só funciona depois de criar e configurar as contas descritas abaixo**. Sem essa configuração, o site continua como está: as páginas do módulo mostram "nenhuma inscrição aberta" e o link "Cursos" não aparece.

## Onde fica no código

- Páginas: `src/app/cursos/`, `src/app/presenca/`, `src/app/painel/` (Next.js, sem link no site, `noindex`, fora do sitemap).
- Scripts do formulário, da presença e do painel: `src/modulos/cursos/` (ligados por `AtivarModulo`, a cada montagem da página). Regras compartilhadas entre navegador e servidor: `src/modulos/cursos/lib/regras.ts`.
- Link "Cursos" no cabeçalho: só existe no HTML quando a Neon Function está configurada e começa oculto; aparece quando há turma aberta.
- Banco (SQL, regras e RLS): `neon/migracoes/`. Neon Function das páginas públicas: `neon/funcoes/cursos/`.

## Arquitetura

```
 Navegador (GitHub Pages, site estático)
 │
 ├─ /cursos/, /presenca/, link "Cursos"
 │      └─► Neon Function "cursos" ────────────┐  origem, captcha, limite de
 │          GET /turmas · GET /chamada          │  tentativas, validação
 │          POST /inscricao · POST /presenca    ▼
 │                                            Neon (Postgres, EUA)
 │                                            ├─ tabelas com RLS
 │                                            ├─ funções de regra de negócio
 └─ /painel/ ──► Managed Better Auth (login) ─► └─ histórico (auditoria)
                 + Data API (tabelas e funções sob RLS)
```

- **Site (GitHub Pages):** arquivos estáticos. Recebe só dois endereços públicos: o do banco no Neon (para o login e a Data API do painel) e o da Neon Function. Nenhuma senha ou segredo entra no site.
- **Banco (Neon Postgres):** as regras ficam no banco, em funções transacionais.
  - **Vagas:** a turma é travada durante a inscrição, então envios simultâneos não estouram o limite.
  - **Lista de espera e duplicidade:** pessoa identificada pelo WhatsApp normalizado, uma inscrição ativa por turma.
  - **Código individual:** `CDM-XXXX-XXXX`, gerado com aleatoriedade forte.
  - **Chamada:** janela de 5 a 180 minutos aberta pela equipe.
  - **Presença única** por aula, com correções que exigem motivo.
  - O papel `anonymous` da Data API não tem permissão nenhuma: o público nunca fala com o banco direto.
- **Neon Function `cursos`:** é a única porta pública. Ela:
  - confere a origem do pedido;
  - bloqueia robôs (campo-armadilha, tempo mínimo de preenchimento e Cloudflare Turnstile na inscrição);
  - limita tentativas por IP (guardando só um hash com sal) e, na presença, por identificador;
  - valida os dados e chama as funções SQL conectada como dono do banco (`DATABASE_URL`, injetada pelo Neon e que só existe dentro da função).
  - O mesmo código (`app.ts`) roda nos testes, contra o SQL real em PGlite.
- **Painel (`/painel/`):** login com e-mail e senha do Managed Better Auth do Neon. A página é pública, mas vazia: os dados chegam depois do login, pela Data API, filtrados pelo RLS conforme a função.

### Funções da equipe

| Ação | Professora | Coordenação | Administração |
| --- | :-: | :-: | :-: |
| Ver turmas, aulas e números de vagas | ✓ | ✓ | ✓ |
| Abrir e encerrar chamada, marcar e corrigir presença | ✓ | ✓ | ✓ |
| Ver nome e situação na lista de chamada | ✓ | ✓ | ✓ |
| Ver WhatsApp, e-mail, bairro e nascimento | | ✓ | ✓ |
| Criar e editar cursos, turmas e aulas; abrir e encerrar inscrições | | ✓ | ✓ |
| Inscrever, alterar, cancelar e promover da lista de espera | | ✓ | ✓ |
| Exportar CSV, ver histórico | | ✓ | ✓ |
| Gerenciar equipe; anonimizar participante (LGPD) | | | ✓ |

### Estados da turma

`rascunho` → `inscrições programadas` → `inscrições abertas` → `inscrições encerradas` → `em andamento` → `concluída` (ou `cancelada`).

- **Programadas** viram **abertas** sozinhas na data de início das inscrições.
- **Abertas** viram **encerradas** sozinhas na data de fim.
- Só turmas efetivamente **abertas** aparecem no site.
- A equipe pode abrir ou encerrar manualmente pelo painel.

### Lista de chamada pelo QR Code

1. A professora entra no painel, escolhe a turma e a aula, e abre a chamada (15, 30, 45 ou 60 minutos).
2. Ela mostra o **QR Code fixo** (painel → QR Code, pode imprimir). Ele leva a `/presenca/`.
3. A aluna digita o **código da inscrição** ou o **WhatsApp cadastrado**.
4. A presença só é aceita se a chamada daquela turma estiver aberta, a inscrição estiver confirmada (lista de espera não conta) e ainda não houver presença na aula.
5. A professora encerra a chamada (ou ela fecha sozinha no fim do prazo).

O QR é sempre o mesmo e pode ser fotografado: a segurança está na chamada aberta e na identificação, não no endereço.

Cada presença guarda participante, turma, aula, data e horário, e o método:

- **QR + código**;
- **QR + WhatsApp**;
- **manual**.

Presenças registradas pelo QR ficam com `registrado_por` vazio.

Na chamada manual, a equipe marca **presente**, **ausente**, **presença justificada** ou **não registrado**. Alterar uma presença já existente, inclusive vinda do QR, exige motivo e guarda data, responsável e motivo.

> **Atenção ao QR impresso:** ele aponta para o endereço em que o site foi publicado no momento do build (hoje, o endereço temporário). Quando o domínio oficial for conectado, imprima o QR de novo.

## Estrutura de dados

Migração: [`neon/migracoes/20261128120000_cursos_e_presenca.sql`](../neon/migracoes/20261128120000_cursos_e_presenca.sql)

| Tabela ou visão | Conteúdo |
| --- | --- |
| `equipe` | Usuários administrativos (ligados a `neon_auth."user"`, o login do Neon) e sua função |
| `cursos` | Nome, descrição, público, carga horária, ativo |
| `turmas` | Curso, local, dias e horários, datas, vagas, período de inscrição, idade mínima, situação |
| `aulas` | Data e horário de cada aula e a janela da chamada (quem abriu e quem encerrou) |
| `participantes` | Nome, nascimento, WhatsApp, e-mail opcional, bairro, data e versão do consentimento |
| `inscricoes` | Turma, participante, código, situação, posição na espera, disponibilidade, cancelamento |
| `lista_espera` (visão) | Inscrições em espera, por ordem |
| `presencas` | Aula, inscrição, situação, método, quem registrou, correção (quando, quem, motivo) |
| `historico` | Toda inserção, alteração e exclusão: tabela, autor, data, motivo, antes e depois |
| `tentativas` | Hash por IP/identificador para limitar tentativas (apagado após 1 dia) |

## Serviços, custos e limites

| Serviço | Para quê | Custo | Limites relevantes |
| --- | --- | --- | --- |
| **Neon** | Banco, login da equipe, Data API, Neon Function | Plano gratuito: US$ 0 | 1 GB de banco, 100 horas de computação/mês, 5 GB de tráfego/mês, 1 milhão de chamadas de função/mês, 60 mil usuários ativos. O banco "dorme" após 5 minutos sem uso e acorda sozinho no próximo acesso (a primeira resposta demora um pouco mais); não há pausa que exija reativação manual. Backup: recuperação das últimas 6 horas e 1 cópia manual. |
| **Cloudflare Turnstile** | Verificação anti-robô na inscrição | Gratuito | Sem limite prático para este uso |
| **GitHub Pages** | Hospedagem do site | Gratuito | Repositório público |

Os dados não ficam no GitHub: o repositório só tem o código e a estrutura do banco.

## Configuração (passo a passo)

Sem credenciais reais neste documento. **Nunca** coloque a senha do banco (`DATABASE_URL`) ou os segredos da função no repositório, no GitHub Actions ou no site.

### 1. Neon

1. Projeto no Neon em **AWS US East (N. Virginia)**. A região precisa ter Neon Functions, que ainda não existem em São Paulo; a Política de Privacidade já diz que os dados ficam nos Estados Unidos.
2. **Postgres database → Data API:** ative, usando o **Managed Better Auth**. Isso cria o login (schema `neon_auth`), os papéis `authenticated` e `anonymous` e a função `auth.uid()` que o RLS usa.
3. **Auth → Configuration:** em *Trusted domains*, inclua o endereço do site (temporário por enquanto), para o link de "Esqueci a senha" voltar ao `/painel/`.
4. Aplique a migração: **SQL Editor** → cole o arquivo de `neon/migracoes/` e execute.
5. Publique a função `cursos` com a Neon CLI, **na pasta deste projeto** (o `link` grava `.neon` e `.env.local` na pasta atual; os dois ficam fora do Git). O console não tem tela de variáveis: elas vão no próprio deploy, todas juntas a cada vez.
   ```bash
   npx neonctl@latest auth
   npx neonctl@latest link --project-id <id do projeto> --branch-id <id da branch>
   npx neonctl@latest function deploy cursos --src neon/funcoes/cursos/index.ts \
     --env ORIGENS_PERMITIDAS=... --env SAL_TENTATIVAS=... --env TURNSTILE_SECRET_KEY=...
   ```
6. Variáveis da função (passo 5):

   | Variável | Valor |
   | --- | --- |
   | `ORIGENS_PERMITIDAS` | Endereços do site separados por vírgula, sem barra final. Ex.: `https://lucashsouza1941-eng.github.io` |
   | `TURNSTILE_SECRET_KEY` | Chave **secreta** do Turnstile (passo 2) |
   | `SAL_TENTATIVAS` | Um texto aleatório longo (gere com um gerenciador de senhas) |

   `DATABASE_URL` já existe automaticamente dentro da função. Não copie para lugar nenhum.

> **Cadastro aberto:** o Managed Better Auth ainda não permite fechar o cadastro. Quem criar uma conta sozinho não vê nada: o painel e o banco só liberam dados para quem está na tabela `equipe`, e só a administração inclui pessoas lá.

### 2. Cloudflare Turnstile

1. Em dash.cloudflare.com → **Turnstile → Add widget**. Domínios: `lucashsouza1941-eng.github.io` (e, depois, o domínio oficial). Modo: *Managed*.
2. Copie a **Site Key** (pública, vai para o site) e a **Secret Key** (vai só para as variáveis da função, passo 1.6).

### 3. GitHub (build do site)

Em **Settings → Secrets and variables → Actions → Variables** do repositório `site-costa-da-mina`, crie:

| Variável | Valor |
| --- | --- |
| `PUBLIC_NEON_URL` | Endereço do banco, sem usuário e senha: `https://<host do Connect>/neondb` |
| `PUBLIC_CURSOS_API` | Endereço da função `cursos` (Functions → cursos → URL), sem barra final |
| `PUBLIC_TURNSTILE_SITE_KEY` | Site Key do Turnstile |

São valores públicos por natureza; por isso ficam em *Variables*, não em *Secrets*. O workflow os repassa ao build do Next.js como `NEXT_PUBLIC_NEON_URL`, `NEXT_PUBLIC_CURSOS_API` e `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. Depois, rode o workflow **Publicar** (ou faça um push). Os testes do build falham se aparecer uma senha de banco ou segredo no site.

### 4. Primeiro administrador

1. Neon → **Auth → Users → Add user** com o e-mail da pessoa (ou ela cria a conta e avisa).
2. No **SQL Editor**, troque o e-mail e o nome:
   ```sql
   insert into public.equipe (user_id, nome, funcao)
   select id, 'Nome da pessoa', 'admin' from neon_auth."user" where email = 'email@exemplo.org';
   ```
3. Daí em diante, a administração adiciona professoras e coordenação pelo próprio painel (aba **Equipe**), depois de criar a conta da pessoa em **Auth → Users**.
4. Para criar ou trocar a senha, a pessoa usa **Esqueci a senha** no painel. O link do e-mail volta ao painel com a tela de nova senha.

### 5. Primeira turma

No painel:

1. **Cursos:** crie o curso.
2. **Turmas → Nova turma:** escolha a situação "inscrições programadas" (abre sozinha na data) ou "inscrições abertas".
3. O link **Cursos** aparece no site em até 5 minutos para quem já estava navegando.

## Desenvolvimento local

```bash
npm test
```

Roda os testes do banco (SQL real da migração em PGlite, com os papéis e o login do Neon simulados), das regras compartilhadas e do site gerado. Rode `npm run build` antes para os testes do site.

Para ver `/cursos/` e `/presenca/` funcionando sem conta no Neon, há um Neon falso: roda o mesmo código da função `cursos` contra o banco em memória (só as páginas públicas, sem login):

```bash
node tests/apoio/neon-falso.mjs
```

Em outro terminal (feche antes outro `npm run dev` deste projeto):

```bash
NEXT_PUBLIC_CURSOS_API=http://localhost:54321 npm run dev
```

Atalhos do Neon falso: `http://localhost:54321/dev/abrir-chamada`, `/dev/fechar-chamada` e `/dev/lotar` (deixa 1 vaga, para testar a lista de espera).

## LGPD: como o módulo atende

- **Dados mínimos:** sem CPF ou RG; e-mail opcional. A data de nascimento serve para a idade mínima.
- **Finalidade:** explicada no próprio formulário e na Política de Privacidade (seção 12), que também informa a transferência internacional (servidor nos Estados Unidos).
- **Consentimento:** obrigatório, com data e versão da política guardadas.
- **Acesso restrito:**
  - RLS por função;
  - a professora não vê contatos;
  - nada pessoal em páginas públicas;
  - a confirmação de presença não revela nome de ninguém.
- **Correção:** coordenação e administração editam a inscrição, com motivo registrado.
- **Exclusão:** a administração anonimiza a participante. Os dados pessoais somem, inclusive do histórico, e as presenças viram só números.
- **Auditoria:** a tabela `historico` registra quem fez o quê, quando e por quê.
- **CSV exportado:** protegido contra injeção de fórmulas. O painel avisa que o arquivo contém dados pessoais.

Pendências de decisão do Instituto (prazo de guarda, idade mínima e autorização de responsáveis) estão em [PENDENCIAS.md](PENDENCIAS.md).
