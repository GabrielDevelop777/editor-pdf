'use client'

import fontkit from '@pdf-lib/fontkit'
import type { Font as ParsedFont } from '@pdf-lib/fontkit'
import { AlignCenter, AlignLeft, AlignRight, ChevronLeft, ChevronRight, Download, FileText, Highlighter, LoaderCircle, Pencil, Plus, ScanText, ShieldCheck, Trash2, Type, Upload, X, ZoomIn, ZoomOut } from 'lucide-react'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import type { PDFPageProxy } from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'

type FontName = 'Helvetica' | 'TimesRoman' | 'Courier'
type TextAlignment = 'left' | 'center' | 'right'
type Mark = {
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
type StandardPdfFont = (typeof StandardFonts)[keyof typeof StandardFonts]
type PdfFontResource = {
  data?: Uint8Array | ArrayBuffer
  name?: string
  loadedName?: string
  fallbackName?: string
  bold?: boolean
  italic?: boolean
  cssFontInfo?: { fontFamily?: string }
}
type SourceFont = {
  bytes?: Uint8Array
  parsed?: ParsedFont
  standardFont?: StandardPdfFont
  family: string
  label: string
  bold: boolean
}
type TextBlock = { id: string; text: string; left: number; top: number; width: number; height: number; fontSize: number; fontId: string; fontFamily: string; fontLabel: string; bold: boolean; editable: boolean }
type PdfDocument = { getPage: (n: number) => Promise<PDFPageProxy>; numPages: number }
type PdfTextItem = { str?: string; fontName?: string; transform?: number[]; width?: number; height?: number }
type PdfTextStyle = { fontFamily?: string }

const winAnsiExtras = new Set([0x20ac, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030, 0x0160, 0x2039, 0x0152, 0x017d, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0x017e, 0x0178])

function supportsText(font: SourceFont | undefined, text: string) {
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

const fontOptions: { value: FontName; label: string; pdfFont: typeof StandardFonts[keyof typeof StandardFonts] }[] = [
  { value: 'Helvetica', label: 'Arial / Helvetica', pdfFont: StandardFonts.Helvetica },
  { value: 'TimesRoman', label: 'Times New Roman', pdfFont: StandardFonts.TimesRoman },
  { value: 'Courier', label: 'Courier', pdfFont: StandardFonts.Courier },
]

export function PdfEditor() {
  const inputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [pdf, setPdf] = useState<PdfDocument | null>(null)
  const [bytes, setBytes] = useState<Uint8Array | null>(null)
  const [page, setPage] = useState(1)
  const [scale, setScale] = useState(1)
  const [pageScale, setPageScale] = useState(1)
  const [tool, setTool] = useState<'text' | 'highlight' | null>(null)
  const [text, setText] = useState('')
  const [fontName, setFontName] = useState<FontName>('Helvetica')
  const [fontSize, setFontSize] = useState(16)
  const [alignment, setAlignment] = useState<TextAlignment>('left')
  const [marks, setMarks] = useState<Mark[]>([])
  const [textBlocks, setTextBlocks] = useState<TextBlock[]>([])
  const [editTextMode, setEditTextMode] = useState(false)
  const [selectedBlock, setSelectedBlock] = useState<TextBlock | null>(null)
  const [replacementText, setReplacementText] = useState('')
  const fontSourcesRef = useRef(new Map<string, SourceFont>())
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const loadFile = async (picked: File) => {
    if (picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
      setError('Escolha um arquivo PDF válido.')
      return
    }
    setLoading(true)
    setError('')
    setMarks([])
    setPage(1)
    setTextBlocks([])
    setSelectedBlock(null)
    fontSourcesRef.current.clear()
    try {
      const raw = new Uint8Array(await picked.arrayBuffer())
      const pdfjs = await import('pdfjs-dist')
      pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
      const loaded = await pdfjs.getDocument({ data: raw.slice(), fontExtraProperties: true }).promise
      setBytes(raw)
      setPdf(loaded as unknown as PdfDocument)
      setFile(picked)
    } catch {
      setError('Não foi possível abrir este PDF. Tente outro arquivo ou verifique se ele está protegido por senha.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    const renderPage = async () => {
      if (!pdf || !canvasRef.current) return
      const current = await pdf.getPage(page)
      if (!active) return
      const canvas = canvasRef.current
      const context = canvas.getContext('2d')
      if (!context) return
      const baseViewport = current.getViewport({ scale: 1 })
      const available = Math.min(740, Math.max(280, window.innerWidth - 390))
      const renderScale = (available / baseViewport.width) * scale
      const viewport = current.getViewport({ scale: renderScale })
      setPageScale(renderScale)
      canvas.width = Math.floor(viewport.width * devicePixelRatio)
      canvas.height = Math.floor(viewport.height * devicePixelRatio)
      canvas.style.width = `${viewport.width}px`
      canvas.style.height = `${viewport.height}px`
      context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)
      await current.render({ canvasContext: context, viewport, canvas } as Parameters<PDFPageProxy['render']>[0]).promise
      const content = await current.getTextContent()
      if (!active) return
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
            resolvedFonts.set(fontId, sourceFont)
            if (sourceFont) fontSourcesRef.current.set(fontId, sourceFont)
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
      setTextBlocks(detected)
    }
    renderPage().catch(() => {
      if (active) setError('Não foi possível renderizar esta página do PDF.')
    })
    return () => { active = false }
  }, [pdf, page, scale])

  const placeMark = (event: MouseEvent<HTMLDivElement>) => {
    if (!tool || !canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(0.96, (event.clientX - rect.left) / rect.width))
    const y = Math.max(0, Math.min(0.97, (event.clientY - rect.top) / rect.height))
    setMarks((current) => [...current, {
      id: crypto.randomUUID(), page, kind: tool, x, y,
      text: tool === 'text' ? (text || 'Seu texto') : undefined,
      fontName, fontSize, alignment,
    }])
    setTool(null)
  }

  const selectTextBlock = (block: TextBlock) => {
    if (!block.editable) {
      setError('Este trecho não pode ser substituído sem trocar a fonte original ou perder caracteres.')
      return
    }
    setError('')
    setSelectedBlock(block)
    setReplacementText(block.text)
    setTool(null)
  }

  const applyReplacement = () => {
    if (!selectedBlock || !canvasRef.current) return
    const sourceFont = fontSourcesRef.current.get(selectedBlock.fontId)
    if (!supportsText(sourceFont, replacementText.trim())) {
      setError('A fonte original não contém todos os caracteres digitados. A substituição foi bloqueada para preservar a tipografia.')
      return
    }
    const rect = canvasRef.current.getBoundingClientRect()
    setMarks((current) => [...current, {
      id: crypto.randomUUID(),
      page,
      kind: 'replacement',
      x: selectedBlock.left / rect.width,
      y: selectedBlock.top / rect.height,
      width: selectedBlock.width / rect.width,
      height: selectedBlock.height / rect.height,
      text: replacementText,
      fontSize: selectedBlock.fontSize,
      fontFamily: selectedBlock.fontFamily,
      bold: selectedBlock.bold,
      sourceFontId: selectedBlock.fontId,
    }])
    setSelectedBlock(null)
    setReplacementText('')
  }

  const exportPdf = async () => {
    if (!bytes) return
    setLoading(true)
    setError('')
    try {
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
          const sourceFont = mark.sourceFontId ? fontSourcesRef.current.get(mark.sourceFontId) : undefined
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
      const result = await output.save()
      const url = URL.createObjectURL(new Blob([result as BlobPart], { type: 'application/pdf' }))
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `${file?.name.replace(/\.pdf$/i, '') || 'documento'}-editado.pdf`
      anchor.click()
      URL.revokeObjectURL(url)
    } catch {
      setError('O arquivo não pôde ser exportado. Ele pode estar protegido ou usar um formato incompatível.')
    } finally {
      setLoading(false)
    }
  }

  const reset = useCallback(() => {
    setFile(null)
    setPdf(null)
    setBytes(null)
    setMarks([])
    setTextBlocks([])
    setSelectedBlock(null)
    setEditTextMode(false)
    fontSourcesRef.current.clear()
    setError('')
    setText('')
    setTool(null)
  }, [])

  return (
    <main className="app-shell">
      <header className="topbar">
        <a href="#" className="brand" aria-label="Editart início"><span className="brand-mark"><FileText size={19} /></span><span>editart</span></a>
        <div className="topbar-actions"><span className="privacy-note"><ShieldCheck size={15} /> Seus arquivos não saem do dispositivo</span>{file && <button className="button button-quiet" onClick={reset}><X size={16} /> Fechar arquivo</button>}</div>
      </header>

      {!file ? (
        <section className="welcome">
          <div className="eyebrow"><span className="eyebrow-dot" /> PDF EDITOR ONLINE</div>
          <h1>Seu PDF.<br /><span>Do seu jeito.</span></h1>
          <p className="intro">Adicione e ajuste textos, destaque trechos e baixe seu documento — sem enviar seus arquivos.</p>
          <button className="upload-card" onClick={() => inputRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const picked = e.dataTransfer.files[0]; if (picked) void loadFile(picked) }}>
            <span className="upload-icon">{loading ? <LoaderCircle className="spin" size={25} /> : <Upload size={25} />}</span>
            <strong>{loading ? 'Abrindo seu PDF…' : 'Escolher arquivo PDF'}</strong>
            <span>ou arraste e solte aqui</span>
            <small>Seus arquivos são processados localmente no navegador</small>
          </button>
          <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="sr-only" aria-label="Escolher arquivo PDF" onChange={(e) => { const picked = e.target.files?.[0]; if (picked) void loadFile(picked); e.target.value = '' }} />
          {error && <p className="error-message" role="alert">{error}</p>}
          <div className="feature-row"><div><Pencil size={17} /><span>Editar texto</span></div><div><Highlighter size={17} /><span>Destacar trechos</span></div><div><Download size={17} /><span>Exportar PDF</span></div></div>
        </section>
      ) : (
        <section className="workspace">
          <aside className="toolbar">
            <div className="toolbar-heading"><span>FERRAMENTAS</span><span className="tool-count">{marks.length}</span></div>
            <button className={`tool-button ${editTextMode ? 'selected' : ''}`} onClick={() => { setEditTextMode((current) => !current); setSelectedBlock(null); setTool(null) }}><ScanText size={18} /><span>Editar texto existente</span><span className="tool-plus">{textBlocks.length}</span></button>
            <div className="tool-hint">{editTextMode ? 'Clique em uma palavra ou trecho detectado na página.' : 'Selecione texto existente ou adicione novas anotações.'}</div>
            {selectedBlock && <div className="text-editor-panel">
              <div className="list-title">SUBSTITUIR TRECHO <button className="panel-close" aria-label="Cancelar edição" onClick={() => setSelectedBlock(null)}><X size={14} /></button></div>
              <p className="selected-source" title={selectedBlock.text}>Original: “{selectedBlock.text}”</p>
              <p className="source-font-info">Fonte original: {selectedBlock.fontLabel} · {selectedBlock.fontSize.toFixed(1)} pt</p>
              <label className="text-label" htmlFor="replacement-text">Novo texto</label>
              <textarea id="replacement-text" value={replacementText} onChange={(event) => setReplacementText(event.target.value)} rows={3} />
              {!supportsText(fontSourcesRef.current.get(selectedBlock.fontId), replacementText.trim()) && <p className="text-warning" role="status">A fonte original não possui todos esses caracteres. A substituição será bloqueada para não trocar a fonte.</p>}
              <button className="button button-primary apply-replacement" disabled={!supportsText(fontSourcesRef.current.get(selectedBlock.fontId), replacementText.trim())} onClick={applyReplacement}>Aplicar substituição</button>
              <p className="text-warning">A substituição cobre o texto visualmente; o conteúdo original continua no PDF. Não use como redação segura de dados confidenciais.</p>
            </div>}
            <button className={`tool-button ${tool === 'text' ? 'selected' : ''}`} onClick={() => { setEditTextMode(false); setTool(tool === 'text' ? null : 'text') }}><Type size={18} /><span>Adicionar texto</span><Plus size={14} className="tool-plus" /></button>
            <label className="text-label" htmlFor="annotation-text">Texto da anotação</label>
            <textarea id="annotation-text" value={text} onChange={(event) => setText(event.target.value)} placeholder="Digite o texto…" rows={2} />
            <div className="format-row"><label htmlFor="annotation-font">Fonte</label><select id="annotation-font" value={fontName} onChange={(event) => setFontName(event.target.value as FontName)}>{fontOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
            <div className="format-row"><label htmlFor="annotation-size">Tamanho</label><input id="annotation-size" type="number" min="6" max="48" value={fontSize} onChange={(event) => setFontSize(Math.min(48, Math.max(6, Number(event.target.value) || 6)))} /></div>
            <div className="alignment-control" aria-label="Alinhamento do texto">
              <button aria-label="Alinhar à esquerda" aria-pressed={alignment === 'left'} onClick={() => setAlignment('left')}><AlignLeft size={16} /></button>
              <button aria-label="Centralizar texto" aria-pressed={alignment === 'center'} onClick={() => setAlignment('center')}><AlignCenter size={16} /></button>
              <button aria-label="Alinhar à direita" aria-pressed={alignment === 'right'} onClick={() => setAlignment('right')}><AlignRight size={16} /></button>
            </div>
            <button className={`tool-button ${tool === 'highlight' ? 'selected' : ''}`} onClick={() => { setEditTextMode(false); setTool(tool === 'highlight' ? null : 'highlight') }}><Highlighter size={18} /><span>Adicionar destaque</span><Plus size={14} className="tool-plus" /></button>
            <div className="annotation-list"><div className="list-title">ANOTAÇÕES <span>{marks.length}</span></div>{marks.length === 0 ? <p className="empty-list">Suas anotações aparecerão aqui.</p> : marks.map((mark, index) => <div className="annotation-item" key={mark.id}><span className="annotation-index">{index + 1}</span><span>{mark.kind === 'text' ? (mark.text || 'Texto') : mark.kind === 'replacement' ? `Alteração: ${mark.text}` : 'Destaque'} · pág. {mark.page}</span><button aria-label="Remover anotação" onClick={() => setMarks((current) => current.filter((entry) => entry.id !== mark.id))}><Trash2 size={14} /></button></div>)}</div>
          </aside>
          <div className="document-area">
            <div className="document-toolbar"><div className="file-label"><span className="pdf-badge">PDF</span><span title={file.name}>{file.name}</span></div><div className="page-controls"><button aria-label="Diminuir zoom" onClick={() => setScale((value) => Math.max(0.6, value - 0.1))}><ZoomOut size={16} /></button><span>{Math.round(scale * 100)}%</span><button aria-label="Aumentar zoom" onClick={() => setScale((value) => Math.min(1.6, value + 0.1))}><ZoomIn size={16} /></button><span className="control-divider" /><button aria-label="Página anterior" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft size={17} /></button><span>{page} / {pdf?.numPages}</span><button aria-label="Próxima página" disabled={!pdf || page >= pdf.numPages} onClick={() => setPage((value) => value + 1)}><ChevronRight size={17} /></button></div></div>
            <div className="page-scroll"><div className={`page-canvas ${tool ? 'placing' : ''}`} onClick={placeMark}>
              <canvas ref={canvasRef} aria-label={`Visualização da página ${page}`} />
              {editTextMode && textBlocks.map((block) => <button className={`text-target ${block.editable ? '' : 'text-target-unavailable'}`} key={block.id} style={{ left: block.left, top: block.top, width: block.width, height: block.height }} disabled={!block.editable} aria-label={`${block.editable ? 'Editar' : 'Indisponível para edição'}: ${block.text}`} title={block.editable ? `Editar: ${block.text}` : 'Fonte original não disponível para reutilização'} onClick={(event) => { event.stopPropagation(); selectTextBlock(block) }} />)}
              {marks.filter((mark) => mark.page === page).map((mark) => <div className={`mark mark-${mark.kind}`} key={mark.id} style={{ left: `${mark.x * 100}%`, top: `${mark.y * 100}%`, width: mark.width ? `${mark.width * 100}%` : undefined, height: mark.height ? `${mark.height * 100}%` : undefined, fontSize: mark.fontSize ? `${mark.fontSize * pageScale}px` : undefined, fontFamily: mark.fontFamily || (mark.fontName === 'TimesRoman' ? 'serif' : mark.fontName === 'Courier' ? 'monospace' : undefined), fontWeight: mark.bold ? 700 : undefined, textAlign: mark.alignment }}>{mark.kind !== 'highlight' ? mark.text : ''}</div>)}
            </div></div>
            {editTextMode && <div className="placement-hint">{textBlocks.length ? `${textBlocks.filter((block) => block.editable).length} de ${textBlocks.length} trechos podem ser substituídos mantendo a fonte original` : 'Nenhum texto selecionável detectado nesta página.'}</div>}
            {tool && <div className="placement-hint">Clique na página para adicionar {tool === 'text' ? 'o texto' : 'um destaque'}</div>}
            <div className="bottom-bar"><span><ShieldCheck size={15} /> Processado no seu navegador</span><button className="button button-primary" disabled={loading} onClick={() => void exportPdf()}>{loading ? <LoaderCircle className="spin" size={17} /> : <Download size={17} />}{loading ? 'Preparando…' : 'Baixar PDF'}</button></div>
            {error && <p className="error-message" role="alert">{error}</p>}
          </div>
        </section>
      )}
      <footer className="footer"><span>editart</span><span>Ferramentas simples para seus documentos.</span></footer>
    </main>
  )
}
