type Body = Record<string, unknown>

const num = (v: unknown) => (typeof v === 'number' ? v : undefined)
const str = (v: unknown) => (typeof v === 'string' ? v : undefined)
const json = (v: unknown) => (v && typeof v === 'object' ? v : undefined)
const bool = (v: unknown) => (typeof v === 'boolean' ? v : undefined)

// Fields where the client sends an explicit `null` to mean "clear this" (e.g. music
// turned off). Absent from `body` -> undefined, so Prisma leaves the stored value
// untouched. Present -> coerced, falling back to null so an invalid value still clears
// the field rather than silently keeping stale data.
const nullable = <T,>(body: Body, key: string, coerce: (v: unknown) => T | undefined) =>
  key in body ? (coerce(body[key]) ?? null) : undefined

const STYLE_KEYS = [
  'cardStatBg', 'cardInfoBg', 'shapeShadow', 'shadowSize', 'shape3d',
  'cardPaddingTop', 'cardPaddingRight', 'cardPaddingBottom', 'cardPaddingLeft',
  'layoutMode', 'imageMode', 'showStat', 'showSublabel', 'showTitle', 'showDescription',
  'titlePosition', 'infoPaddingScale', 'minInfoHeight', 'descPaddingScale', 'minDescHeight',
  'titleSectionBg', 'descSectionBg', 'titleTextBg', 'descTextBg',
  'titleTextBgPaddingV', 'titleTextBgPaddingH', 'descTextBgPaddingV', 'descTextBgPaddingH',
  'shapeXOffset', 'shapeYOffset',
] as const

// Only build styleConfig when the caller actually sent style fields (e.g. a title-only
// rename shouldn't wipe it back to nulls).
function buildStyleConfig(body: Body) {
  if (!STYLE_KEYS.some(k => k in body)) return undefined
  return {
    cardStatBg: str(body.cardStatBg) ?? null,
    cardInfoBg: str(body.cardInfoBg) ?? null,
    shapeShadow: str(body.shapeShadow) ?? null,
    shadowSize: num(body.shadowSize) ?? null,
    shape3d: bool(body.shape3d) ?? null,
    cardPaddingTop: num(body.cardPaddingTop) ?? null,
    cardPaddingRight: num(body.cardPaddingRight) ?? null,
    cardPaddingBottom: num(body.cardPaddingBottom) ?? null,
    cardPaddingLeft: num(body.cardPaddingLeft) ?? null,
    layoutMode: str(body.layoutMode) ?? null,
    imageMode: str(body.imageMode) ?? null,
    showStat: bool(body.showStat) ?? null,
    showSublabel: bool(body.showSublabel) ?? null,
    showTitle: bool(body.showTitle) ?? null,
    showDescription: bool(body.showDescription) ?? null,
    titlePosition: str(body.titlePosition) ?? null,
    infoPaddingScale: num(body.infoPaddingScale) ?? null,
    minInfoHeight: num(body.minInfoHeight) ?? null,
    descPaddingScale: num(body.descPaddingScale) ?? null,
    minDescHeight: num(body.minDescHeight) ?? null,
    titleSectionBg: str(body.titleSectionBg) ?? null,
    descSectionBg: str(body.descSectionBg) ?? null,
    titleTextBg: str(body.titleTextBg) ?? null,
    descTextBg: str(body.descTextBg) ?? null,
    titleTextBgPaddingV: num(body.titleTextBgPaddingV) ?? null,
    titleTextBgPaddingH: num(body.titleTextBgPaddingH) ?? null,
    descTextBgPaddingV: num(body.descTextBgPaddingV) ?? null,
    descTextBgPaddingH: num(body.descTextBgPaddingH) ?? null,
    shapeXOffset: num(body.shapeXOffset) ?? null,
    shapeYOffset: num(body.shapeYOffset) ?? null,
  }
}

const INTRO_OUTRO_KEYS = [
  'introEnabled', 'introMode', 'introTemplate', 'introTitleText', 'introSubtitleText', 'introBackgroundColor', 'introDurationSecs', 'introMediaUrl', 'introLogoUrl',
  'introAnimation', 'introTitleColor', 'introSubtitleColor', 'introTitleSize', 'introSubtitleSize', 'introSpeedIndependent', 'introSpeedScale',
  'outroEnabled', 'outroMode', 'outroTemplate', 'outroTitleText', 'outroSubtitleText', 'outroBackgroundColor', 'outroDurationSecs', 'outroMediaUrl', 'outroLogoUrl',
  'outroAnimation', 'outroTitleColor', 'outroSubtitleColor', 'outroTitleSize', 'outroSubtitleSize', 'outroCardCount',
] as const

