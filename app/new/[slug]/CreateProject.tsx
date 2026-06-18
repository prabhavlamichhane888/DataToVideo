'use client'

import React, { useState, useRef, useCallback, useEffect } from 'react'
import Link from 'next/link'
import { Player, PlayerRef } from '@remotion/player'
import {
  StatsCards,
  calcStatsCardsDuration,
  calcNaturalDurationSecs,
  calcCardEnterFrames,
  DEFAULT_TYPOGRAPHY,
  DEFAULT_ANIMATION,
} from '@/app/remotion/templates/StatsCards'
import type { CardShape, FontFamily, TypographyConfig, SlideDirection, BouncePreset, ShapeAnimation, AnimationConfig, ShapeShadow } from '@/app/remotion/templates/StatsCards'
import type { Template } from '@/app/lib/templates'

interface Props { template: Template }
type Quality = '720p' | '1080p' | '1440p' | '4K'
type Panel = 'data' | 'style' | 'layout' | 'audio' | 'typography' | 'animation'

interface FormState {
  title: string
  theme: string
  aspectRatio: '16:9' | '9:16'
  quality: Quality
  file: File | null
  parsedRows: Record<string, unknown>[] | null
  errors: Record<string, string> | null
  musicEnabled: boolean
  musicUrl: string | null
  musicVolume: number
  cardShape: CardShape
  cardSize: number
  shapeAreaScale: number
  shapeScale: number
  durationSecs: number | null
  typoFontFamily: FontFamily
  typoCustomFontName: string
  typoStatColor: string
  typoSublabelColor: string
  typoTitleColor: string
  typoDescColor: string
  typoStatScale: number
  typoSublabelScale: number
  typoTitleScale: number
  typoDescScale: number
  backgroundColor: string
  cardStatBg: string
  cardInfoBg: string
  backgroundImage: string | null
  slideDirection: SlideDirection
  countUp: boolean
  bouncePreset: BouncePreset
  shapeAnim: ShapeAnimation
  staggerFrames: number
  animSpeed: number
  showIntro: boolean
  sequential: boolean
  countUpDurationSecs: number | null
  shapeShadow: ShapeShadow
  shadowSize: number
  cardPaddingTop: number
  cardPaddingRight: number
  cardPaddingBottom: number
  cardPaddingLeft: number
  styleTarget: 'all' | number
}

type EditableRow = {
  stat: string; sublabel: string; title: string; description: string
  imageUrl?: string; imagePreview?: string; imageUploading?: boolean
  // per-card style overrides
  shadow?: ShapeShadow
  shadowSize?: number
  shape?: CardShape
  accentColor?: string
  statBg?: string
  infoBg?: string
}

const CARD_COLORS = [
  { hex: '#8b2020', label: 'Burgundy' },
  { hex: '#c0392b', label: 'Crimson' },
  { hex: '#1a3a6b', label: 'Navy' },
  { hex: '#1a4a2a', label: 'Forest' },
  { hex: '#4a1a6b', label: 'Violet' },
  { hex: '#5a4000', label: 'Gold' },
]

const THEMES = [
  { id: 'default' as const, label: 'Default', bg: 'var(--dtv-bg)', accent: 'var(--dtv-cyan)' },
  { id: 'light' as const, label: 'Light', bg: '#f4f6fa', accent: '#0066cc' },
  { id: 'neon' as const, label: 'Neon', bg: '#030508', accent: '#00ff88' },
]

const PRICE = 5.00
const emptyRow = (): EditableRow => ({ stat: '', sublabel: '', title: '', description: '' })

