import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { PdfDocument } from '../types'

export async function loadPdf(picked: File): Promise<{ raw: Uint8Array; loaded: PdfDocument }> {
  const raw = new Uint8Array(await picked.arrayBuffer())
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
  const loaded = await pdfjs.getDocument({ data: raw.slice(), fontExtraProperties: true }).promise
  return { raw, loaded: loaded as unknown as PdfDocument }
}
