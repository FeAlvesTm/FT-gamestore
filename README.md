# FT Gamestore

Loja de jogos digitais full-stack. Catálogo alimentado pelas APIs da Steam, SteamSpy e
CheapShark, autenticação com JWT em cookie `httpOnly`, carrinho por usuário e checkout
integrado ao Mercado Pago (Orders API), com reconciliação de status do pagamento.

**Demo:** https://ft-gamestore-w2x4.onrender.com

---

## Stack

**Frontend**
React 19 · TypeScript 6 · Vite 8 · Tailwind CSS v4 · React Router 8 · Axios
Base UI (shadcn) · lucide-react · hls.js · swiper · DOMPurify · GSAP

**Backend**
Node.js · Express 4 · TypeScript 5 · PostgreSQL (`pg`) · JWT · bcrypt
Google Gemini (`@google/genai`) · `ulid` · p-limit

**Monorepo** com npm workspaces: `frontend/` e `backend/` compartilham um único
`node_modules` na raiz.

---

## Funcionalidades

### Loja

- **Home** em 6 seções: destaque da semana, jogos em destaque, categorias, ofertas da
  semana, banner promocional e benefícios.
- **Catálogo** com busca, filtro por tag, filtro por faixa de preço, 5 modos de ordenação
  e paginação. Os 2.796 jogos do banco são carregados em blocos paralelos e filtrados
  em memória.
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
- Edição de nome e e-mail, e troca de senha com confirmação da senha atual.

### Carrinho

- Só para usuário logado.
- Persistido em `localStorage` com **chave por usuário** (`FTGamestore:CarrinhoDoUsuario<id>`),
  então trocar de conta isola o carrinho.
- Drawer lateral + badge no Header (desktop; no mobile o carrinho fica no menu).
- Jogo já comprado aparece como **"Na biblioteca"** e o botão de compra fica desabilitado.

### Checkout

- `POST /orders/createOrder` recebe **apenas os appids**. O servidor resolve nome e preço
  consultando a tabela `games` — valor enviado pelo cliente é ignorado.
- Cria uma order na **API de Orders do Mercado Pago** (`processing_mode: manual`) e
  devolve `checkout_url`.
- `config.online` envia `success_url`, `failure_url` e `pending_url`, todas com o código
  do pedido na query string, além de `auto_return: approved`.
- Ao voltar do Mercado Pago, a página `/checkout/retorno` chama
  `GET /orders/status/:codigo`, que consulta o MP e atualiza o status no banco.
- A biblioteca só lista jogos de pedidos com `status = 'pago'`.
- O `MP_ACCESS_TOKEN` fica apenas no backend.

### Responsividade

- Header com menu hambúrguer no mobile, mantendo o atalho para a conta fora do menu.
- Catálogo, cards, carrinho, área do cliente e página do jogo com breakpoints próprios.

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

A tabela de cache de críticas é criada à parte:

