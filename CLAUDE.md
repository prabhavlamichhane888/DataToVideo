# DataToVideo

Spreadsheet → animated infographic video SaaS. No AI generation — Remotion templates only.
See `product.md` for full product spec.

## Commands

```bash
npm run dev          # Next.js dev server
npm run worker:dev   # BullMQ worker (separate process — must run alongside dev)
npm run build        # production build
npx prisma migrate dev   # run migrations
npx prisma generate      # regenerate client after schema change
```

## Stack

Next.js 15 App Router · TypeScript · Tailwind · Prisma + PostgreSQL · Better Auth · BullMQ + Redis · Remotion Lambda · AWS S3 · Stripe

## Critical Rules

- **Auth is Better Auth**, not Clerk. No `@clerk/nextjs` anywhere. Session via `app/lib/auth.ts` + `app/lib/auth-client.ts`.
- **No AI calls.** No OpenAI, Replicate, ElevenLabs, AssemblyAI. Pipeline is: parse xlsx → validate → Remotion render → S3.
- **One render = one Stripe payment.** No credits system. Status enum: `DRAFT → AWAITING_PAYMENT → QUEUED → RENDERING → COMPLETED → FAILED`.
- Worker must run as separate process. Never inline `processes()` in Next.js request handlers.

@.claude/rules/architecture.md
@.claude/rules/templates.md
@.claude/rules/scope.md

## graphify (Knowledge Graph)

`graphify-out/graph.json` is the codebase knowledge graph. **Always query it before reading files** — it's 18x cheaper than reading the corpus.

```bash
# Query the graph instead of reading files
graphify query "how does the render pipeline work"
graphify query "what calls processes"
graphify explain "actions_render_rendervideo"
graphify path "lib_auth_client" "api_routes"

# After adding/modifying files, update incrementally (no full re-extract needed)
graphify --update .

# Rebuild from scratch (rare — only if graph is stale or corrupted)
# /graphify   (invoke the graphify skill)
```

**Practice:** Before answering any codebase question, check `graphify-out/graph.json` exists. If yes, run `graphify query`. If no, run `/graphify` to build it.

Git hook auto-rebuilds the graph after every `git commit` (code changes only, no LLM needed).
