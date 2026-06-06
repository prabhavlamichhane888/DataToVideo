export const TEMPLATES = [
  {
    slug: 'ranking',
    name: 'Ranking',
    tagline: 'Who dominates the list',
    description: 'Animated ranked bars with a single metric value per entry.',
    examples: ['Richest companies', 'Strongest militaries', 'Top brands'],
    columns: ['rank', 'name', 'value', 'unit'],
    accentColor: '#00d4ff',
    rowCap: 20,
  },
  {
    slug: 'leaderboard',
    name: 'Leaderboard',
    tagline: 'Rankings with scores',
    description: 'Podium-style presentation of scored entries by category.',
    examples: ['AI model benchmarks', 'Sports standings', 'App rankings'],
    columns: ['rank', 'name', 'score', 'category'],
    accentColor: '#ff6b35',
    rowCap: 20,
  },
  {
    slug: 'comparison',
    name: 'Comparison',
    tagline: 'Side-by-side analysis',
    description: 'Up to 3 metrics compared across multiple subjects.',
    examples: ['Country vs country', 'Product metrics', 'Team stats'],
    columns: ['name', 'metric_1', 'metric_2', 'metric_3'],
    accentColor: '#a855f7',
    rowCap: 10,
  },
  {
    slug: 'bar-chart-race',
    name: 'Bar Chart Race',
    tagline: 'Data evolving over time',
    description: 'Bars race across years as values change over time.',
    examples: ['Population growth', 'Market share evolution', 'GDP over decades'],
    columns: ['name', 'value', 'year'],
    accentColor: '#00e87a',
    rowCap: 300,
  },
  {
    slug: 'timeline',
    name: 'Timeline',
    tagline: 'Events through history',
    description: 'Chronological events with year, title, and description.',
    examples: ['Historical events', 'Company milestones', 'Tech evolution'],
    columns: ['year', 'event', 'description'],
    accentColor: '#fbbf24',
    rowCap: 30,
  },
  {
    slug: 'stats-cards',
    name: 'Stats Cards',
    tagline: 'Visual stat showcase',
    description: 'Hexagon stat cards with image, title, and description — perfect for "How rare are you?" style videos.',
    examples: ['Human traits stats', 'Fun facts', 'Population percentages'],
    columns: ['stat', 'sublabel', 'title', 'description'],
    accentColor: '#e74c3c',
    rowCap: 8,
  },
] as const

export type TemplateSlug = typeof TEMPLATES[number]['slug']
export type Template = typeof TEMPLATES[number]

export function getTemplate(slug: string): Template | undefined {
  return TEMPLATES.find((t) => t.slug === slug) as Template | undefined
}
