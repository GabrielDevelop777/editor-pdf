import { useEffect, useState } from 'react'
import type { RefObject } from 'react'
import type { PDFPageProxy } from 'pdfjs-dist'
import type { PdfDocument, SourceFont, TextBlock } from '../types'
import { renderPdfPage } from '../services/pdf-renderer'
import { extractTextBlocks } from '../services/text-extraction'

export function usePdfPage(
  pdf: PdfDocument | null,
  page: number,
  scale: number,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  fontSourcesRef: RefObject<Map<string, SourceFont>>,
  setError: (error: string) => void,
) {
  const [pageScale, setPageScale] = useState(1)
  const [textBlocks, setTextBlocks] = useState<TextBlock[]>([])

  useEffect(() => {
    let active = true
    let task: ReturnType<PDFPageProxy['render']> | undefined
    const renderPage = async () => {
      if (!pdf || !canvasRef.current) return
      const current = await pdf.getPage(page)
      if (!active || !canvasRef.current) return
      const rendered = renderPdfPage(current, canvasRef.current, scale)
      if (!rendered) return
      task = rendered.task
      setPageScale(rendered.renderScale)
      await task.promise
      const content = await current.getTextContent()
      if (!active) return
      setTextBlocks(extractTextBlocks(current, rendered.viewport, content, page, fontSourcesRef.current))
    }
    renderPage().catch(() => {
      if (active) setError('Não foi possível renderizar esta página do PDF.')
    })
    return () => {
      active = false
      task?.cancel()
    }
  }, [pdf, page, scale, canvasRef, fontSourcesRef, setError])

  return { pageScale, textBlocks, setTextBlocks }
}
