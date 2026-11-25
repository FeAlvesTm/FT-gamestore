# FT Gamestore — pendências para continuar

> **Criado em 2026-11-24.** Estado do projeto no fim da sessão. Ordenado por prioridade.
> Contexto completo das decisões fica em `felipe/decisoes.md`.

---

## 1. Webhook do Mercado Pago + status do pedido ← prioridade máxima

### O problema

`status` nunca sai de `'pendente'`. Em `ordersController.ts`, o `INSERT` não passa a coluna `status`, então a tabela aplica o `DEFAULT 'pendente'` e fica assim para sempre.

Consequência: o pedido é gravado quando o MP **aceita criar a order**, não quando o pagamento é aprovado. A aba Biblioteca mostra jogo de pedido que talvez nunca tenha sido pago.

### Arquitetura decidida: duas rotas, não uma

| Rota | Quem chama | Função |
|---|---|---|
| `POST /orders/webhook` | Mercado Pago | confirmação oficial, assíncrona |
| `GET /orders/status/:codigo` | frontend, no retorno | consulta o MP na hora e faz o `UPDATE` |

A segunda é a rede de segurança: não depende do webhook chegar.

### Por que as duas

O backend no Render free **dorme após 15 min sem tráfego**. Webhook chegando com o serviço dormindo: o MP tem timeout curto e considera a entrega falha. Pode perder a confirmação. A consulta sob demanda não depende disso.

### O que falta fazer

1. `back_urls` no `createOrder` — hoje ausente, então o usuário paga e fica na tela do MP sem voltar
2. `GET /orders/status/:codigo` — consulta `v1/orders/{mp_order_id}` e faz `UPDATE orders SET status = ...`
3. Página de retorno no frontend (`/checkout/sucesso`, `/falha`, `/pendente`) que chama a rota 2
4. `POST /orders/webhook` + validação de assinatura
5. `getLibrary` com filtro `WHERE o.status = 'pago'` — **só depois** que existir caminho que escreva `'pago'`, senão a biblioteca fica vazia
6. Registrar a URL do webhook no painel do MP

### ⚠️ Antes de escrever código

**Abrir a referência atual da Orders API.** Nesta sessão houve 4 afirmações erradas sobre schema do MP por inferir de snippet de busca: `localhost` em `back_urls`, `currency_id` em `items`, `unit_measure`, `total_amount` dentro de `items`. O MP recusou cada uma com `property_type` / `unsupported_properties`.

Não escrever de memória: nome do campo de notificação, formato do header de assinatura, endpoint de consulta.

---

## 2. ~~Erro 500 na seção de críticas~~ — RESOLVIDO em 2026-11-24

### Diagnóstico final (fechado por log)

Local funcionava, deploy dava 500. O log provou três coisas de uma vez:

```
code: 429
quotaDimensions: {"model": "gemini-3.8-flash"}
quotaValue: "20"
```

- a API key era válida (429, não 401/403)
- o modelo existia (estava sendo contado na cota dele)
- o `responseSchema` era aceito

**Causa real:** o cache de arquivo (`src/data/critics-reviews/critics-cache.json`) não existia em produção (`.gitignore` + `tsc` não copia `.json` + `import.meta.dirname` apontava para `dist/`). Em local, todo jogo testado estava em cache → nunca chamava o Gemini → parecia funcionar. No deploy, cache vazio → todo jogo chamava o Gemini → estourou o teto de **20 RPD** do `gemini-3.8-flash`.

### O que foi feito

1. **Cache no Postgres** — tabela `critics_cache (appid INTEGER PK, dados JSONB, criado_em, atualizado_em)`. Sobrevive a deploy e a reinício.
2. **Modelo por variável de ambiente** — `GEMINI_MODEL` (padrão `gemini-3.5-flash-lite`, 500 RPD free tier).
3. **`responseMimeType: "application/json"` + `responseSchema`** — o modelo não devolve prosa nem cercas ``` em volta.
4. **`ehCriticaValida` valida cada review** — rejeita cache antigo de formato incompatível.
5. **`limparTexto`** — remove `#`, `**`, listas e colapsa quebras (o modelo enfiava markdown dentro do campo de texto).
6. **Parse defensivo com log do trecho** — erro do modelo deixa de virar 500 opaco.

### Bug do rótulo "Positivo"

O schema declarava `rotulo: { type: "string" }` — texto livre. Os valores "Consenso / Pontos fortes / Críticas" existiam só em prosa no prompt, e o Flash-Lite inventou `"Positivo"`. Corrigido trocando o campo por `veiculo` + `nota`, com semântica própria no schema. O campo `rotulo` não existe mais.

### Formato final

```json
{
  "topCriticScore": 94,
  "recommendPercent": 98,
  "reviews": [
    { "veiculo": "IGN", "nota": "10/10", "texto": "..." }
  ]
}
```

### Decisão de atribuição

O Felipe pediu o formato com `by <jornalista>`. Implementei **sem nome de pessoa** — só o veículo. Atribuir frase inventada a jornalista identificado é fabricação de citação de pessoa real; num portfólio público há risco concreto. O disclaimer "Resumo gerado por IA" continua no rodapé da seção.

### Uso observado (2026-11-24)

`gemini-3.5-flash-lite`: 21 de 500 RPD, 724 de 250K TPM. Cabe ~480 jogos no primeiro dia;
depois a cota deixa de importar porque o cache serve do banco.

### Pendência de qualidade

