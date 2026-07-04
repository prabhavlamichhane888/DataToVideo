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
  'cardStatBg', 'cardInfoBg', 'shapeShadow', 'shadowSize',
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
  }
}
