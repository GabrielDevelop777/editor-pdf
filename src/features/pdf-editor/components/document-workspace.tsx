import { Download, LoaderCircle, ShieldCheck } from 'lucide-react'
import { DocumentToolbar } from './document-toolbar'
import { PdfCanvas } from './pdf-canvas'
import type { usePdfEditor } from '../hooks/use-pdf-editor'

type Props = Pick<ReturnType<typeof usePdfEditor>, 'file' | 'pdf' | 'scale' | 'setScale' | 'page' | 'setPage' | 'tool' | 'placeMark' | 'canvasRef' | 'editTextMode' | 'textBlocks' | 'selectTextBlock' | 'marks' | 'pageScale' | 'loading' | 'exportPdf' | 'error'>

export function DocumentWorkspace({ file, pdf, scale, setScale, page, setPage, tool, placeMark, canvasRef, editTextMode, textBlocks, selectTextBlock, marks, pageScale, loading, exportPdf, error }: Props) {
  return (
    <div className="document-area">
       <DocumentToolbar file={file} pdf={pdf} scale={scale} setScale={setScale} page={page} setPage={setPage} />
       <PdfCanvas tool={tool} placeMark={placeMark} canvasRef={canvasRef} page={page} editTextMode={editTextMode} textBlocks={textBlocks} selectTextBlock={selectTextBlock} marks={marks} pageScale={pageScale} />
      {editTextMode && <div className="placement-hint">{textBlocks.length ? `${textBlocks.filter((block) => block.editable).length} de ${textBlocks.length} trechos podem ser substituídos mantendo a fonte original` : 'Nenhum texto selecionável detectado nesta página.'}</div>}
      {tool && <div className="placement-hint">Clique na página para adicionar {tool === 'text' ? 'o texto' : 'um destaque'}</div>}
      <div className="bottom-bar"><span><ShieldCheck size={15} /> Processado no seu navegador</span><button className="button button-primary" disabled={loading} onClick={() => void exportPdf()}>{loading ? <LoaderCircle className="spin" size={17} /> : <Download size={17} />}{loading ? 'Preparando…' : 'Baixar PDF'}</button></div>
      {error && <p className="error-message" role="alert">{error}</p>}
    </div>
  )
}
