# Guia para rodar o projeto localmente

Este guia sobe as três camadas do Libras App na máquina de desenvolvimento:

```
App mobile (Expo) ──┐
                    ├──▶ BFF (Fastify, :3000) ──▶ Supabase na nuvem (Postgres + Auth + Storage)
CMS web (Next, :5173) ┘
```

Não existe Supabase local: o banco, o Auth e o Storage são do projeto **na nuvem**. O BFF é o único que fala com o banco; o app e o CMS usam o Supabase só para login.

## 1. Pré-requisitos

| Ferramenta                 | Para quê                            | Observação                                                   |
| -------------------------- | ----------------------------------- | ------------------------------------------------------------ |
| Node.js LTS (24.x)         | Todas as camadas                    |                                                              |
| pnpm 12                    | Gerenciador de pacotes              | Versão fixada em `package.json`. **Nunca use npm nem yarn.** |
| Android Studio + SDK       | Emulador e `adb` para o app mobile  | Ou um celular Android via USB com depuração ativada          |
| Xcode (só no macOS)        | Simulador iOS                       | Opcional                                                     |
| Acesso ao projeto Supabase | Copiar URL, chaves e senha do banco | Dashboard do Supabase                                        |

O Supabase CLI já vem como dependência de desenvolvimento da raiz e é usado com `pnpm exec supabase`.

## 2. Instalação

Na raiz do repositório:

```bash
pnpm install
```

## 3. Variáveis de ambiente

Cada app tem um arquivo de exemplo. Copie-o e preencha com os valores do projeto Supabase. Os arquivos `.env*` estão no `.gitignore` e **nunca** vão para o repositório.

| App        | Copiar de                  | Para                    |
| ---------- | -------------------------- | ----------------------- |
| BFF        | `apps/bff/.env.example`    | `apps/bff/.env`         |
| App mobile | `apps/mobile/.env.example` | `apps/mobile/.env`      |
| CMS        | `apps/admin/.env.example`  | `apps/admin/.env.local` |

Onde encontrar cada valor no dashboard do Supabase:

| Valor           | Onde fica                                                 | Usado por                      |
| --------------- | --------------------------------------------------------- | ------------------------------ |
| URL do projeto  | Settings > Data API (`https://<project-ref>.supabase.co`) | BFF, mobile, CMS               |
| Publishable key | Settings > API Keys (`sb_publishable_...`)                | BFF (`dev:token`), mobile, CMS |
| Secret key      | Settings > API Keys > Secret keys (`sb_secret_...`)       | **Só o BFF**                   |
| `DATABASE_URL`  | Connect > Transaction pooler (porta **6543**)             | Só o BFF                       |

### `apps/bff/.env`

```dotenv
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://postgres.<project-ref>:<senha>@<regiao>.pooler.supabase.com:6543/postgres
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SECRET_KEY=sb_secret_<chave>

# Só para `pnpm --filter bff dev:token`. Nunca configure no Cloud Run.
SUPABASE_PUBLISHABLE_KEY=sb_publishable_<chave>
DEV_USER_EMAIL=<email-do-usuario-de-teste>
DEV_USER_PASSWORD=<senha-do-usuario-de-teste>
```

O BFF valida o ambiente ao iniciar e para com uma mensagem clara se algo estiver faltando ou errado (por exemplo, uma publishable key no lugar da secret key).

### `apps/mobile/.env`

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_<chave>
EXPO_PUBLIC_API_URL=http://localhost:3000
# true responde com as fixtures de desenvolvimento, sem precisar do BFF.
EXPO_PUBLIC_USE_MOCKS=false
```

Tudo que começa com `EXPO_PUBLIC_` vai parar dentro do app. **Nunca** coloque a secret key aqui.

### `apps/admin/.env.local`

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_<chave>
# Para onde o Next encaminha /v1 (só no servidor). Padrão: BFF local.
BFF_URL=http://localhost:3000
```

## 4. Banco de dados (Supabase na nuvem)

O schema vem das migrations em `supabase/migrations` e o conteúdo inicial do `supabase/seed.sql`.

Uma vez por máquina (comandos interativos):

```bash
pnpm exec supabase login
pnpm exec supabase link --project-ref <project-ref>
```

Para ver se há migrations pendentes no projeto remoto:

```bash
pnpm exec supabase db push --dry-run
```

Regras importantes:

- **Nunca** rode `supabase db reset` contra o projeto remoto: ele apaga todos os dados.
- Só rode `supabase db push` depois de revisar o SQL das migrations pendentes (e do seed, se usar `--include-seed`).
- O seed só preenche um banco **sem conteúdo**. Num banco que já tem trilhas, sinais ou grupos de estudo ele não faz nada; o conteúdo é editado pelo CMS.
- Se alterar `apps/bff/scripts/seed`, regenere o SQL com `pnpm --filter bff db:seed:generate` (não edite o `seed.sql` à mão).

