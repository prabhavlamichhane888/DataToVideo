'use client'

import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function PaymentSuccessBanner() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (searchParams.get('payment') === 'success') {
      setVisible(true)
      router.replace(pathname, { scroll: false })
      const t = setTimeout(() => setVisible(false), 6000)
      return () => clearTimeout(t)
    }
  }, [searchParams, router, pathname])

  if (!visible) return null

  return (
    <div style={{
      background: '#F0FDF4', border: '1px solid #BBF7D0',
      borderRadius: 10, padding: '14px 20px',
      display: 'flex', alignItems: 'center', gap: 12,
      marginBottom: 24,
    }}>
      <span style={{ fontSize: 18 }}>✓</span>
      <div>
        <div style={{ fontWeight: 700, fontSize: 14, color: '#166534' }}>Payment successful</div>
        <div style={{ fontSize: 13, color: '#15803D', marginTop: 2 }}>
          Your credits have been added. You can now render videos.
        </div>
      </div>
    </div>
  )
}