// Same additive-only idiom as buildStyleConfig above — only built when the caller
// actually sent intro/outro fields, so an unrelated patch never wipes it back to nulls.
function buildIntroOutroConfig(body: Body) {
  if (!INTRO_OUTRO_KEYS.some(k => k in body)) return undefined
  return {
    introEnabled: bool(body.introEnabled) ?? false,
    introMode: str(body.introMode) ?? 'text',
    introTemplate: str(body.introTemplate) ?? 'logo',
    introTitleText: str(body.introTitleText) ?? '',
    introSubtitleText: str(body.introSubtitleText) ?? '',
    introBackgroundColor: str(body.introBackgroundColor) ?? '#0a0a0a',
    introDurationSecs: num(body.introDurationSecs) ?? 3,
    introMediaUrl: nullable(body, 'introMediaUrl', str) ?? null,
    introLogoUrl: nullable(body, 'introLogoUrl', str) ?? null,
    introAnimation: str(body.introAnimation) ?? 'zoom',
    introTitleColor: str(body.introTitleColor) ?? '',
    introSubtitleColor: str(body.introSubtitleColor) ?? '',
    introTitleSize: num(body.introTitleSize) ?? 1,
    introSubtitleSize: num(body.introSubtitleSize) ?? 1,
    introSpeedIndependent: bool(body.introSpeedIndependent) ?? false,
    introSpeedScale: num(body.introSpeedScale) ?? 1,
    outroEnabled: bool(body.outroEnabled) ?? false,
    outroMode: str(body.outroMode) ?? 'text',
    outroTemplate: str(body.outroTemplate) ?? 'minimal',
    outroTitleText: str(body.outroTitleText) ?? '',
    outroSubtitleText: str(body.outroSubtitleText) ?? '',
    outroBackgroundColor: str(body.outroBackgroundColor) ?? '#0a0a0a',
    outroDurationSecs: num(body.outroDurationSecs) ?? 3,
    outroMediaUrl: nullable(body, 'outroMediaUrl', str) ?? null,
    outroLogoUrl: nullable(body, 'outroLogoUrl', str) ?? null,
    outroAnimation: str(body.outroAnimation) ?? 'zoom',
    outroTitleColor: str(body.outroTitleColor) ?? '',
    outroSubtitleColor: str(body.outroSubtitleColor) ?? '',
    outroTitleSize: num(body.outroTitleSize) ?? 1,
    outroSubtitleSize: num(body.outroSubtitleSize) ?? 1,
    outroCardCount: num(body.outroCardCount) ?? 4,
  }
}

// Standalone from styleConfig/animation/introOutro on purpose — thumbnail styling is its
// own thing, edited independently of (and never read by) the real video's own render.
function buildThumbnailConfig(body: Body) {
  if (!('thumbnailCardColors' in body) && !('thumbnailGlowIntensity' in body)) return undefined
  const raw = body.thumbnailCardColors
  const cardColors = Array.isArray(raw) ? raw.filter((c): c is string => typeof c === 'string') : []
  return { cardColors, glowIntensity: num(body.thumbnailGlowIntensity) ?? 0.5 }
}

// Single source of truth for every optional Project field. Used by both create (POST) and
// update (PATCH): a key missing from `body` resolves to `undefined`, which Prisma treats as
// "don't touch" on update and "use the schema default" on create — so one function covers
// both a full project creation and a partial autosave patch.
export function parseProjectFields(body: Body) {
  return {
    theme: str(body.theme),
    aspectRatio: str(body.aspectRatio),
    quality: str(body.quality),
    sheetData: json(body.sheetData),
    musicUrl: nullable(body, 'musicUrl', str),
    musicVolume: num(body.musicVolume),
    voiceoverUrl: nullable(body, 'voiceoverUrl', str),
    voiceoverVolume: num(body.voiceoverVolume),
    musicStartSec: nullable(body, 'musicStartSec', num),
    musicEndSec: nullable(body, 'musicEndSec', num),
    voiceoverStartSec: nullable(body, 'voiceoverStartSec', num),
    voiceoverEndSec: nullable(body, 'voiceoverEndSec', num),
    cardShape: str(body.cardShape),
    cardSize: num(body.cardSize),
    shapeAreaScale: num(body.shapeAreaScale),
    shapeScale: num(body.shapeScale),
    durationSecs: nullable(body, 'durationSecs', num),
    typography: json(body.typography),
    backgroundColor: nullable(body, 'backgroundColor', str),
    backgroundImage: nullable(body, 'backgroundImage', str),
    animation: json(body.animation),
    styleConfig: buildStyleConfig(body),
    introOutro: buildIntroOutroConfig(body),
    thumbnailConfig: buildThumbnailConfig(body),
  }
}
