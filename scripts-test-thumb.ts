import { config } from 'dotenv'
config({ path: '.env' })
config({ path: '.env.local', override: true })

async function main() {
  const { renderThumbnail } = await import('./app/actions/render-thumbnail')
  const url = await renderThumbnail('cmrhwh9f10001xc2l8z1yye7l')
  console.log('RESULT URL:', url)
}
main().catch(e => { console.error('FAILED:', e); process.exit(1) })