O texto gerado sai **sem acentuação** ("versao", "definicao", "graficos"). O modelo pequeno não preserva acentos em português com temperatura 0.2. Ainda não corrigido.

---

## 3. Troca de senha

O campo "Senha" em `/account` continua `disabled`.

Fazer direito exige fluxo próprio:

```
PATCH /auth/password
  → recebe senha atual + nova
  → bcrypt.compare com a atual
  → bcrypt.hash da nova, mínimo 8 caracteres
  → UPDATE users SET password_hash = ...
```

**Decisão pendente:** campo "senha atual" no mesmo formulário, ou seção separada.

---

## 4. Biblioteca — dois ajustes de uma linha cada

**a) Não mostra o nome do jogo.** O CSS já tem `.jogoNome` pronto (`truncate px-3 py-2 font-montserrat`), mas o `Account.tsx` só renderiza o `<img>`.

**b) `.jogoCapa` sem `object-cover`.** Está:

```css
.jogoCapa {
  @apply w-full rounded bg-[#272C37];
  aspect-ratio: 1.5 / 1;
}
```

Sem `object-cover`, a imagem distorce se não for exatamente 1.5:1.

---

## 5. Play button do trailer

**Verificar antes de mexer.** Em `Gamepage.tsx` o botão já está **dentro** do `GameBanner`, que é `fixed` — e elemento `fixed` cria containing block para filhos `absolute`. Então `top-1/2 left-1/2` deve centralizar no banner corretamente.

Se estiver torto na tela, o ajuste é outro. Não reescrever sem olhar.

---

## 6. `trailerUrl` com índice suspeito

`gamesController.ts`, `getGameById`:

```ts
trailerUrl: data.movies?.[1]?.hls_h264 ?? "",
```

Índice **1**, não 0. Se o jogo tiver só um vídeo, sai `""` — e o `Gamepage` só renderiza o play button `if (game.trailerUrl)`. Isso pode explicar "às vezes não tem play button".

---

## 7. Validação de contrato na borda

`api.get<T>()` é afirmação, não garantia. Se a API devolver HTML (proxy mal configurado, rewrite errado), `data` vira string, `status` fica `"pronto"`, e a árvore React quebra com `e.slice(...).map is not a function` — erro que não menciona a API em lugar nenhum.

Proteção em `getBestGames`, `getBestOffers`, `getCatalogGames`:

```ts
const { data } = await api.get<GameSummary[]>("/games");
if (!Array.isArray(data)) throw new Error("resposta inesperada de /games");
return data;
```

---

## 8. Cold start do Render

Backend free dorme após 15 min, acorda em ~1 min. `api.ts` tem `timeout: 15_000`. Primeira visita depois do sono mostra "Não foi possível carregar".

| Opção | Custo |
|---|---|
| A — `timeout: 70_000` | 1 linha, mas 1ª visita fica 1 min carregando |
| B — cron gratuito pingando `/` a cada 10 min | zero, 750h/mês cobrem 744h |
| C — Starter US$ 7/mês | sem sleep |

Recomendação: **A + B**.

---

## 9. `db/schema.sql` sem foreign keys

`orders.user_id` e `order_items.order_id` não têm `REFERENCES`. Dá para apagar usuário e deixar pedidos órfãos.

```sql
ALTER TABLE public.orders
  ADD CONSTRAINT orders_user_fk FOREIGN KEY (user_id)
  REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE public.order_items
  ADD CONSTRAINT order_items_order_fk FOREIGN KEY (order_id)
  REFERENCES public.orders(id) ON DELETE CASCADE;
```

---

## 10. Higiene / documentação

| Item | Estado |
|---|---|
| `mapa.md` | diz `erros-recorrentes.md` v2; o disco tem **v6** |
| `README.md` raiz | desatualizado: não menciona o proxy `/api`, o webhook pendente nem o cold start |
| `frontend/README.md` | ainda é o template do Vite — confunde quem abre o repo |
| `FRONTEND_URL` no backend | irrelevante agora (o proxy elimina CORS), pode remover |
| `PromotionalGameSection2` | hardcoded (id 2322010, preço fixo) — decisão: deixar assim |

---

## 11. Opcional (não bloqueia nada)

- **Zod** para validar entrada no backend — hoje é validação manual
- **Testes** — valiosos só em regra de negócio: `filtrarJogos`, `precoNumerico`, `codigoPedido`

---

## Estado do deploy (funcionando)

| Serviço | Type | URL |
|---|---|---|
| `FT-gamestore` | Static | `https://ft-gamestore-w2x4.onrender.com` |
| `FT-gamestore-api` | Node (Ohio) | `https://ft-gamestore.onrender.com` |

Banco de produção: **Neon** (`us-east-2`). Banco local: `localhost:5432/ft-gamestore`.

**Os dois bancos NÃO sincronizam.** Testar em `localhost` grava no local; testar no Render grava no Neon.

### Configuração do proxy (funcionando — não mexer)

```
Environment (Static Site):
VITE_API_URL = /api

Redirects/Rewrites (Static Site) — ORDEM IMPORTA:
1  /api/*  →  https://ft-gamestore.onrender.com/*   Rewrite
2  /*      →  /index.html                            Rewrite
```

O proxy faz o cookie ser **first-party**, eliminando o bloqueio da Public Suffix List e o CORS. `onrender.com` é public suffix: sem proxy, os dois subdomínios são sites diferentes.

**Pendente de verificar:** o cookie sobrevive ao F5 em `/account`? Teste nunca confirmado.
