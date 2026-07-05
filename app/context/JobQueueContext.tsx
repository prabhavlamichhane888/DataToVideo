'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

export type RenderStatus =
  | 'QUEUED' | 'GENERATING' | 'FINALIZING' | 'RETRYING'
  | 'COMPLETED' | 'FAILED' | 'PAUSED' | 'CANCELLED'

export interface TrackedJob {
  projectId: string
  title: string
  templateId: string
  status: RenderStatus
  renderProgress?: number | null
  videoUrl?: string | null
  failureReason?: string | null
  finalStatus?: 'COMPLETED' | 'FAILED'
  dismissAt?: number
}

interface JobQueueContextValue {
  trackedJobs: TrackedJob[]
  addJob: (projectId: string, title: string, templateId: string) => void
  removeJob: (projectId: string) => void
}

const JobQueueContext = createContext<JobQueueContextValue | null>(null)

const STORAGE_KEY = 'dtv_tracked_jobs'
const DISMISS_DELAY = 6000
const TERMINAL = new Set<RenderStatus>(['COMPLETED', 'FAILED', 'CANCELLED'])

function loadStored(): TrackedJob[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as TrackedJob[]) : []
  } catch {
    return []
  }
}

// Terminal jobs are dropped from local state once their dismiss window elapses (see the
// setTimeout in startSSE) — so anything still around to persist is either active or a
// just-finished row mid-dismiss-countdown. Nothing stale survives a reload.
function saveStored(jobs: TrackedJob[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs))
  } catch {}
}

export function JobQueueProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [trackedJobs, setTrackedJobs] = useState<TrackedJob[]>([])
  const eventSourcesRef = useRef<Map<string, EventSource>>(new Map())
  const hydratedRef = useRef(false)
  // Title lookup for the completion toast below — read via ref instead of the
  // `trackedJobs` state directly so startSSE (built once via useCallback) always sees
  // the latest value instead of whatever was current when its closure was created.
  const jobsRef = useRef<Map<string, TrackedJob>>(new Map())
  // Guards against firing the same toast twice — the SSE stream can still deliver a
  // second terminal event before it closes, and a page reload could re-hydrate a job
  // that's already mid-dismiss.
  const notifiedRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    jobsRef.current = new Map(trackedJobs.map((j) => [j.projectId, j]))
  }, [trackedJobs])

  const startSSE = useCallback((projectId: string) => {
    if (eventSourcesRef.current.has(projectId)) return
    const es = new EventSource(`/api/render/${projectId}/stream`)
    eventSourcesRef.current.set(projectId, es)

    es.onmessage = (e) => {
      const data = JSON.parse(e.data) as {
        status: RenderStatus
        videoUrl: string | null
        renderProgress: number | null
        stage: string
        failureReason: string | null
      }

      const finalStatus = data.status === 'COMPLETED' || data.status === 'FAILED' ? data.status : undefined
      setTrackedJobs((prev) =>
        prev.map((j) =>
          j.projectId === projectId
            ? {
                ...j,
                status: data.status,
                renderProgress: data.renderProgress,
                videoUrl: data.videoUrl,
                failureReason: data.failureReason,
                ...(finalStatus ? { finalStatus, dismissAt: Date.now() + DISMISS_DELAY } : {}),
              }
            : j
        )
      )

      if (finalStatus && !notifiedRef.current.has(projectId)) {
        notifiedRef.current.add(projectId)
        const title = jobsRef.current.get(projectId)?.title ?? 'Your video'
        if (finalStatus === 'COMPLETED') {
          toast.success(`${title} — render complete`, {
            action: { label: 'View', onClick: () => router.push(`/projects/${projectId}/status`) },
          })
        } else {
          toast.error(`${title} — render failed`, {
            action: { label: 'View', onClick: () => router.push(`/projects/${projectId}/status`) },
          })
        }
      }

      if (TERMINAL.has(data.status)) {
        es.close()
        eventSourcesRef.current.delete(projectId)

        if (data.status === 'CANCELLED') {
          setTrackedJobs((prev) => prev.filter((j) => j.projectId !== projectId))
        } else {
          setTimeout(() => {
            setTrackedJobs((prev) => prev.filter((j) => j.projectId !== projectId))
          }, DISMISS_DELAY)
        }
      }
    }

    es.onerror = () => {}
  }, [router])

  const addJob = useCallback((projectId: string, title: string, templateId: string) => {
    setTrackedJobs((prev) =>
      prev.some((j) => j.projectId === projectId)
        ? prev
        : [{ projectId, title, templateId, status: 'QUEUED' as RenderStatus }, ...prev]
    )
    startSSE(projectId)
  }, [startSSE])

  const removeJob = useCallback((projectId: string) => {
    eventSourcesRef.current.get(projectId)?.close()
    eventSourcesRef.current.delete(projectId)
    setTrackedJobs((prev) => prev.filter((j) => j.projectId !== projectId))
  }, [])

  // Hydrate once from localStorage, resuming SSE for anything not already terminal —
  // a page reload mid-render shouldn't lose track of it.
  useEffect(() => {
    if (hydratedRef.current) return
    hydratedRef.current = true
    const stored = loadStored()
    setTrackedJobs(stored)
    stored.forEach((j) => {
      if (!j.finalStatus) startSSE(j.projectId)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    saveStored(trackedJobs)
  }, [trackedJobs])

  useEffect(() => {
    const sources = eventSourcesRef.current
    return () => {
      sources.forEach((es) => es.close())
      sources.clear()
    }
  }, [])

  return (
    <JobQueueContext.Provider value={{ trackedJobs, addJob, removeJob }}>
      {children}
    </JobQueueContext.Provider>
  )
}

export function useJobQueue() {
  const ctx = useContext(JobQueueContext)
  if (!ctx) throw new Error('useJobQueue must be used within JobQueueProvider')
  return ctx
}
