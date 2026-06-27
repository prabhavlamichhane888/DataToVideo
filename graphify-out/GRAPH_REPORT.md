# Graph Report - DataToVideo  (2026-06-27)

## Corpus Check
- 115 files · ~64,485 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 526 nodes · 730 edges · 46 communities (31 shown, 15 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 13 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `64a79a0a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Theme System|Theme System]]
- [[_COMMUNITY_Architecture Concepts|Architecture Concepts]]
- [[_COMMUNITY_Package Dependencies|Package Dependencies]]
- [[_COMMUNITY_API Routes|API Routes]]
- [[_COMMUNITY_Community 4|Community 4]]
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
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 40|Community 40]]
- [[_COMMUNITY_Community 41|Community 41]]
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 43|Community 43]]

## God Nodes (most connected - your core abstractions)
1. `cn()` - 50 edges
2. `auth` - 21 edges
3. `compilerOptions` - 16 edges
4. `Template System` - 14 edges
5. `FormState` - 9 edges
6. `scripts` - 9 edges
7. `Architecture Rules` - 9 edges
8. `Remotion Template Compositions` - 9 edges
9. `authClient` - 8 edges
10. `fillEndFn()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `Next.js Logo SVG` --conceptually_related_to--> `DataToVideo SaaS Platform`  [INFERRED]
  public/next.svg → product.md
- `Vercel Logo SVG` --conceptually_related_to--> `DataToVideo SaaS Platform`  [INFERRED]
  public/vercel.svg → product.md
- `Product Roadmap (V1/V2/V3)` --conceptually_related_to--> `MVP Scope`  [INFERRED]
  product.md → .claude/rules/scope.md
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

## Communities (46 total, 15 thin omitted)

### Community 0 - "Theme System"
Cohesion: 0.22
Nodes (9): getTheme(), ThemeColors, THEMES, ThemeSlug, AspectRatioWrapper(), ThemeContext, ThemeProvider(), useTheme() (+1 more)

### Community 1 - "Architecture Concepts"
Cohesion: 0.07
Nodes (42): DataToVideo CLAUDE.md, Aspect Ratio (16:9 / 9:16), Better Auth, BullMQ Queue, GET /api/download/[projectId], No AI Generation Constraint, One Render = One Stripe Payment, Prisma DB Schema (+34 more)

### Community 2 - "Package Dependencies"
Cohesion: 0.05
Nodes (37): dependencies, @aws-sdk/client-s3, better-auth, bullmq, class-variance-authority, clsx, framer-motion, @heroui/react (+29 more)

### Community 3 - "API Routes"
Cohesion: 0.08
Nodes (14): processes(), getBundle(), getDimensions(), QUALITY_DIMS, renderVideo(), getStripe(), POST(), globalForPrisma (+6 more)

### Community 4 - "Community 4"
Cohesion: 0.07
Nodes (19): { GET, POST }, FAQS, FEATURES, PAIN_POINTS, DashboardPage(), greeting(), STATUS_LABEL, STATUS_STYLES (+11 more)

### Community 5 - "Dev Tooling"
Cohesion: 0.08
Nodes (25): devDependencies, eslint, eslint-config-next, @eslint/eslintrc, tailwindcss, @tailwindcss/postcss, tsx, tw-animate-css (+17 more)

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
Cohesion: 0.06
Nodes (61): Template, DEFAULT_PROPS, RemotionRoot(), CARD_COLORS, CARD_LAYOUT_PALETTE, CreateProject(), EditableRow, emptyRow() (+53 more)

### Community 13 - "Cover & Sparkles UI"
Cohesion: 0.33
Nodes (5): Beam(), CircleIcon(), Cover(), ParticlesProps, SparklesCore()

### Community 14 - "Auth Client"
Cohesion: 0.27
Nodes (6): ForgotPasswordPage(), inputStyle, labelStyle, primaryBtnStyle(), authClient, inputStyle

### Community 15 - "Community 15"
Cohesion: 0.33
Nodes (3): CheckFilled(), CheckIcon(), LoadingState

### Community 16 - "Community 16"
Cohesion: 0.14
Nodes (7): metadata, plusJakartaSans, viewport, ActiveRender, RenderStatus, ThemeProvider(), ThemeToggle()

### Community 17 - "Community 17"
Cohesion: 0.40
Nodes (4): compat, __dirname, eslintConfig, __filename

### Community 18 - "Community 18"
Cohesion: 0.29
Nodes (4): Status, STATUS_LABELS, STEP_ORDER, TERMINAL

### Community 19 - "Community 19"
Cohesion: 0.50
Nodes (4): btnStyle, CARDS, fmt(), HeroPreview()

### Community 20 - "Community 20"
Cohesion: 0.20
Nodes (4): LOCAL_STORAGE, uploadFile(), ALLOWED_TYPES, ALLOWED_TYPES

### Community 21 - "Community 21"
Cohesion: 0.50
Nodes (3): __dirname, outDir, templates

### Community 37 - "Community 37"
Cohesion: 0.17
Nodes (7): AccountPage(), BaAccount, BaSession, inputStyle, labelStyle, Msg, primaryBtn()

### Community 38 - "Community 38"
Cohesion: 0.25
Nodes (5): inputStyle, labelStyle, primaryBtnStyle(), SignInPage(), socialBtnStyle

### Community 39 - "Community 39"
Cohesion: 0.48
Nodes (5): AdminLayout(), AuthUser, getSession(), requireAdmin(), requireSession()

### Community 40 - "Community 40"
Cohesion: 0.29
Nodes (3): inputStyle, labelStyle, socialBtnStyle

### Community 42 - "Community 42"
Cohesion: 0.40
Nodes (4): inputStyle, labelStyle, primaryBtnStyle(), ResetPasswordForm()

### Community 43 - "Community 43"
Cohesion: 0.40
Nodes (4): inputStyle, primaryBtn(), Step, TwoFactorSetupPage()

## Knowledge Gaps
- **197 isolated node(s):** `inputStyle`, `labelStyle`, `BaSession`, `BaAccount`, `Msg` (+192 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `auth` connect `Community 4` to `API Routes`, `Community 20`, `Community 39`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Why does `getTheme()` connect `Theme System` to `Render Pipeline`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Why does `cn()` connect `UI Components` to `Alert Dialog UI`, `Utility & Magic UI`, `Dialog UI`, `Cover & Sparkles UI`, `Community 15`, `Community 22`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **What connects `inputStyle`, `labelStyle`, `BaSession` to the rest of the system?**
  _200 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Architecture Concepts` be split into smaller, more focused modules?**
  _Cohesion score 0.07308970099667775 - nodes in this community are weakly interconnected._
- **Should `Package Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.05405405405405406 - nodes in this community are weakly interconnected._
- **Should `API Routes` be split into smaller, more focused modules?**
  _Cohesion score 0.07807807807807808 - nodes in this community are weakly interconnected._