import * as XLSX from 'xlsx'
import { writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outDir = join(__dirname, '..', 'public', 'templates')

const templates = [
  {
    slug: 'ranking',
    data: [
      { rank: 1, name: 'Apple', value: 3000, unit: 'B USD' },
      { rank: 2, name: 'Microsoft', value: 2800, unit: 'B USD' },
      { rank: 3, name: 'NVIDIA', value: 2500, unit: 'B USD' },
      { rank: 4, name: 'Alphabet', value: 2000, unit: 'B USD' },
      { rank: 5, name: 'Amazon', value: 1800, unit: 'B USD' },
    ],
  },
  {
    slug: 'leaderboard',
    data: [
      { rank: 1, name: 'GPT-4o', score: 98.5, category: 'Reasoning' },
      { rank: 2, name: 'Claude 3.5', score: 97.2, category: 'Reasoning' },
      { rank: 3, name: 'Gemini 1.5', score: 95.1, category: 'Reasoning' },
      { rank: 4, name: 'Llama 3', score: 91.0, category: 'Open Source' },
      { rank: 5, name: 'Mistral', score: 88.3, category: 'Open Source' },
    ],
  },
  {
    slug: 'comparison',
    data: [
      { name: 'USA', metric_1: 25000, metric_2: 331, metric_3: 95 },
      { name: 'China', metric_1: 18000, metric_2: 1411, metric_3: 88 },
      { name: 'Germany', metric_1: 4200, metric_2: 83, metric_3: 97 },
      { name: 'Japan', metric_1: 4900, metric_2: 125, metric_3: 96 },
      { name: 'India', metric_1: 3700, metric_2: 1393, metric_3: 74 },
    ],
  },
  {
    slug: 'bar-chart-race',
    data: [
      { name: 'China', value: 1262, year: 2000 },
      { name: 'India', value: 1016, year: 2000 },
      { name: 'USA', value: 282, year: 2000 },
      { name: 'China', value: 1338, year: 2005 },
      { name: 'India', value: 1147, year: 2005 },
      { name: 'USA', value: 295, year: 2005 },
      { name: 'China', value: 1411, year: 2010 },
      { name: 'India', value: 1234, year: 2010 },
      { name: 'USA', value: 308, year: 2010 },
      { name: 'China', value: 1412, year: 2020 },
      { name: 'India', value: 1393, year: 2020 },
      { name: 'USA', value: 331, year: 2020 },
    ],
  },
  {
    slug: 'timeline',
    data: [
      { year: 1991, event: 'World Wide Web', description: 'Tim Berners-Lee launches the public WWW' },
      { year: 1998, event: 'Google Founded', description: 'Larry Page and Sergey Brin found Google' },
      { year: 2007, event: 'iPhone Launch', description: 'Apple releases the first iPhone' },
      { year: 2016, event: 'AlphaGo', description: 'DeepMind AI defeats world Go champion' },
      { year: 2022, event: 'ChatGPT', description: 'OpenAI releases ChatGPT to the public' },
    ],
  },
]

for (const { slug, data } of templates) {
  const ws = XLSX.utils.json_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Data')
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
  writeFileSync(join(outDir, `${slug}.xlsx`), buf)
  console.log(`✓ ${slug}.xlsx`)
}

console.log('Done.')
