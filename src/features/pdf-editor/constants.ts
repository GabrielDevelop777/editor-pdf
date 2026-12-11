import { StandardFonts } from 'pdf-lib'
import type { FontName, StandardPdfFont } from './types'

export const fontOptions: { value: FontName; label: string; pdfFont: StandardPdfFont }[] = [
  { value: 'Helvetica', label: 'Arial / Helvetica', pdfFont: StandardFonts.Helvetica },
  { value: 'TimesRoman', label: 'Times New Roman', pdfFont: StandardFonts.TimesRoman },
  { value: 'Courier', label: 'Courier', pdfFont: StandardFonts.Courier },
]
