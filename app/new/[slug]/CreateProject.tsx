'use client'

import React, { useState, useRef, useCallback } from 'react'
import Link from 'next/link'
import { Player, PlayerRef } from '@remotion/player'
import {
  StatsCards,
  calcStatsCardsDuration,
  calcNaturalDurationSecs,
  DEFAULT_TYPOGRAPHY,
} from '@/app/remotion/templates/StatsCards'
import type { CardShape, FontFamily, TypographyConfig } from '@/app/remotion/templates/StatsCards'
import type { Template } from '@/app/lib/templates'

interface Props {
  template: Template
}

type Quality = '720p' | '1080p' | '1440p' | '4K'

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
  durationSecs: number | null
  typoFontFamily: FontFamily
  typoStatColor: string
  typoSublabelColor: string
  typoTitleColor: string
  typoDescColor: string
  typoStatScale: number
  typoSublabelScale: number
  typoTitleScale: number
  typoDescScale: number
}

type EditableRow = {
  stat: string
  sublabel: string
  title: string
  description: string
  imageUrl?: string
  imagePreview?: string
  imageUploading?: boolean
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
  { id: 'default' as const, label: 'Default', bg: '#070b12', accent: '#00d4ff' },
  { id: 'light' as const, label: 'Light', bg: '#f4f6fa', accent: '#0066cc' },
  { id: 'neon' as const, label: 'Neon', bg: '#030508', accent: '#00ff88' },
]

const PRICE = 5.00
const emptyRow = (): EditableRow => ({ stat: '', sublabel: '', title: '', description: '' })

