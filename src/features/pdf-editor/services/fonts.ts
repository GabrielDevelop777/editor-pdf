import fontkit from '@pdf-lib/fontkit'
import type { Font as ParsedFont } from '@pdf-lib/fontkit'
import { StandardFonts } from 'pdf-lib'
import type { PdfFontResource, SourceFont, StandardPdfFont } from '../types'

const winAnsiExtras = new Set([0x20ac, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030, 0x0160, 0x2039, 0x0152, 0x017d, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0x017e, 0x0178])

export function supportsText(font: SourceFont | undefined, text: string) {
  if (!font || !text) return false
  const codePoints = Array.from(text, (character) => character.codePointAt(0)!)
  if (font.parsed) return codePoints.every((codePoint) => codePoint === 0x20 || font.parsed!.hasGlyphForCodePoint(codePoint))
  if (font.standardFont) return codePoints.every((codePoint) => (codePoint >= 0x20 && codePoint <= 0x7e) || (codePoint >= 0xa0 && codePoint <= 0xff) || winAnsiExtras.has(codePoint))
  return false
}

function getStandardPdfFont(resource: PdfFontResource): StandardPdfFont | undefined {
  const names = [resource.name, resource.loadedName, resource.cssFontInfo?.fontFamily].filter((name): name is string => Boolean(name))
  for (const name of names) {
    const normalized = name.replace(/^[A-Z]{6}\+/, '').replace(/[^a-z]/gi, '').toLowerCase()
    const isBold = resource.bold || normalized.includes('bold')
    const isItalic = resource.italic || normalized.includes('italic') || normalized.includes('oblique')
    if (normalized === 'helvetica' || normalized === 'helveticabold' || normalized === 'helveticaoblique' || normalized === 'helveticaboldoblique') {
      return isBold ? (isItalic ? StandardFonts.HelveticaBoldOblique : StandardFonts.HelveticaBold) : (isItalic ? StandardFonts.HelveticaOblique : StandardFonts.Helvetica)
    }
    if (normalized === 'timesroman' || normalized === 'timesbold' || normalized === 'timesitalic' || normalized === 'timesbolditalic' || normalized === 'times') {
      return isBold ? (isItalic ? StandardFonts.TimesRomanBoldItalic : StandardFonts.TimesRomanBold) : (isItalic ? StandardFonts.TimesRomanItalic : StandardFonts.TimesRoman)
    }
    if (normalized === 'courier' || normalized === 'courierbold' || normalized === 'courieroblique' || normalized === 'courierboldoblique') {
      return isBold ? (isItalic ? StandardFonts.CourierBoldOblique : StandardFonts.CourierBold) : (isItalic ? StandardFonts.CourierOblique : StandardFonts.Courier)
    }
  }
  return undefined
}

export function resolveSourceFont(resource: PdfFontResource): SourceFont | undefined {
  const rawData = resource.data
  const bytes = rawData instanceof Uint8Array ? new Uint8Array(rawData) : rawData instanceof ArrayBuffer ? new Uint8Array(rawData) : undefined
  let sourceFont: SourceFont | undefined
  if (bytes?.length) {
    try {
      const parsed = fontkit.create(bytes)
      const parsedStyle = (parsed as ParsedFont & { subfamilyName?: string }).subfamilyName || ''
      const resourceStyle = [resource.name, resource.loadedName, resource.cssFontInfo?.fontFamily].filter(Boolean).join(' ')
      const bold = Boolean(resource.bold || /bold|black|heavy|semibold/i.test(`${resourceStyle} ${parsedStyle}`))
      sourceFont = {
        bytes,
        parsed,
        family: resource.loadedName || resource.cssFontInfo?.fontFamily || 'sans-serif',
        label: parsed.familyName || parsed.fullName || resource.cssFontInfo?.fontFamily || 'Fonte incorporada',
        bold,
      }
    } catch {
      sourceFont = undefined
    }
  }
  if (!sourceFont) {
    const standardFont = getStandardPdfFont(resource)
    if (standardFont) {
      sourceFont = {
        standardFont,
        family: resource.loadedName || resource.cssFontInfo?.fontFamily || String(standardFont),
        label: String(standardFont),
        bold: Boolean(resource.bold || /bold|black|heavy|semibold/i.test([resource.name, resource.loadedName, resource.cssFontInfo?.fontFamily].filter(Boolean).join(' '))),
      }
    }
  }
  return sourceFont
}