```sql
CREATE TABLE critics_cache (
  appid         INTEGER PRIMARY KEY,
  dados         JSONB NOT NULL,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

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
| `FRONTEND_URL`    | sim         | base das URLs de retorno do checkout                      |
| `STEAM_API_KEY`   | não         | sem ela, as avaliações vêm sem nome e sem avatar do autor |
| `GEMINI_MODEL`    | não         | modelo do Gemini (padrão `gemini-3.5-flash-lite`)         |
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

> O checkout exige URLs de retorno públicas: o Mercado Pago rejeita `localhost`.
> Para testar o fluxo completo, rode com a API publicada (ver seção Deploy).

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

| Método | Rota                                      | Descrição                                                   |
| ------ | ----------------------------------------- | ----------------------------------------------------------- |
| GET    | `/games`                                  | jogos populares (SteamSpy + `appdetails`), cache de 10 min  |
| GET    | `/games/best-offers`                      | promoções ativas (CheapShark + validação na Steam)          |
| GET    | `/games/catalog`                          | catálogo paginado, lido do PostgreSQL (`page`, `limit`)     |
| GET    | `/games/gamepage-details/:gameid`         | detalhes completos de um jogo                               |
| GET    | `/games/gamepage/critics-reviews/:gameId` | análise da crítica via Gemini, com cache em `critics_cache` |
| GET    | `/games/reviews/:gameid`                  | avaliações de jogadores da Steam                            |

### Autenticação — `/auth`

| Método | Rota             | Descrição                                   |
| ------ | ---------------- | ------------------------------------------- |
| POST   | `/auth/signup`   | cria a conta, já devolve o cookie de sessão |
| POST   | `/auth/login`    | autentica e devolve o cookie de sessão      |
| GET    | `/auth/me`       | usuário da sessão (`requireAuth`)           |
| PATCH  | `/auth/me`       | atualiza nome e e-mail, reemite o cookie    |
| PATCH  | `/auth/password` | troca a senha, exigindo a senha atual       |
| POST   | `/auth/logout`   | limpa o cookie                              |

### Pedidos — `/orders` (todas exigem sessão)

| Método | Rota                     | Descrição                                     |
| ------ | ------------------------ | --------------------------------------------- |
| POST   | `/orders/createOrder`    | cria a order no Mercado Pago e grava o pedido |
| GET    | `/orders/status/:codigo` | consulta o Mercado Pago e atualiza o status   |
| GET    | `/orders/userOrders`     | pedidos do usuário                            |
| GET    | `/orders/library`        | jogos comprados com pedido pago               |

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
│       │   ├── authController.ts      login, cadastro, sessão, perfil, senha
│       │   ├── catalogController.ts   listagem paginada do banco
│       │   ├── gamesController.ts     home, página do jogo, ofertas
│       │   ├── criticsReviewsController.ts   análise por IA com cache no banco
│       │   ├── ordersController.ts    checkout, status, pedidos, biblioteca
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
        ├── pages/                     composição das telas (inclui checkout/retorno)
        ├── services/                  cliente HTTP e tipos compartilhados
        ├── App.tsx                    rotas
        └── main.tsx                   providers e entrypoint
```

### Rotas do frontend

| Rota                      | Página                  | Protegida |
| ------------------------- | ----------------------- | --------- |
| `/`                       | Home                    | não       |
| `/catalog`                | Catálogo                | não       |
| `/games/gamepage/:gameid` | Página do jogo          | não       |
| `/about`                  | Sobre                   | não       |
| `/login` / `/register`    | Autenticação            | não       |
| `/account`                | Área do cliente         | **sim**   |
| `/cart`                   | Carrinho                | **sim**   |
| `/checkout/retorno`       | Retorno do Mercado Pago | **sim**   |
| `*`                       | 404                     | não       |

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

**O servidor é a fonte de verdade do preço.**
`POST /orders/createOrder` aceita apenas `{ items: [{ id }] }`. O servidor valida o appid,
consulta `games` e usa o `price_cents` do banco para montar o `unit_price` enviado ao
Mercado Pago e o valor gravado em `order_items`. Nenhum campo monetário do cliente é lido.

**Status do pagamento reconciliado sob demanda.**
`status` começa em `pendente`. Ao voltar do checkout, o front chama
`GET /orders/status/:codigo`, que consulta `GET /v1/orders/{mp_order_id}` e mapeia
`processed → pago`, falhas → `recusado`, o resto → `pendente`. Como a consulta só percorre
pedidos pendentes, um pedido já resolvido não volta a ser consultado.

**Catálogo carrega tudo de uma vez.**
Filtros e ordenação rodam em memória sobre os 2.796 jogos. Paginação no servidor seria
correta para um catálogo maior, mas aqui exigiria combinar filtro, ordenação e contagem em
SQL — e a ordenação por desconto depende de parse de preço no cliente.
Custo aceito: **47 requisições** ao abrir `/catalog`.

**Cache em camadas.**
Cache em memória no backend para `/games` e `/games/best-offers` (TTL 10 min); cache em
tabela `critics_cache` no PostgreSQL para a análise da crítica; cache em módulo no frontend
para `useBestGames`, `useBestOffers` e `useBiblioteca`, com dedupe de requisição em voo —
assim a Home faz 2 requisições em vez de 4.

