import type { ParsedResume, PdfLine } from './types.ts'

/*
 * Turns a pdf.js document into lines of text plus layout facts.
 * Kept free of browser/worker setup so it can also be tested in Node.
 */

interface RawItem {
  str: string
  transform: number[]
  width: number
  height: number
}

export interface PdfPageLike {
  getViewport(params: { scale: number }): { width: number; height: number }
  getTextContent(): Promise<{ items: unknown[] }>
  getOperatorList(): Promise<{ fnArray: number[] }>
  getAnnotations(): Promise<unknown[]>
}

export interface PdfDocLike {
  numPages: number
  getPage(n: number): Promise<PdfPageLike>
}

/** Operator codes for drawing images (from pdf.js OPS). */
export interface ImageOps {
  paintImageXObject: number
  paintInlineImageXObject: number
  paintImageMaskXObject: number
  paintImageXObjectRepeat: number
}

interface Item {
  str: string
  x: number
  y: number
  w: number
  size: number
}

function isTextItem(i: unknown): i is RawItem {
  return typeof i === 'object' && i !== null && 'str' in i && 'transform' in i
}

function median(nums: number[]): number {
  if (!nums.length) return 0
  const s = [...nums].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

interface BuiltLine extends PdfLine {
  /** start x of each block of text separated by a big horizontal gap */
  segments: { x: number; len: number }[]
}

function buildLines(items: Item[], page: number): BuiltLine[] {
  items.sort((a, b) => b.y - a.y || a.x - b.x)
  const groups: Item[][] = []
  for (const it of items) {
    const g = groups[groups.length - 1]
    if (g && Math.abs(g[0].y - it.y) <= Math.max(2, it.size * 0.4)) g.push(it)
    else groups.push([it])
  }

  return groups.map((g) => {
    g.sort((a, b) => a.x - b.x)
    const size = median(g.map((i) => i.size)) || 10
    let text = ''
    let prevEnd: number | null = null
    const segments: { x: number; len: number }[] = []
    for (const it of g) {
      const gap = prevEnd === null ? Infinity : it.x - prevEnd
      if (prevEnd === null || gap > size * 2.5) {
        segments.push({ x: it.x, len: 0 })
      }
      if (
        prevEnd !== null &&
        gap > size * 0.2 &&
        !text.endsWith(' ') &&
        !it.str.startsWith(' ')
      ) {
        text += ' '
      }
      text += it.str
      segments[segments.length - 1].len += it.str.trim().length
      prevEnd = it.x + it.w
    }
    return {
      text: text.replace(/\s+/g, ' ').trim(),
      page,
      x: g[0].x,
      y: g[0].y,
      fontSize: size,
      segments,
    }
  })
}

/**
 * Guess whether the resume uses a 2-column / sidebar layout. ATS software
 * reads left-to-right across the whole page, so columns get mixed up.
 * Right-aligned dates ("Jun 2023 - Present") are normal and must not count.
 */
function detectColumns(lines: BuiltLine[], pageWidth: number): boolean {
  if (lines.length < 15) return false
  let sideBySide = 0
  let midStart = 0
  for (const l of lines) {
    for (let i = 1; i < l.segments.length; i++) {
      const rel = l.segments[i].x / pageWidth
      if (rel > 0.25 && rel < 0.62 && l.segments[i].len >= 8 && l.segments[i - 1].len >= 3) {
        sideBySide++
        break
      }
    }
    const relStart = l.x / pageWidth
    if (relStart > 0.28 && relStart < 0.6 && l.text.length >= 25) midStart++
  }
  return sideBySide / lines.length >= 0.2 || midStart / lines.length >= 0.3
}

export async function extractResume(doc: PdfDocLike, ops: ImageOps): Promise<ParsedResume> {
  const imageOps = new Set([
    ops.paintImageXObject,
    ops.paintInlineImageXObject,
    ops.paintImageMaskXObject,
    ops.paintImageXObjectRepeat,
  ])
  const lines: BuiltLine[] = []
  const links: string[] = []
  let imageCount = 0
  let pageWidth = 612
  let columnPages = 0

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p)
    const vp = page.getViewport({ scale: 1 })
    if (p === 1) pageWidth = vp.width

    const content = await page.getTextContent()
    const items: Item[] = content.items
      .filter(isTextItem)
      .filter((i) => i.str.trim() !== '')
      .map((i) => ({
        str: i.str,
        x: i.transform[4],
        y: i.transform[5],
        w: i.width,
        size: Math.hypot(i.transform[2], i.transform[3]) || i.height || 10,
      }))
    const pageLines = buildLines(items, p)
    if (detectColumns(pageLines, vp.width)) columnPages++
    lines.push(...pageLines)

    const opList = await page.getOperatorList()
    imageCount += opList.fnArray.filter((fn) => imageOps.has(fn)).length

    for (const a of await page.getAnnotations()) {
      const url = (a as { url?: unknown }).url
      if (typeof url === 'string') links.push(url)
    }
  }

  return {
    pageCount: doc.numPages,
    pageWidth,
    lines: lines.map(({ segments: _s, ...l }) => l),
    text: lines.map((l) => l.text).join('\n'),
    links,
    imageCount,
    multiColumn: columnPages > 0,
    medianFontSize: median(lines.map((l) => l.fontSize)),
  }
}
