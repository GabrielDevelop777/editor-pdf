import { useCallback, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import type { EditorTool, FontName, Mark, PdfDocument, SourceFont, TextAlignment, TextBlock } from '../types'
import { supportsText } from '../services/fonts'
import { loadPdf } from '../services/pdf-loader'
import { buildEditedPdf, downloadPdf } from '../services/pdf-export'
import { usePdfPage } from './use-pdf-page'

export function usePdfEditor() {
  const inputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [pdf, setPdf] = useState<PdfDocument | null>(null)
  const [bytes, setBytes] = useState<Uint8Array | null>(null)
  const [page, setPage] = useState(1)
  const [scale, setScale] = useState(1)
  const [tool, setTool] = useState<EditorTool>(null)
  const [text, setText] = useState('')
  const [fontName, setFontName] = useState<FontName>('Helvetica')
  const [fontSize, setFontSize] = useState(16)
  const [alignment, setAlignment] = useState<TextAlignment>('left')
  const [marks, setMarks] = useState<Mark[]>([])
  const [editTextMode, setEditTextMode] = useState(false)
  const [selectedBlock, setSelectedBlock] = useState<TextBlock | null>(null)
  const [replacementText, setReplacementText] = useState('')
  const fontSourcesRef = useRef(new Map<string, SourceFont>())
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { pageScale, textBlocks, setTextBlocks } = usePdfPage(pdf, page, scale, canvasRef, fontSourcesRef, setError)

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
      const { raw, loaded } = await loadPdf(picked)
      setBytes(raw)
      setPdf(loaded)
      setFile(picked)
    } catch {
      setError('Não foi possível abrir este PDF. Tente outro arquivo ou verifique se ele está protegido por senha.')
    } finally {
      setLoading(false)
    }
  }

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
      const result = await buildEditedPdf(bytes, marks, fontSourcesRef.current)
      downloadPdf(result, file?.name)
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

  const replacementSupported = Boolean(selectedBlock && supportsText(fontSourcesRef.current.get(selectedBlock.fontId), replacementText.trim()))

  return {
    inputRef, canvasRef, file, pdf, page, setPage, scale, setScale, pageScale,
    tool, setTool, text, setText, fontName, setFontName, fontSize, setFontSize,
    alignment, setAlignment, marks, setMarks, textBlocks, editTextMode, setEditTextMode,
    selectedBlock, setSelectedBlock, replacementText, setReplacementText, replacementSupported,
    loading, error, loadFile, placeMark, selectTextBlock, applyReplacement, exportPdf, reset,
  }
}