## 5. Subir as camadas

Use um terminal para cada camada. A ordem recomendada é BFF, depois CMS e app.

### 5.1 BFF

```bash
pnpm --filter bff dev
```

Sobe em `http://localhost:3000` com recarga automática. Para conferir:

```bash
curl http://localhost:3000/health
```

Para chamar rotas autenticadas na mão, gere o token do usuário de teste:

```bash
TOKEN=$(pnpm --silent --filter bff dev:token)
curl -H "Authorization: Bearer $TOKEN" -H "X-Local-Date: 2026-12-05" http://localhost:3000/v1/home
```

No PowerShell:

```powershell
$TOKEN = pnpm --silent --filter bff dev:token
curl.exe -H "Authorization: Bearer $TOKEN" -H "X-Local-Date: 2026-12-05" http://localhost:3000/v1/home
```

### 5.2 CMS web (admin)

```bash
pnpm --filter admin dev
```

Abra `http://localhost:5173`. O Next encaminha `/v1` para o BFF definido em `BFF_URL`, então o BFF precisa estar rodando.

**Primeiro operador:** contas de operador são separadas das de aluno e só o BFF as cria. Para o primeiro operador:

```bash
pnpm --filter bff admin:create --email voce+cms@gmail.com --name "Seu nome"
```

O script imprime uma senha aleatória uma única vez; troque-a no primeiro acesso. Use um e-mail diferente da sua conta de aluno (um alias `+cms` serve). Os demais operadores são criados pela tela de operadores do próprio CMS.

### 5.3 App mobile

O app usa bibliotecas nativas (como `react-native-mmkv`), então precisa de um **development build**, não do Expo Go.

Primeira vez (ou depois de mudar dependências nativas), com o emulador aberto ou o celular conectado:

```bash
pnpm --filter mobile android    # Gera e instala o development build no Android
pnpm --filter mobile ios        # Só no macOS
```

No dia a dia, com o build já instalado:

```bash
pnpm --filter mobile start      # Expo dev server (Metro)
```

**Ligar o aparelho ao BFF local.** O app chama `http://localhost:3000`, que dentro do aparelho não é a sua máquina. Encaminhe a porta:

```bash
adb reverse tcp:3000 tcp:3000
adb reverse --list              # Confere se está ativo
```

O encaminhamento se perde sempre que o emulador reinicia ou o cabo é reconectado; refaça o comando. Sem ele, o app mostra erros como "Não foi possível abrir o estudo".

Depois de alterar o `.env` do app, reinicie o Metro.

**Sem BFF:** com `EXPO_PUBLIC_USE_MOCKS=true`, o app responde com as fixtures de `features/*/api/*Fixtures.ts` e roda sozinho (o login continua usando o Supabase).

## 6. Resumo rápido

```bash
pnpm install

# Terminal 1
pnpm --filter bff dev

# Terminal 2
pnpm --filter admin dev            # http://localhost:5173

# Terminal 3
adb reverse tcp:3000 tcp:3000
pnpm --filter mobile start
```

## 7. Verificação e testes

```bash
pnpm typecheck
pnpm lint
pnpm test                           # Testes unitários de todos os pacotes
pnpm --filter <pacote> test         # bff, mobile, admin ou contracts
pnpm --filter bff test:integration  # Integração do BFF contra o banco na nuvem
pnpm format                         # Prettier
```

Os testes de integração usam o banco compartilhado pela rede e rodam um arquivo por vez.

## 8. Problemas comuns

| Sintoma                                            | Causa provável e solução                                                                       |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| BFF para com `Invalid environment variables`       | Falta variável em `apps/bff/.env` ou a `SUPABASE_SECRET_KEY` não começa com `sb_secret_`.      |
| BFF não conecta no banco                           | `DATABASE_URL` precisa ser o **Transaction pooler** (porta 6543), com a senha do banco.        |
| App mostra "Não foi possível..." em todas as telas | Falta `adb reverse tcp:3000 tcp:3000`, ou o BFF não está rodando.                              |
| Mudança no `.env` do app não surte efeito          | Reinicie o Metro (`pnpm --filter mobile start`).                                               |
| App fecha ao abrir no Expo Go                      | Use o development build (`pnpm --filter mobile android`).                                      |
| CMS mostra erro em todas as chamadas               | BFF parado ou `BFF_URL` errado em `apps/admin/.env.local`.                                     |
| CMS recusa o login                                 | A conta não é de operador. Crie com `admin:create`; contas de aluno não entram no CMS.         |
| Conteúdo novo do CMS não aparece no app            | Tudo que o CMS cria nasce oculto. Marque a trilha, o módulo, a lição ou o estudo como visível. |
