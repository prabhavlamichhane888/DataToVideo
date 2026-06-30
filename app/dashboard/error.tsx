'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[dashboard]', error)
  }, [error])

  return (
    <main className="min-h-screen bg-neutral-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <p className="text-4xl mb-4">⚠️</p>
        <h1 className="text-xl font-extrabold text-neutral-900 mb-2">
          Failed to load dashboard
        </h1>
        <p className="text-sm text-neutral-500 mb-6">
          Could not connect to the database. Try refreshing.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={reset}
            className="px-5 py-2.5 bg-brand text-white text-sm font-bold rounded-lg hover:bg-brand-dark transition-colors"
          >
            Try again
          </button>
          <Link
            href="/"
            className="px-5 py-2.5 border border-neutral-200 text-sm font-semibold text-neutral-600 rounded-lg hover:bg-neutral-100 transition-colors no-underline"
          >
            Go home
          </Link>
        </div>
      </div>
    </main>
  )
}
