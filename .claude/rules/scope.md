# MVP Scope

## Do Not Build (until MVP ships)

- Auth profiles / generation history beyond dashboard list
- Brand presets, saved themes
- Background music (post-MVP: default music per template + user upload + volume/fade controls)
- Pre-render preview before payment
- CSV upload (`.xlsx` only for MVP)
- Google Sheets / Wikipedia / public-dataset import
- AI sheet generation
- Auto icon/image retrieval
- Narration / voices
- Auto Shorts conversion
- Duplicate project
- Template marketplace
- Team collaboration
- Multi-platform publishing

## Implementation Order

1. Prisma schema migration (new `Project` model + `ProjectStatus` enum, drop `Video`)
2. Better Auth setup (`app/lib/auth.ts`, `app/lib/auth-client.ts`, auth API route)
3. `app/lib/templates.ts` — static template config
4. `app/lib/themes.ts` — theme palettes
5. `/api/validate-sheet` + xlsx parsing (`xlsx` package)
6. Remotion template compositions (all 5 in `app/remotion/templates/`)
7. Update `app/actions/render.ts` — pass template props
8. Rewrite `app/actions/processes.ts` — no AI, spreadsheet → render
9. Stripe flow — project-based (no credits)
10. UI pages: landing, `/templates`, `/new/[slug]`, status, dashboard, project detail
11. `public/templates/*.xlsx` — downloadable template files
12. Remove dead code and unused deps (`openai`, `replicate`, `elevenlabs`, `assemblyai`, `@clerk/nextjs`)
