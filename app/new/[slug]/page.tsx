import { notFound } from 'next/navigation'
import { getTemplate } from '@/app/lib/templates'
import { CreateProject } from './CreateProject'
import { requirePaidAccess } from '@/app/lib/session'
import { prisma } from '@/app/lib/db'

interface Props {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ draft?: string }>
}

export default async function NewProjectPage({ params, searchParams }: Props) {
  const session = await requirePaidAccess()

  const [{ slug }, { draft }, dbUser] = await Promise.all([
    params,
    searchParams,
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { renderCredits: true },
    }),
  ])

  const template = getTemplate(slug)
  if (!template) notFound()

  // Only resume a draft that's actually still a draft, still belongs to this template and
  // this user — a stale/foreign/already-rendered link just falls back to a blank editor.
  const draftProject = draft
    ? await prisma.project.findFirst({
        where: { projectId: draft, userId: session.user.id, templateId: slug, status: 'DRAFT' },
      })
    : null

  return (
    <CreateProject
      template={template}
      renderCredits={dbUser?.renderCredits ?? 0}
      initialProject={draftProject ?? undefined}
    />
  )
}
