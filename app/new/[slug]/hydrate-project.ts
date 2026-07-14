import type { Project } from '@prisma/client'
import type { FormState, EditableRow } from './CreateProject'

const asRecord = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? v as Record<string, unknown> : {})
const numOr = (v: unknown, fallback: number) => (typeof v === 'number' ? v : fallback)
const strOr = (v: unknown, fallback: string) => (typeof v === 'string' ? v : fallback)
const boolOr = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback)
// The Intro panel only ever lets a user pick 'shuffle' (Fast Preview) or 'logo' — 'minimal'/
// 'split'/'gradient' are outro-only options. A project saved before that restriction (or
// from the old server-side 'minimal' fallback) can still have one of those stuck in its
// intro slot with no way to reach it from the UI to fix it — normalize it back to a valid
// intro choice on load instead of rendering an orphaned, unconfigurable template forever.
const INTRO_VALID_TEMPLATES = new Set(['shuffle', 'logo', 'highlights'])
const strOrValidIntroTemplate = (v: unknown, fallback: string) =>
  typeof v === 'string' && INTRO_VALID_TEMPLATES.has(v) ? v : fallback

// Overlays a saved Project onto a fresh FormState (the same defaults used for a brand-new
// draft) so resuming a draft and starting one from scratch build the exact same shape.
// Anything the project never set (typography/animation/styleConfig are Json, so absence is
// legitimate) falls back to the passed-in default rather than some hardcoded literal here —
// keeps this file from drifting out of sync with the defaults in CreateProject.tsx.
export function applyProjectToForm(defaults: FormState, project: Project): FormState {
  const typo = asRecord(project.typography)
  const anim = asRecord(project.animation)
  const style = asRecord(project.styleConfig)
  const introOutro = asRecord(project.introOutro)
  const thumbnailConfig = asRecord(project.thumbnailConfig)
  // typography only stores the derived `customFontFamily: "'Name', sans-serif"` string —
  // pull the original name back out so the "custom font" input shows what was typed.
  const customFontName = typeof typo.customFontFamily === 'string'
    ? typo.customFontFamily.match(/'([^']+)'/)?.[1] ?? ''
    : ''

  return {
    ...defaults,
    title: project.title,
    theme: project.theme,
    aspectRatio: project.aspectRatio as FormState['aspectRatio'],
    quality: project.quality as FormState['quality'],
    musicEnabled: project.musicUrl !== null,
    musicUrl: project.musicUrl,
    musicVolume: project.musicVolume,
    voiceoverEnabled: project.voiceoverUrl !== null,
    voiceoverUrl: project.voiceoverUrl,
    voiceoverVolume: project.voiceoverVolume,
    musicStartSec: project.musicStartSec,
    musicEndSec: project.musicEndSec,
    voiceoverStartSec: project.voiceoverStartSec,
    voiceoverEndSec: project.voiceoverEndSec,
    cardShape: strOr(project.cardShape, defaults.cardShape) as FormState['cardShape'],
    cardSize: project.cardSize,
    shapeAreaScale: project.shapeAreaScale,
    shapeScale: project.shapeScale,
    durationSecs: project.durationSecs,
    typoFontFamily: strOr(typo.fontFamily, defaults.typoFontFamily) as FormState['typoFontFamily'],
    typoCustomFontName: customFontName,
    typoStatColor: strOr(typo.statColor, defaults.typoStatColor),
    typoSublabelColor: strOr(typo.sublabelColor, defaults.typoSublabelColor),
    typoTitleColor: strOr(typo.titleColor, defaults.typoTitleColor),
    typoDescColor: strOr(typo.descriptionColor, defaults.typoDescColor),
    typoStatScale: numOr(typo.statFontScale, defaults.typoStatScale),
    typoSublabelScale: numOr(typo.sublabelFontScale, defaults.typoSublabelScale),
    typoTitleScale: numOr(typo.titleFontScale, defaults.typoTitleScale),
    typoDescScale: numOr(typo.descriptionFontScale, defaults.typoDescScale),
    typoStatWeight: numOr(typo.statFontWeight, defaults.typoStatWeight),
    typoSublabelWeight: numOr(typo.sublabelFontWeight, defaults.typoSublabelWeight),
    typoTitleWeight: numOr(typo.titleFontWeight, defaults.typoTitleWeight),
    typoDescWeight: numOr(typo.descriptionFontWeight, defaults.typoDescWeight),
    backgroundColor: strOr(project.backgroundColor, defaults.backgroundColor),
    cardStatBg: strOr(style.cardStatBg, defaults.cardStatBg),
    cardInfoBg: strOr(style.cardInfoBg, defaults.cardInfoBg),
    backgroundImage: project.backgroundImage,
    slideDirection: strOr(anim.slideDirection, defaults.slideDirection) as FormState['slideDirection'],
    countUp: boolOr(anim.countUp, defaults.countUp),
    bouncePreset: strOr(anim.bouncePreset, defaults.bouncePreset) as FormState['bouncePreset'],
    shapeAnim: strOr(anim.shapeAnim, defaults.shapeAnim) as FormState['shapeAnim'],
    staggerFrames: numOr(anim.staggerFrames, defaults.staggerFrames),
    animSpeed: numOr(anim.animSpeed, defaults.animSpeed),
    showIntro: boolOr(anim.showIntro, defaults.showIntro),
    sequential: boolOr(anim.sequential, defaults.sequential),
    countUpDurationSecs: typeof anim.countUpDuration === 'number' ? anim.countUpDuration : null,
    scrollSpeed: numOr(anim.scrollSpeed, defaults.scrollSpeed),
    pageTransition: strOr(anim.pageTransition, defaults.pageTransition) as FormState['pageTransition'],
    sizeByRecency: boolOr(anim.sizeByRecency, defaults.sizeByRecency),
    recencyShrinkAmount: numOr(anim.recencyShrinkAmount, defaults.recencyShrinkAmount),
    shapeShadow: strOr(style.shapeShadow, defaults.shapeShadow) as FormState['shapeShadow'],
    shadowSize: numOr(style.shadowSize, defaults.shadowSize),
    shape3d: boolOr(style.shape3d, defaults.shape3d),
    cardPaddingTop: numOr(style.cardPaddingTop, defaults.cardPaddingTop),
    cardPaddingRight: numOr(style.cardPaddingRight, defaults.cardPaddingRight),
    cardPaddingBottom: numOr(style.cardPaddingBottom, defaults.cardPaddingBottom),
    cardPaddingLeft: numOr(style.cardPaddingLeft, defaults.cardPaddingLeft),
    imageMode: strOr(style.imageMode, defaults.imageMode) as FormState['imageMode'],
    showStat: boolOr(style.showStat, defaults.showStat),
    showSublabel: boolOr(style.showSublabel, defaults.showSublabel),
    showTitle: boolOr(style.showTitle, defaults.showTitle),
    showDescription: boolOr(style.showDescription, defaults.showDescription),
    titlePosition: strOr(style.titlePosition, defaults.titlePosition) as FormState['titlePosition'],
    infoPaddingScale: numOr(style.infoPaddingScale, defaults.infoPaddingScale),
    minInfoHeight: numOr(style.minInfoHeight, defaults.minInfoHeight),
    descPaddingScale: numOr(style.descPaddingScale, defaults.descPaddingScale),
    minDescHeight: numOr(style.minDescHeight, defaults.minDescHeight),
    titleSectionBg: strOr(style.titleSectionBg, defaults.titleSectionBg),
    descSectionBg: strOr(style.descSectionBg, defaults.descSectionBg),
    titleTextBg: strOr(style.titleTextBg, defaults.titleTextBg),
    descTextBg: strOr(style.descTextBg, defaults.descTextBg),
    titleTextBgPaddingV: numOr(style.titleTextBgPaddingV, defaults.titleTextBgPaddingV),
    titleTextBgPaddingH: numOr(style.titleTextBgPaddingH, defaults.titleTextBgPaddingH),
    descTextBgPaddingV: numOr(style.descTextBgPaddingV, defaults.descTextBgPaddingV),
    descTextBgPaddingH: numOr(style.descTextBgPaddingH, defaults.descTextBgPaddingH),
    layoutMode: strOr(style.layoutMode, defaults.layoutMode) as FormState['layoutMode'],
    // introEnabled/outroEnabled are persisted as real booleans here (unlike musicEnabled
    // above, which is derived from musicUrl !== null) — a user can disable intro while
    // keeping their typed title text as a draft, so presence-of-value can't stand in.
    introEnabled: boolOr(introOutro.introEnabled, defaults.introEnabled),
    introMode: strOr(introOutro.introMode, defaults.introMode) as FormState['introMode'],
    introTemplate: strOrValidIntroTemplate(introOutro.introTemplate, defaults.introTemplate) as FormState['introTemplate'],
    introTitleText: strOr(introOutro.introTitleText, defaults.introTitleText),
    introSubtitleText: strOr(introOutro.introSubtitleText, defaults.introSubtitleText),
    introBackgroundColor: strOr(introOutro.introBackgroundColor, defaults.introBackgroundColor),
    introDurationSecs: numOr(introOutro.introDurationSecs, defaults.introDurationSecs),
    introMediaUrl: typeof introOutro.introMediaUrl === 'string' ? introOutro.introMediaUrl : null,
    introLogoUrl: typeof introOutro.introLogoUrl === 'string' ? introOutro.introLogoUrl : null,
    introAnimation: strOr(introOutro.introAnimation, defaults.introAnimation) as FormState['introAnimation'],
    introTitleColor: strOr(introOutro.introTitleColor, defaults.introTitleColor),
    introSubtitleColor: strOr(introOutro.introSubtitleColor, defaults.introSubtitleColor),
    introTitleSize: numOr(introOutro.introTitleSize, defaults.introTitleSize),
    introSubtitleSize: numOr(introOutro.introSubtitleSize, defaults.introSubtitleSize),
    introSpeedIndependent: boolOr(introOutro.introSpeedIndependent, defaults.introSpeedIndependent),
    introSpeedScale: numOr(introOutro.introSpeedScale, defaults.introSpeedScale),
    outroEnabled: boolOr(introOutro.outroEnabled, defaults.outroEnabled),
    outroMode: strOr(introOutro.outroMode, defaults.outroMode) as FormState['outroMode'],
    outroTemplate: strOr(introOutro.outroTemplate, defaults.outroTemplate) as FormState['outroTemplate'],
    outroTitleText: strOr(introOutro.outroTitleText, defaults.outroTitleText),
    outroSubtitleText: strOr(introOutro.outroSubtitleText, defaults.outroSubtitleText),
    outroBackgroundColor: strOr(introOutro.outroBackgroundColor, defaults.outroBackgroundColor),
    outroDurationSecs: numOr(introOutro.outroDurationSecs, defaults.outroDurationSecs),
    outroMediaUrl: typeof introOutro.outroMediaUrl === 'string' ? introOutro.outroMediaUrl : null,
    outroLogoUrl: typeof introOutro.outroLogoUrl === 'string' ? introOutro.outroLogoUrl : null,
    outroAnimation: strOr(introOutro.outroAnimation, defaults.outroAnimation) as FormState['outroAnimation'],
    outroTitleColor: strOr(introOutro.outroTitleColor, defaults.outroTitleColor),
    outroSubtitleColor: strOr(introOutro.outroSubtitleColor, defaults.outroSubtitleColor),
    outroTitleSize: numOr(introOutro.outroTitleSize, defaults.outroTitleSize),
    outroSubtitleSize: numOr(introOutro.outroSubtitleSize, defaults.outroSubtitleSize),
    outroCardCount: numOr(introOutro.outroCardCount, defaults.outroCardCount),
    thumbnailCardColors: Array.isArray(thumbnailConfig.cardColors)
      ? thumbnailConfig.cardColors.filter((c): c is string => typeof c === 'string')
      : defaults.thumbnailCardColors,
    thumbnailGlowIntensity: numOr(thumbnailConfig.glowIntensity, defaults.thumbnailGlowIntensity),
  }
}

const emptyRow = (): EditableRow => ({ stat: '', sublabel: '', title: '', description: '' })

// Reverses toSheetDataRow (in CreateProject.tsx): sheetData rows are already shaped like
// EditableRow minus its UI-only fields, so spreading them back in recovers per-row style
// overrides for free.
export function hydrateRows(
  project: Project, isStatsCards: boolean
): { editableRows: EditableRow[]; editableGenericRows: Record<string, string>[] | null } {
  const rows = Array.isArray(project.sheetData) ? project.sheetData as Record<string, unknown>[] : []

  if (!isStatsCards) {
    return {
      editableRows: [emptyRow()],
      editableGenericRows: rows.length > 0
        ? rows.map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, String(v ?? '')])))
        : null,
    }
  }

  return {
    editableRows: rows.length > 0
      ? rows.map(r => ({
          ...emptyRow(),
          ...(r as Partial<EditableRow>),
          ...(r.imageUrl ? { imagePreview: r.imageUrl as string } : {}),
        }))
      : [emptyRow()],
    editableGenericRows: null,
  }
}
