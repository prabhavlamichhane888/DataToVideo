'use client'

import { useState } from 'react'

export function SubscribeButton() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleClick = async () => {
    setLoading(true)
    setError(null)
    try {
      // const res = await fetch('/api/stripe/checkout', { ... }) — disabled, replaced by Dodo Payments
      const res = await fetch('/api/dodo/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error ?? 'Something went wrong. Please try again.')
        return
      }
      window.location.href = data.url
    } catch {
      setError('Network error. Please check your connection.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ textAlign: 'center' }}>
      <button
        onClick={handleClick}
        disabled={loading}
        style={{
          background: loading ? '#e5e5e5' : '#FF2020',
          color: loading ? '#999' : '#fff',
          border: 'none',
          cursor: loading ? 'not-allowed' : 'pointer',
          fontWeight: 800,
          fontSize: '17px',
          padding: '18px 48px',
          borderRadius: '10px',
          letterSpacing: '-0.02em',
          boxShadow: loading ? 'none' : '0 4px 20px rgba(255,32,32,0.28)',
          transition: 'all 0.15s',
        }}
      >
        {loading ? 'Redirecting to checkout…' : 'Unlock 10 Renders — $10'}
      </button>
      {error && (
        <p style={{ color: '#DC2626', marginTop: '14px', fontSize: '14px' }}>{error}</p>
      )}
      <p style={{ color: '#999', fontSize: '13px', marginTop: '14px' }}>
        One-time payment · No subscription · Secured by Dodo Payments
      </p>
    </div>
  )
}
