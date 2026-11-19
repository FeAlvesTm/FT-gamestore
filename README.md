# FT Gamestore

Loja de jogos digitais full-stack. Catálogo alimentado pelas APIs da Steam, SteamSpy e
CheapShark, autenticação com JWT em cookie `httpOnly`, carrinho por usuário e checkout
integrado ao Mercado Pago.

---

## Stack

**Frontend**
React 19 · TypeScript 6 · Vite 8 · Tailwind CSS v4 · React Router 8 · Axios
Base UI (shadcn) · lucide-react · hls.js · swiper · DOMPurify

**Backend**
Node.js · Express 4 · TypeScript 5 · PostgreSQL (`pg`) · JWT · bcrypt
Google Gemini (`@google/genai`) · p-limit

**Monorepo** com npm workspaces: `frontend/` e `backend/` compartilham um único
`node_modules` na raiz.

---

## Funcionalidades

### Loja

- **Home** em 6 seções: destaque da semana, jogos em destaque, categorias, ofertas da
  semana, banner promocional e benefícios.
- **Catálogo** com busca, filtro por tag, filtro por faixa de preço, 5 modos de ordenação
  e paginação. Carrega o catálogo completo do banco (~5.700 jogos) em blocos paralelos.
- **Página do jogo** com banner em 3 níveis de fallback, player de trailer (HLS), análise
  da crítica gerada por IA, avaliações de jogadores com filtro de idioma e ordenação, e
  recomendações.

### Conta

- Login e cadastro com JWT assinado no backend e gravado em cookie `httpOnly`
  (o JavaScript do navegador nunca lê o token).
- `GET /auth/me` no boot restaura a sessão.
- Rotas protegidas por `RotaProtegida`.
- Área do cliente em 3 abas: dados da conta, biblioteca e pedidos — biblioteca e pedidos
  vêm do banco.

### Carrinho

- Só para usuário logado.
- Persistido em `localStorage` com **chave por usuário** (`FTGamestore:CarrinhoDoUsuario<id>`),
  então trocar de conta isola o carrinho.
- Drawer lateral + badge no Header.
- Jogo já comprado aparece como **"Na biblioteca"** e o botão de compra fica desabilitado.

### Checkout

- `POST /orders/createOrder` cria uma order na **API de Orders do Mercado Pago**
  (`processing_mode: manual`) e devolve `checkout_url`.
- O usuário é redirecionado para o ambiente do Mercado Pago.
- A order e seus itens são gravados em `orders` e `order_items` **antes** do redirect.
- O `MP_ACCESS_TOKEN` fica apenas no backend.

### Responsividade

- Header com menu hambúrguer no mobile, mantendo o atalho para a conta fora do menu.
- Catálogo, cards, carrinho e página do jogo com breakpoints próprios.

---

## Como rodar

**Pré-requisitos:** Node.js 20+, npm 10+ e PostgreSQL 14+.

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar o banco

Crie um banco vazio:

```sql
CREATE DATABASE "ft-gamestore";
```

Depois restaure o schema:

```bash
psql -U postgres -d ft-gamestore -f backend/db/schema.sql
```

Tabelas criadas: `games`, `users`, `orders`, `order_items`.

### 3. Variáveis de ambiente

```bash
cp backend/.env.example backend/.env
```

Preencha `backend/.env`:

| Variável          | Obrigatória | Para que serve                                            |
| ----------------- | ----------- | --------------------------------------------------------- |
| `DATABASE_URL`    | sim         | string de conexão do PostgreSQL                           |
| `JWT_SECRET`      | sim         | assina os tokens de sessão                                |
| `GEMINI_API_KEY`  | sim         | gera a análise da crítica na página do jogo               |
| `MP_ACCESS_TOKEN` | sim         | cria as orders de checkout no Mercado Pago                |
| `STEAM_API_KEY`   | não         | sem ela, as avaliações vêm sem nome e sem avatar do autor |
| `PORT`            | não         | porta da API (padrão `4000`)                              |

