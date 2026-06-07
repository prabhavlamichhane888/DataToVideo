# Graph Report - DataToVideo  (2026-06-06)

## Corpus Check
- 74 files · ~175,549 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 385 nodes · 508 edges · 34 communities (21 shown, 13 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 14 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `25237223`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Theme System|Theme System]]
- [[_COMMUNITY_Architecture Concepts|Architecture Concepts]]
- [[_COMMUNITY_Package Dependencies|Package Dependencies]]
- [[_COMMUNITY_API Routes|API Routes]]
- [[_COMMUNITY_Template Config|Template Config]]
- [[_COMMUNITY_Dev Tooling|Dev Tooling]]
- [[_COMMUNITY_TypeScript Config|TypeScript Config]]
- [[_COMMUNITY_UI Components|UI Components]]
- [[_COMMUNITY_Component Aliases|Component Aliases]]
- [[_COMMUNITY_Alert Dialog UI|Alert Dialog UI]]
- [[_COMMUNITY_Utility & Magic UI|Utility & Magic UI]]
- [[_COMMUNITY_Dialog UI|Dialog UI]]
- [[_COMMUNITY_Render Pipeline|Render Pipeline]]
- [[_COMMUNITY_Cover & Sparkles UI|Cover & Sparkles UI]]
- [[_COMMUNITY_Auth Client|Auth Client]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 30|Community 30]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]

