import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import Link from 'next/link'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import DeleteProjectButton from '@/app/components/DeleteProjectButton'
import UserMenu from '@/app/components/UserMenu'
import PaymentSuccessBanner from '@/app/components/PaymentSuccessBanner'

const STATUS_BADGE: Record<string, string> = {
  DRAFT:            'bg-neutral-100 text-neutral-500',
  AWAITING_PAYMENT: 'bg-orange-50 text-orange-600',
  QUEUED:           'bg-blue-50 text-blue-600',
  GENERATING:       'bg-green-50 text-green-600',
  FINALIZING:       'bg-green-50 text-green-600',
  RETRYING:         'bg-yellow-50 text-yellow-600',
  COMPLETED:        'bg-green-50 text-green-700',
  FAILED:           'bg-red-50 text-red-600',
  PAUSED:           'bg-yellow-50 text-yellow-600',
  CANCELLED:        'bg-purple-50 text-purple-600',
}

const STATUS_LABEL: Record<string, string> = {
  DRAFT:            'Draft',
  AWAITING_PAYMENT: 'Awaiting payment',
  QUEUED:           'Queued',
  GENERATING:       'Rendering',
  FINALIZING:       'Finalizing',
  RETRYING:         'Retrying',
  COMPLETED:        'Completed',
  FAILED:           'Failed',
  PAUSED:           'Paused',
  CANCELLED:        'Cancelled',
}

const ACTIVE_STATUSES = ['QUEUED', 'GENERATING', 'FINALIZING', 'RETRYING']

