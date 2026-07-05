# Graph Report - DataToVideo  (2026-07-05)

## Corpus Check
- 142 files · ~78,415 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 654 nodes · 1026 edges · 54 communities (38 shown, 16 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 13 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d16e7864`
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

## God Nodes (most connected - your core abstractions)
1. `cn()` - 50 edges
2. `auth` - 29 edges
3. `compilerOptions` - 16 edges
4. `parseProjectFields()` - 14 edges
5. `Template System` - 14 edges
6. `FormState` - 13 edges
7. `scripts` - 9 edges
8. `renderQueue` - 9 edges
9. `changeEmailHtml()` - 9 edges
10. `Button()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `Next.js Logo SVG` --conceptually_related_to--> `DataToVideo SaaS Platform`  [INFERRED]
  public/next.svg → product.md
- `Vercel Logo SVG` --conceptually_related_to--> `DataToVideo SaaS Platform`  [INFERRED]
  public/vercel.svg → product.md
- `DialogOverlay()` --calls--> `cn()`  [EXTRACTED]
  components/ui/dialog.tsx → lib/utils.ts
- `Product Roadmap (V1/V2/V3)` --conceptually_related_to--> `MVP Scope`  [INFERRED]
  product.md → .claude/rules/scope.md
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

## Communities (54 total, 16 thin omitted)

### Community 0 - "Theme System"
Cohesion: 0.22
Nodes (9): getTheme(), ThemeColors, THEMES, ThemeSlug, AspectRatioWrapper(), ThemeContext, ThemeProvider(), useTheme() (+1 more)

### Community 1 - "Architecture Concepts"
Cohesion: 0.08
Nodes (39): DataToVideo CLAUDE.md, Aspect Ratio (16:9 / 9:16), Better Auth, BullMQ Queue, GET /api/download/[projectId], No AI Generation Constraint, One Render = One Stripe Payment, Prisma DB Schema (+31 more)

### Community 2 - "Package Dependencies"
Cohesion: 0.05
Nodes (44): dependencies, @aws-sdk/client-s3, better-auth, bullmq, class-variance-authority, clsx, dodopayments, @dodopayments/better-auth (+36 more)

### Community 3 - "API Routes"
Cohesion: 0.09
Nodes (27): processes(), getBundle(), getDimensions(), QUALITY_DIMS, renderVideo(), globalForPrisma, getFileBuffer(), getLocalFileBuffer() (+19 more)

### Community 4 - "Community 4"
Cohesion: 0.09
Nodes (26): { GET, POST }, dodoHost(), DodoPayment, findGaps(), GET(), POST(), dodoClient, resend (+18 more)

### Community 5 - "Dev Tooling"
Cohesion: 0.15
Nodes (13): devDependencies, eslint, eslint-config-next, @eslint/eslintrc, tailwindcss, @tailwindcss/postcss, tsx, tw-animate-css (+5 more)

### Community 6 - "TypeScript Config"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 7 - "UI Components"
Cohesion: 0.18
Nodes (10): cn(), DropdownMenuCheckboxItem(), DropdownMenuContent(), DropdownMenuItem(), DropdownMenuLabel(), DropdownMenuRadioItem(), DropdownMenuSeparator(), DropdownMenuShortcut() (+2 more)

### Community 8 - "Component Aliases"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 9 - "Alert Dialog UI"
Cohesion: 0.12
Nodes (14): BaAccount, BaSession, Msg, AlertDialog(), AlertDialogAction(), AlertDialogCancel(), AlertDialogContent(), AlertDialogDescription() (+6 more)

### Community 11 - "Dialog UI"
Cohesion: 0.23
Nodes (8): Dialog(), DialogClose(), DialogContent(), DialogDescription(), DialogFooter(), DialogHeader(), DialogOverlay(), DialogTitle()

### Community 12 - "Render Pipeline"
Cohesion: 0.10
Nodes (25): buildShadowFilter(), cardDoneDuration(), cardEnterFrame(), computeStripBlur(), computeStripX(), DEFAULT_TIMING, diamondPoints(), fillEndFn() (+17 more)

### Community 13 - "Cover & Sparkles UI"
Cohesion: 0.18
Nodes (8): ShineBorder(), ShineBorderProps, Beam(), CircleIcon(), Cover(), PlaceholdersAndVanishInput(), ParticlesProps, SparklesCore()

### Community 14 - "Auth Client"
Cohesion: 0.29
Nodes (5): ACTIVE_STATUSES, DashboardPage(), greeting(), STATUS_BADGE, STATUS_LABEL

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
Cohesion: 0.05
Nodes (16): Props, authClient, inputStyle, labelStyle, primaryBtnStyle(), ResetPasswordForm(), COPY, COPY (+8 more)

### Community 19 - "Community 19"
Cohesion: 0.09
Nodes (14): FAQ_SECTION, FAQS, FEATURES, FEATURES_SECTION, FINAL_CTA, HERO, HOW_IT_WORKS_SECTION, HOW_IT_WORKS_STEPS (+6 more)

### Community 20 - "Community 20"
Cohesion: 0.08
Nodes (23): createDodoCheckoutSession(), POST(), auth, Body, buildIntroOutroConfig(), buildStyleConfig(), INTRO_OUTRO_KEYS, json() (+15 more)

### Community 21 - "Community 21"
Cohesion: 0.50
Nodes (3): __dirname, outDir, templates

### Community 23 - "Community 23"
Cohesion: 0.22
Nodes (9): scripts, build, dev, lint, postinstall, queue:clear, start, worker (+1 more)

### Community 39 - "Community 39"
Cohesion: 0.13
Nodes (17): AdminLayout(), NotFound(), AuthUser, getSession(), requireAdmin(), requirePaidAccess(), requireSession(), getTemplate() (+9 more)

### Community 46 - "Community 46"
Cohesion: 0.09
Nodes (28): Template, CARD_COLORS, CARD_LAYOUT_PALETTE, FormState, INTRO_OUTRO_ANIMATION_OPTIONS, INTRO_OUTRO_TEMPLATE_OPTIONS, LIB_EMOJIS, LIB_FLAGS (+20 more)

### Community 47 - "Community 47"
Cohesion: 0.20
Nodes (12): DEFAULT_PROPS, RemotionRoot(), CreateProject(), emptyRow(), calcCardEnterFrames(), calcNaturalDurationSecs(), calcStatsCardsDuration(), computeNaturalFrames() (+4 more)

### Community 48 - "Community 48"
Cohesion: 0.36
Nodes (8): EditableRow, applyProjectToForm(), asRecord(), boolOr(), emptyRow(), hydrateRows(), numOr(), strOr()

### Community 49 - "Community 49"
Cohesion: 0.39
Nodes (9): badgeEnterTransform(), hexLighten(), IntroOutroGradient(), IntroOutroLogo(), IntroOutroMinimal(), IntroOutroSplit(), textEnterTransform(), TitleIntro() (+1 more)

### Community 51 - "Community 51"
Cohesion: 0.50
Nodes (3): name, private, version

## Knowledge Gaps
- **221 isolated node(s):** `QUALITY_DIMS`, `TERMINAL`, `EXT_MAP`, `BUSY_STATUSES`, `JobQueueContextValue` (+216 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `UI Components` to `Alert Dialog UI`, `Utility & Magic UI`, `Dialog UI`, `Cover & Sparkles UI`, `Community 15`, `Community 18`, `Community 52`, `Community 53`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **Why does `auth` connect `Community 20` to `API Routes`, `Community 4`, `Community 39`, `Auth Client`, `Community 18`, `Community 19`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **Why does `Button()` connect `Alert Dialog UI` to `Community 18`, `Community 19`, `UI Components`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **What connects `QUALITY_DIMS`, `TERMINAL`, `EXT_MAP` to the rest of the system?**
  _224 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Architecture Concepts` be split into smaller, more focused modules?**
  _Cohesion score 0.07948717948717948 - nodes in this community are weakly interconnected._
- **Should `Package Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.045454545454545456 - nodes in this community are weakly interconnected._
- **Should `API Routes` be split into smaller, more focused modules?**
  _Cohesion score 0.08961593172119488 - nodes in this community are weakly interconnected._