import fontkit from '@pdf-lib/fontkit'
import { PDFDocument, rgb } from 'pdf-lib'
import { fontOptions } from '../constants'
import type { FontName, Mark, SourceFont } from '../types'
import { supportsText } from './fonts'

export async function buildEditedPdf(bytes: Uint8Array, marks: readonly Mark[], fontSources: ReadonlyMap<string, SourceFont>) {
  const output = await PDFDocument.load(bytes)
  output.registerFontkit({ create: fontkit.create })
  const embeddedFonts = new Map<FontName, Awaited<ReturnType<typeof output.embedFont>>>()
  const replacementFonts = new Map<string, Awaited<ReturnType<typeof output.embedFont>>>()
  for (const option of fontOptions) {
    embeddedFonts.set(option.value, await output.embedFont(option.pdfFont))
  }
  for (const mark of marks) {
    const target = output.getPage(mark.page - 1)
    const { width, height } = target.getSize()
    const x = mark.x * width
    const top = mark.y * height
    if (mark.kind === 'highlight') {
      target.drawRectangle({ x, y: height - top - 17, width: Math.min(145, width - x), height: 22, color: rgb(1, 0.87, 0.25), opacity: 0.38 })
      continue
    }
    if (mark.kind === 'replacement') {
      const sourceFont = mark.sourceFontId ? fontSources.get(mark.sourceFontId) : undefined
      if (!sourceFont || !supportsText(sourceFont, mark.text || '')) throw new Error('Fonte original indisponível')
      let font = replacementFonts.get(mark.sourceFontId!)
      if (!font) {
        font = sourceFont.bytes
          ? await output.embedFont(sourceFont.bytes, { subset: true })
          : sourceFont.standardFont
            ? await output.embedFont(sourceFont.standardFont)
            : undefined
        if (!font) throw new Error('Fonte original indisponível')
        replacementFonts.set(mark.sourceFontId!, font)
      }
      const boxWidth = Math.min((mark.width || 0.1) * width, width - x)
      const boxHeight = Math.max(8, (mark.height || 0.02) * height)
      const y = height - top - boxHeight
      target.drawRectangle({ x: Math.max(0, x - 1), y: y - 1, width: Math.min(width - x, boxWidth + 3), height: boxHeight + 2, color: rgb(1, 1, 1) })
      target.drawText(mark.text || '', {
        x,
        y: Math.max(0, y),
        size: mark.fontSize || 12,
        font,
        color: rgb(0.09, 0.13, 0.2),
        maxWidth: Math.max(12, boxWidth),
      })
      continue
    }
    const font = embeddedFonts.get(mark.fontName || 'Helvetica') || embeddedFonts.get('Helvetica')!
    const textWidth = font.widthOfTextAtSize(mark.text || 'Seu texto', mark.fontSize || 16)
    const alignedX = mark.alignment === 'right' ? x - textWidth : mark.alignment === 'center' ? x - textWidth / 2 : x
    target.drawText(mark.text || 'Seu texto', {
      x: Math.max(0, alignedX),
      y: height - top - (mark.fontSize || 16),
      size: mark.fontSize || 16,
      font,
      color: rgb(0.12, 0.2, 0.42),
      maxWidth: Math.max(40, width - x),
    })
  }
  return output.save()
}

export function downloadPdf(result: Uint8Array, fileName?: string) {
  const url = URL.createObjectURL(new Blob([result as BlobPart], { type: 'application/pdf' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${fileName?.replace(/\.pdf$/i, '') || 'documento'}-editado.pdf`
  anchor.click()
  URL.revokeObjectURL(url)
}
