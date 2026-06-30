import { notFound } from 'next/navigation'
import { getTemplate } from '@/app/lib/templates'
import { CreateProject } from './CreateProject'
import { requirePaidAccess } from '@/app/lib/session'
import { prisma } from '@/app/lib/db'

interface Props {
  params: Promise<{ slug: string }>
}

export default async function NewProjectPage({ params }: Props) {
  const session = await requirePaidAccess()

  const [{ slug }, dbUser] = await Promise.all([
    params,
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { renderCredits: true },
    }),
  ])

  const template = getTemplate(slug)
  if (!template) notFound()

  return <CreateProject template={template} renderCredits={dbUser?.renderCredits ?? 0} />
}
