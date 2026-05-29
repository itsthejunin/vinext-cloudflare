# vinext-cloudflare-starter: Guia para Agentes de IA

## Visão Geral

Aplicação vinext (Next.js API surface sobre Vite) + Cloudflare Workers + Alchemy IaC.

**Stack:** vinext, @cloudflare/vite-plugin, @vitejs/plugin-rsc, Alchemy, Tailwind CSS v3, Bun.

## Padrão Obrigatório: Validação de Formulários Robustas

Para todos os novos formulários, **DEVE-SE** usar o padrão robusto com `react-hook-form`, `zod` e os componentes de UI em `@/components/ui/form`.

### Benefícios
- **Validação síncrona/asíncrona** com feedback imediato por campo.
- **Tipagem estática** automática via Zod inferência.
- **Acessibilidade (A11y)** nativa com ARIA attributes.
- **Manutenibilidade** centralizada em esquemas reutilizáveis.

### Exemplo de Implementação

```tsx
const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const form = useForm<z.infer<typeof schema>>({
  resolver: zodResolver(schema),
});

// ... no JSX
<Form {...form}>
  <form onSubmit={form.handleSubmit(onSubmit)}>
    <FormField
      control={form.control}
      name="email"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Email</FormLabel>
          <FormControl>
            <Input {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
    <Button type="submit">Enviar</Button>
  </form>
</Form>
```

### Schemas Compartilhados

Sempre que possível, defina o esquema em `lib/schemas/*.ts` para que possa ser usado tanto no frontend quanto nas API routes (backend) para validação consistente.

## Padrão Obrigatório: `cloudflare:workers` Dinâmico

`import { env } from "cloudflare:workers"` **estático não funciona** em RSC server components com `@cloudflare/vite-plugin`. O módulo é resolvido antes do workerd prover as bindings.

**Sempre usar dynamic import com try/catch:**

```tsx
// ✅ Server Component
async function getEnv() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env ?? null;
  } catch { return null; }
}
```

```ts
// ✅ API Route
async function cf() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env ?? null;
  } catch { return null; }
}
```

```ts
// ✅ Server Action
"use server";
export async function minhaAction() {
  const mod = await import("cloudflare:workers");
  const env = (mod as any).env ?? {};
}
```

## Cloudflare Explorer API (Dev Local)

Com `vp dev` rodando, uma API local de gerenciamento está disponível em:

```
http://localhost:5173/cdn-cgi/explorer/api
```

Use para listar/inspecionar recursos locais sem passar pelas rotas da aplicação:

- `GET /cdn-cgi/explorer/api` — schema OpenAPI
- `GET /cdn-cgi/explorer/api/d1/database` — D1 databases
- `GET /cdn-cgi/explorer/api/kv/namespace` — KV namespaces
- `GET /cdn-cgi/explorer/api/r2/bucket` — R2 buckets

## Estrutura

```
app/
  page.tsx              # Dashboard (server component, sem bindings)
  dashboard-stats.tsx   # Stats (client component → server action)
  layout.tsx            # Root layout (Tailwind globals.css)
  d1/page.tsx           # Lista posts (client → API)
  d1/[id]/page.tsx      # Detalhe post (server component, dynamic import)
  kv/page.tsx           # Cache viewer (client → API)
  r2/page.tsx           # File manager (client → API)
  ai/page.tsx           # AI playground (client → API)
  workflows/page.tsx    # Workflow jobs (client → API)
  api/posts/            # API routes (D1 + Queue)
  api/posts/[id]/       # API routes (D1 + KV)
  api/cache/            # API routes (KV)
  api/upload/           # API routes (R2)
  api/ai/               # API routes (Workers AI)
  api/workflows/        # API routes (D1 + Workflow)
worker/index.ts         # Worker entry (WorkflowEntrypoint, fetch, queue)
alchemy.run.ts          # IaC declaration
wrangler.jsonc          # Local dev bindings
lib/actions.ts          # Server actions
```

## Bindings

| Onde | Uso |
|---|---|
| `wrangler.jsonc` | Local dev (lido por @cloudflare/vite-plugin) |
| `alchemy.run.ts` | Deploy (cria recursos reais) |

Manter os dois sincronizados.

## Comandos

| Comando | Descrição |
|---|---|
| `bun run dev` | Kill + clean + `vp dev` |
| `bun run dev:fresh` | Kill + wipe total + `vp dev` |
| `bun run dev:db:migrate` | Rodar migrations D1 local |
| `bun run dev:infra` | `alchemy dev` (infra real) |
| `bun run build` | `vp build` |
| `bun run deploy` | Build + `alchemy deploy` |
| `bun run dev:help` | Listar todos comandos |

## Gotchas

- **NUNCA** usar `import { env } from "cloudflare:workers"` estático em server components ou API routes. Sempre dynamic import.
- Rodar `bun run dev:db:migrate` após `bun run dev:fresh` para criar tabelas D1.
- Bindings são request-scoped — não guardar `env` em variáveis module-level.
- `ai` binding faz chamada remota mesmo em dev local (warning esperado).
