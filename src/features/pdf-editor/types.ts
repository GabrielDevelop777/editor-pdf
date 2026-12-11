import type { Font as ParsedFont } from '@pdf-lib/fontkit'
import type { StandardFonts } from 'pdf-lib'
import type { PDFPageProxy } from 'pdfjs-dist'

export type FontName = 'Helvetica' | 'TimesRoman' | 'Courier'
export type TextAlignment = 'left' | 'center' | 'right'
export type Mark = {
  id: string
  page: number
  kind: 'text' | 'highlight' | 'replacement'
  x: number
  y: number
  width?: number
  height?: number
  text?: string
  fontName?: FontName
  fontSize?: number
  fontFamily?: string
  bold?: boolean
  sourceFontId?: string
  alignment?: TextAlignment
}
export type StandardPdfFont = (typeof StandardFonts)[keyof typeof StandardFonts]
export type PdfFontResource = {
  data?: Uint8Array | ArrayBuffer
  name?: string
  loadedName?: string
  fallbackName?: string
  bold?: boolean
  italic?: boolean
  cssFontInfo?: { fontFamily?: string }
}
export type SourceFont = {
  bytes?: Uint8Array
  parsed?: ParsedFont
  standardFont?: StandardPdfFont
  family: string
  label: string
  bold: boolean
}
export type TextBlock = { id: string; text: string; left: number; top: number; width: number; height: number; fontSize: number; fontId: string; fontFamily: string; fontLabel: string; bold: boolean; editable: boolean }
export type PdfDocument = { getPage: (n: number) => Promise<PDFPageProxy>; numPages: number }
export type PdfTextItem = { str?: string; fontName?: string; transform?: number[]; width?: number; height?: number }
export type PdfTextStyle = { fontFamily?: string }

export type EditorTool = 'text' | 'highlight' | null