function greeting(name: string | null) {
  const hour = new Date().getHours()
  const time = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const first = name?.split(' ')[0] ?? null
  return first ? `${time}, ${first}` : time
}

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect('/sign-in')

  const [projects, counts, dbUser] = await Promise.all([
    prisma.project.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      select: {
        projectId: true,
        title: true,
        templateId: true,
        theme: true,
        aspectRatio: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.project.groupBy({
      by: ['status'],
      where: { userId: session.user.id },
      _count: { status: true },
    }),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { renderCredits: true },
    }),
  ])

  const countMap = Object.fromEntries(counts.map(c => [c.status, c._count.status]))
  const total = projects.length
  const completed = countMap['COMPLETED'] ?? 0
  const rendering = ACTIVE_STATUSES.reduce((sum, s) => sum + (countMap[s] ?? 0), 0)
  const drafts = countMap['DRAFT'] ?? 0

  const credits = dbUser?.renderCredits ?? 0
  const isEmpty = credits === 0
  const isLow = credits > 0 && credits <= 2
  const barWidth = Math.min(100, (credits / 10) * 100)

  return (
    <main className="min-h-screen bg-neutral-50">

      {/* Nav */}
      <nav className="sticky top-0 z-50 flex items-center justify-between h-14 px-6 sm:px-8 bg-white border-b border-neutral-200">
        <Link href="/" className="flex items-center gap-2 font-extrabold text-base tracking-tight text-neutral-900 no-underline">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="24" height="24" className="shrink-0">
            <rect width="32" height="32" rx="7" fill="#FF2020"/>
            <path d="M5 6 L5 26 L10 26 L10 21 L25 16 L10 11 L10 6 Z" fill="white"/>
          </svg>
          Data<span className="text-brand">To</span>Video
        </Link>

        <div className="flex items-center gap-2.5">
          <Link
            href="/templates"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand text-white text-sm font-bold rounded-md hover:bg-brand-dark transition-colors no-underline"
          >
            + New video
          </Link>
          <UserMenu
            name={session.user.name ?? null}
            email={session.user.email}
            image={session.user.image ?? null}
            renderCredits={dbUser?.renderCredits ?? 0}
          />
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">

        <PaymentSuccessBanner />

        {/* Greeting */}
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-900 mb-1">
            {greeting(session.user.name ?? null)}
          </h1>
          <p className="text-sm text-neutral-500">
            {total === 0
              ? 'Start by choosing a template below.'
              : `You have ${total} project${total !== 1 ? 's' : ''} total.`}
          </p>
        </div>

        {/* Credit balance card */}
        <div className={`rounded-xl border p-5 mb-7 flex items-center justify-between gap-5 flex-wrap ${
          isEmpty
            ? 'bg-red-50 border-red-200'
            : isLow
              ? 'bg-orange-50 border-orange-200'
              : 'bg-green-50 border-green-200'
        }`}>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2 mb-2">
              <span className={`text-3xl font-extrabold leading-none tracking-tight ${
                isEmpty ? 'text-red-600' : isLow ? 'text-orange-600' : 'text-green-700'
              }`}>
                {credits}
              </span>
              <span className={`text-sm font-semibold ${
                isEmpty ? 'text-red-600' : isLow ? 'text-orange-600' : 'text-green-700'
              }`}>
                render{credits !== 1 ? 's' : ''} remaining
              </span>
            </div>
            <div className={`h-1.5 rounded-full overflow-hidden max-w-xs ${
              isEmpty ? 'bg-red-100' : isLow ? 'bg-orange-100' : 'bg-green-100'
            }`}>
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isEmpty ? 'bg-red-500' : isLow ? 'bg-orange-500' : 'bg-green-500'
                }`}
                style={{ width: `${barWidth}%` }}
              />
            </div>
            <p className={`mt-2 text-xs ${
              isEmpty ? 'text-red-600' : isLow ? 'text-orange-600' : 'text-green-700'
            }`}>
              {isEmpty
                ? "You're out of renders. Buy more to create videos."
                : isLow
                  ? 'Running low — top up before you run out.'
                  : 'Each video render uses 1 credit. Buy more at any time.'}
            </p>
          </div>
          <Link
            href="/subscribe"
            className={`inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-bold rounded-lg border no-underline whitespace-nowrap transition-colors ${
              isEmpty
                ? 'bg-red-600 text-white border-red-600 hover:bg-red-700'
                : isLow
                  ? 'bg-orange-600 text-white border-orange-600 hover:bg-orange-700'
                  : 'bg-white text-neutral-900 border-neutral-200 hover:bg-neutral-50'
            }`}
          >
            {isEmpty ? 'Buy renders' : 'Buy more renders'} — $10
          </Link>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-9">
          {[
            { label: 'Total projects', value: total,     valueClass: 'text-neutral-900' },
            { label: 'Completed',      value: completed, valueClass: 'text-green-600' },
            { label: 'Processing',     value: rendering, valueClass: 'text-blue-600' },
            { label: 'Drafts',         value: drafts,    valueClass: 'text-neutral-400' },
          ].map(stat => (
            <div key={stat.label} className="bg-white border border-neutral-200 rounded-lg px-5 py-4">
              <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-1.5">
                {stat.label}
              </p>
              <p className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${stat.valueClass}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Project list header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold tracking-tight text-neutral-900">Projects</h2>
          {total > 0 && (
            <Link href="/templates" className="text-sm font-semibold text-brand no-underline hover:underline">
              + New video
            </Link>
          )}
        </div>

        {projects.length === 0 ? (
          <div className="bg-white border-2 border-dashed border-neutral-200 rounded-xl py-20 px-10 flex flex-col items-center gap-5 text-center">
            <span className="text-4xl">🎬</span>
            <div>
              <p className="text-base font-bold text-neutral-900 mb-1.5">No projects yet</p>
              <p className="text-sm text-neutral-400">Pick a template and upload your spreadsheet to get started.</p>
            </div>
            <Link
              href="/templates"
              className="inline-flex items-center bg-brand text-white px-8 py-3.5 font-bold text-sm rounded-lg no-underline hover:bg-brand-dark transition-colors"
            >
              Choose a template →
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {projects.map(project => {
              const badgeClass = STATUS_BADGE[project.status] ?? STATUS_BADGE.DRAFT
              const label = STATUS_LABEL[project.status] ?? project.status
              return (
                <div
                  key={project.projectId}
                  className="bg-white border border-neutral-200 rounded-xl px-5 py-4 flex flex-wrap sm:flex-nowrap items-center gap-4"
                >
                  <div className="flex-1 min-w-0 w-full sm:w-auto">
                    <p className="text-sm font-bold text-neutral-900 truncate mb-1">
                      {project.title}
                    </p>
                    <p className="text-xs text-neutral-400">
                      {project.templateId} · {project.theme} · {project.aspectRatio} · {new Date(project.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shrink-0 ${badgeClass}`}>
                    {label}
                  </span>

                  <div className="flex items-center gap-2 shrink-0 ml-auto sm:ml-0">
                    {project.status === 'COMPLETED' && (
                      <Link
                        href={`/projects/${project.projectId}`}
                        className="text-xs font-semibold text-green-700 border border-green-200 px-3.5 py-1.5 rounded-md no-underline hover:bg-green-50 transition-colors"
                      >
                        View
                      </Link>
                    )}
                    {ACTIVE_STATUSES.includes(project.status) && (
                      <Link
                        href={`/projects/${project.projectId}/status`}
                        className="text-xs font-semibold text-blue-600 border border-blue-200 px-3.5 py-1.5 rounded-md no-underline hover:bg-blue-50 transition-colors"
                      >
                        Watch
                      </Link>
                    )}
                    {(project.status === 'PAUSED' || project.status === 'CANCELLED' || project.status === 'FAILED') && (
                      <Link
                        href={`/projects/${project.projectId}/status`}
                        className="text-xs font-semibold text-yellow-700 border border-yellow-200 px-3.5 py-1.5 rounded-md no-underline hover:bg-yellow-50 transition-colors"
                      >
                        Resume
                      </Link>
                    )}
                    {project.status === 'DRAFT' && (
                      <Link
                        href={`/new/${project.templateId}?draft=${project.projectId}`}
                        className="text-xs font-medium text-neutral-600 border border-neutral-200 px-3.5 py-1.5 rounded-md no-underline hover:bg-neutral-50 transition-colors"
                      >
                        Continue
                      </Link>
                    )}
                    {project.status === 'AWAITING_PAYMENT' && (
                      <Link
                        href={`/new/${project.templateId}`}
                        className="text-xs font-semibold text-orange-600 border border-orange-200 px-3.5 py-1.5 rounded-md no-underline hover:bg-orange-50 transition-colors"
                      >
                        Pay
                      </Link>
                    )}
                    <DeleteProjectButton projectId={project.projectId} status={project.status} />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}
