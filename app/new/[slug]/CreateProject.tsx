'use client'

import React, { useState, useRef, useCallback } from 'react'
import Link from 'next/link'
import { Player } from '@remotion/player'
import { StatsCards, calcStatsCardsDuration } from '@/app/remotion/templates/StatsCards'
import type { Template } from '@/app/lib/templates'

interface Props {
  template: Template
}

type Step = 1 | 2 | 3

interface FormState {
  title: string
  theme: string
  aspectRatio: '16:9' | '9:16'
  file: File | null
  parsedRows: Record<string, unknown>[] | null
  errors: Record<string, string> | null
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

const THEMES = [
  { id: 'default' as const, label: 'Default', bg: '#070b12', accent: '#00d4ff', desc: 'Dark blue' },
  { id: 'light' as const, label: 'Light', bg: '#f4f6fa', accent: '#0066cc', desc: 'Clean white' },
  { id: 'neon' as const, label: 'Neon', bg: '#030508', accent: '#00ff88', desc: 'Dark green' },
]

const CARD_COLORS = [
  { hex: '#8b2020', label: 'Burgundy' },
  { hex: '#c0392b', label: 'Crimson' },
  { hex: '#1a3a6b', label: 'Navy' },
  { hex: '#1a4a2a', label: 'Forest' },
  { hex: '#4a1a6b', label: 'Violet' },
  { hex: '#5a4000', label: 'Gold' },
]

const PRICE = 5.00
const emptyRow = (): EditableRow => ({ stat: '', sublabel: '', title: '', description: '' })

export function CreateProject({ template }: Props) {
  const [step, setStep] = useState<Step>(1)
  const [form, setForm] = useState<FormState>({
    title: '',
    theme: template.slug === 'stats-cards' ? '#8b2020' : 'default',
    aspectRatio: '16:9',
    file: null,
    parsedRows: null,
    errors: null,
  })
  const [isDragging, setIsDragging] = useState(false)
  const [isPaying, setIsPaying] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [editableRows, setEditableRows] = useState<EditableRow[]>(
    template.slug === 'stats-cards' ? [emptyRow()] : []
  )
  const [hoveredRow, setHoveredRow] = useState<number | null>(null)
  const cardImageInputRefs = useRef<Record<number, HTMLInputElement | null>>({})

  const isStatsCards = template.slug === 'stats-cards'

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

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleExcelUpload(file)
  }, [handleExcelUpload])

  const filledRows = editableRows.filter(r =>
    r.stat.trim() || r.sublabel.trim() || r.title.trim() || r.description.trim()
  )

  const previewRows = isStatsCards
    ? filledRows.map(({ stat, sublabel, title, description, imageUrl }) =>
        imageUrl ? { stat, sublabel, title, description, imageUrl } : { stat, sublabel, title, description }
      )
    : (form.parsedRows ?? []) as { stat: string; sublabel: string; title: string; description: string }[]

  const isPreviewVertical = form.aspectRatio === '9:16'
  const previewCompW = isPreviewVertical ? 1080 : 1920
  const previewCompH = isPreviewVertical ? 1920 : 1080
  const previewW = isPreviewVertical ? 200 : 340
  const previewH = isPreviewVertical
    ? Math.round(previewW * (1920 / 1080))
    : Math.round(previewW * (1080 / 1920))
  const previewDuration = calcStatsCardsDuration(previewRows, form.aspectRatio)
  const showPreview = isStatsCards && previewRows.length > 0

  const dataReady = isStatsCards
    ? filledRows.length > 0 && filledRows.every(r =>
        r.stat.trim() && r.sublabel.trim() && r.title.trim() && r.description.trim()
      )
    : form.parsedRows !== null && form.parsedRows.length > 0

  const canProceedStep1 = dataReady
  const canProceedStep2 = form.title.trim().length > 0

  const handlePay = async () => {
    if (!form.title.trim() || isPaying) return
    setIsPaying(true)
    const sheetData = isStatsCards
      ? filledRows.map(({ stat, sublabel, title, description, imageUrl }) =>
          imageUrl ? { stat, sublabel, title, description, imageUrl } : { stat, sublabel, title, description }
        )
      : form.parsedRows

    console.log('[handlePay] editableRows:', editableRows.length, editableRows)
    console.log('[handlePay] filledRows:', filledRows.length, filledRows)
    console.log('[handlePay] sheetData to submit:', sheetData)

    const createRes = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        templateId: template.slug,
        title: form.title.trim(),
        theme: form.theme,
        aspectRatio: form.aspectRatio,
        sheetData,
      }),
    })
    if (!createRes.ok) return
    const { projectId } = await createRes.json()

    const checkoutRes = await fetch('/api/stripe/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId }),
    })
    if (!checkoutRes.ok) { setIsPaying(false); return }
    const { url } = await checkoutRes.json()
    window.location.href = url
  }

  const accentColor = template.accentColor

  return (
    <>
      <style>{`
        .step-content { animation: dtv-fade-up 0.35s ease both; }
        .drop-zone { transition: border-color 0.2s, background 0.2s; }
        .drop-zone.dragging { border-color: ${accentColor} !important; background: ${accentColor}0d !important; }
        .theme-swatch { transition: transform 0.15s, box-shadow 0.15s; cursor: pointer; }
        .theme-swatch:hover { transform: scale(1.04); }
        .theme-swatch.active { box-shadow: 0 0 0 2px #070b12, 0 0 0 3px ${accentColor}; }
        .ratio-btn { transition: background 0.15s, color 0.15s, border-color 0.15s; cursor: pointer; }
        .ratio-btn.active { background: ${accentColor}18; border-color: ${accentColor}60; color: ${accentColor}; }
        .pay-btn { transition: filter 0.15s, transform 0.15s; clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px)); }
        .pay-btn:hover { filter: brightness(1.1); transform: translateY(-1px); }
        .pay-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; filter: none; }
        .next-btn { transition: background 0.15s, color 0.15s; clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px)); }
        .next-btn:disabled { opacity: 0.35; cursor: not-allowed; }
        .input-field {
          background: #0a0f1a; border: 1px solid #1a2638; color: #c8d4e8;
          font-family: var(--font-syne), sans-serif; font-size: 14px;
          padding: 12px 16px; outline: none; width: 100%; box-sizing: border-box;
          transition: border-color 0.15s;
        }
        .input-field:focus { border-color: ${accentColor}60; }
        .input-field::placeholder { color: #2a3a50; }
        .cell-input {
          background: transparent; border: none; color: #c8d4e8;
          font-family: var(--font-syne), sans-serif; font-size: 13px;
          padding: 10px 10px; outline: none; width: 100%; height: 100%;
          box-sizing: border-box; display: block;
        }
        .cell-input:focus { background: ${accentColor}06; }
        .cell-input::placeholder { color: #1e2e42; }
        .tbl-row:focus-within { background: #0b1221 !important; }
        .tbl-row:focus-within .cell-sep { border-color: #1e2e40 !important; }
        .img-cell:hover .img-cell-remove { display: flex !important; }
        .import-btn { transition: border-color 0.15s, color 0.15s, background 0.15s; }
        .import-btn:hover { border-color: ${accentColor}60 !important; color: ${accentColor} !important; background: ${accentColor}08 !important; }
        .add-row-btn { transition: color 0.15s, background 0.15s; }
        .add-row-btn:hover:not(:disabled) { color: ${accentColor} !important; background: ${accentColor}06 !important; }
        .add-row-btn:disabled { opacity: 0.25; cursor: not-allowed; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>

      <main style={{ background: '#070b12', minHeight: '100vh', fontFamily: 'var(--font-syne), sans-serif', color: '#c8d4e8' }}>
        {/* Nav */}
        <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 48px', borderBottom: '1px solid #1a2638' }}>
          <Link href="/templates" style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '12px', color: '#00d4ff', letterSpacing: '0.18em', textTransform: 'uppercase', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '3px' }}>
            DATA<span style={{ color: '#243248', margin: '0 1px' }}>▸</span>VIDEO
          </Link>
          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#2a3a50', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            /new/{template.slug}
          </span>
        </nav>

        <div style={{ display: 'flex', minHeight: 'calc(100vh - 73px)' }}>
          {/* Step sidebar */}
          <aside style={{ width: '240px', flexShrink: 0, borderRight: '1px solid #1a2638', padding: '48px 32px', display: 'flex', flexDirection: 'column', gap: '0' }}>
            {[
              { num: 1, label: 'Enter Data' },
              { num: 2, label: 'Configure' },
              { num: 3, label: 'Review & Pay' },
            ].map(({ num, label }, i) => {
              const n = num as Step
              const done = step > n
              const active = step === n
              return (
                <div key={num} style={{ display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '12px 0' }}>
                    <div style={{
                      width: '28px', height: '28px', flexShrink: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: done ? accentColor : active ? `${accentColor}20` : '#0d1422',
                      border: `1px solid ${active || done ? accentColor : '#1a2638'}`,
                      fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px', fontWeight: 600,
                      color: done ? '#070b12' : active ? accentColor : '#2a3a50',
                    }}>
                      {done ? '✓' : num}
                    </div>
                    <span style={{ fontSize: '13px', fontWeight: active ? 600 : 400, color: active ? '#e8edf5' : done ? '#7a94b0' : '#2a3a50' }}>
                      {label}
                    </span>
                  </div>
                  {i < 2 && <div style={{ width: '1px', height: '20px', marginLeft: '13px', background: done ? accentColor : '#1a2638', opacity: done ? 0.4 : 1 }} />}
                </div>
              )
            })}

            <div style={{ marginTop: 'auto', paddingTop: '32px', borderTop: '1px solid #1a2638' }}>
              <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#2a3a50', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '8px' }}>Template</div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: accentColor }}>{template.name}</div>
              <div style={{ fontSize: '12px', color: '#4a607a', marginTop: '2px' }}>{template.tagline}</div>
            </div>
          </aside>

          {/* Main content */}
          <main style={{ flex: 1, padding: '48px', maxWidth: '640px', overflowX: 'hidden' }}>

            {/* ── Step 1: Enter Data ── */}
            {step === 1 && (
              <div className="step-content">
                <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: accentColor, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '20px' }}>
                  step 01 / 03
                </div>
                <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#e8edf5', margin: '0 0 8px', letterSpacing: '-0.02em' }}>
                  Enter your data
                </h1>
                <p style={{ color: '#4a607a', fontSize: '14px', lineHeight: 1.6, margin: '0 0 28px', maxWidth: '540px' }}>
                  {isStatsCards
                    ? 'Type directly into the table, or import from an Excel file.'
                    : 'Upload your filled Excel template below.'}
                </p>

                {/* ── Stats-cards: spreadsheet table ── */}
                {isStatsCards && (
                  <div style={{ marginBottom: '28px' }}>

                    {/* Table toolbar */}
                    <div
                      className={`drop-zone${isDragging ? ' dragging' : ''}`}
                      onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={onDrop}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '9px 12px',
                        background: '#0d1422',
                        border: '1px solid #1a2638',
                        borderBottom: 'none',
                      }}
                    >
                      <button
                        className="import-btn"
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                          background: 'none',
                          border: '1px solid #1a2638',
                          color: '#7a94b0',
                          fontFamily: 'var(--font-jetbrains), monospace',
                          fontSize: '10px',
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                          padding: '6px 12px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <path d="M6 8V2M3.5 5.5L6 8l2.5-2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M1 10h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                        </svg>
                        Import Excel
                      </button>

                      <a
                        href={`/templates/${template.slug}.xlsx`}
                        download
                        style={{
                          fontFamily: 'var(--font-jetbrains), monospace',
                          fontSize: '10px',
                          color: '#2a3a50',
                          letterSpacing: '0.06em',
                          textDecoration: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          transition: 'color 0.1s',
                        }}
                        onMouseEnter={e => (e.currentTarget.style.color = '#4a607a')}
                        onMouseLeave={e => (e.currentTarget.style.color = '#2a3a50')}
                      >
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path d="M5 1v6M2.5 5l2.5 2.5L7.5 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M1 9h8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                        </svg>
                        template.xlsx
                      </a>

                      {form.errors?.file && (
                        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span>⚠</span> {form.errors.file}
                        </span>
                      )}

                      <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: filledRows.length >= template.rowCap ? accentColor : '#2a3a50', letterSpacing: '0.06em' }}>
                        {filledRows.length} / {template.rowCap}
                      </span>
                    </div>

                    {/* Table */}
                    <div style={{ border: '1px solid #1a2638', overflowX: 'auto' }}>

                      {/* Header row */}
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: '36px 96px 108px 128px 1fr 52px 28px',
                        background: '#0b1120',
                        borderBottom: '1px solid #1a2638',
                        minWidth: '560px',
                      }}>
                        {['#', 'STAT', 'SUBLABEL', 'TITLE', 'DESCRIPTION', 'IMG', ''].map((col, ci) => (
                          <div
                            key={ci}
                            style={{
                              padding: '7px 10px',
                              fontFamily: 'var(--font-jetbrains), monospace',
                              fontSize: '8px',
                              color: '#2a3a50',
                              letterSpacing: '0.14em',
                              textTransform: 'uppercase',
                              borderRight: ci < 6 ? '1px solid #111c2e' : 'none',
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            {col}
                          </div>
                        ))}
                      </div>

                      {/* Data rows */}
                      {editableRows.map((row, i) => {
                        const isEmpty = !row.stat.trim() && !row.sublabel.trim() && !row.title.trim() && !row.description.trim()
                        const isPartial = !isEmpty && !(row.stat.trim() && row.sublabel.trim() && row.title.trim() && row.description.trim())
                        const isLast = i === editableRows.length - 1

                        return (
                          <div
                            key={i}
                            className="tbl-row"
                            style={{
                              display: 'grid',
                              gridTemplateColumns: '36px 96px 108px 128px 1fr 52px 28px',
                              background: '#090e19',
                              borderBottom: isLast ? 'none' : '1px solid #111c2e',
                              borderLeft: isPartial ? `2px solid ${accentColor}50` : '2px solid transparent',
                              minWidth: '560px',
                            }}
                            onMouseEnter={() => setHoveredRow(i)}
                            onMouseLeave={() => setHoveredRow(null)}
                          >
                            {/* Row number */}
                            <div style={{
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              borderRight: '1px solid #111c2e', color: accentColor,
                              fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px',
                              opacity: isEmpty ? 0.25 : 0.7, userSelect: 'none',
                            }}>
                              {i + 1}
                            </div>

                            {/* STAT */}
                            <div className="cell-sep" style={{ borderRight: '1px solid #111c2e' }}>
                              <input
                                className="cell-input"
                                value={row.stat}
                                onChange={e => updateRow(i, 'stat', e.target.value)}
                                placeholder={isEmpty ? 'e.g. 1%' : ''}
                              />
                            </div>

                            {/* SUBLABEL */}
                            <div className="cell-sep" style={{ borderRight: '1px solid #111c2e' }}>
                              <input
                                className="cell-input"
                                value={row.sublabel}
                                onChange={e => updateRow(i, 'sublabel', e.target.value)}
                                placeholder={isEmpty ? 'left-handed' : ''}
                              />
                            </div>

                            {/* TITLE */}
                            <div className="cell-sep" style={{ borderRight: '1px solid #111c2e' }}>
                              <input
                                className="cell-input"
                                value={row.title}
                                onChange={e => updateRow(i, 'title', e.target.value)}
                                placeholder={isEmpty ? 'Left-Handed' : ''}
                              />
                            </div>

                            {/* DESCRIPTION */}
                            <div className="cell-sep" style={{ borderRight: '1px solid #111c2e' }}>
                              <input
                                className="cell-input"
                                value={row.description}
                                onChange={e => updateRow(i, 'description', e.target.value)}
                                placeholder={isEmpty ? 'Only 1 in 100 people are left-handed.' : ''}
                              />
                            </div>

                            {/* IMAGE */}
                            <div className="cell-sep" style={{ borderRight: '1px solid #111c2e', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <div
                                className="img-cell"
                                onClick={() => cardImageInputRefs.current[i]?.click()}
                                style={{
                                  width: '36px', height: '28px', cursor: 'pointer',
                                  position: 'relative', display: 'flex',
                                  alignItems: 'center', justifyContent: 'center',
                                  overflow: 'hidden', background: '#0a0f1a',
                                  border: `1px solid ${row.imagePreview ? `${accentColor}40` : '#1a2638'}`,
                                }}
                              >
                                {row.imageUploading ? (
                                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ animation: 'spin 1s linear infinite', flexShrink: 0 }}>
                                    <circle cx="6" cy="6" r="4.5" stroke="#1a2638" strokeWidth="1.5"/>
                                    <path d="M6 1.5a4.5 4.5 0 0 1 4.5 4.5" stroke={accentColor} strokeWidth="1.5" strokeLinecap="round"/>
                                  </svg>
                                ) : row.imagePreview ? (
                                  <>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={row.imagePreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    <button
                                      className="img-cell-remove"
                                      onClick={e => {
                                        e.stopPropagation()
                                        setEditableRows(rows => rows.map((r, ri) =>
                                          ri === i ? { ...r, imageUrl: undefined, imagePreview: undefined } : r
                                        ))
                                      }}
                                      style={{
                                        position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.65)',
                                        border: 'none', color: '#ef4444', cursor: 'pointer',
                                        display: 'none', alignItems: 'center', justifyContent: 'center',
                                        fontSize: '10px',
                                      }}
                                    >✕</button>
                                  </>
                                ) : (
                                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ color: '#1e2e42', flexShrink: 0 }}>
                                    <rect x="0.5" y="2" width="11" height="8" rx="1" stroke="currentColor" strokeWidth="1"/>
                                    <circle cx="4" cy="5.5" r="1.2" stroke="currentColor" strokeWidth="1"/>
                                    <path d="M0.5 9l2.5-2.5 2 2 1.5-1.5 3.5 3.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                                  </svg>
                                )}
                              </div>
                              <input
                                ref={el => { cardImageInputRefs.current[i] = el }}
                                type="file"
                                accept="image/*"
                                style={{ display: 'none' }}
                                onChange={e => { const f = e.target.files?.[0]; if (f) handleCardImageFile(i, f); e.target.value = '' }}
                              />
                            </div>

                            {/* Delete */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <button
                                onClick={() => removeRow(i)}
                                style={{
                                  background: 'none', border: 'none',
                                  color: hoveredRow === i ? '#ef4444' : '#2a3a50',
                                  cursor: 'pointer', fontSize: '10px', width: '20px', height: '20px',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  padding: 0, transition: 'color 0.15s',
                                }}
                                onMouseEnter={e => (e.currentTarget.style.color = '#ef4444')}
                                onMouseLeave={e => (e.currentTarget.style.color = '#2a3a50')}
                              >✕</button>
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    {/* Add row */}
                    <button
                      className="add-row-btn"
                      onClick={addRow}
                      disabled={editableRows.length >= template.rowCap}
                      style={{
                        background: 'none', border: '1px solid #1a2638', borderTop: 'none',
                        color: '#2a3a50', fontFamily: 'var(--font-jetbrains), monospace',
                        fontSize: '10px', letterSpacing: '0.1em', textTransform: 'uppercase',
                        padding: '9px 12px', cursor: 'pointer', width: '100%',
                        display: 'flex', alignItems: 'center', gap: '7px',
                        transition: 'color 0.15s, background 0.15s',
                      }}
                    >
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M5 1v8M1 5h8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                      </svg>
                      {editableRows.length >= template.rowCap ? `Max ${template.rowCap} rows` : 'Add row'}
                    </button>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls"
                      style={{ display: 'none' }}
                      onChange={e => e.target.files?.[0] && handleExcelUpload(e.target.files[0])}
                    />
                  </div>
                )}

                {/* ── Non-stats-cards: drop zone ── */}
                {!isStatsCards && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '28px' }}>
                    <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#2a3a50', letterSpacing: '0.06em', lineHeight: 1.6 }}>
                      Required columns: {template.columns.map(c => (
                        <span key={c} style={{ color: accentColor, marginRight: '6px' }}>{c}</span>
                      ))}
                      <a
                        href={`/templates/${template.slug}.xlsx`}
                        download
                        style={{ color: '#4a607a', marginLeft: '8px', textDecoration: 'underline', cursor: 'pointer' }}
                      >
                        download template
                      </a>
                    </div>

                    <div
                      className={`drop-zone${isDragging ? ' dragging' : ''}`}
                      onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={onDrop}
                      onClick={() => fileInputRef.current?.click()}
                      style={{ border: `1px dashed ${form.file && !form.errors?.file ? `${accentColor}60` : '#1a2638'}`, background: form.file && !form.errors?.file ? `${accentColor}08` : '#0a0f1a', padding: '40px 24px', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', textAlign: 'center' }}
                    >
                      {form.file && !form.errors?.file ? (
                        <>
                          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                            <rect x="2" y="2" width="24" height="24" rx="1" stroke={accentColor} strokeWidth="1.5"/>
                            <path d="M8 14l4 4L20 10" stroke={accentColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '13px', color: accentColor, fontWeight: 600 }}>{form.file.name}</span>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#4a607a' }}>
                            {form.parsedRows?.length ?? 0} rows loaded · click to replace
                          </span>
                        </>
                      ) : (
                        <>
                          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                            <path d="M14 20V8M8 14l6-6 6 6" stroke="#2a3a50" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M4 22h20" stroke="#2a3a50" strokeWidth="1.5" strokeLinecap="round"/>
                          </svg>
                          <span style={{ fontFamily: 'var(--font-syne), sans-serif', fontSize: '15px', color: '#4a607a', fontWeight: 600 }}>Drop your .xlsx file here</span>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#2a3a50', letterSpacing: '0.04em' }}>or click to browse</span>
                        </>
                      )}
                    </div>

                    <input ref={fileInputRef} type="file" accept=".xlsx,.xls" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && handleExcelUpload(e.target.files[0])} />

                    {form.errors?.file && (
                      <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>⚠</span> {form.errors.file}
                      </div>
                    )}
                  </div>
                )}

                {/* Nav */}
                <div style={{ paddingTop: '20px', borderTop: '1px solid #1a2638' }}>
                  <button
                    onClick={() => setStep(2)}
                    disabled={!canProceedStep1}
                    className="next-btn"
                    style={{ background: canProceedStep1 ? accentColor : '#1a2638', color: canProceedStep1 ? '#070b12' : '#2a3a50', border: 'none', cursor: canProceedStep1 ? 'pointer' : 'not-allowed', fontFamily: 'var(--font-syne), sans-serif', fontWeight: 700, fontSize: '14px', letterSpacing: '0.03em', padding: '13px 28px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                  >
                    Continue to Configure
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M2.5 7h9M8 3.5l3.5 3.5L8 10.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                  {!canProceedStep1 && isStatsCards && filledRows.length > 0 && (
                    <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#4a607a', marginTop: '10px', letterSpacing: '0.04em' }}>
                      Fill all fields in each row to continue
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── Step 2: Configure ── */}
            {step === 2 && (
                <div className="step-content">
                  <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: accentColor, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '20px' }}>
                    step 02 / 03
                  </div>
                  <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#e8edf5', margin: '0 0 8px', letterSpacing: '-0.02em' }}>
                    Configure your video
                  </h1>
                  <p style={{ color: '#4a607a', fontSize: '14px', lineHeight: 1.6, margin: '0 0 28px', maxWidth: '540px' }}>
                    Name your video and choose how it looks. Preview updates live.
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>

                      {/* Title */}
                      <div>
                        <label style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#4a607a', letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block', marginBottom: '10px' }}>
                          Video title
                        </label>
                        <input type="text" className="input-field" placeholder={isStatsCards ? 'e.g. How Rare Are You?' : 'e.g. Top 10 Richest Companies 2024'} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                      </div>

                      {/* Theme / Color */}
                      <div>
                        <label style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#4a607a', letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block', marginBottom: '12px' }}>
                          {isStatsCards ? 'Card color' : 'Theme'}
                        </label>

                        {isStatsCards ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                              {CARD_COLORS.map(c => (
                                <button key={c.hex} onClick={() => setForm(f => ({ ...f, theme: c.hex }))} className={`theme-swatch${form.theme === c.hex ? ' active' : ''}`} style={{ background: 'none', border: 'none', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '7px' }}>
                                  <div style={{ width: '44px', height: '28px', background: c.hex, border: `2px solid ${form.theme === c.hex ? '#e8edf5' : 'transparent'}`, outline: `1px solid ${form.theme === c.hex ? '#e8edf5' : '#1a2638'}` }} />
                                  <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: form.theme === c.hex ? '#e8edf5' : '#4a607a', letterSpacing: '0.07em', textTransform: 'uppercase' }}>{c.label}</span>
                                </button>
                              ))}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <input type="color" value={/^#[0-9a-f]{6}$/i.test(form.theme) ? form.theme : '#8b2020'} onChange={e => setForm(f => ({ ...f, theme: e.target.value }))} style={{ width: '36px', height: '28px', border: '1px solid #1a2638', background: 'none', cursor: 'pointer', padding: '2px' }} />
                              <input type="text" value={/^#[0-9a-f]{6}$/i.test(form.theme) ? form.theme : '#8b2020'} onChange={e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) setForm(f => ({ ...f, theme: e.target.value })) }} placeholder="#8b2020" maxLength={7} className="input-field" style={{ width: '110px' }} />
                              <div style={{ width: '28px', height: '28px', flexShrink: 0, background: /^#[0-9a-f]{6}$/i.test(form.theme) ? form.theme : '#8b2020', border: '1px solid #1a2638' }} />
                              <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#4a607a' }}>custom</span>
                            </div>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', gap: '12px' }}>
                            {THEMES.map(t => (
                              <button key={t.id} onClick={() => setForm(f => ({ ...f, theme: t.id }))} className={`theme-swatch${form.theme === t.id ? ' active' : ''}`} style={{ background: 'none', border: 'none', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                                <div style={{ width: '56px', height: '36px', background: t.bg, border: `1px solid ${form.theme === t.id ? accentColor : '#1a2638'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  <div style={{ width: '20px', height: '3px', background: t.accent }} />
                                </div>
                                <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: form.theme === t.id ? '#e8edf5' : '#4a607a', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{t.label}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Aspect ratio */}
                      <div>
                        <label style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#4a607a', letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block', marginBottom: '12px' }}>
                          Aspect ratio
                        </label>
                        <div style={{ display: 'flex', gap: '0' }}>
                          {[
                            { id: '16:9' as const, label: '16:9', sub: 'YouTube' },
                            { id: '9:16' as const, label: '9:16', sub: 'Shorts / Reels' },
                          ].map(r => (
                            <button key={r.id} onClick={() => setForm(f => ({ ...f, aspectRatio: r.id }))} className={`ratio-btn${form.aspectRatio === r.id ? ' active' : ''}`} style={{ background: '#0a0f1a', border: '1px solid #1a2638', padding: '12px 24px', cursor: 'pointer', fontFamily: 'var(--font-syne), sans-serif', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', marginRight: '-1px' }}>
                              <span style={{ fontSize: '14px', fontWeight: 700, color: 'inherit' }}>{r.label}</span>
                              <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{r.sub}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Nav buttons */}
                      <div style={{ display: 'flex', gap: '16px', alignItems: 'center', paddingTop: '8px', borderTop: '1px solid #1a2638' }}>
                        <button onClick={() => setStep(1)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px', color: '#4a607a', letterSpacing: '0.08em', textTransform: 'uppercase', padding: '10px 0' }}>
                          ← Back
                        </button>
                        <button onClick={() => setStep(3)} disabled={!canProceedStep2} className="next-btn" style={{ background: canProceedStep2 ? accentColor : '#1a2638', color: canProceedStep2 ? '#070b12' : '#2a3a50', border: 'none', cursor: canProceedStep2 ? 'pointer' : 'not-allowed', fontFamily: 'var(--font-syne), sans-serif', fontWeight: 700, fontSize: '14px', letterSpacing: '0.03em', padding: '13px 28px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          Continue to Payment
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M2.5 7h9M8 3.5l3.5 3.5L8 10.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </button>
                      </div>
                  </div>
                </div>
            )}

            {/* ── Step 3: Review & Pay ── */}
            {step === 3 && (
              <div className="step-content">
                <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: accentColor, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '20px' }}>
                  step 03 / 03
                </div>
                <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#e8edf5', margin: '0 0 8px', letterSpacing: '-0.02em' }}>
                  Review & pay
                </h1>
                <p style={{ color: '#4a607a', fontSize: '14px', lineHeight: 1.6, margin: '0 0 40px', maxWidth: '480px' }}>
                  Payment unlocks rendering. Your video will be queued immediately after checkout completes.
                </p>

                <div style={{ border: '1px solid #1a2638', background: '#0a0f1a', marginBottom: '32px', overflow: 'hidden' }}>
                  <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#2a3a50', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '10px 20px', background: '#0d1422', borderBottom: '1px solid #1a2638' }}>
                    Order summary
                  </div>
                  {[
                    { label: 'Template', value: template.name },
                    { label: 'Title', value: form.title || '—' },
                    { label: 'Color', value: isStatsCards ? form.theme : (THEMES.find(t => t.id === form.theme)?.label ?? form.theme) },
                    { label: 'Aspect ratio', value: form.aspectRatio === '16:9' ? '16:9 (YouTube)' : '9:16 (Shorts)' },
                    ...(isStatsCards ? [
                      { label: 'Cards', value: `${filledRows.length} stats` },
                      { label: 'Images', value: `${filledRows.filter(r => r.imageUrl).length} / ${filledRows.length} uploaded` },
                    ] : []),
                    { label: 'Format', value: 'MP4 · H.264' },
                  ].map(({ label, value }) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '12px 20px', borderBottom: '1px solid #0f1826' }}>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px', color: '#4a607a', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{label}</span>
                      <span style={{ fontFamily: 'var(--font-syne), sans-serif', fontSize: '13px', fontWeight: 600, color: '#c8d4e8' }}>{value}</span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '16px 20px', background: `${accentColor}08`, borderTop: `1px solid ${accentColor}20` }}>
                    <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px', color: accentColor, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Total</span>
                    <span style={{ fontFamily: 'var(--font-syne), sans-serif', fontSize: '20px', fontWeight: 800, color: accentColor }}>${PRICE.toFixed(2)}</span>
                  </div>
                </div>

                <button onClick={handlePay} disabled={isPaying} className="pay-btn" style={{ background: isPaying ? `${accentColor}80` : accentColor, color: '#070b12', border: 'none', cursor: isPaying ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-syne), sans-serif', fontWeight: 700, fontSize: '16px', letterSpacing: '0.03em', padding: '16px 40px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                  {isPaying ? (
                    <>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ animation: 'spin 0.8s linear infinite' }}>
                        <circle cx="8" cy="8" r="6" stroke="rgba(7,11,18,0.3)" strokeWidth="2"/>
                        <path d="M8 2a6 6 0 0 1 6 6" stroke="#070b12" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                      Queuing render…
                    </>
                  ) : (
                    <>
                      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                        <rect x="1.5" y="4.5" width="15" height="10" rx="1" stroke="currentColor" strokeWidth="1.5"/>
                        <path d="M1.5 7.5h15" stroke="currentColor" strokeWidth="1.5"/>
                      </svg>
                      Pay ${PRICE.toFixed(2)} & Render
                    </>
                  )}
                </button>

                <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#2a3a50', textAlign: 'center', marginTop: '12px', letterSpacing: '0.06em' }}>
                  Secured by Stripe · One-time payment · No subscription
                </div>

                <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid #1a2638' }}>
                  <button onClick={() => setStep(2)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px', color: '#4a607a', letterSpacing: '0.08em', textTransform: 'uppercase', padding: 0 }}>
                    ← Edit configuration
                  </button>
                </div>
              </div>
            )}
          </main>

          {showPreview && (
            <div style={{
              width: previewW + 48,
              flexShrink: 0,
              borderLeft: '1px solid #1a2638',
              padding: '48px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              position: 'sticky',
              top: '73px',
              alignSelf: 'flex-start',
              height: 'calc(100vh - 73px)',
              overflowY: 'auto',
            }}>
              <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#2a3a50', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                Live preview
              </div>
              <div style={{ border: '1px solid #1a2638', overflow: 'hidden', width: previewW, height: previewH }}>
                <Player
                  key={`${form.aspectRatio}`}
                  component={StatsCards}
                  compositionWidth={previewCompW}
                  compositionHeight={previewCompH}
                  durationInFrames={previewDuration}
                  fps={30}
                  style={{ width: previewW, height: previewH }}
                  inputProps={{
                    rows: previewRows,
                    theme: form.theme,
                    title: form.title || template.name,
                    aspectRatio: form.aspectRatio,
                  }}
                  controls
                  autoPlay
                  loop
                />
              </div>
              <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#2a3a50', letterSpacing: '0.06em', textAlign: 'center' }}>
                {form.aspectRatio} · {previewRows.length} card{previewRows.length !== 1 ? 's' : ''}
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  )
}