Gerar um `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

O frontend lê `frontend/.env`:

```
VITE_API_URL=http://localhost:4000
```

> `VITE_*` é resolvida em tempo de build. Depois de alterar, reinicie o Vite.

### 4. Popular o catálogo

```bash
npm run catalogo -w backend
```

Três fases, cada uma pulando o que já está pronto:

1. **Descoberta** — SteamSpy `request=all`, 12 páginas. Descobre quais jogos existem.
2. **Preço** — `IStoreBrowseService/GetItems` em lotes de 50, converte para BRL.
3. **Tags** — SteamSpy `request=tag`, uma requisição por tag.

```bash
npm run catalogo -w backend -- --force   # refaz a descoberta
```

Rodar duas vezes não refaz nada. Se uma fase falhar por bloqueio da Steam, espere de 2 a 4
horas e rode de novo — retoma de onde parou.

### 5. Subir

```bash
npm run dev
```

Frontend em `http://localhost:5173`, API em `http://localhost:4000`.

---

## Scripts

| Comando                       | O que faz                                      |
| ----------------------------- | ---------------------------------------------- |
| `npm run dev`                 | sobe API e frontend juntos (`concurrently`)    |
| `npm run build`               | compila backend (`dist/`) e frontend (`dist/`) |
| `npm start`                   | roda o backend compilado                       |
| `npm run catalogo -w backend` | popula o catálogo                              |
| `npm run lint -w frontend`    | ESLint                                         |

---

## Endpoints

### Jogos — `/games`

| Método | Rota                                      | Descrição                                                  |
| ------ | ----------------------------------------- | ---------------------------------------------------------- |
| GET    | `/games`                                  | jogos populares (SteamSpy + `appdetails`), cache de 10 min |
| GET    | `/games/best-offers`                      | promoções ativas (CheapShark + validação na Steam)         |
| GET    | `/games/catalog`                          | catálogo paginado, lido do PostgreSQL (`page`, `limit`)    |
| GET    | `/games/gamepage-details/:gameid`         | detalhes completos de um jogo                              |
| GET    | `/games/gamepage/critics-reviews/:gameId` | análise da crítica via Gemini, com cache em disco          |
| GET    | `/games/reviews/:gameid`                  | avaliações de jogadores da Steam                           |

### Autenticação — `/auth`

| Método | Rota           | Descrição                                   |
| ------ | -------------- | ------------------------------------------- |
| POST   | `/auth/signup` | cria a conta, já devolve o cookie de sessão |
| POST   | `/auth/login`  | autentica e devolve o cookie de sessão      |
| GET    | `/auth/me`     | usuário da sessão (`requireAuth`)           |
| POST   | `/auth/logout` | limpa o cookie                              |

### Pedidos — `/orders` (todas exigem sessão)

| Método | Rota                  | Descrição                                     |
| ------ | --------------------- | --------------------------------------------- |
| POST   | `/orders/createOrder` | cria a order no Mercado Pago e grava o pedido |
| GET    | `/orders/userOrders`  | pedidos do usuário                            |
| GET    | `/orders/library`     | jogos comprados pelo usuário                  |

---

## Estrutura

```
FT gamestore/
├── backend/
│   ├── db/
│   │   └── schema.sql
│   └── src/
│       ├── config/env.ts              carrega e valida variáveis de ambiente
│       ├── controllers/               regras de negócio e integrações externas
│       │   ├── authController.ts      login, cadastro, sessão, logout
│       │   ├── catalogController.ts   listagem paginada do banco
│       │   ├── gamesController.ts     home, página do jogo, ofertas
│       │   ├── criticsReviewsController.ts   análise por IA com cache
│       │   ├── ordersController.ts    checkout no Mercado Pago, pedidos, biblioteca
│       │   └── reviewsController.ts   avaliações da Steam
│       ├── middlewares/
│       │   ├── requireAuth.ts         valida o JWT do cookie
│       │   └── errorHandler.ts        tratamento centralizado de erros
│       ├── routes/                    definição das rotas
│       ├── scripts/catalogo.ts        carga inicial do catálogo
│       ├── services/                  clients das APIs externas
│       ├── pool.ts                    connection pool do PostgreSQL
│       └── server.ts                  ponto de entrada
│
└── frontend/
    └── src/
        ├── components/
        │   ├── auth/                  formulários de login e cadastro
        │   ├── cart/                  drawer do carrinho
        │   ├── layout/                Header, Footer, CartBadge, RotaProtegida
        │   ├── store/                 home, catálogo, página do jogo, sobre
        │   └── ui/                    Base UI + shadcn + Placeholder
        ├── context/                   sessão e carrinho, cada um em 3 arquivos
        ├── hooks/                     biblioteca, best games, best offers
        ├── lib/                       preço, cn
        ├── pages/                     composição das telas
        ├── services/                  cliente HTTP e tipos compartilhados
        ├── App.tsx                    rotas
        └── main.tsx                   providers e entrypoint
```