**Cache de IA no banco, não em disco.**
O filesystem do Render é efêmero: some a cada deploy e a cada reinício. A primeira versão
gravava as críticas em JSON no disco, o que fazia o cache nascer vazio em produção e
estourar a cota gratuita do Gemini. A tabela `critics_cache` sobrevive a deploy e é
compartilhada entre instâncias.

**`responseSchema` + validação de contrato na IA.**
A chamada ao Gemini usa `responseMimeType: "application/json"` e um `responseSchema` com os
campos esperados. A resposta passa por validação por campo antes de ir para o banco, e o
texto é limpo de markdown residual. O modelo vem de `GEMINI_MODEL`, para trocar sem deploy
quando a cota muda.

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

## Deploy

Três serviços, todos em plano gratuito:

| Serviço  | Tipo                                                   | Região    |
| -------- | ------------------------------------------------------ | --------- |
| Frontend | Static Site — https://ft-gamestore-w2x4.onrender.com   | global    |
| Backend  | Web Service (Node) — https://ft-gamestore.onrender.com | Ohio      |
| Banco    | Neon PostgreSQL                                        | us-east-2 |

### Proxy `/api`

`onrender.com` está na Public Suffix List. Para o navegador, `app.onrender.com` e
`api.onrender.com` são **sites diferentes** — o cookie de sessão emitido pelo backend seria
bloqueado como third-party, mesmo com `SameSite=None; Secure`.

Solução: o Static Site reescreve `/api/*` para o backend. O navegador só conversa com um
host, o cookie passa a ser first-party e o CORS deixa de existir.

| Source   | Destination                           | Action  |
| -------- | ------------------------------------- | ------- |
| `/api/*` | `https://ft-gamestore.onrender.com/*` | Rewrite |
| `/*`     | `/index.html`                         | Rewrite |

A ordem importa: `/api/*` precisa vir antes de `/*`, senão o rewrite da SPA captura as
chamadas de API.

No Static Site, `VITE_API_URL=/api`. No backend, `FRONTEND_URL` aponta para o domínio do
frontend.

---

## Limitações conhecidas

- **Sem webhook de pagamento.** A confirmação depende de o usuário voltar ao site. PIX e
  boleto, que confirmam minutos depois do redirect, ficam `pendente` até uma nova consulta
  — e a biblioteca não libera o jogo antes disso.
- **Cold start.** O plano gratuito do Render hiberna o backend após 15 minutos sem tráfego;
  a primeira requisição leva cerca de 1 minuto e pode exceder o timeout de 15s do axios.
  Recarregar a página resolve.
- **Catálogo filtra no cliente.** Abrir `/catalog` dispara 47 requisições (blocos de 6
  páginas de 60 jogos). Adequado para 2.796 jogos; acima disso exigiria filtro e paginação
  no servidor.
- **A entrega do produto não existe.** O pedido pago libera o jogo na biblioteca do usuário,
  mas não há integração com distribuidora para emissão de chave. É uma demonstração do fluxo
  de compra, não uma loja operacional.
- **`STEAM_API_KEY` opcional.** Sem ela, as avaliações aparecem sem nome e sem avatar.

---

## Screenshots

Capturas em `docs/`.

Home 

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Home.png

Featured games

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Featured%20games.png

Best Offers

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Best%20Offers.png

Promotional game banner

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Promotional%20game%20banner.png

Footer

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Footer.png

About page 

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/About%20page%20.png

Stats and values

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Stats%20and%20values.png

Store team

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Store%20team.png

About footer

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/About%20footer.png

Cart

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Cart.png

Catalog

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Catalog.png

Account general

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Account%20general.png

Game library

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Game%20library.png

Orders

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Orders.png

Cart page

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Cart%20page.png

Mercado pago checkout

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Mercado%20pago%20checkout.png

Game page

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Game%20page.png

Gamepage description

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Gamepage%20description.png

Gamepage critics

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Gamepage%20critics.png

Gamepage offers

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Gamepage%20offers.png

Gamepage reviews

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Gamepage%20reviews.png

Gamepage footer

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Gamepage%20footer.png

Login

https://github.com/FeAlvesTm/FT-gamestore/blob/7a34861f24b51295c588fa5e4f9cd746f013bcf4/docs/Login.png
