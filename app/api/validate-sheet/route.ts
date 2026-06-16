import { NextRequest, NextResponse } from 'next/server'
import * as XLSX from 'xlsx'
import { getTemplate } from '@/app/lib/templates'
import { auth } from '@/app/lib/auth'

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await req.formData()
  const file = formData.get('file') as File | null
  const slug = formData.get('slug') as string | null

  if (!file || !slug) {
    return NextResponse.json({ valid: false, errors: ['Missing file or slug'] })
  }

  const template = getTemplate(slug)
  if (!template) {
    return NextResponse.json({ valid: false, errors: ['Unknown template'] })
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer())
    const workbook = XLSX.read(buffer, { type: 'buffer' })
    const sheet = workbook.Sheets[workbook.SheetNames[0]]
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { raw: false })

    if (rows.length === 0) {
      return NextResponse.json({ valid: false, errors: ['Sheet is empty'] })
    }

    const firstRow = rows[0]
    const missingCols = (template.columns as readonly string[]).filter((col) => !(col in firstRow))
    if (missingCols.length > 0) {
      return NextResponse.json({
        valid: false,
        errors: [`Missing columns: ${missingCols.join(', ')}`],
      })
    }

    if (rows.length > template.rowCap) {
      return NextResponse.json({
        valid: false,
        errors: [`Too many rows: max ${template.rowCap}, got ${rows.length}`],
      })
    }

    const numericCols = ['value', 'score', 'rank'].filter((c) =>
      (template.columns as readonly string[]).includes(c)
    )
    const errors: string[] = []

    rows.forEach((row, i) => {
      const rowNum = i + 2

      numericCols.forEach((col) => {
        if (col in row && isNaN(Number(row[col]))) {
          errors.push(`Row ${rowNum}: "${col}" must be numeric, got "${row[col]}"`)
        }
      })

      if ((template.columns as readonly string[]).includes('year')) {
        const y = Number(row.year)
        if (isNaN(y) || y < 1000 || y > 9999) {
          errors.push(`Row ${rowNum}: "year" must be a 4-digit integer, got "${row.year}"`)
        }
      }

      ;(template.columns as readonly string[]).forEach((col) => {
        if (row[col] === undefined || row[col] === null || row[col] === '') {
          errors.push(`Row ${rowNum}: "${col}" is empty`)
        }
      })
    })

    if (errors.length > 0) {
      return NextResponse.json({ valid: false, errors })
    }

    return NextResponse.json({ valid: true, errors: [], rows })
  } catch {
    return NextResponse.json({ valid: false, errors: ['Failed to parse file. Ensure it is a valid .xlsx file.'] })
  }
}
