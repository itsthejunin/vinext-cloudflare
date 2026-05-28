# vinext-cloudflare-starter

**Content Hub — Cloudflare full-stack boilerplate com vinext, Alchemy e Tailwind CSS.**

Dashboard interativo que demonstra **7 serviços Cloudflare** integrados em uma aplicação App Router na edge:

| Serviço | Uso |
|---|---|
| **D1 Database** | Posts, metadados, queries SQL |
| **KV** | Cache na edge, sessões, rate limiting |
| **R2** | Upload e armazenamento de arquivos |
| **Workers AI** | Sumarização, tags, chat (LLaMA) |
| **Queue** | Processamento assíncrono de posts |
| **Workflow** | Pipeline durável (AI summary → tags → cache → D1) |
| **Images** | Otimização de imagens via Cloudflare Images |

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | [vinext](https://vinext.dev/) — Next.js API surface sobre Vite |
| Runtime | [Cloudflare Workers](https://workers.cloudflare.com/) (edge) |
| Vite Plugin | [@cloudflare/vite-plugin](https://github.com/cloudflare/vite-plugin-cloudflare) |
| RSC | [@vitejs/plugin-rsc](https://github.com/vitejs/vite-plugin-react/tree/main/packages/plugin-rsc) |
| IaC / Dev / Deploy | [Alchemy](https://alchemy.run/) |
| Estilos | Tailwind CSS v3.4.17 + PostCSS + Autoprefixer |
| PM | [Bun](https://bun.sh/) |
| Toolchain | Vite+ 0.1.17 (Vite 8, Rolldown, Oxlint, Oxfmt) |

## Estrutura

```
.
├── alchemy.run.ts              # IaC: D1, KV, R2, Queue, AI, Workflow
├── .env                        # ALCHEMY_PASSWORD
├── vite.config.ts              # Vite + vinext + alchemy + cloudflare
├── wrangler.jsonc              # Worker config (ASSETS, IMAGES)
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
├── package.json
│
├── app/                        # App Router (server components + API)
│   ├── layout.tsx              # Layout raiz
│   ├── globals.css             # Tailwind directives
│   ├── page.tsx                # Dashboard com stats de todos os serviços
│   │
│   ├── d1/
│   │   ├── page.tsx            # CRUD de posts (D1)
│   │   └── [id]/page.tsx       # Post + AI summary
│   ├── kv/
│   │   └── page.tsx            # Cache viewer (KV)
│   ├── r2/
│   │   └── page.tsx            # File manager (R2)
│   ├── ai/
│   │   └── page.tsx            # AI playground (Workers AI)
│   ├── workflows/
│   │   └── page.tsx            # Pipeline status (Queue + Workflow)
│   │
│   └── api/
│       ├── posts/
│       │   ├── route.ts        # GET (list) POST (create)
│       │   └── [id]/route.ts   # GET PUT DELETE
│       ├── cache/route.ts      # GET (list) DELETE (invalidate)
│       ├── upload/
│       │   ├── route.ts        # POST (upload) GET (list) DELETE
│       │   └── [key]/route.ts  # GET (serve file)
│       ├── ai/route.ts         # POST (summarize, tags, chat)
│       └── workflows/route.ts  # GET (list) POST (trigger)
│
├── worker/
│   ├── index.ts                # Worker entry + ContentProcessor Workflow + Queue handler
│   └── ... (image opt, delegação vinext)
│
├── migrations/
│   └── 001_create_tables.sql   # D1 schema (posts, ai_metadata)
│
├── middleware.ts               # Headers + matcher
├── instrumentation.ts          # register() + onRequestError()
├── pages/index.tsx             # Pages Router compat
│
└── types/
    └── env.d.ts                # Tipos Auto-generated (Alchemy)
```

## Pipeline de processamento

```
Criar post (D1 insert)
      │
      ▼
Queue (process-post)
      │
      ▼
Workflow: ContentProcessor
      │
      ├── Step 1: Generate AI summary  (Workers AI)
      ├── Step 2: Suggest tags         (Workers AI)
      ├── Step 3: Cache in KV          (TTL 5min)
      └── Step 4: Update D1 metadata
              │
              ▼
      Post disponível com AI enrichments
```

## Quick start

### Pré-requisitos

- [Bun](https://bun.sh/) >= 1.3
- Conta [Cloudflare](https://dash.cloudflare.com/sign-up) (gratuita)

### 1. Instalar

```sh
bun install
```

### 2. Configurar Alchemy

```sh
bun alchemy configure   # Enter para "default"
bun alchemy login       # OAuth Cloudflare via browser
```

Edite `.env` e troque `change-me` por uma senha segura:

```
ALCHEMY_PASSWORD=your-secure-password
```

### 3. Dev

```sh
bun run dev              # Alchemy dev (recomendado)
# ou
bun run dev:vp           # Vite+ direto
```

### 4. Deploy

```sh
bun run deploy           # Build + deploy Cloudflare Workers
```

### 5. Destruir

```sh
bun run destroy          # Remove todos os recursos
```

## Scripts

| Comando | Descrição |
|---|---|
| `bun run dev` | Dev server (Alchemy) |
| `bun run dev:vp` | Dev server (Vite+ direto) |
| `bun run build` | Build produção |
| `bun run deploy` | Build + deploy |
| `bun run destroy` | Remove recursos |
| `bun run preview` | Preview local |

## Funcionalidades

### D1 Database
- Posts CRUD com SQL
- Trigger automático de AI pipeline via Queue
- Cache em KV com fallback para D1

### KV Cache
- Cache de posts na edge (TTL configurável)
- Invalidação por chave ou prefixo
- Dashboard com status de cada chave

### R2 Bucket
- Upload de arquivos via formulário
- Suporte a imagens com preview
- Serve arquivos diretamente da edge

### Workers AI
- Sumarização de texto (LLaMA 3.1)
- Sugestão de tags
- Chat livre
- Pipeline automático na criação de posts

### Queue + Workflow
- Processamento assíncrono via fila
- Workflow durável com 4 steps
- Status tracking no dashboard
- Re-tentativas automáticas

## Vite config

```ts
plugins: [
  vinext(),           # Next.js API surface
  alchemy(),          # Alchemy dev infra
  cloudflare({...}),  # Workers integration (RSC + SSR)
]
```

## Alchemy (IaC)

O `alchemy.run.ts` gerencia toda a infraestrutura:

```ts
const db = await D1Database("content-db", {
  migrationsDir: "./migrations",
});
const cache = await KVNamespace("cache", { title: "..." });
const uploads = await R2Bucket("uploads", { name: "..." });
const taskQueue = await Queue("task-queue");
const ai = Ai();
const workflow = Workflow("content-processor", {
  className: "ContentProcessor",
});

await Vite("content-hub", {
  entrypoint: "./worker/index.ts",
  bindings: { DB, CACHE, UPLOADS, TASK_QUEUE, AI, CONTENT_WORKFLOW },
  eventSources: [{ queue: taskQueue }],
});
```

## Bindings

Acesse bindings em **qualquer server component** via `cloudflare:workers`:

```ts
import { env } from "cloudflare:workers";

export default async function Page() {
  const posts = await env.DB.prepare("SELECT * FROM posts").all();
  const cached = await env.CACHE.get("post:1", "json");
  const file = await env.UPLOADS.get("image.png");
  const ai = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {...});
  await env.TASK_QUEUE.send({ type: "process-post", payload: { postId: 1 } });
  const wf = await env.CONTENT_WORKFLOW.create({ postId: 1 });
  // ...
}
```

## Deploy manual (wrangler)

```sh
bun run build
bunx wrangler deploy
```

## Licença

MIT
