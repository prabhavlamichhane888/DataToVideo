'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

export default function CookieConsent() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const consent = localStorage.getItem('cookie-consent')
    if (!consent) setVisible(true)
  }, [])

  function accept() {
    localStorage.setItem('cookie-consent', 'accepted')
    setVisible(false)
  }

  function decline() {
    localStorage.setItem('cookie-consent', 'declined')
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div style={{
      position: 'fixed',
      bottom: 24,
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 9999,
      background: '#fff',
      border: '1px solid #EBEBEB',
      borderRadius: 10,
      boxShadow: '0 4px 24px rgba(0,0,0,0.10)',
      padding: '16px 20px',
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      maxWidth: 560,
      width: 'calc(100vw - 32px)',
      fontFamily: 'var(--font-jakarta, system-ui, sans-serif)',
    }}>
      <p style={{ fontSize: 13, color: '#555', lineHeight: 1.5, flex: 1, margin: 0 }}>
        We use cookies for analytics and to remember your preferences.{' '}
        <Link href="/privacy" style={{ color: '#FF2020', textDecoration: 'underline' }}>
          Privacy Policy
        </Link>
      </p>
      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
        <button
          onClick={decline}
          style={{
            padding: '7px 14px',
            background: '#F5F5F5',
            border: '1px solid #E0E0E0',
            borderRadius: 6,
            fontSize: 12.5,
            fontWeight: 600,
            color: '#555',
            cursor: 'pointer',
          }}
        >
          Decline
        </button>
        <button
          onClick={accept}
          style={{
            padding: '7px 14px',
            background: '#FF2020',
            border: 'none',
            borderRadius: 6,
            fontSize: 12.5,
            fontWeight: 700,
            color: '#fff',
            cursor: 'pointer',
          }}
        >
          Accept
        </button>
      </div>
    </div>
  )
}
