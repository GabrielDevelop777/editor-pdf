import type { PDFPageProxy } from 'pdfjs-dist'
import type { PdfFontResource, PdfTextItem, PdfTextStyle, SourceFont, TextBlock } from '../types'
import { resolveSourceFont, supportsText } from './fonts'

export function extractTextBlocks(
  current: PDFPageProxy,
  viewport: ReturnType<PDFPageProxy['getViewport']>,
  content: Awaited<ReturnType<PDFPageProxy['getTextContent']>>,
  page: number,
  fontSources: Map<string, SourceFont>,
): TextBlock[] {
  const detected: TextBlock[] = []
  const resolvedFonts = new Map<string, SourceFont | undefined>()
  ;(content.items as PdfTextItem[]).forEach((item, index) => {
    const value = item.str?.trim()
    const transform = item.transform
    const fontId = item.fontName
    if (!value || !transform || transform.length < 6 || !fontId) return
    const itemWidth = Math.abs(item.width || 0)
    const itemHeight = Math.abs(item.height || transform[3] || 0)
    if (!itemWidth || !itemHeight) return
    const [a, b, c, d, e, f] = viewport.transform
    const point = (x: number, y: number) => [a * x + c * y + e, b * x + d * y + f]
    const first = point(transform[4], transform[5])
    const second = point(transform[4] + itemWidth, transform[5] + itemHeight)
    const left = Math.max(0, Math.min(first[0], second[0]))
    const top = Math.max(0, Math.min(first[1], second[1]))
    const width = Math.max(2, Math.abs(second[0] - first[0]))
    const height = Math.max(8, Math.abs(second[1] - first[1]))
    if (!resolvedFonts.has(fontId)) {
      try {
          const resource = current.commonObjs.get(fontId) as PdfFontResource
          const sourceFont = resolveSourceFont(resource)
        resolvedFonts.set(fontId, sourceFont)
        if (sourceFont) fontSources.set(fontId, sourceFont)
      } catch {
        resolvedFonts.set(fontId, undefined)
      }
    }
    const sourceFont = resolvedFonts.get(fontId)
    const style = (content.styles as Record<string, PdfTextStyle>)[fontId]
    detected.push({
      id: `${page}-${index}`,
      text: value,
      left,
      top,
      width,
      height,
      fontSize: Math.max(1, Math.hypot(transform[0], transform[1])),
      fontId,
      fontFamily: sourceFont?.family || style?.fontFamily || 'sans-serif',
      fontLabel: sourceFont?.label || 'Fonte não reutilizável',
      bold: Boolean(sourceFont?.bold),
      editable: Boolean(sourceFont && supportsText(sourceFont, value)),
    })
  })
  return detected
}
