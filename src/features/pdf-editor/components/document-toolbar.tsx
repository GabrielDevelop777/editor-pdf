import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react'
import type { usePdfEditor } from '../hooks/use-pdf-editor'

type Props = Pick<ReturnType<typeof usePdfEditor>, 'file' | 'pdf' | 'scale' | 'setScale' | 'page' | 'setPage'>

export function DocumentToolbar({ file, pdf, scale, setScale, page, setPage }: Props) {
  if (!file) return null
  return (
    <div className="document-toolbar"><div className="file-label"><span className="pdf-badge">PDF</span><span title={file.name}>{file.name}</span></div><div className="page-controls"><button aria-label="Diminuir zoom" onClick={() => setScale((value) => Math.max(0.6, value - 0.1))}><ZoomOut size={16} /></button><span>{Math.round(scale * 100)}%</span><button aria-label="Aumentar zoom" onClick={() => setScale((value) => Math.min(1.6, value + 0.1))}><ZoomIn size={16} /></button><span className="control-divider" /><button aria-label="Página anterior" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft size={17} /></button><span>{page} / {pdf?.numPages}</span><button aria-label="Próxima página" disabled={!pdf || page >= pdf.numPages} onClick={() => setPage((value) => value + 1)}><ChevronRight size={17} /></button></div></div>
  )
}
