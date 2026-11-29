# Cursos: ligação com o app de inscrições

As inscrições nos cursos, a lista de presença pelo QR Code e o painel da equipe ficam num **app separado**, no repositório `cursos-costa-da-mina` (endereço temporário: https://lucashsouza1941-eng.github.io/cursos-costa-da-mina/). Lá estão o código, o banco (Neon), a Neon Function `cursos`, os testes e o passo a passo completo (`docs/CURSOS.md` daquele repositório).

O site do Instituto só tem duas ligações com o app:

1. **Link "Cursos" no menu** (`src/modulos/cursos/`). Começa oculto e só aparece quando há turma com inscrições abertas: o site pergunta à Neon Function `cursos` (`GET /turmas`, sem dados pessoais) e guarda a resposta por 5 minutos. Sem configuração, o link nem entra no HTML.
2. **Política de Privacidade** (`/privacidade/`, seção 12, `#cursos`). O formulário do app aponta para ela. A versão fica em `VERSAO_POLITICA` (`src/content/privacidade.ts`); ao mudar o texto, atualize a mesma constante no app, que guarda a versão aceita em cada inscrição.

## Variáveis do GitHub (Settings → Secrets and variables → Actions → Variables)

| Variável | Valor |
| --- | --- |
| `PUBLIC_CURSOS_API` | Endereço da Neon Function `cursos`, sem barra final (o mesmo do app) |
| `PUBLIC_CURSOS_APP_URL` | (opcional) Endereço do app de cursos. Padrão: o endereço temporário acima |

São valores públicos. Nenhuma senha ou segredo entra no site (há teste que verifica).
