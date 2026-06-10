export const TEMPLATES = [
  {
    slug: 'stats-cards',
    name: 'Stats Cards',
    tagline: 'Visual stat showcase',
    description: 'Hexagon stat cards with title and description — perfect for "How rare are you?" style videos.',
    examples: ['Human traits stats', 'Fun facts', 'Population percentages'],
    columns: ['stat', 'sublabel', 'title', 'description'],
    accentColor: '#e74c3c',
    rowCap: 12,
    defaultMusicUrl: '/music/stats-cards.mp3',
  },
] as const

export type TemplateSlug = typeof TEMPLATES[number]['slug']
export type Template = typeof TEMPLATES[number]

export function getTemplate(slug: string): Template | undefined {
  return TEMPLATES.find((t) => t.slug === slug) as Template | undefined
}
