export const TEMPLATES = [
  {
    slug: 'stats-cards',
    name: 'Stats Cards',
    tagline: 'Visual stat showcase',
    description: 'Hexagon stat cards with title and description, perfect for "How rare are you?" style videos.',
    examples: ['Human traits stats', 'Fun facts', 'Population percentages'],
    columns: ['stat', 'sublabel', 'title', 'description'],
    accentColor: '#e74c3c',
    rowCap: 12,
    defaultMusicUrl: '/music/stats-cards.mp3',
    defaultVoiceoverUrl: '/voiceover/stats-cards.mp3',
    defaultRows: [
      { stat: '99.9%',    sublabel: 'OF PEOPLE',    title: 'Ultra Rare',    description: 'Only a tiny fraction of the population shares this trait.',              imageUrl: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/1f48e.svg',    imageScale: 0.85 },
      { stat: '1 in 100', sublabel: 'WORLDWIDE',    title: 'Very Rare',     description: 'A rare characteristic found in very few individuals.',                  imageUrl: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/1f984.svg',    imageScale: 0.85 },
      { stat: '0.1%',     sublabel: 'EVER BORN',    title: 'Extraordinary', description: 'Fewer than 1 in 1,000 people throughout history.',                     imageUrl: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/1f355.svg',    imageScale: 0.85 },
      { stat: '1 in 12',  sublabel: 'GLOBALLY',     title: 'Uncommon',      description: 'Less common than most people realize.',                                 imageUrl: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/1f1fa-1f1f8.svg', imageScale: 0.85 },
      { stat: '37.2T',    sublabel: 'CELLS IN YOU', title: 'Complexity',    description: 'Your body contains roughly 37 trillion cells working in unison.',       imageUrl: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/1f9ec.svg',    imageScale: 0.85 },
      { stat: '7.04B',    sublabel: 'HEARTBEATS',   title: 'Lifetime',      description: 'The average heart beats over 7 billion times in a lifetime.',           imageUrl: 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/2764.svg',     imageScale: 0.85 },
    ],
  },
] as const

export type TemplateSlug = typeof TEMPLATES[number]['slug']
export type Template = typeof TEMPLATES[number]

export function getTemplate(slug: string): Template | undefined {
  return TEMPLATES.find((t) => t.slug === slug) as Template | undefined
}
