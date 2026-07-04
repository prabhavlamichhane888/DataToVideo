import { useEffect, useRef, useState } from 'react'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

const DEBOUNCE_MS = 1200

export interface SaveResult {
  projectId: string | null
  ok: boolean
}

/**
 * Lazily creates the Project row on the first save (once `enabled` flips true — e.g. the
 * user has typed a title) and PATCHes it on every change after that, debounced. Only one
 * request is ever in flight: an edit that arrives mid-save is coalesced into one trailing
 * save instead of firing a second, possibly duplicate-creating, request.
 *
 * `flush()` cancels any pending debounce and saves immediately. It resolves `ok: false` on
 * failure rather than just returning a (possibly stale) id, so callers like the Render
 * button can tell "saved" apart from "have an id from an earlier save, but this one failed".
 */
export function useAutosave(payload: Record<string, unknown>, enabled: boolean, initialProjectId?: string) {
  const [status, setStatus] = useState<SaveStatus>('idle')
  const [projectId, setProjectId] = useState<string | null>(initialProjectId ?? null)
  const projectIdRef = useRef<string | null>(initialProjectId ?? null)
  const payloadRef = useRef(payload)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inFlightRef = useRef<Promise<SaveResult> | null>(null)
  const rerunRef = useRef(false)
  payloadRef.current = payload

  const save = (): Promise<SaveResult> => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (inFlightRef.current) {
      rerunRef.current = true
      return inFlightRef.current
    }

    const run = async (): Promise<SaveResult> => {
      setStatus('saving')
      try {
        const id = projectIdRef.current
        const res = await fetch(id ? `/api/projects/${id}` : '/api/projects', {
          method: id ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payloadRef.current),
        })
        if (!res.ok) throw new Error(await res.text())
        if (!id) {
          projectIdRef.current = (await res.json()).projectId
          setProjectId(projectIdRef.current)
        }
        setStatus('saved')
        return { projectId: projectIdRef.current, ok: true }
      } catch {
        setStatus('error')
        return { projectId: projectIdRef.current, ok: false }
      } finally {
        inFlightRef.current = null
        if (rerunRef.current) {
          rerunRef.current = false
          save()
        }
      }
    }

    const promise = run()
    inFlightRef.current = promise
    return promise
  }

  useEffect(() => {
    if (!enabled) return
    timerRef.current = setTimeout(save, DEBOUNCE_MS)
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
    // Debounced on payload *content*, not identity — `payload` is rebuilt every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, JSON.stringify(payload)])

  return { status, projectId, flush: save }
}
