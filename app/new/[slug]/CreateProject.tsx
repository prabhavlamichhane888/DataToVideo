'use client'

import React, { useState, useRef, useCallback } from 'react'
import Link from 'next/link'
import type { Template } from '@/app/lib/templates'

interface Props {
  template: Template
}

type Step = 1 | 2 | 3

interface FormState {
  title: string
  theme: 'default' | 'light' | 'neon'
  aspectRatio: '16:9' | '9:16'
  file: File | null
  parsedRows: Record<string, unknown>[] | null
  errors: Record<string, string> | null
}

const THEMES = [
  {
    id: 'default' as const,
    label: 'Default',
    bg: '#070b12',
    accent: '#00d4ff',
    desc: 'Dark blue',
  },
  {
    id: 'light' as const,
    label: 'Light',
    bg: '#f4f6fa',
    accent: '#0066cc',
    desc: 'Clean white',
  },
  {
    id: 'neon' as const,
    label: 'Neon',
    bg: '#030508',
    accent: '#00ff88',
    desc: 'Dark green',
  },
]

const PRICE = 5.00

export function CreateProject({ template }: Props) {
  const [step, setStep] = useState<Step>(1)
  const [form, setForm] = useState<FormState>({
    title: '',
    theme: 'default',
    aspectRatio: '16:9',
    file: null,
    parsedRows: null,
    errors: null,
  })
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      setForm((f) => ({ ...f, errors: { file: 'Upload a .xlsx file' } }))
      return
    }
    setForm((f) => ({ ...f, file, errors: null, parsedRows: null }))

    const fd = new FormData()
    fd.append('file', file)
    fd.append('slug', template.slug)

    const res = await fetch('/api/validate-sheet', { method: 'POST', body: fd })
    const data = await res.json()

    if (!data.valid) {
      setForm((f) => ({ ...f, errors: { file: data.errors?.join(' · ') ?? 'Invalid file' }, parsedRows: null }))
    } else {
      setForm((f) => ({ ...f, errors: null, parsedRows: data.rows }))
    }
  }, [template.slug])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const canProceedStep2 =
    form.file !== null &&
    form.parsedRows !== null &&
    form.title.trim().length > 0 &&
    !form.errors

  const handlePay = async () => {
    if (!form.parsedRows || !form.title.trim()) return

    const createRes = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        templateId: template.slug,
        title: form.title.trim(),
        theme: form.theme,
        aspectRatio: form.aspectRatio,
        sheetData: form.parsedRows,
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
    window.location.href = url
  }

  const accentColor = template.accentColor

  return (
    <>
      <style>{`
        .step-content { animation: dtv-fade-up 0.35s ease both; }
        .drop-zone {
          transition: border-color 0.2s, background 0.2s;
        }
        .drop-zone.dragging {
          border-color: ${accentColor} !important;
          background: ${accentColor}0d !important;
        }
        .theme-swatch { transition: transform 0.15s, box-shadow 0.15s; cursor: pointer; }
        .theme-swatch:hover { transform: scale(1.04); }
        .theme-swatch.active { box-shadow: 0 0 0 2px #070b12, 0 0 0 3px ${accentColor}; }
        .ratio-btn { transition: background 0.15s, color 0.15s, border-color 0.15s; cursor: pointer; }
        .ratio-btn.active {
          background: ${accentColor}18;
          border-color: ${accentColor}60;
          color: ${accentColor};
        }
        .pay-btn {
          transition: filter 0.15s, transform 0.15s;
          clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px));
        }
        .pay-btn:hover { filter: brightness(1.1); transform: translateY(-1px); }
        .pay-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; filter: none; }
        .next-btn {
          transition: background 0.15s, color 0.15s;
          clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px));
        }
        .next-btn:disabled { opacity: 0.35; cursor: not-allowed; }
        .input-field {
          background: #0a0f1a; border: 1px solid #1a2638; color: #c8d4e8;
          font-family: var(--font-syne), sans-serif; font-size: 14px;
          padding: 12px 16px; outline: none; width: 100%; box-sizing: border-box;
          transition: border-color 0.15s;
        }
        .input-field:focus { border-color: ${accentColor}60; }
        .input-field::placeholder { color: #2a3a50; }
      `}</style>

      <main style={{ background: '#070b12', minHeight: '100vh', fontFamily: 'var(--font-syne), sans-serif', color: '#c8d4e8' }}>
        {/* Nav */}
        <nav style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '20px 48px', borderBottom: '1px solid #1a2638',
        }}>
          <Link href="/templates" style={{
            fontFamily: 'var(--font-jetbrains), monospace', fontSize: '12px',
            color: '#00d4ff', letterSpacing: '0.18em', textTransform: 'uppercase',
            textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '3px',
          }}>
            DATA<span style={{ color: '#243248', margin: '0 1px' }}>▸</span>VIDEO
          </Link>
          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#2a3a50', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            /new/{template.slug}
          </span>
        </nav>

        <div style={{ display: 'flex', minHeight: 'calc(100vh - 73px)' }}>
          {/* Step sidebar */}
          <aside style={{
            width: '240px', flexShrink: 0,
            borderRight: '1px solid #1a2638',
            padding: '48px 32px',
            display: 'flex', flexDirection: 'column', gap: '0',
          }}>
            {[
              { num: 1, label: 'Get Template' },
              { num: 2, label: 'Upload & Configure' },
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
                      fontFamily: 'var(--font-jetbrains), monospace',
                      fontSize: '11px', fontWeight: 600,
                      color: done ? '#070b12' : active ? accentColor : '#2a3a50',
                    }}>
                      {done ? '✓' : num}
                    </div>
                    <span style={{
                      fontSize: '13px', fontWeight: active ? 600 : 400,
                      color: active ? '#e8edf5' : done ? '#7a94b0' : '#2a3a50',
                    }}>
                      {label}
                    </span>
                  </div>
                  {i < 2 && (
                    <div style={{
                      width: '1px', height: '20px', marginLeft: '13px',
                      background: done ? accentColor : '#1a2638', opacity: done ? 0.4 : 1,
                    }} />
                  )}
                </div>
              )
            })}

            {/* Template badge */}
            <div style={{ marginTop: 'auto', paddingTop: '32px', borderTop: '1px solid #1a2638' }}>
              <div style={{
                fontFamily: 'var(--font-jetbrains), monospace',
                fontSize: '9px', color: '#2a3a50', letterSpacing: '0.1em',
                textTransform: 'uppercase', marginBottom: '8px',
              }}>
                Template
              </div>
              <div style={{
                fontSize: '14px', fontWeight: 600, color: accentColor,
              }}>
                {template.name}
              </div>
              <div style={{ fontSize: '12px', color: '#4a607a', marginTop: '2px' }}>
                {template.tagline}
              </div>
            </div>
          </aside>

          {/* Main content */}
          <main style={{ flex: 1, padding: '48px', maxWidth: '720px' }}>
            {/* Step 1 */}
            {step === 1 && (
              <div className="step-content">
                <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: accentColor, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '20px' }}>
                  step 01 / 03
                </div>
                <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#e8edf5', margin: '0 0 8px', letterSpacing: '-0.02em' }}>
                  Download the template
                </h1>
                <p style={{ color: '#4a607a', fontSize: '14px', lineHeight: 1.6, margin: '0 0 40px', maxWidth: '480px' }}>
                  The spreadsheet has fixed column headers that match this template&apos;s animation. Fill the example rows or replace them with your data.
                </p>

                {/* Schema preview */}
                <div style={{ marginBottom: '36px' }}>
                  <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#4a607a', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '12px' }}>
                    Required columns
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {template.columns.map((col) => (
                      <span key={col} style={{
                        fontFamily: 'var(--font-jetbrains), monospace',
                        fontSize: '12px', padding: '6px 14px',
                        background: `${accentColor}0d`,
                        border: `1px solid ${accentColor}28`,
                        color: accentColor,
                        letterSpacing: '0.04em',
                      }}>
                        {col}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Download button */}
                <a
                  href={`/templates/${template.slug}.xlsx`}
                  download
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: '10px',
                    background: accentColor, color: '#070b12',
                    fontFamily: 'var(--font-syne), sans-serif',
                    fontWeight: 700, fontSize: '14px', letterSpacing: '0.03em',
                    padding: '13px 28px', textDecoration: 'none',
                    clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))',
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M8 2v8M5 7l3 3 3-3M2 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Download .xlsx Template
                </a>

                <div style={{ marginTop: '40px', paddingTop: '32px', borderTop: '1px solid #1a2638' }}>
                  <button
                    onClick={() => setStep(2)}
                    style={{
                      background: 'none', border: 'none',
                      fontFamily: 'var(--font-syne), sans-serif',
                      fontSize: '14px', fontWeight: 600, color: '#7a94b0',
                      cursor: 'pointer', padding: '8px 0',
                      display: 'flex', alignItems: 'center', gap: '8px',
                      letterSpacing: '0.01em',
                    }}
                  >
                    My data is ready — continue
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                </div>
              </div>
            )}

            {/* Step 2 */}
            {step === 2 && (
              <div className="step-content">
                <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: accentColor, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '20px' }}>
                  step 02 / 03
                </div>
                <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#e8edf5', margin: '0 0 8px', letterSpacing: '-0.02em' }}>
                  Upload & configure
                </h1>
                <p style={{ color: '#4a607a', fontSize: '14px', lineHeight: 1.6, margin: '0 0 36px', maxWidth: '480px' }}>
                  Upload your filled spreadsheet, give your video a title, and choose a visual style.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                  {/* Upload zone */}
                  <div>
                    <label style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#4a607a', letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block', marginBottom: '10px' }}>
                      Spreadsheet file
                    </label>
                    <div
                      className={`drop-zone${isDragging ? ' dragging' : ''}`}
                      onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={onDrop}
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        border: `1px dashed ${form.file ? `${accentColor}60` : '#1a2638'}`,
                        background: form.file ? `${accentColor}08` : '#0a0f1a',
                        padding: '32px', cursor: 'pointer',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px',
                        textAlign: 'center',
                      }}
                    >
                      {form.file ? (
                        <>
                          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                            <rect x="2" y="2" width="24" height="24" rx="1" stroke={accentColor} strokeWidth="1.5" />
                            <path d="M8 14l4 4 8-8" stroke={accentColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '12px', color: accentColor }}>
                            {form.file.name}
                          </span>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#4a607a' }}>
                            click to change file
                          </span>
                        </>
                      ) : (
                        <>
                          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                            <path d="M14 20V8M8 14l6-6 6 6" stroke="#2a3a50" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M5 22h18" stroke="#2a3a50" strokeWidth="1.5" strokeLinecap="round"/>
                          </svg>
                          <span style={{ fontFamily: 'var(--font-syne), sans-serif', fontSize: '14px', color: '#4a607a', fontWeight: 500 }}>
                            Drop your .xlsx file here
                          </span>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#2a3a50' }}>
                            or click to browse
                          </span>
                        </>
                      )}
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls"
                      style={{ display: 'none' }}
                      onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                    />
                    {form.errors?.file && (
                      <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px', color: '#ef4444', marginTop: '6px' }}>
                        ⚠ {form.errors.file}
                      </div>
                    )}
                  </div>

                  {/* Parsed preview */}
                  {form.parsedRows && form.parsedRows.length > 0 && (
                    <div style={{ background: '#0a0f1a', border: '1px solid #1a2638', overflow: 'auto' }}>
                      <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#2a3a50', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '8px 14px', borderBottom: '1px solid #1a2638' }}>
                        Preview — {form.parsedRows.length} rows parsed
                      </div>
                      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr>
                            {template.columns.map((col) => (
                              <th key={col} style={{
                                fontFamily: 'var(--font-jetbrains), monospace',
                                fontSize: '9px', letterSpacing: '0.1em', textTransform: 'uppercase',
                                color: accentColor, padding: '8px 14px',
                                textAlign: 'left', background: `${accentColor}08`,
                                borderBottom: '1px solid #1a2638',
                              }}>
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {form.parsedRows.slice(0, 3).map((row, i) => (
                            <tr key={i} style={{ borderBottom: '1px solid #0f1826' }}>
                              {template.columns.map((col) => (
                                <td key={col} style={{
                                  fontFamily: 'var(--font-jetbrains), monospace',
                                  fontSize: '11px', color: '#7a94b0',
                                  padding: '8px 14px',
                                }}>
                                  {String(row[col] ?? '—')}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Title */}
                  <div>
                    <label style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#4a607a', letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block', marginBottom: '10px' }}>
                      Video title
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="e.g. Top 10 Richest Companies 2024"
                      value={form.title}
                      onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    />
                  </div>

                  {/* Theme */}
                  <div>
                    <label style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#4a607a', letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block', marginBottom: '12px' }}>
                      Theme
                    </label>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      {THEMES.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => setForm((f) => ({ ...f, theme: t.id }))}
                          className={`theme-swatch${form.theme === t.id ? ' active' : ''}`}
                          style={{
                            background: 'none', border: 'none', padding: 0,
                            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
                          }}
                        >
                          <div style={{
                            width: '56px', height: '36px',
                            background: t.bg,
                            border: `1px solid ${form.theme === t.id ? accentColor : '#1a2638'}`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}>
                            <div style={{ width: '20px', height: '3px', background: t.accent }} />
                          </div>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: form.theme === t.id ? '#e8edf5' : '#4a607a', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                            {t.label}
                          </span>
                        </button>
                      ))}
                    </div>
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
                      ].map((r) => (
                        <button
                          key={r.id}
                          onClick={() => setForm((f) => ({ ...f, aspectRatio: r.id }))}
                          className={`ratio-btn${form.aspectRatio === r.id ? ' active' : ''}`}
                          style={{
                            background: '#0a0f1a',
                            border: '1px solid #1a2638',
                            padding: '12px 24px',
                            cursor: 'pointer',
                            fontFamily: 'var(--font-syne), sans-serif',
                            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px',
                            marginRight: '-1px',
                          }}
                        >
                          <span style={{ fontSize: '14px', fontWeight: 700, color: 'inherit' }}>{r.label}</span>
                          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{r.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Next */}
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center', paddingTop: '8px', borderTop: '1px solid #1a2638' }}>
                    <button
                      onClick={() => setStep(1)}
                      style={{
                        background: 'none', border: 'none', cursor: 'pointer',
                        fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px',
                        color: '#4a607a', letterSpacing: '0.08em', textTransform: 'uppercase',
                        padding: '10px 0',
                      }}
                    >
                      ← Back
                    </button>
                    <button
                      onClick={() => setStep(3)}
                      disabled={!canProceedStep2}
                      className="next-btn"
                      style={{
                        background: canProceedStep2 ? accentColor : '#1a2638',
                        color: canProceedStep2 ? '#070b12' : '#2a3a50',
                        border: 'none', cursor: canProceedStep2 ? 'pointer' : 'not-allowed',
                        fontFamily: 'var(--font-syne), sans-serif',
                        fontWeight: 700, fontSize: '14px', letterSpacing: '0.03em',
                        padding: '13px 28px',
                        display: 'inline-flex', alignItems: 'center', gap: '8px',
                      }}
                    >
                      Continue to Payment
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M2.5 7h9M8 3.5l3.5 3.5L8 10.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3 */}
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

                {/* Summary card */}
                <div style={{
                  border: '1px solid #1a2638', background: '#0a0f1a',
                  marginBottom: '32px', overflow: 'hidden',
                }}>
                  <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#2a3a50', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '10px 20px', background: '#0d1422', borderBottom: '1px solid #1a2638' }}>
                    Order summary
                  </div>
                  {[
                    { label: 'Template', value: template.name },
                    { label: 'Title', value: form.title || '—' },
                    { label: 'Theme', value: THEMES.find((t) => t.id === form.theme)?.label ?? form.theme },
                    { label: 'Aspect ratio', value: form.aspectRatio === '16:9' ? '16:9 (YouTube)' : '9:16 (Shorts)' },
                    { label: 'Format', value: 'MP4 · H.264' },
                  ].map(({ label, value }) => (
                    <div key={label} style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
                      padding: '12px 20px', borderBottom: '1px solid #0f1826',
                    }}>
                      <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px', color: '#4a607a', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                        {label}
                      </span>
                      <span style={{ fontFamily: 'var(--font-syne), sans-serif', fontSize: '13px', fontWeight: 600, color: '#c8d4e8' }}>
                        {value}
                      </span>
                    </div>
                  ))}
                  {/* Price row */}
                  <div style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
                    padding: '16px 20px', background: `${accentColor}08`,
                    borderTop: `1px solid ${accentColor}20`,
                  }}>
                    <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px', color: accentColor, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                      Total
                    </span>
                    <span style={{ fontFamily: 'var(--font-syne), sans-serif', fontSize: '20px', fontWeight: 800, color: accentColor }}>
                      ${PRICE.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Pay button */}
                <button
                  onClick={handlePay}
                  className="pay-btn"
                  style={{
                    background: accentColor, color: '#070b12',
                    border: 'none', cursor: 'pointer',
                    fontFamily: 'var(--font-syne), sans-serif',
                    fontWeight: 700, fontSize: '16px', letterSpacing: '0.03em',
                    padding: '16px 40px', width: '100%',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <rect x="1.5" y="4.5" width="15" height="10" rx="1" stroke="currentColor" strokeWidth="1.5"/>
                    <path d="M1.5 7.5h15" stroke="currentColor" strokeWidth="1.5"/>
                  </svg>
                  Pay ${PRICE.toFixed(2)} & Render
                </button>

                <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#2a3a50', textAlign: 'center', marginTop: '12px', letterSpacing: '0.06em' }}>
                  Secured by Stripe · One-time payment · No subscription
                </div>

                <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid #1a2638' }}>
                  <button
                    onClick={() => setStep(2)}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px',
                      color: '#4a607a', letterSpacing: '0.08em', textTransform: 'uppercase',
                      padding: 0,
                    }}
                  >
                    ← Edit configuration
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
      </main>
    </>
  )
}
