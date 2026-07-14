# Graph Report - DataToVideo  (2026-07-14)

## Corpus Check
- 149 files · ~91,471 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 734 nodes · 1178 edges · 65 communities (50 shown, 15 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 16 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0275dd36`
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
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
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
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 49|Community 49]]
- [[_COMMUNITY_Community 50|Community 50]]
- [[_COMMUNITY_Community 51|Community 51]]
- [[_COMMUNITY_Community 52|Community 52]]
- [[_COMMUNITY_Community 53|Community 53]]
- [[_COMMUNITY_Community 54|Community 54]]
- [[_COMMUNITY_Community 55|Community 55]]
- [[_COMMUNITY_Community 56|Community 56]]
- [[_COMMUNITY_Community 57|Community 57]]
- [[_COMMUNITY_Community 58|Community 58]]
- [[_COMMUNITY_Community 59|Community 59]]
- [[_COMMUNITY_Community 60|Community 60]]
- [[_COMMUNITY_Community 63|Community 63]]
- [[_COMMUNITY_Community 64|Community 64]]

## God Nodes (most connected - your core abstractions)
1. `cn()` - 50 edges
2. `auth` - 31 edges
3. `Template System` - 20 edges
4. `Architecture` - 17 edges
5. `compilerOptions` - 16 edges
6. `parseProjectFields()` - 15 edges
7. `FormState` - 13 edges
8. `UAT Deploy — step by step` - 12 edges
9. `uploadFile()` - 12 edges
10. `CreateProject()` - 10 edges

## Surprising Connections (you probably didn't know these)
- `Next.js Logo SVG` --conceptually_related_to--> `DataToVideo SaaS Platform`  [INFERRED]
  public/next.svg → product.md
- `Vercel Logo SVG` --conceptually_related_to--> `DataToVideo SaaS Platform`  [INFERRED]
  public/vercel.svg → product.md
- `PlaceholdersAndVanishInput()` --calls--> `cn()`  [EXTRACTED]
  components/ui/placeholders-and-vanish-input.tsx → lib/utils.ts
- `Toaster()` --calls--> `useTheme()`  [INFERRED]
  components/ui/sonner.tsx → app/remotion/shared/ThemeProvider.tsx
- `AnimatedGradientText()` --calls--> `cn()`  [EXTRACTED]
  components/magicui/animated-gradient-text.tsx → lib/utils.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Render Pipeline Participants** — concept_processes_pipeline, concept_remotion_lambda, concept_bullmq_queue, concept_s3_upload, concept_project_status_enum [EXTRACTED 1.00]
- **5 Remotion Templates** — concept_template_ranking, concept_template_leaderboard, concept_template_comparison, concept_template_bar_chart_race, concept_template_timeline [EXTRACTED 1.00]
- **3 MVP Themes** — concept_theme_default, concept_theme_light, concept_theme_neon [EXTRACTED 1.00]
- **Payment & Queue Flow** — concept_stripe_checkout_api, concept_stripe_webhook_api, concept_bullmq_queue, concept_project_status_enum [EXTRACTED 1.00]
- **Local Dev Infrastructure** — docker_compose_postgres, docker_compose_redis, concept_prisma_schema, concept_bullmq_queue [INFERRED 0.95]

## Communities (65 total, 15 thin omitted)

### Community 0 - "Theme System"
Cohesion: 0.22
Nodes (9): getTheme(), ThemeColors, THEMES, ThemeSlug, AspectRatioWrapper(), ThemeContext, ThemeProvider(), useTheme() (+1 more)

### Community 1 - "Architecture Concepts"
Cohesion: 0.05
Nodes (51): DataToVideo CLAUDE.md, Aspect Ratio (16:9 / 9:16), Better Auth, BullMQ Queue, GET /api/download/[projectId], No AI Generation Constraint, One Render = One Stripe Payment, Prisma DB Schema (+43 more)

### Community 2 - "Package Dependencies"
Cohesion: 0.04
Nodes (45): dependencies, @aws-sdk/client-s3, better-auth, bullmq, class-variance-authority, clsx, dodopayments, @dodopayments/better-auth (+37 more)

### Community 3 - "API Routes"
Cohesion: 0.08
Nodes (38): processes(), getBundle(), getDimensions(), QUALITY_DIMS, renderVideo(), pickThumbnailRows(), renderThumbnail(), resolveThumbnailCardColors() (+30 more)

### Community 4 - "Community 4"
Cohesion: 0.11
Nodes (7): { GET, POST }, auth, dodoClient, resend, Session, User, TERMINAL

### Community 5 - "Dev Tooling"
Cohesion: 0.17
Nodes (12): devDependencies, eslint, eslint-config-next, @eslint/eslintrc, tailwindcss, @tailwindcss/postcss, tw-animate-css, @types/ioredis (+4 more)

### Community 6 - "TypeScript Config"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 7 - "UI Components"
Cohesion: 0.14
Nodes (15): cn(), Beam(), CircleIcon(), Cover(), DropdownMenuCheckboxItem(), DropdownMenuContent(), DropdownMenuItem(), DropdownMenuLabel() (+7 more)

### Community 8 - "Component Aliases"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 9 - "Alert Dialog UI"
Cohesion: 0.13
Nodes (13): BaAccount, BaSession, Msg, AlertDialog(), AlertDialogAction(), AlertDialogCancel(), AlertDialogContent(), AlertDialogDescription() (+5 more)

### Community 10 - "Utility & Magic UI"
Cohesion: 0.12
Nodes (10): AnimatedGradientText(), AnimatedGradientTextProps, AnimatedShinyText(), AnimatedShinyTextProps, ShineBorder(), ShineBorderProps, TypingAnimation(), TypingAnimationProps (+2 more)

### Community 11 - "Dialog UI"
Cohesion: 0.24
Nodes (8): Dialog(), DialogClose(), DialogContent(), DialogDescription(), DialogFooter(), DialogHeader(), DialogOverlay(), DialogTitle()

### Community 12 - "Render Pipeline"
Cohesion: 0.12
Nodes (17): buildShadowFilter(), DEFAULT_TIMING, diamondPoints(), FONT_FAMILY_MAP, hexDarken(), hexPoints(), HexStat(), ImageMode (+9 more)

### Community 13 - "Cover & Sparkles UI"
Cohesion: 0.22
Nodes (9): scripts, build, dev, lint, postinstall, queue:clear, start, worker (+1 more)

### Community 14 - "Community 14"
Cohesion: 0.23
Nodes (3): COPY, Button(), Input()

### Community 15 - "Community 15"
Cohesion: 0.33
Nodes (3): CheckFilled(), CheckIcon(), LoadingState

### Community 16 - "Community 16"
Cohesion: 0.11
Nodes (14): metadata, plusJakartaSans, viewport, BUSY_STATUSES, RenderProgressFloater(), ThemeProvider(), ThemeToggle(), JobQueueContext (+6 more)

### Community 17 - "Community 17"
Cohesion: 0.40
Nodes (4): compat, __dirname, eslintConfig, __filename

### Community 18 - "Community 18"
Cohesion: 0.06
Nodes (19): Props, ACTIVE_STATUSES, DashboardPage(), greeting(), STATUS_BADGE, STATUS_LABEL, authClient, inputStyle (+11 more)

### Community 19 - "Community 19"
Cohesion: 0.09
Nodes (14): FAQ_SECTION, FAQS, FEATURES, FEATURES_SECTION, FINAL_CTA, HERO, HOW_IT_WORKS_SECTION, HOW_IT_WORKS_STEPS (+6 more)

### Community 20 - "Community 20"
Cohesion: 0.21
Nodes (13): Body, buildIntroOutroConfig(), buildStyleConfig(), buildThumbnailConfig(), INTRO_OUTRO_KEYS, json(), nullable(), num() (+5 more)

### Community 21 - "Community 21"
Cohesion: 0.50
Nodes (3): __dirname, outDir, templates

### Community 23 - "Community 23"
Cohesion: 0.33
Nodes (5): getTemplate(), TemplateSlug, POST(), POST(), POST()

### Community 39 - "Community 39"
Cohesion: 0.39
Nodes (9): badgeEnterTransform(), hexLighten(), IntroOutroGradient(), IntroOutroLogo(), IntroOutroMinimal(), IntroOutroSplit(), textEnterTransform(), TitleIntro() (+1 more)

### Community 46 - "Community 46"
Cohesion: 0.07
Nodes (34): Template, CARD_COLORS, CARD_LAYOUT_PALETTE, FormState, INTRO_OUTRO_ANIMATION_OPTIONS, INTRO_OUTRO_TEMPLATE_OPTIONS, INTRO_TEMPLATE_OPTIONS, LIB_EMOJIS (+26 more)

### Community 47 - "Community 47"
Cohesion: 0.16
Nodes (18): DEFAULT_PROPS, RemotionRoot(), calcCardEnterFrames(), calcStatsCardsDuration(), cardDoneDuration(), cardEnterFrame(), computeNaturalFrames(), computeStripBlur() (+10 more)

### Community 48 - "Community 48"
Cohesion: 0.29
Nodes (10): EditableRow, applyProjectToForm(), asRecord(), boolOr(), emptyRow(), hydrateRows(), INTRO_VALID_TEMPLATES, numOr() (+2 more)

### Community 49 - "Community 49"
Cohesion: 0.67
Nodes (3): ALLOWED_ORIGINS, GET(), isAllowedUrl()

### Community 51 - "Community 51"
Cohesion: 0.50
Nodes (3): name, private, version

### Community 52 - "Community 52"
Cohesion: 0.22
Nodes (5): createDodoCheckoutSession(), POST(), globalForPrisma, renderQueue, redisConnection

### Community 53 - "Community 53"
Cohesion: 0.15
Nodes (12): 1. Supabase (Postgres), 2. Upstash (Redis), 3. Cloudflare R2 (S3 storage), 4. VM (Alibaba Cloud ECS), 5. GitHub setup (secrets, once), 6. Deploy, 7. Reverse proxy + SSL — nginx + Cloudflare Origin Cert (once, on the VM), 8. Domain callbacks (+4 more)

### Community 54 - "Community 54"
Cohesion: 0.55
Nodes (11): base(), changeEmailHtml(), ctaButton(), divider(), escapeHtml(), fallbackLink(), heading(), magicLinkEmailHtml() (+3 more)

### Community 55 - "Community 55"
Cohesion: 0.16
Nodes (13): AdminLayout(), AuthUser, getSession(), requireAdmin(), requirePaidAccess(), requireSession(), TEMPLATES, NewProjectPage() (+5 more)

### Community 56 - "Community 56"
Cohesion: 0.31
Nodes (8): dodoHost(), DodoPayment, findGaps(), GET(), POST(), fulfillDodoPayment(), FulfillDodoPaymentInput, FulfillDodoPaymentResult

### Community 57 - "Community 57"
Cohesion: 0.20
Nodes (9): Functional requirements, Jobs to be done, Overview, Problem, Product — Spreadsheet to Video (MVP), Scope / roadmap, Success metrics, Target users (+1 more)

### Community 58 - "Community 58"
Cohesion: 0.33
Nodes (5): Commands, Critical Rules, DataToVideo, graphify (Knowledge Graph), Stack

### Community 63 - "Community 63"
Cohesion: 0.43
Nodes (4): GET(), ALLOWED_VIDEO_ORIGINS, GET(), isAllowedVideoUrl()

### Community 64 - "Community 64"
Cohesion: 0.33
Nodes (6): CreateProject(), emptyRow(), formatDuration(), isImageMediaUrl(), calcNaturalDurationSecs(), sampleRows()

## Knowledge Gaps
- **263 isolated node(s):** `Body`, `STYLE_KEYS`, `INTRO_OUTRO_KEYS`, `LIB_FLAGS`, `LIB_EMOJIS` (+258 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `UI Components` to `Alert Dialog UI`, `Utility & Magic UI`, `Dialog UI`, `Community 14`, `Community 15`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **Why does `auth` connect `Community 4` to `API Routes`, `Community 49`, `Community 18`, `Community 19`, `Community 20`, `Community 52`, `Community 23`, `Community 55`, `Community 56`, `Community 59`, `Community 63`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Why does `Button()` connect `Community 14` to `Alert Dialog UI`, `Community 18`, `Community 19`, `UI Components`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **What connects `Body`, `STYLE_KEYS`, `INTRO_OUTRO_KEYS` to the rest of the system?**
  _266 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Architecture Concepts` be split into smaller, more focused modules?**
  _Cohesion score 0.053109713487071976 - nodes in this community are weakly interconnected._
- **Should `Package Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._
- **Should `API Routes` be split into smaller, more focused modules?**
  _Cohesion score 0.07653061224489796 - nodes in this community are weakly interconnected._