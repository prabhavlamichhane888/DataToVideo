import { NextRequest, NextResponse } from 'next/server'
import { readFileSync } from 'fs'
import { join } from 'path'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const secret = process.env.DOCS_SECRET
  if (!secret) return new NextResponse(null, { status: 404 })

  const provided = req.nextUrl.searchParams.get('secret')
  if (provided !== secret) return new NextResponse(null, { status: 404 })

  const yaml = readFileSync(join(process.cwd(), 'docs', 'openapi.yaml'), 'utf-8')
  return new NextResponse(yaml, {
    headers: { 'Content-Type': 'application/yaml; charset=utf-8' },
  })
}