export function CreateProject({ template }: Props) {
  const isStatsCards = template.slug === 'stats-cards'
  const accentColor = template.accentColor

  const [activePanel, setActivePanel] = useState<Panel | null>('data')
  const [form, setForm] = useState<FormState>({
    title: '',
    theme: isStatsCards ? '#8b2020' : 'default',
    aspectRatio: '16:9',
    quality: '1080p',
    file: null,
    parsedRows: null,
    errors: null,
    musicEnabled: true,
    musicUrl: null,
    musicVolume: 0.5,
    cardShape: 'hex',
    cardSize: 1.0,
    shapeAreaScale: 1.0,
    shapeScale: 1.0,
    durationSecs: null,
    typoFontFamily: DEFAULT_TYPOGRAPHY.fontFamily,
    typoCustomFontName: '',
    typoStatColor: DEFAULT_TYPOGRAPHY.statColor,
    typoSublabelColor: DEFAULT_TYPOGRAPHY.sublabelColor,
    typoTitleColor: DEFAULT_TYPOGRAPHY.titleColor,
    typoDescColor: DEFAULT_TYPOGRAPHY.descriptionColor,
    typoStatScale: DEFAULT_TYPOGRAPHY.statFontScale,
    typoSublabelScale: DEFAULT_TYPOGRAPHY.sublabelFontScale,
    typoTitleScale: DEFAULT_TYPOGRAPHY.titleFontScale,
    typoDescScale: DEFAULT_TYPOGRAPHY.descriptionFontScale,
    backgroundColor: '#050505',
    cardStatBg: '#141414',
    cardInfoBg: '#111111',
    backgroundImage: null,
    slideDirection: DEFAULT_ANIMATION.slideDirection,
    countUp: DEFAULT_ANIMATION.countUp,
    bouncePreset: DEFAULT_ANIMATION.bouncePreset,
    shapeAnim: DEFAULT_ANIMATION.shapeAnim,
    staggerFrames: DEFAULT_ANIMATION.staggerFrames,
    animSpeed: DEFAULT_ANIMATION.animSpeed,
    showIntro: DEFAULT_ANIMATION.showIntro,
    sequential: DEFAULT_ANIMATION.sequential,
    countUpDurationSecs: null,
    shapeShadow: 'md' as ShapeShadow,
    shadowSize: 1.0,
    cardPaddingTop: 0,
    cardPaddingRight: 0,
    cardPaddingBottom: 0,
    cardPaddingLeft: 0,
    styleTarget: 'all' as const,
  })

  const defaultRows: EditableRow[] = 'defaultRows' in template
    ? ([...(template.defaultRows as unknown as { stat: string; sublabel: string; title: string; description: string }[])]).map(r => ({ ...emptyRow(), ...r }))
    : [emptyRow()]
  const [editableRows, setEditableRows] = useState<EditableRow[]>(defaultRows)
  const [editableGenericRows, setEditableGenericRows] = useState<Record<string, string>[] | null>(null)
  const [rowsHistory, setRowsHistory] = useState<EditableRow[][]>([])
  const [rowsRedoStack, setRowsRedoStack] = useState<EditableRow[][]>([])
  const skipHistoryRef = useRef(false)
  const prevRowsRef = useRef(editableRows)
  const isFirstRowsRenderRef = useRef(true)
  const [canvasZoom, setCanvasZoom] = useState(1)
  const [hoveredRow, setHoveredRow] = useState<number | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [showPayModal, setShowPayModal] = useState(false)
  const [isPaying, setIsPaying] = useState(false)
  const [payError, setPayError] = useState<string | null>(null)
  const [musicUploading, setMusicUploading] = useState(false)
  const [musicFileName, setMusicFileName] = useState<string | null>(null)
  const [bgImageUploading, setBgImageUploading] = useState(false)
  const [bgImageFileName, setBgImageFileName] = useState<string | null>(null)
  const [currentFrame, setCurrentFrame] = useState(0)
  const [selectedRow, setSelectedRow] = useState<number | null>(null)
  const [dataView, setDataView] = useState<'list' | 'table'>('list')
  const [expandCell, setExpandCell] = useState<
    { kind: 'tpl'; row: number; field: 'stat' | 'sublabel' | 'title' | 'description'; label: string }
    | { kind: 'generic'; row: number; col: string }
    | { kind: 'image'; row: number }
    | null
  >(null)

  const playerRef = useRef<PlayerRef>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const musicFileInputRef = useRef<HTMLInputElement>(null)
  const bgImageInputRef = useRef<HTMLInputElement>(null)
  const cardImageInputRefs = useRef<Record<number, HTMLInputElement | null>>({})
  const timelineRef = useRef<HTMLDivElement>(null)
  const [timelineDragging, setTimelineDragging] = useState(false)
  const [panelWidth, setPanelWidth] = useState(340)
  const [panelResizing, setPanelResizing] = useState(false)
  const [showVideoInfo, setShowVideoInfo] = useState(true)
  const [canvasH, setCanvasH] = useState<number | null>(null)
  const [canvasResizing, setCanvasResizing] = useState(false)
  const canvasResizeStartRef = useRef<{ y: number; h: number } | null>(null)
  const canvasContainerRef = useRef<HTMLDivElement>(null)
  const [canvasFitSize, setCanvasFitSize] = useState<{ w: number; h: number } | null>(null)
  const togglePanel = useCallback((p: Panel) => setActivePanel(cur => cur === p ? null : p), [])

  const togglePreview = useCallback((e?: React.MouseEvent) => {
    if (isPreviewPlaying) { playerRef.current?.pause(); setIsPreviewPlaying(false) }
    else { playerRef.current?.play(e); setIsPreviewPlaying(true) }
  }, [isPreviewPlaying])

  const addRow = useCallback(() => {
    if (editableRows.length >= template.rowCap) return
    setEditableRows(rows => [...rows, emptyRow()])
  }, [editableRows.length, template.rowCap])

  const setRowImageUrl = useCallback((index: number, url: string) => {
    setEditableRows(rows => rows.map((r, i) => i === index ? { ...r, imageUrl: url || undefined, imagePreview: url || undefined, imageUploading: false } : r))
  }, [])

  const updateRow = useCallback((index: number, field: 'stat' | 'sublabel' | 'title' | 'description', value: string) => {
    setEditableRows(rows => rows.map((r, i) => i === index ? { ...r, [field]: value } : r))
  }, [])

  const removeRow = useCallback((index: number) => {
    setEditableRows(rows => { const u = rows.filter((_, i) => i !== index); return u.length === 0 ? [emptyRow()] : u })
  }, [])

  const updateGenericRow = useCallback((rowIndex: number, col: string, value: string) => {
    setEditableGenericRows(rows => rows ? rows.map((r, i) => i === rowIndex ? { ...r, [col]: value } : r) : rows)
  }, [])

  const handleExcelUpload = useCallback(async (file: File) => {
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      setForm(f => ({ ...f, errors: { file: 'Upload a .xlsx file' } })); return
    }
    setForm(f => ({ ...f, file, errors: null, parsedRows: null }))
    const fd = new FormData(); fd.append('file', file); fd.append('slug', template.slug)
    const res = await fetch('/api/validate-sheet', { method: 'POST', body: fd })
    const data = await res.json()
    if (!data.valid) {
      setForm(f => ({ ...f, errors: { file: data.errors?.join(' · ') ?? 'Invalid file' }, parsedRows: null }))
    } else {
      setForm(f => ({ ...f, errors: null, parsedRows: data.rows }))
      if (isStatsCards) {
        setEditableRows((data.rows as Record<string, unknown>[]).map(r => ({ ...emptyRow(), stat: String(r.stat ?? ''), sublabel: String(r.sublabel ?? ''), title: String(r.title ?? ''), description: String(r.description ?? '') })))
        setForm(f => ({ ...f, styleTarget: 'all' as const }))
      } else {
        setEditableGenericRows((data.rows as Record<string, unknown>[]).map(r =>
          Object.fromEntries(Object.entries(r).map(([k, v]) => [k, String(v ?? '')]))
        ))
      }
    }
  }, [template.slug, isStatsCards])

  const handleCardImageFile = useCallback(async (index: number, file: File) => {
    const preview = URL.createObjectURL(file)
    setEditableRows(rows => rows.map((r, i) => i === index ? { ...r, imagePreview: preview, imageUploading: true } : r))
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/upload-card-image', { method: 'POST', body: fd })
    const data = await res.json()
    setEditableRows(rows => rows.map((r, i) => i === index ? { ...r, imageUploading: false, imageUrl: data.url ?? r.imageUrl } : r))
  }, [])

  const handleMusicFile = useCallback(async (file: File) => {
    setMusicUploading(true); setMusicFileName(file.name); setForm(f => ({ ...f, musicUrl: null }))
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/upload-audio', { method: 'POST', body: fd })
    const data = await res.json()
    setForm(f => ({ ...f, musicUrl: data.url ?? null })); setMusicUploading(false)
  }, [])

  const handleBgImageFile = useCallback(async (file: File) => {
    const blobUrl = URL.createObjectURL(file)
    setBgImageUploading(true); setBgImageFileName(file.name); setForm(f => ({ ...f, backgroundImage: blobUrl }))
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/upload-card-image', { method: 'POST', body: fd })
    const data = await res.json()
    setForm(f => ({ ...f, backgroundImage: data.url ?? f.backgroundImage })); setBgImageUploading(false)
  }, [])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false)
    const file = e.dataTransfer.files[0]; if (file) handleExcelUpload(file)
  }, [handleExcelUpload])

  useEffect(() => {
    if (isFirstRowsRenderRef.current) { isFirstRowsRenderRef.current = false; prevRowsRef.current = editableRows; return }
    if (skipHistoryRef.current) { skipHistoryRef.current = false; prevRowsRef.current = editableRows; return }
    setRowsHistory(h => [...h, prevRowsRef.current].slice(-50))
    setRowsRedoStack([])
    prevRowsRef.current = editableRows
  }, [editableRows])

  const handleUndoRows = useCallback(() => {
    setRowsHistory(h => {
      if (h.length === 0) return h
      const prev = h[h.length - 1]
      setRowsRedoStack(r => [...r, editableRows])
      skipHistoryRef.current = true
      setEditableRows(prev)
      return h.slice(0, -1)
    })
  }, [editableRows])

  const handleRedoRows = useCallback(() => {
    setRowsRedoStack(r => {
      if (r.length === 0) return r
      const next = r[r.length - 1]
      setRowsHistory(h => [...h, editableRows])
      skipHistoryRef.current = true
      setEditableRows(next)
      return r.slice(0, -1)
    })
  }, [editableRows])

  useEffect(() => {
    const player = playerRef.current
    if (!player) return
    const handler = ({ detail }: { detail: { frame: number } }) => {
      setCurrentFrame(detail.frame)
    }
    player.addEventListener('timeupdate', handler)
    return () => player.removeEventListener('timeupdate', handler)
  })

  const filledRows = editableRows.filter(r => r.stat.trim() || r.sublabel.trim() || r.title.trim() || r.description.trim())
  const previewRows = filledRows.map(({ stat, sublabel, title, description, imageUrl, imagePreview, shadow, shadowSize, shape, accentColor, statBg, infoBg }) => ({
    stat, sublabel, title, description,
    // imagePreview is the blob URL (available immediately on file select); imageUrl is the server URL (available after upload)
    ...((imagePreview || imageUrl) ? { imageUrl: imagePreview ?? imageUrl } : {}),
    ...(shadow ? { shadow } : {}),
    ...(shadowSize !== undefined ? { shadowSize } : {}),
    ...(shape ? { shape } : {}),
    ...(accentColor ? { accentColor } : {}),
    ...(statBg ? { statBg } : {}),
    ...(infoBg ? { infoBg } : {}),
  }))

  const isVertical = form.aspectRatio === '9:16'
  const compW = isVertical ? 1080 : 1920
  const compH = isVertical ? 1920 : 1080
  const naturalDurationSecs = calcNaturalDurationSecs(previewRows, form.aspectRatio, form.cardSize, form.staggerFrames, form.animSpeed, form.showIntro, form.sequential)
  const previewDuration = calcStatsCardsDuration(previewRows, form.aspectRatio, form.cardSize, form.durationSecs ?? undefined, form.staggerFrames, form.animSpeed, form.showIntro, form.sequential)
  const cardEnterFrames = calcCardEnterFrames(previewRows, form.aspectRatio, form.cardSize, form.staggerFrames, form.animSpeed, form.showIntro, form.sequential)

  const seekToMouseX = useCallback((clientX: number) => {
    const rect = timelineRef.current?.getBoundingClientRect()
    if (!rect || previewDuration <= 1) return
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    const frame = Math.round(ratio * (previewDuration - 1))
    setCurrentFrame(frame)
    playerRef.current?.pause()
    setIsPreviewPlaying(false)
    playerRef.current?.seekTo(frame)
  }, [previewDuration])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!timelineDragging) return
    const onMove = (e: MouseEvent) => seekToMouseX(e.clientX)
    const onUp = () => setTimelineDragging(false)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [timelineDragging, seekToMouseX])

  useEffect(() => {
    if (!panelResizing) return
    const onMove = (e: MouseEvent) => setPanelWidth(Math.max(220, Math.min(600, e.clientX - 52)))
    const onUp = () => setPanelResizing(false)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [panelResizing])


  useEffect(() => {
    if (!canvasResizing) return
    const onMove = (e: MouseEvent) => {
      if (!canvasResizeStartRef.current) return
      const delta = e.clientY - canvasResizeStartRef.current.y
      setCanvasH(Math.max(120, Math.min(window.innerHeight - 200, canvasResizeStartRef.current.h + delta)))
    }
    const onUp = () => setCanvasResizing(false)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
  }, [canvasResizing])

  useEffect(() => {
    const el = canvasContainerRef.current
    if (!el) return
    const ro = new ResizeObserver(entries => {
      const entry = entries[0]
      if (!entry) return
      const { width, height } = entry.contentRect
      setCanvasFitSize(prev => (prev && prev.w === width && prev.h === height) ? prev : { w: width, h: height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const customFontName = form.typoCustomFontName.trim()
  const previewTypography: Partial<TypographyConfig> = {
    fontFamily: form.typoFontFamily, statColor: form.typoStatColor, sublabelColor: form.typoSublabelColor,
    titleColor: form.typoTitleColor, descriptionColor: form.typoDescColor,
    statFontScale: form.typoStatScale, sublabelFontScale: form.typoSublabelScale,
    titleFontScale: form.typoTitleScale, descriptionFontScale: form.typoDescScale,
    ...(customFontName ? {
      customFontFamily: `'${customFontName}', sans-serif`,
      customFontImportUrl: `https://fonts.googleapis.com/css2?family=${customFontName.replace(/\s+/g, '+')}:wght@400;500;600;700&display=swap`,
    } : {}),
  }

  const previewAnimation: Partial<AnimationConfig> = {
    slideDirection: form.slideDirection,
    countUp: form.countUp,
    bouncePreset: form.bouncePreset,
    shapeAnim: form.shapeAnim,
    staggerFrames: form.staggerFrames,
    animSpeed: form.animSpeed,
    showIntro: form.showIntro,
    sequential: form.sequential,
    countUpDuration: form.countUpDurationSecs ?? undefined,
  }

  const previewMusicUrl = form.musicEnabled
    ? (form.musicUrl ?? ('defaultMusicUrl' in template ? (template as Record<string, unknown>).defaultMusicUrl as string : undefined))
    : undefined

  const dispTotalSecs = previewRows.length > 0 ? previewDuration / 30 : 0
  const dispMins = Math.floor(dispTotalSecs / 60)
  const dispSecs = Math.floor(dispTotalSecs % 60)
  const dispMs = Math.round((dispTotalSecs % 1) * 1000)
  const playPercent = previewRows.length > 0 ? Math.max(0, Math.min(100, (currentFrame / Math.max(previewDuration - 1, 1)) * 100)) : 0

  const showCanvas = previewRows.length > 0
  const dataReady = isStatsCards
    ? (filledRows.length > 0 && filledRows.every(r => r.stat.trim() && r.sublabel.trim() && r.title.trim() && r.description.trim()))
    : (editableGenericRows !== null && editableGenericRows.length > 0)
  const canRender = dataReady && form.title.trim().length > 0

  const handlePay = async () => {
    if (!canRender || isPaying) return
    setIsPaying(true); setPayError(null); let redirecting = false
    try {
      const sheetData = isStatsCards
        ? filledRows.map(({ stat, sublabel, title, description, imageUrl, shadow, shadowSize, shape, accentColor, statBg, infoBg }) => ({
            stat, sublabel, title, description,
            // Only include server URLs (not blob:) in render payload
            ...(imageUrl && !imageUrl.startsWith('blob:') ? { imageUrl } : {}),
            ...(shadow ? { shadow } : {}),
            ...(shadowSize !== undefined ? { shadowSize } : {}),
            ...(shape ? { shape } : {}),
            ...(accentColor ? { accentColor } : {}),
            ...(statBg ? { statBg } : {}),
            ...(infoBg ? { infoBg } : {}),
          }))
        : (editableGenericRows ?? [])
      const resolvedMusicUrl = form.musicEnabled
        ? (form.musicUrl ?? ('defaultMusicUrl' in template ? (template as Record<string, unknown>).defaultMusicUrl as string : null))
        : null
      const createRes = await fetch('/api/projects', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateId: template.slug, title: form.title.trim(), theme: form.theme, aspectRatio: form.aspectRatio, quality: form.quality, sheetData, musicUrl: resolvedMusicUrl, musicVolume: form.musicVolume, cardShape: form.cardShape, cardSize: form.cardSize, shapeAreaScale: form.shapeAreaScale, shapeScale: form.shapeScale, durationSecs: form.durationSecs, typography: previewTypography, backgroundColor: form.backgroundColor, cardStatBg: form.cardStatBg, cardInfoBg: form.cardInfoBg, backgroundImage: form.backgroundImage?.startsWith('blob:') ? null : form.backgroundImage, animation: previewAnimation, shapeShadow: form.shapeShadow, shadowSize: form.shadowSize, cardPaddingTop: form.cardPaddingTop, cardPaddingRight: form.cardPaddingRight, cardPaddingBottom: form.cardPaddingBottom, cardPaddingLeft: form.cardPaddingLeft }),
      })
      if (!createRes.ok) {
        const body = await createRes.json().catch(() => ({}))
        if (createRes.status === 401) {
          setPayError('Not signed in. Please sign in and try again.')
        } else {
          setPayError(body.error ?? `Error ${createRes.status}. Please try again.`)
        }
        return
      }
      const { projectId } = await createRes.json()
      const checkoutRes = await fetch('/api/stripe/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectId }) })
      if (!checkoutRes.ok) {
        const body = await checkoutRes.json().catch(() => ({}))
        setPayError(body.error ?? `Checkout error ${checkoutRes.status}. Please try again.`)
        return
      }
      const { url } = await checkoutRes.json()
      redirecting = true; window.location.href = url
    } catch {
      setPayError('Network error. Please check your connection and try again.')
    } finally { if (!redirecting) setIsPaying(false) }
  }

  const navItems: { id: Panel; label: string; icon: React.ReactNode; hide?: boolean }[] = [
    {
      id: 'data', label: 'Data',
      icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="1.5" width="13" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.2"/><path d="M1.5 6h13M6 1.5v13" stroke="currentColor" strokeWidth="1.2"/></svg>,
    },
    {
      id: 'style', label: 'Style',
      icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="7" r="3.5" stroke="currentColor" strokeWidth="1.2"/><path d="M10.5 4.5l2.5-2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><path d="M8 12v2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><circle cx="8" cy="14.5" r="1" fill="currentColor"/></svg>,
    },
    {
      id: 'layout', label: 'Layout',
      icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="3.5" width="13" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.2"/><path d="M6 3.5v9M6 9h8.5" stroke="currentColor" strokeWidth="1.2"/></svg>,
    },
    {
      id: 'audio', label: 'Audio',
      icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M5.5 11V5.5l7-1.5V10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/><circle cx="4" cy="11.5" r="1.5" stroke="currentColor" strokeWidth="1.2"/><circle cx="11" cy="10" r="1.5" stroke="currentColor" strokeWidth="1.2"/></svg>,
    },
    {
      id: 'typography', label: 'Type', hide: !isStatsCards,
      icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2.5 4.5h11M8 4.5v8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/><path d="M5 12.5h6" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/></svg>,
    },
    {
      id: 'animation', label: 'Anim', hide: !isStatsCards,
      icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8c0-2.76 2.24-5 5-5s5 2.24 5 5-2.24 5-5 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><path d="M8 5.5v2.5l1.5 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/><path d="M11.5 11.5l2 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>,
    },
  ]

  const ac = accentColor

  // Per-card style targeting
  const stIdx = form.styleTarget !== 'all' ? form.styleTarget as number : -1
  const stRow = stIdx >= 0 ? editableRows[stIdx] : null
  const effAccent = stRow?.accentColor ?? form.theme
  const effShape = stRow?.shape ?? form.cardShape
  const effShadow = stRow?.shadow ?? form.shapeShadow
  const effShadowSize = stRow?.shadowSize ?? form.shadowSize
  const effStatBg = stRow?.statBg ?? form.cardStatBg
  const effInfoBg = stRow?.infoBg ?? form.cardInfoBg
  const stHasOverrides = !!(stRow?.accentColor || stRow?.shape || stRow?.shadow || stRow?.shadowSize !== undefined || stRow?.statBg || stRow?.infoBg)
  const setCardStyle = (overrides: Partial<Pick<EditableRow, 'accentColor' | 'shape' | 'shadow' | 'shadowSize' | 'statBg' | 'infoBg'>>) =>
    setEditableRows(rows => rows.map((r, i) => i === stIdx ? { ...r, ...overrides } : r))

  return (
    <>
      <style>{`
        .ps::-webkit-scrollbar { width: 3px; }
        .ps::-webkit-scrollbar-track { background: transparent; }
        .ps::-webkit-scrollbar-thumb { background: var(--dtv-border); border-radius: 2px; }
        .tbl-scroll-x { overflow-x: auto; scrollbar-width: thin; scrollbar-color: ${ac}55 #F2F2F2; }
        .tbl-scroll-x::-webkit-scrollbar { height: 7px; }
        .tbl-scroll-x::-webkit-scrollbar-track { background: #F2F2F2; }
        .tbl-scroll-x::-webkit-scrollbar-thumb { background: ${ac}55; border-radius: 4px; }
        .tbl-scroll-x::-webkit-scrollbar-thumb:hover { background: ${ac}90; }
        .canvas-zoom-viewport { scrollbar-width: thin; scrollbar-color: ${ac}55 transparent; }
        .canvas-zoom-viewport::-webkit-scrollbar { height: 8px; width: 8px; }
        .canvas-zoom-viewport::-webkit-scrollbar-track { background: transparent; }
        .canvas-zoom-viewport::-webkit-scrollbar-thumb { background: ${ac}55; border-radius: 4px; }
        .canvas-zoom-viewport::-webkit-scrollbar-thumb:hover { background: ${ac}90; }
        .drop-zone { transition: border-color 0.2s, background 0.2s; }
        .drop-zone.dragging { border-color: ${ac} !important; background: ${ac}0d !important; }
        .cell-input { background: #fff; border: 1px solid #EAEAEA; border-radius: 5px; color: #2A2A2A; font-family: var(--font-jakarta), sans-serif; font-size: 12px; padding: 7px 9px; outline: none; width: 100%; box-sizing: border-box; display: block; transition: background 0.12s, border-color 0.12s; }
        .cell-input:hover { border-color: #DDD; }
        .cell-input:focus { background: #fff; border-color: ${ac}80; }
        .cell-input::placeholder { color: #C7C7C7; }
        .tbl-row:hover { background: #FAFAFA; }
        .tbl-row:focus-within { background: #F9F9F9 !important; }
        .tbl-cell:hover .cell-expand-btn, .tbl-cell:focus-within .cell-expand-btn { opacity: 0.55; }
        .cell-expand-btn:hover { opacity: 1 !important; background: ${ac}12 !important; }
        .tbl-row-del { opacity: 0.28; transition: opacity 0.12s, color 0.12s, background 0.12s; }
        .tbl-row:hover .tbl-row-del { opacity: 0.6; }
        .tbl-row-del:hover { opacity: 1 !important; background: #ef444414 !important; color: #ef4444 !important; }
        .tbl-img-cell { transition: border-color 0.12s, background 0.12s, transform 0.12s; }
        .tbl-img-cell:hover { border-color: ${ac}70 !important; transform: translateY(-1px); }
        .tbl-img-cell:hover .tbl-img-empty { color: ${ac}; }
        .input-field { background: #fff; border: 1px solid #EBEBEB; color: #333; font-family: var(--font-jakarta), sans-serif; font-size: 13px; padding: 10px 14px; outline: none; box-sizing: border-box; transition: border-color 0.15s; border-radius: 6px; }
        .input-field:focus { border-color: ${ac}80; }
        .input-field::placeholder { color: #BBB; }
        .import-btn { transition: border-color 0.15s, color 0.15s, background 0.15s; }
        .import-btn:hover { border-color: ${ac}60 !important; color: ${ac} !important; background: ${ac}08 !important; }
        .add-row-btn { transition: color 0.15s, background 0.15s; }
        .add-row-btn:hover:not(:disabled) { color: ${ac} !important; background: ${ac}06 !important; }
        .add-row-btn:disabled { opacity: 0.25; cursor: not-allowed; }
        .swatch { transition: transform 0.15s; cursor: pointer; }
        .swatch:hover { transform: scale(1.06); }
        .swatch.on { box-shadow: 0 0 0 2px var(--dtv-bg), 0 0 0 3px ${ac}; }
        .seg-btn { transition: background 0.15s, color 0.15s, border-color 0.15s; cursor: pointer; }
        .seg-btn.on { background: ${ac}18 !important; border-color: ${ac}60 !important; color: ${ac} !important; }
        .img-cell:hover .img-cell-rm { display: flex !important; }
        .pay-btn { clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px)); transition: filter 0.15s, transform 0.15s; }
        .pay-btn:hover:not(:disabled) { filter: brightness(1.1); transform: translateY(-1px); }
        .pay-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .rnd-btn { clip-path: polygon(0 0, calc(100% - 7px) 0, 100% 7px, 100% 100%, 7px 100%, 0 calc(100% - 7px)); transition: background 0.15s; }
        .rnd-btn:disabled { opacity: 0.35; cursor: not-allowed; }
        .nav-btn { transition: background 0.15s, color 0.15s, border-color 0.15s; }
        .nav-btn:hover { color: var(--dtv-text) !important; background: ${ac}0a !important; }
        .panel-content { animation: pi 0.18s ease both; }
        @keyframes pi { from { opacity: 0; transform: translateX(-6px); } to { opacity: 1; transform: none; } }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .title-input { background: transparent; border: none; border-bottom: 1px solid #EBEBEB; color: #111; font-family: var(--font-jakarta), sans-serif; font-size: 13px; font-weight: 600; padding: 6px 0; outline: none; width: 160px; transition: border-color 0.15s; }
        .title-input:focus { border-color: ${ac}80; }
        .title-input::placeholder { color: #BBB; }
        .tl-track:hover { background: ${ac}08 !important; }
        .acc-hdr { transition: background 0.12s; }
        .acc-hdr:hover { background: ${ac}07 !important; }
        .acc-field-label { font-family: var(--font-jetbrains), monospace; font-size: 7.5px; color: var(--dtv-muted); letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 4px; }
        .acc-inp { background: #fff; border: 1px solid #E8E8E8; color: #333; font-family: var(--font-jakarta), sans-serif; font-size: 12px; padding: 7px 10px; outline: none; box-sizing: border-box; width: 100%; border-radius: 5px; transition: border-color 0.15s; }
        .acc-inp::placeholder { color: #CCC; }
      `}</style>

      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#fff', fontFamily: 'var(--font-jakarta), sans-serif', color: '#333', overflow: 'hidden' }}>

        {/* ── TOP BAR ── */}
        <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px', height: '50px', borderBottom: '1px solid #EBEBEB', flexShrink: 0, background: '#fff', zIndex: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
            <Link href="/templates" style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: 14, color: '#111', letterSpacing: '-0.03em', textDecoration: 'none' }}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="20" height="20" style={{ flexShrink: 0 }}>
                <rect width="32" height="32" rx="7" fill="#FF2020"/>
                <path d="M5 6 L5 26 L10 26 L10 21 L25 16 L10 11 L10 6 Z" fill="white"/>
              </svg>
              Data<span style={{ color: '#FF2020' }}>To</span>Video
            </Link>
            <span style={{ color: '#EBEBEB' }}>|</span>
            <span style={{ fontSize: '11px', color: '#999' }}>{template.name}</span>
          </div>

          <input
            type="text"
            className="title-input"
            placeholder="Untitled video…"
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <button
              onClick={togglePreview}
              disabled={!showCanvas}
              style={{ background: 'none', border: `1px solid ${showCanvas ? (isPreviewPlaying ? `${ac}60` : '#EBEBEB') : '#E8E8E8'}`, color: showCanvas ? (isPreviewPlaying ? ac : '#555') : '#BBB', cursor: showCanvas ? 'pointer' : 'not-allowed', fontSize: '11px', padding: '7px 14px', display: 'flex', alignItems: 'center', gap: '6px', transition: 'all 0.15s', borderRadius: '6px' }}
              onMouseEnter={e => { if (showCanvas && !isPreviewPlaying) { e.currentTarget.style.borderColor = `${ac}40`; e.currentTarget.style.color = '#111' } }}
              onMouseLeave={e => { if (showCanvas && !isPreviewPlaying) { e.currentTarget.style.borderColor = '#EBEBEB'; e.currentTarget.style.color = '#555' } }}
            >
              {isPreviewPlaying
                ? <svg width="10" height="10" viewBox="0 0 14 14" fill="none"><rect x="2" y="2" width="3.5" height="10" rx="0.5" fill="currentColor"/><rect x="8.5" y="2" width="3.5" height="10" rx="0.5" fill="currentColor"/></svg>
                : <svg width="10" height="10" viewBox="0 0 14 14" fill="none"><path d="M3 2l9 5-9 5V2z" fill="currentColor"/></svg>
              }
              {isPreviewPlaying ? 'Pause' : 'Preview'}
            </button>
            <button
              onClick={() => setShowPayModal(true)}
              disabled={!canRender}
              className="rnd-btn"
              style={{ background: canRender ? ac : '#F0F0F0', color: canRender ? '#fff' : '#BBB', border: `1px solid ${canRender ? ac : '#EBEBEB'}`, cursor: canRender ? 'pointer' : 'not-allowed', fontWeight: 700, fontSize: '13px', padding: '8px 20px', display: 'flex', alignItems: 'center', gap: '7px', borderRadius: '6px' }}
            >
              <svg width="12" height="12" viewBox="0 0 13 13" fill="none"><path d="M6.5 2v6M3.5 5.5l3 3 3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/><path d="M2 10.5h9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
              Export MP4
            </button>
          </div>
        </nav>

        {/* ── BODY ── */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

          {/* ── ICON RAIL ── */}
          <div style={{ width: '52px', flexShrink: 0, borderRight: '1px solid #EBEBEB', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '10px', gap: '2px', background: '#F7F7F7' }}>
            {navItems.filter(i => !i.hide).map(item => (
              <button
                key={item.id}
                onClick={() => togglePanel(item.id)}
                className="nav-btn"
                title={item.label}
                style={{
                  width: '42px', padding: '9px 0 7px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px',
                  background: activePanel === item.id ? '#FFF2F2' : 'none',
                  border: `1px solid ${activePanel === item.id ? '#FFCACA' : 'transparent'}`,
                  color: activePanel === item.id ? ac : '#AAA',
                  cursor: 'pointer', borderRadius: '6px',
                }}
              >
                {item.icon}
                <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', letterSpacing: '0.08em', textTransform: 'uppercase', lineHeight: 1 }}>{item.label}</span>
              </button>
            ))}
          </div>

          {/* ── SLIDE PANEL ── */}
          <div style={{ width: activePanel ? `${panelWidth}px` : '0px', flexShrink: 0, overflow: 'hidden', transition: panelResizing ? 'none' : 'width 0.18s cubic-bezier(0.4,0,0.2,1)', position: 'relative' }}>
            <div className="ps" style={{ width: `${panelWidth}px`, height: '100%', overflowY: 'auto', overflowX: 'hidden', background: '#fff', borderRight: '1px solid #EBEBEB', display: 'flex', flexDirection: 'column' }}>

              {/* Panel header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid #EBEBEB', flexShrink: 0, background: '#F7F7F7' }}>
                <span style={{ fontSize: '10px', fontWeight: 700, color: ac, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                  {{ data: 'Data', style: 'Style', layout: 'Layout', audio: 'Audio', typography: 'Typography', animation: 'Animation' }[activePanel ?? 'data']}
                </span>
                <button onClick={() => setActivePanel(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--dtv-muted)', fontSize: '12px', lineHeight: 1, padding: '2px 4px', transition: 'color 0.15s' }} onMouseEnter={e => (e.currentTarget.style.color = 'var(--dtv-dim)')} onMouseLeave={e => (e.currentTarget.style.color = 'var(--dtv-muted)')}>✕</button>
              </div>

              {/* DATA */}
              {activePanel === 'data' && (
                <div className="panel-content">
                  {isStatsCards ? (
                    <>
                      <div
                        className={`drop-zone${isDragging ? ' dragging' : ''}`}
                        onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={onDrop}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px', borderBottom: '1px solid var(--dtv-border)', background: 'var(--dtv-bg-darker)' }}
                      >
                        <button className="import-btn" onClick={() => fileInputRef.current?.click()} style={{ background: 'none', border: '1px solid var(--dtv-border)', color: 'var(--dtv-dim)', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', letterSpacing: '0.08em', textTransform: 'uppercase', padding: '4px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <svg width="9" height="9" viewBox="0 0 12 12" fill="none"><path d="M6 8V2M3.5 5.5L6 8l2.5-2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/><path d="M1 10h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                          Import
                        </button>
                        <a href={`/templates/${template.slug}.xlsx`} download style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', textDecoration: 'none', transition: 'color 0.1s' }} onMouseEnter={e => (e.currentTarget.style.color = 'var(--dtv-muted)')} onMouseLeave={e => (e.currentTarget.style.color = 'var(--dtv-muted)')}>template.xlsx</a>
                        {form.errors?.file && <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: '#ef4444' }}>⚠ {form.errors.file}</span>}
                        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: filledRows.length >= template.rowCap ? ac : 'var(--dtv-muted)' }}>{filledRows.length}/{template.rowCap}</span>
                          <div style={{ display: 'flex', gap: '2px' }}>
                            <button onClick={() => setDataView('list')} title="List view" style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: dataView === 'list' ? ac : 'none', border: `1px solid ${dataView === 'list' ? ac : 'var(--dtv-border)'}`, color: dataView === 'list' ? '#fff' : 'var(--dtv-muted)', cursor: 'pointer', borderRadius: '3px', padding: 0, transition: 'all 0.12s', flexShrink: 0 }}>
                              <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><rect x="0.5" y="1" width="9" height="1.5" rx="0.5" fill="currentColor"/><rect x="0.5" y="4.25" width="9" height="1.5" rx="0.5" fill="currentColor"/><rect x="0.5" y="7.5" width="9" height="1.5" rx="0.5" fill="currentColor"/></svg>
                            </button>
                            <button onClick={() => setDataView('table')} title="Table view" style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: dataView === 'table' ? ac : 'none', border: `1px solid ${dataView === 'table' ? ac : 'var(--dtv-border)'}`, color: dataView === 'table' ? '#fff' : 'var(--dtv-muted)', cursor: 'pointer', borderRadius: '3px', padding: 0, transition: 'all 0.12s', flexShrink: 0 }}>
                              <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><rect x="0.5" y="0.5" width="4" height="4" rx="0.5" fill="currentColor"/><rect x="5.5" y="0.5" width="4" height="4" rx="0.5" fill="currentColor"/><rect x="0.5" y="5.5" width="4" height="4" rx="0.5" fill="currentColor"/><rect x="5.5" y="5.5" width="4" height="4" rx="0.5" fill="currentColor"/></svg>
                            </button>
                          </div>
                        </div>
                      </div>
                      {/* List view — accordion rows */}
                      {dataView === 'list' && <div>
                        {editableRows.map((row, i) => {
                          const isEmpty = !row.stat.trim() && !row.sublabel.trim() && !row.title.trim() && !row.description.trim()
                          const isComplete = !!(row.stat.trim() && row.sublabel.trim() && row.title.trim() && row.description.trim())
                          const isPartial = !isEmpty && !isComplete
                          const isOpen = selectedRow === i
                          return (
                            <div key={i} style={{ borderBottom: '1px solid var(--dtv-border)', borderLeft: isOpen ? `2px solid ${ac}` : isPartial ? `2px solid ${ac}55` : '2px solid transparent', transition: 'border-left-color 0.15s' }}>
                              {/* Collapsed header — always visible */}
                              <div
                                className="acc-hdr"
                                onClick={() => setSelectedRow(isOpen ? null : i)}
                                onMouseEnter={() => setHoveredRow(i)}
                                onMouseLeave={() => setHoveredRow(null)}
                                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '9px 10px 9px 12px', cursor: 'pointer', background: isOpen ? `${ac}07` : 'transparent', userSelect: 'none' }}
                              >
                                <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: isOpen ? ac : 'var(--dtv-muted)', width: '14px', flexShrink: 0, textAlign: 'center', fontWeight: 600 }}>{i + 1}</span>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  {isEmpty ? (
                                    <span style={{ fontSize: '11px', color: 'var(--dtv-muted)', fontStyle: 'italic' }}>Empty row</span>
                                  ) : (
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px', minWidth: 0 }}>
                                      <span style={{ fontSize: '13px', fontWeight: 700, color: isOpen ? ac : '#111', flexShrink: 0, letterSpacing: '-0.02em' }}>{row.stat || '—'}</span>
                                      {row.sublabel && <span style={{ fontSize: '8px', color: 'var(--dtv-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', flexShrink: 0, fontFamily: 'var(--font-jetbrains), monospace' }}>{row.sublabel}</span>}
                                      {row.title && <span style={{ fontSize: '11px', color: '#888', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{row.sublabel ? '· ' : ''}{row.title}</span>}
                                    </div>
                                  )}
                                </div>
                                <div style={{ width: '5px', height: '5px', borderRadius: '50%', flexShrink: 0, background: isComplete ? '#22c55e' : isPartial ? '#f59e0b' : '#E0E0E0', transition: 'background 0.2s' }} />
                                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.18s cubic-bezier(0.4,0,0.2,1)', flexShrink: 0, color: isOpen ? ac : 'var(--dtv-muted)' }}>
                                  <path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                                <button onClick={e => { e.stopPropagation(); removeRow(i); if (selectedRow === i) setSelectedRow(null) }} style={{ background: 'none', border: 'none', color: hoveredRow === i ? '#ef4444' : 'transparent', cursor: 'pointer', fontSize: '9px', width: '16px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, transition: 'color 0.15s', flexShrink: 0 }}>✕</button>
                              </div>

                              {/* Expanded fields — inline */}
                              {isOpen && (
                                <div style={{ padding: '12px 14px 14px', background: `${ac}04`, borderTop: `1px solid ${ac}12` }}>
                                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
                                    <div>
                                      <div className="acc-field-label">STAT</div>
                                      <input className="acc-inp" value={row.stat} onChange={e => updateRow(i, 'stat', e.target.value)} placeholder="99.9%" onFocus={e => (e.currentTarget.style.borderColor = `${ac}70`)} onBlur={e => (e.currentTarget.style.borderColor = '#E8E8E8')} />
                                    </div>
                                    <div>
                                      <div className="acc-field-label">SUBLABEL</div>
                                      <input className="acc-inp" value={row.sublabel} onChange={e => updateRow(i, 'sublabel', e.target.value)} placeholder="OF PEOPLE" onFocus={e => (e.currentTarget.style.borderColor = `${ac}70`)} onBlur={e => (e.currentTarget.style.borderColor = '#E8E8E8')} />
                                    </div>
                                  </div>
                                  <div style={{ marginBottom: '8px' }}>
                                    <div className="acc-field-label">TITLE</div>
                                    <input className="acc-inp" value={row.title} onChange={e => updateRow(i, 'title', e.target.value)} placeholder="Ultra Rare" onFocus={e => (e.currentTarget.style.borderColor = `${ac}70`)} onBlur={e => (e.currentTarget.style.borderColor = '#E8E8E8')} />
                                  </div>
                                  <div style={{ marginBottom: '10px' }}>
                                    <div className="acc-field-label">DESCRIPTION</div>
                                    <textarea value={row.description} onChange={e => updateRow(i, 'description', e.target.value)} placeholder="Only a tiny fraction of the population…" rows={2} style={{ background: '#fff', border: '1px solid #E8E8E8', color: '#333', fontFamily: 'var(--font-jakarta), sans-serif', fontSize: '12px', padding: '7px 10px', outline: 'none', boxSizing: 'border-box', width: '100%', resize: 'vertical', borderRadius: '5px', transition: 'border-color 0.15s', lineHeight: 1.55 }} onFocus={e => (e.currentTarget.style.borderColor = `${ac}70`)} onBlur={e => (e.currentTarget.style.borderColor = '#E8E8E8')} />
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <div className="acc-field-label" style={{ marginBottom: 0 }}>IMAGE</div>
                                    <div className="img-cell" onClick={() => cardImageInputRefs.current[i]?.click()} style={{ width: '40px', height: '30px', cursor: 'pointer', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', background: '#F7F7F7', border: `1px solid ${row.imagePreview ? `${ac}50` : '#E8E8E8'}`, borderRadius: '4px' }}>
                                      {row.imageUploading
                                        ? <svg width="10" height="10" viewBox="0 0 12 12" fill="none" style={{ animation: 'spin 1s linear infinite' }}><circle cx="6" cy="6" r="4.5" stroke="#E0E0E0" strokeWidth="1.5"/><path d="M6 1.5a4.5 4.5 0 0 1 4.5 4.5" stroke={ac} strokeWidth="1.5" strokeLinecap="round"/></svg>
                                        : row.imagePreview
                                          ? <><img src={row.imagePreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />{/* eslint-disable-line @next/next/no-img-element */}<button className="img-cell-rm" onClick={e => { e.stopPropagation(); setEditableRows(rows => rows.map((r, ri) => ri === i ? { ...r, imageUrl: undefined, imagePreview: undefined } : r)) }} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.65)', border: 'none', color: '#ef4444', cursor: 'pointer', display: 'none', alignItems: 'center', justifyContent: 'center', fontSize: '8px' }}>✕</button></>
                                          : <svg width="11" height="11" viewBox="0 0 12 12" fill="none" style={{ color: '#CCC' }}><rect x="0.5" y="2" width="11" height="8" rx="1" stroke="currentColor" strokeWidth="1"/><circle cx="4" cy="5.5" r="1.2" stroke="currentColor" strokeWidth="1"/><path d="M0.5 9l2.5-2.5 2 2 1.5-1.5 3.5 3.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                      }
                                    </div>
                                    <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)' }}>{row.imagePreview ? 'Image attached' : 'Optional'}</span>
                                    <button onClick={() => setExpandCell({ kind: 'image', row: i })} style={{ background: 'none', border: 'none', color: ac, cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', letterSpacing: '0.04em', textDecoration: 'underline', padding: 0 }}>or use URL</button>
                                    <input ref={el => { cardImageInputRefs.current[i] = el }} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) handleCardImageFile(i, f); e.target.value = '' }} />
                                  </div>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>}
                      {/* Table view */}
                      {dataView === 'table' && (() => {
                        const tblCols: { key: 'stat' | 'sublabel' | 'title' | 'description'; label: string; placeholder: string; w: string }[] = [
                          { key: 'stat', label: 'STAT', placeholder: '99.9%', w: '60px' },
                          { key: 'sublabel', label: 'SUBLABEL', placeholder: 'OF PEOPLE', w: '84px' },
                          { key: 'title', label: 'TITLE', placeholder: 'Ultra Rare', w: '96px' },
                          { key: 'description', label: 'DESC', placeholder: 'Description…', w: '220px' },
                        ]
                        const gridCols = `22px ${tblCols.map(c => c.w).join(' ')} 44px 26px`
                        return (
                          <div className="tbl-scroll-x">
                            {/* Header */}
                            <div style={{ display: 'grid', gridTemplateColumns: gridCols, background: 'var(--dtv-bg-darker)', borderBottom: '1px solid var(--dtv-border)', minWidth: 'max-content' }}>
                              <div />
                              {tblCols.map(col => (
                                <div key={col.key} style={{ padding: '8px 9px', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8.5px', fontWeight: 600, color: 'var(--dtv-muted)', letterSpacing: '0.07em', textTransform: 'uppercase', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{col.label}</div>
                              ))}
                              <div style={{ padding: '8px 6px', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8.5px', fontWeight: 600, color: 'var(--dtv-muted)', letterSpacing: '0.07em', textTransform: 'uppercase', textAlign: 'center' }}>IMG</div>
                              <div />
                            </div>
                            {/* Rows */}
                            {editableRows.map((row, i) => {
                              const isEmpty = !row.stat.trim() && !row.sublabel.trim() && !row.title.trim() && !row.description.trim()
                              const isComplete = !!(row.stat.trim() && row.sublabel.trim() && row.title.trim() && row.description.trim())
                              const isPartial = !isEmpty && !isComplete
                              return (
                                <div key={i} className="tbl-row" style={{ display: 'grid', gridTemplateColumns: gridCols, minWidth: 'max-content', borderBottom: i === editableRows.length - 1 ? 'none' : '1px solid #F0F0F0', borderLeft: isComplete ? `2px solid ${ac}` : isPartial ? `2px solid ${ac}50` : '2px solid transparent', transition: 'border-left-color 0.15s, background 0.1s' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: isComplete ? ac : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', opacity: isComplete ? 0.85 : 0.45, userSelect: 'none' }}>{i + 1}</div>
                                  {tblCols.map(col => (
                                    <div key={col.key} className="tbl-cell" style={{ position: 'relative', borderRight: '1px solid #F2F2F2' }}>
                                      <input className="cell-input" value={row[col.key]} onChange={e => updateRow(i, col.key, e.target.value)} placeholder={col.placeholder} style={{ paddingRight: '20px', borderRadius: 0, border: 'none', background: 'none' }} />
                                      <button
                                        className="cell-expand-btn"
                                        title={`Expand ${col.label}`}
                                        onClick={() => setExpandCell({ kind: 'tpl', row: i, field: col.key, label: col.label })}
                                        style={{ position: 'absolute', top: '50%', right: '3px', transform: 'translateY(-50%)', opacity: 0, background: 'none', border: 'none', borderRadius: '4px', color: ac, cursor: 'pointer', width: '17px', height: '17px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, transition: 'opacity 0.1s, background 0.1s' }}
                                      >
                                        <svg width="9" height="9" viewBox="0 0 10 10" fill="none"><path d="M1 4V1h3M9 6v3H6M9 1L5.5 4.5M1 9l3.5-3.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                      </button>
                                    </div>
                                  ))}
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '6px', borderRight: '1px solid #F2F2F2' }}>
                                    <div className="img-cell tbl-img-cell" onClick={() => setExpandCell({ kind: 'image', row: i })} title={row.imagePreview ? 'Change image' : 'Add image or URL'} style={{ width: '32px', height: '28px', flexShrink: 0, cursor: 'pointer', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', background: row.imagePreview ? '#F7F7F7' : '#FBFBFB', border: row.imagePreview ? `1px solid ${ac}40` : '1.5px dashed #DDD', borderRadius: '6px' }}>
                                      {row.imageUploading
                                        ? <svg width="10" height="10" viewBox="0 0 12 12" fill="none" style={{ animation: 'spin 1s linear infinite' }}><circle cx="6" cy="6" r="4.5" stroke="#E0E0E0" strokeWidth="1.5"/><path d="M6 1.5a4.5 4.5 0 0 1 4.5 4.5" stroke={ac} strokeWidth="1.5" strokeLinecap="round"/></svg>
                                        : row.imagePreview
                                          ? <><img src={row.imagePreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />{/* eslint-disable-line @next/next/no-img-element */}<button className="img-cell-rm" onClick={e => { e.stopPropagation(); setEditableRows(rows => rows.map((r, ri) => ri === i ? { ...r, imageUrl: undefined, imagePreview: undefined } : r)) }} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.55)', border: 'none', color: '#fff', cursor: 'pointer', display: 'none', alignItems: 'center', justifyContent: 'center', fontSize: '9px' }}>✕</button></>
                                          : <svg className="tbl-img-empty" width="12" height="12" viewBox="0 0 16 16" fill="none" style={{ color: '#C4C4C4', transition: 'color 0.12s' }}><rect x="1.5" y="3.5" width="13" height="9.5" rx="1.5" stroke="currentColor" strokeWidth="1.2"/><circle cx="5.2" cy="7" r="1.3" stroke="currentColor" strokeWidth="1.1"/><path d="M1.5 11.5l3-3 2.5 2.5 2-2 4 3.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                      }
                                    </div>
                                    <input ref={el => { cardImageInputRefs.current[i] = el }} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) handleCardImageFile(i, f); e.target.value = '' }} />
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <button className="tbl-row-del" onClick={() => { removeRow(i); if (selectedRow === i) setSelectedRow(null) }} title="Delete row" style={{ background: 'none', border: 'none', borderRadius: '5px', color: 'var(--dtv-muted)', cursor: 'pointer', fontSize: '10px', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>✕</button>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )
                      })()}
                      <button className="add-row-btn" onClick={addRow} disabled={editableRows.length >= template.rowCap} style={{ background: 'none', border: 'none', borderTop: '1px solid var(--dtv-border)', color: 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', letterSpacing: '0.08em', textTransform: 'uppercase', padding: '8px 12px', cursor: 'pointer', width: '100%', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <svg width="8" height="8" viewBox="0 0 10 10" fill="none"><path d="M5 1v8M1 5h8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                        {editableRows.length >= template.rowCap ? `Max ${template.rowCap} rows` : 'Add row'}
                      </button>

                      <input ref={fileInputRef} type="file" accept=".xlsx,.xls" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && handleExcelUpload(e.target.files[0])} />
                    </>
                  ) : (
                    <div>
                      {/* Import bar */}
                      <div
                        className={`drop-zone${isDragging ? ' dragging' : ''}`}
                        onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={onDrop}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px', borderBottom: '1px solid var(--dtv-border)', background: 'var(--dtv-bg-darker)' }}
                      >
                        <button className="import-btn" onClick={() => fileInputRef.current?.click()} style={{ background: 'none', border: '1px solid var(--dtv-border)', color: 'var(--dtv-dim)', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', letterSpacing: '0.08em', textTransform: 'uppercase', padding: '4px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <svg width="9" height="9" viewBox="0 0 12 12" fill="none"><path d="M6 8V2M3.5 5.5L6 8l2.5-2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/><path d="M1 10h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                          Import
                        </button>
                        <a href={`/templates/${template.slug}.xlsx`} download style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', textDecoration: 'none', transition: 'color 0.1s' }} onMouseEnter={e => (e.currentTarget.style.color = 'var(--dtv-muted)')} onMouseLeave={e => (e.currentTarget.style.color = 'var(--dtv-muted)')}>template.xlsx</a>
                        {form.errors?.file && <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: '#ef4444' }}>⚠ {form.errors.file}</span>}
                        {editableGenericRows && (
                          <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: ac }}>{editableGenericRows.length}/{template.rowCap}</span>
                        )}
                      </div>
                      <input ref={fileInputRef} type="file" accept=".xlsx,.xls" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && handleExcelUpload(e.target.files[0])} />

                      {/* Editable generic table after import */}
                      {editableGenericRows && editableGenericRows.length > 0 ? (() => {
                        const cols = Object.keys(editableGenericRows[0])
                        return (
                          <div>
                            {editableGenericRows.map((row, i) => {
                              const isComplete = cols.every(c => (row[c] ?? '').trim())
                              const isPartial = !isComplete && cols.some(c => (row[c] ?? '').trim())
                              return (
                                <div key={i} className="tbl-row" style={{ padding: '9px 10px 10px', borderBottom: i === editableGenericRows.length - 1 ? 'none' : '1px solid #F0F0F0', borderLeft: isComplete ? `2px solid ${ac}` : isPartial ? `2px solid ${ac}50` : '2px solid transparent', transition: 'border-left-color 0.15s, background 0.1s' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '6px' }}>
                                    <span style={{ width: '13px', textAlign: 'center', flexShrink: 0, color: isComplete ? ac : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', opacity: isComplete ? 0.85 : 0.45, userSelect: 'none' }}>{i + 1}</span>
                                    <span style={{ flex: 1, fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)', letterSpacing: '0.04em' }}>Row {i + 1}</span>
                                    <button className="tbl-row-del" onClick={() => setEditableGenericRows(rows => rows ? rows.filter((_, ri) => ri !== i) : rows)} title="Delete row" style={{ flexShrink: 0, background: 'none', border: 'none', borderRadius: '5px', color: 'var(--dtv-muted)', cursor: 'pointer', fontSize: '10px', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>✕</button>
                                  </div>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                    {cols.map(col => (
                                      <div key={col} className="tbl-cell" style={{ position: 'relative' }}>
                                        <input
                                          className="cell-input"
                                          value={row[col] ?? ''}
                                          onChange={e => updateGenericRow(i, col, e.target.value)}
                                          placeholder={col}
                                          style={{ paddingRight: '20px' }}
                                        />
                                        <button
                                          className="cell-expand-btn"
                                          title={`Expand ${col}`}
                                          onClick={() => setExpandCell({ kind: 'generic', row: i, col })}
                                          style={{ position: 'absolute', top: '50%', right: '3px', transform: 'translateY(-50%)', opacity: 0, background: 'none', border: 'none', borderRadius: '4px', color: ac, cursor: 'pointer', width: '17px', height: '17px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, transition: 'opacity 0.1s, background 0.1s' }}
                                        >
                                          <svg width="9" height="9" viewBox="0 0 10 10" fill="none"><path d="M1 4V1h3M9 6v3H6M9 1L5.5 4.5M1 9l3.5-3.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )
                      })() : (
                        <div style={{ padding: '28px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', opacity: 0.5 }}>
                          <svg width="28" height="28" viewBox="0 0 28 28" fill="none"><path d="M14 20V10M10 14l4-4 4 4" stroke="var(--dtv-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M4 22h20" stroke="var(--dtv-muted)" strokeWidth="1.2" strokeLinecap="round"/></svg>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.06em' }}>Import .xlsx to edit data</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* STYLE */}
              {activePanel === 'style' && (
                <div className="panel-content" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '22px' }}>

                  {/* Shared card target selector */}
                  {isStatsCards && filledRows.length > 0 && (
                    <div style={{ background: form.styleTarget !== 'all' ? ac + '08' : 'var(--dtv-bg-darker)', border: `1px solid ${form.styleTarget !== 'all' ? ac + '40' : 'var(--dtv-border)'}`, borderRadius: '6px', padding: '10px 12px' }}>
                      <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '6px' }}>Editing</div>
                      <select
                        value={form.styleTarget === 'all' ? 'all' : String(form.styleTarget)}
                        onChange={e => {
                          const val = e.target.value
                          if (val === 'all') {
                            setForm(f => ({ ...f, styleTarget: 'all' }))
                          } else {
                            setForm(f => ({ ...f, styleTarget: Number(val) }))
                          }
                        }}
                        style={{ width: '100%', background: '#fff', border: `1px solid ${form.styleTarget !== 'all' ? ac + '60' : 'var(--dtv-border)'}`, color: form.styleTarget !== 'all' ? ac : '#444', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', padding: '6px 28px 6px 10px', cursor: 'pointer', outline: 'none', borderRadius: '5px', appearance: 'none', backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23999' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}
                      >
                        <option value="all">All cards</option>
                        {filledRows.map((row, i) => {
                          const label = row.title?.trim() || row.stat?.trim() || `Card ${i + 1}`
                          const hasOverride = !!(editableRows[i]?.accentColor || editableRows[i]?.shape || editableRows[i]?.shadow || editableRows[i]?.shadowSize !== undefined || editableRows[i]?.statBg || editableRows[i]?.infoBg)
                          return (
                            <option key={i} value={String(i)}>{`Card ${i + 1} — ${label}${hasOverride ? ' ✦' : ''}`}</option>
                          )
                        })}
                      </select>
                      {form.styleTarget !== 'all' && (
                        <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                          <button
                            onClick={() => {
                              setForm(f => ({ ...f, theme: effAccent, cardShape: effShape, shapeShadow: effShadow, shadowSize: effShadowSize, cardStatBg: effStatBg, cardInfoBg: effInfoBg, styleTarget: 'all' }))
                              setEditableRows(rows => rows.map(r => ({ ...r, accentColor: undefined, shape: undefined, shadow: undefined, shadowSize: undefined, statBg: undefined, infoBg: undefined })))
                            }}
                            style={{ flex: 1, background: ac + '10', border: `1px solid ${ac}40`, color: ac, cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', letterSpacing: '0.06em', padding: '5px 8px', borderRadius: '4px', textTransform: 'uppercase', transition: 'all 0.15s' }}
                            onMouseEnter={e => { e.currentTarget.style.background = ac + '20'; e.currentTarget.style.borderColor = ac + '80' }}
                            onMouseLeave={e => { e.currentTarget.style.background = ac + '10'; e.currentTarget.style.borderColor = ac + '40' }}
                          >Apply to all cards</button>
                          {stHasOverrides && (
                            <button
                              onClick={() => setCardStyle({ accentColor: undefined, shape: undefined, shadow: undefined, shadowSize: undefined, statBg: undefined, infoBg: undefined })}
                              style={{ background: 'none', border: '1px solid var(--dtv-border)', color: 'var(--dtv-muted)', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', letterSpacing: '0.06em', padding: '5px 8px', borderRadius: '4px', textTransform: 'uppercase', transition: 'all 0.15s' }}
                              onMouseEnter={e => { e.currentTarget.style.borderColor = '#ccc'; e.currentTarget.style.color = '#666' }}
                              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--dtv-border)'; e.currentTarget.style.color = 'var(--dtv-muted)' }}
                            >Reset card</button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '12px' }}>{isStatsCards ? 'Accent Color' : 'Theme'}</div>
                    {isStatsCards ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          {CARD_COLORS.map(c => {
                            const isOn = effAccent === c.hex
                            return (
                              <button key={c.hex} onClick={() => form.styleTarget === 'all' ? setForm(f => ({ ...f, theme: c.hex })) : setCardStyle({ accentColor: c.hex })} className={`swatch${isOn ? ' on' : ''}`} style={{ background: 'none', border: 'none', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
                                <div style={{ width: '36px', height: '22px', background: c.hex, border: `2px solid ${isOn ? 'var(--dtv-text-bright)' : 'transparent'}`, outline: `1px solid ${isOn ? 'var(--dtv-text-bright)' : 'var(--dtv-border)'}` }} />
                                <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: isOn ? 'var(--dtv-text-bright)' : 'var(--dtv-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{c.label}</span>
                              </button>
                            )
                          })}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input type="color" value={/^#[0-9a-f]{6}$/i.test(effAccent) ? effAccent : '#8b2020'} onChange={e => form.styleTarget === 'all' ? setForm(f => ({ ...f, theme: e.target.value })) : setCardStyle({ accentColor: e.target.value })} style={{ width: '28px', height: '22px', border: '1px solid var(--dtv-border)', background: 'none', cursor: 'pointer', padding: '2px', flexShrink: 0 }} />
                          <input type="text" value={/^#[0-9a-f]{6}$/i.test(effAccent) ? effAccent : '#8b2020'} onChange={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { form.styleTarget === 'all' ? setForm(f => ({ ...f, theme: e.target.value })) : setCardStyle({ accentColor: e.target.value }) } }} placeholder="#8b2020" maxLength={7} className="input-field" style={{ width: '88px', fontSize: '12px' }} />
                          <div style={{ width: '22px', height: '22px', background: /^#[0-9a-f]{6}$/i.test(effAccent) ? effAccent : '#8b2020', border: '1px solid var(--dtv-border)', flexShrink: 0 }} />
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: '10px' }}>
                        {THEMES.map(t => (
                          <button key={t.id} onClick={() => setForm(f => ({ ...f, theme: t.id }))} className={`swatch${form.theme === t.id ? ' on' : ''}`} style={{ background: 'none', border: 'none', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
                            <div style={{ width: '52px', height: '32px', background: t.bg, border: `1px solid ${form.theme === t.id ? ac : 'var(--dtv-border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <div style={{ width: '16px', height: '2px', background: t.accent }} />
                            </div>
                            <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: form.theme === t.id ? 'var(--dtv-text-bright)' : 'var(--dtv-muted)', letterSpacing: '0.07em', textTransform: 'uppercase' }}>{t.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {isStatsCards && (
                    <div>
                      <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '12px' }}>Shape</div>
                      <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                        {([{ id: 'hex', label: 'Hex' }, { id: 'circle', label: 'Circle' }, { id: 'diamond', label: 'Diamond' }, { id: 'square', label: 'Square' }, { id: 'pentagon', label: 'Pentagon' }, { id: 'star', label: 'Star' }] as { id: CardShape; label: string }[]).map(s => (
                          <button key={s.id} onClick={() => form.styleTarget === 'all' ? setForm(f => ({ ...f, cardShape: s.id })) : setCardStyle({ shape: s.id })} style={{ background: effShape === s.id ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${effShape === s.id ? ac : 'var(--dtv-border)'}`, color: effShape === s.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', fontWeight: effShape === s.id ? 700 : 400, letterSpacing: '0.06em', padding: '5px 10px', textTransform: 'uppercase', transition: 'all 0.15s' }}>{s.label}</button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Shape Shadow */}
                  {isStatsCards && (
                    <div>
                      <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>Shape Shadow</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '5px' }}>
                        {([
                          { id: 'none' as ShapeShadow, label: 'None' },
                          { id: 'md' as ShapeShadow, label: 'Drop' },
                          { id: 'lg' as ShapeShadow, label: 'Hard' },
                          { id: 'glow' as ShapeShadow, label: 'Glow' },
                        ]).map(o => {
                          const isActive = effShadow === o.id
                          const circleColor = isActive ? ac : '#606060'
                          const filterId = `sh-tile-${o.id}`
                          return (
                            <button key={o.id} onClick={() => form.styleTarget === 'all' ? setForm(f => ({ ...f, shapeShadow: o.id })) : setCardStyle({ shadow: o.id })} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px', background: isActive ? ac + '14' : 'var(--dtv-bg-darker)', border: `1.5px solid ${isActive ? ac : 'var(--dtv-border)'}`, borderRadius: '6px', padding: '8px 4px 7px', cursor: 'pointer', transition: 'all 0.15s' }}>
                              <svg width="34" height="34" viewBox="0 0 34 34" style={{ overflow: 'visible' }}>
                                <defs>
                                  {o.id === 'md' && <filter id={filterId} x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="0" dy="3.5" stdDeviation="5" floodColor="#000" floodOpacity="0.75" /></filter>}
                                  {o.id === 'lg' && <filter id={filterId} x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="3" dy="3" stdDeviation="0" floodColor="#000" floodOpacity="0.9" /></filter>}
                                  {o.id === 'glow' && <filter id={filterId} x="-80%" y="-80%" width="260%" height="260%"><feDropShadow dx="0" dy="0" stdDeviation="6" floodColor={ac} floodOpacity="0.85" /></filter>}
                                </defs>
                                <circle cx="17" cy="17" r="9" fill={circleColor} filter={o.id !== 'none' ? `url(#${filterId})` : undefined} />
                              </svg>
                              <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: isActive ? ac : 'var(--dtv-muted)', letterSpacing: '0.04em', lineHeight: 1 }}>{o.label}</span>
                            </button>
                          )
                        })}
                      </div>
                      {effShadow !== 'none' && (
                        <div style={{ marginTop: '10px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                            <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Shadow Size</span>
                            <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: ac }}>{effShadowSize.toFixed(1)}×</span>
                          </div>
                          <input type="range" min={0} max={3} step={0.1} value={effShadowSize} onChange={e => form.styleTarget === 'all' ? setForm(f => ({ ...f, shadowSize: parseFloat(e.target.value) })) : setCardStyle({ shadowSize: parseFloat(e.target.value) })} style={{ width: '100%', accentColor: ac, cursor: 'pointer' }} />
                        </div>
                      )}
                    </div>
                  )}

                  {isStatsCards && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Card Scale</span>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: ac }}>{Math.round(form.cardSize * 100)}%</span>
                        </div>
                        <input type="range" min={0.5} max={1.5} step={0.05} value={form.cardSize} onChange={e => setForm(f => ({ ...f, cardSize: parseFloat(e.target.value) }))} style={{ width: '100%', accentColor: ac, cursor: 'pointer' }} />
                      </div>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Shape Area</span>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: ac }}>{Math.round(form.shapeAreaScale * 100)}%</span>
                        </div>
                        <input type="range" min={0.3} max={2.0} step={0.05} value={form.shapeAreaScale} onChange={e => setForm(f => ({ ...f, shapeAreaScale: parseFloat(e.target.value) }))} style={{ width: '100%', accentColor: ac, cursor: 'pointer' }} />
                      </div>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Shape Radius</span>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: ac }}>{Math.round(form.shapeScale * 100)}%</span>
                        </div>
                        <input type="range" min={0.3} max={1.2} step={0.05} value={form.shapeScale} onChange={e => setForm(f => ({ ...f, shapeScale: parseFloat(e.target.value) }))} style={{ width: '100%', accentColor: ac, cursor: 'pointer' }} />
                      </div>
                      <div>
                        <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '10px' }}>Card Padding</div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                          {(['Top', 'Right', 'Bottom', 'Left'] as const).map(side => {
                            const key = `cardPadding${side}` as 'cardPaddingTop' | 'cardPaddingRight' | 'cardPaddingBottom' | 'cardPaddingLeft'
                            return (
                              <div key={side} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{side}</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={120}
                                  step={2}
                                  value={form[key]}
                                  onChange={e => setForm(f => ({ ...f, [key]: Math.max(0, Math.min(120, parseInt(e.target.value) || 0)) }))}
                                  className="acc-inp"
                                  style={{ width: '100%', textAlign: 'center' }}
                                />
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Background */}
                  <div>
                    <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '12px' }}>Background</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {/* Canvas color */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', width: '36px', flexShrink: 0 }}>Canvas</span>
                        <input type="color" value={/^#[0-9a-f]{6}$/i.test(form.backgroundColor) ? form.backgroundColor : '#050505'} onChange={e => setForm(f => ({ ...f, backgroundColor: e.target.value }))} style={{ width: '28px', height: '22px', border: '1px solid var(--dtv-border)', background: 'none', cursor: 'pointer', padding: '2px', flexShrink: 0 }} />
                        <input type="text" value={form.backgroundColor} onChange={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) setForm(f => ({ ...f, backgroundColor: e.target.value })) }} placeholder="#050505" maxLength={7} className="input-field" style={{ width: '88px', fontSize: '12px' }} />
                        <div style={{ width: '22px', height: '22px', background: /^#[0-9a-f]{6}$/i.test(form.backgroundColor) ? form.backgroundColor : '#050505', border: '1px solid var(--dtv-border)', flexShrink: 0 }} />
                      </div>
                      {/* Stat section color */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', width: '36px', flexShrink: 0 }}>Stat bg</span>
                        <input type="color" value={/^#[0-9a-f]{6}$/i.test(effStatBg) ? effStatBg : '#141414'} onChange={e => form.styleTarget === 'all' ? setForm(f => ({ ...f, cardStatBg: e.target.value })) : setCardStyle({ statBg: e.target.value })} style={{ width: '28px', height: '22px', border: '1px solid var(--dtv-border)', background: 'none', cursor: 'pointer', padding: '2px', flexShrink: 0 }} />
                        <input type="text" value={effStatBg} onChange={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { form.styleTarget === 'all' ? setForm(f => ({ ...f, cardStatBg: e.target.value })) : setCardStyle({ statBg: e.target.value }) } }} placeholder="#141414" maxLength={7} className="input-field" style={{ width: '88px', fontSize: '12px' }} />
                        <div style={{ width: '22px', height: '22px', background: /^#[0-9a-f]{6}$/i.test(effStatBg) ? effStatBg : '#141414', border: '1px solid var(--dtv-border)', flexShrink: 0 }} />
                      </div>
                      {/* Info section color */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', width: '36px', flexShrink: 0 }}>Info bg</span>
                        <input type="color" value={/^#[0-9a-f]{6}$/i.test(effInfoBg) ? effInfoBg : '#111111'} onChange={e => form.styleTarget === 'all' ? setForm(f => ({ ...f, cardInfoBg: e.target.value })) : setCardStyle({ infoBg: e.target.value })} style={{ width: '28px', height: '22px', border: '1px solid var(--dtv-border)', background: 'none', cursor: 'pointer', padding: '2px', flexShrink: 0 }} />
                        <input type="text" value={effInfoBg} onChange={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { form.styleTarget === 'all' ? setForm(f => ({ ...f, cardInfoBg: e.target.value })) : setCardStyle({ infoBg: e.target.value }) } }} placeholder="#111111" maxLength={7} className="input-field" style={{ width: '88px', fontSize: '12px' }} />
                        <div style={{ width: '22px', height: '22px', background: /^#[0-9a-f]{6}$/i.test(effInfoBg) ? effInfoBg : '#111111', border: '1px solid var(--dtv-border)', flexShrink: 0 }} />
                      </div>
                      {/* Image upload + URL */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Image</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <input
                            ref={bgImageInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/jpg,image/webp"
                            style={{ display: 'none' }}
                            onChange={e => { const f = e.target.files?.[0]; if (f) handleBgImageFile(f) }}
                          />
                          <button
                            onClick={() => bgImageInputRef.current?.click()}
                            disabled={bgImageUploading}
                            className="import-btn"
                            style={{ background: 'none', border: '1px solid var(--dtv-border)', color: 'var(--dtv-muted)', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', letterSpacing: '0.06em', textTransform: 'uppercase', padding: '6px 10px', flexShrink: 0 }}
                          >
                            {bgImageUploading ? 'Uploading…' : 'Upload'}
                          </button>
                          {bgImageFileName && !bgImageUploading && (
                            <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '90px' }}>{bgImageFileName}</span>
                          )}
                          {form.backgroundImage && (
                            <button onClick={() => { setForm(f => ({ ...f, backgroundImage: null })); setBgImageFileName(null) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--dtv-muted)', fontSize: '10px', padding: 0, flexShrink: 0 }}>✕</button>
                          )}
                        </div>
                        <input
                          type="text"
                          value={form.backgroundImage ?? ''}
                          onChange={e => { const v = e.target.value.trim(); setForm(f => ({ ...f, backgroundImage: v || null })); if (v) setBgImageFileName(null) }}
                          placeholder="or paste image URL"
                          className="input-field"
                          style={{ fontSize: '11px' }}
                        />
                        {form.backgroundImage && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={form.backgroundImage} alt="" style={{ width: '48px', height: '30px', objectFit: 'cover', border: '1px solid var(--dtv-border)' }} />
                            <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)' }}>preview</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                </div>
              )}

              {/* LAYOUT */}
              {activePanel === 'layout' && (
                <div className="panel-content" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
                  <div>
                    <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '12px' }}>Aspect Ratio</div>
                    <div style={{ display: 'flex' }}>
                      {([{ id: '16:9' as const, label: '16:9', sub: 'YouTube' }, { id: '9:16' as const, label: '9:16', sub: 'Shorts' }]).map(r => (
                        <button key={r.id} onClick={() => setForm(f => ({ ...f, aspectRatio: r.id }))} className={`seg-btn${form.aspectRatio === r.id ? ' on' : ''}`} style={{ background: 'var(--dtv-bg-darker)', border: '1px solid var(--dtv-border)', padding: '8px 18px', cursor: 'pointer', fontFamily: 'var(--font-syne), sans-serif', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', marginRight: '-1px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 700, color: 'inherit' }}>{r.label}</span>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{r.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '12px' }}>Quality</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                      {([{ id: '720p' as Quality, sub: '1280×720' }, { id: '1080p' as Quality, sub: '1920×1080' }, { id: '1440p' as Quality, sub: '2560×1440' }, { id: '4K' as Quality, sub: '3840×2160' }]).map(q => (
                        <button key={q.id} onClick={() => setForm(f => ({ ...f, quality: q.id }))} className={`seg-btn${form.quality === q.id ? ' on' : ''}`} style={{ background: 'var(--dtv-bg-darker)', border: '1px solid var(--dtv-border)', padding: '6px 13px', cursor: 'pointer', fontFamily: 'var(--font-syne), sans-serif', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', marginRight: '-1px' }}>
                          <span style={{ fontSize: '11px', fontWeight: 700, color: 'inherit' }}>{q.id}</span>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: 'var(--dtv-muted)', letterSpacing: '0.04em' }}>{q.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  {isStatsCards && (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8px' }}>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Duration</span>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)' }}>auto = {naturalDurationSecs}s</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <input type="number" min={3} max={300} step={0.5} value={form.durationSecs ?? ''} placeholder={`${naturalDurationSecs}`} onChange={e => { const v = parseFloat(e.target.value); setForm(f => ({ ...f, durationSecs: isNaN(v) || v <= 0 ? null : v })) }} className="input-field" style={{ width: '80px', fontSize: '12px' }} />
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: 'var(--dtv-muted)' }}>sec</span>
                        {form.durationSecs !== null && (
                          <button onClick={() => setForm(f => ({ ...f, durationSecs: null }))} style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', textDecoration: 'underline', padding: 0 }}>auto</button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* AUDIO */}
              {activePanel === 'audio' && (
                <div className="panel-content" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Background Music</span>
                    <button onClick={() => setForm(f => ({ ...f, musicEnabled: !f.musicEnabled }))} style={{ background: form.musicEnabled ? ac : 'var(--dtv-border)', border: 'none', borderRadius: '12px', width: '34px', height: '19px', cursor: 'pointer', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
                      <div style={{ position: 'absolute', top: '1.5px', left: form.musicEnabled ? '17px' : '1.5px', width: '16px', height: '16px', background: form.musicEnabled ? 'var(--dtv-bg)' : 'var(--dtv-muted)', borderRadius: '50%', transition: 'left 0.2s' }} />
                    </button>
                  </div>
                  {form.musicEnabled && (
                    <>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <div style={{ flex: 1, border: '1px solid var(--dtv-border)', background: 'var(--dtv-bg-darker)', padding: '8px 10px', display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
                          <svg width="10" height="10" viewBox="0 0 12 12" fill="none" style={{ color: 'var(--dtv-muted)', flexShrink: 0 }}><path d="M5 9V5l5-1v4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/><circle cx="3.5" cy="9.5" r="1.5" stroke="currentColor" strokeWidth="1.1"/><circle cx="8.5" cy="8.5" r="1.5" stroke="currentColor" strokeWidth="1.1"/></svg>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: form.musicUrl ? 'var(--dtv-text)' : 'var(--dtv-muted)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {musicUploading ? 'Uploading…' : musicFileName ?? 'Default track'}
                          </span>
                          {form.musicUrl && !musicUploading && (
                            <button onClick={() => { setForm(f => ({ ...f, musicUrl: null })); setMusicFileName(null) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--dtv-muted)', padding: 0, fontSize: '11px', lineHeight: 1, flexShrink: 0 }}>✕</button>
                          )}
                        </div>
                        <input ref={musicFileInputRef} type="file" accept="audio/mpeg,audio/wav,audio/ogg,audio/aac,audio/mp4,.mp3,.wav,.ogg,.aac,.m4a" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) handleMusicFile(f) }} />
                        <button onClick={() => musicFileInputRef.current?.click()} disabled={musicUploading} className="import-btn" style={{ background: 'none', border: '1px solid var(--dtv-border)', color: 'var(--dtv-muted)', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', letterSpacing: '0.06em', textTransform: 'uppercase', padding: '8px 10px' }}>Upload</button>
                      </div>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Volume</span>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: ac }}>{Math.round(form.musicVolume * 100)}%</span>
                        </div>
                        <input type="range" min={0} max={1} step={0.01} value={form.musicVolume} onChange={e => setForm(f => ({ ...f, musicVolume: parseFloat(e.target.value) }))} style={{ width: '100%', accentColor: ac, cursor: 'pointer' }} />
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* TYPOGRAPHY */}
              {activePanel === 'typography' && isStatsCards && (
                <div className="panel-content" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
                  <div>
                    <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>Font Family</div>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      {([{ id: 'system', label: 'System' }, { id: 'serif', label: 'Serif' }, { id: 'mono', label: 'Mono' }, { id: 'condensed', label: 'Condensed' }, { id: 'custom', label: 'Custom' }] as { id: FontFamily; label: string }[]).map(ff => (
                        <button key={ff.id} onClick={() => setForm(f => ({ ...f, typoFontFamily: ff.id }))} style={{ background: form.typoFontFamily === ff.id ? ac : 'var(--dtv-bg)', border: `1px solid ${form.typoFontFamily === ff.id ? ac : 'var(--dtv-border)'}`, color: form.typoFontFamily === ff.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', fontWeight: form.typoFontFamily === ff.id ? 700 : 400, letterSpacing: '0.06em', padding: '5px 10px', textTransform: 'uppercase', transition: 'all 0.15s' }}>{ff.label}</button>
                      ))}
                    </div>
                    {form.typoFontFamily === 'custom' && (
                      <div style={{ marginTop: '10px' }}>
                        <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)', letterSpacing: '0.08em', marginBottom: '5px' }}>
                          Google Font name (e.g. Montserrat, Playfair Display)
                        </div>
                        <input
                          type="text"
                          className="acc-inp"
                          placeholder="e.g. Montserrat"
                          value={form.typoCustomFontName}
                          onChange={e => setForm(f => ({ ...f, typoCustomFontName: e.target.value }))}
                          onFocus={e => (e.currentTarget.style.borderColor = `${ac}70`)}
                          onBlur={e => (e.currentTarget.style.borderColor = '#E8E8E8')}
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>Font Sizes</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {([{ label: 'Stat', key: 'typoStatScale' as const, val: form.typoStatScale }, { label: 'Sublabel', key: 'typoSublabelScale' as const, val: form.typoSublabelScale }, { label: 'Title', key: 'typoTitleScale' as const, val: form.typoTitleScale }, { label: 'Desc', key: 'typoDescScale' as const, val: form.typoDescScale }]).map(({ label, key, val }) => (
                        <div key={key}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                            <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)' }}>{label}</span>
                            <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: ac }}>{Math.round(val * 100)}%</span>
                          </div>
                          <input type="range" min={0.5} max={2.0} step={0.05} value={val} onChange={e => setForm(f => ({ ...f, [key]: parseFloat(e.target.value) }))} style={{ width: '100%', accentColor: ac, cursor: 'pointer' }} />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>Text Colors</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {([{ label: 'Stat', key: 'typoStatColor' as const, val: form.typoStatColor }, { label: 'Sublabel', key: 'typoSublabelColor' as const, val: form.typoSublabelColor }, { label: 'Title', key: 'typoTitleColor' as const, val: form.typoTitleColor }, { label: 'Desc', key: 'typoDescColor' as const, val: form.typoDescColor }]).map(({ label, key, val }) => (
                        <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', width: '52px', flexShrink: 0 }}>{label}</span>
                          <input type="color" value={/^#[0-9a-f]{6}$/i.test(val) ? val : '#ffffff'} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} style={{ width: '26px', height: '22px', border: '1px solid var(--dtv-border)', background: 'none', cursor: 'pointer', padding: '1px', flexShrink: 0 }} />
                          <input type="text" value={val} onChange={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) setForm(f => ({ ...f, [key]: e.target.value })) }} maxLength={7} className="input-field" style={{ flex: 1, fontSize: '11px' }} />
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => setForm(f => ({ ...f, typoFontFamily: DEFAULT_TYPOGRAPHY.fontFamily, typoCustomFontName: '', typoStatColor: DEFAULT_TYPOGRAPHY.statColor, typoSublabelColor: DEFAULT_TYPOGRAPHY.sublabelColor, typoTitleColor: DEFAULT_TYPOGRAPHY.titleColor, typoDescColor: DEFAULT_TYPOGRAPHY.descriptionColor, typoStatScale: DEFAULT_TYPOGRAPHY.statFontScale, typoSublabelScale: DEFAULT_TYPOGRAPHY.sublabelFontScale, typoTitleScale: DEFAULT_TYPOGRAPHY.titleFontScale, typoDescScale: DEFAULT_TYPOGRAPHY.descriptionFontScale }))}
                    style={{ background: 'none', border: '1px solid var(--dtv-border)', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', padding: '6px 14px', alignSelf: 'flex-start', transition: 'all 0.15s' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = `${ac}60`; e.currentTarget.style.color = ac }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--dtv-border)'; e.currentTarget.style.color = 'var(--dtv-muted)' }}
                  >Reset defaults</button>
                </div>
              )}

              {/* ANIMATION */}
              {activePanel === 'animation' && isStatsCards && (
                <div className="panel-content" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
                  {/* Slide direction */}
                  <div>
                    <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>Slide Direction</div>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      {([{ id: 'right', label: '→ Right' }, { id: 'left', label: '← Left' }, { id: 'bottom', label: '↑ Bottom' }, { id: 'fade', label: '✦ Fade' }] as { id: SlideDirection; label: string }[]).map(o => (
                        <button key={o.id} onClick={() => setForm(f => ({ ...f, slideDirection: o.id }))} style={{ background: form.slideDirection === o.id ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.slideDirection === o.id ? ac : 'var(--dtv-border)'}`, color: form.slideDirection === o.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', fontWeight: form.slideDirection === o.id ? 700 : 400, letterSpacing: '0.05em', padding: '5px 10px', transition: 'all 0.15s' }}>{o.label}</button>
                      ))}
                    </div>
                  </div>

                  {/* Bounce */}
                  <div>
                    <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>Shape Bounce</div>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {([{ id: 'none', label: 'None' }, { id: 'smooth', label: 'Smooth' }, { id: 'subtle', label: 'Subtle' }, { id: 'bouncy', label: 'Bouncy' }] as { id: BouncePreset; label: string }[]).map(o => (
                        <button key={o.id} onClick={() => setForm(f => ({ ...f, bouncePreset: o.id }))} style={{ background: form.bouncePreset === o.id ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.bouncePreset === o.id ? ac : 'var(--dtv-border)'}`, color: form.bouncePreset === o.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', fontWeight: form.bouncePreset === o.id ? 700 : 400, letterSpacing: '0.05em', padding: '5px 10px', transition: 'all 0.15s' }}>{o.label}</button>
                      ))}
                    </div>
                  </div>

                  {/* Shape idle animation */}
                  <div>
                    <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>Shape Idle Anim</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {([{ id: 'none', label: 'None' }, { id: 'pulse', label: '◉ Pulse' }, { id: 'spin', label: '↻ Spin' }, { id: 'float', label: '↕ Float' }, { id: 'glow', label: '✦ Glow' }] as { id: ShapeAnimation; label: string }[]).map(o => (
                        <button key={o.id} onClick={() => setForm(f => ({ ...f, shapeAnim: o.id }))} style={{ background: form.shapeAnim === o.id ? ac : 'var(--dtv-bg-darker)', border: `1px solid ${form.shapeAnim === o.id ? ac : 'var(--dtv-border)'}`, color: form.shapeAnim === o.id ? 'var(--dtv-bg)' : 'var(--dtv-muted)', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', fontWeight: form.shapeAnim === o.id ? 700 : 400, letterSpacing: '0.05em', padding: '5px 10px', transition: 'all 0.15s' }}>{o.label}</button>
                      ))}
                    </div>
                  </div>

                  {/* Item Delay */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Item Delay</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={form.staggerFrames}
                          onChange={e => { const v = parseInt(e.target.value); if (!isNaN(v) && v >= 0) setForm(f => ({ ...f, staggerFrames: v })) }}
                          style={{ width: '52px', background: 'var(--dtv-bg-darker)', border: `1px solid var(--dtv-border)`, color: ac, fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', padding: '3px 6px', textAlign: 'right', outline: 'none' }}
                        />
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)' }}>f · {(form.staggerFrames / 30).toFixed(2)}s</span>
                      </div>
                    </div>
                    <input type="range" min={0} max={150} step={1} value={Math.min(form.staggerFrames, 150)} onChange={e => setForm(f => ({ ...f, staggerFrames: parseInt(e.target.value) }))} style={{ width: '100%', accentColor: ac, cursor: 'pointer' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: 'var(--dtv-muted)', letterSpacing: '0.06em' }}>Instant</span>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: 'var(--dtv-muted)', letterSpacing: '0.06em' }}>5s (type for more)</span>
                    </div>
                  </div>

                  {/* Animation Speed */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Anim Speed</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="number"
                          min={0.01}
                          step={0.05}
                          value={form.animSpeed}
                          onChange={e => { const v = parseFloat(e.target.value); if (!isNaN(v) && v > 0) setForm(f => ({ ...f, animSpeed: Math.round(v * 100) / 100 })) }}
                          style={{ width: '52px', background: 'var(--dtv-bg-darker)', border: `1px solid var(--dtv-border)`, color: ac, fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', padding: '3px 6px', textAlign: 'right', outline: 'none' }}
                        />
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)' }}>
                          {form.animSpeed === 1 ? 'normal' : form.animSpeed < 1 ? `${(1 / form.animSpeed).toFixed(1)}× fast` : `${form.animSpeed.toFixed(1)}× slow`}
                        </span>
                      </div>
                    </div>
                    <input type="range" min={0.05} max={20} step={0.05} value={Math.min(form.animSpeed, 20)} onChange={e => setForm(f => ({ ...f, animSpeed: parseFloat(e.target.value) }))} style={{ width: '100%', accentColor: ac, cursor: 'pointer' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: 'var(--dtv-muted)', letterSpacing: '0.06em' }}>0.05 (fast)</span>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: 'var(--dtv-muted)', letterSpacing: '0.06em' }}>20 (slow) · type for more</span>
                    </div>
                  </div>

                  {/* Count-up toggle + duration */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Count-up Numbers</span>
                      <button onClick={() => setForm(f => ({ ...f, countUp: !f.countUp }))} style={{ background: form.countUp ? ac : 'var(--dtv-border)', border: 'none', borderRadius: '12px', width: '34px', height: '19px', cursor: 'pointer', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
                        <div style={{ position: 'absolute', top: '1.5px', left: form.countUp ? '17px' : '1.5px', width: '16px', height: '16px', background: form.countUp ? 'var(--dtv-bg)' : 'var(--dtv-muted)', borderRadius: '50%', transition: 'left 0.2s' }} />
                      </button>
                    </div>
                    {form.countUp && (
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', paddingLeft: '10px' }}>└ Duration</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <input
                              type="number"
                              min={0.1}
                              max={10}
                              step={0.1}
                              value={form.countUpDurationSecs ?? ''}
                              placeholder="auto"
                              onChange={e => {
                                const v = parseFloat(e.target.value)
                                setForm(f => ({ ...f, countUpDurationSecs: isNaN(v) || v <= 0 ? null : Math.round(v * 10) / 10 }))
                              }}
                              style={{ width: '52px', background: 'var(--dtv-bg-darker)', border: `1px solid var(--dtv-border)`, color: form.countUpDurationSecs != null ? ac : 'var(--dtv-muted)', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', padding: '3px 6px', textAlign: 'right', outline: 'none' }}
                            />
                            <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)' }}>s</span>
                            {form.countUpDurationSecs != null && (
                              <button onClick={() => setForm(f => ({ ...f, countUpDurationSecs: null }))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--dtv-muted)', fontSize: '9px', padding: '0 2px', lineHeight: 1, transition: 'color 0.15s' }} onMouseEnter={e => (e.currentTarget.style.color = 'var(--dtv-muted)')} onMouseLeave={e => (e.currentTarget.style.color = 'var(--dtv-muted)')}>auto</button>
                            )}
                          </div>
                        </div>
                        <input
                          type="range"
                          min={0.1}
                          max={5}
                          step={0.1}
                          value={form.countUpDurationSecs ?? 1.5}
                          onChange={e => setForm(f => ({ ...f, countUpDurationSecs: parseFloat(e.target.value) }))}
                          style={{ width: '100%', accentColor: ac, cursor: 'pointer', opacity: form.countUpDurationSecs == null ? 0.35 : 1 }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: 'var(--dtv-muted)', letterSpacing: '0.06em' }}>0.1s (fast)</span>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: 'var(--dtv-muted)', letterSpacing: '0.06em' }}>5s (slow)</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Title intro toggle */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Title Intro Card</span>
                    <button onClick={() => setForm(f => ({ ...f, showIntro: !f.showIntro }))} style={{ background: form.showIntro ? ac : 'var(--dtv-border)', border: 'none', borderRadius: '12px', width: '34px', height: '19px', cursor: 'pointer', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
                      <div style={{ position: 'absolute', top: '1.5px', left: form.showIntro ? '17px' : '1.5px', width: '16px', height: '16px', background: form.showIntro ? 'var(--dtv-bg)' : 'var(--dtv-muted)', borderRadius: '50%', transition: 'left 0.2s' }} />
                    </button>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Sequential Cards</span>
                    <button onClick={() => setForm(f => ({ ...f, sequential: !f.sequential }))} style={{ background: form.sequential ? ac : 'var(--dtv-border)', border: 'none', borderRadius: '12px', width: '34px', height: '19px', cursor: 'pointer', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
                      <div style={{ position: 'absolute', top: '1.5px', left: form.sequential ? '17px' : '1.5px', width: '16px', height: '16px', background: form.sequential ? 'var(--dtv-bg)' : 'var(--dtv-muted)', borderRadius: '50%', transition: 'left 0.2s' }} />
                    </button>
                  </div>

                  <button
                    onClick={() => setForm(f => ({ ...f, slideDirection: DEFAULT_ANIMATION.slideDirection, countUp: DEFAULT_ANIMATION.countUp, bouncePreset: DEFAULT_ANIMATION.bouncePreset, shapeAnim: DEFAULT_ANIMATION.shapeAnim, staggerFrames: DEFAULT_ANIMATION.staggerFrames, animSpeed: DEFAULT_ANIMATION.animSpeed, showIntro: DEFAULT_ANIMATION.showIntro, sequential: DEFAULT_ANIMATION.sequential, countUpDurationSecs: null, shapeShadow: 'md' as ShapeShadow, shadowSize: 1.0 }))}
                    style={{ background: 'none', border: '1px solid var(--dtv-border)', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', padding: '6px 14px', alignSelf: 'flex-start', transition: 'all 0.15s' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = `${ac}60`; e.currentTarget.style.color = ac }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--dtv-border)'; e.currentTarget.style.color = 'var(--dtv-muted)' }}
                  >Reset defaults</button>
                </div>
              )}
            </div>
            {activePanel && (
              <div
                onMouseDown={e => { e.preventDefault(); setPanelResizing(true) }}
                onMouseEnter={e => { if (!panelResizing) e.currentTarget.style.background = `${ac}40` }}
                onMouseLeave={e => { if (!panelResizing) e.currentTarget.style.background = 'transparent' }}
                style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '4px', cursor: 'col-resize', zIndex: 10, background: panelResizing ? `${ac}60` : 'transparent', transition: 'background 0.15s' }}
              />
            )}
          </div>

          {/* ── CENTER COLUMN ── */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#E8E8E8' }}>

            {/* ── CANVAS ── aspect-ratio locked by default, resizable via drag handle */}
            <div
              ref={canvasContainerRef}
              style={{ position: 'relative', width: '100%', ...(canvasH !== null ? { height: `${canvasH}px` } : { aspectRatio: isVertical ? '9/16' : '16/9' }), flexShrink: 0, overflow: 'hidden' }}
            >
              {/* Scrollable viewport — pans when canvasZoom > 1 */}
              <div className="canvas-zoom-viewport" style={{ position: 'absolute', inset: 0, overflow: canvasZoom > 1 ? 'auto' : 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: canvasFitSize ? `${canvasFitSize.w * canvasZoom}px` : '100%', height: canvasFitSize ? `${canvasFitSize.h * canvasZoom}px` : '100%', flexShrink: 0, position: 'relative' }}>
                  {showCanvas ? (
                    <Player
                      ref={playerRef}
                      key={form.aspectRatio}
                      component={StatsCards}
                      compositionWidth={compW}
                      compositionHeight={compH}
                      durationInFrames={Math.max(previewDuration, 1)}
                      fps={30}
                      style={{ width: '100%', height: '100%' }}
                      inputProps={{ rows: previewRows, theme: form.theme, title: form.title || template.name, aspectRatio: form.aspectRatio, cardShape: form.cardShape, cardSize: form.cardSize, shapeAreaScale: form.shapeAreaScale, shapeScale: form.shapeScale, durationSecs: form.durationSecs ?? undefined, typography: previewTypography, backgroundColor: form.backgroundColor, cardStatBg: form.cardStatBg, cardInfoBg: form.cardInfoBg, backgroundImage: form.backgroundImage ?? undefined, animation: previewAnimation, musicUrl: previewMusicUrl, musicVolume: form.musicVolume, shapeShadow: form.shapeShadow, shadowSize: form.shadowSize, cardPaddingTop: form.cardPaddingTop, cardPaddingRight: form.cardPaddingRight, cardPaddingBottom: form.cardPaddingBottom, cardPaddingLeft: form.cardPaddingLeft }}
                      controls={false}
                      autoPlay={false}
                      loop
                    />
                  ) : (
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '14px', opacity: 0.28, userSelect: 'none' }}>
                      <svg width="52" height="52" viewBox="0 0 52 52" fill="none"><rect x="4" y="4" width="44" height="44" rx="2" stroke="var(--dtv-muted)" strokeWidth="1.5" strokeDasharray="4 3"/><rect x="16" y="20" width="20" height="12" rx="1" stroke="var(--dtv-muted)" strokeWidth="1.2"/><path d="M22 23.5l6 2.5-6 2.5V23.5z" fill="var(--dtv-muted)"/></svg>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--dtv-muted)', marginBottom: '5px' }}>Canvas empty</div>
                        <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', letterSpacing: '0.06em' }}>Add data to preview</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* ── VIDEO INFO HUD ── */}
              <div style={{ position: 'absolute', top: '10px', right: '10px', zIndex: 20, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                <button
                  onClick={() => setShowVideoInfo(v => !v)}
                  style={{ background: '#04080ecc', border: `1px solid ${showVideoInfo ? ac + '40' : 'var(--dtv-border)'}`, color: showVideoInfo ? ac : 'var(--dtv-muted)', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '3px 7px', display: 'flex', alignItems: 'center', gap: '4px', transition: 'all 0.15s', backdropFilter: 'blur(4px)' }}
                  onMouseEnter={e => { if (!showVideoInfo) { e.currentTarget.style.borderColor = `${ac}40`; e.currentTarget.style.color = 'var(--dtv-dim)' } }}
                  onMouseLeave={e => { if (!showVideoInfo) { e.currentTarget.style.borderColor = 'var(--dtv-border)'; e.currentTarget.style.color = 'var(--dtv-muted)' } }}
                >
                  <svg width="8" height="8" viewBox="0 0 10 10" fill="none"><circle cx="5" cy="5" r="4" stroke="currentColor" strokeWidth="1.1"/><path d="M5 4.5v3M5 3h.01" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/></svg>
                  {showVideoInfo ? 'hide' : 'info'}
                </button>
                {showVideoInfo && (
                  <div className="panel-content" style={{ background: '#04080eee', border: '1px solid var(--dtv-border)', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '12px', minWidth: '130px', backdropFilter: 'blur(6px)' }}>
                    <div>
                      <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: 'var(--dtv-muted)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '6px' }}>Duration</div>
                      <div style={{ display: 'flex', gap: '3px' }}>
                        {[{ val: dispMins, unit: 'm' }, { val: dispSecs, unit: 's' }, { val: dispMs, unit: 'ms' }].map(({ val, unit }) => (
                          <div key={unit} style={{ flex: unit === 'ms' ? 1.4 : 1, border: '1px solid var(--dtv-border)', background: 'var(--dtv-bg)', padding: '5px 3px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--dtv-text)', fontFamily: 'var(--font-syne), sans-serif', lineHeight: 1 }}>{val}{unit}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: 'var(--dtv-muted)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '6px' }}>Format</div>
                      <div style={{ display: 'flex', gap: '3px' }}>
                        <div style={{ border: '1px solid var(--dtv-border)', background: 'var(--dtv-bg)', padding: '3px 7px', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-text)', fontWeight: 600 }}>{form.aspectRatio}</div>
                        <div style={{ border: '1px solid var(--dtv-border)', background: 'var(--dtv-bg)', padding: '3px 7px', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-text)', fontWeight: 600 }}>{form.quality}</div>
                      </div>
                    </div>
                    {showCanvas && (
                      <div>
                        <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: 'var(--dtv-muted)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '4px' }}>Cards</div>
                        <div style={{ fontFamily: 'var(--font-syne), sans-serif', fontSize: '15px', fontWeight: 800, color: 'var(--dtv-text)', lineHeight: 1 }}>{filledRows.length}</div>
                        <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: 'var(--dtv-surface-2)', letterSpacing: '0.04em', marginTop: '2px' }}>of {template.rowCap} max</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* ── CANVAS RESIZE HANDLE ── */}
            <div
              onMouseDown={e => {
                e.preventDefault()
                canvasResizeStartRef.current = { y: e.clientY, h: canvasContainerRef.current?.offsetHeight ?? 400 }
                setCanvasResizing(true)
              }}
              onMouseEnter={e => { if (!canvasResizing) e.currentTarget.style.background = `${ac}40` }}
              onMouseLeave={e => { if (!canvasResizing) e.currentTarget.style.background = 'transparent' }}
              style={{ height: '5px', cursor: 'row-resize', background: canvasResizing ? `${ac}60` : 'transparent', transition: 'background 0.15s', flexShrink: 0, zIndex: 5 }}
            />

            {/* ── TOOLBAR ── */}
            <div style={{ flexShrink: 0, borderTop: '1px solid var(--dtv-border)', background: 'var(--dtv-bg-darker)', height: '46px', display: 'flex', alignItems: 'center', padding: '0 12px', gap: '2px' }}>
              {/* Time */}
              <div style={{ width: '1px', height: '20px', background: 'var(--dtv-border)', margin: '0 8px' }} />
              <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px', color: 'var(--dtv-muted)', letterSpacing: '0.04em', minWidth: '86px' }}>
                {Math.floor(currentFrame / 30 / 60).toString().padStart(2, '0')}:{String(Math.floor(currentFrame / 30) % 60).padStart(2, '0')}
                <span style={{ opacity: 0.45 }}> / {dispMins.toString().padStart(2, '0')}:{String(dispSecs).padStart(2, '0')}</span>
              </span>

              <div style={{ flex: 1 }} />

              {/* Center: playback */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1px' }}>
                <button title="Previous card" onClick={() => { playerRef.current?.pause(); setIsPreviewPlaying(false); const prev = [...cardEnterFrames].reverse().find(f => f < currentFrame - 1) ?? 0; playerRef.current?.seekTo(prev); setCurrentFrame(prev) }} style={{ background: 'none', border: '1px solid transparent', color: 'var(--dtv-surface-2)', cursor: 'pointer', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '2px', transition: 'color 0.15s' }} onMouseEnter={e => e.currentTarget.style.color = 'var(--dtv-dim)'} onMouseLeave={e => e.currentTarget.style.color = 'var(--dtv-surface-2)'}>
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M12.5 4l-7 4 7 4V4z" fill="currentColor" opacity="0.7"/><rect x="3" y="4" width="2" height="8" rx="0.5" fill="currentColor"/></svg>
                </button>
                <button title="Next card" onClick={() => { playerRef.current?.pause(); setIsPreviewPlaying(false); const next = cardEnterFrames.find(f => f > currentFrame) ?? Math.max(previewDuration - 1, 0); playerRef.current?.seekTo(next); setCurrentFrame(next) }} style={{ background: 'none', border: '1px solid transparent', color: 'var(--dtv-surface-2)', cursor: 'pointer', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '2px', transition: 'color 0.15s' }} onMouseEnter={e => e.currentTarget.style.color = 'var(--dtv-dim)'} onMouseLeave={e => e.currentTarget.style.color = 'var(--dtv-surface-2)'}>
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M3.5 4l7 4-7 4V4z" fill="currentColor" opacity="0.7"/><rect x="11" y="4" width="2" height="8" rx="0.5" fill="currentColor"/></svg>
                </button>
                <button onClick={togglePreview} disabled={!showCanvas} title="Play / Pause"
                  style={{ background: 'none', border: '1px solid transparent', color: isPreviewPlaying ? ac : 'var(--dtv-text)', cursor: showCanvas ? 'pointer' : 'not-allowed', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: showCanvas ? 1 : 0.3, transition: 'color 0.15s', borderRadius: '2px' }}>
                  {isPreviewPlaying
                    ? <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="2" y="2" width="3.5" height="10" rx="0.5" fill="currentColor"/><rect x="8.5" y="2" width="3.5" height="10" rx="0.5" fill="currentColor"/></svg>
                    : <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 2l9 5-9 5V2z" fill="currentColor"/></svg>
                  }
                </button>
                <button title={isMuted ? 'Unmute' : 'Mute'} onClick={() => { if (isMuted) { playerRef.current?.unmute(); } else { playerRef.current?.mute(); } setIsMuted(m => !m) }} style={{ background: 'none', border: '1px solid transparent', color: isMuted ? ac : 'var(--dtv-surface-2)', cursor: 'pointer', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '2px', transition: 'color 0.15s' }} onMouseEnter={e => e.currentTarget.style.color = 'var(--dtv-dim)'} onMouseLeave={e => e.currentTarget.style.color = isMuted ? ac : 'var(--dtv-surface-2)'}>
                  {isMuted
                    ? <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M4 6H2v4h2l4 3V3L4 6z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/><path d="M11 5l4 4M15 5l-4 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                    : <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M4 6H2v4h2l4 3V3L4 6z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/><path d="M11 5.5a4 4 0 0 1 0 5M9 7a2 2 0 0 1 0 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                  }
                </button>
              </div>

              <div style={{ flex: 1 }} />

              {/* Right: undo/redo + zoom */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1px' }}>
                <button title="Undo" disabled={rowsHistory.length === 0} onClick={handleUndoRows} style={{ background: 'none', border: '1px solid transparent', color: 'var(--dtv-surface-2)', cursor: rowsHistory.length === 0 ? 'not-allowed' : 'pointer', opacity: rowsHistory.length === 0 ? 0.35 : 1, width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '2px', transition: 'color 0.15s' }}
                  onMouseEnter={e => { if (rowsHistory.length > 0) e.currentTarget.style.color = 'var(--dtv-dim)' }}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--dtv-surface-2)'}
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M3 8.5V5l-1.5 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/><path d="M3 5a5 5 0 1 1-1 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                </button>
                <button title="Redo" disabled={rowsRedoStack.length === 0} onClick={handleRedoRows} style={{ background: 'none', border: '1px solid transparent', color: 'var(--dtv-surface-2)', cursor: rowsRedoStack.length === 0 ? 'not-allowed' : 'pointer', opacity: rowsRedoStack.length === 0 ? 0.35 : 1, width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '2px', transition: 'color 0.15s' }}
                  onMouseEnter={e => { if (rowsRedoStack.length > 0) e.currentTarget.style.color = 'var(--dtv-dim)' }}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--dtv-surface-2)'}
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M13 8.5V5l1.5 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/><path d="M13 5a5 5 0 1 0 1 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                </button>
                <div style={{ width: '1px', height: '20px', background: 'var(--dtv-border)', margin: '0 4px' }} />
                <button title="Zoom out" disabled={canvasZoom <= 0.25} onClick={() => setCanvasZoom(z => Math.max(0.25, +(z - 0.25).toFixed(2)))} style={{ background: 'none', border: '1px solid transparent', color: 'var(--dtv-surface-2)', cursor: canvasZoom <= 0.25 ? 'not-allowed' : 'pointer', opacity: canvasZoom <= 0.25 ? 0.35 : 1, width: '26px', height: '26px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '2px', transition: 'color 0.15s' }}
                  onMouseEnter={e => { if (canvasZoom > 0.25) e.currentTarget.style.color = 'var(--dtv-dim)' }}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--dtv-surface-2)'}
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.2"/><path d="M4.5 7h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                </button>
                <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', width: '30px', textAlign: 'center', userSelect: 'none' }}>{Math.round(canvasZoom * 100)}%</span>
                <button title="Zoom in" disabled={canvasZoom >= 4} onClick={() => setCanvasZoom(z => Math.min(4, +(z + 0.25).toFixed(2)))} style={{ background: 'none', border: '1px solid transparent', color: 'var(--dtv-surface-2)', cursor: canvasZoom >= 4 ? 'not-allowed' : 'pointer', opacity: canvasZoom >= 4 ? 0.35 : 1, width: '26px', height: '26px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '2px', transition: 'color 0.15s' }}
                  onMouseEnter={e => { if (canvasZoom < 4) e.currentTarget.style.color = 'var(--dtv-dim)' }}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--dtv-surface-2)'}
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.2"/><path d="M4.5 7h5M7 4.5v5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                </button>
              </div>
            </div>

            {/* ── TIMELINE ── */}
            <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#030608', borderTop: '1px solid var(--dtv-bg-deep)' }}>
              {showCanvas ? (
                <>
                  {/* Scrubber row — circle playhead on a line */}
                  <div style={{ height: '18px', display: 'flex', flexShrink: 0, background: 'var(--dtv-bg-darker)', borderBottom: '1px solid var(--dtv-bg-deep)' }}>
                    <div style={{ width: '72px', flexShrink: 0, borderRight: '1px solid var(--dtv-bg-deep)' }} />
                    <div style={{ flex: 1, position: 'relative', overflow: 'visible' }}>
                      {/* Base line */}
                      <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: '1px', background: 'var(--dtv-border)', transform: 'translateY(-50%)' }} />
                      {/* Filled portion */}
                      <div style={{ position: 'absolute', top: '50%', left: 0, width: `${playPercent}%`, height: '2px', background: ac, transform: 'translateY(-50%)', transition: 'width 0.05s linear' }} />
                      {/* Circle playhead */}
                      <div style={{ position: 'absolute', top: '50%', left: `${playPercent}%`, transform: 'translate(-50%, -50%)', width: '12px', height: '12px', borderRadius: '50%', background: 'var(--dtv-bg)', border: `2px solid ${ac}`, zIndex: 4, transition: 'left 0.05s linear', pointerEvents: 'none' }} />
                      {/* Invisible seek input */}
                      <input
                        type="range"
                        min={0}
                        max={Math.max(previewDuration - 1, 0)}
                        value={currentFrame}
                        onChange={e => {
                          const f = parseInt(e.target.value)
                          setCurrentFrame(f)
                          if (isPreviewPlaying) { playerRef.current?.pause(); setIsPreviewPlaying(false) }
                          playerRef.current?.seekTo(f)
                        }}
                        style={{ position: 'absolute', inset: '-8px 0', opacity: 0, cursor: 'pointer', width: '100%', margin: 0, padding: 0 }}
                      />
                    </div>
                  </div>

                  {/* Track: composition */}
                  <div style={{ display: 'flex', alignItems: 'center', height: '34px', borderBottom: '1px solid var(--dtv-bg-deep)', background: 'var(--dtv-bg-darker)', flexShrink: 0 }}>
                    <div style={{ width: '72px', flexShrink: 0, padding: '0 10px', borderRight: '1px solid var(--dtv-bg-deep)', height: '100%', display: 'flex', alignItems: 'center', overflow: 'hidden' }}>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-text)', letterSpacing: '0.04em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {form.title || template.name}
                      </span>
                    </div>
                    <div
                      ref={timelineRef}
                      className="tl-track"
                      onMouseDown={e => { setTimelineDragging(true); seekToMouseX(e.clientX) }}
                      style={{ flex: 1, position: 'relative', cursor: timelineDragging ? 'grabbing' : 'pointer', overflow: 'hidden', userSelect: 'none', height: '100%', background: 'var(--dtv-bg-darker)', transition: 'background 0.15s' }}
                    >
                      {cardEnterFrames.map((startFrame, i) => {
                        const endFrame = cardEnterFrames[i + 1] ?? previewDuration
                        const segL = (startFrame / Math.max(previewDuration, 1)) * 100
                        const segW = ((endFrame - startFrame) / Math.max(previewDuration, 1)) * 100
                        return (
                          <div key={i} style={{ position: 'absolute', top: '5px', bottom: '5px', left: `${segL}%`, width: `${segW}%`, background: i % 2 === 0 ? `${ac}22` : `${ac}14`, borderLeft: `1px solid ${ac}35`, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                            <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: ac, opacity: 0.55, whiteSpace: 'nowrap', padding: '0 2px' }}>{i + 1}</span>
                          </div>
                        )
                      })}
                      {/* Playhead line */}
                      <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${playPercent}%`, width: '1px', background: ac, transform: 'translateX(-50%)', pointerEvents: 'none', zIndex: 4 }} />
                    </div>
                    <div style={{ width: '40px', flexShrink: 0, padding: '0 6px', textAlign: 'right', borderLeft: '1px solid var(--dtv-bg-deep)', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)', whiteSpace: 'nowrap' }}>{Math.round(previewDuration / 30)}s</span>
                    </div>
                  </div>
                </>
              ) : null}
            </div>

          </div>


        </div>

      </div>

      {panelResizing && <div style={{ position: 'fixed', inset: 0, cursor: 'col-resize', zIndex: 9999 }} />}
      {canvasResizing && <div style={{ position: 'fixed', inset: 0, cursor: 'row-resize', zIndex: 9999 }} />}

      {/* ── PAY MODAL ── */}
      {showPayModal && (
        <div onClick={e => { if (e.target === e.currentTarget) { setShowPayModal(false); setPayError(null) } }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, backdropFilter: 'blur(8px)' }}>
          <div style={{ background: '#fff', border: '1px solid #EBEBEB', borderRadius: '12px', width: '460px', maxHeight: '88vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,0.12)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid #EBEBEB', flexShrink: 0 }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#FF2020', letterSpacing: '0.12em', textTransform: 'uppercase' }}>Export MP4</span>
              <button onClick={() => { setShowPayModal(false); setPayError(null) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#999', fontSize: '16px', lineHeight: 1, padding: 0 }}>✕</button>
            </div>
            <div>
              {[
                { label: 'Template', value: template.name },
                { label: 'Title', value: form.title || 'Untitled' },
                { label: 'Color', value: isStatsCards ? form.theme : (THEMES.find(t => t.id === form.theme)?.label ?? form.theme) },
                { label: 'Aspect ratio', value: form.aspectRatio === '16:9' ? '16:9 (YouTube)' : '9:16 (Shorts)' },
                { label: 'Quality', value: form.quality },
                ...(isStatsCards ? [
                  { label: 'Cards', value: `${filledRows.length} stats` },
                  { label: 'Shape', value: form.cardShape.charAt(0).toUpperCase() + form.cardShape.slice(1) },
                  { label: 'Shape size', value: `${Math.round(form.cardSize * 100)}%` },
                  { label: 'Duration', value: form.durationSecs ? `${form.durationSecs}s` : `${naturalDurationSecs}s (auto)` },
                  { label: 'Font', value: form.typoFontFamily.charAt(0).toUpperCase() + form.typoFontFamily.slice(1) },
                ] : []),
                ...(isStatsCards ? [
                  { label: 'Slide', value: ({ right: '→ Right', left: '← Left', bottom: '↑ Bottom', fade: '✦ Fade' } as Record<string, string>)[form.slideDirection] },
                  { label: 'Bounce', value: form.bouncePreset.charAt(0).toUpperCase() + form.bouncePreset.slice(1) },
                  { label: 'Item Delay', value: `${form.staggerFrames}f` },
                  { label: 'Anim speed', value: form.animSpeed === 1 ? 'Normal' : form.animSpeed < 1 ? `${(1 / form.animSpeed).toFixed(1)}× faster` : `${form.animSpeed.toFixed(1)}× slower` },
                  { label: 'Count-up', value: form.countUp ? (form.countUpDurationSecs != null ? `On · ${form.countUpDurationSecs}s` : 'On (auto)') : 'Off' },
                  { label: 'Intro card', value: form.showIntro ? 'On' : 'Off' },
                ] : []),
                { label: 'Music', value: form.musicEnabled ? (musicFileName ? `Custom: ${musicFileName}` : 'Default track') : 'None' },
                { label: 'Format', value: 'MP4 · H.264' },
              ].map(({ label, value }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '10px 20px', borderBottom: '1px solid #EBEBEB' }}>
                  <span style={{ fontSize: '11px', color: '#999', letterSpacing: '0.04em', textTransform: 'uppercase' }}>{label}</span>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#111' }}>{value}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '13px 20px', background: `${ac}08`, borderBottom: `1px solid ${ac}20` }}>
                <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: ac, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Total</span>
                <span style={{ fontFamily: 'var(--font-syne), sans-serif', fontSize: '20px', fontWeight: 800, color: ac }}>${PRICE.toFixed(2)}</span>
              </div>
            </div>
            <div style={{ padding: '20px', flexShrink: 0 }}>
              <button onClick={handlePay} disabled={isPaying} className="pay-btn" style={{ background: isPaying ? `${ac}80` : ac, color: '#fff', border: 'none', cursor: isPaying ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: '15px', padding: '14px 32px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', borderRadius: '8px', boxShadow: '0 4px 16px rgba(255,32,32,0.24)' }}>
                {isPaying
                  ? <><svg width="14" height="14" viewBox="0 0 16 16" fill="none" style={{ animation: 'spin 0.8s linear infinite' }}><circle cx="8" cy="8" r="6" stroke="rgba(255,255,255,0.3)" strokeWidth="2"/><path d="M8 2a6 6 0 0 1 6 6" stroke="#fff" strokeWidth="2" strokeLinecap="round"/></svg>Queuing render…</>
                  : <><svg width="16" height="16" viewBox="0 0 18 18" fill="none"><rect x="1.5" y="4.5" width="15" height="10" rx="1" stroke="currentColor" strokeWidth="1.5"/><path d="M1.5 7.5h15" stroke="currentColor" strokeWidth="1.5"/></svg>Pay ${PRICE.toFixed(2)} & Render</>
                }
              </button>
              {payError && (
                <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#ef4444', textAlign: 'center', marginTop: '10px', padding: '8px 12px', border: '1px solid #ef444430', background: '#ef444408', letterSpacing: '0.04em' }}>
                  {payError}
                </div>
              )}
              <div style={{ fontSize: '12px', color: '#999', textAlign: 'center', marginTop: '12px' }}>
                Secured by Stripe · One-time payment · No subscription
              </div>
            </div>
          </div>
        </div>
      )}
      {expandCell && expandCell.kind === 'image' && (() => {
        const row = editableRows[expandCell.row]
        if (!row) return null
        return (
          <div onClick={e => { if (e.target === e.currentTarget) setExpandCell(null) }} onKeyDown={e => { if (e.key === 'Escape') setExpandCell(null) }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 110, backdropFilter: 'blur(8px)' }}>
            <div style={{ background: '#fff', border: '1px solid #EBEBEB', borderRadius: '12px', width: '380px', boxShadow: '0 20px 60px rgba(0,0,0,0.12)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', borderBottom: '1px solid #EBEBEB' }}>
                <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: ac, letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 700 }}>Image · Row {expandCell.row + 1}</span>
                <button onClick={() => setExpandCell(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#999', fontSize: '16px', lineHeight: 1, padding: 0 }}>✕</button>
              </div>
              <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ width: '100%', height: '110px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', background: '#F7F7F7', border: '1px solid #E8E8E8', borderRadius: '6px' }}>
                  {row.imageUploading
                    ? <svg width="16" height="16" viewBox="0 0 12 12" fill="none" style={{ animation: 'spin 1s linear infinite' }}><circle cx="6" cy="6" r="4.5" stroke="#E0E0E0" strokeWidth="1.5"/><path d="M6 1.5a4.5 4.5 0 0 1 4.5 4.5" stroke={ac} strokeWidth="1.5" strokeLinecap="round"/></svg>
                    : row.imagePreview
                      ? <img src={row.imagePreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> /* eslint-disable-line @next/next/no-img-element */
                      : <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: 'var(--dtv-muted)' }}>No image</span>
                  }
                </div>
                <button onClick={() => cardImageInputRefs.current[expandCell.row]?.click()} className="import-btn" style={{ background: 'none', border: '1px solid var(--dtv-border)', color: 'var(--dtv-dim)', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', letterSpacing: '0.08em', textTransform: 'uppercase', padding: '7px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
                  Upload file
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ flex: 1, height: '1px', background: '#EBEBEB' }} />
                  <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: 'var(--dtv-muted)' }}>OR</span>
                  <div style={{ flex: 1, height: '1px', background: '#EBEBEB' }} />
                </div>
                <input
                  type="url"
                  value={row.imageUrl ?? ''}
                  onChange={e => setRowImageUrl(expandCell.row, e.target.value)}
                  placeholder="https://example.com/image.jpg"
                  className="input-field"
                  style={{ fontSize: '12px' }}
                  onKeyDown={e => { if (e.key === 'Escape') setExpandCell(null) }}
                />
                {row.imagePreview && (
                  <button onClick={() => setEditableRows(rows => rows.map((r, ri) => ri === expandCell.row ? { ...r, imageUrl: undefined, imagePreview: undefined } : r))} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', letterSpacing: '0.04em', padding: 0, textAlign: 'left' }}>Remove image</button>
                )}
              </div>
              <div style={{ padding: '0 18px 16px', display: 'flex', justifyContent: 'flex-end' }}>
                <button onClick={() => setExpandCell(null)} style={{ background: ac, color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '12px', padding: '8px 16px', borderRadius: '6px' }}>Done</button>
              </div>
            </div>
          </div>
        )
      })()}
      {expandCell && expandCell.kind !== 'image' && (() => {
        const label = expandCell.kind === 'tpl' ? expandCell.label : expandCell.col
        const value = expandCell.kind === 'tpl'
          ? editableRows[expandCell.row]?.[expandCell.field] ?? ''
          : editableGenericRows?.[expandCell.row]?.[expandCell.col] ?? ''
        const onChange = (v: string) => {
          if (expandCell.kind === 'tpl') updateRow(expandCell.row, expandCell.field, v)
          else updateGenericRow(expandCell.row, expandCell.col, v)
        }
        return (
          <div onClick={e => { if (e.target === e.currentTarget) setExpandCell(null) }} onKeyDown={e => { if (e.key === 'Escape') setExpandCell(null) }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 110, backdropFilter: 'blur(8px)' }}>
            <div style={{ background: '#fff', border: '1px solid #EBEBEB', borderRadius: '12px', width: '420px', boxShadow: '0 20px 60px rgba(0,0,0,0.12)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', borderBottom: '1px solid #EBEBEB' }}>
                <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: ac, letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 700 }}>{label} · Row {expandCell.row + 1}</span>
                <button onClick={() => setExpandCell(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#999', fontSize: '16px', lineHeight: 1, padding: 0 }}>✕</button>
              </div>
              <div style={{ padding: '16px 18px' }}>
                <textarea
                  autoFocus
                  value={value}
                  onChange={e => onChange(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Escape') setExpandCell(null) }}
                  rows={6}
                  style={{ background: '#fff', border: '1px solid #E8E8E8', color: '#333', fontFamily: 'var(--font-jakarta), sans-serif', fontSize: '13px', padding: '10px 12px', outline: 'none', boxSizing: 'border-box', width: '100%', resize: 'vertical', borderRadius: '6px', lineHeight: 1.55 }}
                  onFocus={e => (e.currentTarget.style.borderColor = `${ac}70`)}
                  onBlur={e => (e.currentTarget.style.borderColor = '#E8E8E8')}
                />
              </div>
              <div style={{ padding: '0 18px 16px', display: 'flex', justifyContent: 'flex-end' }}>
                <button onClick={() => setExpandCell(null)} style={{ background: ac, color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '12px', padding: '8px 16px', borderRadius: '6px' }}>Done</button>
              </div>
            </div>
          </div>
        )
      })()}
    </>
  )
}
