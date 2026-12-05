# Libras App

Aplicativo gamificado para aprender **Libras** (Língua Brasileira de Sinais), inspirado no Duolingo. Lições curtas, feedback imediato e uma sequência diária (streak) que incentiva a prática todos os dias.

O público inclui pessoas surdas e ouvintes. Por isso, nenhuma interação depende de áudio: todo o feedback é visual e háptico, e os textos usam português simples e direto.

## Objetivo

Oferecer um caminho simples e constante para aprender Libras no celular:

- **Trilhas de lições** com exercícios variados: reconhecer um sinal, escolher o sinal de uma palavra, soletrar com o alfabeto manual, combinar pares e identificar configurações de mão.
- **Streak** como único mecanismo de retenção: completar ao menos uma lição por dia mantém a sequência.
- **XP** como pontuação acumulada.
- **Meta diária** (1, 3, 5 ou 8 lições) como alvo pessoal, exibido no progresso do dia. Ela não muda a regra do streak.
- **Conquistas**: 15 conquistas fixas (lições, lições sem erro, revisão, XP, streak e módulos), desbloqueadas ao concluir uma lição e listadas no perfil com o progresso de cada uma.
- **Estudos**: páginas de conteúdo, na aba "Estudar", que ensinam um assunto passo a passo. Ficam divididos em grupos de estudo (ex.: "Primeiros passos"), sem ligação com as trilhas. São recomendados, mas não bloqueiam lições, não dão XP e não contam para o streak.
- **Alfabeto e números** sempre disponíveis para consulta.

O conteúdo visual é composto **apenas por imagens**. Um sinal com movimento é mostrado como uma sequência de imagens.

### Fora do escopo do MVP

Ligas, rankings, corações, revisão espaçada e vídeos.

## Arquitetura

Monorepo com app mobile, CMS web, BFF e banco no Supabase, que conversam por contratos compartilhados:

```
┌──────────────┐  HTTPS + JWT
│  App mobile  │ ─────────────┐
│ React Native │              │
└──────────────┘              ▼
                       ┌──────────────┐    SQL     ┌──────────────────┐
                       │     BFF      │ ─────────▶ │     Supabase     │
                       │   Fastify    │            │ Postgres + Auth  │
                       └──────────────┘            │    + Storage     │
┌──────────────┐              ▲                    └──────────────────┘
│   CMS web    │ ─────────────┘                             ▲
│   Next.js    │   /v1 + JWT                                │
└──────────────┘                                            │
      App e CMS fazem login direto no Supabase Auth ────────┘
```

- **App mobile** (`apps/mobile`): Expo + Expo Router. Usa o Supabase **somente para autenticação**. Todos os dados de negócio vêm do BFF.
- **CMS web** (`apps/admin`): Next.js para os operadores de conteúdo editarem trilhas, módulos, lições, exercícios, sinais e estudos. Encaminha `/v1` para o BFF. Não há rascunho: o conteúdo nasce oculto e o operador o torna visível quando estiver pronto.
- **BFF** (`apps/bff`): Node.js + Fastify, stateless. Valida o JWT do Supabase, corrige as respostas no servidor (fonte da verdade) e calcula XP e streak. Endpoints são moldados pelas telas do app (ex.: `GET /v1/home`).
- **Supabase** (`supabase/`): Postgres, Auth e Storage (imagens dos sinais), num projeto **na nuvem** (não há Supabase local). As tabelas ficam no schema `app`, que não é exposto pela Data API. O app nunca acessa o banco diretamente.
- **Contratos** (`packages/contracts`): schemas Zod e tipos compartilhados entre app e BFF. É a fonte única de verdade dos dados trocados pela API.

## Estrutura do repositório

```
apps/
  mobile/          # App React Native (Expo)
  admin/           # CMS web em Next.js para os operadores de conteúdo
  bff/             # Backend for Frontend em Node.js + Fastify
packages/
  contracts/       # Schemas Zod e tipos da API
  tsconfig/        # Configurações TypeScript compartilhadas
  eslint-config/   # Configuração ESLint compartilhada
supabase/          # Migrations e seed (Supabase CLI)
docs/
  running-locally.md  # Guia para rodar todas as camadas
  design/             # Inventário de telas e tokens do design
```

## Primeiros passos

O passo a passo completo (pré-requisitos, variáveis de ambiente, banco, como subir cada camada e problemas comuns) está em [`docs/running-locally.md`](./docs/running-locally.md). O resumo:

```bash
pnpm install

# Copie os .env.example e preencha com os valores do projeto Supabase
#   apps/bff/.env.example     -> apps/bff/.env
#   apps/mobile/.env.example  -> apps/mobile/.env
#   apps/admin/.env.example   -> apps/admin/.env.local

pnpm --filter bff dev             # Terminal 1: BFF em http://localhost:3000
pnpm --filter admin dev           # Terminal 2: CMS em http://localhost:5173
adb reverse tcp:3000 tcp:3000     # Terminal 3: liga o aparelho ao BFF local
pnpm --filter mobile start        #             e sobe o Expo dev server
```

O app usa bibliotecas com código nativo (como `react-native-mmkv`), então precisa de um **development build** (`pnpm --filter mobile android`), não do Expo Go. Com `EXPO_PUBLIC_USE_MOCKS=true` ele roda sem o BFF, usando as fixtures de desenvolvimento.

O banco é um projeto Supabase **na nuvem**. **Nunca** rode `supabase db reset` contra ele: o comando apaga todos os dados.

## Comandos úteis

```bash
pnpm lint                       # Lint de todos os pacotes
pnpm typecheck                  # Typecheck de todos os pacotes
pnpm test                       # Testes de todos os pacotes
pnpm --filter <pacote> test     # Testes de um pacote
pnpm --filter bff test:integration  # Testes de integração do BFF (banco na nuvem)
pnpm format                     # Formata o código com Prettier
```

Antes de considerar uma tarefa concluída, rode `pnpm typecheck`, `pnpm lint` e os testes do pacote alterado.

## Convenções

- Código, identificadores e nomes de arquivos em **inglês**; textos exibidos ao usuário em **português**.
- TypeScript estrito, sem `any`. Dados externos são validados com Zod.
- Ao alterar um contrato em `packages/contracts`, atualize o BFF e o app na mesma tarefa.
- No app, cada feature importa apenas de `shared` e do `index.ts` de outras features. As fronteiras são verificadas pelo `eslint-plugin-boundaries`.
- Estilos usam os tokens de `shared/theme`, sem valores literais nos componentes.

As regras completas de arquitetura e convenções estão em [`CLAUDE.md`](./CLAUDE.md). O inventário de telas e os tokens de design ficam em [`docs/design`](./docs/design).