function SectionHeader({
  label,
  expanded,
  onToggle,
  accent,
  badge,
}: {
  label: string
  expanded: boolean
  onToggle: () => void
  accent: string
  badge?: string
}) {
  return (
    <button
      onClick={onToggle}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        padding: '11px 16px',
        background: 'none',
        border: 'none',
        borderBottom: '1px solid #1a2638',
        cursor: 'pointer',
        textAlign: 'left',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: expanded ? '#c8d4e8' : '#7a94b0', letterSpacing: '0.14em', textTransform: 'uppercase' }}>
          {label}
        </span>
        {badge && (
          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: accent, background: `${accent}18`, padding: '1px 6px', letterSpacing: '0.06em' }}>
            {badge}
          </span>
        )}
      </div>
      <svg
        width="10"
        height="10"
        viewBox="0 0 10 10"
        fill="none"
        style={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', color: expanded ? accent : '#2a3a50', flexShrink: 0 }}
      >
        <path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

export function CreateProject({ template }: Props) {
  const isStatsCards = template.slug === 'stats-cards'
  const accentColor = template.accentColor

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
    durationSecs: null,
    typoFontFamily: DEFAULT_TYPOGRAPHY.fontFamily,
    typoStatColor: DEFAULT_TYPOGRAPHY.statColor,
    typoSublabelColor: DEFAULT_TYPOGRAPHY.sublabelColor,
    typoTitleColor: DEFAULT_TYPOGRAPHY.titleColor,
    typoDescColor: DEFAULT_TYPOGRAPHY.descriptionColor,
    typoStatScale: DEFAULT_TYPOGRAPHY.statFontScale,
    typoSublabelScale: DEFAULT_TYPOGRAPHY.sublabelFontScale,
    typoTitleScale: DEFAULT_TYPOGRAPHY.titleFontScale,
    typoDescScale: DEFAULT_TYPOGRAPHY.descriptionFontScale,
  })

  const [editableRows, setEditableRows] = useState<EditableRow[]>([emptyRow()])
  const [hoveredRow, setHoveredRow] = useState<number | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false)
  const [showPayModal, setShowPayModal] = useState(false)
  const [isPaying, setIsPaying] = useState(false)
  const [musicUploading, setMusicUploading] = useState(false)
  const [musicFileName, setMusicFileName] = useState<string | null>(null)
  const [sections, setSections] = useState({
    data: true,
    style: true,
    layout: false,
    audio: false,
    typography: false,
  })

  const playerRef = useRef<PlayerRef>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const musicFileInputRef = useRef<HTMLInputElement>(null)
  const cardImageInputRefs = useRef<Record<number, HTMLInputElement | null>>({})

  const toggleSection = (key: keyof typeof sections) =>
    setSections(s => ({ ...s, [key]: !s[key] }))

  const togglePreview = useCallback(() => {
    if (isPreviewPlaying) {
      playerRef.current?.pause()
      setIsPreviewPlaying(false)
    } else {
      playerRef.current?.seekTo(0)
      playerRef.current?.play()
      setIsPreviewPlaying(true)
    }
  }, [isPreviewPlaying])

  const addRow = useCallback(() => {
    if (editableRows.length >= template.rowCap) return
    setEditableRows(rows => [...rows, emptyRow()])
  }, [editableRows.length, template.rowCap])

  const updateRow = useCallback((index: number, field: 'stat' | 'sublabel' | 'title' | 'description', value: string) => {
    setEditableRows(rows => rows.map((r, i) => i === index ? { ...r, [field]: value } : r))
  }, [])

  const removeRow = useCallback((index: number) => {
    setEditableRows(rows => {
      const updated = rows.filter((_, i) => i !== index)
      return updated.length === 0 ? [emptyRow()] : updated
    })
  }, [])

  const handleExcelUpload = useCallback(async (file: File) => {
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      setForm(f => ({ ...f, errors: { file: 'Upload a .xlsx file' } }))
      return
    }
    setForm(f => ({ ...f, file, errors: null, parsedRows: null }))
    const fd = new FormData()
    fd.append('file', file)
    fd.append('slug', template.slug)
    const res = await fetch('/api/validate-sheet', { method: 'POST', body: fd })
    const data = await res.json()
    if (!data.valid) {
      setForm(f => ({ ...f, errors: { file: data.errors?.join(' · ') ?? 'Invalid file' }, parsedRows: null }))
    } else {
      setForm(f => ({ ...f, errors: null, parsedRows: data.rows }))
      if (isStatsCards) {
        const imported = (data.rows as Record<string, unknown>[]).map(r => ({
          ...emptyRow(),
          stat: String(r.stat ?? ''),
          sublabel: String(r.sublabel ?? ''),
          title: String(r.title ?? ''),
          description: String(r.description ?? ''),
        }))
        setEditableRows(imported)
      }
    }
  }, [template.slug, isStatsCards])

  const handleCardImageFile = useCallback(async (index: number, file: File) => {
    const preview = URL.createObjectURL(file)
    setEditableRows(rows => rows.map((r, i) =>
      i === index ? { ...r, imagePreview: preview, imageUploading: true } : r
    ))
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch('/api/upload-card-image', { method: 'POST', body: fd })
    const data = await res.json()
    setEditableRows(rows => rows.map((r, i) =>
      i === index ? { ...r, imageUploading: false, imageUrl: data.url ?? r.imageUrl } : r
    ))
  }, [])

  const handleMusicFile = useCallback(async (file: File) => {
    setMusicUploading(true)
    setMusicFileName(file.name)
    setForm(f => ({ ...f, musicUrl: null }))
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch('/api/upload-audio', { method: 'POST', body: fd })
    const data = await res.json()
    setForm(f => ({ ...f, musicUrl: data.url ?? null }))
    setMusicUploading(false)
  }, [])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleExcelUpload(file)
  }, [handleExcelUpload])

  const filledRows = editableRows.filter(r =>
    r.stat.trim() || r.sublabel.trim() || r.title.trim() || r.description.trim()
  )

  const previewRows = filledRows.map(({ stat, sublabel, title, description, imageUrl }) =>
    imageUrl ? { stat, sublabel, title, description, imageUrl } : { stat, sublabel, title, description }
  )

  const isVertical = form.aspectRatio === '9:16'
  const compW = isVertical ? 1080 : 1920
  const compH = isVertical ? 1920 : 1080
  const canvasW = isVertical ? 340 : 640
  const canvasH = isVertical ? Math.round(340 * 1920 / 1080) : Math.round(640 * 1080 / 1920)

  const naturalDurationSecs = calcNaturalDurationSecs(previewRows, form.aspectRatio, form.cardSize)
  const previewDuration = calcStatsCardsDuration(previewRows, form.aspectRatio, form.cardSize, form.durationSecs ?? undefined)
  const previewTypography: Partial<TypographyConfig> = {
    fontFamily: form.typoFontFamily,
    statColor: form.typoStatColor,
    sublabelColor: form.typoSublabelColor,
    titleColor: form.typoTitleColor,
    descriptionColor: form.typoDescColor,
    statFontScale: form.typoStatScale,
    sublabelFontScale: form.typoSublabelScale,
    titleFontScale: form.typoTitleScale,
    descriptionFontScale: form.typoDescScale,
  }

  const showCanvas = previewRows.length > 0
  const dataReady = filledRows.length > 0 && filledRows.every(r =>
    r.stat.trim() && r.sublabel.trim() && r.title.trim() && r.description.trim()
  )
  const canRender = dataReady && form.title.trim().length > 0

  const handlePay = async () => {
    if (!canRender || isPaying) return
    setIsPaying(true)
    let redirecting = false
    try {
      const sheetData = filledRows.map(({ stat, sublabel, title, description, imageUrl }) =>
        imageUrl ? { stat, sublabel, title, description, imageUrl } : { stat, sublabel, title, description }
      )
      const resolvedMusicUrl = form.musicEnabled
        ? (form.musicUrl ?? ('defaultMusicUrl' in template ? (template as Record<string, unknown>).defaultMusicUrl as string : null))
        : null
      const createRes = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateId: template.slug,
          title: form.title.trim(),
          theme: form.theme,
          aspectRatio: form.aspectRatio,
          quality: form.quality,
          sheetData,
          musicUrl: resolvedMusicUrl,
          musicVolume: form.musicVolume,
          cardShape: form.cardShape,
          cardSize: form.cardSize,
          durationSecs: form.durationSecs,
          typography: previewTypography,
        }),
      })
      if (!createRes.ok) return
      const { projectId } = await createRes.json()
      const checkoutRes = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      })
      if (!checkoutRes.ok) return
      const { url } = await checkoutRes.json()
      redirecting = true
      window.location.href = url
    } finally {
      if (!redirecting) setIsPaying(false)
    }
  }

  return (
    <>
      <style>{`
        .panel-scroll::-webkit-scrollbar { width: 3px; }
        .panel-scroll::-webkit-scrollbar-track { background: transparent; }
        .panel-scroll::-webkit-scrollbar-thumb { background: #1a2638; border-radius: 2px; }
        .drop-zone { transition: border-color 0.2s, background 0.2s; }
        .drop-zone.dragging { border-color: ${accentColor} !important; background: ${accentColor}0d !important; }
        .cell-input {
          background: transparent; border: none; color: #c8d4e8;
          font-family: var(--font-syne), sans-serif; font-size: 11px;
          padding: 7px 8px; outline: none; width: 100%; height: 100%;
          box-sizing: border-box; display: block;
        }
        .cell-input:focus { background: ${accentColor}06; }
        .cell-input::placeholder { color: #1e2e42; }
        .tbl-row:focus-within { background: #0b1221 !important; }
        .input-field {
          background: #0a0f1a; border: 1px solid #1a2638; color: #c8d4e8;
          font-family: var(--font-syne), sans-serif; font-size: 13px;
          padding: 10px 14px; outline: none; width: 100%; box-sizing: border-box;
          transition: border-color 0.15s;
        }
        .input-field:focus { border-color: ${accentColor}60; }
        .input-field::placeholder { color: #2a3a50; }
        .import-btn { transition: border-color 0.15s, color 0.15s, background 0.15s; }
        .import-btn:hover { border-color: ${accentColor}60 !important; color: ${accentColor} !important; background: ${accentColor}08 !important; }
        .add-row-btn { transition: color 0.15s, background 0.15s; }
        .add-row-btn:hover:not(:disabled) { color: ${accentColor} !important; background: ${accentColor}06 !important; }
        .add-row-btn:disabled { opacity: 0.25; cursor: not-allowed; }
        .theme-swatch { transition: transform 0.15s; cursor: pointer; }
        .theme-swatch:hover { transform: scale(1.06); }
        .theme-swatch.active { box-shadow: 0 0 0 2px #070b12, 0 0 0 3px ${accentColor}; }
        .ratio-btn { transition: background 0.15s, color 0.15s, border-color 0.15s; cursor: pointer; }
        .ratio-btn.active { background: ${accentColor}18; border-color: ${accentColor}60; color: ${accentColor}; }
        .img-cell:hover .img-cell-remove { display: flex !important; }
        .pay-btn { transition: filter 0.15s, transform 0.15s; clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px)); }
        .pay-btn:hover:not(:disabled) { filter: brightness(1.1); transform: translateY(-1px); }
        .pay-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .render-btn { transition: background 0.15s, color 0.15s; clip-path: polygon(0 0, calc(100% - 7px) 0, 100% 7px, 100% 100%, 7px 100%, 0 calc(100% - 7px)); }
        .render-btn:disabled { opacity: 0.35; cursor: not-allowed; }
        .canvas-overlay { transition: opacity 0.2s; }
        .canvas-overlay:hover { opacity: 1 !important; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>

      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#070b12', fontFamily: 'var(--font-syne), sans-serif', color: '#c8d4e8', overflow: 'hidden' }}>

        {/* ── TOP BAR ── */}
        <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px', height: '50px', borderBottom: '1px solid #1a2638', flexShrink: 0, background: '#070b12', zIndex: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <Link
              href="/templates"
              style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px', color: '#00d4ff', letterSpacing: '0.18em', textTransform: 'uppercase', textDecoration: 'none' }}
            >
              DATA<span style={{ color: '#243248' }}>▸</span>VIDEO
            </Link>
            <span style={{ color: '#1a2638', fontSize: '12px' }}>|</span>
            <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#4a607a', letterSpacing: '0.06em' }}>
              {template.name}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {showCanvas && (
              <button
                onClick={togglePreview}
                style={{
                  background: isPreviewPlaying ? `${accentColor}18` : 'none',
                  border: `1px solid ${isPreviewPlaying ? accentColor : '#1a2638'}`,
                  color: isPreviewPlaying ? accentColor : '#7a94b0',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-jetbrains), monospace',
                  fontSize: '10px',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  padding: '7px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  transition: 'all 0.15s',
                }}
              >
                {isPreviewPlaying ? (
                  <>
                    <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                      <rect x="1" y="1" width="2.5" height="7" rx="0.4" fill="currentColor"/>
                      <rect x="5.5" y="1" width="2.5" height="7" rx="0.4" fill="currentColor"/>
                    </svg>
                    Pause
                  </>
                ) : (
                  <>
                    <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                      <path d="M1.5 1l6.5 3.5-6.5 3.5V1z" fill="currentColor"/>
                    </svg>
                    Preview
                  </>
                )}
              </button>
            )}
            <button
              onClick={() => setShowPayModal(true)}
              disabled={!canRender}
              className="render-btn"
              style={{
                background: canRender ? accentColor : '#1a2638',
                color: canRender ? '#070b12' : '#2a3a50',
                border: 'none',
                cursor: canRender ? 'pointer' : 'not-allowed',
                fontFamily: 'var(--font-syne), sans-serif',
                fontWeight: 700,
                fontSize: '13px',
                letterSpacing: '0.02em',
                padding: '8px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
              }}
            >
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                <circle cx="6.5" cy="6.5" r="5" stroke="currentColor" strokeWidth="1.3"/>
                <path d="M4.5 4l5 2.5-5 2.5V4z" fill="currentColor"/>
              </svg>
              Render · ${PRICE.toFixed(2)}
            </button>
          </div>
        </nav>

        {/* ── BODY ── */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

          {/* ── LEFT PANEL ── */}
          <aside
            className="panel-scroll"
            style={{
              width: '360px',
              flexShrink: 0,
              borderRight: '1px solid #1a2638',
              overflowY: 'auto',
              overflowX: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              background: '#070b12',
            }}
          >
            {/* Title (pinned at top) */}
            <div style={{ padding: '12px 16px', borderBottom: '1px solid #1a2638' }}>
              <input
                type="text"
                className="input-field"
                placeholder="Video title…"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                style={{ fontSize: '14px', fontWeight: 600 }}
              />
              {!form.title.trim() && dataReady && (
                <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: accentColor, marginTop: '6px', letterSpacing: '0.06em' }}>
                  Title required to render
                </div>
              )}
            </div>

            {/* DATA */}
            <SectionHeader
              label="Data"
              expanded={sections.data}
              onToggle={() => toggleSection('data')}
              accent={accentColor}
              badge={filledRows.length > 0 ? `${filledRows.length} rows` : undefined}
            />
            {sections.data && (
              <div style={{ borderBottom: '1px solid #1a2638' }}>
                {isStatsCards ? (
                  <>
                    {/* Toolbar */}
                    <div
                      className={`drop-zone${isDragging ? ' dragging' : ''}`}
                      onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={onDrop}
                      style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 12px', borderBottom: '1px solid #1a2638', background: '#060a10' }}
                    >
                      <button
                        className="import-btn"
                        onClick={() => fileInputRef.current?.click()}
                        style={{ background: 'none', border: '1px solid #1a2638', color: '#7a94b0', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', letterSpacing: '0.08em', textTransform: 'uppercase', padding: '4px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
                      >
                        <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                          <path d="M6 8V2M3.5 5.5L6 8l2.5-2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M1 10h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                        </svg>
                        Import
                      </button>
                      <a
                        href={`/templates/${template.slug}.xlsx`}
                        download
                        style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#2a3a50', letterSpacing: '0.04em', textDecoration: 'none', transition: 'color 0.1s' }}
                        onMouseEnter={e => (e.currentTarget.style.color = '#4a607a')}
                        onMouseLeave={e => (e.currentTarget.style.color = '#2a3a50')}
                      >
                        template.xlsx
                      </a>
                      {form.errors?.file && (
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: '#ef4444' }}>⚠ {form.errors.file}</span>
                      )}
                      <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: filledRows.length >= template.rowCap ? accentColor : '#2a3a50' }}>
                        {filledRows.length}/{template.rowCap}
                      </span>
                    </div>

                    {/* Table */}
                    <div style={{ overflowX: 'auto' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '22px 68px 76px 84px 1fr 36px 22px', background: '#060a10', borderBottom: '1px solid #1a2638', minWidth: '440px' }}>
                        {['#', 'STAT', 'SUBL', 'TITLE', 'DESC', 'IMG', ''].map((col, ci) => (
                          <div key={ci} style={{ padding: '5px 7px', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: '#2a3a50', letterSpacing: '0.1em', textTransform: 'uppercase', borderRight: ci < 6 ? '1px solid #111c2e' : 'none', display: 'flex', alignItems: 'center' }}>
                            {col}
                          </div>
                        ))}
                      </div>

                      {editableRows.map((row, i) => {
                        const isEmpty = !row.stat.trim() && !row.sublabel.trim() && !row.title.trim() && !row.description.trim()
                        const isPartial = !isEmpty && !(row.stat.trim() && row.sublabel.trim() && row.title.trim() && row.description.trim())
                        const isLast = i === editableRows.length - 1
                        return (
                          <div
                            key={i}
                            className="tbl-row"
                            style={{ display: 'grid', gridTemplateColumns: '22px 68px 76px 84px 1fr 36px 22px', background: '#090e19', borderBottom: isLast ? 'none' : '1px solid #111c2e', borderLeft: isPartial ? `2px solid ${accentColor}50` : '2px solid transparent', minWidth: '440px' }}
                            onMouseEnter={() => setHoveredRow(i)}
                            onMouseLeave={() => setHoveredRow(null)}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', borderRight: '1px solid #111c2e', color: accentColor, fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', opacity: isEmpty ? 0.2 : 0.6, userSelect: 'none' }}>
                              {i + 1}
                            </div>
                            {(['stat', 'sublabel', 'title', 'description'] as const).map(field => (
                              <div key={field} style={{ borderRight: '1px solid #111c2e' }}>
                                <input
                                  className="cell-input"
                                  value={row[field]}
                                  onChange={e => updateRow(i, field, e.target.value)}
                                  placeholder={isEmpty ? { stat: '1%', sublabel: 'label', title: 'Title', description: 'Description' }[field] : ''}
                                />
                              </div>
                            ))}
                            {/* IMG */}
                            <div style={{ borderRight: '1px solid #111c2e', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <div
                                className="img-cell"
                                onClick={() => cardImageInputRefs.current[i]?.click()}
                                style={{ width: '26px', height: '20px', cursor: 'pointer', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', background: '#0a0f1a', border: `1px solid ${row.imagePreview ? `${accentColor}40` : '#1a2638'}` }}
                              >
                                {row.imageUploading ? (
                                  <svg width="9" height="9" viewBox="0 0 12 12" fill="none" style={{ animation: 'spin 1s linear infinite' }}>
                                    <circle cx="6" cy="6" r="4.5" stroke="#1a2638" strokeWidth="1.5"/>
                                    <path d="M6 1.5a4.5 4.5 0 0 1 4.5 4.5" stroke={accentColor} strokeWidth="1.5" strokeLinecap="round"/>
                                  </svg>
                                ) : row.imagePreview ? (
                                  <>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={row.imagePreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    <button
                                      className="img-cell-remove"
                                      onClick={e => { e.stopPropagation(); setEditableRows(rows => rows.map((r, ri) => ri === i ? { ...r, imageUrl: undefined, imagePreview: undefined } : r)) }}
                                      style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.65)', border: 'none', color: '#ef4444', cursor: 'pointer', display: 'none', alignItems: 'center', justifyContent: 'center', fontSize: '8px' }}
                                    >✕</button>
                                  </>
                                ) : (
                                  <svg width="9" height="9" viewBox="0 0 12 12" fill="none" style={{ color: '#1e2e42' }}>
                                    <rect x="0.5" y="2" width="11" height="8" rx="1" stroke="currentColor" strokeWidth="1"/>
                                    <circle cx="4" cy="5.5" r="1.2" stroke="currentColor" strokeWidth="1"/>
                                    <path d="M0.5 9l2.5-2.5 2 2 1.5-1.5 3.5 3.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                                  </svg>
                                )}
                              </div>
                              <input ref={el => { cardImageInputRefs.current[i] = el }} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) handleCardImageFile(i, f); e.target.value = '' }} />
                            </div>
                            {/* Delete */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <button
                                onClick={() => removeRow(i)}
                                style={{ background: 'none', border: 'none', color: hoveredRow === i ? '#ef4444' : '#2a3a50', cursor: 'pointer', fontSize: '9px', width: '16px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, transition: 'color 0.15s' }}
                              >✕</button>
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    <button
                      className="add-row-btn"
                      onClick={addRow}
                      disabled={editableRows.length >= template.rowCap}
                      style={{ background: 'none', border: 'none', borderTop: '1px solid #1a2638', color: '#2a3a50', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', letterSpacing: '0.08em', textTransform: 'uppercase', padding: '8px 12px', cursor: 'pointer', width: '100%', display: 'flex', alignItems: 'center', gap: '5px' }}
                    >
                      <svg width="8" height="8" viewBox="0 0 10 10" fill="none"><path d="M5 1v8M1 5h8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                      {editableRows.length >= template.rowCap ? `Max ${template.rowCap} rows` : 'Add row'}
                    </button>
                    <input ref={fileInputRef} type="file" accept=".xlsx,.xls" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && handleExcelUpload(e.target.files[0])} />
                  </>
                ) : (
                  <div style={{ padding: '12px 16px' }}>
                    <div
                      className={`drop-zone${isDragging ? ' dragging' : ''}`}
                      onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={onDrop}
                      onClick={() => fileInputRef.current?.click()}
                      style={{ border: `1px dashed ${form.file && !form.errors?.file ? `${accentColor}60` : '#1a2638'}`, background: '#0a0f1a', padding: '20px', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', textAlign: 'center' }}
                    >
                      <span style={{ fontSize: '13px', color: '#4a607a', fontWeight: 600 }}>
                        {form.file && !form.errors?.file ? form.file.name : 'Drop .xlsx here'}
                      </span>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#2a3a50' }}>or click to browse</span>
                    </div>
                    <input ref={fileInputRef} type="file" accept=".xlsx,.xls" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && handleExcelUpload(e.target.files[0])} />
                    {form.errors?.file && <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#ef4444', marginTop: '8px' }}>⚠ {form.errors.file}</div>}
                  </div>
                )}
              </div>
            )}

            {/* STYLE */}
            <SectionHeader label="Style" expanded={sections.style} onToggle={() => toggleSection('style')} accent={accentColor} />
            {sections.style && (
              <div style={{ padding: '16px', borderBottom: '1px solid #1a2638', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>
                    {isStatsCards ? 'Card color' : 'Theme'}
                  </div>
                  {isStatsCards ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {CARD_COLORS.map(c => (
                          <button key={c.hex} onClick={() => setForm(f => ({ ...f, theme: c.hex }))} className={`theme-swatch${form.theme === c.hex ? ' active' : ''}`} style={{ background: 'none', border: 'none', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
                            <div style={{ width: '34px', height: '20px', background: c.hex, border: `2px solid ${form.theme === c.hex ? '#e8edf5' : 'transparent'}`, outline: `1px solid ${form.theme === c.hex ? '#e8edf5' : '#1a2638'}` }} />
                            <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: form.theme === c.hex ? '#e8edf5' : '#4a607a', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{c.label}</span>
                          </button>
                        ))}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <input type="color" value={/^#[0-9a-f]{6}$/i.test(form.theme) ? form.theme : '#8b2020'} onChange={e => setForm(f => ({ ...f, theme: e.target.value }))} style={{ width: '28px', height: '22px', border: '1px solid #1a2638', background: 'none', cursor: 'pointer', padding: '2px' }} />
                        <input type="text" value={/^#[0-9a-f]{6}$/i.test(form.theme) ? form.theme : '#8b2020'} onChange={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) setForm(f => ({ ...f, theme: e.target.value })) }} placeholder="#8b2020" maxLength={7} className="input-field" style={{ width: '88px', fontSize: '12px' }} />
                        <div style={{ width: '22px', height: '22px', background: /^#[0-9a-f]{6}$/i.test(form.theme) ? form.theme : '#8b2020', border: '1px solid #1a2638', flexShrink: 0 }} />
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {THEMES.map(t => (
                        <button key={t.id} onClick={() => setForm(f => ({ ...f, theme: t.id }))} className={`theme-swatch${form.theme === t.id ? ' active' : ''}`} style={{ background: 'none', border: 'none', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
                          <div style={{ width: '44px', height: '28px', background: t.bg, border: `1px solid ${form.theme === t.id ? accentColor : '#1a2638'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <div style={{ width: '14px', height: '2px', background: t.accent }} />
                          </div>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: form.theme === t.id ? '#e8edf5' : '#4a607a', letterSpacing: '0.07em', textTransform: 'uppercase' }}>{t.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {isStatsCards && (
                  <div>
                    <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>Card Shape</div>
                    <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                      {([
                        { id: 'hex', label: 'Hex' },
                        { id: 'circle', label: 'Circle' },
                        { id: 'diamond', label: 'Diamond' },
                        { id: 'square', label: 'Square' },
                        { id: 'pentagon', label: 'Pentagon' },
                        { id: 'star', label: 'Star' },
                      ] as { id: CardShape; label: string }[]).map(s => (
                        <button key={s.id} onClick={() => setForm(f => ({ ...f, cardShape: s.id }))} style={{ background: form.cardShape === s.id ? accentColor : '#0a0f1a', border: `1px solid ${form.cardShape === s.id ? accentColor : '#1a2638'}`, color: form.cardShape === s.id ? '#070b12' : '#4a607a', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', fontWeight: form.cardShape === s.id ? 700 : 400, letterSpacing: '0.06em', padding: '4px 10px', textTransform: 'uppercase' }}>
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isStatsCards && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Card Size</span>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: accentColor }}>{Math.round(form.cardSize * 100)}%</span>
                    </div>
                    <input type="range" min={0.5} max={1.5} step={0.05} value={form.cardSize} onChange={e => setForm(f => ({ ...f, cardSize: parseFloat(e.target.value) }))} style={{ width: '100%', accentColor, cursor: 'pointer' }} />
                  </div>
                )}
              </div>
            )}

            {/* LAYOUT */}
            <SectionHeader label="Layout" expanded={sections.layout} onToggle={() => toggleSection('layout')} accent={accentColor} />
            {sections.layout && (
              <div style={{ padding: '16px', borderBottom: '1px solid #1a2638', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>Aspect Ratio</div>
                  <div style={{ display: 'flex' }}>
                    {([{ id: '16:9' as const, label: '16:9', sub: 'YouTube' }, { id: '9:16' as const, label: '9:16', sub: 'Shorts' }]).map(r => (
                      <button key={r.id} onClick={() => setForm(f => ({ ...f, aspectRatio: r.id }))} className={`ratio-btn${form.aspectRatio === r.id ? ' active' : ''}`} style={{ background: '#0a0f1a', border: '1px solid #1a2638', padding: '7px 14px', cursor: 'pointer', fontFamily: 'var(--font-syne), sans-serif', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', marginRight: '-1px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: 'inherit' }}>{r.label}</span>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: '#4a607a', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{r.sub}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>Quality</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                    {([{ id: '720p' as Quality, sub: '1280×720' }, { id: '1080p' as Quality, sub: '1920×1080' }, { id: '1440p' as Quality, sub: '2560×1440' }, { id: '4K' as Quality, sub: '3840×2160' }]).map(q => (
                      <button key={q.id} onClick={() => setForm(f => ({ ...f, quality: q.id }))} className={`ratio-btn${form.quality === q.id ? ' active' : ''}`} style={{ background: '#0a0f1a', border: '1px solid #1a2638', padding: '6px 11px', cursor: 'pointer', fontFamily: 'var(--font-syne), sans-serif', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', marginRight: '-1px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, color: 'inherit' }}>{q.id}</span>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '7px', color: '#4a607a', letterSpacing: '0.04em' }}>{q.sub}</span>
                      </button>
                    ))}
                  </div>
                </div>
                {isStatsCards && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '6px' }}>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Duration</span>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#2a3a50' }}>auto = {naturalDurationSecs}s</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input type="number" min={3} max={300} step={0.5} value={form.durationSecs ?? ''} placeholder={`${naturalDurationSecs}`} onChange={e => { const v = parseFloat(e.target.value); setForm(f => ({ ...f, durationSecs: isNaN(v) || v <= 0 ? null : v })) }} className="input-field" style={{ width: '72px', fontSize: '12px' }} />
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#4a607a' }}>sec</span>
                      {form.durationSecs !== null && (
                        <button onClick={() => setForm(f => ({ ...f, durationSecs: null }))} style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a', textDecoration: 'underline', padding: 0 }}>auto</button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* AUDIO */}
            <SectionHeader label="Audio" expanded={sections.audio} onToggle={() => toggleSection('audio')} accent={accentColor} />
            {sections.audio && (
              <div style={{ padding: '16px', borderBottom: '1px solid #1a2638', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Background music</span>
                  <button onClick={() => setForm(f => ({ ...f, musicEnabled: !f.musicEnabled }))} style={{ background: form.musicEnabled ? accentColor : '#1a2638', border: 'none', borderRadius: '12px', width: '34px', height: '19px', cursor: 'pointer', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
                    <div style={{ position: 'absolute', top: '1.5px', left: form.musicEnabled ? '17px' : '1.5px', width: '16px', height: '16px', background: form.musicEnabled ? '#070b12' : '#4a607a', borderRadius: '50%', transition: 'left 0.2s' }} />
                  </button>
                </div>
                {form.musicEnabled && (
                  <>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <div style={{ flex: 1, border: '1px solid #1a2638', background: '#070b12', padding: '7px 10px', display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: form.musicUrl ? '#c8d4e8' : '#4a607a', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {musicUploading ? 'Uploading…' : musicFileName ?? 'Default track'}
                        </span>
                        {form.musicUrl && !musicUploading && (
                          <button onClick={() => { setForm(f => ({ ...f, musicUrl: null })); setMusicFileName(null) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4a607a', padding: 0, fontSize: '11px', lineHeight: 1, flexShrink: 0 }}>✕</button>
                        )}
                      </div>
                      <input ref={musicFileInputRef} type="file" accept="audio/mpeg,audio/wav,audio/ogg,audio/aac,audio/mp4,.mp3,.wav,.ogg,.aac,.m4a" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) handleMusicFile(f) }} />
                      <button onClick={() => musicFileInputRef.current?.click()} disabled={musicUploading} className="import-btn" style={{ background: 'none', border: '1px solid #1a2638', color: '#4a607a', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', letterSpacing: '0.06em', textTransform: 'uppercase', padding: '7px 10px' }}>
                        Upload
                      </button>
                    </div>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Volume</span>
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: accentColor }}>{Math.round(form.musicVolume * 100)}%</span>
                      </div>
                      <input type="range" min={0} max={1} step={0.01} value={form.musicVolume} onChange={e => setForm(f => ({ ...f, musicVolume: parseFloat(e.target.value) }))} style={{ width: '100%', accentColor, cursor: 'pointer' }} />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TYPOGRAPHY */}
            {isStatsCards && (
              <>
                <SectionHeader label="Typography" expanded={sections.typography} onToggle={() => toggleSection('typography')} accent={accentColor} />
                {sections.typography && (
                  <div style={{ padding: '16px', borderBottom: '1px solid #1a2638', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div>
                      <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#2a3a50', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '8px' }}>Font</div>
                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {([{ id: 'system', label: 'System' }, { id: 'serif', label: 'Serif' }, { id: 'mono', label: 'Mono' }, { id: 'condensed', label: 'Condensed' }] as { id: FontFamily; label: string }[]).map(ff => (
                          <button key={ff.id} onClick={() => setForm(f => ({ ...f, typoFontFamily: ff.id }))} style={{ background: form.typoFontFamily === ff.id ? accentColor : '#070b12', border: `1px solid ${form.typoFontFamily === ff.id ? accentColor : '#1a2638'}`, color: form.typoFontFamily === ff.id ? '#070b12' : '#4a607a', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', fontWeight: form.typoFontFamily === ff.id ? 700 : 400, letterSpacing: '0.06em', padding: '4px 9px', textTransform: 'uppercase' }}>
                            {ff.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#2a3a50', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '8px' }}>Sizes</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {([
                          { label: 'Stat', key: 'typoStatScale' as const, val: form.typoStatScale },
                          { label: 'Sublabel', key: 'typoSublabelScale' as const, val: form.typoSublabelScale },
                          { label: 'Title', key: 'typoTitleScale' as const, val: form.typoTitleScale },
                          { label: 'Description', key: 'typoDescScale' as const, val: form.typoDescScale },
                        ]).map(({ label, key, val }) => (
                          <div key={key}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                              <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a' }}>{label}</span>
                              <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: accentColor }}>{Math.round(val * 100)}%</span>
                            </div>
                            <input type="range" min={0.5} max={2.0} step={0.05} value={val} onChange={e => setForm(f => ({ ...f, [key]: parseFloat(e.target.value) }))} style={{ width: '100%', accentColor, cursor: 'pointer' }} />
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#2a3a50', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '8px' }}>Colors</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {([
                          { label: 'Stat', key: 'typoStatColor' as const, val: form.typoStatColor },
                          { label: 'Sublabel', key: 'typoSublabelColor' as const, val: form.typoSublabelColor },
                          { label: 'Title', key: 'typoTitleColor' as const, val: form.typoTitleColor },
                          { label: 'Desc', key: 'typoDescColor' as const, val: form.typoDescColor },
                        ]).map(({ label, key, val }) => (
                          <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a', width: '56px', flexShrink: 0 }}>{label}</span>
                            <input type="color" value={/^#[0-9a-f]{6}$/i.test(val) ? val : '#ffffff'} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} style={{ width: '26px', height: '20px', border: '1px solid #1a2638', background: 'none', cursor: 'pointer', padding: '1px', flexShrink: 0 }} />
                            <input type="text" value={val} onChange={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) setForm(f => ({ ...f, [key]: e.target.value })) }} maxLength={7} className="input-field" style={{ width: '76px', flexShrink: 0, fontSize: '11px' }} />
                          </div>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => setForm(f => ({
                        ...f,
                        typoFontFamily: DEFAULT_TYPOGRAPHY.fontFamily,
                        typoStatColor: DEFAULT_TYPOGRAPHY.statColor,
                        typoSublabelColor: DEFAULT_TYPOGRAPHY.sublabelColor,
                        typoTitleColor: DEFAULT_TYPOGRAPHY.titleColor,
                        typoDescColor: DEFAULT_TYPOGRAPHY.descriptionColor,
                        typoStatScale: DEFAULT_TYPOGRAPHY.statFontScale,
                        typoSublabelScale: DEFAULT_TYPOGRAPHY.sublabelFontScale,
                        typoTitleScale: DEFAULT_TYPOGRAPHY.titleFontScale,
                        typoDescScale: DEFAULT_TYPOGRAPHY.descriptionFontScale,
                      }))}
                      style={{ background: 'none', border: '1px solid #1a2638', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a', letterSpacing: '0.06em', textTransform: 'uppercase', padding: '5px 12px', alignSelf: 'flex-start' }}
                    >
                      Reset defaults
                    </button>
                  </div>
                )}
              </>
            )}
          </aside>

          {/* ── CANVAS ── */}
          <main
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#040810',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'absolute', top: '14px', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: '#1a2638', letterSpacing: '0.14em', textTransform: 'uppercase', userSelect: 'none', pointerEvents: 'none' }}>
              Canvas · {form.aspectRatio}{filledRows.length > 0 ? ` · ${previewRows.length} card${previewRows.length !== 1 ? 's' : ''}` : ''}
            </div>

            {showCanvas ? (
              <div style={{ position: 'relative' }}>
                <div style={{
                  border: `1px solid ${isPreviewPlaying ? `${accentColor}50` : '#1a2638'}`,
                  overflow: 'hidden',
                  width: canvasW,
                  height: canvasH,
                  boxShadow: isPreviewPlaying
                    ? `0 0 0 1px ${accentColor}20, 0 8px 32px rgba(0,0,0,0.6)`
                    : '0 8px 32px rgba(0,0,0,0.5)',
                  transition: 'border-color 0.3s, box-shadow 0.3s',
                }}>
                  <Player
                    ref={playerRef}
                    key={form.aspectRatio}
                    component={StatsCards}
                    compositionWidth={compW}
                    compositionHeight={compH}
                    durationInFrames={Math.max(previewDuration, 1)}
                    fps={30}
                    style={{ width: canvasW, height: canvasH }}
                    inputProps={{
                      rows: previewRows,
                      theme: form.theme,
                      title: form.title || template.name,
                      aspectRatio: form.aspectRatio,
                      cardShape: form.cardShape,
                      cardSize: form.cardSize,
                      durationSecs: form.durationSecs ?? undefined,
                      typography: previewTypography,
                    }}
                    controls={false}
                    autoPlay={false}
                    loop
                  />
                </div>

                {/* Play overlay */}
                {!isPreviewPlaying && (
                  <div
                    className="canvas-overlay"
                    onClick={togglePreview}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'rgba(4,8,16,0.32)',
                      opacity: 0.75,
                    }}
                  >
                    <div style={{
                      width: '52px',
                      height: '52px',
                      borderRadius: '50%',
                      background: `${accentColor}cc`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: `0 0 20px ${accentColor}40`,
                    }}>
                      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                        <path d="M4.5 3l10 5.5-10 5.5V3z" fill="#070b12"/>
                      </svg>
                    </div>
                  </div>
                )}

                {/* Pause button while playing */}
                {isPreviewPlaying && (
                  <button
                    onClick={togglePreview}
                    style={{
                      position: 'absolute',
                      bottom: '10px',
                      right: '10px',
                      background: 'rgba(7,11,18,0.85)',
                      border: `1px solid ${accentColor}40`,
                      color: accentColor,
                      cursor: 'pointer',
                      fontFamily: 'var(--font-jetbrains), monospace',
                      fontSize: '9px',
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      padding: '5px 9px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      backdropFilter: 'blur(4px)',
                    }}
                  >
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                      <rect x="0.5" y="0.5" width="2.5" height="7" rx="0.3" fill="currentColor"/>
                      <rect x="5" y="0.5" width="2.5" height="7" rx="0.3" fill="currentColor"/>
                    </svg>
                    Stop
                  </button>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', opacity: 0.35, userSelect: 'none' }}>
                <svg width="52" height="52" viewBox="0 0 52 52" fill="none">
                  <rect x="4" y="4" width="44" height="44" rx="2" stroke="#2a3a50" strokeWidth="1.5" strokeDasharray="4 3"/>
                  <rect x="16" y="20" width="20" height="12" rx="1" stroke="#2a3a50" strokeWidth="1.2"/>
                  <path d="M22 23.5l6 2.5-6 2.5V23.5z" fill="#2a3a50"/>
                </svg>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: 'var(--font-syne), sans-serif', fontSize: '15px', fontWeight: 600, color: '#4a607a', marginBottom: '5px' }}>
                    Canvas empty
                  </div>
                  <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#2a3a50', letterSpacing: '0.06em' }}>
                    Add data in the left panel
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* ── PAY MODAL ── */}
      {showPayModal && (
        <div
          onClick={e => { if (e.target === e.currentTarget) setShowPayModal(false) }}
          style={{ position: 'fixed', inset: 0, background: 'rgba(4,8,16,0.88)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, backdropFilter: 'blur(6px)' }}
        >
          <div style={{ background: '#0a0f1a', border: '1px solid #1a2638', width: '460px', maxHeight: '88vh', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid #1a2638', flexShrink: 0 }}>
              <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#7a94b0', letterSpacing: '0.14em', textTransform: 'uppercase' }}>
                Review & Render
              </span>
              <button onClick={() => setShowPayModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4a607a', fontSize: '14px', lineHeight: 1, padding: 0 }}>✕</button>
            </div>

            <div>
              {[
                { label: 'Template', value: template.name },
                { label: 'Title', value: form.title || '—' },
                { label: 'Color', value: isStatsCards ? form.theme : (THEMES.find(t => t.id === form.theme)?.label ?? form.theme) },
                { label: 'Aspect ratio', value: form.aspectRatio === '16:9' ? '16:9 (YouTube)' : '9:16 (Shorts)' },
                { label: 'Quality', value: form.quality },
                ...(isStatsCards ? [
                  { label: 'Cards', value: `${filledRows.length} stats` },
                  { label: 'Shape', value: form.cardShape.charAt(0).toUpperCase() + form.cardShape.slice(1) },
                  { label: 'Card size', value: `${Math.round(form.cardSize * 100)}%` },
                  { label: 'Duration', value: form.durationSecs ? `${form.durationSecs}s` : `${naturalDurationSecs}s (auto)` },
                  { label: 'Font', value: form.typoFontFamily.charAt(0).toUpperCase() + form.typoFontFamily.slice(1) },
                ] : []),
                { label: 'Music', value: form.musicEnabled ? (musicFileName ? `Custom: ${musicFileName}` : 'Default track') : 'None' },
                { label: 'Format', value: 'MP4 · H.264' },
              ].map(({ label, value }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '10px 20px', borderBottom: '1px solid #0f1826' }}>
                  <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#4a607a', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{label}</span>
                  <span style={{ fontFamily: 'var(--font-syne), sans-serif', fontSize: '12px', fontWeight: 600, color: '#c8d4e8' }}>{value}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '13px 20px', background: `${accentColor}08`, borderBottom: `1px solid ${accentColor}20` }}>
                <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: accentColor, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Total</span>
                <span style={{ fontFamily: 'var(--font-syne), sans-serif', fontSize: '20px', fontWeight: 800, color: accentColor }}>${PRICE.toFixed(2)}</span>
              </div>
            </div>

            <div style={{ padding: '20px', flexShrink: 0 }}>
              <button
                onClick={handlePay}
                disabled={isPaying}
                className="pay-btn"
                style={{ background: isPaying ? `${accentColor}80` : accentColor, color: '#070b12', border: 'none', cursor: isPaying ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-syne), sans-serif', fontWeight: 700, fontSize: '15px', letterSpacing: '0.02em', padding: '14px 32px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}
              >
                {isPaying ? (
                  <>
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" style={{ animation: 'spin 0.8s linear infinite' }}>
                      <circle cx="8" cy="8" r="6" stroke="rgba(7,11,18,0.3)" strokeWidth="2"/>
                      <path d="M8 2a6 6 0 0 1 6 6" stroke="#070b12" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                    Queuing render…
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 18 18" fill="none">
                      <rect x="1.5" y="4.5" width="15" height="10" rx="1" stroke="currentColor" strokeWidth="1.5"/>
                      <path d="M1.5 7.5h15" stroke="currentColor" strokeWidth="1.5"/>
                    </svg>
                    Pay ${PRICE.toFixed(2)} & Render
                  </>
                )}
              </button>
              <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#2a3a50', textAlign: 'center', marginTop: '10px', letterSpacing: '0.06em' }}>
                Secured by Stripe · One-time payment · No subscription
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
