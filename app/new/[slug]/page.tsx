import { notFound, redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@/app/lib/auth'
import { getTemplate } from '@/app/lib/templates'
import { CreateProject } from './CreateProject'

interface Props {
  params: Promise<{ slug: string }>
}

export default async function NewProjectPage({ params }: Props) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect('/sign-in')

  const { slug } = await params
  const template = getTemplate(slug)
  if (!template) notFound()

  return <CreateProject template={template} />
}