### Rotas do frontend

| Rota                      | Página          | Protegida |
| ------------------------- | --------------- | --------- |
| `/`                       | Home            | não       |
| `/catalog`                | Catálogo        | não       |
| `/games/gamepage/:gameid` | Página do jogo  | não       |
| `/about`                  | Sobre           | não       |
| `/login` / `/register`    | Autenticação    | não       |
| `/account`                | Área do cliente | **sim**   |
| `/cart`                   | Carrinho        | **sim**   |
| `*`                       | 404             | não       |

---

## Decisões de arquitetura

**Sessão em contexto, não em props.**
O usuário é consumido pelo Header, pelo `RotaProtegida` e pela área do cliente. O ancestral
comum mais próximo é o `App`, e passar o usuário por prop faria o `Layout` virar corredor —
componente que recebe só para repassar. O contexto resolve isso.

**Contexto e hook em arquivos separados.**
Sessão e carrinho usam 3 arquivos cada: o `createContext` + tipos, o Provider e o hook de
consumo. Um módulo que exporta componente **e** não-componente derruba o Fast Refresh do
Vite (o plugin recarrega a página inteira). Vários componentes no mesmo arquivo, ou vários
não-componentes no mesmo arquivo, não têm esse problema.

**Estado derivado nunca é guardado.**
`total` e `quantidade` do carrinho saem de `reduce` e `length` no render. `paginaAtual` no
catálogo é `Math.min(pagina, totalPaginas)`. O estado de carregamento da página do jogo é
derivado comparando o `gameid` recebido com o `gameid` da última resposta, em vez de
sincronizar `setState` dentro de efeito.

**O carrinho remonta por `key`, não por efeito.**
`<InternCartProvider key={user?.id ?? "anon"}>` — trocar de usuário destrói e recria o
provider, e o inicializador do `useState` lê o `localStorage` da chave correta. Um
`useEffect` observando `user.id` produziria um frame com o carrinho vazio antes de preencher.

**Catálogo carrega tudo de uma vez.**
Filtros e ordenação rodam em memória sobre os ~5.700 jogos. Paginação no servidor seria
correta para um catálogo maior, mas aqui exigiria combinar filtro, ordenação e contagem em
SQL — e a ordenação por desconto depende de parse de preço no cliente.

**Cache em três camadas.**
Cache em memória no backend para `/games` e `/games/best-offers` (TTL 10 min); cache em
disco para a análise da crítica, escrito de forma atômica; cache em módulo no frontend para
`useBestGames` e `useBestOffers`, com dedupe de requisição em voo — assim a Home faz 2
requisições em vez de 4.

**`p-limit` nas chamadas à Steam.**
No máximo 4 requisições simultâneas. Disparar dezenas ao mesmo tempo parece ataque
automatizado e resulta em bloqueio por IP.

**DOMPurify em todo HTML de fonte externa.**
Descrições de jogo vêm com HTML da Steam e são renderizadas com
`dangerouslySetInnerHTML`. Todas passam por sanitização antes.

**Arquivo sem comentários.**
Convenção do projeto: código sem comentário de linha ou bloco. As diretivas de Tailwind
(`@reference`, `@apply`, `@theme`, `@import`) não são comentários e permanecem.

---

## Limitações conhecidas

Estas são limitações conscientes, não bugs esquecidos:

- **O status do pedido nunca sai de `pendente`.** O pedido é gravado quando o Mercado Pago
  aceita criar a order, não quando o pagamento é aprovado. A biblioteca lista os jogos
  comprados sem filtrar por status, então um pagamento não concluído também aparece.
- **Sem webhook.** Não há confirmação assíncrona de pagamento; o fluxo depende do redirect.
- **Sem `back_urls`.** O Mercado Pago bloqueia `localhost` e HTTP nas URLs de retorno, então
  o retorno ao site só existe depois do deploy em domínio próprio com HTTPS.
- **`STEAM_API_KEY` opcional.** Sem ela, as avaliações aparecem sem nome e sem avatar.

---

## Screenshots

_Adicionar aqui._ É o que se olha primeiro.

| Home          | Catálogo      | Página do jogo | Carrinho      |
| ------------- | ------------- | -------------- | ------------- |
| _a preencher_ | _a preencher_ | _a preencher_  | _a preencher_ |
