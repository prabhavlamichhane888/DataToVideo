'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { signOut } from '@/app/lib/auth-client'
import { useRouter } from 'next/navigation'

type Props = {
  name: string | null
  email: string
  image: string | null
  renderCredits?: number
}

export default function UserMenu({ name, email, image, renderCredits }: Props) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const initials = (name ?? email).slice(0, 2).toUpperCase()

  const handleSignOut = async () => {
    await signOut()
    router.push('/')
  }

  const credits = renderCredits ?? 0
  const creditsEmpty = credits === 0
  const creditsLow = credits > 0 && credits <= 2

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 bg-transparent border border-neutral-200 rounded-lg px-2.5 py-1.5 cursor-pointer hover:border-neutral-400 transition-colors"
      >
        {image ? (
          <img
            src={image}
            alt={name ?? email}
            className="w-7 h-7 rounded-full object-cover shrink-0"
          />
        ) : (
          <div className="w-7 h-7 rounded-full bg-brand text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
            {initials}
          </div>
        )}
        <span className="hidden sm:block text-sm font-semibold text-neutral-900 max-w-[120px] truncate">
          {name?.split(' ')[0] ?? email.split('@')[0]}
        </span>
        <svg
          width="12" height="12" viewBox="0 0 12 12" fill="none"
          className={`shrink-0 text-neutral-400 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        >
          <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] bg-white border border-neutral-200 rounded-xl shadow-lg min-w-[200px] z-50 overflow-hidden">
          {/* User info header */}
          <div className="px-4 py-3.5 border-b border-neutral-100 bg-neutral-50">
            <p className="text-sm font-bold text-neutral-900 truncate">
              {name ?? email.split('@')[0]}
            </p>
            <p className="text-[11px] text-neutral-400 truncate mt-0.5">
              {email}
            </p>
            {renderCredits !== undefined && (
              <div className={`mt-2.5 flex items-center justify-between rounded-md px-2.5 py-1.5 border ${
                creditsEmpty
                  ? 'bg-red-50 border-red-200'
                  : creditsLow
                    ? 'bg-orange-50 border-orange-200'
                    : 'bg-green-50 border-green-200'
              }`}>
                <div>
                  <span className={`text-[11px] font-bold ${
                    creditsEmpty ? 'text-red-600' : creditsLow ? 'text-orange-600' : 'text-green-700'
                  }`}>
                    {credits} render{credits !== 1 ? 's' : ''} left
                  </span>
                  {credits <= 2 && (
                    <span className={`block text-[10px] mt-0.5 ${creditsEmpty ? 'text-red-600' : 'text-orange-600'}`}>
                      {creditsEmpty ? 'No renders — top up to continue' : 'Running low — top up soon'}
                    </span>
                  )}
                </div>
                {credits <= 2 && (
                  <Link
                    href="/subscribe"
                    onClick={() => setOpen(false)}
                    className={`text-[11px] font-bold no-underline whitespace-nowrap ml-2 ${
                      creditsEmpty ? 'text-red-600' : 'text-orange-600'
                    }`}
                  >
                    Buy more →
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Menu items */}
          <div className="p-1.5">
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-semibold text-neutral-900 no-underline hover:bg-neutral-100 transition-colors"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
              </svg>
              Account settings
            </Link>

            <Link
              href="/dashboard"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-semibold text-neutral-900 no-underline hover:bg-neutral-100 transition-colors"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
              </svg>
              Dashboard
            </Link>

            <div className="my-1.5 h-px bg-neutral-100" />

            <button
              onClick={handleSignOut}
              className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-md text-sm font-semibold text-red-600 bg-transparent border-0 cursor-pointer hover:bg-red-50 transition-colors text-left"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
