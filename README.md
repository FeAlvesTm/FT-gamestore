# FT Gamestore

Loja de jogos full-stack que consome as APIs da Steam, SteamSpy e CheapShark,
com análise de recepção crítica enriquecida por IA.

## Stack

**Frontend:** React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router · Axios
**Backend:** Node.js · Express · TypeScript · Google Gemini API

## Como rodar

Pré-requisitos: Node.js 20+ e npm 10+.

```bash
npm install
cp backend/.env.example backend/.env    # e preencha a GEMINI_API_KEY
npm run dev
```

O frontend sobe em `http://localhost:5173` e a API em `http://localhost:4000`.

> A chave da API do Gemini é gratuita e pode ser gerada em
> https://aistudio.google.com/apikey

## Scripts

| Comando            | O que faz                                       |
| ------------------ | ----------------------------------------------- |
| `npm run dev`      | Sobe frontend e backend ao mesmo tempo          |
| `npm run build`    | Compila backend (`dist/`) e frontend (`dist/`)  |
| `npm start`        | Roda o backend compilado                        |
| `npm run catalogo -w backend` | Popula o banco: descobre jogos, busca preço em BRL e gênero |

### `catalogo`

Único script de carga do projeto. Três fases, cada uma pulando o que já está pronto:

1. **Descoberta** — SteamSpy, quais jogos existem (grava preço em USD, marcado como não sincronizado)
2. **Preço** — `IStoreBrowseService/GetItems` em lote, converte para BRL
3. **Gênero** — `appdetails`, 10 appids por request com pausa de 1,5s

```bash
cd backend && npm run catalogo          # roda só o que falta
cd backend && npm run catalogo -- --force   # refaz a descoberta
```

Rodar duas vezes não refaz nada. Se a fase 3 for bloqueada pela Steam, espere 2–4h e rode de novo — retoma de onde parou.

## Variáveis de ambiente

| Variável         | Arquivo         | Descrição                            |
| ---------------- | --------------- | ------------------------------------ |
| `GEMINI_API_KEY` | `backend/.env`  | Chave do Google AI Studio (obrigatória) |
| `PORT`           | `backend/.env`  | Porta da API (padrão: 4000)          |
| `VITE_API_URL`   | `frontend/.env` | URL da API consumida pelo navegador  |

## Endpoints

| Método | Rota                                | Descrição                                  |
| ------ | ----------------------------------- | ------------------------------------------ |
| GET    | `/games`                            | Jogos mais populares (SteamSpy)            |
| GET    | `/games/best-offers`                | Promoções ativas (CheapShark + validação)  |
| GET    | `/games/gamepage-details/:gameid`   | Detalhes completos de um jogo              |
| GET    | `/games/gamepage/critics-reviews/:gameId` | Análise da crítica (gerada por IA, com cache em disco) |

## Estrutura

```
backend/
  src/
    config/env.ts        # carrega e valida variáveis de ambiente
    controllers/         # regras de negócio e integração com APIs externas
    middlewares/         # tratamento centralizado de erros
    routes/              # definição das rotas
    server.ts            # ponto de entrada

frontend/
  src/
    components/          # componentes organizados por domínio (home, gamepage, about...)
    pages/               # composição das páginas
    services/            # cliente HTTP e tipos compartilhados
```

## Notas de arquitetura

- **Cache em memória (TTL 10 min)** em `/games` e `/games/best-offers` para
  evitar bloqueio por rate limit da Steam.
- **Fila de concorrência (`p-limit`, 4 simultâneas)** nas chamadas à Steam:
  15 requisições de uma vez parecem ataque automatizado e geram bloqueio de IP.
- **Cache em disco** das análises de crítica, escrito de forma atômica
  (arquivo temporário + `rename`) para não corromper sob concorrência.
- **Sanitização com DOMPurify** em todo HTML vindo de fonte externa antes de
  renderizar com `dangerouslySetInnerHTML`.

## Screenshots

<!-- Adicione imagens do projeto aqui. É o que um recrutador olha primeiro. -->

| Home | Página do jogo |
| ---- | -------------- |
| _em breve_ | _em breve_ |