## God Nodes (most connected - your core abstractions)
1. `cn()` - 50 edges
2. `compilerOptions` - 16 edges
3. `useTheme()` - 14 edges
4. `Template System` - 14 edges
5. `Architecture Rules` - 9 edges
6. `Remotion Template Compositions` - 9 edges
7. `scripts` - 8 edges
8. `Product Spec — Spreadsheet to Video` - 8 edges
9. `getTemplate()` - 7 edges
10. `ThemeProvider()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `Next.js Logo SVG` --conceptually_related_to--> `DataToVideo SaaS Platform`  [INFERRED]
  public/next.svg → product.md
- `Vercel Logo SVG` --conceptually_related_to--> `DataToVideo SaaS Platform`  [INFERRED]
  public/vercel.svg → product.md
- `Toaster()` --calls--> `useTheme()`  [INFERRED]
  components/ui/sonner.tsx → app/remotion/shared/ThemeProvider.tsx
- `AnimatedGradientText()` --calls--> `cn()`  [EXTRACTED]
  components/magicui/animated-gradient-text.tsx → lib/utils.ts
- `AnimatedShinyText()` --calls--> `cn()`  [EXTRACTED]
  components/magicui/animated-shiny-text.tsx → lib/utils.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Render Pipeline Participants** — concept_processes_pipeline, concept_remotion_lambda, concept_bullmq_queue, concept_s3_upload, concept_project_status_enum [EXTRACTED 1.00]
- **5 Remotion Templates** — concept_template_ranking, concept_template_leaderboard, concept_template_comparison, concept_template_bar_chart_race, concept_template_timeline [EXTRACTED 1.00]
- **3 MVP Themes** — concept_theme_default, concept_theme_light, concept_theme_neon [EXTRACTED 1.00]
- **Payment & Queue Flow** — concept_stripe_checkout_api, concept_stripe_webhook_api, concept_bullmq_queue, concept_project_status_enum [EXTRACTED 1.00]
- **Local Dev Infrastructure** — docker_compose_postgres, docker_compose_redis, concept_prisma_schema, concept_bullmq_queue [INFERRED 0.95]

## Communities (34 total, 13 thin omitted)

### Community 0 - "Theme System"
Cohesion: 0.08
Nodes (33): getTheme(), ThemeColors, THEMES, ThemeSlug, DEFAULT_PROPS, RemotionRoot(), AspectRatioWrapper(), ThemeContext (+25 more)

### Community 1 - "Architecture Concepts"
Cohesion: 0.08
Nodes (41): DataToVideo CLAUDE.md, Aspect Ratio (16:9 / 9:16), Better Auth, BullMQ Queue, GET /api/download/[projectId], No AI Generation Constraint, One Render = One Stripe Payment, Prisma DB Schema (+33 more)

### Community 2 - "Package Dependencies"
Cohesion: 0.06
Nodes (35): dependencies, @aws-sdk/client-s3, better-auth, bullmq, class-variance-authority, clsx, framer-motion, @heroui/react (+27 more)

### Community 3 - "API Routes"
Cohesion: 0.11
Nodes (9): processes(), getBundle(), renderVideo(), globalForPrisma, redisConnection, renderQueue, stripe, connection (+1 more)

### Community 4 - "Template Config"
Cohesion: 0.08
Nodes (20): { GET, POST }, STATUS_STYLES, auth, Session, User, getTemplate(), Template, TEMPLATES (+12 more)

### Community 5 - "Dev Tooling"
Cohesion: 0.08
Nodes (24): devDependencies, eslint, eslint-config-next, @eslint/eslintrc, tailwindcss, @tailwindcss/postcss, tsx, tw-animate-css (+16 more)

### Community 6 - "TypeScript Config"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 7 - "UI Components"
Cohesion: 0.16
Nodes (11): cn(), DropdownMenuCheckboxItem(), DropdownMenuContent(), DropdownMenuItem(), DropdownMenuLabel(), DropdownMenuRadioItem(), DropdownMenuSeparator(), DropdownMenuShortcut() (+3 more)

### Community 8 - "Component Aliases"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 9 - "Alert Dialog UI"
Cohesion: 0.17
Nodes (10): AlertDialogAction(), AlertDialogCancel(), AlertDialogContent(), AlertDialogDescription(), AlertDialogFooter(), AlertDialogHeader(), AlertDialogOverlay(), AlertDialogTitle() (+2 more)

### Community 10 - "Utility & Magic UI"
Cohesion: 0.17
Nodes (7): AnimatedGradientText(), AnimatedGradientTextProps, AnimatedShinyText(), AnimatedShinyTextProps, ShineBorder(), ShineBorderProps, Input()

### Community 11 - "Dialog UI"
Cohesion: 0.18
Nodes (6): DialogContent(), DialogDescription(), DialogFooter(), DialogHeader(), DialogOverlay(), DialogTitle()

### Community 12 - "Render Pipeline"
Cohesion: 0.23
Nodes (11): calcStatsCardsDuration(), computeStripX(), fillEnd(), hexLighten(), hexPoints(), HexStat(), resolveHexColor(), StatsCardRow (+3 more)

### Community 13 - "Cover & Sparkles UI"
Cohesion: 0.33
Nodes (5): Beam(), CircleIcon(), Cover(), ParticlesProps, SparklesCore()

### Community 15 - "Community 15"
Cohesion: 0.33
Nodes (3): CheckFilled(), CheckIcon(), LoadingState

### Community 16 - "Community 16"
Cohesion: 0.40
Nodes (3): jetbrainsMono, metadata, syne

### Community 17 - "Community 17"
Cohesion: 0.40
Nodes (4): compat, __dirname, eslintConfig, __filename

### Community 18 - "Community 18"
Cohesion: 0.40
Nodes (3): Status, STATUS_LABELS, STEP_ORDER

### Community 20 - "Community 20"
Cohesion: 0.29
Nodes (3): LOCAL_STORAGE, uploadFile(), ALLOWED_TYPES

### Community 21 - "Community 21"
Cohesion: 0.50
Nodes (3): __dirname, outDir, templates

## Knowledge Gaps
- **163 isolated node(s):** `ALLOWED_TYPES`, `TemplateSlug`, `Step`, `FormState`, `THEMES` (+158 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `UI Components` to `Alert Dialog UI`, `Utility & Magic UI`, `Dialog UI`, `Cover & Sparkles UI`, `Community 15`, `Community 22`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Why does `dependencies` connect `Package Dependencies` to `Dev Tooling`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **What connects `ALLOWED_TYPES`, `TemplateSlug`, `Step` to the rest of the system?**
  _167 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Theme System` be split into smaller, more focused modules?**
  _Cohesion score 0.07716701902748414 - nodes in this community are weakly interconnected._
- **Should `Architecture Concepts` be split into smaller, more focused modules?**
  _Cohesion score 0.07804878048780488 - nodes in this community are weakly interconnected._
- **Should `Package Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.05714285714285714 - nodes in this community are weakly interconnected._
- **Should `API Routes` be split into smaller, more focused modules?**
  _Cohesion score 0.11231884057971014 - nodes in this community are weakly interconnected._