import { notFound } from 'next/navigation'
import { getTemplate } from '@/app/lib/templates'
import { CreateProject } from './CreateProject'

interface Props {
  params: Promise<{ slug: string }>
}

export default async function NewProjectPage({ params }: Props) {
  const { slug } = await params
  const template = getTemplate(slug)
  if (!template) notFound()

  return <CreateProject template={template} />
}
