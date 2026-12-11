import type { PDFPageProxy } from 'pdfjs-dist'

export function renderPdfPage(current: PDFPageProxy, canvas: HTMLCanvasElement, scale: number) {
  const context = canvas.getContext('2d')
  if (!context) return
  const baseViewport = current.getViewport({ scale: 1 })
  const available = Math.min(740, Math.max(280, window.innerWidth - 390))
  const renderScale = (available / baseViewport.width) * scale
  const viewport = current.getViewport({ scale: renderScale })
  canvas.width = Math.floor(viewport.width * devicePixelRatio)
  canvas.height = Math.floor(viewport.height * devicePixelRatio)
  canvas.style.width = `${viewport.width}px`
  canvas.style.height = `${viewport.height}px`
  context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)
  const task = current.render({ canvasContext: context, viewport, canvas } as Parameters<PDFPageProxy['render']>[0])
  return { task, viewport, renderScale }
}
